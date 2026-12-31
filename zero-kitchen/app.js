/* 제로키친 — ZeroKitchen
   순수 JavaScript, 외부 의존성 0, 서버 0. 모든 데이터는 localStorage에만 저장됩니다. */
(function () {
  'use strict';

  // ─────────────────────────────────────────────
  // 상수 & 프리셋
  // ─────────────────────────────────────────────
  const STORAGE_KEY = 'zerokitchen_v1';
  const ALPHA = 0.3; // 단순 지수평활 평활상수
  const DAYS_WINDOW = 14;
  const REASONS = ['조리과다', '유통기한', '고객잔반', '손질로스'];
  const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']; // JS getDay 순서
  const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]; // 화면 표시: 월~일
  // 일요일~토요일 폐기 배수 (데모 데이터 생성용: 주말·월요일 준비과다가 높음)
  const DAY_FACTOR = [1.10, 1.15, 0.84, 0.88, 0.90, 1.03, 1.18];

  const PRESETS = {
    baekban: {
      label: '백반·한식',
      reasonWeights: { '조리과다': 0.38, '유통기한': 0.20, '고객잔반': 0.26, '손질로스': 0.16 },
      items: [
        { id: 'bb-jeuk', name: '제육볶음', unit: '인분', unitCost: 1800, prep: 12, waste: 0.085 },
        { id: 'bb-doenjang', name: '된장찌개', unit: '인분', unitCost: 1200, prep: 12, waste: 0.070 },
        { id: 'bb-kimchi', name: '김치찌개', unit: '인분', unitCost: 1300, prep: 12, waste: 0.070 },
        { id: 'bb-bibim', name: '비빔밥', unit: '인분', unitCost: 2100, prep: 8, waste: 0.060 },
        { id: 'bb-egg', name: '계란말이', unit: '인분', unitCost: 1500, prep: 8, waste: 0.065 },
        { id: 'bb-fish', name: '생선구이', unit: '인분', unitCost: 2400, prep: 8, waste: 0.075 },
        { id: 'bb-dak', name: '닭볶음탕', unit: '인분', unitCost: 2600, prep: 6, waste: 0.060 },
        { id: 'bb-rice', name: '공기밥', unit: '개', unitCost: 300, prep: 60, waste: 0.050 },
        { id: 'bb-banchan', name: '반찬 3종', unit: '인분', unitCost: 700, prep: 15, waste: 0.100 },
        { id: 'bb-salad', name: '쌈·샐러드', unit: '인분', unitCost: 900, prep: 8, waste: 0.090 }
      ]
    },
    banchan: {
      label: '반찬가게',
      reasonWeights: { '조리과다': 0.30, '유통기한': 0.32, '고객잔반': 0.08, '손질로스': 0.30 },
      items: [
        { id: 'bc-kimchi', name: '배추김치', unit: 'g', unitCost: 7, prep: 3000, waste: 0.070 },
        { id: 'bc-mu', name: '무생채', unit: 'g', unitCost: 5.6, prep: 2000, waste: 0.080 },
        { id: 'bc-myeolchi', name: '멸치볶음', unit: 'g', unitCost: 10.7, prep: 1500, waste: 0.050 },
        { id: 'bc-eomuk', name: '어묵볶음', unit: 'g', unitCost: 5.2, prep: 2000, waste: 0.080 },
        { id: 'bc-cucumber', name: '오이무침', unit: 'g', unitCost: 4.8, prep: 1500, waste: 0.100 },
        { id: 'bc-japchae', name: '잡채', unit: 'g', unitCost: 8.4, prep: 1500, waste: 0.060 },
        { id: 'bc-namul', name: '나물 3종', unit: 'g', unitCost: 7.6, prep: 2000, waste: 0.070 },
        { id: 'bc-egg', name: '계란장조림', unit: '개', unitCost: 250, prep: 30, waste: 0.050 },
        { id: 'bc-jangajji', name: '장아찌', unit: 'g', unitCost: 9, prep: 1500, waste: 0.050 },
        { id: 'bc-jeotgal', name: '젓갈', unit: 'g', unitCost: 11.3, prep: 1000, waste: 0.050 }
      ]
    },
    bakery: {
      label: '빵집·베이커리',
      reasonWeights: { '조리과다': 0.36, '유통기한': 0.32, '고객잔반': 0.10, '손질로스': 0.22 },
      items: [
        { id: 'bk-bread', name: '식빵', unit: '개', unitCost: 2200, prep: 25, waste: 0.060 },
        { id: 'bk-croissant', name: '크루아상', unit: '개', unitCost: 1100, prep: 30, waste: 0.080 },
        { id: 'bk-saltbread', name: '소금빵', unit: '개', unitCost: 1300, prep: 30, waste: 0.070 },
        { id: 'bk-baguette', name: '바게트', unit: '개', unitCost: 2400, prep: 12, waste: 0.050 },
        { id: 'bk-redbean', name: '단팥빵', unit: '개', unitCost: 900, prep: 25, waste: 0.070 },
        { id: 'bk-cake', name: '케이크 조각', unit: '조각', unitCost: 2800, prep: 12, waste: 0.080 },
        { id: 'bk-cookie', name: '쿠키', unit: '개', unitCost: 600, prep: 40, waste: 0.060 },
        { id: 'bk-sandwich', name: '샌드위치', unit: '개', unitCost: 2600, prep: 10, waste: 0.070 },
        { id: 'bk-pastry', name: '페스츄리', unit: '개', unitCost: 1500, prep: 15, waste: 0.060 },
        { id: 'bk-soboro', name: '소보로빵', unit: '개', unitCost: 1000, prep: 20, waste: 0.060 }
      ]
    },
    cafe: {
      label: '카페·디저트',
      reasonWeights: { '조리과다': 0.28, '유통기한': 0.36, '고객잔반': 0.14, '손질로스': 0.22 },
      items: [
        { id: 'cf-americano', name: '아메리카노(원두)', unit: '잔', unitCost: 500, prep: 40, waste: 0.050 },
        { id: 'cf-latte', name: '카페라떼', unit: '잔', unitCost: 900, prep: 30, waste: 0.060 },
        { id: 'cf-milk', name: '우유', unit: 'g', unitCost: 2.4, prep: 4000, waste: 0.060 },
        { id: 'cf-cream', name: '생크림', unit: 'g', unitCost: 5.6, prep: 1500, waste: 0.080 },
        { id: 'cf-cake', name: '케이크 조각', unit: '조각', unitCost: 2600, prep: 12, waste: 0.080 },
        { id: 'cf-bagel', name: '베이글', unit: '개', unitCost: 1000, prep: 15, waste: 0.070 },
        { id: 'cf-croffle', name: '크로플', unit: '개', unitCost: 1400, prep: 15, waste: 0.070 },
        { id: 'cf-sandwich', name: '샌드위치', unit: '개', unitCost: 2800, prep: 8, waste: 0.070 },
        { id: 'cf-fruit', name: '과일 토핑', unit: 'g', unitCost: 8, prep: 800, waste: 0.090 },
        { id: 'cf-syrup', name: '초코소스·시럽', unit: 'g', unitCost: 9, prep: 600, waste: 0.050 }
      ]
    }
  };

  // 원문 확인(2026-12-29)한 학술·기관 근거
  const PAPERS = [
    {
      title: 'The Business Case for Reducing Food Loss and Waste (Champions 12.3, 2017)',
      meta: 'Craig Hanson & Peter Mitchell · WRI·WRAP · 보고서',
      finding: '17개국 700여 개 기업, 약 1,200개 사업장 분석 → 99%가 투자 대비 이익. <b>중앙값 투자 1달러당 14달러 회수(14:1, ROI 약 1,300%)</b>. 영국 가정 폐기물은 5년간 21% 감축, 투자 1£당 250£ 회수.',
      link: 'https://champions123.org/publication/business-case-reducing-food-loss-and-waste',
      linkLabel: 'champions123.org 원문'
    },
    {
      title: 'The Business Case for Reducing Food Loss and Waste: Restaurants (Champions 12.3, 2019)',
      meta: 'Austin Clowes, Craig Hanson & Richard Swannell · WRI·WRAP · 보고서',
      finding: '12개국 식당 <b>114곳</b> 분석 → 3년 기준 평균 <b>편익/비용 7:1</b>. 12개월 만에 주방 음식물 폐기량 <b>평균 26% 감축</b>(3년 58%), 매출원가(COGS)의 <b>2%포인트 이상</b> 절감. 1년 내 투자 회수 76%, 2년 내 89%. 모든 사업장 투자액 $20,000 미만.',
      link: 'https://champions123.org/publication/business-case-reducing-food-loss-and-waste-restaurants',
      linkLabel: 'champions123.org 원문'
    },
    {
      title: 'What gets measured gets managed – Or does it? Connection between food waste quantification and food waste reduction in the hospitality sector',
      meta: 'Eriksson, Malefors, Callewaert, Hartikainen, Pietiläinen & Strid (2019) · Resources, Conservation & Recycling: X, 4, 100021 · DOI 10.1016/j.rcrx.2019.100021',
      finding: '유럽 호텔·식당·구내식당 <b>735곳</b>의 기록 데이터 분석 → <b>61%가 폐기 감소</b>. 자동화 도구가 데이터를 더 많이 남기고 감소폭도 약간 더 컸으며, 시작 폐기량이 많은 곳일수록 효과가 컸음. “측정만으로 보장되지는 않지만, 측정은 감소의 출발점”.',
      link: 'https://doi.org/10.1016/j.rcrx.2019.100021',
      linkLabel: 'DOI 원문'
    },
    {
      title: 'Reducing food waste in hotel kitchens based on self-reported data',
      meta: 'Leverenz, Hafner, Moussawel, Kranert, Goossens & Schmidt (2020) · Industrial Marketing Management, 93, 617–627 · DOI 10.1016/j.indmarman.2020.08.008',
      finding: '독일 호텔 주방 4곳에서 12개월 셀프 기록 → 조식 뷔페 잔반 <b>평균 64.3% 감소</b>, 주방당 <b>연 약 9,000유로 절감</b>. 감소는 측정 초기 5개월에 집중되고 이후 낮은 수준에서 유지.',
      link: 'https://doi.org/10.1016/j.indmarman.2020.08.008',
      linkLabel: 'DOI 원문'
    },
    {
      title: 'A multi-stakeholder partnership to fight food waste in the hospitality industry: a contribution to the United Nations Sustainable Development Goals 12 and 17',
      meta: 'Anna de Visser-Amundson (2020) · Journal of Sustainable Tourism, 30(10), 2448–2475 · DOI 10.1080/09669582.2020.1849232',
      finding: '네덜란드 Food Waste Challenge에 참여한 <b>172개 식당</b> 현장 실험 → 행동 개입 후 폐기량 <b>평균 21% 감소</b>.',
      link: 'https://doi.org/10.1080/09669582.2020.1849232',
      linkLabel: 'DOI 원문'
    },
    {
      title: 'Tackling the issue of food waste in restaurants: Options for measurement method, reduction and behavioral change',
      meta: 'Sakaguchi, Pak & Potts (2018) · Journal of Cleaner Production, 180, 430–436 · DOI 10.1016/j.jclepro.2017.12.136',
      finding: '미국 버클리 식당 29곳 설문 → <b>34%는 폐기량을 측정하지 않았고</b>, 정확한 중량 계량은 약 <b>7%</b>(주로 체인)뿐. 눈대중 측정은 매우 부정확하다고 지적.',
      link: 'https://doi.org/10.1016/j.jclepro.2017.12.136',
      linkLabel: 'DOI 원문'
    },
    {
      title: 'The Distribution Free Newsboy Problem: Review and Extensions',
      meta: 'Guillermo Gallego & Ilkyeong Moon (1993) · Journal of the Operational Research Society, 44(8), 825–834 · DOI 10.1057/jors.1993.141',
      finding: '수요의 평균·분산만 알아도 최적 발주량이 <b>Q* = μ + zσ, z = Φ⁻¹(Cu/(Cu+Co))</b>(Scarf의 규칙)임을 간결하게 증명·확장. 제로키친의 뉴스벤더 안전계수 z의 근거.',
      link: 'https://doi.org/10.1057/jors.1993.141',
      linkLabel: 'DOI 원문'
    },
    {
      title: 'Exponential smoothing: The state of the art',
      meta: 'Everette S. Gardner Jr. (1985) · Journal of Forecasting, 4(1), 1–28 · DOI 10.1002/for.3980040103',
      finding: 'Brown·Holt 이후 지수평활법 연구를 정리한 표준 리뷰. 단순 지수평활의 예측식과 Holt–Winters 계절 조정, 평활상수 선택 지침을 제시.',
      link: 'https://doi.org/10.1002/for.3980040103',
      linkLabel: 'DOI 원문'
    },
    {
      title: 'Winnow 공개 자료 — 스마트 저울 도입 주방의 벤치마크',
      meta: 'The Caterer (2021-02-18), Waste360 (2024-04-25) 보도 및 Winnow 케이스 스터디',
      finding: '40개국 1,300개 주방 데이터 → 폐기량 <b>평균 50% 감소</b>, 식재료 구매비 <b>3~8% 절감</b>(보도에 따라 2~8%). 제로키친은 이 수치를 “위노우 벤치마크”로만 비교에 사용하며, 저울·AI 카메라 기능은 제공하지 않습니다.',
      link: 'https://www.thecaterer.com/products--equipment/waste-not-want-not-technology',
      linkLabel: 'The Caterer 보도',
      link2: 'https://www.waste360.com/food-waste/winnow-s-ai-technology-in-food-waste-prevention-reduction-and-rescue',
      linkLabel2: 'Waste360 보도'
    }
  ];

  // 별 수 2026-12-29 GitHub API로 확인
  const REPOS = [
    {
      title: 'Nixtla/statsforecast',
      meta: '★ 5,059 · Apache-2.0 · Python',
      finding: '빠른 통계 시계열 예측 라이브러리. 단순·Holt·Holt–Winters 지수평활(ETS) 모델 패밀리의 구현·검증 방식을 참고했습니다. (코드 미복사)',
      link: 'https://github.com/Nixtla/statsforecast'
    },
    {
      title: 'awslabs/gluonts',
      meta: '★ 5,278 · Apache-2.0 · Python',
      finding: '확률적 시계열 예측 라이브러리. 지수평활 베이스라인과 예측 불확실성(표준편차)을 다루는 방식을 참고했습니다. (코드 미복사)',
      link: 'https://github.com/awslabs/gluonts'
    },
    {
      title: 'oroojlooy/newsvendor',
      meta: '★ 27 · BSD-3-Clause · Python/Jupyter',
      finding: '뉴스벤더 모델 계산 예제. 임계비율 → z → 최적 발주량 Q* 흐름을 참고했습니다. (코드 미복사)',
      link: 'https://github.com/oroojlooy/newsvendor'
    },
    {
      title: 'nchandra/ExponentialSmoothing',
      meta: '★ 35 · 라이선스 없음 · Java',
      finding: 'Holt–Winters 삼중 지수평활 구현. 라이선스가 없어 코드는 쓰지 않고 개념만 참고했습니다.',
      link: 'https://github.com/nchandra/ExponentialSmoothing'
    }
  ];

  const FORMULAS = [
    { name: '① 단순 지수평활 (SES)', expr: 'S_t = α·x_t + (1−α)·S_{t−1},  α = 0.3', desc: '최근 14일 일별 폐기량 x_t에서 내일의 기본 수준 S를 계산합니다. Gardner(1985) 리뷰의 표준 단순 지수평활 형태입니다.' },
    { name: '② 요일 계수', expr: 'w_d = (n_d·raw_d + 1) / (n_d + 1),  raw_d = 요일 d 평균 ÷ 전체 평균', desc: '표본이 적을수록 1로 수축시킵니다(수축 상수 k=1). 내일 예측 폐기량 ŵ = S × w_내일.' },
    { name: '③ 뉴스벤더 임계비율 · 안전계수', expr: 'CR = C_u / (C_u + C_o) = (판가−원가)/판가 = 1 − 원가율,  z = Φ⁻¹(CR)', desc: 'Scarf의 규칙(Gallego & Moon, 1993). 원가율 40%면 CR = 0.60 → z ≈ 0.253. 결품 비용(C_u)과 폐기 손실(C_o)의 균형점입니다.' },
    { name: '④ 추천 준비량', expr: 'Q* = B − max(0, ŵ − z·σ),  σ = √mean(e_t²)', desc: 'B는 기존 기준 준비량, σ는 지수평활 1보 예측오차 e_t의 표준편차입니다. 결과는 품목 단위(인분 0.5 / g 50 / 개·잔·조각 1)로 내림합니다.' },
    { name: '⑤ 예상 절약액', expr: '절약액 = (B − Q*) × 단위 원가', desc: '줄인 준비량만큼 폐기로 나가던 원가를 아낀다는 단순 추정입니다. 실제 절약은 판매량·날씨에 따라 달라집니다.' },
    { name: '⑥ 폐기율 · 연 손실 · 절감 시뮬레이션', expr: '폐기율 = 이번 달 폐기 원가 ÷ 월 식재료비,  연 손실 = 이번 달 폐기액 × 12', desc: '월 식재료비를 비워 두면 Σ(기준 준비량 × 단위 원가) × 30일로 자동 추정합니다. 절감액 = 이번 달 폐기액 × 감축률(20/35/50%).' }
  ];

  // ─────────────────────────────────────────────
  // 유틸
  // ─────────────────────────────────────────────
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function won(n) {
    const v = Math.round(Number(n) || 0);
    return '₩' + v.toLocaleString('ko-KR');
  }
  function shortWon(v) {
    const n = Math.round(Number(v) || 0);
    if (n <= 0) return '0';
    if (n >= 10000) return (n / 10000).toFixed(1) + '만';
    return Math.round(n / 1000) + '천';
  }
  function roundQty(q) { return Math.round(q * 100) / 100; }
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function roundToStep(q, step) { return Math.round(q / step) * step; }
  function stepForUnit(unit) {
    if (unit === '인분') return 0.5;
    if (unit === 'g') return 50;
    return 1;
  }
  function fmtQty(q, unit) {
    const n = roundQty(q);
    if (unit === 'g') {
      if (n >= 1000) return (Math.round((n / 1000) * 100) / 100) + 'kg';
      return n + 'g';
    }
    return n + unit;
  }
  function unitPriceText(it) {
    if (it.unit === 'g') return 'g당 ' + won(it.unitCost);
    return '1' + it.unit + ' = ' + won(it.unitCost);
  }
  function quickOptions(it) {
    if (it.unit === '인분') return [{ q: 0.5, label: '0.5인분' }, { q: 1, label: '1인분' }];
    if (it.unit === 'g') return [{ q: 250, label: '250g' }, { q: 500, label: '500g' }];
    if (it.unit === '잔') return [{ q: 1, label: '1잔' }, { q: 2, label: '2잔' }];
    if (it.unit === '조각') return [{ q: 1, label: '1조각' }, { q: 2, label: '2조각' }];
    return [{ q: 1, label: '1개' }, { q: 2, label: '2개' }];
  }
  function uid() { return Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }
  function addDays(d, n) { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function ymd(d) {
    const x = new Date(d);
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function lastNDates(now, n) {
    const out = [];
    const base = startOfDay(now);
    for (let i = n - 1; i >= 0; i--) out.push(addDays(base, -i));
    return out;
  }
  function fmtWhen(ts, now) {
    const d = new Date(ts);
    const n = now || new Date();
    const hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    if (ymd(d) === ymd(n)) return '오늘 ' + hm;
    if (ymd(d) === ymd(addDays(n, -1))) return '어제 ' + hm;
    return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hm;
  }

  // ─────────────────────────────────────────────
  // 수학: 지수평활 · 요일 계수 · 뉴스벤더
  // ─────────────────────────────────────────────
  function ses(series, alpha) {
    const a = alpha == null ? ALPHA : alpha;
    if (!series || !series.length) return 0;
    let s = series[0];
    for (let t = 1; t < series.length; t++) s = a * series[t] + (1 - a) * s;
    return s;
  }

  // 표준정규분포 역함수 (Acklam 근사, 오차 < 1.15e-9)
  function invNorm(p) {
    if (p <= 0) return -Infinity;
    if (p >= 1) return Infinity;
    const a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    const b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    const c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    const d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    const plow = 0.02425;
    const phigh = 1 - plow;
    let q, r;
    if (p < plow) {
      q = Math.sqrt(-2 * Math.log(p));
      return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
    }
    if (p <= phigh) {
      q = p - 0.5;
      r = q * q;
      return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }
    q = Math.sqrt(-2 * Math.log(1 - p));
    return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }

  function weekdayCoeff(series, weekdayArr) {
    const out = new Array(7).fill(1);
    const n = series.length;
    if (!n) return out;
    let total = 0;
    for (let i = 0; i < n; i++) total += series[i];
    const mean = total / n;
    if (mean <= 0) return out;
    for (let d = 0; d < 7; d++) {
      let sum = 0, cnt = 0;
      for (let i = 0; i < n; i++) {
        if (weekdayArr[i] === d) { sum += series[i]; cnt++; }
      }
      if (!cnt) { out[d] = 1; continue; }
      const raw = (sum / cnt) / mean;
      out[d] = (cnt * raw + 1) / (cnt + 1); // 표본이 적을수록 1로 수축 (k=1)
    }
    return out;
  }

  function itemDailySeries(logs, itemId, dates) {
    const idx = new Map();
    dates.forEach((d, i) => idx.set(ymd(d), i));
    const series = new Array(dates.length).fill(0);
    for (const l of logs) {
      if (l.itemId !== itemId) continue;
      const k = ymd(new Date(l.ts));
      if (idx.has(k)) series[idx.get(k)] += Number(l.qty) || 0;
    }
    return series;
  }

  function recommendOrder(state, item, now, opts) {
    const o = opts || {};
    const nowD = now || new Date();
    const alpha = o.alpha == null ? ALPHA : o.alpha;
    const costRatio = clamp(o.costRatio == null ? state.shop.costRatio : o.costRatio, 0.05, 0.95);
    const dates = lastNDates(nowD, DAYS_WINDOW);
    const weekdays = dates.map((d) => d.getDay());
    const series = itemDailySeries(state.logs, item.id, dates);
    const hasData = series.some((v) => v > 0);
    const level = ses(series, alpha);
    const coeffs = weekdayCoeff(series, weekdays);
    const tomorrow = addDays(startOfDay(nowD), 1);
    const wc = coeffs[tomorrow.getDay()];
    const wHat = level * wc;

    // 1보 예측오차 표준편차 σ
    let s = series[0] || 0;
    let errSum = 0, errN = 0;
    for (let t = 1; t < series.length; t++) {
      const e = series[t] - s;
      errSum += e * e;
      errN++;
      s = alpha * series[t] + (1 - alpha) * s;
    }
    const sigma = errN ? Math.sqrt(errSum / errN) : 0;
    const criticalRatio = 1 - costRatio; // CR = 1 − 원가율
    const z = invNorm(criticalRatio);
    const safety = z * sigma;
    const step = stepForUnit(item.unit);
    const cutRaw = Math.max(0, wHat - safety);
    // step 단위로 내림 (부동소수 오차 보정)
    const cutSteps = Math.floor(cutRaw / step + 1e-9);
    const cut = roundQty(Math.min(item.prep, cutSteps * step));
    const recommended = roundQty(Math.max(0, item.prep - cut));
    const savedQty = roundQty(item.prep - recommended);
    const savedWon = Math.max(0, Math.round(savedQty * item.unitCost));
    return {
      itemId: item.id,
      hasData,
      series,
      level: roundQty(level),
      weekdayCoeff: wc,
      tomorrowWeekday: tomorrow.getDay(),
      wHat: roundQty(wHat),
      sigma: roundQty(sigma),
      z,
      criticalRatio,
      safety: roundQty(safety),
      step,
      cut,
      recommended,
      savedQty,
      savedWon,
      keep: savedQty <= 0
    };
  }

  function calcReport(state, now) {
    const nowD = now || new Date();
    const nowT = nowD.getTime();
    const monthStart = new Date(nowD.getFullYear(), nowD.getMonth(), 1, 0, 0, 0, 0).getTime();
    const day = nowD.getDay();
    const diff = (day + 6) % 7; // 월요일이 0
    const weekStart = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate() - diff, 0, 0, 0, 0).getTime();

    const logs = state.logs || [];
    const monthLogs = logs.filter((l) => l.ts >= monthStart);
    const weekLogs = logs.filter((l) => l.ts >= weekStart && l.ts <= nowT + 86400000);
    let monthTotal = 0, weekTotal = 0;
    const byItem = new Map();
    const byReason = {};
    REASONS.forEach((r) => { byReason[r] = 0; });
    for (const l of monthLogs) {
      const c = Number(l.cost) || 0;
      monthTotal += c;
      byItem.set(l.name, (byItem.get(l.name) || 0) + c);
      if (byReason[l.reason] == null) byReason[l.reason] = 0;
      byReason[l.reason] += c;
    }
    for (const l of weekLogs) weekTotal += Number(l.cost) || 0;

    const top3 = Array.from(byItem.entries())
      .map(([name, cost]) => ({ name, cost }))
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 3);

    const reasons = REASONS.map((r) => ({
      reason: r,
      cost: byReason[r] || 0,
      pct: monthTotal > 0 ? (byReason[r] || 0) / monthTotal : 0
    })).sort((a, b) => b.cost - a.cost);

    // 최근 14일 요일별 평균 폐기액 (월~일 순서)
    const dates = lastNDates(nowD, DAYS_WINDOW);
    const winStart = dates[0].getTime();
    const wdSum = new Array(7).fill(0);
    const wdDays = new Array(7).fill(0);
    for (const d of dates) wdDays[d.getDay()]++;
    for (const l of logs) {
      if (l.ts >= winStart && l.ts <= nowT + 86400000) {
        const wd = new Date(l.ts).getDay();
        wdSum[wd] += Number(l.cost) || 0;
      }
    }
    const weekdays = WEEK_ORDER.map((wd) => ({
      weekday: wd,
      label: WEEKDAYS[wd],
      avg: wdDays[wd] ? Math.round(wdSum[wd] / wdDays[wd]) : 0,
      today: wd === nowD.getDay()
    }));

    const foodEstimate = Math.round((state.items || []).reduce((a, it) => a + (Number(it.prep) || 0) * (Number(it.unitCost) || 0), 0) * 30);
    const monthlyFoodCost = state.shop.monthlyFoodCost > 0 ? state.shop.monthlyFoodCost : foodEstimate;
    const wasteRate = monthlyFoodCost > 0 ? monthTotal / monthlyFoodCost : 0;

    return {
      weekTotal: Math.round(weekTotal),
      monthTotal: Math.round(monthTotal),
      monthCount: monthLogs.length,
      annual: Math.round(monthTotal) * 12,
      top3,
      topItem: top3[0] || null,
      topReason: reasons[0] || null,
      reasons,
      weekdays,
      monthlyFoodCost,
      foodEstimate,
      wasteRate
    };
  }

  // ─────────────────────────────────────────────
  // 데모 데이터 (결정적 난수)
  // ─────────────────────────────────────────────
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  function lcg(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }
  function pickWeighted(weights, r) {
    let acc = 0;
    for (const k of Object.keys(weights)) {
      acc += weights[k];
      if (r <= acc) return k;
    }
    return Object.keys(weights)[0];
  }

  function generateDemoLogs(items, presetKey, now) {
    const nowD = now || new Date();
    const preset = PRESETS[presetKey] || PRESETS.baekban;
    const rnd = lcg(hashSeed(presetKey + '|' + ymd(nowD)));
    const logs = [];
    const todayCounter = { n: 0 };
    for (let ago = DAYS_WINDOW - 1; ago >= 0; ago--) {
      const date = addDays(startOfDay(nowD), -ago);
      const wd = date.getDay();
      const factor = DAY_FACTOR[wd];
      for (const item of items) {
        if (rnd() < 0.10) continue; // 가끔 버리지 않는 날
        const base = item.prep * (item.waste == null ? 0.07 : item.waste);
        let qty = base * factor * (0.55 + 0.9 * rnd());
        const step = stepForUnit(item.unit);
        qty = Math.max(step, roundToStep(qty, step));
        qty = roundQty(qty);
        const reason = pickWeighted(preset.reasonWeights, rnd());
        let ts;
        if (ago === 0) {
          todayCounter.n++;
          ts = nowD.getTime() - todayCounter.n * 60000; // 오늘 기록: 현재보다 최근 몇 분 전
        } else {
          const t = new Date(date);
          t.setHours(13 + Math.floor(rnd() * 6), Math.floor(rnd() * 60), 0, 0);
          ts = t.getTime();
        }
        logs.push({
          id: 'demo-' + presetKey + '-' + ago + '-' + item.id,
          ts,
          itemId: item.id,
          name: item.name,
          qty,
          unit: item.unit,
          cost: Math.round(qty * item.unitCost),
          reason,
          demo: true
        });
      }
    }
    logs.sort((a, b) => a.ts - b.ts);
    return logs;
  }

  // ─────────────────────────────────────────────
  // 상태
  // ─────────────────────────────────────────────
  // ─────────────────────────────────────────────
  // 저장 어댑터 (ZeroKitchenStore)
  // 지금은 localStorage 한 곳에만 저장합니다. 나중에 서버(Supabase·Firebase 등)를
  // 붙일 때는 attachCloud({ push, pull })로 동기화 어댑터를 끼우면 됩니다.
  // ─────────────────────────────────────────────
  function normalizeReminders(r) {
    const out = { closeTime: '22:00', morningTime: '08:00', notify: false };
    if (r && typeof r === 'object') {
      if (/^\d{2}:\d{2}$/.test(String(r.closeTime || ''))) out.closeTime = String(r.closeTime);
      if (/^\d{2}:\d{2}$/.test(String(r.morningTime || ''))) out.morningTime = String(r.morningTime);
      out.notify = !!r.notify;
    }
    return out;
  }

  const ZeroKitchenStore = {
    driver: 'localStorage',
    key: STORAGE_KEY,
    cloud: null,
    available() {
      try { const k = '__zk_probe__'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (e) { return false; }
    },
    load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    save(stateObj) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(stateObj)); return true; }
      catch (e) { return false; }
    },
    remove() { try { localStorage.removeItem(STORAGE_KEY); return true; } catch (e) { return false; } },
    cloudReady() { return !!(this.cloud && typeof this.cloud.push === 'function'); },
    attachCloud(adapter) { this.cloud = adapter || null; return this.cloudReady(); },
    /* 미래의 클라우드 동기화 자리 — 아직 연결되지 않았으면 정직하게 그렇다고 답합니다. */
    pushCloud(payload) {
      if (!this.cloudReady()) return Promise.resolve({ ok: false, reason: 'cloud-not-configured', message: '클라우드 동기화는 아직 연결되지 않았습니다. 지금은 이 브라우저에만 저장됩니다.' });
      return Promise.resolve(this.cloud.push(payload));
    },
    pullCloud() {
      if (!this.cloudReady()) return Promise.resolve({ ok: false, reason: 'cloud-not-configured' });
      return Promise.resolve(this.cloud.pull());
    }
  };

  function freshState(presetKey, now) {
    const key = PRESETS[presetKey] ? presetKey : 'baekban';
    const items = clone(PRESETS[key].items);
    return {
      v: 1,
      shop: { name: '', preset: key, costRatio: 0.4, monthlyFoodCost: 0 },
      items,
      logs: generateDemoLogs(items, key, now || new Date()),
      isDemo: true,
      savingsTarget: 0.35,
      reminders: normalizeReminders(null),
      createdAt: Date.now()
    };
  }

  function loadState() {
    try {
      const s = ZeroKitchenStore.load();
      if (!s || typeof s !== 'object' || !Array.isArray(s.items) || !Array.isArray(s.logs)) return null;
      if (!s.shop || typeof s.shop !== 'object') return null;
      if (typeof s.shop.costRatio !== 'number') s.shop.costRatio = 0.4;
      if (typeof s.shop.monthlyFoodCost !== 'number') s.shop.monthlyFoodCost = 0;
      if (typeof s.shop.preset !== 'string' || !PRESETS[s.shop.preset]) s.shop.preset = 'baekban';
      if (typeof s.savingsTarget !== 'number') s.savingsTarget = 0.35;
      if (typeof s.isDemo !== 'boolean') s.isDemo = false;
      s.reminders = normalizeReminders(s.reminders);
      return s;
    } catch (e) {
      return null;
    }
  }

  let state = null;
  let selectedReason = '조리과다';
  let currentTab = 'log';
  let undoSave = null;
  let modalConfirmHandler = null;
  let menuDraft = null;
  let prepEditId = null;

  function saveState() {
    const ok = ZeroKitchenStore.save(state);
    if (!ok) showToast('저장 공간이 부족해 기록을 저장하지 못했습니다.');
  }
  function pushUndo() { undoSave = clone(state); }

  // ─────────────────────────────────────────────
  // 토스트
  // ─────────────────────────────────────────────
  let toastTimer = null;
  function showToast(text, opts) {
    const o = opts || {};
    const el = $('#toast');
    $('#toast-text').textContent = text;
    const btn = $('#toast-action');
    if (o.undo) {
      btn.hidden = false;
      btn.textContent = '실행취소';
      btn.onclick = () => { undoLast(); hideToast(); };
    } else {
      btn.hidden = true;
      btn.onclick = null;
    }
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(hideToast, o.undo ? 6000 : 3200);
  }
  function hideToast() {
    $('#toast').classList.remove('show');
  }
  function undoLast() {
    if (!undoSave) return;
    state = undoSave;
    undoSave = null;
    saveState();
    renderAll();
  }

  // ─────────────────────────────────────────────
  // 렌더: 기록 탭
  // ─────────────────────────────────────────────
  function renderPresetChips() {
    const el = $('#preset-chips');
    el.innerHTML = Object.keys(PRESETS).map((k) =>
      '<button type="button" class="chip' + (state.shop.preset === k ? ' active' : '') + '" data-preset="' + k + '">' + esc(PRESETS[k].label) + '</button>'
    ).join('');
  }

  function renderReasonChips() {
    const el = $('#reason-chips');
    el.innerHTML = REASONS.map((r) =>
      '<button type="button" class="chip reason' + (selectedReason === r ? ' active' : '') + '" data-reason="' + esc(r) + '">' + esc(r) + '</button>'
    ).join('');
  }

  function renderItems() {
    const el = $('#item-grid');
    el.innerHTML = state.items.map((it) => {
      const opts = quickOptions(it);
      return '<div class="item-card" data-item-id="' + esc(it.id) + '">' +
        '<div><div class="item-name">' + esc(it.name) + '</div><div class="item-cost">' + esc(unitPriceText(it)) + '</div></div>' +
        '<div class="item-quick">' +
        opts.map((o, i) =>
          '<button type="button" class="qbtn' + (i === 1 ? ' primary' : '') + '" data-quick="' + o.q + '" data-item="' + esc(it.id) + '" aria-label="' + esc(it.name + ' ' + o.label + ' 기록') + '">+' + esc(o.label) + '</button>'
        ).join('') +
        '</div></div>';
    }).join('');
  }

  function renderRecent() {
    const el = $('#recent-logs');
    const logs = state.logs.slice().sort((a, b) => b.ts - a.ts).slice(0, 8);
    $('#log-count').textContent = state.logs.length + '건';
    if (!logs.length) {
      el.innerHTML = '<div class="empty">아직 기록이 없어요. 위 메뉴 버튼을 눌러 10초 만에 첫 기록을 남겨 보세요.</div>';
      return;
    }
    const now = new Date();
    el.innerHTML = logs.map((l) =>
      '<div class="log-row" data-log-id="' + esc(l.id) + '">' +
        '<div class="log-main-info">' +
          '<div class="log-title">' + esc(l.name) + ' ' + esc(fmtQty(l.qty, l.unit)) + '</div>' +
          '<div class="log-meta">' + esc(fmtWhen(l.ts, now)) + ' · ' + esc(l.reason) + '</div>' +
        '</div>' +
        '<div class="log-won">' + won(l.cost) + '</div>' +
        '<button type="button" class="log-del" data-del-log="' + esc(l.id) + '" aria-label="' + esc(l.name) + ' 기록 삭제">✕</button>' +
      '</div>'
    ).join('');
  }

  function renderSummary(rep) {
    $('#summary-month').textContent = won(rep.monthTotal);
    $('#summary-target-pct').textContent = Math.round(state.savingsTarget * 100) + '%';
    $('#summary-target-annual').textContent = won(Math.round(rep.monthTotal * state.savingsTarget * 12));
    $('#demo-badge').hidden = !state.isDemo;
  }

  // ─────────────────────────────────────────────
  // 렌더: 리포트 탭
  // ─────────────────────────────────────────────
  function renderReport(rep) {
    $('#rep-week').textContent = won(rep.weekTotal);
    $('#rep-month').textContent = won(rep.monthTotal);
    $('#rep-month-note').textContent = '기록 ' + rep.monthCount + '건';
    $('#rep-annual').textContent = won(rep.annual);
    const rate = rep.monthlyFoodCost > 0 ? (rep.wasteRate * 100).toFixed(1) : '0.0';
    $('#rep-annual-note').textContent = '이번 달 폐기액 ' + won(rep.monthTotal) + ' × 12개월 · 월 식재료비의 ' + rate + '%';

    // TOP 3
    const topEl = $('#top3');
    if (!rep.top3.length) {
      topEl.innerHTML = '<div class="empty">이번 달 기록이 없어요.</div>';
    } else {
      const max = rep.top3[0].cost || 1;
      topEl.innerHTML = rep.top3.map((t, i) =>
        '<div class="rank-row">' +
          '<span class="rank-no">' + (i + 1) + '</span>' +
          '<div class="rank-info">' +
            '<div class="rank-name"><span>' + esc(t.name) + '</span><span>' + won(t.cost) + '</span></div>' +
            '<div class="rank-track"><div class="rank-fill" style="width:' + Math.max(3, Math.round((t.cost / max) * 100)) + '%"></div></div>' +
          '</div>' +
        '</div>'
      ).join('');
    }

    // 사유별 비중
    const reasonEl = $('#reason-bars');
    if (rep.monthTotal <= 0) {
      reasonEl.innerHTML = '<div class="empty">이번 달 기록이 없어요.</div>';
    } else {
      reasonEl.innerHTML = rep.reasons.map((r, i) =>
        '<div class="bar-row">' +
          '<span class="bar-label">' + esc(r.reason) + '</span>' +
          '<div class="bar-track"><div class="bar-fill r' + (i + 1) + '" style="width:' + Math.round(r.pct * 100) + '%"></div></div>' +
          '<span class="bar-val">' + Math.round(r.pct * 100) + '% · ' + won(r.cost) + '</span>' +
        '</div>'
      ).join('');
    }

    // 요일별 차트
    const chart = $('#weekday-chart');
    const maxAvg = Math.max.apply(null, rep.weekdays.map((d) => d.avg).concat([1]));
    chart.innerHTML = rep.weekdays.map((d) => {
      const h = d.avg > 0 ? Math.max(6, Math.round((d.avg / maxAvg) * 90)) + 4 : 4;
      return '<div class="week-col' + (d.today ? ' today' : '') + '" title="' + d.label + '요일 평균 ' + won(d.avg) + '">' +
        '<span class="week-val">' + shortWon(d.avg) + '</span>' +
        '<div class="week-bar" style="height:' + h + 'px"></div>' +
        '<span class="week-day">' + d.label + '</span>' +
      '</div>';
    }).join('');

    // 시뮬레이터
    const target = state.savingsTarget;
    $$('#sim-row .sim-btn').forEach((b) => {
      b.classList.toggle('active', Math.abs(parseFloat(b.dataset.sim) - target) < 1e-6);
    });
    const simMonth = Math.round(rep.monthTotal * target);
    const simAnnual = simMonth * 12;
    $('#sim-month').textContent = won(simMonth);
    $('#sim-annual').textContent = won(simAnnual);
    const food = rep.monthlyFoodCost || 0;
    const bLow = Math.round(food * 0.03), bHigh = Math.round(food * 0.08);
    const pctOfFood = food > 0 ? ((simMonth / food) * 100).toFixed(1) : '0.0';
    $('#sim-bench').innerHTML =
      '위노우(Winnow) 공개 자료는 스마트 저울을 쓴 주방이 식재료 구매비의 <b>3~8%</b>를 아꼈다고 보고합니다. ' +
      '추정 월 식재료비 ' + won(food) + ' 기준 3~8% = ' + won(bLow) + '~' + won(bHigh) + '. ' +
      '지금 목표 ' + Math.round(target * 100) + '% 감축은 월 폐기액 기준 <b>' + won(simMonth) + '</b>(식재료비의 ' + pctOfFood + '%)입니다.';

    renderMonthReport(rep);
  }

  // ─────────────────────────────────────────────
  // 렌더: 내일 발주 탭
  // ─────────────────────────────────────────────
  function renderOrder(now) {
    const nowD = now || new Date();
    const tomorrow = addDays(startOfDay(nowD), 1);
    const costRatio = clamp(state.shop.costRatio, 0.05, 0.95);
    const z = invNorm(1 - costRatio);
    $('#order-date').textContent = '내일(' + WEEKDAYS[tomorrow.getDay()] + '요일) 발주 추천';

    const rows = state.items.map((it) => ({ it, r: recommendOrder(state, it, nowD) }));
    rows.sort((a, b) => (b.r.savedWon - a.r.savedWon) || (Number(b.r.hasData) - Number(a.r.hasData)));

    const cutting = rows.filter((x) => x.r.savedQty > 0);
    const totalSave = cutting.reduce((a, x) => a + x.r.savedWon, 0);
    $('#order-total-save').textContent = won(totalSave) + ' 절약';
    $('#order-summary-note').textContent =
      cutting.length + '개 품목은 덜 준비해도 됩니다 · 지수평활 α=' + ALPHA + ' × 요일 계수 + 뉴스벤더 z=' + z.toFixed(2) +
      ' (원가율 ' + Math.round(costRatio * 100) + '% → 임계비율 ' + Math.round((1 - costRatio) * 100) + '%)';

    const list = $('#order-list');
    if (!rows.length) {
      list.innerHTML = '<div class="empty">등록된 품목이 없어요. 기록 탭의 메뉴 관리에서 품목을 추가하세요.</div>';
      return;
    }
    list.innerHTML = rows.map(({ it, r }) => {
      let tag, why, saveText;
      if (!r.hasData) {
        tag = '<span class="order-tag keep">기록 없음</span>';
        why = '최근 14일 기록이 없어 기준 준비량(' + fmtQty(it.prep, it.unit) + ')을 그대로 유지합니다.';
        saveText = '<span class="order-save" style="color:var(--muted)">변동 없음</span>';
      } else if (r.keep) {
        tag = '<span class="order-tag keep">유지</span>';
        why = '예측 폐기 ' + fmtQty(r.wHat, it.unit) + ' ≤ 안전 여유 ' + fmtQty(r.safety, it.unit) +
          ' (σ ' + fmtQty(r.sigma, it.unit) + ' × z ' + r.z.toFixed(2) + ') → 지금 준비량을 유지하세요.';
        saveText = '<span class="order-save" style="color:var(--muted)">변동 없음</span>';
      } else {
        tag = '<span class="order-tag">−' + esc(fmtQty(r.savedQty, it.unit)) + '</span>';
        why = '최근 14일 지수평활 수준 ' + fmtQty(r.level, it.unit) + ' × 내일(' + WEEKDAYS[r.tomorrowWeekday] + ') 요일계수 ' +
          r.weekdayCoeff.toFixed(2) + ' = 예측 폐기 ' + fmtQty(r.wHat, it.unit) + ' · 안전 여유 ' +
          fmtQty(r.safety, it.unit) + ' (σ ' + fmtQty(r.sigma, it.unit) + ' × z ' + r.z.toFixed(2) + ')';
        saveText = '<span class="order-save">+' + esc(won(r.savedWon)) + '</span>';
      }
      return '<div class="order-card" data-item-id="' + esc(it.id) + '">' +
        '<div class="order-head"><span class="order-name">' + esc(it.name) + '</span>' + tag + '</div>' +
        '<div class="order-numbers">' +
          '<span class="order-old">기존 ' + esc(fmtQty(it.prep, it.unit)) + '</span>' +
          '<span class="order-arrow">→</span>' +
          '<span class="order-new">추천 ' + esc(fmtQty(r.recommended, it.unit)) + '</span>' +
          saveText +
        '</div>' +
        '<div class="order-why">' + esc(why).replace('&lt;', '≤') + '</div>' +
        '<div class="order-foot"><button type="button" class="order-edit" data-edit-prep="' + esc(it.id) + '">기준 준비량 수정</button></div>' +
      '</div>';
    }).join('');
  }

  // ─────────────────────────────────────────────
  // 렌더: 근거·설정 탭
  // ─────────────────────────────────────────────
  function linkHtml(url, label) {
    return '<a class="ref-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">' + esc(label || '원문 보기') + ' ↗</a>';
  }

  function renderStaticRefs() {
    $('#formula-list').innerHTML = FORMULAS.map((f) =>
      '<div class="formula"><div class="name">' + esc(f.name) + '</div><div class="expr">' + esc(f.expr) + '</div><div class="desc">' + esc(f.desc) + '</div></div>'
    ).join('');

    $('#paper-list').innerHTML = PAPERS.map((p) =>
      '<div class="ref-item">' +
        '<div class="ref-title">' + esc(p.title) + '</div>' +
        '<div class="ref-meta">' + esc(p.meta) + '</div>' +
        '<div class="ref-finding">' + p.finding + '</div>' +
        linkHtml(p.link, p.linkLabel) +
        (p.link2 ? ' · ' + linkHtml(p.link2, p.linkLabel2) : '') +
      '</div>'
    ).join('');

    $('#repo-list').innerHTML = REPOS.map((r) =>
      '<div class="ref-item">' +
        '<div class="ref-title">' + esc(r.title) + '</div>' +
        '<div class="ref-meta">' + esc(r.meta) + '</div>' +
        '<div class="ref-finding">' + esc(r.finding) + '</div>' +
        linkHtml(r.link, 'GitHub 저장소') +
      '</div>'
    ).join('');
  }

  function renderSettingsForm() {
    if (!state) return;
    const nameEl = $('#shop-name');
    if (nameEl) nameEl.value = state.shop.name || '';
    const cr = $('#cost-ratio');
    if (cr) cr.value = String(Math.round(state.shop.costRatio * 100));
    const mfc = $('#monthly-food-cost');
    if (mfc) mfc.value = state.shop.monthlyFoodCost > 0 ? String(state.shop.monthlyFoodCost) : '';
    const st = $('#data-status');
    if (st) st.textContent = state.isDemo ? '예시 데이터' : ('실측 기록 ' + state.logs.length + '건');
    const rem = normalizeReminders(state.reminders);
    const rc = $('#remind-close');
    if (rc) rc.value = rem.closeTime;
    const rm = $('#remind-morning');
    if (rm) rm.value = rem.morningTime;
    refreshNotifyUI();
  }

  function renderAll(now) {
    const nowD = now || new Date();
    const rep = calcReport(state, nowD);
    renderPresetChips();
    renderReasonChips();
    renderItems();
    renderRecent();
    renderSummary(rep);
    renderReport(rep);
    renderOrder(nowD);
    renderSettingsForm();
  }

  // ─────────────────────────────────────────────
  // 동작: 기록 추가/삭제, 업종 전환
  // ─────────────────────────────────────────────
  function addLog(itemId, qty, reason) {
    const item = state.items.find((i) => i.id === itemId);
    if (!item) return;
    const q = Number(qty);
    if (!(q > 0)) { showToast('0보다 큰 수량을 입력하세요.'); return; }
    pushUndo();
    let clearedDemo = false;
    if (state.isDemo) {
      state.logs = [];
      state.isDemo = false;
      clearedDemo = true;
    }
    const qtyR = roundQty(q);
    const cost = Math.max(0, Math.round(qtyR * item.unitCost));
    state.logs.push({
      id: uid(),
      ts: Date.now(),
      itemId: item.id,
      name: item.name,
      qty: qtyR,
      unit: item.unit,
      cost,
      reason: reason || selectedReason
    });
    saveState();
    renderAll();
    showToast(
      item.name + ' ' + fmtQty(qtyR, item.unit) + ' · ' + won(cost) + ' 기록' + (clearedDemo ? ' (예시 데이터 지움)' : ''),
      { undo: true }
    );
  }

  function deleteLog(logId) {
    const idx = state.logs.findIndex((l) => l.id === logId);
    if (idx < 0) return;
    pushUndo();
    const removed = state.logs.splice(idx, 1)[0];
    saveState();
    renderAll();
    showToast(removed.name + ' ' + fmtQty(removed.qty, removed.unit) + ' 기록 삭제', { undo: true });
  }

  function switchPreset(key) {
    if (!PRESETS[key] || key === state.shop.preset) return;
    pushUndo();
    const items = clone(PRESETS[key].items);
    state.shop.preset = key;
    state.items = items;
    state.logs = generateDemoLogs(items, key, new Date());
    state.isDemo = true;
    saveState();
    renderAll();
    showToast(PRESETS[key].label + ' 세팅으로 바뀌었습니다 (예시 데이터)', { undo: true });
  }

  function requestPreset(key) {
    if (!PRESETS[key] || key === state.shop.preset) return;
    if (!state.isDemo && state.logs.length > 0) {
      openConfirm({
        title: '업종을 바꿀까요?',
        text: '업종을 바꾸면 대표 메뉴와 예시 데이터가 새 업종으로 세팅됩니다. 지금 기록 ' + state.logs.length + '건은 삭제됩니다.',
        okLabel: '바꾸기',
        onOk: () => switchPreset(key)
      });
    } else {
      switchPreset(key);
    }
  }

  // ─────────────────────────────────────────────
  // 모달
  // ─────────────────────────────────────────────
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('open');
  }
  function closeAllModals() {
    $$('.modal-backdrop.open').forEach((m) => m.classList.remove('open'));
  }

  function openConfirm(opts) {
    modalConfirmHandler = opts.onOk || null;
    $('#confirm-title').textContent = opts.title || '확인';
    $('#confirm-text').textContent = opts.text || '';
    $('#btn-confirm-ok').textContent = opts.okLabel || '확인';
    openModal('modal-confirm');
  }

  // 직접 입력 모달
  function openDirectModal() {
    const sel = $('#direct-item');
    sel.innerHTML = state.items.map((it) =>
      '<option value="' + esc(it.id) + '">' + esc(it.name) + ' (' + esc(unitPriceText(it)) + ')</option>'
    ).join('');
    const rsel = $('#direct-reason');
    rsel.innerHTML = REASONS.map((r) => '<option value="' + esc(r) + '"' + (r === selectedReason ? ' selected' : '') + '>' + esc(r) + '</option>').join('');
    $('#direct-qty').value = '';
    updateDirectUnit();
    updateDirectPreview();
    openModal('modal-direct');
    setTimeout(() => { const q = $('#direct-qty'); if (q) q.focus(); }, 50);
  }
  function updateDirectUnit() {
    const it = state.items.find((i) => i.id === $('#direct-item').value) || state.items[0];
    if (!it) return;
    $('#direct-unit').textContent = '(' + (it.unit === 'g' ? 'g' : it.unit) + ')';
    const q = $('#direct-qty');
    if (q) q.placeholder = it.unit === 'g' ? '예: 300' : '예: 1.5';
  }
  function updateDirectPreview() {
    const it = state.items.find((i) => i.id === $('#direct-item').value);
    const q = parseFloat($('#direct-qty').value);
    const el = $('#direct-preview');
    if (!it || !(q > 0)) {
      el.textContent = '수량을 입력하면 버린 원가가 계산됩니다.';
      return;
    }
    el.innerHTML = '<b>' + esc(fmtQty(q, it.unit)) + ' × ' + esc(unitPriceText(it)) + ' = ' + esc(won(q * it.unitCost)) + '</b>이 버린 원가로 기록됩니다.';
  }
  function saveDirect() {
    const itemId = $('#direct-item').value;
    const q = parseFloat($('#direct-qty').value);
    const reason = $('#direct-reason').value;
    if (!(q > 0)) { showToast('버린 양을 0보다 크게 입력하세요.'); return; }
    closeAllModals();
    addLog(itemId, q, reason);
  }

  // 메뉴 관리 모달
  function renderMenuRows() {
    const el = $('#menu-rows');
    if (!menuDraft.length) {
      el.innerHTML = '<div class="empty">품목이 없습니다. 아래에서 새 품목을 추가하세요.</div>';
      return;
    }
    el.innerHTML = menuDraft.map((it, i) =>
      '<div class="menu-row" data-idx="' + i + '">' +
        '<input type="text" data-mfield="name" value="' + esc(it.name) + '" aria-label="품목명" maxlength="24">' +
        '<input type="number" data-mfield="unitCost" value="' + esc(it.unitCost) + '" aria-label="단위당 원가" min="1" step="any" inputmode="decimal">' +
        '<input type="number" data-mfield="prep" value="' + esc(it.prep) + '" aria-label="기준 준비량" min="0" step="any" inputmode="decimal">' +
        '<button type="button" class="del" data-menu-del="' + i + '" aria-label="' + esc(it.name) + ' 삭제">✕</button>' +
      '</div>'
    ).join('');
  }
  function readMenuInputs() {
    if (!menuDraft) return;
    $$('#menu-rows .menu-row').forEach((row) => {
      const i = Number(row.dataset.idx);
      if (!menuDraft[i]) return;
      const n = $('[data-mfield="name"]', row).value.trim();
      const c = parseFloat($('[data-mfield="unitCost"]', row).value);
      const p = parseFloat($('[data-mfield="prep"]', row).value);
      menuDraft[i].name = n;
      menuDraft[i].unitCost = isNaN(c) ? 0 : c;
      menuDraft[i].prep = isNaN(p) ? 0 : p;
    });
  }
  function openMenuModal() {
    menuDraft = clone(state.items);
    $('#new-name').value = '';
    $('#new-cost').value = '';
    $('#new-prep').value = '';
    $('#new-unit').value = '인분';
    updateNewUnitHint();
    renderMenuRows();
    openModal('modal-menu');
  }
  function updateNewUnitHint() {
    const u = $('#new-unit').value;
    $('#new-cost').placeholder = u === 'g' ? 'g당 (예: 7)' : u + '당 (예: 1800)';
    $('#new-unit-hint').textContent = '(' + u + '/일)';
  }
  function addMenuItem() {
    readMenuInputs();
    const name = $('#new-name').value.trim();
    const unit = $('#new-unit').value;
    const cost = parseFloat($('#new-cost').value);
    const prep = parseFloat($('#new-prep').value);
    if (!name) { showToast('새 품목 이름을 입력하세요.'); return; }
    if (!(cost > 0)) { showToast('단위당 원가를 0보다 크게 입력하세요.'); return; }
    if (!(prep >= 0)) { showToast('기준 준비량을 0 이상으로 입력하세요.'); return; }
    menuDraft.push({
      id: 'it-' + uid(),
      name,
      unit,
      unitCost: cost,
      prep: prep,
      waste: 0.07
    });
    $('#new-name').value = '';
    $('#new-cost').value = '';
    $('#new-prep').value = '';
    renderMenuRows();
  }
  function saveMenu() {
    readMenuInputs();
    if (!menuDraft.length) { showToast('품목이 최소 1개는 있어야 합니다.'); return; }
    for (const it of menuDraft) {
      if (!it.name) { showToast('비어 있는 품목명이 있습니다.'); return; }
      if (!(it.unitCost > 0)) { showToast(it.name + '의 단위당 원가를 0보다 크게 입력하세요.'); return; }
      if (!(it.prep >= 0)) { showToast(it.name + '의 기준 준비량을 0 이상으로 입력하세요.'); return; }
    }
    pushUndo();
    state.items = menuDraft.map((it) => ({ id: it.id, name: it.name, unit: it.unit, unitCost: it.unitCost, prep: it.prep, waste: it.waste == null ? 0.07 : it.waste }));
    menuDraft = null;
    saveState();
    closeAllModals();
    renderAll();
    showToast('메뉴·원가·기준 준비량이 저장되었습니다.', { undo: true });
  }

  // 기준 준비량 수정 모달
  function openPrepModal(itemId) {
    const it = state.items.find((i) => i.id === itemId);
    if (!it) return;
    prepEditId = itemId;
    $('#prep-item-name').value = it.name;
    $('#prep-unit').textContent = '(' + it.unit + ')';
    $('#prep-input').value = String(it.prep);
    openModal('modal-prep');
  }
  function savePrep() {
    const it = state.items.find((i) => i.id === prepEditId);
    if (!it) return;
    const v = parseFloat($('#prep-input').value);
    if (!(v >= 0)) { showToast('기준 준비량을 0 이상으로 입력하세요.'); return; }
    pushUndo();
    it.prep = v;
    saveState();
    closeAllModals();
    renderAll();
    showToast(it.name + ' 기준 준비량을 ' + fmtQty(v, it.unit) + '(으)로 수정했습니다.', { undo: true });
  }

  // ─────────────────────────────────────────────
  // 설정 저장 · 백업 · 복원 · 내보내기
  // ─────────────────────────────────────────────
  function saveSettings() {
    const name = $('#shop-name').value.trim().slice(0, 40);
    const crPct = parseFloat($('#cost-ratio').value);
    const mfcRaw = $('#monthly-food-cost').value.trim();
    const mfc = mfcRaw === '' ? 0 : parseFloat(mfcRaw);
    if (!(crPct >= 10 && crPct <= 80)) { showToast('원가율은 10~80 사이로 입력하세요.'); return; }
    if (mfcRaw !== '' && !(mfc >= 0)) { showToast('월 식재료비는 0 이상으로 입력하세요.'); return; }
    state.shop.name = name;
    state.shop.costRatio = crPct / 100;
    state.shop.monthlyFoodCost = mfc || 0;
    saveState();
    renderAll();
    showToast('설정이 저장되었습니다.');
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 800);
  }
  function csvCell(v) {
    const s = String(v == null ? '' : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportCsv() {
    const header = ['날짜', '시각', '품목', '수량', '단위', '폐기원가(원)', '사유'];
    const rows = state.logs.slice().sort((a, b) => a.ts - b.ts).map((l) => {
      const d = new Date(l.ts);
      const date = ymd(d);
      const time = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      return [date, time, l.name, l.qty, l.unit, l.cost, l.reason];
    });
    const csv = '\ufeff' + [header].concat(rows).map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'zerokitchen-logs-' + ymd(new Date()) + '.csv');
    showToast('CSV 파일을 내보냈습니다 (기록 ' + rows.length + '건).');
  }
  function exportBackup() {
    const payload = { app: 'zerokitchen', version: 1, exportedAt: new Date().toISOString(), state };
    downloadBlob(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }), 'zerokitchen-backup-' + ymd(new Date()) + '.json');
    showToast('JSON 백업 파일을 내보냈습니다.');
  }
  function restoreBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        const s = data && data.app === 'zerokitchen' ? data.state : data;
        if (!s || !Array.isArray(s.items) || !Array.isArray(s.logs) || !s.shop) throw new Error('bad shape');
        pushUndo();
        const base = freshState(s.shop.preset || 'baekban');
        state = {
          v: 1,
          shop: {
            name: String(s.shop.name || '').slice(0, 40),
            preset: PRESETS[s.shop.preset] ? s.shop.preset : 'baekban',
            costRatio: clamp(Number(s.shop.costRatio) || 0.4, 0.1, 0.8),
            monthlyFoodCost: Math.max(0, Number(s.shop.monthlyFoodCost) || 0)
          },
          items: s.items.filter((it) => it && it.id && it.name).map((it) => ({
            id: String(it.id),
            name: String(it.name).slice(0, 24),
            unit: ['인분', 'g', '개', '조각', '잔'].indexOf(it.unit) >= 0 ? it.unit : '개',
            unitCost: Math.max(0, Number(it.unitCost) || 0),
            prep: Math.max(0, Number(it.prep) || 0),
            waste: it.waste == null ? 0.07 : Number(it.waste)
          })),
          logs: s.logs.filter((l) => l && l.ts && l.name).map((l) => ({
            id: String(l.id || uid()),
            ts: Number(l.ts),
            itemId: String(l.itemId || ''),
            name: String(l.name).slice(0, 24),
            qty: Math.max(0, Number(l.qty) || 0),
            unit: String(l.unit || '개'),
            cost: Math.max(0, Number(l.cost) || 0),
            reason: REASONS.indexOf(l.reason) >= 0 ? l.reason : '조리과다'
          })),
          isDemo: false,
          savingsTarget: [0.2, 0.35, 0.5].indexOf(Number(s.savingsTarget)) >= 0 ? Number(s.savingsTarget) : 0.35,
          reminders: normalizeReminders(s.reminders),
          createdAt: Date.now()
        };
        if (!state.items.length) state.items = base.items;
        saveState();
        renderAll();
        showToast('백업을 복원했습니다 (기록 ' + state.logs.length + '건).', { undo: true });
      } catch (e) {
        showToast('백업 파일을 읽지 못했습니다. 제로키친에서 내보낸 JSON인지 확인하세요.');
      }
    };
    reader.readAsText(file);
  }

  function reloadDemo() {
    pushUndo();
    const key = state.shop.preset || 'baekban';
    state.items = clone(PRESETS[key].items);
    state.logs = generateDemoLogs(state.items, key, new Date());
    state.isDemo = true;
    saveState();
    renderAll();
    showToast(PRESETS[key].label + ' 예시 데이터를 불러왔습니다.', { undo: true });
  }
  function clearAll() {
    openConfirm({
      title: '모든 기록을 지울까요?',
      text: '지금 기록 ' + state.logs.length + '건이 모두 삭제됩니다. 메뉴·설정은 그대로 남습니다.',
      okLabel: '지우기',
      onOk: () => {
        pushUndo();
        state.logs = [];
        state.isDemo = false;
        saveState();
        renderAll();
        showToast('모든 기록을 지웠습니다.', { undo: true });
      }
    });
  }

  // ─────────────────────────────────────────────
  // 탭 전환
  // ─────────────────────────────────────────────
  function switchTab(tab) {
    if (['log', 'report', 'order', 'settings'].indexOf(tab) < 0) return;
    currentTab = tab;
    $$('.tab-panel').forEach((p) => p.classList.toggle('active', p.id === 'tab-' + tab));
    $$('[data-tab]').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    if (tab === 'settings') renderSettingsForm();
    window.scrollTo(0, 0);
  }

  // ─────────────────────────────────────────────
  // 공통 상태줄 · 묶음 기록 추가
  // ─────────────────────────────────────────────
  function setStatusLine(id, kind, text) {
    const el = $('#' + id);
    if (!el) return;
    if (!text) { el.hidden = true; el.textContent = ''; el.className = 'ai-status'; return; }
    el.hidden = false;
    el.className = 'ai-status' + (kind ? ' ' + kind : '');
    el.textContent = text;
  }
  function camSetStatus(kind, text) { setStatusLine('cam-status', kind, text); }
  function voiceSetStatus(kind, text) { setStatusLine('voice-status', kind, text); }

  function addLogsBatch(entries, label) {
    const valid = [];
    (entries || []).forEach((en) => {
      const it = state.items.find((i) => i.id === en.itemId);
      const q = Number(en.qty);
      if (!it || !(q > 0)) return;
      const reason = REASONS.indexOf(en.reason) >= 0 ? en.reason : selectedReason;
      valid.push({ it: it, qty: roundQty(q), reason: reason });
    });
    if (!valid.length) { showToast('기록할 항목이 없습니다. 메뉴를 고르고 수량을 0보다 크게 입력하세요.'); return 0; }
    pushUndo();
    let clearedDemo = false;
    if (state.isDemo) { state.logs = []; state.isDemo = false; clearedDemo = true; }
    const now = Date.now();
    valid.forEach((v, i) => {
      state.logs.push({
        id: uid(),
        ts: now + i,
        itemId: v.it.id,
        name: v.it.name,
        qty: v.qty,
        unit: v.it.unit,
        cost: Math.max(0, Math.round(v.qty * v.it.unitCost)),
        reason: v.reason
      });
    });
    saveState();
    renderAll();
    showToast(valid.length + '건 기록' + (label ? ' (' + label + ')' : '') + (clearedDemo ? ' · 예시 데이터 지움' : ''), { undo: true });
    return valid.length;
  }

  // ─────────────────────────────────────────────
  // 자동 기록 ① 카메라 AI (Gemini Vision, 선택 키)
  // ─────────────────────────────────────────────
  const GEMINI_KEY_LS = 'zerokitchen_gemini_key';
  const AI_MODELS = [
    { id: 'gemini-3.5-flash-lite', label: 'GEMINI 3.5 FLASH-LITE' },
    { id: 'gemini-3.5-flash', label: 'GEMINI 3.5 FLASH' },
    { id: 'gemini-2.5-flash', label: 'GEMINI 2.5 FLASH' },
    { id: 'gemini-2.0-flash', label: 'GEMINI 2.0 FLASH' }
  ];
  const AI_SCHEMA = {
    type: 'OBJECT',
    properties: {
      items: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            name: { type: 'STRING' },
            menu_match: { type: 'STRING' },
            qty: { type: 'NUMBER' },
            confidence: { type: 'INTEGER' },
            reason: { type: 'STRING', enum: REASONS.slice() },
            note: { type: 'STRING' }
          },
          required: ['name', 'menu_match', 'qty', 'confidence', 'reason', 'note']
        }
      },
      summary: { type: 'STRING' }
    },
    required: ['items', 'summary']
  };

  let camPhotoData = null;   // { mime, b64, dataUrl, name, demo }
  let camPhotoRows = [];     // 사진 AI가 찾은 행
  let camVoiceRows = [];     // 교차 확인용 음성·문장 행
  let camRows = [];          // 화면에 보이는 합친(교차 비교) 확인 행
  let camBusy = false;
  let camResultMeta = null;  // { demo, modelLabel, modelId, summary }

  function getGeminiKey() {
    try { return (localStorage.getItem(GEMINI_KEY_LS) || '').trim(); } catch (e) { return ''; }
  }
  function setGeminiKey(raw) {
    const k = String(raw || '').trim();
    if (!k) { showToast('Gemini API 키를 입력해 주세요.'); return false; }
    if (k.length < 20) { showToast('Gemini API 키가 너무 짧습니다. Google AI Studio에서 받은 키를 붙여넣어 주세요.'); return false; }
    try { localStorage.setItem(GEMINI_KEY_LS, k); } catch (e) { showToast('브라우저 저장 공간이 부족해 키를 저장하지 못했습니다.'); return false; }
    refreshKeyUI();
    showToast('Gemini API 키를 이 브라우저에만 저장했습니다.');
    return true;
  }
  function clearGeminiKey() {
    try { localStorage.removeItem(GEMINI_KEY_LS); } catch (e) {}
    refreshKeyUI();
    showToast('저장된 Gemini API 키를 지웠습니다.');
  }

  function refreshKeyUI() {
    const has = !!getGeminiKey();
    const st = $('#key-status');
    if (st) {
      st.textContent = has ? '🔑 키 저장됨 — 이 브라우저에만 보관 중 (서버로 보내지 않음)' : '저장된 키 없음';
      st.classList.toggle('off', !has);
    }
    const camSt = $('#cam-key-status');
    if (camSt) {
      camSt.textContent = has ? '🔑 Gemini 키 저장됨 (이 브라우저에만)' : '🔑 저장된 Gemini 키 없음 — 키가 없으면 예시(데모)로만 체험할 수 있어요';
    }
    const setSt = $('#settings-key-status');
    if (setSt) setSt.textContent = has ? '키 저장됨 · 이 브라우저에만 보관' : '키 없음 — 선택 사항';
    const input = $('#gemini-key-input');
    if (input) {
      input.value = '';
      input.placeholder = has ? '저장됨 — 바꾸려면 새 키를 붙여넣으세요' : 'AIza… (무료 Gemini API 키)';
    }
    const btnAnalyze = $('#btn-cam-analyze');
    if (btnAnalyze && !camBusy) btnAnalyze.disabled = !(has && camPhotoData && !camPhotoData.demo);
  }

  function aiErrorFor(status, data) {
    const serverMsg = (data && data.error && data.error.message) || '';
    let e;
    if (status === 401 || status === 403) {
      e = new Error('API 키가 올바르지 않거나 이 키로는 Gemini API를 쓸 수 없습니다. [⚙️ API 키 설정]에서 키를 확인해 주세요.');
    } else if (status === 400) {
      e = new Error('Gemini 요청이 거절되었습니다(400). ' + String(serverMsg || 'API 키와 모델 설정을 확인해 주세요.').slice(0, 110));
    } else if (status === 429) {
      e = new Error('요청 한도를 넘었습니다(무료 할당량 초과). 잠시 후 다시 시도하거나, 키 없이 되는 [🎙️ 말로 자동 기록]을 이용해 주세요.');
    } else if (status === 503) {
      e = new Error('Gemini 서버가 일시적으로 혼잡합니다(503). 잠시 후 다시 시도해 주세요.');
    } else if (status === 404) {
      e = new Error('사용할 수 있는 Gemini 모델을 찾지 못했습니다(404). 잠시 후 다시 시도해 주세요.');
    } else {
      e = new Error('AI 호출 실패 (' + status + '): ' + String(serverMsg || ('HTTP ' + status)).slice(0, 140));
    }
    e.status = status;
    e.serverMsg = serverMsg;
    e.userFacing = true;
    return e;
  }

  /* 이 모델을 더 쓸 수 없거나(404·모델 종료 400) 서버가 바쁘면(429·503) 다음 모델로 넘어간다 */
  function aiShouldTryNext(status, data) {
    if (status === 404 || status === 429 || status === 503) return true;
    if (status === 400) {
      const m = String((data && data.error && data.error.message) || '').toLowerCase();
      return /(no longer available|not found|does not exist|not supported|unsupported|deprecated|not available|invalid model)/.test(m);
    }
    return false;
  }

  function extractJson(text) {
    if (!text) return null;
    const t = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    try { return JSON.parse(t); } catch (e) {}
    const s = t.indexOf('{'), e = t.lastIndexOf('}');
    if (s >= 0 && e > s) {
      try { return JSON.parse(t.slice(s, e + 1)); } catch (e2) {}
    }
    return null;
  }

  function buildCameraPrompt() {
    const menu = state.items.map((it) => it.name + '(' + it.unit + ')').join(', ');
    return [
      '당신은 음식점 주방의 음식물 쓰레기 기록을 돕는 비전 분석 도우미입니다.',
      '사진에 보이는 음식·식재료 중 버리려는(남은) 것을 찾아 현재 가게 메뉴와 맞춰 주세요.',
      '현재 가게 메뉴 목록(이름(단위)): ' + menu,
      '규칙:',
      '- 사진에서 확실히 보이는 것만 적으세요. 보이지 않으면 items를 빈 배열로 두세요.',
      '- menu_match에는 위 메뉴 목록 중 가장 비슷한 메뉴 이름을 그대로 쓰고, 해당 메뉴가 없으면 빈 문자열("")로 두세요.',
      '- name에는 사진 속 음식·식재료 이름을 한국어로 적으세요.',
      '- qty는 메뉴 단위(인분·개·잔·조각·g) 기준으로 남아 있는 양을 추정하세요(예: 0.5, 1, 1.5, 2, 500). 저울이 없으니 정확한 무게보다 비율·인분 추정치로 적으세요.',
      '- reason은 조리과다·유통기한·고객잔반·손질로스 중 가장 알맞은 하나만 고르세요.',
      '- confidence는 0~100 정수로 인식 확신도를 적으세요.',
      '- note에는 판단 근거를 한국어 20자 이내로 적으세요.',
      '반드시 아래 키만 가진 JSON 객체 하나만 출력하세요(설명 문장·코드 블록 금지):',
      '{"items":[{"name":"음식 이름","menu_match":"메뉴 목록 이름 또는 빈 문자열","qty":1,"confidence":80,"reason":"조리과다","note":"짧은 근거"}],"summary":"한 줄 요약"}'
    ].join('\n');
  }

  function compressImageFile(file, maxSide, quality) {
    return new Promise((resolve, reject) => {
      let url;
      try { url = URL.createObjectURL(file); } catch (e) { reject(e); return; }
      const img = new Image();
      img.onload = () => {
        try {
          const w0 = img.naturalWidth || img.width || 800;
          const h0 = img.naturalHeight || img.height || 600;
          const scale = Math.min(1, maxSide / Math.max(w0, h0));
          const w = Math.max(1, Math.round(w0 * scale));
          const h = Math.max(1, Math.round(h0 * scale));
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          const ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          const dataUrl = c.toDataURL('image/jpeg', quality || 0.82);
          try { URL.revokeObjectURL(url); } catch (e2) {}
          resolve({ mime: 'image/jpeg', b64: dataUrl.split(',')[1], dataUrl: dataUrl, width: w, height: h });
        } catch (e) {
          try { URL.revokeObjectURL(url); } catch (e2) {}
          reject(e);
        }
      };
      img.onerror = () => { try { URL.revokeObjectURL(url); } catch (e2) {} reject(new Error('decode failed')); };
      img.src = url;
    });
  }

  function demoPhotoDataUrl() {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 420">' +
      '<rect width="640" height="420" fill="#EEF1EC"/>' +
      '<rect x="0" y="300" width="640" height="120" fill="#D9DFD7"/>' +
      '<ellipse cx="320" cy="250" rx="210" ry="70" fill="#FFFFFF" stroke="#C9D2C8" stroke-width="6"/>' +
      '<ellipse cx="250" cy="232" rx="70" ry="34" fill="#C2410C" opacity="0.85"/>' +
      '<ellipse cx="362" cy="224" rx="60" ry="30" fill="#14532D" opacity="0.8"/>' +
      '<ellipse cx="315" cy="264" rx="46" ry="20" fill="#D97706" opacity="0.8"/>' +
      '<text x="320" y="64" text-anchor="middle" font-family="sans-serif" font-size="30" font-weight="700" fill="#14532D">예시 사진 (데모 · 실제 AI 아님)</text>' +
      '<text x="320" y="100" text-anchor="middle" font-family="sans-serif" font-size="19" fill="#6A756D">손으로 그린 예시 그림입니다</text>' +
      '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  function renderCamPreview() {
    const el = $('#cam-preview');
    if (!el) return;
    if (!camPhotoData) {
      el.innerHTML = '<span class="cam-ph">📷 사진을 찍거나 골라 주세요<br><small>찍은 사진은 최대 1024px JPEG로 줄여 인식에만 씁니다</small></span>';
      return;
    }
    el.innerHTML = '<img alt="선택한 사진 미리보기" src="' + esc(camPhotoData.dataUrl) + '"><span class="cam-tag">' + esc(camPhotoData.demo ? '예시 사진(데모)' : (camPhotoData.name || '사진')) + '</span>';
  }

  function handleCameraFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(file.name || '')) {
      camSetStatus('err', '이미지 파일만 올릴 수 있습니다.');
      return;
    }
    camSetStatus('busy', '사진을 준비하는 중…');
    compressImageFile(file, 1024, 0.82).then((r) => {
      camPhotoData = { mime: r.mime, b64: r.b64, dataUrl: r.dataUrl, name: file.name || '사진', demo: false };
      camRows = [];
      camResultMeta = null;
      renderCamPreview();
      renderReview('cam-review', camRows, 'camera');
      updateCamConfirm();
      camSetStatus('', '');
      refreshKeyUI();
      if (!getGeminiKey()) {
        camSetStatus('warn', '사진을 준비했습니다. AI로 인식하려면 무료 Gemini API 키가 필요합니다. [⚙️ API 키 설정]에서 키를 넣거나 [🧪 예시 사진으로 인식 체험]으로 흐름을 볼 수 있어요.');
      } else {
        camSetStatus('ok', '사진 준비 완료 (' + r.width + '×' + r.height + 'px JPEG로 축소). [🤖 AI로 인식하기]를 누르세요.');
      }
    }).catch(() => {
      camSetStatus('err', '사진을 읽지 못했습니다. 다른 이미지 파일로 시도해 주세요.');
    });
  }

  function matchMenuItem(name) {
    const compact = (s) => String(s || '').replace(/[\s·・()（）]/g, '').toLowerCase();
    const cn = compact(name);
    if (!cn) return null;
    let hit = state.items.find((it) => compact(it.name) === cn);
    if (hit) return hit;
    hit = state.items.find((it) => {
      const c = compact(it.name);
      return c && (c.indexOf(cn) >= 0 || cn.indexOf(c) >= 0);
    });
    if (hit) return hit;
    if (cn.length >= 2) {
      hit = state.items.find((it) => compact(it.name).indexOf(cn.slice(0, 2)) === 0);
      if (hit) return hit;
    }
    return null;
  }

  function sanitizeCameraQty(rawQty, unit) {
    let q = Number(rawQty);
    if (!isFinite(q) || q <= 0) q = unit === 'g' ? 250 : 1;
    q = clamp(q, 0.01, 9999);
    return roundQty(q);
  }

  function applyCameraResult(json, model, isDemo) {
    camBusy = false;
    const demoBtn = $('#btn-cam-demo');
    if (demoBtn) demoBtn.disabled = false;
    const list = (json && Array.isArray(json.items) ? json.items : []).slice(0, 12);
    const rows = [];
    list.forEach((r) => {
      const spoken = String((r && r.name) || '').trim().slice(0, 24);
      const mm = String((r && r.menu_match) || '').trim();
      const it = matchMenuItem(mm) || matchMenuItem(spoken);
      const reason = REASONS.indexOf(String(r && r.reason)) >= 0 ? String(r.reason) : '조리과다';
      const conf = clamp(Math.round(Number(r && r.confidence) || 0), 0, 100);
      const note = String((r && r.note) || '').trim().slice(0, 60);
      rows.push({
        rid: uid(),
        checked: true,
        itemId: it ? it.id : '',
        spokenName: spoken || (it ? it.name : '알 수 없음'),
        qty: sanitizeCameraQty(r && r.qty, it ? it.unit : '인분'),
        reason: reason,
        confidence: conf,
        note: note
      });
    });
    camPhotoRows = rows;
    camResultMeta = { demo: !!isDemo, modelLabel: model.label, modelId: model.id, summary: String((json && json.summary) || '').slice(0, 140) };
    if (!rows.length) {
      camSetStatus('warn', '🤖 ' + model.label + '가 사진에서 버릴 음식을 찾지 못했습니다. 다른 각도에서 다시 찍어 보거나 [🎙️ 말로 자동 기록]을 이용해 주세요.');
      rebuildCamRows();
      refreshKeyUI();
      return;
    }
    camSetStatus('ok', '🤖 ' + model.label + ' 인식 결과 ' + rows.length + '건 · ' + (camVoiceRows.length ? '아래 음성과 교차 비교했습니다. ' : '아래에서 메뉴·수량·사유를 고친 뒤 ') + '한 번에 저장하세요.');
    rebuildCamRows();
    refreshKeyUI();
  }

  function runCameraDemo() {
    if (camBusy) return;
    camPhotoData = { mime: 'image/svg+xml', b64: '', dataUrl: demoPhotoDataUrl(), name: '예시 사진(데모)', demo: true };
    renderCamPreview();
    const its = state.items;
    const rows = [];
    const defQty = (u) => (u === 'g' ? 250 : 1);
    if (its[0]) {
      rows.push({ rid: uid(), checked: true, itemId: its[0].id, spokenName: its[0].name, qty: defQty(its[0].unit), reason: '조리과다', confidence: 86, note: '접시에 절반가량 남은 모습(예시)' });
    }
    const pick = its[Math.min(4, its.length - 1)];
    if (pick && (!its[0] || pick.id !== its[0].id)) {
      rows.push({ rid: uid(), checked: true, itemId: pick.id, spokenName: pick.name, qty: pick.unit === 'g' ? 150 : 0.5, reason: '유통기한', confidence: 71, note: '포장 상태로 남아 있음(예시)' });
    }
    camPhotoRows = rows;
    camResultMeta = { demo: true, modelLabel: '데모 시뮬레이션', modelId: '', summary: '예시 사진으로 만든 데모 결과입니다.' };
    camSetStatus('warn', '🧪 예시 사진으로 인식 체험을 실행했습니다. 아래 결과는 데모(시뮬레이션)이며 실제 AI 인식이 아닙니다.');
    rebuildCamRows();
    refreshKeyUI();
  }

  function runCameraAI() {
    if (camBusy) return;
    if (!camPhotoData || camPhotoData.demo) { camSetStatus('err', '먼저 사진을 찍거나 선택해 주세요.'); return; }
    const key = getGeminiKey();
    if (!key) {
      camSetStatus('err', 'Gemini API 키가 필요합니다. [⚙️ API 키 설정]에서 무료 키를 넣어 주세요. 키 없이도 [🧪 예시 사진으로 인식 체험]은 바로 됩니다.');
      return;
    }
    camBusy = true;
    const btnAnalyze = $('#btn-cam-analyze');
    const demoBtn = $('#btn-cam-demo');
    if (btnAnalyze) btnAnalyze.disabled = true;
    if (demoBtn) demoBtn.disabled = true;
    camPhotoRows = [];
    camResultMeta = null;
    rebuildCamRows();

    const body = {
      contents: [{ role: 'user', parts: [
        { text: buildCameraPrompt() },
        { inline_data: { mime_type: camPhotoData.mime, data: camPhotoData.b64 } }
      ] }],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: AI_SCHEMA
      }
    };
    const errors = [];
    let idx = 0;
    function attempt() {
      const model = AI_MODELS[idx];
      camSetStatus('busy', '🤖 ' + model.label + '가 사진 속 음식을 읽는 중… (보통 3~8초)');
      return fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model.id + ':generateContent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body)
      }).then((res) => res.json().catch(() => ({})).then((data) => {
        if (res.ok) {
          let text = '';
          try { text = data.candidates[0].content.parts.map((p) => p.text || '').join(''); } catch (e) { text = ''; }
          return { text: text, model: model };
        }
        const err = aiErrorFor(res.status, data);
        errors.push(err);
        if (idx < AI_MODELS.length - 1 && aiShouldTryNext(res.status, data)) { idx += 1; return attempt(); }
        throw err;
      }));
    }
    attempt().then((r) => {
      const json = extractJson(r.text);
      if (!json || !Array.isArray(json.items)) {
        const e = new Error('AI 응답에서 결과를 읽지 못했습니다. 다시 시도해 주세요.');
        e.userFacing = true;
        throw e;
      }
      applyCameraResult(json, r.model, false);
    }).catch((err) => {
      const keyErr = errors.filter((e) => e.status === 401 || e.status === 403)[0];
      const quotaErr = errors.filter((e) => e.status === 429)[0];
      const finalErr = keyErr || quotaErr || err;
      camBusy = false;
      if (demoBtn) demoBtn.disabled = false;
      refreshKeyUI();
      let msg;
      if (finalErr && finalErr.userFacing) msg = finalErr.message;
      else if (navigator.onLine === false) msg = '인터넷에 연결되어 있지 않습니다. 연결 후 다시 시도해 주세요.';
      else if (finalErr && /fetch|network/i.test(String(finalErr.message || ''))) msg = 'Gemini에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.';
      else msg = (finalErr && finalErr.message) ? finalErr.message : 'AI 호출 중 문제가 생겼습니다.';
      camSetStatus('err', '⚠️ ' + msg);
    });
  }

  function resetCameraModal() {
    camPhotoData = null;
    camPhotoRows = [];
    camVoiceRows = [];
    camRows = [];
    camResultMeta = null;
    camBusy = false;
    const cap = $('#cam-capture'); if (cap) cap.value = '';
    const gal = $('#cam-gallery'); if (gal) gal.value = '';
    const cv = $('#cam-voice-text'); if (cv) cv.value = '';
    setStatusLine('cam-voice-status', '', '');
    renderCamPreview();
    renderReview('cam-review', camRows, 'camera');
    updateCamConfirm();
    camSetStatus('', '');
    refreshKeyUI();
  }

  function openCameraModal() {
    resetCameraModal();
    renderVoiceExamples();
    openModal('modal-camera');
    refreshKeyUI();
  }

  // ── 사진 AI + 음성 교차 비교 ─────────────────
  // 같은 메뉴면 ‘일치’ / 수량·사유가 다르면 ‘사진 X vs 음성 Y’로 표시하고
  // 기본값은 말로 말한 음성 쪽을 쓴다(저울 없는 사진 추정보다 정확).
  function mergePhotoVoice(photoRows, voiceRows) {
    const out = [];
    const used = {};
    photoRows.forEach((p) => {
      if (p.itemId) {
        const v = voiceRows.find((x) => x.itemId === p.itemId && !used[x.rid]);
        if (v) {
          used[v.rid] = true;
          const sameQty = Math.abs(Number(p.qty) - Number(v.qty)) < 1e-9;
          const sameReason = p.reason === v.reason;
          const same = sameQty && sameReason;
          out.push({
            rid: uid(),
            checked: p.checked !== false || v.checked !== false,
            itemId: p.itemId,
            spokenName: v.spokenName || p.spokenName,
            qty: v.qty,
            reason: v.reason,
            confidence: p.confidence,
            note: p.note || '',
            source: 'both',
            cross: same ? 'match' : 'diff',
            photoQty: p.qty,
            photoReason: p.reason,
            voiceQty: v.qty,
            voiceReason: v.reason,
            chosen: 'voice',
            unitWarn: v.unitWarn || p.unitWarn || '',
            photoRid: p.rid,
            voiceRid: v.rid
          });
          return;
        }
      }
      out.push(Object.assign({}, p, { source: 'photo', cross: '', photoRid: p.rid, voiceRid: '' }));
    });
    voiceRows.forEach((v) => {
      if (used[v.rid]) return;
      out.push(Object.assign({}, v, { source: 'voice', cross: '', photoRid: '', voiceRid: v.rid }));
    });
    return out;
  }

  function rebuildCamRows() {
    camRows = mergePhotoVoice(camPhotoRows, camVoiceRows);
    renderReview('cam-review', camRows, 'camera');
    updateCamConfirm();
  }

  function parseVoiceCross(text) {
    const s = String(text || '').trim();
    if (!s) { setStatusLine('cam-voice-status', 'warn', '문장을 입력하거나 말해 주세요. 예: “제육볶음 2인분 조리과다”'); return false; }
    const parsed = parseVoice(s, state.items);
    if (!parsed.length) {
      setStatusLine('cam-voice-status', 'err', '문장에서 품목을 찾지 못했습니다. “메뉴 이름 + 수량 + 사유”로 말해 보세요.');
      return false;
    }
    camVoiceRows = buildVoiceRows(parsed);
    rebuildCamRows();
    const miss = camVoiceRows.filter((r) => !r.itemId).length;
    const nMatch = camRows.filter((r) => r.cross === 'match').length;
    const nDiff = camRows.filter((r) => r.cross === 'diff').length;
    const bits = ['🎙️ 음성 ' + camVoiceRows.length + '건 반영'];
    if (nMatch) bits.push('일치 ' + nMatch + '건');
    if (nDiff) bits.push('차이 ' + nDiff + '건(음성 값 기본)');
    if (miss) bits.push('메뉴 미지정 ' + miss + '건');
    setStatusLine('cam-voice-status', miss ? 'warn' : 'ok', bits.join(' · '));
    return true;
  }

  // ─────────────────────────────────────────────
  // 자동 기록 ② 음성·문장 파서 (순수 JS, 키 없음)
  // ─────────────────────────────────────────────
  const COUNTER_WORDS = ['인분', '그릇', '접시', '공기', '개', '잔', '조각', '팩', '봉지', '봉', '포기', '단', '줄', '컵', '덩이', '알', '모', 'kg', '킬로그램', '킬로', '그램', 'g'];
  const COUNTER_PAT = COUNTER_WORDS.slice().sort((a, b) => b.length - a.length).join('|');
  const NATIVE_NUM = { '하나': 1, '한': 1, '둘': 2, '두': 2, '셋': 3, '세': 3, '넷': 4, '네': 4, '다섯': 5, '여섯': 6, '일곱': 7, '여덟': 8, '아홉': 9, '열': 10 };
  const SINO_NUM = { '일': 1, '이': 2, '삼': 3, '사': 4, '오': 5, '육': 6, '칠': 7, '팔': 8, '구': 9, '십': 10 };
  const REASON_SYNONYMS = [
    { reason: '조리과다', words: ['조리과다', '조리 과다', '조리과식', '과다', '과조리', '오버', '너무 많이', '많이 함', '많이함', '많이 만들', '많이만들', '많이 해', '많이해', '초과', '과하게'] },
    { reason: '유통기한', words: ['유통기한', '유통 기한', '유통', '기한', '상함', '상했', '상해', '상한', '지남', '지났', '만료', '변질', '오래 됨', '오래됨', '오래 둠', '오래둠'] },
    { reason: '고객잔반', words: ['고객잔반', '고객 잔반', '잔반', '손님', '남음', '남았', '남아', '남긴', '버림', '버렸', '버려', '버린', '먹다 남', '먹다남', '먹고 남', '식은', '그대로'] },
    { reason: '손질로스', words: ['손질로스', '손질 로스', '손질', '로스', '껍질', '자투리', '뿌리', '꼭지', '다듬', '씨앗', '심지'] }
  ];
  const VOICE_EXAMPLES = [
    '제육볶음 2인분 조리과다',
    '상추 반 팩 유통기한, 공기밥 하나 고객잔반',
    '아메리카노 두 잔 손질로스 김치찌개 1.5인분 남음'
  ];
  const HALF_PAT = '(\\s*(?:반|절반))?';
  const VOICE_QTY_RE = new RegExp(
    '(\\d+(?:\\.\\d+)?)(?:\\s*(' + COUNTER_PAT + '))?' + HALF_PAT +
    '|(하나|둘|셋|넷|다섯|여섯|일곱|여덟|아홉|열)(?:\\s*(' + COUNTER_PAT + '))?' + HALF_PAT +
    '|(한|두|세|네)(?:\\s*(' + COUNTER_PAT + '))' + HALF_PAT +
    '|(일|이|삼|사|오|육|칠|팔|구|십)(?:\\s*(' + COUNTER_PAT + '))' + HALF_PAT +
    '|(절반|반)(?:\\s*(' + COUNTER_PAT + '))?',
    'g'
  );

  function defaultQtyForUnit(unit) { return unit === 'g' ? 250 : 1; }

  function extractQty(text) {
    const s = String(text || '');
    const re = new RegExp(VOICE_QTY_RE.source, 'g');
    let m;
    while ((m = re.exec(s))) {
      const start = m.index;
      const end = m.index + m[0].length;
      if (end <= start) { re.lastIndex = start + 1; continue; }
      let value = 0, counter = '', half = false;
      if (m[1] !== undefined) { value = parseFloat(m[1]); counter = m[2] || ''; half = !!(m[3] && m[3].trim()); }
      else if (m[4] !== undefined) { value = NATIVE_NUM[m[4]] || 0; counter = m[5] || ''; half = !!(m[6] && m[6].trim()); }
      else if (m[7] !== undefined) { value = NATIVE_NUM[m[7]] || 0; counter = m[8] || ''; half = !!(m[9] && m[9].trim()); }
      else if (m[10] !== undefined) { value = SINO_NUM[m[10]] || 0; counter = m[11] || ''; half = !!(m[12] && m[12].trim()); }
      else { value = 0.5; counter = m[14] || ''; half = false; }
      const hasCounter = !!counter;
      const nextCh = end < s.length ? s.charAt(end) : '';
      if (hasCounter && counter === 'g' && /[A-Za-z]/.test(nextCh)) { re.lastIndex = start + 1; continue; }
      if (!hasCounter && nextCh && /[A-Za-z가-힣]/.test(nextCh)) {
        const particleOk = /[이가은는도을를만쯤]/.test(nextCh);
        if (!particleOk) { re.lastIndex = start + 1; continue; }
      }
      const qty = half ? value + 0.5 : value;
      if (!(qty > 0)) { re.lastIndex = start + 1; continue; }
      return { qty: roundQty(qty), counter: counter, index: start, length: end - start };
    }
    return null;
  }

  function extractReason(text) {
    const s = String(text || '');
    let best = null;
    REASON_SYNONYMS.forEach((g) => {
      g.words.forEach((w) => {
        const idx = s.indexOf(w);
        if (idx < 0) return;
        if (!best || idx < best.index || (idx === best.index && w.length > best.length)) {
          best = { reason: g.reason, index: idx, length: w.length, word: w };
        }
      });
    });
    return best;
  }

  function maskRemove(text, spans) {
    const chars = String(text || '').split('');
    spans.forEach((sp) => {
      if (!sp) return;
      for (let i = sp.index; i < sp.index + sp.length && i < chars.length; i++) chars[i] = ' ';
    });
    return chars.join('').replace(/\s+/g, ' ').trim();
  }

  function stripForCompact(s) { return String(s || '').replace(/[\s·・()（）]/g, '').toLowerCase(); }

  function itemAliases(it) {
    const out = [];
    const n = String((it && it.name) || '').trim();
    if (!n) return out;
    out.push(n);
    const noParen = n.replace(/\([^)]*\)/g, '').trim();
    if (noParen && noParen !== n) out.push(noParen);
    return out;
  }

  function findAnchors(items, clause) {
    const orig = String(clause || '');
    let compact = '';
    const map = [];
    for (let i = 0; i < orig.length; i++) {
      const ch = orig.charAt(i);
      if (/[\s·・()（）]/.test(ch)) continue;
      compact += ch.toLowerCase();
      map.push(i);
    }
    const found = [];
    items.forEach((it) => {
      itemAliases(it).forEach((al) => {
        const ca = stripForCompact(al);
        if (!ca) return;
        let from = 0, ci;
        while ((ci = compact.indexOf(ca, from)) >= 0) {
          const s = map[ci], e = map[ci + ca.length - 1] + 1;
          found.push({ item: it, start: s, end: e, len: e - s });
          from = ci + ca.length;
        }
      });
    });
    // 토큰 앞부분 일치(예: "제육" → "제육볶음") — 정확 일치로 덮이지 않은 토큰만
    const tokRe = /[가-힣A-Za-z0-9]+/g;
    let tm;
    while ((tm = tokRe.exec(orig))) {
      const tStart = tm.index, tEnd = tm.index + tm[0].length;
      const tok = stripForCompact(tm[0]);
      if (tok.length < 2) continue;
      if (found.some((f) => f.start < tEnd && f.end > tStart)) continue;
      const cands = [];
      items.forEach((it) => {
        itemAliases(it).forEach((al) => {
          const ca = stripForCompact(al);
          if (ca.length > tok.length && ca.indexOf(tok) === 0) cands.push({ item: it, aliasLen: ca.length });
        });
      });
      if (cands.length) {
        cands.sort((a, b) => a.aliasLen - b.aliasLen);
        found.push({ item: cands[0].item, start: tStart, end: tEnd, len: tEnd - tStart });
      }
    }
    found.sort((a, b) => (a.start - b.start) || (b.len - a.len));
    const out = [];
    found.forEach((f) => {
      if (out.some((o) => f.start < o.end && f.end > o.start)) return;
      out.push(f);
    });
    out.sort((a, b) => a.start - b.start);
    return out;
  }

  function findItemByName(items, name) {
    const cn = stripForCompact(name);
    if (!cn) return null;
    let hit = items.find((it) => stripForCompact(it.name) === cn);
    if (hit) return hit;
    if (cn.length >= 2) {
      hit = items.find((it) => {
        const c = stripForCompact(it.name);
        return c.length >= 2 && (c.indexOf(cn) === 0 || cn.indexOf(c) === 0);
      });
      if (hit) return hit;
      hit = items.find((it) => stripForCompact(it.name).indexOf(cn) >= 0);
    }
    return hit || null;
  }

  const VOICE_FILLERS = ['그리고', '및', '등', '좀', '그냥', '오늘', '아침', '점심', '저녁', '마감', '때', '거', '것', '정도', '쯤', '너무', '약간', '조금', '이거', '저거', '그거', '에', '에서', '있어요', '있음', '남았어요', '버렸어요', '했어요', '했음', '해', '도'];

  function makeVoiceRow(it, spoken, q, rs, raw) {
    const unit = it ? it.unit : '';
    const qty = q ? q.qty : (it ? defaultQtyForUnit(unit) : 1);
    return {
      raw: raw,
      name: it ? it.name : spoken,
      spokenName: spoken,
      itemId: it ? it.id : '',
      matched: !!it,
      qty: qty,
      counter: q ? q.counter : '',
      unit: unit,
      reason: rs ? rs.reason : null,
      qtyGuessed: !q
    };
  }

  function parseVoiceClause(items, clause) {
    const orig = String(clause || '').trim();
    if (!orig) return [];
    const anchors = findAnchors(items, orig);
    const rows = [];
    if (!anchors.length) {
      const u = parseVoiceUnmatched(items, orig);
      if (u) rows.push(u);
      return rows;
    }
    const pre = orig.slice(0, anchors[0].start).trim();
    if (pre) {
      const u = parseVoiceUnmatched(items, pre);
      if (u) rows.push(u);
    }
    anchors.forEach((a, i) => {
      const segStart = a.end;
      const segEnd = i + 1 < anchors.length ? anchors[i + 1].start : orig.length;
      const seg = orig.slice(segStart, segEnd);
      const q = extractQty(seg);
      const rs = extractReason(seg);
      rows.push(makeVoiceRow(a.item, a.item.name, q, rs, orig));
      // 한 구간 안에 다른 품목의 수량·사유가 또 있으면(예: 한 문장에 메뉴 2개) 그 부분도 살린다
      const rest = maskRemove(seg, [q, rs]);
      if (rest && (extractQty(rest) || extractReason(rest))) {
        const extra = parseVoiceUnmatched(items, rest);
        if (extra) rows.push(extra);
      }
    });
    return rows;
  }

  function parseVoiceUnmatched(items, clause) {
    let s = String(clause || '').trim();
    if (!s) return null;
    const q = extractQty(s);
    const rs = extractReason(s);
    const rest = maskRemove(s, [q, rs]);
    if (!rest) return null;
    let toks = rest.split(/\s+/).filter(Boolean).filter((t) => VOICE_FILLERS.indexOf(t) < 0);
    if (!toks.length) return null;
    let name = toks.join(' ').replace(/^[\s"“”'‘’]+|[\s"“”'‘’]+$/g, '');
    if (!name) return null;
    let hit = findItemByName(items, name);
    if (!hit) {
      const last = toks[toks.length - 1];
      const stripped = last.replace(/(에서|으로|이랑|하고|랑|이|가|은|는|을|를|도|의)$/, '');
      if (stripped && stripped !== last && (stripped.length >= 2 || toks.length === 1)) {
        toks[toks.length - 1] = stripped;
        name = toks.join(' ').trim();
        hit = findItemByName(items, name);
      }
    }
    if (!hit) {
      if (name.length > 16 || toks.length > 2) return null;
      if (toks.length === 2 && /(다|요|음|함)$/.test(toks[1])) return null;
      if (!/[가-힣A-Za-z]/.test(name)) return null;
    }
    return makeVoiceRow(hit || null, hit ? hit.name : name, q, rs, clause.trim());
  }

  function parseVoice(text, itemsOverride) {
    const items = Array.isArray(itemsOverride) ? itemsOverride : state.items;
    const src = String(text || '').replace(/\s+/g, ' ').trim();
    if (!src) return [];
    const clauses = src.split(/[,，;；\n]+|。|\.(?=\s|$)|그리고/).map((x) => x.trim()).filter(Boolean);
    const rows = [];
    clauses.forEach((c) => {
      parseVoiceClause(items, c).forEach((r) => rows.push(r));
    });
    return rows;
  }

  // ─────────────────────────────────────────────
  // 인식 결과 확인·수정 UI (카메라 AI · 음성 공용)
  // ─────────────────────────────────────────────
  let voiceRowsUi = [];
  let voiceFinal = '';
  let listening = false;
  let recognition = null;

  function reviewRowsOf(containerId) { return containerId === 'cam-review' ? camRows : voiceRowsUi; }

  function unitWarnFor(qty, unit) {
    if (unit === 'g' && Number(qty) < 20) return '단위가 g입니다. 수량을 g 기준으로 확인해 주세요.';
    return '';
  }

  function renderReview(containerId, rows, source) {
    const box = $('#' + containerId);
    if (!box) return;
    if (!rows || !rows.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    const crossActive = source === 'camera' && camVoiceRows.length > 0;
    let banner = '';
    if (source === 'camera') {
      const m = camResultMeta;
      if (m) {
        banner = '<div class="rv-banner' + (m.demo ? ' demo' : '') + '">' +
          (m.demo ? '🧪 데모(시뮬레이션) 결과 — 실제 AI 사진 인식이 아닙니다.' : '🤖 ' + esc(m.modelLabel) + ' 인식 결과 — 신뢰도는 참고용입니다.' + (m.summary ? ' <span class="rv-sum">' + esc(m.summary) + '</span>' : '')) +
          '</div>';
      } else if (crossActive) {
        banner = '<div class="rv-banner voice">🎙️ 말한 문장에서 뽑은 항목입니다. 사진과 교차 확인하거나 바로 저장하세요.</div>';
      }
      if (crossActive && m) {
        banner += '<div class="rv-legend"><span class="rv-badge ok">일치</span> 둘 다 같은 결과 · <span class="rv-badge diff">차이</span> 말한 음성 값을 기본으로 씀 · <span class="rv-badge photo">사진만</span> · <span class="rv-badge voice">음성만</span></div>';
      }
    } else {
      banner = '<div class="rv-banner voice">🎙️ 말한 문장에서 뽑은 항목입니다. 메뉴·수량·사유를 확인하세요.</div>';
    }
    const html = rows.map((r) => {
      const it = state.items.find((i) => i.id === r.itemId) || null;
      const unit = it ? it.unit : '';
      const step = it ? stepForUnit(it.unit) : 0.5;
      const opts = state.items.map((i) => '<option value="' + esc(i.id) + '"' + (i.id === r.itemId ? ' selected' : '') + '>' + esc(i.name) + '</option>').join('');
      const missOpt = it ? '' : '<option value="" selected>메뉴에서 고르세요' + (r.spokenName ? ' (인식: ' + esc(r.spokenName) + ')' : '') + '</option>';
      const rOpts = REASONS.map((x) => '<option value="' + esc(x) + '"' + (x === r.reason ? ' selected' : '') + '>' + esc(x) + '</option>').join('');
      let tags = '';
      let alt = '';
      if (source === 'camera' && crossActive) {
        if (r.source === 'both' && r.cross === 'match') {
          tags = '<span class="rv-badge ok" data-cross="match">일치</span>';
        } else if (r.source === 'both' && r.cross === 'diff') {
          const parts = [];
          if (Math.abs(Number(r.photoQty) - Number(r.voiceQty)) > 1e-9) parts.push('사진 ' + fmtQty(r.photoQty, unit || '') + ' vs 음성 ' + fmtQty(r.voiceQty, unit || ''));
          if (r.photoReason !== r.voiceReason) parts.push('사유 ' + r.photoReason + ' vs ' + r.voiceReason);
          tags = '<span class="rv-badge diff" data-cross="diff">' + esc(parts.join(' · ')) + '</span>';
          alt = '<div class="rv-alt">' +
            '<button type="button" class="rv-alt-btn' + (r.chosen === 'photo' ? ' active' : '') + '" data-rv-use="photo">사진 값 사용 (' + esc(fmtQty(r.photoQty, unit || '')) + ' · ' + esc(r.photoReason) + ')</button>' +
            '<button type="button" class="rv-alt-btn' + (r.chosen !== 'photo' ? ' active' : '') + '" data-rv-use="voice">말한 값 사용 (' + esc(fmtQty(r.voiceQty, unit || '')) + ' · ' + esc(r.voiceReason) + ')</button>' +
            '</div>';
        } else if (r.source === 'photo') {
          tags = '<span class="rv-badge photo" data-cross="photo">사진만</span>';
        } else if (r.source === 'voice') {
          tags = '<span class="rv-badge voice" data-cross="voice">음성만</span>';
        }
      }
      let meta = '';
      if (source === 'camera') {
        if (r.source === 'voice') {
          meta = '🎙️ 말로 말한 항목' + (r.qtyGuessed ? ' · 수량은 기본값' : '') + (r.note ? ' · ' + esc(r.note) : '');
        } else {
          meta = '신뢰도 ' + (r.confidence != null ? r.confidence + '%' : '—') + (r.note ? ' · ' + esc(r.note) : '');
          if (it && r.spokenName && r.spokenName !== it.name) meta += ' · 사진 판독: ' + esc(r.spokenName);
        }
      } else {
        meta = '말한 이름: ' + esc(r.spokenName || '—') + (r.qtyGuessed ? ' · 수량은 기본값' : '');
      }
      if (it) meta += ' · 단위 ' + esc(it.unit);
      else meta += ' · ⚠️ 메뉴를 고르지 않으면 기록되지 않습니다';
      const warn = r.unitWarn ? '<div class="rv-warn">⚠️ ' + esc(r.unitWarn) + '</div>' : '';
      return '<div class="rv-row' + (r.checked ? '' : ' off') + (it ? '' : ' miss') + (r.cross === 'diff' ? ' diff' : '') + '" data-rid="' + esc(r.rid) + '"' + (r.cross ? ' data-row-cross="' + r.cross + '"' : '') + '>' +
        '<label class="rv-check"><input type="checkbox" data-rv-check' + (r.checked ? ' checked' : '') + ' aria-label="' + esc(it ? it.name : (r.spokenName || '항목')) + ' 포함"></label>' +
        '<div class="rv-main">' +
          (tags ? '<div class="rv-tags">' + tags + '</div>' : '') +
          '<select data-rv-item class="rv-item" aria-label="메뉴 선택">' + missOpt + opts + '</select>' +
          '<div class="rv-controls">' +
            '<span class="rv-qty-wrap"><input type="number" data-rv-qty class="rv-qty" min="0.01" step="' + step + '" inputmode="decimal" value="' + esc(r.qty) + '" aria-label="수량"><i class="rv-unit">' + esc(unit) + '</i></span>' +
            '<select data-rv-reason class="rv-reason" aria-label="폐기 사유">' + rOpts + '</select>' +
            '<button type="button" class="rv-del" data-rv-del aria-label="이 항목 빼기">✕</button>' +
          '</div>' +
          '<div class="rv-meta">' + meta + '</div>' + alt + warn +
        '</div>' +
      '</div>';
    }).join('');
    box.innerHTML = banner + html;
  }

  function confirmCount(rows) {
    return rows.filter((r) => r.checked && r.itemId && Number(r.qty) > 0).length;
  }
  function updateCamConfirm() {
    const bar = $('#cam-confirm-bar'), btn = $('#btn-cam-add');
    if (!bar || !btn) return;
    const n = confirmCount(camRows);
    bar.hidden = !(camRows.length > 0);
    btn.textContent = '✅ 전체 맞음 · 한 번에 저장 (' + n + '건)';
    btn.disabled = n === 0;
  }
  function updateVoiceConfirm() {
    const bar = $('#voice-confirm-bar'), btn = $('#btn-voice-add');
    if (!bar || !btn) return;
    const n = confirmCount(voiceRowsUi);
    bar.hidden = !(voiceRowsUi.length > 0);
    btn.textContent = '기록 추가 (' + n + '건)';
    btn.disabled = n === 0;
  }

  function buildVoiceRows(parsed) {
    return parsed.map((p) => {
      const it = p.itemId ? state.items.find((i) => i.id === p.itemId) : null;
      let qty = p.qty;
      let warn = '';
      if (it) {
        if (it.unit === 'g' && p.counter && ['kg', '킬로', '킬로그램'].indexOf(p.counter) >= 0) qty = roundQty(p.qty * 1000);
        else if (it.unit === 'g' && p.counter && ['g', '그램'].indexOf(p.counter) < 0) warn = '단위가 g입니다. “' + p.counter + '”로 말한 수량을 g 기준으로 확인해 주세요.';
        warn = warn || unitWarnFor(qty, it.unit);
      }
      return {
        rid: uid(),
        checked: true,
        itemId: it ? it.id : '',
        spokenName: p.name,
        qty: roundQty(clamp(qty, 0.01, 9999)),
        reason: p.reason || selectedReason,
        confidence: null,
        note: '',
        qtyGuessed: !!p.qtyGuessed,
        unitWarn: warn
      };
    });
  }

  function parseVoiceText(text) {
    const s = String(text || '').trim();
    if (!s) { voiceSetStatus('warn', '문장을 입력하거나 말해 주세요. 예: “제육볶음 2인분 조리과다”'); return false; }
    const parsed = parseVoice(s, state.items);
    if (!parsed.length) {
      voiceSetStatus('err', '문장에서 품목을 찾지 못했습니다. “메뉴 이름 + 수량 + 사유” 순서로 말해 보세요. 예: “제육볶음 1인분 조리과다”');
      voiceRowsUi = [];
      renderReview('voice-review', voiceRowsUi, 'voice');
      updateVoiceConfirm();
      return false;
    }
    voiceRowsUi = buildVoiceRows(parsed);
    const miss = voiceRowsUi.filter((r) => !r.itemId).length;
    if (miss) voiceSetStatus('warn', '✅ ' + (voiceRowsUi.length - miss) + '건 인식' + ' · 메뉴에 없는 ' + miss + '건은 목록에서 골라 주세요.');
    else voiceSetStatus('ok', '✅ ' + voiceRowsUi.length + '건을 인식했습니다. 수량·사유를 확인하고 [기록 추가]를 누르세요.');
    renderReview('voice-review', voiceRowsUi, 'voice');
    updateVoiceConfirm();
    return true;
  }

  function renderVoiceExamples() {
    [$('#voice-examples'), $('#cam-voice-examples')].forEach((el) => {
      if (!el) return;
      el.innerHTML = VOICE_EXAMPLES.map((ex) => '<button type="button" class="chip" data-voice-example="' + esc(ex) + '">' + esc(ex) + '</button>').join('');
    });
  }

  let voiceCtx = 'voice';

  function voiceCtxEls(ctx) {
    const cam = ctx === 'cam';
    return {
      cam: cam,
      micBtn: $(cam ? '#btn-cam-voice-mic' : '#btn-voice-mic'),
      statusId: cam ? 'cam-voice-status' : 'voice-status',
      input: $(cam ? '#cam-voice-text' : '#voice-text'),
      live: cam ? null : $('#voice-live')
    };
  }
  function setListeningUI(on, ctx) {
    const c = voiceCtxEls(ctx || 'voice');
    if (!c.micBtn) return;
    c.micBtn.classList.toggle('listening', !!on);
    c.micBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    c.micBtn.textContent = c.cam ? (on ? '⏹' : '🎙️') : (on ? '⏹ 듣는 중… (눌러서 멈추기)' : '🎙️ 말하기 시작');
  }

  function startVoice(ctx) {
    voiceCtx = ctx === 'cam' ? 'cam' : 'voice';
    const c = voiceCtx;
    const els = voiceCtxEls(c);
    const setSt = (kind, text) => setStatusLine(els.statusId, kind, text);
    if (listening) { try { if (recognition) recognition.stop(); } catch (e) {} return; }
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) {
      setSt('warn', '이 브라우저는 🎙️ 음성 인식을 지원하지 않습니다. “직접 말하거나 입력해서 테스트” 입력칸에 같은 문장을 써 넣으면 똑같이 자동 분석됩니다.');
      if (els.input) { try { els.input.focus(); } catch (e) {} }
      return;
    }
    try {
      recognition = new Ctor();
      recognition.lang = 'ko-KR';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      voiceFinal = '';
      let hadError = false;
      let started = false;
      const startTimer = setTimeout(() => {
        if (started) return;
        try { if (recognition && recognition.abort) recognition.abort(); else if (recognition) recognition.stop(); } catch (e) {}
        listening = false;
        setListeningUI(false, c);
        setSt('warn', '🎙️ 마이크가 응답하지 않습니다. 브라우저 주소창의 마이크 권한을 확인하거나, 아래 입력칸에 직접 써서 기록해 보세요.');
      }, 8000);
      recognition.onstart = () => {
        started = true;
        clearTimeout(startTimer);
        listening = true;
        setListeningUI(true, c);
        setSt('busy', '🎙️ 듣고 있습니다… “제육볶음 2인분 조리과다”처럼 말해 보세요.');
        if (els.live) els.live.textContent = '듣는 중…';
      };
      recognition.onresult = (e) => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const alt = e.results[i][0] || {};
          const t = alt.transcript || '';
          if (e.results[i].isFinal) voiceFinal += t; else interim += t;
        }
        const shown = (voiceFinal + interim).trim();
        if (els.live) els.live.textContent = shown || '듣는 중…';
        else if (els.input) els.input.value = shown;
      };
      recognition.onerror = (e) => {
        hadError = true;
        const code = (e && e.error) || '';
        if (code === 'aborted') return;
        let msg;
        if (code === 'not-allowed' || code === 'service-not-allowed') msg = '마이크 권한이 막혀 있습니다. 브라우저 주소창의 마이크 권한을 허용하거나, 아래 입력칸에 직접 써서 기록해 보세요.';
        else if (code === 'no-speech') msg = '소리가 들리지 않았어요. 다시 말하거나 아래 입력칸에 직접 써 보세요.';
        else if (code === 'audio-capture') msg = '마이크를 찾을 수 없습니다. 마이크를 확인하거나 아래 입력칸을 이용하세요.';
        else if (code === 'network') msg = '음성 인식 서버에 연결하지 못했습니다. 인터넷 연결을 확인하거나 아래 입력칸을 이용하세요.';
        else msg = '음성 인식 중 문제가 생겼습니다(' + code + '). 아래 입력칸에 직접 써서 기록해 보세요.';
        setSt('err', '⚠️ ' + msg);
      };
      recognition.onend = () => {
        clearTimeout(startTimer);
        listening = false;
        setListeningUI(false, c);
        const said = voiceFinal.trim();
        if (said) {
          if (els.input) els.input.value = said;
          if (els.live) els.live.textContent = said;
          if (c === 'cam') parseVoiceCross(said);
          else parseVoiceText(said);
        } else if (!hadError) {
          setSt('warn', '소리가 들리지 않았어요. 다시 마이크 버튼을 누르거나 아래 입력칸에 직접 써 보세요.');
        }
      };
      recognition.start();
      listening = true;
      setListeningUI(true, c);
      setSt('busy', '🎙️ 마이크를 준비하고 있습니다… (마이크 권한 창이 뜨면 허용을 눌러 주세요)');
    } catch (err) {
      listening = false;
      setListeningUI(false, c);
      setSt('err', '⚠️ 음성 인식을 시작하지 못했습니다. 아래 입력칸에 직접 써서 기록해 보세요.');
    }
  }

  function openVoiceModal() {
    voiceFinal = '';
    listening = false;
    setListeningUI(false, 'voice');
    const ti = $('#voice-text'); if (ti) ti.value = '';
    const live = $('#voice-live'); if (live) live.textContent = '버튼을 누르고 “제육볶음 2인분 조리과다”처럼 말해 보세요.';
    voiceSetStatus('', '');
    voiceRowsUi = [];
    renderReview('voice-review', voiceRowsUi, 'voice');
    updateVoiceConfirm();
    renderVoiceExamples();
    openModal('modal-voice');
  }

  function confirmCamAdd() {
    const bad = camRows.find((r) => r.checked && !r.itemId);
    if (bad) { camSetStatus('err', '⚠️ 메뉴를 고르지 않은 항목이 있습니다. 메뉴를 고르거나 체크를 풀어 주세요.'); return; }
    const entries = camRows.filter((r) => r.checked && r.itemId && Number(r.qty) > 0).map((r) => ({ itemId: r.itemId, qty: Number(r.qty), reason: r.reason }));
    if (!entries.length) { camSetStatus('err', '⚠️ 추가할 항목을 선택하고 수량을 0보다 크게 입력해 주세요.'); return; }
    const label = camResultMeta && camResultMeta.demo ? '카메라 데모' : '카메라 AI';
    const n = addLogsBatch(entries, label);
    if (n > 0) { closeAllModals(); resetCameraModal(); }
  }

  function confirmVoiceAdd() {
    const bad = voiceRowsUi.find((r) => r.checked && !r.itemId);
    if (bad) { voiceSetStatus('err', '⚠️ 메뉴를 고르지 않은 항목이 있습니다. 메뉴를 고르거나 체크를 풀어 주세요.'); return; }
    const entries = voiceRowsUi.filter((r) => r.checked && r.itemId && Number(r.qty) > 0).map((r) => ({ itemId: r.itemId, qty: Number(r.qty), reason: r.reason }));
    if (!entries.length) { voiceSetStatus('err', '⚠️ 추가할 항목을 선택하고 수량을 0보다 크게 입력해 주세요.'); return; }
    const n = addLogsBatch(entries, '음성 자동 기록');
    if (n > 0) closeAllModals();
  }

  function bindReviewBox(containerId, source) {
    const box = $('#' + containerId);
    if (!box) return;
    box.addEventListener('click', (e) => {
      const rowEl = e.target.closest('.rv-row');
      if (!rowEl) return;
      const rows = reviewRowsOf(containerId);
      const r = rows.find((x) => x.rid === rowEl.dataset.rid);
      if (!r) return;
      const delBtn = e.target.closest('[data-rv-del]');
      if (delBtn) {
        if (containerId === 'cam-review') {
          if (r.photoRid) camPhotoRows = camPhotoRows.filter((x) => x.rid !== r.photoRid);
          if (r.voiceRid) camVoiceRows = camVoiceRows.filter((x) => x.rid !== r.voiceRid);
          rebuildCamRows();
        } else {
          voiceRowsUi = voiceRowsUi.filter((x) => x.rid !== r.rid);
          renderReview(containerId, voiceRowsUi, source);
          updateVoiceConfirm();
        }
        return;
      }
      const useBtn = e.target.closest('[data-rv-use]');
      if (useBtn && containerId === 'cam-review' && r.source === 'both' && r.cross === 'diff') {
        if (useBtn.dataset.rvUse === 'photo') {
          r.qty = r.photoQty;
          r.reason = r.photoReason;
          r.chosen = 'photo';
        } else {
          r.qty = r.voiceQty;
          r.reason = r.voiceReason;
          r.chosen = 'voice';
        }
        renderReview(containerId, rows, source);
        updateCamConfirm();
      }
    });
    box.addEventListener('change', (e) => {
      const rowEl = e.target.closest('.rv-row');
      if (!rowEl) return;
      const rows = reviewRowsOf(containerId);
      const r = rows.find((x) => x.rid === rowEl.dataset.rid);
      if (!r) return;
      if (e.target.matches('[data-rv-check]')) {
        r.checked = e.target.checked;
      } else if (e.target.matches('[data-rv-item]')) {
        r.itemId = e.target.value || '';
        const it = state.items.find((i) => i.id === r.itemId);
        r.unitWarn = it ? unitWarnFor(r.qty, it.unit) : '';
      } else if (e.target.matches('[data-rv-reason]')) {
        r.reason = e.target.value;
        if (r.source === 'both' && r.cross === 'diff') r.chosen = 'manual';
      } else if (e.target.matches('[data-rv-qty]')) {
        r.qty = parseFloat(e.target.value);
        if (r.source === 'both' && r.cross === 'diff') r.chosen = 'manual';
      } else {
        return;
      }
      renderReview(containerId, rows, source);
      updateCamConfirm();
      updateVoiceConfirm();
    });
    box.addEventListener('input', (e) => {
      if (!e.target.matches('[data-rv-qty]')) return;
      const rowEl = e.target.closest('.rv-row');
      const rows = reviewRowsOf(containerId);
      const r = rows.find((x) => x.rid === rowEl.dataset.rid);
      if (!r) return;
      r.qty = parseFloat(e.target.value);
      updateCamConfirm();
      updateVoiceConfirm();
    });
  }

  // ─────────────────────────────────────────────
  // 리마인더 (마감 기록·아침 발주 확인) + .ics 캘린더
  // ─────────────────────────────────────────────
  const REMIND_FIRED_LS = 'zerokitchen_remind_fired';
  let remindTimer = null;
  let lastMonthReportText = '';

  function monthLabel(d) { return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월'; }
  function hhmm(d) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function loadFiredReminders() { try { return JSON.parse(localStorage.getItem(REMIND_FIRED_LS) || '{}') || {}; } catch (e) { return {}; } }
  function saveFiredReminders(o) { try { localStorage.setItem(REMIND_FIRED_LS, JSON.stringify(o)); } catch (e) {} }

  function fireReminder(kind) {
    const isClose = kind === 'close';
    const title = isClose ? '제로키친 · 마감 폐기 기록 시간이에요' : '제로키친 · 내일 발주 확인 시간이에요';
    const body = isClose
      ? '오늘 마감하고 남은 재료를 10초 안에 기록해 보세요. 사진·말로도 자동 기록됩니다.'
      : '내일 발주 추천 준비량과 예상 절약액을 확인해 보세요.';
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(title, { body: body, tag: 'zerokitchen-' + kind }); } catch (e) {}
    }
    showToast((isClose ? '⏰ 마감 기록' : '⏰ 아침 발주 확인') + ' 시간입니다!');
  }

  /* 앱이 열려 있는 동안 30초마다 확인해, 알림 시각이 되면 한 번만 알린다 */
  function checkReminders(now) {
    const kinds = [];
    if (!state || !state.reminders) return kinds;
    const d = now || new Date();
    const t = hhmm(d);
    const day = ymd(d);
    const fired = loadFiredReminders();
    if (t === state.reminders.closeTime && fired.close !== day) { fired.close = day; kinds.push('close'); }
    if (t === state.reminders.morningTime && fired.morning !== day) { fired.morning = day; kinds.push('morning'); }
    if (kinds.length) { saveFiredReminders(fired); kinds.forEach((k) => fireReminder(k)); }
    return kinds;
  }

  function refreshNotifyUI() {
    const el = $('#notify-perm-status');
    if (!el) return;
    if (!('Notification' in window)) { el.textContent = '알림 권한: 이 브라우저는 지원 안 함'; return; }
    const p = Notification.permission;
    el.textContent = '알림 권한: ' + (p === 'granted' ? '허용됨' : p === 'denied' ? '차단됨' : '아직 요청 안 함');
  }

  function requestNotifyPermission() {
    if (!('Notification' in window)) { showToast('이 브라우저는 알림을 지원하지 않습니다. .ics 캘린더 알림을 대신 써 보세요.'); return; }
    try {
      const p = Notification.requestPermission();
      if (p && typeof p.then === 'function') {
        p.then((res) => {
          refreshNotifyUI();
          if (state) { state.reminders.notify = res === 'granted'; saveState(); }
          if (res === 'granted') showToast('브라우저 알림이 허용되었습니다. (제로키친 탭이 열려 있을 때 울립니다)');
          else if (res === 'denied') showToast('알림이 차단되었습니다. 브라우저 설정에서 허용하거나 .ics 캘린더 알림을 쓰세요.');
        }).catch(() => refreshNotifyUI());
      } else {
        refreshNotifyUI();
      }
    } catch (e) { refreshNotifyUI(); }
  }

  function saveRemindersFromUI() {
    const c = String($('#remind-close').value || '').slice(0, 5);
    const m = String($('#remind-morning').value || '').slice(0, 5);
    if (!/^\d{2}:\d{2}$/.test(c) || !/^\d{2}:\d{2}$/.test(m)) { showToast('알림 시각을 시:분으로 입력하세요.'); return; }
    state.reminders = normalizeReminders({ closeTime: c, morningTime: m, notify: state.reminders ? state.reminders.notify : false });
    saveState();
    showToast('알림 시각을 저장했습니다. 마감 ' + c + ' · 아침 ' + m);
  }

  function icsEscape(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function icsDateTimeLocal(d) {
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + pad2(d.getMinutes()) + '00';
  }
  /* RFC 5545 75옥텟 줄바꿈 */
  function icsFold(line) {
    let out = '', cur = '', curLen = 0;
    for (const ch of String(line)) {
      let bytes = 1;
      const c = ch.codePointAt(0);
      if (c > 0x7f) bytes = c > 0x7ff ? (c > 0xffff ? 4 : 3) : 2;
      if (curLen + bytes > 73) { out += cur + '\r\n '; cur = ch; curLen = bytes; }
      else { cur += ch; curLen += bytes; }
    }
    return out + cur;
  }

  function buildReminderIcs(rem, now) {
    const r = normalizeReminders(rem);
    const today = now ? new Date(now) : new Date();
    const cp = r.closeTime.split(':').map(Number);
    const mp = r.morningTime.split(':').map(Number);
    const dClose = new Date(today.getFullYear(), today.getMonth(), today.getDate(), cp[0] || 0, cp[1] || 0, 0, 0);
    const dMorning = new Date(today.getFullYear(), today.getMonth(), today.getDate(), mp[0] || 0, mp[1] || 0, 0, 0);
    const dEnd = (d) => new Date(d.getTime() + 10 * 60000);
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const uidBase = 'zerokitchen-' + Date.now();
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ZeroKitchen//Reminders//KO',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:제로키친 알림',
      'BEGIN:VEVENT',
      'UID:' + uidBase + '-close@zerokitchen',
      'DTSTAMP:' + stamp,
      'DTSTART:' + icsDateTimeLocal(dClose),
      'DTEND:' + icsDateTimeLocal(dEnd(dClose)),
      'RRULE:FREQ=DAILY',
      'SUMMARY:' + icsEscape('제로키친 · 마감 폐기 기록'),
      'DESCRIPTION:' + icsEscape('오늘 마감하고 남은 재료를 제로키친에 10초 안에 기록하세요. 사진 한 장, 한마디로도 자동 기록됩니다.'),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + icsEscape('제로키친 마감 폐기 기록'),
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'UID:' + uidBase + '-morning@zerokitchen',
      'DTSTAMP:' + stamp,
      'DTSTART:' + icsDateTimeLocal(dMorning),
      'DTEND:' + icsDateTimeLocal(dEnd(dMorning)),
      'RRULE:FREQ=DAILY',
      'SUMMARY:' + icsEscape('제로키친 · 아침 발주 확인'),
      'DESCRIPTION:' + icsEscape('제로키친 [내일 발주] 탭에서 추천 준비량과 예상 절약액을 확인하세요.'),
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:' + icsEscape('제로키친 아침 발주 확인'),
      'TRIGGER:PT0M',
      'END:VALARM',
      'END:VEVENT',
      'END:VCALENDAR'
    ];
    return lines.map(icsFold).join('\r\n') + '\r\n';
  }

  function downloadReminderIcs() {
    const ics = buildReminderIcs(state.reminders, new Date());
    downloadBlob(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), 'zerokitchen-reminders.ics');
    showToast('.ics 캘린더 파일을 받았습니다. 휴대폰 캘린더 앱에서 열어 “매일 반복” 일정으로 추가하세요.');
  }

  function previewReminder() {
    const r = normalizeReminders(state.reminders);
    showToast('🔔 미리보기: 제로키친 마감 폐기 기록 시간이에요 · 마감 ' + r.closeTime + ' / 아침 ' + r.morningTime);
  }

  // ─────────────────────────────────────────────
  // 한 달 절약 리포트
  // ─────────────────────────────────────────────
  function buildMonthReportText(rep) {
    const now = new Date();
    const target = state.savingsTarget || 0.35;
    const lines = [];
    lines.push('제로키친 한 달 절약 리포트 — ' + monthLabel(now));
    if (state.shop && state.shop.name) lines.push('상호: ' + state.shop.name);
    lines.push('생성일: ' + now.toLocaleString('ko-KR'));
    lines.push('');
    lines.push('■ 이번 달 버린 식재료 원가: ' + won(rep.monthTotal) + ' (기록 ' + rep.monthCount + '건)');
    lines.push('■ 이번 주 버린 돈: ' + won(rep.weekTotal));
    lines.push('■ 이번 달 그대로면 1년 손실: ' + won(rep.annual));
    lines.push('■ 가장 많이 버린 메뉴: ' + (rep.topItem ? rep.topItem.name + ' (' + won(rep.topItem.cost) + ')' : '없음'));
    lines.push('■ 폐기 TOP 3: ' + (rep.top3.length ? rep.top3.map((t, i) => (i + 1) + '. ' + t.name + ' ' + won(t.cost)).join(' / ') : '없음'));
    lines.push('■ 사유별 비중: ' + rep.reasons.map((r) => r.reason + ' ' + Math.round(r.pct * 100) + '%(' + won(r.cost) + ')').join(' / '));
    lines.push('■ 요일별 평균(최근 14일): ' + rep.weekdays.map((d) => d.label + ' ' + won(d.avg)).join(' / '));
    lines.push('■ 절감 목표 ' + Math.round(target * 100) + '%: 월 ' + won(Math.round(rep.monthTotal * target)) + ' · 연 ' + won(Math.round(rep.monthTotal * target) * 12));
    if (state.isDemo) lines.push('※ 지금 데이터는 예시 데이터입니다. 실제 첫 기록을 남기면 내 가게 기록으로 바뀝니다.');
    lines.push('※ 저울·POS 없이 기록한 참고값이며, 사진 AI는 인분·개 단위의 대략적 추정입니다.');
    return lines.join('\n');
  }

  function renderMonthReport(rep) {
    const now = new Date();
    const setT = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setT('month-rep-period', monthLabel(now) + (state.isDemo ? ' · 예시 데이터' : ' · 실측 기록'));
    setT('month-rep-total', won(rep.monthTotal));
    setT('month-rep-count', '기록 ' + rep.monthCount + '건' + (rep.monthCount ? ' · 건당 평균 ' + won(Math.round(rep.monthTotal / rep.monthCount)) : ''));
    const top = rep.topItem;
    setT('month-rep-top', top ? top.name : '—');
    setT('month-rep-top-cost', top ? ('버린 원가 ' + won(top.cost) + ' · 전체의 ' + (rep.monthTotal > 0 ? Math.round((top.cost / rep.monthTotal) * 100) : 0) + '%') : '이번 달 기록이 없어요');
    const wd = rep.weekdays || [];
    let worst = null, best = null;
    wd.forEach((d) => {
      if (d.avg > 0 && (!worst || d.avg > worst.avg)) worst = d;
      if (d.avg > 0 && (!best || d.avg < best.avg)) best = d;
    });
    setT('month-rep-weekday', worst ? (worst.label + '요일 ' + won(worst.avg) + ' 평균') : '—');
    setT('month-rep-weekday-note', worst ? ('가장 높은 요일 ' + worst.label + ' ' + won(worst.avg) + (best && best !== worst ? ' · 가장 낮은 ' + best.label + ' ' + won(best.avg) : '')) : '최근 14일 기록이 없어요');
    const target = state.savingsTarget || 0.35;
    const simMonth = Math.round(rep.monthTotal * target);
    setT('month-rep-save', won(simMonth) + ' / 월');
    setT('month-rep-save-note', '연 ' + won(simMonth * 12) + ' 절약 (' + Math.round(target * 100) + '% 기준)');
    const reason = rep.topReason;
    let sum;
    if (rep.monthCount === 0) {
      sum = '이번 달 기록이 아직 없어요. 10초 기록·사진·말하기 중 편한 방법으로 남겨 보세요.';
    } else {
      sum = '이번 달 버린 식재료 원가는 ' + won(rep.monthTotal) + '(연 ' + won(rep.annual) + ')입니다. ';
      if (top) sum += '가장 많이 버린 메뉴는 ' + top.name + '이고, ';
      if (reason && reason.cost > 0) sum += '가장 큰 사유는 ' + reason.reason + '(' + Math.round(reason.pct * 100) + '%)입니다. ';
      if (worst) sum += worst.label + '요일 폐기가 가장 많아 이날 준비량을 먼저 줄여 보세요.';
    }
    setT('month-rep-summary', sum);
    lastMonthReportText = buildMonthReportText(rep);
  }

  function exportMonthReportTxt() {
    const rep = calcReport(state, new Date());
    const txt = buildMonthReportText(rep);
    downloadBlob(new Blob(['\ufeff' + txt], { type: 'text/plain;charset=utf-8' }), 'zerokitchen-monthly-report-' + ymd(new Date()) + '.txt');
    showToast('한 달 절약 리포트를 .txt 파일로 저장했습니다.');
  }

  function printMonthReport() {
    switchTab('report');
    setTimeout(() => { try { window.print(); } catch (e) {} }, 80);
  }

  // ─────────────────────────────────────────────
  // 이벤트
  // ─────────────────────────────────────────────
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const t = e.target;
      const tabBtn = t.closest('[data-tab]');
      if (tabBtn) { switchTab(tabBtn.dataset.tab); return; }

      const quick = t.closest('[data-quick]');
      if (quick) {
        addLog(quick.dataset.item, parseFloat(quick.dataset.quick), selectedReason);
        return;
      }
      const preset = t.closest('[data-preset]');
      if (preset) { requestPreset(preset.dataset.preset); return; }

      const reason = t.closest('[data-reason]');
      if (reason) { selectedReason = reason.dataset.reason; renderReasonChips(); return; }

      const del = t.closest('[data-del-log]');
      if (del) { deleteLog(del.dataset.delLog); return; }

      const sim = t.closest('[data-sim]');
      if (sim) {
        state.savingsTarget = parseFloat(sim.dataset.sim);
        saveState();
        renderAll();
        return;
      }
      const editPrep = t.closest('[data-edit-prep]');
      if (editPrep) { openPrepModal(editPrep.dataset.editPrep); return; }

      const menuDel = t.closest('[data-menu-del]');
      if (menuDel) {
        readMenuInputs();
        menuDraft.splice(Number(menuDel.dataset.menuDel), 1);
        renderMenuRows();
        return;
      }
      if (t.closest('[data-close-key]')) { const km = $('#modal-key'); if (km) km.classList.remove('open'); return; }
      if (t.closest('[data-close-modal]')) { closeAllModals(); return; }
      if (t.classList && t.classList.contains('modal-backdrop')) {
        if (t.id === 'modal-key') { t.classList.remove('open'); return; }
        closeAllModals(); return;
      }
      const ex = t.closest('[data-voice-example]');
      if (ex) {
        const text = ex.getAttribute('data-voice-example') || '';
        const inCam = !!t.closest('#modal-camera');
        const ti = $(inCam ? '#cam-voice-text' : '#voice-text');
        if (ti) ti.value = text;
        if (inCam) parseVoiceCross(text); else parseVoiceText(text);
        return;
      }
    });

    $('#btn-direct').addEventListener('click', openDirectModal);
    $('#btn-manage').addEventListener('click', openMenuModal);
    $('#direct-item').addEventListener('change', () => { updateDirectUnit(); updateDirectPreview(); });
    $('#direct-qty').addEventListener('input', updateDirectPreview);
    $('#btn-direct-save').addEventListener('click', saveDirect);
    $('#btn-add-item').addEventListener('click', addMenuItem);
    $('#btn-save-menu').addEventListener('click', saveMenu);
    $('#new-unit').addEventListener('change', updateNewUnitHint);
    $('#btn-prep-save').addEventListener('click', savePrep);
    $('#btn-confirm-ok').addEventListener('click', () => {
      const fn = modalConfirmHandler;
      modalConfirmHandler = null;
      closeAllModals();
      if (fn) fn();
    });
    $('#btn-save-settings').addEventListener('click', saveSettings);
    $('#btn-csv').addEventListener('click', exportCsv);
    $('#btn-backup').addEventListener('click', exportBackup);
    $('#btn-restore').addEventListener('click', () => $('#file-restore').click());
    $('#file-restore').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      restoreBackup(f);
      e.target.value = '';
    });
    $('#btn-demo-reload').addEventListener('click', reloadDemo);
    $('#btn-clear-all').addEventListener('click', clearAll);

    // 자동 기록 ① 카메라 AI
    $('#btn-camera').addEventListener('click', openCameraModal);
    $('#cam-capture').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      handleCameraFile(f);
      e.target.value = '';
    });
    $('#cam-gallery').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      handleCameraFile(f);
      e.target.value = '';
    });
    $('#btn-cam-analyze').addEventListener('click', runCameraAI);
    $('#btn-cam-demo').addEventListener('click', runCameraDemo);
    $('#btn-cam-add').addEventListener('click', confirmCamAdd);
    $('#btn-open-key').addEventListener('click', () => { refreshKeyUI(); openModal('modal-key'); });
    $('#btn-settings-key').addEventListener('click', () => { refreshKeyUI(); openModal('modal-key'); });
    $('#btn-key-save').addEventListener('click', () => { setGeminiKey($('#gemini-key-input').value); });
    $('#btn-key-clear').addEventListener('click', clearGeminiKey);
    $('#gemini-key-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); setGeminiKey($('#gemini-key-input').value); } });
    // 교차 확인(사진 AI + 음성)
    $('#btn-cam-voice-parse').addEventListener('click', () => parseVoiceCross($('#cam-voice-text').value));
    $('#cam-voice-text').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); parseVoiceCross($('#cam-voice-text').value); } });
    $('#btn-cam-voice-mic').addEventListener('click', () => startVoice('cam'));
    bindReviewBox('cam-review', 'camera');

    // 자동 기록 ② 음성
    $('#btn-voice').addEventListener('click', openVoiceModal);
    $('#btn-voice-mic').addEventListener('click', () => startVoice('voice'));
    $('#btn-voice-parse').addEventListener('click', () => parseVoiceText($('#voice-text').value));
    $('#voice-text').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); parseVoiceText($('#voice-text').value); } });
    $('#btn-voice-add').addEventListener('click', confirmVoiceAdd);
    $('#btn-voice-to-camera').addEventListener('click', () => { closeAllModals(); openCameraModal(); });
    bindReviewBox('voice-review', 'voice');

    // 리마인더 · 한 달 리포트
    $('#btn-remind-save').addEventListener('click', saveRemindersFromUI);
    $('#btn-notify-perm').addEventListener('click', requestNotifyPermission);
    $('#btn-ics').addEventListener('click', downloadReminderIcs);
    $('#btn-remind-test').addEventListener('click', previewReminder);
    $('#btn-month-txt').addEventListener('click', exportMonthReportTxt);
    $('#btn-month-print').addEventListener('click', printMonthReport);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllModals();
    });
  }

  // ─────────────────────────────────────────────
  // 초기화
  // ─────────────────────────────────────────────
  function init() {
    state = loadState();
    if (!state) {
      state = freshState('baekban', new Date());
      saveState();
    }
    renderStaticRefs();
    bindEvents();
    renderAll();
    refreshKeyUI();
    refreshNotifyUI();
    renderCamPreview();
    if (!remindTimer) remindTimer = setInterval(() => { try { checkReminders(); } catch (e) {} }, 30000);
  }

  // 서비스워커 등록 (오프라인 캐시)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    });
  }

  // 테스트·검증용 공개 API
  window.ZeroKitchen = {
    PRESETS,
    PAPERS,
    REPOS,
    FORMULAS,
    REASONS,
    ALPHA,
    AI_MODELS,
    Store: ZeroKitchenStore,
    ses,
    invNorm,
    weekdayCoeff,
    itemDailySeries,
    recommendOrder,
    calcReport,
    generateDemoLogs,
    quickOptions,
    fmtQty,
    stepForUnit,
    roundQty,
    getState: () => state,
    addLog,
    addLogsBatch,
    deleteLog,
    switchPreset,
    switchTab,
    saveSettings,
    exportCsv,
    exportBackup,
    reloadDemo,
    renderAll,
    // 카메라 AI · 음성 자동 기록
    getApiKey: getGeminiKey,
    setApiKey: setGeminiKey,
    clearApiKey: clearGeminiKey,
    parseVoice,
    parseVoiceText,
    parseVoiceCross,
    mergePhotoVoice,
    buildVoiceRows,
    runCameraDemo,
    runCameraAI,
    applyCameraResult,
    getCamRows: () => camRows,
    getVoiceRows: () => voiceRowsUi,
    extractQty,
    extractReason,
    // 리마인더 · 리포트
    normalizeReminders,
    buildReminderIcs,
    checkReminders,
    buildMonthReportText,
    getMonthReportText: () => lastMonthReportText
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
