/* 스윙체크 (SwingCheck) v2.0 — 온디바이스 2D 골프 스윙 체크 · 실시간 카메라 코칭
   - 모든 영상 처리·저장은 브라우저 안에서만 (서버 전송 0)
   - 포즈: MediaPipe Tasks Vision PoseLandmarker(CDN) → 실패 시 수동 3점(머리·어깨·골반)
   - 지표: 헤드업 / 스웨이 / 척추 각도 / 스윙 템포 (+ 어깨선 회전 근사, 판정 제외)
   - 실시간 카메라: 라이브 골격선·기준선, 기준점 고정, 실시간 HUD, 카운트다운 녹화, 음성 코칭
   - 리포트: 종합 점수, 맞춤 교정 드릴, 회차별 성장 추이 */
(function () {
  'use strict';

  // =====================================================================
  // 0. 유틸
  // =====================================================================
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.prototype.slice.call((root || document).querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const easeSmooth = (t) => t * t * (3 - 2 * t);
  const easeIn = (t) => Math.pow(t, 1.7);
  const easeOut = (t) => 1 - Math.pow(1 - t, 2);
  const nextPaint = () => new Promise((r) => requestAnimationFrame(() => r()));
  const pad2 = (n) => String(n).padStart(2, '0');
  const escapeHtml = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const APP_VERSION = '2.0';
  const STORE_RECORDS = 'swingcheck.records.v1';
  const STORE_SETTINGS = 'swingcheck.settings.v1';
  const MAX_RECORDS = 20;
  const SETTINGS_DEFAULTS = { skeleton: true, baseline: true, watermark: true, liveGuide: true, liveOrient: 'front', liveVoice: false, liveCountdown: 0 };
  const MP_VERSION = '0.10.14';
  const MP_BUNDLE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/vision_bundle.mjs`;
  const MP_WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VERSION}/wasm`;
  const MP_MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';

  const PHASES = ['address', 'top', 'impact', 'finish'];
  const PHASE_KO = { address: '어드레스', top: '백스윙 탑', impact: '임팩트', finish: '피니시' };
  const LEVEL_KO = { good: '양호', warn: '주의', bad: '개선', na: '—' };

  // 판정 기준 — 설정·근거 탭의 논문 근거와 1:1로 대응
  const THRESH = {
    headUp: { good: 4, warn: 8 },   // % of torso length (Byrne & Kenny 2008 환산, 손지훈·구도훈 2022)
    sway: { good: 5, warn: 10 },    // % of torso length (소재무 등 2010, 김창욱 2009)
    spine: { good: 4, warn: 8 },    // degrees (조창호 등 2004, 소재무 등 2010, Zhai & Park 2025 오차 고려)
    tempo: { goodLo: 2.5, goodHi: 3.5, warnLo: 2.0, warnHi: 4.5 } // (Grober & Cholewicki 2006, Grober 2010, 안철진 등 2005, Byrne & Kenny 2008)
  };

  function levelHead(absPct) { return absPct <= THRESH.headUp.good ? 'good' : absPct <= THRESH.headUp.warn ? 'warn' : 'bad'; }
  function levelSway(absPct) { return absPct <= THRESH.sway.good ? 'good' : absPct <= THRESH.sway.warn ? 'warn' : 'bad'; }
  function levelSpine(absDeg) { return absDeg <= THRESH.spine.good ? 'good' : absDeg <= THRESH.spine.warn ? 'warn' : 'bad'; }
  function levelTempo(ratio) {
    if (ratio == null || !isFinite(ratio)) return 'na';
    if (ratio >= THRESH.tempo.goodLo && ratio <= THRESH.tempo.goodHi) return 'good';
    if (ratio >= THRESH.tempo.warnLo && ratio <= THRESH.tempo.warnHi) return 'warn';
    return 'bad';
  }
  const LEVEL_RANK = { bad: 0, warn: 1, good: 2, na: -1 };

  // =====================================================================
  // 1. 데모 스윙 (내장 캔버스 시뮬레이션 — 실제 영상 아님)
  // =====================================================================
  const DEMO = {
    W: 540, H: 720, frames: 48, fps: 30,
    phases: { address: 3, top: 22, impact: 29, finish: 42 },
    jointKeys: ['head', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lWrist', 'rWrist', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lAnkle', 'rAnkle', 'club'],
    address: {
      head: { x: 338, y: 298 }, lShoulder: { x: 310, y: 341 }, rShoulder: { x: 326, y: 337 },
      lElbow: { x: 332, y: 396 }, rElbow: { x: 312, y: 398 }, lWrist: { x: 338, y: 441 }, rWrist: { x: 330, y: 443 },
      lHip: { x: 258, y: 468 }, rHip: { x: 244, y: 470 }, lKnee: { x: 272, y: 566 }, rKnee: { x: 238, y: 566 },
      lAnkle: { x: 276, y: 658 }, rAnkle: { x: 232, y: 658 }, club: { x: 392, y: 662 }
    },
    defs: {
      before: {
        label: '이전 스윙',
        keyframes: {
          address: null, // 공통 address 사용
          top: {
            head: { x: 344, y: 283 }, lShoulder: { x: 272, y: 324 }, rShoulder: { x: 283, y: 314 },
            lElbow: { x: 204, y: 292 }, rElbow: { x: 254, y: 288 }, lWrist: { x: 150, y: 248 }, rWrist: { x: 156, y: 254 },
            lHip: { x: 241, y: 469 }, rHip: { x: 227, y: 471 }, lKnee: { x: 268, y: 566 }, rKnee: { x: 232, y: 567 },
            lAnkle: { x: 276, y: 658 }, rAnkle: { x: 232, y: 658 }, club: { x: 56, y: 148 }
          },
          impact: {
            head: { x: 341, y: 285 }, lShoulder: { x: 302, y: 338 }, rShoulder: { x: 318, y: 330 },
            lElbow: { x: 334, y: 392 }, rElbow: { x: 315, y: 396 }, lWrist: { x: 362, y: 446 }, rWrist: { x: 354, y: 448 },
            lHip: { x: 272, y: 469 }, rHip: { x: 260, y: 471 }, lKnee: { x: 282, y: 564 }, rKnee: { x: 244, y: 566 },
            lAnkle: { x: 276, y: 658 }, rAnkle: { x: 232, y: 658 }, club: { x: 391, y: 662 }
          },
          finish: {
            head: { x: 292, y: 290 }, lShoulder: { x: 270, y: 348 }, rShoulder: { x: 286, y: 340 },
            lElbow: { x: 334, y: 324 }, rElbow: { x: 316, y: 334 }, lWrist: { x: 392, y: 262 }, rWrist: { x: 384, y: 276 },
            lHip: { x: 264, y: 469 }, rHip: { x: 252, y: 471 }, lKnee: { x: 280, y: 564 }, rKnee: { x: 248, y: 562 },
            lAnkle: { x: 278, y: 658 }, rAnkle: { x: 236, y: 650 }, club: { x: 304, y: 124 }
          }
        }
      },
      after: {
        label: '교정 후 스윙',
        keyframes: {
          address: null,
          top: {
            head: { x: 336, y: 301 }, lShoulder: { x: 280, y: 326 }, rShoulder: { x: 291, y: 317 },
            lElbow: { x: 206, y: 296 }, rElbow: { x: 258, y: 290 }, lWrist: { x: 148, y: 252 }, rWrist: { x: 154, y: 258 },
            lHip: { x: 257, y: 469 }, rHip: { x: 243, y: 471 }, lKnee: { x: 272, y: 566 }, rKnee: { x: 236, y: 567 },
            lAnkle: { x: 276, y: 658 }, rAnkle: { x: 232, y: 658 }, club: { x: 52, y: 150 }
          },
          impact: {
            head: { x: 334, y: 300 }, lShoulder: { x: 306, y: 344 }, rShoulder: { x: 322, y: 340 },
            lElbow: { x: 337, y: 392 }, rElbow: { x: 318, y: 396 }, lWrist: { x: 362, y: 446 }, rWrist: { x: 354, y: 448 },
            lHip: { x: 261, y: 467 }, rHip: { x: 249, y: 469 }, lKnee: { x: 278, y: 564 }, rKnee: { x: 240, y: 566 },
            lAnkle: { x: 276, y: 658 }, rAnkle: { x: 232, y: 658 }, club: { x: 391, y: 662 }
          },
          finish: {
            head: { x: 286, y: 296 }, lShoulder: { x: 264, y: 342 }, rShoulder: { x: 280, y: 334 },
            lElbow: { x: 338, y: 320 }, rElbow: { x: 322, y: 330 }, lWrist: { x: 392, y: 262 }, rWrist: { x: 384, y: 276 },
            lHip: { x: 258, y: 467 }, rHip: { x: 246, y: 469 }, lKnee: { x: 276, y: 564 }, rKnee: { x: 244, y: 562 },
            lAnkle: { x: 278, y: 658 }, rAnkle: { x: 236, y: 650 }, club: { x: 300, y: 120 }
          }
        }
      }
    }
  };

  function demoKeyframes(demoKey) {
    const d = DEMO.defs[demoKey] || DEMO.defs.after;
    const kf = d.keyframes;
    return { address: kf.address || DEMO.address, top: kf.top, impact: kf.impact, finish: kf.finish };
  }

  function interpPose(k0, k1, t) {
    const out = {};
    for (const k of DEMO.jointKeys) out[k] = lerp(k0[k], k1[k], t);
    return out;
  }

  function demoPose(demoKey, frame) {
    const kf = demoKeyframes(demoKey);
    const ph = DEMO.phases;
    const f = clamp(frame, 0, DEMO.frames - 1);
    let pose;
    if (f <= ph.address) pose = interpPose(kf.address, kf.address, 0);
    else if (f <= ph.top) pose = interpPose(kf.address, kf.top, easeSmooth((f - ph.address) / (ph.top - ph.address)));
    else if (f <= ph.impact) pose = interpPose(kf.top, kf.impact, easeIn((f - ph.top) / (ph.impact - ph.top)));
    else if (f <= ph.finish) pose = interpPose(kf.impact, kf.finish, easeOut((f - ph.impact) / (ph.finish - ph.impact)));
    else pose = interpPose(kf.finish, kf.finish, 0);
    // 살짝 살아 있는 느낌: 어드레스 구간 미세한 준비 동작 (앞뒤 1~2px)
    if (f < ph.address) {
      const s = Math.sin((f / Math.max(1, ph.address)) * Math.PI);
      for (const k of Object.keys(pose)) pose[k] = { x: pose[k].x, y: pose[k].y + s * 0.8 };
    }
    return pose;
  }

  const DEMO_FRAME_TIMES = Array.from({ length: DEMO.frames }, (_, i) => i / DEMO.fps);

  // =====================================================================
  // 2. 지표 계산 (투명한 공식)
  // =====================================================================
  function tiltDeg(a) {
    // 어깨 중심 → 골반 중심 벡터의 수직선 기준 기울기(°). 양수 = 어깨가 +x(화면 오른쪽) 쪽.
    return Math.atan2(a.shoulderCenter.x - a.hipCenter.x, -(a.shoulderCenter.y - a.hipCenter.y)) * 180 / Math.PI;
  }

  function computeMetrics(anchors, times) {
    // anchors: { address:{head,shoulderCenter,hipCenter}, top, impact } (px)
    // times: [tAddress, tTop, tImpact] (초)
    if (!anchors || !anchors.address || !anchors.top || !anchors.impact) return null;
    const A = anchors.address, T = anchors.top, I = anchors.impact;
    const B = dist(A.shoulderCenter, A.hipCenter) || 1; // 몸통 길이(어드레스)

    // 1) 헤드업: 머리 높이 변화 (% of B). +면 상승(위로), −면 하강.
    const riseTop = (A.head.y - T.head.y) / B * 100;
    const riseImpact = (A.head.y - I.head.y) / B * 100;
    const headSigned = Math.abs(riseTop) >= Math.abs(riseImpact) ? riseTop : riseImpact;
    const headUp = { signed: headSigned, abs: Math.abs(headSigned), riseTop, riseImpact, level: levelHead(Math.abs(headSigned)) };

    // 2) 스웨이: 백스윙 탑 골반 좌우 이동 (% of B). 화면 +x = 오른쪽.
    const swayTop = (T.hipCenter.x - A.hipCenter.x) / B * 100;
    const swayImpact = (I.hipCenter.x - A.hipCenter.x) / B * 100;
    const headSwayTop = (T.head.x - A.head.x) / B * 100;
    const sway = { top: swayTop, topAbs: Math.abs(swayTop), impact: swayImpact, headTop: headSwayTop, level: levelSway(Math.abs(swayTop)) };

    // 3) 척추 각도: 어드레스 → 임팩트 기울기 변화(°)
    const addrDeg = tiltDeg(A), topDeg = tiltDeg(T), impactDeg = tiltDeg(I);
    const spineDelta = impactDeg - addrDeg;
    const spine = { addrDeg, topDeg, impactDeg, delta: spineDelta, abs: Math.abs(spineDelta), level: levelSpine(Math.abs(spineDelta)) };

    // 4) 템포: (탑 − 어드레스) : (임팩트 − 탑)
    const backSec = times ? times[1] - times[0] : null;
    const downSec = times ? times[2] - times[1] : null;
    const valid = backSec != null && downSec != null && isFinite(backSec) && isFinite(downSec) && backSec > 0.02 && downSec > 0.02;
    const ratio = valid ? backSec / downSec : null;
    const tempo = { backSec, downSec, ratio, valid, level: levelTempo(ratio) };

    return { headUp, sway, spine, tempo, bodyLenPx: B };
  }

  function fmtSigned(v, digits) { return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(digits); }

  // =====================================================================
  // 3. MediaPipe Tasks Vision 로더
  // =====================================================================
  let mpPromise = null;
  let mpClock = 0;
  // VIDEO 모드 PoseLandmarker는 타임스탬프가 단조 증가해야 한다(실시간 카메라 ↔ 영상 분석 공유).
  function nextPoseTs() {
    const now = Math.round(performance.now());
    mpClock = Math.max(mpClock + 1, now);
    return mpClock;
  }
  function withTimeout(promise, ms, label) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error((label || 'timeout') + ' 시간 초과')), ms);
      promise.then((v) => { clearTimeout(timer); resolve(v); }, (e) => { clearTimeout(timer); reject(e); });
    });
  }

  function loadPoseLandmarker() {
    if (mpPromise) return mpPromise;
    mpPromise = (async () => {
      const vision = await import(/* webpackIgnore: true */ MP_BUNDLE);
      const fileset = await vision.FilesetResolver.forVisionTasks(MP_WASM);
      const makeOpts = (delegate) => ({
        baseOptions: { modelAssetPath: MP_MODEL, delegate },
        runningMode: 'VIDEO', numPoses: 1,
        minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5
      });
      try {
        return await vision.PoseLandmarker.createFromOptions(fileset, makeOpts('GPU'));
      } catch (gpuErr) {
        return await vision.PoseLandmarker.createFromOptions(fileset, makeOpts('CPU'));
      }
    })();
    mpPromise.catch(() => { mpPromise = null; }); // 실패 시 다음 시도에서 재로드
    return mpPromise;
  }

  // MediaPipe Pose 33 landmarks → 골프 관절
  function jointsFromLandmarks(lm, W, H) {
    const P = (i) => lm[i] ? { x: lm[i].x * W, y: lm[i].y * H } : null;
    const vis = (i) => (lm[i] ? (lm[i].visibility == null ? 1 : lm[i].visibility) : 0);
    const earL = P(7), earR = P(8), nose = P(0);
    let head = null;
    if (earL && earR && vis(7) > 0.3 && vis(8) > 0.3) head = mid(earL, earR);
    else if (nose) head = nose;
    else if (earL) head = earL;
    else if (earR) head = earR;
    const j = {
      head,
      lShoulder: P(11), rShoulder: P(12), lElbow: P(13), rElbow: P(14), lWrist: P(15), rWrist: P(16),
      lHip: P(23), rHip: P(24), lKnee: P(25), rKnee: P(26), lAnkle: P(27), rAnkle: P(28)
    };
    const essential = ['head', 'lShoulder', 'rShoulder', 'lHip', 'rHip'];
    for (const k of essential) if (!j[k]) return null;
    // 필수 점 가시성이 너무 낮으면(가려짐) 그 프레임은 버린다
    if (vis(11) < 0.25 && vis(12) < 0.25) return null;
    if (vis(23) < 0.25 && vis(24) < 0.25) return null;
    return j;
  }

  // 손목 y 궤적 → 자동 단계 제안 (GolfPosePro 방식 휴리스틱)
  function autoPhasesFromPoses(frames, times, W, H) {
    const N = frames.length;
    if (N < 4) return null;
    const wristY = frames.map((f) => {
      if (!f || !f.pose) return null;
      const p = f.pose;
      const wl = p.lWrist, wr = p.rWrist;
      if (wl && wr) return (wl.y + wr.y) / 2;
      return wl ? wl.y : wr ? wr.y : null;
    });
    // 보간으로 빈칸 채우기
    const filled = wristY.slice();
    let firstIdx = filled.findIndex((v) => v != null);
    if (firstIdx < 0) return null;
    for (let i = 0; i < firstIdx; i++) filled[i] = filled[firstIdx];
    for (let i = 0; i < N; i++) {
      if (filled[i] == null) {
        let j = i + 1; while (j < N && filled[j] == null) j++;
        const prev = filled[i - 1];
        const next = j < N ? filled[j] : prev;
        const t = (i - (i - 1)) / (j - (i - 1) || 1);
        filled[i] = prev + (next - prev) * t;
      }
    }
    // 3점 이동평균
    const sm = filled.map((_, i) => {
      const a = filled[Math.max(0, i - 1)], b = filled[i], c = filled[Math.min(N - 1, i + 1)];
      return (a + b + c) / 3;
    });
    // 손목 궤적 모양: 어드레스(손 낮음) → 탑(손 최고) → 다운스윙(손이 가장 빠르게 내려옴) → 임팩트(손 낮음) → 피니시(손 최고)
    // 1) 다운스윙 중간: 손목 y가 가장 빠르게 증가(내려오는) 구간
    let vmax = -1, bestRise = 0;
    for (let i = 1; i < N; i++) { const d = sm[i] - sm[i - 1]; if (d > bestRise) { bestRise = d; vmax = i; } }
    // 뚜렷한 다운스윙이 없으면(정지 영상·잘린 클립) 자동 제안을 포기
    if (vmax < 0 || bestRise < H * 0.008) return null;
    // 2) 탑: 다운스윙 시작 전 손목이 가장 높은(작은 y) 프레임
    let top = 0;
    for (let i = 0; i < vmax; i++) if (sm[i] < sm[top]) top = i;
    if (top === 0 && vmax > 1) top = 1;
    // 3) 임팩트: 다운스윙 구간에서 손목이 가장 낮아진(큰 y) 지점
    const impEnd = Math.min(N - 1, vmax + Math.max(2, Math.round(N * 0.15)));
    let impact = vmax;
    for (let i = vmax; i <= impEnd; i++) if (sm[i] > sm[impact]) impact = i;
    // 4) 피니시: 임팩트 이후 손목이 다시 가장 높은(작은 y) 프레임 (없으면 90% 지점)
    let finish = Math.min(N - 1, Math.round(N * 0.9));
    let best = Infinity;
    for (let i = impact + 1; i < N; i++) { if (sm[i] < best) { best = sm[i]; finish = i; } }
    if (finish <= impact) finish = Math.min(N - 1, impact + 1);
    // 5) 어드레스: 탑 이전에서 손목이 가장 낮았던(큰 y) 프레임
    let address = 0;
    for (let i = 0; i <= top; i++) if (sm[i] > sm[address]) address = i;
    // 순서 보장
    if (top <= address) top = Math.min(N - 2, address + 1);
    if (impact <= top) impact = Math.min(N - 1, top + 1);
    if (finish <= impact) finish = Math.min(N - 1, impact + 1);
    return { address, top, impact, finish };
  }

  // =====================================================================
  // 4. 상태 · 저장소
  // =====================================================================
  const state = {
    tab: 'analyze',
    swing: null,                // 현재 분석 중인 스윙
    currentFrame: 0,
    showSkeleton: true,
    showBaselines: true,
    manualMode: false,
    manualPhase: 'address',
    manualDrag: null,
    records: [],
    settings: { skeleton: true, baseline: true, watermark: true },
    compare: { aId: 'demo:before', bId: 'demo:after', progress: 62, playing: false, raf: null, last: 0, views: { a: null, b: null } },
    share: { layout: 'story', open: false, card: null },
    live: {
      active: false, starting: false, stream: null, videoEl: null,
      facing: 'user', mirrored: true, W: 0, H: 0,
      landmarker: null, mpLoading: false, mpReady: false, mpFailed: false,
      raf: null, lastVideoTime: -1, lastDetectAt: 0,
      pose: null, poseAt: 0, poseSource: null, holdPose: false,
      ref: null, metrics: null, status: '', error: null,
      alertCount: 0, lastPhrase: '', lastAlertAt: 0, alertLabelUntil: 0, beepCount: 0,
      countdownSel: 0, countdownLeft: 0, countdownTimer: null,
      recording: false, rec: null, recTimer: null, recStartedAt: 0, exitRequested: false,
      prevSwing: null, guide: true, orient: 'front', voice: false, audioCtx: null,
      renderScale: 1 // 풀스크린 라이브 캔버스 내부 렌더 배율(논리 좌표 W×H 유지)
    }
  };

  function loadRecords() {
    try {
      const arr = JSON.parse(localStorage.getItem(STORE_RECORDS) || '[]');
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  }
  function persistRecords() {
    try {
      localStorage.setItem(STORE_RECORDS, JSON.stringify(state.records));
      return true;
    } catch (e) {
      toast('저장 공간이 부족해 기록을 저장하지 못했어요. 기록 탭에서 오래된 스윙을 지워 주세요.');
      return false;
    }
  }
  function loadSettings() {
    try {
      const s = JSON.parse(localStorage.getItem(STORE_SETTINGS) || '{}');
      return Object.assign({}, SETTINGS_DEFAULTS, s || {});
    } catch (e) { return Object.assign({}, SETTINGS_DEFAULTS); }
  }
  function persistSettings() {
    try { localStorage.setItem(STORE_SETTINGS, JSON.stringify(state.settings)); } catch (e) { /* 무시 */ }
  }

  // =====================================================================
  // 5. 포즈/정규화 도우미
  // =====================================================================
  function poseFromAnchorsNorm(m, W, H) {
    if (!m) return null;
    return {
      head: { x: m.head.x * W, y: m.head.y * H },
      shoulderCenter: { x: m.shoulder.x * W, y: m.shoulder.y * H },
      hipCenter: { x: m.hip.x * W, y: m.hip.y * H },
      manualOnly: true
    };
  }
  function normalizePose(pose, W, H) {
    if (!pose) return null;
    const out = {};
    for (const k of Object.keys(pose)) {
      const v = pose[k];
      if (v && typeof v.x === 'number' && typeof v.y === 'number') out[k] = { x: +(v.x / W).toFixed(5), y: +(v.y / H).toFixed(5) };
    }
    if (pose.manualOnly) out.manualOnly = true;
    return out;
  }
  function denormalizePose(p, W, H) {
    if (!p) return null;
    const out = {};
    for (const k of Object.keys(p)) {
      const v = p[k];
      if (v && typeof v.x === 'number') out[k] = { x: v.x * W, y: v.y * H };
    }
    if (p.manualOnly) out.manualOnly = true;
    return out;
  }

  function demoViewPose(demoKey, frame) { return demoPose(demoKey, frame); }

  function livePoseExact(swing, frame) {
    if (!swing) return null;
    if (swing.mode === 'demo') return demoPose(swing.demoKey, frame);
    const f = swing.frames[frame];
    return f && f.pose ? f.pose : null;
  }
  function livePoseNearest(swing, frame, maxD) {
    if (!swing) return null;
    if (swing.mode === 'demo') return demoPose(swing.demoKey, frame);
    const lim = maxD == null ? 3 : maxD;
    for (let d = 0; d <= lim; d++) {
      const a = swing.frames[frame - d], b = swing.frames[frame + d];
      if (a && a.pose) return a.pose;
      if (b && b.pose) return b.pose;
    }
    return null;
  }

  // 단계별 기준점(px) — 수동 모드면 드래그한 점, 아니면 포즈에서 추출
  function anchorPoseForPhase(swing, phase) {
    const W = swing.W, H = swing.H;
    if (swing.manualMode) {
      const m = swing.manual && swing.manual[phase];
      return m ? poseFromAnchorsNorm(m, W, H) : null;
    }
    const p = livePoseNearest(swing, swing.phases[phase], 3);
    if (!p) return null;
    if (p.manualOnly) return p;
    return { head: p.head, shoulderCenter: mid(p.lShoulder, p.rShoulder), hipCenter: mid(p.lHip, p.rHip) };
  }

  function shoulderTurnProxy(swing) {
    if (!swing || swing.manualMode) return null;
    const pa = livePoseNearest(swing, swing.phases.address, 2);
    const pt = livePoseNearest(swing, swing.phases.top, 2);
    if (!pa || !pt || !pa.lShoulder || !pa.rShoulder || !pt.lShoulder || !pt.rShoulder) return null;
    const wa = dist(pa.lShoulder, pa.rShoulder);
    const wt = dist(pt.lShoulder, pt.rShoulder);
    if (wa < 6) return null;
    return { shrinkPct: (1 - wt / wa) * 100, widthAddr: wa, widthTop: wt };
  }

  function recomputeMetrics() {
    const s = state.swing;
    if (!s) return;
    const anchors = {};
    for (const ph of PHASES) anchors[ph] = anchorPoseForPhase(s, ph);
    const ft = (f) => (s.frameTimes && s.frameTimes[f] != null ? s.frameTimes[f] : 0);
    const times = [ft(s.phases.address), ft(s.phases.top), ft(s.phases.impact)];
    s.metrics = computeMetrics(anchors, times);
    s.shoulderTurn = shoulderTurnProxy(s);
  }

  function makeDemoSwing(demoKey) {
    const phases = Object.assign({}, DEMO.phases);
    const swing = {
      mode: 'demo', demoKey, source: 'demo',
      W: DEMO.W, H: DEMO.H, frameCount: DEMO.frames, fps: DEMO.fps,
      duration: DEMO.frames / DEMO.fps, frameTimes: DEMO_FRAME_TIMES.slice(),
      phases, frames: [], manual: null, manualMode: false, videoEl: null, fileName: null,
      metrics: null, shoulderTurn: null
    };
    recomputeMetricsFor(swing);
    return swing;
  }
  function recomputeMetricsFor(swing) {
    const prev = state.swing;
    state.swing = swing; // anchorPoseForPhase가 state를 쓰지 않도록 아래에서 직접 계산
    const anchors = {};
    for (const ph of PHASES) anchors[ph] = anchorPoseForPhase(swing, ph);
    const ft = (f) => (swing.frameTimes && swing.frameTimes[f] != null ? swing.frameTimes[f] : 0);
    swing.metrics = computeMetrics(anchors, [ft(swing.phases.address), ft(swing.phases.top), ft(swing.phases.impact)]);
    swing.shoulderTurn = shoulderTurnProxy(swing);
    state.swing = prev;
    return swing.metrics;
  }

  // =====================================================================
  // 6. 그리기 — 데모 배경·인체·골격선·기준선·수동 핸들
  // =====================================================================
  function rrect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }
  function line(ctx, a, b) { ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }

  function drawDemoBackground(ctx, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1C4E34'); g.addColorStop(0.5, '#143929'); g.addColorStop(1, '#0B2116');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // 페어웨이 줄무늬(원근)
    ctx.save(); ctx.globalAlpha = 0.075; ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 6; i++) {
      const x0 = -140 + i * 150;
      ctx.beginPath(); ctx.moveTo(W * 0.47, H * 0.30); ctx.lineTo(x0, H * 0.915); ctx.lineTo(x0 + 64, H * 0.915); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // 먼 언덕
    ctx.fillStyle = 'rgba(23, 66, 44, .9)';
    ctx.beginPath(); ctx.moveTo(0, H * 0.33); ctx.quadraticCurveTo(W * 0.28, H * 0.25, W * 0.58, H * 0.32);
    ctx.quadraticCurveTo(W * 0.84, H * 0.37, W, H * 0.30); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    // 타석 매트
    ctx.fillStyle = '#1D4C34'; ctx.fillRect(0, H * 0.915, W, H * 0.085);
    ctx.fillStyle = 'rgba(255,255,255,.10)'; ctx.fillRect(0, H * 0.915, W, 2);
    // 공
    ctx.fillStyle = '#F8FAF8'; ctx.beginPath(); ctx.arc(392, 656, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(392, 665, 11, 3, 0, 0, Math.PI * 2); ctx.fill();
  }

  function drawFigure(ctx, pose) {
    const near = '#E9F1EB', far = '#C5D6CA', cap = '#F59E0B';
    ctx.save();
    // 그림자
    ctx.fillStyle = 'rgba(0,0,0,.24)';
    ctx.beginPath(); ctx.ellipse(254, 666, 98, 12, 0, 0, Math.PI * 2); ctx.fill();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    const sc = mid(pose.lShoulder, pose.rShoulder);
    const hc = mid(pose.lHip, pose.rHip);
    const grip = mid(pose.lWrist, pose.rWrist);

    function foot(ankle, col) {
      ctx.strokeStyle = col; ctx.lineWidth = 14;
      line(ctx, ankle, { x: ankle.x + 26, y: ankle.y + 2 });
    }
    function limb(pts, col, w) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      for (let i = 0; i < pts.length - 1; i++) line(ctx, pts[i], pts[i + 1]);
    }

    // 클럽 (몸 뒤) — 먼저 그려 몸에 가리도록
    ctx.strokeStyle = '#E2ECE6'; ctx.lineWidth = 7;
    line(ctx, grip, pose.club);
    ctx.fillStyle = '#C9DACF';
    ctx.beginPath(); ctx.arc(pose.club.x, pose.club.y, 10, 0, Math.PI * 2); ctx.fill();

    // 먼 쪽 다리·팔 (살짝 어둡게 → 깊이감)
    limb([pose.rHip, pose.rKnee, pose.rAnkle], far, 25);
    foot(pose.rAnkle, far);
    limb([pose.rShoulder, pose.rElbow, pose.rWrist], far, 19);

    // 몸통: 골반→어깨를 굵은 선으로 채우고 양 끝을 둥글게
    ctx.strokeStyle = near; ctx.lineWidth = 54;
    line(ctx, hc, sc);
    ctx.lineWidth = 34; line(ctx, pose.lHip, pose.rHip); line(ctx, pose.lShoulder, pose.rShoulder);

    // 가까운 쪽 다리·팔
    limb([pose.lHip, pose.lKnee, pose.lAnkle], near, 27);
    foot(pose.lAnkle, near);

    // 목
    ctx.strokeStyle = near; ctx.lineWidth = 20;
    line(ctx, sc, { x: pose.head.x + (sc.x - pose.head.x) * 0.32, y: pose.head.y + (sc.y - pose.head.y) * 0.32 });
    // 머리
    ctx.fillStyle = near;
    ctx.beginPath(); ctx.arc(pose.head.x, pose.head.y, 32, 0, Math.PI * 2); ctx.fill();
    // 골프 모자 챙 (오른쪽 = 목표 방향)
    ctx.fillStyle = cap;
    ctx.beginPath();
    ctx.arc(pose.head.x, pose.head.y - 3, 31, Math.PI * 1.04, Math.PI * 1.96);
    ctx.quadraticCurveTo(pose.head.x + 4, pose.head.y - 22, pose.head.x - 29, pose.head.y - 8);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = cap; ctx.lineWidth = 7;
    line(ctx, { x: pose.head.x + 14, y: pose.head.y - 12 }, { x: pose.head.x + 46, y: pose.head.y - 7 });

    // 가까운 쪽 팔
    limb([pose.lShoulder, pose.lElbow, pose.lWrist], near, 21);
    // 그립(손)
    ctx.fillStyle = near;
    ctx.beginPath(); ctx.arc(grip.x, grip.y, 14, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  const SKELETON_SEGS = [
    ['lShoulder', 'rShoulder'], ['rShoulder', 'rHip'], ['rHip', 'lHip'], ['lHip', 'lShoulder'],
    ['lShoulder', 'lElbow'], ['lElbow', 'lWrist'], ['rShoulder', 'rElbow'], ['rElbow', 'rWrist'],
    ['lHip', 'lKnee'], ['lKnee', 'lAnkle'], ['rHip', 'rKnee'], ['rKnee', 'rAnkle']
  ];

  function drawSkeleton(ctx, pose) {
    if (!pose) return;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (pose.manualOnly) {
      // 수동 모드: 머리–어깨–골반 척추선만
      ctx.strokeStyle = 'rgba(4,18,11,.55)'; ctx.lineWidth = 7;
      line(ctx, pose.shoulderCenter, pose.hipCenter);
      line(ctx, pose.head, pose.shoulderCenter);
      ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 3;
      line(ctx, pose.shoulderCenter, pose.hipCenter);
      line(ctx, pose.head, pose.shoulderCenter);
      ctx.restore(); return;
    }
    // 언더 스트로크(밝은 영상·몸 위에서도 보이게)
    ctx.strokeStyle = 'rgba(4,18,11,.6)'; ctx.lineWidth = 9.5;
    for (const [a, b] of SKELETON_SEGS) if (pose[a] && pose[b]) line(ctx, pose[a], pose[b]);
    const sc = mid(pose.lShoulder, pose.rShoulder);
    if (pose.head) line(ctx, pose.head, sc);
    // 그린 라인
    ctx.strokeStyle = '#34D399'; ctx.lineWidth = 4.2;
    for (const [a, b] of SKELETON_SEGS) if (pose[a] && pose[b]) line(ctx, pose[a], pose[b]);
    if (pose.head) line(ctx, pose.head, sc);
    // 관절 점
    const pts = ['head', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lWrist', 'rWrist', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lAnkle', 'rAnkle'];
    for (const k of pts) {
      const p = pose[k]; if (!p) continue;
      ctx.beginPath(); ctx.arc(p.x, p.y, 5.4, 0, Math.PI * 2);
      ctx.fillStyle = '#F8FAF7'; ctx.fill();
      ctx.strokeStyle = '#15803D'; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }

  function refFromAnchor(anchor) {
    if (!anchor) return null;
    return { head: anchor.head, shoulderCenter: anchor.shoulderCenter, hipCenter: anchor.hipCenter };
  }

  function drawBaselines(ctx, ref, W, H) {
    if (!ref) return;
    ctx.save();
    ctx.lineCap = 'round';

    function dashedLine(a, b, dash, color, lw) {
      ctx.setLineDash(dash);
      ctx.strokeStyle = 'rgba(4,18,11,.5)'; ctx.lineWidth = lw + 3.5;
      line(ctx, a, b);
      ctx.strokeStyle = color; ctx.lineWidth = lw;
      line(ctx, a, b);
      ctx.setLineDash([]);
    }

    // 1) 스웨이 기준선 — 어드레스 골반 x 수직선
    dashedLine({ x: ref.hipCenter.x, y: 0 }, { x: ref.hipCenter.x, y: H }, [13, 8], '#4ADE80', 2.8);
    // 2) 머리 높이선 — 어드레스 머리 y 수평선
    dashedLine({ x: 0, y: ref.head.y }, { x: W, y: ref.head.y }, [3, 7], '#FBBF24', 2.6);
    // 3) 척추 각도선 — 어드레스 골반→어깨 방향 연장
    const dx = ref.shoulderCenter.x - ref.hipCenter.x, dy = ref.shoulderCenter.y - ref.hipCenter.y;
    const len = Math.hypot(dx, dy) || 1;
    const ux = dx / len, uy = dy / len;
    dashedLine({ x: ref.hipCenter.x - ux * 120, y: ref.hipCenter.y - uy * 120 },
      { x: ref.shoulderCenter.x + ux * (H * 0.36), y: ref.shoulderCenter.y + uy * (H * 0.36) }, [15, 8], '#60A5FA', 2.6);

    // 기준점 마커
    ctx.beginPath(); ctx.arc(ref.hipCenter.x, ref.hipCenter.y, 5.5, 0, Math.PI * 2); ctx.fillStyle = '#4ADE80'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(ref.head.x, ref.head.y, 5.5, 0, Math.PI * 2); ctx.fillStyle = '#FBBF24'; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(ref.shoulderCenter.x, ref.shoulderCenter.y, 5.5, 0, Math.PI * 2); ctx.fillStyle = '#60A5FA'; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawManualHandles(ctx, swing) {
    const m = swing.manual && swing.manual[swing.manualPhase || state.manualPhase];
    if (!m) return;
    const W = swing.W, H = swing.H;
    const pts = [
      { k: 'head', p: { x: m.head.x * W, y: m.head.y * H }, color: '#FBBF24', label: '머리' },
      { k: 'shoulder', p: { x: m.shoulder.x * W, y: m.shoulder.y * H }, color: '#60A5FA', label: '어깨' },
      { k: 'hip', p: { x: m.hip.x * W, y: m.hip.y * H }, color: '#4ADE80', label: '골반' }
    ];
    ctx.save();
    // 척추 연결
    ctx.setLineDash([7, 5]); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2.4;
    line(ctx, pts[0].p, pts[1].p); line(ctx, pts[1].p, pts[2].p);
    ctx.setLineDash([]);
    for (const it of pts) {
      ctx.beginPath(); ctx.arc(it.p.x, it.p.y, 15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8,20,13,.55)'; ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.arc(it.p.x, it.p.y, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = it.color; ctx.fill();
      ctx.beginPath(); ctx.moveTo(it.p.x - 22, it.p.y); ctx.lineTo(it.p.x + 22, it.p.y);
      ctx.moveTo(it.p.x, it.p.y - 22); ctx.lineTo(it.p.x, it.p.y + 22);
      ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.6; ctx.stroke();
      // 라벨
      ctx.font = '700 13px "Pretendard Variable", Pretendard, "Noto Sans KR", "Noto Sans CJK KR", sans-serif';
      const tw = ctx.measureText(it.label).width + 14;
      const lx = clamp(it.p.x - tw / 2, 4, W - tw - 4);
      const ly = clamp(it.p.y - 38, 4, H - 24);
      ctx.fillStyle = 'rgba(8,20,13,.8)';
      rrect(ctx, lx, ly, tw, 22, 7); ctx.fill();
      ctx.fillStyle = it.color; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText(it.label, lx + 7, ly + 12);
    }
    ctx.restore();
  }

  // 공통 프레임 렌더러: view = 라이브 스윙 또는 비교용 레코드 뷰
  function drawSwingFrame(canvas, view, frameIdx, opts) {
    opts = opts || {};
    const ctx = canvas.getContext('2d');
    const W = view.W, H = view.H;
    ctx.save();
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);

    let pose = null;
    if (view.mode === 'demo') {
      drawDemoBackground(ctx, W, H);
      pose = view.poseAt(frameIdx);
      if (pose) drawFigure(ctx, pose);
    } else {
      // 영상 프레임
      const img = view.imageForFrame ? view.imageForFrame(frameIdx) : null;
      const vid = view.videoEl;
      if (img) { ctx.drawImage(img, 0, 0, W, H); }
      else if (vid && vid.readyState >= 2) { ctx.drawImage(vid, 0, 0, W, H); }
      else { ctx.fillStyle = '#0C1F15'; ctx.fillRect(0, 0, W, H); }
      pose = view.poseAt ? view.poseAt(frameIdx) : null;
    }
    if (opts.skeleton && pose) drawSkeleton(ctx, pose);
    if (opts.baselines) {
      const ref = view.refPose ? view.refPose() : null;
      if (ref) drawBaselines(ctx, ref, W, H);
    }
    ctx.restore();
  }

  // =====================================================================
  // 7. DOM refs
  // =====================================================================
  let el = {};
  function cacheEls() {
    el = {
      header: $('.app-header'),
      tabs: $$('.tab'),
      navBtns: $$('.nav-btn'),
      btnDemo: $('#btn-demo'), btnUpload: $('#btn-upload'), btnLiveCam: $('#btn-live-cam'), fileInput: $('#file-input'), demoPick: $('#demo-pick'),
      demoPickBtns: $$('#demo-pick .seg-btn'), sourceHint: $('#source-hint'),
      stageWrap: $('#stage-wrap'), stageCanvas: $('#stage-canvas'), stageEmpty: $('#stage-empty'),
      stageLoading: $('#stage-loading'), loadingText: $('#loading-text'),
      badgeMode: $('#badge-mode'), badgePhase: $('#badge-phase'),
      liveCard: $('#live-card'), liveStatus: $('#live-status'), liveAlert: $('#live-alert'),
      lhSpine: $('#lh-spine'), lhHeadup: $('#lh-headup'), lhSway: $('#lh-sway'),
      liveGuideToggle: $('#live-guide-toggle'), liveOrientBtns: $$('.live-orient .seg-btn'),
      liveTimerBtns: $$('.live-timer .seg-btn'), liveVoiceToggle: $('#live-voice-toggle'),
      btnLiveRef: $('#btn-live-ref'), btnLiveRec: $('#btn-live-rec'), btnLiveFlip: $('#btn-live-flip'), btnLiveExit: $('#btn-live-exit'),
      liveMsg: $('#live-msg'), liveMsgTitle: $('#live-msg-title'), liveMsgDesc: $('#live-msg-desc'), liveMsgActions: $('#live-msg-actions'),
      liveRetry: $('#live-retry'), liveFallbackDemo: $('#live-fallback-demo'), liveFallbackUpload: $('#live-fallback-upload'),
      liveHint: $('#live-hint'), liveCountdown: $('#live-countdown'), countdownNum: $('#countdown-num'),
      scoreCard: $('#score-card'), scoreNum: $('#score-num'), scoreGrade: $('#score-grade'), scoreBars: $('#score-bars'),
      drillCard: $('#drill-card'), drillSub: $('#drill-sub'), drillList: $('#drill-list'),
      growthCard: $('#growth-card'), growthSub: $('#growth-sub'), growthLatest: $('#growth-latest'), growthDelta: $('#growth-delta'),
      growthChart: $('#growth-chart'), growthMetrics: $('#growth-metrics'),
      shareDrill: $('#share-drill'),
      tgSkeleton: $('#tg-skeleton'), tgBaseline: $('#tg-baseline'), tgManual: $('#tg-manual'), legend: $('#legend'),
      frameReadout: $('#frame-readout'), engineStatus: $('#engine-status'), frameSlider: $('#frame-slider'),
      phaseGrid: $('#phase-grid'), phaseChips: $$('#phase-grid .phase-chip'),
      manualPanel: $('#manual-panel'), manualPhaseLabel: $('#manual-phase-label'), golfdbLine: $('#golfdb-line'),
      metricGrid: $('#metric-grid'), proxyLine: $('#proxy-line'),
      btnShare: $('#btn-sharecard'), btnSave: $('#btn-save'),
      selA: $('#sel-a'), selB: $('#sel-b'), cmpA: $('#cmp-a'), cmpB: $('#cmp-b'),
      cmpAName: $('#cmp-a-name'), cmpBName: $('#cmp-b-name'), cmpAStats: $('#cmp-a-stats'), cmpBStats: $('#cmp-b-stats'),
      cmpPlay: $('#cmp-play'), cmpSlider: $('#cmp-slider'), cmpPhase: $('#cmp-phase'),
      dHeadup: $('#d-headup'), dSway: $('#d-sway'), dSpine: $('#d-spine'), dTempo: $('#d-tempo'),
      recCount: $('#rec-count'), recList: $('#rec-list'), recEmpty: $('#rec-empty'), btnClearAll: $('#btn-clear-all'),
      btnEmptyDemo: $('#btn-empty-demo'),
      setRecCount: $('#set-rec-count'), btnSettingsClear: $('#btn-settings-clear'),
      swSkeleton: $('#sw-skeleton'), swBaseline: $('#sw-baseline'), swWatermark: $('#sw-watermark'),
      toast: $('#toast'), sheet: $('#share-sheet'), sharePreview: $('#share-preview'), shareFormatBtns: $$('#share-format .seg-btn'),
      shareDownload: $('#share-download'), shareClose: $('#share-close'), shareClose2: $('#share-close-2'), shareNote: $('#share-note'),
      videoHost: $('#video-host')
    };
  }

  let toastTimer = null;
  function toast(msg, ms) {
    const t = el.toast;
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2600);
  }

  // =====================================================================
  // 8. 탭
  // =====================================================================
  function activateTab(tab) {
    if (!tab) return;
    if (tab !== 'analyze' && liveSessionOpen()) closeLiveCamera({ restore: true });
    state.tab = tab;
    el.tabs.forEach((s) => { const on = s.dataset.tab === tab; s.classList.toggle('active', on); s.hidden = !on; });
    el.navBtns.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    if (tab === 'compare') { refreshCompareSelects(); ensureCompareViews().then(renderCompare); }
    if (tab === 'records') renderRecords();
    if (tab === 'settings') syncSettingsUI();
    if (tab === 'analyze') { requestAnimationFrame(fitStageCanvas); }
    stopComparePlay();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }

  // =====================================================================
  // 9. 분석 탭 — 무대 렌더
  // =====================================================================
  function liveView(swing) {
    return {
      mode: swing.mode, W: swing.W, H: swing.H, videoEl: swing.videoEl,
      poseAt: (f) => (swing.manualMode ? null : livePoseExact(swing, f)),
      imageForFrame: null,
      refPose: () => {
        const a = anchorPoseForPhase(swing, 'address');
        return refFromAnchor(a);
      }
    };
  }

  function fitStageCanvas() {
    const c = el.stageCanvas;
    const L = state.live;
    const liveOn = !!(L && L.active && L.W && L.H);
    const fullLive = liveOn && document.body.classList.contains('camera-fullscreen');
    const dims = liveOn ? { W: L.W, H: L.H } : (state.swing ? { W: state.swing.W, H: state.swing.H } : null);
    if (!dims) { c.style.display = 'none'; el.stageWrap.style.width = ''; return; }
    c.style.display = 'block';
    const W = dims.W, H = dims.H, ar = W / H;
    if (fullLive) {
      // 풀스크린 실시간 카메라: 뷰포트를 가득 채우는 cover 스케일(비율 유지, 남는 쪽은 잘라냄)
      const vw = window.innerWidth, vh = window.innerHeight;
      const s = Math.max(vw / W, vh / H);
      const dw = Math.max(2, Math.round(W * s)), dh = Math.max(2, Math.round(H * s));
      L.renderScale = Math.min(2.5, Math.max(1, dw / W));
      c.width = Math.max(2, Math.round(W * L.renderScale));
      c.height = Math.max(2, Math.round(H * L.renderScale));
      c.style.width = dw + 'px';
      c.style.height = dh + 'px';
      el.stageWrap.style.width = '';
      drawLiveStage();
      return;
    }
    L.renderScale = 1;
    // 부모 카드의 안쪽 폭 기준 (stage가 캔버스에 맞게 줄어도 재계산이 흔들리지 않도록)
    const parentW = el.stageWrap.parentElement ? el.stageWrap.parentElement.clientWidth - 18 : el.stageWrap.clientWidth;
    const availW = Math.max(120, Math.min(parentW, 560));
    const desktop = window.innerWidth >= 720;
    const maxH = Math.min(Math.round(window.innerHeight * (desktop ? 0.44 : 0.365)), desktop ? 520 : 440);
    let w = availW, h = w / ar;
    if (h > maxH) { h = maxH; w = h * ar; }
    c.width = W; c.height = H;
    c.style.width = Math.round(w) + 'px';
    c.style.height = Math.round(h) + 'px';
    el.stageWrap.style.width = Math.round(w) + 'px';
    if (liveOn) { drawLiveStage(); return; }
    drawStage();
  }

  function updateStageBadges() {
    const s = state.swing;
    if (!s) { el.badgeMode.hidden = true; el.badgePhase.hidden = true; return; }
    el.badgeMode.hidden = false;
    if (s.mode === 'demo') { el.badgeMode.textContent = 'DEMO · 데모'; el.badgeMode.className = 'sbadge sbadge-demo'; }
    else { el.badgeMode.textContent = '내 영상'; el.badgeMode.className = 'sbadge'; }
    const hit = PHASES.find((ph) => s.phases[ph] === state.currentFrame);
    if (hit) { el.badgePhase.hidden = false; el.badgePhase.textContent = '📍 ' + PHASE_KO[hit]; }
    else el.badgePhase.hidden = true;
  }

  function drawStage() {
    const s = state.swing;
    updateStageBadges();
    if (!s) return;
    el.stageEmpty.hidden = true;
    const canvas = el.stageCanvas;
    drawSwingFrame(canvas, liveView(s), state.currentFrame, { skeleton: state.showSkeleton, baselines: state.showBaselines });
    if (state.manualMode) drawManualHandles(canvas.getContext('2d'), s);
  }

  // 영상 시크(드래그 중 요청 합치기)
  let seeking = false, pendingSeekFrame = null;
  function requestVideoSeek(frameIdx) {
    const s = state.swing;
    if (!s || s.mode !== 'video' || !s.videoEl) { drawStage(); return; }
    const v = s.videoEl;
    if (seeking) { pendingSeekFrame = frameIdx; return; }
    const t = s.frameTimes[frameIdx];
    if (Math.abs(v.currentTime - t) < 0.025) { drawStage(); return; }
    seeking = true;
    try { v.currentTime = Math.min(t, Math.max(0, (v.duration || t) - 0.02)); } catch (e) { seeking = false; drawStage(); }
  }
  function onVideoSeeked() {
    seeking = false;
    drawStage();
    if (pendingSeekFrame != null) { const f = pendingSeekFrame; pendingSeekFrame = null; requestVideoSeek(f); }
  }

  // =====================================================================
  // 10. 분석 탭 UI 갱신
  // =====================================================================
  function setEngineStatus(text, cls) {
    el.engineStatus.textContent = text;
    el.engineStatus.className = 'engine-status' + (cls ? ' ' + cls : '');
    el.engineStatus.title = text;
  }

  function renderAnalyzeUI() {
    const s = state.swing;
    const has = !!s;
    el.frameSlider.disabled = !has;
    el.btnShare.disabled = !has;
    el.btnSave.disabled = !has;
    el.tgManual.disabled = !has;
    el.tgManual.classList.toggle('on', has && state.manualMode);
    el.tgManual.setAttribute('aria-pressed', String(!!(has && state.manualMode)));
    el.tgSkeleton.classList.toggle('on', state.showSkeleton);
    el.tgSkeleton.setAttribute('aria-pressed', String(state.showSkeleton));
    el.tgBaseline.classList.toggle('on', state.showBaselines);
    el.tgBaseline.setAttribute('aria-pressed', String(state.showBaselines));
    el.stageWrap.classList.toggle('manual', !!(has && state.manualMode));
    el.manualPanel.hidden = !(has && state.manualMode);
    el.demoPick.hidden = !(has && s.mode === 'demo');
    el.demoPickBtns.forEach((b) => b.classList.toggle('on', !!(has && s.mode === 'demo' && b.dataset.demo === s.demoKey)));
    el.manualPhaseLabel.textContent = PHASE_KO[state.manualPhase] || '';
    el.metricGrid.classList.toggle('dimmed', !has);

    if (!has) {
      el.sourceHint.hidden = false;
      el.sourceHint.textContent = '영상 없이도 내장 데모 스윙으로 모든 기능을 바로 확인할 수 있어요. 내 영상은 기기 밖으로 전송되지 않습니다.';
      el.frameReadout.textContent = '프레임 — / —';
      el.frameSlider.max = 47; el.frameSlider.value = 0;
      el.phaseChips.forEach((c) => { c.classList.remove('is-current', 'editing'); $('[data-time]', c).textContent = '—'; });
      el.golfdbLine.hidden = true;
      el.proxyLine.hidden = true;
      el.stageEmpty.hidden = false;
      el.badgeMode.hidden = true; el.badgePhase.hidden = true;
      renderMetricsUI();
      setEngineStatus(state.live.active ? '실시간 카메라 코칭' : '대기');
      return;
    }

    el.frameSlider.max = s.frameCount - 1;
    el.frameSlider.value = state.currentFrame;
    updateFrameReadout();

    el.phaseChips.forEach((c) => {
      const ph = c.dataset.phase;
      const fi = s.phases[ph];
      const t = s.frameTimes && s.frameTimes[fi] != null ? s.frameTimes[fi] : 0;
      $('[data-time]', c).textContent = t.toFixed(2) + '초';
      c.classList.toggle('is-current', fi === state.currentFrame);
      c.classList.toggle('editing', state.manualMode && state.manualPhase === ph);
    });

    if (s.mode === 'demo') {
      setEngineStatus(s.manualMode ? '수동 기준점 모드' : '데모 랜드마크 · 자동 계산', s.manualMode ? 'warn' : '');
    } else if (s.analyzing) {
      setEngineStatus($('#loading-text').textContent || '분석 중…');
    } else if (s.manualMode) {
      setEngineStatus('수동 기준점 모드 (자동 감지 실패)', 'warn');
    } else if (s.source === 'mediapipe') {
      setEngineStatus(`MediaPipe 자동 감지 · ${s.detectedCount}/${s.frameCount} 프레임`);
    } else {
      setEngineStatus('대기');
    }

    // GolfDB 8단계
    const ph = s.phases;
    if (ph.top > ph.address && ph.impact > ph.top) {
      const f2 = Math.round(ph.address + (ph.top - ph.address) * 0.3);
      const f3 = Math.round(ph.address + (ph.top - ph.address) * 0.65);
      const f5 = Math.round(ph.top + (ph.impact - ph.top) * 0.5);
      const f7 = Math.round(ph.impact + (ph.finish - ph.impact) * 0.5);
      el.golfdbLine.hidden = false;
      el.golfdbLine.innerHTML = '<b>GolfDB 8단계 매핑</b> — ① 어드레스 ' + (ph.address + 1) + ' · ② 토우업 ' + (f2 + 1) + ' · ③ 미드 백스윙 ' + (f3 + 1)
        + ' · ④ 백스윙 탑 ' + (ph.top + 1) + ' · ⑤ 미드 다운스윙 ' + (f5 + 1) + ' · ⑥ 임팩트 ' + (ph.impact + 1)
        + ' · ⑦ 미드 팔로우스루 ' + (f7 + 1) + ' · ⑧ 피니시 ' + (ph.finish + 1) + ' (프레임)';
    } else {
      el.golfdbLine.hidden = true;
    }
    renderMetricsUI();
  }

  function updateFrameReadout() {
    const s = state.swing;
    if (!s) return;
    const t = s.frameTimes[state.currentFrame] != null ? s.frameTimes[state.currentFrame] : 0;
    el.frameReadout.textContent = `프레임 ${state.currentFrame + 1} / ${s.frameCount} · ${t.toFixed(2)}초`;
  }

  function setMetricCard(id, level, valueText, subText) {
    const card = $(id);
    if (!card) return;
    const badge = $('[data-badge]', card);
    badge.textContent = LEVEL_KO[level] || '—';
    badge.className = 'badge ' + (level || 'na');
    $('[data-value]', card).textContent = valueText;
    $('[data-sub]', card).textContent = subText;
  }

  function renderMetricsUI() {
    const s = state.swing;
    const m = s && s.metrics;
    if (!m) {
      setMetricCard('#m-headup', 'na', '—', '어드레스 대비 머리 높이 변화');
      setMetricCard('#m-sway', 'na', '—', '백스윙 탑 골반 좌우 이동');
      setMetricCard('#m-spine', 'na', '—', '어드레스 → 임팩트 기울기 변화');
      setMetricCard('#m-tempo', 'na', '—', '백스윙 : 다운스윙 시간 비');
      el.proxyLine.hidden = true;
      renderScoreUI(null);
      renderDrills(null);
      return;
    }
    const h = m.headUp;
    setMetricCard('#m-headup', h.level, fmtSigned(h.signed, 1) + '%',
      (h.signed >= 0 ? '머리 상승' : '머리 하강') + ' · 어깨~골반 길이 대비');
    const sw = m.sway;
    setMetricCard('#m-sway', sw.level, sw.topAbs.toFixed(1) + '%',
      (sw.top >= 0 ? '오른쪽' : '왼쪽') + ' 이동 · 임팩트 ' + fmtSigned(sw.impact, 1) + '%');
    const sp = m.spine;
    setMetricCard('#m-spine', sp.level, sp.abs.toFixed(1) + '°',
      '어드레스 ' + sp.addrDeg.toFixed(1) + '° → 임팩트 ' + sp.impactDeg.toFixed(1) + '°');
    const tp = m.tempo;
    if (tp.valid) setMetricCard('#m-tempo', tp.level, tp.ratio.toFixed(1) + ' : 1', '백스윙 ' + tp.backSec.toFixed(2) + '초 : 다운 ' + tp.downSec.toFixed(2) + '초');
    else setMetricCard('#m-tempo', 'na', '—', '단계 순서를 확인하세요 (어드레스 < 탑 < 임팩트)');

    if (s.shoulderTurn != null) {
      const v = s.shoulderTurn.shrinkPct;
      el.proxyLine.hidden = false;
      el.proxyLine.textContent = '보조(판정 제외) · 어깨선 회전 근사: 탑에서 어깨선 폭 ' + (v >= 0 ? v.toFixed(0) + '% 수축' : Math.abs(v).toFixed(0) + '% 확장') + ' (2D 근사)';
    } else {
      el.proxyLine.hidden = true;
    }
    renderScoreUI(m);
    renderDrills(m);
  }

  // =====================================================================
  // 10.5 종합 점수 · 맞춤 교정 드릴
  // =====================================================================
  function scoreFromValue(v, good, warn) {
    if (v == null || !isFinite(v)) return null;
    if (v <= good) return 100;
    if (v <= warn) return 100 - (v - good) / Math.max(0.0001, warn - good) * 40;
    return Math.max(0, 60 - (v - warn) / Math.max(0.0001, warn) * 60);
  }
  function metricScores(m) {
    if (!m) return null;
    const hs = scoreFromValue(m.headUp ? m.headUp.abs : null, THRESH.headUp.good, THRESH.headUp.warn);
    const ss = scoreFromValue(m.sway ? m.sway.topAbs : null, THRESH.sway.good, THRESH.sway.warn);
    const ps = scoreFromValue(m.spine ? m.spine.abs : null, THRESH.spine.good, THRESH.spine.warn);
    let ts = null;
    if (m.tempo && m.tempo.valid) {
      const dev = Math.abs(m.tempo.ratio - 3.0);
      ts = dev <= 0.5 ? 100 : dev <= 1.5 ? 100 - (dev - 0.5) / 1.0 * 40 : Math.max(0, 60 - (dev - 1.5) / 1.5 * 60);
    }
    const arr = [hs, ss, ps, ts].filter((v) => v != null);
    const total = arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;
    return { headup: hs, sway: ss, spine: ps, tempo: ts, total };
  }
  function computeScore(m) { const sc = metricScores(m); return sc ? sc.total : null; }
  function scoreGrade(score) {
    if (score == null) return '—';
    if (score >= 85) return '훌륭';
    if (score >= 70) return '좋음';
    if (score >= 55) return '보통';
    return '개선 필요';
  }

  const DRILL_INFO = {
    headup: {
      label: '헤드업',
      title: '벽 보고 머리 고정 드릴',
      how: '벽에서 5cm 떨어진 곳에 이마를 대고 어드레스 자세를 잡습니다. 머리가 벽에서 떨어지지 않게 하프 스윙 10회 × 3세트. 한 번이라도 떨어지면 그 스윙은 세지 않습니다.',
      cue: '임팩트 후 1초 동안 공 있던 자리를 계속 응시'
    },
    sway: {
      label: '스웨이',
      title: '오른발 체중 고정 · 힙 터치 드릴',
      how: '정면 촬영. 뒤꿈치 쪽(오른발) 바깥에 물병을 세우고, 백스윙 때 골반이 바깥으로 밀려 물병을 건드리지 않게 하프 스윙 10회 × 3세트. 골반은 뒤쪽 허벅지 위에서 회전만 합니다.',
      cue: '백스윙 탑에서 “오른쪽 엉덩이에 체중” 한 번 더 확인'
    },
    spine: {
      label: '척추 각도',
      title: '클럽 등 대고 힙 힌지 드릴',
      how: '클럽 샤프트를 등 뒤 척추에 대고 어드레스 각도를 만든 뒤, 팔만 들어 하프 스윙 10회 × 3세트. 임팩트까지 클럽이 등에서 떨어지지 않게 유지합니다.',
      cue: '임팩트에서 엉덩이를 뒤로 살짝 밀며 키를 유지'
    },
    tempo: {
      label: '템포',
      title: '3:1 리듬 카운트 드릴',
      how: '메트로놈 60bpm에 맞춰 “하나-둘-셋” 하고 백스윙, “치” 하고 다운스윙. 백스윙 3초 : 다운스윙 1초 리듬으로 하프 스윙 10회 × 3세트.',
      cue: '“백스윙은 천천히, 다운은 그냥 떨어뜨린다”고 말하며'
    }
  };

  function drillsFor(m) {
    if (!m) return { items: [], allGood: false };
    const cand = [];
    const push = (key, level, valueText) => {
      if (level !== 'warn' && level !== 'bad') return;
      const info = DRILL_INFO[key];
      cand.push({ key, level, bad: level === 'bad', label: info.label, valueText, title: info.title, how: info.how, cue: info.cue });
    };
    push('headup', m.headUp.level, fmtSigned(m.headUp.signed, 1) + '%');
    push('sway', m.sway.level, m.sway.topAbs.toFixed(1) + '%');
    push('spine', m.spine.level, m.spine.abs.toFixed(1) + '°');
    push('tempo', m.tempo.level, m.tempo.valid ? m.tempo.ratio.toFixed(1) + ' : 1' : '—');
    cand.sort((a, b) => Number(b.bad) - Number(a.bad));
    return { items: cand, allGood: cand.length === 0 };
  }

  function renderScoreUI(m) {
    if (!el.scoreCard) return;
    if (!m) { el.scoreCard.hidden = true; return; }
    el.scoreCard.hidden = false;
    const sc = metricScores(m);
    const total = sc && sc.total != null ? sc.total : null;
    el.scoreNum.textContent = total == null ? '—' : String(total);
    el.scoreGrade.textContent = scoreGrade(total);
    el.scoreGrade.className = 'score-grade' + (total == null ? ' na' : total >= 85 ? ' great' : total >= 70 ? ' good' : total >= 55 ? ' mid' : ' low');
    const bars = [['headup', '헤드업', sc && sc.headup], ['sway', '스웨이', sc && sc.sway], ['spine', '척추각', sc && sc.spine], ['tempo', '템포', sc && sc.tempo]];
    el.scoreBars.innerHTML = bars.map(([key, name, val]) => {
      const v = val == null ? null : Math.round(val);
      const cl = v == null ? 'na' : v >= 85 ? 'good' : v >= 60 ? 'warn' : 'bad';
      return `<div class="sb-row ${cl}" data-score="${key}"><span class="sb-name">${name}</span><span class="sb-track"><i data-bar style="width:${v == null ? 0 : v}%"></i></span><b data-score-val>${v == null ? '—' : v}</b></div>`;
    }).join('');
  }

  function renderDrills(m) {
    if (!el.drillCard) return;
    if (!m) { el.drillCard.hidden = true; el.drillList.innerHTML = ''; return; }
    const res = drillsFor(m);
    el.drillCard.hidden = false;
    if (res.allGood) {
      el.drillSub.textContent = '4개 지표 모두 양호';
      el.drillList.innerHTML = '<div class="drill-good"><b>4개 지표 모두 양호 구간이에요.</b><span>오늘은 유지 드릴 — 3:1 리듬 카운트 드릴(백스윙 “하나-둘-셋” · 다운 “치”) 10회 × 3세트로 템포를 다져 보세요.</span></div>';
      return;
    }
    el.drillSub.textContent = `${res.items.length}개 항목 맞춤 처방 · 나쁜 항목부터`;
    el.drillList.innerHTML = res.items.map((it) =>
      `<article class="drill-item ${it.level}" data-drill="${it.key}">
        <div class="drill-head"><span class="badge ${it.level}">${LEVEL_KO[it.level]}</span><b>${escapeHtml(it.label)} ${escapeHtml(it.valueText)}</b><span class="drill-dose">10회 × 3세트</span></div>
        <div class="drill-title">${escapeHtml(it.title)}</div>
        <p class="drill-how">${escapeHtml(it.how)}</p>
        <div class="drill-cue">💡 ${escapeHtml(it.cue)}</div>
      </article>`).join('');
  }

  // =====================================================================
  // 11. 데모 로드 / 영상 업로드 / MediaPipe 분석
  // =====================================================================
  function setLoading(show, text) {
    el.stageLoading.hidden = !show;
    if (text) el.loadingText.textContent = text;
  }

  function resetSwing() {
    if (state.swing && state.swing.videoEl) {
      try { state.swing.videoEl.pause(); } catch (e) { /* ignore */ }
    }
    releaseActiveVideoUrl();
    state.swing = null;
    state.currentFrame = 0;
    state.manualMode = false;
    state.manualPhase = 'address';
    seeking = false; pendingSeekFrame = null;
    el.stageCanvas.style.display = 'none';
    el.stageWrap.style.width = '';
    el.stageEmpty.hidden = false;
    renderAnalyzeUI();
  }

  function loadDemo(demoKey) {
    demoKey = demoKey === 'before' ? 'before' : 'after';
    resetSwing();
    const s = makeDemoSwing(demoKey);
    state.swing = s;
    state.currentFrame = Math.round(DEMO.phases.impact / 2 + 6); // 어드레스~탑 사이가 아닌, 탑 즈음(가독성)
    state.currentFrame = DEMO.phases.top; // 데모에서 가장 보기 좋은 자세(탑)에서 시작
    state.manualMode = false;
    state.manualPhase = 'address';
    el.sourceHint.hidden = true;
    fitStageCanvas();
    renderAnalyzeUI();
    drawStage();
  }

  function releaseActiveVideoUrl() {
    if (releaseActiveVideoUrl._url) { try { URL.revokeObjectURL(releaseActiveVideoUrl._url); } catch (e) { /* ignore */ } releaseActiveVideoUrl._url = null; }
  }

  async function handleFile(file) {
    if (!file) return;
    if (!/^video\//.test(file.type) && !/\.(mp4|mov|m4v|webm|ogv|ogg)$/i.test(file.name || '')) {
      toast('영상 파일(mp4 · mov · webm)을 선택해 주세요.');
      return;
    }
    if (file.size > 300 * 1024 * 1024) { toast('영상이 너무 커요. 300MB 이하의 짧은 클립을 사용해 주세요.'); return; }

    resetSwing();
    setLoading(true, '영상을 여는 중…');

    const url = URL.createObjectURL(file);
    releaseActiveVideoUrl._url = url;
    const video = document.createElement('video');
    video.src = url; video.muted = true; video.playsInline = true; video.preload = 'auto';
    video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
    el.videoHost.appendChild(video);
    video.addEventListener('seeked', onVideoSeeked);

    let ok = await new Promise((resolve) => {
      const to = setTimeout(() => resolve(false), 12000);
      video.addEventListener('loadedmetadata', () => { clearTimeout(to); resolve(true); }, { once: true });
      video.addEventListener('error', () => { clearTimeout(to); resolve(false); }, { once: true });
    });
    if (!ok || !video.videoWidth || !video.videoHeight) {
      setLoading(false);
      el.videoHost.innerHTML = '';
      releaseActiveVideoUrl();
      toast('이 브라우저에서 재생할 수 없는 영상 형식이에요. mp4(H.264) 또는 webm으로 다시 시도해 주세요.');
      return;
    }
    // 메타데이터가 왔지만 첫 프레임은 아직 디코딩 전인 경우를 대비
    try { video.currentTime = 0.001; } catch (e) { /* ignore */ }

    const ar = video.videoWidth / video.videoHeight;
    let W, H;
    if (ar >= 1) { W = 720; H = Math.round(720 / ar); } else { H = 720; W = Math.round(720 * ar); }
    const dur = Math.min(video.duration || 1, 60);
    if ((video.duration || 0) > 12) toast('영상이 길어요. 1~5초짜리 스윙 1회 클립을 권장합니다.', 3200);
    const N = clamp(Math.round(dur * 6) + 4, 12, 34);
    const frameTimes = Array.from({ length: N }, (_, i) => +(i / (N - 1) * Math.max(0.05, dur - 0.06)).toFixed(4));
    const phases = { address: Math.round((N - 1) * 0.06), top: Math.round((N - 1) * 0.40), impact: Math.round((N - 1) * 0.55), finish: Math.round((N - 1) * 0.86) };

    const swing = {
      mode: 'video', demoKey: null, source: 'pending', fileName: file.name || '내 영상',
      W, H, frameCount: N, fps: (N - 1) / Math.max(0.05, dur), duration: dur, frameTimes,
      phases, frames: new Array(N).fill(null), manual: null, manualMode: false, videoEl: video,
      metrics: null, shoulderTurn: null, analyzing: true, detectedCount: 0, autoPhases: null
    };
    state.swing = swing;
    state.currentFrame = 0;
    state.manualMode = false;
    el.sourceHint.hidden = false;
    el.sourceHint.textContent = `${swing.fileName} · ${video.videoWidth}×${video.videoHeight} · ${dur.toFixed(1)}초 · 분석 프레임 ${N}개`;
    fitStageCanvas();
    renderAnalyzeUI();
    drawStage();

    // ---- MediaPipe 자동 감지 시도 ----
    setLoading(true, 'MediaPipe 포즈 모델 준비 중…');
    setEngineStatus('MediaPipe 준비 중…');
    let landmarker = null;
    try {
      landmarker = await withTimeout(loadPoseLandmarker(), 20000, 'MediaPipe 로드');
    } catch (err) {
      landmarker = null;
    }
    if (!landmarker) {
      finishToManual(swing, '자동 포즈 감지를 불러오지 못했어요(오프라인·CDN 차단·브라우저 제한). 수동 기준점 모드로 전환합니다.');
      return;
    }

    let okCount = 0;
    try {
      for (let i = 0; i < N; i++) {
        if (state.swing !== swing) return; // 그 사이 다른 동작으로 바뀜
        setLoading(true, `포즈 분석 중 ${i + 1}/${N}`);
        setEngineStatus(`포즈 분석 중 ${i + 1}/${N}`);
        // 시크 후 프레임 준비 대기
        await seekVideo(video, frameTimes[i]);
        const ts = nextPoseTs();
        let res = null;
        try { res = landmarker.detectForVideo(video, ts); } catch (e) { res = null; }
        if (res && res.landmarks && res.landmarks[0]) {
          const pose = jointsFromLandmarks(res.landmarks[0], W, H);
          if (pose) { swing.frames[i] = { pose }; okCount++; }
        }
        await nextPaint();
      }
    } catch (err) {
      okCount = swing.frames.filter((f) => f && f.pose).length;
      console.warn('swingcheck: pose scan error', err);
    }
    if (state.swing !== swing) return;

    swing.analyzing = false;
    swing.detectedCount = okCount;
    setLoading(false);

    if (okCount >= Math.max(3, Math.floor(N * 0.25))) {
      // 자동 성공
      swing.source = 'mediapipe';
      swing.manualMode = false;
      const auto = autoPhasesFromPoses(swing.frames, swing.frameTimes, W, H);
      if (auto) { swing.autoPhases = auto; swing.phases = auto; }
      recomputeMetrics();
      state.currentFrame = swing.phases.impact;
      renderAnalyzeUI();
      requestVideoSeek(state.currentFrame);
      drawStage();
      toast(`MediaPipe 포즈 감지 완료 (${okCount}/${N} 프레임). 단계가 자동 제안됐어요 — 필요하면 슬라이더로 조정하세요.`, 3400);
    } else {
      finishToManual(swing, '영상에서 사람 포즈를 충분히 찾지 못했어요. 수동 기준점 모드로 전환합니다 — 머리·어깨·골반 점 3개를 몸에 맞게 드래그하세요.');
    }
  }

  function seekVideo(video, t) {
    return new Promise((resolve) => {
      let done = false;
      const finish = () => { if (done) return; done = true; video.removeEventListener('seeked', finish); clearTimeout(to); resolve(); };
      const to = setTimeout(finish, 1500);
      video.addEventListener('seeked', finish);
      const target = Math.min(t, Math.max(0, (video.duration || t) - 0.015));
      if (Math.abs(video.currentTime - target) < 0.004 && video.readyState >= 2) { finish(); return; }
      try { video.currentTime = target; } catch (e) { finish(); }
    });
  }

  function defaultManualAnchors() {
    const base = { head: { x: 0.55, y: 0.30 }, shoulder: { x: 0.52, y: 0.42 }, hip: { x: 0.46, y: 0.60 } };
    const clone = () => JSON.parse(JSON.stringify(base));
    return { address: clone(), top: clone(), impact: clone(), finish: clone() };
  }

  function finishToManual(swing, message) {
    swing.analyzing = false;
    swing.source = 'manual';
    swing.manualMode = true;
    if (!swing.manual) swing.manual = defaultManualAnchors();
    state.manualMode = true;
    state.manualPhase = 'address';
    state.currentFrame = swing.phases.address;
    setLoading(false);
    recomputeMetrics();
    renderAnalyzeUI();
    requestVideoSeek(state.currentFrame);
    drawStage();
    toast(message, 4200);
  }

  function enterManualFromCurrent() {
    const s = state.swing;
    if (!s) return;
    // 현재 포즈(자동/데모)에서 기준점 초기화
    const manual = {};
    for (const ph of PHASES) {
      const a = s.manualMode && s.manual[ph] ? s.manual[ph] : (() => {
        const p = livePoseNearest(s, s.phases[ph], 3);
        if (!p) return null;
        const W = s.W, H = s.H;
        const head = p.head, sc = p.manualOnly ? p.shoulderCenter : mid(p.lShoulder, p.rShoulder), hc = p.manualOnly ? p.hipCenter : mid(p.lHip, p.rHip);
        return { head: { x: head.x / W, y: head.y / H }, shoulder: { x: sc.x / W, y: sc.y / H }, hip: { x: hc.x / W, y: hc.y / H } };
      })();
      manual[ph] = a || defaultManualAnchors()[ph];
    }
    s.manual = manual;
    s.manualMode = true;
    state.manualMode = true;
    state.manualPhase = 'address';
    state.currentFrame = s.phases.address;
    recomputeMetrics();
    renderAnalyzeUI();
    if (s.mode === 'video') requestVideoSeek(state.currentFrame); else drawStage();
    drawStage();
    toast('수동 기준점 모드입니다. 단계 버튼을 누르고 점 3개를 드래그해 맞춰 보세요.', 3200);
  }

  function leaveManualMode() {
    const s = state.swing;
    if (!s) return;
    if (s.mode === 'video' && s.source === 'manual') {
      toast('자동 감지에 실패한 영상이라 수동 기준점 모드로만 계산할 수 있어요.', 2600);
      return;
    }
    s.manualMode = false;
    state.manualMode = false;
    recomputeMetrics();
    renderAnalyzeUI();
    drawStage();
  }

  // ---- 수동 핸들 드래그 ----
  function canvasPointFromEvent(e) {
    const s = state.swing;
    const c = el.stageCanvas;
    const r = c.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * s.W;
    const y = ((e.clientY - r.top) / r.height) * s.H;
    return { x, y };
  }
  function hitManualHandle(pt) {
    const s = state.swing;
    const m = s && s.manual && s.manual[state.manualPhase];
    if (!m) return null;
    const W = s.W, H = s.H;
    const cand = [
      { k: 'head', x: m.head.x * W, y: m.head.y * H },
      { k: 'shoulder', x: m.shoulder.x * W, y: m.shoulder.y * H },
      { k: 'hip', x: m.hip.x * W, y: m.hip.y * H }
    ];
    let best = null, bd = 44;
    for (const c of cand) {
      const d = Math.hypot(c.x - pt.x, c.y - pt.y);
      if (d < bd) { bd = d; best = c.k; }
    }
    return best;
  }
  function onStagePointerDown(e) {
    const s = state.swing;
    if (!s || !state.manualMode) return;
    const pt = canvasPointFromEvent(e);
    const hit = hitManualHandle(pt);
    if (!hit) return;
    state.manualDrag = hit;
    try { el.stageCanvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    e.preventDefault();
  }
  function onStagePointerMove(e) {
    const s = state.swing;
    if (!s || !state.manualMode || !state.manualDrag) return;
    const pt = canvasPointFromEvent(e);
    const m = s.manual[state.manualPhase];
    m[state.manualDrag] = { x: clamp(pt.x / s.W, 0, 1), y: clamp(pt.y / s.H, 0, 1) };
    drawStage();
    e.preventDefault();
  }
  function onStagePointerUp(e) {
    if (!state.manualDrag) return;
    state.manualDrag = null;
    recomputeMetrics();
    renderAnalyzeUI();
    drawStage();
  }

  function assignPhase(phase) {
    const s = state.swing;
    if (!s) { toast('먼저 데모를 불러오거나 영상을 선택해 주세요.'); return; }
    s.phases[phase] = state.currentFrame;
    if (state.manualMode) state.manualPhase = phase;
    recomputeMetrics();
    renderAnalyzeUI();
    drawStage();
    toast(`${PHASE_KO[phase]} = 프레임 ${state.currentFrame + 1} (${(s.frameTimes[state.currentFrame] || 0).toFixed(2)}초)로 지정`, 1800);
  }

  // =====================================================================
  // 12. 스윙 저장 → 기록
  // =====================================================================
  function makeSnapshotCanvas(swing, frameIdx, maxSide) {
    const W = swing.W, H = swing.H;
    const scale = Math.min(1, (maxSide || 260) / Math.max(W, H));
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(W * scale)); c.height = Math.max(2, Math.round(H * scale));
    const ctx = c.getContext('2d');
    ctx.drawImage(el.stageCanvas, 0, 0, c.width, c.height); // 현재 무대(영상+오버레이) 복사
    return c;
  }

  async function rawVideoSnapshot(swing, frameIdx, maxSide) {
    const video = swing.videoEl;
    if (!video) return null;
    await seekVideo(video, swing.frameTimes[frameIdx]);
    const W = swing.W, H = swing.H;
    const scale = Math.min(1, (maxSide || 260) / Math.max(W, H));
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(W * scale)); c.height = Math.max(2, Math.round(H * scale));
    const ctx = c.getContext('2d');
    try { ctx.drawImage(video, 0, 0, c.width, c.height); } catch (e) { return null; }
    return c.toDataURL('image/jpeg', 0.68);
  }

  async function saveCurrentSwing() {
    const s = state.swing;
    if (!s) return;
    const btn = el.btnSave;
    btn.disabled = true; btn.textContent = '저장 중…';
    try {
      const poseByPhase = {};
      for (const ph of PHASES) {
        let pose = null;
        if (s.manualMode) {
          const m = s.manual && s.manual[ph];
          pose = m ? poseFromAnchorsNorm(m, s.W, s.H) : null;
        } else {
          const p = livePoseNearest(s, s.phases[ph], 2);
          pose = p || null;
        }
        poseByPhase[ph] = normalizePose(pose, s.W, s.H);
      }
      let snapshots = null;
      if (s.mode === 'video') {
        snapshots = {};
        const cur = state.currentFrame;
        for (const ph of PHASES) {
          snapshots[ph] = await rawVideoSnapshot(s, s.phases[ph], 260);
        }
        // 원래 보던 프레임으로 복귀
        await seekVideo(s.videoEl, s.frameTimes[cur]);
        state.currentFrame = cur;
        drawStage();
      }
      const now = new Date();
      const dateLabel = `${now.getMonth() + 1}월 ${now.getDate()}일 ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
      const name = s.mode === 'demo'
        ? `${DEMO.defs[s.demoKey].label} (데모)`
        : `${stripExt(s.fileName)} · ${dateLabel}`;
      const rec = {
        id: 'r' + now.getTime().toString(36) + Math.random().toString(36).slice(2, 6),
        name, createdAt: now.toISOString(),
        mode: s.mode, demoKey: s.demoKey || null,
        source: s.manualMode ? 'manual' : (s.mode === 'demo' ? 'demo' : 'mediapipe'),
        W: s.W, H: s.H, frameCount: s.frameCount, fps: s.fps, duration: s.duration,
        frameTimes: s.frameTimes, phases: Object.assign({}, s.phases),
        metrics: JSON.parse(JSON.stringify(s.metrics)),
        shoulderTurn: s.shoulderTurn ? Object.assign({}, s.shoulderTurn) : null,
        poseByPhase, snapshots
      };
      state.records.unshift(rec);
      if (state.records.length > MAX_RECORDS) state.records.length = MAX_RECORDS;
      if (persistRecords()) toast('저장했어요 — 기록 탭에서 다시 보고 비교할 수 있어요.');
      renderRecords();
      refreshCompareSelects();
    } catch (err) {
      console.warn('swingcheck: save failed', err);
      toast('저장 중 문제가 생겼어요. 다시 시도해 주세요.');
    } finally {
      btn.disabled = false; btn.textContent = '스윙 저장';
    }
  }
  function stripExt(name) { return String(name || '').replace(/\.[^.]+$/, '').slice(0, 42); }

  // =====================================================================
  // 13. 비교 탭
  // =====================================================================
  const recordImageCache = {}; // recId -> { promise, images:{phase:Image} }

  function compareSources() {
    const list = [
      { id: 'demo:before', name: '이전 스윙 (데모)', kind: 'demo', demoKey: 'before' },
      { id: 'demo:after', name: '교정 후 스윙 (데모)', kind: 'demo', demoKey: 'after' }
    ];
    state.records.forEach((r) => list.push({ id: r.id, name: r.name, kind: 'record', rec: r }));
    return list;
  }

  function refreshCompareSelects() {
    const srcs = compareSources();
    [el.selA, el.selB].forEach((sel, i) => {
      const cur = i === 0 ? state.compare.aId : state.compare.bId;
      sel.innerHTML = srcs.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.name)}</option>`).join('');
      if (srcs.some((s) => s.id === cur)) sel.value = cur;
      else sel.value = i === 0 ? 'demo:before' : 'demo:after';
    });
    if (!srcs.some((s) => s.id === state.compare.aId)) state.compare.aId = 'demo:before';
    if (!srcs.some((s) => s.id === state.compare.bId)) state.compare.bId = 'demo:after';
    if (state.compare.aId === state.compare.bId) state.compare.bId = state.compare.aId === 'demo:after' ? 'demo:before' : 'demo:after';
  }

  function loadRecordImages(rec) {
    if (recordImageCache[rec.id]) return recordImageCache[rec.id].promise;
    const images = {};
    const jobs = PHASES.map((ph) => new Promise((resolve) => {
      const src = rec.snapshots && rec.snapshots[ph];
      if (!src) { resolve(); return; }
      const img = new Image();
      img.onload = () => { images[ph] = img; resolve(); };
      img.onerror = () => resolve();
      img.src = src;
    }));
    const promise = Promise.all(jobs);
    recordImageCache[rec.id] = { promise, images };
    return promise;
  }

  function nearestPhaseKey(rec, frame) {
    let best = 'address', bd = Infinity;
    for (const ph of PHASES) {
      const d = Math.abs(rec.phases[ph] - frame);
      if (d < bd) { bd = d; best = ph; }
    }
    return best;
  }

  function buildCompareView(srcId) {
    const src = compareSources().find((s) => s.id === srcId);
    if (!src) return null;
    if (src.kind === 'demo') {
      const s = makeDemoSwing(src.demoKey);
      return {
        id: src.id, name: src.name, mode: 'demo', demoKey: src.demoKey,
        W: DEMO.W, H: DEMO.H, frameCount: DEMO.frames, phases: DEMO.phases, frameTimes: DEMO_FRAME_TIMES,
        metrics: s.metrics,
        poseAt: (f) => demoPose(src.demoKey, f),
        phaseForFrame: (f) => PHASES.reduce((a, ph) => Math.abs(DEMO.phases[ph] - f) < Math.abs(DEMO.phases[a] - f) ? ph : a, 'address'),
        refPose: () => refFromAnchor({
          head: demoPose(src.demoKey, DEMO.phases.address).head,
          shoulderCenter: mid(demoPose(src.demoKey, DEMO.phases.address).lShoulder, demoPose(src.demoKey, DEMO.phases.address).rShoulder),
          hipCenter: mid(demoPose(src.demoKey, DEMO.phases.address).lHip, demoPose(src.demoKey, DEMO.phases.address).rHip)
        })
      };
    }
    const rec = src.rec;
    if (rec.mode === 'demo' && rec.demoKey) {
      return {
        id: rec.id, name: rec.name, mode: 'demo', demoKey: rec.demoKey,
        W: rec.W || DEMO.W, H: rec.H || DEMO.H, frameCount: rec.frameCount || DEMO.frames,
        phases: rec.phases, frameTimes: rec.frameTimes || DEMO_FRAME_TIMES,
        metrics: rec.metrics,
        poseAt: (f) => demoPose(rec.demoKey, f),
        phaseForFrame: (f) => nearestPhaseKey(rec, f),
        refPose: () => {
          const ph = rec.phases.address;
          const p = demoPose(rec.demoKey, ph);
          return { head: p.head, shoulderCenter: mid(p.lShoulder, p.rShoulder), hipCenter: mid(p.lHip, p.rHip) };
        }
      };
    }
    // 영상 레코드: 단계 스냅샷 + 저장된 포즈
    const W = rec.W, H = rec.H;
    const poseCache = {};
    function poseOfPhase(ph) {
      if (ph in poseCache) return poseCache[ph];
      const p = rec.poseByPhase && rec.poseByPhase[ph];
      poseCache[ph] = p ? denormalizePose(p, W, H) : null;
      return poseCache[ph];
    }
    return {
      id: rec.id, name: rec.name, mode: 'video',
      W, H, frameCount: rec.frameCount, phases: rec.phases, frameTimes: rec.frameTimes,
      metrics: rec.metrics,
      poseAt: (f) => poseOfPhase(nearestPhaseKey(rec, f)),
      phaseForFrame: (f) => nearestPhaseKey(rec, f),
      imageForFrame: (f) => {
        const cache = recordImageCache[rec.id];
        return cache && cache.images[nearestPhaseKey(rec, f)] || null;
      },
      refPose: () => {
        const a = poseOfPhase('address');
        if (!a) return null;
        if (a.manualOnly) return { head: a.head, shoulderCenter: a.shoulderCenter, hipCenter: a.hipCenter };
        return { head: a.head, shoulderCenter: mid(a.lShoulder, a.rShoulder), hipCenter: mid(a.lHip, a.rHip) };
      }
    };
  }

  async function ensureCompareViews() {
    const c = state.compare;
    const needA = !c.views.a || c.views.a.id !== c.aId;
    const needB = !c.views.b || c.views.b.id !== c.bId;
    if (needA) c.views.a = buildCompareView(c.aId);
    if (needB) c.views.b = buildCompareView(c.bId);
    const jobs = [];
    for (const v of [c.views.a, c.views.b]) {
      if (v && v.mode === 'video') {
        const rec = state.records.find((r) => r.id === v.id);
        if (rec) jobs.push(loadRecordImages(rec));
      }
    }
    if (jobs.length) await Promise.all(jobs);
  }

  function sizeCompareCanvas(canvas, view) {
    if (!view) return;
    const targetW = 300;
    canvas.width = targetW;
    canvas.height = Math.round(targetW * view.H / view.W);
  }

  function setCompareProgress(p, fromSlider) {
    const c = state.compare;
    c.progress = clamp(p, 0, 100);
    if (!fromSlider) el.cmpSlider.value = Math.round(c.progress);
    const va = c.views.a, vb = c.views.b;
    if (!va || !vb) return;
    sizeCompareCanvas(el.cmpA, va); sizeCompareCanvas(el.cmpB, vb);
    const fa = Math.round(c.progress / 100 * (va.frameCount - 1));
    const fb = Math.round(c.progress / 100 * (vb.frameCount - 1));
    drawSwingFrame(el.cmpA, va, fa, { skeleton: state.showSkeleton, baselines: state.showBaselines });
    drawSwingFrame(el.cmpB, vb, fb, { skeleton: state.showSkeleton, baselines: state.showBaselines });
    const ph = va.phaseForFrame ? va.phaseForFrame(fa) : null;
    el.cmpPhase.textContent = ph ? PHASE_KO[ph] : '—';
  }

  function miniStatsHtml(metrics) {
    if (!metrics) return '<div class="row"><span>지표 없음</span></div>';
    const rows = [
      ['헤드업', fmtSigned(metrics.headUp.signed, 1) + '%', metrics.headUp.level],
      ['스웨이', metrics.sway.topAbs.toFixed(1) + '%', metrics.sway.level],
      ['척추각', metrics.spine.abs.toFixed(1) + '°', metrics.spine.level],
      ['템포', metrics.tempo.valid ? metrics.tempo.ratio.toFixed(1) + ' : 1' : '—', metrics.tempo.level]
    ];
    return rows.map(([name, val, lv]) =>
      `<div class="row"><span>${name}</span><span><b>${val}</b> <span class="lv ${lv}">${LEVEL_KO[lv] || '—'}</span></span></div>`).join('');
  }

  function deltaBadgeHtml(id, valsHtml, badgeText, cls) {
    const row = $(id);
    if (!row) return;
    $('[data-vals]', row).textContent = valsHtml;
    const b = $('[data-delta]', row);
    b.textContent = badgeText;
    b.className = 'badge ' + cls;
  }

  function renderCompareDeltas() {
    const c = state.compare;
    const va = c.views.a, vb = c.views.b;
    const ma = va && va.metrics, mb = vb && vb.metrics;
    if (!ma || !mb) {
      ['#d-headup', '#d-sway', '#d-spine', '#d-tempo'].forEach((id) => deltaBadgeHtml(id, '—', '—', 'na'));
      return;
    }
    function rowDelta(id, aVal, bVal, valUnit, deltaUnit, digits) {
      const d = bVal - aVal;
      const vals = `${aVal.toFixed(digits)}${valUnit} → ${bVal.toFixed(digits)}${valUnit} (${fmtSigned(d, digits)}${deltaUnit})`;
      let text, cls;
      const eps = 0.5 * Math.pow(10, -digits);
      if (d < -eps) { text = '개선 ' + fmtSigned(d, digits) + deltaUnit; cls = 'good'; }
      else if (d > eps) { text = '악화 ' + fmtSigned(d, digits) + deltaUnit; cls = 'bad'; }
      else { text = '비슷함'; cls = 'na'; }
      deltaBadgeHtml(id, vals, text, cls);
    }
    rowDelta('#d-headup', ma.headUp.abs, mb.headUp.abs, '%', '%p', 1);
    rowDelta('#d-sway', ma.sway.topAbs, mb.sway.topAbs, '%', '%p', 1);
    rowDelta('#d-spine', ma.spine.abs, mb.spine.abs, '°', '°', 1);
    // 템포: 방향이 아니라 B의 판정을 배지로
    const ta = ma.tempo, tb = mb.tempo;
    if (ta.valid && tb.valid) {
      const cls = tb.level;
      const text = tb.level === 'good' ? '양호' : (LEVEL_RANK[tb.level] > LEVEL_RANK[ta.level] ? '개선' : tb.level === 'warn' ? '주의' : '개선');
      deltaBadgeHtml('#d-tempo', `${ta.ratio.toFixed(1)} : 1 → ${tb.ratio.toFixed(1)} : 1`, text, cls);
    } else {
      deltaBadgeHtml('#d-tempo', '—', '—', 'na');
    }
  }

  function renderCompare() {
    const c = state.compare;
    const va = c.views.a, vb = c.views.b;
    if (!va || !vb) return;
    el.cmpAName.textContent = va.name;
    el.cmpBName.textContent = vb.name;
    el.cmpAStats.innerHTML = miniStatsHtml(va.metrics);
    el.cmpBStats.innerHTML = miniStatsHtml(vb.metrics);
    setCompareProgress(c.progress);
    renderCompareDeltas();
  }

  function stopComparePlay() {
    const c = state.compare;
    c.playing = false;
    if (c.raf) cancelAnimationFrame(c.raf);
    c.raf = null;
    if (el.cmpPlay) { el.cmpPlay.textContent = '▶ 재생'; el.cmpPlay.setAttribute('aria-pressed', 'false'); }
  }
  function stepComparePlay(ts) {
    const c = state.compare;
    if (!c.playing) return;
    if (!c.last) c.last = ts;
    const dt = ts - c.last; c.last = ts;
    let p = c.progress + dt / 1900 * 100; // 한 바퀴 ~1.9초
    if (p > 100) p = 0;
    setCompareProgress(p, true);
    c.raf = requestAnimationFrame(stepComparePlay);
  }
  function toggleComparePlay() {
    const c = state.compare;
    if (c.playing) { stopComparePlay(); return; }
    c.playing = true; c.last = 0;
    el.cmpPlay.textContent = '❚❚ 일시정지';
    el.cmpPlay.setAttribute('aria-pressed', 'true');
    c.raf = requestAnimationFrame(stepComparePlay);
  }

  // =====================================================================
  // 14. 진단 카드 (9:16 / 1:1)
  // =====================================================================
  const FONT = '"Pretendard Variable", Pretendard, "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';

  function shareViewForActiveSwing() {
    const s = state.swing;
    if (!s) return null;
    return {
      mode: s.mode, W: s.W, H: s.H, videoEl: s.videoEl,
      poseAt: (f) => {
        if (s.manualMode) {
          // 현재 프레임이 단계 프레임이면 그 앵커, 아니면 가까운 단계의 앵커
          let bestPh = null, bd = Infinity;
          for (const ph of PHASES) { const d = Math.abs(s.phases[ph] - f); if (d < bd) { bd = d; bestPh = ph; } }
          const m = s.manual[bestPh];
          return m ? poseFromAnchorsNorm(m, s.W, s.H) : null;
        }
        return livePoseExact(s, f);
      },
      imageForFrame: null,
      refPose: () => refFromAnchor(anchorPoseForPhase(s, 'address'))
    };
  }

  function fitSnapBox(snap, maxX, maxY, maxW, maxH) {
    const scale = Math.min(maxW / snap.width, maxH / snap.height);
    const w = snap.width * scale, h = snap.height * scale;
    return { x: maxX + (maxW - w) / 2, y: maxY + (maxH - h) / 2, w, h };
  }

  function drawCardSnapshot(ctx, snapCanvas, boxX, boxY, boxW, boxH, radius) {
    ctx.save();
    rrect(ctx, boxX, boxY, boxW, boxH, radius); ctx.clip();
    ctx.fillStyle = '#081710'; ctx.fillRect(boxX, boxY, boxW, boxH);
    const sw = snapCanvas.width, sh = snapCanvas.height;
    const scale = Math.min(boxW / sw, boxH / sh);
    const dw = sw * scale, dh = sh * scale;
    const dx = boxX + (boxW - dw) / 2, dy = boxY + (boxH - dh) / 2;
    ctx.drawImage(snapCanvas, dx, dy, dw, dh);
    ctx.restore();
    ctx.save();
    rrect(ctx, boxX, boxY, boxW, boxH, radius);
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }

  function drawCardTile(ctx, x, y, w, h, label, value, sub, level) {
    ctx.save();
    rrect(ctx, x, y, w, h, 34);
    ctx.fillStyle = 'rgba(255,255,255,.085)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 2; ctx.stroke();
    // label
    ctx.fillStyle = 'rgba(255,255,255,.70)'; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.font = `700 ${Math.round(h * 0.135)}px ${FONT}`;
    ctx.fillText(label, x + 28, y + h * 0.27);
    // value
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${Math.round(h * 0.31)}px ${FONT}`;
    ctx.fillText(value, x + 26, y + h * 0.62);
    // sub
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.font = `600 ${Math.round(h * 0.105)}px ${FONT}`;
    ctx.fillText(sub, x + 28, y + h * 0.84);
    // level pill (top-right)
    const lvText = LEVEL_KO[level] || '—';
    const lvCol = level === 'good' ? '#86EFAC' : level === 'warn' ? '#FCD34D' : level === 'bad' ? '#FCA5A5' : 'rgba(255,255,255,.7)';
    const lvBg = level === 'good' ? 'rgba(34,197,94,.20)' : level === 'warn' ? 'rgba(245,158,11,.22)' : level === 'bad' ? 'rgba(239,68,68,.22)' : 'rgba(255,255,255,.12)';
    ctx.font = `800 ${Math.round(h * 0.11)}px ${FONT}`;
    const tw = ctx.measureText(lvText).width + 28;
    const px = x + w - 22 - tw, py = y + 20, ph = Math.round(h * 0.175);
    rrect(ctx, px, py, tw, ph, ph / 2); ctx.fillStyle = lvBg; ctx.fill();
    ctx.fillStyle = lvCol; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lvText, px + tw / 2, py + ph / 2 + 1);
    ctx.restore();
  }

  function drawCardBrand(ctx, x, y, size, nameSize) {
    ctx.save();
    rrect(ctx, x, y, size, size, size * 0.3); ctx.fillStyle = '#1E7A45'; ctx.fill();
    // flag glyph
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = size * 0.075; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + size * 0.3, y + size * 0.82); ctx.lineTo(x + size * 0.3, y + size * 0.16); ctx.stroke();
    ctx.fillStyle = '#A7F3D0';
    ctx.beginPath(); ctx.moveTo(x + size * 0.3, y + size * 0.2); ctx.lineTo(x + size * 0.74, y + size * 0.36);
    ctx.lineTo(x + size * 0.3, y + size * 0.53); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(x + size * 0.72, y + size * 0.78, size * 0.075, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.font = `900 ${nameSize}px ${FONT}`;
    ctx.fillText('스윙체크', x + size + 20, y + size * 0.52);
    ctx.restore();
  }

  function buildShareCard(swing, frameIdx, layout) {
    const isStory = layout !== 'square';
    const CW = 1080, CH = isStory ? 1920 : 1080;
    const card = document.createElement('canvas');
    card.width = CW; card.height = CH;
    const ctx = card.getContext('2d');

    // 스냅샷(현재 프레임, 골격선+기준선 포함, 라벨 없음)
    const snap = document.createElement('canvas');
    snap.width = swing.W; snap.height = swing.H;
    const view = shareViewForActiveSwing();
    drawSwingFrame(snap, view, frameIdx, { skeleton: state.showSkeleton, baselines: state.showBaselines });

    // 배경
    const g = ctx.createLinearGradient(0, 0, 0, CH);
    g.addColorStop(0, '#0B2216'); g.addColorStop(0.52, '#14532D'); g.addColorStop(1, '#0A1B11');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
    // 장식 원
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,.055)'; ctx.lineWidth = 90;
    ctx.beginPath(); ctx.arc(CW - 30, 40, 380, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.045)'; ctx.lineWidth = 46;
    ctx.beginPath(); ctx.arc(40, CH - 40, 300, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    const m = swing.metrics;
    const d = new Date();
    const dateStr = `${d.getFullYear()}.${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}`;
    const modeLabel = swing.mode === 'demo' ? '데모 스윙' : '내 영상';
    const levelText = (lv) => LEVEL_KO[lv] || '—';
    const headSub = m.headUp.signed >= 0 ? '머리 상승' : '머리 하강';
    const swaySub = (m.sway.top >= 0 ? '오른쪽' : '왼쪽') + ' 이동';
    const spineSub = '어드레스 대비 변화';

    if (isStory) {
      drawCardBrand(ctx, 64, 70, 72, 52);
      // 우상단 pill
      ctx.font = `800 28px ${FONT}`;
      const pillT = '3초 스윙 진단'; const pw = ctx.measureText(pillT).width + 44;
      rrect(ctx, CW - 64 - pw, 84, pw, 52, 26); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pillT, CW - 64 - pw / 2, 84 + 27);

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 80px ${FONT}`;
      ctx.fillText('오늘의 스윙 진단', 64, 300);
      ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = `600 34px ${FONT}`;
      ctx.fillText(`${dateStr} · ${modeLabel}`, 66, 366);
      if (swing.mode === 'demo') {
        const subW = ctx.measureText(`${dateStr} · ${modeLabel}`).width;
        ctx.font = `800 24px ${FONT}`;
        const cx = 66 + subW + 16;
        rrect(ctx, cx, 332, 92, 40, 20); ctx.fillStyle = 'rgba(217,119,6,.92)'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('DEMO', cx + 46, 353);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      }

      const bx1 = fitSnapBox(snap, 64, 420, 952, 1030);
      drawCardSnapshot(ctx, snap, bx1.x, bx1.y, bx1.w, bx1.h, 44);
      // 3지표 타일
      const tw = 300, gap = 26, ty = 1494, th = 250;
      drawCardTile(ctx, 64, ty, tw, th, '헤드업', fmtSigned(m.headUp.signed, 1) + '%', headSub, m.headUp.level);
      drawCardTile(ctx, 64 + tw + gap, ty, tw, th, '스웨이', m.sway.topAbs.toFixed(1) + '%', swaySub, m.sway.level);
      drawCardTile(ctx, 64 + (tw + gap) * 2, ty, tw, th, '척추 각도', m.spine.abs.toFixed(1) + '°', spineSub, m.spine.level);

      // 맞춤 교정 드릴 한 줄
      const dr = drillsFor(m);
      const drillLine = dr.allGood ? '맞춤 드릴 · 3:1 리듬 카운트 드릴 10회 × 3세트 (유지)' : ('맞춤 드릴 · ' + dr.items[0].label + ' — ' + dr.items[0].title + ' 10회 × 3세트');
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.font = `800 28px ${FONT}`;
      ctx.fillText(drillLine, 64, 1792);

      // 푸터
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      if (state.settings.watermark) {
        ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.font = `800 32px ${FONT}`;
        ctx.fillText('스윙체크 · 영상은 폰 밖으로 나가지 않아요', 64, 1832);
      } else {
        ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.font = `700 32px ${FONT}`;
        ctx.fillText('영상은 폰 밖으로 나가지 않아요', 64, 1832);
      }
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `600 26px ${FONT}`;
      ctx.fillText('2D 스마트폰 참고 지표 · 프로 3D 장비(트랙맨 등) 아님 · 의학적 진단 아님', 64, 1880);
    } else {
      drawCardBrand(ctx, 56, 48, 60, 44);
      ctx.font = `800 24px ${FONT}`;
      const pillT = '3초 스윙 진단'; const pw = ctx.measureText(pillT).width + 36;
      rrect(ctx, CW - 56 - pw, 58, pw, 44, 22); ctx.fillStyle = 'rgba(255,255,255,.14)'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(pillT, CW - 56 - pw / 2, 58 + 23);

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#FFFFFF'; ctx.font = `800 58px ${FONT}`;
      ctx.fillText('오늘의 스윙 진단', 56, 232);
      ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.font = `600 28px ${FONT}`;
      ctx.fillText(`${dateStr} · ${modeLabel}`, 58, 282);
      if (swing.mode === 'demo') {
        const subW = ctx.measureText(`${dateStr} · ${modeLabel}`).width;
        ctx.font = `800 20px ${FONT}`;
        const cx = 58 + subW + 12;
        rrect(ctx, cx, 254, 72, 34, 17); ctx.fillStyle = 'rgba(217,119,6,.92)'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('DEMO', cx + 36, 272);
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      }

      const bx2 = fitSnapBox(snap, 56, 318, 520, 634);
      drawCardSnapshot(ctx, snap, bx2.x, bx2.y, bx2.w, bx2.h, 36);
      const tx = 608, tw = 416, th = 198, gap = 20;
      drawCardTile(ctx, tx, 318, tw, th, '헤드업', fmtSigned(m.headUp.signed, 1) + '%', headSub, m.headUp.level);
      drawCardTile(ctx, tx, 318 + th + gap, tw, th, '스웨이', m.sway.topAbs.toFixed(1) + '%', swaySub, m.sway.level);
      drawCardTile(ctx, tx, 318 + (th + gap) * 2, tw, th, '척추 각도', m.spine.abs.toFixed(1) + '°', spineSub, m.spine.level);

      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = 'rgba(255,255,255,.82)'; ctx.font = `800 28px ${FONT}`;
      ctx.fillText(state.settings.watermark ? '스윙체크 · 영상은 폰 밖으로 나가지 않아요' : '영상은 폰 밖으로 나가지 않아요', 56, 1018);
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `600 22px ${FONT}`;
      ctx.fillText('2D 스마트폰 참고 지표 · 프로 3D 장비 아님', 56, 1054);
    }
    return card;
  }

  function currentMetricsForCard() {
    const s = state.swing;
    if (!s || !s.metrics) return null;
    return s.metrics;
  }

  function refreshSharePreview() {
    const s = state.swing;
    if (!s || !s.metrics) return;
    const layout = state.share.layout;
    const full = buildShareCard(s, state.currentFrame, layout);
    state.share.card = full;
    if (el.shareDrill) {
      const dr = drillsFor(s.metrics);
      el.shareDrill.hidden = false;
      el.shareDrill.innerHTML = dr.allGood
        ? '<b>맞춤 교정 드릴</b> · 4개 지표 모두 양호 — 오늘의 유지 드릴은 <b>3:1 리듬 카운트 드릴</b> 10회 × 3세트예요.'
        : '<b>맞춤 교정 드릴</b> · ' + dr.items.map((it) => `<span class="sd-item ${it.level}">${escapeHtml(it.label)} ${escapeHtml(it.valueText)} → ${escapeHtml(it.title)}</span>`).join(' ');
    }
    const pv = el.sharePreview;
    const ratio = layout === 'square' ? 1 : 16 / 9;
    if (layout === 'square') { pv.width = 560; pv.height = 560; } else { pv.width = 540; pv.height = 960; }
    const ctx = pv.getContext('2d');
    ctx.clearRect(0, 0, pv.width, pv.height);
    ctx.drawImage(full, 0, 0, pv.width, pv.height);
  }

  function openShareSheet() {
    const s = state.swing;
    if (!s || !s.metrics) { toast('먼저 스윙을 불러와 주세요.'); return; }
    state.share.open = true;
    state.share.layout = state.share.layout || 'story';
    el.shareFormatBtns.forEach((b) => b.classList.toggle('on', b.dataset.layout === state.share.layout));
    el.sheet.hidden = false;
    refreshSharePreview();
  }
  function closeShareSheet() { state.share.open = false; el.sheet.hidden = true; }

  function downloadShareCard() {
    const s = state.swing;
    if (!s || !s.metrics) return;
    const layout = state.share.layout;
    const card = buildShareCard(s, state.currentFrame, layout);
    const d = new Date();
    const stamp = `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}-${pad2(d.getHours())}${pad2(d.getMinutes())}`;
    card.toBlob((blob) => {
      if (!blob) { toast('이미지 생성에 실패했어요.'); return; }
      const a = document.createElement('a');
      const url = URL.createObjectURL(blob);
      a.href = url; a.download = `swingcheck-${layout === 'square' ? '1x1' : '9x16'}-${stamp}.png`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      toast(`진단 카드 PNG를 저장했어요 (${layout === 'square' ? '1080×1080' : '1080×1920'})`);
    }, 'image/png');
  }

  // =====================================================================
  // 15. 기록 탭
  // =====================================================================
  function recMetricCell(label, val, level) {
    return `<div class="rm ${level || 'na'}"><b>${val}</b><span>${label}</span></div>`;
  }

  function renderRecords() {
    const list = state.records;
    el.recCount.textContent = String(list.length);
    if (el.setRecCount) el.setRecCount.textContent = String(list.length);
    el.recEmpty.hidden = list.length > 0;
    el.btnClearAll.disabled = list.length === 0;
    renderGrowth();
    if (!list.length) { el.recList.innerHTML = ''; return; }

    el.recList.innerHTML = list.map((r) => {
      const m = r.metrics || {};
      const d = new Date(r.createdAt);
      const dateStr = `${d.getMonth() + 1}.${d.getDate()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
      const srcPill = r.mode === 'demo'
        ? '<span class="pill demo">데모</span>'
        : (r.source === 'manual' ? '<span class="pill">수동 기준점</span>' : '<span class="pill auto">MediaPipe 자동</span>');
      const cells = m.headUp ? [
        recMetricCell('헤드업', fmtSigned(m.headUp.signed, 1) + '%', m.headUp.level),
        recMetricCell('스웨이', m.sway.topAbs.toFixed(1) + '%', m.sway.level),
        recMetricCell('척추각', m.spine.abs.toFixed(1) + '°', m.spine.level),
        recMetricCell('템포', m.tempo.valid ? m.tempo.ratio.toFixed(1) + ':1' : '—', m.tempo.level)
      ].join('') : recMetricCell('지표', '—', 'na') + recMetricCell('', '', 'na') + recMetricCell('', '', 'na') + recMetricCell('', '', 'na');
      return `<article class="card rec-item" data-id="${escapeHtml(r.id)}">
        <div class="rec-top"><div class="rec-name" title="${escapeHtml(r.name)}">${escapeHtml(r.name)}</div><div class="rec-date">${dateStr}</div></div>
        <div class="rec-chips">${srcPill}${r.mode === 'video' ? '<span class="pill">내 영상</span>' : ''}<span class="pill">${r.frameCount}프레임</span></div>
        <div class="rec-metrics">${cells}</div>
        <div class="rec-actions">
          <button class="btn-sm" type="button" data-act="a">A(이전)로</button>
          <button class="btn-sm" type="button" data-act="b">B(교정)로</button>
          <button class="btn-sm danger" type="button" data-act="del">삭제</button>
        </div>
      </article>`;
    }).join('');
  }

  // ---------- 회차별 성장 추이 (종합 점수 + 4대 지표 SVG 미니 차트) ----------
  function renderGrowth() {
    if (!el.growthCard) return;
    const recs = state.records || [];
    if (!recs.length) { el.growthCard.hidden = true; return; }
    const series = recs.slice(0, 12).reverse().map((r) => ({ rec: r, sc: metricScores(r.metrics), date: new Date(r.createdAt) }));
    const n = series.length;
    el.growthCard.hidden = false;
    el.growthSub.textContent = `최근 ${n}회 · 오래된 순 → 최신`;
    const latest = series[n - 1], prev = n > 1 ? series[n - 2] : null;
    const latestTotal = latest.sc && latest.sc.total != null ? latest.sc.total : null;
    el.growthLatest.textContent = latestTotal == null ? '—' : String(latestTotal);
    if (latestTotal != null && prev && prev.sc && prev.sc.total != null) {
      const d = latestTotal - prev.sc.total;
      el.growthDelta.textContent = d === 0 ? '이전과 같음' : (d > 0 ? '▲ ' + d + '점 상승' : '▼ ' + Math.abs(d) + '점 하락');
      el.growthDelta.className = 'growth-delta ' + (d > 0 ? 'good' : d < 0 ? 'bad' : 'na');
    } else {
      el.growthDelta.textContent = n === 1 ? '첫 기록 — 2번째 스윙을 저장해 보세요' : '';
      el.growthDelta.className = 'growth-delta na';
    }

    // 종합 점수 라인 차트
    const W = 360, H = 150, padL = 30, padR = 14, padT = 22, padB = 24;
    const xOf = (i) => n === 1 ? (padL + (W - padL - padR) / 2) : padL + i * (W - padL - padR) / (n - 1);
    const yOf = (v) => padT + (1 - clamp(v, 0, 100) / 100) * (H - padT - padB);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="종합 점수 추이">`;
    svg += '<defs><linearGradient id="grArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16A34A" stop-opacity=".28"/><stop offset="1" stop-color="#16A34A" stop-opacity="0"/></linearGradient></defs>';
    for (const gv of [0, 50, 100]) {
      const gy = yOf(gv);
      svg += `<line x1="${padL}" y1="${gy}" x2="${W - padR}" y2="${gy}" stroke="#E5E7EB" stroke-width="1"${gv === 0 ? '' : ' stroke-dasharray="3 4"'}/>`;
      svg += `<text x="${padL - 6}" y="${gy + 3.5}" text-anchor="end" font-size="10" fill="#6B7280">${gv}</text>`;
    }
    const validPts = series.map((e, i) => (e.sc && e.sc.total != null) ? { x: xOf(i), y: yOf(e.sc.total), v: e.sc.total, i } : null).filter(Boolean);
    if (validPts.length >= 2) {
      const linePts = validPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const area = `M ${validPts[0].x.toFixed(1)} ${yOf(0)} L ` + validPts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L ') + ` L ${validPts[validPts.length - 1].x.toFixed(1)} ${yOf(0)} Z`;
      svg += `<path d="${area}" fill="url(#grArea)"/>`;
      svg += `<polyline class="gr-line" points="${linePts}" fill="none" stroke="#16A34A" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    for (const p of validPts) {
      const isLast = p === validPts[validPts.length - 1];
      const d = series[p.i].date;
      svg += `<g><title>${escapeHtml(series[p.i].rec.name)} · ${d.getMonth() + 1}.${d.getDate()} · ${p.v}점</title>`;
      svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${isLast ? 5.6 : 4}" fill="${isLast ? '#14532D' : '#FFFFFF'}" stroke="#16A34A" stroke-width="2.4"/>`;
      svg += `<text x="${p.x.toFixed(1)}" y="${(p.y - 9.5).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="800" fill="${isLast ? '#14532D' : '#374151'}">${p.v}</text></g>`;
    }
    const fmtD = (d) => (d.getMonth() + 1) + '.' + d.getDate();
    svg += `<text x="${padL}" y="${H - 7}" font-size="10" fill="#6B7280">${fmtD(series[0].date)}</text>`;
    if (n > 1) svg += `<text x="${W - padR}" y="${H - 7}" text-anchor="end" font-size="10" fill="#6B7280">${fmtD(latest.date)}</text>`;
    svg += '</svg>';
    el.growthChart.innerHTML = svg;

    // 4대 지표 미니 스파크라인
    const META = [
      { key: 'headup', label: '헤드업', good: THRESH.headUp.good, warn: THRESH.headUp.warn, unit: '%', get: (m) => m && m.headUp ? m.headUp.abs : null, fmt: (m) => m && m.headUp ? fmtSigned(m.headUp.signed, 1) + '%' : '—', lv: (m) => m && m.headUp ? m.headUp.level : 'na' },
      { key: 'sway', label: '스웨이', good: THRESH.sway.good, warn: THRESH.sway.warn, unit: '%', get: (m) => m && m.sway ? m.sway.topAbs : null, fmt: (m) => m && m.sway ? m.sway.topAbs.toFixed(1) + '%' : '—', lv: (m) => m && m.sway ? m.sway.level : 'na' },
      { key: 'spine', label: '척추각', good: THRESH.spine.good, warn: THRESH.spine.warn, unit: '°', get: (m) => m && m.spine ? m.spine.abs : null, fmt: (m) => m && m.spine ? m.spine.abs.toFixed(1) + '°' : '—', lv: (m) => m && m.spine ? m.spine.level : 'na' },
      { key: 'tempo', label: '템포', good: null, warn: null, unit: ':1', get: (m) => m && m.tempo && m.tempo.valid ? m.tempo.ratio : null, fmt: (m) => m && m.tempo && m.tempo.valid ? m.tempo.ratio.toFixed(1) + ' : 1' : '—', lv: (m) => m && m.tempo ? m.tempo.level : 'na' }
    ];
    el.growthMetrics.innerHTML = META.map((meta) => {
      const vals = series.map((e) => meta.get(e.rec.metrics));
      const lastV = vals[n - 1], prevV = n > 1 ? vals[n - 2] : null;
      const lastM = latest.rec.metrics;
      const lv = meta.lv(lastM);
      let deltaText = '—', deltaCls = 'na';
      if (lastV != null && prevV != null) {
        if (meta.key === 'tempo') {
          const d0 = Math.abs(lastV - 3.0) - Math.abs(prevV - 3.0);
          if (d0 < -0.03) { deltaText = '▲ 개선'; deltaCls = 'good'; }
          else if (d0 > 0.03) { deltaText = '▼ 악화'; deltaCls = 'bad'; }
          else { deltaText = '유지'; deltaCls = 'na'; }
        } else {
          const d = lastV - prevV;
          deltaText = fmtSigned(d, 1) + (meta.key === 'spine' ? '°' : '%p');
          deltaCls = d < -0.05 ? 'good' : d > 0.05 ? 'bad' : 'na';
        }
      }
      const sw = 156, sh = 48, pL = 6, pR = 6, pT = 8, pB = 8;
      const valid = vals.map((v, i) => v == null ? null : { v, i }).filter(Boolean);
      let minV, maxV;
      if (meta.key === 'tempo') { minV = 1; maxV = 5; }
      else { maxV = Math.max(meta.warn * 1.5, 1, ...valid.map((p) => p.v)); minV = 0; }
      const sx = (i) => n === 1 ? sw / 2 : pL + i * (sw - pL - pR) / (n - 1);
      const sy = (v) => pT + (1 - (clamp(v, minV, maxV) - minV) / (maxV - minV)) * (sh - pT - pB);
      let ss = `<svg viewBox="0 0 ${sw} ${sh}" aria-hidden="true">`;
      if (meta.key === 'tempo') {
        ss += `<rect x="${pL}" y="${sy(3.5).toFixed(1)}" width="${sw - pL - pR}" height="${(sy(2.5) - sy(3.5)).toFixed(1)}" fill="#DCFCE7" opacity=".85"/>`;
        ss += `<line x1="${pL}" y1="${sy(3.0).toFixed(1)}" x2="${sw - pR}" y2="${sy(3.0).toFixed(1)}" stroke="#16A34A" stroke-width="1" stroke-dasharray="3 3" opacity=".55"/>`;
      } else {
        ss += `<line x1="${pL}" y1="${sy(meta.good).toFixed(1)}" x2="${sw - pR}" y2="${sy(meta.good).toFixed(1)}" stroke="#16A34A" stroke-width="1" stroke-dasharray="3 3" opacity=".55"/>`;
      }
      if (valid.length >= 2) {
        ss += `<polyline points="${valid.map((p) => sx(p.i).toFixed(1) + ',' + sy(p.v).toFixed(1)).join(' ')}" fill="none" stroke="#16A34A" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>`;
      }
      for (const p of valid) {
        const isLast = p === valid[valid.length - 1];
        ss += `<circle cx="${sx(p.i).toFixed(1)}" cy="${sy(p.v).toFixed(1)}" r="${isLast ? 3.4 : 2.2}" fill="${isLast ? '#14532D' : '#FFFFFF'}" stroke="#16A34A" stroke-width="1.7"/>`;
      }
      ss += '</svg>';
      return `<div class="gm-card ${lv}" data-gm="${meta.key}">
        <div class="gm-top"><span class="gm-label">${meta.label}</span><span class="gm-delta ${deltaCls}">${deltaText}</span></div>
        <div class="gm-val-row"><b class="gm-val">${meta.fmt(lastM)}</b><span class="gm-lv">${LEVEL_KO[lv] || '—'}</span></div>
        <div class="gm-spark">${ss}</div>
      </div>`;
    }).join('');
  }

  function deleteRecord(id) {
    state.records = state.records.filter((r) => r.id !== id);
    delete recordImageCache[id];
    persistRecords();
    renderRecords();
    refreshCompareSelects();
    state.compare.views = { a: null, b: null };
    if (state.tab === 'compare') ensureCompareViews().then(renderCompare);
    toast('기록을 삭제했어요.');
  }

  let clearArmed = false, clearTimer = null;
  function clearAllRecords(btn) {
    if (!state.records.length) { toast('삭제할 기록이 없어요.'); return; }
    if (!clearArmed) {
      clearArmed = true;
      const oldText = btn.textContent;
      btn.textContent = '한 번 더 누르면 전체 삭제';
      clearTimeout(clearTimer);
      clearTimer = setTimeout(() => { clearArmed = false; btn.textContent = oldText; }, 3200);
      return;
    }
    clearArmed = false;
    btn.textContent = '전체 삭제';
    state.records = [];
    Object.keys(recordImageCache).forEach((k) => delete recordImageCache[k]);
    persistRecords();
    renderRecords();
    refreshCompareSelects();
    state.compare.views = { a: null, b: null };
    toast('모든 스윙 기록을 삭제했어요.');
  }

  // =====================================================================
  // 16. 설정 탭
  // =====================================================================
  function syncSettingsUI() {
    el.setRecCount.textContent = String(state.records.length);
    function sw(btn, on) { btn.classList.toggle('on', !!on); btn.setAttribute('aria-checked', String(!!on)); }
    sw(el.swSkeleton, state.showSkeleton);
    sw(el.swBaseline, state.showBaselines);
    sw(el.swWatermark, state.settings.watermark);
    el.tgSkeleton.classList.toggle('on', state.showSkeleton);
    el.tgBaseline.classList.toggle('on', state.showBaselines);
    el.tgSkeleton.setAttribute('aria-pressed', String(state.showSkeleton));
    el.tgBaseline.setAttribute('aria-pressed', String(state.showBaselines));
  }

  function setSkeleton(on) {
    state.showSkeleton = !!on;
    state.settings.skeleton = state.showSkeleton;
    persistSettings();
    syncSettingsUI();
    renderAnalyzeUI();
    drawStage();
    if (state.tab === 'compare') setCompareProgress(state.compare.progress);
    if (state.live.active) drawLiveStage();
  }
  function setBaseline(on) {
    state.showBaselines = !!on;
    state.settings.baseline = state.showBaselines;
    persistSettings();
    syncSettingsUI();
    renderAnalyzeUI();
    drawStage();
    if (state.tab === 'compare') setCompareProgress(state.compare.progress);
    if (state.live.active) drawLiveStage();
  }
  function setWatermark(on) {
    state.settings.watermark = !!on;
    persistSettings();
    syncSettingsUI();
    if (state.share.open) refreshSharePreview();
  }

  // =====================================================================
  // 16.5 실시간 카메라 코칭 (라이브 포즈 · HUD · 카운트다운 녹화 · 음성 코칭)
  // =====================================================================
  const LIVE_HINT_DEFAULT = '전신과 클럽이 화면에 들어오게 폰을 고정하세요. 어드레스 자세에서 [기준점 고정]을 누른 뒤 [● 녹화 시작]으로 스윙을 찍으면 3초 자동 진단으로 이어집니다.';
  const LIVE_ALERTS = { headup: '머리 고정', sway: '체중 안정', spine: '척추 유지' };
  const LIVE_COOLDOWN_MS = 3200;
  const LIVE_MAX_REC_MS = 8000;
  const LIVE_MIN_REC_MS = 350;
  let lastHudKey = '';

  function liveCorePose(pose) {
    if (!pose || !pose.head || !pose.lShoulder || !pose.rShoulder || !pose.lHip || !pose.rHip) return null;
    const shoulderCenter = mid(pose.lShoulder, pose.rShoulder);
    const hipCenter = mid(pose.lHip, pose.rHip);
    return { head: pose.head, shoulderCenter, hipCenter, tilt: tiltDeg({ shoulderCenter, hipCenter }) };
  }

  function computeLiveMetrics(pose, ref) {
    const core = liveCorePose(pose);
    if (!core) return null;
    if (!ref) return { refFixed: false, tilt: core.tilt };
    const B = dist(ref.shoulderCenter, ref.hipCenter) || 1;
    const headUpSigned = (ref.head.y - core.head.y) / B * 100;
    const swaySigned = (core.hipCenter.x - ref.hipCenter.x) / B * 100;
    const spineDelta = core.tilt - ref.tilt;
    return {
      refFixed: true, tilt: core.tilt, bodyLen: B,
      headUpSigned, headUpAbs: Math.abs(headUpSigned), headLevel: levelHead(Math.abs(headUpSigned)),
      swaySigned, swayAbs: Math.abs(swaySigned), swayLevel: levelSway(Math.abs(swaySigned)),
      spineDelta, spineAbs: Math.abs(spineDelta), spineLevel: levelSpine(Math.abs(spineDelta)),
      core
    };
  }

  function liveRefFromPose(pose) {
    const core = liveCorePose(pose);
    if (!core) return null;
    return { head: { x: core.head.x, y: core.head.y }, shoulderCenter: { x: core.shoulderCenter.x, y: core.shoulderCenter.y }, hipCenter: { x: core.hipCenter.x, y: core.hipCenter.y }, tilt: core.tilt, at: performance.now() };
  }

  function mirrorLivePose(pose, W) {
    const out = {};
    for (const k of Object.keys(pose)) {
      const p = pose[k];
      if (p && typeof p.x === 'number' && typeof p.y === 'number') out[k] = { x: W - p.x, y: p.y };
    }
    return out;
  }

  // ---------- 가이드 실루엣 (정면/측면 · 눈높이 · 골반 박스) ----------
  function canvasTag(ctx, text, x, y, bg, fg, fontPx, align) {
    ctx.save();
    ctx.font = '800 ' + Math.round(fontPx) + 'px ' + FONT;
    const tw = ctx.measureText(text).width;
    const h = Math.round(fontPx * 1.75);
    const w = tw + Math.round(fontPx * 1.2);
    const tr = ctx.getTransform ? ctx.getTransform() : null;
    const scX = tr && tr.a ? tr.a : 1, scY = tr && tr.d ? tr.d : 1;
    const lw = ctx.canvas.width / scX, lh = ctx.canvas.height / scY;
    let bx = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    bx = clamp(bx, 4, Math.max(4, lw - w - 4));
    const by = clamp(y, 4, Math.max(4, lh - h - 4));
    rrect(ctx, bx, by, w, h, h / 2); ctx.fillStyle = bg; ctx.fill();
    ctx.fillStyle = fg; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(text, bx + fontPx * 0.6, by + h / 2 + 1);
    ctx.restore();
  }

  function drawGuideMarks(ctx, W, H, m) {
    const fs = clamp(Math.round(H * 0.032), 10, 15);
    ctx.save();
    // 눈높이 선
    ctx.setLineDash([Math.max(7, H * 0.018), Math.max(5, H * 0.012)]);
    ctx.strokeStyle = 'rgba(251, 191, 36, .95)'; ctx.lineWidth = Math.max(1.6, H * 0.0045);
    line(ctx, { x: W * 0.05, y: m.eyeY }, { x: W * 0.95, y: m.eyeY });
    ctx.setLineDash([]);
    canvasTag(ctx, '눈높이', W * 0.05, m.eyeY - fs * 2.1, 'rgba(8,20,13,.72)', '#FDE68A', fs, 'left');
    // 골반 박스
    const bx = m.hip.x - m.hipW / 2, by = m.hip.y - m.hipH / 2;
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = 'rgba(96, 165, 250, .95)'; ctx.lineWidth = Math.max(1.6, H * 0.0045);
    rrect(ctx, bx, by, m.hipW, m.hipH, Math.max(6, H * 0.015)); ctx.stroke();
    ctx.setLineDash([]);
    canvasTag(ctx, '골반 박스', m.hip.x + m.hipW / 2 + fs * 0.5, m.hip.y - fs * 1.4, 'rgba(8,20,13,.72)', '#BFDBFE', fs, 'left');
    // 발 위치
    ctx.setLineDash([3, 6]);
    ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = Math.max(1.2, H * 0.003);
    line(ctx, { x: W * 0.05, y: m.footY }, { x: W * 0.95, y: m.footY });
    ctx.setLineDash([]);
    canvasTag(ctx, '발 위치', W * 0.05, m.footY - fs * 1.8, 'rgba(8,20,13,.6)', 'rgba(255,255,255,.82)', fs, 'left');
    // 방향 태그 (풀스크린에서는 상단 HUD에 가리므로 생략 — 하단 칩이 정면/측면을 표시)
    if (!m.hideOrientTag) canvasTag(ctx, (m.side ? '측면' : '정면') + ' 어드레스 가이드', W / 2, H * 0.025, 'rgba(8,20,13,.62)', '#A7F3D0', fs, 'center');
    ctx.restore();
  }

  function drawAddressGuide(ctx, W, H, orient, hideOrientTag) {
    const side = orient === 'side';
    const cx = W * 0.5, s = H;
    const fill = 'rgba(134, 239, 172, .14)';
    const stroke = 'rgba(167, 243, 208, .66)';
    const limb = (a, b, w) => {
      ctx.strokeStyle = fill; ctx.lineWidth = w; line(ctx, a, b);
      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.2, s * 0.004); line(ctx, a, b);
    };
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (!side) {
      const head = { x: cx, y: s * 0.20 }, r = s * 0.056;
      const shL = { x: cx - s * 0.095, y: s * 0.335 }, shR = { x: cx + s * 0.095, y: s * 0.335 };
      const hpL = { x: cx - s * 0.075, y: s * 0.565 }, hpR = { x: cx + s * 0.075, y: s * 0.565 };
      const knL = { x: cx - s * 0.083, y: s * 0.765 }, knR = { x: cx + s * 0.083, y: s * 0.765 };
      const ftL = { x: cx - s * 0.086, y: s * 0.935 }, ftR = { x: cx + s * 0.086, y: s * 0.935 };
      // 몸통
      ctx.beginPath();
      ctx.moveTo(shL.x, shL.y); ctx.lineTo(shR.x, shR.y); ctx.lineTo(hpR.x, hpR.y); ctx.lineTo(hpL.x, hpL.y); ctx.closePath();
      ctx.fillStyle = fill; ctx.fill();
      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.4, s * 0.005); ctx.stroke();
      // 머리 · 목
      ctx.beginPath(); ctx.arc(head.x, head.y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.4, s * 0.005); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(head.x, head.y + r); ctx.lineTo(cx, shL.y); ctx.stroke();
      // 옆선 · 다리 · 발
      limb(shL, hpL, s * 0.04); limb(shR, hpR, s * 0.04);
      limb(hpL, knL, s * 0.06); limb(knL, ftL, s * 0.052);
      limb(hpR, knR, s * 0.06); limb(knR, ftR, s * 0.052);
      limb({ x: ftL.x - s * 0.03, y: ftL.y }, { x: ftL.x + s * 0.035, y: ftL.y }, s * 0.035);
      limb({ x: ftR.x - s * 0.035, y: ftR.y }, { x: ftR.x + s * 0.03, y: ftR.y }, s * 0.035);
      // 팔 → 그립(가운데)
      const grip = { x: cx, y: s * 0.515 };
      limb({ x: shL.x + s * 0.012, y: s * 0.35 }, { x: cx - s * 0.052, y: s * 0.50 }, s * 0.038);
      limb({ x: cx - s * 0.052, y: s * 0.50 }, grip, s * 0.036);
      limb({ x: shR.x - s * 0.012, y: s * 0.35 }, { x: cx + s * 0.052, y: s * 0.50 }, s * 0.038);
      limb({ x: cx + s * 0.052, y: s * 0.50 }, grip, s * 0.036);
      // 클럽 → 공
      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.6, s * 0.008); ctx.setLineDash([s * 0.03, s * 0.025]);
      line(ctx, grip, { x: cx + s * 0.06, y: s * 0.925 }); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(cx + s * 0.06, s * 0.93, Math.max(3, s * 0.014), 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
      drawGuideMarks(ctx, W, H, { eyeY: head.y, hip: { x: cx, y: s * 0.565 }, hipW: s * 0.19, hipH: s * 0.095, footY: s * 0.935, side: false, hideOrientTag: !!hideOrientTag });
    } else {
      const head = { x: cx + s * 0.17, y: s * 0.215 }, r = s * 0.056;
      const sh = { x: cx + s * 0.10, y: s * 0.335 };
      const hp = { x: cx - s * 0.005, y: s * 0.565 };
      const kn = { x: cx + s * 0.02, y: s * 0.765 };
      const ft = { x: cx + s * 0.006, y: s * 0.935 };
      const hand = { x: cx + s * 0.175, y: s * 0.505 };
      limb(sh, hp, s * 0.11);                 // 앞으로 숙인 몸통
      ctx.beginPath(); ctx.arc(head.x, head.y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.4, s * 0.005); ctx.stroke();
      limb(head, sh, s * 0.04);                // 목
      limb(hp, kn, s * 0.075); limb(kn, ft, s * 0.06);
      limb({ x: ft.x - s * 0.04, y: ft.y }, { x: ft.x + s * 0.035, y: ft.y }, s * 0.035);
      limb(sh, hand, s * 0.045);               // 팔
      ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(1.6, s * 0.008); ctx.setLineDash([s * 0.03, s * 0.025]);
      line(ctx, hand, { x: cx + s * 0.2, y: s * 0.925 }); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(cx + s * 0.2, s * 0.93, Math.max(3, s * 0.014), 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fill();
      drawGuideMarks(ctx, W, H, { eyeY: head.y, hip: hp, hipW: s * 0.17, hipH: s * 0.095, footY: s * 0.935, side: true, hideOrientTag: !!hideOrientTag });
    }
    ctx.restore();
  }

  // ---------- 어드레스 기준선 (수직 가이드 · 머리 박스 · 척추 기준선) ----------
  function drawLiveRef(ctx, ref, W, H, lm) {
    if (!ref) return;
    const B = dist(ref.shoulderCenter, ref.hipCenter) || H * 0.2;
    const fs = clamp(Math.round(H * 0.03), 10, 14);
    const headBad = !!(lm && lm.refFixed && lm.headLevel === 'bad');
    const headWarn = !!(lm && lm.refFixed && lm.headLevel === 'warn');
    const headCol = headBad ? '#F87171' : headWarn ? '#FBBF24' : '#FBBF24';
    const swayBad = !!(lm && lm.refFixed && lm.swayLevel === 'bad');
    const swayWarn = !!(lm && lm.refFixed && lm.swayLevel === 'warn');
    const swayCol = swayBad ? '#F87171' : swayWarn ? '#FBBF24' : '#4ADE80';
    ctx.save();
    ctx.lineCap = 'round';
    // 1) 수직 가이드 — 어드레스 골반 x
    ctx.setLineDash([Math.max(10, H * 0.02), Math.max(6, H * 0.012)]);
    ctx.strokeStyle = 'rgba(4,18,11,.5)'; ctx.lineWidth = Math.max(4, H * 0.012);
    line(ctx, { x: ref.hipCenter.x, y: 0 }, { x: ref.hipCenter.x, y: H });
    ctx.strokeStyle = swayCol; ctx.lineWidth = Math.max(2.2, H * 0.006);
    line(ctx, { x: ref.hipCenter.x, y: 0 }, { x: ref.hipCenter.x, y: H });
    // 2) 머리 박스 + 머리 높이선
    const hw = B * 0.34, hh = B * 0.24;
    const bx = ref.head.x - hw, by = ref.head.y - hh;
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = 'rgba(4,18,11,.5)'; ctx.lineWidth = Math.max(4, H * 0.011);
    rrect(ctx, bx, by, hw * 2, hh * 2, 14); ctx.stroke();
    ctx.strokeStyle = headCol; ctx.lineWidth = Math.max(2.2, H * 0.0055);
    rrect(ctx, bx, by, hw * 2, hh * 2, 14); ctx.stroke();
    ctx.setLineDash([3, 8]);
    ctx.strokeStyle = 'rgba(4,18,11,.45)'; ctx.lineWidth = Math.max(4, H * 0.011); line(ctx, { x: 0, y: ref.head.y }, { x: W, y: ref.head.y });
    ctx.strokeStyle = headCol; ctx.lineWidth = Math.max(2, H * 0.005); line(ctx, { x: 0, y: ref.head.y }, { x: W, y: ref.head.y });
    // 3) 척추 각도 기준선
    const dx = ref.shoulderCenter.x - ref.hipCenter.x, dy = ref.shoulderCenter.y - ref.hipCenter.y;
    const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    ctx.setLineDash([14, 8]);
    ctx.strokeStyle = 'rgba(4,18,11,.45)'; ctx.lineWidth = Math.max(4, H * 0.011);
    line(ctx, { x: ref.hipCenter.x - ux * B * 0.55, y: ref.hipCenter.y - uy * B * 0.55 }, { x: ref.shoulderCenter.x + ux * H * 0.36, y: ref.shoulderCenter.y + uy * H * 0.36 });
    ctx.strokeStyle = '#60A5FA'; ctx.lineWidth = Math.max(2, H * 0.005);
    line(ctx, { x: ref.hipCenter.x - ux * B * 0.55, y: ref.hipCenter.y - uy * B * 0.55 }, { x: ref.shoulderCenter.x + ux * H * 0.36, y: ref.shoulderCenter.y + uy * H * 0.36 });
    ctx.setLineDash([]);
    // 기준점 마커
    ctx.beginPath(); ctx.arc(ref.hipCenter.x, ref.hipCenter.y, 5.5, 0, Math.PI * 2); ctx.fillStyle = swayCol; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.arc(ref.head.x, ref.head.y, 5.5, 0, Math.PI * 2); ctx.fillStyle = headCol; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(ref.shoulderCenter.x, ref.shoulderCenter.y, 5.5, 0, Math.PI * 2); ctx.fillStyle = '#60A5FA'; ctx.fill(); ctx.stroke();
    // 태그
    canvasTag(ctx, '머리 박스', bx, by - fs * 1.9, 'rgba(8,20,13,.72)', headCol, fs, 'left');
    canvasTag(ctx, '스웨이 기준', ref.hipCenter.x + fs * 0.5, H - fs * 2.3, 'rgba(8,20,13,.72)', swayCol, fs, 'left');
    ctx.restore();
  }

  function drawLiveRecBadge(ctx, W, H) {
    const L = state.live;
    const ms = performance.now() - L.recStartedAt;
    const sec = Math.max(0, Math.floor(ms / 1000));
    const text = '● REC ' + Math.floor(sec / 60) + ':' + pad2(sec % 60);
    const fs = clamp(Math.round(H * 0.045), 12, 20);
    ctx.save();
    ctx.font = '800 ' + fs + 'px ' + FONT;
    const tw = ctx.measureText(text).width + fs * 1.3;
    const h = Math.round(fs * 1.8);
    const bx = W - tw - 14, by = 12;
    rrect(ctx, bx, by, tw, h, h / 2); ctx.fillStyle = 'rgba(220,38,38,.94)'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(text, bx + fs * 0.65, by + h / 2 + 1);
    ctx.restore();
  }

  function drawLiveStage() {
    const L = state.live;
    if (!L.active || !L.W || !L.H) return;
    const c = el.stageCanvas;
    const S = L.renderScale || 1;
    const bw = Math.max(2, Math.round(L.W * S)), bh = Math.max(2, Math.round(L.H * S));
    if (c.width !== bw || c.height !== bh) { c.width = bw; c.height = bh; }
    const ctx = c.getContext('2d');
    ctx.save();
    ctx.setTransform(S, 0, 0, S, 0, 0); // 논리 좌표(W×H)로 그대로 그리면 buffer가 S배로 렌더
    ctx.clearRect(0, 0, L.W, L.H);
    const v = L.videoEl;
    if (v && v.readyState >= 2 && v.videoWidth) {
      if (L.mirrored) { ctx.save(); ctx.translate(L.W, 0); ctx.scale(-1, 1); ctx.drawImage(v, 0, 0, L.W, L.H); ctx.restore(); }
      else ctx.drawImage(v, 0, 0, L.W, L.H);
    } else { ctx.fillStyle = '#0C1F15'; ctx.fillRect(0, 0, L.W, L.H); }
    if (L.guide) drawAddressGuide(ctx, L.W, L.H, L.orient, document.body.classList.contains('camera-fullscreen'));
    if (L.pose && state.showSkeleton) drawSkeleton(ctx, L.pose);
    if (L.ref && state.showBaselines) drawLiveRef(ctx, L.ref, L.W, L.H, L.metrics);
    if (L.recording) drawLiveRecBadge(ctx, L.W, L.H);
    ctx.restore();
  }

  // ---------- HUD · 알림 · 음성 ----------
  function setLiveTile(id, level, valText, subText) {
    const tile = $(id);
    if (!tile) return;
    tile.classList.remove('good', 'warn', 'bad', 'na');
    tile.classList.add(level || 'na');
    tile.dataset.level = level || 'na';
    const v = $('[data-lh-val]', tile); if (v) v.textContent = valText;
    const s = $('[data-lh-sub]', tile); if (s) s.textContent = subText;
  }

  function updateLiveHud(force) {
    const L = state.live;
    if (!L.active && el.liveCard && el.liveCard.hidden) return;
    const lm = L.metrics;
    if (!lm) {
      if (force || lastHudKey !== 'none') {
        lastHudKey = 'none';
        setLiveTile('#lh-spine', 'na', '—', '사람이 화면에 보이면 실시간 표시');
        setLiveTile('#lh-headup', 'na', '—', '어드레스에서 기준점 고정 후 표시');
        setLiveTile('#lh-sway', 'na', '—', '어드레스에서 기준점 고정 후 표시');
      }
      return;
    }
    const key = lm.tilt.toFixed(1) + '|' + (lm.refFixed ? [lm.headUpSigned.toFixed(1), lm.swaySigned.toFixed(1), lm.spineDelta.toFixed(1)].join(',') : 'noref');
    if (!force && key === lastHudKey) return;
    lastHudKey = key;
    if (!lm.refFixed) {
      setLiveTile('#lh-spine', 'na', lm.tilt.toFixed(1) + '°', '기준점 고정 후 이탈 추적');
      setLiveTile('#lh-headup', 'na', '—', '기준점 고정 후 표시');
      setLiveTile('#lh-sway', 'na', '—', '기준점 고정 후 표시');
    } else {
      setLiveTile('#lh-spine', lm.spineLevel, lm.tilt.toFixed(1) + '°', '기준 대비 ' + fmtSigned(lm.spineDelta, 1) + '°');
      setLiveTile('#lh-headup', lm.headLevel, fmtSigned(lm.headUpSigned, 1) + '%', (lm.headUpSigned >= 0 ? '머리 상승' : '머리 하강') + ' · 몸통 길이 대비');
      setLiveTile('#lh-sway', lm.swayLevel, fmtSigned(lm.swaySigned, 1) + '%', (lm.swaySigned >= 0 ? '오른쪽' : '왼쪽') + ' 이동 · 몸통 길이 대비');
    }
  }

  function ensureAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!state.live.audioCtx) state.live.audioCtx = new AC();
      const ac = state.live.audioCtx;
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    } catch (e) { return null; }
  }
  function beepTone(freq, dur, vol) {
    const ac = ensureAudio();
    if (!ac) return;
    try {
      const t0 = ac.currentTime;
      const osc = ac.createOscillator(); const g = ac.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(ac.destination);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
      state.live.beepCount = (state.live.beepCount || 0) + 1;
    } catch (e) { /* ignore */ }
  }

  function playCoachAlert(phrase) {
    beepTone(880, 0.14); beepTone(660, 0.12);
    try {
      if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
        const ss = window.speechSynthesis;
        const u = new SpeechSynthesisUtterance(phrase);
        u.lang = 'ko-KR'; u.rate = 1.05; u.pitch = 1; u.volume = 1;
        const voices = ss.getVoices ? ss.getVoices() : [];
        const ko = voices.find((v) => /^ko/i.test(v.lang));
        if (ko) u.voice = ko;
        try { ss.cancel(); } catch (e) { /* ignore */ }
        ss.speak(u);
        state.live.spokeCount = (state.live.spokeCount || 0) + 1;
      }
    } catch (e) { /* ignore */ }
  }

  function maybeLiveAlert(lm, now) {
    const L = state.live;
    if (!L.voice || !lm || !lm.refFixed) return;
    let phrase = '';
    if (lm.headLevel === 'bad') phrase = LIVE_ALERTS.headup;
    else if (lm.swayLevel === 'bad') phrase = LIVE_ALERTS.sway;
    else if (lm.spineLevel === 'bad') phrase = LIVE_ALERTS.spine;
    if (!phrase) return;
    if (now - L.lastAlertAt < LIVE_COOLDOWN_MS) return;
    L.lastAlertAt = now;
    L.alertCount++;
    L.lastPhrase = phrase;
    L.alertLabelUntil = now + 2400;
    if (el.liveAlert) { el.liveAlert.textContent = '🔊 ' + phrase; el.liveAlert.hidden = false; }
    playCoachAlert(phrase);
  }

  // ---------- 상태 · UI 동기화 ----------
  function setLiveStatus(text) {
    state.live.status = text;
    if (el.liveStatus) el.liveStatus.textContent = text;
  }

  function showLiveMsg(kind, title, desc, opts) {
    if (!el.liveMsg) return;
    el.liveMsg.hidden = false;
    el.liveMsg.className = 'live-msg ' + (kind || 'info');
    if (el.liveMsgTitle) el.liveMsgTitle.textContent = title;
    if (el.liveMsgDesc) el.liveMsgDesc.textContent = desc;
    if (el.liveRetry) el.liveRetry.hidden = !(opts && opts.retry);
    if (el.liveMsgActions) el.liveMsgActions.hidden = !(opts && opts.actions !== false);
  }
  function hideLiveMsg() { if (el.liveMsg) el.liveMsg.hidden = true; }

  function liveErrMessage(err) {
    const name = err && err.name ? err.name : '';
    if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') {
      return { title: '카메라 권한이 필요해요', desc: '브라우저 주소창 왼쪽의 카메라 아이콘(또는 사이트 설정)에서 카메라를 “허용”으로 바꾼 뒤 다시 시도해 주세요. 권한 없이도 데모와 영상 불러오기로 모든 기능을 써 볼 수 있어요.' };
    }
    if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
      return { title: '카메라 장치를 찾지 못했어요', desc: '이 기기에 연결된 카메라가 없는 것 같아요. 데모 스윙이나 내 영상 불러오기로 계속 체험할 수 있어요.' };
    }
    if (name === 'NotReadableError' || name === 'TrackStartError') {
      return { title: '카메라를 사용할 수 없어요', desc: '다른 앱(줌·카메라 등)이 카메라를 쓰고 있는지 확인하고 그 앱을 닫은 뒤 다시 시도해 주세요. 데모·영상 불러오기로도 계속할 수 있어요.' };
    }
    if (name === 'OverconstrainedError') {
      return { title: '카메라 설정을 맞추지 못했어요', desc: '전면/후면 전환을 눌러 다시 시도해 보세요. 안 되면 데모·영상 불러오기로 계속할 수 있어요.' };
    }
    return { title: '카메라를 열지 못했어요', desc: '이 브라우저 또는 주소에서는 카메라를 열 수 없어요. Chrome·Safari·Edge의 https 주소에서 열어 주세요. 대신 데모·영상 불러오기로 모든 기능을 그대로 써 볼 수 있어요.' };
  }

  function syncLiveControls() {
    const L = state.live;
    if (!el.liveCard) return;
    if (el.liveGuideToggle) {
      el.liveGuideToggle.classList.toggle('on', !!L.guide);
      el.liveGuideToggle.setAttribute('aria-pressed', String(!!L.guide));
      el.liveGuideToggle.textContent = L.guide ? '가이드 ON' : '가이드 OFF';
    }
    el.liveOrientBtns.forEach((b) => {
      const on = b.dataset.orient === L.orient;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
    el.liveTimerBtns.forEach((b) => {
      const on = Number(b.dataset.countdown) === L.countdownSel;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
    if (el.liveVoiceToggle) {
      el.liveVoiceToggle.classList.toggle('on', !!L.voice);
      el.liveVoiceToggle.setAttribute('aria-pressed', String(!!L.voice));
      el.liveVoiceToggle.textContent = L.voice ? '🔊 음성 ON' : '🔊 음성';
    }
    if (el.btnLiveRef) {
      el.btnLiveRef.textContent = L.ref ? '기준점 다시 고정' : '기준점 고정';
      el.btnLiveRef.classList.toggle('fixed', !!L.ref);
    }
    if (el.btnLiveRec) {
      el.btnLiveRec.classList.toggle('recording', !!L.recording);
      el.btnLiveRec.classList.toggle('counting', L.countdownLeft > 0);
      el.btnLiveRec.textContent = L.countdownLeft > 0 ? '■ 카운트다운 취소' : (L.recording ? '■ 녹화 종료 및 분석' : '● 녹화 시작');
    }
    if (el.btnLiveFlip) el.btnLiveFlip.disabled = !!(L.recording || L.countdownLeft > 0);
    if (el.btnLiveCam) {
      el.btnLiveCam.classList.toggle('on', !!(L.active || L.starting));
      el.btnLiveCam.setAttribute('aria-pressed', String(!!(L.active || L.starting)));
    }
  }

  function liveSessionOpen() {
    return !!(state.live.active || state.live.starting || (el.liveCard && !el.liveCard.hidden));
  }

  // ---------- 카메라 열기/닫기/전환 ----------
  async function openLiveCamera() {
    const L = state.live;
    if (L.active || L.starting) return;
    L.starting = true;
    L.error = null;
    if (!L.prevSwing) L.prevSwing = state.swing;
    if (state.swing && state.swing.videoEl) { try { state.swing.videoEl.pause(); } catch (e) { /* ignore */ } }
    state.swing = null;
    state.currentFrame = 0; state.manualMode = false; state.manualPhase = 'address';
    seeking = false; pendingSeekFrame = null;
    L.active = true;
    document.body.classList.add('live-mode');
    document.body.classList.add('camera-fullscreen'); // 카메라 화면 우선 풀스크린 오버레이 모드
    L.pose = null; L.poseAt = 0; L.holdPose = false; L.poseSource = null; L.ref = null; L.metrics = null; lastHudKey = '';
    L.recording = false; L.rec = null; L.exitRequested = false; L.alertLabelUntil = 0;
    L.guide = state.settings.liveGuide !== false;
    L.orient = state.settings.liveOrient === 'side' ? 'side' : 'front';
    L.voice = !!state.settings.liveVoice;
    L.countdownSel = [0, 3, 5].indexOf(Number(state.settings.liveCountdown)) >= 0 ? Number(state.settings.liveCountdown) : 0;
    el.liveCard.hidden = false;
    hideLiveMsg();
    el.liveAlert.hidden = true;
    el.liveCountdown.hidden = true;
    el.liveHint.textContent = LIVE_HINT_DEFAULT;
    el.sourceHint.hidden = false;
    el.sourceHint.textContent = '실시간 카메라 코칭 중 · 카메라 영상은 기기 안에서만 처리돼요. [카메라 종료]를 누르면 카메라가 즉시 꺼집니다.';
    syncLiveControls();
    el.stageEmpty.hidden = true; el.stageLoading.hidden = true;
    el.stageWrap.classList.remove('manual');
    el.stageCanvas.style.display = 'none'; el.stageWrap.style.width = '';
    renderAnalyzeUI();
    el.stageEmpty.hidden = true; el.stageLoading.hidden = true;
    el.sourceHint.hidden = false;
    el.sourceHint.textContent = '실시간 카메라 코칭 중 · 카메라 영상은 기기 안에서만 처리돼요. [카메라 종료]를 누르면 카메라가 즉시 꺼집니다.';
    el.badgeMode.hidden = false; el.badgeMode.textContent = '● LIVE · 실시간'; el.badgeMode.className = 'sbadge sbadge-live';
    el.badgePhase.hidden = true;
    setEngineStatus('실시간 카메라 코칭');
    updateLiveHud(true);
    setLiveStatus('카메라 권한 요청 중…');

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      showLiveError(Object.assign(new Error('no mediaDevices'), { name: 'UnsupportedError' }));
      return;
    }
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: { ideal: L.facing }, width: { ideal: 1280 }, height: { ideal: 720 } }
      });
    } catch (err) {
      if (state.live === L) showLiveError(err);
      return;
    }
    if (state.live !== L || !L.active) { try { stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* ignore */ } return; }
    const setup = await attachLiveStream(stream);
    if (!setup) return;
    L.starting = false;
    if (L.landmarker) { L.mpReady = true; setLiveStatus('실시간 포즈 감지 중 · 사람을 찾는 중'); el.liveHint.textContent = LIVE_HINT_DEFAULT; }
    else { setLiveStatus('카메라 연결됨 · 포즈 모델 준비 중…'); loadLiveLandmarker(); }
    syncLiveControls();
  }

  async function attachLiveStream(stream) {
    const L = state.live;
    L.stream = stream;
    const track = stream.getVideoTracks()[0];
    try {
      const st = track && track.getSettings ? track.getSettings() : {};
      if (st.facingMode === 'environment' || st.facingMode === 'user') L.facing = st.facingMode;
    } catch (e) { /* ignore */ }
    L.mirrored = L.facing === 'user';
    const video = document.createElement('video');
    video.muted = true; video.playsInline = true; video.autoplay = true;
    video.setAttribute('playsinline', ''); video.setAttribute('muted', '');
    video.srcObject = stream;
    el.videoHost.appendChild(video);
    L.videoEl = video;
    try { await video.play(); } catch (e) { /* ignore */ }
    const gotMeta = await new Promise((resolve) => {
      if (video.videoWidth > 0) { resolve(true); return; }
      const to = setTimeout(() => resolve(false), 5000);
      video.addEventListener('loadedmetadata', () => { clearTimeout(to); resolve(true); }, { once: true });
    });
    if (!L.active) return false;
    if (!gotMeta || !video.videoWidth) {
      showLiveError(Object.assign(new Error('no video size'), { name: 'NotReadableError' }));
      return false;
    }
    const vw = video.videoWidth, vh = video.videoHeight;
    if (vw >= vh) { L.W = 720; L.H = Math.max(2, Math.round(720 * vh / vw)); }
    else { L.H = 720; L.W = Math.max(2, Math.round(720 * vw / vh)); }
    L.lastVideoTime = -1; L.lastDetectAt = 0;
    fitStageCanvas();
    if (L.raf) cancelAnimationFrame(L.raf);
    L.raf = requestAnimationFrame(liveLoop);
    return true;
  }

  function loadLiveLandmarker() {
    const L = state.live;
    if (L.mpLoading) return;
    L.mpLoading = true; L.mpFailed = false;
    const slowTimer = setTimeout(() => {
      if (state.live === L && L.active && !L.mpReady && !L.mpFailed) {
        setLiveStatus('포즈 모델을 불러오는 중이에요…');
        el.liveHint.textContent = '포즈 모델을 불러오는 중이에요. 카메라 영상은 바로 보이고, 준비되면 골격선이 자동으로 나타나요.';
      }
    }, 5000);
    withTimeout(loadPoseLandmarker(), 25000, 'MediaPipe 로드').then((lm) => {
      clearTimeout(slowTimer);
      L.mpLoading = false;
      if (state.live !== L) return;
      L.landmarker = lm; L.mpReady = true; L.mpFailed = false;
      if (L.active) {
        hideLiveMsg();
        setLiveStatus('실시간 포즈 감지 중 · 사람을 찾는 중');
        el.liveHint.textContent = LIVE_HINT_DEFAULT;
      }
    }).catch(() => {
      clearTimeout(slowTimer);
      L.mpLoading = false; L.mpFailed = true;
      if (state.live !== L) return;
      if (L.active) {
        setLiveStatus('포즈 감지 없이 카메라만 표시 중');
        el.liveHint.textContent = '포즈 모델을 불러오지 못했어요(오프라인·CDN 차단 등). 지금은 카메라 영상만 보이고, 녹화한 영상은 분석 화면에서 수동 기준점으로 계속 진단할 수 있어요.';
        showLiveMsg('info', '포즈 모델을 불러오지 못했어요', '카메라 영상과 녹화는 그대로 사용할 수 있어요. 모델이 준비되면 골격선·실시간 수치가 다시 표시되고, 녹화 영상은 수동 기준점 모드로 진단할 수 있어요.', { actions: true, retry: true });
      }
    });
  }

  function showLiveError(err) {
    const L = state.live;
    L.starting = false;
    const m = liveErrMessage(err);
    L.error = m.title;
    if (L.raf) cancelAnimationFrame(L.raf); L.raf = null;
    stopLiveStream();
    L.active = false;
    el.stageCanvas.style.display = 'none';
    el.stageWrap.style.width = '';
    el.badgeMode.hidden = true; el.badgePhase.hidden = true;
    el.liveCard.hidden = false;
    setLiveStatus('카메라를 열 수 없어요');
    showLiveMsg('error', m.title, m.desc, { retry: true, actions: true });
    el.liveHint.textContent = '아래 [데모로 체험] 또는 [영상 불러오기]로 모든 기능을 그대로 써 볼 수 있어요.';
    el.liveAlert.hidden = true;
    L.metrics = null;
    updateLiveHud(true);
    syncLiveControls();
  }

  function stopLiveStream() {
    const L = state.live;
    if (L.stream) { try { L.stream.getTracks().forEach((t) => { try { t.stop(); } catch (e) { /* ignore */ } }); } catch (e) { /* ignore */ } }
    L.stream = null;
    if (L.videoEl) {
      try { L.videoEl.pause(); } catch (e) { /* ignore */ }
      try { L.videoEl.srcObject = null; } catch (e) { /* ignore */ }
      try { L.videoEl.remove(); } catch (e) { /* ignore */ }
    }
    L.videoEl = null;
  }

  function closeLiveCamera(opts) {
    opts = opts || {};
    const L = state.live;
    if (L.raf) cancelAnimationFrame(L.raf);
    L.raf = null;
    clearLiveCountdown();
    if (L.recTimer) { clearInterval(L.recTimer); L.recTimer = null; }
    if (L.rec && L.rec.rec && L.rec.rec.state && L.rec.rec.state !== 'inactive') {
      L.rec.rec.onstop = null;
      try { L.rec.rec.stop(); } catch (e) { /* ignore */ }
    }
    L.rec = null; L.recording = false; L.exitRequested = false;
    stopLiveStream();
    L.active = false; L.starting = false; L.pose = null; L.holdPose = false; L.ref = null; L.metrics = null; L.lastVideoTime = -1;
    L.renderScale = 1;
    document.body.classList.remove('live-mode');
    document.body.classList.remove('camera-fullscreen');
    el.liveCard.hidden = true;
    el.liveCountdown.hidden = true;
    el.liveMsg.hidden = true;
    el.liveAlert.hidden = true;
    el.stageCanvas.style.display = 'none';
    el.stageCanvas.style.width = ''; el.stageCanvas.style.height = '';
    el.stageWrap.style.width = '';
    el.badgeMode.hidden = true; el.badgePhase.hidden = true;
    setLiveStatus('');
    lastHudKey = '';
    const prev = L.prevSwing;
    L.prevSwing = null;
    if (opts.restore && prev && !state.swing) {
      state.swing = prev;
      if (prev.mode === 'demo') { el.sourceHint.hidden = true; }
      else if (prev.fileName) { el.sourceHint.hidden = false; el.sourceHint.textContent = prev.fileName + ' · 이전 분석 화면으로 돌아왔어요.'; }
      fitStageCanvas();
      renderAnalyzeUI();
      if (prev.mode === 'demo') el.sourceHint.hidden = true;
      drawStage();
    } else {
      renderAnalyzeUI();
      if (state.swing) fitStageCanvas();
    }
    syncLiveControls();
  }

  async function flipLiveCamera() {
    const L = state.live;
    if (!L.active) return;
    if (L.recording || L.countdownLeft > 0) { toast('녹화 중에는 전면/후면을 바꿀 수 없어요.'); return; }
    const prevFacing = L.facing;
    const next = prevFacing === 'user' ? 'environment' : 'user';
    setLiveStatus('카메라 전환 중…');
    stopLiveStream();
    L.pose = null; L.ref = null; L.metrics = null; updateLiveHud(true);
    L.facing = next;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: next }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      if (!L.active) { try { stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* ignore */ } return; }
      L.facing = next; // attachLiveStream이 기기 보고값으로 덮어쓸 수 있으니 전환 의도를 우선
      const ok = await attachLiveStream(stream);
      if (!ok) return;
      L.facing = next;
      L.mirrored = next === 'user';
      setLiveStatus(L.mpReady ? '실시간 포즈 감지 중 · 사람을 찾는 중' : '카메라 연결됨 · 포즈 모델 준비 중…');
      el.liveHint.textContent = LIVE_HINT_DEFAULT;
      syncLiveControls();
      toast(next === 'user' ? '전면 카메라로 전환했어요 (거울 모드).' : '후면 카메라로 전환했어요.', 1800);
    } catch (err) {
      if (!L.active) return;
      L.facing = prevFacing;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: prevFacing } } });
        if (!L.active) { try { stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* ignore */ } return; }
        await attachLiveStream(stream);
        L.facing = prevFacing; L.mirrored = prevFacing === 'user';
        setLiveStatus(L.mpReady ? '실시간 포즈 감지 중 · 사람을 찾는 중' : '카메라 연결됨 · 포즈 모델 준비 중…');
      } catch (e2) {
        showLiveError(err);
        return;
      }
      toast('카메라를 전환하지 못해 원래 카메라로 돌아왔어요.', 2400);
    }
  }

  // ---------- 라이브 루프 ----------
  function liveLoop() {
    const L = state.live;
    if (!L.active) return;
    const now = performance.now();
    const v = L.videoEl;
    if (v && v.readyState >= 2 && v.videoWidth) {
      const detectGap = Math.max(60, Math.min(500, (L.detectMs || 30) * 2));
      if (L.landmarker && !L.holdPose && v.currentTime !== L.lastVideoTime && now - L.lastDetectAt >= detectGap) {
        L.lastVideoTime = v.currentTime; L.lastDetectAt = now;
        let res = null;
        const t0 = performance.now();
        try { res = L.landmarker.detectForVideo(v, nextPoseTs()); } catch (err) { res = null; }
        L.detectMs = performance.now() - t0;
        if (res && res.landmarks && res.landmarks[0]) {
          let pose = jointsFromLandmarks(res.landmarks[0], L.W, L.H);
          if (pose) {
            if (L.mirrored) pose = mirrorLivePose(pose, L.W);
            L.pose = pose; L.poseAt = now; L.poseSource = 'mediapipe';
          }
        } else if (L.pose && L.poseSource === 'mediapipe' && now - L.poseAt > 900) {
          L.pose = null;
        }
      }
    }
    const lm = computeLiveMetrics(L.pose, L.ref);
    L.metrics = lm;
    updateLiveHud(false);
    maybeLiveAlert(lm, now);
    if (L.alertLabelUntil && now > L.alertLabelUntil) { L.alertLabelUntil = 0; if (el.liveAlert) el.liveAlert.hidden = true; }
    if (L.mpReady && !L.recording && !L.countdownLeft) {
      const want = L.pose ? '실시간 포즈 감지 중 · 자세 인식됨' : '실시간 포즈 감지 중 · 사람을 찾는 중';
      if (L.status !== want) setLiveStatus(want);
    }
    drawLiveStage();
    L.raf = requestAnimationFrame(liveLoop);
  }

  // ---------- 기준점 고정 · 음성 토글 · 가이드 ----------
  function fixLiveRef() {
    const L = state.live;
    if (!L.active) return;
    const ref = liveRefFromPose(L.pose);
    if (!ref) { toast('어드레스 자세가 화면에 보이면 기준점을 고정할 수 있어요. 전신이 나오게 서 주세요.', 2600); return; }
    L.ref = ref;
    L.lastAlertAt = 0;
    L.metrics = computeLiveMetrics(L.pose, L.ref);
    updateLiveHud(true);
    syncLiveControls();
    drawLiveStage();
    toast('어드레스 기준점을 고정했어요. 이제 머리 이탈·스웨이·척추각 이탈을 실시간으로 보여 드려요.', 2800);
  }

  function toggleLiveVoice() {
    const L = state.live;
    L.voice = !L.voice;
    state.settings.liveVoice = L.voice;
    persistSettings();
    syncLiveControls();
    if (L.voice) {
      ensureAudio();
      try { if ('speechSynthesis' in window && window.speechSynthesis.getVoices) window.speechSynthesis.getVoices(); } catch (e) { /* ignore */ }
      toast('음성 코칭을 켰어요 — 기준을 크게 벗어나면 3초에 한 번 알림음과 짧은 안내로 알려드려요.', 2600);
    } else {
      toast('음성 코칭을 껐어요.');
    }
  }

  // ---------- 카운트다운 · 녹화 ----------
  function clearLiveCountdown() {
    const L = state.live;
    if (L.countdownTimer) { clearInterval(L.countdownTimer); L.countdownTimer = null; }
    L.countdownLeft = 0;
    if (el.liveCountdown) el.liveCountdown.hidden = true;
    if (el.countdownNum) el.countdownNum.textContent = '3';
  }

  function startCountdown(sec) {
    const L = state.live;
    if (L.recording || L.countdownLeft > 0) return;
    if (!L.active || !L.stream) { toast('카메라가 켜져 있을 때 녹화할 수 있어요.'); return; }
    if (sec <= 0) { beginRecording(); return; }
    L.countdownLeft = sec;
    el.liveCountdown.hidden = false;
    if (el.countdownNum) el.countdownNum.textContent = String(sec);
    setLiveStatus(sec + '초 뒤 녹화 시작…');
    el.liveHint.textContent = '카운트다운이 끝나면 자동으로 녹화가 시작돼요. 매트로 걸어가 어드레스 자세를 잡으세요.';
    syncLiveControls();
    beepTone(640, 0.09);
    L.countdownTimer = setInterval(() => {
      L.countdownLeft -= 1;
      if (L.countdownLeft > 0) {
        if (el.countdownNum) el.countdownNum.textContent = String(L.countdownLeft);
        setLiveStatus(L.countdownLeft + '초 뒤 녹화 시작…');
        beepTone(640, 0.09);
      } else {
        clearInterval(L.countdownTimer); L.countdownTimer = null;
        el.liveCountdown.hidden = true;
        beepTone(980, 0.16);
        beginRecording();
      }
    }, 1000);
  }

  function cancelCountdown() {
    const L = state.live;
    if (!L.countdownTimer) return;
    clearLiveCountdown();
    el.liveHint.textContent = LIVE_HINT_DEFAULT;
    setLiveStatus(L.mpReady ? '실시간 포즈 감지 중 · 사람을 찾는 중' : '카메라 연결됨');
    syncLiveControls();
    toast('카운트다운을 취소했어요.');
  }

  function pickRecorderMime() {
    const list = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) return '';
    for (const t of list) { try { if (MediaRecorder.isTypeSupported(t)) return t; } catch (e) { /* ignore */ } }
    return '';
  }

  function beginRecording() {
    const L = state.live;
    if (!L.active || !L.stream) return;
    if (typeof MediaRecorder === 'undefined') {
      showLiveMsg('error', '이 브라우저는 녹화를 지원하지 않아요', 'Chrome·Edge·Safari 최신 버전에서 다시 시도해 주세요. 지금도 데모·영상 불러오기로 분석할 수 있어요.', { actions: true, retry: false });
      return;
    }
    let rec;
    try {
      const mime = pickRecorderMime();
      rec = mime ? new MediaRecorder(L.stream, { mimeType: mime, videoBitsPerSecond: 4500000 }) : new MediaRecorder(L.stream);
    } catch (err) {
      showLiveMsg('error', '녹화를 시작하지 못했어요', '다른 앱이 카메라를 쓰고 있는지 확인한 뒤 다시 시도해 주세요. 데모·영상 불러오기로도 진단할 수 있어요.', { actions: true, retry: false });
      return;
    }
    const chunks = [];
    const startedAt = performance.now();
    L.rec = { rec, chunks, mime: rec.mimeType || 'video/webm', startedAt };
    L.recording = true;
    L.exitRequested = false;
    L.recStartedAt = startedAt;
    L.lastVideoTime = -1;
    if (L.recTimer) clearInterval(L.recTimer);
    L.recTimer = setInterval(() => {
      if (!L.recording) return;
      const el2 = performance.now() - L.recStartedAt;
      const sec = Math.floor(el2 / 1000);
      setLiveStatus('● 녹화 중 ' + Math.floor(sec / 60) + ':' + pad2(sec % 60) + ' · 최대 8초');
      if (el2 >= LIVE_MAX_REC_MS) { toast('8초가 지나 자동으로 녹화를 멈췄어요.', 2200); stopRecorderNow(); }
    }, 200);
    rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onerror = () => {
      if (L.recTimer) { clearInterval(L.recTimer); L.recTimer = null; }
      L.recording = false; L.rec = null;
      syncLiveControls();
      setLiveStatus('녹화 오류 — 다시 시도해 주세요');
      toast('녹화 중 문제가 생겼어요. 다시 시도해 주세요.', 2600);
    };
    rec.onstop = () => { finishRecording(); };
    try { rec.start(); } catch (err) {
      if (L.recTimer) { clearInterval(L.recTimer); L.recTimer = null; }
      L.recording = false; L.rec = null;
      syncLiveControls();
      showLiveMsg('error', '녹화를 시작하지 못했어요', '다시 시도해 주세요. 데모·영상 불러오기로도 진단할 수 있어요.', { actions: true, retry: false });
      return;
    }
    if (!L.ref) toast('팁: 어드레스 자세에서 [기준점 고정]을 먼저 누르면 녹화 중에도 이탈을 알려드려요.', 2600);
    setLiveStatus('● 녹화 중 0:00 · 최대 8초');
    el.liveHint.textContent = '녹화 중… 스윙 1회가 끝나면 [■ 녹화 종료 및 분석]을 누르세요. 8초가 지나면 자동으로 멈춰 분석합니다.';
    syncLiveControls();
  }

  function stopRecorderNow() {
    const L = state.live;
    if (!L.recording || !L.rec) return;
    const elapsed = performance.now() - L.recStartedAt;
    if (elapsed < LIVE_MIN_REC_MS && !L.exitRequested) { toast('조금만 더 녹화해 주세요 — 스윙 1회(0.4초 이상)가 필요해요.', 2000); return; }
    L.recording = false;
    if (L.recTimer) { clearInterval(L.recTimer); L.recTimer = null; }
    setLiveStatus('녹화 마무리 중…');
    syncLiveControls();
    try { L.rec.rec.stop(); } catch (e) { finishRecording(); }
  }

  function finishRecording() {
    const L = state.live;
    const session = L.rec;
    L.rec = null; L.recording = false;
    if (L.recTimer) { clearInterval(L.recTimer); L.recTimer = null; }
    if (!session) return;
    const elapsed = performance.now() - session.startedAt;
    const exitRequested = L.exitRequested;
    const mime = session.mime || 'video/webm';
    const blob = new Blob(session.chunks, { type: mime.split(';')[0] || 'video/webm' });
    if (exitRequested) {
      L.exitRequested = false;
      closeLiveCamera({ restore: true });
      toast('녹화를 취소하고 카메라를 종료했어요.');
      return;
    }
    if (!blob.size || elapsed < LIVE_MIN_REC_MS) {
      toast('녹화가 너무 짧아 분석할 수 없어요. 다시 녹화해 주세요.', 2600);
      setLiveStatus(L.mpReady ? '실시간 포즈 감지 중 · 사람을 찾는 중' : '카메라 연결됨');
      syncLiveControls();
      return;
    }
    const ext = /mp4/.test(mime) ? 'mp4' : 'webm';
    const fname = '실시간 카메라 녹화.' + ext;
    let file;
    try { file = new File([blob], fname, { type: blob.type || 'video/' + ext }); }
    catch (e) { file = blob; try { Object.defineProperty(file, 'name', { value: fname }); } catch (e2) { /* ignore */ } }
    closeLiveCamera({ restore: false });
    toast('녹화 완료 — 3초 자동 진단을 시작합니다.', 2400);
    handleFile(file);
  }

  function exitLiveCamera() {
    const L = state.live;
    if (!L.active && !L.recording) { closeLiveCamera({ restore: true }); return; }
    if (L.countdownTimer) cancelCountdown();
    if (L.recording && L.rec) { L.exitRequested = true; stopRecorderNow(); return; }
    closeLiveCamera({ restore: true });
    toast('카메라를 종료했어요.');
  }

  function onLiveRecClick() {
    const L = state.live;
    if (L.countdownLeft > 0) { cancelCountdown(); return; }
    if (L.recording) { stopRecorderNow(); return; }
    if (!L.active || !L.stream) { openLiveCamera(); return; }
    startCountdown(L.countdownSel);
  }

  // =====================================================================
  // 17. 이벤트 바인딩
  // =====================================================================
  function bindEvents() {
    // 탭
    el.navBtns.forEach((b) => b.addEventListener('click', () => activateTab(b.dataset.tab)));
    $$('[data-goto-tab]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); activateTab(a.dataset.gotoTab); }));

    // 소스
    el.btnDemo.addEventListener('click', () => {
      if (liveSessionOpen()) closeLiveCamera({ restore: false });
      loadDemo(state.swing && state.swing.mode === 'demo' ? state.swing.demoKey : 'after');
    });
    el.btnUpload.addEventListener('click', () => {
      if (liveSessionOpen()) closeLiveCamera({ restore: false });
      el.fileInput.click();
    });
    el.btnLiveCam.addEventListener('click', () => {
      if (state.live.active || state.live.starting) {
        if (el.liveCard && el.liveCard.scrollIntoView) el.liveCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        return;
      }
      openLiveCamera();
    });
    el.fileInput.addEventListener('change', () => {
      const f = el.fileInput.files && el.fileInput.files[0];
      el.fileInput.value = '';
      if (f) handleFile(f);
    });
    el.demoPickBtns.forEach((b) => b.addEventListener('click', () => loadDemo(b.dataset.demo)));

    // 실시간 카메라 코칭
    el.liveGuideToggle.addEventListener('click', () => {
      state.live.guide = !state.live.guide;
      state.settings.liveGuide = state.live.guide;
      persistSettings();
      syncLiveControls();
      drawLiveStage();
    });
    el.liveOrientBtns.forEach((b) => b.addEventListener('click', () => {
      if (state.live.recording) { toast('녹화 중에는 촬영 방향을 바꿀 수 없어요.'); return; }
      state.live.orient = b.dataset.orient === 'side' ? 'side' : 'front';
      state.settings.liveOrient = state.live.orient;
      persistSettings();
      syncLiveControls();
      drawLiveStage();
    }));
    el.liveTimerBtns.forEach((b) => b.addEventListener('click', () => {
      if (state.live.recording || state.live.countdownLeft > 0) { toast('녹화 중에는 타이머를 바꿀 수 없어요.'); return; }
      state.live.countdownSel = Number(b.dataset.countdown) || 0;
      state.settings.liveCountdown = state.live.countdownSel;
      persistSettings();
      syncLiveControls();
    }));
    el.liveVoiceToggle.addEventListener('click', toggleLiveVoice);
    el.btnLiveRef.addEventListener('click', fixLiveRef);
    el.btnLiveRec.addEventListener('click', onLiveRecClick);
    el.btnLiveFlip.addEventListener('click', flipLiveCamera);
    el.btnLiveExit.addEventListener('click', exitLiveCamera);
    el.liveRetry.addEventListener('click', () => {
      hideLiveMsg();
      if (state.live.active) loadLiveLandmarker();
      else openLiveCamera();
    });
    el.liveFallbackDemo.addEventListener('click', () => {
      if (liveSessionOpen()) closeLiveCamera({ restore: false });
      activateTab('analyze');
      loadDemo('after');
    });
    el.liveFallbackUpload.addEventListener('click', () => {
      if (liveSessionOpen()) closeLiveCamera({ restore: false });
      el.fileInput.click();
    });

    // 토글
    el.tgSkeleton.addEventListener('click', () => setSkeleton(!state.showSkeleton));
    el.tgBaseline.addEventListener('click', () => setBaseline(!state.showBaselines));
    el.tgManual.addEventListener('click', () => {
      if (!state.swing) return;
      if (state.manualMode) leaveManualMode(); else enterManualFromCurrent();
    });

    // 슬라이더
    el.frameSlider.addEventListener('input', () => {
      if (!state.swing) return;
      state.currentFrame = clamp(parseInt(el.frameSlider.value, 10) || 0, 0, state.swing.frameCount - 1);
      updateFrameReadout();
      updateStageBadges();
      el.phaseChips.forEach((c) => c.classList.toggle('is-current', state.swing.phases[c.dataset.phase] === state.currentFrame));
      if (state.swing.mode === 'video') requestVideoSeek(state.currentFrame); else drawStage();
    });

    // 단계 버튼
    el.phaseChips.forEach((c) => c.addEventListener('click', () => assignPhase(c.dataset.phase)));

    // 수동 핸들 드래그
    el.stageCanvas.addEventListener('pointerdown', onStagePointerDown);
    el.stageCanvas.addEventListener('pointermove', onStagePointerMove);
    el.stageCanvas.addEventListener('pointerup', onStagePointerUp);
    el.stageCanvas.addEventListener('pointercancel', onStagePointerUp);

    // 저장 / 공유
    el.btnSave.addEventListener('click', saveCurrentSwing);
    el.btnShare.addEventListener('click', openShareSheet);

    // 비교
    el.selA.addEventListener('change', () => { state.compare.aId = el.selA.value; if (state.compare.aId === state.compare.bId) { state.compare.bId = state.compare.aId === 'demo:after' ? 'demo:before' : 'demo:after'; el.selB.value = state.compare.bId; } state.compare.views.a = null; state.compare.views.b = null; ensureCompareViews().then(renderCompare); });
    el.selB.addEventListener('change', () => { state.compare.bId = el.selB.value; if (state.compare.aId === state.compare.bId) { state.compare.aId = state.compare.bId === 'demo:after' ? 'demo:before' : 'demo:after'; el.selA.value = state.compare.aId; } state.compare.views.a = null; state.compare.views.b = null; ensureCompareViews().then(renderCompare); });
    el.cmpSlider.addEventListener('input', () => { stopComparePlay(); setCompareProgress(parseFloat(el.cmpSlider.value) || 0, true); });
    el.cmpPlay.addEventListener('click', toggleComparePlay);

    // 기록
    el.recList.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const item = btn.closest('.rec-item');
      const id = item && item.dataset.id;
      if (!id) return;
      const act = btn.dataset.act;
      if (act === 'del') { deleteRecord(id); return; }
      if (act === 'a' || act === 'b') {
        if (act === 'a') { if (state.compare.bId === id) state.compare.bId = state.compare.aId; state.compare.aId = id; }
        else { if (state.compare.aId === id) state.compare.aId = state.compare.bId; state.compare.bId = id; }
        state.compare.views = { a: null, b: null };
        refreshCompareSelects();
        toast(act === 'a' ? 'A(이전) 스윙으로 넣었어요. 비교 탭에서 확인하세요.' : 'B(교정) 스윙으로 넣었어요. 비교 탭에서 확인하세요.');
      }
    });
    el.btnClearAll.addEventListener('click', () => clearAllRecords(el.btnClearAll));
    el.btnEmptyDemo.addEventListener('click', () => { activateTab('analyze'); loadDemo('after'); });

    // 설정
    el.swSkeleton.addEventListener('click', () => setSkeleton(!state.showSkeleton));
    el.swBaseline.addEventListener('click', () => setBaseline(!state.showBaselines));
    el.swWatermark.addEventListener('click', () => setWatermark(!state.settings.watermark));
    el.btnSettingsClear.addEventListener('click', () => clearAllRecords(el.btnSettingsClear));

    // 진단 카드 시트
    el.shareClose.addEventListener('click', closeShareSheet);
    el.shareClose2.addEventListener('click', closeShareSheet);
    el.sheet.addEventListener('click', (e) => { if (e.target === el.sheet) closeShareSheet(); });
    el.shareFormatBtns.forEach((b) => b.addEventListener('click', () => {
      state.share.layout = b.dataset.layout;
      el.shareFormatBtns.forEach((x) => x.classList.toggle('on', x === b));
      refreshSharePreview();
    }));
    el.shareDownload.addEventListener('click', downloadShareCard);

    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      if (state.share.open) { closeShareSheet(); return; }
      if (liveSessionOpen()) exitLiveCamera();
    });

    // 리사이즈
    let rsTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(rsTimer);
      rsTimer = setTimeout(() => {
        if (state.tab === 'analyze') fitStageCanvas();
      }, 120);
    });
  }

  // =====================================================================
  // 18. 초기화
  // =====================================================================
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => { /* 오프라인 캐시는 선택 사항 */ });
    });
  }

  function init() {
    cacheEls();
    state.records = loadRecords();
    state.settings = loadSettings();
    state.showSkeleton = !!state.settings.skeleton;
    state.showBaselines = !!state.settings.baseline;
    state.live.guide = state.settings.liveGuide !== false;
    state.live.orient = state.settings.liveOrient === 'side' ? 'side' : 'front';
    state.live.voice = !!state.settings.liveVoice;
    state.live.countdownSel = [0, 3, 5].indexOf(Number(state.settings.liveCountdown)) >= 0 ? Number(state.settings.liveCountdown) : 0;

    if (window.renderSwingRefs) window.renderSwingRefs({ github: 'refs-github', intl: 'refs-intl', kr: 'refs-kr' });

    bindEvents();
    refreshCompareSelects();
    syncSettingsUI();
    renderAnalyzeUI();
    renderRecords();
    registerServiceWorker();

    // URL 파라미터: ?demo=before|after  ?tab=compare|records|settings
    const qs = new URLSearchParams(location.search);
    const demoParam = qs.get('demo');
    const tabParam = qs.get('tab');
    if (demoParam) loadDemo(demoParam);
    if (tabParam && ['analyze', 'compare', 'records', 'settings'].indexOf(tabParam) >= 0) activateTab(tabParam);
    else if (demoParam) activateTab('analyze');

    // 테스트/디버그용 상태 노출 (읽기 전용 + 실시간 카메라 테스트 훅)
    window.__swingcheck = {
      state, loadDemo, computeMetrics, THRESH, computeScore, metricScores, drillsFor, version: APP_VERSION,
      liveTest: {
        injectPose(joints, hold) {
          const L = state.live;
          if (!L.active) return false;
          const clean = {};
          const keys = ['head', 'lShoulder', 'rShoulder', 'lElbow', 'rElbow', 'lWrist', 'rWrist', 'lHip', 'rHip', 'lKnee', 'rKnee', 'lAnkle', 'rAnkle'];
          for (const k of keys) if (joints && joints[k] && typeof joints[k].x === 'number') clean[k] = { x: joints[k].x, y: joints[k].y };
          if (!liveCorePose(clean)) return false;
          L.pose = clean; L.poseAt = performance.now(); L.poseSource = 'test'; L.holdPose = hold !== false;
          L.metrics = computeLiveMetrics(L.pose, L.ref);
          updateLiveHud(true);
          drawLiveStage();
          return true;
        },
        clearPose() {
          const L = state.live;
          L.pose = null; L.poseSource = null; L.holdPose = false;
          L.metrics = computeLiveMetrics(null, L.ref);
          updateLiveHud(true);
          drawLiveStage();
        },
        fixRef: fixLiveRef,
        metrics: () => state.live.metrics
      }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
