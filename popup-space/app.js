/* 팝업스페이스 (PopUp Space) — 공실 상가 주말 팝업 운영 데스크
   외부 의존 0 · 모든 데이터는 브라우저 localStorage에만 저장 */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var STORAGE_KEY = 'popupspace-v1';
  var TYPE_KEYS = ['handmade', 'goods', 'exhibit', 'experience', 'rest'];
  var TYPE_LABEL = { handmade: '핸드메이드', goods: '소품', exhibit: '전시', experience: '체험', rest: '휴게존' };
  var BOOTH_MIN = 4, BOOTH_MAX = 12;
  var DEFAULT_SIM = { pyeong: 20, sat: true, sun: true, perMonth: 4, model: 'rent', rent: 30000, avgSales: 150000, rate: 10, ownerPct: 30, opsCost: 200000 };
  var CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
  var XSS = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return XSS[c]; }); }
  function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
  function clampInt(v, min, max, def) { var n = Number(v); if (!isFinite(n)) return def; return clamp(Math.round(n), min, max); }
  function toInt(v, def) { var n = parseInt(String(v).replace(/[^0-9-]/g, ''), 10); return isFinite(n) ? n : def; }
  function sum(arr) { return arr.reduce(function (a, b) { return a + (Number(b) || 0); }, 0); }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function won(n) { return fmt(n) + '원'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISO(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); if (!m) return null; return new Date(+m[1], +m[2] - 1, +m[3]); }
  function dateLabel(iso) {
    var d = parseISO(iso);
    if (!d) return '날짜 미정';
    var names = ['일', '월', '화', '수', '목', '금', '토'];
    return iso + ' (' + names[d.getDay()] + ')';
  }
  function nextSaturday(addWeeks) {
    var now = new Date();
    now.setHours(12, 0, 0, 0);
    var diff = (6 - now.getDay() + 7) % 7;
    now.setDate(now.getDate() + diff + 7 * (addWeeks || 0));
    return ymd(now);
  }
  function lastSaturday(addWeeksBack) {
    var now = new Date();
    now.setHours(12, 0, 0, 0);
    var diff = (now.getDay() - 6 + 7) % 7 + 7 * (addWeeksBack || 0);
    now.setDate(now.getDate() - diff);
    return ymd(now);
  }
  function uid() { return 's' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36); }

  // ─────────────────────────────── 상태 ───────────────────────────────
  function newBooth() { return { type: '', power: false, nonFood: true, paid: false, seller: '' }; }
  function makeBooths(n) { var a = []; for (var i = 0; i < n; i++) a.push(newBooth()); return a; }
  function makeRounds() { var a = []; for (var i = 0; i < 6; i++) a.push({ date: '', sellers: 0, visitors: 0, revenue: 0, repeat: 0 }); return a; }
  function defaultState() {
    return { sim: Object.assign({}, DEFAULT_SIM), booths: makeBooths(8), sellers: [], rounds: makeRounds(), checks: {} };
  }
  function normalizeState(raw) {
    var st = defaultState();
    if (!raw || typeof raw !== 'object') return st;
    if (raw.sim && typeof raw.sim === 'object') {
      var s = raw.sim, d = DEFAULT_SIM;
      st.sim.pyeong = clampInt(s.pyeong, 10, 30, d.pyeong);
      var sat = s.sat !== false, sun = s.sun !== false;
      if (!sat && !sun) { sat = true; sun = true; }
      st.sim.sat = sat; st.sim.sun = sun;
      st.sim.perMonth = [2, 4, 5].indexOf(+s.perMonth) >= 0 ? +s.perMonth : d.perMonth;
      st.sim.model = s.model === 'commission' ? 'commission' : 'rent';
      st.sim.rent = clampInt(s.rent, 0, 500000, d.rent);
      st.sim.avgSales = clampInt(s.avgSales, 0, 10000000, d.avgSales);
      st.sim.rate = clampInt(s.rate, 5, 20, d.rate);
      st.sim.ownerPct = clampInt(s.ownerPct, 10, 60, d.ownerPct);
      st.sim.opsCost = clampInt(s.opsCost, 0, 5000000, d.opsCost);
    }
    if (Array.isArray(raw.booths) && raw.booths.length >= BOOTH_MIN) {
      st.booths = raw.booths.slice(0, BOOTH_MAX).map(function (b) {
        b = b || {};
        return {
          type: TYPE_KEYS.indexOf(b.type) >= 0 ? b.type : '',
          power: !!b.power,
          nonFood: b.nonFood !== false,
          paid: !!b.paid,
          seller: typeof b.seller === 'string' ? b.seller.slice(0, 24) : ''
        };
      });
    }
    if (Array.isArray(raw.sellers)) {
      st.sellers = raw.sellers.filter(function (x) { return x && typeof x.name === 'string' && x.name.trim(); }).map(function (x) {
        return {
          id: typeof x.id === 'string' && x.id ? x.id : uid(),
          name: x.name.slice(0, 30),
          item: typeof x.item === 'string' ? x.item.slice(0, 40) : '',
          phone: typeof x.phone === 'string' ? x.phone.slice(0, 20) : '',
          date: typeof x.date === 'string' ? x.date.slice(0, 10) : '',
          booth: typeof x.booth === 'string' ? x.booth : '',
          fee: clampInt(x.fee, 0, 5000000, 0),
          paid: !!x.paid,
          checkedIn: !!x.checkedIn
        };
      });
    }
    if (Array.isArray(raw.rounds)) {
      st.rounds = makeRounds().map(function (def, i) {
        var r = raw.rounds[i] || {};
        return {
          date: typeof r.date === 'string' ? r.date.slice(0, 10) : '',
          sellers: clampInt(r.sellers, 0, 99, 0),
          visitors: clampInt(r.visitors, 0, 1000000, 0),
          revenue: clampInt(r.revenue, 0, 1000000000, 0),
          repeat: clampInt(r.repeat, 0, 99, 0)
        };
      });
    }
    if (raw.checks && typeof raw.checks === 'object') {
      Object.keys(raw.checks).forEach(function (k) { if (raw.checks[k]) st.checks[k] = true; });
    }
    return st;
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalizeState(JSON.parse(raw));
    } catch (e) { return defaultState(); }
  }

  var state = loadState();
  var sellerFilter = 'all';
  var sellerQuery = '';
  var selectedPalette = '';
  var boothEditIndex = -1;
  var sellerEditId = null;
  var proposalMode = 'sms';
  var saveChipTimer = null;
  var toastTimer = null;

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 공간 부족 등은 조용히 무시 */ }
    var chip = $('#save-chip');
    if (chip) {
      chip.classList.add('is-on');
      clearTimeout(saveChipTimer);
      saveChipTimer = setTimeout(function () { chip.classList.remove('is-on'); }, 1200);
    }
  }

  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2800);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }
  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try {
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        if (ok) resolve(); else reject(new Error('copy failed'));
      } catch (e) {
        document.body.removeChild(ta);
        reject(e);
      }
    });
  }

  // ─────────────────────────────── 탭 ───────────────────────────────
  var TAB_NAMES = ['sim', 'booths', 'sellers', 'guide'];
  var tabButtons = $$('.tab');
  var panels = $$('.panel');

  function selectTab(name, opts) {
    if (TAB_NAMES.indexOf(name) === -1) name = 'sim';
    tabButtons.forEach(function (b) {
      var on = b.dataset.tab === name;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    panels.forEach(function (p) { p.hidden = p.dataset.panel !== name; });
    if (!opts || !opts.noHistory) {
      try { history.replaceState(null, '', location.pathname + location.search + (name === 'sim' ? '' : '#' + name)); } catch (e) { /* file:// 등 */ }
    }
    if (!opts || !opts.noScroll) window.scrollTo(0, 0);
  }
  function initTabs() {
    tabButtons.forEach(function (b, idx) {
      b.addEventListener('click', function () { selectTab(b.dataset.tab); });
      b.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
        e.preventDefault();
        var next = idx;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabButtons.length;
        if (e.key === 'ArrowLeft') next = (idx - 1 + tabButtons.length) % tabButtons.length;
        if (e.key === 'Home') next = 0;
        if (e.key === 'End') next = tabButtons.length - 1;
        tabButtons[next].focus();
        selectTab(tabButtons[next].dataset.tab);
      });
    });
    window.addEventListener('hashchange', function () {
      var h = (location.hash || '').replace('#', '');
      if (TAB_NAMES.indexOf(h) >= 0) selectTab(h, { noHistory: true });
    });
    var start = (location.hash || '').replace('#', '');
    selectTab(TAB_NAMES.indexOf(start) >= 0 ? start : 'sim', { noHistory: true, noScroll: true });
  }

  // ─────────────────────────── 수익 시뮬레이터 ───────────────────────────
  var el = {};
  function cacheEls() {
    el.pyeong = $('#sim-pyeong'); el.pyeongOut = $('#sim-pyeong-out'); el.pyeongHint = $('#sim-pyeong-hint');
    el.daySat = $('#sim-day-sat'); el.daySun = $('#sim-day-sun');
    el.perMonth = $('#sim-permonth'); el.boothsSim = $('#sim-booths'); el.boothsPlan = $('#plan-count');
    el.rent = $('#sim-rent'); el.sales = $('#sim-sales'); el.rate = $('#sim-rate'); el.rateOut = $('#sim-rate-out');
    el.owner = $('#sim-owner'); el.ops = $('#sim-ops');
    el.rentFields = $('#sim-rent-fields'); el.commFields = $('#sim-commission-fields');
    el.summary = $('#sim-summary');
    el.outRevenueLabel = $('#out-revenue-label'); el.outRevenue = $('#out-revenue'); el.outRevenueSub = $('#out-revenue-sub');
    el.outOwnerLabel = $('#out-owner-label'); el.outOwner = $('#out-owner'); el.outOwnerSub = $('#out-owner-sub');
    el.outOperator = $('#out-operator'); el.outOperatorSub = $('#out-operator-sub'); el.statOperator = $('#stat-operator');
    el.splitOwner = $('#split-owner'); el.splitOps = $('#split-ops'); el.splitOp = $('#split-op');
    el.splitBar = $('#split-bar'); el.splitLegend = $('#split-legend');
    el.shareOut = $('#sim-share-out');
    el.autoBooths = $('#sim-auto-booths');
    el.proposalText = $('#proposal-text');
  }

  function boothCount() { return state.booths.length; }
  function daysCount(s) { return (s.sat ? 1 : 0) + (s.sun ? 1 : 0) || 1; }
  function daysKo(s) { return s.sat && s.sun ? '토·일' : (s.sat ? '토요일' : '일요일'); }
  function daysLong(s) { return s.sat && s.sun ? '토·일 2일' : (s.sat ? '토요일 1일' : '일요일 1일'); }
  function recommendedBooths(pyeong) { return clamp(Math.round(pyeong * 0.4), BOOTH_MIN, BOOTH_MAX); }

  function calcSim(s, bc) {
    var days = daysCount(s);
    var pool, revenueSub, gmv = 0;
    if (s.model === 'rent') {
      pool = bc * s.rent * days * s.perMonth;
      revenueSub = '부스 ' + bc + '개 × ' + fmt(s.rent) + '원 × ' + days + '일 × ' + s.perMonth + '회';
    } else {
      gmv = bc * s.avgSales * days * s.perMonth;
      pool = Math.round(gmv * s.rate / 100);
      revenueSub = '셀러 전체 매출 ' + won(gmv) + ' × 수수료율 ' + s.rate + '%';
    }
    var owner = Math.round(pool * s.ownerPct / 100);
    var operatorShare = pool - owner;
    var ops = s.opsCost;
    var operatorNet = operatorShare - ops;
    var margin = pool > 0 ? operatorNet / pool * 100 : 0;
    return { days: days, pool: pool, owner: owner, operatorShare: operatorShare, ops: ops, operatorNet: operatorNet, margin: margin, gmv: gmv, revenueSub: revenueSub };
  }

  function buildProposal() {
    var s = state.sim, bc = boothCount(), c = calcSim(s, bc);
    var days = daysCount(s);
    var dKo = daysKo(s), dLong = daysLong(s);
    var share = s.ownerPct + ' : ' + (100 - s.ownerPct);
    var perBooth = (s.pyeong / bc).toFixed(1);
    var modelKor = s.model === 'rent' ? '부스 임대료' : '매출 수수료 ' + s.rate + '%';
    var revLine = s.model === 'rent'
      ? '부스 ' + bc + '개 × ' + fmt(s.rent) + '원/일 × ' + days + '일 × 월 ' + s.perMonth + '회'
      : '셀러 전체 매출 ' + won(c.gmv) + ' × 수수료율 ' + s.rate + '%';

    var sms = [
      '[하우스온 팝업스페이스] 대표님, ' + s.pyeong + '평 공실 상가를 주말 팝업스페이스로 운영하는 제안을 드립니다.',
      '',
      '· 무보증금 · 무료 환기·청소(운영팀이 매주 관리)',
      '· ' + dKo + ' 주말 운영 · 월 ' + s.perMonth + '회 · 부스 ' + bc + '개(' + modelKor + ')',
      '· 예상 월 매출 ' + won(c.pool) + ' → 건물주 월 수익 ' + won(c.owner) + '(' + s.ownerPct + '%), 연 ' + won(c.owner * 12),
      '· 평일 영업 방해 없음 · 비식품 위주(핸드메이드·소품·전시·체험)',
      '· 전대 동의서·원상복구·보험까지 문서로 정리',
      '',
      '임대료 없이 비어 있던 공간이 주말마다 사람과 수익이 됩니다. 공간만 내주시면 운영·셀러 모집·청소는 저희가 맡습니다.',
      '하우스온 팝업스페이스 010-3001-4507'
    ].join('\n');

    var doc = [
      '■ 공실 상가 주말 팝업스페이스 제안서',
      '하우스온 팝업스페이스 · ' + s.pyeong + '평 · ' + dLong + ' · 월 ' + s.perMonth + '회 · 부스 ' + bc + '개',
      '',
      '1. 제안 배경',
      '장기 공실 상가는 임대료 0원이어도 관리비·냉난방·훼손·보안 부담이 계속됩니다. 주말 ' + days + '일만 팝업·플리마켓 공간으로 쪼개 운영하면 빈 공간에 유동인구와 매출이 생기고, 다음 임차인에게도 \'사람이 오는 상가\'라는 인상을 남깁니다.',
      '',
      '2. 운영 방식',
      '· 기간: ' + dKo + ' 주말 한정, 월 ' + s.perMonth + '회',
      '· 구성: 부스 ' + bc + '개(부스당 약 ' + perBooth + '평) — 핸드메이드 · 소품 · 전시 · 체험 · 휴게존',
      '· 셀러: 운영팀이 모집·선정·안내, 입금 확인 후 배치',
      '· 평일: 시설 점검·환기·청소 후 원상 유지',
      '',
      '3. 수익 구조 (무보증금 · 수익 배분 ' + share + ')',
      '· 예상 월 매출(분배 풀): ' + won(c.pool),
      '  - 계산: ' + revLine,
      '· 건물주(' + s.ownerPct + '%): 월 ' + won(c.owner) + ' · 연 ' + won(c.owner * 12),
      '· 운영자(' + (100 - s.ownerPct) + '%): 월 ' + won(c.operatorShare) + ' − 운영비 ' + won(c.ops) + ' = 순수익 ' + won(c.operatorNet),
      '· 보증금 없음 · 초기 투자비 없음',
      '',
      '4. 건물주 혜택',
      '· 무료 환기·청소: 운영팀이 매주 운영 전후 환기·청소·쓰레기 정리',
      '· 유동인구 유입: 주말 방문객이 상가 앞 상권과 다음 임대 상담으로 이어짐',
      '· 원상복구: 운영 전 사진 기록, 철거 후 원상 사진·확인',
      '· 비식품 위주: 위생·악취·조리시설 부담 최소화',
      '',
      '5. 안전·법적 장치',
      '· 임대인 서면 전대 동의서(상가건물임대차보호법 제13조) 징구',
      '· 전대 기간·면적·운영 시간 명시, 보증금 0원 합의',
      '· 소화기·피난통로·전기 과부하 점검, 행사 배상책임 보험 확인',
      '· 식품 판매는 영업신고·위생 요건 확인 뒤 최소화',
      '',
      '6. 요청 사항',
      '공간 답사 30분이면 충분합니다. 가능하시면 이번 주말 중 방문 시간을 회신 부탁드립니다.',
      '문의: 하우스온 팝업스페이스 010-3001-4507'
    ].join('\n');

    return { sms: sms, doc: doc };
  }

  function renderProposal() {
    var p = buildProposal();
    if (el.proposalText) el.proposalText.textContent = proposalMode === 'sms' ? p.sms : p.doc;
  }

  function renderSim() {
    var s = state.sim, bc = boothCount(), c = calcSim(s, bc), d = daysCount(s);
    var mm = Math.round(s.pyeong * 3.3058);
    if (el.pyeongOut) el.pyeongOut.textContent = s.pyeong + '평';
    if (el.pyeongHint) el.pyeongHint.textContent = '약 ' + mm + '㎡ · 부스당 ' + (s.pyeong / bc).toFixed(1) + '평';
    if (el.summary) el.summary.textContent = s.pyeong + '평 · ' + daysKo(s) + ' ' + d + '일 · 월 ' + s.perMonth + '회 · ' + bc + '부스';
    if (el.rateOut) el.rateOut.textContent = s.rate + '%';

    if (el.outRevenueLabel) el.outRevenueLabel.textContent = '월 예상 매출 (분배 풀)';
    if (el.outRevenue) el.outRevenue.textContent = won(c.pool);
    if (el.outRevenueSub) el.outRevenueSub.textContent = c.revenueSub;
    if (el.outOwnerLabel) el.outOwnerLabel.textContent = '건물주 월 수익 (' + s.ownerPct + '%)';
    if (el.outOwner) el.outOwner.textContent = won(c.owner);
    if (el.outOwnerSub) el.outOwnerSub.textContent = '연 ' + won(c.owner * 12) + ' · 공실 0원 대비';
    if (el.outOperator) el.outOperator.textContent = won(c.operatorNet);
    if (el.outOperatorSub) el.outOperatorSub.textContent = '배분 ' + won(c.operatorShare) + ' − 운영비 ' + won(c.ops);
    if (el.statOperator) el.statOperator.classList.toggle('is-neg', c.operatorNet < 0);

    var ownerW = c.pool > 0 ? c.owner / c.pool * 100 : 0;
    var opsW = c.pool > 0 ? Math.min(100 - ownerW, c.ops / c.pool * 100) : 0;
    var netW = Math.max(0, 100 - ownerW - opsW);
    if (el.splitOwner) el.splitOwner.style.width = ownerW.toFixed(1) + '%';
    if (el.splitOps) el.splitOps.style.width = opsW.toFixed(1) + '%';
    if (el.splitOp) el.splitOp.style.width = netW.toFixed(1) + '%';
    if (el.splitBar) el.splitBar.setAttribute('aria-label', '건물주 ' + s.ownerPct + '% ' + won(c.owner) + ', 운영비 ' + won(c.ops) + ', 운영자 순수익 ' + won(c.operatorNet));
    if (el.splitLegend) {
      el.splitLegend.innerHTML =
        '<span><i class="i-owner"></i>건물주 ' + s.ownerPct + '% · ' + won(c.owner) + '</span>' +
        '<span><i class="i-ops"></i>운영비 ' + won(c.ops) + '</span>' +
        '<span><i class="i-op"></i>운영자 순수익 ' + won(c.operatorNet) + '</span>';
    }
    if (el.shareOut) el.shareOut.textContent = '건물주 ' + s.ownerPct + '% · 운영자 ' + (100 - s.ownerPct) + '%';

    $$('#sim-form [data-model]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.model === s.model ? 'true' : 'false'); });
    $$('#sim-form [data-owner]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.owner === s.ownerPct ? 'true' : 'false'); });
    $$('#sim-form [data-rent]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.rent === s.rent ? 'true' : 'false'); });
    if (el.rentFields) el.rentFields.hidden = s.model !== 'rent';
    if (el.commFields) el.commFields.hidden = s.model !== 'commission';
    if (el.autoBooths) el.autoBooths.textContent = '평수 추천: ' + recommendedBooths(s.pyeong) + '부스';
    if (el.boothsSim && document.activeElement !== el.boothsSim) el.boothsSim.value = bc;
    if (el.boothsPlan && document.activeElement !== el.boothsPlan) el.boothsPlan.value = bc;

    renderProposal();
    renderSellerKPIs();
    renderSettle();
  }

  function syncSimInputs() {
    var s = state.sim;
    if (el.pyeong) el.pyeong.value = s.pyeong;
    if (el.daySat) el.daySat.checked = s.sat;
    if (el.daySun) el.daySun.checked = s.sun;
    if (el.perMonth) el.perMonth.value = String(s.perMonth);
    if (el.boothsSim) el.boothsSim.value = boothCount();
    if (el.boothsPlan) el.boothsPlan.value = boothCount();
    if (el.rent) el.rent.value = s.rent;
    if (el.sales) el.sales.value = s.avgSales;
    if (el.rate) el.rate.value = s.rate;
    if (el.owner) el.owner.value = s.ownerPct;
    if (el.ops) el.ops.value = s.opsCost;
    $$('#sim-form [data-model]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.model === s.model ? 'true' : 'false'); });
    if (el.rentFields) el.rentFields.hidden = s.model !== 'rent';
    if (el.commFields) el.commFields.hidden = s.model !== 'commission';
  }

  function clampNumberField(input, min, max, fallback) {
    var v = clampInt(input.value, min, max, fallback);
    input.value = v;
    return v;
  }

  function initSim() {
    el.pyeong.addEventListener('input', function () {
      state.sim.pyeong = clampInt(el.pyeong.value, 10, 30, 20);
      renderSim(); save();
    });
    [el.daySat, el.daySun].forEach(function (cb) {
      cb.addEventListener('change', function () {
        if (!el.daySat.checked && !el.daySun.checked) {
          cb.checked = true;
          toast('주말 운영일은 최소 하루가 필요해요.');
        }
        state.sim.sat = el.daySat.checked;
        state.sim.sun = el.daySun.checked;
        renderSim(); save();
      });
    });
    el.perMonth.addEventListener('change', function () {
      var v = +el.perMonth.value;
      state.sim.perMonth = [2, 4, 5].indexOf(v) >= 0 ? v : 4;
      renderSim(); save();
    });

    [el.boothsSim, el.boothsPlan].forEach(function (inp) {
      inp.addEventListener('change', function () {
        resizeBooths(clampInt(inp.value, BOOTH_MIN, BOOTH_MAX, boothCount()));
        inp.value = boothCount();
      });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); } });
    });
    $('#sim-booths-minus').addEventListener('click', function () { resizeBooths(boothCount() - 1); });
    $('#sim-booths-plus').addEventListener('click', function () { resizeBooths(boothCount() + 1); });
    $('#plan-minus').addEventListener('click', function () { resizeBooths(boothCount() - 1); });
    $('#plan-plus').addEventListener('click', function () { resizeBooths(boothCount() + 1); });
    el.autoBooths.addEventListener('click', function () {
      var rec = recommendedBooths(state.sim.pyeong);
      resizeBooths(rec);
      toast(state.sim.pyeong + '평 기준 ' + rec + '부스로 맞췄어요.');
    });

    $$('#sim-form [data-model]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.sim.model = b.dataset.model === 'commission' ? 'commission' : 'rent';
        renderSim(); save();
      });
    });
    el.rent.addEventListener('input', function () { state.sim.rent = Math.max(0, toInt(el.rent.value, 0)); renderSim(); save(); });
    el.rent.addEventListener('change', function () { state.sim.rent = clampNumberField(el.rent, 0, 500000, 30000); renderSim(); save(); });
    $$('#sim-form [data-rent]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.sim.rent = +b.dataset.rent;
        el.rent.value = state.sim.rent;
        renderSim(); save();
      });
    });
    el.sales.addEventListener('input', function () { state.sim.avgSales = Math.max(0, toInt(el.sales.value, 0)); renderSim(); save(); });
    el.sales.addEventListener('change', function () { state.sim.avgSales = clampNumberField(el.sales, 0, 10000000, 150000); renderSim(); save(); });
    el.rate.addEventListener('input', function () { state.sim.rate = clampInt(el.rate.value, 5, 20, 10); renderSim(); save(); });
    el.owner.addEventListener('input', function () { state.sim.ownerPct = clampInt(el.owner.value, 10, 60, 30); renderSim(); save(); });
    $$('#sim-form [data-owner]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.sim.ownerPct = +b.dataset.owner;
        el.owner.value = state.sim.ownerPct;
        renderSim(); save();
      });
    });
    el.ops.addEventListener('input', function () { state.sim.opsCost = Math.max(0, toInt(el.ops.value, 0)); renderSim(); save(); });
    el.ops.addEventListener('change', function () { state.sim.opsCost = clampNumberField(el.ops, 0, 5000000, 200000); renderSim(); save(); });

    $$('[data-proposal]').forEach(function (b) {
      b.addEventListener('click', function () {
        proposalMode = b.dataset.proposal === 'doc' ? 'doc' : 'sms';
        $$('[data-proposal]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        renderProposal();
        if (el.proposalText) el.proposalText.scrollTop = 0;
      });
    });
    $('#btn-copy-proposal').addEventListener('click', function () {
      var p = buildProposal();
      var text = proposalMode === 'sms' ? p.sms : p.doc;
      copyText(text).then(function () {
        toast((proposalMode === 'sms' ? '문자용' : '제안서용') + ' 제안 문구를 복사했어요. 문자·카톡에 붙여넣으세요.');
      }).catch(function () {
        toast('복사가 막혔어요. 아래 문구를 길게 눌러 직접 복사해 주세요.');
        if (el.proposalText) el.proposalText.focus();
      });
    });
  }

  // ─────────────────────────────── 부스 배치 ───────────────────────────────
  function boothCode(i) { return 'A' + (i + 1); }

  function resizeBooths(n) {
    n = clampInt(n, BOOTH_MIN, BOOTH_MAX, boothCount());
    var old = boothCount();
    if (n === old) { syncBoothNumbers(); return; }
    if (n < old) {
      var removed = state.booths.slice(n);
      var dirty = removed.some(function (b) { return b.type || b.seller || b.paid || b.power; });
      if (dirty && !window.confirm('줄어드는 부스 ' + (old - n) + '칸에 배정 내용이 있어요. 줄일까요?')) {
        syncBoothNumbers();
        return;
      }
      state.booths = state.booths.slice(0, n);
    } else {
      for (var i = old; i < n; i++) state.booths.push(newBooth());
    }
    var codes = state.booths.map(function (_, i) { return boothCode(i); });
    state.sellers.forEach(function (s) { if (s.booth && codes.indexOf(s.booth) === -1) s.booth = ''; });
    syncBoothNumbers();
    renderBooths();
    renderSim();
    renderSellers();
    save();
  }
  function syncBoothNumbers() {
    if (el.boothsSim && document.activeElement !== el.boothsSim) el.boothsSim.value = boothCount();
    if (el.boothsPlan && document.activeElement !== el.boothsPlan) el.boothsPlan.value = boothCount();
  }

  function setBoothType(i, type) {
    if (i < 0 || i >= boothCount()) return;
    var b = state.booths[i];
    b.type = TYPE_KEYS.indexOf(type) >= 0 ? type : '';
    if (!b.type) { b.power = false; b.nonFood = true; b.paid = false; b.seller = ''; }
    renderBooths();
    save();
  }

  function renderBooths() {
    var grid = $('#booth-grid');
    if (!grid) return;
    grid.innerHTML = '';
    var counts = {};
    TYPE_KEYS.forEach(function (k) { counts[k] = 0; });

    state.booths.forEach(function (b, i) {
      if (b.type && counts[b.type] != null) counts[b.type]++;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'booth ' + (b.type ? 'is-' + b.type : 'is-empty') + (b.type && b.paid ? ' is-paid' : '');
      btn.dataset.index = String(i);
      var label = boothCode(i) + ' 부스, ' + (b.type ? TYPE_LABEL[b.type] : '미배정') +
        (b.type ? ', ' + (b.paid ? '입금완료' : '입금 대기') : '') +
        (b.power ? ', 전력 있음' : '') +
        (b.type && b.nonFood === false ? ', 식품 판매' : '') +
        (b.seller ? ', ' + b.seller : '') + ' — 눌러서 편집';
      btn.setAttribute('aria-label', label);
      btn.innerHTML =
        '<span class="booth-top"><span class="booth-code">' + boothCode(i) + '</span><span class="booth-flags">' +
          (b.power ? '<span class="flag-power" title="전력(콘센트) 있음"><span class="sr-only">전력 있음 </span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" fill="currentColor"/></svg></span>' : '') +
          (b.type && b.nonFood === false ? '<span class="flag-food">식품</span>' : '') +
        '</span></span>' +
        (b.type
          ? '<span class="booth-type">' + esc(TYPE_LABEL[b.type]) + '</span>' +
            '<span class="booth-seller">' + esc(b.seller || '셀러 미정') + '</span>' +
            '<span class="booth-foot"><span class="pill ' + (b.paid ? 'pill-paid' : 'pill-wait') + '">' + (b.paid ? '입금완료' : '입금 대기') + '</span></span>'
          : '<span class="booth-type">비어 있음</span>' +
            '<span class="booth-seller">눌러서 배정</span>' +
            '<span class="booth-foot"><span class="pill pill-empty">미배정</span></span>');
      grid.appendChild(btn);
    });

    $$('.palette-item').forEach(function (pi) {
      var t = pi.dataset.type;
      var c = $('.pcount', pi);
      if (c) c.textContent = counts[t] || 0;
      pi.setAttribute('aria-pressed', selectedPalette === t ? 'true' : 'false');
    });

    var assigned = state.booths.filter(function (b) { return b.type; }).length;
    var paid = state.booths.filter(function (b) { return b.type && b.paid; }).length;
    var power = state.booths.filter(function (b) { return b.power; }).length;
    var food = state.booths.filter(function (b) { return b.type && b.nonFood === false; }).length;
    $('#plan-assigned').textContent = assigned + ' / ' + state.booths.length;
    $('#plan-paid').textContent = String(paid);
    $('#plan-power').textContent = String(power);
    $('#plan-empty').textContent = String(state.booths.length - assigned);

    var warn = $('#plan-food-warn');
    if (food > 0) {
      warn.hidden = false;
      warn.textContent = '식품 판매 부스 ' + food + '곳이 있어요. 위생 체크리스트(영업신고·보관 시설·위생교육)를 먼저 확인하세요.';
    } else {
      warn.hidden = true;
      warn.textContent = '';
    }

    var hint = $('#palette-hint');
    if (hint) {
      if (selectedPalette) {
        hint.textContent = '빠른 배정 중: ' + TYPE_LABEL[selectedPalette] + ' — 부스를 누르면 바로 배정됩니다. 같은 유형을 다시 누르면 해제됩니다.';
        hint.classList.add('is-arming');
      } else {
        hint.textContent = '유형을 누른 뒤 부스를 누르면 바로 배정됩니다. PC에서는 유형을 부스로 끌어다 놓아도 됩니다.';
        hint.classList.remove('is-arming');
      }
    }
  }

  function sampleBooths() {
    var n = boothCount();
    if (n < 8) { resizeBoothsSilent(8); n = 8; }
    var names = ['소소공방', '실뜨기', '달빛소품', '작은전시', '도자기체험', '휴게존', '초록엽서', '빈티지핀'];
    var types = ['handmade', 'handmade', 'goods', 'exhibit', 'experience', 'rest', 'goods', ''];
    var power = [true, false, true, false, true, false, false, false];
    var paid = [true, true, true, true, true, false, false, false];
    state.booths = makeBooths(n);
    for (var i = 0; i < Math.min(n, 8); i++) {
      if (!types[i]) continue;
      state.booths[i] = { type: types[i], power: power[i], nonFood: true, paid: paid[i], seller: names[i] === '휴게존' ? '' : names[i] };
    }
    if (n >= 12) {
      state.booths[8] = { type: 'handmade', power: true, nonFood: true, paid: true, seller: '한지공방' };
      state.booths[9] = { type: 'goods', power: false, nonFood: false, paid: false, seller: '수제청' };
      state.booths[10] = { type: 'experience', power: true, nonFood: true, paid: true, seller: '가죽공예' };
      state.booths[11] = { type: 'rest', power: false, nonFood: true, paid: false, seller: '' };
    }
    // 배치표에 맞춰 부스 상호를 셀러 목록에도 반영(이미 같은 이름이 있으면 유지)
    syncBoothNumbers();
    renderBooths(); renderSim(); renderSellers(); save();
    toast('예시 배치를 불러왔어요. 부스를 눌러 고칠 수 있어요.');
  }
  function resizeBoothsSilent(n) {
    n = clampInt(n, BOOTH_MIN, BOOTH_MAX, boothCount());
    if (n === boothCount()) return;
    if (n < boothCount()) state.booths = state.booths.slice(0, n);
    else while (state.booths.length < n) state.booths.push(newBooth());
    syncBoothNumbers();
  }

  function openBoothDialog(i) {
    boothEditIndex = i;
    var b = state.booths[i];
    $('#booth-dialog-title').textContent = boothCode(i) + ' 부스';
    $$('input[name="btype"]').forEach(function (r) { r.checked = (r.value === (b.type || '')); });
    $('#booth-power').checked = !!b.power;
    $('#booth-nonfood').checked = b.nonFood !== false;
    $('#booth-food-note').hidden = b.nonFood !== false;
    $$('input[name="bpaid"]').forEach(function (r) { r.checked = (r.value === (b.paid ? 'paid' : 'wait')); });
    $('#booth-seller').value = b.seller || '';
    var dlg = $('#booth-dialog');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeBoothDialog() {
    var dlg = $('#booth-dialog');
    if (dlg.open) dlg.close();
  }
  function saveBoothDialog() {
    if (boothEditIndex < 0 || boothEditIndex >= boothCount()) return;
    var b = state.booths[boothEditIndex];
    var tEl = $('input[name="btype"]:checked');
    var type = tEl ? tEl.value : '';
    if (TYPE_KEYS.indexOf(type) === -1) type = '';
    b.type = type;
    b.power = $('#booth-power').checked;
    b.nonFood = $('#booth-nonfood').checked;
    var pEl = $('input[name="bpaid"]:checked');
    b.paid = !!(pEl && pEl.value === 'paid');
    b.seller = $('#booth-seller').value.trim().slice(0, 24);
    if (!type) { b.power = false; b.nonFood = true; b.paid = false; b.seller = ''; }
    closeBoothDialog();
    renderBooths();
    save();
    toast(boothCode(boothEditIndex) + ' 부스를 저장했어요.');
  }

  function initBooths() {
    var grid = $('#booth-grid');

    // 유형 팔레트: 클릭 = 빠른 배정 선택/해제, 드래그 = 끌어다 놓기
    $$('.palette-item').forEach(function (pi) {
      var type = pi.dataset.type;
      pi.addEventListener('click', function () {
        selectedPalette = selectedPalette === type ? '' : type;
        renderBooths();
      });
      pi.addEventListener('dragstart', function (e) {
        try {
          e.dataTransfer.setData('text/plain', type);
          e.dataTransfer.effectAllowed = 'copy';
        } catch (err) { /* noop */ }
      });
    });

    grid.addEventListener('click', function (e) {
      var btn = e.target.closest('.booth');
      if (!btn) return;
      var i = +btn.dataset.index;
      if (selectedPalette) {
        setBoothType(i, selectedPalette);
        toast(boothCode(i) + ' 부스에 ' + TYPE_LABEL[selectedPalette] + '를 배정했어요.');
      } else {
        openBoothDialog(i);
      }
    });

    function boothFromEvent(e) {
      var t = e.target && e.target.closest ? e.target.closest('.booth') : null;
      return t && grid.contains(t) ? t : null;
    }
    grid.addEventListener('dragover', function (e) {
      var b = boothFromEvent(e);
      if (!b) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'copy'; } catch (err) { /* noop */ }
      $$('.booth.is-dragover', grid).forEach(function (x) { if (x !== b) x.classList.remove('is-dragover'); });
      b.classList.add('is-dragover');
    });
    grid.addEventListener('dragleave', function (e) {
      var b = boothFromEvent(e);
      if (b && !b.contains(e.relatedTarget)) b.classList.remove('is-dragover');
    });
    grid.addEventListener('drop', function (e) {
      var b = boothFromEvent(e);
      if (!b) return;
      e.preventDefault();
      var type = '';
      try { type = e.dataTransfer.getData('text/plain'); } catch (err) { /* noop */ }
      if (TYPE_KEYS.indexOf(type) === -1) type = selectedPalette;
      $$('.booth.is-dragover', grid).forEach(function (x) { x.classList.remove('is-dragover'); });
      if (TYPE_KEYS.indexOf(type) === -1) return;
      var i = +b.dataset.index;
      setBoothType(i, type);
      toast(boothCode(i) + ' 부스에 ' + TYPE_LABEL[type] + '를 배정했어요.');
    });

    // 부스 상세 다이얼로그
    $('#booth-close').addEventListener('click', closeBoothDialog);
    $('#booth-cancel').addEventListener('click', closeBoothDialog);
    $('#booth-save').addEventListener('click', saveBoothDialog);
    $('#booth-clear').addEventListener('click', function () {
      if (boothEditIndex < 0) return;
      state.booths[boothEditIndex] = newBooth();
      closeBoothDialog(); renderBooths(); save();
      toast(boothCode(boothEditIndex) + ' 부스를 비웠어요.');
    });
    $('#booth-nonfood').addEventListener('change', function () {
      $('#booth-food-note').hidden = $('#booth-nonfood').checked;
    });
    $('#booth-seller').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveBoothDialog(); } });
    var bDlg = $('#booth-dialog');
    bDlg.addEventListener('click', function (e) { if (e.target === bDlg) closeBoothDialog(); });
    bDlg.addEventListener('cancel', function () { boothEditIndex = -1; });

    $('#btn-plan-sample').addEventListener('click', function () {
      if (state.booths.some(function (b) { return b.type || b.seller; }) && !window.confirm('예시 배치로 바꿀까요? 지금 배치표가 덮어씌워집니다.')) return;
      sampleBooths();
    });
    $('#btn-plan-clear').addEventListener('click', function () {
      if (!state.booths.some(function (b) { return b.type || b.seller || b.paid || b.power; })) { toast('이미 비어 있어요.'); return; }
      if (!window.confirm('배치표의 모든 부스를 비울까요?')) return;
      state.booths = makeBooths(boothCount());
      renderBooths(); save();
      toast('배치표를 비웠어요.');
    });
  }

  // ─────────────────────────── 셀러 · 정산 ───────────────────────────
  function findSeller(id) { return state.sellers.filter(function (s) { return s.id === id; })[0] || null; }

  function getFilteredSellers(ignoreSearch) {
    var q = (sellerQuery || '').trim().toLowerCase();
    return state.sellers.filter(function (s) {
      if (sellerFilter !== 'all' && s.date !== sellerFilter) return false;
      if (!ignoreSearch && q) {
        var hay = ((s.name || '') + ' ' + (s.item || '') + ' ' + (s.booth || '')).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    }).sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? 1 : -1;
      var ab = a.booth || 'Z', bb = b.booth || 'Z';
      if (ab !== bb) return ab < bb ? -1 : 1;
      return (a.name || '').localeCompare(b.name || '', 'ko');
    });
  }

  function updateSellerFilterOptions() {
    var sel = $('#seller-filter-date');
    if (!sel) return;
    var dates = [];
    state.sellers.forEach(function (s) { if (s.date && dates.indexOf(s.date) === -1) dates.push(s.date); });
    dates.sort();
    if (sellerFilter !== 'all' && dates.indexOf(sellerFilter) === -1) sellerFilter = 'all';
    sel.innerHTML = '<option value="all">전체 참가일</option>' + dates.map(function (d) {
      return '<option value="' + esc(d) + '">' + esc(dateLabel(d)) + '</option>';
    }).join('');
    sel.value = sellerFilter;
  }

  function defaultFee() {
    var s = state.sim;
    return Math.max(0, (s.rent || 0) * daysCount(s));
  }
  function defaultSellerDate() { return nextSaturday(0); }

  function fillBoothSelect(selected) {
    var sel = $('#seller-booth');
    if (!sel) return;
    var opts = ['<option value="">미배정</option>'];
    state.booths.forEach(function (_, i) {
      var code = boothCode(i);
      opts.push('<option value="' + code + '">' + code + '</option>');
    });
    sel.innerHTML = opts.join('');
    sel.value = selected && state.booths.some(function (_, i) { return boothCode(i) === selected; }) ? selected : '';
  }

  function sellerCardHTML(s) {
    var checked = !!s.checkedIn;
    var tel = String(s.phone || '').replace(/[^0-9+]/g, '');
    return '<article class="seller-card' + (checked ? ' is-checked' : '') + '" data-id="' + esc(s.id) + '">' +
      '<div class="seller-main">' +
        '<div class="seller-line1"><h3>' + esc(s.name) + '</h3>' +
          (s.paid ? '<span class="pill pill-paid">입금완료</span>' : '<span class="pill pill-wait">입금 대기</span>') +
          (checked ? '<span class="pill pill-paid">체크인 완료</span>' : '') +
        '</div>' +
        '<p class="seller-item">' + (s.item ? esc(s.item) : '품목 미입력') + '</p>' +
        '<p class="seller-meta"><span>' + esc(dateLabel(s.date)) + '</span><span>부스 ' + (s.booth ? esc(s.booth) : '미배정') + '</span>' +
          (s.phone ? '<span><a href="tel:' + esc(tel) + '">' + esc(s.phone) + '</a></span>' : '') +
        '</p>' +
      '</div>' +
      '<div class="seller-side">' +
        '<strong class="seller-fee">' + won(s.fee) + '</strong>' +
        '<div class="seller-actions">' +
          '<button type="button" class="checkin-btn" data-act="checkin" aria-pressed="' + (checked ? 'true' : 'false') + '">' + (checked ? CHECK_SVG + '체크인 완료' : '체크인') + '</button>' +
          '<button type="button" class="btn-mini" data-act="paid">' + (s.paid ? '입금 대기로' : '입금완료로') + '</button>' +
          '<button type="button" class="btn-mini" data-act="edit">수정</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function renderSellers() {
    updateSellerFilterOptions();
    var list = $('#seller-list');
    if (!list) return;
    var rows = getFilteredSellers(false);
    if (!rows.length) {
      if (state.sellers.length) {
        list.innerHTML = '<div class="empty"><strong>조건에 맞는 셀러가 없어요</strong><p>다른 참가일이나 검색어로 찾아보세요.</p></div>';
      } else {
        list.innerHTML = '<div class="empty"><strong>아직 등록된 셀러가 없어요</strong>' +
          '<p>‘+ 셀러 추가’로 상호·품목·참가일·부스비를 등록하거나, 예시 5명으로 화면을 미리 볼 수 있어요.</p>' +
          '<button type="button" class="btn btn-outline btn-sm" id="btn-sample-sellers">예시 셀러 5명 불러오기</button></div>';
      }
    } else {
      list.innerHTML = rows.map(sellerCardHTML).join('');
    }
    renderSellerKPIs();
    renderSettle();
  }

  function calcSettle() {
    var s = state.sim;
    var rows = getFilteredSellers(true);
    var pool = 0, poolLabel = '부스비 입금 합계', roundCount = 1;
    if (s.model === 'rent') {
      var paid = rows.filter(function (r) { return r.paid; });
      pool = sum(paid.map(function (r) { return r.fee; }));
      poolLabel = '부스비 입금 합계 (' + paid.length + '건)';
      if (sellerFilter === 'all') {
        var dset = {};
        paid.forEach(function (r) { if (r.date) dset[r.date] = 1; });
        roundCount = Math.max(1, Object.keys(dset).length);
      }
    } else {
      var rds = sellerFilter === 'all' ? state.rounds : state.rounds.filter(function (r) { return r.date === sellerFilter; });
      var gmv = sum(rds.map(function (r) { return r.revenue; }));
      pool = Math.round(gmv * s.rate / 100);
      poolLabel = '수수료 수입 (회차 매출 ' + fmt(gmv) + '원 × ' + s.rate + '%)';
      roundCount = Math.max(1, rds.filter(function (r) { return r.revenue > 0; }).length);
    }
    var owner = Math.round(pool * s.ownerPct / 100);
    var perRoundOps = Math.round(s.opsCost / Math.max(1, s.perMonth));
    var ops = perRoundOps * roundCount;
    var net = pool - owner - ops;
    return { pool: pool, owner: owner, ops: ops, net: net, perRoundOps: perRoundOps, roundCount: roundCount, poolLabel: poolLabel };
  }

  function renderSellerKPIs() {
    if (!$('#kpi-sellers')) return;
    var rows = getFilteredSellers(true);
    var total = rows.length;
    var paidRows = rows.filter(function (s) { return s.paid; });
    var unpaidRows = rows.filter(function (s) { return !s.paid; });
    var paidSum = sum(paidRows.map(function (s) { return s.fee; }));
    var unpaidSum = sum(unpaidRows.map(function (s) { return s.fee; }));
    var inCount = rows.filter(function (s) { return s.checkedIn; }).length;
    var settle = calcSettle();
    $('#kpi-sellers').textContent = total + '명';
    $('#kpi-sellers-sub').textContent = '입금완료 ' + paidRows.length + ' · 대기 ' + unpaidRows.length;
    $('#kpi-checkin').textContent = inCount + ' / ' + total;
    $('#kpi-checkin-sub').textContent = '출석 ' + (total ? Math.round(inCount / total * 100) : 0) + '%';
    $('#kpi-paid').textContent = won(paidSum);
    $('#kpi-paid-sub').textContent = '미입금 ' + unpaidRows.length + '건 · ' + won(unpaidSum);
    $('#kpi-net').textContent = won(settle.net);
    $('#kpi-net').style.color = settle.net < 0 ? 'var(--danger)' : '';
    $('#kpi-net-sub').textContent = '건물주 배분 ' + won(settle.owner);
  }

  function renderSettle() {
    if (!$('#settle-pool')) return;
    var c = calcSettle(), s = state.sim;
    var filterLabel = sellerFilter === 'all' ? '전체 참가일 기준' : dateLabel(sellerFilter) + ' 회차';
    var modelLabel = s.model === 'rent' ? '부스 임대료 모델' : '매출 수수료 ' + s.rate + '% 모델';
    $('#settle-basis').textContent = filterLabel + ' · ' + modelLabel;
    $('#settle-pool-label').textContent = c.poolLabel;
    $('#settle-pool').textContent = won(c.pool);
    $('#settle-owner-label').textContent = '건물주 배분 (' + s.ownerPct + '%)';
    $('#settle-owner').textContent = won(c.owner);
    $('#settle-ops-label').textContent = '운영비 안분 (' + c.roundCount + '회차 × ' + won(c.perRoundOps) + ')';
    $('#settle-ops').textContent = won(c.ops);
    $('#settle-net').textContent = won(c.net);
    $('#settle-net').style.color = c.net < 0 ? 'var(--danger)' : '';
  }

  function buildSettleText() {
    var c = calcSettle(), s = state.sim;
    var rows = getFilteredSellers(true);
    var lines = ['[팝업스페이스 회차 정산] ' + (sellerFilter === 'all' ? '전체 참가일' : dateLabel(sellerFilter)), ''];
    if (s.model === 'rent') {
      var paid = rows.filter(function (r) { return r.paid; });
      var unpaid = rows.filter(function (r) { return !r.paid; });
      lines.push('· 부스비 입금 ' + paid.length + '건 ' + won(sum(paid.map(function (r) { return r.fee; }))) +
        ' (미입금 ' + unpaid.length + '건 ' + won(sum(unpaid.map(function (r) { return r.fee; }))) + ')');
    } else {
      lines.push('· ' + c.poolLabel + ' ' + won(c.pool));
    }
    lines.push('· 건물주 배분 (' + s.ownerPct + '%): ' + won(c.owner));
    lines.push('· 운영비 안분 (' + c.roundCount + '회차 × ' + won(c.perRoundOps) + '): ' + won(c.ops));
    lines.push('· 운영자 순수익: ' + won(c.net));
    lines.push('— 하우스온 팝업스페이스');
    return lines.join('\n');
  }

  function openSellerDialog(id) {
    sellerEditId = id || null;
    var s = id ? findSeller(id) : null;
    $('#seller-dialog-title').textContent = s ? '셀러 수정' : '셀러 추가';
    $('#seller-name').value = s ? s.name : '';
    $('#seller-item').value = s ? (s.item || '') : '';
    $('#seller-phone').value = s ? (s.phone || '') : '';
    $('#seller-date').value = s ? (s.date || '') : defaultSellerDate();
    fillBoothSelect(s ? s.booth : '');
    $('#seller-fee').value = s ? s.fee : defaultFee();
    $('#seller-paid').checked = s ? !!s.paid : false;
    $('#seller-in').checked = s ? !!s.checkedIn : false;
    $('#seller-delete').hidden = !s;
    $('#seller-name-error').hidden = true;
    var dlg = $('#seller-dialog');
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    setTimeout(function () { try { $('#seller-name').focus(); } catch (e) { /* noop */ } }, 30);
  }
  function closeSellerDialog() {
    var dlg = $('#seller-dialog');
    if (dlg.open) dlg.close();
  }
  function saveSellerDialog() {
    var name = $('#seller-name').value.trim();
    if (!name) {
      $('#seller-name-error').hidden = false;
      $('#seller-name').focus();
      return;
    }
    var data = {
      name: name.slice(0, 30),
      item: $('#seller-item').value.trim().slice(0, 40),
      phone: $('#seller-phone').value.trim().slice(0, 20),
      date: $('#seller-date').value || defaultSellerDate(),
      booth: $('#seller-booth').value,
      fee: clampInt($('#seller-fee').value, 0, 5000000, defaultFee()),
      paid: $('#seller-paid').checked,
      checkedIn: $('#seller-in').checked
    };
    if (sellerEditId) {
      var cur = findSeller(sellerEditId);
      if (cur) Object.assign(cur, data);
      toast(name + ' 셀러 정보를 고쳤어요.');
    } else {
      state.sellers.push(Object.assign({ id: uid() }, data));
      if (sellerFilter !== 'all' && sellerFilter !== data.date) sellerFilter = 'all';
      toast(name + ' 셀러를 등록했어요.');
    }
    closeSellerDialog();
    save();
    renderSellers();
  }
  function deleteSeller() {
    var s = findSeller(sellerEditId);
    if (!s) return;
    if (!window.confirm('‘' + s.name + '’ 셀러를 삭제할까요?')) return;
    state.sellers = state.sellers.filter(function (x) { return x.id !== s.id; });
    closeSellerDialog();
    save();
    renderSellers();
    toast('셀러를 삭제했어요.');
  }

  function sampleSellers() {
    var date = nextSaturday(0);
    var fee = defaultFee();
    var items = [
      ['소소공방', '손뜨개 인형·키링', '010-0000-0001', 'A1', true, true],
      ['실뜨기', '뜨개 가방', '010-0000-0002', 'A2', true, true],
      ['달빛소품', '향초·캔들', '010-0000-0003', 'A3', true, false],
      ['도자기체험', '핸드페인팅 접시', '010-0000-0004', 'A5', true, false],
      ['초록엽서', '식물 엽서·스티커', '010-0000-0005', 'A7', false, false]
    ];
    if (state.sellers.length && !window.confirm('예시 셀러 5명을 지금 목록에 추가할까요?')) return;
    items.forEach(function (it, i) {
      state.sellers.push({
        id: uid() + i, name: it[0], item: it[1], phone: it[2], date: date,
        booth: state.booths.length >= parseInt(it[3].slice(1), 10) ? it[3] : '',
        fee: fee, paid: it[4], checkedIn: it[5]
      });
    });
    renderSellers(); save();
    toast('예시 셀러 5명을 불러왔어요.');
  }

  function initSellers() {
    var list = $('#seller-list');
    $('#btn-add-seller').addEventListener('click', function () { openSellerDialog(null); });
    $('#seller-close').addEventListener('click', closeSellerDialog);
    $('#seller-cancel').addEventListener('click', closeSellerDialog);
    $('#seller-save').addEventListener('click', saveSellerDialog);
    $('#seller-delete').addEventListener('click', deleteSeller);
    $('#seller-name').addEventListener('input', function () { $('#seller-name-error').hidden = true; });
    $('#seller-form').addEventListener('submit', function (e) { e.preventDefault(); saveSellerDialog(); });
    $('#seller-name').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); saveSellerDialog(); } });
    var sDlg = $('#seller-dialog');
    sDlg.addEventListener('click', function (e) { if (e.target === sDlg) closeSellerDialog(); });
    sDlg.addEventListener('cancel', function () { sellerEditId = null; });

    list.addEventListener('click', function (e) {
      var sampleBtn = e.target.closest('#btn-sample-sellers');
      if (sampleBtn) { sampleSellers(); return; }
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var card = btn.closest('.seller-card');
      if (!card) return;
      var s = findSeller(card.dataset.id);
      if (!s) return;
      var act = btn.dataset.act;
      if (act === 'checkin') {
        s.checkedIn = !s.checkedIn;
        save(); renderSellers();
      } else if (act === 'paid') {
        s.paid = !s.paid;
        save(); renderSellers();
      } else if (act === 'edit') {
        openSellerDialog(s.id);
      }
    });

    $('#seller-filter-date').addEventListener('change', function (e) {
      sellerFilter = e.target.value || 'all';
      renderSellers();
    });
    $('#seller-search').addEventListener('input', function (e) {
      sellerQuery = e.target.value || '';
      renderSellers();
    });

    $('#btn-copy-settle').addEventListener('click', function () {
      copyText(buildSettleText()).then(function () {
        toast('이번 회차 정산 문구를 복사했어요.');
      }).catch(function () {
        toast('복사가 막혔어요. 잠시 후 다시 눌러 주세요.');
      });
    });
  }

  // ─────────────────────────── 6주 회차 기록 ───────────────────────────
  function roundRate(r) { return r.sellers > 0 ? Math.min(100, Math.round(r.repeat / r.sellers * 100)) : 0; }

  function renderRoundsTable() {
    var body = $('#rounds-body');
    if (!body) return;
    body.innerHTML = '';
    state.rounds.forEach(function (r, i) {
      var tr = document.createElement('tr');
      tr.dataset.row = String(i);
      tr.innerHTML =
        '<td class="c-week">' + (i + 1) + '주차</td>' +
        '<td><input type="date" data-field="date" data-idx="' + i + '" value="' + esc(r.date) + '" aria-label="' + (i + 1) + '주차 날짜"></td>' +
        '<td><input type="number" class="num-in" min="0" max="99" step="1" inputmode="numeric" data-field="sellers" data-idx="' + i + '" value="' + r.sellers + '" aria-label="' + (i + 1) + '주차 셀러 수"></td>' +
        '<td><input type="number" class="num-in" min="0" step="10" inputmode="numeric" data-field="visitors" data-idx="' + i + '" value="' + r.visitors + '" aria-label="' + (i + 1) + '주차 방문객"></td>' +
        '<td><input type="number" class="num-in" min="0" step="10000" inputmode="numeric" data-field="revenue" data-idx="' + i + '" value="' + r.revenue + '" aria-label="' + (i + 1) + '주차 매출"></td>' +
        '<td><input type="number" class="num-in" min="0" max="99" step="1" inputmode="numeric" data-field="repeat" data-idx="' + i + '" value="' + r.repeat + '" aria-label="' + (i + 1) + '주차 재참여 셀러 수"></td>' +
        '<td><span class="rate-val" data-rate="' + i + '">0%</span></td>';
      body.appendChild(tr);
    });
    updateRoundsDerived();
  }

  function updateRoundsDerived() {
    var total = 0, sumSellers = 0, sumRepeat = 0, best = -1, bestRev = 0;
    state.rounds.forEach(function (r, i) {
      var rate = roundRate(r);
      var span = $('.rate-val[data-rate="' + i + '"]');
      if (span) {
        span.textContent = r.sellers > 0 ? rate + '%' : '–';
        span.classList.toggle('is-zero', r.sellers === 0 || rate === 0);
      }
      total += r.revenue;
      sumSellers += r.sellers;
      sumRepeat += r.repeat;
      if (r.revenue > bestRev) { bestRev = r.revenue; best = i; }
    });
    var avg = sumSellers > 0 ? Math.round(sumRepeat / sumSellers * 100) : 0;
    var tEl = $('#rounds-total'); if (tEl) tEl.textContent = won(total);
    var aEl = $('#rounds-avg-repeat'); if (aEl) aEl.textContent = avg + '%';
    var bEl = $('#rounds-best'); if (bEl) bEl.textContent = best >= 0 && bestRev > 0 ? (best + 1) + '주차 · ' + won(bestRev) : '–';
    renderRoundsChart();
  }

  function renderRoundsChart() {
    var box = $('#rounds-chart');
    if (!box) return;
    var rounds = state.rounds;
    var hasData = rounds.some(function (r) { return r.revenue > 0 || r.sellers > 0; });
    if (!hasData) {
      box.innerHTML = '<div class="chart-empty">‘6주 예시’를 누르거나 회차 매출을 입력하면 회차별 매출 막대와 재참여율 선이 그려집니다.</div>';
      return;
    }
    var W = 520, H = 240, padL = 8, padR = 8, padT = 26, padB = 44;
    var plotH = H - padT - padB, plotW = W - padL - padR;
    var maxRev = Math.max.apply(null, rounds.map(function (r) { return r.revenue; }).concat([1]));
    var step = plotW / rounds.length;
    var barW = Math.min(38, step * 0.42);
    var bars = '', dots = '', labels = '', pts = [];
    rounds.forEach(function (r, i) {
      var cx = padL + step * i + step / 2;
      var h = Math.max(0, Math.round(r.revenue / maxRev * plotH));
      var y = padT + plotH - h;
      bars += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + Math.max(h, r.revenue > 0 ? 2 : 0) + '" rx="5" fill="#0E6B4A" fill-opacity="' + (r.revenue > 0 ? '.84' : '.14') + '"></rect>';
      if (r.revenue > 0) bars += '<text x="' + cx.toFixed(1) + '" y="' + Math.max(13, y - 5).toFixed(1) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#3C4A43">' + Math.round(r.revenue / 10000) + '만</text>';
      var rate = roundRate(r);
      var py = padT + plotH - (rate / 100 * plotH);
      pts.push(cx.toFixed(1) + ',' + py.toFixed(1));
      dots += '<circle cx="' + cx.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="4.2" fill="#fff" stroke="#B45309" stroke-width="2.4"></circle>';
      labels += '<text x="' + cx.toFixed(1) + '" y="' + (H - 26) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#56655D">' + (i + 1) + '주차</text>' +
        '<text x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="11.5" font-weight="800" fill="#92400E">재참여 ' + rate + '%</text>';
    });
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="6주 회차별 매출 막대와 재참여율 선 그래프">' +
      '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (W - padR) + '" y2="' + (padT + plotH) + '" stroke="#C3CEC7" stroke-width="1"></line>' +
      bars +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#B45309" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"></polyline>' +
      dots + labels + '</svg>';
    box.innerHTML = '<div class="chart-legend"><span><i class="lg-bar"></i>회차 매출</span><span><i class="lg-line"></i>재참여율</span></div>' + svg;
  }

  function fillSampleRounds() {
    var data = [
      { sellers: 6, visitors: 280, revenue: 1180000, repeat: 0 },
      { sellers: 7, visitors: 360, revenue: 1560000, repeat: 3 },
      { sellers: 8, visitors: 470, revenue: 2140000, repeat: 5 },
      { sellers: 8, visitors: 540, revenue: 2480000, repeat: 6 },
      { sellers: 9, visitors: 620, revenue: 2960000, repeat: 7 },
      { sellers: 10, visitors: 760, revenue: 3420000, repeat: 8 }
    ];
    state.rounds = data.map(function (d, i) {
      return { date: lastSaturday(5 - i), sellers: d.sellers, visitors: d.visitors, revenue: d.revenue, repeat: d.repeat };
    });
    renderRoundsTable();
    save();
    toast('6주 예시 기록을 채웠어요.');
  }

  function initRounds() {
    var body = $('#rounds-body');
    body.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !t.dataset || !t.dataset.field) return;
      var i = +t.dataset.idx;
      if (i < 0 || i >= state.rounds.length) return;
      var f = t.dataset.field;
      if (f === 'date') {
        state.rounds[i].date = t.value || '';
      } else {
        var max = f === 'revenue' ? 1000000000 : (f === 'visitors' ? 1000000 : 99);
        state.rounds[i][f] = clampInt(t.value, 0, max, 0);
      }
      save();
      updateRoundsDerived();
    });
    body.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.dataset || !t.dataset.field || t.dataset.field === 'date') return;
      var i = +t.dataset.idx, f = t.dataset.field;
      var max = f === 'revenue' ? 1000000000 : (f === 'visitors' ? 1000000 : 99);
      var v = clampInt(t.value, 0, max, 0);
      state.rounds[i][f] = v;
      t.value = v;
      save();
      updateRoundsDerived();
    });
    $('#btn-rounds-sample').addEventListener('click', function () {
      var has = state.rounds.some(function (r) { return r.revenue > 0 || r.sellers > 0; });
      if (has && !window.confirm('6주 회차 기록을 예시로 바꿀까요?')) return;
      fillSampleRounds();
    });
    $('#btn-sellers-csv').addEventListener('click', exportSellersCsv);
    $('#btn-rounds-csv').addEventListener('click', exportRoundsCsv);
  }

  // ─────────────────────────── CSV · 백업 ───────────────────────────
  function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
  function downloadBlob(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function exportSellersCsv() {
    var rows = getFilteredSellers(false);
    if (!rows.length) { toast('내보낼 셀러가 없어요.'); return; }
    var lines = [['상호', '품목', '연락처', '참가일', '부스', '부스비', '입금상태', '체크인'].map(csvCell).join(',')];
    rows.forEach(function (s) {
      lines.push([s.name, s.item, s.phone, s.date, s.booth || '미배정', s.fee, s.paid ? '입금완료' : '대기', s.checkedIn ? '체크인완료' : '미체크'].map(csvCell).join(','));
    });
    downloadBlob('팝업스페이스_셀러명단_' + ymd(new Date()) + '.csv', new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    toast('셀러 ' + rows.length + '명을 CSV로 내보냈어요.');
  }
  function exportRoundsCsv() {
    var hasData = state.rounds.some(function (r) { return r.date || r.revenue || r.sellers; });
    if (!hasData) { toast('내보낼 회차 기록이 없어요. ‘6주 예시’로 먼저 채워 보세요.'); return; }
    var lines = [['주차', '날짜', '셀러수', '방문객', '매출', '재참여셀러수', '재참여율(%)'].map(csvCell).join(',')];
    state.rounds.forEach(function (r, i) {
      lines.push([(i + 1) + '주차', r.date, r.sellers, r.visitors, r.revenue, r.repeat, roundRate(r)].map(csvCell).join(','));
    });
    downloadBlob('팝업스페이스_6주회차기록_' + ymd(new Date()) + '.csv', new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    toast('6주 회차 기록을 CSV로 내보냈어요.');
  }
  function exportBackup() {
    var payload = { app: 'popupspace', version: 1, exportedAt: new Date().toISOString(), state: state };
    downloadBlob('팝업스페이스_백업_' + ymd(new Date()) + '.json', new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }));
    toast('백업 JSON을 내보냈어요.');
  }
  function importBackupFile(file) {
    if (!file) return;
    file.text().then(function (text) {
      var parsed = JSON.parse(text);
      var raw = parsed && parsed.state ? parsed.state : parsed;
      if (!raw || typeof raw !== 'object' || !raw.sim || !Array.isArray(raw.booths) || !Array.isArray(raw.sellers)) {
        throw new Error('bad backup');
      }
      if (!window.confirm('불러온 백업으로 지금 데이터를 바꿀까요?')) return;
      state = normalizeState(raw);
      sellerFilter = 'all'; sellerQuery = '';
      var searchEl = $('#seller-search'); if (searchEl) searchEl.value = '';
      syncSimInputs();
      syncChecklistBoxes();
      renderAll();
      save();
      toast('백업을 불러왔어요.');
    }).catch(function () {
      toast('백업 파일을 읽을 수 없어요. 팝업스페이스 백업 JSON인지 확인해 주세요.');
    });
  }

  // ─────────────────────────── 체크리스트 ───────────────────────────
  function checkItems() { return $$('input[data-check]'); }
  function renderChecklistProgress() {
    var items = checkItems();
    var done = items.filter(function (i) { return i.checked; }).length;
    var total = items.length;
    var pct = total ? Math.round(done / total * 100) : 0;
    var t = $('#chk-progress-text'); if (t) t.textContent = done + ' / ' + total;
    var bar = $('#chk-progress-bar'); if (bar) bar.style.width = pct + '%';
    var prog = $('#chk-progress'); if (prog) prog.setAttribute('aria-valuenow', String(pct));
  }
  function syncChecklistBoxes() {
    checkItems().forEach(function (cb) { cb.checked = !!state.checks[cb.dataset.check]; });
  }
  function buildChecklistText() {
    var lines = ['[팝업스페이스] 전대차·위생·원상복구 체크리스트', ''];
    $$('.check-group').forEach(function (g) {
      var h = $('h3', g);
      lines.push('■ ' + (h ? h.textContent.trim() : ''));
      $$('.check-item', g).forEach(function (item) {
        var cb = $('input[data-check]', item);
        var t = $('.t', item);
        lines.push((cb && cb.checked ? '[x] ' : '[ ] ') + (t ? t.textContent.trim() : ''));
      });
      lines.push('');
    });
    lines.push('— 하우스온 상가 청소·원상복구 상담 010-3001-4507');
    return lines.join('\n');
  }
  function initGuide() {
    var panel = $('#panel-guide');
    panel.addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-check]');
      if (!cb) return;
      if (cb.checked) state.checks[cb.dataset.check] = true;
      else delete state.checks[cb.dataset.check];
      save();
      renderChecklistProgress();
    });
    $('#btn-checklist-copy').addEventListener('click', function () {
      copyText(buildChecklistText()).then(function () {
        toast('체크리스트를 복사했어요.');
      }).catch(function () { toast('복사가 막혔어요. 잠시 후 다시 눌러 주세요.'); });
    });
    $('#btn-checklist-reset').addEventListener('click', function () {
      if (!Object.keys(state.checks).length) { toast('이미 모두 비어 있어요.'); return; }
      if (!window.confirm('체크리스트를 모두 초기화할까요?')) return;
      state.checks = {};
      syncChecklistBoxes(); renderChecklistProgress(); save();
      toast('체크리스트를 초기화했어요.');
    });
    $('#btn-backup-export').addEventListener('click', exportBackup);
    $('#btn-backup-import').addEventListener('click', function () { $('#backup-file').click(); });
    $('#backup-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      importBackupFile(f);
      e.target.value = '';
    });
    $('#btn-reset-all').addEventListener('click', function () {
      if (!window.confirm('모든 데이터(시뮬 설정·배치표·셀러·회차·체크)를 처음 상태로 되돌릴까요?')) return;
      state = defaultState();
      sellerFilter = 'all'; sellerQuery = '';
      var searchEl = $('#seller-search'); if (searchEl) searchEl.value = '';
      syncSimInputs(); syncChecklistBoxes(); renderAll(); save();
      toast('처음 상태로 되돌렸어요.');
    });
  }

  // ─────────────────────────────── 공통 렌더 ───────────────────────────────
  function renderAll() {
    syncBoothNumbers();
    renderSim();
    renderBooths();
    renderRoundsTable();
    renderSellers();
    renderChecklistProgress();
  }

  function init() {
    cacheEls();
    initTabs();
    initSim();
    initBooths();
    initSellers();
    initRounds();
    initGuide();
    syncSimInputs();
    syncChecklistBoxes();
    renderAll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // PWA 서비스워커 (file:// 단독 파일에서는 등록하지 않음)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js').catch(function () { /* noop */ });
    });
  }
})();
