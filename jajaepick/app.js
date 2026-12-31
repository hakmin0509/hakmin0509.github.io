/* 자재픽 (JajaePick) — 을지로·논현 인테리어 자재 탐색 & 샘플 수배 (무료 정적 웹앱, 서버 없음)
   모든 자재·매장은 예시(데모) 데이터입니다. Gemini API 키는 사용자 브라우저 localStorage에만 저장됩니다. */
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
  var MATERIALS = [
    // ── 벽지·도배 ──
    { id: 'w1', cat: 'wallpaper', name: '린넨 무늬 실크 벽지', material: '실크 벽지(합지+실크)', spec: { size: '폭 106cm · 롤 15.6㎡', thick: '실크 0.14T', fire: '방염(1종)', use: '거실·객실 벽' }, price: '롤당 2.2~3.2만 원', spaces: ['주거', '카페'], zone: 'N1', store: 'N1-01', color: '#d9cfba', tip: '무늬가 작은 린넨 패턴은 이음매가 덜 보입니다. 모서리 재단 여유를 5cm 두세요.', kw: '린넨 패브릭 베이지 오트밀 거실' },
    { id: 'w2', cat: 'wallpaper', name: '합지 무광 플레인 벽지', material: '합지', spec: { size: '폭 93cm · 롤 17.7㎡', thick: '합지 0.12T', fire: '일반(비방염)', use: '임대 상가·셀프 도배' }, price: '롤당 1.1~1.8만 원', spaces: ['주거', '셀프'], zone: 'B2', store: 'B2-01', color: '#e7e2d7', tip: '셀프 도배 입문용. 초배지 없이 기존 벽지 위에 덧바를 때는 접착제를 얇게 펴세요.', kw: '합지 셀프 도배 저가 임대 화이트 아이보리' },
    { id: 'w3', cat: 'wallpaper', name: '방염 스크린 무늬 벽지', material: '방염 합지', spec: { size: '폭 93cm · 롤 17.7㎡', thick: '합지 0.13T', fire: '방염(1종)', use: '상가·사무실 벽' }, price: '롤당 1.8~2.6만 원', spaces: ['사무실', '카페'], zone: 'B2', store: 'B2-02', color: '#cdd2cd', tip: '소방 점검 대상 상가는 방염 성적서 사본을 매장에 요청해 두면 편합니다.', kw: '방염 상가 사무실 스크린 회색 그레이' },
    { id: 'w4', cat: 'wallpaper', name: '데코 실크 벽지 (그레이)', material: '실크 벽지', spec: { size: '폭 106cm · 롤 15.6㎡', thick: '실크 0.14T', fire: '방염(1종)', use: '아파트 거실·침실' }, price: '롤당 2.5~3.5만 원', spaces: ['주거'], zone: 'E3', store: 'E3-01', color: '#b4b8ba', tip: '그레이는 조명 색온도에 따라 푸르게 보일 수 있어 3000K 조명과 함께 검토하세요.', kw: '실크 데코 그레이 아파트 거실 침실' },
    { id: 'w5', cat: 'wallpaper', name: '수입 패브릭 벽지 (오트밀 위브)', material: '수입 패브릭 합지', spec: { size: '폭 53cm · 롤 15.3㎡', thick: '패브릭 0.5T', fire: '일반(비방염)', use: '호텔식 침실·카페 벽' }, price: '롤당 5.5~8만 원', spaces: ['카페', '주거'], zone: 'N1', store: 'N1-02', color: '#d6c8af', tip: '폭이 53cm로 좁아 이음매가 많습니다. 무늬 방향을 맞춰 로스를 10% 더 잡으세요.', kw: '수입 패브릭 위브 오트밀 호텔 카페' },
    { id: 'w6', cat: 'wallpaper', name: '방염 체크 합지 (네이비 체크)', material: '방염 합지', spec: { size: '폭 93cm · 롤 17.7㎡', thick: '합지 0.13T', fire: '방염(1종)', use: '카페 포인트 벽' }, price: '롤당 2.0~2.9만 원', spaces: ['카페'], zone: 'B2', store: 'B2-03', color: '#647383', tip: '체크 무늬는 이음매마다 패턴을 맞춰야 해 로스가 15% 정도 생깁니다.', kw: '방염 체크 네이비 카페 포인트' },

    // ── 타일·석재 ──
    { id: 't1', cat: 'tile', name: '테라코타 100각 세미매트 타일', material: '도기질 반유광 타일', spec: { size: '100×100mm', thick: '두께 9mm', fire: '불연(도기)', use: '주방·욕실 벽' }, price: '㎡당 3.5~5.5만 원', spaces: ['카페', '주거'], zone: 'B1', store: 'B1-01', color: '#b65a3f', tip: '줄눈은 밝은 시멘트 그레이 4~5mm가 테라코타 색을 살립니다. 1박스 여유분을 남기세요.', kw: '테라코타 도기 세미매트 100각 카페 주방 벽' },
    { id: 't2', cat: 'tile', name: '연그레이 사각 타일 (200각)', material: '도기질 무광 타일', spec: { size: '200×200mm', thick: '두께 8mm', fire: '불연(도기)', use: '욕실·베란다 바닥' }, price: '㎡당 2.8~4.2만 원', spaces: ['주거'], zone: 'B1', store: 'B1-02', color: '#b7bab8', tip: '바닥용은 미끄럼 방지 등급(R10 이상)을 확인하고, 구배 배수 위치를 먼저 잡으세요.', kw: '도기 200각 무광 그레이 욕실 바닥 베란다' },
    { id: 't3', cat: 'tile', name: '화이트 대리석 대형 타일', material: '엔지니어드 스톤(인조 대리석)', spec: { size: '600×1200mm', thick: '두께 12mm', fire: '불연(석재)', use: '주방 상판·로비 벽' }, price: '㎡당 8~14만 원', spaces: ['사무실', '카페'], zone: 'N2', store: 'N2-01', color: '#e5e2dc', tip: '대형 타일은 흡착판 2인 시공이 기본입니다. 상판은 절단·연마 비용을 따로 확인하세요.', kw: '대리석 인조 석재 대형 600x1200 화이트 로비 주방' },
    { id: 't4', cat: 'tile', name: '차콜 헥사곤 모자이크', material: '유리 모자이크', spec: { size: '1박스 0.83㎡', thick: '두께 4mm', fire: '불연(유리)', use: '카페 주방 벽·포인트' }, price: '박스(0.83㎡)당 2.2~3.5만 원', spaces: ['카페'], zone: 'E4', store: 'E4-01', color: '#3d444a', tip: '망지 부착 모자이크는 줄눈 퍼티를 넓게 펴고 10분 뒤 스펀지로 닦아냅니다.', kw: '헥사곤 육각 모자이크 유리 차콜 카페 포인트' },
    { id: 't5', cat: 'tile', name: '라이트 그린 세라믹 타일 (300×75)', material: '세라믹 유광(철모) 타일', spec: { size: '300×75mm', thick: '두께 8mm', fire: '불연(도기)', use: '욕실 벽·셀프 시공' }, price: '㎡당 3.8~5.8만 원', spaces: ['주거', '셀프'], zone: 'N2', store: 'N2-02', color: '#9fae9c', tip: '75mm 폭은 러닝본드(반슬래브) 배열이 무늬가 고르게 보입니다.', kw: '세라믹 75 300 그린 욕실 벽 셀프 철모' },
    { id: 't6', cat: 'tile', name: '블루스톤 패널 (자연석)', material: '천연 석재(블루스톤)', spec: { size: '500×500mm', thick: '두께 15mm', fire: '불연(석재)', use: '현관·로비·외부 마감' }, price: '㎡당 6.5~9.5만 원', spaces: ['사무실', '주거'], zone: 'E4', store: 'E4-02', color: '#5d6b78', tip: '자연석은 로트마다 색 차이가 있습니다. 같은 로트(배치)로 한 번에 주문하세요.', kw: '블루스톤 자연석 석재 현관 로비 외부' },

    // ── 인테리어 필름 ──
    { id: 'f1', cat: 'film', name: '매트 콘크리트 인테리어 필름', material: 'PVC 매트 필름', spec: { size: '폭 122cm · 롤 50m', thick: '0.28mm', fire: '방염(1종)', use: '문·벽 마감 리폼' }, price: '롤당 9~13만 원', spaces: ['사무실', '카페', '셀프'], zone: 'E3', store: 'E3-02', color: '#989894', tip: '헤어드라이어로 붙이고, 모서리는 5mm 남겨 감아 마무리하면 들뜸이 적습니다.', kw: '콘크리트 매트 필름 문 벽 리폼 그레이' },
    { id: 'f2', cat: 'film', name: '월넛 우드그레인 필름', material: 'PVC 무늬 필름', spec: { size: '폭 122cm · 롤 50m', thick: '0.28mm', fire: '방염(1종)', use: '사무실 문·가구 리폼' }, price: '롤당 8~12만 원', spaces: ['사무실', '주거', '셀프'], zone: 'E3', store: 'E3-03', color: '#6a4933', tip: '문은 상·하 도어캡까지 감싸야 틈새가 안 보입니다. 경첩은 떼고 시공하세요.', kw: '월넛 우드 결 필름 문 가구 리폼' },
    { id: 'f3', cat: 'film', name: '수입 무광 메탈 필름 (샴페인)', material: '수입 PVC 필름', spec: { size: '폭 127cm · 롤 30m', thick: '0.32mm', fire: '방염(1종)', use: '엘리베이터 도어·카운터' }, price: '롤당 22~34만 원', spaces: ['사무실', '카페'], zone: 'N1', store: 'N1-03', color: '#b1a289', tip: '엘리베이터 도어는 방염 성적서와 시공 후 양면 테이프 마감을 확인하세요.', kw: '수입 메탈 무광 샴페인 엘리베이터 카운터' },
    { id: 'f4', cat: 'film', name: '화이트 유광 아크릴 시트 필름', material: '아크릴 사인 시트', spec: { size: '폭 122cm · 롤 20m', thick: '0.5mm', fire: '방염(1종)', use: '카운터·사인·냉장고 리폼' }, price: '롤당 14~20만 원', spaces: ['카페'], zone: 'N1', store: 'N1-01', color: '#e9ecee', tip: '유광 표면은 기포가 잘 보입니다. 시공 전 표면을 알코올로 한 번 닦아내세요.', kw: '화이트 유광 아크릴 사인 카운터 냉장고 리폼' },
    { id: 'f5', cat: 'film', name: '스톤 패턴 방염 필름 (테라조)', material: 'PVC 방염 필름', spec: { size: '폭 122cm · 롤 50m', thick: '0.30mm', fire: '방염(1종)', use: '매장 카운터·피팅룸' }, price: '롤당 11~16만 원', spaces: ['카페', '사무실'], zone: 'B2', store: 'B2-01', color: '#c7c3b9', tip: '테라조 패턴은 패턴 반복(리핏) 간격을 맞춰 이어 붙이면 이음매가 덜 보입니다.', kw: '스톤 테라조 방염 필름 카운터 피팅룸' },
    { id: 'f6', cat: 'film', name: '헤어라인 스테인리스 필름', material: 'PVC 메탈 필름', spec: { size: '폭 122cm · 롤 30m', thick: '0.30mm', fire: '방염(1종)', use: '주방·엘리베이터·문틀' }, price: '롤당 13~19만 원', spaces: ['사무실', '주거'], zone: 'E3', store: 'E3-01', color: '#9aa1a6', tip: '결 방향(헤어라인)을 한 방향으로 통일해야 반사가 고르게 보입니다.', kw: '헤어라인 스테인리스 메탈 필름 주방 문틀' },

    // ── 바닥재·마루 ──
    { id: 'd1', cat: 'floor', name: '월넛 강마루', material: '강마루(무늬목+합판)', spec: { size: '190×1900mm', thick: '두께 7.5mm', fire: '방염(1종)', use: '거실·사무실 바닥' }, price: '㎡당 4.5~7만 원', spaces: ['주거', '사무실'], zone: 'B3', store: 'B3-01', color: '#57381f', tip: '시공 전 바닥 수평을 2m 기준 3mm 이내로 맞춰야 소리가 안 납니다.', kw: '월넛 강마루 무늬목 거실 사무실 바닥' },
    { id: 'd2', cat: 'floor', name: '오크 원목마루', material: '원목마루(오크)', spec: { size: '90×900mm', thick: '두께 12mm', fire: '일반(방염 시공 가능)', use: '거실·카페 바닥' }, price: '㎡당 6~9만 원', spaces: ['주거', '카페'], zone: 'B3', store: 'B3-02', color: '#ad8252', tip: '원목은 습도에 따라 1~2주 적응 기간을 두고 시공하면 변형이 줄어듭니다.', kw: '오크 원목마루 거실 카페 천연' },
    { id: 'd3', cat: 'floor', name: 'SPC 상업용 바닥재 (체크)', material: 'SPC(석분 PVC) 타일', spec: { size: '457×914mm', thick: '두께 4.5mm', fire: '방염(1종)', use: '카페·매장 바닥' }, price: '㎡당 2.2~3.5만 원', spaces: ['카페', '사무실', '셀프'], zone: 'B3', store: 'B3-03', color: '#8d8274', tip: '상업용은 마모층(웨어레이어) 0.5mm 이상을 고르면 유지가 오래갑니다.', kw: 'SPC 상업용 체크 바닥 카페 매장' },
    { id: 'd4', cat: 'floor', name: '테라조 세라믹 타일 (600각)', material: '세라믹 타일', spec: { size: '600×600mm', thick: '두께 10mm', fire: '불연(도기)', use: '로비·상가 바닥' }, price: '㎡당 4.0~6.5만 원', spaces: ['사무실', '카페', '셀프'], zone: 'E3', store: 'E3-02', color: '#cdc7bb', tip: '600각은 레벨링 시스템(수평 조절 스페이서)을 쓰면 단차가 줄어듭니다.', kw: '테라조 세라믹 600각 로비 상가 바닥' },
    { id: 'd5', cat: 'floor', name: '수입 패턴 카펫타일 (50×50)', material: '사무실 카펫타일', spec: { size: '500×500mm · 5매 1.25㎡', thick: '두께 6mm', fire: '방염(1종)', use: '사무실·회의실' }, price: '박스(1.25㎡)당 3.5~5만 원', spaces: ['사무실'], zone: 'N1', store: 'N1-02', color: '#58606a', tip: '의자 바퀴 자국이 나는 곳은 여분 타일로 나중에 교체할 수 있게 5% 여유를 두세요.', kw: '카펫타일 수입 패턴 사무실 회의실 50각' },
    { id: 'd6', cat: 'floor', name: '다크 그레이 PVC 장판 (2.0T)', material: 'PVC 장판', spec: { size: '폭 180cm · 1롤', thick: '2.0mm', fire: '방염(1종)', use: '임대 상가·창고' }, price: '㎡당 1.2~2.0만 원', spaces: ['셀프', '사무실'], zone: 'B3', store: 'B3-01', color: '#4c5053', tip: '장판은 롤 폭에 맞춰 재단 방향을 정하면 이음매를 줄일 수 있습니다.', kw: 'PVC 장판 다크 그레이 임대 상가 창고 셀프' },

    // ── 조명·스위치 ──
    { id: 'l1', cat: 'lighting', name: '매트 블랙 레일 조명 1m + 4구', material: '알루미늄 도장', spec: { size: '레일 1m · 스팟 4구(7W LED)', thick: '레일 두께 1.2mm', fire: 'KC 인증 · 방염 전선', use: '카페·매장 트랙' }, price: '세트당 7~12만 원', spaces: ['카페', '사무실'], zone: 'E1', store: 'E1-01', color: '#24282c', tip: '스팟 각도를 벽에서 30~45cm 띄워 조준하면 상품이 자연스럽게 강조됩니다.', kw: '레일 조명 매트 블랙 스팟 카페 매장 트랙' },
    { id: 'l2', cat: 'lighting', name: '화이트 미니 다운라이트 3인치', material: '알루미늄+PC', spec: { size: '3인치 5W 3000K', thick: '매립 깊이 60mm', fire: 'KC 인증', use: '주거·사무실 기본 조명' }, price: '개당 6,000~1.2만 원', spaces: ['주거', '사무실', '셀프'], zone: 'E1', store: 'E1-02', color: '#eceef0', tip: '천장 타공은 75mm 홀쏘가 일반적입니다. 단열 시공에 맞는 KC 등급 제품을 고르세요.', kw: '다운라이트 3인치 5W 3000K 화이트 주거 사무실' },
    { id: 'l3', cat: 'lighting', name: '황동 펜던트 (반구형)', material: '도금 황동', spec: { size: 'Ø250mm · E26 소켓', thick: '쉐드 두께 0.8mm', fire: 'KC 인증', use: '카페 카운터·식탁' }, price: '개당 8~15만 원', spaces: ['카페', '주거'], zone: 'N3', store: 'N3-01', color: '#ad8a4c', tip: '카운터 상판에서 전구 중심이 75~85cm 높이가 가장 편한 조도가 나옵니다.', kw: '황동 펜던트 반구형 카페 카운터 식탁 브라스' },
    { id: 'l4', cat: 'lighting', name: '초슬림 LED 직부등 30W', material: '알루미늄·PC 커버', spec: { size: '300×300mm · 30W 4000K', thick: '본체 두께 35mm', fire: 'KC 인증', use: '사무실·창고' }, price: '개당 3~5만 원', spaces: ['사무실'], zone: 'N3', store: 'N3-02', color: '#d7dadb', tip: '4000K는 사무실 기본, 카페에는 3000K가 어울립니다. 같은 색온도로 통일하세요.', kw: 'LED 직부등 30W 초슬림 사무실 창고 4000K' },
    { id: 'l5', cat: 'lighting', name: '우드 셔드 펜던트 (원목)', material: '오크 원목+철', spec: { size: 'Ø180mm · E26', thick: '쉐드 두께 2mm', fire: 'KC 인증', use: '카페·베이커리' }, price: '개당 5~9만 원', spaces: ['카페'], zone: 'E1', store: 'E1-03', color: '#a4794c', tip: '원목 쉐드는 2700K 전구와 써야 나뭇결이 따뜻하게 살아납니다.', kw: '우드 셔드 펜던트 원목 오크 카페 베이커리' },
    { id: 'l6', cat: 'lighting', name: '1구 스위치·콘센트 세트 (매트 화이트)', material: 'PC 소재 매트', spec: { size: '1구 6핀 · 2구 콘센트', thick: '매립형 68mm', fire: 'KC 인증', use: '주거·사무실 교체' }, price: '개당 2,500~6,000원', spaces: ['주거', '사무실', '셀프'], zone: 'E1', store: 'E1-01', color: '#efeeea', tip: '기존 매립함 호환이 먼저입니다. 교체 전 차단기 내리고 사진을 찍어 가면 편합니다.', kw: '스위치 콘센트 매트 화이트 1구 2구 교체' },

    // ── 철물·몰딩 ──
    { id: 'h1', cat: 'hardware', name: '스테인리스 소방문 손잡이', material: 'STS304 스테인리스', spec: { size: '120×600mm', thick: '두께 0.8mm', fire: '방염문 부속', use: '사무실·상가 방화문' }, price: '개당 1.8~3.2만 원', spaces: ['사무실', '카페'], zone: 'E2', store: 'E2-01', color: '#a8acb0', tip: '방화문 손잡이는 문 너비와 미는 방향을 적어 가야 반품 없이 맞습니다.', kw: '소방문 방화문 손잡이 스테인리스 STS304 상가' },
    { id: 'h2', cat: 'hardware', name: '알루미늄 T 바 (천장 마감재)', material: '알루미늄 압출', spec: { size: '30×30mm · 3m', thick: '두께 1.0mm', fire: '불연(금속)', use: '사무실·상가 천장' }, price: '개당 6,000~1.1만 원', spaces: ['사무실', '셀프'], zone: 'E2', store: 'E2-02', color: '#c0c4c7', tip: 'T 바 격자 간격은 600mm가 기본입니다. 천장 평수로 자투리 10%를 더 계산하세요.', kw: '알루미늄 T바 천장 마감재 텍스 사무실' },
    { id: 'h3', cat: 'hardware', name: '원목 걸레받이 몰딩 (9×50mm)', material: 'MDF+무늬목', spec: { size: '2400mm · 9×50mm', thick: '두께 9mm', fire: '방염(1종)', use: '주거·카페 벽 하단' }, price: '개당 4,500~9,000원', spaces: ['주거', '카페'], zone: 'B3', store: 'B3-02', color: '#99693f', tip: '모서리 45도 재단은 마이라는 각도기로 한 번 재 보정하세요. 벽 길이에서 문폭을 빼고 계산합니다.', kw: '걸레받이 몰딩 원목 MDF 50mm 벽 하단' },
    { id: 'h4', cat: 'hardware', name: '화이트 평몰딩 (문선 40mm)', material: '압출 PVC', spec: { size: '2400mm · 40mm', thick: '두께 8mm', fire: '방염(1종)', use: '문틀·천장 몰딩' }, price: '개당 3,500~7,000원', spaces: ['주거', '셀프'], zone: 'B3', store: 'B3-03', color: '#eceae6', tip: 'PVC 몰딩은 접착용 실리콘으로 붙이고 24시간 고정해 두면 들뜸이 적습니다.', kw: '평몰딩 화이트 문선 40mm PVC 셀프' },
    { id: 'h5', cat: 'hardware', name: '카페 가벽용 스틸 스터드', material: '아연도금 경량철골', spec: { size: '65×45mm · 3m', thick: '두께 0.8mm', fire: '준불연(석고 결합)', use: '카페 가벽·사무실 칸막이' }, price: '개당 5,000~8,000원', spaces: ['카페', '사무실'], zone: 'E2', store: 'E2-03', color: '#8a9196', tip: '스터드 간격 400mm, 문틀 주위는 보강재를 넣어야 문이 처지지 않습니다.', kw: '스틸 스터드 경량철골 가벽 칸막이 카페 사무실' },
    { id: 'h6', cat: 'hardware', name: '글라스 파티션용 U채널', material: '알루미늄', spec: { size: '12mm 홀더 · 3m', thick: '두께 1.4mm', fire: '불연(금속)', use: '사무실 유리 칸막이' }, price: '개당 1.2~2.0만 원', spaces: ['사무실'], zone: 'E2', store: 'E2-01', color: '#7b848a', tip: '유리 두께(10·12mm)와 채널 홀더 규격이 맞아야 합니다. 강화유리 여부를 먼저 확인하세요.', kw: '글라스 파티션 U채널 알루미늄 유리 칸막이 사무실' }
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
        price: '㎡당 3.5~5.5만 원 (시공비 별도, 예상 참고)',
        category: '타일·석재',
        summary: '100×100mm 소형 도기 타일을 밝은 줄눈으로 시공한 벽면입니다. 세미매트 유약이라 빛 반사가 은은하고, 카페 주방과 베이커리 포인트 벽에 자주 쓰는 조합입니다.',
        similar: ['t1', 'd4', 't2']
      }
    },
    {
      id: 'ex2', img: './examples/ex2.jpg', label: '월넛 강마루 바닥', cat: '바닥재·마루',
      analysis: {
        material: '강마루(무늬목 표면 + 합판 심재)',
        texture: '무광 우레탄 코팅 · 결이 살아 있는 평활면',
        tone: '다크 월넛 / 딥 브라운',
        uses: ['거실 바닥', '사무실·회의실', '카페 좌석 바닥'],
        price: '㎡당 4.5~7만 원 (자재 기준, 예상 참고)',
        category: '바닥재·마루',
        summary: '짙은 월넛 무늬의 190mm 내외 폭 강마루를 길게 이어 깐 바닥입니다. 사무실·카페 좌석처럼 마모가 많은 곳은 마모층이 두꺼운 상업용 등급을 함께 비교해 보세요.',
        similar: ['d1', 'd2', 'f2']
      }
    },
    {
      id: 'ex3', img: './examples/ex3.jpg', label: '린넨 합지 벽지', cat: '벽지·도배',
      analysis: {
        material: '합지 벽지(린넨 직조 무늬)',
        texture: '무광 · 잔결이 느껴지는 패브릭 엠보',
        tone: '오트밀 / 웜 베이지',
        uses: ['거실·침실 벽', '카페 좌측 벽', '임대 상가 셀프 도배'],
        price: '롤당 1.1~2.2만 원 (예상 참고)',
        category: '벽지·도배',
        summary: '베이지 계열 린넨 무늬의 합지 벽지입니다. 무늬가 작아 이음매가 덜 보이고, 셀프 도배나 임대 상가 원상복구용으로 무난합니다. 상가 소방 점검이 있으면 방염 등급을 확인하세요.',
        similar: ['w2', 'w1', 'w5']
      }
    },
    {
      id: 'ex4', img: './examples/ex4.jpg', label: '매트 콘크리트 필름', cat: '인테리어 필름',
      analysis: {
        material: 'PVC 인테리어 필름(콘크리트 패턴)',
        texture: '매트 · 미세 엠보, 손자국이 적음',
        tone: '시멘트 그레이 / 쿨 뉴트럴',
        uses: ['사무실 문·벽 리폼', '카페 카운터', '엘리베이터 도어(방염 사양)'],
        price: '롤당 9~13만 원 (예상 참고)',
        category: '인테리어 필름',
        summary: '시멘트 질감을 낸 매트 인테리어 필름입니다. 철거 없이 기존 문·벽을 덮는 리폼에 쓰이며, 상업 공간은 방염(1종) 사양과 성적서를 확인하세요.',
        similar: ['f1', 'f5', 't6']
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
  }

  function matches(m) {
    if (state.cat !== 'all' && m.cat !== state.cat) return false;
    var z = zoneOf(m.zone);
    if (!z) return false;
    if (state.district !== 'all' && z.district !== state.district) return false;
    if (state.zone && m.zone !== state.zone) return false;
    var q = (state.query || '').trim().toLowerCase();
    if (q) {
      var hay = [
        m.name, m.material, m.spec.size, m.spec.thick, m.spec.fire, m.spec.use,
        m.price, m.spaces.join(' '), catName(m.cat), z.name, z.items, districtById[z.district].name, m.kw || ''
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
    return '<article class="mat-card" data-id="' + m.id + '">' +
      '<div class="mat-top">' +
        '<span class="swatch" style="background:' + m.color + '" aria-hidden="true"></span>' +
        '<div class="mat-title-wrap">' +
          '<span class="mat-cat">' + esc(catName(m.cat)) + '</span>' +
          '<button class="mat-name" type="button" data-open="' + m.id + '" aria-label="' + esc(m.name) + ' 상세 보기">' + esc(m.name) + '</button>' +
        '</div>' +
        addButtonHtml(m.id) +
      '</div>' +
      '<dl class="mat-specs">' +
        '<dt>재질</dt><dd>' + esc(m.material) + '</dd>' +
        '<dt>규격</dt><dd>' + esc(m.spec.size) + ' · ' + esc(m.spec.thick) + '</dd>' +
        '<dt>방염</dt><dd>' + esc(m.spec.fire) + ' · ' + esc(m.spec.use) + '</dd>' +
      '</dl>' +
      '<div class="md-tags">' + m.spaces.map(function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('') + '</div>' +
      '<div class="mat-foot">' +
        '<span class="mat-price">' + esc(m.price) + '</span>' +
        '<span class="mat-zone">' + esc(d.name) + ' · ' + esc(z.name) + ' (' + z.id + ')</span>' +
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
  }

  function resetFilters() {
    state.query = '';
    state.cat = 'all';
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
        '<p class="md-desc">왼쪽 지도에서 구역을 누르면 취급 품목, 이 구역의 자재, 데모 매장과 지도 검색 링크를 보여 줍니다. 매장 코드는 실제 상호가 아닌 가상의 예시 코드입니다.</p>' +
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
        '<button class="open" type="button" data-open="' + m.id + '"><b>' + esc(m.name) + '</b><span>' + esc(m.spec.size) + ' · ' + esc(m.price) + '</span></button>' +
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
    lines.push('※ 예시 데이터로 자동 생성된 요청서입니다. 실제 매장·재고와 다를 수 있습니다.');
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
        lines.push(n + '. ' + m.name + ' (' + m.spec.size + ') · ' + m.price);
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
    $('#basketSummary').textContent = '총 ' + fee.count + '종 · ' + fee.stores + '개 매장에서 픽업 (모두 예시 데이터)';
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
            '<div class="bk-info"><b>' + esc(m.name) + '</b><span>' + esc(m.spec.size) + ' · ' + esc(m.price) + '</span></div>' +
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
          '<h3>' + esc(m.name) + '</h3>' +
          '<div class="dm-cat">' + esc(catName(m.cat)) + '</div>' +
          '<span class="dm-badge">예시 데이터 · 실제 제휴 매장 아님</span>' +
        '</div>' +
      '</div>' +
      '<dl class="dm-dl">' +
        '<div class="d-row"><dt>재질</dt><dd>' + esc(m.material) + '</dd></div>' +
        '<div class="d-row"><dt>규격</dt><dd>' + esc(m.spec.size) + '</dd></div>' +
        '<div class="d-row"><dt>두께</dt><dd>' + esc(m.spec.thick) + '</dd></div>' +
        '<div class="d-row"><dt>방염</dt><dd>' + esc(m.spec.fire) + '</dd></div>' +
        '<div class="d-row"><dt>용도</dt><dd>' + esc(m.spec.use) + '</dd></div>' +
        '<div class="d-row"><dt>예상 참고 단가대</dt><dd>' + esc(m.price) + '</dd></div>' +
        '<div class="d-row"><dt>추천 공간</dt><dd>' + esc(m.spaces.join(' · ')) + '</dd></div>' +
        '<div class="d-row"><dt>취급 구역</dt><dd>' + esc(d.name) + ' · ' + esc(z.name) + ' (' + z.id + ')</dd></div>' +
        '<div class="d-row"><dt>데모 매장 코드</dt><dd>' + m.store + ' (가상의 예시 매장)</dd></div>' +
      '</dl>' +
      '<p class="dm-tip"><b>현장 팁</b> · ' + esc(m.tip) + '</p>' +
      '<div class="dm-links">' +
        '<a class="map-link" href="' + kakaoUrl(z) + '" target="_blank" rel="noopener noreferrer">카카오맵에서 ‘' + esc(z.search) + '’ 검색</a>' +
        '<a class="map-link" href="' + naverUrl(z) + '" target="_blank" rel="noopener noreferrer">네이버지도에서 검색</a>' +
      '</div>';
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
        '<button class="open" type="button" data-open="' + m.id + '"><b>' + esc(m.name) + '</b><span>' + esc(catName(m.cat)) + ' · ' + esc(m.price) + '</span></button>' +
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
      var hay = [m.name, m.material, m.kw || '', m.spaces.join(' ')].join(' ').toLowerCase();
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
    version: '1.0.0',
    models: GEMINI_MODELS.slice(),
    feeRules: FEE,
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
        district: state.district,
        zone: state.zone,
        mapZone: state.mapZone,
        view: view.map(function (m) { return m.id; }),
        total: MATERIALS.length,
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
