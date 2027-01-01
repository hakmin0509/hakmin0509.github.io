/* ============================================================
   주막 의적단 (Joomak Guild) — 게임 엔진 · AI · 화면
   순수 바닐라 JS, 외부 요청 0건. 데이터는 data.js(JOOMAK_DATA).
   ============================================================ */
(function () {
  'use strict';

  var D = window.JOOMAK_DATA;
  if (!D) return;

  var CLASSES = {}, ITEMS = {}, MONSTERS = {}, QUESTS = {};
  D.classes.forEach(function (c) { CLASSES[c.id] = c; });
  D.items.forEach(function (c) { ITEMS[c.id] = c; });
  D.monsters.forEach(function (c) { MONSTERS[c.id] = c; });
  D.quests.forEach(function (c) { QUESTS[c.id] = c; });

  var COLORS = ['#C84B31', '#1F6E6C', '#C68B2E', '#4A5D8F'];
  var TINTS = ['#FBEAE4', '#E2F0EF', '#FBF0DC', '#E9EDF6'];
  var LS_SET = 'joomak-settings-v1';
  var LS_REC = 'joomak-record-v1';

  var BATTLE_OPS = { power1: 1, power2: 1, bonus1: 1, bonus2: 1, bonus3: 1, reroll: 1, mercenary: 1, zero1: 1, zero2: 1, zero3: 1, fog: 1 };
  var REST_OPS = { recover1: 1, coin2: 1, pass2: 1, coin1pass1: 1, recover1pass1: 1, recover1coin1: 1, coin2pass1: 1 };
  var ITEM_TARGET = { power1: 'tile', power2: 'tile', reroll: 'tile', zero1: 'zero', zero2: 'zero', zero3: 'zero' };
  var ITEM_BONUS = { bonus1: 1, bonus2: 2, bonus3: 3 };

  function useTime(card) { return BATTLE_OPS[card.op] ? 'battle' : 'rest'; }
  function itemNeedsRecover(card) { return /recover/.test(card.op); }
  function clsOf(p) { return CLASSES[p.cls]; }
  function promoOf(p) {
    if (!p.promo) return null;
    var list = CLASSES[p.cls].promos;
    for (var i = 0; i < list.length; i++) if (list[i].id === p.promo) return list[i];
    return null;
  }
  function fxOf(p) { var pr = promoOf(p); return (pr && pr.fx) || {}; }

  // ── 설정 · 기록 ──────────────────────────────────────────
  function loadSettings() {
    var d = { muted: false, skip: false, mode: 'ai', count: 4, cls: 'tiger', classes: ['tiger', 'cloud', 'merchant', 'archer'], logOpen: false };
    try {
      var raw = window.localStorage.getItem(LS_SET);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (typeof o.muted === 'boolean') d.muted = o.muted;
          if (typeof o.skip === 'boolean') d.skip = o.skip;
          if (typeof o.logOpen === 'boolean') d.logOpen = o.logOpen;
          if (o.mode === 'ai' || o.mode === 'pass') d.mode = o.mode;
          if (o.count >= 2 && o.count <= 4) d.count = Math.floor(o.count);
          if (CLASSES[o.cls]) d.cls = o.cls;
          if (Object.prototype.toString.call(o.classes) === '[object Array]' && o.classes.length === 4) {
            var ok = true, seen = {};
            o.classes.forEach(function (c) { if (!CLASSES[c] || seen[c]) ok = false; seen[c] = 1; });
            if (ok) d.classes = o.classes.slice();
          }
        }
      }
    } catch (e) {}
    return d;
  }
  function saveSettings() { try { window.localStorage.setItem(LS_SET, JSON.stringify(SETTINGS)); } catch (e) {} }
  function loadRecord() {
    var d = { games: 0, wins: 0, losses: 0, best: 0, streak: 0, bestStreak: 0 };
    try {
      var raw = window.localStorage.getItem(LS_REC);
      if (raw) { var o = JSON.parse(raw); if (o && typeof o === 'object') { for (var k in d) if (typeof o[k] === 'number' && isFinite(o[k])) d[k] = o[k]; } }
    } catch (e) {}
    return d;
  }
  function saveRecord() { try { window.localStorage.setItem(LS_REC, JSON.stringify(RECORD)); } catch (e) {} }

  var SETTINGS = loadSettings();
  var RECORD = loadRecord();

  // ── 작은 도구 ────────────────────────────────────────────
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { var b = a.slice(); for (var i = b.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = b[i]; b[i] = b[j]; b[j] = t; } return b; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var rollQueue = [];
  function rollValue() {
    if (rollQueue.length) return rollQueue.shift();
    var r = Math.random(), acc = 0;
    for (var v = 0; v < D.dist.length; v++) { acc += D.dist[v]; if (r < acc) return v; }
    return D.dist.length - 1;
  }
  var uidSeq = 1;
  function nextUid() { return 'u' + (uidSeq++); }
  var gameSeq = 0;
  var bidQueue = [];

  // ── 효과음 (Web Audio, 외부 파일 0) ───────────────────────
  var Snd = (function () {
    var ctx = null;
    function ac() {
      if (ctx) return ctx;
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      try { ctx = new A(); } catch (e) { ctx = null; }
      return ctx;
    }
    function ok() {
      if (SETTINGS.muted) return null;
      var c = ac(); if (!c) return null;
      if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
      return c;
    }
    function tone(c, freq, start, dur, type, vol, endFreq) {
      try {
        var o = c.createOscillator(), g = c.createGain();
        o.type = type || 'sine';
        var t0 = c.currentTime + start;
        o.frequency.setValueAtTime(freq, t0);
        if (endFreq) o.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol || 0.07, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(c.destination);
        o.start(t0); o.stop(t0 + dur + 0.03);
      } catch (e) {}
    }
    function noise(c, start, dur, vol, band) {
      try {
        var n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.2);
        var src = c.createBufferSource(); src.buffer = buf;
        var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = band || 1500; f.Q.value = 1.1;
        var g = c.createGain(); g.gain.value = vol || 0.12;
        src.connect(f); f.connect(g); g.connect(c.destination);
        src.start(c.currentTime + start);
      } catch (e) {}
    }
    return {
      unlock: function () { ok(); },
      click: function () { var c = ok(); if (c) tone(c, 600, 0, 0.05, 'triangle', 0.045, 470); },
      tile: function (v) { var c = ok(); if (!c) return; noise(c, 0, 0.06, 0.12, 1300 + v * 320); tone(c, 250 + v * 95, 0, 0.09, 'triangle', 0.06); if (v === 3) tone(c, 1040, 0.07, 0.16, 'sine', 0.045); },
      coin: function () { var c = ok(); if (!c) return; tone(c, 1180, 0, 0.07, 'triangle', 0.045); tone(c, 1560, 0.06, 0.1, 'triangle', 0.045); },
      turn: function () { var c = ok(); if (!c) return; tone(c, 520, 0, 0.07, 'sine', 0.035); tone(c, 780, 0.07, 0.09, 'sine', 0.035); },
      hit: function () { var c = ok(); if (!c) return; noise(c, 0, 0.12, 0.15, 700); tone(c, 150, 0, 0.16, 'triangle', 0.08, 70); },
      win: function () { var c = ok(); if (!c) return; [523, 659, 784, 1046].forEach(function (f, i) { tone(c, f, i * 0.11, 0.24, 'triangle', 0.055); }); },
      lose: function () { var c = ok(); if (!c) return; [392, 330, 262].forEach(function (f, i) { tone(c, f, i * 0.13, 0.26, 'triangle', 0.05); }); }
    };
  })();

  // ── 상태 ────────────────────────────────────────────────
  var S = null;
  var UI = { modal: null, promoOpen: false, pick: null, bidSel: 0, fx: null, lastKey: '' };

  function orderFrom(start) { var out = []; for (var i = 0; i < S.count; i++) out.push((start + i) % S.count); return out; }

  function log(msg, kind) {
    if (!S) return;
    S.log.push({ r: S.round, e: Math.min(S.enc, 3) + 1, msg: msg, kind: kind || '' });
    if (S.log.length > 140) S.log.shift();
  }
  function later(fn, ms) { window.setTimeout(fn, ms); }

  function mkPlayers(mode, count, classes) {
    var aiNames = [['나', '나'], ['호걸 AI', '호걸'], ['낭인 AI', '낭인'], ['객주 AI', '객주']];
    var ppNames = [['1번 의적', '1번'], ['2번 의적', '2번'], ['3번 의적', '3번'], ['4번 의적', '4번']];
    var arr = [];
    for (var i = 0; i < count; i++) {
      var isAI = mode === 'ai' && i > 0;
      var nm = mode === 'ai' ? aiNames[i] : ppNames[i];
      var cls = classes[i];
      arr.push({
        id: i, name: nm[0], short: nm[1], isAI: isAI, color: COLORS[i], tint: TINTS[i], cls: cls,
        promo: null, coin: 1, pass: 2, hand: 3 + (cls === 'archer' ? 1 : 0), restTiles: 0, trained: 0,
        cdUsed: false, items: [], trophies: [], tokens: [],
        stats: { firsts: 0, maxPower: 0, promotedRound: 0, usedItems: 0 },
        bid: 0, tiles: [], bonus: 0, penalty: 0, mercUsed: false, passed: false, total: 0, aiPaid: 0
      });
    }
    return arr;
  }

  function newGame(opts) {
    opts = opts || {};
    var mode = opts.mode === 'pass' ? 'pass' : (opts.mode === 'ai' ? 'ai' : SETTINGS.mode);
    var count = clamp(parseInt(opts.count || SETTINGS.count, 10) || 4, 2, 4);
    var classes = [];
    if (mode === 'ai') {
      var me = opts.cls && CLASSES[opts.cls] ? opts.cls : SETTINGS.cls;
      if (!CLASSES[me]) me = 'tiger';
      var others = shuffle(Object.keys(CLASSES).filter(function (id) { return id !== me; }));
      classes = [me].concat(others.slice(0, count - 1));
    } else {
      var src = opts.classes || SETTINGS.classes || [];
      var used = {};
      for (var i = 0; i < count; i++) {
        var c = src[i];
        if (!CLASSES[c] || used[c]) c = Object.keys(CLASSES).filter(function (k) { return !used[k]; })[0];
        used[c] = true; classes.push(c);
      }
    }
    S = {
      seq: ++gameSeq,
      mode: mode, count: count, human: 0,
      round: 1, enc: 0, phase: 'maint',
      players: mkPlayers(mode, count, classes),
      first: 0, quests: [], deck: { items: [], rounds: {} },
      enc_: null, maintOrder: [], maintIdx: 0,
      battle: null, restOrder: [], restIdx: 0,
      bidUI: null, result: null, final: null, log: []
    };
    UI.modal = null; UI.promoOpen = false; UI.pick = null; UI.bidSel = 0; UI.fx = null; UI.lastKey = '';
    rollQueue = []; bidQueue = [];
    var qs = shuffle(D.quests.map(function (q) { return q.id; }));
    S.quests = qs.slice(0, 2);
    S.deck.items = shuffle(D.itemDeck.slice());
    for (var r = 1; r <= D.rounds; r++) {
      var ms = shuffle(D.monsters.filter(function (m) { return m.round === r; }).map(function (m) { return m.id; }));
      var list = ms.map(function (id) { return { type: 'monster', id: id }; });
      list.push({ type: 'prize', id: D.prizes[r - 1] });
      S.deck.rounds[r] = list;
    }
    log('주막 의적단 결성! ' + S.players.map(function (p) { return p.name + ' · ' + clsOf(p).name; }).join(' / '), 'rnd');
    log('공개 임무 2장: ' + S.quests.map(function (id) { return '<b>' + QUESTS[id].name + '</b>'; }).join(', '));
    beginRound();
  }

  function drawItem(p) {
    if (!S.deck.items.length) return null;
    var cid = S.deck.items.shift();
    p.items.push({ uid: nextUid(), cid: cid, used: false });
    return cid;
  }

  function beginRound() {
    S.enc = 0;
    log('━ ' + S.round + '라운드 정비 ━', 'rnd');
    S.players.forEach(function (p) {
      p.hand += p.restTiles; p.restTiles = 0;
      p.cdUsed = false;
      p.coin += D.income.coin; p.pass += D.income.pass;
      var drawn = drawItem(p);
      log(p.name + ' — 엽전 +' + D.income.coin + ', 마패 +' + D.income.pass + (drawn ? ', 비책 「' + ITEMS[drawn].name + '」' : ''));
    });
    S.phase = 'maint'; S.maintOrder = orderFrom(S.first); S.maintIdx = 0;
    UI.modal = null; UI.promoOpen = false; UI.pick = null;
    commit(); pump();
  }

  function maintActor() { return S.maintIdx < S.maintOrder.length ? S.players[S.maintOrder[S.maintIdx]] : null; }
  function maintCanPromo(p) { return !p.promo && p.coin >= D.costs.promoCoin && p.pass >= D.costs.promoPass; }
  function maintCanTrain(p) { return p.trained < D.trainSlots.length && p.coin >= D.costs.trainCoin; }

  function maintDo(p, action, promoId) {
    if (!p || S.phase !== 'maint' || maintActor() !== p) return;
    if (action === 'promo') {
      var pr = null, list = clsOf(p).promos;
      for (var i = 0; i < list.length; i++) if (list[i].id === promoId) pr = list[i];
      if (!pr || !maintCanPromo(p)) return;
      p.coin -= D.costs.promoCoin; p.pass -= D.costs.promoPass; p.promo = pr.id;
      if (S.round <= 2) p.stats.promotedRound = S.round;
      Snd.coin();
      log(p.name + ' — <b>승급</b>: 「' + pr.name + '」(' + pr.vp + '점) — ' + pr.text);
    } else if (action === 'train') {
      if (!maintCanTrain(p)) return;
      p.coin -= D.costs.trainCoin; p.trained += 1; p.hand += 1;
      Snd.click();
      log(p.name + ' — <b>단련 ' + p.trained + '단계</b> 완료: 대기 패 1개를 손으로 (+' + D.trainSlots[p.trained - 1] + '점)');
    } else {
      log(p.name + ' — 정비를 건너뜀');
    }
    UI.promoOpen = false;
    S.maintIdx++;
    if (S.maintIdx >= S.maintOrder.length) { startEncounter(); return; }
    commit(); pump();
  }

  function startEncounter() {
    var def = S.deck.rounds[S.round][S.enc];
    var isPrize = def.type === 'prize';
    var card = isPrize ? ITEMS[def.id] : MONSTERS[def.id];
    S.enc_ = { type: def.type, id: def.id, isPrize: isPrize, card: card };
    S.phase = 'bid'; S.result = null; UI.pick = null; UI.promoOpen = false; UI.bidSel = 0;
    S.players.forEach(function (p) { p.bid = 0; p.tiles = []; p.bonus = 0; p.penalty = 0; p.passed = false; p.mercUsed = false; p.total = 0; p.aiPaid = 0; });
    S.battle = null;
    S.bidUI = { pos: 0, step: 1, order: orderFrom(S.first) };
    log('── ' + S.round + '라운드 · 모험 ' + (S.enc + 1) + '/4 — ' + (isPrize ? '비책 카드 「' + card.name + '」' : card.kind + ' 「' + card.name + '」'), 'rnd');
    commit(); pump();
  }

  function bidActor() {
    if (S.mode === 'ai') return S.players[S.human];
    return S.players[S.bidUI.order[S.bidUI.pos]];
  }

  function submitBid() {
    if (S.phase !== 'bid') return;
    if (S.mode === 'ai') {
      var p = S.players[S.human];
      p.bid = clamp(UI.bidSel, 0, p.hand);
      S.players.forEach(function (o) { if (o.isAI) o.bid = clamp(bidQueue.length ? bidQueue.shift() : AI.bid(o), 0, o.hand); });
      reveal();
    } else {
      if (!S.bidUI || S.bidUI.step !== 0) return;
      var cur = S.players[S.bidUI.order[S.bidUI.pos]];
      cur.bid = clamp(UI.bidSel, 0, cur.hand);
      log(cur.name + ' — 패 숨겨 내기 완료 (비공개)');
      S.bidUI.pos++; UI.bidSel = 0;
      if (S.bidUI.pos >= S.bidUI.order.length) S.bidUI.step = 3;
      else S.bidUI.step = 1;
      commit();
    }
  }

  function reveal() {
    S.phase = 'roll';
    var idx = 0;
    S.players.forEach(function (p) {
      var k = clamp(p.bid, 0, p.hand);
      p.bid = k; p.hand -= k;
      p.tiles = [];
      for (var i = 0; i < k; i++) {
        p.tiles.push({ v: rollValue(), mod: 0, merc: false, d: 120 + idx * 90 });
        idx++;
      }
      p.passed = k === 0;
    });
    log('패 공개 — ' + S.players.map(function (p) { return p.name + ' ' + p.bid + '개'; }).join(', '));
    if (SETTINGS.skip) {
      S.phase = 'battle'; setupBattle();
      if (S.phase === 'battle') { commit(); pump(); }
      return;
    }
    var seq = S.seq;
    S.players.forEach(function (p) {
      p.tiles.forEach(function (t) { later(function () { if (S && S.seq === seq) Snd.tile(t.v); }, t.d + 470); });
    });
    var ms = (idx > 0 ? 120 + (idx - 1) * 90 : 0) + 620;
    commit();
    later(function () {
      if (!S || S.seq !== seq || S.phase !== 'roll') return;
      S.phase = 'battle'; setupBattle();
      if (S.phase === 'battle') { commit(); pump(); }
    }, ms);
  }

  function setupBattle() {
    var order = S.bidUI.order.filter(function (i) { return S.players[i].tiles.length > 0; });
    if (!order.length) { S.battle = null; judge(); return; }
    S.battle = { order: order, pos: 0, active: order[0] };
    UI.pick = null;
    Snd.turn();
  }

  function nextActor() {
    var b = S.battle, L = b.order.length;
    for (var k = 0; k < L; k++) {
      b.pos = (b.pos + 1) % L;
      var id = b.order[b.pos];
      if (!S.players[id].passed) { b.active = id; return id; }
    }
    b.active = null; return -1;
  }

  function tilePower(t) { return clamp((t.v || 0) + (t.mod || 0), 0, 4); }
  function powerOf(p) {
    var s = 0;
    if (p.tiles) p.tiles.forEach(function (t) { s += tilePower(t); });
    return Math.max(0, s + (p.bonus || 0) - (p.penalty || 0));
  }
  function zeroIdx(p) { var out = []; (p.tiles || []).forEach(function (t, i) { if (t.v === 0 && !t.mod) out.push(i); }); return out; }
  function otherActive(p) { return S.players.filter(function (o) { return o.id !== p.id && o.tiles && o.tiles.length > 0; }); }
  function canPay(p) { return p.pass > 0 || p.coin > 0; }
  /** 재화 1개 지불 — 마패를 먼저 내고, 마패가 없으면 엽전 */
  function spend(p, n) {
    n = n || 1;
    for (var i = 0; i < n; i++) {
      if (p.pass > 0) p.pass--; else if (p.coin > 0) p.coin--; else return false;
    }
    return true;
  }

  function skillInfo(p) {
    var cl = clsOf(p);
    if (!cl || cl.skill.kind !== 'battle') return null;
    if (p.cdUsed) return null;
    var fx = fxOf(p), pr = promoOf(p);
    var title = (pr ? '「' + pr.name + '」 ' : '') + cl.skill.name;
    if (p.cls === 'tiger') {
      var elig = []; p.tiles.forEach(function (t, i) { if (tilePower(t) < 4) elig.push(i); });
      if (!elig.length) return null;
      return { cls: 'tiger', title: title, skillName: cl.skill.name, elig: elig, needPick: elig.length > 1, up: fx.powerUp || 1, bonus: fx.bonus || 0 };
    }
    if (p.cls === 'cloud') {
      var z = zeroIdx(p); if (!z.length) return null;
      return { cls: 'cloud', title: title, skillName: cl.skill.name, elig: z, needPick: false, n: fx.zeroReroll || 1, fog: fx.fog || 0 };
    }
    if (p.cls === 'archer') {
      var z2 = zeroIdx(p); if (!z2.length) return null;
      return { cls: 'archer', title: title, skillName: cl.skill.name, elig: z2, needPick: false, n: fx.zeroCount || 1, to: fx.zeroTo || 1, bonus: fx.bonus || 0 };
    }
    return null;
  }

  function popTile(pid, idx) { UI.fx = { pid: pid, idx: idx }; }

  function doSkill(p, idx) {
    var si = skillInfo(p);
    if (!si) return false;
    if (si.cls === 'tiger') {
      if (idx === null || idx === undefined) idx = si.elig[0];
      var t = p.tiles[idx];
      if (!t || tilePower(t) >= 4) return false;
      var add = Math.min(si.up, 4 - tilePower(t));
      t.mod = (t.mod || 0) + add;
      if (si.bonus) p.bonus += si.bonus;
      log(p.name + ' — <b>' + si.skillName + '</b>: 패 1개 전투력 +' + add + ' → ' + tilePower(t) + '점' + (si.bonus ? ' · 최종 전투력 +' + si.bonus : ''));
      popTile(p.id, idx);
    } else if (si.cls === 'cloud') {
      var zs = si.elig.slice(0, si.n), res = [];
      zs.forEach(function (i) { p.tiles[i].v = rollValue(); p.tiles[i].mod = 0; res.push(p.tiles[i].v); popTile(p.id, i); });
      if (si.fog) otherActive(p).forEach(function (o) { o.penalty += si.fog; });
      log(p.name + ' — <b>' + si.skillName + '</b>: 0점 패 ' + zs.length + '개 재굴림 → ' + res.join(', ') + '점' + (si.fog ? ' · 다른 참가자 전원 -' + si.fog : ''));
    } else if (si.cls === 'archer') {
      var zs2 = si.elig.slice(0, si.n);
      zs2.forEach(function (i) { p.tiles[i].mod = si.to; popTile(p.id, i); });
      if (si.bonus) p.bonus += si.bonus;
      log(p.name + ' — <b>' + si.skillName + '</b>: 0점 패 ' + zs2.length + '개를 ' + si.to + '점으로 보정' + (si.bonus ? ' · 최종 전투력 +' + si.bonus : ''));
    } else return false;
    p.cdUsed = true;
    Snd.hit();
    return true;
  }

  function doHire(p) {
    if (p.mercUsed || !canPay(p)) return false;
    spend(p, 1);
    p.mercUsed = true;
    var t = { v: rollValue(), mod: 0, merc: true, d: 0 };
    p.tiles.push(t);
    popTile(p.id, p.tiles.length - 1);
    Snd.tile(t.v);
    log(p.name + ' — <b>용병 고용</b>(재화 1) → 용병 패 ' + t.v + '점');
    return true;
  }

  function doReroll(p, idx) {
    if (!canPay(p)) return false;
    var t = p.tiles[idx]; if (!t) return false;
    spend(p, 1);
    t.v = rollValue(); t.mod = 0;
    popTile(p.id, idx); Snd.tile(t.v);
    log(p.name + ' — 패 1개 재굴림(재화 1) → ' + t.v + '점');
    return true;
  }

  function doItem(p, uid, idx, when) {
    var it = null;
    for (var i = 0; i < p.items.length; i++) if (p.items[i].uid === uid) it = p.items[i];
    if (!it || it.used) return false;
    var card = ITEMS[it.cid];
    if (!card || useTime(card) !== when) return false;
    var req = ITEM_TARGET[card.op];
    if (req === 'tile' && (idx === null || idx === undefined || !p.tiles[idx])) return false;
    if (req === 'zero' && (idx === null || idx === undefined || !p.tiles[idx] || p.tiles[idx].v !== 0 || p.tiles[idx].mod)) return false;
    if (itemNeedsRecover(card) && p.restTiles <= 0) return false;
    var msg = '';
    switch (card.op) {
      case 'power1': case 'power2': {
        var up = card.op === 'power1' ? 1 : 2, t = p.tiles[idx];
        var add = Math.min(up, 4 - tilePower(t));
        t.mod = (t.mod || 0) + add; popTile(p.id, idx);
        msg = '패 1개 전투력 +' + add + ' → ' + tilePower(t) + '점';
        break;
      }
      case 'bonus1': p.bonus += 1; msg = '이번 전투 최종 전투력 +1'; break;
      case 'bonus2': p.bonus += 2; msg = '이번 전투 최종 전투력 +2'; break;
      case 'bonus3': p.bonus += 3; msg = '이번 전투 최종 전투력 +3'; break;
      case 'reroll': { var t2 = p.tiles[idx]; t2.v = rollValue(); t2.mod = 0; popTile(p.id, idx); Snd.tile(t2.v); msg = '패 1개 무료 재굴림 → ' + t2.v + '점'; break; }
      case 'mercenary': { var mt = { v: rollValue(), mod: 0, merc: true, d: 0 }; p.tiles.push(mt); p.mercUsed = true; popTile(p.id, p.tiles.length - 1); Snd.tile(mt.v); msg = '용병 패 +1 → ' + mt.v + '점'; break; }
      case 'zero1': case 'zero2': case 'zero3': {
        var z = card.op === 'zero1' ? 1 : card.op === 'zero2' ? 2 : 3;
        p.tiles[idx].mod = z; popTile(p.id, idx);
        msg = '0점 패를 ' + z + '점으로 보정';
        break;
      }
      case 'fog': otherActive(p).forEach(function (o) { o.penalty += 1; }); msg = '다른 참가자 전원 전투력 -1'; break;
      case 'recover1': p.restTiles--; p.hand++; msg = '쓴 패 1개 무료 회수'; break;
      case 'coin2': p.coin += 2; msg = '엽전 +2'; break;
      case 'pass2': p.pass += 2; msg = '마패 +2'; break;
      case 'coin1pass1': p.coin += 1; p.pass += 1; msg = '엽전 +1, 마패 +1'; break;
      case 'recover1pass1': p.restTiles--; p.hand++; p.pass += 1; msg = '쓴 패 1개 회수 + 마패 +1'; break;
      case 'recover1coin1': p.restTiles--; p.hand++; p.coin += 1; msg = '쓴 패 1개 회수 + 엽전 +1'; break;
      case 'coin2pass1': p.coin += 2; p.pass += 1; msg = '엽전 +2, 마패 +1'; break;
      default: return false;
    }
    it.used = true; p.stats.usedItems++;
    if (when === 'rest') Snd.coin(); else Snd.hit();
    log(p.name + ' — 비책 <b>「' + card.name + '」</b> 사용: ' + msg);
    return true;
  }

  function finishAction() {
    UI.pick = null;
    var a = nextActor();
    if (a < 0) { judge(); return; }
    commit(); pump();
  }
  function doPass(p) { p.passed = true; log(p.name + ' — 패스'); finishAction(); }

  // ── 판정 ────────────────────────────────────────────────
  function tieBreak(grp) {
    var archers = grp.filter(function (id) { return S.players[id].cls === 'archer'; });
    if (archers.length === 1) {
      var o = [archers[0]].concat(grp.filter(function (id) { return id !== archers[0]; }));
      return { type: 'archer', group: grp.slice(), order: o, sums: null, stillTie: false, text: '매 명궁 ' + S.players[archers[0]].name + ' — 동점 우선권으로 우선 승리' };
    }
    var sums = {};
    grp.forEach(function (id) { var s = 0; S.players[id].tiles.forEach(function (t) { s += rollValue(); }); sums[id] = s; });
    var sorted = grp.slice().sort(function (a, b) { return sums[b] - sums[a] || grp.indexOf(a) - grp.indexOf(b); });
    var still = grp.length > 1 && sums[sorted[0]] === sums[sorted[1]];
    return {
      type: 'reroll', group: grp.slice(), order: sorted, sums: sums, stillTie: still,
      text: '동점 재대결 — ' + grp.map(function (id) { return S.players[id].name + ' ' + sums[id] + '점'; }).join(' vs ') + (still ? ' → 공동 순위' : '')
    };
  }

  function judge() {
    var e = S.enc_, card = e.card;
    S.players.forEach(function (p) {
      p.total = powerOf(p);
      if (p.bid > 0 && p.total > p.stats.maxPower) p.stats.maxPower = p.total;
    });
    var cands = S.players.filter(function (p) { return p.bid > 0 && p.total > 0; }).map(function (p) { return p.id; });
    var res = { kind: e.type, isPrize: e.isPrize, cardName: card.name, firsts: [], seconds: [], ties: [], lines: [], note: '' };
    if (!cands.length) {
      res.note = '모두 빈손이거나 최종 0점 — 이번 판은 주인 없음';
    } else {
      cands.sort(function (a, b) { return (S.players[b].total - S.players[a].total) || (a - b); });
      var order = cands.slice(), ties = [];
      var i = 0;
      while (i < order.length && i < 2) {
        var tot = S.players[order[i]].total, j = i;
        while (j < order.length && S.players[order[j]].total === tot) j++;
        if (j - i > 1) {
          var tb = tieBreak(order.slice(i, j));
          for (var k = 0; k < tb.order.length; k++) order[i + k] = tb.order[k];
          ties.push(tb);
        }
        i = j;
      }
      res.ties = ties.map(function (t) { return { type: t.type, text: t.text, stillTie: t.stillTie, group: t.group, sums: t.sums }; });
      var firstGroup = [order[0]], secondGroup = [];
      var tie1 = null;
      for (var a1 = 0; a1 < ties.length; a1++) if (ties[a1].group.indexOf(order[0]) >= 0) tie1 = ties[a1];
      if (tie1 && tie1.stillTie) firstGroup = tie1.order.filter(function (id) { return tie1.sums[id] === tie1.sums[tie1.order[0]]; });
      var rest = order.filter(function (id) { return firstGroup.indexOf(id) < 0; });
      if (rest.length) {
        secondGroup = [rest[0]];
        var tie2 = null;
        for (var a2 = 0; a2 < ties.length; a2++) if (ties[a2].group.indexOf(rest[0]) >= 0) tie2 = ties[a2];
        if (tie2 && tie2.stillTie) secondGroup = tie2.order.filter(function (id) { return tie2.sums[id] === tie2.sums[tie2.order[0]]; });
      }
      res.firsts = firstGroup; res.seconds = secondGroup; res.order = order;
    }
    applyAwards(res);
    S.result = res;
    log('판정 「' + card.name + '」 — ' + (res.lines.length ? res.lines.join(' / ') : res.note));
    toRest();
  }

  function applyAwards(res) {
    var e = S.enc_, card = e.card;
    if (e.type === 'prize') {
      res.firsts.forEach(function (id) {
        var p = S.players[id];
        p.tokens.push(S.round);
        p.items.push({ uid: nextUid(), cid: card.id, used: false });
        res.lines.push('<b>' + esc(p.name) + '</b> — 비책 「' + esc(card.name) + '」(' + card.vp + '점) + ' + S.round + '라운드 징표 획득');
      });
    } else {
      res.firsts.forEach(function (id) {
        var p = S.players[id];
        p.trophies.push(card.id); p.stats.firsts++;
        p.coin += card.first.coin || 0; p.pass += card.first.pass || 0;
        S.first = id;
        res.lines.push('<b>' + esc(p.name) + '</b> — 「' + esc(card.name) + '」 카드(' + card.vp + '점)' + (card.first.coin ? ' · 엽전 +' + card.first.coin : '') + (card.first.pass ? ' · 마패 +' + card.first.pass : '') + ' · 선공 마커');
      });
      res.seconds.forEach(function (id) {
        var p = S.players[id];
        p.coin += card.second.coin || 0; p.pass += card.second.pass || 0;
        res.lines.push('<b>' + esc(p.name) + '</b> — 2등 보상 ' + (card.second.coin ? '엽전 +' + card.second.coin : '') + (card.second.coin && card.second.pass ? ' · ' : '') + (card.second.pass ? '마패 +' + card.second.pass : ''));
      });
    }
  }

  function toRest() {
    S.players.forEach(function (p) { if (p.bid > 0) p.restTiles += p.bid; });
    S.phase = 'rest'; S.restOrder = orderFrom(S.first); S.restIdx = 0;
    UI.pick = null; UI.promoOpen = false;
    commit(); pump();
  }

  function restActor() { return S.restIdx < S.restOrder.length ? S.players[S.restOrder[S.restIdx]] : null; }

  function restSkillInfo(p) {
    var cl = clsOf(p);
    if (!cl || cl.skill.kind !== 'rest' || p.cdUsed) return null;
    var fx = fxOf(p);
    return { name: cl.skill.name, coin: fx.gainCoin || 1, pass: fx.gainPass || 1, free: fx.freeRecover || 0 };
  }
  function doRestSkill(p) {
    var si = restSkillInfo(p); if (!si) return false;
    p.coin += si.coin; p.pass += si.pass;
    var rec = 0;
    if (si.free && p.restTiles > 0) { rec = Math.min(si.free, p.restTiles); p.restTiles -= rec; p.hand += rec; }
    p.cdUsed = true;
    Snd.coin();
    log(p.name + ' — <b>' + si.name + '</b>: 엽전 +' + si.coin + ', 마패 +' + si.pass + (rec ? ' · 쓴 패 ' + rec + '개 무료 회수' : ''));
    return true;
  }
  function doRecover(p) {
    if (p.restTiles <= 0 || !canPay(p)) return false;
    spend(p, 1); p.restTiles--; p.hand++;
    Snd.click();
    log(p.name + ' — 쓴 패 1개 회수(재화 1)');
    return true;
  }
  function doEndRest() {
    if (S.phase !== 'rest') return;
    S.restIdx++;
    advanceRest();
  }
  function advanceRest() {
    UI.pick = null;
    if (S.restIdx >= S.restOrder.length) { endEncounter(); return; }
    commit(); pump();
  }

  function endEncounter() {
    UI.pick = null; UI.promoOpen = false;
    if (S.enc < D.encountersPerRound - 1) { S.enc++; startEncounter(); return; }
    if (S.round < D.rounds) { S.round++; beginRound(); return; }
    finishGame();
  }

  // ── 점수 ────────────────────────────────────────────────
  function scoreOf(p) {
    var pr = promoOf(p);
    var promo = pr ? pr.vp : 0;
    var training = 0; for (var i = 0; i < p.trained; i++) training += D.trainSlots[i];
    var monsterVp = 0; p.trophies.forEach(function (id) { monsterVp += MONSTERS[id].vp; });
    var itemVp = 0; p.items.forEach(function (it) { itemVp += ITEMS[it.cid].vp; });
    var tokenVp = 0; p.tokens.forEach(function (r) { tokenVp += r; });
    var money = p.coin + p.pass;
    var moneyVp = Math.floor(money / 3);
    var stats = {
      trophies: p.trophies.length, trained: p.trained, promoted: p.promo ? 1 : 0, tokens: p.tokens.length,
      firsts: p.stats.firsts, money: money, items: p.items.length, usedItems: p.stats.usedItems,
      promotedEarly: (p.stats.promotedRound > 0 && p.stats.promotedRound <= 2) ? 1 : 0,
      maxPower: p.stats.maxPower, coin: p.coin, itemVp: itemVp
    };
    var quests = S.quests.map(function (qid) {
      var q = QUESTS[qid];
      return { id: qid, name: q.name, pts: q.pts, desc: q.desc, ok: stats[q.key] >= q.need, val: stats[q.key], need: q.need };
    });
    var questVp = 0; quests.forEach(function (x) { if (x.ok) questVp += x.pts; });
    var total = promo + training + monsterVp + itemVp + tokenVp + moneyVp + questVp;
    return { promo: promo, promoName: pr ? pr.name : '', training: training, monsterVp: monsterVp, itemVp: itemVp, tokenVp: tokenVp, money: money, coin: p.coin, pass: p.pass, moneyVp: moneyVp, quests: quests, questVp: questVp, total: total };
  }

  function finishGame() {
    S.phase = 'end'; UI.pick = null; UI.promoOpen = false; UI.modal = null;
    var rows = S.players.map(function (p) { return { p: p, sc: scoreOf(p) }; });
    rows.sort(function (a, b) {
      if (b.sc.total !== a.sc.total) return b.sc.total - a.sc.total;
      if (b.sc.money !== a.sc.money) return b.sc.money - a.sc.money;
      if (b.p.trophies.length !== a.p.trophies.length) return b.p.trophies.length - a.p.trophies.length;
      return a.p.id - b.p.id;
    });
    S.final = { rows: rows };
    if (S.mode === 'ai') {
      var win = rows[0].p.id === S.human;
      var my = null; rows.forEach(function (r) { if (r.p.id === S.human) my = r; });
      RECORD.games++;
      if (win) { RECORD.wins++; RECORD.streak++; if (RECORD.streak > RECORD.bestStreak) RECORD.bestStreak = RECORD.streak; }
      else { RECORD.losses++; RECORD.streak = 0; }
      if (my && my.sc.total > RECORD.best) RECORD.best = my.sc.total;
      saveRecord();
      if (win) Snd.win(); else Snd.lose();
    } else Snd.win();
    log('게임 종료 — 우승: ' + rows[0].p.name + ' (' + rows[0].sc.total + '점)', 'rnd');
    commit();
  }

  // ── AI ─────────────────────────────────────────────────
  var AI = {
    maint: function (p) {
      var canP = maintCanPromo(p), canT = maintCanTrain(p);
      // 1라운드는 단련으로 패를 늘려 두고, 3라운드 이후이거나 마패가 넉넉해지면 승급한다
      var wantPromo = canP && (S.round >= 3 || p.pass >= 6);
      if (wantPromo || (canP && !canT)) {
        var list = clsOf(p).promos;
        var pick = list[0];
        if (p.cls === 'cloud' && S.count >= 3) pick = list[1];
        maintDo(p, 'promo', pick.id);
      } else if (canT) {
        maintDo(p, 'train');
      } else {
        maintDo(p, 'skip');
      }
    },
    bid: function (p) {
      var hand = p.hand, card = S.enc_.card, isPrize = S.enc_.isPrize;
      if (hand <= 0) return 0;
      var others = S.players.filter(function (o) { return o.id !== p.id; });
      var allBroke = others.every(function (o) { return o.hand <= 0; });
      if (allBroke) return 1;
      var bluffP = isPrize ? 0.03 : (S.enc === 3 ? 0.02 : (hand <= 1 ? 0.35 : 0.11));
      if (Math.random() < bluffP) return 0;
      var want;
      if (isPrize) want = S.round >= 3 ? 3 : 2;
      else want = card.vp >= 5 ? 3 : card.vp >= 4 ? 3 : card.vp >= 3 ? 2 : (Math.random() < 0.55 ? 2 : 1);
      if (S.enc === 3 && !isPrize) want += 1;
      if (S.round === 4 && S.enc >= 2) want += 1;
      var cap = hand;
      if (S.round < 3 && S.enc < 2) cap = Math.max(1, hand - 1);
      return clamp(want, 1, cap);
    },
    battle: function (p) {
      var others = S.players.filter(function (o) { return o.id !== p.id && o.tiles.length > 0; });
      var otherMax = 0; others.forEach(function (o) { otherMax = Math.max(otherMax, powerOf(o)); });
      var my = powerOf(p);
      var anyActive = others.some(function (o) { return !o.passed; });
      if (my > otherMax) {
        if (!anyActive) return { type: 'pass' };
        var lead = my - otherMax;
        if (lead >= 2) return { type: 'pass' };
        var threats = others.filter(function (o) { return !o.passed && (o.pass > 0 || o.coin > 0); }).length;
        if (!threats || Math.random() < 0.5) return { type: 'pass' };
      }
      var deficit = otherMax - my + 1;
      if (deficit > 5) return { type: 'pass' };
      var si = skillInfo(p);
      if (si) {
        if (p.cls === 'tiger') {
          var best = si.elig.slice().sort(function (a, b) { return tilePower(p.tiles[b]) - tilePower(p.tiles[a]); })[0];
          return { type: 'skill', idx: best };
        }
        return { type: 'skill' };
      }
      var items = p.items.filter(function (it) { return !it.used && useTime(ITEMS[it.cid]) === 'battle'; });
      for (var fi = 0; fi < items.length; fi++) {
        var fc = ITEMS[items[fi].cid];
        if (fc.op === 'fog' && deficit <= 1 && otherMax > 1) return { type: 'item', uid: items[fi].uid };
      }
      var bonuses = items.filter(function (it) { var c = ITEMS[it.cid]; return !!ITEM_BONUS[c.op]; })
        .sort(function (a, b) { return ITEM_BONUS[ITEMS[a.cid].op] - ITEM_BONUS[ITEMS[b.cid].op]; });
      for (var bi = 0; bi < bonuses.length; bi++) {
        if (ITEM_BONUS[ITEMS[bonuses[bi].cid].op] >= deficit) return { type: 'item', uid: bonuses[bi].uid };
      }
      for (var zi = 0; zi < items.length; zi++) {
        var zc = ITEMS[items[zi].cid];
        if (zc.op === 'zero1' || zc.op === 'zero2' || zc.op === 'zero3') {
          var zidx = zeroIdx(p)[0];
          if (zidx !== undefined) return { type: 'item', uid: items[zi].uid, idx: zidx };
        }
      }
      for (var pi = 0; pi < items.length; pi++) {
        var pc = ITEMS[items[pi].cid];
        if (pc.op === 'power1' || pc.op === 'power2') {
          var pe = []; p.tiles.forEach(function (t, i) { if (tilePower(t) < 4) pe.push(i); });
          if (pe.length && deficit <= 2) {
            pe.sort(function (a, b) { return tilePower(p.tiles[a]) - tilePower(p.tiles[b]); });
            return { type: 'item', uid: items[pi].uid, idx: pe[0] };
          }
        }
      }
      for (var qi = 0; qi < items.length; qi++) {
        var qc = ITEMS[items[qi].cid];
        if (qc.op === 'reroll') {
          var lowIdx = -1, lowV = 9;
          p.tiles.forEach(function (t, i) { if (t.v < lowV) { lowV = t.v; lowIdx = i; } });
          if (lowIdx >= 0 && lowV <= 1) return { type: 'item', uid: items[qi].uid, idx: lowIdx };
        }
        if (qc.op === 'mercenary' && !p.mercUsed) return { type: 'item', uid: items[qi].uid };
      }
      var paidCap = S.round >= 3 ? 3 : 2;
      if ((p.aiPaid || 0) >= paidCap) return { type: 'pass' };
      if (!canPay(p)) return { type: 'pass' };
      if (p.pass <= 0) {
        var keepCoin = 2;
        if (S.round === 4) keepCoin = 0;
        else if (p.promo && p.trained >= D.trainSlots.length) keepCoin = 0;
        if (p.coin - 1 < keepCoin) return { type: 'pass' };
      }
      if (!p.mercUsed) { p.aiPaid = (p.aiPaid || 0) + 1; return { type: 'hire' }; }
      var low = -1, lowVal = 9;
      p.tiles.forEach(function (t, i) { if (t.v < lowVal) { lowVal = t.v; low = i; } });
      if (low >= 0 && lowVal <= 1) { p.aiPaid = (p.aiPaid || 0) + 1; return { type: 'reroll', idx: low }; }
      return { type: 'pass' };
    },
    rest: function (p) {
      if (restSkillInfo(p)) return doRestSkill(p);
      var items = p.items.filter(function (it) { return !it.used && useTime(ITEMS[it.cid]) === 'rest'; });
      for (var i = 0; i < items.length; i++) {
        var c = ITEMS[items[i].cid];
        if (itemNeedsRecover(c)) {
          if (S.enc === 3) continue;
          if (p.restTiles <= 0) continue;
        }
        if (doItem(p, items[i].uid, null, 'rest')) return true;
      }
      if (S.enc < 3 && p.restTiles > 0) {
        if (p.hand < 2 && p.pass > 0) return doRecover(p);
        if (p.hand < 1 && p.coin > 2) return doRecover(p);
      }
      return false;
    }
  };

  function aiBattleAct(p) {
    var a = AI.battle(p);
    var ok = false;
    if (!a || a.type === 'pass') { doPass(p); return; }
    if (a.type === 'skill') ok = doSkill(p, a.idx);
    else if (a.type === 'hire') ok = doHire(p);
    else if (a.type === 'reroll') ok = doReroll(p, a.idx);
    else if (a.type === 'item') ok = doItem(p, a.uid, a.idx, 'battle');
    if (!ok) { doPass(p); return; }
    finishAction();
  }

  function pump() {
    if (!S || S.phase === 'end') return;
    var seq = S.seq;
    if (S.phase === 'maint') {
      var p = maintActor();
      if (p && p.isAI) {
        later(function () {
          if (!S || S.seq !== seq || S.phase !== 'maint') return;
          if (maintActor() !== p) return;
          AI.maint(p);
        }, SETTINGS.skip ? 70 : 480);
      }
    } else if (S.phase === 'battle') {
      if (!S.battle || S.battle.active === null || S.battle.active === undefined) return;
      var a = S.battle.active;
      if (S.players[a].isAI) {
        later(function () {
          if (!S || S.seq !== seq || S.phase !== 'battle' || !S.battle) return;
          if (S.battle.active !== a) return;
          aiBattleAct(S.players[a]);
        }, SETTINGS.skip ? 70 : 560);
      }
    } else if (S.phase === 'rest') {
      var rp = restActor();
      if (rp && rp.isAI) {
        later(function () {
          if (!S || S.seq !== seq || S.phase !== 'rest') return;
          if (restActor() !== rp) return;
          var did = AI.rest(rp);
          if (did) { commit(); pump(); }
          else { S.restIdx++; advanceRest(); }
        }, SETTINGS.skip ? 50 : 380);
      }
    }
  }

  function commit() { render(); }

  // ── HTML 조각 ────────────────────────────────────────────
  function ico(name, vb) {
    return '<svg viewBox="' + (vb || '0 0 24 24') + '" aria-hidden="true" focusable="false"><use href="#sym' + name + '"/></svg>';
  }
  function clsIcon(cls) {
    return ico(cls === 'tiger' ? 'Tiger' : cls === 'cloud' ? 'Cloud' : cls === 'merchant' ? 'Coin' : 'Arrow');
  }

  function svgDefs() {
    return '<svg class="defs-svg" aria-hidden="true" focusable="false" width="0" height="0"><defs>' +
      '<linearGradient id="gWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F4DBAD"/><stop offset=".55" stop-color="#DEB174"/><stop offset="1" stop-color="#C58E50"/></linearGradient>' +
      '<linearGradient id="gWoodB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#EBDBBB"/><stop offset="1" stop-color="#C9AF84"/></linearGradient>' +
      '<linearGradient id="gRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#DC6446"/><stop offset="1" stop-color="#AD3D26"/></linearGradient>' +
      '<symbol id="symTileFront" viewBox="0 0 28 52">' +
        '<rect x="1" y="1" width="26" height="50" rx="9" fill="url(#gWood)" stroke="#8F5F2C" stroke-width="1.7"/>' +
        '<rect x="4.4" y="11" width="19.2" height="30" rx="5.6" fill="url(#gRed)"/>' +
        '<rect x="7.4" y="14.2" width="13.2" height="4.6" rx="2.3" fill="#F8DC9C"/>' +
        '<path d="M7.8 23h12.4" stroke="#F8DC9C" stroke-width="2.1" stroke-linecap="round"/>' +
        '<circle cx="10" cy="30" r="1.75" fill="#F8DC9C"/><circle cx="14" cy="32.8" r="1.75" fill="#F8DC9C"/><circle cx="18" cy="30" r="1.75" fill="#F8DC9C"/>' +
        '<rect x="7.4" y="35.6" width="13.2" height="3.4" rx="1.7" fill="#1F6E6C"/>' +
        '<path d="M6.4 6.6h15.2M6.4 45.4h15.2" stroke="#B3814A" stroke-width="1.1" stroke-linecap="round" opacity=".8"/>' +
      '</symbol>' +
      '<symbol id="symTileBack" viewBox="0 0 28 52">' +
        '<rect x="1" y="1" width="26" height="50" rx="9" fill="url(#gWoodB)" stroke="#8E7852" stroke-width="1.7"/>' +
        '<path d="M8.6 6.6c1.7 3.6.4 7.2-1.2 10.6M19.4 31.6c-1.7 3.6-.4 7.2 1.2 10.6" fill="none" stroke="#AB9470" stroke-width="1.3" stroke-linecap="round"/>' +
        '<path d="M14 19.6v12.8" stroke="#B9A47C" stroke-width="1.3" stroke-linecap="round"/>' +
        '<path d="M10 5.4 10.9 8.8M18 46.6 17.1 43.2" stroke="#F7EBD2" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>' +
      '</symbol>' +
      '<symbol id="symLantern" viewBox="0 0 32 32">' +
        '<rect x="0" y="0" width="32" height="32" rx="10" fill="#C84B31"/>' +
        '<path d="M16 5.6V8.4M11.4 8.4h9.2" stroke="#F6D9A0" stroke-width="2" stroke-linecap="round"/>' +
        '<rect x="9" y="11" width="14" height="12.6" rx="5.4" fill="#F8DFAE"/>' +
        '<path d="M12.4 13.6v7.4M16 13.6v7.4M19.6 13.6v7.4" stroke="#C84B31" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>' +
        '<path d="M16 23.8v3.4" stroke="#F6D9A0" stroke-width="2" stroke-linecap="round"/>' +
      '</symbol>' +
      '<symbol id="symTiger" viewBox="0 0 24 24">' +
        '<path d="M5.4 6.6 4.2 3l3.6 1.8M18.6 6.6 19.8 3l-3.6 1.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
        '<path d="M12 4.8c-4.2 0-7.2 3-7.2 7 0 4.6 3.2 7.8 7.2 7.8s7.2-3.2 7.2-7.8c0-4-3-7-7.2-7Z" fill="currentColor"/>' +
        '<path d="M8.8 6.8 12 8.8l3.2-2" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>' +
        '<circle cx="9.2" cy="11.6" r="1.15" fill="#fff"/><circle cx="14.8" cy="11.6" r="1.15" fill="#fff"/>' +
        '<path d="M12 14.4c-.9 0-1.5.5-1.5 1 0 .7.8 1.2 1.5 1.2s1.5-.5 1.5-1.2c0-.5-.6-1-1.5-1Z" fill="#fff"/>' +
      '</symbol>' +
      '<symbol id="symCloud" viewBox="0 0 24 24">' +
        '<path d="M7 18.2h9.6a3.7 3.7 0 0 0 .6-7.35 5.3 5.3 0 0 0-10.1-1.3A4.4 4.4 0 0 0 7 18.2Z" fill="currentColor"/>' +
        '<path d="M9.6 14.5c1.2-.9 2.4-.9 3.6 0" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' +
      '</symbol>' +
      '<symbol id="symCoin" viewBox="0 0 24 24">' +
        '<circle cx="12" cy="12" r="8.8" fill="currentColor"/>' +
        '<rect x="9.5" y="9.5" width="5" height="5" rx=".9" fill="#FFFDF8"/>' +
        '<circle cx="12" cy="12" r="6.3" fill="none" stroke="#FFFDF8" stroke-width="1" opacity=".55"/>' +
      '</symbol>' +
      '<symbol id="symArrow" viewBox="0 0 24 24">' +
        '<path d="M4.4 19.6 17 7" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>' +
        '<path d="M12.6 4.8h6.6v6.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M4 20 8.3 19 5 15.7Z" fill="currentColor"/>' +
        '<path d="M4.6 15.4c-.9-2.4-.2-4.6 1.4-6.2M19.4 8.6c.5 1.1.7 2.3.6 3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" opacity=".65"/>' +
      '</symbol>' +
      '<symbol id="symMonster" viewBox="0 0 24 24">' +
        '<path d="M5.2 4.6c1.6.6 2.8 1.6 3.6 2.9M18.8 4.6c-1.6.6-2.8 1.6-3.6 2.9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M12 7.2c-4.2 0-6.9 2.8-6.9 6.7 0 3.8 2.9 6.2 6.9 6.2s6.9-2.4 6.9-6.2c0-3.9-2.7-6.7-6.9-6.7Z" fill="currentColor"/>' +
        '<circle cx="9.1" cy="12.8" r="1.45" fill="#fff"/><circle cx="14.9" cy="12.8" r="1.45" fill="#fff"/>' +
        '<path d="M9.5 16.6c1.6 1 3.4 1 5 0" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>' +
      '</symbol>' +
      '<symbol id="symEvent" viewBox="0 0 24 24">' +
        '<path d="M6 21V4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M6 5h11.4l-2.7 3.7 2.7 3.7H6Z" fill="currentColor"/>' +
      '</symbol>' +
      '<symbol id="symItem" viewBox="0 0 24 24">' +
        '<rect x="4.8" y="3.6" width="14.4" height="16.8" rx="2.6" fill="currentColor"/>' +
        '<path d="M8.4 8.8h7.2M8.4 12.2h7.2M8.4 15.6h4.2" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>' +
      '</symbol>' +
      '<symbol id="symQuest" viewBox="0 0 24 24">' +
        '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="4.6" fill="currentColor"/>' +
        '<path d="M8.2 9h7.6M12 9v6.4M9.2 15.4h5.6" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>' +
      '</symbol>' +
      '<symbol id="symCrown" viewBox="0 0 24 24">' +
        '<path d="M4 16.6h16l1.2-8.8-4.7 3.2L12 5 7.5 11 2.8 7.8Z" fill="currentColor"/>' +
        '<rect x="4.4" y="18.2" width="15.2" height="2.2" rx="1.1" fill="currentColor"/>' +
      '</symbol>' +
      '<symbol id="symHelp" viewBox="0 0 24 24">' +
        '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/>' +
        '<path d="M9.3 9.4a2.7 2.7 0 1 1 3.9 2.4c-.8.5-1.2 1-1.2 1.9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
        '<circle cx="12" cy="16.9" r="1.2" fill="currentColor"/>' +
      '</symbol>' +
      '<symbol id="symSound" viewBox="0 0 24 24">' +
        '<path d="M4 9.6h3.5L12 5.7v12.6l-4.5-3.9H4Z" fill="currentColor"/>' +
        '<path d="M15.4 9.2a4.2 4.2 0 0 1 0 5.6M17.8 6.8a7.6 7.6 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '</symbol>' +
      '<symbol id="symMute" viewBox="0 0 24 24">' +
        '<path d="M4 9.6h3.5L12 5.7v12.6l-4.5-3.9H4Z" fill="currentColor"/>' +
        '<path d="m15.4 9.6 4.6 4.8M20 9.6l-4.6 4.8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
      '</symbol>' +
      '<symbol id="symSkip" viewBox="0 0 24 24">' +
        '<path d="M4.5 6.4v11.2L11 12Z" fill="currentColor"/><path d="M11.6 6.4v11.2L18 12Z" fill="currentColor"/>' +
        '<rect x="18.6" y="6.4" width="2.1" height="11.2" rx="1" fill="currentColor"/>' +
      '</symbol>' +
      '<symbol id="symHome" viewBox="0 0 24 24">' +
        '<path d="M3.6 11.4 12 4l8.4 7.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M6.4 10.4V20h11.2v-9.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<path d="M10 20v-5h4v5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
      '</symbol>' +
      '<symbol id="symCaret" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>' +
      '</defs></svg>';
  }

  function tileStageHTML(v) {
    var sym = v === 0 ? 'symTileBack' : 'symTileFront';
    return '<span class="tile-stage"><svg class="tile-art" viewBox="0 0 28 52" aria-hidden="true" focusable="false"><use href="#' + sym + '"/></svg></span>';
  }
  function tileHTML(t, i, o) {
    o = o || {};
    var pw = tilePower(t);
    var cls = 'tile v' + (o.rolling ? 1 : t.v) + (t.merc ? ' merc' : '') + (o.sel ? ' sel' : '') + (o.dim ? ' dim' : '') + (o.pop ? ' pop' : '') + (o.rolling ? ' rolling' : '') + (o.pickable ? ' pickable' : '') + (o.tiny ? ' tiny' : '');
    var num = o.rolling ? '·' : (t.mod ? pw + '↑' : String(t.v));
    var label = o.rolling ? '나무 패 굴리는 중' : ('나무 패 ' + pw + '점' + (t.merc ? ' (용병 패)' : '') + (t.mod ? ' — 원래 ' + t.v + '점, +' + t.mod + ' 보정' : ' — ' + D.pose[t.v].name));
    var style = o.rolling ? ' style="--d:' + (t.d || 0) + 'ms"' : '';
    var tagOpen = o.pickable ? '<button type="button" class="' + cls + '" data-act="b-tile" data-i="' + i + '" aria-label="' + esc(label) + ' — 고르기"' + style + '>' : '<span class="' + cls + '" role="img" aria-label="' + esc(label) + '"' + style + '>';
    var tagClose = o.pickable ? '</button>' : '</span>';
    return tagOpen + (t.merc ? '<span class="tile-tag">용병</span>' : '') + tileStageHTML(o.rolling ? 1 : t.v) + '<span class="tile-num">' + num + '</span>' + tagClose;
  }

  function chipsHTML(p) {
    var h = '<div class="pcard-chips">';
    h += '<span class="chip chip-coin">엽전 ' + p.coin + '</span>';
    h += '<span class="chip chip-pass">마패 ' + p.pass + '</span>';
    h += '<span class="chip chip-hand">손 패 ' + p.hand + '</span>';
    if (p.restTiles > 0) h += '<span class="chip chip-ink">쓴 패 ' + p.restTiles + '</span>';
    h += '<span class="chip chip-ink">단련 ' + p.trained + '/3</span>';
    h += '<span class="chip ' + (p.promo ? 'chip-red' : 'chip-ink') + '">' + (p.promo ? '승급 ' + esc(promoOf(p).name) : '승급 전') + '</span>';
    h += '<span class="chip ' + (p.cdUsed ? 'chip-ink' : 'chip-pass') + '">' + (p.cdUsed ? '스킬 쿨타임' : '스킬 준비') + '</span>';
    return h + '</div>';
  }

  // ── 첫 화면 ──────────────────────────────────────────────
  function viewHome() {
    var mode = SETTINGS.mode, count = SETTINGS.count;
    var h = '<div class="home">';
    h += '<header class="home-top"><span class="mark">' + ico('Lantern', '0 0 32 32') + '</span><span class="brand">주막 의적단</span><a class="top-link" href="./intro.html">게임 소개</a></header>';
    h += '<section class="hero">' +
      '<span class="hero-kicker">한 판 20~30분 · 2~4인 · 0원 웹 보드게임</span>' +
      '<h1>주막 <em>의적단</em></h1>' +
      '<p>한 잔 술에 요괴를 잡는 의적들의 숨 막히는 패 굴림. 낼 패는 숨기고, 나무 패 네 가지 자세로 승부를 가린다. 4라운드 뒤 가장 큰 명성을 쌓은 두목이 이긴다.</p>' +
      '<ul class="hero-pills"><li>숨겨 내기 블러핑</li><li>나무 패 0·1·2·3</li><li>직업 4종 · 승급 8갈래</li><li>1인 vs AI · 패스앤플레이</li></ul>' +
      '</section>';
    h += '<section class="panel setup" aria-label="게임 설정">';
    h += '<div class="setup-row"><div class="setup-label"><span class="num">1</span>플레이 방식</div><div class="seg" role="group" aria-label="플레이 방식">' +
      '<button type="button" class="seg-btn" data-act="set-mode" data-v="ai" aria-pressed="' + (mode === 'ai') + '">1인 vs AI<small>혼자서 AI 1~3명과</small></button>' +
      '<button type="button" class="seg-btn" data-act="set-mode" data-v="pass" aria-pressed="' + (mode === 'pass') + '">패스앤플레이<small>한 기기 돌려 쓰기</small></button>' +
      '</div></div>';
    h += '<div class="setup-row"><div class="setup-label"><span class="num">2</span>인원</div><div class="seg seg-4" role="group" aria-label="인원">';
    [2, 3, 4].forEach(function (n) {
      var sub = mode === 'ai' ? ('나 + AI ' + (n - 1)) : (n + '명');
      h += '<button type="button" class="seg-btn" data-act="set-count" data-v="' + n + '" aria-pressed="' + (count === n) + '">' + n + '인<small>' + sub + '</small></button>';
    });
    h += '</div></div>';
    h += '<div class="setup-row"><div class="setup-label"><span class="num">3</span>' + (mode === 'ai' ? '내 직업' : '의적마다 직업') + '<span class="setup-hint">' + (mode === 'ai' ? 'AI는 남은 직업을 하나씩 고릅니다' : '같은 직업은 겹칠 수 없어요') + '</span></div>';
    if (mode === 'ai') {
      h += '<div class="cls-grid" role="group" aria-label="직업 선택">';
      D.classes.forEach(function (c) {
        h += '<button type="button" class="cls-card" style="--c:' + c.color + ';--tint:' + tintOf(c.id) + '" data-act="set-cls" data-v="' + c.id + '" aria-pressed="' + (SETTINGS.cls === c.id) + '">' +
          '<span class="ci">' + clsIcon(c.id) + '</span>' +
          '<span class="cn">' + esc(c.name) + '</span>' +
          '<span class="ct">' + esc(c.tag) + '</span>' +
          '<span class="cs">' + esc(c.skill.name) + ' — ' + esc(c.skill.text) + (c.passive ? '. ' + esc(c.passive) : '') + '</span>' +
          '</button>';
      });
      h += '</div>';
    } else {
      h += '<div class="cls-rows">';
      for (var i = 0; i < count; i++) {
        h += '<div class="cls-row"><span class="who">' + (i + 1) + '번 의적</span><div class="opts">';
        D.classes.forEach(function (c) {
          var sel = SETTINGS.classes[i] === c.id;
          h += '<button type="button" class="cls-opt" style="--c:' + c.color + '" data-act="set-pcls" data-p="' + i + '" data-v="' + c.id + '" aria-pressed="' + sel + '"><i></i>' + esc(c.short) + '</button>';
        });
        h += '</div></div>';
      }
      h += '</div>';
    }
    h += '</div>';
    h += '<div class="home-actions"><button type="button" class="btn btn-go btn-lg btn-block" data-act="start">의적단 결성 — 모험 시작</button>' +
      '<div class="home-sub"><button type="button" class="btn btn-ghost btn-sm" data-act="rules">' + ico('Help') + ' 룰 요약 보기</button></div></div>';
    h += '</section>';
    h += '<div class="home-meta">' +
      '<button type="button" class="tog" data-act="toggle-mute" aria-pressed="' + (!SETTINGS.muted) + '">' + ico(SETTINGS.muted ? 'Mute' : 'Sound') + (SETTINGS.muted ? '효과음 꺼짐' : '효과음 켜짐') + '</button>' +
      '<button type="button" class="tog" data-act="toggle-skip" aria-pressed="' + SETTINGS.skip + '">' + ico('Skip') + (SETTINGS.skip ? '결과 바로 보기 켜짐' : '결과 바로 보기 꺼짐') + '</button>' +
      '</div>';
    if (RECORD.games > 0) {
      h += '<div class="record"><span class="chip chip-red">AI 대전 ' + RECORD.games + '판</span><span class="chip chip-pass">' + RECORD.wins + '승 ' + RECORD.losses + '패</span><span class="chip chip-coin">최고 점수 ' + RECORD.best + '점</span><span class="chip chip-hand">최다 연승 ' + RECORD.bestStreak + '</span></div>';
    } else {
      h += '<div class="record"><span class="chip chip-hand">아직 기록이 없습니다 — 첫 판을 시작해 보세요</span></div>';
    }
    h += '<p class="foot">주막 의적단 · 무료 웹 보드게임 · 가입·서버·광고 없음<br><a href="./intro.html">게임 소개와 규칙 한눈에 보기</a></p>';
    h += '</div>';
    return h;
  }
  function tintOf(cls) {
    return cls === 'tiger' ? '#FBEAE4' : cls === 'cloud' ? '#E2F0EF' : cls === 'merchant' ? '#FBF0DC' : '#E9EDF6';
  }

  // ── 게임 화면 ────────────────────────────────────────────
  function phaseLabel() {
    switch (S.phase) {
      case 'maint': return '정비 단계';
      case 'bid': return S.mode === 'pass' ? '숨겨 내기 · 가림막' : '패 숨겨 내기';
      case 'roll': return '나무 패 굴리는 중';
      case 'battle': return '굴림 · 전투';
      case 'rest': return '휴식';
      default: return '';
    }
  }
  function isActivePlayer(p) {
    if (S.phase === 'maint') { var m = maintActor(); return !!(m && m.id === p.id); }
    if (S.phase === 'bid') { var b = bidActor(); return !!(b && b.id === p.id); }
    if (S.phase === 'battle') return !!(S.battle && S.battle.active === p.id);
    if (S.phase === 'rest') { var r = restActor(); return !!(r && r.id === p.id); }
    return false;
  }

  function topbarHTML() {
    var dots = '';
    for (var i = 0; i < 4; i++) dots += '<i class="' + (i < S.enc ? 'done' : i === S.enc ? 'on' : '') + '"></i>';
    return '<div class="topbar"><div class="topbar-in">' +
      '<button type="button" class="tb-home" data-act="to-title" aria-label="첫 화면으로">' + ico('Home') + '</button>' +
      '<div class="tb-status"><span class="tb-round">' + S.round + '라운드 · 모험 ' + (S.enc + 1) + '/4</span><span class="tb-phase">' + phaseLabel() + '</span></div>' +
      '<span class="tb-dots" aria-hidden="true">' + dots + '</span>' +
      '<span class="tb-sp"></span>' +
      '<button type="button" class="tb-btn" data-act="toggle-skip" aria-pressed="' + SETTINGS.skip + '" aria-label="결과 바로 보기 — 굴림 연출 건너뛰기">' + ico('Skip') + '<span class="lbl">결과 바로</span></button>' +
      '<button type="button" class="tb-btn" data-act="toggle-mute" aria-pressed="' + SETTINGS.muted + '" aria-label="효과음 ' + (SETTINGS.muted ? '켜기' : '끄기') + '">' + ico(SETTINGS.muted ? 'Mute' : 'Sound') + '</button>' +
      '<button type="button" class="tb-btn" data-act="rules" aria-label="룰 요약">' + ico('Help') + '</button>' +
      '</div></div>';
  }

  function questsHTML() {
    var h = '<div class="quests" aria-label="공개 임무">';
    S.quests.forEach(function (qid) {
      var q = QUESTS[qid];
      h += '<span class="quest-chip">' + ico('Quest') + '<span><b>' + esc(q.name) + '</b> · ' + esc(q.desc) + ' <b>+' + q.pts + '점</b></span></span>';
    });
    return h + '</div>';
  }

  function ecardHTML() {
    var e = S.enc_, c = e.card;
    var isItem = e.isPrize;
    var kindName = isItem ? '비책 카드' : c.kind;
    var cls = 'panel ecard' + (isItem ? ' is-item' : (c.kind === '사건' ? ' is-event' : ''));
    var iconName = isItem ? 'Item' : (c.kind === '사건' ? 'Event' : 'Monster');
    var h = '<section class="' + cls + '" aria-label="이번 목표 카드">';
    h += '<div class="ecard-top"><span class="ecard-kind">' + ico(iconName) + kindName + '</span>' + (isItem ? '<span class="chip chip-pass">1회 사용 가능</span>' : '<span class="chip chip-hand">요괴 · 사건</span>') + '<span class="ecard-no">' + S.round + '라운드 · 모험 ' + (S.enc + 1) + '/4</span></div>';
    h += '<h2 class="ecard-name">' + esc(c.name) + '</h2>';
    if (!isItem) h += '<p class="ecard-flavor">' + esc(c.flavor) + '</p>';
    h += '<div class="ecard-rw">';
    if (isItem) {
      h += '<div class="rw rw-1"><span class="medal">1등</span><span class="rw-line"><b>독식</b> — 비책 「' + esc(c.name) + '」(' + c.vp + '점) + <b>라운드 징표</b>(' + S.round + '점) <small>2등 보상 없음</small></span></div>';
      h += '<div class="rw"><span class="medal">효과</span><span class="rw-line">' + esc(c.text) + ' <small>획득 후 전투·휴식 때 1회</small></span></div>';
    } else {
      h += '<div class="rw rw-1"><span class="medal">1등</span><span class="rw-line"><b>카드 획득</b>(' + c.vp + '점)' + (c.first.coin ? ' · 엽전 +' + c.first.coin : '') + (c.first.pass ? ' · 마패 +' + c.first.pass : '') + ' · <b>선공 마커</b></span></div>';
      h += '<div class="rw rw-2"><span class="medal">2등</span><span class="rw-line">' + (c.second.coin ? '엽전 +' + c.second.coin : '') + (c.second.coin && c.second.pass ? ' · ' : '') + (c.second.pass ? '마패 +' + c.second.pass : '') + ' <small>카드 없음</small></span></div>';
    }
    h += '</div></section>';
    return h;
  }

  function bidHandInner(p) {
    var k = clamp(UI.bidSel, 0, p.hand);
    var h = '<div class="hand-box"><div class="tiles" role="group" aria-label="손에 든 나무 패 — 누르면 낼 패로 선택">';
    for (var i = 0; i < p.hand; i++) {
      h += '<button type="button" class="tile back' + (i < k ? ' sel' : '') + '" data-act="bid-tile" data-i="' + i + '" aria-pressed="' + (i < k) + '" aria-label="' + (i + 1) + '번째 패 — ' + (i < k ? '낼 패로 선택됨' : '손에 둠') + '">' +
        tileStageHTML(0) + '<span class="tile-num">' + (i < k ? '낼 패' : '대기') + '</span></button>';
    }
    h += '</div><div class="hand-meta"><span class="big">' + k + '<span style="font-size:14px;font-weight:800"> / ' + p.hand + '개</span></span><span class="sm">' + (k === 0 ? '빈손 — 이번 판에 낼 패 없음' : '패 ' + k + '개를 숨겨 냅니다') + '</span></div></div>';
    return h;
  }

  function actMaint() {
    var p = maintActor();
    if (!p) return '';
    var cl = clsOf(p);
    if (p.isAI) {
      return '<section class="panel act"><div class="act-head"><span class="act-who" style="--c:' + p.color + '"><span class="pdot"></span>' + esc(p.name) + ' 정비</span></div><p class="act-sub" style="margin-top:10px"><span class="rollnote">' + esc(p.name) + '가 정비 중</span></p></section>';
    }
    var h = '<section class="panel act" aria-live="polite">';
    h += '<div class="act-head"><span class="act-who" style="--c:' + p.color + '"><span class="pdot"></span>' + esc(p.name) + ' 정비</span><span class="chip chip-red">' + S.round + '라운드</span></div>';
    h += '<p class="act-sub">이번 정비에 받은 것 — <b>엽전 +1 · 마패 +2 · 비책 1장</b>. 쓴 패를 모두 손으로 되찾았고 스킬 쿨타임도 풀렸습니다. <b>승급과 단련 중 하나만</b> 할 수 있습니다.</p>';
    h += chipsHTML(p);
    if (UI.promoOpen) {
      h += '<div class="promo-opts">';
      cl.promos.forEach(function (pr) {
        h += '<button type="button" class="promo-opt" style="--c:' + p.color + '" data-act="maint-promo" data-v="' + pr.id + '"><span class="pn">' + esc(pr.name) + '<span class="vp">' + pr.vp + '점</span></span><span class="pt">' + esc(pr.text) + '</span></button>';
      });
      h += '</div><button type="button" class="btn btn-quiet btn-block" data-act="maint-cancel" style="margin-top:8px">돌아가기</button>';
    } else {
      var canP = maintCanPromo(p), canT = maintCanTrain(p);
      var nextT = p.trained < D.trainSlots.length ? D.trainSlots[p.trained] : 0;
      h += '<div class="act-btns">';
      h += '<button type="button" class="btn btn-primary btn-col" data-act="maint-promo-open" ' + (canP ? '' : 'disabled') + '><b>승급 (2차 전직)</b><small>엽전 2 + 마패 3 → 두 갈래 중 하나 · 4~5점</small></button>';
      h += '<button type="button" class="btn btn-teal btn-col" data-act="maint-train" ' + (canT ? '' : 'disabled') + '><b>단련 ' + (p.trained + 1) + '단계</b><small>엽전 2 → 대기 패 1개를 손으로 · +' + nextT + '점</small></button>';
      h += '<button type="button" class="btn btn-ghost btn-col span-2" data-act="maint-skip"><b>건너뛰기</b><small>재화를 아껴 둡니다</small></button>';
      h += '</div>';
      var notes = [];
      if (p.promo) notes.push('이미 승급을 마쳤습니다 (' + esc(promoOf(p).name) + ').');
      else if (!canP) notes.push('승급에는 엽전 2 + 마패 3이 필요합니다 (지금 엽전 ' + p.coin + ' · 마패 ' + p.pass + ').');
      if (!canT) notes.push(p.trained >= D.trainSlots.length ? '단련 칸을 모두 채웠습니다.' : '단련에는 엽전 2가 필요합니다 (지금 엽전 ' + p.coin + ').');
      if (notes.length) h += '<p class="act-note">' + notes.join(' ') + '</p>';
    }
    return h + '</section>';
  }

  function actBid() {
    if (S.mode === 'pass') {
      return '<section class="panel act"><div class="act-head"><span class="act-who"><span class="pdot" style="background:' + COLORS[0] + '"></span>패 숨겨 내기</span></div><p class="act-sub">한 사람씩 가림막 화면에서 자기 패만 보고 낼 패를 숨깁니다. 모두 고르면 <b>동시에 공개</b>합니다.</p></section>';
    }
    var p = S.players[S.human];
    var k = clamp(UI.bidSel, 0, p.hand);
    var cl = clsOf(p);
    var h = '<section class="panel act" aria-live="polite">';
    h += '<div class="act-head"><span class="act-who" style="--c:' + p.color + '"><span class="pdot"></span>' + esc(p.name) + ' — 패 숨겨 내기</span></div>';
    h += '<p class="act-sub">목표와 보상을 보고 손에 든 나무 패 중 <b>몇 개를 낼지</b> 숨겨서 고릅니다. <b>0개(빈손)</b>도 가능 — 이번 판을 포기하고 패를 아끼는 블러핑입니다. 공개는 모두 동시에!</p>';
    h += chipsHTML(p);
    h += bidHandInner(p);
    h += '<div class="act-btns" style="margin-top:12px">';
    h += '<button type="button" class="btn btn-primary btn-col" data-act="bid-submit"><b>숨겨 내기</b><small>패 ' + k + '개 — AI와 동시 공개</small></button>';
    h += '<button type="button" class="btn btn-ghost btn-col" data-act="bid-zero" ' + (k === 0 ? 'disabled' : '') + '><b>빈손으로 두기</b><small>0개 — 패 아끼기</small></button>';
    h += '</div>';
    h += '<p class="act-note">직업 스킬 「' + esc(cl.skill.name) + '」 — ' + esc(cl.skill.text) + (cl.passive ? '. ' + esc(cl.passive) : '') + '. 낸 패는 휴식 때 휴식칸으로 가고, 다음 라운드 정비에 돌아옵니다.</p>';
    return h + '</section>';
  }

  function bannerHTML() {
    var res = S.result; if (!res) return '';
    var ok = res.firsts.length > 0;
    var h = '<div class="banner' + (ok ? '' : ' is-none') + '" role="status"><span class="bi">' + ico(ok ? 'Crown' : 'Lantern') + '</span><div class="bl">';
    if (ok) {
      h += '<span><b>' + esc(res.cardName) + '</b> 판정</span>';
      res.lines.forEach(function (l) { h += '<span>' + l + '</span>'; });
    } else {
      h += '<span><b>' + esc(res.cardName) + '</b></span><span>' + esc(res.note) + '</span>';
    }
    (res.ties || []).forEach(function (t) { h += '<span class="tie">' + esc(t.text) + '</span>'; });
    return h + '</div></div>';
  }

  function battleRowsHTML() {
    var rolling = S.phase === 'roll';
    var maxTotal = -1;
    S.players.forEach(function (p) { if (p.tiles.length && !rolling) maxTotal = Math.max(maxTotal, powerOf(p)); });
    var h = '<div class="btable" aria-label="전투 테이블">';
    S.bidUI.order.forEach(function (pid) {
      var p = S.players[pid];
      var isTurn = S.phase === 'battle' && S.battle && S.battle.active === p.id;
      var tot = rolling ? null : powerOf(p);
      var cls = 'brow' + (isTurn ? ' is-turn' : '') + (p.passed && p.bid > 0 && S.phase === 'battle' ? ' is-passed' : '');
      h += '<div class="' + cls + '" style="--c:' + p.color + '">';
      h += '<div class="brow-top"><span class="brow-name"><span class="pdot"></span>' + esc(p.name) + '<span class="cls">' + esc(clsOf(p).short) + '</span></span>';
      if (rolling) h += '<span class="brow-total"><span class="rollnote">굴리는 중</span></span>';
      else h += '<span class="brow-total' + (tot === maxTotal && tot > 0 ? ' is-lead' : '') + '">전투력 <b>' + tot + '</b></span>';
      h += '</div>';
      var tags = '';
      if (isTurn) tags += '<span class="tag tag-turn">차례</span>';
      if (p.bid === 0) tags += '<span class="tag tag-empty">빈손</span>';
      else if (p.passed && S.phase === 'battle') tags += '<span class="tag tag-pass">패스</span>';
      if (p.bonus > 0) tags += '<span class="tag tag-bonus">보정 +' + p.bonus + '</span>';
      if (p.penalty > 0) tags += '<span class="tag tag-pen">감점 -' + p.penalty + '</span>';
      var mercN = 0; p.tiles.forEach(function (t) { if (t.merc) mercN++; });
      if (mercN) tags += '<span class="tag">용병 ' + mercN + '</span>';
      if (tags) h += '<div class="brow-tags">' + tags + '</div>';
      if (p.bid === 0) {
        h += '<div class="tiles-empty" style="padding:8px 10px;font-size:12.5px">낸 패 없음 — 빈손 블러핑</div>';
      } else {
        h += '<div class="brow-tiles">';
        var pick = (isTurn && !p.isAI && UI.pick) ? UI.pick : null;
        var pickElig = null;
        if (pick) {
          if (pick.type === 'skill') { var si = skillInfo(p); pickElig = si ? si.elig : []; }
          else if (pick.type === 'reroll') { pickElig = p.tiles.map(function (_, i) { return i; }); }
          else if (pick.type === 'item') {
            var uidItem = null; p.items.forEach(function (it) { if (it.uid === pick.uid) uidItem = it; });
            if (uidItem) { var req = ITEM_TARGET[ITEMS[uidItem.cid].op]; pickElig = req === 'zero' ? zeroIdx(p) : p.tiles.map(function (_, i) { return i; }); }
          }
        }
        p.tiles.forEach(function (t, i) {
          var o = { rolling: rolling };
          if (UI.fx && UI.fx.pid === p.id && UI.fx.idx === i) o.pop = true;
          if (pickElig && pickElig.indexOf(i) >= 0) o.pickable = true;
          else if (pickElig) o.dim = true;
          h += tileHTML(t, i, o);
        });
        h += '</div>';
      }
      h += '</div>';
    });
    return h + '</div>';
  }

  function pickHintHTML(p) {
    var pick = UI.pick; if (!pick) return '';
    var txt = pick.type === 'skill' ? '직업 스킬을 쓸 패를 하나 고르세요.' : pick.type === 'reroll' ? '재굴림할 패를 하나 고르세요.' : '비책 효과를 받을 패를 하나 고르세요.';
    return '<div class="act-row" style="margin-top:10px"><span class="chip chip-red">' + txt + '</span><button type="button" class="btn btn-ghost btn-sm" data-act="b-cancel">취소</button></div>';
  }

  function battleControlsHTML(p) {
    var si = skillInfo(p);
    var canHire = !p.mercUsed && canPay(p);
    var canReroll = canPay(p);
    var items = p.items.filter(function (it) { return !it.used && useTime(ITEMS[it.cid]) === 'battle'; });
    var cl = clsOf(p);
    var h = '<div style="margin-top:12px">';
    h += chipsHTML(p);
    if (UI.pick) {
      h += pickHintHTML(p);
      h += '</div>';
      return h;
    }
    var skillDisabled = !si;
    var skillSmall = cl.skill.kind !== 'battle' ? '보조 스킬 — 휴식 때 씁니다' : (p.cdUsed ? '쿨타임 — 다음 라운드 정비에 풀림' : (si ? ('보정 가능한 패 ' + si.elig.length + '개') : '지금은 쓸 패가 없음'));
    h += '<div class="act-btns">';
    h += '<button type="button" class="btn btn-primary btn-col" data-act="b-skill" ' + (skillDisabled ? 'disabled' : '') + '><b>' + esc(cl.skill.name) + (promoOf(p) ? ' +' : '') + '</b><small>' + esc(skillSmall) + '</small></button>';
    h += '<button type="button" class="btn btn-teal btn-col" data-act="b-hire" ' + (canHire ? '' : 'disabled') + '><b>용병 고용 · 재화 1</b><small>' + (p.mercUsed ? '이미 고용함 (판마다 1명)' : (canPay(p) ? '패 1개 추가로 굴림' : '낼 재화가 없음')) + '</small></button>';
    h += '<button type="button" class="btn btn-ghost btn-col span-2" data-act="b-reroll" ' + (canReroll && p.tiles.length ? '' : 'disabled') + '><b>내 패 1개 재굴림 · 재화 1</b><small>' + (canReroll ? '마패를 먼저 내고, 없으면 엽전' : '낼 재화가 없음') + '</small></button>';
    h += '</div>';
    if (items.length) {
      h += '<div class="act-list">';
      items.forEach(function (it) {
        var c = ITEMS[it.cid];
        h += '<div class="act-li"><div class="grow"><div class="nm">' + esc(c.name) + ' <span class="chip chip-ink" style="min-height:20px;font-size:11px;padding:0 6px">' + c.vp + '점</span></div><div class="ds">' + esc(c.text) + '</div></div>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="b-item" data-uid="' + it.uid + '">사용</button></div>';
      });
      h += '</div>';
    } else {
      h += '<p class="act-note">지금 쓸 수 있는 전투 비책이 없습니다.</p>';
    }
    h += '<div class="act-btns" style="margin-top:10px"><button type="button" class="btn btn-ghost btn-lg btn-col span-2" data-act="b-pass" style="border-color:var(--ink-3);color:var(--ink)"><b>패스 — 이번 판 마치기</b><small>한 번 패스하면 이번 판 행동이 끝납니다</small></button></div>';
    h += '</div>';
    return h;
  }

  function actBattle() {
    var h = '<section class="panel act" aria-live="polite">';
    h += '<div class="act-head"><span class="act-who">나무 패 굴림 · 전투</span><span class="chip chip-hand">' + esc(S.enc_.card.name) + '</span></div>';
    h += '<p class="act-sub">낸 패를 모두 굴려 합산했습니다. 패를 낸 사람만 선공부터 차례로 <b>한 가지 행동</b>을 합니다. 모두 패스하면 1·2등 판정!</p>';
    h += battleRowsHTML();
    if (S.battle && S.battle.active !== null && S.battle.active !== undefined) {
      var p = S.players[S.battle.active];
      if (p.isAI) {
        h += '<p class="act-sub" style="margin:12px 0 0"><span class="rollnote">' + esc(p.name) + ' 차례 — 생각 중</span></p>';
      } else {
        h += '<div class="act-head" style="margin-top:14px"><span class="act-who" style="--c:' + p.color + '"><span class="pdot"></span>' + esc(p.name) + ' 차례</span></div>';
        h += battleControlsHTML(p);
      }
    }
    return h + '</section>';
  }

  function actRoll() {
    return '<section class="panel act"><div class="act-head"><span class="act-who">나무 패 굴리는 중</span></div>' +
      '<p class="act-sub"><span class="rollnote">패를 공개했습니다 — 0 빈 면 · 1 그림 면 · 2 비스듬 · 3 똑바로</span></p>' + battleRowsHTML() + '</section>';
  }

  function actRest() {
    var h = '';
    if (S.result) h += bannerHTML();
    var p = restActor();
    if (!p) return h ? '<section class="panel act">' + h + '</section>' : '';
    h += '<section class="panel act" aria-live="polite">';
    if (p.isAI) {
      h += '<div class="act-head"><span class="act-who" style="--c:' + p.color + '"><span class="pdot"></span>' + esc(p.name) + ' 휴식</span></div><p class="act-sub" style="margin-top:10px"><span class="rollnote">' + esc(p.name) + '가 휴식 중</span></p>';
      return h + '</section>';
    }
    var cl = clsOf(p);
    var rsi = restSkillInfo(p);
    var restItems = p.items.filter(function (it) { return !it.used && useTime(ITEMS[it.cid]) === 'rest'; });
    h += '<div class="act-head"><span class="act-who" style="--c:' + p.color + '"><span class="pdot"></span>' + esc(p.name) + ' 휴식</span><span class="chip chip-red">' + S.round + '라운드 · 모험 ' + (S.enc + 1) + '/4 뒤</span></div>';
    h += '<p class="act-sub">낸 패는 휴식칸으로 갔고 용병은 반납했습니다. <b>재화 1</b>로 쓴 패를 한 개씩 되찾을 수 있고, 안 되찾은 패는 다음 라운드 정비에 돌아옵니다.</p>';
    h += chipsHTML(p);
    if (cl.skill.kind === 'rest') {
      h += '<div class="act-list">';
      h += '<div class="act-li' + (rsi ? '' : ' is-used') + '"><div class="grow"><div class="nm">보조 스킬 「' + esc(cl.skill.name) + '」' + (promoOf(p) ? ' · ' + esc(promoOf(p).name) : '') + '</div><div class="ds">' + (rsi ? ('엽전 +' + rsi.coin + ', 마패 +' + rsi.pass + (rsi.free ? ' · 쓴 패 ' + rsi.free + '개 무료 회수' : '') + ' — 라운드에 한 번') : '이미 썼거나 쓸 수 없습니다 (쿨타임)') + '</div></div>' +
        '<button type="button" class="btn btn-teal btn-sm" data-act="r-skill" ' + (rsi ? '' : 'disabled') + '>사용</button></div>';
      h += '</div>';
    }
    var recoverDisabled = !(p.restTiles > 0 && canPay(p));
    h += '<div class="act-list">';
    h += '<div class="act-li' + (p.restTiles > 0 ? '' : ' is-used') + '"><div class="grow"><div class="nm">쓴 패 되찾기 · 재화 1</div><div class="ds">휴식칸에 쓴 패 ' + p.restTiles + '개 — ' + (p.restTiles > 0 ? (canPay(p) ? '재화 1(마패 먼저)로 1개를 손으로' : '낼 재화가 없습니다') : '되찾을 패가 없습니다') + '</div></div>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-act="r-recover" ' + (recoverDisabled ? 'disabled' : '') + '>되찾기</button></div>';
    h += '</div>';
    if (restItems.length) {
      h += '<div class="act-list">';
      restItems.forEach(function (it) {
        var c = ITEMS[it.cid];
        var blocked = itemNeedsRecover(c) && p.restTiles <= 0;
        h += '<div class="act-li' + (blocked ? ' is-used' : '') + '"><div class="grow"><div class="nm">' + esc(c.name) + ' <span class="chip chip-ink" style="min-height:20px;font-size:11px;padding:0 6px">' + c.vp + '점</span></div><div class="ds">' + esc(c.text) + (blocked ? ' — 되찾을 패가 없어 지금은 못 씁니다' : '') + '</div></div>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-act="r-item" data-uid="' + it.uid + '" ' + (blocked ? 'disabled' : '') + '>사용</button></div>';
      });
      h += '</div>';
    }
    h += '<div class="act-btns" style="margin-top:12px"><button type="button" class="btn btn-primary btn-lg btn-col span-2" data-act="r-end"><b>휴식 마치기</b><small>' + (S.enc < 3 ? '다음 모험으로' : (S.round < 4 ? '다음 라운드 정비로' : '최종 점수 발표')) + '</small></button></div>';
    return h + '</section>';
  }

  function plistHTML() {
    var h = '<section class="panel"><div class="panel-h"><span class="dot"></span>의적단 현황<span style="margin-left:auto;font-weight:700;color:var(--ink-3);font-size:12px">현재 점수</span></div><div class="plist" style="padding:12px">';
    S.players.forEach(function (p) {
      var sc = scoreOf(p);
      var act = isActivePlayer(p);
      h += '<div class="pcard' + (p.id === S.human && S.mode === 'ai' ? ' is-me' : '') + (act ? ' is-turn' : '') + '" style="--c:' + p.color + '">';
      h += '<div class="pcard-top"><span class="pdot"></span><span class="pcard-name">' + esc(p.name) + '</span></div>';
      h += '<div class="pcard-cls">' + clsIcon(p.cls) + '<span>' + esc(clsOf(p).name) + (p.promo ? ' → ' + esc(promoOf(p).name) : '') + '</span></div>';
      h += '<div class="pcard-chips">' +
        '<span class="chip chip-coin">엽전 ' + p.coin + '</span>' +
        '<span class="chip chip-pass">마패 ' + p.pass + '</span>' +
        '<span class="chip chip-hand">손 패 ' + p.hand + '</span>' +
        (p.restTiles > 0 ? '<span class="chip chip-ink">쓴 패 ' + p.restTiles + '</span>' : '') +
        (p.trained > 0 ? '<span class="chip chip-ink">단련 ' + p.trained + '/3</span>' : '') +
        '<span class="chip ' + (p.cdUsed ? 'chip-ink' : 'chip-pass') + '">' + (p.cdUsed ? '쿨타임' : '스킬 준비') + '</span>' +
        '</div>';
      h += '<div class="pcard-foot">' + (S.first === p.id ? '<span class="chip chip-red" style="min-height:20px;font-size:11px;padding:0 6px">선공</span>' : '') +
        '<span>카드 ' + p.trophies.length + ' · 비책 ' + p.items.length + '</span><span class="pcard-pts"><b>' + sc.total + '</b>점</span></div>';
      h += '</div>';
    });
    return h + '</div></section>';
  }

  function logHTML() {
    var items = S.log.slice().reverse().map(function (l) {
      return '<li class="' + (l.kind === 'rnd' ? 'rnd' : '') + '"><span class="n">R' + l.r + '·' + l.e + '</span>' + l.msg + '</li>';
    }).join('');
    return '<details class="panel logbox"' + (SETTINGS.logOpen ? ' open' : '') + '>' +
      '<summary data-act="log-toggle"><svg class="caret" viewBox="0 0 24 24" aria-hidden="true"><use href="#symCaret"/></svg>진행 로그<span class="cnt">' + S.log.length + '줄</span></summary>' +
      '<div class="loglist">' + items + '</div></details>';
  }

  function viewGame() {
    var h = topbarHTML();
    h += '<div class="wrap"><div class="layout"><div class="col">';
    h += questsHTML();
    if (S.enc_) h += ecardHTML();
    if (S.phase === 'maint') h += actMaint();
    else if (S.phase === 'bid') h += actBid();
    else if (S.phase === 'roll') h += actRoll();
    else if (S.phase === 'battle') h += actBattle();
    else if (S.phase === 'rest') h += actRest();
    h += '</div><div class="col">' + plistHTML() + logHTML() + '</div></div></div>';
    return h;
  }

  // ── 가림막(패스앤플레이) ─────────────────────────────────
  function curtainHTML() {
    var ui = S.bidUI;
    var h = '<div class="curtain" role="dialog" aria-modal="true" aria-label="가림막 — 다른 사람은 보지 마세요">';
    var who = S.players[ui.order[Math.min(ui.pos, ui.order.length - 1)]];
    if (ui.step === 3) {
      h += '<div class="curtain-in"><span class="curtain-kicker">패스앤플레이 · 전원 완료</span><span class="curtain-title">모두 냈습니다</span><span class="curtain-sub">이제 동시에 공개합니다. 가림막을 걷고 다 같이 결과를 봅시다.</span>' +
        '<div class="curtain-btns"><button type="button" class="btn btn-go btn-lg" data-act="curtain-reveal">동시에 공개</button></div></div>';
    } else if (ui.step === 2) {
      h += '<div class="curtain-in"><span class="curtain-kicker">패스앤플레이 · ' + (ui.pos + 1) + ' / ' + ui.order.length + '</span><span class="curtain-title">' + esc(who.name) + ', 준비됐나요?</span><span class="curtain-sub">주변에 다른 사람이 없는지 확인한 뒤 내 패를 보세요.</span>' +
        '<div class="curtain-btns"><button type="button" class="btn btn-go btn-lg" data-act="curtain-peek">내 패 보기</button></div></div>';
    } else if (ui.step === 0) {
      h += '<div class="curtain-in"><span class="curtain-kicker">' + esc(who.name) + ' · 패 숨겨 내기</span><div class="curtain-hand">' +
        '<p class="act-sub" style="margin:0 0 10px">낼 패를 고르세요. <b>0개(빈손)</b>도 가능합니다. 고른 뒤 <b>숨겨 내기</b>를 누르면 다음 사람에게 넘어갑니다.</p>' +
        bidHandInner(who) +
        '<div class="act-btns" style="margin-top:12px"><button type="button" class="btn btn-primary btn-col" data-act="bid-submit"><b>숨겨 내기</b><small>패 ' + clamp(UI.bidSel, 0, who.hand) + '개 — 비공개</small></button>' +
        '<button type="button" class="btn btn-ghost btn-col" data-act="bid-zero" ' + (UI.bidSel === 0 ? 'disabled' : '') + '><b>빈손으로 두기</b><small>0개 — 패 아끼기</small></button></div>' +
        '</div></div>';
    } else {
      h += '<div class="curtain-in"><span class="curtain-kicker">패스앤플레이 · ' + (ui.pos + 1) + ' / ' + ui.order.length + '</span><span class="curtain-title">' + esc(who.name) + ' 차례</span><span class="curtain-sub">다른 사람은 화면을 보지 마세요. 기기를 ' + esc(who.name) + '에게 넘겨주세요.</span>' +
        '<div class="curtain-btns"><button type="button" class="btn btn-go btn-lg" data-act="curtain-next">다음 사람에게 넘기기</button></div></div>';
    }
    return h + '</div>';
  }

  // ── 모달 ────────────────────────────────────────────────
  function rulesHTML() {
    return '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="rules-title"><div class="modal-in">' +
      '<div class="modal-head"><h3 id="rules-title">주막 의적단 — 룰 요약</h3><button type="button" class="modal-x" data-act="close-modal" aria-label="닫기">×</button></div>' +
      '<div class="rules">' +
      '<h4>한 줄 요약</h4><p>4라운드 동안 <b>정비 → 모험 4번</b>을 되풀이합니다. 모험마다 손에 든 나무 패를 <b>몇 개 낼지 숨겨서(0개 빈손도 가능)</b> 동시에 공개하고, 굴린 패의 합으로 1·2등을 가립니다. 가장 큰 명성을 쌓은 두목이 우승!</p>' +
      '<h4>나무 패 굴림 (패 1개 결과)</h4><ul>' +
      '<li><b>0점</b> — 빈 면이 위로 누움 (약 25%)</li>' +
      '<li><b>1점</b> — 그림 면이 위로 누움 (약 40%)</li>' +
      '<li><b>2점</b> — 비스듬히 섬 (약 23%)</li>' +
      '<li><b>3점</b> — 똑바로 섬 (약 12%)</li></ul><p>패 1개 기대값은 1.22점. 그래서 패를 많이 낼수록 강하지만, 그만큼 다음 모험에 쓸 패가 줄어듭니다.</p>' +
      '<h4>I. 정비 단계 (라운드 시작)</h4><ul>' +
      '<li>쓴 패 전부 손으로 회수, 스킬 쿨타임 해제</li>' +
      '<li>전원 <b>엽전 1 + 마패 2 + 비책 1장</b> 지급</li>' +
      '<li>선택 행동 <b>하나만</b> — <b>승급</b>(엽전 2 + 마패 3 → 두 갈래 중 하나, 4~5점 + 강화 효과. 판당 한 번) 또는 <b>단련</b>(엽전 2 → 대기 패 1개를 손으로, 단련 1·2·3단계 = 1·2·3점)</li>' +
      '<li>손 패는 기본 3개(매 명궁 4개) + 단련한 만큼</li></ul>' +
      '<h4>II. 모험 단계 (라운드마다 4번 — 요괴·사건 3장 + 비책 카드 1장)</h4>' +
      '<p><b>1) 패 숨겨 내기</b> — 목표 카드와 보상을 보고 낼 패 수(0개 가능)를 숨겨 정해 동시에 공개.</p>' +
      '<p><b>2) 굴림과 전투</b> — 낸 패를 모두 굴려 합산. 패를 1개 이상 낸 사람만 선공부터 차례로 <b>한 가지 행동</b>을 고릅니다: 직업 스킬(라운드에 1번) / 용병 고용(재화 1 → 패 1개 추가 굴림, 판마다 1명) / 내 패 1개 재굴림(재화 1) / 전투 비책 사용 / 패스(이번 판 제외). 모두 패스하면 판정.</p>' +
      '<p><b>판정</b> — 빈손과 최종 0점은 보상에서 빠집니다. 가장 높은 전투력이 1등, 다음이 2등. 요괴·사건은 1등이 카드(승점) + 보너스 재화 + <b>선공 마커</b>, 2등은 재화 보상. <b>비책 카드는 1등 독식</b>(비책 카드 + 라운드 징표).</p>' +
      '<p><b>동점</b> — 동점자는 사용한 패 전부를 스킬 없이 단판 재굴림해 합이 높은 쪽이 승리. 단, <b>매 명궁</b>은 동점 우선권으로 바로 앞섭니다. 그래도 같으면 공동 순위.</p>' +
      '<p><b>3) 휴식</b> — 낸 패는 휴식칸으로, 용병은 반납. 자기 차례에 원하는 만큼: 보조 스킬(라운드에 1번) / 재화 1로 쓴 패 1개 회수 / 보조 비책 사용. 안 되찾은 패는 다음 라운드 정비에 돌아옵니다.</p>' +
      '<h4>재화 지불 규칙</h4><p>전투·휴식에서 쓰는 <b>재화 1개</b>는 <b>마패를 먼저</b> 내고, 마패가 없으면 엽전을 냅니다(엽전은 승급·단련에 쓰이니까요). 승급·단련은 정해진 대로 엽전과 마패를 따로 냅니다.</p>' +
      '<h4>직업 4종 (스킬 쿨타임 1라운드)</h4><ul>' +
      '<li><b>호랑이 무사</b> — 전투 스킬 「호령」: 내 패 1개 전투력 +1(최대 4)</li>' +
      '<li><b>구름 도사</b> — 전투 스킬 「구름 발걸」: 0점이 나온 내 패 1개를 즉시 재굴림</li>' +
      '<li><b>엽전 상인</b> — 보조 스킬 「흥정」(휴식): 엽전 +1, 마패 +1</li>' +
      '<li><b>매 명궁</b> — 패시브: 전용 보조 패 1개 추가(손 패 4개), 동점 재대결 우선 승리 / 전투 스킬 「매의 눈」: 0점 패 1개를 1점으로 보정</li></ul>' +
      '<h4>게임 종료와 점수</h4><ul>' +
      '<li>승급 점수 + 단련 완료 칸(1·2·3점) + 요괴·사건 카드 + 획득 비책 카드 + 라운드 징표(1~4점) + 남은 재화 3개당 1점 + 공개 임무 2장 달성 점수</li>' +
      '<li>비책 카드 점수는 사용 여부와 상관없이 획득한 카드 모두 셉니다.</li>' +
      '<li>동점이면 ① 남은 재화가 많은 쪽 ② 요괴·사건 카드가 많은 쪽이 앞섭니다.</li></ul>' +
      '<h4>패스앤플레이</h4><p>한 기기를 돌려 씁니다. 패 숨겨 내기 차례마다 가림막 화면이 뜨고, [다음 사람에게 넘기기] → [내 패 보기]를 눌러야만 자기 패가 보입니다.</p>' +
      '</div></div></div>';
  }

  function quitModalHTML() {
    return '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="quit-title"><div class="modal-in" style="max-width:420px">' +
      '<div class="modal-head"><h3 id="quit-title">첫 화면으로 돌아갈까요?</h3><button type="button" class="modal-x" data-act="close-modal" aria-label="닫기">×</button></div>' +
      '<p style="font-size:14px;color:var(--ink-2);line-height:1.6">진행 중인 판은 사라집니다. 기록에 저장되지 않습니다.</p>' +
      '<div class="final-actions"><button type="button" class="btn btn-ghost btn-lg" data-act="close-modal">계속하기</button><button type="button" class="btn btn-primary btn-lg" data-act="quit-yes">첫 화면으로</button></div>' +
      '</div></div>';
  }

  function viewOverlays() {
    var h = '';
    if (S && S.mode === 'pass' && S.phase === 'bid' && S.bidUI) h += curtainHTML();
    if (UI.modal === 'rules') h += rulesHTML();
    if (UI.modal === 'quit') h += quitModalHTML();
    return h;
  }

  // ── 최종 점수표 ──────────────────────────────────────────
  function viewFinal() {
    var rows = S.final.rows;
    var top = rows[0];
    var h = '<div class="wrap"><div style="padding-top:16px">';
    h += '<div class="final-hero"><span class="crown">' + ico('Crown') + '</span><div>' +
      '<div class="fh-t">주막 의적단 최종 우승</div>' +
      '<div class="fh-n">' + esc(top.p.name) + ' — ' + top.sc.total + '점</div>' +
      '<div class="fh-s">' + esc(clsOf(top.p).name) + (top.p.promo ? ' → ' + esc(promoOf(top.p).name) : '') + (S.mode === 'ai' ? (top.p.id === S.human ? ' · 나의 승리!' : ' · 아쉽게 패배') : '') + '</div></div></div>';
    h += '<div class="score-scroll"><table class="score"><thead><tr><th>항목</th>';
    rows.forEach(function (r) { h += '<th>' + esc(r.p.name) + '</th>'; });
    h += '</tr></thead><tbody>';
    h += '<tr class="total"><td>순위 · 직업</td>';
    rows.forEach(function (r, i) {
      var tie = i > 0 && r.sc.total === rows[i - 1].sc.total;
      h += '<td' + (i === 0 ? ' class="is-win"' : '') + '><span class="rank">' + (i + 1) + '</span>' + esc(clsOf(r.p).name) + (r.p.promo ? ' → ' + esc(promoOf(r.p).name) : '') + (tie ? '<span class="ftie">동점</span>' : '') + '</td>';
    });
    h += '</tr>';
    function row(label, fn, total) {
      var s = total ? '<tr class="total">' : '<tr>';
      s += '<td>' + label + '</td>';
      rows.forEach(function (r, i) {
        var v = fn(r);
        var cls = i === 0 ? ' class="is-win"' : ((v === 0 || v === '0') ? ' class="zero"' : '');
        s += '<td' + cls + '>' + (total ? '<b>' + v + '</b>' : v) + '</td>';
      });
      return s + '</tr>';
    }
    h += row('승급 점수', function (r) { return r.sc.promo ? r.sc.promo + ' <small>(' + esc(r.sc.promoName) + ')</small>' : 0; });
    h += row('단련 완료', function (r) { return r.sc.training; });
    h += row('요괴·사건 카드', function (r) { return r.sc.monsterVp; });
    h += row('비책 카드', function (r) { return r.sc.itemVp; });
    h += row('라운드 징표', function (r) { return r.sc.tokenVp; });
    h += row('남은 재화', function (r) { return r.sc.money + '개 <small>→ ' + r.sc.moneyVp + '점</small>'; });
    h += row('공개 임무', function (r) { return r.sc.questVp; });
    h += row('합계', function (r) { return r.sc.total + '점'; }, true);
    h += '</tbody></table></div>';
    var tieNotes = [];
    for (var i = 1; i < rows.length; i++) {
      if (rows[i].sc.total === rows[i - 1].sc.total) {
        var a = rows[i - 1], b = rows[i];
        var why = a.sc.money !== b.sc.money ? ('남은 재화 ' + b.sc.money + '개 < ' + a.sc.money + '개') : (a.p.trophies.length !== b.p.trophies.length ? ('요괴·사건 카드 ' + b.p.trophies.length + '장 < ' + a.p.trophies.length + '장') : '모두 같아 공동 순위');
        tieNotes.push(esc(a.p.name) + ' · ' + esc(b.p.name) + ' ' + a.sc.total + '점 동점 → ' + why);
      }
    }
    h += '<div class="final-notes">';
    if (tieNotes.length) h += '<div><b>동점 판정</b> — ' + tieNotes.join(' / ') + '</div>';
    h += '<div>비책 카드 점수는 사용 여부와 상관없이 획득한 카드 모두를 셉니다. 남은 재화는 3개당 1점(나머지는 버림).</div>';
    h += '</div>';
    h += '<div class="final-quests">';
    S.quests.forEach(function (qid) {
      var q = QUESTS[qid];
      var who = rows.filter(function (r) { var x = r.sc.quests.filter(function (y) { return y.id === qid; })[0]; return x && x.ok; }).map(function (r) { return r.p.name; });
      h += '<div class="fq"><b>임무 「' + esc(q.name) + '」 +' + q.pts + '점</b> — ' + esc(q.desc) + ' · ' + (who.length ? '달성: <b>' + esc(who.join(', ')) + '</b>' : '아무도 달성하지 못함') + '</div>';
    });
    h += '</div>';
    h += '<div class="about-rw">';
    rows.forEach(function (r) {
      var ts = r.p.trophies.map(function (id) { return MONSTERS[id].name; }).join(', ');
      var is = r.p.items.map(function (it) { return ITEMS[it.cid].name + (it.used ? '(사용)' : ''); }).join(', ');
      h += '<div class="act-li" style="background:var(--panel)"><div class="grow"><div class="nm"><span class="pdot" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + r.p.color + ';margin-right:6px"></span>' + esc(r.p.name) + ' — ' + r.sc.total + '점</div><div class="ds">요괴·사건: ' + (ts || '없음') + ' · 비책: ' + (is || '없음') + ' · 라운드 징표: ' + (r.p.tokens.length ? r.p.tokens.join(', ') + '라운드' : '없음') + '</div></div></div>';
    });
    h += '</div>';
    h += '<div class="final-actions"><button type="button" class="btn btn-go btn-lg" data-act="again">다시 한 판</button><button type="button" class="btn btn-ghost btn-lg" data-act="to-title">첫 화면으로</button></div>';
    if (S.mode === 'ai') {
      h += '<div class="record" style="margin-top:12px"><span class="chip chip-red">AI 대전 ' + RECORD.games + '판</span><span class="chip chip-pass">' + RECORD.wins + '승 ' + RECORD.losses + '패</span><span class="chip chip-coin">최고 점수 ' + RECORD.best + '점</span><span class="chip chip-hand">최다 연승 ' + RECORD.bestStreak + '</span></div>';
    }
    h += '<p class="foot">주막 의적단 · 무료 웹 보드게임 · 가입·서버·광고 없음</p>';
    h += '</div></div>';
    return h;
  }

  // ── 렌더 ────────────────────────────────────────────────
  function render() {
    var root = document.getElementById('app');
    if (!root) return;
    var html;
    if (!S) html = viewHome();
    else if (S.phase === 'end') html = viewFinal();
    else html = viewGame();
    root.innerHTML = svgDefs() + html + viewOverlays();
    var key = S ? (S.round + '-' + S.enc + '-' + S.phase) : 'home';
    if (key !== UI.lastKey) {
      UI.lastKey = key;
      try { window.scrollTo(0, 0); } catch (e) {}
    }
    if (UI.fx) {
      var f = UI.fx;
      window.setTimeout(function () { if (UI.fx === f) UI.fx = null; }, 420);
    }
  }

  // ── 클릭 처리 ────────────────────────────────────────────
  function onClick(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (el.tagName === 'SUMMARY') e.preventDefault();
    Snd.unlock();
    if (act !== 'b-tile' && act !== 'bid-tile') Snd.click();

    switch (act) {
      case 'set-mode': SETTINGS.mode = el.getAttribute('data-v') === 'pass' ? 'pass' : 'ai'; saveSettings(); render(); return;
      case 'set-count': SETTINGS.count = clamp(parseInt(el.getAttribute('data-v'), 10) || 4, 2, 4); saveSettings(); render(); return;
      case 'set-cls': if (CLASSES[el.getAttribute('data-v')]) { SETTINGS.cls = el.getAttribute('data-v'); saveSettings(); render(); } return;
      case 'set-pcls': {
        var pi = parseInt(el.getAttribute('data-p'), 10), cv = el.getAttribute('data-v');
        if (!CLASSES[cv] || isNaN(pi)) return;
        var arr = SETTINGS.classes.slice();
        for (var j = 0; j < arr.length; j++) if (arr[j] === cv) { var tmp = arr[j]; arr[j] = arr[pi]; arr[pi] = tmp; break; }
        SETTINGS.classes = arr; saveSettings(); render(); return;
      }
      case 'start': Snd.click(); newGame({ mode: SETTINGS.mode, count: SETTINGS.count, cls: SETTINGS.cls, classes: SETTINGS.classes }); render(); pump(); return;
      case 'rules': UI.modal = UI.modal === 'rules' ? null : 'rules'; render(); return;
      case 'close-modal': UI.modal = null; render(); return;
      case 'toggle-mute': SETTINGS.muted = !SETTINGS.muted; saveSettings(); render(); return;
      case 'toggle-skip': SETTINGS.skip = !SETTINGS.skip; saveSettings(); render(); return;
      case 'log-toggle': SETTINGS.logOpen = !SETTINGS.logOpen; saveSettings(); render(); return;
      case 'to-title':
        if (S && S.phase !== 'end') { UI.modal = 'quit'; render(); return; }
        S = null; UI.modal = null; UI.lastKey = ''; render(); return;
      case 'quit-yes': S = null; UI.modal = null; UI.lastKey = ''; render(); return;
      case 'again':
        if (S) { var o = { mode: S.mode, count: S.count, cls: S.players[0].cls, classes: S.players.map(function (p) { return p.cls; }) }; newGame(o); render(); pump(); }
        return;

      case 'maint-promo-open': UI.promoOpen = true; render(); return;
      case 'maint-cancel': UI.promoOpen = false; render(); return;
      case 'maint-promo': if (S.phase === 'maint') maintDo(maintActor(), 'promo', el.getAttribute('data-v')); return;
      case 'maint-train': if (S.phase === 'maint') maintDo(maintActor(), 'train'); return;
      case 'maint-skip': if (S.phase === 'maint') maintDo(maintActor(), 'skip'); return;

      case 'bid-tile': {
        if (S.phase !== 'bid') return;
        var bp = bidActor(); if (!bp) return;
        var i = parseInt(el.getAttribute('data-i'), 10);
        if (isNaN(i)) return;
        UI.bidSel = i < UI.bidSel ? i : Math.min(bp.hand, i + 1);
        render(); return;
      }
      case 'bid-zero': UI.bidSel = 0; render(); return;
      case 'bid-submit': Snd.click(); submitBid(); return;
      case 'curtain-next': if (S.bidUI) { S.bidUI.step = 2; render(); } return;
      case 'curtain-peek': if (S.bidUI) { S.bidUI.step = 0; UI.bidSel = 0; render(); } return;
      case 'curtain-reveal': if (S.phase === 'bid') reveal(); return;

      case 'b-skill': {
        if (S.phase !== 'battle' || !S.battle) return;
        var p1 = S.players[S.battle.active]; if (!p1 || p1.isAI) return;
        var si = skillInfo(p1); if (!si) return;
        if (si.needPick) { UI.pick = { type: 'skill' }; render(); return; }
        if (doSkill(p1)) finishAction(); else render();
        return;
      }
      case 'b-hire': {
        if (S.phase !== 'battle' || !S.battle) return;
        var p2 = S.players[S.battle.active]; if (!p2 || p2.isAI) return;
        if (doHire(p2)) finishAction(); else render();
        return;
      }
      case 'b-reroll': {
        if (S.phase !== 'battle' || !S.battle) return;
        var p3 = S.players[S.battle.active]; if (!p3 || p3.isAI) return;
        if (!canPay(p3)) return;
        UI.pick = { type: 'reroll' }; render(); return;
      }
      case 'b-item': {
        if (S.phase !== 'battle' || !S.battle) return;
        var p4 = S.players[S.battle.active]; if (!p4 || p4.isAI) return;
        var uid = el.getAttribute('data-uid'), card = null;
        p4.items.forEach(function (it) { if (it.uid === uid) card = ITEMS[it.cid]; });
        if (!card) return;
        if (ITEM_TARGET[card.op]) { UI.pick = { type: 'item', uid: uid }; render(); return; }
        if (doItem(p4, uid, null, 'battle')) finishAction(); else render();
        return;
      }
      case 'b-cancel': UI.pick = null; render(); return;
      case 'b-pass': {
        if (S.phase !== 'battle' || !S.battle) return;
        var p5 = S.players[S.battle.active]; if (!p5 || p5.isAI) return;
        UI.pick = null; doPass(p5); return;
      }
      case 'b-tile': {
        if (S.phase !== 'battle' || !S.battle || !UI.pick) return;
        var p6 = S.players[S.battle.active]; if (!p6 || p6.isAI) return;
        var idx = parseInt(el.getAttribute('data-i'), 10);
        var pick = UI.pick, did = false;
        if (pick.type === 'skill') did = doSkill(p6, idx);
        else if (pick.type === 'reroll') did = doReroll(p6, idx);
        else if (pick.type === 'item') did = doItem(p6, pick.uid, idx, 'battle');
        if (did) finishAction(); else render();
        return;
      }

      case 'r-skill': {
        if (S.phase !== 'rest') return;
        var r1 = restActor(); if (!r1 || r1.isAI) return;
        doRestSkill(r1); render(); return;
      }
      case 'r-recover': {
        if (S.phase !== 'rest') return;
        var r2 = restActor(); if (!r2 || r2.isAI) return;
        doRecover(r2); render(); return;
      }
      case 'r-item': {
        if (S.phase !== 'rest') return;
        var r3 = restActor(); if (!r3 || r3.isAI) return;
        doItem(r3, el.getAttribute('data-uid'), null, 'rest'); render(); return;
      }
      case 'r-end': {
        if (S.phase !== 'rest') return;
        var r4 = restActor(); if (!r4 || r4.isAI) return;
        doEndRest(); return;
      }
    }
  }

  // ── 테스트 · 진단용 공개 API ──────────────────────────────
  function snapshot() {
    if (!S) return { started: false, settings: JSON.parse(JSON.stringify(SETTINGS)) };
    return JSON.parse(JSON.stringify({
      mode: S.mode, count: S.count, round: S.round, enc: S.enc, phase: S.phase, human: S.human, first: S.first,
      quests: S.quests, card: S.enc_ ? { id: S.enc_.id, type: S.enc_.type, name: S.enc_.card.name, vp: S.enc_.card.vp, isPrize: S.enc_.isPrize } : null,
      maintIdx: S.maintIdx, maintOrder: S.maintOrder,
      bidUI: S.bidUI,
      battle: S.battle ? { active: S.battle.active, pos: S.battle.pos, order: S.battle.order } : null,
      restIdx: S.restIdx, restOrder: S.restOrder,
      bidSel: UI.bidSel, pick: UI.pick, modal: UI.modal,
      players: S.players.map(function (p) {
        return {
          id: p.id, name: p.name, isAI: p.isAI, cls: p.cls, promo: p.promo, coin: p.coin, pass: p.pass, hand: p.hand, restTiles: p.restTiles,
          trained: p.trained, cdUsed: p.cdUsed, bid: p.bid, tiles: p.tiles.map(function (t) { return { v: t.v, mod: t.mod, merc: !!t.merc }; }),
          bonus: p.bonus, penalty: p.penalty, mercUsed: p.mercUsed, passed: p.passed, total: p.total, power: powerOf(p),
          items: p.items.map(function (it) { return { uid: it.uid, cid: it.cid, used: it.used }; }),
          trophies: p.trophies, tokens: p.tokens, stats: p.stats, score: scoreOf(p).total
        };
      }),
      result: S.result ? { firsts: S.result.firsts, seconds: S.result.seconds, note: S.result.note, lines: S.result.lines, ties: S.result.ties } : null,
      final: S.final ? S.final.rows.map(function (r) { return { id: r.p.id, name: r.p.name, total: r.sc.total, sc: r.sc }; }) : null,
      record: RECORD, settings: { muted: SETTINGS.muted, skip: SETTINGS.skip }
    }));
  }

  window.__joomak = {
    version: D.version,
    state: snapshot,
    newGame: function (o) { newGame(o || {}); render(); pump(); },
    forceRolls: function (arr) { rollQueue = rollQueue.concat(arr); },
    clearRollQueue: function () { rollQueue = []; },
    forceBids: function (arr) { bidQueue = bidQueue.concat(arr); },
    setSkip: function (v) { SETTINGS.skip = !!v; saveSettings(); },
    setMuted: function (v) { SETTINGS.muted = !!v; saveSettings(); },
    powerOf: powerOf,
    scoreOf: scoreOf
  };
  window.__joomak.sampleDist = function (n) {
    var c = [0, 0, 0, 0];
    for (var i = 0; i < n; i++) {
      var r = Math.random(), acc = 0, v = D.dist.length - 1;
      for (var k = 0; k < D.dist.length; k++) { acc += D.dist[k]; if (r < acc) { v = k; break; } }
      c[v]++;
    }
    return c;
  };

  document.addEventListener('click', onClick);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && UI.modal) { UI.modal = null; render(); }
  });

  window.addEventListener('DOMContentLoaded', function () { render(); });
  if (document.readyState !== 'loading') render();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
  }
})();
