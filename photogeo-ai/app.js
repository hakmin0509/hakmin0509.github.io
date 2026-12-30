/* 포토지오 (PhotoGeo AI) — app.js
   사진 한 장 위치·지역 판독기
   ① 순수 JS EXIF(GPS·고도·방위각·촬영일시·카메라) 파서  ② Nominatim 역지오코딩 + Leaflet 지도
   ③ 시각 단서 규칙 점수(오프라인)  ④ 선택형 Gemini 2.5 Flash 비전 추정
   외부 라이브러리: Leaflet 1.9.4(지도) 외 없음. 서버 없음. */
(function () {
  'use strict';

  /* ───────────────────────── 도우미 ───────────────────────── */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var LS_KEYS = {
    key: 'photogeo.geminiKey.v1',
    geo: 'photogeo.geocache.v1',
    clues: 'photogeo.clues.v1'
  };
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { window.localStorage.removeItem(k); } catch (e) {} }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ───────────────────────── 상태 ───────────────────────── */
  var state = {
    file: null,
    fileUrl: null,
    dims: null,
    exif: null,
    location: null,
    geoToken: 0,
    aiBusy: false,
    clues: {}
  };

  var mapEl, mapFallback, fallbackLabel, fallbackRing;
  var coordsText, radiusText, mapBadge, exifBadge, exifEmpty, exifGrid, exifNote;
  var addrStatus, addrGrid, addrFull, addrCountry, addrSido, addrSigungu, addrDong, addrRoad;
  var linkGoogle, linkNaver, linkKakao;
  var aiStatus, aiResult, btnAi;
  var keyBox, geminiKeyInput, keyStatus;

  /* ═════════════════════════ 탭 전환 ═════════════════════════ */
  var tabs = [];
  function showTab(id, opts) {
    var valid = ['locate', 'clues', 'papers'];
    if (valid.indexOf(id) < 0) id = 'locate';
    tabs.forEach(function (btn) {
      var on = btn.getAttribute('data-tab') === id;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
      var panel = document.getElementById(btn.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (!opts || opts.hash !== false) {
      try { history.replaceState(null, '', '#' + id); } catch (e) {}
    }
    if (!opts || opts.scroll !== false) {
      if (window.scrollY > 120) window.scrollTo(0, 0);
    }
    if (id === 'locate' && leafletOk && map) {
      setTimeout(function () { try { map.invalidateSize(); } catch (e) {} }, 60);
    }
  }

  function initTabs() {
    tabs = $$('.tab');
    tabs.forEach(function (btn, i) {
      btn.addEventListener('click', function () { showTab(btn.getAttribute('data-tab')); });
      btn.addEventListener('keydown', function (e) {
        var dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        var next = tabs[(i + dir + tabs.length) % tabs.length];
        next.focus();
        showTab(next.getAttribute('data-tab'));
      });
    });
    $$('[data-goto]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        showTab(a.getAttribute('data-goto'));
      });
    });
    var h = (location.hash || '').replace('#', '');
    showTab(['locate', 'clues', 'papers'].indexOf(h) >= 0 ? h : 'locate', { scroll: false, hash: false });
    window.addEventListener('hashchange', function () {
      var hh = (location.hash || '').replace('#', '');
      if (['locate', 'clues', 'papers'].indexOf(hh) >= 0) showTab(hh, { hash: false, scroll: false });
    });
  }

  /* ═════════════════════════ EXIF 파서 (순수 JS) ═════════════════════════ */
  var TYPE_SIZE = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };

  function parseTiff(view, base, limit) {
    if (base + 8 > limit) return null;
    var bom = view.getUint16(base, false);
    var le;
    if (bom === 0x4949) le = true;
    else if (bom === 0x4D4D) le = false;
    else return null;

    function u16(o) { return view.getUint16(o, le); }
    function u32(o) { return view.getUint32(o, le); }
    function rat(o) { var d = u32(o + 4); return d ? u32(o) / d : null; }
    if (u16(base + 2) !== 42) return null;

    var out = {
      hasExif: true, make: null, model: null, orientation: null,
      dateTime: null, dateTimeOriginal: null, gps: null, exif: {}
    };

    function entryAt(entryOff) {
      var tag = u16(entryOff), type = u16(entryOff + 2), count = u32(entryOff + 4);
      var size = (TYPE_SIZE[type] || 1) * count;
      if (size > 65536) return null;
      var off = entryOff + 8;
      if (size > 4) off = base + u32(entryOff + 8);
      if (off < base || off + size > limit) return null;
      return { tag: tag, type: type, count: count, off: off, size: size };
    }
    function ascii(v) {
      if (!v) return null;
      var s = '', max = Math.min(v.size, 128);
      for (var i = 0; i < max; i++) {
        var c = view.getUint8(v.off + i);
        if (c === 0) break;
        s += String.fromCharCode(c);
      }
      s = s.replace(/[\u0000-\u001f]+/g, '').trim();
      return s || null;
    }
    function readIfd(relOff, cb) {
      if (!relOff || relOff <= 0) return;
      var abs = base + relOff;
      if (abs + 2 > limit) return;
      var n = u16(abs);
      if (n > 512) return;
      for (var i = 0; i < n; i++) {
        var eOff = abs + 2 + i * 12;
        if (eOff + 12 > limit) break;
        var v = entryAt(eOff);
        if (v) cb(v);
      }
    }

    var ifd0Off = u32(base + 4);
    var exifPtr = 0, gpsPtr = 0;
    readIfd(ifd0Off, function (v) {
      switch (v.tag) {
        case 0x010F: out.make = ascii(v); break;
        case 0x0110: out.model = ascii(v); break;
        case 0x0112: if (v.type === 3) out.orientation = u16(v.off); break;
        case 0x0132: out.dateTime = ascii(v); break;
        case 0x8769: exifPtr = u32(v.off); break;
        case 0x8825: gpsPtr = u32(v.off); break;
      }
    });
    readIfd(exifPtr, function (v) {
      switch (v.tag) {
        case 0x9003: out.dateTimeOriginal = ascii(v); break;
        case 0x9004: if (!out.dateTimeOriginal) out.dateTimeOriginal = ascii(v); break;
        case 0xA002: out.exif.pixelX = u32(v.off); break;
        case 0xA003: out.exif.pixelY = u32(v.off); break;
      }
    });

    var g = {
      lat: null, lon: null, latRef: null, lonRef: null,
      altitude: null, altitudeRef: null, direction: null, directionRef: null, accuracy: null
    };
    var latArr = null, lonArr = null;
    readIfd(gpsPtr, function (v) {
      switch (v.tag) {
        case 0x0001: g.latRef = ascii(v); break;
        case 0x0002:
          if (v.type === 5 && v.count >= 3) latArr = [rat(v.off), rat(v.off + 8), rat(v.off + 16)];
          break;
        case 0x0003: g.lonRef = ascii(v); break;
        case 0x0004:
          if (v.type === 5 && v.count >= 3) lonArr = [rat(v.off), rat(v.off + 8), rat(v.off + 16)];
          break;
        case 0x0005: g.altitudeRef = view.getUint8(v.off); break;
        case 0x0006: if (v.type === 5) g.altitude = rat(v.off); break;
        case 0x0010: g.directionRef = ascii(v); break;
        case 0x0011: if (v.type === 5) g.direction = rat(v.off); break;
        case 0x001F: if (v.type === 5) g.accuracy = rat(v.off); break;
      }
    });

    if (latArr && lonArr &&
        latArr.every(function (n) { return typeof n === 'number' && isFinite(n); }) &&
        lonArr.every(function (n) { return typeof n === 'number' && isFinite(n); })) {
      var lat = latArr[0] + latArr[1] / 60 + latArr[2] / 3600;
      var lon = lonArr[0] + lonArr[1] / 60 + lonArr[2] / 3600;
      if (g.latRef && g.latRef.toUpperCase().charAt(0) === 'S') lat = -lat;
      if (g.lonRef && g.lonRef.toUpperCase().charAt(0) === 'W') lon = -lon;
      if (isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0)) {
        g.lat = lat;
        g.lon = lon;
        if (g.altitude != null && g.altitudeRef === 1) g.altitude = -g.altitude;
        if (g.direction != null && isFinite(g.direction)) g.direction = ((g.direction % 360) + 360) % 360;
        out.gps = g;
      }
    }
    return out;
  }

  function parseExifFromBuffer(buf) {
    var view = new DataView(buf);
    var len = view.byteLength;
    if (len < 4 || view.getUint16(0) !== 0xFFD8) return null;
    var off = 2;
    var guard = 0;
    while (off + 4 <= len && guard++ < 512) {
      if (view.getUint8(off) !== 0xFF) { off++; continue; }
      var marker = view.getUint8(off + 1);
      if (marker === 0xFF) { off++; continue; }
      if (marker === 0xD8 || marker === 0x01 || (marker >= 0xD0 && marker <= 0xD7)) { off += 2; continue; }
      if (marker === 0xDA) break; /* SOS — 이미지 데이터 시작 */
      if (off + 4 > len) break;
      var segLen = view.getUint16(off + 2);
      if (segLen < 2) break;
      var payload = off + 4;
      if (marker === 0xE1 && segLen >= 8 && payload + 6 <= len) {
        if (view.getUint8(payload) === 0x45 && view.getUint8(payload + 1) === 0x78 &&
            view.getUint8(payload + 2) === 0x69 && view.getUint8(payload + 3) === 0x66 &&
            view.getUint8(payload + 4) === 0 && view.getUint8(payload + 5) === 0) {
          var tiff = null;
          try { tiff = parseTiff(view, payload + 6, Math.min(len, off + 2 + segLen)); } catch (e) { tiff = null; }
          if (tiff) return tiff;
        }
      }
      off += 2 + segLen;
    }
    return null;
  }

  /* ── 샘플 JPEG용 EXIF 기록기 (작은 TIFF 리틀엔디언) ── */
  function leBytes4(v) { var b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v >>> 0, true); return b; }
  function leShort4(v) { var b = new Uint8Array(4); new DataView(b.buffer).setUint16(0, v, true); return b; }
  function asciiBytes(str) {
    var out = new Uint8Array(str.length + 1);
    for (var i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0x7F;
    out[str.length] = 0;
    return out;
  }
  function rationals(pairs) {
    var out = new Uint8Array(pairs.length * 8);
    var dv = new DataView(out.buffer);
    pairs.forEach(function (p, i) {
      dv.setUint32(i * 8, p[0] >>> 0, true);
      dv.setUint32(i * 8 + 4, p[1] >>> 0, true);
    });
    return out;
  }
  function dmsRationals(dec) {
    var abs = Math.abs(dec);
    var d = Math.floor(abs);
    var mFull = (abs - d) * 60;
    var m = Math.floor(mFull);
    var s = (mFull - m) * 60;
    return rationals([[d, 1], [m, 1], [Math.round(s * 1000), 1000]]);
  }

  function buildSampleTiff(g) {
    var buf = new ArrayBuffer(512);
    var dv = new DataView(buf);
    var u8 = new Uint8Array(buf);
    u8[0] = 0x49; u8[1] = 0x49;            /* "II" 리틀엔디언 */
    dv.setUint16(2, 42, true);
    dv.setUint32(4, 8, true);              /* IFD0 = 8 */

    var IFD0 = 8, EXIF = 86, GPS = 104;
    var ptr = 206;
    function place(bytes) {
      var at = ptr;
      u8.set(bytes, at);
      ptr += bytes.length;
      if (ptr % 2) ptr++;
      return at;
    }

    var dateStr = g.date || '2026:12:30 14:05:22';
    var make = asciiBytes('PhotoGeo');
    var model = asciiBytes('PG-Sample 100');
    var dt = asciiBytes(dateStr);
    var lat = dmsRationals(Math.abs(g.lat));
    var lon = dmsRationals(Math.abs(g.lon));
    var alt = rationals([[Math.round((g.alt || 0) * 100), 100]]);
    var dir = rationals([[Math.round((g.dir || 0) * 100), 100]]);

    var makeOff = place(make), modelOff = place(model), dtOff = place(dt);
    var latOff = place(lat), lonOff = place(lon), altOff = place(alt), dirOff = place(dir);

    function writeIfd(ifdOff, entries) {
      dv.setUint16(ifdOff, entries.length, true);
      entries.forEach(function (e, i) {
        var o = ifdOff + 2 + i * 12;
        dv.setUint16(o, e.tag, true);
        dv.setUint16(o + 2, e.type, true);
        dv.setUint32(o + 4, e.count, true);
        if (e.inline) {
          for (var k = 0; k < e.inline.length && k < 4; k++) u8[o + 8 + k] = e.inline[k];
        } else {
          dv.setUint32(o + 8, e.offset, true);
        }
      });
      dv.setUint32(ifdOff + 2 + entries.length * 12, 0, true);
    }

    writeIfd(IFD0, [
      { tag: 0x010F, type: 2, count: make.length, offset: makeOff },
      { tag: 0x0110, type: 2, count: model.length, offset: modelOff },
      { tag: 0x0112, type: 3, count: 1, inline: leShort4(1) },
      { tag: 0x0132, type: 2, count: dt.length, offset: dtOff },
      { tag: 0x8769, type: 4, count: 1, inline: leBytes4(EXIF) },
      { tag: 0x8825, type: 4, count: 1, inline: leBytes4(GPS) }
    ]);
    writeIfd(EXIF, [
      { tag: 0x9003, type: 2, count: dt.length, offset: dtOff }
    ]);
    writeIfd(GPS, [
      { tag: 0x0001, type: 2, count: 2, inline: new Uint8Array([g.lat >= 0 ? 0x4E : 0x53, 0, 0, 0]) },
      { tag: 0x0002, type: 5, count: 3, offset: latOff },
      { tag: 0x0003, type: 2, count: 2, inline: new Uint8Array([g.lon >= 0 ? 0x45 : 0x57, 0, 0, 0]) },
      { tag: 0x0004, type: 5, count: 3, offset: lonOff },
      { tag: 0x0005, type: 1, count: 1, inline: new Uint8Array([(g.alt || 0) < 0 ? 1 : 0, 0, 0, 0]) },
      { tag: 0x0006, type: 5, count: 1, offset: altOff },
      { tag: 0x0010, type: 2, count: 2, inline: new Uint8Array([0x54, 0, 0, 0]) },
      { tag: 0x0011, type: 5, count: 1, offset: dirOff }
    ]);
    /* offsets in entries pointed to data blocks placed above — copy them into entry value fields */
    // (writeIfd는 offset을 이미 기록했지만 place로 데이터를 아직 u8에 쓰지 않았으므로 아래에서 복사)
    // data blocks were placed via place(): copy contents now
    u8.set(make, makeOff); u8.set(model, modelOff); u8.set(dt, dtOff);
    u8.set(lat, latOff); u8.set(lon, lonOff); u8.set(alt, altOff); u8.set(dir, dirOff);

    return u8.slice(0, ptr);
  }

  function injectExif(jpegBytes, g) {
    var tiff = buildSampleTiff(g);
    var app1Len = 2 + 6 + tiff.length;
    var out = new Uint8Array(4 + app1Len + (jpegBytes.length - 2));
    var p = 0;
    out[p++] = 0xFF; out[p++] = 0xD8;
    out[p++] = 0xFF; out[p++] = 0xE1;
    out[p++] = (app1Len >> 8) & 0xFF; out[p++] = app1Len & 0xFF;
    out[p++] = 0x45; out[p++] = 0x78; out[p++] = 0x69; out[p++] = 0x66; out[p++] = 0; out[p++] = 0; /* Exif\0\0 */
    out.set(tiff, p); p += tiff.length;
    out.set(jpegBytes.subarray(2), p);
    return out;
  }

  function dataUrlToBytes(dataUrl) {
    var b64 = dataUrl.split(',')[1];
    var bin = atob(b64);
    var arr = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  /* ═════════════════════════ 샘플 사진 그리기 ═════════════════════════ */
  var FONT = '"Noto Sans CJK KR","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function paintSign(ctx, x, y, w, h, bg, fg, text, fs) {
    rr(ctx, x, y, w, h, 9);
    ctx.fillStyle = bg; ctx.fill();
    ctx.fillStyle = fg;
    ctx.font = '800 ' + fs + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 2);
  }
  function paintWindows(ctx, x, y, cols, rows, w, h, gapX, gapY, color) {
    ctx.fillStyle = color;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        rr(ctx, x + c * (w + gapX), y + r * (h + gapY), w, h, 4);
        ctx.fill();
      }
    }
  }
  function paintTree(ctx, x, groundY, size) {
    ctx.fillStyle = '#7c5a3a';
    ctx.fillRect(x - size * 0.06, groundY - size * 1.1, size * 0.12, size * 1.1);
    ctx.fillStyle = '#3f8f52';
    ctx.beginPath(); ctx.arc(x, groundY - size * 1.35, size * 0.52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#57a866';
    ctx.beginPath(); ctx.arc(x - size * 0.18, groundY - size * 1.5, size * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + size * 0.2, groundY - size * 1.28, size * 0.26, 0, Math.PI * 2); ctx.fill();
  }
  function paintCar(ctx, x, y, w, h, body, plateText) {
    ctx.fillStyle = body;
    rr(ctx, x, y + h * 0.35, w, h * 0.5, 14); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + w * 0.2, y + h * 0.42);
    ctx.lineTo(x + w * 0.3, y + h * 0.05);
    ctx.lineTo(x + w * 0.7, y + h * 0.05);
    ctx.lineTo(x + w * 0.8, y + h * 0.42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#bcd7ee';
    rr(ctx, x + w * 0.32, y + h * 0.12, w * 0.34, h * 0.24, 5); ctx.fill();
    ctx.fillStyle = '#1b2430';
    ctx.beginPath(); ctx.arc(x + w * 0.22, y + h * 0.86, h * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * 0.78, y + h * 0.86, h * 0.16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d9dee5';
    ctx.beginPath(); ctx.arc(x + w * 0.22, y + h * 0.86, h * 0.07, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + w * 0.78, y + h * 0.86, h * 0.07, 0, Math.PI * 2); ctx.fill();
    rr(ctx, x + w * 0.36, y + h * 0.58, w * 0.3, h * 0.18, 4);
    ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.fillStyle = '#101820';
    ctx.font = '800 ' + Math.round(h * 0.13) + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(plateText, x + w * 0.51, y + h * 0.675);
  }
  function paintWatermark(ctx, W, H, text) {
    ctx.font = '700 25px ' + FONT;
    var tw = ctx.measureText(text).width;
    rr(ctx, 24, H - 64, tw + 36, 44, 12);
    ctx.fillStyle = 'rgba(15,23,42,.62)'; ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 42, H - 41);
  }

  function drawGpsScene(ctx, W, H) {
    /* 하늘 */
    var sky = ctx.createLinearGradient(0, 0, 0, 520);
    sky.addColorStop(0, '#9ccbf3'); sky.addColorStop(1, '#eef6ff');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 560);
    ctx.fillStyle = '#fff3c2';
    ctx.beginPath(); ctx.arc(1010, 120, 44, 0, Math.PI * 2); ctx.fill();
    /* 수리산 능선 */
    ctx.fillStyle = '#9fb7c9';
    ctx.beginPath(); ctx.moveTo(0, 520); ctx.lineTo(170, 340); ctx.lineTo(330, 470); ctx.lineTo(520, 300);
    ctx.lineTo(700, 460); ctx.lineTo(900, 330); ctx.lineTo(1080, 470); ctx.lineTo(1200, 400); ctx.lineTo(1200, 560);
    ctx.lineTo(0, 560); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#89a4b9';
    ctx.beginPath(); ctx.moveTo(0, 560); ctx.lineTo(260, 420); ctx.lineTo(470, 540); ctx.lineTo(760, 400);
    ctx.lineTo(1010, 540); ctx.lineTo(1200, 460); ctx.lineTo(1200, 560); ctx.closePath(); ctx.fill();
    /* 원경 빌딩 */
    ctx.fillStyle = '#c6d5e2';
    [[120, 400, 90, 160], [230, 430, 70, 130], [640, 420, 80, 140], [1050, 380, 100, 180]].forEach(function (b) {
      ctx.fillRect(b[0], b[1], b[2], b[3]);
    });
    /* 상가 건물 4채 */
    ctx.fillStyle = '#f3e5cf'; ctx.fillRect(36, 232, 270, 340);
    ctx.fillStyle = '#dfe9f3'; ctx.fillRect(314, 282, 270, 290);
    ctx.fillStyle = '#f6d9c4'; ctx.fillRect(592, 252, 280, 320);
    ctx.fillStyle = '#d7e7d3'; ctx.fillRect(880, 300, 290, 272);
    paintSign(ctx, 58, 262, 226, 62, '#1f6f4a', '#ffffff', '군포2동 주민센터', 29);
    paintWindows(ctx, 58, 352, 5, 2, 36, 42, 8, 14, '#a9c6dc');
    ctx.fillStyle = '#8b6b4a'; ctx.fillRect(96, 480, 120, 92);
    paintSign(ctx, 336, 306, 226, 58, '#ffffff', '#c81e1e', '군포약국', 34);
    ctx.fillStyle = '#22a06b'; ctx.fillRect(356, 316, 26, 9); ctx.fillRect(365, 307, 8, 27);
    paintWindows(ctx, 336, 384, 4, 2, 44, 40, 10, 12, '#b6cfe3');
    paintSign(ctx, 614, 278, 236, 60, '#f59e0b', '#3b2b10', '행복마트', 34);
    ctx.fillStyle = '#e2562b';
    for (var i = 0; i < 8; i++) ctx.fillRect(616 + i * 30, 396, 22, 30);
    paintWindows(ctx, 614, 448, 3, 1, 60, 66, 16, 0, '#b9cfe0');
    paintSign(ctx, 902, 326, 210, 56, '#0f766e', '#ffffff', '커피 24', 30);
    paintWindows(ctx, 902, 400, 5, 2, 34, 40, 10, 12, '#b6cfe3');
    /* 인도·도로 */
    ctx.fillStyle = '#d8d1c2'; ctx.fillRect(0, 560, W, 340);
    ctx.fillStyle = '#757f8c';
    ctx.beginPath(); ctx.moveTo(226, 560); ctx.lineTo(974, 560); ctx.lineTo(1200, 900); ctx.lineTo(0, 900); ctx.closePath(); ctx.fill();
    /* 노란 이중 중앙선 */
    ctx.strokeStyle = '#f6c21c'; ctx.lineWidth = 11; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(596, 560); ctx.lineTo(438, 900); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(606, 560); ctx.lineTo(766, 900); ctx.stroke();
    /* 횡단보도 */
    ctx.fillStyle = '#f3f5f7';
    for (var b = 0; b < 7; b++) {
      var t0 = b / 7, t1 = t0 + 0.075;
      var xa = 262 + t0 * 380, xb = 262 + t1 * 380, xc = 120 + t1 * 620, xd = 120 + t0 * 620;
      var y0 = 580, y1 = 640;
      ctx.beginPath(); ctx.moveTo(xa + 30, y0); ctx.lineTo(xb + 30, y0); ctx.lineTo(xc, y1); ctx.lineTo(xd, y1); ctx.closePath(); ctx.fill();
    }
    /* 버스 */
    ctx.fillStyle = '#2f8f5b'; rr(ctx, 128, 676, 250, 122, 16); ctx.fill();
    ctx.fillStyle = '#cde6f5';
    for (var w = 0; w < 4; w++) { rr(ctx, 146 + w * 54, 692, 42, 40, 6); ctx.fill(); }
    ctx.fillStyle = '#1b2430';
    ctx.beginPath(); ctx.arc(180, 800, 20, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(328, 800, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff7cc'; rr(ctx, 248, 742, 112, 32, 6); ctx.fill();
    ctx.fillStyle = '#1d3b2a'; ctx.font = '800 20px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('군포역', 304, 760);
    /* 승용차 + 번호판 */
    paintCar(ctx, 826, 706, 236, 150, '#f5f7fa', '12가 3456');
    /* 가로수 */
    [44, 128, 212, 1010, 1100, 1180].forEach(function (tx, k) { paintTree(ctx, tx, 590 + (k % 2) * 14, 86); });
    /* 가로등 */
    ctx.strokeStyle = '#5d6b7a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(1020, 700); ctx.lineTo(1020, 430); ctx.lineTo(962, 430); ctx.stroke();
    ctx.fillStyle = '#ffd75e'; rr(ctx, 930, 424, 40, 14, 6); ctx.fill();
    /* 워터마크 */
    paintWatermark(ctx, W, H, '포토지오 샘플 ① · GPS 포함 · 군포2동');
  }

  function drawNoExifScene(ctx, W, H) {
    var sky = ctx.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#ffd7ad'); sky.addColorStop(1, '#fdf3e3');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 580);
    ctx.fillStyle = '#fff0c9';
    ctx.beginPath(); ctx.arc(210, 150, 50, 0, Math.PI * 2); ctx.fill();
    /* 왼쪽 상가 */
    ctx.fillStyle = '#eadfce'; ctx.fillRect(20, 170, 380, 420);
    paintSign(ctx, 44, 200, 332, 66, '#d62828', '#ffffff', '김밥 분식', 38);
    paintSign(ctx, 44, 282, 158, 54, '#ffffff', '#1d4ed8', '세탁', 30);
    paintSign(ctx, 216, 282, 162, 54, '#1f2937', '#fde68a', '미용실', 30);
    ctx.fillStyle = '#9fb3c8'; ctx.fillRect(44, 356, 332, 190);
    ctx.fillStyle = '#6d8299';
    for (var i = 0; i < 4; i++) ctx.fillRect(44 + i * 86, 356, 4, 190);
    /* 오른쪽 상가 */
    ctx.fillStyle = '#dfe8dd'; ctx.fillRect(800, 190, 380, 400);
    paintSign(ctx, 826, 218, 330, 64, '#0f766e', '#ffffff', '편의점 24', 36);
    paintSign(ctx, 826, 296, 158, 52, '#f59e0b', '#3b2b10', 'CAFE', 30);
    paintSign(ctx, 998, 296, 158, 52, '#ffffff', '#be123c', '약국', 30);
    ctx.fillStyle = '#a8c3d8'; ctx.fillRect(826, 366, 330, 196);
    ctx.fillStyle = '#7896ad';
    for (var j = 0; j < 4; j++) ctx.fillRect(826 + j * 84, 366, 4, 196);
    /* 에어컨 실외기 */
    ctx.fillStyle = '#e5e9ee'; rr(ctx, 760, 300, 58, 46, 6); ctx.fill();
    ctx.fillStyle = '#aab4bf'; ctx.beginPath(); ctx.arc(789, 323, 17, 0, Math.PI * 2); ctx.fill();
    /* 도로 */
    ctx.fillStyle = '#cfc8b8'; ctx.fillRect(0, 580, 400, 320);
    ctx.fillRect(800, 580, 400, 320);
    ctx.fillStyle = '#6e7783';
    ctx.beginPath(); ctx.moveTo(300, 580); ctx.lineTo(900, 580); ctx.lineTo(1200, 900); ctx.lineTo(0, 900); ctx.closePath(); ctx.fill();
    /* 노란 중앙선 */
    ctx.strokeStyle = '#f6c21c'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(600, 580); ctx.lineTo(600, 700); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(600, 730); ctx.lineTo(600, 900); ctx.stroke();
    /* 전신주 + 전선 */
    ctx.strokeStyle = '#6f7b88'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(700, 640); ctx.lineTo(700, 150); ctx.lineTo(620, 128); ctx.stroke();
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(620, 128); ctx.quadraticCurveTo(400, 190, 170, 150); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(620, 128); ctx.quadraticCurveTo(880, 180, 1120, 128); ctx.stroke();
    /* 승용차 */
    paintCar(ctx, 300, 700, 250, 160, '#e2e8f0', '34나 5678');
    /* 오토바이 */
    ctx.fillStyle = '#1f2937';
    ctx.beginPath(); ctx.arc(850, 852, 26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(948, 852, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ef4444'; rr(ctx, 862, 786, 70, 40, 10); ctx.fill();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(932, 792); ctx.lineTo(952, 740); ctx.stroke();
    /* 가로수 */
    paintTree(ctx, 92, 600, 90);
    paintTree(ctx, 1120, 600, 92);
    paintWatermark(ctx, W, H, '포토지오 샘플 ② · EXIF 없음');
  }

  function makeSampleFile(kind) {
    var canvas = document.createElement('canvas');
    canvas.width = 1200; canvas.height = 900;
    var ctx = canvas.getContext('2d');
    if (kind === 'gps') drawGpsScene(ctx, 1200, 900);
    else drawNoExifScene(ctx, 1200, 900);
    if (kind === 'gps') {
      var bytes = dataUrlToBytes(canvas.toDataURL('image/jpeg', 0.9));
      var withExif = injectExif(bytes, {
        lat: 37.35, lon: 126.948, alt: 42, dir: 135, date: '2026:12:30 14:05:22'
      });
      return new File([withExif], 'sample-gunpo-gps.jpg', { type: 'image/jpeg' });
    }
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (!blob) { reject(new Error('샘플 이미지를 만들지 못했습니다.')); return; }
        resolve(new File([blob], 'sample-no-exif.jpg', { type: 'image/jpeg' }));
      }, 'image/jpeg', 0.9);
    });
  }

  /* ═════════════════════════ 파일 불러오기 · EXIF 표시 ═════════════════════════ */
  function fmtBytes(n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + ' KB';
    return (n / 1024 / 1024).toFixed(1) + ' MB';
  }
  function fmtDate(s) {
    if (!s) return null;
    return String(s).replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3');
  }
  function compass(deg) {
    var dirs = [['북', 'N'], ['북동', 'NE'], ['동', 'E'], ['남동', 'SE'], ['남', 'S'], ['남서', 'SW'], ['서', 'W'], ['북서', 'NW']];
    var i = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
    return dirs[i][0] + ' (' + dirs[i][1] + ')';
  }

  function resetAiOutput() {
    if (aiResult) { aiResult.hidden = true; aiResult.innerHTML = ''; aiResult.removeAttribute('data-ai-done'); }
    if (aiStatus) { aiStatus.hidden = true; aiStatus.textContent = ''; aiStatus.className = 'ai-status'; }
    state.aiResult = null;
  }

  function loadFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test(file.name || '')) {
      toast('이미지 파일을 골라 주세요.');
      return;
    }
    state.file = file;
    state.dims = null;
    resetAiOutput();
    if (state.fileUrl) { try { URL.revokeObjectURL(state.fileUrl); } catch (e) {} }
    state.fileUrl = URL.createObjectURL(file);
    var img = $('#previewImg');
    img.src = state.fileUrl;
    $('#previewWrap').hidden = false;

    img.onload = function () {
      state.dims = { w: img.naturalWidth, h: img.naturalHeight };
      renderFileMeta();
      renderExif(state.exif);
    };
    img.onerror = function () {
      state.dims = null;
      renderFileMeta();
    };

    file.arrayBuffer().then(function (buf) {
      var exif = null;
      try { exif = parseExifFromBuffer(buf); } catch (e) { exif = null; }
      state.exif = exif;
      renderExif(exif);
      if (exif && exif.gps) {
        applyLocation({
          lat: exif.gps.lat, lon: exif.gps.lon,
          radiusKm: 0, source: 'exif'
        });
        var acc = exif.gps.accuracy;
        radiusText.textContent = acc && acc > 0 ? ('GPS 정확도 ±' + (acc < 1 ? Math.round(acc * 100) / 100 : Math.round(acc)) + ' m') : 'GPS 좌표';
      } else {
        clearLocation();
      }
    }).catch(function () {
      state.exif = null;
      renderExif(null);
    });
  }

  function renderFileMeta() {
    var f = state.file;
    var meta = $('#fileMeta');
    if (!f) { meta.textContent = ''; return; }
    var parts = [f.name || '사진', fmtBytes(f.size)];
    if (state.dims) parts.push(state.dims.w + '×' + state.dims.h + ' px');
    meta.textContent = parts.join(' · ');
  }

  function addKv(dl, label, value, wide) {
    var row = el('div', 'kv-row' + (wide ? ' wide' : ''));
    row.appendChild(el('dt', null, label));
    row.appendChild(el('dd', null, value));
    dl.appendChild(row);
  }

  function renderExif(exif) {
    exifGrid.innerHTML = '';
    if (!exif) {
      exifEmpty.hidden = false;
      exifEmpty.textContent = '이 사진에는 EXIF 메타데이터가 없습니다(메신저·SNS 전송 시 제거되거나 캡처 이미지). 아래 [🤖 AI로 위치 추정]이나 [🔍 단서 분석] 탭으로 추정해 보세요.';
      exifGrid.hidden = true;
      exifNote.hidden = false;
      exifNote.className = 'note';
      exifNote.textContent = 'EXIF 없음 — GPS 좌표도 없습니다.';
      exifBadge.textContent = 'EXIF 없음'; exifBadge.className = 'badge warn';
      updateAiNeed();
      return;
    }
    exifEmpty.hidden = true;
    exifNote.hidden = true;
    var rows = [];
    var g = exif.gps;
    if (g) {
      rows.push(['위도', Math.abs(g.lat).toFixed(5) + '° ' + (g.lat >= 0 ? 'N' : 'S'), false]);
      rows.push(['경도', Math.abs(g.lon).toFixed(5) + '° ' + (g.lon >= 0 ? 'E' : 'W'), false]);
      if (g.altitude != null) rows.push(['고도', (Math.round(g.altitude * 10) / 10) + ' m (해발)', false]);
      if (g.direction != null) rows.push(['방위각 (촬영 방향)', (Math.round(g.direction * 10) / 10) + '° ' + compass(g.direction), false]);
      if (g.accuracy != null) rows.push(['위치 정확도', '±' + (Math.round(g.accuracy * 100) / 100) + ' m', false]);
      exifBadge.textContent = 'GPS 발견'; exifBadge.className = 'badge ok';
    } else {
      exifBadge.textContent = 'GPS 없음'; exifBadge.className = 'badge warn';
    }
    var dt = fmtDate(exif.dateTimeOriginal || exif.dateTime);
    if (dt) rows.push(['촬영 일시', dt, false]);
    var cam = [exif.make, exif.model].filter(Boolean).join(' ');
    if (cam) rows.push(['카메라', cam, false]);
    if (state.dims) rows.push(['해상도', state.dims.w + ' × ' + state.dims.h + ' px', false]);

    rows.forEach(function (r) { addKv(exifGrid, r[0], r[1], r[2]); });
    exifGrid.hidden = rows.length === 0;
    if (!g) {
      exifNote.hidden = false;
      exifNote.className = 'note';
      exifNote.textContent = 'EXIF는 있지만 GPS 정보가 없습니다(위치 기록 꺼짐 또는 전송 과정에서 제거). [🤖 AI로 위치 추정]이나 [🔍 단서 분석] 탭을 이용해 보세요.';
    }
    updateAiNeed();
  }

  function updateAiNeed() {
    var elNeed = $('#aiNeed');
    if (!elNeed) return;
    var hasKey = !!(lsGet(LS_KEYS.key) || '').trim();
    elNeed.hidden = hasKey && state.file;
  }

  /* ═════════════════════════ 역지오코딩 (Nominatim) ═════════════════════════ */
  var geoChain = Promise.resolve();
  var lastGeoCall = 0;

  function readGeoCache() {
    try { return JSON.parse(lsGet(LS_KEYS.geo) || '{}') || {}; } catch (e) { return {}; }
  }
  function writeGeoCache(cache) {
    var keys = Object.keys(cache);
    if (keys.length > 80) { delete cache[keys[0]]; }
    lsSet(LS_KEYS.geo, JSON.stringify(cache));
  }

  function reverseGeocode(lat, lon, source) {
    var cacheKey = lat.toFixed(5) + ',' + lon.toFixed(5);
    state.geoToken += 1;
    var token = state.geoToken;
    state.geoKey = cacheKey;
    var cache = readGeoCache();
    if (cache[cacheKey]) {
      renderAddress(cache[cacheKey], lat, lon, token);
      return;
    }
    addrStatus.hidden = false;
    addrStatus.textContent = '주소를 찾는 중…';
    var task = geoChain.then(function () {
      var wait = Math.max(0, 1150 - (Date.now() - lastGeoCall));
      if (wait) return new Promise(function (r) { setTimeout(r, wait); });
    }).then(function () {
      lastGeoCall = Date.now();
      var url = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + lat.toFixed(6) +
        '&lon=' + lon.toFixed(6) + '&accept-language=ko&zoom=18&addressdetails=1';
      return fetch(url, { headers: { 'Accept': 'application/json' } });
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.json();
    });
    geoChain = task.catch(function () {});
    task.then(function (data) {
      var c = readGeoCache();
      c[cacheKey] = data;
      writeGeoCache(c);
      renderAddress(data, lat, lon, token);
    }).catch(function () {
      if (token !== state.geoToken) return;
      addrStatus.hidden = false;
      addrStatus.textContent = '주소를 불러오지 못했습니다(네트워크 또는 요청 한도). 좌표는 위 지도에서 확인할 수 있습니다.';
    });
  }

  function pickDong(a) {
    var cands = [a.suburb, a.quarter, a.neighbourhood, a.city_district, a.town, a.village, a.hamlet, a.borough, a.city_block];
    for (var i = 0; i < cands.length; i++) {
      if (cands[i] && /(동|읍|면|가)$/.test(cands[i])) return cands[i];
    }
    for (var j = 0; j < cands.length; j++) if (cands[j]) return cands[j];
    return '';
  }

  function setAddr(node, val) {
    node.textContent = val || '—';
    if (val) node.classList.remove('empty-val'); else node.classList.add('empty-val');
  }

  function renderAddress(data, lat, lon, token) {
    if (token !== state.geoToken) return;
    var a = (data && data.address) || {};
    var city = a.city || a.municipality || '';
    var special = /(특별시|광역시|특별자치시|특별자치도)$/.test(city) && !a.province && !a.state;
    var sido = a.state || a.province || a.region || a.state_district || (special ? city : '');
    var sigungu = '';
    if (sido && sido === city) sigungu = a.borough || a.district || a.county || '';
    else sigungu = city || a.county || a.district || a.borough || '';
    var dong = pickDong(a);
    var roadName = a.road || a.pedestrian || a.footway || '';
    var roadAddr = [roadName, a.house_number].filter(Boolean).join(' ');
    var country = (a.country || '') + (a.country_code ? ' (' + String(a.country_code).toUpperCase() + ')' : '');

    addrGrid.hidden = false;
    setAddr(addrCountry, country);
    setAddr(addrSido, sido);
    setAddr(addrSigungu, sigungu);
    setAddr(addrDong, dong);
    setAddr(addrRoad, roadAddr);
    addrFull.hidden = false;
    addrFull.textContent = 'OSM 표기: ' + (data.display_name || '—');
    addrStatus.hidden = false;
    addrStatus.textContent = '주소를 찾았습니다 · OpenStreetMap Nominatim';

    var searchText = [sido, sigungu, roadAddr || dong].filter(Boolean).join(' ').trim();
    if (!searchText) searchText = data.display_name || '';
    updateOpenLinks(lat, lon, searchText);
    updateMapPopup(lat, lon, data.display_name || searchText);
  }

  /* ═════════════════════════ 지도 (Leaflet + 오프라인 폴백) ═════════════════════════ */
  var map = null, marker = null, circle = null;
  var leafletTried = false, leafletOk = false;

  function ensureMap() {
    if (leafletTried) return leafletOk;
    leafletTried = true;
    if (!window.L || window.__leafletFailed) { leafletOk = false; return false; }
    try {
      map = window.L.map(mapEl, {
        zoomControl: true, attributionControl: true, scrollWheelZoom: false, worldCopyJump: true
      });
      window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> 기여자'
      }).addTo(map);
      map.setView([36.4, 127.8], 6);
      leafletOk = true;
    } catch (e) {
      leafletOk = false;
    }
    return leafletOk;
  }

  function zoomForRadius(r) {
    if (r <= 0.02) return 16;
    if (r <= 0.1) return 15;
    if (r <= 0.5) return 14;
    if (r <= 2) return 12;
    if (r <= 10) return 10;
    if (r <= 40) return 8;
    if (r <= 150) return 6;
    if (r <= 600) return 5;
    if (r <= 2000) return 4;
    return 3;
  }

  function updateMap(lat, lon, radiusKm, source) {
    if (navigator.onLine === false || !ensureMap()) {
      if (mapEl) mapEl.hidden = true;
      mapFallback.hidden = false;
      fallbackLabel.textContent = lat.toFixed(3) + ', ' + lon.toFixed(3) + ' · ' + (source === 'ai' ? 'AI 추정' : 'GPS');
      var r = radiusKm > 0 ? Math.min(78, Math.max(14, 12 + Math.log10(radiusKm * 1000 + 1) * 24)) : 13;
      fallbackRing.setAttribute('r', String(Math.round(r)));
      return;
    }
    mapEl.hidden = false;
    mapFallback.hidden = true;
    var center = [lat, lon];
    map.setView(center, zoomForRadius(radiusKm), { animate: false });
    if (!marker) {
      marker = window.L.marker(center, { riseOnHover: true }).addTo(map);
    } else {
      marker.setLatLng(center);
    }
    marker.bindPopup('<b>' + (source === 'ai' ? 'AI 추정 위치' : 'EXIF GPS 위치') + '</b><br>' + lat.toFixed(5) + ', ' + lon.toFixed(5));
    if (circle) { map.removeLayer(circle); circle = null; }
    if (radiusKm > 0) {
      circle = window.L.circle(center, {
        radius: Math.min(radiusKm * 1000, 20000000),
        color: source === 'ai' ? '#6d28d9' : '#2563eb',
        weight: 1.5,
        fillColor: source === 'ai' ? '#6d28d9' : '#2563eb',
        fillOpacity: 0.10,
        dashArray: source === 'ai' ? '5 5' : null
      }).addTo(map);
    }
    requestAnimationFrame(function () { try { map.invalidateSize(); } catch (e) {} });
  }

  function updateMapPopup(lat, lon, text) {
    if (marker && text) {
      var src = state.location && state.location.source === 'ai' ? 'AI 추정 위치' : 'EXIF GPS 위치';
      marker.bindPopup('<b>' + src + '</b><br>' + lat.toFixed(5) + ', ' + lon.toFixed(5) + '<br>' + String(text).slice(0, 120));
    }
  }

  function setLink(a, href) {
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.classList.remove('disabled');
    a.setAttribute('aria-disabled', 'false');
  }
  function updateOpenLinks(lat, lon, searchText) {
    var q = encodeURIComponent(searchText || (lat.toFixed(5) + ',' + lon.toFixed(5)));
    setLink(linkGoogle, 'https://www.google.com/maps/search/?api=1&query=' + lat.toFixed(6) + ',' + lon.toFixed(6));
    setLink(linkNaver, 'https://map.naver.com/p/search/' + q);
    setLink(linkKakao, 'https://map.kakao.com/link/map/' + encodeURIComponent(searchText || '포토지오 위치') + ',' + lat.toFixed(6) + ',' + lon.toFixed(6));
  }

  function clearLocation() {
    state.location = null;
    state.geoToken += 1;
    coordsText.textContent = '위치 없음';
    radiusText.textContent = '';
    mapBadge.textContent = '위치 대기'; mapBadge.className = 'badge'; mapBadge.removeAttribute('data-source');
    addrGrid.hidden = true; addrFull.hidden = true;
    addrStatus.hidden = false;
    addrStatus.textContent = '위치가 확인되면 좌표를 주소로 바꿔 국가·시/도·시/군/구·읍/면/동·도로명까지 보여 줍니다.';
    [linkGoogle, linkNaver, linkKakao].forEach(function (a) {
      a.removeAttribute('href');
      a.removeAttribute('target');
      a.classList.add('disabled');
      a.setAttribute('aria-disabled', 'true');
    });
    if (map && marker) { map.removeLayer(marker); marker = null; }
    if (map && circle) { map.removeLayer(circle); circle = null; }
    if (map) map.setView([36.4, 127.8], 6, { animate: false });
    if (mapEl) mapEl.hidden = false;
    if (mapFallback) mapFallback.hidden = true;
  }

  function applyLocation(loc) {
    state.location = loc;
    var lat = loc.lat, lon = loc.lon, r = Math.max(0, Number(loc.radiusKm) || 0);
    coordsText.textContent = lat.toFixed(5) + ', ' + lon.toFixed(5);
    if (loc.source === 'ai') {
      radiusText.textContent = '추정 반경 ±' + (r < 1 ? Math.round(r * 1000) + ' m' : r + ' km') + ' (AI)';
      mapBadge.textContent = 'AI 추정'; mapBadge.className = 'badge ai';
    } else {
      radiusText.textContent = 'GPS 좌표';
      mapBadge.textContent = 'EXIF GPS'; mapBadge.className = 'badge ok';
    }
    mapBadge.setAttribute('data-source', loc.source || 'exif');
    updateMap(lat, lon, r, loc.source);
    updateOpenLinks(lat, lon, null);
    reverseGeocode(lat, lon, loc.source);
  }

  /* ═════════════════════════ AI 비전 추정 (Gemini, 선택) ═════════════════════════ */
  var AI_MODEL = 'gemini-2.5-flash';
  var AI_PROMPT = [
    '당신은 사진 한 장만으로 촬영 위치를 추정하는 비주얼 지오로컬라이제이션(GEOINT) 전문가입니다.',
    '사진에서 눈으로 확인할 수 있는 단서만 근거로 촬영지를 추정하세요:',
    '- 간판·표지판의 문자와 언어(한글, 일본어, 중국어 간체/번체, 태국어, 베트남어, 키릴, 아랍 등)',
    '- 도로 중앙선 색, 차선, 표지판 색과 모양, 차량 번호판 색·형식',
    '- 건축 양식, 전봇대·가로등·소화전, 가게 간판이 늘어선 방식',
    '- 차량 종류, 식생·지형, 해와 그림자의 방향(반구·시간대)',
    '추정이 어려우면 억지로 좌표를 만들지 말고, 가장 가능성 높은 국가·지역 수준으로 답하되 confidence_pct를 낮게, radius_km를 넓게 주세요.',
    '반드시 아래 키만 가진 JSON 객체 하나만 출력하세요(설명 문장·코드 블록 금지):',
    '{"country":"국가명(한국어)","region":"시·도/주 등 상위 지역","city_district":"시·군·구/도시","estimated_lat":위도(숫자),"estimated_lon":경도(숫자),"confidence_pct":0~100 정수,"radius_km":추정 반경 km(숫자),"visual_clues":["근거 단서 문자열", "..."],"reasoning":"판단 과정을 한국어로 2~4문장"}'
  ].join('\n');

  var AI_SCHEMA = {
    type: 'OBJECT',
    properties: {
      country: { type: 'STRING' },
      region: { type: 'STRING' },
      city_district: { type: 'STRING' },
      estimated_lat: { type: 'NUMBER' },
      estimated_lon: { type: 'NUMBER' },
      confidence_pct: { type: 'INTEGER' },
      radius_km: { type: 'NUMBER' },
      visual_clues: { type: 'ARRAY', items: { type: 'STRING' } },
      reasoning: { type: 'STRING' }
    },
    required: ['country', 'region', 'city_district', 'estimated_lat', 'estimated_lon', 'confidence_pct', 'radius_km', 'visual_clues', 'reasoning']
  };

  function refreshKeyUI() {
    var k = (lsGet(LS_KEYS.key) || '').trim();
    if (k) {
      keyStatus.textContent = '키 저장됨 — 이 브라우저에만 보관 중 (서버로 보내지 않음)';
      keyStatus.classList.remove('off');
      geminiKeyInput.value = '';
      geminiKeyInput.placeholder = '저장됨 — 바꾸려면 새 키를 붙여넣으세요';
    } else {
      keyStatus.textContent = '저장된 키 없음';
      keyStatus.classList.add('off');
      geminiKeyInput.placeholder = 'AIza…';
    }
    updateAiNeed();
  }

  function fileToInline(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var maxSide = 1280;
          var w = img.naturalWidth || 1280, h = img.naturalHeight || 960;
          var scale = Math.min(1, maxSide / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
          var c = document.createElement('canvas'); c.width = cw; c.height = ch;
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          var du = c.toDataURL('image/jpeg', 0.85);
          URL.revokeObjectURL(url);
          resolve({ mime: 'image/jpeg', b64: du.split(',')[1] });
        } catch (e) {
          URL.revokeObjectURL(url);
          reject(new Error('사진을 변환하지 못했습니다.'));
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('사진을 읽지 못했습니다. 다른 이미지 파일로 시도해 주세요.'));
      };
      img.src = url;
    });
  }

  function extractJson(text) {
    if (!text) return null;
    var t = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    try { return JSON.parse(t); } catch (e) {}
    var s = t.indexOf('{'), e = t.lastIndexOf('}');
    if (s >= 0 && e > s) {
      try { return JSON.parse(t.slice(s, e + 1)); } catch (e2) {}
    }
    return null;
  }

  function setAiBusy(busy) {
    state.aiBusy = busy;
    btnAi.disabled = busy;
    if (busy) {
      btnAi.setAttribute('aria-busy', 'true');
      aiStatus.hidden = false;
      aiStatus.className = 'ai-status busy';
      aiStatus.textContent = '🤖 Gemini가 사진 속 단서를 읽는 중… (보통 3~8초)';
    } else {
      btnAi.removeAttribute('aria-busy');
    }
  }

  function renderAiResult(j) {
    aiResult.innerHTML = '';
    aiResult.hidden = false;
    aiResult.setAttribute('data-ai-done', '1');
    var country = String(j.country || '').trim() || '국가 미상';
    var region = [j.region, j.city_district].filter(function (x) { return x && String(x).trim(); }).join(' · ');
    var conf = Math.max(0, Math.min(100, Math.round(Number(j.confidence_pct) || 0)));
    var radiusKm = Number(j.radius_km) || 0;
    var lat = Number(j.estimated_lat), lon = Number(j.estimated_lon);
    var hasCoord = isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);

    aiResult.appendChild(el('div', 'ai-kicker', '🤖 GEMINI 2.5 FLASH · 시각 추정'));
    aiResult.appendChild(el('p', 'ai-country', country));
    if (region) aiResult.appendChild(el('p', 'ai-region', region));

    var bar = el('div', 'conf-bar');
    var fill = document.createElement('i');
    fill.style.width = conf + '%';
    fill.setAttribute('data-conf', String(conf));
    bar.appendChild(fill);
    aiResult.appendChild(bar);

    var metrics = el('div', 'ai-metrics');
    function metric(k, v) {
      var m = el('div', 'ai-metric');
      m.appendChild(el('span', null, k));
      m.appendChild(el('b', null, v));
      metrics.appendChild(m);
    }
    metric('신뢰도', conf + '%');
    metric('추정 반경', radiusKm > 0 ? '±' + (radiusKm < 1 ? Math.round(radiusKm * 1000) + ' m' : radiusKm + ' km') : '—');
    metric('추정 좌표', hasCoord ? lat.toFixed(4) + ', ' + lon.toFixed(4) : '없음');
    aiResult.appendChild(metrics);

    var clues = Array.isArray(j.visual_clues) ? j.visual_clues.filter(Boolean) : [];
    if (clues.length) {
      var wrap = el('div', 'ai-clue-wrap');
      wrap.appendChild(el('span', 'ai-kicker', '주요 단서'));
      var box = el('div', 'ai-clues');
      clues.slice(0, 10).forEach(function (c) { box.appendChild(el('span', 'ai-clue', String(c))); });
      wrap.appendChild(box);
      aiResult.appendChild(wrap);
    }
    if (j.reasoning) aiResult.appendChild(el('p', 'ai-reason', String(j.reasoning)));
    aiResult.appendChild(el('p', 'mini ai-disclaim', '※ AI 시각 추정은 참고용이며 100% 정확하지 않습니다. 신뢰도가 낮거나 반경이 넓다면 [🔍 단서 분석] 탭으로 교차 확인하세요.'));
  }

  function runAI() {
    if (!state.file) { toast('먼저 사진을 올려 주세요.'); return; }
    if (state.aiBusy) return;
    var key = (lsGet(LS_KEYS.key) || '').trim();
    if (!key) {
      keyBox.open = true;
      toast('Gemini API 키를 먼저 저장해 주세요.');
      setTimeout(function () { try { geminiKeyInput.focus(); } catch (e) {} }, 50);
      return;
    }
    resetAiOutput();
    setAiBusy(true);
    fileToInline(state.file).then(function (inline) {
      var body = {
        contents: [{ role: 'user', parts: [
          { text: AI_PROMPT },
          { inline_data: { mime_type: inline.mime, data: inline.b64 } }
        ] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: AI_SCHEMA
        }
      };
      return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + AI_MODEL + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body)
      });
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var msg = (data && data.error && data.error.message) || ('HTTP ' + res.status);
          var err;
          if (res.status === 400 || res.status === 401 || res.status === 403) err = new Error('API 키가 올바르지 않거나 권한이 없습니다. [⚙️ Gemini API 키 설정]에서 확인해 주세요.');
          else if (res.status === 429) err = new Error('요청 한도를 넘었습니다. 잠시 후 다시 시도해 주세요.');
          else err = new Error('AI 호출 실패 (' + res.status + '): ' + String(msg).slice(0, 140));
          throw err;
        }
        var text = '';
        try {
          text = data.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('');
        } catch (e) { text = ''; }
        return text;
      });
    }).then(function (text) {
      var json = extractJson(text);
      if (!json) throw new Error('AI 응답에서 JSON을 읽지 못했습니다. 다시 시도해 주세요.');
      state.aiResult = json;
      setAiBusy(false);
      aiStatus.hidden = true;
      renderAiResult(json);
      var lat = Number(json.estimated_lat), lon = Number(json.estimated_lon);
      if (isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0)) {
        var r = Math.max(0.01, Number(json.radius_km) || 1);
        applyLocation({ lat: lat, lon: lon, radiusKm: r, source: 'ai' });
        toast('AI 추정 위치를 지도에 표시했습니다.');
      } else {
        toast('AI가 좌표를 제시하지 않았습니다.');
      }
    }).catch(function (err) {
      setAiBusy(false);
      aiStatus.hidden = false;
      aiStatus.className = 'ai-status err';
      aiStatus.textContent = '⚠️ ' + (err && err.message ? err.message : 'AI 호출 중 문제가 생겼습니다.');
    });
  }

  function copyPrompt() {
    var text = AI_PROMPT;
    var fallback = $('#promptFallback');
    function manual() {
      $('#promptBox').open = true;
      if (fallback) {
        fallback.value = text;
        try { fallback.focus(); fallback.select(); } catch (e) {}
      }
      toast('아래 칸의 프롬프트를 길게 눌러 복사한 뒤 사진과 함께 AI 채팅에 붙여넣으세요.');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        toast('프롬프트를 복사했습니다. 사진과 함께 AI 채팅에 붙여넣으세요.');
      }).catch(manual);
    } else {
      manual();
    }
  }

  /* ═════════════════════════ 탭 2: 시각 단서 점수기 (오프라인) ═════════════════════════ */
  var REGIONS = {
    KR: { name: '대한민국', flag: '🇰🇷' },
    JP: { name: '일본', flag: '🇯🇵' },
    CN: { name: '중국(본토)', flag: '🇨🇳' },
    TW: { name: '대만·홍콩', flag: '🇹🇼' },
    US: { name: '미국·캐나다', flag: '🇺🇸' },
    EU: { name: '유럽(서·중부)', flag: '🇪🇺' },
    UK: { name: '영국', flag: '🇬🇧' },
    TH: { name: '태국', flag: '🇹🇭' },
    VN: { name: '베트남', flag: '🇻🇳' },
    SEA: { name: '동남아(인니·말련·필리핀)', flag: '🇮🇩' },
    AU: { name: '호주·뉴질랜드', flag: '🇦🇺' },
    RU: { name: '러시아·중앙아시아', flag: '🇷🇺' },
    IN: { name: '인도·남아시아', flag: '🇮🇳' },
    ME: { name: '중동(아랍권)', flag: '🇸🇦' },
    LATAM: { name: '중남미', flag: '🌎' }
  };
  var REGION_ORDER = Object.keys(REGIONS);

  var CLUE_GROUPS = [
    {
      id: 'script', icon: '🈁', title: '간판 문자', hint: '간판·표지판·광고에 보이는 문자 (하나 선택)',
      options: [
        { id: 'ko', label: '한글 (가나다·받침 있는 네모 글자)', w: { KR: 5 } },
        { id: 'jp', label: '일본어 (히라가나·가타카나)', w: { JP: 5 } },
        { id: 'cn', label: '간체 중국어 (간략화 한자)', w: { CN: 5 } },
        { id: 'tw', label: '번체 중국어 (전통 한자)', w: { TW: 4, CN: 1 } },
        { id: 'th', label: '태국어 (둥근 곡선 문자)', w: { TH: 5 } },
        { id: 'vn', label: '베트남어 (성조 부호 ăâđêôơư)', w: { VN: 5 } },
        { id: 'ru', label: '키릴 문자 (АБВ)', w: { RU: 5 } },
        { id: 'hi', label: '데바나가리·인도 문자', w: { IN: 5 } },
        { id: 'ar', label: '아랍 문자', w: { ME: 4 } },
        { id: 'es', label: '스페인어·포르투갈어 (ñ·¿¡·ã)', w: { LATAM: 4 } },
        { id: 'my', label: '로마자 말레이·인도네시아어 (Jalan·Taman)', w: { SEA: 4 } },
        { id: 'en', label: '영어·로마자만', w: { US: 2, EU: 2, UK: 2, AU: 3 } }
      ]
    },
    {
      id: 'line', icon: '🛣️', title: '도로 중앙선 색', hint: '차선·중앙선 규격 (하나 선택)',
      options: [
        { id: 'ly', label: '노랑 중앙선 (실선·점선)', w: { KR: 4, US: 2, LATAM: 1 } },
        { id: 'ld', label: '노랑 이중 실선', w: { KR: 4, US: 2 } },
        { id: 'wh', label: '흰색 중앙선', w: { JP: 3, CN: 3, TW: 3, EU: 3, UK: 2, AU: 3, TH: 2, VN: 2, SEA: 2 } },
        { id: 'lw', label: '흰색 점선 (추월 허용)', w: { US: 2, AU: 3, UK: 2, EU: 1 } },
        { id: 'no', label: '중앙선 없음 / 한 방향 골목', w: {} }
      ]
    },
    {
      id: 'plate', icon: '🚗', title: '차량 번호판', hint: '번호판 바탕색·형식 (하나 선택)',
      options: [
        { id: 'krw', label: '흰 바탕·검정 글자 「12가 3456」 긴 판', w: { KR: 5 } },
        { id: 'wy', label: '흰 바탕·검정 글자 (일반 긴 판)', w: { JP: 2, CN: 3, TW: 2, VN: 2, TH: 2, US: 2, EU: 1 } },
        { id: 'yl', label: '노랑 바탕·검정 글자', w: { KR: 2, UK: 3, US: 1, EU: 1 } },
        { id: 'gr', label: '초록 바탕 (신에너지차 8자리)', w: { CN: 4 } },
        { id: 'eu', label: '파란 띠·EU 국기 별 무늬', w: { EU: 5 } },
        { id: 'bl', label: '파란 바탕·흰 글자', w: { EU: 3 } },
        { id: 'no', label: '번호판 가려짐 / 차량 없음', w: {} }
      ]
    },
    {
      id: 'build', icon: '🏙️', title: '건축·거리 시설', hint: '전봇대·가로등·건물·주택 (하나 선택)',
      options: [
        { id: 'cp', label: '콘크리트 전봇대 + 가공 전선', w: { KR: 4, JP: 3, TW: 3, TH: 3, VN: 3, SEA: 3, IN: 3, US: 1 } },
        { id: 'wp', label: '나무 전봇대', w: { US: 4, AU: 2, LATAM: 2, UK: 1 } },
        { id: 'ug', label: '전선 지중화 (전봇대 없음)', w: { EU: 3, AU: 2, JP: 1, KR: 1 } },
        { id: 'hanok', label: '기와지붕·한옥', w: { KR: 4, JP: 1, CN: 1 } },
        { id: 'apt', label: '판상형 고층 아파트 단지', w: { KR: 4, CN: 3, TW: 2 } },
        { id: 'lamps', label: '회색 「ㅅ·ㄱ」자 가로등 + 노란 CCTV', w: { KR: 3 } },
        { id: 'sign', label: '빌딩 층마다 가로 간판이 빽빽', w: { KR: 4, TW: 3, JP: 1 } },
        { id: 'brick', label: '붉은 벽돌 주택 밀집', w: { UK: 3, EU: 2, US: 1 } },
        { id: 'wood', label: '목조 단독주택·베란다', w: { US: 3, AU: 2, JP: 1 } },
        { id: 'hydrant', label: '빨간 소화전', w: { US: 3, JP: 2, KR: 2 } },
        { id: 'alley', label: '좁은 골목·오토바이 물결', w: { VN: 3, TH: 2, SEA: 2, IN: 1, TW: 1 } }
      ]
    },
    {
      id: 'sun', icon: '☀️', title: '해·그림자 방향', hint: '그림자가 향한 쪽·해의 높이 (하나 선택)',
      options: [
        { id: 'north', label: '그림자가 북쪽 → 북반구', w: { KR: 1, JP: 1, CN: 1, TW: 1, US: 1, EU: 1, UK: 1, TH: 1, VN: 1, SEA: 1, RU: 1, IN: 1, ME: 1, LATAM: 1 } },
        { id: 'south', label: '그림자가 남쪽 → 남반구', w: { AU: 4, LATAM: 1 } },
        { id: 'high', label: '해가 머리 위, 그림자 짧음 → 저위도·열대', w: { TH: 2, VN: 2, SEA: 2, IN: 1, ME: 2, LATAM: 1, AU: 1 } },
        { id: 'low', label: '해가 낮고 그림자 김 → 고위도·겨울', w: { UK: 1, EU: 1, RU: 1, US: 1, KR: 1, JP: 1 } },
        { id: 'morning', label: '그림자가 오른쪽(서) → 오전', w: {} },
        { id: 'afternoon', label: '그림자가 왼쪽(동) → 오후', w: {} }
      ]
    },
    {
      id: 'nature', icon: '🌿', title: '지형·식생', hint: '가로수·식물·흙·지형 (하나 선택)',
      options: [
        { id: 'pine', label: '소나무·은행나무 가로수', w: { KR: 3, CN: 2, JP: 1 } },
        { id: 'cherry', label: '벚나무 가로수', w: { KR: 2, JP: 3 } },
        { id: 'bam', label: '대나무 숲', w: { JP: 2, CN: 2, VN: 1, SEA: 1 } },
        { id: 'palm', label: '야자수·열대 식물', w: { TH: 3, VN: 2, SEA: 3, IN: 2, LATAM: 2, AU: 1, ME: 1 } },
        { id: 'desert', label: '사막·황토 지형', w: { ME: 3, AU: 1, US: 1, CN: 1 } },
        { id: 'taiga', label: '침엽수 타이가·자작나무', w: { RU: 4 } },
        { id: 'red', label: '붉은 흙', w: { AU: 3, LATAM: 2, SEA: 1 } },
        { id: 'terrace', label: '계단식 논·논밭', w: { VN: 2, TH: 2, SEA: 2, CN: 1, IN: 1, JP: 1 } },
        { id: 'basalt', label: '검은 현무암 돌담', w: { KR: 3 } }
      ]
    }
  ];

  var TIPS = {
    KR: '흰 번호판 「12가 3456」 형식·노란 중앙선·한글 간판은 한국의 강한 단서입니다. 간판의 상호나 도로명 주소를 그대로 검색하고, 네이버·카카오 로드뷰에서 같은 가로등·간판을 대조하세요.',
    JP: '히라가나·가타카나 간판, 흰 중앙선, 흰 번호판, 촘촘한 전신주가 일본의 단서입니다. 간판 상호를 구글 스트리트뷰에서 검색해 보세요.',
    CN: '간체자 간판, 흰색 중앙선, 초록 신에너지 번호판(8자리)은 중국 본토의 단서입니다. 간판 문자와 도로명 표지판을 검색하세요.',
    TW: '번체자 간판과 빌딩을 가득 채운 가로 간판, 흰 중앙선은 대만·홍콩권의 단서입니다. 간판 상호를 검색하세요.',
    US: '나무 전봇대, 노란 이중 중앙선, 빨간 소화전, 넓은 도로와 목조 주택은 북미의 단서입니다. 도로 표지판의 주 이름·도로 번호를 찾으세요.',
    EU: 'EU 국가 띠(파란 띠+별) 번호판, 흰 중앙선, 지중화 전선은 유럽의 단서입니다. 번호판 국가 띠와 표지판 언어를 확인하세요.',
    UK: '노란 뒷번호판·흰 앞번호판, 붉은 벽돌 주택은 영국의 단서입니다.',
    TH: '둥근 태국 문자 간판, 열대 식생, 흰 중앙선은 태국의 단서입니다.',
    VN: '성조 부호가 있는 베트남어 간판, 오토바이 물결, 열대 식생은 베트남의 단서입니다.',
    SEA: '로마자 말레이·인도네시아어 간판과 열대 식생, 오토바이 물결은 동남아의 단서입니다.',
    AU: '남반구 그림자, 붉은 흙, 나무 전봇대, 흰 중앙선은 호주·뉴질랜드의 단서입니다.',
    RU: '키릴 문자 간판, 침엽수 타이가, 넓은 간선도로는 러시아·중앙아시아의 단서입니다.',
    IN: '데바나가리 문자, 오토바이와 혼잡한 도로는 남아시아의 단서입니다.',
    ME: '아랍 문자, 사막·황토 지형과 강한 햇빛은 중동의 단서입니다.',
    LATAM: '스페인어·포르투갈어 간판, 열대 식생, 붉은 흙은 중남미의 단서입니다.'
  };
  var GENERIC_TIPS = [
    '간판·표지판 글자를 그대로 검색하거나 지도에서 그 상호를 찾아 주변 도로 모양을 대조하세요.',
    '도로 표지판 색(초록·파랑·흰색)과 번호판 국가 띠·문자 형식을 함께 확인하세요.',
    'EXIF가 남아 있다면 [📍 위치 판독] 탭에 사진을 올려 GPS 좌표부터 확인하세요.'
  ];

  function readClues() {
    var raw = lsGet(LS_KEYS.clues);
    if (!raw) return {};
    try {
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return {};
      var clean = {};
      CLUE_GROUPS.forEach(function (g) {
        var v = o[g.id];
        if (v && g.options.some(function (op) { return op.id === v; })) clean[g.id] = v;
      });
      return clean;
    } catch (e) { return {}; }
  }

  function computeScores() {
    var totals = {};
    REGION_ORDER.forEach(function (k) { totals[k] = 0; });
    var chosen = [];
    CLUE_GROUPS.forEach(function (g) {
      var oid = state.clues[g.id];
      if (!oid) return;
      var opt = null;
      g.options.forEach(function (o) { if (o.id === oid) opt = o; });
      if (!opt) return;
      chosen.push({ group: g, option: opt });
      Object.keys(opt.w || {}).forEach(function (rk) { if (totals[rk] != null) totals[rk] += opt.w[rk]; });
    });
    var list = REGION_ORDER.map(function (k) { return { key: k, score: totals[k] }; })
      .filter(function (x) { return x.score > 0; });
    list.sort(function (a, b) {
      return (b.score - a.score) || (REGION_ORDER.indexOf(a.key) - REGION_ORDER.indexOf(b.key));
    });
    return { list: list, chosen: chosen, max: list.length ? list[0].score : 0 };
  }

  function renderClues() {
    var form = $('#clueForm');
    form.innerHTML = '';
    CLUE_GROUPS.forEach(function (g) {
      var card = el('section', 'clue-group');
      card.setAttribute('data-group', g.id);
      var head = el('div', 'clue-group-head');
      head.appendChild(el('h3', null, g.icon + ' ' + g.title));
      head.appendChild(el('span', 'hint', g.hint));
      card.appendChild(head);
      var opts = el('div', 'clue-opts');
      opts.setAttribute('role', 'group');
      opts.setAttribute('aria-label', g.title);
      g.options.forEach(function (o) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'clue-opt';
        b.setAttribute('data-opt', o.id);
        b.setAttribute('aria-pressed', state.clues[g.id] === o.id ? 'true' : 'false');
        b.textContent = o.label;
        b.addEventListener('click', function () {
          if (state.clues[g.id] === o.id) delete state.clues[g.id];
          else state.clues[g.id] = o.id;
          $$('.clue-opt', opts).forEach(function (x) {
            x.setAttribute('aria-pressed', state.clues[g.id] === x.getAttribute('data-opt') ? 'true' : 'false');
          });
          lsSet(LS_KEYS.clues, JSON.stringify(state.clues));
          renderScores();
        });
        opts.appendChild(b);
      });
      card.appendChild(opts);
      form.appendChild(card);
    });
  }

  function renderScores() {
    var res = computeScores();
    var listEl = $('#scoreList');
    var emptyEl = $('#scoreEmpty');
    var tipBox = $('#tipBox');
    var tipList = $('#tipList');
    var countEl = $('#clueCount');
    listEl.innerHTML = '';
    tipList.innerHTML = '';

    if (!res.list.length) {
      emptyEl.hidden = false;
      emptyEl.textContent = res.chosen.length
        ? '고른 단서들이 특정 국가를 가리키지 않습니다(중립 단서). 다른 단서를 추가해 보세요.'
        : '단서를 하나 이상 고르면 여기에 후보 지역과 일치도 막대가 나타납니다.';
      listEl.hidden = true;
      tipBox.hidden = true;
      countEl.textContent = res.chosen.length ? ('선택한 단서 ' + res.chosen.length + '개 · 점수가 매겨진 후보 없음') : '';
      return;
    }
    emptyEl.hidden = true;
    listEl.hidden = false;
    var top = res.list.slice(0, 5);
    top.forEach(function (item, idx) {
      var reg = REGIONS[item.key];
      var pct = Math.round(item.score / res.max * 100);
      var li = el('li', 'score-item' + (idx === 0 ? ' top' : ''));
      li.setAttribute('data-region', item.key);
      var head = el('div', 'score-head');
      var name = el('span', 'score-name');
      name.appendChild(el('span', 'score-rank', idx === 0 ? '1순위' : (idx + 1) + '순위'));
      name.appendChild(document.createTextNode(reg.name));
      head.appendChild(name);
      head.appendChild(el('span', 'score-pct', pct + '%'));
      li.appendChild(head);
      var bar = el('div', 'score-bar');
      var fill = document.createElement('i');
      fill.style.width = Math.max(pct, 4) + '%';
      fill.setAttribute('data-pct', String(pct));
      bar.appendChild(fill);
      li.appendChild(bar);
      li.appendChild(el('span', 'score-pts', '일치 점수 ' + item.score + '점'));
      listEl.appendChild(li);
    });

    var topNames = top.slice(0, 2).map(function (x) { return REGIONS[x.key].name; }).join(', ');
    countEl.textContent = '선택한 단서 ' + res.chosen.length + '개 · 상위 후보: ' + topNames;

    /* 확인 팁: 상위 2개 지역 팁 + 일반 팁 */
    var tips = [];
    top.slice(0, 2).forEach(function (x) { if (TIPS[x.key]) tips.push(TIPS[x.key]); });
    GENERIC_TIPS.forEach(function (t) { tips.push(t); });
    tips.slice(0, 5).forEach(function (t) { tipList.appendChild(el('li', null, t)); });
    tipBox.hidden = false;
  }

  /* ═════════════════════════ 초기화 ═════════════════════════ */
  function bindEvents() {
    /* 업로드 */
    var dz = $('#dropzone');
    var input = $('#fileInput');
    dz.addEventListener('click', function () { input.click(); });
    dz.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); }
    });
    input.addEventListener('change', function () {
      if (input.files && input.files[0]) loadFile(input.files[0]);
      input.value = '';
    });
    ['dragenter', 'dragover'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.add('drag'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      dz.addEventListener(ev, function (e) { e.preventDefault(); dz.classList.remove('drag'); });
    });
    dz.addEventListener('drop', function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) loadFile(f);
    });
    document.addEventListener('dragover', function (e) { e.preventDefault(); });
    document.addEventListener('drop', function (e) { e.preventDefault(); });

    function loadSample(kind) {
      var p;
      try { p = makeSampleFile(kind); }
      catch (err) { toast('샘플 이미지를 만들지 못했습니다.'); return; }
      Promise.resolve(p).then(function (file) {
        loadFile(file);
        toast(kind === 'gps' ? 'GPS가 들어 있는 샘플 사진을 불러왔습니다 (군포2동).' : 'EXIF가 없는 샘플 사진을 불러왔습니다.');
      }).catch(function () { toast('샘플 이미지를 만들지 못했습니다.'); });
    }
    $('#btnSampleGps').addEventListener('click', function () { loadSample('gps'); });
    $('#btnSampleNoExif').addEventListener('click', function () { loadSample('noexif'); });

    /* AI 키 */
    $('#btnSaveKey').addEventListener('click', function () {
      var k = (geminiKeyInput.value || '').trim();
      if (!k) { toast('먼저 Gemini API 키를 붙여넣어 주세요.'); geminiKeyInput.focus(); return; }
      lsSet(LS_KEYS.key, k);
      refreshKeyUI();
      toast('Gemini API 키를 이 브라우저에만 저장했습니다.');
    });
    geminiKeyInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); $('#btnSaveKey').click(); }
    });
    $('#btnClearKey').addEventListener('click', function () {
      lsDel(LS_KEYS.key);
      refreshKeyUI();
      toast('저장된 API 키를 삭제했습니다.');
    });
    btnAi.addEventListener('click', runAI);
    $('#btnCopyPrompt').addEventListener('click', copyPrompt);
    var pf = $('#promptFallback');
    if (pf) pf.value = AI_PROMPT;

    /* 단서 초기화 */
    $('#btnResetClues').addEventListener('click', function () {
      state.clues = {};
      lsDel(LS_KEYS.clues);
      renderClues();
      renderScores();
      toast('단서 선택을 초기화했습니다.');
    });
  }

  function init() {
    mapEl = $('#map'); mapFallback = $('#mapFallback');
    fallbackLabel = $('#fallbackLabel'); fallbackRing = $('#fallbackRing');
    coordsText = $('#coordsText'); radiusText = $('#radiusText'); mapBadge = $('#mapBadge');
    exifBadge = $('#exifBadge'); exifEmpty = $('#exifEmpty'); exifGrid = $('#exifGrid'); exifNote = $('#exifNote');
    addrStatus = $('#addrStatus'); addrGrid = $('#addrGrid'); addrFull = $('#addrFull');
    addrCountry = $('#addrCountry'); addrSido = $('#addrSido'); addrSigungu = $('#addrSigungu');
    addrDong = $('#addrDong'); addrRoad = $('#addrRoad');
    linkGoogle = $('#linkGoogle'); linkNaver = $('#linkNaver'); linkKakao = $('#linkKakao');
    aiStatus = $('#aiStatus'); aiResult = $('#aiResult'); btnAi = $('#btnAi');
    keyBox = $('#keyBox'); geminiKeyInput = $('#geminiKey'); keyStatus = $('#keyStatus');

    initTabs();
    refreshKeyUI();
    state.clues = readClues();
    renderClues();
    renderScores();
    bindEvents();

    /* PWA 서비스워커 (http/https에서만) */
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
    /* 오프라인 → 온라인으로 돌아오면 지도를 다시 시도 */
    window.addEventListener('online', function () {
      if (state.location) {
        updateMap(state.location.lat, state.location.lon, state.location.radiusKm || 0, state.location.source);
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 테스트·디버그용으로 파서만 노출 (앱 동작에는 영향 없음) */
  window.PhotoGeoAI = {
    parseExifFromBuffer: parseExifFromBuffer,
    buildSampleTiff: buildSampleTiff,
    version: '1.0.0'
  };
})();
