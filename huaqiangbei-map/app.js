/* 화창베이 소싱 맵 (Huaqiangbei Map) — 앱 로직 · v1.2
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

  /* ── 연락처 디렉터리 데이터 (v1.1 · 2027-01-01 확인) ───── */
  var CONTACT_DATA = {
  "checked": "2027-01-01",
  "mallContacts": [
    {
      "b": "seg",
      "title": "싸이거 전자시장 · 赛格集团",
      "sub": "赛格电子市场 (赛格广场)",
      "badge": "공식 대표",
      "src": "赛格集团 공식 홈페이지 — 联系我们",
      "url": "https://www.seg.com.cn/seg/seg-contact/index.html",
      "items": [
        {
          "t": "tel",
          "label": "대표 전화",
          "v": "+86-755-83768999"
        },
        {
          "t": "tel",
          "label": "팩스",
          "v": "+86-755-83768657"
        },
        {
          "t": "email",
          "label": "이메일",
          "v": "seg@seg.com.cn"
        },
        {
          "t": "text",
          "label": "주소",
          "v": "中国 广东省 深圳市 华强北路02号 赛格广场 61-62楼"
        }
      ],
      "note": "赛格电子市场(싸이거 전자시장)은 赛格广场(华强北路1002号)에 있습니다. 위 번호·메일은 赛格集团 본사 대표 연락처입니다."
    },
    {
      "b": "hq",
      "title": "화창전자세계 · 华强电子世界",
      "sub": "深圳华强电子世界管理有限公司 외",
      "badge": "공식 대표",
      "src": "深圳华强实业(000062) 공식 홈페이지 — 投资企业",
      "url": "https://www.szhq000062.com/index.php?file=investmentcompanies",
      "items": [
        {
          "t": "tel",
          "label": "深圳华强电子世界管理有限公司 (二店 3楼)",
          "v": "0755-83698888"
        },
        {
          "t": "tel",
          "label": "深圳华强电子网集团 (hqew.com 운영)",
          "v": "0755-25316524"
        },
        {
          "t": "tel",
          "label": "深圳华强电子交易网络",
          "v": "0755-83796108"
        },
        {
          "t": "text",
          "label": "주소",
          "v": "深圳市福田区 华强北路 华强电子世界 二店 3楼"
        }
      ],
      "note": "상장 모회사 深圳华强实业가 공개한 투자기업 목록의 번호입니다. 화창전자세계 본관(1~3동·2호점) 지역입니다."
    },
    {
      "b": "hq",
      "title": "화창전자세계 — 과거·제3자 디렉터리 번호",
      "sub": "一店·二店 매장 안내",
      "badge": "비공식 디렉터리",
      "src": "ZOL 중관촌온라인 — 华强电子世界深圳一店/二店",
      "url": "https://mall.zol.com.cn/market_344.html",
      "items": [
        {
          "t": "tel",
          "label": "一店 총기",
          "v": "0755-82579888"
        },
        {
          "t": "tel",
          "label": "一店 고객센터",
          "v": "0755-83759225"
        },
        {
          "t": "tel",
          "label": "二店 문의",
          "v": "0755-82532015"
        }
      ],
      "note": "제3자 IT 매장 디렉터리에 등록된 번호입니다. 최신 번호는 공식 관리사무소(0755-83698888)로 확인하는 편이 안전합니다."
    },
    {
      "b": "yw",
      "title": "위안왕 디지털광장 · 远望数码商城",
      "sub": "공개된 대표 번호 없음 — 제3자 디렉터리 등록 번호",
      "badge": "비공식 디렉터리",
      "src": "新北旅遊網 — 远望数码商城 (2026-01 갱신)",
      "url": "https://www.sgpabj.com/bendi/6777684.html",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83998995"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-83998996"
        }
      ],
      "note": "远望数码城 공식 홈페이지·공식 대표번호는 확인하지 못했습니다. 위 번호는 제3자 등록 정보이고, 2017년 기업 등록에는 0755-83998881(시장관리회사)로 표기되어 있습니다."
    },
    {
      "b": "xdz",
      "title": "현대지창 디지털광장 · 现代之窗数码广场",
      "sub": "공개된 대표 번호 없음 — 건물 내 赛博数码广场 과거 번호",
      "badge": "비공식 디렉터리",
      "src": "ZOL 중관촌온라인 — 赛博数码广场深圳华强北店",
      "url": "https://mall.zol.com.cn/market_148.html",
      "items": [
        {
          "t": "tel",
          "label": "赛博数码广场(과거 등록)",
          "v": "0755-61355566"
        }
      ],
      "note": "现代之窗数码广场의 운영사·공식 대표번호는 공개 자료에서 확인하지 못했습니다. 赛博数码广场은 现代之窗 빌딩군(华强北路1050~1080号) 안에 있던 매장으로, 위 번호는 과거 디렉터리 등록값입니다."
    },
    {
      "b": "ht",
      "title": "후이퉁 통신시장 · 룽성 부품전문시장",
      "sub": "汇通通讯市场 · 龙胜配件城",
      "badge": "비공식 디렉터리",
      "src": "查号吧 — 深圳市龙胜配件城 (2024-01)",
      "url": "https://www.chahaoba.com/0755-82778888",
      "items": [
        {
          "t": "tel",
          "label": "龙胜配件城 (과거 등록)",
          "v": "0755-82778888"
        },
        {
          "t": "text",
          "label": "주소",
          "v": "汇通: 华强北路1022号 · 龙胜配件城: 华发北路5号"
        }
      ],
      "note": "龙胜配件城 번호는 전화번호 조회사이트 등록값입니다. 汇通通讯市场은 공개된 대표 전화번호를 확인하지 못했습니다."
    }
  ],
  "stores": [
    {
      "name": "福田区华强电子世界店",
      "desc": "时空壶(Timekettle) AI 번역 이어폰 — 화창전자세계 2호점 2F",
      "cat": "ai",
      "b": "hq",
      "loc": "华强电子世界 深圳二店 2F Q2C210",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "18676742913"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "华强电子世界深圳一店",
      "desc": "时空壶 AI 번역 이어폰 — 화창전자세계 1호점 1F",
      "cat": "ai",
      "b": "hq",
      "loc": "华强电子世界 深圳一店 7号门 1F 21C002A-B-C",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "15013639065"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "时空壶授权专卖店",
      "desc": "时空壶 AI 번역 이어폰 — 화창전자세계 1호점 1F 임대 매장",
      "cat": "ai",
      "b": "hq",
      "loc": "华强电子世界 深圳一店 1F 临街 21F005",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "18681543484"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "时空壶授权形象1店",
      "desc": "时空壶 AI 번역 이어폰 — 화창전자세계 2호점 3F",
      "cat": "ai",
      "b": "hq",
      "loc": "华强电子世界 深圳二店 3F H30158",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "15815137131"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "燕语科技华强北店",
      "desc": "时空壶 위탁 판매점 — 화창전자세계 2호점 2F",
      "cat": "ai",
      "b": "hq",
      "loc": "华强电子世界 深圳二店 2F H2C037",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13421843359"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "时空壶授权形象2店",
      "desc": "时空壶 AI 번역 이어폰 — 쌍이거 캉러 통신시장",
      "cat": "ai",
      "b": "seg",
      "loc": "华强康乐通讯市场 1A15",
      "items": [],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": "공식 목록에 전화번호가 표기되지 않은 매장입니다."
    },
    {
      "name": "华强赛格广场店",
      "desc": "时空壶 AI 번역 이어폰 — 싸이거 광장 3F",
      "cat": "ai",
      "b": "seg",
      "loc": "赛格广场 3F 3B83",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13723766067"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "悦鑫宇1店",
      "desc": "时空壶 AI 번역 이어폰 — 위안왕 디지털몰 2F",
      "cat": "ai",
      "b": "yw",
      "loc": "远望数码城 2F B2001",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13416933600"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "悦鑫宇2店",
      "desc": "时空壶 AI 번역 이어폰 — 싸이거 전자시장 2F",
      "cat": "ai",
      "b": "seg",
      "loc": "赛格电子市场 2F H2050",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "19068039083"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "悦鑫宇3店",
      "desc": "时空壶 AI 번역 이어폰 — 신화창전자세계 2F",
      "cat": "ai",
      "b": "hq",
      "loc": "新华强电子世界 2F Q2C208",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13510177283"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "悦鑫宇4店",
      "desc": "时空壶 AI 번역 이어폰 — 싸이거 전자시장 2F",
      "cat": "ai",
      "b": "seg",
      "loc": "赛格电子市场 2F 2112",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13416933600"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "顺电 华强北店",
      "desc": "순뎬(Sundan) 가전·디지털 매장 — 3F 이어폰 코너 (时空壶 판매점)",
      "cat": "ai",
      "b": "near",
      "loc": "华强北路上步工业区 103栋 3F 耳机区域",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "18681581958"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "福田区赛格科技园2栋店",
      "desc": "赛格科技园 苹果专卖店 — 时空壶 판매점",
      "cat": "ai",
      "b": "near",
      "loc": "赛格科技园 2栋 1A13 苹果专卖店",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82703035"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": ""
    },
    {
      "name": "全球人工智能应用场景中心",
      "desc": "华强北 AI 체험·판매 센터 — 时空壶 판매점",
      "cat": "ai",
      "b": "near",
      "loc": "深圳市福田区华强北 全球人工智能应用中心",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13469424968"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "时空壶 공식 홈페이지 — 门店信息",
      "url": "https://cn.timekettle.co/pages/stores",
      "note": "공식 목록의 주소가 간략히만 표기되어 있습니다."
    },
    {
      "name": "深圳华强电子世界授权体验店",
      "desc": "DJI 대疆 공식 체험 매장 — 화창광장 B座 1F",
      "cat": "drone",
      "b": "hq",
      "loc": "华强北路 1019号 华强广场 B座 1层",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "18938637079"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-23605989"
        },
        {
          "t": "email",
          "label": "이메일",
          "v": "1326109455@qq.com"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "DJI Store Where To Buy — Retail Stores (Asia)",
      "url": "https://store.dji.com/mc/pages/where-to-buy-retail-stores?from=site-nav&set_region=MC",
      "note": ""
    },
    {
      "name": "深圳影客华强北照材店",
      "desc": "DJI 대疆 촬영장비 판매점 — 신화창 2호점 3F",
      "cat": "drone",
      "b": "hq",
      "loc": "华强北 新华强电子二店 3F Q3B202",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13631630571"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "DJI Store Where To Buy — Retail Stores (Asia)",
      "url": "https://store.dji.com/mc/pages/where-to-buy-retail-stores?from=site-nav&set_region=MC",
      "note": ""
    },
    {
      "name": "深圳深鸿华强电子世界照材售点",
      "desc": "深鸿数码 — DJI SIS숍 · 니콘·캐논·소니·후지 공인 매장 (화창전자세계 2호점 3F)",
      "cat": "drone",
      "b": "hq",
      "loc": "华强北路 华强电子世界二店 3F H3B066",
      "items": [
        {
          "t": "tel",
          "label": "전화 (니콘·캐논 매장)",
          "v": "0755-83236598"
        },
        {
          "t": "tel",
          "label": "전화 (DJI SIS)",
          "v": "0755-82564001"
        },
        {
          "t": "tel",
          "label": "휴대폰·위챗",
          "v": "13510258009"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "니콘 중국 공식 대리점 목록 + DJI Where To Buy",
      "url": "https://www.nikon.com.cn/sc_CN/where_to_buy/dealers.page",
      "note": "니콘 공식 목록 번호 0755-83236598·15986638858·13510258009, DJI 공식 목록 번호 0755-82564001·13510258009."
    },
    {
      "name": "深圳优胜达华强北路照材店",
      "desc": "DJI 대疆 촬영장비 판매점 — 赛格科技园 2동 1F",
      "cat": "drone",
      "b": "near",
      "loc": "华强北路 赛格科技园二栋 1F 1A3",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13602540538"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "DJI Store Where To Buy — Retail Stores (Asia)",
      "url": "https://store.dji.com/mc/pages/where-to-buy-retail-stores?from=site-nav&set_region=MC",
      "note": ""
    },
    {
      "name": "深圳中航城授权体验店",
      "desc": "DJI 대疆 공식 체험 매장 — 中航城君尚购物中心 (화창베이 인근)",
      "cat": "drone",
      "b": "near",
      "loc": "中航路1号 中航城君尚购物中心 B区 L125",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13346438831"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "DJI Store Where To Buy — Retail Stores (Asia)",
      "url": "https://store.dji.com/mc/pages/where-to-buy-retail-stores?from=site-nav&set_region=MC",
      "note": ""
    },
    {
      "name": "深圳泽艺达 (泽艺达摄影器材)",
      "desc": "니콘 초우수대리점 · 캐논 골드숍 · DJI SIS — 화창전자세계 2호점 2F",
      "cat": "drone",
      "b": "hq",
      "loc": "华强北路 华强电子世界二店 2F HQ022",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13510151359"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82798566"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "니콘 중국 공식 대리점 목록",
      "url": "https://www.nikon.com.cn/sc_CN/where_to_buy/dealers.page",
      "note": "니콘 공식 목록에 【超典范店】으로 등재. DJI SIS점(泽艺达)으로도 등재되어 있습니다."
    },
    {
      "name": "深圳胜达",
      "desc": "니콘 【示范店】 — 赛格科技工业园 2동 1F",
      "cat": "drone",
      "b": "near",
      "loc": "华强北路 赛格科技工业园 2栋 1F 1A3号",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13631699528"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83769173"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "니콘 중국 공식 대리점 목록",
      "url": "https://www.nikon.com.cn/sc_CN/where_to_buy/dealers.page",
      "note": ""
    },
    {
      "name": "E家数码行 (现代之窗数码广场店)",
      "desc": "중고 카메라·CCD 매장 — 현대지창 2F \"E家\" (안내 글 다수)",
      "cat": "drone",
      "b": "xdz",
      "loc": "华强北 现代之窗 4A02",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "15220196171"
        }
      ],
      "badge": "비공식 디렉터리",
      "src": "114 전화번호 명부(名录集) — 매장 전화",
      "url": "https://114.mingluji.com/name/E%E5%AE%B6%E6%95%B0%E7%A0%81%E8%A1%8C%EF%BC%88%E7%8E%B0%E4%BB%A3%E4%B9%8B%E7%AA%97%E6%95%B0%E7%A0%81%E5%B9%BF%E5%9C%BA%E5%BA%97%EF%BC%89",
      "note": "현대지창 2~3층 CCD 매장으로 여러 방문기에 이름이 오르는 곳입니다. 번호는 공개 전화번호 명부 등록값입니다."
    },
    {
      "name": "XREAL 智能眼镜店",
      "desc": "XREAL 스마트글래스 체험점 — 화창전자세계 1호점 2호관 8번문 1F",
      "cat": "ai",
      "b": "hq",
      "loc": "华强电子世界一店 二号楼8号门 21C020A",
      "items": [],
      "badge": "브랜드 공식 매장",
      "src": "XREAL 공식 홈페이지 — 门店查询",
      "url": "https://www.xreal.com/cn/stores",
      "note": "XREAL 공식 매장 목록에 주소만 공개되어 있습니다(전화 미표기)."
    },
    {
      "name": "有米Umi (赛格通信市场经济大厦)",
      "desc": "AI 스마트글래스·프로젝터 판매점 — 싸이거 통신시장 경제빌딩 1F",
      "cat": "ai",
      "b": "seg",
      "loc": "华强北 赛格通信市场 经济大厦 1F A12",
      "items": [
        {
          "t": "wechat",
          "label": "위챗 ID",
          "v": "18598039635"
        },
        {
          "t": "wechat",
          "label": "위챗 ID 2",
          "v": "16624650393"
        }
      ],
      "badge": "비공식 디렉터리",
      "src": "유튜브 영상 소개(위챗·주소 표기, 2025-11)",
      "url": "https://www.youtube.com/watch?v=Xn3jO2w-5dg",
      "note": "영상 설명란에 공개된 위챗·매장 주소입니다. 방문 전 위챗으로 영업 여부를 확인하세요."
    },
    {
      "name": "华为授权体验店 (华强北远望数码商城)",
      "desc": "화웨이 공식 체험점 — 위안왕 디지털몰 1F",
      "cat": "phone",
      "b": "yw",
      "loc": "华强路 1003号 远望数码商城 1层",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83203824"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "18924620568"
        },
        {
          "t": "tel",
          "label": "대리점(世纪华腾) 번호",
          "v": "15140095553"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "深圳本地宝·立修网 매장 정보 + 2024 선전시 소비전자 보조금 매장 명단",
      "url": "https://rqli.com/store/13143.html",
      "note": "2020년 등록 정보에는 \"휴점 의심\" 표시가 있으나 2024년 선전시 정부 매장 명단에 매장·번호가 올라 있습니다."
    },
    {
      "name": "华为授权体验店 (华强电子广场)",
      "desc": "화웨이 공식 체험점 — 신화창전자세계 H1C048",
      "cat": "phone",
      "b": "hq",
      "loc": "华强北路 新华强广场电子世界 H1C048",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-23919190"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "18124799099"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "世纪华腾 체험점(화웨이 공식 대리점) 공식 홈페이지",
      "url": "https://www.1teng.com.cn/stores/315",
      "note": "2022년 리뉴얼 오픈 안내 기준 번호입니다."
    },
    {
      "name": "小米之家 华强北赛格广场专卖店",
      "desc": "샤오미 공식 위탁 매장 — 赛格科技园 4동 1F",
      "cat": "phone",
      "b": "near",
      "loc": "华强北街道 赛格科技园4栋 振兴路142-1号 (华新역 B출구)",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "18924673390"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "立修网 매장 정보 (2026-12-22 정보 확인)",
      "url": "https://rqli.com/store/51468.html",
      "note": ""
    },
    {
      "name": "小米授权服务中心 SJ深圳三瑞",
      "desc": "샤오미 공식 수리 센터 — 广博现代之窗大厦 A座 8F",
      "cat": "phone",
      "b": "xdz",
      "loc": "华强北路 广博现代之窗大厦 A座 8楼 8G",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "18127075682"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "立修网 샤오미 공식售后 목록",
      "url": "https://rqli.com/store/p21c83b2857/",
      "note": ""
    },
    {
      "name": "JinTu Phones 锦图手机",
      "desc": "아이폰·삼성·화웨이·샤오미 등 신품 스마트폰 — 위안왕 1F",
      "cat": "phone",
      "b": "yw",
      "loc": "远望数码城 1F B1-478",
      "items": [
        {
          "t": "wechat",
          "label": "위챗 ID",
          "v": "13148814333"
        }
      ],
      "badge": "비공식 디렉터리",
      "src": "yuanwangdigitalmall.com — 업체 소개 페이지 (제3자 운영 사이트)",
      "url": "https://yuanwangdigitalmall.com/jintu-b1-478",
      "note": "远望数码城 공식 홈페이지가 아닌 제3자 디렉터리 사이트에 공개된 번호입니다. 주문 전 위챗으로 확인하세요."
    },
    {
      "name": "腾远科技 Tengyuan Technology",
      "desc": "신품·중고 스마트폰 (13년 경력) — 위안왕 1F",
      "cat": "phone",
      "b": "yw",
      "loc": "远望数码城 1F B1-559",
      "items": [
        {
          "t": "wechat",
          "label": "위챗 ID",
          "v": "13434930431"
        }
      ],
      "badge": "비공식 디렉터리",
      "src": "yuanwangdigitalmall.com — 업체 소개 페이지 (제3자 운영 사이트)",
      "url": "https://yuanwangdigitalmall.com/store-b1-559",
      "note": "제3자 디렉터리 사이트에 공개된 번호입니다."
    },
    {
      "name": "DJI Enterprise Dealer (远望数码城)",
      "desc": "DJI 기업용 드론(Matrice 4T·M300 RTK·M30T 등) — 위안왕 내 DJI 엔터프라이즈 딜러",
      "cat": "drone",
      "b": "yw",
      "loc": "远望数码城 5F+ (사이트 설명 기준)",
      "items": [
        {
          "t": "wechat",
          "label": "위챗 ID",
          "v": "18320584337"
        },
        {
          "t": "whatsapp",
          "label": "WhatsApp",
          "v": "+852 9686 3050"
        }
      ],
      "badge": "비공식 디렉터리",
      "src": "yuanwangdigitalmall.com — DJI 딜러 페이지 (제3자 운영 사이트)",
      "url": "https://yuanwangdigitalmall.com/dji/",
      "note": "제3자 디렉터리 사이트 기준입니다. 远望数码城 공식 확인은 아닙니다."
    },
    {
      "name": "鑫河数据存储技术 (深圳)",
      "desc": "UGREEN 绿联 NAS 공식 딜러 — 华强北 群星广场 A座",
      "cat": "parts",
      "b": "near",
      "loc": "福田区华强北 群星广场 A座 2110",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82565493"
        }
      ],
      "badge": "브랜드 공식 매장",
      "src": "绿联(UGREEN) 공식 홈페이지 — 广东绿联NAS线下经销门店",
      "url": "https://www.lulian.cn/about/guangdXXMD.html",
      "note": ""
    },
    {
      "name": "深圳市科鸿特科技有限公司",
      "desc": "PC 부품(메모리·SSD·그래픽카드·주변기기) — 싸이거 광장 6F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 6楼 6613",
      "items": [
        {
          "t": "tel",
          "label": "전화·위챗",
          "v": "15622839972"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "107396235"
        },
        {
          "t": "email",
          "label": "이메일",
          "v": "107396235@qq.com"
        }
      ],
      "badge": "업체 공개 자료",
      "src": "科鸿特科技 자사 홈페이지 안내 글",
      "url": "https://khot.cn/news/601.html",
      "note": ""
    },
    {
      "name": "深圳市佳仕达科技有限公司",
      "desc": "전원IC·다이오드·MOS·제너 — 화창전자세계 3호관 1F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界3号楼 1F 31C092",
      "items": [
        {
          "t": "tel",
          "label": "전화(张先生)",
          "v": "0755-82807893"
        },
        {
          "t": "tel",
          "label": "담당 张先生",
          "v": "13714049498"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "821214969"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 공급업체 목록 (gys.hqew.com)",
      "url": "http://jsddz.hqew.com",
      "note": ""
    },
    {
      "name": "深圳市福田区越升电子商行",
      "desc": "IC·전원IC·TVS·로직IC·메모리 — 화창전자세계 3호관 5F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界3号楼 5F 35C017",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13691902428"
        },
        {
          "t": "tel",
          "label": "담당 林先生",
          "v": "13501562477"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "365857983"
        },
        {
          "t": "qq",
          "label": "QQ 2",
          "v": "65284019"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 공급업체 목록 (gys.hqew.com)",
      "url": "http://ys-icnet.hqew.com",
      "note": ""
    },
    {
      "name": "深圳市福田区华德丰电子商行",
      "desc": "SMD 크리스털·MOS·三极管 — 화창전자세계 2호관 2F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界2号楼 2F 22C046B",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83291433"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "694043903"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 공급업체 목록 (gys.hqew.com)",
      "url": "http://hdf.hqew.com",
      "note": ""
    },
    {
      "name": "深圳市美泰微科技有限公司",
      "desc": "로직IC·광커플러·메모리·연산·전원IC — 화창광장 B座",
      "cat": "parts",
      "b": "hq",
      "loc": "华强广场 B座 16C (구 华强21C108)",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83291528"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-83291928"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "1426171063"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 공급업체 목록 (gys.hqew.com)",
      "url": "http://21c108.hqew.com",
      "note": ""
    },
    {
      "name": "深圳市好齐全电子有限公司",
      "desc": "제너·三极管·쇼트키·전원IC — 신화창광장 2F",
      "cat": "parts",
      "b": "hq",
      "loc": "新华强广场 2F Q2C241",
      "items": [
        {
          "t": "tel",
          "label": "전화(张先生)",
          "v": "0755-82553594"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2851806621"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 复合三极管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011006.html",
      "note": ""
    },
    {
      "name": "深圳市恒泰电子商行",
      "desc": "제너·三极管·쇼트키·TVS·전원IC — 신화창광장 4F",
      "cat": "parts",
      "b": "hq",
      "loc": "新华强广场 Q区 4F Q4C020",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82709499"
        },
        {
          "t": "wechat",
          "label": "위챗 ID",
          "v": "15818598086"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004338245"
        },
        {
          "t": "qq",
          "label": "QQ 2",
          "v": "1345193000"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 复合三极管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011006.html",
      "note": ""
    },
    {
      "name": "纳美星科技有限公司",
      "desc": "三极管·제너·전원IC·로직IC — 화창전자세계 2호관 6F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界2号楼 6F 26C061",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83013338"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2853955824"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 复合三极管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011006.html",
      "note": ""
    },
    {
      "name": "深圳市越洋伟业电子有限公司",
      "desc": "필름·안전·탄탈·세라믹 커패시터 — 화창전자세계 2호점 6F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界二店 6F (电子总部) H6E113-115",
      "items": [
        {
          "t": "tel",
          "label": "전화(范小姐)",
          "v": "0755-83383380"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2355803620"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 陶瓷电容 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010060034.html",
      "note": ""
    },
    {
      "name": "深圳市潮源盛科技有限公司",
      "desc": "탄탈·SMD 커패시터·슈퍼커패시터 — 화창전자세계 3호관",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界3号楼 32C165",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83999303"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-88606614"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004407988"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 陶瓷电容 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010060034.html",
      "note": ""
    },
    {
      "name": "深圳市金奇林科技有限公司",
      "desc": "SMD 커패시터·인덕터·페라이트 비드 — 화창전자세계 1F 매장",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界 Q1C107-108",
      "items": [
        {
          "t": "tel",
          "label": "전화(郑先生)",
          "v": "0755-82564748"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2881778074"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 陶瓷电容 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010060034.html",
      "note": ""
    },
    {
      "name": "深圳市民德科技有限公司",
      "desc": "SMD 커패시터·인덕터·비드 — 신화창전자세계 2호점",
      "cat": "parts",
      "b": "hq",
      "loc": "新华强电子世界二店 Q1C089-090",
      "items": [
        {
          "t": "tel",
          "label": "전화(罗先生·王小姐)",
          "v": "0755-82738243"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004027048"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 陶瓷电容 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010060034.html",
      "note": ""
    },
    {
      "name": "深圳市源芯微科技有限公司",
      "desc": "연산·전원·변환기·인터페이스·RF IC — 신화창전자세계 6F",
      "cat": "parts",
      "b": "hq",
      "loc": "新华强电子世界 6F Q6E1039",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-23485855"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004478705"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 射频IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001014.html",
      "note": ""
    },
    {
      "name": "深圳市亿鹏科技有限公司",
      "desc": "저장IC·EMMC·DDR·RF IC — 신화창전자세계 6F",
      "cat": "parts",
      "b": "hq",
      "loc": "新华强电子世界 6F 电子总部 Q6E1062-1065",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83957005"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2885566307"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 射频IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001014.html",
      "note": ""
    },
    {
      "name": "深圳市新恒洲电子有限公司",
      "desc": "전원IC·제너·연산·三极管 — 화창광장 6F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强广场 6F Q6E1047A-1048A",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-88834448"
        },
        {
          "t": "qq",
          "label": "기업 QQ",
          "v": "800822033"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 电源IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001004.html",
      "note": ""
    },
    {
      "name": "深圳市辉盛达电子科技有限公司",
      "desc": "연산·로직IC·SMD 커패시터·전원IC — 화창전자세계 3호관 2F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界3号楼 2F 32C203-204",
      "items": [
        {
          "t": "tel",
          "label": "전화(朱先生)",
          "v": "0755-83283332"
        },
        {
          "t": "tel",
          "label": "담당 朱先生",
          "v": "13434734222"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3003767535"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 电源IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001004.html",
      "note": ""
    },
    {
      "name": "深圳市嘉能通电子有限公司",
      "desc": "IC·32位MCU·스위치IC·전원IC·드라이버IC — 화창전자세계 2호관 2F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界二号楼 2F 22C095",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82798771"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "13266557799"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2881952936"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 32位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431003.html",
      "note": ""
    },
    {
      "name": "深圳凯达微科技有限公司",
      "desc": "전원IC·드라이버IC·32位MCU·三极管 — 신화창광장 6F",
      "cat": "parts",
      "b": "hq",
      "loc": "新华强广场 6F Q6E1038",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82812005"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-83222884"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2853122973"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 32位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431003.html",
      "note": ""
    },
    {
      "name": "深圳市成凯电子有限公司",
      "desc": "FPC·보드투보드·휴대폰 커넥터·헤더 — 화창전자세계 2호관 1F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界2号楼 1F 21C139",
      "items": [
        {
          "t": "tel",
          "label": "담당 朱小姐",
          "v": "13417484527"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "17520472724"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004259838"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 电源连接器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010230022.html",
      "note": ""
    },
    {
      "name": "深圳市福田区新开泰五金商行",
      "desc": "터미널·커넥터·USB·전원 커넥터 — 화창전자세계 1호점 1F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界一店 1F 31C223S",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82921402"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "381773374"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 电源连接器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010230022.html",
      "note": ""
    },
    {
      "name": "深圳市鑫盛微科技有限公司",
      "desc": "三极管·IC·MOS·제너·쇼트키 — 화창광장 C座",
      "cat": "parts",
      "b": "hq",
      "loc": "华强广场 C座 14J (실체: 华强电子世界2号楼)",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82774785"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-82814453"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2885775924"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 复合三极管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011006.html",
      "note": ""
    },
    {
      "name": "深圳市硅源微电子科技有限公司",
      "desc": "전원IC·DC/DC·연산·로직·통신 인터페이스IC — 화창광장 A座 5F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强北1019号 华强广场 A座 5F 5A33",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83256640"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "17722633260"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2853893952"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 复合三极管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011006.html",
      "note": ""
    },
    {
      "name": "深圳市志睿达科技有限公司",
      "desc": "三极管·MOS·제너·저전압MOS·쇼트키 — 화창광장 4F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强广场 4F Q4C021",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83986238"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-83980125"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3003436417"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 复合三极管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011006.html",
      "note": ""
    },
    {
      "name": "深圳市福田区溢达威电子经营部",
      "desc": "산업용 부품·8비트 MCU·메모리·전원IC·저장IC — 화창광장 A座",
      "cat": "parts",
      "b": "hq",
      "loc": "华强广场 A座 5A08",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83013997"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-83047637"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "13960307"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 16位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431002.html",
      "note": ""
    },
    {
      "name": "深圳市广汇纳电子科技有限公司",
      "desc": "MCU·전원IC·三极管·스위치 다이오드·드라이버IC — 화창광장 C座",
      "cat": "parts",
      "b": "hq",
      "loc": "中航路 华强广场 C座 22K",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82799354"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "13265565184"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004449763"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 16位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431002.html",
      "note": ""
    },
    {
      "name": "深圳市大华微电科技有限公司",
      "desc": "MOS·IC·MCU 모니터링 칩·저장IC·드라이버IC — 신화창전자세계",
      "cat": "parts",
      "b": "hq",
      "loc": "新华强电子世界 (사무실: 深纺C座 6F 605-606)",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83758683"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-82737402"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3007356429"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 16位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431002.html",
      "note": ""
    },
    {
      "name": "深圳市应美盛电子技术有限公司",
      "desc": "운동·위치 센서(지자기 3·6·9축·자이로)·IC — 화창전자세계 3호관 5F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界3号楼 5F 35C116 (실체 1호관 3F 13C017)",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83213378"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 运动与定位传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150033.html",
      "note": ""
    },
    {
      "name": "深圳市纳敏实业有限公司",
      "desc": "NTC 서미스터·포토레지스터·온습도 센서 — 화창전자세계 3호관 1F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界3号楼 1F 31C198S (실체 2호관 1F 21C020S)",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-23917022"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 温湿度传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150015.html",
      "note": ""
    },
    {
      "name": "深圳市喜耀扬科技有限公司",
      "desc": "IC·안전 커패시터·아이솔레이터·온습도 센서·전원IC — 화창전자세계 2호관 3F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界2号楼 3F 23C093",
      "items": [
        {
          "t": "tel",
          "label": "전화(王小姐)",
          "v": "0755-23610323"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 温湿度传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150015.html",
      "note": ""
    },
    {
      "name": "深圳市超亿光电子有限公司",
      "desc": "LED·광전·적외선·광민 센서 — 신화창광장 LED거래센터 5F",
      "cat": "parts",
      "b": "hq",
      "loc": "新华强广场 LED交易中心 5F Q5C095",
      "items": [
        {
          "t": "tel",
          "label": "전화(적외선)",
          "v": "0755-82557200"
        },
        {
          "t": "tel",
          "label": "전화(LED)",
          "v": "0755-82557959"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 光电、光敏传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150006.html",
      "note": ""
    },
    {
      "name": "深圳市春日光电科技有限公司",
      "desc": "광전·광민 센서·포토 스위치·전원IC·적외선 수신 — 화창전자세계 1호관 3F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界一号楼 3F 13C155",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82711011"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 光电、光敏传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150006.html",
      "note": ""
    },
    {
      "name": "深圳市汉华光耦有限公司",
      "desc": "광커플러·메모리·로직IC·광민 센서 — 신화창 4F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界 新华强4楼 4A18 (华强广场A座4A18)",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82554448"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-83222746"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 光电、光敏传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150006.html",
      "note": ""
    },
    {
      "name": "深圳市茂泰维特电子有限公司",
      "desc": "JFET·DDR·위치 센서·USB·SIM 커넥터 — 화창전자세계 3호점",
      "cat": "parts",
      "b": "hq",
      "loc": "华强电子世界三店 4C045",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83513344"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 位置传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150028.html",
      "note": ""
    },
    {
      "name": "深圳市福田区振业电子商行",
      "desc": "광전·포토 스위치·적외선·광민 센서·고주파 — 화창광장 C동",
      "cat": "parts",
      "b": "hq",
      "loc": "华强广场 C幢 12K",
      "items": [
        {
          "t": "tel",
          "label": "전화(적외선)",
          "v": "0755-83687340"
        },
        {
          "t": "tel",
          "label": "전화(고주파)",
          "v": "0755-82814035"
        },
        {
          "t": "tel",
          "label": "전화 3",
          "v": "0755-82814595"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 光电、光敏传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150006.html",
      "note": ""
    },
    {
      "name": "深圳市宝星微科技有限公司",
      "desc": "IC·전원IC·저장IC·EEPROM — 화창광장 A座 20F",
      "cat": "parts",
      "b": "hq",
      "loc": "华强广场 A座 20F-20G",
      "items": [
        {
          "t": "tel",
          "label": "전화(贝小姐)",
          "v": "0755-83294667"
        },
        {
          "t": "tel",
          "label": "전화(安先生)",
          "v": "0755-82534567"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 存储IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001001.html",
      "note": ""
    },
    {
      "name": "深圳沃科鑫科技有限公司",
      "desc": "로직IC·연산·메모리·MOS·전원IC — 싸이거 광장 1F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 1F 1A089",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83682915"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "313330546"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 复合三极管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011006.html",
      "note": ""
    },
    {
      "name": "深圳市福田区易纳电子商行",
      "desc": "SMD 저항·로직IC·三极管·전원IC — 싸이거 광장 2F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 2F 2803",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83224138"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "455980640"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 16位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431002.html",
      "note": ""
    },
    {
      "name": "深圳市福田区亿森源发电子商行",
      "desc": "탄탈·SMD 커패시터·저항·IC — 싸이거 광장 4F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 4F 4352",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83254062"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "1349898784"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 陶瓷电容 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010060034.html",
      "note": ""
    },
    {
      "name": "深圳市展盛微电子有限公司",
      "desc": "IC·저항·커패시터·파워 인덕터·전원IC — 싸이거 광장 32F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 32F 3210A",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "18566211815"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2880869169"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 陶瓷电容 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010060034.html",
      "note": ""
    },
    {
      "name": "深圳市百立信电子有限公司",
      "desc": "IC·전원IC·RF IC·증폭기 — 싸이거 광장 20F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 20F 2005B (실체 41F 4108)",
      "items": [
        {
          "t": "tel",
          "label": "전화·QQ",
          "v": "15768330570"
        },
        {
          "t": "tel",
          "label": "담당 苏先生",
          "v": "0755-83248603"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3008910921"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 射频IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001014.html",
      "note": ""
    },
    {
      "name": "深圳市鼎芯宏电子有限公司",
      "desc": "IC·DC/DC·전원IC·RF IC·배터리 충전IC — 싸이거 광장 15F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 15F 1505B",
      "items": [
        {
          "t": "tel",
          "label": "담당 李小姐",
          "v": "18988797787"
        },
        {
          "t": "tel",
          "label": "담당 彭R",
          "v": "19515207721"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004078586"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 射频IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001014.html",
      "note": ""
    },
    {
      "name": "深圳市诚博芯科技有限公司",
      "desc": "IC·로직·변환기·연산·RF·통신 인터페이스 — 싸이거 광장 36F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 36F 3608B",
      "items": [
        {
          "t": "tel",
          "label": "전화(陈小姐)",
          "v": "0755-88600081"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3003869327"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 射频IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001014.html",
      "note": ""
    },
    {
      "name": "深圳市睿尚致科技有限公司",
      "desc": "IC·MOS·MCU·전원IC·32位MCU — 싸이거 광장",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 5111B-1",
      "items": [
        {
          "t": "tel",
          "label": "담당 李",
          "v": "13352931969"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2881935215"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 32位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431003.html",
      "note": ""
    },
    {
      "name": "深圳市福田区创新高科电子商行",
      "desc": "저장IC·전원IC·연산·32位MCU — 싸이거 광장",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 4601",
      "items": [
        {
          "t": "tel",
          "label": "전화(谢小姐)",
          "v": "0755-82778150"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "736673047"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 32位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431003.html",
      "note": ""
    },
    {
      "name": "深圳沃铨科技有限公司",
      "desc": "핀헤더·커넥터·하우징·터미널 — 싸이거 광장",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 3306AB",
      "items": [
        {
          "t": "tel",
          "label": "전화(刘楚璇)",
          "v": "0755-88377645"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3955023141"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 电源连接器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010230022.html",
      "note": ""
    },
    {
      "name": "深圳洲发电子科技有限公司",
      "desc": "연산·RF·변환기·전원IC·메모리 — 싸이거 광장 64F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 64F 6458",
      "items": [
        {
          "t": "tel",
          "label": "전화(릴레이)",
          "v": "0755-82785683"
        },
        {
          "t": "tel",
          "label": "전화(MCU)",
          "v": "18665989948"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 射频IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001014.html",
      "note": ""
    },
    {
      "name": "惠芯易购（深圳）科技有限公司",
      "desc": "IC·홀·전류/전압 센서·운동/위치 센서 — 싸이거 광장 59F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 5904A-5904B",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82703001"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 运动与定位传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150033.html",
      "note": ""
    },
    {
      "name": "深圳市霍尔芯自动化有限公司",
      "desc": "홀·전류/전압 센서·자기 센서·홀 스위치 — 싸이거 광장 69F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 69F 6902",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82501701"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "13316818032"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 位置传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150028.html",
      "note": ""
    },
    {
      "name": "深圳市易佳杰电子科技有限公司",
      "desc": "압력·가스·홀·전류·유량·광전 센서 — 싸이거 광장 33F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 33F 3306AB",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82915228"
        },
        {
          "t": "qq",
          "label": "QQ(熊小姐)",
          "v": "2880266363"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 温湿度传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150015.html",
      "note": ""
    },
    {
      "name": "深圳市智旺电子有限公司",
      "desc": "LED·광커플러·적외선·LED 디지털관 — 싸이거 광장 64F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 64F 6411C-6411D",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13711135163"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "13424421554"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 通用LED 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010021045.html",
      "note": ""
    },
    {
      "name": "深圳华芯行电子有限公司",
      "desc": "IC·선형변조·MOS·연산·제너·저장IC — 싸이거 광장 25F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 2511A",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83656466"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "13662267157"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2881970417"
        },
        {
          "t": "qq",
          "label": "QQ 2",
          "v": "2881970418"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 存储IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001001.html",
      "note": ""
    },
    {
      "name": "深圳市越宝佳电子有限公司",
      "desc": "저장IC·메모리·DDR·EMMC·NAND·로직IC — 싸이거 광장 20F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 20F 2011B-1",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-82576360"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-82576103"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 存储IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001001.html",
      "note": ""
    },
    {
      "name": "深圳市新数为电子科技有限公司",
      "desc": "IC·저장IC·커넥터·저항·아날로그IC·전원IC — 싸이거 광장 22F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 22F 2211A",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83595119"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 存储IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001001.html",
      "note": ""
    },
    {
      "name": "深圳市立微科技有限公司",
      "desc": "고주파·마이크로파 소자·RF — 싸이거 광장 46F",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 46F 4608AB",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83210232"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — RF晶体管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011022.html",
      "note": ""
    },
    {
      "name": "深圳市安亿电子有限公司",
      "desc": "JFET·제너·로직·BJT·통신 인터페이스IC — 실체 싸이거 빌딩",
      "cat": "parts",
      "b": "seg",
      "loc": "실체: 赛格大厦 (사무실: 佳和大厦 B座 1305)",
      "items": [
        {
          "t": "tel",
          "label": "전화·QQ",
          "v": "0755-82543713"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-82543703"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2355871281"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 16位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431002.html",
      "note": ""
    },
    {
      "name": "深圳阅创想电子实业有限公司",
      "desc": "커넥터·크리스털·BtB·USB·휴대폰 커넥터 — 싸이거 창업 4F",
      "cat": "parts",
      "b": "seg",
      "loc": "上步工业区 201栋(东座) 赛格众创 4F F08",
      "items": [
        {
          "t": "tel",
          "label": "전화(杨小姐)",
          "v": "0755-82731862"
        },
        {
          "t": "tel",
          "label": "담당 胡先生",
          "v": "18529080878"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004009109"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 电源连接器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010230022.html",
      "note": ""
    },
    {
      "name": "深圳南鑫伟业科技有限公司",
      "desc": "메모리 모듈·SSD(悉锐) — 싸이거 광장",
      "cat": "parts",
      "b": "seg",
      "loc": "赛格广场 (상세 호수 미표기)",
      "items": [
        {
          "t": "tel",
          "label": "담당 华女士",
          "v": "13760141026"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "供应商网(gys.cn) 기업 페이지",
      "url": "https://m.gys.cn/shenzhen/huazhixin.html",
      "note": ""
    },
    {
      "name": "深圳市华誉伟业电子有限公司",
      "desc": "RF IC·SMD 커패시터·三极管·연산·전원IC — 현대지창 A座",
      "cat": "parts",
      "b": "xdz",
      "loc": "现代之窗大厦 A座 2013 (실체 A座 9E)",
      "items": [
        {
          "t": "tel",
          "label": "전화(朱小姐)",
          "v": "0755-23343331"
        },
        {
          "t": "tel",
          "label": "전화(舒小姐)",
          "v": "0755-83225864"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2355539800"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 射频IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001014.html",
      "note": ""
    },
    {
      "name": "深圳市瑞凌芯科技有限公司",
      "desc": "IC·광커플러·HV MOS·8/16·32位MCU — 현대지창 A座",
      "cat": "parts",
      "b": "xdz",
      "loc": "现代之窗 A座 18F1",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-23482765"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2881956196"
        },
        {
          "t": "qq",
          "label": "QQ 2",
          "v": "2881956197"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 16位MCU 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010431002.html",
      "note": ""
    },
    {
      "name": "深圳市科源信科技有限公司",
      "desc": "크리스털·세라믹 크리스털·커패시터 — 현대지창 A座",
      "cat": "parts",
      "b": "xdz",
      "loc": "广博现代之窗 A座 903E",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13128999468"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3694627869"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 陶瓷电容 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010060034.html",
      "note": ""
    },
    {
      "name": "深圳市福田区佳源达电子商行",
      "desc": "전원IC·파워 인덕터·로직IC·연산·저장IC — 현대지창 3F",
      "cat": "parts",
      "b": "xdz",
      "loc": "现代之窗 3F 3C26",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83514712"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "721338569"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 电源IC 공급업체 목록",
      "url": "https://gys.hqew.com/search/200070001004.html",
      "note": ""
    },
    {
      "name": "深圳市金棕榈半导体有限公司",
      "desc": "다이오드·SMD 다이오드·스위치 다이오드 — 현대지창 A座",
      "cat": "parts",
      "b": "xdz",
      "loc": "现代之窗 A座 16C (매장: 新亚洲2期 N1C248)",
      "items": [
        {
          "t": "tel",
          "label": "담당 朱小姐",
          "v": "13510639898"
        },
        {
          "t": "tel",
          "label": "전화",
          "v": "15099924905"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2885305693"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — RF晶体管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011022.html",
      "note": ""
    },
    {
      "name": "艾瑞科普（深圳）电子有限公司",
      "desc": "세라믹·SMD 커패시터·고주파·RF IC·RF 트랜지스터 — 현대지창 A座",
      "cat": "parts",
      "b": "xdz",
      "loc": "现代之窗 A座 15F B30 / D08",
      "items": [
        {
          "t": "tel",
          "label": "담당 刘小姐",
          "v": "18476695168"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004393423"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — RF晶体管 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010011022.html",
      "note": ""
    },
    {
      "name": "深圳市联盛电子有限公司",
      "desc": "쇼트키·TVS/ESD·제너·SiC·레귤레이터 — 신야저우 1기 1F",
      "cat": "parts",
      "b": "near",
      "loc": "新亚洲电子商城1期 1A033A-035A",
      "items": [
        {
          "t": "tel",
          "label": "전화(长晶)",
          "v": "0755-82532333"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-82812798"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2355727060"
        },
        {
          "t": "qq",
          "label": "QQ 2",
          "v": "2881267770"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 공급업체 목록 (gys.hqew.com)",
      "url": "http://ls.hqew.com",
      "note": ""
    },
    {
      "name": "深圳市恒镇海电子有限公司",
      "desc": "IC·SMD 三极管·전원IC·超小型管 — 신야저우 1기 6F",
      "cat": "parts",
      "b": "near",
      "loc": "新亚洲电子商城1期 6楼 6A017",
      "items": [
        {
          "t": "tel",
          "label": "전화(王小姐)",
          "v": "0755-83638939"
        },
        {
          "t": "tel",
          "label": "담당 王小姐",
          "v": "13570863423"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2881510040"
        },
        {
          "t": "qq",
          "label": "QQ 2",
          "v": "201180650"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 공급업체 목록 (gys.hqew.com)",
      "url": "http://9555.hqew.com",
      "note": ""
    },
    {
      "name": "深圳市福田区东泰龙电子展销部",
      "desc": "TVS/ESD·제너·SMD 다이오드·정류기 — 신야저우 1기 1F",
      "cat": "parts",
      "b": "near",
      "loc": "新亚洲电子商城1期 1C024",
      "items": [
        {
          "t": "tel",
          "label": "전화(陈R)",
          "v": "0755-82812740"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-82812755"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "3004021611"
        },
        {
          "t": "qq",
          "label": "QQ 2",
          "v": "807817169"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 공급업체 목록 (gys.hqew.com)",
      "url": "http://dtldz.hqew.com",
      "note": ""
    },
    {
      "name": "维科电子商行 (个体)",
      "desc": "전원 모듈 — 신야저우 전자상성 1D",
      "cat": "parts",
      "b": "near",
      "loc": "新亚洲电子商城 1D035",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-61306622"
        },
        {
          "t": "tel",
          "label": "전화 2",
          "v": "0755-61306611"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "1909500148"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 공급업체 목록 (gys.hqew.com)",
      "url": "http://cc-wk.hqew.com",
      "note": ""
    },
    {
      "name": "深圳市天下一芯科技有限公司",
      "desc": "파워 인덕터·JFET·TVS·쇼트키·로직IC — 신야저우 1기 6F",
      "cat": "parts",
      "b": "near",
      "loc": "新亚洲电子市场 1期 6C014",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83250692"
        },
        {
          "t": "qq",
          "label": "QQ",
          "v": "2853707149"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 공급업체 목록 (gys.hqew.com)",
      "url": "http://songxindz.hqew.com",
      "note": ""
    },
    {
      "name": "深圳市航正科技有限公司",
      "desc": "센서·배터리·버튼셀 — 신야저우 2기",
      "cat": "parts",
      "b": "near",
      "loc": "新亚洲2期 N2A221",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "0755-83791607"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 运动与定位传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150033.html",
      "note": ""
    },
    {
      "name": "深圳市百博集科技有限公司",
      "desc": "온습도·압력·자세 센서·32位MCU — 赛格科技园 4동 6F",
      "cat": "parts",
      "b": "near",
      "loc": "华强北 赛格科技园4栋 6层",
      "items": [
        {
          "t": "tel",
          "label": "전화",
          "v": "13417549540"
        }
      ],
      "badge": "B2B 디렉터리",
      "src": "华强电子网 — 温湿度传感器 공급업체 목록",
      "url": "https://gys.hqew.com/search/200010150015.html",
      "note": ""
    }
  ],
  "dirLinks": [
    {
      "name": "华强电子网 공급업체 디렉터리 (gys.hqew.com)",
      "desc": "실제 업체 호수·전화·QQ·취급 품목이 공개된 B2B 디렉터리",
      "url": "https://gys.hqew.com/"
    },
    {
      "name": "华强电子网 (hqew.com)",
      "desc": "화창전자망 — 부품 시세·공급업체·구매 정보",
      "url": "https://www.hqew.com/"
    },
    {
      "name": "1688 화창베이 검색 — 스마트폰",
      "desc": "온라인 도매 검색 (참고용)",
      "url": "https://s.1688.com/selloffer/offer_search.htm?keywords=%E5%8D%8E%E5%BC%BA%E5%8C%97%20%E6%89%8B%E6%9C%BA"
    },
    {
      "name": "1688 화창베이 검색 — 케이스·이어폰",
      "desc": "온라인 도매 검색 (참고용)",
      "url": "https://s.1688.com/selloffer/offer_search.htm?keywords=%E5%8D%8E%E5%BC%BA%E5%8C%97%20%E6%89%8B%E6%9C%BA%E5%A3%B3"
    },
    {
      "name": "1688 화창베이 검색 — 전자부품",
      "desc": "온라인 도매 검색 (참고용)",
      "url": "https://s.1688.com/selloffer/offer_search.htm?keywords=%E5%8D%8E%E5%BC%BA%E5%8C%97%20%E7%94%B5%E5%AD%90%E5%85%83%E5%99%A8%E4%BB%B6"
    },
    {
      "name": "yuanwangdigitalmall.com",
      "desc": "위안왕 디지털몰 업체 소개 (제3자 운영 — 비공식)",
      "url": "https://yuanwangdigitalmall.com/"
    },
    {
      "name": "159shouji.com 深圳手机批发网",
      "desc": "화창베이 휴대폰 일일 도매 시세표 (제3자 — 비공식)",
      "url": "https://www.159shouji.com/"
    },
    {
      "name": "segcommunicationmarket.com",
      "desc": "赛格通信市场(케이스·필름·주변기기) 독립 가이드 (비공식)",
      "url": "https://segcommunicationmarket.com/"
    },
    {
      "name": "huitongcommunicationsmarket.com",
      "desc": "汇通通信配件市场 독립 가이드 (비공식)",
      "url": "https://huitongcommunicationsmarket.com/"
    },
    {
      "name": "longshengaccessoriesstreet.com",
      "desc": "龙胜配件城 독립 가이드 (비공식)",
      "url": "https://longshengaccessoriesstreet.com/"
    },
    {
      "name": "modernwindowdigitalplaza.com",
      "desc": "现代之窗数码广场 독립 가이드 (비공식)",
      "url": "https://modernwindowdigitalplaza.com/"
    },
    {
      "name": "华强北 독립 가이드 네트워크 (소싱 문의)",
      "desc": "WhatsApp +86 135 0155 2311 · 위챗 seg_plaza · contact@segplaza.com — 시장 관리사무소 아님 (비공식)",
      "url": "https://huitongcommunicationsmarket.com/"
    }
  ]
};
  var MALL_LABELS = { yw: '위안왕', xdz: '현대지창', hq: '화창전자세계', ht: '후이퉁·룽성', seg: '싸이거', near: '화창베이 인근' };
  var CAT_LABELS = { phone: '스마트폰·태블릿', drone: '드론·카메라', ai: 'AI·번역기·워치', audio: '이어폰·케이스·충전', parts: '부품·IC·LED·PC' };
  var BADGE_CLASS = { '공식 대표': 'official', '브랜드 공식 매장': 'brand', 'B2B 디렉터리': 'b2b', '비공식 디렉터리': 'unofficial', '업체 공개 자료': 'self' };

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
    find: '',
    contactMall: 'all',
    contactCat: 'all',
    contactQuery: ''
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
  var TABS = ['map', 'contacts', 'find', 'phrase', 'check', 'money'];
  function revealPanel(name) {
    var panel = $('panel-' + name);
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: 'start' });
  }
  function setTab(name, opts) {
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
    /* 탭을 고르면 그 패널의 맨 위(상단 바·탭 바로 아래)로 옮겨 준다. init 에서는 scroll:false */
    if (!opts || opts.scroll !== false) revealPanel(name);
  }

  /* ── 빠른 실행 버튼 (v1.2) ─────────────────────────── */
  function goMap() {
    setTab('map'); /* 지도 패널 맨 위(제목·코스 칩·도면)로 이동 */
    var first = document.querySelector('#hqbMap .bldg');
    if (first && first.focus) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
  }
  function goContacts() {
    setTab('contacts');
  }
  function initQuick() {
    var qm = $('quickMap'), qc = $('quickContacts');
    if (qm) qm.addEventListener('click', goMap);
    if (qc) qc.addEventListener('click', goContacts);
    var cnt = $('quickContactCount');
    if (cnt && CONTACT_DATA && CONTACT_DATA.stores) cnt.textContent = '(' + CONTACT_DATA.stores.length + ')';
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
    renderDetailContact(b);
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

  /* ── 연락처 디렉터리 ─────────────────────────────── */
  var MALL_KEYS = ['yw', 'xdz', 'hq', 'ht', 'seg', 'near'];
  var CAT_KEYS = ['phone', 'drone', 'ai', 'parts'];

  function telHref(v) {
    var d = String(v).replace(/[^0-9+]/g, '');
    if (d.indexOf('+') === 0) return 'tel:' + d;
    if (d.indexOf('00') === 0) return 'tel:+' + d.slice(2);
    if (d.charAt(0) === '0') return 'tel:+86' + d.slice(1);
    if (d.length === 11 && d.charAt(0) === '1') return 'tel:+86' + d;
    return 'tel:' + d;
  }
  function waHref(v) {
    return 'https://wa.me/' + String(v).replace(/[^0-9]/g, '');
  }
  function badgeHtml(badge) {
    var cls = BADGE_CLASS[badge] || 'unofficial';
    return '<span class="c-badge ' + cls + '">' + escapeHtml(badge) + '</span>';
  }
  function itemRowHtml(it) {
    var label = '<span class="ci-label">' + escapeHtml(it.label || '') + '</span>';
    var val = escapeHtml(it.v);
    var main;
    if (it.t === 'tel') main = '<a class="ci-val" href="' + escapeHtml(telHref(it.v)) + '">' + val + '</a>';
    else if (it.t === 'email') main = '<a class="ci-val" href="mailto:' + escapeHtml(it.v) + '">' + val + '</a>';
    else if (it.t === 'whatsapp') main = '<a class="ci-val" href="' + escapeHtml(waHref(it.v)) + '" target="_blank" rel="noopener noreferrer">' + val + '</a>';
    else main = '<span class="ci-val">' + val + '</span>';
    var copy = '';
    if (it.t === 'tel' || it.t === 'email' || it.t === 'wechat' || it.t === 'qq' || it.t === 'whatsapp') {
      copy = ' <button type="button" class="copy-btn" data-copy="' + escapeHtml(it.v) + '" aria-label="' + escapeHtml((it.label || '') + ' ' + it.v + ' 복사') + '">복사</button>';
    }
    return '<div class="ci-row">' + label + main + copy + '</div>';
  }
  function sourceHtml(src, url) {
    return '<a class="src-link" href="' + escapeHtml(url) + '" target="_blank" rel="noopener noreferrer">출처 보기 · ' + escapeHtml(src) + '</a>' +
      '<span class="src-meta">확인 ' + escapeHtml(CONTACT_DATA.checked) + '</span>';
  }

  function primaryItem(mc) {
    var list = (mc.items || []).filter(function (it) { return it.t === 'tel' || it.t === 'email' || it.t === 'whatsapp'; });
    return list.length ? list[0] : null;
  }
  /* 대표 연락처 카드: 접힌 상태에서는 상가 이름·배지·대표 번호 하나만 보이고,
     누르면 나머지 번호·설명·출처가 펼쳐진다(native details). */
  function renderMallContacts() {
    var wrap = $('mallContacts');
    if (!wrap) return;
    wrap.innerHTML = '';
    CONTACT_DATA.mallContacts.forEach(function (mc) {
      var card = document.createElement('details');
      card.className = 'mall-card';
      card.setAttribute('data-b', mc.b);
      var prim = primaryItem(mc);
      var rest = (mc.items || []).filter(function (it) { return it !== prim; });
      var sum = '<summary class="mc-sum">' +
        '<span class="mc-head"><span class="mc-title">' + escapeHtml(mc.title) + '</span>' + badgeHtml(mc.badge) +
        '<svg class="mc-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
        (prim ? '<span class="mc-prim">' + itemRowHtml(prim) + '</span>' : '') +
        '</summary>';
      var body = '<div class="mc-body">' +
        '<p class="mc-sub">' + escapeHtml(mc.sub) + '</p>' +
        (rest.length ? '<div class="ci-list">' + rest.map(itemRowHtml).join('') + '</div>' : '') +
        (mc.note ? '<p class="mc-note">' + escapeHtml(mc.note) + '</p>' : '') +
        '<div class="mc-foot">' + sourceHtml(mc.src, mc.url) + '</div>' +
        '</div>';
      card.innerHTML = sum + body;
      wrap.appendChild(card);
    });
  }

  function renderDirLinks() {
    var wrap = $('dirLinks');
    if (!wrap) return;
    wrap.innerHTML = '';
    CONTACT_DATA.dirLinks.forEach(function (d) {
      var a = document.createElement('a');
      a.className = 'dir-link';
      a.href = d.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.innerHTML = '<b>' + escapeHtml(d.name) + '</b><span>' + escapeHtml(d.desc) + '</span>';
      wrap.appendChild(a);
    });
  }

  function buildContactChips() {
    var mf = $('mallFilters'), cf = $('catFilters');
    if (!mf || !cf) return;
    mf.innerHTML = '';
    cf.innerHTML = '';
    var malls = [['all', '전체 상가']].concat(MALL_KEYS.map(function (k) { return [k, MALL_LABELS[k]]; }));
    malls.forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('data-mall', pair[0]);
      b.setAttribute('aria-pressed', 'false');
      b.textContent = pair[1];
      b.addEventListener('click', function () { state.contactMall = pair[0]; syncContactChips(); renderContacts(); });
      mf.appendChild(b);
    });
    var cats = [['all', '전체 품목']].concat(CAT_KEYS.map(function (k) { return [k, CAT_LABELS[k]]; }));
    cats.forEach(function (pair) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.setAttribute('data-cat', pair[0]);
      b.setAttribute('aria-pressed', 'false');
      b.textContent = pair[1];
      b.addEventListener('click', function () { state.contactCat = pair[0]; syncContactChips(); renderContacts(); });
      cf.appendChild(b);
    });
    syncContactChips();
  }
  function syncContactChips() {
    var mf = document.querySelectorAll('#mallFilters .chip');
    for (var i = 0; i < mf.length; i++) mf[i].setAttribute('aria-pressed', mf[i].getAttribute('data-mall') === state.contactMall ? 'true' : 'false');
    var cf = document.querySelectorAll('#catFilters .chip');
    for (var j = 0; j < cf.length; j++) cf[j].setAttribute('aria-pressed', cf[j].getAttribute('data-cat') === state.contactCat ? 'true' : 'false');
  }

  function contactHaystack(s) {
    var parts = [s.name, s.desc, s.loc, MALL_LABELS[s.b] || '', CAT_LABELS[s.cat] || '', s.badge, s.src, s.note || ''];
    (s.items || []).forEach(function (it) { parts.push(it.label || '', it.v || ''); });
    return norm(parts.join(' '));
  }
  function filteredStores() {
    var tokens = String(state.contactQuery || '').toLowerCase().split(/\s+/).map(function (t) { return t.replace(/\s+/g, ''); }).filter(Boolean);
    return CONTACT_DATA.stores.filter(function (s) {
      if (state.contactMall !== 'all' && s.b !== state.contactMall) return false;
      if (state.contactCat !== 'all' && s.cat !== state.contactCat) return false;
      if (tokens.length) {
        var hay = contactHaystack(s);
        for (var i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
      }
      return true;
    });
  }

  function renderContacts() {
    var list = $('contactList');
    if (!list) return;
    var rows = filteredStores();
    var total = CONTACT_DATA.stores.length;
    $('contactCount').textContent = '· ' + total + '곳 수록';
    var q = state.contactQuery.trim();
    var sum = '전체 ' + total + '곳 중 <b>' + rows.length + '곳</b>';
    if (state.contactMall !== 'all') sum += ' · 상가: ' + escapeHtml(MALL_LABELS[state.contactMall]);
    if (state.contactCat !== 'all') sum += ' · 품목: ' + escapeHtml(CAT_LABELS[state.contactCat]);
    if (q) sum += ' · 검색어 “' + escapeHtml(q) + '”';
    $('contactSummary').innerHTML = sum;
    $('contactEmpty').hidden = rows.length > 0;
    list.innerHTML = '';
    rows.forEach(function (s) {
      var li = document.createElement('li');
      li.className = 'contact-card';
      li.setAttribute('data-store', s.name);
      li.setAttribute('data-mall', s.b);
      li.setAttribute('data-cat', s.cat);
      var h = '<div class="cc-head"><div><div class="cc-name">' + escapeHtml(s.name) + '</div><div class="cc-desc">' + escapeHtml(s.desc) + '</div></div>' + badgeHtml(s.badge) + '</div>';
      h += '<div class="cc-meta"><span class="cc-mall">' + escapeHtml(MALL_LABELS[s.b] || '') + '</span><span class="cc-loc">' + escapeHtml(s.loc) + '</span></div>';
      if (s.items && s.items.length) h += '<div class="ci-list">' + s.items.map(itemRowHtml).join('') + '</div>';
      else h += '<p class="cc-note">공개된 직접 연락처가 없는 매장입니다. 방문 또는 공식 채널로 문의하세요.</p>';
      if (s.note) h += '<p class="cc-note">' + escapeHtml(s.note) + '</p>';
      h += '<div class="cc-foot">' + sourceHtml(s.src, s.url) + '</div>';
      var mapLabel = s.b === 'near' ? '지도 탭 열기' : '지도 탭에서 해당 상가 보기';
      h += '<div class="cc-actions"><button type="button" class="btn subtle sm" data-open-map="' + escapeHtml(s.b) + '">' + mapLabel + '</button></div>';
      li.innerHTML = h;
      list.appendChild(li);
    });
  }

  function openContactsFor(mallId) {
    state.contactMall = (mallId && MALL_KEYS.indexOf(mallId) >= 0) ? mallId : 'all';
    state.contactCat = 'all';
    state.contactQuery = '';
    var input = $('contactSearch');
    if (input) input.value = '';
    syncContactChips();
    renderContacts();
    setTab('contacts');
    var panel = $('panel-contacts');
    if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: 'start' });
  }

  function renderDetailContact(b) {
    var el = $('dContact');
    if (!el) return;
    el.innerHTML = '';
    var n = CONTACT_DATA.stores.filter(function (s) { return s.b === b.id; }).length;
    var top = document.createElement('div');
    top.className = 'dc-top';
    var head = document.createElement('div');
    head.className = 'dc-head';
    head.textContent = '대표 연락처';
    top.appendChild(head);
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn primary sm';
    btn.setAttribute('data-open-contacts', b.id);
    btn.textContent = n ? '점포 연락처 보기 (' + n + '곳)' : '연락처 디렉터리 보기';
    btn.setAttribute('aria-label', n ? b.kr + ' 점포 연락처 보기 (' + n + '곳)' : '연락처 탭에서 디렉터리 보기');
    btn.addEventListener('click', function () { openContactsFor(b.id); });
    top.appendChild(btn);
    el.appendChild(top);
    var cards = CONTACT_DATA.mallContacts.filter(function (mc) { return mc.b === b.id; });
    if (cards.length) {
      var main = cards[0];
      main.items.filter(function (it) { return it.t === 'tel' || it.t === 'email' || it.t === 'whatsapp'; }).slice(0, 3).forEach(function (it) {
        var row = document.createElement('div');
        row.className = 'dc-row';
        row.innerHTML = itemRowHtml(it);
        el.appendChild(row);
      });
      var meta = document.createElement('div');
      meta.className = 'dc-row dc-meta';
      meta.innerHTML = badgeHtml(main.badge) + ' ' + sourceHtml(main.src, main.url);
      el.appendChild(meta);
    } else {
      var none = document.createElement('p');
      none.className = 'dc-none';
      none.textContent = '공개된 대표 연락처가 확인되지 않았습니다. 점포 연락처는 연락처 탭에서 확인하세요.';
      el.appendChild(none);
    }
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function markCopied(btn, ok) {
    btn.classList.add('copied');
    btn.textContent = ok ? '복사됨' : '복사 실패';
    btn.setAttribute('data-copied', ok ? '1' : '0');
    if (btn._copyTimer) clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(function () {
      btn.classList.remove('copied');
      btn.textContent = '복사';
      btn.removeAttribute('data-copied');
    }, 1600);
  }
  function copyValue(btn) {
    var text = btn.getAttribute('data-copy') || '';
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { markCopied(btn, true); }, function () { markCopied(btn, fallbackCopy(text)); });
    } else {
      markCopied(btn, fallbackCopy(text));
    }
  }

  function initContacts() {
    renderMallContacts();
    renderDirLinks();
    buildContactChips();
    var input = $('contactSearch');
    if (input) {
      input.addEventListener('input', function () { state.contactQuery = input.value; renderContacts(); });
      input.addEventListener('search', function () { state.contactQuery = input.value; renderContacts(); });
    }
    var list = $('contactList');
    if (list) {
      list.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-open-map]') : null;
        if (!t) return;
        var b = t.getAttribute('data-open-map');
        if (b && b !== 'near' && BUILDINGS[b]) selectBuilding(b);
        setTab('map');
        var panel = $('panel-map');
        if (panel && panel.scrollIntoView) panel.scrollIntoView({ block: 'start' });
      });
    }
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.copy-btn') : null;
      if (btn) {
        /* 접이식 카드 안의 복사 버튼은 카드를 펼치지 않고 복사만 한다 */
        if (btn.closest && btn.closest('summary')) e.preventDefault();
        copyValue(btn);
      }
    });
  }

  /* ── 시작 ─────────────────────────────────────────── */
  function init() {
    initTabs();
    initQuick();
    initMap();
    initFind();
    initPhrases();
    initChecks();
    initMemo();
    initMoney();
    initContacts();

    renderPhrases();
    renderChecks();
    renderMemo();
    syncMoneyInputs();
    if (data.negMemo) $('negMemo').value = data.negMemo;
    renderMoney();
    renderContacts();

    selectBuilding(state.building, state.floor);
    renderCourse();
    renderFind('');
    setTab('map', { scroll: false });

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) { /* 등록 실패는 앱 동작에 영향 없음 */ }
    }
  }

  window.HuaqiangbeiMap = {
    version: '1.2',
    STORE_KEY: STORE_KEY,
    BUILDINGS: BUILDINGS,
    COURSES: COURSES,
    PHRASES: PHRASES,
    CHECKS: CHECKS,
    CONTACTS: CONTACT_DATA,
    getState: function () { return JSON.parse(JSON.stringify(state)); },
    getData: function () { return JSON.parse(JSON.stringify(data)); },
    selectBuilding: selectBuilding,
    setCourse: setCourse,
    setTab: setTab,
    goMap: goMap,
    goContacts: goContacts,
    findItems: findItems,
    openPhrase: openPhrase,
    closePhrase: closePhrase
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
