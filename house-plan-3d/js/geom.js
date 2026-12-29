/* =====================================================================
   하우스 플랜 3D — 기하 계산 (js/geom.js)
   좌표계: x→동(E), y(z)→남(S), 원점=평면 좌상단, 단위 m. 북(N) = -z.
   ===================================================================== */
import { ROOM_TYPES, ROOF_TYPES } from './data.js';

export const DIRS = ['N', 'E', 'S', 'W'];
export const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
export const EPS = 0.02;

export const r2 = (v) => Math.round(v * 100) / 100;
export const snap = (v, g) => Math.round(v / g) * g;

export function isOutdoor(room) {
  return !!(ROOM_TYPES[room.type] && ROOM_TYPES[room.type].outdoor);
}
export function roomArea(room) { return room.w * room.h; }
export function roomLabel(room) {
  return room.name || (ROOM_TYPES[room.type] ? ROOM_TYPES[room.type].label : '방');
}
export function activeRooms(state) {
  const n = Math.max(1, Math.min(2, state.building.floors || 1));
  return state.rooms.filter(r => (r.floor || 0) < n);
}
export function floorRooms(state, floor) {
  const n = Math.max(1, Math.min(2, state.building.floors || 1));
  if (floor >= n) return [];
  return state.rooms.filter(r => (r.floor || 0) === floor);
}

export function sideLen(room, dir) { return (dir === 'N' || dir === 'S') ? room.w : room.h; }
export function sideStart(room, dir) { return (dir === 'N' || dir === 'S') ? room.x : room.y; }
export function sideCoord(room, dir) {
  if (dir === 'N') return room.y;
  if (dir === 'S') return room.y + room.h;
  if (dir === 'W') return room.x;
  return room.x + room.w;
}
export function sideInterval(room, dir) {
  const s = sideStart(room, dir);
  return [s, s + sideLen(room, dir)];
}

/* 방의 dir 변과 맞닿은 이웃 방(같은 층, 실내) 구간 */
export function neighborsOnSide(room, dir, rooms) {
  const line = sideCoord(room, dir);
  const [a, b] = sideInterval(room, dir);
  const out = [];
  for (const o of rooms) {
    if (o.id === room.id || (o.floor || 0) !== (room.floor || 0) || isOutdoor(o)) continue;
    const opp = OPP[dir];
    if (Math.abs(sideCoord(o, opp) - line) < EPS) {
      const [c, d] = sideInterval(o, opp);
      const lo = Math.max(a, c), hi = Math.min(b, d);
      if (hi - lo > EPS) out.push({ room: o, a: lo, b: hi });
    }
  }
  return out;
}

/* 방의 dir 변 중 외벽에 해당하는 구간들 */
export function exteriorIntervals(room, dir, rooms) {
  const [a, b] = sideInterval(room, dir);
  let segs = [[a, b]];
  for (const n of neighborsOnSide(room, dir, rooms)) {
    const next = [];
    for (const [s, e] of segs) {
      if (n.b <= s + EPS || n.a >= e - EPS) { next.push([s, e]); continue; }
      if (n.a > s + EPS) next.push([s, n.a]);
      if (n.b < e - EPS) next.push([n.b, e]);
    }
    segs = next;
  }
  return segs.filter(([s, e]) => e - s > EPS);
}

export function openingInterval(room, op) {
  const s = sideStart(room, op.dir) + op.pos;
  return [s, s + op.width];
}

/* 창·문이 외벽에 닿아 있는지 + 외벽 구간 길이 */
export function openingExterior(room, op, rooms) {
  const [oa, ob] = openingInterval(room, op);
  const ex = exteriorIntervals(room, op.dir, rooms);
  let L = 0;
  for (const [a, b] of ex) L += Math.max(0, Math.min(ob, b) - Math.max(oa, a));
  return { exterior: L > 0.1, extLen: L };
}

export function boundsOf(rooms) {
  if (!rooms.length) return { x0: 0, y0: 0, x1: 9.6, y1: 9.0 };
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of rooms) {
    x0 = Math.min(x0, r.x); y0 = Math.min(y0, r.y);
    x1 = Math.max(x1, r.x + r.w); y1 = Math.max(y1, r.y + r.h);
  }
  return { x0, y0, x1, y1 };
}

/* =====================================================================
   지붕 블록: 최상층 실내 방의 합집합을 직사각형 1~2개(ㄱ자)로 분해
   ===================================================================== */
export function roofBlocks(state) {
  const floors = Math.max(1, Math.min(2, state.building.floors || 1));
  const top = state.rooms.filter(r => (r.floor || 0) === floors - 1 && !isOutdoor(r));
  if (!top.length) return [];
  const b = boundsOf(top);
  const W = b.x1 - b.x0, D = b.y1 - b.y0;
  const area = top.reduce((s, r) => s + roomArea(r), 0);
  const blocks = [];
  const make = (x0, z0, x1, z1) => ({
    x0, z0, x1, z1,
    w: x1 - x0, d: z1 - z0,
    ridgeAxis: (x1 - x0) >= (z1 - z0) ? 'x' : 'z'
  });
  if (area >= 0.9 * W * D || top.length <= 2) {
    blocks.push(make(b.x0, b.y0, b.x1, b.y1));
    return blocks;
  }
  // 세로 분할(x = xc)
  const xs = [...new Set(top.flatMap(r => [r.x, r.x + r.w]))].sort((a, c) => a - c);
  for (const xc of xs) {
    if (xc <= b.x0 + 0.3 || xc >= b.x1 - 0.3) continue;
    const left = top.filter(r => r.x + r.w <= xc + EPS);
    const right = top.filter(r => r.x >= xc - EPS);
    if (!left.length || !right.length || left.length + right.length !== top.length) continue;
    const lb = boundsOf(left), rb = boundsOf(right);
    const la = left.reduce((s, r) => s + roomArea(r), 0);
    const ra = right.reduce((s, r) => s + roomArea(r), 0);
    if (Math.abs(la - (lb.x1 - lb.x0) * (lb.y1 - lb.y0)) < 0.3 && Math.abs(ra - (rb.x1 - rb.x0) * (rb.y1 - rb.y0)) < 0.3) {
      return [make(lb.x0, lb.y0, lb.x1, lb.y1), make(rb.x0, rb.y0, rb.x1, rb.y1)];
    }
  }
  // 가로 분할(z = zc)
  const zs = [...new Set(top.flatMap(r => [r.y, r.y + r.h]))].sort((a, c) => a - c);
  for (const zc of zs) {
    if (zc <= b.y0 + 0.3 || zc >= b.y1 - 0.3) continue;
    const a = top.filter(r => r.y + r.h <= zc + EPS);
    const c = top.filter(r => r.y >= zc - EPS);
    if (!a.length || !c.length || a.length + c.length !== top.length) continue;
    const ab = boundsOf(a), cb = boundsOf(c);
    const aa = a.reduce((s, r) => s + roomArea(r), 0);
    const ca = c.reduce((s, r) => s + roomArea(r), 0);
    if (Math.abs(aa - (ab.x1 - ab.x0) * (ab.y1 - ab.y0)) < 0.3 && Math.abs(ca - (cb.x1 - cb.x0) * (cb.y1 - cb.y0)) < 0.3) {
      return [make(ab.x0, ab.y0, ab.x1, ab.y1), make(cb.x0, cb.y0, cb.x1, cb.y1)];
    }
  }
  blocks.push(make(b.x0, b.y0, b.x1, b.y1));
  return blocks;
}

/* =====================================================================
   전체 기하 집계
   ===================================================================== */
export function buildGeometry(state) {
  const bld = state.building;
  const floors = Math.max(1, Math.min(2, bld.floors || 1));
  const floorH = bld.floorH || 2.4;
  const rooms = activeRooms(state);
  const roomById = new Map(rooms.map(r => [r.id, r]));

  const exteriorLenByDir = { N: 0, E: 0, S: 0, W: 0 };
  const exteriorLen0ByDir = { N: 0, E: 0, S: 0, W: 0 };
  const windowAreaByDir = { N: 0, E: 0, S: 0, W: 0 };
  const windowCountByDir = { N: 0, E: 0, S: 0, W: 0 };
  const openingCountByDir = { N: 0, E: 0, S: 0, W: 0 };
  let floorArea = 0, outdoorArea = 0, floor0Area = 0, floor0Outdoor = 0;
  let windowCount = 0, doorCount = 0;

  for (const room of rooms) {
    const outdoor = isOutdoor(room);
    const a = roomArea(room);
    if (outdoor) outdoorArea += a;
    else {
      floorArea += a;
      if ((room.floor || 0) === 0) floor0Area += a;
    }
    if (outdoor) { if ((room.floor || 0) === 0) floor0Outdoor += a; continue; }
    for (const dir of DIRS) {
      const ex = exteriorIntervals(room, dir, rooms);
      const L = ex.reduce((s, [p, q]) => s + (q - p), 0);
      exteriorLenByDir[dir] += L;
      if ((room.floor || 0) === 0) exteriorLen0ByDir[dir] += L;
    }
  }

  for (const op of (state.openings || [])) {
    const room = roomById.get(op.room);
    if (!room || isOutdoor(room)) continue;
    const ext = openingExterior(room, op, rooms);
    if (!ext.exterior) continue;
    openingCountByDir[op.dir]++;
    if (op.type === 'window') {
      windowAreaByDir[op.dir] += op.width * op.height;
      windowCountByDir[op.dir]++;
      windowCount++;
    } else doorCount++;
  }

  const wallAreaByDir = {};
  for (const d of DIRS) wallAreaByDir[d] = exteriorLenByDir[d] * floorH;
  const totalWallArea = DIRS.reduce((s, d) => s + wallAreaByDir[d], 0);
  const totalWindowArea = DIRS.reduce((s, d) => s + windowAreaByDir[d], 0);
  const perimeter = DIRS.reduce((s, d) => s + exteriorLenByDir[d], 0);
  const perimeter0 = DIRS.reduce((s, d) => s + exteriorLen0ByDir[d], 0);

  const topRooms = state.rooms.filter(r => (r.floor || 0) === floors - 1 && !isOutdoor(r));
  const bbox = boundsOf(topRooms.length ? topRooms : rooms);
  const topArea = topRooms.reduce((s, r) => s + roomArea(r), 0);
  const bboxArea = Math.max(0.01, (bbox.x1 - bbox.x0) * (bbox.y1 - bbox.y0));
  const fillRatio = topArea / bboxArea;
  const aspect = Math.max(bbox.x1 - bbox.x0, bbox.y1 - bbox.y0) / Math.max(0.1, Math.min(bbox.x1 - bbox.x0, bbox.y1 - bbox.y0));
  const compactness = perimeter0 > 0 ? (4 * Math.PI * floor0Area) / (perimeter0 * perimeter0) : 0;

  return {
    floors, floorH, rooms, roomById,
    exteriorLenByDir, wallAreaByDir, windowAreaByDir, windowCountByDir, openingCountByDir,
    totalWallArea, totalWindowArea, perimeter,
    floorArea, outdoorArea, floor0Area, floor0Outdoor,
    windowCount, doorCount,
    bbox, bboxArea, fillRatio, aspect, compactness,
    blocks: roofBlocks(state),
    roof: ROOF_TYPES[bld.roof] ? bld.roof : 'gable'
  };
}

/* 특정 층 방의 외벽면(입면 표시용): {room, dir, a, b, plane} */
export function facadeFaces(rooms, dir) {
  const out = [];
  for (const room of rooms) {
    if (isOutdoor(room)) continue;
    const ex = exteriorIntervals(room, dir, rooms);
    const L = ex.reduce((s, [p, q]) => s + (q - p), 0);
    if (L < 0.1) continue;
    out.push({
      room, dir,
      a: room.x, b: room.x + room.w, // N/S는 x 범위
      plane: sideCoord(room, dir)
    });
  }
  return out;
}
/* E/W 입면은 x축 대신 y(z) 범위를 쓴다 */
export function facadeFacesAxis(rooms, dir) {
  if (dir === 'N' || dir === 'S') return facadeFaces(rooms, dir);
  const out = [];
  for (const room of rooms) {
    if (isOutdoor(room)) continue;
    const ex = exteriorIntervals(room, dir, rooms);
    const L = ex.reduce((s, [p, q]) => s + (q - p), 0);
    if (L < 0.1) continue;
    out.push({ room, dir, a: room.y, b: room.y + room.h, plane: sideCoord(room, dir) });
  }
  return out;
}

/* 입면에 그릴 외벽 창·문 목록 */
export function facadeOpenings(rooms, openings, dir) {
  const list = [];
  for (const op of openings) {
    if (op.dir !== dir) continue;
    const room = rooms.find(r => r.id === op.room);
    if (!room || isOutdoor(room)) continue;
    if ((room.floor || 0) >= 2) continue;
    const e = openingExterior(room, op, rooms);
    if (!e.exterior) continue;
    const [a, b] = openingInterval(room, op);
    list.push({ op, room, a, b, floor: room.floor || 0 });
  }
  return list;
}

/* 실내 겹침 방지: 후보 사각형이 다른 방과 겹치는지 */
export function overlapsAny(rect, rooms, ignoreId, eps = 0.01) {
  for (const r of rooms) {
    if (r.id === ignoreId) continue;
    if (rect.x < r.x + r.w - eps && rect.x + rect.w > r.x + eps && rect.y < r.y + r.h - eps && rect.y + rect.h > r.y + eps) return true;
  }
  return false;
}

export function freeSpot(rooms, w, h, floor) {
  const same = rooms.filter(r => (r.floor || 0) === floor);
  const b = boundsOf(same);
  for (let y = 0; y <= 18; y += 0.3) {
    for (let x = 0; x <= 18; x += 0.3) {
      const cand = { x, y, w, h };
      if (!overlapsAny(cand, same, null)) return { x, y };
    }
  }
  return { x: r2(b.x1 + 0.6), y: b.y0 };
}
