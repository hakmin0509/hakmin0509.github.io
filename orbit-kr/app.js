/* 오르빗코리아 3D (OrbitKR 3D) — 실시간 3D 인공위성 추적
   Three.js(3D 지구본) + satellite.js(SGP4) + CelesTrak 공개 TLE + 내장 궤도 스냅샷 폴백
   무료 공개 데이터만 사용. 가입·서버 없음. */
(function () {
  'use strict';

  var T = window.THREE;
  var SAT = window.satellite;
  var SNAP = window.ORBITKR_SNAPSHOT;
  var WORLD = window.ORBITKR_WORLD;

  var D2R = Math.PI / 180, R2D = 180 / Math.PI;
  var R_EARTH_KM = 6371;
  var KM = 1 / R_EARTH_KM;          // km → 지구 반지름=1 장면 단위
  var FOV = 42;
  var TWO_PI = Math.PI * 2;

  /* ---------- 분류 ---------- */
  var CATS = {
    korea:    { label: '한국 위성',  color: '#ff4d6d', hex: 0xff4d6d, rgb: [1.00, 0.30, 0.43], size: 0.0230 },
    station:  { label: '우주정거장', color: '#ffd166', hex: 0xffd166, rgb: [1.00, 0.82, 0.40], size: 0.0235 },
    weather:  { label: '기상·관측',  color: '#4be0a8', hex: 0x4be0a8, rgb: [0.29, 0.88, 0.66], size: 0.0190 },
    gps:      { label: 'GPS',       color: '#c08cff', hex: 0xc08cff, rgb: [0.75, 0.55, 1.00], size: 0.0200 },
    starlink: { label: '스타링크',   color: '#5aa9ff', hex: 0x5aa9ff, rgb: [0.35, 0.66, 1.00], size: 0.0165 }
  };
  var CAT_ORDER = ['korea', 'station', 'weather', 'gps', 'starlink'];

  /* ---------- 한국어 이름(별칭) ---------- */
  var KO_ALIAS = {
    '25544': 'ISS 국제우주정거장',
    '48274': '톈궁 톈허 (중국 우주정거장)',
    '53239': '톈궁 원톈',
    '54216': '톈궁 멍톈',
    '20580': '허블 우주망원경',
    '26032': '아리랑 1호',
    '29268': '아리랑 2호',
    '38338': '아리랑 3호',
    '40536': '아리랑 3A호',
    '39227': '아리랑 5호',
    '66820': '아리랑 7호 (KOMPSAT-7)',
    '43823': '천리안 2A호 (정지궤도 기상)',
    '45246': '천리안 2B호 (정지궤도 환경)',
    '23639': '무궁화 1호',
    '29349': '무궁화 5호',
    '37265': '무궁화 6호',
    '42691': '무궁화 7호',
    '42984': '무궁화 5A호',
    '45920': '무궁화 116호',
    '61910': '무궁화 6A호',
    '67683': '크낙샛-2 (초소형 위성)'
  };

  /* ---------- 관측 지점 프리셋 ---------- */
  var PLACES = {
    gunpo:   { name: '군포·서울', lat: 37.35,    lon: 126.95 },
    seoul:   { name: '서울',     lat: 37.5665,  lon: 126.9780 },
    busan:   { name: '부산',     lat: 35.1796,  lon: 129.0756 },
    jeju:    { name: '제주',     lat: 33.4996,  lon: 126.5312 },
    tokyo:   { name: '도쿄',     lat: 35.6762,  lon: 139.6503 },
    newyork: { name: '뉴욕',     lat: 40.7128,  lon: -74.0060 }
  };

  var GP = 'https://celestrak.org/NORAD/elements/gp.php?';
  var LIVE_SOURCES = [
    { key: 'stations', url: GP + 'GROUP=stations&FORMAT=tle',  timeout: 9000 },
    { key: 'kompsat',  url: GP + 'NAME=KOMPSAT&FORMAT=tle',    timeout: 9000 },
    { key: 'koreasat', url: GP + 'NAME=KOREASAT&FORMAT=tle',   timeout: 9000 },
    { key: 'weather',  url: GP + 'GROUP=weather&FORMAT=tle',   timeout: 10000 },
    { key: 'gpsops',   url: GP + 'GROUP=gps-ops&FORMAT=tle',   timeout: 9000 },
    { key: 'visual',   url: GP + 'GROUP=visual&FORMAT=tle',    timeout: 10000 }
  ];
  var CACHE_KEY = 'orbitkr-gp-cache-v1';
  var CACHE_MS = 2 * 3600 * 1000;

  /* ---------- 상태 ---------- */
  var state = {
    sats: [], byNorad: new Map(), view: [],
    filter: 'all', query: '',
    selected: null,
    follow: false,
    showOrbits: true,
    showLabels: false,
    simMs: Date.now(),
    playing: true,
    speed: 1,
    observer: { key: 'gunpo', name: PLACES.gunpo.name, lat: PLACES.gunpo.lat, lon: PLACES.gunpo.lon },
    dataState: 'loading',
    dataMeta: {},
    passInfo: null,
    passBaseMs: 0
  };

  /* ---------- DOM 헬퍼 ---------- */
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  /* ---------- 시간 표기 (KST = UTC+9) ---------- */
  function fmtHMS(ms) {
    var d = new Date(ms + 9 * 3600 * 1000);
    return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()) + ':' + pad2(d.getUTCSeconds());
  }
  function fmtUTC(ms) {
    var d = new Date(ms);
    return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()) + ':' + pad2(d.getUTCSeconds());
  }
  function fmtKSTDate(ms) {
    var d = new Date(ms + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '.' + pad2(d.getUTCMonth() + 1) + '.' + pad2(d.getUTCDate()) + ' ' + fmtHMS(ms);
  }
  function fmtKSTShort(ms) {
    var d = new Date(ms + 9 * 3600 * 1000);
    var wd = ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()];
    return pad2(d.getUTCMonth() + 1) + '.' + pad2(d.getUTCDate()) + ' (' + wd + ') ' + fmtHMS(ms);
  }
  function fmtDateOnly(ms) {
    var d = new Date(ms + 9 * 3600 * 1000);
    return pad2(d.getUTCMonth() + 1) + '.' + pad2(d.getUTCDate()) + ' (' + ['일', '월', '화', '수', '목', '금', '토'][d.getUTCDay()] + ')';
  }
  function fmtDur(ms) {
    var s = Math.round(ms / 1000);
    var m = Math.floor(s / 60); s = s % 60;
    if (m >= 60) { var h = Math.floor(m / 60); m = m % 60; return h + '시간 ' + m + '분'; }
    return m + '분 ' + pad2(s) + '초';
  }
  function compass(az) {
    var dirs = ['북', '북북동', '북동', '동북동', '동', '동남동', '남동', '남남동', '남', '남남서', '남서', '서남서', '서', '서북서', '북서', '북북서'];
    return dirs[Math.round(((az % 360) + 360) % 360 / 22.5) % 16];
  }

  /* =====================================================================
     1. 데이터: 스냅샷 + 실시간 CelesTrak + localStorage 캐시
     ===================================================================== */
  function parseTLEBlock(text) {
    var lines = String(text).replace(/\r/g, '').split('\n');
    var out = [];
    for (var i = 0; i + 2 < lines.length + 1; i++) {
      var a = lines[i] || '', b = lines[i + 1] || '', c = lines[i + 2] || '';
      if (a.indexOf('1 ') === 0 && b.indexOf('2 ') === 0) {
        // 이름 줄이 없는 경우(2줄 TLE)
        out.push({ name: (out.length ? '' : '') + 'UNKNOWN', l1: a.trimEnd(), l2: b.trimEnd() });
        i += 1;
      } else if (b.indexOf('1 ') === 0 && c.indexOf('2 ') === 0) {
        out.push({ name: a.trim(), l1: b.trimEnd(), l2: c.trimEnd() });
        i += 2;
      }
    }
    return out;
  }

  var DEBRIS_RE = /(R\/B\b|DEB\b|COSMOS|SL-\d|ARIANE|DELTA|TITAN|CZ-|H-2A|GSLV|ATLAS|THOR|AGENA|ROCKET|PEGASUS|TRANSTAGE|OBJECT\s+[A-Z]|SPACELAB|PLATFORM)/i;

  function classify(name, norad, group) {
    var up = String(name).toUpperCase();
    if (group === 'kompsat' || group === 'koreasat' || /KOMPSAT|KOREASAT|ARIRANG|GEO-KOMPSAT|KNACKSAT/.test(up)) return 'korea';
    if (group === 'stations') return 'station';
    if (/^STARLINK/.test(up)) return 'starlink';
    if (group === 'gpsops' || /^GPS\s|^NAVSTAR/.test(up)) return 'gps';
    if (group === 'visual') return DEBRIS_RE.test(up) ? null : 'weather';
    return 'weather';
  }

  function snapshotEntries() {
    var out = [];
    var items = (SNAP && SNAP.items) || [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i]; // [이름, NORAD, TLE1, TLE2, 분류]
      out.push({ name: it[0], norad: String(it[1]), l1: it[2], l2: it[3], cat: it[4], src: 'snapshot' });
    }
    return out;
  }

  var _date = new Date();

  function buildSats(entries) {
    var sats = [], seen = new Set();
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (seen.has(e.norad)) continue;
      var satrec = null;
      try { satrec = SAT.twoline2satrec(e.l1, e.l2); } catch (err) { satrec = null; }
      if (!satrec || satrec.error) continue;
      seen.add(e.norad);
      var periodMin = TWO_PI / satrec.no; // no: rad/min
      var inclDeg = satrec.inclo * R2D;
      var isGeo = periodMin > 1200 && inclDeg < 15; // 정지궤도(정지/준정지) 판정
      var en = String(e.name).trim();
      var ko = KO_ALIAS[e.norad] || '';
      var cat = CATS[e.cat] ? e.cat : 'weather';
      var sat = {
        norad: e.norad, en: en, ko: ko, name: ko || en, cat: cat, src: e.src || 'snapshot',
        satrec: satrec, periodMin: periodMin, inclDeg: inclDeg, isGeo: isGeo,
        objId: String(e.l1).substring(9, 17).trim(),
        ok: false, vec: new T.Vector3(), lat: 0, lon: 0, alt: 0, speed: 0
      };
      sat.search = (en + ' ' + ko + ' ' + e.norad + ' ' + CATS[cat].label + ' ' + cat + (isGeo ? ' 정지궤도 geostationary' : '')).toLowerCase();
      sats.push(sat);
    }
    sats.sort(function (a, b) {
      var d = CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat);
      if (d !== 0) return d;
      return a.name.localeCompare(b.name, 'ko');
    });
    return sats;
  }

  function setData(entries, meta) {
    state.sats = buildSats(entries);
    state.byNorad.clear();
    for (var i = 0; i < state.sats.length; i++) state.byNorad.set(state.sats[i].norad, state.sats[i]);
    state.dataState = meta.state;
    state.dataMeta = meta;
    var prev = state.selected && state.selected.norad;
    var next = (prev && state.byNorad.get(prev)) || state.byNorad.get('25544') || state.sats[0] || null;
    updateBadge(meta);
    applyFilter();
    if (next) selectSat(next, { silent: true });
  }

  function updateBadge(meta) {
    var b = el('data-badge');
    if (!b) return;
    b.setAttribute('data-state', meta.state);
    var dot = '<i></i>';
    var txt, title;
    if (meta.state === 'live') {
      txt = meta.partial ? '실시간 CelesTrak (일부 내장 보완)' : '실시간 CelesTrak';
      title = 'CelesTrak GRP/TLE ' + (meta.fromCache ? '2시간 캐시' : '방금 수신') + ' · ' + fmtKSTDate(meta.fetchedAt || Date.now()) +
        ' · 스타링크 대표 24기는 내장 스냅샷(' + SNAP.epoch + ')';
    } else if (meta.state === 'snapshot') {
      txt = '내장 궤도 스냅샷 · ' + SNAP.epoch + ' 기준';
      title = 'CelesTrak 실시간 수신 실패로 내장 궤도 스냅샷(' + SNAP.epoch + ' 수집 TLE)으로 표시 중 · 온라인이면 자동으로 실시간으로 바뀝니다';
    } else {
      txt = '궤도 데이터 불러오는 중…';
      title = '궤도 데이터를 불러오는 중입니다';
    }
    b.innerHTML = dot + esc(txt);
    b.title = title;
  }

  var _cacheMem = null;
  function readCache() {
    try {
      var raw = localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.groups || !o.ts) return null;
      if (Date.now() - o.ts > CACHE_MS) return null;
      return o;
    } catch (e) { return null; }
  }
  function writeCache(groups) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), groups: groups })); } catch (e) { /* 용량 초과 등 무시 */ }
  }

  function fetchText(url, ms) {
    var ctrl = new AbortController();
    var timer = setTimeout(function () { ctrl.abort(); }, ms);
    return fetch(url, { signal: ctrl.signal, cache: 'no-store', mode: 'cors' }).then(function (res) {
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    }).then(function (txt) {
      if (!/^1 \d{5}/m.test(txt)) throw new Error('TLE 형식이 아님');
      return txt;
    }).catch(function (err) { clearTimeout(timer); throw err; });
  }

  function loadLive() {
    var cache = readCache();
    var fromCache = false, fetchedAt = Date.now();
    var p;
    if (cache) {
      fromCache = true; fetchedAt = cache.ts;
      p = Promise.resolve(cache.groups);
    } else {
      p = Promise.all(LIVE_SOURCES.map(function (s) {
        return fetchText(s.url, s.timeout).then(function (txt) { return [s.key, txt]; }).catch(function () { return null; });
      })).then(function (results) {
        var groups = {};
        for (var i = 0; i < results.length; i++) if (results[i]) groups[results[i][0]] = results[i][1];
        if (Object.keys(groups).length >= 2) writeCache(groups);
        return groups;
      });
    }
    return p.then(function (groups) {
      var entries = [], covered = {};
      for (var i = 0; i < LIVE_SOURCES.length; i++) {
        var s = LIVE_SOURCES[i];
        var txt = groups[s.key];
        if (!txt) continue;
        var list = parseTLEBlock(txt);
        var any = false;
        for (var j = 0; j < list.length; j++) {
          var t = list[j];
          var cat = classify(t.name, null, s.key);
          if (!cat) continue;
          var nr = t.l1.substring(2, 7).trim();
          entries.push({ name: t.name, norad: nr, l1: t.l1, l2: t.l2, cat: cat, src: 'live' });
          covered[cat] = true; any = true;
        }
        if (!any) { /* 이 그룹은 비었음 */ }
      }
      if (entries.length < 5) return false; // 사실상 실패 → 스냅샷 유지
      // 비어 있는 분류(스타링크 등)는 내장 스냅샷으로 보완
      var snap = snapshotEntries();
      for (var k = 0; k < snap.length; k++) if (!covered[snap[k].cat]) entries.push(snap[k]);
      var partial = CAT_ORDER.some(function (c) { return !covered[c] && c !== 'starlink'; });
      setData(entries, { state: 'live', fromCache: fromCache, fetchedAt: fetchedAt, partial: partial });
      return true;
    }).catch(function () { return false; }).then(function (ok) {
      if (!ok) updateBadge({ state: 'snapshot', epoch: SNAP.epoch });
      return ok;
    });
  }

  /* =====================================================================
     2. SGP4 전파 · 궤도 계산
     ===================================================================== */
  var _d2 = new Date();
  function propEcf(sat, ms) {
    _d2.setTime(ms);
    var pv;
    try { pv = SAT.propagate(sat.satrec, _d2); } catch (e) { return null; }
    if (!pv || !pv.position || !isFinite(pv.position.x) || !isFinite(pv.position.y) || !isFinite(pv.position.z)) return null;
    return SAT.eciToEcf(pv.position, SAT.gstime(_d2));
  }

  function sunEciUnit(ms) {
    var jd = ms / 86400000 + 2440587.5;
    var n = jd - 2451545.0;
    var L = (280.460 + 0.9856474 * n) * D2R;
    var g = (357.528 + 0.9856003 * n) * D2R;
    var lam = L + (1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * D2R;
    var eps = (23.439 - 0.0000004 * n) * D2R;
    var ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam));
    var dec = Math.asin(Math.sin(eps) * Math.sin(lam));
    return { x: Math.cos(dec) * Math.cos(ra), y: Math.cos(dec) * Math.sin(ra), z: Math.sin(dec) };
  }

  var _sunVec = new T.Vector3();
  function sunDirScene(ms, gmst) {
    var s = sunEciUnit(ms);
    var ecf = SAT.eciToEcf({ x: s.x * 6371, y: s.y * 6371, z: s.z * 6371 }, gmst);
    return _sunVec.set(ecf.x, ecf.z, -ecf.y).normalize();
  }

  function updateSat(sat, ms, gmst) {
    _date.setTime(ms);
    var pv;
    try { pv = SAT.propagate(sat.satrec, _date); } catch (e) { sat.ok = false; return; }
    if (!pv || !pv.position || !isFinite(pv.position.x) || !isFinite(pv.position.y) || !isFinite(pv.position.z)) { sat.ok = false; return; }
    var p = pv.position, v = pv.velocity;
    var ecf = SAT.eciToEcf(p, gmst);
    var geo = SAT.eciToGeodetic(p, gmst);
    sat.ok = true;
    sat.vec.set(ecf.x * KM, ecf.z * KM, -ecf.y * KM);
    sat.lat = geo.latitude * R2D;
    sat.lon = geo.longitude * R2D;
    sat.alt = geo.height;
    sat.speed = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
  }

  function latLonToVec(lat, lon, r) {
    var la = lat * D2R, lo = lon * D2R;
    return new T.Vector3(Math.cos(la) * Math.cos(lo) * r, Math.sin(la) * r, -Math.cos(la) * Math.sin(lo) * r);
  }

  /* =====================================================================
     3. Three.js 장면
     ===================================================================== */
  var canvas, renderer, scene, camera;
  var earth, earthMat, atmo, atmoMat, starField, satPoints, satGeom, satMat;
  var halo, selGround, nadirLine, nadirAttr, ringLine = null, ringBaseMs = 0;
  var selGroup, observerMarker;
  var posArr = null, colArr = null, sizeArr = null;
  var earthTexture = null;
  var webglOk = true;

  function makeGlowTexture(size, inner) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var x = c.getContext('2d');
    var g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(inner || 0.25, 'rgba(255,255,255,0.85)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, size, size);
    var t = new T.CanvasTexture(c); t.needsUpdate = true; return t;
  }

  function buildEarthTexture(W, H) {
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    function X(lon) { return (lon + 180) / 360 * W; }
    function Y(lat) { return (90 - lat) / 180 * H; }

    // 1) 바다
    var og = ctx.createLinearGradient(0, 0, 0, H);
    og.addColorStop(0.00, '#06142a');
    og.addColorStop(0.16, '#0a2647');
    og.addColorStop(0.34, '#0d335d');
    og.addColorStop(0.50, '#10406f');
    og.addColorStop(0.66, '#0d335d');
    og.addColorStop(0.84, '#0a2647');
    og.addColorStop(1.00, '#06142a');
    ctx.fillStyle = og; ctx.fillRect(0, 0, W, H);

    // 바다 결 (아주 옅은 물빛 점)
    var seed = 20261230;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    var dots = Math.round(W * H / 820);
    for (var i = 0; i < dots; i++) {
      var x = rnd() * W, y = rnd() * H, r = 0.6 + rnd() * 2.2;
      ctx.fillStyle = 'rgba(110,180,255,' + (0.02 + rnd() * 0.055).toFixed(3) + ')';
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.7, r * 0.8, 0, 0, TWO_PI); ctx.fill();
    }

    // 위선·경선
    ctx.lineWidth = Math.max(1, W / 2048);
    ctx.strokeStyle = 'rgba(120,175,255,0.065)';
    ctx.beginPath();
    for (var lat = -60; lat <= 60; lat += 30) { ctx.moveTo(0, Y(lat)); ctx.lineTo(W, Y(lat)); }
    for (var lon = -180; lon <= 180; lon += 30) { ctx.moveTo(X(lon), 0); ctx.lineTo(X(lon), H); }
    ctx.stroke();

    // 2) 육지
    function polyPath(path, polys) {
      for (var p = 0; p < polys.length; p++) {
        var ring = polys[p];
        if (!ring || ring.length < 3) continue;
        path.moveTo(X(ring[0][0]), Y(ring[0][1]));
        for (var k = 1; k < ring.length; k++) path.lineTo(X(ring[k][0]), Y(ring[k][1]));
        path.closePath();
      }
      return path;
    }
    var landPath = polyPath(new Path2D(), WORLD.land);

    var lc = document.createElement('canvas'); lc.width = W; lc.height = H;
    var lx = lc.getContext('2d');
    lx.save();
    lx.clip(landPath);
    var lg = lx.createLinearGradient(0, 0, 0, H);
    var stops = [
      [90, '#e6eff5'], [78, '#c3d3d5'], [68, '#6f8f7e'], [58, '#3a6349'], [46, '#466f3e'],
      [36, '#7c8446'], [28, '#b29a62'], [18, '#6a893d'], [6, '#2c6f38'], [-6, '#256f3a'],
      [-18, '#5c8a3e'], [-28, '#a08e5e'], [-40, '#4e7845'], [-55, '#7b8880'], [-66, '#cbdbe1'], [-90, '#ecf4f7']
    ];
    for (var s = 0; s < stops.length; s++) lg.addColorStop(Math.max(0, Math.min(1, (90 - stops[s][0]) / 180)), stops[s][1]);
    lx.fillStyle = lg; lx.fillRect(0, 0, W, H);

    // 지형 얼룩 (노이즈 타일)
    var nc = document.createElement('canvas'); nc.width = 512; nc.height = 256;
    var nx = nc.getContext('2d'); var nid = nx.createImageData(512, 256);
    var ns = 777;
    for (var q = 0; q < 512 * 256; q++) {
      ns = (ns * 1664525 + 1013904223) >>> 0;
      var v = ns / 4294967296;
      var c = v > 0.5 ? 255 : 0;
      nid.data[q * 4] = c; nid.data[q * 4 + 1] = c; nid.data[q * 4 + 2] = c;
      nid.data[q * 4 + 3] = Math.floor(Math.abs(v - 0.5) * 2 * 46);
    }
    nx.putImageData(nid, 0, 0);
    lx.globalCompositeOperation = 'source-atop';
    var pat = lx.createPattern(nc, 'repeat');
    lx.fillStyle = pat;
    lx.save(); lx.scale(W / 512, H / 256); lx.fillRect(0, 0, 512, 256); lx.restore();
    lx.globalCompositeOperation = 'source-over';
    lx.restore();

    // 해안선
    lx.strokeStyle = 'rgba(165,240,210,0.55)';
    lx.lineWidth = Math.max(1, W / 1700);
    lx.stroke(landPath);
    ctx.drawImage(lc, 0, 0);

    // 3) 한반도 강조 (북한 = 은은한 주황, 남한 = 밝은 로즈 + 글로우)
    if (WORLD.nkorea && WORLD.nkorea.length) {
      var nkPath = polyPath(new Path2D(), WORLD.nkorea);
      ctx.fillStyle = 'rgba(255,190,120,0.12)'; ctx.fill(nkPath);
      ctx.strokeStyle = 'rgba(255,215,170,0.5)'; ctx.lineWidth = Math.max(1.2, W / 2200); ctx.stroke(nkPath);
    }
    if (WORLD.korea && WORLD.korea.length) {
      var krPath = polyPath(new Path2D(), WORLD.korea);
      ctx.save();
      ctx.shadowColor = 'rgba(255,90,115,0.95)'; ctx.shadowBlur = W / 120;
      ctx.fillStyle = 'rgba(255,84,104,0.72)';
      ctx.fill(krPath);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,220,210,0.95)'; ctx.lineWidth = Math.max(1.5, W / 1500);
      ctx.stroke(krPath);
      ctx.restore();
    }
    // 관측 기본 지점(군포·서울) 표식
    (function () {
      var sx = X(126.95), sy = Y(37.35), rr = Math.max(2.4, W / 560);
      var gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, rr * 2.4);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.3, 'rgba(255,225,140,0.95)');
      gr.addColorStop(1, 'rgba(255,190,80,0)');
      ctx.fillStyle = gr;
      ctx.beginPath(); ctx.arc(sx, sy, rr * 2.4, 0, TWO_PI); ctx.fill();
    })();

    var tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 1;
    return tex;
  }

  var EARTH_VS = [
    'varying vec2 vUv;',
    'varying vec3 vNormal;',
    'varying vec3 vWorldPos;',
    'void main(){',
    '  vUv = uv;',
    '  vNormal = normalize(mat3(modelMatrix) * normal);',
    '  vec4 wp = modelMatrix * vec4(position, 1.0);',
    '  vWorldPos = wp.xyz;',
    '  gl_Position = projectionMatrix * viewMatrix * wp;',
    '}'
  ].join('\n');

  var EARTH_FS = [
    'uniform sampler2D map;',
    'uniform vec3 sunDir;',
    'uniform vec3 camPos;',
    'varying vec2 vUv;',
    'varying vec3 vNormal;',
    'varying vec3 vWorldPos;',
    'void main(){',
    '  vec3 n = normalize(vNormal);',
    '  vec3 v = normalize(camPos - vWorldPos);',
    '  float d = dot(n, sunDir);',
    '  float dayMix = smoothstep(-0.22, 0.32, d);',
    '  vec3 tex = texture2D(map, vUv).rgb;',
    '  vec3 night = tex * 0.26 + vec3(0.010, 0.016, 0.038);',
    '  vec3 lit = tex * (0.34 + 0.86 * clamp(d, 0.0, 1.0));',
    '  vec3 col = mix(night, lit, dayMix);',
    '  float rim = pow(1.0 - clamp(dot(v, n), 0.0, 1.0), 2.6);',
    '  col += vec3(0.22, 0.48, 0.95) * rim * (0.22 + 0.78 * dayMix);',
    '  gl_FragColor = vec4(col, 1.0);',
    '}'
  ].join('\n');

  var ATMO_VS = [
    'varying vec3 vN;',
    'varying vec3 vWN;',
    'void main(){',
    '  vN = normalize(normalMatrix * normal);',
    '  vWN = normalize(mat3(modelMatrix) * normal);',
    '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
    '}'
  ].join('\n');

  var ATMO_FS = [
    'uniform vec3 sunDir;',
    'varying vec3 vN;',
    'varying vec3 vWN;',
    'void main(){',
    '  float rim = pow(max(0.0, 0.62 - dot(vN, vec3(0.0, 0.0, 1.0))), 3.4);',
    '  float sunlit = 0.34 + 0.66 * smoothstep(-0.45, 0.35, dot(vWN, sunDir));',
    '  vec3 col = mix(vec3(0.10, 0.26, 0.72), vec3(0.36, 0.66, 1.0), sunlit);',
    '  gl_FragColor = vec4(col * rim * (0.45 + 0.85 * sunlit), 1.0);',
    '}'
  ].join('\n');

  var SAT_VS = [
    'attribute float aSize;',
    'attribute vec3 aColor;',
    'varying vec3 vColor;',
    'uniform float uScale;',
    'void main(){',
    '  vColor = aColor;',
    '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
    '  gl_PointSize = max(2.0, aSize * uScale / max(0.05, -mv.z));',
    '  gl_Position = projectionMatrix * mv;',
    '}'
  ].join('\n');

  var SAT_FS = [
    'varying vec3 vColor;',
    'void main(){',
    '  vec2 c = gl_PointCoord - 0.5;',
    '  float r = length(c);',
    '  if (r > 0.5) discard;',
    '  float a = smoothstep(0.5, 0.14, r);',
    '  float core = smoothstep(0.18, 0.0, r);',
    '  vec3 col = vColor * (0.78 + 0.75 * core);',
    '  gl_FragColor = vec4(col, a);',
    '}'
  ].join('\n');

  function initThree() {
    canvas = el('gl');
    try {
      renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) {
      webglOk = false;
      var w = el('webgl-fallback'); if (w) w.hidden = false;
      return false;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setClearColor(0x02030a, 1);
    if ('outputColorSpace' in renderer) renderer.outputColorSpace = T.SRGBColorSpace;

    scene = new T.Scene();
    camera = new T.PerspectiveCamera(FOV, window.innerWidth / window.innerHeight, 0.01, 500);

    // 지구 텍스처 (데스크톱은 4096×2048, 모바일은 2048×1024)
    var big = window.innerWidth >= 900 && (window.devicePixelRatio || 1) >= 1;
    var W = big ? 4096 : 2048, H = W / 2;
    earthTexture = buildEarthTexture(W, H);

    earthMat = new T.ShaderMaterial({
      uniforms: { map: { value: earthTexture }, sunDir: { value: new T.Vector3(1, 0, 0) }, camPos: { value: new T.Vector3(0, 0, 3) } },
      vertexShader: EARTH_VS, fragmentShader: EARTH_FS
    });
    earth = new T.Mesh(new T.SphereGeometry(1, 128, 96), earthMat);
    scene.add(earth);

    atmoMat = new T.ShaderMaterial({
      uniforms: { sunDir: { value: new T.Vector3(1, 0, 0) } },
      vertexShader: ATMO_VS, fragmentShader: ATMO_FS,
      side: T.BackSide, blending: T.AdditiveBlending, transparent: true, depthWrite: false
    });
    atmo = new T.Mesh(new T.SphereGeometry(1.055, 64, 48), atmoMat);
    scene.add(atmo);

    // 별빛 배경
    (function () {
      var N = 2400;
      var pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
      var sd = 424242;
      function r() { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; }
      for (var i = 0; i < N; i++) {
        var u = r() * 2 - 1, th = r() * TWO_PI, rr = 60 + r() * 60;
        var sq = Math.sqrt(1 - u * u);
        pos[i * 3] = rr * sq * Math.cos(th);
        pos[i * 3 + 1] = rr * u;
        pos[i * 3 + 2] = rr * sq * Math.sin(th);
        var tint = 0.65 + r() * 0.35;
        var warm = r();
        col[i * 3] = tint * (warm > 0.8 ? 1.0 : 0.85);
        col[i * 3 + 1] = tint * 0.92;
        col[i * 3 + 2] = tint * (warm < 0.3 ? 1.0 : 0.88);
      }
      var g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(pos, 3));
      g.setAttribute('color', new T.BufferAttribute(col, 3));
      var m = new T.PointsMaterial({ size: 1.55, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, map: makeGlowTexture(32, 0.2) });
      starField = new T.Points(g, m);
      starField.frustumCulled = false;
      scene.add(starField);
    })();

    // 위성 점 구름
    satMat = new T.ShaderMaterial({
      uniforms: { uScale: { value: calcPointScale() } },
      vertexShader: SAT_VS, fragmentShader: SAT_FS,
      transparent: true, depthWrite: false, depthTest: true, blending: T.AdditiveBlending
    });

    // 선택 표시 그룹 (궤도 고리 · 지표 투영 · 수직선 · 글로우)
    selGroup = new T.Group();
    scene.add(selGroup);

    halo = new T.Sprite(new T.SpriteMaterial({
      map: makeGlowTexture(128, 0.18), color: 0xffffff, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending, opacity: 0.95
    }));
    halo.scale.setScalar(0.095);
    scene.add(halo);

    selGround = new T.Mesh(new T.RingGeometry(0.011, 0.019, 28), new T.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.95, side: T.DoubleSide, depthWrite: false
    }));
    scene.add(selGround);

    var ng = new T.BufferGeometry();
    nadirAttr = new T.BufferAttribute(new Float32Array(6), 3);
    ng.setAttribute('position', nadirAttr);
    nadirLine = new T.Line(ng, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, depthWrite: false }));
    nadirLine.frustumCulled = false;
    scene.add(nadirLine);

    // 한반도 3D 윤곽선 (텍스처 해상도와 무관하게 확대해도 선명)
    (function () {
      function addCountryLines(polys, color, opacity, radius) {
        for (var p = 0; p < polys.length; p++) {
          var ring = polys[p];
          if (!ring || ring.length < 3) continue;
          var pts = [];
          for (var k = 0; k <= ring.length; k++) {
            var ll = ring[k % ring.length];
            var v = latLonToVec(ll[1], ll[0], radius);
            pts.push(v.x, v.y, v.z);
          }
          var g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
          var m = new T.LineBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false, blending: T.AdditiveBlending });
          var ln = new T.Line(g, m);
          ln.frustumCulled = false;
          scene.add(ln);
        }
      }
      if (WORLD.nkorea && WORLD.nkorea.length) addCountryLines(WORLD.nkorea, 0xffc68a, 0.30, 1.0015);
      if (WORLD.korea && WORLD.korea.length) addCountryLines(WORLD.korea, 0xff8091, 0.85, 1.0019);
    })();

    // 관측 지점 표식
    observerMarker = new T.Mesh(new T.RingGeometry(0.014, 0.021, 24), new T.MeshBasicMaterial({
      color: 0xffe08a, transparent: true, opacity: 0.95, side: T.DoubleSide, depthWrite: false
    }));
    scene.add(observerMarker);
    placeObserverMarker();

    return true;
  }

  function calcPointScale() {
    var h = window.innerHeight || 800;
    var pr = Math.min(window.devicePixelRatio || 1, 2);
    return h * pr / (2 * Math.tan(FOV * D2R / 2));
  }

  var _zAxis = new T.Vector3(0, 0, 1);
  function placeObserverMarker() {
    if (!observerMarker) return;
    var dir = latLonToVec(state.observer.lat, state.observer.lon, 1).normalize();
    observerMarker.position.copy(dir).multiplyScalar(1.004);
    observerMarker.quaternion.setFromUnitVectors(_zAxis, dir);
  }

  var _v1 = new T.Vector3(), _v2 = new T.Vector3(), _v3 = new T.Vector3(), _oc = new T.Vector3(), _ocd = new T.Vector3();
  function isOccluded(camPos, p, r) {
    _ocd.subVectors(p, camPos);
    var len2 = _ocd.lengthSq();
    if (len2 < 1e-9) return false;
    var t = -camPos.dot(_ocd) / len2;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    _oc.copy(camPos).addScaledVector(_ocd, t);
    return _oc.length() < (r || 0.995) && t < 1;
  }

  function rebuildPointCloud() {
    var list = state.view, n = list.length;
    posArr = new Float32Array(n * 3);
    colArr = new Float32Array(n * 3);
    sizeArr = new Float32Array(n);
    for (var i = 0; i < n; i++) {
      var sat = list[i], c = CATS[sat.cat].rgb;
      colArr[i * 3] = c[0]; colArr[i * 3 + 1] = c[1]; colArr[i * 3 + 2] = c[2];
      sizeArr[i] = CATS[sat.cat].size;
      posArr[i * 3] = sat.vec.x; posArr[i * 3 + 1] = sat.vec.y; posArr[i * 3 + 2] = sat.vec.z;
    }
    if (satPoints) { scene.remove(satPoints); satPoints.geometry.dispose(); }
    satGeom = new T.BufferGeometry();
    satGeom.setAttribute('position', new T.BufferAttribute(posArr, 3));
    satGeom.setAttribute('aColor', new T.BufferAttribute(colArr, 3));
    satGeom.setAttribute('aSize', new T.BufferAttribute(sizeArr, 1));
    satPoints = new T.Points(satGeom, satMat);
    satPoints.frustumCulled = false;
    scene.add(satPoints);
  }

  /* ---------- 궤도 고리 ---------- */
  function computeOrbitRing(sat, ms) {
    var periodMs = sat.periodMin * 60000;
    var N = 256;
    var gmst = SAT.gstime(new Date(ms));
    var arr = new Float32Array((N + 1) * 3);
    var cnt = 0;
    for (var i = 0; i <= N; i++) {
      _d2.setTime(ms + periodMs * i / N);
      var pv;
      try { pv = SAT.propagate(sat.satrec, _d2); } catch (e) { pv = null; }
      if (!pv || !pv.position || !isFinite(pv.position.x) || !isFinite(pv.position.y) || !isFinite(pv.position.z)) continue;
      var ecf = SAT.eciToEcf(pv.position, gmst);
      arr[cnt * 3] = ecf.x * KM; arr[cnt * 3 + 1] = ecf.z * KM; arr[cnt * 3 + 2] = -ecf.y * KM;
      cnt++;
    }
    return arr.subarray(0, cnt * 3);
  }

  function buildRing(sat, ms) {
    var pts = computeOrbitRing(sat, ms);
    if (ringLine) { selGroup.remove(ringLine); ringLine.geometry.dispose(); ringLine.material.dispose(); ringLine = null; }
    if (pts.length < 6) return;
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(pts), 3));
    var mat = new T.LineBasicMaterial({
      color: CATS[sat.cat].hex, transparent: true, opacity: 0.92, depthWrite: false, blending: T.AdditiveBlending
    });
    ringLine = new T.Line(geo, mat);
    ringLine.frustumCulled = false;
    ringLine.visible = state.showOrbits;
    selGroup.add(ringLine);
    ringBaseMs = ms;
  }

  /* =====================================================================
     4. 카메라 (직접 구현한 궤도 컨트롤)
     ===================================================================== */
  var cam = {
    theta: 0, phi: 1.1, dist: 3.5,
    thetaT: 0, phiT: 1.1, distT: 3.5,
    target: new T.Vector3(), targetT: new T.Vector3()
  };

  function fitDist() {
    var w = window.innerWidth, h = window.innerHeight;
    var mobile = w < 900;
    var availW = mobile ? w - 24 : Math.max(240, w - 300 - 330 - 80);
    var availH = mobile ? h - 50 - 110 : h - 58 - 130;
    var r = Math.max(90, Math.min(availW, availH) * 0.46);
    var tan = Math.tan(FOV * D2R / 2);
    return Math.sqrt(1 + Math.pow((h / 2) / (tan * r), 2));
  }
  function koreaDist() { return window.innerWidth < 900 ? 1.55 : 1.85; }

  function angDiff(to, from) {
    var d = (to - from) % TWO_PI;
    if (d > Math.PI) d -= TWO_PI;
    if (d < -Math.PI) d += TWO_PI;
    return d;
  }
  function thetaForLon(lon) { return Math.atan2(Math.cos(lon * D2R), -Math.sin(lon * D2R)); }

  function viewLatLon(lat, lon, dist, instant) {
    cam.thetaT = thetaForLon(lon);
    cam.phiT = (90 - lat) * D2R;
    cam.distT = dist;
    cam.targetT.set(0, 0, 0);
    if (instant) { cam.theta = cam.thetaT; cam.phi = cam.phiT; cam.dist = cam.distT; cam.target.set(0, 0, 0); }
  }
  function turnToVector(v) {
    var d = _v1.copy(v).normalize();
    cam.thetaT = Math.atan2(d.x, d.z);
    cam.phiT = Math.acos(Math.max(-1, Math.min(1, d.y)));
  }

  function minDist() { return state.follow ? 0.28 : 1.14; }
  function maxDist() { return state.follow ? 14 : 26; }

  function setupControls() {
    var pointers = new Map();
    var dragging = false, moved = 0, downT = 0, downX = 0, downY = 0, singleId = null;
    var pinchSep = 0, pinchDist = 0;

    canvas.addEventListener('pointerdown', function (e) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }
      if (pointers.size === 1) {
        dragging = true; moved = 0; downT = performance.now(); downX = e.clientX; downY = e.clientY; singleId = e.pointerId;
        canvas.classList.add('dragging');
      } else if (pointers.size === 2) {
        dragging = false;
        var pts = Array.from(pointers.values());
        pinchSep = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        pinchDist = cam.distT;
      }
    });

    canvas.addEventListener('pointermove', function (e) {
      var p = pointers.get(e.pointerId);
      if (!p) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pointers.size === 1 && dragging) {
        moved += Math.abs(dx) + Math.abs(dy);
        cam.thetaT -= dx * 0.0052;
        cam.phiT = Math.max(0.07, Math.min(Math.PI - 0.07, cam.phiT - dy * 0.0052));
        cam.theta = cam.thetaT; cam.phi = cam.phiT;
      } else if (pointers.size === 2) {
        var pts = Array.from(pointers.values());
        var sep = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchSep > 4 && sep > 4) {
          var nd = Math.max(minDist(), Math.min(maxDist(), pinchDist * pinchSep / sep));
          cam.distT = nd; cam.dist = nd;
        }
        moved += 99;
      }
    });

    function endPointer(e) {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      if (pointers.size === 0) {
        canvas.classList.remove('dragging');
        if (dragging && singleId === e.pointerId && moved < 9 && performance.now() - downT < 650) {
          onCanvasTap(e.clientX, e.clientY);
        }
        dragging = false; singleId = null;
      } else if (pointers.size === 1) {
        // 핀치 → 한 손가락 회전으로 전환
        dragging = true; singleId = null; moved = 99;
      }
    }
    canvas.addEventListener('pointerup', endPointer);
    canvas.addEventListener('pointercancel', endPointer);
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      var f = Math.exp(Math.max(-1, Math.min(1, e.deltaY)) * 0.12 * 1.6);
      var nd = Math.max(minDist(), Math.min(maxDist(), cam.distT * f));
      cam.distT = nd; cam.dist = nd;
    }, { passive: false });

    window.addEventListener('resize', onResize);
  }

  function onResize() {
    if (!renderer) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    if (satMat) satMat.uniforms.uScale.value = calcPointScale();
    if (!state.follow) { cam.distT = Math.max(cam.distT, fitDist() * 0.55); }
  }

  /* ---------- 화면 탭 → 위성 선택 ---------- */
  function onCanvasTap(cx, cy) {
    var rect = canvas.getBoundingClientRect();
    var px = cx - rect.left, py = cy - rect.top;
    var best = null, bestD = (window.innerWidth < 900 ? 26 : 22);
    for (var i = 0; i < state.view.length; i++) {
      var sat = state.view[i];
      if (!sat.ok) continue;
      if (isOccluded(camera.position, sat.vec)) continue;
      _v2.copy(sat.vec).project(camera);
      if (_v2.z > 1 || _v2.z < -1) continue;
      var sx = (_v2.x * 0.5 + 0.5) * rect.width, sy = (-_v2.y * 0.5 + 0.5) * rect.height;
      var d = Math.hypot(sx - px, sy - py);
      if (d < bestD) { bestD = d; best = sat; }
    }
    if (best) selectSat(best, { openDetail: true });
  }

  /* =====================================================================
     5. UI: 목록 · 검색 · 필터 · 텔레메트리 · 통과 예보 · 시간
     ===================================================================== */
  function displayName(sat) { return sat.name; }

  function applyFilter() {
    var q = state.query.trim().toLowerCase();
    var f = state.filter;
    var out = [];
    for (var i = 0; i < state.sats.length; i++) {
      var sat = state.sats[i];
      if (f !== 'all' && sat.cat !== f) continue;
      if (q && sat.search.indexOf(q) < 0) continue;
      out.push(sat);
    }
    state.view = out;
    if (satPoints || out.length) rebuildPointCloud();
    renderList();
    rebuildLabels();
    updateCount();
    if (state.selected && (f !== 'all' || q)) { /* 선택은 유지 */ }
  }

  function updateCount() {
    var e = el('cat-count');
    if (!e) return;
    var total = state.sats.length, n = state.view.length;
    e.textContent = (state.filter === 'all' && !state.query) ? ('전체 ' + total + '기') : ('표시 ' + n + '기 / 전체 ' + total + '기');
  }

  function renderList() {
    var list = el('sat-list');
    if (!list) return;
    if (!state.view.length) { list.innerHTML = '<li class="list-empty">조건에 맞는 위성이 없어요.</li>'; return; }
    var h = '';
    for (var i = 0; i < state.view.length; i++) {
      var s = state.view[i];
      h += '<li><button type="button" class="sat-item' + (s === state.selected ? ' selected' : '') + '" data-norad="' + s.norad + '">' +
        '<span class="si-dot" style="--c:' + CATS[s.cat].color + '"></span>' +
        '<span class="si-name">' + esc(displayName(s)) + '</span>' +
        '<span class="si-id">' + s.norad + '</span></button></li>';
    }
    list.innerHTML = h;
  }

  function highlightListSelection() {
    var list = el('sat-list'); if (!list) return;
    var items = list.querySelectorAll('.sat-item.selected');
    for (var i = 0; i < items.length; i++) items[i].classList.remove('selected');
    if (!state.selected) return;
    var cur = list.querySelector('.sat-item[data-norad="' + state.selected.norad + '"]');
    if (cur) {
      cur.classList.add('selected');
      if (list.scrollHeight > list.clientHeight) {
        var r = cur.getBoundingClientRect(), lr = list.getBoundingClientRect();
        if (r.top < lr.top || r.bottom > lr.bottom) cur.scrollIntoView({ block: 'nearest' });
      }
    }
  }

  /* ---------- 라벨 ---------- */
  var labelEls = new Map();
  function rebuildLabels() {
    var box = el('labels'); if (!box) return;
    box.innerHTML = ''; labelEls.clear();
    var targets = [];
    if (state.showLabels) {
      for (var i = 0; i < state.view.length && i < 140; i++) targets.push(state.view[i]);
    }
    var sel = state.selected;
    if (sel && targets.indexOf(sel) < 0) targets.push(sel);
    for (var j = 0; j < targets.length; j++) {
      var sat = targets[j];
      var d = document.createElement('div');
      d.className = 'lbl' + (sat === sel ? ' sel' : '');
      d.textContent = displayName(sat);
      box.appendChild(d);
      d._hw = 0;
      labelEls.set(sat, d);
    }
  }

  function updateLabels() {
    if (!labelEls.size) return;
    var w = window.innerWidth, h = window.innerHeight;
    labelEls.forEach(function (d, sat) {
      if (!sat.ok) { d.style.display = 'none'; return; }
      if (isOccluded(camera.position, sat.vec, 0.99)) { d.style.display = 'none'; return; }
      _v2.copy(sat.vec).project(camera);
      if (_v2.z > 1 || _v2.z < -1 || Math.abs(_v2.x) > 1.02 || Math.abs(_v2.y) > 1.02) { d.style.display = 'none'; return; }
      d.style.display = '';
      if (!d._hw) d._hw = Math.max(34, (d.offsetWidth || 90) / 2 + 4);
      var x = (_v2.x * 0.5 + 0.5) * w, y = (-_v2.y * 0.5 + 0.5) * h;
      x = Math.max(d._hw, Math.min(w - d._hw, x));
      y = Math.max(40, Math.min(h - 24, y));
      d.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,-165%)';
    });
  }

  /* ---------- 선택 & 텔레메트리 ---------- */
  function selectSat(sat, opts) {
    opts = opts || {};
    state.selected = sat;
    if (sat) {
      if (!sat.ok) { _date.setTime(state.simMs); updateSat(sat, state.simMs, SAT.gstime(_date)); }
      halo.material.color.set(CATS[sat.cat].hex);
      selGround.material.color.set(CATS[sat.cat].hex);
      nadirLine.material.color.set(CATS[sat.cat].hex);
      if (ringLine) ringLine.material.color.set(CATS[sat.cat].hex);
      buildRing(sat, state.simMs);
      if (ringLine) ringLine.visible = state.showOrbits;
      selGround.visible = state.showOrbits; nadirLine.visible = state.showOrbits;
      updateTelemetryStatic();
      updateTelemetryLive();
      schedulePasses();
      if (opts.turn) maybeTurnTo(sat);
    }
    highlightListSelection();
    rebuildLabels();
    if (opts.openDetail) openDetail();
  }

  function maybeTurnTo(sat) {
    if (!sat.ok || state.follow) return;
    var camDir = _v3.copy(camera.position).sub(cam.target).normalize();
    var satDir = _v1.copy(sat.vec).normalize();
    if (camDir.dot(satDir) < 0.18) turnToVector(sat.vec);
  }

  function openDetail() {
    if (window.innerWidth < 900) openSheet('detail');
    else switchPTab('telemetry');
  }

  function latStr(lat) { return Math.abs(lat).toFixed(2) + '° ' + (lat >= 0 ? 'N' : 'S'); }
  function lonStr(lon) { return Math.abs(lon).toFixed(2) + '° ' + (lon >= 0 ? 'E' : 'W'); }

  function koreaStatus(sat) {
    var over = sat.lat >= 33 && sat.lat <= 43.5 && sat.lon >= 124 && sat.lon <= 132.5;
    var geoOver = sat.isGeo && sat.lon >= 124 && sat.lon <= 132.5;
    if (over) return { on: true, text: '✓ 한반도 상공' };
    if (geoOver) return { on: true, text: '✓ 한반도 상공 (정지궤도)' };
    return { on: false, text: '○ 한반도 밖' };
  }

  function updateTelemetryStatic() {
    var sat = state.selected;
    var tEmpty = el('t-empty'), tCard = el('t-card');
    if (!tEmpty || !tCard) return;
    if (!sat) { tEmpty.hidden = false; tCard.hidden = true; return; }
    tEmpty.hidden = true; tCard.hidden = false;
    el('t-dot').style.setProperty('--c', CATS[sat.cat].color);
    el('t-name').textContent = sat.ko || sat.en;
    el('t-en').textContent = sat.ko ? sat.en : ('객체 ' + sat.objId + ' · TLE ' + sat.l1.substring(18, 20));
    var catTag = el('t-cat');
    catTag.textContent = CATS[sat.cat].label;
    catTag.style.setProperty('--c', CATS[sat.cat].color);
    el('t-norad').textContent = 'NORAD ' + sat.norad;
    el('t-inc').innerHTML = sat.inclDeg.toFixed(2) + '°';
    el('t-period').innerHTML = sat.periodMin.toFixed(1) + '<small>분</small>';
    var geoNote = sat.isGeo ? '정지궤도 위성 — 지구 자전과 같은 주기(약 24시간)로 하늘의 한 자리에 머뭅니다. ' : '';
    el('t-note').textContent = geoNote + '학술·취미용 SGP4 추정 궤도입니다. 실제 관측 조건(날씨·지형·시야)과 다를 수 있어요.';
    el('pass-target').textContent = sat.ko || sat.en;
  }

  function updateTelemetryLive() {
    var sat = state.selected;
    if (!sat || !sat.ok || !el('t-card') || el('t-card').hidden) return;
    el('t-alt').innerHTML = sat.alt.toFixed(1) + '<small>km</small>';
    el('t-speed').innerHTML = sat.speed.toFixed(2) + '<small>km/s</small>';
    el('t-lat').textContent = latStr(sat.lat);
    el('t-lon').textContent = lonStr(sat.lon);
    var ks = koreaStatus(sat);
    var kb = el('t-korea');
    kb.textContent = ks.text;
    kb.className = 'tag ' + (ks.on ? 'korea-on' : 'korea-off');
  }

  /* ---------- 통과 예보 ---------- */
  var passTimer = null;

  function schedulePasses() {
    clearTimeout(passTimer);
    var sat = state.selected;
    if (!sat) { state.passInfo = null; renderPass(); return; }
    el('pass-loading').hidden = false;
    passTimer = setTimeout(function () {
      try { state.passInfo = computePassInfo(sat, state.observer, state.simMs); }
      catch (e) { state.passInfo = { error: true, satNorad: sat.norad, passes: [] }; }
      state.passBaseMs = state.simMs;
      el('pass-loading').hidden = true;
      renderPass();
    }, 30);
  }

  function sunElevDeg(ms, gd) {
    var s = sunEciUnit(ms);
    var gmst = SAT.gstime(new Date(ms));
    var ecf = SAT.eciToEcf({ x: s.x * 6371, y: s.y * 6371, z: s.z * 6371 }, gmst);
    return SAT.ecfToLookAngles(gd, ecf).elevation * R2D;
  }

  function obsGd(obs) { return { longitude: obs.lon * D2R, latitude: obs.lat * D2R, height: 0 }; }

  function computePassInfo(sat, obs, startMs) {
    var gd = obsGd(obs);
    var info = { satNorad: sat.norad, baseMs: startMs, geo: false, look: null, passes: [], windowEnd: startMs + 24 * 3600 * 1000 };

    if (sat.isGeo) {
      info.geo = true;
      var ecf = propEcf(sat, startMs);
      if (ecf) {
        var lk = SAT.ecfToLookAngles(gd, ecf);
        info.look = { el: lk.elevation * R2D, az: ((lk.azimuth * R2D) + 360) % 360 };
      }
      return info;
    }

    var STEP = 20000, H24 = 24 * 3600 * 1000;
    var N = Math.floor(H24 / STEP);
    var els = new Float32Array(N + 1);
    for (var i = 0; i <= N; i++) {
      var e2 = propEcf(sat, startMs + i * STEP);
      if (!e2) { els[i] = -90; continue; }
      els[i] = SAT.ecfToLookAngles(gd, e2).elevation * R2D;
    }

    function refineEdge(tIn, tOut) {
      var a = tIn, b = tOut;
      for (var k = 0; k < 14; k++) {
        var m = (a + b) / 2;
        var ecfm = propEcf(sat, m);
        var elm = ecfm ? SAT.ecfToLookAngles(gd, ecfm).elevation : -1;
        if (elm > 0) a = m; else b = m;
      }
      return a; // 지평선 위 → 아래 경계는 a가 마지막 위쪽 시각
    }

    var idx = 0;
    while (idx <= N) {
      if (els[idx] <= 0) { idx++; continue; }
      var j = idx;
      while (j + 1 <= N && els[j + 1] > 0) j++;
      var mi = idx;
      for (var k = idx; k <= j; k++) if (els[k] > els[mi]) mi = k;
      var maxEl = els[mi];
      var longPass = (j - idx) * STEP > 4 * 3600 * 1000;

      if (maxEl >= 10 || longPass) {
        var aos = startMs + idx * STEP;
        if (idx > 0) aos = refineEdge(aos, startMs + (idx - 1) * STEP);
        var los = startMs + j * STEP;
        if (j < N) los = refineEdge(los, startMs + (j + 1) * STEP);

        // 최고 고도 시각 정밀화 (±STEP, 1초 간격)
        var tc0 = Math.max(startMs, startMs + mi * STEP - STEP);
        var tc1 = Math.min(startMs + H24, startMs + mi * STEP + STEP);
        var tca = startMs + mi * STEP, bestEl = els[mi], bestLook = null;
        for (var t = tc0; t <= tc1; t += 1000) {
          var ecft = propEcf(sat, t);
          if (!ecft) continue;
          var lkt = SAT.ecfToLookAngles(gd, ecft);
          var elt = lkt.elevation * R2D;
          if (elt > bestEl) { bestEl = elt; tca = t; bestLook = lkt; }
        }
        if (!bestLook) {
          var eb = propEcf(sat, tca);
          bestLook = eb ? SAT.ecfToLookAngles(gd, eb) : null;
        }
        var az = bestLook ? ((bestLook.azimuth * R2D) + 360) % 360 : 0;
        var sunEl = sunElevDeg(tca, gd);
        var vis = sunEl < -12 ? 'night' : (sunEl < 0 ? 'dusk' : 'day');
        info.passes.push({
          aos: aos, tca: tca, los: los, maxEl: bestEl, az: az, sunEl: sunEl, vis: vis,
          long: longPass, clipped: j >= N
        });
      }
      idx = j + 1;
    }
    info.passes.sort(function (a, b) { return a.aos - b.aos; });
    info.passes = info.passes.slice(0, 5);
    return info;
  }

  function renderPass() {
    var info = state.passInfo;
    var listEl = el('pass-list'), geoEl = el('pass-geo'), emptyEl = el('pass-empty'), noteEl = el('pass-note'), baseEl = el('pass-base');
    if (!listEl) return;
    el('pass-loading').hidden = true;
    geoEl.hidden = true; emptyEl.hidden = true; noteEl.hidden = true;
    listEl.innerHTML = '';
    if (!info) { return; }
    if (baseEl) baseEl.textContent = '기준 ' + fmtDateOnly(info.baseMs) + ' ' + fmtHMS(info.baseMs) + ' KST';
    if (info.error) { emptyEl.hidden = false; emptyEl.textContent = '궤도 계산 중 문제가 생겼어요. 다른 위성을 골라 다시 시도해 주세요.'; return; }

    if (info.geo) {
      geoEl.hidden = false;
      var lk = info.look;
      var html = '<span class="geo-big">🛰️ 상시 정지궤도 관측</span>';
      if (lk && lk.el > 0) {
        html += '정지궤도 위성이라 하늘의 한 자리에 머물러 통과 예보 없이 <b>언제든 관측</b>할 수 있어요.<br>' +
          '현재 이 지점에서 <b>고도각 ' + lk.el.toFixed(1) + '°</b> · <b>방위각 ' + compass(lk.az) + ' ' + lk.az.toFixed(0) + '°</b> — 지평선 위에 떠 있습니다.';
      } else if (lk) {
        html += '지금은 이 지점에서 <b>고도각 ' + lk.el.toFixed(1) + '°</b>로 지평선 아래에 있어 보이지 않아요. 다른 관측 지점을 골라 보세요.';
      } else {
        html += '현재 위치를 계산하지 못했어요.';
      }
      geoEl.innerHTML = html;
      return;
    }

    if (!info.passes || !info.passes.length) {
      emptyEl.hidden = false;
      emptyEl.textContent = '향후 24시간 안에 최대 고도각 10° 이상 통과가 없어요. (지평선에 낮게 스치거나 지구 반대편을 지나갑니다)';
      return;
    }

    var h = '';
    for (var i = 0; i < info.passes.length; i++) {
      var p = info.passes[i];
      var badgeTxt, badgeCls;
      if (p.vis === 'night') { badgeTxt = '🌙 어두운 밤 · 맨눈 관측 유리'; badgeCls = 'night'; }
      else if (p.vis === 'dusk') { badgeTxt = '🌆 박명 · 밝은 위성만 보임'; badgeCls = 'dusk'; }
      else { badgeTxt = '☀️ 주간 · 맨눈 관측 어려움'; badgeCls = 'day'; }
      var elTxt = p.maxEl.toFixed(1) + '°';
      var note = p.maxEl >= 60 ? '머리 위 가까이' : (p.maxEl >= 30 ? '보기 좋은 고도' : '낮게 지나감');
      h += '<li class="pass-item">' +
        '<div class="pi-head"><span class="pi-idx">' + (i + 1) + '</span><span class="pi-date">' + fmtDateOnly(p.aos) + '</span>' +
        '<span class="pi-badge ' + badgeCls + '">' + badgeTxt + '</span></div>' +
        '<div class="pi-times">' +
        '<div><span>뜨는 시각</span><b>' + fmtHMS(p.aos) + '</b></div>' +
        '<div><span>최고 고도</span><b>' + fmtHMS(p.tca) + '</b></div>' +
        '<div><span>지는 시각</span><b>' + fmtHMS(p.los) + '</b></div>' +
        '</div>' +
        '<div class="pi-meta"><span>최대 고도각 <b>' + elTxt + '</b> (' + note + ')</span>' +
        '<span>방위각 <b>' + compass(p.az) + ' ' + p.az.toFixed(0) + '°</b></span>' +
        '<span>체류 <b>' + fmtDur(p.los - p.aos) + '</b></span>' +
        (p.long ? '<span>긴 체류 · 고궤도</span>' : '') + '</div>' +
        '</li>';
    }
    listEl.innerHTML = h;
    noteEl.hidden = false;
    noteEl.textContent = '시각은 모두 한국시간(KST)입니다. 고도각 10° 이상만 표시하며, 통과 시각·고도는 지상 관측 지점 기준 SGP4 추정치예요.';
  }

  /* ---------- 시간 제어 ---------- */
  function updateTimeUI() {
    var pb = el('btn-pause');
    if (pb) {
      pb.textContent = state.playing ? '⏸ 일시정지' : '▶ 재생';
      pb.setAttribute('aria-pressed', state.playing ? 'false' : 'true');
    }
    var sp = document.querySelectorAll('.speed');
    for (var i = 0; i < sp.length; i++) sp[i].classList.toggle('active', Number(sp[i].dataset.speed) === state.speed);
    updateClocks();
  }

  function updateClocks() {
    var ms = state.simMs;
    var k = el('kst-clock'), u = el('utc-clock'), st = el('sim-time');
    if (k) k.textContent = 'KST ' + fmtHMS(ms);
    if (u) u.textContent = 'UTC ' + fmtUTC(ms) + ' · ' + state.speed + '×' + (state.playing ? '' : ' ❚❚');
    if (st) st.innerHTML = '<b>KST</b> ' + fmtKSTDate(ms) + ' <span class="utc">· UTC ' + fmtUTC(ms) + ' · ' + state.speed + '×' + (state.playing ? '' : ' (일시정지)') + '</span>';
  }

  function setSpeed(s) {
    state.speed = s;
    if (!state.playing) state.playing = true;
    updateTimeUI();
  }
  function togglePause() { state.playing = !state.playing; updateTimeUI(); }
  function goNow() {
    state.simMs = Date.now();
    state.playing = true;
    state.speed = 1;
    updateTimeUI();
    if (state.selected) schedulePasses();
  }

  /* ---------- 따라가기 ---------- */
  function setFollow(on) {
    if (on && !state.selected) selectSat(state.byNorad.get('25544') || state.sats[0], {});
    state.follow = !!on;
    var tf = el('t-follow'), bf = el('btn-follow');
    if (tf) { tf.setAttribute('aria-pressed', state.follow ? 'true' : 'false'); tf.textContent = state.follow ? '🎯 따라가기 중' : '🎯 따라가기'; }
    if (bf) { bf.setAttribute('aria-pressed', state.follow ? 'true' : 'false'); bf.textContent = state.follow ? '🎯 따라가기 중' : '🎯 따라가기'; }
    if (state.follow) {
      cam.distT = Math.max(0.34, Math.min(cam.distT, 1.15));
    } else {
      cam.targetT.set(0, 0, 0);
      cam.distT = Math.max(cam.distT, fitDist() * 0.72);
    }
  }

  /* ---------- 모바일 시트 & 탭 ---------- */
  function switchPTab(tab) {
    var tabs = document.querySelectorAll('.ptab');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].dataset.ptab === tab;
      tabs[i].classList.toggle('active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    el('tab-telemetry').hidden = tab !== 'telemetry';
    el('tab-pass').hidden = tab !== 'pass';
  }

  function openSheet(name) {
    document.body.dataset.sheet = name;
    var tabs = document.querySelectorAll('.mtab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.toggle('active', tabs[i].dataset.sheet === name);
    el('side-left').classList.toggle('sheet-open', name === 'list');
    el('side-right').classList.toggle('sheet-open', name === 'detail' || name === 'pass');
    if (name === 'detail') switchPTab('telemetry');
    if (name === 'pass') switchPTab('pass');
  }
  function closeSheet() {
    document.body.dataset.sheet = '';
    var tabs = document.querySelectorAll('.mtab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.remove('active');
    el('side-left').classList.remove('sheet-open');
    el('side-right').classList.remove('sheet-open');
  }

  /* ---------- 아카이브 모달 ---------- */
  function openArchive() {
    var m = el('archive-modal');
    if (!m) return;
    m.hidden = false;
    document.body.classList.add('modal-open');
    var x = m.querySelector('.modal-x'); if (x) x.focus();
  }
  function closeArchive() {
    var m = el('archive-modal');
    if (!m) return;
    m.hidden = true;
    document.body.classList.remove('modal-open');
  }

  /* ---------- 지오로케이션 ---------- */
  function useGeo() {
    var note = el('obs-note');
    if (!navigator.geolocation) { if (note) { note.hidden = false; note.textContent = '이 브라우저에서는 위치 기능을 쓸 수 없어요.'; } return; }
    if (note) { note.hidden = false; note.textContent = '내 위치를 확인하는 중…'; }
    navigator.geolocation.getCurrentPosition(function (pos) {
      state.observer = { key: 'geo', name: '내 위치', lat: pos.coords.latitude, lon: pos.coords.longitude };
      placeObserverMarker();
      syncObserverUI();
      if (note) { note.hidden = false; note.textContent = '내 위치(GPS)를 관측 지점으로 설정했어요.'; }
      schedulePasses();
    }, function () {
      if (note) { note.hidden = false; note.textContent = '위치 권한을 받지 못했어요. 브라우저 위치 권한을 허용하거나 프리셋을 골라 주세요.'; }
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 });
  }

  function syncObserverUI() {
    var sel = el('obs-select');
    if (sel) {
      var found = false;
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === state.observer.key) found = true;
      if (!found) { // 내 위치 옵션 추가
        var o = document.createElement('option'); o.value = 'geo'; o.textContent = '내 위치 (GPS)';
        sel.appendChild(o);
      }
      sel.value = state.observer.key;
    }
    var oc = el('obs-coord');
    if (oc) oc.textContent = '관측 지점: ' + state.observer.name + ' (' + latStr(state.observer.lat) + ', ' + lonStr(state.observer.lon) + ')';
  }

  /* =====================================================================
     6. 이벤트 연결
     ===================================================================== */
  function setupUI() {
    // 검색
    el('search').addEventListener('input', function (e) { state.query = e.target.value || ''; applyFilter(); });

    // 카테고리 칩
    el('cat-chips').addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('.chip') : null;
      if (!chip) return;
      state.filter = chip.dataset.cat || 'all';
      var chips = document.querySelectorAll('#cat-chips .chip');
      for (var i = 0; i < chips.length; i++) {
        var on = chips[i] === chip;
        chips[i].classList.toggle('active', on);
        chips[i].setAttribute('aria-selected', on ? 'true' : 'false');
      }
      applyFilter();
    });

    // 목록
    el('sat-list').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('.sat-item') : null;
      if (!b) return;
      var sat = state.byNorad.get(b.dataset.norad);
      if (sat) selectSat(sat, { turn: true, openDetail: true });
    });

    // 토글
    el('toggle-orbits').addEventListener('change', function (e) {
      state.showOrbits = e.target.checked;
      if (ringLine) ringLine.visible = state.showOrbits;
      selGround.visible = state.showOrbits;
      nadirLine.visible = state.showOrbits;
    });
    el('toggle-labels').addEventListener('change', function (e) {
      state.showLabels = e.target.checked;
      rebuildLabels();
    });

    // 오른쪽 탭
    document.querySelectorAll('.ptab').forEach(function (b) {
      b.addEventListener('click', function () { switchPTab(b.dataset.ptab); });
    });

    // 텔레메트리 버튼
    el('t-follow').addEventListener('click', function () { setFollow(!state.follow); });
    el('t-pass').addEventListener('click', function () {
      switchPTab('pass');
      if (window.innerWidth < 900) openSheet('pass');
    });

    // 통과 예보 관측 지점
    el('obs-select').addEventListener('change', function (e) {
      var k = e.target.value;
      if (k === 'geo') { useGeo(); return; }
      var p = PLACES[k]; if (!p) return;
      state.observer = { key: k, name: p.name, lat: p.lat, lon: p.lon };
      placeObserverMarker();
      syncObserverUI();
      var n = el('obs-note'); if (n) n.hidden = true;
      schedulePasses();
    });
    el('btn-geo').addEventListener('click', useGeo);

    // 시간
    el('btn-pause').addEventListener('click', togglePause);
    document.querySelectorAll('.speed').forEach(function (b) {
      b.addEventListener('click', function () { setSpeed(Number(b.dataset.speed)); });
    });
    el('btn-now').addEventListener('click', goNow);

    // 보기 버튼
    el('btn-korea').addEventListener('click', function () {
      if (state.follow) setFollow(false);
      viewLatLon(37.4, 127.2, koreaDist());
    });
    el('btn-global').addEventListener('click', function () {
      if (state.follow) setFollow(false);
      viewLatLon(24, 127, fitDist());
    });
    el('btn-follow').addEventListener('click', function () { setFollow(!state.follow); });

    // 아카이브 모달
    el('btn-archive').addEventListener('click', openArchive);
    var modal = el('archive-modal');
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target.closest && e.target.closest('[data-close]')) closeArchive();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { if (modal && !modal.hidden) closeArchive(); }
      if (e.key === ' ' && e.target === document.body) { e.preventDefault(); togglePause(); }
    });

    // 모바일 탭
    document.querySelectorAll('.mtab').forEach(function (b) {
      b.addEventListener('click', function () {
        var name = b.dataset.sheet;
        if (name === 'archive') { openArchive(); return; }
        if (document.body.dataset.sheet === name) closeSheet();
        else openSheet(name);
      });
    });

    syncObserverUI();
    updateTimeUI();
  }

  /* =====================================================================
     7. 렌더 루프
     ===================================================================== */
  var lastT = 0, lastTele = 0, lastClock = 0, lastLabel = 0, frameN = 0;

  function frame(now) {
    if (!lastT) lastT = now;
    var dt = (now - lastT) / 1000; lastT = now;
    if (dt > 0.25) dt = 0.25;

    if (state.playing && state.speed > 0) state.simMs += dt * 1000 * state.speed;
    frameN++;

    _date.setTime(state.simMs);
    var gmst = SAT.gstime(_date);

    // 보이는 위성 전파
    var view = state.view, n = view.length;
    for (var i = 0; i < n; i++) {
      var sat = view[i];
      updateSat(sat, state.simMs, gmst);
      if (posArr) {
        posArr[i * 3] = sat.vec.x; posArr[i * 3 + 1] = sat.vec.y; posArr[i * 3 + 2] = sat.vec.z;
        sizeArr[i] = CATS[sat.cat].size * (sat === state.selected ? 1.75 : 1);
      }
    }
    if (satGeom) {
      satGeom.attributes.position.needsUpdate = true;
      satGeom.attributes.aSize.needsUpdate = true;
    }
    var sel = state.selected;
    if (sel && view.indexOf(sel) < 0) updateSat(sel, state.simMs, gmst);

    // 태양 방향
    var sd = sunDirScene(state.simMs, gmst);
    earthMat.uniforms.sunDir.value.copy(sd);
    atmoMat.uniforms.sunDir.value.copy(sd);

    // 카메라 목표
    if (state.follow && sel && sel.ok) cam.targetT.copy(sel.vec);
    var k = 1 - Math.exp(-dt * 9.5);
    cam.theta += angDiff(cam.thetaT, cam.theta) * k;
    cam.phi += (cam.phiT - cam.phi) * k;
    cam.dist += (cam.distT - cam.dist) * k;
    var kt = 1 - Math.exp(-dt * 7);
    cam.target.lerp(cam.targetT, kt);
    var sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
    camera.position.set(
      cam.target.x + cam.dist * sp * Math.sin(cam.theta),
      cam.target.y + cam.dist * cp,
      cam.target.z + cam.dist * sp * Math.cos(cam.theta)
    );
    camera.lookAt(cam.target);
    earthMat.uniforms.camPos.value.copy(camera.position);

    // 선택 위성 표시
    if (sel && sel.ok) {
      halo.visible = true;
      halo.position.copy(sel.vec);
      var pulse = 1 + 0.16 * Math.sin(now / 260);
      var away = camera.position.distanceTo(sel.vec);
      halo.scale.setScalar(Math.min(0.095, 0.02 + away * 0.042) * pulse * 0.7);
      var dir = _v1.copy(sel.vec).normalize();
      selGround.position.copy(dir).multiplyScalar(1.004);
      selGround.quaternion.setFromUnitVectors(_zAxis, dir);
      var na = nadirAttr.array;
      na[0] = sel.vec.x; na[1] = sel.vec.y; na[2] = sel.vec.z;
      na[3] = dir.x * 1.003; na[4] = dir.y * 1.003; na[5] = dir.z * 1.003;
      nadirAttr.needsUpdate = true;
      // 궤도 고리는 시간이 흐르면 주기적으로 다시 계산
      if (state.showOrbits && Math.abs(state.simMs - ringBaseMs) > 45000) buildRing(sel, state.simMs);
    } else {
      halo.visible = false;
      selGround.visible = false;
      nadirLine.visible = false;
    }
    if (ringLine) ringLine.visible = state.showOrbits;

    if (now - lastLabel > 55) { updateLabels(); lastLabel = now; }
    if (now - lastTele > 200) { updateTelemetryLive(); lastTele = now; }
    if (now - lastClock > 100) { updateClocks(); lastClock = now; }

    renderer.render(scene, camera);
  }

  /* =====================================================================
     8. 시작
     ===================================================================== */
  function init() {
    setupUI();
    var ok = initThree();
    if (!ok) {
      var b = el('data-badge'); if (b) b.textContent = 'WebGL 사용 불가';
      return;
    }
    // 첫 화면: 내장 스냅샷 즉시 표시 → 실시간 CelesTrak으로 자동 업그레이드
    updateBadge({ state: 'loading' });
    setData(snapshotEntries(), { state: 'snapshot', epoch: SNAP.epoch });
    viewLatLon(24, 127, fitDist(), true);
    setupControls();
    renderer.setAnimationLoop(frame);
    updateTimeUI();

    // 실시간 시도 (캐시가 있으면 즉시, 없으면 네트워크)
    setTimeout(function () { loadLive(); }, 60);

    // 디버그/검증용 훅
    window.ORBITKR_DEBUG = {
      info: function () {
        return {
          dataState: state.dataState,
          total: state.sats.length,
          visible: state.view.length,
          filter: state.filter,
          query: state.query,
          selected: state.selected ? state.selected.norad : null,
          selectedName: state.selected ? state.selected.name : null,
          selectedOk: state.selected ? !!state.selected.ok : false,
          follow: state.follow,
          showOrbits: state.showOrbits,
          showLabels: state.showLabels,
          simMs: state.simMs,
          speed: state.speed,
          playing: state.playing,
          observer: state.observer,
          passCount: state.passInfo && state.passInfo.passes ? state.passInfo.passes.length : 0,
          passGeo: state.passInfo ? !!state.passInfo.geo : false,
          frameN: frameN,
          cam: { theta: cam.theta, phi: cam.phi, dist: cam.dist }
        };
      },
      render: function () {
        return { calls: renderer.info.render.calls, points: renderer.info.render.points, triangles: renderer.info.render.triangles };
      },
      cameraPosition: function () { return camera.position.toArray(); },
      visibleOnScreen: function () {
        var out = [], w = window.innerWidth, h = window.innerHeight;
        for (var i = 0; i < state.view.length; i++) {
          var sat = state.view[i];
          if (!sat.ok) continue;
          if (isOccluded(camera.position, sat.vec)) continue;
          _v2.copy(sat.vec).project(camera);
          if (_v2.z > 1 || _v2.z < -1 || Math.abs(_v2.x) > 0.92 || Math.abs(_v2.y) > 0.92) continue;
          out.push({ norad: sat.norad, name: sat.name, x: Math.round((_v2.x * 0.5 + 0.5) * w), y: Math.round((-_v2.y * 0.5 + 0.5) * h) });
        }
        return out;
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
