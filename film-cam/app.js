/* 담다 (DAMDA) — 앱 UI 로직 v3.0 (아날로그 카메라 바디: 필름 다이얼 · 물리 버튼 · 기계식 셔터 · 보정 · 일괄 · 즐겨찾기 · 자동 저장 · PWA) */
(function () {
  'use strict';

  var M = window.DAMDA;
  var E = window.DAMDA_ENGINE;
  var STORE_KEY = 'damda.recipe.v2';
  var FAV_KEY = 'damda.favorites.v2';
  var COUNTER_KEY = 'damda.dayCounter.v2';
  var LEGACY_KEYS = [
    ['moment.recipe.v1', STORE_KEY],
    ['moment.favorites.v1', FAV_KEY],
    ['moment.dayCounter.v1', COUNTER_KEY]
  ];
  var SAVE_PREFIX = 'DAMDA_';
  var MAX_BATCH = 20;
  var PREVIEW_MAX = 1200;
  var THUMB_W = 128;
  var THUMB_H = 160;
  var TOAST_MS = 1200;
  var ASPECT_ORDER = ['3:4', '4:3', '1:1', '9:16'];
  var FOCAL_MM = { '0.5': '15mm', '1': '28mm', '2': '50mm' };

  function $(id) { return document.getElementById(id); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function clampNum(v, min, max, fallback) {
    v = Number(v);
    if (!isFinite(v)) return fallback;
    return v < min ? min : v > max ? max : v;
  }

  /* ══════════════ v1(moment.*) 저장값 자동 마이그레이션 ══════════════ */
  var migratedFromLegacy = false;
  (function migrateLegacy() {
    LEGACY_KEYS.forEach(function (pair) {
      try {
        var oldVal = localStorage.getItem(pair[0]);
        if (oldVal == null) return;
        if (localStorage.getItem(pair[1]) == null) {
          localStorage.setItem(pair[1], oldVal);
          migratedFromLegacy = true;
        }
        localStorage.removeItem(pair[0]);
      } catch (e) { /* 저장소 접근 불가 시 무시 */ }
    });
  })();

  /* ══════════════ 상태 ══════════════ */
  var hadSavedRecipe = false;
  var recipe = loadRecipe();
  var favorites = loadFavorites();
  var currentView = 'camera';
  var source = null;            /* { img, w, h, name, url, blob } */
  var compareToggle = false;
  var holdActive = false;
  var previewBusy = false;
  var previewQueued = false;
  var previewVersion = 0;
  var toastTimer = 0;

  function sanitizeRecipe(raw) {
    var d = M.DEFAULT_RECIPE;
    var r = Object.assign({}, d, raw || {});
    if (!M.BY_ID[r.presetId]) r.presetId = d.presetId;
    if (!M.QUALITIES[r.quality]) r.quality = d.quality;
    if (!M.ASPECTS[r.aspect]) r.aspect = d.aspect;
    r.strength = Math.round(clampNum(r.strength, 0, 100, d.strength));
    r.grain = Math.round(clampNum(r.grain, 0, 100, d.grain));
    r.vignette = Math.round(clampNum(r.vignette, 0, 100, d.vignette));
    r.glow = Math.round(clampNum(r.glow, 0, 100, d.glow));
    r.exposure = Math.round(clampNum(r.exposure, -100, 100, d.exposure));
    r.temp = Math.round(clampNum(r.temp, -100, 100, d.temp));
    r.jpgQuality = clampNum(r.jpgQuality, 0.5, 1, d.jpgQuality);
    r.timer = [0, 3, 10].indexOf(Number(r.timer)) >= 0 ? Number(r.timer) : 0;
    r.grid = !!r.grid;
    r.silent = r.silent !== false;
    return r;
  }

  function loadRecipe() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        hadSavedRecipe = true;
        return sanitizeRecipe(JSON.parse(raw));
      }
    } catch (e) { /* 손상된 저장값은 기본값으로 복구 */ }
    return sanitizeRecipe(null);
  }

  function loadFavorites() {
    try {
      var raw = localStorage.getItem(FAV_KEY);
      if (raw) {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) return arr.filter(function (f) { return f && f.id && f.name && f.recipe; });
      }
    } catch (e) { /* 무시 */ }
    return [];
  }

  function persistRecipe() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(recipe)); } catch (e) { /* 저장 공간 부족 등은 무시 */ }
  }
  function persistFavorites() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(favorites)); } catch (e) { /* 무시 */ }
  }

  function flashAutosave(label) {
    var pill = $('autoSavePill');
    $('autoSaveText').textContent = label || '저장됨';
    pill.classList.add('flash');
    clearTimeout(flashAutosave._t);
    flashAutosave._t = setTimeout(function () {
      pill.classList.remove('flash');
      $('autoSaveText').textContent = '자동 저장';
    }, 900);
  }

  /* ══════════════ 토스트 (헤더 아래 1줄 pill · 1.2초) ══════════════ */
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, TOAST_MS);
  }

  /* ══════════════ 레시피 변경 ══════════════ */
  function setRecipe(patch, opts) {
    opts = opts || {};
    recipe = sanitizeRecipe(Object.assign({}, recipe, patch));
    persistRecipe();
    syncUI();
    if (opts.autosave !== false) flashAutosave('저장됨');
    schedulePreview();
    scheduleThumbs();
  }

  function recipeSnapshot() {
    return {
      presetId: recipe.presetId, strength: recipe.strength, grain: recipe.grain,
      vignette: recipe.vignette, glow: recipe.glow, exposure: recipe.exposure,
      temp: recipe.temp, quality: recipe.quality, jpgQuality: recipe.jpgQuality
    };
  }

  function recipeSummary(r) {
    var p = M.BY_ID[r.presetId];
    if (p.id === 'none') return '무필터';
    return p.name + ' ' + r.strength + '%';
  }

  /* ══════════════ 프리셋 (실제 사진 엔진 썸네일) ══════════════ */
  function renderPresets() {
    var box = $('presetScroller');
    box.innerHTML = '';
    M.PRESETS.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset';
      b.dataset.preset = p.id;
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', p.id === recipe.presetId ? 'true' : 'false');
      b.setAttribute('aria-label', p.name + ' · ' + p.desc);
      var sw = document.createElement('span');
      sw.className = 'swatch';
      var cv = document.createElement('canvas');
      cv.className = 'p-thumb';
      cv.width = THUMB_W; cv.height = THUMB_H;
      cv.setAttribute('aria-hidden', 'true');
      var nm = document.createElement('span');
      nm.className = 'p-name'; nm.textContent = p.name;
      var ds = document.createElement('small');
      ds.textContent = p.desc;
      sw.appendChild(cv);
      b.appendChild(sw); b.appendChild(nm); b.appendChild(ds);
      b.addEventListener('click', function () {
        setRecipe({ presetId: p.id });
        if (p.id !== 'none') toast(p.name + ' · 강도 ' + recipe.strength + '%');
      });
      box.appendChild(b);
    });
  }

  /* ══════════════ 물리 필름 스톡 다이얼 (가로 스크롤 스냅) ══════════════ */
  var rollerItems = [];
  var rollerSyncing = false;
  var rollerDriven = false;
  var rollerRaf = 0;

  function isoLabel(p) {
    if (!p.iso) return 'RAW';
    return String(p.iso).replace(/^ISO\s*/i, 'ASA ');
  }

  function renderFilmRoller() {
    var track = $('filmTrack');
    if (!track) return;
    track.innerHTML = '';
    rollerItems = [];
    M.PRESETS.forEach(function (p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'roller-item';
      b.dataset.preset = p.id;
      b.setAttribute('role', 'option');
      b.setAttribute('aria-selected', p.id === recipe.presetId ? 'true' : 'false');
      b.setAttribute('aria-label', p.name + ' · ' + isoLabel(p));
      var band = document.createElement('span');
      band.className = 'ri-band';
      band.style.setProperty('--sw1', p.swatch[0]);
      band.style.setProperty('--sw2', p.swatch[1]);
      band.style.setProperty('--sw3', p.swatch[2]);
      var nm = document.createElement('span');
      nm.className = 'ri-name'; nm.textContent = p.name;
      var iso = document.createElement('span');
      iso.className = 'ri-iso'; iso.textContent = isoLabel(p);
      b.appendChild(band); b.appendChild(nm); b.appendChild(iso);
      b.addEventListener('click', function () {
        if (recipe.presetId !== p.id) {
          setRecipe({ presetId: p.id });
          if (p.id !== 'none') toast(p.name + ' · 강도 ' + recipe.strength + '%');
        }
        scrollRollerTo(p.id, true);
      });
      track.appendChild(b);
      rollerItems.push(b);
    });
  }

  function rollerCenterIndex() {
    var track = $('filmTrack');
    if (!track || !rollerItems.length) return 0;
    var tr = track.getBoundingClientRect();
    var mid = tr.left + tr.width / 2;
    var best = 0, bestD = Infinity;
    rollerItems.forEach(function (it, i) {
      var r = it.getBoundingClientRect();
      var d = Math.abs((r.left + r.width / 2) - mid);
      if (d < bestD) { bestD = d; best = i; }
    });
    return best;
  }

  function scrollRollerTo(presetId, smooth) {
    var track = $('filmTrack');
    if (!track || !track.clientWidth) return;
    var idx = -1;
    for (var i = 0; i < rollerItems.length; i++) if (rollerItems[i].dataset.preset === presetId) idx = i;
    if (idx < 0) return;
    var it = rollerItems[idx];
    var target = it.offsetLeft + it.offsetWidth / 2 - track.clientWidth / 2;
    var max = track.scrollWidth - track.clientWidth;
    if (target < 0) target = 0;
    if (target > max) target = max;
    if (Math.abs(track.scrollLeft - target) < 2) return;
    rollerSyncing = true;
    clearTimeout(scrollRollerTo._t);
    scrollRollerTo._t = setTimeout(function () { rollerSyncing = false; }, smooth ? 420 : 80);
    if (smooth && track.scrollTo) track.scrollTo({ left: target, behavior: 'smooth' });
    else track.scrollLeft = target;
  }

  function handleRollerScroll() {
    if (rollerSyncing) return;
    if (rollerRaf) return;
    rollerRaf = requestAnimationFrame(function () {
      rollerRaf = 0;
      if (rollerSyncing) return;
      var p = M.PRESETS[rollerCenterIndex()];
      if (p && p.id !== recipe.presetId) {
        rollerDriven = true;
        setRecipe({ presetId: p.id });
        rollerDriven = false;
      }
    });
  }

  function cycleAspect() {
    var cur = ASPECT_ORDER.indexOf(recipe.aspect);
    var next = ASPECT_ORDER[(cur + 1) % ASPECT_ORDER.length];
    setRecipe({ aspect: next });
    toast('화면 비율 ' + next);
  }

  /* 내장 샘플 풍경 사진 (사진을 불러오기 전 필름 썸네일용, 480×600) */
  var samplePhoto = null;
  function buildSamplePhoto() {
    var w = 480, h = 600;
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var x = c.getContext('2d');
    var horizon = h * 0.62;

    /* 하늘: 깊은 남색 → 청회색 → 노을빛 */
    var sky = x.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#243A5E');
    sky.addColorStop(0.42, '#5F7CA3');
    sky.addColorStop(0.74, '#D9A478');
    sky.addColorStop(1, '#F6D8A6');
    x.fillStyle = sky; x.fillRect(0, 0, w, horizon);

    /* 해 */
    var sx = 316, sy = 256, sr = 30;
    var glow = x.createRadialGradient(sx, sy, 0, sx, sy, 210);
    glow.addColorStop(0, 'rgba(255,246,220,0.95)');
    glow.addColorStop(0.22, 'rgba(255,214,150,0.55)');
    glow.addColorStop(1, 'rgba(255,180,110,0)');
    x.fillStyle = glow; x.fillRect(0, 0, w, horizon);
    x.fillStyle = '#FFF7E0'; x.beginPath(); x.arc(sx, sy, sr, 0, Math.PI * 2); x.fill();

    /* 구름 */
    function cloud(cx, cy, rw, rh, a) {
      var g = x.createRadialGradient(cx, cy, 0, cx, cy, rw);
      g.addColorStop(0, 'rgba(255,236,214,' + a + ')');
      g.addColorStop(0.6, 'rgba(250,214,190,' + (a * 0.5) + ')');
      g.addColorStop(1, 'rgba(240,200,180,0)');
      x.save(); x.translate(cx, cy); x.scale(1, rh / rw); x.translate(-cx, -cy);
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, rw, 0, Math.PI * 2); x.fill(); x.restore();
    }
    cloud(110, 120, 95, 30, 0.5);
    cloud(210, 92, 70, 22, 0.35);
    cloud(390, 150, 86, 26, 0.42);
    cloud(60, 210, 70, 20, 0.3);

    /* 먼 산 능선 2겹 */
    function ridge(baseY, amp, color, ph) {
      x.fillStyle = color; x.beginPath(); x.moveTo(0, horizon);
      for (var px = 0; px <= w; px += 4) {
        var yv = baseY
          - amp * (0.55 * Math.sin(px * 0.013 + ph) + 0.3 * Math.sin(px * 0.031 + ph * 2.1) + 0.15 * Math.sin(px * 0.062 + ph));
        x.lineTo(px, yv);
      }
      x.lineTo(w, horizon); x.closePath(); x.fill();
    }
    ridge(horizon - 26, 34, 'rgba(86,104,138,0.85)', 0.6);
    ridge(horizon - 6, 26, 'rgba(42,56,78,0.95)', 2.4);

    /* 호수: 하늘 반영 → 깊은 남색 */
    var lake = x.createLinearGradient(0, horizon, 0, h * 0.9);
    lake.addColorStop(0, '#E2AE7C');
    lake.addColorStop(0.18, '#B8825F');
    lake.addColorStop(0.5, '#45536F');
    lake.addColorStop(1, '#18202E');
    x.fillStyle = lake; x.fillRect(0, horizon, w, h - horizon);

    /* 해 반영 기둥 + 수면 반짝임 */
    var col = x.createLinearGradient(0, horizon, 0, h * 0.86);
    col.addColorStop(0, 'rgba(255,224,168,0.75)');
    col.addColorStop(0.6, 'rgba(255,196,130,0.28)');
    col.addColorStop(1, 'rgba(255,180,110,0)');
    x.fillStyle = col; x.beginPath();
    x.moveTo(sx - 26, horizon); x.lineTo(sx + 26, horizon);
    x.lineTo(sx + 96, h * 0.86); x.lineTo(sx - 84, h * 0.86); x.closePath(); x.fill();
    for (var k = 0; k < 26; k++) {
      var ly = horizon + 8 + k * 8.2;
      var lw = (30 + 70 * (k / 26)) * (0.55 + 0.45 * Math.sin(k * 1.7));
      x.strokeStyle = 'rgba(255,230,190,' + (0.42 * (1 - k / 30)).toFixed(3) + ')';
      x.lineWidth = 2;
      x.beginPath(); x.moveTo(sx - lw / 2 + 12 * Math.sin(k * 0.9), ly); x.lineTo(sx + lw / 2 + 12 * Math.sin(k * 0.9), ly); x.stroke();
    }

    /* 앞쪽 언덕 실루엣 */
    x.fillStyle = '#0E1418'; x.beginPath(); x.moveTo(0, h);
    x.lineTo(0, h * 0.835);
    x.bezierCurveTo(w * 0.18, h * 0.80, w * 0.34, h * 0.855, w * 0.52, h * 0.875);
    x.bezierCurveTo(w * 0.72, h * 0.90, w * 0.86, h * 0.845, w, h * 0.86);
    x.lineTo(w, h); x.closePath(); x.fill();

    /* 작은 오두막 + 따뜻한 창 */
    var hx = 336, hy = 470, hw = 74, hh = 46;
    x.fillStyle = '#12181C';
    x.beginPath(); x.moveTo(hx - 8, hy + hh); x.lineTo(hx - 8, hy + 14); x.lineTo(hx + hw / 2, hy - 14); x.lineTo(hx + hw + 8, hy + 14); x.lineTo(hx + hw + 8, hy + hh); x.closePath(); x.fill();
    var wg = x.createRadialGradient(hx + hw / 2, hy + 28, 0, hx + hw / 2, hy + 28, 34);
    wg.addColorStop(0, 'rgba(255,205,120,0.6)'); wg.addColorStop(1, 'rgba(255,190,110,0)');
    x.fillStyle = wg; x.fillRect(hx - 20, hy - 6, hw + 40, hh + 20);
    x.fillStyle = '#FFCE7E'; x.fillRect(hx + 14, hy + 16, 14, 16);
    x.fillStyle = '#FFB85C'; x.fillRect(hx + 46, hy + 16, 14, 16);

    /* 왼쪽 소나무 실루엣 */
    x.fillStyle = '#0C1114';
    x.fillRect(92, 470, 5, 82);
    [[-1, 430, 34], [1, 444, 30], [-1, 462, 26], [1, 478, 22]].forEach(function (t) {
      x.beginPath();
      x.moveTo(94, t[1] - 26); x.lineTo(94 + t[0] * t[2], t[1] + 6); x.lineTo(94 - t[0] * 4 - (t[0] < 0 ? 0 : 0), t[1] + 6);
      x.closePath(); x.fill();
    });
    x.beginPath(); x.moveTo(94, 400); x.lineTo(128, 440); x.lineTo(60, 440); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(94, 432); x.lineTo(134, 480); x.lineTo(54, 480); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(94, 470); x.lineTo(140, 520); x.lineTo(50, 520); x.closePath(); x.fill();
    return c;
  }

  var thumbTimer = 0;
  var thumbSeq = 0;
  var thumbsBusy = false;

  function getThumbBase() {
    var c = document.createElement('canvas');
    c.width = THUMB_W; c.height = THUMB_H;
    var x = c.getContext('2d', { willReadFrequently: true });
    if (source && source.img) {
      var sw = source.w, sh = source.h;
      var tr = THUMB_W / THUMB_H;
      var cw, ch, sx, sy;
      if (sw / sh > tr) { ch = sh; cw = sh * tr; sx = (sw - cw) / 2; sy = 0; }
      else { cw = sw; ch = sw / tr; sx = 0; sy = (sh - ch) / 2; }
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(source.img, sx, sy, cw, ch, 0, 0, THUMB_W, THUMB_H);
    } else {
      if (!samplePhoto) samplePhoto = buildSamplePhoto();
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.drawImage(samplePhoto, 0, 0, 480, 600, 0, 0, THUMB_W, THUMB_H);
    }
    return c;
  }

  function scheduleThumbs() {
    clearTimeout(thumbTimer);
    thumbTimer = setTimeout(renderThumbs, 70);
  }

  function renderThumbs() {
    var seq = ++thumbSeq;
    thumbsBusy = true;
    var base = getThumbBase();
    var cards = $$('.preset');
    cards.forEach(function (b) {
      var cv = b.querySelector('canvas.p-thumb');
      if (cv) cv.getContext('2d').drawImage(base, 0, 0);
    });
    var i = 0;
    (function step() {
      if (seq !== thumbSeq) return;   /* 더 새 렌더가 시작되면 중단 */
      if (i >= cards.length) { thumbsBusy = false; return; }
      var b = cards[i++];
      var cv = b.querySelector('canvas.p-thumb');
      if (cv) {
        var rec = Object.assign({}, recipe, { presetId: b.dataset.preset });
        try { E.processCanvas(cv, rec, {}); } catch (err) { /* 썸네일 실패는 무시 */ }
      }
      setTimeout(step, 0);
    })();
  }

  /* ══════════════ UI 동기화 ══════════════ */
  var SLIDERS = [
    { key: 'strength', id: 'rngStrength', out: 'valStrength', min: 0, max: 100, fmt: function (v) { return v + '%'; } },
    { key: 'grain', id: 'rngGrain', out: 'valGrain', min: 0, max: 100, fmt: function (v) { return String(v); } },
    { key: 'vignette', id: 'rngVignette', out: 'valVignette', min: 0, max: 100, fmt: function (v) { return String(v); } },
    { key: 'glow', id: 'rngGlow', out: 'valGlow', min: 0, max: 100, fmt: function (v) { return String(v); } },
    { key: 'exposure', id: 'rngExposure', out: 'valExposure', min: -100, max: 100, fmt: function (v) { return (v > 0 ? '+' : '') + v; } },
    { key: 'temp', id: 'rngTemp', out: 'valTemp', min: -100, max: 100, fmt: function (v) { return (v > 0 ? '+' : '') + v; } }
  ];

  function setSliderFill(el) {
    var min = Number(el.min), max = Number(el.max), v = Number(el.value);
    var pct = max === min ? 0 : ((v - min) / (max - min)) * 100;
    el.style.setProperty('--pct', pct.toFixed(1) + '%');
  }
  function setSliderValue(el, v) {
    el.value = v;
    setSliderFill(el);
  }
  function aspectCss(a) {
    var p = M.ASPECTS[a] || M.ASPECTS['3:4'];
    return p[0] + ' / ' + p[1];
  }

  function layoutCamera() {
    var wrap = $('camWrap'), stage = $('camStage'), bezel = $('vfBezel');
    if (!wrap || !stage) return;
    var W = wrap.clientWidth, H = wrap.clientHeight;
    if (bezel) {
      var cs = getComputedStyle(bezel);
      W -= (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0);
      H -= (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    }
    if (W <= 0 || H <= 0) return;
    var a = M.ASPECTS[recipe.aspect] || M.ASPECTS['3:4'];
    var ar = a[0] / a[1];
    var w = Math.min(W, H * ar);
    var h = w / ar;
    stage.style.width = Math.max(1, Math.floor(w)) + 'px';
    stage.style.height = Math.max(1, Math.floor(h)) + 'px';
    stage.style.aspectRatio = a[0] + ' / ' + a[1];
  }

  function timerText(t) { return t ? (t + 's') : 'OFF'; }

  function syncUI() {
    /* 프리셋 */
    $$('.preset').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.preset === recipe.presetId ? 'true' : 'false'); });
    var p = M.BY_ID[recipe.presetId];
    $('presetLabel').textContent = p.id === 'none' ? '무필터 · 원본 그대로' : p.name + ' · ' + p.desc;

    /* 슬라이더 */
    SLIDERS.forEach(function (s) {
      var el = $(s.id);
      setSliderValue(el, recipe[s.key]);
      $(s.out).textContent = s.fmt(recipe[s.key]);
      var filmKey = s.key === 'strength' || s.key === 'grain' || s.key === 'vignette' || s.key === 'glow';
      el.disabled = p.id === 'none' && filmKey;
    });
    var none = p.id === 'none';
    $('filmSliders').classList.toggle('dim', none);
    $('noneNote').hidden = !none;

    /* 화질 */
    $$('#qualitySeg button').forEach(function (b) { b.classList.toggle('active', b.dataset.quality === recipe.quality); });
    $('qualityNote').textContent = M.QUALITIES[recipe.quality].hint;
    var jpgEl = $('rngJpg');
    setSliderValue(jpgEl, Math.round(recipe.jpgQuality * 100));
    $('valJpg').textContent = recipe.jpgQuality.toFixed(2);

    /* 카메라 (아날로그 물리 컨트롤) */
    var ratioBtn = $('btnRatio');
    if (ratioBtn) {
      $('ratioLabel').textContent = recipe.aspect;
      var nextAspect = ASPECT_ORDER[(ASPECT_ORDER.indexOf(recipe.aspect) + 1) % ASPECT_ORDER.length];
      ratioBtn.setAttribute('aria-label', '화면 비율 ' + recipe.aspect + ', 누르면 ' + nextAspect);
    }
    $$('.roller-item').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.preset === recipe.presetId ? 'true' : 'false'); });
    if (!rollerDriven && currentView === 'camera') scrollRollerTo(recipe.presetId, true);
    $('btnGrid').setAttribute('aria-pressed', String(!!recipe.grid));
    $('camGrid').classList.toggle('on', !!recipe.grid);
    $('btnSilent').setAttribute('aria-pressed', String(!!recipe.silent));
    $('btnSilent').querySelector('.ic-slash').style.opacity = recipe.silent ? '1' : '0';
    $('btnSilent').querySelector('.ic-vol').style.opacity = recipe.silent ? '0' : '1';
    $('btnSilent').setAttribute('aria-label', recipe.silent ? '무음 셔터 켜짐' : '셔터음 켜짐');
    var timerBtn = $('btnTimer');
    timerBtn.dataset.timer = String(recipe.timer);
    timerBtn.setAttribute('aria-pressed', String(recipe.timer > 0));
    timerBtn.setAttribute('aria-label', '타이머 ' + timerText(recipe.timer) + (recipe.timer === 0 ? ' (누르면 3초)' : recipe.timer === 3 ? ' (누르면 10초)' : ' (누르면 끄기)'));
    $('timerLabel').textContent = timerText(recipe.timer);

    var stage = $('camStage');
    stage.style.aspectRatio = aspectCss(recipe.aspect);
    stage.dataset.ratio = recipe.aspect;
   $$('#zoomSeg button').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.zoom) === cam.zoom); });

    /* 요약 */
    $('batchRecipeSummary').innerHTML = '';
    $('batchRecipeSummary').append('현재 레시피 · ');
    var strong = document.createElement('b');
    strong.textContent = recipeSummary(recipe);
    $('batchRecipeSummary').append(strong);

    updateMeta();
    layoutCamera();
  }

  function updateMeta() {
    var el = $('outputMeta');
    if (!source) { el.textContent = '사진을 불러오면 출력 크기가 표시돼요'; return; }
    var ts = E.targetSize(source.w, source.h, recipe);
    var q = M.QUALITIES[recipe.quality];
    el.textContent = '출력 ' + ts.w + '×' + ts.h + 'px · ' + q.label + ' · JPG ' + Math.round(recipe.jpgQuality * 100) + '%';
  }

  /* ══════════════ 보정 미리보기 렌더 ══════════════ */
  function schedulePreview() {
    if (!source) return;
    if (previewBusy) { previewQueued = true; return; }
    renderEditPreview();
  }

  function renderEditPreview() {
    if (!source) return;
    previewBusy = true;
    requestAnimationFrame(function () {
      if (source) {
        try {
          E.renderToCanvas(source.img, source.w, source.h, $('editCanvas'), recipe, { maxSide: PREVIEW_MAX });
          previewVersion++;
        } catch (err) {
          console.warn('preview render failed', err);
        }
      }
      previewBusy = false;
      if (previewQueued) { previewQueued = false; renderEditPreview(); }
    });
  }

  /* ══════════════ 원본 비교 (꾹 누르기 / 토글) ══════════════ */
  function showOriginalLayer(on) {
    var stage = $('photoStage');
    $('originalImg').hidden = !on;
    stage.classList.toggle('showing-original', !!on);
    stage.dataset.showing = on ? 'original' : 'edited';
    $('stageBadge').textContent = on ? '원본' : '보정본';
  }
  function setCompareToggle(on) {
    compareToggle = !!on;
    $('btnCompare').setAttribute('aria-pressed', String(compareToggle));
    if (!holdActive) showOriginalLayer(compareToggle);
  }
  function bindCompare() {
    var stage = $('photoStage');
    stage.addEventListener('pointerdown', function (e) {
      if (!source) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      holdActive = true;
      showOriginalLayer(true);
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
    });
    function endHold() {
      if (!holdActive) return;
      holdActive = false;
      showOriginalLayer(compareToggle);
    }
    stage.addEventListener('pointerup', endHold);
    stage.addEventListener('pointercancel', endHold);
    stage.addEventListener('lostpointercapture', endHold);
    stage.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    stage.addEventListener('keydown', function (e) {
      if (!source) return;
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!holdActive) { holdActive = true; showOriginalLayer(true); } }
    });
    stage.addEventListener('keyup', function (e) {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endHold(); }
    });
    $('btnCompare').addEventListener('click', function () { setCompareToggle(!compareToggle); });
  }

  /* ══════════════ 사진 불러오기 ══════════════ */
  function releaseSource() {
    if (!source) return;
    if (source.url) { try { URL.revokeObjectURL(source.url); } catch (e) { /* 무시 */ } }
    if (source.img && source.img.close) { try { source.img.close(); } catch (e) { /* 무시 */ } }
  }

  function decodeFile(file) {
    return new Promise(function (resolve, reject) {
      var finish = function (img, w, h) { resolve({ img: img, w: w, h: h }); };
      if (window.createImageBitmap) {
        createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bmp) {
          finish(bmp, bmp.width, bmp.height);
        }).catch(function () { fallback(); });
      } else fallback();
      function fallback() {
        var url = URL.createObjectURL(file);
        var img = new Image();
        img.onload = function () { finish(img, img.naturalWidth, img.naturalHeight); };
        img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('이미지를 읽을 수 없어요')); };
        img.src = url;
      }
    });
  }

  function setSource(src) {
    releaseSource();
    source = src;
    compareToggle = false;
    holdActive = false;
    $('btnCompare').setAttribute('aria-pressed', 'false');
    $('originalImg').src = src.url;
    $('originalImg').draggable = false;
    showOriginalLayer(false);
    $('photoStage').classList.add('has-photo');
    switchView('edit', { keepCamera: false });
    updateMeta();
    renderEditPreview();
    scheduleThumbs();
  }

  function loadSourceFromFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || 'image/')) { toast('이미지 파일만 불러올 수 있어요'); return; }
    decodeFile(file).then(function (dec) {
      setSource({ img: dec.img, w: dec.w, h: dec.h, name: file.name, url: URL.createObjectURL(file), blob: file });
      toast('사진을 불러왔어요 · ' + dec.w + '×' + dec.h);
    }).catch(function (err) {
      console.warn(err);
      toast('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.');
    });
  }

  /* ══════════════ 저장 (내보내기) ══════════════ */
  function todayStamp() {
    var d = new Date();
    return String(d.getFullYear()) + pad2(d.getMonth() + 1) + pad2(d.getDate());
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function pad3(n) { return n < 10 ? '00' + n : n < 100 ? '0' + n : String(n); }

  var dayCounter = (function () {
    try {
      var o = JSON.parse(localStorage.getItem(COUNTER_KEY) || 'null');
      if (o && o.date === todayStamp() && typeof o.n === 'number') return o;
    } catch (e) { /* 무시 */ }
    return { date: todayStamp(), n: 0 };
  })();

  function allocDayName() {
    var t = todayStamp();
    if (dayCounter.date !== t) dayCounter = { date: t, n: 0 };
    dayCounter.n++;
    try { localStorage.setItem(COUNTER_KEY, JSON.stringify(dayCounter)); } catch (e) { /* 무시 */ }
    updateFrameCounter(true);
    return SAVE_PREFIX + t + '_' + pad3(dayCounter.n) + '.jpg';
  }

  /* 상판 미니 오렌지 LED 필름 컷 카운터 (001~999 · 오늘의 다음 컷 번호) */
  function frameNumber() {
    var t = todayStamp();
    var n = (dayCounter && dayCounter.date === t) ? dayCounter.n : 0;
    return Math.min(999, Math.max(1, n + 1));
  }
  function updateFrameCounter(bump) {
    var el = $('frameCounter');
    if (!el) return;
    el.textContent = pad3(frameNumber());
    if (bump) {
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
    }
  }

  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(url); }, 15000);
    window.__damda.lastDownload = name;
  }

  var exporting = false;
  function exportCurrent() {
    if (!source) { toast('먼저 사진을 불러와 주세요'); return; }
    if (exporting) return;
    exporting = true;
    var btn = $('btnSavePhoto');
    btn.disabled = true;
    btn.textContent = '현상 중…';
    var src = source;
    var rec = JSON.parse(JSON.stringify(recipe));
    setTimeout(function () {
      try {
        var out = document.createElement('canvas');
        var ts = E.renderToCanvas(src.img, src.w, src.h, out, rec);
        out.toBlob(function (blob) {
          if (!blob) { toast('저장에 실패했어요. 화질을 낮춰 다시 시도해 주세요.'); return; }
          var name = allocDayName();
          downloadBlob(blob, name);
          window.__damda.lastExport = { name: name, w: ts.w, h: ts.h, bytes: blob.size };
          toast('저장했어요 · ' + name + ' (' + ts.w + '×' + ts.h + ')');
          if (out.width) { out.width = 0; out.height = 0; }
        }, 'image/jpeg', rec.jpgQuality);
      } catch (err) {
        console.warn('export failed', err);
        toast('저장 중 문제가 생겼어요. 화질을 낮춰 다시 시도해 주세요.');
      } finally {
        exporting = false;
        btn.disabled = false;
        btn.textContent = '이 사진 저장';
      }
    }, 30);
  }

  /* ══════════════ 즐겨찾기 레시피 ══════════════ */
  function renderFavorites() {
    var ul = $('favList');
    ul.innerHTML = '';
    $('favCount').textContent = favorites.length + '개';
    $('favEmpty').hidden = favorites.length > 0;
    favorites.forEach(function (fav) {
      var li = document.createElement('li');
      li.className = 'fav-item';
      li.dataset.favId = fav.id;
      var apply = document.createElement('button');
      apply.type = 'button'; apply.className = 'fav-apply'; apply.dataset.action = 'apply';
      var t = document.createElement('span'); t.className = 'fav-title'; t.textContent = fav.name;
      var r = fav.recipe;
      var p = M.BY_ID[r.presetId];
      var s = document.createElement('span'); s.className = 'fav-sub';
      s.textContent = (p ? p.name : r.presetId) + ' · 강도 ' + r.strength + '% · 그레인 ' + r.grain + ' · 비네팅 ' + r.vignette + ' · 노출 ' + (r.exposure > 0 ? '+' : '') + r.exposure + ' · 색온도 ' + (r.temp > 0 ? '+' : '') + r.temp;
      apply.appendChild(t); apply.appendChild(s);
      var del = document.createElement('button');
      del.type = 'button'; del.className = 'fav-del'; del.dataset.action = 'delete';
      del.setAttribute('aria-label', fav.name + ' 레시피 삭제');
      del.textContent = '✕';
      li.appendChild(apply); li.appendChild(del);
      ul.appendChild(li);
    });
  }

  function saveFavorite() {
    var name = $('favName').value.trim();
    if (!name) {
      var p = M.BY_ID[recipe.presetId];
      name = p.id === 'none' ? '무필터' : (p.name + ' ' + recipe.strength + '%');
    }
    var snap = recipeSnapshot();
    var existing = null;
    for (var i = 0; i < favorites.length; i++) if (favorites[i].name === name) { existing = favorites[i]; break; }
    if (existing) {
      existing.recipe = snap;
      existing.updatedAt = Date.now();
      existing.id = existing.id || ('fav_' + Date.now().toString(36));
      favorites.splice(favorites.indexOf(existing), 1);
      favorites.unshift(existing);
      toast('"' + name + '" 레시피를 업데이트했어요');
    } else {
      favorites.unshift({
        id: 'fav_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        name: name, recipe: snap, createdAt: Date.now()
      });
      toast('"' + name + '" 레시피를 저장했어요');
    }
    $('favName').value = '';
    persistFavorites();
    renderFavorites();
  }

  function applyFavorite(id) {
    var fav = null;
    for (var i = 0; i < favorites.length; i++) if (favorites[i].id === id) fav = favorites[i];
    if (!fav) return;
    setRecipe(Object.assign({}, fav.recipe));
    toast('"' + fav.name + '" 레시피를 불러왔어요');
  }

  function deleteFavorite(id) {
    var name = '';
    favorites = favorites.filter(function (f) { if (f.id === id) { name = f.name; return false; } return true; });
    persistFavorites();
    renderFavorites();
    toast('"' + name + '" 즐겨찾기를 삭제했어요');
  }

  /* ══════════════ 일괄 편집 ══════════════ */
  var batchItems = [];
  var batchBusy = false;
  var batchSaving = false;

  function addBatchFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []).filter(function (f) { return /^image\//.test(f.type || 'image/'); });
    var added = 0, hitLimit = false;
    for (var i = 0; i < files.length; i++) {
      if (batchItems.length >= MAX_BATCH) { hitLimit = true; break; }
      var f = files[i];
      batchItems.push({
        id: 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
        file: f, name: f.name, outName: allocDayName(),
        thumbURL: URL.createObjectURL(f), resultURL: null,
        status: '대기', blob: null, w: 0, h: 0
      });
      added++;
    }
    renderBatch();
    updateBatchButtons();
    if (hitLimit) toast('한 번에 최대 20장까지예요 · ' + added + '장을 추가했어요');
    else if (added) toast(added + '장을 추가했어요 · 위의 레시피로 일괄 적용해 보세요');
  }

  function batchStateText(item) {
    if (item.status === '대기') return '대기 · 아직 적용 전';
    if (item.status === '현상 중') return '현상 중…';
    if (item.status === '완료') return '완료 · ' + item.w + '×' + item.h + 'px · JPG ' + Math.round(recipe.jpgQuality * 100) + '%';
    return '현상 실패 · 다른 사진으로 다시 시도해 주세요';
  }

  function renderBatch() {
    var ul = $('batchList');
    ul.innerHTML = '';
    $('batchEmpty').hidden = batchItems.length > 0;
    batchItems.forEach(function (item) {
      var li = document.createElement('li');
      li.className = 'batch-item';
      li.dataset.id = item.id;
      var img = document.createElement('img');
      img.className = 'bi-thumb'; img.alt = ''; img.src = item.resultURL || item.thumbURL;
      var info = document.createElement('div'); info.className = 'bi-info';
      var nm = document.createElement('div'); nm.className = 'bi-name'; nm.textContent = '원본 · ' + item.name;
      var out = document.createElement('div'); out.className = 'bi-out'; out.textContent = item.outName;
      var st = document.createElement('div'); st.className = 'bi-state'; st.dataset.status = item.status; st.textContent = batchStateText(item);
      info.appendChild(nm); info.appendChild(out); info.appendChild(st);
      var actions = document.createElement('div'); actions.className = 'bi-actions';
      var saveBtn = document.createElement('button');
      saveBtn.type = 'button'; saveBtn.className = 'btn small primary bi-save'; saveBtn.textContent = '저장';
      saveBtn.disabled = item.status !== '완료';
      saveBtn.addEventListener('click', function () { saveBatchItem(item); });
      var rm = document.createElement('button');
      rm.type = 'button'; rm.className = 'bi-remove'; rm.setAttribute('aria-label', item.outName + ' 목록에서 빼기'); rm.textContent = '✕';
      rm.addEventListener('click', function () { removeBatchItem(item.id); });
      actions.appendChild(saveBtn); actions.appendChild(rm);
      li.appendChild(img); li.appendChild(info); li.appendChild(actions);
      ul.appendChild(li);
    });
  }

  function updateBatchButtons() {
    $('btnBatchApply').disabled = batchBusy || batchItems.length === 0;
    var done = batchItems.some(function (i) { return i.status === '완료'; });
    $('btnBatchSaveAll').disabled = batchBusy || batchSaving || !done;
    $('btnBatchPick').disabled = batchBusy;
    $('btnBatchEmptyPick').disabled = batchBusy;
  }

  function updateBatchItemState(item) {
    var li = document.querySelector('.batch-item[data-id="' + item.id + '"]');
    if (!li) return;
    var st = li.querySelector('.bi-state');
    st.dataset.status = item.status;
    st.textContent = batchStateText(item);
    var btn = li.querySelector('.bi-save');
    if (btn) btn.disabled = item.status !== '완료';
    var img = li.querySelector('.bi-thumb');
    if (img && item.resultURL) img.src = item.resultURL;
  }

  function removeBatchItem(id) {
    batchItems = batchItems.filter(function (i) {
      if (i.id === id) {
        try { URL.revokeObjectURL(i.thumbURL); } catch (e) { /* 무시 */ }
        return false;
      }
      return true;
    });
    renderBatch();
    updateBatchButtons();
  }

  function applyBatch() {
    if (batchBusy || !batchItems.length) return;
    batchBusy = true;
    updateBatchButtons();
    var rec = JSON.parse(JSON.stringify(recipe));
    var list = batchItems.slice();
    var idx = 0;
    function next() {
      if (idx >= list.length) {
        batchBusy = false;
        updateBatchButtons();
        var ok = list.filter(function (i) { return i.status === '완료'; }).length;
        toast('일괄 적용 완료 · ' + ok + '/' + list.length + '장 준비됐어요');
        return;
      }
      var item = list[idx++];
      item.status = '현상 중';
      updateBatchItemState(item);
      setTimeout(function () {
        decodeFile(item.file).then(function (dec) {
          var ts = E.targetSize(dec.w, dec.h, rec);
          var c = document.createElement('canvas');
          E.renderToCanvas(dec.img, dec.w, dec.h, c, rec);
          var tc = document.createElement('canvas');
          E.renderToCanvas(dec.img, dec.w, dec.h, tc, rec, { maxSide: 160, noGlow: true });
          item.resultURL = tc.toDataURL('image/jpeg', 0.82);
          item.w = ts.w; item.h = ts.h;
          return new Promise(function (resolve) {
            c.toBlob(function (blob) { resolve(blob); }, 'image/jpeg', rec.jpgQuality);
          }).then(function (blob) {
            item.blob = blob;
            item.status = blob ? '완료' : '실패';
          });
        }).catch(function (err) {
          console.warn('batch item failed', err);
          item.status = '실패';
        }).then(function () {
          updateBatchItemState(item);
          setTimeout(next, 30);
        });
      }, 40);
    }
    next();
  }

  function saveBatchItem(item) {
    if (!item.blob) { toast('먼저 일괄 적용을 눌러 주세요'); return; }
    downloadBlob(item.blob, item.outName);
    toast('저장했어요 · ' + item.outName);
  }

  function saveAllBatch() {
    if (batchSaving) return;
    var ready = batchItems.filter(function (i) { return i.status === '완료' && i.blob; });
    if (!ready.length) { toast('아직 저장할 사진이 없어요'); return; }
    batchSaving = true;
    updateBatchButtons();
    var i = 0;
    (function step() {
      if (i >= ready.length) {
        batchSaving = false;
        updateBatchButtons();
        toast('완료된 ' + ready.length + '장을 순서대로 저장했어요');
        return;
      }
      var item = ready[i++];
      downloadBlob(item.blob, item.outName);
      setTimeout(step, 420);
    })();
  }

  /* ══════════════ 카메라 ══════════════ */
  var cam = {
    stream: null, track: null, video: null, active: false, starting: false,
    facing: 'environment', zoom: 1, digitalZoom: 1, hwZoom: null, zoomUnit: 1,
    rafId: 0, lastDraw: 0, counting: false, frames: 0, running: false
  };

  function buildZoomButtons() {
    var seg = $('zoomSeg');
    seg.innerHTML = '';
    var opts = [];
    if (cam.active && cam.hwZoom && cam.zoomUnit && cam.hwZoom.min <= cam.zoomUnit * 0.5 + 1e-6) {
      opts.push({ v: 0.5, title: '광각 0.5×' });
    }
    opts.push({ v: 1, title: '1×' });
    opts.push({ v: 2, title: '디지털 2×' });
    opts.forEach(function (o) {
      var b = document.createElement('button');
      b.type = 'button';
      b.dataset.zoom = String(o.v);
      var mm = FOCAL_MM[String(o.v)] || '';
      var mainTxt = document.createElement('b'); mainTxt.textContent = o.v + '×';
      var subTxt = document.createElement('small'); subTxt.textContent = mm;
      b.appendChild(mainTxt); b.appendChild(subTxt);
      b.title = (o.title || (o.v + '×')) + (mm ? ' · ' + mm : '');
      b.setAttribute('aria-label', '배율 ' + o.v + '배' + (mm ? ' · ' + mm : ''));
      if (o.v === cam.zoom) b.classList.add('active');
      b.addEventListener('click', function () { setZoom(o.v); });
      seg.appendChild(b);
    });
  }

  function setZoom(v) {
    cam.zoom = v;
    var hwApplied = false;
    if (cam.hwZoom && cam.track && v >= 0.5) {
      var target = cam.zoomUnit * v;
      if (target >= cam.hwZoom.min - 1e-6 && target <= cam.hwZoom.max + 1e-6) {
        try {
          cam.track.applyConstraints({ advanced: [{ zoom: target }] }).catch(function () { /* 무시 */ });
          hwApplied = true;
        } catch (e) { /* 무시 */ }
      }
    }
    cam.digitalZoom = hwApplied ? 1 : Math.max(1, v);
    $$('#zoomSeg button').forEach(function (b) { b.classList.toggle('active', Number(b.dataset.zoom) === v); });
  }

  function showCamOff(title, msg) {
    $('camOffTitle').textContent = title;
    $('camOffMsg').textContent = msg;
    $('camOff').hidden = false;
  }

  function camErrorText(err) {
    var n = err && err.name;
    if (n === 'NotAllowedError' || n === 'SecurityError') {
      return ['카메라 권한이 꺼져 있어요', '브라우저 주소창의 사이트 설정에서 카메라를 허용한 뒤 다시 연결해 주세요. 앨범 사진은 지금도 보정할 수 있어요.'];
    }
    if (n === 'NotFoundError' || n === 'OverconstrainedError') {
      return ['카메라를 찾을 수 없어요', '이 기기에 카메라가 없거나 연결되어 있지 않아요. 앨범에서 사진을 골라 보정해 보세요.'];
    }
    if (n === 'NotReadableError') {
      return ['다른 앱이 카메라를 쓰고 있어요', '카메라를 쓰는 앱을 닫고 다시 연결해 주세요. 앨범 사진은 지금도 보정할 수 있어요.'];
    }
    return ['카메라를 열 수 없어요', '권한을 허용하거나 다시 연결해 보세요. 앨범에서 사진을 골라 보정할 수 있어요.'];
  }

  function stopCamera() {
    cam.active = false;
    cam.video = null;
    cam.track = null;
    if (cam.stream) {
      cam.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) { /* 무시 */ } });
      cam.stream = null;
    }
    if (cam.rafId) { cancelAnimationFrame(cam.rafId); cam.rafId = 0; }
    cam.running = false;
  }

  function startCamera() {
    if (cam.active || cam.starting) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showCamOff('이 브라우저에서는 카메라를 열 수 없어요', '앨범에서 사진을 골라 보정할 수 있어요.');
      buildZoomButtons();
      return;
    }
    cam.starting = true;
    showCamOff('카메라를 준비하고 있어요…', '카메라 권한을 허용하면 바로 찍을 수 있어요.');
    navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: cam.facing }, width: { ideal: 1920 }, height: { ideal: 1080 } }
    }).then(function (stream) {
      if (currentView !== 'camera') {
        stream.getTracks().forEach(function (t) { t.stop(); });
        return;
      }
      cam.stream = stream;
      cam.track = stream.getVideoTracks()[0];
      cam.active = true;
      var video = document.createElement('video');
      video.muted = true; video.playsInline = true; video.autoplay = true;
      video.setAttribute('playsinline', '');
      video.srcObject = stream;
      cam.video = video;
      var caps = {};
      try { caps = cam.track.getCapabilities ? cam.track.getCapabilities() : {}; } catch (e) { caps = {}; }
      if (caps.zoom && typeof caps.zoom.min === 'number' && typeof caps.zoom.max === 'number' && caps.zoom.max > caps.zoom.min) {
        cam.hwZoom = caps.zoom;
        cam.zoomUnit = (caps.zoom.min <= 1 && caps.zoom.max >= 1) ? 1 : caps.zoom.min;
      } else {
        cam.hwZoom = null; cam.zoomUnit = 1;
      }
      cam.zoom = 1; cam.digitalZoom = 1;
      buildZoomButtons();
      $('camOff').hidden = true;
      cam.track.addEventListener('ended', function () {
        if (cam.stream) { stopCamera(); showCamOff('카메라가 꺼졌어요', '다시 연결하거나 앨범에서 사진을 골라 주세요.'); buildZoomButtons(); }
      });
      var p = video.play();
      if (p && p.catch) p.catch(function () { /* 무시 */ });
      cam.running = true;
      cam.lastDraw = 0;
      cam.rafId = requestAnimationFrame(camLoop);
    }).catch(function (err) {
      var t = camErrorText(err);
      showCamOff(t[0], t[1]);
      buildZoomButtons();
    }).then(function () { cam.starting = false; });
  }

  function computeCrop(vw, vh, aspectW, aspectH, dz) {
    var ratio = aspectW / aspectH;
    var sw = vw, sh = vh, sx = 0, sy = 0;
    if (vw / vh > ratio) { sw = vh * ratio; sx = (vw - sw) / 2; }
    else { sh = vw / ratio; sy = (vh - sh) / 2; }
    if (dz > 1) {
      var nw = sw / dz, nh = sh / dz;
      sx += (sw - nw) / 2; sy += (sh - nh) / 2; sw = nw; sh = nh;
    }
    return { sx: sx, sy: sy, sw: sw, sh: sh };
  }

  function camLoop(ts) {
    if (!cam.running) return;
    cam.rafId = requestAnimationFrame(camLoop);
    if (currentView !== 'camera' || !cam.active || !cam.video) return;
    var v = cam.video;
    if (v.readyState < 2 || !v.videoWidth || !v.videoHeight) return;
    if (ts - cam.lastDraw < 45) return;
    cam.lastDraw = ts;
    var a = M.ASPECTS[recipe.aspect];
    var c = computeCrop(v.videoWidth, v.videoHeight, a[0], a[1], cam.digitalZoom);
    var sc = Math.min(1, 520 / Math.max(c.sw, c.sh));
    var outW = Math.max(2, Math.round(c.sw * sc)), outH = Math.max(2, Math.round(c.sh * sc));
    var canvas = $('camPreview');
    if (canvas.width !== outW || canvas.height !== outH) { canvas.width = outW; canvas.height = outH; }
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(v, c.sx, c.sy, c.sw, c.sh, 0, 0, outW, outH);
    var img = ctx.getImageData(0, 0, outW, outH);
    var pipe = E.buildPipeline(recipe);
    E.transformImageData(img, outW, outH, pipe);
    ctx.putImageData(img, 0, 0);
    cam.frames++;
  }

  var audioCtx = null;
  function playShutterSound() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
      var t = audioCtx.currentTime;
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(1800, t);
      o.frequency.exponentialRampToValueAtTime(420, t + 0.055);
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.075);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t); o.stop(t + 0.085);
    } catch (e) { /* 무음 실패는 무시 */ }
  }

  function flashStage() {
    var el = $('camFlash');
    el.classList.remove('go');
    void el.offsetWidth;
    el.classList.add('go');
  }

  function takePhoto() {
    if (cam.counting) return;
    if (!cam.active || !cam.video) { toast('카메라가 꺼져 있어요. 앨범에서 사진을 골라 주세요.'); return; }
    if (recipe.timer > 0) {
      cam.counting = true;
      var sec = recipe.timer;
      var el = $('camTimer');
      el.hidden = false;
      el.textContent = String(sec);
      var tick = setInterval(function () {
        sec--;
        if (sec <= 0) {
          clearInterval(tick);
          el.hidden = true;
          cam.counting = false;
          doCapture();
        } else { el.textContent = String(sec); }
      }, 1000);
    } else {
      doCapture();
    }
  }

  function doCapture() {
    var v = cam.video;
    if (!v || v.readyState < 2) { toast('아직 카메라 화면이 준비되지 않았어요'); return; }
    flashStage();
    if (!recipe.silent) playShutterSound();
    var a = M.ASPECTS[recipe.aspect];
    var c = computeCrop(v.videoWidth, v.videoHeight, a[0], a[1], cam.digitalZoom);
    var cap = M.QUALITIES[recipe.quality].maxSide;
    var sc = Math.min(1, cap / Math.max(c.sw, c.sh));
    var outW = Math.round(c.sw * sc), outH = Math.round(c.sh * sc);
    var raw = document.createElement('canvas');
    raw.width = outW; raw.height = outH;
    var ctx = raw.getContext('2d');
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(v, c.sx, c.sy, c.sw, c.sh, 0, 0, outW, outH);
    try {
      var tb = document.createElement('canvas');
      E.renderToCanvas(raw, outW, outH, tb, recipe, { maxSide: 180 });
      $('lastThumbImg').src = tb.toDataURL('image/jpeg', 0.82);
      $('btnLastShot').hidden = false;
    } catch (e) { /* 썸네일 실패는 무시 */ }
    raw.toBlob(function (blob) {
      if (!blob) { toast('촬영 이미지를 만들지 못했어요'); return; }
      var url = URL.createObjectURL(blob);
      var done = function (img, w, h) {
        setSource({ img: img, w: w, h: h, name: '촬영', url: url, blob: blob });
        toast('촬영 완료 · 레시피를 반영했어요');
      };
      createImageBitmap(blob).then(function (bmp) { done(bmp, bmp.width, bmp.height); })
        .catch(function () {
          var im = new Image();
          im.onload = function () { done(im, im.naturalWidth, im.naturalHeight); };
          im.onerror = function () { toast('촬영 이미지를 읽지 못했어요'); };
          im.src = url;
        });
    }, 'image/jpeg', recipe.jpgQuality);
  }

  function flipCamera() {
    cam.facing = cam.facing === 'environment' ? 'user' : 'environment';
    stopCamera();
    buildZoomButtons();
    startCamera();
    toast(cam.facing === 'user' ? '전면 카메라' : '후면 카메라');
  }

  function cycleTimer() {
    var next = recipe.timer === 0 ? 3 : recipe.timer === 3 ? 10 : 0;
    setRecipe({ timer: next });
    toast(next ? ('타이머 ' + next + '초') : '타이머 끄기');
  }

  /* ══════════════ 화면 전환 ══════════════ */
  function switchView(name, opts) {
    opts = opts || {};
    if (name === currentView && !opts.force) {
      if (name === 'camera' && !cam.active && !cam.starting) startCamera();
      layoutCamera();
      if (name === 'camera') scrollRollerTo(recipe.presetId, false);
      return;
    }
    var prev = currentView;
    currentView = name;
    $$('.view').forEach(function (v) { v.classList.toggle('active', v.id === 'view-' + name); });
    $$('.tabbar button').forEach(function (b) {
      var on = b.dataset.view === name;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (prev === 'camera' && name !== 'camera') stopCamera();
    if (name === 'camera') {
      buildZoomButtons();
      requestAnimationFrame(function () { layoutCamera(); scrollRollerTo(recipe.presetId, false); });
      if (!cam.active && !cam.starting) startCamera();
    }
  }

  /* ══════════════ 이벤트 바인딩 ══════════════ */
  function bindEvents() {
    /* 탭바 */
    $$('.tabbar button').forEach(function (b) {
      b.addEventListener('click', function () { switchView(b.dataset.view); });
    });
    $('btnHeaderEdit').addEventListener('click', function () { switchView('edit'); });

    /* 슬라이더 */
    SLIDERS.forEach(function (s) {
      var el = $(s.id);
      el.addEventListener('input', function () {
        var patch = {}; patch[s.key] = Number(el.value);
        $(s.out).textContent = s.fmt(Number(el.value));
        setSliderFill(el);
        setRecipe(patch);
      });
    });
    $('rngJpg').addEventListener('input', function () {
      var v = Number($('rngJpg').value);
      $('valJpg').textContent = (v / 100).toFixed(2);
      setSliderFill($('rngJpg'));
      setRecipe({ jpgQuality: v / 100 });
    });

    /* 화질 세그먼트 */
    $$('#qualitySeg button').forEach(function (b) {
      b.addEventListener('click', function () {
        setRecipe({ quality: b.dataset.quality });
        toast(M.QUALITIES[b.dataset.quality].label + ' · ' + M.QUALITIES[b.dataset.quality].hint);
      });
    });

    /* 카메라 컨트롤 (상판 물리 버튼 · 필름 다이얼) */
    $('btnRatio').addEventListener('click', cycleAspect);
    $('filmTrack').addEventListener('scroll', handleRollerScroll, { passive: true });
    $('btnTimer').addEventListener('click', cycleTimer);
    $('btnGrid').addEventListener('click', function () { setRecipe({ grid: !recipe.grid }); });
    $('btnSilent').addEventListener('click', function () {
      setRecipe({ silent: !recipe.silent });
      toast(recipe.silent ? '무음 셔터 켜짐' : '셔터음 켜짐');
    });
    $('btnFlip').addEventListener('click', flipCamera);
    $('btnShutter').addEventListener('click', takePhoto);
    $('btnCamRetry').addEventListener('click', function () { stopCamera(); buildZoomButtons(); startCamera(); });
    $('btnCamOffAlbum').addEventListener('click', function () { $('fileSingle').click(); });
    $('btnAlbum').addEventListener('click', function () { $('fileSingle').click(); });
    $('btnLastShot').addEventListener('click', function () {
      if (source) switchView('edit'); else $('fileSingle').click();
    });

    /* 사진 불러오기 */
    $('fileSingle').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (f) loadSourceFromFile(f);
    });
    $('btnPickPhoto').addEventListener('click', function () { $('fileSingle').click(); });
    $('btnEmptyPick').addEventListener('click', function () { $('fileSingle').click(); });
    $('btnEmptyCam').addEventListener('click', function () { switchView('camera'); });
    $('btnSavePhoto').addEventListener('click', exportCurrent);
    bindCompare();

    /* 즐겨찾기 */
    $('btnFavSave').addEventListener('click', saveFavorite);
    $('favName').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); saveFavorite(); }
    });
    $('favList').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-action]') : null;
      if (!btn) return;
      var li = btn.closest('.fav-item');
      if (!li) return;
      var id = li.dataset.favId;
      if (btn.dataset.action === 'apply') applyFavorite(id);
      else if (btn.dataset.action === 'delete') deleteFavorite(id);
    });

    /* 일괄 */
    $('btnBatchPick').addEventListener('click', function () { $('fileBatch').click(); });
    $('btnBatchEmptyPick').addEventListener('click', function () { $('fileBatch').click(); });
    $('fileBatch').addEventListener('change', function (e) {
      addBatchFiles(e.target.files);
      e.target.value = '';
    });
    $('btnBatchApply').addEventListener('click', applyBatch);
    $('btnBatchSaveAll').addEventListener('click', saveAllBatch);

    /* 레이아웃 */
    window.addEventListener('resize', function () { layoutCamera(); scrollRollerTo(recipe.presetId, false); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { layoutCamera(); scrollRollerTo(recipe.presetId, false); }, 60); });
  }

  /* ══════════════ PWA ══════════════ */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol === 'file:') return;
    navigator.serviceWorker.register('./sw.js').then(function () {
      window.__damda.sw = 'registered';
    }).catch(function (err) {
      window.__damda.sw = 'failed';
      console.warn('SW registration failed', err);
    });
  }

  /* ══════════════ 초기화 ══════════════ */
  function init() {
    renderPresets();
    renderFilmRoller();
    renderFavorites();
    bindEvents();
    updateFrameCounter(false);
    syncUI();
    buildZoomButtons();
    renderThumbs();
    $('autoSaveText').textContent = hadSavedRecipe ? '복원됨' : '자동 저장';
    if (hadSavedRecipe) {
      $('autoSavePill').classList.add('flash');
      setTimeout(function () {
        $('autoSavePill').classList.remove('flash');
        $('autoSaveText').textContent = '자동 저장';
      }, 1200);
    }
    window.__damda = {
      get recipe() { return JSON.parse(JSON.stringify(recipe)); },
      get source() { return source ? { w: source.w, h: source.h, name: source.name } : null; },
      get favorites() { return JSON.parse(JSON.stringify(favorites)); },
      get batch() { return batchItems.map(function (i) { return { name: i.outName, orig: i.name, status: i.status, w: i.w, h: i.h, bytes: i.blob ? i.blob.size : 0 }; }); },
      get previewVersion() { return previewVersion; },
      get restoredFromSave() { return hadSavedRecipe; },
      get migratedFromLegacy() { return migratedFromLegacy; },
      get showingOriginal() { return $('photoStage').classList.contains('showing-original'); },
      get camFrames() { return cam.frames; },
      get camActive() { return cam.active; },
      get view() { return currentView; },
      get thumbs() { return { seq: thumbSeq, busy: thumbsBusy }; },
      get timer() { return recipe.timer; },
      get frameCounter() { return $('frameCounter') ? $('frameCounter').textContent : ''; },
      get rollerIndex() { return rollerCenterIndex(); },
      lastExport: null,
      lastDownload: null,
      sw: null
    };
    var startView = 'camera';
    try {
      var qv = new URLSearchParams(location.search).get('view');
      if (qv === 'camera' || qv === 'edit' || qv === 'batch') startView = qv;
    } catch (e) { /* 무시 */ }
    switchView(startView, { force: true });
    requestAnimationFrame(layoutCamera);
    registerSW();
    window.__damdaReady = true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
