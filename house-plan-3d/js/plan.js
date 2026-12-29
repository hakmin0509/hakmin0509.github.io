/* =====================================================================
   하우스 플랜 3D — 평면도 편집기 & 평면 도면 (js/plan.js)
   ===================================================================== */
import { ROOM_TYPES, GRID, MIN_ROOM, DIR_LABEL } from './data.js';
import {
  DIRS, OPP, isOutdoor, roomArea, roomLabel, exteriorIntervals, neighborsOnSide,
  openingInterval, openingExterior, sideCoord, sideStart, sideLen, boundsOf,
  floorRooms, activeRooms, overlapsAny, r2
} from './geom.js';

const NS = 'http://www.w3.org/2000/svg';
export const FONT = "'Noto Sans KR','Malgun Gothic','Apple SD Gothic Neo',sans-serif";
let patternSeq = 0;
let planDrag = null;   // 편집기 포인터 드래그 상태(재렌더링 사이에 유지)

export function E(tag, attrs, parent, text) {
  const e = document.createElementNS(NS, tag);
  if (attrs) for (const k in attrs) { if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]); }
  if (text !== undefined && text !== null) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

const COL = {
  paper: '#F6F1E7', ink: '#2F4858', inkSoft: '#5C6F7B', grid: '#E4DACA', gridMajor: '#D5C8B2',
  wallExt: '#2F4858', wallInt: '#8B979E', terra: '#C0633F', wood: '#A97B54', win: '#3B6E8F', winFill: '#EAF2F7'
};

/* ---------- 방 채움·라벨 ---------- */
function drawRoomBody(parent, room, opts = {}) {
  const t = ROOM_TYPES[room.type] || ROOM_TYPES.bedroom;
  const g = E('g', { 'data-room': room.id, class: 'rm' }, parent);
  E('rect', {
    x: room.x, y: room.y, width: room.w, height: room.h,
    fill: t.color, stroke: 'none'
  }, g);
  if (isOutdoor(room)) {
    // 마당 빗금
    const svgEl = parent.ownerSVGElement;
    if (svgEl && !svgEl.dataset.pseq) svgEl.dataset.pseq = String(++patternSeq);
    const id = 'hatch-' + room.id + '-' + (svgEl ? svgEl.dataset.pseq : '0');
    const defs = parent.ownerSVGElement ? parent.ownerSVGElement.querySelector('defs') : null;
    if (defs && !defs.querySelector('#' + id)) {
      const pat = E('pattern', { id, width: 0.5, height: 0.5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
      E('line', { x1: 0, y1: 0, x2: 0, y2: 0.5, stroke: '#9CB08F', 'stroke-width': 0.06 }, pat);
    }
    if (defs) E('rect', { x: room.x, y: room.y, width: room.w, height: room.h, fill: `url(#${id})`, opacity: 0.7, 'pointer-events': 'none' }, g);
  }
  const cx = room.x + room.w / 2, cy = room.y + room.h / 2;
  const fs = Math.min(0.42, Math.max(0.24, room.w / 9));
  const showArea = opts.area !== false && room.w >= 1.4 && room.h >= 1.2;
  E('text', {
    x: cx, y: showArea ? cy - 0.08 : cy + fs * 0.35, 'text-anchor': 'middle',
    'font-family': FONT, 'font-size': fs, 'font-weight': 700, fill: COL.ink, 'pointer-events': 'none'
  }, g, roomLabel(room));
  if (showArea) {
    const pyeong = roomArea(room) / 3.3058;
    E('text', {
      x: cx, y: cy + fs * 0.75, 'text-anchor': 'middle',
      'font-family': FONT, 'font-size': fs * 0.68, fill: COL.inkSoft, 'pointer-events': 'none'
    }, g, `${roomArea(room).toFixed(1)}㎡·${pyeong.toFixed(1)}평`);
  }
  return g;
}

/* ---------- 벽체(외벽 두껍게 / 내벽 얇게) ---------- */
function drawWalls(parent, room, rooms, opts = {}) {
  const g = E('g', { class: 'walls', 'pointer-events': 'none' }, parent);
  const extW = opts.extW || 0.15, intW = opts.intW || 0.055;
  for (const dir of DIRS) {
    const ex = exteriorIntervals(room, dir, rooms);
    const line = sideCoord(room, dir);
    for (const [a, b] of ex) {
      if (dir === 'N' || dir === 'S') {
        E('line', { x1: a, y1: line, x2: b, y2: line, stroke: COL.wallExt, 'stroke-width': extW, 'stroke-linecap': 'square' }, g);
      } else {
        E('line', { x1: line, y1: a, x2: line, y2: b, stroke: COL.wallExt, 'stroke-width': extW, 'stroke-linecap': 'square' }, g);
      }
    }
    // 내벽: 이웃 방과 공유하는 구간 (중복 방지: 상대 id가 더 클 때만)
    for (const n of neighborsOnSide(room, dir, rooms)) {
      if (room.id > n.room.id) continue;
      if (dir === 'N' || dir === 'S') {
        E('line', { x1: n.a, y1: line, x2: n.b, y2: line, stroke: COL.wallInt, 'stroke-width': intW }, g);
      } else {
        E('line', { x1: line, y1: n.a, x2: line, y2: n.b, stroke: COL.wallInt, 'stroke-width': intW }, g);
      }
    }
  }
  return g;
}

/* ---------- 창·문 ---------- */
function drawOpening(parent, room, op, rooms, opts = {}) {
  const [a, b] = openingInterval(room, op);
  const line = sideCoord(room, op.dir);
  const horiz = (op.dir === 'N' || op.dir === 'S');
  const g = E('g', { 'data-op': op.id, 'data-room': room.id, class: 'op' }, parent);
  const sel = opts.selectedOp === op.id;
  if (op.type === 'window') {
    const t = 0.19;
    if (horiz) {
      E('rect', { x: a, y: line - t / 2, width: b - a, height: t, fill: COL.winFill, stroke: 'none' }, g);
      E('line', { x1: a, y1: line - 0.045, x2: b, y2: line - 0.045, stroke: COL.win, 'stroke-width': 0.04 }, g);
      E('line', { x1: a, y1: line + 0.045, x2: b, y2: line + 0.045, stroke: COL.win, 'stroke-width': 0.04 }, g);
      E('line', { x1: a, y1: line, x2: a, y2: line, stroke: COL.win, 'stroke-width': 0.04 }, g);
    } else {
      E('rect', { x: line - t / 2, y: a, width: t, height: b - a, fill: COL.winFill, stroke: 'none' }, g);
      E('line', { x1: line - 0.045, y1: a, x2: line - 0.045, y2: b, stroke: COL.win, 'stroke-width': 0.04 }, g);
      E('line', { x1: line + 0.045, y1: a, x2: line + 0.045, y2: b, stroke: COL.win, 'stroke-width': 0.04 }, g);
    }
    // 터치·드래그용 히트 영역
    if (horiz) E('line', { x1: a, y1: line, x2: b, y2: line, stroke: 'transparent', 'stroke-width': 0.55, 'stroke-linecap': 'round' }, g);
    else E('line', { x1: line, y1: a, x2: line, y2: b, stroke: 'transparent', 'stroke-width': 0.55, 'stroke-linecap': 'round' }, g);
  } else {
    // 문: 벽을 비우고 문짝+스윙 호
    const ext = openingExterior(room, op, rooms).exterior;
    const t = 0.24;
    if (horiz) E('rect', { x: a, y: line - t / 2, width: b - a, height: t, fill: COL.paper, stroke: 'none' }, g);
    else E('rect', { x: line - t / 2, y: a, width: t, height: b - a, fill: COL.paper, stroke: 'none' }, g);
    const w = b - a;
    let hinge, leaf, sweep;
    if (op.dir === 'N') {
      hinge = [a, line]; leaf = [a, line + (ext ? -w : w)]; sweep = ext ? -1 : 1;
      E('line', { x1: a, y1: line, x2: a, y2: leaf[1], stroke: COL.wood, 'stroke-width': 0.07 }, g);
      E('path', { d: `M ${a} ${leaf[1]} A ${w} ${w} 0 0 ${sweep === 1 ? 0 : 1} ${a + w} ${line}`, fill: 'none', stroke: COL.wood, 'stroke-width': 0.035, 'stroke-dasharray': '0.12 0.08' }, g);
    } else if (op.dir === 'S') {
      hinge = [a, line]; leaf = [a, line + (ext ? w : -w)]; sweep = ext ? 1 : -1;
      E('line', { x1: a, y1: line, x2: a, y2: leaf[1], stroke: COL.wood, 'stroke-width': 0.07 }, g);
      E('path', { d: `M ${a} ${leaf[1]} A ${w} ${w} 0 0 ${sweep === 1 ? 1 : 0} ${a + w} ${line}`, fill: 'none', stroke: COL.wood, 'stroke-width': 0.035, 'stroke-dasharray': '0.12 0.08' }, g);
    } else if (op.dir === 'W') {
      hinge = [line, a]; leaf = [line + (ext ? -w : w), a]; sweep = ext ? -1 : 1;
      E('line', { x1: line, y1: a, x2: leaf[0], y2: a, stroke: COL.wood, 'stroke-width': 0.07 }, g);
      E('path', { d: `M ${leaf[0]} ${a} A ${w} ${w} 0 0 ${sweep === 1 ? 1 : 0} ${line} ${a + w}`, fill: 'none', stroke: COL.wood, 'stroke-width': 0.035, 'stroke-dasharray': '0.12 0.08' }, g);
    } else {
      hinge = [line, a]; leaf = [line + (ext ? w : -w), a]; sweep = ext ? 1 : -1;
      E('line', { x1: line, y1: a, x2: leaf[0], y2: a, stroke: COL.wood, 'stroke-width': 0.07 }, g);
      E('path', { d: `M ${leaf[0]} ${a} A ${w} ${w} 0 0 ${sweep === 1 ? 0 : 1} ${line} ${a + w}`, fill: 'none', stroke: COL.wood, 'stroke-width': 0.035, 'stroke-dasharray': '0.12 0.08' }, g);
    }
    if (op.dir === 'N' || op.dir === 'S') E('line', { x1: a, y1: line, x2: b, y2: line, stroke: 'transparent', 'stroke-width': 0.6 }, g);
    else E('line', { x1: line, y1: a, x2: line, y2: b, stroke: 'transparent', 'stroke-width': 0.6 }, g);
  }
  if (sel) {
    const pad = 0.16;
    if (horiz) E('rect', { x: a - pad, y: line - 0.36, width: (b - a) + pad * 2, height: 0.72, fill: 'none', stroke: COL.terra, 'stroke-width': 0.05, 'stroke-dasharray': '0.14 0.1', 'pointer-events': 'none' }, g);
    else E('rect', { x: line - 0.36, y: a - pad, width: 0.72, height: (b - a) + pad * 2, fill: 'none', stroke: COL.terra, 'stroke-width': 0.05, 'stroke-dasharray': '0.14 0.1', 'pointer-events': 'none' }, g);
  }
  return g;
}

/* ---------- 공통: 격자 + 방 + 벽 + 창호 ---------- */
function drawBase(svg, state, rooms, opts = {}) {
  const b = boundsOf(rooms);
  const pad = opts.pad !== undefined ? opts.pad : 1.0;
  const vx = b.x0 - pad, vy = b.y0 - pad, vw = (b.x1 - b.x0) + pad * 2, vh = (b.y1 - b.y0) + pad * 2;
  svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  svg.innerHTML = '';
  const defs = E('defs', null, svg);
  E('rect', { x: vx, y: vy, width: vw, height: vh, fill: opts.bg || COL.paper }, svg);
  // 격자
  const gridG = E('g', { 'pointer-events': 'none' }, svg);
  const gx0 = Math.floor(vx / 1) * 1, gx1 = vx + vw, gy0 = Math.floor(vy / 1) * 1, gy1 = vy + vh;
  if (opts.showGrid !== false) {
    for (let x = gx0; x <= gx1; x += 1) {
      E('line', { x1: x, y1: vy, x2: x, y2: vy + vh, stroke: COL.grid, 'stroke-width': 0.02 }, gridG);
    }
    for (let y = gy0; y <= gy1; y += 1) {
      E('line', { x1: vx, y1: y, x2: vx + vw, y2: y, stroke: COL.grid, 'stroke-width': 0.02 }, gridG);
    }
  }
  if (opts.showGridMinor !== false) {
    for (let x = gx0; x <= gx1; x += GRID) {
      for (let y = gy0; y <= gy1; y += GRID) {
        E('circle', { cx: x, cy: y, r: 0.025, fill: COL.gridMajor, opacity: 0.6 }, gridG);
      }
    }
  }
  const roomLayer = E('g', { class: 'rooms' }, svg);
  const wallLayer = E('g', { class: 'walls-all' }, svg);
  const opLayer = E('g', { class: 'ops' }, svg);
  for (const room of rooms) drawRoomBody(roomLayer, room, opts);
  for (const room of rooms) drawWalls(wallLayer, room, rooms, opts.wallStyle);
  for (const op of (state.openings || [])) {
    const room = rooms.find(r => r.id === op.room);
    if (!room) continue;
    drawOpening(opLayer, room, op, rooms, { selectedOp: opts.selectedOp });
  }
  // 방 선택 하이라이트
  if (opts.selectedRoom) {
    const room = rooms.find(r => r.id === opts.selectedRoom);
    if (room) {
      E('rect', { x: room.x, y: room.y, width: room.w, height: room.h, fill: 'none', stroke: COL.terra, 'stroke-width': 0.09, 'stroke-dasharray': '0.2 0.14', 'pointer-events': 'none' }, svg);
    }
  }
  return { b, vx, vy, vw, vh };
}

/* ---------- 나침반(북쪽 화살표) ---------- */
function drawNorth(svg, x, y, r, label) {
  const g = E('g', { 'pointer-events': 'none' }, svg);
  E('circle', { cx: x, cy: y, r, fill: '#FBF8F1', stroke: COL.ink, 'stroke-width': 0.04 }, g);
  E('polygon', { points: `${x},${y - r * 0.78} ${x - r * 0.3},${y + r * 0.55} ${x},${y + r * 0.28} ${x + r * 0.3},${y + r * 0.55}`, fill: COL.ink }, g);
  E('polygon', { points: `${x},${y - r * 0.78} ${x - r * 0.3},${y + r * 0.55} ${x},${y + r * 0.28}`, fill: COL.terra }, g);
  E('text', { x, y: y - r - 0.12, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': r * 0.9, 'font-weight': 800, fill: COL.ink }, g, 'N');
  if (label !== false) E('text', { x, y: y + r + r * 0.8, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': r * 0.55, fill: COL.inkSoft }, g, '북쪽(상단)');
  return g;
}

/* =====================================================================
   1) 편집기
   ===================================================================== */
export function renderPlanEditor(svg, state, ctx) {
  const floor = state.ui.floor || 0;
  const rooms = floorRooms(state, floor);
  const info = drawBase(svg, state, rooms, {
    pad: 1.65, selectedRoom: state.ui.selectedRoom, selectedOp: state.ui.selectedOp, showGridMinor: true
  });
  drawNorth(svg, info.b.x1 + 0.55, info.b.y0 - 0.5, 0.38);

  // 크기 조절 핸들
  if (state.ui.selectedRoom) {
    const room = rooms.find(r => r.id === state.ui.selectedRoom);
    if (room) {
      const h = E('g', { 'data-handle': 'resize', 'data-room': room.id, class: 'handle', style: 'cursor:nwse-resize' }, svg);
      E('rect', { x: room.x + room.w - 0.3, y: room.y + room.h - 0.3, width: 0.6, height: 0.6, rx: 0.08, fill: COL.terra, stroke: '#FBF8F1', 'stroke-width': 0.05 }, h);
      E('line', { x1: room.x + room.w - 0.18, y1: room.y + room.h - 0.02, x2: room.x + room.w - 0.02, y2: room.y + room.h - 0.18, stroke: '#fff', 'stroke-width': 0.045 }, h);
      E('line', { x1: room.x + room.w - 0.24, y1: room.y + room.h + 0.04, x2: room.x + room.w + 0.04, y2: room.y + room.h - 0.24, stroke: '#fff', 'stroke-width': 0.045 }, h);
    }
  }

  // --- 포인터 상호작용 ---
  const toM = (ev) => {
    const ctm = svg.getScreenCTM();
    if (!ctm) return { x: 0, y: 0 };
    const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
    return { x: pt.x, y: pt.y };
  };
  const snapTo = (v, g) => Math.round(v / g) * g;

  const onDown = (ev) => {
    const t = ev.target;
    const pt = toM(ev);
    const opEl = t.closest ? t.closest('[data-op]') : null;
    const handleEl = t.closest ? t.closest('[data-handle="resize"]') : null;
    const roomEl = t.closest ? t.closest('[data-room]') : null;
    if (handleEl) {
      const room = rooms.find(r => r.id === handleEl.getAttribute('data-room'));
      if (!room) return;
      planDrag = { mode: 'resize', id: room.id, startX: pt.x, startY: pt.y, orig: { ...room } };
      state.ui.selectedRoom = room.id; state.ui.selectedOp = null;
      svg.setPointerCapture && svg.setPointerCapture(ev.pointerId);
      ev.preventDefault();
      ctx.onSelect && ctx.onSelect(room.id);
      return;
    }
    if (opEl) {
      const room = rooms.find(r => r.id === opEl.getAttribute('data-room'));
      const op = state.openings.find(o => o.id === opEl.getAttribute('data-op'));
      if (!room || !op) return;
      planDrag = { mode: 'op', id: op.id, roomId: room.id, start: pt, orig: { ...op } };
      state.ui.selectedRoom = room.id; state.ui.selectedOp = op.id;
      svg.setPointerCapture && svg.setPointerCapture(ev.pointerId);
      ev.preventDefault();
      ctx.onSelect && ctx.onSelect(room.id, op.id);
      return;
    }
    if (roomEl) {
      const room = rooms.find(r => r.id === roomEl.getAttribute('data-room'));
      if (!room) return;
      planDrag = { mode: 'move', id: room.id, startX: pt.x, startY: pt.y, orig: { ...room }, moved: false };
      state.ui.selectedRoom = room.id; state.ui.selectedOp = null;
      svg.setPointerCapture && svg.setPointerCapture(ev.pointerId);
      ev.preventDefault();
      ctx.onSelect && ctx.onSelect(room.id, null);
      return;
    }
    state.ui.selectedRoom = null; state.ui.selectedOp = null;
    ctx.onSelect && ctx.onSelect(null, null);
  };

  const onMove = (ev) => {
    const drag = planDrag;
    if (!drag) return;
    const pt = toM(ev);
    if (drag.mode === 'move') {
      const room = rooms.find(r => r.id === drag.id);
      if (!room) return;
      const nx = Math.max(0, snapTo(drag.orig.x + (pt.x - drag.startX), GRID));
      const ny = Math.max(0, snapTo(drag.orig.y + (pt.y - drag.startY), GRID));
      if (nx !== room.x || ny !== room.y) { room.x = r2(nx); room.y = r2(ny); drag.moved = true; ctx.onLiveChange && ctx.onLiveChange(); }
    } else if (drag.mode === 'resize') {
      const room = rooms.find(r => r.id === drag.id);
      if (!room) return;
      const nw = Math.max(MIN_ROOM, snapTo(drag.orig.w + (pt.x - drag.startX), GRID));
      const nh = Math.max(MIN_ROOM, snapTo(drag.orig.h + (pt.y - drag.startY), GRID));
      if (nw !== room.w || nh !== room.h) {
        room.w = r2(nw); room.h = r2(nh);
        clampOpenings(room, state, rooms);
        drag.moved = true; ctx.onLiveChange && ctx.onLiveChange();
      }
    } else if (drag.mode === 'op') {
      const room = rooms.find(r => r.id === drag.roomId);
      const op = state.openings.find(o => o.id === drag.id);
      if (!room || !op) return;
      const L = sideLen(room, op.dir);
      const axis = (op.dir === 'N' || op.dir === 'S') ? pt.x : pt.y;
      const base = sideStart(room, op.dir);
      let pos = snapTo(axis - base - op.width / 2, GRID / 2);
      pos = Math.max(0, Math.min(L - op.width, pos));
      if (Math.abs(pos - op.pos) > 1e-6) { op.pos = r2(pos); drag.moved = true; ctx.onLiveChange && ctx.onLiveChange(); }
    }
  };
  const onUp = (ev) => {
    const drag = planDrag;
    if (!drag) return;
    planDrag = null;
    try { svg.releasePointerCapture && svg.releasePointerCapture(ev.pointerId); } catch (e) { /* noop */ }
    ctx.onCommit && ctx.onCommit(drag);
  };

  svg.onpointerdown = onDown;
  svg.onpointermove = onMove;
  svg.onpointerup = onUp;
  svg.onpointercancel = onUp;
}

export function clampOpenings(room, state) {
  for (const op of (state.openings || [])) {
    if (op.room !== room.id) continue;
    const L = sideLen(room, op.dir);
    if (op.width > L) op.width = Math.max(0.5, Math.floor(L * 2) / 2);
    op.pos = Math.max(0, Math.min(L - op.width, op.pos));
  }
}

/* =====================================================================
   2) 도면용 평면도 (치수선·절단선 포함)
   ===================================================================== */
export function renderPlanSheet(svg, state, opts = {}) {
  const floor = opts.floor !== undefined ? opts.floor : (state.ui.floor || 0);
  const rooms = floorRooms(state, floor);
  const padL = 2.2, padT = 2.2, padR = 1.2, padB = 1.4;
  const b = boundsOf(rooms);
  const vx = b.x0 - padL, vy = b.y0 - padT, vw = (b.x1 - b.x0) + padL + padR, vh = (b.y1 - b.y0) + padT + padB;
  drawBase(svg, state, rooms, { pad: 1.2, selectedRoom: null, selectedOp: null, showGridMinor: false, showGrid: false, bg: '#FBF8F1' });
  // viewBox는 drawBase가 pad 1.2로 잡았으므로 덮어쓴다
  svg.setAttribute('viewBox', `${vx} ${vy} ${vw} ${vh}`);
  const bg = E('rect', { x: vx, y: vy, width: vw, height: vh, fill: '#FBF8F1' }, svg);
  svg.insertBefore(bg, svg.firstChild);

  const g = E('g', { 'pointer-events': 'none' }, svg);
  // ---- 치수선: 상단 체인 + 전체 ----
  const xs = [...new Set(rooms.flatMap(r => [r2(r.x), r2(r.x + r.w)]))].sort((a, c) => a - c);
  const ys = [...new Set(rooms.flatMap(r => [r2(r.y), r2(r.y + r.h)]))].sort((a, c) => a - c);
  const dim = (x1, y1, x2, y2, label, off = 0) => {
    E('line', { x1, y1, x2, y2, stroke: COL.inkSoft, 'stroke-width': 0.03 }, g);
    const horiz = y1 === y2;
    const t = 0.12;
    if (horiz) {
      E('line', { x1, y1: y1 - t, x2: x1, y2: y1 + t, stroke: COL.inkSoft, 'stroke-width': 0.04 }, g);
      E('line', { x1: x2, y1: y2 - t, x2: x2, y2: y2 + t, stroke: COL.inkSoft, 'stroke-width': 0.04 }, g);
      E('text', { x: (x1 + x2) / 2, y: y1 - 0.1, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': 0.26, fill: COL.ink }, g, label);
    } else {
      E('line', { x1: x1 - t, y1, x2: x1 + t, y2: y1, stroke: COL.inkSoft, 'stroke-width': 0.04 }, g);
      E('line', { x1: x2 - t, y1: y2, x2: x2 + t, y2: y2, stroke: COL.inkSoft, 'stroke-width': 0.04 }, g);
      E('text', { x: x1 - 0.12, y: (y1 + y2) / 2, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': 0.26, fill: COL.ink, transform: `rotate(-90 ${x1 - 0.12} ${(y1 + y2) / 2})` }, g, label);
    }
  };
  const yTop = b.y0 - 0.75, yTop2 = b.y0 - 1.55;
  for (let i = 0; i < xs.length - 1; i++) {
    if (xs[i + 1] - xs[i] > 0.05) dim(xs[i], yTop, xs[i + 1], yTop, (xs[i + 1] - xs[i]).toFixed(2));
  }
  dim(b.x0, yTop2, b.x1, yTop2, `총 ${(b.x1 - b.x0).toFixed(2)} m`);
  const xLeft = b.x0 - 0.75, xLeft2 = b.x0 - 1.65;
  for (let i = 0; i < ys.length - 1; i++) {
    if (ys[i + 1] - ys[i] > 0.05) dim(xLeft, ys[i], xLeft, ys[i + 1], (ys[i + 1] - ys[i]).toFixed(2));
  }
  dim(xLeft2, b.y0, xLeft2, b.y1, `총 ${(b.y1 - b.y0).toFixed(2)} m`);

  // ---- 절단선 (A-A') ----
  if (opts.showCut) {
    const sec = opts.section; // {axis:'x'|'z', pos}
    if (sec && sec.axis === 'z') {
      const y = sec.pos;
      E('line', { x1: b.x0 - 1.0, y1: y, x2: b.x1 + 0.9, y2: y, stroke: COL.terra, 'stroke-width': 0.06, 'stroke-dasharray': '0.35 0.16 0.08 0.16' }, g);
      E('circle', { cx: b.x0 - 1.0, cy: y - 0.45, r: 0.26, fill: COL.terra }, g);
      E('text', { x: b.x0 - 1.0, y: y - 0.37, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': 0.3, 'font-weight': 800, fill: '#fff' }, g, 'A');
      E('circle', { cx: b.x1 + 0.9, cy: y - 0.45, r: 0.26, fill: COL.terra }, g);
      E('text', { x: b.x1 + 0.9, y: y - 0.37, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': 0.3, 'font-weight': 800, fill: '#fff' }, g, 'A');
    } else if (sec) {
      const x = sec.pos;
      E('line', { x1: x, y1: b.y0 - 1.0, x2: x, y2: b.y1 + 0.9, stroke: COL.terra, 'stroke-width': 0.06, 'stroke-dasharray': '0.35 0.16 0.08 0.16' }, g);
      E('circle', { cx: x + 0.45, cy: b.y0 - 1.0, r: 0.26, fill: COL.terra }, g);
      E('text', { x: x + 0.45, y: b.y0 - 0.92, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': 0.3, 'font-weight': 800, fill: '#fff' }, g, 'A');
      E('circle', { cx: x + 0.45, cy: b.y1 + 0.9, r: 0.26, fill: COL.terra }, g);
      E('text', { x: x + 0.45, y: b.y1 + 0.98, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': 0.3, 'font-weight': 800, fill: '#fff' }, g, 'A');
    }
  }
  drawNorth(svg, vx + vw - 0.6, vy + 0.92, 0.34, false);
  return { viewBox: [vx, vy, vw, vh], bounds: b };
}
