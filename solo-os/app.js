/* 솔로프리너 통합 업무 OS (Solo OS) — app.js
   데이터: 브라우저 localStorage (SoloOSStore 어댑터로 분리)
   서버 없음, API 키 없음, 개인정보 없음(예시 데이터는 일반 샘플) */
(function () {
  'use strict';

  /* ─────────────── 상수 ─────────────── */
  var YEAR = 2027;
  var CATEGORIES = ['현장 · 시공', '유통 · 바이오', '코칭 · 교육', '앱 · 수익화', '콘텐츠 발행', '공통 · 운영'];
  var VIEW_CATS = CATEGORIES.slice(0, 5);
  var VIEWS = ['전체'].concat(VIEW_CATS);
  var TYPES = ['일정', '콘텐츠', '정산'];
  var STATUSES = ['대기', '진행', '완료'];
  var PROJECT_STATUSES = ['대기', '진행 중', '완료'];
  var RES_KINDS = ['메모', '템플릿', '링크'];
  var STORE_KEY = 'solo-os:v1';

  var SECTIONS = {
    dashboard: '통합 대시보드',
    goals: '2027 목표 & 정산',
    projects: '프로젝트 리스트',
    tools: '만들기 & 도구함',
    routines: '반복 루틴 & AI 자동화',
    resources: '자료 · 읽을 거리',
    calendar: '통합 캘린더'
  };

  var AREAS = [
    { name: '현장 · 시공', desc: '견적 · 시공 · 정산', status: '진행 중', next: '베란다 결로 견적서 3일 안에 발송' },
    { name: '유통 · 바이오', desc: '거래처 · 영업 · 인증', status: '진행 중', next: '거래처 샘플 발송 후 도착 확인' },
    { name: '코칭 · 교육', desc: '상담 · 수업 · 관리', status: '진행 중', next: '이번 달 상담 일정 확정' },
    { name: '앱 · 수익화', desc: '개발 · 심사 · 광고', status: '진행 중', next: '앱 다음 버전 검수 항목 점검' },
    { name: '콘텐츠 발행', desc: '스레드 · 틱톡 · 인스타 · 쇼츠', status: '대기', next: '이번 주 쇼츠 3편 예약' },
    { name: '공통 · 운영', desc: '정산 · 백업 · 관리', status: '대기', next: '월 고정비와 정산표 정리' }
  ];

  var DEFAULT_ROUTINES = [
    { id: 'r-d1', period: 'daily', title: '오늘 일정·미정산 확인', ai: false },
    { id: 'r-d2', period: 'daily', title: '콘텐츠 1건 초안 쓰기', ai: true },
    { id: 'r-d3', period: 'daily', title: '고객·거래처 응답 정리', ai: false },
    { id: 'r-d4', period: 'daily', title: '내일 일정 확인', ai: false },
    { id: 'r-w1', period: 'weekly', title: '주간 회고 쓰기', ai: true },
    { id: 'r-w2', period: 'weekly', title: '미수금 리마인드 보내기', ai: true },
    { id: 'r-w3', period: 'weekly', title: '다음 주 콘텐츠 3개 예약', ai: false },
    { id: 'r-w4', period: 'weekly', title: '프로젝트 다음 액션 갱신', ai: false },
    { id: 'r-m1', period: 'monthly', title: '월별 목표·정산 점검', ai: false },
    { id: 'r-m2', period: 'monthly', title: 'JSON 백업 내보내기', ai: false },
    { id: 'r-m3', period: 'monthly', title: '지난달 정산 마감', ai: true }
  ];

  var PROMPTS = [
    {
      id: 'p1',
      title: '견적 안내 문자',
      desc: '현장 방문 뒤 고객에게 보낼 견적 문자 초안',
      text: '현장 방문 후 고객에게 보낼 견적 안내 문자를 정중하고 짧게 써 줘.\n\n현장·작업 내용: [현장과 작업]\n작업 범위: [범위]\n금액: [금액]원 (부가세 포함/별도)\n시공 예정일: [날짜]\n견적 유효기간: 7일\n\n조건: 인사 → 작업 범위 → 금액 → 일정 → 회신 요청 순서로 5문장 이내. 모르는 내용은 지어내지 말고 [확인 필요]로 남겨 줘.'
    },
    {
      id: 'p2',
      title: '정산 리마인드',
      desc: '거래처에 보낼 정산·입금 안내 메시지',
      text: '거래처에 보낼 정산 리마인드 메시지를 써 줘.\n\n거래처: [거래처명]\n건: [프로젝트·납품명]\n금액: [금액]원\n정산 기한: [날짜]\n\n조건: 정중하지만 기한이 분명하게 3문장 이내. 입금 계좌는 본문에 쓰지 말고 "계좌는 별도 안내드립니다"로 표시. 확인 부탁 문장으로 끝내 줘.'
    },
    {
      id: 'p3',
      title: '콘텐츠 초안',
      desc: '스레드·인스타에 올릴 글 1편 초안',
      text: '주제 [주제]로 스레드·인스타그램에 올릴 글 1편을 써 줘.\n\n조건: 첫 문장은 눈에 띄는 한 문장. 전체 5~7문장, 문단마다 줄바꿈. 실제 경험에서 나온 구체적인 예시 1개 포함. 과장·보장 표현 금지. 마지막에 댓글을 부르는 질문 1개.'
    },
    {
      id: 'p4',
      title: '주간 회고',
      desc: '한 주 기록을 정리해 다음 주 행동 3개까지',
      text: '아래 이번 주 기록으로 주간 회고를 써 줘.\n\n완료한 일: [목록]\n못 한 일: [목록]\n매출·정산: [금액]\n배운 점·메모: [메모]\n\n형식: 잘한 점 1개 / 아쉬운 점 1개 / 다음 주에 바꿀 행동 3개(각 한 문장). 번호는 붙이지 말고 짧게. 기록에 없는 내용은 추측하지 말아 줘.'
    },
    {
      id: 'p5',
      title: '회의·통화 요약',
      desc: '통화·미팅 메모를 결정·다음 액션으로 정리',
      text: '아래 통화·회의 메모를 요약해 줘.\n\n메모: [붙여넣기]\n\n형식: 한 줄 요약 / 결정된 것 / 확인할 것 / 다음 액션(담당·기한). 메모에 없는 내용은 추측하지 말고 "언급 없음"으로 표시해 줘.'
    }
  ];

  var SAMPLE_SPEC = [
    { off: 0, time: '09:00', cat: 0, type: '일정', title: '베란다 결로 현장 견적 방문', amount: 0, status: '진행', settled: false, memo: '실측 후 3일 안에 견적서 보내기' },
    { off: 0, time: '14:00', cat: 3, type: '일정', title: '앱 v1.1 검수 항목 점검', amount: 0, status: '대기', settled: false, memo: '' },
    { off: 0, time: '18:00', cat: 4, type: '콘텐츠', title: '쇼츠 15초 초안 예약 발행', amount: 0, status: '대기', settled: false, memo: '' },
    { off: 1, time: '10:30', cat: 1, type: '일정', title: '거래처 샘플 발송 확인', amount: 0, status: '대기', settled: false, memo: '' },
    { off: 1, time: '15:00', cat: 2, type: '일정', title: '학부모 상담 1회차', amount: 120000, status: '완료', settled: false, memo: '상담 후 다음 단계 안내' },
    { off: 1, time: '20:00', cat: 4, type: '콘텐츠', title: '인스타 카드뉴스 6장 예약', amount: 0, status: '대기', settled: false, memo: '' },
    { off: 2, time: '11:00', cat: 0, type: '일정', title: '곰팡이 제거 시공 1일차', amount: 850000, status: '진행', settled: false, memo: '보양·약제 준비' },
    { off: 2, time: '16:00', cat: 3, type: '일정', title: '광고 게재 위치 점검', amount: 0, status: '대기', settled: false, memo: '' },
    { off: 3, time: '10:00', cat: 2, type: '일정', title: '입시 상담 2회차', amount: 150000, status: '완료', settled: true, memo: '' },
    { off: 3, time: '13:30', cat: 5, type: '정산', title: '1월 고정비 정리', amount: 0, status: '대기', settled: false, memo: '' },
    { off: 5, time: '09:30', cat: 1, type: '일정', title: '동물병원 데모 미팅', amount: 0, status: '대기', settled: false, memo: '' },
    { off: 5, time: '15:00', cat: 4, type: '콘텐츠', title: '스레드 글 3편 초안', amount: 0, status: '대기', settled: false, memo: '' },
    { off: 5, time: '17:00', cat: 0, type: '정산', title: '하수구 클리닝 견적 회신', amount: 420000, status: '대기', settled: false, memo: '' },
    { off: 7, time: '10:00', cat: 0, type: '일정', title: '욕실 줄눈 시공 2일차', amount: 650000, status: '대기', settled: false, memo: '' },
    { off: 9, time: '14:00', cat: 1, type: '정산', title: '체온 칩 납품 정산', amount: 1200000, status: '완료', settled: true, memo: '' },
    { off: 11, time: '11:00', cat: 3, type: '일정', title: '앱 아이콘·스크린샷 교체', amount: 0, status: '대기', settled: false, memo: '' },
    { off: 13, time: '16:00', cat: 2, type: '일정', title: '모의고사 결과 피드백', amount: 100000, status: '진행', settled: false, memo: '' },
    { off: 16, time: '19:00', cat: 4, type: '콘텐츠', title: '유튜브 쇼츠 3편 예약', amount: 0, status: '대기', settled: false, memo: '' }
  ];

  var DEFAULT_RESOURCE_SEED = [
    { kind: '템플릿', title: '견적 안내 문자 기본 틀', body: '안녕하세요, [현장] 견적 안내드립니다.\n작업 범위: [범위]\n금액: [금액]원 (부가세 포함/별도)\n시공 예정일: [날짜]\n견적 유효기간: 7일\n\n확인 후 편하실 때 회신 부탁드립니다.' },
    { kind: '메모', title: '정산 체크 3단계', body: '1. 세금계산서·현금영수증 발행 확인\n2. 입금일과 금액 대조\n3. 미수금은 캘린더에서 정산 완료로 표시' },
    { kind: '링크', title: '원본 글 · 솔로프리너는 시스템으로 일해요 (브런치 @hunnnt/122)', body: 'https://brunch.co.kr/@hunnnt/122' }
  ];

  var CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  /* ─────────────── 작은 도우미 ─────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toISO(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function parseISO(s) { var p = String(s).split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function todayDate() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function todayISO() { return toISO(todayDate()); }
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; }
  function yyyymm(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
  function monthLabel(ym) { var p = ym.split('-'); return p[0] + '년 ' + Number(p[1]) + '월'; }
  function weekdayKo(iso) { return ['일', '월', '화', '수', '목', '금', '토'][parseISO(iso).getDay()]; }
  function dateLabel(iso) { var d = parseISO(iso); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + weekdayKo(iso) + '요일'; }
  function weekKey(d) { return toISO(addDays(d, -d.getDay())); }
  function fmtWon(n) { return new Intl.NumberFormat('ko-KR').format(Math.round(Number(n) || 0)) + '원'; }
  function fmtPct(p) { var v = Math.round((Number(p) || 0) * 10) / 10; return String(v); }
  function sumAmount(list) { return list.reduce(function (a, e) { return a + (Number(e.amount) || 0); }, 0); }
  function makeId(prefix) { return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  /* ─────────────── 저장 어댑터: SoloOSStore ───────────────
     지금은 이 브라우저의 localStorage만 씁니다. 서버도 계정도 없어서 0원으로 동작합니다.
     나중에 노션 API·Supabase로 옮길 때는 load()/save() 두 함수의 속만 바꾸면 됩니다.
     비동기로 옮길 때는 두 함수를 async로 바꾸고, 호출부(init/persist)만 await로 받게 고치면
     화면 코드(render*)는 그대로 둘 수 있습니다.
       예) Notion  : databases.query({ database_id })로 일정을 읽고 pages.create/update로 저장
           Supabase: supabase.from('events').select() / upsert() — 일정 9개 필드 그대로
     연결에 필요한 키는 코드에 넣지 말고, 사용자가 입력한 값을 브라우저(또는 서버 세션)에만 둡니다. */
  var SoloOSStore = {
    adapter: 'localStorage',
    key: STORE_KEY,
    load: function () {
      try {
        var raw = window.localStorage.getItem(STORE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    save: function (s) {
      try {
        window.localStorage.setItem(STORE_KEY, JSON.stringify(s));
        return true;
      } catch (e) { return false; }
    },
    clear: function () {
      try { window.localStorage.removeItem(STORE_KEY); } catch (e) {}
    },
    available: function () {
      try {
        var k = 'solo-os:probe';
        window.localStorage.setItem(k, '1');
        window.localStorage.removeItem(k);
        return true;
      } catch (e) { return false; }
    }
  };
  window.SoloOSStore = SoloOSStore;

  /* ─────────────── 상태 만들기·정리 ─────────────── */
  function makeSampleEvents(base) {
    return SAMPLE_SPEC.map(function (s, i) {
      return {
        id: 's-' + (i + 1), title: s.title, date: toISO(addDays(base, s.off)), time: s.time,
        category: CATEGORIES[s.cat], type: s.type, amount: s.amount, status: s.status,
        settled: s.settled, memo: s.memo, sample: true
      };
    });
  }
  function defaultResources() {
    return DEFAULT_RESOURCE_SEED.map(function (r, i) {
      return { id: 'res-' + (i + 1), kind: r.kind, title: r.title, body: r.body };
    });
  }
  function defaultState() {
    return {
      version: 1,
      events: makeSampleEvents(todayDate()),
      goals: { year: YEAR, monthly: Array.apply(null, Array(12)).map(function () { return 3000000; }) },
      projects: AREAS.map(function (a) { return { area: a.name, status: a.status, nextAction: a.next }; }),
      routineChecks: { daily: { key: '', done: [] }, weekly: { key: '', done: [] }, monthly: { key: '', done: [] } },
      resources: defaultResources(),
      ui: { view: '전체', mode: 'month', cursor: yyyymm(todayDate()) }
    };
  }
  function normalizeCheck(c) {
    return { key: c && typeof c.key === 'string' ? c.key : '', done: c && Array.isArray(c.done) ? c.done.filter(function (x) { return typeof x === 'string'; }) : [] };
  }
  function normalizeState(obj) {
    if (!obj || typeof obj !== 'object' || !Array.isArray(obj.events)) return null;
    var events = obj.events.filter(function (e) {
      return e && typeof e === 'object' && typeof e.title === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date || '');
    }).map(function (e) {
      return {
        id: typeof e.id === 'string' && e.id ? e.id : makeId('ev'),
        title: e.title.slice(0, 80),
        date: e.date,
        time: /^\d{2}:\d{2}$/.test(e.time || '') ? e.time : '',
        category: CATEGORIES.indexOf(e.category) >= 0 ? e.category : CATEGORIES[0],
        type: TYPES.indexOf(e.type) >= 0 ? e.type : '일정',
        amount: Math.max(0, Math.round(Number(e.amount) || 0)),
        status: STATUSES.indexOf(e.status) >= 0 ? e.status : '대기',
        settled: !!e.settled,
        memo: typeof e.memo === 'string' ? e.memo.slice(0, 300) : '',
        sample: !!e.sample
      };
    });
    var monthly = [];
    for (var i = 0; i < 12; i++) {
      var raw = obj.goals && Array.isArray(obj.goals.monthly) ? Number(obj.goals.monthly[i]) : NaN;
      monthly.push(isFinite(raw) && raw >= 0 ? Math.round(raw) : 3000000);
    }
    var projects = AREAS.map(function (a) {
      var p = null;
      if (Array.isArray(obj.projects)) {
        for (var j = 0; j < obj.projects.length; j++) {
          if (obj.projects[j] && obj.projects[j].area === a.name) { p = obj.projects[j]; break; }
        }
      }
      return {
        area: a.name,
        status: p && PROJECT_STATUSES.indexOf(p.status) >= 0 ? p.status : a.status,
        nextAction: p && typeof p.nextAction === 'string' ? p.nextAction.slice(0, 160) : a.next
      };
    });
    var rc = obj.routineChecks || {};
    var resources = Array.isArray(obj.resources) ? obj.resources.filter(function (r) {
      return r && typeof r.title === 'string';
    }).map(function (r) {
      return {
        id: typeof r.id === 'string' && r.id ? r.id : makeId('res'),
        kind: RES_KINDS.indexOf(r.kind) >= 0 ? r.kind : '메모',
        title: r.title.slice(0, 80),
        body: typeof r.body === 'string' ? r.body.slice(0, 1000) : ''
      };
    }) : defaultResources();
    var ui = obj.ui || {};
    return {
      version: 1,
      events: events,
      goals: { year: YEAR, monthly: monthly },
      projects: projects,
      routineChecks: { daily: normalizeCheck(rc.daily), weekly: normalizeCheck(rc.weekly), monthly: normalizeCheck(rc.monthly) },
      resources: resources,
      ui: {
        view: VIEWS.indexOf(ui.view) >= 0 ? ui.view : '전체',
        mode: ui.mode === 'list' ? 'list' : 'month',
        cursor: /^\d{4}-\d{2}$/.test(ui.cursor || '') ? ui.cursor : yyyymm(todayDate())
      }
    };
  }

  /* ─────────────── 초기 상태 ─────────────── */
  var stored = SoloOSStore.load();
  var state = normalizeState(stored);
  var storageOk = SoloOSStore.available();
  if (!state) { state = defaultState(); }
  var activeSection = 'dashboard';
  var mqMobile = window.matchMedia ? window.matchMedia('(max-width: 899px)') : { matches: false };

  function setStorageNote(ok) {
    var note = $('#storageNote');
    if (!note) return;
    if (ok) note.textContent = '데이터는 이 브라우저에만 저장됩니다. 며칠에 한 번 JSON 백업을 받아 두세요.';
    else note.textContent = '이 브라우저에는 저장할 수 없어요(시크릿 모드 등). 화면은 쓸 수 있지만 JSON 백업을 꼭 받아 두세요.';
  }
  function persist() {
    var ok = SoloOSStore.save(state);
    if (!ok) { storageOk = false; setStorageNote(false); }
    return ok;
  }

  function ensureRoutineKeys() {
    var t = todayDate();
    var keys = { daily: toISO(t), weekly: weekKey(t), monthly: yyyymm(t) };
    var changed = false;
    Object.keys(keys).forEach(function (p) {
      var rc = state.routineChecks[p];
      if (!rc || rc.key !== keys[p]) { state.routineChecks[p] = { key: keys[p], done: [] }; changed = true; }
    });
    return changed;
  }

  /* ─────────────── 계산 ─────────────── */
  function sortEvents(list) {
    return list.slice().sort(function (a, b) {
      var ka = a.date + ' ' + (a.time || '99:99');
      var kb = b.date + ' ' + (b.time || '99:99');
      return ka < kb ? -1 : ka > kb ? 1 : a.title.localeCompare(b.title);
    });
  }
  function findEvent(id) {
    for (var i = 0; i < state.events.length; i++) { if (state.events[i].id === id) return state.events[i]; }
    return null;
  }
  function unpaidEvents() {
    return sortEvents(state.events.filter(function (e) { return e.amount > 0 && !e.settled; }));
  }
  function monthTotals(ym) {
    var list = state.events.filter(function (e) { return e.date.slice(0, 7) === ym && e.amount > 0; });
    var revenue = sumAmount(list);
    var settled = sumAmount(list.filter(function (e) { return e.settled; }));
    return { revenue: revenue, settled: settled, unpaid: revenue - settled };
  }
  function yearTotals() {
    var out = { annualGoal: 0, revenue: 0, settled: 0, unpaid: 0, monthly: [] };
    for (var i = 0; i < 12; i++) {
      var t = monthTotals(YEAR + '-' + pad2(i + 1));
      out.monthly.push(t);
      out.annualGoal += state.goals.monthly[i] || 0;
      out.revenue += t.revenue;
      out.settled += t.settled;
      out.unpaid += t.unpaid;
    }
    return out;
  }
  function filteredEvents(ym, view) {
    return sortEvents(state.events.filter(function (e) {
      return e.date.slice(0, 7) === ym && (view === '전체' || e.category === view);
    }));
  }
  function eventsOn(iso) {
    return sortEvents(state.events.filter(function (e) { return e.date === iso; }));
  }

  /* ─────────────── 렌더: 머리말 ─────────────── */
  function renderHeaderSub() {
    var t = todayDate();
    var n = eventsOn(toISO(t)).length;
    $('#pageSub').textContent = dateLabel(toISO(t)) + ' · 오늘 일정 ' + n + '개';
  }

  function eventRowHTML(e) {
    var side;
    if (e.amount > 0) {
      side = '<div class="ev-side"><span class="amount">' + fmtWon(e.amount) + '</span>' +
        '<button class="settle-btn' + (e.settled ? ' done' : '') + '" type="button" data-settle="' + esc(e.id) + '" aria-pressed="' + (e.settled ? 'true' : 'false') + '">' +
        (e.settled ? CHECK_SVG + '정산 완료' : '미정산 · 완료로') + '</button></div>';
    } else {
      side = '<div class="ev-side"></div>';
    }
    return '<div class="ev-row" data-id="' + esc(e.id) + '">' +
      '<div class="ev-time">' + (e.time ? esc(e.time) : '시간 미정') + '</div>' +
      '<div class="ev-main">' +
        '<button class="ev-title" type="button" data-edit="' + esc(e.id) + '">' + esc(e.title) + '</button>' +
        '<div class="ev-meta">' +
          '<span class="cat-chip" data-cat="' + esc(e.category) + '">' + esc(e.category) + '</span>' +
          '<span class="type-tag">' + esc(e.type) + '</span>' +
          '<span class="status-badge" data-status="' + esc(e.status) + '">' + esc(e.status) + '</span>' +
        '</div>' +
      '</div>' + side + '</div>';
  }

  /* ─────────────── 렌더: 통합 대시보드 ─────────────── */
  function renderDashboard() {
    var t = todayDate();
    var todayIso = toISO(t);
    var today = eventsOn(todayIso);

    $('#dashTodayCount').textContent = today.length + '개';
    $('#dashToday').innerHTML = today.length
      ? today.map(eventRowHTML).join('')
      : '<div class="empty"><p>오늘 예정된 일정이 없어요. 오늘 할 일을 하나 넣어 두면 여기에 모입니다.</p>' +
        '<button class="btn sm" type="button" data-add-event="dash">오늘 일정 추가</button></div>';

    var unpaid = unpaidEvents();
    var unpaidTotal = sumAmount(unpaid);
    $('#dashUnpaid').textContent = fmtWon(unpaidTotal);
    $('#dashUnpaidSub').textContent = unpaid.length
      ? unpaid.length + '건 · 버튼을 누르면 정산 완료로 바뀝니다'
      : '미정산 항목이 없습니다';
    if (unpaid.length) {
      var shown = unpaid.slice(0, 4);
      var html = shown.map(eventRowHTML).join('');
      if (unpaid.length > shown.length) html += '<p class="muted" style="padding-top:6px">외 ' + (unpaid.length - shown.length) + '건은 캘린더의 미정산 배지에서 볼 수 있어요.</p>';
      $('#dashUnpaidList').innerHTML = html;
    } else {
      $('#dashUnpaidList').innerHTML = '';
    }

    var weekStart = addDays(t, -t.getDay());
    var weekEnd = addDays(weekStart, 6);
    var weekList = sortEvents(state.events.filter(function (e) {
      return e.date >= todayIso && e.date <= toISO(weekEnd);
    }));
    $('#dashWeekRange').textContent = (weekStart.getMonth() + 1) + '월 ' + weekStart.getDate() + '일 ~ ' + (weekEnd.getMonth() + 1) + '월 ' + weekEnd.getDate() + '일';
    $('#dashWeek').innerHTML = weekList.length
      ? weekList.map(eventRowHTML).join('')
      : '<div class="empty"><p>이번 주 남은 마감 일정이 없어요.</p></div>';

    var m = t.getMonth();
    var ym = yyyymm(t);
    var goal = state.goals.monthly[m] || 0;
    var mt = monthTotals(ym);
    var pct = goal > 0 ? (mt.revenue / goal) * 100 : 0;
    $('#dashGoalText').textContent = (m + 1) + '월 목표 ' + fmtWon(goal) + ' · 매출 ' + fmtWon(mt.revenue);
    $('#dashGoalPct').textContent = fmtPct(pct) + '%';
    var w = Math.max(0, Math.min(100, pct));
    $('#dashGoalBar').style.width = w + '%';
    $('#dashGoalBarWrap').setAttribute('aria-valuenow', String(Math.round(w)));
  }

  /* ─────────────── 렌더: 2027 목표 & 정산 ─────────────── */
  function renderGoals() {
    var yt = yearTotals();
    var pct = yt.annualGoal > 0 ? (yt.revenue / yt.annualGoal) * 100 : 0;
    $('#goalAnnual').textContent = fmtWon(yt.annualGoal);
    $('#goalRevenue').textContent = fmtWon(yt.revenue);
    $('#goalSettled').textContent = fmtWon(yt.settled);
    $('#goalUnpaid').textContent = fmtWon(yt.unpaid);
    $('#goalAnnualPct').textContent = fmtPct(pct) + '%';
    var w = Math.max(0, Math.min(100, pct));
    $('#goalAnnualBar').style.width = w + '%';
    $('#goalAnnualBarWrap').setAttribute('aria-valuenow', String(Math.round(w)));

    var html = '';
    for (var i = 0; i < 12; i++) {
      var t = yt.monthly[i];
      var goal = state.goals.monthly[i] || 0;
      var mp = goal > 0 ? (t.revenue / goal) * 100 : 0;
      var mw = Math.max(0, Math.min(100, mp));
      html += '<div class="goal-row">' +
        '<div class="goal-row-top">' +
          '<span class="goal-month">' + (i + 1) + '월</span>' +
          '<label class="goal-input-wrap"><span>월 목표</span>' +
            '<input class="goal-input" type="number" min="0" step="100000" inputmode="numeric" data-goal="' + i + '" value="' + goal + '" aria-label="' + (i + 1) + '월 목표 금액">' +
            '<span>원</span></label>' +
        '</div>' +
        '<div class="goal-row-stats">' +
          '<span>매출 <b>' + fmtWon(t.revenue) + '</b></span>' +
          '<span>정산 완료 <b>' + fmtWon(t.settled) + '</b></span>' +
          '<span>미수금 <b>' + fmtWon(t.unpaid) + '</b></span>' +
          '<span>진행률 <b>' + fmtPct(mp) + '%</b></span>' +
        '</div>' +
        '<div class="progress" role="progressbar" aria-label="' + (i + 1) + '월 목표 진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(mw) + '"><span style="width:' + mw + '%"></span></div>' +
      '</div>';
    }
    $('#goalRows').innerHTML = html;
  }

  /* ─────────────── 렌더: 프로젝트 리스트 ─────────────── */
  function renderProjects() {
    var todayIso = todayISO();
    var html = state.projects.map(function (p, i) {
      var area = AREAS.filter(function (a) { return a.name === p.area; })[0] || { desc: '' };
      var upcoming = state.events.filter(function (e) { return e.category === p.area && e.date >= todayIso; }).length;
      var opts = PROJECT_STATUSES.map(function (s) {
        return '<option value="' + s + '"' + (s === p.status ? ' selected' : '') + '>' + s + '</option>';
      }).join('');
      return '<article class="proj" data-area="' + esc(p.area) + '">' +
        '<div class="proj-head"><h3>' + esc(p.area) + '</h3><span class="proj-count">예정 ' + upcoming + '개</span></div>' +
        '<p class="proj-desc">' + esc(area.desc) + '</p>' +
        '<label class="proj-status"><span>상태</span><select data-proj-status="' + i + '" aria-label="' + esc(p.area + ' 진행 상태') + '">' + opts + '</select></label>' +
        '<label class="proj-next"><span>다음 액션</span><textarea data-proj-next="' + i + '" rows="2" maxlength="160" aria-label="' + esc(p.area + ' 다음 액션') + '">' + esc(p.nextAction) + '</textarea></label>' +
      '</article>';
    }).join('');
    $('#projGrid').innerHTML = html;
  }

  /* ─────────────── 렌더: 반복 루틴 & AI 프롬프트 ─────────────── */
  var ROUTINE_GROUPS = [
    { period: 'daily', label: '일간' },
    { period: 'weekly', label: '주간' },
    { period: 'monthly', label: '월간' }
  ];
  function routineCountText(period) {
    var items = DEFAULT_ROUTINES.filter(function (r) { return r.period === period; });
    var done = state.routineChecks[period].done;
    var n = items.filter(function (r) { return done.indexOf(r.id) >= 0; }).length;
    return n + '/' + items.length;
  }
  function updateRoutineCount(period) {
    var el = $('.routine-count[data-period="' + period + '"]');
    if (el) el.textContent = routineCountText(period);
  }
  function renderRoutines() {
    ensureRoutineKeys();
    var html = ROUTINE_GROUPS.map(function (g) {
      var items = DEFAULT_ROUTINES.filter(function (r) { return r.period === g.period; });
      var done = state.routineChecks[g.period].done;
      var rows = items.map(function (r) {
        return '<label class="routine-item">' +
          '<input type="checkbox" data-routine="' + r.id + '" data-period="' + g.period + '"' + (done.indexOf(r.id) >= 0 ? ' checked' : '') + '>' +
          '<span class="routine-title">' + esc(r.title) + (r.ai ? ' <span class="ai-tag">3번 반복 → AI</span>' : '') + '</span>' +
        '</label>';
      }).join('');
      return '<div class="routine-group" data-period="' + g.period + '">' +
        '<h3><span>' + g.label + '</span><span class="routine-count" data-period="' + g.period + '">' + routineCountText(g.period) + '</span></h3>' +
        rows + '</div>';
    }).join('');
    $('#routineGrid').innerHTML = html;
  }
  function renderPrompts() {
    var html = PROMPTS.map(function (p) {
      return '<article class="prompt-card">' +
        '<div class="prompt-head">' +
          '<div><h3>' + esc(p.title) + '</h3><p>' + esc(p.desc) + '</p></div>' +
          '<button class="btn sm" type="button" data-copy-prompt="' + p.id + '">프롬프트 복사</button>' +
        '</div>' +
        '<details class="prompt-details"><summary>프롬프트 내용 보기</summary><pre class="prompt-text">' + esc(p.text) + '</pre></details>' +
      '</article>';
    }).join('');
    $('#promptList').innerHTML = html;
  }

  /* ─────────────── 렌더: 자료 · 읽을 거리 ─────────────── */
  var editingResId = null;
  function renderResources() {
    var list = state.resources;
    if (!list.length) {
      $('#resList').innerHTML = '<div class="empty"><p>아직 저장한 자료가 없어요. 위에서 첫 자료를 추가해 보세요.</p></div>';
      return;
    }
    $('#resList').innerHTML = list.map(function (r) {
      var body;
      if (r.kind === '링크' && /^https?:\/\//i.test(r.body)) {
        body = '<a href="' + esc(r.body) + '" target="_blank" rel="noopener noreferrer">' + esc(r.body) + '</a>';
      } else {
        body = esc(r.body);
      }
      return '<article class="res-item" data-id="' + esc(r.id) + '">' +
        '<div class="res-item-head"><span class="res-kind">' + esc(r.kind) + '</span><h3>' + esc(r.title) + '</h3></div>' +
        '<p class="res-body">' + body + '</p>' +
        '<div class="res-actions">' +
          '<button class="link-btn" type="button" data-res-edit="' + esc(r.id) + '">수정</button>' +
          '<button class="link-btn danger" type="button" data-res-del="' + esc(r.id) + '">삭제</button>' +
        '</div>' +
      '</article>';
    }).join('');
  }
  function resKindLabels() {
    var kind = $('#resKind').value;
    var isLink = kind === '링크';
    $('#resBodyLabel').textContent = isLink ? '주소(URL)' : '내용';
    $('#resBody').placeholder = isLink ? 'https://...' : (kind === '템플릿' ? '템플릿 내용을 적어 두세요' : '메모 내용을 적어 두세요');
  }
  function resetResForm() {
    editingResId = null;
    $('#resForm').reset();
    $('#resKind').value = '메모';
    resKindLabels();
    $('#resErr').hidden = true;
    $('#resSubmit').textContent = '자료 추가';
    $('#resCancel').hidden = true;
  }

  /* ─────────────── 렌더: 통합 캘린더 ─────────────── */
  function buildMonthGrid(ym, view) {
    var y = Number(ym.slice(0, 4));
    var m = Number(ym.slice(5, 7));
    var first = new Date(y, m - 1, 1);
    var daysInMonth = new Date(y, m, 0).getDate();
    var startOffset = first.getDay();
    var cells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    var todayIso = todayISO();
    var html = '';
    for (var i = 0; i < cells; i++) {
      var d = new Date(y, m - 1, 1 - startOffset + i);
      var iso = toISO(d);
      var inMonth = d.getMonth() === m - 1;
      var list = inMonth ? sortEvents(state.events.filter(function (e) {
        return e.date === iso && (view === '전체' || e.category === view);
      })) : [];
      var cls = 'day' + (inMonth ? '' : ' out') + (iso === todayIso ? ' today' : '');
      var evHtml = '';
      var more = '';
      if (list.length) {
        list.forEach(function (e) {
          var label = (e.time ? e.time + ' ' : '') + e.title;
          var aria = label + ', ' + e.category + ', ' + e.type + (e.amount > 0 ? ', ' + fmtWon(e.amount) + (e.settled ? ' 정산 완료' : ' 미정산') : '');
          evHtml += '<button class="ev" type="button" data-cat="' + esc(e.category) + '" data-edit="' + esc(e.id) + '" title="' + esc(label) + '" aria-label="' + esc(aria) + '">' + esc(label) + '</button>';
        });
        if (list.length > 2) {
          more = '<button class="ev-more" type="button" data-day="' + iso + '" aria-label="' + esc(dateLabel(iso) + ' 일정 ' + list.length + '개 모두 보기') + '">+' + (list.length - 2) + '</button>';
        }
      }
      var dayAria = m + '월 ' + d.getDate() + '일' + (inMonth ? ', 일정 ' + list.length + '개' : '');
      html += '<div class="' + cls + '" data-date="' + iso + '">' +
        '<button class="day-num" type="button" data-day="' + iso + '" aria-label="' + esc(dayAria) + '">' + d.getDate() + '</button>' +
        '<div class="day-evs">' + evHtml + '</div>' + more +
      '</div>';
    }
    return html;
  }

  function buildList(ym, view) {
    var list = filteredEvents(ym, view);
    var head = '<p class="list-summary">' + monthLabel(ym) + ' · ' + esc(view) + ' · ' + list.length + '개</p>';
    if (!list.length) {
      return head + '<div class="empty"><p>이 보기에는 이 달 일정이 없어요.</p>' +
        '<button class="btn sm" type="button" data-add-event="cal">일정 추가</button></div>';
    }
    var days = [];
    var map = {};
    list.forEach(function (e) {
      if (!map[e.date]) { map[e.date] = []; days.push(e.date); }
      map[e.date].push(e);
    });
    var html = head;
    days.forEach(function (date) {
      html += '<div class="list-day"><div class="list-day-head">' + esc(dateLabel(date)) + ' <span>일정 ' + map[date].length + '개</span></div>';
      map[date].forEach(function (e) { html += eventRowHTML(e); });
      html += '</div>';
    });
    return html;
  }

  function renderCalendar() {
    var ym = state.ui.cursor;
    var view = state.ui.view;
    var mode = state.ui.mode;
    var cal = $('#calendarCol');
    cal.classList.toggle('mode-month', mode === 'month');
    cal.classList.toggle('mode-list', mode === 'list');

    $all('#modeSeg button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-mode') === mode ? 'true' : 'false');
    });
    $('#monthLabel').textContent = monthLabel(ym);

    var monthAll = state.events.filter(function (e) { return e.date.slice(0, 7) === ym; });
    $all('#viewTabs .vtab').forEach(function (b) {
      var v = b.getAttribute('data-view');
      b.setAttribute('aria-selected', v === view ? 'true' : 'false');
      var n = v === '전체' ? monthAll.length : monthAll.filter(function (e) { return e.category === v; }).length;
      var vc = b.querySelector('.vc');
      if (vc) vc.textContent = n ? String(n) : '';
    });

    $('#monthGrid').innerHTML = buildMonthGrid(ym, view);
    $('#calListWrap').innerHTML = buildList(ym, view);

    var visible = filteredEvents(ym, view);
    $('#calEmpty').hidden = visible.length > 0 || mode !== 'month';
    $('#calEmptyText').textContent = '이 보기에는 ' + monthLabel(ym) + ' 일정이 없어요.';

    renderSampleNote();
    renderUnpaid();
  }

  function renderSampleNote() {
    var n = state.events.filter(function (e) { return e.sample; }).length;
    $('#sampleText').textContent = n > 0
      ? '예시 데이터 ' + n + '건이 들어 있어요. 고치거나 지워도 됩니다.'
      : '예시 데이터가 없어요. 필요하면 다시 채울 수 있어요.';
    $('#btnClearSample').hidden = n === 0;
    var fill = $('#btnFillSample');
    fill.hidden = false;
    fill.textContent = n > 0 ? '다시 채우기' : '예시 데이터 채우기';
  }

  function renderUnpaid() {
    var list = unpaidEvents();
    var total = sumAmount(list);
    $('#unpaidCount').textContent = String(list.length);
    $('#unpaidTotal').textContent = fmtWon(total);
    $('#unpaidBadge').classList.toggle('zero', list.length === 0);
    $('#unpaidList').innerHTML = list.length ? list.map(function (e) {
      return '<div class="pop-item">' +
        '<div class="pop-info"><div class="pop-title">' + esc(e.title) + '</div>' +
        '<div class="pop-meta">' + esc(dateLabel(e.date)) + ' · ' + fmtWon(e.amount) + '</div></div>' +
        '<button class="settle-btn" type="button" data-settle="' + esc(e.id) + '" aria-pressed="false">정산 완료로</button>' +
      '</div>';
    }).join('') : '<p class="pop-empty">미정산 항목이 없어요.</p>';
  }

  function renderAll() {
    renderHeaderSub();
    renderDashboard();
    renderGoals();
    renderProjects();
    renderRoutines();
    renderResources();
    renderCalendar();
  }

  /* ─────────────── 섹션 전환·드로어 ─────────────── */
  function applySection() {
    var desktop = !mqMobile.matches;
    var effective = activeSection;
    if (desktop && effective === 'calendar') effective = 'dashboard';
    $all('.panel').forEach(function (p) {
      p.hidden = p.getAttribute('data-panel') !== effective;
    });
    $all('.nav-item').forEach(function (b) {
      if (b.getAttribute('data-section') === activeSection) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    $all('.tab').forEach(function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-section') === activeSection ? 'true' : 'false');
    });
    document.body.classList.toggle('section-calendar', activeSection === 'calendar');
    $('#pageTitle').textContent = SECTIONS[activeSection] || SECTIONS.dashboard;
  }
  function setSection(sec) {
    if (!SECTIONS[sec]) sec = 'dashboard';
    activeSection = sec;
    applySection();
    closeDrawer(false);
  }
  function openDrawer() {
    if (!mqMobile.matches) return;
    $('#sidebar').classList.add('open');
    $('#scrim').hidden = false;
    $('#btnMenu').setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    $('#btnDrawerClose').focus();
  }
  function closeDrawer(returnFocus) {
    if (!$('#sidebar').classList.contains('open')) return;
    $('#sidebar').classList.remove('open');
    $('#scrim').hidden = true;
    $('#btnMenu').setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
    if (returnFocus !== false) $('#btnMenu').focus();
  }

  /* ─────────────── 토스트 ─────────────── */
  var toastTimer = null;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2400);
  }

  /* ─────────────── 일정 추가·수정 대화상자 ─────────────── */
  var eventDialog = $('#eventDialog');
  var editingId = null;
  var lastEventFocus = null;
  var deleteArmed = false;
  var deleteTimer = null;

  function resetDeleteBtn() {
    var b = $('#btnDeleteEvent');
    b.classList.remove('armed');
    b.textContent = '삭제';
    clearTimeout(deleteTimer);
  }
  function openEventDialog(id, presetDate) {
    lastEventFocus = document.activeElement;
    editingId = id || null;
    deleteArmed = false;
    resetDeleteBtn();
    $('#evTitleErr').hidden = true;
    $('#evDateErr').hidden = true;
    if (editingId) {
      var e = findEvent(editingId);
      if (!e) { editingId = null; openEventDialog(null, presetDate); return; }
      $('#eventDialogTitle').textContent = '일정 수정';
      $('#evTitle').value = e.title;
      $('#evDate').value = e.date;
      $('#evTime').value = e.time || '';
      $('#evCategory').value = e.category;
      $('#evType').value = e.type;
      $('#evAmount').value = e.amount > 0 ? String(e.amount) : '';
      $('#evStatus').value = e.status;
      $('#evSettled').checked = !!e.settled;
      $('#evMemo').value = e.memo || '';
      $('#btnDeleteEvent').hidden = false;
    } else {
      $('#eventDialogTitle').textContent = '일정 추가';
      $('#evTitle').value = '';
      $('#evDate').value = presetDate || todayISO();
      $('#evTime').value = '';
      $('#evCategory').value = state.ui.view !== '전체' ? state.ui.view : CATEGORIES[0];
      $('#evType').value = '일정';
      $('#evAmount').value = '';
      $('#evStatus').value = '대기';
      $('#evSettled').checked = false;
      $('#evMemo').value = '';
      $('#btnDeleteEvent').hidden = true;
    }
    if (!eventDialog.open) {
      if (typeof eventDialog.showModal === 'function') eventDialog.showModal();
      else eventDialog.setAttribute('open', '');
    }
    $('#evTitle').focus();
  }
  function closeEventDialog() {
    if (eventDialog.open) {
      if (typeof eventDialog.close === 'function') eventDialog.close();
      else eventDialog.removeAttribute('open');
    }
    if (lastEventFocus && typeof lastEventFocus.focus === 'function') {
      try { lastEventFocus.focus(); } catch (e) {}
    }
  }
  function saveEventFromForm(ev) {
    ev.preventDefault();
    var title = $('#evTitle').value.trim();
    var date = $('#evDate').value;
    var ok = true;
    $('#evTitleErr').hidden = title.length > 0;
    if (!title) { ok = false; $('#evTitle').focus(); }
    var dateValid = /^\d{4}-\d{2}-\d{2}$/.test(date);
    $('#evDateErr').hidden = dateValid;
    if (!dateValid && ok) { ok = false; $('#evDate').focus(); }
    if (!ok) return;

    var data = {
      title: title.slice(0, 80),
      date: date,
      time: /^\d{2}:\d{2}$/.test($('#evTime').value) ? $('#evTime').value : '',
      category: CATEGORIES.indexOf($('#evCategory').value) >= 0 ? $('#evCategory').value : CATEGORIES[0],
      type: TYPES.indexOf($('#evType').value) >= 0 ? $('#evType').value : '일정',
      amount: Math.max(0, Math.round(Number($('#evAmount').value) || 0)),
      status: STATUSES.indexOf($('#evStatus').value) >= 0 ? $('#evStatus').value : '대기',
      settled: $('#evSettled').checked,
      memo: $('#evMemo').value.trim().slice(0, 300)
    };
    var msg;
    if (editingId) {
      var e = findEvent(editingId);
      if (e) {
        e.title = data.title; e.date = data.date; e.time = data.time; e.category = data.category;
        e.type = data.type; e.amount = data.amount; e.status = data.status; e.settled = data.settled;
        e.memo = data.memo;
      }
      msg = '일정을 수정했어요';
    } else {
      data.id = makeId('u');
      data.sample = false;
      state.events.push(data);
      msg = '일정을 추가했어요';
    }
    state.ui.cursor = data.date.slice(0, 7);
    if (state.ui.view !== '전체' && state.ui.view !== data.category) state.ui.view = '전체';
    persist();
    closeEventDialog();
    renderAll();
    toast(msg);
  }
  function deleteEditingEvent() {
    if (!editingId) return;
    var btn = $('#btnDeleteEvent');
    if (!deleteArmed) {
      deleteArmed = true;
      btn.classList.add('armed');
      btn.textContent = '한 번 더 누르면 삭제';
      clearTimeout(deleteTimer);
      deleteTimer = setTimeout(function () {
        deleteArmed = false;
        btn.classList.remove('armed');
        btn.textContent = '삭제';
      }, 3000);
      return;
    }
    clearTimeout(deleteTimer);
    var id = editingId;
    state.events = state.events.filter(function (e) { return e.id !== id; });
    persist();
    closeEventDialog();
    renderAll();
    toast('일정을 삭제했어요');
  }

  /* ─────────────── 하루 일정 대화상자 ─────────────── */
  var dayDialog = $('#dayDialog');
  var dayDialogDate = null;
  var lastDayFocus = null;

  function openDayDialog(iso) {
    lastDayFocus = document.activeElement;
    dayDialogDate = iso;
    $('#dayDialogTitle').textContent = dateLabel(iso);
    var list = sortEvents(state.events.filter(function (e) {
      return e.date === iso && (state.ui.view === '전체' || e.category === state.ui.view);
    }));
    var html;
    if (!list.length) {
      html = '<p class="muted">이 날은 일정이 없어요. 아래 버튼으로 추가해 보세요.</p>';
    } else {
      html = '<div class="day-list">' + list.map(function (e) {
        return '<button class="day-ev" type="button" data-day-edit="' + esc(e.id) + '">' +
          '<span class="day-ev-time">' + (e.time ? esc(e.time) : '시간 미정') + ' · ' + esc(e.category) + '</span>' +
          '<span class="day-ev-title">' + esc(e.title) + '</span>' +
          '<span class="ev-meta"><span class="type-tag">' + esc(e.type) + '</span>' +
            '<span class="status-badge" data-status="' + esc(e.status) + '">' + esc(e.status) + '</span>' +
            (e.amount > 0 ? '<span class="amount">' + fmtWon(e.amount) + (e.settled ? ' · 정산 완료' : ' · 미정산') + '</span>' : '') +
          '</span>' +
        '</button>';
      }).join('') + '</div>';
    }
    $('#dayDialogBody').innerHTML = html;
    if (!dayDialog.open) {
      if (typeof dayDialog.showModal === 'function') dayDialog.showModal();
      else dayDialog.setAttribute('open', '');
    }
  }
  function closeDayDialog() {
    if (dayDialog.open) {
      if (typeof dayDialog.close === 'function') dayDialog.close();
      else dayDialog.removeAttribute('open');
    }
    if (lastDayFocus && typeof lastDayFocus.focus === 'function') {
      try { lastDayFocus.focus(); } catch (e) {}
    }
  }

  /* ─────────────── 미정산 팝오버 ─────────────── */
  function openUnpaidPop() {
    $('#unpaidPop').hidden = false;
    $('#unpaidBadge').setAttribute('aria-expanded', 'true');
  }
  function closeUnpaidPop() {
    if ($('#unpaidPop').hidden) return;
    $('#unpaidPop').hidden = true;
    $('#unpaidBadge').setAttribute('aria-expanded', 'false');
  }
  function toggleUnpaidPop() {
    if ($('#unpaidPop').hidden) openUnpaidPop(); else closeUnpaidPop();
  }

  /* ─────────────── 정산 토글 ─────────────── */
  function toggleSettle(id) {
    var e = findEvent(id);
    if (!e) return;
    e.settled = !e.settled;
    persist();
    renderAll();
    toast(e.settled ? '정산 완료로 표시했어요' : '미정산으로 되돌렸어요');
  }

  /* ─────────────── 복사 ─────────────── */
  function copyText(text) {
    return new Promise(function (resolve) {
      function fallback() {
        try {
          var ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.top = '-1000px';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          var ok = false;
          try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
          ta.remove();
          resolve(ok);
        } catch (err) { resolve(false); }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { resolve(true); }, fallback);
      } else {
        fallback();
      }
    });
  }

  /* ─────────────── 내보내기·복원 ─────────────── */
  function downloadFile(filename, content, mime) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }
  function csvCell(v) {
    var s = String(v == null ? '' : v);
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function exportJSON() {
    var payload = { app: 'solo-os', version: 1, exportedAt: new Date().toISOString(), state: state };
    downloadFile('solo-os-backup-' + todayISO() + '.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
    toast('JSON 백업 파일을 내려받았어요');
  }
  function exportCSV() {
    var rows = [['날짜', '시간', '제목', '카테고리', '유형', '금액', '상태', '정산완료', '메모']];
    sortEvents(state.events).forEach(function (e) {
      rows.push([e.date, e.time || '', e.title, e.category, e.type, e.amount || 0, e.status, e.settled ? 'Y' : 'N', e.memo || '']);
    });
    var text = '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
    downloadFile('solo-os-events-' + todayISO() + '.csv', text, 'text/csv;charset=utf-8');
    toast('CSV 파일을 내려받았어요');
  }
  function icsEsc(s) {
    return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  }
  function exportICS() {
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    var lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Solo OS//Solo OS 1.0//KO',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'X-WR-CALNAME:' + icsEsc('솔로프리너 통합 업무 OS')
    ];
    sortEvents(state.events).forEach(function (e) {
      var d = e.date.replace(/-/g, '');
      lines.push('BEGIN:VEVENT');
      lines.push('UID:' + e.id + '@solo-os.local');
      lines.push('DTSTAMP:' + stamp);
      if (e.time) lines.push('DTSTART:' + d + 'T' + e.time.replace(':', '') + '00');
      else lines.push('DTSTART;VALUE=DATE:' + d);
      lines.push('SUMMARY:' + icsEsc(e.title));
      var desc = '카테고리: ' + e.category + '\n유형: ' + e.type + '\n상태: ' + e.status +
        (e.amount > 0 ? '\n금액: ' + fmtWon(e.amount) + (e.settled ? ' (정산 완료)' : ' (미정산)') : '') +
        (e.memo ? '\n메모: ' + e.memo : '');
      lines.push('DESCRIPTION:' + icsEsc(desc));
      lines.push('END:VEVENT');
    });
    lines.push('END:VCALENDAR');
    downloadFile('solo-os-calendar-' + todayISO() + '.ics', lines.join('\r\n') + '\r\n', 'text/calendar;charset=utf-8');
    toast('.ics 캘린더 파일을 내려받았어요');
  }
  function restoreFromFile(file, input) {
    var reader = new FileReader();
    reader.onload = function () {
      var parsed = null;
      try { parsed = JSON.parse(String(reader.result)); } catch (err) { parsed = null; }
      var incoming = normalizeState(parsed && parsed.state ? parsed.state : parsed);
      if (!incoming) {
        toast('복원할 수 없는 파일이에요. Solo OS JSON 백업 파일인지 확인해 주세요.');
        if (input) input.value = '';
        return;
      }
      state = incoming;
      ensureRoutineKeys();
      persist();
      renderAll();
      resetResForm();
      toast('백업을 복원했어요 · 일정 ' + state.events.length + '건');
      if (input) input.value = '';
    };
    reader.onerror = function () {
      toast('파일을 읽지 못했어요. 다시 시도해 주세요.');
      if (input) input.value = '';
    };
    reader.readAsText(file);
  }

  /* ─────────────── 이벤트 연결 ─────────────── */
  function populateCategorySelect() {
    $('#evCategory').innerHTML = CATEGORIES.map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
    }).join('');
  }

  function bindEvents() {
    // 왼쪽 목록·상단 탭
    $all('.nav-item').forEach(function (b) {
      b.addEventListener('click', function () { setSection(b.getAttribute('data-section')); });
    });
    $all('.tab').forEach(function (b) {
      b.addEventListener('click', function () { setSection(b.getAttribute('data-section')); });
    });
    $('#brandHome').addEventListener('click', function (ev) { ev.preventDefault(); setSection('dashboard'); });

    // 드로어
    $('#btnMenu').addEventListener('click', openDrawer);
    $('#btnDrawerClose').addEventListener('click', function () { closeDrawer(true); });
    $('#scrim').addEventListener('click', function () { closeDrawer(true); });

    // 대화상자 열기·닫기
    $('#eventForm').addEventListener('submit', saveEventFromForm);
    $('#btnCloseEvent').addEventListener('click', closeEventDialog);
    $('#btnCancelEvent').addEventListener('click', closeEventDialog);
    $('#btnDeleteEvent').addEventListener('click', deleteEditingEvent);
    eventDialog.addEventListener('click', function (ev) { if (ev.target === eventDialog) closeEventDialog(); });
    $('#btnCloseDay').addEventListener('click', closeDayDialog);
    dayDialog.addEventListener('click', function (ev) { if (ev.target === dayDialog) closeDayDialog(); });
    $('#btnDayAdd').addEventListener('click', function () {
      var iso = dayDialogDate;
      closeDayDialog();
      openEventDialog(null, iso);
    });
    $('#dayDialogBody').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-day-edit]') : null;
      if (!b) return;
      var id = b.getAttribute('data-day-edit');
      closeDayDialog();
      openEventDialog(id);
    });

    // 미정산 팝오버
    $('#popClose').addEventListener('click', closeUnpaidPop);
    $('#unpaidBadge').addEventListener('click', function (ev) { ev.stopPropagation(); toggleUnpaidPop(); });
    $('#unpaidPop').addEventListener('click', function (ev) {
      var sb = ev.target.closest ? ev.target.closest('[data-settle]') : null;
      if (sb) { ev.stopPropagation(); toggleSettle(sb.getAttribute('data-settle')); }
    });

    // 캘린더 조작
    $('#btnPrevMonth').addEventListener('click', function () { shiftMonth(-1); });
    $('#btnNextMonth').addEventListener('click', function () { shiftMonth(1); });
    $('#btnToday').addEventListener('click', function () {
      state.ui.cursor = yyyymm(todayDate());
      persist();
      renderCalendar();
    });
    $('#modeSeg').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('button[data-mode]') : null;
      if (!b) return;
      state.ui.mode = b.getAttribute('data-mode') === 'list' ? 'list' : 'month';
      persist();
      renderCalendar();
    });
    $('#viewTabs').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('.vtab') : null;
      if (!b) return;
      var v = b.getAttribute('data-view');
      if (VIEWS.indexOf(v) < 0) return;
      state.ui.view = v;
      persist();
      renderCalendar();
    });
    $('#monthGrid').addEventListener('click', function (ev) {
      var b = ev.target.closest ? ev.target.closest('[data-day]') : null;
      if (!b) return;
      openDayDialog(b.getAttribute('data-day'));
    });

    // 예시 데이터
    $('#btnClearSample').addEventListener('click', function () {
      var before = state.events.length;
      state.events = state.events.filter(function (e) { return !e.sample; });
      var removed = before - state.events.length;
      persist();
      renderAll();
      toast(removed ? '예시 데이터 ' + removed + '건을 비웠어요' : '비울 예시 데이터가 없어요');
    });
    $('#btnFillSample').addEventListener('click', function () {
      state.events = state.events.filter(function (e) { return !e.sample; }).concat(makeSampleEvents(todayDate()));
      persist();
      renderAll();
      toast('예시 데이터 18건을 채웠어요');
    });

    // 데이터 관리
    $('#btnBackup').addEventListener('click', exportJSON);
    $('#btnCsv').addEventListener('click', exportCSV);
    $('#btnIcs').addEventListener('click', exportICS);
    $('#btnRestore').addEventListener('click', function () { $('#restoreFile').click(); });
    $('#restoreFile').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (f) restoreFromFile(f, this);
    });

    // 목표 금액
    $('#goalRows').addEventListener('change', function (ev) {
      var inp = ev.target.closest ? ev.target.closest('.goal-input') : null;
      if (!inp) return;
      var idx = Number(inp.getAttribute('data-goal'));
      var v = Math.max(0, Math.round(Number(inp.value) || 0));
      state.goals.monthly[idx] = v;
      persist();
      renderGoals();
      renderDashboard();
      toast('목표 금액을 저장했어요');
    });

    // 프로젝트
    var projTimer = null;
    $('#projGrid').addEventListener('change', function (ev) {
      var sel = ev.target.closest ? ev.target.closest('[data-proj-status]') : null;
      if (!sel) return;
      var i = Number(sel.getAttribute('data-proj-status'));
      state.projects[i].status = sel.value;
      persist();
      toast('프로젝트 상태를 저장했어요');
    });
    $('#projGrid').addEventListener('input', function (ev) {
      var ta = ev.target.closest ? ev.target.closest('[data-proj-next]') : null;
      if (!ta) return;
      var i = Number(ta.getAttribute('data-proj-next'));
      state.projects[i].nextAction = ta.value.slice(0, 160);
      clearTimeout(projTimer);
      projTimer = setTimeout(function () { persist(); }, 350);
    });
    $('#projGrid').addEventListener('focusout', function (ev) {
      if (ev.target && ev.target.matches && ev.target.matches('[data-proj-next]')) {
        clearTimeout(projTimer);
        persist();
      }
    });

    // 루틴 체크
    $('#routineGrid').addEventListener('change', function (ev) {
      var cb = ev.target.closest ? ev.target.closest('input[data-routine]') : null;
      if (!cb) return;
      var period = cb.getAttribute('data-period');
      var id = cb.getAttribute('data-routine');
      var rc = state.routineChecks[period];
      if (!rc) return;
      var idx = rc.done.indexOf(id);
      if (cb.checked && idx < 0) rc.done.push(id);
      if (!cb.checked && idx >= 0) rc.done.splice(idx, 1);
      persist();
      updateRoutineCount(period);
    });

    // 자료 폼
    $('#resKind').addEventListener('change', resKindLabels);
    $('#resCancel').addEventListener('click', resetResForm);
    $('#resForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var title = $('#resTitle').value.trim();
      if (!title) {
        $('#resErr').hidden = false;
        $('#resTitle').focus();
        return;
      }
      $('#resErr').hidden = true;
      var kind = $('#resKind').value;
      var body = $('#resBody').value.trim();
      if (editingResId) {
        var r = state.resources.filter(function (x) { return x.id === editingResId; })[0];
        if (r) {
          if (kind === '링크' && body && !/^https?:\/\//i.test(body)) body = 'https://' + body;
          r.kind = kind; r.title = title.slice(0, 80); r.body = body.slice(0, 1000);
        }
        persist();
        resetResForm();
        renderResources();
        toast('자료를 수정했어요');
      } else {
        if (kind === '링크' && body && !/^https?:\/\//i.test(body)) body = 'https://' + body;
        state.resources.unshift({ id: makeId('res'), kind: kind, title: title.slice(0, 80), body: body.slice(0, 1000) });
        persist();
        resetResForm();
        renderResources();
        toast('자료를 추가했어요');
      }
    });

    // 문서 전역 클릭 위임 (수정·정산·일정 추가·섹션 이동·복사·자료 수정/삭제)
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;

      if (!t.closest('.unpaid-pop') && !t.closest('#unpaidBadge')) closeUnpaidPop();

      var add = t.closest('[data-add-event]');
      if (add) {
        var preset = (ev.target.closest('#monthGrid')) ? undefined : undefined;
        openEventDialog(null, preset);
        return;
      }
      var edit = t.closest('[data-edit]');
      if (edit) {
        closeUnpaidPop();
        openEventDialog(edit.getAttribute('data-edit'));
        return;
      }
      var settle = t.closest('[data-settle]');
      if (settle && !settle.closest('#unpaidPop')) {
        toggleSettle(settle.getAttribute('data-settle'));
        return;
      }
      var goto = t.closest('[data-goto]');
      if (goto) {
        setSection(goto.getAttribute('data-goto'));
        return;
      }
      var cp = t.closest('[data-copy-prompt]');
      if (cp) {
        var pid = cp.getAttribute('data-copy-prompt');
        var prompt = PROMPTS.filter(function (x) { return x.id === pid; })[0];
        if (prompt) {
          copyText(prompt.text).then(function (ok) {
            toast(ok ? '프롬프트를 복사했어요. AI에 붙여 넣어 보세요.' : '복사하지 못했어요. 프롬프트 내용을 직접 선택해 복사해 주세요.');
          });
        }
        return;
      }
      var re = t.closest('[data-res-edit]');
      if (re) {
        var r = state.resources.filter(function (x) { return x.id === re.getAttribute('data-res-edit'); })[0];
        if (r) {
          editingResId = r.id;
          $('#resKind').value = r.kind;
          $('#resTitle').value = r.title;
          $('#resBody').value = r.body;
          resKindLabels();
          $('#resSubmit').textContent = '수정 저장';
          $('#resCancel').hidden = false;
          $('#resErr').hidden = true;
          $('#resTitle').focus();
        }
        return;
      }
      var rd = t.closest('[data-res-del]');
      if (rd) {
        if (rd.getAttribute('data-armed') !== '1') {
          rd.setAttribute('data-armed', '1');
          rd.textContent = '한 번 더 누르면 삭제';
          setTimeout(function () {
            if (rd && rd.isConnected) { rd.removeAttribute('data-armed'); rd.textContent = '삭제'; }
          }, 3000);
          return;
        }
        var rid = rd.getAttribute('data-res-del');
        state.resources = state.resources.filter(function (x) { return x.id !== rid; });
        if (editingResId === rid) resetResForm();
        persist();
        renderResources();
        toast('자료를 삭제했어요');
        return;
      }
    });

    // Esc: 팝오버·드로어 닫기 (대화상자는 브라우저가 닫음)
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      if (!$('#unpaidPop').hidden) { closeUnpaidPop(); $('#unpaidBadge').focus(); return; }
      if ($('#sidebar').classList.contains('open')) { closeDrawer(true); }
    });

    // 화면 폭이 바뀌면 레이아웃 규칙 다시 적용
    if (mqMobile.addEventListener) {
      mqMobile.addEventListener('change', function () {
        if (!mqMobile.matches) {
          closeDrawer(false);
          if (activeSection === 'calendar') activeSection = 'dashboard';
        }
        applySection();
      });
    } else if (mqMobile.addListener) {
      mqMobile.addListener(function () {
        if (!mqMobile.matches) {
          closeDrawer(false);
          if (activeSection === 'calendar') activeSection = 'dashboard';
        }
        applySection();
      });
    }
  }

  function shiftMonth(delta) {
    var p = state.ui.cursor.split('-');
    var d = new Date(Number(p[0]), Number(p[1]) - 1 + delta, 1);
    state.ui.cursor = yyyymm(d);
    persist();
    renderCalendar();
    closeUnpaidPop();
  }

  /* ─────────────── 서비스워커 ─────────────── */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    var ok = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!ok) return;
    try {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    } catch (e) {}
  }

  /* ─────────────── 검증용 공개 API ─────────────── */
  window.SoloOS = {
    version: '1.0.0',
    categories: CATEGORIES.slice(),
    views: VIEWS.slice(),
    sampleSpecs: SAMPLE_SPEC,
    getState: function () {
      var ym = state.ui.cursor;
      var view = state.ui.view;
      var unpaid = unpaidEvents();
      var yt = yearTotals();
      var list = filteredEvents(ym, view);
      return {
        section: activeSection,
        view: view,
        mode: state.ui.mode,
        cursor: ym,
        today: todayISO(),
        eventCount: state.events.length,
        sampleCount: state.events.filter(function (e) { return e.sample; }).length,
        unpaidCount: unpaid.length,
        unpaidTotal: sumAmount(unpaid),
        totals: yt,
        monthCount: state.events.filter(function (e) { return e.date.slice(0, 7) === ym; }).length,
        filteredCount: list.length,
        filteredIds: list.map(function (e) { return e.id; }),
        events: state.events.map(function (e) {
          return { id: e.id, title: e.title, date: e.date, time: e.time, category: e.category, type: e.type, amount: e.amount, status: e.status, settled: e.settled, memo: e.memo, sample: !!e.sample };
        }),
        goals: state.goals.monthly.slice(),
        projects: state.projects.map(function (p) { return { area: p.area, status: p.status, nextAction: p.nextAction }; }),
        routines: {
          daily: state.routineChecks.daily.done.slice(),
          weekly: state.routineChecks.weekly.done.slice(),
          monthly: state.routineChecks.monthly.done.slice()
        },
        resources: state.resources.map(function (r) { return { id: r.id, kind: r.kind, title: r.title, body: r.body }; })
      };
    }
  };

  /* ─────────────── 시작 ─────────────── */
  function init() {
    populateCategorySelect();
    renderPrompts();
    resKindLabels();
    ensureRoutineKeys();
    bindEvents();
    renderAll();
    applySection();
    setStorageNote(storageOk);
    persist();
    registerSW();
  }
  init();
})();
