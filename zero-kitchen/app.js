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
      createdAt: Date.now()
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || typeof s !== 'object' || !Array.isArray(s.items) || !Array.isArray(s.logs)) return null;
      if (!s.shop || typeof s.shop !== 'object') return null;
      if (typeof s.shop.costRatio !== 'number') s.shop.costRatio = 0.4;
      if (typeof s.shop.monthlyFoodCost !== 'number') s.shop.monthlyFoodCost = 0;
      if (typeof s.shop.preset !== 'string' || !PRESETS[s.shop.preset]) s.shop.preset = 'baekban';
      if (typeof s.savingsTarget !== 'number') s.savingsTarget = 0.35;
      if (typeof s.isDemo !== 'boolean') s.isDemo = false;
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
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      showToast('저장 공간이 부족해 기록을 저장하지 못했습니다.');
    }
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
      if (t.closest('[data-close-modal]')) { closeAllModals(); return; }
      if (t.classList && t.classList.contains('modal-backdrop')) { closeAllModals(); return; }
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
    deleteLog,
    switchPreset,
    switchTab,
    saveSettings,
    exportCsv,
    exportBackup,
    reloadDemo,
    renderAll
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
