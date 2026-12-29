/* 헬스케어 AI 서비스 — HealthCare AI
   가입·서버 없이 브라우저에서만 동작하는 올인원 건강 관리 앱.
   모든 수치는 공개된 공식(Mifflin-St Jeor, MET, EMA 등)으로 결정적으로 계산합니다. */
(function () {
  'use strict';

  var STORAGE_KEY = 'healthcare-ai-v1';
  var TABS = ['today', 'diet', 'bio', 'insights'];
  var SLOT_LABELS = { breakfast: '아침', lunch: '점심', dinner: '저녁', snack: '간식' };
  var SLOT_ORDER = ['breakfast', 'lunch', 'dinner', 'snack'];

  var ACTIVITY_LEVELS = [
    { id: 'sedentary', label: '거의 앉아서', factor: 1.2 },
    { id: 'light', label: '가벼운 활동', factor: 1.375 },
    { id: 'moderate', label: '보통 활동', factor: 1.55 },
    { id: 'active', label: '활발한 활동', factor: 1.725 },
    { id: 'very', label: '매우 활발', factor: 1.9 }
  ];
  var GOALS = {
    lose: { label: '감량', factor: 0.85 },
    maintain: { label: '유지', factor: 1 },
    gain: { label: '증량', factor: 1.15 }
  };
  var SPLITS = {
    balanced: { label: '균형 40/30/30', c: 40, p: 30, f: 30 },
    highProtein: { label: '고단백 35/35/30', c: 35, p: 35, f: 30 },
    lowCarb: { label: '저탄고지 25/35/40', c: 25, p: 35, f: 40 }
  };
  var EXERCISES = [
    { id: 'walk', name: '걷기 (4km/h)', met: 3.5 },
    { id: 'brisk', name: '빠른 걷기 (6km/h)', met: 4.3 },
    { id: 'run', name: '러닝 (8km/h)', met: 8.3 },
    { id: 'swim', name: '수영', met: 6.0 },
    { id: 'cycling', name: '자전거', met: 6.8 },
    { id: 'strength', name: '근력 운동', met: 5.0 },
    { id: 'yoga', name: '요가', met: 2.5 },
    { id: 'hiking', name: '등산', met: 6.5 },
    { id: 'rope', name: '줄넘기', met: 10.0 },
    { id: 'hiit', name: 'HIIT', met: 8.0 }
  ];
  var FOOD_PRESETS = [
    { name: '흰쌀밥 1공기', kcal: 310, c: 68, p: 5.5, f: 0.6 },
    { name: '현미밥 1공기', kcal: 300, c: 63, p: 6, f: 2.4 },
    { name: '잡곡밥 1공기', kcal: 305, c: 64, p: 6.5, f: 1.5 },
    { name: '김치찌개 1인분', kcal: 260, c: 12, p: 18, f: 15 },
    { name: '된장찌개 1인분', kcal: 190, c: 16, p: 13, f: 9 },
    { name: '삼겹살 구이 100g', kcal: 380, c: 0, p: 17, f: 34 },
    { name: '닭가슴살 구이 100g', kcal: 165, c: 0, p: 31, f: 3.6 },
    { name: '닭가슴살 샐러드', kcal: 550, c: 52, p: 44, f: 18 },
    { name: '삶은 계란 1개', kcal: 78, c: 0.6, p: 6.3, f: 5.3 },
    { name: '계란후라이 1개', kcal: 90, c: 0.4, p: 6.3, f: 7 },
    { name: '아보카도 토스트 & 삶은 계란', kcal: 450, c: 42, p: 24, f: 21 },
    { name: '아보카도 1/2개', kcal: 120, c: 6, p: 1.5, f: 11 },
    { name: '연어구이 & 채소', kcal: 600, c: 51, p: 36, f: 28 },
    { name: '연어구이 100g', kcal: 206, c: 0, p: 22, f: 12 },
    { name: '고등어구이 100g', kcal: 230, c: 0, p: 21, f: 16 },
    { name: '김치 1접시', kcal: 15, c: 3, p: 1, f: 0.2 },
    { name: '바나나 1개', kcal: 105, c: 27, p: 1.3, f: 0.4 },
    { name: '사과 1개', kcal: 95, c: 25, p: 0.5, f: 0.3 },
    { name: '아메리카노 1잔', kcal: 5, c: 1, p: 0.3, f: 0 },
    { name: '카페라떼 1잔', kcal: 180, c: 18, p: 9, f: 8 },
    { name: '두부 100g', kcal: 90, c: 2, p: 9, f: 5 },
    { name: '닭볶음탕 1인분', kcal: 480, c: 25, p: 32, f: 27 },
    { name: '김밥 1줄', kcal: 450, c: 70, p: 15, f: 10 },
    { name: '라면 1개', kcal: 500, c: 70, p: 10, f: 20 },
    { name: '떡볶이 1인분', kcal: 400, c: 80, p: 8, f: 6 },
    { name: '프로틴 쉐이크 1잔', kcal: 150, c: 8, p: 25, f: 3 },
    { name: '우유 1컵 (200ml)', kcal: 130, c: 10, p: 6.5, f: 7 },
    { name: '볶음나물 1접시', kcal: 70, c: 7, p: 3, f: 3 },
    { name: '연어 샐러드', kcal: 390, c: 18, p: 31, f: 21 },
    { name: '잡채 1접시', kcal: 280, c: 35, p: 8, f: 12 },
    { name: '그릭요거트 1컵', kcal: 120, c: 8, p: 12, f: 4 },
    { name: '견과류 한 줌', kcal: 150, c: 5, p: 5, f: 12 }
  ];

  var EVIDENCE = [
    {
      tag: '걸음',
      title: 'Daily steps and health outcomes in adults: a systematic review and dose-response meta-analysis',
      cite: 'Ding et al. (2025) · The Lancet Public Health',
      finding: '57개 연구·35개 코호트 메타분석. 하루 7,000보는 2,000보와 비교해 모든 원인 사망 위험 47%↓, 심혈관 질환 발생 25%↓, 치매 38%↓, 우울 증상 22%↓, 낙상 28%↓와 연관됐어요. 5,000~7,000보 부근에서 이득이 가장 크게 나타났습니다.',
      apply: '7,000보를 현실 목표로 링 게이지에 눈금·배지로 표시하고, 10,000보는 더 활동적인 사람을 위한 목표로 안내합니다.',
      dois: ['10.1016/s2468-2667(25)00164-1']
    },
    {
      tag: '걸음',
      title: 'Daily steps and all-cause mortality: a meta-analysis of 15 international cohorts',
      cite: 'Paluch et al. (2022) · The Lancet Public Health',
      finding: '15개 국제 코호트, 47,471명 분석. 60세 미만은 하루 8,000~10,000보, 60세 이상은 6,000~8,000보까지 걸을수록 사망 위험이 줄어들다 완만해졌어요.',
      apply: '나이에 따른 걸음 권장 구간(60세 미만 8,000~10,000보 / 60세 이상 6,000~8,000보)을 AI 리포트의 개선 포인트에 반영합니다.',
      dois: ['10.1016/s2468-2667(21)00302-9']
    },
    {
      tag: '에너지',
      title: '기초대사량 예측식(Mifflin-St Jeor)과 에너지 밸런스 추적(ENHANCE)',
      cite: 'Mifflin & St. Jeor (1990) · Am J Clin Nutr + Daw et al. (2026) · Int J Obesity',
      finding: 'Mifflin-St Jeor는 건강한 성인의 BMR을 추정하는 공식(남 = 10×체중 + 6.25×키 − 5×나이 + 5, 여 = 같은 식 − 161)을 제시했어요. ENHANCE는 매일 체중의 여러 추세와 스마트기기 걸음·운동, 2분 미만의 자가보고로 에너지 밸런스를 추정해 그룹 예측 추세가 평활 추세 분산의 90.4%를 설명(R²=0.904, 평균 절대오차 93g)했고, 4주 연구에서 참여자는 체중 측정의 94%를 완료했습니다.',
      apply: 'BMR(Mifflin-St Jeor) + 걸음(NEAT) + 운동(EAT) + 식사열(TEF, 섭취의 10%)로 오늘의 에너지 밸런스를 추정하고, 7일 EMA 체중 추세선으로 수분 변동을 걷어 냅니다.',
      dois: ['10.1093/ajcn/51.2.241', '10.1038/s41366-026-02100-8']
    },
    {
      tag: 'AI 코칭',
      title: 'AI Fitness OS: Verifiable, Multi-Metric Fitness Guidance by Constraining a Large Language Model with Deterministically Computed Targets',
      cite: 'Lopes & Bhavnagri (2026) · IJRASET',
      finding: '훈련·영양·수분·수면·체중·걸음·목표를 한 기록에 모으고, 모든 수치 목표를 공개된 공식으로 결정적으로 계산해 AI에 구속 조건으로 전달했어요. 1,000개 시뮬레이션 프로필에서 제약 식단안 1,000개 모두가 목표 칼로리의 ±5% 안에 들어왔고(비제약 75/1,000), 체중 분류 계산은 데이터셋 라벨과 98.82% 일치했습니다.',
      apply: '이 앱은 같은 원칙으로 모든 목표와 코칭 수치를 공식에서 결정적으로 계산하며, ±5% 오차 범위를 참고 기준으로 안내합니다.',
      dois: ['10.22214/ijraset.2026.85100']
    },
    {
      tag: '수면',
      title: 'Relationship of Sleep Duration With All-Cause Mortality and Cardiovascular Events: A Systematic Review and Dose-Response Meta-Analysis of Prospective Cohort Studies',
      cite: 'Yin et al. (2017) · Journal of the American Heart Association',
      finding: '전향적 코호트 57개 연구 메타분석. 수면 시간과 사망·심혈관 질환은 U자형이며 하루 7시간에서 위험이 가장 낮았어요. 7시간 미만은 1시간 짧아질 때마다 사망 위험 6%↑, 7시간을 넘으면 1시간 길어질 때마다 13%↑였습니다.',
      apply: '수면 점수는 7시간을 최적 구간으로 계산하고, 수면이 부족하거나 길면 7시간대를 목표로 코칭합니다.',
      dois: ['10.1161/jaha.117.005947']
    },
    {
      tag: '수분',
      title: 'Water Consumption Increases Weight Loss During a Hypocaloric Diet Intervention in Middle-aged and Older Adults',
      cite: 'Dennis et al. (2010) · Obesity',
      finding: '12주 무작위 대조시험(55~75세 과체중·비만 성인 48명). 저칼로리 식단에 매 식사 전 물 500mL를 더한 군은 식단 단독군보다 12주간 체중 감량이 약 2kg 더 많았고(감소폭 44%↑), 테스트 식사에서 섭취 열량도 낮았어요.',
      apply: '하루 1,500mL 수분 목표와 식사 전 물 500mL 한 잔 코칭에 반영합니다.',
      dois: ['10.1038/oby.2009.235']
    }
  ];

  /* ---------------- Utilities ---------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function toNum(v, fallback) { var n = typeof v === 'number' ? v : parseFloat(v); return isFinite(n) ? n : (fallback || 0); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function round1(n) { return Math.round(n * 10) / 10; }
  function round2(n) { return Math.round(n * 100) / 100; }
  function fmtInt(n) { return Math.round(n).toLocaleString('ko-KR'); }
  function fmt1(n) { return (Math.round(n * 10) / 10).toFixed(1); }
  function fmt2(n) { return (Math.round(n * 100) / 100).toFixed(2); }
  function signed(v, digits) { var d = digits == null ? 0 : digits; var s = v > 0 ? '+' : v < 0 ? '−' : ''; return s + Math.abs(v).toFixed(d); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtDate(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayKey() { return fmtDate(new Date()); }
  function parseKey(k) { var p = k.split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function lastNDays(n) { var out = []; var base = new Date(); for (var i = n - 1; i >= 0; i--) out.push(fmtDate(addDays(base, -i))); return out; }
  function weekdayKo(k) { return ['일', '월', '화', '수', '목', '금', '토'][parseKey(k).getDay()]; }
  function dateKo(k) { var d = parseKey(k); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + weekdayKo(k) + '요일'; }
  function shortDate(k) { return k.slice(5, 7) + '.' + k.slice(8, 10); }
  function fmtSleep(min) {
    min = Math.max(0, Math.round(min));
    var h = Math.floor(min / 60), m = min % 60;
    if (h <= 0) return m + '분';
    return m ? h + '시간 ' + m + '분' : h + '시간';
  }
  function fmtSleepShort(min) {
    var h = Math.floor(min / 60), m = Math.round(min % 60);
    return h + 'h' + (m ? pad2(m) : '');
  }
  function sleepDuration(start, end) {
    if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) return 0;
    var s = start.split(':'), e = end.split(':');
    var mins = (Number(e[0]) * 60 + Number(e[1])) - (Number(s[0]) * 60 + Number(s[1]));
    if (mins <= 0) mins += 1440;
    return mins;
  }
  var idSeq = 0;
  function uid() { idSeq += 1; return 'r' + Date.now().toString(36) + idSeq.toString(36); }
  function exById(id) { for (var i = 0; i < EXERCISES.length; i++) if (EXERCISES[i].id === id) return EXERCISES[i]; return EXERCISES[0]; }
  function calcExerciseKcal(typeId, min, weight) {
    var ex = exById(typeId);
    return Math.round(ex.met * 3.5 * weight / 200 * min);
  }

  /* ---------------- State ---------------- */
  var state = null;
  var editType = null;
  var clearArmed = false;
  var clearTimer = null;
  var toastTimer = null;

  function defaultProfile() {
    return { gender: 'female', age: 30, height: 165, weight: 60, activity: 'light', goal: 'maintain', split: 'balanced', stepGoal: 10000, waterGoal: 1500 };
  }
  function emptyDay() {
    return { steps: 0, water: 0, sleepMin: 0, sleepStart: '23:00', sleepEnd: '06:30', weight: null, memo: '', meals: [], exercises: [] };
  }
  function normalizeMeal(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var slot = SLOT_LABELS[raw.slot] ? raw.slot : 'snack';
    var name = typeof raw.name === 'string' ? raw.name.slice(0, 60) : '';
    if (!name) return null;
    return {
      id: typeof raw.id === 'string' ? raw.id : uid(),
      slot: slot,
      name: name,
      kcal: clamp(Math.round(toNum(raw.kcal, 0)), 0, 5000),
      c: clamp(round1(toNum(raw.c, 0)), 0, 1000),
      p: clamp(round1(toNum(raw.p, 0)), 0, 1000),
      f: clamp(round1(toNum(raw.f, 0)), 0, 1000)
    };
  }
  function normalizeExercise(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var type = exById(raw.type).id;
    var min = clamp(Math.round(toNum(raw.min, 0)), 1, 600);
    if (!raw.min || !isFinite(toNum(raw.min, NaN))) return null;
    return {
      id: typeof raw.id === 'string' ? raw.id : uid(),
      type: type,
      min: min,
      kcal: clamp(Math.round(toNum(raw.kcal, 0)), 0, 20000)
    };
  }
  function normalizeDay(raw) {
    var d = emptyDay();
    if (!raw || typeof raw !== 'object') return d;
    d.steps = clamp(Math.round(toNum(raw.steps, 0)), 0, 100000);
    d.water = clamp(Math.round(toNum(raw.water, 0)), 0, 20000);
    d.sleepMin = clamp(Math.round(toNum(raw.sleepMin, 0)), 0, 1440);
    if (typeof raw.sleepStart === 'string' && /^\d{2}:\d{2}$/.test(raw.sleepStart)) d.sleepStart = raw.sleepStart;
    if (typeof raw.sleepEnd === 'string' && /^\d{2}:\d{2}$/.test(raw.sleepEnd)) d.sleepEnd = raw.sleepEnd;
    var w = raw.weight;
    d.weight = (w === null || w === undefined || w === '' || !isFinite(parseFloat(w))) ? null : clamp(round2(parseFloat(w)), 25, 300);
    d.memo = typeof raw.memo === 'string' ? raw.memo.slice(0, 200) : '';
    d.meals = Array.isArray(raw.meals) ? raw.meals.map(normalizeMeal).filter(Boolean) : [];
    d.exercises = Array.isArray(raw.exercises) ? raw.exercises.map(normalizeExercise).filter(Boolean) : [];
    return d;
  }
  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    var p = Object.assign(defaultProfile(), raw.profile || {});
    p.gender = p.gender === 'male' ? 'male' : 'female';
    p.age = clamp(Math.round(toNum(p.age, 30)), 10, 100);
    p.height = clamp(round1(toNum(p.height, 165)), 100, 230);
    p.weight = clamp(round1(toNum(p.weight, 60)), 25, 300);
    if (!ACTIVITY_LEVELS.some(function (a) { return a.id === p.activity; })) p.activity = 'light';
    if (!GOALS[p.goal]) p.goal = 'maintain';
    if (!SPLITS[p.split]) p.split = 'balanced';
    p.stepGoal = clamp(Math.round(toNum(p.stepGoal, 10000)), 1000, 30000);
    p.waterGoal = clamp(Math.round(toNum(p.waterGoal, 1500)), 500, 5000);
    var days = {};
    if (raw.days && typeof raw.days === 'object') {
      Object.keys(raw.days).forEach(function (k) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k)) days[k] = normalizeDay(raw.days[k]);
      });
    }
    var settings = Object.assign({ seeded: false }, raw.settings || {});
    settings.seeded = !!settings.seeded;
    return { version: 1, profile: p, days: days, settings: settings };
  }
  function emptyState() {
    return { version: 1, profile: defaultProfile(), days: {}, settings: { seeded: false } };
  }
  function seedMeal(slot, presetName) {
    var f = null;
    for (var i = 0; i < FOOD_PRESETS.length; i++) if (FOOD_PRESETS[i].name === presetName) f = FOOD_PRESETS[i];
    if (!f) return null;
    return { id: uid(), slot: slot, name: f.name, kcal: f.kcal, c: f.c, p: f.p, f: f.f };
  }
  function seedExercise(typeId, min, weight) {
    return { id: uid(), type: typeId, min: min, kcal: calcExerciseKcal(typeId, min, weight) };
  }
  function seedState() {
    var profile = { gender: 'female', age: 32, height: 165, weight: 59.6, activity: 'light', goal: 'maintain', split: 'balanced', stepGoal: 10000, waterGoal: 1500 };
    var w = profile.weight;
    var keys = lastNDays(7);
    var specs = [
      { steps: 6210, water: 1000, start: '23:40', end: '06:20', weight: 60.2, memo: '', exercises: [['walk', 30]], meals: [['breakfast', '아보카도 토스트 & 삶은 계란'], ['lunch', '김치찌개 1인분'], ['lunch', '흰쌀밥 1공기'], ['dinner', '삼겹살 구이 100g'], ['dinner', '흰쌀밥 1공기'], ['dinner', '김치 1접시'], ['snack', '바나나 1개'], ['snack', '우유 1컵 (200ml)']] },
      { steps: 7012, water: 1250, start: '23:30', end: '06:30', weight: 60.0, memo: '', exercises: [['walk', 40]], meals: [['breakfast', '삶은 계란 1개'], ['breakfast', '삶은 계란 1개'], ['breakfast', '흰쌀밥 1공기'], ['breakfast', '된장찌개 1인분'], ['lunch', '닭가슴살 샐러드'], ['dinner', '연어구이 100g'], ['dinner', '잡곡밥 1공기'], ['dinner', '볶음나물 1접시']] },
      { steps: 5480, water: 900, start: '00:30', end: '06:30', weight: 60.1, memo: '', exercises: [['walk', 20]], meals: [['breakfast', '카페라떼 1잔'], ['breakfast', '아보카도 토스트 & 삶은 계란'], ['lunch', '김밥 1줄'], ['lunch', '떡볶이 1인분'], ['dinner', '닭볶음탕 1인분']] },
      { steps: 8320, water: 1500, start: '23:00', end: '06:30', weight: 59.9, memo: '', exercises: [['cycling', 50]], meals: [['breakfast', '그릭요거트 1컵'], ['breakfast', '견과류 한 줌'], ['breakfast', '바나나 1개'], ['lunch', '닭가슴살 샐러드'], ['dinner', '연어구이 & 채소'], ['snack', '사과 1개'], ['snack', '아메리카노 1잔']] },
      { steps: 9105, water: 1750, start: '22:50', end: '06:40', weight: 59.8, memo: '', exercises: [['hiking', 60]], meals: [['breakfast', '아보카도 토스트 & 삶은 계란'], ['lunch', '연어 샐러드'], ['dinner', '닭가슴살 구이 100g'], ['dinner', '잡곡밥 1공기'], ['dinner', '된장찌개 1인분'], ['dinner', '볶음나물 1접시'], ['snack', '프로틴 쉐이크 1잔']] },
      { steps: 6630, water: 1250, start: '23:20', end: '06:30', weight: 59.7, memo: '', exercises: [['strength', 35]], meals: [['breakfast', '우유 1컵 (200ml)'], ['breakfast', '아보카도 토스트 & 삶은 계란'], ['lunch', '김치찌개 1인분'], ['lunch', '흰쌀밥 1공기'], ['dinner', '고등어구이 100g'], ['dinner', '흰쌀밥 1공기'], ['dinner', '김치 1접시'], ['dinner', '계란후라이 1개'], ['snack', '바나나 1개']] },
      { steps: 7524, water: 750, start: '23:00', end: '06:30', weight: 59.6, memo: '가볍게 등산 다녀와서 컨디션 좋음', exercises: [['hiking', 45]], meals: [['breakfast', '아보카도 토스트 & 삶은 계란'], ['lunch', '닭가슴살 샐러드'], ['dinner', '연어구이 & 채소']] }
    ];
    var days = {};
    keys.forEach(function (k, i) {
      var s = specs[i];
      days[k] = {
        steps: s.steps,
        water: s.water,
        sleepStart: s.start,
        sleepEnd: s.end,
        sleepMin: sleepDuration(s.start, s.end),
        weight: s.weight,
        memo: s.memo,
        exercises: s.exercises.map(function (e) { return seedExercise(e[0], e[1], w); }),
        meals: s.meals.map(function (m) { return seedMeal(m[0], m[1]); }).filter(Boolean)
      };
    });
    return { version: 1, profile: profile, days: days, settings: { seeded: true } };
  }
  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        var norm = normalizeState(parsed);
        if (norm) return norm;
      }
    } catch (e) { /* storage unavailable or corrupt */ }
    return seedState();
  }
  function saveState() {
    try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function getDay(key) { return state.days[key] || emptyDay(); }
  function ensureDay(key) {
    if (!state.days[key]) state.days[key] = emptyDay();
    return state.days[key];
  }
  function latestWeight() {
    var keys = Object.keys(state.days).sort().reverse();
    var tk = todayKey();
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] <= tk && state.days[keys[i]].weight != null) return state.days[keys[i]].weight;
    }
    return state.profile.weight;
  }

  /* ---------------- Calculations ---------------- */
  function calcBMR(p) {
    var base = 10 * p.weight + 6.25 * p.height - 5 * p.age;
    return base + (p.gender === 'male' ? 5 : -161);
  }
  function activityFactor(id) {
    for (var i = 0; i < ACTIVITY_LEVELS.length; i++) if (ACTIVITY_LEVELS[i].id === id) return ACTIVITY_LEVELS[i].factor;
    return 1.375;
  }
  function calcTDEE(p) { return calcBMR(p) * activityFactor(p.activity); }
  function calcTargets(p) {
    var bmr = calcBMR(p);
    var tdee = bmr * activityFactor(p.activity);
    var goal = GOALS[p.goal] || GOALS.maintain;
    var raw = tdee * goal.factor;
    var floor = p.gender === 'male' ? 1500 : 1200;
    var target = Math.max(floor, Math.round(raw / 10) * 10);
    var split = SPLITS[p.split] || SPLITS.balanced;
    return {
      bmr: bmr,
      tdee: tdee,
      target: target,
      rawTarget: raw,
      floored: raw < floor,
      factor: activityFactor(p.activity),
      goal: goal,
      split: split,
      carbsG: target * split.c / 100 / 4,
      proteinG: target * split.p / 100 / 4,
      fatG: target * split.f / 100 / 9
    };
  }
  function mealTotals(day) {
    var t = { kcal: 0, c: 0, p: 0, f: 0 };
    (day.meals || []).forEach(function (m) {
      t.kcal += toNum(m.kcal, 0);
      t.c += toNum(m.c, 0);
      t.p += toNum(m.p, 0);
      t.f += toNum(m.f, 0);
    });
    return t;
  }
  function exerciseTotals(day) {
    var t = { min: 0, kcal: 0 };
    (day.exercises || []).forEach(function (e) { t.min += toNum(e.min, 0); t.kcal += toNum(e.kcal, 0); });
    return { min: Math.round(t.min), kcal: Math.round(t.kcal) };
  }
  function calcEnergyBalance(day, p) {
    var bmr = calcBMR(p);
    var neat = (day.steps || 0) * p.weight * 0.0005;
    var eat = exerciseTotals(day).kcal;
    var intake = mealTotals(day).kcal;
    var tef = intake * 0.10;
    var burn = bmr + neat + eat + tef;
    return { bmr: bmr, neat: neat, eat: eat, tef: tef, burn: burn, intake: intake, balance: intake - burn };
  }
  function macroPercents(t) {
    var ck = t.c * 4, pk = t.p * 4, fk = t.f * 9;
    var sum = ck + pk + fk;
    if (sum <= 0) return { c: 0, p: 0, f: 0 };
    return { c: ck / sum * 100, p: pk / sum * 100, f: fk / sum * 100 };
  }
  function emaSeries(values, period) {
    var k = 2 / ((period || 7) + 1);
    var prev = null;
    return values.map(function (v) {
      if (v == null || !isFinite(v)) return null;
      prev = prev == null ? v : prev + k * (v - prev);
      return prev;
    });
  }
  function weightSeries7() {
    var keys = lastNDays(7);
    var raw = keys.map(function (k) { return state.days[k] && state.days[k].weight != null ? state.days[k].weight : null; });
    var ema = emaSeries(raw, 7);
    var first = null, last = null, wCount = 0, lastIdx = -1;
    ema.forEach(function (v, i) {
      if (v != null) {
        if (first == null) first = v;
        last = v;
        lastIdx = i;
      }
    });
    raw.forEach(function (v) { if (v != null) wCount += 1; });
    return { keys: keys, raw: raw, ema: ema, first: first, last: last, delta: (first != null && last != null) ? last - first : null, count: wCount, lastIdx: lastIdx };
  }

  /* ---------------- Coach & feedback text ---------------- */
  function buildCoach(day, targets) {
    var p = state.profile;
    var steps = day.steps || 0;
    var parts = [];
    if (steps >= 7000) {
      parts.push('오늘 ' + fmtInt(steps) + '보 — 7,000보 현실 목표를 넘었어요.');
    } else {
      parts.push('오늘 ' + fmtInt(steps) + '보 — 7,000보까지 ' + fmtInt(7000 - steps) + '보, 10분만 더 걸어 보세요.');
    }
    var waterLeft = p.waterGoal - (day.water || 0);
    if (waterLeft > 0) {
      parts.push('물은 ' + fmtInt(waterLeft) + 'ml 남았어요' + (waterLeft >= 500 ? ' — 식사 전 500ml 한 잔이 포만감에 도움이 돼요' : '') + '.');
    } else {
      parts.push('수분 목표 ' + fmtInt(p.waterGoal) + 'ml를 채웠어요.');
    }
    if (day.sleepMin > 0) {
      if (day.sleepMin >= 420 && day.sleepMin <= 480) parts.push('수면 ' + fmtSleep(day.sleepMin) + '으로 7시간 최적 구간에 잘 들어요.');
      else if (day.sleepMin < 420) parts.push('수면 ' + fmtSleep(day.sleepMin) + ' — 7시간보다 ' + Math.round(420 - day.sleepMin) + '분 짧아요. 오늘은 30분 일찍 눕는 게 좋겠어요.');
      else parts.push('수면 ' + fmtSleep(day.sleepMin) + ' — 7시간 안팎이 가장 좋은 구간이에요.');
    } else {
      parts.push('수면 기록이 아직 없어요.');
    }
    var meals = mealTotals(day);
    if (meals.kcal > 0) {
      var remain = targets.target - meals.kcal;
      if (remain < -30) {
        parts.push('목표 칼로리를 ' + fmtInt(-remain) + 'kcal 초과했어요. 저녁 이후 간식은 가볍게 줄여 보세요.');
      } else if (remain <= 150) {
        parts.push('목표 칼로리까지 ' + fmtInt(Math.max(0, remain)) + 'kcal — 거의 맞췄어요.');
      } else {
        var pGap = targets.proteinG - meals.p;
        if (pGap > 15) parts.push('남은 ' + fmtInt(remain) + 'kcal 안에서 단백질 ' + fmtInt(pGap) + 'g을 닭가슴살·두부·계란으로 채워 보세요.');
        else parts.push('남은 ' + fmtInt(remain) + 'kcal 안에서 균형 있게 마무리하면 좋아요.');
      }
      if (meals.f > targets.fatG * 1.1) parts.push('지방은 목표의 ' + Math.round(meals.f / targets.fatG * 100) + '%라 조금 높아요.');
    } else {
      parts.push('식단을 기록하면 오늘 남은 칼로리와 부족한 영양소를 알려 드려요.');
    }
    return parts.join(' ');
  }

  function buildDietFeedback(meals, targets) {
    if (meals.kcal <= 0) return '아직 기록된 식단이 없어요. 자주 먹는 한국 음식 프리셋으로 첫 끼를 추가해 보세요.';
    var remain = targets.target - meals.kcal;
    var msgs = [];
    if (remain < -30) msgs.push('목표보다 ' + fmtInt(-remain) + 'kcal 초과했어요. 다음 끼니는 채소·단백질 위주로 가볍게 맞춰 보세요.');
    else if (remain <= 120) msgs.push('목표 칼로리까지 ' + fmtInt(Math.max(0, remain)) + 'kcal — 오늘 섭취가 목표에 거의 맞았어요.');
    else msgs.push('목표까지 ' + fmtInt(remain) + 'kcal 남았어요.');
    var pGap = targets.proteinG - meals.p;
    if (pGap > 10) msgs.push('단백질이 목표보다 ' + fmtInt(pGap) + 'g 부족해요 — 닭가슴살·두부·계란·그릭요거트로 채워 보세요.');
    else if (meals.p > targets.proteinG * 1.25) msgs.push('단백질은 목표의 ' + Math.round(meals.p / targets.proteinG * 100) + '%로 넉넉해요.');
    if (meals.f > targets.fatG * 1.1) msgs.push('지방은 목표의 ' + Math.round(meals.f / targets.fatG * 100) + '%로 조금 높아요 — 튀김·가공육 대신 구이·생선을 골라 보세요.');
    else if (meals.c > targets.carbsG * 1.1) msgs.push('탄수화물이 목표의 ' + Math.round(meals.c / targets.carbsG * 100) + '%예요 — 흰쌀밥 일부를 잡곡밥·채소로 바꿔 보세요.');
    if (msgs.length < 2) msgs.push('탄수화물·단백질·지방 비율이 목표에 잘 맞고 있어요.');
    return msgs.join(' ');
  }

  /* ---------------- Insights ---------------- */
  function buildInsights() {
    var keys = lastNDays(7);
    var p = state.profile;
    var targets = calcTargets(p);
    var target = targets.target;
    var daysArr = keys.map(function (k) { return { key: k, day: getDay(k) }; });

    var weekSteps = 0, stepDays = 0, weekExMin = 0;
    var sleepSum = 0, sleepN = 0, waterSum = 0, waterN = 0;
    var intakeSum = 0, devSum = 0, mealN = 0, cSum = 0, pSum = 0, fSum = 0;

    daysArr.forEach(function (x) {
      var d = x.day;
      weekSteps += toNum(d.steps, 0);
      if (d.steps >= 7000) stepDays += 1;
      weekExMin += exerciseTotals(d).min;
      if (d.sleepMin > 0) { sleepSum += d.sleepMin; sleepN += 1; }
      if (d.water > 0) { waterSum += d.water; waterN += 1; }
      var mt = mealTotals(d);
      if (mt.kcal > 0) {
        mealN += 1;
        intakeSum += mt.kcal;
        devSum += Math.abs(mt.kcal - target);
        cSum += mt.c; pSum += mt.p; fSum += mt.f;
      }
    });

    var avgSteps = weekSteps / 7;
    var avgSleep = sleepN ? sleepSum / sleepN : 0;
    var avgWater = waterN ? waterSum / waterN : 0;
    var avgIntake = mealN ? intakeSum / mealN : 0;
    var avgDev = mealN ? devSum / mealN : 0;
    var avgC = mealN ? cSum / mealN : 0;
    var avgP = mealN ? pSum / mealN : 0;
    var avgF = mealN ? fSum / mealN : 0;

    var stepsPts = clamp(avgSteps / 7000 * 30, 0, 30);
    var sleepPts = 0;
    if (sleepN > 0) {
      if (avgSleep < 420) sleepPts = clamp(20 - (420 - avgSleep) / 15, 0, 20);
      else if (avgSleep <= 480) sleepPts = 20;
      else sleepPts = clamp(20 - (avgSleep - 480) / 15, 0, 20);
    }
    var exercisePts = clamp(weekExMin / 150 * 15, 0, 15);
    var waterPts = clamp(avgWater / 1500 * 10, 0, 10);
    var balancePts = 0;
    if (mealN > 0) {
      var ratio = avgDev / target;
      balancePts = ratio <= 0.10 ? 15 : ratio <= 0.20 ? 10 : ratio <= 0.30 ? 6 : 3;
    }

    var ws = weightSeries7();
    var emaDelta = ws.delta;
    var wCount = ws.count;
    var weightPts = 5;
    if (wCount >= 2 && emaDelta != null) {
      if (p.goal === 'lose') weightPts = emaDelta < -0.05 ? 10 : emaDelta <= 0.2 ? 6 : 3;
      else if (p.goal === 'gain') weightPts = emaDelta > 0.05 ? 10 : emaDelta >= -0.2 ? 6 : 3;
      else weightPts = Math.abs(emaDelta) <= 0.5 ? 10 : 5;
    }

    var total = stepsPts + sleepPts + exercisePts + waterPts + balancePts + weightPts;
    var score = Math.round(clamp(total, 0, 100));
    var label = score >= 85 ? '매우 좋음' : score >= 70 ? '좋음' : score >= 55 ? '보통' : '돌봄 필요';

    var parts = [
      { name: '걸음', pts: stepsPts, max: 30, note: '하루 평균 ' + fmtInt(avgSteps) + '보 · 7,000보 ' + stepDays + '/7일' },
      { name: '수면', pts: sleepPts, max: 20, note: sleepN ? '평균 ' + fmtSleep(avgSleep) + ' (7시간 최적)' : '수면 기록 없음' },
      { name: '운동', pts: exercisePts, max: 15, note: '주간 ' + weekExMin + '분 / 권장 150분' },
      { name: '수분', pts: waterPts, max: 10, note: '평균 ' + fmtInt(avgWater) + 'ml / 목표 1,500ml' },
      { name: '칼로리 균형', pts: balancePts, max: 15, note: mealN ? '평균 섭취 ' + fmtInt(avgIntake) + 'kcal / 목표 ' + fmtInt(target) : '식단 기록 없음' },
      { name: '체중 추세', pts: weightPts, max: 10, note: (wCount >= 2 && emaDelta != null) ? '7일 EMA ' + signed(emaDelta, 2) + ' kg' : '체중 기록 2일 미만' }
    ];

    var good = [];
    if (stepsPts >= 24) good.push('걸음이 하루 평균 ' + fmtInt(avgSteps) + '보로 7,000보 현실 목표를 넘었어요 (' + stepDays + '/7일 달성).');
    if (sleepPts >= 16) good.push('수면이 평균 ' + fmtSleep(avgSleep) + '으로 7시간 최적 구간에 가까워요.');
    if (exercisePts >= 12) good.push('이번 주 운동 ' + weekExMin + '분으로 주 150분 권장을 채웠어요.');
    if (waterPts >= 8) good.push('수분을 하루 평균 ' + fmtInt(avgWater) + 'ml 마셨어요.');
    if (balancePts >= 15) good.push('평균 섭취 ' + fmtInt(avgIntake) + 'kcal가 목표 ' + fmtInt(target) + 'kcal의 ±10% 안에 들어와요.');
    if (weightPts >= 8 && wCount >= 2 && emaDelta != null) {
      if (p.goal === 'lose') good.push('체중 EMA 추세가 ' + signed(emaDelta, 2) + 'kg로 감량 방향이에요.');
      else if (p.goal === 'gain') good.push('체중 EMA 추세가 ' + signed(emaDelta, 2) + 'kg로 증량 방향이에요.');
      else good.push('체중 EMA 추세가 ' + signed(emaDelta, 2) + 'kg로 안정적이에요.');
    }
    if (!good.length) good.push('기록을 시작했어요. 7일이 쌓이면 이번 주 리포트가 더 정확해져요.');
    good = good.slice(0, 3);

    var issues = [];
    var stepTarget = p.age >= 60 ? 6000 : 8000;
    if (stepsPts < 27) {
      if (avgSteps < 7000) {
        issues.push({ lost: 30 - stepsPts, text: '걸음 평균 ' + fmtInt(avgSteps) + '보 — 7,000보까지 하루 ' + fmtInt(Math.max(0, 7000 - avgSteps)) + '보 남았어요. 7,000보면 사망 위험 47%↓ (Ding et al., 2025).' });
      } else {
        issues.push({ lost: 30 - stepsPts, text: '걸음 평균 ' + fmtInt(avgSteps) + '보 — ' + (p.age >= 60 ? '60세 이상 권장 구간 6,000~8,000보' : '60세 미만 권장 구간 8,000~10,000보') + '까지 하루 ' + fmtInt(Math.max(0, stepTarget - avgSteps)) + '보 남았어요 (Paluch et al., 2022).' });
      }
    }
    if (sleepPts < 18) {
      if (!sleepN) issues.push({ lost: 20, text: '수면 기록이 없어요. 취침·기상 시간을 넣으면 7시간 최적 구간과 비교해 수면 점수를 계산해 드려요.' });
      else if (avgSleep < 420) issues.push({ lost: 20 - sleepPts, text: '수면 평균 ' + fmtSleep(avgSleep) + ' — 7시간보다 ' + Math.round(420 - avgSleep) + '분 부족해요. 7시간 미만은 1시간 짧을 때마다 사망 위험 6%↑ (Yin et al., 2017).' });
      else issues.push({ lost: 20 - sleepPts, text: '수면 평균 ' + fmtSleep(avgSleep) + ' — 7시간을 넘으면 1시간 길 때마다 사망 위험 13%↑, 7시간대를 목표로 해 보세요 (Yin et al., 2017).' });
    }
    if (waterPts < 9) {
      if (!waterN) issues.push({ lost: 10, text: '수분 기록이 없어요. 하루 1,500mL를 목표로 물을 기록해 보세요.' });
      else issues.push({ lost: 10 - waterPts, text: '수분 평균 ' + fmtInt(avgWater) + 'mL로 목표 1,500mL에 ' + fmtInt(Math.max(0, 1500 - avgWater)) + 'mL 부족해요. 식사 전 물 500mL 한 잔이 12주에 약 2kg 추가 감량을 도왔어요 (Dennis et al., 2010).' });
    }
    if (mealN > 0 && avgP < targets.proteinG * 0.85) {
      issues.push({ lost: (targets.proteinG - avgP) / targets.proteinG * 8, text: '단백질이 하루 평균 ' + fmtInt(avgP) + 'g으로 목표 ' + fmtInt(targets.proteinG) + 'g보다 ' + fmtInt(targets.proteinG - avgP) + 'g 부족해요. 닭가슴살·두부·계란·그릭요거트로 채워 보세요.' });
    }
    if (mealN > 0 && avgF > targets.fatG * 1.1) {
      issues.push({ lost: 3, text: '지방이 하루 평균 ' + fmtInt(avgF) + 'g으로 목표 ' + fmtInt(targets.fatG) + 'g의 ' + Math.round(avgF / targets.fatG * 100) + '%예요. 튀김·가공육 대신 구이·생선을 골라 보세요.' });
    }
    if (balancePts < 15 && mealN > 0) {
      issues.push({ lost: 15 - balancePts, text: '평균 섭취 ' + fmtInt(avgIntake) + 'kcal가 목표 ' + fmtInt(target) + 'kcal에서 평균 ' + fmtInt(avgDev) + 'kcal 벗어나요. 한 끼 100kcal씩 조정해 보세요.' });
    }
    if (exercisePts < 12) {
      issues.push({ lost: 15 - exercisePts, text: '운동은 이번 주 ' + weekExMin + '분 — 주 150분까지 ' + Math.max(0, 150 - weekExMin) + '분 남았어요. 하루 ' + Math.max(1, Math.ceil(Math.max(0, 150 - weekExMin) / 7)) + '분 걷기부터 시작해 보세요.' });
    }
    if (wCount < 2) {
      issues.push({ lost: 5, text: '체중 기록이 ' + wCount + '일뿐이에요. 아침 공복에 같은 시간에 매일 재면 7일 EMA 추세가 보여요.' });
    } else if (weightPts < 8 && emaDelta != null) {
      if (p.goal === 'lose') issues.push({ lost: 10 - weightPts, text: '체중 EMA 추세가 ' + signed(emaDelta, 2) + 'kg — 감량 목표라면 주 0.3~0.5kg의 완만한 감소를 목표로 해 보세요.' });
      else if (p.goal === 'gain') issues.push({ lost: 10 - weightPts, text: '체중 EMA 추세가 ' + signed(emaDelta, 2) + 'kg — 증량 목표라면 단백질과 근력 운동을 조금 더 챙겨 보세요.' });
      else issues.push({ lost: 10 - weightPts, text: '체중 EMA 추세가 ' + signed(emaDelta, 2) + 'kg 변했어요. 유지 목표라면 일주일 변동 ±0.5kg 안에서 관리해 보세요.' });
    }

    var tips = [];
    if (stepsPts >= 27 && avgSteps < 10000) tips.push('걸음이 이미 7,000보를 넘었어요. 다음 단계로 ' + (p.age >= 60 ? '6,000~8,000보 유지' : '10,000보까지 하루 ' + fmtInt(Math.max(0, 10000 - avgSteps)) + '보') + ' 도전해 보세요.');
    if (sleepPts >= 18) tips.push('수면 시간이 안정적이에요 — 주말에도 같은 시간에 자고 일어나 리듬을 지켜 보세요.');
    if (waterPts >= 9) tips.push('물은 잘 챙기고 있어요 — 식사 전 500mL 한 잔을 더하면 포만감에 도움이 돼요 (Dennis et al., 2010).');
    if (mealN > 0 && avgP >= targets.proteinG * 0.85 && avgF <= targets.fatG * 1.1) tips.push('탄단지 비율이 목표에 가까워요 — 가공식품 대신 통곡물·생선·채소를 유지해 보세요.');
    if (exercisePts >= 12) tips.push('주 150분 운동을 채웠어요 — 근력 운동을 주 2회 섞어 주면 더 좋아요.');
    if (wCount >= 2 && weightPts >= 8) tips.push('체중 추세가 목표 방향과 잘 맞고 있어요. 일주일에 한 번 이 리포트로 EMA 추세를 확인해 보세요.');
    tips.push('식사 일지에 단백질 급원을 먼저 적는 습관을 들여 보세요.');
    tips.push('작은 습관을 같은 시간에 묶어 두면 꾸준히 이어지기 쉬워요 — 예: 기상 직후 물 한 컵, 식사 전 500mL.');
    tips.push('기록은 공식에 따라 결정적으로 계산돼요. 일주일마다 이 리포트를 다시 확인해 보세요.');

    issues.sort(function (a, b) { return b.lost - a.lost; });
    var improve = [];
    for (var i = 0; i < issues.length && improve.length < 3; i++) {
      if (improve.indexOf(issues[i].text) < 0) improve.push(issues[i].text);
    }
    for (var j = 0; j < tips.length && improve.length < 3; j++) {
      if (improve.indexOf(tips[j]) < 0) improve.push(tips[j]);
    }

    return {
      keys: keys,
      targets: targets,
      target: target,
      profile: p,
      avgSteps: avgSteps, weekSteps: weekSteps, stepDays: stepDays, stepsPts: stepsPts,
      avgSleep: avgSleep, sleepN: sleepN, sleepPts: sleepPts,
      weekExMin: weekExMin, exercisePts: exercisePts,
      avgWater: avgWater, waterN: waterN, waterPts: waterPts,
      mealN: mealN, avgIntake: avgIntake, avgDev: avgDev, balancePts: balancePts,
      avgC: avgC, avgP: avgP, avgF: avgF,
      ws: ws, wCount: wCount, emaFirst: ws.first, emaLast: ws.last, emaDelta: emaDelta, weightPts: weightPts,
      score: score, label: label, parts: parts, good: good, improve: improve
    };
  }

  function rangeLabel(a, b) {
    return a.slice(0, 4) + '.' + a.slice(5, 7) + '.' + a.slice(8, 10) + ' – ' + b.slice(5, 7) + '.' + b.slice(8, 10);
  }

  function weeklyReportText(ins) {
    var lines = [];
    lines.push('[헬스케어 AI 주간 리포트] ' + rangeLabel(ins.keys[0], ins.keys[6]));
    lines.push('• 건강 점수: ' + ins.score + '/100 (' + ins.label + ')');
    lines.push('• 걸음: 하루 평균 ' + fmtInt(ins.avgSteps) + '보 · 7,000보 달성 ' + ins.stepDays + '/7일');
    lines.push('• 식단: ' + (ins.mealN ? '평균 섭취 ' + fmtInt(ins.avgIntake) + ' kcal (목표 ' + fmtInt(ins.target) + ' kcal)' : '식단 기록 없음'));
    lines.push('• 운동: 주간 ' + ins.weekExMin + '분 (권장 150분)');
    lines.push('• 수면: ' + (ins.sleepN ? '평균 ' + fmtSleep(ins.avgSleep) : '수면 기록 없음'));
    lines.push('• 수분: ' + (ins.waterN ? '평균 ' + fmtInt(ins.avgWater) + ' ml (목표 1,500 ml)' : '수분 기록 없음'));
    lines.push('• 체중: ' + (ins.emaDelta != null ? fmt1(ins.emaFirst) + ' → ' + fmt1(ins.emaLast) + ' kg (7일 EMA ' + signed(ins.emaDelta, 2) + ' kg)' : '체중 기록 2일 미만'));
    lines.push('');
    lines.push('잘한 점');
    ins.good.forEach(function (t) { lines.push('  · ' + t); });
    lines.push('');
    lines.push('개선 포인트');
    ins.improve.forEach(function (t, i) { lines.push('  ' + (i + 1) + '. ' + t); });
    lines.push('');
    lines.push('※ 의료 진단이 아닌 일상 건강 관리 참고용입니다. 근거 논문은 앱 내 「학술 근거 6편」에서 DOI로 확인할 수 있어요.');
    return lines.join('\n');
  }

  /* ---------------- Toast & status ---------------- */
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }
  function setStatus(sel, msg) {
    var el = $(sel);
    if (el) el.textContent = msg;
  }

  /* ---------------- Tabs ---------------- */
  function switchTab(name) {
    if (TABS.indexOf(name) < 0) name = 'today';
    $$('.tab-btn').forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.classList.toggle('active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
    });
    $$('.tab-panel').forEach(function (p) { p.hidden = p.id !== 'panel-' + name; });
    try { window.scrollTo(0, 0); } catch (e) { /* ignore */ }
    try {
      if (window.history && history.replaceState) {
        var url = name === 'today' ? location.pathname + location.search : '#' + name;
        history.replaceState(null, '', url);
      }
    } catch (e) { /* file:// or restricted context */ }
  }

  /* ---------------- Render: header & today ---------------- */
  function renderHeader() {
    var tk = todayKey();
    var chip = $('#header-date');
    if (chip) chip.textContent = dateKo(tk);
    var sub = $('#today-sub');
    if (sub) sub.textContent = dateKo(tk) + ' · 오늘의 기록을 한눈에 확인하고 바로 고쳐 보세요.';
    var note = $('#seed-note');
    if (note) note.hidden = !(state.settings && state.settings.seeded);
  }

  function setDonutSeg(seg, pct, offset) {
    if (!seg) return;
    if (pct <= 0) {
      seg.style.strokeDasharray = '0 100';
      seg.style.strokeDashoffset = '0';
      return;
    }
    var len = Math.max(0.01, pct - (pct > 4 ? 0.9 : 0));
    seg.style.strokeDasharray = len.toFixed(2) + ' ' + (100 - len).toFixed(2);
    seg.style.strokeDashoffset = (-offset).toFixed(2);
  }
  function miniDonutHTML(pcts) {
    var out = '<circle cx="60" cy="60" r="46" fill="none" stroke="#E6F0FB" stroke-width="14"/>';
    if (pcts.c + pcts.p + pcts.f > 0) {
      var segs = [['#2563EB', pcts.c, 0], ['#0EA5E9', pcts.p, pcts.c], ['#F59E0B', pcts.f, pcts.c + pcts.p]];
      segs.forEach(function (s) {
        if (s[1] <= 0) return;
        var len = Math.max(0.01, s[1] - (s[1] > 4 ? 0.9 : 0));
        out += '<circle cx="60" cy="60" r="46" fill="none" stroke="' + s[0] + '" stroke-width="14" pathLength="100" transform="rotate(-90 60 60)" stroke-dasharray="' + len.toFixed(2) + ' ' + (100 - len).toFixed(2) + '" stroke-dashoffset="' + (-s[2]).toFixed(2) + '"/>';
      });
    }
    return out;
  }

  function renderToday() {
    var tk = todayKey();
    var day = getDay(tk);
    var p = state.profile;
    var targets = calcTargets(p);
    var meals = mealTotals(day);
    var ex = exerciseTotals(day);
    var goal = p.stepGoal || 10000;
    var steps = day.steps || 0;

    // Ring gauge
    var C = 2 * Math.PI * 102;
    var pct = clamp(steps / goal, 0, 1);
    var ring = $('#steps-ring');
    if (ring) ring.style.strokeDasharray = (pct * C).toFixed(2) + ' ' + C.toFixed(2);
    $('#ring-steps').textContent = fmtInt(steps);
    $('#ring-goal').textContent = '/ ' + fmtInt(goal) + '보';
    $('#ring-pct').textContent = Math.round(steps / goal * 100) + '%';
    var tick = $('#ring-7000-tick');
    if (tick) tick.setAttribute('transform', 'rotate(' + (Math.min(7000, goal) / goal * 360).toFixed(1) + ' 130 130)');

    var badge = $('#ring-7000-badge');
    if (steps >= 7000) {
      badge.textContent = '7,000보 현실 목표 달성';
      badge.className = 'pill pill-good';
    } else {
      badge.textContent = '7,000보 현실 목표까지 ' + fmtInt(7000 - steps) + '보';
      badge.className = 'pill pill-sky';
    }
    var note;
    if (goal >= 7000) {
      if (steps < 7000) note = '7,000보 현실 목표까지 ' + fmtInt(7000 - steps) + '보 · ' + fmtInt(goal) + '보까지 ' + fmtInt(goal - steps) + '보 남았어요.';
      else if (steps < goal) note = '7,000보 현실 목표 달성! ' + fmtInt(goal) + '보까지 ' + fmtInt(goal - steps) + '보 남았어요.';
      else note = '오늘 ' + fmtInt(goal) + '보 목표를 채웠어요!';
    } else {
      note = steps >= goal ? '오늘 목표 ' + fmtInt(goal) + '보를 채웠어요!' : '목표까지 ' + fmtInt(goal - steps) + '보 남았어요.';
    }
    $('#ring-note').textContent = note;

    // Exercise & calories
    $('#stat-exercise').innerHTML = ex.min + '<span class="unit">분</span>';
    if (day.exercises.length === 1) {
      var only = day.exercises[0];
      $('#stat-exercise-sub').textContent = exById(only.type).name + ' ' + only.min + '분 · 오늘 ' + fmtInt(only.kcal) + ' kcal';
    } else if (day.exercises.length > 1) {
      $('#stat-exercise-sub').textContent = '운동 ' + day.exercises.length + '건 · 오늘 ' + fmtInt(ex.kcal) + ' kcal';
    } else {
      $('#stat-exercise-sub').textContent = '오늘 기록한 운동이 없어요';
    }
    $('#stat-calories').innerHTML = fmtInt(ex.kcal) + '<span class="unit">kcal</span>';
    $('#stat-calories-sub').textContent = '운동 · MET 공식 기준 (체중 ' + fmt1(p.weight) + ' kg)';

    // Water
    var water = day.water || 0;
    $('#stat-water').textContent = fmtInt(water);
    var wPct = clamp(water / p.waterGoal * 100, 0, 100);
    var wBar = $('#water-bar');
    if (wBar) wBar.style.width = wPct.toFixed(1) + '%';
    $('#stat-water-cups').textContent = (Math.round(water / 250 * 10) / 10) + '컵 / 목표 ' + Math.round(p.waterGoal / 250) + '컵';

    // Sleep
    if (day.sleepMin > 0) {
      $('#stat-sleep').textContent = fmtSleep(day.sleepMin);
      var st;
      if (day.sleepMin < 420) st = '7시간보다 ' + Math.round(420 - day.sleepMin) + '분 부족';
      else if (day.sleepMin <= 480) st = '7시간 최적 구간';
      else if (day.sleepMin <= 540) st = '충분한 수면';
      else st = '다소 긴 수면';
      $('#stat-sleep-sub').textContent = day.sleepStart + ' – ' + day.sleepEnd + ' · ' + st;
    } else {
      $('#stat-sleep').textContent = '—';
      $('#stat-sleep-sub').textContent = '수정을 눌러 취침·기상 시간을 기록하세요';
    }

    // Weight
    var ws = weightSeries7();
    var yKey = fmtDate(addDays(new Date(), -1));
    var yDay = state.days[yKey];
    var weightVal = day.weight != null ? day.weight : (ws.count > 0 ? latestWeight() : null);
    if (weightVal != null) {
      $('#stat-weight').innerHTML = fmt1(weightVal) + '<span class="unit">kg</span>';
      var wsub = [];
      if (day.weight != null && yDay && yDay.weight != null) wsub.push('어제 ' + fmt1(yDay.weight) + ' kg (' + signed(day.weight - yDay.weight, 1) + ' kg)');
      if (ws.delta != null) wsub.push('7일 EMA ' + signed(ws.delta, 2) + ' kg');
      $('#stat-weight-sub').textContent = wsub.length ? wsub.join(' · ') : '체중을 매일 기록하면 추세가 보여요';
    } else {
      $('#stat-weight').innerHTML = '—<span class="unit">kg</span>';
      $('#stat-weight-sub').textContent = '오늘 체중을 기록해 보세요';
    }

    // Energy balance
    var eb = calcEnergyBalance(day, p);
    var energyEl = $('#stat-energy');
    var energySub = $('#stat-energy-sub');
    if (meals.kcal > 0) {
      var sign = eb.balance > 0 ? '+' : eb.balance < 0 ? '−' : '';
      energyEl.innerHTML = sign + fmtInt(Math.abs(eb.balance)) + '<span class="unit">kcal</span>';
      energySub.textContent = '섭취 ' + fmtInt(eb.intake) + ' · 소비 ' + fmtInt(eb.burn) + ' (ENHANCE)';
    } else {
      energyEl.innerHTML = '—<span class="unit">kcal</span>';
      energySub.textContent = '식단을 기록하면 오늘의 에너지 균형이 계산돼요';
    }

    // Coach banner
    $('#coach-text').textContent = buildCoach(day, targets);

    // Mini diet card
    var pcts = macroPercents(meals);
    $('#mini-diet-kcal').textContent = fmtInt(meals.kcal);
    $('#mini-diet-goal').textContent = fmtInt(targets.target);
    var remain = targets.target - meals.kcal;
    $('#mini-diet-remaining').textContent = remain >= 0 ? fmtInt(remain) + ' kcal 남음' : fmtInt(-remain) + ' kcal 초과';
    var md = $('#mini-donut');
    if (md) md.innerHTML = miniDonutHTML(pcts);
    var miniMeals = $('#mini-meals');
    if (meals.kcal > 0) {
      var bySlot = {};
      day.meals.forEach(function (m) {
        if (!bySlot[m.slot]) bySlot[m.slot] = { kcal: 0, names: [] };
        bySlot[m.slot].kcal += toNum(m.kcal, 0);
        bySlot[m.slot].names.push(m.name);
      });
      miniMeals.innerHTML = SLOT_ORDER.filter(function (s) { return bySlot[s]; }).map(function (s) {
        var first = bySlot[s].names[0] + (bySlot[s].names.length > 1 ? ' 외 ' + (bySlot[s].names.length - 1) : '');
        return '<li><span><span class="slot">' + SLOT_LABELS[s] + '</span>' + escapeHTML(first) + '</span><strong>' + fmtInt(bySlot[s].kcal) + ' kcal</strong></li>';
      }).join('');
    } else {
      miniMeals.innerHTML = '<li>아직 기록된 식단이 없어요.</li>';
    }

    // Mini steps chart
    renderStepsChart();
  }

  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function renderStepsChart() {
    var keys = lastNDays(7);
    var vals = keys.map(function (k) { return state.days[k] ? state.days[k].steps : 0; });
    var box = $('#mini-steps-chart');
    if (!box) return;
    var total = vals.reduce(function (a, b) { return a + b; }, 0);
    var avg = total / 7;
    var stepDays = vals.filter(function (v) { return v >= 7000; }).length;
    $('#mini-steps-avg').textContent = fmtInt(avg);
    $('#mini-steps-sub').textContent = '7,000보 달성 ' + stepDays + ' / 7일 · 점선이 7,000보 현실 목표';
    if (total === 0) {
      box.innerHTML = '<div class="chart-empty">최근 7일 걸음 기록이 없어요.</div>';
      return;
    }
    var W = 560, H = 196, L = 30, R = 10, T = 20, B = 32;
    var plotW = W - L - R, plotH = H - T - B;
    var maxV = Math.max(10000, Math.max.apply(null, vals) * 1.1);
    var y = function (v) { return T + plotH * (1 - v / maxV); };
    var slot = plotW / 7, bw = Math.min(32, slot * 0.5);
    var parts = [];
    [0.5, 1].forEach(function (f) {
      var gv = maxV * f;
      parts.push('<line class="chart-grid" x1="' + L + '" y1="' + y(gv).toFixed(1) + '" x2="' + (W - R) + '" y2="' + y(gv).toFixed(1) + '"/>');
      parts.push('<text class="chart-axis-label" x="' + (L - 6) + '" y="' + (y(gv) + 4).toFixed(1) + '" text-anchor="end">' + fmtInt(gv / 1000) + 'k</text>');
    });
    var gy = y(7000);
    parts.push('<line class="chart-goal-line" x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '"/>');
    vals.forEach(function (v, i) {
      var cx = L + slot * (i + 0.5);
      var h = Math.max(0, plotH * v / maxV);
      var cls = 'chart-bar' + (i === 6 ? ' today' : '') + (v < 7000 ? ' miss' : '');
      if (v > 0) parts.push('<rect class="' + cls + '" x="' + (cx - bw / 2).toFixed(1) + '" y="' + (H - B - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="5"><title>' + keys[i] + ' ' + fmtInt(v) + '보</title></rect>');
      if (v > 0) parts.push('<text class="chart-bar-label" x="' + cx.toFixed(1) + '" y="' + (H - B - h - 5).toFixed(1) + '" text-anchor="middle">' + (v >= 1000 ? (v / 1000).toFixed(1) + 'k' : String(v)) + '</text>');
      parts.push('<text class="chart-axis-label" x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + (i === 6 ? '오늘' : weekdayKo(keys[i])) + '</text>');
    });
    box.innerHTML = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 7일 걸음 수 막대 차트와 7,000보 목표선">' + parts.join('') + '</svg>';
  }

  /* ---------------- Render: diet ---------------- */
  function renderDiet() {
    var p = state.profile;
    var targets = calcTargets(p);
    var day = getDay(todayKey());
    var meals = mealTotals(day);

    $('#tdee-target').textContent = fmtInt(targets.target);
    $('#tdee-bmr').textContent = fmtInt(targets.bmr) + ' kcal';
    $('#tdee-tdee').textContent = fmtInt(targets.tdee) + ' kcal';
    $('#tdee-factor').textContent = '×' + targets.factor;
    $('#tdee-goal-chip').textContent = '목표 · ' + targets.goal.label;
    var adjust = targets.target - targets.tdee;
    $('#tdee-adjust').textContent = Math.abs(adjust) < 1 ? '조정 ±0 kcal' : '조정 ' + signed(adjust) + ' kcal';

    $('#macro-c-target').textContent = fmtInt(targets.carbsG) + 'g';
    $('#macro-p-target').textContent = fmtInt(targets.proteinG) + 'g';
    $('#macro-f-target').textContent = fmtInt(targets.fatG) + 'g';
    $('#macro-c-pct').textContent = targets.split.c + '% · ' + fmtInt(targets.target * targets.split.c / 100) + ' kcal';
    $('#macro-p-pct').textContent = targets.split.p + '% · ' + fmtInt(targets.target * targets.split.p / 100) + ' kcal';
    $('#macro-f-pct').textContent = targets.split.f + '% · ' + fmtInt(targets.target * targets.split.f / 100) + ' kcal';

    // ENHANCE energy balance (today)
    var eb = calcEnergyBalance(day, p);
    $('#enhance-eq').textContent = 'BMR ' + fmtInt(eb.bmr) + ' + NEAT ' + fmtInt(eb.neat) + ' + EAT ' + fmtInt(eb.eat) + ' + TEF ' + fmtInt(eb.tef) + ' = ' + fmtInt(eb.burn) + ' kcal';
    var enhanceNote = $('#enhance-note');
    if (meals.kcal > 0) {
      var dir = eb.balance < 0 ? '소비가 더 많아 감량 방향' : eb.balance > 0 ? '섭취가 더 많아 증량 방향' : '균형';
      enhanceNote.textContent = '섭취 ' + fmtInt(eb.intake) + ' kcal → 오늘 ' + signed(eb.balance) + ' kcal (' + dir + ').';
    } else {
      enhanceNote.textContent = '오늘 식단을 기록하면 섭취와 비교해 에너지 균형을 보여 드려요. 지금 추정 소비는 ' + fmtInt(eb.burn) + ' kcal예요.';
    }

    // Meals summary + list
    $('#meal-summary-total').textContent = fmtInt(meals.kcal) + ' kcal';
    var bySlot = {};
    day.meals.forEach(function (m) {
      if (!bySlot[m.slot]) bySlot[m.slot] = 0;
      bySlot[m.slot] += toNum(m.kcal, 0);
    });
    var sumHtml = SLOT_ORDER.filter(function (s) { return bySlot[s]; }).map(function (s) {
      return '<span class="sum-chip">' + SLOT_LABELS[s] + ' <strong>' + fmtInt(bySlot[s]) + ' kcal</strong></span>';
    }).join('');
    $('#meal-summary').innerHTML = sumHtml || '<span class="sum-chip">오늘 기록된 식단이 없어요</span>';

    var sorted = day.meals.slice().sort(function (a, b) { return SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot); });
    var listEl = $('#meal-list');
    if (!sorted.length) {
      listEl.innerHTML = '<li class="empty-line">오늘 기록된 식단이 없어요. 왼쪽에서 음식을 골라 추가해 보세요.</li>';
    } else {
      listEl.innerHTML = sorted.map(function (m) {
        return '<li class="meal-item">' +
          '<span class="slot-badge">' + SLOT_LABELS[m.slot] + '</span>' +
          '<div class="meal-info"><p class="meal-name">' + escapeHTML(m.name) + '</p>' +
          '<p class="meal-macros">탄 ' + fmt1(m.c) + 'g · 단 ' + fmt1(m.p) + 'g · 지 ' + fmt1(m.f) + 'g</p></div>' +
          '<span class="meal-kcal">' + fmtInt(m.kcal) + ' kcal</span>' +
          '<button class="icon-btn meal-del" type="button" data-id="' + m.id + '" aria-label="' + escapeHTML(m.name) + ' 삭제">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>' +
          '</li>';
      }).join('');
    }

    // Main donut chart
    var pcts = macroPercents(meals);
    setDonutSeg($('#donut-seg-c'), pcts.c, 0);
    setDonutSeg($('#donut-seg-p'), pcts.p, pcts.c);
    setDonutSeg($('#donut-seg-f'), pcts.f, pcts.c + pcts.p);
    $('#donut-kcal').textContent = fmtInt(meals.kcal);
    $('#donut-goal').textContent = fmtInt(targets.target);
    var remain = targets.target - meals.kcal;
    $('#donut-remain').textContent = remain >= 0 ? fmtInt(remain) + ' kcal 남음' : fmtInt(-remain) + ' kcal 초과';
    var eatenBar = $('#diet-eaten-bar');
    if (eatenBar) {
      eatenBar.style.width = clamp(meals.kcal / targets.target * 100, 0, 100).toFixed(1) + '%';
      eatenBar.classList.toggle('over', meals.kcal > targets.target);
    }

    // Macro legend
    var macroDefs = [
      { key: 'c', val: meals.c, target: targets.carbsG, pct: pcts.c },
      { key: 'p', val: meals.p, target: targets.proteinG, pct: pcts.p },
      { key: 'f', val: meals.f, target: targets.fatG, pct: pcts.f }
    ];
    macroDefs.forEach(function (m) {
      $('#ml-' + m.key + '-val').textContent = fmtInt(m.val) + 'g · ' + Math.round(m.pct) + '%';
      var bar = $('#ml-' + m.key + '-bar');
      if (bar) {
        bar.style.width = clamp(m.val / m.target * 100, 0, 100).toFixed(1) + '%';
        bar.classList.toggle('over', m.val > m.target);
      }
      $('#ml-' + m.key + '-sub').textContent = '목표 ' + fmtInt(m.target) + 'g의 ' + Math.round(m.val / m.target * 100) + '%';
    });

    $('#diet-feedback').textContent = buildDietFeedback(meals, targets);
  }

  /* ---------------- Render: bio ---------------- */
  function renderSleepChart() {
    var keys = lastNDays(7);
    var vals = keys.map(function (k) { return state.days[k] ? state.days[k].sleepMin : 0; });
    var box = $('#sleep-chart');
    if (!box) return;
    var sleepVals = vals.filter(function (v) { return v > 0; });
    var avg = sleepVals.length ? sleepVals.reduce(function (a, b) { return a + b; }, 0) / sleepVals.length : 0;
    $('#sleep-avg').textContent = sleepVals.length ? fmtSleep(avg) : '—';
    if (!sleepVals.length) {
      box.innerHTML = '<div class="chart-empty">최근 7일 수면 기록이 없어요.</div>';
      return;
    }
    var W = 640, H = 230, L = 40, R = 14, T = 20, B = 36;
    var plotW = W - L - R, plotH = H - T - B;
    var yMax = Math.max(540, Math.max.apply(null, vals) + 30);
    var y = function (v) { return T + plotH * (1 - v / yMax); };
    var slot = plotW / 7, bw = Math.min(38, slot * 0.5);
    var parts = [];
    [180, 360, 540].forEach(function (gv) {
      if (gv > yMax) return;
      parts.push('<line class="chart-grid" x1="' + L + '" y1="' + y(gv).toFixed(1) + '" x2="' + (W - R) + '" y2="' + y(gv).toFixed(1) + '"/>');
      parts.push('<text class="chart-axis-label" x="' + (L - 7) + '" y="' + (y(gv) + 4).toFixed(1) + '" text-anchor="end">' + (gv / 60) + 'h</text>');
    });
    parts.push('<line class="chart-goal-line" x1="' + L + '" y1="' + y(420).toFixed(1) + '" x2="' + (W - R) + '" y2="' + y(420).toFixed(1) + '"/>');
    vals.forEach(function (v, i) {
      var cx = L + slot * (i + 0.5);
      if (v > 0) {
        var h = Math.max(2, plotH * v / yMax);
        var cls = 'chart-bar' + (i === 6 ? ' today' : '') + (v < 420 ? ' miss' : '');
        parts.push('<rect class="' + cls + '" x="' + (cx - bw / 2).toFixed(1) + '" y="' + (H - B - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="5"><title>' + keys[i] + ' ' + fmtSleep(v) + '</title></rect>');
        parts.push('<text class="chart-bar-label" x="' + cx.toFixed(1) + '" y="' + (H - B - h - 5).toFixed(1) + '" text-anchor="middle">' + fmtSleepShort(v) + '</text>');
      }
      parts.push('<text class="chart-axis-label" x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + (i === 6 ? '오늘' : weekdayKo(keys[i])) + '</text>');
    });
    box.innerHTML = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 7일 수면 시간 막대 차트와 7시간 기준선">' + parts.join('') + '</svg>';
  }

  function renderWeightChart(ws) {
    var box = $('#weight-chart');
    if (!box) return;
    ws = ws || weightSeries7();
    if (ws.count === 0) {
      box.innerHTML = '<div class="chart-empty">최근 7일 체중 기록이 없어요. 위에서 오늘 체중을 기록해 보세요.</div>';
      return;
    }
    var raw = ws.raw, ema = ws.ema, keys = ws.keys;
    var vals = raw.filter(function (v) { return v != null; }).concat(ema.filter(function (v) { return v != null; }));
    var mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    var pad = Math.max(0.3, (mx - mn) * 0.3);
    var lo = mn - pad, hi = mx + pad;
    var W = 640, H = 250, L = 48, R = 16, T = 18, B = 38;
    var plotW = W - L - R, plotH = H - T - B;
    var x = function (i) { return L + plotW * i / 6; };
    var y = function (v) { return T + plotH * (1 - (v - lo) / (hi - lo)); };
    var parts = [];
    for (var g = 0; g <= 2; g++) {
      var gv = lo + (hi - lo) * (g / 2);
      var gy = y(gv);
      parts.push('<line class="chart-grid" x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W - R) + '" y2="' + gy.toFixed(1) + '"/>');
      parts.push('<text class="chart-axis-label" x="' + (L - 8) + '" y="' + (gy + 4).toFixed(1) + '" text-anchor="end">' + gv.toFixed(1) + '</text>');
    }
    keys.forEach(function (k, i) {
      parts.push('<text class="chart-axis-label" x="' + x(i).toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle">' + (i === 6 ? '오늘' : weekdayKo(k)) + '</text>');
    });
    var rawPts = [];
    raw.forEach(function (v, i) { if (v != null) rawPts.push(x(i).toFixed(1) + ',' + y(v).toFixed(1)); });
    if (rawPts.length > 1) parts.push('<polyline class="chart-raw-line" points="' + rawPts.join(' ') + '"/>');
    raw.forEach(function (v, i) {
      if (v == null) return;
      parts.push('<circle class="chart-raw-dot" cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="4.5"><title>' + shortDate(keys[i]) + ' 체중 ' + fmt1(v) + ' kg</title></circle>');
    });
    var emaPts = [];
    ema.forEach(function (v, i) { if (v != null) emaPts.push(x(i).toFixed(1) + ',' + y(v).toFixed(1)); });
    if (emaPts.length > 1) parts.push('<polyline class="chart-ema-line" points="' + emaPts.join(' ') + '"/>');
    ema.forEach(function (v, i) {
      if (v == null) return;
      parts.push('<circle class="chart-ema-dot" cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3.5"><title>' + shortDate(keys[i]) + ' EMA ' + fmt2(v) + ' kg</title></circle>');
    });
    if (ws.lastIdx >= 0 && ema[ws.lastIdx] != null) {
      var lx = x(ws.lastIdx), ly = y(ema[ws.lastIdx]);
      var anchor = ws.lastIdx > 4 ? 'end' : 'start';
      var tx = ws.lastIdx > 4 ? lx - 10 : lx + 10;
      parts.push('<text class="chart-goal-label" x="' + tx.toFixed(1) + '" y="' + (ly - 10).toFixed(1) + '" text-anchor="' + anchor + '">EMA ' + fmt1(ema[ws.lastIdx]) + ' kg</text>');
    }
    box.innerHTML = '<svg class="chart-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 7일 체중 변화와 7일 EMA 추세선">' + parts.join('') + '</svg>';
  }

  function renderBio() {
    var p = state.profile;
    var day = getDay(todayKey());
    var ex = exerciseTotals(day);
    var ws = weightSeries7();

    $('#ex-weight-note').textContent = fmt1(p.weight) + ' kg';
    $('#exercise-total').textContent = ex.min + '분 · ' + fmtInt(ex.kcal) + ' kcal';
    var exList = $('#exercise-list');
    if (!day.exercises.length) {
      exList.innerHTML = '<li class="empty-line">오늘 기록한 운동이 없어요. 위에서 운동을 골라 추가해 보세요.</li>';
    } else {
      exList.innerHTML = day.exercises.map(function (e) {
        var info = exById(e.type);
        return '<li class="record-item">' +
          '<span class="rec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l2-5 4 10 2-5h6"/></svg></span>' +
          '<div class="rec-info"><p class="rec-name">' + info.name + '</p><p class="rec-sub">' + e.min + '분 · MET ' + info.met + '</p></div>' +
          '<span class="rec-kcal">' + fmtInt(e.kcal) + ' kcal</span>' +
          '<button class="icon-btn ex-del" type="button" data-id="' + e.id + '" aria-label="' + info.name + ' 기록 삭제">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg></button>' +
          '</li>';
      }).join('');
    }

    // Sleep tip
    var tip;
    if (!day.sleepMin) {
      tip = '오늘 수면을 기록하면 7시간 최적 구간과 비교해 드려요. 수면은 7시간일 때 위험이 가장 낮아요 (Yin et al., 2017).';
    } else if (day.sleepMin < 420) {
      tip = '오늘 ' + fmtSleep(day.sleepMin) + ' — 7시간보다 ' + Math.round(420 - day.sleepMin) + '분 짧아요. 7시간 미만은 1시간 짧을 때마다 사망 위험 6%↑ (Yin et al., 2017).';
    } else if (day.sleepMin <= 480) {
      tip = '오늘 ' + fmtSleep(day.sleepMin) + ' — 하루 7시간, 사망·심혈관 위험이 가장 낮은 구간이에요 (Yin et al., 2017).';
    } else if (day.sleepMin <= 540) {
      tip = '충분한 수면이에요. 가장 낮은 위험 구간은 약 7시간이에요 (Yin et al., 2017).';
    } else {
      tip = '9시간 넘게 자면 7시간 초과 1시간마다 사망 위험 13%↑. 일정한 7시간대 수면을 목표로 해 보세요 (Yin et al., 2017).';
    }
    $('#sleep-tip').textContent = tip;
    renderSleepChart();

    // Weight chart + EMA note
    renderWeightChart(ws);
    var note;
    if (ws.delta != null && ws.count >= 2) {
      note = '7일 EMA 추세: ' + fmt2(ws.first) + ' → ' + fmt2(ws.last) + ' kg (' + signed(ws.delta, 2) + ' kg). ';
      if (p.goal === 'lose') note += ws.delta < -0.05 ? '감량 방향으로 잘 가고 있어요.' : '감량 목표라면 식단·활동 기록을 조금 더 조정해 보세요.';
      else if (p.goal === 'gain') note += ws.delta > 0.05 ? '증량 방향으로 잘 가고 있어요.' : '증량 목표라면 단백질과 근력 운동을 조금 더 챙겨 보세요.';
      else note += Math.abs(ws.delta) <= 0.5 ? '안정적으로 유지되고 있어요.' : '변동이 조금 있어요 — 수분·염분 변화도 함께 살펴보세요.';
    } else if (ws.count === 1) {
      note = '체중이 하루 기록됐어요. 내일 한 번 더 기록하면 7일 EMA 추세선이 나타나요.';
    } else {
      note = '최근 7일 체중 기록이 없어요. 위에서 오늘 체중을 기록해 보세요.';
    }
    $('#ema-note').textContent = note;
  }

  /* ---------------- Render: insights ---------------- */
  function renderInsights() {
    var ins = buildInsights();
    var C = 2 * Math.PI * 78;
    var ring = $('#score-ring');
    if (ring) ring.style.strokeDasharray = (ins.score / 100 * C).toFixed(2) + ' ' + C.toFixed(2);
    $('#score-value').textContent = ins.score;
    $('#score-label').textContent = ins.label;
    $('#score-desc').textContent = rangeLabel(ins.keys[0], ins.keys[6]) + ' 최근 7일 평균 기록 기준입니다.';
    $('#report-range').textContent = rangeLabel(ins.keys[0], ins.keys[6]);

    $('#score-breakdown').innerHTML = ins.parts.map(function (pt) {
      var pts = Math.round(pt.pts);
      var pct = clamp(pt.pts / pt.max * 100, 0, 100);
      return '<li class="sb-row"><div class="sb-head"><span>' + pt.name + '</span><span class="sb-pts">' + pts + ' / ' + pt.max + '</span></div>' +
        '<div class="sb-bar"><span style="width:' + pct.toFixed(1) + '%"></span></div>' +
        '<p class="ml-sub">' + pt.note + '</p></li>';
    }).join('');

    // Week stat tiles
    var tiles = [];
    tiles.push({
      label: '평균 걸음',
      value: fmtInt(ins.avgSteps) + '보',
      sub: '7,000보 달성 ' + ins.stepDays + '/7일'
    });
    tiles.push({
      label: '평균 수면',
      value: ins.sleepN ? fmtSleep(ins.avgSleep) : '—',
      sub: ins.sleepN ? (ins.avgSleep < 420 ? '7시간보다 ' + Math.round(420 - ins.avgSleep) + '분 부족' : ins.avgSleep <= 480 ? '7시간 최적 구간' : '7시간보다 ' + Math.round(ins.avgSleep - 420) + '분 많음') : '수면 기록 없음'
    });
    tiles.push({
      label: '주간 운동',
      value: ins.weekExMin + '분',
      sub: ins.weekExMin >= 150 ? '권장 150분 달성' : '권장 150분까지 ' + Math.max(0, 150 - ins.weekExMin) + '분'
    });
    tiles.push({
      label: '평균 수분',
      value: fmtInt(ins.avgWater) + 'ml',
      sub: '목표 1,500ml의 ' + Math.round(ins.avgWater / 1500 * 100) + '%'
    });
    tiles.push({
      label: '평균 섭취',
      value: ins.mealN ? fmtInt(ins.avgIntake) + 'kcal' : '—',
      sub: ins.mealN ? '목표 ' + fmtInt(ins.target) + 'kcal 대비 ' + signed(ins.avgIntake - ins.target) + 'kcal' : '식단 기록 없음'
    });
    tiles.push({
      label: '체중 EMA 추세',
      value: ins.emaDelta != null && ins.wCount >= 2 ? signed(ins.emaDelta, 2) + 'kg' : '—',
      sub: ins.emaFirst != null && ins.wCount >= 2 ? fmt1(ins.emaFirst) + ' → ' + fmt1(ins.emaLast) + ' kg' : '체중 기록 2일 미만'
    });
    $('#week-stats').innerHTML = tiles.map(function (t) {
      return '<div class="ws-tile"><p class="ws-label">' + t.label + '</p><p class="ws-value">' + t.value + '</p><p class="ws-sub">' + t.sub + '</p></div>';
    }).join('');

    $('#good-list').innerHTML = ins.good.map(function (t) { return '<li>' + escapeHTML(t) + '</li>'; }).join('');
    $('#improve-list').innerHTML = ins.improve.map(function (t) { return '<li>' + escapeHTML(t) + '</li>'; }).join('');

    var ta = $('#report-text');
    if (ta && document.activeElement !== ta) ta.value = weeklyReportText(ins);
  }

  function renderEvidence() {
    var el = $('#evidence-list');
    if (!el) return;
    el.innerHTML = EVIDENCE.map(function (ev) {
      var doiLinks = ev.dois.map(function (d) {
        return '<a class="ev-doi" href="https://doi.org/' + d + '" target="_blank" rel="noopener noreferrer">DOI: ' + d + '</a>';
      }).join('<br>');
      return '<li class="ev-item">' +
        '<div class="ev-top"><span class="ev-num" aria-hidden="true"></span><span class="ev-tag">' + ev.tag + '</span></div>' +
        '<p class="ev-title">' + escapeHTML(ev.title) + '</p>' +
        '<p class="ev-meta">' + escapeHTML(ev.cite) + '</p>' +
        '<p class="ev-finding">' + escapeHTML(ev.finding) + '</p>' +
        '<p class="ev-apply">이 앱에 반영: ' + escapeHTML(ev.apply) + '</p>' +
        doiLinks +
        '</li>';
    }).join('');
  }

  function renderAll() {
    renderHeader();
    renderToday();
    renderDiet();
    renderBio();
    renderInsights();
  }

  /* ---------------- Form sync & previews ---------------- */
  function updateSleepPreview() {
    var s = $('#sleep-start'), e = $('#sleep-end'), pv = $('#sleep-preview');
    if (!s || !e || !pv) return;
    if (!s.value || !e.value) { pv.textContent = '시간을 입력해 주세요'; return; }
    var m = sleepDuration(s.value, e.value);
    pv.textContent = m >= 1440 ? '취침·기상 시간을 다르게 입력해 주세요' : '수면 ' + fmtSleep(m);
  }
  function updateExercisePreview() {
    var ty = $('#ex-type'), mn = $('#ex-min'), pv = $('#ex-kcal-preview');
    if (!ty || !mn || !pv) return;
    var mins = parseInt(mn.value, 10);
    if (!isFinite(mins) || mins < 1) { pv.textContent = '운동 시간을 입력해 주세요.'; return; }
    var kcal = calcExerciseKcal(ty.value, mins, state.profile.weight);
    pv.textContent = '예상 소모: ' + fmtInt(kcal) + ' kcal (' + exNameOf(ty.value) + ' ' + mins + '분 · 체중 ' + fmt1(state.profile.weight) + ' kg)';
  }
  function exNameOf(id) { return exById(id).name; }

  function syncForms() {
    var p = state.profile;
    $('#pf-gender').value = p.gender;
    $('#pf-age').value = p.age;
    $('#pf-height').value = p.height;
    $('#pf-weight').value = p.weight;
    $('#pf-activity').value = p.activity;
    $('#pf-goal').value = p.goal;
    $('#pf-split').value = p.split;
    var t = getDay(todayKey());
    $('#sleep-start').value = t.sleepStart || '23:00';
    $('#sleep-end').value = t.sleepEnd || '06:30';
    var wd = $('#weight-date');
    wd.value = todayKey();
    wd.max = todayKey();
    wd.min = fmtDate(addDays(new Date(), -13));
    $('#weight-value').value = t.weight != null ? t.weight : '';
    var memo = $('#memo-input');
    if (memo && document.activeElement !== memo) memo.value = t.memo || '';
    updateSleepPreview();
    updateExercisePreview();
  }

  /* ---------------- Quick-edit modal ---------------- */
  function openEdit(type) {
    var t = getDay(todayKey());
    var body = $('#edit-body');
    var title = $('#edit-title');
    editType = type;
    if (type === 'steps') {
      title.textContent = '오늘 걸음 수';
      body.innerHTML = '<label class="field"><span>걸음 수 (보)</span><input id="edit-steps" type="number" min="0" max="100000" step="100" inputmode="numeric" value="' + Math.round(t.steps || 0) + '"></label>' +
        '<div class="edit-quick"><button type="button" data-step="1000">+1,000</button><button type="button" data-step="2000">+2,000</button><button type="button" data-step="5000">+5,000</button><button type="button" data-step="-1000">−1,000</button></div>' +
        '<p class="edit-preview">7,000보는 현실 목표, 10,000보는 더 활동적인 사람을 위한 목표예요 (Ding et al., 2025).</p>';
      focusFirst('#edit-steps');
    } else if (type === 'water') {
      title.textContent = '오늘 수분 섭취';
      body.innerHTML = '<label class="field"><span>마신 물 (ml)</span><input id="edit-water" type="number" min="0" max="20000" step="50" inputmode="numeric" value="' + Math.round(t.water || 0) + '"></label>' +
        '<div class="edit-quick"><button type="button" data-step="250">+250ml</button><button type="button" data-step="500">+500ml</button><button type="button" data-step="-250">−250ml</button></div>' +
        '<p class="edit-preview" id="edit-water-preview"></p>';
      focusFirst('#edit-water');
    } else if (type === 'sleep') {
      title.textContent = '오늘 수면 시간';
      body.innerHTML = '<div class="form-grid"><label class="field"><span>취침 시간</span><input id="edit-sleep-start" type="time" value="' + (t.sleepStart || '23:00') + '"></label>' +
        '<label class="field"><span>기상 시간</span><input id="edit-sleep-end" type="time" value="' + (t.sleepEnd || '06:30') + '"></label></div>' +
        '<p class="edit-preview" id="edit-sleep-preview"></p>';
      focusFirst('#edit-sleep-start');
    } else if (type === 'weight') {
      title.textContent = '오늘 체중';
      var yKey = fmtDate(addDays(new Date(), -1));
      var yDay = state.days[yKey];
      var wval = t.weight != null ? t.weight : state.profile.weight;
      body.innerHTML = '<label class="field"><span>체중 (kg)</span><input id="edit-weight" type="number" min="25" max="300" step="0.1" inputmode="decimal" value="' + wval + '"></label>' +
        '<p class="edit-preview">어제 ' + (yDay && yDay.weight != null ? fmt1(yDay.weight) + ' kg' : '체중 기록 없음') + ' · 최근 7일 EMA 추세를 자동으로 다시 그려요.</p>';
      focusFirst('#edit-weight');
    } else if (type === 'exercise') {
      title.textContent = '오늘 운동 기록 추가';
      var opts = EXERCISES.map(function (x) { return '<option value="' + x.id + '">' + x.name + ' · MET ' + x.met + '</option>'; }).join('');
      body.innerHTML = '<label class="field"><span>운동 종류</span><select id="edit-ex-type">' + opts + '</select></label>' +
        '<label class="field"><span>운동 시간 (분)</span><input id="edit-ex-min" type="number" min="1" max="600" step="5" inputmode="numeric" value="30"></label>' +
        '<p class="edit-preview" id="edit-ex-preview"></p>';
      focusFirst('#edit-ex-min');
    }
    updateEditPreview();
    $('#edit-modal').hidden = false;
  }
  function focusFirst(sel) {
    setTimeout(function () { var f = $(sel); if (f) { try { f.focus(); f.select(); } catch (e) { f.focus(); } } }, 30);
  }
  function closeEdit() {
    $('#edit-modal').hidden = true;
    editType = null;
  }
  function updateEditPreview() {
    if (!editType) return;
    if (editType === 'sleep') {
      var s = $('#edit-sleep-start'), e = $('#edit-sleep-end'), pv = $('#edit-sleep-preview');
      if (!s || !e || !pv) return;
      if (!s.value || !e.value) { pv.textContent = '취침·기상 시간을 입력해 주세요.'; return; }
      var m = sleepDuration(s.value, e.value);
      pv.textContent = m >= 1440 ? '취침·기상 시간을 다르게 입력해 주세요.' : '수면 시간 ' + fmtSleep(m) + (m < 420 ? ' · 7시간보다 ' + (420 - m) + '분 짧아요' : m <= 480 ? ' · 7시간 최적 구간' : '');
    } else if (editType === 'exercise') {
      var ty = $('#edit-ex-type'), mn = $('#edit-ex-min'), p2 = $('#edit-ex-preview');
      if (!ty || !mn || !p2) return;
      var mins = parseInt(mn.value, 10);
      if (!isFinite(mins) || mins < 1) { p2.textContent = '운동 시간을 입력해 주세요.'; return; }
      p2.textContent = exNameOf(ty.value) + ' ' + mins + '분 → 약 ' + fmtInt(calcExerciseKcal(ty.value, mins, state.profile.weight)) + ' kcal 소모';
    } else if (editType === 'water') {
      var w = $('#edit-water'), p3 = $('#edit-water-preview');
      if (!w || !p3) return;
      var ml = Math.max(0, parseInt(w.value, 10) || 0);
      p3.textContent = '오늘 ' + fmtInt(ml) + ' ml · 약 ' + (Math.round(ml / 250 * 10) / 10) + '컵 (목표 ' + fmtInt(state.profile.waterGoal) + ' ml)';
    }
  }
  function submitEdit(e) {
    e.preventDefault();
    var t = ensureDay(todayKey());
    if (editType === 'steps') {
      var v = parseInt($('#edit-steps').value, 10);
      if (!isFinite(v) || v < 0 || v > 100000) { toast('걸음 수를 0~100,000 사이로 입력해 주세요'); return; }
      t.steps = v;
      saveState(); renderAll(); closeEdit(); toast('오늘 걸음 수를 ' + fmtInt(v) + '보로 저장했어요');
    } else if (editType === 'water') {
      var ml = parseInt($('#edit-water').value, 10);
      if (!isFinite(ml) || ml < 0 || ml > 20000) { toast('수분 섭취를 0~20,000ml 사이로 입력해 주세요'); return; }
      t.water = ml;
      saveState(); renderAll(); closeEdit(); toast('오늘 수분 섭취를 ' + fmtInt(ml) + 'ml로 저장했어요');
    } else if (editType === 'sleep') {
      var s = $('#edit-sleep-start').value, en = $('#edit-sleep-end').value;
      if (!/^\d{2}:\d{2}$/.test(s) || !/^\d{2}:\d{2}$/.test(en)) { toast('취침·기상 시간을 입력해 주세요'); return; }
      var mins = sleepDuration(s, en);
      if (mins >= 1440) { toast('취침·기상 시간을 다르게 입력해 주세요'); return; }
      t.sleepStart = s; t.sleepEnd = en; t.sleepMin = mins;
      saveState(); syncForms(); renderAll(); closeEdit(); toast('수면 ' + fmtSleep(mins) + '을 저장했어요');
    } else if (editType === 'weight') {
      var w = parseFloat($('#edit-weight').value);
      if (!isFinite(w) || w < 25 || w > 300) { toast('체중을 25~300kg 사이로 입력해 주세요'); return; }
      t.weight = round1(w);
      state.profile.weight = latestWeight();
      saveState(); syncForms(); renderAll(); closeEdit(); toast('오늘 체중을 ' + fmt1(w) + ' kg으로 저장했어요');
    } else if (editType === 'exercise') {
      var type = $('#edit-ex-type').value;
      var exMin = parseInt($('#edit-ex-min').value, 10);
      if (!isFinite(exMin) || exMin < 1 || exMin > 600) { toast('운동 시간을 1~600분 사이로 입력해 주세요'); return; }
      var kcal = calcExerciseKcal(type, exMin, state.profile.weight);
      t.exercises.push({ id: uid(), type: type, min: exMin, kcal: kcal });
      saveState(); renderAll(); closeEdit(); toast(exNameOf(type) + ' ' + exMin + '분 · ' + fmtInt(kcal) + ' kcal를 기록했어요');
    }
  }

  /* ---------------- Actions ---------------- */
  function addWater(delta) {
    var day = ensureDay(todayKey());
    var cur = day.water || 0;
    var next = Math.max(0, Math.round(cur + delta));
    if (next === cur) { toast('이미 0ml예요'); return; }
    day.water = next;
    saveState(); renderAll();
    toast(delta > 0 ? '물 ' + delta + 'ml를 더했어요 · 오늘 ' + fmtInt(next) + 'ml' : '물 ' + (-delta) + 'ml를 뺐어요 · 오늘 ' + fmtInt(next) + 'ml');
  }

  function copyText(text, onDone) {
    var done = false;
    function finish(ok) { if (done) return; done = true; onDone(ok); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        finish(!!ok);
      } catch (e) { finish(false); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { finish(true); }, fallback);
    } else {
      fallback();
    }
    setTimeout(function () { finish(false); }, 1200);
  }

  function exportJSON() {
    var payload = {
      app: 'healthcare-ai',
      version: 1,
      exportedAt: new Date().toISOString(),
      state: { version: 1, profile: state.profile, days: state.days, settings: state.settings }
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'healthcare-ai-backup-' + todayKey() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    setStatus('#backup-status', 'JSON 백업 파일을 내려받았어요 (' + Object.keys(state.days).length + '일 · 식단 ' + countMeals() + '건 · 운동 ' + countExercises() + '건).');
    toast('JSON 백업 파일을 만들었어요');
  }
  function countMeals() { var n = 0; Object.keys(state.days).forEach(function (k) { n += state.days[k].meals.length; }); return n; }
  function countExercises() { var n = 0; Object.keys(state.days).forEach(function (k) { n += state.days[k].exercises.length; }); return n; }

  function handleImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var parsed = JSON.parse(String(reader.result || ''));
        var st = parsed && parsed.app === 'healthcare-ai' ? parsed.state : parsed;
        if (!st || typeof st !== 'object' || Array.isArray(st) || !st.days || typeof st.days !== 'object' || Array.isArray(st.days)) throw new Error('bad-format');
        var norm = normalizeState(st);
        if (!norm) throw new Error('bad-format');
        state = norm;
        saveState();
        syncForms();
        renderAll();
        setStatus('#backup-status', '복원 완료 — ' + Object.keys(state.days).length + '일 · 식단 ' + countMeals() + '건 · 운동 ' + countExercises() + '건을 불러왔어요.');
        toast('백업을 복원했어요');
      } catch (err) {
        setStatus('#backup-status', '복원 실패: 이 앱의 JSON 백업 파일이 아니에요.');
        toast('복원하지 못했어요 — JSON 백업 파일을 확인해 주세요');
      }
    };
    reader.onerror = function () {
      setStatus('#backup-status', '파일을 읽지 못했어요.');
    };
    reader.readAsText(file);
  }

  /* ---------------- Init & events ---------------- */
  function populateSelects() {
    var exSel = $('#ex-type');
    exSel.innerHTML = EXERCISES.map(function (x) {
      return '<option value="' + x.id + '">' + x.name + ' · MET ' + x.met + '</option>';
    }).join('');
    exSel.value = 'walk';

    var preset = $('#meal-preset');
    preset.innerHTML = '<option value="">직접 입력</option>' + FOOD_PRESETS.map(function (f, i) {
      return '<option value="' + i + '">' + f.name + ' · ' + f.kcal + ' kcal</option>';
    }).join('');
  }

  function bindEvents() {
    // Tabs
    $$('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.getAttribute('data-tab')); });
    });
    $('.tabbar-inner').addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var tabs = $$('.tab-btn');
      var idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      var next = tabs[(idx + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      e.preventDefault();
      next.focus();
      switchTab(next.getAttribute('data-tab'));
    });

    // Global click delegation: edit buttons & goto links
    document.addEventListener('click', function (e) {
      var editBtn = e.target.closest ? e.target.closest('[data-edit]') : null;
      if (editBtn) { openEdit(editBtn.getAttribute('data-edit')); return; }
      var gotoEl = e.target.closest ? e.target.closest('[data-goto]') : null;
      if (gotoEl) { e.preventDefault(); switchTab(gotoEl.getAttribute('data-goto')); window.scrollTo(0, 0); return; }
    });

    // Today water buttons
    $('#water-add').addEventListener('click', function () { addWater(250); });
    $('#water-sub').addEventListener('click', function () { addWater(-250); });
    $('#coach-action').addEventListener('click', function () { addWater(250); });

    // Profile form
    $('#profile-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var age = parseInt($('#pf-age').value, 10);
      var height = parseFloat($('#pf-height').value);
      var weight = parseFloat($('#pf-weight').value);
      if (!isFinite(age) || age < 10 || age > 100) { toast('나이를 10~100 사이로 입력해 주세요'); $('#pf-age').focus(); return; }
      if (!isFinite(height) || height < 100 || height > 230) { toast('키를 100~230cm 사이로 입력해 주세요'); $('#pf-height').focus(); return; }
      if (!isFinite(weight) || weight < 25 || weight > 300) { toast('체중을 25~300kg 사이로 입력해 주세요'); $('#pf-weight').focus(); return; }
      state.profile.gender = $('#pf-gender').value === 'male' ? 'male' : 'female';
      state.profile.age = Math.round(age);
      state.profile.height = round1(height);
      state.profile.weight = round1(weight);
      state.profile.activity = $('#pf-activity').value;
      state.profile.goal = $('#pf-goal').value;
      state.profile.split = $('#pf-split').value;
      saveState();
      renderAll();
      var tg = calcTargets(state.profile);
      toast('계산을 적용했어요 · 하루 ' + fmtInt(tg.target) + ' kcal (탄 ' + fmtInt(tg.carbsG) + 'g · 단 ' + fmtInt(tg.proteinG) + 'g · 지 ' + fmtInt(tg.fatG) + 'g)');
    });

    // Meal preset → fill fields
    $('#meal-preset').addEventListener('change', function () {
      var v = this.value;
      if (v === '') {
        $('#meal-name').value = ''; $('#meal-kcal').value = ''; $('#meal-c').value = ''; $('#meal-p').value = ''; $('#meal-f').value = '';
        return;
      }
      var f = FOOD_PRESETS[Number(v)];
      if (!f) return;
      $('#meal-name').value = f.name;
      $('#meal-kcal').value = f.kcal;
      $('#meal-c').value = f.c;
      $('#meal-p').value = f.p;
      $('#meal-f').value = f.f;
    });

    // Meal form submit
    $('#meal-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#meal-name').value.trim();
      var kcal = parseFloat($('#meal-kcal').value);
      var c = parseFloat($('#meal-c').value), p = parseFloat($('#meal-p').value), f = parseFloat($('#meal-f').value);
      if (!name) { toast('음식 이름을 입력해 주세요'); $('#meal-name').focus(); return; }
      if (!isFinite(kcal) || kcal < 0 || kcal > 5000) { toast('칼로리를 0~5,000 사이로 입력해 주세요'); $('#meal-kcal').focus(); return; }
      c = isFinite(c) && c > 0 ? c : 0;
      p = isFinite(p) && p > 0 ? p : 0;
      f = isFinite(f) && f > 0 ? f : 0;
      var slot = SLOT_LABELS[$('#meal-slot').value] ? $('#meal-slot').value : 'snack';
      var day = ensureDay(todayKey());
      day.meals.push({ id: uid(), slot: slot, name: name.slice(0, 60), kcal: Math.round(kcal), c: round1(c), p: round1(p), f: round1(f) });
      saveState();
      $('#meal-name').value = ''; $('#meal-kcal').value = ''; $('#meal-c').value = ''; $('#meal-p').value = ''; $('#meal-f').value = '';
      $('#meal-preset').value = '';
      renderAll();
      toast(name + ' ' + fmtInt(kcal) + ' kcal를 추가했어요');
    });

    // Meal delete
    $('#meal-list').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.meal-del') : null;
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var day = ensureDay(todayKey());
      var idx = -1;
      for (var i = 0; i < day.meals.length; i++) if (day.meals[i].id === id) { idx = i; break; }
      if (idx < 0) return;
      var removed = day.meals.splice(idx, 1)[0];
      saveState(); renderAll(); toast(removed.name + ' 기록을 삭제했어요');
    });

    // Exercise form
    $('#ex-type').addEventListener('change', updateExercisePreview);
    $('#ex-min').addEventListener('input', updateExercisePreview);
    $('#exercise-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var type = $('#ex-type').value;
      var min = parseInt($('#ex-min').value, 10);
      if (!isFinite(min) || min < 1 || min > 600) { toast('운동 시간을 1~600분 사이로 입력해 주세요'); $('#ex-min').focus(); return; }
      var kcal = calcExerciseKcal(type, min, state.profile.weight);
      var day = ensureDay(todayKey());
      day.exercises.push({ id: uid(), type: type, min: min, kcal: kcal });
      saveState(); renderAll(); toast(exNameOf(type) + ' ' + min + '분 · ' + fmtInt(kcal) + ' kcal를 기록했어요');
    });
    $('#exercise-list').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.ex-del') : null;
      if (!btn) return;
      var id = btn.getAttribute('data-id');
      var day = ensureDay(todayKey());
      var idx = -1;
      for (var i = 0; i < day.exercises.length; i++) if (day.exercises[i].id === id) { idx = i; break; }
      if (idx < 0) return;
      var removed = day.exercises.splice(idx, 1)[0];
      saveState(); renderAll(); toast(exNameOf(removed.type) + ' ' + removed.min + '분 기록을 삭제했어요');
    });

    // Sleep form
    $('#sleep-start').addEventListener('input', updateSleepPreview);
    $('#sleep-end').addEventListener('input', updateSleepPreview);
    $('#sleep-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var s = $('#sleep-start').value, en = $('#sleep-end').value;
      if (!/^\d{2}:\d{2}$/.test(s) || !/^\d{2}:\d{2}$/.test(en)) { toast('취침·기상 시간을 입력해 주세요'); return; }
      var mins = sleepDuration(s, en);
      if (mins >= 1440) { toast('취침·기상 시간을 다르게 입력해 주세요'); return; }
      var day = ensureDay(todayKey());
      day.sleepStart = s; day.sleepEnd = en; day.sleepMin = mins;
      saveState(); renderAll(); toast('수면 ' + fmtSleep(mins) + '을 저장했어요');
    });

    // Weight form
    $('#weight-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var dateKey = $('#weight-date').value || todayKey();
      var v = parseFloat($('#weight-value').value);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) { toast('날짜를 선택해 주세요'); return; }
      if (!isFinite(v) || v < 25 || v > 300) { toast('체중을 25~300kg 사이로 입력해 주세요'); $('#weight-value').focus(); return; }
      var day = ensureDay(dateKey);
      day.weight = round1(v);
      state.profile.weight = latestWeight();
      saveState();
      syncForms();
      renderAll();
      toast(dateKey === todayKey() ? '오늘 체중을 ' + fmt1(v) + ' kg으로 저장했어요' : shortDate(dateKey) + ' 체중을 ' + fmt1(v) + ' kg으로 저장했어요');
    });

    // Memo
    $('#memo-save').addEventListener('click', function () {
      var day = ensureDay(todayKey());
      day.memo = $('#memo-input').value.slice(0, 200);
      saveState();
      setStatus('#memo-status', day.memo ? '오늘 컨디션 메모를 저장했어요.' : '메모를 비웠어요.');
      toast('컨디션 메모를 저장했어요');
    });

    // Modal
    $('#edit-close').addEventListener('click', closeEdit);
    $('#edit-cancel').addEventListener('click', closeEdit);
    $('#edit-modal').addEventListener('click', function (e) { if (e.target === this) closeEdit(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#edit-modal').hidden) closeEdit();
    });
    $('#edit-body').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-step]') : null;
      if (!b) return;
      var field = null;
      if (editType === 'steps') field = $('#edit-steps');
      else if (editType === 'water') field = $('#edit-water');
      if (!field) return;
      var cur = parseInt(field.value, 10);
      if (!isFinite(cur)) cur = 0;
      var max = editType === 'steps' ? 100000 : 20000;
      field.value = clamp(cur + parseInt(b.getAttribute('data-step'), 10), 0, max);
      updateEditPreview();
    });
    $('#edit-body').addEventListener('input', updateEditPreview);
    $('#edit-body').addEventListener('change', updateEditPreview);
    $('#edit-form').addEventListener('submit', submitEdit);

    // Insights: copy, print, backup, restore, reset, clear
    $('#copy-report').addEventListener('click', function () {
      var text = $('#report-text').value;
      copyText(text, function (ok) {
        setStatus('#copy-status', ok ? '주간 리포트를 클립보드에 복사했어요.' : '복사가 막혔어요 — 텍스트를 길게 눌러 직접 복사해 주세요.');
        toast(ok ? '주간 리포트를 복사했어요' : '복사가 막혔어요');
      });
    });
    $('#print-report').addEventListener('click', function () { window.print(); });
    $('#export-json').addEventListener('click', exportJSON);
    $('#import-file').addEventListener('change', function () {
      var file = this.files && this.files[0];
      handleImportFile(file);
      this.value = '';
    });
    $('#reset-demo').addEventListener('click', function () {
      state = seedState();
      saveState(); syncForms(); renderAll();
      setStatus('#backup-status', '샘플 데이터로 되돌렸어요.');
      toast('샘플 데이터로 되돌렸어요');
    });
    $('#clear-all').addEventListener('click', function () {
      var btn = this;
      if (!clearArmed) {
        clearArmed = true;
        btn.textContent = '한 번 더 누르면 모든 기록이 삭제돼요';
        clearTimeout(clearTimer);
        clearTimer = setTimeout(function () { clearArmed = false; btn.textContent = '모든 기록 삭제'; }, 3500);
        return;
      }
      clearTimeout(clearTimer);
      clearArmed = false;
      btn.textContent = '모든 기록 삭제';
      state = emptyState();
      saveState(); syncForms(); renderAll();
      setStatus('#backup-status', '모든 기록을 지웠어요. 오늘부터 새로 기록해 보세요.');
      toast('모든 기록을 지웠어요');
    });
  }

  function init() {
    state = loadState();
    populateSelects();
    renderEvidence();
    bindEvents();
    syncForms();
    renderAll();
    var initial = (location.hash || '').replace('#', '');
    if (TABS.indexOf(initial) >= 0) switchTab(initial);
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* offline or unsupported */ });
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
