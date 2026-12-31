/* 자재픽 (JajaePick) v1.1 — 을지로·논현 인테리어 자재 탐색 & 샘플 수배 (무료 정적 웹앱, 서버 없음)
   자재 51종은 국내 브랜드 공식/판매처 공개 자료(2027-01-01 확인) 기준이고,
   취급 구역·데모 매장 코드는 상권 예시 데이터입니다(실제 제휴 매장 아님).
   Gemini API 키는 사용자 브라우저 localStorage에만 저장됩니다. */
(function () {
  'use strict';

  // ═══════════════════════════════════════════════════════
  // 상수 · 저장 키
  // ═══════════════════════════════════════════════════════
  var LS_BASKET = 'jajaepick.basket.v1';
  var LS_KEY = 'jajaepick.geminiKey';
  var LS_REQ = 'jajaepick.request.v1';
  var GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.0-flash'];
  var FEE = { base: 15000, baseStores: 1, baseSamples: 5, extraStore: 8000, extraSample: 1500, courier: 4000 };

  var CATS = [
    { id: 'wallpaper', name: '벽지·도배' },
    { id: 'tile', name: '타일·석재' },
    { id: 'film', name: '인테리어 필름' },
    { id: 'floor', name: '바닥재·마루' },
    { id: 'lighting', name: '조명·스위치' },
    { id: 'hardware', name: '철물·몰딩' }
  ];

  var BRANDS = [
    { id: "lxzin", name: "LX Z:IN" },
    { id: "shinhan", name: "KCC신한벽지" },
    { id: "gni", name: "GNI개나리벽지" },
    { id: "younhyun", name: "윤현상재" },
    { id: "inus", name: "이누스" },
    { id: "daelim", name: "대림바스" },
    { id: "hyundai", name: "현대L&C" },
    { id: "kccglass", name: "KCC글라스" },
    { id: "samsung", name: "삼성 인테리어필름" },
    { id: "dongwha", name: "동화자연마루" },
    { id: "hansol", name: "한솔홈데코" },
    { id: "eagon", name: "이건마루" },
    { id: "legrand", name: "르그랑" },
    { id: "jung", name: "융(JUNG)" },
    { id: "panasonic", name: "파나소닉" },
    { id: "philips", name: "필립스" },
    { id: "ledvance", name: "LEDVANCE" },
    { id: "yerim", name: "예림" },
    { id: "younglim", name: "영림" },
    { id: "hafele", name: "헤펠레" },
    { id: "blum", name: "블룸" },
    { id: "angel", name: "엔젤금속" }
  ];

  var DISTRICTS = [
    { id: 'euljiro', name: '을지로', tag: '조명 · 철물 · 마감 자재', desc: '을지로3~5가 일대. 조명기구, 철물·공구, 인테리어 필름·벽지, 타일·마감재를 한 동선에 훑는 상권입니다.' },
    { id: 'nonhyeon', name: '논현', tag: '수입 마감재 · 주방욕실 · 조명', desc: '논현 인테리어 거리. 수입 마감재와 주방·욕실, 조명·가구 쇼룸이 모여 있어 마감 품질을 눈으로 비교하기 좋습니다.' },
    { id: 'bangsan', name: '방산·충무로', tag: '타일 · 도기 · 벽지 · 마루', desc: '방산종합시장과 충무로 일대. 타일·도기, 벽지·도배, 마루·몰딩 도매점이 밀집해 박스·롤 단위 구매에 유리합니다.' }
  ];

  var ZONES = [
    { id: 'E1', district: 'euljiro', name: '조명거리', items: '조명·스위치', search: '을지로3가 조명거리', desc: '을지로3가 조명거리. 레일 조명·다운라이트·펜던트와 스위치·콘센트를 취급합니다. KC 인증 제품과 도면 상담이 가능한 곳이 많습니다.' },
    { id: 'E2', district: 'euljiro', name: '철물·공구', items: '철물·몰딩', search: '을지로 철물상가', desc: '을지로 철물·공구 상가. 방화문 손잡이, 알루미늄 바, 경량철골과 유리 파티션 부속을 낱개로도 팝니다.' },
    { id: 'E3', district: 'euljiro', name: '인테리어 자재', items: '필름·벽지·마루', search: '을지로 인테리어 자재', desc: '을지로 인테리어 자재 상가. 인테리어 필름, 벽지, 마루, 바닥 타일을 함께 볼 수 있어 리폼 자재를 한 번에 모으기 좋습니다.' },
    { id: 'E4', district: 'euljiro', name: '타일·마감재', items: '타일·석재', search: '을지로 타일 페인트', desc: '을지로 페인트·타일 마감 상가. 소형 타일과 자연석 마감재를 취급하며, 소량 낱장 구매가 가능한 곳이 있습니다.' },
    { id: 'N1', district: 'nonhyeon', name: '수입 마감재', items: '필름·벽지·카펫', search: '논현동 인테리어 거리', desc: '논현 인테리어 거리. 수입 마감재와 특수 필름, 패브릭 벽지, 사무실 카펫타일을 쇼룸 형태로 보여 줍니다.' },
    { id: 'N2', district: 'nonhyeon', name: '주방·욕실', items: '타일·석재', search: '논현동 주방욕실', desc: '논현 주방·욕실 거리. 대형 타일, 인조 대리석 상판, 욕실 세라믹 타일을 시공 단위로 상담합니다.' },
    { id: 'N3', district: 'nonhyeon', name: '조명·가구', items: '조명·스위치', search: '논현동 조명거리', desc: '논현 조명·가구 거리. 황동 펜던트, 직부등 같은 디자인 조명을 전시해 두고 현장에 맞춰 주문합니다.' },
    { id: 'B1', district: 'bangsan', name: '타일·도기', items: '타일·석재', search: '방산종합시장 타일', desc: '방산종합시장 타일·도기 골목. 소형 도기 타일부터 수입 타일까지 박스 단위로 비교하기 좋습니다.' },
    { id: 'B2', district: 'bangsan', name: '벽지·도배', items: '벽지·도배·필름', search: '방산종합시장 벽지', desc: '방산종합시장 벽지·도배 거리. 합지·실크·방염 벽지와 도배 부자재를 롤 단위로 팝니다.' },
    { id: 'B3', district: 'bangsan', name: '마루·몰딩', items: '바닥재·마루·몰딩', search: '충무로 마루 몰딩', desc: '충무로 마루·몰딩 거리. 강마루·원목마루·장판과 걸레받이·문선 몰딩을 함께 취급합니다.' }
  ];

  // 예시 자재 36종 (6개 카테고리 × 6종). 실제 판매 정보가 아닌 데모 데이터입니다.
  // 실제 국내 인테리어 브랜드 제품 51종 (6개 카테고리). 제품 스펙·가격은 2027-01-01 공식/판매처 공개 자료 기준,
  // 취급 구역·데모 매장 코드는 상권 예시 데이터입니다(실제 제휴 매장 아님).
  var MATERIALS = [
    // ── 벽지·도배 ──
    {"id": "w1", "cat": "wallpaper", "brandId": "lxzin", "brand": "LX Z:IN", "name": "실크벽지 베스트(베스띠) 디아 회벽", "series": "82601-05 · 크림 화이트", "material": "실크벽지(PVC, 종이층+발포 수지층+수성 잉크 인쇄층+엠보 무늬층)", "spec": {"size": "폭 106cm × 길이 15.6m (1롤 약 16.5㎡)", "thick": "4층 구조 실크벽지", "fire": "환경표지(G·M)·저탄소제품 인증 · 방염 사양 별도", "use": "거실·침실 벽"}, "price": "공식몰 가격 비공개 · 대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "카페"], "zone": "B2", "store": "B2-01", "color": "#e9e2d2", "tip": "기존 이름 베스띠가 지금은 실크벽지 베스트로 안내됩니다. 무늬가 옅은 회벽 결은 시공 후 이음매가 덜 보입니다.", "kw": "베스띠 베스트 실크벽지 회벽 크림화이트 LX하우시스 82601", "official": {"label": "LX Z:IN 공식 제품 페이지", "url": "https://www.lxzin.com/zin/product/103055"}},
    {"id": "w2", "cat": "wallpaper", "brandId": "lxzin", "brand": "LX Z:IN", "name": "프리미엄 벽지 디아망 (딥엠보)", "series": "디아망 · 리얼 회벽/프레스코 등", "material": "실크벽지(딥엠보 무늬층+수성잉크 인쇄층+발포 수지층+종이층 4중 구조)", "spec": {"size": "롤 단위 판매 · 규격은 대리점 확인", "thick": "일반 벽지 대비 약 30% 풍성한 두께감(LX 안내)", "fire": "방염 사양 별도 문의 · 위드펫 라인 스크래치 강화", "use": "거실 포인트·호텔식 벽"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "카페"], "zone": "B2", "store": "B2-02", "color": "#cfc8b9", "tip": "위드펫 라인은 생활 스크래치와 긁힘에 강해 반려동물이 있는 집에 적합하다고 LX가 안내합니다.", "kw": "디아망 프리미엄 실크벽지 딥엠보 위드펫 회벽 프레스코", "official": {"label": "LX Z:IN 디아망 카테고리", "url": "https://www.lxzin.com/zin/category/a070000?mcate=a070100"}},
    {"id": "w3", "cat": "wallpaper", "brandId": "lxzin", "brand": "LX Z:IN", "name": "디아망 포티스 (표면 강도 강화)", "series": "디아망 포티스 · 플레인 캔버스 등", "material": "실크벽지(위드펫 라인 기반 표면 강도 강화)", "spec": {"size": "롤 단위 판매 · 일반 실크벽지와 동일 시공법", "thick": "표면 강도 강화", "fire": "방염 사양 별도 문의", "use": "꺾인 벽면·도배 리폼"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실"], "zone": "E3", "store": "E3-01", "color": "#e2ddd0", "tip": "디아망의 질감은 그대로 두고 표면 강도를 높인 라인입니다. 청소기·반려동물로 인한 긁힘 걱정이 적습니다.", "kw": "디아망 포티스 표면강도 위드펫 실크벽지 리폼", "official": {"label": "LX Z:IN 디아망 카테고리", "url": "https://www.lxzin.com/zin/category/a070000?mcate=a070100"}},
    {"id": "w4", "cat": "wallpaper", "brandId": "shinhan", "brand": "KCC신한벽지", "name": "스케치 실크벽지 — 섬세한 직물", "series": "15131-5 섬세한 직물 (예)", "material": "실크벽지(실크 PVC, 종이)", "spec": {"size": "1.06m(W) × 15.6m(L) · 1롤 약 16.54㎡", "thick": "무광", "fire": "비방염(일반) · UL그린가드골드·OEKO-TEX·환경마크·KS 인증", "use": "거실·침실 벽"}, "price": "롤당 3.4~4.4만 원 (판매처 참고가, VAT·시공 별도)", "priceType": "ref", "priceSrc": "완수디자인 34,000원(VAT 별도) · 자재로 42,900원(VAT 포함)", "spaces": ["주거", "카페"], "zone": "B2", "store": "B2-02", "color": "#dfd5b9", "tip": "스케치는 2025년 ALL NEW로 리뉴얼되며 회벽 패턴·웜톤·원색 컬러가 추가됐습니다.", "kw": "신한벽지 스케치 실크벽지 섬세한 직물 15131 1060 15600", "official": {"label": "KCC신한벽지 제품 검색", "url": "https://www.shinhanwall.co.kr/brands/products.html"}},
    {"id": "w5", "cat": "wallpaper", "brandId": "shinhan", "brand": "KCC신한벽지", "name": "리빙 (LIVING) 실크벽지", "series": "LIVING ALL NEW · 내오염 벽지 수록", "material": "프리미엄 실크벽지", "spec": {"size": "롤 단위 판매 · 규격은 대리점 확인", "thick": "내오염 벽지 수록", "fire": "방염 사양 운영(리빙·스케치 방염벽지) · 상세는 대리점", "use": "주거·상가 벽 (오염 걱정 공간)"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실"], "zone": "B2", "store": "B2-03", "color": "#e6e0d2", "tip": "ALL NEW 리빙에는 생활오염을 최대 99.99% 제거하는 내오염 벽지가 포함됩니다(신한벽지 안내).", "kw": "신한벽지 리빙 내오염 실크벽지 방염", "official": {"label": "KCC신한벽지 브랜드 목록", "url": "https://www.shinhanwall.co.kr/brands/list.html"}},
    {"id": "w6", "cat": "wallpaper", "brandId": "shinhan", "brand": "KCC신한벽지", "name": "아이리스 (IRIS) 합지벽지", "series": "IRIS · 합지벽지", "material": "합지벽지", "spec": {"size": "롤 단위 판매 · 규격은 대리점 확인", "thick": "내구성·리얼 텍스처 강화", "fire": "일반(비방염) · 방염은 방염벽지 라인 별도", "use": "임대 상가·셀프 도배"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "셀프"], "zone": "B2", "store": "B2-01", "color": "#ebe5d9", "tip": "합지는 실크보다 저렴하고 시공이 빨라 넓은 벽에 쓰기 좋습니다.", "kw": "신한벽지 아이리스 합지벽지 셀프 도배", "official": {"label": "KCC신한벽지 브랜드 목록", "url": "https://www.shinhanwall.co.kr/brands/list.html"}},
    {"id": "w7", "cat": "wallpaper", "brandId": "gni", "brand": "GNI개나리벽지", "name": "로하스+ 실크벽지", "series": "로하스+ · 회벽/패브릭/페인트", "material": "실크벽지(천연 옥수수 식물성 수지 PLA 코팅)", "spec": {"size": "1.06m(W) × 15.5m(L) · 1롤 약 16.43㎡(5평)", "thick": "깊은 엠보 입체 질감", "fire": "항곰팡이·UL그린가드골드·저탄소 인증 · 방염 사양 별도", "use": "거실·카페 벽"}, "price": "롤당 약 4.8만 원 (업체 공급가 기준)", "priceType": "ref", "priceSrc": "마코디 업체공급가 47,960원/롤", "spaces": ["주거", "카페"], "zone": "B2", "store": "B2-02", "color": "#e4dccb", "tip": "로하스+는 회벽·패브릭·페인트 질감 라인으로 나뉩니다. 샘플로 엠보 깊이를 비교하세요.", "kw": "개나리벽지 로하스+ 실크벽지 PLA 회벽 패브릭", "official": {"label": "GNI개나리벽지 공식 홈페이지", "url": "https://www.gniwallpaper.com/"}},
    {"id": "w8", "cat": "wallpaper", "brandId": "gni", "brand": "GNI개나리벽지", "name": "아트북 실크벽지", "series": "아트북 · 플레인/네추럴/키즈", "material": "실크벽지(종이+PVC 코팅, 천연 옥수수 식물성수지)", "spec": {"size": "1.06m(W) × 15.5m(L) · 1롤 5평", "thick": "플레인·네추럴·키즈", "fire": "항곰팡이·8대 중금속 불검출·UL그린가드골드 · 방염(아트북 방염) 별도", "use": "주거·카페 벽"}, "price": "롤당 약 4.1만 원 (업체 공급가 기준)", "priceType": "ref", "priceSrc": "마코디 업체공급가 41,140원/롤", "spaces": ["주거", "카페"], "zone": "E3", "store": "E3-02", "color": "#efe9dc", "tip": "친환경 플레인 실크로 물성이 안정적이고 시공이 쉽습니다. 방염이 필요한 상가는 방염 사양을 따로 요청하세요.", "kw": "개나리벽지 아트북 친환경 실크벽지 플레인", "official": {"label": "GNI개나리벽지 공식 홈페이지", "url": "https://www.gniwallpaper.com/"}},
    {"id": "w9", "cat": "wallpaper", "brandId": "gni", "brand": "GNI개나리벽지", "name": "에비뉴 실크벽지", "series": "에비뉴 · 플레인/네추럴/지오매트릭/키즈", "material": "프리미엄 실크벽지", "spec": {"size": "1.06m(W) × 15.5m(L) · 1롤 5평", "thick": "플레인·네추럴·지오매트릭·키즈", "fire": "항곰팡이·중금속 불검출·UL그린가드골드", "use": "포인트 벽·상업 공간"}, "price": "롤당 약 4.8만 원 (업체 공급가 기준)", "priceType": "ref", "priceSrc": "마코디 업체공급가 47,960원/롤", "spaces": ["카페", "사무실"], "zone": "E3", "store": "E3-02", "color": "#d8d2c4", "tip": "에비뉴는 컬러와 텍스처 폭이 넓은 프리미엄 라인입니다. 진한 컬러는 이음매 처리를 꼼꼼히 확인하세요.", "kw": "개나리벽지 에비뉴 프리미엄 실크벽지 지오매트릭", "official": {"label": "GNI개나리벽지 공식 홈페이지", "url": "https://www.gniwallpaper.com/"}},
    // ── 타일·석재 ──
    {"id": "t1", "cat": "tile", "brandId": "younhyun", "brand": "윤현상재", "name": "이모션 화이트 (포세린 600각)", "series": "EMOTION WHITE", "material": "포세린 타일(자기질, 무광)", "spec": {"size": "600×600mm", "thick": "무광 포세린", "fire": "불연(자기질) · 실내용", "use": "거실·욕실 바닥·벽"}, "price": "2021년 시공 사례 ㎡당 약 2.5만 원 · 현재 가격은 견적 문의", "priceType": "ref", "priceSrc": "시공 사례 소개(2021년 기준, 현재 변동 가능)", "spaces": ["주거", "카페"], "zone": "B1", "store": "B1-01", "color": "#f0efe9", "tip": "무광 포세린은 폴리싱보다 덜 미끄럽고 거실 바닥에 많이 씁니다. 줄눈은 밝은 그레이가 무난합니다.", "kw": "윤현상재 이모션 화이트 포세린 600각 거실 타일 무광", "official": {"label": "윤현상재 타일 제품 목록", "url": "https://younhyun.com/html/sub03/sub03_0301.php"}},
    {"id": "t2", "cat": "tile", "brandId": "younhyun", "brand": "윤현상재", "name": "튠 스노우 소프트 (600×1200)", "series": "TUNE SNOW SOFT", "material": "포세린 타일(이탈리아산, 자기질)", "spec": {"size": "600×1200mm", "thick": "소프트 매트", "fire": "불연(자기질) · 벽·바닥 겸용", "use": "주방·욕실 벽·바닥"}, "price": "대리점·온라인몰 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "카페"], "zone": "B1", "store": "B1-02", "color": "#eceae3", "tip": "600×1200 대형 타일은 2인 시공이 기본이고, 줄눈 폭을 좁게 잡을수록 깔끔합니다.", "kw": "윤현상재 튠 스노우 소프트 600x1200 포세린 이탈리아", "official": {"label": "윤현상재 타일 제품 목록", "url": "https://younhyun.com/html/sub03/sub03_0301.php"}},
    {"id": "t3", "cat": "tile", "brandId": "younhyun", "brand": "윤현상재", "name": "빅 슬래브 — 무스첼칼크 내추럴", "series": "BIG SLAB · ANATOLIA", "material": "대형 포세린 슬래브(BIG SLAB)", "spec": {"size": "빅 슬래브 · 규격은 제품별 상이", "thick": "대형 슬래브", "fire": "불연 · 벽·바닥 겸용", "use": "아트월·주방 상판·로비"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["사무실", "주거"], "zone": "E4", "store": "E4-01", "color": "#d9d4c8", "tip": "빅 슬래브는 흡착판 2인 이상 시공이 필요하고 절단·운반비를 따로 확인하세요.", "kw": "윤현상재 빅슬래브 무스첼칼크 아나톨리아 대형 타일", "official": {"label": "윤현상재 타일 제품 목록", "url": "https://younhyun.com/html/sub03/sub03_0301.php"}},
    {"id": "t4", "cat": "tile", "brandId": "inus", "brand": "이누스", "name": "CeraMax 600×600 도기질 타일", "series": "CeraMax", "material": "도기질 타일(국내 공장 생산)", "spec": {"size": "600×600mm", "thick": "도기질", "fire": "불연(도기질)", "use": "욕실 벽·바닥"}, "price": "대리점·욕실 패키지 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거"], "zone": "B1", "store": "B1-03", "color": "#e7e3da", "tip": "국내 공장 생산 600×600 도기질 타일로, 포슬레인 600×600 대비 시공이 수월하다고 이누스가 안내합니다.", "kw": "이누스 CeraMax 600각 도기질 타일 욕실 국내생산", "official": {"label": "이누스 타일 소개", "url": "https://www.theinus.co.kr/html/02/02.php"}},
    {"id": "t5", "cat": "tile", "brandId": "inus", "brand": "이누스", "name": "Gallery Bath 컬렉션", "series": "ART · EFFECT · CRAFT 시리즈", "material": "도자기질 타일", "spec": {"size": "시리즈별 상이", "thick": "도자기질", "fire": "불연", "use": "욕실 벽·포인트"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "카페"], "zone": "B1", "store": "B1-02", "color": "#cfd6d2", "tip": "이누스는 18년 연속 한국품질만족지수 도자기질타일 부문 1위를 수상했습니다(이누스 안내).", "kw": "이누스 Gallery Bath 도자기질 타일 욕실 아트 효과 크래프트", "official": {"label": "이누스 타일 소개", "url": "https://www.theinus.co.kr/html/02/02.php"}},
    {"id": "t6", "cat": "tile", "brandId": "inus", "brand": "이누스", "name": "포슬레인 타일 (Italian Experience)", "series": "Italian Experience", "material": "포슬레인 타일(자기질, 흡수율 1% 이하)", "spec": {"size": "규격별 상이(대형 600×1200 등)", "thick": "포슬레인", "fire": "불연 · 벽·바닥 모두 시공 가능", "use": "주방·욕실·거실 바닥"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실"], "zone": "E4", "store": "E4-02", "color": "#ddd8cf", "tip": "흡수율 1% 이하 자기질이라 벽과 바닥 모두 시공할 수 있습니다.", "kw": "이누스 포슬레인 이태리 타일 자기질 흡수율", "official": {"label": "이누스 타일 소개", "url": "https://www.theinus.co.kr/html/02/02.php"}},
    {"id": "t7", "cat": "tile", "brandId": "daelim", "brand": "대림바스", "name": "포세린 타일 시리즈 A — TWS001", "series": "TWS001 300×600 · THS001 600×600 · TLS001 600×1200", "material": "포세린 타일", "spec": {"size": "TWS001 300×600mm · THS001 600×600mm · TLS001 600×1200mm (1.44㎡ 단위)", "thick": "포세린", "fire": "불연", "use": "욕실 벽·바닥"}, "price": "욕실 패키지·대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거"], "zone": "E4", "store": "E4-03", "color": "#e9e6df", "tip": "대림바스 욕실 리모델링 패키지에 포함되는 포세린 타일 라인입니다. 규격별로 1.44㎡ 단위입니다.", "kw": "대림바스 포세린 타일 시리즈A TWS001 THS001 TLS001 욕실", "official": {"label": "대림바스 2025 카탈로그(PDF)", "url": "https://www.daelimbath.com/upload/down/2025_bk_bath_catalog_2.pdf"}},
    {"id": "t8", "cat": "tile", "brandId": "daelim", "brand": "대림바스", "name": "포세린 타일 시리즈 B — TLS004", "series": "TLS004 600×1200 · THS004 600×600 · TBS001N 300×300", "material": "포세린 타일", "spec": {"size": "TLS004 600×1200mm · THS004 600×600mm · TBS001N 300×300mm(바닥)", "thick": "포세린", "fire": "불연", "use": "욕실 바닥·벽"}, "price": "욕실 패키지·대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거"], "zone": "N2", "store": "N2-01", "color": "#d6d3cc", "tip": "바닥 타일(TBS001N)은 300×300mm로 작아 욕실 물매 잡기에 유리합니다.", "kw": "대림바스 포세린 시리즈B 바닥타일 TBS001N TLS004", "official": {"label": "대림바스 2025 카탈로그(PDF)", "url": "https://www.daelimbath.com/upload/down/2025_bk_bath_catalog_2.pdf"}},
    {"id": "t9", "cat": "tile", "brandId": "hyundai", "brand": "현대L&C", "name": "칸스톤 루나 화이트 — 엔지니어드스톤", "series": "WI763 · 루나 화이트(무광)", "material": "엔지니어드스톤(석영 90% + 불포화 폴리에스터 수지·안료, 진공 압착)", "spec": {"size": "3,050×1,400mm · 두께 12T/20T", "thick": "12T 28.8kg/㎡ · 20T 48.9kg/㎡", "fire": "GREEN GUARD·SCS·LEED·NSF 인증 · 15년 품질보증", "use": "주방 상판·아일랜드·벽체"}, "price": "가격표 비공개 · 대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "카페"], "zone": "N2", "store": "N2-02", "color": "#e3e0d8", "tip": "판 크기가 디자인마다 달라 상판 이음 개수가 달라집니다. 3.3m 긴 판이면 일자 상판을 한 장으로 뽑습니다.", "kw": "현대L&C 칸스톤 엔지니어드스톤 루나 화이트 WI763 주방상판 인조대리석", "official": {"label": "현대L&C 칸스톤 제품사양", "url": "https://www.khanstone.co.kr/collection/spec.php"}},
    {"id": "t10", "cat": "tile", "brandId": "kccglass", "brand": "KCC글라스", "name": "SENSTONE-QUARTZ (엔지니어드 스톤)", "series": "SENSTONE-QUARTZ", "material": "석영계 천연 강화석(엔지니어드 스톤)", "spec": {"size": "20(T) × 1,600(W) × 3,200(L)mm 外", "thick": "20mm", "fire": "흡수율 낮음·위생적(불연 표기 없음)", "use": "주방 상판·벽·가구 상판·바닥재"}, "price": "견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실"], "zone": "N2", "store": "N2-03", "color": "#dad8d2", "tip": "흡수율이 매우 낮아 위생적이고 패턴 균일성이 높습니다(KCC글라스 안내).", "kw": "KCC글라스 센스톤 쿼츠 SENSTONE-QUARTZ 엔지니어드스톤 주방상판", "official": {"label": "KCC글라스 인테리어스톤", "url": "https://www.kccglass.co.kr/products/interiorStone.do"}},
    // ── 인테리어 필름 ──
    {"id": "f1", "cat": "film", "brandId": "lxzin", "brand": "LX Z:IN", "name": "베니프 콘크리트/모르타르 ML93", "series": "BENIF · 콘크리트/모르타르(방염)", "material": "인테리어 필름(PVC, 방염)", "spec": {"size": "롤 단위 · ㎡당 약 2.4만 원대(업체 공급가)", "thick": "방염 사양", "fire": "방염(한국소방산업기술원 방염 승인) · 건축자재 최우수등급", "use": "카페·쇼룸 벽·기둥"}, "price": "㎡당 약 2.4만 원(업체 공급가) · 시공 별도", "priceType": "ref", "priceSrc": "마코디 업체공급가 1,441,990원/롤(㎡당 23,650원)", "spaces": ["카페", "사무실"], "zone": "E3", "store": "E3-01", "color": "#8f9190", "tip": "거친 콘크리트 질감은 카페·쇼룸 벽과 기둥에 쓰면 공간에 무게감을 줍니다.", "kw": "LX Z:IN 베니프 콘크리트 모르타르 ML93 방염 인테리어필름", "official": {"label": "LX Z:IN 인테리어필름 제품 페이지", "url": "https://www.lxzin.com/zin/category/a120000?mcate=a120700"}},
    {"id": "f2", "cat": "film", "brandId": "lxzin", "brand": "LX Z:IN", "name": "베니프 우드 — 월넛 CW152", "series": "BENIF · 우드 월넛 CW152(방염)", "material": "인테리어 필름(PVC, 우드 패턴, 방염)", "spec": {"size": "롤 단위 · ㎡당 약 2.4만 원대(업체 공급가)", "thick": "방염 사양", "fire": "방염(한국소방산업기술원 방염 승인)", "use": "문·가구·벽 리폼"}, "price": "㎡당 약 2.4만 원(업체 공급가) · 시공 별도", "priceType": "ref", "priceSrc": "마코디 업체공급가(㎡당 23,650원)", "spaces": ["사무실", "주거", "셀프"], "zone": "E3", "store": "E3-02", "color": "#6a4933", "tip": "문은 상·하 도어캡까지 감싸야 틈새가 안 보입니다. 경첩은 떼고 시공하세요.", "kw": "베니프 우드 월넛 CW152 방염 인테리어필름 문 리폼", "official": {"label": "LX Z:IN 인테리어필름 제품 페이지", "url": "https://www.lxzin.com/zin/category/a120000?mcate=a120700"}},
    {"id": "f3", "cat": "film", "brandId": "lxzin", "brand": "LX Z:IN", "name": "베니프 마블 ML95", "series": "BENIF · 마블(방염) ML95", "material": "인테리어 필름(PVC, 마블 패턴, 방염)", "spec": {"size": "롤 단위 · ㎡당 약 2.4만 원대(업체 공급가)", "thick": "방염 사양", "fire": "방염(한국소방산업기술원 방염 승인)", "use": "엘리베이터·카운터·벽"}, "price": "㎡당 약 2.4만 원(업체 공급가) · 시공 별도", "priceType": "ref", "priceSrc": "마코디 업체공급가(㎡당 23,650원)", "spaces": ["사무실", "카페"], "zone": "N1", "store": "N1-01", "color": "#ddd8ce", "tip": "엘리베이터 도어는 방염 성적서와 시공 후 모서리 마감을 확인하세요.", "kw": "베니프 마블 ML95 방염 대리석 필름 엘리베이터 카운터", "official": {"label": "LX Z:IN 인테리어필름 제품 페이지", "url": "https://www.lxzin.com/zin/category/a120000?mcate=a120700"}},
    {"id": "f4", "cat": "film", "brandId": "lxzin", "brand": "LX Z:IN", "name": "베니프 메탈 PME05", "series": "BENIF · 메탈(비방염) PME05", "material": "인테리어 필름(PVC, 메탈 패턴)", "spec": {"size": "롤 단위 · ㎡당 약 2.4만 원대(업체 공급가)", "thick": "메탈 패턴", "fire": "비방염(메탈 패턴은 방염 사양 아님)", "use": "주방·욕실 포인트"}, "price": "㎡당 약 2.4만 원(업체 공급가) · 시공 별도", "priceType": "ref", "priceSrc": "마코디 업체공급가(㎡당 23,650원)", "spaces": ["주거", "카페"], "zone": "N1", "store": "N1-02", "color": "#b1a289", "tip": "메탈 특유의 질감은 물·금속이 많은 주방·욕실에 어울립니다. 다만 메탈 패턴은 비방염입니다.", "kw": "베니프 메탈 PME05 비방염 인테리어필름 주방", "official": {"label": "LX Z:IN 인테리어필름 제품 페이지", "url": "https://www.lxzin.com/zin/category/a120000?mcate=a120700"}},
    {"id": "f5", "cat": "film", "brandId": "hyundai", "brand": "현대L&C", "name": "보닥 우드 — SPW43 Oak", "series": "Bodaq 우드 · SPW43 Oak / SPW90 African Teak", "material": "인테리어필름(PVC 점착형, 우드 패턴)", "spec": {"size": "롤 제품 · 카탈로그 400여 패턴", "thick": "우드 컬렉션(Optical/Long/Origin/Premium/Standard Wood)", "fire": "방염·친환경 인증 제품 운영(패턴별 방염 표기)", "use": "문·가구·벽면"}, "price": "유통점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실"], "zone": "E3", "store": "E3-03", "color": "#a4794c", "tip": "보닥 2026-2027 카탈로그는 24개 컬렉션으로 나뉩니다. 같은 우드라도 결 방향을 통일하세요.", "kw": "현대L&C 보닥 BODAQ 우드 오크 SPW43 SPW90 인테리어필름", "official": {"label": "현대L&C 보닥 제품 갤러리", "url": "https://www.ebodaq.com/Gallery/Gallery/Index"}},
    {"id": "f6", "cat": "film", "brandId": "hyundai", "brand": "현대L&C", "name": "보닥 스톤&마블 — NS202 Travertine", "series": "Bodaq · NS202 Travertine / PM019 Venato", "material": "인테리어필름(스톤·마블 패턴)", "spec": {"size": "롤 제품", "thick": "Premium Marble / Stone & Marble", "fire": "방염·친환경 인증 제품 운영", "use": "카운터·벽·엘리베이터"}, "price": "유통점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["사무실", "카페"], "zone": "N1", "store": "N1-01", "color": "#c7c3b9", "tip": "스톤 패턴은 패턴 반복(리핏) 간격을 맞춰 이어 붙이면 이음매가 덜 보입니다.", "kw": "보닥 스톤 마블 NS202 트라버틴 PM019 베나토 인테리어필름", "official": {"label": "현대L&C 보닥 제품 갤러리", "url": "https://www.ebodaq.com/Gallery/Gallery/Index"}},
    {"id": "f7", "cat": "film", "brandId": "hyundai", "brand": "현대L&C", "name": "보닥 내추럴 서피스 — SF802 Chevron", "series": "Bodaq · SF802 Chevron / VM905 Champagne", "material": "인테리어필름(패브릭·메탈·레더 텍스처)", "spec": {"size": "롤 제품", "thick": "Natural Surface(Soft/Natural/Real Fabric, Velvet Metal 등)", "fire": "방염·비방염 패턴 구분 표기", "use": "피팅룸·카운터·벽 포인트"}, "price": "유통점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["카페", "사무실"], "zone": "N1", "store": "N1-02", "color": "#b9a88f", "tip": "패브릭·벨벳메탈은 빛 각도에 따라 색이 달라 보입니다. 큰 샘플로 확인하세요.", "kw": "보닥 내추럴 서피스 SF802 쉐브론 VM905 샴페인 벨벳메탈 패브릭", "official": {"label": "현대L&C 보닥 제품 갤러리", "url": "https://www.ebodaq.com/Gallery/Gallery/Index"}},
    {"id": "f8", "cat": "film", "brandId": "samsung", "brand": "삼성 인테리어필름", "name": "소이프 (SOIF) 플랫 매트", "series": "SOIF · 플랫 애쉬/아이보리/베이지/그레이지/그레이/차콜", "material": "PVC 인테리어필름(특수 매트 코팅)", "spec": {"size": "롤 1BOX 1,220mm × 30m", "thick": "이형지 제거 후 0.18mm", "fire": "친환경(KCL 시험: 포름알데히드·톨루엔·VOC 적합) · 항균 시트 운영", "use": "벽·문·가구 리폼"}, "price": "롤 가격 취급점 문의 · 10cm 샘플 1,320원(오늘의집)", "priceType": "quote", "priceSrc": "오늘의집 샘플 가격 · 롤 가격 미확인", "spaces": ["주거", "사무실", "셀프"], "zone": "E3", "store": "E3-01", "color": "#cfc8bb", "tip": "포름알데히드·톨루엔·VOC 3종 배출 시험을 통과한 친환경 필름입니다(KCL 인증 안내).", "kw": "삼성 인테리어필름 소이프 SOIF 플랫 매트 1220 30m 친환경 항균", "official": {"label": "인쇼스토어 소이프 제품 페이지(취급점)", "url": "https://inshowstore.com/products/film/"}},
    // ── 바닥재·마루 ──
    {"id": "d1", "cat": "floor", "brandId": "dongwha", "brand": "동화자연마루", "name": "진 오리진 강마루 (구 나투스진)", "series": "진(구 나투스진) · 7T×98×805mm", "material": "강마루(섬유판 코어·친환경 NAF보드, 클릭형 혀·홈)", "spec": {"size": "7(T)×98(W)×805(L)mm · 1박스 39pcs 3.116㎡(0.943평)", "thick": "7mm", "fire": "친환경 NAF보드(무첨가 포름알데히드)", "use": "거실·침실 바닥"}, "price": "박스(3.116㎡)당 약 9.8만 원(판매처 참고가)", "priceType": "ref", "priceSrc": "마루올 98,000원/박스", "spaces": ["주거", "사무실"], "zone": "B3", "store": "B3-01", "color": "#8a6a4a", "tip": "2024년 2월부터 브랜드명에서 나투스가 빠져 진·듀오·강으로 안내됩니다. 매장에서 구 이름으로도 통합니다.", "kw": "동화자연마루 나투스진 진 오리진 강마루 NAF 클릭 805", "official": {"label": "동화자연마루 공식 제품", "url": "https://www.greendongwha.com/productInfo/allProduct.asp"}},
    {"id": "d2", "cat": "floor", "brandId": "dongwha", "brand": "동화자연마루", "name": "진 그란데 (구 나투스진 그란데)", "series": "진 그란데 · 325×810×7mm 석재 패턴", "material": "강마루(NAF 코어, 광폭 석재 패턴)", "spec": {"size": "325×810×7(T)mm · 1박스 12pcs 3.159㎡(0.956평)", "thick": "7mm", "fire": "친환경 SE0/NAF 코어 · 생활방수 표면재", "use": "거실·타일 대체 바닥"}, "price": "박스(3.159㎡)당 약 7.0~7.4만 원(판매처 참고가)", "priceType": "ref", "priceSrc": "내가햇집 70,200원(정가 74,000원)", "spaces": ["주거", "카페"], "zone": "B3", "store": "B3-01", "color": "#d8d1c4", "tip": "타일 같은 석재 무늬 광폭 강마루로 12가지 패턴(마블 화이트·코지 그레이 등)이 있습니다.", "kw": "동화자연마루 나투스진 그란데 진 그란데 석재 강마루 325 810", "official": {"label": "동화자연마루 공식 제품", "url": "https://www.greendongwha.com/productInfo/allProduct.asp"}},
    {"id": "d3", "cat": "floor", "brandId": "dongwha", "brand": "동화자연마루", "name": "진 테라 (구 나투스진 테라)", "series": "진 테라 · 161×1215×7.5T", "material": "강마루", "spec": {"size": "161×1215×7.5(T)mm · 1박스 16pcs 0.947평", "thick": "7.5mm", "fire": "친환경 자재", "use": "거실·카페 바닥"}, "price": "판매처·대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "카페"], "zone": "B3", "store": "B3-02", "color": "#b08a5d", "tip": "길이 1215mm로 긴 편이라 시공 후 이음매가 적어 보입니다. 패턴이 바닐라·월넛·티크 등 10가지입니다.", "kw": "동화자연마루 나투스진 테라 진 테라 161 1215 강마루", "official": {"label": "동화자연마루 공식 제품", "url": "https://www.greendongwha.com/productInfo/allProduct.asp"}},
    {"id": "d4", "cat": "floor", "brandId": "lxzin", "brand": "LX Z:IN", "name": "에디톤 마루 — 새들러 오크", "series": "EDW7773 · 새들러 오크", "material": "강마루(NSC 코어: 천연석 분말 60~70% + 고분자 수지)", "spec": {"size": "5.0(T)×180(W)×1,220(L)mm", "thick": "5.0mm", "fire": "TrueMatte 무광 · 열전도율 자사 강마루 대비 약 4배(LX 테스트)", "use": "거실·아파트 바닥"}, "price": "박스당 약 5.9만 원 (업체 공급가, EDW7771 기준)", "priceType": "ref", "priceSrc": "마코디 EDW7771 59,290원/박스(㎡당 38,500원)", "spaces": ["주거", "사무실"], "zone": "B3", "store": "B3-02", "color": "#c9a97c", "tip": "무광 트루매트 표면이라 자연광에서 번들거림이 적습니다. 밀 그레이(EDW7772) 등 컬러가 다양합니다.", "kw": "LX Z:IN 에디톤 마루 새들러 오크 EDW7773 NSC 강마루", "official": {"label": "LX Z:IN 에디톤 마루 제품 페이지", "url": "https://www.lxzin.com/zin/product/101682"}},
    {"id": "d5", "cat": "floor", "brandId": "lxzin", "brand": "LX Z:IN", "name": "에디톤 스톤 — 솔티 애쉬 스퀘어", "series": "EDT7724 · 솔티 애쉬 스퀘어 600×600", "material": "에디톤 스톤(타일형 마루)", "spec": {"size": "600×600mm (스퀘어)", "thick": "타일형 규격", "fire": "무광 표면", "use": "주방·현관·다용도실 바닥"}, "price": "LX Z:IN 대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "상가"], "zone": "B3", "store": "B3-03", "color": "#c4bfb5", "tip": "타일 대신 600각으로 깔아 줄눈 없이 이어지는 바닥을 만들 수 있습니다.", "kw": "LX Z:IN 에디톤 스톤 솔티 애쉬 스퀘어 600x600 타일형", "official": {"label": "LX Z:IN 에디톤(바닥재) 카테고리", "url": "https://www.lxzin.com/zin/category/a060000?mcate=a060100"}},
    {"id": "d6", "cat": "floor", "brandId": "hansol", "brand": "한솔홈데코", "name": "SB마루 (SB스톤 스퀘어800)", "series": "SB마루_스톤 스퀘어800 · 무이네화이트 등", "material": "SB마루(SB 코어 — 내수성 섬유판, SB강은 HPL 표면)", "spec": {"size": "SB스톤 스퀘어 800 등 · 제품별 상이", "thick": "SB강(HPL) / SB일반(올레핀 시트)", "fire": "친환경 최고 등급 F★★★★ · HB·환경마크·KS 인증", "use": "거실·아파트 바닥"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거"], "zone": "B3", "store": "B3-01", "color": "#a08a70", "tip": "SB마루는 습기와 충격에 강한 보드 베이스를 쓰는 한솔홈데코의 강마루 라인입니다.", "kw": "한솔홈데코 SB마루 SB스톤 스퀘어800 HPL F4 강마루", "official": {"label": "한솔홈데코 공식 제품", "url": "https://www.hansolhomedeco.co.kr/"}},
    {"id": "d7", "cat": "floor", "brandId": "eagon", "brand": "이건마루", "name": "세라 강마루", "series": "세라 · 7.5×95×800mm", "material": "강마루(내수합판 + 고강도 HPM)", "spec": {"size": "7.5(T)×95(W)×800(L)mm · 1박스 42장 3.19㎡(1평)", "thick": "7.5mm", "fire": "친환경 강마루", "use": "거실·방 바닥"}, "price": "박스당 약 8.6만 원(판매처 참고가)", "priceType": "ref", "priceSrc": "마루올 86,000원/박스", "spaces": ["주거"], "zone": "B3", "store": "B3-02", "color": "#b7946a", "tip": "세라·세라 플렉스·세라 블렌딩 등 라인이 나뉩니다. 찍힘·눌림에 강한 제품이라는 안내입니다.", "kw": "이건마루 세라 강마루 7.5 95 800 HPM", "official": {"label": "이건마루 공식대리점", "url": "http://eagonmaru.co.kr/"}},
    {"id": "d8", "cat": "floor", "brandId": "lxzin", "brand": "LX Z:IN", "name": "지아자연애 시트 장판 — 웜 브릭", "series": "ZJ44861-22 · 웜 브릭", "material": "PVC 시트 장판(프리미엄 2.2T)", "spec": {"size": "2.2(T)×1,830(W)×30(L)m · 1롤 54.9㎡", "thick": "2.2mm", "fire": "LX Z:IN 바닥재 시트", "use": "임대 상가·주거 바닥"}, "price": "롤당 약 77.8만 원(업체 공급가, ㎡당 약 1.4만 원)", "priceType": "ref", "priceSrc": "마코디 778,030원/롤(㎡당 14,190원)", "spaces": ["주거", "셀프"], "zone": "B3", "store": "B3-03", "color": "#a5826a", "tip": "장판은 롤 폭 1.83m에 맞춰 재단 방향을 정하면 이음매를 줄일 수 있습니다.", "kw": "LX Z:IN 지아자연애 장판 시트 웜브릭 ZJ44861 1830 30m", "official": {"label": "LX Z:IN 바닥재(시트) 카테고리", "url": "https://www.lxzin.com/zin/category/a060000?mcate=a060300"}},
    // ── 조명·스위치 ──
    {"id": "l1", "cat": "lighting", "brandId": "legrand", "brand": "르그랑", "name": "갈리온 Up 1구 스위치 (프레임리스)", "series": "Galion Up · Matt White/Champagne 등", "material": "유리섬유 강화 폴리카보네이트(PC) · 벌집 구조", "spec": {"size": "86×87.2mm · 16AX 250V · 1~4구 1로/3로 겸용", "thick": "두께 8mm(가장자리 4.5mm)", "fire": "iF 디자인 어워드 2024 · 프레임리스", "use": "주거·상가 스위치"}, "price": "1구 23,200원~(소비자가 39,000원)", "priceType": "ref", "priceSrc": "클린(KLEAN) 판매가", "spaces": ["주거", "사무실"], "zone": "E1", "store": "E1-01", "color": "#f1f0ec", "tip": "프레임리스 모델은 갈리온 전용 매입박스가 필요합니다. 아테오·두씨 박스와 호환되지 않습니다.", "kw": "르그랑 갈리온 Up Galion 프레임리스 스위치 유럽형", "official": {"label": "르그랑코리아 갈리온 Up 제품 페이지", "url": "https://www.legrand.co.kr/ko/%EC%A0%9C%ED%92%88/galion-up"}},
    {"id": "l2", "cat": "lighting", "brandId": "legrand", "brand": "르그랑", "name": "아테오 (Arteor) 모듈 스위치·콘센트", "series": "Arteor · Full Colour / Two Tone", "material": "모듈형 배선기구(플레이트+유닛 조합)", "spec": {"size": "국내용 1개용 92×127mm · 2개용 127×127mm · AC250V 16A", "thick": "2M·3M·4M·6M 모듈", "fire": "9가지 색상 조합(화이트·마그네슘·소프트알루·샴페인·다크브론즈·그라파이트)", "use": "하이엔드 주택·호텔"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실", "카페"], "zone": "N3", "store": "N3-01", "color": "#cfd2d4", "tip": "국내용 아테오는 KS 규격으로 국내 표준 매입박스에 설치합니다. 유럽형과 서로 바꿔 쓸 수 없습니다.", "kw": "르그랑 아테오 Arteor 모듈 스위치 콘센트 유럽형 하이엔드", "official": {"label": "르그랑코리아 아테오 컬렉션", "url": "https://www.legrand.co.kr/en/products/switches-and-sockets/arteor/arteor-collection"}},
    {"id": "l3", "cat": "lighting", "brandId": "jung", "brand": "융(JUNG)", "name": "LS990 스위치 (메탈/듀로플라스틱)", "series": "LS 990 · 1구/3회로/USB 콘센트", "material": "독일 JUNG LS990 모듈형 배선기구", "spec": {"size": "유럽형 1구·3회로 등 · 220V · KC SW04010-6002", "thick": "모듈형", "fire": "독일 프리미엄 배선기구(제조국 GERMANY)", "use": "주택·카페 포인트"}, "price": "1구 메탈 91,300원~ · 3회로 듀로플라스틱 103,400원 · 메탈 3회로 152,900원(29CM)", "priceType": "ref", "priceSrc": "29CM 판매가", "spaces": ["주거", "카페"], "zone": "N3", "store": "N3-02", "color": "#c9b285", "tip": "LS990은 모듈 조합형이라 필요한 유닛을 골라 플레이트에 조립합니다. 유럽형 박스 규격을 먼저 확인하세요.", "kw": "융 JUNG LS990 유럽형 스위치 메탈 듀로플라스틱 독일", "official": {"label": "융코리아 LS 라인", "url": "https://www.jung-korea.com/lookbook/list.html?cate_no=106"}},
    {"id": "l4", "cat": "lighting", "brandId": "panasonic", "brand": "파나소닉", "name": "플래티마 (FLATIMA) 스위치·콘센트", "series": "Flatima Silver / Gold · 39종 규격", "material": "알루미늄 헤어라인 플레이트 + 스위치 몸체 파나소닉(일본 생산)", "spec": {"size": "1개용 80×125mm · 2개용 126×125mm · 16A 250V", "thick": "실버·골드(샴페인 골드)", "fire": "2009 iF 디자인 어워드 · 4점 잠금식 안전콘센트", "use": "호텔·고급 주택"}, "price": "1구 스위치 19,300원 · 2구 콘센트 14,000원(판매처 참고가)", "priceType": "ref", "priceSrc": "라이트피아·클린 판매가", "spaces": ["주거", "사무실"], "zone": "E1", "store": "E1-02", "color": "#b7b3a5", "tip": "푸시 ON/OFF 방식이고, 누전·방우 제품은 알루미늄이 아닌 화이트 플라스틱입니다.", "kw": "파나소닉 신동아 플래티마 알루미늄 스위치 콘센트 호텔", "official": {"label": "라이트피아 제품 페이지(취급점)", "url": "https://www.lightingpia.com/goods/goods_view.php?goodsNo=1000003663"}},
    {"id": "l5", "cat": "lighting", "brandId": "philips", "brand": "필립스", "name": "메이슨 다운라이트 (Philips Meson)", "series": "Meson Downlight · 7W", "material": "PC(폴리카보네이트) 하우징 · 일체형 LED", "spec": {"size": "7W · 500/550lm · 3000/4000/6500K · 타공 7종(3~8인치)", "thick": "매입형 IP20 · IK03", "fire": "3000K·4000K·6500K 3가지 색온도", "use": "주거·사무실·매장 다운라이트"}, "price": "3인치 4,800원~(소노조명, 모델·와트별 상이)", "priceType": "ref", "priceSrc": "소노조명 판매가", "spaces": ["주거", "사무실", "카페"], "zone": "E1", "store": "E1-03", "color": "#eef0f1", "tip": "타공 지름이 80mm(3인치)부터 200mm(8인치)까지 7종입니다. 기존 타공 크기부터 확인하세요.", "kw": "필립스 메이슨 다운라이트 Meson LED 3인치 6인치 3000K 4000K", "official": {"label": "Signify(필립스) 제품 페이지", "url": "https://www.signify.com/ko-kr/prof/indoor-luminaires/downlights/philips-meson-downlight/LP_CF_8773921_EU/family"}},
    {"id": "l6", "cat": "lighting", "brandId": "philips", "brand": "필립스", "name": "DLS020B 다운라이트 15W/20W (6인치)", "series": "DLS020B · 고효율 매입등", "material": "일체형 LED 매입등", "spec": {"size": "타공 150mm(6인치) · 15W 1680lm / 20W 2100lm", "thick": "매입등", "fire": "전구색·주백색·주광색 선택", "use": "거실·상가 기본 조명"}, "price": "15,000원~(소노조명)", "priceType": "ref", "priceSrc": "소노조명 판매가", "spaces": ["주거", "사무실"], "zone": "N3", "store": "N3-03", "color": "#e6e8e9", "tip": "6인치 고효율 모델이라 넓은 거실·매장의 기본등으로 밝기가 넉넉합니다.", "kw": "필립스 DLS020B 다운라이트 6인치 15W 20W 고효율 매입등", "official": {"label": "소노조명 제품 페이지(취급점)", "url": "https://sonolighting.com/product/detail.html?cate_no=293&display_group=1&product_no=7341"}},
    {"id": "l7", "cat": "lighting", "brandId": "ledvance", "brand": "LEDVANCE", "name": "SMART+ WiFi 원형 방등 60W", "series": "오스람 LEDVANCE SMART+ WiFi 60W(G3)", "material": "LED 일체형 방등(리모컨·WiFi)", "spec": {"size": "원형 60W · 색온도 2700~6500K", "thick": "밝기·색상 조절", "fire": "스마트폰 앱·리모컨·음성제어", "use": "거실·방·카페"}, "price": "최저가 약 4.9만 원(에누리, 2027-01-01 기준)", "priceType": "ref", "priceSrc": "에누리 가격비교 최저가 48,640원", "spaces": ["주거", "카페"], "zone": "E1", "store": "E1-03", "color": "#dfe3e6", "tip": "같은 LEDVANCE 안에서도 구형과 신형(G3) 앱이 다릅니다. 박스의 G3 표기를 확인하세요.", "kw": "오스람 레드밴스 LEDVANCE 스마트 방등 60W WIFI 리모컨 색변환", "official": {"label": "LEDVANCE 코리아", "url": "https://www.ledvance.com/ko-kr/"}},
    // ── 철물·몰딩 ──
    {"id": "h1", "cat": "hardware", "brandId": "yerim", "brand": "예림", "name": "40 걸레받이몰딩 (9T×40×2,440mm)", "series": "예림 몰딩 · 40 걸레받이몰딩", "material": "MDF 몰딩(E0 등급 자재)", "spec": {"size": "9T×40×2,440mm · 1개", "thick": "9mm", "fire": "E0 등급 자재", "use": "벽·바닥 경계 마감"}, "price": "개당 3,630원(VAT 포함)", "priceType": "ref", "priceSrc": "자재로 판매가", "spaces": ["주거", "셀프"], "zone": "B3", "store": "B3-03", "color": "#e8e4dc", "tip": "30·40·60·70·80·90mm 폭이 있고 10m 시공에 약 5개가 필요합니다. 코너 재단 몫을 더 잡으세요.", "kw": "예림 몰딩 40 걸레받이몰딩 2440 E0", "official": {"label": "자재로 예림 제품 페이지", "url": "https://zzro.io/materials/SMMB-2611-0023/%EC%98%88%EB%A6%BC-40%EA%B1%B8%EB%A0%88%EB%B0%9B%EC%9D%B4%EB%AA%B0%EB%94%A9"}},
    {"id": "h2", "cat": "hardware", "brandId": "yerim", "brand": "예림", "name": "40 평문선 몰딩 (12T×40×2,440mm)", "series": "예림 몰딩 · 40 평문선", "material": "MDF 몰딩(E0 등급 자재)", "spec": {"size": "12T×40×2,440mm · 1개", "thick": "12mm", "fire": "E0 등급 자재", "use": "문·창 둘레 마감"}, "price": "개당 3,960원(VAT 포함)", "priceType": "ref", "priceSrc": "자재로 판매가", "spaces": ["주거", "사무실"], "zone": "E2", "store": "E2-01", "color": "#e6e1d8", "tip": "문틀 주변은 평문선, 천장은 평몰딩, 바닥은 걸레받이로 자리가 다릅니다. 같은 색으로 맞추세요.", "kw": "예림 40 평문선 몰딩 2440 12T 문선", "official": {"label": "자재로 예림 제품 페이지", "url": "https://zzro.io/materials/SMMB-2611-0028/%EC%98%88%EB%A6%BC-40%ED%8F%89%EB%AC%B8%EC%84%A0"}},
    {"id": "h3", "cat": "hardware", "brandId": "younglim", "brand": "영림", "name": "걸레받이 몰딩 90×9 · 6전 60×9", "series": "영림 몰딩 · 10색 · 1본 2.4m", "material": "영림 몰딩(색상 10색)", "spec": {"size": "1본 2.4m · 90×9mm / 60×9mm · 강화걸레받이 80×15mm", "thick": "9mm", "fire": "영림 몰딩 색상 10색", "use": "벽·바닥 마감(강화마루용 별도)"}, "price": "90×9 4,700원 · 60×9 3,900원 · 강화걸레받이 80×15 6,400원 (1본, VAT 별도)", "priceType": "ref", "priceSrc": "영림우드 단가표(2026-12-29)", "spaces": ["주거", "셀프"], "zone": "E2", "store": "E2-02", "color": "#ece7df", "tip": "강화마루를 깐 바닥은 아래가 두꺼운 강화걸레받이(80×15)를 씁니다. 욕실·베란다는 PVC걸레받이를 쓰세요.", "kw": "영림 몰딩 걸레받이 90 60 강화걸레받이 2.4m 10색", "official": {"label": "영림우드(공식 유통사) 걸레받이 단가표", "url": "https://infill-wood.kr/groups/molding-baseboard.html"}},
    {"id": "h4", "cat": "hardware", "brandId": "hafele", "brand": "헤펠레", "name": "메탈라 105° 매립형 힌지 (소프트 클로징)", "series": "Metalla 105° · 3D 조절", "material": "가구용 매립형 힌지(3D 조절)", "spec": {"size": "메탈라 105° · 소프트 클로징 · 3D 조절", "thick": "매립형", "fire": "가구 도어용 경첩", "use": "주방·수납장 도어"}, "price": "대리점·온라인몰 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실"], "zone": "E2", "store": "E2-03", "color": "#b9bcc0", "tip": "소프트 클로징과 3D 조절이 기본이라 도어 틈새를 현장에서 맞추기 쉽습니다.", "kw": "헤펠레 Häfele 메탈라 105 힌지 소프트클로징 3D 경첩", "official": {"label": "헤펠레코리아 가구 힌지", "url": "https://www.hafele.co.kr/ko/products/%ea%b0%80%ea%b5%ac%2c-%ed%82%a4%ec%b9%9c-%26-%ea%b1%b0%ec%8b%a4-%ec%86%94%eb%a3%a8%ec%85%98/%ea%b0%80%ea%b5%ac-%ed%9e%8c%ec%a7%80/46/"}},
    {"id": "h5", "cat": "hardware", "brandId": "hafele", "brand": "헤펠레", "name": "볼 베어링 런너 30kg 전체 인출형", "series": "가구 피팅 · 서랍 런너", "material": "서랍 런너(볼 베어링, 전체 인출)", "spec": {"size": "최대 하중 30kg · 풀 익스텐션", "thick": "서랍용", "fire": "가구용 피팅", "use": "주방·수납 서랍"}, "price": "대리점·온라인몰 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실"], "zone": "E2", "store": "E2-03", "color": "#a9adb2", "tip": "서랍 하중에 맞춰 25·30·40kg 런너 중 고르세요. 헤펠레는 매트릭스 UM A 30 같은 매립형 런너도 있습니다.", "kw": "헤펠레 볼베어링 런너 30kg 전체인출 서랍 런너", "official": {"label": "헤펠레코리아 서랍·런너", "url": "https://www.hafele.co.kr/ko/products/%ea%b0%80%ea%b5%ac%2c-%ed%82%a4%ec%b9%9c-%26-%ea%b1%b0%ec%8b%a4-%ec%86%94%eb%a3%a8%ec%85%98/%ec%84%9c%eb%9e%8d%2c-%ec%84%9c%eb%9e%8d-%ec%8b%9c%ec%8a%a4%ed%85%9c-%26-%eb%9f%b0%eb%84%88/42/"}},
    {"id": "h6", "cat": "hardware", "brandId": "blum", "brand": "블룸", "name": "CLIP top BLUMOTION 107° 힌지", "series": "CLIP top BLUMOTION · 107°/110°", "material": "가구용 힌지(BLUMOTION 댐핑 일체형)", "spec": {"size": "107° · 보스컵 깊이 11.5mm · 두께 15mm 이상 도어용", "thick": "매립형", "fire": "BLUMOTION 댐핑 내장", "use": "주방·수납장 도어"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실"], "zone": "E2", "store": "E2-01", "color": "#cfd3d6", "tip": "보스컵이 얕아 두께 15mm 이상 얇은 도어에도 쓸 수 있습니다. 오닉스 블랙 색상도 있습니다.", "kw": "블룸 Blum CLIP top BLUMOTION 107 힌지 댐핑 오닉스블랙", "official": {"label": "Blum CLIP top BLUMOTION", "url": "https://www.blum.com/kr/ko/products/hingesystems/clip-top-blumotion/overview/"}},
    {"id": "h7", "cat": "hardware", "brandId": "blum", "brand": "블룸", "name": "LEGRABOX (레그라박스) 박스 시스템", "series": "LEGRABOX pure / free / special edition", "material": "금속 서랍 박스 시스템(더블 박스)", "spec": {"size": "LEGRABOX pure / free / special edition", "thick": "커스터마이즈 서랍", "fire": "BLUMOTION·TIP-ON 모션 호환", "use": "주방·드레스룸 서랍"}, "price": "대리점 견적 문의", "priceType": "quote", "priceSrc": "", "spaces": ["주거", "사무실"], "zone": "E2", "store": "E2-02", "color": "#7c8084", "tip": "서랍면이 슬림한 금속 서랍입니다. AMBIA-LINE 내부 정리 시스템과 함께 쓰기 좋습니다.", "kw": "블룸 레그라박스 LEGRABOX 서랍 박스 시스템 주방", "official": {"label": "Blum 박스 시스템", "url": "https://www.blum.com/kr/ko/products/boxsystems/overview/"}},
    {"id": "h8", "cat": "hardware", "brandId": "angel", "brand": "엔젤금속", "name": "방문손잡이 B-1103 사틴니켈 (버튼형)", "series": "ANGEL B-1103", "material": "도어 하드웨어(방문손잡이·버튼형 잠금)", "spec": {"size": "사틴니켈 · 버튼형", "thick": "방문용", "fire": "국내 생산 도어 하드웨어", "use": "방·사무실 문"}, "price": "약 1.54만 원(정가 16,200원)", "priceType": "ref", "priceSrc": "CJ온스타일 할인가 15,390원", "spaces": ["주거", "사무실"], "zone": "E2", "store": "E2-01", "color": "#b0b3b6", "tip": "같은 버튼형에도 그레이·블랙·골드 색상이 있습니다. 문 두께와 백셋(문끝~손잡이 중심)을 먼저 재세요.", "kw": "엔젤금속 방문손잡이 B-1103 사틴니켈 버튼형", "official": {"label": "CJ온스타일 엔젤금속 브랜드관", "url": "https://display.cjonstyle.com/p/brand/00018135"}},
    {"id": "h9", "cat": "hardware", "brandId": "angel", "brand": "엔젤금속", "name": "방문 목문용 이지 경첩 1세트(3개)", "series": "ANGEL 목문 이지 경첩", "material": "목문용 경첩", "spec": {"size": "1세트 3개 · 화이트/골드 등", "thick": "목문용", "fire": "국내 생산", "use": "방·사무실 문"}, "price": "세트(3개)당 5,200~6,720원", "priceType": "ref", "priceSrc": "CJ온스타일 판매가", "spaces": ["주거", "셀프"], "zone": "E2", "store": "E2-02", "color": "#d9d6cf", "tip": "문 하나에 보통 경첩 3개를 씁니다. 세트 구성과 나사 길이를 확인하세요.", "kw": "엔젤금속 목문 이지 경첩 세트 3개 방문", "official": {"label": "CJ온스타일 엔젤금속 브랜드관", "url": "https://display.cjonstyle.com/p/brand/00018135"}}
  ];

  // 예시 AI 사진 4종 (키 없이 바로 결과를 보여 주는 예시 결과)
  var EXAMPLES = [
    {
      id: 'ex1', img: './examples/ex1.jpg', label: '테라코타 타일 벽', cat: '타일·석재',
      analysis: {
        material: '도기질 세라믹 타일(100각 소형 타일)',
        texture: '세미매트 · 미세한 요철과 옅은 유약 광택',
        tone: '테라코타 / 웜 브릭 (따뜻한 적갈색)',
        uses: ['카페 주방 벽', '베이커리 카운터', '주거 욕실 포인트'],
        price: '㎡당 2.5~7만 원 (타일 종류별, 시공비 별도 · 예상 참고)',
        category: '타일·석재',
        summary: '100×100mm 소형 도기 타일을 밝은 줄눈으로 시공한 벽면입니다. 세미매트 유약이라 빛 반사가 은은하고, 카페 주방과 베이커리 포인트 벽에 자주 쓰는 조합입니다.',
        similar: ['t1', 't2', 't4']
      }
    },
    {
      id: 'ex2', img: './examples/ex2.jpg', label: '월넛 강마루 바닥', cat: '바닥재·마루',
      analysis: {
        material: '강마루(무늬목 표면 + 합판 심재)',
        texture: '무광 우레탄 코팅 · 결이 살아 있는 평활면',
        tone: '다크 월넛 / 딥 브라운',
        uses: ['거실 바닥', '사무실·회의실', '카페 좌석 바닥'],
        price: '㎡당 3~5만 원대 (브랜드·규격별 · 예상 참고)',
        category: '바닥재·마루',
        summary: '짙은 월넛 무늬의 190mm 내외 폭 강마루를 길게 이어 깐 바닥입니다. 사무실·카페 좌석처럼 마모가 많은 곳은 마모층이 두꺼운 상업용 등급을 함께 비교해 보세요.',
        similar: ['d1', 'd7', 'd4']
      }
    },
    {
      id: 'ex3', img: './examples/ex3.jpg', label: '린넨 합지 벽지', cat: '벽지·도배',
      analysis: {
        material: '합지 벽지(린넨 직조 무늬)',
        texture: '무광 · 잔결이 느껴지는 패브릭 엠보',
        tone: '오트밀 / 웜 베이지',
        uses: ['거실·침실 벽', '카페 좌측 벽', '임대 상가 셀프 도배'],
        price: '롤당 3.4~4.8만 원 (판매처 참고가 · 예상)',
        category: '벽지·도배',
        summary: '베이지 계열 린넨 무늬의 합지 벽지입니다. 무늬가 작아 이음매가 덜 보이고, 셀프 도배나 임대 상가 원상복구용으로 무난합니다. 상가 소방 점검이 있으면 방염 등급을 확인하세요.',
        similar: ['w6', 'w4', 'w7']
      }
    },
    {
      id: 'ex4', img: './examples/ex4.jpg', label: '매트 콘크리트 필름', cat: '인테리어 필름',
      analysis: {
        material: 'PVC 인테리어 필름(콘크리트 패턴)',
        texture: '매트 · 미세 엠보, 손자국이 적음',
        tone: '시멘트 그레이 / 쿨 뉴트럴',
        uses: ['사무실 문·벽 리폼', '카페 카운터', '엘리베이터 도어(방염 사양)'],
        price: '㎡당 약 2.4만 원 (업체 공급가 기준 · 예상)',
        category: '인테리어 필름',
        summary: '시멘트 질감을 낸 매트 인테리어 필름입니다. 철거 없이 기존 문·벽을 덮는 리폼에 쓰이며, 상업 공간은 방염(1종) 사양과 성적서를 확인하세요.',
        similar: ['f1', 'f3', 'f6']
      }
    }
  ];

  // ═══════════════════════════════════════════════════════
  // 인덱스 · 유틸
  // ═══════════════════════════════════════════════════════
  var byId = {};
  MATERIALS.forEach(function (m) { byId[m.id] = m; });
  var zoneById = {}, districtById = {}, catById = {};
  ZONES.forEach(function (z) { zoneById[z.id] = z; });
  DISTRICTS.forEach(function (d) { districtById[d.id] = d; });
  CATS.forEach(function (c) { catById[c.id] = c; });

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function won(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function formatDateKR(v) {
    if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return '';
    var p = v.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    var days = ['일', '월', '화', '수', '목', '금', '토'];
    return v + ' (' + days[d.getDay()] + ')';
  }
  function catName(id) { return catById[id] ? catById[id].name : id; }
  function zoneOf(id) { return zoneById[id] || null; }
  function districtOfZone(zoneId) {
    var z = zoneById[zoneId];
    return z ? districtById[z.district] : null;
  }
  function zoneLabel(zoneId) {
    var z = zoneById[zoneId];
    if (!z) return '';
    return districtById[z.district].name + ' · ' + z.name;
  }
  function materialsOfZone(zoneId) { return MATERIALS.filter(function (m) { return m.zone === zoneId; }); }
  function storesOfZone(zoneId) {
    // 구역마다 데모 매장은 최대 3곳. 등록 자재 수에 맞춰 빈 매장이 생기지 않게 한다.
    var n = Math.min(3, Math.max(1, materialsOfZone(zoneId).length));
    var out = [];
    for (var i = 1; i <= n; i++) out.push(zoneId + '-' + (i < 10 ? '0' + i : String(i)));
    return out;
  }
  function materialsOfStore(code) { return MATERIALS.filter(function (m) { return m.store === code; }); }
  function kakaoUrl(z) { return 'https://map.kakao.com/link/search/' + encodeURIComponent(z.search); }
  function naverUrl(z) { return 'https://map.naver.com/p/search/' + encodeURIComponent(z.search); }
  function maskKey(k) {
    if (!k) return '';
    if (k.length <= 10) return k.slice(0, 2) + '••••';
    return k.slice(0, 6) + '••••' + k.slice(-4);
  }
  function store(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function remove(key) { try { localStorage.removeItem(key); } catch (e) {} }

  // ═══════════════════════════════════════════════════════
  // 상태
  // ═══════════════════════════════════════════════════════
  var state = {
    tab: 'explore',
    query: '',
    cat: 'all',
    brand: 'all',
    district: 'all',
    zone: null,
    mapZone: null,
    basket: [],
    geminiKey: '',
    req: { date: '', purpose: '카페', budget: '30만 원 이하', reply: '', memo: '', delivery: 'courier', build: false },
    analysis: null,
    aiStatus: 'idle',
    aiError: '',
    aiTrying: '',
    aiImage: ''
  };
  var view = [];

  // ── 저장값 불러오기 ──
  (function loadPersisted() {
    try {
      var b = JSON.parse(read(LS_BASKET) || '[]');
      if (Array.isArray(b)) state.basket = b.filter(function (id) { return !!byId[id]; });
    } catch (e) { state.basket = []; }
    var k = read(LS_KEY);
    if (k && typeof k === 'string') state.geminiKey = k.trim();
    try {
      var r = JSON.parse(read(LS_REQ) || 'null');
      if (r && typeof r === 'object') {
        ['date', 'purpose', 'budget', 'reply', 'memo', 'delivery'].forEach(function (f) {
          if (typeof r[f] === 'string') state.req[f] = r[f];
        });
        if (typeof r.build === 'boolean') state.req.build = r.build;
      }
    } catch (e) {}
    if (!/^\d{4}-\d{2}-\d{2}$/.test(state.req.date || '')) {
      var d = new Date(); d.setDate(d.getDate() + 3);
      state.req.date = ymd(d);
    }
    if (['courier', 'pickup', 'onsite'].indexOf(state.req.delivery) < 0) state.req.delivery = 'courier';
  })();

  function persistBasket() { store(LS_BASKET, JSON.stringify(state.basket)); }
  function persistReq() { store(LS_REQ, JSON.stringify(state.req)); }

  // ═══════════════════════════════════════════════════════
  // 토스트
  // ═══════════════════════════════════════════════════════
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  // ═══════════════════════════════════════════════════════
  // 탭
  // ═══════════════════════════════════════════════════════
  var TAB_IDS = ['explore', 'map', 'ai', 'basket'];
  function setTab(name) {
    if (TAB_IDS.indexOf(name) < 0) name = 'explore';
    state.tab = name;
    $all('.tab').forEach(function (btn) {
      var on = btn.id === 'tab-' + name;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
    });
    $all('.tabpanel').forEach(function (p) {
      p.hidden = p.id !== 'panel-' + name;
    });
    if (name === 'basket') renderBasket();
    if (name === 'map') renderMapDetail();
    if (name === 'ai') renderAI();
    try {
      if (window.history && history.replaceState) {
        history.replaceState(null, '', name === 'explore' ? location.pathname + location.search : '#' + name);
      }
    } catch (e) {}
  }

  // ═══════════════════════════════════════════════════════
  // 자재 탐색
  // ═══════════════════════════════════════════════════════
  function renderChips() {
    var catHtml = '<button class="chip" type="button" data-cat="all" aria-pressed="' + (state.cat === 'all') + '">전체</button>';
    CATS.forEach(function (c) {
      catHtml += '<button class="chip" type="button" data-cat="' + c.id + '" aria-pressed="' + (state.cat === c.id) + '">' + esc(c.name) + '</button>';
    });
    $('#catChips').innerHTML = catHtml;
    var distHtml = '<button class="chip" type="button" data-dist="all" aria-pressed="' + (state.district === 'all') + '">전체 상권</button>';
    DISTRICTS.forEach(function (d) {
      distHtml += '<button class="chip" type="button" data-dist="' + d.id + '" aria-pressed="' + (state.district === d.id) + '">' + esc(d.name) + '</button>';
    });
    $('#distChips').innerHTML = distHtml;
    var brandHtml = '<button class="chip" type="button" data-brand="all" aria-pressed="' + (state.brand === 'all') + '">전체 브랜드</button>';
    BRANDS.forEach(function (b) {
      brandHtml += '<button class="chip" type="button" data-brand="' + esc(b.id) + '" aria-pressed="' + (state.brand === b.id) + '">' + esc(b.name) + '</button>';
    });
    var bc = $('#brandChips');
    if (bc) bc.innerHTML = brandHtml;
  }

  function priceTagHtml(m) {
    return m.priceType === 'ref'
      ? '<span class="price-tag ref">참고가</span>'
      : '<span class="price-tag quote">견적 문의</span>';
  }

  function matches(m) {
    if (state.cat !== 'all' && m.cat !== state.cat) return false;
    if (state.brand !== 'all' && m.brandId !== state.brand) return false;
    var z = zoneOf(m.zone);
    if (!z) return false;
    if (state.district !== 'all' && z.district !== state.district) return false;
    if (state.zone && m.zone !== state.zone) return false;
    var q = (state.query || '').trim().toLowerCase();
    if (q) {
      var hay = [
        m.name, m.brand, m.series || '', m.material, m.spec.size, m.spec.thick, m.spec.fire, m.spec.use,
        m.price, m.spaces.join(' '), catName(m.cat), z.name, z.items, districtById[z.district].name, m.kw || '',
        (m.official && m.official.label) || '', m.official ? m.official.url : ''
      ].join(' ').toLowerCase();
      var tokens = q.split(/\s+/).filter(Boolean);
      for (var i = 0; i < tokens.length; i++) {
        if (hay.indexOf(tokens[i]) < 0) return false;
      }
    }
    return true;
  }

  function addButtonHtml(id, extraClass) {
    var has = state.basket.indexOf(id) >= 0;
    var m = byId[id];
    return '<button class="add-btn' + (extraClass ? ' ' + extraClass : '') + '" type="button" data-add="' + id + '" aria-pressed="' + (has ? 'true' : 'false') + '" aria-label="' + (has ? '샘플 바구니에서 빼기: ' : '샘플 바구니에 담기: ') + esc(m ? m.name : '') + '">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' +
      '<span class="add-label">' + (has ? '담김' : '담기') + '</span></button>';
  }

  function cardHtml(m) {
    var z = zoneOf(m.zone);
    var d = districtById[z.district];
    return '<article class="mat-card" data-id="' + m.id + '" data-brand-id="' + esc(m.brandId) + '">' +
      '<div class="mat-top">' +
        '<span class="swatch" style="background:' + m.color + '" aria-hidden="true"></span>' +
        '<div class="mat-title-wrap">' +
          '<div class="mat-meta"><span class="mat-brand">' + esc(m.brand) + '</span><span class="mat-cat">' + esc(catName(m.cat)) + '</span></div>' +
          '<button class="mat-name" type="button" data-open="' + m.id + '" aria-label="' + esc(m.brand) + ' ' + esc(m.name) + ' 상세 보기">' + esc(m.name) + '</button>' +
          (m.series ? '<div class="mat-series">' + esc(m.series) + '</div>' : '') +
        '</div>' +
        addButtonHtml(m.id) +
      '</div>' +
      '<dl class="mat-specs">' +
        '<dt>재질</dt><dd>' + esc(m.material) + '</dd>' +
        '<dt>규격</dt><dd>' + esc(m.spec.size) + ' · ' + esc(m.spec.thick) + '</dd>' +
        '<dt>인증·특징</dt><dd>' + esc(m.spec.fire) + ' · ' + esc(m.spec.use) + '</dd>' +
      '</dl>' +
      '<div class="md-tags">' + m.spaces.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('') + '</div>' +
      '<div class="mat-foot">' +
        '<span class="mat-price">' + priceTagHtml(m) + ' ' + esc(m.price) + '</span>' +
        '<span class="mat-zone">' + esc(d.name) + ' · ' + esc(z.name) + ' (' + z.id + ')</span>' +
      '</div>' +
      '<div class="mat-links">' +
        '<a class="mat-link" href="' + esc(m.official.url) + '" target="_blank" rel="noopener noreferrer">' + esc(m.official.label) + ' ↗</a>' +
      '</div>' +
    '</article>';
  }

  function applyFilters() {
    view = MATERIALS.filter(matches);
    var grid = $('#matGrid');
    grid.innerHTML = view.map(cardHtml).join('');
    $('#matEmpty').hidden = view.length > 0;
    $('#resultCount').innerHTML = '자재 <b>' + view.length + '</b>종';
    var zw = $('#zoneFilterWrap');
    if (state.zone && zoneById[state.zone]) {
      zw.hidden = false;
      zw.innerHTML = '<span class="zone-chip">' + esc(zoneLabel(state.zone)) + ' (' + state.zone + ')' +
        '<button type="button" data-clear-zone aria-label="구역 필터 해제"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button></span>';
    } else {
      zw.hidden = true;
      zw.innerHTML = '';
    }
    // 칩 상태 동기화
    $all('#catChips .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-cat') === state.cat)); });
    $all('#distChips .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-dist') === state.district)); });
    $all('#brandChips .chip').forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-brand') === state.brand)); });
  }

  function resetFilters() {
    state.query = '';
    state.cat = 'all';
    state.brand = 'all';
    state.district = 'all';
    state.zone = null;
    var q = $('#f-q'); if (q) q.value = '';
    applyFilters();
  }

  // ═══════════════════════════════════════════════════════
  // 상권 지도
  // ═══════════════════════════════════════════════════════
  function syncMapSvg() {
    $all('.map-svg .zone').forEach(function (g) {
      g.setAttribute('aria-pressed', String(g.getAttribute('data-zone') === state.mapZone));
    });
  }

  function renderMapDetail() {
    var el = $('#mapDetail');
    if (!el) return;
    syncMapSvg();
    if (!state.mapZone || !zoneById[state.mapZone]) {
      var items = DISTRICTS.map(function (d) {
        var zs = ZONES.filter(function (z) { return z.district === d.id; });
        var ms = MATERIALS.filter(function (m) { return zoneOf(m.zone).district === d.id; });
        var sc = zs.reduce(function (acc, z) { return acc + storesOfZone(z.id).length; }, 0);
        return '<li><b>' + esc(d.name) + '</b>' +
          '<p>' + esc(d.desc) + '</p>' +
          '<div class="d-meta">구역 ' + zs.length + '곳 · 자재 ' + ms.length + '종 · 데모 매장 ' + sc + '곳</div></li>';
      }).join('');
      el.innerHTML = '<h3>세 상권을 한 장으로</h3>' +
        '<p class="md-desc">왼쪽 지도에서 구역을 누르면 취급 품목, 이 구역의 자재, 데모 매장과 지도 검색 링크를 보여 줍니다. 자재 스펙은 실제 브랜드 공개 자료 기준이고, 구역·매장 코드는 실제 상호가 아닌 상권 예시 데이터입니다.</p>' +
        '<ul class="district-list">' + items + '</ul>';
      return;
    }
    var z = zoneById[state.mapZone];
    var d = districtById[z.district];
    var mats = materialsOfZone(z.id);
    var stores = storesOfZone(z.id);
    var matRows = mats.map(function (m) {
      return '<li class="mat-row">' +
        '<span class="swatch" style="background:' + m.color + '" aria-hidden="true"></span>' +
        '<button class="open" type="button" data-open="' + m.id + '"><b>' + esc(m.brand) + ' · ' + esc(m.name) + '</b><span>' + esc(m.spec.size) + ' · ' + esc(m.price) + '</span></button>' +
        addButtonHtml(m.id) +
        '</li>';
    }).join('');
    var storeRows = stores.map(function (code) {
      var list = materialsOfStore(code);
      return '<li class="store-row">' +
        '<div class="s-top"><span class="store-code">' + code + '</span><span class="s-name">데모 매장 ' + code + '</span></div>' +
        '<span class="s-note">가상의 예시 매장 코드 · 취급 ' + esc(z.items) + ' · 등록 자재 ' + list.length + '종</span>' +
        '<div class="store-links">' +
          '<a class="map-link" href="' + kakaoUrl(z) + '" target="_blank" rel="noopener noreferrer">카카오맵에서 ‘' + esc(z.search) + '’ 검색</a>' +
          '<a class="map-link" href="' + naverUrl(z) + '" target="_blank" rel="noopener noreferrer">네이버지도에서 검색</a>' +
        '</div>' +
      '</li>';
    }).join('');
    el.innerHTML =
      '<div class="md-sub">' + esc(d.name) + ' 상권 · ' + z.id + '</div>' +
      '<h3>' + esc(z.name) + '</h3>' +
      '<p class="md-desc">' + esc(z.desc) + '</p>' +
      '<div class="md-tags">' + z.items.split('·').map(function (t) { return '<span class="tag">' + esc(t.trim()) + '</span>'; }).join('') + '<span class="tag">예시 데이터</span></div>' +
      '<div class="md-section">' +
        '<h4>이 구역 자재 <span>· ' + mats.length + '종</span></h4>' +
        '<ul class="rowlist">' + matRows + '</ul>' +
      '</div>' +
      '<div class="md-section">' +
        '<h4>데모 매장 <span>· ' + stores.length + '곳 (가상 코드)</span></h4>' +
        '<ul class="rowlist">' + storeRows + '</ul>' +
      '</div>' +
      '<div class="md-actions">' +
        '<button class="btn secondary" type="button" data-explore-zone="' + z.id + '">이 구역 자재만 탐색하기</button>' +
        '<button class="btn ghost" type="button" data-map-clear>구역 선택 해제</button>' +
      '</div>';
  }

  function selectZone(zoneId) {
    state.mapZone = zoneById[zoneId] ? zoneId : null;
    renderMapDetail();
  }

  // ═══════════════════════════════════════════════════════
  // 샘플 바구니 · 요금 · 요청서
  // ═══════════════════════════════════════════════════════
  function basketMaterials() {
    return state.basket.map(function (id) { return byId[id]; }).filter(Boolean);
  }

  function groupByStore(mats) {
    var order = [];
    var map = {};
    mats.forEach(function (m) {
      if (!map[m.store]) { map[m.store] = []; order.push(m.store); }
      map[m.store].push(m);
    });
    return order.map(function (code) { return { store: code, items: map[code] }; });
  }

  function computeFee() {
    var mats = basketMaterials();
    var count = mats.length;
    if (!count) return null;
    var storeSet = {};
    mats.forEach(function (m) { storeSet[m.store] = true; });
    var stores = Object.keys(storeSet).length;
    var extraStores = Math.max(0, stores - FEE.baseStores);
    var extraSamples = Math.max(0, count - FEE.baseSamples);
    var delivery = state.req.delivery;
    var deliveryFee = delivery === 'courier' ? FEE.courier : 0;
    var deliveryLabel = delivery === 'courier' ? '택배비' : (delivery === 'pickup' ? '직접 픽업' : '현장 동행 수배(별도 협의)');
    return {
      count: count,
      stores: stores,
      base: FEE.base,
      extraStores: extraStores,
      extraStoreFee: extraStores * FEE.extraStore,
      extraSamples: extraSamples,
      extraSampleFee: extraSamples * FEE.extraSample,
      deliveryFee: deliveryFee,
      deliveryLabel: deliveryLabel,
      onsite: delivery === 'onsite',
      total: FEE.base + extraStores * FEE.extraStore + extraSamples * FEE.extraSample + deliveryFee
    };
  }

  function buildRequestText() {
    var mats = basketMaterials();
    var fee = computeFee();
    if (!mats.length || !fee) return '';
    var groups = groupByStore(mats);
    var lines = [];
    lines.push('[자재픽 샘플 픽업·현장 수배 요청서]');
    lines.push('※ 자재 스펙은 공식 공개 자료, 취급 매장은 상권 예시 데이터 기준으로 자동 생성된 요청서입니다. 실제 재고·가격과 다를 수 있습니다.');
    lines.push('');
    lines.push('■ 희망 수령일: ' + (formatDateKR(state.req.date) || '협의'));
    lines.push('■ 용도: ' + state.req.purpose);
    lines.push('■ 예산: ' + state.req.budget);
    lines.push('■ 회신 받을 곳: ' + (state.req.reply.trim() || '보내는 채널로 회신'));
    lines.push('');
    lines.push('■ 요청 샘플 (총 ' + fee.count + '종 · ' + fee.stores + '개 매장)');
    var n = 0;
    groups.forEach(function (g) {
      var z = zoneOf(g.items[0].zone);
      var d = districtById[z.district];
      lines.push('');
      lines.push('[' + g.store + '] ' + d.name + ' · ' + z.name + ' · 데모 매장 ' + g.store);
      g.items.forEach(function (m) {
        n += 1;
        lines.push(n + '. [' + m.brand + '] ' + m.name + ' (' + m.spec.size + ') · ' + m.price);
      });
    });
    lines.push('');
    lines.push('■ 예상 대행료 (참고 예시 요금)');
    lines.push('- 기본 픽업비(매장 1곳·샘플 5종까지): ' + won(fee.base));
    if (fee.extraStores > 0) lines.push('- 추가 매장 ' + fee.extraStores + '곳 × ' + won(FEE.extraStore) + ': ' + won(fee.extraStoreFee));
    if (fee.extraSamples > 0) lines.push('- 샘플 초과 ' + fee.extraSamples + '종 × ' + won(FEE.extraSample) + ': ' + won(fee.extraSampleFee));
    if (state.req.delivery === 'courier') lines.push('- 택배비: ' + won(fee.deliveryFee));
    else if (state.req.delivery === 'pickup') lines.push('- 수령 방식: 직접 픽업 (0원)');
    else lines.push('- 수령 방식: 현장 동행 수배 (일정·거리에 따라 별도 협의)');
    lines.push('- 합계: ' + won(fee.total) + (fee.onsite ? ' + 현장 동행 별도 협의' : ''));
    lines.push('※ 참고 예시 요금이며 실제 견적은 매장 재고·거리 확인 후 안내합니다.');
    lines.push('');
    lines.push('■ 메모');
    lines.push(state.req.memo.trim() || '- 없음');
    if (state.req.build) {
      lines.push('');
      lines.push('■ 시공 견적 함께 문의 (하우스온)');
      lines.push('- 샘플 확인 후 현장 실측 견적을 함께 요청합니다. 현장 위치와 대략적인 평수는 회신 후 안내하겠습니다.');
    }
    return lines.join('\n');
  }

  function feeListHtml(fee) {
    var rows = [];
    rows.push('<div class="f-row"><dt>기본 픽업비 (매장 1곳 · 샘플 5종까지)</dt><dd>' + won(fee.base) + '</dd></div>');
    if (fee.extraStores > 0) rows.push('<div class="f-row"><dt>추가 매장 ' + fee.extraStores + '곳 × ' + won(FEE.extraStore) + '</dt><dd>' + won(fee.extraStoreFee) + '</dd></div>');
    if (fee.extraSamples > 0) rows.push('<div class="f-row"><dt>샘플 초과 ' + fee.extraSamples + '종 × ' + won(FEE.extraSample) + '</dt><dd>' + won(fee.extraSampleFee) + '</dd></div>');
    if (state.req.delivery === 'courier') rows.push('<div class="f-row"><dt>택배비</dt><dd>' + won(fee.deliveryFee) + '</dd></div>');
    else if (state.req.delivery === 'pickup') rows.push('<div class="f-row"><dt>직접 픽업</dt><dd>0원</dd></div>');
    else rows.push('<div class="f-row"><dt>현장 동행 수배</dt><dd>별도 협의</dd></div>');
    return rows.join('');
  }

  function renderBasket() {
    var has = state.basket.length > 0;
    $('#basketEmpty').hidden = has;
    $('#basketContent').hidden = !has;
    if (!has) return;
    var mats = basketMaterials();
    var fee = computeFee();
    $('#basketSummary').textContent = '총 ' + fee.count + '종 · ' + fee.stores + '개 매장에서 픽업 (자재는 공개 스펙 · 매장은 예시 데이터)';
    var groups = groupByStore(mats);
    $('#basketGroups').innerHTML = groups.map(function (g) {
      var first = g.items[0];
      var z = zoneOf(first.zone);
      var d = districtById[z.district];
      return '<div class="store-group">' +
        '<div class="store-group-head">' +
          '<span class="store-code">' + g.store + '</span>' +
          '<span class="sg-zone">' + esc(d.name) + ' · ' + esc(z.name) + '</span>' +
          '<span class="sg-name">데모 매장 ' + g.store + ' · ' + g.items.length + '종</span>' +
        '</div>' +
        g.items.map(function (m) {
          return '<div class="bk-row" data-id="' + m.id + '">' +
            '<span class="swatch" style="background:' + m.color + '" aria-hidden="true"></span>' +
            '<div class="bk-info"><b>' + esc(m.brand) + ' · ' + esc(m.name) + '</b><span>' + esc(m.spec.size) + ' · ' + esc(m.price) + '</span></div>' +
            '<button class="rm-btn" type="button" data-remove="' + m.id + '" aria-label="' + esc(m.name) + ' 빼기">빼기</button>' +
          '</div>';
        }).join('') +
      '</div>';
    }).join('');
    // 폼 값 동기화
    var f = { 'f-date': state.req.date, 'f-purpose': state.req.purpose, 'f-budget': state.req.budget, 'f-reply': state.req.reply, 'f-memo': state.req.memo, 'f-delivery': state.req.delivery };
    Object.keys(f).forEach(function (id) { var el = document.getElementById(id); if (el && el.value !== f[id]) el.value = f[id]; });
    var cb = $('#f-build'); if (cb) cb.checked = !!state.req.build;
    // 요금
    $('#feeList').innerHTML = feeListHtml(fee);
    $('#feeTotal').textContent = won(fee.total) + (fee.onsite ? ' + 별도' : '');
    $('#feeTotalLabel').textContent = fee.onsite ? '기본 대행료 합계' : '예상 합계';
    $('#feeNote').textContent = fee.onsite
      ? '참고 예시 요금입니다. 현장 동행 수배는 일정과 거리에 따라 별도 협의이며, 실제 대행 가능 여부는 매장 확인 후 안내합니다.'
      : '참고 예시 요금입니다. 실제 대행 가능 여부와 요금은 매장 재고·거리 확인 후 안내합니다.';
    // 요청서
    var req = buildRequestText();
    $('#reqPreview').textContent = req;
    $('#btnCopyReq').dataset.ready = '1';
  }

  function syncBasketUI() {
    $('#basketCount').textContent = String(state.basket.length);
    $all('[data-add]').forEach(function (btn) {
      var id = btn.getAttribute('data-add');
      var has = state.basket.indexOf(id) >= 0;
      btn.setAttribute('aria-pressed', has ? 'true' : 'false');
      var lab = btn.querySelector('.add-label');
      if (lab) lab.textContent = has ? '담김' : '담기';
      var m = byId[id];
      btn.setAttribute('aria-label', (has ? '샘플 바구니에서 빼기: ' : '샘플 바구니에 담기: ') + (m ? m.name : ''));
    });
    if (state.tab === 'basket') renderBasket();
  }

  function toggleBasket(id) {
    if (!byId[id]) return;
    var i = state.basket.indexOf(id);
    if (i >= 0) {
      state.basket.splice(i, 1);
      toast('샘플 바구니에서 뺐습니다.');
    } else {
      state.basket.push(id);
      toast('샘플 바구니에 담았습니다. (' + state.basket.length + '종)');
    }
    persistBasket();
    syncBasketUI();
  }

  function removeFromBasket(id) {
    var i = state.basket.indexOf(id);
    if (i < 0) return;
    state.basket.splice(i, 1);
    persistBasket();
    syncBasketUI();
    toast('샘플 바구니에서 뺐습니다.');
  }

  function clearBasket() {
    if (!state.basket.length) return;
    state.basket = [];
    persistBasket();
    syncBasketUI();
    renderBasket();
    toast('샘플 바구니를 비웠습니다.');
  }

  function copyText(text) {
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  // ═══════════════════════════════════════════════════════
  // 자재 상세 모달
  // ═══════════════════════════════════════════════════════
  function openMaterial(id) {
    var m = byId[id];
    if (!m) return;
    var z = zoneOf(m.zone);
    var d = districtById[z.district];
    $('#matModalTitle').textContent = '자재 상세';
    $('#matModalBody').innerHTML =
      '<div class="dm-top">' +
        '<span class="swatch" style="background:' + m.color + '" aria-hidden="true"></span>' +
        '<div>' +
          '<div class="dm-brand-row"><span class="mat-brand">' + esc(m.brand) + '</span><span class="dm-cat">' + esc(catName(m.cat)) + '</span></div>' +
          '<h3>' + esc(m.name) + '</h3>' +
          (m.series ? '<div class="dm-series">' + esc(m.series) + '</div>' : '') +
          '<span class="dm-badge">제품 스펙은 공식 공개 자료 기준 · 취급 매장은 상권 예시 데이터</span>' +
        '</div>' +
      '</div>' +
      '<dl class="dm-dl">' +
        '<div class="d-row"><dt>제조사·브랜드</dt><dd>' + esc(m.brand) + '</dd></div>' +
        '<div class="d-row"><dt>시리즈·제품명</dt><dd>' + esc(m.name) + (m.series ? ' — ' + esc(m.series) : '') + '</dd></div>' +
        '<div class="d-row"><dt>재질</dt><dd>' + esc(m.material) + '</dd></div>' +
        '<div class="d-row"><dt>규격</dt><dd>' + esc(m.spec.size) + '</dd></div>' +
        '<div class="d-row"><dt>두께·구조</dt><dd>' + esc(m.spec.thick) + '</dd></div>' +
        '<div class="d-row"><dt>인증·특징</dt><dd>' + esc(m.spec.fire) + '</dd></div>' +
        '<div class="d-row"><dt>용도</dt><dd>' + esc(m.spec.use) + '</dd></div>' +
        '<div class="d-row"><dt>' + (m.priceType === 'ref' ? '참고 가격대' : '가격') + '</dt><dd>' + esc(m.price) + '</dd></div>' +
        (m.priceSrc ? '<div class="d-row"><dt>가격 출처</dt><dd class="dm-src">' + esc(m.priceSrc) + ' · 2027-01-01 확인</dd></div>' : '<div class="d-row"><dt>가격 확인</dt><dd class="dm-src">공개 판매가 미확인 · 2027-01-01 기준</dd></div>') +
        '<div class="d-row"><dt>추천 공간</dt><dd>' + esc(m.spaces.join(' · ')) + '</dd></div>' +
        '<div class="d-row"><dt>취급 구역 (예시)</dt><dd>' + esc(d.name) + ' · ' + esc(z.name) + ' (' + z.id + ') — 상권 예시 데이터</dd></div>' +
        '<div class="d-row"><dt>데모 매장 코드</dt><dd>' + m.store + ' (가상의 예시 매장 · 실제 제휴 매장 아님)</dd></div>' +
      '</dl>' +
      '<p class="dm-tip"><b>현장 팁</b> · ' + esc(m.tip) + '</p>' +
      '<div class="dm-links">' +
        '<a class="off-link" href="' + esc(m.official.url) + '" target="_blank" rel="noopener noreferrer">' + esc(m.official.label) + ' ↗</a>' +
        '<a class="map-link" href="' + kakaoUrl(z) + '" target="_blank" rel="noopener noreferrer">카카오맵에서 ‘' + esc(z.search) + '’ 검색</a>' +
        '<a class="map-link" href="' + naverUrl(z) + '" target="_blank" rel="noopener noreferrer">네이버지도에서 검색</a>' +
      '</div>' +
      '<p class="dm-disclaimer">제품 스펙·규격·인증은 해당 브랜드 공식 홈페이지·카탈로그 등 공개 자료를 2027-01-01에 확인해 정리했습니다. 가격은 판매처 참고가이거나 견적 문의 항목이며 실제와 다를 수 있습니다. 취급 구역과 데모 매장 코드는 상권 예시 데이터로 실제 제휴 매장이 아닙니다.</p>';
    $('#matModalFoot').innerHTML =
      addButtonHtml(m.id, 'modal-add') +
      '<button class="btn secondary" type="button" data-close>닫기</button>';
    var dlg = $('#matModal');
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
  }

  // ═══════════════════════════════════════════════════════
  // Gemini 키
  // ═══════════════════════════════════════════════════════
  function updateKeyUI() {
    var on = !!state.geminiKey;
    var ks = $('#keyState'), kn = $('#keyNote'), btn = $('#btnKeyOpen');
    if (ks) { ks.textContent = on ? '연결됨' : '연결 안 됨'; ks.className = 'k-state' + (on ? ' on' : ''); }
    if (kn) kn.textContent = on ? maskKey(state.geminiKey) + ' · 이 브라우저에만 저장됩니다' : '예시 사진 4종은 키 없이도 바로 결과를 보여 줍니다';
    if (btn) btn.textContent = on ? '키 변경' : '키 연결';
    var cur = $('#keyCurrent'), del = $('#btnKeyDelete');
    if (cur) { cur.hidden = !on; cur.textContent = on ? '연결된 키: ' + maskKey(state.geminiKey) : ''; }
    if (del) del.hidden = !on;
    var inp = $('#keyInput'); if (inp) inp.value = '';
  }

  function openKeyModal() {
    updateKeyUI();
    var dlg = $('#keyModal');
    if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute('open', '');
    setTimeout(function () { var inp = $('#keyInput'); if (inp && !state.geminiKey) inp.focus(); }, 30);
  }

  function saveKey() {
    var inp = $('#keyInput');
    var v = (inp.value || '').trim();
    if (!v) { toast('키를 입력해 주세요.'); inp.focus(); return; }
    if (/\s/.test(v) || v.length < 20) { toast('키가 올바르지 않습니다. AIza로 시작하는 본인 키를 붙여넣어 주세요.'); inp.focus(); return; }
    state.geminiKey = v;
    store(LS_KEY, v);
    updateKeyUI();
    $('#keyModal').close();
    toast('Gemini 키를 연결했습니다. 이 브라우저에만 저장됩니다.');
    if (state.aiStatus === 'nokey') { state.aiStatus = 'idle'; renderAI(); }
  }

  function deleteKey() {
    state.geminiKey = '';
    remove(LS_KEY);
    updateKeyUI();
    toast('Gemini 키 연결을 해제했습니다.');
  }

  // ═══════════════════════════════════════════════════════
  // AI 사진 찾기
  // ═══════════════════════════════════════════════════════
  function renderExamples() {
    var grid = $('#exGrid');
    if (!grid) return;
    grid.innerHTML = EXAMPLES.map(function (ex) {
      var on = state.analysis && state.analysis.exampleId === ex.id && state.aiStatus === 'ready';
      return '<button class="ex-btn" type="button" data-example="' + ex.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<img src="' + ex.img + '" alt="예시 자재 사진: ' + esc(ex.label) + '" loading="lazy">' +
        '<span><b>' + esc(ex.label) + '</b><span>' + esc(ex.cat) + '</span></span>' +
      '</button>';
    }).join('');
  }

  function similarRowsHtml(ids) {
    var mats = ids.map(function (id) { return byId[id]; }).filter(Boolean);
    if (!mats.length) return '<p class="bk-sub">비슷한 자재를 찾지 못했습니다.</p>';
    return '<ul class="rowlist">' + mats.map(function (m) {
      return '<li class="mat-row">' +
        '<span class="swatch" style="background:' + m.color + '" aria-hidden="true"></span>' +
        '<button class="open" type="button" data-open="' + m.id + '"><b>' + esc(m.brand) + ' · ' + esc(m.name) + '</b><span>' + esc(catName(m.cat)) + ' · ' + esc(m.price) + '</span></button>' +
        addButtonHtml(m.id) +
        '</li>';
    }).join('') + '</ul>';
  }

  function renderAI() {
    renderExamples();
    var box = $('#aiResult');
    if (!box) return;
    if (state.aiStatus === 'loading') {
      box.innerHTML = '<div class="res-loading"><b>사진을 분석하고 있습니다</b><span id="aiLoadingText">' + esc(state.aiTrying || GEMINI_MODELS[0]) + ' 시도 중…</span></div>';
      return;
    }
    if (state.aiStatus === 'nokey') {
      box.innerHTML =
        '<div class="res-head">' +
          (state.aiImage ? '<img src="' + state.aiImage + '" alt="올린 자재 사진">' : '') +
          '<div class="res-title"><span class="res-badge sample">키 필요</span><h3>사진을 받았습니다</h3><div class="res-meta">Gemini 키를 연결하면 이 사진을 분석합니다</div></div>' +
        '</div>' +
        '<div class="res-error" style="margin-top:14px">' +
          '<span class="why">Gemini API 키가 아직 연결되지 않았습니다</span>' +
          '<span>키 없이도 왼쪽의 예시 사진 4종으로 결과 화면을 바로 볼 수 있습니다. 내 사진을 분석하려면 본인 키를 연결하세요.</span>' +
          '<div style="margin-top:6px"><button class="btn primary sm" type="button" data-key-open>Gemini 키 연결</button></div>' +
        '</div>';
      return;
    }
    if (state.aiStatus === 'error') {
      box.innerHTML =
        '<div class="res-error">' +
          '<b>사진을 분석하지 못했습니다</b>' +
          '<span class="why">' + esc(state.aiError || '모든 모델이 응답하지 않았습니다') + '</span>' +
          '<span>인터넷 연결과 API 키의 사용 권한을 확인해 보세요. 왼쪽의 예시 사진 4종은 키 없이도 결과를 볼 수 있습니다.</span>' +
          (state.geminiKey ? '<div style="margin-top:6px"><button class="btn secondary sm" type="button" data-key-open>키 확인</button></div>' : '') +
        '</div>';
      return;
    }
    if (state.aiStatus === 'ready' && state.analysis) {
      var a = state.analysis.analysis;
      var isAi = state.analysis.source === 'ai';
      var badge = isAi ? '<span class="res-badge live">AI 분석 결과</span>' : '<span class="res-badge sample">예시 결과</span>';
      var meta = (isAi && state.analysis.model ? state.analysis.model + ' · ' : '') + (isAi ? (state.analysis.label || '올린 사진') : '예시 사진 · ' + state.analysis.label);
      var reBtn = (!isAi && state.geminiKey) ? '<div style="margin-top:10px"><button class="btn secondary sm" type="button" data-reanalyze="' + state.analysis.exampleId + '">연결한 Gemini로 실제 분석</button></div>' : '';
      box.innerHTML =
        '<div class="res-head">' +
          '<img src="' + state.analysis.img + '" alt="분석한 자재 사진">' +
          '<div class="res-title">' + badge + '<h3>' + esc(a.material) + '</h3><div class="res-meta">' + esc(meta) + '</div></div>' +
        '</div>' +
        '<dl class="res-dl">' +
          '<div class="r-row"><dt>소재</dt><dd>' + esc(a.material) + '</dd></div>' +
          '<div class="r-row"><dt>질감</dt><dd>' + esc(a.texture) + '</dd></div>' +
          '<div class="r-row"><dt>톤</dt><dd>' + esc(a.tone) + '</dd></div>' +
          '<div class="r-row"><dt>추천 용도</dt><dd>' + esc(a.uses.join(' · ')) + '</dd></div>' +
          '<div class="r-row"><dt>예상 단가대</dt><dd>' + esc(a.price) + '</dd></div>' +
          '<div class="r-row"><dt>유사 카테고리</dt><dd>' + esc(a.category) + '</dd></div>' +
        '</dl>' +
        '<p class="res-summary">' + esc(a.summary) + '</p>' +
        reBtn +
        '<div class="res-similar"><h4>비슷한 자재 ' + a.similar.length + '종</h4>' + similarRowsHtml(a.similar) + '</div>' +
        '<p class="res-disclaimer">' + (isAi ? 'AI 판독은 참고용입니다.' : '예시 사진의 예시 결과입니다.') + ' 실제 자재의 색·질감은 조명과 화면에 따라 달라지고, 단가는 예상 참고 범위입니다.</p>';
      return;
    }
    box.innerHTML = '<div class="res-empty"><b>사진을 고르면 여기에 결과가 나옵니다</b><span>예시 사진 4종은 키 없이도 소재·질감·톤·추천 용도·예상 단가대를 보여 줍니다.</span></div>';
  }

  function selectExample(id) {
    var ex = null;
    EXAMPLES.forEach(function (e) { if (e.id === id) ex = e; });
    if (!ex) return;
    state.analysis = {
      source: 'sample',
      model: null,
      img: ex.img,
      exampleId: ex.id,
      label: ex.label,
      analysis: {
        material: ex.analysis.material,
        texture: ex.analysis.texture,
        tone: ex.analysis.tone,
        uses: ex.analysis.uses.slice(),
        price: ex.analysis.price,
        category: ex.analysis.category,
        summary: ex.analysis.summary,
        similar: ex.analysis.similar.slice()
      }
    };
    state.aiStatus = 'ready';
    state.aiError = '';
    renderAI();
  }

  function readAndCompress(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type || '')) { reject(new Error('not-image')); return; }
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var max = 1024;
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var scale = Math.min(1, max / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
          var c = document.createElement('canvas');
          c.width = cw; c.height = ch;
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          var dataUrl = c.toDataURL('image/jpeg', 0.85);
          URL.revokeObjectURL(url);
          resolve({ dataUrl: dataUrl, mime: 'image/jpeg' });
        } catch (e) { URL.revokeObjectURL(url); reject(e); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('image-load')); };
      img.src = url;
    });
  }

  function imageToDataUrl(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var max = 1024;
          var w = img.naturalWidth, h = img.naturalHeight;
          var scale = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.round(w * scale); c.height = Math.round(h * scale);
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, c.width, c.height);
          ctx.drawImage(img, 0, 0, c.width, c.height);
          resolve({ dataUrl: c.toDataURL('image/jpeg', 0.85), mime: 'image/jpeg' });
        } catch (e) { reject(e); }
      };
      img.onerror = function () { reject(new Error('image-load')); };
      img.src = src;
    });
  }

  function handleFile(file) {
    if (!file) return;
    if (!/^image\//.test(file.type || '')) { toast('이미지 파일(JPG·PNG)만 올릴 수 있습니다.'); return; }
    readAndCompress(file).then(function (r) {
      if (!state.geminiKey) {
        state.aiStatus = 'nokey';
        state.aiError = '';
        state.aiImage = r.dataUrl;
        state.analysis = null;
        renderAI();
        return;
      }
      analyzeWithGemini(r.dataUrl, r.mime, { label: file.name ? file.name.slice(0, 40) : '올린 사진', exampleId: null });
    }).catch(function () {
      state.aiStatus = 'error';
      state.aiError = '이미지를 읽지 못했습니다. 다른 사진으로 다시 시도해 주세요.';
      renderAI();
    });
  }

  function setLoadingModel(model) {
    state.aiTrying = model;
    var el = document.getElementById('aiLoadingText');
    if (el) el.textContent = model + ' 시도 중…';
  }

  function geminiPrompt() {
    return [
      '당신은 인테리어 자재 감별 도우미입니다. 사진 속 마감재를 보고 아래 JSON 객체 하나만 출력하세요. 설명 문장이나 코드 펜스 없이 JSON만.',
      '{',
      '  "material": "자재 소재 이름 (한국어, 예: 도기질 세미매트 타일)",',
      '  "texture": "질감과 광택을 한 줄로",',
      '  "tone": "색과 톤을 한 줄로",',
      '  "uses": ["추천 용도 또는 공간 2~3개"],',
      '  "price": "국내 예상 참고 단가대 한 줄 (원 단위, 시공비 별도 여부 포함)",',
      '  "category": "다음 6개 중 정확히 하나: 벽지·도배, 타일·석재, 인테리어 필름, 바닥재·마루, 조명·스위치, 철물·몰딩",',
      '  "summary": "한두 문장 설명과 시공 팁",',
      '  "keywords": ["검색 키워드 3~5개"]',
      '}'
    ].join('\n');
  }

  function extractGeminiText(data) {
    try {
      var parts = data.candidates[0].content.parts || [];
      return parts.map(function (p) { return p.text || ''; }).join('');
    } catch (e) { return ''; }
  }

  function parseJsonLoose(text) {
    if (!text) return null;
    var t = String(text).trim();
    t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
    var s = t.indexOf('{'), e = t.lastIndexOf('}');
    if (s < 0 || e < s) return null;
    try { return JSON.parse(t.slice(s, e + 1)); } catch (err) { return null; }
  }

  function pickString(obj, keys) {
    for (var i = 0; i < keys.length; i++) {
      var v = obj[keys[i]];
      if (typeof v === 'string' && v.trim()) return v.trim();
    }
    return '';
  }

  function normalizeAnalysis(obj) {
    if (!obj || typeof obj !== 'object') return null;
    var material = pickString(obj, ['material', '소재', 'name']);
    var texture = pickString(obj, ['texture', '질감']);
    var tone = pickString(obj, ['tone', '톤']);
    var price = pickString(obj, ['price', 'price_range', '단가', '예상 단가대']);
    var summary = pickString(obj, ['summary', '설명']);
    var categoryRaw = pickString(obj, ['category', '카테고리', '유사 자재 카테고리']);
    var usesRaw = obj.uses || obj['추천 용도'] || obj['추천용도'];
    var uses = [];
    if (Array.isArray(usesRaw)) uses = usesRaw.map(function (x) { return String(x).trim(); }).filter(Boolean);
    else if (typeof usesRaw === 'string') uses = usesRaw.split(/[,·/]/).map(function (x) { return x.trim(); }).filter(Boolean);
    var kwsRaw = obj.keywords || obj['키워드'];
    var keywords = [];
    if (Array.isArray(kwsRaw)) keywords = kwsRaw.map(function (x) { return String(x); });
    else if (typeof kwsRaw === 'string') keywords = kwsRaw.split(/[,·/]/).map(function (x) { return x.trim(); }).filter(Boolean);
    if (!material && !summary) return null;
    var cat = null;
    var catKey = categoryRaw.replace(/\s+/g, '');
    for (var i = 0; i < CATS.length; i++) {
      if (CATS[i].name.replace(/\s+/g, '') === catKey || CATS[i].id === catKey) { cat = CATS[i]; break; }
    }
    if (!cat) {
      var probe = [material, tone, summary, keywords.join(' ')].join(' ');
      for (var j = 0; j < CATS.length; j++) {
        var first = CATS[j].name.split('·')[0];
        if (probe.indexOf(first) >= 0) { cat = CATS[j]; break; }
      }
    }
    var analysis = {
      material: material || '알 수 없는 자재',
      texture: texture || '사진에서 뚜렷한 질감 구분이 어렵습니다',
      tone: tone || '사진 기준 뉴트럴',
      uses: uses.length ? uses.slice(0, 4) : ['용도를 직접 지정해 주세요'],
      price: price || '사진만으로 단가를 추정하기 어렵습니다',
      category: cat ? cat.name : '분류 보류',
      summary: summary || '사진에서 확인되는 특징을 바탕으로 비슷한 자재를 아래에 모았습니다.',
      similar: []
    };
    analysis.similar = findSimilar(analysis, cat ? cat.id : null, keywords);
    return analysis;
  }

  function findSimilar(analysis, catId, keywords) {
    var text = [analysis.material, analysis.tone, analysis.uses.join(' '), (keywords || []).join(' ')].join(' ').toLowerCase();
    var tokens = text.split(/[\s,·/()]+/).filter(function (t) { return t.length >= 2; });
    var pool = catId ? MATERIALS.filter(function (m) { return m.cat === catId; }) : MATERIALS.slice();
    var scored = pool.map(function (m, idx) {
      var hay = [m.name, m.brand, m.series || '', m.material, m.kw || '', m.spaces.join(' ')].join(' ').toLowerCase();
      var score = 0;
      tokens.forEach(function (t) { if (hay.indexOf(t) >= 0) score += 1; });
      return { id: m.id, score: score, idx: idx };
    }).sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
    return scored.slice(0, 3).map(function (s) { return s.id; });
  }

  function analyzeWithGemini(dataUrl, mime, meta) {
    if (!state.geminiKey) { return; }
    state.aiStatus = 'loading';
    state.aiError = '';
    state.aiTrying = GEMINI_MODELS[0];
    state.aiImage = dataUrl;
    state.analysis = null;
    renderAI();
    var base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
    var prompt = geminiPrompt();
    var lastErr = '';
    var chain = GEMINI_MODELS.slice();

    function tryNext(i) {
      if (i >= chain.length) {
        state.aiStatus = 'error';
        state.aiError = lastErr || '모든 모델이 응답하지 않았습니다';
        renderAI();
        return;
      }
      var model = chain[i];
      setLoadingModel(model);
      var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(state.geminiKey);
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mime, data: base64 } }] }],
          generationConfig: { temperature: 0.2, response_mime_type: 'application/json' }
        })
      }).then(function (res) {
        if (!res.ok) {
          return res.text().then(function (txt) {
            var msg = 'HTTP ' + res.status;
            try { var j = JSON.parse(txt); if (j && j.error && j.error.message) msg += ' · ' + String(j.error.message).slice(0, 120); } catch (e) {}
            lastErr = model + ' 실패 (' + msg + ')';
            return tryNext(i + 1);
          });
        }
        return res.json().then(function (data) {
          var text = extractGeminiText(data);
          var obj = parseJsonLoose(text);
          var analysis = normalizeAnalysis(obj);
          if (!analysis) { lastErr = model + ' 응답을 해석하지 못했습니다'; return tryNext(i + 1); }
          state.analysis = { source: 'ai', model: model, img: dataUrl, exampleId: meta.exampleId || null, label: meta.label || '올린 사진', analysis: analysis };
          state.aiStatus = 'ready';
          state.aiError = '';
          renderAI();
        });
      }).catch(function (err) {
        lastErr = model + ' 실패 (' + (err && err.message ? err.message : '네트워크 오류') + ')';
        tryNext(i + 1);
      });
    }
    tryNext(0);
  }

  // ═══════════════════════════════════════════════════════
  // 이벤트 연결
  // ═══════════════════════════════════════════════════════
  function on(el, ev, fn) { if (el) el.addEventListener(ev, fn); }

  // 탭
  $all('.tab').forEach(function (btn) {
    on(btn, 'click', function () { setTab(btn.id.replace('tab-', '')); });
  });
  on($('.tabs'), 'keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var cur = TAB_IDS.indexOf(state.tab);
    var next = (cur + (e.key === 'ArrowRight' ? 1 : -1) + TAB_IDS.length) % TAB_IDS.length;
    var btn = document.getElementById('tab-' + TAB_IDS[next]);
    if (btn) { btn.focus(); setTab(TAB_IDS[next]); }
    e.preventDefault();
  });

  // 전역 클릭 위임
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;

    var catChip = t.closest('[data-cat]');
    if (catChip) { state.cat = catChip.getAttribute('data-cat'); applyFilters(); return; }

    var brandChip = t.closest('[data-brand]');
    if (brandChip) { state.brand = brandChip.getAttribute('data-brand'); applyFilters(); return; }

    var distChip = t.closest('[data-dist]');
    if (distChip) { state.district = distChip.getAttribute('data-dist'); if (state.zone) { var z = zoneOf(state.zone); if (z && state.district !== 'all' && z.district !== state.district) state.zone = null; } applyFilters(); return; }

    var addBtn = t.closest('[data-add]');
    if (addBtn) { toggleBasket(addBtn.getAttribute('data-add')); return; }

    var rmBtn = t.closest('[data-remove]');
    if (rmBtn) { removeFromBasket(rmBtn.getAttribute('data-remove')); return; }

    var openBtn = t.closest('[data-open]');
    if (openBtn) { openMaterial(openBtn.getAttribute('data-open')); return; }

    var clearZone = t.closest('[data-clear-zone]');
    if (clearZone) { state.zone = null; applyFilters(); return; }

    var exBtn = t.closest('[data-example]');
    if (exBtn) { selectExample(exBtn.getAttribute('data-example')); return; }

    var exZone = t.closest('[data-explore-zone]');
    if (exZone) {
      var zid = exZone.getAttribute('data-explore-zone');
      var zz = zoneOf(zid);
      state.zone = zid;
      state.cat = 'all';
      state.query = '';
      state.district = zz ? zz.district : 'all';
      var q = $('#f-q'); if (q) q.value = '';
      applyFilters();
      setTab('explore');
      window.scrollTo(0, 0);
      return;
    }

    var mapClear = t.closest('[data-map-clear]');
    if (mapClear) { state.mapZone = null; renderMapDetail(); return; }

    var rean = t.closest('[data-reanalyze]');
    if (rean) {
      var exId = rean.getAttribute('data-reanalyze');
      var ex = null;
      EXAMPLES.forEach(function (x) { if (x.id === exId) ex = x; });
      if (ex && state.geminiKey) {
        imageToDataUrl(ex.img).then(function (r) {
          analyzeWithGemini(r.dataUrl, r.mime, { label: '예시 사진 · ' + ex.label, exampleId: ex.id });
        }).catch(function () { toast('예시 사진을 읽지 못했습니다.'); });
      }
      return;
    }

    var keyOpen = t.closest('[data-key-open]');
    if (keyOpen) { openKeyModal(); return; }

    var closeBtn = t.closest('[data-close]');
    if (closeBtn) {
      var dlg = closeBtn.closest('dialog');
      if (dlg) dlg.close();
      return;
    }
  });

  // 탐색 필터
  var searchTimer = null;
  on($('#f-q'), 'input', function (e) {
    var v = e.target.value;
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(function () { state.query = v; applyFilters(); }, 100);
  });
  on($('#btnResetFilters'), 'click', resetFilters);
  on($('#btnEmptyReset'), 'click', resetFilters);
  on($('#btnGoExplore'), 'click', function () { setTab('explore'); });

  // 지도 구역
  $all('.map-svg .zone').forEach(function (g) {
    on(g, 'click', function () { selectZone(g.getAttribute('data-zone')); });
    on(g, 'keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectZone(g.getAttribute('data-zone')); }
    });
  });

  // AI 사진
  on($('#photoInput'), 'change', function (e) {
    var f = e.target.files && e.target.files[0];
    handleFile(f);
    e.target.value = '';
  });
  on($('#btnKeyOpen'), 'click', openKeyModal);
  on($('#btnKeySave'), 'click', saveKey);
  on($('#btnKeyDelete'), 'click', deleteKey);
  on($('#keyInput'), 'keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveKey(); } });

  // 바구니 폼
  function onReqChange() {
    state.req.date = $('#f-date').value;
    state.req.purpose = $('#f-purpose').value;
    state.req.budget = $('#f-budget').value;
    state.req.reply = $('#f-reply').value;
    state.req.memo = $('#f-memo').value;
    state.req.delivery = $('#f-delivery').value;
    state.req.build = $('#f-build').checked;
    persistReq();
    renderBasket();
  }
  ['f-date', 'f-purpose', 'f-budget', 'f-reply', 'f-memo', 'f-delivery', 'f-build'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) {
      on(el, 'input', onReqChange);
      on(el, 'change', onReqChange);
    }
  });
  on($('#btnCopyReq'), 'click', function () {
    var text = buildRequestText();
    if (!text) { toast('먼저 샘플을 담아 주세요.'); return; }
    copyText(text).then(function (ok) {
      toast(ok ? '요청서를 복사했습니다. 카톡·문자·DM에 붙여넣어 보내세요.' : '복사에 실패했습니다. 미리보기 글을 길게 눌러 복사해 주세요.');
    });
  });
  on($('#btnClearBasket'), 'click', clearBasket);

  // 모달 바깥 클릭 닫기
  ['matModal', 'keyModal'].forEach(function (id) {
    var dlg = document.getElementById(id);
    if (!dlg) return;
    on(dlg, 'click', function (e) { if (e.target === dlg) dlg.close(); });
  });

  // ═══════════════════════════════════════════════════════
  // 초기화
  // ═══════════════════════════════════════════════════════
  renderChips();
  applyFilters();
  syncMapSvg();
  renderMapDetail();
  renderAI();
  updateKeyUI();
  syncBasketUI();
  renderBasket();
  var initialTab = (location.hash || '').replace('#', '');
  setTab(TAB_IDS.indexOf(initialTab) >= 0 ? initialTab : 'explore');

  // 서비스 워커 (http/https에서만. file:// 단독 HTML에서는 건너뜀)
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
    });
  }

  // 검증용 공개 API
  window.JajaePick = {
    version: '1.1.0',
    models: GEMINI_MODELS.slice(),
    feeRules: FEE,
    brands: BRANDS.slice(),
    getState: function () {
      var a = state.analysis ? {
        source: state.analysis.source,
        model: state.analysis.model,
        exampleId: state.analysis.exampleId,
        label: state.analysis.label,
        analysis: state.analysis.analysis
      } : null;
      return {
        tab: state.tab,
        query: state.query,
        cat: state.cat,
        brand: state.brand,
        district: state.district,
        zone: state.zone,
        mapZone: state.mapZone,
        view: view.map(function (m) { return m.id; }),
        total: MATERIALS.length,
        brandCount: BRANDS.length,
        basket: state.basket.slice(),
        geminiKeyConnected: !!state.geminiKey,
        geminiKeyMasked: maskKey(state.geminiKey),
        aiStatus: state.aiStatus,
        aiError: state.aiError,
        analysis: a,
        fee: computeFee(),
        requestText: buildRequestText()
      };
    }
  };
})();
