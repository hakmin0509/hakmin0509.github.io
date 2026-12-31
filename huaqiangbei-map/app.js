/* 화창베이 소싱 맵 (Huaqiangbei Map) — 앱 로직
   데이터는 모두 이 파일 안에 있고, 저장은 브라우저 localStorage에만 합니다. */
(function () {
  'use strict';

  var STORE_KEY = 'huaqiangbei-map-v1';
  var FLOOR_ORDER = ['yw', 'xdz', 'hq', 'ht', 'seg'];

  /* ── 건물·층별 데이터 ─────────────────────────────── */
  var BUILDINGS = {
    yw: {
      id: 'yw', kr: '위안왕 디지털광장', short: '위안왕', cn: '远望数码广场', cnQuery: '远望数码广场 深圳',
      py: 'Yuǎnwàng Shùmǎ Guǎngchǎng', tag: '신품 스마트폰 · 수리',
      addr: '华强北路 2006号 华联发大厦', metro: '2·8·7호선 华强北站 B출구 3~4분',
      hours: '10:30~20:00 전후 (점포마다 다름)',
      tip: '3층에서 밀봉 신품 스마트폰 시세를 먼저 확인하고, 1층에서 케이스·수리 가격을 비교하세요.',
      floors: [
        { id: '1F', lead: '수리 · 중고폰 · 액세서리', items: ['액정·배터리·충전 단자 수리', '중고폰 매입·판매', '케이스·필름·충전기·케이블, 이어폰 액세서리'], kw: ['수리', '중고폰', '액세서리', '케이스', '필름', '충전기', '이어폰'] },
        { id: '2F', lead: '스마트워치 · 로봇 완구 · 소품', items: ['스마트워치·밴드', '로봇 완구·전자 소품', 'AI안경 등 신제품 소품, 드론 완구 일부'], kw: ['스마트워치', '워치', '로봇', '완구', '소품', 'AI안경', '드론'] },
        { id: '3F', lead: '신제품 스마트폰 도매', items: ['밀봉 신품 스마트폰 도매 (1대도 도매가 기준)', '애플·화웨이·샤오미 등 모델별 시세', '태블릿·폴더블폰'], kw: ['스마트폰', '신품', '밀봉', '도매', '폴더블', '태블릿', '아이폰', '휴대폰'] }
      ]
    },
    xdz: {
      id: 'xdz', kr: '현대지창 디지털광장', short: '현대지창', cn: '现代之窗数码广场', cnQuery: '现代之窗数码广场 深圳',
      py: 'Xiàndài zhī Chuāng Shùmǎ Guǎngchǎng', tag: '중고 디카 · 태블릿',
      addr: '华强北路 1058号 现代之窗大厦', metro: '2·8·7호선 华强北站 D1·E2출구 3분',
      hours: '낮 시간대 중심 (점포마다 다름)',
      tip: 'SD 카드를 챙겨 가서 그 자리에서 시험 촬영하세요. 5층 화창베이 박물관은 무료입니다.',
      floors: [
        { id: '2F', lead: '중고 디카 · 렌즈', items: ['중고 DSLR·미러리스', '필름카메라·CCD·레트로 컴팩트', '중고 렌즈와 카메라 수리'], kw: ['중고디카', '디카', '카메라', 'DSLR', '미러리스', 'CCD', '필름카메라', '렌즈', '캠코더'] },
        { id: '3F', lead: '태블릿 · 단종 게임기', items: ['태블릿 (중고·리퍼 포함)', '단종 게임기·게임 카트리지', '빈티지 디지털 기기'], kw: ['태블릿', '게임기', '레트로게임', '빈티지'] },
        { id: '5F', lead: '화창베이 박물관 (무료)', items: ['华强北博物馆 전시', '체험·휴식 공간'], kw: ['박물관', '전시'] }
      ]
    },
    hq: {
      id: 'hq', kr: '화창전자세계', short: '화창전자세계', cn: '华强电子世界', cnQuery: '华强电子世界 深圳',
      py: 'Huáqiáng Diànzǐ Shìjiè', tag: '드론 · 카메라 · PC 조립',
      addr: '华强北路 1001~1015号 (본관 1~3동·2호점)', metro: '2·8·7호선 华强北站 D1출구 1~2분',
      hours: '09:30~18:00 전후 (점포마다 다름)',
      tip: '2호점(화창광장)에는 AI안경·로봇 완구 쇼룸이 있습니다. 드론은 2층, 카메라는 3층에서 먼저 보세요.',
      floors: [
        { id: '1F', lead: '브랜드 전자제품 · 부품', items: ['브랜드 전자제품 (소니·캐논·DJI·로지텍 등)', '전자부품·커넥터·수리 부품·LED', '보조배터리·충전기'], kw: ['브랜드', '전자제품', '부품', '커넥터', '수리', 'LED', '보조배터리'] },
        { id: '2F', lead: '드론 · 촬영 장비', items: ['드론·촬영 장비 (액션캠·짐벌)', 'AI안경·로봇 완구 (2호점 쇼룸)', '오디오·무선이어폰·블루투스 스피커'], kw: ['드론', 'AI안경', '안경', '액션캠', '짐벌', '촬영', '로봇', '스피커', '무선이어폰', '이어폰'] },
        { id: '3F', lead: '카메라 · 촬영 장비', items: ['카메라·중고 카메라', '삼각대·조명·마이크', '카메라 액세서리'], kw: ['카메라', '중고디카', '촬영', '조명', '삼각대', '마이크'] },
        { id: '4F', lead: 'PC 조립 · 부품', items: ['PC 조립·부품 (메인보드·그래픽카드·SSD)', '노트북·주변기기', 'PC 케이스·쿨러'], kw: ['PC부품', 'PC', '조립', '컴퓨터', '그래픽카드', '메인보드', 'SSD', '노트북', '램'] }
      ]
    },
    ht: {
      id: 'ht', kr: '후이퉁 통신시장 · 룽성 부품전문시장', short: '후이퉁·룽성', cn: '汇通通讯 · 龙胜配件', cnQuery: '汇通通讯市场 深圳 龙胜配件城',
      py: 'Huìtōng Tōngxùn · Lóngshèng Pèijiàn', tag: '케이스 · 이어폰 · 배터리',
      addr: '振中路 168号 (汇通) · 华发北路 (龙胜)', metro: '2·8·7호선 华强北站 E1출구 인근',
      hours: '낮 시간대 중심, 도매 점포는 오전 일찍 (점포마다 다름)',
      tip: '케이스·필름·이어폰은 같은 모델이라도 점포마다 단가가 다릅니다. 3~5곳을 돌며 수량별 단가를 적어 두세요.',
      floors: [
        { id: '1F', lead: '케이스 · 필름 · 충전기', items: ['케이스 (실리콘·TPU·하드·가죽·마그네틱)', '액정보호 필름', '충전기·케이블'], kw: ['케이스', '필름', '충전기', '케이블'] },
        { id: '2F', lead: '이어폰 · 보조배터리', items: ['무선이어폰·유선 이어폰', '보조배터리', '스마트워치 스트랩·워치 액세서리'], kw: ['무선이어폰', '이어폰', '보조배터리', '배터리', '스마트워치', '워치', '스트랩'] },
        { id: '3F', lead: '거치대 · 여행 액세서리 도매', items: ['거치대·링홀더·여행 액세서리', '소량 도매·포장 단위 판매', '방수 케이스·파우치'], kw: ['거치대', '링홀더', '여행', '방수', '파우치'] }
      ]
    },
    seg: {
      id: 'seg', kr: '싸이거 전자시장', short: '싸이거', cn: '赛格电子市场', cnQuery: '赛格电子市场 深圳 赛格广场',
      py: 'Sàigé Diànzǐ Shìchǎng', tag: '부품 · LED · PC',
      addr: '华强北路 1002号 赛格广场', metro: '1호선 华强路站 A출구 2분 (2·8·7호선 华强北站 D1출구도 가능)',
      hours: '09:30~18:30 전후 (점포마다 다름)',
      tip: '1~2층 부품은 낱개로도 팝니다. 4층 위로는 네트워크·CCTV·AV 매장이 이어지니 시간이 남으면 올라가 보세요.',
      floors: [
        { id: '1F', lead: '전자부품 · 측정기 · 공구', items: ['전자부품 (저항·콘덴서·IC·커넥터)', '측정기 (멀티미터·오실로스코프)', '공구·납땜 장비'], kw: ['전자부품', '부품', '저항', 'IC', '측정기', '멀티미터', '공구', '납땜'] },
        { id: '2F', lead: '배터리 · LED · 모듈', items: ['배터리·충전지', 'LED·LED 모듈·LED 스트립', '센서·모듈·개발보드 (아두이노·라즈베리파이)'], kw: ['LED', '배터리', '센서', '모듈', '아두이노', '라즈베리'] },
        { id: '3F', lead: '스마트폰 · PC 주변기기', items: ['스마트폰 주변기기·스마트워치 밴드', '키보드·마우스·허브', '저장장치·메모리'], kw: ['스마트폰', '주변기기', '스마트워치', '키보드', '마우스', '허브', '메모리', 'USB'] },
        { id: '4F', lead: '브랜드 PC · 네트워크', items: ['브랜드 PC·노트북', '네트워크 장비 (공유기·스위치·CCTV)', '모니터·디스플레이'], kw: ['PC부품', 'PC', '노트북', '네트워크', '공유기', 'CCTV', '모니터'] }
      ]
    }
  };

  /* ── 목적별 추천 코스 4종 ─────────────────────────── */
  var COURSES = {
    phone: {
      id: 'phone', title: '스마트폰·워치 코스', desc: '신품 시세 확인 → 워치·액세서리 → 주변기기 순서. 3곳 3시간 남짓.',
      stops: [
        { b: 'yw', f: '3F', note: '신제품 스마트폰 도매 시세' },
        { b: 'yw', f: '2F', note: '스마트워치·로봇 완구' },
        { b: 'hq', f: '1F', note: '브랜드 전자제품·부품' },
        { b: 'seg', f: '3F', note: '스마트폰·PC 주변기기' }
      ]
    },
    drone: {
      id: 'drone', title: '드론·카메라 코스', desc: '드론과 촬영 장비는 화창전자세계에 모여 있고, 중고 카메라는 현대지창에서 마무리합니다.',
      stops: [
        { b: 'hq', f: '2F', note: '드론·촬영 장비' },
        { b: 'hq', f: '3F', note: '카메라·촬영 장비' },
        { b: 'xdz', f: '2F', note: '중고 디카·렌즈' },
        { b: 'xdz', f: '5F', note: '화창베이 박물관(무료)' }
      ]
    },
    ear: {
      id: 'ear', title: '이어폰·케이스 도매 코스', desc: '케이스·필름·이어폰·보조배터리는 후이퉁·룽성에서 집중 비교하고, 나머지는 근처에서 마무리합니다.',
      stops: [
        { b: 'ht', f: '1F', note: '케이스·필름·케이블' },
        { b: 'ht', f: '2F', note: '무선이어폰·보조배터리' },
        { b: 'yw', f: '1F', note: '액세서리·수리' },
        { b: 'seg', f: '3F', note: 'PC 주변기기' }
      ]
    },
    parts: {
      id: 'parts', title: '전자부품·LED·PC 코스', desc: '부품·LED는 싸이거 1~2층, PC는 싸이거 4층과 화창전자세계 4층을 비교합니다.',
      stops: [
        { b: 'seg', f: '1F', note: '전자부품·측정기·공구' },
        { b: 'seg', f: '2F', note: '배터리·LED·모듈' },
        { b: 'seg', f: '4F', note: '브랜드 PC·네트워크' },
        { b: 'hq', f: '4F', note: 'PC 조립·부품' }
      ]
    }
  };

  /* ── 중국어 보여주기 카드 12종 ────────────────────── */
  var PHRASES = [
    { ko: '가격 문의', zh: '这个多少钱？', py: 'Zhège duōshao qián?', kr: '쩌거 뚜어샤오 치엔?', tip: '손가락으로 물건을 가리키며 보여 주세요.' },
    { ko: '도매가 · 최소 수량(MOQ)', zh: '批发价多少钱？最少要几个？', py: 'Pīfājià duōshao qián? Zuìshǎo yào jǐ ge?', kr: '피파찌아 뚜어샤오 칭? 쭈이샤오 야오 지 거?', tip: '도매는 보통 최소 수량이 있습니다. 먼저 몇 개부터인지 물어보세요.' },
    { ko: '샘플 1개', zh: '可以先买一个样品吗？', py: 'Kěyǐ xiān mǎi yí ge yàngpǐn ma?', kr: '커이 시엔 마이 이 거 양핀 마?', tip: '샘플 한 개는 도매가보다 비쌀 수 있습니다.' },
    { ko: '작동 확인', zh: '可以试一下吗？', py: 'Kěyǐ shì yíxià ma?', kr: '커이 스 이시아 마?', tip: '전원을 켜서 직접 확인하고, 불량이면 그 자리에서 바꾸세요.' },
    { ko: '배터리 정격 확인', zh: '电池的电压和容量是多少？有认证吗？', py: 'Diànchí de diànyā hé róngliàng shì duōshao? Yǒu rènzhèng ma?', kr: '띠엔츠 더 띠엔야 허 룽량 스 뚜어샤오? 여우 런정 마?', tip: '보조배터리·충전지는 라벨의 V·A·Wh·mAh를 사진으로 남기세요.' },
    { ko: '잠금 · 기기 정보 확인', zh: '这是解锁的吗？可以看一下设置里的序列号吗？', py: 'Zhè shì jiěsuǒ de ma? Kěyǐ kàn yíxià shèzhì lǐ de xùlièhào ma?', kr: '쩌 스 지에쒀 더 마? 커이 칸 이시아 셔즈 리 더 쉬리에하오 마?', tip: '중고폰·태블릿은 설정의 시리얼·IMEI와 잠금 여부를 확인하세요.' },
    { ko: '정품 여부', zh: '这是原装正品吗？', py: 'Zhè shì yuánzhuāng zhèngpǐn ma?', kr: '쩌 스 위엔좡 쩡핀 마?', tip: '정품은 라벨과 시리얼로 확인하고, 너무 싸면 한 번 더 의심하세요.' },
    { ko: '흥정 · 조금만 깎아 주세요', zh: '可以便宜一点吗？', py: 'Kěyǐ piányi yìdiǎn ma?', kr: '커이 피엔이 이디엔 마?', tip: '두세 곳을 비교한 뒤 부르면 깎기가 쉽습니다.' },
    { ko: '교환 · 환불 조건', zh: '可以退换吗？保修多久？', py: 'Kěyǐ tuìhuàn ma? Bǎoxiū duōjiǔ?', kr: '커이 투이환 마? 바오시우 뚜어지우?', tip: '기간과 조건을 말로만 하지 말고 영수증이나 위챗 메시지로 남기세요.' },
    { ko: '위챗 · 명함 요청', zh: '可以加一下微信吗？有名片吗？', py: 'Kěyǐ jiā yíxià Wēixìn ma? Yǒu míngpiàn ma?', kr: '커이 지아 이시아 웨이신 마? 여우 밍피엔 마?', tip: '재주문과 불량 교환을 위해 위챗 연락처를 받아 두세요.' },
    { ko: '결제 (알리페이 · 위챗페이)', zh: '可以用支付宝或微信支付吗？', py: 'Kěyǐ yòng Zhīfùbǎo huò Wēixìn Zhīfù ma?', kr: '커이 용 즈푸바오 훠 웨이신 즈푸 마?', tip: '작은 점포는 앱 결제가 안 될 수 있으니 소액 현금도 준비하세요.' },
    { ko: '잠깐 둘러볼게요', zh: '我先看看，谢谢。', py: 'Wǒ xiān kànkan, xièxie.', kr: '워 시엔 칸칸, 시에시에.', tip: '인사하며 물러나는 말입니다. 무리하게 흥정하지 않아도 됩니다.' }
  ];

  /* ── 체크리스트 22항목 ────────────────────────────── */
  var CHECKS = [
    { id: 'common', title: '공통', sub: '가기 전과 매장에서', items: [
      ['c1', '가격은 2~3곳 이상 물어 비교한다'],
      ['c2', '영업시간·휴무를 확인하고 오후 1~6시에 방문한다'],
      ['c3', '알리페이·위챗페이 잔액과 소액 현금을 준비한다'],
      ['c4', '전원을 켜서 작동과 구성품을 직접 확인한다'],
      ['c5', '상호·호수·가격을 사진으로 남긴다'],
      ['c6', '교환·환불 조건을 영수증이나 위챗 메시지로 받는다']
    ] },
    { id: 'power', title: '이어폰 · 배터리', sub: '작동·정격 확인', items: [
      ['p1', '이어폰 양쪽 소리와 블루투스 페어링을 확인한다'],
      ['p2', '보조배터리 라벨의 Wh·mAh·V·A를 확인한다'],
      ['p3', 'KC 인증 마크와 인증번호가 있는지 본다'],
      ['p4', '충전기 입력 전압이 220V에 맞는지 확인한다'],
      ['p5', '여분 리튬배터리는 기내 휴대 수하물에만 넣는다'],
      ['p6', '케이스·필름은 모델명과 카메라 구멍 위치를 대조한다']
    ] },
    { id: 'used', title: '중고폰 · 디카', sub: '잠금·시리얼 확인', items: [
      ['u1', 'IMEI·시리얼이 기기와 박스에서 같게 나오는지 본다'],
      ['u2', '계정 잠금(FRP·아이클라우드)이 풀려 있는지 확인한다'],
      ['u3', '배터리 효능과 충전 단자를 확인한다'],
      ['u4', '카메라는 SD 카드를 넣어 시험 촬영하고 센서 먼지·곰팡이를 본다'],
      ['u5', '단종 모델은 부품 조달과 수리 가능 여부를 묻는다']
    ] },
    { id: 'entry', title: '국내 반입', sub: 'KC·배터리·면세', items: [
      ['e1', '무선·전자제품이 KC 인증 대상인지 확인한다'],
      ['e2', '220V 전원과 플러그 모양이 국내와 맞는지 본다'],
      ['e3', '리튬배터리 100Wh 이하인지 표시를 확인한다'],
      ['e4', '여행자 휴대품 면세 한도(미화 800달러)를 넘지 않게 계산한다'],
      ['e5', '위조품·상표권 침해 제품은 사지 않는다']
    ] }
  ];
  var TOTAL_CHECKS = CHECKS.reduce(function (n, g) { return n + g.items.length; }, 0);
  var MEMO_ROWS = 5;

  /* ── 상태·저장 ────────────────────────────────────── */
  function defaultMemo() {
    var rows = [];
    for (var i = 0; i < MEMO_ROWS; i++) rows.push({ shop: '', item: '', qty: '', price: '', note: '' });
    return rows;
  }
  function defaultData() {
    return { checks: {}, memo: defaultMemo(), rate: 199.7, cny: 10, qty: 1, negMemo: '' };
  }
  var data = loadData();
  function loadData() {
    var d = defaultData();
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return d;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return d;
      if (parsed.checks && typeof parsed.checks === 'object') d.checks = parsed.checks;
      if (Array.isArray(parsed.memo)) {
        for (var i = 0; i < MEMO_ROWS; i++) {
          var r = parsed.memo[i];
          if (r && typeof r === 'object') {
            d.memo[i] = {
              shop: String(r.shop == null ? '' : r.shop), item: String(r.item == null ? '' : r.item),
              qty: String(r.qty == null ? '' : r.qty), price: String(r.price == null ? '' : r.price),
              note: String(r.note == null ? '' : r.note)
            };
          }
        }
      }
      if (typeof parsed.rate === 'number' && isFinite(parsed.rate) && parsed.rate > 0) d.rate = parsed.rate;
      if (typeof parsed.cny === 'number' && isFinite(parsed.cny) && parsed.cny >= 0) d.cny = parsed.cny;
      if (typeof parsed.qty === 'number' && isFinite(parsed.qty) && parsed.qty >= 1) d.qty = parsed.qty;
      if (typeof parsed.negMemo === 'string') d.negMemo = parsed.negMemo;
    } catch (e) { /* 저장값을 읽지 못하면 기본값으로 시작한다 */ }
    return d;
  }
  function saveData() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
  }

  var state = {
    tab: 'map',
    building: 'yw',
    floor: '1F',
    course: 'all',
    phraseIndex: -1,
    find: ''
  };

  /* ── 유틸 ────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, ''); }
  var nf = new Intl.NumberFormat('ko-KR');
  function fmtKrw(v) { return '₩' + nf.format(Math.round(v)); }
  function fmtCny(v) {
    var n = Math.round(v * 100) / 100;
    var s = (Math.abs(n - Math.round(n)) < 0.005) ? String(Math.round(n)) : n.toFixed(2).replace(/0$/, '');
    return nf.format(Number(s));
  }
  function safeRate() { var r = Number(data.rate); return (isFinite(r) && r > 0) ? r : 0; }

  /* ── 탭 전환 ──────────────────────────────────────── */
  var TABS = ['map', 'find', 'phrase', 'check', 'money'];
  function setTab(name) {
    if (TABS.indexOf(name) < 0) name = 'map';
    state.tab = name;
    TABS.forEach(function (t) {
      var btn = $('tab-' + t);
      var panel = $('panel-' + t);
      var on = t === name;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
    });
  }
  function initTabs() {
    TABS.forEach(function (t) {
      var btn = $('tab-' + t);
      btn.addEventListener('click', function () { setTab(t); });
      btn.addEventListener('keydown', function (e) {
        var idx = TABS.indexOf(t);
        var next = -1;
        if (e.key === 'ArrowRight') next = (idx + 1) % TABS.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + TABS.length) % TABS.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = TABS.length - 1;
        if (next >= 0) { e.preventDefault(); var nb = $('tab-' + TABS[next]); nb.focus(); setTab(TABS[next]); }
      });
    });
  }

  /* ── 지도·건물 상세 ───────────────────────────────── */
  function getBuilding(id) { return BUILDINGS[id] || BUILDINGS.yw; }
  function getFloor(b, fid) {
    for (var i = 0; i < b.floors.length; i++) if (b.floors[i].id === fid) return b.floors[i];
    return b.floors[0];
  }
  function courseBuildingSet(courseId) {
    var set = {};
    if (courseId && COURSES[courseId]) COURSES[courseId].stops.forEach(function (s) { set[s.b] = true; });
    return set;
  }

  function paintMap() {
    var nodes = document.querySelectorAll('#hqbMap .bldg');
    var hitSet = state.course !== 'all' ? courseBuildingSet(state.course) : null;
    for (var i = 0; i < nodes.length; i++) {
      var g = nodes[i];
      var id = g.getAttribute('data-b');
      g.classList.toggle('sel', id === state.building);
      g.classList.toggle('hit', !!(hitSet && hitSet[id]));
      g.classList.toggle('dim', !!(hitSet && !hitSet[id]));
      g.setAttribute('aria-pressed', id === state.building ? 'true' : 'false');
    }
  }

  function renderDetail() {
    var b = getBuilding(state.building);
    var f = getFloor(b, state.floor);
    state.floor = f.id;
    $('dTag').textContent = b.tag;
    $('dName').textContent = b.kr;
    $('dCn').textContent = b.cn;
    $('dPy').textContent = b.py;
    $('dAddr').textContent = b.addr;
    $('dMetro').textContent = b.metro;
    $('dHours').textContent = b.hours;

    var tabs = $('floorTabs');
    tabs.innerHTML = '';
    b.floors.forEach(function (fl) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'floor-tab';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('data-floor', fl.id);
      btn.setAttribute('aria-selected', fl.id === f.id ? 'true' : 'false');
      btn.tabIndex = fl.id === f.id ? 0 : -1;
      btn.textContent = fl.id;
      btn.setAttribute('aria-label', fl.id + ' ' + fl.lead);
      btn.addEventListener('click', function () { selectBuilding(b.id, fl.id); });
      btn.addEventListener('keydown', function (e) {
        var ids = b.floors.map(function (x) { return x.id; });
        var idx = ids.indexOf(fl.id);
        var next = -1;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + 1) % ids.length;
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - 1 + ids.length) % ids.length;
        if (next >= 0) { e.preventDefault(); selectBuilding(b.id, ids[next]); var nb = tabs.querySelector('[data-floor="' + ids[next] + '"]'); if (nb) nb.focus(); }
      });
      tabs.appendChild(btn);
    });

    var body = $('floorBody');
    body.innerHTML = '';
    var lead = document.createElement('p');
    lead.className = 'floor-lead';
    lead.textContent = f.id + ' · ' + f.lead;
    body.appendChild(lead);
    var ul = document.createElement('ul');
    ul.className = 'floor-list';
    f.items.forEach(function (it) {
      var li = document.createElement('li');
      li.textContent = it;
      ul.appendChild(li);
    });
    body.appendChild(ul);
    body.setAttribute('aria-label', b.kr + ' ' + f.id + ' 층 안내');

    var tip = $('dTip');
    tip.innerHTML = '';
    var strong = document.createElement('b');
    strong.textContent = '팁';
    tip.appendChild(strong);
    tip.appendChild(document.createTextNode(' · ' + b.tip));

    var q = encodeURIComponent(b.cnQuery);
    var lb = $('linkBaidu'), la = $('linkAmap'), lg = $('linkGoogle');
    lb.href = 'https://map.baidu.com/search/' + q;
    la.href = 'https://uri.amap.com/search?keyword=' + q;
    lg.href = 'https://www.google.com/maps/search/?api=1&query=' + q;
    lb.setAttribute('aria-label', b.kr + ' 바이두 지도에서 검색');
    la.setAttribute('aria-label', b.kr + ' 고덕 지도에서 검색');
    lg.setAttribute('aria-label', b.kr + ' 구글 지도에서 검색');
  }

  function selectBuilding(id, floorId) {
    var b = getBuilding(id);
    var f = getFloor(b, floorId || (state.building === b.id ? state.floor : b.floors[0].id));
    state.building = b.id;
    state.floor = f.id;
    paintMap();
    renderDetail();
  }

  function renderCourse() {
    var info = $('courseInfo');
    var bar = document.querySelectorAll('.course-bar .chip');
    for (var i = 0; i < bar.length; i++) {
      bar[i].setAttribute('aria-pressed', bar[i].getAttribute('data-course') === state.course ? 'true' : 'false');
    }
    if (state.course === 'all' || !COURSES[state.course]) {
      info.hidden = true;
      return;
    }
    var c = COURSES[state.course];
    info.hidden = false;
    $('courseTitle').textContent = c.title;
    $('courseDesc').textContent = c.desc;
    var steps = $('courseSteps');
    steps.innerHTML = '';
    c.stops.forEach(function (s, idx) {
      var b = getBuilding(s.b);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'course-step';
      btn.setAttribute('data-b', s.b);
      btn.setAttribute('data-floor', s.f);
      var num = document.createElement('span');
      num.className = 'num';
      num.textContent = String(idx + 1);
      var txt = document.createElement('span');
      var fl = document.createElement('span');
      fl.className = 'fl';
      fl.textContent = b.short + ' ' + s.f;
      txt.appendChild(fl);
      txt.appendChild(document.createTextNode(' · ' + s.note));
      btn.appendChild(num);
      btn.appendChild(txt);
      btn.addEventListener('click', function () { selectBuilding(s.b, s.f); });
      steps.appendChild(btn);
    });
  }

  function setCourse(id) {
    state.course = (id && COURSES[id]) ? id : 'all';
    paintMap();
    renderCourse();
  }

  function initMap() {
    var nodes = document.querySelectorAll('#hqbMap .bldg');
    for (var i = 0; i < nodes.length; i++) {
      (function (g) {
        var id = g.getAttribute('data-b');
        g.addEventListener('click', function () { selectBuilding(id); });
        g.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectBuilding(id); }
        });
      })(nodes[i]);
    }
    var chips = document.querySelectorAll('.course-bar .chip');
    for (var j = 0; j < chips.length; j++) {
      (function (c) {
        c.addEventListener('click', function () { setCourse(c.getAttribute('data-course')); });
      })(chips[j]);
    }
  }

  /* ── 품목 빠른 찾기 ───────────────────────────────── */
  function findItems(query) {
    var nq = norm(query);
    if (!nq) return [];
    var out = [];
    FLOOR_ORDER.forEach(function (bid) {
      var b = BUILDINGS[bid];
      var bmatch = norm([b.kr, b.short, b.cn, b.py].join(' ')).indexOf(nq) >= 0;
      b.floors.forEach(function (f) {
        if (bmatch) { out.push({ b: bid, floor: f.id, lead: f.lead, items: f.items }); return; }
        var hay = norm([f.lead].concat(f.items, f.kw || []).join(' '));
        if (hay.indexOf(nq) >= 0) {
          var matched = f.items.filter(function (it) { return norm(it).indexOf(nq) >= 0; });
          out.push({ b: bid, floor: f.id, lead: f.lead, items: matched.length ? matched : f.items });
        }
      });
    });
    return out;
  }

  function renderFind(query) {
    state.find = query || '';
    var results = findItems(query);
    var sum = $('findSummary'), list = $('findResults'), empty = $('findEmpty');
    list.innerHTML = '';
    if (!norm(query)) {
      sum.textContent = '';
      empty.hidden = false;
      empty.innerHTML = '<b>무엇을 찾으세요?</b> 위 칸에 품목 이름을 치거나 인기 품목 칩을 눌러 보세요. 예를 들어 “이어폰”, “카메라”, “LED”처럼 짧게 넣어도 됩니다.';
      return;
    }
    if (!results.length) {
      sum.textContent = '검색 결과 0곳';
      empty.hidden = false;
      empty.innerHTML = '<b>“' + escapeHtml(query) + '”에 맞는 곳을 찾지 못했습니다.</b> 다른 단어로 시도해 보세요. 예: 이어폰, 카메라, LED, PC, 배터리.';
      return;
    }
    empty.hidden = true;
    sum.innerHTML = '“' + escapeHtml(query) + '” 검색 결과 <b>' + results.length + '곳</b>';
    results.forEach(function (r) {
      var b = BUILDINGS[r.b];
      var li = document.createElement('li');
      li.className = 'find-item';
      var txt = document.createElement('div');
      var fi = document.createElement('div');
      fi.className = 'fi-b';
      fi.textContent = b.kr;
      var name = document.createElement('div');
      name.className = 'fi-name';
      var fl = document.createElement('span');
      fl.className = 'fi-fl';
      fl.textContent = r.floor;
      name.appendChild(fl);
      name.appendChild(document.createTextNode(' ' + r.lead));
      txt.appendChild(fi);
      txt.appendChild(name);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn primary sm fi-go';
      btn.setAttribute('data-b', r.b);
      btn.setAttribute('data-floor', r.floor);
      btn.textContent = '지도에서 보기';
      btn.setAttribute('aria-label', b.kr + ' ' + r.floor + ' 지도에서 보기');
      btn.addEventListener('click', function () {
        selectBuilding(r.b, r.floor);
        setTab('map');
        var mapPanel = $('panel-map');
        if (mapPanel && mapPanel.scrollIntoView) mapPanel.scrollIntoView({ block: 'start' });
      });
      var items = document.createElement('p');
      items.className = 'fi-items';
      items.textContent = r.items.join(' · ');
      li.appendChild(txt);
      li.appendChild(btn);
      li.appendChild(items);
      list.appendChild(li);
    });
  }
  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function initFind() {
    var input = $('findInput');
    input.addEventListener('input', function () { renderFind(input.value); });
    input.addEventListener('search', function () { renderFind(input.value); });
    var chips = document.querySelectorAll('#findChips .chip');
    for (var i = 0; i < chips.length; i++) {
      (function (c) {
        c.addEventListener('click', function () {
          var q = c.getAttribute('data-q');
          input.value = q;
          renderFind(q);
        });
      })(chips[i]);
    }
  }

  /* ── 중국어 카드 ──────────────────────────────────── */
  var modalReturnFocus = null;
  function renderPhrases() {
    var grid = $('phraseGrid');
    grid.innerHTML = '';
    PHRASES.forEach(function (p, i) {
      var li = document.createElement('li');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'phrase-card';
      btn.setAttribute('data-i', String(i));
      btn.setAttribute('aria-label', '크게 보기: ' + p.ko);
      var ko = document.createElement('span');
      ko.className = 'pc-ko';
      ko.textContent = p.ko;
      var zh = document.createElement('span');
      zh.className = 'pc-zh';
      zh.lang = 'zh-CN';
      zh.textContent = p.zh;
      var more = document.createElement('span');
      more.className = 'pc-more';
      more.setAttribute('aria-hidden', 'true');
      more.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><path d="M9 5l7 7-7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      btn.appendChild(ko);
      btn.appendChild(zh);
      btn.appendChild(more);
      btn.addEventListener('click', function () { openPhrase(i, btn); });
      li.appendChild(btn);
      grid.appendChild(li);
    });
  }

  function fillPhrase(i) {
    var p = PHRASES[i];
    state.phraseIndex = i;
    $('pmCount').textContent = (i + 1) + ' / ' + PHRASES.length;
    $('pmKo').textContent = p.ko;
    $('pmZh').textContent = p.zh;
    $('pmPy').textContent = p.py;
    $('pmKr').textContent = '한글 발음 · ' + p.kr;
    $('pmTip').textContent = p.tip;
  }
  function openPhrase(i, trigger) {
    if (i < 0 || i >= PHRASES.length) return;
    modalReturnFocus = trigger || document.activeElement;
    fillPhrase(i);
    var m = $('phraseModal');
    m.hidden = false;
    document.body.style.overflow = 'hidden';
    $('pmClose').focus();
  }
  function closePhrase() {
    var m = $('phraseModal');
    if (m.hidden) return;
    m.hidden = true;
    document.body.style.overflow = '';
    state.phraseIndex = -1;
    if (modalReturnFocus && modalReturnFocus.focus) modalReturnFocus.focus();
    modalReturnFocus = null;
  }
  function stepPhrase(delta) {
    if (state.phraseIndex < 0) return;
    var n = (state.phraseIndex + delta + PHRASES.length) % PHRASES.length;
    fillPhrase(n);
  }
  function initPhrases() {
    $('pmClose').addEventListener('click', closePhrase);
    $('pmNext').addEventListener('click', function () { stepPhrase(1); });
    $('pmPrev').addEventListener('click', function () { stepPhrase(-1); });
    var backdrop = document.querySelector('#phraseModal [data-close-modal]');
    if (backdrop) backdrop.addEventListener('click', closePhrase);
    document.addEventListener('keydown', function (e) {
      var m = $('phraseModal');
      if (m.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closePhrase(); return; }
      if (e.key === 'ArrowRight') { e.preventDefault(); stepPhrase(1); return; }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepPhrase(-1); return; }
      if (e.key === 'Tab') {
        var focusables = m.querySelectorAll('button');
        if (!focusables.length) return;
        var first = focusables[0], last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ── 체크리스트 ───────────────────────────────────── */
  function renderChecks() {
    var wrap = $('checkGroups');
    wrap.innerHTML = '';
    CHECKS.forEach(function (g) {
      var sec = document.createElement('div');
      sec.className = 'check-group';
      var h = document.createElement('h3');
      h.textContent = g.title;
      var sm = document.createElement('small');
      sm.textContent = g.sub;
      h.appendChild(sm);
      sec.appendChild(h);
      var ul = document.createElement('ul');
      ul.className = 'check-list';
      g.items.forEach(function (it) {
        var id = it[0], text = it[1];
        var li = document.createElement('li');
        var label = document.createElement('label');
        label.className = 'check-label';
        label.setAttribute('for', 'chk-' + id);
        var input = document.createElement('input');
        input.type = 'checkbox';
        input.id = 'chk-' + id;
        input.setAttribute('data-check', id);
        input.checked = !!data.checks[id];
        var span = document.createElement('span');
        span.textContent = text;
        label.appendChild(input);
        label.appendChild(span);
        li.appendChild(label);
        ul.appendChild(li);
      });
      sec.appendChild(ul);
      wrap.appendChild(sec);
    });
    updateProgress();
  }

  function checkedCount() {
    var n = 0;
    CHECKS.forEach(function (g) { g.items.forEach(function (it) { if (data.checks[it[0]]) n++; }); });
    return n;
  }
  function updateProgress() {
    var n = checkedCount();
    $('progressText').innerHTML = '완료 <b>' + n + '</b> / ' + TOTAL_CHECKS;
    $('progressFill').style.width = (TOTAL_CHECKS ? Math.round(n / TOTAL_CHECKS * 100) : 0) + '%';
  }

  function initChecks() {
    $('checkGroups').addEventListener('change', function (e) {
      var cb = e.target;
      if (!cb || !cb.getAttribute || !cb.getAttribute('data-check')) return;
      var id = cb.getAttribute('data-check');
      if (cb.checked) data.checks[id] = true; else delete data.checks[id];
      saveData();
      updateProgress();
    });
    $('checkReset').addEventListener('click', function () {
      if (checkedCount() === 0) return;
      if (!window.confirm('체크한 항목을 모두 비울까요?')) return;
      data.checks = {};
      saveData();
      renderChecks();
    });
  }

  /* ── 매장별 견적 메모 ─────────────────────────────── */
  var saveTimer = null;
  function setSaveState(text) {
    var el = $('saveState');
    el.textContent = text;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { el.textContent = ''; }, 2200);
  }

  function renderMemo() {
    var rows = $('memoRows');
    rows.innerHTML = '';
    var FIELDS = [['shop', '매장·호수', 'text', '예: 싸이거 2F A-12호'], ['item', '품목·모델', 'text', '예: LED 스트립 5m'], ['qty', '수량', 'number', '1'], ['price', '단가(CNY)', 'number', '0'], ['note', '메모', 'text', '교환 조건·색상 등']];
    for (var i = 0; i < MEMO_ROWS; i++) {
      var row = document.createElement('div');
      row.className = 'memo-row';
      row.setAttribute('data-row', String(i));
      var idx = document.createElement('span');
      idx.className = 'm-idx';
      idx.textContent = '매장 ' + (i + 1);
      row.appendChild(idx);
      FIELDS.forEach(function (fd) {
        var key = fd[0], labelText = fd[1], type = fd[2], ph = fd[3];
        var box = document.createElement('div');
        box.className = 'fld';
        var id = 'memo-' + i + '-' + key;
        var label = document.createElement('label');
        label.setAttribute('for', id);
        label.textContent = labelText;
        var input = document.createElement('input');
        input.id = id;
        input.type = type;
        if (type === 'number') { input.inputMode = key === 'qty' ? 'numeric' : 'decimal'; input.min = key === 'qty' ? '1' : '0'; input.step = key === 'qty' ? '1' : '0.01'; }
        input.placeholder = ph;
        input.setAttribute('data-memo', key);
        input.setAttribute('data-i', String(i));
        input.value = data.memo[i][key] || '';
        box.appendChild(label);
        box.appendChild(input);
        row.appendChild(box);
      });
      rows.appendChild(row);
    }
    updateMemoTotal();
  }

  function memoTotalCny() {
    var total = 0;
    for (var i = 0; i < data.memo.length; i++) {
      var p = parseFloat(data.memo[i].price);
      var q = parseFloat(data.memo[i].qty);
      if (!isFinite(q) || q <= 0) q = 1;
      if (isFinite(p) && p > 0) total += p * q;
    }
    return total;
  }
  function updateMemoTotal() {
    var cny = memoTotalCny();
    var rate = safeRate();
    var el = $('memoTotal');
    el.innerHTML = '합계 <span>' + fmtCny(cny) + '위안 · 약 ' + fmtKrw(cny * rate) + '</span>';
  }

  function initMemo() {
    $('memoRows').addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !t.getAttribute || !t.getAttribute('data-memo')) return;
      var i = parseInt(t.getAttribute('data-i'), 10);
      var key = t.getAttribute('data-memo');
      if (!data.memo[i]) data.memo[i] = { shop: '', item: '', qty: '', price: '', note: '' };
      data.memo[i][key] = t.value;
      saveData();
      updateMemoTotal();
      setSaveState('저장됨');
    });
    $('memoReset').addEventListener('click', function () {
      var any = data.memo.some(function (r) { return r.shop || r.item || r.qty || r.price || r.note; });
      if (!any) return;
      if (!window.confirm('매장별 견적 메모를 모두 비울까요?')) return;
      data.memo = defaultMemo();
      saveData();
      renderMemo();
      setSaveState('비움');
    });
  }

  /* ── 환율 계산기 · 협상 목표가 ────────────────────── */
  function renderMoney() {
    var cny = Number(data.cny); if (!isFinite(cny) || cny < 0) cny = 0;
    var qty = Number(data.qty); if (!isFinite(qty) || qty < 1) qty = 1;
    var rate = safeRate();
    var totalCny = cny * qty;
    $('resMain').textContent = rate > 0 ? fmtKrw(totalCny * rate) : '환율을 확인하세요';
    $('resSub').textContent = rate > 0
      ? fmtCny(cny) + ' CNY × ' + nf.format(qty) + '개 = ' + fmtCny(totalCny) + '위안 · 1,000원 ≈ ' + (1000 / rate).toFixed(2) + '위안'
      : '참고 환율을 1 이상으로 넣어 주세요.';

    var neg = $('negList');
    neg.innerHTML = '';
    [10, 20, 30].forEach(function (pct) {
      var unit = cny * (1 - pct / 100);
      var tot = unit * qty;
      var row = document.createElement('div');
      row.className = 'neg-row';
      var k = document.createElement('span');
      k.className = 'neg-k';
      k.textContent = '−' + pct + '% 목표가';
      var v = document.createElement('span');
      v.className = 'neg-v';
      v.textContent = fmtCny(unit) + ' CNY/개 · 합 ' + fmtCny(tot) + '위안 ';
      var span = document.createElement('span');
      span.textContent = rate > 0 ? '(' + fmtKrw(tot * rate) + ')' : '';
      v.appendChild(span);
      row.appendChild(k);
      row.appendChild(v);
      neg.appendChild(row);
    });
  }

  function syncMoneyInputs() {
    $('cnyInput').value = String(data.cny);
    $('qtyInput').value = String(data.qty);
    $('rateInput').value = String(data.rate);
  }

  function initMoney() {
    $('cnyInput').addEventListener('input', function () {
      var v = parseFloat(this.value); data.cny = isFinite(v) && v >= 0 ? v : 0; saveData(); renderMoney();
    });
    $('qtyInput').addEventListener('input', function () {
      var v = parseFloat(this.value); data.qty = isFinite(v) && v >= 1 ? Math.floor(v) : 1; saveData(); renderMoney();
      updateMemoTotal();
    });
    $('rateInput').addEventListener('input', function () {
      var v = parseFloat(this.value); if (isFinite(v) && v > 0) { data.rate = v; saveData(); renderMoney(); updateMemoTotal(); }
    });
    $('negMemo').addEventListener('input', function () {
      data.negMemo = this.value; saveData();
      var el = $('negSaveState');
      el.textContent = '저장됨';
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { el.textContent = ''; }, 2200);
    });
  }

  /* ── 시작 ─────────────────────────────────────────── */
  function init() {
    initTabs();
    initMap();
    initFind();
    initPhrases();
    initChecks();
    initMemo();
    initMoney();

    renderPhrases();
    renderChecks();
    renderMemo();
    syncMoneyInputs();
    if (data.negMemo) $('negMemo').value = data.negMemo;
    renderMoney();

    selectBuilding(state.building, state.floor);
    renderCourse();
    renderFind('');
    setTab('map');

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) { /* 등록 실패는 앱 동작에 영향 없음 */ }
    }
  }

  window.HuaqiangbeiMap = {
    STORE_KEY: STORE_KEY,
    BUILDINGS: BUILDINGS,
    COURSES: COURSES,
    PHRASES: PHRASES,
    CHECKS: CHECKS,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    getData: function () { return JSON.parse(JSON.stringify(data)); },
    selectBuilding: selectBuilding,
    setCourse: setCourse,
    setTab: setTab,
    findItems: findItems,
    openPhrase: openPhrase,
    closePhrase: closePhrase
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
