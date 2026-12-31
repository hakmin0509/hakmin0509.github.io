/* 카드뉴스 스튜디오 — CardNews Studio (v1.0)
   서버·API 키 없이 브라우저에서만 동작하는 정적 카드뉴스 제작 앱.
   - 기본 엔진: 주제 키워드·톤·카테고리 규칙으로 5~7장 슬라이드 카피 즉시 생성
   - 선택: 본인 Gemini API 키(localStorage 전용)로 카피 생성 + 모델 자동 폴백
   - Canvas 렌더링: 한국어 어절 단위 줄바꿈(keep-all) + Auto-fit 글자 축소 + 역할 배지
   - 내보내기: PNG 1장 / 전체 슬라이드 ZIP(무압축 STORE, 외부 라이브러리 없음) */
(function () {
  'use strict';

  // ───────────────────────── 상수 ─────────────────────────
  var FONT = '"Pretendard Variable", Pretendard, "Noto Sans KR", "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", "Segoe UI", Roboto, sans-serif';
  var STORAGE_KEY = 'cardnews-studio-v1';
  var KEY_STORAGE = 'cardnews-studio-gemini-key';
  var GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.0-flash'];

  var RATIOS = { '1:1': [1080, 1080], '4:5': [1080, 1350], '9:16': [1080, 1920] };
  var RATIO_LABEL = { '1:1': '1:1 정사각', '4:5': '4:5 세로', '9:16': '9:16 쇼츠·릴스' };

  var ROLES = { cover: '표지', empathy: '공감', point: '핵심', evidence: '근거', check: '체크', cta: 'CTA', summary: '요약' };

  var TONES = [
    { id: 'info', label: '정보형' },
    { id: 'tip', label: '꿀팁형' },
    { id: 'list', label: '리스트형' },
    { id: 'warn', label: '경고·체크형' }
  ];

  var THEMES = [
    { id: 'clean', name: '클린 화이트', bg1: '#ffffff', bg2: '#edf1fb', ink: '#0f172a', soft: '#475569', accent: '#2563eb', accentInk: '#ffffff', chipBg: '#e6eeff', chipInk: '#1d4ed8', pillBg: '#eef2ff', pillInk: '#3b4661', tipBg: '#f1f5f9', tipInk: '#334155', tipBar: '#2563eb', line: '#dbe3ef', deco: 'rgba(37,99,235,.07)' },
    { id: 'dark', name: '다크 매거진', bg1: '#0f1116', bg2: '#1d212b', ink: '#f7f5ef', soft: '#c3c8d4', accent: '#f5c451', accentInk: '#1a1408', chipBg: '#2a2f3a', chipInk: '#f5c451', pillBg: '#22262f', pillInk: '#e7e2d4', tipBg: '#1f232c', tipInk: '#e6e2d6', tipBar: '#f5c451', line: '#3a3f4c', deco: 'rgba(245,196,81,.08)' },
    { id: 'beige', name: '웜 베이지', bg1: '#f9f2e6', bg2: '#ecdfc8', ink: '#2c2318', soft: '#6a5945', accent: '#b4532a', accentInk: '#ffffff', chipBg: '#f0dfc6', chipInk: '#8a3c1c', pillBg: '#efe3cf', pillInk: '#5b4a36', tipBg: '#efe2cc', tipInk: '#54432f', tipBar: '#b4532a', line: '#dccbb0', deco: 'rgba(180,83,42,.08)' },
    { id: 'forest', name: '포레스트 그린', bg1: '#0f3d2e', bg2: '#17563f', ink: '#f2faf4', soft: '#bcdcc9', accent: '#ffd166', accentInk: '#143628', chipBg: '#1c5c45', chipInk: '#ffe1a1', pillBg: '#1a5440', pillInk: '#d7efe0', tipBg: '#1b5a44', tipInk: '#dcf1e4', tipBar: '#ffd166', line: '#2d6d55', deco: 'rgba(255,209,102,.08)' },
    { id: 'navy', name: '딥 네이비', bg1: '#0b1f4b', bg2: '#14326f', ink: '#f3f6ff', soft: '#b8c8ec', accent: '#7dd3fc', accentInk: '#08243f', chipBg: '#1c4a90', chipInk: '#dceaff', pillBg: '#173d7c', pillInk: '#d3e0fb', tipBg: '#163b79', tipInk: '#d6e3fb', tipBar: '#7dd3fc', line: '#2b4f92', deco: 'rgba(125,211,252,.09)' },
    { id: 'coral', name: '코랄 팝', bg1: '#fff3ee', bg2: '#ffdcd0', ink: '#2b1612', soft: '#6f4038', accent: '#ff5a3c', accentInk: '#ffffff', chipBg: '#ffd9cd', chipInk: '#a2321c', pillBg: '#ffe2d8', pillInk: '#7a3a2c', tipBg: '#ffdcd1', tipInk: '#63291d', tipBar: '#ff5a3c', line: '#f3c2b2', deco: 'rgba(255,90,60,.09)' }
  ];

  var PRESETS = [
    { topic: '겨울 베란다 결로·곰팡이 예방법', channel: '하우스온', tone: 'tip', count: 6, ratio: '4:5', theme: 'clean' },
    { topic: 'AI 앱 무료로 쓰는 법', channel: '', tone: 'info', count: 5, ratio: '1:1', theme: 'navy' },
    { topic: '겨울방학 공부 습관 5가지', channel: '입시 마인드코치', tone: 'list', count: 7, ratio: '4:5', theme: 'beige' },
    { topic: '자영업자 1월 고정비 줄이기', channel: '', tone: 'warn', count: 6, ratio: '1:1', theme: 'forest' }
  ];

  var REFS = {
    applied: '이 앱에 적용한 기법 3가지 — ① 한국어 어절 단위 줄바꿈(keep-all): 공백 기준으로 줄을 바꾸고, 한 어절이 카드 폭보다 길 때만 글자를 나눕니다. ② Auto-fit 넘침 방지: 제목·본문이 카드 안전 영역을 넘으면 글자 크기를 자동으로 줄이고, 편집 화면에 “글자 자동 축소”·“넘침” 경고를 표시합니다. ③ 카드 역할 배지: 표지 / 공감 / 핵심 / 근거 / 체크 / CTA 태그를 자동 배정하고 직접 바꿀 수 있어 논리 흐름을 한눈에 검토할 수 있습니다.',
    repos: [
      { name: 'yunttopia/html-carousel-renderer', url: 'https://github.com/yunttopia/html-carousel-renderer', meta: 'MIT', desc: 'JSON+HTML로 4:5(1080×1350) 카드뉴스·9:16 릴스를 만드는 렌더러. 한국어 어절 줄바꿈(word-break: keep-all)과 오버플로 검사를 포함합니다.' },
      { name: 'commme/cardnews-builder', url: 'https://github.com/commme/cardnews-builder', meta: 'MIT', desc: '20가지 팔레트 × 50가지 프리셋 × 60가지 모션을 조합하는 한국어 8컷 카드뉴스 빌더.' },
      { name: 'yenarchivist/card-news-generator', url: 'https://github.com/yenarchivist/card-news-generator', meta: '오픈소스', desc: '한글 무료 폰트(Pretendard 등)와 Auto-fit 글자 크기 자동 축소, 6종 템플릿을 제공하는 카드뉴스 생성기.' },
      { name: 'eriscolabs/carousel-kit', url: 'https://github.com/eriscolabs/carousel-kit', meta: 'MIT', desc: '오버플로·규격 검증, 라이트/다크 리듬, 정사각·세로·스토리 다중 해상도를 다루는 캐러셀 키트.' }
    ],
    intl: [
      { title: 'From a News Article to Cards: Supporting Card News Production in Student Newsrooms via Model Context Protocol', authors: 'Noh & Hong (GIST)', venue: 'ACM CHI EA 2026', url: 'https://doi.org/10.1145/3772363.3798433', desc: '카드뉴스 제작 6단계 워크플로를 제안하고, 디자인보다 “검토 가능한 논리 구조와 역할 배지”를 먼저 두는 원칙을 보였습니다.' },
      { title: 'PosterLLaVA: Constructing a Unified Multi-modal Layout Generator with LLM', authors: 'Yang et al.', venue: 'arXiv:2406.02884 · 2024', url: 'https://arxiv.org/abs/2406.02884', desc: 'LLM과 멀티모달 모델로 포스터 레이아웃을 자동 생성하는 통합 레이아웃 생성기.' },
      { title: 'Infogen: Generating Complex Statistical Infographics from Documents', authors: 'Ghosh et al.', venue: 'ACL 2025 · arXiv:2507.20046', url: 'https://arxiv.org/abs/2507.20046', desc: '문서에서 복잡한 통계 인포그래픽을 자동으로 구성하는 방법.' },
      { title: 'Infographics Wizard: Flexible Infographics Authoring and Design Exploration', authors: 'Tyagi et al.', venue: 'arXiv:2204.09904 · 2022', url: 'https://arxiv.org/abs/2204.09904', desc: '인포그래픽 제작과 디자인 탐색을 유연하게 돕는 저작 도구.' }
    ],
    kr: [
      { title: 'CardI: 이미지 카드 기반 뉴스 토픽 요약 시스템', authors: '이현아 외 (한양대 ERICA)', venue: '한국HCI학회 2020', url: 'https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE10402728', desc: '뉴스 기사를 이미지 카드로 요약하는 시스템.' },
      { title: '생성형 AI를 이용한 카드뉴스 생성 플랫폼 개발', authors: '양하연 외', venue: '한국정보처리학회 2023', url: 'https://scienceon.kisti.re.kr/srch/selectPORSrchArticle.do?cn=NPAP14389361', desc: '생성형 AI로 카드뉴스 초안을 만드는 플랫폼 연구.' },
      { title: 'CDSS 기반 시니어 복약 정보 카드뉴스 자동 생성 시스템 플로어 설계', authors: '안성희 외 (홍익대·충북대병원)', venue: '한국방송·미디어공학회 2025', url: 'https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12288290', desc: '복약 정보를 어르신이 읽기 쉬운 카드뉴스로 자동 생성하는 시스템 설계.' },
      { title: '알고리즘 기반의 개인화된 카드뉴스 생성 시스템 연구', authors: '김동환 외', venue: 'KCI 2020', url: 'https://dspace.kci.go.kr/handle/kci/1412426', desc: '사용자에 맞춘 카드뉴스를 자동 생성하는 알고리즘 연구.' }
    ]
  };

  // ───────────────────────── 유틸 ─────────────────────────
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function josa(word, pair) {
    // pair: '은/는', '이/가', '을/를', '과/와', '으로/로' — 앞쪽은 받침 있을 때
    var parts = pair.split('/');
    var a = parts[0], b = parts[1];
    var s = String(word || '').trim();
    var ch = s.charAt(s.length - 1);
    var code = ch.charCodeAt(0);
    if (!(code >= 0xAC00 && code <= 0xD7A3)) return b;
    var jong = (code - 0xAC00) % 28;
    if (pair === '으로/로') return (jong === 0 || jong === 8) ? b : a;
    return jong === 0 ? b : a;
  }

  function fill(v, core) { return typeof v === 'function' ? v(core) : v; }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  function setVal(el, v) {
    if (!el) return;
    if (document.activeElement === el) return;
    if (el.type === 'checkbox') { el.checked = !!v; return; }
    var s = v == null ? '' : String(v);
    if (el.value !== s) el.value = s;
  }

  function debounce(fn, ms) {
    var t = null;
    return function () {
      var args = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, args); }, ms);
    };
  }

  // ───────────────────────── 카테고리별 기본 엔진 카피 ─────────────────────────
  var TONE_COVER = {
    info: {
      title: function (c) { return c + '\n한 번에 정리했습니다'; },
      sub: '핵심만 골라 짧게 읽히는 카드뉴스로 담았어요.'
    },
    tip: {
      title: function (c) { return c + '\n이렇게 하면 끝'; },
      sub: '오늘 바로 써먹는 실전 팁만 모았어요.'
    },
    list: {
      title: function (c, n) { return c + '\n' + n + '가지 핵심 정리'; },
      sub: '번호 순서대로 읽으면 1분이면 끝나요.'
    },
    warn: {
      title: function (c) { return c + '\n이건 꼭 확인하세요'; },
      sub: '놓치면 손해 보는 체크리스트예요.'
    }
  };

  var CATEGORIES = [
    {
      id: 'mold',
      keys: ['곰팡이', '결로', '습기', '베란다', '창호', '단열', '제습', '일라이트', '환기', '청소', '하수구'],
      tags: ['#곰팡이제거', '#결로예방', '#베란다관리', '#환기', '#겨울집관리'],
      coverBadge: '겨울 집 관리',
      problem: {
        badge: '왜 지금',
        title: '환기를 줄이는 순간\n곰팡이가 시작됩니다',
        body: '겨울에는 실내외 온도차가 커져 창가와 베란다에 결로가 맺힙니다. 물기가 마르지 않으면 하루 이틀 만에 곰팡이 포자가 자리를 잡아요.',
        tip: '결로는 보이기 전에 온도차부터 줄여야 합니다.'
      },
      points: [
        { role: 'point', badge: 'POINT 01', title: '환기는 짧게, 하루 3번', body: '맞통풍으로 한 번에 5~10분이면 충분합니다. 아침·점심·취침 전, 창을 활짝 열어 공기를 한 번에 바꿔 주세요.', tip: '한겨울에도 5분 환기는 실내 온도를 크게 떨어뜨리지 않아요.' },
        { role: 'point', badge: 'POINT 02', title: '맺힌 물기는 바로 닦기', body: '창틀과 창문에 맺힌 물기를 마른 수건으로 닦아내고, 커튼과 가구는 벽에서 5cm 이상 띄워 공기가 돌게 하세요.', tip: '젖은 걸레를 창틀에 걸어 두면 오히려 습해집니다.' },
        { role: 'evidence', badge: 'POINT 03', title: '온도 20~22℃ · 습도 40~60%', body: '온습도계를 두고 매일 확인하세요. 습도가 60%를 넘으면 제습기나 신문지로 창틀의 물기를 잡고, 실내가 18℃ 아래로 내려가지 않게 합니다.', tip: '실내가 18℃ 아래로 떨어지면 결로가 크게 늘어납니다.' },
        { role: 'check', badge: 'CHECK', title: '이미 핀 곰팡이는 넓히기 전에', body: '표면의 검은 점은 위에서 아래로 전용 제거제로 닦아내고, 깊이 파고든 부위는 차단 코팅으로 마무리해야 재발을 막을 수 있습니다.', tip: '문지르기만 하면 포자가 퍼집니다. 닦은 수건은 바로 버리세요.' }
      ],
      cta: { badge: '마무리', title: '올겨울, 곰팡이 없이 지내세요', body: '이 체크리스트를 저장해 두고 하나씩 따라 해 보세요. 베란다 결로와 곰팡이가 이미 넓어졌다면 전문 제거·코팅 상담이 빠릅니다.' }
    },
    {
      id: 'ai',
      keys: ['ai', '인공지능', '챗봇', '챗gpt', '챗지피티', '제미나이', 'gemini', '무료 앱', '자동화', '프롬프트', '생산성'],
      tags: ['#AI활용', '#무료앱', '#업무자동화', '#프롬프트', '#생산성'],
      coverBadge: 'AI 활용',
      problem: {
        badge: '왜 지금',
        title: 'AI 앱, 아직도\n유료만 쓰고 있나요?',
        body: '요즘 AI는 무료 요금제만으로도 글쓰기·요약·번역·정리 대부분을 해냅니다. 결제부터 하기 전에 무료로 할 수 있는 것부터 써 보는 게 돈을 아끼는 길이에요.',
        tip: '도구를 많이 아는 것보다 하나를 꾸준히 쓰는 쪽이 빠릅니다.'
      },
      points: [
        { role: 'point', badge: 'POINT 01', title: '무료 한도부터 확인하기', body: '제미나이·챗지피티·클로드 모두 무료로 매일 쓸 수 있는 양이 정해져 있습니다. 하루에 몇 번까지 되는지 먼저 확인하고, 중요한 질문을 아껴 쓰세요.', tip: '가벼운 질문은 무료 웹앱으로, 중요한 질문은 남겨 두세요.' },
        { role: 'point', badge: 'POINT 02', title: '질문은 네 칸으로 나누기', body: '① 역할(너는 ○○ 전문가) ② 상황(내 자료·조건) ③ 원하는 형식(표·목록·300자) ④ 예시. 네 칸을 채우면 같은 AI가 훨씬 쓸 만한 답을 줍니다.', tip: '“잘 써 줘”보다 “표로 5줄”처럼 형식을 지정하세요.' },
        { role: 'evidence', badge: 'POINT 03', title: '반복 작업은 내 규칙으로 저장', body: '자주 쓰는 말투와 자료 형식을 한 번 정리해 두고 대화를 시작할 때 붙이면 매번 같은 품질로 답을 받습니다. 반복할수록 아끼는 시간이 커져요.', tip: '자주 쓰는 문장은 메모 앱에 ‘내 프롬프트’로 모아 두세요.' },
        { role: 'check', badge: 'CHECK', title: '개인정보·사실 확인은 필수', body: '주민번호·계좌·고객 정보는 붙여넣지 말고, AI가 알려준 숫자와 날짜는 한 번 더 원문에서 확인하세요. 최종 책임은 사람에게 있습니다.', tip: 'AI 답은 초안, 확인은 내가 하는 것으로 기억하세요.' }
      ],
      cta: { badge: '마무리', title: '오늘 쓸 AI 하나만 정하세요', body: '도구를 열 개 아는 것보다 하나를 매일 쓰는 쪽이 빠릅니다. 이 카드뉴스를 저장해 두고 오늘 한 번만 직접 써 보세요.' }
    },
    {
      id: 'study',
      keys: ['공부', '시험', '내신', '학습', '수능', '숙제', '플래너', '집중', '독서', '영어', '수학', '학원', '방학', '오답', '자습'],
      tags: ['#공부습관', '#겨울방학', '#공부법', '#자기주도학습', '#플래너'],
      coverBadge: '방학 루틴',
      problem: {
        badge: '왜 지금',
        title: '방학이 무너지는 건\n의지 때문이 아닙니다',
        body: '학교 시간표가 사라지면 책상에 앉는 시각이 매일 달라집니다. 시간표 대신 ‘고정된 한 칸’을 만드는 게 핵심이에요.',
        tip: '계획은 시간이 아니라 순서로 짜 보세요.'
      },
      points: [
        { role: 'point', badge: 'POINT 01', title: '시작 시각은 매일 같게', body: '아침 9시든 10시든, 책상에 앉는 시각을 하나로 고정하세요. 몸이 먼저 시간을 기억하면 매일 결심할 일이 줄어듭니다.', tip: '시작 시각을 지키는 것만으로도 절반은 성공입니다.' },
        { role: 'point', badge: 'POINT 02', title: '25분 집중 · 5분 휴식', body: '타이머를 켜고 25분은 한 과목만, 5분은 일어나서 물 마시기. 네 바퀴면 두 시간이라 오전에 한 세트면 충분합니다.', tip: '휴식에 폰을 들면 다음 집중이 깨집니다.' },
        { role: 'evidence', badge: 'POINT 03', title: '오답은 그 자리에서 기록', body: '틀린 문제를 바로 적어 두면 방학 끝에는 나만의 약점 노트가 됩니다. 새 문제집을 사기 전에 이 노트부터 다시 보세요.', tip: '왜 틀렸는지 한 줄만 적어도 복습 효과가 커집니다.' },
        { role: 'check', badge: 'CHECK', title: '폰은 손이 닿지 않게', body: '책상 위에 두면 10분에 한 번씩 흔들립니다. 공부하는 동안은 다른 방이나 가방 속에 넣어 두고, 쉬는 5분에만 확인하세요.', tip: '뒤집어 놓아도 진동은 느껴집니다. 거리에 두세요.' }
      ],
      cta: { badge: '마무리', title: '방학 끝, 차이를 만드는 건 한 칸입니다', body: '오늘 정한 시작 시각 하나만 지켜 보세요. 이 카드뉴스를 저장해 두고 매일 같은 시간에 다시 꺼내 보세요.' }
    },
    {
      id: 'money',
      keys: ['고정비', '절감', '자영업', '사장', '매출', '세금', '보험', '통신비', '구독', '카드', '절약', '가계부', '창업', '마케팅', '비용', '수수료'],
      tags: ['#자영업', '#고정비절감', '#1월정산', '#가게살림', '#절약'],
      coverBadge: '1월 고정비',
      problem: {
        badge: '왜 지금',
        title: '1월 매출은 조용한데\n카드는 계속 찍힙니다',
        body: '연말 이후 비수기에 고정비가 그대로 나가면 2월이 더 어려워집니다. 이번 주에 계약서와 카드 결제 내역을 한 번에 펼쳐 보세요.',
        tip: '줄일 수 있는 건 매출이 아니라 고정비부터입니다.'
      },
      points: [
        { role: 'point', badge: 'POINT 01', title: '안 쓰는 구독·자동결제 끊기', body: '1년에 몇 번 안 쓰는 서비스가 매달 1~3만 원씩 빠져나갑니다. 카드 결제 내역에서 정기결제만 뽑아 하나씩 해지하세요.', tip: '연 1회 결제도 월 기준으로 나눠 보면 숫자가 보입니다.' },
        { role: 'point', badge: 'POINT 02', title: '통신·인터넷 약정 재확인', body: '약정이 끝난 통신비는 그대로 두면 매달 몇만 원이 새어 나갑니다. 알뜰 요금제와 재약정 혜택을 견적 비교해 보세요.', tip: '가게 인터넷과 대표 폰을 함께 묶으면 더 줄어듭니다.' },
        { role: 'check', badge: 'POINT 03', title: '카드 수수료·보험은 1년에 한 번 비교', body: '가맹점 카드 수수료와 사업자 보험은 그대로 두기 쉬운 항목입니다. 1월에 한 번만 견적을 비교해도 몇십만 원이 달라집니다.', tip: '약관에 적힌 갱신일을 달력에 메모해 두세요.' },
        { role: 'evidence', badge: 'POINT 04', title: '지난달 고지서를 기준선으로', body: '전기·가스·배달 앱 지출을 지난달 고지서와 비교해 10%만 줄이는 규칙을 세워 보세요. 매일 기록보다 월말 확인이 오래갑니다.', tip: '작은 절감도 12개월로 곱하면 큰돈이 됩니다.' }
      ],
      cta: { badge: '마무리', title: '고정비 10%만 줄여도 1년이 달라집니다', body: '이번 주에 하나만 끊어 보세요. 이 카드뉴스를 저장해 두고 다음 달 고지서와 비교해 보세요.' }
    },
    {
      id: 'health',
      keys: ['건강', '운동', '다이어트', '수면', '스트레칭', '혈관', '혈당', '비타민', '루틴', '걷기', '물 마시기'],
      tags: ['#건강루틴', '#수면습관', '#걷기', '#스트레칭', '#셀프케어'],
      coverBadge: '건강 루틴',
      problem: {
        badge: '왜 지금',
        title: '몸이 보내는 신호를\n지나치지 마세요',
        body: '잠이 얕아지고 아침이 무거워지는 건 갑자기 생기지 않습니다. 생활 리듬이 흐트러진 신호일 수 있어요.',
        tip: '큰 결심보다 오늘 한 가지 작은 습관이 먼저입니다.'
      },
      points: [
        { role: 'point', badge: 'POINT 01', title: '잠자는 시각을 먼저 맞추기', body: '일어나는 시각보다 잠드는 시각을 매일 같게 해 보세요. 7시간을 채우면 다음 날 집중력과 식욕이 훨씬 안정됩니다.', tip: '취침 1시간 전 밝은 화면을 줄이면 잠드는 시간이 빨라집니다.' },
        { role: 'point', badge: 'POINT 02', title: '물 한 잔과 5분 스트레칭', body: '아침에 일어나 물 한 잔, 목·어깨·허리 스트레칭 5분이면 충분합니다. 하루 종일 앉아 있는 사람일수록 먼저 해 보세요.', tip: '스트레칭은 아프지 않을 만큼만, 천천히 호흡하며 하세요.' },
        { role: 'evidence', badge: 'POINT 03', title: '하루 20분 빠르게 걷기', body: '숨이 조금 찰 정도로 20분 걷기는 혈당과 기분 모두에 도움이 됩니다. 한 번에 못 걸어도 5분씩 네 번으로 나눠도 괜찮아요.', tip: '식사 후 10분 걷기만으로도 혈당 상승을 줄이는 데 도움이 됩니다.' },
        { role: 'check', badge: 'CHECK', title: '아프면 참지 말고 확인하기', body: '가슴 통증·호흡 곤란·갑작스러운 마비 같은 증상은 병원 진료가 먼저입니다. 이 카드뉴스는 일반적인 생활 습관 안내예요.', tip: '복용 중인 약이 있으면 운동 전에 의사·약사와 확인하세요.' }
      ],
      cta: { badge: '마무리', title: '오늘 한 가지만, 일주일만', body: '잠드는 시각이든 걷기 20분이든 하나만 골라 일주일 이어 보세요. 이 카드뉴스를 저장해 두고 매일 체크해 보세요.' }
    },
    {
      id: 'general',
      keys: [],
      tags: ['#카드뉴스', '#정리', '#꿀팁'],
      coverBadge: '핵심 정리',
      problem: {
        badge: '왜 지금',
        title: function (c) { return c + '에서\n가장 먼저 놓치는 것'; },
        body: function (c) { return c + josa(c, '은/는') + ' 검색하면 조각조각 알게 되지만, 순서대로 정리한 한 장이 없으면 실행이 멈춥니다. 지금 가장 불편한 점을 한 줄로 적어 보세요.'; },
        tip: '기준이 있어야 바뀐 걸 알아볼 수 있어요.'
      },
      points: [
        { role: 'point', badge: 'POINT 01', title: '지금 상태부터 한 줄로 적기', body: function (c) { return c + josa(c, '을/를') + ' 하기 전에 지금 어떤 점이 가장 불편한지, 어디서 막히는지 한 줄로 적어 보세요. 기준이 있어야 바뀐 걸 알 수 있습니다.'; }, tip: '기록은 짧을수록 오래갑니다.' },
        { role: 'point', badge: 'POINT 02', title: '오늘 10분 안에 되는 것 하나', body: function (c) { return c + josa(c, '과/와') + ' 관련해 오늘 10분 안에 끝낼 수 있는 것부터 시작하세요. 하나를 끝내 본 경험이 다음 단계를 훨씬 쉽게 만듭니다.'; }, tip: '작게 시작해도 끝까지 가면 큰 차이가 납니다.' },
        { role: 'evidence', badge: 'POINT 03', title: '흔히 하는 실수 피하기', body: '한 번에 다 바꾸려 하거나 남이 쓴 방법을 그대로 옮기면 대개 중간에 멈춥니다. 내 생활에 맞는 것 하나만 남기고 나머지는 덜어내세요.', tip: '완벽한 계획보다 이번 주에 지킬 수 있는 계획이 낫습니다.' },
        { role: 'check', badge: 'CHECK', title: '일주일 뒤 같은 기준으로 돌아보기', body: '일주일 뒤 처음 적어 둔 기준으로 다시 보면 바뀐 점과 안 바뀐 점이 보입니다. 잘된 하나는 이어 가고, 안 되는 하나는 줄이세요.', tip: '점검은 5분이면 충분합니다.' }
      ],
      cta: {
        badge: '마무리',
        title: '오늘 한 가지만 해 보세요',
        body: function (c) { return c + josa(c, '은/는') + ' 작게 시작하는 쪽이 끝까지 갑니다. 이 카드뉴스를 저장해 두고 하나씩 따라 해 보세요.'; }
      }
    }
  ];

  function detectCategory(topic) {
    var low = String(topic || '').toLowerCase();
    for (var i = 0; i < CATEGORIES.length; i++) {
      var cat = CATEGORIES[i];
      for (var j = 0; j < cat.keys.length; j++) {
        var k = cat.keys[j];
        if (/^[a-z0-9 ]+$/.test(k)) {
          var re = new RegExp('(^|[^a-z0-9])' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)');
          if (re.test(low)) return cat;
        } else if (low.indexOf(k) >= 0) return cat;
      }
    }
    return CATEGORIES[CATEGORIES.length - 1];
  }

  function topicCore(topic) {
    var t = String(topic || '').trim().replace(/[?!.]+$/, '');
    t = t.replace(/\s*(예방법|방법|알아보기|총정리|정리|가이드)$/, '').trim();
    t = t.replace(/\s*\d+\s*가지$/, '').trim();
    if (t.length > 26) t = t.slice(0, 26).trim();
    return t || String(topic || '').trim();
  }

  function rolesForCount(count) {
    var roles = ['cover', 'empathy'];
    var points = Math.max(1, count - 3);
    for (var i = 0; i < points; i++) roles.push('point');
    roles.push('cta');
    return roles;
  }

  function buildDeck(opts) {
    var topic = String(opts.topic || '').trim();
    var channel = String(opts.channel || '').trim();
    var count = opts.count === 5 || opts.count === 7 ? opts.count : 6;
    var tone = opts.tone || 'info';
    var cat = detectCategory(topic);
    var core = topicCore(topic);
    var cover = TONE_COVER[tone] || TONE_COVER.info;
    var pointsNeed = Math.max(1, count - 3);
    var slides = [];

    slides.push({
      role: 'cover',
      badge: cat.coverBadge || '핵심 정리',
      title: cover.title(core, pointsNeed),
      body: cover.sub,
      tip: ''
    });

    slides.push({
      role: 'empathy',
      badge: cat.problem.badge || '왜 지금',
      title: fill(cat.problem.title, core),
      body: fill(cat.problem.body, core),
      tip: fill(cat.problem.tip || '', core)
    });

    for (var i = 0; i < pointsNeed; i++) {
      var p = cat.points[i % cat.points.length];
      slides.push({
        role: p.role || 'point',
        badge: p.badge || ('POINT 0' + (i + 1)),
        title: fill(p.title, core),
        body: fill(p.body, core),
        tip: fill(p.tip || '', core)
      });
    }

    var cta = cat.cta;
    slides.push({
      role: 'cta',
      badge: cta.badge || '마무리',
      title: fill(cta.title, core),
      body: fill(cta.body, core),
      tip: fill(cta.tip || '', core) || (channel ? channel + '에서 더 많은 정리를 만나요' : '저장해 두고 필요할 때 다시 보세요')
    });

    return { slides: slides, category: cat.id, hashtags: buildHashtags(topic, cat) };
  }

  var TAG_STOP = { '방법': 1, '예방법': 1, '법': 1, '정리': 1, '가지': 1, '하기': 1, '쓰는': 1, '만드는': 1, '줄이기': 1, '알아보기': 1, '총정리': 1, '가이드': 1, '하는': 1, '대한': 1 };

  function buildHashtags(topic, cat) {
    var raw = String(topic || '').split(/[\s·,，.?!~\/:()\[\]]+/);
    var out = [];
    var seen = {};
    function add(tag) {
      var t = String(tag || '').replace(/\s+/g, '').replace(/^#+/, '');
      if (t.length < 2 || seen['#' + t]) return;
      seen['#' + t] = 1;
      out.push('#' + t);
    }
    raw.forEach(function (w) {
      var t = w.replace(/(으로는|으로|에서|부터|까지|에게|처럼|보다|은|는|이|가|을|를|의|에|와|과|도|로|만)$/, '').replace(/\d+가지$/, '');
      if (!t || t.length < 2 || TAG_STOP[t]) return;
      if (/^[0-9]+$/.test(t)) return;
      if (out.length < 4) add(t);
    });
    (cat.tags || []).forEach(add);
    if (out.length < 6) add('카드뉴스');
    return out.slice(0, 10).join(' ');
  }

  function buildCaption(p) {
    var slides = p.slides || [];
    if (!slides.length) return '';
    var cover = slides[0];
    var last = slides[slides.length - 1];
    var mid = slides.slice(1, slides.length - 1);
    var lines = [];
    lines.push('📌 ' + String(cover.title || '').replace(/\n/g, ' '));
    lines.push('');
    if (cover.body) lines.push(String(cover.body).replace(/\n/g, ' '));
    lines.push('');
    mid.forEach(function (s, i) {
      lines.push((i + 1) + '. ' + String(s.title || '').replace(/\n/g, ' '));
    });
    lines.push('');
    lines.push('👉 ' + String(last.title || '').replace(/\n/g, ' '));
    if (p.channel) lines.push(p.channel + '에서 더 많은 정리를 전합니다.');
    var tags = buildHashtags(p.topic, detectCategory(p.topic));
    if (tags) { lines.push(''); lines.push(tags); }
    return lines.join('\n');
  }

  // ───────────────────────── 상태 ─────────────────────────
  var state = null;
  var lastGeminiTrace = [];
  var lastGeminiModel = '';
  var saveTimer = null;
  var stripSig = '';
  var lastCurrentShown = -1;

  function defaultState() {
    return {
      topic: '', channel: '', count: 6, ratio: '4:5', tone: 'tip', theme: 'clean',
      fontSize: 100, align: 'left', kicker: '카드뉴스', showPage: true, showBrand: true,
      slides: [], current: 0, caption: ''
    };
  }

  function serialize() {
    return {
      v: 1, topic: state.topic, channel: state.channel, count: state.count, ratio: state.ratio,
      tone: state.tone, theme: state.theme, fontSize: state.fontSize, align: state.align,
      kicker: state.kicker, showPage: state.showPage, showBrand: state.showBrand,
      slides: state.slides, current: state.current, caption: state.caption
    };
  }

  function persist() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(serialize()));
      } catch (e) {
        // 사진이 커서 저장 공간이 부족하면 사진을 뺀 사본으로 저장
        try {
          var copy = serialize();
          copy.slides = copy.slides.map(function (s) { var o = {}; for (var k in s) o[k] = s[k]; o.photo = null; return o; });
          localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
          toast('사진이 커서 저장 공간이 부족해요. 사진만 빼고 나머지를 저장했어요.');
        } catch (e2) { /* 저장 불가 환경은 조용히 넘어감 */ }
      }
    }, 220);
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || !Array.isArray(obj.slides) || !obj.slides.length) return null;
      var base = defaultState();
      for (var k in base) if (obj[k] === undefined) obj[k] = base[k];
      if (!RATIOS[obj.ratio]) obj.ratio = '4:5';
      if (!ROLES[['cover', 'empathy', 'point', 'evidence', 'check', 'cta', 'summary'].indexOf(obj.slides[0].role) >= 0 ? obj.slides[0].role : 'point']) obj.slides[0].role = 'cover';
      obj.slides = obj.slides.map(function (s) {
        return {
          role: ROLES[s.role] ? s.role : 'point',
          badge: String(s.badge == null ? '' : s.badge),
          title: String(s.title == null ? '' : s.title),
          body: String(s.body == null ? '' : s.body),
          tip: String(s.tip == null ? '' : s.tip),
          photo: s.photo || null,
          overlay: typeof s.overlay === 'number' ? s.overlay : 45
        };
      });
      obj.current = Math.min(Math.max(0, obj.current | 0), obj.slides.length - 1);
      return obj;
    } catch (e) { return null; }
  }

  function cur() { return state.slides[state.current] || state.slides[0]; }
  function themeOf(id) {
    for (var i = 0; i < THEMES.length; i++) if (THEMES[i].id === id) return THEMES[i];
    return THEMES[0];
  }
  function themeFor(project, hasPhoto) {
    var th = themeOf(project.theme);
    if (!hasPhoto) return th;
    var o = {};
    for (var k in th) o[k] = th[k];
    o.ink = '#ffffff'; o.soft = 'rgba(255,255,255,.9)';
    o.chipBg = 'rgba(255,255,255,.18)'; o.chipInk = '#ffffff';
    o.pillBg = 'rgba(0,0,0,.34)'; o.pillInk = '#ffffff';
    o.tipBg = 'rgba(0,0,0,.42)'; o.tipInk = '#ffffff';
    return o;
  }

  // ───────────────────────── 사진 ─────────────────────────
  var photoMap = new Map();

  function getPhoto(src) {
    if (!src) return null;
    var hit = photoMap.get(src);
    if (hit) return (hit.complete && hit.naturalWidth) ? hit : null;
    var img = new Image();
    img.onload = function () { photoMap.set(src, img); scheduleRedraw(); };
    img.onerror = function () {};
    img.src = src;
    photoMap.set(src, img);
    return null;
  }

  function loadPhoto(src) {
    return new Promise(function (resolve) {
      if (!src) return resolve(null);
      var hit = photoMap.get(src);
      if (hit && hit.complete && hit.naturalWidth) return resolve(hit);
      var img = new Image();
      img.onload = function () { photoMap.set(src, img); resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          var max = 1400;
          var r = Math.min(1, max / Math.max(img.width, img.height));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(img.width * r));
          cv.height = Math.max(1, Math.round(img.height * r));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = function () { reject(new Error('이미지를 불러오지 못했어요.')); };
        img.src = fr.result;
      };
      fr.onerror = function () { reject(new Error('파일을 읽지 못했어요.')); };
      fr.readAsDataURL(file);
    });
  }

  // ───────────────────────── Canvas 렌더러 ─────────────────────────
  function roundRect(ctx, x, y, w, h, r) {
    var rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  // 한국어 어절(keep-all) 단위 줄바꿈: 공백 기준으로 넘기고, 한 어절이 폭보다 길 때만 글자 단위로 나눔
  function wrapText(ctx, text, maxW) {
    var lines = [];
    var paragraphs = String(text == null ? '' : text).split('\n');
    for (var pi = 0; pi < paragraphs.length; pi++) {
      var para = paragraphs[pi].trim();
      if (!para) { if (paragraphs.length > 1) lines.push(''); continue; }
      var words = para.split(/\s+/);
      var line = '';
      for (var wi = 0; wi < words.length; wi++) {
        var w = words[wi];
        var test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width <= maxW) { line = test; continue; }
        if (line) { lines.push(line); line = ''; }
        if (ctx.measureText(w).width > maxW) {
          var chunk = '';
          var chars = Array.from(w);
          for (var ci = 0; ci < chars.length; ci++) {
            var ch = chars[ci];
            if (chunk && ctx.measureText(chunk + ch).width > maxW) { lines.push(chunk); chunk = ch; }
            else chunk += ch;
          }
          if (chunk) line = chunk;
        } else {
          line = w;
        }
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  function layoutSlide(ctx, W, H, slide, project) {
    var u = W / 1080;
    var ratio = H / W;
    var v = ratio > 1.6 ? 1.2 : ratio > 1.1 ? 1.08 : 1.0;
    var fs = (project.fontSize || 100) / 100;
    var padX = 86 * u;
    var padTop = 68 * u;
    var padBottom = 60 * u;
    var contentW = W - padX * 2;
    var headerH = 46 * u;
    var footerH = (project.showBrand && String(project.channel || '').trim()) ? 40 * u : 0;
    var top = padTop + headerH + 36 * u;
    var bottom = H - padBottom - footerH - 22 * u;
    var availH = bottom - top;

    var TITLE = 86 * u * v * fs;
    var BODY = 40 * u * v * fs;
    var SMALL = 28 * u * v * fs;
    var TIP = 27 * u * v * fs;

    var roleText = ROLES[slide.role] || ROLES.point;
    var badgeText = String(slide.badge || '').trim();
    var titleText = String(slide.title || '');
    var bodyText = String(slide.body || '');
    var tipText = String(slide.tip || '').trim();

    var k = 1, res = null, fits = false;
    for (var step = 0; step < 11; step++) {
      k = 1 - step * 0.05;
      var tSize = TITLE * k, bSize = BODY * k, sSize = SMALL * k, tipSize = TIP * k;
      ctx.font = '800 ' + sSize + 'px ' + FONT;
      var roleW = ctx.measureText(roleText).width + sSize * 1.3;
      var badgeW = 0;
      if (badgeText) {
        ctx.font = '700 ' + (sSize * 0.9) + 'px ' + FONT;
        badgeW = ctx.measureText(badgeText).width + sSize * 1.0;
      }
      var rowH = sSize * 1.8;
      var gapRow = sSize * 0.42;
      var rowW = roleW + (badgeW ? gapRow + badgeW : 0);

      ctx.font = '800 ' + tSize + 'px ' + FONT;
      var titleLines = titleText ? wrapText(ctx, titleText, contentW) : [];
      ctx.font = '500 ' + bSize + 'px ' + FONT;
      var bodyLines = bodyText ? wrapText(ctx, bodyText, contentW) : [];
      var tipLines = [];
      if (tipText) {
        ctx.font = '500 ' + tipSize + 'px ' + FONT;
        tipLines = wrapText(ctx, 'TIP · ' + tipText, contentW - sSize * 2.2);
      }

      var titleLH = tSize * 1.2;
      var bodyLH = bSize * 1.52;
      var tipLH = tipSize * 1.44;
      var tipBoxH = tipLines.length ? (sSize * 1.15 + tipLines.length * tipLH) : 0;

      var h = rowH;
      if (titleLines.length) h += sSize * 0.85 + titleLines.length * titleLH;
      if (bodyLines.length) h += sSize * 0.75 + bodyLines.length * bodyLH;
      if (tipBoxH) h += sSize * 1.05 + tipBoxH;

      res = {
        u: u, v: v, k: k, tSize: tSize, bSize: bSize, sSize: sSize, tipSize: tipSize,
        roleText: roleText, badgeText: badgeText, roleW: roleW, badgeW: badgeW, gapRow: gapRow, rowH: rowH, rowW: rowW,
        titleLines: titleLines, bodyLines: bodyLines, tipLines: tipLines,
        titleLH: titleLH, bodyLH: bodyLH, tipLH: tipLH, tipBoxH: tipBoxH,
        padX: padX, padTop: padTop, padBottom: padBottom, contentW: contentW, headerH: headerH, footerH: footerH,
        top: top, bottom: bottom, availH: availH, contentH: h
      };
      if (h <= availH) { fits = true; break; }
    }
    res.fits = fits;
    res.overflow = !fits;
    res.autoFit = res.k < 0.999;
    return res;
  }

  function drawCover(ctx, img, W, H) {
    var iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
    if (!iw || !ih) return;
    var r = Math.max(W / iw, H / ih);
    var dw = iw * r, dh = ih * r;
    ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }

  function drawSlide(ctx, W, H, slide, project, opts) {
    opts = opts || {};
    var thumb = !!opts.thumb;
    var photo = (opts.photo !== undefined) ? opts.photo : getPhoto(slide.photo);
    var th = themeFor(project, !!photo);
    var lay = layoutSlide(ctx, W, H, slide, project);
    var u = lay.u;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 배경
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, th.bg1);
    g.addColorStop(1, th.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (photo) {
      drawCover(ctx, photo, W, H);
      var ov = Math.max(0, Math.min(85, Number(slide.overlay == null ? 45 : slide.overlay))) / 100;
      ctx.fillStyle = 'rgba(0,0,0,' + ov + ')';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = th.deco;
      ctx.beginPath(); ctx.arc(W * 0.94, H * 0.05, W * 0.24, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(W * 0.02, H * 0.97, W * 0.17, 0, Math.PI * 2); ctx.fill();
    }

    // 상단: 배지 pill + 페이지 번호 (썸네일에서는 생략)
    if (!thumb) {
      var kicker = String(project.kicker || '카드뉴스').trim() || '카드뉴스';
      ctx.font = '700 ' + (24 * u) + 'px ' + FONT;
      var kw = ctx.measureText(kicker).width + 30 * u;
      roundRect(ctx, lay.padX, lay.padTop, kw, 44 * u, 22 * u);
      ctx.fillStyle = th.pillBg; ctx.fill();
      ctx.fillStyle = th.pillInk; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
      ctx.fillText(kicker, lay.padX + 15 * u, lay.padTop + 23 * u);

      if (project.showPage) {
        var pg = (opts.current + 1) + '/' + project.slides.length;
        ctx.font = '700 ' + (25 * u) + 'px ' + FONT;
        ctx.textAlign = 'right'; ctx.fillStyle = th.soft; ctx.textBaseline = 'middle';
        ctx.fillText(pg, W - lay.padX, lay.padTop + 23 * u);
      }
    }

    // 내용 (세로 가운데 정렬)
    var contentTop = lay.top + Math.max(0, (lay.availH - lay.contentH) / 2);
    var pad = lay.padX, cw = lay.contentW;
    var cx = pad + cw / 2;
    var center = project.align === 'center';
    var tx = center ? cx : pad;
    var tAlign = center ? 'center' : 'left';
    var sSize = lay.sSize;

    ctx.save();
    if (lay.overflow) {
      ctx.beginPath();
      ctx.rect(0, lay.top - 4 * u, W, lay.availH + 4 * u);
      ctx.clip();
    }

    var y = contentTop;

    // 역할 배지 + 강조 배지
    var bx = center ? (cx - lay.rowW / 2) : pad;
    roundRect(ctx, bx, y, lay.roleW, lay.rowH, lay.rowH / 2);
    ctx.fillStyle = th.accent; ctx.fill();
    ctx.fillStyle = th.accentInk;
    ctx.font = '800 ' + sSize + 'px ' + FONT;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lay.roleText, bx + lay.roleW / 2, y + lay.rowH / 2 + 1);

    if (lay.badgeText) {
      var bx2 = bx + lay.roleW + lay.gapRow;
      roundRect(ctx, bx2, y + lay.rowH * 0.1, lay.badgeW, lay.rowH * 0.8, lay.rowH * 0.4);
      ctx.fillStyle = th.chipBg; ctx.fill();
      ctx.fillStyle = th.chipInk;
      ctx.font = '700 ' + (sSize * 0.9) + 'px ' + FONT;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lay.badgeText, bx2 + lay.badgeW / 2, y + lay.rowH / 2 + 1);
    }
    y += lay.rowH;

    // 제목
    if (lay.titleLines.length) {
      y += sSize * 0.85;
      ctx.fillStyle = th.ink;
      ctx.font = '800 ' + lay.tSize + 'px ' + FONT;
      ctx.textAlign = tAlign; ctx.textBaseline = 'top';
      for (var i = 0; i < lay.titleLines.length; i++) {
        ctx.fillText(lay.titleLines[i], tx, y);
        y += lay.titleLH;
      }
    }

    // 본문
    if (lay.bodyLines.length) {
      y += sSize * 0.75;
      ctx.fillStyle = th.soft;
      ctx.font = '500 ' + lay.bSize + 'px ' + FONT;
      ctx.textAlign = tAlign; ctx.textBaseline = 'top';
      for (var j = 0; j < lay.bodyLines.length; j++) {
        ctx.fillText(lay.bodyLines[j], tx, y);
        y += lay.bodyLH;
      }
    }

    // 하단 팁 박스
    if (!thumb && lay.tipLines.length) {
      y += sSize * 1.05;
      roundRect(ctx, pad, y, cw, lay.tipBoxH, 18 * u);
      ctx.fillStyle = th.tipBg; ctx.fill();
      roundRect(ctx, pad, y, 6 * u, lay.tipBoxH, 3 * u);
      ctx.fillStyle = th.tipBar; ctx.fill();
      ctx.fillStyle = th.tipInk;
      ctx.font = '500 ' + lay.tipSize + 'px ' + FONT;
      ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      var ty = y + sSize * 0.56;
      for (var t = 0; t < lay.tipLines.length; t++) {
        ctx.fillText(lay.tipLines[t], pad + sSize * 1.15, ty);
        ty += lay.tipLH;
      }
      y += lay.tipBoxH;
    }

    ctx.restore();

    // 하단 브랜드 표기
    if (!thumb && project.showBrand && String(project.channel || '').trim()) {
      ctx.font = '700 ' + (26 * u) + 'px ' + FONT;
      ctx.fillStyle = th.soft;
      ctx.textBaseline = 'middle';
      ctx.textAlign = center ? 'center' : 'left';
      ctx.fillText(String(project.channel).trim(), center ? cx : pad, H - lay.padBottom - 8 * u);
    }

    ctx.restore();
    return { autoFit: lay.autoFit, overflow: lay.overflow, k: lay.k };
  }

  // ───────────────────────── 화면 렌더 ─────────────────────────
  var redrawScheduled = false;
  function scheduleRedraw() {
    if (redrawScheduled) return;
    redrawScheduled = true;
    requestAnimationFrame(function () {
      redrawScheduled = false;
      try { renderPreview(); syncStrip(); } catch (e) {}
    });
  }

  var lastMeta = { autoFit: false, overflow: false };

  function renderPreview() {
    var cv = $('#preview');
    if (!cv || !state.slides.length) return;
    var dim = RATIOS[state.ratio] || RATIOS['4:5'];
    var W = dim[0], H = dim[1];
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    var ctx = cv.getContext('2d');
    var meta = drawSlide(ctx, W, H, cur(), state, { current: state.current });
    lastMeta = meta;
    var pos = $('#stage-pos');
    if (pos) pos.textContent = (state.current + 1) + ' / ' + state.slides.length;
    var fit = $('#fit-badge');
    if (fit) fit.hidden = !(meta.autoFit && !meta.overflow);
    var ow = $('#overflow-warn');
    if (ow) ow.hidden = !meta.overflow;
  }

  function syncStrip() {
    var strip = $('#slide-strip');
    if (!strip) return;
    var dim = RATIOS[state.ratio] || RATIOS['4:5'];
    var TW = 132;
    var TH = Math.round(TW * dim[1] / dim[0]);
    var sig = state.slides.length + '|' + state.ratio + '|' + state.slides.map(function (s) { return s.role; }).join(',');
    if (sig !== stripSig) {
      stripSig = sig;
      strip.innerHTML = '';
      state.slides.forEach(function (s, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'thumb'; b.dataset.idx = String(i);
        b.setAttribute('aria-label', (i + 1) + '번째 장 ' + (ROLES[s.role] || '핵심'));
        var c = document.createElement('canvas');
        c.width = TW; c.height = TH;
        var no = document.createElement('span'); no.className = 'tno'; no.textContent = String(i + 1);
        var ro = document.createElement('span'); ro.className = 'trole'; ro.textContent = ROLES[s.role] || '핵심';
        b.appendChild(c); b.appendChild(no); b.appendChild(ro);
        b.addEventListener('click', function () {
          state.current = i;
          renderPreview(); renderEditFields(); syncStrip(); persist();
        });
        strip.appendChild(b);
      });
    }
    Array.prototype.forEach.call(strip.children, function (b, i) {
      b.setAttribute('aria-current', i === state.current ? 'true' : 'false');
      var c = b.querySelector('canvas');
      var ctx = c.getContext('2d');
      drawSlide(ctx, c.width, c.height, state.slides[i], state, { current: i, thumb: true });
      var rl = b.querySelector('.trole');
      if (rl) rl.textContent = ROLES[state.slides[i].role] || '핵심';
    });
    if (lastCurrentShown !== state.current) {
      lastCurrentShown = state.current;
      var act = strip.children[state.current];
      // 페이지를 세로로 흔들지 않도록 썸네일 줄만 가로로 스크롤
      if (act) {
        try {
          var target = act.offsetLeft - strip.clientWidth / 2 + act.clientWidth / 2;
          strip.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
        } catch (e) { strip.scrollLeft = Math.max(0, act.offsetLeft - strip.clientWidth / 2 + act.clientWidth / 2); }
      }
    }
  }

  function syncForm() {
    setVal($('#topic'), state.topic);
    setVal($('#channel'), state.channel);
    setVal($('#kicker'), state.kicker);
    setVal($('#fontsize'), state.fontSize);
    var fv = $('#fontsize-val'); if (fv) fv.textContent = state.fontSize + '%';
    $all('#count-seg button').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.count) === state.count)); });
    $all('#ratio-seg button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.ratio === state.ratio)); });
    $all('#tone-seg button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tone === state.tone)); });
    $all('#align-seg button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.align === state.align)); });
    $all('#themes .theme-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.theme === state.theme)); });
    var sp = $('#show-page'); if (sp && document.activeElement !== sp) sp.checked = !!state.showPage;
    var sb = $('#show-brand'); if (sb && document.activeElement !== sb) sb.checked = !!state.showBrand;
  }

  function renderEditFields() {
    var s = cur();
    if (!s) return;
    var ep = $('#edit-pos');
    if (ep) ep.textContent = (state.current + 1) + '번째 장';
    setVal($('#ed-role'), s.role);
    setVal($('#ed-badge'), s.badge);
    setVal($('#ed-title'), s.title);
    setVal($('#ed-body'), s.body);
    setVal($('#ed-tip'), s.tip);
    var ov = $('#ed-overlay');
    var ovv = (s.overlay == null ? 45 : s.overlay);
    if (ov && document.activeElement !== ov) ov.value = ovv;
    var ovl = $('#ed-overlay-val'); if (ovl) ovl.textContent = ovv + '%';
    var bgState = $('#bg-state');
    if (bgState) bgState.textContent = s.photo ? '사진 적용됨 ✓' : '';
  }

  function renderCaptionField() {
    setVal($('#caption'), state.caption);
  }

  function renderAll() {
    syncForm();
    renderPreview();
    syncStrip();
    renderEditFields();
    renderCaptionField();
    persist();
  }

  // ───────────────────────── 동작 ─────────────────────────
  function ensureCurrent() {
    if (!state.slides.length) return;
    if (state.current < 0) state.current = 0;
    if (state.current >= state.slides.length) state.current = state.slides.length - 1;
  }

  function generate() {
    var topic = String(state.topic || '').trim();
    if (!topic) {
      toast('주제를 한 줄 먼저 적어 주세요.');
      var t = $('#topic');
      if (t) t.focus();
      return false;
    }
    var deck = buildDeck({ topic: topic, channel: state.channel, count: state.count, tone: state.tone });
    var old = state.slides || [];
    state.slides = deck.slides.map(function (s, i) {
      return {
        role: s.role, badge: s.badge, title: s.title, body: s.body, tip: s.tip || '',
        photo: old[i] && old[i].photo ? old[i].photo : null,
        overlay: old[i] && typeof old[i].overlay === 'number' ? old[i].overlay : 45
      };
    });
    state.current = 0;
    state.caption = buildCaption(state);
    lastCurrentShown = -1;
    renderAll();
    return true;
  }

  function applyPreset(i, thenGenerate) {
    var p = PRESETS[i];
    if (!p) return;
    state.topic = p.topic; state.channel = p.channel; state.tone = p.tone;
    state.count = p.count; state.ratio = p.ratio; state.theme = p.theme;
    if (thenGenerate !== false) generate();
    else renderAll();
  }

  function selectSlide(i) {
    ensureCurrent();
    if (i < 0) i = state.slides.length - 1;
    if (i >= state.slides.length) i = 0;
    state.current = i;
    renderPreview(); renderEditFields(); syncStrip(); persist();
  }

  function addSlide() {
    if (state.slides.length >= 12) { toast('슬라이드는 최대 12장까지예요.'); return; }
    var s = cur();
    var idx = state.current + 1;
    state.slides.splice(idx, 0, {
      role: 'point', badge: 'POINT ' + pad2(state.slides.length), title: '새 슬라이드 제목',
      body: '내용을 여기에 적어 보세요.', tip: '', photo: null, overlay: s ? (s.overlay == null ? 45 : s.overlay) : 45
    });
    state.current = idx;
    lastCurrentShown = -1;
    renderAll();
  }

  function deleteSlide() {
    if (state.slides.length <= 1) { toast('마지막 한 장은 지울 수 없어요.'); return; }
    state.slides.splice(state.current, 1);
    if (state.current >= state.slides.length) state.current = state.slides.length - 1;
    lastCurrentShown = -1;
    renderAll();
  }

  function moveSlide(dir) {
    var i = state.current, j = i + dir;
    if (j < 0 || j >= state.slides.length) return;
    var tmp = state.slides[i]; state.slides[i] = state.slides[j]; state.slides[j] = tmp;
    state.current = j;
    lastCurrentShown = -1;
    renderAll();
  }

  function softUpdate() {
    renderPreview();
    syncStrip();
    persist();
  }

  // ───────────────────────── 내보내기 ─────────────────────────
  function canvasToBlob(cv) {
    return new Promise(function (resolve) {
      if (cv.toBlob) cv.toBlob(function (b) { resolve(b); }, 'image/png');
      else {
        try {
          var data = cv.toDataURL('image/png').split(',')[1];
          var bin = atob(data);
          var u8 = new Uint8Array(bin.length);
          for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          resolve(new Blob([u8], { type: 'image/png' }));
        } catch (e) { resolve(null); }
      }
    });
  }

  function downloadBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { try { a.remove(); } catch (e) {} URL.revokeObjectURL(url); }, 4000);
  }

  async function renderSlideCanvas(i) {
    var dim = RATIOS[state.ratio] || RATIOS['4:5'];
    var W = dim[0], H = dim[1];
    var slide = state.slides[i];
    var photo = slide.photo ? await loadPhoto(slide.photo) : null;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    drawSlide(cv.getContext('2d'), W, H, slide, state, { current: i, photo: photo });
    return cv;
  }

  async function exportPNG() {
    var btn = $('#btn-png');
    if (btn) btn.disabled = true;
    try {
      var cv = await renderSlideCanvas(state.current);
      var blob = await canvasToBlob(cv);
      if (!blob) throw new Error('PNG를 만들지 못했어요.');
      downloadBlob(blob, 'cardnews-' + pad2(state.current + 1) + '.png');
      toast('PNG로 저장했어요 · ' + (state.current + 1) + '번째 장');
    } catch (e) {
      toast('PNG 저장 실패: ' + (e.message || e));
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ── 무압축 STORE ZIP 빌더 (외부 라이브러리 없음 · file://에서도 동작) ──
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(u8) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function buildZip(files) {
    var enc = new TextEncoder();
    var chunks = [], central = [], offset = 0;
    var now = new Date();
    var dosTime = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF;
    var dosDate = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    files.forEach(function (f) {
      var nameB = enc.encode(f.name);
      var data = f.data;
      var crc = crc32(data);
      var local = new Uint8Array(30 + nameB.length);
      var dv = new DataView(local.buffer);
      dv.setUint32(0, 0x04034b50, true);
      dv.setUint16(4, 20, true);
      dv.setUint16(6, 0x0800, true);
      dv.setUint16(8, 0, true);
      dv.setUint16(10, dosTime, true);
      dv.setUint16(12, dosDate, true);
      dv.setUint32(14, crc, true);
      dv.setUint32(18, data.length, true);
      dv.setUint32(22, data.length, true);
      dv.setUint16(26, nameB.length, true);
      dv.setUint16(28, 0, true);
      local.set(nameB, 30);
      chunks.push(local, data);

      var c = new Uint8Array(46 + nameB.length);
      var cv = new DataView(c.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameB.length, true);
      cv.setUint32(42, offset, true);
      c.set(nameB, 46);
      central.push(c);
      offset += local.length + data.length;
    });
    var cdSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new Uint8Array(22);
    var ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    var all = chunks.concat(central);
    all.push(end);
    return new Blob(all, { type: 'application/zip' });
  }

  async function exportZIP() {
    var btn = $('#btn-zip');
    if (!state.slides.length) return;
    if (btn) { btn.disabled = true; btn.dataset.label = btn.textContent; btn.textContent = '🗂 ZIP 만드는 중…'; }
    try {
      var files = [];
      for (var i = 0; i < state.slides.length; i++) {
        var cv = await renderSlideCanvas(i);
        var blob = await canvasToBlob(cv);
        if (!blob) throw new Error('PNG를 만들지 못했어요.');
        var buf = new Uint8Array(await blob.arrayBuffer());
        files.push({ name: 'cardnews-' + pad2(i + 1) + '.png', data: buf });
      }
      var captionTxt = String(state.caption || buildCaption(state));
      files.push({ name: 'caption.txt', data: new TextEncoder().encode(captionTxt) });
      var zip = buildZip(files);
      downloadBlob(zip, 'cardnews-studio.zip');
      toast('전체 ' + state.slides.length + '장 + caption.txt를 ZIP으로 저장했어요.');
    } catch (e) {
      toast('ZIP 저장 실패: ' + (e.message || e));
    } finally {
      if (btn) { btn.disabled = false; if (btn.dataset.label) btn.textContent = btn.dataset.label; }
    }
  }

  // ───────────────────────── 복사 ─────────────────────────
  async function copyText(text) {
    if (!text) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) { /* next */ }
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e2) { return false; }
  }

  // ───────────────────────── Gemini (선택) ─────────────────────────
  function getKey() {
    var el = $('#gemini-key');
    var v = el ? el.value.trim() : '';
    if (v) return v;
    try { return (localStorage.getItem(KEY_STORAGE) || '').trim(); } catch (e) { return ''; }
  }

  function maskKey(k) {
    if (!k) return '';
    if (k.length <= 8) return '•'.repeat(k.length);
    return k.slice(0, 4) + '…' + k.slice(-4);
  }

  function refreshKeyStatus() {
    var st = $('#key-status');
    var saved = '';
    try { saved = localStorage.getItem(KEY_STORAGE) || ''; } catch (e) {}
    if (!st) return;
    if (saved) { st.textContent = '저장됨 · ' + maskKey(saved); st.classList.add('ok'); }
    else { st.textContent = '저장된 키 없음'; st.classList.remove('ok'); }
    var inp = $('#gemini-key');
    if (inp && saved && document.activeElement !== inp) inp.value = saved;
  }

  function setAiNote(msg) {
    var el = $('#ai-note');
    if (el) el.textContent = msg || '';
  }

  function buildGeminiPrompt(payload) {
    var toneObj = TONES.filter(function (t) { return t.id === payload.tone; })[0] || TONES[0];
    var roles = rolesForCount(payload.count).map(function (r) { return ROLES[r]; }).join(' → ');
    var lines = [
      '너는 한국어 카드뉴스 카피라이터다. 아래 주제로 바로 게시할 수 있는 카드뉴스를 써라.',
      '주제: "' + payload.topic + '"',
      payload.channel ? ('채널/브랜드명: "' + payload.channel + '"') : '채널/브랜드명: 없음',
      '총 슬라이드: ' + payload.count + '장 · 톤: ' + toneObj.label + ' · 논리 흐름: ' + roles,
      '조건:',
      '- 1번은 표지(후킹 제목 + 부제), 2번은 문제 공감, 중간은 핵심 포인트(구체적 행동·수치), 마지막은 CTA.',
      '- title은 12~22자(줄바꿈 \\n은 최대 1번), body는 50~95자, tip은 18~45자(없으면 빈 문자열), badge는 "POINT 01" 같은 짧은 라벨.',
      '- 과장·허위 정보 금지. 실제로 따라 할 수 있는 조언만.',
      '- 반드시 JSON 하나만 출력: {"slides":[{"badge":"","title":"","body":"","tip":""}],"caption":"게시용 본문 3~5줄","hashtags":["#태그"]}'
    ];
    return lines.join('\n');
  }

  function parseJsonLoose(text) {
    if (!text) return null;
    var t = String(text).trim();
    t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/,'').trim();
    try { return JSON.parse(t); } catch (e) {}
    var a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) {
      try { return JSON.parse(t.slice(a, b + 1)); } catch (e2) {}
    }
    return null;
  }

  async function geminiGenerate(apiKey, payload) {
    var prompt = buildGeminiPrompt(payload);
    var trace = [];
    var lastErr = null;
    for (var mi = 0; mi < GEMINI_MODELS.length; mi++) {
      var model = GEMINI_MODELS[mi];
      trace.push(model);
      var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(apiKey);
      var res;
      try {
        res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.85, responseMimeType: 'application/json' }
          })
        });
      } catch (netErr) {
        lastErr = new Error('네트워크 오류');
        continue;
      }
      if (!res.ok) {
        var msg = '';
        try { var ej = await res.json(); msg = (ej && ej.error && ej.error.message) || ''; } catch (e) {}
        var retryable = res.status === 404 || res.status === 429 || res.status === 503 ||
          (res.status === 400 && /model|not found|no longer|deprecated|supported/i.test(msg));
        lastErr = new Error('Gemini ' + res.status + (msg ? ' · ' + msg : ''));
        if (retryable) continue;
        throw lastErr;
      }
      var data = await res.json();
      var cand = data && data.candidates && data.candidates[0];
      var parts = (cand && cand.content && cand.content.parts) || [];
      var text = parts.map(function (p) { return p.text || ''; }).join('');
      var parsed = parseJsonLoose(text);
      if (!parsed) throw new Error('AI 응답을 JSON으로 해석하지 못했어요.');
      return { parsed: parsed, model: model, trace: trace };
    }
    throw lastErr || new Error('사용할 수 있는 Gemini 모델이 없어요.');
  }

  async function runGemini() {
    var key = getKey();
    if (!key) {
      toast('Gemini API 키를 먼저 넣어 주세요. (키 없이도 기본 엔진으로 만들 수 있어요)');
      var d = $('#ai-details'); if (d) d.open = true;
      var ki = $('#gemini-key'); if (ki) ki.focus();
      return;
    }
    var topic = String(state.topic || '').trim();
    if (!topic) { toast('주제를 한 줄 먼저 적어 주세요.'); return; }
    var btn = $('#btn-ai-generate');
    if (btn) { btn.disabled = true; btn.textContent = '🤖 AI가 카피 쓰는 중…'; }
    setAiNote('Gemini에 요청하는 중…');
    try {
      var out = await geminiGenerate(key, { topic: topic, channel: String(state.channel || '').trim(), count: state.count, tone: state.tone });
      var parsed = out.parsed;
      var aiSlides = Array.isArray(parsed.slides) ? parsed.slides.slice(0, state.count) : [];
      if (!aiSlides.length) throw new Error('AI가 슬라이드를 비워 보냈어요.');
      var roles = rolesForCount(state.count);
      var old = state.slides || [];
      state.slides = aiSlides.map(function (s, i) {
        return {
          role: roles[i] || 'point',
          badge: String(s.badge || '').slice(0, 24) || (roles[i] === 'cover' ? '표지' : 'POINT ' + pad2(i)),
          title: String(s.title || '').replace(/\\n/g, '\n').slice(0, 140),
          body: String(s.body || '').replace(/\\n/g, '\n').slice(0, 360),
          tip: String(s.tip || '').slice(0, 120),
          photo: old[i] && old[i].photo ? old[i].photo : null,
          overlay: old[i] && typeof old[i].overlay === 'number' ? old[i].overlay : 45
        };
      });
      state.current = 0;
      lastCurrentShown = -1;
      var tags = Array.isArray(parsed.hashtags) ? parsed.hashtags.join(' ') : '';
      var cap = parsed.caption ? String(parsed.caption) : buildCaption(state);
      state.caption = [cap, tags].filter(Boolean).join('\n\n');
      lastGeminiTrace = out.trace.slice();
      lastGeminiModel = out.model;
      renderAll();
      setAiNote('✓ ' + out.model + ' 사용' + (out.trace.length > 1 ? ' (' + (out.trace.length - 1) + '번 자동 폴백)' : '') + ' · 카드 ' + state.slides.length + '장 갱신');
      toast('AI가 카드뉴스 카피를 새로 썼어요.');
    } catch (err) {
      setAiNote('AI 실패: ' + (err && err.message ? err.message : err));
      toast('AI 생성에 실패했어요');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '🤖 AI로 카피 생성'; }
    }
  }

  // ───────────────────────── 논문·깃허브 모달 ─────────────────────────
  function renderRefs() {
    var body = $('#ref-body');
    if (!body) return;
    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    var html = '';
    html += '<p class="hint" style="margin:0 0 14px">' + esc(REFS.applied) + '</p>';

    html += '<div class="ref-group"><h3>GitHub 오픈소스 4종</h3><ul class="ref-list">';
    REFS.repos.forEach(function (r) {
      html += '<li class="ref-item"><a href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">' + esc(r.name) + '</a>' +
        '<div class="ref-meta"><span class="ref-tag">' + esc(r.meta) + '</span></div>' +
        '<p>' + esc(r.desc) + '</p></li>';
    });
    html += '</ul></div>';

    html += '<div class="ref-group"><h3>해외·국제 논문 4편</h3><ul class="ref-list">';
    REFS.intl.forEach(function (p) {
      html += '<li class="ref-item"><a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.title) + '</a>' +
        '<div class="ref-meta"><span>' + esc(p.authors) + '</span><span class="ref-tag">' + esc(p.venue) + '</span></div>' +
        '<p>' + esc(p.desc) + '</p></li>';
    });
    html += '</ul></div>';

    html += '<div class="ref-group"><h3>국내 논문 4편</h3><ul class="ref-list">';
    REFS.kr.forEach(function (p) {
      html += '<li class="ref-item"><a href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">' + esc(p.title) + '</a>' +
        '<div class="ref-meta"><span>' + esc(p.authors) + '</span><span class="ref-tag">' + esc(p.venue) + '</span></div>' +
        '<p>' + esc(p.desc) + '</p></li>';
    });
    html += '</ul></div>';
    body.innerHTML = html;
  }

  function openRefModal() {
    var m = $('#ref-modal');
    if (!m) return;
    m.hidden = false;
    var c = $('#ref-close'); if (c) c.focus();
  }
  function closeRefModal() {
    var m = $('#ref-modal');
    if (m) m.hidden = true;
  }

  // ───────────────────────── 이벤트 바인딩 ─────────────────────────
  function bindEvents() {
    // 주제·채널
    var topicEl = $('#topic');
    if (topicEl) topicEl.addEventListener('input', function () { state.topic = topicEl.value; persist(); });
    var chEl = $('#channel');
    if (chEl) chEl.addEventListener('input', function () { state.channel = chEl.value; persist(); });
    if (topicEl) topicEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); generate(); }
    });

    // 프리셋
    $all('#presets .preset').forEach(function (b) {
      b.addEventListener('click', function () { applyPreset(Number(b.dataset.preset), true); toast('프리셋으로 카드뉴스를 만들었어요.'); });
    });

    // 카드 수 / 비율 / 톤 / 정렬
    $all('#count-seg button').forEach(function (b) {
      b.addEventListener('click', function () { state.count = Number(b.dataset.count); syncForm(); persist(); });
    });
    $all('#ratio-seg button').forEach(function (b) {
      b.addEventListener('click', function () { state.ratio = b.dataset.ratio; stripSig = ''; lastCurrentShown = -1; renderAll(); });
    });
    $all('#tone-seg button').forEach(function (b) {
      b.addEventListener('click', function () { state.tone = b.dataset.tone; syncForm(); persist(); });
    });
    $all('#align-seg button').forEach(function (b) {
      b.addEventListener('click', function () { state.align = b.dataset.align; syncForm(); softUpdate(); });
    });

    // 만들기
    var genBtn = $('#btn-generate');
    if (genBtn) genBtn.addEventListener('click', function () { if (generate()) toast('카드뉴스 ' + state.slides.length + '장을 만들었어요.'); });

    // AI 키
    var keySave = $('#btn-key-save');
    if (keySave) keySave.addEventListener('click', function () {
      var v = ($('#gemini-key').value || '').trim();
      if (!v) { toast('API 키를 입력해 주세요.'); return; }
      try { localStorage.setItem(KEY_STORAGE, v); } catch (e) {}
      refreshKeyStatus();
      toast('키를 이 브라우저에 저장했어요. 백업 파일에는 들어가지 않아요.');
    });
    var keyClear = $('#btn-key-clear');
    if (keyClear) keyClear.addEventListener('click', function () {
      try { localStorage.removeItem(KEY_STORAGE); } catch (e) {}
      var inp = $('#gemini-key'); if (inp) inp.value = '';
      refreshKeyStatus();
      toast('저장된 키를 지웠어요.');
    });
    var keyToggle = $('#btn-key-toggle');
    if (keyToggle) keyToggle.addEventListener('click', function () {
      var inp = $('#gemini-key');
      var show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      keyToggle.textContent = show ? '숨기기' : '보기';
    });
    var aiBtn = $('#btn-ai-generate');
    if (aiBtn) aiBtn.addEventListener('click', runGemini);

    // 스테이지 이동
    var prev = $('#btn-prev'); if (prev) prev.addEventListener('click', function () { selectSlide(state.current - 1); });
    var next = $('#btn-next'); if (next) next.addEventListener('click', function () { selectSlide(state.current + 1); });

    // 내보내기
    var pngBtn = $('#btn-png'); if (pngBtn) pngBtn.addEventListener('click', exportPNG);
    var zipBtn = $('#btn-zip'); if (zipBtn) zipBtn.addEventListener('click', exportZIP);

    // 슬라이드 편집 필드
    var edRole = $('#ed-role');
    if (edRole) edRole.addEventListener('change', function () {
      cur().role = edRole.value; stripSig = ''; softUpdate(); renderEditFields();
    });
    ['ed-badge', 'ed-title', 'ed-body', 'ed-tip'].forEach(function (id) {
      var el = $('#' + id);
      if (!el) return;
      el.addEventListener('input', function () {
        var key = id.slice(3); // badge | title | body | tip
        cur()[key] = el.value;
        softUpdate();
      });
    });
    var ovEl = $('#ed-overlay');
    if (ovEl) ovEl.addEventListener('input', function () {
      cur().overlay = Number(ovEl.value);
      var l = $('#ed-overlay-val'); if (l) l.textContent = ovEl.value + '%';
      softUpdate();
    });
    var bgInput = $('#ed-bg');
    if (bgInput) bgInput.addEventListener('change', async function () {
      var f = bgInput.files && bgInput.files[0];
      if (!f) return;
      try {
        var data = await compressImage(f);
        cur().photo = data;
        softUpdate(); renderEditFields();
        toast('배경 사진을 넣었어요. 아래에서 오버레이 농도를 조절해 보세요.');
      } catch (e) {
        toast('사진을 넣지 못했어요: ' + (e.message || e));
      } finally {
        bgInput.value = '';
      }
    });
    var bgClear = $('#ed-bg-clear');
    if (bgClear) bgClear.addEventListener('click', function () {
      if (!cur().photo) { toast('이 장에는 넣은 사진이 없어요.'); return; }
      cur().photo = null; softUpdate(); renderEditFields();
    });

    // 편집 동작
    var up = $('#ed-up'); if (up) up.addEventListener('click', function () { moveSlide(-1); });
    var down = $('#ed-down'); if (down) down.addEventListener('click', function () { moveSlide(1); });
    var add = $('#ed-add'); if (add) add.addEventListener('click', addSlide);
    var del = $('#ed-del'); if (del) del.addEventListener('click', deleteSlide);

    // 디자인
    var fsEl = $('#fontsize');
    if (fsEl) fsEl.addEventListener('input', function () {
      state.fontSize = Number(fsEl.value);
      var l = $('#fontsize-val'); if (l) l.textContent = state.fontSize + '%';
      softUpdate();
    });
    var kickerEl = $('#kicker');
    if (kickerEl) kickerEl.addEventListener('input', function () { state.kicker = kickerEl.value; softUpdate(); });
    var spEl = $('#show-page');
    if (spEl) spEl.addEventListener('change', function () { state.showPage = spEl.checked; softUpdate(); });
    var sbEl = $('#show-brand');
    if (sbEl) sbEl.addEventListener('change', function () { state.showBrand = sbEl.checked; softUpdate(); });

    // 캡션
    var capEl = $('#caption');
    if (capEl) capEl.addEventListener('input', function () { state.caption = capEl.value; persist(); });
    var recap = $('#btn-recap');
    if (recap) recap.addEventListener('click', function () {
      state.caption = buildCaption(state);
      renderCaptionField();
      persist();
      toast('본문과 해시태그를 다시 만들었어요.');
    });
    var copyBtn = $('#btn-copy');
    if (copyBtn) copyBtn.addEventListener('click', async function () {
      var text = state.caption || buildCaption(state);
      var ok = await copyText(text);
      if (ok) {
        toast('본문과 해시태그를 복사했어요. 게시물에 그대로 붙여 넣으세요.');
        var prevTxt = copyBtn.textContent;
        copyBtn.textContent = '✓ 복사됨';
        setTimeout(function () { copyBtn.textContent = prevTxt; }, 1600);
      } else {
        toast('복사가 막혔어요. 아래 본문을 길게 눌러 전체 선택 후 복사해 주세요.');
      }
    });

    // 논문·깃허브 모달
    var refBtn = $('#btn-ref'); if (refBtn) refBtn.addEventListener('click', openRefModal);
    var refClose = $('#ref-close'); if (refClose) refClose.addEventListener('click', closeRefModal);
    var modal = $('#ref-modal');
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeRefModal(); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeRefModal();
    });
  }

  function renderThemes() {
    var box = $('#themes');
    if (!box) return;
    box.innerHTML = '';
    THEMES.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'theme-btn'; b.dataset.theme = t.id;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', '테마 ' + t.name);
      b.innerHTML = '<span class="sw" style="background:linear-gradient(135deg,' + t.bg1 + ',' + t.bg2 + ')">' +
        '<i style="width:14px;background:' + t.accent + '"></i>' +
        '<i style="width:22px;background:' + t.ink + '"></i>' +
        '</span><span class="nm">' + t.name + '</span>';
      b.addEventListener('click', function () { state.theme = t.id; syncForm(); softUpdate(); });
      box.appendChild(b);
    });
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
    });
  }

  // ───────────────────────── 시작 ─────────────────────────
  function init() {
    renderThemes();
    renderRefs();
    refreshKeyStatus();
    bindEvents();

    var saved = loadState();
    if (saved) {
      state = saved;
      renderAll();
    } else {
      state = defaultState();
      applyPreset(0, true);
    }
    registerSW();
  }

  // 테스트·디버그용 공개 핸들
  window.CardNewsStudio = {
    getState: function () { return state; },
    getLastGeminiTrace: function () { return lastGeminiTrace.slice(); },
    getLastGeminiModel: function () { return lastGeminiModel; },
    getLastMeta: function () { return lastMeta; },
    generate: generate,
    applyPreset: applyPreset,
    buildDeck: buildDeck,
    buildCaption: buildCaption,
    GEMINI_MODELS: GEMINI_MODELS,
    ROLES: ROLES,
    THEMES: THEMES,
    REFS: REFS
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
