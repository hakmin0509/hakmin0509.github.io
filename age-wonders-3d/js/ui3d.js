/* =====================================================================
   에이지 원더스 3D — 화면(HUD) 렌더링과 상호작용 + Three.js 씬 연동
   (엔진·데이터·AI·오디오는 2D 검증본을 그대로 재사용하고,
    저장 키는 age_wonders_3d_* 로 분리한다)
   ===================================================================== */
import { Scene3D } from './scene3d.js';

const AW = window.AW;
const E = AW.engine;
const SAVE_KEY = 'age_wonders_3d_save_v1';
const UI_KEY = 'age_wonders_3d_ui_v1';
const ROMAN = ['', 'I', 'II', 'III'];

let state = null;
let overlay = { type: null };   // {type:'sheet'|'rules'|'conflict'|'gameover'|'discard'|'lastcard'|'city'|'menu', ...}
let setup = { playerCount: 4, level: 'normal', wonder: null };
let sheetCardId = null;
let discardSel = null;
let speed = 1;
let toastTimer = null;

let scene = null;
let sceneLoading = null;
let sceneFailed = false;
let sceneLog = '';
let clashTimer = null;
let clashPending = false;

/* ---------- 저장 ---------- */
function saveState() {
  if (!state) return;
  try {
    const copy = Object.assign({}, state);
    delete copy._tcache;
    localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
  } catch (e) { /* 저장 공간 부족 등은 무시 */ }
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!s || !s.players || !s.players.length) return null;
    return s;
  } catch (e) { return null; }
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ } }
function savePrefs() {
  try { localStorage.setItem(UI_KEY, JSON.stringify({ setup: setup, speed: speed })); } catch (e) { /* ignore */ }
}
function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(UI_KEY) || 'null');
    if (p && p.setup) {
      if (p.setup.playerCount >= 3 && p.setup.playerCount <= 7) setup.playerCount = p.setup.playerCount;
      if (['easy', 'normal', 'strategic'].indexOf(p.setup.level) >= 0) setup.level = p.setup.level;
      setup.wonder = p.setup.wonder || null;
    }
    if (p && p.speed) speed = p.speed;
  } catch (e) { /* ignore */ }
}

/* ---------- 공통 조각 ---------- */
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function pName(pi) { return state.players[pi].name; }
function costChips(cost) {
  const out = [];
  AW.RES.forEach(function (r) {
    if (cost[r]) out.push('<span class="c-cost">' + AW.icon(r) + (cost[r] > 1 ? '<span class="c-n">' + cost[r] + '</span>' : '') + '</span>');
  });
  if (cost.coin) out.push('<span class="c-cost">' + AW.icon('coin') + '<span class="c-n">' + cost.coin + '</span></span>');
  return out.join('');
}
function costChipsBig(cost) {
  const out = [];
  AW.RES.forEach(function (r) {
    if (cost[r]) out.push('<span class="chip-res">' + AW.icon(r) + (cost[r] > 1 ? ' ×' + cost[r] : '') + '</span>');
  });
  if (cost.coin) out.push('<span class="chip-res">' + AW.icon('coin') + ' ' + cost.coin + '</span>');
  return out.join(' ');
}
function chartChips(chart, withCount) {
  const out = [];
  AW.RES.forEach(function (r) { if (chart && chart[r]) out.push('<span class="chip-res">' + AW.icon(r) + (withCount !== false ? ' ' + chart[r] : '') + '</span>'); });
  return out.join(' ') || '<span style="color:rgba(233,215,179,.45)">없음</span>';
}
function resourceMiniHTML(gl) {
  const parts = [];
  const fixed = gl.fixed || [];
  AW.RES.forEach(function (r, i) {
    if (fixed[i] > 0) parts.push('<span class="res-mini" title="' + AW.RESMETA[r].ko + '">' + AW.icon(r) + (fixed[i] > 1 ? fixed[i] : '') + '</span>');
  });
  (gl.either || []).forEach(function (pair) {
    parts.push('<span class="res-mini wild" title="둘 중 하나 생산">' + AW.icon(AW.RES[pair[0]]) + '/' + AW.icon(AW.RES[pair[1]]) + '</span>');
  });
  for (let k = 0; k < (gl.wildRaw || 0); k++) parts.push('<span class="res-mini wild" title="기본 자원 중 선택">' + AW.icon('trade') + '기본</span>');
  for (let k = 0; k < (gl.wildManuf || 0); k++) parts.push('<span class="res-mini wild" title="가공 자원 중 선택">' + AW.icon('trade') + '가공</span>');
  return parts.join('');
}
function resourceSummaryMinis(pi) {
  const list = E.resourceSummary(state, pi);
  const parts = [];
  list.forEach(function (it) {
    if (it.kind === 'fixed') parts.push('<span class="res-mini">' + AW.icon(it.res) + (it.n > 1 ? it.n : '') + '</span>');
    else if (it.kind === 'either') parts.push('<span class="res-mini wild">' + AW.icon(it.res[0]) + '/' + AW.icon(it.res[1]) + '</span>');
    else if (it.kind === 'wildRaw') parts.push('<span class="res-mini wild">' + AW.icon('trade') + '기본</span>');
    else if (it.kind === 'wildManuf') parts.push('<span class="res-mini wild">' + AW.icon('trade') + '가공</span>');
  });
  return parts.join('');
}
function romanAge(a) { return ROMAN[a]; }
function stageEffectShort(stage) {
  const L = AW.describeEffect(stage, true);
  return L.join(' · ');
}
function stageEffectShortMini(stage) {
  if (stage.vp) return '승점 ' + stage.vp;
  if (stage.coins) return (stage.vp ? '승점 ' + stage.vp + ' · ' : '') + '코인 +' + stage.coins;
  if (stage.shields) return '방패 ' + stage.shields;
  if (stage.produce === 'wildRaw') return '기본 자원 선택';
  if (stage.produce === 'wildManuf') return '가공 자원 선택';
  if (stage.sciWild) return '과학 기호 선택';
  if (stage.playDiscard) return '버린 카드 무료 건설';
  if (stage.freePerAge) return '시대마다 무료 건설';
  if (stage.discountRawBoth) return '기본 자원 교역 1코인';
  if (stage.playLastCard) return '7번째 카드 플레이';
  if (stage.copyGuild) return '이웃 길드 복사';
  return '';
}

/* ---------- 카드 한 장 HTML ---------- */
function medallionHTML(card) {
  const e = card.eff;
  if (card.color === 'blue') return '<div class="medal"><span class="num">' + e.vp + '</span>' + AW.icon('vp') + '</div>';
  if (e.shields) return '<div class="medal">' + AW.icon('shield') + '<span class="num">' + e.shields + '</span></div>';
  if (e.sci) {
    if (Array.isArray(e.sci)) return '<div class="medal small">' + e.sci.map(function (s) { return AW.icon(s, 'sci-ic'); }).join('') + '</div>';
    return '<div class="medal">' + AW.icon(e.sci, 'sci-ic') + '</div>';
  }
  if (e.produce) {
    const p = e.produce;
    if (p.kind === 'fixed') return '<div class="medal">' + AW.icon(p.res, 'res-ic') + (p.n > 1 ? '<span class="num" style="font-size:15px">×' + p.n + '</span>' : '') + '</div>';
    if (p.kind === 'either') return '<div class="medal small">' + AW.icon(p.opts[0], 'res-ic') + '<span style="font-weight:800;opacity:.5">/</span>' + AW.icon(p.opts[1], 'res-ic') + '</div>';
    if (p.kind === 'wildRaw') return '<div class="medal small">' + AW.icon('wood', 'res-ic') + AW.icon('clay', 'res-ic') + '<span style="font-weight:800;opacity:.5">…</span></div>';
    return '<div class="medal small">' + AW.icon('glass', 'res-ic') + AW.icon('papyrus', 'res-ic') + '<span style="font-weight:800;opacity:.5">…</span></div>';
  }
  if (e.coins) return '<div class="medal">' + AW.icon('coin') + '<span class="num">' + e.coins + '</span></div>';
  if (e.trade) return '<div class="medal">' + AW.icon('trade', 'sci-ic') + '</div>';
  if (e.gain) {
    const g = e.gain;
    let inner = '';
    if (g.coins) inner += AW.icon('coin') + '<span class="num" style="font-size:15px">' + g.coins + '</span>';
    if (g.vp) inner += (inner ? '<span style="margin:0 1px;opacity:.5">·</span>' : '') + '<span class="num" style="font-size:15px">' + g.vp + '</span>' + AW.icon('vp');
    return '<div class="medal small">' + inner + '</div>';
  }
  if (e.guild) {
    const g = e.guild;
    if (g.count === 'wonderFull') return '<div class="medal"><span class="num">7</span>' + AW.icon('vp') + '</div>';
    return '<div class="medal"><span class="num">' + g.vp + '</span>' + AW.icon('vp') + '</div>';
  }
  return '';
}
function cardHTML(card, o) {
  o = o || {};
  const flag = o.flag;
  const desc = AW.describeEffect(card.eff).slice(0, o.fullDesc ? 9 : 2).join(' · ');
  const costHTML = Object.keys(card.cost).length ? costChips(card.cost) : '<span class="card-free-cost">무료</span>';
  return '<div class="card c-' + card.color + ' ' + (o.stateCls || '') + '" data-card="' + card.id + '" role="button" tabindex="0" aria-label="' + esc(card.ko) + '">' +
    '<div class="card-band"><span class="card-name">' + esc(card.ko) + '</span><span class="card-glyph">' + AW.colorGlyph(card.color) + '</span></div>' +
    '<div class="card-cost">' + costHTML + '</div>' +
    '<div class="card-body">' + medallionHTML(card) + '<div class="card-desc">' + esc(desc) + '</div></div>' +
    (flag ? '<div class="card-flag ' + flag.cls + '">' + flag.text + '</div>' : '') +
    '</div>';
}

/* ---------- 카드 상태 판정 ---------- */
function cardStateInfo(cardId) {
  const hi = state.humanIdx;
  const cb = E.canBuild(state, hi, cardId);
  const cf = E.canFreeBuild(state, hi, cardId);
  let cls = 'state-no', flag = { cls: 'no', text: '건설 불가' };
  if (cb.ok) {
    if (cb.kind === 'chain') { cls = 'state-chain'; flag = { cls: 'chain', text: '무료 연쇄' }; }
    else if (cb.cost === 0) { cls = 'state-ok'; flag = { cls: 'ok', text: '무료 건설' }; }
    else { cls = 'state-trade'; flag = { cls: 'trade', text: '교역 −' + cb.cost + '코인' }; }
    if (cb.ok && cb.cost > state.players[hi].coins) { cls = 'state-no'; flag = { cls: 'trade', text: '코인 부족 (' + cb.cost + ' 필요)' }; }
  } else if (cf.ok) {
    cls = 'state-ok'; flag = { cls: 'ok', text: '올림피아 무료 건설' };
  } else if (cb.reason === 'coins') {
    cls = 'state-no'; flag = { cls: 'trade', text: '코인 부족 (' + cb.cost + ' 필요)' };
  } else if (cb.reason === 'duplicate') {
    flag = { cls: 'no', text: '중복 건물' };
  } else {
    flag = { cls: 'no', text: '자원 부족' };
  }
  return { cb: cb, cf: cf, cls: cls, flag: flag };
}

/* ---------- 설정 화면 ---------- */
function renderSetup() {
  const scr = document.getElementById('setupScreen');
  const saved = loadSave();
  const ch = setup.playerCount;
  const levels = [['easy', '쉬움', '가볍게'], ['normal', '보통', '표준'], ['strategic', '전략', '노련하게']];
  let pickHtml = '<button class="wonder-pick rand ' + (setup.wonder ? '' : 'on') + '" data-setup-wonder="random">' +
    '<span class="wp-glyph">' + AW.icon('vp') + '</span><span class="wp-name">무작위 배정</span><span class="wp-side">7대 불가사의</span></button>';
  AW.WONDERS.forEach(function (w) {
    ['A', 'B'].forEach(function (side) {
      const on = setup.wonder && setup.wonder.id === w.id && setup.wonder.side === side;
      pickHtml += '<button class="wonder-pick ' + (on ? 'on' : '') + '" data-setup-wonder="' + w.id + ':' + side + '">' +
        '<span class="wp-glyph">' + AW.icon(w.glyph) + '</span>' +
        '<span class="wp-name">' + esc(w.ko) + '</span>' +
        '<span class="wp-side">' + AW.SIDE_KO[side] + '</span>' +
        '<span class="wp-start">' + AW.icon(w.sides[side].start) + AW.RESMETA[w.sides[side].start].ko + ' 시작 · ' + w.sides[side].stages.length + '단계</span>' +
        '</button>';
    });
  });
  scr.innerHTML =
    '<div class="setup-wrap">' +
      '<div class="hero">' +
        '<div class="hero-emblem">' + AW.icon('pyramid') + '</div>' +
        '<div class="sub-en">AGE WONDERS 3D</div>' +
        '<h1>에이지 원더스 <span class="hero-3d-badge">3D 원탁</span></h1>' +
        '<p class="sub">고대 7대 불가사의 3D 미니어처가 땅에서 솟아오르는 원탁 — 카드를 동시에 고르고, 교역하고, 문명을 세우세요</p>' +
        '<div class="tags"><span class="tag hot">7대 불가사의 3D 미니어처</span><span class="tag">3~7인</span><span class="tag">AI 대전 (3단계 난이도)</span><span class="tag">3개 시대 드래프팅</span><span class="tag">설치·회원가입 없음</span></div>' +
      '</div>' +
      '<div class="setup-card">' +
        '<div class="setup-block">' +
          '<div class="setup-label">플레이 인원 <small>나 1명 + AI ' + (ch - 1) + '명</small></div>' +
          '<div class="chips" id="chipsPlayers">' +
            [3, 4, 5, 6, 7].map(function (n) {
              return '<button class="chip ' + (ch === n ? 'on' : '') + '" data-setup-players="' + n + '">' + n + '인<small>AI ' + (n - 1) + '명</small></button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="setup-block">' +
          '<div class="setup-label">AI 난이도 <small>쉬움은 실수도 합니다</small></div>' +
          '<div class="chips" id="chipsLevel">' +
            levels.map(function (l) {
              return '<button class="chip ' + (setup.level === l[0] ? 'on' : '') + '" data-setup-level="' + l[0] + '">' + l[1] + '<small>' + l[2] + '</small></button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<div class="setup-block">' +
          '<div class="setup-label">내 불가사의 <small>7종 × A/B면 = 14개 보드 · 가로로 넘겨 고르세요</small></div>' +
          '<div class="wonder-picker" id="wonderPicker">' + pickHtml + '</div>' +
        '</div>' +
        '<div class="setup-actions">' +
          '<button class="btn big" data-act="start">게임 시작 <span style="opacity:.7">—</span> ' + ch + '인 · ' + levels.filter(function (l) { return l[0] === setup.level; })[0][1] + ' AI</button>' +
          (saved ? '<div class="row"><button class="btn ghost" data-act="continue">이어하기 <span style="opacity:.7">— ' + esc(savedSavedLabel(saved)) + '</span></button></div>' +
            '<div class="save-note">저장된 게임이 있습니다. 새 게임을 시작하면 이어하기 내용은 사라집니다.</div>' : '') +
          '<div class="row"><button class="btn ghost" data-act="rules">게임 규칙 보기</button></div>' +
        '</div>' +
      '</div>' +
      '<div class="setup-foot">에이지 원더스 3D는 고대 문명 카드 드래프팅 보드게임의 규칙을 자체 구현한 무료 웹 게임입니다.<br>Three.js 3D 원탁 위에서 진행되며, 모든 진행은 이 브라우저 안에 자동 저장됩니다.</div>' +
    '</div>';
  document.getElementById('gameScreen').classList.add('hidden');
  scr.classList.remove('hidden');
}
function savedSavedLabel(s) {
  const ageNames = ['', '시대 I', '시대 II', '시대 III'];
  const st = s.phase === 'conflict' ? ageNames[s.age] + ' 충돌 확인' :
    s.phase === 'gameOver' ? '게임 종료' : ageNames[s.age] + ' · 턴 ' + s.turn + '/6';
  return st + ' · ' + s.players.length + '인';
}
function updateSetupClasses() {
  const scr = document.getElementById('setupScreen');
  if (!scr) return;
  scr.querySelectorAll('[data-setup-players]').forEach(function (b) {
    b.classList.toggle('on', +b.getAttribute('data-setup-players') === setup.playerCount);
  });
  scr.querySelectorAll('[data-setup-level]').forEach(function (b) {
    b.classList.toggle('on', b.getAttribute('data-setup-level') === setup.level);
  });
  scr.querySelectorAll('[data-setup-wonder]').forEach(function (b) {
    const v = b.getAttribute('data-setup-wonder');
    let on = false;
    if (v === 'random') on = !setup.wonder;
    else if (setup.wonder) on = (setup.wonder.id + ':' + setup.wonder.side) === v;
    b.classList.toggle('on', on);
  });
  const startBtn = scr.querySelector('[data-act="start"]');
  if (startBtn) {
    const lv = { easy: '쉬움', normal: '보통', strategic: '전략' }[setup.level];
    startBtn.innerHTML = '게임 시작 <span style="opacity:.7">—</span> ' + setup.playerCount + '인 · ' + lv + ' AI';
  }
}

/* ---------- 3D 씬 연동 ---------- */
function showSceneFallback() {
  const fb = document.getElementById('sceneFallback');
  if (!fb) return;
  fb.innerHTML = '<span class="fb-icon">🏛️</span>' +
    '<h3>3D 원탁을 표시할 수 없습니다</h3>' +
    '<div>' + (sceneFailed === 'webgl' ? '이 브라우저에서는 WebGL(3D 그래픽)을 사용할 수 없습니다.' : '3D 그래픽 모듈을 불러오지 못했습니다.') +
    ' 게임 진행은 아래 카드·버튼으로 그대로 이어서 할 수 있습니다.<br>' +
    '<a href="../age-wonders/">2D 버전으로 플레이하기 →</a></div>';
  fb.classList.remove('hidden');
}
function ensureScene() {
  if (scene) return Promise.resolve(scene);
  if (sceneLoading) return sceneLoading;
  sceneLoading = (async () => {
    const canvas = document.getElementById('scene3d');
    const s = new Scene3D(canvas, {
      onLog: function (k, v) { sceneLog = k + ' ' + v; },
      onSeatClick: function (pi) { if (state) openCity(pi); },
      onCameraChange: function (name) { updatePresetButtons(name); }
    });
    try {
      await s.init();
      document.getElementById('sceneFallback').classList.add('hidden');
      if (state) {
        s.setSpeed(speed);
        s.setActive(true);
        s.reset(state);
        s.setPreset('overview', true);
      }
      scene = s;
      return scene;
    } catch (e) {
      scene = null;
      sceneLoading = null;
      sceneFailed = (e && String(e.message).indexOf('webgl') >= 0) ? 'webgl' : 'load';
      window.__awSceneErr = String(e && e.stack ? e.stack : e);
      showSceneFallback();
      return null;
    }
  })();
  return sceneLoading;
}
function updatePresetButtons(name) {
  document.querySelectorAll('#camPresets [data-cam]').forEach(function (b) {
    b.classList.toggle('on', b.getAttribute('data-cam') === name);
  });
}
function snapshot() {
  try { return JSON.parse(JSON.stringify(state)); } catch (e) { return null; }
}
function applySceneTurn(before) {
  if (scene && scene.ready && before && state) {
    try { scene.applyTurnDiff(before, state); } catch (e) { /* 연출 실패가 게임을 막지 않게 */ }
  }
}

/* ---------- 게임 시작/이어하기 ---------- */
function startGame(seed) {
  const cfg = {
    playerCount: setup.playerCount, level: setup.level, humanName: '나',
    humanWonder: setup.wonder ? { id: setup.wonder.id, side: setup.wonder.side } : null
  };
  if (seed !== undefined) cfg.seed = seed;
  state = E.newGame(cfg);
  AW._state = state;
  overlay = { type: null };
  hideOverlay();
  saveState();
  document.getElementById('setupScreen').classList.add('hidden');
  document.getElementById('gameScreen').classList.remove('hidden');
  renderGame();
  AW.audio.play('turn');
  ensureScene().then(function (s) {
    if (!s || !state) return;
    s.setSpeed(speed);
    s.setActive(true);
    s.reset(state);
    s.setPreset('overview', true);
  });
}
function continueGame() {
  const s = loadSave();
  if (!s) return;
  state = s;
  if (!state._tcache) state._tcache = {};
  AW._state = state;
  overlay = { type: null };
  hideOverlay();
  document.getElementById('setupScreen').classList.add('hidden');
  document.getElementById('gameScreen').classList.remove('hidden');
  renderGame();
  resumeOverlayForPhase();
  ensureScene().then(function (sc) {
    if (!sc || !state) return;
    sc.setSpeed(speed);
    sc.setActive(true);
    sc.reset(state);
    sc.setPreset('overview', true);
    if (clashPending && state.phase === 'conflict' && state.conflict) {
      clashPending = false;
      try { sc.playConflict(state.conflict); } catch (e) { /* ignore */ }
    }
  });
}
function backToSetup() {
  hideOverlay();
  overlay = { type: null };
  if (scene) scene.setActive(false);
  state = null; AW._state = null;
  renderSetup();
}
function restartSame() {
  const n = state.players.length;
  const lv = state.players[1] ? state.players[1].level : 'normal';
  setup.playerCount = n;
  setup.level = lv;
  const hp = state.players[0];
  setup.wonder = { id: hp.wonderId, side: hp.wonderSide };
  startGame();
}

/* ---------- 게임 화면 렌더 ---------- */
function renderGame() {
  if (!state) return;
  renderTopbar();
  renderNeighbors();
  renderWonderChip();
  renderHand();
  AW._state = state;
}
function renderTopbar() {
  const hi = state.humanIdx;
  const p = state.players[hi];
  const dir = E.passDir(state.age);
  const dirText = dir === 'left' ? '왼쪽으로' : '오른쪽으로';
  const resMinis = resourceSummaryMinis(hi);
  document.getElementById('hud').innerHTML =
    '<span class="pill age">시대 ' + romanAge(state.age) + '</span>' +
    '<span class="pill turn">턴 ' + state.turn + '/6</span>' +
    '<span class="pill pass" data-dir="' + dir + '" title="손패 넘기는 방향">' + AW.icon(dir === 'left' ? 'arrowLeft' : 'arrowRight') + '<span class="pass-text">' + dirText + '</span></span>' +
    '<span class="pill coins" title="내 코인">' + AW.icon('coin') + p.coins + '</span>' +
    '<span class="pill shield" title="내 방패">' + AW.icon('shield') + E.shieldsOf(state, hi) + '</span>';
  document.getElementById('hudRes').innerHTML =
    '<span class="pill res" title="보유 자원 생산">' + (resMinis || '<span style="opacity:.5">자원 없음</span>') + '</span>';
  const bs = document.getElementById('btnSound');
  bs.innerHTML = AW.icon(AW.audio.isEnabled() ? 'sound' : 'mute');
  document.getElementById('btnSpeed').textContent = speed + '×';
  document.getElementById('brandMark').innerHTML = AW.icon('pharos');
}

function neighborHTML(pi, sideLabel) {
  const gl = E.playerGlance(state, pi);
  const p = state.players[pi];
  const w = E.wonderOf(p);
  const st = E.stagesOf(p);
  let pips = '';
  for (let i = 0; i < st.length; i++) pips += '<span class="nb-stage ' + (i < p.stagesBuilt ? 'on' : '') + '"></span>';
  const disc = gl.discount;
  const dLeft = Object.keys(disc.left), dRight = Object.keys(disc.right);
  let discHtml = '';
  if (dLeft.length || dRight.length) {
    const parts = [];
    if (dLeft.length) parts.push('← ' + dLeft.map(function (r) { return AW.RESMETA[r].short; }).join('·'));
    if (dRight.length) parts.push('→ ' + dRight.map(function (r) { return AW.RESMETA[r].short; }).join('·'));
    discHtml = '<div class="nb-disc"><span title="이 이웃이 보유한 교역 할인">교역 할인 ' + parts.join(' / ') + '</span></div>';
  }
  return '<div class="neighbor" data-city="' + pi + '" role="button" tabindex="0" aria-label="' + esc(p.name) + ' 도시 보기">' +
    '<span class="nb-side">' + sideLabel + '</span>' +
    '<div class="nb-head"><div class="nb-name">' + esc(p.name) + (p.isAI ? '<span class="ai-tag">' + ({ easy: '쉬움', normal: '보통', strategic: '전략' }[p.level] || 'AI') + '</span>' : '') + '</div></div>' +
    '<div class="nb-wonder">' + AW.icon(w.glyph) + esc(w.ko) + ' ' + p.wonderSide + '면 · ' + p.stagesBuilt + '/' + st.length + '단계</div>' +
    '<div class="nb-stats">' +
      '<span class="stat coins">' + AW.icon('coin') + gl.coins + '</span>' +
      '<span class="stat shield">' + AW.icon('shield') + gl.shields + '</span>' +
      '<span class="stat vp" title="현재 확정 승점(시민+불가사의)">' + AW.icon('vp') + currentFixedVp(pi) + '</span>' +
      resourceMiniHTML(gl) +
    '</div>' +
    '<div class="nb-stages">' + pips + '</div>' +
    discHtml +
    '</div>';
}
function currentFixedVp(pi) {
  const p = state.players[pi];
  let v = 0;
  p.cards.forEach(function (id) {
    const c = AW.CARD_BY_ID[id];
    if (c.color === 'blue' && c.eff.vp) v += c.eff.vp;
  });
  const st = E.stagesOf(p);
  for (let i = 0; i < p.stagesBuilt && i < st.length; i++) v += st[i].vp || 0;
  return v;
}
function renderNeighbors() {
  const hi = state.humanIdx;
  const li = E.leftOf(state, hi), ri = E.rightOf(state, hi);
  document.getElementById('neighbors').innerHTML =
    neighborHTML(li, '왼쪽 이웃 ' + AW.icon('arrowLeft', 'sm')) +
    neighborHTML(ri, '오른쪽 이웃 ' + AW.icon('arrowRight', 'sm'));
}

function renderWonderChip() {
  const hi = state.humanIdx;
  const p = state.players[hi];
  const w = E.wonderOf(p);
  const st = E.stagesOf(p);
  let pips = '';
  for (let i = 0; i < st.length; i++) pips += '<span class="nb-stage ' + (i < p.stagesBuilt ? 'on' : '') + '"></span>';
  let nextTxt = '완성!';
  if (p.stagesBuilt < st.length) nextTxt = (p.stagesBuilt + 1) + '단계 ' + costChips(st[p.stagesBuilt].cost);
  document.getElementById('wonderChip').innerHTML =
    '<span class="wc-glyph">' + AW.icon(w.glyph) + '</span>' +
    '<div class="wc-info">' +
      '<div class="wc-title">' + esc(w.ko) + '<span class="side-tag">' + p.wonderSide + '면</span></div>' +
      '<div class="wc-pips">' + pips + '<span class="wc-next">' + nextTxt + '</span></div>' +
    '</div>';
}

function renderHand() {
  const hi = state.humanIdx;
  const hand = state.hands[hi] || [];
  const head = document.getElementById('handHead');
  const lt = state.lastTurn;
  let ltText = '';
  if (lt) {
    const parts = lt.summary.map(function (r) {
      const nm = r.pi === hi ? '나' : pName(r.pi);
      const c = AW.CARD_BY_ID[r.cardId];
      const act = r.type === 'build' ? c.ko + ' 건설' : r.type === 'wonder' ? '불가사의 ' + (r.stageIndex + 1) + '단계' : c.ko + ' 폐기';
      return nm + ' ' + act;
    });
    ltText = '<span class="last-turn">지난 턴: ' + esc(parts.join(' · ')) + '</span>';
  }
  head.innerHTML = '<span class="hand-title">내 손패 <small>' + hand.length + '장 · 카드를 탭해 행동 선택</small></span>' + ltText;
  const wrap = document.getElementById('hand');
  if (!hand.length) { wrap.innerHTML = '<div class="city-empty">손패가 없습니다</div>'; return; }
  wrap.innerHTML = hand.map(function (id) {
    const card = AW.CARD_BY_ID[id];
    const info = cardStateInfo(id);
    return cardHTML(card, { stateCls: info.cls, flag: info.flag });
  }).join('');
}

/* ---------- 오버레이 공통 ---------- */
function showOverlay(inner, sheetMode) {
  const ov = document.getElementById('overlay');
  ov.innerHTML = inner;
  ov.classList.remove('hidden');
  ov.classList.toggle('sheet-mode', !!sheetMode);
}
function hideOverlay() {
  const ov = document.getElementById('overlay');
  ov.classList.add('hidden');
  ov.innerHTML = '';
  ov.classList.remove('sheet-mode');
}
function toast(msg, ms) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.classList.add('hidden'); }, (ms || 1600) / speed);
}

/* ---------- 카드 상세 시트 ---------- */
function openCard(cardId) {
  if (!state || state.phase !== 'pick') return;
  if (state.hands[state.humanIdx].indexOf(cardId) < 0) return;
  sheetCardId = cardId;
  overlay = { type: 'sheet' };
  renderSheet();
  AW.audio.play('select');
}
function renderSheet() {
  const hi = state.humanIdx;
  const card = AW.CARD_BY_ID[sheetCardId];
  const p = state.players[hi];
  const cb = E.canBuild(state, hi, sheetCardId);
  const cf = E.canFreeBuild(state, hi, sheetCardId);
  const cw = E.canWonder(state, hi);
  const w = E.wonderOf(p);
  const stages = E.stagesOf(p);
  const stage = p.stagesBuilt < stages.length ? stages[p.stagesBuilt] : null;

  const fx = AW.describeEffect(card.eff).map(function (t) {
    return '<div class="fx-line">' + AW.icon('vp') + '<span>' + esc(t) + '</span></div>';
  }).join('');

  let costHtml = '<div class="cost-line">' + (Object.keys(card.cost).length ? costChipsBig(card.cost) : '<span class="pay-ok">비용 없음 (무료)</span>') + '</div>';
  let payHtml = '';
  if (cb.ok && cb.kind === 'chain') {
    payHtml = '<div class="pay-ok">✓ 무료 연쇄 — 내 도시의 건물과 연결되어 자원 없이 건설</div>';
  } else {
    const tr = cb.trade || (cb.reason === 'coins' ? cb.trade : null);
    if (tr && tr.ok && tr.cost === 0 && !tr.leftCoins && !tr.rightCoins && !card.cost.coin && !Object.keys(tr.ownChart).length) {
      payHtml = '<div class="pay-ok">✓ 자원도 코인도 필요 없습니다 — 무료로 건설</div>';
    } else if (tr) {
      payHtml = '<div class="pay-grid">' +
        '<span class="k">내 생산</span><span class="v">' + chartChips(tr.ownChart) + '</span>' +
        '<span class="k">왼쪽 이웃</span><span class="v">' + chartChips(tr.leftChart) + (tr.leftCoins ? ' <span class="pay-warn">−' + tr.leftCoins + '코인</span>' : '') + '</span>' +
        '<span class="k">오른쪽 이웃</span><span class="v">' + chartChips(tr.rightChart) + (tr.rightCoins ? ' <span class="pay-warn">−' + tr.rightCoins + '코인</span>' : '') + '</span>' +
        (card.cost.coin ? '<span class="k">카드 비용</span><span class="v"><span class="pay-warn">코인 −' + card.cost.coin + '</span></span>' : '') +
        '<span class="k">합계</span><span class="v">' + (cb.ok ? '<span class="pay-ok">코인 ' + cb.cost + ' 지불 (보유 ' + p.coins + ')</span>' : '<span class="pay-warn">코인 ' + cb.cost + ' 필요 · 보유 ' + p.coins + ' → ' + (cb.short > 0 ? cb.short + ' 부족' : '') + '</span>') + '</span>' +
        '</div>';
    } else if (cb.reason === 'duplicate') {
      payHtml = '<div class="pay-warn">같은 이름의 건물을 이미 보유하고 있어 건설할 수 없습니다.</div>';
    } else if (cb.reason === 'trade') {
      payHtml = '<div class="pay-warn">필요한 자원을 내 도시·이웃 어느 곳에서도 조달할 수 없습니다.</div>';
    }
  }

  let wonderLine = '';
  if (stage) {
    const ct = E.computeTrade(state, hi, E.vecFromCost(stage.cost));
    wonderLine = '<div class="pay-grid">' +
      '<span class="k">' + (p.stagesBuilt + 1) + '단계 비용</span><span class="v">' + costChipsBig(stage.cost) + '</span>' +
      '<span class="k">효과</span><span class="v">' + esc(stageEffectShort(stage)) + '</span>' +
      (ct.ok ? '<span class="k">교역</span><span class="v">' + (ct.cost ? '<span class="pay-warn">이웃에게 코인 ' + ct.cost + '</span>' : '<span class="pay-ok">내 생산으로 충분</span>') + '</span>' : '<span class="k">교역</span><span class="v"><span class="pay-warn">자원 조달 불가</span></span>') +
      '</div>';
  }

  const buildSub = cb.ok ? (cb.kind === 'chain' ? '무료 연쇄' : cb.cost === 0 ? '무료' : '코인 ' + cb.cost + ' 지불') :
    (cb.reason === 'coins' ? '코인 ' + cb.cost + ' 필요 (보유 ' + p.coins + ')' : cb.reason === 'duplicate' ? '중복 건물 보유' : '자원 조달 불가');
  const wonderSub = !cw.ok ? cw.message : (cw.cost === 0 ? '무료' : '코인 ' + cw.cost + ' 지불');
  const flagBadge = card.chainIn ? '<span class="pill" title="연쇄 입구">' + AW.icon('chain') + ' 연쇄</span>' : '';
  const chainOut = (card.chainOut && card.chainOut.length) ? '<span class="pill" title="이 건물이 다음 시대 건물을 무료로 열어 줍니다">' + AW.icon('chain') + ' 다음 시대 연결</span>' : '';

  const html =
    '<div class="modal card-sheet" role="dialog" aria-modal="true">' +
      '<div class="sheet-grab"></div>' +
      '<div class="sheet-head">' +
        '<div class="sheet-card">' + cardHTML(card, { fullDesc: true }) + '</div>' +
        '<div class="sheet-info">' +
          '<div class="sheet-name">' + esc(card.ko) + '</div>' +
          '<div class="sheet-meta"><span class="pill">' + AW.COLORS[card.color].ko + '</span><span class="pill">시대 ' + romanAge(card.age) + '</span>' + flagBadge + chainOut + '</div>' +
          '<div class="sheet-effects">' + fx + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="sheet-section"><h4>건설 비용 · 교역 계산</h4>' + costHtml + payHtml + '</div>' +
      (stage ? '<div class="sheet-section"><h4>불가사의 — ' + esc(w.ko) + ' ' + p.wonderSide + '면</h4>' + wonderLine + '</div>' : '') +
      '<div class="sheet-actions">' +
        '<button class="act-btn build" data-sheet-act="build" ' + (cb.ok ? '' : 'disabled') + '><span class="ab-t">' + AW.icon('vp') + '건설</span><span class="ab-s">' + esc(buildSub) + '</span></button>' +
        '<button class="act-btn wonder" data-sheet-act="wonder" ' + (cw.ok ? '' : 'disabled') + '><span class="ab-t">' + AW.icon(w.glyph) + '불가사의 ' + (stage ? (p.stagesBuilt + 1) + '단계' : '완성') + '</span><span class="ab-s">' + esc(wonderSub) + '</span></button>' +
        (cf.ok ? '<button class="act-btn free" data-sheet-act="free"><span class="ab-t">' + AW.icon('zeus') + '올림피아 — 이 시대 무료 건설</span><span class="ab-s">자원·코인 없이 이 카드를 내 도시에 건설</span></button>' : '') +
        '<button class="act-btn discard" data-sheet-act="discard"><span class="ab-t">' + AW.icon('coin') + '폐기</span><span class="ab-s">카드를 버리고 국고에서 +3코인</span></button>' +
        '<button class="act-btn" data-sheet-act="close" style="grid-column:1/-1;min-height:44px"><span class="ab-t" style="justify-content:center">닫기</span></button>' +
      '</div>' +
    '</div>';
  showOverlay(html, true);
}

/* ---------- 사람 행동 실행 ---------- */
function sheetAction(kind) {
  if (!sheetCardId) return;
  const cardId = sheetCardId;
  let action;
  if (kind === 'build') action = { type: 'build', cardId: cardId };
  else if (kind === 'free') action = { type: 'build', cardId: cardId, free: true };
  else if (kind === 'wonder') action = { type: 'wonder', cardId: cardId };
  else if (kind === 'discard') action = { type: 'discard', cardId: cardId };
  else return;
  const before = snapshot();
  const beforeCoins = state.players[state.humanIdx].coins;
  const res = E.playTurn(state, action);
  if (!res.ok) {
    AW.audio.play('error');
    toast(res.message || '지금은 실행할 수 없습니다');
    return;
  }
  const paid = beforeCoins - state.players[state.humanIdx].coins;
  if (kind === 'wonder') AW.audio.play('wonder');
  else if (kind === 'discard') AW.audio.play('discard');
  else AW.audio.play('build');
  if (paid > 0 && kind !== 'discard') setTimeout(function () { AW.audio.play('coin'); }, 180);
  applySceneTurn(before);
  sheetCardId = null;
  hideOverlay();
  overlay = { type: null };
  saveState();
  renderGame();
  handlePhase();
}

function handlePhase() {
  if (!state) return;
  if (state.phase === 'pickDiscard') { openDiscardPick(); return; }
  if (state.phase === 'lastCard') { openLastCard(); return; }
  if (state.phase === 'conflict') { openConflict(); return; }
  if (state.phase === 'gameOver') { openGameOver(); return; }
  renderGame();
}
function resumeOverlayForPhase() {
  if (!state) return;
  if (state.phase === 'pickDiscard') openDiscardPick();
  else if (state.phase === 'lastCard') openLastCard();
  else if (state.phase === 'conflict') openConflict();
  else if (state.phase === 'gameOver') openGameOver();
  else renderGame();
}

/* ---------- 할리카르나소스: 버려진 카드에서 건설 ---------- */
function openDiscardPick() {
  discardSel = null;
  overlay = { type: 'discard' };
  renderDiscardPick();
}
function renderDiscardPick() {
  const hi = state.humanIdx;
  const p = state.players[hi];
  const cards = state.discard.slice().reverse();
  const grid = cards.length ? cards.map(function (id) {
    const card = AW.CARD_BY_ID[id];
    const dup = E.hasDuplicate(state, hi, id);
    const sel = discardSel === id ? 'sel' : '';
    const dis = dup ? 'state-done' : '';
    return cardHTML(card, { stateCls: sel + ' ' + dis });
  }).join('') : '<div class="city-empty">버려진 카드가 없습니다. 건너뛰기를 눌러 계속하세요.</div>';
  const selCard = discardSel ? AW.CARD_BY_ID[discardSel] : null;
  const html = '<div class="modal wide" role="dialog" aria-modal="true">' +
    '<h2>' + esc(E.wonderOf(p).ko) + ' — 버려진 카드에서 건설</h2>' +
    '<div class="m-sub">이번 턴 불가사의 단계를 세웠습니다. 지금까지 버려진 카드 중 1장을 골라 <b>무료로</b> 내 도시에 건설합니다. (같은 이름의 건물은 건설 불가)</div>' +
    '<div class="discard-grid">' + grid + '</div>' +
    (selCard ? '<div class="sheet-section"><div class="fx-line">' + AW.icon('vp') + '<span><b>' + esc(selCard.ko) + '</b> — ' + esc(AW.describeEffect(selCard.eff).join(' · ')) + '</span></div></div>' : '') +
    '<div class="m-actions">' +
      '<button class="btn" data-discard-act="pick" ' + (discardSel ? '' : 'disabled') + '>무료 건설</button>' +
      '<button class="btn ghost" data-discard-act="skip">건너뛰기</button>' +
    '</div>' +
    '</div>';
  showOverlay(html, false);
}
function submitDiscard(cardId) {
  const before = snapshot();
  const r = E.submitDiscardPick(state, cardId);
  if (!r.ok) { AW.audio.play('error'); toast(r.message || '선택할 수 없습니다'); return; }
  AW.audio.play(cardId ? 'build' : 'select');
  applySceneTurn(before);
  discardSel = null;
  hideOverlay(); overlay = { type: null };
  saveState();
  renderGame();
  handlePhase();
}

/* ---------- 바빌론 B: 7번째 카드 플레이 ---------- */
function openLastCard() {
  overlay = { type: 'lastcard' };
  renderLastCard();
}
function renderLastCard() {
  const hi = state.humanIdx;
  const p = state.players[hi];
  const cardId = state.lastCards[hi];
  if (!cardId) { resumeOverlayForPhase(); return; }
  const card = AW.CARD_BY_ID[cardId];
  const cb = E.canBuild(state, hi, cardId);
  const cw = E.canWonder(state, hi);
  const w = E.wonderOf(p);
  const stages = E.stagesOf(p);
  const fx = AW.describeEffect(card.eff).map(function (t) {
    return '<div class="fx-line">' + AW.icon('vp') + '<span>' + esc(t) + '</span></div>';
  }).join('');
  const buildSub = cb.ok ? (cb.kind === 'chain' ? '무료 연쇄' : cb.cost === 0 ? '무료' : '코인 ' + cb.cost + ' 지불') : (cb.reason === 'coins' ? '코인 ' + cb.cost + ' 필요' : '건설 불가');
  const wonderSub = !cw.ok ? cw.message : (cw.cost === 0 ? '무료' : '코인 ' + cw.cost + ' 지불');
  const html = '<div class="modal card-sheet" role="dialog" aria-modal="true">' +
    '<h2>바빌론 공중정원 — 7번째 카드</h2>' +
    '<div class="m-sub">B면 2단계 효과: 시대의 마지막 남은 카드를 버리지 않고 지금 플레이합니다.</div>' +
    '<div class="sheet-head">' +
      '<div class="sheet-card">' + cardHTML(card, { fullDesc: true }) + '</div>' +
      '<div class="sheet-info"><div class="sheet-name">' + esc(card.ko) + '</div>' +
      '<div class="sheet-meta"><span class="pill">' + AW.COLORS[card.color].ko + '</span><span class="pill">시대 ' + romanAge(card.age) + '</span></div>' +
      '<div class="sheet-effects">' + fx + '</div></div>' +
    '</div>' +
    '<div class="sheet-actions">' +
      '<button class="act-btn build" data-last-act="build" ' + (cb.ok ? '' : 'disabled') + '><span class="ab-t">' + AW.icon('vp') + '건설</span><span class="ab-s">' + esc(buildSub) + '</span></button>' +
      '<button class="act-btn wonder" data-last-act="wonder" ' + (cw.ok ? '' : 'disabled') + '><span class="ab-t">' + AW.icon(w.glyph) + '불가사의 ' + (p.stagesBuilt < stages.length ? (p.stagesBuilt + 1) + '단계' : '완성') + '</span><span class="ab-s">' + esc(wonderSub) + '</span></button>' +
      '<button class="act-btn discard" data-last-act="discard" style="grid-column:1/-1"><span class="ab-t">' + AW.icon('coin') + '폐기</span><span class="ab-s">카드를 버리고 국고에서 +3코인</span></button>' +
    '</div></div>';
  showOverlay(html, true);
}
function doLastCard(kind) {
  const hi = state.humanIdx;
  const cardId = state.lastCards[hi];
  const action = kind === 'build' ? { type: 'build', cardId: cardId } : kind === 'wonder' ? { type: 'wonder', cardId: cardId } : { type: 'discard', cardId: cardId };
  const before = snapshot();
  const r = E.submitLastCard(state, action);
  if (!r.ok) { AW.audio.play('error'); toast(r.message || '실행할 수 없습니다'); return; }
  AW.audio.play(kind === 'wonder' ? 'wonder' : kind === 'discard' ? 'discard' : 'build');
  applySceneTurn(before);
  hideOverlay(); overlay = { type: null };
  saveState();
  renderGame();
  handlePhase();
}

/* ---------- 군사 충돌 ---------- */
function openConflict() {
  if (!state || !state.conflict) return;
  const c = state.conflict;
  const hi = state.humanIdx;
  overlay = { type: 'conflict' };
  hideOverlay();
  if (scene && scene.ready) {
    clashPending = false;
    try { scene.playConflict(state.conflict); } catch (e) { /* ignore */ }
  } else {
    clashPending = true;
  }
  let win = false, lose = false;
  c.results.find(function (r) { return r.pi === hi; }).vs.forEach(function (v) {
    if (v.res === 'win') win = true; else if (v.res === 'lose') lose = true;
  });
  if (lose) AW.audio.play('conflictLose'); else if (win) AW.audio.play('conflictWin');
  toast('시대 ' + romanAge(c.age) + ' 군사 충돌!', Math.max(700, 1100 / speed));
  // 3D 충돌 빔·방패 이펙트를 잠깐 보여 준 뒤 선명한 2D 결과 모달을 띄운다
  clearTimeout(clashTimer);
  clashTimer = setTimeout(function () {
    if (!state || state.phase !== 'conflict') return;
    hideOverlay();
    overlay = { type: 'conflict' };
    renderConflict();
  }, 1150 / speed);
}
function renderConflict() {
  const c = state.conflict;
  const hi = state.humanIdx;
  const rows = c.results.map(function (r) {
    const p = state.players[r.pi];
    function cell(v) {
      const cls = v.res === 'win' ? 'res-win' : v.res === 'lose' ? 'res-lose' : 'res-tie';
      const dcls = v.delta > 0 ? 'delta-plus' : v.delta < 0 ? 'delta-minus' : '';
      const mark = v.res === 'win' ? '승' : v.res === 'lose' ? '패' : '무';
      return '<td><span class="' + cls + '">' + mark + '</span> <span style="opacity:.65;font-size:10.5px">(' + v.oppShields + ')</span> <span class="' + dcls + '">' + (v.delta > 0 ? '+' : '') + v.delta + '</span></td>';
    }
    const total = r.vs.reduce(function (a, v) { return a + v.delta; }, 0);
    return '<tr class="' + (r.pi === hi ? 'me' : '') + '"><td>' + esc(p.name) + '</td><td>' + r.shields + '</td>' + cell(r.vs[0]) + cell(r.vs[1]) +
      '<td class="' + (total > 0 ? 'delta-plus' : total < 0 ? 'delta-minus' : '') + '">' + (total > 0 ? '+' : '') + total + '</td></tr>';
  }).join('');
  const html = '<div class="modal wide" role="dialog" aria-modal="true">' +
    '<h2>시대 ' + romanAge(c.age) + ' 군사 충돌</h2>' +
    '<div class="m-sub">양옆 이웃과 방패 수를 겨룹니다 — 승리 +' + c.winVal + ' · 패배 −1 · 무승부 0 (괄호는 상대 방패)</div>' +
    '<table class="conflict-table"><thead><tr><th>플레이어</th><th>방패</th><th>왼쪽 이웃</th><th>오른쪽 이웃</th><th>합계</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<div class="m-actions"><button class="btn" data-conflict-act="next">' + (state.age < 3 ? '시대 ' + romanAge(state.age + 1) + ' 시작 →' : '최종 점수 계산 →') + '</button></div>' +
    '</div>';
  showOverlay(html, false);
}
function conflictNext() {
  const r = E.nextAge(state);
  if (!r.ok) return;
  hideOverlay(); overlay = { type: null };
  saveState();
  if (state.phase === 'gameOver') { openGameOver(); return; }
  if (scene && scene.ready) {
    try { scene.setAge(state.age, E.passDir(state.age)); } catch (e) { /* ignore */ }
  }
  AW.audio.play('turn');
  renderGame();
  toast('시대 ' + romanAge(state.age) + ' 시작 — 손패를 ' + (E.passDir(state.age) === 'left' ? '왼쪽' : '오른쪽') + '으로 넘깁니다');
}

/* ---------- 게임 종료 · 점수 ---------- */
function openGameOver() {
  overlay = { type: 'gameover' };
  renderGameOver();
  const sc = state.scores;
  if (sc && sc.winner === state.humanIdx) AW.audio.play('fanfare');
}
function renderGameOver() {
  const sc = state.scores || E.scoreGame(state);
  const hi = state.humanIdx;
  const win = sc.winner;
  const winRow = sc.rows[win];
  const isMe = win === hi;
  const rows = sc.ranking.map(function (r) {
    return '<tr class="' + (r.pi === hi ? 'me ' : '') + (r.rank === 1 ? 'win' : '') + '">' +
      '<td>' + r.rank + '. ' + esc(r.name) + '</td>' +
      '<td>' + (r.military > 0 ? '+' : '') + r.military + '</td>' +
      '<td>' + r.treasury + '</td>' +
      '<td>' + r.wonder + '</td>' +
      '<td>' + r.civilian + '</td>' +
      '<td>' + r.science + '</td>' +
      '<td>' + r.commerce + '</td>' +
      '<td>' + r.guilds + '</td>' +
      '<td class="total">' + r.total + '</td></tr>';
  }).join('');
  const me = sc.rows[hi];
  const sciTxt = ['나침반', '석판', '톱니'].map(function (n, i) { return n + ' ' + me.scienceCounts[i]; }).join(' · ') + (me.scienceWilds ? ' · 와일드 ' + me.scienceWilds : '');
  const gNotes = me.guildNotes.map(function (g) {
    return esc(AW.CARD_BY_ID[g.id].ko) + ' ' + g.vp + '점' + (g.copied ? ' (올림피아 복사)' : '');
  }).join(' · ');
  const html = '<div class="modal wide" role="dialog" aria-modal="true">' +
    '<div class="winner-banner"><div class="winner-crown">👑</div>' +
    '<div class="winner-title">' + (isMe ? '우승! ' + esc(winRow.name) : '우승: ' + esc(winRow.name)) + ' — ' + winRow.total + '점</div>' +
    '<div class="winner-sub">' + (sc.tieBreak ? '동점! 코인이 많은 쪽이 우승합니다 (동점자 코인 ' + winRow.coins + ')' : '시대 III 군사 충돌까지 모두 끝났습니다') + '</div></div>' +
    '<table class="score-table"><thead><tr><th>플레이어</th><th>군사</th><th>국고</th><th>불가사의</th><th>시민</th><th>과학</th><th>상업</th><th>길드</th><th>합계</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table>' +
    '<div class="guild-notes"><b style="color:var(--gold)">내 점수 상세</b> — 과학: ' + esc(sciTxt) + ' (점수 ' + me.science + ') · 국고: 코인 ' + me.coins + ' → ' + me.treasury + '점 · 군사: 시대별 ' + me.milDetail[1] + ' / ' + me.milDetail[2] + ' / ' + me.milDetail[3] + (gNotes ? ' · 길드: ' + gNotes : '') + '</div>' +
    '<div class="m-actions"><button class="btn" data-over-act="again">같은 설정 한 판 더</button><button class="btn ghost" data-over-act="setup">새 게임 설정</button></div>' +
    '</div>';
  showOverlay(html, false);
}

/* ---------- 도시 보기 ---------- */
function openCity(pi) {
  const gl = E.playerGlance(state, pi);
  const p = state.players[pi];
  const w = E.wonderOf(p);
  const side = w.sides[p.wonderSide];
  const st = side.stages;
  let stageHtml = st.map(function (s, i) {
    const done = i < p.stagesBuilt;
    return '<div class="wp-stage ' + (done ? 'done' : '') + '"><div class="st-t"><span>' + (i + 1) + '단계 ' + (done ? '✓' : '') + '</span><span>' + costChips(s.cost) + '</span></div><div class="st-e" style="-webkit-line-clamp:3">' + esc(AW.describeEffect(s, true).join(' · ')) + '</div></div>';
  }).join('');
  const groups = ['brown', 'grey', 'blue', 'yellow', 'red', 'green', 'purple'];
  let cardsHtml = '';
  groups.forEach(function (col) {
    const ids = p.cards.filter(function (id) { return AW.CARD_BY_ID[id].color === col; });
    if (!ids.length) return;
    cardsHtml += '<div class="city-group"><h4>' + AW.COLORS[col].ko + ' (' + ids.length + ')</h4><div class="city-cards">' +
      ids.map(function (id) {
        const c = AW.CARD_BY_ID[id];
        return '<span class="city-card c-' + col + '">' + esc(c.ko) + '</span>';
      }).join('') + '</div></div>';
  });
  const sci = gl.sci;
  const rel = pi === state.humanIdx ? '내 도시' : (pi === E.leftOf(state, state.humanIdx) ? '왼쪽 이웃' : pi === E.rightOf(state, state.humanIdx) ? '오른쪽 이웃' : '');
  const html = '<div class="modal wide" role="dialog" aria-modal="true">' +
    '<div class="city-head"><span class="city-glyph">' + AW.icon(w.glyph) + '</span>' +
    '<div><h2 style="margin:0">' + esc(p.name) + (p.isAI ? ' <span class="pill" style="font-size:11px">' + ({ easy: '쉬움', normal: '보통', strategic: '전략' }[p.level] || 'AI') + ' AI</span>' : '') + '</h2>' +
    '<div class="m-sub" style="margin:0">' + esc(w.ko) + ' · ' + p.wonderSide + '면 · ' + p.stagesBuilt + '/' + st.length + '단계 · ' + rel + '</div></div></div>' +
    '<div class="city-stats">' +
      '<span class="stat coins">' + AW.icon('coin') + '코인 ' + gl.coins + '</span>' +
      '<span class="stat shield">' + AW.icon('shield') + '방패 ' + gl.shields + '</span>' +
      '<span class="stat vp">' + AW.icon('vp') + '확정 승점 ' + currentFixedVp(pi) + '</span>' +
      '<span class="stat">' + AW.icon(sci.counts[0] > 0 ? 'compass' : 'tablet') + '과학 ' + sci.score + '점</span>' +
    '</div>' +
    '<div class="nb-stats" style="margin-top:2px">' + resourceMiniHTML(gl) + '</div>' +
    '<div class="sheet-section"><h4>불가사의 단계</h4><div class="wp-stages" style="flex-wrap:wrap">' + stageHtml + '</div></div>' +
    '<div class="sheet-section"><h4>건설한 건물 (' + p.cards.length + ')</h4>' + (cardsHtml || '<div class="city-empty">아직 건물이 없습니다</div>') + '</div>' +
    '<div class="m-actions"><button class="btn" data-city-act="close">닫기</button></div>' +
    '</div>';
  overlay = { type: 'city', pi: pi };
  showOverlay(html, false);
}

/* ---------- 규칙 ---------- */
function openRules() {
  overlay = { type: 'rules' };
  const html = '<div class="modal wide rules-modal" role="dialog" aria-modal="true">' +
    '<h2>게임 규칙</h2>' +
    '<div class="m-sub">에이지 원더스 3D — 3~7인 · 3개 시대 · 각 시대 6턴</div>' +
    '<h3>1. 시대와 드래프팅</h3>' +
    '<ul><li>시대 I → II → III. 각 시대 시작 시 인원×7장을 섞어 7장씩 나눠 가집니다.</li>' +
    '<li>매 턴 모든 플레이어가 동시에 손패에서 카드 1장을 골라 <b>건설 · 불가사의 단계 건설 · 폐기</b> 중 하나를 합니다.</li>' +
    '<li>남은 손패를 넘깁니다: <b>시대 I 왼쪽 → 시대 II 오른쪽 → 시대 III 왼쪽</b>. 원탁 중앙의 회전 화살표가 방향을 보여 줍니다.</li>' +
    '<li>6턴이 지나면 남은 7번째 카드는 자동으로 버려집니다(바빌론 B는 예외).</li></ul>' +
    '<h3>2. 세 가지 행동</h3>' +
    '<ul><li><b>건설</b>: 비용을 내고 내 도시에 카드를 놓습니다. 비어 있으면 무료.</li>' +
    '<li><b>불가사의 단계</b>: 카드 1장을 뒷면으로 써서 불가사의 1→2→3단계를 순서대로 짓습니다(비용은 보드에 표시). 단계를 지을 때마다 원탁 위 내 불가사의 3D 미니어처가 한 층씩 솟아오릅니다.</li>' +
    '<li><b>폐기</b>: 카드를 버리고 국고에서 <b>+3코인</b>.</li></ul>' +
    '<h3>3. 자원과 이웃 교역</h3>' +
    '<ul><li>기본 자원 4종(목재·석재·광석·벽돌), 가공 자원 3종(유리·양피지·직물). 생산은 매 턴 초기화되지 않습니다.</li>' +
    '<li>부족한 자원 1개당 <b>왼쪽 또는 오른쪽 이웃에게 2코인</b>을 주고 삽니다(그 이웃이 받습니다). 이웃의 갈색·회색 카드만 교역 가능하며, 선택형 자원(예: 목재 또는 석재)은 둘 중 하나로 공급됩니다.</li>' +
    '<li>교역 할인 카드(서쪽/동쪽 교역소·시장·올림피아 B 1단계)를 보유하면 해당 자원을 <b>1코인</b>에 삽니다. 엔진이 가장 싼 조합을 자동 계산합니다.</li>' +
    '<li><b>무료 연쇄</b>: 1·2시대 카드의 연결 표시가 있는 상위 건물은 자원 없이 무료로 건설합니다.</li>' +
    '<li>같은 이름의 건물은 한 도시에 1장만 지을 수 있습니다.</li></ul>' +
    '<h3>4. 카드 색</h3>' +
    '<ul><li>갈색 기본 자원 · 회색 가공 자원 · 파란색 시민(승점) · 노란색 상업(코인·할인·선택 자원·종료 승점) · 빨간색 군사(방패) · 초록색 과학(나침반·석판·톱니) · 보라색 길드(3시대, 인원+2장 투입).</li></ul>' +
    '<h3>5. 군사 충돌</h3>' +
    '<ul><li>각 시대가 끝나면 양옆 이웃과 방패 수를 비교합니다: 승리 <b>시대 I +1 / II +3 / III +5</b>, 패배 −1, 무승부 0.</li></ul>' +
    '<h3>6. 최종 점수</h3>' +
    '<ul><li>군사 + 국고(코인 3개당 1점) + 불가사의 + 시민(파란색) + 과학(<b>기호별 개수² + 3종 세트당 7점</b>, 와일드 기호는 최적 배분) + 상업(노란색) + 길드(보라색).</li>' +
    '<li>동점이면 코인이 많은 플레이어가 우승합니다.</li></ul>' +
    '<h3>7. 3D 원탁 조작</h3>' +
    '<ul><li>빈 공간을 <b>드래그</b>해 원탁을 돌리고, <b>휠·핀치</b>로 확대/축소합니다. 상단의 <b>내 도시 / 전체 원탁 / 이웃 비교</b> 버튼으로 시점을 바꿉니다.</li>' +
    '<li>원탁 위 <b>불가사의 받침대나 도시 타일</b>을 탭하면 그 도시의 상세 정보가 열립니다.</li></ul>' +
    '<div class="m-actions"><button class="btn" data-rules-act="close">닫기</button></div>' +
    '</div>';
  showOverlay(html, false);
}

/* ---------- 메뉴 ---------- */
function openMenu() {
  overlay = { type: 'menu' };
  const html = '<div class="modal" role="dialog" aria-modal="true">' +
    '<h2>메뉴</h2>' +
    '<div class="m-sub">진행 상황은 자동 저장됩니다.</div>' +
    '<div class="m-actions" style="flex-direction:column">' +
      '<button class="btn ghost" data-menu-act="resume">계속하기</button>' +
      '<button class="btn ghost" data-menu-act="rules">게임 규칙</button>' +
      '<button class="btn ghost" data-menu-act="city">내 도시 자세히 보기</button>' +
      '<button class="btn ghost" data-menu-act="center">카메라 전체 원탁으로</button>' +
      '<button class="btn danger" data-menu-act="newgame">새 게임 (설정 화면으로)</button>' +
    '</div></div>';
  showOverlay(html, false);
}

/* ---------- 이벤트 위임 ---------- */
document.addEventListener('click', function (ev) {
  const t = ev.target;
  const el = function (sel) { return t.closest ? t.closest(sel) : null; };

  if (t.id === 'overlay') {
    if (['sheet', 'city', 'rules', 'menu'].indexOf(overlay.type) >= 0) {
      if (overlay.type === 'sheet') sheetCardId = null;
      hideOverlay(); overlay = { type: null };
      if (state) renderGame();
    }
    return;
  }

  const setupBtn = el('[data-setup-players],[data-setup-level],[data-setup-wonder]');
  if (setupBtn) {
    if (setupBtn.hasAttribute('data-setup-players')) { setup.playerCount = +setupBtn.getAttribute('data-setup-players'); }
    else if (setupBtn.hasAttribute('data-setup-level')) { setup.level = setupBtn.getAttribute('data-setup-level'); }
    else {
      const v = setupBtn.getAttribute('data-setup-wonder');
      setup.wonder = v === 'random' ? null : { id: v.split(':')[0], side: v.split(':')[1] };
    }
    savePrefs(); updateSetupClasses(); AW.audio.play('select');
    return;
  }

  const camBtn = el('[data-cam]');
  if (camBtn) {
    const name = camBtn.getAttribute('data-cam');
    if (scene && scene.ready) scene.setPreset(name);
    updatePresetButtons(name);
    AW.audio.play('select');
    return;
  }

  const act = el('[data-act]');
  if (act) {
    const a = act.getAttribute('data-act');
    if (a === 'start') { startGame(); return; }
    if (a === 'continue') { continueGame(); return; }
    if (a === 'rules') { openRules(); return; }
    if (a === 'menu') { openMenu(); return; }
    if (a === 'sound') { const on = AW.audio.toggle(); document.getElementById('btnSound').innerHTML = AW.icon(on ? 'sound' : 'mute'); toast(on ? '효과음 켜짐' : '효과음 꺼짐', 900); return; }
    if (a === 'speed') {
      speed = speed === 1 ? 2 : 1;
      savePrefs();
      document.getElementById('btnSpeed').textContent = speed + '×';
      if (scene) scene.setSpeed(speed);
      toast('연출 속도 ' + speed + '×', 900);
      return;
    }
  }

  const sheetAct = el('[data-sheet-act]');
  if (sheetAct) {
    const k = sheetAct.getAttribute('data-sheet-act');
    if (k === 'close') { sheetCardId = null; hideOverlay(); overlay = { type: null }; return; }
    sheetAction(k);
    return;
  }
  const discardAct = el('[data-discard-act]');
  if (discardAct) {
    const k = discardAct.getAttribute('data-discard-act');
    if (k === 'skip') { submitDiscard(null); return; }
    if (k === 'pick' && discardSel) { submitDiscard(discardSel); return; }
  }
  const lastAct = el('[data-last-act]');
  if (lastAct) { doLastCard(lastAct.getAttribute('data-last-act')); return; }
  const confAct = el('[data-conflict-act]');
  if (confAct) { conflictNext(); return; }
  const overAct = el('[data-over-act]');
  if (overAct) {
    const k = overAct.getAttribute('data-over-act');
    if (k === 'again') { hideOverlay(); overlay = { type: null }; restartSame(); }
    else if (k === 'setup') { backToSetup(); }
    return;
  }
  const cityAct = el('[data-city-act]');
  if (cityAct) { hideOverlay(); overlay = { type: null }; if (state) renderGame(); return; }
  const rulesAct = el('[data-rules-act]');
  if (rulesAct) { hideOverlay(); overlay = { type: null }; if (state) renderGame(); return; }
  const menuAct = el('[data-menu-act]');
  if (menuAct) {
    const k = menuAct.getAttribute('data-menu-act');
    if (k === 'resume') { hideOverlay(); overlay = { type: null }; if (state) renderGame(); }
    else if (k === 'rules') { openRules(); }
    else if (k === 'city') { if (state) openCity(state.humanIdx); }
    else if (k === 'center') {
      hideOverlay(); overlay = { type: null };
      if (scene && scene.ready) scene.setPreset('overview');
      updatePresetButtons('overview');
      if (state) renderGame();
    }
    else if (k === 'newgame') { backToSetup(); }
    return;
  }

  const wc = el('#wonderChip');
  if (wc && state) { openCity(state.humanIdx); return; }

  const nb = el('[data-city]');
  if (nb && state) { openCity(+nb.getAttribute('data-city')); return; }

  if (overlay.type === 'discard') {
    const dc = el('.discard-grid [data-card], .discard-grid .card');
    if (dc) {
      const id = dc.getAttribute('data-card');
      if (id && !dc.classList.contains('state-done')) { discardSel = id; AW.audio.play('select'); renderDiscardPick(); }
      return;
    }
  }

  const cardEl = el('#hand [data-card]');
  if (cardEl && state) { openCard(cardEl.getAttribute('data-card')); return; }
});

document.addEventListener('keydown', function (ev) {
  if (ev.key === 'Escape') {
    if (['sheet', 'city', 'rules', 'menu'].indexOf(overlay.type) >= 0) {
      sheetCardId = null; hideOverlay(); overlay = { type: null }; if (state) renderGame();
    }
  }
});

/* ---------- 테스트·디버그 도우미 ---------- */
function autoStep() {
  if (!state) return false;
  if (state.phase === 'pick') {
    const before = snapshot();
    const act = AW.ai.choose(state, state.humanIdx);
    let r = E.playTurn(state, act);
    if (!r.ok) {
      const hand = state.hands[state.humanIdx];
      r = E.playTurn(state, { type: 'discard', cardId: hand[0] });
    }
    if (!r.ok) return false;
    applySceneTurn(before);
    saveState();
    while (state.phase === 'pickDiscard' || state.phase === 'lastCard') {
      const before2 = snapshot();
      if (state.phase === 'pickDiscard') {
        const pick = AW.ai.chooseDiscard(state, state.humanIdx);
        E.submitDiscardPick(state, pick);
      } else if (state.phase === 'lastCard') {
        const act2 = AW.ai.chooseLastCard(state, state.humanIdx, state.lastCards[state.humanIdx]);
        E.submitLastCard(state, act2);
      }
      applySceneTurn(before2);
    }
    saveState();
    if (state.phase === 'conflict') {
      handlePhase();
    } else {
      renderGame();
    }
    return true;
  }
  if (state.phase === 'conflict') {
    E.nextAge(state);
    saveState();
    if (state.phase !== 'gameOver' && scene && scene.ready) scene.setAge(state.age, E.passDir(state.age));
    handlePhase();
    return true;
  }
  return false;
}

function init() {
  loadPrefs();
  renderSetup();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* ignore */ });
    });
  }
}

window.AW3D = {
  getState: function () { return state; },
  getScene: function () { return scene; },
  getDebug: function () {
    return {
      scene: scene ? scene.getDebugInfo() : null,
      sceneFailed: sceneFailed,
      sceneLog: sceneLog,
      phase: state ? state.phase : null,
      age: state ? state.age : null,
      turn: state ? state.turn : null
    };
  },
  startGame: startGame,
  continueGame: continueGame,
  backToSetup: backToSetup,
  openCard: openCard,
  openCity: openCity,
  openRules: openRules,
  handlePhase: handlePhase,
  autoStep: autoStep,
  toast: toast,
  setPreset: function (n) { if (scene && scene.ready) scene.setPreset(n); updatePresetButtons(n); },
  seatScreenPos: function (pi) { return scene ? scene.seatScreenPos(pi) : null; },
  render: function () { if (state) renderGame(); },
  setSetup: function (patch) { Object.assign(setup, patch); updateSetupClasses(); },
  getOverlay: function () { return overlay; },
  saveKey: SAVE_KEY
};

init();
