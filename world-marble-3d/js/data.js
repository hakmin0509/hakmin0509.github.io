/* 월드마블 — 보드·카드·규칙 데이터 (자체 창작) */
(function () {
  'use strict';
  const WM = (window.WM = window.WM || {});

  WM.SALARY = 20;        // 출발 통과·도착 월급 (만 원)
  WM.BAIL = 20;          // 무인도 보석금 (만 원)
  WM.WELFARE_PAY = 10;   // 사회복지기금 접수처 납부액 (만 원)
  WM.JAIL_TURNS = 3;     // 무인도 대기 턴
  WM.MAX_LEVEL = 5;      // 0 토지 ~ 1·2·3 별장 ~ 4 빌딩 ~ 5 호텔

  WM.MODES = {
    classic: {
      key: 'classic', name: '클래식', icon: '🏆',
      startCash: 300, turnLimit: null,
      desc: '시작 자금 300만 원 · 최후의 1인 승리'
    },
    quick: {
      key: 'quick', name: '빠른 대전', icon: '⚡',
      startCash: 200, turnLimit: 20,
      desc: '시작 자금 200만 원 · 20턴 후 자산 1위 승리'
    },
    ultimate: {
      key: 'ultimate', name: '끝장전', icon: '🔥',
      startCash: 300, turnLimit: null,
      desc: '시작 자금 300만 원 · 턴 제한 없음 · 최후의 1인'
    }
  };

  WM.LEVEL_NAMES = ['토지', '별장 1', '별장 2', '별장 3', '빌딩', '호텔'];
  WM.LEVEL_SHORT = ['토지', '별장1', '별장2', '별장3', '빌딩', '호텔'];

  WM.GROUPS = {
    g1: { key: 'g1', name: '동남아', color: '#ee8434' },
    g2: { key: 'g2', name: '남아시아·중동', color: '#d6a52b' },
    g3: { key: 'g3', name: '동아시아', color: '#e0524b' },
    g4: { key: 'g4', name: '오세아니아·남미', color: '#c2578f' },
    g5: { key: 'g5', name: '중부유럽', color: '#2f9c95' },
    g6: { key: 'g6', name: '북유럽', color: '#3f8fd6' },
    g7: { key: 'g7', name: '서유럽', color: '#43a25e' },
    g8: { key: 'g8', name: '아메리카', color: '#7d5fc9' }
  };

  WM.TOKENS = [
    { key: 'red',    name: '빨강', color: '#d9534f', dark: '#a5322f', icon: '🚗' },
    { key: 'blue',   name: '파랑', color: '#3d7fd6', dark: '#285aa0', icon: '⛵' },
    { key: 'green',  name: '초록', color: '#34a269', dark: '#22774b', icon: '🎈' },
    { key: 'amber',  name: '노랑', color: '#d69a20', dark: '#a37212', icon: '🦁' }
  ];

  /* ---------- 40칸 보드 ----------
     0 출발 · 10 무인도 · 20 사회복지기금 수령처 · 30 우주여행
     나머지 36칸: 도시 22(8색 그룹) · 관광지 5 · 황금열쇠 6 · 복지 접수처 3 */
  const C = (name, lines, flag, country, group, price) => ({ type: 'city', name, lines, flag, country, group, price });
  const A = (name, lines, flag, country, price, toll, desc) => ({ type: 'attraction', name, lines, flag, country, price, toll, desc });

  const raw = [
    /* 0 */ { type: 'start', name: '출발', lines: ['출발'], icon: '🚩', sub: '월급 20만', desc: '출발 칸을 지나거나 도착할 때마다 월급 20만 원을 받습니다.' },
    /* 1 */ C('방콕', ['방콕'], '🇹🇭', '태국', 'g1', 18),
    /* 2 */ { type: 'key', name: '황금열쇠', lines: ['황금', '열쇠'], icon: '🔑', desc: '황금열쇠 카드 한 장을 뽑아 지시를 따릅니다.' },
    /* 3 */ C('발리', ['발리'], '🇮🇩', '인도네시아', 'g1', 22),
    /* 4 */ A('제주도', ['제주도'], '🇰🇷', '대한민국', 30, 25, '푸른 바다와 오름이 있는 대한민국 대표 휴양섬.'),
    /* 5 */ C('싱가포르', ['싱가', '포르'], '🇸🇬', '싱가포르', 'g1', 26),
    /* 6 */ C('델리', ['델리'], '🇮🇳', '인도', 'g2', 30),
    /* 7 */ { type: 'key', name: '황금열쇠', lines: ['황금', '열쇠'], icon: '🔑', desc: '황금열쇠 카드 한 장을 뽑아 지시를 따릅니다.' },
    /* 8 */ C('두바이', ['두바이'], '🇦🇪', '아랍에미리트', 'g2', 34),
    /* 9 */ C('이스탄불', ['이스', '탄불'], '🇹🇷', '튀르키예', 'g2', 38),
    /* 10 */ { type: 'island', name: '무인도', lines: ['무인도'], icon: '🏝️', sub: '3턴 대기', desc: '무인도에 도착하면 3턴 동안 쉬어야 합니다. 주사위 더블이 나오면 즉시 탈출, 탈출권 사용 또는 보석금 20만 원으로도 탈출할 수 있습니다.' },
    /* 11 */ C('베이징', ['베이징'], '🇨🇳', '중국', 'g3', 42),
    /* 12 */ { type: 'key', name: '황금열쇠', lines: ['황금', '열쇠'], icon: '🔑', desc: '황금열쇠 카드 한 장을 뽑아 지시를 따릅니다.' },
    /* 13 */ C('서울', ['서울'], '🇰🇷', '대한민국', 'g3', 48),
    /* 14 */ A('하와이', ['하와이'], '🇺🇸', '미국', 45, 35, '태평양 한가운데의 화산섬 휴양지.'),
    /* 15 */ C('도쿄', ['도쿄'], '🇯🇵', '일본', 'g3', 54),
    /* 16 */ C('리우', ['리우'], '🇧🇷', '브라질', 'g4', 58),
    /* 17 */ { type: 'welfarePay', name: '사회복지기금 접수처', lines: ['복지', '접수'], icon: '🤲', sub: '+10만', desc: '도착할 때마다 사회복지기금으로 10만 원을 납부합니다. 기금은 수령처에 도착한 플레이어가 전액 가져갑니다.' },
    /* 18 */ C('오클랜드', ['오클', '랜드'], '🇳🇿', '뉴질랜드', 'g4', 62),
    /* 19 */ C('시드니', ['시드니'], '🇦🇺', '호주', 'g4', 68),
    /* 20 */ { type: 'welfareCollect', name: '사회복지기금 수령처', lines: ['복지금', '수령'], icon: '🎁', sub: '전액 수령', desc: '사회복지기금 접수처에 쌓인 기금 전액을 받습니다.' },
    /* 21 */ C('프라하', ['프라하'], '🇨🇿', '체코', 'g5', 72),
    /* 22 */ { type: 'key', name: '황금열쇠', lines: ['황금', '열쇠'], icon: '🔑', desc: '황금열쇠 카드 한 장을 뽑아 지시를 따릅니다.' },
    /* 23 */ C('베를린', ['베를린'], '🇩🇪', '독일', 'g5', 76),
    /* 24 */ A('스위스 알프스', ['알프스'], '🇨🇭', '스위스', 65, 45, '눈 덮인 봉우리와 초원이 펼쳐진 유럽의 지붕.'),
    /* 25 */ C('코펜하겐', ['코펜', '하겐'], '🇩🇰', '덴마크', 'g6', 80),
    /* 26 */ { type: 'welfarePay', name: '사회복지기금 접수처', lines: ['복지', '접수'], icon: '🤲', sub: '+10만', desc: '도착할 때마다 사회복지기금으로 10만 원을 납부합니다. 기금은 수령처에 도착한 플레이어가 전액 가져갑니다.' },
    /* 27 */ C('스톡홀름', ['스톡', '홀름'], '🇸🇪', '스웨덴', 'g6', 84),
    /* 28 */ C('파리', ['파리'], '🇫🇷', '프랑스', 'g7', 88),
    /* 29 */ A('산토리니', ['산토', '리니'], '🇬🇷', '그리스', 70, 50, '하얀 집과 파란 지붕이 에게해를 마주한 섬.'),
    /* 30 */ { type: 'space', name: '우주여행', lines: ['우주', '여행'], icon: '🪐', sub: '원하는 칸', desc: '보드 위 원하는 칸을 클릭해 즉시 이동합니다. 이동 경로가 출발을 지나면 월급 20만 원을 받습니다. (우주여행 칸 자신은 선택 불가)' },
    /* 31 */ C('로마', ['로마'], '🇮🇹', '이탈리아', 'g7', 94),
    /* 32 */ { type: 'key', name: '황금열쇠', lines: ['황금', '열쇠'], icon: '🔑', desc: '황금열쇠 카드 한 장을 뽑아 지시를 따릅니다.' },
    /* 33 */ C('런던', ['런던'], '🇬🇧', '영국', 'g7', 100),
    /* 34 */ C('시카고', ['시카고'], '🇺🇸', '미국', 'g8', 104),
    /* 35 */ A('보라보라', ['보라', '보라'], '🇵🇫', '프랑스령 폴리네시아', 90, 60, '산호초 석호가 둘러싼 남태평양의 보석 같은 섬.'),
    /* 36 */ C('LA', ['LA'], '🇺🇸', '미국', 'g8', 110),
    /* 37 */ { type: 'key', name: '황금열쇠', lines: ['황금', '열쇠'], icon: '🔑', desc: '황금열쇠 카드 한 장을 뽑아 지시를 따릅니다.' },
    /* 38 */ { type: 'welfarePay', name: '사회복지기금 접수처', lines: ['복지', '접수'], icon: '🤲', sub: '+10만', desc: '도착할 때마다 사회복지기금으로 10만 원을 납부합니다. 기금은 수령처에 도착한 플레이어가 전액 가져갑니다.' },
    /* 39 */ C('뉴욕', ['뉴욕'], '🇺🇸', '미국', 'g8', 120)
  ];

  WM.TILES = raw.map((t, i) => Object.assign({ id: i }, t));

  WM.KEY_TILES = WM.TILES.filter(t => t.type === 'key').map(t => t.id);
  WM.WELFARE_TILES = WM.TILES.filter(t => t.type === 'welfarePay').map(t => t.id);
  WM.CITY_TILES = WM.TILES.filter(t => t.type === 'city').map(t => t.id);
  WM.ATTRACTION_TILES = WM.TILES.filter(t => t.type === 'attraction').map(t => t.id);

  /* 그룹별 도시 타일 목록 */
  WM.GROUP_CITIES = {};
  Object.keys(WM.GROUPS).forEach(g => {
    WM.GROUP_CITIES[g] = WM.TILES.filter(t => t.type === 'city' && t.group === g).map(t => t.id);
  });

  /* ---------- 통행료·건설비 (만 원 단위 정수) ---------- */
  WM.tollTable = function (tile) {
    const p = tile.price;
    return [
      Math.max(2, Math.round(p * 0.08)),
      Math.round(p * 0.28),
      Math.round(p * 0.55),
      Math.round(p * 0.95),
      Math.round(p * 1.60),
      Math.round(p * 2.80)
    ];
  };
  /* level 단계로 올리는 데 드는 건설비: 1·2·3 별장, 4 빌딩, 5 호텔 */
  WM.buildStepCost = function (tile, targetLevel) {
    const p = tile.price;
    if (targetLevel <= 3) return Math.round(p * 0.5);
    if (targetLevel === 4) return Math.round(p * 0.9);
    if (targetLevel === 5) return Math.round(p * 1.3);
    return 0;
  };
  WM.buildInvested = function (tile, level) {
    let sum = 0;
    for (let l = 1; l <= level; l++) sum += WM.buildStepCost(tile, l);
    return sum;
  };
  WM.rentOf = function (tile, level) {
    if (tile.type === 'attraction') return tile.toll;
    return WM.tollTable(tile)[level || 0];
  };
  WM.sellValueOf = function (tile, level) {
    if (tile.type === 'attraction') return Math.round(tile.price / 2);
    if (level > 0) return Math.round(WM.buildStepCost(tile, level) / 2);
    return Math.round(tile.price / 2);
  };

  /* ---------- 황금열쇠 22종 (전부 자체 창작 문구) ---------- */
  WM.CARDS = [
    { id: 0,  title: '월급날',        icon: '💰', text: '월급 20만 원을 받습니다.', effect: { type: 'gain', amount: 20 } },
    { id: 1,  title: '복권 당첨',     icon: '🎟️', text: '30만 원을 받습니다.', effect: { type: 'gain', amount: 30 } },
    { id: 2,  title: '세금 환급',     icon: '🧾', text: '25만 원을 돌려받습니다.', effect: { type: 'gain', amount: 25 } },
    { id: 3,  title: '보험 만기',     icon: '🛡️', text: '20만 원을 받습니다.', effect: { type: 'gain', amount: 20 } },
    { id: 4,  title: '병원비',        icon: '🏥', text: '병원비 15만 원을 지불합니다.', effect: { type: 'loss', amount: 15 } },
    { id: 5,  title: '교통법규 위반', icon: '🚨', text: '벌금(보석금) 20만 원을 지불합니다.', effect: { type: 'loss', amount: 20 } },
    { id: 6,  title: '건물 수리비',   icon: '🔨', text: '별장 1채당 5만 원, 빌딩 1동당 15만 원, 호텔 1채당 30만 원을 지불합니다.', effect: { type: 'repair' } },
    { id: 7,  title: '사회복지기금 기부', icon: '🤝', text: '사회복지기금에 10만 원을 납부합니다.', effect: { type: 'fundPay', amount: 10 } },
    { id: 8,  title: '사회복지기금 배당', icon: '💝', text: '사회복지기금에 쌓인 금액을 전액 받습니다.', effect: { type: 'collectFund' } },
    { id: 9,  title: '무인도 탈출권', icon: '📻', text: '보유하면 무인도에서 즉시 탈출할 수 있습니다. (보관형 아이템)', effect: { type: 'item', item: 'escape' } },
    { id: 10, title: '우주여행 초대권', icon: '🪐', text: '다음 턴에 주사위 대신 원하는 칸으로 이동할 수 있습니다. (보관형 아이템)', effect: { type: 'item', item: 'invite' } },
    { id: 11, title: '통행료 반액 할인권', icon: '🎫', text: '다음에 낼 통행료를 반값만 냅니다. (보관형 아이템)', effect: { type: 'item', item: 'half' } },
    { id: 12, title: '통행료 면제권', icon: '🎖️', text: '다음에 낼 통행료를 면제받습니다. (보관형 아이템)', effect: { type: 'item', item: 'free' } },
    { id: 13, title: '고속 이동',     icon: '🛣️', text: '출발 칸으로 즉시 이동하고 월급 20만 원을 받습니다.', effect: { type: 'moveStart' } },
    { id: 14, title: '세계일주',      icon: '🌍', text: '보드를 한 바퀴 돌아 출발을 경유하고 월급 20만 원을 받습니다.', effect: { type: 'worldTour' } },
    { id: 15, title: '한 번 더!',     icon: '🎲', text: '주사위를 한 번 더 굴립니다.', effect: { type: 'extraRoll' } },
    { id: 16, title: '생일 축하',     icon: '🎂', text: '다른 모든 플레이어에게 5만 원씩 받습니다.', effect: { type: 'birthday', amount: 5 } },
    { id: 17, title: '세계 평화의 날', icon: '🕊️', text: '사회복지기금에 15만 원을 기부합니다.', effect: { type: 'fundPay', amount: 15 } },
    { id: 18, title: '무인도 수감',   icon: '⛓️', text: '즉시 무인도로 이동합니다. (3턴 대기)', effect: { type: 'goIsland' } },
    { id: 19, title: '무인도 특사',   icon: '🪶', text: '무인도에 갇힌 모든 플레이어를 즉시 석방합니다.', effect: { type: 'amnesty' } },
    { id: 20, title: '다음 황금열쇠', icon: '🔑', text: '가장 가까운 황금열쇠 칸으로 이동합니다.', effect: { type: 'nextKey' } },
    { id: 21, title: '긴급 유동화',   icon: '🏷️', text: '보유한 도시 중 가장 비싼 곳 1곳을 건물 포함 반값에 매각합니다. (도시가 없으면 15만 원 지원금)', effect: { type: 'halfSale' } }
  ];

  /* ---------- 금액 표기 ---------- */
  WM.fmt = function (v) {
    const n = Math.round(v || 0);
    return n.toLocaleString('ko-KR') + '만 원';
  };
  WM.fmtShort = function (v) {
    const n = Math.round(v || 0);
    return n.toLocaleString('ko-KR') + '만';
  };
  WM.typeLabel = function (type) {
    return ({
      start: '출발', city: '도시', attraction: '관광지', key: '황금열쇠',
      island: '무인도', welfarePay: '복지 접수처', welfareCollect: '복지 수령처', space: '우주여행'
    })[type] || type;
  };
})();
