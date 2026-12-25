/* 담다 (DAMDA) — 필름 현상 엔진 (순수 클라이언트 Canvas 픽셀 파이프라인, 외부 의존성 0) */
(function (global) {
  'use strict';

  var M = global.DAMDA;

  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  /* 단조 3차 에르미트 스플라인으로 톤 커브 구성 */
  function toneCurveFn(points) {
    var n = points.length;
    var xs = [], ys = [], dx = [], dy = [], m = [], i;
    for (i = 0; i < n; i++) { xs.push(points[i][0]); ys.push(points[i][1]); }
    for (i = 0; i < n - 1; i++) {
      dx[i] = xs[i + 1] - xs[i];
      dy[i] = (ys[i + 1] - ys[i]) / dx[i];
    }
    m[0] = dy[0];
    m[n - 1] = dy[n - 2];
    for (i = 1; i < n - 1; i++) {
      if (dy[i - 1] * dy[i] <= 0) m[i] = 0;
      else {
        var w1 = 2 * dx[i] + dx[i - 1], w2 = dx[i] + 2 * dx[i - 1];
        m[i] = (w1 + w2) / (w1 / dy[i - 1] + w2 / dy[i]);
      }
    }
    return function (x) {
      if (x <= xs[0]) return ys[0];
      if (x >= xs[n - 1]) return ys[n - 1];
      var k = 0;
      while (k < n - 2 && x > xs[k + 1]) k++;
      var h = dx[k], t = (x - xs[k]) / h;
      var t2 = t * t, t3 = t2 * t;
      var h00 = 2 * t3 - 3 * t2 + 1, h10 = t3 - 2 * t2 + t;
      var h01 = -2 * t3 + 3 * t2, h11 = t3 - t2;
      return h00 * ys[k] + h10 * h * m[k] + h01 * ys[k + 1] + h11 * h * m[k + 1];
    };
  }

  function buildLut(fn) {
    var a = new Float32Array(256);
    for (var i = 0; i < 256; i++) a[i] = clamp01(fn(i / 255));
    return a;
  }

  /* 레시피 → 렌더 파이프라인(LUT·상수) 사전 계산 (같은 레시피면 재사용) */
  var cachedKey = null, cachedPipe = null;
  function buildPipeline(recipe) {
    var key = [recipe.presetId, recipe.strength, recipe.grain, recipe.vignette, recipe.glow, recipe.exposure, recipe.temp].join('|');
    if (key === cachedKey && cachedPipe) return cachedPipe;
    var preset = M.BY_ID[recipe.presetId] || M.BY_ID.pogeun;
    var isNone = preset.id === 'none';

    var t = (recipe.temp || 0) / 100;
    var ev = (recipe.exposure || 0) / 100 * 1.6;
    var gain = Math.pow(2, ev);
    var wb;
    if (t >= 0) wb = [1 + 0.16 * t, 1 + 0.02 * t, 1 - 0.18 * t];
    else { var c = -t; wb = [1 - 0.14 * c, 1 + 0.01 * c, 1 + 0.20 * c]; }

    var baseLuts = [0, 1, 2].map(function (ch) {
      return buildLut(function (v) { return v * gain * wb[ch]; });
    });

    var pipe = {
      isNone: isNone,
      preset: preset,
      baseR: baseLuts[0], baseG: baseLuts[1], baseB: baseLuts[2],
      preR: null, preG: null, preB: null,
      m: preset.matrix,
      mono: !!preset.mono,
      monoW: preset.monoW || [0.299, 0.587, 0.114],
      sat: preset.sat,
      sh: preset.shadows, hi: preset.highlights,
      fade: preset.fade || 0,
      strength: isNone ? 0 : clamp01((recipe.strength == null ? 50 : recipe.strength) / 100),
      vig: isNone ? 0 : clamp01((recipe.vignette || 0) / 100) * 0.82,
      grain: isNone ? 0 : clamp01((recipe.grain || 0) / 100) * 40,
      glow: isNone ? 0 : clamp01((recipe.glow || 0) / 100)
    };

    if (!isNone) {
      var curve = toneCurveFn(preset.curve);
      var contrast = preset.contrast || 1;
      var pre = [0, 1, 2].map(function (ch) {
        return buildLut(function (v) {
          var b = baseLuts[ch][Math.round(v * 255)];
          var y = curve(b);
          y = 0.45 + (y - 0.45) * contrast;
          return y;
        });
      });
      pipe.preR = pre[0]; pipe.preG = pre[1]; pipe.preB = pre[2];
    }
    cachedKey = key; cachedPipe = pipe;
    return pipe;
  }

  /* ImageData 픽셀에 파이프라인 적용 (제자리 변환) */
  function transformImageData(imgData, w, h, pipe) {
    var data = imgData.data;
    var baseR = pipe.baseR, baseG = pipe.baseG, baseB = pipe.baseB;

    /* 무필터: 노출·색온도만 적용 */
    if (pipe.isNone) {
      /* 노출 0 · 색온도 0이면 원본 그대로 (변환 생략) */
      return;
    }

    var preR = pipe.preR, preG = pipe.preG, preB = pipe.preB;
    var m = pipe.m;
    var m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7], m8 = m[8];
    var mono = pipe.mono, mw0 = pipe.monoW[0], mw1 = pipe.monoW[1], mw2 = pipe.monoW[2];
    var sat = pipe.sat;
    var shR = pipe.sh[0], shG = pipe.sh[1], shB = pipe.sh[2];
    var hiR = pipe.hi[0], hiG = pipe.hi[1], hiB = pipe.hi[2];
    var fade = pipe.fade, fadeK = 1 - fade;
    var s = pipe.strength, sInv = 1 - s;
    var vig = pipe.vig, grainAmp = pipe.grain;

    var vigLut = null;
    if (vig > 0) {
      vigLut = new Float32Array(1025);
      for (var k = 0; k <= 1024; k++) {
        var d = k / 1024;
        vigLut[k] = 1 - vig * Math.pow(d, 1.55);
      }
    }
    var xT = null, yT = null;
    if (vig > 0) {
      xT = new Float32Array(w); yT = new Float32Array(h);
      var cx = (w - 1) / 2, cy = (h - 1) / 2;
      for (var xi = 0; xi < w; xi++) { var dxv = (xi - cx) / (cx || 1); xT[xi] = dxv * dxv; }
      for (var yi = 0; yi < h; yi++) { var dyv = (yi - cy) / (cy || 1); yT[yi] = dyv * dyv; }
    }

    var idx = 0;
    for (var y = 0; y < h; y++) {
      var yv = yT ? yT[y] : 0;
      for (var x = 0; x < w; x++, idx += 4) {
        var r0 = data[idx], g0 = data[idx + 1], b0 = data[idx + 2];
        var br = baseR[r0], bg = baseG[g0], bb = baseB[b0];

        var r = preR[r0], g = preG[g0], b = preB[b0];

        /* RGB 매트릭스 */
        var mr = m0 * r + m1 * g + m2 * b;
        var mg = m3 * r + m4 * g + m5 * b;
        var mb = m6 * r + m7 * g + m8 * b;

        /* 흑백 */
        if (mono) {
          var ym = mw0 * mr + mw1 * mg + mw2 * mb;
          mr = mg = mb = ym;
        }

        /* 채도 */
        if (sat !== 1) {
          var l = 0.2126 * mr + 0.7152 * mg + 0.0722 * mb;
          mr = l + (mr - l) * sat;
          mg = l + (mg - l) * sat;
          mb = l + (mb - l) * sat;
        }

        /* 그림자·하이라이트 색편향 + 페이드 */
        var lum = 0.299 * mr + 0.587 * mg + 0.114 * mb;
        var lc = lum < 0 ? 0 : lum > 1 ? 1 : lum;
        var inv = 1 - lc;
        var shW = inv * inv, hiW = lc * lc;
        mr += shR * shW + hiR * hiW;
        mg += shG * shW + hiG * hiW;
        mb += shB * shW + hiB * hiW;
        if (fade > 0) {
          mr = fade + mr * fadeK;
          mg = fade + mg * fadeK;
          mb = fade + mb * fadeK;
        }

        /* 프리셋 강도 블렌딩 (원본 + 노출/색온도 기준면과 혼합) */
        mr = br + (mr - br) * s;
        mg = bg + (mg - bg) * s;
        mb = bb + (mb - bb) * s;

        /* 비네팅 */
        if (vig > 0) {
          var dd = (xT[x] + yv) * 0.5;
          var vi = dd <= 0 ? 0 : dd >= 1 ? 1024 : (dd * 1024) | 0;
          var f = vigLut[vi];
          mr *= f; mg *= f; mb *= f;
        }

        /* 그레인 (결정적 해시 노이즈) */
        if (grainAmp > 0) {
          var hseed = (idx * 2654435761) >>> 0;
          hseed ^= hseed << 13; hseed >>>= 0;
          hseed ^= hseed >>> 17;
          hseed ^= hseed << 5; hseed >>>= 0;
          var n = (hseed / 4294967295 - 0.5) * grainAmp * (1 - 0.45 * lc);
          mr += n * 0.00392157; mg += n * 0.00392157; mb += n * 0.00392157;
        }

        data[idx] = mr <= 0 ? 0 : mr >= 1 ? 255 : (mr * 255 + 0.5) | 0;
        data[idx + 1] = mg <= 0 ? 0 : mg >= 1 ? 255 : (mg * 255 + 0.5) | 0;
        data[idx + 2] = mb <= 0 ? 0 : mb >= 1 ? 255 : (mb * 255 + 0.5) | 0;
      }
    }
  }

  /* 간단한 박스 블러 (작은 캔버스 전용) */
  function boxBlurSmall(imgData, w, h, radius, passes) {
    var d = imgData.data;
    var tmp = new Uint8ClampedArray(d.length);
    var win = radius * 2 + 1;
    for (var p = 0; p < passes; p++) {
      var y, x, c;
      for (y = 0; y < h; y++) {
        var row = y * w * 4;
        for (c = 0; c < 3; c++) {
          var sum = 0;
          for (x = -radius; x <= radius; x++) {
            var xx = x < 0 ? 0 : x >= w ? w - 1 : x;
            sum += d[row + xx * 4 + c];
          }
          for (x = 0; x < w; x++) {
            tmp[row + x * 4 + c] = sum / win;
            var xo = x - radius; if (xo < 0) xo = 0;
            var xi = x + radius + 1; if (xi >= w) xi = w - 1;
            sum += d[row + xi * 4 + c] - d[row + xo * 4 + c];
          }
        }
      }
      for (x = 0; x < w; x++) {
        for (c = 0; c < 3; c++) {
          var sum2 = 0;
          for (y = -radius; y <= radius; y++) {
            var yy = y < 0 ? 0 : y >= h ? h - 1 : y;
            sum2 += tmp[(yy * w + x) * 4 + c];
          }
          for (y = 0; y < h; y++) {
            d[(y * w + x) * 4 + c] = sum2 / win;
            var yo = y - radius; if (yo < 0) yo = 0;
            var yi = y + radius + 1; if (yi >= h) yi = h - 1;
            sum2 += tmp[(yi * w + x) * 4 + c] - tmp[(yo * w + x) * 4 + c];
          }
        }
      }
    }
  }

  /* 빛번짐(Halation/Glow): 하이라이트만 추출 → 따뜻하게 물들여 블러 → screen 합성 */
  function applyGlow(canvas, amount) {
    if (!(amount > 0)) return;
    var w = canvas.width, h = canvas.height;
    if (w < 2 || h < 2) return;
    var scale = Math.max(2, Math.round(Math.max(w, h) / 140));
    var sw = Math.max(2, Math.round(w / scale));
    var sh = Math.max(2, Math.round(h / scale));

    var small = document.createElement('canvas');
    small.width = sw; small.height = sh;
    var sctx = small.getContext('2d', { willReadFrequently: true });
    sctx.imageSmoothingEnabled = true;
    sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(canvas, 0, 0, sw, sh);

    var img = sctx.getImageData(0, 0, sw, sh);
    var d = img.data;
    for (var i = 0; i < d.length; i += 4) {
      var r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      var lum = 0.299 * r + 0.587 * g + 0.114 * b;
      var k = (lum - 0.58) / 0.42;
      k = k <= 0 ? 0 : k >= 1 ? 1 : k;
      k = k * k;
      d[i] = Math.min(255, r * 255 * k * 1.12 + 255 * k * 0.2);
      d[i + 1] = Math.min(255, g * 255 * k * 0.70);
      d[i + 2] = Math.min(255, b * 255 * k * 0.36);
    }
    sctx.putImageData(img, 0, 0);

    var radius = Math.max(1, Math.round(Math.min(sw, sh) * 0.045));
    boxBlurSmall(img, sw, sh, radius, 2);
    sctx.putImageData(img, 0, 0);

    var ctx = canvas.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(1, amount * 1.85);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(small, 0, 0, sw, sh, 0, 0, w, h);
    ctx.restore();
  }

  /* 출력 크기 계산: opts.maxSide(미리보기) 또는 레시피 화질 설정(저장) */
  function targetSize(srcW, srcH, recipe, opts) {
    opts = opts || {};
    var maxSide;
    if (opts.maxSide) maxSide = opts.maxSide;
    else {
      var q = M.QUALITIES[recipe.quality] || M.QUALITIES.original;
      maxSide = q.maxSide;
    }
    var longSide = Math.max(srcW, srcH);
    var sc = Math.min(1, maxSide / longSide);
    return { w: Math.max(1, Math.round(srcW * sc)), h: Math.max(1, Math.round(srcH * sc)), scale: sc };
  }

  /* 메인 렌더: source(이미지/비디오/캔버스) → outCanvas 에 현상 결과 */
  function renderToCanvas(source, srcW, srcH, outCanvas, recipe, opts) {
    opts = opts || {};
    var ts = targetSize(srcW, srcH, recipe, opts);
    outCanvas.width = ts.w; outCanvas.height = ts.h;
    var ctx = outCanvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, srcW, srcH, 0, 0, ts.w, ts.h);
    var img = ctx.getImageData(0, 0, ts.w, ts.h);
    var pipe = buildPipeline(recipe);
    transformImageData(img, ts.w, ts.h, pipe);
    ctx.putImageData(img, 0, 0);
    if (!opts.noGlow) applyGlow(outCanvas, pipe.glow);
    return { w: ts.w, h: ts.h };
  }

  /* 이미 만들어진 캔버스(예: 촬영 크롭본)에 현재 레시피 현상 적용 */
  function processCanvas(canvas, recipe, opts) {
    opts = opts || {};
    var w = canvas.width, h = canvas.height;
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var img = ctx.getImageData(0, 0, w, h);
    var pipe = buildPipeline(recipe);
    transformImageData(img, w, h, pipe);
    ctx.putImageData(img, 0, 0);
    if (!opts.noGlow) applyGlow(canvas, pipe.glow);
    return pipe;
  }

  global.DAMDA_ENGINE = {
    toneCurveFn: toneCurveFn,
    buildPipeline: buildPipeline,
    transformImageData: transformImageData,
    applyGlow: applyGlow,
    targetSize: targetSize,
    renderToCanvas: renderToCanvas,
    processCanvas: processCanvas
  };
})(typeof window !== 'undefined' ? window : globalThis);
