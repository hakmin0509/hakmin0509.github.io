/* 라이브커머스 회사 매출·DB 스튜디오 (LiveSales DB) v1.0
   - 가입·서버 없이 브라우저에서만 동작, 자료는 localStorage에만 저장
   - 외부 CDN 없이 내장 SVG 차트, CSV(UTF-8 BOM)·JSON 백업, A4 인쇄, 9칸 보고서
*/
(function () {
  'use strict';

  /* ══════════ 상수 ══════════ */
  var KEYS = { records: 'lsdb_records_v1', settings: 'lsdb_settings_v1', tracker: 'lsdb_tracker_v1' };
  var PLATFORMS = ['네이버 쇼핑라이브', '카카오쇼핑라이브', '그립', '틱톡샵', '쿠팡라이브'];
  var STATUSES = ['방송직후(반영전)', '정산대기', '정산완료(취소반영)'];
  var STATUS_CLASS = {
    '방송직후(반영전)': 'st-live',
    '정산대기': 'st-wait',
    '정산완료(취소반영)': 'st-done'
  };
  var STATUS_SHORT = { '방송직후(반영전)': '방송직후', '정산대기': '정산대기', '정산완료(취소반영)': '정산완료' };
  var STATUS_DESC = {
    '방송직후(반영전)': '방송 직후 가집계 상태입니다. 취소·반품이 아직 반영되지 않았으니 7일 뒤 확정 정산과 구분해 보세요.',
    '정산대기': '취소·반품이 반영되는 중이거나 확정 전인 상태입니다.',
    '정산완료(취소반영)': '취소·반품까지 반영되어 정산이 확정된 상태입니다.'
  };
  var NPAY = { '1.947': '영세 1.947%', '2.563': '중소1 2.563%', '2.728': '중소2 2.728%', '3.003': '중소3 3.003%', '3.630': '일반 3.630%' };
  var SALES_TYPES = { '0.91': '판매자 마케팅 0.91%', '1.82': '브랜드 마케팅 1.82%', '2.73': '스마트스토어 2.73%', '3.64': '브랜드스토어 3.64%' };
  var KGT = {
    kakao: { label: '카카오 파트너스 라이브', rate: 7.7 },
    grip: { label: '그립', rate: 12.0 },
    tiktok: { label: '틱톡샵(참고)', rate: 8.0 }
  };
  var COLORS = ['#1D4ED8', '#059669', '#D97706', '#7C3AED', '#64748B', '#0EA5E9', '#BE123C'];
  var FIXED_AGENCY = 2000000;
  var PERF_RS = 10;

  var SAMPLE_RECORDS = [
    { id: 'b1', date: '2026-12-22T20:00', platform: '네이버 쇼핑라이브', title: '겨울 니트·코트 특집', host: '김세라', viewers: 12480, orders: 386, gmv: 18460000, refund: 1120000, goal: 18000000, status: '정산완료(취소반영)' },
    { id: 'b2', date: '2026-12-23T19:30', platform: '카카오쇼핑라이브', title: '홈뷰티 뷰티 디바이스', host: '박하은', viewers: 8920, orders: 214, gmv: 9780000, refund: 640000, goal: 10000000, status: '정산완료(취소반영)' },
    { id: 'b3', date: '2026-12-24T21:00', platform: '그립', title: '크리스마스 홈파티 식품', host: '이지우', viewers: 15730, orders: 512, gmv: 22350000, refund: 1860000, goal: 20000000, status: '정산대기' },
    { id: 'b4', date: '2026-12-26T20:00', platform: '틱톡샵', title: '겨울 패딩·부츠', host: '김세라', viewers: 21400, orders: 438, gmv: 16920000, refund: 1240000, goal: 18000000, status: '정산대기' },
    { id: 'b5', date: '2026-12-27T19:00', platform: '쿠팡라이브', title: '생활가전 소형가전', host: '정유나', viewers: 10150, orders: 189, gmv: 11540000, refund: 520000, goal: 12000000, status: '정산대기' },
    { id: 'b6', date: '2026-12-28T20:30', platform: '네이버 쇼핑라이브', title: '연말 선물 코스메틱', host: '박하은', viewers: 14280, orders: 461, gmv: 19830000, refund: 0, goal: 20000000, status: '방송직후(반영전)' }
  ];

  /* ══════════ 유틸 ══════════ */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]);
    });
  }
  function toNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '').replace(/[원%\s]/g, ''));
    return isFinite(n) ? n : 0;
  }
  function toInt(v) { return Math.max(0, Math.round(toNum(v))); }
  function fmtNum(n) { return Math.round(n || 0).toLocaleString('ko-KR'); }
  function fmtWon(n) { return fmtNum(n) + '원'; }
  function minusWon(n) { return n > 0 ? '−' + fmtWon(n) : '0원'; }
  function fmtPct(v, d) { return (isFinite(v) ? v.toFixed(d == null ? 1 : d) : '-') + '%'; }
  function fmtCompact(n) {
    var abs = Math.abs(n);
    if (abs >= 100000000) {
      var eok = n / 100000000;
      return (Math.round(eok * 10) / 10).toLocaleString('ko-KR') + '억';
    }
    if (abs >= 10000) return fmtNum(Math.round(n / 10000)) + '만';
    return fmtNum(n);
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function ymd(d) { d = d || new Date(); return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function localDateTimeInput(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + 'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function normalizeDate(s) {
    s = String(s || '').trim().replace(/[.\/]/g, '-').replace(/\s+/g, ' ');
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/);
    if (!m) return '';
    return m[1] + '-' + pad2(m[2]) + '-' + pad2(m[3]) + 'T' + pad2(m[4] || '0') + ':' + (m[5] || '00');
  }
  function dateObj(r) { var t = new Date(r.date); return isNaN(t.getTime()) ? new Date(0) : t; }
  function fmtDateTime(dateStr) {
    var d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr || '');
    var now = new Date();
    var base = pad2(d.getMonth() + 1) + '/' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    return d.getFullYear() === now.getFullYear() ? base : d.getFullYear() + '.' + base;
  }
  function fmtDateLong(dateStr) {
    var d = new Date(dateStr);
    if (isNaN(d.getTime())) return String(dateStr || '');
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function uid() { return 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function round3(n) { return Math.round(n * 1000) / 1000; }

  var toastTimer = null;
  function toast(msg, type) {
    var t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (type === 'err' ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast' + (type === 'err' ? ' err' : ''); }, 2800);
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      if (ok) toast(okMsg); else toast('복사에 실패했습니다. 내용을 직접 선택해 복사해 주세요.', 'err');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback);
    } else fallback();
  }
  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  /* ══════════ 상태 ══════════ */
  function defaultSettings() {
    return {
      preset: 'naver-live',
      npay: '1.947',
      salesType: '2.73',
      kgt: 'kakao',
      platformFee: 5.577,
      pgFee: 0,
      costRate: 42,
      coupon: 2000,
      shipping: 3000,
      staff: 200000,
      guarantee: 300000,
      incentive: 5,
      tax: '3.3',
      target: 98000000
    };
  }
  function naverFee(vertical, salesType, npay) { return round3(Number(vertical) + Number(salesType) + Number(npay)); }

  function normalizeRecord(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var date = normalizeDate(raw.date || raw.datetime || '');
    if (!date) return null;
    var status = STATUSES.indexOf(raw.status) >= 0 ? raw.status : '정산대기';
    return {
      id: String(raw.id || uid()),
      date: date,
      platform: String(raw.platform || PLATFORMS[0]).trim() || PLATFORMS[0],
      title: String(raw.title || '').trim() || '(제목 없음)',
      host: String(raw.host || '').trim(),
      viewers: Math.max(0, Math.round(toNum(raw.viewers))),
      orders: Math.max(0, Math.round(toNum(raw.orders))),
      gmv: Math.max(0, Math.round(toNum(raw.gmv))),
      refund: Math.max(0, Math.round(toNum(raw.refund))),
      goal: Math.max(0, Math.round(toNum(raw.goal))),
      status: status
    };
  }

  function loadRecords() {
    try {
      var raw = localStorage.getItem(KEYS.records);
      if (raw === null) return clone(SAMPLE_RECORDS);
      var arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return clone(SAMPLE_RECORDS);
      return arr.map(normalizeRecord).filter(Boolean);
    } catch (e) { return clone(SAMPLE_RECORDS); }
  }
  function loadSettings() {
    var base = defaultSettings();
    try {
      var raw = localStorage.getItem(KEYS.settings);
      if (!raw) return base;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return base;
      Object.keys(base).forEach(function (k) { if (o[k] !== undefined) base[k] = o[k]; });
      return base;
    } catch (e) { return base; }
  }
  function defaultTracker() {
    return {
      title: '겨울 니트·코트 특집', unitPrice: 49900, targetGmv: 20000000, host: '김세라',
      platform: PLATFORMS[0], viewers: 3200, incRate: 5, orders: 0, log: [], history: [], startedAt: Date.now()
    };
  }
  function loadTracker() {
    var base = defaultTracker();
    try {
      var raw = localStorage.getItem(KEYS.tracker);
      if (!raw) return base;
      var o = JSON.parse(raw);
      if (!o || typeof o !== 'object') return base;
      Object.keys(base).forEach(function (k) { if (o[k] !== undefined) base[k] = o[k]; });
      if (!Array.isArray(base.log)) base.log = [];
      if (!Array.isArray(base.history)) base.history = [];
      if (!base.startedAt) base.startedAt = Date.now();
      return base;
    } catch (e) { return base; }
  }

  var records = loadRecords();
  var settings = loadSettings();
  var tracker = loadTracker();
  var state = {
    tab: 'dash',
    dashPeriod: 'all', dashPlatform: 'all', dashHost: 'all',
    dbSearch: '', dbPlatform: 'all', dbHost: 'all', dbStatus: 'all', dbFrom: '', dbTo: '',
    reportId: null
  };
  var settleSource = undefined; // undefined = 아직 초기화 전
  var syncingSettle = false;
  var dashRows = [];
  var lastReportText = '';
  var lastStatement = '';
  var simTimer = null;
  var simSpeed = 1;

  function saveRecords() { try { localStorage.setItem(KEYS.records, JSON.stringify(records)); } catch (e) {} }
  function saveSettings() { try { localStorage.setItem(KEYS.settings, JSON.stringify(settings)); } catch (e) {} }
  function saveTracker() { try { localStorage.setItem(KEYS.tracker, JSON.stringify(tracker)); } catch (e) {} }

  /* ══════════ 파생 지표 ══════════ */
  function netOf(r) { return Math.max(0, (r.gmv || 0) - (r.refund || 0)); }
  function cvrOf(r) { return r.viewers > 0 ? r.orders / r.viewers * 100 : 0; }
  function aovOf(r) { return r.orders > 0 ? netOf(r) / r.orders : 0; }
  function perViewerOf(r) { return r.viewers > 0 ? netOf(r) / r.viewers : 0; }

  function rateSettings() {
    return {
      platformFee: settings.platformFee, pgFee: settings.pgFee, costRate: settings.costRate,
      coupon: settings.coupon, shipping: settings.shipping, staff: settings.staff,
      guarantee: settings.guarantee, incentive: settings.incentive, tax: settings.tax
    };
  }

  /* ── 정산 계산 ── */
  function calcSettlement(inp) {
    var gmv = Math.max(0, inp.gmv || 0);
    var refund = Math.max(0, Math.min(inp.refund || 0, gmv));
    var orders = Math.max(0, Math.floor(inp.orders || 0));
    var net = gmv - refund;
    var pf = Math.round(net * (inp.platformFee || 0) / 100);
    var pg = Math.round(net * (inp.pgFee || 0) / 100);
    var cost = Math.round(net * (inp.costRate || 0) / 100);
    var incentive = Math.round(net * (inp.incentive || 0) / 100);
    var guarantee = Math.max(0, inp.guarantee || 0);
    var staff = Math.max(0, inp.staff || 0);
    var hostGross = guarantee + incentive;
    var taxRate = Number(inp.tax) || 0;
    var withholding = Math.round(hostGross * taxRate / 100);
    var hostNet = hostGross - withholding;
    var coupon = orders * Math.max(0, inp.coupon || 0);
    var shipping = orders * Math.max(0, inp.shipping || 0);
    var fixed = guarantee + staff;
    var totalCost = pf + pg + cost + hostGross + staff + coupon + shipping;
    var profit = net - totalCost;
    var margin = net > 0 ? profit / net * 100 : 0;
    return {
      gmv: gmv, refund: refund, orders: orders, net: net, pf: pf, pg: pg, cost: cost,
      incentive: incentive, guarantee: guarantee, staff: staff, hostGross: hostGross,
      taxRate: taxRate, withholding: withholding, hostNet: hostNet, coupon: coupon,
      shipping: shipping, fixed: fixed, totalCost: totalCost, profit: profit, margin: margin
    };
  }
  function calcBep(inp, s) {
    var aov = s.orders > 0 ? s.net / s.orders : 0;
    var varRate = ((inp.platformFee || 0) + (inp.pgFee || 0) + (inp.costRate || 0) + (inp.incentive || 0)) / 100;
    var contribution = aov * (1 - varRate) - (inp.shipping || 0);
    var coupon = inp.coupon || 0;
    var netContribution = contribution - coupon;
    var units = netContribution > 0 ? Math.ceil(s.fixed / netContribution) : null;
    var sales = units !== null ? units * aov : null;
    return { aov: aov, contribution: contribution, netContribution: netContribution, coupon: coupon, units: units, sales: sales };
  }
  function calcCompare(inp, s) {
    var base = s.net - s.pf - s.pg - s.cost - s.coupon - s.shipping;
    var perfCost = Math.round(s.net * PERF_RS / 100) + s.staff;
    var opts = [
      { key: 'self', name: '셀프 방송', desc: '제작비 0원 · 쇼호스트·제작 인건비 없이 직접 진행', value: base },
      { key: 'perf', name: '성과연동', desc: 'R/S ' + PERF_RS + '% + 제작비 ' + fmtWon(s.staff), value: base - perfCost },
      { key: 'fixed', name: '고정 대행', desc: '쇼호스트 + 제작 전체 ' + fmtWon(FIXED_AGENCY) + ' 고정', value: base - FIXED_AGENCY }
    ];
    var best = Math.max.apply(null, opts.map(function (o) { return o.value; }));
    var threshold = s.staff < FIXED_AGENCY ? Math.max(0, Math.round((FIXED_AGENCY - s.staff) / (PERF_RS / 100))) : 0;
    return { options: opts, best: best, base: base, threshold: threshold };
  }
  function recordProfit(r) {
    var inp = rateSettings();
    inp.gmv = r.gmv; inp.refund = r.refund; inp.orders = r.orders;
    return calcSettlement(inp).profit;
  }
  function taxLabel(t) {
    if (Number(t) === 3.3) return '사업소득 3.3%';
    if (Number(t) === 8.8) return '기타소득 8.8%';
    return '없음(세금계산서)';
  }
  function presetName() {
    var p = settings.preset;
    if (p === 'naver-live') return '네이버 쇼핑라이브 (버티컬 0.9% + 판매 ' + settings.salesType + '% + Npay ' + NPAY[settings.npay] + ')';
    if (p === 'naver-calendar') return '네이버 캘린더 노출형 (버티컬 2.7% + 판매 ' + settings.salesType + '% + Npay ' + NPAY[settings.npay] + ')';
    if (p === 'kgt') return KGT[settings.kgt].label + ' ' + KGT[settings.kgt].rate + '%';
    return '직접 입력';
  }

  /* ══════════ 엘리먼트 참조 ══════════ */
  var el = {};
  function cacheEls() {
    [
      'dashLead', 'dashPeriod', 'dashPlatform', 'dashHost', 'dashTarget',
      'kpiGmv', 'kpiGmvSub', 'kpiNet', 'kpiNetSub', 'kpiProfit', 'kpiProfitSub', 'kpiAch', 'kpiAchBar', 'kpiAchSub',
      'kpiCvr', 'kpiCvrSub', 'kpiAov', 'kpiAovSub', 'kpiPerViewer', 'kpiPerViewerSub', 'kpiOrders', 'kpiOrdersSub',
      'chartPlatform', 'chartHost', 'chartTrend',
      'reportSelect', 'reportGrid', 'btnCopyReport', 'btnPrintReport', 'btnPrintSales', 'reportCard',
      'dbSearch', 'dbPlatform', 'dbHost', 'dbStatus', 'dbFrom', 'dbTo', 'dbFilterReset', 'dbSummary',
      'dbBody', 'dbCards', 'dbEmpty', 'btnNewRecord', 'btnExportCsv', 'btnImportCsv', 'csvFile',
      'btnExportJson', 'btnImportJson', 'jsonFile', 'btnResetSample',
      'liveTitle', 'liveUnitPrice', 'liveTarget', 'liveHost', 'livePlatform', 'liveViewers', 'liveIncRate',
      'liveBadge', 'liveElapsed', 'liveRateLabel', 'liveOrders', 'liveGmv', 'liveBar', 'liveAch', 'liveRemain',
      'liveIncentive', 'btnSub1', 'btnLiveReset', 'btnSim', 'btnSimText', 'simSpeed', 'liveSpark', 'liveLog', 'btnSaveLive', 'liveSaveNote',
      'setSource', 'setSourceNote', 'setGmv', 'setRefund', 'setOrders', 'setTitle',
      'naverPanel', 'kgtPanel', 'setNpay', 'setSalesType', 'setVerticalLabel', 'setSalesLabel', 'setNpayLabel', 'setNaverTotal',
      'kgtSeg', 'setPlatformFee', 'setPgFee', 'setFeeNote', 'setCostRate', 'setCoupon', 'setShipping', 'setStaff', 'setGuarantee', 'setIncentive', 'setTax',
      'setProfit', 'setMargin', 'setNetLabel', 'setHostNet', 'setHostNote', 'setBreakdownBody', 'setHostBox',
      'bepFixed', 'bepAov', 'bepContribution', 'bepCoupon', 'bepNetContribution', 'bepOrders', 'bepUnits', 'bepSales', 'bepNote',
      'compareGrid', 'compareNote', 'setStatement', 'btnCopyStatement',
      'modalBackdrop', 'modalTitle', 'modalClose', 'modalCancel', 'recordForm', 'fId', 'fDate', 'fPlatform', 'fTitle', 'fHost',
      'fGoal', 'fViewers', 'fOrders', 'fGmv', 'fRefund', 'fStatus', 'hostList', 'formError', 'btnSaveRecord', 'printArea'
    ].forEach(function (id) { el[id] = document.getElementById(id); });
  }

  /* ══════════ 옵션 채우기 ══════════ */
  function platformOptions() {
    var list = PLATFORMS.slice();
    records.forEach(function (r) { if (r.platform && list.indexOf(r.platform) < 0) list.push(r.platform); });
    return list;
  }
  function hostOptions() {
    var list = [];
    records.forEach(function (r) { if (r.host && list.indexOf(r.host) < 0) list.push(r.host); });
    tracker.host && list.indexOf(tracker.host) < 0 && list.push(tracker.host);
    return list;
  }
  function fillSelect(sel, options, current, allLabel) {
    var html = '';
    if (allLabel) html += '<option value="all">' + esc(allLabel) + '</option>';
    options.forEach(function (o) {
      var v = typeof o === 'string' ? o : o.value;
      var l = typeof o === 'string' ? o : o.label;
      html += '<option value="' + esc(v) + '">' + esc(l) + '</option>';
    });
    sel.innerHTML = html;
    if (current !== undefined && current !== null) {
      var has = Array.prototype.some.call(sel.options, function (op) { return op.value === current; });
      sel.value = has ? current : (allLabel ? 'all' : (sel.options[0] ? sel.options[0].value : ''));
    }
  }
  function refreshSelects() {
    var plats = platformOptions();
    var hosts = hostOptions();
    fillSelect(el.dashPlatform, plats, state.dashPlatform, '전체');
    fillSelect(el.dashHost, hosts, state.dashHost, '전체');
    fillSelect(el.dbPlatform, plats, state.dbPlatform, '전체');
    fillSelect(el.dbHost, hosts, state.dbHost, '전체');
    fillSelect(el.livePlatform, plats, tracker.platform, null);
    fillSelect(el.fPlatform, plats, null, null);
    el.hostList.innerHTML = hosts.map(function (h) { return '<option value="' + esc(h) + '"></option>'; }).join('');
  }

  /* ══════════ 1. 대시보드 ══════════ */
  function dashFiltered() {
    var now = new Date();
    var cutoff7 = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6).getTime();
    return records.filter(function (r) {
      if (state.dashPlatform !== 'all' && r.platform !== state.dashPlatform) return false;
      if (state.dashHost !== 'all' && r.host !== state.dashHost) return false;
      var d = dateObj(r);
      if (state.dashPeriod === 'month') {
        if (d.getFullYear() !== now.getFullYear() || d.getMonth() !== now.getMonth()) return false;
      } else if (state.dashPeriod === '7d') {
        if (d.getTime() < cutoff7) return false;
      }
      return true;
    }).sort(function (a, b) { return dateObj(a) - dateObj(b); });
  }

  function renderDash() {
    refreshSelects();
    el.dashPeriod.value = state.dashPeriod;
    el.dashPlatform.value = state.dashPlatform;
    el.dashHost.value = state.dashHost;
    el.dashTarget.value = settings.target;

    dashRows = dashFiltered();
    var n = dashRows.length;
    var gmv = 0, refund = 0, net = 0, orders = 0, viewers = 0, profit = 0;
    dashRows.forEach(function (r) {
      gmv += r.gmv; refund += r.refund; net += netOf(r); orders += r.orders; viewers += r.viewers;
      profit += recordProfit(r);
    });
    var margin = net > 0 ? profit / net * 100 : 0;
    var target = Math.max(0, settings.target || 0);
    var ach = target > 0 ? gmv / target * 100 : 0;
    var cvr = viewers > 0 ? orders / viewers * 100 : 0;
    var aov = orders > 0 ? net / orders : 0;
    var pv = viewers > 0 ? net / viewers : 0;

    el.dashLead.textContent = n > 0
      ? '조회 ' + n + '건 · ' + fmtDateTime(dashRows[0].date).slice(0, 5) + ' ~ ' + fmtDateTime(dashRows[n - 1].date) + ' · 회사 순수익은 자동 정산 탭의 수수료·원가·호스트 가정 기준입니다.'
      : '조건에 맞는 방송이 없습니다. 방송 매출 DB에 기록을 추가하거나 필터를 바꿔 보세요.';

    el.kpiGmv.textContent = fmtWon(gmv);
    el.kpiGmvSub.textContent = '주문 ' + fmtNum(orders) + '건 · 방송 ' + n + '편';
    el.kpiNet.textContent = fmtWon(net);
    el.kpiNetSub.textContent = '취소·반품 ' + fmtWon(refund) + (gmv > 0 ? ' (' + fmtPct(refund / gmv * 100) + ')' : '');
    el.kpiProfit.textContent = fmtWon(profit);
    el.kpiProfitSub.textContent = '순이익률 ' + fmtPct(margin) + ' · 수수료 ' + settings.platformFee + '%·원가 ' + settings.costRate + '% 기준';
    el.kpiAch.textContent = target > 0 ? fmtPct(ach) : '—';
    el.kpiAchBar.style.width = Math.max(0, Math.min(100, ach)) + '%';
    el.kpiAchBar.className = ach >= 100 ? 'over' : '';
    el.kpiAchSub.textContent = target > 0 ? '목표 ' + fmtWon(target) + ' · ' + (ach >= 100 ? '초과 ' + fmtWon(gmv - target) : '부족 ' + fmtWon(Math.max(0, target - gmv))) : '목표 매출을 입력하세요';

    el.kpiCvr.textContent = viewers > 0 ? fmtPct(cvr, 2) : '-';
    el.kpiCvrSub.textContent = '주문 ' + fmtNum(orders) + ' ÷ 시청자 ' + fmtNum(viewers);
    el.kpiAov.textContent = orders > 0 ? fmtWon(Math.round(aov)) : '-';
    el.kpiAovSub.textContent = '순매출 ' + fmtWon(net) + ' ÷ 주문 ' + fmtNum(orders) + '건';
    el.kpiPerViewer.textContent = viewers > 0 ? fmtWon(Math.round(pv)) : '-';
    el.kpiPerViewerSub.textContent = '순매출 ÷ 시청자 ' + fmtNum(viewers) + '명';
    el.kpiOrders.textContent = fmtNum(orders) + '건';
    el.kpiOrdersSub.textContent = '시청자 ' + fmtNum(viewers) + '명';

    renderCharts();
    renderReportSelect();
    renderReport();
  }

  function renderCharts() {
    // 1) 플랫폼별 매출 비중
    var byPlat = {};
    dashRows.forEach(function (r) { byPlat[r.platform] = (byPlat[r.platform] || 0) + r.gmv; });
    var platRows = Object.keys(byPlat).map(function (k) { return { name: k, value: byPlat[k] }; })
      .sort(function (a, b) { return b.value - a.value; });
    platRows.forEach(function (r, i) { r.color = COLORS[i % COLORS.length]; });
    renderDonut(el.chartPlatform, platRows);

    // 2) 쇼호스트별 매출 랭킹 & 전환율
    var byHost = {};
    dashRows.forEach(function (r) {
      var h = r.host || '(미지정)';
      if (!byHost[h]) byHost[h] = { name: h, gmv: 0, net: 0, orders: 0, viewers: 0 };
      byHost[h].gmv += r.gmv; byHost[h].net += netOf(r); byHost[h].orders += r.orders; byHost[h].viewers += r.viewers;
    });
    var hostRows = Object.keys(byHost).map(function (k) {
      var o = byHost[k];
      o.cvr = o.viewers > 0 ? o.orders / o.viewers * 100 : 0;
      return o;
    }).sort(function (a, b) { return b.gmv - a.gmv; });
    renderHostChart(el.chartHost, hostRows);

    // 3) 일별 매출 추이
    var byDate = {};
    dashRows.forEach(function (r) {
      var d = r.date.slice(0, 10);
      if (!byDate[d]) byDate[d] = { date: d, gmv: 0, net: 0 };
      byDate[d].gmv += r.gmv; byDate[d].net += netOf(r);
    });
    var dateRows = Object.keys(byDate).sort().map(function (k) { return byDate[k]; });
    renderTrendChart(el.chartTrend, dateRows);
  }

  function renderDonut(container, items) {
    if (!items.length) { container.innerHTML = '<p class="chart-empty">표시할 매출이 없습니다.</p>'; return; }
    var total = items.reduce(function (a, b) { return a + b.value; }, 0);
    var W = 220, cx = 110, cy = 110, r = 76, sw = 30;
    var C = 2 * Math.PI * r;
    var off = 0, segs = '';
    items.forEach(function (it) {
      var frac = total > 0 ? it.value / total : 0;
      var len = frac * C;
      segs += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + it.color + '" stroke-width="' + sw +
        '" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-off).toFixed(2) +
        '" transform="rotate(-90 ' + cx + ' ' + cy + ')"/>';
      off += len;
    });
    var legend = items.map(function (it) {
      return '<li><span class="dot" style="background:' + it.color + '"></span><span class="leg-name" title="' + esc(it.name) + '">' + esc(it.name) + '</span>' +
        '<span class="leg-val">' + fmtCompact(it.value) + '원</span><span class="leg-pct">' + (total > 0 ? (it.value / total * 100).toFixed(1) : '0.0') + '%</span></li>';
    }).join('');
    container.innerHTML = '<div class="donut-wrap"><div class="donut"><svg viewBox="0 0 220 220" role="img" aria-label="플랫폼별 매출 비중 도넛 차트">' +
      '<circle cx="110" cy="110" r="' + r + '" fill="none" stroke="#EEF2F6" stroke-width="' + sw + '"/>' + segs +
      '<text x="110" y="101" text-anchor="middle" font-size="12" font-weight="700" fill="#64748B">총매출</text>' +
      '<text x="110" y="124" text-anchor="middle" font-size="19" font-weight="800" fill="#0F172A">' + fmtCompact(total) + '원</text>' +
      '<text x="110" y="142" text-anchor="middle" font-size="10.5" font-weight="600" fill="#94A3B8">' + items.length + '개 플랫폼</text>' +
      '</svg></div><ul class="legend">' + legend + '</ul></div>';
  }

  function renderHostChart(container, rows) {
    if (!rows.length) { container.innerHTML = '<p class="chart-empty">표시할 쇼호스트 매출이 없습니다.</p>'; return; }
    var narrow = window.innerWidth < 720;
    var W = narrow ? 340 : 520;
    var rowH = narrow ? 54 : 50;
    var H = rows.length * rowH + 6;
    var max = Math.max.apply(null, rows.map(function (r) { return r.gmv; }).concat([1]));
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="쇼호스트별 매출 랭킹과 전환율">';
    rows.forEach(function (r, i) {
      var y = i * rowH + 4;
      var nameW = narrow ? 74 : 96;
      var barX = nameW;
      var right = W - 6;
      var barW = right - barX - (narrow ? 78 : 92);
      var w = Math.max(4, r.gmv / max * barW);
      out += '<text x="4" y="' + (y + 18) + '" font-size="' + (narrow ? 13 : 14) + '" font-weight="800" fill="#0F172A">' + esc(r.name) + '</text>';
      out += '<text x="4" y="' + (y + 35) + '" font-size="' + (narrow ? 10.5 : 11.5) + '" font-weight="700" fill="#059669">CVR ' + r.cvr.toFixed(2) + '%</text>';
      out += '<rect x="' + barX + '" y="' + (y + 8) + '" width="' + barW + '" height="18" rx="6" fill="#EEF2F6"/>';
      out += '<rect x="' + barX + '" y="' + (y + 8) + '" width="' + w.toFixed(1) + '" height="18" rx="6" fill="' + COLORS[i % COLORS.length] + '"/>';
      out += '<text x="' + right + '" y="' + (y + 22) + '" text-anchor="end" font-size="' + (narrow ? 11.5 : 13) + '" font-weight="800" fill="#0F172A">' + fmtCompact(r.gmv) + '원</text>';
      out += '<text x="' + right + '" y="' + (y + 37) + '" text-anchor="end" font-size="' + (narrow ? 10 : 11) + '" font-weight="600" fill="#64748B">주문 ' + fmtNum(r.orders) + '건</text>';
    });
    out += '</svg>';
    container.innerHTML = out;
  }

  function niceMax(v) {
    if (v <= 0) return 1;
    var p = Math.pow(10, Math.floor(Math.log10(v)));
    var n = v / p;
    var f = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
    return f * p;
  }
  function renderTrendChart(container, rows) {
    if (!rows.length) { container.innerHTML = '<p class="chart-empty">표시할 일별 매출이 없습니다.</p>'; return; }
    var narrow = window.innerWidth < 720;
    var W = narrow ? 340 : 1040, H = narrow ? 200 : 260;
    var padL = narrow ? 40 : 56, padR = 10, padT = 20, padB = 28;
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var max = niceMax(Math.max.apply(null, rows.map(function (r) { return r.gmv; }).concat([1])));
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="일별 매출 추이 막대와 순매출 선 차트">';
    var g;
    for (g = 0; g <= 4; g++) {
      var gy = padT + plotH - plotH * g / 4;
      out += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (padL + plotW) + '" y2="' + gy + '" stroke="#E2E8F0" stroke-width="1"' + (g === 0 ? '' : ' stroke-dasharray="3 4"') + '/>';
      out += '<text x="' + (padL - 6) + '" y="' + (gy + 3.5) + '" text-anchor="end" font-size="' + (narrow ? 9.5 : 11) + '" fill="#64748B">' + fmtCompact(max * g / 4) + '</text>';
    }
    var band = plotW / rows.length;
    var barW = Math.min(narrow ? 20 : 46, band * 0.48);
    var pts = [];
    rows.forEach(function (r, i) {
      var cx = padL + band * (i + 0.5);
      var bh = r.gmv / max * plotH;
      var by = padT + plotH - bh;
      out += '<rect x="' + (cx - barW / 2).toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="5" fill="#A9C4FA"/>';
      if (!(narrow && rows.length > 4)) {
        out += '<text x="' + cx.toFixed(1) + '" y="' + (by - 5).toFixed(1) + '" text-anchor="middle" font-size="' + (narrow ? 9 : 11.5) + '" font-weight="700" fill="#334155">' + fmtCompact(r.gmv) + '</text>';
      }
      var parts = r.date.split('-');
      out += '<text x="' + cx.toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="' + (narrow ? 10 : 11.5) + '" font-weight="700" fill="#64748B">' + Number(parts[1]) + '/' + Number(parts[2]) + '</text>';
      var ny = padT + plotH - r.net / max * plotH;
      pts.push([cx, ny]);
    });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    out += '<path d="' + line + '" fill="none" stroke="#059669" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>';
    pts.forEach(function (p) {
      out += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="' + (narrow ? 3 : 4) + '" fill="#059669" stroke="#FFFFFF" stroke-width="1.5"/>';
    });
    out += '</svg>';
    container.innerHTML = out;
  }

  /* ── 9칸 보고서 ── */
  function goalOf(r) {
    if (r.goal && r.goal > 0) return r.goal;
    var month = (r.date || '').slice(0, 7);
    var same = records.filter(function (x) { return (x.date || '').slice(0, 7) === month; });
    var monthly = settings.target || 0;
    return same.length ? Math.round(monthly / same.length / 10000) * 10000 : monthly;
  }

  function reportTips(r, m) {
    var tips = [];
    if (r.viewers > 0) {
      if (m.cvr < 2) tips.push('구매전환율 ' + m.cvr.toFixed(2) + '% — 오프닝 3초 후킹과 핵심 혜택 자막을 앞으로, 구매 유도 멘트를 5분마다 반복');
      else if (m.cvr >= 4) tips.push('구매전환율 ' + m.cvr.toFixed(2) + '%로 높음 — 예고 알림·캘린더 노출로 유입을 더 키우기');
      else tips.push('구매전환율 ' + m.cvr.toFixed(2) + '% — 잘 팔린 구간의 상품·멘트를 다시 배치하고 핀 고정 혜택을 강조');
    }
    if (r.orders > 0 && m.aov < 40000) tips.push('객단가 ' + fmtWon(Math.round(m.aov)) + ' — 세트·묶음 배송 구성으로 객단가 올리기');
    if (m.refundRate > 8) tips.push('취소·반품률 ' + m.refundRate.toFixed(1) + '% — 사이즈·옵션·배송일 고지와 시연을 강화');
    if (m.ach !== null) {
      if (m.ach >= 100) tips.push('목표 ' + m.ach.toFixed(0) + '% 달성 — 같은 포맷으로 재방송하거나 시간대·상품 수를 확장');
      else if (m.ach < 80) tips.push('목표 ' + m.ach.toFixed(0) + '%로 미달 — 상품 수·방송 시간·유입 채널을 조정');
    }
    if (r.viewers > 0 && m.pv < 1000) tips.push('시청자 1인당 매출 ' + fmtWon(Math.round(m.pv)) + ' — 혜택 자막·핀 고정·쿠폰 타이밍으로 전환 강화');
    if (tips.length < 2) tips.push('이번 방송에서 잘 팔린 상품과 시간대를 기록해 다음 편 편성에 반영');
    if (tips.length < 2) tips.push('방송 후 7일 뒤 취소·반품이 반영되면 정산 상태를 "정산완료(취소반영)"로 바꿔 확정 수치 확인');
    return tips.slice(0, 3);
  }

  function buildReport(r) {
    var net = netOf(r), cvr = cvrOf(r), aov = aovOf(r), pv = perViewerOf(r);
    var goal = goalOf(r);
    var ach = goal > 0 ? r.gmv / goal * 100 : null;
    var profit = recordProfit(r);
    var margin = net > 0 ? profit / net * 100 : 0;
    var refundRate = r.gmv > 0 ? r.refund / r.gmv * 100 : 0;
    var d = new Date(r.date);
    var md = pad2(d.getMonth() + 1) + '/' + pad2(d.getDate());
    var m = { cvr: cvr, aov: aov, pv: pv, refundRate: refundRate, ach: ach };
    var tips = reportTips(r, m);

    var lead = md + ' ' + r.platform + ' "' + r.title + '" — ' +
      (ach !== null ? '목표 ' + ach.toFixed(1) + '% ' + (ach >= 100 ? '초과 달성' : '미달') + ', ' : '') +
      '순매출 ' + fmtWon(net) + ', CVR ' + cvr.toFixed(2) + '%, 회사 순이익 ' + fmtWon(profit);

    var achLine = ach === null ? '목표 미설정 (월 목표 기준으로 자동 배분)'
      : '목표 ' + fmtWon(goal) + ' · 달성 ' + ach.toFixed(1) + '% — ' + (ach >= 100 ? '초과 ' + fmtWon(r.gmv - goal) : '부족 ' + fmtWon(Math.max(0, goal - r.gmv)));

    var cells = [
      { no: '01', title: '한줄결론', cls: 'rcell-lead', big: lead, lines: [] },
      {
        no: '02', title: '방송개요', lines: [
          '일시: ' + fmtDateLong(r.date) + ' · 플랫폼: ' + r.platform + ' · 쇼호스트: ' + (r.host || '-'),
          '방송명: ' + r.title
        ]
      },
      { no: '03', title: '목표 달성', big: ach === null ? '—' : ach.toFixed(1) + '%', lines: [achLine] },
      { no: '04', title: '시청', big: fmtNum(r.viewers) + '명', lines: ['시청자 1인당 매출 ' + fmtWon(Math.round(pv))] },
      { no: '05', title: '구매전환', big: 'CVR ' + cvr.toFixed(2) + '%', lines: ['주문 ' + fmtNum(r.orders) + '건 · 시청자 100명당 ' + cvr.toFixed(1) + '건'] },
      { no: '06', title: '순매출 / 객단가', big: fmtWon(net), lines: ['객단가 ' + fmtWon(Math.round(aov)) + ' · 취소·반품 ' + fmtWon(r.refund) + ' (' + refundRate.toFixed(1) + '%)'] },
      { no: '07', title: '회사 손익 (정산 가정)', big: fmtWon(profit), lines: ['순이익률 ' + margin.toFixed(1) + ' · 총매출 ' + fmtWon(r.gmv) + ' − 수수료·원가·호스트·쿠폰·배송'] },
      { no: '08', title: '정산 상태', big: STATUS_SHORT[r.status] || r.status, lines: [STATUS_DESC[r.status] || ''] },
      { no: '09', title: '다음 제안', lines: tips }
    ];

    var text = '[라이브커머스 방송 결과 보고서 — 9칸 요약]\n';
    cells.forEach(function (c) {
      text += '\n■ ' + c.no + '. ' + c.title + '\n';
      if (c.big) text += c.big + '\n';
      (c.lines || []).forEach(function (l) { text += (c.title === '다음 제안' ? '- ' : '') + l + '\n'; });
    });
    text += '\n※ 회사 손익은 자동 정산 탭의 수수료·원가·호스트 가정 기준이며, 실제 정산은 플랫폼 정산 내역이 최종 기준입니다.\n';
    return { cells: cells, text: text, meta: { md: md, ach: ach, net: net, cvr: cvr, aov: aov, pv: pv, profit: profit, margin: margin } };
  }

  function renderReportSelect() {
    var sorted = records.slice().sort(function (a, b) { return dateObj(b) - dateObj(a); });
    if (!sorted.length) {
      el.reportSelect.innerHTML = '<option value="">방송 없음</option>';
      state.reportId = null;
      return;
    }
    if (!state.reportId || !sorted.some(function (r) { return r.id === state.reportId; })) state.reportId = sorted[0].id;
    el.reportSelect.innerHTML = sorted.map(function (r) {
      return '<option value="' + esc(r.id) + '">' + esc(fmtDateTime(r.date) + ' · ' + r.platform + ' · ' + r.title) + '</option>';
    }).join('');
    el.reportSelect.value = state.reportId;
  }

  function reportRecord() {
    return records.find(function (r) { return r.id === state.reportId; }) || null;
  }

  function renderReport() {
    var r = reportRecord();
    if (!r) {
      el.reportGrid.innerHTML = '<div class="rcell"><span class="rcell-no">안내</span><h4>방송을 먼저 기록해 주세요</h4><p>방송 매출 DB에 방송을 추가하면 9칸 결과 보고서가 자동으로 만들어집니다.</p></div>';
      lastReportText = '';
      return;
    }
    var rep = buildReport(r);
    lastReportText = rep.text;
    el.reportGrid.innerHTML = rep.cells.map(function (c) {
      var body = '';
      if (c.big) body += '<p class="big">' + esc(c.big) + '</p>';
      if (c.title === '다음 제안') {
        body += '<ul>' + (c.lines || []).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
      } else {
        body += (c.lines || []).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
      }
      return '<div class="rcell ' + (c.cls || '') + '"><span class="rcell-no">' + c.no + '</span><h4>' + esc(c.title) + '</h4>' + body + '</div>';
    }).join('');
  }

  function reportPrintHtml(r) {
    var rep = buildReport(r);
    var cells = rep.cells.map(function (c) {
      var body = '';
      if (c.big) body += '<p><b>' + esc(c.big) + '</b></p>';
      if (c.title === '다음 제안') {
        body += '<ul>' + (c.lines || []).map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>';
      } else {
        body += (c.lines || []).map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
      }
      return '<div class="p-cell ' + (c.cls ? 'lead' : '') + '"><h3>' + esc(c.no + '. ' + c.title) + '</h3>' + body + '</div>';
    }).join('');
    return '<div class="print-sheet">' +
      '<div class="p-head"><div><h1>라이브커머스 방송 결과 보고서 (9칸)</h1><p>' + esc(fmtDateLong(r.date) + ' · ' + r.platform + ' · ' + r.title + ' · ' + (r.host || '-')) + '</p></div>' +
      '<div class="p-meta">출력일 ' + ymd().replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3') + '<br>LiveSales DB</div></div>' +
      '<div class="p-grid9">' + cells + '</div>' +
      '<div class="p-foot">※ 회사 손익은 자동 정산 탭의 수수료·원가·호스트·쿠폰·배송비 가정 기준이며, 실제 정산은 플랫폼 정산 내역이 최종 기준입니다. · 라이브커머스 회사 매출·DB 스튜디오</div>' +
      '</div>';
  }

  /* ── A4 회사 매출표 ── */
  function salesPrintHtml(rows) {
    var n = rows.length;
    var gmv = 0, refund = 0, net = 0, orders = 0, viewers = 0, profit = 0;
    rows.forEach(function (r) { gmv += r.gmv; refund += r.refund; net += netOf(r); orders += r.orders; viewers += r.viewers; profit += recordProfit(r); });
    var cvr = viewers > 0 ? orders / viewers * 100 : 0;
    var aov = orders > 0 ? net / orders : 0;
    var pv = viewers > 0 ? net / viewers : 0;
    var margin = net > 0 ? profit / net * 100 : 0;
    var target = settings.target || 0;
    var ach = target > 0 ? gmv / target * 100 : 0;
    var period = n > 0 ? fmtDateLong(rows[0].date).slice(0, 10) + ' ~ ' + fmtDateLong(rows[n - 1].date).slice(0, 10) : '-';
    var filters = '기간: ' + ({ all: '전체', month: '이번 달', '7d': '최근 7일' }[state.dashPeriod] || state.dashPeriod) +
      ' · 플랫폼: ' + (state.dashPlatform === 'all' ? '전체' : state.dashPlatform) +
      ' · 쇼호스트: ' + (state.dashHost === 'all' ? '전체' : state.dashHost);

    // 플랫폼별
    var byPlat = {};
    rows.forEach(function (r) {
      if (!byPlat[r.platform]) byPlat[r.platform] = { gmv: 0, net: 0, orders: 0, viewers: 0, n: 0 };
      byPlat[r.platform].gmv += r.gmv; byPlat[r.platform].net += netOf(r); byPlat[r.platform].orders += r.orders; byPlat[r.platform].viewers += r.viewers; byPlat[r.platform].n++;
    });
    var platHtml = Object.keys(byPlat).sort(function (a, b) { return byPlat[b].gmv - byPlat[a].gmv; }).map(function (k) {
      var o = byPlat[k];
      return '<tr><td>' + esc(k) + '</td><td class="num">' + o.n + '</td><td class="num">' + fmtWon(o.gmv) + '</td><td class="num">' + fmtWon(o.net) +
        '</td><td class="num">' + (gmv > 0 ? (o.gmv / gmv * 100).toFixed(1) : '0.0') + '%</td><td class="num">' + fmtNum(o.orders) +
        '</td><td class="num">' + (o.viewers > 0 ? (o.orders / o.viewers * 100).toFixed(2) : '0.00') + '%</td></tr>';
    }).join('');

    var recHtml = rows.map(function (r) {
      return '<tr><td>' + esc(fmtDateLong(r.date).slice(5)) + '</td><td>' + esc(r.platform) + '</td><td>' + esc(r.title) + '</td><td>' + esc(r.host || '-') +
        '</td><td class="num">' + fmtNum(r.viewers) + '</td><td class="num">' + fmtNum(r.orders) + '</td><td class="num">' + fmtWon(r.gmv) +
        '</td><td class="num">' + fmtWon(r.refund) + '</td><td class="num">' + fmtWon(netOf(r)) +
        '</td><td class="num">' + cvrOf(r).toFixed(2) + '%</td><td class="num">' + fmtWon(Math.round(aovOf(r))) + '</td><td>' + esc(STATUS_SHORT[r.status] || r.status) + '</td></tr>';
    }).join('');

    return '<div class="print-sheet">' +
      '<div class="p-head"><div><h1>라이브커머스 회사 매출표</h1><p>' + esc(filters) + ' · 조회 기간 ' + esc(period) + ' · ' + n + '편</p></div>' +
      '<div class="p-meta">출력일 ' + ymd().replace(/(\d{4})(\d{2})(\d{2})/, '$1-$2-$3') + '<br>LiveSales DB</div></div>' +
      '<h2>1. 요약 지표</h2><div class="p-summary">' +
      '<div class="p-sum-item"><span>총매출 (GMV)</span><b>' + fmtWon(gmv) + '</b></div>' +
      '<div class="p-sum-item"><span>순매출</span><b>' + fmtWon(net) + '</b></div>' +
      '<div class="p-sum-item"><span>회사 순수익 (순이익률 ' + margin.toFixed(1) + '%)</span><b>' + fmtWon(profit) + '</b></div>' +
      '<div class="p-sum-item"><span>목표 달성률</span><b>' + (target > 0 ? ach.toFixed(1) + '%' : '—') + '</b></div>' +
      '<div class="p-sum-item"><span>구매전환율 (CVR)</span><b>' + cvr.toFixed(2) + '%</b></div>' +
      '<div class="p-sum-item"><span>객단가 (AOV)</span><b>' + fmtWon(Math.round(aov)) + '</b></div>' +
      '<div class="p-sum-item"><span>시청자 1인당 매출</span><b>' + fmtWon(Math.round(pv)) + '</b></div>' +
      '<div class="p-sum-item"><span>주문 / 시청자</span><b>' + fmtNum(orders) + '건 / ' + fmtNum(viewers) + '명</b></div>' +
      '</div>' +
      '<h2>2. 플랫폼별 매출</h2><table><thead><tr><th>플랫폼</th><th class="num">방송</th><th class="num">총매출</th><th class="num">순매출</th><th class="num">비중</th><th class="num">주문</th><th class="num">CVR</th></tr></thead><tbody>' +
      (platHtml || '<tr><td colspan="7">데이터 없음</td></tr>') + '</tbody></table>' +
      '<h2>3. 방송별 매출 상세</h2><table><thead><tr><th>일시</th><th>플랫폼</th><th>방송명</th><th>쇼호스트</th><th class="num">시청자</th><th class="num">주문</th><th class="num">총매출</th><th class="num">취소·반품</th><th class="num">순매출</th><th class="num">CVR</th><th class="num">객단가</th><th>상태</th></tr></thead><tbody>' +
      (recHtml || '<tr><td colspan="12">데이터 없음</td></tr>') + '</tbody></table>' +
      '<h2>4. 정산 가정</h2><table><tbody><tr><th style="width:22%">플랫폼 수수료</th><td>' + settings.platformFee + '% (' + esc(presetName()) + ')</td><th style="width:16%">PG 수수료</th><td>' + settings.pgFee + '%</td></tr>' +
      '<tr><th>상품 원가율</th><td>' + settings.costRate + '%</td><th>쇼호스트</th><td>개런티 ' + fmtWon(settings.guarantee) + '/편 + 인센티브 ' + settings.incentive + '%' + (Number(settings.tax) > 0 ? ' (원천징수 ' + settings.tax + '%)' : '') + '</td></tr>' +
      '<tr><th>라이브 쿠폰 / 배송비</th><td>' + fmtWon(settings.coupon) + ' / ' + fmtWon(settings.shipping) + ' (건당, 판매자 부담)</td><th>스태프·PD/제작비</th><td>' + fmtWon(settings.staff) + '/편</td></tr></tbody></table>' +
      '<div class="p-foot">※ 본 매출표는 입력된 방송 DB와 자동 정산 탭의 가정 기준으로 계산한 참고 자료이며, 실제 정산은 각 플랫폼 정산 내역이 최종 기준입니다. · 라이브커머스 회사 매출·DB 스튜디오 (LiveSales DB)</div>' +
      '</div>';
  }

  function printSales() {
    el.printArea.innerHTML = salesPrintHtml(dashRows);
    window.print();
  }
  function printReport() {
    var r = reportRecord();
    if (!r) { toast('인쇄할 방송이 없습니다. 방송 매출 DB에 먼저 기록해 주세요.', 'err'); return; }
    el.printArea.innerHTML = reportPrintHtml(r);
    window.print();
  }

  /* ══════════ 2. 방송 매출 DB ══════════ */
  function dbFiltered() {
    var q = state.dbSearch.trim().toLowerCase();
    return records.filter(function (r) {
      if (state.dbPlatform !== 'all' && r.platform !== state.dbPlatform) return false;
      if (state.dbHost !== 'all' && r.host !== state.dbHost) return false;
      if (state.dbStatus !== 'all' && r.status !== state.dbStatus) return false;
      var d10 = r.date.slice(0, 10);
      if (state.dbFrom && d10 < state.dbFrom) return false;
      if (state.dbTo && d10 > state.dbTo) return false;
      if (q) {
        var hay = (r.title + ' ' + r.host + ' ' + r.platform + ' ' + r.status).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    }).sort(function (a, b) { return dateObj(b) - dateObj(a); });
  }

  function statusPill(r) {
    return '<button type="button" class="status-pill ' + (STATUS_CLASS[r.status] || 'st-wait') + '" data-act="status" data-id="' + esc(r.id) + '" title="클릭하면 정산 상태가 다음 단계로 바뀝니다">' + esc(r.status) + '</button>';
  }

  function renderDb() {
    refreshSelects();
    el.dbPlatform.value = state.dbPlatform;
    el.dbHost.value = state.dbHost;
    el.dbStatus.value = state.dbStatus;
    el.dbSearch.value = state.dbSearch;
    el.dbFrom.value = state.dbFrom;
    el.dbTo.value = state.dbTo;

    var rows = dbFiltered();
    var gmv = 0, net = 0, orders = 0, viewers = 0;
    rows.forEach(function (r) { gmv += r.gmv; net += netOf(r); orders += r.orders; viewers += r.viewers; });
    var cvrAll = viewers > 0 ? orders / viewers * 100 : 0;
    var aovAll = orders > 0 ? net / orders : 0;
    el.dbSummary.innerHTML = '전체 <b>' + records.length + '건</b> 중 <b>' + rows.length + '건</b> 표시 · 총매출 <b>' + fmtWon(gmv) + '</b> · 순매출 <b>' + fmtWon(net) +
      '</b> · 주문 <b>' + fmtNum(orders) + '건</b> · 평균 CVR <b>' + cvrAll.toFixed(2) + '%</b> · 객단가 <b>' + fmtWon(Math.round(aovAll)) + '</b>';

    el.dbBody.innerHTML = rows.map(function (r) {
      return '<tr data-id="' + esc(r.id) + '">' +
        '<td class="cell-date">' + esc(fmtDateTime(r.date)) + '</td>' +
        '<td><span class="plat-tag">' + esc(r.platform) + '</span></td>' +
        '<td class="cell-title" title="' + esc(r.title) + '">' + esc(r.title) + '</td>' +
        '<td>' + esc(r.host || '-') + '</td>' +
        '<td class="num cell-mute">' + fmtNum(r.viewers) + '</td>' +
        '<td class="num cell-mute">' + fmtNum(r.orders) + '</td>' +
        '<td class="num cell-strong">' + fmtWon(r.gmv) + '</td>' +
        '<td class="num cell-strong">' + fmtWon(netOf(r)) + '</td>' +
        '<td class="num"><span class="cvr-pill">' + (r.viewers > 0 ? cvrOf(r).toFixed(2) + '%' : '—') + '</span></td>' +
        '<td class="num cell-mute">' + (r.orders > 0 ? fmtWon(Math.round(aovOf(r))) : '—') + '</td>' +
        '<td>' + statusPill(r) + '</td>' +
        '<td><div class="cell-actions">' +
          '<button type="button" class="row-btn" data-act="report" data-id="' + esc(r.id) + '" aria-label="9칸 보고서 보기" title="9칸 보고서"><svg class="ic" aria-hidden="true"><use href="#i-doc"/></svg></button>' +
          '<button type="button" class="row-btn" data-act="edit" data-id="' + esc(r.id) + '" aria-label="수정" title="수정"><svg class="ic" aria-hidden="true"><use href="#i-edit"/></svg></button>' +
          '<button type="button" class="row-btn danger" data-act="del" data-id="' + esc(r.id) + '" aria-label="삭제" title="삭제"><svg class="ic" aria-hidden="true"><use href="#i-trash"/></svg></button>' +
        '</div></td></tr>';
    }).join('');

    el.dbCards.innerHTML = rows.map(function (r) {
      return '<article class="rec-card" data-id="' + esc(r.id) + '">' +
        '<div class="rec-card-top"><div><div class="rec-card-title">' + esc(r.title) + '</div>' +
        '<div class="rec-card-meta"><span>' + esc(fmtDateTime(r.date)) + '</span><span class="plat-tag">' + esc(r.platform) + '</span><span>' + esc(r.host || '-') + '</span></div></div>' +
        statusPill(r) + '</div>' +
        '<div class="rec-metrics">' +
          '<div><span>총매출</span><b>' + fmtWon(r.gmv) + '</b></div>' +
          '<div><span>순매출</span><b>' + fmtWon(netOf(r)) + '</b></div>' +
          '<div><span>취소·반품</span><b>' + fmtWon(r.refund) + '</b></div>' +
          '<div><span>시청자</span><b>' + fmtNum(r.viewers) + '명</b></div>' +
          '<div><span>주문 · CVR</span><b>' + fmtNum(r.orders) + '건 · ' + (r.viewers > 0 ? cvrOf(r).toFixed(2) + '%' : '—') + '</b></div>' +
          '<div><span>객단가</span><b>' + (r.orders > 0 ? fmtWon(Math.round(aovOf(r))) : '—') + '</b></div>' +
          '<div><span>시청자 1인당 매출</span><b>' + (r.viewers > 0 ? fmtWon(Math.round(perViewerOf(r))) : '—') + '</b></div>' +
          '<div><span>목표 달성률</span><b>' + (goalOf(r) > 0 ? (r.gmv / goalOf(r) * 100).toFixed(1) + '%' : '—') + '</b></div>' +
          '<div><span>방송 목표</span><b>' + (r.goal > 0 ? fmtWon(r.goal) : '—') + '</b></div>' +
        '</div>' +
        '<div class="rec-actions">' +
          '<button type="button" class="btn" data-act="report" data-id="' + esc(r.id) + '"><svg class="ic" aria-hidden="true"><use href="#i-doc"/></svg>9칸 보고서</button>' +
          '<button type="button" class="btn" data-act="edit" data-id="' + esc(r.id) + '"><svg class="ic" aria-hidden="true"><use href="#i-edit"/></svg>수정</button>' +
          '<button type="button" class="btn" data-act="del" data-id="' + esc(r.id) + '"><svg class="ic" aria-hidden="true"><use href="#i-trash"/></svg>삭제</button>' +
        '</div></article>';
    }).join('');

    el.dbEmpty.hidden = rows.length > 0;
  }

  /* ── 모달 ── */
  function openRecordModal(id) {
    refreshSelects();
    var r = id ? records.find(function (x) { return x.id === id; }) : null;
    el.modalTitle.textContent = r ? '방송 수정' : '새 방송';
    el.fId.value = r ? r.id : '';
    el.fDate.value = r ? r.date : localDateTimeInput(new Date());
    el.fPlatform.value = r ? r.platform : PLATFORMS[0];
    if (el.fPlatform.value !== (r ? r.platform : PLATFORMS[0])) el.fPlatform.value = el.fPlatform.options[0].value;
    el.fTitle.value = r ? r.title : '';
    el.fHost.value = r ? r.host : '';
    el.fGoal.value = r ? (r.goal || '') : '';
    el.fViewers.value = r ? r.viewers : '';
    el.fOrders.value = r ? r.orders : '';
    el.fGmv.value = r ? r.gmv : '';
    el.fRefund.value = r ? (r.refund || '') : '';
    el.fStatus.value = r ? r.status : '방송직후(반영전)';
    el.formError.hidden = true;
    el.formError.textContent = '';
    el.modalBackdrop.hidden = false;
    setTimeout(function () { el.fTitle.focus(); }, 30);
  }
  function closeRecordModal() { el.modalBackdrop.hidden = true; }

  function submitRecord(e) {
    if (e) e.preventDefault();
    var date = normalizeDate(el.fDate.value);
    var platform = el.fPlatform.value;
    var title = el.fTitle.value.trim();
    var host = el.fHost.value.trim();
    var gmv = toNum(el.fGmv.value);
    var refund = toNum(el.fRefund.value);
    var viewers = toInt(el.fViewers.value);
    var orders = toInt(el.fOrders.value);
    var goal = toInt(el.fGoal.value);
    var status = el.fStatus.value;

    function fail(msg, focusEl) {
      el.formError.textContent = msg;
      el.formError.hidden = false;
      if (focusEl) focusEl.focus();
    }
    if (!date) return fail('방송일시를 입력해 주세요.', el.fDate);
    if (!title) return fail('방송명(상품명)을 입력해 주세요.', el.fTitle);
    if (!host) return fail('쇼호스트 이름을 입력해 주세요.', el.fHost);
    if (el.fGmv.value === '' || gmv < 0) return fail('총매출(GMV)을 0원 이상으로 입력해 주세요.', el.fGmv);
    if (refund < 0) return fail('취소·반품액은 0원 이상이어야 합니다.', el.fRefund);
    if (refund > gmv) return fail('취소·반품액은 총매출(GMV)을 넘을 수 없습니다.', el.fRefund);
    if (viewers < 0 || orders < 0) return fail('시청자수와 주문건수는 0 이상이어야 합니다.', el.fViewers);
    if (STATUSES.indexOf(status) < 0) return fail('정산 상태를 골라 주세요.', el.fStatus);

    var rec = {
      id: el.fId.value || uid(), date: date, platform: platform, title: title, host: host,
      viewers: viewers, orders: orders, gmv: Math.round(gmv), refund: Math.round(refund), goal: goal, status: status
    };
    var idx = records.findIndex(function (x) { return x.id === rec.id; });
    if (idx >= 0) records[idx] = rec; else records.push(rec);
    saveRecords();
    closeRecordModal();
    refreshSelects();
    renderDb();
    renderDash();
    toast(idx >= 0 ? '방송을 수정했습니다.' : '방송을 추가했습니다.');
  }

  function deleteRecord(id) {
    var r = records.find(function (x) { return x.id === id; });
    if (!r) return;
    if (!window.confirm('"' + r.title + '" (' + fmtDateTime(r.date) + ') 기록을 삭제할까요?')) return;
    records = records.filter(function (x) { return x.id !== id; });
    saveRecords();
    refreshSelects();
    renderDb();
    renderDash();
    if (settleSource === id) { settleSource = records.length ? records.slice().sort(function (a, b) { return dateObj(b) - dateObj(a); })[0].id : 'direct'; syncSettleInputs(); recalcSettle(); }
    toast('방송 기록을 삭제했습니다.');
  }

  function cycleStatus(id) {
    var r = records.find(function (x) { return x.id === id; });
    if (!r) return;
    var next = STATUSES[(STATUSES.indexOf(r.status) + 1) % STATUSES.length];
    r.status = next;
    saveRecords();
    renderDb();
    renderDash();
    if (settleSource === id) syncSettleInputs();
    recalcSettle();
    toast('정산 상태를 "' + next + '"(으)로 바꿨습니다.');
  }

  /* ── CSV / JSON ── */
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportCsv() {
    var rows = dbFiltered();
    var header = ['방송일시', '플랫폼', '방송명', '쇼호스트', '시청자수', '주문건수', '총매출', '취소·반품액', '순매출', '구매전환율(%)', '객단가(원)', '시청자1인당매출(원)', '목표매출', '정산상태'];
    var lines = [header.map(csvCell).join(',')];
    rows.forEach(function (r) {
      lines.push([fmtDateLong(r.date), r.platform, r.title, r.host, r.viewers, r.orders, r.gmv, r.refund, netOf(r),
        cvrOf(r).toFixed(2), Math.round(aovOf(r)), Math.round(perViewerOf(r)), r.goal || '', r.status].map(csvCell).join(','));
    });
    download('라이브매출DB_' + ymd() + '.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8;');
    toast('CSV를 내보냈습니다 (' + rows.length + '건 · UTF-8 BOM, 엑셀 한글 정상 표시).');
  }

  function parseCsv(text) {
    text = String(text || '').replace(/^\uFEFF/, '');
    var rows = [], row = [], field = '', inQ = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false;
        } else field += c;
      } else if (c === '"') inQ = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n') { row.push(field); field = ''; rows.push(row); row = []; }
      else if (c === '\r') { /* skip */ }
      else field += c;
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c2) { return String(c2).trim() !== ''; }); });
  }
  function colIndex(header, exactList, containsList) {
    var norm = header.map(function (h) { return String(h).replace(/\s/g, '').toLowerCase(); });
    var i, k;
    for (k = 0; k < exactList.length; k++) {
      i = norm.indexOf(exactList[k].toLowerCase());
      if (i >= 0) return i;
    }
    for (k = 0; k < (containsList || []).length; k++) {
      for (i = 0; i < norm.length; i++) if (norm[i].indexOf(containsList[k].toLowerCase()) >= 0) return i;
    }
    return -1;
  }
  function normalizeStatus(s) {
    s = String(s || '').trim();
    if (STATUSES.indexOf(s) >= 0) return s;
    if (s.indexOf('직후') >= 0 || s.indexOf('반영전') >= 0) return '방송직후(반영전)';
    if (s.indexOf('완료') >= 0) return '정산완료(취소반영)';
    return '정산대기';
  }
  function importCsvText(text) {
    var table = parseCsv(text);
    if (table.length < 2) { toast('CSV에 가져올 행이 없습니다.', 'err'); return 0; }
    var header = table[0];
    var iDate = colIndex(header, ['방송일시', '일시', '날짜'], ['방송일시', '일시', '날짜']);
    var iPlat = colIndex(header, ['플랫폼'], ['플랫폼']);
    var iTitle = colIndex(header, ['방송명', '상품명', '방송명/상품'], ['방송명', '상품명']);
    var iHost = colIndex(header, ['쇼호스트', '호스트'], ['쇼호스트', '호스트']);
    var iView = colIndex(header, ['시청자수', '시청자'], ['시청자']);
    var iOrd = colIndex(header, ['주문건수', '주문'], ['주문']);
    var iGmv = colIndex(header, ['총매출', '총매출(gmv)', 'gmv'], ['총매출']);
    var iRef = colIndex(header, ['취소·반품액', '취소반품액', '취소·반품', '반품액'], ['취소', '반품']);
    var iStatus = colIndex(header, ['정산상태', '상태'], ['정산상태', '상태']);
    var iGoal = colIndex(header, ['목표매출', '방송목표매출', '목표'], ['목표']);
    if (iDate < 0 || iTitle < 0 || iGmv < 0) {
      toast('CSV 첫 줄에 방송일시·방송명·총매출 열이 있어야 합니다. (내보내기 CSV 형식)', 'err');
      return 0;
    }
    var added = 0, skipped = 0;
    for (var r = 1; r < table.length; r++) {
      var row = table[r];
      var date = normalizeDate(row[iDate]);
      var title = iTitle >= 0 ? String(row[iTitle] || '').trim() : '';
      var gmv = toNum(row[iGmv]);
      if (!date || !title) { skipped++; continue; }
      var rec = normalizeRecord({
        id: uid(), date: date,
        platform: iPlat >= 0 && String(row[iPlat] || '').trim() ? String(row[iPlat]).trim() : PLATFORMS[0],
        title: title,
        host: iHost >= 0 ? String(row[iHost] || '').trim() : '',
        viewers: iView >= 0 ? row[iView] : 0,
        orders: iOrd >= 0 ? row[iOrd] : 0,
        gmv: gmv,
        refund: iRef >= 0 ? row[iRef] : 0,
        goal: iGoal >= 0 ? row[iGoal] : 0,
        status: iStatus >= 0 ? normalizeStatus(row[iStatus]) : '정산대기'
      });
      if (!rec) { skipped++; continue; }
      records.push(rec); added++;
    }
    if (added > 0) {
      saveRecords();
      refreshSelects();
      renderDb();
      renderDash();
    }
    toast(added > 0 ? 'CSV에서 ' + added + '건을 가져왔습니다.' + (skipped ? ' (' + skipped + '건은 형식이 맞지 않아 건너뜀)' : '') : '가져올 수 있는 행이 없습니다.', added > 0 ? 'ok' : 'err');
    return added;
  }

  function exportJson() {
    var payload = { app: 'live-sales-db', version: 1, exportedAt: new Date().toISOString(), records: records, settings: settings };
    download('라이브매출DB_백업_' + ymd() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast('JSON 백업 파일을 내보냈습니다 (' + records.length + '건).');
  }
  function importJsonText(text) {
    var o;
    try { o = JSON.parse(text); } catch (e) { toast('JSON 파일을 읽을 수 없습니다.', 'err'); return false; }
    var arr = Array.isArray(o) ? o : (o && Array.isArray(o.records) ? o.records : null);
    if (!arr) { toast('백업 파일 형식이 아닙니다 (records 배열이 없습니다).', 'err'); return false; }
    var next = arr.map(normalizeRecord).filter(Boolean);
    if (!next.length) { toast('복원할 기록이 없습니다.', 'err'); return false; }
    if (!window.confirm('현재 ' + records.length + '건을 백업 파일의 ' + next.length + '건으로 바꿉니다. 계속할까요?')) return false;
    records = next;
    if (o && o.settings && typeof o.settings === 'object') {
      var base = defaultSettings();
      Object.keys(base).forEach(function (k) { if (o.settings[k] !== undefined) base[k] = o.settings[k]; });
      settings = base;
      saveSettings();
    }
    saveRecords();
    state.reportId = null;
    settleSource = undefined;
    refreshSelects();
    renderDb();
    renderDash();
    if (state.tab === 'settle') { settleSource = records.length ? records.slice().sort(function (a, b) { return dateObj(b) - dateObj(a); })[0].id : 'direct'; syncSettleInputs(); recalcSettle(); }
    toast('백업 파일에서 ' + records.length + '건을 복원했습니다.');
    return true;
  }

  function resetSample() {
    if (!window.confirm('예시 방송 6건으로 되돌립니다. 지금 기록(' + records.length + '건)은 사라집니다. 계속할까요?')) return;
    records = clone(SAMPLE_RECORDS);
    saveRecords();
    state.reportId = null;
    settleSource = undefined;
    refreshSelects();
    renderDb();
    renderDash();
    toast('예시 방송 6건으로 복원했습니다.');
  }

  /* ══════════ 3. 라이브 자동 집계 ══════════ */
  function liveGmv() { return Math.max(0, tracker.orders * (tracker.unitPrice || 0)); }
  function liveIncentive() { return Math.round(liveGmv() * (tracker.incRate || 0) / 100); }

  function syncTrackerInputs() {
    el.liveTitle.value = tracker.title || '';
    el.liveUnitPrice.value = tracker.unitPrice;
    el.liveTarget.value = tracker.targetGmv;
    el.liveHost.value = tracker.host || '';
    el.livePlatform.value = tracker.platform || PLATFORMS[0];
    el.liveViewers.value = tracker.viewers;
    el.liveIncRate.value = tracker.incRate;
    el.simSpeed.value = String(simSpeed);
  }

  function timeNow() {
    var d = new Date();
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }

  function addOrders(n, fromSim) {
    var next = Math.max(0, tracker.orders + n);
    if (next === tracker.orders) return;
    tracker.orders = next;
    tracker.log.unshift({ t: timeNow(), add: n, gmv: liveGmv(), sim: !!fromSim });
    if (tracker.log.length > 14) tracker.log.length = 14;
    tracker.history.push(liveGmv());
    if (tracker.history.length > 80) tracker.history.shift();
    saveTracker();
    updateLiveUI();
  }

  function updateLiveUI() {
    var gmv = liveGmv();
    var target = Math.max(0, tracker.targetGmv || 0);
    var ach = target > 0 ? gmv / target * 100 : 0;
    el.liveOrders.textContent = fmtNum(tracker.orders);
    el.liveGmv.textContent = fmtNum(gmv);
    el.liveAch.textContent = target > 0 ? ach.toFixed(1) + '%' : '목표 미설정';
    el.liveBar.style.width = Math.max(0, Math.min(100, ach)) + '%';
    el.liveRemain.textContent = target > 0
      ? (gmv >= target ? '목표 초과 +' + fmtWon(gmv - target) : '목표까지 ' + fmtWon(target - gmv))
      : '방송 목표 매출을 입력하세요';
    el.liveIncentive.textContent = fmtWon(liveIncentive());
    el.liveRateLabel.textContent = '호스트 예상 인센티브 ' + (tracker.incRate || 0) + '% (매출 기준)';
    el.btnSub1.disabled = tracker.orders <= 0;
    el.liveBadge.className = 'live-badge' + (simTimer ? '' : ' off');
    el.liveBadge.innerHTML = '<i></i>' + (simTimer ? '자동 판매 흐름 재생 중' : 'LIVE 집계 중');

    // 로그
    if (!tracker.log.length) {
      el.liveLog.innerHTML = '<li class="empty-log">아직 반영된 주문이 없습니다. +1·+5·+10건 버튼이나 자동 재생을 눌러 보세요.</li>';
    } else {
      el.liveLog.innerHTML = tracker.log.map(function (l) {
        return '<li><span class="t">' + esc(l.t) + '</span><b>' + (l.add > 0 ? '+' : '') + l.add + '건' + (l.sim ? ' · 자동' : '') + '</b><span class="g">누적 ' + fmtWon(l.gmv) + '</span></li>';
      }).join('');
    }
    renderSpark();
  }

  function renderSpark() {
    var narrow = window.innerWidth < 720;
    var W = narrow ? 340 : 560, H = 116;
    var padL = 8, padR = 8, padT = 14, padB = 12;
    var hist = tracker.history;
    var max = Math.max.apply(null, hist.concat([tracker.unitPrice || 1, (tracker.targetGmv || 0)]));
    var out = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="GMV 흐름 그래프">';
    // 목표선
    if (tracker.targetGmv > 0) {
      var ty = padT + (H - padT - padB) * (1 - tracker.targetGmv / max);
      out += '<line x1="' + padL + '" y1="' + ty.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + ty.toFixed(1) + '" stroke="#94A3B8" stroke-dasharray="4 4" stroke-width="1"/>';
      out += '<text x="' + (W - padR) + '" y="' + (ty - 3).toFixed(1) + '" text-anchor="end" font-size="9.5" fill="#64748B">목표 ' + fmtCompact(tracker.targetGmv) + '</text>';
    }
    if (hist.length < 2) {
      out += '<text x="' + (W / 2) + '" y="' + (H / 2 + 4) + '" text-anchor="middle" font-size="11.5" fill="#94A3B8">주문을 반영하면 GMV 흐름이 그려집니다</text>';
      out += '</svg>';
      el.liveSpark.innerHTML = out;
      return;
    }
    var plotW = W - padL - padR, plotH = H - padT - padB;
    var step = plotW / (hist.length - 1);
    var pts = hist.map(function (v, i) {
      return [padL + step * i, padT + plotH * (1 - v / max)];
    });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (padT + plotH) + ' L' + pts[0][0].toFixed(1) + ' ' + (padT + plotH) + ' Z';
    out += '<path d="' + area + '" fill="rgba(5,150,105,.12)"/>';
    out += '<path d="' + line + '" fill="none" stroke="#059669" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
    var last = pts[pts.length - 1];
    out += '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3.6" fill="#059669" stroke="#fff" stroke-width="1.5"/>';
    out += '</svg>';
    el.liveSpark.innerHTML = out;
  }

  function updateElapsed() {
    if (!el.liveElapsed) return;
    var sec = Math.max(0, Math.floor((Date.now() - (tracker.startedAt || Date.now())) / 1000));
    var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    el.liveElapsed.textContent = (h > 0 ? pad2(h) + ':' : '') + pad2(m) + ':' + pad2(s);
  }

  function setSimButton(running) {
    var use = el.btnSim.querySelector('use');
    if (use) use.setAttribute('href', running ? '#i-pause' : '#i-play');
    var span = document.getElementById('btnSimText');
    if (span) span.textContent = running ? '일시정지' : '자동 판매 흐름 재생';
    el.btnSim.setAttribute('aria-pressed', running ? 'true' : 'false');
  }
  function toggleSim() {
    if (simTimer) { stopSim(); return; }
    simTimer = setInterval(function () {
      var n = 1 + Math.floor(Math.random() * 3);
      addOrders(n, true);
    }, Math.round(700 / simSpeed));
    setSimButton(true);
    updateLiveUI();
  }
  function stopSim() {
    if (simTimer) { clearInterval(simTimer); simTimer = null; }
    setSimButton(false);
    updateLiveUI();
  }

  function saveLiveToDb() {
    var title = el.liveTitle.value.trim();
    var host = el.liveHost.value.trim();
    var unit = toNum(el.liveUnitPrice.value);
    var gmv = liveGmv();
    if (!title) { toast('방송명(상품명)을 입력해 주세요.', 'err'); el.liveTitle.focus(); return; }
    if (!host) { toast('쇼호스트를 입력해 주세요.', 'err'); el.liveHost.focus(); return; }
    if (unit <= 0) { toast('상품 단가를 1원 이상 입력해 주세요.', 'err'); el.liveUnitPrice.focus(); return; }
    if (tracker.orders <= 0) { toast('반영된 주문이 없습니다. +1건 이상 주문을 먼저 반영해 주세요.', 'err'); return; }
    var now = new Date();
    var rec = normalizeRecord({
      id: uid(), date: localDateTimeInput(now), platform: tracker.platform, title: title, host: host,
      viewers: toInt(el.liveViewers.value), orders: tracker.orders, gmv: gmv, refund: 0, goal: toInt(el.liveTarget.value), status: '방송직후(반영전)'
    });
    if (!rec) { toast('저장할 수 없습니다. 입력값을 확인해 주세요.', 'err'); return; }
    records.push(rec);
    saveRecords();
    stopSim();
    tracker.orders = 0; tracker.log = []; tracker.history = []; tracker.startedAt = Date.now();
    saveTracker();
    syncTrackerInputs();
    updateLiveUI();
    refreshSelects();
    renderDash();
    el.liveSaveNote.textContent = '저장 완료(' + timeNow().slice(0, 5) + ') — "' + rec.title + '"이(가) 방송 매출 DB에 방송직후(반영전)로 기록됐고, 새 집계를 0건부터 시작합니다.';
    toast('방송 매출 DB에 저장했습니다 — ' + fmtWon(gmv) + ' (' + tracker.orders + '건 → 저장 후 0건)');
    updateElapsed();
  }

  /* ══════════ 4. 자동 정산 ══════════ */
  function newestRecord() {
    if (!records.length) return null;
    return records.slice().sort(function (a, b) { return dateObj(b) - dateObj(a); })[0];
  }

  function populateSettleSource() {
    var sorted = records.slice().sort(function (a, b) { return dateObj(b) - dateObj(a); });
    var html = '<option value="direct">직접 입력 · 예상 매출 시나리오</option>';
    sorted.forEach(function (r) {
      html += '<option value="' + esc(r.id) + '">' + esc(fmtDateTime(r.date) + ' · ' + r.platform + ' · ' + r.title + ' (' + (r.host || '-') + ')') + '</option>';
    });
    el.setSource.innerHTML = html;
    el.setSource.value = settleSource === undefined ? 'direct' : settleSource;
  }

  function syncSettleInputs() {
    syncingSettle = true;
    populateSettleSource();
    el.setSource.value = settleSource;
    var rec = settleSource !== 'direct' ? records.find(function (r) { return r.id === settleSource; }) : null;
    if (rec) {
      el.setGmv.value = rec.gmv;
      el.setRefund.value = rec.refund;
      el.setOrders.value = rec.orders;
      el.setTitle.value = rec.title;
      el.setSourceNote.textContent = fmtDateTime(rec.date) + ' · ' + rec.platform + ' · ' + (rec.host || '-') + ' · ' + rec.status + ' — 방송 DB에서 불러왔습니다.';
    } else if (settleSource === 'direct') {
      if (el.setGmv.value === '') { el.setGmv.value = 20000000; el.setRefund.value = 1000000; el.setOrders.value = 500; el.setTitle.value = '예상 매출 시나리오'; }
      el.setSourceNote.textContent = '예상 매출 시나리오입니다. 매출·취소·주문·방송명을 직접 바꿔 보세요.';
    }
    el.setPlatformFee.value = settings.platformFee;
    el.setPgFee.value = settings.pgFee;
    el.setCostRate.value = settings.costRate;
    el.setCoupon.value = settings.coupon;
    el.setShipping.value = settings.shipping;
    el.setStaff.value = settings.staff;
    el.setGuarantee.value = settings.guarantee;
    el.setIncentive.value = settings.incentive;
    el.setTax.value = settings.tax;
    el.setNpay.value = settings.npay;
    el.setSalesType.value = settings.salesType;
    updatePresetUI();
    syncingSettle = false;
  }

  function updatePresetUI() {
    var p = settings.preset;
    $$('#presetGrid .preset').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.preset === p)); });
    var naver = p === 'naver-live' || p === 'naver-calendar';
    el.naverPanel.hidden = !naver;
    el.kgtPanel.hidden = p !== 'kgt';
    if (naver) {
      var vertical = p === 'naver-calendar' ? 2.7 : 0.9;
      el.setVerticalLabel.textContent = String(vertical);
      el.setSalesLabel.textContent = String(settings.salesType);
      el.setNpayLabel.textContent = String(settings.npay);
      el.setNaverTotal.textContent = String(naverFee(vertical, settings.salesType, settings.npay));
    }
    $$('#kgtSeg .seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.kgt === settings.kgt)); });
  }

  function applyPreset(p) {
    if (p === 'naver-live') {
      settings.preset = 'naver-live';
      settings.platformFee = naverFee(0.9, settings.salesType, settings.npay);
      settings.pgFee = 0;
    } else if (p === 'naver-calendar') {
      settings.preset = 'naver-calendar';
      settings.platformFee = naverFee(2.7, settings.salesType, settings.npay);
      settings.pgFee = 0;
    } else if (p === 'kgt') {
      settings.preset = 'kgt';
      settings.platformFee = KGT[settings.kgt].rate;
      settings.pgFee = 0;
    } else {
      settings.preset = 'custom';
    }
    saveSettings();
    syncSettleInputs();
    recalcSettle();
    toast('수수료 프리셋: ' + presetName() + ' → 플랫폼 수수료 ' + settings.platformFee + '%' + (settings.pgFee === 0 ? ' (PG 0%)' : ' · PG ' + settings.pgFee + '%'));
  }

  function readSettleInputs() {
    return {
      gmv: toNum(el.setGmv.value), refund: toNum(el.setRefund.value), orders: Math.max(0, Math.floor(toNum(el.setOrders.value))),
      title: el.setTitle.value.trim(), platformFee: toNum(el.setPlatformFee.value), pgFee: toNum(el.setPgFee.value),
      costRate: toNum(el.setCostRate.value), coupon: toNum(el.setCoupon.value), shipping: toNum(el.setShipping.value),
      staff: toNum(el.setStaff.value), guarantee: toNum(el.setGuarantee.value), incentive: toNum(el.setIncentive.value),
      tax: toNum(el.setTax.value)
    };
  }

  function buildStatement(inp, s, bep) {
    var rec = settleSource !== 'direct' ? records.find(function (r) { return r.id === settleSource; }) : null;
    var lines = [];
    lines.push('[라이브커머스 방송 정산 명세서]');
    lines.push('');
    lines.push('■ 방송 정보');
    lines.push('· 방송명: ' + (inp.title || (rec ? rec.title : '') || '(미입력)'));
    if (rec) {
      lines.push('· 방송일시: ' + fmtDateLong(rec.date));
      lines.push('· 플랫폼 / 쇼호스트: ' + rec.platform + ' / ' + (rec.host || '-'));
      lines.push('· 정산 상태: ' + rec.status);
    } else {
      lines.push('· 구분: 직접 입력 · 예상 매출 시나리오');
    }
    lines.push('· 수수료 프리셋: ' + presetName());
    lines.push('');
    lines.push('■ 매출');
    lines.push('· 총매출(GMV): ' + fmtWon(s.gmv));
    lines.push('· 취소·반품 차감: ' + minusWon(s.refund));
    lines.push('· 순매출: ' + fmtWon(s.net) + ' (' + fmtNum(s.orders) + '건 · 객단가 ' + fmtWon(Math.round(s.orders > 0 ? s.net / s.orders : 0)) + ')');
    lines.push('');
    lines.push('■ 차감 내역');
    lines.push('· 플랫폼 수수료 (' + inp.platformFee + '%): ' + minusWon(s.pf));
    lines.push('· PG 수수료 (' + inp.pgFee + '%): ' + minusWon(s.pg));
    lines.push('· 상품 원가 (' + inp.costRate + '%): ' + minusWon(s.cost));
    lines.push('· 라이브 쿠폰 (' + fmtWon(inp.coupon) + ' × ' + s.orders + '건): ' + minusWon(s.coupon));
    lines.push('· 판매자 부담 배송비 (' + fmtWon(inp.shipping) + ' × ' + s.orders + '건): ' + minusWon(s.shipping));
    lines.push('· 쇼호스트 개런티(고정급): ' + minusWon(s.guarantee));
    lines.push('· 쇼호스트 인센티브 (' + inp.incentive + '%, 순매출 기준): ' + minusWon(s.incentive));
    lines.push('· 스태프·PD 비용 / 제작비: ' + minusWon(s.staff));
    lines.push('');
    lines.push('■ 회사 손익');
    lines.push('· 회사 최종 순이익: ' + fmtWon(s.profit));
    lines.push('· 순이익률: ' + s.margin.toFixed(1) + '%');
    lines.push('');
    lines.push('■ 쇼호스트 정산');
    lines.push('· 지급 총액(세전): ' + fmtWon(s.hostGross) + ' (개런티 ' + fmtWon(s.guarantee) + ' + 인센티브 ' + fmtWon(s.incentive) + ')');
    lines.push('· 원천징수 (' + taxLabel(inp.tax) + '): ' + minusWon(s.withholding));
    lines.push('· 실지급액: ' + fmtWon(s.hostNet));
    lines.push('');
    lines.push('■ 손익분기(BEP)');
    lines.push('· 고정비(개런티 + 스태프·PD/제작비): ' + fmtWon(s.fixed));
    if (bep.units !== null) {
      lines.push('· 건당 공헌이익 ' + fmtWon(Math.round(bep.contribution)) + ' − 건당 쿠폰비 ' + fmtWon(bep.coupon) + ' = 순공헌이익 ' + fmtWon(Math.round(bep.netContribution)));
      lines.push('· 손익분기 주문 건수: ' + fmtNum(bep.units) + '건 · 손익분기 매출: ' + fmtWon(Math.round(bep.sales)));
    } else {
      lines.push('· 건당 순공헌이익이 0원 이하라 손익분기 건수를 계산할 수 없습니다.');
    }
    lines.push('');
    lines.push('※ 수수료율은 참고 기준이며 실제 정산은 각 플랫폼 정산 내역이 최종 기준입니다. · LiveSales DB');
    return lines.join('\n');
  }

  function recalcSettle() {
    if (settleSource === undefined) return;
    var inp = readSettleInputs();
    var s = calcSettlement(inp);
    var bep = calcBep(inp, s);
    var cmp = calcCompare(inp, s);

    el.setProfit.textContent = fmtWon(s.profit);
    el.setMargin.textContent = '순이익률 ' + s.margin.toFixed(1) + '%';
    el.setMargin.classList.toggle('neg', s.profit < 0);
    el.setNetLabel.textContent = '순매출 ' + fmtWon(s.net);
    el.setHostNet.textContent = fmtWon(s.hostNet);
    el.setHostNote.textContent = '세전 ' + fmtWon(s.hostGross) + ' − 원천징수 ' + fmtWon(s.withholding) + ' (' + taxLabel(inp.tax) + ')';

    var rows = [
      ['총매출 (GMV)', '', fmtWon(s.gmv)],
      ['취소·반품 차감', s.refund > 0 ? (s.gmv > 0 ? (s.refund / s.gmv * 100).toFixed(1) + '%' : '') : '', minusWon(s.refund)],
      ['순매출', s.orders + '건 · 객단가 ' + fmtWon(Math.round(s.orders > 0 ? s.net / s.orders : 0)), fmtWon(s.net)],
      ['플랫폼 수수료', inp.platformFee + '%', minusWon(s.pf)],
      ['PG 수수료', inp.pgFee + '%', minusWon(s.pg)],
      ['상품 원가', inp.costRate + '%', minusWon(s.cost)],
      ['라이브 쿠폰', fmtWon(inp.coupon) + ' × ' + s.orders + '건', minusWon(s.coupon)],
      ['판매자 부담 배송비', fmtWon(inp.shipping) + ' × ' + s.orders + '건', minusWon(s.shipping)],
      ['쇼호스트 개런티', '고정급', minusWon(s.guarantee)],
      ['쇼호스트 인센티브', inp.incentive + '% (순매출)', minusWon(s.incentive)],
      ['스태프·PD 비용', '제작비', minusWon(s.staff)]
    ];
    var html = rows.map(function (r) {
      return '<tr><td>' + esc(r[0]) + '</td><td class="rate">' + esc(r[1]) + '</td><td class="amt">' + esc(r[2]) + '</td></tr>';
    }).join('');
    html += '<tr class="total"><td>회사 최종 순이익</td><td class="rate">순이익률 ' + s.margin.toFixed(1) + '%</td><td class="amt">' + esc(fmtWon(s.profit)) + '</td></tr>';
    el.setBreakdownBody.innerHTML = html;

    el.setHostBox.innerHTML =
      '<div><span>지급 총액 (세전)</span><b>개런티 ' + fmtWon(s.guarantee) + ' + 인센티브 ' + fmtWon(s.incentive) + ' = ' + fmtWon(s.hostGross) + '</b></div>' +
      '<div><span>원천징수 (' + esc(taxLabel(inp.tax)) + ')</span><b>' + minusWon(s.withholding) + '</b></div>' +
      '<div class="host-net"><span>쇼호스트 실지급액</span><b>' + fmtWon(s.hostNet) + '</b></div>';

    // BEP
    el.bepFixed.textContent = fmtWon(s.fixed);
    el.bepAov.textContent = fmtWon(Math.round(bep.aov));
    el.bepContribution.textContent = fmtWon(Math.round(bep.contribution));
    el.bepCoupon.textContent = fmtWon(bep.coupon);
    el.bepNetContribution.textContent = fmtWon(Math.round(bep.netContribution));
    el.bepOrders.textContent = fmtNum(s.orders) + '건';
    el.bepUnits.textContent = bep.units === null ? '달성 불가' : fmtNum(bep.units) + '건';
    el.bepSales.textContent = bep.sales === null ? '—' : fmtWon(Math.round(bep.sales));
    el.bepNote.className = 'bep-note';
    if (s.orders <= 0) {
      el.bepNote.textContent = '주문건수를 입력하면 손익분기 건수와 현재 주문의 여유를 계산합니다.';
    } else if (bep.units === null) {
      el.bepNote.textContent = '건당 순공헌이익이 0원 이하라 주문을 늘려도 고정비를 회수할 수 없습니다. 수수료·원가·쿠폰·배송비를 점검하세요.';
      el.bepNote.classList.add('bad');
    } else {
      var diff = s.orders - bep.units;
      if (diff >= 0) {
        el.bepNote.textContent = '현재 주문 ' + fmtNum(s.orders) + '건은 손익분기 ' + fmtNum(bep.units) + '건을 ' + fmtNum(diff) + '건 넘어섰습니다. (손익분기 매출 ' + fmtWon(Math.round(bep.sales)) + ')';
        el.bepNote.classList.add('good');
      } else {
        el.bepNote.textContent = '현재 주문 ' + fmtNum(s.orders) + '건은 손익분기 ' + fmtNum(bep.units) + '건까지 ' + fmtNum(-diff) + '건 부족합니다. (손익분기 매출 ' + fmtWon(Math.round(bep.sales)) + ')';
        el.bepNote.classList.add('bad');
      }
    }

    // 계약 방식 비교
    var bestGiven = false;
    el.compareGrid.innerHTML = cmp.options.map(function (o) {
      var isBest = !bestGiven && o.value === cmp.best;
      if (isBest) bestGiven = true;
      return '<div class="cmp' + (isBest ? ' best' : '') + '">' + (isBest ? '<span class="best-badge">유리</span>' : '') +
        '<h4>' + esc(o.name) + '</h4><small>' + esc(o.desc) + '</small>' +
        '<strong>' + fmtWon(o.value) + '</strong>' +
        '<span class="cmp-diff">' + (isBest ? '최고 순이익' : '최고 대비 ' + fmtWon(o.value - cmp.best)) + '</span></div>';
    }).join('');
    var noteParts = [];
    if (s.net <= 0) noteParts.push('총매출·주문을 입력하면 세 방식의 차이를 계산합니다.');
    else {
      noteParts.push('현재 입력한 순매출 ' + fmtWon(s.net) + ' · 주문 ' + fmtNum(s.orders) + '건 기준입니다.');
      if (cmp.threshold > 0) noteParts.push('성과연동과 고정 대행의 분기점은 순매출 약 ' + fmtWon(cmp.threshold) + ' — 이보다 작으면 성과연동, 크면 고정 대행이 유리합니다(제작비 ' + fmtWon(s.staff) + ' 기준).');
      else noteParts.push('제작비(' + fmtWon(s.staff) + ')가 고정 대행 200만원 이상이라 성과연동보다 고정 대행이 단순합니다.');
    }
    el.compareNote.textContent = noteParts.join(' ');

    lastStatement = buildStatement(inp, s, bep);
    el.setStatement.textContent = lastStatement;
  }

  function onSettleEnter() {
    if (settleSource === undefined) {
      var nr = newestRecord();
      settleSource = nr ? nr.id : 'direct';
      syncSettleInputs();
    } else if (settleSource !== 'direct' && !records.some(function (r) { return r.id === settleSource; })) {
      settleSource = 'direct';
      syncSettleInputs();
    } else {
      populateSettleSource();
      el.setSource.value = settleSource;
    }
    recalcSettle();
  }

  /* ══════════ 탭 ══════════ */
  function activateTab(tab) {
    var valid = ['dash', 'db', 'live', 'settle'];
    if (valid.indexOf(tab) < 0) tab = 'dash';
    state.tab = tab;
    $$('.tab').forEach(function (b) {
      var on = b.dataset.tab === tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    $$('.panel').forEach(function (p) { p.hidden = p.dataset.panel !== tab; });
    if (tab === 'dash') renderDash();
    else if (tab === 'db') renderDb();
    else if (tab === 'live') updateLiveUI();
    else if (tab === 'settle') onSettleEnter();
  }

  /* ══════════ 이벤트 바인딩 ══════════ */
  function bind() {
    // 탭
    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () { activateTab(b.dataset.tab); });
      b.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var tabs = $$('.tab');
        var i = tabs.indexOf(b);
        var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
        next.focus();
        activateTab(next.dataset.tab);
      });
    });

    // 대시보드 필터
    el.dashPeriod.addEventListener('change', function () { state.dashPeriod = el.dashPeriod.value; renderDash(); });
    el.dashPlatform.addEventListener('change', function () { state.dashPlatform = el.dashPlatform.value; renderDash(); });
    el.dashHost.addEventListener('change', function () { state.dashHost = el.dashHost.value; renderDash(); });
    el.dashTarget.addEventListener('input', function () { settings.target = Math.max(0, toNum(el.dashTarget.value)); saveSettings(); renderDash(); });
    el.btnPrintSales.addEventListener('click', printSales);

    // 보고서
    el.reportSelect.addEventListener('change', function () { state.reportId = el.reportSelect.value; renderReport(); });
    el.btnCopyReport.addEventListener('click', function () {
      if (!lastReportText) { toast('복사할 보고서가 없습니다.', 'err'); return; }
      copyText(lastReportText, '9칸 방송 결과 보고서를 복사했습니다.');
    });
    el.btnPrintReport.addEventListener('click', printReport);

    // DB 필터
    var searchTimer = null;
    el.dbSearch.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { state.dbSearch = el.dbSearch.value; renderDb(); }, 120);
    });
    el.dbPlatform.addEventListener('change', function () { state.dbPlatform = el.dbPlatform.value; renderDb(); });
    el.dbHost.addEventListener('change', function () { state.dbHost = el.dbHost.value; renderDb(); });
    el.dbStatus.addEventListener('change', function () { state.dbStatus = el.dbStatus.value; renderDb(); });
    el.dbFrom.addEventListener('change', function () { state.dbFrom = el.dbFrom.value; renderDb(); });
    el.dbTo.addEventListener('change', function () { state.dbTo = el.dbTo.value; renderDb(); });
    el.dbFilterReset.addEventListener('click', function () {
      state.dbSearch = ''; state.dbPlatform = 'all'; state.dbHost = 'all'; state.dbStatus = 'all'; state.dbFrom = ''; state.dbTo = '';
      renderDb();
    });

    // DB 버튼
    el.btnNewRecord.addEventListener('click', function () { openRecordModal(null); });
    el.btnExportCsv.addEventListener('click', exportCsv);
    el.btnImportCsv.addEventListener('click', function () { el.csvFile.value = ''; el.csvFile.click(); });
    el.csvFile.addEventListener('change', function () {
      var f = el.csvFile.files && el.csvFile.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () { importCsvText(String(reader.result || '')); };
      reader.readAsText(f, 'utf-8');
    });
    el.btnExportJson.addEventListener('click', exportJson);
    el.btnImportJson.addEventListener('click', function () { el.jsonFile.value = ''; el.jsonFile.click(); });
    el.jsonFile.addEventListener('change', function () {
      var f = el.jsonFile.files && el.jsonFile.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () { importJsonText(String(reader.result || '')); };
      reader.readAsText(f, 'utf-8');
    });
    el.btnResetSample.addEventListener('click', resetSample);

    // DB 행 동작 위임
    function onDbClick(e) {
      var t = e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t) return;
      var act = t.dataset.act, id = t.dataset.id;
      if (act === 'new-from-empty') { openRecordModal(null); return; }
      if (!id) return;
      if (act === 'edit') openRecordModal(id);
      else if (act === 'del') deleteRecord(id);
      else if (act === 'status') cycleStatus(id);
      else if (act === 'report') {
        state.reportId = id;
        activateTab('dash');
        renderReportSelect();
        renderReport();
        el.reportCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        toast('9칸 보고서로 열었습니다.');
      }
    }
    el.dbBody.addEventListener('click', onDbClick);
    el.dbCards.addEventListener('click', onDbClick);
    el.dbEmpty.addEventListener('click', onDbClick);

    // 모달
    el.modalClose.addEventListener('click', closeRecordModal);
    el.modalCancel.addEventListener('click', closeRecordModal);
    el.modalBackdrop.addEventListener('click', function (e) { if (e.target === el.modalBackdrop) closeRecordModal(); });
    el.recordForm.addEventListener('submit', submitRecord);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !el.modalBackdrop.hidden) closeRecordModal();
    });

    // 라이브 집계
    function bindTracker(elIn, key, isInt) {
      elIn.addEventListener('input', function () {
        tracker[key] = isInt ? Math.max(0, toInt(elIn.value)) : toNum(elIn.value);
        saveTracker();
        updateLiveUI();
      });
    }
    el.liveTitle.addEventListener('input', function () { tracker.title = el.liveTitle.value; saveTracker(); });
    el.liveHost.addEventListener('input', function () { tracker.host = el.liveHost.value; saveTracker(); });
    el.livePlatform.addEventListener('change', function () { tracker.platform = el.livePlatform.value; saveTracker(); });
    bindTracker(el.liveUnitPrice, 'unitPrice', false);
    bindTracker(el.liveTarget, 'targetGmv', false);
    bindTracker(el.liveViewers, 'viewers', true);
    bindTracker(el.liveIncRate, 'incRate', false);
    $$('.btn-live').forEach(function (b) {
      b.addEventListener('click', function () { addOrders(parseInt(b.dataset.add, 10), false); });
    });
    el.btnSub1.addEventListener('click', function () { addOrders(-1, false); });
    el.btnLiveReset.addEventListener('click', function () {
      if (tracker.orders > 0 && !window.confirm('집계를 0건으로 초기화할까요? (방송 설정·단가는 그대로 둡니다)')) return;
      stopSim();
      tracker.orders = 0; tracker.log = []; tracker.history = []; tracker.startedAt = Date.now();
      saveTracker();
      updateLiveUI();
      updateElapsed();
      toast('집계를 0건으로 초기화했습니다.');
    });
    el.btnSim.addEventListener('click', toggleSim);
    el.simSpeed.addEventListener('change', function () {
      simSpeed = parseInt(el.simSpeed.value, 10) || 1;
      if (simTimer) { stopSim(); toggleSim(); }
    });
    el.btnSaveLive.addEventListener('click', saveLiveToDb);

    // 정산
    el.setSource.addEventListener('change', function () {
      settleSource = el.setSource.value;
      if (settleSource === 'direct') {
        // 시나리오 시작값: 방송에서 넘어온 값이 있으면 그대로 두고, 비었을 때만 채움
        if (el.setGmv.value === '') { el.setGmv.value = 20000000; el.setRefund.value = 1000000; el.setOrders.value = 500; el.setTitle.value = '예상 매출 시나리오'; }
        el.setSourceNote.textContent = '예상 매출 시나리오입니다. 매출·취소·주문·방송명을 직접 바꿔 보세요.';
      } else {
        var rec = records.find(function (r) { return r.id === settleSource; });
        if (rec) {
          el.setGmv.value = rec.gmv; el.setRefund.value = rec.refund; el.setOrders.value = rec.orders; el.setTitle.value = rec.title;
          el.setSourceNote.textContent = fmtDateTime(rec.date) + ' · ' + rec.platform + ' · ' + (rec.host || '-') + ' · ' + rec.status + ' — 방송 DB에서 불러왔습니다.';
        }
      }
      recalcSettle();
    });
    ['setGmv', 'setRefund', 'setOrders', 'setTitle'].forEach(function (id) {
      el[id].addEventListener('input', recalcSettle);
    });
    el.setPlatformFee.addEventListener('input', function () {
      if (syncingSettle) return;
      settings.platformFee = toNum(el.setPlatformFee.value);
      if (settings.preset !== 'custom') settings.preset = 'custom';
      saveSettings();
      updatePresetUI();
      recalcSettle();
    });
    [['setPgFee', 'pgFee'], ['setCostRate', 'costRate'], ['setCoupon', 'coupon'], ['setShipping', 'shipping'], ['setStaff', 'staff'], ['setGuarantee', 'guarantee'], ['setIncentive', 'incentive']].forEach(function (pair) {
      el[pair[0]].addEventListener('input', function () {
        if (syncingSettle) return;
        settings[pair[1]] = toNum(el[pair[0]].value);
        saveSettings();
        recalcSettle();
      });
    });
    el.setTax.addEventListener('change', function () {
      if (syncingSettle) return;
      settings.tax = el.setTax.value;
      saveSettings();
      recalcSettle();
    });
    el.setNpay.addEventListener('change', function () {
      if (syncingSettle) return;
      settings.npay = el.setNpay.value;
      if (settings.preset === 'naver-live' || settings.preset === 'naver-calendar') {
        var v = settings.preset === 'naver-calendar' ? 2.7 : 0.9;
        settings.platformFee = naverFee(v, settings.salesType, settings.npay);
        settings.pgFee = 0;
        saveSettings();
        syncSettleInputs();
      } else saveSettings();
      recalcSettle();
    });
    el.setSalesType.addEventListener('change', function () {
      if (syncingSettle) return;
      settings.salesType = el.setSalesType.value;
      if (settings.preset === 'naver-live' || settings.preset === 'naver-calendar') {
        var v = settings.preset === 'naver-calendar' ? 2.7 : 0.9;
        settings.platformFee = naverFee(v, settings.salesType, settings.npay);
        settings.pgFee = 0;
        saveSettings();
        syncSettleInputs();
      } else saveSettings();
      recalcSettle();
    });
    $$('#presetGrid .preset').forEach(function (b) {
      b.addEventListener('click', function () { applyPreset(b.dataset.preset); });
    });
    $$('#kgtSeg .seg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        settings.kgt = b.dataset.kgt;
        if (settings.preset === 'kgt') {
          settings.platformFee = KGT[settings.kgt].rate;
          settings.pgFee = 0;
          saveSettings();
          syncSettleInputs();
          recalcSettle();
        } else {
          settings.preset = 'kgt';
          settings.platformFee = KGT[settings.kgt].rate;
          settings.pgFee = 0;
          saveSettings();
          syncSettleInputs();
          recalcSettle();
        }
      });
    });
    el.btnCopyStatement.addEventListener('click', function () {
      if (!lastStatement) { toast('복사할 명세서가 없습니다.', 'err'); return; }
      copyText(lastStatement, '정산 명세서를 복사했습니다.');
    });

    // 리사이즈: 차트 폭 재계산
    var rz = null;
    window.addEventListener('resize', function () {
      clearTimeout(rz);
      rz = setTimeout(function () {
        if (state.tab === 'dash') renderCharts();
        if (state.tab === 'live') renderSpark();
      }, 200);
    });
  }

  /* ══════════ 초기화 ══════════ */
  function init() {
    cacheEls();
    refreshSelects();
    syncTrackerInputs();
    bind();
    var hash = (location.hash || '').replace('#', '');
    activateTab(['dash', 'db', 'live', 'settle'].indexOf(hash) >= 0 ? hash : 'dash');
    renderDb();
    updateLiveUI();
    updateElapsed();
    setInterval(updateElapsed, 1000);
    saveRecords(); saveSettings(); saveTracker();

    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
