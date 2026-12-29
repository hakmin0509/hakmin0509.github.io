/* 달러 파이프라인 (Dollar Bridge) — 앱 로직
   ① 자산 진단 ② 실수령 계산기 ③ 영문 등록 빌더 ④ 4주 체크리스트
   모든 상태는 이 브라우저(localStorage)에만 저장됩니다. */
(function () {
  'use strict';

  var STORE_KEY = 'dollar-bridge-v1';

  var DEFAULT_STATE = {
    tab: 'diag',
    diag: { assets: [] },
    calc: { price: 12, units: 20, rate: 1450, paypal: 2.5, itch: 10, patreon: 8 },
    build: null,
    check: {}
  };

  /* ── 데이터: 자산 6종 ─────────────────────────────── */
  var ASSETS = [
    { id: 'webgame', name: 'AI 웹게임', desc: '보드·전략·퍼즐 등 브라우저에서 도는 HTML/JS 게임' },
    { id: 'digital', name: '전자책·PDF·프롬프트', desc: '미니 전자책, 템플릿, AI 프롬프트 팩, 플래너 PDF' },
    { id: 'kproduct', name: '한국 K-상품', desc: 'K-티, 생활용품, 잡화, 스낵 등 사입·발송할 수 있는 실물' },
    { id: 'design', name: '3D·디자인·AI 개발', desc: '3D 모델, 게임 에셋, 로고·웹 개발, 자동화 스크립트' },
    { id: 'art', name: '아트워크·굿즈', desc: '동양화, 포스터, 일러스트, 굿즈 디자인' },
    { id: 'channel', name: 'SNS 채널', desc: '유튜브·틱톡·인스타·스레드 팔로워와 꾸준한 콘텐츠' }
  ];

  /* ── 데이터: 6대 달러 플랫폼 ───────────────────────── */
  var PLATFORMS = [
    {
      id: 'gumroad', name: 'Gumroad', tag: '디지털 상품', feeLabel: '10% + $0.50',
      weights: { webgame: 1, digital: 3, kproduct: 0, design: 2, art: 2, channel: 2 },
      match: {
        digital: '전자책·PDF·프롬프트 팩을 파일 그대로 올려 팔 수 있는 디지털 상품 마켓입니다.',
        design: '디자인 템플릿·3D 에셋·코드 스니펫도 파일 상품으로 올릴 수 있습니다.',
        art: '아트워크를 PDF·ZIP으로 묶어 디지털 상품으로 팔기 좋습니다.',
        channel: 'SNS 팔로워에게 바로 공유할 수 있는 짧은 결제 링크가 나옵니다.',
        webgame: '웹게임도 ZIP 파일로 올릴 수 있지만, 게임만 판다면 itch.io가 더 맞습니다.',
        kproduct: '실물 배송 상품에는 맞지 않습니다.'
      },
      first: 'Gumroad 가입 → New product → Digital product에 PDF·ZIP 업로드 → 가격($9~$19) 입력 → 링크를 SNS에 공유'
    },
    {
      id: 'itch', name: 'itch.io', tag: '인디 게임', feeLabel: '기본 10% (자율 배분)',
      weights: { webgame: 3, digital: 1, kproduct: 0, design: 1, art: 1, channel: 1 },
      match: {
        webgame: '브라우저 웹게임을 ZIP·HTML 빌드로 올려 바로 팔 수 있는 인디 게임 마켓입니다. 수익 배분 몫도 내가 정합니다.',
        art: '게임 스타일 아트·에셋 팩을 올릴 수 있습니다.',
        design: '게임 에셋·3D 모델·툴을 게임 개발자에게 팔 수 있습니다.',
        digital: '게임에 붙는 가이드·사운드 팩 같은 디지털 파일도 올릴 수 있습니다.',
        channel: '게임 개발 채널과 연결해 데브로그로 팔 수 있습니다.',
        kproduct: '실물 상품 판매용은 아닙니다.'
      },
      first: 'itch.io 가입 → Upload new project → 웹게임 ZIP·HTML 업로드 → 가격 $2~$7 또는 Name your own price → Revenue share 10% 확인 → 링크 공유'
    },
    {
      id: 'ebay', name: 'eBay', tag: 'K-상품 역직구', feeLabel: '약 13.25% + $0.30',
      weights: { webgame: 0, digital: 0, kproduct: 3, design: 1, art: 1, channel: 0 },
      match: {
        kproduct: '한국 상품을 사진·배송·가격만 정해 바로 미국·전 세계로 역직구 판매하는 곳입니다.',
        art: '실물 아트 상품(포스터·굿즈)을 배송해 팔 수 있습니다.',
        design: '실물로 만든 수집품·에셋에 어울립니다.',
        webgame: '디지털 파일 판매 구조가 아닙니다.',
        digital: '디지털 파일 판매 구조가 아닙니다.',
        channel: '채널 구독보다는 단건 실물 판매에 맞습니다.'
      },
      first: 'eBay Seller Center → List an item → 카테고리·사진 5장·상태 입력 → Korea Post EMS(추적) 배송비 → 결제·세금 정보 확인'
    },
    {
      id: 'etsy', name: 'Etsy', tag: '아트·디지털 아트', feeLabel: '6.5% + $0.20 + 결제수수료',
      weights: { webgame: 0, digital: 2, kproduct: 1, design: 2, art: 3, channel: 1 },
      match: {
        art: '동양화·포스터·일러스트를 디지털 PDF나 실물로 파는 사람들이 모이는 마켓입니다.',
        digital: '플래너·템플릿·프린터블 PDF를 즉시 다운로드(instant download)로 팔 수 있습니다.',
        design: '굿즈 디자인·템플릿도 Etsy에서 잘 팔립니다.',
        kproduct: '한국에서 직접 만든 상품은 가능하지만, 일반 사입품은 정책상 제한이 있습니다.',
        channel: 'Etsy는 자체 검색 유입이 커서 SNS 없이도 노출됩니다.',
        webgame: '게임 판매 품목으로는 맞지 않습니다.'
      },
      first: 'Shop Manager → Add listing → 디지털 파일(PDF) 또는 실물 선택 → 태그 13개·가격 → 목업 이미지 등록'
    },
    {
      id: 'upwork', name: 'Upwork', tag: '프리랜서 수주', feeLabel: '10%',
      weights: { webgame: 2, digital: 1, kproduct: 0, design: 3, art: 1, channel: 1 },
      match: {
        design: '3D 모델링·디자인·웹개발·AI 자동화 스킬을 프로젝트 단위로 팔 수 있는 프리랜서 마켓입니다.',
        webgame: '게임 개발·HTML5·Unity 작업을 프로젝트로 수주할 수 있습니다.',
        channel: '포트폴리오 대신 보여 줄 결과물이 있으면 수주가 빨라집니다.',
        digital: 'PDF·프롬프트 제작·자료 정리 작업을 의뢰로 받을 수 있습니다.',
        art: '일러스트·그래픽 작업을 의뢰로 받을 수 있습니다.',
        kproduct: '실물 상품 판매보다는 소싱·구매대행에 가깝습니다.'
      },
      first: '프로필 작성 → 타이틀(예: 3D Designer & AI Developer) → 포트폴리오 3개 → 하루 2~3건 Proposal 제출'
    },
    {
      id: 'patreon', name: 'Patreon', tag: '월 구독 후원', feeLabel: '8~12%',
      weights: { webgame: 1, digital: 2, kproduct: 0, design: 1, art: 2, channel: 3 },
      match: {
        channel: '꾸준한 콘텐츠와 팔로워가 있으면 월 구독으로 매달 달러를 받는 구조입니다.',
        art: '아트워크를 매주·매달 보내 주는 멤버십으로 만들 수 있습니다.',
        digital: '프롬프트·플래너·템플릿을 매달 새로 주는 구독 상품에 어울립니다.',
        webgame: '게임 개발 과정과 업데이트를 후원받는 구조에 어울립니다.',
        design: '디자인·개발 강좌·템플릿을 구독으로 나눠 줄 수 있습니다.',
        kproduct: '구독보다는 단건 판매가 맞습니다.'
      },
      first: '페이지 만들기 → 멤버십 티어 1개($3~$10) → 첫 콘텐츠 예고 게시 → PayPal·카드 결제 연결'
    }
  ];

  /* ── 데이터: 등록 빌더 프리셋 4종 ───────────────────── */
  var BUILDER_TYPES = [
    {
      id: 'itch', plat: 'itch.io', label: 'AI 웹게임', sub: '보드·전략 게임', titleLimit: 60, maxTags: 10,
      defaults: {
        name: 'Neon Tactics — AI Strategy Board Game',
        hook: 'A fast 15-minute tactical board game you can play right in your browser, solo against an adaptive AI.',
        feat: 'Play solo against an AI opponent with 3 difficulty levels\nCapture hex nodes, chain combos, and block the enemy line\nRuns offline in the browser — no install, no account\nKeyboard, mouse, and touch controls',
        price: 4.99, extraTags: ''
      },
      priceHint: '인디 게임 충동구매 구간($2~$7). 첫 출시는 Name your own price + 최소 $2도 시도해 볼 수 있습니다.',
      tags: ['ai game', 'strategy game', 'board game', 'web game', 'html5 game', 'tactics', 'indie game', 'browser game', 'singleplayer', '2d game'],
      tips: [
        'itch.io에 웹 빌드(HTML)나 ZIP을 올리면 됩니다. PayPal 계정으로 달러 정산합니다.',
        '가격은 USD로 입력하세요. itch.io가 방문자 통화로 자동 환산해 보여 줍니다.',
        '페이지 맨 위 스크린샷·GIF가 클릭률을 좌우합니다. 첫 화면 플레이 장면을 넣으세요.',
        '세금 서류(W-8BEN)를 먼저 제출하면 미국 원천징수를 줄일 수 있습니다.'
      ],
      desc: function (d) {
        return d.hook + '\n\nFEATURES\n' + d.feats.map(function (f) { return '- ' + f; }).join('\n') +
          '\n\nHOW TO PLAY\nOpen the page in any modern browser and start in seconds — nothing to install.\n\nFeedback and bug reports are welcome. The game gets regular updates.';
      }
    },
    {
      id: 'gumroad', plat: 'Gumroad', label: '디지털 팩', sub: 'AI 프롬프트·플래너', titleLimit: 80, maxTags: 8,
      defaults: {
        name: 'AI Prompt Vault — 50 Prompts for Study & Side Income',
        hook: 'A ready-to-paste prompt pack that turns any AI chat into a study coach and a content planner.',
        feat: '50 tested prompts across 5 categories: study, writing, sales, planning, coding\nFill-in-the-blank templates with a one-page usage guide\nCopy-ready PDF + Markdown file\nFree updates after purchase',
        price: 12, extraTags: ''
      },
      priceHint: '프롬프트·플래너 팩은 $9~$19 구간. 출시 기념 $7로 시작해 후기 10개 뒤 올리는 방법도 있습니다.',
      tags: ['ai prompts', 'prompt pack', 'chatgpt prompts', 'study coach', 'productivity', 'digital download', 'template', 'side hustle'],
      tips: [
        'Gumroad는 디지털 상품 결제 링크를 바로 만들어 줍니다. PayPal 또는 Stripe로 정산합니다.',
        '상품 페이지에 파일 구성(PDF 몇 쪽, 어떤 형식인지)과 What you get 목록을 꼭 적으세요.',
        '무료 샘플 1장을 먼저 배포하고 본 상품 링크를 연결하면 첫 판매가 빨라집니다.',
        'W-8BEN 세금 정보를 제출하면 미국 원천징수 30%가 조세조약 감면으로 줄어듭니다.'
      ],
      desc: function (d) {
        return d.hook + '\n\nWHAT\'S INSIDE\n' + d.feats.map(function (f) { return '- ' + f; }).join('\n') +
          '\n\nWHO IT\'S FOR\nStudents, creators, and side-hustlers who use AI every day and want faster results.\n\nInstant download · Free updates · Questions? Reply to your receipt and I\'ll answer.';
      }
    },
    {
      id: 'ebay', plat: 'eBay', label: 'K-상품 역직구', sub: 'K-티·생활용품', titleLimit: 80, maxTags: 8,
      defaults: {
        name: 'Korean Premium Tea Gift Set — 3 Loose Leaf Teas from Korea (150g)',
        hook: 'A gift-ready sampler of three Korean loose-leaf teas, shipped directly from Korea.',
        feat: 'Includes green tea, roasted barley tea, and citron tea (50g each)\nGift box ready — no extra wrapping needed\nShips from Korea with tracking — 7 to 14 days to the US\nSealed pouches with an English brewing guide',
        price: 24.99, extraTags: ''
      },
      priceHint: 'eBay 최종가 수수료(약 13.25% + $0.30)와 국제 배송비를 가격에 반영하세요. 배송비 별도 표시도 가능합니다.',
      tags: ['korean tea', 'tea gift set', 'loose leaf tea', 'korea gift', 'green tea', 'barley tea', 'citron tea', 'tea sampler'],
      tips: [
        '한국→미국 국제 배송은 Korea Post EMS처럼 추적되는 방법을 쓰고, 배송 기간·관세 안내를 상세에 적으세요.',
        '사진은 흰 배경 대표 1장 + 실물·구성 4장 이상. 상품명 앞쪽에 핵심 키워드를 넣으세요.',
        'eBay 판매자 세금 정보와 PayPal 정산 계좌를 먼저 확인해야 출금이 막히지 않습니다.',
        '가격에는 배송비·수수료를 반영하고, 무료 배송으로 표시하려면 단가에 포함하세요.'
      ],
      desc: function (d) {
        return d.hook + '\n\nWHAT YOU GET\n' + d.feats.map(function (f) { return '- ' + f; }).join('\n') +
          '\n\nSHIPPING & PAYMENT\n- Ships from Korea with tracking (7–14 business days to the US)\n- Secure checkout through eBay\n- Please review the delivery estimate and photos before buying';
      }
    },
    {
      id: 'etsy', plat: 'Etsy', label: '디지털 아트', sub: '동양화·포스터 PDF', titleLimit: 140, maxTags: 13,
      defaults: {
        name: 'East Asian Ink Landscape Printable Set — 3 Oriental Wall Art PDFs',
        hook: 'Three minimalist ink-wash landscape prints inspired by traditional Korean and East Asian painting.',
        feat: 'Instant download — 3 high-resolution PDF files (300 dpi)\nSizes: 8x10, 11x14, 16x20 in and A4\nPrint at home or at any print shop\nCalm, modern wall art for living room, study, or office',
        price: 5.99, extraTags: ''
      },
      priceHint: '디지털 프린터블 세트는 $3.99~$8.99 구간. 태그 13개를 모두 채우는 것이 검색 노출에 유리합니다.',
      tags: ['printable wall art', 'east asian art', 'ink landscape', 'oriental art', 'korean art print', 'minimalist poster', 'digital download', 'set of 3 prints', 'zen wall decor', 'study room art', 'living room art', 'instant download', 'printable set'],
      tips: [
        'Etsy는 디지털 파일 즉시 다운로드(instant download)를 지원합니다. ZIP보다 PDF 개별 파일로 올리는 편이 안전합니다.',
        '태그 13개를 전부 채우고, 첫 이미지는 2000×2000px 이상으로 올리세요.',
        '방에 걸린 목업 사진과 실제 출력 미리보기를 함께 올리면 다운로드율이 올라갑니다.',
        '디지털 상품은 배송이 없으니 배송 프로필에 "digital download"로 설정하세요.'
      ],
      desc: function (d) {
        return d.hook + '\n\nWHAT YOU GET\n' + d.feats.map(function (f) { return '- ' + f; }).join('\n') +
          '\n\nPLEASE NOTE\nThis is an instant digital download — no physical item will be shipped.\nFiles are available right after checkout.';
      }
    }
  ];

  /* ── 데이터: 4주 체크리스트 ────────────────────────── */
  var WEEKS = [
    {
      id: 'w0', title: '시작 전 — 계정과 서류', sub: '첫 판매 전에 한 번만 해 두면 되는 것들',
      items: [
        { id: 'paypal', label: 'PayPal 계정 만들기 (사업용 이메일)', hint: '출금할 한국 은행 계좌를 연결해 둡니다.' },
        { id: 'w8ben', label: 'W-8BEN 세금 서류 제출', hint: '미국 원천징수 30% → 조세조약 감면(0~10%). 플랫폼의 Tax / Taxpayer info 화면에서 작성합니다.' },
        { id: 'billing', label: '플랫폼 수수료·정산 조건 확인', hint: '수익 계산기로 6개 플랫폼의 실수령액을 먼저 비교해 보세요.' },
        { id: 'product', label: '팔 상품 1개 완성', hint: '완벽한 상품보다 오늘 올릴 수 있는 최소 버전.' },
        { id: 'english', label: '영문 상품명·설명 확정', hint: '등록 빌더에서 만들어 복사해 두면 그대로 붙여넣을 수 있습니다.' }
      ]
    },
    {
      id: 'w1', title: '1주차 — 첫 등록', sub: '1순위 플랫폼 한 곳에 먼저 올립니다',
      items: [
        { id: 'signup', label: '1순위 플랫폼 가입·판매자 설정', hint: '자산 진단 결과의 1순위 플랫폼부터.' },
        { id: 'listing', label: '첫 상품 등록 (파일·사진·설명)', hint: '등록 빌더의 영문 상품명·설명을 그대로 붙여넣기.' },
        { id: 'price', label: '가격을 USD로 정하고 게시', hint: '수익 계산기에서 건당 실수령액을 확인하고 정하세요.' },
        { id: 'payout', label: '정산 계좌·PayPal 연결 확인', hint: '첫 판매 전에 연결해 두어야 출금이 막히지 않습니다.' },
        { id: 'policy', label: '반품·환불 안내 한 줄 적기', hint: '디지털 상품은 "instant download, no refunds" 같은 한 줄이면 충분합니다.' }
      ]
    },
    {
      id: 'w2', title: '2주차 — 첫 노출', sub: '검색과 SNS로 상품 링크를 보여 줍니다',
      items: [
        { id: 'share', label: 'SNS·커뮤니티에 상품 링크 3회 공유', hint: '스레드·인스타·틱톡·관련 커뮤니티.' },
        { id: 'thumbnail', label: '첫 이미지·제목 다듬기', hint: '첫 이미지가 클릭률을 좌우합니다.' },
        { id: 'pack', label: '실물이면 포장·무게·운송장 테스트', hint: 'K-상품은 봉투 무게와 국제 배송비를 미리 재 보세요.' },
        { id: 'reply', label: '문의·리뷰에 24시간 안에 답장', hint: '첫 답장이 첫 판매를 만듭니다.' }
      ]
    },
    {
      id: 'w3', title: '3주차 — 첫 주문 처리', sub: '주문·배송·출금까지 한 번 끝까지 해 봅니다',
      items: [
        { id: 'order', label: '첫 주문 확인·운송장 입력', hint: '실물은 추적 가능한 배송으로.' },
        { id: 'tracking', label: '배송 추적·도착 확인', hint: '도착하면 리뷰를 부탁하는 메시지 한 통.' },
        { id: 'withdraw', label: 'PayPal → 한국 계좌 첫 출금 테스트', hint: '금액이 작아도 출금 경로를 한 번 확인해 두세요.' },
        { id: 'verify', label: '실수령액 계산기로 검산', hint: '실제 입금액과 계산기 결과를 비교해 보세요.' }
      ]
    },
    {
      id: 'w4', title: '4주차 — 반복과 확장', sub: '한 번 번 구조를 두 번째 상품으로 옮깁니다',
      items: [
        { id: 'second', label: '상품 2번째 등록 또는 변형 상품', hint: '팔린 상품의 색·크기·버전을 하나 더.' },
        { id: 'improve', label: '상세 페이지 개선 (첫 이미지·제목)', hint: '조회 대비 판매가 낮은 부분을 고칩니다.' },
        { id: 'record', label: '정산 내역 기록·수입 정리', hint: '플랫폼별 월 수입을 한곳에 적어 둡니다.' },
        { id: 'tax', label: '세금 신고 자료 준비 (소득·비용)', hint: '종합소득세 신고 전에 수입·수수료·배송비를 모아 둡니다.' },
        { id: 'goal', label: '다음 달 목표 정하기', hint: '예: 상품 2개 추가, 첫 5건 판매.' }
      ]
    }
  ];

  /* ── 상태 ─────────────────────────────────────────── */
  var state = loadState();

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function num(v, fallback, min, max) {
    var n = Number(v);
    if (!isFinite(n)) n = fallback;
    if (typeof min === 'number' && n < min) n = min;
    if (typeof max === 'number' && n > max) n = max;
    return n;
  }

  function loadState() {
    var s = clone(DEFAULT_STATE);
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') {
          if (p.tab && ['diag', 'calc', 'build', 'check'].indexOf(p.tab) >= 0) s.tab = p.tab;
          if (p.diag && Array.isArray(p.diag.assets)) {
            s.diag.assets = p.diag.assets.filter(function (id) {
              return ASSETS.some(function (a) { return a.id === id; });
            });
          }
          if (p.calc) {
            s.calc.price = num(p.calc.price, 12, 0, 100000);
            s.calc.units = Math.round(num(p.calc.units, 20, 0, 1000000));
            s.calc.rate = num(p.calc.rate, 1450, 1, 10000);
            s.calc.paypal = num(p.calc.paypal, 2.5, 0, 10);
            s.calc.itch = num(p.calc.itch, 10, 0, 30);
            s.calc.patreon = Number(p.calc.patreon) === 12 ? 12 : 8;
          }
          if (p.build && typeof p.build === 'object' && getType(p.build.type)) {
            var t = getType(p.build.type);
            s.build = {
              type: t.id,
              name: typeof p.build.name === 'string' ? p.build.name : t.defaults.name,
              hook: typeof p.build.hook === 'string' ? p.build.hook : t.defaults.hook,
              feat: typeof p.build.feat === 'string' ? p.build.feat : t.defaults.feat,
              price: num(p.build.price, t.defaults.price, 0, 100000),
              extraTags: typeof p.build.extraTags === 'string' ? p.build.extraTags : ''
            };
          }
          if (p.check && typeof p.check === 'object') {
            Object.keys(p.check).forEach(function (k) { if (p.check[k]) s.check[k] = true; });
          }
        }
      }
    } catch (e) { /* 저장값이 깨졌으면 기본값 */ }
    return s;
  }

  var saveTimer = null;
  function save() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 환경 */ }
    }, 120);
  }

  function getType(id) {
    for (var i = 0; i < BUILDER_TYPES.length; i++) if (BUILDER_TYPES[i].id === id) return BUILDER_TYPES[i];
    return null;
  }
  function getPlatform(id) {
    for (var i = 0; i < PLATFORMS.length; i++) if (PLATFORMS[i].id === id) return PLATFORMS[i];
    return null;
  }
  function ensureBuild() {
    if (!state.build) {
      var t = BUILDER_TYPES[0];
      state.build = { type: t.id, name: t.defaults.name, hook: t.defaults.hook, feat: t.defaults.feat, price: t.defaults.price, extraTags: '' };
    }
    return state.build;
  }

  /* ── 유틸 ─────────────────────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var usdFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  var usdFmt0 = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var krwFmt = new Intl.NumberFormat('ko-KR', { maximumFractionDigits: 0 });
  function usd(v) { return '$' + usdFmt.format(v); }
  function usdShort(v) { return '$' + usdFmt0.format(Math.round(v)); }
  function krw(v) { return '₩' + krwFmt.format(Math.round(v)); }

  var toastEl = null, toastTimer = null;
  function toast(msg) {
    if (!toastEl) toastEl = $('#toast');
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 1900);
  }

  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      toast(ok ? (okMsg || '복사했습니다') : '복사가 막혔습니다. 길게 눌러 직접 복사해 주세요');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg || '복사했습니다'); }, fallback);
    } else {
      fallback();
    }
  }

  /* ── 탭 ───────────────────────────────────────────── */
  function activateTab(tab) {
    if (['diag', 'calc', 'build', 'check'].indexOf(tab) < 0) tab = 'diag';
    state.tab = tab;
    save();
    $all('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    $all('.panel').forEach(function (p) {
      p.hidden = p.id !== 'panel-' + tab;
    });
    if (tab === 'diag') renderDiag();
    if (tab === 'calc') renderCalc();
    if (tab === 'build') renderBuild();
    if (tab === 'check') renderCheck();
  }

  function initTabs() {
    var tabs = $all('.tab');
    tabs.forEach(function (b) {
      b.addEventListener('click', function () { activateTab(b.getAttribute('data-tab')); });
      b.addEventListener('keydown', function (e) {
        var i = tabs.indexOf(b), n = -1;
        if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') n = 0;
        if (e.key === 'End') n = tabs.length - 1;
        if (n >= 0) {
          e.preventDefault();
          tabs[n].focus();
          activateTab(tabs[n].getAttribute('data-tab'));
        }
      });
    });
  }

  /* ── ① 자산 진단 ──────────────────────────────────── */
  var CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

  function computeDiag(assets) {
    var picked = ASSETS.filter(function (a) { return assets.indexOf(a.id) >= 0; });
    var n = picked.length;
    var list = PLATFORMS.map(function (p, idx) {
      var sum = 0;
      picked.forEach(function (a) { sum += (p.weights[a.id] || 0); });
      var pct = n ? Math.round(sum / (3 * n) * 100) : 0;
      return { id: p.id, name: p.name, tag: p.tag, feeLabel: p.feeLabel, pct: pct, idx: idx, matched: picked.filter(function (a) { return (p.weights[a.id] || 0) > 0; }).sort(function (a, b) { return p.weights[b.id] - p.weights[a.id]; }) };
    });
    list.sort(function (a, b) { return b.pct - a.pct || a.idx - b.idx; });
    return { picked: picked, list: list, top: list.slice(0, 2) };
  }

  function renderAssets() {
    var wrap = $('#asset-list');
    wrap.innerHTML = ASSETS.map(function (a) {
      var on = state.diag.assets.indexOf(a.id) >= 0;
      return '<button type="button" class="asset" data-asset="' + a.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="box" aria-hidden="true">' + CHECK_SVG + '</span>' +
        '<span><b>' + esc(a.name) + '</b><small>' + esc(a.desc) + '</small></span></button>';
    }).join('');
  }

  function renderDiag() {
    renderAssets();
    var res = computeDiag(state.diag.assets);
    var topBox = $('#diag-top');
    var scoreList = $('#score-list');
    var countEl = $('#diag-count');

    if (!res.picked.length) {
      topBox.innerHTML = '<div class="pick-label">시작점 찾기</div>' +
        '<h2>가진 것을 하나 이상 골라 주세요</h2>' +
        '<p class="pick-empty">왼쪽 목록에서 내가 가진 자산·스킬을 누르면 6개 플랫폼 중 어디가 먼저인지 알려 드립니다. 하나만 골라도 되고, 여러 개면 더 정확합니다.</p>';
      countEl.textContent = '자산을 고르면 점수가 계산됩니다';
      scoreList.innerHTML = PLATFORMS.map(function (p) {
        return '<li class="score-row"><div class="score-name"><b>' + esc(p.name) + '</b><small>' + esc(p.tag) + ' · ' + esc(p.feeLabel) + '</small></div>' +
          '<div class="score-bar-wrap"><div class="score-bar"><i style="width:0%"></i></div><span class="score-pct">0%</span></div></li>';
      }).join('');
      return;
    }

    var t1 = res.top[0], t2 = res.top[1];
    countEl.textContent = res.picked.length + '개 자산 기준';
    var pairHtml = [t1, t2].map(function (t, i) {
      var p = getPlatform(t.id);
      var best = t.matched[0];
      var why = best ? p.match[best.id] : p.first;
      return '<div class="pick-item"><span class="rank">' + (i + 1) + '순위</span><b>' + esc(t.name) + '</b>' +
        '<span class="score">적합도 ' + t.pct + '% · ' + esc(t.tag) + '</span>' +
        '<p class="why">' + esc(why) + '</p></div>';
    }).join('');
    var p1 = getPlatform(t1.id);
    topBox.innerHTML = '<div class="pick-label">지금 바로 시작할 1순위 · 2순위</div>' +
      '<h2>' + esc(t1.name) + '부터 시작하세요</h2>' +
      '<p class="pick-sub">골라 주신 ' + res.picked.length + '가지 자산을 기준으로 매긴 적합도입니다.</p>' +
      '<div class="pick-pair">' + pairHtml + '</div>' +
      '<p class="pick-first"><b>1순위 첫 행동</b> — ' + esc(p1.first) + '</p>';

    scoreList.innerHTML = res.list.map(function (t) {
      var p = getPlatform(t.id);
      var names = t.matched.map(function (a) { return a.name; }).join(' · ');
      var note = t.matched.length
        ? '<b>맞는 자산</b> ' + esc(names) + ' · <b>수수료</b> ' + esc(p.feeLabel)
        : '<b>수수료</b> ' + esc(p.feeLabel) + ' · 고른 자산과는 덜 맞습니다';
      return '<li class="score-row' + (t.id === t1.id ? ' is-top' : '') + '">' +
        '<div class="score-name"><b>' + esc(t.name) + '</b><small>' + esc(t.tag) + '</small></div>' +
        '<div class="score-bar-wrap"><div class="score-bar"><i style="width:' + t.pct + '%"></i></div><span class="score-pct">' + t.pct + '%</span></div>' +
        '<p class="score-note">' + note + '</p></li>';
    }).join('');
  }

  function initDiag() {
    $('#asset-list').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.asset') : null;
      if (!btn) return;
      var id = btn.getAttribute('data-asset');
      var i = state.diag.assets.indexOf(id);
      if (i >= 0) state.diag.assets.splice(i, 1);
      else state.diag.assets.push(id);
      save();
      renderDiag();
    });
    $('#diag-sample').addEventListener('click', function () {
      state.diag.assets = ['webgame', 'digital', 'channel'];
      save();
      renderDiag();
      toast('예시 자산 3개를 채웠습니다');
    });
    $('#diag-reset').addEventListener('click', function () {
      state.diag.assets = [];
      save();
      renderDiag();
    });
  }

  /* ── ② 수익 계산기 ────────────────────────────────── */
  function calcPlatforms(c) {
    var price = c.price, units = c.units, paypalPct = c.paypal;
    var defs = [
      { id: 'gumroad', name: 'Gumroad', pct: 10, fixed: 0.50, feeText: '10% + $0.50' },
      { id: 'itch', name: 'itch.io', pct: c.itch, fixed: 0, feeText: c.itch + '% (자율 배분)' },
      { id: 'etsy', name: 'Etsy', pct: 9.5, fixed: 0.45, feeText: '6.5% + $0.20 + 결제(3% + $0.25)' },
      { id: 'ebay', name: 'eBay', pct: 13.25, fixed: 0.30, feeText: '약 13.25% + $0.30' },
      { id: 'upwork', name: 'Upwork', pct: 10, fixed: 0, feeText: '10% (프리랜서 수수료)' },
      { id: 'patreon', name: 'Patreon', pct: c.patreon, fixed: 0, feeText: c.patreon + '% 플랜' }
    ];
    var grossMonth = price * units;
    var rows = defs.map(function (d) {
      var feePer = price * d.pct / 100 + d.fixed;
      var netPer = Math.max(0, price - feePer);
      var netMonth = netPer * units;
      var feeMonth = Math.max(0, grossMonth - netMonth);
      var paypalFee = netMonth * paypalPct / 100;
      var final = netMonth - paypalFee;
      var eff = grossMonth > 0 ? (1 - final / grossMonth) * 100 : 0;
      return {
        id: d.id, name: d.name, feeText: d.feeText, netPer: netPer, feePer: feePer,
        netMonth: netMonth, feeMonth: feeMonth, paypalFee: paypalFee, final: final,
        krw: final * c.rate, eff: eff
      };
    });
    rows.sort(function (a, b) { return b.final - a.final; });
    return rows;
  }

  function readCalcInputs() {
    var c = state.calc;
    c.price = num($('#calc-price').value, 0, 0, 100000);
    c.units = Math.round(num($('#calc-units').value, 0, 0, 1000000));
    c.rate = num($('#calc-rate').value, 1450, 1, 10000);
    c.paypal = num($('#calc-paypal').value, 2.5, 0, 10);
    c.itch = num($('#calc-itch').value, 10, 0, 30);
    save();
  }

  function renderCalc() {
    var c = state.calc;
    $('#calc-price').value = String(c.price);
    $('#calc-units').value = String(c.units);
    $('#calc-rate').value = String(c.rate);
    $('#calc-paypal').value = String(c.paypal);
    $('#calc-itch').value = String(c.itch);
    $all('#calc-patreon button').forEach(function (b) {
      b.setAttribute('aria-pressed', Number(b.getAttribute('data-tier')) === c.patreon ? 'true' : 'false');
    });

    var rows = calcPlatforms(c);
    var grossMonth = c.price * c.units;
    var best = rows[0];
    var win = $('#calc-winner');
    if (grossMonth <= 0) {
      win.innerHTML = '<div class="w-label">결과</div><h2 style="font-size:20px;margin-top:4px">판매가와 월 판매 건수를 넣어 주세요</h2>' +
        '<p class="w-sub">값을 넣으면 6개 플랫폼의 수수료와 PayPal 출금 수수료를 뺀 월 실수령 달러·원화를 나란히 비교합니다.</p>';
    } else {
      win.innerHTML = '<div class="w-label">가장 많이 남는 곳 · 월 ' + c.units.toLocaleString('ko-KR') + '건 판매 기준</div>' +
        '<div class="w-main"><b>' + esc(best.name) + '</b><span class="w-krw">' + krw(best.krw) + '</span></div>' +
        '<p class="w-sub">월 ' + usd(best.final) + ' · 건당 ' + usd(best.netPer) + ' · 수수료와 PayPal 출금을 합쳐 ' + best.eff.toFixed(1) + '% 차감 (' + esc(best.feeText) + ')</p>';
    }
    $('#calc-gross').textContent = '월 매출 ' + usd(grossMonth) + ' 기준';

    var maxFinal = Math.max.apply(null, rows.map(function (r) { return r.final; }));
    $('#calc-rows').innerHTML = rows.map(function (r, i) {
      var w = maxFinal > 0 ? Math.max(0, Math.round(r.final / maxFinal * 100)) : 0;
      var isBest = i === 0 && grossMonth > 0;
      return '<div class="calc-row' + (isBest ? ' is-best' : '') + '" role="listitem">' +
        '<div class="calc-plat"><b>' + esc(r.name) + '</b><small>' + esc(r.feeText) + '</small></div>' +
        '<div class="calc-cell"><span class="k">건당 실수령</span><span class="v">' + usd(r.netPer) + '</span></div>' +
        '<div class="calc-cell"><span class="k">월 실수령 (USD)</span><span class="v">' + usd(r.final) + '<small>수수료 -' + usd(r.feeMonth + r.paypalFee) + '</small></span></div>' +
        '<div class="calc-cell"><span class="k">월 실수령 (원화)</span><span class="v krw">' + krw(r.krw) + '</span></div>' +
        '<div class="calc-bar"><div class="track"><i style="width:' + w + '%"></i></div><span class="rate">총 차감 ' + r.eff.toFixed(1) + '%</span></div>' +
        '</div>';
    }).join('');
  }

  function initCalc() {
    ['#calc-price', '#calc-units', '#calc-rate', '#calc-paypal', '#calc-itch'].forEach(function (sel) {
      $(sel).addEventListener('input', function () { readCalcInputs(); renderCalc(); });
      $(sel).addEventListener('change', function () { readCalcInputs(); renderCalc(); });
    });
    $('#calc-patreon').addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('button') : null;
      if (!b) return;
      state.calc.patreon = Number(b.getAttribute('data-tier')) === 12 ? 12 : 8;
      save();
      renderCalc();
    });
  }

  /* ── ③ 등록 빌더 ──────────────────────────────────── */
  var GLOSSARY = {
    '한국': 'Korean', '녹차': 'green tea', '보리차': 'barley tea', '유자차': 'citron tea', '홍차': 'black tea',
    '차': 'tea', '선물세트': 'gift set', '선물': 'gift', '세트': 'set', '보드게임': 'board game', '전략': 'strategy',
    '퍼즐게임': 'puzzle game', '퍼즐': 'puzzle', '게임': 'game', '프롬프트': 'prompt pack', '전자책': 'ebook',
    '플래너': 'planner', '템플릿': 'template', '동양화': 'east asian ink art', '수묵화': 'ink wash painting',
    '산수화': 'landscape painting', '포스터': 'poster', '일러스트': 'illustration', '프린터블': 'printable',
    '굿즈': 'goods', '머그컵': 'mug', '머그': 'mug', '키링': 'keyring', '한지': 'hanji paper', '부채': 'hand fan',
    '도자기': 'ceramic', '컵': 'cup', '스티커': 'sticker', '엽서': 'postcard', '파우치': 'pouch', '가방': 'bag',
    '미니': 'mini', '디지털': 'digital', '아트': 'art', '벽': 'wall', '장식': 'decor', '벽장식': 'wall decor',
    '인테리어': 'interior', '소품': 'accessory', '생활용품': 'household goods', '수건': 'towel', '양말': 'socks',
    '과자': 'snack', '스낵': 'snack', '김': 'seaweed', '라면': 'ramen', '커피': 'coffee', '드립백': 'drip bag'
  };
  var GLOSSARY_KEYS = Object.keys(GLOSSARY).sort(function (a, b) { return b.length - a.length; });

  function koToEn(input) {
    var tokens = String(input || '').trim().split(/\s+/).filter(Boolean);
    if (!tokens.length) return { text: '', unmapped: [] };
    var out = [], unmapped = [];
    tokens.forEach(function (tk) {
      var rest = tk, mapped = [];
      GLOSSARY_KEYS.forEach(function (k) {
        if (rest.indexOf(k) >= 0) {
          mapped.push(GLOSSARY[k]);
          rest = rest.split(k).join('');
        }
      });
      if (mapped.length) out = out.concat(mapped);
      if (rest && /[가-힣]/.test(rest)) unmapped.push(rest);
    });
    var seen = {};
    out = out.filter(function (w) { if (seen[w]) return false; seen[w] = true; return true; });
    var text = out.map(function (w) {
      return w.split(' ').map(function (p) { return p ? p.charAt(0).toUpperCase() + p.slice(1) : p; }).join(' ');
    }).join(' ');
    return { text: text, unmapped: unmapped };
  }

  function buildListing(b) {
    var t = getType(b.type) || BUILDER_TYPES[0];
    var name = (b.name || '').trim() || t.defaults.name;
    var hook = (b.hook || '').trim() || t.defaults.hook;
    var feats = String(b.feat || '').split(/\n+/).map(function (s) { return s.trim().replace(/^[-•]\s*/, ''); }).filter(Boolean).slice(0, 4);
    if (!feats.length) feats = t.defaults.feat.split('\n');
    var extra = String(b.extraTags || '').split(',').map(function (s) { return s.trim().toLowerCase(); }).filter(Boolean);
    var tags = [], seen = {};
    extra.concat(t.tags).forEach(function (tg) {
      if (seen[tg]) return;
      seen[tg] = true;
      tags.push(tg);
    });
    tags = tags.slice(0, t.maxTags);
    var price = num(b.price, t.defaults.price, 0, 100000);
    var desc = t.desc({ hook: hook, feats: feats });
    var priceText = '$' + usdFmt.format(price) + ' — ' + t.priceHint;
    var full = ['[Title]', name, '', '[Description]', desc, '', '[Price]', priceText, '', '[Tags]', tags.join(', '), '', '[Payment & Shipping Tips]',
      t.tips.map(function (x) { return '- ' + x; }).join('\n')].join('\n');
    return { type: t, name: name, hook: hook, feats: feats, desc: desc, price: price, priceText: priceText, tags: tags, tips: t.tips, full: full };
  }

  function renderBuildPresets() {
    var b = ensureBuild();
    $('#build-presets').innerHTML = BUILDER_TYPES.map(function (t) {
      return '<button type="button" class="preset" data-type="' + t.id + '" aria-pressed="' + (b.type === t.id ? 'true' : 'false') + '">' +
        '<span class="p-plat">' + esc(t.plat) + '</span><b>' + esc(t.label) + '</b><small>' + esc(t.sub) + '</small></button>';
    }).join('');
  }

  function syncBuildInputs() {
    var b = ensureBuild();
    var nameEl = $('#b-name'), hookEl = $('#b-hook'), featEl = $('#b-feat'), priceEl = $('#b-price'), tagEl = $('#b-extra-tags');
    if (document.activeElement !== nameEl) nameEl.value = b.name;
    if (document.activeElement !== hookEl) hookEl.value = b.hook;
    if (document.activeElement !== featEl) featEl.value = b.feat;
    if (document.activeElement !== priceEl) priceEl.value = String(b.price);
    if (document.activeElement !== tagEl) tagEl.value = b.extraTags || '';
  }

  function renderBuild() {
    var b = ensureBuild();
    renderBuildPresets();
    syncBuildInputs();
    var L = buildListing(b);
    var t = L.type;
    $('#build-type-label').textContent = t.plat + ' · ' + t.label;
    $('#b-out-title').textContent = L.name;
    $('#b-out-desc').textContent = L.desc;
    $('#b-out-price').textContent = L.priceText;
    $('#b-out-tags').textContent = L.tags.join(', ');
    $('#b-out-tips').innerHTML = L.tips.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('');
    var len = L.name.length;
    var cc = $('#b-charcount');
    cc.textContent = '제목 ' + len + '자 / 권장 ' + t.titleLimit + '자';
    cc.style.color = len > t.titleLimit ? 'var(--red)' : '';
    // 인쇄용 시트
    $('#print-date').textContent = new Date().toLocaleDateString('ko-KR');
    $('#print-body').innerHTML =
      '<div class="print-sec"><h3>' + esc(t.plat) + ' · 상품명 (Title)</h3><p>' + esc(L.name) + '</p></div>' +
      '<div class="print-sec"><h3>상품 설명 (Description)</h3><p>' + esc(L.desc) + '</p></div>' +
      '<div class="print-sec"><h3>추천 가격</h3><p>' + esc(L.priceText) + '</p></div>' +
      '<div class="print-sec"><h3>태그 (' + L.tags.length + '개)</h3><p>' + esc(L.tags.join(', ')) + '</p></div>' +
      '<div class="print-sec"><h3>해외 결제·배송 팁</h3><ul>' + L.tips.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
  }

  function applyPreset(typeId) {
    var t = getType(typeId);
    if (!t) return;
    state.build = {
      type: t.id, name: t.defaults.name, hook: t.defaults.hook, feat: t.defaults.feat,
      price: t.defaults.price, extraTags: ''
    };
    save();
    renderBuild();
  }

  function initBuild() {
    $('#build-presets').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.preset') : null;
      if (!btn) return;
      applyPreset(btn.getAttribute('data-type'));
    });
    $('#b-name').addEventListener('input', function () { ensureBuild().name = this.value; save(); renderBuild(); });
    $('#b-hook').addEventListener('input', function () { ensureBuild().hook = this.value; save(); renderBuild(); });
    $('#b-feat').addEventListener('input', function () { ensureBuild().feat = this.value; save(); renderBuild(); });
    $('#b-price').addEventListener('input', function () { ensureBuild().price = num(this.value, 0, 0, 100000); save(); renderBuild(); });
    $('#b-extra-tags').addEventListener('input', function () { ensureBuild().extraTags = this.value; save(); renderBuild(); });
    $('#b-reset').addEventListener('click', function () {
      var b = ensureBuild();
      applyPreset(b.type);
      toast('프리셋 값으로 되돌렸습니다');
    });
    $('#b-ko-go').addEventListener('click', function () {
      var res = koToEn($('#b-ko').value);
      var note = $('#b-ko-note');
      if (!res.text) {
        note.textContent = '사전에 있는 단어를 찾지 못했습니다. 영문 상품명을 직접 입력해 주세요.';
        return;
      }
      var b = ensureBuild();
      b.name = res.text;
      $('#b-name').value = res.text;
      save();
      renderBuild();
      note.textContent = res.unmapped.length
        ? '사전에 없는 단어(' + res.unmapped.join(', ') + ')는 뺐습니다. 영문 상품명을 직접 다듬어 주세요.'
        : '영문 상품명 칸에 넣었습니다. 직접 다듬어 주세요.';
      toast('영문 상품명을 제안했습니다');
    });
    $all('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var L = buildListing(ensureBuild());
        var k = btn.getAttribute('data-copy');
        var map = {
          title: [L.name, '상품명을 복사했습니다'],
          desc: [L.desc, '상품 설명을 복사했습니다'],
          price: [L.priceText, '추천 가격을 복사했습니다'],
          tags: [L.tags.join(', '), '태그를 복사했습니다'],
          tips: [L.tips.map(function (x) { return '- ' + x; }).join('\n'), '팁을 복사했습니다']
        };
        copyText(map[k][0], map[k][1]);
      });
    });
    $('#b-copy-all').addEventListener('click', function () {
      copyText(buildListing(ensureBuild()).full, '전체 등록문을 복사했습니다');
    });
    $('#b-print').addEventListener('click', function () {
      renderBuild();
      window.print();
    });
  }

  /* ── ④ 4주 체크리스트 ─────────────────────────────── */
  function renderCheck() {
    var total = 0, done = 0;
    WEEKS.forEach(function (w) {
      w.items.forEach(function (it) { total += 1; if (state.check[it.id]) done += 1; });
    });
    var pct = total ? Math.round(done / total * 100) : 0;
    var meter = $('#check-meter');
    meter.setAttribute('aria-valuenow', String(pct));
    $('#check-meter-fill').style.width = pct + '%';
    $('#check-meter-label').textContent = done + ' / ' + total + ' 완료 · ' + pct + '%' + (pct === 100 ? ' — 4주 과정을 모두 마쳤습니다' : '');

    $('#week-grid').innerHTML = WEEKS.map(function (w) {
      var wd = 0;
      w.items.forEach(function (it) { if (state.check[it.id]) wd += 1; });
      var items = w.items.map(function (it) {
        var on = !!state.check[it.id];
        return '<button type="button" class="chk" data-chk="' + it.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
          '<span class="box" aria-hidden="true">' + CHECK_SVG + '</span>' +
          '<span><b>' + esc(it.label) + '</b><small>' + esc(it.hint) + '</small></span></button>';
      }).join('');
      return '<section class="week-card" aria-labelledby="wk-' + w.id + '">' +
        '<div class="week-head"><h3 id="wk-' + w.id + '">' + esc(w.title) + '</h3><span>' + wd + ' / ' + w.items.length + '</span></div>' +
        '<p>' + esc(w.sub) + '</p><div class="week-items">' + items + '</div></section>';
    }).join('');
  }

  function initCheck() {
    $('#week-grid').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.chk') : null;
      if (!btn) return;
      var id = btn.getAttribute('data-chk');
      if (state.check[id]) delete state.check[id];
      else state.check[id] = true;
      save();
      renderCheck();
    });
    $('#check-reset').addEventListener('click', function () {
      if (!Object.keys(state.check).length) { toast('이미 비어 있습니다'); return; }
      state.check = {};
      save();
      renderCheck();
      toast('체크를 초기화했습니다');
    });
  }

  /* ── 시작 ─────────────────────────────────────────── */
  function init() {
    initTabs();
    initDiag();
    initCalc();
    initBuild();
    initCheck();
    // PWA 서비스워커 (https·로컬에서만; file:// 단독 HTML에서는 조용히 건너뜀)
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
    }
    // 저장된 탭 복원 (해시가 있으면 탭 지정에 사용)
    var tab = state.tab;
    if (location.hash && ['#diag', '#calc', '#build', '#check'].indexOf(location.hash) >= 0) tab = location.hash.slice(1);
    activateTab(tab);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.DollarBridge = {
    getState: function () { return state; },
    activateTab: activateTab,
    computeDiag: computeDiag,
    calcPlatforms: calcPlatforms,
    buildListing: buildListing,
    readCalcInputs: readCalcInputs,
    renderCalc: renderCalc,
    koToEn: koToEn
  };
})();
