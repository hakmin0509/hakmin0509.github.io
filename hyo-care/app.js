/* 효도컨시어지 (HyoCare) — 해외 교민을 위한 한국 가족 대행 컨시어지
   가입·서버 없이 브라우저에서만 동작하며, 입력 내용은 이 기기의 localStorage에만 저장됩니다. */
(function () {
  'use strict';

  /* ── 상수 ─────────────────────────────── */
  const STORE_KEY = 'hyocare-v1';
  const RATE_DEFAULT = 1380;
  const FEE = { single: 25000, package: 80000 };
  const REPORT_OPTS = { none: 0, photo: 5000, video: 15000, both: 18000 };
  const DELIVERY = { none: 0, parcel: 4000, quick: 15000 };
  const SERVICES = ['gift', 'grocery', 'civil', 'care'];

  const ITEMS = {
    gift: [
      { id: 'fruit', ico: '🍓', price: 45000, name: { ko: '제철 과일 세트', en: 'Seasonal fruit box' }, desc: { ko: '그때 가장 맛있는 과일로 골라 담아요 (딸기·한라봉·사과 등)', en: 'Hand-picked in-season fruit — strawberries, hallabong, apples and more' } },
      { id: 'hanwoo', ico: '🥩', price: 120000, name: { ko: '1++ 한우 선물세트 1.5kg', en: '1++ Hanwoo gift set 1.5kg' }, desc: { ko: '등심·채끝·불고기용 혼합, 정육점 당일 손질', en: 'Sirloin, tenderloin and bulgogi cuts, trimmed fresh on the day' } },
      { id: 'hongsam', ico: '🧧', price: 65000, name: { ko: '홍삼·영양제 세트', en: 'Red ginseng & supplement set' }, desc: { ko: '홍삼정 스틱 30포 + 비타민D·종합영양제', en: '30 red ginseng sticks + vitamin D and a multivitamin' } },
      { id: 'hangwa', ico: '🍡', price: 38000, name: { ko: '떡·한과 세트', en: 'Rice cake & hangwa set' }, desc: { ko: '부드러운 찹쌀떡과 전통 한과, 생신·명절용', en: 'Soft rice cakes and traditional sweets for birthdays and holidays' } },
      { id: 'flower', ico: '💐', price: 40000, name: { ko: '꽃바구니', en: 'Flower basket' }, desc: { ko: '생신·기념일에 맞춘 색상, 카드 문구 요청 가능', en: 'Colors matched to the occasion, card message included' } }
    ],
    grocery: [
      { id: 'water', ico: '💧', price: 6000, name: { ko: '생수 2L × 6병', en: 'Bottled water 2L × 6' }, desc: { ko: '가볍게 들고 가기 좋은 기본 생수 묶음', en: 'A handy six-pack for the kitchen' } },
      { id: 'rice', ico: '🍚', price: 32000, name: { ko: '쌀 10kg', en: 'Rice 10kg' }, desc: { ko: '국내산 쌀 10kg, 무거운 쌀도 대신 들어 드려요', en: '10kg of Korean rice — we carry the heavy bag for you' } },
      { id: 'banchan', ico: '🥘', price: 28000, name: { ko: '반찬 4종 세트', en: '4 side dishes' }, desc: { ko: '김치·나물·조림·볶음, 당일 만든 반찬으로', en: 'Kimchi, greens, braised and stir-fried dishes made the same day' } },
      { id: 'supplies', ico: '🧻', price: 18000, name: { ko: '생필품 묶음', en: 'Household basics' }, desc: { ko: '두루마리·치약·비누·세제 등 필요한 만큼', en: 'Toilet paper, toothpaste, soap, detergent and more' } },
      { id: 'eggs', ico: '🥚', price: 9500, name: { ko: '계란 30구', en: 'Eggs (30)' }, desc: { ko: '신선한 계란 한 판', en: 'One fresh tray of 30 eggs' } },
      { id: 'milk', ico: '🥛', price: 15000, name: { ko: '우유·두유 한 박스', en: 'Milk & soy milk box' }, desc: { ko: '거동이 편찮으실 때 챙기기 좋은 단백질', en: 'Easy protein to keep in the fridge' } }
    ],
    civil: [
      { id: 'docs', ico: '📄', price: 3000, name: { ko: '서류 발급 대행', en: 'Document pickup' }, desc: { ko: '등·초본, 가족관계증명서, 인감증명 등 주민센터·무인발급기', en: 'Resident, family and seal certificates from the local office or kiosk' } },
      { id: 'hospital', ico: '🏥', price: 60000, name: { ko: '병원 예약·접수 동행 (2시간)', en: 'Hospital visit escort (2 hrs)' }, desc: { ko: '전화 예약·접수·대기·수납·귀가까지 동행 (진료비 별도)', en: 'Booking, check-in, waiting, payment and the ride home (medical fees separate)' } },
      { id: 'pharmacy', ico: '💊', price: 5000, name: { ko: '약국 대리 수령', en: 'Pharmacy pickup' }, desc: { ko: '처방전 전달·약 수령·복약 안내 (약제비 별도)', en: 'Prescription drop-off, pickup and dosage notes (medicine cost separate)' } },
      { id: 'bank', ico: '🏦', price: 35000, name: { ko: '은행·관공서 동행 (1시간)', en: 'Bank & office escort (1 hr)' }, desc: { ko: '간단한 은행 업무·관공서 서류 접수 동행', en: 'Accompanying simple bank or government office visits' } },
      { id: 'checkup', ico: '🩺', price: 25000, name: { ko: '건강검진 예약·수속', en: 'Health checkup booking' }, desc: { ko: '전화 예약·검진 항목 확인·접수 수속', en: 'Phone booking, item check and check-in' } }
    ],
    care: [
      { id: 'lock', ico: '🔒', price: 0, name: { ko: '문단속·전기·가스 안전 점검', en: 'Door, power & gas safety check' }, desc: { ko: '기본 방문 점검 (대행 수수료에 포함)', en: 'Basic visit check, included in the errand fee' } },
      { id: 'mold', ico: '🪟', price: 10000, name: { ko: '베란다 곰팡이·결로 체크', en: 'Balcony mold & condensation check' }, desc: { ko: '사진 촬영·오염 부위 확인, 하우스온 연계 가능', en: 'Photos and a look at damp spots — HouseOn can follow up' } },
      { id: 'leak', ico: '🚿', price: 10000, name: { ko: '누수·배관 체크', en: 'Leak & plumbing check' }, desc: { ko: '싱크대·화장실·벽면 누수 흔적 확인', en: 'Under the sink, bathroom and walls for leaks' } },
      { id: 'vent', ico: '🪟', price: 8000, name: { ko: '창문·방충망·환기 점검', en: 'Windows, screens & ventilation' }, desc: { ko: '겨울 결로·환기 상태 확인하고 정리', en: 'Checking condensation and airing for winter' } },
      { id: 'fridge', ico: '🧊', price: 12000, name: { ko: '냉장고·유통기한 정리', en: 'Fridge & expiry date tidy-up' }, desc: { ko: '오래된 음식·유통기한 지난 것 정리', en: 'Clearing out old food and expired items' } },
      { id: 'drain', ico: '🕳', price: 10000, name: { ko: '하수구 냄새·막힘 체크', en: 'Drain smell & blockage check' }, desc: { ko: '배수 상태 확인, 하우스온 클리닝 연계 가능', en: 'Checking flow — HouseOn cleaning can follow up' } }
    ]
  };

  const CITIES = {
    la: { flag: '🇺🇸', tz: 'America/Los_Angeles', name: { ko: '로스앤젤레스', en: 'Los Angeles' }, short: { ko: 'LA', en: 'LA' } },
    ny: { flag: '🇺🇸', tz: 'America/New_York', name: { ko: '뉴욕', en: 'New York' }, short: { ko: '뉴욕', en: 'NYC' } },
    london: { flag: '🇬🇧', tz: 'Europe/London', name: { ko: '런던', en: 'London' }, short: { ko: '런던', en: 'London' } },
    sydney: { flag: '🇦🇺', tz: 'Australia/Sydney', name: { ko: '시드니', en: 'Sydney' }, short: { ko: '시드니', en: 'Sydney' } }
  };
  const CITY_KEYS = ['la', 'ny', 'london', 'sydney'];

  const COND = {
    good: { ico: '😊', name: { ko: '좋음', en: 'Good' } },
    ok: { ico: '🙂', name: { ko: '보통', en: 'Okay' } },
    tired: { ico: '😴', name: { ko: '피곤함', en: 'Tired' } },
    warn: { ico: '⚠️', name: { ko: '주의 필요', en: 'Needs attention' } }
  };
  const TO = {
    mother: { ko: '어머니', en: 'Mother' },
    father: { ko: '아버지', en: 'Father' },
    grandma: { ko: '할머니', en: 'Grandmother' },
    grandpa: { ko: '할아버지', en: 'Grandfather' },
    other: { ko: '직접 입력', en: 'Other' }
  };

  const PAPERS = [
    { no: 1, authors: 'Ngan, L. L. S. (2024)', title: 'The Impact of Digital Technologies on the Transnational Aging Experience of Older Hong Kongers', journal: 'Global Networks, 25(1)', doi: '10.1111/glob.12519',
      why: { ko: '홍콩을 떠난 자녀와 남은 고령 부모 47명을 인터뷰해, 디지털 기술이 해외 자녀의 돌봄을 어떻게 잇는지 보여 줍니다. 영상 통화만으로는 채워지지 않는 "직접 가서 챙기는 일"을 대행 서비스가 메운다는 출발점이에요.', en: 'Interviews with 47 older parents in Hong Kong on how digital tools connect them with children abroad — and what still needs someone on the ground.' } },
    { no: 2, authors: 'Okigbo, C. S., Freeman, S., Hemingway, D., Holler, J., & Schmidt, G. (2025)', title: 'Emotional, relational, technological, and financial dimensions of transnational elder caregiving among Nigerian immigrants in Northern British Columbia', journal: 'BMC Health Services Research, 25', doi: '10.1186/s12913-025-13683-9',
      why: { ko: '초국적 돌봄을 정서·관계·기술·재정 네 축으로 나눠 분석했습니다. 선물, 안부 리포트, 비용 계산기를 한 화면에 둔 이유가 여기에 있어요.', en: 'Frames transnational elder caregiving across emotional, relational, technological and financial dimensions — the four axes this app is built on.' } },
    { no: 3, authors: 'Miyawaki, C., & Hooyman, N. (2018)', title: 'A Review of Transnational Caregiving: Immigrant Adult Children to Aging Parents in Home Country', journal: 'Innovation in Aging, 2(Suppl 1), 21', doi: '10.1093/geroni/igy023.077',
      why: { ko: '해외 자녀의 초국적 돌봄 연구를 정리한 리뷰입니다. 정기적 연락, 선물·송금, 대리 방문이 모두 실질적인 돌봄이 된다는 점을 뒷받침합니다.', en: 'A review of transnational caregiving by immigrant adult children — regular contact, gifts, remittances and proxy visits all count as real care.' } },
    { no: 4, authors: 'Lee, Y.-S., Chaudhuri, A., & Yoo, G. J. (2015)', title: 'Caring from Afar: Asian H1B Migrant Workers and Aging Parents', journal: 'Journal of Cross-Cultural Gerontology, 30(3), 319–331', doi: '10.1007/s10823-015-9268-7',
      why: { ko: '미국 H1B 아시아 이민 노동자가 고향의 부모님을 돌보며 겪는 시간·비용 부담을 보여 줍니다. 바쁜 직장인을 위한 월 4회 패키지와 달러 견적의 근거예요.', en: 'Asian H1B workers in the U.S. caring for aging parents back home — the time and money pressure behind the 4-visit package and dollar estimates.' } },
    { no: 5, authors: 'Baldassar, L. (2007)', title: 'Transnational Families and Aged Care: The Mobility of Care and the Migrancy of Ageing', journal: 'Journal of Ethnic and Migration Studies, 33(2), 275–297', doi: '10.1080/13691830601154252',
      why: { ko: '초국적 가족의 돌봄 이동을 다룬 고전 연구입니다. 함께 있지 않아도 연락·선물·대리 방문으로 돌봄이 이동한다는 관점을 담았어요.', en: 'The classic account of how care travels across borders — through contact, gifts and visits by proxy even when families cannot be together.' } }
  ];

  const OSS = [
    { repo: 'Se0taeh0/To_Market_Together', desc: { ko: '부산 고지대 어르신을 모시고 이웃과 함께 시장에 다녀오는 장보기 동행 PWA (ICT INNOHACK 2026 대상)', en: 'A shared grocery-ride PWA for seniors in Busan hillside neighborhoods (ICT INNOHACK 2026 grand prize)' } },
    { repo: 'yes2489/KeyWe', desc: { ko: '시니어를 위한 원격 키오스크 주문 지원 플랫폼', en: 'Remote kiosk ordering support platform for seniors' } },
    { repo: 'KimUnderTheSky/nonoconnect', desc: { ko: '위치 기반 실시간 노노케어 커뮤니티', en: 'Location-based real-time senior-to-senior care community' } },
    { repo: 'naeuun/dukventure', desc: { ko: '세대 간을 연결하는 로컬 장보기 플랫폼', en: 'A local grocery platform connecting generations' } }
  ];

  /* ── 문구 사전 (KO / EN) ──────────────── */
  const I18N = {
    ko: {
      doc_title: '효도컨시어지 (HyoCare) · 해외 교민을 위한 한국 가족 대행',
      brand: '효도컨시어지', brand_sub: 'HyoCare',
      lang_aria: '언어 선택',
      tab_build: '신청', tab_quote: '견적', tab_time: '시차', tab_report: '리포트', tab_evidence: '근거',
      tabs_aria: '효도컨시어지 메뉴',

      hero_kicker: '해외 교민을 위한 한국 대행 컨시어지',
      hero_title_1: '멀리 있어도,', hero_title_2: '부모님 곁에 닿는 하루',
      hero_sub: '해외에 계신 교민·유학생·주재원을 대신해 한국의 부모님께 선물을 전하고, 장을 봐 드리고, 민원과 병원을 함께하며, 안부를 사진과 영상으로 전해 드립니다.',
      hero_chip1: 'LA·뉴욕·런던·시드니 시차 매칭', hero_chip2: '방문 권장 10:00–16:00 (KST)', hero_chip3: 'USD ↔ KRW 자동 견적',
      hero_cta1: '서비스 고르기 ↓', hero_cta2: '시차·방문 시간 보기 →',

      build_kicker: '4대 대행 서비스', build_title: '무엇을 도와드릴까요?', build_sub: '서비스를 고르고 항목을 담으면 오른쪽에서 달러·원화 견적이 바로 계산됩니다.',
      svc_gift_name: '효도 선물', svc_gift_desc: '제철 과일 · 1++ 한우 · 홍삼·영양제',
      svc_grocery_name: '동네 장보기', svc_grocery_desc: '생수 · 쌀 · 반찬 · 생필품',
      svc_civil_name: '한국 민원·동행', svc_civil_desc: '서류 발급 · 병원 동행 · 약국 대리',
      svc_care_name: '안부·안전 점검', svc_care_desc: '문단속 · 곰팡이·누수 체크 · 하우스온 연계',
      items_title: '{name} 항목 고르기', items_hint: '담은 수량만큼 견적에 바로 반영돼요.',
      custom_label: '직접 입력', custom_name_ph: '예: 시골 친척집 사과 10kg', custom_amount_ph: '금액 (₩)',
      add_btn: '담기',

      partner_badge: '하우스온 연계 옵션',
      partner_title: '점검하다 시공이 필요하면 하우스온으로 바로 연결',
      partner_desc: '하우스온은 산본·군포·평촌·분당 권역에서 베란다 곰팡이 제거(일라이트 코팅)와 하수구 클리닝(5만 원~)을 해요. 점검 사진과 메모를 그대로 전달드리고, 계신 나라 시간에 맞춰 전화·문자 상담을 잡아 드립니다.',
      partner_call: '📞 010-3001-4507 전화', partner_sms: '✉️ 문자 보내기', partner_daangn: '🥕 당근 비즈프로필 4295123',
      partner_note: '연결은 선택이에요. 점검만 원하셔도 괜찮습니다.',

      qc_title: '예상 견적', qc_total: '총액',
      qc_product: '상품·실비', qc_fee: '대행 수수료', qc_report: '안부 리포트', qc_delivery: '배송·이동',
      qc_empty: '항목을 고르면 견적이 자동으로 계산돼요.',
      qc_rate_note: '참고 환율 1 USD = ₩{rate}', qc_detail_btn: '견적 자세히 보기 →',
      fee_single_name: '건당 1회', fee_package_name: '패키지 · 월 4회',
      qc_package_line: '패키지 4회 기준 · 건당 환산 ₩{per}',
      qc_free: '무료',

      quote_kicker: '자동 견적 계산기', quote_title: '달러와 원화로 한눈에', quote_sub: '상품 예산 + 대행 수수료 + 리포트 옵션을 실시간으로 환산합니다. 옵션과 환율을 바꿔 보세요.',
      quote_fee_title: '대행 수수료 방식',
      fee_single_desc: '방문 1회 기준 수수료', fee_package_desc: '매주 1회 방문 · 건당 ₩20,000 꼴',
      quote_report_title: '안부 리포트 옵션',
      repopt_none_name: '없음', repopt_none_desc: '전달 품목과 짧은 메시지만',
      repopt_photo_name: '사진 리포트', repopt_photo_desc: '방문 사진 5~10장 + 한 줄 안부',
      repopt_video_name: '영상 리포트', repopt_video_desc: '30초 안부 영상 + 사진',
      repopt_both_name: '사진 + 영상', repopt_both_desc: '사진과 30초 영상 모두',
      quote_delivery_title: '배송·이동 방식',
      deliv_none_name: '직접 수령', deliv_none_desc: '방문 시 직접 전달',
      deliv_parcel_name: '택배', deliv_parcel_desc: '1~2일 · 전국',
      deliv_quick_name: '퀵 · 당일', deliv_quick_desc: '당일 도착',
      quote_errand_delivery_note: '민원·동행은 이동 교통비를 실비로 정산해요.',
      quote_rate_title: '참고 환율 (₩ / 1 USD)', quote_rate_reset: '1,380으로 되돌리기', quote_rate_hint: '실제 환전·송금 환율과는 달라요.',
      quote_breakdown_title: '견적 내역', quote_total: '총 견적', quote_usd_label: '미국 달러 기준',
      quote_disclaimer: '상품 시세·지역·방문 거리에 따라 실제 견적은 달라질 수 있어요. 이 화면의 계산은 참고용입니다.',
      quote_to_report_btn: '안부 리포트 만들기 →',
      quote_package_sub: '4회 기준 · 건당 ₩{per}',

      time_kicker: '시차 · 방문 시간', time_title: '지금 한국은 몇 시일까요?', time_sub: '한국 부모님 댁 방문은 오전 10시~오후 4시(한국 시간)가 가장 좋아요. 내 시간으로 언제인지 바로 확인하세요.',
      time_your: '내 시간', time_korea: '한국 · 서울',
      time_window_math: '한국 10:00–16:00 = {city} {start}–{end}',
      time_status_in: '지금 한국은 방문 권장 시간이에요.', time_status_in_sub: '지금 신청하면 오늘 방문을 잡을 수 있어요.',
      time_status_before: '한국 방문 시간까지 {h}시간 {m}분 남았어요.', time_status_before_sub: '한국 시간 오전 10시에 방문 창이 열려요.',
      time_status_after: '오늘 방문 시간은 끝났어요. 내일 오전 10시까지 {h}시간 {m}분 남았어요.', time_status_after_sub: '내일 오전 10시(한국 시간)부터 다시 방문할 수 있어요.',
      time_daystrip_title: '한국 시간 하루', time_legend_window: '방문 권장 10–16시', time_legend_now: '지금',
      time_table_title: '도시별 지금 시각과 방문 창', time_col_city: '도시', time_col_now: '지금 시각', time_col_window: '방문 권장 (현지 시각)',
      time_cta: '이 시간에 방문 신청하기 →', time_open_badge: '지금 방문 가능',

      report_kicker: '안부 리포트 카드', report_title: '방문 결과를 카톡·왓츠앱으로', report_sub: '방문이 끝나면 부모님 안부와 전달 품목을 카드로 정리해 카톡이나 왓츠앱으로 바로 보내세요.',
      rep_to: '받는 분', rep_to_custom_ph: '호칭 (예: 외할머니)',
      rep_cond: '오늘 컨디션', rep_items: '전달 품목', rep_items_ph: '예: 제철 과일 세트 ×1, 1++ 한우 선물세트 ×1', rep_items_auto: '지금 신청 내역에서 자동으로 채워요.',
      rep_note: '안부 한마디', rep_note_ph: '비워 두면 컨디션에 맞는 문장을 자동으로 만들어 드려요.',
      rep_extra: '특이사항', rep_extra_ph: '예: 감기약 복용 중, 다음 주 화요일 병원 예약',
      rep_next: '다음 방문', rep_photos: '사진 수', rep_photos_unit: '장',
      report_preview_title: '미리보기',
      report_copy_ko: '💬 카톡·문자용 복사', report_copy_en: '📱 WhatsApp용 복사', report_sample: '예시로 채우기',
      report_card_brand: 'HyoCare 안부 리포트', report_card_delivered: '전달 품목', report_card_note: '안부 한마디', report_card_extra: '특이사항', report_card_next: '다음 방문',
      report_card_photos: '사진 {n}장 첨부', report_card_footer: '효도컨시어지 · HyoCare',
      report_empty_items: '전달 품목을 입력해 주세요',
      toast_copied: '복사했어요. 붙여넣기만 하면 돼요!', toast_copy_fail: '복사가 막혔어요. 텍스트를 길게 눌러 복사해 주세요.', toast_sample: '예시를 채웠어요.',

      defmsg_good: '오늘 기분이 아주 좋아 보이셨어요. 식사도 잘하시고, 한동안 쌓여 있던 안부 인사도 전해 드렸어요.',
      defmsg_ok: '오늘은 평소처럼 지내셨어요. 집 안팎이 깔끔했고 필요하신 게 없는지 확인했어요.',
      defmsg_tired: '오늘은 조금 피곤해 보이셨어요. 따뜻한 물과 식사를 챙겨 드리고 일찍 쉬시라고 말씀드렸어요.',
      defmsg_warn: '오늘 평소와 다른 점이 있어 꼼꼼히 살펴보고 사진으로 남겨 두었어요. 아래 특이사항을 꼭 확인해 주세요.',

      ev_kicker: '학술 근거 · 참고 오픈소스', ev_title: '왜 이 서비스인가', ev_sub: '해외에 사는 자녀가 한국의 부모님을 돌보는 "초국적 돌봄" 연구 5편과, 서비스 설계에 참고한 오픈소스 4곳입니다.',
      ev_papers_title: '학술 근거 (DOI)', ev_why: '이 서비스에 담은 이유', ev_oss_title: '참고 오픈소스',
      ev_oss_note: '아이디어와 구조를 참고한 목록이며 코드를 복사해 쓰지는 않았습니다.',
      ev_open_doi: 'DOI 열기 ↗', ev_open_gh: 'GitHub 열기 ↗',
      ev_disclaimer: '효도컨시어지는 대행 서비스이며, 견적·리포트·시간 안내는 참고용입니다. 의료·법률·세무 자문이 아닙니다.',

      foot_tag: '해외 교민을 위한 한국 대행 컨시어지', foot_privacy: '입력한 내용은 이 기기에만 저장돼요. 가입도 서버도 없습니다.'
    },
    en: {
      doc_title: 'HyoCare · Korea-side concierge for family abroad',
      brand: 'HyoCare', brand_sub: '효도컨시어지',
      lang_aria: 'Language',
      tab_build: 'Order', tab_quote: 'Quote', tab_time: 'Time', tab_report: 'Report', tab_evidence: 'Evidence',
      tabs_aria: 'HyoCare menu',

      hero_kicker: 'Korea-side concierge for Koreans living abroad',
      hero_title_1: 'Far from home,', hero_title_2: 'still close to theirs.',
      hero_sub: "For Koreans living abroad — we deliver gifts to your parents in Korea, run their groceries, come along to errands and hospital visits, and send you photo and video check-ins.",
      hero_chip1: 'LA · NYC · London · Sydney time match', hero_chip2: 'Visit window 10:00–16:00 KST', hero_chip3: 'USD ↔ KRW live estimate',
      hero_cta1: 'Pick a service ↓', hero_cta2: 'See time zones →',

      build_kicker: 'Four services', build_title: 'What can we take off your hands?', build_sub: 'Pick a service and add items — the estimate on the right updates in dollars and won.',
      svc_gift_name: 'Gifts for parents', svc_gift_desc: 'Seasonal fruit · 1++ Hanwoo · red ginseng & supplements',
      svc_grocery_name: 'Grocery run', svc_grocery_desc: 'Water · rice · side dishes · household goods',
      svc_civil_name: 'Errands & escort', svc_civil_desc: 'Documents · hospital escort · pharmacy pickup',
      svc_care_name: 'Home safety check', svc_care_desc: 'Door lock · mold & leak check · HouseOn partner',
      items_title: 'Pick items · {name}', items_hint: 'Each item you add updates the estimate right away.',
      custom_label: 'Custom item', custom_name_ph: 'e.g. 10kg apples from the countryside', custom_amount_ph: 'Amount (KRW)',
      add_btn: 'Add',

      partner_badge: 'HouseOn partner option',
      partner_title: 'If the check turns up work, we connect you straight to HouseOn',
      partner_desc: 'HouseOn handles balcony mold removal (illite coating) and drain cleaning (from ₩50,000) around Sanbon, Gunpo, Pyeongchon and Bundang. We pass along your check photos and notes and arrange a call or text in your time zone.',
      partner_call: '📞 Call 010-3001-4507', partner_sms: '✉️ Send a text', partner_daangn: '🥕 Danggeun profile 4295123',
      partner_note: 'Completely optional — a check-only visit is fine too.',

      qc_title: 'Your estimate', qc_total: 'Total',
      qc_product: 'Items & costs', qc_fee: 'Errand fee', qc_report: 'Care report', qc_delivery: 'Delivery',
      qc_empty: 'Pick a few items and the estimate calculates itself.',
      qc_rate_note: 'Reference rate: ₩{rate} per $1', qc_detail_btn: 'Open full quote →',
      fee_single_name: 'Per visit', fee_package_name: 'Package · 4 visits/mo',
      qc_package_line: '4-visit package · ≈ ₩{per} per visit',
      qc_free: 'Free',

      quote_kicker: 'Live quote calculator', quote_title: 'See it in dollars and won', quote_sub: 'Items + errand fee + report option, converted in real time. Try different options and rates.',
      quote_fee_title: 'Errand fee',
      fee_single_desc: 'One visit, one errand', fee_package_desc: 'Weekly visit · works out to ₩20,000 each',
      quote_report_title: 'Care report option',
      repopt_none_name: 'None', repopt_none_desc: 'Just the items and a short message',
      repopt_photo_name: 'Photo report', repopt_photo_desc: '5–10 visit photos + a one-line note',
      repopt_video_name: 'Video report', repopt_video_desc: '30-second video + photos',
      repopt_both_name: 'Photos + video', repopt_both_desc: 'Both photos and a 30-second video',
      quote_delivery_title: 'Delivery',
      deliv_none_name: 'Pick up', deliv_none_desc: 'Handed over on the visit',
      deliv_parcel_name: 'Parcel', deliv_parcel_desc: '1–2 days · nationwide',
      deliv_quick_name: 'Same-day courier', deliv_quick_desc: 'Arrives today',
      quote_errand_delivery_note: 'For errands & escort, transport is settled at actual cost.',
      quote_rate_title: 'Reference rate (₩ per $1)', quote_rate_reset: 'Reset to 1,380', quote_rate_hint: 'Not the live transfer rate.',
      quote_breakdown_title: 'Breakdown', quote_total: 'Estimated total', quote_usd_label: 'In US dollars',
      quote_disclaimer: 'Final pricing can vary with market prices, area and distance. This calculator is for reference only.',
      quote_to_report_btn: 'Build a care report →',
      quote_package_sub: 'Per 4 visits · ₩{per} each',

      time_kicker: 'Time zones · visit window', time_title: 'What time is it in Korea right now?', time_sub: 'The best time to visit your parents is 10:00–16:00 KST. See exactly when that is in your local time.',
      time_your: 'Your time', time_korea: 'Korea · Seoul',
      time_window_math: '10:00–16:00 KST = {start}–{end} in {city}',
      time_status_in: "It's visit hours in Korea right now.", time_status_in_sub: 'Order now and we can schedule a visit today.',
      time_status_before: 'The visit window opens in {h}h {m}m.', time_status_before_sub: 'It opens at 10:00 KST.',
      time_status_after: "Today's window has closed. Tomorrow's opens in {h}h {m}m.", time_status_after_sub: 'Visits reopen at 10:00 KST tomorrow.',
      time_daystrip_title: 'A day in Korea time', time_legend_window: 'Visit window 10–16', time_legend_now: 'Now',
      time_table_title: 'Now and visit window by city', time_col_city: 'City', time_col_now: 'Local time now', time_col_window: 'Visit window (local time)',
      time_cta: 'Order a visit in this window →', time_open_badge: 'Open now',

      report_kicker: 'Care report card', report_title: 'Send the visit home in one tap', report_sub: 'When the visit ends, turn how your parents are doing and what was delivered into a card — ready for KakaoTalk or WhatsApp.',
      rep_to: 'For', rep_to_custom_ph: 'Name (e.g. Grandma Kim)',
      rep_cond: 'Condition today', rep_items: 'Delivered items', rep_items_ph: 'e.g. Seasonal fruit box ×1, 1++ Hanwoo set ×1', rep_items_auto: 'Filled in from your order automatically.',
      rep_note: 'Check-in note', rep_note_ph: "Leave blank and we'll write one that fits the condition.",
      rep_extra: 'Anything to note', rep_extra_ph: 'e.g. Taking cold medicine · doctor appointment next Tuesday',
      rep_next: 'Next visit', rep_photos: 'Photos', rep_photos_unit: 'photos',
      report_preview_title: 'Preview',
      report_copy_ko: '💬 Copy for KakaoTalk / SMS', report_copy_en: '📱 Copy for WhatsApp', report_sample: 'Fill with sample',
      report_card_brand: 'HyoCare check-in', report_card_delivered: 'Delivered', report_card_note: 'Note', report_card_extra: 'Things to know', report_card_next: 'Next visit',
      report_card_photos: '{n} photos attached', report_card_footer: 'HyoCare · 효도컨시어지',
      report_empty_items: 'Add the delivered items',
      toast_copied: 'Copied — just paste it!', toast_copy_fail: 'Copy was blocked. Long-press the text to copy.', toast_sample: 'Sample filled in.',

      defmsg_good: 'They seemed in great spirits today, ate well, and sent their love back to you.',
      defmsg_ok: 'A normal, steady day. The home was tidy and they did not need anything.',
      defmsg_tired: 'They looked a little tired today. We made sure they had a warm meal and asked them to rest early.',
      defmsg_warn: 'Something was different today, so we checked closely and saved photos. Please read the notes below.',

      ev_kicker: 'Research · open source', ev_title: 'Why this service', ev_sub: 'Five studies on transnational caregiving by adult children abroad, and four open-source projects that informed the design.',
      ev_papers_title: 'Research (DOI)', ev_why: "Why it's here", ev_oss_title: 'Reference open source',
      ev_oss_note: 'Listed for inspiration and structure; no code was copied.',
      ev_open_doi: 'Open DOI ↗', ev_open_gh: 'View on GitHub ↗',
      ev_disclaimer: 'HyoCare is a concierge service. Estimates, reports and time guidance are for reference only — not medical, legal or tax advice.',

      foot_tag: 'Korea-side errands & care for Koreans abroad', foot_privacy: 'Everything you enter stays on this device. No sign-up, no server.'
    }
  };

  /* ── 상태 ─────────────────────────────── */
  function defaultState() {
    return {
      lang: 'ko',
      tab: 'build',
      service: 'gift',
      qty: {},
      custom: {
        gift: { name: '', amount: '' }, grocery: { name: '', amount: '' },
        civil: { name: '', amount: '' }, care: { name: '', amount: '' }
      },
      feeMode: 'single',
      reportOpt: 'photo',
      delivery: 'parcel',
      rate: RATE_DEFAULT,
      city: 'la',
      rep: { to: 'mother', toCustom: '', cond: 'good', items: '', itemsEdited: false, note: '', extra: '', next: '', photos: 3 }
    };
  }

  let state = defaultState();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const s = JSON.parse(raw);
      const d = defaultState();
      state = Object.assign(d, s, { rep: Object.assign(d.rep, s.rep || {}), custom: Object.assign(d.custom, s.custom || {}) });
      if (!SERVICES.includes(state.service)) state.service = 'gift';
      if (!CITIES[state.city]) state.city = 'la';
      if (!(state.feeMode in FEE)) state.feeMode = 'single';
      if (!(state.reportOpt in REPORT_OPTS)) state.reportOpt = 'photo';
      if (!(state.delivery in DELIVERY)) state.delivery = 'parcel';
      if (!(state.rep.to in TO)) state.rep.to = 'mother';
    }
  } catch (e) { state = defaultState(); }

  try {
    const h = (location.hash || '').replace('#', '');
    if (['build', 'quote', 'time', 'report', 'evidence'].includes(h)) state.tab = h;
  } catch (e) {}

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ── 도우미 ───────────────────────────── */
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtNum = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
  const fmtKRW = (n) => '₩' + fmtNum(n);
  const fmtUSD = (n) => '$' + (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function t(key, vars) {
    let s = (I18N[state.lang] && I18N[state.lang][key]) || I18N.ko[key] || key;
    if (vars) Object.keys(vars).forEach((k) => { s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), vars[k]); });
    return s;
  }
  const L = (o) => (o && (o[state.lang] || o.ko)) || '';

  /* ── 계산 ─────────────────────────────── */
  function totals() {
    const svc = state.service;
    let product = 0;
    let count = 0;
    ITEMS[svc].forEach((it) => { const q = Number(state.qty[it.id]) || 0; if (q > 0) { product += q * it.price; count += q; } });
    const c = state.custom[svc] || {};
    const amt = parseInt(c.amount, 10) || 0;
    if (amt > 0) { product += amt; count += 1; }
    const fee = FEE[state.feeMode];
    const rep = REPORT_OPTS[state.reportOpt] || 0;
    const deliv = (svc === 'gift' || svc === 'grocery') ? (DELIVERY[state.delivery] || 0) : 0;
    const total = product + fee + rep + deliv;
    let rate = Number(state.rate) || RATE_DEFAULT;
    if (rate < 1) rate = 1;
    return { product, count, fee, rep, deliv, total, rate, usd: total / rate, usdProduct: product / rate };
  }

  function cartText(lang, emptyPlaceholder) {
    const svc = state.service;
    const lines = [];
    ITEMS[svc].forEach((it) => {
      const q = Number(state.qty[it.id]) || 0;
      if (q > 0) lines.push(L(it.name) + ' ×' + q);
    });
    if (lang && lang !== state.lang) {
      // 다른 언어의 품목명이 필요하면 다시 계산
      lines.length = 0;
      ITEMS[svc].forEach((it) => {
        const q = Number(state.qty[it.id]) || 0;
        if (q > 0) lines.push((it.name[lang] || it.name.ko) + ' ×' + q);
      });
    }
    const c = state.custom[svc] || {};
    const nm = (c.name || '').trim();
    if (nm) lines.push(nm + (parseInt(c.amount, 10) > 0 ? ' (₩' + fmtNum(c.amount) + ')' : ''));
    return lines.length ? lines.join(', ') : (emptyPlaceholder || '');
  }

  /* ── 시간대 ───────────────────────────── */
  function kstParts(ms) {
    const f = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
    const p = {};
    f.formatToParts(new Date(ms)).forEach((x) => { if (x.type !== 'literal') p[x.type] = x.value; });
    return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second };
  }
  function kstInstant(y, mo, d, h) { return Date.UTC(y, mo - 1, d, h - 9, 0, 0); }
  function fmtTime(ms, tz, lang) {
    const loc = lang === 'ko' ? 'ko-KR' : 'en-US';
    const opt = lang === 'ko' ? { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false } : { timeZone: tz, hour: 'numeric', minute: '2-digit', hour12: true };
    return new Intl.DateTimeFormat(loc, opt).format(new Date(ms));
  }
  function fmtDate(ms, tz, lang) {
    const loc = lang === 'ko' ? 'ko-KR' : 'en-US';
    const opt = lang === 'ko' ? { timeZone: tz, month: 'long', day: 'numeric', weekday: 'short' } : { timeZone: tz, weekday: 'short', month: 'short', day: 'numeric' };
    return new Intl.DateTimeFormat(loc, opt).format(new Date(ms));
  }
  function visitWindow(ms) {
    const k = kstParts(ms);
    const nowMin = k.h * 60 + k.mi;
    const startMs = kstInstant(k.y, k.mo, k.d, 10);
    const endMs = kstInstant(k.y, k.mo, k.d, 16);
    if (nowMin >= 600 && nowMin < 960) return { status: 'in', remain: 960 - nowMin, startMs, endMs, nowMin };
    if (nowMin < 600) return { status: 'before', remain: 600 - nowMin, startMs, endMs, nowMin };
    return { status: 'after', remain: 1440 - nowMin + 600, startMs, endMs, nowMin };
  }
  function hm(min) { return { h: Math.floor(min / 60), m: min % 60 }; }

  /* ── 렌더: 상단/탭/푸터 ───────────────── */
  function brandMarkSvg() {
    return '<svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">' +
      '<defs><linearGradient id="hyg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e74f38"/><stop offset="1" stop-color="#f58b5c"/></linearGradient></defs>' +
      '<rect width="40" height="40" rx="12" fill="url(#hyg)"/>' +
      '<path d="M20 8.5 L32 20.5 H8 Z" fill="#fff" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>' +
      '<rect x="11.5" y="19.5" width="17" height="12" rx="2.6" fill="#fff"/>' +
      '<path d="M20 27.6c-3.2-2.2-5.4-3.9-5.4-6.1a2.9 2.9 0 0 1 5.4-1.6 2.9 2.9 0 0 1 5.4 1.6c0 2.2-2.2 3.9-5.4 6.1z" fill="#df4a34"/>' +
      '</svg>';
  }

  function renderTopbar() {
    return '<header class="topbar"><div class="topbar-in">' +
      '<div class="brand">' + brandMarkSvg() +
      '<div class="brand-text"><strong>' + esc(t('brand')) + '</strong><span>' + esc(t('brand_sub')) + '</span></div></div>' +
      '<div class="lang" role="group" aria-label="' + esc(t('lang_aria')) + '">' +
      '<button type="button" data-action="lang" data-lang="ko" aria-pressed="' + (state.lang === 'ko') + '">한국어</button>' +
      '<button type="button" data-action="lang" data-lang="en" aria-pressed="' + (state.lang === 'en') + '">EN</button>' +
      '</div></div></header>';
  }

  function renderTabs() {
    const tabs = [
      ['build', '🛍', t('tab_build')], ['quote', '🧮', t('tab_quote')], ['time', '🕰', t('tab_time')],
      ['report', '📮', t('tab_report')], ['evidence', '📚', t('tab_evidence')]
    ];
    return '<div class="tabs-wrap"><nav class="tabs" role="tablist" aria-label="' + esc(t('tabs_aria')) + '">' +
      tabs.map((x) => '<button type="button" class="tab" role="tab" id="tab-' + x[0] + '" aria-controls="panel" aria-selected="' + (state.tab === x[0]) + '" data-action="tab" data-tab="' + x[0] + '"><span class="tab-ico" aria-hidden="true">' + x[1] + '</span>' + esc(x[2]) + '</button>').join('') +
      '</nav></div>';
  }

  function renderFooter() {
    return '<footer class="foot"><div class="foot-in"><span><strong>' + esc(t('brand')) + '</strong> · ' + esc(t('foot_tag')) + '</span><span>' + esc(t('foot_privacy')) + '</span></div></footer>';
  }

  /* ── 패널: 신청(build) ────────────────── */
  function quoteCardHtml(opts) {
    const o = opts || {};
    return '<div class="quote-card" id="' + (o.id || 'quoteCard') + '">' +
      '<div class="qc-head"><h3 class="qc-title">' + esc(t('qc_title')) + '</h3><span class="qc-tag" data-bind="feeTag">' + esc(t('qc_tag_' + state.feeMode)) + '</span></div>' +
      '<p class="qc-empty" data-show="empty">' + esc(t('qc_empty')) + '</p>' +
      '<div class="qc-lines">' +
        '<div class="qc-line"><span>' + esc(t('qc_product')) + ' <span data-bind="count"></span></span><b data-bind="product">₩0</b></div>' +
        '<div class="qc-line"><span>' + esc(t('qc_fee')) + '</span><b data-bind="fee">₩0</b></div>' +
        '<div class="qc-line"><span>' + esc(t('qc_report')) + '</span><b data-bind="report">₩0</b></div>' +
        '<div class="qc-line"><span>' + esc(t('qc_delivery')) + '</span><b data-bind="delivery">₩0</b></div>' +
      '</div>' +
      '<div class="qc-total-label">' + esc(t('qc_total')) + '</div>' +
      '<div class="qc-total"><span class="qc-krw" data-bind="totalKrw">₩0</span><span class="qc-usd" data-bind="totalUsd">$0.00</span></div>' +
      '<p class="qc-package-line" data-show="package">' + esc(t('qc_package_line', { per: fmtNum(FEE.package / 4) })) + '</p>' +
      '<p class="qc-note" data-bind="rateNote"></p>' +
      (o.build ? '<button type="button" class="qc-btn" data-action="tab" data-tab="quote">' + esc(t('qc_detail_btn')) + '</button>' : '') +
      (o.quote ? '<button type="button" class="qc-btn" data-action="tab" data-tab="report">' + esc(t('quote_to_report_btn')) + '</button>' : '') +
    '</div>';
  }

  function itemsHtml() {
    const svc = state.service;
    const list = ITEMS[svc].map((it) => {
      const q = Number(state.qty[it.id]) || 0;
      const price = it.price === 0 ? t('qc_free') : fmtKRW(it.price);
      const ctrl = q > 0
        ? '<div class="stepper" role="group" aria-label="' + esc(L(it.name)) + '">' +
            '<button type="button" data-action="dec" data-id="' + it.id + '" aria-label="' + (state.lang === 'ko' ? '하나 빼기' : 'Remove one') + '">−</button>' +
            '<span class="q" aria-live="polite">' + q + '</span>' +
            '<button type="button" data-action="inc" data-id="' + it.id + '" aria-label="' + (state.lang === 'ko' ? '하나 더' : 'Add one') + '">+</button>' +
          '</div>'
        : '<button type="button" class="add-btn" data-action="inc" data-id="' + it.id + '">+ ' + esc(t('add_btn')) + '</button>';
      return '<div class="item' + (q > 0 ? ' is-on' : '') + '" data-item="' + it.id + '">' +
        '<div class="item-ico" aria-hidden="true">' + it.ico + '</div>' +
        '<div class="item-body"><div class="item-name-row"><span class="item-name">' + esc(L(it.name)) + '</span><span class="item-price">' + esc(price) + '</span></div>' +
        '<div class="item-desc">' + esc(L(it.desc)) + '</div></div>' +
        '<div class="item-ctrl">' + ctrl + '</div>' +
      '</div>';
    }).join('');
    return list;
  }

  function renderBuild() {
    const svc = state.service;
    const svcMeta = SERVICES.map((k) => {
      const pressed = k === svc;
      return '<button type="button" class="svc" data-action="service" data-service="' + k + '" aria-pressed="' + pressed + '">' +
        '<span class="svc-check" aria-hidden="true">✓</span>' +
        '<span class="svc-ico" aria-hidden="true">' + ({ gift: '🎁', grocery: '🛒', civil: '📄', care: '🏠' })[k] + '</span>' +
        '<span class="svc-name">' + esc(t('svc_' + k + '_name')) + '</span>' +
        '<span class="svc-desc">' + esc(t('svc_' + k + '_desc')) + '</span></button>';
    }).join('');

    const c = state.custom[svc] || { name: '', amount: '' };
    const partner = svc === 'care' ? (
      '<section class="partner" aria-label="HouseOn">' +
        '<span class="partner-badge">' + esc(t('partner_badge')) + '</span>' +
        '<h3>' + esc(t('partner_title')) + '</h3>' +
        '<p>' + esc(t('partner_desc')) + '</p>' +
        '<div class="partner-links">' +
          '<a href="tel:+821030014507">' + esc(t('partner_call')) + '</a>' +
          '<a href="sms:+821030014507">' + esc(t('partner_sms')) + '</a>' +
          '<a href="https://www.daangn.com/kr/business-profiles/4295123" target="_blank" rel="noopener">' + esc(t('partner_daangn')) + '</a>' +
        '</div>' +
        '<p class="partner-note">' + esc(t('partner_note')) + '</p>' +
      '</section>'
    ) : '';

    return '<section class="hero" aria-labelledby="hero-title">' +
        '<div class="hero-inner">' +
          '<span class="kicker">' + esc(t('hero_kicker')) + '</span>' +
          '<h1 id="hero-title">' + esc(t('hero_title_1')) + '<br><em>' + esc(t('hero_title_2')) + '</em></h1>' +
          '<p class="hero-sub">' + esc(t('hero_sub')) + '</p>' +
          '<div class="hero-chips"><span class="hero-chip">🕰 ' + esc(t('hero_chip1')) + '</span><span class="hero-chip">🏠 ' + esc(t('hero_chip2')) + '</span><span class="hero-chip">💱 ' + esc(t('hero_chip3')) + '</span></div>' +
          '<div class="hero-cta"><button type="button" class="btn btn-primary" data-action="scroll-svc">' + esc(t('hero_cta1')) + '</button><button type="button" class="btn btn-ghost" data-action="tab" data-tab="time">' + esc(t('hero_cta2')) + '</button></div>' +
        '</div>' +
      '</section>' +

      '<div class="workbench">' +
        '<div class="stack">' +
          '<section class="card" id="svcSection">' +
            '<div class="sec-head"><span class="kicker">' + esc(t('build_kicker')) + '</span><h2 class="h2">' + esc(t('build_title')) + '</h2><p class="lead">' + esc(t('build_sub')) + '</p></div>' +
            '<div class="svc-grid">' + svcMeta + '</div>' +
          '</section>' +
          '<section class="card">' +
            '<div class="card-head-row" style="margin-bottom:10px"><h3>' + esc(t('items_title', { name: t('svc_' + svc + '_name') })) + '</h3><p class="hint">' + esc(t('items_hint')) + '</p></div>' +
            '<div class="items" id="itemsList">' + itemsHtml() + '</div>' +
            '<div style="margin-top:14px;padding-top:14px;border-top:1px dashed var(--line)">' +
              '<div class="field-label" style="margin-bottom:6px">' + esc(t('custom_label')) + '</div>' +
              '<div class="custom-row">' +
                '<input class="input" type="text" data-model="customName" value="' + esc(c.name) + '" placeholder="' + esc(t('custom_name_ph')) + '" aria-label="' + esc(t('custom_name_ph')) + '">' +
                '<input class="input" type="text" inputmode="numeric" data-model="customAmount" value="' + esc(c.amount) + '" placeholder="' + esc(t('custom_amount_ph')) + '" aria-label="' + esc(t('custom_amount_ph')) + '">' +
              '</div>' +
            '</div>' +
          '</section>' +
          partner +
        '</div>' +
        '<aside class="aside-sticky" aria-label="' + esc(t('qc_title')) + '">' + quoteCardHtml({ id: 'buildQuote', build: true }) + '</aside>' +
      '</div>';
  }

  /* ── 패널: 견적(quote) ────────────────── */
  function optBtn(action, value, name, desc, price, pressed) {
    return '<button type="button" class="opt" data-action="' + action + '" data-value="' + value + '" aria-pressed="' + pressed + '">' +
      '<span class="opt-row"><span class="opt-name">' + esc(name) + '</span><span class="opt-price">' + esc(price) + '</span></span>' +
      '<span class="opt-desc">' + esc(desc) + '</span></button>';
  }
  function feePrice(mode) {
    if (mode === 'single') return fmtKRW(FEE.single);
    return fmtKRW(FEE.package) + ' <span style="font-weight:600;color:var(--ink-3)">/ 4' + (state.lang === 'ko' ? '회' : '') + '</span>';
  }

  function renderQuote() {
    const isErrand = state.service === 'civil' || state.service === 'care';
    const feeOpts =
      optBtn('fee', 'single', t('fee_single_name'), t('fee_single_desc'), fmtKRW(FEE.single), state.feeMode === 'single') +
      optBtn('fee', 'package', t('fee_package_name'), t('fee_package_desc'), fmtKRW(FEE.package), state.feeMode === 'package');

    const reportOpts = ['none', 'photo', 'video', 'both'].map((k) =>
      optBtn('report-opt', k, t('repopt_' + k + '_name'), t('repopt_' + k + '_desc'), REPORT_OPTS[k] === 0 ? t('qc_free') : '+' + fmtKRW(REPORT_OPTS[k]), state.reportOpt === k)
    ).join('');

    const deliveryOpts = ['none', 'parcel', 'quick'].map((k) =>
      optBtn('delivery', k, t('deliv_' + k + '_name'), t('deliv_' + k + '_desc'), DELIVERY[k] === 0 ? t('qc_free') : '+' + fmtKRW(DELIVERY[k]), state.delivery === k)
    ).join('');

    const svcName = t('svc_' + state.service + '_name');

    return '<div style="padding-top:22px">' +
      '<div class="sec-head"><span class="kicker">' + esc(t('quote_kicker')) + '</span><h2 class="h2">' + esc(t('quote_title')) + '</h2><p class="lead">' + esc(t('quote_sub')) + '</p></div>' +
      '<div class="workbench">' +
        '<div class="stack">' +
          '<section class="card"><h3>' + esc(t('quote_fee_title')) + '</h3><p class="hint" style="margin-bottom:10px">' + esc(svcName) + '</p><div class="opt-grid">' + feeOpts + '</div></section>' +
          '<section class="card"><h3>' + esc(t('quote_report_title')) + '</h3><p class="hint" style="margin-bottom:10px">' + esc(t('report_card_brand')) + '</p><div class="opt-grid">' + reportOpts + '</div></section>' +
          '<section class="card"><h3>' + esc(t('quote_delivery_title')) + '</h3>' +
            (isErrand ? '<p class="hint">' + esc(t('quote_errand_delivery_note')) + '</p>' : '<div class="opt-grid" style="margin-top:10px">' + deliveryOpts + '</div>') +
          '</section>' +
          '<section class="card"><h3>' + esc(t('quote_rate_title')) + '</h3>' +
            '<div class="rate-row" style="margin-top:10px">' +
              '<span style="font-size:18px;font-weight:800">₩</span>' +
              '<input class="input" id="rateInput" type="text" inputmode="numeric" data-model="rate" value="' + esc(state.rate) + '" aria-label="' + esc(t('quote_rate_title')) + '">' +
              '<span style="font-size:18px;font-weight:800">= $1</span>' +
              '<button type="button" class="btn btn-ghost btn-sm" data-action="rate-reset">' + esc(t('quote_rate_reset')) + '</button>' +
            '</div>' +
            '<p class="hint" style="margin-top:8px">' + esc(t('quote_rate_hint')) + '</p>' +
          '</section>' +
          '<p class="disclaimer" style="margin-top:0">' + esc(t('quote_disclaimer')) + '</p>' +
        '</div>' +
        '<aside class="aside-sticky">' + quoteCardHtml({ id: 'quoteCard', quote: true }) + '</aside>' +
      '</div></div>';
  }

  /* ── 패널: 시차(time) ─────────────────── */
  function renderTime() {
    const c = CITIES[state.city];
    const chips = CITY_KEYS.map((k) => '<button type="button" class="city-chip" data-action="city" data-city="' + k + '" aria-pressed="' + (k === state.city) + '">' +
      CITIES[k].flag + ' ' + esc(L(CITIES[k].short)) + '</button>').join('');

    const rows = CITY_KEYS.map((k) => {
      const ct = CITIES[k];
      return '<tr class="' + (k === state.city ? 'is-sel' : '') + '" data-cityrow="' + k + '">' +
        '<td class="zt-city">' + ct.flag + ' ' + esc(L(ct.name)) + '</td>' +
        '<td class="zt-now" id="ztNow-' + k + '">–</td>' +
        '<td class="zt-win" id="ztWin-' + k + '">–</td>' +
      '</tr>';
    }).join('');

    return '<div style="padding-top:22px" id="timePanel">' +
      '<div class="sec-head"><span class="kicker">' + esc(t('time_kicker')) + '</span><h2 class="h2">' + esc(t('time_title')) + '</h2><p class="lead">' + esc(t('time_sub')) + '</p></div>' +
      '<div class="citybar" role="group">' + chips + '</div>' +
      '<div class="clocks">' +
        '<div class="clock"><div class="clock-label">🕰 ' + esc(t('time_your')) + ' · ' + c.flag + ' ' + esc(L(c.name)) + '</div>' +
          '<div class="clock-time" id="clkCityTime">--:--</div><div class="clock-date" id="clkCityDate"></div>' +
          '<div class="clock-date" id="clkWindow" style="color:#b63a26;font-weight:700;margin-top:8px"></div></div>' +
        '<div class="clock is-korea"><div class="clock-label">🇰🇷 ' + esc(t('time_korea')) + '</div>' +
          '<div class="clock-time" id="clkKoreaTime">--:--</div><div class="clock-date" id="clkKoreaDate"></div>' +
          '<div class="clock-date" style="margin-top:8px">10:00 – 16:00</div></div>' +
      '</div>' +
      '<div class="status" id="tStatus"></div>' +
      '<section class="card daystrip-card">' +
        '<h3>' + esc(t('time_daystrip_title')) + '</h3>' +
        '<div class="strip-wrap"><div class="strip"><div class="strip-band" title="10:00–16:00"></div><div class="strip-now" id="stripNow" style="left:0%"></div></div>' +
        '<div class="strip-labels"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>' +
        '<div class="strip-legend"><span><i style="background:#e86248"></i>' + esc(t('time_legend_window')) + '</span><span><i style="background:#241c16"></i>' + esc(t('time_legend_now')) + '</span></div></div>' +
      '</section>' +
      '<section class="card">' +
        '<h3>' + esc(t('time_table_title')) + '</h3>' +
        '<div style="overflow-x:auto"><table class="ztable"><thead><tr><th>' + esc(t('time_col_city')) + '</th><th>' + esc(t('time_col_now')) + '</th><th>' + esc(t('time_col_window')) + '</th></tr></thead><tbody id="ztBody">' + rows + '</tbody></table></div>' +
        '<button type="button" class="btn btn-primary" style="margin-top:14px;width:100%" data-action="tab" data-tab="build">' + esc(t('time_cta')) + '</button>' +
      '</section>' +
    '</div>';
  }

  function updateClocks() {
    const panel = $('timePanel');
    if (!panel) return;
    const now = Date.now();
    const lang = state.lang;
    const c = CITIES[state.city];
    const set = (id, val) => { const el = $(id); if (el) el.textContent = val; };
    set('clkCityTime', fmtTime(now, c.tz, lang));
    set('clkCityDate', fmtDate(now, c.tz, lang));
    set('clkKoreaTime', fmtTime(now, 'Asia/Seoul', lang));
    set('clkKoreaDate', fmtDate(now, 'Asia/Seoul', lang));

    const w = visitWindow(now);
    set('clkWindow', t('time_window_math', { city: L(c.name), start: fmtTime(w.startMs, c.tz, lang), end: fmtTime(w.endMs, c.tz, lang) }));

    const st = $('tStatus');
    if (st) {
      if (w.status === 'in') {
        st.className = 'status is-open';
        st.innerHTML = '<span class="st-ico" aria-hidden="true">✅</span><span>' + esc(t('time_status_in')) + '<span class="status-sub">' + esc(t('time_status_in_sub')) + '</span></span>';
      } else if (w.status === 'before') {
        const d = hm(w.remain);
        st.className = 'status is-wait';
        st.innerHTML = '<span class="st-ico" aria-hidden="true">⏳</span><span>' + esc(t('time_status_before', { h: d.h, m: d.m })) + '<span class="status-sub">' + esc(t('time_status_before_sub')) + '</span></span>';
      } else {
        const d = hm(w.remain);
        st.className = 'status is-wait';
        st.innerHTML = '<span class="st-ico" aria-hidden="true">🌙</span><span>' + esc(t('time_status_after', { h: d.h, m: d.m })) + '<span class="status-sub">' + esc(t('time_status_after_sub')) + '</span></span>';
      }
    }
    const sn = $('stripNow');
    if (sn) sn.style.left = (Math.min(1, w.nowMin / 1440) * 100).toFixed(3) + '%';

    CITY_KEYS.forEach((k) => {
      const ct = CITIES[k];
      set('ztNow-' + k, fmtTime(now, ct.tz, lang));
      set('ztWin-' + k, fmtTime(w.startMs, ct.tz, lang) + ' – ' + fmtTime(w.endMs, ct.tz, lang));
    });
  }

  /* ── 패널: 리포트(report) ─────────────── */
  function repToName(key, lang) {
    if (key === 'other') {
      const v = (state.rep.toCustom || '').trim();
      if (v) return v;
      return I18N[lang].to_other || TO.other[lang];
    }
    return TO[key][lang] || TO[key].ko;
  }
  function repItemsText(lang) {
    if (state.rep.itemsEdited) return (state.rep.items || '').trim();
    const savedLang = state.lang;
    // cartText는 state.lang 기준이므로 언어를 맞춰 계산
    const svc = state.service;
    const lines = [];
    ITEMS[svc].forEach((it) => { const q = Number(state.qty[it.id]) || 0; if (q > 0) lines.push((it.name[lang] || it.name.ko) + ' ×' + q); });
    const c = state.custom[svc] || {};
    const nm = (c.name || '').trim();
    if (nm) lines.push(nm + (parseInt(c.amount, 10) > 0 ? ' (₩' + fmtNum(c.amount) + ')' : ''));
    void savedLang;
    return lines.join(', ');
  }
  function repMessage(lang) {
    const custom = (state.rep.note || '').trim();
    if (custom) return custom;
    return (I18N[lang] || I18N.ko)['defmsg_' + state.rep.cond] || '';
  }
  function nextVisitLabel(iso, lang) {
    if (!iso) return '';
    const p = iso.split('-');
    if (p.length !== 3) return iso;
    if (lang === 'ko') return p[0] + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일';
    try {
      const d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12));
      return new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' }).format(d);
    } catch (e) { return iso; }
  }

  function renderReportPreview() {
    const box = $('reportPreview');
    if (!box) return;
    const lang = state.lang;
    const cond = COND[state.rep.cond] || COND.good;
    const items = repItemsText(lang);
    const msg = repMessage(lang);
    const extra = (state.rep.extra || '').trim();
    const nv = nextVisitLabel(state.rep.next, lang);
    const photos = Math.max(0, Math.min(20, Number(state.rep.photos) || 0));
    const today = fmtDate(Date.now(), 'Asia/Seoul', lang);

    let itemChips = '';
    if (items) {
      itemChips = items.split(',').map((s) => s.trim()).filter(Boolean).map((s) => '<span class="rcard-item">' + esc(s) + '</span>').join('');
    } else {
      itemChips = '<span class="rcard-item" style="color:var(--ink-3);font-weight:600">' + esc(t('report_empty_items')) + '</span>';
    }

    box.innerHTML =
      '<div class="rcard">' +
        '<div class="rcard-top">' +
          '<div class="rcard-brand"><span>💌 ' + esc(t('report_card_brand')) + '</span><span>' + esc(today) + '</span></div>' +
          '<div class="rcard-to">' + esc(repToName(state.rep.to, lang)) + '<span class="rcard-cond">' + cond.ico + ' ' + esc(L(cond.name)) + '</span></div>' +
        '</div>' +
        '<div class="rcard-body">' +
          '<div><div class="rcard-sec-label">' + esc(t('report_card_delivered')) + '</div><div class="rcard-items">' + itemChips + '</div></div>' +
          '<div><div class="rcard-sec-label">' + esc(t('report_card_note')) + '</div><p class="rcard-msg">' + esc(msg) + '</p></div>' +
          (extra ? '<div><div class="rcard-sec-label">' + esc(t('report_card_extra')) + '</div><div class="rcard-note">' + esc(extra) + '</div></div>' : '') +
          '<div class="rcard-meta">' +
            (nv ? '<span>📅 ' + esc(t('report_card_next')) + ' · ' + esc(nv) + '</span>' : '') +
            (photos > 0 ? '<span>📷 ' + esc(t('report_card_photos', { n: photos })) + '</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="rcard-foot">' + esc(t('report_card_footer')) + '</div>' +
      '</div>';
  }

  function renderReport() {
    const r = state.rep;
    const toChips = ['mother', 'father', 'grandma', 'grandpa', 'other'].map((k) =>
      '<button type="button" class="pill" data-action="to" data-value="' + k + '" aria-pressed="' + (r.to === k) + '">' + esc(TO[k][state.lang]) + '</button>'
    ).join('');
    const condChips = Object.keys(COND).map((k) =>
      '<button type="button" class="pill" data-action="cond" data-value="' + k + '" aria-pressed="' + (r.cond === k) + '">' + COND[k].ico + ' ' + esc(L(COND[k].name)) + '</button>'
    ).join('');
    const itemsVal = r.itemsEdited ? r.items : repItemsText(state.lang);

    return '<div style="padding-top:22px">' +
      '<div class="sec-head"><span class="kicker">' + esc(t('report_kicker')) + '</span><h2 class="h2">' + esc(t('report_title')) + '</h2><p class="lead">' + esc(t('report_sub')) + '</p></div>' +
      '<div class="report-grid">' +
        '<section class="card stack" aria-label="' + esc(t('report_kicker')) + '">' +
          '<div><div class="field-label" style="margin-bottom:6px">' + esc(t('rep_to')) + '</div><div class="chips-row">' + toChips + '</div>' +
            (r.to === 'other' ? '<input class="input" style="margin-top:8px" type="text" data-model="repToCustom" value="' + esc(r.toCustom) + '" placeholder="' + esc(t('rep_to_custom_ph')) + '" aria-label="' + esc(t('rep_to_custom_ph')) + '">' : '') +
          '</div>' +
          '<div><div class="field-label" style="margin-bottom:6px">' + esc(t('rep_cond')) + '</div><div class="chips-row">' + condChips + '</div></div>' +
          '<div class="form-grid">' +
            '<label class="field span2"><span>' + esc(t('rep_items')) + '</span>' +
              '<textarea class="textarea" data-model="repItems" rows="2" placeholder="' + esc(t('rep_items_ph')) + '">' + esc(itemsVal) + '</textarea>' +
              '<span style="font-weight:600;font-size:11.5px;color:var(--ink-3)">' + esc(t('rep_items_auto')) + '</span></label>' +
            '<label class="field span2"><span>' + esc(t('rep_note')) + '</span>' +
              '<textarea class="textarea" data-model="repNote" rows="2" placeholder="' + esc(t('rep_note_ph')) + '">' + esc(r.note) + '</textarea></label>' +
            '<label class="field span2"><span>' + esc(t('rep_extra')) + '</span>' +
              '<textarea class="textarea" data-model="repExtra" rows="2" placeholder="' + esc(t('rep_extra_ph')) + '">' + esc(r.extra) + '</textarea></label>' +
            '<label class="field"><span>' + esc(t('rep_next')) + '</span>' +
              '<input class="input" type="date" data-model="repNext" value="' + esc(r.next) + '"></label>' +
            '<label class="field"><span>' + esc(t('rep_photos')) + '</span>' +
              '<div style="display:flex;align-items:center;gap:8px"><input class="input" style="flex:1;width:auto" type="number" min="0" max="20" inputmode="numeric" data-model="repPhotos" value="' + esc(r.photos) + '"><span style="font-size:13px;color:var(--ink-3);white-space:nowrap">' + esc(t('rep_photos_unit')) + '</span></div></label>' +
          '</div>' +
          '<div class="report-actions">' +
            '<button type="button" class="btn btn-primary btn-sm" data-action="copy-ko">' + esc(t('report_copy_ko')) + '</button>' +
            '<button type="button" class="btn btn-green btn-sm" data-action="copy-en">' + esc(t('report_copy_en')) + '</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-action="report-sample">' + esc(t('report_sample')) + '</button>' +
          '</div>' +
        '</section>' +
        '<aside class="aside-sticky" aria-label="' + esc(t('report_preview_title')) + '"><div id="reportPreview"></div></aside>' +
      '</div></div>';
  }

  /* ── 리포트 텍스트 ────────────────────── */
  function copyTextKorean() {
    const cond = COND[state.rep.cond] || COND.good;
    const items = repItemsText('ko') || '—';
    const msg = (state.rep.note || '').trim() || I18N.ko['defmsg_' + state.rep.cond];
    const extra = (state.rep.extra || '').trim();
    const nv = nextVisitLabel(state.rep.next, 'ko');
    const photos = Math.max(0, Math.min(20, Number(state.rep.photos) || 0));
    const lines = ['💌 효도컨시어지 안부 리포트', '📅 ' + fmtDate(Date.now(), 'Asia/Seoul', 'ko'), '',
      '👤 받는 분: ' + repToName(state.rep.to, 'ko'),
      '💗 오늘 컨디션: ' + cond.ico + ' ' + cond.name.ko,
      '🎁 전달 품목: ' + items,
      '💬 안부: ' + msg];
    if (extra) lines.push('📝 특이사항: ' + extra);
    if (nv) lines.push('📅 다음 방문: ' + nv);
    if (photos > 0) lines.push('📷 사진 ' + photos + '장 첨부');
    lines.push('', '— 효도컨시어지 · HyoCare');
    return lines.join('\n');
  }
  function copyTextEnglish() {
    const cond = COND[state.rep.cond] || COND.good;
    const items = repItemsText('en') || '—';
    const msg = (state.rep.note || '').trim() || I18N.en['defmsg_' + state.rep.cond];
    const extra = (state.rep.extra || '').trim();
    const nv = nextVisitLabel(state.rep.next, 'en');
    const photos = Math.max(0, Math.min(20, Number(state.rep.photos) || 0));
    const lines = ['💌 HyoCare check-in', '📅 ' + fmtDate(Date.now(), 'Asia/Seoul', 'en'), '',
      '👤 For: ' + repToName(state.rep.to, 'en'),
      "💗 Today's condition: " + cond.ico + ' ' + cond.name.en,
      '🎁 Delivered: ' + items,
      '💬 Note: ' + msg];
    if (extra) lines.push('📝 Things to know: ' + extra);
    if (nv) lines.push('📅 Next visit: ' + nv);
    if (photos > 0) lines.push('📷 ' + photos + ' photo' + (photos === 1 ? '' : 's') + ' attached');
    lines.push('', '— HyoCare · 효도컨시어지');
    return lines.join('\n');
  }

  let toastTimer = null;
  function toast(msg) {
    const el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-on'), 2400);
  }
  function copyToClipboard(text) {
    const done = () => toast(t('toast_copied'));
    const fail = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) done(); else toast(t('toast_copy_fail'));
      } catch (e) { toast(t('toast_copy_fail')); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done).catch(fail);
    } else { fail(); }
  }

  /* ── 패널: 근거(evidence) ─────────────── */
  function renderEvidence() {
    const papers = PAPERS.map((p) =>
      '<article class="paper">' +
        '<div class="paper-no">' + p.no + '</div>' +
        '<div><h3 class="paper-title">' + esc(p.title) + '</h3>' +
        '<p class="paper-meta">' + esc(p.authors) + ' · <em>' + esc(p.journal) + '</em></p>' +
        '<p class="paper-why"><b>' + esc(t('ev_why')) + '.</b> ' + esc(L(p.why)) + '</p>' +
        '<a class="doi-link" href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">DOI ' + esc(p.doi) + ' ↗</a></div>' +
      '</article>'
    ).join('');
    const oss = OSS.map((o) =>
      '<article class="oss"><span class="oss-name">' + esc(o.repo) + '</span><span class="oss-desc">' + esc(L(o.desc)) + '</span>' +
      '<a href="https://github.com/' + esc(o.repo) + '" target="_blank" rel="noopener">' + esc(t('ev_open_gh')) + '</a></article>'
    ).join('');

    return '<div style="padding-top:22px">' +
      '<div class="sec-head"><span class="kicker">' + esc(t('ev_kicker')) + '</span><h2 class="h2">' + esc(t('ev_title')) + '</h2><p class="lead">' + esc(t('ev_sub')) + '</p></div>' +
      '<section style="margin-bottom:18px"><h3 style="margin:0 0 10px;font-size:16px;font-weight:800">' + esc(t('ev_papers_title')) + '</h3><div class="papers">' + papers + '</div></section>' +
      '<section><h3 style="margin:0 0 10px;font-size:16px;font-weight:800">' + esc(t('ev_oss_title')) + '</h3>' +
        '<div class="oss-grid">' + oss + '</div>' +
        '<p class="hint" style="margin-top:10px;font-size:12.5px;color:var(--ink-3)">' + esc(t('ev_oss_note')) + '</p></section>' +
      '<p class="disclaimer">' + esc(t('ev_disclaimer')) + '</p>' +
    '</div>';
  }

  /* ── 메인 렌더 ────────────────────────── */
  const appEl = $('app');
  function renderPanel() {
    switch (state.tab) {
      case 'quote': return renderQuote();
      case 'time': return renderTime();
      case 'report': return renderReport();
      case 'evidence': return renderEvidence();
      default: return renderBuild();
    }
  }
  function render() {
    document.documentElement.lang = state.lang;
    document.title = t('doc_title');
    appEl.innerHTML = renderTopbar() + renderTabs() +
      '<main class="shell"><section class="panel" id="panel" role="tabpanel" aria-labelledby="tab-' + state.tab + '">' + renderPanel() + '</section></main>' +
      renderFooter() + '<div class="toast" id="toast" role="status" aria-live="polite"></div>';
    if (state.tab === 'report') renderReportPreview();
    if (state.tab === 'time') updateClocks();
    updateLive();
    save();
  }

  function updateLive() {
    const tt = totals();
    const setAll = (bind, val) => {
      document.querySelectorAll('[data-bind="' + bind + '"]').forEach((el) => { el.textContent = val; });
    };
    setAll('product', fmtKRW(tt.product));
    setAll('fee', fmtKRW(tt.fee));
    setAll('report', tt.rep > 0 ? fmtKRW(tt.rep) : t('qc_free'));
    setAll('delivery', tt.deliv > 0 ? fmtKRW(tt.deliv) : t('qc_free'));
    setAll('totalKrw', fmtKRW(tt.total));
    setAll('totalUsd', fmtUSD(tt.usd));
    setAll('rateNote', t('qc_rate_note', { rate: fmtNum(tt.rate) }));
    setAll('feeTag', t('qc_tag_' + state.feeMode));
    setAll('count', tt.count > 0 ? '(' + tt.count + ')' : '');
    document.querySelectorAll('[data-show="empty"]').forEach((el) => { el.style.display = tt.count === 0 ? '' : 'none'; });
    document.querySelectorAll('[data-show="package"]').forEach((el) => { el.style.display = state.feeMode === 'package' ? '' : 'none'; });
  }
  // 견적 카드 태그 문구 (data-bind=feeTag에서 쓰는 키 보강)
  I18N.ko.qc_tag_single = '건당 1회'; I18N.ko.qc_tag_package = '패키지 · 월 4회';
  I18N.en.qc_tag_single = 'Per visit'; I18N.en.qc_tag_package = 'Package · 4 visits/mo';

  function renderItemsOnly() {
    const box = $('itemsList');
    if (box) box.innerHTML = itemsHtml();
    updateLive();
    save();
  }

  /* ── 이벤트 ───────────────────────────── */
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const a = el.dataset.action;

    if (a === 'lang') {
      const l = el.dataset.lang;
      if (l !== state.lang && I18N[l]) { state.lang = l; render(); }
      return;
    }
    if (a === 'tab') {
      const tab = el.dataset.tab;
      if (!tab) return;
      state.tab = tab;
      try { history.replaceState(null, '', tab === 'build' ? location.pathname + location.search : '#' + tab); } catch (err) {}
      render();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (a === 'scroll-svc') {
      const s = $('svcSection');
      if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (a === 'service') {
      state.service = el.dataset.service;
      render();
      return;
    }
    if (a === 'inc' || a === 'dec') {
      const id = el.dataset.id;
      const cur = Number(state.qty[id]) || 0;
      state.qty[id] = a === 'inc' ? cur + 1 : Math.max(0, cur - 1);
      if (state.qty[id] === 0) delete state.qty[id];
      renderItemsOnly();
      return;
    }
    if (a === 'fee') { state.feeMode = el.dataset.value; render(); return; }
    if (a === 'report-opt') { state.reportOpt = el.dataset.value; render(); return; }
    if (a === 'delivery') { state.delivery = el.dataset.value; render(); return; }
    if (a === 'rate-reset') { state.rate = RATE_DEFAULT; render(); return; }
    if (a === 'city') { state.city = el.dataset.city; render(); return; }
    if (a === 'to') { state.rep.to = el.dataset.value; render(); return; }
    if (a === 'cond') { state.rep.cond = el.dataset.value; render(); return; }
    if (a === 'copy-ko') { copyToClipboard(copyTextKorean()); return; }
    if (a === 'copy-en') { copyToClipboard(copyTextEnglish()); return; }
    if (a === 'report-sample') {
      const en = state.lang === 'en';
      state.rep.to = 'mother'; state.rep.cond = 'good';
      state.rep.itemsEdited = true;
      state.rep.items = en ? 'Seasonal fruit box ×1, Red ginseng & supplement set ×1' : '제철 과일 세트 ×1, 홍삼·영양제 세트 ×1';
      state.rep.note = '';
      state.rep.extra = en ? 'Doctor appointment next Tuesday at 10:00 — please call to confirm' : '다음 주 화요일 오전 10시 병원 예약 확인 필요';
      state.rep.next = '2027-01-08';
      state.rep.photos = 4;
      render();
      toast(t('toast_sample'));
      return;
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    const m = el.dataset && el.dataset.model;
    if (!m) return;
    switch (m) {
      case 'customName': state.custom[state.service].name = el.value; save(); break;
      case 'customAmount': state.custom[state.service].amount = el.value.replace(/[^\d]/g, ''); if (el.value !== state.custom[state.service].amount) el.value = state.custom[state.service].amount; save(); updateLive(); break;
      case 'rate': state.rate = el.value.replace(/[^\d]/g, ''); if (el.value !== state.rate) el.value = state.rate; save(); updateLive(); break;
      case 'repToCustom': state.rep.toCustom = el.value; save(); renderReportPreview(); break;
      case 'repItems': state.rep.items = el.value; state.rep.itemsEdited = true; save(); renderReportPreview(); break;
      case 'repNote': state.rep.note = el.value; save(); renderReportPreview(); break;
      case 'repExtra': state.rep.extra = el.value; save(); renderReportPreview(); break;
      case 'repNext': state.rep.next = el.value; save(); renderReportPreview(); break;
      case 'repPhotos': state.rep.photos = el.value === '' ? 0 : Math.max(0, Math.min(20, parseInt(el.value, 10) || 0)); save(); renderReportPreview(); break;
    }
  });

  // 시계 1초 갱신
  setInterval(() => { if ($('timePanel')) updateClocks(); }, 1000);

  render();
})();
