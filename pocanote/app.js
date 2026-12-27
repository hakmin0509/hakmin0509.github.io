'use strict';

/* ============================================================
   PocaNote · 포카노트 v1.0.0
   - 순수 HTML/CSS/JS, 서버 없음. 모든 데이터는 이 기기(IndexedDB)에만 저장.
   - 정품 점검은 공식 감정이 아닌 육안·픽셀 참고 가이드입니다.
   ============================================================ */

const APP_VERSION = '1.0.0';
const TYPES = ['album', 'lucky', 'fansign', 'md', 'broadcast', 'other'];
const STATUSES = ['owned', 'wish', 'dup'];
const VIEWS = ['binder', 'check', 'price', 'more'];
const CURS_ALL = ['KRW', 'USD', 'JPY', 'EUR'];
const CUR_META = {
  KRW: { sym: '₩', dec: 0 },
  USD: { sym: '$', dec: 2 },
  JPY: { sym: '¥', dec: 0 },
  EUR: { sym: '€', dec: 2 }
};
const DEFAULT_RATES = { usd: 1380, jpy100: 920, eur: 1490 };
const AN_W = 256, AN_H = 384;

const CHECK_ITEMS = [
  { key: 'corner', title: 'chk1Title', desc: 'chk1Desc' },
  { key: 'crop', title: 'chk2Title', desc: 'chk2Desc' },
  { key: 'back', title: 'chk3Title', desc: 'chk3Desc' },
  { key: 'texture', title: 'chk4Title', desc: 'chk4Desc' },
  { key: 'nub', title: 'chk5Title', desc: 'chk5Desc' },
  { key: 'seller', title: 'chk6Title', desc: 'chk6Desc' }
];

const ART_PALETTES = [
  { a: '#7C6CF0', b: '#C9BBFF', c: '#FFD3EE', ink: '#FFFFFF' },
  { a: '#4BB6E8', b: '#BDEBFF', c: '#DCCBFF', ink: '#103B58' },
  { a: '#F28BB5', b: '#FFD4E4', c: '#FFE9B0', ink: '#5A1F3A' },
  { a: '#F0B24A', b: '#FFE3A6', c: '#FFD0DC', ink: '#5A3A08' },
  { a: '#2FAE9A', b: '#A9F0E4', c: '#D6D0FF', ink: '#0B3F38' },
  { a: '#8A6BE8', b: '#F5C3F0', c: '#BFE3FF', ink: '#FFFFFF' }
];

const SAFETY = {
  ko: {
    items: [
      ['kr_video', '판매자에게 실물 영상(손에 들고 앞·뒤·기울임)을 요청했어요'],
      ['kr_history', '사기 이력·계좌를 조회했어요 (더치트·경찰청 안내)'],
      ['kr_escrow', '번개장터 등 안전결제(에스크로)로 진행해요'],
      ['kr_account', '입금 계좌 예금주가 판매자와 같은지 확인했어요'],
      ['kr_price', '시세보다 지나치게 싼 가격은 의심해요']
    ],
    links: [
      ['경찰청 전기통신금융사기·사기계좌 조회 안내', 'https://ecrm.police.go.kr'],
      ['더치트 — 사기 이력 조회', 'https://thecheat.co.kr']
    ]
  },
  en: {
    items: [
      ['gl_paypal', 'Pay with PayPal Goods & Services (not Friends & Family) for buyer protection'],
      ['gl_video', 'Ask for a timestamped live video of the card (hand + front / tilt / back)'],
      ['gl_history', 'Check the seller’s account history, reviews and other listings'],
      ['gl_cekrek', 'In Indonesia, verify the recipient account on cekrekening.id before paying'],
      ['gl_price', 'Be wary of prices far below the market value']
    ],
    links: [
      ['PayPal — Goods & Services buyer protection', 'https://www.paypal.com'],
      ['cekrekening.id — Indonesian account check', 'https://cekrekening.id']
    ]
  }
};

/* ------------------------------------------------------------
   i18n
   ------------------------------------------------------------ */
const I18N = {
  ko: {
    docTitle: '포카노트 · PocaNote — 포토카드 도감 & 정품·시세 노트',
    tagline: '포토카드 도감',
    tabBind: '바인더', tabCheck: '정품 점검', tabPrice: '시세·환율', tabMore: '더보기',

    binderTitle: '내 바인더',
    statOwned: '보유', statWish: '위시', statDup: '중복·양도', statValue: '총 추정 가치',
    searchPh: '그룹명·멤버 검색',
    filterAll: '전체', filterOwned: '보유', filterWish: '위시', filterDup: '중복(양도)',
    sampleBanner: '가상의 샘플 카드 4장이 들어 있어요',
    sampleClear: '샘플 지우기',
    sampleTag: '샘플',
    sampleCardNote: '샘플 카드예요 (가상의 그룹·멤버). 지우고 내 카드를 등록해 보세요.',
    addCard: '카드 추가',
    emptyTitle: '아직 카드가 없어요',
    emptyBody: '＋ 카드 추가로 첫 포토카드를 등록해 보세요.',
    emptyFilteredTitle: '조건에 맞는 카드가 없어요',
    emptyFilteredBody: '다른 검색어나 필터를 써 보세요.',
    st_owned: '보유', st_wish: '위시', st_dup: '중복',
    ty_album: '앨범', ty_lucky: '럭키드로우', ty_fansign: '팬싸', ty_md: 'MD·굿즈', ty_broadcast: '방송', ty_other: '기타',
    noPrice: '시세 미입력',

    formAddTitle: '카드 추가', formEditTitle: '카드 수정',
    photoPick: '사진 선택', photoRemove: '사진 제거', photoHint: '사진은 이 기기에만 저장돼요', photoNone: '사진 없음',
    fieldGroup: '그룹명', fieldMember: '멤버명', fieldType: '종류', fieldStatus: '상태', fieldBuy: '구매가', fieldMarket: '예상 시세', fieldMemo: '메모',
    phGroup: '예: NOVA', phMember: '예: Yuna', phMemo: '특전·상태·거래처 메모',
    errGroup: '그룹명을 입력해 주세요.',
    btnCancel: '취소', btnSave: '저장', btnDelete: '삭제', btnEdit: '수정', btnClose: '닫기',
    saveOk: '저장했어요', deleteOk: '삭제했어요', samplesCleared: '샘플 카드를 지웠어요',
    confirmDeleteTitle: '이 카드를 삭제할까요?', confirmDeleteBody: '삭제한 카드는 되돌릴 수 없어요.',
    detailAdded: '등록일', detailCheckBtn: '정품 점검', detailPriceBtn: '시세 보기', detailWmBtn: '워터마크',

    checkTitle: '정품 점검',
    checkNotice: '공식 감정이 아닌 육안 점검 가이드(참고용)입니다. 최종 판단은 공식 감정·판매자 인증으로 확인하세요.',
    cmpTitle: '사진 비교기', cmpMine: '내 카드', cmpRef: '공식 참고 사진', cmpUpload: '사진 올리기', cmpRemove: '빼기',
    modeSide: '나란히', modeOverlay: '겹쳐보기', zoomLabel: '확대', opacityLabel: '겹침 농도', cmpReset: '확대 초기화',
    cmpHint: '같은 위치를 확대해 모서리·재단선·뒷면 글자를 비교하세요. 확대 상태에서 끌어서 이동할 수 있어요.',
    checkListTitle: '육안 체크리스트 (6항목)',
    targetLabel: '점검 대상 카드 (선택)', targetNone: '선택 안 함',
    optGood: '양호', optUnsure: '불확실', optIssue: '이상', optNone: '미확인',
    resultPending: '점검 전', resultSafe: '안전', resultWarn: '주의', resultRisk: '재확인 권장',
    resultTextPending: '항목을 선택하면 점수와 판정이 나와요.',
    resultTextSafe: '육안상 큰 이상이 없는 편이에요. 고가 거래 전에는 판매자 인증을 함께 확인하세요.',
    resultTextWarn: '불확실하거나 이상한 항목이 있어요. 공식 참고 사진과 다시 비교해 보세요.',
    resultTextRisk: '이상 항목이 많아요. 구매를 보류하고 공식 인증·실물 영상을 확인하세요.',
    resultAnsweredFmt: '확인 {a}/{n}',
    copySummary: '요약 복사', copyDone: '요약을 복사했어요', copyFail: '복사하지 못했어요',
    checkDisclaimerShort: '※ 참고용 육안 가이드 · 공식 감정 아님',
    chk1Title: '모서리 라운딩·재단선', chk1Desc: '모서리 둥글기와 재단선이 균일한지',
    chk2Title: '도안 확대·잘림(크롭)', chk2Desc: '같은 도안인데 확대·잘림이 다른지',
    chk3Title: '뒷면 색감·로고 선명도', chk3Desc: '뒷면 인쇄 색감과 로고 선명도가 같은지',
    chk4Title: '두께·종이 질감·광택', chk4Desc: '카드 두께와 종이 질감, 코팅 광택이 같은지',
    chk5Title: '재단 꽁다리(탭 흔적)', chk5Desc: '모서리·옆면에 재단 꽁다리 흔적이 없는지',
    chk6Title: '판매자 인증(실물 영상·영수증)', chk6Desc: '실물 영상·영수증 등 판매자 인증을 확인했는지',

    anTitle: '자동 픽셀 비교', anBeta: '간이 SSIM',
    anIntro: '두 사진을 256×384로 정규화해 5가지 지표와 픽셀 차이 히트맵을 계산해요.',
    anEmpty: '내 카드와 참고 사진을 모두 올리면 자동으로 비교해 드려요.',
    anOverall: '종합 유사도',
    anVerdictHigh: '유사도 높음 (참고)', anVerdictMid: '판단 보류 (Inconclusive)', anVerdictDiff: '차이 큼 (재확인 권장)',
    anTextHigh: '5개 지표가 전반적으로 비슷해요. 그래도 촬영 각도·조명·슬리브 반사에 따라 오차가 크니 참고용으로만 보세요.',
    anTextMid: '사진 각도·조명·반사 때문에 자동 판정을 보류했어요. 같은 위치·조명에서 다시 촬영해 비교해 보세요.',
    anTextDiff: '차이가 큰 영역이 보여요. 재단·인쇄·뒷면을 직접 확인하고 판매자 인증을 요구하세요.',
    anModeHeat: '차이 히트맵', anModeBlend: '겹쳐보기', anLegendLow: '차이 큼', anLegendHigh: '일치',
    anMAspect: '① 비율 (Aspect)', anMColor: '② 평균 색감·색온도', anMHist: '③ RGB 히스토그램',
    anMHistSub: '채널별 분포 유사도', anMEdge: '④ 테두리·엣지 강도', anMSSIM: '⑤ 구조적 유사도 (SSIM)',
    anDisclaimer: '※ 간이 픽셀 비교는 공식 감정이 아닙니다. 촬영 각도·조명·슬리브 반사에 따라 오차가 큽니다.',

    shotTitle: '정면·기울임·뒷면 3장 가이드',
    shotIntro: '판매자에게 실물 사진을 요청할 때 이 3장을 받아 두면 비교가 쉬워요.',
    shotFront: '정면', shotFrontHint: '정면 전체, 그림자 없이',
    shotTilt: '기울임', shotTiltHint: '빛을 비스듬히 비춰 홀로그램·광택 확인',
    shotBack: '뒷면', shotBackHint: '뒷면 로고·인쇄 선명하게',
    shotReqBtn: '판매자 요청 문구 복사',
    shotReqMsg: '정면·기울임(빛 반사)·뒷면 3장 사진과 타임스탬프가 있는 실물 영상 부탁드려요. 영수증도 함께 확인하고 싶어요.',

    safetyTitle: '거래 안전 체크 · 공식 링크',
    safetyNote: '링크는 공식 안내 페이지로 새 창에서 열려요. 앱은 외부로 어떤 정보도 보내지 않습니다.',

    priceTitle: '시세·환율',
    dealTitle: '내 거래가 적정성', dealCardLabel: '내 카드로 비교 (선택)', dealManual: '직접 입력',
    dealOfferLabel: '내 거래가 (목표/판매가)', dealRefLabel: '참고 시세',
    dealHint: '구매자 기준 판정이에요. 내 거래가가 참고 시세보다 낮으면 꿀매, 높으면 비쌈이에요.',
    dealEmpty: '금액을 입력하면 적정성을 판정해 드려요.',
    verdictDeal: '꿀매', verdictFair: '적정', verdictHigh: '비쌈',
    dealDiffDeal: '참고 시세보다 {amount} ({pct}%) 저렴해요',
    dealDiffFair: '참고 시세와 비슷해요 (차이 {amount} · {pct}%)',
    dealDiffHigh: '참고 시세보다 {amount} ({pct}%) 비싸요',
    dealCardBuyInfo: '내 구매가: {amount}',
    dealRefNote: '참고 시세는 내장 데이터가 아닌 내가 입력·수정하는 값이에요.',
    convTitle: '4통화 즉시 환산', convAmount: '금액',
    ratesSummary: '기준 환율·기준일 수정', rateDateLabel: '기준일', rateReset: '기본값으로',
    rateNote: '내장 참고 환율이라 실제 환율과 다를 수 있어요. 직접 수정할 수 있습니다.',
    rateResetDone: '기본 환율로 되돌렸어요',
    feeTitle: '수수료·배송비 계산기', feeGoods: '상품가', feeRate: '수수료율 (%)', feeShip: '배송비 (KRW)', feeOther: '기타 비용 (KRW)',
    feePresetDirect: '직거래 0%', feePresetPlatform: '플랫폼 3.5%', feePresetAgency: '대행 10%',
    feePresetNote: '예시 값이에요. 실제 수수료율은 직접 확인 후 입력하세요.',
    feeTotal: '총 체감 단가', feeLineGoods: '상품가', feeLineFee: '수수료', feeLineShip: '배송비', feeLineOther: '기타',

    moreTitle: '더보기',
    certTitle: '바인더 인증 카드', certDesc: '내 수집 현황을 1080×1350 이미지로 저장해 스레드·X·인스타에 공유하세요.',
    certDownload: 'PNG 다운로드', certShare: '공유', certSaved: '이미지를 저장했어요', certFail: '이미지를 만들지 못했어요',
    certHeadline: '바인더 리포트', certSub: '내 포토카드 수집 현황', certNoCards: '아직 카드가 없어요', certMoreFmt: '외 {n}장',
    wmTitle: '사진 도용 방지 워터마크', wmDesc: '거래·인증 사진을 올리기 전에 @핸들·날짜 워터마크를 넣어 도용을 막아 보세요.',
    wmOpen: '워터마크 만들기', wmFromCheck: '내 카드 사진에 워터마크 넣기', wmModalTitle: '사진 워터마크',
    wmPick: '사진 올리기', wmChange: '사진 바꾸기', wmTextLabel: '워터마크 문구',
    wmTextPh: '@myhandle · 양도용 · 2026-12-27',
    wmLayoutDiag: '대각선 패턴', wmLayoutBottom: '하단 단일', wmOpacity: '투명도',
    wmDownload: '워터마크 PNG 다운로드', wmSaved: '워터마크 이미지를 저장했어요', wmNeedPhoto: '먼저 사진을 올려 주세요.',
    wmNote: '워터마크는 내 기기에서만 입혀지며 사진은 어디에도 전송되지 않아요.',
    dataTitle: '데이터 백업·복원', dataDesc: '카드·사진·설정을 JSON 파일 하나로 내보내고 복원할 수 있어요.',
    exportBtn: 'JSON 내보내기', importBtn: 'JSON 불러오기', exportDone: '백업 파일을 저장했어요 (카드 {n}장)',
    importTitle: '백업을 어떻게 복원할까요?', importInfo: '카드 {n}장 · 내보낸 날짜 {date}',
    importMerge: '병합', importMergeDesc: '기존 카드에 백업 카드를 더해요 (같은 카드는 덮어쓰기)',
    importOverwrite: '덮어쓰기', importOverwriteDesc: '지금 데이터를 모두 지우고 백업 내용으로 바꿔요',
    importInvalid: '포카노트 백업 파일이 아니에요.',
    importDoneMerge: '백업을 병합했어요 (카드 {n}장)', importDoneOverwrite: '백업으로 복원했어요 (카드 {n}장)',
    clearBtn: '전체 초기화', clearTitle: '전체 초기화할까요?',
    clearBody: '모든 카드·사진·설정이 삭제되고 처음 상태(샘플 카드 4장)로 돌아갑니다.',
    clearDone: '처음 상태로 초기화했어요',
    pwaTitle: '홈 화면에 설치', pwaDesc: '앱처럼 전체 화면으로 열리고 오프라인에서도 쓸 수 있어요. 데이터는 이 기기에만 저장됩니다.',
    pwaInstallBtn: '지금 설치하기',
    pwaStepAndroid: "Android Chrome: 오른쪽 위 ⋮ → '홈 화면에 추가'",
    pwaStepIos: "iPhone Safari: 공유 버튼 → '홈 화면에 추가'",
    pwaStepDesktop: 'PC Chrome/Edge: 주소창 오른쪽 설치 아이콘',
    pwaStatusReady: '오프라인 사용 준비됨 · 이 기기에만 저장',
    pwaStatusInstalled: '이미 설치된 앱으로 실행 중이에요',
    pwaStatusUnsupported: '이 브라우저는 홈 화면 설치를 지원하지 않아요',
    noticeTitle: '참고 & 안내',
    notice1Title: '정품 점검은 참고용', notice1Body: '육안 체크리스트와 점수, 간이 픽셀 비교는 공식 감정이 아닌 참고용 가이드입니다. 고가 거래 전에는 공식 감정·판매자 인증을 함께 확인하세요.',
    notice2Title: '시세·환율은 참고용', notice2Body: '실시간 시세를 자동으로 모으지 않습니다. 모든 가격과 환율은 사용자가 입력·수정하며 실제 거래 조건과 다를 수 있습니다.',
    notice3Title: '사진은 내 기기에만', notice3Body: '직접 업로드·촬영한 사진은 외부로 전송되지 않고 이 브라우저(IndexedDB)에만 저장됩니다. 백업 JSON에는 사진이 포함됩니다.',
    notice4Title: '저작권·초상권 안전', notice4Body: '샘플 카드는 가상의 그룹·멤버와 자체 제작 그래픽이며 실제 아이돌 사진·공식 로고를 포함하지 않습니다. 비교용 사진은 본인이 정당하게 보유한 이미지만 올려 주세요.',
    appAbout: '포카노트 v1.0.0 · 서버 없이 기기에서만 동작하는 오프라인 PWA',
    toastPhotoFail: '사진을 불러오지 못했어요.'
  },
  en: {
    docTitle: 'PocaNote — Photocard binder, visual check & price notes',
    tagline: 'Photocard binder',
    tabBind: 'Binder', tabCheck: 'Check', tabPrice: 'Price & FX', tabMore: 'More',

    binderTitle: 'My Binder',
    statOwned: 'Owned', statWish: 'Wishlist', statDup: 'Dupes / For sale', statValue: 'Est. value',
    searchPh: 'Search group or member',
    filterAll: 'All', filterOwned: 'Owned', filterWish: 'Wishlist', filterDup: 'Dupes',
    sampleBanner: '4 fictional sample cards are included',
    sampleClear: 'Clear samples',
    sampleTag: 'Sample',
    sampleCardNote: 'Sample card (fictional group & member). Clear samples and add your own.',
    addCard: 'Add card',
    emptyTitle: 'No cards yet',
    emptyBody: 'Tap Add card to register your first photocard.',
    emptyFilteredTitle: 'No cards match',
    emptyFilteredBody: 'Try another keyword or filter.',
    st_owned: 'Owned', st_wish: 'Wish', st_dup: 'Dupe',
    ty_album: 'Album', ty_lucky: 'Lucky draw', ty_fansign: 'Fansign', ty_md: 'MD / Goods', ty_broadcast: 'Broadcast', ty_other: 'Other',
    noPrice: 'No price',

    formAddTitle: 'Add card', formEditTitle: 'Edit card',
    photoPick: 'Choose photo', photoRemove: 'Remove photo', photoHint: 'Photos stay on this device only', photoNone: 'No photo',
    fieldGroup: 'Group', fieldMember: 'Member', fieldType: 'Type', fieldStatus: 'Status', fieldBuy: 'Purchase price', fieldMarket: 'Est. market price', fieldMemo: 'Memo',
    phGroup: 'e.g. NOVA', phMember: 'e.g. Yuna', phMemo: 'Bonus, condition, seller notes',
    errGroup: 'Please enter a group name.',
    btnCancel: 'Cancel', btnSave: 'Save', btnDelete: 'Delete', btnEdit: 'Edit', btnClose: 'Close',
    saveOk: 'Saved', deleteOk: 'Deleted', samplesCleared: 'Sample cards cleared',
    confirmDeleteTitle: 'Delete this card?', confirmDeleteBody: "This can't be undone.",
    detailAdded: 'Added', detailCheckBtn: 'Check', detailPriceBtn: 'Price', detailWmBtn: 'Watermark',

    checkTitle: 'Visual check',
    checkNotice: 'This is a visual reference guide, not an official appraisal. Confirm with official authentication or seller proof before a final decision.',
    cmpTitle: 'Photo comparison', cmpMine: 'My card', cmpRef: 'Official reference', cmpUpload: 'Upload photo', cmpRemove: 'Remove',
    modeSide: 'Side by side', modeOverlay: 'Overlay', zoomLabel: 'Zoom', opacityLabel: 'Overlay opacity', cmpReset: 'Reset zoom',
    cmpHint: 'Zoom in on the same spot to compare corners, cut lines and back text. Drag to pan while zoomed.',
    checkListTitle: 'Visual checklist (6 items)',
    targetLabel: 'Target card (optional)', targetNone: 'None',
    optGood: 'OK', optUnsure: 'Unsure', optIssue: 'Issue', optNone: 'Not checked',
    resultPending: 'Not scored', resultSafe: 'Looks safe', resultWarn: 'Caution', resultRisk: 'Re-check advised',
    resultTextPending: 'Pick an option for each item to see the score and verdict.',
    resultTextSafe: 'Nothing obviously wrong from the visual check. Still confirm seller proof for high-value deals.',
    resultTextWarn: 'Some items are unsure or look off. Compare again with the official reference photo.',
    resultTextRisk: 'Several issues found. Hold off and confirm official authentication or a live video from the seller.',
    resultAnsweredFmt: '{a}/{n} checked',
    copySummary: 'Copy summary', copyDone: 'Summary copied', copyFail: "Couldn't copy",
    checkDisclaimerShort: '※ Visual reference guide · not an official appraisal',
    chk1Title: 'Corner rounding & cut lines', chk1Desc: 'Corners and cut edges are even',
    chk2Title: 'Print scale & crop', chk2Desc: 'Same artwork, same enlargement and crop',
    chk3Title: 'Back color & logo sharpness', chk3Desc: 'Back print color and logo clarity match',
    chk4Title: 'Thickness, paper & gloss', chk4Desc: 'Card thickness, paper texture and coating match',
    chk5Title: 'Cut nubs (tab marks)', chk5Desc: 'No leftover nubs on corners or edges',
    chk6Title: 'Seller proof (video · receipt)', chk6Desc: 'Live product video or receipt checked',

    anTitle: 'Auto pixel comparison', anBeta: 'lite SSIM',
    anIntro: 'Normalizes both photos to 256×384 and computes 5 metrics plus a pixel-difference heatmap.',
    anEmpty: 'Upload both your card and the reference photo to compare automatically.',
    anOverall: 'Overall similarity',
    anVerdictHigh: 'High similarity (reference)', anVerdictMid: 'Inconclusive', anVerdictDiff: 'Large difference (re-check)',
    anTextHigh: 'All five metrics are broadly similar. Shooting angle, lighting and sleeve glare still cause large errors — use as reference only.',
    anTextMid: 'Verdict is inconclusive due to angle, lighting or glare. Retake photos under the same light and angle.',
    anTextDiff: 'Large differences detected. Check cut, print and back side yourself and ask the seller for proof.',
    anModeHeat: 'Diff heatmap', anModeBlend: 'Blend', anLegendLow: 'Large diff', anLegendHigh: 'Match',
    anMAspect: '① Aspect ratio', anMColor: '② Avg color & temp', anMHist: '③ RGB histogram',
    anMHistSub: 'Per-channel distribution', anMEdge: '④ Edge / border strength', anMSSIM: '⑤ Structural similarity (SSIM)',
    anDisclaimer: '※ Simplified pixel comparison is not an official appraisal. Angle, lighting and sleeve reflections cause large errors.',

    shotTitle: 'Front / Tilt / Back photo guide',
    shotIntro: 'Ask the seller for these 3 shots to make comparison easy.',
    shotFront: 'Front', shotFrontHint: 'Full front, evenly lit',
    shotTilt: 'Tilt', shotTiltHint: 'Tilt under light for hologram & gloss',
    shotBack: 'Back', shotBackHint: 'Sharp back logo & print',
    shotReqBtn: 'Copy request message for seller',
    shotReqMsg: 'Could you share 3 photos (front, tilted with light reflection, back) and a timestamped live video of the card? A receipt would help too.',

    safetyTitle: 'Safe trading checklist & official links',
    safetyNote: 'Links open official pages in a new tab. The app never sends any data outside.',

    priceTitle: 'Price & FX',
    dealTitle: 'Deal fairness', dealCardLabel: 'Compare with a card (optional)', dealManual: 'Enter manually',
    dealOfferLabel: 'My price (target / asking)', dealRefLabel: 'Reference price',
    dealHint: "Judged from a buyer's view: below the reference is a good deal, above is expensive.",
    dealEmpty: 'Enter an amount to see the fairness result.',
    verdictDeal: 'Good deal', verdictFair: 'Fair', verdictHigh: 'Expensive',
    dealDiffDeal: '{amount} ({pct}%) below the reference price',
    dealDiffFair: 'Close to the reference price (diff {amount} · {pct}%)',
    dealDiffHigh: '{amount} ({pct}%) above the reference price',
    dealCardBuyInfo: 'I paid: {amount}',
    dealRefNote: 'Reference prices are values you enter or edit — not live market data.',
    convTitle: '4-currency converter', convAmount: 'Amount',
    ratesSummary: 'Edit reference rates & date', rateDateLabel: 'Rate date', rateReset: 'Reset to default',
    rateNote: 'Built-in reference rates may differ from live rates. You can edit them.',
    rateResetDone: 'Rates reset to default',
    feeTitle: 'Fees & shipping calculator', feeGoods: 'Item price', feeRate: 'Fee rate (%)', feeShip: 'Shipping (KRW)', feeOther: 'Other costs (KRW)',
    feePresetDirect: 'In person 0%', feePresetPlatform: 'Platform 3.5%', feePresetAgency: 'Proxy 10%',
    feePresetNote: 'Example values. Check the actual fee rate before entering.',
    feeTotal: 'Total cost', feeLineGoods: 'Item', feeLineFee: 'Fee', feeLineShip: 'Shipping', feeLineOther: 'Other',

    moreTitle: 'More',
    certTitle: 'Binder report card', certDesc: 'Save your collection summary as a 1080×1350 image to share on Threads, X or Instagram.',
    certDownload: 'Download PNG', certShare: 'Share', certSaved: 'Image downloaded', certFail: "Couldn't create the image",
    certHeadline: 'Binder Report', certSub: 'My photocard collection', certNoCards: 'No cards yet', certMoreFmt: '+{n} more',
    wmTitle: 'Anti-theft photo watermark', wmDesc: 'Add a @handle and date watermark before posting trade or proof photos to deter reuse.',
    wmOpen: 'Create watermark', wmFromCheck: 'Watermark my card photo', wmModalTitle: 'Photo watermark',
    wmPick: 'Upload photo', wmChange: 'Change photo', wmTextLabel: 'Watermark text',
    wmTextPh: '@myhandle · for sale · 2026-12-27',
    wmLayoutDiag: 'Diagonal pattern', wmLayoutBottom: 'Bottom single', wmOpacity: 'Opacity',
    wmDownload: 'Download watermark PNG', wmSaved: 'Watermark image downloaded', wmNeedPhoto: 'Upload a photo first.',
    wmNote: 'Watermarking happens only on this device — photos are never sent anywhere.',
    dataTitle: 'Backup & restore', dataDesc: 'Export cards, photos and settings into one JSON file and restore them anytime.',
    exportBtn: 'Export JSON', importBtn: 'Import JSON', exportDone: 'Backup saved ({n} cards)',
    importTitle: 'How should this backup be restored?', importInfo: '{n} cards · exported {date}',
    importMerge: 'Merge', importMergeDesc: 'Add backup cards to your binder (same card overwrites)',
    importOverwrite: 'Overwrite', importOverwriteDesc: 'Replace all current data with the backup',
    importInvalid: 'This is not a PocaNote backup file.',
    importDoneMerge: 'Backup merged ({n} cards)', importDoneOverwrite: 'Backup restored ({n} cards)',
    clearBtn: 'Reset everything', clearTitle: 'Reset everything?',
    clearBody: 'All cards, photos and settings will be deleted and the app returns to its first-run state (4 sample cards).',
    clearDone: 'Reset to the initial state',
    pwaTitle: 'Install to home screen', pwaDesc: 'Opens full-screen like an app and works offline. Everything stays on this device.',
    pwaInstallBtn: 'Install now',
    pwaStepAndroid: "Android Chrome: ⋮ menu → 'Add to Home screen'",
    pwaStepIos: "iPhone Safari: Share → 'Add to Home Screen'",
    pwaStepDesktop: 'Desktop Chrome/Edge: install icon in the address bar',
    pwaStatusReady: 'Offline-ready · stored on this device only',
    pwaStatusInstalled: 'Running as an installed app',
    pwaStatusUnsupported: "This browser doesn't support home screen install",
    noticeTitle: 'Notes & disclaimer',
    notice1Title: 'Checks are for reference', notice1Body: 'The visual checklist, score and lite pixel comparison are a reference guide, not an official appraisal. Confirm official authentication and seller proof for high-value deals.',
    notice2Title: 'Prices & rates are references', notice2Body: 'No live price crawling. All prices and rates are entered or edited by you and may differ from actual market conditions.',
    notice3Title: 'Photos stay on your device', notice3Body: 'Photos you upload are never sent anywhere and are stored only in this browser (IndexedDB). Backup JSON files include photos.',
    notice4Title: 'Copyright-safe by design', notice4Body: 'Sample cards use fictional groups/members and original graphics — no real idol photos or official logos. Upload only images you legitimately have for comparison.',
    appAbout: 'PocaNote v1.0.0 · offline PWA that runs entirely on your device',
    toastPhotoFail: "Couldn't load the photo."
  }
};

/* ------------------------------------------------------------
   Runtime variables
   ------------------------------------------------------------ */
let lang = 'ko';
let state = null;
let activeTab = 'binder';
let detailId = null;
let editingId = null;
let formPhoto = null;
let pendingImport = null;
let confirmCb = null;
let deferredPrompt = null;
let toastTimer = null;
let analysis = null;
let analysisKey = '';
let analysisSeq = 0;
let wmPhoto = null;
let wmSeq = 0;
let wmImgCache = { src: null, img: null };

/* ------------------------------------------------------------
   Tiny helpers
   ------------------------------------------------------------ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const todayStr = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function t(key, vars) {
  const table = I18N[lang] || I18N.ko;
  let s = table[key] ?? I18N.ko[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split('{' + k + '}').join(String(v));
  return s;
}

function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('image load failed'));
    img.src = src;
  });
}

function fileToDataURL(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(file);
  });
}

async function resizeImage(file, maxSide, quality) {
  const dataUrl = await fileToDataURL(file);
  const img = await loadImage(dataUrl);
  const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
  const sc = Math.min(1, maxSide / Math.max(w0, h0));
  const w = Math.max(1, Math.round(w0 * sc)), h = Math.max(1, Math.round(h0 * sc));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const cx = cv.getContext('2d');
  cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, w, h);
  cx.drawImage(img, 0, 0, w, h);
  return cv.toDataURL('image/jpeg', quality);
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (e) { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}

function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
}

/* ------------------------------------------------------------
   Currency
   ------------------------------------------------------------ */
function krwPer(cur) {
  const r = state.settings.rates;
  if (cur === 'USD') return r.usd;
  if (cur === 'JPY') return r.jpy100 / 100;
  if (cur === 'EUR') return r.eur;
  return 1;
}
const toKRW = (amount, cur) => (Number(amount) || 0) * krwPer(cur || 'KRW');
const fromKRW = (krw, cur) => (Number(krw) || 0) / krwPer(cur || 'KRW');
const convert = (amount, from, to) => fromKRW(toKRW(amount, from), to);

function fmtMoney(amount, cur) {
  const meta = CUR_META[cur] || CUR_META.KRW;
  let n = Number(amount);
  if (!isFinite(n)) n = 0;
  if (Math.abs(n) < 10 ** -(meta.dec + 1)) n = 0;
  const abs = Math.abs(n);
  const num = abs.toLocaleString('en-US', { minimumFractionDigits: meta.dec, maximumFractionDigits: meta.dec });
  return (n < 0 ? '-' : '') + meta.sym + num;
}
const numOr0 = (v) => { const n = parseFloat(v); return isFinite(n) && n > 0 ? n : 0; };

/* ------------------------------------------------------------
   State & storage (IndexedDB with localStorage fallback)
   ------------------------------------------------------------ */
function makeSamples() {
  const now = Date.now();
  const defs = [
    { group: 'NOVA', member: 'Yuna', type: 'album', status: 'owned', buy: 18000, market: 32000, art: 0, memo: '' },
    { group: 'LUNA', member: 'Sora', type: 'lucky', status: 'owned', buy: 22000, market: 45000, art: 1, memo: '' },
    { group: 'STARLIGHT', member: 'Mina', type: 'fansign', status: 'wish', buy: 0, market: 85000, art: 2, memo: '' },
    { group: 'AURORA', member: 'Rin', type: 'md', status: 'dup', buy: 15000, market: 26000, art: 3, memo: '' }
  ];
  return defs.map((d, i) => ({
    id: 'sample-' + (i + 1), sample: true, photo: null,
    buyCur: 'KRW', marketCur: 'KRW',
    createdAt: new Date(now - (4 - i) * 60000).toISOString(),
    ...d
  }));
}

function defaultState() {
  return {
    version: 1,
    lang: 'ko',
    cards: makeSamples(),
    settings: { rates: { ...DEFAULT_RATES, date: todayStr() } },
    compare: { mine: null, ref: null, mode: 'side', zoom: 1, panX: 0, panY: 0, opacity: 0.5 },
    check: { targetId: null, items: {} },
    shots: { front: null, tilt: null, back: null },
    safety: {},
    anMode: 'heatmap',
    wm: { text: '', layout: 'diag', opacity: 0.35 },
    deal: { cardId: '', offer: '', offerCur: 'KRW', ref: '', refCur: 'KRW' },
    conv: { amount: 10000, cur: 'KRW' },
    fee: { goods: '', cur: 'KRW', rate: 3.5, ship: 0, other: 0 },
    ui: { filter: 'all', search: '' }
  };
}

function normalizeState(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.cards)) return null;
  const base = defaultState();
  const out = {
    ...base,
    ...s,
    settings: {
      ...base.settings,
      ...(s.settings || {}),
      rates: { ...base.settings.rates, ...((s.settings || {}).rates || {}) }
    },
    compare: { ...base.compare, ...(s.compare || {}) },
    check: { ...base.check, ...(s.check || {}), items: { ...((s.check || {}).items || {}) } },
    shots: { front: null, tilt: null, back: null, ...(s.shots || {}) },
    safety: { ...(s.safety || {}) },
    wm: { ...base.wm, ...(s.wm || {}) },
    deal: { ...base.deal, ...(s.deal || {}) },
    conv: { ...base.conv, ...(s.conv || {}) },
    fee: { ...base.fee, ...(s.fee || {}) },
    ui: { ...base.ui, ...(s.ui || {}) }
  };
  if (!['ko', 'en'].includes(out.lang)) out.lang = 'ko';
  if (!['heatmap', 'blend'].includes(out.anMode)) out.anMode = 'heatmap';
  if (!['side', 'overlay'].includes(out.compare.mode)) out.compare.mode = 'side';
  out.cards = s.cards.filter((c) => c && typeof c === 'object').map((c) => ({
    id: c.id || uid(),
    group: String(c.group || ''),
    member: String(c.member || ''),
    type: TYPES.includes(c.type) ? c.type : 'other',
    status: STATUSES.includes(c.status) ? c.status : 'owned',
    buy: Number(c.buy) || 0,
    buyCur: c.buyCur === 'USD' ? 'USD' : 'KRW',
    market: Number(c.market) || 0,
    marketCur: c.marketCur === 'USD' ? 'USD' : 'KRW',
    memo: String(c.memo || ''),
    photo: typeof c.photo === 'string' ? c.photo : null,
    sample: !!c.sample,
    art: Number.isFinite(Number(c.art)) ? Number(c.art) : 0,
    createdAt: c.createdAt || new Date().toISOString()
  }));
  return out;
}

const DB_NAME = 'pocanote', DB_STORE = 'kv';
let dbPromise = null;
function openDB() {
  if (!('indexedDB' in window)) return Promise.resolve(null);
  if (!dbPromise) {
    dbPromise = new Promise((res) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(DB_STORE)) req.result.createObjectStore(DB_STORE); };
        req.onsuccess = () => res(req.result);
        req.onerror = () => res(null);
        req.onblocked = () => res(null);
      } catch (e) { res(null); }
    });
  }
  return dbPromise;
}
async function idbGet(key) {
  const db = await openDB();
  if (!db) return null;
  return new Promise((res) => {
    try {
      const r = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(key);
      r.onsuccess = () => res(r.result ?? null);
      r.onerror = () => res(null);
    } catch (e) { res(null); }
  });
}
async function idbSet(key, val) {
  const db = await openDB();
  if (!db) return false;
  return new Promise((res) => {
    try {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).put(val, key);
      tx.oncomplete = () => res(true);
      tx.onerror = () => res(false);
      tx.onabort = () => res(false);
    } catch (e) { res(false); }
  });
}

async function loadState() {
  let saved = null;
  try { saved = await idbGet('state'); } catch (e) { saved = null; }
  if (!saved) {
    try { const raw = localStorage.getItem('pocanote-state'); if (raw) saved = JSON.parse(raw); } catch (e) { /* ignore */ }
  }
  return normalizeState(saved);
}

let saveTimer = null;
async function persistNow() {
  clearTimeout(saveTimer); saveTimer = null;
  try {
    const ok = await idbSet('state', JSON.parse(JSON.stringify(state)));
    if (!ok) {
      try { localStorage.setItem('pocanote-state', JSON.stringify(state)); } catch (e) { /* ignore */ }
    }
  } catch (e) { /* ignore */ }
}
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { saveTimer = null; persistNow(); }, 180);
}

/* ------------------------------------------------------------
   i18n application
   ------------------------------------------------------------ */
function applyI18nStatic() {
  document.documentElement.lang = lang;
  document.title = t('docTitle');
  $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  $$('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  $$('.lang-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.lang === lang));
}

function setLang(l) {
  if (!I18N[l]) return;
  lang = l;
  state.lang = l;
  persist();
  applyI18nStatic();
  renderAll();
}

/* ------------------------------------------------------------
   Sample card art (pure SVG)
   ------------------------------------------------------------ */
let artSeq = 0;
function artSVG(card) {
  const p = ART_PALETTES[Math.abs(card.art || 0) % ART_PALETTES.length];
  const u = 'g' + (++artSeq);
  const initial = (card.group || 'P').trim().slice(0, 1).toUpperCase() || 'P';
  const groupTxt = (card.group || 'POCA').trim().toUpperCase().slice(0, 10);
  const memberTxt = (card.member || '★').trim().slice(0, 8);
  return `<svg class="card-art" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(card.group || 'card')}">
    <defs>
      <linearGradient id="bg-${u}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${p.a}"/><stop offset="1" stop-color="${p.b}"/>
      </linearGradient>
      <radialGradient id="orb-${u}" cx=".5" cy=".5" r=".5">
        <stop offset="0" stop-color="${p.c}" stop-opacity=".85"/><stop offset="1" stop-color="${p.c}" stop-opacity="0"/>
      </radialGradient>
      <linearGradient id="holo-${u}" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#BFE9FF"/><stop offset=".5" stop-color="#FFD1F0"/><stop offset="1" stop-color="#FFE9A8"/>
      </linearGradient>
    </defs>
    <rect width="300" height="400" fill="url(#bg-${u})"/>
    <circle cx="238" cy="70" r="130" fill="url(#orb-${u})"/>
    <circle cx="60" cy="340" r="140" fill="url(#orb-${u})" opacity=".7"/>
    <polygon points="0,290 300,150 300,250 0,390" fill="url(#holo-${u})" opacity=".28"/>
    <rect x="14" y="14" width="272" height="372" rx="18" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="1.5" stroke-dasharray="2 7"/>
    <text x="150" y="218" text-anchor="middle" font-size="92" font-weight="800" fill="${p.ink}" letter-spacing="1">${esc(initial)}</text>
    <text x="150" y="256" text-anchor="middle" font-size="16" font-weight="700" fill="${p.ink}" opacity=".82" letter-spacing="5">${esc(groupTxt)}</text>
    <path d="M248 44l3.2 8.6 8.6 3.2-8.6 3.2-3.2 8.6-3.2-8.6-8.6-3.2 8.6-3.2z" fill="#fff" opacity=".9"/>
    <path d="M52 60l2.2 6 6 2.2-6 2.2-2.2 6-2.2-6-6-2.2 6-2.2z" fill="#fff" opacity=".75"/>
    <text x="150" y="356" text-anchor="middle" font-size="13" font-weight="700" fill="${p.ink}" opacity=".78" letter-spacing="2">${esc(memberTxt)}</text>
  </svg>`;
}

/* ------------------------------------------------------------
   Binder
   ------------------------------------------------------------ */
const cardTitle = (c) => `${c.group}${c.member ? ' · ' + c.member : ''}`;
const getCard = (id) => state.cards.find((c) => c.id === id) || null;

function computeStats() {
  let owned = 0, wish = 0, dup = 0, valueKRW = 0;
  state.cards.forEach((c) => {
    if (c.status === 'owned') { owned++; valueKRW += toKRW(c.market || 0, c.marketCur); }
    else if (c.status === 'wish') wish++;
    else { dup++; valueKRW += toKRW(c.market || 0, c.marketCur); }
  });
  return { owned, wish, dup, valueKRW, total: state.cards.length };
}

function filteredCards() {
  const f = state.ui.filter;
  const q = String(state.ui.search || '').trim().toLowerCase();
  return state.cards
    .filter((c) => {
      if (f !== 'all' && c.status !== f) return false;
      if (q && !`${c.group} ${c.member}`.toLowerCase().includes(q)) return false;
      return true;
    })
    .sort((a, b) => {
      if (!!a.sample !== !!b.sample) return a.sample ? 1 : -1;
      return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
    });
}

function cardTileHTML(c) {
  const media = c.photo
    ? `<img class="tile-img" src="${c.photo}" alt="${esc(cardTitle(c))}" loading="lazy">`
    : artSVG(c);
  return `<button type="button" class="pcard" data-id="${esc(c.id)}" aria-label="${esc(cardTitle(c))}">
    <div class="pcard-media">
      ${media}
      <span class="badge badge-${c.status}">${esc(t('st_' + c.status))}</span>
      ${c.sample ? `<span class="badge badge-sample">${esc(t('sampleTag'))}</span>` : ''}
    </div>
    <div class="pcard-body">
      <strong class="pcard-group">${esc(c.group)}</strong>
      <span class="pcard-meta">${esc([c.member, t('ty_' + c.type)].filter(Boolean).join(' · '))}</span>
      <span class="pcard-price">${c.market > 0 ? fmtMoney(c.market, c.marketCur) : esc(t('noPrice'))}</span>
    </div>
  </button>`;
}

function renderBinder() {
  const s = computeStats();
  $('#statOwned').textContent = s.owned;
  $('#statWish').textContent = s.wish;
  $('#statDup').textContent = s.dup;
  $('#statValue').textContent = fmtMoney(s.valueKRW, 'KRW');

  const counts = { all: s.total, owned: s.owned, wish: s.wish, dup: s.dup };
  $$('#filterChips .chip').forEach((ch) => {
    const on = ch.dataset.filter === state.ui.filter;
    ch.classList.toggle('is-active', on);
    ch.setAttribute('aria-selected', on ? 'true' : 'false');
    const cc = $('.chip-count', ch);
    if (cc) cc.textContent = counts[ch.dataset.filter] ?? 0;
  });

  const si = $('#searchInput');
  if (si.value !== (state.ui.search || '')) si.value = state.ui.search || '';

  $('#sampleBanner').hidden = !state.cards.some((c) => c.sample);

  const list = filteredCards();
  $('#cardGrid').innerHTML = list.map(cardTileHTML).join('');

  const empty = $('#binderEmpty');
  empty.hidden = list.length > 0;
  if (!list.length) {
    const none = state.cards.length === 0;
    $('#emptyTitle').textContent = t(none ? 'emptyTitle' : 'emptyFilteredTitle');
    $('#emptyBody').textContent = t(none ? 'emptyBody' : 'emptyFilteredBody');
    $('#emptyAddBtn').hidden = !none;
  }
}

/* ---------- Card form ---------- */
function fillSelectOptions(sel, pairs, value) {
  sel.innerHTML = pairs.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('');
  if (value && pairs.some(([v]) => v === value)) sel.value = value;
}

function setFormPhoto(dataUrl) {
  formPhoto = dataUrl || null;
  const prev = $('#formPhotoPreview');
  if (formPhoto) {
    prev.innerHTML = `<img src="${formPhoto}" alt="">`;
    prev.classList.add('has-photo');
  } else {
    prev.innerHTML = `<span>${esc(t('photoNone'))}</span>`;
    prev.classList.remove('has-photo');
  }
  $('#formPhotoRemove').hidden = !formPhoto;
}

function openCardForm(card = null) {
  editingId = card ? card.id : null;
  $('#cardModalTitle').textContent = card ? t('formEditTitle') : t('formAddTitle');
  $('#fGroup').value = card ? card.group : '';
  $('#fMember').value = card ? card.member : '';
  fillSelectOptions($('#fType'), TYPES.map((v) => [v, t('ty_' + v)]), card ? card.type : 'album');
  fillSelectOptions($('#fStatus'), STATUSES.map((v) => [v, t('st_' + v)]), card ? card.status : 'owned');
  $('#fBuy').value = card && card.buy > 0 ? card.buy : '';
  $('#fBuyCur').value = card ? card.buyCur : 'KRW';
  $('#fMarket').value = card && card.market > 0 ? card.market : '';
  $('#fMarketCur').value = card ? card.marketCur : 'KRW';
  $('#fMemo').value = card ? card.memo : '';
  $('#formError').hidden = true;
  $('#formDeleteBtn').hidden = !card;
  setFormPhoto(card ? card.photo : null);
  showModal($('#cardModal'));
  setTimeout(() => { try { $('#fGroup').focus({ preventScroll: true }); } catch (e) {} }, 60);
}

function saveCardForm() {
  const group = $('#fGroup').value.trim();
  if (!group) {
    const er = $('#formError');
    er.textContent = t('errGroup');
    er.hidden = false;
    $('#fGroup').focus();
    return;
  }
  const data = {
    group,
    member: $('#fMember').value.trim(),
    type: $('#fType').value,
    status: $('#fStatus').value,
    buy: numOr0($('#fBuy').value),
    buyCur: $('#fBuyCur').value,
    market: numOr0($('#fMarket').value),
    marketCur: $('#fMarketCur').value,
    memo: $('#fMemo').value.trim(),
    photo: formPhoto
  };
  if (editingId) {
    const c = getCard(editingId);
    if (c) Object.assign(c, data, { sample: false });
  } else {
    state.cards.unshift({
      id: uid(), sample: false, art: Math.floor(Math.random() * ART_PALETTES.length),
      createdAt: new Date().toISOString(), ...data
    });
  }
  persistNow();
  hideModal($('#cardModal'));
  renderAll();
  toast(t('saveOk'));
}

function deleteCardById(id) {
  state.cards = state.cards.filter((c) => c.id !== id);
  if (state.check.targetId === id) state.check.targetId = null;
  if (state.deal.cardId === id) state.deal.cardId = '';
  persistNow();
  renderAll();
  toast(t('deleteOk'));
}

/* ---------- Card detail ---------- */
function openDetail(id) {
  const c = getCard(id);
  if (!c) return;
  detailId = id;
  const info = [
    [t('fieldGroup'), c.group],
    [t('fieldMember'), c.member || '—'],
    [t('fieldType'), t('ty_' + c.type)],
    [t('fieldStatus'), t('st_' + c.status)],
    [t('fieldBuy'), c.buy > 0 ? fmtMoney(c.buy, c.buyCur) : '—'],
    [t('fieldMarket'), c.market > 0 ? fmtMoney(c.market, c.marketCur) : '—'],
    [t('detailAdded'), (c.createdAt || '').slice(0, 10) || '—']
  ];
  $('#detailTitle').textContent = cardTitle(c);
  $('#detailBody').innerHTML = `
    <div class="detail-media">${c.photo ? `<img src="${c.photo}" alt="${esc(cardTitle(c))}">` : artSVG(c)}</div>
    ${c.sample ? `<p class="micro sample-note">${esc(t('sampleCardNote'))}</p>` : ''}
    <dl class="detail-list">${info.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    ${c.memo ? `<div class="detail-memo"><span>${esc(t('fieldMemo'))}</span><p>${esc(c.memo)}</p></div>` : ''}
  `;
  showModal($('#detailModal'));
}

/* ------------------------------------------------------------
   Check: photo compare + analysis + checklist + shots + safety
   ------------------------------------------------------------ */
function renderCompare() {
  const cmp = state.compare;
  // Slots
  const setSlot = (imgSel, boxSel, removeSel, data) => {
    const img = $(imgSel), box = $(boxSel);
    if (data) {
      img.src = data; img.hidden = false;
      box.classList.add('has-photo');
    } else {
      img.hidden = true; img.removeAttribute('src');
      box.classList.remove('has-photo');
    }
    $(removeSel).hidden = !data;
  };
  setSlot('#minePreview', '#mineSlotBox', '#mineRemoveBtn', cmp.mine);
  setSlot('#refPreview', '#refSlotBox', '#refRemoveBtn', cmp.ref);

  $$('[data-cmpmode]').forEach((b) => b.classList.toggle('is-active', b.dataset.cmpmode === cmp.mode));
  const vp = $('#cmpViewport');
  vp.dataset.mode = cmp.mode;

  const setPane = (imgSel, phSel, data) => {
    const img = $(imgSel), ph = $(phSel);
    if (data) { img.src = data; img.hidden = false; ph.hidden = true; }
    else { img.hidden = true; img.removeAttribute('src'); ph.hidden = false; }
  };
  setPane('#cmpImgMine', '#cmpPhMine', cmp.mine);
  setPane('#cmpImgRef', '#cmpPhRef', cmp.ref);

  const op = clamp(Number(cmp.opacity ?? 0.5), 0, 1);
  $('#opacityRow').hidden = cmp.mode !== 'overlay';
  $('#opacityRange').value = Math.round(op * 100);
  $('#opacityOut').textContent = Math.round(op * 100) + '%';
  $('#cmpPaneMine').style.opacity = cmp.mode === 'overlay' ? String(op) : '1';

  const z = clamp(Number(cmp.zoom) || 1, 1, 3);
  $('#zoomRange').value = z;
  $('#zoomOut').textContent = z.toFixed(1) + '×';
  applyPanZoom();

  scheduleAnalysis();
}

function applyPanZoom() {
  const cmp = state.compare;
  const z = Number(cmp.zoom) || 1;
  const tr = `translate(${Number(cmp.panX) || 0}px, ${Number(cmp.panY) || 0}px) scale(${z})`;
  ['#cmpImgMine', '#cmpImgRef'].forEach((sel) => { const el = $(sel); if (el) el.style.transform = tr; });
  const vp = $('#cmpViewport');
  if (vp) vp.classList.toggle('is-zoomed', z > 1);
}

/* ---------- Analysis math ---------- */
function normPixels(img, W, H) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, W, H);
  cx.drawImage(img, 0, 0, W, H);
  return cx.getImageData(0, 0, W, H).data;
}
function lumaOf(data, n) {
  const out = new Float32Array(n);
  for (let p = 0, i = 0; p < n; p++, i += 4) out[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  return out;
}
function meanRGB(data, n) {
  let r = 0, g = 0, b = 0;
  for (let p = 0, i = 0; p < n; p++, i += 4) { r += data[i]; g += data[i + 1]; b += data[i + 2]; }
  return [r / n, g / n, b / n];
}
function histSim(a, b, n) {
  const BINS = 16;
  let total = 0;
  for (let ch = 0; ch < 3; ch++) {
    const ha = new Float64Array(BINS), hb = new Float64Array(BINS);
    for (let p = 0, i = ch; p < n; p++, i += 4) {
      ha[Math.min(BINS - 1, a[i] >> 4)]++;
      hb[Math.min(BINS - 1, b[i] >> 4)]++;
    }
    let inter = 0;
    for (let k = 0; k < BINS; k++) inter += Math.min(ha[k], hb[k]) / n;
    total += inter;
  }
  return total / 3;
}
function edgeMap(lum, W, H) {
  const out = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const gx = -lum[i - W - 1] - 2 * lum[i - 1] - lum[i + W - 1] + lum[i - W + 1] + 2 * lum[i + 1] + lum[i + W + 1];
      const gy = -lum[i - W - 1] - 2 * lum[i - W] - lum[i - W + 1] + lum[i + W - 1] + 2 * lum[i + W] + lum[i + W + 1];
      out[i] = Math.sqrt(gx * gx + gy * gy) / 4;
    }
  }
  return out;
}
function edgeMean(em, W, H) {
  let s = 0, c = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { s += em[y * W + x]; c++; }
  return c ? s / c : 0;
}
function ssimMap(a, b, W, H, win) {
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2;
  const map = new Float32Array(W * H).fill(1);
  const gw = Math.floor(W / win), gh = Math.floor(H / win);
  const n = win * win;
  let sum = 0, count = 0;
  for (let by = 0; by < gh; by++) {
    for (let bx = 0; bx < gw; bx++) {
      let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
      for (let y = 0; y < win; y++) {
        const row = (by * win + y) * W + bx * win;
        for (let x = 0; x < win; x++) {
          const va = a[row + x], vb = b[row + x];
          sa += va; sb += vb; saa += va * va; sbb += vb * vb; sab += va * vb;
        }
      }
      const ma = sa / n, mb = sb / n;
      const va = saa / n - ma * ma, vb = sbb / n - mb * mb, cov = sab / n - ma * mb;
      const s = ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
      sum += s; count++;
      for (let y = 0; y < win; y++) {
        const row = (by * win + y) * W + bx * win;
        for (let x = 0; x < win; x++) map[row + x] = s;
      }
    }
  }
  return { ssim: count ? sum / count : 1, map };
}

async function scheduleAnalysis() {
  const mine = state.compare.mine, ref = state.compare.ref;
  if (!mine || !ref) {
    analysis = null; analysisKey = ''; analysisSeq++;
    renderAnalysis();
    return;
  }
  const key = mine.length + '|' + mine.slice(-48) + '|' + ref.length + '|' + ref.slice(-48);
  if (key === analysisKey && analysis) { renderAnalysis(); return; }
  analysisKey = key;
  const seq = ++analysisSeq;
  analysis = null;
  renderAnalysis();
  await runAnalysis(seq);
}

async function runAnalysis(seq) {
  const mine = state.compare.mine, ref = state.compare.ref;
  if (!mine || !ref) return;
  let mImg, rImg;
  try {
    [mImg, rImg] = await Promise.all([loadImage(mine), loadImage(ref)]);
  } catch (e) {
    if (seq === analysisSeq) { analysis = null; renderAnalysis(); }
    return;
  }
  if (seq !== analysisSeq) return;
  try {
    const W = AN_W, H = AN_H, n = W * H;
    const ar1 = (mImg.naturalWidth || mImg.width) / (mImg.naturalHeight || mImg.height);
    const ar2 = (rImg.naturalWidth || rImg.width) / (rImg.naturalHeight || rImg.height);
    const aspect = 1 - Math.min(1, Math.abs(ar1 - ar2) / Math.max(ar1, ar2));

    const md = normPixels(mImg, W, H), rd = normPixels(rImg, W, H);
    const mm = meanRGB(md, n), rm = meanRGB(rd, n);
    const cd = Math.sqrt(((mm[0] - rm[0]) ** 2 + (mm[1] - rm[1]) ** 2 + (mm[2] - rm[2]) ** 2) / 3);
    const color = clamp(1 - cd / 64, 0, 1);

    const hist = clamp(histSim(md, rd, n), 0, 1);

    const lm = lumaOf(md, n), lr = lumaOf(rd, n);
    const em = edgeMean(edgeMap(lm, W, H), W, H), er = edgeMean(edgeMap(lr, W, H), W, H);
    const edge = clamp(1 - Math.abs(em - er) / Math.max(em, er, 1e-6), 0, 1);

    const sm = ssimMap(lm, lr, W, H, 8);
    const ssim = clamp(sm.ssim, 0, 1);

    if (seq !== analysisSeq) return;
    const overall = Math.round(((aspect + color + hist + edge + ssim) / 5) * 100);
    let verdict = 'diff';
    if (overall >= 82 && aspect >= 0.8 && ssim >= 0.82) verdict = 'high';
    else if (overall >= 55) verdict = 'mid';

    analysis = {
      metrics: { aspect, color, hist, edge, ssim },
      overall, verdict, ar1, ar2, colorDelta: cd, edgeMeans: [em, er],
      ssimMap: sm.map, mine: md, ref: rd
    };
    renderAnalysis();
  } catch (e) {
    if (seq === analysisSeq) { analysis = null; renderAnalysis(); }
  }
}

function drawAnalysisCanvas() {
  const cv = $('#ssimCanvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  if (!cv.width || cv.width !== AN_W) { cv.width = AN_W; cv.height = AN_H; }
  if (!analysis) { ctx.clearRect(0, 0, AN_W, AN_H); return; }
  const img = ctx.createImageData(AN_W, AN_H);
  const out = img.data;
  const md = analysis.mine, rd = analysis.ref;
  if (state.anMode === 'blend') {
    for (let i = 0; i < out.length; i += 4) {
      out[i] = (md[i] + rd[i]) / 2;
      out[i + 1] = (md[i + 1] + rd[i + 1]) / 2;
      out[i + 2] = (md[i + 2] + rd[i + 2]) / 2;
      out[i + 3] = 255;
    }
  } else {
    const map = analysis.ssimMap;
    for (let i = 0; i < out.length; i += 4) {
      const p = i / 4;
      const lm = 0.299 * md[i] + 0.587 * md[i + 1] + 0.114 * md[i + 2];
      const lr = 0.299 * rd[i] + 0.587 * rd[i + 1] + 0.114 * rd[i + 2];
      const ld = Math.abs(lm - lr) / 255;
      const sd = Math.max(0, 1 - map[p]);
      const heat = clamp(ld * 2.4 + sd * 0.9, 0, 1);
      const base = 28 + lm * 0.30;
      const hr = 255;
      const hg = 214 - heat * 168;
      const hb = 64 - heat * 40;
      const alpha = Math.min(0.94, heat * 1.3);
      out[i] = base * (1 - alpha) + hr * alpha;
      out[i + 1] = base * (1 - alpha) + hg * alpha;
      out[i + 2] = base * (1 - alpha) + hb * alpha;
      out[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function renderAnalysis() {
  const hasBoth = !!(state.compare.mine && state.compare.ref);
  const emptyEl = $('#anEmpty'), bodyEl = $('#anBody');
  if (!emptyEl || !bodyEl) return;
  if (!hasBoth || !analysis) {
    emptyEl.hidden = hasBoth;
    bodyEl.hidden = true;
    if (hasBoth) { emptyEl.hidden = false; emptyEl.firstElementChild.textContent = t('anIntro'); }
    else { emptyEl.firstElementChild.textContent = t('anEmpty'); }
    return;
  }
  emptyEl.hidden = true;
  bodyEl.hidden = false;

  const a = analysis;
  const v = a.verdict;
  const vb = $('#anVerdict');
  vb.dataset.verdict = v;
  vb.textContent = t(v === 'high' ? 'anVerdictHigh' : v === 'mid' ? 'anVerdictMid' : 'anVerdictDiff');
  $('#anOverall').textContent = a.overall;
  $('#anVerdictText').textContent = t(v === 'high' ? 'anTextHigh' : v === 'mid' ? 'anTextMid' : 'anTextDiff');

  $$('[data-anmode]').forEach((b) => b.classList.toggle('is-active', b.dataset.anmode === state.anMode));
  drawAnalysisCanvas();

  const scoreOf = (k) => Math.round(a.metrics[k] * 100);
  const cls = (s) => (s >= 80 ? 'good' : s >= 60 ? 'mid' : 'bad');
  const items = [
    ['aspect', t('anMAspect'), `${a.ar1.toFixed(2)} ↔ ${a.ar2.toFixed(2)}`],
    ['color', t('anMColor'), `ΔRGB ${Math.round(a.colorDelta)}`],
    ['hist', t('anMHist'), t('anMHistSub')],
    ['edge', t('anMEdge'), `${a.edgeMeans[0].toFixed(1)} ↔ ${a.edgeMeans[1].toFixed(1)}`],
    ['ssim', t('anMSSIM'), `SSIM ${a.metrics.ssim.toFixed(3)}`]
  ];
  $('#metricGrid').innerHTML = items.map(([k, name, sub]) => {
    const s = scoreOf(k), c = cls(s);
    return `<div class="metric" data-k="${k}">
      <div class="metric-top"><span class="metric-name">${esc(name)}</span><strong class="metric-score" data-cls="${c}">${s}</strong></div>
      <div class="metric-bar"><div data-cls="${c}" style="width:${s}%"></div></div>
      <span class="metric-sub">${esc(sub)}</span>
    </div>`;
  }).join('');
}

/* ---------- Checklist ---------- */
function calcCheck() {
  const items = state.check.items || {};
  let score = 0, answered = 0;
  CHECK_ITEMS.forEach((it) => {
    const v = items[it.key];
    let p = 1;
    if (v === 'good') p = 2; else if (v === 'issue') p = 0;
    if (v) answered++;
    score += p;
  });
  const max = CHECK_ITEMS.length * 2;
  let verdict = 'pending';
  if (answered > 0) {
    const r = score / max;
    verdict = r >= 0.83 ? 'safe' : r >= 0.5 ? 'warn' : 'risk';
  }
  return { score, max, answered, total: CHECK_ITEMS.length, verdict };
}

function renderCheck() {
  // Target select
  const sel = $('#checkTarget');
  sel.innerHTML = `<option value="">${esc(t('targetNone'))}</option>` +
    state.cards.map((c) => `<option value="${esc(c.id)}">${esc(cardTitle(c))} · ${esc(t('ty_' + c.type))}</option>`).join('');
  if (state.check.targetId && state.cards.some((c) => c.id === state.check.targetId)) sel.value = state.check.targetId;
  else { sel.value = ''; state.check.targetId = null; }

  // Checklist
  $('#checklist').innerHTML = CHECK_ITEMS.map((it, i) => {
    const cur = state.check.items[it.key] || '';
    const btn = (val, key) => `<button type="button" class="chk-opt" data-val="${val}" data-on="${cur === val}" aria-pressed="${cur === val}">${esc(t(key))}</button>`;
    return `<div class="chk-item" data-key="${it.key}">
      <div class="chk-text"><strong>${i + 1}. ${esc(t(it.title))}</strong><span>${esc(t(it.desc))}</span></div>
      <div class="chk-opts" role="group" aria-label="${esc(t(it.title))}">
        ${btn('good', 'optGood')}${btn('unsure', 'optUnsure')}${btn('issue', 'optIssue')}
      </div>
    </div>`;
  }).join('');
  renderCheckResult();
  renderShots();
  renderSafety();
}

function renderCheckResult() {
  const r = calcCheck();
  const keyMap = { pending: 'resultPending', safe: 'resultSafe', warn: 'resultWarn', risk: 'resultRisk' };
  const badge = $('#resultBadge');
  badge.textContent = t(keyMap[r.verdict]);
  badge.dataset.verdict = r.verdict;
  $('#resultScore').textContent = r.verdict === 'pending' ? `– / ${r.max}` : `${r.score} / ${r.max}`;
  $('#resultAnswered').textContent = t('resultAnsweredFmt', { a: r.answered, n: r.total });
  const fill = $('#resultFill');
  fill.style.width = (r.verdict === 'pending' ? 0 : (r.score / r.max * 100)) + '%';
  fill.dataset.verdict = r.verdict;
  $('#checkResult').dataset.verdict = r.verdict;
  const txtKey = 'resultText' + r.verdict.charAt(0).toUpperCase() + r.verdict.slice(1);
  $('#resultText').textContent = t(txtKey);
}

function buildCheckSummary() {
  const target = state.check.targetId ? getCard(state.check.targetId) : null;
  const r = calcCheck();
  const keyMap = { pending: 'resultPending', safe: 'resultSafe', warn: 'resultWarn', risk: 'resultRisk' };
  const lines = [];
  lines.push(lang === 'ko' ? `[포카노트 육안 점검 요약 · ${todayStr()}]` : `[PocaNote visual check summary · ${todayStr()}]`);
  if (target) lines.push(`${lang === 'ko' ? '카드' : 'Card'}: ${cardTitle(target)} (${t('ty_' + target.type)})`);
  lines.push(`${lang === 'ko' ? '결과' : 'Result'}: ${t(keyMap[r.verdict])} (${r.score}/${r.max})`);
  CHECK_ITEMS.forEach((it, i) => {
    const v = state.check.items[it.key];
    const vtxt = v ? t('opt' + v.charAt(0).toUpperCase() + v.slice(1)) : t('optNone');
    lines.push(`· ${i + 1}. ${t(it.title)}: ${vtxt}`);
  });
  lines.push(t('checkDisclaimerShort'));
  return lines.join('\n');
}

/* ---------- 3-shot guide ---------- */
function renderShots() {
  ['front', 'tilt', 'back'].forEach((k) => {
    const img = $(`[data-shot-img="${k}"]`);
    const plus = $(`[data-shot-plus="${k}"]`);
    const box = $(`[data-shot-box="${k}"]`);
    const rm = $(`[data-shot-remove="${k}"]`);
    if (!img) return;
    const data = state.shots[k];
    if (data) {
      img.src = data; img.hidden = false; plus.hidden = true;
      box.classList.add('has-photo'); rm.hidden = false;
    } else {
      img.hidden = true; img.removeAttribute('src'); plus.hidden = false;
      box.classList.remove('has-photo'); rm.hidden = true;
    }
  });
}

/* ---------- Safety ---------- */
function renderSafety() {
  const pack = SAFETY[lang] || SAFETY.ko;
  $('#safetyList').innerHTML = pack.items.map(([k, text]) => {
    const on = !!state.safety[k];
    return `<button type="button" class="safe-item${on ? ' is-on' : ''}" data-safe="${k}" aria-pressed="${on}">
      <span class="safe-check" aria-hidden="true">${on ? '✓' : ''}</span><span class="safe-text">${esc(text)}</span>
    </button>`;
  }).join('');
  $('#safetyLinks').innerHTML = pack.links.map(([label, url]) =>
    `<a class="safe-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><span>${esc(label)}</span><span class="safe-link-url">${esc(url.replace(/^https?:\/\//, ''))} ↗</span></a>`
  ).join('');
}

/* ------------------------------------------------------------
   Price: deal fairness, converter, fees
   ------------------------------------------------------------ */
function syncPriceInputs() {
  const ds = $('#dealCard');
  ds.innerHTML = `<option value="">${esc(t('dealManual'))}</option>` +
    state.cards.map((c) => `<option value="${esc(c.id)}">${esc(cardTitle(c))}</option>`).join('');
  if (!state.cards.some((c) => c.id === state.deal.cardId)) state.deal.cardId = '';
  ds.value = state.deal.cardId || '';
  $('#dealOffer').value = state.deal.offer ?? '';
  $('#dealOfferCur').value = state.deal.offerCur || 'KRW';
  $('#dealRef').value = state.deal.ref ?? '';
  $('#dealRefCur').value = state.deal.refCur || 'KRW';

  $('#convAmount').value = state.conv.amount ?? '';
  $('#convCur').value = state.conv.cur || 'KRW';

  $('#rateUsd').value = state.settings.rates.usd;
  $('#rateJpy').value = state.settings.rates.jpy100;
  $('#rateEur').value = state.settings.rates.eur;
  $('#rateDate').value = state.settings.rates.date || '';

  $('#feeGoods').value = state.fee.goods ?? '';
  $('#feeCur').value = state.fee.cur || 'KRW';
  $('#feeRate').value = state.fee.rate ?? 0;
  $('#feeShip').value = state.fee.ship ?? 0;
  $('#feeOther').value = state.fee.other ?? 0;
  highlightFeePreset();
}

function highlightFeePreset() {
  const cur = Number(state.fee.rate);
  $$('[data-fee-preset]').forEach((ch) => ch.classList.toggle('is-active', Number(ch.dataset.feePreset) === cur));
}

function renderDeal() {
  const d = state.deal;
  const card = d.cardId ? getCard(d.cardId) : null;
  const infoEl = $('#dealCardInfo');
  if (card && card.buy > 0) {
    infoEl.hidden = false;
    infoEl.textContent = t('dealCardBuyInfo', { amount: fmtMoney(card.buy, card.buyCur) });
  } else infoEl.hidden = true;

  const marker = $('#gaugeMarker');
  const verdictEl = $('#dealVerdict');
  const offer = parseFloat(d.offer);
  const ref = parseFloat(d.ref);
  if (!isFinite(offer) || offer < 0 || !isFinite(ref) || ref <= 0) {
    marker.hidden = true;
    verdictEl.innerHTML = `<p class="deal-empty-text">${esc(t('dealEmpty'))}</p>`;
    return;
  }
  const offerKRW = toKRW(offer, d.offerCur), refKRW = toKRW(ref, d.refCur);
  const ratio = offerKRW / refKRW;
  const verdict = ratio <= 0.85 ? 'deal' : ratio <= 1.12 ? 'fair' : 'high';
  const pct = Math.round(Math.abs(ratio - 1) * 100);
  const diffKRW = Math.abs(offerKRW - refKRW);
  const pos = clamp(((ratio - 0.5) / 1.0) * 100, 0, 100);
  marker.hidden = false;
  marker.style.left = pos + '%';
  const pillKey = { deal: 'verdictDeal', fair: 'verdictFair', high: 'verdictHigh' }[verdict];
  const msgKey = { deal: 'dealDiffDeal', fair: 'dealDiffFair', high: 'dealDiffHigh' }[verdict];
  const msg = t(msgKey, { amount: fmtMoney(diffKRW, 'KRW'), pct });
  verdictEl.innerHTML = `<span class="verdict-pill" data-verdict="${verdict}">${esc(t(pillKey))}</span><p>${esc(msg)}</p>`;
  verdictEl.dataset.verdict = verdict;
}

function renderConv() {
  const amount = parseFloat(state.conv.amount);
  const cur = state.conv.cur || 'KRW';
  const val = isFinite(amount) && amount >= 0 ? amount : 0;
  CURS_ALL.forEach((c) => {
    const out = document.getElementById('conv' + c);
    if (out) out.textContent = fmtMoney(convert(val, cur, c), c);
  });
}

function renderFee() {
  const f = state.fee;
  const goods = parseFloat(f.goods) || 0;
  const goodsKRW = toKRW(goods, f.cur || 'KRW');
  const rate = Math.max(0, parseFloat(f.rate) || 0);
  const feeKRW = goodsKRW * rate / 100;
  const ship = Math.max(0, parseFloat(f.ship) || 0);
  const other = Math.max(0, parseFloat(f.other) || 0);
  const total = goodsKRW + feeKRW + ship + other;
  $('#feeTotal').textContent = fmtMoney(total, 'KRW');
  const lines = [
    [t('feeLineGoods'), fmtMoney(goodsKRW, 'KRW')],
    [t('feeLineFee'), `${fmtMoney(feeKRW, 'KRW')} (${rate}%)`],
    [t('feeLineShip'), fmtMoney(ship, 'KRW')],
    [t('feeLineOther'), fmtMoney(other, 'KRW')]
  ];
  $('#feeLines').innerHTML = lines.map(([k, v]) => `<li><span>${esc(k)}</span><span>${esc(v)}</span></li>`).join('');
  highlightFeePreset();
}

function renderPrice() {
  syncPriceInputs();
  renderDeal();
  renderConv();
  renderFee();
}

/* ------------------------------------------------------------
   More: certificate, backup, PWA
   ------------------------------------------------------------ */
function roundRectPath(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fitFont(ctx, text, maxW, size, weight, family) {
  let s = size;
  ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > maxW && s > 12) {
    s -= 2;
    ctx.font = `${weight} ${s}px ${family}`;
  }
  return s;
}
function drawStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (Math.PI / 4) * i;
    const rad = i % 2 === 0 ? r : r * 0.32;
    const px = cx + Math.cos(ang) * rad, py = cy + Math.sin(ang) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
function drawCover(ctx, img, x, y, w, h) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const r = Math.max(w / iw, h / ih);
  const dw = iw * r, dh = ih * r;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
function drawArtCell(ctx, card, x, y, w, h, FF) {
  const p = ART_PALETTES[Math.abs(card.art || 0) % ART_PALETTES.length];
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, p.a); g.addColorStop(1, p.b);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.globalAlpha = 0.35; ctx.fillStyle = p.c;
  ctx.beginPath(); ctx.arc(x + w * 0.86, y + h * 0.18, w * 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w * 0.12, y + h * 0.9, w * 0.55, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  const init = (card.group || 'P').trim().slice(0, 1).toUpperCase() || 'P';
  ctx.font = `800 ${Math.round(w * 0.5)}px ${FF}`;
  ctx.fillText(init, x + w / 2, y + h * 0.57);
  ctx.font = `700 ${Math.round(w * 0.1)}px ${FF}`;
  ctx.fillText((card.group || '').toUpperCase().slice(0, 8), x + w / 2, y + h * 0.86);
  drawStar(ctx, x + w * 0.82, y + h * 0.13, w * 0.075, p.ink);
}

let certSeq = 0;
async function drawCert() {
  const canvas = $('#certCanvas');
  if (!canvas) return;
  const seq = ++certSeq;
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const FF = `'Noto Sans CJK KR', 'Noto Sans KR', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif`;
  const s = computeStats();

  // background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FBF9F6'); bg.addColorStop(1, '#EFEAFF');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const blob = (x, y, r, color) => {
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  };
  blob(900, 120, 520, 'rgba(167,139,250,.35)');
  blob(120, 1260, 480, 'rgba(255,183,230,.32)');
  blob(980, 900, 400, 'rgba(157,242,225,.28)');

  // holo border
  const holo = ctx.createLinearGradient(40, 40, W - 40, H - 40);
  holo.addColorStop(0, '#8F7FF5'); holo.addColorStop(0.35, '#FF9EDB'); holo.addColorStop(0.65, '#6EE7D8'); holo.addColorStop(1, '#FFD37A');
  roundRectPath(ctx, 44, 44, W - 88, H - 88, 48);
  ctx.lineWidth = 5; ctx.strokeStyle = holo; ctx.stroke();
  roundRectPath(ctx, 62, 62, W - 124, H - 124, 38);
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(108,92,231,.22)'; ctx.stroke();

  // brand pill
  const pg = ctx.createLinearGradient(96, 96, 306, 148);
  pg.addColorStop(0, '#6C5CE7'); pg.addColorStop(1, '#A78BFA');
  roundRectPath(ctx, 96, 96, 210, 52, 26); ctx.fillStyle = pg; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = `800 22px ${FF}`;
  ctx.fillText('POCA NOTE', 96 + 105, 131);

  // date
  ctx.textAlign = 'right'; ctx.font = `600 24px ${FF}`; ctx.fillStyle = '#8E88A3';
  const dateTxt = new Date().toLocaleDateString(lang === 'ko' ? 'ko-KR' : 'en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  ctx.fillText(dateTxt, W - 96, 130);

  // headline
  ctx.textAlign = 'left'; ctx.fillStyle = '#1F1B2E';
  fitFont(ctx, t('certHeadline'), W - 192, 76, 800, FF);
  ctx.fillText(t('certHeadline'), 96, 268);
  ctx.font = `500 28px ${FF}`; ctx.fillStyle = '#6B6585';
  ctx.fillText(t('certSub'), 98, 320);

  // stat tiles
  const stats = [
    [String(s.owned), t('statOwned')],
    [String(s.wish), t('statWish')],
    [String(s.dup), t('statDup')],
    [fmtMoney(s.valueKRW, 'KRW'), t('statValue')]
  ];
  const tileW = (W - 192 - 3 * 24) / 4, tileH = 160, tileY = 368;
  stats.forEach(([val, label], i) => {
    const x = 96 + i * (tileW + 24);
    roundRectPath(ctx, x, tileY, tileW, tileH, 28);
    ctx.fillStyle = i === 3 ? 'rgba(108,92,231,.10)' : 'rgba(255,255,255,.84)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = i === 3 ? 'rgba(108,92,231,.35)' : 'rgba(108,92,231,.12)'; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = i === 3 ? '#4B3BC9' : '#1F1B2E';
    fitFont(ctx, val, tileW - 30, 44, 800, FF);
    ctx.fillText(val, x + tileW / 2, tileY + 84);
    ctx.font = `600 23px ${FF}`; ctx.fillStyle = '#7A7492';
    ctx.fillText(label, x + tileW / 2, tileY + 130);
  });

  // thumbnails: up to 8 (4 × 2)
  const order = { owned: 0, dup: 1, wish: 2 };
  const sorted = [...state.cards].sort((a, b) => (order[a.status] ?? 3) - (order[b.status] ?? 3));
  const show = sorted.slice(0, 8);
  const gridY = 574, cols = 4, rows = 2;
  const gap = 22;
  const cellW = Math.floor((W - 192 - gap * (cols - 1)) / cols);
  const cellH = Math.round(cellW * 4 / 3);
  const rowStep = cellH + gap;
  const gridTotalW = cols * cellW + gap * (cols - 1);
  const x0 = (W - gridTotalW) / 2;

  if (!show.length) {
    roundRectPath(ctx, x0, gridY, gridTotalW, cellH, 28);
    ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill();
    ctx.setLineDash([10, 10]); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(108,92,231,.3)'; ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#8E88A3'; ctx.textAlign = 'center'; ctx.font = `700 32px ${FF}`;
    ctx.fillText(t('certNoCards'), W / 2, gridY + cellH / 2 + 10);
  } else {
    for (let i = 0; i < show.length; i++) {
      const r = Math.floor(i / cols), c = i % cols;
      const inRow = Math.min(cols, show.length - r * cols);
      const rowW = inRow * cellW + (inRow - 1) * gap;
      const rx = (W - rowW) / 2;
      const x = rx + c * (cellW + gap);
      const y = gridY + r * rowStep;
      const card = show[i];
      ctx.save();
      roundRectPath(ctx, x, y, cellW, cellH, 20); ctx.clip();
      let drawn = false;
      if (card.photo) {
        try {
          const img = await loadImage(card.photo);
          if (seq !== certSeq) { ctx.restore(); return; }
          drawCover(ctx, img, x, y, cellW, cellH);
          drawn = true;
        } catch (e) { drawn = false; }
      }
      if (!drawn) drawArtCell(ctx, card, x, y, cellW, cellH, FF);
      const sh = ctx.createLinearGradient(x, y, x + cellW, y + cellH);
      sh.addColorStop(0, 'rgba(255,255,255,0)'); sh.addColorStop(0.45, 'rgba(255,255,255,.32)');
      sh.addColorStop(0.55, 'rgba(255,255,255,.10)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sh; ctx.fillRect(x, y, cellW, cellH);
      ctx.restore();
      roundRectPath(ctx, x + 1.5, y + 1.5, cellW - 3, cellH - 3, 18.5);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.stroke();
      roundRectPath(ctx, x, y, cellW, cellH, 20);
      ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(108,92,231,.16)'; ctx.stroke();
    }
    const rest = state.cards.length - show.length;
    if (rest > 0) {
      ctx.fillStyle = '#7A7492'; ctx.textAlign = 'center'; ctx.font = `700 28px ${FF}`;
      ctx.fillText(t('certMoreFmt', { n: rest }), W / 2, gridY + 2 * rowStep + 6);
    }
  }

  // footer
  ctx.textAlign = 'left'; ctx.fillStyle = '#1F1B2E'; ctx.font = `800 26px ${FF}`;
  ctx.fillText('PocaNote · 포카노트', 96, H - 78);
  ctx.textAlign = 'right'; ctx.fillStyle = '#8E88A3'; ctx.font = `600 22px ${FF}`;
  ctx.fillText('hakmin0509.github.io/pocanote', W - 96, H - 78);
}

function updatePwaStatus() {
  const el = $('#pwaStatus');
  if (!el) return;
  const standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
  if (standalone) el.textContent = t('pwaStatusInstalled');
  else if (!('serviceWorker' in navigator)) el.textContent = t('pwaStatusUnsupported');
  else el.textContent = t('pwaStatusReady');
}

function renderMore() {
  updatePwaStatus();
  drawCert();
}

/* ------------------------------------------------------------
   Certificate download / share
   ------------------------------------------------------------ */
async function certBlob() {
  await drawCert();
  const canvas = $('#certCanvas');
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
}

/* ------------------------------------------------------------
   Import / export
   ------------------------------------------------------------ */
function exportJSON() {
  const payload = { app: 'pocanote', version: 1, exportedAt: new Date().toISOString(), data: state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `pocanote-backup-${todayStr().replace(/-/g, '')}.json`);
  toast(t('exportDone', { n: state.cards.length }));
}

function applyImport(mode) {
  if (!pendingImport) return;
  const prevLang = lang;
  if (mode === 'overwrite') {
    state = pendingImport;
    state.lang = prevLang;
  } else {
    const map = new Map(state.cards.map((c) => [c.id, c]));
    pendingImport.cards.forEach((c) => map.set(c.id, c));
    state.cards = Array.from(map.values());
  }
  pendingImport = null;
  persistNow();
  hideModal($('#importModal'));
  renderAll();
  toast(t(mode === 'overwrite' ? 'importDoneOverwrite' : 'importDoneMerge', { n: state.cards.length }));
}

/* ------------------------------------------------------------
   Watermark
   ------------------------------------------------------------ */
async function getWmImage(src) {
  if (wmImgCache.src === src && wmImgCache.img) return wmImgCache.img;
  const img = await loadImage(src);
  wmImgCache = { src, img };
  return img;
}

async function renderWatermark() {
  const cv = $('#wmCanvas');
  const emptyBtn = $('#wmEmptyBtn');
  if (!cv || !emptyBtn) return;
  if (!wmPhoto) {
    cv.hidden = true; emptyBtn.hidden = false;
    return;
  }
  emptyBtn.hidden = true; cv.hidden = false;
  const seq = ++wmSeq;
  let img;
  try { img = await getWmImage(wmPhoto); } catch (e) { return; }
  if (seq !== wmSeq) return;

  const MAX = 1600;
  const sc = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const W = Math.round(img.naturalWidth * sc), H = Math.round(img.naturalHeight * sc);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const ctx = cv.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(img, 0, 0, W, H);

  const FF = `'Noto Sans CJK KR', 'Noto Sans KR', -apple-system, 'Segoe UI', sans-serif`;
  const rawText = (state.wm.text || '').trim();
  const text = rawText || t('wmTextPh');
  const op = clamp(Number(state.wm.opacity ?? 0.35), 0.05, 1);
  const layout = state.wm.layout === 'bottom' ? 'bottom' : 'diag';

  if (layout === 'bottom') {
    const bandH = Math.max(70, H * 0.15);
    const g = ctx.createLinearGradient(0, H - bandH, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, `rgba(0,0,0,${Math.min(0.65, op * 1.15)})`);
    ctx.fillStyle = g; ctx.fillRect(0, H - bandH, W, bandH);
    let fs = Math.max(16, Math.min(54, Math.round(W * 0.05)));
    ctx.font = `800 ${fs}px ${FF}`;
    while (ctx.measureText(text).width > W * 0.92 && fs > 12) { fs -= 2; ctx.font = `800 ${fs}px ${FF}`; }
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = fs * 0.25; ctx.shadowOffsetY = 2;
    ctx.fillStyle = `rgba(255,255,255,${op})`;
    ctx.fillText(text, W / 2, H - Math.max(22, H * 0.038));
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  } else {
    const fs = Math.max(18, Math.min(64, Math.round(Math.min(W, H) * 0.06)));
    ctx.font = `800 ${fs}px ${FF}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const tw = ctx.measureText(text).width;
    const stepX = tw + fs * 1.8;
    const stepY = fs * 3.6;
    const diag = Math.hypot(W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(-Math.PI / 6);
    ctx.strokeStyle = `rgba(0,0,0,${op * 0.35})`;
    ctx.lineWidth = Math.max(1, fs * 0.07);
    ctx.fillStyle = `rgba(255,255,255,${op})`;
    let row = 0;
    for (let y = -diag / 2; y <= diag / 2; y += stepY, row++) {
      const offset = (row % 2) ? stepX / 2 : 0;
      for (let x = -diag / 2 - stepX; x <= diag / 2 + stepX; x += stepX) {
        ctx.strokeText(text, x + offset, y);
        ctx.fillText(text, x + offset, y);
      }
    }
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
  }
}

function openWmModal(photo) {
  if (photo) wmPhoto = photo;
  if (!state.wm.text) {
    state.wm.text = lang === 'ko' ? `@myhandle · 양도용 · ${todayStr()}` : `@myhandle · for sale · ${todayStr()}`;
    persist();
  }
  $('#wmText').value = state.wm.text;
  const opPct = Math.round(clamp(Number(state.wm.opacity ?? 0.35), 0.05, 1) * 100);
  $('#wmOpacity').value = opPct;
  $('#wmOpacityOut').textContent = opPct + '%';
  $$('[data-wmlayout]').forEach((b) => b.classList.toggle('is-active', b.dataset.wmlayout === (state.wm.layout || 'diag')));
  showModal($('#wmModal'));
  renderWatermark();
}

/* ------------------------------------------------------------
   Modals, confirm, toast
   ------------------------------------------------------------ */
let lastFocus = null;
function showModal(el) {
  if (!el) return;
  lastFocus = document.activeElement;
  el.hidden = false;
  document.body.classList.add('modal-open');
  setTimeout(() => {
    if (el.hidden) return;
    const tgt = el.querySelector('[data-autofocus]') || el.querySelector('input:not([type=hidden]):not([hidden]), select, textarea, button');
    if (tgt) { try { tgt.focus({ preventScroll: true }); } catch (e) {} }
  }, 40);
}
function hideModal(el) {
  if (!el) return;
  el.hidden = true;
  if (!$$('.overlay').some((o) => !o.hidden)) document.body.classList.remove('modal-open');
}

function confirmAction(title, body, okLabel, cb) {
  $('#confirmTitle').textContent = title;
  $('#confirmBody').textContent = body;
  $('#confirmOkBtn').textContent = okLabel;
  confirmCb = cb;
  showModal($('#confirmModal'));
}

/* ------------------------------------------------------------
   Tabs
   ------------------------------------------------------------ */
function switchTab(name) {
  if (!VIEWS.includes(name)) return;
  activeTab = name;
  $$('.view').forEach((v) => { v.hidden = v.dataset.view !== name; });
  $$('.tabbar .tab').forEach((b) => {
    const on = b.dataset.tab === name;
    b.classList.toggle('is-active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  window.scrollTo(0, 0);
  if (name === 'more') drawCert();
  if (name === 'binder') renderBinder();
}

/* ------------------------------------------------------------
   renderAll
   ------------------------------------------------------------ */
function renderAll() {
  renderBinder();
  renderCheck();
  renderCompare();
  renderPrice();
  renderMore();
}

/* ------------------------------------------------------------
   Events
   ------------------------------------------------------------ */
let panDrag = null;

function bindEvents() {
  // Language
  $$('.lang-btn').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

  // Tabs
  $$('.tabbar .tab').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

  // Overlays: backdrop + Esc
  $$('.overlay').forEach((ov) => {
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) hideModal(ov); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const open = $$('.overlay').filter((o) => !o.hidden);
      if (open.length) hideModal(open[open.length - 1]);
    }
  });

  // --- Binder ---
  $('#searchInput').addEventListener('input', (e) => {
    state.ui.search = e.target.value;
    renderBinder();
    persist();
  });
  $('#filterChips').addEventListener('click', (e) => {
    const ch = e.target.closest('.chip');
    if (!ch) return;
    state.ui.filter = ch.dataset.filter;
    renderBinder();
    persist();
  });
  $('#cardGrid').addEventListener('click', (e) => {
    const tile = e.target.closest('.pcard');
    if (tile) openDetail(tile.dataset.id);
  });
  $('#sampleClearBtn').addEventListener('click', () => {
    state.cards = state.cards.filter((c) => !c.sample);
    persistNow();
    renderAll();
    toast(t('samplesCleared'));
  });
  $('#addCardBtn').addEventListener('click', () => openCardForm(null));
  $('#emptyAddBtn').addEventListener('click', () => openCardForm(null));

  // --- Card form ---
  $('#cardModalClose').addEventListener('click', () => hideModal($('#cardModal')));
  $('#formCancelBtn').addEventListener('click', () => hideModal($('#cardModal')));
  $('#formPhotoPick').addEventListener('click', () => $('#formPhotoInput').click());
  $('#formPhotoRemove').addEventListener('click', () => setFormPhoto(null));
  $('#formPhotoInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try { setFormPhoto(await resizeImage(f, 720, 0.78)); }
    catch (err) { toast(t('toastPhotoFail')); }
  });
  $('#cardForm').addEventListener('submit', (e) => { e.preventDefault(); saveCardForm(); });
  $('#formDeleteBtn').addEventListener('click', () => {
    if (!editingId) return;
    const id = editingId;
    confirmAction(t('confirmDeleteTitle'), t('confirmDeleteBody'), t('btnDelete'), () => {
      hideModal($('#cardModal'));
      deleteCardById(id);
    });
  });

  // --- Detail ---
  const closeDetail = () => hideModal($('#detailModal'));
  $('#detailClose').addEventListener('click', closeDetail);
  $('#detailCloseBtn').addEventListener('click', closeDetail);
  $('#detailEditBtn').addEventListener('click', () => {
    const c = getCard(detailId);
    if (!c) return;
    hideModal($('#detailModal'));
    openCardForm(c);
  });
  $('#detailDeleteBtn').addEventListener('click', () => {
    const id = detailId;
    if (!id) return;
    confirmAction(t('confirmDeleteTitle'), t('confirmDeleteBody'), t('btnDelete'), () => {
      hideModal($('#detailModal'));
      deleteCardById(id);
    });
  });
  $('#detailCheckBtn').addEventListener('click', () => {
    const c = getCard(detailId);
    if (!c) return;
    state.check.targetId = c.id;
    if (c.photo) { state.compare.mine = c.photo; state.compare.panX = 0; state.compare.panY = 0; }
    persistNow();
    hideModal($('#detailModal'));
    switchTab('check');
    renderCompare();
    renderCheck();
  });
  $('#detailPriceBtn').addEventListener('click', () => {
    const c = getCard(detailId);
    if (!c) return;
    state.deal.cardId = c.id;
    if (c.market > 0) { state.deal.ref = String(c.market); state.deal.refCur = c.marketCur || 'KRW'; }
    persistNow();
    hideModal($('#detailModal'));
    switchTab('price');
    renderPrice();
  });
  $('#detailWmBtn').addEventListener('click', () => {
    const c = getCard(detailId);
    if (!c) return;
    hideModal($('#detailModal'));
    openWmModal(c.photo || null);
  });

  // --- Compare ---
  $('#minePhotoInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      state.compare.mine = await resizeImage(f, 1200, 0.86);
      state.compare.panX = 0; state.compare.panY = 0;
      persistNow(); renderCompare();
    } catch (err) { toast(t('toastPhotoFail')); }
  });
  $('#refPhotoInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      state.compare.ref = await resizeImage(f, 1200, 0.86);
      state.compare.panX = 0; state.compare.panY = 0;
      persistNow(); renderCompare();
    } catch (err) { toast(t('toastPhotoFail')); }
  });
  $('#mineRemoveBtn').addEventListener('click', () => {
    state.compare.mine = null; persistNow(); renderCompare();
  });
  $('#refRemoveBtn').addEventListener('click', () => {
    state.compare.ref = null; persistNow(); renderCompare();
  });
  $$('[data-cmpmode]').forEach((b) => b.addEventListener('click', () => {
    state.compare.mode = b.dataset.cmpmode;
    persist(); renderCompare();
  }));
  $('#zoomRange').addEventListener('input', (e) => {
    state.compare.zoom = clamp(parseFloat(e.target.value) || 1, 1, 3);
    state.compare.panX = 0; state.compare.panY = 0;
    $('#zoomOut').textContent = state.compare.zoom.toFixed(1) + '×';
    applyPanZoom(); persist();
  });
  $('#opacityRange').addEventListener('input', (e) => {
    const v = clamp(parseInt(e.target.value, 10) || 0, 0, 100) / 100;
    state.compare.opacity = v;
    $('#opacityOut').textContent = Math.round(v * 100) + '%';
    $('#cmpPaneMine').style.opacity = String(v);
    persist();
  });
  $('#cmpResetBtn').addEventListener('click', () => {
    state.compare.zoom = 1; state.compare.panX = 0; state.compare.panY = 0;
    renderCompare(); persist();
  });

  const vp = $('#cmpViewport');
  vp.addEventListener('pointerdown', (e) => {
    const cmp = state.compare;
    if (!(Number(cmp.zoom) > 1)) return;
    panDrag = { x: e.clientX, y: e.clientY, px: Number(cmp.panX) || 0, py: Number(cmp.panY) || 0 };
    try { vp.setPointerCapture(e.pointerId); } catch (err) {}
    vp.classList.add('is-dragging');
  });
  vp.addEventListener('pointermove', (e) => {
    if (!panDrag) return;
    const cmp = state.compare;
    const pane = vp.querySelector('.cmp-pane');
    if (!pane) return;
    const rect = pane.getBoundingClientRect();
    const maxX = Math.max(0, (rect.width * (Number(cmp.zoom) - 1)) / 2);
    const maxY = Math.max(0, (rect.height * (Number(cmp.zoom) - 1)) / 2);
    cmp.panX = clamp(panDrag.px + (e.clientX - panDrag.x), -maxX, maxX);
    cmp.panY = clamp(panDrag.py + (e.clientY - panDrag.y), -maxY, maxY);
    applyPanZoom();
  });
  const endPan = () => {
    if (!panDrag) return;
    panDrag = null;
    vp.classList.remove('is-dragging');
    persist();
  };
  vp.addEventListener('pointerup', endPan);
  vp.addEventListener('pointercancel', endPan);

  // Analysis mode
  $$('[data-anmode]').forEach((b) => b.addEventListener('click', () => {
    state.anMode = b.dataset.anmode;
    persist();
    renderAnalysis();
  }));

  // Check target + checklist
  $('#checkTarget').addEventListener('change', (e) => {
    const id = e.target.value || null;
    state.check.targetId = id;
    const card = id ? getCard(id) : null;
    if (card && card.photo) {
      state.compare.mine = card.photo;
      state.compare.panX = 0; state.compare.panY = 0;
      renderCompare();
    }
    persistNow();
  });
  $('#checklist').addEventListener('click', (e) => {
    const btn = e.target.closest('.chk-opt');
    if (!btn) return;
    const item = btn.closest('.chk-item');
    const key = item.dataset.key, val = btn.dataset.val;
    const cur = state.check.items[key];
    if (cur === val) delete state.check.items[key]; else state.check.items[key] = val;
    $$('.chk-opt', item).forEach((b) => {
      const on = state.check.items[key] === b.dataset.val;
      b.dataset.on = on ? 'true' : 'false';
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    renderCheckResult();
    persistNow();
  });
  $('#copySummaryBtn').addEventListener('click', async () => {
    const ok = await copyText(buildCheckSummary());
    toast(ok ? t('copyDone') : t('copyFail'));
  });

  // 3-shot guide
  $('#shotPanel').addEventListener('click', (e) => {
    const pick = e.target.closest('[data-shot-pick]');
    if (pick) {
      const inp = $(`[data-shot-input="${pick.dataset.shotPick}"]`);
      if (inp) inp.click();
      return;
    }
    const rm = e.target.closest('[data-shot-remove]');
    if (rm) {
      state.shots[rm.dataset.shotRemove] = null;
      persistNow(); renderShots();
    }
  });
  $('#shotPanel').addEventListener('change', async (e) => {
    const inp = e.target.closest('[data-shot-input]');
    if (!inp) return;
    const k = inp.dataset.shotInput;
    const f = inp.files && inp.files[0];
    inp.value = '';
    if (!f) return;
    try {
      state.shots[k] = await resizeImage(f, 900, 0.82);
      persistNow(); renderShots();
    } catch (err) { toast(t('toastPhotoFail')); }
  });
  $('#shotReqBtn').addEventListener('click', async () => {
    const ok = await copyText(t('shotReqMsg'));
    toast(ok ? t('copyDone') : t('copyFail'));
  });

  // Safety list
  $('#safetyList').addEventListener('click', (e) => {
    const item = e.target.closest('.safe-item');
    if (!item) return;
    const k = item.dataset.safe;
    if (state.safety[k]) delete state.safety[k]; else state.safety[k] = true;
    persistNow();
    renderSafety();
  });

  // --- Price ---
  $('#dealCard').addEventListener('change', (e) => {
    const id = e.target.value || '';
    state.deal.cardId = id;
    const card = id ? getCard(id) : null;
    if (card && card.market > 0) {
      state.deal.ref = String(card.market);
      state.deal.refCur = card.marketCur || 'KRW';
      $('#dealRef').value = state.deal.ref;
      $('#dealRefCur').value = state.deal.refCur;
    }
    persistNow();
    renderDeal();
  });
  $('#dealOffer').addEventListener('input', (e) => { state.deal.offer = e.target.value; renderDeal(); persist(); });
  $('#dealOfferCur').addEventListener('change', (e) => { state.deal.offerCur = e.target.value; renderDeal(); persistNow(); });
  $('#dealRef').addEventListener('input', (e) => { state.deal.ref = e.target.value; renderDeal(); persist(); });
  $('#dealRefCur').addEventListener('change', (e) => { state.deal.refCur = e.target.value; renderDeal(); persistNow(); });

  $('#convAmount').addEventListener('input', (e) => { state.conv.amount = e.target.value; renderConv(); persist(); });
  $('#convCur').addEventListener('change', (e) => { state.conv.cur = e.target.value; renderConv(); persistNow(); });

  const bindRate = (sel, key) => {
    $(sel).addEventListener('input', (e) => {
      const v = parseFloat(e.target.value);
      if (isFinite(v) && v > 0) {
        state.settings.rates[key] = v;
        renderDeal(); renderConv(); renderFee(); renderBinder();
        persist();
      }
    });
  };
  bindRate('#rateUsd', 'usd');
  bindRate('#rateJpy', 'jpy100');
  bindRate('#rateEur', 'eur');
  $('#rateDate').addEventListener('change', (e) => { state.settings.rates.date = e.target.value; persistNow(); });
  $('#rateResetBtn').addEventListener('click', () => {
    state.settings.rates = { ...DEFAULT_RATES, date: todayStr() };
    syncPriceInputs(); renderDeal(); renderConv(); renderFee(); renderBinder();
    persistNow();
    toast(t('rateResetDone'));
  });

  $('#feeGoods').addEventListener('input', (e) => { state.fee.goods = e.target.value; renderFee(); persist(); });
  $('#feeCur').addEventListener('change', (e) => { state.fee.cur = e.target.value; renderFee(); persistNow(); });
  $('#feeRate').addEventListener('input', (e) => { state.fee.rate = e.target.value; renderFee(); persist(); });
  $('#feeShip').addEventListener('input', (e) => { state.fee.ship = e.target.value; renderFee(); persist(); });
  $('#feeOther').addEventListener('input', (e) => { state.fee.other = e.target.value; renderFee(); persist(); });
  $$('[data-fee-preset]').forEach((ch) => ch.addEventListener('click', () => {
    state.fee.rate = Number(ch.dataset.feePreset);
    $('#feeRate').value = state.fee.rate;
    renderFee();
    persistNow();
  }));

  // --- More ---
  $('#certDownloadBtn').addEventListener('click', async () => {
    try {
      const blob = await certBlob();
      if (!blob) { toast(t('certFail')); return; }
      downloadBlob(blob, `PocaNote-binder-${todayStr().replace(/-/g, '')}.png`);
      toast(t('certSaved'));
    } catch (err) { toast(t('certFail')); }
  });
  $('#certShareBtn').addEventListener('click', async () => {
    try {
      const blob = await certBlob();
      const file = new File([blob], 'PocaNote-binder.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: 'PocaNote' });
      } else {
        downloadBlob(blob, `PocaNote-binder-${todayStr().replace(/-/g, '')}.png`);
        toast(t('certSaved'));
      }
    } catch (err) { /* user cancelled */ }
  });
  if (navigator.canShare && navigator.share) {
    try {
      const testFile = new File([new Blob(['x'], { type: 'image/png' })], 'x.png', { type: 'image/png' });
      if (navigator.canShare({ files: [testFile] })) $('#certShareBtn').hidden = false;
    } catch (err) { /* ignore */ }
  }

  $('#exportBtn').addEventListener('click', exportJSON);
  $('#importBtn').addEventListener('click', () => $('#importInput').click());
  $('#importInput').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const payload = json && json.app === 'pocanote' && json.data ? json.data : (json && Array.isArray(json.cards) ? json : null);
      const normalized = normalizeState(payload);
      if (!normalized) { toast(t('importInvalid')); return; }
      pendingImport = normalized;
      const date = (json.exportedAt || '').slice(0, 10) || '—';
      $('#importInfo').textContent = t('importInfo', { n: normalized.cards.length, date });
      showModal($('#importModal'));
    } catch (err) { toast(t('importInvalid')); }
  });
  $('#importCloseBtn').addEventListener('click', () => { pendingImport = null; hideModal($('#importModal')); });
  $('#importCancelBtn').addEventListener('click', () => { pendingImport = null; hideModal($('#importModal')); });
  $('#importMergeBtn').addEventListener('click', () => applyImport('merge'));
  $('#importOverwriteBtn').addEventListener('click', () => applyImport('overwrite'));
  $('#clearBtn').addEventListener('click', () => {
    confirmAction(t('clearTitle'), t('clearBody'), t('clearBtn'), () => {
      const keepLang = lang;
      state = defaultState();
      state.lang = keepLang;
      persistNow();
      renderAll();
      toast(t('clearDone'));
    });
  });

  // Confirm modal
  $('#confirmOkBtn').addEventListener('click', () => {
    const cb = confirmCb; confirmCb = null;
    hideModal($('#confirmModal'));
    if (cb) cb();
  });
  $('#confirmCancelBtn').addEventListener('click', () => { confirmCb = null; hideModal($('#confirmModal')); });

  // PWA install
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    $('#installBtn').hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    $('#installBtn').hidden = true;
    updatePwaStatus();
  });
  $('#installBtn').addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    try { await deferredPrompt.userChoice; } catch (err) { /* ignore */ }
    deferredPrompt = null;
    $('#installBtn').hidden = true;
    updatePwaStatus();
  });

  // --- Watermark ---
  $('#openWmBtn').addEventListener('click', () => { wmPhoto = state.compare.mine || null; openWmModal(null); });
  $('#checkWmBtn').addEventListener('click', () => openWmModal(state.compare.mine || null));
  $('#wmCloseBtn').addEventListener('click', () => hideModal($('#wmModal')));
  $('#wmEmptyBtn').addEventListener('click', () => $('#wmPhotoInput').click());
  $('#wmChangeBtn').addEventListener('click', () => $('#wmPhotoInput').click());
  $('#wmPhotoInput').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      wmPhoto = await resizeImage(f, 1600, 0.9);
      renderWatermark();
    } catch (err) { toast(t('toastPhotoFail')); }
  });
  $('#wmText').addEventListener('input', (e) => {
    state.wm.text = e.target.value;
    persist();
    renderWatermark();
  });
  $$('[data-wmlayout]').forEach((b) => b.addEventListener('click', () => {
    state.wm.layout = b.dataset.wmlayout;
    $$('[data-wmlayout]').forEach((x) => x.classList.toggle('is-active', x.dataset.wmlayout === state.wm.layout));
    persistNow();
    renderWatermark();
  }));
  $('#wmOpacity').addEventListener('input', (e) => {
    const v = clamp(parseInt(e.target.value, 10) || 35, 5, 100);
    state.wm.opacity = v / 100;
    $('#wmOpacityOut').textContent = v + '%';
    persist();
    renderWatermark();
  });
  $('#wmDownloadBtn').addEventListener('click', async () => {
    if (!wmPhoto) { toast(t('wmNeedPhoto')); return; }
    try {
      await renderWatermark();
      const cv = $('#wmCanvas');
      const blob = await new Promise((res) => cv.toBlob((b) => res(b), 'image/png'));
      if (!blob) { toast(t('certFail')); return; }
      downloadBlob(blob, `PocaNote-watermark-${todayStr().replace(/-/g, '')}.png`);
      toast(t('wmSaved'));
    } catch (err) { toast(t('certFail')); }
  });

  // Flush pending save when leaving
  window.addEventListener('pagehide', () => { if (saveTimer) persistNow(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && saveTimer) persistNow(); });
}

/* ------------------------------------------------------------
   Service worker
   ------------------------------------------------------------ */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const okProto = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!okProto) return;
  const doReg = () => { navigator.serviceWorker.register('./sw.js').catch(() => {}); };
  if (document.readyState === 'complete') doReg();
  else window.addEventListener('load', doReg, { once: true });
}

/* ------------------------------------------------------------
   Init
   ------------------------------------------------------------ */
async function init() {
  let saved = null;
  try { saved = await loadState(); } catch (e) { saved = null; }
  state = saved || defaultState();
  lang = state.lang || 'ko';
  applyI18nStatic();
  bindEvents();
  renderAll();
  switchTab('binder');
  updatePwaStatus();
  if (!saved) persistNow();
  registerSW();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
