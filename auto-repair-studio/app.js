/* 자동차 정비·진단 AI 스튜디오 · AutoCare AI — 앱 로직 (외부 라이브러리·CDN 없음) */
(function () {
  'use strict';

  /* =========================================================
     0. 유틸
  ========================================================= */
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ESC_MAP[c]; }); }
  function fmt(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function isoOf(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function todayISO() { return isoOf(new Date()); }
  function parseISO(iso) { var p = String(iso).split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function addDays(iso, days) { var d = parseISO(iso); d.setDate(d.getDate() + days); return isoOf(d); }
  function daysBetween(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 86400000); }
  function monthsBetween(a, b) { return daysBetween(a, b) / 30.4375; }
  function shortWon(n) {
    n = Math.round(Number(n) || 0);
    if (n === 0) return '0원';
    if (n >= 10000) {
      var man = n / 10000;
      return (Math.abs(man - Math.round(man)) < 0.05 ? Math.round(man).toLocaleString('ko-KR') : man.toFixed(1)) + '만원';
    }
    return fmt(n) + '원';
  }
  function compactWon(n) {
    n = Math.round(Number(n) || 0);
    return n >= 10000 ? Math.round(n / 10000) + '만' : fmt(n);
  }
  function safeFile(name) { return String(name || '내차').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 24); }

  var toastTimer = null;
  function toast(msg, isErr) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.toggle('err', !!isErr);
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2600);
  }

  /* =========================================================
     1. 소모품 스펙 (유종별) — BMW CBS 방식
  ========================================================= */
  var FUEL_LABEL = { gasoline: '가솔린', diesel: '디젤', hybrid: '하이브리드', ev: '전기차', lpg: 'LPG' };
  var ITEM_META = {
    oil: { name: '엔진오일', icon: '🛢️', cost: 10 },
    mission: { name: '미션오일', icon: '⚙️', cost: 35 },
    brake: { name: '브레이크 패드·오일', icon: '🛑', cost: 40 },
    tire: { name: '타이어 위치교환·트레드', icon: '🛞', cost: 45 },
    battery: { name: '12V 배터리', icon: '🔋', cost: 15 },
    ac_filter: { name: '에어컨 필터', icon: '❄️', cost: 4 },
    plug: { name: '점화플러그', icon: '⚡', cost: 20 },
    coolant: { name: '냉각수', icon: '💧', cost: 12 },
    wiper: { name: '와이퍼', icon: '🌧️', cost: 3 },
    inspection: { name: '정기검사', icon: '📋', cost: 6 }
  };
  var ITEM_ORDER = ['oil', 'mission', 'brake', 'tire', 'battery', 'ac_filter', 'plug', 'coolant', 'wiper', 'inspection'];

  function specsFor(fuel) {
    var m = {
      oil: fuel === 'ev' ? { na: true } : { km: 10000, months: 12 },
      mission: fuel === 'ev' ? { km: 60000, months: 48, name: '감속기 오일' } : { km: 60000, months: 48 },
      brake: { km: 40000, months: 24 },
      tire: { km: 8000, months: 12 },
      battery: fuel === 'ev' ? { km: 160000, months: 120, name: '고전압 배터리', cost: 5 } : { km: 36000, months: 48 },
      ac_filter: { km: 15000, months: 12 },
      plug: fuel === 'ev' ? { na: true } : (fuel === 'diesel' ? { km: 80000, months: 60, name: '예열플러그' } : { km: 60000, months: 60 }),
      coolant: fuel === 'ev' ? { km: 60000, months: 48 } : { km: 40000, months: 24 },
      wiper: { km: null, months: 12 },
      inspection: { date: true }
    };
    return ITEM_ORDER.map(function (key) {
      var base = ITEM_META[key];
      var ov = m[key] || {};
      var out = { key: key, name: base.name, icon: base.icon, cost: base.cost };
      Object.keys(ov).forEach(function (k) { out[k] = ov[k]; });
      return out;
    });
  }

  /* =========================================================
     2. 상태 저장 (localStorage)
  ========================================================= */
  var STORE_KEY = 'autocare.studio.v1';
  var state = null;

  function normalizeState(raw) {
    var st = { v: 1, vehicles: [], items: {}, logs: [], activeVehicleId: null, updatedAt: raw && raw.updatedAt || null };
    var rawVehicles = (raw && Array.isArray(raw.vehicles)) ? raw.vehicles : [];
    rawVehicles.forEach(function (v) {
      if (!v || typeof v !== 'object' || !v.id) return;
      st.vehicles.push({
        id: String(v.id),
        name: String(v.name || v.model || '내 차'),
        model: String(v.model || ''),
        year: Number(v.year) || 2020,
        fuel: FUEL_LABEL[v.fuel] ? v.fuel : 'gasoline',
        odo: Math.max(0, Math.round(Number(v.odo) || 0)),
        inspectionDate: (v.inspectionDate && /^\d{4}-\d{2}-\d{2}$/.test(v.inspectionDate)) ? v.inspectionDate : null,
        createdAt: v.createdAt || todayISO()
      });
      var src = (raw.items && raw.items[v.id] && typeof raw.items[v.id] === 'object') ? raw.items[v.id] : {};
      var dest = {};
      Object.keys(ITEM_META).forEach(function (k) {
        var it = src[k];
        if (it && typeof it === 'object' && Number.isFinite(Number(it.odo)) && /^\d{4}-\d{2}-\d{2}$/.test(String(it.date || ''))) {
          dest[k] = { odo: Math.round(Number(it.odo)), date: String(it.date) };
        }
      });
      st.items[v.id] = dest;
    });
    (raw && Array.isArray(raw.logs) ? raw.logs : []).forEach(function (l) {
      if (!l || typeof l !== 'object') return;
      st.logs.push({
        id: String(l.id || ('l' + Math.random().toString(36).slice(2, 9))),
        vehicleId: String(l.vehicleId || ''),
        date: /^\d{4}-\d{2}-\d{2}$/.test(String(l.date || '')) ? String(l.date) : todayISO(),
        odo: Math.max(0, Math.round(Number(l.odo) || 0)),
        shop: String(l.shop || ''),
        items: Array.isArray(l.items) ? l.items.filter(function (k) { return ITEM_META[k] || k === 'other'; }) : [],
        parts: Math.max(0, Math.round(Number(l.parts) || 0)),
        labor: Math.max(0, Math.round(Number(l.labor) || 0)),
        memo: String(l.memo || '')
      });
    });
    st.logs = st.logs.filter(function (l) { return st.vehicles.some(function (v) { return v.id === l.vehicleId; }); });
    st.activeVehicleId = st.vehicles.some(function (v) { return v.id === raw.activeVehicleId; }) ? raw.activeVehicleId : (st.vehicles[0] ? st.vehicles[0].id : null);
    return st;
  }

  function demoState() {
    var t = todayISO();
    var d = function (n) { return addDays(t, -n); };
    var v1 = { id: 'v-demo-1', name: '아반떼', model: '현대 아반떼 CN7', year: 2021, fuel: 'gasoline', odo: 47800, inspectionDate: addDays(t, 23), createdAt: d(900) };
    var v2 = { id: 'v-demo-2', name: '아이오닉 5', model: '현대 아이오닉 5 롱레인지', year: 2023, fuel: 'ev', odo: 21300, inspectionDate: addDays(t, 210), createdAt: d(520) };
    var items = {
      'v-demo-1': {
        oil: { odo: 46700, date: d(35) },
        mission: { odo: 22200, date: d(800) },
        brake: { odo: 28000, date: d(620) },
        tire: { odo: 39800, date: d(250) },
        battery: { odo: 29900, date: d(560) },
        ac_filter: { odo: 44000, date: d(120) },
        plug: { odo: 25400, date: d(700) },
        coolant: { odo: 34400, date: d(420) },
        wiper: { odo: 41400, date: d(200) }
      },
      'v-demo-2': {
        mission: { odo: 0, date: d(500) },
        brake: { odo: 10000, date: d(300) },
        tire: { odo: 18000, date: d(100) },
        battery: { odo: 0, date: d(500) },
        ac_filter: { odo: 18000, date: d(100) },
        coolant: { odo: 0, date: d(500) },
        wiper: { odo: 0, date: d(200) }
      }
    };
    var logs = [
      { id: 'l-demo-1', vehicleId: 'v-demo-1', date: d(800), odo: 22200, shop: '현대 블루핸즈', items: ['mission'], parts: 160000, labor: 70000, memo: '미션오일 교환' },
      { id: 'l-demo-2', vehicleId: 'v-demo-1', date: d(700), odo: 25400, shop: '현대 블루핸즈', items: ['plug'], parts: 96000, labor: 40000, memo: '점화플러그 4본 교체' },
      { id: 'l-demo-3', vehicleId: 'v-demo-1', date: d(620), odo: 28000, shop: '현대 블루핸즈', items: ['brake'], parts: 210000, labor: 90000, memo: '앞 브레이크 패드·브레이크 오일' },
      { id: 'l-demo-4', vehicleId: 'v-demo-1', date: d(560), odo: 29900, shop: '동네 카센터', items: ['battery'], parts: 135000, labor: 15000, memo: 'AGM 60Ah 배터리 교체' },
      { id: 'l-demo-5', vehicleId: 'v-demo-1', date: d(420), odo: 34400, shop: '현대 블루핸즈', items: ['coolant'], parts: 45000, labor: 35000, memo: '냉각수 교환' },
      { id: 'l-demo-6', vehicleId: 'v-demo-1', date: d(250), odo: 39800, shop: '타이어 프로', items: ['tire'], parts: 0, labor: 30000, memo: '타이어 위치교환·편마모 확인' },
      { id: 'l-demo-7', vehicleId: 'v-demo-1', date: d(200), odo: 41400, shop: '동네 카센터', items: ['wiper'], parts: 15000, labor: 0, memo: '와이퍼 블레이드 2본' },
      { id: 'l-demo-8', vehicleId: 'v-demo-1', date: d(120), odo: 44000, shop: '동네 카센터', items: ['ac_filter'], parts: 18000, labor: 8000, memo: '에어컨 탈취 필터' },
      { id: 'l-demo-9', vehicleId: 'v-demo-1', date: d(35), odo: 46700, shop: '동네 카센터', items: ['oil'], parts: 68000, labor: 20000, memo: '5W-30 합성유·오일필터' },
      { id: 'l-demo-10', vehicleId: 'v-demo-2', date: d(300), odo: 10000, shop: '현대 블루핸즈', items: ['brake'], parts: 60000, labor: 30000, memo: '브레이크 오일 교환' },
      { id: 'l-demo-11', vehicleId: 'v-demo-2', date: d(100), odo: 18000, shop: '타이어·필터 샵', items: ['tire', 'ac_filter'], parts: 22000, labor: 38000, memo: '타이어 위치교환, 에어컨 필터' }
    ];
    return { v: 1, vehicles: [v1, v2], items: items, logs: logs, activeVehicleId: 'v-demo-1', updatedAt: null };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.vehicles)) return normalizeState(parsed);
      }
    } catch (e) { /* 손상된 저장값 → 예시로 복구 */ }
    return demoState();
  }

  function save() {
    state.updatedAt = new Date().toISOString();
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
    catch (e) { toast('저장 공간이 부족해 기록을 저장하지 못했습니다', true); }
  }

  function activeVehicle() {
    if (!state || !state.vehicles.length) return null;
    var v = state.vehicles.filter(function (x) { return x.id === state.activeVehicleId; })[0];
    return v || state.vehicles[0];
  }
  function vehicleLogs(v) {
    return v ? state.logs.filter(function (l) { return l.vehicleId === v.id; }) : [];
  }

  /* =========================================================
     3. 계산 엔진 (CBS 잔존 수명 · 건강 점수 · 3개월 예상비)
  ========================================================= */
  function estMonthlyKm(v) {
    var logs = vehicleLogs(v).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    if (logs.length >= 2) {
      var a = logs[0], b = logs[logs.length - 1];
      var mo = monthsBetween(a.date, b.date);
      if (mo >= 0.5 && b.odo > a.odo) {
        var km = (b.odo - a.odo) / mo;
        if (km >= 100) return Math.min(5000, Math.max(200, Math.round(km)));
      }
    }
    return 1000;
  }

  function evalOne(v, spec, it, dailyKm) {
    var today = todayISO();
    if (spec.na) {
      return { key: spec.key, spec: spec, name: spec.name, icon: spec.icon, status: 'na', pct: null, etaText: '해당 없음', lastText: '', doneOdo: null, doneDate: null, kmLeft: null, moLeft: null, days: null };
    }
    if (spec.key === 'inspection') {
      if (!v.inspectionDate) {
        return { key: 'inspection', spec: spec, name: spec.name, icon: spec.icon, status: 'na', pct: null, etaText: '만료일 미등록', lastText: '만료일을 등록해 주세요', doneOdo: null, doneDate: null, kmLeft: null, moLeft: null, days: null };
      }
      var days = daysBetween(today, v.inspectionDate);
      var ipct = Math.max(0, Math.min(100, Math.round(days / 365 * 100)));
      var istatus = days < 0 ? 'urgent' : days <= 30 ? 'warn' : 'good';
      return {
        key: 'inspection', spec: spec, name: spec.name, icon: spec.icon, status: istatus, pct: ipct,
        etaText: days < 0 ? ('D+' + (-days) + ' 만료') : ('D-' + days), days: days,
        lastText: '만료일 ' + v.inspectionDate, doneOdo: null, doneDate: v.inspectionDate, kmLeft: null, moLeft: null
      };
    }
    var doneOdo = (it && Number.isFinite(it.odo)) ? it.odo : v.odo;
    var doneDate = (it && it.date) ? it.date : today;
    var usedKm = Math.max(0, v.odo - doneOdo);
    var kmPct = spec.km ? ((spec.km - usedKm) / spec.km) * 100 : Infinity;
    var moUsed = Math.max(0, monthsBetween(doneDate, today));
    var moPct = spec.months ? ((spec.months - moUsed) / spec.months) * 100 : Infinity;
    var raw = Math.min(kmPct, moPct);
    var pct = Math.max(0, Math.min(100, Math.round(raw)));
    var kmLeft = spec.km ? spec.km - usedKm : null;
    var moLeft = spec.months ? spec.months - moUsed : null;
    var status = pct <= 10 ? 'urgent' : pct <= 25 ? 'warn' : 'good';
    var etaText;
    if (raw <= 0) {
      if (kmLeft != null && kmLeft < 0) etaText = fmt(Math.abs(kmLeft)) + ' km 초과 · 교체하세요';
      else if (moLeft != null && moLeft < 0) etaText = Math.abs(Math.round(moLeft)) + '개월 초과 · 교체하세요';
      else etaText = '교체 시기 도래';
    } else if (kmPct <= moPct && kmLeft != null) {
      etaText = '약 ' + fmt(Math.max(0, Math.round(kmLeft))) + ' km · 약 ' + Math.max(1, Math.round(kmLeft / dailyKm)) + '일 남음';
    } else if (moLeft != null) {
      etaText = '약 ' + Math.max(0, moLeft).toFixed(1) + '개월 남음';
    } else {
      etaText = '양호';
    }
    return {
      key: spec.key, spec: spec, name: spec.name, icon: spec.icon, status: status, pct: pct,
      etaText: etaText, lastText: '마지막 교체 ' + fmt(doneOdo) + ' km · ' + doneDate,
      doneOdo: doneOdo, doneDate: doneDate, kmLeft: kmLeft, moLeft: moLeft, usedKm: usedKm, days: null
    };
  }

  function evalAll(v) {
    var specs = specsFor(v.fuel);
    var st = state.items[v.id] || {};
    var daily = estMonthlyKm(v) / 30.4375;
    return specs.map(function (spec) { return evalOne(v, spec, st[spec.key], daily); });
  }

  function computeHealth(v) {
    var evals = evalAll(v);
    var penalty = 0;
    evals.forEach(function (e) {
      if (e.key === 'inspection') {
        if (e.days == null) return;
        if (e.days < 0) penalty += 15; else if (e.days <= 30) penalty += 4; else if (e.days <= 60) penalty += 1;
        return;
      }
      if (e.status === 'na') return;
      if (e.pct <= 0) penalty += 14; else if (e.pct <= 10) penalty += 9; else if (e.pct <= 25) penalty += 5; else if (e.pct <= 50) penalty += 2;
    });
    var score = Math.max(0, Math.min(100, 100 - penalty));
    var grade = score >= 90 ? '최상' : score >= 75 ? '양호' : score >= 55 ? '주의' : '정비 필요';
    var urgent = evals.filter(function (e) { return e.status === 'urgent'; }).length;
    var warn = evals.filter(function (e) { return e.status === 'warn'; }).length;
    return { score: score, grade: grade, urgent: urgent, warn: warn, evals: evals };
  }

  function predict3m(v, evals) {
    evals = evals || evalAll(v);
    var monthly = estMonthlyKm(v);
    var rows = [];
    evals.forEach(function (e) {
      if (e.key === 'inspection') {
        if (e.days != null && e.days <= 90) {
          rows.push({ key: e.key, name: e.name, when: e.days < 0 ? ('만료(D+' + (-e.days) + ')') : ('D-' + e.days), cost: e.spec.cost });
        }
        return;
      }
      if (e.status === 'na') return;
      var moToDue;
      if (e.pct <= 10) moToDue = 0;
      else {
        var kmM = e.kmLeft != null ? e.kmLeft / monthly : Infinity;
        var moM = e.moLeft != null ? e.moLeft : Infinity;
        moToDue = Math.min(kmM, moM);
      }
      if (moToDue <= 3) {
        rows.push({ key: e.key, name: e.name, when: moToDue <= 0 ? '지금 (긴급)' : ('약 ' + Math.max(1, Math.round(moToDue)) + '개월 후'), cost: e.spec.cost });
      }
    });
    var totalMan = rows.reduce(function (s, r) { return s + r.cost; }, 0);
    return { rows: rows, totalMan: totalMan, monthly: monthly };
  }

  /* =========================================================
     4. OBD-II 고장코드(DTC) 데이터베이스 — 표준 코드 49종
  ========================================================= */
  var DTCS = [];
  function dtc(code, title, en, sev, desc, causes, cost, checks, tip, rel) {
    DTCS.push({ code: code, title: title, en: en, sev: sev, desc: desc, causes: causes, cost: cost, checks: checks, tip: tip, rel: rel || [] });
  }
  var DTC_SYS = { P: '파워트레인(엔진·변속)', C: '섀시(ABS·주행)', B: '바디(에어백·전장)', U: '네트워크(CAN 통신)' };
  var SEV = {
    stop: { label: '즉시 정차·점검', cls: 'sev-stop', ico: '🛑' },
    check: { label: '점검 권장', cls: 'sev-check', ico: '⚠️' },
    minor: { label: '경미·관찰', cls: 'sev-minor', ico: 'ℹ️' }
  };

  dtc('P0300', '임의 실화 감지', 'Random/Multiple Cylinder Misfire Detected', 'stop',
    '엔진 여러 실린더에서 불규칙하게 연소가 끊기는 상태입니다. 경고등이 깜빡이면 미연소 연료가 촉매로 들어가 촉매가 손상될 수 있어 즉시 점검이 필요합니다.',
    ['점화플러그·점화코일 노후 (가장 흔함)', '연료 인젝터 막힘·불량', '흡기 매니폴드 진공 누설', '엔진 압축 저하(밸브·피스톤)'],
    [5, 35, 15, 80],
    ['경고등이 깜빡이면 고속 주행·급가속을 멈추고 서행', '최근 주유한 연료·주유소 확인, 주유캡 닫힘 확인', '정비소 스캐너로 실린더별 실화 카운트 확인', '점화코일·플러그를 다른 실린더와 맞바꿔 실화가 옮겨가는지 확인'],
    'P0301~P0304가 함께 나오면 해당 실린더의 코일·플러그·인젝터를 우선 점검하세요.', ['P0301', 'P0171', 'P0420']);

  (function () {
    for (var c = 1; c <= 4; c++) {
      dtc('P030' + c, '실린더 ' + c + ' 실화 감지', 'Cylinder ' + c + ' Misfire Detected', 'stop',
        c + '번 실린더에서 연소가 끊기거나 약해진 상태입니다. 차체 떨림·출력 저하·배기 냄새가 동반될 수 있으며, 경고등이 깜빡이면 즉시 점검이 필요합니다.',
        ['실린더 ' + c + ' 점화코일 불량 (가장 흔함)', '실린더 ' + c + ' 점화플러그 열화·소손', '실린더 ' + c + ' 연료 인젝터 막힘·불량', '밸브 간극·압축 저하'],
        [5, 30, 15, 75],
        ['경고등 깜빡임 여부 확인 — 깜빡이면 서행 후 정차', '정비소 스캐너로 실린더 ' + c + ' 실화 카운트 확인', '실린더 ' + c + ' 점화코일·플러그 상태 확인', '인젝터·압축 테스트 요청'],
        '실린더 ' + c + '의 코일·플러그를 다른 실린더와 맞바꿔 실화가 옮겨가는지 확인하면 원인을 좁힐 수 있습니다.', ['P0300', 'P0171', 'P0420']);
    }
  })();

  dtc('P0420', '촉매계 효율 저하 (뱅크 1)', 'Catalyst System Efficiency Below Threshold (Bank 1)', 'check',
    '전·후방 산소센서의 산소 저장 능력 차이를 ECU가 감시해, 촉매 컨버터의 정화 효율이 기준 아래로 떨어졌다고 판단한 코드입니다. 주행은 가능하지만 배출가스 검사에 불합격할 수 있습니다.',
    ['촉매 컨버터 열화·소손 (가장 흔함)', '후방 산소센서 노후·반응 지연', '배기관·플랜지 누설', '장기간 실화·엔진오일 연소로 인한 촉매 오염'],
    [80, 250, 150, 400],
    ['최근 실화(P030x)·산소센서 코드가 함께 있었는지 확인', '배기구 소리·배기 누설 여부 확인', '코드를 지우고 고속 주행 후 재발 여부 확인', '배출가스 검사 전 임시 조치로 통과하려 하지 않기'],
    '촉매를 바로 교체하기 전에 실화·연료계·배기 누설을 먼저 잡아야 재발을 막습니다.', ['P0430', 'P0300', 'P0133']);

  dtc('P0430', '촉매계 효율 저하 (뱅크 2)', 'Catalyst System Efficiency Below Threshold (Bank 2)', 'check',
    'V형 엔진의 반대쪽(뱅크 2) 촉매 컨버터 정화 효율이 기준 아래라는 코드입니다. 내용은 P0420과 같으며, 함께 나오면 공통 원인을 먼저 봐야 합니다.',
    ['촉매 컨버터 열화·소손', '후방 산소센서 노후', '배기관·플랜지 누설', '실화·오일 연소로 인한 촉매 오염'],
    [80, 250, 150, 400],
    ['P0420과 함께 나오는지 확인', '배기 누설·소리 확인', '최근 실화 코드 이력 확인', '코드 삭제 후 재발 여부 확인'],
    'P0420과 동시에 나오면 촉매 두 개가 동시에 고장 나기보다 배기 누설·연료계 등 공통 원인일 가능성이 큽니다.', ['P0420', 'P0300']);

  dtc('P0171', '연료계 희박 (뱅크 1)', 'System Too Lean (Bank 1)', 'check',
    'ECU가 연료를 최대로 늘렸는데도 배기가 희박하다고 판단한 코드입니다. 공기가 새로 들어오거나 연료가 부족할 때 생깁니다.',
    ['흡기 매니폴드·호스 진공 누설', 'MAF(공기량) 센서 오염·불량', '연료펌프·연료필터 압력 저하', '인젝터 막힘·스크린 오염'],
    [5, 60, 15, 120],
    ['주유캡·흡기 호스 갈라짐 육안 확인', '최근 주유한 연료 품질·주유소 확인', '정비소에 진공 누설 점검 요청', 'MAF 센서 데이터 스트림 확인'],
    'P0171과 P0174가 함께 나오면 양쪽 뱅크 공통인 MAF·흡기 누설을 우선 확인하세요.', ['P0174', 'P0420', 'P0101']);

  dtc('P0174', '연료계 희박 (뱅크 2)', 'System Too Lean (Bank 2)', 'check',
    'V형 엔진의 반대쪽(뱅크 2) 공연비가 희박하다는 코드입니다. 흡기 누설·MAF·연료압력이 대표 원인입니다.',
    ['뱅크 2 흡기·진공 누설', 'MAF 센서 오염', '연료펌프 압력 저하', '뱅크 2 인젝터 막힘'],
    [5, 60, 15, 120],
    ['P0171과 함께 나오는지 확인', '흡기 호스·주유캡 확인', 'MAF 데이터 스트림 확인', '연료압력 측정 요청'],
    'P0171과 동시라면 공통 원인(MAF·흡기 누설)이 우선입니다.', ['P0171', 'P0420', 'P0101']);

  dtc('P0172', '연료계 진함 (뱅크 1)', 'System Too Rich (Bank 1)', 'check',
    '연료가 과하게 들어가 공연비가 진하다고 판단한 코드입니다. 연비 저하·검은 배기연기가 동반될 수 있습니다.',
    ['MAF 센서 과다 측정', '산소센서 노후(진함 고착)', '인젝터 누유·막힘', 'EVAP 퍼지 밸브 상시 열림', '연료압력 조절기 불량'],
    [5, 55, 15, 110],
    ['연비·검은 배기연기 확인', '엔진오일에서 연료 냄새 확인', 'EVAP 코드(P0441) 함께 확인', '산소센서·MAF 데이터 스트림 확인'],
    '장기간 방치하면 촉매 오염·손상으로 이어질 수 있습니다.', ['P0171', 'P0441', 'P0101']);

  dtc('P0128', '냉각수 온도가 서모스탯 규정 온도 미달', 'Coolant Thermostat Below Regulating Temperature', 'check',
    '시동 후 냉각수가 정상 작동 온도까지 오르지 못한다고 판단한 코드입니다. 서모스탯이 열린 채 고착된 경우가 대부분입니다.',
    ['서모스탯 고착(열린 상태) — 가장 흔함', '냉각수 부족·에어 유입', '냉각수 온도 센서 오차', '라디에이터 팬 상시 회전'],
    [5, 25, 10, 40],
    ['냉간 시 냉각수 보조탱크 레벨 확인', '히터가 늦게 따뜻해지는지 확인', '주행 중 수온 게이지가 잘 오르는지 확인', '냉각수 누수 자국 확인'],
    '방치하면 연비 저하·촉매 손상, 겨울철 히터 성능 저하가 생깁니다.', ['P0117', 'P0116']);

  dtc('P0113', '흡기온 센서 회로 높음', 'Intake Air Temperature Sensor Circuit High', 'minor',
    '흡기온 센서 신호가 비정상적으로 높게(단선 쪽) 측정된 코드입니다. 대개 센서·커넥터 접촉 불량입니다.',
    ['흡기온(MAF 일체형) 센서 커넥터 접촉 불량', '센서 단선', '배선 손상', 'ECU 접지 불량'],
    [3, 20, 8, 35],
    ['커넥터가 헐거워졌는지 확인', '센서 오염·이물 확인', '최근 흡기·에어필터 작업 여부 확인'],
    'MAF 일체형이면 MAF 센서 어셈블리 점검으로 이어질 수 있습니다.', ['P0101', 'P0102']);

  dtc('P0101', 'MAF 공기량 센서 범위·성능 이상', 'Mass Air Flow Sensor Range/Performance', 'check',
    '공기량 센서 값이 엔진 회전수·스로틀 개도에 비해 비정상적인 범위라고 판단한 코드입니다.',
    ['MAF 센서 오염(오일·먼지)', '에어필터 막힘·불량', '흡기 덕트 갈라짐·누설', 'MAF 센서 자체 불량'],
    [5, 40, 15, 90],
    ['에어필터 상태 확인', '흡기 덕트·호스 갈라짐 확인', 'MAF 센서는 전용 클리너로만 세척', '데이터 스트림에서 공기량 값 확인'],
    '시중 범용 클리너 대신 MAF 전용 클리너를 사용하세요.', ['P0171', 'P0102', 'P0113']);

  dtc('P0102', 'MAF 회로 낮음', 'Mass Air Flow Circuit Low', 'check',
    '공기량 센서 신호가 비정상적으로 낮게 나오는 코드입니다. 단선·접촉 불량 또는 센서 고장이 원인입니다.',
    ['MAF 센서 커넥터·배선 단선', '센서 내부 고장', '에어필터 막힘으로 인한 저신호', 'ECU 공급 전압 이상'],
    [5, 35, 15, 80],
    ['커넥터·배선 확인', '동반 코드(P0113 등) 확인', '공회전 시 데이터 스트림 확인'],
    '주행 중 시동이 꺼지거나 출력이 떨어지면 즉시 점검하세요.', ['P0101', 'P0171']);

  dtc('P0106', 'MAP·기압 센서 범위·성능 이상', 'Manifold Absolute Pressure Sensor Range/Performance', 'minor',
    '매니폴드 절대압(MAP) 센서 값이 회전수·스로틀 상태와 맞지 않는다는 코드입니다.',
    ['MAP 센서 오염·노후', '진공 호스 막힘·누설', '흡기 누설', '배선 접촉 불량'],
    [3, 25, 8, 45],
    ['진공 호스 막힘·갈라짐 확인', 'MAP 센서 커넥터 확인', '공회전·급가속 시 압력 값 변화 확인'],
    '점화 ON 직후 대기압 값(약 100 kPa)과 비교하면 센서 이상을 가릴 수 있습니다.', ['P0101', 'P0171']);

  dtc('P0117', '냉각수 온도 센서 회로 낮음', 'Engine Coolant Temperature Sensor Circuit Low', 'check',
    '냉각수 온도 신호가 비정상적으로 낮게 측정되는 코드입니다. 실제 과열을 감지하지 못할 위험이 있습니다.',
    ['냉각수 온도 센서 불량', '센서 배선 단락·커넥터 침수', '서모스탯 고착으로 실제 저온', 'ECU 접지 불량'],
    [4, 20, 10, 35],
    ['냉각수 레벨 확인', '냉각 팬 동작 확인', '수온 게이지·과열 경고등 확인 — 과열 시 즉시 정차'],
    '과열 경고등이 함께 켜지면 즉시 안전한 곳에 정차해 엔진을 식히세요.', ['P0128', 'P0116']);

  dtc('P0116', '냉각수 온도 센서 범위·성능', 'Engine Coolant Temperature Sensor Range/Performance', 'minor',
    '시동 후 냉각수 온도 상승 패턴이 비정상이라고 판단한 코드입니다.',
    ['냉각수 온도 센서 드리프트', '서모스탯 지연', '냉각수 부족', '배선 저항 증가'],
    [4, 20, 10, 35],
    ['냉각수 레벨·누수 확인', '히터·수온 게이지 상승 확인', '냉간 시동 후 온도 값 확인'],
    'P0128과 함께 나오면 서모스탯을 먼저 점검하세요.', ['P0128', 'P0117']);

  dtc('P0133', '산소센서 응답 지연 (뱅크 1 센서 1)', 'O2 Sensor Circuit Slow Response (Bank 1 Sensor 1)', 'minor',
    '전방 산소센서의 신호 변화가 느려 공연비 보정이 늦어진다는 코드입니다.',
    ['산소센서 노후·오염', '흡기 누설', '연료계 이상(희박·진함)', '배기 누설'],
    [8, 35, 20, 70],
    ['연비 저하 여부 확인', '흡기·배기 누설 여부 확인', '연료계 코드(P0171 등) 동반 확인'],
    '방치하면 연비 저하와 촉매 손상이 함께 올 수 있습니다.', ['P0171', 'P0420', 'P0135']);

  dtc('P0135', '산소센서 히터 회로 (뱅크 1 센서 1)', 'O2 Sensor Heater Circuit (Bank 1 Sensor 1)', 'minor',
    '산소센서 예열 히터 전류가 정상 범위를 벗어난 코드입니다. 냉간 시 배출가스가 늘 수 있습니다.',
    ['산소센서 히터 소손', '히터 퓨즈 단선', '배선·커넥터 부식', 'ECU 릴레이 불량'],
    [8, 30, 20, 65],
    ['산소센서 퓨즈 확인', '커넥터 부식·물기 확인', '시동 직후 배기 냄새·경고등 확인'],
    '히터가 끊어진 센서는 교체가 일반적입니다.', ['P0133', 'P0420']);

  dtc('P0401', 'EGR 유량 부족', 'Exhaust Gas Recirculation Flow Insufficient', 'check',
    'EGR(배기가스 재순환) 밸브가 충분히 열리지 않아 배기가스 유량이 부족하다는 코드입니다. 가솔린·디젤 모두 카본 퇴적이 흔합니다.',
    ['EGR 밸브 카본 퇴적·막힘', 'EGR 통로(매니폴드) 막힘', 'EGR 진공·전자 액추에이터 불량', '차압 센서 오염'],
    [5, 45, 15, 90],
    ['주행 중 출력 저하·검은 연기 확인', '디젤은 DPF 관련 코드 동반 여부 확인', '정비소에 EGR 클리닝 견적 요청'],
    '클리닝으로 해결되는 경우가 많지만 반복되면 밸브 교체가 필요합니다.', ['P0402', 'P2002']);

  dtc('P0402', 'EGR 유량 과다', 'Exhaust Gas Recirculation Flow Excessive', 'check',
    'EGR 밸브가 과도하게 열려 배기가스가 많이 유입된다는 코드입니다. 공회전 부조·출력 저하가 생길 수 있습니다.',
    ['EGR 밸브 스턱 오픈(닫히지 않음)', '밸브 카본으로 인한 걸림', '액추에이터 위치 센서 불량', '진공 호스 연결 이상'],
    [5, 45, 15, 90],
    ['공회전 시 흔들림·시동 꺼짐 확인', '흰색·검은 연기 여부 확인', 'EGR 밸브 닫힘 상태 점검 요청'],
    'EGR 밸브가 열린 채 걸리면 공회전 품질이 크게 나빠집니다.', ['P0401']);

  dtc('P0441', 'EVAP 퍼지 유량 부족', 'Evaporative Emission System Incorrect Purge Flow', 'minor',
    '연료탱크 증발가스(캐니스터) 퍼지 밸브의 흐름이 정상 범위를 벗어난 코드입니다.',
    ['퍼지 밸브 고착·막힘', '퍼지 호스 막힘·꺾임', '캐니스터 클로즈 밸브 불량', '가스캡 밀착 불량'],
    [3, 25, 8, 45],
    ['가스캡이 ‘딸깍’ 소리 나게 닫혔는지 확인', '주유 후 코드 발생 여부 확인', '퍼지 밸브 소리(틱틱) 확인'],
    '가스캡만 다시 잠가도 사라지는 경우가 있습니다.', ['P0442', 'P0455', 'P0172']);

  dtc('P0442', 'EVAP 소량 누설', 'Evaporative Emission System Leak Detected (Small Leak)', 'minor',
    '연료 증발가스 계통에서 작은 누설이 감지된 코드입니다. 대부분 가스캡 밀착 불량입니다.',
    ['가스캡 느슨함·씰 마모 (가장 흔함)', 'EVAP 호스 미세 균열', '캐니스터·밸브 씰', '퍼지 밸브 미세 누설'],
    [2, 20, 5, 35],
    ['가스캡 다시 조이기(딸깍 3번 이상)', '가스캡 씰 이물·균열 확인', '주유 직후 발생 여부 확인'],
    '가스캡을 조인 뒤 몇 번의 주행 사이클이 지나야 코드가 지워집니다.', ['P0455', 'P0441']);

  dtc('P0455', 'EVAP 대량 누설', 'Evaporative Emission System Leak Detected (Large Leak)', 'minor',
    '연료 증발가스 계통에서 큰 누설이 감지된 코드입니다. 가스캡이 열려 있거나 호스가 빠졌을 때 흔합니다.',
    ['가스캡 열림·분실', 'EVAP 호스 탈락·갈라짐', '캐니스터 손상', '퍼지 밸브 고착'],
    [2, 25, 5, 45],
    ['가스캡 상태 확인', '주유구 주변 연료 냄새 확인', '트렁크·휠하우스 호스 확인'],
    '연료 냄새가 강하면 즉시 정비소에서 점검하세요.', ['P0442', 'P0441']);

  dtc('P0500', '차속 센서(VSS) 이상', 'Vehicle Speed Sensor Malfunction', 'check',
    '차속 신호가 ECU에 정상적으로 전달되지 않는 코드입니다. 속도계·변속·ABS에 영향을 줄 수 있습니다.',
    ['차속센서(VSS) 불량', '휠속도 센서(ABS) 이상', '배선·커넥터 단선', '변속기 출력축 센서'],
    [6, 40, 15, 80],
    ['속도계 바늘이 떨리거나 0에 머무는지 확인', 'ABS 경고등 동반 여부', '크루즈컨트롤 작동 여부'],
    'ABS 코드(C0035 등)가 함께 있으면 휠속도 센서부터 확인하세요.', ['C0035', 'C0040', 'U0121']);

  dtc('P0507', '공회전 회전수 높음', 'Idle Control System RPM Higher Than Expected', 'minor',
    '공회전 시 엔진 회전수가 목표보다 높게 유지되는 코드입니다.',
    ['스로틀 바디 카본 퇴적', '흡기 누설', 'PCV 밸브 불량', '스로틀 재학습 불량'],
    [3, 20, 8, 40],
    ['공회전 시 회전수 확인(정상 600~800 rpm)', '에어컨 ON/OFF 시 변화 확인', '스로틀 클리닝 이력 확인'],
    '스로틀 바디 클리닝 후에는 ECU 재학습이 필요합니다.', ['P0101']);

  dtc('P0606', 'ECM/PCM 프로세서 내부 오류', 'ECM/PCM Processor Fault', 'check',
    '엔진 제어 컴퓨터(ECM/PCM) 내부 프로세서 오류를 감지한 코드입니다. 전원·접지 불량으로도 나타납니다.',
    ['ECM/PCM 내부 고장', '배터리 전압 불안정·접지 불량', '커넥터 침수·부식', '튜닝·재프로그래밍 오류'],
    [80, 250, 120, 350],
    ['배터리 단자·접지 상태 확인', '최근 배터리 방전·점프 여부 확인', '코드 삭제 후 재발 여부 확인', 'ECM 재프로그래밍 가능 여부 문의'],
    'U0100 등 통신 코드가 함께 있으면 ECM 교체 전에 전원·접지부터 점검하세요.', ['U0100', 'P0700']);

  dtc('P0011', '캠축 타이밍 과진각 (뱅크 1)', 'Intake Camshaft Position Timing Over-Advanced (Bank 1)', 'check',
    '가변밸브 타이밍(CVVT) 장치가 목표보다 앞선 각도로 고착됐다는 코드입니다.',
    ['엔진오일 부족·점도 부적합', 'CVVT 오일 제어 밸브(OCV) 오염', '타이밍 체인·벨트 늘어짐', '캠축 위치 센서'],
    [5, 60, 15, 120],
    ['엔진오일 레벨·교환 시기 확인', '공회전 시 체인 소리 확인', '최근 오일 교환 후 발생 여부'],
    '오일 점도·주기가 맞지 않으면 CVVT가 먼저 망가집니다.', ['P0016', 'P0300']);

  dtc('P0016', '크랭크·캠축 위치 상관 이상', 'Crankshaft/Camshaft Position Correlation (Bank 1 Sensor A)', 'check',
    '크랭크축과 캠축 위치 신호의 위상이 맞지 않는다는 코드입니다. 타이밍 체인·벨트 늘어짐이 대표 원인입니다.',
    ['타이밍 체인·텐셔너 늘어짐', '타이밍 벨트 점프', 'CVVT·OCV 고착', '크랭크·캠축 센서 불량'],
    [20, 120, 40, 220],
    ['시동 지연·체인 소리 확인', '타이밍 벨트 교환 이력 확인', '코드 삭제 후 재발 여부 확인'],
    '주행을 계속하면 밸브·피스톤 손상으로 이어질 수 있어 점검 권장도가 높습니다.', ['P0011', 'P0300']);

  dtc('P0087', '연료 레일 압력 너무 낮음', 'Fuel Rail/System Pressure Too Low', 'check',
    '고압 연료 레일 압력이 목표치보다 낮다는 코드입니다. GDI·커먼레일 디젤에서 흔합니다.',
    ['연료필터 막힘', '저압·고압 연료펌프 성능 저하', '연료압력 센서 불량', '연료 누설(레귤레이터·인젝터)'],
    [10, 80, 20, 150],
    ['시동 지연·가속 시 힘 부족 확인', '연료 냄새·누유 확인', '주유 후 증상 발생 여부 확인'],
    '디젤은 연료필터·워터트랩부터, GDI는 고압펌프 점검을 요청하세요.', ['P0300', 'P0171']);

  dtc('P0700', '변속기 제어 시스템 요청 (TCM)', 'Transmission Control System Malfunction Request', 'check',
    '변속기 제어 모듈(TCM)이 엔진 ECU에 고장을 알리는 신호입니다. TCM에 저장된 세부 코드(P07xx)를 함께 읽어야 원인을 알 수 있습니다.',
    ['변속기 오일 열화·부족', '솔레노이드·밸브바디 불량', 'TCM 내부 고장', '변속기 배선·커넥터'],
    [20, 300, 40, 500],
    ['변속 충격·슬립·끌림 확인', '스캐너로 TCM 코드(P07xx) 함께 읽기', '변속기 오일 레벨·색 확인'],
    'P0700만으로는 원인을 알 수 없으니 TCM 세부 코드를 반드시 확인하세요.', ['P0715', 'P0741', 'U0101']);

  dtc('P0715', '입력축·터빈 속도 센서 회로', 'Input/Turbine Speed Sensor Circuit', 'check',
    '변속기 입력축(터빈) 속도 센서 신호가 비정상이라는 코드입니다.',
    ['입력축 속도 센서 불량', '변속기 내부 배선·커넥터', '변속기 오일 카본·금속 분진', 'TCM 불량'],
    [15, 90, 30, 160],
    ['변속 시 회전수 헛돌음 확인', '변속기 오일 색·냄새 확인', 'TCM 코드 함께 확인'],
    '변속기 오일을 교환했는데도 남으면 센서·배선 점검이 필요합니다.', ['P0700', 'P0741']);

  dtc('P0741', '토크컨버터 클러치 성능·고착', 'Torque Converter Clutch Circuit Performance or Stuck Off', 'check',
    '토크컨버터 록업 클러치가 정상적으로 체결·해제되지 않는다는 코드입니다.',
    ['변속기 오일 열화·부족', '록업 솔레노이드·밸브바디', '토크컨버터 클러치 마모', 'TCM 제어'],
    [50, 300, 80, 500],
    ['고속 정속 주행 시 회전수 불안정 확인', '변속기 오일 교환 이력 확인', '연비 저하 여부'],
    '방치하면 변속기 내부 손상이 커질 수 있습니다.', ['P0700', 'P0715']);

  dtc('P2002', 'DPF 효율 저하 (디젤)', 'Particulate Filter Efficiency Below Threshold (Bank 1)', 'check',
    '디젤 매연필터(DPF)의 포집 효율이 기준 아래라는 코드입니다.',
    ['DPF 카본·애쉬 축적', '차압 센서·호스 막힘', 'DPF 균열·소손', 'EGR 과다로 인한 매연'],
    [30, 150, 50, 250],
    ['짧은 거리 위주 주행 여부 확인', '매연·출력 저하 확인', 'DPF 강제 재생 가능 여부 문의'],
    '월 1회 이상 30분 고속 주행이 DPF 재생에 도움이 됩니다.', ['P2463', 'P20EE', 'P0401']);

  dtc('P20EE', 'SCR NOx 촉매 효율 저하 (디젤)', 'SCR NOx Catalyst Efficiency Below Threshold', 'check',
    '요소수(AdBlue) SCR 장치의 질소산화물 정화 효율이 떨어진다는 코드입니다.',
    ['요소수 부족·품질 불량', '요소수 분사 인젝터 결정·막힘', 'NOx 센서 노후', 'SCR 촉매 열화'],
    [15, 120, 30, 200],
    ['요소수(AdBlue) 잔량 표시 확인', '요소수 정품 사용 여부 확인', '장거리 주행 후 재발 여부'],
    '요소수를 보충한 뒤에도 남으면 NOx 센서와 분사 인젝터를 점검하세요.', ['P2002', 'P2463']);

  dtc('P2463', 'DPF 매연 축적 한도 초과 (디젤)', 'Diesel Particulate Filter Restriction – Soot Accumulation', 'check',
    'DPF에 매연이 허용 한도까지 쌓여 배압이 높다는 코드입니다. 강제 재생 또는 클리닝이 필요합니다.',
    ['DPF 카본 과다 축적', '잦은 단거리 주행으로 재생 불가', '차압 센서 오류', 'EGR·인젝터 불량으로 매연 증가'],
    [30, 150, 50, 250],
    ['출력 제한(림프 모드) 여부 확인', '고속 30분 이상 주행으로 재생 시도', '강제 재생 가능 여부 문의'],
    '림프 모드 상태로 계속 주행하면 DPF 소손 위험이 있습니다.', ['P2002', 'P20EE']);

  dtc('C0035', '좌측 전륜 휠속도 센서 회로', 'Left Front Wheel Speed Sensor Circuit', 'check',
    'ABS·차속 계산에 쓰는 좌측 전륜 휠속도 센서 신호가 비정상입니다.',
    ['휠속도 센서 불량·오염', '센서 배선 단선·마모', '베어링(엔코더) 손상', '커넥터 침수'],
    [5, 30, 12, 60],
    ['ABS·트랙션 경고등 확인', '타이어 공기압 확인', '타이어 교환·타격 후 발생 여부 확인'],
    'ABS가 함께 꺼지면 급제동 안정성이 떨어집니다.', ['C0040', 'C0036', 'P0500']);

  dtc('C0036', '좌측 후륜 휠속도 센서 회로', 'Left Rear Wheel Speed Sensor Circuit', 'check',
    '좌측 후륜 휠속도 센서 신호가 비정상인 코드입니다.',
    ['휠속도 센서 불량', '배선·커넥터 손상', '허브 베어링 손상', '센서 거리 조정 불량'],
    [5, 30, 12, 60],
    ['ABS 경고등 확인', '주차 브레이크·후륜 소음 확인', '타이어 공기압 확인'],
    'C0035와 함께 나오면 배선 하네스 공통부부터 확인하세요.', ['C0035', 'C0040']);

  dtc('C0040', '우측 전륜 휠속도 센서 회로', 'Right Front Wheel Speed Sensor Circuit', 'check',
    '우측 전륜 휠속도 센서 신호가 비정상인 코드입니다.',
    ['휠속도 센서 불량', '배선 마모·커넥터 부식', '베어링 엔코더 손상', 'ABS 모듈 접촉 불량'],
    [5, 30, 12, 60],
    ['ABS 경고등 확인', '조향 시 소음·진동 확인', '타이어 공기압 확인'],
    'C0035와 대칭으로 나타나면 ABS 모듈·하네스 공통부도 확인하세요.', ['C0035', 'C0036']);

  dtc('C0265', 'ABS 펌프 모터 릴레이 회로', 'ABS Pump Motor Relay Circuit', 'check',
    'ABS 모듈의 펌프 모터 릴레이 회로에 이상이 감지된 코드입니다.',
    ['ABS 릴레이·퓨즈 불량', 'ABS 모듈 내부 납땜·모터 손상', '배터리 전압 저하', '접지 불량'],
    [10, 90, 25, 180],
    ['배터리 전압·단자 상태 확인', 'ABS 퓨즈 확인', '코드 삭제 후 재발 여부 확인'],
    'ABS 모듈 수리·재생 업체와 신품 가격을 비교해 보세요.', ['C0035', 'U0121']);

  dtc('B0001', '운전석 전방 에어백 전개 루프 제어', 'Driver Frontal Stage 1 Deployment Control', 'check',
    '운전석 전방 에어백 회로(전개 루프)에 이상이 있는 코드입니다. 사고 시 에어백이 정상 작동하지 않을 수 있습니다.',
    ['클럭 스프링(핸들 내부) 단선', '에어백 커넥터 접촉 불량', '배선 손상', '에어백 모듈 불량'],
    [15, 80, 30, 150],
    ['에어백 경고등 점등 확인', '핸들 조작 시 경고등 깜빡임 여부', '시트·핸들 주변 배선 점검'],
    '에어백 계통은 임의로 만지지 말고 정비소에서 점검하세요.', ['B0002', 'B0092']);

  dtc('B0002', '조수석 전방 에어백 전개 루프 제어', 'Passenger Frontal Stage 1 Deployment Control', 'check',
    '조수석 전방 에어백 회로에 이상이 있는 코드입니다.',
    ['조수석 에어백 커넥터 접촉 불량', '배선 손상', '에어백 모듈 불량', '조수석 점유 센서'],
    [15, 80, 30, 150],
    ['에어백 경고등 확인', '조수석 점유 센서 경고 확인', '시트 아래 커넥터 확인'],
    '조수석에 어린이 카시트를 둘 때는 에어백 차단 스위치도 함께 확인하세요.', ['B0001', 'B0092']);

  dtc('B0092', '좌측 측면 에어백 센서 회로', 'Left Side Airbag Deployment Control', 'check',
    '좌측 측면·커튼 에어백 관련 센서 회로 이상 코드입니다.',
    ['도어·B필러 내부 센서·배선 손상', '커넥터 침수·부식', '측면 에어백 모듈 불량', '저전압·접지 불량'],
    [15, 80, 30, 150],
    ['에어백 경고등 확인', '문 개폐 시 경고등 변화 확인', '최근 도어 수리·시트 탈거 여부'],
    '문을 무리하게 여닫거나 내장재를 뜯으면 센서 배선이 상할 수 있습니다.', ['B0001', 'B0002']);

  dtc('U0100', 'ECM/PCM 통신 두절', 'Lost Communication With ECM/PCM "A"', 'check',
    '다른 제어 모듈(ABS·계기판·변속기 등)이 엔진 제어 컴퓨터(ECM/PCM)와 통신하지 못한다는 코드입니다.',
    ['CAN 버스 배선·커넥터 불량', 'ECM 전원·접지 불량', '배터리 전압 저하', 'ECM 자체 고장'],
    [10, 120, 25, 250],
    ['배터리 단자·접지 확인', '시동 꺼짐·경고등 랜덤 점등 여부', '배터리 방전·점프 후 발생 여부'],
    '주행 중 시동이 꺼졌다면 매우 위험하므로 즉시 점검하세요.', ['U0073', 'P0606', 'U0101']);

  dtc('U0101', 'TCM 통신 두절', 'Lost Communication With TCM', 'check',
    '변속기 제어 모듈(TCM)과의 통신이 끊긴 코드입니다.',
    ['TCM 전원·접지·배선 불량', 'CAN 버스 손상', 'TCM 내부 고장', '커넥터 침수'],
    [10, 100, 25, 200],
    ['변속 충격·비상 모드(림프 모드) 여부', '배터리 상태 확인', '시동 재시동 후 재발 여부'],
    '비상 모드로 주행하면 변속기가 손상될 수 있어 서행 후 점검받으세요.', ['P0700', 'U0100', 'U0073']);

  dtc('U0121', 'ABS 모듈 통신 두절', 'Lost Communication With Anti-Lock Brake System Control Module', 'check',
    'ABS 제어 모듈과의 통신이 끊긴 코드입니다. 평상 주행은 가능하지만 급제동 안정성이 떨어집니다.',
    ['ABS 모듈 전원·퓨즈 불량', 'CAN 배선·커넥터', 'ABS 모듈 고장', '배터리 전압 저하'],
    [10, 90, 25, 180],
    ['ABS 경고등 확인', '배터리·접지 상태 확인', 'ABS 퓨즈 확인'],
    '빗길·눈길에서는 더 큰 차간거리를 두고 서행하세요.', ['C0265', 'U0100', 'U0073']);

  dtc('U0155', '계기판(IPC) 통신 두절', 'Lost Communication With Instrument Panel Cluster', 'minor',
    '계기판·계기 클러스터와의 통신이 끊긴 코드입니다.',
    ['계기판 배선·커넥터 접촉 불량', 'CAN 버스 노이즈', '계기판 내부 고장', '접지 불량'],
    [10, 70, 20, 150],
    ['속도계·계기판 표시 이상 확인', '경고등이 한꺼번에 켜졌는지 확인', '배터리 단자 확인'],
    '다른 통신 코드가 함께 있으면 CAN 버스 공통부를 먼저 점검하세요.', ['U0073', 'U0001']);

  dtc('U0073', '제어 모듈 통신 버스 오프', 'Control Module Communication Bus "A" Off', 'check',
    'CAN 통신 버스가 꺼진 상태로 감지된 코드입니다. 여러 모듈의 통신에 동시에 영향이 갑니다.',
    ['CAN 하이·로우 배선 단선·단락', '커넥터 접촉 불량·침수', '한 모듈의 전원 이상으로 버스 정지', '배터리 전압 불안정'],
    [10, 90, 25, 180],
    ['경고등 여러 개 동시 점등 여부', '배터리 상태 확인', '최근 전장 작업·튜닝 여부'],
    '통신 버스 오프는 원인 모듈 하나를 찾아야 해서 진단 시간이 걸릴 수 있습니다.', ['U0001', 'U0100', 'U0121']);

  dtc('U0001', 'CAN 버스 고속 통신 이상', 'High Speed CAN Communication Bus', 'check',
    '고속 CAN 버스 통신 상태가 비정상이라고 판단한 코드입니다.',
    ['CAN 배선·종단 저항 불량', '커넥터 접촉·부식', '모듈 하나의 전원 이상', '배터리 전압 저하'],
    [10, 90, 25, 180],
    ['시동·경고등 랜덤 오작동 확인', '배터리 단자·접지 확인', '최근 블랙박스·오디오 매립 여부'],
    '블랙박스·네비 매립 배선이 CAN을 방해하는 경우도 있습니다.', ['U0073', 'U0155', 'U0100']);

  DTCS.sort(function (a, b) { return a.code < b.code ? -1 : a.code > b.code ? 1 : 0; });

  /* =========================================================
     5. 증상 빠른 진단 데이터베이스 (14종)
  ========================================================= */
  var SYMPTOMS = [
    { id: 'brake_squeal', label: '🔊 브레이크 밟을 때 ‘끼익’ 쇳소리', sev: 'check',
      now: '브레이크 성능이 떨어지기 전에 가까운 정비소에서 패드 잔존량과 디스크 상태를 확인하세요. 금속 마찰음이 계속 나면 주행을 줄이세요.',
      suspects: [
        { name: '브레이크 패드 마모(마모 인디케이터 접촉)', pct: 78, why: '패드가 한계까지 닳으면 금속 경고편이 디스크와 닿아 ‘끼익’ 소리를 냅니다.' },
        { name: '디스크(로터) 긁힘·변형', pct: 55, why: '패드를 다 닳은 채 오래 주행하면 디스크에 홈이 파여 소음과 떨림이 생깁니다.' },
        { name: '패드 이물질·글레이징', pct: 30, why: '모래·금속 가루가 끼거나 패드 표면이 단단하게 굳어 소음이 날 수 있습니다.' }
      ],
      ask: ['패드 마모 인디케이터 접촉인지, 디스크 손상인지 확인해 주세요.', '패드 잔존량(mm)과 디스크 두께·최소 허용 두께를 알려 주세요.', '패드·디스크 교체 견적에 브레이크 오일 점검과 캘리퍼 핀 그리스 작업이 포함되나요?', '앞·뒤 패드 중 어느 쪽이 마모됐나요?'],
      codes: [] },
    { id: 'steering_shake', label: '〰️ 핸들 떨림 (고속·제동 시)', sev: 'check',
      now: '고속 떨림이면 휠 밸런스·타이어 변형, 제동 시 떨림이면 디스크 변형을 먼저 봅니다. 타이어 공기압부터 확인하세요.',
      suspects: [
        { name: '타이어 휠 밸런스 불량', pct: 65, why: '밸런스 웨이트가 떨어지거나 휠이 휘면 80~100km/h에서 핸들이 떨립니다.' },
        { name: '타이어 편마모·변형', pct: 50, why: '마모가 고르지 않거나 옆면이 부풀면 속도에 따라 진동이 커집니다.' },
        { name: '브레이크 디스크 변형(로터 휨)', pct: 40, why: '제동할 때만 떨린다면 디스크 두께 편차가 원인일 가능성이 큽니다.' },
        { name: '하체 부싱·볼조인트 유격', pct: 25, why: '오래된 부싱이 헐거우면 노면 충격이 핸들로 그대로 전달됩니다.' }
      ],
      ask: ['고속(80~100km/h) 떨림인지 제동 시 떨림인지 구분해서 봐 주세요.', '4륜 휠 밸런스·타이어 로드포스 검사 견적을 알려 주세요.', '제동 시 떨림이면 디스크 런아웃(휨)을 측정해 주세요.', '하체 부싱·볼조인트 유격 점검도 함께 부탁드립니다.'],
      codes: [] },
    { id: 'idle_vibration', label: '📳 공회전 중 차체 떨림', sev: 'check',
      now: '엔진 경고등이 함께 켜져 있으면 실화 코드부터 확인하고, 경고등이 없으면 마운트·스로틀 카본을 점검하세요.',
      suspects: [
        { name: '점화플러그·점화코일 실화', pct: 55, why: '한 실린더라도 연소가 끊기면 공회전 때 규칙적인 떨림이 생깁니다.' },
        { name: '엔진마운트 노화', pct: 50, why: '고무 마운트가 굳으면 엔진 진동을 차체가 그대로 받습니다.' },
        { name: '스로틀 바디·흡기 카본', pct: 40, why: '카본 퇴적으로 공회전 공기량이 불안정해집니다.' },
        { name: '미션 마운트 유격', pct: 25, why: 'D·R 전환 시 충격과 떨림이 커집니다.' }
      ],
      ask: ['실화 카운트(미스파이어) 저장값이 있는지 확인해 주세요.', '엔진마운트·미션마운트 유격을 점검해 주세요.', '스로틀 바디 클리닝과 재학습을 포함한 견적을 알려 주세요.', '플러그·코일 교환 이력을 감안해 우선순위를 알려 주세요.'],
      codes: ['P0300', 'P0301'] },
    { id: 'crank_delay', label: '🔑 시동 지연·한 번에 안 걸림', sev: 'check',
      now: '배터리 전압과 시동모터 소리를 먼저 확인하세요. 시동이 아예 안 걸리면 점프 후 정비소로 이동하세요.',
      suspects: [
        { name: '배터리 노후·전압 저하', pct: 70, why: 'CCA가 떨어지면 ‘드르륵’ 소리가 느려지고 한 번에 걸리지 않습니다.' },
        { name: '시동모터·솔레노이드', pct: 45, why: '‘철컥’ 소리만 나고 돌지 않으면 모터·솔레노이드 접점 문제입니다.' },
        { name: '연료펌프 체크밸브 (잔압 저하)', pct: 35, why: '오래 세워 둔 뒤에만 시동이 오래 걸리면 연료 잔압이 빠지는 것입니다.' },
        { name: '크랭크·캠축 위치센서', pct: 25, why: '센서 신호가 끊기면 시동이 걸리지 않거나 길게 돌아야 걸립니다.' }
      ],
      ask: ['배터리 SOH·CCA 측정값을 알려 주세요.', '시동 시 전압 강하와 시동모터 전류를 측정해 주세요.', '오래 세워 둔 뒤에만 증상이 있는지 확인해 주세요.', '연료펌프 잔압 유지 시험 견적이 있나요?'],
      codes: ['P0087', 'P0016'] },
    { id: 'coolant_leak', label: '💧 냉각수 누수·과열', sev: 'stop',
      now: '수온 경고등이 켜지면 즉시 안전한 곳에 정차해 엔진을 식히세요. 뜨거울 때 라디에이터 캡을 열지 마세요.',
      suspects: [
        { name: '워터펌프·냉각 호스 누설', pct: 65, why: '물 펌프 씰이나 오래된 호스가 갈라지면 보조탱크 수위가 계속 내려갑니다.' },
        { name: '라디에이터·캡 손상', pct: 45, why: '캡 압력 유지 불량이나 라디에이터 핀 손상으로 누설됩니다.' },
        { name: '헤드가스켓 손상 (흰 연기 동반)', pct: 25, why: '냉각수가 연소실로 들어가면 흰 연기와 냉각수 감소가 함께 나타납니다.' },
        { name: '히터코어 누설 (실내 무릎 아래)', pct: 15, why: '조수석 발밑이 젖거나 달짝지근한 냄새가 나면 히터코어입니다.' }
      ],
      ask: ['냉각 시스템 압력 테스트로 누설 부위를 찾아 주세요.', '냉각수에 오일(유화)이 섞였는지 확인해 주세요.', '워터펌프·써모스탯·호스 교체 견적을 알려 주세요.', '헤드가스켓 의심 시 압축·리크다운 테스트도 가능한가요?'],
      codes: ['P0117', 'P0128'] },
    { id: 'smoke_white', label: '💨 배기구 하얀 연기·타는 냄새', sev: 'check',
      now: '냉각수 수위가 줄고 흰 연기가 계속되면 냉각수 유입(헤드가스켓)을 의심합니다. 장거리 주행은 피하세요.',
      suspects: [
        { name: '냉각수 유입 (헤드가스켓)', pct: 50, why: '흰 연기가 계속되고 냉각수 수위가 내려가면 냉각수가 연소실로 들어가는 것입니다.' },
        { name: '피스톤링·밸브스템 오일 소모', pct: 35, why: '푸른빛이 도는 연기와 오일 소모가 동반되면 오일이 연소되고 있습니다.' },
        { name: '인젝터 누유', pct: 25, why: '연료가 과하게 들어가 검은·흰 연기와 함께 연비가 나빠집니다.' }
      ],
      ask: ['냉각수 감소와 엔진오일 유화 여부를 확인해 주세요.', '압축·리크다운 테스트 견적을 알려 주세요.', '냉각 시스템 압력 테스트도 함께 해 주세요.', '오일 소모량은 어느 정도인지 점검해 주세요.'],
      codes: ['P0300', 'P0172'] },
    { id: 'cel_flash', label: '🚨 엔진 경고등 깜빡임', sev: 'stop',
      now: '깜빡이는 엔진 경고등은 실화로 촉매가 손상될 수 있다는 신호입니다. 급가속을 멈추고 서행해 정비소로 가세요.',
      suspects: [
        { name: '실화 (촉매 손상 위험)', pct: 85, why: '깜빡이는 경고등은 ECU가 실화를 감지해 촉매 보호를 요청하는 신호입니다.' },
        { name: '점화코일·플러그 불량', pct: 70, why: '실화의 가장 흔한 원인입니다.' },
        { name: '연료계통 압력 부족', pct: 30, why: '연료가 부족하면 실린더 여러 곳에서 실화가 날 수 있습니다.' }
      ],
      ask: ['실화 코드(P030x)와 실린더별 실화 카운트를 확인해 주세요.', '점화코일·플러그 상태와 교환 이력을 알려 주세요.', '촉매 손상 여부(전·후방 산소센서 데이터)를 확인해 주세요.', '연료압력 측정도 함께 부탁드립니다.'],
      codes: ['P0300', 'P0301', 'P0420'] },
    { id: 'pull_side', label: '➡️ 주행 중 한쪽으로 쏠림', sev: 'check',
      now: '타이어 공기압부터 맞추고, 그래도 쏠리면 얼라인먼트와 브레이크 캘리퍼 끌림을 점검하세요.',
      suspects: [
        { name: '타이어 공기압·편마모', pct: 60, why: '좌우 공기압이나 마모 차이가 크면 차가 한쪽으로 끌립니다.' },
        { name: '휠 얼라인먼트 틀어짐', pct: 55, why: '연석 충격·사고 후 캠버·토(toe)가 틀어지면 직진이 불안정합니다.' },
        { name: '브레이크 캘리퍼 끌림', pct: 30, why: '한쪽 캘리퍼가 붙어 있으면 그쪽 바퀴가 끌리며 휠이 뜨거워집니다.' },
        { name: '하체 부싱·조향 정렬 불량', pct: 20, why: '부싱·타이로드 유격도 쏠림의 원인입니다.' }
      ],
      ask: ['4륜 얼라인먼트 측정값을 화면으로 보여 주세요.', '좌우 타이어 공기압·마모 편차를 알려 주세요.', '캘리퍼 드래그(끌림) 여부를 확인해 주세요.', '하체 부싱·타이로드 유격 점검도 부탁드립니다.'],
      codes: [] },
    { id: 'shift_shock', label: '⚙️ 변속 충격·끌림', sev: 'check',
      now: '변속기 오일 상태와 TCM 고장코드를 먼저 확인하세요. 비상 모드 표시가 뜨면 서행해 정비소로 가세요.',
      suspects: [
        { name: '변속기 오일 열화·부족', pct: 55, why: '오일이 타면 유압이 불안정해져 변속 충격이 생깁니다.' },
        { name: '솔레노이드·밸브바디', pct: 40, why: '유압을 조절하는 밸브가 막히면 충격 또는 슬립이 생깁니다.' },
        { name: '토크컨버터 클러치', pct: 25, why: '록업 클러치가 고장 나면 정속 주행에서 회전수가 흔들립니다.' },
        { name: '엔진·미션 마운트', pct: 20, why: '마운트가 약하면 변속할 때 차체가 크게 흔들립니다.' }
      ],
      ask: ['변속기 오일 상태와 교환 이력을 확인해 주세요.', 'TCM 고장코드(P07xx) 저장값을 읽어 주세요.', '오일 교환 후 재학습만으로 해결될 수 있는지 알려 주세요.', '플러싱·필터 교체 견적은 얼마인가요?'],
      codes: ['P0700', 'P0741', 'P0715'] },
    { id: 'fuel_worse', label: '⛽ 연비가 갑자기 나빠짐', sev: 'minor',
      now: '타이어 공기압과 주행 환경(난방·정체)을 먼저 확인하고, 계속되면 산소센서·MAF 데이터를 점검하세요.',
      suspects: [
        { name: '산소센서 노후', pct: 50, why: '산소센서가 늦으면 공연비 보정이 어긋나 연료가 과하게 들어갑니다.' },
        { name: 'MAF 센서 오염', pct: 45, why: '공기량을 과다 측정하면 ECU가 연료를 더 분사합니다.' },
        { name: '타이어 공기압 저하', pct: 35, why: '공기압이 20% 낮으면 연비가 3~5% 떨어집니다.' },
        { name: '브레이크 끌림', pct: 20, why: '캘리퍼가 붙어 있으면 주행 저항이 늘어납니다.' }
      ],
      ask: ['단기·장기 연료 트림 수치를 알려 주세요.', '산소센서·MAF 데이터 스트림을 확인해 주세요.', '타이어 공기압과 얼라인먼트를 점검해 주세요.', '연비 저하가 시동·냉각 문제로 인한 것인지도 봐 주세요.'],
      codes: ['P0133', 'P0171'] },
    { id: 'ac_smell', label: '❄️ 에어컨에서 퀴퀴한 냄새', sev: 'minor',
      now: '에어컨 필터부터 교체하고, 냄새가 남으면 증발기·덕트 클리닝을 받으세요.',
      suspects: [
        { name: '에어컨 필터 오염', pct: 75, why: '먼지·잎·곰팡이가 필터에 쌓이면 바람 냄새가 그대로 실내로 들어옵니다.' },
        { name: '증발기·덕트 곰팡이', pct: 55, why: '증발기에 남은 물기와 먼지에 곰팡이가 생겨 퀴퀴한 냄새가 납니다.' },
        { name: '배수구 막힘', pct: 25, why: '응축수가 배출되지 않으면 실내 습기와 냄새가 심해집니다.' }
      ],
      ask: ['에어컨 필터 교체와 증발기 클리닝 견적을 알려 주세요.', '배수구 배수 상태와 덕트 오염도 확인해 주세요.', '실내 순환·외부 유입 어느 쪽에서 냄새가 더 나는지 봐 주세요.'],
      codes: [] },
    { id: 'tpms_frequent', label: '🛞 타이어 공기압 경고등 자주 켜짐', sev: 'minor',
      now: '4륜 공기압을 맞추고 한 달 안에 또 켜지면 미세 누설·TPMS 센서를 점검하세요.',
      suspects: [
        { name: '미세 누설(못·밸브)', pct: 55, why: '못이나 이물, 노화된 밸브를 통해 천천히 공기가 빠집니다.' },
        { name: '온도 변화에 따른 자연 감소', pct: 40, why: '기온이 10℃ 내려가면 공기압이 약 1~2 psi 떨어집니다.' },
        { name: 'TPMS 센서 배터리', pct: 30, why: '센서 배터리 수명은 보통 5~7년으로 방전되면 경고가 잦아집니다.' }
      ],
      ask: ['비눗물로 타이어·밸브 미세 누설을 검사해 주세요.', 'TPMS 센서 배터리·ID 등록 상태를 알려 주세요.', '4륜 공기압을 기록해 주세요.'],
      codes: ['C0035'] },
    { id: 'oil_spot', label: '🩸 주차 후 바닥에 기름·물 자국', sev: 'check',
      now: '자국 색과 냄새(검정·갈색이면 오일, 무색·달지 않으면 냉각수)를 확인하고 정비소에 알리세요.',
      suspects: [
        { name: '엔진 오일 팬·밸브커버 누유', pct: 55, why: '오일 팬 드레인 플러그·가스켓이나 밸브커버 씰에서 새는 경우가 흔합니다.' },
        { name: '냉각수(무색·단 냄새)', pct: 35, why: '녹색·분홍빛이거나 달짝지근한 냄새면 냉각수 누설입니다.' },
        { name: '미션 오일 씰·호스', pct: 30, why: '붉은색·갈색 기름이면 변속기 오일 씰·오일쿨러 호스일 수 있습니다.' },
        { name: '브레이크 오일', pct: 10, why: '상대적으로 드물지만 페달이 밀리면 즉시 점검해야 합니다.' }
      ],
      ask: ['자국 색과 냄새를 알려 드릴 테니 누유 부위를 확인해 주세요.', '리프트 후 팬·가스켓·오일 씰 누유 부위를 사진으로 보여 주세요.', '수리 전 오일 레벨을 확인해 주세요.', '워터펌프·호스도 함께 봐 주세요.'],
      codes: [] },
    { id: 'brake_vibration', label: '🛑 제동 시 페달·차체 떨림', sev: 'check',
      now: '제동 시 떨림은 디스크 변형이 흔한 원인입니다. 고속 급제동을 피하고 정비소에서 런아웃 측정을 받으세요.',
      suspects: [
        { name: '브레이크 디스크 변형(로터 휨)', pct: 70, why: '디스크 두께가 부분적으로 달라지면 제동할 때 페달과 차체가 떨립니다.' },
        { name: '패드 편마모·열간 소손', pct: 40, why: '패드가 한쪽만 닳거나 과열로 굳으면 제동이 고르지 않습니다.' },
        { name: '허브 베어링 유격', pct: 25, why: '허브 유격이 있으면 디스크가 흔들려 떨림이 커집니다.' },
        { name: '하체 부싱·볼조인트', pct: 20, why: '제동 하중이 걸릴 때 유격이 드러나 떨림이 생깁니다.' }
      ],
      ask: ['디스크 런아웃(휨)을 측정해 주세요.', '패드 잔존량·편마모와 디스크 최소 허용 두께를 알려 주세요.', '디스크·패드 교체 견적을 알려 주세요.', '허브 베어링 유격도 확인해 주세요.'],
      codes: [] }
  ];

  /* =========================================================
     6. 학술 근거 6편 · OEM 사례 4곳
  ========================================================= */
  var PAPERS = [
    { tag: '해외', year: 2025, doi: '10.1016/j.dajour.2025.100597',
      title: 'An integrated deep learning approach for predictive vehicle maintenance',
      authors: 'Errezgouny, A., Chater, Y., Barranco, C. D. G., & Cherkaoui, A.',
      journal: 'Decision Analytics Journal', vol: '16, 100597',
      summary: 'OBD 시계열 주행·센서 데이터를 LSTM과 K-means로 묶어 차량 예지보전을 수행해 R² 97.5% 수준의 예측 성능을 보고했습니다.',
      applied: '주행거리 기반 소모품 잔존 수명·3개월 예상 정비비 계산 설계' },
    { tag: '해외', year: 2024, doi: '10.1145/3605098.3635962',
      title: 'DTC-TranGru: Improving the performance of the next-DTC Prediction Model with Transformer and GRU',
      authors: 'Hafeez, A. B., Alonso, E., & Riaz, A.',
      journal: 'Proc. 39th ACM/SIGAPP Symposium on Applied Computing (SAC)', vol: '927–934',
      summary: '약 25만 건의 DTC(Diagnostic Trouble Code) 시퀀스로 다음에 발생할 고장코드를 예측하는 Transformer+GRU 모델을 제안해 Top-5 81.4% 정확도를 보고했습니다.',
      applied: '복수 DTC 입력 시 연관 코드 조합 판독 규칙' },
    { tag: '해외', year: 2026, doi: '10.1109/icaiset66439.2026.11541761',
      title: 'Machine Learning-Based Predictive Framework for OBD-II Vehicle Fault Detection and Maintenance Forecasting',
      authors: 'Divinagracia, N. A., Teleron, J. I., & Asgar, N. C. D.',
      journal: '2026 Int. Conf. on Artificial Intelligence, Systems, and Emerging Technologies (ICAISET)', vol: '1–6',
      summary: 'OBD-II 9개 센서(RPM·냉각수 온도·배터리 전압 등)를 XGBoost로 학습해 웹 기반 고장 진단·정비 예측 프레임워크를 구현했습니다.',
      applied: 'DTC 판독 카드의 원인 부품 우선순위·주행 위험도 등급' },
    { tag: '국내', year: 2025, doi: '10.1007/s12239-025-00272-2',
      title: 'Deep Learning-Based Vehicle DTC Prognosis Approach',
      authors: 'Jun, H.-B., Kim, H., Eom, S., Jeon, S., Ha, S., Jung, S., & Park, B. (전홍배·박범규 등)',
      journal: 'International Journal of Automotive Technology (IJAT)', vol: '27(1), 13–32',
      summary: '딥러닝으로 차량 DTC 데이터를 분석해 고장 발생을 사전에 예지하는 접근을 제시했습니다.',
      applied: '정비 이력·DTC 기록 축적 구조와 예지보전 리포트 설계' },
    { tag: '국내', year: 2022, doi: '10.5050/ksnve.2022.32.1.037',
      title: '자동차 파워트레인의 소음/진동 데이터를 활용한 AI 기반 진단기술 개발',
      authors: '정인수, 이동철 (현대자동차) · 노경진, 장준혁 (한양대)',
      journal: '한국소음진동공학회논문집 32(1), 37–44', vol: '통권 264호',
      summary: '파워트레인 소음 데이터로 이상 소음 부품을, 엔진 진동 데이터로 이상 인젝터 실린더를 RNN·DNN으로 판별해 현대자동차 서비스센터 정비 장비에 현장 적용했습니다.',
      applied: '증상(소음·진동) → 의심 부품 TOP 3 진단 위자드와 정비소 질문 멘트' },
    { tag: '국내', year: 2020, doi: '10.7315/cde.2020.358',
      title: '차량 DTC 데이터 기반 고장 상태 예지 방안에 대한 사례 연구',
      authors: '장명훈, 박한설, 김지인, 오정림, 전홍배 (홍익대)',
      journal: '한국CDE학회논문집 25(4), 358–365', vol: 'KCI ART002652451',
      summary: '수집한 DTC 데이터를 LSTM-Autoencoder로 학습해 특정 고장코드가 발생하기 24시간 전에 예측하는 사례 연구를 수행했습니다.',
      applied: '소모품 잔존 수명 25%·10% 시점의 사전 정비 알림' }
  ];
  var OEM_CASES = [
    { org: 'BMW', name: 'BMW CarData · Connected RMI (CBS)', desc: '고객 동의 기반으로 상태 기반 정비(CBS) 항목별 잔존 수명, 타이어 진단, 배터리 상태, 원격 DTC 조회 데이터를 제공합니다.', use: '10종 잔존 수명 게이지와 정기검사 D-Day 계산 방식' },
    { org: 'BOSCH', name: 'Bosch Predictive Diagnostics', desc: '차량 센서 데이터와 클라우드 AI로 연료분사·브레이크 등 부품의 잔존 수명을 예측해 고장 전 정비로 연결합니다.', use: '부품별 잔존율 → 정비 시점 예측 리포트' },
    { org: 'HYUNDAI', name: '현대자동차 서비스센터 AI 진단 장비', desc: '파워트레인 소음·엔진 진동 데이터를 RNN·DNN으로 분석해 수 초 만에 이상 부품·실린더를 판별해 정비 현장에 적용했습니다(정인수·장준혁 등, 2022).', use: '증상 기반 의심 부품 TOP 3 진단' },
    { org: 'SMARTCAR', name: 'Smartcar 차량 데이터 API', desc: '현대·기아·도요타·BMW·테슬라 등 40여 브랜드의 주행거리·오일 수명·공기압·DTC를 표준 API로 통합 제공합니다.', use: '브랜드·유종별 소모품 주기 표준화' }
  ];

  /* =========================================================
     7. 탭 · 모달
  ========================================================= */
  var TABS = ['overview', 'diagnostics', 'logbook', 'report'];
  function activateTab(tab, opts) {
    opts = opts || {};
    if (TABS.indexOf(tab) < 0) tab = 'overview';
    $$('.tab').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-tab') === tab ? 'true' : 'false'); });
    $$('[data-panel]').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== tab; });
    if (opts.scroll !== false) window.scrollTo(0, 0);
  }

  function openModal(title, html) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = html;
    $('#modal-root').hidden = false;
    document.body.style.overflow = 'hidden';
    var first = $('#modal-body input:not([type=hidden]):not([disabled]), #modal-body select, #modal-body textarea');
    if (first) setTimeout(function () { try { first.focus(); } catch (e) {} }, 30);
  }
  function closeModal() {
    $('#modal-root').hidden = true;
    $('#modal-body').innerHTML = '';
    document.body.style.overflow = '';
  }

  /* =========================================================
     8. 렌더링 — 차량 선택 · 개요
  ========================================================= */
  function renderVehicleSelect() {
    var sel = $('#vehicle-select');
    if (!state.vehicles.length) {
      sel.innerHTML = '<option value="">등록 차량 없음</option>';
      return;
    }
    sel.innerHTML = state.vehicles.map(function (v) {
      var label = (v.name || '내 차') + ' (' + v.year + ')';
      return '<option value="' + esc(v.id) + '"' + (v.id === state.activeVehicleId ? ' selected' : '') + '>' + esc(label) + '</option>';
    }).join('');
  }

  function gaugeCard(e) {
    if (e.status === 'na') {
      return '<article class="gauge-card" data-item="' + e.key + '" data-status="na">' +
        '<div class="gauge-top"><span class="gauge-ico" aria-hidden="true">' + e.icon + '</span>' +
        '<div class="gauge-name"><h3>' + esc(e.name) + '</h3><p>' + (e.key === 'inspection' ? '만료일 미등록' : '이 유종에는 해당 없음') + '</p></div>' +
        '<span class="badge badge-na">' + (e.key === 'inspection' ? '미등록' : '해당 없음') + '</span></div>' +
        '<div class="gauge-bar"><i style="width:0%"></i></div>' +
        '<div class="gauge-nums"><span class="gauge-pct">—</span><span class="gauge-eta">' + esc(e.etaText) + '</span></div>' +
        (e.key === 'inspection' ? '<div class="gauge-foot"><span class="gauge-last">' + esc(e.lastText) + '</span><button type="button" class="btn-mini accent" data-insp-edit="1">만료일 등록</button></div>' : '') +
        '</article>';
    }
    var badge = e.status === 'good' ? '<span class="badge badge-good">양호</span>' : e.status === 'warn' ? '<span class="badge badge-warn">주의</span>' : '<span class="badge badge-urgent">긴급</span>';
    var sub = e.key === 'inspection' ? '만료일 기준 D-Day' : [e.spec.km ? fmt(e.spec.km) + ' km' : null, e.spec.months ? e.spec.months + '개월' : null].filter(Boolean).join(' · ');
    var actions = e.key === 'inspection'
      ? '<button type="button" class="btn-mini accent" data-insp-edit="1">만료일 수정</button>'
      : '<button type="button" class="btn-mini accent" data-reset-item="' + e.key + '">교체 완료</button><button type="button" class="btn-mini" data-edit-item="' + e.key + '">기준 수정</button>';
    return '<article class="gauge-card" data-item="' + e.key + '" data-status="' + e.status + '" data-pct="' + e.pct + '">' +
      '<div class="gauge-top"><span class="gauge-ico" aria-hidden="true">' + e.icon + '</span>' +
      '<div class="gauge-name"><h3>' + esc(e.name) + '</h3><p>' + sub + '</p></div>' + badge + '</div>' +
      '<div class="gauge-bar" role="progressbar" aria-label="' + esc(e.name) + ' 잔존율" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + e.pct + '"><i style="width:' + e.pct + '%"></i></div>' +
      '<div class="gauge-nums"><span class="gauge-pct">' + e.pct + '%</span><span class="gauge-eta">' + esc(e.etaText) + '</span></div>' +
      '<div class="gauge-foot"><span class="gauge-last">' + esc(e.lastText) + '</span>' + actions + '</div>' +
      '</article>';
  }

  function renderOverview() {
    var v = activeVehicle();
    var empty = $('#ov-empty'), content = $('#ov-content');
    if (!v) {
      empty.hidden = false; content.hidden = true;
      $('#tab-diagnostics').classList.remove('has-alert');
      return;
    }
    empty.hidden = true; content.hidden = false;

    var monthly = estMonthlyKm(v);
    $('#ov-vehicle-name').textContent = v.name || v.model || '내 차';
    $('#ov-vehicle-meta').textContent = v.year + '년식 · ' + (FUEL_LABEL[v.fuel] || '') + ' · ' + fmt(v.odo) + ' km';
    $('#ov-vehicle-tags').innerHTML = '<span class="badge badge-info">' + esc(v.model || '차종 미등록') + '</span>' +
      '<span class="badge badge-info">월평균 약 ' + fmt(monthly) + ' km</span>' +
      '<span class="badge badge-info">정비 기록 ' + vehicleLogs(v).length + '건</span>';
    $('#odo-input').value = v.odo;
    var hint = $('#odo-hint');
    hint.classList.remove('err');
    hint.textContent = '주행거리를 갱신하면 10종 소모품 잔존율이 자동 재계산됩니다.';
    $('#ov-updated').textContent = state.updatedAt ? state.updatedAt.slice(0, 16).replace('T', ' ') : '—';

    var h = computeHealth(v);
    var evals = h.evals;
    $('#ov-health').textContent = h.score;
    $('#ov-health-sub').textContent = h.grade + ' · 긴급 ' + h.urgent + ' / 주의 ' + h.warn;
    $('#ov-kpi-health').className = 'kpi ' + (h.score >= 75 ? 'is-good' : h.score >= 55 ? 'is-warn' : 'is-urgent');

    $('#ov-alert-count').textContent = h.urgent + h.warn;
    $('#ov-alert-sub').textContent = '긴급 ' + h.urgent + ' · 주의 ' + h.warn;
    $('#ov-kpi-alert').className = 'kpi ' + (h.urgent > 0 ? 'is-urgent' : h.warn > 0 ? 'is-warn' : 'is-good');

    var p = predict3m(v, evals);
    $('#ov-next-cost').textContent = p.totalMan ? p.totalMan + '만원' : '0원';
    $('#ov-next-sub').textContent = p.rows.length ? (p.rows.slice(0, 2).map(function (r) { return r.name; }).join(', ') + (p.rows.length > 2 ? ' 외 ' + (p.rows.length - 2) + '개' : '')) : '3개월 내 예상 항목 없음';
    $('#ov-kpi-cost').className = 'kpi ' + (p.totalMan > 0 ? 'is-warn' : 'is-good');

    var ins = evals.filter(function (e) { return e.key === 'inspection'; })[0];
    $('#ov-inspection').textContent = ins ? ins.etaText : '—';
    $('#ov-inspection-sub').textContent = v.inspectionDate ? ('만료일 ' + v.inspectionDate) : '만료일 미등록';
    $('#ov-kpi-insp').className = 'kpi ' + (ins && ins.status === 'urgent' ? 'is-urgent' : ins && ins.status === 'warn' ? 'is-warn' : 'is-good');

    $('#gauge-grid').innerHTML = evals.map(gaugeCard).join('');
    $('#tab-diagnostics').classList.toggle('has-alert', h.urgent > 0);
  }

  /* =========================================================
     9. 차량 · 소모품 모달
  ========================================================= */
  function openVehicleModal(vehicle) {
    var v = vehicle || null;
    var fuels = Object.keys(FUEL_LABEL).map(function (k) {
      return '<option value="' + k + '"' + ((v ? v.fuel : 'gasoline') === k ? ' selected' : '') + '>' + FUEL_LABEL[k] + '</option>';
    }).join('');
    openModal(v ? '차량 정보 수정' : '차량 등록',
      '<form id="modal-form" novalidate>' +
      '<div class="form-grid">' +
      '<div class="form-field"><label for="vf-name">차량 별명 *</label><input class="input" id="vf-name" maxlength="20" placeholder="예: 내 아반떼" value="' + esc(v ? v.name : '') + '"></div>' +
      '<div class="form-field"><label for="vf-model">차종</label><input class="input" id="vf-model" maxlength="40" placeholder="예: 현대 아반떼 CN7" value="' + esc(v ? v.model : '') + '"></div>' +
      '<div class="form-field"><label for="vf-year">연식</label><input class="input" id="vf-year" type="number" inputmode="numeric" min="1990" max="2027" value="' + (v ? v.year : 2022) + '"></div>' +
      '<div class="form-field"><label for="vf-fuel">유종</label><select class="input" id="vf-fuel">' + fuels + '</select></div>' +
      '<div class="form-field"><label for="vf-odo">현재 주행거리 (km) *</label><input class="input" id="vf-odo" type="number" inputmode="numeric" min="0" max="2000000" value="' + (v ? v.odo : 0) + '"></div>' +
      '<div class="form-field"><label for="vf-inspection">정기검사 만료일</label><input class="input" id="vf-inspection" type="date" value="' + esc(v && v.inspectionDate ? v.inspectionDate : '') + '"></div>' +
      '</div><p class="form-msg" id="form-msg" role="alert"></p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-modal-cancel>취소</button><button type="submit" class="btn btn-primary" id="modal-submit">' + (v ? '저장' : '등록') + '</button></div></form>');

    $('#modal-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = $('#vf-name').value.trim();
      var model = $('#vf-model').value.trim();
      var yearRaw = $('#vf-year').value.trim();
      var year = Number(yearRaw);
      var fuel = $('#vf-fuel').value;
      var odoRaw = $('#vf-odo').value.trim();
      var odo = Number(odoRaw);
      var insp = $('#vf-inspection').value;
      var msg = $('#form-msg');
      if (!name) { msg.textContent = '차량 별명을 입력해 주세요.'; $('#vf-name').focus(); return; }
      if (!FUEL_LABEL[fuel]) { msg.textContent = '유종을 선택해 주세요.'; return; }
      if (yearRaw === '' || !Number.isFinite(year) || year < 1990 || year > 2027) { msg.textContent = '연식은 1990 ~ 2027 사이로 입력해 주세요.'; return; }
      if (odoRaw === '' || !Number.isFinite(odo) || odo < 0 || odo > 2000000) { msg.textContent = '주행거리를 0 ~ 2,000,000 km 사이 숫자로 입력해 주세요.'; return; }
      if (insp && !/^\d{4}-\d{2}-\d{2}$/.test(insp)) { msg.textContent = '정기검사 만료일 형식이 올바르지 않습니다.'; return; }

      if (v) {
        v.name = name; v.model = model || name; v.year = Math.round(year); v.fuel = fuel;
        v.odo = Math.round(odo); v.inspectionDate = insp || null;
        toast('차량 정보를 저장했습니다');
      } else {
        var nv = {
          id: 'v' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36),
          name: name, model: model || name, year: Math.round(year), fuel: fuel,
          odo: Math.round(odo), inspectionDate: insp || null, createdAt: todayISO()
        };
        state.vehicles.push(nv);
        state.activeVehicleId = nv.id;
        var st = {};
        specsFor(fuel).forEach(function (spec) {
          if (!spec.na && spec.key !== 'inspection') st[spec.key] = { odo: nv.odo, date: todayISO() };
        });
        state.items[nv.id] = st;
        toast('‘' + name + '’ 차량을 등록했습니다');
      }
      save(); closeModal(); renderAll();
    });
  }

  function openItemModal(key) {
    var v = activeVehicle(); if (!v) return;
    var spec = specsFor(v.fuel).filter(function (s) { return s.key === key; })[0];
    if (!spec || spec.na) return;
    var cur = (state.items[v.id] && state.items[v.id][key]) || { odo: v.odo, date: todayISO() };
    var cycle = [spec.km ? fmt(spec.km) + ' km' : null, spec.months ? spec.months + '개월' : null].filter(Boolean).join(' · ');
    openModal(spec.name + ' · 마지막 교체 기준',
      '<form id="modal-form" novalidate><div class="form-grid">' +
      '<div class="form-field"><label for="if-odo">마지막 교체 주행거리 (km)</label><input class="input" id="if-odo" type="number" inputmode="numeric" min="0" max="2000000" value="' + cur.odo + '"></div>' +
      '<div class="form-field"><label for="if-date">마지막 교체일</label><input class="input" id="if-date" type="date" value="' + esc(cur.date) + '" max="' + todayISO() + '"></div>' +
      '</div><p class="hint" style="margin-top:10px">권장 주기: ' + cycle + ' · 잔존율은 주행거리와 경과 기간 중 먼저 도래하는 쪽으로 계산합니다.</p>' +
      '<p class="form-msg" id="form-msg" role="alert"></p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-modal-cancel>취소</button><button type="submit" class="btn btn-primary" id="modal-submit">저장</button></div></form>');

    $('#modal-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var odoRaw = $('#if-odo').value.trim(); var odo = Number(odoRaw);
      var date = $('#if-date').value;
      var msg = $('#form-msg');
      if (odoRaw === '' || !Number.isFinite(odo) || odo < 0 || odo > 2000000) { msg.textContent = '주행거리를 0 ~ 2,000,000 km 사이로 입력해 주세요.'; return; }
      if (Math.round(odo) > v.odo) { msg.textContent = '현재 주행거리(' + fmt(v.odo) + ' km)보다 클 수 없습니다.'; return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { msg.textContent = '마지막 교체일을 입력해 주세요.'; return; }
      if (date > todayISO()) { msg.textContent = '미래 날짜는 입력할 수 없습니다.'; return; }
      state.items[v.id] = state.items[v.id] || {};
      state.items[v.id][key] = { odo: Math.round(odo), date: date };
      save(); closeModal(); renderAll();
      toast(spec.name + ' 기준을 저장했습니다');
    });
  }

  function openInspectionModal() {
    var v = activeVehicle(); if (!v) return;
    openModal('정기검사 만료일',
      '<form id="modal-form" novalidate><div class="form-field"><label for="nf-date">정기검사 만료일</label><input class="input" id="nf-date" type="date" value="' + esc(v.inspectionDate || '') + '"></div>' +
      '<p class="hint" style="margin-top:10px">승용차 정기검사 주기: 첫 검사는 4년, 이후 2년마다(사업용·노후 차량은 달라질 수 있음). 만료 30일 이내면 주의, 만료 후면 긴급으로 표시됩니다.</p>' +
      '<p class="form-msg" id="form-msg" role="alert"></p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-modal-cancel>취소</button><button type="submit" class="btn btn-primary" id="modal-submit">저장</button></div></form>');
    $('#modal-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var date = $('#nf-date').value;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { $('#form-msg').textContent = '만료일을 입력해 주세요.'; return; }
      v.inspectionDate = date;
      save(); closeModal(); renderAll();
      toast('정기검사 만료일을 저장했습니다');
    });
  }

  function resetItem(key) {
    var v = activeVehicle(); if (!v) return;
    if (key === 'inspection') { openInspectionModal(); return; }
    var spec = specsFor(v.fuel).filter(function (s) { return s.key === key; })[0];
    if (!spec || spec.na) return;
    state.items[v.id] = state.items[v.id] || {};
    state.items[v.id][key] = { odo: v.odo, date: todayISO() };
    save(); renderAll();
    toast(spec.name + ' 교체 완료 · ' + fmt(v.odo) + ' km / ' + todayISO() + ' 기준으로 주기를 리셋했습니다');
  }

  function updateOdo() {
    var v = activeVehicle(); if (!v) return;
    var hint = $('#odo-hint');
    var raw = $('#odo-input').value.trim();
    var n = Number(raw);
    if (raw === '' || !Number.isFinite(n) || n < 0 || n > 2000000) {
      hint.textContent = '주행거리를 0 ~ 2,000,000 km 사이 숫자로 입력해 주세요.';
      hint.classList.add('err'); return;
    }
    var odo = Math.round(n);
    if (odo < v.odo) {
      hint.textContent = '현재 등록된 주행거리(' + fmt(v.odo) + ' km)보다 작습니다. 주행거리는 줄일 수 없어요.';
      hint.classList.add('err'); return;
    }
    if (odo === v.odo) {
      hint.textContent = '이미 최신 주행거리입니다. 숫자를 바꾼 뒤 다시 눌러 주세요.';
      hint.classList.remove('err'); return;
    }
    var diff = odo - v.odo;
    v.odo = odo;
    save(); renderAll();
    var h2 = $('#odo-hint');
    h2.classList.remove('err');
    h2.textContent = '주행거리를 ' + fmt(diff) + ' km 갱신했습니다. 소모품 잔존율을 다시 계산했어요.';
    toast('주행거리 ' + fmt(odo) + ' km로 갱신 · 잔존율 재계산 완료');
  }

  /* =========================================================
     10. 진단 탭 — DTC · 증상
  ========================================================= */
  function renderDtcList() {
    var q = ($('#dtc-filter').value || '').trim().toLowerCase();
    var list = DTCS.filter(function (d) {
      if (!q) return true;
      return d.code.toLowerCase().indexOf(q) >= 0 || d.title.toLowerCase().indexOf(q) >= 0 ||
        (d.en || '').toLowerCase().indexOf(q) >= 0 || d.desc.toLowerCase().indexOf(q) >= 0 ||
        d.causes.join(' ').toLowerCase().indexOf(q) >= 0;
    });
    var ul = $('#dtc-list');
    if (!list.length) {
      ul.innerHTML = '<li class="c-empty">‘' + esc(q) + '’에 맞는 코드가 없습니다. 코드는 P·C·B·U + 4자리(예: P0300)입니다.</li>';
      return;
    }
    ul.innerHTML = list.map(function (d) {
      return '<li><button type="button" data-dtc="' + d.code + '"><span class="c-code">' + d.code + '</span><span class="c-title">' + esc(d.title) + '</span><span class="c-sev ' + d.sev + '" aria-hidden="true"></span></button></li>';
    }).join('');
  }

  function dtcCardHtml(d) {
    var sev = SEV[d.sev];
    var rel = (d.rel || []).filter(function (c) { return DTCS.some(function (x) { return x.code === c; }); });
    return '<article class="dtc-card" data-code="' + d.code + '" data-sev="' + d.sev + '">' +
      '<header><span class="code-badge">' + d.code + '</span>' +
      '<div class="dtc-head-text"><h3>' + esc(d.title) + '</h3><p class="dtc-en">' + esc(d.en || '') + '</p><p class="dtc-meta">' + esc(DTC_SYS[d.code[0]] || '') + ' · ' + d.code[0] + '계통</p></div>' +
      '<span class="sev ' + sev.cls + '">' + sev.ico + ' ' + sev.label + '</span></header>' +
      '<p class="dtc-desc">' + esc(d.desc) + '</p>' +
      '<div class="dtc-sec"><h4>원인 부품 (우선순위)</h4><ol>' + d.causes.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ol></div>' +
      '<div class="dtc-cost"><div><span>국산차 예상 수리비</span><strong>' + d.cost[0] + '~' + d.cost[1] + '만원</strong></div><div><span>수입차 예상 수리비</span><strong>' + d.cost[2] + '~' + d.cost[3] + '만원</strong></div></div>' +
      '<div class="dtc-sec"><h4>자가 체크 포인트</h4><ul>' + d.checks.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul></div>' +
      '<p class="dtc-tip">💡 ' + esc(d.tip) + '</p>' +
      (rel.length ? '<div class="dtc-rel"><span>관련 코드</span>' + rel.map(function (c) { return '<button type="button" class="chip chip-code" data-dtc="' + c + '">' + c + '</button>'; }).join('') + '</div>' : '') +
      '<p class="dtc-note">예상 수리비는 참고 범위이며 차종·지역·부품 등급에 따라 달라집니다.</p>' +
      '</article>';
  }

  function combinedVerdict(found, notFound, bad) {
    var codes = found.map(function (d) { return d.code; });
    var has = function (c) { return codes.indexOf(c) >= 0; };
    var maxSev = found.some(function (d) { return d.sev === 'stop'; }) ? 'stop' : found.some(function (d) { return d.sev === 'check'; }) ? 'check' : 'minor';
    var insights = [];
    if (has('P0300') && codes.some(function (c) { return /^P030[1-4]$/.test(c); })) {
      var cyl = codes.filter(function (c) { return /^P030[1-4]$/.test(c); }).map(function (c) { return c.slice(-1); });
      insights.push('P0300(임의 실화)과 P030' + cyl[0] + '가 함께 있습니다 → 실린더 ' + cyl.join('·') + '번의 점화코일·플러그·인젝터를 우선 점검하세요.');
    }
    if (has('P0171') && has('P0174')) insights.push('양쪽 뱅크가 모두 희박합니다 → MAF 센서 오염이나 공통 흡기 누설을 먼저 확인하세요.');
    if ((has('P0171') || has('P0174')) && (has('P0420') || has('P0430'))) insights.push('연료 희박과 촉매 효율 저하가 함께 있습니다 → 촉매를 교체하기 전에 흡기 누설·MAF·연료압력부터 잡아야 재발을 막습니다.');
    if (has('P0420') && has('P0430')) insights.push('양쪽 촉매 효율 저하 → 촉매 두 개가 동시에 고장 나기보다 배기 누설·연료계 등 공통 원인을 먼저 확인하세요.');
    if (has('P0441') || has('P0442') || has('P0455')) insights.push('EVAP(증발가스) 계통 코드가 있습니다 → 가스캡을 ‘딸깍’ 소리 나게 다시 조인 뒤 재발 여부를 확인하세요.');
    if (has('P0700')) insights.push('P0700은 TCM이 고장을 알리는 신호입니다 → P07xx 세부 코드를 함께 읽어야 원인을 알 수 있습니다.');
    if (has('U0100') && has('P0606')) insights.push('ECM 통신 두절과 내부 오류가 함께 있습니다 → ECM 교체 전에 배터리·접지·커넥터부터 점검하세요.');
    if (has('U0100') || has('U0101') || has('U0121') || has('U0155') || has('U0073') || has('U0001')) insights.push('CAN 통신 계통 코드가 포함되어 있습니다 → 배터리 전압·접지와 최근 전장(블랙박스·오디오) 작업을 확인하세요.');
    if (has('P0128') && (has('P0117') || has('P0116'))) insights.push('냉각수 온도 관련 코드가 겹칩니다 → 냉각수 레벨과 서모스탯을 먼저 점검하세요.');
    if (has('P2002') && has('P2463')) insights.push('DPF 효율 저하와 매연 축적이 함께 있습니다 → 강제 재생 또는 DPF 클리닝이 필요할 수 있습니다.');
    if (!insights.length) insights.push(codes.length + '개 코드가 함께 감지되었습니다 → 발생 순서와 상호 연관성을 정비소에서 함께 확인하세요.');
    if (bad.length) insights.push('형식이 맞지 않는 입력: ' + bad.join(', ') + ' (P·C·B·U + 4자리)');
    if (notFound.length) insights.push('내장 목록에 없는 코드: ' + notFound.join(', ') + ' — 제조사 전용 코드일 수 있습니다.');
    var sev = SEV[maxSev];
    return '<div class="ai-verdict" data-max-sev="' + maxSev + '"><h3>🤖 AI 종합 판독 <span class="sev ' + sev.cls + '">' + sev.ico + ' ' + sev.label + '</span></h3>' +
      '<ul>' + insights.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div>';
  }

  function analyzeDtc(raw) {
    var box = $('#dtc-result');
    var tokens = String(raw || '').toUpperCase().split(/[\s,;/|]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    var uniq = [];
    tokens.forEach(function (t) { if (uniq.indexOf(t) < 0) uniq.push(t); });
    if (!uniq.length) {
      box.innerHTML = '<div class="result-empty"><span class="big" aria-hidden="true">⌨️</span><strong>코드를 입력해 주세요.</strong><span>예: P0300 또는 P0300, P0420 (여러 개는 쉼표로 구분)</span></div>';
      return;
    }
    var validRe = /^[PCBU][0-9A-F]{4}$/;
    var bad = uniq.filter(function (t) { return !validRe.test(t); });
    var codes = uniq.filter(function (t) { return validRe.test(t); });
    var found = codes.map(function (c) { return DTCS.filter(function (d) { return d.code === c; })[0]; }).filter(Boolean);
    var notFound = codes.filter(function (c) { return !DTCS.some(function (d) { return d.code === c; }); });
    if (!found.length) {
      box.innerHTML = '<div class="result-empty"><span class="big" aria-hidden="true">🤔</span><strong>' + esc(uniq.join(', ')) + '</strong><span>' +
        (bad.length ? '코드 형식을 확인해 주세요. OBD-II 코드는 P·C·B·U로 시작하는 5자리(예: P0300)입니다.' : '내장 목록에 없는 코드입니다. 제조사 전용 코드일 수 있으니 정비소 스캐너 설명을 확인하세요.') + '</span></div>';
      return;
    }
    var html = '<div class="dtc-cards">';
    if (found.length > 1 || notFound.length || bad.length) html += combinedVerdict(found, notFound, bad);
    html += found.map(dtcCardHtml).join('');
    html += '</div>';
    box.innerHTML = html;
  }

  function renderQuickChips() {
    var quick = ['P0300', 'P0420', 'P0171', 'P0128', 'C0035', 'U0100'];
    $('#dtc-quick').innerHTML = quick.map(function (c) {
      return '<button type="button" class="chip chip-code" data-dtc="' + c + '">' + c + '</button>';
    }).join('');
    $('#dtc-count').textContent = DTCS.length;
  }

  function renderSymptomChips() {
    $('#symptom-chips').innerHTML = SYMPTOMS.map(function (s) {
      return '<button type="button" class="chip" data-symptom="' + s.id + '" aria-pressed="false">' + esc(s.label) + '</button>';
    }).join('');
  }

  function symptomCardHtml(s) {
    var sev = SEV[s.sev];
    return '<article class="sym-card" data-symptom-card="' + s.id + '">' +
      '<header><h3>' + esc(s.label) + '</h3><span class="sev ' + sev.cls + '">' + sev.ico + ' ' + sev.label + '</span></header>' +
      '<div class="sym-grid">' +
      '<div class="dtc-sec" style="margin-top:0"><h4>의심 부품 TOP 3</h4><div class="suspects">' +
      s.suspects.slice(0, 3).map(function (x, i) {
        return '<div class="suspect"><span class="rank">' + (i + 1) + '</span><div><div class="s-name"><span>' + esc(x.name) + '</span><em>' + x.pct + '%</em></div>' +
          '<div class="s-bar"><i style="width:' + x.pct + '%"></i></div><p>' + esc(x.why) + '</p></div></div>';
      }).join('') +
      '</div></div>' +
      '<div class="ask-box"><h4>정비소에서 이렇게 물어보세요</h4><ul>' + s.ask.map(function (q) { return '<li>' + esc(q) + '</li>'; }).join('') + '</ul>' +
      '<div class="ask-actions"><button type="button" class="btn-mini accent" data-copy-ask="' + s.id + '">질문 멘트 복사</button></div></div>' +
      '</div>' +
      '<p class="sym-now ' + s.sev + '"><strong>지금 할 일</strong> · ' + esc(s.now) + '</p>' +
      (s.codes && s.codes.length ? '<div class="dtc-rel"><span>관련 고장코드</span>' + s.codes.map(function (c) { return '<button type="button" class="chip chip-code" data-dtc="' + c + '">' + c + '</button>'; }).join('') + '</div>' : '') +
      '</article>';
  }

  function selectSymptom(id) {
    var s = SYMPTOMS.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    $$('#symptom-chips .chip').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-symptom') === id ? 'true' : 'false'); });
    $('#symptom-result').innerHTML = symptomCardHtml(s);
  }

  function copyText(text) {
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        return ok;
      } catch (e) { return false; }
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(fallback);
    }
    return Promise.resolve(fallback());
  }

  /* =========================================================
     11. 정비 장부 — KPI · 차트 · 테이블
  ========================================================= */
  var PALETTE = ['#60A5FA', '#34D399', '#FBBF24', '#F87171', '#A78BFA', '#22D3EE', '#FB923C', '#F472B6', '#4ADE80', '#94A3B8'];

  function itemNameOf(key, specs) {
    if (key === 'other') return '기타 정비';
    var sp = specs.filter(function (s) { return s.key === key; })[0];
    return sp ? sp.name : key;
  }

  function renderMonthChart(logs) {
    var now = new Date();
    var months = [];
    for (var i = 5; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ key: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'), label: (d.getMonth() + 1) + '월' });
    }
    var totals = months.map(function (m) {
      return logs.filter(function (l) { return l.date.slice(0, 7) === m.key; }).reduce(function (s, l) { return s + (l.parts || 0) + (l.labor || 0); }, 0);
    });
    var max = Math.max.apply(null, totals.concat([1]));
    var W = 360, H = 190, padL = 10, padR = 10, padT = 22, padB = 28;
    var bw = (W - padL - padR) / months.length;
    var barW = Math.min(34, bw * 0.52);
    var bars = '';
    months.forEach(function (m, i) {
      var val = totals[i];
      var h = Math.round((val / max) * (H - padT - padB));
      var x = padL + i * bw + (bw - barW) / 2;
      var y = H - padB - h;
      bars += '<rect x="' + x.toFixed(1) + '" y="' + y + '" width="' + barW.toFixed(1) + '" height="' + Math.max(h, val > 0 ? 2 : 1) + '" rx="4" fill="' + (val > 0 ? 'url(#barGrad)' : '#1E2F52') + '"><title>' + m.label + ' ' + fmt(val) + '원</title></rect>';
      if (val > 0) bars += '<text x="' + (x + barW / 2).toFixed(1) + '" y="' + (y - 6) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#BFDBFE">' + compactWon(val) + '</text>';
      bars += '<text x="' + (padL + i * bw + bw / 2).toFixed(1) + '" y="' + (H - 9) + '" text-anchor="middle" font-size="11" fill="#8FA2BF">' + m.label + '</text>';
    });
    var total6 = totals.reduce(function (a, b) { return a + b; }, 0);
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="최근 6개월 월별 정비비 막대 차트, 합계 ' + fmt(total6) + '원"><title>최근 6개월 월별 정비비</title>' +
      '<defs><linearGradient id="barGrad" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#1D4ED8"/><stop offset="1" stop-color="#60A5FA"/></linearGradient></defs>' +
      '<line x1="' + padL + '" y1="' + (H - padB) + '" x2="' + (W - padR) + '" y2="' + (H - padB) + '" stroke="rgba(148,163,184,.3)" stroke-width="1"/>' + bars + '</svg>';
  }

  function renderCategoryChart(logs, specs) {
    var totals = {};
    logs.forEach(function (l) {
      var amt = (l.parts || 0) + (l.labor || 0);
      var keys = (l.items && l.items.length) ? l.items : ['other'];
      var per = amt / keys.length;
      keys.forEach(function (k) { totals[k] = (totals[k] || 0) + per; });
    });
    var entries = Object.keys(totals).map(function (k) { return [k, totals[k]]; }).filter(function (e) { return e[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
    var sum = entries.reduce(function (s, e) { return s + e[1]; }, 0);
    if (!sum) return '<div class="result-empty" style="padding:26px 8px"><span>정비 기록을 추가하면 항목별 비중이 표시됩니다.</span></div>';
    var r = 54, C = 2 * Math.PI * r, cx = 78, cy = 78;
    var offset = 0, arcs = '';
    entries.forEach(function (e, i) {
      var frac = e[1] / sum, len = frac * C;
      arcs += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + PALETTE[i % PALETTE.length] + '" stroke-width="20" stroke-dasharray="' + len.toFixed(2) + ' ' + (C - len).toFixed(2) + '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cy + ')"><title>' + esc(itemNameOf(e[0], specs)) + ' ' + fmt(Math.round(e[1])) + '원 (' + Math.round(frac * 100) + '%)</title></circle>';
      offset += len;
    });
    var legend = entries.map(function (e, i) {
      return '<div class="legend-row"><i style="background:' + PALETTE[i % PALETTE.length] + '"></i><span>' + esc(itemNameOf(e[0], specs)) + '</span><b>' + Math.round(e[1] / sum * 100) + '% · ' + shortWon(Math.round(e[1])) + '</b></div>';
    }).join('');
    return '<div style="display:flex; align-items:center; gap:14px; flex-wrap:wrap">' +
      '<svg viewBox="0 0 156 156" style="width:148px; max-width:44%; flex:0 0 auto" role="img" aria-label="항목별 정비비 도넛 차트, 총 ' + fmt(Math.round(sum)) + '원"><title>항목별 정비비</title>' + arcs +
      '<text x="' + cx + '" y="' + (cy - 1) + '" text-anchor="middle" font-size="15" font-weight="800" fill="#E8EEF8">' + compactWon(Math.round(sum)) + '</text>' +
      '<text x="' + cx + '" y="' + (cy + 14) + '" text-anchor="middle" font-size="9.5" fill="#8FA2BF">총 정비비</text></svg>' +
      '<div class="chart-legend" style="flex:1; min-width:150px">' + legend + '</div></div>';
  }

  function renderLogbook() {
    var v = activeVehicle();
    var specs = v ? specsFor(v.fuel) : [];
    var logs = v ? vehicleLogs(v).slice() : [];
    logs.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });

    var total = 0, totalParts = 0, totalLabor = 0, yearTotal = 0, monthTotal = 0;
    var today = todayISO();
    var yearAgo = addDays(today, -365);
    var ym = today.slice(0, 7);
    logs.forEach(function (l) {
      var t = (l.parts || 0) + (l.labor || 0);
      total += t; totalParts += (l.parts || 0); totalLabor += (l.labor || 0);
      if (l.date >= yearAgo) yearTotal += t;
      if (l.date.slice(0, 7) === ym) monthTotal += t;
    });
    $('#log-total').textContent = shortWon(total);
    $('#log-total-sub').textContent = '부품 ' + shortWon(totalParts) + ' · 공임 ' + shortWon(totalLabor);
    $('#log-year').textContent = shortWon(yearTotal);
    $('#log-year-sub').textContent = '최근 12개월';
    $('#log-month').textContent = shortWon(monthTotal);
    $('#log-month-sub').textContent = ym.replace('-', '년 ') + '월';
    $('#log-count').textContent = logs.length + '건';
    $('#log-count-sub').textContent = logs.length ? ('평균 ' + shortWon(total / logs.length)) : '기록 없음';

    var rows = logs.map(function (l) {
      var t = (l.parts || 0) + (l.labor || 0);
      var tags = (l.items || []).map(function (k) {
        var isReset = specs.some(function (s) { return s.key === k && !s.na; });
        return '<span class="log-tag' + (isReset ? ' reset' : '') + '">' + esc(itemNameOf(k, specs)) + '</span>';
      }).join('');
      return '<tr data-log-id="' + esc(l.id) + '">' +
        '<td data-label="정비일">' + esc(l.date) + '</td>' +
        '<td data-label="주행거리" class="num">' + fmt(l.odo) + ' km</td>' +
        '<td data-label="정비소">' + esc(l.shop || '—') + '</td>' +
        '<td data-label="작업 항목"><div class="item-tags">' + (tags || '<span class="log-tag">기록 없음</span>') + '</div></td>' +
        '<td data-label="부품비" class="num">' + fmt(l.parts || 0) + '원</td>' +
        '<td data-label="공임비" class="num">' + fmt(l.labor || 0) + '원</td>' +
        '<td data-label="합계" class="num total">' + fmt(t) + '원</td>' +
        '<td data-label="메모" class="memo">' + esc(l.memo || '—') + '</td>' +
        '<td data-label="관리"><div class="log-row-actions"><button type="button" class="btn-mini" data-edit-log="' + esc(l.id) + '">수정</button><button type="button" class="btn-mini" data-del-log="' + esc(l.id) + '">삭제</button></div></td>' +
        '</tr>';
    }).join('');
    $('#log-tbody').innerHTML = rows;
    $('#log-table').style.display = logs.length ? '' : 'none';
    $('#log-empty').hidden = logs.length > 0;

    $('#chart-month').innerHTML = renderMonthChart(logs);
    $('#chart-category').innerHTML = renderCategoryChart(logs, specs);
  }

  function openLogModal(log) {
    var v = activeVehicle();
    if (!v) { toast('먼저 차량을 등록해 주세요', true); return; }
    var l = log || null;
    var specs = specsFor(v.fuel).filter(function (s) { return s.key !== 'inspection'; });
    var chips = specs.map(function (s) {
      var on = l && l.items.indexOf(s.key) >= 0;
      return '<label class="check-chip"><input type="checkbox" name="lf-items" value="' + s.key + '"' + (on ? ' checked' : '') + (s.na ? ' disabled' : '') + '><span>' + esc(s.name) + (s.na ? ' (해당 없음)' : '') + '</span></label>';
    }).join('') + '<label class="check-chip"><input type="checkbox" name="lf-items" value="other"' + (l && l.items.indexOf('other') >= 0 ? ' checked' : '') + '><span>기타 정비</span></label>';

    openModal(l ? '정비 기록 수정' : '정비 기록 추가',
      '<form id="modal-form" novalidate><div class="form-grid">' +
      '<div class="form-field"><label for="lf-date">정비일 *</label><input class="input" id="lf-date" type="date" value="' + (l ? l.date : todayISO()) + '" max="' + todayISO() + '"></div>' +
      '<div class="form-field"><label for="lf-odo">주행거리 (km) *</label><input class="input" id="lf-odo" type="number" inputmode="numeric" min="0" max="2000000" value="' + (l ? l.odo : v.odo) + '"></div>' +
      '<div class="form-field full"><label for="lf-shop">정비소명</label><input class="input" id="lf-shop" maxlength="40" placeholder="예: 동네 카센터, 현대 블루핸즈" value="' + esc(l ? l.shop : '') + '"></div>' +
      '<div class="form-field full"><label>작업 항목 <span class="hint">(고르면 그 소모품 주기가 이 기록의 주행거리·날짜로 자동 리셋)</span></label><div class="check-grid" id="lf-items">' + chips + '</div></div>' +
      '<div class="form-field"><label for="lf-parts">부품비 (원)</label><input class="input" id="lf-parts" type="number" inputmode="numeric" min="0" max="100000000" step="1000" value="' + (l ? l.parts : 0) + '"></div>' +
      '<div class="form-field"><label for="lf-labor">공임비 (원)</label><input class="input" id="lf-labor" type="number" inputmode="numeric" min="0" max="100000000" step="1000" value="' + (l ? l.labor : 0) + '"></div>' +
      '<div class="form-field full"><label for="lf-memo">메모</label><input class="input" id="lf-memo" maxlength="120" placeholder="예: 5W-30 합성유, 오일필터 교체" value="' + esc(l ? l.memo : '') + '"></div>' +
      '</div><p class="form-msg" id="form-msg" role="alert"></p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-modal-cancel>취소</button><button type="submit" class="btn btn-primary" id="modal-submit">' + (l ? '저장' : '기록 추가') + '</button></div></form>');

    $('#modal-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var date = $('#lf-date').value;
      var odoRaw = $('#lf-odo').value.trim();
      var odo = Number(odoRaw);
      var shop = $('#lf-shop').value.trim();
      var partsRaw = $('#lf-parts').value.trim();
      var laborRaw = $('#lf-labor').value.trim();
      var parts = Number(partsRaw || 0);
      var labor = Number(laborRaw || 0);
      var memo = $('#lf-memo').value.trim();
      var items = $$('input[name="lf-items"]:checked').map(function (i) { return i.value; });
      var msg = $('#form-msg');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { msg.textContent = '정비일을 입력해 주세요.'; return; }
      if (date > todayISO()) { msg.textContent = '미래 날짜는 입력할 수 없습니다.'; return; }
      if (odoRaw === '' || !Number.isFinite(odo) || odo < 0 || odo > 2000000) { msg.textContent = '주행거리를 0 ~ 2,000,000 km 사이로 입력해 주세요.'; return; }
      if (!Number.isFinite(parts) || parts < 0 || parts > 100000000) { msg.textContent = '부품비를 0 이상 숫자로 입력해 주세요.'; return; }
      if (!Number.isFinite(labor) || labor < 0 || labor > 100000000) { msg.textContent = '공임비를 0 이상 숫자로 입력해 주세요.'; return; }
      if (!items.length) { msg.textContent = '작업 항목을 하나 이상 골라 주세요. (해당 없으면 ‘기타 정비’)'; return; }

      var target = l;
      if (target) {
        target.date = date; target.odo = Math.round(odo); target.shop = shop; target.items = items;
        target.parts = Math.round(parts); target.labor = Math.round(labor); target.memo = memo;
      } else {
        target = { id: 'l' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36), vehicleId: v.id, date: date, odo: Math.round(odo), shop: shop, items: items, parts: Math.round(parts), labor: Math.round(labor), memo: memo };
        state.logs.push(target);
      }

      // 소모품 주기 원클릭 자동 리셋
      var resetNames = [];
      state.items[v.id] = state.items[v.id] || {};
      items.forEach(function (k) {
        if (k === 'other') return;
        var sp = specsFor(v.fuel).filter(function (s) { return s.key === k; })[0];
        if (!sp || sp.na) return;
        var cur = state.items[v.id][k];
        if (!cur || date >= cur.date) {
          state.items[v.id][k] = { odo: Math.round(odo), date: date };
          resetNames.push(sp.name);
        }
      });
      if (Math.round(odo) > v.odo) v.odo = Math.round(odo);

      save(); closeModal(); renderAll();
      toast(resetNames.length ? ('정비 기록 저장 · ' + resetNames.join(', ') + ' 주기를 자동 리셋했습니다') : '정비 기록을 저장했습니다');
    });
  }

  function openConfirm(title, message, okLabel, onOk) {
    openModal(title, '<p style="font-size:14px;color:var(--ink-2);line-height:1.65">' + message + '</p>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-modal-cancel>취소</button><button type="button" class="btn btn-danger" id="modal-submit">' + esc(okLabel) + '</button></div>');
    $('#modal-submit').addEventListener('click', function () { closeModal(); onOk(); });
  }

  /* =========================================================
     12. 내보내기 — CSV · JSON · 인쇄
  ========================================================= */
  function downloadBlob(content, filename, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1000);
  }

  function csvCell(s) {
    var t = String(s == null ? '' : s);
    return /[",\r\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }

  function exportCsv() {
    var v = activeVehicle();
    if (!v) { toast('차량을 먼저 등록해 주세요', true); return; }
    var specs = specsFor(v.fuel);
    var logs = vehicleLogs(v).slice().sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    var header = ['정비일', '주행거리(km)', '정비소', '작업항목', '부품비(원)', '공임비(원)', '합계(원)', '메모'];
    var rows = logs.map(function (l) {
      return [l.date, l.odo, l.shop || '', (l.items || []).map(function (k) { return itemNameOf(k, specs); }).join(' / '), l.parts || 0, l.labor || 0, (l.parts || 0) + (l.labor || 0), l.memo || ''];
    });
    var csv = '\ufeff' + [header].concat(rows).map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
    downloadBlob(csv, '정비이력_' + safeFile(v.name) + '_' + todayISO() + '.csv', 'text/csv;charset=utf-8');
    toast('CSV 파일을 내려받았습니다 (' + logs.length + '건)');
  }

  function exportJson() {
    var data = { app: 'AutoCare AI', version: 1, exportedAt: new Date().toISOString(), state: state };
    downloadBlob(JSON.stringify(data, null, 2), 'AutoCareAI_백업_' + todayISO() + '.json', 'application/json');
    toast('JSON 백업 파일을 내려받았습니다');
  }

  function restoreFromText(text) {
    var msg = $('#backup-msg');
    try {
      var parsed = JSON.parse(String(text || ''));
      var st = parsed && parsed.state ? parsed.state : parsed;
      if (!st || !Array.isArray(st.vehicles) || !st.items || typeof st.items !== 'object' || !Array.isArray(st.logs)) throw new Error('bad shape');
      state = normalizeState(st);
      save(); renderAll();
      msg.style.color = 'var(--good-ink)';
      msg.textContent = '백업을 복원했습니다 · 차량 ' + state.vehicles.length + '대 · 정비 기록 ' + state.logs.length + '건';
      toast('백업을 복원했습니다');
      return true;
    } catch (e) {
      msg.style.color = 'var(--urgent-ink)';
      msg.textContent = '백업 파일을 읽을 수 없습니다. 이 앱에서 내보낸 JSON인지 확인해 주세요. (기존 기록은 그대로입니다)';
      toast('백업 복원 실패 — 기존 기록은 그대로입니다', true);
      return false;
    }
  }

  function buildPrintSheet() {
    var v = activeVehicle();
    var sheet = $('#print-sheet');
    if (!v) {
      sheet.innerHTML = '<h1>자동차 정비 이력서</h1><p class="ps-sub">등록된 차량이 없습니다.</p>';
      return;
    }
    var specs = specsFor(v.fuel);
    var logs = vehicleLogs(v).slice().sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
    var totalParts = 0, totalLabor = 0;
    var rows = logs.map(function (l) {
      totalParts += (l.parts || 0); totalLabor += (l.labor || 0);
      return '<tr><td>' + esc(l.date) + '</td><td class="ps-num">' + fmt(l.odo) + ' km</td><td>' + esc(l.shop || '-') + '</td><td>' + esc((l.items || []).map(function (k) { return itemNameOf(k, specs); }).join(', ') || '-') + '</td>' +
        '<td class="ps-num">' + fmt(l.parts || 0) + '</td><td class="ps-num">' + fmt(l.labor || 0) + '</td><td class="ps-num">' + fmt((l.parts || 0) + (l.labor || 0)) + '</td><td>' + esc(l.memo || '') + '</td></tr>';
    }).join('');
    var today = todayISO();
    sheet.innerHTML = '<h1>자동차 정비 이력서</h1>' +
      '<p class="ps-sub">중고차 판매·보증 첨부용 · 출력일 ' + today + ' · AutoCare AI</p>' +
      '<div class="ps-vehicle">' +
      '<div><strong>차량</strong> ' + esc(v.name) + ' (' + esc(v.model || '-') + ')</div><div><strong>연식</strong> ' + v.year + '년</div>' +
      '<div><strong>유종</strong> ' + esc(FUEL_LABEL[v.fuel] || '-') + '</div><div><strong>현재 주행거리</strong> ' + fmt(v.odo) + ' km</div>' +
      '<div><strong>정기검사 만료일</strong> ' + esc(v.inspectionDate || '미등록') + '</div><div><strong>정비 기록</strong> ' + logs.length + '건</div>' +
      '</div>' +
      '<table><thead><tr><th>정비일</th><th>주행거리</th><th>정비소</th><th>작업 항목</th><th>부품비(원)</th><th>공임비(원)</th><th>합계(원)</th><th>메모</th></tr></thead><tbody>' +
      (rows || '<tr><td colspan="8">기록된 정비 내역이 없습니다.</td></tr>') + '</tbody></table>' +
      '<p class="ps-total">부품비 ' + fmt(totalParts) + '원 + 공임비 ' + fmt(totalLabor) + '원 = 총 ' + fmt(totalParts + totalLabor) + '원</p>' +
      '<div class="ps-sign">위 정비 내역은 차량 소유자가 입력한 기록을 그대로 출력한 것입니다.<br>작성일: ' + today + ' &nbsp;&nbsp;&nbsp; 차량 소유자: ________________ (서명)</div>' +
      '<p class="ps-note">※ 본 이력서는 AutoCare AI에 입력된 기록을 바탕으로 출력되었으며, 실제 정비 사실 여부는 정비소 영수증·정비 명세서로 확인하세요.</p>';
  }

  /* =========================================================
     13. 리포트 탭
  ========================================================= */
  function buildInsights(v, h, pred) {
    var out = [];
    h.evals.filter(function (e) { return e.status === 'urgent'; }).forEach(function (e) {
      out.push({ ico: '🔴', text: e.name + ' — ' + e.etaText + (e.key === 'inspection' && v.inspectionDate ? ' (만료일 ' + v.inspectionDate + ')' : '') + '. 지금 정비소에서 확인하세요.' });
    });
    h.evals.filter(function (e) { return e.status === 'warn'; }).forEach(function (e) {
      out.push({ ico: '🟠', text: e.name + ' — ' + e.etaText + '. 다음 정비 때 함께 처리하면 좋습니다.' });
    });
    var ins = h.evals.filter(function (e) { return e.key === 'inspection'; })[0];
    if (ins && ins.days != null && ins.days > 30 && ins.days <= 60) out.push({ ico: '📋', text: '정기검사 ' + ins.etaText + ' — 미리 예약해 두세요.' });
    pred.rows.filter(function (r) { return r.key !== 'inspection'; }).forEach(function (r) {
      out.push({ ico: '💰', text: r.name + ' 교체 예상: ' + r.when + ' · 약 ' + r.cost + '만원.' });
    });
    out.push({ ico: '📈', text: '정비 기록 기준 월평균 주행 약 ' + fmt(pred.monthly) + ' km — 소모품 주기 추정에 반영했습니다.' });
    var logs = vehicleLogs(v);
    if (logs.length) {
      var total = logs.reduce(function (s, l) { return s + (l.parts || 0) + (l.labor || 0); }, 0);
      out.push({ ico: '🧾', text: '누적 정비비 ' + fmt(total) + '원 · 기록 ' + logs.length + '건. 정비 장부의 ‘A4 정비 이력서 인쇄’로 중고차 판매·보증 자료를 만들 수 있습니다.' });
    } else {
      out.push({ ico: '🧾', text: '정비 기록이 아직 없습니다. 정비 장부에 기록을 남기면 비용 추이와 A4 이력서를 만들 수 있습니다.' });
    }
    if (!h.evals.some(function (e) { return e.status === 'urgent'; })) out.push({ ico: '✅', text: '긴급 항목이 없습니다. 지금 주기대로 관리하면 좋습니다.' });
    return out;
  }

  function renderReport() {
    var v = activeVehicle();
    var C = 2 * Math.PI * 72;
    var ring = $('#score-ring-value');
    if (!v) {
      $('#rep-score').textContent = '—';
      $('#rep-grade').textContent = '등록 차량 없음';
      $('#rep-grade-text').textContent = '차량을 등록하면 건강 점수와 3개월 예상 정비비를 계산해 드립니다.';
      ring.setAttribute('stroke-dashoffset', C.toFixed(2));
      $('#rep-urgent').textContent = '—'; $('#rep-warn').textContent = '—'; $('#rep-insp').textContent = '—'; $('#rep-insp-sub').textContent = '—';
      $('#rep-logs').textContent = '—'; $('#rep-logs-sub').textContent = '—';
      $('#pred-wrap').innerHTML = '<p class="hint" style="margin-top:8px">등록된 차량이 없습니다.</p>';
      $('#insight-list').innerHTML = '';
      return;
    }
    var h = computeHealth(v);
    var p = predict3m(v, h.evals);
    var color = h.score >= 75 ? '#34D399' : h.score >= 55 ? '#FBBF24' : '#F87171';
    $('#rep-score').textContent = h.score;
    $('#rep-grade').textContent = h.grade;
    $('#rep-grade-text').textContent = h.grade === '최상' ? '소모품이 모두 양호한 상태입니다. 지금 주기대로 관리하세요.' :
      h.grade === '양호' ? '전반적으로 양호합니다. 주의 항목만 챙기면 됩니다.' :
      h.grade === '주의' ? '곧 갈 때가 온 소모품이 있습니다. 3개월 안에 정비를 계획하세요.' :
      '긴급·주의 항목이 많습니다. 가까운 정비소에서 점검을 받으세요.';
    ring.setAttribute('stroke', color);
    ring.setAttribute('stroke-dashoffset', (C * (1 - h.score / 100)).toFixed(2));

    $('#rep-urgent').textContent = h.urgent;
    $('#rep-warn').textContent = h.warn;
    var ins = h.evals.filter(function (e) { return e.key === 'inspection'; })[0];
    $('#rep-insp').textContent = ins ? ins.etaText : '—';
    $('#rep-insp-sub').textContent = v.inspectionDate ? ('만료일 ' + v.inspectionDate) : '만료일 미등록';
    var logs = vehicleLogs(v);
    var total = logs.reduce(function (s, l) { return s + (l.parts || 0) + (l.labor || 0); }, 0);
    $('#rep-logs').textContent = logs.length + '건';
    $('#rep-logs-sub').textContent = '누적 ' + shortWon(total);

    if (p.rows.length) {
      $('#pred-wrap').innerHTML = '<table class="pred-table"><thead><tr><th>항목</th><th>예상 시점</th><th class="num">예상 비용</th></tr></thead><tbody>' +
        p.rows.map(function (r) { return '<tr><td>' + esc(r.name) + '</td><td>' + esc(r.when) + '</td><td class="num">약 ' + r.cost + '만원</td></tr>'; }).join('') +
        '</tbody></table><div class="pred-total"><span>다음 3개월 예상 정비비 (월평균 ' + fmt(p.monthly) + ' km 기준)</span><strong>' + p.totalMan + '만원</strong></div>';
    } else {
      $('#pred-wrap').innerHTML = '<p class="hint" style="margin-top:8px">3개월 이내에 주기가 도래하는 항목이 없습니다 · 월평균 ' + fmt(p.monthly) + ' km 기준</p>';
    }

    $('#insight-list').innerHTML = buildInsights(v, h, p).map(function (i) {
      return '<li><span class="ico" aria-hidden="true">' + i.ico + '</span><span>' + esc(i.text) + '</span></li>';
    }).join('');
  }

  function renderRefs() {
    $('#refs-papers').innerHTML = PAPERS.map(function (p) {
      return '<article class="ref-card" data-doi="' + p.doi + '">' +
        '<div class="ref-top"><span class="ref-tag">' + p.tag + '</span><span class="hint">' + p.year + '</span></div>' +
        '<h3>' + esc(p.title) + '</h3>' +
        '<p class="ref-authors">' + esc(p.authors) + '</p>' +
        '<p class="ref-journal">' + esc(p.journal) + (p.vol ? ' · ' + esc(p.vol) : '') + '</p>' +
        '<p class="ref-summary">' + esc(p.summary) + '</p>' +
        '<p class="ref-apply">앱 반영: ' + esc(p.applied) + '</p>' +
        '<p class="ref-doi"><a href="https://doi.org/' + p.doi + '" target="_blank" rel="noopener">DOI: ' + p.doi + '</a></p>' +
        '</article>';
    }).join('');
    $('#refs-oem').innerHTML = OEM_CASES.map(function (o) {
      return '<article class="oem-card"><span class="oem-org">' + esc(o.org) + '</span><h3>' + esc(o.name) + '</h3><p>' + esc(o.desc) + '</p><p class="oem-use">이 앱에 반영: ' + esc(o.use) + '</p></article>';
    }).join('');
  }

  /* =========================================================
     14. 전체 렌더 · 이벤트 바인딩 · 시작
  ========================================================= */
  function renderAll() {
    renderVehicleSelect();
    renderOverview();
    renderLogbook();
    renderReport();
  }

  function bindEvents() {
    // 탭
    $$('.tab').forEach(function (b) {
      b.addEventListener('click', function () {
        var t = b.getAttribute('data-tab');
        if (location.hash.slice(1) === t) activateTab(t); else location.hash = t;
      });
    });
    window.addEventListener('hashchange', function () { activateTab(location.hash.slice(1) || 'overview'); });

    // 차량 선택 · 등록 · 수정 · 삭제
    $('#vehicle-select').addEventListener('change', function (e) {
      if (!e.target.value) return;
      state.activeVehicleId = e.target.value;
      save(); renderAll();
    });
    $('#btn-add-vehicle').addEventListener('click', function () { openVehicleModal(null); });
    $('#btn-first-vehicle').addEventListener('click', function () { openVehicleModal(null); });
    $('#btn-edit-vehicle').addEventListener('click', function () { var v = activeVehicle(); if (v) openVehicleModal(v); });
    $('#btn-delete-vehicle').addEventListener('click', function () {
      var v = activeVehicle(); if (!v) return;
      openConfirm('차량 삭제', '‘' + esc(v.name) + '’ 차량과 이 차량의 정비 기록 ' + vehicleLogs(v).length + '건을 모두 삭제할까요? 되돌릴 수 없습니다.', '삭제', function () {
        state.vehicles = state.vehicles.filter(function (x) { return x.id !== v.id; });
        state.logs = state.logs.filter(function (l) { return l.vehicleId !== v.id; });
        delete state.items[v.id];
        state.activeVehicleId = state.vehicles[0] ? state.vehicles[0].id : null;
        save(); renderAll();
        toast('차량을 삭제했습니다');
      });
    });

    // 주행거리 갱신
    $('#btn-update-odo').addEventListener('click', updateOdo);
    $('#odo-input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); updateOdo(); } });

    // 게이지 카드 액션 (위임)
    $('#gauge-grid').addEventListener('click', function (ev) {
      var reset = ev.target.closest ? ev.target.closest('[data-reset-item]') : null;
      if (reset) { resetItem(reset.getAttribute('data-reset-item')); return; }
      var edit = ev.target.closest ? ev.target.closest('[data-edit-item]') : null;
      if (edit) { openItemModal(edit.getAttribute('data-edit-item')); return; }
      var insp = ev.target.closest ? ev.target.closest('[data-insp-edit]') : null;
      if (insp) openInspectionModal();
    });

    // 모달 공통
    $('#modal-close').addEventListener('click', closeModal);
    $('#modal-root').addEventListener('click', function (ev) {
      if (ev.target === $('#modal-root')) closeModal();
      var cancel = ev.target.closest ? ev.target.closest('[data-modal-cancel]') : null;
      if (cancel) closeModal();
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !$('#modal-root').hidden) closeModal(); });

    // DTC
    $('#dtc-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var val = $('#dtc-input').value.trim();
      analyzeDtc(val);
    });
    $('#dtc-filter').addEventListener('input', renderDtcList);
    document.addEventListener('click', function (ev) {
      var el = ev.target.closest ? ev.target.closest('[data-dtc]') : null;
      if (!el) return;
      var code = el.getAttribute('data-dtc');
      $('#dtc-input').value = code;
      analyzeDtc(code);
      if (window.innerWidth <= 760) {
        var res = $('#dtc-result');
        if (res && res.scrollIntoView) res.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    // 증상
    $('#symptom-chips').addEventListener('click', function (ev) {
      var el = ev.target.closest ? ev.target.closest('[data-symptom]') : null;
      if (el) selectSymptom(el.getAttribute('data-symptom'));
    });
    $('#symptom-result').addEventListener('click', function (ev) {
      var el = ev.target.closest ? ev.target.closest('[data-copy-ask]') : null;
      if (!el) return;
      var s = SYMPTOMS.filter(function (x) { return x.id === el.getAttribute('data-copy-ask'); })[0];
      if (!s) return;
      var text = '[' + s.label.replace(/^[^\s]+ /, '') + ']\n' + s.ask.map(function (q, i) { return (i + 1) + '. ' + q; }).join('\n') + '\n— AutoCare AI 증상 진단 기준';
      copyText(text).then(function (ok) { toast(ok ? '정비소 질문 멘트를 복사했습니다' : '복사가 막혀 있습니다. 질문을 길게 눌러 복사해 주세요', !ok); });
    });

    // 정비 장부
    $('#btn-add-log').addEventListener('click', function () { openLogModal(null); });
    $('#btn-csv').addEventListener('click', exportCsv);
    $('#btn-print-sheet').addEventListener('click', function () { buildPrintSheet(); window.print(); });
    window.addEventListener('beforeprint', buildPrintSheet);
    $('#log-tbody').addEventListener('click', function (ev) {
      var edit = ev.target.closest ? ev.target.closest('[data-edit-log]') : null;
      if (edit) {
        var l = state.logs.filter(function (x) { return x.id === edit.getAttribute('data-edit-log'); })[0];
        if (l) openLogModal(l);
        return;
      }
      var del = ev.target.closest ? ev.target.closest('[data-del-log]') : null;
      if (del) {
        var id = del.getAttribute('data-del-log');
        var t = state.logs.filter(function (x) { return x.id === id; })[0];
        if (!t) return;
        openConfirm('정비 기록 삭제', esc(t.date) + ' · ' + esc(t.shop || '정비소 미기재') + ' · ' + fmt((t.parts || 0) + (t.labor || 0)) + '원 기록을 삭제할까요?', '삭제', function () {
          state.logs = state.logs.filter(function (x) { return x.id !== id; });
          save(); renderAll();
          toast('정비 기록을 삭제했습니다');
        });
      }
    });

    // 백업 · 복원 · 초기화
    $('#btn-backup').addEventListener('click', exportJson);
    $('#btn-restore').addEventListener('click', function () { $('#backup-file').click(); });
    $('#backup-file').addEventListener('change', function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () { restoreFromText(reader.result); ev.target.value = ''; };
      reader.onerror = function () { toast('파일을 읽지 못했습니다', true); ev.target.value = ''; };
      reader.readAsText(file);
    });
    $('#btn-demo').addEventListener('click', function () {
      state = demoState(); save(); renderAll();
      var msg = $('#backup-msg'); msg.style.color = 'var(--good-ink)';
      msg.textContent = '예시 데이터로 되돌렸습니다 · 차량 2대 · 정비 기록 11건';
      toast('예시 데이터로 복원했습니다');
    });
    $('#btn-clear').addEventListener('click', function () {
      openConfirm('전체 초기화', '모든 차량·정비 기록·소모품 기준을 삭제하고 빈 상태로 되돌립니다. 계속할까요?', '전체 초기화', function () {
        state = { v: 1, vehicles: [], items: {}, logs: [], activeVehicleId: null, updatedAt: null };
        save(); renderAll();
        toast('모든 기록을 초기화했습니다');
      });
    });
  }

  function init() {
    state = loadState();
    renderRefs();
    renderQuickChips();
    renderSymptomChips();
    renderDtcList();
    bindEvents();
    renderAll();
    activateTab(location.hash.slice(1) || 'overview', { scroll: false });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
