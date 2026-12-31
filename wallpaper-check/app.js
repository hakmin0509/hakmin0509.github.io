/* 종합 벽지 검사기 (Wallpaper Check) v3.0 — 온디바이스 사진 분석 · 도배비 계산 · 기록/공유 카드
   · 선택 기능 Gemini 비전 AI 정밀 판독(본인 API 키, localStorage 전용, Google Gemini API 직접 호출)
   · 키를 넣지 않으면 외부 전송 0 — 모든 계산은 브라우저 안에서만. */
(function () {
  'use strict';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const STORE_KEY = 'wallpaper-check:records:v1';
  const GEMINI_KEY_STORE = 'wallpaper-check:gemini-key:v1';
  const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.0-flash'];
  const AI_TYPES = ['곰팡이', '결로', '누수', '들뜸·찢어짐', '생활 변색', '그림자·정상'];
  const HOUSEON_PHONE = '01030014507';
  const PLACE_TXT = { window: '창가·외벽', ceiling: '천장', room: '안방·거실', balcony: '베란다 인접' };
  const TOUCH_TXT = { damp: '눅눅·결로', lift: '바스락·들뜸', stain: '얼룩만', tear: '찢어짐·낙서' };

  /* ═══════════════ 상태 ═══════════════ */
  const state = {
    srcCanvas: null,        // 원본(축소) 캔버스
    isSample: false,
    sampleKey: null,
    sourceName: '',
    analysis: null,
    symptoms: { place: null, touch: null, tenure: null },
    final: null,
    records: [],
    currentRecord: null,
    compareA: null,
    compareB: null,
    cost: { area: 'part', paper: 'hapji', state: 'simple' },
    aiResult: null,        // Gemini AI 정밀 판독 결과(정규화) — 없으면 null
    aiDemo: false,         // 예시 결과 여부(실제 API 호출 아님)
    aiModel: '',
    aiTrace: [],           // 모델별 시도 기록
    aiError: null,         // { message, trace }
    aiLoading: false,
    aiIncludeInLandlord: true
  };

  /* ═══════════════ 유틸 ═══════════════ */
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function fmtWon(n) {
    n = Math.round(n / 1000) * 1000;
    if (n >= 10000) {
      const man = Math.floor(n / 10000);
      const rest = n % 10000;
      return rest ? `${man}만 ${rest.toLocaleString('ko-KR')}원` : `${man}만 원`;
    }
    return `${n.toLocaleString('ko-KR')}원`;
  }
  function fmtWonShort(n) {
    n = Math.round(n / 1000) * 1000;
    if (n >= 10000) {
      const man = n / 10000;
      return (Number.isInteger(man) ? man : man.toFixed(man < 10 ? 1 : 0)) + '만';
    }
    return n.toLocaleString('ko-KR');
  }
  function dateLabel(iso) {
    const d = new Date(iso);
    const p = (x) => String(x).padStart(2, '0');
    return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ═══════════════ 탭 전환 ═══════════════ */
  function switchTab(tab) {
    $$('.tab').forEach((el) => el.classList.toggle('active', el.dataset.tab === tab));
    $$('.nav-btn').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    if (tab === 'report') renderReportTab();
    if (tab === 'cost') renderCost();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* ═══════════════ 샘플 이미지 생성 (Canvas) ═══════════════ */
  function makeWallBase(ctx, W, H, opts) {
    const rnd = mulberry32(opts.seed || 7);
    const g = ctx.createLinearGradient(0, 0, W * 0.25, H);
    g.addColorStop(0, opts.top || '#EEEBE2');
    g.addColorStop(1, opts.bottom || opts.top || '#E2DDD1');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // 미세한 벽지 질감 노이즈
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const n = (rnd() - 0.5) * (opts.noise == null ? 10 : opts.noise);
      d[i] = clamp(d[i] + n, 0, 255);
      d[i + 1] = clamp(d[i + 1] + n, 0, 255);
      d[i + 2] = clamp(d[i + 2] + n * 0.9, 0, 255);
    }
    ctx.putImageData(img, 0, 0);

    // 벽지 이음매(아주 옅게)
    ctx.strokeStyle = 'rgba(120,112,96,' + (opts.seam == null ? 0.08 : opts.seam) + ')';
    ctx.lineWidth = 2;
    for (let x = W / 6; x < W; x += W / 6) {
      ctx.beginPath(); ctx.moveTo(x + (rnd() - 0.5) * 6, 0); ctx.lineTo(x + (rnd() - 0.5) * 6, H); ctx.stroke();
    }
    // 은은한 얼룩 편차
    for (let k = 0; k < 6; k++) {
      const x = rnd() * W, y = rnd() * H, r = 60 + rnd() * 120;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(255,255,255,0.05)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
  }

  const SAMPLE_BUILDERS = {
    clean(ctx, W, H) {
      makeWallBase(ctx, W, H, { seed: 11, top: '#ECE9DF', bottom: '#E3DED2', noise: 9 });
    },
    mold(ctx, W, H) {
      makeWallBase(ctx, W, H, { seed: 23, top: '#DDD9CD', bottom: '#CFC9BA', noise: 12 });
      const rnd = mulberry32(2307);
      // 습기가 번진 어두운 바탕(초록회색)
      let g = ctx.createRadialGradient(W * 0.72, H * 0.26, 10, W * 0.72, H * 0.26, W * 0.36);
      g.addColorStop(0, 'rgba(96,104,84,0.55)');
      g.addColorStop(0.55, 'rgba(112,116,96,0.28)');
      g.addColorStop(1, 'rgba(112,116,96,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // 곰팡이 군집 — 어둡고 불규칙한 점 덩어리
      function blobCluster(cx, cy, spread, count, maxR) {
        for (let i = 0; i < count; i++) {
          const ang = rnd() * Math.PI * 2;
          const dist = Math.pow(rnd(), 0.62) * spread;
          const x = cx + Math.cos(ang) * dist * 1.25;
          const y = cy + Math.sin(ang) * dist * 0.85;
          const r = 7 + rnd() * maxR;
          const dark = 22 + Math.floor(rnd() * 26);
          const rg = ctx.createRadialGradient(x, y, 1, x, y, r);
          rg.addColorStop(0, `rgba(${dark},${dark + 4},${dark},0.94)`);
          rg.addColorStop(0.62, `rgba(${dark + 12},${dark + 16},${dark + 8},0.72)`);
          rg.addColorStop(1, `rgba(${dark + 20},${dark + 22},${dark + 14},0)`);
          ctx.fillStyle = rg;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
        }
      }
      blobCluster(W * 0.72, H * 0.27, 140, 54, 26);
      blobCluster(W * 0.86, H * 0.68, 58, 16, 14);
      blobCluster(W * 0.22, H * 0.82, 34, 8, 9);

      // 작은 검은 포자 점
      ctx.fillStyle = 'rgba(28,30,26,0.9)';
      for (let i = 0; i < 90; i++) {
        const x = W * 0.72 + (rnd() - 0.5) * 360;
        const y = H * 0.27 + (rnd() - 0.5) * 230;
        ctx.beginPath(); ctx.arc(x, y, 1 + rnd() * 3.4, 0, Math.PI * 2); ctx.fill();
      }
    },
    water(ctx, W, H) {
      makeWallBase(ctx, W, H, { seed: 37, top: '#F0E9D8', bottom: '#E8DFC9', noise: 8 });
      const rnd = mulberry32(3709);
      // 물 얼룩 — 황갈색 번짐 + 짙은 테두리
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';

      function stainRing(cx, cy, rx, ry, alpha) {
        // 큰 번짐
        const g = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
        g.addColorStop(0, `rgba(214,186,138,${alpha * 0.55})`);
        g.addColorStop(0.62, `rgba(196,158,102,${alpha * 0.72})`);
        g.addColorStop(0.84, `rgba(156,114,62,${alpha * 0.9})`);
        g.addColorStop(1, 'rgba(156,114,62,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, -0.1, 0, Math.PI * 2); ctx.fill();
        // 테두리 짙은 선
        ctx.strokeStyle = `rgba(118,80,40,${alpha * 0.95})`;
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.84, ry * 0.84, -0.1, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(110,74,36,${alpha * 0.6})`;
        ctx.lineWidth = 6;
        ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.58, ry * 0.56, -0.1, 0.2, Math.PI * 1.35); ctx.stroke();
      }
      stainRing(W * 0.56, H * 0.44, 185, 132, 0.92);
      stainRing(W * 0.47, H * 0.5, 96, 70, 0.72);

      // 아래로 흐른 자국
      for (let i = 0; i < 5; i++) {
        const x = W * 0.48 + i * 32 + rnd() * 12;
        const y0 = H * 0.56;
        const len = 60 + rnd() * 120;
        const g2 = ctx.createLinearGradient(0, y0, 0, y0 + len);
        g2.addColorStop(0, 'rgba(150,108,58,0.55)');
        g2.addColorStop(1, 'rgba(150,108,58,0)');
        ctx.fillStyle = g2;
        ctx.beginPath();
        ctx.ellipse(x, y0 + len / 2, 5 + rnd() * 5, len / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    peel(ctx, W, H) {
      makeWallBase(ctx, W, H, { seed: 53, top: '#ECE8DC', bottom: '#E2DDCF', noise: 9 });

      function jagLine(x0, y0, x1, y1, steps, jitter, seed) {
        const rnd = mulberry32(seed);
        const pts = [[x0, y0]];
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          pts.push([x0 + (x1 - x0) * t + (rnd() - 0.5) * jitter, y0 + (y1 - y0) * t + (rnd() - 0.5) * jitter]);
        }
        pts.push([x1, y1]);
        return pts;
      }
      function poly(pts) {
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
        ctx.closePath();
      }
      // 큰 들뜸(대각선으로 벗겨져 들린 벽지) — 밝은 뒷면 + 어두운 그림자
      const edgeA = jagLine(W * 0.06, H * 0.72, W * 0.64, H * 0.12, 16, 9, 101);
      const edgeB = jagLine(W * 0.1, H * 0.84, W * 0.72, H * 0.21, 16, 9, 102);
      // 그림자(벽면 쪽)
      ctx.fillStyle = '#6E675B';
      poly(edgeB.concat(edgeA.slice().reverse()));
      ctx.fill();
      // 들린 벽지 뒷면(밝은 면)
      const edgeC = jagLine(W * 0.01, H * 0.66, W * 0.57, H * 0.05, 16, 9, 103);
      ctx.fillStyle = '#FBF8F1';
      poly(edgeC.concat(edgeA.slice().reverse()));
      ctx.fill();
      // 들린 면 접힘선
      ctx.strokeStyle = '#C8C1B1'; ctx.lineWidth = 3;
      ctx.beginPath();
      edgeA.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.stroke();

      // 두 번째 들뜸(왼쪽 아래, 짧게)
      const e2a = jagLine(W * 0.14, H * 0.95, W * 0.44, H * 0.86, 9, 6, 104);
      const e2b = jagLine(W * 0.15, H * 1.0, W * 0.46, H * 0.92, 9, 6, 105);
      ctx.fillStyle = '#6E675B'; poly(e2b.concat(e2a.slice().reverse())); ctx.fill();
      const e2c = jagLine(W * 0.12, H * 0.9, W * 0.42, H * 0.82, 9, 6, 106);
      ctx.fillStyle = '#FBF8F1'; poly(e2c.concat(e2a.slice().reverse())); ctx.fill();

      // 세로 균열
      const crack = jagLine(W * 0.8, H * 0.08, W * 0.775, H * 0.97, 22, 16, 107);
      ctx.strokeStyle = '#4C473F'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
      ctx.beginPath();
      crack.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
      ctx.stroke();
      // 균열 옆 하이라이트
      ctx.strokeStyle = '#F7F4EC'; ctx.lineWidth = 3;
      ctx.beginPath();
      crack.forEach((p, i) => i ? ctx.lineTo(p[0] - 4, p[1]) : ctx.moveTo(p[0] - 4, p[1]));
      ctx.stroke();

      // 천장 쪽 이음매 들뜸(물결 그림자)
      ctx.strokeStyle = '#6E675B'; ctx.lineWidth = 8;
      ctx.beginPath();
      const rnd = mulberry32(109);
      for (let x = W * 0.1; x < W * 0.9; x += 26) {
        const y = H * 0.12 + Math.sin(x / 46) * 10 + (rnd() - 0.5) * 4;
        if (x === W * 0.1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.strokeStyle = '#FBF8F1'; ctx.lineWidth = 5;
      ctx.beginPath();
      for (let x = W * 0.1; x < W * 0.9; x += 26) {
        const y = H * 0.12 + Math.sin(x / 46) * 10 - 7;
        if (x === W * 0.1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  };

  function buildSample(key) {
    const c = document.createElement('canvas');
    c.width = 720; c.height = 540;
    const ctx = c.getContext('2d');
    (SAMPLE_BUILDERS[key] || SAMPLE_BUILDERS.clean)(ctx, c.width, c.height);
    return c;
  }

  /* ═══════════════ 이미지 로딩 ═══════════════ */
  function fitCanvas(src, maxW) {
    const scale = Math.min(1, maxW / src.width);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(src.width * scale));
    c.height = Math.max(1, Math.round(src.height * scale));
    const ctx = c.getContext('2d');
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c;
  }

  function loadImageFile(file) {
    if (!file) return;
    if (!file.type || !file.type.startsWith('image/')) { toast('이미지 파일만 불러올 수 있어요.'); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const c = fitCanvas(img, 960);
      state.srcCanvas = c;
      state.isSample = false;
      state.sampleKey = null;
      state.sourceName = file.name || '업로드 사진';
      setSampleChips(null);
      runAnalysis();
    };
    img.onerror = () => { URL.revokeObjectURL(url); toast('사진을 읽지 못했습니다. 다른 사진을 시도해 주세요.'); };
    img.src = url;
  }

  function loadSample(key) {
    state.srcCanvas = fitCanvas(buildSample(key), 960);
    state.isSample = true;
    state.sampleKey = key;
    state.sourceName = '샘플 · ' + ({ mold: '곰팡이', water: '누수', peel: '들뜸', clean: '정상 벽지' }[key] || key);
    setSampleChips(key);
    runAnalysis();
  }

  function setSampleChips(key) {
    $$('#sample-chips .chip').forEach((c) => c.classList.toggle('active', c.dataset.sample === key));
  }

  /* ═══════════════ 온디바이스 분석 ═══════════════ */
  const TH = {
    mold:   { th: [0.12, 0.70, 2.00, 5.00], room: 0.20, label: '곰팡이 의심', color: '#7C2D12' },
    water:  { th: [0.30, 1.20, 3.50, 8.00], room: 0.20, label: '누수·물얼룩 의심', color: '#C2410C' },
    peel:   { th: [0.35, 1.20, 2.40, 5.50], room: 0.10, label: '들뜸·찢어짐 의심', color: '#1E3A5F' },
    yellow: { th: [0.80, 4.00, 10.0, 20.0], room: 0.38, label: '생활 변색', color: '#C9A227' }
  };
  const GW = 24, GH = 18;

  function levelOf(ratio, th) {
    if (ratio < th[0]) return 1;
    if (ratio < th[1]) return 2;
    if (ratio < th[2]) return 3;
    if (ratio < th[3]) return 4;
    return 5;
  }

  function analyzeCanvas(src) {
    const AW = 320;
    const AH = Math.max(1, Math.round(src.height * AW / src.width));
    const off = document.createElement('canvas');
    off.width = AW; off.height = AH;
    const ctx = off.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(src, 0, 0, AW, AH);
    const data = ctx.getImageData(0, 0, AW, AH).data;
    const N = AW * AH;

    const lum = new Float32Array(N);
    const sat = new Float32Array(N);
    const hue = new Float32Array(N);
    const val = new Float32Array(N);
    const rbDiff = new Float32Array(N);
    for (let i = 0, p = 0; p < N; i += 4, p++) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      lum[p] = 0.299 * r + 0.587 * g + 0.114 * b;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      val[p] = mx / 255;
      sat[p] = mx === 0 ? 0 : (mx - mn) / mx;
      let hh = 0;
      if (mx !== mn) {
        if (mx === r) hh = ((g - b) / (mx - mn)) % 6;
        else if (mx === g) hh = (b - r) / (mx - mn) + 2;
        else hh = (r - g) / (mx - mn) + 4;
        hh *= 60; if (hh < 0) hh += 360;
      }
      hue[p] = hh;
      rbDiff[p] = r - b;
    }

    // 기준 벽 색(전체 중앙값)
    const lumSorted = Float32Array.from(lum).sort();
    const baseLum = lumSorted[Math.floor(N * 0.55)];
    const rbSorted = Float32Array.from(rbDiff).sort();
    const baseRB = rbSorted[Math.floor(N * 0.55)];

    const maskMold = new Uint8Array(N);
    const maskWater = new Uint8Array(N);
    const maskEdge = new Uint8Array(N);
    const maskYellow = new Uint8Array(N);
    // 벽 전체가 노랗게 변색된 경우(중앙값 R-B > 50)를 감안
    const wallYellow = baseRB > 50;

    for (let y = 1; y < AH - 1; y++) {
      const row = y * AW;
      for (let x = 1; x < AW - 1; x++) {
        const p = row + x;
        const L = lum[p], S = sat[p], H = hue[p], V = val[p];

        // ① 곰팡이 의심: 아주 어두운 픽셀(저채도)
        if (L < baseLum * 0.33 && S < 0.45) maskMold[p] = 1;

        // ② 누수·물얼룩 의심: 황갈색·갈색
        if (H >= 12 && H <= 48 && S >= 0.20 && S <= 0.78 && rbDiff[p] > baseRB + 24 && L < baseLum * 0.93 && L > baseLum * 0.28) {
          maskWater[p] = 1;
        }

        // ④ 생활 변색: 전체보다 노란 방향으로 치우친 밝은 영역 (+ 벽 전체가 뚜렷하게 노란 경우)
        if (H >= 28 && H <= 75 && S >= 0.07 && S <= (wallYellow ? 0.68 : 0.5) && L > baseLum * 0.8 && !maskWater[p] && (wallYellow || rbDiff[p] > baseRB + 16)) {
          maskYellow[p] = 1;
        }
      }
    }

    // ③ 들뜸·찢어짐 의심: 고대비 경계(선형 그림자·균열). 단, 곰팡이·물얼룩 내부/가장자리
    //    질감은 경계로 세지 않도록 4px 이내를 제외한다.
    const stainNear = new Uint8Array(N);
    const RAD = 4;
    for (let y = 0; y < AH; y++) {
      for (let x = 0; x < AW; x++) {
        const p = y * AW + x;
        if (!maskMold[p] && !maskWater[p]) continue;
        const y0 = Math.max(0, y - RAD), y1 = Math.min(AH - 1, y + RAD);
        const x0 = Math.max(0, x - RAD), x1 = Math.min(AW - 1, x + RAD);
        for (let yy = y0; yy <= y1; yy++) {
          const row = yy * AW;
          for (let xx = x0; xx <= x1; xx++) stainNear[row + xx] = 1;
        }
      }
    }
    for (let y = 1; y < AH - 1; y++) {
      const row = y * AW;
      for (let x = 1; x < AW - 1; x++) {
        const p = row + x;
        if (stainNear[p]) continue;
        const gx = lum[p + 1] - lum[p - 1];
        const gy = lum[p + AW] - lum[p - AW];
        const mag = Math.sqrt(gx * gx + gy * gy);
        if (mag > 62) maskEdge[p] = 1;
      }
    }

    // 셀 밀도
    const cw = AW / GW, ch = AH / GH;
    const cells = [];
    for (let gy = 0; gy < GH; gy++) {
      for (let gx = 0; gx < GW; gx++) {
        const x0 = Math.floor(gx * cw), x1 = Math.max(x0 + 1, Math.floor((gx + 1) * cw));
        const y0 = Math.floor(gy * ch), y1 = Math.max(y0 + 1, Math.floor((gy + 1) * ch));
        let tot = 0, m = 0, w = 0, e = 0, yl = 0;
        for (let yy = y0; yy < y1 && yy < AH; yy++) {
          const row = yy * AW;
          for (let xx = x0; xx < x1 && xx < AW; xx++) {
            tot++; const p = row + xx;
            m += maskMold[p]; w += maskWater[p]; e += maskEdge[p]; yl += maskYellow[p];
          }
        }
        cells.push({ gx, gy, m: m / tot, w: w / tot, e: e / tot, y: yl / tot });
      }
    }
    function clustersFor(prop, roomTh) {
      const on = new Uint8Array(GW * GH);
      for (let i = 0; i < cells.length; i++) if (cells[i][prop] > roomTh) on[i] = 1;
      const seen = new Uint8Array(GW * GH);
      const comps = [];
      for (let i = 0; i < GW * GH; i++) {
        if (!on[i] || seen[i]) continue;
        const stack = [i]; seen[i] = 1;
        let size = 0, minx = GW, maxx = 0, miny = GH, maxy = 0, sum = 0;
        while (stack.length) {
          const c = stack.pop();
          const gx = c % GW, gy = Math.floor(c / GW);
          size++; sum += cells[c][prop];
          if (gx < minx) minx = gx; if (gx > maxx) maxx = gx;
          if (gy < miny) miny = gy; if (gy > maxy) maxy = gy;
          const nb = [[gx - 1, gy], [gx + 1, gy], [gx, gy - 1], [gx, gy + 1]];
          for (const [nx, ny] of nb) {
            if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue;
            const ni = ny * GW + nx;
            if (on[ni] && !seen[ni]) { seen[ni] = 1; stack.push(ni); }
          }
        }
        comps.push({ size, minx, maxx, miny, maxy, avg: sum / size });
      }
      comps.sort((a, b) => b.size - a.size);
      return comps;
    }

    function countMask(mask) { let c = 0; for (let i = 0; i < N; i++) c += mask[i]; return c; }
    const moldRatio = countMask(maskMold) / N * 100;
    const waterRatio = countMask(maskWater) / N * 100;
    const peelRatio = countMask(maskEdge) / N * 100;
    const yellowRatio = countMask(maskYellow) / N * 100;

    const compMold = clustersFor('m', TH.mold.room);
    const compWater = clustersFor('w', TH.water.room);
    const compPeel = clustersFor('e', TH.peel.room);
    const compYellow = clustersFor('y', TH.yellow.room);

    const ratios = { mold: moldRatio, water: waterRatio, peel: peelRatio, yellow: yellowRatio };
    const comps = { mold: compMold, water: compWater, peel: compPeel, yellow: compYellow };
    const levels = {};
    const scores = {};
    Object.keys(TH).forEach((k) => {
      let lv = levelOf(ratios[k], TH[k].th);
      if (!comps[k].length) lv = 1;
      levels[k] = lv;
      scores[k] = Math.round(clamp(ratios[k] / TH[k].th[3] * 100, 0, 100));
    });

    // 대표 유형
    const order = ['water', 'mold', 'peel', 'yellow'];
    let dom = 'clean', bestLv = 1, bestScore = 0;
    order.forEach((k) => {
      if (levels[k] > bestLv || (levels[k] === bestLv && levels[k] > 1 && scores[k] > bestScore)) {
        bestLv = levels[k]; bestScore = scores[k]; dom = k;
      }
    });
    const overall = levels[dom] || 1;

    const out = {
      ratios, comps, levels, scores, dominant: dom, overall,
      grid: { gw: GW, gh: GH, cells },
      baseLum, baseRB, aw: AW, ah: AH,
      isClean: dom === 'clean'
    };
    out.summary = buildPhotoSummary(out);
    out.typeTitle = dom === 'clean' ? '특이 소견 적음' : TH[dom].label;
    return out;
  }

  function buildPhotoSummary(a) {
    const pct = (v) => (v < 0.1 ? v.toFixed(2) : v.toFixed(1)) + '%';
    if (a.dominant === 'clean') {
      return '사진에서 뚜렷한 어두운 군집·황갈색 얼룩·고대비 들뜸 선이 감지되지 않았습니다. 같은 위치를 같은 조명으로 주기적으로 다시 찍어 비교해 보세요.';
    }
    const r = a.ratios[a.dominant];
    if (a.dominant === 'mold') return `어두운 점·군집이 사진의 ${pct(r)}에서 감지됐습니다. 곰팡이일 수 있으나 그림자·오염·그림과 구분이 필요합니다.`;
    if (a.dominant === 'water') return `황갈색·갈색 얼룩이 사진의 ${pct(r)}에서 감지됐습니다. 누수 흔적이나 오래된 물 얼룩일 수 있어 물자국 번짐 여부를 확인해 보세요.`;
    if (a.dominant === 'peel') return `고대비 선형 그림자·균열 패턴이 사진의 ${pct(r)}에서 감지됐습니다. 벽지 들뜸·찢어짐 또는 강한 조명 그림자인지 현장에서 확인이 필요합니다.`;
    return `전체보다 노란 방향으로 치우친 변색 영역이 사진의 ${pct(r)}에서 감지됐습니다. 오래된 벽지의 생활 변색일 수 있습니다.`;
  }

  /* ═══════════════ 오버레이 그리기 ═══════════════ */
  function drawStage(showOverlay) {
    const cv = $('#stage-canvas');
    const src = state.srcCanvas;
    if (!src) return;
    cv.width = src.width; cv.height = src.height;
    const ctx = cv.getContext('2d');
    ctx.drawImage(src, 0, 0);
    if (!showOverlay || !state.analysis) return;

    const a = state.analysis;
    const { gw, gh, cells } = a.grid;
    const W = cv.width, H = cv.height;
    const cw = W / gw, ch = H / gh;

    // 1) 셀 히트 오버레이
    for (const c of cells) {
      let fill = null;
      if (c.m > 0.2) fill = `rgba(124,45,18,${clamp(0.16 + c.m * 0.55, 0, 0.72)})`;
      else if (c.w > 0.2) fill = `rgba(194,65,12,${clamp(0.14 + c.w * 0.5, 0, 0.62)})`;
      else if (c.e > 0.10) fill = `rgba(30,58,95,${clamp(0.12 + c.e * 0.55, 0, 0.6)})`;
      else if (c.y > 0.38) fill = `rgba(201,162,39,${clamp(0.10 + c.y * 0.35, 0, 0.4)})`;
      if (fill) { ctx.fillStyle = fill; ctx.fillRect(c.gx * cw, c.gy * ch, cw + 0.5, ch + 0.5); }
    }
    // 2) 군집 테두리
    function drawBoxes(comps, color, dash) {
      comps.forEach((cp) => {
        const pad = Math.max(3, cw * 0.18);
        const x = cp.minx * cw - pad, y = cp.miny * ch - pad;
        const w = (cp.maxx - cp.minx + 1) * cw + pad * 2, h = (cp.maxy - cp.miny + 1) * ch + pad * 2;
        ctx.save();
        ctx.strokeStyle = color; ctx.lineWidth = Math.max(2.5, W / 240);
        if (dash) ctx.setLineDash([10, 7]);
        ctx.strokeRect(x, y, w, h);
        ctx.restore();
      });
    }
    // 흩어진 셀 박스는 하나로 묶어 표시
    function mergedBoxes(comps) {
      const boxes = comps.filter((c) => c.size >= 2).map((c) => ({ minx: c.minx, maxx: c.maxx, miny: c.miny, maxy: c.maxy, size: c.size }));
      if (!boxes.length && comps.length) { const c = comps[0]; boxes.push({ minx: c.minx, maxx: c.maxx, miny: c.miny, maxy: c.maxy, size: c.size }); }
      let changed = true;
      while (changed) {
        changed = false;
        for (let i = 0; i < boxes.length && !changed; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            const A = boxes[i], B = boxes[j];
            if (A.minx - 1 <= B.maxx && B.minx - 1 <= A.maxx && A.miny - 1 <= B.maxy && B.miny - 1 <= A.maxy) {
              A.minx = Math.min(A.minx, B.minx); A.maxx = Math.max(A.maxx, B.maxx);
              A.miny = Math.min(A.miny, B.miny); A.maxy = Math.max(A.maxy, B.maxy);
              A.size += B.size; boxes.splice(j, 1); changed = true; break;
            }
          }
        }
      }
      return boxes.sort((x, y) => y.size - x.size).slice(0, 4);
    }
    if (a.levels.mold >= 2) drawBoxes(mergedBoxes(a.comps.mold), '#7C2D12', false);
    if (a.levels.water >= 2) drawBoxes(mergedBoxes(a.comps.water), '#C2410C', false);
    if (a.levels.peel >= 2) drawBoxes(mergedBoxes(a.comps.peel), '#1E3A5F', true);
  }

  function renderPhotoResult() {
    const a = state.analysis;
    if (!a) return;
    const card = $('#result-card');
    card.hidden = false;
    $('#result-type').textContent = a.typeTitle;
    const sev = $('#result-sev');
    sev.className = 'sev sev-' + a.overall;
    $('#result-sev-num').textContent = a.overall;
    $('#result-summary').textContent = a.summary;

    const meta = [
      { k: 'mold', name: '곰팡이 의심 (어두운 점·군집)', cls: 'is-mold' },
      { k: 'water', name: '누수·물얼룩 의심 (황갈색 얼룩)', cls: 'is-water' },
      { k: 'peel', name: '들뜸·찢어짐 의심 (고대비 선·그림자)', cls: 'is-peel' },
      { k: 'yellow', name: '생활 변색 (노란 편차)', cls: 'is-yellow' }
    ];
    const wrap = $('#metric-list');
    wrap.innerHTML = '';
    meta.forEach((m) => {
      const r = a.ratios[m.k], lv = a.levels[m.k], sc = a.scores[m.k];
      const compCount = a.comps[m.k].length;
      const el = document.createElement('div');
      el.className = 'metric' + (lv <= 1 ? ' is-low' : '');
      const pctTxt = (r < 0.1 ? r.toFixed(2) : r.toFixed(1)) + '%';
      const unit = m.k === 'peel' ? '경계' : (m.k === 'yellow' ? '변색' : '점유');
      const compTxt = compCount ? (compCount > 9 ? ' · 군집 다수' : ' · 군집 ' + compCount + '곳') : '';
      el.innerHTML = `
        <div class="metric-top">
          <span class="metric-name">${m.name}</span>
          <span class="metric-val">Lv.${lv} · ${unit} ${pctTxt}${compTxt}</span>
        </div>
        <div class="bar ${m.cls}"><i style="width:${Math.max(3, sc)}%"></i></div>`;
      wrap.appendChild(el);
    });
    $('#legend').hidden = false;
  }

  function runAnalysis() {
    if (!state.srcCanvas) return;
    $('#stage-empty').hidden = true;
    $('#stage-badge').hidden = !state.isSample;
    $('#stage-badge').textContent = state.isSample ? '샘플 이미지' : '업로드 사진';
    state.analysis = analyzeCanvas(state.srcCanvas);
    state.currentRecord = null;
    resetAiForNewPhoto();
    drawStage(true);
    renderPhotoResult();
    updateFinal();
    updateReportSummary();
    toast('기기 안에서 분석을 마쳤습니다.');
  }

  /* ═══════════════ 증상 결합 최종 판단 ═══════════════ */
  function computeFinal(a, sym) {
    const L = a ? Object.assign({}, a.levels) : { mold: 0, water: 0, peel: 0, yellow: 0 };
    const w = { mold: L.mold || 0, water: L.water || 0, peel: L.peel || 0, yellow: L.yellow || 0 };

    if (sym.place === 'window' || sym.place === 'balcony') { if (sym.touch === 'damp') w.mold += 1; }
    if (sym.place === 'ceiling') { w.water += 1; }
    if (sym.touch === 'damp') w.mold += 1;
    if (sym.touch === 'lift') w.peel += 1;
    if (sym.touch === 'stain') w.water += 1;
    if (sym.touch === 'tear') w.peel += 1;

    Object.keys(w).forEach((k) => { w[k] = clamp(w[k], 1, 5); });

    let type = 'clean', title = '뚜렷한 이상 소견 없음', level = Math.max(w.mold, w.water, w.peel, w.yellow);
    if (w.water >= 3) { type = 'leak'; title = '누수·물얼룩 의심'; }
    else if (w.mold >= 3) { type = 'mold'; title = sym.touch === 'damp' ? '결로성 곰팡이 의심' : '곰팡이 의심'; }
    else if (sym.touch === 'tear' && w.peel >= 2) { type = 'tear'; title = '찢어짐·낙서 등 생활 손상'; level = Math.max(level, 2); }
    else if (w.peel >= 3) { type = 'peel'; title = '들뜸·박리 의심'; }
    else if (w.yellow >= 3) { type = 'yellow'; title = '생활 변색 의심'; }
    else if (level >= 2) { type = 'minor'; title = '경미한 이상 가능성'; }
    else { type = 'clean'; title = '뚜렷한 이상 소견 없음'; level = 1; }
    if (type !== 'clean' && type !== 'minor') level = clamp(level, 2, 5);

    const prios = [];
    if (type === 'leak' || w.water >= 3) {
      prios.push({ urgent: true, text: '<b>비·물 사용 후 얼룩이 번지는지</b> 확인하고, 천장·윗벽이면 관리사무소나 누수 탐지 전문가에게 <b>누수 여부부터 점검</b>을 받으세요.' });
    }
    if (type === 'mold' || w.mold >= 3) {
      if (sym.touch === 'damp' || sym.place === 'window' || sym.place === 'balcony') {
        prios.push({ urgent: true, text: '결로가 의심됩니다. <b>환기·제습</b>을 늘리고 겨울철 벽면 결로·단열 상태를 점검하세요.' });
      }
      prios.push({ text: '곰팡이 부위는 전용 제거제로 닦아낸 뒤 <b>충분히 건조(1~2주)</b>하고, 재발 방지를 위해 항균 초배·단열 보강을 검토하세요.' });
    }
    if (type === 'peel' || w.peel >= 3) {
      prios.push({ text: '들뜸·균열 부위는 바탕이 젖었거나 접착 불량일 수 있어, 원인(습기·누수) 확인 후 <b>해당 면 전체 재시공</b>이 깔끔합니다.' });
    }
    if (type === 'tear') {
      prios.push({ text: '찢어짐·낙서는 원인이 분명한 손상입니다. 동일 벽지 여분이 있으면 <b>포인트 보수(3~10만 원)</b>, 없으면 면갈이·방 1칸 재시공을 검토하세요.' });
    }
    if (type === 'yellow') {
      prios.push({ text: '변색은 오래된 벽지의 생활 변색일 수 있습니다. <b>오염된 면만 부분 도배</b>하거나 전체 도배 주기를 점검해 보세요.' });
    }
    if (type === 'minor') {
      prios.push({ text: '현재 사진상 뚜렷한 패턴은 약합니다. 같은 위치를 <b>같은 조명으로 한 달 뒤 다시 촬영</b>해 변화를 비교해 보세요.' });
    }
    if (type === 'clean') {
      prios.push({ text: '현재 사진상 뚜렷한 이상 패턴이 보이지 않습니다. <b>3~6개월마다 같은 위치를 같은 조명으로</b> 다시 찍어 비교해 보세요.' });
    }
    if (['leak', 'mold', 'peel'].includes(type)) {
      prios.push({ text: '도배 전에 <b>원인(누수·결로)</b>을 먼저 해결하지 않으면 수개월 안에 재발하기 쉽습니다.' });
    }
    if (sym.tenure === 'moveout') {
      prios.push({ text: '퇴실 전 <b>사진·날짜·영상</b>을 남기고, 임대인에게 상태를 문자로 공유해 두세요.' });
    } else if (sym.tenure === 'movein') {
      prios.push({ text: '입주 전 발견된 하자는 <b>입주 전 보수·도배 요청</b>을 문자로 남겨 두세요.' });
    } else if (sym.tenure === 'own') {
      prios.push({ text: '시공 전 <b>현장 실측 견적 2곳 이상</b>을 비교해 보세요.' });
    }

    const restore = {
      moveout: '퇴실 전 원상복구 참고: 노후·결로·누수는 임대인과 협의 대상이고, 낙서·반려동물·고의 훼손은 임차인 부담이 될 수 있습니다. 통상의 손모는 감가상각을 넘는 부분만 원상복구 대상입니다(법적 판단 아님).',
      movein: '입주 전 참고: 결로·누수 등 건물 하자는 임대인의 보수 영역입니다. 발견 하자를 사진과 함께 문자로 남겨 보수 범위를 확인하세요(법적 판단 아님).',
      own: '자가 참고: 견적서에 곰팡이 제거·건조·항균 초배·철거·부가세 포함 여부를 확인하고, 결로가 반복되면 단열 보강을 함께 검토하세요.',
      none: ''
    }[sym.tenure || 'none'];

    const houseon = (['mold', 'leak'].includes(type) || (a && a.levels.mold >= 2)) &&
      (sym.touch === 'damp' || sym.place === 'window' || sym.place === 'balcony' || (type === 'mold'));
    const missing = ['place', 'touch', 'tenure'].filter((k) => !sym[k]).length;

    return { type, title, level, w, prios, restore, houseon, missing };
  }

  function updateFinal() {
    if (!state.analysis) { $('#final-box').hidden = true; updateHouseonCta(); return; }
    const f = computeFinal(state.analysis, state.symptoms);
    state.final = f;
    const box = $('#final-box');
    box.hidden = false;
    $('#final-title').textContent = f.title;
    $('#final-desc').textContent = buildFinalDesc(f);
    const list = $('#prio-list');
    list.innerHTML = '';
    f.prios.forEach((p) => {
      const li = document.createElement('li');
      if (p.urgent) li.className = 'urgent';
      const sp = document.createElement('span');
      sp.innerHTML = p.text;
      li.appendChild(sp);
      list.appendChild(li);
    });
    const rl = $('#restore-line');
    if (f.restore) { rl.hidden = false; rl.textContent = f.restore; } else { rl.hidden = true; rl.textContent = ''; }
    $('#final-hint').textContent = f.missing > 0 ? `현장 정보 ${f.missing}개를 더 고르면 조치 순서가 더 구체해집니다.` : '사진 분석 + 현장 선택을 합친 참고 결과입니다. 확정 진단은 현장 점검이 필요합니다.';
    updateHouseonCta();
  }
  function buildFinalDesc(f) {
    const parts = [];
    const sym = state.symptoms;
    const placeTxt = PLACE_TXT[sym.place];
    const touchTxt = TOUCH_TXT[sym.touch];
    if (placeTxt || touchTxt) parts.push([placeTxt, touchTxt].filter(Boolean).join(' · ') + (f.level ? ` → 종합 심각도 ${f.level}/5` : ''));
    if (!parts.length) return `사진 기준 종합 심각도 ${f.level}/5`;
    return parts.join(' ');
  }

  /* ═══════════════ 임대인 전달 문자 · 하우스온 CTA ═══════════════ */
  function todayDot(d) {
    const t = d || new Date();
    const p = (x) => String(x).padStart(2, '0');
    return `${t.getFullYear()}.${p(t.getMonth() + 1)}.${p(t.getDate())}.`;
  }

  function findingLine(f) {
    const lv = f.level;
    if (f.type === 'leak') return `사진 점검상 누수·물얼룩 의심(심각도 ${lv}/5) — 누수·결로 가능성이 있어 현장 확인이 필요해 보입니다.`;
    if (f.type === 'mold') {
      const kind = state.symptoms.touch === 'damp' ? '결로성 곰팡이' : '곰팡이';
      return `사진 점검상 ${kind} 의심(심각도 ${lv}/5) — 누수·결로 가능성이 있어 현장 확인이 필요해 보입니다.`;
    }
    if (f.type === 'peel') return `사진 점검상 벽지 들뜸·박리 의심(심각도 ${lv}/5) — 습기·누수 원인 확인이 필요해 보입니다.`;
    if (f.type === 'tear') return `벽지 찢어짐 등 생활 손상 흔적(심각도 ${lv}/5)이 확인됩니다.`;
    if (f.type === 'yellow') return `사진 점검상 생활 변색 의심(심각도 ${lv}/5)이 보입니다.`;
    if (f.type === 'minor') return `사진 점검상 경미한 이상 가능성(심각도 ${lv}/5)이 있어 함께 확인 부탁드립니다.`;
    return `사진 점검상 뚜렷한 이상 소견은 없었습니다(심각도 ${lv}/5). 다만 현장 확인을 함께 부탁드립니다.`;
  }

  // 진단에 맞는 참고 시세 (곰팡이·누수인데 단순 도배가 선택돼 있으면 곰팡이 제거 포함 범위로 계산)
  function refCostForDiagnosis(f) {
    const sel = Object.assign({}, state.cost);
    if (f && (f.type === 'mold' || f.type === 'leak') && sel.state === 'simple') sel.state = 'mold';
    const c = computeCost(sel);
    return { c, sel };
  }

  function buildLandlordMessage() {
    const a = state.analysis;
    if (!a) return '';
    const f = state.final || computeFinal(a, state.symptoms);
    const sym = state.symptoms;
    const place = PLACE_TXT[sym.place] || '위치 미선택';
    const touch = TOUCH_TXT[sym.touch] || '상태 미선택';
    const { c } = refCostForDiagnosis(f);
    const costTxt = `${fmtWon(c.min)}~${fmtWon(c.max)} (${c.area.label}·${c.paperLabel}·${c.stateDef.label} 포함, 공개 시세 참고)`;
    const lines = [
      `안녕하세요, 집주인님. 임차인입니다. 오늘(${todayDot()}) 벽지 상태를 확인하다 아래 하자를 발견해 연락드립니다.`,
      `· 위치·증상: ${place} / ${touch}`,
      `· 소견: ${findingLine(f)}`
    ];
    // Gemini AI 정밀 판독 결과가 있고 반영 토글이 켜져 있으면 AI 소견 줄을 추가
    if (state.aiResult && state.aiIncludeInLandlord) {
      lines.push(`· AI 정밀 소견: ${buildAiLandlordLine()}`);
    }
    lines.push(`· 참고 시세: ${costTxt}`);
    lines.push(`현장 확인 후 보수 일정을 함께 정하고 싶습니다. 편하실 때 연락 주세요. 감사합니다.`);
    return lines.join('\n');
  }

  function buildHouseonSms() {
    const a = state.analysis;
    const f = state.final || (a ? computeFinal(a, state.symptoms) : null);
    const parts = ['[하우스온 견적 문의]'];
    if (a && f) {
      const sym = state.symptoms;
      const where = [PLACE_TXT[sym.place], TOUCH_TXT[sym.touch]].filter(Boolean).join('·');
      parts.push(`벽지 검사기 결과 ${f.title}(심각도 ${f.level}/5)`);
      if (where) parts.push(where);
      const { c } = refCostForDiagnosis(f);
      parts.push(`참고 시세 ${fmtWon(c.min)}~${fmtWon(c.max)}`);
    }
    parts.push('사진 보내드리고 무료 견적 부탁드립니다.');
    return parts.join(' · ');
  }

  function isHouseonHot() {
    const a = state.analysis, f = state.final;
    if (!a || !f) return false;
    return f.type === 'mold' || f.type === 'leak' || f.houseon || state.symptoms.touch === 'damp' ||
      a.levels.mold >= 2 || a.levels.water >= 2 ||
      !!(state.aiResult && state.aiResult.houseOnRecommended);
  }

  function updateHouseonCta() {
    const hot = isHouseonHot();
    $$('.houseon-cta').forEach((c) => c.classList.toggle('is-hot', hot));
    $$('.houseon-cta .hc-hot').forEach((el) => { el.hidden = !hot; });
    const smsBody = buildHouseonSms();
    $$('.hc-sms').forEach((a) => a.setAttribute('href', 'sms:' + HOUSEON_PHONE + '?body=' + encodeURIComponent(smsBody)));
    const card = $('#landlord-card');
    const msg = state.analysis ? buildLandlordMessage() : '';
    if (card) card.hidden = !state.analysis;
    const msgEl = $('#landlord-msg');
    if (msgEl) msgEl.textContent = msg;
    const note = $('#landlord-note');
    if (note) {
      note.textContent = state.symptoms.tenure === 'own'
        ? '자가 거주라면 이 초안 대신 위 하우스온 견적으로 바로 이어가세요. 이 초안은 참고용이며 법적 판단을 대신하지 않습니다.'
        : '하자 통보 기록으로 남겨 두면 원상복구 분쟁 시 도움이 됩니다. 이 초안은 참고용이며 법적 판단을 대신하지 않습니다.';
    }
  }

  async function copyText(text, okMsg) {
    if (!text) { toast('복사할 내용이 없습니다.'); return false; }
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        toast(okMsg);
        return true;
      }
    } catch (e) { /* 아래 대체 방식으로 */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.left = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus(); ta.select(); ta.setSelectionRange(0, ta.value.length);
      const ok = document.execCommand('copy');
      ta.remove();
      if (ok) { toast(okMsg); return true; }
    } catch (e) { /* 실패 안내 */ }
    toast('복사하지 못했습니다. 내용을 길게 눌러 직접 복사해 주세요.');
    return false;
  }

  /* ═══════════════ ✨ Gemini 비전 AI 정밀 판독 (선택 · 본인 API 키) ═══════════════ */
  const AI_ERR_LABEL = {
    key: '키 오류(API 키가 올바르지 않음)',
    rate: '무료 사용 한도 초과(429)',
    notfound: '모델 없음(404)',
    server: 'Gemini 서버 오류',
    network: '네트워크 오류',
    parse: '응답 JSON 해석 실패',
    blocked: '안전 정책으로 응답 차단',
    unknown: '알 수 없는 오류'
  };

  const AI_DEMO_CASES = {
    mold: {
      primaryType: '곰팡이', isShadowOrLightingArtifact: false, severity: 4, confidence: 86,
      summary: '창틀·모서리 주변에 검은 회녹색 점들이 불규칙하게 모여 있는 것이 뚜렷해 곰팡이 흔적으로 보입니다. 표면이 습기에 오래 노출된 흔적이 함께 보여 결로·누수 점검이 필요합니다.',
      differentiationReason: '어두운 부분이 선이나 사물 윤곽이 아닌 불규칙한 점·군집 형태이고 벽지 이음매를 따라 퍼져 있어, 단순 그림자나 벽지 무늬와 구분됩니다.',
      recommendedActions: ['환기를 늘리고 제습으로 표면 습기를 줄이세요.', '전용 제거제로 닦은 뒤 충분히 건조(1~2주)하세요.', '재발 방지를 위해 항균 초배·단열 보강을 검토하세요.'],
      houseOnRecommended: true
    },
    shadow: {
      primaryType: '그림자·정상', isShadowOrLightingArtifact: true, severity: 1, confidence: 88,
      summary: '사진에서 어둡게 보이는 부분은 가구·조명 방향에 따른 그림자로 판단됩니다. 벽면 자체의 곰팡이·누수 흔적은 뚜렷하지 않습니다.',
      differentiationReason: '어두운 영역의 경계가 부드럽고 조명 방향과 일치하며, 점·군집 모양이나 황갈색 테두리가 보이지 않아 실제 하자로 보기 어렵습니다.',
      recommendedActions: ['같은 위치를 밝은 조명에서 정면으로 다시 촬영해 비교하세요.', '그림자를 만드는 물체를 치우고 한 번 더 확인하세요.'],
      houseOnRecommended: false
    },
    water: {
      primaryType: '누수', isShadowOrLightingArtifact: false, severity: 4, confidence: 82,
      summary: '황갈색 얼룩에 짙은 테두리와 아래로 흐른 자국이 보여 물에 의한 얼룩(누수·배관 누설) 가능성이 높습니다. 천장·윗벽 쪽 원인 점검이 필요합니다.',
      differentiationReason: '반복 무늬가 아닌 불규칙한 황갈색 번짐과 짙은 경계선, 아래로 번진 흔적이 있어 생활 변색·무늬와 구분됩니다.',
      recommendedActions: ['비·물 사용 후 얼룩이 번지는지 확인하세요.', '천장·윗벽이면 관리사무소나 누수 탐지 전문가에게 점검을 의뢰하세요.', '원인을 해결하기 전에는 도배를 미루세요.'],
      houseOnRecommended: true
    },
    peel: {
      primaryType: '들뜸·찢어짐', isShadowOrLightingArtifact: false, severity: 3, confidence: 79,
      summary: '벽지가 대각선으로 들려 밝은 뒷면과 접힘선이 보이고 균열이 함께 있습니다. 바탕이 젖었거나 접착이 떨어진 들뜸·찢어짐으로 보입니다.',
      differentiationReason: '부드러운 그림자와 달리 들린 밝은 뒷면과 어두운 그림자가 나란히 있고, 선 모양이 불규칙하게 끊겨 실제 벽지 들뜸으로 구분됩니다.',
      recommendedActions: ['원인(습기·누수)을 먼저 확인하세요.', '해당 면 전체 재시공이 깔끔하며, 동일 벽지 여분이 있으면 포인트 보수를 검토하세요.'],
      houseOnRecommended: true
    }
  };

  function getStoredAiKey() {
    try { return (localStorage.getItem(GEMINI_KEY_STORE) || '').trim(); } catch (e) { return ''; }
  }
  function getAiKey() {
    const el = $('#ai-key-input');
    const v = el ? el.value.trim() : '';
    return v || getStoredAiKey();
  }
  function maskKey(k) {
    if (!k) return '';
    if (k.length <= 8) return '•'.repeat(k.length);
    return k.slice(0, 4) + '…' + k.slice(-4);
  }
  function refreshAiKeyStatus() {
    const st = $('#ai-key-status');
    const saved = getStoredAiKey();
    if (st) {
      st.textContent = saved ? '저장됨 · ' + maskKey(saved) : '저장된 키 없음';
      st.classList.toggle('is-saved', !!saved);
    }
    const inp = $('#ai-key-input');
    if (inp && saved && document.activeElement !== inp) inp.value = saved;
  }
  function saveAiKey() {
    const inp = $('#ai-key-input');
    const v = inp ? inp.value.trim() : '';
    if (!v) { toast('저장할 API 키를 입력해 주세요.'); return false; }
    try { localStorage.setItem(GEMINI_KEY_STORE, v); } catch (e) { toast('이 브라우저에 키를 저장하지 못했습니다.'); return false; }
    refreshAiKeyStatus();
    setAiStatus('API 키를 이 브라우저에 저장했습니다. 이제 「✨ Gemini AI 정밀 판독」을 누를 수 있어요.');
    toast('Gemini API 키를 이 브라우저에 저장했습니다.');
    return true;
  }
  function clearAiKey() {
    try { localStorage.removeItem(GEMINI_KEY_STORE); } catch (e) {}
    const inp = $('#ai-key-input'); if (inp) inp.value = '';
    refreshAiKeyStatus();
    setAiStatus('저장된 API 키를 삭제했습니다.');
    toast('저장된 Gemini API 키를 삭제했습니다.');
  }
  function setAiStatus(msg) { const el = $('#ai-status'); if (el) el.textContent = msg || ''; }

  // 사진을 최대 1024px JPEG(quality 0.82)로 축소해 dataURL(base64) 반환 — 샘플 캔버스도 동일하게 변환됩니다.
  function aiImagePayload() {
    const src = state.srcCanvas;
    if (!src) return null;
    const maxSide = 1024;
    const scale = Math.min(1, maxSide / Math.max(src.width, src.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(src.width * scale));
    c.height = Math.max(1, Math.round(src.height * scale));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0, c.width, c.height);
    const dataUrl = c.toDataURL('image/jpeg', 0.82);
    return { mimeType: 'image/jpeg', data: dataUrl.split(',')[1] || '', dataUrl: dataUrl, width: c.width, height: c.height };
  }

  function buildAiPrompt() {
    const a = state.analysis;
    const sym = state.symptoms;
    let ctxLine = '기기 안 1차 분석(색상·패턴 휴리스틱, 참고용): 없음';
    if (a) {
      ctxLine = '기기 안 1차 분석(색상·패턴 휴리스틱, 참고용 · 오류 가능): 대표 유형 "' + a.typeTitle + '", 종합 심각도 ' + a.overall + '/5 · 곰팡이 Lv.' + a.levels.mold + ', 누수·물얼룩 Lv.' + a.levels.water + ', 들뜸·찢어짐 Lv.' + a.levels.peel + ', 생활 변색 Lv.' + a.levels.yellow;
    }
    const symLine = [
      PLACE_TXT[sym.place] ? '위치 ' + PLACE_TXT[sym.place] : '',
      TOUCH_TXT[sym.touch] ? '촉감·상태 ' + TOUCH_TXT[sym.touch] : ''
    ].filter(Boolean).join(' / ') || '없음';
    return [
      '너는 한국 벽지·주거 하자 사진을 판독하는 비전 분석가다. 첨부한 벽지 사진을 자세히 보고 아래 JSON 스키마로만 답하라.',
      '가장 중요한 구분: 사진의 어둡거나 변색된 부분이 (a) 그림자·어두운 조명·벽지 무늬·단순 오염·가구나 사물 그림자 같은 정상 요인인지, (b) 실제 곰팡이·결로·누수 물얼룩·들뜸/찢어짐 같은 하자인지 구분하라.',
      '판단 시 주의:',
      '- 그림자는 물체·조명 방향과 일치하는 부드러운 경계, 반복되는 무늬(패턴·도트), 선명한 사물 윤곽이면 하자로 단정하지 마라.',
      '- 곰팡이는 불규칙한 점·군집, 검은/녹회색 번짐, 벽지 이음매·창틀·모서리 주변에 생기는 경향을 근거로 판단하라.',
      '- 누수·물얼룩은 황갈색 번짐과 짙은 테두리, 아래로 흐른 자국, 천장·배관 주변 위치를 근거로 판단하라.',
      '- 결로는 창가·외벽·베란다 인접 부위의 습기·물방울·검은 곰팡이 동반 여부로 판단하라.',
      '- 들뜸·찢어짐은 접힘·들린 밝은 뒷면, 균열·찢김 선이 실제로 보일 때만 판단하라.',
      '- 확실하지 않으면 confidence를 낮추고 summary에 불확실성을 밝혀라. 과장하지 마라.',
      ctxLine,
      '현장 입력(사용자 선택, 없을 수 있음): ' + symLine,
      '반드시 아래 키를 가진 JSON 객체 하나만 출력하라(설명·마크다운·코드블록 금지):',
      '{',
      '  "primaryType": "곰팡이" | "결로" | "누수" | "들뜸·찢어짐" | "생활 변색" | "그림자·정상" 중 하나,',
      '  "isShadowOrLightingArtifact": true 또는 false (그림자·조명 때문에 하자로 오진했을 가능성이 높으면 true),',
      '  "severity": 1~5 정수 (1=특이 없음, 5=심각),',
      '  "confidence": 0~100 정수 (판독 신뢰도),',
      '  "summary": "한국어 2~3문장 핵심 소견",',
      '  "differentiationReason": "그림자·얼룩·무늬와 구분한 근거 1~2문장",',
      '  "recommendedActions": ["권장 조치 2~4개, 각 1문장"],',
      '  "houseOnRecommended": true 또는 false (곰팡이·결로·누수·들뜸으로 전문 제거·시공 점검이 권장되면 true)',
      '}'
    ].join('\n');
  }

  function parseAiJson(text) {
    if (!text) return null;
    let t = String(text).trim();
    t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    try { return JSON.parse(t); } catch (e) { /* 아래에서 중괄호 구간 추출 */ }
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try { return JSON.parse(t.slice(a, b + 1)); } catch (e2) { /* 해석 실패 */ }
    }
    return null;
  }

  function normalizeAiResult(obj) {
    if (!obj || typeof obj !== 'object') return null;
    const rawType = String(obj.primaryType == null ? '' : obj.primaryType).trim();
    let primaryType = AI_TYPES.find((t) => t === rawType) || '';
    if (!primaryType) {
      if (/그림자|정상|조명/.test(rawType)) primaryType = '그림자·정상';
      else if (/곰팡이/.test(rawType)) primaryType = '곰팡이';
      else if (/결로/.test(rawType)) primaryType = '결로';
      else if (/누수|물얼룩/.test(rawType)) primaryType = '누수';
      else if (/들뜸|찢/.test(rawType)) primaryType = '들뜸·찢어짐';
      else if (/변색/.test(rawType)) primaryType = '생활 변색';
      else return null;
    }
    const toBool = (v) => v === true || v === 'true' || v === 1 || v === '1' || v === 'yes';
    const sevNum = Number(obj.severity), confNum = Number(obj.confidence);
    const severity = Number.isFinite(sevNum) ? clamp(Math.round(sevNum), 1, 5) : 1;
    const confidence = Number.isFinite(confNum) ? clamp(Math.round(confNum), 0, 100) : 50;
    let actions = Array.isArray(obj.recommendedActions) ? obj.recommendedActions : (obj.recommendedActions ? [obj.recommendedActions] : []);
    actions = actions.map((s) => String(s == null ? '' : s).trim()).filter(Boolean).slice(0, 4);
    const isShadow = toBool(obj.isShadowOrLightingArtifact) || primaryType === '그림자·정상';
    if (actions.length < 2) {
      const extra = isShadow
        ? ['같은 위치를 밝은 조명에서 정면으로 다시 촬영해 비교해 보세요.', '시간이 지나며 색·번짐이 변하는지 주기적으로 확인하세요.']
        : ['현장에서 촉감·냄새·물자국 번짐을 직접 확인해 보세요.', '원인(누수·결로)이 의심되면 전문가 현장 점검을 받아 보세요.'];
      actions = actions.concat(extra).slice(0, 4);
    }
    return {
      primaryType,
      isShadowOrLightingArtifact: isShadow,
      severity,
      confidence,
      summary: String(obj.summary == null ? '' : obj.summary).trim().slice(0, 600) || '소견 요약이 비어 있습니다.',
      differentiationReason: String(obj.differentiationReason == null ? '' : obj.differentiationReason).trim().slice(0, 400) || '구분 근거가 비어 있습니다.',
      recommendedActions: actions,
      houseOnRecommended: primaryType === '그림자·정상' ? false : toBool(obj.houseOnRecommended)
    };
  }

  function classifyGeminiError(status, msg) {
    const m = String(msg || '');
    if (status === 401 || status === 403 || /API_KEY_INVALID|API key not valid|API key expired|invalid.*api key/i.test(m)) return 'key';
    if (status === 429 || /quota|rate limit|RESOURCE_EXHAUSTED/i.test(m)) return 'rate';
    if (status === 404 || /not found|is not supported|no longer|deprecated/i.test(m)) return 'notfound';
    if (status >= 500) return 'server';
    if (status === 400 && /model/i.test(m)) return 'notfound';
    return 'unknown';
  }

  function aiFailReason(trace) {
    if (!trace || !trace.length) return '사용할 수 있는 Gemini 모델이 없습니다.';
    const kinds = [];
    trace.forEach((t) => { if (kinds.indexOf(t.kind) < 0) kinds.push(t.kind); });
    const labels = kinds.map((k) => AI_ERR_LABEL[k] || k);
    let hint = '';
    if (kinds.indexOf('key') >= 0) hint = ' 설정에서 API 키를 확인해 주세요.';
    else if (kinds.indexOf('rate') >= 0) hint = ' 잠시 후(또는 내일) 다시 시도해 주세요.';
    else if (kinds.indexOf('network') >= 0) hint = ' 인터넷 연결을 확인해 주세요.';
    else if (kinds.indexOf('notfound') >= 0) hint = ' 잠시 후 다시 시도해 주세요.';
    return '모든 모델 시도 실패 — ' + labels.join(' · ') + '.' + hint;
  }

  // 모델 체인을 순서대로 시도: 429/404/네트워크/JSON 해석 실패면 다음 모델로 자동 폴백
  async function geminiVisionJudge(apiKey, payload, onStep) {
    const prompt = buildAiPrompt();
    const trace = [];
    for (let i = 0; i < GEMINI_MODELS.length; i++) {
      const model = GEMINI_MODELS[i];
      if (onStep) onStep(model, i, trace.slice());
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(apiKey);
      let res;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [
              { text: prompt },
              { inlineData: { mimeType: payload.mimeType, data: payload.data } }
            ] }],
            generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
          })
        });
      } catch (netErr) {
        trace.push({ model, kind: 'network', status: 0, detail: '네트워크 오류' });
        continue;
      }
      if (!res.ok) {
        let emsg = '';
        try { const ej = await res.json(); emsg = (ej && ej.error && ej.error.message) || ''; } catch (e) { /* 본문 없음 */ }
        const kind = classifyGeminiError(res.status, emsg);
        trace.push({ model, kind, status: res.status, detail: emsg || ('HTTP ' + res.status) });
        if (kind === 'key' || kind === 'unknown') break;
        continue;
      }
      let data = null;
      try { data = await res.json(); } catch (e) { trace.push({ model, kind: 'parse', status: res.status, detail: '응답 본문 해석 실패' }); continue; }
      const cand = data && data.candidates && data.candidates[0];
      const parts = (cand && cand.content && cand.content.parts) || [];
      const text = parts.map((p) => (p && p.text) || '').join('');
      const parsed = parseAiJson(text);
      const norm = parsed ? normalizeAiResult(parsed) : null;
      if (!norm) {
        const blocked = !!(data && data.promptFeedback && data.promptFeedback.blockReason);
        trace.push({ model, kind: blocked ? 'blocked' : 'parse', status: res.status, detail: blocked ? String(data.promptFeedback.blockReason) : 'JSON 형식이 아님' });
        continue;
      }
      trace.push({ model, kind: 'ok', status: res.status });
      return { result: norm, model, trace };
    }
    const err = new Error(aiFailReason(trace));
    err.trace = trace;
    throw err;
  }

  function resetAiForNewPhoto() {
    state.aiResult = null; state.aiDemo = false; state.aiError = null; state.aiTrace = []; state.aiModel = '';
    const box = $('#ai-result'); if (box) box.hidden = true;
    const err = $('#ai-error'); if (err) err.hidden = true;
    const sc = $('#ai-demo-scenarios'); if (sc) sc.hidden = true;
    setAiStatus('새 사진이 준비되었습니다. 「✨ Gemini AI 정밀 판독」으로 그림자·곰팡이·누수를 구분한 소견을 받아 보세요. (키가 없으면 예시 결과 보기)');
    updateLandlordAiToggle();
  }

  function updateLandlordAiToggle() {
    const wrap = $('#landlord-ai-toggle-wrap');
    const r = state.aiResult;
    if (!wrap) return;
    wrap.hidden = !r || !state.analysis;
    const cb = $('#landlord-ai-toggle');
    if (cb) cb.checked = !!state.aiIncludeInLandlord;
    const lb = $('#landlord-ai-label');
    if (lb && r) {
      lb.textContent = (r.demo ? '예시 · ' : r.model + ' · ') + r.primaryType + (r.isShadowOrLightingArtifact ? ' (그림자 오진 주의)' : ' · 심각도 ' + r.severity + '/5');
    }
  }

  function buildAiLandlordLine() {
    const r = state.aiResult;
    if (!r) return '';
    const tag = r.demo ? '예시(Gemini 모의)' : 'Gemini ' + r.model;
    const shadowNote = r.isShadowOrLightingArtifact ? ' · 그림자 오진 주의' : '';
    const summary = String(r.summary || '').replace(/\s+/g, ' ').trim();
    return r.primaryType + '(심각도 ' + r.severity + '/5, 신뢰도 ' + r.confidence + '%' + shadowNote + ') — ' + summary + ' [' + tag + ']';
  }

  function renderAiError() {
    const box = $('#ai-error'); if (!box) return;
    if (!state.aiError) { box.hidden = true; return; }
    const trace = state.aiError.trace || [];
    const parts = trace.map((t) => t.model.replace('gemini-', '') + ': ' + (AI_ERR_LABEL[t.kind] || t.kind));
    $('#ai-error-msg').textContent = state.aiError.message + (parts.length ? ' [' + parts.join(' / ') + ']' : '');
    box.hidden = false;
  }

  function renderAiResult() {
    const r = state.aiResult;
    const box = $('#ai-result');
    if (!box) return;
    if (!r) { box.hidden = true; updateLandlordAiToggle(); return; }
    box.hidden = false;
    const modelBadge = $('#ai-model-badge');
    modelBadge.textContent = r.demo ? '예시 · ' + r.model + ' 모의' : r.model;
    modelBadge.className = 'ai-badge ai-model' + (!r.demo && r.model !== GEMINI_MODELS[0] ? ' is-fallback' : '');
    $('#ai-example-badge').hidden = !r.demo;
    const isShadow = !!r.isShadowOrLightingArtifact;
    $('#ai-shadow-badge').hidden = !isShadow;
    $('#ai-real-badge').hidden = isShadow;
    const typeEl = $('#ai-type');
    typeEl.textContent = r.primaryType;
    typeEl.className = 'ai-type' + (isShadow ? ' is-ok' : ' is-warn');
    $('#ai-severity').textContent = String(r.severity);
    $('#ai-confidence').textContent = String(r.confidence);
    $('#ai-summary').textContent = r.summary;
    $('#ai-reason').textContent = r.differentiationReason;
    const list = $('#ai-action-list');
    list.innerHTML = '';
    r.recommendedActions.forEach((t) => { const li = document.createElement('li'); li.textContent = t; list.appendChild(li); });
    $('#ai-houseon-note').hidden = !r.houseOnRecommended;
    $('#ai-example-note').hidden = !r.demo;

    // 기기 안 1차 분석 vs Gemini AI 정밀 소견 비교 줄
    const a = state.analysis;
    $('#ai-cmp-device').textContent = a ? (a.typeTitle + ' · Lv.' + a.overall + '/5') : '기기 안 분석 없음';
    $('#ai-cmp-ai').textContent = r.primaryType + ' · 심각도 ' + r.severity + '/5' + (isShadow ? ' · 그림자 오진 주의' : '');
    let note = '';
    if (!a) {
      note = '사진을 먼저 선택하면 기기 안 1차 분석과 나란히 비교해 드립니다.';
    } else {
      const deviceFlag = a.dominant !== 'clean' && a.overall >= 2;
      const aiFlag = !isShadow && r.severity >= 2;
      if (isShadow && deviceFlag) note = '기기 안 분석은 그림자·어두운 무늬를 하자로 오인할 수 있습니다. AI는 그림자·조명으로 판단했습니다.';
      else if (deviceFlag && aiFlag) note = '기기 안 1차 분석과 Gemini AI 소견 방향이 일치합니다.';
      else if (!deviceFlag && !aiFlag) note = '두 결과 모두 뚜렷한 하자 신호가 적다는 방향으로 일치합니다.';
      else note = '기기 안 1차 분석과 AI 소견이 다릅니다. 그림자·조명 조건을 바꿔 다시 촬영하거나 현장 확인을 권합니다.';
    }
    $('#ai-cmp-note').textContent = note;

    updateLandlordAiToggle();
    updateHouseonCta();
    updateReportSummary();
  }

  function defaultDemoCase() {
    if (state.isSample && state.sampleKey) {
      const m = { mold: 'mold', water: 'water', peel: 'peel', clean: 'shadow' };
      if (m[state.sampleKey]) return m[state.sampleKey];
    }
    const d = state.analysis && state.analysis.dominant;
    const m2 = { mold: 'mold', water: 'water', peel: 'peel', yellow: 'shadow', clean: 'shadow' };
    return (d && m2[d]) || 'shadow';
  }

  function runAiDemo(key) {
    const k = AI_DEMO_CASES[key] ? key : defaultDemoCase();
    const c = AI_DEMO_CASES[k];
    if (!c) return;
    state.aiDemo = true;
    state.aiError = null;
    state.aiTrace = [];
    state.aiModel = GEMINI_MODELS[0];
    state.aiResult = Object.assign({}, c, { model: GEMINI_MODELS[0], demo: true, trace: [], at: new Date().toISOString(), demoCase: k });
    const err = $('#ai-error'); if (err) err.hidden = true;
    renderAiResult();
    const sc = $('#ai-demo-scenarios'); if (sc) sc.hidden = false;
    $$('#ai-demo-scenarios .chip').forEach((b) => b.classList.toggle('active', b.dataset.demo === k));
    setAiStatus('예시 결과입니다 — 실제 Gemini API 호출이 아닙니다. 키를 넣고 「✨ Gemini AI 정밀 판독」을 누르면 실제 판독을 받습니다.');
    toast('AI 판독 결과 예시를 표시했습니다. (실제 호출 아님)');
  }

  async function runAiJudgment() {
    if (state.aiLoading) return;
    if (!state.srcCanvas) {
      toast('먼저 사진을 찍거나 샘플을 골라 주세요.');
      setAiStatus('사진을 먼저 찍거나 샘플을 선택해 주세요. 기기 안 1차 분석은 사진 없이도 동작합니다.');
      return;
    }
    const key = getAiKey();
    if (!key) {
      const d = $('#ai-settings'); if (d) d.open = true;
      const inp = $('#ai-key-input'); if (inp) inp.focus();
      setAiStatus('Gemini API 키가 없습니다. 「AI 정밀 판독 설정」에 키를 넣고 저장해 주세요. 키 없이 보려면 「AI 판독 결과 예시 보기」를 누르세요.');
      toast('Gemini API 키를 먼저 넣어 주세요. (키 없이도 기본 분석·예시 결과 가능)');
      return;
    }
    // 입력창에 새로 넣은 키는 이 브라우저(localStorage)에만 저장
    if (key !== getStoredAiKey()) {
      try { localStorage.setItem(GEMINI_KEY_STORE, key); refreshAiKeyStatus(); } catch (e) { /* 저장 실패해도 이번 호출은 진행 */ }
    }
    state.aiLoading = true;
    state.aiError = null;
    state.aiDemo = false;
    const errBox = $('#ai-error'); if (errBox) errBox.hidden = true;
    const sc = $('#ai-demo-scenarios'); if (sc) sc.hidden = true;
    const btn = $('#btn-ai-run');
    if (btn) { btn.disabled = true; btn.textContent = '✨ Gemini AI 판독 중…'; }
    const payload = aiImagePayload();
    setAiStatus(GEMINI_MODELS[0] + '에 요청 중… (전송 이미지 ' + payload.width + '×' + payload.height + ' JPEG)');
    try {
      const out = await geminiVisionJudge(key, payload, (model, idx) => {
        if (idx > 0) setAiStatus('앞 모델 실패 → ' + model + '로 자동 폴백 시도 중…');
      });
      state.aiResult = Object.assign({}, out.result, { model: out.model, demo: false, trace: out.trace, at: new Date().toISOString() });
      state.aiModel = out.model;
      state.aiTrace = out.trace;
      renderAiResult();
      setAiStatus('✓ ' + out.model + ' 판독 완료' + (out.trace.length > 1 ? ' · 앞 모델 실패로 ' + (out.trace.length - 1) + '번 자동 폴백' : '') + '. 소견은 참고용이며 확정 진단은 현장 점검이 필요합니다.');
      toast('Gemini AI 정밀 판독을 마쳤습니다.');
    } catch (err) {
      state.aiResult = null;
      state.aiError = { message: (err && err.message) || '정밀 판독에 실패했습니다.', trace: (err && err.trace) || [] };
      const box = $('#ai-result'); if (box) box.hidden = true;
      renderAiError();
      setAiStatus('정밀 판독 실패 — 아래 사유를 확인하고 「다시 시도」를 눌러 주세요.');
      toast('Gemini 정밀 판독에 실패했습니다.');
      updateLandlordAiToggle(); updateHouseonCta(); updateReportSummary();
    } finally {
      state.aiLoading = false;
      if (btn) { btn.disabled = false; btn.textContent = '✨ Gemini AI 정밀 판독'; }
    }
  }

  /* ═══════════════ 사진 결과 → 기록/리포트 요약 ═══════════════ */
  function makeThumb(src, w) {
    const c = document.createElement('canvas');
    const scale = w / src.width;
    c.width = w; c.height = Math.max(1, Math.round(src.height * scale));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.72);
  }

  function updateReportSummary() {
    const a = state.analysis;
    if (!a) {
      $('#report-empty').hidden = false;
      $('#current-summary').hidden = true;
      $('#btn-save').disabled = true;
    } else {
      $('#report-empty').hidden = true;
      $('#current-summary').hidden = false;
      $('#summary-thumb').src = makeThumb(state.srcCanvas, 160);
      $('#summary-type').textContent = state.final ? state.final.title : a.typeTitle;
      $('#summary-sub').textContent = `사진 분석: ${a.typeTitle} · 종합 심각도 ${state.final ? state.final.level : a.overall}/5 · ${state.isSample ? '샘플' : '업로드 사진'}`;
      $('#btn-save').disabled = false;
    }
    const aiEl = $('#summary-ai');
    if (aiEl) {
      const r = state.aiResult;
      if (a && r) {
        aiEl.hidden = false;
        aiEl.textContent = `🤖 AI 정밀(${r.demo ? '예시' : r.model}): ${r.primaryType}${r.isShadowOrLightingArtifact ? ' · 그림자 오진 주의' : ' · 심각도 ' + r.severity + '/5'} · 신뢰도 ${r.confidence}%`;
      } else { aiEl.hidden = true; aiEl.textContent = ''; }
    }
    $('#btn-share-story').disabled = !(a || state.records.length);
    $('#btn-share-square').disabled = !(a || state.records.length);
  }

  /* ═══════════════ 도배비 계산 ═══════════════ */
  const COST = {
    areas: {
      part:   { label: '부분 1면', detail: '벽 1면 · 약 2~3평', base: { hapji: [120000, 250000], silk: [180000, 320000] } },
      room:   { label: '방 1칸', detail: '천장 포함 · 약 5~6평', base: { hapji: [350000, 600000], silk: [500000, 800000] } },
      living: { label: '거실·투룸', detail: '약 10~15평 기준', base: { hapji: [600000, 1200000], silk: [1000000, 2000000] } },
      whole:  { label: '아파트 전체', detail: '24~30평대', base: { hapji: [400000, 1600000], silk: [600000, 2500000] } }
    },
    papers: { hapji: '합지', silk: '실크' },
    states: {
      simple: { label: '단순 도배', add: { part: [0, 0], room: [0, 0], living: [0, 0], whole: [0, 0] } },
      mold:   { label: '곰팡이 제거 + 방지 코팅(항균 초배)', add: { part: [100000, 350000], room: [200000, 700000], living: [300000, 900000], whole: [400000, 1200000] } },
      board:  { label: '석고보드 점검·벽체 보수', add: { part: [150000, 500000], room: [300000, 1200000], living: [500000, 1500000], whole: [1000000, 3000000] } }
    },
    basis: {
      'part|hapji': ['아이방 한 면 합지 10~13만 원 (로가블로그 2025.5)', '면갈이 합지(벽 1면) 15~25만 원 (홈체크)', '벽 한 면 합지 25만 원 이상 (진 도배 2025.1)'],
      'part|silk': ['거실 한쪽 벽면 실크 18~25만 원 (로가블로그 2025.5)', '벽 한 면 실크 30만 원 이상 (진 도배 2025.1)'],
      'room|hapji': ['방 한 칸 합지 37~40만 원, 28㎡ 기준 (홈체크)', '방 한 칸 합지 40~60만 원, 천장 포함 (진 도배 2025.1)', '방 1칸 합지 40~60만 원 (SMG 2025.5)'],
      'room|silk': ['방 한 칸 실크 51~56만 원, 28㎡ 기준 (홈체크)', '방 한 칸 실크 50~80만 원 (진 도배 2025.1 · SMG 2025.5)'],
      'living|hapji': ['20평대 아파트 부분 도배 합지 60~120만 원 (SMG 2025.5)', '24평 합지 36~86만 원 사례 (오름세 2025.7 · SMG 2025.5)'],
      'living|silk': ['20평대 부분 도배 실크 150~250만 원 (SMG 2025.5)', '실크 평당 25,000~35,000원 (오름세 2025.7) 기준 10~15평 환산'],
      'whole|hapji': ['24평 합지 36~43만 원 (오름세 2025.7) ~ 30평 합지 140~160만 원 (2025.5)', '35평 합지 80~100만 원 (2025.9 공개 글)', '30평 기준 평당 15,000~18,000원 환산'],
      'whole|silk': ['24평 실크 60~84만 원 (오름세 2025.7) ~ 30평 실크 200~250만 원 (2025.5)', '30평 실크 전체 175만 원 실제 사례 (SMG 2025.5)']
    },
    stateNotes: {
      simple: ['기본 도배: 자재비 + 인건비 + 부자재 포함 범위입니다.', '최소 시공 단가(출장·인건비) 때문에 부분 1면은 평당 단가가 높게 보입니다.'],
      mold: ['곰팡이 제거 부위당 약 5만 원·항균 초배 부위당 약 5만 원 (홈체크)', '숨고 거래 데이터 기준 제거 평균 20만 원·8~65만 원 (도구스)', '결로가 반복되면 단열보드·단열벽지가 별도로 추가될 수 있음: 1면 30~72만 원 (홈체크·곰팡이닥터)'],
      board: ['퍼티·균열 보수, 단열보드 덧붙임 10㎡ 35~65만 원 (도구스·숨고 참고)', '내단열 보강 10㎡ 60~110만 원 (도구스)', '2평 방 벽지 철거+제거+단열보드+퍼티+도배 220만 원 실제 견적 사례 (곰팡이제거하는 목수)']
    }
  };

  function computeCost(sel) {
    const area = COST.areas[sel.area], st = COST.states[sel.state];
    const base = area.base[sel.paper], add = st.add[sel.area];
    const min = base[0] + add[0], max = base[1] + add[1];
    return {
      min, max, base, add, area, stateDef: st,
      paperLabel: COST.papers[sel.paper],
      basis: COST.basis[sel.area + '|' + sel.paper] || [],
      stateNotes: COST.stateNotes[sel.state] || []
    };
  }

  function renderCost() {
    const sel = state.cost;
    const r = computeCost(sel);
    $('#cost-min').textContent = fmtWon(r.min);
    $('#cost-max').textContent = fmtWon(r.max);
    $('#cost-basis').textContent = `${r.area.label} (${r.area.detail}) · ${r.paperLabel} · ${r.stateDef.label}`;
    const bd = $('#cost-breakdown');
    bd.innerHTML = '';
    const rows = [
      ['기본 도배 (' + r.area.label + ' · ' + r.paperLabel + ')', fmtWon(r.base[0]) + ' ~ ' + fmtWon(r.base[1])],
      [r.stateDef.label, r.add[0] === 0 && r.add[1] === 0 ? '포함' : fmtWon(r.add[0]) + ' ~ ' + fmtWon(r.add[1])],
      ['합계 (참고 범위)', fmtWon(r.min) + ' ~ ' + fmtWon(r.max)]
    ];
    rows.forEach(([k, v]) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${k}</span><span>${v}</span>`;
      bd.appendChild(li);
    });
    const bl = $('#cost-basis-list');
    bl.innerHTML = '';
    [...r.basis, ...r.stateNotes].forEach((t) => {
      const li = document.createElement('li'); li.textContent = t; bl.appendChild(li);
    });
    updateHouseonCta();
  }

  /* ═══════════════ 기록 저장/비교 ═══════════════ */
  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      state.records = Array.isArray(arr) ? arr : [];
    } catch (e) { state.records = []; }
  }
  function persistRecords() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state.records.slice(0, 30))); }
    catch (e) {
      // 용량 초과 시 오래된 기록부터 제거 후 재시도
      state.records = state.records.slice(0, 10);
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state.records)); } catch (e2) { toast('저장 공간이 부족해 기록을 저장하지 못했습니다.'); }
    }
  }

  function buildRecord() {
    if (!state.analysis) return null;
    const a = state.analysis;
    const f = state.final || computeFinal(a, state.symptoms);
    const now = new Date();
    return {
      id: now.getTime(),
      dateISO: now.toISOString(),
      dateLabel: dateLabel(now.toISOString()),
      title: f.title,
      photoType: a.typeTitle,
      level: f.level,
      levels: Object.assign({}, a.levels),
      ratios: Object.assign({}, a.ratios),
      scores: Object.assign({}, a.scores),
      symptoms: Object.assign({}, state.symptoms),
      source: state.isSample ? 'sample:' + state.sampleKey : (state.sourceName || 'upload'),
      thumb: makeThumb(state.srcCanvas, 200),
      ai: state.aiResult ? {
        primaryType: state.aiResult.primaryType,
        isShadowOrLightingArtifact: !!state.aiResult.isShadowOrLightingArtifact,
        severity: state.aiResult.severity,
        confidence: state.aiResult.confidence,
        summary: state.aiResult.summary,
        differentiationReason: state.aiResult.differentiationReason,
        recommendedActions: (state.aiResult.recommendedActions || []).slice(),
        houseOnRecommended: !!state.aiResult.houseOnRecommended,
        model: state.aiResult.model,
        demo: !!state.aiResult.demo
      } : null
    };
  }

  function saveCurrentRecord() {
    const rec = buildRecord();
    if (!rec) { toast('먼저 사진 검사를 해 주세요.'); return null; }
    state.records.unshift(rec);
    if (state.records.length > 30) state.records = state.records.slice(0, 30);
    persistRecords();
    state.currentRecord = rec;
    toast('검사 기록을 기기에 저장했습니다.');
    renderReportTab();
    return rec;
  }

  function deleteRecord(id) {
    state.records = state.records.filter((r) => String(r.id) !== String(id));
    persistRecords();
    renderReportTab();
    toast('기록을 삭제했습니다.');
  }
  function clearRecords() {
    state.records = [];
    persistRecords();
    renderReportTab();
    toast('저장된 기록을 모두 삭제했습니다.');
  }

  function recordById(id) { return state.records.find((r) => String(r.id) === String(id)); }

  function renderReportTab() {
    updateReportSummary();
    // 기록 목록
    const list = $('#record-list');
    list.innerHTML = '';
    $('#rec-count').textContent = state.records.length;
    $('#record-empty').hidden = state.records.length > 0;
    state.records.forEach((r) => {
      const el = document.createElement('div');
      el.className = 'record-item';
      el.dataset.id = r.id;
      el.innerHTML = `
        <img src="${r.thumb}" alt="검사 썸네일">
        <div class="record-info">
          <strong>${escapeHtml(r.title)}</strong>
          <span>${escapeHtml(r.dateLabel)} · ${r.source.startsWith('sample') ? '샘플' : '사진'}${r.ai ? ' · 🤖 AI ' + escapeHtml(r.ai.primaryType) + (r.ai.isShadowOrLightingArtifact ? '(그림자 오진 주의)' : ' Lv.' + r.ai.severity) + (r.ai.demo ? ' 예시' : '') : ''}</span>
        </div>
        <span class="record-sev">Lv.${r.level}</span>
        <button class="record-del" type="button" aria-label="기록 삭제" data-del="${r.id}">✕</button>`;
      list.appendChild(el);
    });

    // 비교 셀렉트
    const sa = $('#cmp-a'), sb = $('#cmp-b');
    sa.innerHTML = ''; sb.innerHTML = '';
    state.records.forEach((r) => {
      const label = `${r.dateLabel.slice(5)} · ${r.title}`;
      sa.appendChild(new Option(label, r.id));
      sb.appendChild(new Option(label, r.id));
    });
    const emptyCmp = state.records.length < 2;
    $('#compare-empty').hidden = !emptyCmp;
    $('#compare-box').hidden = emptyCmp;
    if (!emptyCmp) {
      const hasA = state.records.some((r) => String(r.id) === String(state.compareA));
      const hasB = state.records.some((r) => String(r.id) === String(state.compareB));
      if (hasA) sa.value = state.compareA; else { sa.selectedIndex = Math.min(1, state.records.length - 1); state.compareA = sa.value; }
      if (hasB) sb.value = state.compareB; else { sb.selectedIndex = 0; state.compareB = sb.value; }
      renderCompare();
    }
  }

  function ensureCompareSelection() {
    const sa = $('#cmp-a'), sb = $('#cmp-b');
    if (state.records.length < 2) return null;
    if (!sa.value) { sa.selectedIndex = Math.min(1, state.records.length - 1); state.compareA = sa.value; }
    if (!sb.value) { sb.selectedIndex = 0; state.compareB = sb.value; }
    const a = recordById(sa.value), b = recordById(sb.value);
    if (!a || !b) return null;
    return { a, b };
  }

  function renderCompare() {
    const sel = ensureCompareSelection();
    if (!sel) { $('#compare-box').hidden = true; $('#compare-empty').hidden = false; return; }
    const { a, b } = sel;
    $('#compare-empty').hidden = true;
    const box = $('#compare-box');
    box.hidden = false;
    const rows = [
      ['항목', '이전', '이후', '변화'],
      ['종합 심각도', 'Lv.' + a.level, 'Lv.' + b.level, deltaCell(b.level - a.level)]
    ];
    Object.keys(TH).forEach((k) => {
      const lvA = a.levels[k] || 1, lvB = b.levels[k] || 1;
      rows.push([TH[k].label, 'Lv.' + lvA, 'Lv.' + lvB, deltaCell(lvB - lvA)]);
    });
    box.innerHTML = rows.map((r, i) => {
      if (i === 0) return `<div class="cmp-row"><span>${r[0]}</span><span>${r[1]}</span><span>${r[2]}</span><span>${r[3]}</span></div>`;
      return `<div class="cmp-row"><span>${r[0]}</span><span>${r[1]}</span><span>${r[2]}</span><span>${r[3]}</span></div>`;
    }).join('') + `<div class="cmp-row cmp-type" style="grid-template-columns:1fr;background:#FCFCFA;color:var(--muted);font-size:11.5px">유형: ${escapeHtml(a.title)} → ${escapeHtml(b.title)}</div>`;
  }
  function deltaCell(d) {
    if (d > 0) return `<span class="delta up">▲ ${d}</span>`;
    if (d < 0) return `<span class="delta down">▼ ${Math.abs(d)}</span>`;
    return '<span class="delta same">동일</span>';
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  /* ═══════════════ 공유 카드 PNG ═══════════════ */
  function roundRect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function loadImg(src) {
    return new Promise((res, rej) => {
      const im = new Image();
      im.onload = () => res(im);
      im.onerror = rej;
      im.src = src;
    });
  }
  function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
    const words = String(text).split(/(\s+)/).filter((w) => w.length);
    let line = '', lines = [];
    // 한글은 공백 단위로, 너무 길면 글자 단위로 분할
    for (let i = 0; i < words.length; i++) {
      const test = line + words[i];
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line.trim());
        line = words[i].trim() + ' ';
      } else {
        line = test;
      }
    }
    if (line.trim()) lines.push(line.trim());
    // 그래도 긴 줄은 글자 단위로
    const finalLines = [];
    lines.forEach((ln) => {
      if (ctx.measureText(ln).width <= maxW) { finalLines.push(ln); return; }
      let cur = '';
      for (const ch of Array.from(ln)) {
        if (ctx.measureText(cur + ch).width > maxW && cur) { finalLines.push(cur); cur = ch; }
        else cur += ch;
      }
      if (cur) finalLines.push(cur);
    });
    const shown = finalLines.slice(0, maxLines || 4);
    shown.forEach((ln, i) => ctx.fillText(ln, x, y + i * lineH));
    return shown.length;
  }

  async function buildShareCard(rec, ratio) {
    // 폰트가 준비되면 Pretendard로 한글을 렌더링
    try { await document.fonts.ready; await document.fonts.load('800 48px "Pretendard Variable"'); } catch (e) {}
    const FONT = '"Pretendard Variable", Pretendard, "Noto Sans CJK KR", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
    const c = document.createElement('canvas');
    let W, H;
    if (ratio === 'square') { W = 1080; H = 1080; } else { W = 1080; H = 1920; }
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');

    // 배경
    ctx.fillStyle = '#F6F7F4'; ctx.fillRect(0, 0, W, H);
    // 상단 딥 슬레이트 밴드
    const bandH = ratio === 'square' ? 196 : 250;
    ctx.fillStyle = '#1E3A5F'; ctx.fillRect(0, 0, W, bandH);

    // 브랜드
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${ratio === 'square' ? 34 : 38}px ${FONT}`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('종합 벽지 검사기', 64, ratio === 'square' ? 82 : 96);
    ctx.font = `600 ${ratio === 'square' ? 24 : 27}px ${FONT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.fillText('Wallpaper Check · 기기 내 보조 진단', 64, ratio === 'square' ? 122 : 140);
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.font = `600 ${ratio === 'square' ? 24 : 27}px ${FONT}`;
    ctx.fillText(rec.dateLabel, W - 64, ratio === 'square' ? 82 : 96);
    ctx.textAlign = 'left';

    // 썸네일
    let thumb = null;
    try { thumb = await loadImg(rec.thumb); } catch (e) { thumb = null; }

    const sevColor = rec.level >= 5 ? '#C2410C' : rec.level >= 4 ? '#C2410C' : rec.level >= 3 ? '#8A5A12' : '#1E3A5F';
    if (ratio === 'square') {
      // 제목
      ctx.fillStyle = '#1B2430';
      ctx.font = `800 58px ${FONT}`;
      wrapText(ctx, rec.title, 64, 288, 760, 68, 2);
      // 심각도 배지
      ctx.fillStyle = sevColor; roundRect(ctx, 850, 236, 166, 126, 22); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = `800 64px ${FONT}`; ctx.fillText(String(rec.level), 916, 318);
      ctx.font = `700 26px ${FONT}`; ctx.fillText('/5', 976, 330);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#5B6672'; ctx.font = `600 26px ${FONT}`;
      ctx.fillText('종합 심각도', 852, 392);

      // 썸네일(왼쪽)
      const tx = 64, ty = 420, tw = 470, th = 352;
      ctx.save(); roundRect(ctx, tx, ty, tw, th, 28); ctx.clip();
      ctx.fillStyle = '#E1E6E0'; ctx.fillRect(tx, ty, tw, th);
      if (thumb) {
        const s = Math.max(tw / thumb.width, th / thumb.height);
        const dw = thumb.width * s, dh = thumb.height * s;
        ctx.drawImage(thumb, tx + (tw - dw) / 2, ty + (th - dh) / 2, dw, dh);
      }
      ctx.restore();
      ctx.strokeStyle = '#E1E6E0'; ctx.lineWidth = 2; roundRect(ctx, tx, ty, tw, th, 28); ctx.stroke();

      // 지표(오른쪽)
      const mx = 578, mw = 438;
      let my = 432;
      const kLabels = { mold: '곰팡이 의심', water: '누수·물얼룩', peel: '들뜸·찢어짐', yellow: '생활 변색' };
      const kColors = { mold: '#7C2D12', water: '#C2410C', peel: '#1E3A5F', yellow: '#C9A227' };
      Object.keys(kLabels).forEach((k) => {
        const lv = rec.levels[k] || 1, sc = rec.scores[k] || 0;
        ctx.fillStyle = '#1B2430'; ctx.font = `700 26px ${FONT}`;
        ctx.fillText(kLabels[k], mx, my);
        ctx.textAlign = 'right'; ctx.fillStyle = '#5B6672'; ctx.font = `600 24px ${FONT}`;
        ctx.fillText('Lv.' + lv, mx + mw, my); ctx.textAlign = 'left';
        ctx.fillStyle = '#E1E6E0'; roundRect(ctx, mx, my + 16, mw, 14, 7); ctx.fill();
        ctx.fillStyle = kColors[k]; roundRect(ctx, mx, my + 16, Math.max(14, mw * clamp(sc, 4, 100) / 100), 14, 7); ctx.fill();
        my += 92;
      });

      // 하단 안내
      ctx.fillStyle = '#1E3A5F'; roundRect(ctx, 64, 830, 952, 138, 24); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `700 27px ${FONT}`;
      ctx.fillText('사진 분석은 참고용 보조 진단입니다', 96, 884);
      ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = `500 23px ${FONT}`;
      ctx.fillText('정확한 원인·누수 여부는 현장 점검이 필요합니다 · 무료 · 사진은 기기 안에서만', 96, 928);
      ctx.fillStyle = '#5B6672'; ctx.font = `500 20px ${FONT}`;
      ctx.fillText('종합 벽지 검사기 · 무료 · 사진은 기기 안에서만', 64, 1022);
    } else {
      // 9:16 세로
      ctx.fillStyle = '#5B6672'; ctx.font = `700 30px ${FONT}`;
      ctx.fillText('검사 요약 카드', 64, 312);
      ctx.fillStyle = '#1B2430'; ctx.font = `800 76px ${FONT}`;
      wrapText(ctx, rec.title, 64, 408, 952, 88, 2);

      // 심각도 배지
      ctx.fillStyle = sevColor; roundRect(ctx, 64, 560, 250, 150, 26); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
      ctx.font = `800 86px ${FONT}`; ctx.fillText(String(rec.level), 150, 672);
      ctx.font = `700 36px ${FONT}`; ctx.fillText('/5', 244, 686);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#5B6672'; ctx.font = `600 30px ${FONT}`;
      ctx.fillText('종합 심각도', 344, 618);
      ctx.fillStyle = '#1B2430'; ctx.font = `700 30px ${FONT}`;
      const sym = rec.symptoms || {};
      const placeTxt = { window: '창가·외벽', ceiling: '천장', room: '안방·거실', balcony: '베란다 인접' }[sym.place] || '위치 미선택';
      const touchTxt = { damp: '눅눅·결로', lift: '바스락·들뜸', stain: '얼룩만', tear: '찢어짐·낙서' }[sym.touch] || '상태 미선택';
      const tenTxt = { own: '자가', movein: '전월세 입주 전', moveout: '전월세 퇴실 전' }[sym.tenure] || '주거형태 미선택';
      ctx.fillText(`${placeTxt} · ${touchTxt}`, 344, 664);
      ctx.fillText(tenTxt, 344, 708);

      // 썸네일 큰 이미지
      const tx = 64, ty = 760, tw = 952, th = 660;
      ctx.save(); roundRect(ctx, tx, ty, tw, th, 32); ctx.clip();
      ctx.fillStyle = '#E1E6E0'; ctx.fillRect(tx, ty, tw, th);
      if (thumb) {
        const s = Math.min(tw / thumb.width, th / thumb.height);
        const dw = thumb.width * s, dh = thumb.height * s;
        ctx.drawImage(thumb, tx + (tw - dw) / 2, ty + (th - dh) / 2, dw, dh);
      }
      ctx.restore();
      ctx.strokeStyle = '#E1E6E0'; ctx.lineWidth = 2; roundRect(ctx, tx, ty, tw, th, 32); ctx.stroke();

      // 지표 4줄
      const kLabels = { mold: '곰팡이 의심', water: '누수·물얼룩', peel: '들뜸·찢어짐', yellow: '생활 변색' };
      const kColors = { mold: '#7C2D12', water: '#C2410C', peel: '#1E3A5F', yellow: '#C9A227' };
      let my = 1508;
      Object.keys(kLabels).forEach((k) => {
        const lv = rec.levels[k] || 1, sc = rec.scores[k] || 0;
        ctx.fillStyle = '#1B2430'; ctx.font = `700 30px ${FONT}`;
        ctx.fillText(kLabels[k], 64, my);
        ctx.textAlign = 'right'; ctx.fillStyle = '#5B6672'; ctx.font = `600 27px ${FONT}`;
        ctx.fillText('Lv.' + lv, 1016, my); ctx.textAlign = 'left';
        ctx.fillStyle = '#E1E6E0'; roundRect(ctx, 64, my + 16, 952, 18, 9); ctx.fill();
        ctx.fillStyle = kColors[k]; roundRect(ctx, 64, my + 16, Math.max(18, 952 * clamp(sc, 4, 100) / 100), 18, 9); ctx.fill();
        my += 78;
      });

      // 안내 박스
      ctx.fillStyle = '#1E3A5F'; roundRect(ctx, 64, 1804, 952, 76, 20); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `600 25px ${FONT}`;
      ctx.fillText('기기 안 색상·패턴 보조 진단 · 현장 점검이 필요합니다', 92, 1852);
      ctx.fillStyle = '#5B6672'; ctx.font = `500 22px ${FONT}`;
      ctx.fillText('종합 벽지 검사기 · 무료 · 사진은 기기 안에서만', 64, 1906);
    }
    return c;
  }

  async function downloadShareCard(ratio) {
    let rec = state.currentRecord;
    if (!rec && state.analysis) rec = buildRecord();
    if (!rec && state.records.length) rec = state.records[0];
    if (!rec) { toast('먼저 사진 검사를 해 주세요.'); return; }
    const cv = await buildShareCard(rec, ratio);
    // 미리보기로 표시
    const prev = $('#share-preview');
    prev.width = cv.width; prev.height = cv.height;
    prev.getContext('2d').drawImage(cv, 0, 0);
    prev.hidden = false;
    prev.style.maxWidth = ratio === 'square' ? '220px' : '150px';

    cv.toBlob((blob) => {
      if (!blob) { toast('이미지 생성에 실패했습니다.'); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `wallpaper-check-${ratio === 'square' ? '1x1' : '9x16'}-${rec.id}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      toast(ratio === 'square' ? '1:1 공유 카드 PNG를 저장했습니다.' : '9:16 공유 카드 PNG를 저장했습니다.');
    }, 'image/png');
    return cv;
  }

  /* ═══════════════ 이벤트 바인딩 ═══════════════ */
  function bindEvents() {
    // 탭
    $$('.nav-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

    // 사진 소스
    $('#btn-camera').addEventListener('click', () => $('#file-camera').click());
    $('#btn-upload').addEventListener('click', () => $('#file-input').click());
    $('#file-input').addEventListener('change', (e) => { loadImageFile(e.target.files[0]); e.target.value = ''; });
    $('#file-camera').addEventListener('change', (e) => { loadImageFile(e.target.files[0]); e.target.value = ''; });
    $$('#sample-chips .chip').forEach((c) => c.addEventListener('click', () => loadSample(c.dataset.sample)));

    // 증상 선택
    $$('.symptom-card .opts').forEach((grp) => {
      grp.addEventListener('click', (e) => {
        const btn = e.target.closest('.opt'); if (!btn) return;
        const was = btn.classList.contains('active');
        $$('.opt', grp).forEach((b) => b.classList.remove('active'));
        if (was) { state.symptoms[grp.dataset.group] = null; }
        else { btn.classList.add('active'); state.symptoms[grp.dataset.group] = btn.dataset.val; }
        updateFinal();
        if (state.analysis) updateReportSummary();
      });
    });

    // 비용 선택
    $$('#tab-cost .opts').forEach((grp) => {
      grp.addEventListener('click', (e) => {
        const btn = e.target.closest('.opt'); if (!btn) return;
        $$('.opt', grp).forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.cost[grp.dataset.group === 'carea' ? 'area' : grp.dataset.group === 'cpaper' ? 'paper' : 'state'] = btn.dataset.val;
        renderCost();
      });
    });

    // 리포트
    $('#btn-save').addEventListener('click', saveCurrentRecord);
    $('#btn-clear-all').addEventListener('click', () => {
      if (!state.records.length) { toast('삭제할 기록이 없습니다.'); return; }
      if (window.confirm('저장된 검사 기록을 모두 삭제할까요?')) clearRecords();
    });
    $('#record-list').addEventListener('click', (e) => {
      const b = e.target.closest('[data-del]'); if (b) deleteRecord(b.dataset.del);
    });
    $('#cmp-a').addEventListener('change', (e) => { state.compareA = e.target.value; renderCompare(); });
    $('#cmp-b').addEventListener('change', (e) => { state.compareB = e.target.value; renderCompare(); });
    $('#btn-share-story').addEventListener('click', () => downloadShareCard('story'));
    $('#btn-share-square').addEventListener('click', () => downloadShareCard('square'));

    // 임대인 전달 문자·하우스온 문의 문자 복사
    $('#btn-copy-landlord').addEventListener('click', () => {
      copyText($('#landlord-msg').textContent, '임대인 전달 문자를 복사했습니다. 카톡·문자에 붙여 넣으세요.');
    });
    $$('.hc-copy').forEach((b) => b.addEventListener('click', () => {
      copyText(buildHouseonSms(), '하우스온 문의 문자를 복사했습니다. 문자에 붙여 넣으세요.');
    }));

    // ✨ Gemini AI 정밀 판독
    $('#btn-ai-run').addEventListener('click', runAiJudgment);
    $('#btn-ai-demo').addEventListener('click', () => runAiDemo());
    $('#btn-ai-retry').addEventListener('click', runAiJudgment);
    $('#btn-ai-key-save').addEventListener('click', saveAiKey);
    $('#btn-ai-key-clear').addEventListener('click', clearAiKey);
    $('#btn-ai-key-toggle').addEventListener('click', () => {
      const inp = $('#ai-key-input'), b = $('#btn-ai-key-toggle');
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      b.textContent = show ? '숨기기' : '보기';
      b.setAttribute('aria-pressed', show ? 'true' : 'false');
    });
    $('#ai-key-input').addEventListener('input', () => {
      const saved = getStoredAiKey();
      const st = $('#ai-key-status');
      const v = $('#ai-key-input').value.trim();
      if (!st) return;
      if (v && v !== saved) { st.textContent = '아직 저장되지 않음 (키 저장을 누르거나 정밀 판독을 누르면 저장)'; st.classList.remove('is-saved'); }
      else refreshAiKeyStatus();
    });
    $('#ai-key-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); saveAiKey(); } });
    $('#ai-demo-scenarios').addEventListener('click', (e) => {
      const b = e.target.closest('[data-demo]'); if (!b) return;
      runAiDemo(b.dataset.demo);
    });
    const lt = $('#landlord-ai-toggle');
    if (lt) lt.addEventListener('change', () => { state.aiIncludeInLandlord = lt.checked; updateHouseonCta(); });
  }

  /* ═══════════════ 초기화 ═══════════════ */
  function init() {
    loadRecords();
    bindEvents();
    renderCost();
    renderReportTab();
    refreshAiKeyStatus();
    // 서비스워커 (오프라인 캐시 wallpaper-check-v3)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
    // 해시로 탭 복원 (#cost 등)
    const h = (location.hash || '').replace('#', '');
    if (['scan', 'cost', 'report', 'basis'].includes(h)) switchTab(h);
  }

  // 테스트/디버그용 공개 API
  window.WallpaperCheck = {
    state, switchTab, loadSample, analyzeCanvas, computeFinal, computeCost, COST, TH,
    saveCurrentRecord, loadRecords, renderReportTab, buildShareCard, downloadShareCard,
    buildSample, setSymptoms: (s) => { Object.assign(state.symptoms, s); updateFinal(); },
    getFinal: () => state.final,
    buildLandlordMessage, buildHouseonSms, updateHouseonCta, copyText, todayDot,
    records: () => state.records,
    GEMINI_MODELS, AI_TYPES, AI_DEMO_CASES,
    getAiKey, saveAiKey, clearAiKey, aiImagePayload, buildAiPrompt, parseAiJson, normalizeAiResult,
    runAiJudgment, runAiDemo, getAiResult: () => state.aiResult, getAiError: () => state.aiError,
    setAiIncludeInLandlord: (v) => { state.aiIncludeInLandlord = !!v; updateLandlordAiToggle(); updateHouseonCta(); },
    updateLandlordAiToggle, updateReportSummary
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
