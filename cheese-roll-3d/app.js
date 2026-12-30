/* 치즈 굴리는 돼지 3D (Cheese Roll Pig 3D) — app.js
   Three.js r160 기반 3D 아케이드 균형 러너. 기본 주인공은 분홍 아기 돼지, 서브 스킨은 아기 쥐.
   텍스처·모델·효과음은 모두 코드로 만듭니다(외부 이미지·음원 없음). */
(function () {
  'use strict';

  var THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
  var STORE_KEY = 'cheese-roll-3d:v1';

  // ── 난이도 설정 ──────────────────────────────────────────────
  var CFG = {
    easy:   { label: '쉬움',  baseSpeed: 9.5,  speedGrow: 0.0040, maxSpeed: 19, gap: [2.3, 3.0], narrow: 2.5,  narrowLen: [8, 12],  obsSpacing: [19, 28], trapChance: 0.32, feverTime: 9.0, steer: 25 },
    normal: { label: '보통',  baseSpeed: 11.5, speedGrow: 0.0048, maxSpeed: 22, gap: [2.8, 3.7], narrow: 2.15, narrowLen: [9, 14],  obsSpacing: [14, 21], trapChance: 0.44, feverTime: 8.0, steer: 27 },
    hard:   { label: '어려움', baseSpeed: 13.5, speedGrow: 0.0056, maxSpeed: 25, gap: [3.3, 4.3], narrow: 1.8,  narrowLen: [10, 16], obsSpacing: [9, 15],  trapChance: 0.50, feverTime: 7.0, steer: 29 }
  };
  var FULL_WIDTH = 4.3;
  var R = 0.82;               // 치즈 바퀴 반지름
  var PLANK_MAX = 0.8;        // 판자 한 장 최대 길이
  var AHEAD = 100;            // 앞쪽 생성 거리
  var BEHIND = 16;            // 뒤쪽 정리 거리
  var JUMP_V = 10.6;
  var GRAV = 33;
  var FEVER_BOOST = 1.28;
  var FEVER_PER = 0.05;       // 미니 치즈 1개당 피버 게이지
  var STAGE_LEN = 500;
  var ISLAND_N = 11;
  var CLOUD_N = 12;
  var PARTICLE_N = 40;

  // ── DOM ─────────────────────────────────────────────────────
  function $(id) { return document.getElementById(id); }
  var app = $('app'), canvas = $('scene');
  var ui = {
    hud: $('hud'), dist: $('hud-dist'), score: $('hud-score'), cheese: $('hud-cheese'), combo: $('hud-combo'), comboChip: $('combo-chip'),
    stageChip: $('stage-chip'), fever: $('fever'), feverFill: $('fever-fill'), feverVal: $('fever-val'), hint: $('hud-hint'),
    banner: $('banner'), touch: $('touch'), padL: $('pad-left'), padR: $('pad-right'), padJump: $('pad-jump'),
    title: $('screen-title'), pause: $('screen-pause'), over: $('screen-over'), fatal: $('fatal'),
    btnStart: $('btn-start'), btnPause: $('btn-pause'), btnSound: $('btn-sound'),
    btnResume: $('btn-resume'), btnRestart: $('btn-restart'), btnQuit: $('btn-quit'), btnPauseSound: $('btn-pause-sound'),
    btnRetry: $('btn-retry'), btnHome: $('btn-home'),
    recBest: $('rec-best'), recDist: $('rec-dist'), recTotal: $('rec-total'), titleHint: $('title-hint'),
    overReason: $('over-reason'), overNew: $('over-new'), overScore: $('over-score'), overDist: $('over-dist'),
    overCheese: $('over-cheese'), overCombo: $('over-combo'), overStage: $('over-stage'), overBest: $('over-best'),
    diffBtns: Array.prototype.slice.call(document.querySelectorAll('.diff-btn')),
    skinBtns: Array.prototype.slice.call(document.querySelectorAll('.skin-btn')),
    fatalTitle: $('fatal-title'), fatalSub: document.querySelector('#fatal .sub'), fatalBtn: $('btn-fatal-reload')
  };

  var isTouch = false;
  try {
    isTouch = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints || 0) > 0;
  } catch (e) { isTouch = false; }

  // ── 유틸 ─────────────────────────────────────────────────────
  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }

  // ── 저장소 ───────────────────────────────────────────────────
  function defaultStore() {
    return { best: { easy: 0, normal: 0, hard: 0 }, bestDist: { easy: 0, normal: 0, hard: 0 }, totalCheese: 0, muted: false, difficulty: 'normal', skin: 'pig' };
  }
  var store = defaultStore();
  try {
    var raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      var p = JSON.parse(raw) || {};
      store = defaultStore();
      if (p.best) Object.assign(store.best, p.best);
      if (p.bestDist) Object.assign(store.bestDist, p.bestDist);
      if (typeof p.totalCheese === 'number') store.totalCheese = p.totalCheese;
      store.muted = !!p.muted;
      store.skin = p.skin === 'mouse' ? 'mouse' : 'pig';
      if (CFG[p.difficulty]) store.difficulty = p.difficulty;
    }
  } catch (e) { store = defaultStore(); }
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
  }

  // ── 효과음 (Web Audio 합성) ──────────────────────────────────
  var sfx = (function () {
    var ctx = null, master = null, muted = false;
    function ensure() {
      if (ctx) { if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (e) {} } return; }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.5;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; }
    }
    function tone(opt) {
      if (!ctx || muted) return;
      try {
        var t0 = ctx.currentTime + (opt.delay || 0);
        var dur = opt.dur || 0.12;
        var osc = ctx.createOscillator(), g = ctx.createGain();
        osc.type = opt.type || 'sine';
        osc.frequency.setValueAtTime(opt.f, t0);
        if (opt.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(30, opt.f2), t0 + dur);
        var vol = opt.vol == null ? 0.3 : opt.vol;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g); g.connect(master);
        osc.start(t0); osc.stop(t0 + dur + 0.04);
      } catch (e) {}
    }
    function noise(opt) {
      if (!ctx || muted) return;
      try {
        var dur = opt.dur || 0.25;
        var buf = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * dur)), ctx.sampleRate);
        var d = buf.getChannelData(0);
        for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        var src = ctx.createBufferSource(); src.buffer = buf;
        var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.cut || 1200;
        var g = ctx.createGain(); g.gain.value = opt.vol || 0.25;
        src.connect(f); f.connect(g); g.connect(master);
        src.start();
      } catch (e) {}
    }
    return {
      ensure: ensure,
      setMuted: function (m) { muted = m; if (master) master.gain.value = m ? 0 : 0.5; },
      click: function () { tone({ f: 520, f2: 660, dur: 0.06, type: 'triangle', vol: 0.18 }); },
      start: function () { [523, 659, 784].forEach(function (f, i) { tone({ f: f, dur: 0.12, type: 'triangle', vol: 0.22, delay: i * 0.08 }); }); },
      jump: function () { tone({ f: 340, f2: 720, dur: 0.16, type: 'sine', vol: 0.3 }); },
      land: function () { tone({ f: 150, f2: 90, dur: 0.08, type: 'sine', vol: 0.2 }); },
      collect: function (combo) {
        var step = Math.min(combo || 1, 12);
        var base = 660 * Math.pow(2, (step - 1) / 12);
        tone({ f: base, dur: 0.07, type: 'triangle', vol: 0.24 });
        tone({ f: base * 1.5, dur: 0.1, type: 'sine', vol: 0.15, delay: 0.05 });
      },
      fever: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone({ f: f, dur: 0.16, type: 'triangle', vol: 0.24, delay: i * 0.07 }); }); },
      feverEnd: function () { tone({ f: 600, f2: 300, dur: 0.25, type: 'sine', vol: 0.18 }); },
      smash: function () { noise({ dur: 0.22, cut: 2200, vol: 0.3 }); tone({ f: 220, f2: 90, dur: 0.16, type: 'square', vol: 0.18 }); },
      fall: function () { tone({ f: 520, f2: 90, dur: 0.6, type: 'sawtooth', vol: 0.2 }); noise({ dur: 0.3, cut: 500, vol: 0.18 }); },
      crash: function () { noise({ dur: 0.3, cut: 900, vol: 0.3 }); tone({ f: 180, f2: 70, dur: 0.35, type: 'square', vol: 0.2 }); },
      milestone: function () { [659, 784, 988, 1319].forEach(function (f, i) { tone({ f: f, dur: 0.18, type: 'sine', vol: 0.2, delay: i * 0.09 }); }); }
    };
  })();
  var muted = !!store.muted;
  sfx.setMuted(muted);

  // ── 게임 상태 ────────────────────────────────────────────────
  var state = 'title';
  var st = {
    difficulty: store.difficulty,
    s: 0, d: 0, vd: 0, jy: 0, vy: 0, grounded: true,
    score: 0, cheese: 0, combo: 0, comboT: 0, maxCombo: 0,
    fever: 0, feverTime: 0,
    stage: 1, speed: 0, falling: false, fallReason: 'gap', fallT: 0,
    steer: 0, dragSteer: 0
  };
  var keys = { left: false, right: false };
  var pad = { left: false, right: false };

  // ── Three.js 변수 ────────────────────────────────────────────
  var renderer, scene, camera, sun, skyMesh;
  var playerRoot, rollPivot, wheelMesh, wheelMatRim, wheelMatFace;
  var chars = { pig: null, mouse: null }, activeSkin = 'pig', activeChar = null, charRoot = null;
  var footL, footR, armL, armR, earL, earR, scarfTail, tailGroup;
  var wedgeGeo, wedgeMat, logGeo, trapGeo, trapMat, MERGE_MAT;
  var _tmp = null, _tmp2 = null, _UP = null;
  var G_BOX, G_CYL, G_BALL;
  var sections = [], items = [], obstacles = [], particles = [];
  var genS = 0, lastGapEnd = -100, lastObstacleS = -100, lastNarrowEnd = -100, lastKind = 'solid';
  var islands = [], clouds = [];
  var partHead = 0;
  var time = 0, lastTs = 0;
  var camSwoop = 0, shake = 0;
  var lean = 0, mouseSway = 0, mouseSwayV = 0, squash = 0, legPhase = 0, feverGlow = 0, feverEmit = 0, hintTimer = 0;
  var camPos, camLook, camDes, lookDes, camInit = false;
  var drag = null;

  // ── 경로 ─────────────────────────────────────────────────────
  function pathX(s) { return 5.2 * Math.sin(s * 0.030) + 2.4 * Math.sin(s * 0.0115 + 1.3); }
  function pathDX(s) { return 5.2 * 0.030 * Math.cos(s * 0.030) + 2.4 * 0.0115 * Math.cos(s * 0.0115 + 1.3); }
  function yawAt(s) { return -Math.atan(pathDX(s)); }
  function toWorld(s, d, y, out) {
    var dx = pathDX(s), L = Math.sqrt(1 + dx * dx);
    out.set(pathX(s) + d / L, y || 0, -s + d * dx / L);
    return out;
  }

  // ── 지오메트리 합치기 (버텍스 컬러) ───────────────────────────
  var _m4, _q, _p, _s3, _n3, _v, _n, _col, _YQ;
  function mergeParts(parts) {
    var pos = [], nor = [], col = [], uv = [], idx = [];
    var vOff = 0;
    for (var k = 0; k < parts.length; k++) {
      var part = parts[k], geo = part.geo;
      var gp = geo.attributes.position.array, gn = geo.attributes.normal.array, gu = geo.attributes.uv.array;
      var gi = geo.index ? geo.index.array : null;
      _p.set(part.x, part.y, part.z);
      _s3.set(part.sx, part.sy, part.sz);
      if (part.quat) _q.copy(part.quat); else { _YQ.setFromAxisAngle(_UP, part.yaw || 0); _q.copy(_YQ); }
      _m4.compose(_p, _q, _s3);
      _n3.getNormalMatrix(_m4);
      _col.set(part.color);
      for (var i = 0; i < gp.length; i += 3) {
        _v.set(gp[i], gp[i + 1], gp[i + 2]).applyMatrix4(_m4); pos.push(_v.x, _v.y, _v.z);
        _n.set(gn[i], gn[i + 1], gn[i + 2]).applyMatrix3(_n3).normalize(); nor.push(_n.x, _n.y, _n.z);
        col.push(_col.r, _col.g, _col.b);
      }
      for (var u = 0; u < gu.length; u++) uv.push(gu[u]);
      var count = gp.length / 3;
      if (gi) { for (var j = 0; j < gi.length; j++) idx.push(gi[j] + vOff); }
      else { for (var j2 = 0; j2 < count; j2++) idx.push(j2 + vOff); }
      vOff += count;
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }
  function colorizeGeo(geo, fn) {
    var pos = geo.attributes.position, nor = geo.attributes.normal;
    var arr = new Float32Array(pos.count * 3), c = new THREE.Color();
    for (var i = 0; i < pos.count; i++) {
      fn(c, nor.getX(i), nor.getY(i), nor.getZ(i));
      arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return geo;
  }

  // ── 텍스처(캔버스) ───────────────────────────────────────────
  function drawHole(g, x, y, rx, ry) {
    var gr = g.createRadialGradient(x, y - ry * 0.25, rx * 0.15, x, y, Math.max(rx, ry) * 1.05);
    gr.addColorStop(0, '#C97F12');
    gr.addColorStop(0.55, '#E09A1F');
    gr.addColorStop(1, '#F3B12E');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,236,170,0.6)'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(x, y + ry * 0.06, rx * 0.94, ry * 0.94, 0, Math.PI * 1.06, Math.PI * 1.94); g.stroke();
  }
  function makeRimTexture() {
    var c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    var g = c.getContext('2d');
    g.fillStyle = '#FFCB3F'; g.fillRect(0, 0, 1024, 256);
    var grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, 'rgba(255,255,255,0.22)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0)');
    grd.addColorStop(1, 'rgba(150,80,0,0.22)');
    g.fillStyle = grd; g.fillRect(0, 0, 1024, 256);
    var holes = [[60, 90, 44, 60], [190, 150, 52, 70], [330, 70, 36, 52], [460, 160, 58, 76], [600, 95, 40, 58], [730, 150, 50, 66], [860, 80, 38, 54], [960, 185, 44, 52], [120, 212, 30, 38], [540, 214, 34, 42], [790, 214, 28, 36], [390, 196, 26, 36]];
    for (var i = 0; i < holes.length; i++) {
      var h = holes[i];
      for (var w = -1; w <= 1; w++) drawHole(g, h[0] + w * 1024, h[1], h[2], h[3]);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }
  function makeFaceTexture() {
    var c = document.createElement('canvas'); c.width = 256; c.height = 256;
    var g = c.getContext('2d');
    g.fillStyle = '#FFD34F';
    g.beginPath(); g.arc(128, 128, 127, 0, Math.PI * 2); g.fill();
    var gr = g.createRadialGradient(100, 90, 18, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,255,255,0.4)');
    gr.addColorStop(0.6, 'rgba(255,255,255,0)');
    gr.addColorStop(1, 'rgba(190,110,0,0.3)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(128, 128, 127, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#EBA422'; g.lineWidth = 12;
    g.beginPath(); g.arc(128, 128, 119, 0, Math.PI * 2); g.stroke();
    var holes = [[90, 84, 26], [168, 100, 20], [118, 158, 30], [186, 168, 16], [70, 150, 14], [150, 56, 12]];
    for (var i = 0; i < holes.length; i++) drawHole(g, holes[i][0], holes[i][1], holes[i][2], holes[i][2]);
    var tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  // ── 플레이어 (치즈 바퀴 + 아기 돼지 · 아기 쥐) ─────────────────
  function buildPlayer() {
    var sphere = new THREE.SphereGeometry(1, 18, 14);
    var smallSphere = new THREE.SphereGeometry(1, 10, 8);
    var dark = new THREE.MeshStandardMaterial({ color: 0x1b2436, roughness: 0.35 });
    var glint = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, emissive: 0xffffff, emissiveIntensity: 0.6 });
    var scarfMat = new THREE.MeshStandardMaterial({ color: 0x39b8f2, roughness: 0.55 });

    playerRoot = new THREE.Group();
    scene.add(playerRoot);
    rollPivot = new THREE.Group();
    rollPivot.position.y = R;
    playerRoot.add(rollPivot);

    wheelMatRim = new THREE.MeshStandardMaterial({ map: makeRimTexture(), roughness: 0.48, metalness: 0.02, emissive: 0xffa000, emissiveIntensity: 0 });
    wheelMatFace = new THREE.MeshStandardMaterial({ map: makeFaceTexture(), roughness: 0.55, metalness: 0.02, emissive: 0xffa000, emissiveIntensity: 0 });
    var wheelGeo = new THREE.CylinderGeometry(R, R, 0.72, 44, 1, false);
    wheelGeo.rotateZ(Math.PI / 2);
    wheelMesh = new THREE.Mesh(wheelGeo, [wheelMatRim, wheelMatFace, wheelMatFace]);
    wheelMesh.castShadow = true;
    rollPivot.add(wheelMesh);

    function addPart(parent, geo, mat, sx, sy, sz, x, y, z) {
      var m = new THREE.Mesh(geo, mat);
      m.scale.set(sx, sy, sz);
      m.position.set(x, y, z);
      m.castShadow = true;
      parent.add(m);
      return m;
    }
    function addScarf(root) {
      var torus = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.082, 10, 22), scarfMat);
      torus.position.set(0, 0.6, -0.08);
      torus.rotation.x = Math.PI / 2 + 0.18;
      torus.castShadow = true;
      root.add(torus);
      addPart(root, smallSphere, scarfMat, 0.1, 0.1, 0.1, 0.12, 0.58, 0.16);
      var tail = new THREE.Group();
      tail.position.set(0.12, 0.6, 0.16);
      root.add(tail);
      addPart(tail, G_BOX, scarfMat, 0.16, 0.46, 0.06, 0, -0.23, 0);
      var tail2 = addPart(tail, G_BOX, scarfMat, 0.14, 0.34, 0.055, 0.05, -0.54, 0.03);
      tail2.rotation.z = 0.18;
      return tail;
    }

    // ── 아기 돼지 (기본 주인공) ──
    function buildPig() {
      var pink = new THREE.MeshStandardMaterial({ color: 0xF7A2BA, roughness: 0.55 });
      var pinkLight = new THREE.MeshStandardMaterial({ color: 0xFCC7D6, roughness: 0.55 });
      var pinkDeep = new THREE.MeshStandardMaterial({ color: 0xE4738F, roughness: 0.55 });
      var hoof = new THREE.MeshStandardMaterial({ color: 0x8E5B4B, roughness: 0.6 });
      var root = new THREE.Group();
      root.position.y = R;
      root.scale.setScalar(0.95);
      var P = { root: root, earBaseL: 0.42, earBaseR: -0.42 };

      // 통통한 몸통 · 밝은 배
      addPart(root, sphere, pink, 0.47, 0.43, 0.5, 0, 0.42, 0.02);
      addPart(root, sphere, pinkLight, 0.3, 0.28, 0.28, 0, 0.35, -0.18);
      // 머리 · 볼살
      addPart(root, sphere, pink, 0.41, 0.37, 0.37, 0, 0.84, -0.2);
      addPart(root, sphere, pink, 0.2, 0.17, 0.18, -0.25, 0.76, -0.32);
      addPart(root, sphere, pink, 0.2, 0.17, 0.18, 0.25, 0.76, -0.32);
      // 동그란 주둥이 + 콧구멍
      addPart(root, sphere, pinkLight, 0.19, 0.145, 0.14, 0, 0.775, -0.52);
      addPart(root, smallSphere, pinkDeep, 0.032, 0.044, 0.02, -0.062, 0.78, -0.648);
      addPart(root, smallSphere, pinkDeep, 0.032, 0.044, 0.02, 0.062, 0.78, -0.648);
      // 반짝이는 눈
      addPart(root, smallSphere, dark, 0.062, 0.07, 0.045, -0.185, 0.94, -0.47);
      addPart(root, smallSphere, dark, 0.062, 0.07, 0.045, 0.185, 0.94, -0.47);
      addPart(root, smallSphere, glint, 0.022, 0.022, 0.016, -0.165, 0.968, -0.512);
      addPart(root, smallSphere, glint, 0.022, 0.022, 0.016, 0.205, 0.968, -0.512);
      // 쫑긋한 돼지 귀 (삼각)
      var earGeo = new THREE.ConeGeometry(0.145, 0.3, 9);
      earGeo.translate(0, 0.15, 0);
      P.earL = new THREE.Group(); P.earL.position.set(-0.25, 1.1, -0.16); root.add(P.earL);
      addPart(P.earL, earGeo, pink, 1, 1, 0.55, 0, 0, 0);
      addPart(P.earL, earGeo, pinkDeep, 0.6, 0.72, 0.36, 0, 0.02, -0.035);
      P.earR = new THREE.Group(); P.earR.position.set(0.25, 1.1, -0.16); root.add(P.earR);
      addPart(P.earR, earGeo, pink, 1, 1, 0.55, 0, 0, 0);
      addPart(P.earR, earGeo, pinkDeep, 0.6, 0.72, 0.36, 0, 0.02, -0.035);
      // 앞발 (균형 잡기) + 굽
      P.armL = new THREE.Group(); P.armL.position.set(-0.38, 0.56, -0.16); root.add(P.armL);
      addPart(P.armL, sphere, pink, 0.2, 0.105, 0.125, -0.11, -0.02, 0);
      addPart(P.armL, smallSphere, hoof, 0.075, 0.07, 0.075, -0.28, -0.03, 0);
      P.armR = new THREE.Group(); P.armR.position.set(0.38, 0.56, -0.16); root.add(P.armR);
      addPart(P.armR, sphere, pink, 0.2, 0.105, 0.125, 0.11, -0.02, 0);
      addPart(P.armR, smallSphere, hoof, 0.075, 0.07, 0.075, 0.28, -0.03, 0);
      // 뒷발 (통통 종종걸음) + 굽
      P.footL = new THREE.Group(); P.footL.position.set(-0.18, 0.075, 0); root.add(P.footL);
      addPart(P.footL, sphere, pink, 0.15, 0.085, 0.2, 0, 0, -0.05);
      addPart(P.footL, smallSphere, hoof, 0.085, 0.062, 0.08, 0, 0, -0.2);
      P.footR = new THREE.Group(); P.footR.position.set(0.18, 0.075, 0); root.add(P.footR);
      addPart(P.footR, sphere, pink, 0.15, 0.085, 0.2, 0, 0, -0.05);
      addPart(P.footR, smallSphere, hoof, 0.085, 0.062, 0.08, 0, 0, -0.2);
      // 하늘색 목도리
      P.scarfTail = addScarf(root);
      // 꼬불꼬불 돼지 꼬리
      P.tailGroup = new THREE.Group();
      P.tailGroup.position.set(0, 0.5, 0.48);
      root.add(P.tailGroup);
      var stalk = addPart(P.tailGroup, G_CYL, pink, 0.04, 0.17, 0.04, 0, 0.02, 0.07);
      stalk.rotation.x = 0.9;
      var curl = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.036, 8, 18, Math.PI * 1.7), pink);
      curl.position.set(0.02, 0.07, 0.2);
      curl.rotation.z = 0.6;
      curl.castShadow = true;
      P.tailGroup.add(curl);
      return P;
    }

    // ── 아기 쥐 (서브 스킨) ──
    function buildMouse() {
      var white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 });
      var whiteFS = new THREE.MeshStandardMaterial({ color: 0xfbfcff, roughness: 0.7 });
      var pink = new THREE.MeshStandardMaterial({ color: 0xf7a3b6, roughness: 0.6 });
      var tailMat = new THREE.MeshStandardMaterial({ color: 0xf5a7b9, roughness: 0.6 });
      var root = new THREE.Group();
      root.position.y = R;
      root.scale.setScalar(0.95);
      var M = { root: root, earBaseL: 0.06, earBaseR: -0.06 };

      addPart(root, sphere, white, 0.42, 0.4, 0.5, 0, 0.4, 0.02);
      addPart(root, sphere, white, 0.36, 0.33, 0.34, 0, 0.78, -0.22);
      addPart(root, sphere, whiteFS, 0.2, 0.16, 0.2, 0, 0.72, -0.5);
      addPart(root, smallSphere, pink, 0.075, 0.065, 0.07, 0, 0.74, -0.69);
      addPart(root, smallSphere, dark, 0.066, 0.072, 0.05, -0.155, 0.86, -0.505);
      addPart(root, smallSphere, dark, 0.066, 0.072, 0.05, 0.155, 0.86, -0.505);
      addPart(root, smallSphere, glint, 0.022, 0.022, 0.016, -0.135, 0.888, -0.548);
      addPart(root, smallSphere, glint, 0.022, 0.022, 0.016, 0.175, 0.888, -0.548);
      M.earL = new THREE.Group(); M.earL.position.set(-0.24, 0.98, -0.16); root.add(M.earL);
      addPart(M.earL, sphere, white, 0.2, 0.2, 0.075, 0, 0.11, 0);
      addPart(M.earL, sphere, pink, 0.125, 0.125, 0.05, 0, 0.11, -0.045);
      M.earR = new THREE.Group(); M.earR.position.set(0.24, 0.98, -0.16); root.add(M.earR);
      addPart(M.earR, sphere, white, 0.2, 0.2, 0.075, 0, 0.11, 0);
      addPart(M.earR, sphere, pink, 0.125, 0.125, 0.05, 0, 0.11, -0.045);
      M.armL = new THREE.Group(); M.armL.position.set(-0.34, 0.54, -0.14); root.add(M.armL);
      addPart(M.armL, sphere, white, 0.21, 0.105, 0.125, -0.12, -0.02, 0);
      M.armR = new THREE.Group(); M.armR.position.set(0.34, 0.54, -0.14); root.add(M.armR);
      addPart(M.armR, sphere, white, 0.21, 0.105, 0.125, 0.12, -0.02, 0);
      M.footL = new THREE.Group(); M.footL.position.set(-0.17, 0.075, 0); root.add(M.footL);
      addPart(M.footL, sphere, whiteFS, 0.135, 0.07, 0.2, 0, 0, -0.05);
      M.footR = new THREE.Group(); M.footR.position.set(0.17, 0.075, 0); root.add(M.footR);
      addPart(M.footR, sphere, whiteFS, 0.135, 0.07, 0.2, 0, 0, -0.05);
      M.scarfTail = addScarf(root);
      M.tailGroup = new THREE.Group();
      root.add(M.tailGroup);
      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.34, 0.42), new THREE.Vector3(0, 0.2, 0.66),
        new THREE.Vector3(0, 0.34, 0.9), new THREE.Vector3(0, 0.56, 1.0)
      ]);
      var tailMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.042, 6, false), tailMat);
      tailMesh.castShadow = true;
      M.tailGroup.add(tailMesh);
      return M;
    }

    chars.pig = buildPig();
    chars.mouse = buildMouse();
    rollPivot.add(chars.pig.root);
    rollPivot.add(chars.mouse.root);
    applySkin(store.skin === 'mouse' ? 'mouse' : 'pig', true);
  }

  function applySkin(skin, silent) {
    if (skin !== 'mouse') skin = 'pig';
    activeSkin = skin;
    store.skin = skin;
    saveStore();
    activeChar = chars[skin];
    if (chars.pig) chars.pig.root.visible = skin === 'pig';
    if (chars.mouse) chars.mouse.root.visible = skin === 'mouse';
    if (activeChar) {
      footL = activeChar.footL; footR = activeChar.footR;
      armL = activeChar.armL; armR = activeChar.armR;
      earL = activeChar.earL; earR = activeChar.earR;
      tailGroup = activeChar.tailGroup; scarfTail = activeChar.scarfTail;
      charRoot = activeChar.root;
    }
    for (var i = 0; i < ui.skinBtns.length; i++) {
      ui.skinBtns[i].setAttribute('aria-pressed', ui.skinBtns[i].getAttribute('data-skin') === skin ? 'true' : 'false');
    }
    if (!silent) sfx.click();
  }

  // ── 월드 아이템·장애물 ───────────────────────────────────────
  function makeWedgeGeo() {
    var g = new THREE.CylinderGeometry(0.42, 0.42, 0.26, 16, 1, false, 0, Math.PI / 2);
    g.rotateY(-Math.PI / 4);
    g.translate(0, 0, -0.26);
    colorizeGeo(g, function (c, nx, ny, nz) {
      if (Math.abs(ny) > 0.7) c.set(0xFFD447); else c.set(0xF2A51E);
    });
    return g;
  }
  function makeLogGeo() {
    var g = new THREE.CylinderGeometry(0.5, 0.5, FULL_WIDTH * 0.99, 16, 1);
    g.rotateZ(Math.PI / 2);
    colorizeGeo(g, function (c, nx, ny, nz) {
      if (Math.abs(nx) > 0.85) c.set(0xD9AA68); else c.set(0x9A6437);
    });
    return g;
  }
  function makeTrapGeo() {
    var parts = [
      { geo: G_BOX, x: 0, y: 0.07, z: 0, sx: 1.36, sy: 0.14, sz: 0.96, color: 0xC58B4E },
      { geo: G_BOX, x: 0, y: 0.12, z: 0, sx: 1.42, sy: 0.05, sz: 1.02, color: 0x9C6A38 },
      { geo: G_BOX, x: 0, y: 0.18, z: -0.3, sx: 1.2, sy: 0.05, sz: 0.05, color: 0x8E9AA7 },
      { geo: G_BOX, x: 0, y: 0.52, z: -0.18, sx: 1.22, sy: 0.055, sz: 0.055, color: 0xA9B4C0 },
      { geo: G_CYL, x: 0.52, y: 0.34, z: -0.2, sx: 0.035, sy: 0.36, sz: 0.035, color: 0x8E9AA7 },
      { geo: G_CYL, x: -0.52, y: 0.34, z: -0.2, sx: 0.035, sy: 0.36, sz: 0.035, color: 0x8E9AA7 },
      { geo: G_BOX, x: 0, y: 0.31, z: 0.14, sx: 0.2, sy: 0.18, sz: 0.2, color: 0xFFD447 }
    ];
    return mergeParts(parts);
  }

  var WOOD_COLORS = [0xC68B52, 0xB97C45, 0xD09A61];
  var BEAM_COLOR = 0x8E5A32, POST_COLOR = 0x7E4E2B, BALL_COLOR = 0xE85B4F, ROPE_COLOR = 0xEFDDBB, FLAG_COLOR = 0xE85B4F;

  function buildDeckParts(s0, s1, kind, width) {
    var parts = [];
    var v = new THREE.Vector3();
    if (kind === 'gap') {
      var corners = [[s0 + 0.1, width / 2 + 0.02], [s0 + 0.1, -width / 2 - 0.02], [s1 - 0.1, width / 2 + 0.02], [s1 - 0.1, -width / 2 - 0.02]];
      for (var ci = 0; ci < corners.length; ci++) {
        var sc = corners[ci][0], dc = corners[ci][1];
        toWorld(sc, dc, 0.55, v);
        parts.push({ geo: G_CYL, x: v.x, y: v.y, z: v.z, sx: 0.05, sy: 1.1, sz: 0.05, color: POST_COLOR });
        toWorld(sc, dc, 1.12, v);
        parts.push({ geo: G_BOX, x: v.x, y: v.y, z: v.z, sx: 0.05, sy: 0.26, sz: 0.36, color: FLAG_COLOR, yaw: yawAt(sc) });
      }
      return parts;
    }
    var len = s1 - s0;
    // 판자
    var n = Math.max(1, Math.round(len / PLANK_MAX));
    var step = len / n;
    for (var i = 0; i < n; i++) {
      var sp = s0 + (i + 0.5) * step;
      toWorld(sp, 0, -0.065, v);
      parts.push({
        geo: G_BOX, x: v.x, y: v.y, z: v.z, sx: width + 0.26, sy: 0.13, sz: Math.min(0.62, step * 0.88),
        color: WOOD_COLORS[(Math.random() * 3) | 0], yaw: yawAt(sp) + (Math.random() - 0.5) * 0.02
      });
    }
    // 받침 빔 (2.2m 마디)
    for (var cs = s0; cs < s1 - 0.01; cs += 2.2) {
      var ce = Math.min(s1, cs + 2.2);
      var mid = (cs + ce) / 2;
      for (var sideI = 0; sideI < 2; sideI++) {
        var side = sideI === 0 ? -1 : 1;
        toWorld(mid, side * (width / 2 - 0.2), -0.24, v);
        parts.push({ geo: G_BOX, x: v.x, y: v.y, z: v.z, sx: 0.16, sy: 0.2, sz: ce - cs + 0.02, color: BEAM_COLOR, yaw: yawAt(mid) });
      }
    }
    // 기둥 · 공 모자
    var postStep = kind === 'narrow' ? 2.2 : 2.8;
    var posts = [];
    for (var ps = s0 + Math.min(1.2, postStep * 0.45); ps < s1 - 0.35; ps += postStep) posts.push(ps);
    for (var pi = 0; pi < posts.length; pi++) {
      for (var si = 0; si < 2; si++) {
        var sd = si === 0 ? -1 : 1;
        toWorld(posts[pi], sd * (width / 2 + 0.02), 0.48, v);
        parts.push({ geo: G_CYL, x: v.x, y: v.y, z: v.z, sx: 0.08, sy: 1.0, sz: 0.08, color: POST_COLOR });
        toWorld(posts[pi], sd * (width / 2 + 0.02), 1.04, v);
        parts.push({ geo: G_BALL, x: v.x, y: v.y, z: v.z, sx: 0.145, sy: 0.145, sz: 0.145, color: BALL_COLOR });
      }
    }
    // 밧줄
    var a = new THREE.Vector3(), b = new THREE.Vector3(), dir = new THREE.Vector3();
    for (var ri = 0; ri < posts.length - 1; ri++) {
      for (var sj = 0; sj < 2; sj++) {
        var sdd = sj === 0 ? -1 : 1;
        toWorld(posts[ri], sdd * (width / 2 + 0.02), 0.9, a);
        toWorld(posts[ri + 1], sdd * (width / 2 + 0.02), 0.9, b);
        dir.copy(b).sub(a);
        var L = dir.length();
        dir.normalize();
        parts.push({ geo: G_CYL, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2, sx: 0.024, sy: L, sz: 0.024, color: ROPE_COLOR, quat: new THREE.Quaternion().setFromUnitVectors(_UP, dir) });
      }
    }
    return parts;
  }

  function addSection(s0, s1, kind, width) {
    var parts = buildDeckParts(s0, s1, kind, width);
    var mesh = new THREE.Mesh(mergeParts(parts), MERGE_MAT);
    mesh.castShadow = kind !== 'gap';
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    scene.add(mesh);
    var sec = { s0: s0, s1: s1, kind: kind, width: width, mesh: mesh, items: [], obstacles: [] };
    sections.push(sec);
    return sec;
  }

  function sectionAt(s) {
    for (var i = sections.length - 1; i >= 0; i--) {
      var sec = sections[i];
      if (s >= sec.s0 && s < sec.s1) return sec;
    }
    return null;
  }

  function addItem(s, d, y) {
    var sec = sectionAt(s);
    var mesh = new THREE.Mesh(wedgeGeo, wedgeMat);
    mesh.scale.setScalar(0.95);
    toWorld(s, d, y, mesh.position);
    mesh.rotation.y = rand(0, 6.28);
    scene.add(mesh);
    var it = { s: s, d: d, y: y, mesh: mesh, got: false, pull: false, t: Math.random() * 6, seed: Math.random() * 6.28, sec: sec };
    items.push(it);
    if (sec) sec.items.push(it);
    return it;
  }

  function addLog(s) {
    var sec = sectionAt(s);
    var group = new THREE.Group();
    toWorld(s, 0, 0.5, group.position);
    group.rotation.y = yawAt(s);
    var mesh = new THREE.Mesh(logGeo, trapMat);
    mesh.castShadow = true;
    group.add(mesh);
    scene.add(group);
    var o = { type: 'log', s: s, d: 0, halfW: FULL_WIDTH / 2, halfLen: 0.52, h: 1.02, group: group, mesh: mesh, dead: false, sec: sec };
    obstacles.push(o);
    if (sec) sec.obstacles.push(o);
    return o;
  }

  function addTrap(s, side) {
    var d = side * 1.22;
    var sec = sectionAt(s);
    var mesh = new THREE.Mesh(trapGeo, trapMat);
    toWorld(s, d, 0, mesh.position);
    mesh.rotation.y = yawAt(s);
    mesh.castShadow = true;
    scene.add(mesh);
    var o = { type: 'trap', s: s, d: d, halfW: 0.68, halfLen: 0.55, h: 0.56, mesh: mesh, dead: false, sec: sec };
    obstacles.push(o);
    if (sec) sec.obstacles.push(o);
    return o;
  }

  // ── 트랙 생성 ────────────────────────────────────────────────
  function placeWedgePattern(start, len, room) {
    if (len < 2.4) return;
    var pattern = Math.floor(Math.random() * 3);
    var count = Math.max(1, Math.min(6, Math.floor((len - 1.4) / 1.9)));
    for (var k = 0; k < count; k++) {
      var ss = start + 1.2 + k * 1.9;
      var dd = 0;
      if (pattern === 1) dd = Math.sin(k * 1.25) * Math.min(1.25, room);
      else if (pattern === 2) dd = (k % 2 === 0 ? -1 : 1) * Math.min(1.1, room) * (k % 4 < 2 ? 1 : -1);
      if (Math.abs(dd) > room) dd = 0;
      addItem(ss, dd, 1.0);
    }
  }

  function placeObstacle(s) {
    var cfg = CFG[st.difficulty];
    if (Math.random() < cfg.trapChance) {
      var side = Math.random() < 0.5 ? -1 : 1;
      addTrap(s, side);
      // 반대쪽에 보상 미니 치즈
      addItem(s - 0.6, -side * 1.1, 1.0);
      addItem(s + 0.9, -side * 1.1, 1.0);
    } else {
      addLog(s);
      addItem(s - 1.25, 0, 1.55);
      addItem(s, 0, 2.0);
      addItem(s + 1.25, 0, 1.55);
    }
  }

  function generateNext() {
    var start = genS;
    if (start < 0) {
      // 시작 발판: 뒤쪽(−26m)까지 다리를 이어 타이틀 배경도 다리가 보이게
      addSection(-26, 36, 'solid', FULL_WIDTH);
      for (var t = 0; t < 6; t++) addItem(6 + t * 2.4, 0, 1.0);
      genS = 36;
      lastKind = 'solid';
      return;
    }
    var cfg = CFG[st.difficulty];
    var kind;
    if (start < 64) kind = 'solid';                 // 첫 64m는 넓은 판자만 (적응 구간)
    else if (start - lastGapEnd < 7) kind = 'solid';
    else {
      var r = Math.random();
      if (lastKind !== 'gap' && r < 0.30) kind = 'gap';
      else if (lastKind !== 'narrow' && r < 0.52 && start - lastObstacleS >= 13) kind = 'narrow';
      else kind = 'solid';
    }
    if (kind === 'gap') {
      var glen = rand(cfg.gap[0], cfg.gap[1]);
      addSection(start, start + glen, 'gap', FULL_WIDTH);
      var mid = start + glen / 2;
      addItem(mid - 1.0, 0, 1.45);
      addItem(mid, 0, 2.15);
      addItem(mid + 1.0, 0, 1.45);
      genS = start + glen;
      lastGapEnd = genS;
      lastKind = 'gap';
      return;
    }
    if (kind === 'narrow') {
      var nlen = rand(cfg.narrowLen[0], cfg.narrowLen[1]);
      var w = cfg.narrow;
      addSection(start, start + nlen, 'narrow', w);
      if (Math.random() < 0.85) {
        var cnt = Math.max(1, Math.floor(nlen / 2.1));
        for (var k = 0; k < cnt; k++) addItem(start + 1.4 + k * 2.1, Math.sin(k * 1.2) * Math.min(0.45, w * 0.16), 1.0);
      }
      genS = start + nlen;
      lastNarrowEnd = genS;
      lastKind = 'narrow';
      return;
    }
    var len = rand(8, 15);
    addSection(start, start + len, 'solid', FULL_WIDTH);
    placeWedgePattern(start, len, 1.3);
    if (start > 30) {
      var sp = rand(cfg.obsSpacing[0], cfg.obsSpacing[1]);
      var os = Math.max(start + 2.6, lastObstacleS + sp, lastGapEnd + 9, lastNarrowEnd + 9);
      while (os < start + len - 3.4) {
        if (lastObstacleS < 0) {
          // 첫 장애물은 통나무: 점프를 먼저 배우게
          addLog(os);
          addItem(os - 1.25, 0, 1.55);
          addItem(os, 0, 2.0);
          addItem(os + 1.25, 0, 1.55);
        } else placeObstacle(os);
        lastObstacleS = os;
        os += sp;
      }
    }
    genS = start + len;
    lastKind = 'solid';
  }

  function prune() {
    var limit = st.s - BEHIND;
    while (sections.length && sections[0].s1 < limit) {
      var sec = sections.shift();
      scene.remove(sec.mesh);
      if (sec.mesh.geometry) sec.mesh.geometry.dispose();
    }
    for (var i = items.length - 1; i >= 0; i--) {
      if (items[i].sec && items[i].sec.s1 < limit) {
        if (items[i].mesh.parent) scene.remove(items[i].mesh);
        items.splice(i, 1);
      }
    }
    for (var j = obstacles.length - 1; j >= 0; j--) {
      if (obstacles[j].sec && obstacles[j].sec.s1 < limit) {
        var o = obstacles[j];
        if (o.group) { if (o.group.parent) scene.remove(o.group); }
        else if (o.mesh.parent) scene.remove(o.mesh);
        obstacles.splice(j, 1);
      }
    }
  }

  // ── 풍경 (구름 · 떠 있는 섬) ──────────────────────────────────
  function makeIslandGeo(seed) {
    var parts = [];
    parts.push({ geo: new THREE.CylinderGeometry(1, 0.8, 1, 9), x: 0, y: 0, z: 0, sx: 2.7, sy: 0.72, sz: 2.7, color: 0x67C65B });
    var dirt = new THREE.ConeGeometry(0.8, 1, 9);
    dirt.rotateX(Math.PI);
    dirt.translate(0, -0.5, 0);
    parts.push({ geo: dirt, x: 0, y: -0.34, z: 0, sx: 2.7, sy: 3.4, sz: 2.7, color: 0xA8744A });
    var trees = 1 + (seed % 3);
    for (var i = 0; i < trees; i++) {
      var a = (i / trees) * 6.28 + seed;
      var tx = Math.cos(a) * 1.35, tz = Math.sin(a) * 1.35;
      var th = 0.8 + (i % 2) * 0.35;
      parts.push({ geo: new THREE.CylinderGeometry(0.5, 0.68, 1, 6), x: tx, y: 0.36 + th * 0.5, z: tz, sx: 0.26, sy: th, sz: 0.26, color: 0x8B5A2B });
      parts.push({ geo: new THREE.SphereGeometry(1, 8, 6), x: tx, y: 0.36 + th + 0.42, z: tz, sx: 0.72, sy: 0.82, sz: 0.72, color: i % 2 ? 0x4DB455 : 0x62C565 });
      parts.push({ geo: new THREE.SphereGeometry(1, 8, 6), x: tx + 0.2, y: 0.36 + th + 0.86, z: tz - 0.1, sx: 0.48, sy: 0.52, sz: 0.48, color: 0x57BE5E });
    }
    parts.push({ geo: new THREE.DodecahedronGeometry(1, 0), x: -1.4, y: 0.55, z: 1.2, sx: 0.34, sy: 0.3, sz: 0.34, color: 0xB9B3A6 });
    return mergeParts(parts);
  }
  function makeCloudGeo() {
    var parts = [];
    var n = 4 + Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) {
      var sc = 0.7 + Math.random() * 0.7;
      parts.push({ geo: G_BALL, x: (i - (n - 1) / 2) * 1.05 + rand(-0.2, 0.2), y: rand(-0.2, 0.25), z: rand(-0.4, 0.4), sx: sc * 1.3, sy: sc * 0.86, sz: sc, color: 0xffffff });
    }
    return mergeParts(parts);
  }
  function initScenery() {
    var cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, emissive: 0x9fc4e6, emissiveIntensity: 0.22 });
    var islandGeos = [makeIslandGeo(1), makeIslandGeo(2), makeIslandGeo(3), makeIslandGeo(4)];
    for (var i = 0; i < ISLAND_N; i++) {
      var geo = islandGeos[i % islandGeos.length];
      var mesh = new THREE.Mesh(geo, MERGE_MAT);
      var scale = rand(1.1, 2.6);
      mesh.scale.setScalar(scale);
      scene.add(mesh);
      islands.push({ mesh: mesh, s: 0, d: 0, y: 0, scale: scale });
    }
    var cloudGeos = [makeCloudGeo(), makeCloudGeo(), makeCloudGeo(), makeCloudGeo()];
    for (var c = 0; c < CLOUD_N; c++) {
      var cm = new THREE.Mesh(cloudGeos[c % cloudGeos.length], cloudMat);
      scene.add(cm);
      clouds.push({ mesh: cm, s: 0, d: 0, y: 0, drift: 0 });
    }
  }
  function resetIsland(o, s) {
    o.s = s;
    o.d = (Math.random() < 0.5 ? -1 : 1) * rand(11 + 3.2 * o.scale, 26 + 3.2 * o.scale);
    o.y = rand(-24, 5) - (Math.abs(o.d) < 17 ? 7 : 0);
    o.mesh.position.copy(toWorld(o.s, o.d, o.y, _tmp));
    o.mesh.rotation.y = Math.random() * 6.28;
  }
  function resetCloud(o, s) {
    o.s = s;
    o.d = (Math.random() < 0.5 ? -1 : 1) * rand(5, 34);
    o.y = rand(-18, 14);
    if (o.y > -2 && o.y < 7 && Math.abs(o.d) < 10) o.d = (o.d < 0 ? -1 : 1) * rand(11, 34);
    o.mesh.position.copy(toWorld(o.s, o.d, o.y, _tmp));
    o.mesh.rotation.y = Math.random() * 6.28;
    var sc = rand(1.0, 2.6);
    o.mesh.scale.setScalar(sc);
    o.drift = rand(-0.25, 0.25);
  }
  function resetScenery() {
    for (var i = 0; i < islands.length; i++) resetIsland(islands[i], st.s + rand(-34, 95));
    for (var c = 0; c < clouds.length; c++) resetCloud(clouds[c], st.s + rand(-36, 100));
  }
  function updateScenery(dt) {
    for (var i = 0; i < islands.length; i++) {
      var o = islands[i];
      if (o.s < st.s - 30) resetIsland(o, st.s + rand(95, 135));
    }
    for (var c = 0; c < clouds.length; c++) {
      var cl = clouds[c];
      if (cl.s < st.s - 34) resetCloud(cl, st.s + rand(98, 140));
      else cl.mesh.position.x += cl.drift * dt;
    }
  }

  // ── 파티클 ───────────────────────────────────────────────────
  function initParticles() {
    var geo = new THREE.OctahedronGeometry(1, 0);
    var matGold = new THREE.MeshBasicMaterial({ color: 0xffcf3a });
    var matWhite = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (var i = 0; i < PARTICLE_N; i++) {
      var m = new THREE.Mesh(geo, i % 3 === 0 ? matWhite : matGold);
      m.visible = false;
      m.frustumCulled = false;
      scene.add(m);
      particles.push({ mesh: m, life: 0, max: 1, vx: 0, vy: 0, vz: 0, size: 0.08, spin: 0 });
    }
  }
  function spawnParticles(pos, n, power, up) {
    for (var k = 0; k < n; k++) {
      var p = particles[partHead++ % PARTICLE_N];
      p.mesh.position.copy(pos);
      var a = Math.random() * Math.PI * 2, sp = power * (0.4 + Math.random() * 0.8);
      p.vx = Math.cos(a) * sp;
      p.vz = Math.sin(a) * sp * 0.7 - power * 0.45;
      p.vy = (up == null ? 1 : up) * sp * (0.8 + Math.random() * 0.8);
      p.max = p.life = 0.45 + Math.random() * 0.35;
      p.size = 0.06 + Math.random() * 0.075;
      p.mesh.scale.setScalar(p.size);
      p.mesh.visible = true;
      p.spin = (Math.random() - 0.5) * 12;
    }
  }
  function updateParticles(dt) {
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.mesh.visible = false; continue; }
      p.vy -= 9 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += p.spin * dt;
      p.mesh.rotation.y += p.spin * dt;
      var k = p.life / p.max;
      p.mesh.scale.setScalar(p.size * (0.4 + 0.6 * k));
    }
  }

  // ── 게임 로직 ────────────────────────────────────────────────
  function refreshTitleRecords() {
    var d = st.difficulty;
    var best = store.best[d] || 0, dist = store.bestDist[d] || 0;
    ui.recBest.textContent = best > 0 ? fmt(best) + '점' : '없음';
    ui.recDist.textContent = dist > 0 ? fmt(dist) + 'm' : '없음';
    ui.recTotal.textContent = fmt(store.totalCheese || 0) + '개';
  }
  function refreshSoundUI() {
    ui.btnSound.setAttribute('aria-pressed', muted ? 'true' : 'false');
    ui.btnSound.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
    ui.btnPauseSound.setAttribute('aria-pressed', muted ? 'true' : 'false');
    ui.btnPauseSound.textContent = muted ? '소리 꺼짐 · 켜기' : '소리 켜짐 · 끄기';
  }
  function toggleMute() {
    muted = !muted;
    store.muted = muted;
    saveStore();
    sfx.setMuted(muted);
    refreshSoundUI();
    if (!muted) sfx.click();
  }
  function setDifficulty(d) {
    if (!CFG[d]) return;
    if (state !== 'title') return;
    st.difficulty = d;
    store.difficulty = d;
    saveStore();
    for (var i = 0; i < ui.diffBtns.length; i++) ui.diffBtns[i].setAttribute('aria-pressed', ui.diffBtns[i].getAttribute('data-diff') === d ? 'true' : 'false');
    refreshTitleRecords();
    sfx.click();
  }

  function setState(next) {
    state = next;
    app.dataset.state = next;
    ui.title.hidden = next !== 'title';
    ui.pause.hidden = next !== 'paused';
    ui.over.hidden = next !== 'over';
    ui.hud.hidden = next === 'title' || next === 'over' || next === 'fatal';
    ui.touch.hidden = !(isTouch && next === 'playing');
    if (next !== 'playing') {
      keys.left = keys.right = false;
      pad.left = pad.right = false;
      drag = null;
      st.dragSteer = 0;
      ui.hint.hidden = true;
    }
    if (next === 'title') refreshTitleRecords();
  }

  function resetRun() {
    for (var i = 0; i < sections.length; i++) {
      scene.remove(sections[i].mesh);
      if (sections[i].mesh.geometry) sections[i].mesh.geometry.dispose();
    }
    sections = [];
    for (var j = 0; j < items.length; j++) if (items[j].mesh.parent) scene.remove(items[j].mesh);
    items = [];
    for (var k = 0; k < obstacles.length; k++) {
      var o = obstacles[k];
      if (o.group) { if (o.group.parent) scene.remove(o.group); }
      else if (o.mesh.parent) scene.remove(o.mesh);
    }
    obstacles = [];
    for (var p = 0; p < particles.length; p++) { particles[p].life = 0; particles[p].mesh.visible = false; }
    genS = -26; lastGapEnd = -100; lastObstacleS = -100; lastNarrowEnd = -100; lastKind = 'solid';
    st.s = 0; st.d = 0; st.vd = 0; st.jy = 0; st.vy = 0; st.grounded = true;
    st.score = 0; st.cheese = 0; st.combo = 0; st.comboT = 0; st.maxCombo = 0;
    st.fever = 0; st.feverTime = 0; st.stage = 1; st.falling = false; st.fallReason = 'gap'; st.fallT = 0;
    st.steer = 0; st.dragSteer = 0; st.speed = CFG[st.difficulty].baseSpeed;
    lean = 0; mouseSway = 0; mouseSwayV = 0; squash = 0; feverGlow = 0; feverEmit = 0; shake = 0; camSwoop = 0;
    while (genS < st.s + AHEAD) generateNext();
    resetScenery();
    syncPlayer(0.016);
    updateHUD();
    camInit = false;
  }

  function start() {
    sfx.ensure();
    resetRun();
    camSwoop = 1;
    setState('playing');
    sfx.start();
    showBanner('출발!', '', 900);
    hintTimer = 7;
    ui.hint.textContent = isTouch ? '화면을 좌우로 밀거나 ◀ ▶ 버튼 · 탭·점프 버튼으로 점프' : '← → 또는 A D 로 균형 · Space / ↑ 로 점프';
    ui.hint.hidden = false;
  }
  function pause() { if (state !== 'playing') return; setState('paused'); }
  function resume() { if (state !== 'paused') return; setState('playing'); }
  function goTitle() { resetRun(); setState('title'); }

  function doJump() {
    if (state !== 'playing' || st.falling || !st.grounded) return;
    st.grounded = false;
    st.vy = JUMP_V;
    st.jy = 0.001;
    sfx.jump();
  }

  function onLand() {
    squash = 1;
    sfx.land();
  }

  function collectItem(it) {
    it.got = true;
    it.mesh.visible = false;
    st.cheese += 1;
    st.combo = Math.min(st.combo + 1, 10);
    if (st.combo > st.maxCombo) st.maxCombo = st.combo;
    st.comboT = 3.0;
    st.score += 10 * Math.max(1, st.combo) * (st.feverTime > 0 ? 2 : 1);
    if (st.feverTime <= 0) st.fever = Math.min(1, st.fever + FEVER_PER);
    sfx.collect(st.combo);
    it.mesh.getWorldPosition(_tmp);
    spawnParticles(_tmp, 5, 1.6, 0.9);
    ui.comboChip.classList.remove('is-pop');
    void ui.comboChip.offsetWidth;
    ui.comboChip.classList.add('is-pop');
  }

  function startFever() {
    st.feverTime = CFG[st.difficulty].feverTime;
    st.fever = 1;
    showBanner('치즈 피버! 슈퍼 롤!', 'gold', 1800);
    sfx.fever();
    shake = 0.5;
    toWorld(st.s, st.d, st.jy + 1.0, _tmp);
    spawnParticles(_tmp, 12, 3.2, 1.2);
  }

  function smash(o) {
    o.dead = true;
    if (o.group) o.group.visible = false; else o.mesh.visible = false;
    st.score += 30;
    o.mesh.getWorldPosition(_tmp);
    _tmp.y += 0.5;
    spawnParticles(_tmp, 10, 3.0, 1.2);
    sfx.smash();
    shake = 0.8;
  }

  function onMilestone(stage) {
    st.score += 100 * stage;
    showBanner('스테이지 ' + stage + ' · ' + ((stage - 1) * STAGE_LEN) + 'm 돌파!', 'sky', 1900);
    sfx.milestone();
    toWorld(st.s + 2, st.d, 2.4, _tmp);
    spawnParticles(_tmp, 14, 3.4, 1.4);
  }

  function beginFall(reason) {
    if (st.falling) return;
    st.falling = true;
    st.fallReason = reason;
    st.fallT = 0;
    st.grounded = false;
    if (reason === 'obstacle') {
      st.vy = 5.2;
      st.vd = (Math.random() < 0.5 ? -1 : 1) * 2.6;
      sfx.crash();
      shake = 1;
    } else {
      st.vy = -1.2;
      sfx.fall();
    }
  }

  function endRun(reason) {
    if (state === 'over') return;
    var sc = Math.max(0, Math.floor(st.score));
    var dist = Math.floor(st.s);
    var diff = st.difficulty;
    var prev = store.best[diff] || 0;
    var isNew = sc > prev;
    if (isNew) store.best[diff] = sc;
    if (dist > (store.bestDist[diff] || 0)) store.bestDist[diff] = dist;
    store.totalCheese = (store.totalCheese || 0) + st.cheese;
    saveStore();
    ui.overReason.textContent = reason === 'gap' ? '하늘 다리 구멍에 빠졌어요' : reason === 'edge' ? '다리 밖으로 굴러떨어졌어요' : '장애물에 부딪혔어요';
    ui.overNew.hidden = !isNew;
    ui.overScore.textContent = fmt(sc);
    ui.overDist.textContent = fmt(dist) + 'm';
    ui.overCheese.textContent = fmt(st.cheese) + '개';
    ui.overCombo.textContent = 'x' + Math.max(1, st.maxCombo);
    ui.overStage.textContent = String(st.stage);
    ui.overBest.textContent = CFG[diff].label + ' 최고 점수 ' + fmt(store.best[diff]) + '점';
    setState('over');
  }

  function updatePlaying(dt) {
    var cfg = CFG[st.difficulty];

    if (st.feverTime > 0) {
      st.feverTime -= dt;
      if (st.feverTime <= 0) {
        st.feverTime = 0;
        st.fever = 0;
        showBanner('피버 끝!', 'sky', 1200);
        sfx.feverEnd();
      }
    }

    if (st.falling) {
      st.fallT += dt;
      st.vy -= GRAV * dt;
      st.jy += st.vy * dt;
      st.d += st.vd * dt;
      st.vd *= Math.exp(-1.2 * dt);
      st.speed *= Math.exp(-2.4 * dt);
      st.s += st.speed * dt;
      st.dragSteer = 0;
      if (st.jy < -6.5 || st.fallT > 2.4) endRun(st.fallReason);
      return;
    }

    // 속도
    var base = Math.min(cfg.maxSpeed, cfg.baseSpeed + cfg.speedGrow * st.s) * (1 + Math.min(st.stage - 1, 6) * 0.02);
    var target = base * (st.feverTime > 0 ? FEVER_BOOST : 1);
    st.speed += (target - st.speed) * Math.min(1, dt * 3.0);

    // 좌우 균형
    var u = 0;
    if (keys.left || pad.left) u -= 1;
    if (keys.right || pad.right) u += 1;
    u += st.dragSteer;
    u = clamp(u, -1, 1);
    st.steer = u;
    if (u !== 0) st.vd += u * cfg.steer * (st.feverTime > 0 ? 0.75 : 1) * dt;
    st.vd *= Math.exp(-5.4 * dt);
    st.vd = clamp(st.vd, -6.5, 6.5);
    st.d += st.vd * dt;

    var ds = st.speed * dt;
    st.s += ds;
    st.score += ds * (st.feverTime > 0 ? 1.5 : 1);

    // 점프
    if (!st.grounded) {
      st.vy -= GRAV * dt;
      st.jy += st.vy * dt;
      if (st.jy <= 0) {
        st.jy = 0;
        st.vy = 0;
        st.grounded = true;
        onLand();
      }
    }

    // 발 디딜 곳 확인
    var sec = sectionAt(st.s);
    if (st.grounded) {
      if (!sec || sec.kind === 'gap') { beginFall('gap'); return; }
      if (Math.abs(st.d) > sec.width / 2 + 0.1) { beginFall('edge'); return; }
    }

    // 장애물
    for (var i = 0; i < obstacles.length; i++) {
      var o = obstacles[i];
      if (o.dead) continue;
      var dzs = o.s - st.s;
      if (dzs > 2 || dzs < -2) continue;
      if (Math.abs(dzs) < o.halfLen + 0.55 && Math.abs(st.d - o.d) < o.halfW + R * 0.92 && st.jy < o.h - 0.06) {
        if (st.feverTime > 0) smash(o);
        else { beginFall('obstacle'); return; }
      }
    }

    // 미니 치즈
    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      if (it.got) continue;
      var dz = it.s - st.s;
      if (dz < -2 || dz > 11) continue;
      if (st.feverTime > 0 && dz > -2 && dz < 10 && Math.abs(it.d - st.d) < 5.5) it.pull = true;
      if (it.pull) {
        var kk = Math.min(1, dt * 7);
        it.s += (st.s + 0.4 - it.s) * kk;
        it.d += (st.d - it.d) * kk;
        it.y += (st.jy + 1.05 - it.y) * kk;
      }
      if (Math.abs(it.s - st.s) < 0.95 && Math.abs(it.d - st.d) < 1.0 && it.y > st.jy - 0.35 && it.y < st.jy + 2.75) collectItem(it);
    }

    // 콤보 유지 시간
    if (st.comboT > 0) {
      st.comboT -= dt;
      if (st.comboT <= 0) st.combo = 0;
    }

    // 피버 시작
    if (st.fever >= 1 && st.feverTime <= 0) startFever();

    // 500m 스테이지
    var stage = Math.floor(st.s / STAGE_LEN) + 1;
    if (stage > st.stage) {
      st.stage = stage;
      onMilestone(stage);
    }

    // 피버 꼬리 파티클
    if (st.feverTime > 0) {
      feverEmit += dt;
      if (feverEmit > 0.045) {
        feverEmit = 0;
        toWorld(st.s - 0.4, st.d + rand(-0.5, 0.5), st.jy + rand(0.3, 1.7), _tmp);
        spawnParticles(_tmp, 1, 1.3, 0.3);
      }
    }

    // 월드 스트리밍
    while (genS < st.s + AHEAD) generateNext();
    prune();

    if (hintTimer > 0) {
      hintTimer -= dt;
      if (hintTimer <= 0) ui.hint.hidden = true;
    }
  }

  // ── HUD ──────────────────────────────────────────────────────
  var hudCache = { d: -1, s: -1, c: -1, combo: -1, comboHidden: null, stage: -1, fever: -1, feverActive: null, feverW: -1 };
  function updateHUD() {
    var d = Math.floor(st.s), sc = Math.floor(st.score), c = st.cheese;
    if (d !== hudCache.d) { ui.dist.textContent = fmt(d); hudCache.d = d; }
    if (sc !== hudCache.s) { ui.score.textContent = fmt(sc); hudCache.s = sc; }
    if (c !== hudCache.c) { ui.cheese.textContent = fmt(c); hudCache.c = c; }
    var comboShown = st.combo >= 2;
    if (comboShown !== hudCache.comboHidden) { ui.comboChip.hidden = !comboShown; hudCache.comboHidden = comboShown; }
    if (st.combo !== hudCache.combo) { ui.combo.textContent = String(Math.min(st.combo, 10)); hudCache.combo = st.combo; }
    if (st.stage !== hudCache.stage) { ui.stageChip.textContent = '스테이지 ' + st.stage; hudCache.stage = st.stage; }
    var feverActive = st.feverTime > 0;
    if (feverActive !== hudCache.feverActive) { ui.fever.classList.toggle('is-fever', feverActive); hudCache.feverActive = feverActive; }
    var fv = feverActive ? Math.ceil(st.feverTime) + '초' : Math.round(st.fever * 100) + '%';
    if (fv !== hudCache.fever) { ui.feverVal.textContent = fv; hudCache.fever = fv; }
    var w = Math.round((feverActive ? Math.min(1, st.feverTime / CFG[st.difficulty].feverTime) : st.fever) * 100);
    if (w !== hudCache.feverW) { ui.feverFill.style.width = w + '%'; hudCache.feverW = w; }
  }

  var bannerTimer = 0;
  function showBanner(text, variant, ms) {
    ui.banner.className = 'banner';
    void ui.banner.offsetWidth;
    ui.banner.textContent = text;
    ui.banner.className = 'banner show' + (variant ? ' ' + variant : '');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(function () { ui.banner.className = 'banner'; }, ms || 1500);
  }

  // ── 시각 동기화 ──────────────────────────────────────────────
  function syncPlayer(dt) {
    toWorld(st.s, st.d, st.jy, playerRoot.position);
    playerRoot.rotation.y = yawAt(st.s);

    var targetLean = clamp(-st.vd * 0.10 - st.steer * 0.07, -0.42, 0.42);
    if (st.falling) targetLean = clamp(st.vd * 0.16, -0.6, 0.6);
    lean += (targetLean - lean) * Math.min(1, dt * 12);
    rollPivot.rotation.z = lean;
    playerRoot.rotation.z = lean * 0.15;

    if (state === 'playing' && !st.falling) {
      wheelMesh.rotation.x -= (st.speed * dt) / R;
    }

    // 쥐 균형 스프링
    var swayTarget = -lean * 1.3 + (st.falling ? 0.45 : 0);
    mouseSwayV += (swayTarget - mouseSway) * 95 * dt;
    mouseSwayV *= Math.exp(-10 * dt);
    mouseSway = clamp(mouseSway + mouseSwayV * dt, -0.85, 0.85);
    charRoot.rotation.z = mouseSway;
    charRoot.rotation.x = (st.falling ? -0.45 : 0) + squash * 0.14;

    // 발 종종걸음
    var moving = (state === 'playing' && st.grounded && !st.falling);
    if (moving) legPhase += dt * (6 + st.speed * 1.65);
    else if (state === 'title') legPhase += dt * 2.6;
    var swing = moving ? Math.sin(legPhase) * 0.62 : (state === 'title' ? Math.sin(legPhase) * 0.16 : 0);
    var tuck = (!st.grounded || st.falling) ? 0.65 : 0;
    footL.rotation.x += ((swing + tuck) - footL.rotation.x) * Math.min(1, dt * 18);
    footR.rotation.x += ((-swing + tuck) - footR.rotation.x) * Math.min(1, dt * 18);

    // 팔 균형
    var armLT = -0.22 - mouseSway * 1.4, armRT = 0.22 - mouseSway * 1.4;
    armL.rotation.z += (armLT - armL.rotation.z) * Math.min(1, dt * 14);
    armR.rotation.z += (armRT - armR.rotation.z) * Math.min(1, dt * 14);

    // 귀 · 목도리 · 꼬리
    earL.rotation.z = activeChar.earBaseL + Math.sin(time * 7) * 0.08 + mouseSway * 0.3;
    earR.rotation.z = activeChar.earBaseR - Math.sin(time * 7) * 0.08 + mouseSway * 0.3;
    var spd = state === 'playing' ? Math.min(st.speed, 24) : 4;
    scarfTail.rotation.x = -(0.55 + Math.sin(time * 10.5) * 0.22 + spd * 0.022);
    tailGroup.rotation.y = Math.sin(time * 9) * 0.45 + mouseSway * 0.8;
    tailGroup.rotation.x = Math.sin(time * 6.3) * 0.12;

    // 몸통 통통
    var bob = moving ? Math.abs(Math.sin(legPhase)) * 0.05 : Math.sin(time * 2.2) * 0.02;
    charRoot.position.y = R + bob;

    squash *= Math.exp(-9 * dt);

    // 피버 발광
    var fvTarget = st.feverTime > 0 ? 1 : 0;
    feverGlow += (fvTarget - feverGlow) * Math.min(1, dt * 8);
    var em = feverGlow * (0.42 + 0.18 * Math.sin(time * 14));
    wheelMatRim.emissiveIntensity = em;
    wheelMatFace.emissiveIntensity = em;
  }

  function updateWorldItems(dt) {
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it.got) continue;
      it.t += dt;
      toWorld(it.s, it.d, it.y + Math.sin(it.t * 3.2) * 0.1, it.mesh.position);
      it.mesh.rotation.y = it.t * 2.6 + it.seed;
    }
    for (var j = 0; j < obstacles.length; j++) {
      var o = obstacles[j];
      if (o.dead || o.type !== 'log') continue;
      o.mesh.rotation.x -= dt * (state === 'playing' ? Math.max(4, st.speed / 0.5) : 2.1);
    }
  }

  function updateCamera(dt) {
    var t = time;
    var a = camera.aspect;
    if (state === 'title') {
      var wide = a >= 1.0;
      if (wide) {
        var sAhead = 7.8 + Math.sin(t * 0.32) * 0.35;
        toWorld(sAhead, 1.9 + Math.sin(t * 0.27) * 0.6, 3.1 + Math.sin(t * 0.21) * 0.25, camDes);
        toWorld(-2.0, -1.3, -0.4, lookDes);
      } else {
        toWorld(11.0 + Math.sin(t * 0.32) * 0.35, 0.5 + Math.sin(t * 0.27) * 0.8, 3.0 + Math.sin(t * 0.21) * 0.15, camDes);
        toWorld(-2.0, 0, -4.0, lookDes);
      }
    } else {
      var back = a < 0.8 ? 10.4 : (a < 1.2 ? 10.0 : 9.6);
      var up = a < 0.8 ? 5.3 : (a < 1.2 ? 5.0 : 4.4);
      toWorld(st.s - back, st.d * 0.28, up + camSwoop * camSwoop * 6.5, camDes);
      toWorld(st.s + 5.2, st.d * 0.45, 1.05 + st.jy * 0.32, lookDes);
    }
    var k = 1 - Math.exp(-(state === 'title' ? 4.5 : 8.5) * dt);
    if (!camInit) { camPos.copy(camDes); camLook.copy(lookDes); camInit = true; }
    camPos.lerp(camDes, k);
    camLook.lerp(lookDes, k);
    camera.position.copy(camPos);
    if (shake > 0.001) {
      camera.position.x += (Math.random() - 0.5) * shake * 0.35;
      camera.position.y += (Math.random() - 0.5) * shake * 0.35;
      shake *= Math.exp(-7 * dt);
    }
    camera.lookAt(camLook);
    if (state === 'playing') camera.rotation.z += -lean * 0.08;
    if (skyMesh) skyMesh.position.copy(camera.position);
    if (sun) {
      sun.position.set(camPos.x + 9, camPos.y + 17, camPos.z + 7);
      sun.target.position.set(camPos.x, 1, camPos.z - 6);
      sun.target.updateMatrixWorld();
    }
  }

  // ── 입력 ─────────────────────────────────────────────────────
  function bindHold(el, down, up) {
    el.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      el.classList.add('is-down');
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      down();
    });
    function release() { el.classList.remove('is-down'); up(); }
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
  }
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var wasTap = drag.moved < 12 && (performance.now() - drag.t) < 330;
    if (wasTap && e.pointerType !== 'mouse') doJump();
    st.dragSteer = 0;
    drag = null;
  }

  function bindUI() {
    // 버튼
    ui.btnStart.addEventListener('click', start);
    ui.btnPause.addEventListener('click', pause);
    ui.btnSound.addEventListener('click', toggleMute);
    ui.btnResume.addEventListener('click', resume);
    ui.btnRestart.addEventListener('click', start);
    ui.btnQuit.addEventListener('click', goTitle);
    ui.btnPauseSound.addEventListener('click', toggleMute);
    ui.btnRetry.addEventListener('click', start);
    ui.btnHome.addEventListener('click', goTitle);
    ui.fatalBtn.addEventListener('click', function () { location.reload(); });
    for (var i = 0; i < ui.diffBtns.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () { setDifficulty(btn.getAttribute('data-diff')); });
      })(ui.diffBtns[i]);
    }
    for (var sk = 0; sk < ui.skinBtns.length; sk++) {
      (function (btn) {
        btn.addEventListener('click', function () { if (state === 'title') applySkin(btn.getAttribute('data-skin')); });
      })(ui.skinBtns[sk]);
    }

    // 터치 패드
    bindHold(ui.padL, function () { pad.left = true; }, function () { pad.left = false; });
    bindHold(ui.padR, function () { pad.right = true; }, function () { pad.right = false; });
    ui.padJump.addEventListener('pointerdown', function (e) { e.preventDefault(); ui.padJump.classList.add('is-down'); doJump(); });
    function jup() { ui.padJump.classList.remove('is-down'); }
    ui.padJump.addEventListener('pointerup', jup);
    ui.padJump.addEventListener('pointercancel', jup);
    ui.padJump.addEventListener('lostpointercapture', jup);

    // 캔버스 드래그(좌우 조종) · 탭(점프) · 위로 스와이프(점프)
    canvas.addEventListener('pointerdown', function (e) {
      if (state !== 'playing') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, jumped: false };
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.moved = Math.max(drag.moved, Math.sqrt(dx * dx + dy * dy));
      st.dragSteer = clamp(dx / 56, -1, 1);
      if (e.pointerType !== 'mouse' && !drag.jumped && dy < -34 && Math.abs(dy) > Math.abs(dx)) {
        drag.jumped = true;
        doJump();
      }
    });
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // 키보드
    window.addEventListener('keydown', function (e) {
      var c = e.code;
      if (c === 'ArrowLeft' || c === 'KeyA') { keys.left = true; if (state === 'playing') e.preventDefault(); }
      else if (c === 'ArrowRight' || c === 'KeyD') { keys.right = true; if (state === 'playing') e.preventDefault(); }
      else if (c === 'Space' || c === 'ArrowUp' || c === 'KeyW') {
        if (state === 'playing') { e.preventDefault(); if (!e.repeat) doJump(); }
        else if (state === 'title' && !e.repeat && e.target === document.body) { e.preventDefault(); start(); }
      } else if (c === 'KeyP' || c === 'Escape') {
        if (state === 'playing') { e.preventDefault(); pause(); }
        else if (state === 'paused') { e.preventDefault(); resume(); }
      } else if (c === 'KeyM') { toggleMute(); }
      else if (c === 'Enter' && state === 'title' && e.target === document.body) { e.preventDefault(); start(); }
    });
    window.addEventListener('keyup', function (e) {
      var c = e.code;
      if (c === 'ArrowLeft' || c === 'KeyA') keys.left = false;
      else if (c === 'ArrowRight' || c === 'KeyD') keys.right = false;
    });
    function releaseAll() {
      keys.left = keys.right = false;
      pad.left = pad.right = false;
      st.dragSteer = 0;
      drag = null;
    }
    window.addEventListener('blur', function () {
      releaseAll();
      if (state === 'playing') pause();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { releaseAll(); if (state === 'playing') pause(); }
    });
    window.addEventListener('contextmenu', function (e) { if (e.target === canvas) e.preventDefault(); });
  }

  // ── 렌더 루프 ────────────────────────────────────────────────
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = (ts - lastTs) / 1000;
    lastTs = ts;
    if (!(dt > 0)) dt = 0.016;
    if (dt > 0.05) dt = 0.05;
    time += dt;

    if (state === 'playing') updatePlaying(dt);
    if (state !== 'paused') {
      if (camSwoop > 0) camSwoop = Math.max(0, camSwoop - dt / 0.9);
      updateScenery(dt);
      updateWorldItems(dt);
      updateParticles(dt);
      syncPlayer(dt);
      updateCamera(dt);
    }
    updateHUD();
    renderer.render(scene, camera);
  }

  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    var a = camera.aspect;
    camera.fov = a < 0.8 ? 74 : (a < 1.2 ? 66 : 56);
    camera.updateProjectionMatrix();
  }

  function showFatal(kind) {
    ui.fatal.hidden = false;
    if (kind === 'webgl') {
      ui.fatalTitle.textContent = '이 브라우저에서는 3D를 열 수 없어요';
      ui.fatalSub.textContent = 'WebGL을 지원하는 브라우저(크롬·사파리·엣지 최신 버전)에서 다시 열어 주세요.';
    }
  }

  // ── 초기화 ───────────────────────────────────────────────────
  function init() {
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    } catch (e) { showFatal('webgl'); return; }

    renderer.setClearColor(0xbfe6ff, 1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;

    scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xbfe6ff, 46, 106);
    camera = new THREE.PerspectiveCamera(66, 1, 0.1, 600);

    _tmp = new THREE.Vector3(); _tmp2 = new THREE.Vector3();
    _UP = new THREE.Vector3(0, 1, 0);
    _m4 = new THREE.Matrix4(); _q = new THREE.Quaternion(); _p = new THREE.Vector3(); _s3 = new THREE.Vector3();
    _n3 = new THREE.Matrix3(); _v = new THREE.Vector3(); _n = new THREE.Vector3(); _col = new THREE.Color(); _YQ = new THREE.Quaternion();
    camPos = new THREE.Vector3(); camLook = new THREE.Vector3(); camDes = new THREE.Vector3(); lookDes = new THREE.Vector3();

    // 공용 지오메트리 · 재질
    G_BOX = new THREE.BoxGeometry(1, 1, 1);
    G_CYL = new THREE.CylinderGeometry(1, 1, 1, 8);
    G_BALL = new THREE.SphereGeometry(1, 10, 8);
    MERGE_MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
    wedgeGeo = makeWedgeGeo();
    wedgeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.05, emissive: 0xffa21a, emissiveIntensity: 0.22 });
    logGeo = makeLogGeo();
    trapGeo = makeTrapGeo();
    trapMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.04 });

    // 하늘 그늘이 있는 돔
    var skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x2f8fe6) },
        midColor: { value: new THREE.Color(0xb7e4ff) },
        botColor: { value: new THREE.Color(0xeaf7ff) }
      },
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 topColor; uniform vec3 midColor; uniform vec3 botColor; varying vec3 vP;\n' +
        'void main(){ float h = normalize(vP).y; vec3 c; if (h > 0.0) { c = mix(midColor, topColor, pow(smoothstep(0.0, 0.62, h), 0.85)); } else { c = mix(midColor, botColor, smoothstep(0.0, -0.4, h)); } gl_FragColor = vec4(c, 1.0);\n' +
        '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    skyMesh = new THREE.Mesh(new THREE.SphereGeometry(280, 28, 16), skyMat);
    skyMesh.frustumCulled = false;
    scene.add(skyMesh);

    // 조명
    var hemi = new THREE.HemisphereLight(0xe8f6ff, 0x8fbf76, 1.25);
    scene.add(hemi);
    sun = new THREE.DirectionalLight(0xfff2d8, 2.3);
    sun.position.set(9, 17, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -10;
    sun.shadow.camera.right = 10;
    sun.shadow.camera.top = 10;
    sun.shadow.camera.bottom = -10;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 50;
    sun.shadow.bias = -0.0008;
    scene.add(sun);
    scene.add(sun.target);

    buildPlayer();
    initScenery();
    initParticles();
    bindUI();
    refreshSoundUI();
    ui.titleHint.textContent = isTouch
      ? '화면을 좌우로 밀거나 ◀ ▶ 버튼 · 탭하거나 점프 버튼으로 점프'
      : '← → 또는 A D 로 균형 · Space / ↑ / W 점프 · P 일시정지';

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', function () { setTimeout(resize, 150); });

    resetRun();
    setState('title');
    requestAnimationFrame(function (ts) { lastTs = ts; requestAnimationFrame(frame); });
  }

  function fatal() {
    ui.fatal.hidden = false;
  }

  // ── 테스트·디버그용 공개 API ──────────────────────────────────
  window.CheeseRoll = {
    version: '1.0',
    getState: function () {
      return {
        state: state, difficulty: st.difficulty, s: st.s, d: st.d, vd: st.vd, jy: st.jy, grounded: st.grounded, steer: st.steer, dragSteer: st.dragSteer,
        score: st.score, cheese: st.cheese, combo: st.combo, maxCombo: st.maxCombo, fever: st.fever, feverTime: st.feverTime,
        stage: st.stage, speed: st.speed, falling: st.falling, fallReason: st.fallReason, sections: sections.length, items: items.length, obstacles: obstacles.length,
        best: store.best, bestDist: store.bestDist, totalCheese: store.totalCheese, muted: muted, skin: activeSkin
      };
    },
    start: start, pause: pause, resume: resume, jump: doJump, setDifficulty: setDifficulty,
    setSkin: function (skin) { if (state === 'title') applySkin(skin); },
    setInput: function (inp) { if (inp) { if (typeof inp.left === 'boolean') keys.left = inp.left; if (typeof inp.right === 'boolean') keys.right = inp.right; } },
    peek: function (range) {
      var r = range || 16, out = { sections: [], obstacles: [], items: [] };
      for (var i = 0; i < sections.length; i++) {
        var sc = sections[i];
        if (sc.s1 > st.s && sc.s0 < st.s + r) out.sections.push({ s0: sc.s0, s1: sc.s1, kind: sc.kind, width: sc.width });
      }
      for (var j = 0; j < obstacles.length; j++) {
        var o = obstacles[j];
        if (!o.dead && o.s > st.s - 1 && o.s < st.s + r) out.obstacles.push({ s: o.s, d: o.d, halfW: o.halfW, halfLen: o.halfLen, h: o.h, type: o.type });
      }
      for (var k = 0; k < items.length; k++) {
        var it = items[k];
        if (!it.got && it.s > st.s - 1 && it.s < st.s + r) out.items.push({ s: it.s, d: it.d, y: it.y });
      }
      return out;
    },
    forceFever: function () { if (state === 'playing') { st.fever = 1; startFever(); } },
    forceOver: function (reason) { if (state === 'playing') { endRun(reason || 'edge'); } },
    renderInfo: function () { return renderer ? { calls: renderer.info.render.calls, tris: renderer.info.render.triangles } : null; }
  };

  // ── 부팅: Three.js가 없으면 CDN에서 받아옵니다 ────────────────
  if (window.THREE) {
    init();
  } else {
    var s = document.createElement('script');
    s.src = THREE_CDN;
    s.onload = function () { if (window.THREE) init(); else fatal(); };
    s.onerror = fatal;
    document.head.appendChild(s);
  }
})();
