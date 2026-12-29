/* =====================================================================
   하우스 플랜 3D — 앱 진입점 (js/app.js)
   상태 저장(localStorage) · 탭 · 편집기 인스펙터 · 3도면 · 3D · 위치분석 · 근거탭
   ===================================================================== */
import {
  APP, ROOM_TYPES, ROOM_PALETTE, ROOF_TYPES, DIRS, DIR_LABEL, DIR_LABEL_LONG,
  CITIES, SEASONS, GRID, MIN_ROOM, PAPERS, REPOS, REPO_NOTE, DISCLAIMER, buildPresets
} from './data.js';
import {
  buildGeometry, activeRooms, floorRooms, isOutdoor, roomArea, roomLabel, freeSpot,
  boundsOf, openingExterior, openingInterval, sideLen, sideStart, sideCoord, exteriorIntervals,
  neighborsOnSide, r2, roofBlocks
} from './geom.js';
import { renderPlanEditor, renderPlanSheet, clampOpenings, FONT } from './plan.js';
import { renderElevation, renderSection, realDirNote } from './drawings.js';
import { analyze, solarPosition, seasonStats, azimuthToDir, realAzimuth, angDiff } from './analysis.js';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => Array.from(root.querySelectorAll(s));
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pyeong = (a) => a / 3.3058;

/* =====================================================================
   상태
   ===================================================================== */
let presetsCache = null;
function getPresets() {
  if (!presetsCache) presetsCache = buildPresets();
  return presetsCache;
}

function defaultSectPos(p, axis = 'z') {
  const b = boundsOf(p.rooms.filter(r => (r.floor || 0) === 0 && !(ROOM_TYPES[r.type] || {}).outdoor));
  return r2(axis === 'z' ? (b.y0 + b.y1) / 2 : (b.x0 + b.x1) / 2);
}

function stateFromPreset(p) {
  return {
    v: 1,
    building: { ...p.building },
    rooms: p.rooms.map(r => ({ ...r })),
    openings: p.openings.map(o => ({ ...o })),
    ui: {
      tab: 'design', floor: 0, draw: 'plan', elevDir: 'S', sectAxis: 'z',
      sectPos: defaultSectPos(p, 'z'), season: 'summer', hour: 12, roof3d: true,
      selectedRoom: null, selectedOp: null
    }
  };
}

function freshState() { return stateFromPreset(getPresets()[0]); }

function loadState() {
  try {
    const raw = localStorage.getItem(APP.storageKey);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !Array.isArray(s.rooms) || !s.building) return null;
    // 기본값 보정
    s.openings = Array.isArray(s.openings) ? s.openings : [];
    s.ui = Object.assign({
      tab: 'design', floor: 0, draw: 'plan', elevDir: 'S', sectAxis: 'z', sectPos: 4.5,
      season: 'summer', hour: 12, roof3d: true, selectedRoom: null, selectedOp: null
    }, s.ui || {});
    s.ui.selectedRoom = null; s.ui.selectedOp = null;
    s.ui.tab = 'design';
    if (!['design', 'drawings', 'view3d', 'analysis', 'evidence'].includes(s.ui.tab)) s.ui.tab = 'design';
    for (const r of s.rooms) { r.floor = r.floor || 0; }
    if (!CITIES.find(c => c.id === s.building.city)) { s.building.city = 'seoul'; s.building.lat = 37.57; }
    return s;
  } catch (e) { return null; }
}
function save() {
  try { localStorage.setItem(APP.storageKey, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

let state = null;
let sceneDirty = true;

/* =====================================================================
   토스트
   ===================================================================== */
let toastTimer = null;
function toast(msg) {
  const t = $('#toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

/* =====================================================================
   탭
   ===================================================================== */
const TAB_IDS = ['design', 'drawings', 'view3d', 'analysis', 'evidence'];
function setTab(tab) {
  if (!TAB_IDS.includes(tab)) return;
  state.ui.tab = tab;
  $$('.tab').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  $$('.pane').forEach(p => p.classList.toggle('on', p.dataset.pane === tab));
  renderActiveTab();
  if (typeof window !== 'undefined') window.scrollTo(0, 0);
}

function renderActiveTab() {
  const tab = state.ui.tab;
  if (tab === 'design') renderDesign();
  else if (tab === 'drawings') renderDrawings();
  else if (tab === 'view3d') render3D();
  else if (tab === 'analysis') renderAnalysis();
  else if (tab === 'evidence') renderEvidence();
}

function markDirty3D() { sceneDirty = true; }

/* =====================================================================
   ① 설계 화면
   ===================================================================== */
const editorCtx = {
  onSelect: (rid, oid) => {
    state.ui.selectedRoom = rid; state.ui.selectedOp = oid;
    save();
    renderEditor(); renderInspector();
  },
  onLiveChange: () => { renderEditor(); },
  onCommit: () => {
    save(); markDirty3D();
    renderEditor(); renderInspector();
  }
};

function renderDesign() {
  if (state.ui.floor >= state.building.floors) state.ui.floor = 0;
  renderEditor();
  renderInspector();
  renderSettings();
}

function renderEditor() {
  const svg = $('#planEditor');
  renderPlanEditor(svg, state, editorCtx);
  renderSummary();
  renderFloorTabs();
}

function renderFloorTabs() {
  const row = $('#floorTabsRow');
  const seg = $('#segEditFloor');
  row.hidden = state.building.floors < 2;
  $$('button', seg).forEach(b => b.classList.toggle('on', Number(b.dataset.efloor) === state.ui.floor));
}

function renderSummary() {
  const g = buildGeometry(state);
  const site = Math.max(1, state.building.siteArea || 200);
  const coverage = (g.floor0Area / site) * 100;
  const el = $('#designSummary');
  const bld = state.building;
  const outdoor = g.outdoorArea > 0 ? `<span class="pill">마당·테라스<b>${g.outdoorArea.toFixed(1)}㎡</b></span>` : '';
  el.innerHTML = `
    <span class="pill">연면적<b>${g.floorArea.toFixed(1)}㎡ · ${pyeong(g.floorArea).toFixed(1)}평</b></span>
    ${outdoor}
    <span class="pill">1층 바닥<b>${g.floor0Area.toFixed(1)}㎡</b></span>
    <span class="pill">건폐율(참고)<b>${coverage.toFixed(1)}%</b> <small>(대지 ${site}㎡)</small></span>
    <span class="pill">창 <b>${g.windowCount}개</b> · 문 <b>${g.doorCount}개</b></span>
    <span class="pill">${bld.floors}층 · 층고 ${bld.floorH.toFixed(1)}m · ${ROOF_TYPES[bld.roof].label}</span>
  `;
}

function buildPalette() {
  const box = $('#palette');
  box.innerHTML = ROOM_PALETTE.map(t => {
    const rt = ROOM_TYPES[t];
    return `<button class="chip room" data-addroom="${t}" title="${esc(rt.label)} 추가"><i style="background:${rt.color}"></i>${esc(rt.label)}</button>`;
  }).join('') + `<button class="chip room" data-addroom="yard"><i style="background:${ROOM_TYPES.yard.color}"></i>마당/테라스</button>`;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-addroom]');
    if (!b) return;
    addRoom(b.dataset.addroom);
  });
}

function addRoom(type) {
  const floor = state.ui.floor || 0;
  const big = ['living', 'family', 'kitchen'].includes(type);
  const w = big ? 3.6 : 3.0, h = big ? 3.3 : 3.0;
  const rooms = floorRooms(state, floor);
  const pos = freeSpot(rooms, w, h, floor);
  const room = { id: 'r' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), type, name: ROOM_TYPES[type].label, x: r2(pos.x), y: r2(pos.y), w, h, floor };
  state.rooms.push(room);
  state.ui.selectedRoom = room.id; state.ui.selectedOp = null;
  save(); markDirty3D();
  renderDesign();
  toast(`${ROOM_TYPES[type].label} 추가 — 도면에서 드래그해 배치하세요`);
}

/* ---- 인스펙터 ---- */
function renderInspector() {
  const box = $('#inspector');
  const rooms = floorRooms(state, state.ui.floor || 0);
  const room = rooms.find(r => r.id === state.ui.selectedRoom);
  if (!room) {
    box.innerHTML = `<h3>선택한 방</h3>
      <p class="insp-empty">도면의 방을 탭하면 이름·유형 변경, 변별 <b>창/문 추가</b>, 크기 조절(우하단 핸들)을 할 수 있습니다.<br>
      • 방을 드래그해 이동 · 우하단 주황 핸들로 크기 조절(0.3m 스냅)<br>
      • 창·문을 드래그해 벽을 따라 이동<br>
      • 모든 변경은 이 기기에 자동 저장됩니다.</p>`;
    return;
  }
  const rt = ROOM_TYPES[room.type] || ROOM_TYPES.bedroom;
  const ops = (state.openings || []).filter(o => o.room === room.id);
  const sideRows = DIRS.map(dir => {
    const ex = exteriorIntervals(room, dir, rooms).reduce((s, [a, b]) => s + (b - a), 0);
    const total = sideLen(room, dir);
    const shared = total - ex;
    const kind = ex > 0.05 ? (shared > 0.05 ? '일부 외벽' : '외벽') : '내벽';
    const cnt = ops.filter(o => o.dir === dir);
    const nWin = cnt.filter(o => o.type === 'window').length, nDoor = cnt.filter(o => o.type === 'door').length;
    return `<div class="side-row">
      <div class="sd">${DIR_LABEL[dir]} ${dir}<small>창${nWin} 문${nDoor}</small></div>
      <div class="ext">${kind} (${ex.toFixed(1)}m)</div>
      <button class="mini" data-add-op="window" data-dir="${dir}" title="${DIR_LABEL[dir]}쪽 벽에 창 추가">+창</button>
      <button class="mini" data-add-op="door" data-dir="${dir}" title="${DIR_LABEL[dir]}쪽 벽에 문 추가">+문</button>
    </div>`;
  }).join('');
  const opRows = ops.map(op => `<div class="op-row ${op.id === state.ui.selectedOp ? 'sel' : ''}" data-op-row="${op.id}">
      <span class="op-name">${DIR_LABEL[op.dir]} ${op.type === 'window' ? '창' : '문'}</span>
      <span class="op-dim">${op.width.toFixed(1)}×${op.height.toFixed(1)}m</span>
      <button class="mini" data-op-w="-0.3" data-op-id="${op.id}" title="너비 줄이기">−</button>
      <button class="mini" data-op-w="0.3" data-op-id="${op.id}" title="너비 늘리기">+</button>
      <button class="mini danger" data-op-del="${op.id}" title="삭제">×</button>
    </div>`).join('');
  const typeOpts = Object.entries(ROOM_TYPES).map(([k, v]) => `<option value="${k}" ${k === room.type ? 'selected' : ''}>${esc(v.label)}</option>`).join('');
  box.innerHTML = `
    <h3>선택한 방</h3>
    <div class="room-head">
      <input type="text" id="inpRoomName" value="${esc(room.name)}" maxlength="12" aria-label="방 이름">
      <select id="selRoomType" aria-label="방 유형">${typeOpts}</select>
    </div>
    <div class="meta-line"><span>면적 <b>${roomArea(room).toFixed(2)}㎡ · ${pyeong(roomArea(room)).toFixed(1)}평</b></span>
      <span>x ${room.x.toFixed(1)} · y ${room.y.toFixed(1)} · ${room.w.toFixed(1)}×${room.h.toFixed(1)} m</span></div>
    <div>${sideRows}</div>
    ${opRows ? `<div class="op-list">${opRows}</div>` : ''}
    <button class="mini danger room-del" id="btnDelRoom">이 방 삭제</button>`;
}

let inspectorTimer = null;
function bindInspectorEvents() {
  const box = $('#inspector');
  box.addEventListener('click', (e) => {
    const room = floorRooms(state, state.ui.floor || 0).find(r => r.id === state.ui.selectedRoom);
    if (!room) return;
    const addBtn = e.target.closest('[data-add-op]');
    if (addBtn) { addOpening(room, addBtn.dataset.dir, addBtn.dataset.addOp); return; }
    const wBtn = e.target.closest('[data-op-w]');
    if (wBtn) {
      const op = state.openings.find(o => o.id === wBtn.dataset.opId);
      if (!op) return;
      const L = sideLen(room, op.dir);
      const nw = clamp(r2(op.width + Number(wBtn.dataset.opW)), 0.6, Math.min(L, 6));
      op.width = nw;
      op.pos = clamp(op.pos, 0, Math.max(0, L - op.width));
      save(); markDirty3D(); renderEditor(); renderInspector();
      return;
    }
    const delBtn = e.target.closest('[data-op-del]');
    if (delBtn) {
      state.openings = state.openings.filter(o => o.id !== delBtn.dataset.opDel);
      if (state.ui.selectedOp === delBtn.dataset.opDel) state.ui.selectedOp = null;
      save(); markDirty3D(); renderEditor(); renderInspector();
      return;
    }
    const row = e.target.closest('[data-op-row]');
    if (row) {
      state.ui.selectedOp = row.dataset.opRow;
      renderEditor(); renderInspector();
      return;
    }
    if (e.target.closest('#btnDelRoom')) {
      state.rooms = state.rooms.filter(r => r.id !== room.id);
      state.openings = (state.openings || []).filter(o => o.room !== room.id);
      state.ui.selectedRoom = null; state.ui.selectedOp = null;
      save(); markDirty3D(); renderDesign();
      toast('방을 삭제했습니다');
    }
  });
  box.addEventListener('input', (e) => {
    if (e.target.id !== 'inpRoomName') return;
    const room = state.rooms.find(r => r.id === state.ui.selectedRoom);
    if (!room) return;
    room.name = e.target.value;
    save();
    clearTimeout(inspectorTimer);
    inspectorTimer = setTimeout(() => { renderEditor(); }, 120);
  });
  box.addEventListener('change', (e) => {
    if (e.target.id === 'selRoomType') {
      const room = state.rooms.find(r => r.id === state.ui.selectedRoom);
      if (!room) return;
      room.type = e.target.value;
      if (!room.name || Object.values(ROOM_TYPES).some(t => t.label === room.name)) room.name = ROOM_TYPES[room.type].label;
      save(); markDirty3D(); renderDesign();
    }
  });
}

function addOpening(room, dir, type) {
  const L = sideLen(room, dir);
  const width = type === 'window'
    ? clamp(Math.round(Math.min(L * 0.4, 1.5) / 0.3) * 0.3, 0.6, L)
    : clamp(0.9, 0.6, L);
  // 같은 변의 기존 창·문과 겹치지 않는 빈 구간 찾기
  const used = (state.openings || []).filter(o => o.room === room.id && o.dir === dir)
    .map(o => [o.pos, o.pos + o.width]).sort((a, b) => a[0] - b[0]);
  const pad = 0.15;
  let pos = null;
  let cur = 0.15;
  const limit = Math.max(0, L - 0.15);
  for (const [s, e] of used) {
    if (s - cur >= width + 0.1) { pos = cur; break; }
    cur = Math.max(cur, e + pad);
  }
  if (pos === null) {
    if (limit - cur >= width) pos = cur;
    else pos = clamp(0.15, 0, Math.max(0, L - width));
  }
  pos = clamp(r2(Math.round(pos / 0.15) * 0.15), 0, Math.max(0, L - width));
  const op = {
    id: 'o' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
    room: room.id, dir, pos, width: r2(width),
    type, sill: type === 'window' ? 0.9 : 0, height: type === 'window' ? 1.2 : 2.1
  };
  state.openings.push(op);
  state.ui.selectedOp = op.id;
  save(); markDirty3D(); renderEditor(); renderInspector();
  toast(`${DIR_LABEL[dir]}쪽 벽에 ${type === 'window' ? '창' : '문'} 추가 (${width.toFixed(1)}m)`);
}

/* ---- 건물 설정 ---- */
function renderSettings() {
  const b = state.building;
  $$('#segFloors button').forEach(x => x.classList.toggle('on', Number(x.dataset.floors) === b.floors));
  $('#selRoof').value = b.roof;
  $('#selFloorH').value = String(b.floorH);
  if (document.activeElement !== $('#inpSiteArea')) $('#inpSiteArea').value = b.siteArea;
  if (document.activeElement !== $('#inpTitle')) $('#inpTitle').value = b.title || '';
}

function bindSettings() {
  $('#segFloors').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-floors]');
    if (!btn) return;
    state.building.floors = Number(btn.dataset.floors);
    if (state.ui.floor >= state.building.floors) state.ui.floor = 0;
    save(); markDirty3D(); renderDesign();
  });
  $('#selRoof').addEventListener('change', (e) => { state.building.roof = e.target.value; save(); markDirty3D(); renderDesign(); });
  $('#selFloorH').addEventListener('change', (e) => { state.building.floorH = Number(e.target.value); save(); markDirty3D(); renderDesign(); });
  $('#inpSiteArea').addEventListener('change', (e) => {
    const v = clamp(Number(e.target.value) || 200, 30, 100000);
    state.building.siteArea = v; e.target.value = v; save(); renderSummary(); renderAnalysis();
  });
  $('#inpTitle').addEventListener('input', (e) => { state.building.title = e.target.value; save(); });
  $('#segEditFloor').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-efloor]');
    if (!btn) return;
    state.ui.floor = Number(btn.dataset.efloor);
    state.ui.selectedRoom = null; state.ui.selectedOp = null;
    renderDesign();
  });
  $$('#presetBar .preset').forEach(btn => btn.addEventListener('click', () => applyPreset(btn.dataset.preset)));
}

function applyPreset(id) {
  const p = getPresets().find(x => x.id === id);
  if (!p) return;
  const ns = stateFromPreset(p);
  ns.ui.tab = state.ui.tab;
  state = ns;
  save(); markDirty3D();
  renderAll();
  toast(`${p.name} 프리셋 적용`);
}

function renderAll() {
  renderActiveTab();
  if (state.ui.tab !== 'design') { /* 다른 탭은 열릴 때 렌더 */ }
}

/* =====================================================================
   ② 3도면
   ===================================================================== */
function sectInfo() {
  const rooms = activeRooms(state).filter(r => !isOutdoor(r));
  const b = boundsOf(rooms);
  const axis = state.ui.sectAxis === 'x' ? 'x' : 'z';
  const lo = axis === 'z' ? b.y0 : b.x0, hi = axis === 'z' ? b.y1 : b.x1;
  const pos = clamp(state.ui.sectPos, lo + 0.3, hi - 0.3);
  return { axis, pos: r2(pos), lo: r2(lo), hi: r2(hi) };
}

function renderDrawings() {
  const ui = state.ui;
  if (ui.floor >= state.building.floors) ui.floor = 0;
  $$('#drawTabs button').forEach(b => b.classList.toggle('on', b.dataset.draw === ui.draw));
  $$('#elevDirs button').forEach(b => b.classList.toggle('on', b.dataset.dir === ui.elevDir));
  $$('#floorSwitch button').forEach(b => b.classList.toggle('on', Number(b.dataset.dfloor) === ui.floor));
  $$('#sectAxis button').forEach(b => b.classList.toggle('on', b.dataset.axis === sectInfo().axis));
  $('#elevDirs').hidden = ui.draw !== 'elev';
  $('#floorSwitch').hidden = !(ui.draw === 'plan' && state.building.floors > 1);
  $('#sectCtl').hidden = ui.draw !== 'sect';
  const si = sectInfo();
  const range = $('#sectPos');
  range.min = si.lo; range.max = si.hi; range.step = 0.1; range.value = si.pos;

  const svg = $('#drawSvg');
  const title = $('#sheetTitle'), note = $('#sheetNote');
  if (ui.draw === 'plan') {
    renderPlanSheet(svg, state, { floor: ui.floor, showCut: true, section: { axis: si.axis, pos: si.pos } });
    title.textContent = `${ui.floor + 1}층 평면도`;
    note.textContent = `치수선(m) · 방 이름·면적 · 창/문 · 절단선 A–A' · ${state.building.title || ''}`;
  } else if (ui.draw === 'elev') {
    renderElevation(svg, state, ui.elevDir);
    title.textContent = `${DIR_LABEL[ui.elevDir]}측 입면도`;
    note.textContent = `${realDirNote(state, ui.elevDir)} · ${ROOF_TYPES[state.building.roof].label} · ${state.building.floors}층`;
  } else {
    renderSection(svg, state, { axis: si.axis, pos: si.pos });
    title.textContent = si.axis === 'z' ? "동서 단면도 (A–A')" : "남북 단면도 (A–A')";
    note.textContent = `절단 위치 ${si.axis === 'z' ? '남북 y' : '동서 x'} = ${si.pos.toFixed(2)} m · 기초·슬래브·벽체·지붕 구조`;
  }
}

function bindDrawingControls() {
  $('#drawTabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-draw]');
    if (!b) return;
    state.ui.draw = b.dataset.draw;
    renderDrawings();
  });
  $('#elevDirs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-dir]');
    if (!b) return;
    state.ui.elevDir = b.dataset.dir;
    renderDrawings();
  });
  $('#floorSwitch').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-dfloor]');
    if (!b) return;
    state.ui.floor = Number(b.dataset.dfloor);
    renderDrawings();
  });
  $('#sectAxis').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-axis]');
    if (!b) return;
    state.ui.sectAxis = b.dataset.axis;
    const rooms = activeRooms(state).filter(r => !isOutdoor(r));
    const bb = boundsOf(rooms);
    state.ui.sectPos = r2(b.dataset.axis === 'z' ? (bb.y0 + bb.y1) / 2 : (bb.x0 + bb.x1) / 2);
    renderDrawings();
  });
  $('#sectPos').addEventListener('input', (e) => {
    state.ui.sectPos = Number(e.target.value);
    renderDrawings();
  });
  $('#btnPng').addEventListener('click', exportPng);
  $('#btnPrint').addEventListener('click', doPrint);
}

async function exportPng() {
  try {
    const svg = $('#drawSvg');
    const vb = svg.viewBox.baseVal;
    if (!vb || !vb.width) throw new Error('no viewBox');
    const W = 1800, H = Math.round(W * vb.height / vb.width);
    const clone = svg.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', W); clone.setAttribute('height', H);
    const s = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([s], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FBF8F1'; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(img, 0, 0, W, H);
    URL.revokeObjectURL(url);
    const png = await new Promise(r => canvas.toBlob(r, 'image/png'));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(png);
    a.download = `house-plan-3d-${state.ui.draw}-${state.building.title || 'plan'}.png`.replace(/\s+/g, '_');
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    toast('도면 PNG를 저장했습니다');
  } catch (e) {
    console.error(e);
    toast('PNG 저장에 실패했습니다: ' + (e && e.message ? e.message : e));
  }
}

function doPrint() {
  const ps = $('#printSheet');
  ps.innerHTML = '';
  const today = new Date();
  const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const ui = state.ui;
  const si = sectInfo();
  const bld = state.building;
  const mk = (title, sub, renderFn) => {
    const page = document.createElement('div'); page.className = 'print-page';
    const head = document.createElement('div'); head.className = 'print-head';
    head.innerHTML = `<div><h1>${esc(title)}</h1><div class="ph-sub">${esc(sub)}</div></div>
      <div class="ph-meta"><b>${esc(bld.title || APP.name)}</b><br>${dateStr} · ${APP.name} v${APP.version}</div>`;
    page.appendChild(head);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    page.appendChild(svg);
    const foot = document.createElement('div'); foot.className = 'print-foot';
    foot.innerHTML = `<span>${esc(DISCLAIMER)}</span><span>${esc(bld.title || APP.name)} · ${esc(title)}</span>`;
    page.appendChild(foot);
    ps.appendChild(page);
    renderFn(svg);
  };
  for (let f = 0; f < bld.floors; f++) {
    mk(`${f + 1}층 평면도`, `치수선(m)·방 이름·면적·창/문·절단선 A–A'`, (s) => renderPlanSheet(s, state, { floor: f, showCut: true, section: { axis: si.axis, pos: si.pos } }));
  }
  mk(`${DIR_LABEL[ui.elevDir]}측 입면도`, realDirNote(state, ui.elevDir), (s) => renderElevation(s, state, ui.elevDir));
  mk("A–A' 단면도", `${si.axis === 'z' ? '동서 단면' : '남북 단면'} · 절단 위치 ${si.pos.toFixed(2)} m · 기초·슬래브·벽체·지붕 구조`, (s) => renderSection(s, state, { axis: si.axis, pos: si.pos }));
  toast('인쇄 창에서 “대상: PDF 저장”을 선택하세요');
  setTimeout(() => window.print(), 60);
}

/* =====================================================================
   ③ 3D
   ===================================================================== */
let scene3d = null, scene3dFailed = false, scene3dLoading = null;

async function ensure3D() {
  if (scene3d || scene3dFailed) return;
  if (scene3dLoading) return scene3dLoading;
  scene3dLoading = (async () => {
    try {
      const mod = await import('./scene3d.js');
      const s = new mod.Scene3D($('#scene3d'));
      s.init();
      scene3d = s;
    } catch (e) {
      scene3dFailed = true;
      console.warn('3D init failed', e);
      show3DFallback(e);
    }
  })();
  return scene3dLoading;
}

function show3DFallback(err) {
  const fb = $('#sceneFallback');
  fb.hidden = false;
  fb.innerHTML = `<b>이 브라우저·기기에서는 3D(WebGL)를 표시할 수 없습니다</b>
    <span>WebGL 2를 지원하는 최신 크롬/사파리/엣지에서 열어 주세요.<br>3도면(평면·입면·단면)과 위치 분석은 그대로 사용할 수 있습니다.</span>
    <span style="opacity:.6;font-size:11px">${esc(err && err.message ? err.message : '')}</span>`;
}

let lastSun = null;
async function render3D() {
  render3DControls();
  await ensure3D();
  if (!scene3d) return;
  scene3d.setActive(true);
  if (sceneDirty) { scene3d.build(state); sceneDirty = false; }
  scene3d.setRoofVisible(state.ui.roof3d !== false);
  update3DSun();
}

function update3DSun() {
  if (!scene3d) return;
  const b = state.building;
  const decl = SEASONS[state.ui.season].decl;
  const res = scene3d.setSun({ lat: b.lat, decl, hour: state.ui.hour, bearing: b.bearing });
  if (!res) return;
  lastSun = res;
  const hour = state.ui.hour;
  const hh = String(Math.floor(hour)).padStart(2, '0'), mm = hour % 1 ? '30' : '00';
  const azDir = DIR_LABEL[azimuthToDir(res.az)];
  const shadowLen = res.alt > 2 ? (1 / Math.tan(res.alt * Math.PI / 180)).toFixed(2) : '—';
  const hud = $('#hud3d');
  hud.innerHTML = `
    <div>${SEASONS[state.ui.season].label} · ${hh}:${mm} (태양시) · ${res.day ? '낮' : '해 짐'}</div>
    <div>태양 고도 <b>${res.alt.toFixed(1)}°</b> · 방위 <b>${Math.round(res.az)}° ${azDir}쪽</b></div>
    <div>그림자 길이 = 높이 × <b>${shadowLen}</b></div>`;
  const info = $('#sunInfo');
  const st = seasonStats(b.lat, decl);
  info.innerHTML = `
    <div class="si">태양 고도<b>${res.alt.toFixed(1)}°</b></div>
    <div class="si">태양 방위<b>${Math.round(res.az)}° ${azDir}</b></div>
    <div class="si">${SEASONS[state.ui.season].label} 정오 고도<b>${st.noonAlt.toFixed(1)}°</b></div>
    <div class="si">${SEASONS[state.ui.season].label} 낮 길이<b>${st.dayLen.toFixed(1)}시간</b></div>`;
}

function render3DControls() {
  const ui = state.ui, b = state.building;
  $$('#segSeason button').forEach(x => x.classList.toggle('on', x.dataset.season === ui.season));
  $('#sunHour').value = ui.hour;
  $('#hourVal').textContent = `${String(Math.floor(ui.hour)).padStart(2, '0')}:${ui.hour % 1 ? '30' : '00'}`;
  $('#compass3d').value = b.bearing;
  $('#bearingVal').textContent = `${b.bearing}° ${DIR_LABEL_LONG[azimuthToDir(b.bearing)]}`;
  $('#roofToggle').checked = ui.roof3d !== false;
}

function bind3DControls() {
  $('#segSeason').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-season]');
    if (!btn) return;
    state.ui.season = btn.dataset.season;
    save(); render3DControls(); update3DSun();
  });
  $('#sunHour').addEventListener('input', (e) => {
    state.ui.hour = Number(e.target.value);
    save(); render3DControls(); update3DSun();
  });
  $('#compass3d').addEventListener('input', (e) => {
    state.building.bearing = Number(e.target.value);
    save(); markDirty3D();
    render3DControls(); update3DSun();
  });
  $('#roofToggle').addEventListener('change', (e) => {
    state.ui.roof3d = e.target.checked;
    save();
    if (scene3d) scene3d.setRoofVisible(state.ui.roof3d);
  });
  $('#btnResetView').addEventListener('click', () => { if (scene3d) scene3d.resetView(); });
}

/* =====================================================================
   ④ 위치 분석
   ===================================================================== */
function bearingText(b) { return `${Math.round(b)}° ${DIR_LABEL_LONG[azimuthToDir(b)]}`; }

function fmtHour(h) {
  if (h <= 0 || h >= 24) return h <= 0 ? '0:00' : '24:00';
  const hh = Math.floor(h), mm = Math.round((h - hh) * 60);
  return `${hh}:${String(mm).padStart(2, '0')}`;
}

function renderAnalysis() {
  const b = state.building;
  // 입력 동기화
  const selCity = $('#selCity');
  if (!selCity.options.length) {
    selCity.innerHTML = CITIES.map(c => `<option value="${c.id}">${esc(c.name)} · 위도 ${c.lat}°N</option>`).join('');
  }
  selCity.value = b.city;
  $('#selFloorsA').value = String(b.floors);
  $('#selRoofA').value = b.roof;
  $('#selFloorHA').value = String(b.floorH);
  $('#bearingA').value = b.bearing;
  $('#bearingAVal').textContent = bearingText(b.bearing);

  const r = analyze(state);
  // ---- WWR 표 ----
  const wwrRows = DIRS.map(d => {
    const ratio = r.wwrByDir[d];
    const pct = ratio * 100;
    const hot = (d === 'W' && ratio > 0.25) || (d === 'N' && ratio > 0.20) || (d === 'E' && ratio > 0.30);
    return `<div class="wwr-row ${hot ? 'hot' : ''}">
      <span style="font-weight:800">${DIR_LABEL_LONG[d]}</span>
      <div class="bar"><i style="width:${clamp(pct * 2, 0, 100).toFixed(0)}%"></i></div>
      <span class="val">${pct.toFixed(1)}% <small style="color:var(--ink-3);font-weight:600">${r.realWin[d].toFixed(1)}/${r.realWall[d].toFixed(0)}㎡</small></span>
    </div>`;
  }).join('');
  $('#wwrTable').innerHTML = `
    <div style="font-size:12px;font-weight:800;color:var(--ink-2)">창호비(WWR) 자동 집계 — 실제 방위 기준</div>
    ${wwrRows}
    <div class="wwr-total"><span>전체 WWR (권장 15~25%)</span><b>${(r.totalWWR * 100).toFixed(1)}%</b></div>`;

  // ---- 점수 카드 ----
  const R = 54, C = 2 * Math.PI * R;
  const dash = C * clamp(r.total / 100, 0, 1);
  const parts = [
    ['방위 일조', r.parts.solar.score, r.parts.solar.max],
    ['맞통풍', r.parts.vent.score, r.parts.vent.max],
    ['창호비(WWR)', r.parts.wwr.score, r.parts.wwr.max],
    ['대지·배치', r.parts.site.score, r.parts.site.max]
  ].map(([n, s, m]) => `<div class="part"><span>${n}</span><div class="bar"><i style="width:${clamp(s / m * 100, 0, 100).toFixed(0)}%"></i></div><b>${s.toFixed(1)}/${m}</b></div>`).join('');
  $('#scoreCard').innerHTML = `
    <div class="gauge">
      <svg viewBox="0 0 132 132" aria-hidden="true">
        <circle cx="66" cy="66" r="${R}" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="11"/>
        <circle cx="66" cy="66" r="${R}" fill="none" stroke="#E9A077" stroke-width="11" stroke-linecap="round"
          stroke-dasharray="${dash.toFixed(1)} ${C.toFixed(1)}"/>
      </svg>
      <div class="g-val"><div class="g-num">${r.total}<small>점</small></div><div class="g-grade">${r.grade} · ${r.gradeLabel}</div></div>
    </div>
    <div>
      <div class="score-title">집 위치·배치 종합 점수</div>
      <div class="score-sub">정면 ${bearingText(r.bearing)} · 남향 이탈 ${Math.round(r.dOrient)}° · 위도 ${r.lat}°N · ${r.vent.label}</div>
      <div class="parts">${parts}</div>
    </div>`;

  // ---- 계절 태양 고도 ----
  $('#seasonCard').innerHTML = `
    <h3>계절별 태양 고도 · 낮 길이 (위도 ${r.lat}°N)</h3>
    <table>
      <thead><tr><th>절기</th><th>적위</th><th>정오 태양고도</th><th>일출(태양시)</th><th>일몰(태양시)</th><th>낮 길이</th></tr></thead>
      <tbody>${r.seasons.map(s => `<tr>
        <td>${s.label}</td><td>${s.decl > 0 ? '+' : ''}${s.decl.toFixed(1)}°</td>
        <td><b>${s.noonAlt.toFixed(1)}°</b></td><td>${fmtHour(s.sunrise)}</td><td>${fmtHour(s.sunset)}</td><td>${s.dayLen.toFixed(1)}시간</td>
      </tr>`).join('')}</tbody>
    </table>
    <div style="font-size:11.5px;color:var(--ink-3);margin-top:6px">일출·일몰은 태양시 기준(한국 표준시는 경도 보정 −32분 내외). 여름 해가 높아 처마 그늘이 깊고, 겨울 해가 낮아 남향 창으로 깊숙이 들어옵니다.</div>`;

  // ---- 경고 ----
  $('#warnCard').innerHTML = `<h3>여름 과열 · 겨울 단열 · 통풍 경고</h3>` + r.warnings.map(w => `
    <div class="warn-item ${w.level}"><span class="dot"></span><div><b>${esc(w.title)}</b><span>${esc(w.text)}</span></div></div>`).join('');

  // ---- 추천 ----
  $('#recCard').innerHTML = `<h3>방 배치 · 개선 추천</h3>` + r.recs.map((x, i) => `
    <div class="rec-item"><span class="num">${i + 1}</span><div><b>${esc(x.title)}</b><span>${esc(x.text)}</span></div></div>`).join('');

  $('#analysisDisclaimer').innerHTML = `${esc(DISCLAIMER)}<br>점수는 국외 논문 9편의 경향·수치를 가중한 <b>간이 교육용 지표</b>이며, 실제 에너지 시뮬레이션(EnergyPlus 등)이나 인허가 심의를 대신하지 않습니다.`;
}

function bindAnalysisControls() {
  $('#selCity').addEventListener('change', (e) => {
    const c = CITIES.find(x => x.id === e.target.value);
    if (!c) return;
    state.building.city = c.id; state.building.lat = c.lat;
    save(); markDirty3D(); renderAnalysis();
  });
  $('#selFloorsA').addEventListener('change', (e) => { state.building.floors = Number(e.target.value); save(); markDirty3D(); renderAnalysis(); });
  $('#selRoofA').addEventListener('change', (e) => { state.building.roof = e.target.value; save(); markDirty3D(); renderAnalysis(); });
  $('#selFloorHA').addEventListener('change', (e) => { state.building.floorH = Number(e.target.value); save(); markDirty3D(); renderAnalysis(); });
  $('#bearingA').addEventListener('input', (e) => {
    state.building.bearing = Number(e.target.value);
    save(); markDirty3D(); renderAnalysis();
  });
}

/* =====================================================================
   ⑤ 근거·논문·GitHub
   ===================================================================== */
const PART_TITLES = {
  orient: '① 건물 방위와 일조 · 냉난방 에너지',
  layout: '② 평면 배치 · 창호비(WWR) · 자연 환기/맞통풍',
  site: '③ 대지·일사량 · 기후별 패시브 설계'
};
const PART_SHORT = { orient: '방위·일조', layout: '배치·WWR·환기', site: '대지·패시브' };

let evidenceRendered = false;
function renderEvidence() {
  if (evidenceRendered) return;
  evidenceRendered = true;
  const root = $('#evidenceRoot');
  const groups = ['orient', 'layout', 'site'].map(part => {
    const cards = PAPERS.filter(p => p.part === part).map((p, i) => `
      <article class="paper" data-paper="${p.id}">
        <div class="p-top">
          <span class="p-badge">${PART_SHORT[p.part]}</span>
          <span class="p-badge doi">${p.year} · DOI</span>
          <span>${esc(p.journal.split(',')[0])}</span>
        </div>
        <div class="p-title">${esc(p.title)}</div>
        <div class="p-meta">${esc(p.authors)} <i>(${p.year})</i><br>${esc(p.journal)}</div>
        <div class="p-find">${esc(p.finding)}</div>
        <div class="p-apply">▸ 앱 반영: ${esc(p.apply)}</div>
        <a href="${p.url}" target="_blank" rel="noopener">https://doi.org/${p.doi}</a>
      </article>`).join('');
    return `<div class="ev-group">${PART_TITLES[part]}</div><div class="paper-grid">${cards}</div>`;
  }).join('');

  const repoRows = REPOS.map(r => `<tr data-repo="${esc(r.name)}">
      <td><a href="${r.url}" target="_blank" rel="noopener">${esc(r.name)}</a><br><span style="color:var(--ink-3);font-size:11px">${esc(r.kind)}</span></td>
      <td class="stars">★ ${r.stars.toLocaleString()}</td>
      <td>${esc(r.license)}</td>
      <td>${esc(r.lang)}</td>
      <td>${esc(r.pushed)}</td>
      <td><b style="color:var(--ok)">장점</b> ${esc(r.pros)}<br><b style="color:var(--warn)">단점</b> ${esc(r.cons)}</td>
    </tr>`).join('');

  root.innerHTML = `
    <h2>근거 · 논문 · 오픈소스</h2>
    <p class="lead">이 앱의 위치 분석 규칙과 3도면·3D 구조는 아래 <b>실제로 검증한 국외 논문 9편</b>과 <b>GitHub 오픈소스 프로젝트 6선</b>에 근거합니다. (서지·DOI·별 수는 ${APP.verifiedAt} KST에 OpenAlex·Crossref·gh API로 직접 조회한 값)</p>
    <div class="ev-group">근거 논문 9편 — 위치 분석 계산 규칙에 반영</div>
    <div class="paper-grid" data-grid="summary">
      <article class="paper"><div class="p-title">점수 구성</div>
        <div class="p-find">종합 100점 = 방위 일조 40 + 맞통풍 25 + 창호비(WWR) 20 + 대지·배치 15.</div>
        <div class="p-apply">방위: Andersson 1985 · Vasaturo 2018 · Benincá 2023<br>창호비: Yang 2015 · Liu 2021 · Fernandez-Antolin 2019<br>환기: Zhong 2022 · Jiang 2020<br>대지: Hachem-Vermette 2013 · Fernandez-Antolin 2019</div>
      </article>
      <article class="paper"><div class="p-title">방위 가중치 (남향=1.0)</div>
        <div class="p-find">남향 1.00 → 남동/남서 30° 이탈 0.92 → 동/서향 0.40 → 북향 0.25.</div>
        <div class="p-apply">Andersson 1985: 남→동/서 이동 시 총부하 10~70%↑, 남→북 5~20%↑(고지대 25~45%). Vasaturo 2018: 단일 방위 냉방 수요 −31%~+22%.</div>
      </article>
    </div>
    ${groups}
    <div class="ev-group">GitHub 오픈소스 프로그램 조사 (${APP.verifiedAt} 기준)</div>
    <div class="repo-wrap"><table class="repo-table">
      <thead><tr><th>저장소</th><th>별</th><th>라이선스</th><th>언어</th><th>마지막 푸시</th><th>장단점</th></tr></thead>
      <tbody>${repoRows}</tbody>
    </table></div>
    <p class="repo-note">${esc(REPO_NOTE)}</p>
    <div class="disclaimer ev-disclaimer">${esc(DISCLAIMER)}</div>`;
}

/* =====================================================================
   초기화
   ===================================================================== */
function bindTabs() {
  $('#tabs').addEventListener('click', (e) => {
    const b = e.target.closest('.tab');
    if (b) setTab(b.dataset.tab);
  });
}

function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  if (!/^https?:$/.test(location.protocol)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

function init() {
  state = loadState() || freshState();
  buildPalette();
  bindTabs();
  bindSettings();
  bindInspectorEvents();
  bindDrawingControls();
  bind3DControls();
  bindAnalysisControls();
  renderEvidence();
  setTab(state.ui.tab || 'design');
  save();
  registerSW();

  // 디버그/검증용 핸들
  window.HP3D = {
    version: APP.version,
    getState: () => state,
    getGeometry: () => buildGeometry(state),
    analyze: () => analyze(state),
    applyPreset,
    setTab,
    addRoom,
    addOpening: (dir, type) => {
      const room = floorRooms(state, state.ui.floor || 0).find(r => r.id === state.ui.selectedRoom);
      if (room) addOpening(room, dir, type);
    },
    render: () => renderActiveTab(),
    scene: () => scene3d,
    printSheetCount: () => $('#printSheet').children.length,
    has3D: () => !!scene3d
  };
}

document.addEventListener('DOMContentLoaded', init);
