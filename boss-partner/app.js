(() => {
  const STORAGE_KEY = 'boss_partner_v1';

  const DEFAULT_DATA = () => ({
    store: {
      id: 'mine',
      name: '하우스온 홈케어',
      category: '인테리어/시공',
      region: '군포2동 · 산본',
      intro: '베란다 결로·곰팡이 제거부터 천연 일라이트 코팅까지 한 번에 해결합니다.',
      phone: '010-3001-4507',
      hours: '매일 08:30 ~ 20:00',
      offer: '베란다 곰팡이 제거 + 일라이트 코팅',
      benefit: '당일 방문 무료 견적 + 3만 원 할인'
    },
    metrics: {
      views: 3120,
      inquiries: 48,
      couponDownloads: 124,
      visits: 37
    },
    coupons: [
      { id: 'c1', storeId: 'mine', code: 'BOSS-101', title: '첫 방문 무료 진단 + 3만원 할인', discount: '30,000원', quota: 50, used: 14, condition: '사전 예약 시 적용' },
      { id: 'c2', storeId: 'mine', code: 'BOSS-204', title: '이웃 소개 추가 케어 서비스', discount: '항균 코팅 1회', quota: 30, used: 6, condition: '지인 추천 시' }
    ],
    reservations: [
      { id: 'r1', storeId: 'mine', storeName: '하우스온 홈케어', customer: '박지훈', phone: '010-4821-1102', time: '내일 오후 2시', memo: '베란다 창가 곰팡이 견적 요청', status: '확정' },
      { id: 'r2', storeId: 'mine', storeName: '하우스온 홈케어', customer: '김서연', phone: '010-9134-5520', time: '이번 주 토요일 오전 11시', memo: '거실 확장부 결로 상담', status: '대기' }
    ],
    myCoupons: [
      { id: 'mc1', storeName: '하우스온 홈케어', title: '첫 방문 무료 진단 + 3만원 할인', discount: '30,000원', code: 'BOSS-101', used: false }
    ],
    activities: [
      { text: '쿠폰 BOSS-101 현장 사용 완료 (방문 확정 +1)', time: '방금 전' },
      { text: '당근 동네소식 AI 홍보 콘텐츠 조회 +180회', time: '1시간 전' },
      { text: '박지훈님 방문 예약 확정 (내일 오후 2시)', time: '3시간 전' }
    ],
    sampleStores: [
      { id: 's1', name: '산본 수제돈까스 본점', category: '식당', region: '산본 중심상가', intro: '국내산 생등심으로 매일 아침 두드려 튀기는 바삭한 돈까스.', phone: '031-391-0021', hours: '11:00 ~ 21:00', benefit: '음료 1캔 무료 쿠폰', couponCode: 'FOOD-11' },
      { id: 's2', name: '로스터리 91플러스', category: '카페', region: '군포역 2번 출구', intro: '직접 볶은 스페셜티 원두와 수제 크로플이 맛있는 동네 카페.', phone: '031-392-8840', hours: '08:00 ~ 22:00', benefit: '아메리카노 1,000원 할인', couponCode: 'CAFE-91' },
      { id: 's3', name: '헤어아뜰리에 봄', category: '미용실', region: '금정역 먹자골목', intro: '두피 손상 최소화 프리미엄 열펌 & 1:1 맞춤 컷 전문.', phone: '031-452-7731', hours: '10:00 ~ 20:30', benefit: '첫 방문 펌·염색 20% 할인', couponCode: 'HAIR-20' },
      { id: 's4', name: '당동 바른국밥', category: '식당', region: '당동 우체국 사거리', intro: '24시간 푹 고아낸 진한 사골 육수와 푸짐한 수육국밥.', phone: '031-395-1920', hours: '07:00 ~ 22:00', benefit: '포장 2인분 시 만두 서비스', couponCode: 'SOUP-24' },
      { id: 's5', name: '입시 마인드코치', category: '학원', region: '군포 · 평촌', intro: '내신·수능 학습 루틴과 실전 멘탈을 함께 잡는 1:1 코칭.', phone: '010-3001-4507', hours: '14:00 ~ 22:00', benefit: '학습 진단 상담 1회 무료', couponCode: 'STUDY-1' }
    ]
  });

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_DATA();
      const parsed = JSON.parse(raw);
      return Object.assign(DEFAULT_DATA(), parsed);
    } catch {
      return DEFAULT_DATA();
    }
  }

  let state = loadState();
  let currentMode = 'owner';
  let currentOwnerTab = 'dashboard';
  let currentCustomerTab = 'explore';
  let currentChannel = 'insta';
  let promoPhotoImg = null;
  let generatedCopy = {};
  let activeModalStore = null;

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.remove('is-hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('is-hidden'), 2400);
  }

  function formatNum(n) {
    return Number(n || 0).toLocaleString('ko-KR');
  }

  function escapeHtml(s) {
    return String(s || '').replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  // MODE & TAB SWITCHING
  function setMode(mode) {
    currentMode = mode;
    document.querySelectorAll('.mode-btn').forEach((b) => {
      const on = b.dataset.mode === mode;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
    document.getElementById('ownerNav').classList.toggle('is-hidden', mode !== 'owner');
    document.getElementById('customerNav').classList.toggle('is-hidden', mode !== 'customer');
    renderPanels();
  }

  function setOwnerTab(tab) {
    currentOwnerTab = tab;
    document.querySelectorAll('#ownerNav .nav-pill').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    renderPanels();
  }

  function setCustomerTab(ctab) {
    currentCustomerTab = ctab;
    document.querySelectorAll('#customerNav .nav-pill').forEach((b) => b.classList.toggle('is-active', b.dataset.ctab === ctab));
    renderPanels();
  }

  function renderPanels() {
    document.querySelectorAll('.panel').forEach((p) => p.classList.add('is-hidden'));
    if (currentMode === 'owner') {
      document.getElementById(`tab-${currentOwnerTab}`).classList.remove('is-hidden');
      if (currentOwnerTab === 'dashboard') renderDashboard();
      if (currentOwnerTab === 'promo') renderPromoDefaults();
      if (currentOwnerTab === 'coupons') renderOwnerCouponsAndRes();
      if (currentOwnerTab === 'store') renderStoreForm();
    } else {
      document.getElementById(`ctab-${currentCustomerTab}`).classList.remove('is-hidden');
      if (currentCustomerTab === 'explore') renderCustomerExplore();
      if (currentCustomerTab === 'mybox') renderCustomerBox();
    }
  }

  // OWNER: DASHBOARD
  function renderDashboard() {
    document.getElementById('dashStoreName').textContent = `${state.store.name} 성과 리포트`;
    document.getElementById('storeSubtitle').textContent = `${state.store.region} · ${state.store.category}`;

    const m = state.metrics;
    const visitRate = m.views > 0 ? ((m.visits / m.views) * 100).toFixed(2) : '0.00';
    document.getElementById('funnelRateChip').textContent = `방문 전환 ${visitRate}%`;

    const kpis = [
      { label: '홍보 콘텐츠 조회', val: `${formatNum(m.views)}회`, delta: '이번 달 누적' },
      { label: '전화 · 예약 문의', val: `${formatNum(m.inquiries)}건`, delta: `조회 대비 ${((m.inquiries / Math.max(1, m.views)) * 100).toFixed(1)}%` },
      { label: '쿠폰 다운로드', val: `${formatNum(m.couponDownloads)}건`, delta: '손님 저장 수' },
      { label: '쿠폰 사용 · 방문 확정', val: `${formatNum(m.visits)}명`, delta: `발급 대비 ${((m.visits / Math.max(1, m.couponDownloads)) * 100).toFixed(1)}%` }
    ];
    document.getElementById('kpiGrid').innerHTML = kpis.map((k) => `
      <div class="kpi-card">
        <div class="kpi-label">${k.label}</div>
        <div class="kpi-val">${k.val}</div>
        <div class="kpi-delta">${k.delta}</div>
      </div>
    `).join('');

    const funnelSteps = [
      { name: '1. 홍보 조회', val: m.views, pct: 100 },
      { name: '2. 쿠폰 다운로드', val: m.couponDownloads, pct: Math.min(100, Math.max(12, Math.round((m.couponDownloads / Math.max(1, m.views)) * 600))) },
      { name: '3. 전화·예약 문의', val: m.inquiries, pct: Math.min(100, Math.max(8, Math.round((m.inquiries / Math.max(1, m.views)) * 600))) },
      { name: '4. 실제 방문 완료', val: m.visits, pct: Math.min(100, Math.max(6, Math.round((m.visits / Math.max(1, m.views)) * 600))) }
    ];
    document.getElementById('funnelBox').innerHTML = funnelSteps.map((s) => `
      <div class="funnel-row">
        <div class="funnel-meta"><span>${s.name}</span><span>${formatNum(s.val)}</span></div>
        <div class="funnel-track"><div class="funnel-fill" style="width:${s.pct}%"></div></div>
      </div>
    `).join('');

    renderRoi();

    document.getElementById('activityList').innerHTML = state.activities.slice(0, 6).map((a) => `
      <li><span>${escapeHtml(a.text)}</span><span class="activity-time">${escapeHtml(a.time)}</span></li>
    `).join('');
  }

  function renderRoi() {
    const plan = Number(document.getElementById('roiPlan').value || 0);
    const ticket = Math.max(1000, Number(document.getElementById('roiTicket').value || 35000));
    const margin = Math.min(95, Math.max(5, Number(document.getElementById('roiMargin').value || 40))) / 100;
    const profitPerVisit = Math.round(ticket * margin);
    const breakeven = plan === 0 ? 0 : Math.ceil(plan / Math.max(1, profitPerVisit));
    const estRevenue = state.metrics.visits * ticket;
    const estProfit = state.metrics.visits * profitPerVisit - plan;

    const chip = document.getElementById('roiStatusChip');
    chip.textContent = estProfit >= 0 ? '흑자 구간' : '손익분기 도전';
    chip.className = estProfit >= 0 ? 'chip chip-green' : 'chip';

    document.getElementById('roiResult').innerHTML = `
      <div>• 손님 1명당 예상 순수익: <strong>${formatNum(profitPerVisit)}원</strong></div>
      <div>• 월 구독료 본전(손익분기): <strong>${breakeven}명</strong>만 방문하면 본전입니다.</div>
      <div>• 현재 방문 ${formatNum(state.metrics.visits)}명 기준 예상 매출 <strong>${formatNum(estRevenue)}원</strong> (구독료 제외 순이익 ${estProfit >= 0 ? '+' : ''}${formatNum(estProfit)}원)</div>
    `;
  }

  // OWNER: AI PROMO STUDIO
  function renderPromoDefaults() {
    const s = state.store;
    if (!document.getElementById('pName').value) {
      document.getElementById('pName').value = s.name;
      document.getElementById('pCategory').value = s.category;
      document.getElementById('pRegion').value = s.region;
      document.getElementById('pOffer').value = s.offer;
      document.getElementById('pBenefit').value = s.benefit;
    }
    buildPromoContent();
  }

  function buildPromoContent() {
    const name = document.getElementById('pName').value.trim() || state.store.name;
    const cat = document.getElementById('pCategory').value;
    const region = document.getElementById('pRegion').value.trim() || state.store.region;
    const offer = document.getElementById('pOffer').value.trim() || state.store.offer;
    const benefit = document.getElementById('pBenefit').value.trim() || state.store.benefit;
    const tagRegion = region.replace(/\s+/g, '');

    generatedCopy = {
      insta: `[${region} ${cat}] ${name}\n\n요즘 ${region}에서 제일 많이 찾는 ${offer}!\n지금 방문하시는 분께만 [${benefit}] 혜택을 드립니다.\n\n📍 위치: ${region}\n📞 문의/예약: ${state.store.phone}\n⏰ 영업시간: ${state.store.hours}\n\n#${tagRegion} #${name.replace(/\s+/g, '')} #${cat.replace(/\//g, '')} #동네맛집 #할인쿠폰 #방문혜택`,
      daangn: `${region} 이웃님들 안녕하세요! ${name}입니다 😊\n\n혹시 ${offer} 알아보고 계셨나요?\n동네 이웃님들 부담 줄여드리려고 이번 주 특별 혜택 준비했습니다.\n\n✅ 혜택: ${benefit}\n✅ 영업시간: ${state.store.hours}\n✅ 문의: ${state.store.phone}\n\n방문 전에 쿠폰 받아두시면 바로 적용해 드려요!`,
      blog: `제목: [${region}] ${name} 방문 전 필수 체크! (${benefit} 안내)\n\n안녕하세요. ${region}에서 ${cat} 업종을 운영 중인 ${name}입니다.\n\n1. 왜 ${name}인가요?\n저희는 ${offer}에 집중해 처음 오시는 분도 만족하실 수 있게 꼼꼼히 준비합니다.\n\n2. 이번 달 특별 이벤트\n사장님 매출파트너 쿠폰을 제시하시면 [${benefit}] 혜택을 바로 적용받으실 수 있습니다.\n\n3. 예약 및 위치 안내\n- 지역: ${region}\n- 전화: ${state.store.phone}\n- 운영시간: ${state.store.hours}`,
      shorts: `[15초 숏폼 대본]\n\n(0~3초 · 화면: 매장 대표 컷 + 굵은 자막)\n"${region} 사시는 분들, 아직도 비싸게 하세요?"\n\n(3~10초 · 화면: ${offer} 실제 모습)\n"${name}에서는 ${offer} 진행 시 지금 [${benefit}] 바로 적용됩니다."\n\n(10~15초 · 화면: 쿠폰 사용 방법 + 전화번호)\n"프로필 링크에서 쿠폰 받고 편하게 예약하세요!"`
    };

    updateChannelBox();
    drawPoster(name, cat, region, offer, benefit);
  }

  function updateChannelBox() {
    document.getElementById('promoCopyBox').value = generatedCopy[currentChannel] || '';
  }

  function drawPoster(name, cat, region, offer, benefit) {
    const canvas = document.getElementById('posterCanvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    if (promoPhotoImg) {
      ctx.save();
      ctx.globalAlpha = 0.28;
      const ratio = Math.max(W / promoPhotoImg.width, H / promoPhotoImg.height);
      const nw = promoPhotoImg.width * ratio;
      const nh = promoPhotoImg.height * ratio;
      ctx.drawImage(promoPhotoImg, (W - nw) / 2, (H - nh) / 2, nw, nh);
      ctx.restore();
    }

    // Region badge
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    roundRect(ctx, 42, 48, 220, 40, 20);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`📍 ${region} · ${cat}`, 60, 74);

    // Store Name
    ctx.font = '800 42px sans-serif';
    wrapText(ctx, name, 42, 152, W - 84, 52);

    // Offer
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 22px sans-serif';
    wrapText(ctx, offer, 42, 260, W - 84, 32);

    // Highlight Benefit Box
    ctx.fillStyle = '#facc15';
    roundRect(ctx, 42, 370, W - 84, 150, 20);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('SPECIAL BENEFIT', 66, 406);
    ctx.font = '800 28px sans-serif';
    wrapText(ctx, benefit, 66, 452, W - 132, 36);

    // Footer info
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(`📞 문의·예약  ${state.store.phone}`, 42, 592);
    ctx.fillText(`⏰ 영업시간   ${state.store.hours}`, 42, 624);
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapText(ctx, text, x, y, maxW, lineH) {
    const chars = String(text).split('');
    let line = '';
    let cy = y;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, cy);
        line = chars[i];
        cy += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, cy);
  }

  // OWNER: COUPONS & RESERVATIONS
  function renderOwnerCouponsAndRes() {
    document.getElementById('ownerCouponList').innerHTML = state.coupons.map((c) => `
      <div class="coupon-item">
        <div class="item-top">
          <strong>${escapeHtml(c.title)}</strong>
          <span class="code-pill">${escapeHtml(c.code)}</span>
        </div>
        <div class="muted" style="margin:0">혜택: ${escapeHtml(c.discount)} · 사용 ${c.used}/${c.quota}장 · ${escapeHtml(c.condition)}</div>
      </div>
    `).join('') || '<p class="muted">발행된 쿠폰이 없습니다.</p>';

    document.getElementById('resCountChip').textContent = `${state.reservations.length}건`;
    document.getElementById('ownerReservationList').innerHTML = state.reservations.map((r) => `
      <div class="res-item">
        <div class="item-top">
          <strong>${escapeHtml(r.customer)} · ${escapeHtml(r.phone)}</strong>
          <span class="chip ${r.status === '방문완료' ? 'chip-green' : ''}">${escapeHtml(r.status)}</span>
        </div>
        <div class="muted" style="margin:0">희망: ${escapeHtml(r.time)} · ${escapeHtml(r.memo || '일반 문의')}</div>
        <div class="row-actions" style="margin-top:4px">
          <button type="button" class="btn-ghost btn-sm" data-res-id="${r.id}" data-next="확정">예약 확정</button>
          <button type="button" class="btn-secondary btn-sm" data-res-id="${r.id}" data-next="방문완료">방문 완료(+1)</button>
        </div>
      </div>
    `).join('') || '<p class="muted">접수된 예약이 없습니다.</p>';
  }

  // OWNER: STORE FORM
  function renderStoreForm() {
    const s = state.store;
    document.getElementById('sName').value = s.name;
    document.getElementById('sCategory').value = s.category;
    document.getElementById('sRegion').value = s.region;
    document.getElementById('sIntro').value = s.intro;
    document.getElementById('sPhone').value = s.phone;
    document.getElementById('sHours').value = s.hours;
  }

  // CUSTOMER: EXPLORE & MY BOX
  function renderCustomerExplore() {
    const q = (document.getElementById('cSearch').value || '').trim().toLowerCase();
    const activeCat = document.querySelector('#cFilterChips .f-chip.is-active')?.dataset.cat || '전체';

    const mine = {
      id: 'mine',
      name: state.store.name,
      category: state.store.category,
      region: state.store.region,
      intro: state.store.intro,
      phone: state.store.phone,
      hours: state.store.hours,
      benefit: state.coupons[0]?.title || state.store.benefit,
      isMine: true
    };
    const all = [mine, ...state.sampleStores].filter((st) => {
      const catOk = activeCat === '전체' || st.category === activeCat;
      const qOk = !q || [st.name, st.region, st.category, st.intro, st.benefit].some((v) => String(v).toLowerCase().includes(q));
      return catOk && qOk;
    });

    document.getElementById('cStoreCountChip').textContent = `${all.length}곳`;
    document.getElementById('customerStoreGrid').innerHTML = all.map((st) => `
      <article class="store-card ${st.isMine ? 'is-mine' : ''}">
        <div class="item-top">
          <span class="chip">${escapeHtml(st.category)}</span>
          <span class="muted" style="margin:0;font-size:12px">📍 ${escapeHtml(st.region)}</span>
        </div>
        <h3>${escapeHtml(st.name)} ${st.isMine ? '<span class="chip chip-green">내 매장</span>' : ''}</h3>
        <p class="muted" style="margin:0">${escapeHtml(st.intro)}</p>
        <div class="store-benefit">🎟️ ${escapeHtml(st.benefit)}</div>
        <button type="button" class="btn-primary btn-sm" data-open-store="${st.id}">쿠폰 받기 · 예약하기</button>
      </article>
    `).join('') || '<p class="muted">검색 조건에 맞는 매장이 없습니다.</p>';
  }

  function renderCustomerBox() {
    document.getElementById('myCouponCount').textContent = `${state.myCoupons.length}장`;
    document.getElementById('myCouponList').innerHTML = state.myCoupons.map((mc) => `
      <div class="coupon-item">
        <div class="item-top">
          <strong>${escapeHtml(mc.storeName)}</strong>
          <span class="code-pill">${escapeHtml(mc.code)}</span>
        </div>
        <div>${escapeHtml(mc.title)} (${escapeHtml(mc.discount)})</div>
        <div class="row-actions" style="margin-top:4px">
          <button type="button" class="btn-secondary btn-sm" data-copy-code="${escapeHtml(mc.code)}">코드 복사</button>
          <span class="chip ${mc.used ? 'chip-green' : ''}">${mc.used ? '사용 완료' : '사용 가능'}</span>
        </div>
      </div>
    `).join('') || '<p class="muted">받은 쿠폰이 없습니다.</p>';

    document.getElementById('myResCount').textContent = `${state.reservations.length}건`;
    document.getElementById('myResList').innerHTML = state.reservations.map((r) => `
      <div class="res-item">
        <div class="item-top">
          <strong>${escapeHtml(r.storeName)}</strong>
          <span class="chip">${escapeHtml(r.status)}</span>
        </div>
        <div class="muted" style="margin:0">${escapeHtml(r.time)} · ${escapeHtml(r.customer)}</div>
      </div>
    `).join('') || '<p class="muted">예약 내역이 없습니다.</p>';
  }

  function openStoreModal(storeId) {
    const st = storeId === 'mine'
      ? { ...state.store, id: 'mine', isMine: true }
      : state.sampleStores.find((x) => x.id === storeId);
    if (!st) return;
    activeModalStore = st;

    document.getElementById('modalCat').textContent = `${st.category} · ${st.region}`;
    document.getElementById('modalTitle').textContent = st.name;
    document.getElementById('modalIntro').textContent = st.intro;
    document.getElementById('modalMeta').innerHTML = `📞 ${escapeHtml(st.phone)} &nbsp;|&nbsp; ⏰ ${escapeHtml(st.hours)}`;
    document.getElementById('modalCallLink').href = `tel:${st.phone.replace(/[^0-9]/g, '')}`;

    const coupons = st.id === 'mine'
      ? state.coupons
      : [{ id: st.id, title: st.benefit, discount: '매장 할인', code: st.couponCode }];

    document.getElementById('modalCoupons').innerHTML = coupons.map((c) => `
      <div class="coupon-item" style="margin-bottom:8px">
        <div class="item-top">
          <strong>${escapeHtml(c.title)}</strong>
          <button type="button" class="btn-primary btn-sm" data-grab-coupon="${escapeHtml(c.code)}" data-grab-title="${escapeHtml(c.title)}" data-grab-disc="${escapeHtml(c.discount)}">쿠폰 받기</button>
        </div>
      </div>
    `).join('');

    document.getElementById('storeModal').classList.remove('is-hidden');
  }

  // EVENT BINDINGS
  document.querySelectorAll('.mode-btn').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  document.querySelectorAll('#ownerNav .nav-pill').forEach((b) => b.addEventListener('click', () => setOwnerTab(b.dataset.tab)));
  document.querySelectorAll('#customerNav .nav-pill').forEach((b) => b.addEventListener('click', () => setCustomerTab(b.dataset.ctab)));
  document.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => setOwnerTab(b.dataset.jump)));

  ['roiPlan', 'roiTicket', 'roiMargin'].forEach((id) => {
    document.getElementById(id).addEventListener('input', renderRoi);
    document.getElementById(id).addEventListener('change', renderRoi);
  });

  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    state = DEFAULT_DATA();
    saveState();
    renderDashboard();
    showToast('초기 샘플 데이터로 복원했습니다.');
  });

  document.getElementById('promoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    buildPromoContent();
    showToast('5종 AI 홍보 콘텐츠를 생성했습니다!');
  });

  document.getElementById('pPhoto').addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        promoPhotoImg = img;
        buildPromoContent();
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  document.querySelectorAll('#channelTabs .ch-btn').forEach((b) => {
    b.addEventListener('click', () => {
      currentChannel = b.dataset.ch;
      document.querySelectorAll('#channelTabs .ch-btn').forEach((x) => x.classList.toggle('is-active', x === b));
      updateChannelBox();
    });
  });

  document.getElementById('copyPromoBtn').addEventListener('click', async () => {
    const text = document.getElementById('promoCopyBox').value;
    try { await navigator.clipboard.writeText(text); } catch {}
    showToast('홍보 문구를 복사했습니다!');
  });

  document.getElementById('publishPromoBtn').addEventListener('click', () => {
    state.metrics.views += 250;
    state.activities.unshift({ text: `${currentChannel.toUpperCase()} 홍보 게시 완료 (조회수 +250회)`, time: '방금 전' });
    saveState();
    showToast('홍보 게시 반영! 대시보드 조회수가 +250 올라갔습니다.');
  });

  document.getElementById('downloadPosterBtn').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `매출파트너_포스터_${Date.now()}.png`;
    link.href = document.getElementById('posterCanvas').toDataURL('image/png');
    link.click();
    showToast('이벤트 포스터 PNG를 저장했습니다.');
  });

  document.getElementById('couponForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = `BOSS-${Math.floor(300 + Math.random() * 699)}`;
    const c = {
      id: `c_${Date.now()}`,
      storeId: 'mine',
      code,
      title: document.getElementById('cTitle').value.trim(),
      discount: document.getElementById('cDiscount').value.trim(),
      quota: Number(document.getElementById('cQuota').value || 50),
      used: 0,
      condition: document.getElementById('cCondition').value.trim() || '제한 없음'
    };
    state.coupons.unshift(c);
    state.activities.unshift({ text: `새 쿠폰 [${c.title}] (${c.code}) 발행`, time: '방금 전' });
    saveState();
    e.target.reset();
    renderOwnerCouponsAndRes();
    showToast(`쿠폰 ${code} 발행 완료! 손님 화면에도 바로 뜹니다.`);
  });

  document.getElementById('redeemForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('redeemCode').value.trim().toUpperCase();
    const found = state.coupons.find((c) => c.code.toUpperCase() === code);
    if (!found) {
      showToast('일치하는 쿠폰 코드가 없습니다.');
      return;
    }
    found.used += 1;
    state.metrics.visits += 1;
    const mc = state.myCoupons.find((m) => m.code.toUpperCase() === code);
    if (mc) mc.used = true;
    state.activities.unshift({ text: `쿠폰 ${found.code} 현장 사용 확인 (방문 확정 +1)`, time: '방금 전' });
    saveState();
    e.target.reset();
    renderOwnerCouponsAndRes();
    showToast(`${found.code} 사용 처리 완료! 방문 수가 올라갔습니다.`);
  });

  document.getElementById('ownerReservationList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-res-id]');
    if (!btn) return;
    const r = state.reservations.find((x) => x.id === btn.dataset.resId);
    if (!r) return;
    const prev = r.status;
    r.status = btn.dataset.next;
    if (r.status === '방문완료' && prev !== '방문완료') {
      state.metrics.visits += 1;
      state.activities.unshift({ text: `${r.customer}님 방문 완료 처리 (+1)`, time: '방금 전' });
    }
    saveState();
    renderOwnerCouponsAndRes();
    showToast(`예약 상태를 '${r.status}'(으)로 바꿨습니다.`);
  });

  document.getElementById('storeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.store.name = document.getElementById('sName').value.trim();
    state.store.category = document.getElementById('sCategory').value;
    state.store.region = document.getElementById('sRegion').value.trim();
    state.store.intro = document.getElementById('sIntro').value.trim();
    state.store.phone = document.getElementById('sPhone').value.trim();
    state.store.hours = document.getElementById('sHours').value.trim();
    saveState();
    document.getElementById('storeSubtitle').textContent = `${state.store.region} · ${state.store.category}`;
    showToast('매장 정보를 저장했습니다. 손님 화면에도 반영됩니다!');
  });

  document.getElementById('cSearch').addEventListener('input', renderCustomerExplore);
  document.querySelectorAll('#cFilterChips .f-chip').forEach((b) => {
    b.addEventListener('click', () => {
      document.querySelectorAll('#cFilterChips .f-chip').forEach((x) => x.classList.toggle('is-active', x === b));
      renderCustomerExplore();
    });
  });

  document.getElementById('customerStoreGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-store]');
    if (btn) openStoreModal(btn.dataset.openStore);
  });

  document.getElementById('closeModalBtn').addEventListener('click', () => {
    document.getElementById('storeModal').classList.add('is-hidden');
  });

  document.getElementById('modalCoupons').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-grab-coupon]');
    if (!btn || !activeModalStore) return;
    const code = btn.dataset.grabCoupon;
    if (state.myCoupons.some((m) => m.code === code)) {
      showToast('이미 받은 쿠폰입니다! 내 쿠폰함에서 확인하세요.');
      return;
    }
    state.myCoupons.unshift({
      id: `mc_${Date.now()}`,
      storeName: activeModalStore.name,
      title: btn.dataset.grabTitle,
      discount: btn.dataset.grabDisc,
      code,
      used: false
    });
    if (activeModalStore.id === 'mine') state.metrics.couponDownloads += 1;
    saveState();
    showToast(`쿠폰(${code})을 받았습니다!`);
  });

  document.getElementById('modalReserveForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!activeModalStore) return;
    const r = {
      id: `r_${Date.now()}`,
      storeId: activeModalStore.id,
      storeName: activeModalStore.name,
      customer: document.getElementById('rCustomerName').value.trim(),
      phone: document.getElementById('rCustomerPhone').value.trim(),
      time: document.getElementById('rVisitTime').value.trim(),
      memo: document.getElementById('rMemo').value.trim(),
      status: '대기'
    };
    state.reservations.unshift(r);
    if (activeModalStore.id === 'mine') {
      state.metrics.inquiries += 1;
      state.activities.unshift({ text: `새 방문 예약 접수: ${r.customer}님 (${r.time})`, time: '방금 전' });
    }
    saveState();
    e.target.reset();
    document.getElementById('storeModal').classList.add('is-hidden');
    showToast('방문 예약이 접수되었습니다!');
  });

  document.getElementById('myCouponList').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-copy-code]');
    if (!btn) return;
    try { await navigator.clipboard.writeText(btn.dataset.copyCode); } catch {}
    showToast(`코드 ${btn.dataset.copyCode} 복사 완료! 사장님 모드에서 사용해 보세요.`);
  });

  // Init
  renderPanels();
})();
