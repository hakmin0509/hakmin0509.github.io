/* 벤더 브릿지 (VendorBridge) — 앱 로직
   ① 100점 MD 입점 합격 진단 ② 1장 입점 제안서 ③ 수익·수수료 계산기
   ④ 3자 NCNDA·MD 문구 템플릿 ⑤ 학술 근거·오픈소스
   가입·서버 없이 브라우저(localStorage)에만 저장됩니다. */
(function () {
  'use strict';

  /* ════════════════ 유틸 ════════════════ */
  const LS_KEY = 'vendorbridge-v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.prototype.slice.call((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { const n = Number(String(v == null ? '' : v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; };
  const won = (n) => '₩' + Math.round(n).toLocaleString('ko-KR');
  const pct = (x) => (isFinite(x) ? (x * 100).toFixed(1) : '0.0') + '%';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const isoToday = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const dateDot = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[1] + '. ' + Number(m[2]) + '. ' + Number(m[3]) + '.' : ''; };
  const dateKo = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? m[1] + '년 ' + Number(m[2]) + '월 ' + Number(m[3]) + '일' : '○년 ○월 ○일'; };
  const shortWon = (n) => { n = Math.round(n); if (n >= 100000000) return (n / 100000000).toFixed(n % 100000000 === 0 ? 0 : 1) + '억'; if (n >= 10000) return Math.round(n / 10000).toLocaleString('ko-KR') + '만'; return n.toLocaleString('ko-KR'); };
  const copy = (text, msg) => {
    const done = () => toast(msg || '복사했어요');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
    } else fallbackCopy(text, done);
  };
  function fallbackCopy(text, done) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); done();
    } catch (e) { toast('복사가 막혀 있어요. 길게 눌러 선택해 복사하세요'); }
  }
  let toastTimer = null;
  function toast(msg) {
    const el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 1900);
  }

  /* ════════════════ 상수: 채널 ════════════════ */
  const CHANNELS = [
    { id: 'coupang', name: '쿠팡', sub: '마켓플레이스 · 로켓그로스', fee: 8, range: '4~10%', kind: '온라인', note: '전국 단위 노출과 가격 경쟁이 치열하고, 로켓그로스는 물류·반품 부담이 별도입니다.' },
    { id: 'naver', name: '네이버 스마트스토어', sub: '쇼핑 검색 · 브랜드몰', fee: 3.6, range: '2~5%', kind: '온라인', note: '수수료 부담이 가장 적지만 검색·리뷰 운영을 직접 해야 합니다.' },
    { id: 'panpan', name: '판판대로', sub: '소상공인 라이브커머스 지원', fee: 0, range: '0% (정부 지원)', kind: '정부지원', note: '소상공인·중소기업 라이브커머스 방송을 무료로 지원합니다. 홈쇼핑 진입 전 방송 실적·반응을 쌓는 테스트에 좋습니다.' },
    { id: 'gongyoung', name: '공영홈쇼핑', sub: '중소기업 전용 TV홈쇼핑', fee: 26, range: '25~30% + 방송수수료', kind: '홈쇼핑', note: '중소기업 판로 지원이 목적인 채널입니다. 방송 편성과 방송수수료가 별도로 붙습니다.' },
    { id: 'imshopping', name: '아임쇼핑', sub: '중소기업·소상공인 홈쇼핑', fee: 24, range: '20~30%', kind: '홈쇼핑', note: 'T커머스·데이터방송 중심으로 진입장벽이 상대적으로 낮습니다.' },
    { id: 'dept', name: '백화점', sub: '롯데 · 신세계 · 현대 등', fee: 30, range: '25~35%', kind: '백화점', note: '입점 심사가 까다롭고 판매장 운영·VMD·판촉 비용이 별도입니다.' }
  ];
  const chById = (id) => CHANNELS.filter((c) => c.id === id)[0];

  /* ════════════════ 상수: 진단 문항 ════════════════ */
  const DIAG = {
    product: [
      { id: 'a1', title: '제품 차별성', max: 10,
        hint: 'Makhitha(2015): 유통 구매자가 가장 많이 본 기준은 품질 · 매력 · 디자인 · 독창성',
        fix: '10초 안에 "다른 제품과 뭐가 다른가"를 말할 수 있는 한 문장을 만들고, 그 문장을 제안서 첫 줄(hook)에 넣으세요.',
        opts: [
          { v: 10, t: '독보적', d: '시장에 없는 기능·성분·디자인 — MD가 처음 보는 제품' },
          { v: 7, t: '차별점 2가지 이상', d: '기존 제품과 다른 점을 10초 안에 설명 가능' },
          { v: 4, t: '가격·용량만 우위', d: '비슷한 제품이 많은데 싸거나 용량이 클 뿐' },
          { v: 0, t: '흔한 상품', d: '다른 곳에서 똑같은 제품을 팔고 있음' }
        ] },
      { id: 'a2', title: '타깃 고객과 구매 이유', max: 8,
        fix: '누가·언제·왜 사는지 한 문장으로 좁히고, 가능하면 실구매 후기·재구매율 같은 숫자를 하나 붙이세요.',
        opts: [
          { v: 8, t: '한 문장으로 명확 + 실구매 데이터', d: '"누가 왜 사는지"와 팔린 숫자가 같이 있음' },
          { v: 5, t: '타깃은 있으나 구매 이유가 약함', d: '누구인지는 아는데 "왜 이걸 사는가"가 흐림' },
          { v: 2, t: '타깃이 넓고 모호', d: '"20~60대 남녀 모두" 같은 수준' },
          { v: 0, t: '아직 정하지 못함', d: '만들고 나서 찾는 중' }
        ] },
      { id: 'a3', title: '패키지 · 첫인상', max: 6,
        hint: '매대·썸네일에서 3초 안에 눈에 띄어야 MD가 집어 듭니다',
        fix: '매대·썸네일에서 3초 안에 눈에 띄어야 합니다. 대표 사진 1장과 패키지 전면 카피를 먼저 정리하세요.',
        opts: [
          { v: 6, t: '눈에 띄고 바로 집어 듦', d: '매대에서 3초 안에 눈에 띄는 패키지·대표 사진' },
          { v: 4, t: '깔끔하지만 흔함', d: '나쁘지 않으나 다른 제품과 비슷해 보임' },
          { v: 1, t: '개선 필요', d: '패키지·사진이 급하게 만든 느낌' },
          { v: 0, t: '없음 / 미완성', d: '패키지나 대표 사진이 아직 없음' }
        ] },
      { id: 'a4', title: '판매 실적 · 근거', max: 6,
        hint: 'Jones et al.(2003): 실적과 제품 근거가 있는 기업만 바이어 검토로 넘어갔다',
        fix: '리뷰 20건 이상, 또는 시험성적서·수상·매출 자료 중 하나를 준비하세요. 없으면 체험단·소규모 판매로 근거를 먼저 만드세요.',
        opts: [
          { v: 6, t: '리뷰 100+ 또는 매출·수상 실적', d: '숫자로 보여 줄 수 있는 검증된 실적' },
          { v: 4, t: '리뷰 20+ 또는 자체 테스트 결과', d: '작지만 반응 데이터가 있음' },
          { v: 2, t: '소량 판매 · 지인 반응뿐', d: '팔린 적은 있으나 표본이 작음' },
          { v: 0, t: '판매 이력 없음', d: '아직 한 번도 팔아 보지 않음' }
        ] }
    ],
    compliance: [
      { id: 'd1', title: 'KC 인증 (전기·생활용품·유아용품)', max: 4,
        fix: '전기·생활용품·유아용품은 KC 인증(또는 안전확인 신고)이 없으면 온라인 입점도 막힙니다. 해당 여부를 먼저 확인하고, 비대상이면 "비대상 확인"을 근거와 함께 남기세요.',
        opts: [ { v: 4, t: '보유 / 비대상 확인' }, { v: 0, t: '없음 · 미확인' } ] },
      { id: 'd2', title: '식약처 허가 · 품목신고 (식품·화장품·의약외품)', max: 4,
        fix: '식품은 식품제조가공업 등록·품목보고, 화장품은 품목신고·책임판매업, 의약외품은 허가가 필요합니다. 온라인 판매는 신고 번호가 상세페이지에 있어야 합니다.',
        opts: [ { v: 4, t: '보유 / 비대상 확인' }, { v: 0, t: '없음 · 미확인' } ] },
      { id: 'd3', title: '특허 · 상표 · 디자인권', max: 3,
        fix: '상표 출원은 6~12개월 걸리므로 제품명·로고를 먼저 상표 검색하고 출원해 두세요. 출원 사실만으로도 MD에게 방어력을 보여 줍니다.',
        opts: [ { v: 3, t: '등록 · 출원' }, { v: 1, t: '준비 중' }, { v: 0, t: '없음' } ] },
      { id: 'd4', title: '표시 · 광고 기준 (원산지·성분·용량)', max: 2,
        fix: '원산지·성분·용량·보관법·제조원·반품 주소를 표시기준에 맞게 정리하세요. "최고·1등" 같은 표현은 근거 있는 표현으로 바꾸세요.',
        opts: [ { v: 2, t: '충족' }, { v: 0, t: '미흡' } ] },
      { id: 'd5', title: '시험성적서 · 안전확인', max: 2,
        fix: '자체 검사 성적서(성분·함량·미생물 등)나 공인기관 시험성적서가 있으면 제안서에 수치로 적으세요. 홈쇼핑 평가에서 품질 리스크를 낮춰 줍니다.',
        opts: [ { v: 2, t: '보유' }, { v: 0, t: '없음' } ] }
    ],
    supply: [
      { id: 'c3', title: '원자재 · 부자재 조달', max: 6,
        fix: '원자재 거래처를 2곳 이상 확보하고 최소 2주~1개월분 재고를 잡아 두세요. 대체 원료·부자재를 메모해 두면 심사에서 신뢰를 줍니다.',
        opts: [
          { v: 6, t: '거래처 2곳 이상 + 1개월 재고' },
          { v: 4, t: '거래처 1곳 + 2주 재고' },
          { v: 2, t: '수시 조달 · 재고 부족이 잦음' },
          { v: 0, t: '조달 계획 없음' }
        ] }
    ],
    ready: [
      { id: 'e1', title: '상세페이지 · 제품 사진', max: 4,
        fix: 'MD가 그대로 쓸 수 있는 상세페이지 1장과 대표 이미지 5컷(흰 배경·사용컷·성분컷·구성컷·패키지)을 준비하세요.',
        opts: [ { v: 4, t: 'MD가 바로 쓸 수 있음' }, { v: 2, t: '사진·초안만 있음' }, { v: 0, t: '없음' } ] },
      { id: 'e2', title: '샘플 보유', max: 3,
        fix: '샘플 5~10개를 미리 만들어 두세요. "요청 당일 발송"이 가능하면 회신률이 높아집니다.',
        opts: [ { v: 3, t: '즉시 발송 가능' }, { v: 2, t: '1주 내 가능' }, { v: 0, t: '없음' } ] },
      { id: 'e3', title: '사업자 · 정산 서류', max: 3,
        fix: '사업자등록증, 통장 사본, 세금계산서 발행 가능 여부, 반품·정산 조건을 한 장에 정리해 두세요.',
        opts: [ { v: 3, t: '사업자등록·통장·세금계산서 완비' }, { v: 1, t: '일부만 준비' }, { v: 0, t: '없음' } ] }
    ]
  };
  const QMAP = {};
  [].concat(DIAG.product, DIAG.supply, DIAG.compliance, DIAG.ready).forEach((q) => { QMAP[q.id] = q; });
  const RADIO_IDS = ['a1', 'a2', 'a3', 'a4', 'c3', 'd1', 'd2', 'd3', 'd4', 'd5', 'e1', 'e2', 'e3'];

  /* ════════════════ 상수: 계산기 프리셋 ════════════════ */
  const CALC_PRESETS = [
    { v: 0, name: '무료 진단', note: '점수·보완 항목만' },
    { v: 100000, name: '저가 진단 10만', note: '진단 + 보완 로드맵' },
    { v: 500000, name: '풀패키지 50만', note: '진단·제안서·MD 콘택트' },
    { v: 1000000, name: '풀패키지 100만', note: '계약·정산 확인까지' }
  ];
  const SCENARIO_SALES = [10000000, 30000000, 50000000, 100000000];
  const SCENARIO_RATES = [3, 4, 5];

  /* ════════════════ 상수: 학술 근거 · 오픈소스 ════════════════ */
  const PAPERS = [
    { num: '01', tag: '선정 기준 · 핵심', authors: 'Jones, S. C., Knotts, T. L., & Udell, G. G. (2003)',
      title: 'Supplier selection and development: The relationship between small manufacturing enterprises and mass merchandisers',
      journal: 'New England Journal of Entrepreneurship, 6(1), 33–41',
      doi: '10.1108/neje-06-01-2003-b005',
      key: '1,690개 중소 제조사를 대상으로 한 유통 바이어 선정 프로그램 분석. 기업 평가(34문항)와 제품 평가(41개 항목)가 모두 높아야 통과했고, 참여 기업의 약 5%만 전국 유통 바이어에게 수락됐습니다. 기업×제품 결합 효과가 가장 컸습니다(설명력 28.5%).',
      use: '100점 진단의 5개 영역 — 제품 경쟁력(PER, 30점)과 공급 안정성·인증·준비도(FAR, 45점)를 함께 봅니다.' },
    { num: '02', tag: '유통 구매자 기준', authors: 'Makhitha, K. M. (2015)',
      title: 'Marketing of Craft to Retailers: Understanding Their Buying Process, Supplier Selection Criteria and Information Sources Used',
      journal: 'International Business & Economics Research Journal (IBER), 14(6), 791–806',
      doi: '10.19030/iber.v14i6.9486',
      key: '소매 구매자 233명 조사. 가장 중시한 공급자 선정 기준은 제품 품질, 흥미로움·매력, 스타일·디자인, 독창성이었습니다. 정보원은 기존 판매 기록, 바이어 경험, 샘플을 들고 방문하는 영업사원이었습니다.',
      use: '제품 차별성·패키지·판매 실적(리뷰) 항목과 "샘플 즉시 발송" 항목의 근거입니다.' },
    { num: '03', tag: '홈쇼핑 진입장벽', authors: '조춘한, 서진형, 조영신, 김현아 (2022)',
      title: 'TV홈쇼핑 시장과 중소기업 편성 비중에 대한 중소기업 및 소상공인 활성화 정책 제언 연구',
      journal: 'e-비즈니스연구, 23(5), 3–23',
      doi: '10.20462/tebs.2022.10.23.5.3',
      key: 'TV홈쇼핑은 매출이 검증된 중소기업 제품 위주로 편성해 신규 중소기업의 진입장벽이 높습니다. 재방송 확대와 중소기업 판로 지원 채널·정책 공조를 제안합니다.',
      use: '홈쇼핑에 바로 도전하기보다 온라인·라이브커머스(판판대로)로 실적을 쌓고 공영홈쇼핑·아임쇼핑 순서로 가도록 권하는 추천 로직.' },
    { num: '04', tag: '소비자 구매 요인', authors: '채정화, 이영주 (2018)',
      title: 'TV홈쇼핑을 통한 중소기업제품 구매 결정요인에 관한 연구',
      journal: 'Journal of Channel and Retailing, 23(3), 81–106',
      doi: '10.17657/jcr.2018.07.31.4',
      key: '설문 424명. 중소기업 제품 구매자는 남성·50대·기혼 비중이 높고, "중소기업을 도와야 한다"는 인식과 합리적 쇼핑 행위가 구매 가능성을 높였습니다. 가격경쟁력과 함께 품질도 결정 요인입니다.',
      use: '제안서의 타깃 고객·채널 선택 문구와 "가격만이 아니라 품질 근거(시험·인증)를 함께 쓰라"는 보완 조언.' },
    { num: '05', tag: '협력업체 평가체계', authors: '문제옥 (2015)',
      title: '홈쇼핑 업종에서의 협력업체 선정과 평가체계',
      journal: '벤처창업연구, 10(4), 147–155',
      doi: '10.16972/apjbve.10.4.201508.147',
      key: '홈쇼핑은 매월 평균 16,000종의 신상품을 판매합니다. 협력업체 선정·평가체계를 적용한 결과 불량 반품 10.3%, PL(제조물책임) 11.7%가 줄었습니다.',
      use: '공급 안정성·인증·표시광고·시험성적서 항목 — 반품·PL 리스크를 낮추는 준비가 곧 입점 점수라는 근거.' }
  ];
  const OSS = [
    { repo: 'ayushh-3006/DealFlow', url: 'https://github.com/ayushh-3006/DealFlow', meta: 'TypeScript · B2B 매칭 해커톤 프로젝트',
      desc: '자연어 NEED/OFFER를 구조화하고, 자격 게이트(인증·지역·MOQ·가격)를 통과한 후보만 100점 적합도(역량 35·상업성 30·수량 25·상호 10)로 점수를 매기는 설명가능 B2B 플랫폼.',
      use: '→ 100점 점수 분해와 탈락 사유(보완 항목)를 함께 보여 주는 결과 화면 구성에 참고.' },
    { repo: 'NouarSalhEddine/HubLink', url: 'https://github.com/NouarSalhEddine/HubLink', meta: 'TypeScript · NestJS/Next.js 모노레포',
      desc: '인증된 기업이 공급사를 찾아 RFQ(견적요청)를 발행하고 실시간 채팅·딜 성사까지 이어 가는 B2B 마켓플레이스. pgvector 기반 의미 매칭으로 공급사 적합도를 점수화.',
      use: '→ 공급사–바이어 연결 구조와 "적합도 점수 + 이유 설명" 개념.' },
    { repo: 'deeg9/StackMatch', url: 'https://github.com/deeg9/StackMatch', meta: 'TypeScript · MIT',
      desc: '구매자가 RFQ를 올리고 벤더가 제안으로 경쟁하는 3자(구매자·벤더·플랫폼) B2B 소프트웨어 마켓플레이스(v1).',
      use: '→ RFQ ↔ 제안 비교 구조와 제조사·중개사·채널의 3자 역할 모델.' },
    { repo: 'YoinkGecko/ai-matchmaking-platform', url: 'https://github.com/YoinkGecko/ai-matchmaking-platform', meta: 'JavaScript · "Wisdom Match"',
      desc: '클라이언트가 요구사항을 올리면 공급사 제안을 임베딩 + LLM + 비즈니스 룰 하이브리드로 순위 매기고 이유를 설명하는 B2B 조달 매칭 플랫폼.',
      use: '→ 서버·임베딩 없이도 룰 기반 점수와 설명을 붙이는 방식.' }
  ];

  /* ════════════════ 상태 ════════════════ */
  function defaultState() {
    return {
      tab: 'diag',
      diag: {
        a1: null, a2: null, a3: null, a4: null,
        price: 29900, supply: 12900, cost: 6000, ship: 1500,
        channel: 'coupang', fee: 8,
        daily: 100, moq: 100, lead: 7, c3: null,
        d1: null, d2: null, d3: null, d4: null, d5: null,
        e1: null, e2: null, e3: null
      },
      prop: {
        brand: '', product: '', category: '', hook: '',
        p1: '', p2: '', p3: '',
        target: '', problem: '', diff: '',
        price: '', supply: '', moq: '', daily: '', lead: '', shelf: '',
        cert: '', refs: '', company: '', ship: '', contact: '', channel: 'all'
      },
      calc: { setup: 500000, rate: 4, monthly: 30000000, months: 24, channels: 1 },
      ncnda: { brand: '', rep: '', vendor: '벤더 브릿지', vendorRep: '', retailer: '', product: '', rate: 4, term: 24, keepYears: 3, court: '서울중앙지방법원', date: isoToday(), note: '' }
    };
  }
  let state = defaultState();

  function load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      const d = defaultState();
      ['diag', 'prop', 'calc', 'ncnda'].forEach((k) => { if (s && s[k] && typeof s[k] === 'object') Object.assign(d[k], s[k]); });
      if (['diag', 'prop', 'calc', 'ncnda', 'evidence'].indexOf(s.tab) >= 0) d.tab = s.tab;
      state = d;
    } catch (e) { /* 손상된 저장값은 무시 */ }
  }
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가(사생활 모드) */ } }
  function setPath(path, value) {
    const parts = path.split('.'); let o = state;
    for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    o[parts[parts.length - 1]] = value;
  }

  /* ════════════════ 셸 ════════════════ */
  const TABS = [
    { id: 'diag', num: '1', name: '입점 진단' },
    { id: 'proposal', num: '2', name: '제안서' },
    { id: 'calc', num: '3', name: '수익 계산기' },
    { id: 'ncnda', num: '4', name: '확약서·문구' },
    { id: 'evidence', num: '5', name: '근거' }
  ];
  const BRAND_SVG = '<svg class="brand-mark" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="vbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#122a5e"/><stop offset="1" stop-color="#316cd6"/></linearGradient></defs><rect width="64" height="64" rx="15" fill="url(#vbg)"/><rect x="14" y="19" width="5.5" height="25" rx="2.4" fill="#fff"/><rect x="44.5" y="19" width="5.5" height="25" rx="2.4" fill="#fff"/><path d="M19.5 36a12.5 12.5 0 0 1 25 0" fill="none" stroke="#fff" stroke-width="3.6"/><rect x="10" y="40" width="44" height="5.6" rx="2.6" fill="#fff"/><rect x="26" y="25.5" width="12" height="14.5" rx="2.6" fill="#f6b04a"/><rect x="30.8" y="25.5" width="2.6" height="14.5" fill="#fff4de"/></svg>';

  function shellHTML() {
    return '' +
      '<header class="topbar"><div class="topbar-in">' +
        '<a class="brand" href="#" data-action="tab" data-tab="diag" aria-label="벤더 브릿지 홈">' + BRAND_SVG +
          '<span class="brand-name"><b>벤더 브릿지</b><small>VendorBridge</small></span></a>' +
        '<div class="top-actions">' +
          '<span class="saved-chip" title="입력한 내용은 이 브라우저에만 저장됩니다">이 기기에 자동 저장</span>' +
          '<a class="link-ghost intro-link" href="./intro.html">소개</a>' +
        '</div>' +
      '</div></header>' +
      '<nav class="tabbar" aria-label="도구 선택"><div class="tabs" role="tablist">' +
        TABS.map((t) => '<button class="tab" type="button" role="tab" data-action="tab" data-tab="' + t.id + '" aria-selected="false"><span class="num">' + t.num + '</span>' + t.name + '</button>').join('') +
      '</div></nav>' +
      '<main class="app-main">' +
        '<section class="pane" id="pane-diag" role="tabpanel" aria-label="100점 입점 진단" hidden></section>' +
        '<section class="pane" id="pane-proposal" role="tabpanel" aria-label="1장 입점 제안서" hidden></section>' +
        '<section class="pane" id="pane-calc" role="tabpanel" aria-label="수익·수수료 계산기" hidden></section>' +
        '<section class="pane" id="pane-ncnda" role="tabpanel" aria-label="확약서와 문구" hidden></section>' +
        '<section class="pane" id="pane-evidence" role="tabpanel" aria-label="학술 근거와 오픈소스" hidden></section>' +
      '</main>' +
      '<footer class="foot"><div class="foot-in"><b>벤더 브릿지 (VendorBridge)</b><span>소규모 브랜드 → 유통 채널 입점 실무 데스크</span><span class="sp"></span><span>입력 내용은 이 브라우저에만 저장되며 서버로 보내지 않습니다.</span></div></footer>' +
      '<div class="toast" id="toast" role="status" aria-live="polite"></div>';
  }

  /* ════════════════ ① 진단 ════════════════ */
  function paneDiagHTML() {
    return '' +
      '<div class="pane-head"><div class="pane-kicker">Step 1 · 100점 입점 진단</div>' +
        '<h1>100점 MD 입점 합격 진단</h1>' +
        '<p>유통 바이어가 실제로 보는 기업(FAR)과 제품(PER) 기준으로 항목을 고르면 100점 입점 점수, 우선 보완 항목, 채널별 수수료 감당 여부를 즉시 계산합니다.</p></div>' +
      '<div class="split wide-left">' +
        '<div class="card" id="diagForm"></div>' +
        '<div class="diag-result"><div id="diagResult"></div></div>' +
      '</div>';
  }

  function qblockHTML(q) {
    return '<div class="qblock" data-q="' + q.id + '">' +
      '<div class="qhead"><b>' + esc(q.title) + '</b><span class="pts" data-pts="' + q.id + '">0 / ' + q.max + '점</span>' +
      (q.hint ? '<span class="hint">' + esc(q.hint) + '</span>' : '') + '</div>' +
      '<div class="opts">' +
      q.opts.map((o, i) => '<button type="button" class="opt" data-action="pick" data-group="' + q.id + '" data-val="' + i + '" aria-pressed="false"><span class="ot">' + esc(o.t) + '</span>' + (o.d ? '<span class="od">' + esc(o.d) + '</span>' : '') + '</button>').join('') +
      '</div></div>';
  }
  function secHead(title, max) {
    return '<div class="qblock sec"><div class="qhead"><b>' + title + '</b><span class="pts">' + max + '점</span></div></div>';
  }
  function diagFormHTML() {
    const d = state.diag;
    const chOpts = CHANNELS.map((c) => '<option value="' + c.id + '"' + (d.channel === c.id ? ' selected' : '') + '>' + c.name + ' (기본 ' + c.fee + '%)</option>').join('');
    return '' +
      '<div class="card-h"><span class="ico">🧭</span><div><h2>진단 항목 입력</h2><p class="sub">고르는 즉시 점수가 바뀝니다 · 13문항</p></div></div>' +
      '<div class="btn-row" style="margin-bottom:10px"><button class="btn btn-ghost btn-sm" type="button" data-action="diag-sample">예시 답안 보기</button><button class="btn btn-ghost btn-sm" type="button" data-action="diag-reset">초기화</button></div>' +

      secHead('① 제품 경쟁력', 30) +
      DIAG.product.map(qblockHTML).join('') +

      '<div class="qblock sec"><div class="qhead"><b>② 경제성 · 수수료 감당</b><span class="pts" id="ptsEcon">0 / 25점</span><span class="hint">소비자가에서 수수료를 뗀 뒤 원가·물류비를 빼도 남는지 봅니다. 목표 마진율 30% 이상.</span></div>' +
        '<label class="field"><span class="lbl">목표 채널 <em>채널을 고르면 기본 수수료율이 들어갑니다</em></span>' +
          '<select class="select" id="diagChannel" data-bind="diag.channel">' + chOpts + '</select></label>' +
        '<div class="row3">' +
          '<label class="field"><span class="lbl">소비자가</span><div class="input-affix" data-unit="원"><input class="input" type="number" inputmode="numeric" min="0" step="100" data-bind="diag.price" data-type="num" value="' + esc(d.price) + '"></div></label>' +
          '<label class="field"><span class="lbl">공급가(납품가)</span><div class="input-affix" data-unit="원"><input class="input" type="number" inputmode="numeric" min="0" step="100" data-bind="diag.supply" data-type="num" value="' + esc(d.supply) + '"></div></label>' +
          '<label class="field"><span class="lbl">채널 수수료율</span><div class="input-affix" data-unit="%"><input class="input" id="diagFee" type="number" inputmode="decimal" min="0" max="60" step="0.5" data-bind="diag.fee" data-type="num" value="' + esc(d.fee) + '"></div></label>' +
        '</div>' +
        '<div class="row2">' +
          '<label class="field"><span class="lbl">제조 원가 <em>개당</em></span><div class="input-affix" data-unit="원"><input class="input" type="number" inputmode="numeric" min="0" step="100" data-bind="diag.cost" data-type="num" value="' + esc(d.cost) + '"></div></label>' +
          '<label class="field"><span class="lbl">물류·반품 단가 <em>개당</em></span><div class="input-affix" data-unit="원"><input class="input" type="number" inputmode="numeric" min="0" step="100" data-bind="diag.ship" data-type="num" value="' + esc(d.ship) + '"></div></label>' +
        '</div>' +
        '<div class="callout" id="diagEconLive"></div>' +
      '</div>' +

      '<div class="qblock sec"><div class="qhead"><b>③ 공급 안정성</b><span class="pts" id="ptsSupply">0 / 20점</span><span class="hint">MD는 "하루에 몇 개를 꾸준히 낼 수 있나"를 가장 먼저 확인합니다.</span></div>' +
        '<div class="row3">' +
          '<label class="field"><span class="lbl">일일 생산량</span><div class="input-affix" data-unit="개"><input class="input" type="number" inputmode="numeric" min="0" step="10" data-bind="diag.daily" data-type="num" value="' + esc(d.daily) + '"></div></label>' +
          '<label class="field"><span class="lbl">MOQ <em>최소 주문</em></span><div class="input-affix" data-unit="개"><input class="input" type="number" inputmode="numeric" min="0" step="10" data-bind="diag.moq" data-type="num" value="' + esc(d.moq) + '"></div></label>' +
          '<label class="field"><span class="lbl">납기</span><div class="input-affix" data-unit="일"><input class="input" type="number" inputmode="numeric" min="0" step="1" data-bind="diag.lead" data-type="num" value="' + esc(d.lead) + '"></div></label>' +
        '</div>' +
        DIAG.supply.map(qblockHTML).join('') +
      '</div>' +

      secHead('④ 인증 · 컴플라이언스', 15) +
      DIAG.compliance.map(qblockHTML).join('') +

      secHead('⑤ MD 실무 준비도', 10) +
      DIAG.ready.map(qblockHTML).join('') +

      '<p class="note">수수료율은 통상 알려진 범위(쿠팡 4~10% · 네이버 2~5% · 홈쇼핑 20~30% · 백화점 25~35% · 판판대로 0%)의 기본값입니다. 실제 계약 조건에 맞게 수정하세요. 점수는 Jones et al.(2003)의 기업·제품 이중 평가와 Makhitha(2015), 문제옥(2015)의 평가 기준을 참고해 자체 설계한 휴리스틱이며 공식 심사 결과가 아닙니다.</p>';
  }

  function scoreQ(q, d) {
    const idx = d[q.id];
    if (idx === null || idx === undefined || !q.opts[idx]) return { earned: 0, answered: false, idx: null };
    return { earned: q.opts[idx].v, answered: true, idx: idx };
  }

  function verdictOf(margin, cover) {
    if (!cover) return { t: '공급가 초과', cls: 'b-bad' };
    if (margin >= 0.25) return { t: '추천', cls: 'b-good' };
    if (margin >= 0.15) return { t: '가능', cls: 'b-good' };
    if (margin >= 0.05) return { t: '여유 적음', cls: 'b-mid' };
    if (margin >= 0) return { t: '간신히 가능', cls: 'b-mid' };
    return { t: '수수료 감당 불가', cls: 'b-bad' };
  }
  function gradeOf(t) {
    if (t >= 85) return { g: 'A', label: 'A · 상위권', msg: '지금 바로 MD에게 제안할 수 있는 수준입니다. 1장 제안서와 샘플을 준비해 콜드메일을 보내세요.' };
    if (t >= 70) return { g: 'B', label: 'B · 보완 후 도전', msg: '아래 우선 보완 항목 2~3개만 고치면 충분히 통합니다. 고친 뒤 다시 진단해 보세요.' };
    if (t >= 55) return { g: 'C', label: 'C · 준비 중', msg: '차별성·마진·생산능력 중 약한 고리부터 하나씩 채우세요. 온라인 채널부터 작게 시작하는 편이 좋습니다.' };
    return { g: 'D', label: 'D · 기초 정비', msg: '바로 제안하면 회신이 거의 오지 않습니다. 점수 카드의 1순위 항목부터 정리하세요.' };
  }

  function evalDiag(d) {
    const per = {};
    let product = 0, compliance = 0, ready = 0, answeredCount = 0;
    DIAG.product.forEach((q) => { const s = scoreQ(q, d); per[q.id] = s; product += s.earned; if (s.answered) answeredCount++; });
    [].concat(DIAG.compliance).forEach((q) => { const s = scoreQ(q, d); per[q.id] = s; compliance += s.earned; if (s.answered) answeredCount++; });
    DIAG.ready.forEach((q) => { const s = scoreQ(q, d); per[q.id] = s; ready += s.earned; if (s.answered) answeredCount++; });
    const c3s = scoreQ(QMAP.c3, d); per.c3 = c3s; if (c3s.answered) answeredCount++;

    const P = num(d.price), S = num(d.supply), C = num(d.cost), L = num(d.ship), f = clamp(num(d.fee), 0, 60);
    const settle = P * (1 - f / 100);
    const unit = settle - (C + L);
    const margin = P > 0 ? unit / P : 0;
    const supplyRatio = P > 0 ? S / P : 0;
    let mScore = margin >= 0.30 ? 15 : margin >= 0.20 ? 11 : margin >= 0.12 ? 7 : margin >= 0.05 ? 3 : margin > 0 ? 1 : 0;
    if (P <= 0) mScore = 0;
    const head = 1 - f / 100;
    let sScore = 0;
    if (P > 0 && S > 0) sScore = supplyRatio <= head * 0.8 ? 10 : supplyRatio <= head * 0.9 ? 8 : supplyRatio <= head ? 5 : supplyRatio <= head * 1.05 ? 2 : 0;

    const daily = num(d.daily), moq = num(d.moq), lead = num(d.lead);
    let c1 = daily >= 100 ? 8 : daily >= 30 ? 6 : daily >= 10 ? 3 : daily > 0 ? 1 : 0;
    if (moq > 1000) c1 = Math.max(0, c1 - 3); else if (moq > 300) c1 = Math.max(0, c1 - 2); else if (moq > 100) c1 = Math.max(0, c1 - 1);
    const c2 = lead > 0 ? (lead <= 7 ? 6 : lead <= 14 ? 4 : lead <= 30 ? 2 : 1) : 0;

    const supply = c1 + c2 + c3s.earned;
    const econ = mScore + sScore;
    const total = product + econ + supply + compliance + ready;

    const cats = [
      { key: 'product', name: '제품 경쟁력', score: product, max: 30 },
      { key: 'econ', name: '경제성·수수료', score: econ, max: 25 },
      { key: 'supply', name: '공급 안정성', score: supply, max: 20 },
      { key: 'compliance', name: '인증·컴플라이언스', score: compliance, max: 15 },
      { key: 'ready', name: 'MD 준비도', score: ready, max: 10 }
    ];

    const gaps = [];
    const addQ = (q, s) => { if (s.earned < q.max) gaps.push({ title: q.title, gain: q.max - s.earned, fix: q.fix, un: !s.answered }); };
    DIAG.product.forEach((q) => addQ(q, per[q.id]));
    if (mScore < 15) gaps.push({ title: '수수료 차감 후 마진율', gain: 15 - mScore, un: P <= 0,
      fix: '지금 수수료 ' + f + '%를 떼면 마진율이 ' + pct(margin) + '입니다. 목표는 30% 이상 — 공급가 인상, 원가·물류비 절감, 수수료율이 낮은 채널(네이버 3.6%) 순으로 조정하세요.' });
    if (sScore < 10) gaps.push({ title: '공급가율 (공급가 ÷ 소비자가)', gain: 10 - sScore, un: P <= 0 || S <= 0,
      fix: '공급가율이 ' + pct(supplyRatio) + '입니다. ' + f + '% 수수료를 내고도 채널에 여유가 남으려면 공급가율을 ' + Math.round((1 - f / 100) * 80) + '% 이하(공급가 ' + won(P * (1 - f / 100) * 0.8) + ' 이하)로 맞추세요.' });
    if (c1 < 8) gaps.push({ title: '일일 생산량 · MOQ', gain: 8 - c1, un: daily <= 0,
      fix: 'MD는 "하루에 몇 개를 꾸준히 낼 수 있나"를 먼저 봅니다. 일일 100개 이상·MOQ 100개 이하가 홈쇼핑 편성의 기본선이고, 온라인은 MOQ 300개 이하까지 조정하면 통합니다.' });
    if (c2 < 6) gaps.push({ title: '납기', gain: 6 - c2, un: lead <= 0,
      fix: '주문 후 7일 이내 출고를 목표로 하세요. 외주 생산이면 위탁 공장의 월 생산 슬롯을 미리 확보하고 납기표를 제안서에 적으세요.' });
    addQ(QMAP.c3, c3s);
    DIAG.compliance.forEach((q) => addQ(q, per[q.id]));
    DIAG.ready.forEach((q) => addQ(q, per[q.id]));
    gaps.sort((a, b) => b.gain - a.gain);

    const rows = CHANNELS.map((ch) => {
      const st = P * (1 - ch.fee / 100);
      const u = st - (C + L);
      const mg = P > 0 ? u / P : 0;
      const cover = S > 0 ? S <= st + 0.5 : true;
      return { ch: ch, settle: st, unit: u, margin: mg, cover: cover, verdict: verdictOf(mg, cover) };
    });

    const homeRows = rows.filter((r) => r.ch.kind === '홈쇼핑' || r.ch.kind === '백화점');
    const homeOk = homeRows.filter((r) => r.margin >= 0.10 && r.cover);
    const onlineRows = rows.filter((r) => r.ch.kind === '온라인');
    const onlineOk = onlineRows.filter((r) => r.margin >= 0.10 && r.cover);
    const advice = [];
    if (P > 0) {
      if (homeOk.length === 0) {
        advice.push({ i: '🎯', warn: true, html: '지금 가격 구조로는 <b>홈쇼핑·백화점(수수료 24~30%)</b>을 감당하기 어렵습니다. 쿠팡·네이버로 판매·리뷰를 쌓고, <b>판판대로</b>(무료 라이브커머스 지원)로 방송 반응을 먼저 확인한 뒤 공급가를 조정해 <b>공영홈쇼핑·아임쇼핑</b>에 재도전하는 순서를 권합니다.' });
      } else {
        advice.push({ i: '🎯', warn: false, html: '<b>홈쇼핑 수수료(24~26%)까지 감당 가능한 구조</b>입니다. 중소기업 판로 채널인 <b>공영홈쇼핑·아임쇼핑</b>을 먼저 제안하고, 쿠팡·네이버는 리뷰 기반을 만들며 병행하세요.' });
      }
      if (onlineOk.length === 0) {
        advice.push({ i: '⚠️', warn: true, html: '<b>온라인 채널(쿠팡 8%·네이버 3.6%)에서도 마진이 남지 않습니다.</b> 원가·물류비를 낮추거나 소비자가를 재설정한 뒤 다시 진단하세요.' });
      }
    } else {
      advice.push({ i: '💡', warn: true, html: '<b>소비자가·공급가·원가</b>를 입력하면 채널별 수수료 감당 여부를 계산해 드립니다.' });
    }
    const d1s = per.d1, d2s = per.d2;
    if ((d1s.answered && d1s.earned === 0) || (d2s.answered && d2s.earned === 0)) {
      advice.push({ i: '📜', warn: true, html: '인증이 없으면 홈쇼핑 편성과 온라인 카테고리 입점이 막힙니다. 인증 전에는 <b>판판대로</b> 라이브커머스나 자사몰로 먼저 반응을 확인하세요.' });
    }
    if (total < 70 && gaps.length) {
      advice.push({ i: '🛠', warn: false, html: '1순위 보완 항목 <b>' + esc(gaps[0].title) + ' (+' + gaps[0].gain + '점)</b>부터 하나만 끝내도 등급이 올라갑니다.' });
    }
    if (total >= 85 && gaps.length === 0) {
      advice.push({ i: '🚀', warn: false, html: '만점입니다. 제안서 탭에서 1장 제안서를 만들고 <b>온라인 MD → 홈쇼핑 MD</b> 순서로 보내세요.' });
    }
    const unanswered = RADIO_IDS.filter((id) => per[id] && !per[id].answered).length;

    return {
      total: total, grade: gradeOf(total), cats: cats, gaps: gaps, rows: rows, advice: advice,
      unanswered: unanswered,
      econ: { P: P, S: S, C: C, L: L, f: f, settle: settle, unit: unit, margin: margin, supplyRatio: supplyRatio, mScore: mScore, sScore: sScore },
      supplyDetail: { c1: c1, c2: c2, c3: c3s.earned, daily: daily, moq: moq, lead: lead }
    };
  }

  function diagResultHTML(r) {
    const C = 2 * Math.PI * 52;
    const dash = C * clamp(r.total, 0, 100) / 100;
    const g = r.grade;
    let h = '';
    h += '<div class="score-hero"><div class="ring-wrap"><svg viewBox="0 0 120 120" aria-hidden="true">' +
      '<circle class="ring-bg" cx="60" cy="60" r="52"></circle>' +
      '<circle class="ring-fg" cx="60" cy="60" r="52" stroke-dasharray="' + dash.toFixed(1) + ' ' + C.toFixed(1) + '"></circle></svg>' +
      '<div class="ring-center"><b>' + r.total + '</b><span>/ 100점</span></div></div>' +
      '<div><div class="grade-line">' + esc(g.label) + '</div><h2>MD 입점 점수 ' + r.total + '점</h2><p>' + esc(g.msg) + '</p></div></div>';

    h += '<div class="card" style="margin-top:12px"><div class="sec-title"><h3>영역별 점수</h3><span class="ln"></span>' +
      (r.unanswered ? '<span class="cnt">미선택 ' + r.unanswered + '문항</span>' : '') + '</div><div class="cat-bars">';
    r.cats.forEach((c) => {
      const ratio = c.max ? c.score / c.max : 0;
      h += '<div class="cat-row' + (ratio < 0.6 ? ' low' : '') + '"><span class="cl">' + esc(c.name) + '</span><span class="bar"><i style="width:' + Math.round(ratio * 100) + '%"></i></span><span class="cv">' + c.score + '<small> / ' + c.max + '</small></span></div>';
    });
    h += '</div>';
    if (r.unanswered) h += '<p class="note">미선택 ' + r.unanswered + '문항은 0점으로 계산됩니다. 선택하면 점수가 바로 올라갑니다.</p>';
    h += '</div>';

    h += '<div class="card"><div class="sec-title"><h3>우선 보완 항목</h3>' + (r.gaps.length ? '<span class="cnt">' + r.gaps.length + '개</span>' : '') + '<span class="ln"></span></div>';
    if (!r.gaps.length) {
      h += '<div class="gap-empty">보완할 항목이 없습니다. 만점입니다 🎉</div>';
    } else {
      h += '<div class="gap-list">';
      r.gaps.slice(0, 5).forEach((gp, i) => {
        h += '<div class="gap-item' + (gp.un ? ' un' : '') + '"><div class="rank">' + (i + 1) + '</div><div><h4>' + esc(gp.title) +
          (gp.un ? '<em class="na">미선택</em>' : '<em>+' + gp.gain + '점</em>') + '</h4><p>' + esc(gp.fix) + '</p></div></div>';
      });
      h += '</div>';
      if (r.gaps.length > 5) h += '<p class="note">그 밖에 ' + (r.gaps.length - 5) + '개 항목이 더 있습니다. 위 5개부터 순서대로 처리하세요.</p>';
    }
    h += '</div>';

    h += '<div class="card"><div class="sec-title"><h3>채널별 수수료 감당 체크</h3><span class="ln"></span></div><div class="ch-list">';
    const goodKeys = {};
    r.rows.filter((x) => x.margin >= 0.15 && x.cover).forEach((x) => { goodKeys[x.ch.id] = 1; });
    r.rows.forEach((x) => {
      const cls = x.verdict.cls;
      const top = goodKeys[x.ch.id] ? ' top' : '';
      const dead = (x.margin < 0 || !x.cover) ? ' dead' : '';
      h += '<div class="ch-card' + top + dead + '"><div><div class="chn">' + esc(x.ch.name) + ' <span class="chsub">' + esc(x.ch.sub) + '</span></div>' +
        '<div class="chsub">수수료 ' + esc(x.ch.range) + ' · 기본 ' + x.ch.fee + '%</div></div>' +
        '<span class="badge ' + cls + '">' + esc(x.verdict.t) + '</span>' +
        '<div class="ch-metrics"><span>채널 정산 <b>' + won(x.settle) + '</b></span><span>단위 이익 <b>' + won(x.unit) + '</b></span><span>마진율 <b>' + pct(x.margin) + '</b></span>' +
        (x.cover ? '' : '<span style="color:var(--red);font-weight:750">공급가 ' + won(r.econ.S) + ' > 정산가</span>') + '</div></div>';
    });
    h += '</div><div class="advice" style="margin-top:10px">';
    r.advice.forEach((a) => { h += '<p class="' + (a.warn ? 'warn' : '') + '"><span class="ai">' + a.i + '</span><span>' + a.html + '</span></p>'; });
    h += '</div>';
    h += '<p class="note">계산식: 채널 정산가 = 소비자가 × (1 − 수수료율), 단위 이익 = 정산가 − (제조 원가 + 물류·반품), 마진율 = 단위 이익 ÷ 소비자가. 수수료율은 통상 범위의 기본값이며 실제 계약 조건으로 수정하세요.</p>';
    h += '<div class="btn-row" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="copy-diag">진단 결과 복사</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="goto" data-tab="proposal">제안서 만들기 →</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="goto" data-tab="evidence">근거 보기</button></div>';
    h += '</div>';
    return h;
  }

  function refreshDiag() {
    const d = state.diag;
    $$('#pane-diag .opt').forEach((b) => {
      const on = d[b.dataset.group] !== null && d[b.dataset.group] !== undefined && Number(d[b.dataset.group]) === Number(b.dataset.val);
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    const r = evalDiag(d);
    // 문항별 점수 배지
    RADIO_IDS.forEach((id) => {
      const q = QMAP[id]; const s = scoreQ(q, d);
      const el = $('[data-pts="' + id + '"]');
      if (el) { el.textContent = s.earned + ' / ' + q.max + '점'; el.classList.toggle('ok', s.earned === q.max); }
    });
    const pe = $('#ptsEcon'); if (pe) { pe.textContent = (r.econ.mScore + r.econ.sScore) + ' / 25점'; pe.classList.toggle('ok', r.econ.mScore + r.econ.sScore === 25); }
    const ps = $('#ptsSupply'); if (ps) { ps.textContent = (r.supplyDetail.c1 + r.supplyDetail.c2 + r.supplyDetail.c3) + ' / 20점'; ps.classList.toggle('ok', r.supplyDetail.c1 + r.supplyDetail.c2 + r.supplyDetail.c3 === 20); }
    const live = $('#diagEconLive');
    if (live) {
      const e = r.econ;
      live.innerHTML = e.P > 0
        ? '<b>수수료 ' + e.f + '% 차감 후</b> 정산 ' + won(e.settle) + ' · 단위 이익 <b>' + won(e.unit) + '</b> · 마진율 <b>' + pct(e.margin) + '</b> · 공급가율 ' + pct(e.supplyRatio)
        : '소비자가·공급가·원가를 입력해 주세요.';
    }
    const dr = $('#diagResult'); if (dr) dr.innerHTML = diagResultHTML(r);
  }

  function diagText(r) {
    const L = [];
    L.push('[벤더 브릿지] 100점 MD 입점 진단 결과');
    L.push('점수: ' + r.total + '/100 — ' + r.grade.label);
    L.push('');
    L.push('■ 영역별 점수');
    r.cats.forEach((c) => L.push('· ' + c.name + ': ' + c.score + '/' + c.max));
    L.push('');
    L.push('■ 우선 보완 항목');
    if (!r.gaps.length) L.push('· 없음 (만점)');
    r.gaps.slice(0, 5).forEach((gp, i) => { L.push((i + 1) + '. ' + gp.title + (gp.un ? ' [미선택]' : ' (+' + gp.gain + '점)')); L.push('   → ' + gp.fix); });
    L.push('');
    L.push('■ 채널별 수수료 감당 체크 (소비자가 ' + won(r.econ.P) + ' · 원가 ' + won(r.econ.C) + ' · 물류 ' + won(r.econ.L) + ')');
    r.rows.forEach((x) => L.push('· ' + x.ch.name + ' (' + x.ch.fee + '%): 정산 ' + won(x.settle) + ' · 단위 이익 ' + won(x.unit) + ' · 마진율 ' + pct(x.margin) + ' → ' + x.verdict.t));
    L.push('');
    L.push('■ 추천 순서');
    r.advice.forEach((a) => L.push('· ' + a.html.replace(/<[^>]+>/g, '')));
    L.push('');
    L.push('※ 수수료율은 통상 범위 기본값이며 실제 계약 조건에 따라 달라집니다.');
    return L.join('\n');
  }

  const SAMPLE_DIAG = {
    a1: 0, a2: 0, a3: 2, a4: 1,
    price: 29900, supply: 12900, cost: 6000, ship: 1500, channel: 'coupang', fee: 8,
    daily: 300, moq: 100, lead: 5, c3: 0,
    d1: 0, d2: 0, d3: 1, d4: 0, d5: 0,
    e1: 1, e2: 0, e3: 0
  };
  // d1/d2 옵션 [보유/비대상 4점, 없음 0점] → index 0 = 보유, index 1 = 없음. 샘플은 보유(0).
  SAMPLE_DIAG.d1 = 0; SAMPLE_DIAG.d2 = 0;

  /* ════════════════ ② 제안서 ════════════════ */
  function paneProposalHTML() {
    return '' +
      '<div class="pane-head"><div class="pane-kicker">Step 2 · 1장 입점 제안서</div>' +
        '<h1>AI 입점 제안서 · 1장 IR / 상품소개서</h1>' +
        '<p>브랜드·제품·공급 조건을 넣으면 쿠팡·네이버·홈쇼핑 MD가 30초 안에 읽는 1장 제안서를 만듭니다. A4 인쇄(PDF 저장)나 텍스트 복사로 바로 보내세요.</p></div>' +
      '<div class="split wide-right">' +
        '<div class="card form-card" id="propForm"></div>' +
        '<div class="paper-wrap">' +
          '<div class="paper-tools no-print">' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="prop-sample">예시 불러오기</button>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="prop-clear">비우기</button>' +
            '<span class="sp"></span>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="copy-proposal">텍스트 복사</button>' +
            '<button class="btn btn-primary btn-sm" type="button" data-action="print">A4 인쇄 / PDF</button>' +
          '</div>' +
          '<article class="paper print-area" id="paper" aria-live="polite"></article>' +
        '</div>' +
      '</div>';
  }
  const PROP_SAMPLE = {
    brand: '초록담', product: '무농약 배도라지청 500g', category: '식품 · 건강즙/청',
    hook: '아이도 어른도 물만 부으면 되는, 국내산 배·도라지 100% 수제 청',
    p1: '국내산 배 70% + 도라지 30%, 설탕·방부제·색소 무첨가',
    p2: '저온 진공 농축 12시간 — 물 1:5로 희석해도 진한 과육감',
    p3: '선물용 쇼핑백·리본 포함, 500g 한 병으로 25잔',
    target: '환절기 목·기관지를 챙기는 30~50대 주부, 아이 간식을 찾는 학부모',
    problem: '시중 배도라지청은 당 함량이 높고 국내산 원료 비율이 낮아 아이나 어르신께 매일 먹이기 부담스럽습니다.',
    diff: '자당(설탕) 무첨가·도라지 사포닌 함량 자체 검사 수치 공개, 무농약 원료 인증 농가 직거래',
    price: '29900', supply: '12900', moq: '100', daily: '300', lead: '5', shelf: '제조일로부터 18개월 (냉장 보관)',
    cert: '식품제조가공업 등록, HACCP 인증 공장 위탁생산, 무농약 원료 인증',
    refs: '자사몰 누적 판매 8,400병 · 네이버 후기 4.9/5 (620건) · 재구매율 38%',
    company: '초록담은 2019년 충북 제천에서 시작한 수제 청 전문 브랜드로, 농가 직거래 원료만 사용합니다.',
    ship: '주문 후 2일 내 출고 · 파손 시 100% 무상 교환 · 반품 7일',
    contact: '초록담 담당자 · 02-000-0000 · sales@example.com',
    channel: 'all'
  };

  function propFormHTML() {
    const p = state.prop;
    const chOpts = '<option value="all"' + (p.channel === 'all' ? ' selected' : '') + '>전체 (온라인 + 홈쇼핑)</option>' +
      CHANNELS.map((c) => '<option value="' + c.id + '"' + (p.channel === c.id ? ' selected' : '') + '>' + c.name + ' (' + c.fee + '%)</option>').join('');
    const inp = (path, ph) => '<input class="input" data-bind="' + path + '" value="' + esc(p[path.split('.')[1]]) + '" placeholder="' + esc(ph || '') + '" autocomplete="off">';
    const ta = (path, ph) => '<textarea class="textarea" data-bind="' + path + '" placeholder="' + esc(ph || '') + '">' + esc(p[path.split('.')[1]]) + '</textarea>';
    return '' +
      '<div class="card-h"><span class="ico">📄</span><div><h2>브랜드 · 제품 정보</h2><p class="sub">입력하는 대로 오른쪽 제안서가 갱신됩니다</p></div></div>' +
      '<div class="row2">' +
        '<label class="field"><span class="lbl">브랜드명</span>' + inp('prop.brand', '예: 초록담') + '</label>' +
        '<label class="field"><span class="lbl">제품명</span>' + inp('prop.product', '예: 무농약 배도라지청 500g') + '</label>' +
      '</div>' +
      '<div class="row2">' +
        '<label class="field"><span class="lbl">카테고리</span>' + inp('prop.category', '식품 · 건강즙/청') + '</label>' +
        '<label class="field"><span class="lbl">제안 대상 채널 <em>수익 구조 표에 반영</em></span><select class="select" data-bind="prop.channel">' + chOpts + '</select></label>' +
      '</div>' +
      '<label class="field"><span class="lbl">한 줄 후킹 <em>제안서 첫 줄</em></span>' + inp('prop.hook', '아이도 어른도 물만 부으면 되는 국내산 수제 청') + '</label>' +
      '<label class="field"><span class="lbl">셀링포인트 1</span>' + inp('prop.p1', '원료·함량의 차이') + '</label>' +
      '<label class="field"><span class="lbl">셀링포인트 2</span>' + inp('prop.p2', '제조 방식·사용 편의') + '</label>' +
      '<label class="field"><span class="lbl">셀링포인트 3</span>' + inp('prop.p3', '구성·선물 패키지') + '</label>' +
      '<label class="field"><span class="lbl">타깃 고객</span>' + inp('prop.target', '누가 언제 왜 사는가') + '</label>' +
      '<label class="field"><span class="lbl">해결하는 불편 <em>문제 → 해결</em></span>' + ta('prop.problem', '고객이 지금 겪는 불편') + '</label>' +
      '<label class="field"><span class="lbl">차별점 · 경쟁 대비</span>' + ta('prop.diff', '경쟁사와 비교해 숫자로 보여 줄 수 있는 것') + '</label>' +
      '<div class="row3">' +
        '<label class="field"><span class="lbl">소비자가</span>' + inp('prop.price', '29900') + '</label>' +
        '<label class="field"><span class="lbl">공급가</span>' + inp('prop.supply', '12900') + '</label>' +
        '<label class="field"><span class="lbl">MOQ</span>' + inp('prop.moq', '100') + '</label>' +
      '</div>' +
      '<div class="row3">' +
        '<label class="field"><span class="lbl">일일 생산량</span>' + inp('prop.daily', '300') + '</label>' +
        '<label class="field"><span class="lbl">납기(일)</span>' + inp('prop.lead', '5') + '</label>' +
        '<label class="field"><span class="lbl">유통기한</span>' + inp('prop.shelf', '제조일로부터 18개월') + '</label>' +
      '</div>' +
      '<label class="field"><span class="lbl">인증 · 특허</span>' + inp('prop.cert', '식품제조가공업 등록, HACCP, 특허 출원 등') + '</label>' +
      '<label class="field"><span class="lbl">판매 실적 · 레퍼런스</span>' + inp('prop.refs', '자사몰 누적 판매 · 리뷰 점수 · 거래처') + '</label>' +
      '<label class="field"><span class="lbl">회사 소개 <em>2문장 이내</em></span>' + ta('prop.company', '언제 어디서 시작했고 무엇을 잘하는 브랜드인가') + '</label>' +
      '<label class="field"><span class="lbl">배송 · 반품 조건</span>' + inp('prop.ship', '주문 후 2일 내 출고 · 파손 무상 교환') + '</label>' +
      '<label class="field"><span class="lbl">담당자 · 연락처</span>' + inp('prop.contact', '담당자명 · 전화 · 이메일') + '</label>';
  }

  const pv = (v, d) => { const s = String(v == null ? '' : v).trim(); return s ? esc(s) : '<span style="color:#9aa7b8">' + esc(d) + '</span>'; };
  const pvs = (v, d) => { const s = String(v == null ? '' : v).trim(); return s || d; };

  function propChannelRows(p) {
    const P = num(p.price), S = num(p.supply);
    if (P <= 0 || S <= 0) return [];
    const list = p.channel === 'all' ? CHANNELS.filter((c) => ['coupang', 'naver', 'gongyoung', 'imshopping'].indexOf(c.id) >= 0) : CHANNELS.filter((c) => c.id === p.channel);
    return list.map((c) => {
      const settle = P * (1 - c.fee / 100);
      const chMargin = settle - S;
      return { ch: c, settle: settle, chMargin: chMargin, rate: chMargin / P };
    });
  }

  function paperHTML(p) {
    if (!String(p.brand || '').trim() && !String(p.product || '').trim()) {
      return '<div class="paper-empty"><div class="big">📄</div><b>아직 만든 제안서가 없습니다</b><span>왼쪽에 브랜드명과 제품명을 입력하거나 "예시 불러오기"를 눌러 보세요.</span></div>';
    }
    const brand = pvs(p.brand, '브랜드명');
    const product = pvs(p.product, '제품명');
    const chRows = propChannelRows(p);
    const pts = [p.p1, p.p2, p.p3];
    const hasPts = pts.some((x) => String(x || '').trim());
    const P = num(p.price), S = num(p.supply);
    let h = '';
    h += '<div class="pp-head"><div class="pp-kicker">입점 제안서 · VENDOR PROPOSAL</div><div class="pp-date">' + dateDot(isoToday()) + '</div></div>';
    h += '<div class="pp-title"><div class="pp-logo">' + esc(Array.from(brand)[0] || 'V') + '</div><div>' +
      '<div class="pp-brand">' + esc(brand) + (String(p.category || '').trim() ? ' · ' + esc(p.category) : '') + '</div>' +
      '<h2>' + esc(product) + '</h2>' +
      (String(p.hook || '').trim() ? '<p class="pp-hook">' + esc(p.hook) + '</p>' : '') + '</div></div>';

    h += '<div class="pp-kpis">' +
      '<div class="pp-kpi"><small>소비자가</small><b>' + (P > 0 ? won(P) : '○원') + '</b></div>' +
      '<div class="pp-kpi"><small>공급가</small><b>' + (S > 0 ? won(S) : '○원') + '</b></div>' +
      '<div class="pp-kpi"><small>MOQ</small><b>' + (num(p.moq) > 0 ? num(p.moq).toLocaleString('ko-KR') + '개' : '○개') + '</b></div>' +
      '<div class="pp-kpi"><small>일 생산 / 납기</small><b>' + (num(p.daily) > 0 ? num(p.daily).toLocaleString('ko-KR') + '개' : '○개') + ' / ' + (num(p.lead) > 0 ? num(p.lead) + '일' : '○일') + '</b></div>' +
      '</div>';

    if (String(p.problem || '').trim() || String(p.target || '').trim()) {
      h += '<div class="pp-sec"><h3><i>01</i>왜 이 제품인가</h3>' +
        (String(p.problem || '').trim() ? '<p>' + esc(p.problem) + '</p>' : '') +
        (String(p.target || '').trim() ? '<p><b>타깃 고객</b> — ' + esc(p.target) + '</p>' : '') + '</div>';
    }
    if (hasPts) {
      h += '<div class="pp-sec"><h3><i>02</i>셀링포인트 3</h3><ul class="pp-points">' +
        pts.map((x, i) => '<li><b>POINT ' + (i + 1) + '</b>' + (String(x || '').trim() ? esc(x) : '—') + '</li>').join('') + '</ul></div>';
    }
    if (String(p.diff || '').trim()) {
      h += '<div class="pp-sec"><h3><i>03</i>차별화</h3><p>' + esc(p.diff) + '</p></div>';
    }
    if (chRows.length) {
      h += '<div class="pp-sec"><h3><i>04</i>채널 수익 구조 <span style="font-weight:700;color:var(--ink-3);font-size:10px">— MD가 확인하는 마진</span></h3>' +
        '<div class="pp-table-wrap"><table class="pp-table"><thead><tr><th>채널</th><th>수수료율</th><th>채널 정산가</th><th class="col-supply">공급가</th><th>채널 마진</th><th>마진율</th></tr></thead><tbody>' +
        chRows.map((r) => '<tr><td>' + esc(r.ch.name) + '</td><td>' + r.ch.fee + '%</td><td>' + won(r.settle) + '</td><td class="col-supply">' + won(S) + '</td><td>' + (r.chMargin >= 0 ? '+' : '') + won(r.chMargin) + '</td><td>' + pct(r.rate) + '</td></tr>').join('') +
        '</tbody></table></div><p style="font-size:10px;color:#6b7a90;margin-top:3px">※ 수수료율은 통상 범위 기준 추정치이며 최종 조건은 계약 협의에 따릅니다.</p></div>';
    }
    const facts = [];
    if (String(p.shelf || '').trim()) facts.push(['유통기한', p.shelf]);
    if (String(p.cert || '').trim()) facts.push(['인증·특허', p.cert]);
    if (String(p.ship || '').trim()) facts.push(['배송·반품', p.ship]);
    if (String(p.refs || '').trim()) facts.push(['실적', p.refs]);
    if (facts.length) {
      h += '<div class="pp-sec"><h3><i>05</i>공급 · 품질 · 실적</h3><dl class="pp-grid">' +
        facts.map((f) => '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>').join('') + '</dl></div>';
    }
    if (String(p.company || '').trim() || String(p.contact || '').trim()) {
      h += '<div class="pp-foot"><div>' + (String(p.company || '').trim() ? '<b>' + esc(brand) + '</b> · ' + esc(p.company) : '') + '</div>' +
        (String(p.contact || '').trim() ? '<div><b>제안</b> ' + esc(p.contact) + '</div>' : '') + '</div>';
    }
    return h;
  }

  function proposalText(p) {
    const brand = pvs(p.brand, '브랜드명'), product = pvs(p.product, '제품명');
    const P = num(p.price), S = num(p.supply);
    const L = [];
    L.push('[입점 제안서] ' + brand + ' — ' + product);
    if (String(p.category || '').trim()) L.push('카테고리: ' + p.category);
    if (String(p.hook || '').trim()) L.push(p.hook);
    L.push('');
    if (String(p.problem || '').trim()) { L.push('■ 왜 이 제품인가'); L.push(p.problem); L.push(''); }
    const pts = [p.p1, p.p2, p.p3].filter((x) => String(x || '').trim());
    if (pts.length) { L.push('■ 셀링포인트'); pts.forEach((x, i) => L.push((i + 1) + '. ' + x)); L.push(''); }
    if (String(p.target || '').trim()) L.push('■ 타깃 고객: ' + p.target + '\n');
    if (String(p.diff || '').trim()) L.push('■ 차별화: ' + p.diff + '\n');
    L.push('■ 상품·공급 조건');
    if (P > 0) L.push('· 소비자가: ' + won(P));
    if (S > 0) L.push('· 공급가: ' + won(S));
    if (num(p.moq) > 0) L.push('· MOQ: ' + num(p.moq).toLocaleString('ko-KR') + '개');
    if (num(p.daily) > 0) L.push('· 일일 생산: ' + num(p.daily).toLocaleString('ko-KR') + '개');
    if (num(p.lead) > 0) L.push('· 납기: ' + num(p.lead) + '일');
    if (String(p.shelf || '').trim()) L.push('· 유통기한: ' + p.shelf);
    if (String(p.cert || '').trim()) L.push('· 인증·특허: ' + p.cert);
    if (String(p.refs || '').trim()) L.push('· 실적: ' + p.refs);
    if (String(p.ship || '').trim()) L.push('· 배송·반품: ' + p.ship);
    L.push('');
    const chRows = propChannelRows(p);
    if (chRows.length) {
      L.push('■ 채널 수익 구조 (수수료 통상 범위 기준)');
      chRows.forEach((r) => L.push('· ' + r.ch.name + ' 수수료 ' + r.ch.fee + '% → 정산 ' + won(r.settle) + ' / 공급가 ' + won(S) + ' / 채널 마진 ' + won(r.chMargin) + ' (' + pct(r.rate) + ')'));
      L.push('');
    }
    if (String(p.company || '').trim()) { L.push('■ 회사 소개'); L.push(p.company); L.push(''); }
    if (String(p.contact || '').trim()) L.push('■ 제안 · 문의: ' + p.contact);
    return L.join('\n');
  }

  function refreshPaper() {
    const el = $('#paper'); if (el) el.innerHTML = paperHTML(state.prop);
  }

  /* ════════════════ ③ 계산기 ════════════════ */
  function paneCalcHTML() {
    return '' +
      '<div class="pane-head"><div class="pane-kicker">Step 3 · 수익 · 수수료</div>' +
        '<h1>벤더 수익 · 수수료(3~5%) 계산기</h1>' +
        '<p>컨설팅 착수금(무료 / 저가 진단 10만 원 / 풀패키지 50~100만 원)과 납품 성사 후 월 매출 기준 3~5% 지속 수수료를 시뮬레이션합니다. 성사 전 비용은 착수금뿐, 지속 수수료는 납품이 될 때만 발생합니다.</p></div>' +
      '<div class="split wide-left">' +
        '<div class="card" id="calcForm"></div>' +
        '<div id="calcOut"></div>' +
      '</div>';
  }
  function calcFormHTML() {
    const c = state.calc;
    return '' +
      '<div class="card-h"><span class="ico">💰</span><div><h2>조건 입력</h2><p class="sub">숫자를 바꾸면 오른쪽 결과가 즉시 바뀝니다</p></div></div>' +
      '<div class="field"><span class="lbl">컨설팅 착수금 <em>시작할 때 한 번</em></span><div class="preset-row" id="calcPresets">' +
        CALC_PRESETS.map((p) => '<button type="button" class="preset' + (num(c.setup) === p.v ? ' on' : '') + '" data-action="calc-preset" data-val="' + p.v + '" title="' + esc(p.note) + '">' + esc(p.name) + '</button>').join('') +
      '</div>' +
      '<div class="input-affix" data-unit="원"><input class="input" type="number" inputmode="numeric" min="0" step="10000" data-bind="calc.setup" data-type="num" value="' + esc(c.setup) + '"></div>' +
      '<p class="note" style="margin-top:5px">무료 진단 0원 · 저가 진단 100,000원 · 풀패키지 500,000~1,000,000원. 직접 입력도 가능합니다.</p></div>' +

      '<div class="field"><span class="lbl">지속 수수료율 <em>납품 성사 후 월 매출 기준</em> <b id="calcRateVal" style="color:var(--navy);font-size:14px">' + num(c.rate).toFixed(1) + '%</b></span>' +
      '<input type="range" min="3" max="5" step="0.1" data-bind="calc.rate" data-type="num" value="' + esc(c.rate) + '" style="width:100%;accent-color:#16336e" aria-label="지속 수수료율 3~5%">' +
      '<div class="note" style="display:flex;justify-content:space-between;margin-top:0"><span>3%</span><span>4%</span><span>5%</span></div></div>' +

      '<div class="field"><span class="lbl">납품처 월 매출 <em>채널 정산 매출 기준</em></span>' +
      '<div class="preset-row">' +
        SCENARIO_SALES.map((v) => '<button type="button" class="preset' + (num(c.monthly) === v ? ' on' : '') + '" data-action="calc-monthly" data-val="' + v + '">' + shortWon(v) + '원</button>').join('') +
      '</div>' +
      '<div class="input-affix" data-unit="원"><input class="input" type="number" inputmode="numeric" min="0" step="1000000" data-bind="calc.monthly" data-type="num" value="' + esc(c.monthly) + '"></div></div>' +

      '<div class="row2">' +
        '<div class="field"><span class="lbl">지급 기간</span><div class="preset-row">' +
          [12, 24, 36].map((m) => '<button type="button" class="preset' + (num(c.months) === m ? ' on' : '') + '" data-action="calc-months" data-val="' + m + '">' + m + '개월</button>').join('') +
        '</div><div class="input-affix" data-unit="개월"><input class="input" type="number" inputmode="numeric" min="1" max="120" step="1" data-bind="calc.months" data-type="num" value="' + esc(c.months) + '"></div></div>' +
        '<div class="field"><span class="lbl">계약 채널·품목 수 <em>동시 진행 건수</em></span><div class="input-affix" data-unit="건"><input class="input" type="number" inputmode="numeric" min="1" max="50" step="1" data-bind="calc.channels" data-type="num" value="' + esc(c.channels) + '"></div></div>' +
      '</div>' +
      '<div class="callout amber"><b>브랜드(제조사) 입장</b> — 성사 전에는 착수금만, 납품이 시작되면 월 매출의 <b>' + num(c.rate).toFixed(1) + '%</b>만 지속 수수료로 나갑니다. 팔리지 않으면 수수료도 0원입니다.</div>';
  }

  function calcModel() {
    const c = state.calc;
    const setup = Math.max(0, num(c.setup));
    const rate = clamp(num(c.rate), 0, 100);
    const monthly = Math.max(0, num(c.monthly));
    const months = clamp(Math.round(num(c.months)), 1, 120);
    const channels = clamp(Math.round(num(c.channels)), 1, 50);
    const monthlyFee = monthly * rate / 100 * channels;
    const totalFee = monthlyFee * months;
    const total = setup + totalFee;
    const recoup = monthlyFee > 0 ? Math.ceil(setup / monthlyFee) : 0;
    return { setup: setup, rate: rate, monthly: monthly, months: months, channels: channels, monthlyFee: monthlyFee, totalFee: totalFee, total: total, recoup: recoup, annualFee: monthlyFee * 12 };
  }

  function calcChartSVG(m) {
    const W = 520, H = 180, PADL = 6, PADR = 6, PADT = 22, PADB = 22;
    const vals = []; for (let i = 1; i <= 12; i++) vals.push(m.setup + m.monthlyFee * Math.min(i, m.months));
    const max = Math.max.apply(null, vals.concat([1]));
    const bw = (W - PADL - PADR) / 12;
    let h = '<svg class="bars-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="12개월 누적 수익 막대그래프">';
    h += '<line x1="' + PADL + '" y1="' + (H - PADB) + '" x2="' + (W - PADR) + '" y2="' + (H - PADB) + '" stroke="#dde5f0" stroke-width="1"/>';
    vals.forEach((v, i) => {
      const bh = Math.max(2, (v / max) * (H - PADT - PADB));
      const x = PADL + i * bw + bw * 0.16, w = bw * 0.68;
      const y = H - PADB - bh;
      const last = i === 11;
      h += '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="4" fill="' + (last ? '#16336e' : '#9db6e6') + '"/>';
      if (last) h += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (y - 5).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#16336e">' + shortWon(v) + '</text>';
      h += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (H - 7) + '" text-anchor="middle" font-size="9.5" font-weight="700" fill="#6b7a90">' + (i + 1) + '월</text>';
    });
    h += '</svg>';
    return h;
  }

  function refreshCalc() {
    const out = $('#calcOut'); if (!out) return;
    const m = calcModel();
    let h = '';
    h += '<div class="kpi-grid">' +
      '<div class="kpi hero"><small>지급 기간 총 수익 (착수금 + 지속 수수료)</small><b>' + won(m.total) + '</b><span>착수금 ' + won(m.setup) + ' + ' + m.months + '개월 수수료 ' + won(m.totalFee) + ' · ' + m.channels + '건 기준</span></div>' +
      '<div class="kpi"><small>월 지속 수수료</small><b>' + won(m.monthlyFee) + '</b><span>월 매출 ' + won(m.monthly) + ' × ' + m.rate.toFixed(1) + '%' + (m.channels > 1 ? ' × ' + m.channels + '건' : '') + '</span></div>' +
      '<div class="kpi"><small>연간 지속 수수료</small><b>' + won(m.annualFee) + '</b><span>납품이 12개월 유지될 때</span></div>' +
      '<div class="kpi"><small>착수금 회수 시점</small><b>' + (m.setup === 0 ? '즉시' : (m.monthlyFee > 0 ? m.recoup + '개월' : '회수 불가')) + '</b><span>' + (m.setup === 0 ? '무료 진단 — 시작 비용 0원' : (m.monthlyFee > 0 ? '지속 수수료만으로 착수금을 덮는 데 걸리는 기간' : '월 매출을 입력하세요')) + '</span></div>' +
      '<div class="kpi"><small>브랜드에 남는 월 매출</small><b>' + won(Math.max(0, m.monthly * m.channels - m.monthlyFee)) + '</b><span>월 매출 ' + won(m.monthly * m.channels) + ' − 수수료 ' + won(m.monthlyFee) + '</span></div>' +
      '</div>';

    h += '<div class="card" style="margin-top:12px"><div class="sec-title"><h3>12개월 누적 수익</h3><span class="ln"></span></div>' + calcChartSVG(m) +
      '<p class="note">첫 달에 착수금 ' + won(m.setup) + '이 더해지고, 이후 매달 지속 수수료 ' + won(m.monthlyFee) + '이 누적됩니다(지급 기간 ' + m.months + '개월까지만).</p></div>';

    h += '<div class="card"><div class="sec-title"><h3>월 매출 × 수수료율 시나리오</h3><span class="ln"></span></div><div class="sc-table-wrap"><table class="sc-table"><thead><tr><th>월 매출</th>' +
      SCENARIO_RATES.map((r) => '<th>' + r + '%</th>').join('') + '</tr></thead><tbody>';
    SCENARIO_SALES.forEach((sa) => {
      const curRow = Math.abs(sa - m.monthly) < 1;
      h += '<tr' + (curRow ? ' class="cur"' : '') + '><td>' + shortWon(sa) + '원</td>' + SCENARIO_RATES.map((r) => {
        const curCol = Math.abs(r - m.rate) < 0.05 && curRow;
        return '<td' + (curCol ? ' style="color:var(--navy)"' : '') + '>' + won(sa * r / 100 * m.channels) + '</td>';
      }).join('') + '</tr>';
    });
    h += '</tbody></table></div><p class="note">월 지속 수수료 = 납품처 월 매출 × 수수료율' + (m.channels > 1 ? ' × ' + m.channels + '건' : '') + '. 강조된 행·열이 지금 입력한 조건입니다.</p>' +
      '<div class="btn-row" style="margin-top:10px"><button class="btn btn-primary btn-sm" type="button" data-action="copy-calc">시뮬레이션 복사</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-action="goto" data-tab="ncnda">확약서 쓰기 →</button></div></div>';

    out.innerHTML = h;
    const rv = $('#calcRateVal'); if (rv) rv.textContent = num(state.calc.rate).toFixed(1) + '%';
    $$('#calcPresets .preset').forEach((b) => b.classList.toggle('on', Number(b.dataset.val) === num(state.calc.setup)));
  }

  function calcText() {
    const m = calcModel();
    return [
      '[벤더 브릿지] 수익·수수료 시뮬레이션',
      '· 착수금: ' + won(m.setup),
      '· 지속 수수료율: ' + m.rate.toFixed(1) + '% (월 매출 기준)',
      '· 납품처 월 매출: ' + won(m.monthly) + (m.channels > 1 ? ' × ' + m.channels + '건' : ''),
      '· 지급 기간: ' + m.months + '개월',
      '· 월 지속 수수료: ' + won(m.monthlyFee),
      '· 연간 지속 수수료: ' + won(m.annualFee),
      '· 기간 누적 수수료: ' + won(m.totalFee),
      '· 지급 기간 총 수익: ' + won(m.total),
      '· 착수금 회수 시점: ' + (m.setup === 0 ? '즉시 (무료 진단)' : (m.monthlyFee > 0 ? m.recoup + '개월' : '회수 불가')),
      '· 브랜드에 남는 월 매출: ' + won(Math.max(0, m.monthly * m.channels - m.monthlyFee))
    ].join('\n');
  }

  /* ════════════════ ④ NCNDA · 문구 ════════════════ */
  function paneNcndaHTML() {
    return '' +
      '<div class="pane-head"><div class="pane-kicker">Step 4 · 확약서 · 문구</div>' +
        '<h1>3자 비밀유지 · 수수료 확약서 &amp; MD 문구</h1>' +
        '<p>직거래 우회를 막는 3자 NCNDA(갑 제조사 · 을 중개사 · 병 유통사) 초안을 만들고, 아래 MD 콜드메일·제조사 안내 문자 템플릿을 원클릭으로 복사하세요.</p></div>' +
      '<div class="split wide-right">' +
        '<div class="card form-card" id="ncndaForm"></div>' +
        '<div class="paper-wrap">' +
          '<div class="paper-tools no-print">' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="fill-ncnda">제안서 정보 가져오기</button>' +
            '<span class="sp"></span>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="copy-ncnda">확약서 복사</button>' +
            '<button class="btn btn-ghost btn-sm" type="button" data-action="copy-ncnda-summary">요약 문자 복사</button>' +
            '<button class="btn btn-primary btn-sm" type="button" data-action="print">A4 인쇄 / PDF</button>' +
          '</div>' +
          '<article class="doc print-area" id="ncndaDoc" aria-live="polite"></article>' +
        '</div>' +
      '</div>' +
      '<section class="tpl-section no-print" aria-label="MD·제조사 문구 템플릿">' +
        '<div class="sec-title" style="margin-top:26px"><h3 style="font-size:19px">MD · 제조사 문구 템플릿</h3><span class="cnt">원클릭 복사</span><span class="ln"></span></div>' +
        '<p class="note" style="margin:0 0 12px">제안서 탭에 입력한 브랜드·제품·공급 조건과 계산기·확약서 설정이 자동으로 채워집니다. 빈 칸은 ○○로 표시되니 필요하면 교체하세요.</p>' +
        '<div class="tpl-grid" id="tplGrid"></div>' +
      '</section>';
  }
  function ncndaFormHTML() {
    const n = state.ncnda;
    const inp = (path, ph) => '<input class="input" data-bind="' + path + '" value="' + esc(n[path.split('.')[1]]) + '" placeholder="' + esc(ph || '') + '" autocomplete="off">';
    return '' +
      '<div class="card-h"><span class="ico">🤝</span><div><h2>확약서 당사자 · 조건</h2><p class="sub">입력하는 대로 오른쪽 확약서 초안이 바뀝니다</p></div></div>' +
      '<label class="field"><span class="lbl">갑 — 공급사(브랜드) 상호</span>' + inp('ncnda.brand', '예: 초록담') + '</label>' +
      '<div class="row2">' +
        '<label class="field"><span class="lbl">갑 대표자</span>' + inp('ncnda.rep', '대표자명') + '</label>' +
        '<label class="field"><span class="lbl">제품명</span>' + inp('ncnda.product', '예: 무농약 배도라지청 500g') + '</label>' +
      '</div>' +
      '<div class="row2">' +
        '<label class="field"><span class="lbl">을 — 중개사 상호</span>' + inp('ncnda.vendor', '벤더 브릿지') + '</label>' +
        '<label class="field"><span class="lbl">을 대표자</span>' + inp('ncnda.vendorRep', '대표자명') + '</label>' +
      '</div>' +
      '<label class="field"><span class="lbl">병 — 유통사 · 채널 <em>비워 두면 "○○ 유통사"</em></span>' + inp('ncnda.retailer', '예: ○○홈쇼핑 / ○○쿠팡 MD') + '</label>' +
      '<div class="row3">' +
        '<label class="field"><span class="lbl">성과 수수료율</span><div class="input-affix" data-unit="%"><input class="input" type="number" inputmode="decimal" min="0" max="30" step="0.5" data-bind="ncnda.rate" data-type="num" value="' + esc(n.rate) + '"></div></label>' +
        '<label class="field"><span class="lbl">지급 기간</span><div class="input-affix" data-unit="개월"><input class="input" type="number" inputmode="numeric" min="1" max="120" step="1" data-bind="ncnda.term" data-type="num" value="' + esc(n.term) + '"></div></label>' +
        '<label class="field"><span class="lbl">비밀유지 기간</span><div class="input-affix" data-unit="년"><input class="input" type="number" inputmode="numeric" min="1" max="20" step="1" data-bind="ncnda.keepYears" data-type="num" value="' + esc(n.keepYears) + '"></div></label>' +
      '</div>' +
      '<div class="row2">' +
        '<label class="field"><span class="lbl">관할 법원</span>' + inp('ncnda.court', '서울중앙지방법원') + '</label>' +
        '<label class="field"><span class="lbl">작성일</span><input class="input" type="date" data-bind="ncnda.date" value="' + esc(n.date) + '"></label>' +
      '</div>' +
      '<label class="field"><span class="lbl">특약 사항 <em>선택</em></span><input class="input" data-bind="ncnda.note" value="' + esc(n.note) + '" placeholder="예: 첫 방송 편성 시 1회 무상 샘플 10세트 제공"></label>' +
      '<div class="callout amber"><b>주의</b> — 이 문서는 표준 초안이며 법률 자문이 아닙니다. 서명 전 변호사·세무사 검토를 권장하고, 수수료율·기간·정산 기준은 실제 계약 조건에 맞게 고치세요.</div>';
  }

  function ncndaData(n) {
    const brand = String(n.brand || '').trim() || '○○○ (공급사)';
    const rep = String(n.rep || '').trim() || '대표자 ○○○';
    const vendor = String(n.vendor || '').trim() || '벤더 브릿지';
    const vendorRep = String(n.vendorRep || '').trim() || '대표자 ○○○';
    const retailer = String(n.retailer || '').trim() || '○○ 유통사 (병)';
    const product = String(n.product || '').trim() || '○○ 제품';
    const rate = clamp(num(n.rate), 0, 100);
    const term = clamp(Math.round(num(n.term)), 1, 120);
    const keep = clamp(Math.round(num(n.keepYears)), 1, 20);
    const court = String(n.court || '').trim() || '서울중앙지방법원';
    return { brand: brand, rep: rep, vendor: vendor, vendorRep: vendorRep, retailer: retailer, product: product, rate: rate, term: term, keep: keep, court: court, dateKo: dateKo(n.date), dateDot: dateDot(n.date) || '', note: String(n.note || '').trim() };
  }

  function ncndaArticles(d) {
    return [
      { h: '제1조 (목적)', p: '본 확약서는 갑(공급사)이 생산·판매하는 「' + d.product + '」을(를) 병(유통사)의 판매채널에 입점·납품하기 위해 을(중개사)이 제안·중개 업무를 수행함에 있어, 3자가 비밀정보를 보호하고 성과 수수료의 지급 조건을 확약하기 위한 것입니다.' },
      { h: '제2조 (비밀정보의 범위)', p: '본 확약서에서 "비밀정보"란 을이 제공하거나 중개 과정에서 3자가 알게 된 다음 각 호의 정보를 말합니다.',
        list: ['제품의 사양·성분·원가·공급가·판매가·마진 구조 및 제조 공정에 관한 정보', '거래처·유통채널·바이어 담당자·방송 편성·판매 실적에 관한 정보', '제안서·제안 단가·계약 조건·협상 내용 및 영업 노하우', '그 밖에 비밀로 표시되었거나 성격상 비밀에 해당하는 정보'] },
      { h: '제3조 (비밀유지 의무)', p: '갑·을·병은 비밀정보를 본 확약서의 목적 외에 사용하거나 제3자에게 누설·제공할 수 없습니다. 본 조의 의무는 확약서 종료 후 ' + d.keep + '년 동안 유지됩니다. 다만 (1) 법령 또는 공공기관의 요구, (2) 이미 공개된 정보, (3) 서면 동의를 받은 경우는 예외로 합니다.' },
      { h: '제4조 (직거래 우회 금지)', p: '갑과 병은 을의 중개로 소개·연결된 상대방과 을을 거치지 않고 직접 입점·납품 계약을 체결하거나, 을이 중개하지 않은 제3자를 통해 동일한 제품을 납품하는 경우에도 본 확약서에 따른 성과 수수료를 을에게 지급합니다. 본 조는 을이 소개한 채널·담당자·품목에 대해 확약서 종료 후 ' + d.term + '개월 동안 적용됩니다.' },
      { h: '제5조 (성과 수수료)', p: '성과 수수료는 병의 판매채널에서 「' + d.product + '」의 납품이 개시된 날로부터 ' + d.term + '개월간, 해당 제품의 월 매출액(채널 정산 매출 기준, 부가세 제외)의 ' + d.rate + '%로 합니다.',
        list: ['월 매출은 반품·취소·미납분을 차감한 금액으로 산정합니다.', '수수료는 매월 익월 말일까지 계좌이체로 지급하며, 을은 세금계산서를 발행합니다.', '입점·방송이 성사되지 않은 경우 갑·병은 성과 수수료를 지급할 의무가 없습니다.'] },
      { h: '제6조 (업무 범위 및 비용)', p: '을은 입점 진단, 1장 입점 제안서 작성, 바이어 콘택트, 협상 지원, 계약 조건 확인을 수행합니다. 착수금 및 별도 비용은 별도 합의에 따르며, 본 확약서에 명시되지 않은 비용은 을이 부담합니다.' },
      { h: '제7조 (위반 시 책임)', p: '갑 또는 병이 제3조·제4조를 위반한 경우, 을은 즉시 지급받지 못한 성과 수수료 전액과 이에 상당하는 손해배상을 청구할 수 있습니다. 위반 사실이 확인된 날로부터 14일 이내에 미지급 수수료를 정산합니다.' },
      { h: '제8조 (효력·분쟁 해결)', p: '본 확약서는 3자가 서명·날인한 날로부터 효력이 발생하며, 분쟁이 발생한 경우 3자는 상호 협의로 해결하고, 협의가 이루어지지 않으면 ' + d.court + '을(를) 제1심 관할 법원으로 합니다.' }
    ];
  }

  function ncndaHTML(n) {
    const d = ncndaData(n);
    const arts = ncndaArticles(d);
    let h = '<div class="doc-head"><small>THREE-PARTY NCNDA · 비밀유지 및 수수료 확약</small><h2>3자 비밀유지 및 수수료 확약서</h2></div>';
    h += '<div class="doc-parties">' +
      '<div class="doc-party"><b>갑 · 공급사</b>' + esc(d.brand) + '<br>' + esc(d.rep) + '</div>' +
      '<div class="doc-party"><b>을 · 중개사</b>' + esc(d.vendor) + '<br>' + esc(d.vendorRep) + '</div>' +
      '<div class="doc-party"><b>병 · 유통사</b>' + esc(d.retailer) + '</div></div>';
    h += '<p class="doc-article" style="margin-bottom:10px">갑, 을, 병은 「' + esc(d.product) + '」의 유통채널 입점 및 납품을 위해 아래와 같이 확약한다.</p>';
    arts.forEach((a) => {
      h += '<div class="doc-article"><h4>' + esc(a.h) + '</h4><p>' + esc(a.p) + '</p>' + (a.list ? '<ul>' + a.list.map((x) => '<li>' + esc(x) + '</li>').join('') + '</ul>' : '') + '</div>';
    });
    if (d.note) h += '<div class="doc-article"><h4>특약사항</h4><p>' + esc(d.note) + '</p></div>';
    h += '<p class="doc-article">본 확약서는 동일한 내용으로 3부를 작성하여 갑·을·병이 각 1부씩 보관한다.</p>';
    h += '<p class="doc-article" style="text-align:center;font-weight:800;margin:10px 0 0">' + esc(d.dateKo) + '</p>';
    h += '<div class="doc-sign">' +
      '<div class="sg"><b>갑 (공급사)</b>상호: ' + esc(d.brand) + '<br>대표: ' + esc(d.rep) + '<div class="line">서명 또는 날인</div></div>' +
      '<div class="sg"><b>을 (중개사)</b>상호: ' + esc(d.vendor) + '<br>대표: ' + esc(d.vendorRep) + '<div class="line">서명 또는 날인</div></div>' +
      '<div class="sg"><b>병 (유통사)</b>상호: ' + esc(d.retailer) + '<br>담당: <div class="line">서명 또는 날인</div></div>' +
      '</div>';
    h += '<p class="doc-disclaimer">※ 이 문서는 표준 초안이며 법률 자문이 아닙니다. 서명 전 변호사·세무사 검토를 권장합니다. 수수료율·지급 기간·정산 기준은 실제 계약 조건에 맞게 수정하세요.</p>';
    return h;
  }

  function ncndaText(n) {
    const d = ncndaData(n);
    const arts = ncndaArticles(d);
    const L = ['3자 비밀유지 및 수수료 확약서 (NCNDA)', ''];
    L.push('갑(공급사): ' + d.brand + ' / ' + d.rep);
    L.push('을(중개사): ' + d.vendor + ' / ' + d.vendorRep);
    L.push('병(유통사): ' + d.retailer);
    L.push('');
    L.push('갑, 을, 병은 「' + d.product + '」의 유통채널 입점 및 납품을 위해 아래와 같이 확약한다.');
    L.push('');
    arts.forEach((a) => { L.push(a.h); L.push(a.p); (a.list || []).forEach((x) => L.push(' - ' + x)); L.push(''); });
    if (d.note) { L.push('특약사항'); L.push(d.note); L.push(''); }
    L.push('본 확약서는 동일한 내용으로 3부를 작성하여 갑·을·병이 각 1부씩 보관한다.');
    L.push('');
    L.push(d.dateKo);
    L.push('갑: ' + d.brand + ' (' + d.rep + ')  [서명/날인]');
    L.push('을: ' + d.vendor + ' (' + d.vendorRep + ')  [서명/날인]');
    L.push('병: ' + d.retailer + '  [서명/날인]');
    L.push('');
    L.push('※ 표준 초안이며 법적 자문이 아닙니다. 서명 전 변호사 검토를 권장합니다.');
    return L.join('\n');
  }

  function ncndaSummaryText(n) {
    const d = ncndaData(n);
    return [
      '[3자 비밀유지·수수료 확약 요약]',
      '· 제품: ' + d.product,
      '· 갑(공급사): ' + d.brand + ' / 을(중개사): ' + d.vendor + ' / 병(유통사): ' + d.retailer,
      '· 성과 수수료: 납품 개시 후 ' + d.term + '개월간 월 매출(채널 정산 기준)의 ' + d.rate + '%',
      '· 비밀유지: 종료 후 ' + d.keep + '년',
      '· 직거래 우회 금지: 을이 소개한 채널·담당자와 직접 거래해도 수수료 지급',
      '· 정산: 매월 익월 말일, 세금계산서 발행 / 관할: ' + d.court,
      '· 작성일: ' + d.dateKo
    ].join('\n');
  }

  function refreshNcnda() {
    const doc = $('#ncndaDoc'); if (doc) doc.innerHTML = ncndaHTML(state.ncnda);
  }

  /* ── 문구 템플릿 ── */
  function buildTemplates() {
    const p = state.prop, c = state.calc, n = state.ncnda;
    const T = (v, d) => (String(v == null ? '' : v).trim() || d);
    const brand = T(p.brand, '○○ 브랜드'), product = T(p.product, '○○ 제품'), category = T(p.category, '○○ 카테고리');
    const hook = T(p.hook, '○○ 한 줄 소개');
    const p1 = T(p.p1, '○○ 셀링포인트 1'), p2 = T(p.p2, '○○ 셀링포인트 2'), p3 = T(p.p3, '○○ 셀링포인트 3');
    const diff = T(p.diff, '○○ 차별점');
    const refs = T(p.refs, '○○ 판매 실적·후기');
    const cert = T(p.cert, '○○ 인증');
    const shelf = T(p.shelf, '○○');
    const company = T(p.company, '○○ 회사 소개');
    const contact = T(p.contact, '○○ 담당자 · 연락처');
    const depl = T(p.contact, '○○ 담당자');
    const moq = num(p.moq) > 0 ? num(p.moq).toLocaleString('ko-KR') + '개' : '○○개';
    const daily = num(p.daily) > 0 ? num(p.daily).toLocaleString('ko-KR') + '개' : '○○개';
    const lead = num(p.lead) > 0 ? num(p.lead) + '일' : '○○일';
    const price = num(p.price) > 0 ? won(num(p.price)) : '○○원';
    const supply = num(p.supply) > 0 ? won(num(p.supply)) : '○○원';
    const supplyRate = (num(p.price) > 0 && num(p.supply) > 0) ? Math.round(num(p.supply) / num(p.price) * 100) + '%' : '○○%';
    const setup = won(num(c.setup)), rate = num(c.rate).toFixed(1) + '%', term = Math.round(num(c.months)) + '개월';
    const dateK = dateKo(isoToday());

    return [
      { id: 'md-online', tag: '온라인 MD', title: '쿠팡 · 네이버 MD 콜드메일', to: '쿠팡·네이버 MD / 담당자',
        body: '제목: [입점 제안] ' + brand + ' ' + product + ' — ' + p1 + '\n\n' +
          '안녕하세요, ' + brand + ' 담당자 ' + depl + '입니다.\n' +
          '이번에 ' + product + '의 입점을 제안드리고자 메일드립니다.\n\n' +
          '■ 한 줄 소개\n' + hook + '\n\n' +
          '■ 셀링포인트\n1. ' + p1 + '\n2. ' + p2 + '\n3. ' + p3 + '\n\n' +
          '■ 공급 조건\n· 소비자가: ' + price + '\n· 공급가: ' + supply + ' (공급가율 ' + supplyRate + ')\n· MOQ: ' + moq + ' / 일 생산: ' + daily + ' / 납기: ' + lead + '\n· 유통기한: ' + shelf + '\n· 인증: ' + cert + '\n\n' +
          '■ 실적\n' + refs + '\n\n' +
          '■ 첨부\n· 1장 입점 제안서 · 상세페이지 시안 · 샘플(요청 시 즉시 발송)\n\n' +
          '검토 부탁드립니다. 편하신 시간에 15분 통화도 가능합니다.\n\n' + contact },
      { id: 'md-home', tag: '홈쇼핑 MD', title: '공영홈쇼핑 · 아임쇼핑 MD 콜드메일', to: '공영홈쇼핑 / 아임쇼핑 MD',
        body: '제목: [홈쇼핑 입점 제안] ' + brand + ' ' + product + ' — 방송 적합 상품\n\n' +
          '안녕하세요, ' + brand + ' 담당자 ' + depl + '입니다.\n' +
          '중소기업 판로 지원 채널을 통해 ' + product + '의 TV홈쇼핑 편성을 제안드립니다.\n\n' +
          '■ 상품 개요\n· 제품명: ' + product + '\n· 카테고리: ' + category + '\n· 소비자가: ' + price + ' / 공급가: ' + supply + ' (공급가율 ' + supplyRate + ')\n· 차별점: ' + diff + '\n\n' +
          '■ 방송에서 쓸 수 있는 포인트\n1) ' + p1 + '\n2) ' + p2 + '\n3) ' + p3 + '\n\n' +
          '■ 공급\n· MOQ: ' + moq + ' / 일 생산: ' + daily + ' / 납기: ' + lead + '\n· 유통기한: ' + shelf + '\n· 인증: ' + cert + '\n\n' +
          '■ 실적\n' + refs + '\n\n' +
          '방송 편성 일정에 맞춰 샘플과 상세 자료를 보내드리겠습니다. 검토 부탁드립니다.\n\n' + contact },
      { id: 'md-dept', tag: '백화점 바이어', title: '백화점 바이어 콜드메일', to: '백화점 식품·리빙 바이어',
        body: '제목: [입점 제안] ' + brand + ' ' + product + ' — ' + category + '\n\n' +
          '안녕하세요, ' + brand + ' 담당자 ' + depl + '입니다.\n' +
          '백화점 ' + category + ' 매장 입점을 제안드립니다.\n\n' +
          '■ 왜 이 제품인가\n' + hook + '\n· 차별화: ' + diff + '\n· 타깃 고객: ' + T(p.target, '○○ 타깃') + '\n\n' +
          '■ 셀링포인트\n1. ' + p1 + '\n2. ' + p2 + '\n3. ' + p3 + '\n\n' +
          '■ 판매·공급 조건\n· 소비자가: ' + price + ' / 공급가: ' + supply + ' / MOQ: ' + moq + '\n· 납기: ' + lead + ' / 유통기한: ' + shelf + '\n· 인증: ' + cert + '\n· 실적: ' + refs + '\n\n' +
          '선물·매장 진열에 맞춘 패키지와 구성 제안서를 함께 보내드리겠습니다. 검토 부탁드립니다.\n\n' + contact },
      { id: 'sms-first', tag: '제조사 안내', title: '제조사·브랜드 첫 제안 문자', to: '제조사 대표 / 담당자',
        body: '[벤더 브릿지] ' + '대표님' + ' 안녕하세요.\n' +
          brand + ' ' + product + '의 쿠팡·네이버·홈쇼핑 입점을 돕는 벤더 브릿지입니다.\n' +
          '100점 입점 진단은 무료이고, 1장 제안서와 MD 콜드메일까지 준비해 드립니다.\n' +
          '납품이 성사됐을 때만 월 매출의 ' + rate + ' 수수료를 받습니다. 성사 전 비용은 ' + (num(c.setup) === 0 ? '0원' : '착수금 ' + setup) + '입니다.\n' +
          '먼저 무료 진단부터 받아 보시겠어요? 회신 주시면 진단표를 보내드리겠습니다.' },
      { id: 'sms-remind', tag: '제조사 안내', title: '3일 후 리마인더 문자', to: '제조사 대표 / 담당자',
        body: '[벤더 브릿지] 지난번 보내드린 ' + brand + ' ' + product + ' 무료 입점 진단 안내드립니다.\n' +
          '진단표만 회신해 주시면 100점 점수와 우선 보완 항목, 추천 채널 순서를 정리해 드립니다.\n' +
          '성사 전 비용은 없고, 납품 후 월 매출의 3~5%만 수수료로 받습니다.\n' +
          '바쁘시면 3분 통화로도 진단이 가능합니다.' },
      { id: 'sms-contract', tag: '계약 안내', title: '계약·착수 안내 문자', to: '제조사 대표 / 담당자',
        body: '[벤더 브릿지] 계약 진행 안내드립니다.\n' +
          '· 착수금: ' + setup + '\n· 성과 수수료: 납품 개시 후 ' + term + '간 월 매출의 ' + rate + '\n' +
          '· 포함 범위: 100점 진단, 1장 제안서, MD 콘택트, 3자 NCNDA 초안, 정산 확인\n' +
          '· 진행 순서: 착수금 입금 확인 → 3영업일 내 진단·제안서 초안 → MD 발송\n' +
          '서명하실 3자 NCNDA 초안도 함께 보내드렸습니다. 확인 부탁드립니다.' },
      { id: 'mail-follow', tag: '미팅 후속', title: 'MD 미팅 후 감사·자료 메일', to: 'MD / 바이어',
        body: '제목: [감사합니다] ' + brand + ' ' + product + ' 미팅 후속 자료\n\n' +
          'MD님, 오늘 시간 내어 주셔서 감사합니다.\n' +
          '말씀하신 요청사항을 반영해 자료를 다시 정리했습니다.\n\n' +
          '· 샘플: ' + product + ' 1세트 (요청하신 주소로 내일 발송)\n' +
          '· 제안서: 첨부 1장\n' +
          '· 가격 조건: 소비자가 ' + price + ' / 공급가 ' + supply + ' / MOQ ' + moq + '\n' +
          '· 납기: ' + lead + ' / 유통기한: ' + shelf + '\n\n' +
          '추가로 필요하신 서류(인증서·시험성적서·상세페이지 원본)가 있으면 말씀해 주세요. 바로 보내드리겠습니다.\n\n' + contact },
      { id: 'panpan', tag: '정부 지원', title: '판판대로 라이브커머스 문의', to: '판판대로 담당자 / 신청 창구',
        body: '[판판대로 문의] 소상공인 라이브커머스 방송 신청\n\n' +
          '· 상호: ' + brand + '\n· 제품: ' + product + ' (' + category + ')\n· 한 줄 소개: ' + hook + '\n' +
          '· 희망 방송: 1회 테스트 방송\n· 공급 가능 수량: 일 ' + daily + ' / MOQ ' + moq + '\n' +
          '· 인증: ' + cert + '\n· 담당: ' + contact + '\n\n' +
          '방송 신청 절차와 준비물(상세페이지·소개 카드·샘플)을 안내받고 싶습니다. 감사합니다.' }
    ];
  }

  function refreshTemplates() {
    const grid = $('#tplGrid'); if (!grid) return;
    const tpls = buildTemplates();
    grid.innerHTML = tpls.map((t) => '<article class="tpl-card"><div class="tpl-top"><span class="tagx">' + esc(t.tag) + '</span><div><h3>' + esc(t.title) + '</h3><div class="tpl-to">받는 곳 · ' + esc(t.to) + '</div></div></div>' +
      '<pre>' + esc(t.body) + '</pre><div class="btn-row"><button class="btn btn-primary btn-sm" type="button" data-action="copy-tpl" data-id="' + t.id + '">원클릭 복사</button></div></article>').join('');
  }

  /* ════════════════ ⑤ 근거 ════════════════ */
  function paneEvidenceHTML() {
    let h = '<div class="pane-head"><div class="pane-kicker">근거 · 참고 자료</div><h1>학술 근거 5편 · 참고 오픈소스 4종</h1>' +
      '<p>점수 가중치와 추천 로직의 바탕이 된 연구 5편과, 구조·아이디어를 참고한 공개 프로젝트 4종입니다. 코드를 복사한 것이 아니라 진단·매칭 설계의 근거로만 참고했습니다.</p></div>';
    h += '<div class="callout"><b>방법론 한 줄</b> — Jones et al.(2003)의 기업(FAR)·제품(PER) 이중 평가를 뼈대로, Makhitha(2015)의 구매 담당자 선정 기준, 문제옥(2015)의 홈쇼핑 협력업체 평가체계, 조춘한 외(2022)·채정화·이영주(2018)의 홈쇼핑·중소기업 제품 구매 연구를 반영해 100점 가중치를 자체 설계했습니다. 공식 심사 점수나 합격 예측이 아닙니다.</div>';
    h += '<div class="sec-title" style="margin-top:18px"><h3>학술 논문 5편</h3><span class="cnt">DOI 링크</span><span class="ln"></span></div>';
    PAPERS.forEach((p) => {
      h += '<article class="paper-card"><div class="p-top"><span class="p-num">' + p.num + '</span><span class="p-tag">' + esc(p.tag) + '</span></div>' +
        '<h3>' + esc(p.title) + '</h3>' +
        '<div class="p-meta">' + esc(p.authors) + ' · ' + esc(p.journal) + '</div>' +
        '<p class="p-key">' + esc(p.key) + '</p>' +
        '<p class="p-use"><b>이 앱에서 쓰는 곳</b> — ' + esc(p.use) + '</p>' +
        '<div class="doi-row"><a href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">DOI ' + esc(p.doi) + ' ↗</a></div></article>';
    });
    h += '<div class="sec-title" style="margin-top:22px"><h3>참고 오픈소스 4종</h3><span class="cnt">GitHub</span><span class="ln"></span></div><div class="oss-grid">';
    OSS.forEach((o) => {
      h += '<article class="oss-card"><h3><a href="' + o.url + '" target="_blank" rel="noopener">' + esc(o.repo) + ' ↗</a></h3><div class="o-meta">' + esc(o.meta) + '</div><p>' + esc(o.desc) + '</p><p class="o-use"><b>참고한 점</b> ' + esc(o.use) + '</p></article>';
    });
    h += '</div>';
    h += '<div class="callout amber" style="margin-top:16px"><b>면책</b> — 이 앱의 100점 점수·보완 항목·채널 추천은 공개된 연구와 통상 알려진 수수료 범위를 바탕으로 한 자체 휴리스틱입니다. 채널 수수료율, 입점 심사 기준, 정부 지원 사업 조건은 시점과 정책에 따라 달라지므로 계약 전 채널 공식 자료와 담당자 확인을 거치세요. NCNDA 초안은 법률 자문이 아닙니다.</div>';
    return h;
  }

  /* ════════════════ 탭 전환 · 이벤트 ════════════════ */
  function activateTab(id, silent) {
    if (['diag', 'proposal', 'calc', 'ncnda', 'evidence'].indexOf(id) < 0) id = 'diag';
    state.tab = id;
    TABS.forEach((t) => {
      const btn = $('.tab[data-tab="' + t.id + '"]');
      if (btn) { const on = t.id === id; btn.classList.toggle('active', on); btn.setAttribute('aria-selected', on ? 'true' : 'false'); }
      const pane = $('#pane-' + t.id);
      if (pane) pane.hidden = t.id !== id;
    });
    if (id === 'diag') refreshDiag();
    if (id === 'proposal') refreshPaper();
    if (id === 'calc') refreshCalc();
    if (id === 'ncnda') { refreshNcnda(); refreshTemplates(); }
    if (!silent) { window.scrollTo({ top: 0, behavior: 'smooth' }); }
    save();
  }

  function onPick(group, valIdx) {
    state.diag[group] = Number(valIdx);
    save(); refreshDiag();
  }

  function renderAllForms() {
    $('#diagForm').innerHTML = diagFormHTML();
    $('#propForm').innerHTML = propFormHTML();
    $('#calcForm').innerHTML = calcFormHTML();
    $('#ncndaForm').innerHTML = ncndaFormHTML();
  }

  function onClick(e) {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const act = el.dataset.action;
    if (act === 'tab' || act === 'goto') { e.preventDefault(); activateTab(el.dataset.tab); return; }
    if (act === 'pick') { onPick(el.dataset.group, el.dataset.val); return; }
    if (act === 'print') { window.print(); return; }

    if (act === 'diag-sample') { Object.assign(state.diag, SAMPLE_DIAG); save(); renderAllForms(); refreshDiag(); toast('예시 답안을 채웠어요 — ' + evalDiag(state.diag).total + '점'); return; }
    if (act === 'diag-reset') {
      const d = defaultState().diag; Object.keys(d).forEach((k) => { state.diag[k] = d[k]; });
      save(); renderAllForms(); refreshDiag(); toast('진단을 초기화했어요'); return;
    }
    if (act === 'copy-diag') { copy(diagText(evalDiag(state.diag)), '진단 결과를 복사했어요'); return; }

    if (act === 'prop-sample') { Object.assign(state.prop, PROP_SAMPLE); save(); renderAllForms(); refreshPaper(); refreshTemplates(); toast('제안서 예시를 불러왔어요'); return; }
    if (act === 'prop-clear') {
      const p = defaultState().prop; Object.keys(p).forEach((k) => { state.prop[k] = p[k]; });
      save(); renderAllForms(); refreshPaper(); refreshTemplates(); toast('제안서 입력을 비웠어요'); return;
    }
    if (act === 'copy-proposal') { copy(proposalText(state.prop), '제안서 텍스트를 복사했어요'); return; }

    if (act === 'calc-preset') { state.calc.setup = Number(el.dataset.val); save(); renderAllForms(); refreshCalc(); return; }
    if (act === 'calc-monthly') { state.calc.monthly = Number(el.dataset.val); save(); renderAllForms(); refreshCalc(); return; }
    if (act === 'calc-months') { state.calc.months = Number(el.dataset.val); save(); renderAllForms(); refreshCalc(); return; }
    if (act === 'copy-calc') { copy(calcText(), '시뮬레이션을 복사했어요'); return; }

    if (act === 'fill-ncnda') {
      const p = state.prop;
      if (String(p.brand || '').trim()) state.ncnda.brand = p.brand;
      if (String(p.product || '').trim()) state.ncnda.product = p.product;
      state.ncnda.rate = clamp(num(state.calc.rate), 0, 100);
      state.ncnda.term = clamp(Math.round(num(state.calc.months)), 1, 120);
      save(); renderAllForms(); refreshNcnda(); toast('제안서·계산기 정보를 가져왔어요'); return;
    }
    if (act === 'copy-ncnda') { copy(ncndaText(state.ncnda), '확약서 초안을 복사했어요'); return; }
    if (act === 'copy-ncnda-summary') { copy(ncndaSummaryText(state.ncnda), '요약 문자를 복사했어요'); return; }
    if (act === 'copy-tpl') {
      const t = buildTemplates().filter((x) => x.id === el.dataset.id)[0];
      if (t) copy(t.body, '「' + t.title + '」 문구를 복사했어요');
      return;
    }
  }

  function onInput(e) {
    const t = e.target.closest('[data-bind]');
    if (!t) return;
    const path = t.dataset.bind;
    let v = t.value;
    if (t.dataset.type === 'num') v = (v === '' ? '' : Math.max(0, Number(String(v).replace(/[^\d.]/g, '')) || 0));
    setPath(path, v);
    save();

    if (path === 'diag.channel') {
      const ch = chById(v);
      if (ch) { state.diag.fee = ch.fee; const feeEl = $('#diagFee'); if (feeEl) feeEl.value = ch.fee; save(); }
      refreshDiag(); return;
    }
    if (path.indexOf('diag.') === 0) { refreshDiag(); return; }
    if (path.indexOf('prop.') === 0) {
      refreshPaper();
      if (!$('#pane-ncnda').hidden) refreshTemplates();
      return;
    }
    if (path.indexOf('calc.') === 0) {
      refreshCalc();
      if (path === 'calc.rate') { const rr = $('#calcRateVal'); if (rr) rr.textContent = num(state.calc.rate).toFixed(1) + '%'; }
      if (path === 'calc.setup') $$('#calcPresets .preset').forEach((b) => b.classList.toggle('on', Number(b.dataset.val) === num(state.calc.setup)));
      return;
    }
    if (path.indexOf('ncnda.') === 0) { refreshNcnda(); return; }
  }

  function init() {
    load();
    const app = $('#app');
    app.innerHTML = shellHTML();
    $('#pane-diag').innerHTML = paneDiagHTML();
    $('#pane-proposal').innerHTML = paneProposalHTML();
    $('#pane-calc').innerHTML = paneCalcHTML();
    $('#pane-ncnda').innerHTML = paneNcndaHTML();
    $('#pane-evidence').innerHTML = paneEvidenceHTML();
    renderAllForms();
    refreshDiag();
    refreshPaper();
    refreshCalc();
    refreshNcnda();
    refreshTemplates();
    document.addEventListener('click', onClick);
    document.addEventListener('input', onInput);
    document.addEventListener('change', onInput);
    activateTab(state.tab || 'diag', true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
