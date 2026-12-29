/* =====================================================================
   하우스 플랜 3D — 입면도·단면도 자동 생성 (js/drawings.js)
   평면 데이터(rooms·openings·building)만으로 SVG 도면을 실시간 생성한다.
   ※ 높이(h, m, 위로 +) → SVG y = −h 로 변환해 그린다.
   ===================================================================== */
import { ROOF_TYPES, DIR_LABEL, DIR_LABEL_LONG } from './data.js';
import {
  activeRooms, isOutdoor, roomLabel, boundsOf, openingExterior, openingInterval
} from './geom.js';
import { realAzimuth, azimuthToDir } from './analysis.js';
import { E, FONT } from './plan.js';

const Y = (h) => -h;

const COL = {
  paper: '#FBF8F1', ink: '#2F4858', inkSoft: '#5C6F7B', wall: '#EDE4D3', wallLine: '#3A5162',
  wallCut: '#3A5162', win: '#3B6E8F', winFill: '#DCEAF3', wood: '#B08560',
  roof: '#C0633F', roofDark: '#8E4527', earth: '#EADFCB', earthLine: '#BFAE92',
  slab: '#CFC4B0', insul: '#E7C15A', dim: '#5C6F7B', terra: '#C0633F', sky: '#F2EFE5'
};

let _seq = 0;
function defsFor(svg) {
  const defs = E('defs', null, svg);
  const s = ++_seq;
  const p1 = E('pattern', { id: `cutHatch-${s}`, width: 0.22, height: 0.22, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  E('rect', { width: 0.22, height: 0.22, fill: COL.wallCut }, p1);
  E('line', { x1: 0, y1: 0, x2: 0, y2: 0.22, stroke: '#6E8798', 'stroke-width': 0.05 }, p1);
  const p2 = E('pattern', { id: `earthHatch-${s}`, width: 0.45, height: 0.45, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-45)' }, defs);
  E('rect', { width: 0.45, height: 0.45, fill: COL.earth }, p2);
  E('line', { x1: 0, y1: 0, x2: 0, y2: 0.45, stroke: COL.earthLine, 'stroke-width': 0.035 }, p2);
  return { s, cut: `url(#cutHatch-${s})`, earth: `url(#earthHatch-${s})` };
}

function text(parent, x, y, str, opts = {}) {
  return E('text', {
    x, y, 'text-anchor': opts.anchor || 'middle', 'font-family': FONT,
    'font-size': opts.size || 0.28, 'font-weight': opts.weight || 400,
    fill: opts.fill || COL.ink, transform: opts.transform
  }, parent, str);
}

/* 세로 치수선: y1, y2는 SVG 좌표 */
function vDim(g, x, yTop, yBot, label) {
  E('line', { x1: x, y1: yTop, x2: x, y2: yBot, stroke: COL.dim, 'stroke-width': 0.03 }, g);
  E('line', { x1: x - 0.1, y1: yTop, x2: x + 0.1, y2: yTop, stroke: COL.dim, 'stroke-width': 0.035 }, g);
  E('line', { x1: x - 0.1, y1: yBot, x2: x + 0.1, y2: yBot, stroke: COL.dim, 'stroke-width': 0.035 }, g);
  const cy = (yTop + yBot) / 2;
  text(g, x - 0.12, cy, label, { size: 0.25, fill: COL.dim, transform: `rotate(-90 ${x - 0.12} ${cy})` });
}
function hDim(g, x1, x2, y, label) {
  E('line', { x1, y1: y, x2, y2: y, stroke: COL.dim, 'stroke-width': 0.03 }, g);
  E('line', { x1, y1: y - 0.1, x2: x1, y2: y + 0.1, stroke: COL.dim, 'stroke-width': 0.035 }, g);
  E('line', { x1: x2, y1: y - 0.1, x2: x2, y2: y + 0.1, stroke: COL.dim, 'stroke-width': 0.035 }, g);
  text(g, (x1 + x2) / 2, y - 0.12, label, { size: 0.25, fill: COL.dim });
}

export function realDirNote(state, planDir) {
  const bearing = ((state.building.bearing % 360) + 360) % 360;
  const az = realAzimuth(planDir, bearing);
  const rd = azimuthToDir(az);
  return `계획면 ${DIR_LABEL[planDir]}측 · 실제 ${DIR_LABEL_LONG[rd]} (정면 방위 ${Math.round(bearing)}°)`;
}

/* =====================================================================
   입면도
   ===================================================================== */
export function renderElevation(svg, state, dir) {
  const geo = buildGeoLite(state);
  const floors = geo.floors, floorH = geo.floorH;
  const rooms = geo.rooms;
  const openings = state.openings || [];
  const NS = (dir === 'N' || dir === 'S');

  const indoor = rooms.filter(r => !isOutdoor(r));
  const bb = boundsOf(indoor);
  const hMin = NS ? bb.x0 : bb.y0, hMax = NS ? bb.x1 : bb.y1;
  const span = hMax - hMin;
  const eaveH = floors * floorH;

  const blocks = geo.blocks.map(b => {
    const hs = NS ? [b.x0, b.x1] : [b.z0, b.z1];
    const ds = NS ? [b.z0, b.z1] : [b.x0, b.x1];
    const shortSpan = Math.min(b.w, b.d);
    const rt = ROOF_TYPES[geo.roof] || ROOF_TYPES.gable;
    let rise, kind;
    if (geo.roof === 'flat') { rise = 0.32; kind = 'flat'; }
    else if (geo.roof === 'shed') { rise = rt.pitch * shortSpan; kind = 'shed'; }
    else if (geo.roof === 'hip') { rise = rt.pitch * (shortSpan / 2); kind = 'hip'; }
    else { kind = 'gable'; rise = rt.pitch * (shortSpan / 2); }
    const ridgeParallelToScreen = (NS && b.ridgeAxis === 'x') || (!NS && b.ridgeAxis === 'z');
    return { ...b, hs, ds, rise, kind, ridgeParallelToScreen };
  });
  const maxRise = blocks.reduce((m, b) => Math.max(m, b.rise), 0);
  const topH = eaveH + maxRise;

  // 뷰 박스 (위로 −topH, 아래로 +1.65: 지면·해칭·캡션)
  const padL = 2.1, padR = 1.0, padT = 1.05, padB = 1.7;
  const vx = hMin - padL, vw = span + padL + padR;
  const vy = -(topH + padT), vh = topH + padT + padB;
  svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.innerHTML = '';
  const d = defsFor(svg);
  E('rect', { x: vx, y: vy, width: vw, height: vh, fill: COL.paper }, svg);
  E('rect', { x: vx, y: vy, width: vw, height: topH + padT, fill: COL.sky, opacity: 0.55 }, svg);

  // 지면 아래 흙
  const gnd = E('g', null, svg);
  E('rect', { x: vx, y: 0, width: vw, height: 0.75, fill: d.earth }, gnd);
  E('line', { x1: vx, y1: 0, x2: vx + vw, y2: 0, stroke: COL.ink, 'stroke-width': 0.07 }, gnd);

  const nearKey = (b) => {
    if (dir === 'S') return Math.max(...b.ds);
    if (dir === 'N') return -Math.min(...b.ds);
    if (dir === 'E') return Math.max(...b.ds);
    return -Math.min(...b.ds);
  };
  blocks.sort((a, b) => nearKey(a) - nearKey(b)); // 먼 블록 먼저

  const drawBlockRoof = (g, b) => {
    const [a, c] = b.hs;
    const mid = (a + c) / 2;
    const top = -(eaveH + b.rise);
    if (b.kind === 'flat') {
      E('rect', { x: a - 0.15, y: Y(eaveH + 0.3), width: (c - a) + 0.3, height: 0.3, fill: '#8E99A2', stroke: COL.ink, 'stroke-width': 0.04 }, g);
      E('rect', { x: a - 0.15, y: Y(eaveH + 0.42), width: 0.18, height: 0.42, fill: '#7C8892', stroke: COL.ink, 'stroke-width': 0.03 }, g);
      E('rect', { x: c - 0.03, y: Y(eaveH + 0.42), width: 0.18, height: 0.42, fill: '#7C8892', stroke: COL.ink, 'stroke-width': 0.03 }, g);
    } else if (b.kind === 'hip') {
      const long = Math.max(b.w, b.d), short = Math.min(b.w, b.d);
      const ridgeLen = Math.max(0, long - short);
      const r0 = mid - ridgeLen / 2, r1 = mid + ridgeLen / 2;
      E('polygon', { points: `${a},${Y(eaveH)} ${c},${Y(eaveH)} ${r1},${top} ${r0},${top}`, fill: COL.roof, stroke: COL.roofDark, 'stroke-width': 0.045 }, g);
      for (let i = 1; i < 4; i++) {
        const t = i / 4;
        E('line', { x1: a + (c - a) * t, y1: Y(eaveH), x2: r0 + (r1 - r0) * t, y2: top, stroke: COL.roofDark, 'stroke-width': 0.02, opacity: 0.5 }, g);
      }
    } else if (b.kind === 'shed') {
      E('polygon', { points: `${a},${Y(eaveH + 0.05)} ${c},${Y(eaveH + 0.05)} ${c},${Y(eaveH + b.rise)} ${a},${Y(eaveH + b.rise * 0.03)}`, fill: COL.roof, stroke: COL.roofDark, 'stroke-width': 0.045 }, g);
    } else {
      if (b.ridgeParallelToScreen) {
        E('rect', { x: a - 0.2, y: top, width: (c - a) + 0.4, height: b.rise, fill: COL.roof, stroke: COL.roofDark, 'stroke-width': 0.045 }, g);
        E('line', { x1: a - 0.2, y1: Y(eaveH), x2: a - 0.2, y2: top, stroke: COL.roofDark, 'stroke-width': 0.03 }, g);
      } else {
        E('polygon', { points: `${a - 0.25},${Y(eaveH)} ${c + 0.25},${Y(eaveH)} ${mid},${top}`, fill: COL.roof, stroke: COL.roofDark, 'stroke-width': 0.045 }, g);
        E('line', { x1: mid, y1: Y(eaveH), x2: mid, y2: top, stroke: COL.roofDark, 'stroke-width': 0.025, opacity: 0.5 }, g);
      }
    }
  };

  blocks.forEach((b) => {
    const g = E('g', null, svg);
    const [a, c] = b.hs;
    for (let f = 0; f < floors; f++) {
      const hTop = (f + 1) * floorH;
      E('rect', { x: a, y: Y(hTop), width: c - a, height: floorH, fill: COL.wall, stroke: COL.wallLine, 'stroke-width': 0.045 }, g);
      E('line', { x1: a, y1: Y(f * floorH), x2: c, y2: Y(f * floorH), stroke: COL.wallLine, 'stroke-width': 0.03, opacity: 0.5 }, g);
    }
    E('line', { x1: a, y1: 0, x2: a, y2: Y(eaveH), stroke: COL.wallLine, 'stroke-width': 0.055 }, g);
    E('line', { x1: c, y1: 0, x2: c, y2: Y(eaveH), stroke: COL.wallLine, 'stroke-width': 0.055 }, g);
    for (const { op, a: oa, b: ob, floor } of facadeOpen(rooms, openings, dir)) {
      const lo = Math.max(oa, a), hi = Math.min(ob, c);
      if (hi - lo < 0.15) continue;
      const base = floor * floorH;
      if (op.type === 'window') {
        const hb = base + op.sill, ht = hb + op.height;
        E('rect', { x: lo, y: Y(ht), width: hi - lo, height: op.height, fill: COL.winFill, stroke: COL.win, 'stroke-width': 0.055 }, g);
        E('line', { x1: lo, y1: Y((hb + ht) / 2), x2: hi, y2: Y((hb + ht) / 2), stroke: COL.win, 'stroke-width': 0.03 }, g);
        E('line', { x1: (lo + hi) / 2, y1: Y(ht), x2: (lo + hi) / 2, y2: Y(hb), stroke: COL.win, 'stroke-width': 0.03 }, g);
        E('line', { x1: lo, y1: Y(ht), x2: lo, y2: Y(hb), stroke: COL.win, 'stroke-width': 0.05 }, g);
        E('line', { x1: hi, y1: Y(ht), x2: hi, y2: Y(hb), stroke: COL.win, 'stroke-width': 0.05 }, g);
      } else {
        E('rect', { x: lo, y: Y(base + op.height), width: hi - lo, height: op.height, fill: COL.wood, stroke: COL.roofDark, 'stroke-width': 0.05 }, g);
        E('circle', { cx: hi - 0.15, cy: Y(base + 1.0), r: 0.05, fill: '#FBF8F1' }, g);
      }
    }
    drawBlockRoof(g, b);
  });

  // 치수선
  const g2 = E('g', null, svg);
  for (let f = 0; f < floors; f++) {
    vDim(g2, hMin - 0.7, Y((f + 1) * floorH), Y(f * floorH), `층고 ${floorH.toFixed(2)}`);
  }
  vDim(g2, hMin - 1.4, Y(eaveH), 0, `처마 ${eaveH.toFixed(2)}`);
  if (maxRise > 0.02) vDim(g2, hMin - 1.4, Y(topH), Y(eaveH), `용마루 ${topH.toFixed(2)}`);
  hDim(g2, hMin, hMax, -(topH + 0.55), `총 ${span.toFixed(2)} m`);

  text(g2, hMin + span / 2, 1.08, `${DIR_LABEL[dir]}측 입면도 (${realDirNote(state, dir)})`, { size: 0.34, weight: 700 });
  text(g2, hMin + span / 2, 1.46, `${(ROOF_TYPES[geo.roof] || ROOF_TYPES.gable).label} · ${floors}층 · 바닥면적 ${geo.floorArea.toFixed(1)}㎡`, { size: 0.25, fill: COL.inkSoft });
  return { span, topH };
}

/* 입면용: 이 방향의 외벽 창·문 */
export function facadeOpen(rooms, openings, dir) {
  const list = [];
  for (const op of openings) {
    if (op.dir !== dir) continue;
    const room = rooms.find(r => r.id === op.room);
    if (!room || isOutdoor(room)) continue;
    let e;
    try { e = openingExterior(room, op, rooms); } catch (err) { continue; }
    if (!e.exterior) continue;
    const [a, b] = openingInterval(room, op);
    list.push({ op, room, a, b, floor: room.floor || 0 });
  }
  return list;
}

function buildGeoLite(state) {
  const bld = state.building;
  const floors = Math.max(1, Math.min(2, bld.floors || 1));
  const floorH = bld.floorH || 2.4;
  const rooms = activeRooms(state);
  const indoor = rooms.filter(r => !isOutdoor(r));
  const top = state.rooms.filter(r => (r.floor || 0) === floors - 1 && !isOutdoor(r));
  let blocks = [];
  if (top.length) {
    const b = boundsOf(top);
    const area = top.reduce((s, r) => s + r.w * r.h, 0);
    const W = b.x1 - b.x0, D = b.y1 - b.y0;
    const mk = (x0, z0, x1, z1) => ({ x0, z0, x1, z1, w: x1 - x0, d: z1 - z0, ridgeAxis: (x1 - x0) >= (z1 - z0) ? 'x' : 'z' });
    if (area >= 0.9 * W * D || top.length <= 2) blocks = [mk(b.x0, b.y0, b.x1, b.y1)];
    else {
      const xs = [...new Set(top.flatMap(r => [r.x, r.x + r.w]))].sort((a, c) => a - c);
      let done = false;
      for (const xc of xs) {
        if (xc <= b.x0 + 0.3 || xc >= b.x1 - 0.3) continue;
        const L = top.filter(r => r.x + r.w <= xc + 0.02), R = top.filter(r => r.x >= xc - 0.02);
        if (!L.length || !R.length || L.length + R.length !== top.length) continue;
        const lb = boundsOf(L), rb = boundsOf(R);
        const la = L.reduce((s, r) => s + r.w * r.h, 0), ra = R.reduce((s, r) => s + r.w * r.h, 0);
        if (Math.abs(la - (lb.x1 - lb.x0) * (lb.y1 - lb.y0)) < 0.3 && Math.abs(ra - (rb.x1 - rb.x0) * (rb.y1 - rb.y0)) < 0.3) {
          blocks = [mk(lb.x0, lb.y0, lb.x1, lb.y1), mk(rb.x0, rb.y0, rb.x1, rb.y1)]; done = true; break;
        }
      }
      if (!done) blocks = [mk(b.x0, b.y0, b.x1, b.y1)];
    }
  }
  return { floors, floorH, rooms, floorArea: indoor.reduce((s, r) => s + r.w * r.h, 0), blocks, roof: bld.roof || 'gable' };
}

/* =====================================================================
   단면도
   ===================================================================== */
export function renderSection(svg, state, sec) {
  const geo = buildGeoLite(state);
  const floors = geo.floors, floorH = geo.floorH;
  const rooms = geo.rooms;
  const axis = sec.axis === 'x' ? 'x' : 'z';
  const pos = sec.pos;

  const hits = [];
  for (const r of rooms) {
    if (isOutdoor(r)) continue;
    if (axis === 'z') {
      if (r.y + 0.05 < pos && pos < r.y + r.h - 0.05) hits.push({ r, a: r.x, b: r.x + r.w, floor: r.floor || 0 });
    } else {
      if (r.x + 0.05 < pos && pos < r.x + r.w - 0.05) hits.push({ r, a: r.y, b: r.y + r.h, floor: r.floor || 0 });
    }
  }
  const all = hits.length ? hits : rooms.filter(r => !isOutdoor(r)).map(r => ({ r, a: axis === 'z' ? r.x : r.y, b: axis === 'z' ? r.x + r.w : r.y + r.h, floor: r.floor || 0 }));
  const sMin = Math.min(...all.map(h => h.a)), sMax = Math.max(...all.map(h => h.b));
  const span = sMax - sMin;
  const eaveH = floors * floorH;
  const rt = ROOF_TYPES[geo.roof] || ROOF_TYPES.gable;
  const topFloorHits = all.filter(h => h.floor === floors - 1);
  const tMin = topFloorHits.length ? Math.min(...topFloorHits.map(h => h.a)) : sMin;
  const tMax = topFloorHits.length ? Math.max(...topFloorHits.map(h => h.b)) : sMax;
  const rise = geo.roof === 'flat' ? 0.35 : (geo.roof === 'shed' ? rt.pitch * (tMax - tMin) : rt.pitch * ((tMax - tMin) / 2));
  const topH = eaveH + rise;

  const padL = 2.3, padR = 1.0, padT = 1.0, padB = 1.7;
  const vx = sMin - padL, vw = span + padL + padR;
  const vy = -(topH + padT), vh = topH + padT + padB;
  svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.innerHTML = '';
  const d = defsFor(svg);
  E('rect', { x: vx, y: vy, width: vw, height: vh, fill: COL.paper }, svg);
  E('rect', { x: vx, y: vy, width: vw, height: topH + padT, fill: COL.sky, opacity: 0.4 }, svg);

  // 지면 아래 흙
  const gl = E('g', null, svg);
  E('rect', { x: vx, y: 0, width: vw, height: 0.95, fill: d.earth }, gl);
  E('line', { x1: vx, y1: 0, x2: vx + vw, y2: 0, stroke: COL.ink, 'stroke-width': 0.07 }, gl);

  const g = E('g', null, svg);

  // ---- 기초·슬래브 ----
  for (const x of [sMin, sMax]) {
    E('rect', { x: x - 0.32, y: 0.17, width: 0.64, height: 0.38, fill: d.cut, stroke: COL.ink, 'stroke-width': 0.04 }, g);
    E('rect', { x: x - 0.2, y: 0, width: 0.4, height: 0.17, fill: d.cut, stroke: COL.ink, 'stroke-width': 0.035 }, g);
  }
  E('rect', { x: sMin - 0.15, y: 0, width: span + 0.3, height: 0.17, fill: COL.slab, stroke: COL.ink, 'stroke-width': 0.04 }, g);
  for (let f = 1; f < floors; f++) {
    E('rect', { x: sMin - 0.15, y: Y(f * floorH), width: span + 0.3, height: 0.2, fill: COL.slab, stroke: COL.ink, 'stroke-width': 0.04 }, g);
  }

  // ---- 벽체(절단)와 방 라벨 ----
  for (let f = 0; f < floors; f++) {
    const hs = all.filter(h => h.floor === f).sort((a, b) => a.a - b.a);
    if (!hs.length) continue;
    const y0h = f * floorH, y1h = (f + 1) * floorH;
    const edges = [...new Set(hs.flatMap(h => [Math.round(h.a * 100) / 100, Math.round(h.b * 100) / 100]))].sort((a, b) => a - b);
    for (const x of edges) {
      const isExt = x <= sMin + 0.03 || x >= sMax - 0.03;
      const w = isExt ? 0.22 : 0.14;
      E('rect', { x: x - w / 2, y: Y(y1h), width: w, height: y1h - y0h, fill: d.cut, stroke: COL.ink, 'stroke-width': 0.035 }, g);
    }
    E('line', { x1: hs[0].a, y1: Y(y1h - 0.03), x2: hs[hs.length - 1].b, y2: Y(y1h - 0.03), stroke: COL.inkSoft, 'stroke-width': 0.03, 'stroke-dasharray': '0.18 0.1' }, g);
    for (const h of hs) {
      const cx = (h.a + h.b) / 2, cy = Y(y1h - 0.55);
      if (h.b - h.a > 1.5) {
        text(g, cx, cy - 0.12, roomLabel(h.r), { size: 0.3, weight: 700 });
        text(g, cx, cy + 0.22, `${(h.b - h.a).toFixed(1)} m`, { size: 0.22, fill: COL.inkSoft });
      }
    }
    text(g, sMin - 0.28, Y(y0h + (y1h - y0h) / 2), `${f + 1}층`, { size: 0.28, weight: 700, fill: COL.terra, anchor: 'end' });
  }

  // ---- 지붕 구조 ----
  if (geo.roof === 'flat') {
    E('rect', { x: tMin - 0.2, y: Y(eaveH + 0.28), width: (tMax - tMin) + 0.4, height: 0.28, fill: COL.slab, stroke: COL.ink, 'stroke-width': 0.045 }, g);
    E('rect', { x: tMin - 0.2, y: Y(eaveH + 0.45), width: 0.2, height: 0.45, fill: COL.slab, stroke: COL.ink, 'stroke-width': 0.035 }, g);
    E('rect', { x: tMax, y: Y(eaveH + 0.45), width: 0.2, height: 0.45, fill: COL.slab, stroke: COL.ink, 'stroke-width': 0.035 }, g);
    E('rect', { x: tMin - 0.18, y: Y(eaveH - 0.01), width: (tMax - tMin) + 0.36, height: 0.07, fill: COL.insul }, g);
    text(g, (tMin + tMax) / 2, Y(eaveH + 0.6), '평지붕 — 우레탄 단열 + 파라펫', { size: 0.22, fill: COL.roofDark });
  } else if (geo.roof === 'shed') {
    const L = tMin - 0.35, R = tMax + 0.35, midX = (tMin + tMax) / 2;
    E('polygon', { points: `${L},${Y(eaveH + rise)} ${R},${Y(eaveH)} ${R},${Y(eaveH + 0.17)} ${L + 0.25},${Y(eaveH + rise + 0.12)}`, fill: COL.roof, stroke: COL.roofDark, 'stroke-width': 0.05 }, g);
    E('line', { x1: midX, y1: Y(eaveH), x2: midX, y2: Y(eaveH + rise / 2 - 0.1), stroke: COL.roofDark, 'stroke-width': 0.05 }, g);
    E('line', { x1: tMin, y1: Y(eaveH), x2: tMax, y2: Y(eaveH), stroke: COL.ink, 'stroke-width': 0.04 }, g);
    text(g, (tMin + tMax) / 2, Y(eaveH + rise + 0.35), '외쪽지붕 서까래', { size: 0.22, fill: COL.roofDark });
  } else {
    const L = tMin - 0.35, R = tMax + 0.35;
    const peakX = (tMin + tMax) / 2, peakH = eaveH + rise;
    E('polygon', { points: `${L},${Y(eaveH)} ${peakX},${Y(peakH)} ${peakX},${Y(peakH + 0.14)} ${L + 0.3},${Y(eaveH + 0.14)}`, fill: COL.roof, stroke: COL.roofDark, 'stroke-width': 0.05 }, g);
    E('polygon', { points: `${R},${Y(eaveH)} ${peakX},${Y(peakH)} ${peakX},${Y(peakH + 0.14)} ${R - 0.3},${Y(eaveH + 0.14)}`, fill: COL.roof, stroke: COL.roofDark, 'stroke-width': 0.05 }, g);
    E('line', { x1: tMin, y1: Y(eaveH), x2: tMax, y2: Y(eaveH), stroke: COL.ink, 'stroke-width': 0.05 }, g);
    E('line', { x1: peakX, y1: Y(eaveH), x2: peakX, y2: Y(peakH - 0.05), stroke: COL.roofDark, 'stroke-width': 0.06 }, g);
    E('line', { x1: tMin + 0.2, y1: Y(eaveH), x2: (tMin + peakX) / 2, y2: Y((eaveH + peakH) / 2 - 0.06), stroke: COL.roofDark, 'stroke-width': 0.035, opacity: 0.8 }, g);
    E('line', { x1: tMax - 0.2, y1: Y(eaveH), x2: (tMax + peakX) / 2, y2: Y((eaveH + peakH) / 2 - 0.06), stroke: COL.roofDark, 'stroke-width': 0.035, opacity: 0.8 }, g);
    E('line', { x1: L + 0.35, y1: Y(eaveH + 0.06), x2: peakX - 0.15, y2: Y(peakH - 0.12), stroke: COL.insul, 'stroke-width': 0.07 }, g);
    E('line', { x1: R - 0.35, y1: Y(eaveH + 0.06), x2: peakX + 0.15, y2: Y(peakH - 0.12), stroke: COL.insul, 'stroke-width': 0.07 }, g);
    text(g, peakX + 0.05, Y(peakH + 0.36), (geo.roof === 'hip' ? '우진각' : '박공') + '지붕 · 다락 트러스 · 단열', { size: 0.22, fill: COL.roofDark });
  }

  // ---- 치수선 ----
  const gd = E('g', null, svg);
  for (let f = 0; f < floors; f++) vDim(gd, sMin - 0.9, Y((f + 1) * floorH), Y(f * floorH), `층고 ${floorH.toFixed(2)}`);
  vDim(gd, sMin - 1.55, Y(eaveH), 0, `처마 ${eaveH.toFixed(2)}`);
  if (rise > 0.02) vDim(gd, sMin - 1.55, Y(topH), Y(eaveH), `용마루 ${topH.toFixed(2)}`);
  hDim(gd, sMin, sMax, -(topH + 0.55), `절단 폭 ${span.toFixed(2)} m`);

  const cutName = axis === 'z' ? "A–A' 동서 단면 (북쪽 바라봄)" : "A–A' 남북 단면 (동쪽 바라봄)";
  text(gd, sMin + span / 2, 1.1, cutName, { size: 0.34, weight: 700 });
  text(gd, sMin + span / 2, 1.48, `절단 위치 ${axis === 'z' ? '남북 y' : '동서 x'} = ${pos.toFixed(2)} m · 기초 줄기초+슬래브+벽체+지붕 구조`, { size: 0.24, fill: COL.inkSoft });
  return { span, topH };
}
