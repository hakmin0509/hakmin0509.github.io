/* 전통 윷놀이 한판 · YutNori — app.js v3 (app 2.1)
   정통 29칸 윷판 · 도·개·걸·윷·모·백도 · 잡기·업기·지름길 · 1인 AI 대전 · 2~4인 로컬 대전
   v2: 첫 화면 즉시 플레이 · 큰 이동 버튼 바 · 윷판 말풍선·점선 원 전체 클릭 가능
   v3: AI 난이도 3단계(쉬움·보통·어려움) — 어려움 AI는 완주·잡기(업힌 말)·지름길·방·위협 회피·업기·새 말 분산을
       수읽기로 계산하고 남은 결과의 다음 수(1수 앞)까지 견줍니다.
   외부 라이브러리·CDN 없이 브라우저에서만 동작합니다. */
(function () {
  'use strict';

  var VERSION = '2.1';
  var STORE_RECORD = 'yutnori-record-v1';
  var STORE_SETTINGS = 'yutnori-settings-v1';
  var STORE_MUTED = 'yutnori-muted';
  var SVGNS = 'http://www.w3.org/2000/svg';

  /* ── 윷 결과 ─────────────────────────────── */
  var OUTCOMES = {
    do:     { key: 'do',     label: '도',   steps: 1,  extra: false, detail: '1칸 앞으로' },
    gae:    { key: 'gae',    label: '개',   steps: 2,  extra: false, detail: '2칸 앞으로' },
    geol:   { key: 'geol',   label: '걸',   steps: 3,  extra: false, detail: '3칸 앞으로' },
    yut:    { key: 'yut',    label: '윷',   steps: 4,  extra: true,  detail: '4칸 앞으로 · 한 번 더!' },
    mo:     { key: 'mo',     label: '모',   steps: 5,  extra: true,  detail: '5칸 앞으로 · 한 번 더!' },
    backdo: { key: 'backdo', label: '백도', steps: -1, extra: false, detail: '1칸 뒤로' }
  };

  var STICK_PRESETS = {
    do:     [false, true,  false, false],
    gae:    [false, true,  true,  false],
    geol:   [true,  true,  true,  false],
    yut:    [true,  true,  true,  true ],
    mo:     [false, false, false, false],
    backdo: [true,  false, false, false]
  };

  /* ── 29칸 윷판: 경로 ───────────────────────
     바깥길 O: 0(출발·도착) → 1…19 → 완주
     지름길 A: 5(모) → 20 → 21 → 28(방) → 22 → 23 → 15(찌모) → 16…19 → 완주
     지름길 B: 10(뒷모) → 24 → 25 → 28(방) → 26 → 27 → 완주
     방에서 꺾은 길 C: 28(방) → 26 → 27 → 완주 */
  var PATHS = {
    O: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19],
    A: [5, 20, 21, 28, 22, 23, 15, 16, 17, 18, 19],
    B: [10, 24, 25, 28, 26, 27],
    C: [28, 26, 27]
  };

  var CANON = {};
  (function initCanon() {
    var n;
    for (n = 0; n <= 4; n++) CANON[n] = { path: 'O', idx: n };
    CANON[5] = { path: 'A', idx: 0 };
    for (n = 6; n <= 9; n++) CANON[n] = { path: 'O', idx: n };
    CANON[10] = { path: 'B', idx: 0 };
    for (n = 11; n <= 14; n++) CANON[n] = { path: 'O', idx: n };
    CANON[15] = { path: 'O', idx: 15 };
    for (n = 16; n <= 19; n++) CANON[n] = { path: 'O', idx: n };
    CANON[20] = { path: 'A', idx: 1 }; CANON[21] = { path: 'A', idx: 2 };
    CANON[22] = { path: 'A', idx: 4 }; CANON[23] = { path: 'A', idx: 5 };
    CANON[24] = { path: 'B', idx: 1 }; CANON[25] = { path: 'B', idx: 2 };
    CANON[26] = { path: 'C', idx: 1 }; CANON[27] = { path: 'C', idx: 2 };
  })();

  var NODE_POS = (function () {
    var pos = {};
    var LO = 60, HI = 540, S = 96, i;
    for (i = 0; i <= 5; i++) pos[i] = { x: LO + S * i, y: HI };          // 0..5 아래변(왼→오)
    for (i = 1; i <= 5; i++) pos[5 + i] = { x: HI, y: HI - S * i };       // 6..10 오른변
    for (i = 1; i <= 5; i++) pos[10 + i] = { x: HI - S * i, y: LO };      // 11..15 윗변
    for (i = 1; i <= 4; i++) pos[15 + i] = { x: LO, y: LO + S * i };      // 16..19 왼변
    pos[28] = { x: 300, y: 300 };
    pos[20] = { x: 460, y: 460 }; pos[21] = { x: 380, y: 380 };
    pos[22] = { x: 220, y: 220 }; pos[23] = { x: 140, y: 140 };
    pos[24] = { x: 460, y: 140 }; pos[25] = { x: 380, y: 220 };
    pos[26] = { x: 220, y: 380 }; pos[27] = { x: 140, y: 460 };
    return pos;
  })();

  var KEY_NODES = { 0: true, 5: true, 10: true, 15: true, 28: true };

  var PALETTE = [
    { key: 'red',   short: '빨강', color: '#DC2626', dark: '#991B1B', tint: '#FEE2E2' },
    { key: 'blue',  short: '파랑', color: '#2563EB', dark: '#1D4ED8', tint: '#DBEAFE' },
    { key: 'amber', short: '황토', color: '#B45309', dark: '#92400E', tint: '#FEF3C7' },
    { key: 'green', short: '초록', color: '#047857', dark: '#065F46', tint: '#D1FAE5' }
  ];

  var DEFAULT_SETTINGS = { mode: 'ai', aiLevel: 'normal', localCount: 2, pieces: 4, backdo: true };
  var AI_LEVELS = { easy: '쉬움', normal: '보통', hard: '어려움' };
  function aiLevelLabel(level) { return AI_LEVELS[level] || AI_LEVELS.normal; }

  /* ── 상태 ───────────────────────────────── */
  var state = null;
  var record = loadRecord();
  var muted = false;
  try { muted = localStorage.getItem(STORE_MUTED) === '1'; } catch (e) {}
  var ui = { fast: false, rollSeq: 0, throwSeq: 0, lastOpts: [] };
  var forcedRoll = null;
  var aiTimer = null;
  var winTimer = null;
  var recordTimer = null;
  var activeModal = null;

  /* ── DOM ────────────────────────────────── */
  var $ = function (id) { return document.getElementById(id); };
  var board, layerDest, layerPieces;
  var btnThrow, btnSound, btnRules, btnNew, btnResetRecord, btnRulesClose;
  var setupModal, winModal, rulesModal;
  var turnBadge, turnBadgeText, bonusBadge;
  var rollName, rollDetail, throwHint;
  var chipsEl, resultsEmpty, resultsHint;
  var actionBar;
  var playersEl, moveLogEl, logEmpty, srStatus;

  /* ── 유틸 ───────────────────────────────── */
  function nodeOf(piece) { return PATHS[piece.path][piece.idx]; }
  function doneCount(pl) { var n = 0, i; for (i = 0; i < pl.pieces.length; i++) if (pl.pieces[i].status === 'done') n++; return n; }
  function waitingCount(pl) { var n = 0, i; for (i = 0; i < pl.pieces.length; i++) if (pl.pieces[i].status === 'wait') n++; return n; }
  function boardCount(pl) { var n = 0, i; for (i = 0; i < pl.pieces.length; i++) if (pl.pieces[i].status === 'board') n++; return n; }
  function pickRandom(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  function canonFor(node, via) {
    if (node === 28) return { path: 'C', idx: 0, entry: (via === 'B' || via === 'C') ? 'B' : 'A' };
    var c = CANON[node];
    return { path: c.path, idx: c.idx, entry: null };
  }

  function forwardDest(st, steps) {
    var nodes = PATHS[st.path];
    var ni = st.idx + steps;
    if (ni >= nodes.length) return { finish: true };
    return { node: nodes[ni], via: st.path };
  }

  function backwardDest(st) {
    var path = st.path, idx = st.idx;
    if (path === 'C' && idx === 0) { // 중앙 방에서 한 칸 뒤로
      return st.entry === 'B' ? { node: 25, via: 'B' } : { node: 21, via: 'A' };
    }
    if (path === 'A' && idx === 0) return { node: 4, via: 'O' };  // 5번 모서리에서 뒤로
    if (path === 'B' && idx === 0) return { node: 9, via: 'O' };  // 10번 모서리에서 뒤로
    var prev = idx - 1;
    if (prev <= 0) {
      if (path === 'O') return { wait: true }; // 1번 칸 → 출발 전
      return { node: PATHS[path][0], via: path };
    }
    return { node: PATHS[path][prev], via: path };
  }

  function resolveDest(d) {
    if (d.finish) return { dest: 'FINISH' };
    if (d.wait) return { dest: 'WAIT' };
    return { dest: d.node, state: canonFor(d.node, d.via) };
  }

  function boardGroups(pl) {
    var map = {}, order = [], i, p, n;
    for (i = 0; i < pl.pieces.length; i++) {
      p = pl.pieces[i];
      if (p.status !== 'board') continue;
      n = nodeOf(p);
      if (!map[n]) { map[n] = []; order.push(n); }
      map[n].push(p);
    }
    return order.map(function (n) { return { node: n, pieces: map[n], head: map[n][0] }; });
  }

  function findPieceById(id) {
    var i, j, pl, p;
    for (i = 0; i < state.players.length; i++) {
      pl = state.players[i];
      for (j = 0; j < pl.pieces.length; j++) { p = pl.pieces[j]; if (p.id === id) return p; }
    }
    return null;
  }

  /* ── 기록 (localStorage) ─────────────────── */
  function loadRecord() {
    var base = { wins: 0, losses: 0, streak: 0, bestStreak: 0, captures: 0, games: 0 };
    try {
      var raw = localStorage.getItem(STORE_RECORD);
      if (!raw) return base;
      var r = JSON.parse(raw);
      if (r && typeof r === 'object') {
        Object.keys(base).forEach(function (k) { if (typeof r[k] === 'number' && isFinite(r[k])) base[k] = r[k]; });
      }
    } catch (e) {}
    return base;
  }
  function saveRecord() {
    try { localStorage.setItem(STORE_RECORD, JSON.stringify(record)); } catch (e) {}
  }
  function loadSettings() {
    var s = Object.assign({}, DEFAULT_SETTINGS);
    try {
      var raw = localStorage.getItem(STORE_SETTINGS);
      if (raw) {
        var r = JSON.parse(raw);
        if (r && typeof r === 'object') {
          if (r.mode === 'ai' || r.mode === 'local') s.mode = r.mode;
          if (r.aiLevel === 'easy' || r.aiLevel === 'normal' || r.aiLevel === 'hard') s.aiLevel = r.aiLevel;
          if (r.localCount >= 2 && r.localCount <= 4) s.localCount = Math.floor(r.localCount);
          if (r.pieces >= 2 && r.pieces <= 4) s.pieces = Math.floor(r.pieces);
          if (typeof r.backdo === 'boolean') s.backdo = r.backdo;
        }
      }
    } catch (e) {}
    return s;
  }
  function saveSettings(s) {
    try { localStorage.setItem(STORE_SETTINGS, JSON.stringify(s)); } catch (e) {}
  }

  /* ── 효과음 (Web Audio API) ─────────────── */
  var audio = { ctx: null, master: null };

  function ensureAudio() {
    if (audio.ctx) {
      try { if (audio.ctx.state === 'suspended') audio.ctx.resume(); } catch (e) {}
      return audio.ctx;
    }
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio.ctx = new AC();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.55;
      audio.master.connect(audio.ctx.destination);
    } catch (e) { audio.ctx = null; audio.master = null; }
    return audio.ctx;
  }
  function tone(freq, at, dur, type, peak) {
    var ctx = audio.ctx;
    if (!ctx || !audio.master) return;
    try {
      var osc = ctx.createOscillator();
      var g = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, at);
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(peak || 0.12, at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      osc.connect(g); g.connect(audio.master);
      osc.start(at); osc.stop(at + dur + 0.03);
    } catch (e) {}
  }
  function noise(at, dur, freq, q, peak) {
    var ctx = audio.ctx;
    if (!ctx || !audio.master) return;
    try {
      var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      var buf = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = buf.getChannelData(0);
      var i;
      for (i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var src = ctx.createBufferSource(); src.buffer = buf;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq || 1700; bp.Q.value = q || 1.4;
      var g = ctx.createGain(); g.gain.value = peak || 0.22;
      src.connect(bp); bp.connect(g); g.connect(audio.master);
      src.start(at);
    } catch (e) {}
  }
  var sfx = {
    clack: function () {
      if (muted) return;
      var ctx = ensureAudio(); if (!ctx) return;
      var t = ctx.currentTime + 0.02, i;
      for (i = 0; i < 4; i++) {
        noise(t + i * 0.085 + Math.random() * 0.02, 0.055, 1500 + i * 160, 1.3, 0.26);
        tone(190 + i * 14, t + i * 0.085, 0.07, 'triangle', 0.09);
      }
    },
    extra: function () {
      if (muted) return;
      var ctx = ensureAudio(); if (!ctx) return;
      var t = ctx.currentTime + 0.01;
      tone(587.33, t, 0.14, 'sine', 0.12);
      tone(783.99, t + 0.11, 0.22, 'sine', 0.13);
    },
    backdo: function () {
      if (muted) return;
      var ctx = ensureAudio(); if (!ctx) return;
      var t = ctx.currentTime + 0.01;
      tone(329.63, t, 0.16, 'triangle', 0.1);
      tone(246.94, t + 0.12, 0.24, 'triangle', 0.11);
    },
    capture: function () {
      if (muted) return;
      var ctx = ensureAudio(); if (!ctx) return;
      var t = ctx.currentTime + 0.01;
      noise(t, 0.16, 520, 0.9, 0.34);
      tone(150, t, 0.22, 'triangle', 0.16);
      tone(659.25, t + 0.08, 0.14, 'sine', 0.1);
    },
    finish: function () {
      if (muted) return;
      var ctx = ensureAudio(); if (!ctx) return;
      var t = ctx.currentTime + 0.01;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) { tone(f, t + i * 0.085, 0.24, 'sine', 0.11); });
    },
    win: function () {
      if (muted) return;
      var ctx = ensureAudio(); if (!ctx) return;
      var t = ctx.currentTime + 0.01;
      [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 1318.5].forEach(function (f, i) { tone(f, t + i * 0.12, 0.32, 'triangle', 0.13); });
      noise(t, 0.25, 2400, 0.8, 0.12);
    }
  };

  /* ── 게임 상태 만들기 ───────────────────── */
  function buildState(settings) {
    var count = settings.mode === 'ai' ? 2 : settings.localCount;
    var players = [], i, k;
    for (i = 0; i < count; i++) {
      var pal = PALETTE[i];
      var isAI = settings.mode === 'ai' && i === 1;
      var tag = '';
      if (settings.mode === 'ai') tag = i === 0 ? '나' : ('AI · ' + aiLevelLabel(settings.aiLevel));
      var pieces = [];
      for (k = 0; k < settings.pieces; k++) {
        pieces.push({ id: i + '-' + k, owner: i, status: 'wait', path: 'O', idx: 0, entry: null });
      }
      players.push({ idx: i, name: (i + 1) + '번 ' + pal.short, short: pal.short, color: pal.color, dark: pal.dark, tint: pal.tint, isAI: isAI, tag: tag, captures: 0, throws: 0, pieces: pieces });
    }
    return {
      settings: Object.assign({}, settings),
      players: players,
      current: 0, pending: [], credits: 0, bonusStreak: 0, selectedResultId: null,
      phase: 'idle', winner: null, lastRoll: null, lastMoved: null,
      turnNo: 1, log: []
    };
  }

  function newGame(settings) {
    clearTimeout(aiTimer); clearTimeout(winTimer); aiTimer = null; winTimer = null;
    ui.rollSeq = 0; ui.throwSeq = 0; forcedRoll = null;
    state = buildState(settings);
    state.log = [];
    closeAllModals();
    renderAll();
    beginTurn();
  }

  function beginTurn() {
    state.pending = []; state.credits = 0; state.bonusStreak = 0; state.selectedResultId = null;
    var pl = state.players[state.current];
    if (pl.isAI) {
      state.phase = 'ai';
      renderAll();
      scheduleAI(ui.fast ? 25 : 520);
    } else {
      state.phase = 'idle';
      renderAll();
      announce(pl.name + ' 차례. 윷을 던지세요.');
    }
  }

  function endTurn() {
    state.current = (state.current + 1) % state.players.length;
    state.turnNo += 1;
    beginTurn();
  }

  function announce(text) {
    if (!srStatus) return;
    srStatus.textContent = '';
    setTimeout(function () { srStatus.textContent = text; }, 30);
  }

  function addLog(ownerIdx, text) {
    if (!state) return;
    state.log.unshift({ owner: ownerIdx, text: text });
    if (state.log.length > 40) state.log.length = 40;
  }

  /* ── 윷 던지기 ──────────────────────────── */
  function outcomeFromSticks(flat, backdoOn) {
    var n = 0, i;
    for (i = 0; i < 4; i++) if (flat[i]) n++;
    if (n === 0) return 'mo';
    if (n === 4) return 'yut';
    if (n === 3) return 'geol';
    if (n === 2) return 'gae';
    return (backdoOn && flat[0]) ? 'backdo' : 'do';
  }

  function rollSticks() {
    if (forcedRoll) {
      var f = forcedRoll; forcedRoll = null;
      if (STICK_PRESETS[f]) return STICK_PRESETS[f].slice();
    }
    var out = [], i;
    for (i = 0; i < 4; i++) out.push(Math.random() < 0.5);
    return out;
  }

  function canThrow() {
    if (!state || state.winner !== null) return false;
    if (state.players[state.current].isAI) return false;
    if (state.phase === 'rolling' || state.phase === 'ai' || state.phase === 'over' || state.phase === 'setup') return false;
    return state.credits > 0 || state.pending.length === 0;
  }
  function canThrowNow() {
    if (!state || state.winner !== null) return false;
    if (state.phase === 'rolling' || state.phase === 'over' || state.phase === 'setup') return false;
    return state.credits > 0 || state.pending.length === 0;
  }

  function animateSticks(flat) {
    var sticks = Array.prototype.slice.call(document.querySelectorAll('#yut-sticks .ystick'));
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var dur = ui.fast ? 20 : 860;
    if (!reduce && !ui.fast) {
      sticks.forEach(function (el, i) {
        if (!el.animate) return;
        var dir = i % 2 === 0 ? 1 : -1;
        var spin = (300 + Math.floor(Math.random() * 2) * 360) * dir;
        var dx = (Math.random() * 2 - 1) * 14;
        var lift = 82 + Math.random() * 26;
        var d = 560 + i * 42;
        try {
          el.animate([
            { transform: 'translate(0px, 0px) rotate(0deg)' },
            { transform: 'translate(' + (dx * 0.3).toFixed(1) + 'px, ' + (-lift).toFixed(0) + 'px) rotate(' + (spin * 0.55).toFixed(0) + 'deg)', offset: 0.45 },
            { transform: 'translate(' + dx.toFixed(1) + 'px, ' + (Math.random() * 4).toFixed(1) + 'px) rotate(' + spin.toFixed(0) + 'deg)' }
          ], { duration: d, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' });
        } catch (e) {}
      });
    }
    sfx.clack();
    return dur;
  }

  function doThrow() {
    if (!canThrowNow()) return;
    ensureAudio();
    var pl = state.players[state.current];
    if (state.credits > 0) state.credits -= 1;
    pl.throws += 1;
    var flat = rollSticks();
    var key = outcomeFromSticks(flat, !!state.settings.backdo);
    state.phase = 'rolling';
    state.lastRoll = null;
    renderAll();
    var token = ++ui.throwSeq;
    var dur = animateSticks(flat);
    setTimeout(function () { finishThrow(token, flat, key); }, dur);
  }

  function finishThrow(token, flat, key) {
    if (token !== ui.throwSeq || !state || state.winner !== null) return;
    var pl = state.players[state.current];
    var out = OUTCOMES[key];
    state.lastRoll = { sticks: flat.slice(), key: key };
    state.pending.push({ id: 'r' + (++ui.rollSeq), key: key, steps: out.steps, extra: !!out.extra });
    if (out.extra) { state.credits += 1; state.bonusStreak += 1; }
    state.selectedResultId = state.pending[state.pending.length - 1].id;
    var els = document.querySelectorAll('#yut-sticks .ystick');
    Array.prototype.forEach.call(els, function (el, i) { el.dataset.face = flat[i] ? 'flat' : 'round'; });
    if (out.extra) sfx.extra();
    else if (key === 'backdo') sfx.backdo();
    if (out.extra) addLog(pl.idx, out.label + ' — 한 번 더!');
    announce(pl.name + ' ' + out.label + (out.extra ? ', 한 번 더 던집니다' : ''));
    if (pl.isAI) {
      state.phase = 'ai';
      scheduleAI();
    } else {
      state.phase = 'select';
      renderAll();
    }
  }

  /* ── 이동 선택지 ─────────────────────────── */
  function makeOption(res, pIdx, base) {
    base.resultId = res.id; base.resultKey = res.key; base.owner = pIdx;
    base.captured = []; base.mergedOwn = 0;
    if (base.dest !== 'FINISH' && base.dest !== 'WAIT') {
      var i, j, op, p;
      for (i = 0; i < state.players.length; i++) {
        op = state.players[i];
        if (op.idx === pIdx) continue;
        for (j = 0; j < op.pieces.length; j++) {
          p = op.pieces[j];
          if (p.status === 'board' && nodeOf(p) === base.dest) base.captured.push(p.id);
        }
      }
      var me = state.players[pIdx];
      for (j = 0; j < me.pieces.length; j++) {
        p = me.pieces[j];
        if (p.status === 'board' && nodeOf(p) === base.dest && base.pieceIds.indexOf(p.id) < 0) base.mergedOwn++;
      }
    }
    return base;
  }

  function buildOptions(pIdx, res) {
    var pl = state.players[pIdx];
    var groups = boardGroups(pl);
    var waiting = waitingCount(pl);
    var opts = [], i, g, r;
    if (res.steps > 0) {
      if (waiting > 0) {
        r = resolveDest(forwardDest({ path: 'O', idx: 0 }, res.steps));
        opts.push(makeOption(res, pIdx, { kind: 'start', pieceIds: [], fromNode: null, count: 1, dest: r.dest, state: r.state, isBack: false }));
      }
      for (i = 0; i < groups.length; i++) {
        g = groups[i];
        r = resolveDest(forwardDest({ path: g.head.path, idx: g.head.idx }, res.steps));
        opts.push(makeOption(res, pIdx, { kind: 'stack', pieceIds: g.pieces.map(function (p) { return p.id; }), fromNode: g.node, count: g.pieces.length, dest: r.dest, state: r.state, isBack: false }));
      }
    } else {
      if (groups.length === 0) {
        if (waiting > 0) {
          r = resolveDest(forwardDest({ path: 'O', idx: 0 }, 1));
          opts.push(makeOption(res, pIdx, { kind: 'start', pieceIds: [], fromNode: null, count: 1, dest: r.dest, state: r.state, isBack: true }));
        }
      } else {
        for (i = 0; i < groups.length; i++) {
          g = groups[i];
          r = resolveDest(backwardDest({ path: g.head.path, idx: g.head.idx, entry: g.head.entry }));
          opts.push(makeOption(res, pIdx, { kind: 'stack', pieceIds: g.pieces.map(function (p) { return p.id; }), fromNode: g.node, count: g.pieces.length, dest: r.dest, state: r.state, isBack: true }));
        }
      }
    }
    return opts;
  }

  function selectedResult() {
    if (!state) return null;
    if (state.selectedResultId) {
      for (var i = 0; i < state.pending.length; i++) if (state.pending[i].id === state.selectedResultId) return state.pending[i];
    }
    return state.pending[0] || null;
  }

  function isHumanSelect() {
    return !!(state && state.phase === 'select' && state.winner === null && !state.players[state.current].isAI);
  }

  function currentHighlightOptions() {
    if (!isHumanSelect()) return [];
    var res = selectedResult();
    if (!res) return [];
    return buildOptions(state.current, res);
  }

  /* ── 이동 실행 ──────────────────────────── */
  function applyOption(opt) {
    if (!state || state.winner !== null) return;
    if (state.phase === 'rolling' || state.phase === 'over') return;
    var rIdx = -1, i;
    for (i = 0; i < state.pending.length; i++) if (state.pending[i].id === opt.resultId) rIdx = i;
    if (rIdx < 0) return;
    var pl = state.players[state.current];
    if (!pl || pl.idx !== opt.owner) return;
    var res = state.pending.splice(rIdx, 1)[0];

    var moving = [];
    if (opt.kind === 'start') {
      for (i = 0; i < pl.pieces.length; i++) if (pl.pieces[i].status === 'wait') { moving.push(pl.pieces[i]); break; }
    } else {
      for (i = 0; i < pl.pieces.length; i++) if (opt.pieceIds.indexOf(pl.pieces[i].id) >= 0) moving.push(pl.pieces[i]);
    }
    if (!moving.length) { state.pending.splice(rIdx, 0, res); return; }

    var captured = [], finishedNow = 0;
    if (opt.dest === 'FINISH') {
      for (i = 0; i < moving.length; i++) { moving[i].status = 'done'; moving[i].path = 'O'; moving[i].idx = 0; moving[i].entry = null; finishedNow++; }
    } else if (opt.dest === 'WAIT') {
      for (i = 0; i < moving.length; i++) { moving[i].status = 'wait'; moving[i].path = 'O'; moving[i].idx = 0; moving[i].entry = null; }
    } else {
      var k, j, op, p;
      for (k = 0; k < state.players.length; k++) {
        op = state.players[k];
        if (op.idx === pl.idx) continue;
        for (j = 0; j < op.pieces.length; j++) {
          p = op.pieces[j];
          if (p.status === 'board' && nodeOf(p) === opt.dest) {
            p.status = 'wait'; p.path = 'O'; p.idx = 0; p.entry = null;
            captured.push(p);
          }
        }
      }
      for (i = 0; i < moving.length; i++) {
        moving[i].status = 'board';
        moving[i].path = opt.state.path; moving[i].idx = opt.state.idx; moving[i].entry = opt.state.entry;
      }
      // 업기: 도착 칸의 내 말도 같은 상태로 맞춘다
      for (j = 0; j < pl.pieces.length; j++) {
        p = pl.pieces[j];
        if (p.status === 'board' && moving.indexOf(p) < 0 && nodeOf(p) === opt.dest) {
          p.path = opt.state.path; p.idx = opt.state.idx; p.entry = opt.state.entry;
        }
      }
    }

    // 기록·효과음·로그
    var out = OUTCOMES[res.key];
    if (captured.length) {
      pl.captures += captured.length;
      record.captures += captured.length;
      saveRecord();
      state.credits += 1;
      sfx.capture();
    } else if (finishedNow) {
      sfx.finish();
    }

    var msg = [];
    if (opt.dest === 'FINISH') msg.push(out.label + '로 완주!');
    else if (opt.dest === 'WAIT') msg.push('백도 — 출발 전으로 돌아감');
    else {
      msg.push(out.label + (opt.kind === 'start' ? '로 새 말 출발 → ' : '로 ') + destName(opt.dest));
      if (opt.mergedOwn > 0) msg.push('같은 편 말과 업음');
      if (captured.length) msg.push('상대 말 ' + captured.length + '개를 잡음! 한 번 더');
      else if (opt.dest === 5 || opt.dest === 10) msg.push('모서리 — 다음 이동은 지름길');
      else if (opt.dest === 28) msg.push('방 — 다음 이동은 도착 쪽으로');
    }
    addLog(pl.idx, msg.join(' · '));
    state.lastMoved = { owner: pl.idx, pieceIds: moving.map(function (p) { return p.id; }), dest: opt.dest };

    if (doneCount(pl) === pl.pieces.length) { finishGame(pl); return; }

    announce(pl.name + ' ' + msg[0] + (captured.length ? ', ' + captured.length + '개 잡고 한 번 더' : ''));

    if (state.pending.length > 0) {
      state.selectedResultId = state.pending[0].id;
      if (pl.isAI) { state.phase = 'ai'; renderAll(); scheduleAI(); }
      else { state.phase = 'select'; renderAll(); }
    } else if (state.credits > 0) {
      if (pl.isAI) { state.phase = 'ai'; renderAll(); scheduleAI(); }
      else { state.phase = 'idle'; renderAll(); }
    } else {
      endTurn();
    }
  }

  function destName(node) {
    if (node === 5) return '5번 모서리(모)';
    if (node === 10) return '10번 모서리(뒷모)';
    if (node === 15) return '15번 모서리(찌모)';
    if (node === 28) return '중앙 방';
    if (node <= 19) return node + '번 칸';
    if (node === 20 || node === 21) return '5번 지름길';
    if (node === 22 || node === 23) return '15번 쪽 지름길';
    if (node === 24 || node === 25) return '10번 지름길';
    return '도착 쪽 지름길';
  }

  function finishGame(pl) {
    state.winner = pl.idx;
    state.phase = 'over';
    state.pending = [];
    state.credits = 0;
    state.selectedResultId = null;
    record.games += 1;
    if (state.settings.mode === 'ai') {
      if (pl.idx === 0) {
        record.wins += 1; record.streak += 1;
        if (record.streak > record.bestStreak) record.bestStreak = record.streak;
      } else {
        record.losses += 1; record.streak = 0;
      }
    }
    saveRecord();
    addLog(pl.idx, pl.name + ' 우승! 모든 말 ' + pl.pieces.length + '개 완주');
    sfx.win();
    renderAll();
    announce(pl.name + ' 우승!');
    clearTimeout(winTimer);
    winTimer = setTimeout(function () {
      if (state && state.winner !== null) openWinModal();
    }, ui.fast ? 30 : 520);
  }

  /* ── AI ─────────────────────────────────── */
  function isAiTurn() {
    return !!(state && state.winner === null && state.players[state.current].isAI);
  }
  function scheduleAI(delay) {
    clearTimeout(aiTimer);
    if (!isAiTurn()) return;
    state.phase = 'ai';
    renderAll();
    aiTimer = setTimeout(aiStep, delay == null ? (ui.fast ? 25 : 480) : delay);
  }
  function aiStep() {
    aiTimer = null;
    if (!isAiTurn()) return;
    if (state.phase === 'rolling') return;
    if (state.credits > 0) { doThrow(); return; }
    if (state.pending.length === 0) { doThrow(); return; }
    var pl = state.players[state.current];
    var choice = chooseAiMove(pl);
    if (!choice) {
      // 이동할 수 있는 결과가 없으면 결과를 버리고 다음으로
      state.pending.shift();
      if (state.pending.length === 0 && state.credits === 0) endTurn(); else scheduleAI();
      return;
    }
    state.selectedResultId = choice.resultId;
    applyOption(choice);
  }

  function progressOfState(st) {
    if (!st || !PATHS[st.path]) return 0;
    var rem = PATHS[st.path].length - st.idx;
    return Math.max(0, 20 - rem);
  }
  function progressOfPiece(p) {
    if (!p || p.status !== 'board') return 0;
    return Math.max(0, 20 - (PATHS[p.path].length - p.idx));
  }

  function captureRisk(destNode, pIdx) {
    var backdo = !!state.settings.backdo;
    var stepsList = backdo
      ? [[1, 0.1875], [2, 0.375], [3, 0.25], [4, 0.0625], [5, 0.0625], [-1, 0.0625]]
      : [[1, 0.25], [2, 0.375], [3, 0.25], [4, 0.0625], [5, 0.0625]];
    var prob = 0, i, j, k, op, g, h, st, d;
    for (i = 0; i < state.players.length; i++) {
      op = state.players[i];
      if (op.idx === pIdx) continue;
      var groups = boardGroups(op);
      for (j = 0; j < groups.length; j++) {
        g = groups[j]; h = g.head;
        for (k = 0; k < stepsList.length; k++) {
          st = stepsList[k][0];
          d = st > 0 ? forwardDest({ path: h.path, idx: h.idx }, st) : backwardDest({ path: h.path, idx: h.idx, entry: h.entry });
          if (d.node === destNode) prob += stepsList[k][1];
        }
      }
      if (waitingCount(op) > 0 && destNode >= 1 && destNode <= 5) {
        // 대기 말을 새로 내어 도·개·걸·윷·모로 도착 칸에 바로 설 수 있음
        for (k = 0; k < stepsList.length; k++) {
          st = stepsList[k][0];
          if (st > 0 && st === destNode) prob += stepsList[k][1];
        }
      }
    }
    return Math.min(0.85, prob);
  }

  function scoreOption(opt, pIdx) {
    var n = opt.count || 1;
    var s = 0, i;
    if (opt.dest === 'FINISH') s += 80 * n + (opt.kind === 'start' ? 0 : 22);
    if (opt.dest === 'WAIT') s -= 12 * n;
    if (opt.captured.length) {
      s += 46 + opt.captured.length * 15;
      for (i = 0; i < opt.captured.length; i++) {
        var cp = findPieceById(opt.captured[i]);
        s += progressOfPiece(cp) * 0.8;
      }
    }
    if (opt.kind === 'start') {
      s += 12;
      if (opt.dest === 5 || opt.dest === 10) s += 20;
      if (opt.dest === 28) s += 8;
      if (opt.dest === 'WAIT') s -= 8;
    } else if (opt.dest !== 'FINISH' && opt.dest !== 'WAIT') {
      if (opt.dest === 5 || opt.dest === 10) s += 22;
      if (opt.dest === 28) s += 18;
      if (opt.dest === 15) s += 5;
      if (opt.mergedOwn > 0) s += 6;
      if (!opt.isBack) s += progressOfState(opt.state) * 1.1;
    }
    if (opt.dest !== 'FINISH' && opt.dest !== 'WAIT') {
      var risk = captureRisk(opt.dest, pIdx);
      var pr = opt.state ? progressOfState(opt.state) : 0;
      s -= risk * n * (14 + pr * 0.9);
    }
    if (opt.isBack && !opt.captured.length && opt.dest !== 'FINISH') s -= 6;
    return s;
  }

  function chooseAiMove(pl) {
    var level = state.settings.aiLevel;
    if (level === 'hard') return chooseHardMove(pl);
    var candidates = [], i, j, opts;
    for (i = 0; i < state.pending.length; i++) {
      opts = buildOptions(pl.idx, state.pending[i]);
      for (j = 0; j < opts.length; j++) {
        opts[j].score = scoreOption(opts[j], pl.idx);
        candidates.push(opts[j]);
      }
    }
    if (!candidates.length) return null;
    if (level === 'easy') {
      var good = candidates.filter(function (c) { return c.dest === 'FINISH' || c.captured.length > 0; });
      if (good.length && Math.random() < 0.55) return pickRandom(good);
      return pickRandom(candidates);
    }
    candidates.sort(function (a, b) { return b.score - a.score; });
    var best = candidates[0].score;
    var top = candidates.filter(function (c) { return c.score >= best - 0.001; });
    return pickRandom(top);
  }

  /* ── AI 어려움 (v3) — 수읽기 전략 AI ────────
     실제 윷놀이 고수처럼 수를 계산한다.
       ① 완주 최우선 (단, 업힌 말 잡기 + 보너스 던지기 연계가 더 이득이면 견줘 고른다)
       ② 상대 말 잡기 — 특히 업힌 2~4말 — 큰 가산점 + 윷/모/잡기 연속 턴 콤보
       ③ 5번 모·10번 뒷모 모서리와 28번 방 진입으로 줄어드는 남은 거리(지름길 절약 칸) 가산점
       ④ 상대 말 바로 뒤(1~5칸 앞)에 놓이는 위험 칸 회피 — 도·개·걸·윷·모(·백도) 확률로 계산,
          업힌 말은 위험 가중치 2배 이상
       ⑤ 유리하면 업기(상대가 바로 뒤에서 노리면 회피), 불리하면 새 말 분산 투입
       ⑥ 이번 차례에 남은 결과가 더 있으면, 이 수 뒤의 다음 수(1수 앞)까지 견줘 결과 순서를 정한다
  */
  var HARD = {
    STEP: 26,             // 칸당 진행 가치
    FINISH: 760,          // 완주 1말 가치
    CAPTURE: 300,         // 상대 1말 잡기 기본 가치
    CAPTURE_PROGRESS: 24, // 잡은 말이 진행해 둔 만큼 보태는 가치
    EXTRA_THROW: 170,     // 잡기로 얻는 보너스 던지기 1회 가치
    COMBO: 80,            // 윷·모 + 잡기, 또는 보너스가 남은 상태에서 또 잡기
    SAVED_STEP: 34,       // 지름길로 절약한 칸당 가치
    CORNER: 90,           // 5·10 모서리 진입
    ROOM: 95,             // 28 중앙 방 진입
    MERGE_AHEAD: 95,      // 유리할 때 업기
    MERGE_BEHIND: -45,    // 불리할 때 업기(분산이 낫다)
    MERGE_DANGER: 150,    // 상대가 바로 뒤에서 노리는 칸에서 업기 회피
    START_BEHIND: 120,    // 불리할 때 새 말 투입
    START_AHEAD: -25,     // 유리할 때 새 말 투입
    START_EMPTY: 70,      // 판 위에 내 말이 없을 때
    RISK_BASE: 150,       // 잡혔을 때 기본 손실
    STACK_RISK_MULT: 2,   // 업힌 말 위험 가중치 배수 (2배 이상)
    WAIT_BACK: 260,       // 백도로 출발 전까지 밀려날 때 추가 손실
    WIN: 100000           // 마지막 말 완주 = 즉시 승리
  };

  // 완주까지 남은 최단 칸 수 (지름길에서는 28번 방을 정확히 밟아 C 코스로 꺾는 것을 전제)
  function stepsToFinish(path, idx) {
    if (path === 'O') return Math.max(0, 20 - idx);
    if (path === 'A') {
      if (idx <= 2) return (3 - idx) + 3;        // 5·20·21 → 28(방) → 26·27 → 도착
      if (idx === 3) return 3;                   // 28(방) → 26·27 → 도착
      return Math.max(0, PATHS.A.length - idx);  // 22·23·15…19
    }
    if (path === 'B') {
      if (idx <= 3) return (3 - idx) + 3;        // 10·24·25·28 → 26·27 → 도착
      return Math.max(0, PATHS.B.length - idx);  // 26·27
    }
    if (path === 'C') return Math.max(0, 3 - idx); // 28 → 26 → 27 → 도착
    return 0;
  }

  function remainingOfPiece(p) {
    if (!p) return 20;
    if (p.status === 'done') return 0;
    if (p.status === 'wait') return 22;
    return stepsToFinish(p.path, p.idx);
  }

  function remainingOfState(st) {
    if (!st) return 0;
    return stepsToFinish(st.path, st.idx);
  }

  function sideRemaining(pl) {
    var sum = 0, i;
    for (i = 0; i < pl.pieces.length; i++) sum += remainingOfPiece(pl.pieces[i]);
    return sum;
  }

  function optRemainingBefore(opt) {
    if (opt.kind === 'start') return 20;
    var h = findPieceById(opt.pieceIds[0]);
    return h ? stepsToFinish(h.path, h.idx) : 20;
  }

  function stepDist() {
    return state.settings.backdo
      ? [[1, 0.1875], [2, 0.375], [3, 0.25], [4, 0.0625], [5, 0.0625], [-1, 0.0625]]
      : [[1, 0.25], [2, 0.375], [3, 0.25], [4, 0.0625], [5, 0.0625]];
  }

  // 상대가 다음 던지기 한 번으로 destNode 에 정확히 멈춰 잡을 확률 (상대 말 전부·대기 말 출발 포함)
  function threatProbOnNode(destNode, pIdx) {
    var list = stepDist();
    var prob = 0, i, j, k, op, groups, g, h, d, st;
    for (i = 0; i < state.players.length; i++) {
      op = state.players[i];
      if (op.idx === pIdx) continue;
      groups = boardGroups(op);
      for (j = 0; j < groups.length; j++) {
        g = groups[j]; h = g.head;
        for (k = 0; k < list.length; k++) {
          st = list[k][0];
          d = st > 0
            ? forwardDest({ path: h.path, idx: h.idx }, st)
            : backwardDest({ path: h.path, idx: h.idx, entry: h.entry });
          if (d.node === destNode) prob += list[k][1];
        }
      }
      if (waitingCount(op) > 0 && destNode >= 1 && destNode <= 5) {
        for (k = 0; k < list.length; k++) {
          st = list[k][0];
          if (st > 0 && st === destNode) prob += list[k][1];
        }
      }
    }
    return Math.min(0.9, prob);
  }

  function hardBaseScore(opt, pIdx) {
    var me = state.players[pIdx];
    var n = opt.count || 1;
    var out = OUTCOMES[opt.resultKey] || OUTCOMES.do;
    var steps = out.steps;
    var s = 0, i;
    var remBefore = optRemainingBefore(opt);
    var remAfter = opt.dest === 'FINISH' ? 0 : (opt.dest === 'WAIT' ? 20 : remainingOfState(opt.state));
    var gain = remBefore - remAfter;
    s += HARD.STEP * gain;

    // ① 완주 최우선 — 마지막 말이면 즉시 승리
    if (opt.dest === 'FINISH') {
      s += HARD.FINISH * n;
      if (doneCount(me) + n >= me.pieces.length) s += HARD.WIN;
      if (out.extra) s += 40;
    }
    if (opt.dest === 'WAIT') s -= HARD.WAIT_BACK;

    // ② 잡기 — 업힌 2~4말을 통째로 잡을수록 크고, 보너스 던지기·연속 턴을 콤보로 계산
    if (opt.captured.length) {
      for (i = 0; i < opt.captured.length; i++) {
        var cp = findPieceById(opt.captured[i]);
        var cpProg = cp ? Math.max(0, 20 - remainingOfPiece(cp)) : 0;
        s += HARD.CAPTURE + HARD.CAPTURE_PROGRESS * cpProg;
      }
      s += HARD.EXTRA_THROW;
      if (out.extra || state.credits > 0) s += HARD.COMBO;
      if (opt.captured.length >= 2) s += 60 * (opt.captured.length - 1);
    }

    // ③ 지름길 절약 칸 — 남은 거리가 실제로 뛰어 줄어든 만큼, 모서리·방 진입은 따로 더한다
    var saved = gain - steps;
    if (!opt.isBack && saved > 0) s += HARD.SAVED_STEP * saved;
    if (opt.dest !== 'FINISH' && opt.dest !== 'WAIT' && opt.state) {
      if ((opt.dest === 5 && opt.state.path === 'A' && opt.state.idx === 0) ||
          (opt.dest === 10 && opt.state.path === 'B' && opt.state.idx === 0)) s += HARD.CORNER;
      if (opt.dest === 28 && opt.state.path === 'C' && opt.state.idx === 0) s += HARD.ROOM;
    }

    // ④ 위험 칸 회피 — 업힌 말은 위험 가중치를 2배 이상으로
    var riskProb = 0;
    if (opt.dest !== 'FINISH' && opt.dest !== 'WAIT') {
      riskProb = threatProbOnNode(opt.dest, pIdx);
      var progAfter = Math.max(0, 20 - remAfter);
      var riskWeight = n === 1 ? 1 : n * HARD.STACK_RISK_MULT;
      s -= riskProb * (HARD.RISK_BASE + HARD.STEP * progAfter) * riskWeight;
    }

    // ⑤ 유리하면 업기, 불리하면 새 말 분산
    var myRem = sideRemaining(me);
    var oppMin = Infinity;
    for (i = 0; i < state.players.length; i++) {
      if (i === pIdx) continue;
      oppMin = Math.min(oppMin, sideRemaining(state.players[i]));
    }
    var ahead = myRem + 1 < oppMin;
    var behind = oppMin + 1 < myRem;
    if (opt.mergedOwn > 0) {
      s += ahead ? HARD.MERGE_AHEAD * Math.min(3, opt.mergedOwn) : HARD.MERGE_BEHIND * opt.mergedOwn;
      if (riskProb >= 0.12) s -= HARD.MERGE_DANGER * (n + opt.mergedOwn - 1);
    }
    if (opt.kind === 'start') {
      s += behind ? HARD.START_BEHIND : HARD.START_AHEAD;
      if (boardCount(me) === 0) s += HARD.START_EMPTY;
    }
    if (opt.isBack && (opt.dest === 4 || opt.dest === 9)) s -= 40; // 지름길 입구에서 뒤로
    return s;
  }

  function cloneSimState() {
    return {
      settings: state.settings,
      players: state.players.map(function (pl) {
        return {
          idx: pl.idx,
          pieces: pl.pieces.map(function (p) {
            return { id: p.id, owner: p.owner, status: p.status, path: p.path, idx: p.idx, entry: p.entry };
          })
        };
      }),
      pending: state.pending.map(function (r) { return { id: r.id, key: r.key, steps: r.steps, extra: r.extra }; }),
      credits: state.credits, current: state.current, phase: state.phase, winner: state.winner
    };
  }

  function simMove(sim, opt, pIdx) {
    var pl = sim.players[pIdx];
    var moving = [], i, j;
    if (opt.kind === 'start') {
      for (i = 0; i < pl.pieces.length; i++) if (pl.pieces[i].status === 'wait') { moving.push(pl.pieces[i]); break; }
    } else {
      for (i = 0; i < pl.pieces.length; i++) if (opt.pieceIds.indexOf(pl.pieces[i].id) >= 0) moving.push(pl.pieces[i]);
    }
    if (!moving.length) return false;
    if (opt.dest === 'FINISH') {
      for (i = 0; i < moving.length; i++) { moving[i].status = 'done'; moving[i].path = 'O'; moving[i].idx = 0; moving[i].entry = null; }
    } else if (opt.dest === 'WAIT') {
      for (i = 0; i < moving.length; i++) { moving[i].status = 'wait'; moving[i].path = 'O'; moving[i].idx = 0; moving[i].entry = null; }
    } else {
      for (i = 0; i < sim.players.length; i++) {
        if (i === pIdx) continue;
        for (j = 0; j < sim.players[i].pieces.length; j++) {
          var op = sim.players[i].pieces[j];
          if (op.status === 'board' && nodeOf(op) === opt.dest) { op.status = 'wait'; op.path = 'O'; op.idx = 0; op.entry = null; }
        }
      }
      for (i = 0; i < moving.length; i++) {
        moving[i].status = 'board'; moving[i].path = opt.state.path; moving[i].idx = opt.state.idx; moving[i].entry = opt.state.entry;
      }
      for (j = 0; j < pl.pieces.length; j++) {
        var q = pl.pieces[j];
        if (q.status === 'board' && moving.indexOf(q) < 0 && nodeOf(q) === opt.dest) {
          q.path = opt.state.path; q.idx = opt.state.idx; q.entry = opt.state.entry;
        }
      }
    }
    return true;
  }

  // ⑥ 이번 차례에 남은 결과가 더 있으면 이 수 뒤의 다음 수(1수 앞)까지 견준다
  function hardLookahead(opt, pIdx) {
    if (state.pending.length < 2) return 0;
    var sim = cloneSimState();
    if (!simMove(sim, opt, pIdx)) return 0;
    var rest = [], i;
    for (i = 0; i < sim.pending.length; i++) if (sim.pending[i].id !== opt.resultId) rest.push(sim.pending[i]);
    if (!rest.length) return 0;
    var real = state, best = 0;
    state = sim;
    try {
      for (i = 0; i < rest.length; i++) {
        var nextOpts = buildOptions(pIdx, rest[i]);
        for (var j = 0; j < nextOpts.length; j++) {
          var sc = hardBaseScore(nextOpts[j], pIdx);
          if (sc > best) best = sc;
        }
      }
    } finally {
      state = real;
    }
    return best;
  }

  function hardScore(opt, pIdx) {
    return hardBaseScore(opt, pIdx) + 0.55 * hardLookahead(opt, pIdx);
  }

  function chooseHardMove(pl) {
    var candidates = [], i, j, opts;
    for (i = 0; i < state.pending.length; i++) {
      opts = buildOptions(pl.idx, state.pending[i]);
      for (j = 0; j < opts.length; j++) {
        opts[j].score = hardScore(opts[j], pl.idx);
        candidates.push(opts[j]);
      }
    }
    if (!candidates.length) return null;
    candidates.sort(function (a, b) { return b.score - a.score; });
    var best = candidates[0].score;
    var top = candidates.filter(function (c) { return c.score >= best - 0.001; });
    return pickRandom(top);
  }

  /* ── 윷판 그리기 ─────────────────────────── */
  function svgEl(tag, attrs) {
    var e = document.createElementNS(SVGNS, tag);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) e.setAttribute(k, attrs[k]);
    return e;
  }

  function initBoard() {
    board.textContent = '';
    board.appendChild(svgEl('rect', { x: 10, y: 10, width: 580, height: 580, rx: 24, class: 'board-bg' }));
    // 한지 결 느낌의 옅은 선
    ['M36 168 C 110 138 182 186 252 156', 'M344 486 C 418 452 482 504 562 474', 'M330 94 C 372 124 430 104 478 134'].forEach(function (d) {
      board.appendChild(svgEl('path', { d: d, class: 'board-grain' }));
    });
    board.appendChild(svgEl('path', { d: 'M60 540 L540 540 L540 60 L60 60 Z', class: 'board-line' }));
    board.appendChild(svgEl('path', { d: 'M60 60 L540 540 M540 60 L60 540', class: 'board-line board-line--diag' }));

    var i, pos, r, cls, c, ring;
    for (i = 0; i <= 28; i++) {
      pos = NODE_POS[i];
      r = KEY_NODES[i] ? (i === 28 ? 16 : 15) : (i >= 20 ? 9 : 8.5);
      cls = 'board-node' + (KEY_NODES[i] ? ' board-node--key' : '') + (i === 0 ? ' board-node--start' : '');
      c = svgEl('circle', { cx: pos.x, cy: pos.y, r: r, class: cls, 'data-node': i });
      board.appendChild(c);
      if (KEY_NODES[i]) {
        ring = svgEl('circle', { cx: pos.x, cy: pos.y, r: i === 28 ? 8 : 7, class: 'board-node-ring' });
        board.appendChild(ring);
      }
    }

    var labels = [
      { t: '출발·도착', x: 24, y: 587, anchor: 'start', size: 16 },
      { t: '모 · 지름길', x: 576, y: 587, anchor: 'end', size: 15 },
      { t: '뒷모 · 지름길', x: 576, y: 37, anchor: 'end', size: 15 },
      { t: '찌모', x: 36, y: 37, anchor: 'start', size: 15 },
      { t: '방', x: 300, y: 348, anchor: 'middle', size: 18 }
    ];
    labels.forEach(function (L) {
      var tx = svgEl('text', { x: L.x, y: L.y, 'text-anchor': L.anchor, class: 'board-label', 'font-size': L.size });
      tx.textContent = L.t;
      board.appendChild(tx);
    });

    layerDest = svgEl('g', { id: 'layer-dest' });
    layerPieces = svgEl('g', { id: 'layer-pieces' });
    board.appendChild(layerDest);
    board.appendChild(layerPieces);
  }

  var TOKEN_R = 15;
  var CLUSTER_OFFSETS = {
    1: [[0, 0]],
    2: [[-11, 0], [11, 0]],
    3: [[-12, -7], [12, -7], [0, 10]],
    4: [[-11, -9], [11, -9], [-11, 9], [11, 9]]
  };

  function ringRadiusFor(node) {
    if (node === 28) return 26;
    if (KEY_NODES[node]) return 25;
    return 19;
  }

  function pillFor(x, y, text, cls) {
    var g = svgEl('g', { class: cls || 'dest-pill' });
    var w = Math.max(46, text.length * 14 + 20);
    g.appendChild(svgEl('rect', { x: x - w / 2, y: y - 22, width: w, height: 24, rx: 8, class: 'dest-pill-bg' }));
    var tx = svgEl('text', { x: x, y: y - 5.5, class: 'dest-pill-text' });
    tx.textContent = text;
    g.appendChild(tx);
    return g;
  }

  function renderBoardHighlights(opts) {
    layerDest.textContent = '';
    opts = opts || [];
    if (!opts.length) return;
    var res = selectedResult();
    var resultLabel = res ? OUTCOMES[res.key].label : '';
    var hasDock = false, dockOpt = -1, di;
    for (di = 0; di < opts.length; di++) if (opts[di].kind === 'start') { hasDock = true; dockOpt = di; break; }
    var seen = {};
    opts.forEach(function (opt, oi) {
      var key = String(opt.dest);
      if (seen[key] !== undefined) return;
      seen[key] = oi;
      var moveText = optionMoveText(opt);
      if (opt.dest === 'FINISH' || opt.dest === 'WAIT') {
        var p0 = NODE_POS[0];
        var isFinish = opt.dest === 'FINISH';
        var mg = svgEl('g', {
          class: 'dest-marker dest-marker--end', 'data-dest': opt.dest, 'data-opt': oi,
          tabindex: 0, role: 'button', 'aria-label': moveText
        });
        mg.appendChild(svgEl('circle', { cx: p0.x, cy: p0.y, r: 38, class: 'dest-hit' }));
        mg.appendChild(svgEl('circle', { cx: p0.x, cy: p0.y, r: 36, class: 'dest-ring dest-ring--finish' }));
        mg.appendChild(pillFor(hasDock && isFinish ? 152 : 112, p0.y - 34, isFinish ? '완주!' : '출발 전으로'));
        layerDest.appendChild(mg);
        return;
      }
      var pos = NODE_POS[opt.dest];
      var rr = ringRadiusFor(opt.dest);
      var g = svgEl('g', {
        class: 'dest-marker', 'data-dest': opt.dest, 'data-opt': oi,
        tabindex: 0, role: 'button', 'aria-label': (resultLabel ? resultLabel + ' — ' : '') + moveText
      });
      g.appendChild(svgEl('circle', { cx: pos.x, cy: pos.y, r: Math.max(rr + 13, 32), class: 'dest-hit' }));
      g.appendChild(svgEl('circle', { cx: pos.x, cy: pos.y, r: rr, class: 'dest-ring' }));
      var pillY = pos.y - rr - 30;
      var pillX = pos.x;
      if (pillY - 22 < 26) pillY = pos.y + rr + 32;   // 윷판 위쪽 가장자리면 아래로
      if (opt.dest === 15) pillY = pos.y + rr + 32;      // 찌모는 아래로
      if (opt.dest === 5) pillX = pos.x - 8;
      g.appendChild(pillFor(pillX, pillY, resultLabel));
      layerDest.appendChild(g);
    });
    // 새 말 출발(대기 말) 안내 + 누를 수 있는 출발 자리 — 점선 원·말풍선 어디를 눌러도 출발
    if (hasDock) {
      var s0 = NODE_POS[0];
      var dg = svgEl('g', { class: 'dock-click', 'data-opt': dockOpt, tabindex: 0, role: 'button', 'aria-label': optionMoveText(opts[dockOpt]) });
      dg.appendChild(svgEl('circle', { cx: s0.x, cy: s0.y, r: 40, class: 'dock-ring' }));
      dg.appendChild(svgEl('circle', { cx: s0.x, cy: s0.y, r: 38, class: 'dest-hit' }));
      var lg = svgEl('g', { class: 'dock-label' });
      lg.appendChild(svgEl('rect', { x: 18, y: 468, width: 104, height: 26, rx: 9, class: 'dock-label-bg' }));
      var t = svgEl('text', { x: 70, y: 486.5, class: 'dock-label-text', 'text-anchor': 'middle' });
      t.textContent = '새 말 출발';
      lg.appendChild(t);
      dg.appendChild(lg);
      layerDest.appendChild(dg);
      layerDest.appendChild(svgEl('circle', { cx: s0.x, cy: s0.y, r: 42, class: 'start-hit', tabindex: 0, role: 'button', 'aria-label': '대기 중인 새 말 출발시키기', 'data-opt': dockOpt }));
    }
  }

  function renderPieces(opts) {
    layerPieces.textContent = '';
    if (!state) return;
    opts = opts || [];
    var movableOpt = {};
    opts.forEach(function (o, oi) { if (o.kind === 'stack' && o.owner === state.current) movableOpt[o.fromNode] = oi; });

    var byNode = {}; // node -> { owner -> [pieces] }
    var i, j, pl, p, n;
    for (i = 0; i < state.players.length; i++) {
      pl = state.players[i];
      for (j = 0; j < pl.pieces.length; j++) {
        p = pl.pieces[j];
        if (p.status !== 'board') continue;
        n = nodeOf(p);
        if (!byNode[n]) byNode[n] = {};
        if (!byNode[n][pl.idx]) byNode[n][pl.idx] = [];
        byNode[n][pl.idx].push(p);
      }
    }
    Object.keys(byNode).forEach(function (nodeKey) {
      var node = +nodeKey;
      var pos = NODE_POS[node];
      Object.keys(byNode[nodeKey]).forEach(function (ownerKey) {
        var owner = +ownerKey;
        var pieces = byNode[nodeKey][ownerKey];
        var pl = state.players[owner];
        var n2 = pieces.length;
        var offs = (CLUSTER_OFFSETS[n2] || CLUSTER_OFFSETS[4]).slice(0, n2);
        var optIdx = movableOpt[node];
        var movable = optIdx !== undefined && owner === state.current && state.phase === 'select';
        var g = svgEl('g', {
          class: 'piece-cluster' + (movable ? ' movable' : '') + (state.lastMoved && state.lastMoved.pieceIds.indexOf(pieces[0].id) >= 0 ? ' pop' : ''),
          'data-node': node, 'data-owner': owner, 'data-count': n2,
          'data-piece-ids': pieces.map(function (x) { return x.id; }).join(',')
        });
        if (movable) {
          g.setAttribute('data-opt', optIdx);
          g.setAttribute('tabindex', '0');
          g.setAttribute('role', 'button');
          g.setAttribute('aria-label', pl.name + ' 말 ' + n2 + '개 (' + destShort(node) + '), ' + optionMoveText(opts[optIdx]));
        } else {
          g.setAttribute('aria-hidden', 'true');
        }
        for (var k = 0; k < n2; k++) {
          var ox = offs[k][0], oy = offs[k][1];
          var cx = pos.x + ox, cy = pos.y + oy;
          g.appendChild(svgEl('circle', { cx: cx, cy: cy, r: 31, fill: 'transparent' }));
          g.appendChild(svgEl('circle', { cx: cx, cy: cy, r: TOKEN_R + 4, class: 'token-ring' }));
          g.appendChild(svgEl('circle', { cx: cx, cy: cy, r: TOKEN_R, class: 'token', fill: pl.color }));
          var num = svgEl('text', { x: cx, y: cy + 0.5, class: 'token-num' });
          num.textContent = String(owner + 1);
          g.appendChild(num);
        }
        if (n2 > 1) {
          var bx = pos.x + 22, by = pos.y - 24;
          g.appendChild(svgEl('circle', { cx: bx, cy: by, r: 11, class: 'token-count-bg' }));
          var ct = svgEl('text', { x: bx, y: by + 0.5, class: 'token-count-text' });
          ct.textContent = '×' + n2;
          g.appendChild(ct);
        }
        layerPieces.appendChild(g);
      });
    });
  }

  /* ── 화면 갱신 ──────────────────────────── */
  function renderAll() {
    var opts = currentHighlightOptions();
    ui.lastOpts = opts;
    renderTurnBadge();
    renderBoardHighlights(opts);
    renderPieces(opts);
    renderSticks();
    renderRollLine();
    renderActionBar(opts);
    renderThrowButton();
    renderChips();
    renderPlayers();
    renderRecord();
    renderLog();
  }

  function renderTurnBadge() {
    if (!state) {
      turnBadgeText.textContent = '게임을 준비해 주세요';
      turnBadge.style.removeProperty('--turn-color');
      turnBadge.style.removeProperty('--turn-tint');
      bonusBadge.hidden = true;
      return;
    }
    var pl = state.players[state.current];
    if (state.winner !== null) {
      turnBadgeText.textContent = state.players[state.winner].name + ' 우승!';
      turnBadge.style.setProperty('--turn-color', state.players[state.winner].color);
      turnBadge.style.setProperty('--turn-tint', state.players[state.winner].tint);
      turnBadge.dataset.aiLevel = '';
    } else {
      turnBadgeText.textContent = pl.name + (pl.tag ? ' · ' + pl.tag : '') + ' 차례';
      turnBadge.style.setProperty('--turn-color', pl.color);
      turnBadge.style.setProperty('--turn-tint', pl.tint);
      turnBadge.dataset.aiLevel = pl.isAI ? state.settings.aiLevel : '';
    }
    if (state.bonusStreak > 0 && state.winner === null) {
      bonusBadge.hidden = false;
      bonusBadge.innerHTML = '연속 보너스 <b>×' + state.bonusStreak + '</b>';
    } else {
      bonusBadge.hidden = true;
    }
  }

  function renderSticks() {
    if (state && state.phase === 'rolling') return;
    var els = document.querySelectorAll('#yut-sticks .ystick');
    var i;
    if (state && state.lastRoll) {
      for (i = 0; i < els.length; i++) els[i].dataset.face = state.lastRoll.sticks[i] ? 'flat' : 'round';
    } else if (!state) {
      for (i = 0; i < els.length; i++) els[i].dataset.face = 'flat';
    }
  }

  function renderRollLine() {
    if (!state) {
      rollName.textContent = '아직 던지지 않았어요';
      rollDetail.textContent = '';
      return;
    }
    if (state.phase === 'rolling') {
      rollName.textContent = '던지는 중…';
      rollDetail.textContent = '';
      return;
    }
    if (state.lastRoll && state.lastRoll.key) {
      var out = OUTCOMES[state.lastRoll.key];
      rollName.textContent = out.label + '!';
      rollDetail.textContent = out.detail;
    } else {
      rollName.textContent = '아직 던지지 않았어요';
      rollDetail.textContent = '';
    }
  }

  function renderThrowButton() {
    if (!state) {
      btnThrow.disabled = true;
      btnThrow.textContent = '윷 던지기';
      throwHint.textContent = '윷을 던져 결과만큼 말을 옮기세요.';
      return;
    }
    var pl = state.players[state.current];
    if (state.winner !== null) {
      btnThrow.disabled = false;
      btnThrow.textContent = '한 판 더 두기';
      throwHint.textContent = '한 판이 끝났습니다. 한 판 더 두거나 설정을 바꾸세요.';
      return;
    }
    var ok = canThrow();
    btnThrow.disabled = !ok;
    if (state.phase === 'rolling') btnThrow.textContent = '던지는 중…';
    else if (state.credits > 0 && ok) btnThrow.textContent = '한 번 더 던지기';
    else btnThrow.textContent = '윷 던지기';

    var hint;
    if (state.phase === 'rolling') hint = '윷가락이 떨어지기를 기다리는 중…';
    else if (pl.isAI) hint = state.credits > 0 ? 'AI가 보너스 던지기를 이어갑니다…' : 'AI가 생각하는 중…';
    else if (state.pending.length > 0 && state.credits > 0) hint = '아래 버튼으로 이동하거나, 한 번 더 던질 수 있습니다.';
    else if (state.pending.length > 0) hint = '아래 큰 버튼을 누르거나 윷판의 말·도착 칸을 누르세요.';
    else if (state.credits > 0) hint = '보너스! 윷·모 또는 잡기로 한 번 더 던지세요.';
    else hint = '윷을 던져 결과만큼 말을 옮기세요.';
    throwHint.textContent = hint;
  }

  function renderChips() {
    chipsEl.textContent = '';
    if (!state || state.pending.length === 0) {
      chipsEl.hidden = true;
      resultsEmpty.hidden = false;
      resultsHint.textContent = state && state.credits > 0 ? '한 번 더 던질 수 있습니다' : '윷을 던지면 결과가 여기에 쌓입니다';
      return;
    }
    chipsEl.hidden = false;
    resultsEmpty.hidden = true;
    resultsHint.textContent = state.credits > 0 ? '결과를 쓰거나 한 번 더 던지세요' : '결과를 고르고 아래 버튼으로 이동';
    var selected = selectedResult();
    state.pending.forEach(function (res) {
      var out = OUTCOMES[res.key];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip-result';
      b.dataset.resultId = res.id;
      b.dataset.resultKey = res.key;
      b.setAttribute('aria-pressed', selected && selected.id === res.id ? 'true' : 'false');
      var lab = document.createElement('span');
      lab.textContent = out.label;
      b.appendChild(lab);
      var st = document.createElement('span');
      st.className = 'chip-steps';
      st.textContent = res.steps > 0 ? (res.steps + '칸') : '1칸 뒤로';
      b.appendChild(st);
      if (res.extra) {
        var ex = document.createElement('span');
        ex.className = 'chip-extra';
        ex.textContent = '한 번 더';
        b.appendChild(ex);
      }
      b.setAttribute('aria-label', out.label + ' ' + st.textContent + (res.extra ? ', 한 번 더' : '') + ' 결과 선택');
      chipsEl.appendChild(b);
    });
  }

  /* ── 큰 이동 버튼 바 (v2) ─────────────────── */
  function destShort(node) {
    if (node === 5) return '5번 모서리';
    if (node === 10) return '10번 모서리';
    if (node === 15) return '15번 모서리';
    if (node === 28) return '중앙 방';
    if (node <= 19) return node + '번 칸';
    if (node === 20 || node === 21) return '5번 지름길';
    if (node === 22 || node === 23) return '15번 쪽 지름길';
    if (node === 24 || node === 25) return '10번 지름길';
    return '도착 쪽 지름길';
  }

  function optionDestText(opt) {
    if (opt.dest === 'FINISH') return '완주!';
    if (opt.dest === 'WAIT') return '출발 전으로';
    return destShort(opt.dest);
  }

  function optionMoveText(opt) {
    var arrow = opt.isBack && opt.dest !== 'WAIT' ? ' ← ' : ' → ';
    if (opt.kind === 'start') return '새 말 출발' + arrow + optionDestText(opt);
    var who = (opt.owner + 1) + '번 말' + (opt.count > 1 ? ' ' + opt.count + '개' : '');
    return who + ' (' + destShort(opt.fromNode) + ')' + arrow + optionDestText(opt);
  }

  function renderActionBar(opts) {
    if (!actionBar) return;
    actionBar.textContent = '';
    opts = opts || [];
    if (!opts.length || !state) { actionBar.hidden = true; return; }
    var pl = state.players[state.current];
    actionBar.hidden = false;
    var head = document.createElement('p');
    head.className = 'action-head';
    head.textContent = opts.length > 1 ? '눌러서 바로 이동 — 움직일 말을 고르세요' : '눌러서 바로 이동';
    actionBar.appendChild(head);

    opts.forEach(function (opt, oi) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'move-btn' + (opt.kind === 'start' ? ' move-btn--start' : '') + (opt.captured.length ? ' move-btn--capture' : '') + (opt.dest === 'FINISH' ? ' move-btn--finish' : '');
      b.dataset.opt = String(oi);
      b.style.setProperty('--pc', pl.color);

      var dot = document.createElement('span');
      dot.className = 'm-dot';
      dot.setAttribute('aria-hidden', 'true');
      b.appendChild(dot);

      var txt = document.createElement('span');
      txt.className = 'm-text';
      txt.textContent = optionMoveText(opt);
      b.appendChild(txt);

      var badges = [];
      if (opt.captured.length) badges.push('잡기!');
      if (opt.mergedOwn > 0) badges.push('업기');
      if (opt.dest === 'FINISH') badges.push('완주');
      if (badges.length) {
        var bwrap = document.createElement('span');
        bwrap.className = 'm-badges';
        badges.forEach(function (t) {
          var bd = document.createElement('span');
          bd.className = 'm-badge' + (t === '잡기!' ? ' m-badge--cap' : '');
          bd.textContent = t;
          bwrap.appendChild(bd);
        });
        b.appendChild(bwrap);
      }

      var aria = optionMoveText(opt);
      if (opt.captured.length) aria += ', 상대 말 ' + opt.captured.length + '개 잡기';
      if (opt.mergedOwn > 0) aria += ', 같은 편 말과 업기';
      b.setAttribute('aria-label', aria);
      actionBar.appendChild(b);
    });
  }

  function renderPlayers() {
    playersEl.textContent = '';
    if (!state) return;
    state.players.forEach(function (pl) {
      var li = document.createElement('li');
      li.className = 'player-row' + (state.current === pl.idx && state.winner === null ? ' is-turn' : '');
      li.dataset.player = pl.idx;
      if (state.current === pl.idx && state.winner === null) li.setAttribute('aria-current', 'true');

      var tok = document.createElement('span');
      tok.className = 'p-token';
      tok.style.setProperty('--pc', pl.color);
      tok.setAttribute('aria-hidden', 'true');
      tok.textContent = String(pl.idx + 1);
      li.appendChild(tok);

      var main = document.createElement('div');
      main.className = 'p-main';
      var name = document.createElement('p');
      name.className = 'p-name';
      name.appendChild(document.createTextNode(pl.name));
      if (pl.isAI) {
        li.dataset.aiLevel = state.settings.aiLevel;
        li.dataset.ai = '1';
      }
      if (pl.tag) {
        var tag = document.createElement('span');
        tag.className = 'p-tag' + (pl.isAI ? ' p-tag--ai p-tag--' + state.settings.aiLevel : '');
        tag.textContent = pl.tag;
        name.appendChild(tag);
      }
      if (state.winner === pl.idx) {
        var wtag = document.createElement('span');
        wtag.className = 'p-tag';
        wtag.textContent = '우승';
        name.appendChild(wtag);
      }
      main.appendChild(name);

      var pips = document.createElement('div');
      pips.className = 'p-pips';
      pips.setAttribute('aria-label', '완주 ' + doneCount(pl) + ', 판 위 ' + boardCount(pl) + ', 대기 ' + waitingCount(pl));
      pl.pieces.forEach(function (p) {
        var pip = document.createElement('span');
        pip.className = 'p-pip' + (p.status === 'done' ? ' is-done' : p.status === 'board' ? ' is-board' : '');
        pip.style.setProperty('--pc', pl.color);
        pips.appendChild(pip);
      });
      main.appendChild(pips);
      li.appendChild(main);

      var stats = document.createElement('div');
      stats.className = 'p-stats';
      var s1 = document.createElement('span');
      s1.innerHTML = '완주 <b>' + doneCount(pl) + '/' + pl.pieces.length + '</b>';
      var s2 = document.createElement('span');
      s2.innerHTML = '잡은 말 <b>' + pl.captures + '</b>';
      stats.appendChild(s1); stats.appendChild(s2);
      li.appendChild(stats);

      playersEl.appendChild(li);
    });
  }

  function renderRecord() {
    $('rec-wins').textContent = String(record.wins);
    $('rec-losses').textContent = String(record.losses);
    $('rec-streak').textContent = String(record.streak);
    $('rec-best').textContent = String(record.bestStreak);
    $('rec-captures').textContent = String(record.captures);
    $('rec-games').textContent = String(record.games);
  }

  function renderLog() {
    moveLogEl.textContent = '';
    if (!state || state.log.length === 0) {
      logEmpty.hidden = false;
      return;
    }
    logEmpty.hidden = true;
    state.log.forEach(function (entry) {
      var li = document.createElement('li');
      var dot = document.createElement('span');
      dot.className = 'log-dot';
      dot.style.setProperty('--lc', state.players[entry.owner] ? state.players[entry.owner].color : '#B45309');
      dot.setAttribute('aria-hidden', 'true');
      var tx = document.createElement('span');
      tx.className = 'log-line';
      tx.textContent = entry.text;
      li.appendChild(dot); li.appendChild(tx);
      moveLogEl.appendChild(li);
    });
  }

  /* ── 모달 ───────────────────────────────── */
  function showModal(el, opts) {
    opts = opts || {};
    if (activeModal && activeModal.el !== el) hideModal(activeModal.el);
    el.hidden = false;
    activeModal = { el: el, onEsc: opts.onEsc || null, prev: document.activeElement };
    var target = opts.focus ? el.querySelector(opts.focus) : null;
    if (!target) target = el.querySelector('button:not([disabled]), input:not([disabled])');
    if (target) { try { target.focus(); } catch (e) {} }
  }
  function hideModal(el) {
    el.hidden = true;
    if (activeModal && activeModal.el === el) {
      var prev = activeModal.prev;
      activeModal = null;
      if (prev && prev.focus && document.contains(prev)) { try { prev.focus(); } catch (e) {} }
    }
  }
  function closeAllModals() {
    [setupModal, winModal, rulesModal].forEach(function (m) { if (m) m.hidden = true; });
    activeModal = null;
  }

  function trapKey(e) {
    if (!activeModal) return;
    if (e.key === 'Escape') {
      if (activeModal.onEsc) { e.preventDefault(); activeModal.onEsc(); }
      return;
    }
    if (e.key === 'Tab') {
      var f = Array.prototype.slice.call(activeModal.el.querySelectorAll('button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'))
        .filter(function (el) { return el.offsetParent !== null || el.getClientRects().length > 0; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || !activeModal.el.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (document.activeElement === last || !activeModal.el.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
    }
  }

  function openSetup(cancelable) {
    var s = state ? state.settings : loadSettings();
    var form = setupModal;
    form.querySelector('input[name="mode"][value="' + s.mode + '"]').checked = true;
    form.querySelector('input[name="ai-level"][value="' + s.aiLevel + '"]').checked = true;
    form.querySelector('input[name="local-count"][value="' + s.localCount + '"]').checked = true;
    form.querySelector('input[name="pieces"][value="' + s.pieces + '"]').checked = true;
    $('opt-backdo').checked = !!s.backdo;
    $('setup-cancel').hidden = !cancelable;
    $('setup-title').textContent = cancelable && state && state.winner === null ? '새 판 준비' : '한 판 준비';
    $('setup-sub').textContent = cancelable && state && state.winner === null
      ? '지금 진행 중인 판은 접힙니다. 새로 시작할 설정을 고르세요.'
      : '인원과 규칙을 고르고 윷을 던지세요. 모든 설정은 이 브라우저에만 저장됩니다.';
    syncSetup();
    showModal(setupModal, { focus: '#setup-start', onEsc: cancelable ? function () { hideModal(setupModal); } : null });
  }
  function syncSetup() {
    var mode = setupModal.querySelector('input[name="mode"]:checked').value;
    $('ai-opts').hidden = mode !== 'ai';
    $('local-opts').hidden = mode !== 'local';
  }
  function readSetup() {
    return {
      mode: setupModal.querySelector('input[name="mode"]:checked').value,
      aiLevel: setupModal.querySelector('input[name="ai-level"]:checked').value,
      localCount: +setupModal.querySelector('input[name="local-count"]:checked').value,
      pieces: +setupModal.querySelector('input[name="pieces"]:checked').value,
      backdo: $('opt-backdo').checked
    };
  }

  function openWinModal() {
    var pl = state.players[state.winner];
    $('win-title').textContent = pl.name + ' 우승!';
    var sub = '모든 말 ' + pl.pieces.length + '개가 먼저 완주했습니다.';
    if (state.settings.mode === 'ai') {
      sub += state.winner === 0 ? ' AI를 이겼습니다. 기록이 저장됐어요.' : ' AI에게 아쉽게 졌습니다. 한 판 더 해 보세요.';
    } else {
      sub += ' 다음 차례에 다른 분이 이겨 보세요.';
    }
    $('win-sub').textContent = sub;
    var stats = $('win-stats');
    stats.textContent = '';
    [['잡은 말', pl.captures + '개'], ['윷 던짐', pl.throws + '번'], ['완주한 말', pl.pieces.length + '개']].forEach(function (pair) {
      var d = document.createElement('div');
      var dt = document.createElement('dt'); dt.textContent = pair[0];
      var dd = document.createElement('dd'); dd.textContent = pair[1];
      d.appendChild(dt); d.appendChild(dd);
      stats.appendChild(d);
    });
    showModal(winModal, { focus: '#win-again', onEsc: function () { hideModal(winModal); } });
  }

  /* ── 입력 처리 ──────────────────────────── */
  function optionFromEl(el) {
    if (!el || !el.getAttribute) return null;
    var idx = el.getAttribute('data-opt');
    if (idx === null || idx === '') return null;
    return (ui.lastOpts || [])[+idx] || null;
  }
  function applyFromTarget(t) {
    if (!isHumanSelect()) return;
    if (!t || !t.closest) return;
    var el = t.closest('[data-opt]');
    if (!el) return;
    var opt = optionFromEl(el);
    if (opt) applyOption(opt);
  }
  function wireBoard() {
    board.addEventListener('click', function (e) {
      applyFromTarget(e.target);
    });
    board.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (!t || !t.closest) return;
      var hit = t.closest('.piece-cluster.movable, .start-hit, .dest-marker, .dock-click');
      if (!hit) return;
      e.preventDefault();
      applyFromTarget(hit);
    });
  }

  function updateSoundBtn() {
    btnSound.setAttribute('aria-pressed', muted ? 'false' : 'true');
    btnSound.setAttribute('aria-label', muted ? '효과음 켜기' : '효과음 끄기');
  }

  function wireEvents() {
    wireBoard();

    btnThrow.addEventListener('click', function () {
      if (!state) return;
      if (state.winner !== null) { newGame(state.settings); return; }
      if (canThrow()) doThrow();
    });

    chipsEl.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.chip-result') : null;
      if (!b) return;
      if (!isHumanSelect()) return;
      state.selectedResultId = b.dataset.resultId;
      renderAll();
    });

    if (actionBar) {
      actionBar.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('.move-btn') : null;
        if (!b) return;
        applyFromTarget(b);
      });
    }

    btnSound.addEventListener('click', function () {
      muted = !muted;
      try { localStorage.setItem(STORE_MUTED, muted ? '1' : '0'); } catch (e) {}
      updateSoundBtn();
      if (!muted) { ensureAudio(); sfx.extra(); }
      announce(muted ? '효과음 꺼짐' : '효과음 켜짐');
    });

    btnRules.addEventListener('click', function () {
      showModal(rulesModal, { focus: '#rules-close', onEsc: function () { hideModal(rulesModal); } });
    });
    btnRulesClose.addEventListener('click', function () { hideModal(rulesModal); });
    rulesModal.addEventListener('click', function (e) { if (e.target === rulesModal) hideModal(rulesModal); });

    btnNew.addEventListener('click', function () { openSetup(!!state); });

    setupModal.addEventListener('change', function (e) {
      if (e.target && e.target.name === 'mode') syncSetup();
    });
    setupModal.addEventListener('click', function (e) {
      if (e.target === setupModal && !$('setup-cancel').hidden) hideModal(setupModal);
    });
    $('setup-cancel').addEventListener('click', function () { hideModal(setupModal); });
    $('setup-start').addEventListener('click', function () {
      var s = readSetup();
      saveSettings(s);
      newGame(s);
    });

    $('win-again').addEventListener('click', function () {
      var s = state ? state.settings : loadSettings();
      hideModal(winModal);
      newGame(s);
    });
    $('win-setup').addEventListener('click', function () {
      hideModal(winModal);
      openSetup(true);
    });
    winModal.addEventListener('click', function (e) { if (e.target === winModal) hideModal(winModal); });

    btnResetRecord.addEventListener('click', function () {
      if (btnResetRecord.dataset.armed === '1') {
        record = { wins: 0, losses: 0, streak: 0, bestStreak: 0, captures: 0, games: 0 };
        saveRecord();
        renderRecord();
        btnResetRecord.dataset.armed = '0';
        btnResetRecord.textContent = '전적 초기화';
        announce('전적을 초기화했습니다.');
        clearTimeout(recordTimer);
      } else {
        btnResetRecord.dataset.armed = '1';
        btnResetRecord.textContent = '정말 초기화할까요?';
        clearTimeout(recordTimer);
        recordTimer = setTimeout(function () {
          if (btnResetRecord.dataset.armed === '1') {
            btnResetRecord.dataset.armed = '0';
            btnResetRecord.textContent = '전적 초기화';
          }
        }, 3500);
      }
    });

    document.addEventListener('keydown', trapKey);
  }

  /* ── 테스트/디버그용 공개 API ───────────── */
  function snapshot() {
    if (!state) return null;
    return {
      settings: Object.assign({}, state.settings),
      current: state.current,
      phase: state.phase,
      pending: state.pending.map(function (r) { return { id: r.id, key: r.key, steps: r.steps, extra: r.extra }; }),
      credits: state.credits,
      bonusStreak: state.bonusStreak,
      selectedResultId: state.selectedResultId,
      winner: state.winner,
      turnNo: state.turnNo,
      lastRoll: state.lastRoll ? { key: state.lastRoll.key, sticks: state.lastRoll.sticks.slice() } : null,
      players: state.players.map(function (pl) {
        return {
          idx: pl.idx, name: pl.name, tag: pl.tag, isAI: pl.isAI, captures: pl.captures, throws: pl.throws,
          pieces: pl.pieces.map(function (p) {
            return { id: p.id, status: p.status, node: p.status === 'board' ? nodeOf(p) : null, path: p.path, idx: p.idx, entry: p.entry };
          })
        };
      }),
      log: state.log.slice(0, 12)
    };
  }

  function placePieces(spec) {
    // spec: { player: idx, pieces: [ 'wait' | 'done' | nodeNumber, ... ] }
    if (!state) return;
    var pl = state.players[spec.player];
    if (!pl) return;
    pl.pieces.forEach(function (p, i) {
      var v = spec.pieces && i < spec.pieces.length ? spec.pieces[i] : 'wait';
      if (v === 'wait') { p.status = 'wait'; p.path = 'O'; p.idx = 0; p.entry = null; }
      else if (v === 'done') { p.status = 'done'; p.path = 'O'; p.idx = 0; p.entry = null; }
      else {
        var c = canonFor(+v, +v === 28 ? 'A' : 'O');
        p.status = 'board'; p.path = c.path; p.idx = c.idx; p.entry = c.entry;
      }
    });
    renderAll();
  }

  function testOptions() {
    if (!state) return [];
    return state.pending.map(function (res) {
      return {
        resultId: res.id, key: res.key,
        options: buildOptions(state.current, res).map(function (o) {
          return { kind: o.kind, fromNode: o.fromNode, dest: o.dest, count: o.count, pieceIds: o.pieceIds, captured: o.captured, mergedOwn: o.mergedOwn };
        })
      };
    });
  }

  // 진단용: 지금 차례의 결과별 선택지를 어려움 AI 점수 순(내림차순)으로 돌려준다 (상태는 바꾸지 않음)
  function aiRanking() {
    if (!state || state.winner !== null) return [];
    var pl = state.players[state.current];
    var out = [], i, j, opts;
    for (i = 0; i < state.pending.length; i++) {
      opts = buildOptions(pl.idx, state.pending[i]);
      for (j = 0; j < opts.length; j++) {
        out.push({
          resultId: opts[j].resultId, resultKey: opts[j].resultKey, kind: opts[j].kind,
          fromNode: opts[j].fromNode, dest: opts[j].dest, count: opts[j].count,
          captured: opts[j].captured.length, mergedOwn: opts[j].mergedOwn, isBack: opts[j].isBack,
          score: Math.round(hardScore(opts[j], pl.idx) * 100) / 100
        });
      }
    }
    out.sort(function (a, b) { return b.score - a.score; });
    return out;
  }

  window.__yutnori = {
    version: VERSION,
    state: snapshot,
    options: testOptions,
    aiRanking: aiRanking,
    stepDist: function () { return stepDist(); },
    forceNextRoll: function (key) { forcedRoll = key; },
    place: placePieces,
    setFast: function (v) { ui.fast = !!v; },
    newGame: newGame,
    beginTurn: function () { if (state && state.winner === null) beginTurn(); },
    setCurrent: function (i) {
      if (!state || state.winner !== null || !state.players[i]) return;
      clearTimeout(aiTimer);
      state.current = i;
      beginTurn();
    },
    throw: doThrow
  };

  /* ── 시작 ───────────────────────────────── */
  function init() {
    board = $('board');
    btnThrow = $('btn-throw');
    btnSound = $('btn-sound');
    btnRules = $('btn-rules');
    btnNew = $('btn-new');
    btnResetRecord = $('btn-reset-record');
    btnRulesClose = $('rules-close');
    setupModal = $('setup-modal');
    winModal = $('win-modal');
    rulesModal = $('rules-modal');
    turnBadge = $('turn-badge');
    turnBadgeText = $('turn-badge-text');
    bonusBadge = $('bonus-badge');
    rollName = $('roll-name');
    rollDetail = $('roll-detail');
    throwHint = $('throw-hint');
    chipsEl = $('result-chips');
    actionBar = $('action-bar');
    resultsEmpty = $('results-empty');
    resultsHint = $('results-hint');
    playersEl = $('players-list');
    moveLogEl = $('move-log');
    logEmpty = $('log-empty');
    srStatus = $('sr-status');

    initBoard();
    updateSoundBtn();
    wireEvents();
    renderAll();
    // v2: 첫 화면에서 모달 없이 바로 기본 설정으로 시작 (설정 변경은 상단 '새 게임' 버튼)
    newGame(loadSettings());

    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
