/* 사장님 매출파트너 — app.js (의존성 없음, localStorage 저장, 서버비 0원) */
(function () {
  'use strict';

  /* ============================================================
     상수 · 유틸
     ============================================================ */
  var STORAGE_KEY = 'bizpartner.v1';
  var CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var BLOCKED = ['가성소다', '가연소다', '공업용 가성소다', '염소계', '락스', '살균제', '독성', '유해물질 흡착', '유해물질 분해'];
  var FONT = "'Noto Sans CJK KR','Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',sans-serif";

  var PLANS = [
    { name: '무료', price: '0원', period: '평생 무료', tag: '지금 사용 중', current: true,
      features: ['매장 1개', '홍보 5종 포맷 무제한 생성', 'QR 쿠폰 월 3개', '방문 예약 기록'] },
    { name: '스타트', price: '월 9,900원', period: '', features: ['매장 3개', 'QR 쿠폰 무제한', '포스터 워터마크 제거', '쿠폰 사용 알림'] },
    { name: '비즈니스', price: '월 29,000원', period: '', highlight: true, tag: '추천',
      features: ['매장 10개', '예약·고객 관리', '성과 리포트 PDF', '지역별 홍보 문구 추천'] },
    { name: '프리미엄', price: '월 99,000원', period: '', features: ['매장 무제한', 'AI 카피(OpenAI) 무제한', '전담 매니저 1:1', '당근·인스타 동시 배포 지원'] }
  ];

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid(prefix) { return (prefix || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateStr(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function todayStr() { return dateStr(new Date()); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function fmtInt(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function fmtDateKo(s) { return String(s || '').replace(/-/g, '.'); }
  function fmtDateDot(s) { return String(s || '').replace(/-/g, '.'); }
  function fmtDateTime(d) {
    var dt = d instanceof Date ? d : new Date(d);
    if (isNaN(dt.getTime())) return '';
    return dt.getFullYear() + '.' + pad2(dt.getMonth() + 1) + '.' + pad2(dt.getDate()) + ' ' + pad2(dt.getHours()) + ':' + pad2(dt.getMinutes());
  }
  function fmtDiscount(n) { return fmtInt(n) + '원'; }
  function sanitize(text) {
    var t = String(text == null ? '' : text);
    BLOCKED.forEach(function (w) { t = t.split(w).join('전문 케어'); });
    return t;
  }
  function randomCode() {
    var s = '';
    for (var i = 0; i < 6; i++) s += CODE_CHARS.charAt(Math.floor(Math.random() * CODE_CHARS.length));
    return s;
  }
  function pick(arr, seed) { return arr[Math.abs(seed) % arr.length]; }
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) { h = ((h << 5) - h + s.charCodeAt(i)) | 0; } return h; }

  /* ============================================================
     상태 · 시드 데이터
     ============================================================ */
  function zeroStats() {
    return { views: 0, inquiries: 0, couponIssued: 0, couponsUsed: 0, revisits: 0, lastWeek: null };
  }

  function defaultState() {
    var now = new Date();
    var exp = dateStr(addDays(now, 30));
    var t0 = dateStr(now);
    var t1 = dateStr(addDays(now, 1));
    var t2 = dateStr(addDays(now, 2));

    function mkCodes(n, used) {
      var out = [], seen = {};
      for (var i = 0; i < n; i++) {
        var c;
        do { c = randomCode(); } while (seen[c]);
        seen[c] = true;
        out.push({ code: c, usedAt: i < used ? new Date(now.getTime() - (i + 1) * 36e5 * 26).toISOString() : null });
      }
      return out;
    }

    return {
      version: 1,
      activeStoreId: 'houseon',
      stores: [
        {
          id: 'houseon', name: '하우스온 (평촌·산본)',
          industry: '베란다 곰팡이·결로 시공 / 싱크대 케어', region: '평촌·산본',
          phone: '010-3001-4507', benefits: '베란다 결로·곰팡이 시공 10,000원 할인',
          points: '일라이트 마감·당일 견적·친환경 자재', avgTicket: 250000, goal: 20,
          isDemo: true, createdAt: now.toISOString()
        },
        {
          id: 'cafe', name: '카페 솔솔 (범계역)',
          industry: '카페 · 디저트', region: '범계역',
          phone: '031-1234-5678', benefits: '아메리카노 2잔 5,000원 · 신메뉴 20% 할인',
          points: '범계역 3번 출구 도보 2분·유자 크림라떼 신메뉴', avgTicket: 12000, goal: 30,
          isDemo: true, createdAt: now.toISOString()
        }
      ],
      stats: {
        houseon: { views: 1284, inquiries: 86, couponIssued: 42, couponsUsed: 11, revisits: 4,
          lastWeek: { views: '+18%', inquiries: '+9%', couponsUsed: '+3건', revenue: '+12%' } },
        cafe: { views: 862, inquiries: 58, couponIssued: 35, couponsUsed: 9, revisits: 6,
          lastWeek: { views: '+11%', inquiries: '+5%', couponsUsed: '+2건', revenue: '+8%' } }
      },
      coupons: [
        { id: 'cp-houseon-1', storeId: 'houseon', title: '겨울 베란다 결로·곰팡이 시공 10,000원 할인', discount: 10000,
          expire: exp, limit: 8, codes: mkCodes(8, 2), createdAt: new Date(now.getTime() - 864e5 * 2).toISOString(), demo: true },
        { id: 'cp-cafe-1', storeId: 'cafe', title: '아메리카노 2잔 5,000원 쿠폰', discount: 5000,
          expire: exp, limit: 6, codes: mkCodes(6, 1), createdAt: new Date(now.getTime() - 864e5 * 3).toISOString(), demo: true }
      ],
      bookings: [
        { id: 'bk-houseon-1', storeId: 'houseon', name: '박서연', phone: '010-2222-3344', date: t1, time: '10:00',
          service: '베란다 곰팡이 시공', memo: '오전 방문 희망', status: 'wait', createdAt: now.toISOString(), demo: true },
        { id: 'bk-houseon-2', storeId: 'houseon', name: '이준호', phone: '010-5555-6677', date: t0, time: '14:00',
          service: '하우스온 싱크대·하수구 케어 49,000원', memo: '주름관 상태 확인', status: 'done', createdAt: now.toISOString(), demo: true },
        { id: 'bk-cafe-1', storeId: 'cafe', name: '정하늘', phone: '010-7777-8899', date: t2, time: '11:30',
          service: '유자 크림라떼 신메뉴', memo: '쿠폰 사용 예정', status: 'wait', createdAt: now.toISOString(), demo: true }
      ]
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      if (!s || !Array.isArray(s.stores) || !s.stores.length) return defaultState();
      if (!s.stats) s.stats = {};
      if (!Array.isArray(s.coupons)) s.coupons = [];
      if (!Array.isArray(s.bookings)) s.bookings = [];
      s.stores.forEach(function (st) { if (!s.stats[st.id]) s.stats[st.id] = zeroStats(); });
      if (!s.stores.some(function (st) { return st.id === s.activeStoreId; })) s.activeStoreId = s.stores[0].id;
      return s;
    } catch (e) {
      return defaultState();
    }
  }

  var state = loadState();
  var ui = { selectedCode: {}, promos: null };

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 실패 시 조용히 무시 */ }
  }
  function activeStore() {
    return state.stores.filter(function (s) { return s.id === state.activeStoreId; })[0] || state.stores[0];
  }
  function storeStats(id) {
    if (!state.stats[id]) state.stats[id] = zeroStats();
    return state.stats[id];
  }
  function multibyteLen(s) { return String(s || '').length; }

  /* ============================================================
     토스트 · 모달
     ============================================================ */
  var toastTimer = null;
  function toast(msg, isErr) {
    var el = $('#toast');
    el.textContent = msg;
    el.className = 'toast' + (isErr ? ' err' : '');
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2600);
  }
  function openModal(title, html) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = html;
    $('#modal').hidden = false;
  }
  function closeModal() {
    $('#modal').hidden = true;
    $('#modalBody').innerHTML = '';
  }

  /* ============================================================
     탭 · 매장 선택
     ============================================================ */
  function setTab(name) {
    $$('.tab').forEach(function (b) {
      var on = b.dataset.tab === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $$('.tab-panel').forEach(function (p) {
      var on = p.id === 'tab-' + name;
      p.classList.toggle('active', on);
      p.hidden = !on;
    });
    window.scrollTo(0, 0);
  }

  function renderStoreSelect() {
    var sel = $('#storeSelect');
    sel.innerHTML = state.stores.map(function (s) {
      return '<option value="' + esc(s.id) + '"' + (s.id === state.activeStoreId ? ' selected' : '') + '>' + esc(s.name) + '</option>';
    }).join('');
    sel.value = state.activeStoreId;
  }

  /* ============================================================
     대시보드
     ============================================================ */
  function setDelta(el, val, prefix) {
    if (val == null) {
      el.textContent = prefix + ' 기록 없음 (신규 매장)';
      el.className = 'kpi-delta';
      return;
    }
    var down = /^-/.test(String(val));
    el.textContent = prefix + ' ' + val;
    el.className = 'kpi-delta ' + (down ? 'down' : 'up');
  }

  function renderFunnel(st) {
    var stages = [
      { label: '조회', v: st.views || 0, color: '#0b2545' },
      { label: '문의', v: st.inquiries || 0, color: '#13315c' },
      { label: '쿠폰 발급', v: st.couponIssued || 0, color: '#1d4e89' },
      { label: '쿠폰 사용', v: st.couponsUsed || 0, color: '#0e7490' },
      { label: '재방문', v: st.revisits || 0, color: '#059669' }
    ];
    var max = 1;
    stages.forEach(function (s) { if (s.v > max) max = s.v; });
    var narrow = (window.innerWidth || 1280) < 640;
    var W = narrow ? 420 : 760;
    var rowH = narrow ? 46 : 52, barH = narrow ? 34 : 40, topPad = narrow ? 20 : 22;
    var cx = narrow ? 164 : 300, maxW = narrow ? 268 : 480, minW = narrow ? 100 : 112;
    var convX = narrow ? 304 : 578, arrowX = narrow ? 354 : 640;
    var H = topPad + stages.length * rowH + 6;

    var out = [];
    out.push('<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="유입 퍼널 차트: 조회에서 재방문까지" xmlns="http://www.w3.org/2000/svg" font-family="' + FONT + '">');
    out.push('<text x="' + convX + '" y="12" font-size="' + (narrow ? 9.5 : 11.5) + '" font-weight="700" fill="#94a3b8">단계별 전환율</text>');
    stages.forEach(function (s, i) {
      var w = minW + (s.v / max) * (maxW - minW);
      var x = cx - w / 2;
      var y = topPad + i * rowH;
      var cy = y + barH / 2 + (narrow ? 4 : 4.5);
      out.push('<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + w.toFixed(1) + '" height="' + barH + '" rx="' + (narrow ? 8 : 10) + '" fill="' + s.color + '"/>');
      out.push('<text x="' + (x + 12).toFixed(1) + '" y="' + cy + '" font-size="' + (narrow ? 12 : 13) + '" font-weight="600" fill="#e2ecf9">' + s.label + '</text>');
      out.push('<text x="' + (x + w - 12).toFixed(1) + '" y="' + cy + '" font-size="' + (narrow ? 13.5 : 15) + '" font-weight="800" fill="#ffffff" text-anchor="end">' + fmtInt(s.v) + '</text>');
      var conv = '—';
      if (i > 0) {
        var prev = stages[i - 1].v;
        if (prev > 0 && s.v > 0) {
          var pct = (s.v / prev) * 100;
          conv = pct >= 10 ? pct.toFixed(0) + '%' : pct.toFixed(1) + '%';
        } else { conv = '0%'; }
      } else { conv = '100%'; }
      out.push('<text x="' + convX + '" y="' + cy + '" font-size="' + (narrow ? 12 : 13.5) + '" font-weight="800" fill="' + (i === 0 ? '#94a3b8' : '#059669') + '">' + conv + '</text>');
      if (i > 0) out.push('<text x="' + arrowX + '" y="' + cy + '" font-size="' + (narrow ? 9.5 : 11) + '" font-weight="600" fill="#94a3b8">→ ' + stages[i - 1].label + '</text>');
    });
    out.push('</svg>');
    $('#funnelWrap').innerHTML = out.join('');

    var totalConv = st.views > 0 ? (st.couponsUsed / st.views * 100) : 0;
    var revisitConv = st.views > 0 ? (st.revisits / st.views * 100) : 0;
    $('#funnelLegend').innerHTML =
      '<span>조회 → 쿠폰 사용(방문) <b>' + (totalConv > 0 && totalConv < 0.01 ? '<0.01%' : totalConv.toFixed(2) + '%') + '</b></span>' +
      '<span>조회 → 재방문 <b>' + revisitConv.toFixed(2) + '%</b></span>' +
      '<span>이번 달 쿠폰 사용 <b>' + fmtInt(st.couponsUsed) + '건</b></span>';
  }

  function renderGoal(store, st) {
    var goal = Math.max(1, Number(store.goal) || 20);
    var used = Number(st.couponsUsed) || 0;
    var ratio = Math.max(0, Math.min(1, used / goal));
    var pct = Math.round(ratio * 100);
    var r = 48, c = 2 * Math.PI * r;
    $('#goalGauge').innerHTML =
      '<svg viewBox="0 0 124 124" role="img" aria-label="월간 목표 달성률 ' + pct + '%">' +
      '<circle cx="62" cy="62" r="' + r + '" fill="none" stroke="#e6ecf5" stroke-width="12"/>' +
      '<circle cx="62" cy="62" r="' + r + '" fill="none" stroke="#10b981" stroke-width="12" stroke-linecap="round" ' +
      'stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - ratio)).toFixed(1) + '" transform="rotate(-90 62 62)"/>' +
      '<text x="62" y="60" text-anchor="middle" font-size="25" font-weight="800" fill="#0b2545" font-family="' + FONT + '">' + pct + '%</text>' +
      '<text x="62" y="79" text-anchor="middle" font-size="11" font-weight="700" fill="#64748b" font-family="' + FONT + '">달성률</text>' +
      '</svg>';
    $('#goalNow').textContent = fmtInt(used);
    $('#goalTarget').textContent = ' / ' + goal + '건';
    var remain = goal - used;
    $('#goalSub').textContent = (remain > 0 ? '목표까지 ' + remain + '건 남았어요' : '이번 달 목표 달성! 🎉') +
      ' · 객단가 ' + fmtInt(store.avgTicket || 0) + '원 기준';
  }

  function renderWeekChips(st) {
    var el = $('#weekCompare');
    if (!st.lastWeek) {
      el.innerHTML = '<span class="wchip">지난주 기록 없음 · 신규 매장</span>';
      return;
    }
    var items = [
      { k: '조회', v: st.lastWeek.views },
      { k: '문의', v: st.lastWeek.inquiries },
      { k: '방문', v: st.lastWeek.couponsUsed },
      { k: '매출', v: st.lastWeek.revenue }
    ];
    el.innerHTML = items.map(function (it) {
      if (!it.v) return '';
      var down = /^-/.test(String(it.v));
      return '<span class="wchip' + (down ? ' down' : '') + '">' + it.k + ' <b>' + esc(it.v) + '</b></span>';
    }).join('');
  }

  function renderDashboard() {
    var store = activeStore();
    var st = storeStats(store.id);
    $('#dashStoreName').textContent = store.name;
    $('#dashStoreMeta').textContent = (store.industry || '업종 미입력') + ' · ' + (store.region || '지역 미입력') + (store.phone ? ' · ☎ ' + store.phone : '');
    var now = new Date();
    $('#dashMonth').textContent = now.getFullYear() + '년 ' + (now.getMonth() + 1) + '월';

    var doneBookings = state.bookings.filter(function (b) { return b.storeId === store.id && b.status === 'done'; }).length;
    var revenue = (st.couponsUsed + doneBookings) * (Number(store.avgTicket) || 0);

    $('#kpiViews').textContent = fmtInt(st.views);
    $('#kpiInquiries').textContent = fmtInt(st.inquiries);
    $('#kpiUsed').textContent = fmtInt(st.couponsUsed);
    $('#kpiRevenue').textContent = fmtInt(revenue) + '원';

    setDelta($('#kpiViewsDelta'), st.lastWeek ? st.lastWeek.views : null, '지난주 대비');
    setDelta($('#kpiInquiriesDelta'), st.lastWeek ? st.lastWeek.inquiries : null, '지난주 대비');
    setDelta($('#kpiUsedDelta'), st.lastWeek ? st.lastWeek.couponsUsed : null, '지난주 대비');
    $('#kpiRevenueDelta').textContent = '쿠폰 ' + st.couponsUsed + '건 + 방문완료 예약 ' + doneBookings + '건 × 객단가 ' + fmtInt(store.avgTicket || 0) + '원';
    $('#kpiRevenueDelta').className = 'kpi-delta';

    renderFunnel(st);
    renderGoal(store, st);
    renderWeekChips(st);
  }

  function pulseUsed() {
    var k = $('#kpiCardUsed');
    if (!k) return;
    k.classList.remove('pulse');
    void k.offsetWidth;
    k.classList.add('pulse');
  }

  /* ============================================================
     홍보 제작기 · 포스터
     ============================================================ */
  function fillPromoFromStore(silent) {
    var store = activeStore();
    $('#pfName').value = store.name || '';
    $('#pfIndustry').value = store.industry || '';
    $('#pfRegion').value = store.region || '';
    $('#pfBenefit').value = store.benefits || '';
    $('#pfPoints').value = store.points || '';
    if (!silent) toast('매장 정보를 불러왔어요');
    drawPoster();
  }

  function promoInputs() {
    var store = activeStore();
    var name = sanitize($('#pfName').value.trim() || store.name);
    var industry = sanitize($('#pfIndustry').value.trim() || store.industry || '동네 가게');
    var region = sanitize($('#pfRegion').value.trim() || store.region || '우리 동네');
    var benefit = sanitize($('#pfBenefit').value.trim() || store.benefits || '이번 달 특별 혜택');
    var points = sanitize($('#pfPoints').value.trim() || store.points || '친절한 상담·빠른 안내');
    return { name: name, industry: industry, region: region, benefit: benefit, points: points, phone: store.phone || '', store: store };
  }

  function activeCouponFor(storeId) {
    var list = state.coupons.filter(function (c) { return c.storeId === storeId && c.expire >= todayStr(); });
    list.sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      for (var j = 0; j < c.codes.length; j++) {
        if (!c.codes[j].usedAt) return { coupon: c, code: c.codes[j].code };
      }
    }
    return null;
  }

  function hashtags(p) {
    var raw = [];
    var tokens = (p.region + ' ' + p.industry + ' ' + p.name).replace(/[()（）·,\/|]/g, ' ').split(/\s+/);
    tokens.forEach(function (t) {
      t = t.replace(/[^0-9A-Za-z가-힣]/g, '');
      if (t.length >= 2 && raw.indexOf('#' + t) === -1) raw.push('#' + t);
    });
    ['#동네가게', '#단골할인', '#소상공인', '#동네이웃', '#오늘의혜택'].forEach(function (h) {
      if (raw.length < 10 && raw.indexOf(h) === -1) raw.push(h);
    });
    return raw.slice(0, 10).join(' ');
  }

  function buildPromo(p) {
    var cp = activeCouponFor(p.store.id);
    var cpLine = cp
      ? '쿠폰 코드 ' + cp.code + ' (사용 기한 ' + fmtDateKo(cp.coupon.expire) + '까지) — 매장에서 QR·코드를 보여주세요.'
      : '쿠폰은 매장에서 바로 발급해 드려요.';
    var seed = Date.now() % 1000;

    /* 1. 당근 소식 */
    var dTitle = p.region + ' ' + p.industry + ' · ' + p.benefit;
    var dBody = pick([
      '안녕하세요. ' + p.region + '에서 ' + p.industry + '를 하는 ' + p.name + '입니다. 👋\n\n' +
      p.points + '\n\n이번 달 혜택은 ' + p.benefit + '입니다.\n' + cpLine + '\n\n' +
      p.region + ' 이웃분들께 먼저 알려드려요. 궁금한 점은 편하게 채팅·전화 주세요.\n☎ ' + (p.phone || '채팅 문의'),
      p.region + ' 이웃님들, ' + p.name + '입니다.\n' + p.industry + '가 필요하실 때 부담 없이 연락 주세요.\n\n' +
      '✔ ' + p.benefit + '\n✔ ' + p.points + '\n✔ ' + cpLine + '\n\n' +
      '작은 것도 친절하게 안내해 드립니다. 편하게 문의해 주세요!\n☎ ' + (p.phone || '채팅 문의')
    ], seed);
    var f1 = '[제목]\n' + dTitle + '\n\n[본문]\n' + dBody;

    /* 2. 인스타 피드·릴스 */
    var f2 = '✨ ' + p.benefit + '\n' + p.region + ' ' + p.name + ' | ' + p.industry + '\n\n' +
      p.points + '\n📍 ' + p.region + '\n📞 ' + (p.phone || 'DM 문의') + '\n' +
      (cp ? '🎟️ 쿠폰 코드 ' + cp.code + ' (기한 ' + fmtDateKo(cp.coupon.expire) + ')\n' : '') +
      '\n저장해 두고 필요할 때 편하게 연락 주세요 🍀\n\n' + hashtags(p);

    /* 3. 블로그 초안 */
    var f3 = '제목: [' + p.region + '] ' + p.benefit + ' — ' + p.name + ' 이용 안내\n\n' +
      '안녕하세요, ' + p.region + '에서 ' + p.industry + '를 운영하는 ' + p.name + '입니다.\n' +
      '많은 분들이 문의 주시는 ' + p.industry + ' 이용 방법과 이번 달 혜택을 간단히 정리해 드립니다.\n\n' +
      '1. 이런 분께 추천합니다\n' +
      '- ' + p.region + ' 인근에서 ' + p.industry + '를 찾는 분\n' +
      '- 가격과 내용을 미리 확인하고 싶은 분\n' +
      '- 예약 후 기다리지 않고 친절한 안내를 받고 싶은 분\n\n' +
      '2. ' + p.name + '의 강점\n' +
      '- ' + p.points + '\n' +
      '- 문의부터 방문까지 꼼꼼하게 안내해 드립니다.\n\n' +
      '3. 이번 달 혜택\n' +
      '- ' + p.benefit + '\n' +
      (cp ? '- 쿠폰 코드: ' + cp.code + ' (유효기간 ~ ' + fmtDateKo(cp.coupon.expire) + ')\n' : '- 쿠폰은 매장에서 바로 발급해 드립니다.\n') + '\n' +
      '4. 이용 방법\n' +
      '- 전화 ' + (p.phone || '채팅') + '로 예약·문의\n' +
      '- "' + p.name + ' ' + p.region + '" 검색\n\n' +
      '문의는 언제든 환영합니다. 감사합니다.';

    /* 4. 할인 배너 문구 */
    var f4 = '[메인 카피]\n' + p.benefit + '\n\n' +
      '[서브 카피]\n' + p.region + ' ' + p.name + ' · ' + p.points + '\n\n' +
      '[배지]\n' + (cp ? '쿠폰 코드 ' + cp.code : '지금 예약하면 쿠폰 적용') + '\n\n' +
      '[하단 CTA]\n전화 ' + (p.phone || '채팅 문의') + ' · ' + p.region + '\n\n' +
      '── 짧은 대안 카피 3안 ──\n' +
      '① ' + p.region + ', ' + p.benefit + '\n' +
      '② ' + p.points + ' — ' + p.name + '\n' +
      '③ ' + p.region + ' ' + p.industry + ', ' + p.name + '(' + (p.phone || '채팅') + ')';

    /* 5. 15초 숏폼 대본 */
    var f5 = '[0~3초] 훅\n' +
      '화면: ' + p.region + ' 거리 / 자막: "' + p.region + ' ' + p.industry + ', 어디가 좋을까?"\n' +
      '나레이션: "' + p.region + '에서 ' + p.industry + '를 찾고 계신가요?"\n\n' +
      '[3~7초] 문제 제기\n' +
      '화면: 고민하는 손님 / 자막: "가격도, 실력도 제각각?"\n' +
      '나레이션: "어디에 맡겨야 할지 고민되셨죠."\n\n' +
      '[7~11초] 해결\n' +
      '화면: ' + p.name + ' 현장·매장 / 자막: "' + p.points + '"\n' +
      '나레이션: "' + p.name + '은 ' + p.points + '."\n\n' +
      '[11~15초] 행동 유도\n' +
      '화면: 간판 + 전화번호 / 자막: "' + p.benefit + ' · ' + (p.phone || '채팅') + '"\n' +
      '나레이션: "지금 전화 ' + (p.phone || '채팅') + '로 예약하시면 ' + p.benefit + ' 혜택을 드려요!"';

    return [
      { key: 'daangn', title: '당근 소식', sub: '제목 + 100자 이상 본문', text: f1, wide: true },
      { key: 'insta', title: '인스타 피드·릴스 캡션', sub: '해시태그 포함', text: f2 },
      { key: 'blog', title: '블로그 초안', sub: '제목 + 4개 섹션', text: f3 },
      { key: 'banner', title: '할인 배너 문구', sub: '메인·서브·배지·CTA + 대안 3안', text: f4 },
      { key: 'shortform', title: '15초 숏폼 대본', sub: '4컷 장면·자막·나레이션', text: f5, wide: true }
    ];
  }

  function renderPromoResults() {
    var wrap = $('#promoResults');
    if (!ui.promos || !ui.promos.length) {
      wrap.innerHTML = '';
      $('#promoEmpty').hidden = false;
      return;
    }
    $('#promoEmpty').hidden = true;
    wrap.innerHTML = ui.promos.map(function (m, i) {
      return '<article class="promo-card' + (m.wide ? ' wide' : '') + '" data-promo="' + m.key + '">' +
        '<div class="promo-head"><span class="promo-title"><span class="promo-num">' + (i + 1) + '</span>' + esc(m.title) + '</span><span class="pill pill-soft">' + esc(m.sub) + '</span></div>' +
        '<div class="promo-body"><pre class="promo-text">' + esc(m.text) + '</pre></div>' +
        '<div class="promo-foot">' +
          '<button type="button" class="btn btn-outline btn-sm" data-copy-promo="' + i + '">📋 복사</button>' +
          (m.key === 'banner' ? '<button type="button" class="btn btn-emerald btn-sm" data-goto-poster="1">🖼 포스터 PNG 받기</button>' : '') +
        '</div>' +
      '</article>';
    }).join('');
  }

  function generatePromo() {
    var p = promoInputs();
    ui.promos = buildPromo(p);
    renderPromoResults();
    drawPoster();
    toast('5종 포맷을 만들었어요 ✨');
    var res = $('#promoResults');
    if (res && res.scrollIntoView) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  /* ---------- QR 그리기 ---------- */
  function qrPayload(storeId, code) { return 'BIZPARTNER|' + storeId + '|' + code; }

  function drawQR(canvas, text) {
    if (!canvas || typeof qrcode !== 'function') return;
    var size = canvas.width || 300;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    var qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    var n = qr.getModuleCount();
    var quiet = 2;
    var cell = size / (n + quiet * 2);
    ctx.fillStyle = '#0b2545';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(Math.floor((c + quiet) * cell), Math.floor((r + quiet) * cell), Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
  }

  /* ---------- 포스터 (Canvas 1080×1080) ---------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    var lines = [], line = '';
    var words = String(text).split(/\s+/).filter(Boolean);
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width <= maxWidth) { line = test; continue; }
      if (line) lines.push(line);
      if (ctx.measureText(w).width <= maxWidth) { line = w; }
      else {
        var cur = '';
        for (var k = 0; k < w.length; k++) {
          var ch = w.charAt(k);
          if (ctx.measureText(cur + ch).width > maxWidth && cur) { lines.push(cur); cur = ch; }
          else cur += ch;
        }
        line = cur;
      }
      if (maxLines && lines.length >= maxLines) break;
    }
    if (line && (!maxLines || lines.length < maxLines)) lines.push(line);
    if (maxLines && lines.length > maxLines) lines = lines.slice(0, maxLines);
    return lines;
  }

  function drawPoster() {
    var cv = $('#posterCanvas');
    if (!cv) return;
    var ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height;
    var store = activeStore();
    var p = {
      name: sanitize($('#pfName').value.trim() || store.name),
      industry: sanitize($('#pfIndustry').value.trim() || store.industry || ''),
      region: sanitize($('#pfRegion').value.trim() || store.region || ''),
      benefit: sanitize($('#pfBenefit').value.trim() || store.benefits || '이번 달 특별 혜택'),
      points: sanitize($('#pfPoints').value.trim() || store.points || '친절한 상담 · 빠른 안내'),
      phone: store.phone || ''
    };
    var cp = activeCouponFor(store.id);

    // 배경
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0b2545');
    g.addColorStop(1, '#13315c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var rg = ctx.createRadialGradient(900, 120, 10, 900, 120, 560);
    rg.addColorStop(0, 'rgba(16,185,129,0.34)');
    rg.addColorStop(1, 'rgba(16,185,129,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // 하단 미세 그리드 장식
    ctx.strokeStyle = 'rgba(255,255,255,0.05)';
    ctx.lineWidth = 2;
    for (var gy = 700; gy < H; gy += 60) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    // 상단 에메랄드 바
    ctx.fillStyle = '#10b981';
    ctx.fillRect(0, 0, W, 14);

    // 지역 · 업종 배지
    ctx.font = '700 28px ' + FONT;
    var badge = (p.region + (p.industry ? ' · ' + p.industry : '')).slice(0, 30);
    var bw = Math.min(W - 128, ctx.measureText(badge).width + 44);
    roundRectPath(ctx, 64, 62, bw, 54, 27);
    ctx.fillStyle = 'rgba(16,185,129,0.2)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52,211,153,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#6ee7b7';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(badge, 86, 62 + 28);

    // 헤드라인 (혜택)
    var hSize = p.benefit.length <= 14 ? 96 : (p.benefit.length <= 24 ? 80 : 68);
    ctx.font = '800 ' + hSize + 'px ' + FONT;
    var hLines = wrapLines(ctx, p.benefit, W - 128, 3);
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'alphabetic';
    var hy = 250;
    hLines.forEach(function (ln, i) {
      ctx.fillText(ln, 64, hy + i * hSize * 1.2);
    });
    var hBottom = hy + (hLines.length - 1) * hSize * 1.2 + 28;

    // 에메랄드 밑줄
    roundRectPath(ctx, 64, hBottom, 128, 12, 6);
    ctx.fillStyle = '#10b981';
    ctx.fill();

    // 매장명
    var nameY = hBottom + 96;
    ctx.font = '800 44px ' + FONT;
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText(p.name.slice(0, 26), 64, nameY);

    // 강조 포인트
    ctx.font = '600 30px ' + FONT;
    ctx.fillStyle = 'rgba(226,232,240,0.92)';
    var maxPointW = cp ? 640 : W - 128;
    var pLines = wrapLines(ctx, '✓ ' + p.points, maxPointW, 2);
    pLines.forEach(function (ln, i) {
      ctx.fillText(ln, 64, nameY + 62 + i * 44);
    });

    // 문의 · 예약 (좌하단)
    if (p.phone) {
      ctx.font = '700 26px ' + FONT;
      ctx.fillStyle = '#34d399';
      ctx.fillText('문의 · 예약', 64, 884);
      ctx.font = '800 58px ' + FONT;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(p.phone, 64, 952);
    }

    // 쿠폰 QR 카드 (우하단)
    if (cp) {
      var qx = 776, qy = 730, qw = 240, qh = 304;
      roundRectPath(ctx, qx, qy, qw, qh, 26);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      drawQRAt(ctx, qrPayload(store.id, cp.code), qx + 18, qy + 18, 204);
      ctx.font = '800 28px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillStyle = '#0b2545';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(cp.code, qx + qw / 2, qy + qh - 22);
      ctx.textAlign = 'left';
    }

    // 푸터
    ctx.font = '600 22px ' + FONT;
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('사장님 매출파트너 · 무료 홍보 포스터', 64, 1044);
  }

  function drawQRAt(ctx, text, x, y, size) {
    var qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    var n = qr.getModuleCount();
    var quiet = 1;
    var cell = size / (n + quiet * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = '#0b2545';
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) {
          ctx.fillRect(x + (c + quiet) * cell, y + (r + quiet) * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }
  }

  function downloadPoster() {
    var cv = $('#posterCanvas');
    if (!cv) return;
    var name = 'poster-' + activeStore().id + '.png';
    if (cv.toBlob) {
      cv.toBlob(function (blob) {
        if (!blob) { toast('포스터 생성에 실패했어요', true); return; }
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = name;
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1200);
        toast('포스터 PNG(1080×1080)를 저장했어요');
      }, 'image/png');
    } else {
      var a2 = document.createElement('a');
      a2.href = cv.toDataURL('image/png');
      a2.download = name;
      document.body.appendChild(a2);
      a2.click();
      a2.remove();
    }
  }

  /* ============================================================
     QR 쿠폰 · 사용 확인
     ============================================================ */
  function selectedEntry(c) {
    var want = ui.selectedCode[c.id];
    var hit = null;
    if (want) hit = c.codes.filter(function (x) { return x.code === want; })[0];
    if (!hit) hit = c.codes.filter(function (x) { return !x.usedAt; })[0] || c.codes[0];
    return hit;
  }

  function renderCoupons() {
    var store = activeStore();
    var list = state.coupons.filter(function (c) { return c.storeId === store.id; })
      .sort(function (a, b) { return String(b.createdAt || '').localeCompare(String(a.createdAt || '')); });
    $('#couponCount').textContent = String(list.length);
    var wrap = $('#couponList');
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-state"><div class="empty-ico">🎟️</div><p><strong>아직 발급한 쿠폰이 없어요.</strong></p>' +
        '<p class="muted">위에서 쿠폰명·할인액을 넣고 <strong>쿠폰 발급</strong>을 눌러 보세요. QR과 6자리 코드가 바로 만들어집니다.</p></div>';
      return;
    }
    wrap.innerHTML = list.map(couponCardHTML).join('');
    list.forEach(function (c) {
      var sel = selectedEntry(c);
      var cv = document.getElementById('qr-' + c.id);
      if (cv) drawQR(cv, qrPayload(store.id, sel.code));
    });
  }

  function couponCardHTML(c) {
    var sel = selectedEntry(c);
    var usedCount = c.codes.filter(function (x) { return x.usedAt; }).length;
    var exhausted = usedCount >= c.limit;
    var expired = c.expire < todayStr();
    var pct = Math.round((usedCount / Math.max(1, c.limit)) * 100);
    var chips = c.codes.map(function (cd, i) {
      return '<button type="button" class="code-chip' + (cd.code === sel.code ? ' sel' : '') + (cd.usedAt ? ' used' : '') +
        '" data-chip="' + c.id + ':' + i + '" title="' + (cd.usedAt ? '사용 완료' : '이 코드의 QR 보기') + '">' + cd.code + (cd.usedAt ? ' ✓' : '') + '</button>';
    }).join('');
    return '<article class="coupon-card' + (exhausted ? ' exhausted' : '') + '" id="coupon-' + esc(c.id) + '" data-coupon-id="' + esc(c.id) + '">' +
      '<div class="coupon-qr"><canvas id="qr-' + esc(c.id) + '" width="320" height="320" aria-label="쿠폰 QR 코드"></canvas></div>' +
      '<div class="coupon-main">' +
        '<div class="coupon-title-row">' +
          '<div><div class="coupon-title">' + esc(c.title) + '</div>' +
          '<div class="coupon-meta">' +
            '<span class="pill pill-emerald">' + fmtDiscount(c.discount) + ' 할인</span>' +
            '<span class="pill ' + (expired ? 'pill-danger' : 'pill-soft') + '">' + (expired ? '유효기간 만료' : '~ ' + fmtDateKo(c.expire) + '까지') + '</span>' +
            '<span class="pill pill-soft" data-used-count>사용 ' + usedCount + ' / ' + c.limit + '매</span>' +
            (exhausted ? '<span class="pill pill-muted">수량 소진</span>' : '') +
          '</div></div>' +
        '</div>' +
        '<div class="coupon-code-line">' +
          '<span class="coupon-code' + (sel.usedAt ? ' used' : '') + '" data-code-text>' + sel.code + '</span>' +
          '<span class="muted small">' + (sel.usedAt ? '사용 완료 · ' + fmtDateTime(sel.usedAt) : 'QR 스캔 또는 코드를 사장님께 보여주세요') + '</span>' +
        '</div>' +
        '<div class="coupon-progress"><i style="width:' + pct + '%"></i></div>' +
        '<div class="code-chips">' + chips + '</div>' +
        '<div class="coupon-actions">' +
          '<button type="button" class="btn btn-outline btn-sm" data-preview="' + esc(c.id) + '">👁 고객 화면 미리보기</button>' +
          '<button type="button" class="btn btn-emerald btn-sm" data-redeem="' + esc(c.id) + '"' + (sel.usedAt ? ' disabled' : '') + '>' + (sel.usedAt ? '✅ 사용 완료' : '✅ 사용 처리') + '</button>' +
          '<button type="button" class="btn btn-outline btn-sm" data-copy-code="' + sel.code + '">📋 코드 복사</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function createCoupon() {
    var store = activeStore();
    var title = $('#cfTitle').value.trim();
    var discount = Number($('#cfDiscount').value || 0);
    var expire = $('#cfExpire').value;
    var limit = Math.max(1, Math.min(30, Number($('#cfLimit').value || 1)));
    if (!title) { toast('쿠폰명을 입력해 주세요', true); $('#cfTitle').focus(); return; }
    if (!expire) { toast('유효기간을 선택해 주세요', true); $('#cfExpire').focus(); return; }
    if (expire < todayStr()) { toast('유효기간은 오늘 이후로 정해 주세요', true); $('#cfExpire').focus(); return; }

    var all = {};
    state.coupons.forEach(function (c) { c.codes.forEach(function (cd) { all[cd.code] = true; }); });
    var codes = [];
    while (codes.length < limit) {
      var code = randomCode();
      if (all[code]) continue;
      all[code] = true;
      codes.push({ code: code, usedAt: null });
    }
    var coupon = {
      id: uid('cp'), storeId: store.id, title: sanitize(title), discount: discount,
      expire: expire, limit: limit, codes: codes, createdAt: new Date().toISOString(), demo: false
    };
    state.coupons.push(coupon);
    storeStats(store.id).couponIssued += limit;
    ui.selectedCode[coupon.id] = codes[0].code;
    saveState();
    renderAll();
    toast(limit + '매 쿠폰을 발급했어요 · 코드 ' + codes[0].code);
    var card = document.getElementById('coupon-' + coupon.id);
    if (card && card.scrollIntoView) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function redeemCode(rawCode) {
    var code = String(rawCode || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(code)) return { ok: false, msg: '6자리 코드를 정확히 입력해 주세요. (영문·숫자)' };
    var store = activeStore();
    var hit = null;
    state.coupons.forEach(function (c) {
      c.codes.forEach(function (cd) { if (cd.code === code) hit = { coupon: c, entry: cd }; });
    });
    if (!hit) return { ok: false, msg: '존재하지 않는 쿠폰 코드예요. 코드를 다시 확인해 주세요.' };
    if (hit.coupon.storeId !== store.id) {
      var other = state.stores.filter(function (s) { return s.id === hit.coupon.storeId; })[0];
      return { ok: false, msg: '다른 매장(' + (other ? other.name : hit.coupon.storeId) + ')의 쿠폰이에요. 매장을 전환한 뒤 확인해 주세요.' };
    }
    if (hit.entry.usedAt) {
      return { ok: false, msg: '이미 사용 처리된 쿠폰이에요 (' + fmtDateTime(hit.entry.usedAt) + ' 사용). 중복 사용은 차단됩니다.' };
    }
    if (hit.coupon.expire < todayStr()) {
      return { ok: false, msg: '유효기간이 지난 쿠폰이에요 (~' + fmtDateKo(hit.coupon.expire) + ').' };
    }
    hit.entry.usedAt = new Date().toISOString();
    storeStats(store.id).couponsUsed += 1;
    var nextUnused = hit.coupon.codes.filter(function (x) { return !x.usedAt; })[0];
    ui.selectedCode[hit.coupon.id] = nextUnused ? nextUnused.code : code;
    saveState();
    return { ok: true, coupon: hit.coupon, code: code };
  }

  function showCheckResult(ok, msg) {
    var el = $('#checkResult');
    el.textContent = msg;
    el.className = 'check-result ' + (ok ? 'ok' : 'err');
  }

  function doRedeem(code, from) {
    var res = redeemCode(code);
    if (!res.ok) {
      if (from === 'check') showCheckResult(false, res.msg);
      else toast(res.msg, true);
      return res;
    }
    var st = storeStats(activeStore().id);
    var msg = '「' + res.coupon.title + '」 사용 처리 완료! 쿠폰 사용(실제 방문)이 ' + st.couponsUsed + '건으로 +1 반영됐어요.';
    if (from === 'check') {
      showCheckResult(true, msg);
      $('#checkCode').value = '';
    }
    toast('✅ 쿠폰 사용 +1 — 대시보드에 반영했어요');
    renderAll();
    pulseUsed();
    var card = document.getElementById('coupon-' + res.coupon.id);
    if (card) { card.classList.add('flash'); setTimeout(function () { card.classList.remove('flash'); }, 1500); }
    return res;
  }

  function openPreview(couponId) {
    var c = state.coupons.filter(function (x) { return x.id === couponId; })[0];
    if (!c) return;
    var store = activeStore();
    var sel = selectedEntry(c);
    var used = !!sel.usedAt;
    var html = '<div class="mini-coupon' + (used ? ' used' : '') + '" data-mini="' + esc(sel.code) + '">' +
      '<div class="mini-store">' + esc(store.name) + '</div>' +
      '<div class="mini-title">' + esc(c.title) + '</div>' +
      '<div class="mini-discount">' + fmtDiscount(c.discount) + ' 할인</div>' +
      '<div class="mini-expire">유효기간 ~ ' + fmtDateKo(c.expire) + '</div>' +
      '<div class="mini-qr"><canvas id="miniQr" width="320" height="320" aria-label="쿠폰 QR"></canvas></div>' +
      '<div class="mini-code">' + sel.code + '</div>' +
      '<div class="mini-note">' + (used ? '이미 사용 완료된 쿠폰이에요' : '사장님께 이 화면을 보여주세요') + '</div>' +
      '<div class="mini-actions">' +
        (store.phone ? '<a class="btn btn-emerald btn-sm" href="tel:' + esc(store.phone) + '" data-tel="1">📞 전화 주문</a>' : '') +
        '<button type="button" class="btn btn-ghost btn-sm" data-copy-code="' + sel.code + '">📋 코드 복사</button>' +
      '</div>' +
    '</div>' +
    '<p class="muted small" style="margin-top:10px">손님 휴대폰에서 보이는 화면입니다. QR을 스캔하면 <strong>' + esc(sel.code) + '</strong> 코드가 표시됩니다.</p>';
    openModal('고객이 보는 쿠폰 화면', html);
    var cv = document.getElementById('miniQr');
    if (cv) drawQR(cv, qrPayload(store.id, sel.code));
  }

  /* ============================================================
     예약 · 요금제 · 매장 설정
     ============================================================ */
  var STATUS_LABEL = { wait: '대기', done: '방문 완료', cancel: '취소' };
  var STATUS_PILL = { wait: 'pill-soft', done: 'pill-emerald', cancel: 'pill-muted' };

  function renderBookings() {
    var store = activeStore();
    var list = state.bookings.filter(function (b) { return b.storeId === store.id; })
      .sort(function (a, b) {
        return (a.date + ' ' + (a.time || '99:99')).localeCompare(b.date + ' ' + (b.time || '99:99'));
      });
    var wait = list.filter(function (b) { return b.status === 'wait'; }).length;
    var done = list.filter(function (b) { return b.status === 'done'; }).length;
    var cancel = list.filter(function (b) { return b.status === 'cancel'; }).length;
    $('#bookingSummary').innerHTML =
      '<div class="sum-chip">대기 <b>' + wait + '</b></div>' +
      '<div class="sum-chip">방문 완료 <b>' + done + '</b></div>' +
      '<div class="sum-chip">취소 <b>' + cancel + '</b></div>' +
      '<div class="sum-chip">전체 <b>' + list.length + '</b></div>';

    var wrap = $('#bookingList');
    if (!list.length) {
      wrap.innerHTML = '<div class="empty-state"><div class="empty-ico">📅</div><p><strong>아직 예약이 없어요.</strong></p>' +
        '<p class="muted">위에서 첫 예약을 추가해 보세요.</p></div>';
      return;
    }
    wrap.innerHTML = list.map(function (b) {
      return '<article class="booking-card status-' + b.status + '" data-booking="' + esc(b.id) + '">' +
        '<div class="booking-info">' +
          '<div class="booking-name">' + esc(b.name) + ' <span class="pill ' + (STATUS_PILL[b.status] || 'pill-soft') + '">' + (STATUS_LABEL[b.status] || b.status) + '</span></div>' +
          '<div class="booking-sub">📅 ' + fmtDateDot(b.date) + (b.time ? ' ' + esc(b.time) : '') +
            (b.service ? ' · ' + esc(b.service) : '') + (b.phone ? ' · ☎ ' + esc(b.phone) : '') + '</div>' +
          (b.memo ? '<div class="booking-memo">📝 ' + esc(b.memo) + '</div>' : '') +
        '</div>' +
        '<div class="seg" role="group" aria-label="예약 상태 변경">' +
          '<button type="button" data-bstatus="wait" data-id="' + esc(b.id) + '" class="' + (b.status === 'wait' ? 'on' : '') + '" data-status="wait">대기</button>' +
          '<button type="button" data-bstatus="done" data-id="' + esc(b.id) + '" class="' + (b.status === 'done' ? 'on' : '') + '" data-status="done">방문 완료</button>' +
          '<button type="button" data-bstatus="cancel" data-id="' + esc(b.id) + '" class="' + (b.status === 'cancel' ? 'on' : '') + '" data-status="cancel">취소</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  function addBooking() {
    var store = activeStore();
    var name = $('#bfName').value.trim();
    var date = $('#bfDate').value;
    if (!name) { toast('고객명을 입력해 주세요', true); $('#bfName').focus(); return; }
    if (!date) { toast('방문 날짜를 선택해 주세요', true); $('#bfDate').focus(); return; }
    var b = {
      id: uid('bk'), storeId: store.id, name: sanitize(name), phone: $('#bfPhone').value.trim(),
      date: date, time: $('#bfTime').value, service: sanitize($('#bfService').value.trim()),
      memo: sanitize($('#bfMemo').value.trim()), status: 'wait', createdAt: new Date().toISOString()
    };
    state.bookings.push(b);
    saveState();
    $('#bfName').value = ''; $('#bfPhone').value = ''; $('#bfTime').value = ''; $('#bfService').value = ''; $('#bfMemo').value = '';
    renderAll();
    toast('예약을 추가했어요 · ' + b.name + ' (' + fmtDateDot(b.date) + ')');
  }

  function renderPricing() {
    $('#pricingGrid').innerHTML = PLANS.map(function (p) {
      return '<article class="plan' + (p.highlight ? ' highlight' : '') + '">' +
        (p.tag ? '<span class="plan-tag">' + esc(p.tag) + '</span>' : '') +
        '<div class="plan-name">' + esc(p.name) + '</div>' +
        '<div class="plan-price">' + esc(p.price) + (p.period ? ' <small>' + esc(p.period) + '</small>' : '') + '</div>' +
        '<ul>' + p.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
        '<button type="button" class="btn ' + (p.highlight ? 'btn-outline' : 'btn-outline') + ' btn-sm" data-plan="' + esc(p.name) + '">' +
          (p.current ? '지금 사용 중' : '출시 준비 중') + '</button>' +
      '</article>';
    }).join('');
  }

  function renderStoreSettings() {
    var rows = state.stores.map(function (s) {
      var active = s.id === state.activeStoreId;
      return '<div class="store-row" data-store-row="' + esc(s.id) + '">' +
        '<div class="store-info"><strong>' + esc(s.name) +
          (active ? ' <span class="pill pill-emerald">사용 중</span>' : '') +
          (s.isDemo ? ' <span class="pill pill-soft">샘플 매장</span>' : ' <span class="pill pill-soft">내 매장</span>') + '</strong>' +
          '<small>' + esc(s.industry || '업종 미입력') + ' · ' + esc(s.region || '지역 미입력') + ' · ☎ ' + esc(s.phone || '-') + '</small></div>' +
        '<div class="store-actions">' +
          (active ? '' : '<button type="button" class="btn btn-primary btn-sm" data-store-switch="' + esc(s.id) + '">이 매장으로 전환</button>') +
          '<button type="button" class="btn btn-outline btn-sm" data-store-reset="' + esc(s.id) + '">데이터 초기화</button>' +
        '</div>' +
      '</div>';
    }).join('');
    $('#storeSettings').innerHTML = rows +
      '<div class="store-tools">' +
        '<button type="button" class="btn btn-emerald btn-sm" data-new-store="1">+ 새 매장 등록</button>' +
        '<button type="button" class="btn btn-danger-outline btn-sm" data-reset-all="1">전체 초기화 (처음 샘플 상태로)</button>' +
      '</div>';
  }

  /* ============================================================
     매장 등록 모달 · 목표 수정 모달
     ============================================================ */
  function openNewStoreModal() {
    var html = '<form id="newStoreForm" autocomplete="off">' +
      '<div class="modal-grid">' +
        '<label class="field" style="grid-column:1/-1"><span>매장명 *</span><input type="text" id="nsName" maxlength="30" placeholder="예) 베이커리 온 (평촌)"></label>' +
        '<label class="field"><span>업종</span><input type="text" id="nsIndustry" maxlength="40" placeholder="예) 베이커리·디저트"></label>' +
        '<label class="field"><span>지역</span><input type="text" id="nsRegion" maxlength="20" placeholder="예) 평촌"></label>' +
        '<label class="field"><span>연락처</span><input type="tel" id="nsPhone" maxlength="20" placeholder="010-0000-0000"></label>' +
        '<label class="field"><span>월 목표 방문(건)</span><input type="number" id="nsGoal" min="1" max="999" value="20"></label>' +
        '<label class="field" style="grid-column:1/-1"><span>대표 혜택</span><input type="text" id="nsBenefits" maxlength="50" placeholder="예) 오픈 기념 20% 할인"></label>' +
        '<label class="field" style="grid-column:1/-1"><span>강조 포인트</span><input type="text" id="nsPoints" maxlength="70" placeholder="예) 매일 아침 구운 빵·주차 가능"></label>' +
        '<label class="field"><span>객단가(원)</span><input type="number" id="nsTicket" min="0" step="1000" value="30000"></label>' +
      '</div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-outline btn-sm" data-modal-cancel="1">취소</button>' +
        '<button type="submit" class="btn btn-emerald btn-sm" id="nsSubmit">매장 등록</button>' +
      '</div>' +
    '</form>';
    openModal('새 매장 등록', html);
    setTimeout(function () { var el = $('#nsName'); if (el) el.focus(); }, 30);
  }

  function submitNewStore() {
    var name = $('#nsName').value.trim();
    if (!name) { toast('매장명을 입력해 주세요', true); $('#nsName').focus(); return; }
    var store = {
      id: 'store-' + Date.now().toString(36),
      name: sanitize(name),
      industry: sanitize($('#nsIndustry').value.trim()),
      region: sanitize($('#nsRegion').value.trim()),
      phone: $('#nsPhone').value.trim(),
      benefits: sanitize($('#nsBenefits').value.trim()),
      points: sanitize($('#nsPoints').value.trim()),
      avgTicket: Math.max(0, Number($('#nsTicket').value || 0)),
      goal: Math.max(1, Number($('#nsGoal').value || 20)),
      isDemo: false, createdAt: new Date().toISOString()
    };
    state.stores.push(store);
    state.stats[store.id] = zeroStats();
    state.activeStoreId = store.id;
    ui.promos = null;
    ui.selectedCode = {};
    saveState();
    closeModal();
    fillPromoFromStore(true);
    renderPromoResults();
    renderAll();
    toast('「' + store.name + '」 매장을 등록했어요');
  }

  function openGoalModal() {
    var store = activeStore();
    var html = '<div class="field"><span>이번 달 목표 — 쿠폰 사용(방문) 건수</span>' +
      '<input type="number" id="goalInput" min="1" max="9999" value="' + (Number(store.goal) || 20) + '"></div>' +
      '<div class="modal-actions">' +
        '<button type="button" class="btn btn-outline btn-sm" data-modal-cancel="1">취소</button>' +
        '<button type="button" class="btn btn-primary btn-sm" id="goalSave">목표 저장</button>' +
      '</div>';
    openModal('월간 목표 수정', html);
    setTimeout(function () { var el = $('#goalInput'); if (el) el.select(); }, 30);
  }

  /* ============================================================
     초기화 · 전체 렌더
     ============================================================ */
  function resetStoreData(id) {
    var fresh = defaultState();
    var seedStore = fresh.stores.filter(function (s) { return s.id === id; })[0];
    if (seedStore) {
      state.stats[id] = fresh.stats[id];
      state.coupons = state.coupons.filter(function (c) { return c.storeId !== id; }).concat(fresh.coupons.filter(function (c) { return c.storeId === id; }));
      state.bookings = state.bookings.filter(function (b) { return b.storeId !== id; }).concat(fresh.bookings.filter(function (b) { return b.storeId === id; }));
    } else {
      state.stats[id] = zeroStats();
      state.coupons = state.coupons.filter(function (c) { return c.storeId !== id; });
      state.bookings = state.bookings.filter(function (b) { return b.storeId !== id; });
    }
    ui.selectedCode = {};
  }

  function renderAll() {
    renderStoreSelect();
    renderDashboard();
    renderCoupons();
    renderBookings();
    renderStoreSettings();
    drawPoster();
  }

  /* ============================================================
     클립보드
     ============================================================ */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.focus(); ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  /* ============================================================
     이벤트 바인딩
     ============================================================ */
  function bindEvents() {
    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () { setTab(b.dataset.tab); });
    });

    $('#storeSelect').addEventListener('change', function (e) {
      state.activeStoreId = e.target.value;
      ui.selectedCode = {};
      ui.promos = null;
      saveState();
      fillPromoFromStore(true);
      renderPromoResults();
      renderAll();
      setTab('dashboard');
      toast('「' + activeStore().name + '」(으)로 전환했어요');
    });

    $('#btnNewStore').addEventListener('click', openNewStoreModal);

    $$('[data-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var a = btn.dataset.action;
        if (a === 'go-promo') { setTab('promo'); var f = $('#pfBenefit'); if (f) f.focus(); }
        if (a === 'go-coupon-new') { setTab('coupon'); var t = $('#cfTitle'); if (t) { t.focus(); if (t.scrollIntoView) t.scrollIntoView({ block: 'center' }); } }
        if (a === 'go-check') { setTab('coupon'); var c = $('#checkCode'); if (c) { c.focus(); if (c.scrollIntoView) c.scrollIntoView({ block: 'center' }); } }
      });
    });

    $('#btnFillFromStore').addEventListener('click', function () { fillPromoFromStore(false); });
    $('#btnGenPromo').addEventListener('click', generatePromo);
    $('#btnDownloadPoster').addEventListener('click', downloadPoster);
    ['pfName', 'pfIndustry', 'pfRegion', 'pfBenefit', 'pfPoints'].forEach(function (id) {
      $('#' + id).addEventListener('input', drawPoster);
    });

    $('#promoResults').addEventListener('click', function (e) {
      var cp = e.target.closest('[data-copy-promo]');
      if (cp) {
        var idx = Number(cp.dataset.copyPromo);
        var m = ui.promos && ui.promos[idx];
        if (!m) return;
        copyText(m.text).then(function (ok) {
          if (ok) {
            cp.classList.add('copied');
            cp.textContent = '✓ 복사됨';
            setTimeout(function () { cp.classList.remove('copied'); cp.textContent = '📋 복사'; }, 1500);
            toast('「' + m.title + '」 문구를 복사했어요');
          } else toast('복사에 실패했어요. 길게 눌러 직접 복사해 주세요', true);
        });
        return;
      }
      if (e.target.closest('[data-goto-poster]')) {
        var pc = $('#posterCard');
        if (pc && pc.scrollIntoView) pc.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    $('#btnCreateCoupon').addEventListener('click', createCoupon);
    $('#btnCheckCode').addEventListener('click', function () { doRedeem($('#checkCode').value, 'check'); });
    $('#checkCode').addEventListener('input', function (e) {
      e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    });
    $('#checkCode').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); doRedeem($('#checkCode').value, 'check'); }
    });

    $('#couponList').addEventListener('click', function (e) {
      var chip = e.target.closest('[data-chip]');
      if (chip) {
        var parts = chip.dataset.chip.split(':');
        var c = state.coupons.filter(function (x) { return x.id === parts[0]; })[0];
        if (c && c.codes[Number(parts[1])]) {
          ui.selectedCode[c.id] = c.codes[Number(parts[1])].code;
          renderCoupons();
        }
        return;
      }
      var rd = e.target.closest('[data-redeem]');
      if (rd) {
        var coupon = state.coupons.filter(function (x) { return x.id === rd.dataset.redeem; })[0];
        if (!coupon) return;
        var sel = selectedEntry(coupon);
        doRedeem(sel.code, 'list');
        return;
      }
      var pv = e.target.closest('[data-preview]');
      if (pv) { openPreview(pv.dataset.preview); return; }
      var cc = e.target.closest('[data-copy-code]');
      if (cc) {
        copyText(cc.dataset.copyCode).then(function (ok) {
          toast(ok ? '코드 ' + cc.dataset.copyCode + ' 를 복사했어요' : '복사에 실패했어요', !ok);
        });
      }
    });

    $('#btnAddBooking').addEventListener('click', addBooking);
    $('#bookingList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-bstatus]');
      if (!b) return;
      var item = state.bookings.filter(function (x) { return x.id === b.dataset.id; })[0];
      if (!item) return;
      item.status = b.dataset.bstatus;
      saveState();
      renderAll();
      toast('예약 상태를 「' + (STATUS_LABEL[item.status] || item.status) + '」(으)로 바꿨어요');
    });

    $('#btnEditGoal').addEventListener('click', openGoalModal);
    $('#pricingGrid').addEventListener('click', function (e) {
      var b = e.target.closest('[data-plan]');
      if (!b) return;
      if (b.dataset.plan === '무료') toast('지금 무료 요금제를 사용 중이에요');
      else toast('요금제 결제는 출시 준비 중이에요. 지금은 무료로 모두 사용할 수 있어요.');
    });

    $('#storeSettings').addEventListener('click', function (e) {
      var sw = e.target.closest('[data-store-switch]');
      if (sw) {
        state.activeStoreId = sw.dataset.storeSwitch;
        ui.selectedCode = {};
        ui.promos = null;
        saveState();
        fillPromoFromStore(true);
        renderPromoResults();
        renderAll();
        toast('「' + activeStore().name + '」(으)로 전환했어요');
        return;
      }
      var rs = e.target.closest('[data-store-reset]');
      if (rs) {
        var id = rs.dataset.storeReset;
        var st = state.stores.filter(function (s) { return s.id === id; })[0];
        if (!st) return;
        openModal('매장 데이터 초기화', '<p style="font-size:14px">「<strong>' + esc(st.name) + '</strong>」의 쿠폰·예약·실적을 ' +
          (st.isDemo ? '처음 샘플 상태로' : '모두 0으로') + ' 되돌릴까요? 이 작업은 되돌릴 수 없어요.</p>' +
          '<div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" data-modal-cancel="1">취소</button>' +
          '<button type="button" class="btn btn-danger-outline btn-sm" data-confirm-reset-store="' + esc(id) + '">초기화</button></div>');
        return;
      }
      if (e.target.closest('[data-new-store]')) { openNewStoreModal(); return; }
      if (e.target.closest('[data-reset-all]')) {
        openModal('전체 초기화', '<p style="font-size:14px">모든 매장·쿠폰·예약 기록을 지우고 <strong>처음 샘플 상태</strong>로 되돌릴까요?</p>' +
          '<div class="modal-actions"><button type="button" class="btn btn-outline btn-sm" data-modal-cancel="1">취소</button>' +
          '<button type="button" class="btn btn-danger-outline btn-sm" data-confirm-reset-all="1">전체 초기화</button></div>');
      }
    });

    $('#modalClose').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', function (e) {
      if (e.target === $('#modal')) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#modal').hidden) closeModal();
    });

    $('#modalBody').addEventListener('click', function (e) {
      if (e.target.closest('[data-modal-cancel]')) { closeModal(); return; }
      var cs = e.target.closest('[data-confirm-reset-store]');
      if (cs) {
        resetStoreData(cs.dataset.confirmResetStore);
        saveState();
        closeModal();
        renderAll();
        toast('매장 데이터를 초기화했어요');
        return;
      }
      if (e.target.closest('[data-confirm-reset-all]')) {
        try { localStorage.removeItem(STORAGE_KEY); } catch (err) {}
        state = defaultState();
        saveState();
        ui.selectedCode = {};
        ui.promos = null;
        closeModal();
        fillPromoFromStore(true);
        renderPromoResults();
        renderAll();
        toast('처음 샘플 상태로 되돌렸어요');
        return;
      }
      var cc = e.target.closest('[data-copy-code]');
      if (cc) {
        copyText(cc.dataset.copyCode).then(function (ok) { toast(ok ? '코드를 복사했어요' : '복사에 실패했어요', !ok); });
        return;
      }
      var tel = e.target.closest('[data-tel]');
      if (tel) { e.preventDefault(); toast('전화 연결: ' + (activeStore().phone || '')); }
    });

    $('#modalBody').addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'newStoreForm') { e.preventDefault(); submitNewStore(); }
    });
    $('#modalBody').addEventListener('click', function (e) {
      if (e.target && e.target.id === 'goalSave') {
        var v = Math.max(1, Number($('#goalInput').value || 20));
        activeStore().goal = v;
        saveState();
        closeModal();
        renderDashboard();
        toast('월간 목표를 ' + v + '건으로 정했어요');
      }
    });

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { renderFunnel(storeStats(activeStore().id)); }, 150);
    });
  }

  /* ============================================================
     초기화
     ============================================================ */
  function init() {
    var now = new Date();
    $('#cfExpire').value = dateStr(addDays(now, 30));
    $('#bfDate').value = dateStr(addDays(now, 1));

    bindEvents();
    renderPricing();
    fillPromoFromStore(true);
    renderPromoResults();
    renderAll();

    // ?c=CODE 로 열면 손님용 쿠폰 화면 바로 표시
    try {
      var params = new URLSearchParams(location.search);
      var code = (params.get('c') || '').toUpperCase();
      if (/^[A-Z0-9]{6}$/.test(code)) {
        var hit = null;
        state.coupons.forEach(function (c) { c.codes.forEach(function (cd) { if (cd.code === code) hit = { c: c, cd: cd }; }); });
        if (hit) {
          if (hit.c.storeId !== state.activeStoreId) {
            state.activeStoreId = hit.c.storeId; ui.selectedCode = {}; saveState(); fillPromoFromStore(true); renderAll();
          }
          openPreview(hit.c.id);
        }
      }
    } catch (e) { /* URL 파라미터 처리 실패는 무시 */ }

    // PWA 서비스 워커
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* 오프라인 미지원 환경 무시 */ });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
