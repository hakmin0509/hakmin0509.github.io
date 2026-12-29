/* 강연 오퍼레이션 스튜디오 · Lecture Ops — app.js
   행사·섭외 보드 / 큐시트 / 강연료·원천징수 계산기 / 섭외·안내 문구 템플릿
   모든 자료는 이 브라우저의 localStorage에만 저장됩니다. */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var STORAGE_KEY = 'lectureops.v1';
  var STATUSES = ['섭외중', '확정', '자료수령', '완료'];
  var CHECKS = [
    { key: 'c1', label: '섭외 확정서·계약서 서명 완료' },
    { key: 'c2', label: '강사 프로필·사진 수령' },
    { key: 'c3', label: '강의안 초안 수령' },
    { key: 'c4', label: '강의안 최종본 수령' },
    { key: 'c5', label: '세금계산서·신분증(사업자등록증) 사본 확보' },
    { key: 'c6', label: '강연료 지급 조건·정산 방식 확인' },
    { key: 'c7', label: '음향(마이크)·자료 리허설 확인' },
    { key: 'c8', label: 'HDMI·노트북·젠더·포인터 준비' },
    { key: 'c9', label: '강사 차량 주차 등록' },
    { key: 'c10', label: '대기실·생수·식사 준비' },
    { key: 'c11', label: '만족도 설문 QR 제작·부착' },
    { key: 'c12', label: '강연 후 감사 문자·정산 완료' }
  ];
  var FEE_TYPE_LABEL = {
    other: '기타소득 8.8%',
    business: '사업소득 3.3%',
    'vat_excl': '세금계산서 · 부가세 별도',
    'vat_incl': '세금계산서 · 부가세 포함'
  };

  /* ───────── 유틸 ───────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function parseDate(s) {
    if (!s) return null;
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  }
  function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function dateKo(s) {
    var d = parseDate(s);
    if (!d) return '';
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + WEEKDAYS[d.getDay()] + ')';
  }
  function weekdayOf(s) {
    var d = parseDate(s);
    return d ? WEEKDAYS[d.getDay()] : '';
  }
  function toNum(v) {
    var n = parseInt(String(v == null ? '' : v).replace(/[^0-9]/g, ''), 10);
    return isNaN(n) ? 0 : n;
  }
  function fmtComma(n) { return Math.round(n || 0).toLocaleString('ko-KR'); }
  function fmtWon(n) { return Math.round(n || 0).toLocaleString('ko-KR') + '원'; }
  function toMin(hhmm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
    if (!m) return null;
    return Math.min(1439, Number(m[1]) * 60 + Number(m[2]));
  }
  function fmtMin(total) {
    var t = ((Math.round(total) % 1440) + 1440) % 1440;
    return pad2(Math.floor(t / 60)) + ':' + pad2(t % 60);
  }
  function safeFileName(s) {
    return String(s || '큐시트').replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_').slice(0, 40) || '큐시트';
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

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
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }
  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
  }

  /* ───────── 기본 예시 자료 ───────── */
  function mkRows(list) {
    return list.map(function (r) {
      return { id: uid('row'), name: r[0], min: r[1], owner: r[2] || '', note: r[3] || '' };
    });
  }
  function mkChecks(keys) {
    var o = {};
    (keys || []).forEach(function (k) { o[k] = true; });
    return o;
  }
  function defaultState() {
    var events = [
      {
        id: 'ev-sample-1',
        name: '2027 기업 AI 실무 특강',
        date: '2027-01-14', time: '14:00',
        place: '서울 강남 콘퍼런스센터',
        address: '서울 강남구 테헤란로 152, 12층 그랜드홀',
        manager: '김하나', managerContact: '02-555-0142',
        speaker: '박지훈', speakerOrg: '테크브릿지 대표',
        topic: '생성형 AI 업무 자동화 — 내일부터 쓰는 5가지',
        status: '확정', fee: 3500000, feeType: 'other',
        deadline: '2027-01-05', settleDue: '2027-01-22',
        memo: '대기실: 12층 VIP룸 / 주차: 차량 번호 당일 등록',
        checks: mkChecks(['c1', 'c2', 'c3', 'c5', 'c6', 'c8', 'c10', 'c11']),
        cue: {
          start: '14:00',
          rows: mkRows([
            ['오프닝', 5, '김하나', '무대·음향 큐사인'],
            ['내빈 소개', 5, '김하나', '참석 내빈 명단 확인'],
            ['기조 강연', 50, '박지훈', 'PPT·클리커·생수 준비'],
            ['질의응답', 20, '김하나·박지훈', '무선 마이크 2개'],
            ['폐회·기념촬영', 10, '김하나', '단체사진 구도 안내']
          ])
        }
      },
      {
        id: 'ev-sample-2',
        name: '청년 취업 컨퍼런스 (지자체)',
        date: '2027-02-05', time: '10:00',
        place: '수원시 청년센터 다목적홀',
        address: '경기 수원시 권선구 효원로 1, 2층 다목적홀',
        manager: '이서윤', managerContact: '031-555-0187',
        speaker: '최민아', speakerOrg: '커리어랩 대표',
        topic: '첫 직장을 고르는 기준 — 2027 채용 시장 읽기',
        status: '섭외중', fee: 2000000, feeType: 'other',
        deadline: '2027-01-20', settleDue: '2027-02-15',
        memo: '무대: LED 스크린 / 진행 2인 체제',
        checks: mkChecks(['c6', 'c8', 'c11']),
        cue: {
          start: '10:00',
          rows: mkRows([
            ['오프닝', 10, '이서윤', '사회자 멘트'],
            ['내빈 인사말', 10, '이서윤', '인사말 순서 확인'],
            ['기조 강연', 45, '최민아', 'LED 스크린·PPT 16:9'],
            ['패널 토크', 25, '이서윤', '좌석 4개·핀 마이크 4개'],
            ['질의응답', 15, '이서윤', '사전 질문 정리'],
            ['폐회', 5, '이서윤', '설문 QR 안내']
          ])
        }
      },
      {
        id: 'ev-sample-3',
        name: '신임 팀장 리더십 세미나',
        date: '2027-01-28', time: '09:30',
        place: '분당 eduHub 3층 연수실',
        address: '경기 성남시 분당구 판교역로 235, 3층 연수실',
        manager: '김하나', managerContact: '02-555-0142',
        speaker: '한도현', speakerOrg: '피플워크 파트너',
        topic: '신임 팀장의 첫 90일 — 피드백과 위임',
        status: '자료수령', fee: 2800000, feeType: 'business',
        deadline: '2027-01-19', settleDue: '2027-02-10',
        memo: '리허설 09:00 / 주차 등록 완료(차량 2대)',
        checks: mkChecks(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c9']),
        cue: {
          start: '09:30',
          rows: mkRows([
            ['오프닝', 5, '김하나', '무대 정리'],
            ['강연 1부', 45, '한도현', 'PPT 1~24장'],
            ['휴식', 10, '김하나', '커피·다과'],
            ['강연 2부', 40, '한도현', 'PPT 25~48장'],
            ['질의응답', 15, '김하나·한도현', '로빙 마이크 1개'],
            ['폐회', 5, '김하나', '설문 QR·기념품']
          ])
        }
      }
    ];
    return {
      v: 1,
      events: events,
      ui: {
        tab: 'events',
        statusFilter: '전체',
        expanded: {},
        selectedEventId: 'ev-sample-1',
        tplChannel: 'mail',
        fee: { mode: 'gross', method: 'other', amount: 3000000, exp: { t: 0, l: 0, o: 0 }, eventId: '' }
      }
    };
  }

  function normalizeEvent(e) {
    var out = e && typeof e === 'object' ? e : {};
    out.id = out.id || uid('ev');
    out.name = String(out.name || '이름 없는 행사');
    out.date = String(out.date || '');
    out.time = String(out.time || '');
    out.place = String(out.place || '');
    out.address = String(out.address || '');
    out.manager = String(out.manager || '');
    out.managerContact = String(out.managerContact || '');
    out.speaker = String(out.speaker || '');
    out.speakerOrg = String(out.speakerOrg || '');
    out.topic = String(out.topic || '');
    out.status = STATUSES.indexOf(out.status) >= 0 ? out.status : '섭외중';
    out.fee = Math.max(0, Math.round(Number(out.fee) || 0));
    out.feeType = FEE_TYPE_LABEL[out.feeType] ? out.feeType : 'other';
    out.deadline = String(out.deadline || '');
    out.settleDue = String(out.settleDue || '');
    out.memo = String(out.memo || '');
    out.checks = out.checks && typeof out.checks === 'object' ? out.checks : {};
    var cue = out.cue && typeof out.cue === 'object' ? out.cue : {};
    var rows = Array.isArray(cue.rows) ? cue.rows : [];
    out.cue = {
      start: String(cue.start || out.time || '10:00'),
      rows: rows.map(function (r) {
        return {
          id: r && r.id ? r.id : uid('row'),
          name: String((r && r.name) || '순서'),
          min: Math.max(0, Math.min(999, parseInt(r && r.min, 10) || 0)),
          owner: String((r && r.owner) || ''),
          note: String((r && r.note) || '')
        };
      })
    };
    return out;
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && Array.isArray(p.events)) {
          var def = defaultState();
          var ui = p.ui && typeof p.ui === 'object' ? p.ui : {};
          var fee = ui.fee && typeof ui.fee === 'object' ? ui.fee : {};
          return {
            v: 1,
            events: p.events.map(normalizeEvent),
            ui: {
              tab: ['events', 'cue', 'fee', 'tpl'].indexOf(ui.tab) >= 0 ? ui.tab : 'events',
              statusFilter: STATUSES.indexOf(ui.statusFilter) >= 0 ? ui.statusFilter : '전체',
              expanded: ui.expanded && typeof ui.expanded === 'object' ? ui.expanded : {},
              selectedEventId: ui.selectedEventId || (p.events[0] && p.events[0].id) || '',
              tplChannel: ui.tplChannel === 'kakao' ? 'kakao' : 'mail',
              fee: {
                mode: fee.mode === 'net' ? 'net' : 'gross',
                method: FEE_TYPE_LABEL[fee.method] ? fee.method : 'other',
                amount: Math.max(0, Math.round(Number(fee.amount) || 0)),
                exp: {
                  t: Math.max(0, Math.round(Number(fee.exp && fee.exp.t) || 0)),
                  l: Math.max(0, Math.round(Number(fee.exp && fee.exp.l) || 0)),
                  o: Math.max(0, Math.round(Number(fee.exp && fee.exp.o) || 0))
                },
                eventId: fee.eventId || ''
              }
            }
          };
        }
      }
    } catch (e) { /* 손상된 저장값은 예시로 대체 */ }
    return defaultState();
  }

  var state = null;
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* 저장 불가 환경 무시 */ }
  }

  function findEvent(id) {
    for (var i = 0; i < state.events.length; i++) if (state.events[i].id === id) return state.events[i];
    return null;
  }
  function selectedEvent() {
    var ev = findEvent(state.ui.selectedEventId);
    if (!ev && state.events.length) { ev = state.events[0]; state.ui.selectedEventId = ev.id; }
    return ev || null;
  }

  /* ───────── 탭 ───────── */
  function activateTab(name, silent) {
    if (['events', 'cue', 'fee', 'tpl'].indexOf(name) < 0) name = 'events';
    state.ui.tab = name;
    $$('.tab').forEach(function (t) {
      var on = t.getAttribute('data-tab') === name;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    $$('.panel').forEach(function (p) { p.hidden = p.getAttribute('data-panel') !== name; });
    if (name === 'events') renderEvents();
    if (name === 'cue') renderCue();
    if (name === 'fee') renderFee();
    if (name === 'tpl') renderTpl();
    if (!silent) { save(); window.scrollTo({ top: 0, behavior: 'auto' }); }
  }

  /* ───────── 1. 행사·섭외 보드 ───────── */
  function eventProgress(ev) {
    var done = 0;
    CHECKS.forEach(function (c) { if (ev.checks && ev.checks[c.key]) done += 1; });
    return { done: done, total: CHECKS.length, pct: Math.round(done / CHECKS.length * 100) };
  }
  function ddayInfo(ev) {
    if (ev.status === '완료') return { text: '완료', cls: 'dday-done' };
    var d = parseDate(ev.date);
    if (!d) return { text: '날짜 미정', cls: 'dday-past' };
    var diff = Math.round((startOfDay(d) - startOfDay(new Date())) / 86400000);
    if (diff === 0) return { text: 'D-DAY', cls: 'dday-soon' };
    if (diff > 0) return { text: 'D-' + diff, cls: diff <= 7 ? 'dday-soon' : '' };
    return { text: 'D+' + (-diff), cls: 'dday-past' };
  }

  function renderEvents() {
    var grid = $('#eventGrid');
    if (!grid) return;
    var filter = state.ui.statusFilter || '전체';
    var counts = { '전체': state.events.length, '섭외중': 0, '확정': 0, '자료수령': 0, '완료': 0 };
    state.events.forEach(function (e) { counts[e.status] = (counts[e.status] || 0) + 1; });

    $$('#statusFilters .chip').forEach(function (chip) {
      var f = chip.getAttribute('data-filter');
      chip.setAttribute('aria-pressed', f === filter ? 'true' : 'false');
      var n = chip.querySelector('.n');
      if (n) n.textContent = counts[f] || 0;
    });

    var today = startOfDay(new Date());
    var upcoming = state.events.filter(function (e) {
      var d = parseDate(e.date);
      return e.status !== '완료' && d && startOfDay(d) >= today;
    }).length;
    var pctSum = 0;
    state.events.forEach(function (e) { pctSum += eventProgress(e).pct; });
    var avg = state.events.length ? Math.round(pctSum / state.events.length) : 0;
    var summary = $('#eventsSummary');
    if (summary) {
      summary.textContent = state.events.length
        ? '예정 ' + upcoming + '건 · 섭외중 ' + counts['섭외중'] + ' · 확정 ' + counts['확정'] + ' · 자료수령 ' + counts['자료수령'] + ' · 완료 ' + counts['완료'] + ' · 체크리스트 평균 ' + avg + '%'
        : '아직 등록한 행사가 없습니다. 새 행사로 첫 행사를 추가해 보세요.';
    }

    var list = state.events.filter(function (e) { return filter === '전체' || e.status === filter; });
    var note = $('#filterNote');
    if (note) note.textContent = filter === '전체' ? '전체 ' + state.events.length + '건' : filter + ' ' + list.length + '건만 표시';

    var empty = $('#eventsEmpty');
    if (!list.length) {
      grid.innerHTML = '';
      if (empty) {
        empty.hidden = false;
        var st = empty.querySelector('strong');
        var sp = empty.querySelector('p');
        if (st) st.textContent = state.events.length ? '조건에 맞는 행사가 없습니다' : '아직 등록한 행사가 없습니다';
        if (sp) sp.textContent = state.events.length ? '다른 상태를 고르거나, 새 행사를 만들어 섭외 관리를 시작해 보세요.' : '새 행사 버튼을 눌러 행사명·일시·강사·강연료를 넣으면 체크리스트와 큐시트가 함께 만들어집니다.';
      }
      return;
    }
    if (empty) empty.hidden = true;

    grid.innerHTML = list.map(function (ev) {
      var pr = eventProgress(ev);
      var dd = ddayInfo(ev);
      var expanded = !!state.ui.expanded[ev.id];
      var feeLine = ev.fee ? fmtWon(ev.fee) : '미정';
      var feeSub = ev.fee ? FEE_TYPE_LABEL[ev.feeType] + ((ev.feeType === 'vat_excl' || ev.feeType === 'vat_incl') ? ' · 입금 ' : ' · 실수령 ') + fmtWon(calcFee({ amount: ev.fee, mode: 'gross', method: ev.feeType }).net) : FEE_TYPE_LABEL[ev.feeType];
      var stHtml = STATUSES.map(function (s, i) {
        return '<button class="st-chip' + (s === ev.status ? ' on' : '') + '" type="button" data-act="status" data-status="' + esc(s) + '" data-id="' + esc(ev.id) + '" aria-pressed="' + (s === ev.status ? 'true' : 'false') + '">' + esc(s) + '</button>' +
          (i < STATUSES.length - 1 ? '<svg class="st-sep" aria-hidden="true"><use href="#i-chev"/></svg>' : '');
      }).join('');
      var checksHtml = expanded ? '<ul class="checklist">' + CHECKS.map(function (c) {
        var on = !!(ev.checks && ev.checks[c.key]);
        return '<li><label><input type="checkbox" data-act="check" data-id="' + esc(ev.id) + '" data-key="' + esc(c.key) + '"' + (on ? ' checked' : '') + '><span>' + esc(c.label) + '</span></label></li>';
      }).join('') + '</ul>' : '';

      return '<article class="card event-card" data-id="' + esc(ev.id) + '">' +
        '<div class="ev-top">' +
          '<div class="ev-title-wrap">' +
            '<h3 class="ev-name">' + esc(ev.name) + '</h3>' +
            '<div class="ev-meta">' +
              '<span><svg class="ic" aria-hidden="true"><use href="#i-cal"/></svg>' + esc((ev.date ? dateKo(ev.date) : '날짜 미정') + (ev.time ? ' ' + ev.time : '')) + '</span>' +
              '<span><svg class="ic" aria-hidden="true"><use href="#i-pin"/></svg>' + esc(ev.place || '장소 미정') + (ev.address ? ' · ' + esc(ev.address) : '') + '</span>' +
            '</div>' +
          '</div>' +
          '<span class="dday ' + dd.cls + '">' + esc(dd.text) + '</span>' +
        '</div>' +
        '<dl class="ev-people">' +
          '<div><dt><svg class="ic" aria-hidden="true"><use href="#i-user"/></svg>담당</dt><dd>' + esc(ev.manager || '미정') + '</dd></div>' +
          '<div><dt><svg class="ic" aria-hidden="true"><use href="#i-mic"/></svg>강사</dt><dd>' + esc(ev.speaker || '미정') + (ev.speakerOrg ? '<span class="muted">' + esc(ev.speakerOrg) + '</span>' : '') + '</dd></div>' +
          '<div class="ev-fee-row"><dt><svg class="ic" aria-hidden="true"><use href="#i-won"/></svg>강연료</dt><dd>' + esc(feeLine) + '<span class="muted">' + esc(feeSub) + '</span></dd></div>' +
        '</dl>' +
        '<div class="ev-status" role="group" aria-label="진행 상태 원클릭 변경">' + stHtml + '</div>' +
        '<div class="ev-progress">' +
          '<div class="prog-head"><span>실무 체크리스트 12</span><strong>' + pr.done + '/' + pr.total + ' · ' + pr.pct + '%</strong></div>' +
          '<div class="prog-bar' + (pr.pct === 100 ? ' is-full' : '') + '"><i style="width:' + pr.pct + '%"></i></div>' +
          '<button class="btn-link" type="button" data-act="toggle-checks" data-id="' + esc(ev.id) + '" aria-expanded="' + (expanded ? 'true' : 'false') + '">' + (expanded ? '체크리스트 접기' : '체크리스트 열기') + '<svg class="ic" aria-hidden="true"><use href="#i-down"/></svg></button>' +
        '</div>' +
        checksHtml +
        '<div class="ev-actions">' +
          '<button class="btn btn-sm" type="button" data-act="cue" data-id="' + esc(ev.id) + '"><svg class="ic" aria-hidden="true"><use href="#i-cue"/></svg>큐시트</button>' +
          '<button class="btn btn-sm" type="button" data-act="tpl" data-id="' + esc(ev.id) + '"><svg class="ic" aria-hidden="true"><use href="#i-tpl"/></svg>안내 문구</button>' +
          '<span class="spacer"></span>' +
          '<button class="btn btn-sm btn-icon" type="button" data-act="edit" data-id="' + esc(ev.id) + '" aria-label="행사 수정"><svg class="ic" aria-hidden="true"><use href="#i-edit"/></svg></button>' +
          '<button class="btn btn-sm btn-icon btn-danger" type="button" data-act="delete" data-id="' + esc(ev.id) + '" aria-label="행사 삭제"><svg class="ic" aria-hidden="true"><use href="#i-trash"/></svg></button>' +
        '</div>' +
      '</article>';
    }).join('');
  }

  /* ───────── 행사 모달 ───────── */
  var editingId = null;
  function openEventModal(ev) {
    editingId = ev ? ev.id : null;
    $('#eventModalTitle').textContent = ev ? '행사 수정' : '새 행사';
    $('#efId').value = ev ? ev.id : '';
    $('#efName').value = ev ? ev.name : '';
    $('#efDate').value = ev ? ev.date : '';
    $('#efTime').value = ev ? ev.time : '14:00';
    $('#efPlace').value = ev ? ev.place : '';
    $('#efAddress').value = ev ? ev.address : '';
    $('#efManager').value = ev ? ev.manager : '';
    $('#efManagerContact').value = ev ? ev.managerContact : '';
    $('#efSpeaker').value = ev ? ev.speaker : '';
    $('#efSpeakerOrg').value = ev ? ev.speakerOrg : '';
    $('#efTopic').value = ev ? ev.topic : '';
    $('#efStatus').value = ev ? ev.status : '섭외중';
    $('#efFeeType').value = ev ? ev.feeType : 'other';
    $('#efFee').value = ev && ev.fee ? fmtComma(ev.fee) : '';
    $('#efDeadline').value = ev ? ev.deadline : '';
    $('#efSettleDue').value = ev ? ev.settleDue : '';
    $('#efMemo').value = ev ? ev.memo : '';
    var err = $('#eventFormErr');
    err.textContent = ''; err.classList.remove('show');
    var modal = $('#eventModal');
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('#efName').focus(); }, 30);
  }
  function closeEventModal() {
    $('#eventModal').hidden = true;
    document.body.style.overflow = '';
    editingId = null;
  }
  function submitEventForm(e) {
    if (e) e.preventDefault();
    var name = $('#efName').value.trim();
    var date = $('#efDate').value;
    var err = $('#eventFormErr');
    if (!name) { err.textContent = '행사명을 입력해 주세요.'; err.classList.add('show'); $('#efName').focus(); return; }
    if (!date) { err.textContent = '행사일을 골라 주세요.'; err.classList.add('show'); $('#efDate').focus(); return; }
    err.classList.remove('show');

    var data = {
      name: name,
      date: date,
      time: $('#efTime').value || '',
      place: $('#efPlace').value.trim(),
      address: $('#efAddress').value.trim(),
      manager: $('#efManager').value.trim(),
      managerContact: $('#efManagerContact').value.trim(),
      speaker: $('#efSpeaker').value.trim(),
      speakerOrg: $('#efSpeakerOrg').value.trim(),
      topic: $('#efTopic').value.trim(),
      status: $('#efStatus').value,
      feeType: $('#efFeeType').value,
      fee: toNum($('#efFee').value),
      deadline: $('#efDeadline').value || '',
      settleDue: $('#efSettleDue').value || '',
      memo: $('#efMemo').value.trim()
    };
    var target = editingId ? findEvent(editingId) : null;
    if (target) {
      Object.keys(data).forEach(function (k) { target[k] = data[k]; });
      if (!target.cue.start || !target.cue.rows.length) target.cue.start = data.time || '10:00';
      toast('행사를 수정했습니다');
    } else {
      var fresh = normalizeEvent(Object.assign({}, data, {
        id: uid('ev'),
        checks: {},
        cue: {
          start: data.time || '10:00',
          rows: mkRows([
            ['오프닝', 5, data.manager || '', ''],
            ['기조 강연', 50, data.speaker || '', ''],
            ['질의응답', 15, '', ''],
            ['폐회', 5, '', '']
          ])
        }
      }));
      state.events.unshift(fresh);
      state.ui.selectedEventId = fresh.id;
      toast('새 행사를 추가했습니다');
    }
    save();
    closeEventModal();
    renderAll();
  }

  /* ───────── 2. 큐시트 ───────── */
  function computeCue(ev) {
    var rows = (ev && ev.cue && ev.cue.rows) || [];
    var startMin = toMin(ev && ev.cue && ev.cue.start) ;
    if (startMin == null) startMin = toMin(ev && ev.time);
    if (startMin == null) startMin = 9 * 60;
    var t = startMin;
    var out = rows.map(function (r) {
      var s = t;
      t += Math.max(0, parseInt(r.min, 10) || 0);
      return { start: fmtMin(s), end: fmtMin(t), s: s, e: t, min: Math.max(0, parseInt(r.min, 10) || 0) };
    });
    return { out: out, startMin: startMin, endMin: t, total: t - startMin };
  }

  function fillSelect(sel, selected, placeholder) {
    if (!sel) return;
    var html = '';
    if (placeholder) html += '<option value="">' + esc(placeholder) + '</option>';
    if (state.events.length) {
      html += state.events.map(function (e) {
        return '<option value="' + esc(e.id) + '">' + esc(e.name + (e.date ? ' · ' + e.date : '')) + '</option>';
      }).join('');
    } else if (!placeholder) {
      html = '<option value="">행사 없음</option>';
    }
    sel.innerHTML = html;
    if (selected && findEvent(selected)) sel.value = selected;
  }

  function renderCue() {
    var list = $('#cueList');
    if (!list) return;
    var sel = $('#cueEventSelect');
    var ev = selectedEvent();
    fillSelect(sel, ev ? ev.id : '', null);
    var summary = $('#cueSummary');
    var meta = $('#cueMeta');
    var startInput = $('#cueStart');

    if (!ev) {
      meta.innerHTML = '<strong>행사가 없습니다</strong><span>행사·섭외 보드에서 행사를 먼저 추가해 주세요.</span>';
      list.innerHTML = '';
      summary.textContent = '행사를 추가하면 큐시트를 만들 수 있습니다.';
      startInput.value = '';
      return;
    }
    startInput.value = ev.cue.start || ev.time || '10:00';
    meta.innerHTML = '<strong>' + esc(ev.name) + '</strong>' +
      '<span>' + esc(dateKo(ev.date) + (ev.time ? ' ' + ev.time : '')) + '</span>' +
      '<span>' + esc((ev.place || '장소 미정') + (ev.address ? ' · ' + ev.address : '')) + '</span>' +
      '<span>담당 ' + esc(ev.manager || '미정') + '</span>';

    if (!ev.cue.rows.length) {
      list.innerHTML = '<p class="cue-foot" style="margin:0 0 4px">아직 순서가 없습니다. 아래 ‘순서 추가’로 오프닝·강연·질의응답을 넣어 보세요.</p>';
    } else {
      var times = computeCue(ev);
      list.innerHTML = ev.cue.rows.map(function (r, i) {
        var tm = times.out[i];
        return '<div class="cue-row" draggable="true" data-id="' + esc(r.id) + '">' +
          '<span class="cue-handle" title="드래그해서 순서 옮기기" aria-hidden="true"><svg class="ic"><use href="#i-grip"/></svg></span>' +
          '<div class="cue-name"><span class="cue-no">' + (i + 1) + '</span><input class="inp" type="text" data-f="name" value="' + esc(r.name) + '" aria-label="' + (i + 1) + '번 순서 이름" placeholder="순서 이름"></div>' +
          '<div class="cue-time" aria-label="시간 구간">' + tm.start + '–' + tm.end + '</div>' +
          '<div class="cue-min"><input class="inp" type="number" data-f="min" min="0" max="999" step="1" inputmode="numeric" value="' + r.min + '" aria-label="' + (i + 1) + '번 소요 시간(분)"><span>분</span></div>' +
          '<input class="inp cue-owner" type="text" data-f="owner" value="' + esc(r.owner) + '" aria-label="' + (i + 1) + '번 담당자" placeholder="담당자">' +
          '<input class="inp cue-note" type="text" data-f="note" value="' + esc(r.note) + '" aria-label="' + (i + 1) + '번 준비물·메모" placeholder="준비물·메모">' +
          '<div class="cue-ctrl">' +
            '<button type="button" data-act="up" data-id="' + esc(r.id) + '" aria-label="위로" title="위로"' + (i === 0 ? ' disabled' : '') + '><svg class="ic"><use href="#i-up"/></svg></button>' +
            '<button type="button" data-act="down" data-id="' + esc(r.id) + '" aria-label="아래로" title="아래로"' + (i === ev.cue.rows.length - 1 ? ' disabled' : '') + '><svg class="ic"><use href="#i-down"/></svg></button>' +
            '<button type="button" class="del" data-act="del" data-id="' + esc(r.id) + '" aria-label="삭제" title="삭제"><svg class="ic"><use href="#i-close"/></svg></button>' +
          '</div>' +
        '</div>';
      }).join('');
      updateCueSummary(ev);
    }
  }

  function updateCueSummary(ev) {
    var t = computeCue(ev);
    var summary = $('#cueSummary');
    if (summary) {
      summary.innerHTML = '시작 ' + fmtMin(t.startMin) + ' → 종료 ' + fmtMin(t.endMin) + ' · 총 ' + t.total + '분' +
        '<small>' + ev.cue.rows.length + '개 순서 · 행사 시작 ' + esc(ev.time || '-') + '</small>';
    }
  }
  function updateCueTimesOnly() {
    var ev = selectedEvent();
    if (!ev) return;
    var t = computeCue(ev);
    $$('#cueList .cue-row').forEach(function (row, i) {
      var tm = t.out[i];
      var el = row.querySelector('.cue-time');
      if (tm && el) el.textContent = tm.start + '–' + tm.end;
    });
    updateCueSummary(ev);
  }

  function cueText(ev) {
    var t = computeCue(ev);
    var lines = [];
    lines.push('[큐시트] ' + ev.name);
    lines.push('일시: ' + (ev.date ? dateKo(ev.date) + ' ' : '') + (ev.time || '') + ' (' + fmtMin(t.startMin) + '–' + fmtMin(t.endMin) + ', 총 ' + t.total + '분)');
    lines.push('장소: ' + ((ev.place || '-') + (ev.address ? ' / ' + ev.address : '')));
    if (ev.manager) lines.push('담당: ' + ev.manager + (ev.managerContact ? ' (' + ev.managerContact + ')' : ''));
    lines.push('────────────────────────────');
    ev.cue.rows.forEach(function (r, i) {
      var tm = t.out[i];
      lines.push(tm.start + '–' + tm.end + '  (' + r.min + '분)  ' + (i + 1) + '. ' + r.name + (r.owner ? ' · 담당 ' + r.owner : '') + (r.note ? ' · ' + r.note : ''));
    });
    lines.push('────────────────────────────');
    lines.push('총 ' + ev.cue.rows.length + '개 순서 · ' + t.total + '분');
    return lines.join('\n');
  }

  function buildPrintSheet() {
    var ev = selectedEvent();
    var sheet = $('#printSheet');
    if (!ev || !sheet) return;
    var t = computeCue(ev);
    var rowsHtml = ev.cue.rows.map(function (r, i) {
      var tm = t.out[i];
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td><td class="num">' + tm.start + '–' + tm.end + '</td><td class="num">' + r.min + '분</td><td>' + esc(r.owner) + '</td><td>' + esc(r.note) + '</td></tr>';
    }).join('');
    sheet.innerHTML =
      '<div class="ps-head">' +
        '<div class="ps-kicker">CUE SHEET · 큐시트</div>' +
        '<h1>' + esc(ev.name) + '</h1>' +
        '<div class="ps-info">' +
          '<span><b>일시</b> ' + esc((ev.date ? dateKo(ev.date) + ' ' : '') + (ev.time || '') + ' (' + fmtMin(t.startMin) + '–' + fmtMin(t.endMin) + ', 총 ' + t.total + '분)') + '</span>' +
          '<span><b>장소</b> ' + esc((ev.place || '-') + (ev.address ? ' / ' + ev.address : '')) + '</span>' +
          '<span><b>담당</b> ' + esc((ev.manager || '-') + (ev.managerContact ? ' ' + ev.managerContact : '')) + '</span>' +
        '</div>' +
      '</div>' +
      '<table><thead><tr><th>#</th><th>순서</th><th>시간</th><th>소요</th><th>담당</th><th>준비물·메모</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
      '<div class="ps-foot"><span>현장 담당 ' + esc(ev.manager || '') + ' ' + esc(ev.managerContact || '') + '</span><span>출력일 ' + todayStr() + '</span></div>';
  }

  function fitText(ctx, text, maxW) {
    text = String(text || '');
    if (ctx.measureText(text).width <= maxW) return text;
    var lo = 0, hi = text.length;
    while (lo < hi) {
      var mid = Math.ceil((lo + hi) / 2);
      if (ctx.measureText(text.slice(0, mid) + '…').width <= maxW) lo = mid; else hi = mid - 1;
    }
    return lo > 0 ? text.slice(0, lo) + '…' : '…';
  }

  function exportCuePng() {
    var ev = selectedEvent();
    if (!ev) { toast('행사를 먼저 선택해 주세요'); return; }
    var t = computeCue(ev);
    var W = 1080, PAD = 56, HEAD = 168, INFOH = 84, THEAD = 50, ROWH = 74, FOOT = 64;
    var rows = ev.cue.rows;
    var H = HEAD + INFOH + THEAD + Math.max(1, rows.length) * ROWH + FOOT + 30;
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    var FONT = '"Pretendard Variable", Pretendard, "Noto Sans KR", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';

    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#13294B'; ctx.fillRect(0, 0, W, HEAD);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#B9C6E0'; ctx.font = '600 20px ' + FONT; ctx.textAlign = 'left';
    ctx.fillText('CUE SHEET · 큐시트', PAD, 58);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 40px ' + FONT;
    ctx.fillText(fitText(ctx, ev.name, W - PAD * 2), PAD, 116);
    ctx.textAlign = 'right'; ctx.fillStyle = '#C7D3EA'; ctx.font = '600 21px ' + FONT;
    ctx.fillText(fitText(ctx, (ev.date ? dateKo(ev.date) + ' ' : '') + (ev.time || ''), 420), W - PAD, 58);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 24px ' + FONT;
    ctx.fillText(fmtMin(t.startMin) + '–' + fmtMin(t.endMin) + ' · 총 ' + t.total + '분', W - PAD, 116);

    ctx.textAlign = 'left'; ctx.fillStyle = '#475467'; ctx.font = '500 22px ' + FONT;
    var info = (ev.place || '') + (ev.address ? ' · ' + ev.address : '') + (ev.manager ? '   |   담당 ' + ev.manager + (ev.managerContact ? ' ' + ev.managerContact : '') : '');
    ctx.fillText(fitText(ctx, info || '장소 미정', W - PAD * 2), PAD, HEAD + 50);

    var ty = HEAD + INFOH;
    ctx.fillStyle = '#EEF2F8'; ctx.fillRect(PAD - 14, ty, W - PAD * 2 + 28, THEAD);
    var cols = { no: 78, name: 108, time: 398, min: 582, owner: 660, note: 790, right: W - PAD };
    ctx.fillStyle = '#667085'; ctx.font = '700 19px ' + FONT;
    ctx.textAlign = 'center'; ctx.fillText('#', cols.no, ty + 32);
    ctx.textAlign = 'left';
    ctx.fillText('순서', cols.name, ty + 32);
    ctx.fillText('시간', cols.time, ty + 32);
    ctx.fillText('소요', cols.min, ty + 32);
    ctx.fillText('담당', cols.owner, ty + 32);
    ctx.fillText('준비물·메모', cols.note, ty + 32);

    var y = ty + THEAD;
    if (!rows.length) {
      ctx.fillStyle = '#98A2B3'; ctx.font = '500 22px ' + FONT;
      ctx.fillText('순서가 없습니다.', cols.name, y + 46);
    }
    rows.forEach(function (r, i) {
      var tm = t.out[i];
      if (i % 2 === 0) { ctx.fillStyle = '#F8FAFD'; ctx.fillRect(PAD - 14, y, W - PAD * 2 + 28, ROWH); }
      ctx.fillStyle = '#667085'; ctx.font = '700 20px ' + FONT; ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), cols.no, y + 46);
      ctx.textAlign = 'left'; ctx.fillStyle = '#13294B'; ctx.font = '800 24px ' + FONT;
      ctx.fillText(fitText(ctx, r.name, cols.time - cols.name - 20), cols.name, y + 46);
      ctx.font = '700 22px ' + FONT;
      ctx.fillText(tm.start + '–' + tm.end, cols.time, y + 46);
      ctx.fillStyle = '#475467'; ctx.font = '600 20px ' + FONT;
      ctx.fillText(r.min + '분', cols.min, y + 46);
      ctx.fillText(fitText(ctx, r.owner || '-', cols.note - cols.owner - 14), cols.owner, y + 46);
      ctx.fillText(fitText(ctx, r.note || '', cols.right - cols.note), cols.note, y + 46);
      ctx.strokeStyle = '#E1E7F0'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PAD - 14, y + ROWH + .5); ctx.lineTo(W - PAD + 14, y + ROWH + .5); ctx.stroke();
      y += ROWH;
    });
    ctx.fillStyle = '#98A2B3'; ctx.font = '500 18px ' + FONT; ctx.textAlign = 'left';
    ctx.fillText('강연 오퍼레이션 스튜디오 · Lecture Ops', PAD, H - 34);
    ctx.textAlign = 'right';
    ctx.fillText('출력일 ' + todayStr(), W - PAD, H - 34);

    canvas.toBlob(function (blob) {
      if (blob) downloadBlob(blob, '큐시트_' + safeFileName(ev.name) + (ev.date ? '_' + ev.date : '') + '.png');
    }, 'image/png');
    toast('큐시트 PNG를 저장했습니다');
  }

  /* ───────── 3. 강연료·원천징수 계산 ───────── */
  function calcFee(opts) {
    var method = FEE_TYPE_LABEL[opts.method] ? opts.method : 'other';
    var mode = opts.mode === 'net' ? 'net' : 'gross';
    var amount = Math.max(0, Math.round(Number(opts.amount) || 0));
    var r = {
      method: method, mode: mode, amount: amount,
      gross: 0, supply: 0, expense: 0, otherIncome: 0,
      incomeTax: 0, localTax: 0, withholding: 0, vat: 0, invoiceTotal: 0, net: 0,
      threshold: false
    };

    if (method === 'other') {
      var gross = mode === 'gross' ? amount : (amount <= 125000 ? amount : Math.ceil(amount / 0.912));
      r.gross = gross; r.supply = gross; r.invoiceTotal = gross;
      r.expense = Math.floor(gross * 0.6);
      r.otherIncome = gross - r.expense;
      if (gross <= 125000) {
        r.threshold = true;
        r.incomeTax = 0; r.localTax = 0; r.withholding = 0;
      } else {
        r.incomeTax = Math.floor(r.otherIncome * 0.2);
        r.localTax = Math.floor(r.incomeTax * 0.1);
        r.withholding = r.incomeTax + r.localTax;
      }
      r.net = gross - r.withholding;
    } else if (method === 'business') {
      var g2 = mode === 'gross' ? amount : Math.ceil(amount / 0.967);
      r.gross = g2; r.supply = g2; r.invoiceTotal = g2;
      r.incomeTax = Math.floor(g2 * 0.03);
      r.localTax = Math.floor(r.incomeTax * 0.1);
      r.withholding = r.incomeTax + r.localTax;
      r.net = g2 - r.withholding;
    } else if (method === 'vat_excl') {
      if (mode === 'gross') {
        r.supply = amount;
        r.vat = Math.round(amount * 0.1);
        r.invoiceTotal = r.supply + r.vat;
      } else {
        r.invoiceTotal = amount;
        r.supply = Math.round(amount / 1.1);
        r.vat = r.invoiceTotal - r.supply;
      }
      r.gross = r.supply; r.net = r.invoiceTotal;
    } else { /* vat_incl */
      r.invoiceTotal = amount;
      r.supply = Math.round(amount / 1.1);
      r.vat = r.invoiceTotal - r.supply;
      r.gross = r.supply; r.net = r.invoiceTotal;
    }
    return r;
  }

  function feeAmountLabel(mode, method) {
    if (method === 'vat_excl') return mode === 'net' ? '실입금액 (부가세 포함)' : '강연료 공급가액 (세전)';
    if (method === 'vat_incl') return mode === 'net' ? '실입금액 (부가세 포함)' : '청구 총액 (부가세 포함)';
    return mode === 'net' ? '받고 싶은 실수령액 (세후)' : '강연료 총액 (세전)';
  }
  function feeAmountHint(mode, method) {
    if (mode === 'net') {
      if (method === 'vat_excl' || method === 'vat_incl') return '입금받을 총액(부가세 포함)에서 공급가액과 부가세를 역산합니다.';
      return '이 금액을 실수령하려면 강연료를 세전 얼마로 정해야 하는지 역산합니다.';
    }
    if (method === 'vat_excl') return '공급가액에 부가세 10%를 더해 청구 총액(입금액)을 계산합니다.';
    if (method === 'vat_incl') return '청구 총액에서 공급가액과 부가세를 나눠 보여 드립니다.';
    return '세전 금액을 넣으면 원천징수 후 실수령액을 계산합니다.';
  }

  function updateFeeOutputs() {
    var f = state.ui.fee;
    var r = calcFee({ amount: f.amount, mode: f.mode, method: f.method });
    var exp = f.exp.t + f.exp.l + f.exp.o;
    var lbl = $('#feeAmountLabel'), hint = $('#feeAmountHint');
    if (lbl) lbl.textContent = feeAmountLabel(f.mode, f.method);
    if (hint) hint.textContent = feeAmountHint(f.mode, f.method);

    var isVat = r.method === 'vat_excl' || r.method === 'vat_incl';
    var netLabel = isVat ? '입금액 (부가세 포함)' : '실수령액';
    var sub = '';
    if (r.method === 'other') {
      sub = r.threshold ? '과세최저한 적용 — 건별 기타소득금액 5만원 이하로 원천징수세액 0원' :
        '원천징수 ' + fmtWon(r.withholding) + ' · 실효 ' + (r.gross ? (r.withholding / r.gross * 100).toFixed(1) : '0') + '% (소득세 8% + 지방소득세 0.8%)';
    } else if (r.method === 'business') {
      sub = '원천징수 ' + fmtWon(r.withholding) + ' · 실효 ' + (r.gross ? (r.withholding / r.gross * 100).toFixed(1) : '0') + '% (소득세 3% + 지방소득세 0.3%)';
    } else if (r.method === 'vat_excl') {
      sub = '공급가액 ' + fmtWon(r.supply) + ' + 부가세 ' + fmtWon(r.vat) + ' = 청구 총액 ' + fmtWon(r.invoiceTotal);
    } else {
      sub = '청구 총액 ' + fmtWon(r.invoiceTotal) + ' = 공급가액 ' + fmtWon(r.supply) + ' + 부가세 ' + fmtWon(r.vat);
    }

    var notice = '';
    if (r.method === 'other' && r.threshold) {
      notice = '<div class="res-notice">강연료 ' + fmtWon(r.gross) + '은 125,000원 이하라 기타소득금액 ' + fmtWon(r.otherIncome) + '이 5만원 이하(과세최저한)입니다. 원천징수세액 0원, 실수령액은 강연료와 같습니다.</div>';
    }
    if (f.mode === 'net') {
      if (isVat) notice += '<div class="res-notice">실입금액 ' + fmtWon(r.invoiceTotal) + ' 기준 공급가액 ' + fmtWon(r.supply) + ', 부가세 ' + fmtWon(r.vat) + '입니다.</div>';
      else notice += '<div class="res-notice">실수령 ' + fmtWon(r.amount) + '을 받으려면 세전 강연료는 ' + fmtWon(r.gross) + '입니다. (원천세 ' + fmtWon(r.withholding) + ')</div>';
    }

    var rows = '';
    function row(label, val, cls) {
      return '<div' + (cls ? ' class="' + cls + '"' : '') + '><dt>' + label + '</dt><dd>' + val + '</dd></div>';
    }
    if (r.method === 'other') {
      rows += row('강연료 (세전)', fmtWon(r.gross));
      rows += row('필요경비 60%', '−' + fmtWon(r.expense), 'minus');
      rows += row('기타소득금액 (과세표준)', fmtWon(r.otherIncome));
      rows += row('소득세 20%', '−' + fmtWon(r.incomeTax), 'minus');
      rows += row('지방소득세 (소득세의 10%)', '−' + fmtWon(r.localTax), 'minus');
      rows += row('원천징수 합계 (8.8%)', fmtWon(r.withholding), 'sum');
    } else if (r.method === 'business') {
      rows += row('강연료 (세전)', fmtWon(r.gross));
      rows += row('소득세 3%', '−' + fmtWon(r.incomeTax), 'minus');
      rows += row('지방소득세 0.3%', '−' + fmtWon(r.localTax), 'minus');
      rows += row('원천징수 합계 (3.3%)', fmtWon(r.withholding), 'sum');
    } else if (r.method === 'vat_excl') {
      rows += row('강연료 공급가액', fmtWon(r.supply));
      rows += row('부가세 10% (별도 청구)', '+' + fmtWon(r.vat));
      rows += row('청구 총액 = 입금액', fmtWon(r.invoiceTotal), 'sum');
      rows += row('부가세 납부 예정 (참고)', fmtWon(r.vat), 'minus');
    } else {
      rows += row('청구 총액 (부가세 포함)', fmtWon(r.invoiceTotal), 'sum');
      rows += row('공급가액', fmtWon(r.supply));
      rows += row('부가세 10% (포함)', fmtWon(r.vat));
      rows += row('부가세 납부 예정 (참고)', fmtWon(r.vat), 'minus');
    }

    var resultBox = $('#feeResult');
    if (resultBox) {
      resultBox.innerHTML =
        '<div class="res-label">' + netLabel + '</div>' +
        '<strong class="res-big">' + fmtWon(r.net) + '</strong>' +
        '<span class="res-sub">' + esc(sub) + '</span>' +
        notice +
        '<dl class="res-rows">' + rows + '</dl>' +
        '<div class="res-expense">' +
          '<div><span>실비 합계 (교통·숙박·기타)</span><b>' + fmtWon(exp) + '</b></div>' +
          '<div class="res-total"><span>총 예산 (실비 포함)</span><b>' + fmtWon(r.net + exp) + '</b></div>' +
        '</div>';
    }

    /* 비교 표 — 강연료 세전(공급가액) 기준 */
    var base = r.supply;
    var o = calcFee({ amount: base, mode: 'gross', method: 'other' });
    var b = calcFee({ amount: base, mode: 'gross', method: 'business' });
    var v = calcFee({ amount: base, mode: 'gross', method: 'vat_excl' });
    var lead = $('#feeCompareLead');
    if (lead) lead.textContent = '강연료 세전(공급가액) ' + fmtWon(base) + ' 기준입니다. 부가세 포함으로 견적할 때는 청구액을 1.1로 나눈 금액이 공급가액입니다.';
    var cmp = $('#feeCompare tbody');
    if (cmp) {
      var cur = r.method === 'vat_incl' ? 'vat_excl' : r.method;
      function tr(key, name, tax, net, memo) {
        var on = key === cur;
        return '<tr' + (on ? ' class="is-current"' : '') + '>' +
          '<td>' + name + (on ? '<span class="now-tag">현재</span>' : '') + '</td>' +
          '<td class="num" data-label="원천세·부가세">' + tax + '</td>' +
          '<td class="num" data-label="실수령(입금)">' + net + '</td>' +
          '<td data-label="메모">' + memo + '</td>' +
        '</tr>';
      }
      cmp.innerHTML =
        tr('other', '기타소득 8.8%', (o.threshold ? '0원 (과세최저한)' : fmtWon(o.withholding)), fmtWon(o.net), '일회성 강연 · 필요경비 60% 반영') +
        tr('business', '사업소득 3.3%', fmtWon(b.withholding), fmtWon(b.net), '계속·반복 강의(프리랜서)') +
        tr('vat_excl', '세금계산서 (부가세 별도)', '부가세 ' + fmtWon(v.vat), '청구 ' + fmtWon(v.invoiceTotal), '원천징수 없음 · 부가세는 신고 후 납부');
    }
  }

  function renderFee() {
    var f = state.ui.fee;
    fillSelect($('#feeEventSelect'), f.eventId || '', '— 행사 선택 —');
    $$('input[name="feeMode"]').forEach(function (el) { el.checked = el.value === f.mode; });
    $$('input[name="feeMethod"]').forEach(function (el) { el.checked = el.value === f.method; });
    var amt = $('#feeAmount');
    if (amt) amt.value = f.amount ? fmtComma(f.amount) : '';
    var et = $('#expTransport'), el2 = $('#expLodging'), eo = $('#expOther');
    if (et) et.value = f.exp.t ? fmtComma(f.exp.t) : '0';
    if (el2) el2.value = f.exp.l ? fmtComma(f.exp.l) : '0';
    if (eo) eo.value = f.exp.o ? fmtComma(f.exp.o) : '0';
    updateFeeOutputs();
  }

  /* ───────── 4. 섭외·안내 문구 템플릿 ───────── */
  function settlementBlocks(ev, r) {
    var out = { feeLine: '', taxLine: '', payLine: '', noteLine: '' };
    if (r.method === 'other') {
      out.feeLine = '강연료(세전): ' + fmtWon(r.gross);
      out.taxLine = '원천징수세액: ' + fmtWon(r.withholding) + ' (기타소득 8.8% — 소득세 ' + fmtWon(r.incomeTax) + ' + 지방소득세 ' + fmtWon(r.localTax) + ')';
      out.payLine = '실지급액: ' + fmtWon(r.net);
      out.noteLine = '지급명세서는 내년 2월까지 제출됩니다. 원천징수영수증이 필요하시면 말씀해 주세요.';
    } else if (r.method === 'business') {
      out.feeLine = '강연료(세전): ' + fmtWon(r.gross);
      out.taxLine = '원천징수세액: ' + fmtWon(r.withholding) + ' (사업소득 3.3% — 소득세 ' + fmtWon(r.incomeTax) + ' + 지방소득세 ' + fmtWon(r.localTax) + ')';
      out.payLine = '실지급액: ' + fmtWon(r.net);
      out.noteLine = '지급명세서는 내년 2월까지 제출됩니다.';
    } else if (r.method === 'vat_excl') {
      out.feeLine = '강연료(공급가액): ' + fmtWon(r.supply);
      out.taxLine = '부가세: ' + fmtWon(r.vat) + ' (별도 청구)';
      out.payLine = '입금액(청구 총액): ' + fmtWon(r.invoiceTotal);
      out.noteLine = '세금계산서는 입금 확인 후 전자세금계산서로 발행해 드리겠습니다.';
    } else {
      out.feeLine = '청구 총액(부가세 포함): ' + fmtWon(r.invoiceTotal);
      out.taxLine = '공급가액 ' + fmtWon(r.supply) + ' + 부가세 ' + fmtWon(r.vat) + ' (포함)';
      out.payLine = '입금액: ' + fmtWon(r.invoiceTotal);
      out.noteLine = '세금계산서는 입금 확인 후 전자세금계산서로 발행해 드리겠습니다.';
    }
    return out;
  }

  function buildTemplateData(ev) {
    var r = calcFee({ amount: ev.fee || 0, mode: 'gross', method: ev.feeType || 'other' });
    var t = computeCue(ev);
    var time = ev.time || (ev.cue && ev.cue.start) || '';
    var memo = (ev.memo || '').trim();
    var segs = memo ? memo.split(/\s*[/·,\n]\s*/).filter(Boolean) : [];
    var parkSeg = null, waitSeg = null;
    segs.forEach(function (s) {
      if (!parkSeg && s.indexOf('주차') >= 0) parkSeg = s;
      if (!waitSeg && s.indexOf('대기실') >= 0) waitSeg = s;
    });
    var parking = parkSeg ? (/번호/.test(parkSeg) ? parkSeg : parkSeg + ' — 차량 번호를 오늘까지 회신해 주세요.') : '주차가 필요하시면 차량 번호를 오늘까지 회신해 주세요.';
    var waiting = waitSeg || '행사 당일 현장에서 안내드립니다.';
    var settle;
    if (r.method === 'other') settle = '강연료 ' + fmtWon(r.gross) + '(세전), 기타소득 원천징수 8.8%' + (r.threshold ? '(과세최저한 적용 0원)' : ' ' + fmtWon(r.withholding)) + ' 후 실지급 ' + fmtWon(r.net);
    else if (r.method === 'business') settle = '강연료 ' + fmtWon(r.gross) + '(세전), 사업소득 원천징수 3.3% ' + fmtWon(r.withholding) + ' 후 실지급 ' + fmtWon(r.net);
    else if (r.method === 'vat_excl') settle = '강연료(공급가액) ' + fmtWon(r.supply) + ' + 부가세 ' + fmtWon(r.vat) + ' = 청구액 ' + fmtWon(r.invoiceTotal) + ' (세금계산서 발행)';
    else settle = '강연료 ' + fmtWon(r.invoiceTotal) + '(부가세 포함 — 공급가액 ' + fmtWon(r.supply) + ' + 부가세 ' + fmtWon(r.vat) + ', 세금계산서 발행)';

    var docs;
    if (r.method === 'other') docs = '신분증 사본과 통장 사본 — 기타소득 원천징수 처리에 필요합니다.';
    else if (r.method === 'business') docs = '사업자등록증 사본 — 사업소득 원천징수 처리에 필요합니다.';
    else docs = '사업자등록증 사본과 세금계산서 발행 정보(상호·사업자번호·이메일) — 세금계산서 발행에 필요합니다.';

    return {
      ev: ev, r: r, settle: settle, docs: docs,
      name: ev.name || '행사명',
      speaker: ev.speaker || '강사님',
      speakerOrg: ev.speakerOrg || '',
      manager: ev.manager || '담당자',
      managerContact: ev.managerContact || '',
      place: ev.place || '장소 미정',
      address: ev.address || '',
      placeFull: (ev.place || '장소 미정') + (ev.address ? ' (' + ev.address + ')' : ''),
      topic: ev.topic || '강연 주제',
      dateKo: ev.date ? dateKo(ev.date) : '',
      weekday: ev.date ? weekdayOf(ev.date) : '',
      time: time,
      dateLong: (ev.date ? dateKo(ev.date) + ' ' : '일시 미정 ') + time,
      range: t.total ? fmtMin(t.startMin) + '–' + fmtMin(t.endMin) : '',
      total: t.total,
      arrival: fmtMin(Math.max(0, t.startMin - 30)),
      deadlineStr: ev.deadline ? dateKo(ev.deadline) : '행사 7일 전까지',
      settleDueStr: ev.settleDue ? dateKo(ev.settleDue) + ' (영업일 기준)' : '강연 후 영업일 기준 7일 이내',
      parking: parking, waiting: waiting, memo: memo
    };
  }

  function buildTemplates(ev, channel) {
    var d = buildTemplateData(ev);
    var r = d.r;
    var blocks = settlementBlocks(ev, r);
    var kakao = channel === 'kakao';
    var sig = '\n\n' + d.manager + (d.managerContact ? '\n' + d.managerContact : '');

    /* 1. 첫 섭외 문의 */
    var t1;
    if (!kakao) {
      t1 = [
        '제목: [' + d.name + '] 강연 섭외 문의드립니다 (' + d.dateLong + ')',
        '',
        '안녕하세요, ' + d.speaker + '님.',
        d.name + ' 행사를 준비하는 담당자 ' + d.manager + '입니다.',
        '',
        d.dateLong + '에 열리는 ' + d.name + '에 ' + d.speaker + '님을 강연자로 모시고 싶어 연락드립니다.',
        '',
        '· 일시: ' + d.dateLong + (d.range ? ' (' + d.range + ', 총 ' + d.total + '분)' : ''),
        '· 장소: ' + d.placeFull,
        '· 주제(안): ' + d.topic,
        '· 강연료: ' + d.settle,
        '',
        '바쁘시겠지만 강연 가능 여부와 조율이 필요한 일정·조건이 있으시면 회신 부탁드립니다. 편하실 때 답장 주세요.',
        sig
      ].join('\n');
    } else {
      t1 = [
        '안녕하세요, ' + d.speaker + '님. ' + d.name + ' 담당자 ' + d.manager + '입니다.',
        d.dateLong + '에 열리는 행사에 ' + d.speaker + '님을 강연자로 모시고 싶어 연락드렸어요.',
        '',
        '· 일시: ' + d.dateLong,
        '· 장소: ' + d.placeFull,
        '· 주제(안): ' + d.topic,
        '· 강연료: ' + d.settle,
        '',
        '가능 여부와 간단한 조건만 회신 주시면 이어서 정리해 드릴게요. 감사합니다.',
        d.manager + (d.managerContact ? ' · ' + d.managerContact : '')
      ].join('\n');
    }

    /* 2. 강연 확정·사전 자료 요청 */
    var reqLines = [
      '1. 강사 프로필(소개서)과 사진 1장 — 행사 소개와 홍보물에 사용합니다.',
      '2. 강의안(PPT) 초안 — 화면·음향 사전 점검에 필요합니다.',
      '3. 강사 소개 멘트 1~2줄 — 사회자 소개에 사용합니다.',
      '4. ' + d.docs
    ].join('\n');
    var t2;
    if (!kakao) {
      t2 = [
        '제목: [' + d.name + '] 강연 확정 안내 및 사전 자료 요청',
        '',
        '안녕하세요, ' + d.speaker + '님.',
        d.name + ' 강연을 확정해 주셔서 감사합니다. 아래 내용으로 진행하고자 하오니 확인 부탁드립니다.',
        '',
        '· 일시: ' + d.dateLong + (d.range ? ' (' + d.range + ', 총 ' + d.total + '분)' : ''),
        '· 장소: ' + d.placeFull,
        '· 주제: ' + d.topic,
        '· 정산: ' + d.settle,
        '',
        '행사 안내와 현장 준비를 위해 아래 자료를 ' + d.deadlineStr + '까지 보내 주시면 감사하겠습니다.',
        reqLines,
        '',
        '자료는 이 메일로 회신해 주시면 됩니다. 변경이 필요한 부분이 있으면 편하게 말씀해 주세요.',
        sig
      ].join('\n');
    } else {
      t2 = [
        '안녕하세요, ' + d.speaker + '님! ' + d.name + ' 강연 확정해 주셔서 감사합니다.',
        '',
        '· 일시: ' + d.dateLong + (d.range ? ' (' + d.range + ')' : ''),
        '· 장소: ' + d.placeFull,
        '· 주제: ' + d.topic,
        '· 정산: ' + d.settle,
        '',
        '행사 준비를 위해 ' + d.deadlineStr + '까지 아래 자료를 보내 주시면 감사하겠습니다.',
        reqLines,
        '',
        '이 대화로 회신해 주시면 됩니다. 감사합니다!'
      ].join('\n');
    }

    /* 3. D-1 리마인더 */
    var t3;
    if (!kakao) {
      t3 = [
        '제목: [' + d.name + '] 내일 강연 안내 — 도착 시간·주차·대기실',
        '',
        '안녕하세요, ' + d.speaker + '님. 내일 ' + d.name + ' 강연 안내드립니다.',
        '',
        '· 일시: 내일(' + d.weekday + ') ' + (d.time ? d.time + ' 시작' : '시간 추후 안내') ,
        '· 도착: ' + d.arrival + '까지 도착 부탁드립니다. (음향·자료 점검)',
        '· 장소: ' + d.placeFull,
        '· 주차: ' + d.parking,
        '· 대기실: ' + d.waiting,
        '· 발표 장비: 현장 노트북과 HDMI 케이블을 준비해 두겠습니다. 사용하시는 포인터나 젠더가 있으면 챙겨 주세요.',
        '· 현장 담당자: ' + d.manager + (d.managerContact ? ' ' + d.managerContact : ''),
        '',
        '오시는 길이나 주차 문의가 있으시면 언제든 연락 주세요. 내일 뵙겠습니다.',
        sig
      ].join('\n');
    } else {
      t3 = [
        '안녕하세요, ' + d.speaker + '님! 내일 ' + d.name + ' 강연 안내드려요.',
        '',
        '· 일시: 내일(' + d.weekday + ') ' + (d.time || '') + ' 시작 / ' + d.arrival + '까지 도착',
        '· 장소: ' + d.placeFull,
        '· 주차: ' + d.parking,
        '· 대기실: ' + d.waiting,
        '· 현장 담당: ' + d.manager + (d.managerContact ? ' ' + d.managerContact : ''),
        '· 발표 장비: 노트북·HDMI 준비해 둘게요. 사용하시는 포인터가 있으면 챙겨 주세요.',
        '',
        '내일 뵙겠습니다. 오시는 길 문의 있으시면 편하게 연락 주세요!'
      ].join('\n');
    }

    /* 4. 강연 후 감사·정산 안내 */
    var t4;
    if (!kakao) {
      t4 = [
        '제목: [' + d.name + '] 강연 감사합니다 — 정산 안내',
        '',
        '안녕하세요, ' + d.speaker + '님.',
        (d.dateKo ? d.dateKo + ' ' : '') + d.name + ' 강연이 잘 마무리되었습니다. 함께해 주셔서 감사합니다.',
        '',
        '정산은 아래와 같이 진행합니다.',
        '· ' + blocks.feeLine,
        '· ' + blocks.taxLine,
        '· ' + blocks.payLine,
        '· 입금 예정일: ' + d.settleDueStr,
        '',
        blocks.noteLine,
        '다음 행사에서도 뵙기를 기대하겠습니다. 감사합니다.',
        sig
      ].join('\n');
    } else {
      t4 = [
        '안녕하세요, ' + d.speaker + '님! 오늘 ' + d.name + ' 강연 감사했습니다.',
        '',
        '정산은 아래와 같이 진행할게요.',
        '· ' + blocks.feeLine,
        '· ' + blocks.taxLine,
        '· ' + blocks.payLine,
        '· 입금 예정일: ' + d.settleDueStr,
        '',
        blocks.noteLine,
        '다음 행사에서도 뵙기를 기대하겠습니다. 감사합니다!'
      ].join('\n');
    }

    return [
      { key: 'inquiry', title: '첫 섭외 문의', desc: kakao ? '카톡용 — 강연 가능 여부와 조건을 묻는 첫 연락' : '메일용 — 강연 가능 여부와 조건을 묻는 첫 연락', text: t1 },
      { key: 'confirm', title: '강연 확정·사전 자료 요청', desc: '확정 감사 인사와 프로필·강의안·정산 서류 요청', text: t2 },
      { key: 'remind', title: 'D-1 리마인더', desc: '도착 시간·주차·대기실·현장 연락처 안내', text: t3 },
      { key: 'thanks', title: '강연 후 감사·정산 안내', desc: '감사 인사와 원천세·실지급액·입금 예정일 안내', text: t4 }
    ];
  }

  function renderTplOutput(ev) {
    var out = $('#tplOutput');
    if (!out) return;
    if (!ev) {
      out.innerHTML = '<div class="card tpl-card"><div class="tpl-title"><h3>행사를 먼저 추가해 주세요</h3></div><p class="tpl-desc" style="margin-top:6px">‘행사·섭외 보드’에서 행사를 만들면 이 자리에 섭외·안내 문구 4종이 자동으로 만들어집니다.</p></div>';
      return;
    }
    var tpls = buildTemplates(ev, state.ui.tplChannel);
    out.innerHTML = tpls.map(function (t, i) {
      return '<article class="card tpl-card" data-tpl="' + t.key + '">' +
        '<div class="tpl-head">' +
          '<div class="tpl-title"><span class="tpl-num">' + (i + 1) + '</span><div><h3>' + esc(t.title) + '</h3><p class="tpl-desc">' + esc(t.desc) + ' · ' + t.text.length + '자</p></div></div>' +
          '<button class="btn btn-sm tpl-copy" type="button" data-copy="' + t.key + '"><svg class="ic" aria-hidden="true"><use href="#i-copy"/></svg>복사</button>' +
        '</div>' +
        '<textarea class="tpl-text" data-text="' + t.key + '" spellcheck="false" aria-label="' + esc(t.title) + ' 문구">' + esc(t.text) + '</textarea>' +
      '</article>';
    }).join('');
    autoGrowAll();
  }
  function autoGrowAll() {
    $$('.tpl-text').forEach(function (ta) {
      ta.style.height = 'auto';
      ta.style.height = Math.max(120, ta.scrollHeight + 4) + 'px';
    });
  }

  function renderTpl() {
    var ev = selectedEvent();
    fillSelect($('#tplEventSelect'), ev ? ev.id : '', null);
    $$('.chan-btn').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-chan') === state.ui.tplChannel ? 'true' : 'false');
    });
    if (ev) {
      var map = {
        name: ev.name, date: ev.date, time: ev.time, place: ev.place, address: ev.address,
        speaker: ev.speaker, speakerOrg: ev.speakerOrg, topic: ev.topic,
        manager: ev.manager, managerContact: ev.managerContact, deadline: ev.deadline, settleDue: ev.settleDue, memo: ev.memo
      };
      Object.keys(map).forEach(function (k) {
        var el = $('[data-tf="' + k + '"]');
        if (el && document.activeElement !== el) el.value = map[k] || '';
      });
      var feeEl = $('[data-tf="fee"]');
      if (feeEl && document.activeElement !== feeEl) feeEl.value = ev.fee ? fmtComma(ev.fee) : '';
      var ftEl = $('[data-tf="feeType"]');
      if (ftEl) ftEl.value = ev.feeType || 'other';
    }
    renderTplOutput(ev);
  }

  /* ───────── JSON 백업·복원 ───────── */
  function exportJson() {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    downloadBlob(blob, 'lecture-ops-backup-' + todayStr() + '.json');
    toast('JSON 백업 파일을 저장했습니다');
  }
  function importJsonFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var p = JSON.parse(String(reader.result));
        if (!p || !Array.isArray(p.events)) throw new Error('형식');
        var ok = window.confirm('백업 파일의 행사 ' + p.events.length + '건으로 지금 자료를 바꿀까요? 현재 자료는 덮어씁니다.');
        if (!ok) return;
        var def = defaultState();
        state.events = p.events.map(normalizeEvent);
        state.ui.selectedEventId = state.events[0] ? state.events[0].id : '';
        state.ui.expanded = {};
        if (p.ui && p.ui.fee) state.ui.fee = Object.assign(def.ui.fee, p.ui.fee, { exp: Object.assign({ t: 0, l: 0, o: 0 }, p.ui.fee.exp || {}) });
        save();
        renderAll();
        toast('백업을 불러왔습니다 (행사 ' + state.events.length + '건)');
      } catch (err) {
        toast('백업 파일을 읽지 못했습니다. 이 앱에서 내보낸 JSON인지 확인해 주세요.');
      }
    };
    reader.readAsText(file);
  }

  /* ───────── 이벤트 연결 ───────── */
  function bindEvents() {
    /* 탭 */
    var tabbar = $('.tabbar-inner');
    tabbar.addEventListener('click', function (e) {
      var t = e.target.closest('.tab');
      if (t) activateTab(t.getAttribute('data-tab'));
    });
    tabbar.addEventListener('keydown', function (e) {
      var tabs = $$('.tab', tabbar);
      var idx = tabs.indexOf(document.activeElement);
      if (idx < 0) return;
      var next = -1;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      if (next >= 0) { e.preventDefault(); tabs[next].focus(); activateTab(tabs[next].getAttribute('data-tab')); }
    });

    /* 1. 보드 */
    $('#btnNewEvent').addEventListener('click', function () { openEventModal(null); });
    $('#eventsEmpty').addEventListener('click', function (e) {
      if (e.target.closest('[data-act="new-from-empty"]')) openEventModal(null);
    });
    $('#btnExportJson').addEventListener('click', exportJson);
    $('#btnImportJson').addEventListener('click', function () { $('#importFile').click(); });
    $('#importFile').addEventListener('change', function (e) {
      importJsonFile(e.target.files && e.target.files[0]);
      e.target.value = '';
    });
    $('#btnResetSample').addEventListener('click', function () {
      if (!window.confirm('기본 예시 데이터 3건으로 되돌릴까요? 지금 저장된 행사·큐시트·체크리스트가 모두 지워집니다.')) return;
      var keepTab = state.ui.tab;
      state = defaultState();
      state.ui.tab = keepTab;
      save();
      renderAll();
      activateTab(keepTab, true);
      toast('예시 데이터로 되돌렸습니다');
    });

    $('#statusFilters').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      state.ui.statusFilter = chip.getAttribute('data-filter');
      save();
      renderEvents();
    });

    $('#eventGrid').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var act = btn.getAttribute('data-act');
      if (act === 'check') return;
      var id = btn.getAttribute('data-id');
      var ev = findEvent(id);
      if (!ev) return;
      if (act === 'status') {
        var st = btn.getAttribute('data-status');
        if (ev.status !== st) {
          ev.status = st;
          save();
          renderEvents();
          toast('‘' + ev.name + '’ 상태 → ' + st);
        }
      } else if (act === 'toggle-checks') {
        state.ui.expanded[id] = !state.ui.expanded[id];
        save();
        renderEvents();
      } else if (act === 'cue') {
        state.ui.selectedEventId = id;
        save();
        activateTab('cue');
      } else if (act === 'tpl') {
        state.ui.selectedEventId = id;
        save();
        activateTab('tpl');
      } else if (act === 'edit') {
        openEventModal(ev);
      } else if (act === 'delete') {
        if (!window.confirm('‘' + ev.name + '’ 행사를 삭제할까요? 체크리스트와 큐시트도 함께 지워집니다.')) return;
        state.events = state.events.filter(function (x) { return x.id !== id; });
        delete state.ui.expanded[id];
        if (state.ui.selectedEventId === id) state.ui.selectedEventId = state.events[0] ? state.events[0].id : '';
        if (state.ui.fee.eventId === id) state.ui.fee.eventId = '';
        save();
        renderAll();
        toast('행사를 삭제했습니다');
      }
    });
    $('#eventGrid').addEventListener('change', function (e) {
      var cb = e.target.closest('input[data-act="check"]');
      if (!cb) return;
      var ev = findEvent(cb.getAttribute('data-id'));
      if (!ev) return;
      ev.checks[cb.getAttribute('data-key')] = cb.checked;
      save();
      var card = cb.closest('.event-card');
      var pr = eventProgress(ev);
      if (card) {
        var head = card.querySelector('.prog-head strong');
        var bar = card.querySelector('.prog-bar');
        var fill = card.querySelector('.prog-bar i');
        if (head) head.textContent = pr.done + '/' + pr.total + ' · ' + pr.pct + '%';
        if (fill) fill.style.width = pr.pct + '%';
        if (bar) bar.classList.toggle('is-full', pr.pct === 100);
      }
      renderEventsSummaryOnly();
    });

    /* 모달 */
    $('#eventForm').addEventListener('submit', submitEventForm);
    $('#eventModalClose').addEventListener('click', closeEventModal);
    $('#eventModalCancel').addEventListener('click', closeEventModal);
    $('#eventModal').addEventListener('click', function (e) { if (e.target === this) closeEventModal(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#eventModal').hidden) closeEventModal(); });
    $('#efFee').addEventListener('input', function () {
      var v = toNum(this.value);
      this.value = v ? fmtComma(v) : '';
    });

    /* 2. 큐시트 */
    $('#cueEventSelect').addEventListener('change', function () {
      if (!this.value) return;
      state.ui.selectedEventId = this.value;
      save();
      renderCue();
    });
    $('#cueStart').addEventListener('input', function () {
      var ev = selectedEvent();
      if (!ev) return;
      ev.cue.start = this.value || ev.time || '09:00';
      save();
      updateCueTimesOnly();
    });
    $('#cueList').addEventListener('input', function (e) {
      var el = e.target;
      var rowEl = el.closest('.cue-row');
      if (!rowEl) return;
      var ev = selectedEvent();
      if (!ev) return;
      var row = null;
      ev.cue.rows.forEach(function (r) { if (r.id === rowEl.getAttribute('data-id')) row = r; });
      if (!row) return;
      var f = el.getAttribute('data-f');
      if (f === 'min') {
        var v = parseInt(el.value, 10);
        if (isNaN(v) || v < 0) v = 0;
        if (v > 999) { v = 999; el.value = '999'; }
        row.min = v;
        save();
        updateCueTimesOnly();
      } else if (f === 'name' || f === 'owner' || f === 'note') {
        row[f] = el.value;
        save();
      }
    });
    $('#cueList').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn) return;
      var ev = selectedEvent();
      if (!ev) return;
      var id = btn.getAttribute('data-id');
      var idx = -1;
      ev.cue.rows.forEach(function (r, i) { if (r.id === id) idx = i; });
      if (idx < 0) return;
      var act = btn.getAttribute('data-act');
      if (act === 'up' && idx > 0) {
        var tmp = ev.cue.rows[idx - 1]; ev.cue.rows[idx - 1] = ev.cue.rows[idx]; ev.cue.rows[idx] = tmp;
      } else if (act === 'down' && idx < ev.cue.rows.length - 1) {
        var tmp2 = ev.cue.rows[idx + 1]; ev.cue.rows[idx + 1] = ev.cue.rows[idx]; ev.cue.rows[idx] = tmp2;
      } else if (act === 'del') {
        ev.cue.rows.splice(idx, 1);
      } else { return; }
      save();
      renderCue();
    });
    $('#cueAdd').addEventListener('click', function () {
      var ev = selectedEvent();
      if (!ev) { toast('행사를 먼저 추가해 주세요'); return; }
      ev.cue.rows.push({ id: uid('row'), name: '새 순서', min: 10, owner: '', note: '' });
      save();
      renderCue();
      var rows = $$('#cueList .cue-row');
      var last = rows[rows.length - 1];
      if (last) { var inp = last.querySelector('input[data-f="name"]'); if (inp) { inp.focus(); inp.select(); } last.scrollIntoView({ block: 'nearest' }); }
    });
    $('#cuePrint').addEventListener('click', function () {
      if (!selectedEvent()) { toast('행사를 먼저 추가해 주세요'); return; }
      buildPrintSheet();
      window.print();
    });
    $('#cuePng').addEventListener('click', exportCuePng);
    $('#cueCopy').addEventListener('click', function () {
      var ev = selectedEvent();
      if (!ev) { toast('행사를 먼저 추가해 주세요'); return; }
      copyText(cueText(ev)).then(function (ok) { toast(ok ? '큐시트 텍스트를 복사했습니다' : '복사하지 못했습니다. TXT 저장을 이용해 주세요'); });
    });
    $('#cueTxt').addEventListener('click', function () {
      var ev = selectedEvent();
      if (!ev) { toast('행사를 먼저 추가해 주세요'); return; }
      downloadBlob(new Blob(['\ufeff' + cueText(ev)], { type: 'text/plain;charset=utf-8' }), '큐시트_' + safeFileName(ev.name) + (ev.date ? '_' + ev.date : '') + '.txt');
      toast('큐시트 TXT를 저장했습니다');
    });

    /* 드래그 순서 조정 */
    var dragId = null;
    var list = $('#cueList');
    list.addEventListener('dragstart', function (e) {
      var row = e.target.closest('.cue-row');
      if (!row) return;
      dragId = row.getAttribute('data-id');
      row.classList.add('dragging');
      try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); } catch (err) {}
    });
    list.addEventListener('dragover', function (e) {
      if (!dragId) return;
      var row = e.target.closest('.cue-row');
      if (!row || row.getAttribute('data-id') === dragId) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = 'move'; } catch (err) {}
      $$('.cue-row', list).forEach(function (r) { r.classList.remove('drag-over'); });
      row.classList.add('drag-over');
    });
    list.addEventListener('drop', function (e) {
      if (!dragId) return;
      var row = e.target.closest('.cue-row');
      if (!row) return;
      e.preventDefault();
      var ev = selectedEvent();
      if (!ev) { dragId = null; return; }
      var from = -1, to = -1;
      ev.cue.rows.forEach(function (r, i) { if (r.id === dragId) from = i; if (r.id === row.getAttribute('data-id')) to = i; });
      if (from < 0 || to < 0 || from === to) { dragId = null; return; }
      var moved = ev.cue.rows.splice(from, 1)[0];
      ev.cue.rows.splice(to, 0, moved);
      dragId = null;
      save();
      renderCue();
      toast('순서를 옮겼습니다');
    });
    list.addEventListener('dragend', function () {
      dragId = null;
      $$('.cue-row', list).forEach(function (r) { r.classList.remove('dragging', 'drag-over'); });
    });

    /* 3. 강연료 계산기 */
    $$('input[name="feeMode"]').forEach(function (el) {
      el.addEventListener('change', function () {
        if (!this.checked) return;
        state.ui.fee.mode = this.value;
        save();
        updateFeeOutputs();
      });
    });
    $$('input[name="feeMethod"]').forEach(function (el) {
      el.addEventListener('change', function () {
        if (!this.checked) return;
        state.ui.fee.method = this.value;
        save();
        updateFeeOutputs();
      });
    });
    $('#feeAmount').addEventListener('input', function () {
      var v = toNum(this.value);
      state.ui.fee.amount = v;
      this.value = v ? fmtComma(v) : '';
      save();
      updateFeeOutputs();
    });
    $('#feeQuick').addEventListener('click', function (e) {
      var chip = e.target.closest('[data-amt]');
      if (!chip) return;
      var v = Number(chip.getAttribute('data-amt')) || 0;
      state.ui.fee.amount = v;
      $('#feeAmount').value = fmtComma(v);
      save();
      updateFeeOutputs();
    });
    [['#expTransport', 't'], ['#expLodging', 'l'], ['#expOther', 'o']].forEach(function (pair) {
      $(pair[0]).addEventListener('input', function () {
        var v = toNum(this.value);
        state.ui.fee.exp[pair[1]] = v;
        this.value = v ? fmtComma(v) : '0';
        save();
        updateFeeOutputs();
      });
    });
    $('#feeEventSelect').addEventListener('change', function () {
      var ev = findEvent(this.value);
      state.ui.fee.eventId = this.value || '';
      if (ev) {
        state.ui.fee.mode = 'gross';
        state.ui.fee.method = ev.feeType || 'other';
        state.ui.fee.amount = ev.fee || 0;
        save();
        renderFee();
        toast('‘' + ev.name + '’ 강연료를 불러왔습니다');
      } else {
        save();
      }
    });

    /* 4. 문구 템플릿 */
    $('#tplJump').addEventListener('click', function () {
      var out = $('#tplOutput');
      if (out) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('#tplEventSelect').addEventListener('change', function () {
      if (!this.value) return;
      state.ui.selectedEventId = this.value;
      save();
      renderTpl();
    });
    $$('.chan-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        state.ui.tplChannel = this.getAttribute('data-chan');
        save();
        $$('.chan-btn').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        renderTplOutput(selectedEvent());
      });
    });
    $('.tpl-form').addEventListener('input', function (e) {
      var el = e.target.closest('[data-tf]');
      if (!el) return;
      var ev = selectedEvent();
      if (!ev) return;
      var f = el.getAttribute('data-tf');
      if (f === 'fee') {
        ev.fee = toNum(el.value);
      } else if (f === 'feeType') {
        ev.feeType = el.value;
      } else {
        ev[f] = el.value;
      }
      save();
      renderTplOutput(ev);
      renderEventsSummaryOnly();
    });
    $('.tpl-form').addEventListener('change', function (e) {
      var el = e.target.closest('[data-tf="fee"]');
      if (el) el.value = selectedEvent() && selectedEvent().fee ? fmtComma(selectedEvent().fee) : '';
    });
    $('#tplOutput').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-copy]');
      if (!btn) return;
      var key = btn.getAttribute('data-copy');
      var ta = $('.tpl-text[data-text="' + key + '"]', this);
      if (!ta) return;
      copyText(ta.value).then(function (ok) {
        if (!ok) { toast('복사하지 못했습니다. 문구를 길게 눌러 직접 복사해 주세요'); return; }
        btn.classList.add('is-copied');
        var old = btn.innerHTML;
        btn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>복사됨';
        setTimeout(function () { btn.classList.remove('is-copied'); btn.innerHTML = old; }, 1600);
        toast('문구를 복사했습니다');
      });
    });
    $('#tplOutput').addEventListener('input', function (e) {
      var ta = e.target.closest('.tpl-text');
      if (!ta) return;
      ta.style.height = 'auto';
      ta.style.height = Math.max(120, ta.scrollHeight + 4) + 'px';
    });

    /* 인쇄 */
    window.addEventListener('beforeprint', function () { if (selectedEvent()) buildPrintSheet(); });
  }

  function renderEventsSummaryOnly() {
    /* 문구 폼에서 강연료를 고치면 보드 요약만 조용히 갱신 */
    var summary = $('#eventsSummary');
    if (!summary) return;
    var today = startOfDay(new Date());
    var counts = { '섭외중': 0, '확정': 0, '자료수령': 0, '완료': 0 };
    var upcoming = 0, pctSum = 0;
    state.events.forEach(function (e) {
      counts[e.status] = (counts[e.status] || 0) + 1;
      var d = parseDate(e.date);
      if (e.status !== '완료' && d && startOfDay(d) >= today) upcoming += 1;
      pctSum += eventProgress(e).pct;
    });
    var avg = state.events.length ? Math.round(pctSum / state.events.length) : 0;
    summary.textContent = state.events.length
      ? '예정 ' + upcoming + '건 · 섭외중 ' + counts['섭외중'] + ' · 확정 ' + counts['확정'] + ' · 자료수령 ' + counts['자료수령'] + ' · 완료 ' + counts['완료'] + ' · 체크리스트 평균 ' + avg + '%'
      : '아직 등록한 행사가 없습니다. 새 행사로 첫 행사를 추가해 보세요.';
  }

  function renderAll() {
    renderEvents();
    renderCue();
    renderFee();
    renderTpl();
  }

  function registerSW() {
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  function init() {
    state = loadState();
    bindEvents();
    renderAll();
    activateTab(state.ui.tab || 'events', true);
    registerSW();
    /* PC 단독 파일(file://)에서 상대 링크 클릭으로 빈 페이지가 뜨지 않게 */
    if (location.protocol === 'file:') {
      document.addEventListener('click', function (e) {
        var a = e.target.closest ? e.target.closest('a[href="./index.html"], a[href="index.html"], a[href="intro.html"], a[href="#"]') : null;
        if (a && (a.getAttribute('href') === './index.html' || a.getAttribute('href') === 'index.html' || a.getAttribute('href') === 'intro.html' || a.getAttribute('href') === '#')) e.preventDefault();
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
