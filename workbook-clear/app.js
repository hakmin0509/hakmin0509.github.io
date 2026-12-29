/* 다 푼 문제집 정리 코치 · Workbook Clear
   가입·서버 없이 브라우저에서만 동작하는 문제집 정리·폐기 판정 앱.
   모든 판정은 체크리스트 응답에 따라 결정적으로 계산하며, 데이터는 localStorage에만 저장합니다. */
(function () {
  'use strict';

  var STORAGE_KEY = 'workbook-clear-v1';
  var APP_ID = 'workbook-clear';
  var TABS = ['shelf', 'clear', 'archive', 'report'];
  var SUBJECTS = ['국어', '수학', '영어', '탐구', '기타'];
  var SUBJECT_CLASS = { '국어': 'sub-korean', '수학': 'sub-math', '영어': 'sub-english', '탐구': 'sub-science', '기타': 'sub-other' };
  var STATUS_KEYS = ['active', 'done', 'cleared'];
  var STATUS_LABEL = { active: '풀고 있음', done: '다 풀었음 · 정리 대기', cleared: '폐기·정리 완료' };
  var METHOD_LABEL = { recycle: '분리수거 폐기', photo: '핵심 페이지만 찍고 폐기', sell: '알라딘·당근 중고 판매', keep: '시험 끝날 때까지 보관' };
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

  var VERDICTS = {
    recycle: { emoji: '🗑️', title: '바로 분리수거 폐기', cls: 'v-recycle', sub: '회독도 끝났고 오답·필기도 정리했어요. 종이는 분리수거함으로 보내면 돼요.' },
    photo: { emoji: '📸', title: '핵심 페이지만 찍고 폐기', cls: 'v-photo', sub: '오답이나 필기를 아직 다 옮기지 못했어요. 핵심 페이지만 사진으로 남기고 버리세요.' },
    keep: { emoji: '📦', title: '시험 끝날 때까지 보관', cls: 'v-keep', sub: '아직 버리기 일러요. 책장 한쪽에 두고 시험 끝난 뒤 다시 확인하세요.' },
    sell: { emoji: '💸', title: '알라딘·당근 중고 판매', cls: 'v-sell', sub: '상태가 깨끗해요. 중고로 팔면 책값 일부를 돌려받을 수 있어요.' }
  };

  var DOI = {
    annes: '10.59720/22-219',
    mateo: '10.1108/md-02-2013-0084',
    murray: '10.1007/s10648-025-10035-1',
    pashler: '10.1037/0278-7393.29.6.1051'
  };

  var VERDICT_EVIDENCE = {
    recycle: '정리된 책상에서 고등학생 89%가 더 집중된다고 답했고(Annes et al., 2023 · <a href="https://doi.org/' + DOI.annes + '" target="_blank" rel="noopener noreferrer">DOI ' + DOI.annes + '</a>), 어수선한 책상에서 성실한 사람일수록 실수가 늘었어요(Mateo et al., 2013 · <a href="https://doi.org/' + DOI.mateo + '" target="_blank" rel="noopener noreferrer">DOI ' + DOI.mateo + '</a>).',
    sell: '정리된 책상에서 고등학생 89%가 더 집중된다고 답했고(Annes et al., 2023 · <a href="https://doi.org/' + DOI.annes + '" target="_blank" rel="noopener noreferrer">DOI ' + DOI.annes + '</a>), 어수선한 책상에서 성실한 사람일수록 실수가 늘었어요(Mateo et al., 2013 · <a href="https://doi.org/' + DOI.mateo + '" target="_blank" rel="noopener noreferrer">DOI ' + DOI.mateo + '</a>).',
    photo: '틀린 문항도 시차를 두고 교정 피드백과 다시 보면 장기 기억이 크게 좋아져요(Pashler et al., 2003 · <a href="https://doi.org/' + DOI.pashler + '" target="_blank" rel="noopener noreferrer">DOI ' + DOI.pashler + '</a>). 간격 반복 복습은 수학에서도 효과적이에요(전체 g=0.28, 단독 학습 g=0.43 · Murray et al., 2025 · <a href="https://doi.org/' + DOI.murray + '" target="_blank" rel="noopener noreferrer">DOI ' + DOI.murray + '</a>).',
    keep: '다음 시험·수능 연계 교재는 한곳에 모아 두고 시험 뒤 다시 판정하세요. 어수선한 책상에서 성실한 사람일수록 실수가 늘었다는 연구가 있어요(Mateo et al., 2013 · <a href="https://doi.org/' + DOI.mateo + '" target="_blank" rel="noopener noreferrer">DOI ' + DOI.mateo + '</a>).'
  };

  var EVIDENCE = [
    {
      tag: '정리 습관',
      title: 'The effect of workspace tidiness on schoolwork performance of high school students',
      cite: 'Annes, Taylor & Hallock (2023) · Journal of Emerging Investigators, 6(5)',
      finding: '고등학생 23명에게 정리된 책상과 어수선한 책상에서 각각 비슷한 난이도의 수학 시험을 보게 했어요. 시험 점수 차이는 통계적으로 유의하지 않았지만(p=0.175), 사후 설문에서 학생 85%가 어수선한 책상에서 스트레스를 느꼈고 89%가 정리된 환경에서 더 집중된다고 답했습니다.',
      apply: '다 푼 문제집을 책상 옆에 쌓아 두지 말고, 판정을 통과한 책은 바로 비우도록 이 앱의 버리기 판정과 비움 리포트에 반영했습니다.',
      dois: [DOI.annes]
    },
    {
      tag: '실수 예방',
      title: 'Effects of tidy/messy work environment on human accuracy',
      cite: 'Mateo, Hernández, Jaca & Blazsek (2013) · Management Decision, 51(9), 1861–1877',
      finding: '참가자 80명을 정리된 환경과 어수선한 환경에 나눠 과제를 수행하게 했어요. 성실한(conscientious) 사람일수록 어수선한 책상에서 실수(오류)가 더 많이 늘었습니다.',
      apply: '다 푼 책이라고 쌓아 둔 문제집이 공부 자리의 정확도를 떨어뜨릴 수 있어, 버리기 판정의 "바로 분리수거 폐기"·"시험 끝날 때까지 보관" 안내에 근거로 넣었습니다.',
      dois: [DOI.mateo]
    },
    {
      tag: '간격 복습',
      title: 'A Meta-analytic Review of the Effectiveness of Spacing and Retrieval Practice for Mathematics Learning',
      cite: 'Murray, Horner & Göbel (2025) · Educational Psychology Review, 37(3)',
      finding: '수학 학습 연구 27편(효과크기 53개) 메타분석. 몰아서 한 번에 하는 학습보다 간격을 두고 다시 꺼내 보는 복습이 더 효과적이었어요. 전체 효과크기는 g=0.28, 단독 학습 설계에서는 g=0.43이었습니다.',
      apply: '두꺼운 문제집 전체를 붙잡지 말고, 핵심 오답 페이지만 사진으로 남겨 간격을 두고 다시 보고 나머지 종이는 버리도록 "핵심 페이지만 찍고 폐기" 판정을 만들었습니다.',
      dois: [DOI.murray]
    },
    {
      tag: '오답 보관',
      title: 'Is temporal spacing of tests helpful even when it inflates error rates?',
      cite: 'Pashler, Zarow & Triplett (2003) · Journal of Experimental Psychology: Learning, Memory, and Cognition, 29(6), 1051–1057',
      finding: '시험을 한 번에 몰아 보는 것보다 시간 간격을 두고 반복하면, 교정 피드백을 다시 볼 때 장기 기억이 크게 향상됐어요. 간격을 둔 조건에서 처음에는 오답률이 높아도 최종 기억은 더 좋았습니다.',
      apply: '틀린 문항을 그냥 버리지 않고 사진 보관함에 모아 두었다가 시차를 두고 다시 보도록 돕습니다.',
      dois: [DOI.pashler]
    }
  ];

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }
  function todayISO(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function weekdayKo(d) { return WEEKDAYS[d.getDay()]; }
  function fmtKg(n) {
    var v = Math.round((Number(n) || 0) * 10) / 10;
    return String(v);
  }
  function fmtKB(bytes) {
    bytes = Number(bytes) || 0;
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(1) + ' MB';
    return Math.max(0, Math.round(bytes / 1024)) + ' KB';
  }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function estimateWeight(pages) {
    return Math.round((0.12 + (Number(pages) || 0) * 0.0024) * 10) / 10;
  }

  /* ---------- state ---------- */
  var state = { books: [], archive: [] };
  var shelfFilter = 'all';
  var shelfSubject = 'all';
  var archiveFilter = 'all';
  var selectedBookId = null;
  var wz = { step: 1, reads: '1', blank: 'no', c1: 'yes', c2: 'yes', c3: 'no', c4: 'no', verdict: null };
  var pendingPhotos = [];
  var toastTimer = null;
  var lastFocus = null;

  function seedBooks() {
    return [
      { id: 'seed-1', subject: '수학', grade: '고3', title: '수능특강 수학Ⅰ', pages: 312, units: 8, progressPct: 100, status: 'done', weightKg: 0.9, weightEstimated: false, memo: '1회독 완료 · 오답은 수학 노트에 정리', createdAt: '2026-12-01', clearedAt: null, clearedMethod: null },
      { id: 'seed-2', subject: '수학', grade: '고1', title: '쎈 수학 상', pages: 376, units: 12, progressPct: 100, status: 'done', weightKg: 1.0, weightEstimated: false, memo: '모든 문제 풀이 완료', createdAt: '2026-12-02', clearedAt: null, clearedMethod: null },
      { id: 'seed-3', subject: '영어', grade: '고3', title: '마더텅 수능기출 영어 독해', pages: 648, units: 30, progressPct: 100, status: 'done', weightKg: 1.5, weightEstimated: false, memo: '2회독 완료 · 빈 단원 없음', createdAt: '2026-12-03', clearedAt: null, clearedMethod: null },
      { id: 'seed-4', subject: '국어', grade: '고2 2학기', title: '자이스토리 국어 기본', pages: 480, units: 20, progressPct: 64, status: 'active', weightKg: 1.1, weightEstimated: false, memo: '문학 단원 3개 남음', createdAt: '2026-12-04', clearedAt: null, clearedMethod: null },
      { id: 'seed-5', subject: '탐구', grade: '고1', title: '완자 통합과학', pages: 320, units: 9, progressPct: 100, status: 'cleared', weightKg: 0.8, weightEstimated: false, memo: '1회독 후 핵심 페이지만 사진 보관', createdAt: '2026-11-20', clearedAt: '2026-12-20', clearedMethod: 'recycle' },
      { id: 'seed-6', subject: '수학', grade: '고2', title: '개념원리 미적분', pages: 288, units: 7, progressPct: 35, status: 'active', weightKg: 0.7, weightEstimated: false, memo: '', createdAt: '2026-12-05', clearedAt: null, clearedMethod: null }
    ];
  }

  function seedData() { return { books: seedBooks(), archive: [] }; }

  function normalizeBook(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var title = typeof raw.title === 'string' ? raw.title.trim() : '';
    if (!title) return null;
    var subject = SUBJECTS.indexOf(raw.subject) >= 0 ? raw.subject : '기타';
    var pages = Math.round(Number(raw.pages));
    if (!(pages >= 1)) pages = 300;
    pages = clamp(pages, 1, 2000);
    var units = Math.round(Number(raw.units));
    if (!(units >= 1)) units = 10;
    units = clamp(units, 1, 100);
    var progressPct = clamp(Math.round(Number(raw.progressPct) || 0), 0, 100);
    var status = STATUS_KEYS.indexOf(raw.status) >= 0 ? raw.status : (progressPct >= 100 ? 'done' : 'active');
    if (status === 'active' && progressPct >= 100) status = 'done';
    if (status === 'cleared') progressPct = 100;
    var weightKg = Number(raw.weightKg);
    var weightEstimated = !!raw.weightEstimated;
    if (!(weightKg > 0)) { weightKg = estimateWeight(pages); weightEstimated = true; }
    weightKg = Math.round(weightKg * 10) / 10;
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid('b'),
      subject: subject,
      grade: typeof raw.grade === 'string' ? raw.grade.trim().slice(0, 20) : '',
      title: title.slice(0, 60),
      pages: pages,
      units: units,
      progressPct: progressPct,
      status: status,
      weightKg: weightKg,
      weightEstimated: weightEstimated,
      memo: typeof raw.memo === 'string' ? raw.memo.slice(0, 100) : '',
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : todayISO(),
      clearedAt: status === 'cleared' ? (typeof raw.clearedAt === 'string' && raw.clearedAt ? raw.clearedAt : todayISO()) : null,
      clearedMethod: status === 'cleared' ? (typeof raw.clearedMethod === 'string' && METHOD_LABEL[raw.clearedMethod] ? raw.clearedMethod : 'recycle') : null
    };
  }

  function normalizePhoto(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (typeof raw.img !== 'string' || raw.img.indexOf('data:image/') !== 0) return null;
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid('p'),
      bookId: typeof raw.bookId === 'string' ? raw.bookId : '',
      title: (typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : '핵심 페이지').slice(0, 60),
      subject: SUBJECTS.indexOf(raw.subject) >= 0 ? raw.subject : '기타',
      memo: typeof raw.memo === 'string' ? raw.memo.slice(0, 100) : '',
      img: raw.img,
      w: Math.round(Number(raw.w) || 0),
      h: Math.round(Number(raw.h) || 0),
      bytes: Math.round(Number(raw.bytes) || 0),
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
    };
  }

  function parseDataObject(obj) {
    if (!obj || typeof obj !== 'object') return null;
    if (!Array.isArray(obj.books) || !Array.isArray(obj.archive)) return null;
    var books = obj.books.map(normalizeBook).filter(Boolean);
    var archive = obj.archive.map(normalizePhoto).filter(Boolean);
    return { books: books, archive: archive };
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, books: state.books, archive: state.archive }));
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadState() {
    var raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch (e) { raw = null; }
    if (raw) {
      try {
        var parsed = parseDataObject(JSON.parse(raw));
        if (parsed) { state = parsed; return; }
      } catch (e2) { /* fall through to seed */ }
    }
    state = seedData();
    saveState();
  }

  function isSeedBooks() {
    return state.books.length > 0 && state.books.every(function (b) { return String(b.id).indexOf('seed-') === 0; });
  }

  function findBook(id) {
    for (var i = 0; i < state.books.length; i++) if (state.books[i].id === id) return state.books[i];
    return null;
  }

  /* ---------- derived stats ---------- */
  function computeTotals() {
    var books = state.books;
    var total = books.length;
    var candidates = 0, cleared = 0, kg = 0, pages = 0, sumPct = 0, done = 0;
    books.forEach(function (b) {
      sumPct += b.progressPct;
      if (b.status === 'done') candidates++;
      if (b.progressPct >= 100) done++;
      if (b.status === 'cleared') { cleared++; kg += b.weightKg; pages += b.pages; }
    });
    return {
      total: total,
      candidates: candidates,
      cleared: cleared,
      kg: Math.round(kg * 10) / 10,
      pages: pages,
      done: done,
      avg: total ? Math.round(sumPct / total) : 0
    };
  }

  /* ---------- toast / modal ---------- */
  function showToast(msg) {
    var el = $('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  function openModal(el) {
    if (!el) return;
    lastFocus = document.activeElement;
    el.hidden = false;
    var focusable = el.querySelector('input:not([type=hidden]), select, textarea, button');
    if (focusable) setTimeout(function () { try { focusable.focus(); } catch (e) {} }, 30);
  }
  function closeModal(el) {
    if (!el) return;
    el.hidden = true;
    if (lastFocus && typeof lastFocus.focus === 'function') { try { lastFocus.focus(); } catch (e) {} }
  }

  /* ---------- tabs ---------- */
  function setTab(name, silent) {
    if (TABS.indexOf(name) < 0) name = 'shelf';
    TABS.forEach(function (t) {
      var btn = $('tab-' + t);
      var panel = $('panel-' + t);
      var on = t === name;
      if (btn) {
        btn.classList.toggle('active', on);
        btn.setAttribute('aria-selected', on ? 'true' : 'false');
        btn.tabIndex = on ? 0 : -1;
      }
      if (panel) panel.hidden = !on;
    });
    if (name === 'shelf') renderShelf();
    if (name === 'clear') { renderPicker(); renderWizard(); }
    if (name === 'archive') renderArchive();
    if (name === 'report') renderReport();
    if (!silent) {
      try { history.replaceState(null, '', '#' + name); } catch (e) {}
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function initialTab() {
    var h = (location.hash || '').replace('#', '');
    return TABS.indexOf(h) >= 0 ? h : 'shelf';
  }

  /* ---------- shelf ---------- */
  function bookCardHTML(b) {
    var prog = clamp(Math.round(b.progressPct), 0, 100);
    var badgeCls = SUBJECT_CLASS[b.subject] || 'sub-other';
    var statusCls = 'st-' + b.status;
    var metaParts = [];
    if (b.grade) metaParts.push(b.grade);
    metaParts.push(b.pages + '쪽');
    metaParts.push(b.units + '단원');
    metaParts.push(fmtKg(b.weightKg) + ' kg' + (b.weightEstimated ? ' (예상)' : ''));
    var clearedInfo = '';
    if (b.status === 'cleared') {
      clearedInfo = '<p class="book-cleared-info">' + esc(b.clearedAt || '') + ' 정리 완료 · ' + esc(METHOD_LABEL[b.clearedMethod] || '정리 완료') + ' · ' + fmtKg(b.weightKg) + ' kg 비움</p>';
    }
    var memo = b.memo ? '<p class="book-memo">' + esc(b.memo) + '</p>' : '';
    var actions;
    if (b.status === 'cleared') {
      actions = '<button type="button" class="mini-btn" data-restore="' + esc(b.id) + '">정리 되돌리기</button>' +
        '<button type="button" class="mini-btn" data-edit-book="' + esc(b.id) + '">수정</button>' +
        '<button type="button" class="mini-btn danger" data-delete-book="' + esc(b.id) + '">삭제</button>';
    } else {
      actions = '<button type="button" class="mini-btn primary" data-judge="' + esc(b.id) + '">버리기 판정</button>' +
        '<button type="button" class="mini-btn" data-edit-book="' + esc(b.id) + '">수정</button>' +
        '<button type="button" class="mini-btn danger" data-delete-book="' + esc(b.id) + '">삭제</button>';
    }
    var pillText = b.status === 'done' ? '다 풀었음 · 정리 대기' : STATUS_LABEL[b.status];
    return '<li class="book-card' + (b.status === 'cleared' ? ' is-cleared' : '') + '" data-id="' + esc(b.id) + '" data-status="' + esc(b.status) + '">' +
      '<div class="book-top">' +
        '<span class="subject-badge ' + badgeCls + '">' + esc(b.subject) + '</span>' +
        '<div class="book-title-wrap"><h2 class="book-title">' + esc(b.title) + '</h2><p class="book-meta">' + esc(metaParts.join(' · ')) + '</p></div>' +
        '<span class="status-pill ' + statusCls + '">' + esc(pillText) + '</span>' +
      '</div>' +
      '<div class="progress-row">' +
        '<input type="range" class="prog-range" data-prog="' + esc(b.id) + '" id="prog-' + esc(b.id) + '" min="0" max="100" step="1" value="' + prog + '" aria-label="' + esc(b.title) + ' 진도율">' +
        '<span class="prog-value" id="prog-val-' + esc(b.id) + '">' + prog + '%</span>' +
      '</div>' +
      clearedInfo + memo +
      '<div class="book-actions">' + actions + '</div>' +
    '</li>';
  }

  function renderShelf() {
    var t = computeTotals();
    $('kpi-total').textContent = String(t.total);
    $('kpi-candidates').textContent = String(t.candidates);
    $('kpi-cleared').textContent = String(t.cleared);
    $('kpi-saved-kg').textContent = fmtKg(t.kg);
    $('kpi-saved-pages').textContent = String(t.pages);
    $('kpi-avg').textContent = String(t.avg);

    var counts = { all: t.total, active: 0, done: 0, cleared: 0 };
    state.books.forEach(function (b) { counts[b.status] = (counts[b.status] || 0) + 1; });
    $('cnt-all').textContent = String(counts.all);
    $('cnt-active').textContent = String(counts.active);
    $('cnt-done').textContent = String(counts.done);
    $('cnt-cleared').textContent = String(counts.cleared);
    all('#status-filters .chip').forEach(function (chip) {
      var on = chip.getAttribute('data-status') === shelfFilter;
      chip.classList.toggle('active', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var sel = $('subject-filter');
    if (sel && sel.value !== shelfSubject) sel.value = shelfSubject;

    var list = state.books.filter(function (b) {
      return (shelfFilter === 'all' || b.status === shelfFilter) && (shelfSubject === 'all' || b.subject === shelfSubject);
    });
    $('shelf-count').textContent = list.length + '권';
    var listEl = $('book-list');
    listEl.innerHTML = list.map(bookCardHTML).join('');
    var empty = $('shelf-empty');
    empty.hidden = list.length > 0;
    if (list.length === 0) {
      if (state.books.length === 0) {
        $('shelf-empty-title').textContent = '아직 등록한 문제집이 없어요';
        $('shelf-empty-text').textContent = '문제집을 추가하면 진도율·폐기 후보·비운 무게를 자동으로 계산해 드려요.';
      } else {
        $('shelf-empty-title').textContent = '이 조건에 맞는 문제집이 없어요';
        $('shelf-empty-text').textContent = '상태 필터나 과목을 바꿔서 다시 찾아보세요.';
      }
    }
    $('seed-note').hidden = !isSeedBooks();
  }

  function onShelfClick(e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var judge = btn.getAttribute('data-judge');
    var edit = btn.getAttribute('data-edit-book');
    var del = btn.getAttribute('data-delete-book');
    var restore = btn.getAttribute('data-restore');
    if (judge) {
      selectBookForWizard(judge);
      setTab('clear');
      showToast('버리기 판정을 시작해요. 1단계부터 답해 주세요.');
    } else if (edit) {
      openBookModal(findBook(edit));
    } else if (del) {
      var b = findBook(del);
      if (!b) return;
      if (!window.confirm('"' + b.title + '" 문제집을 책장에서 삭제할까요?')) return;
      state.books = state.books.filter(function (x) { return x.id !== del; });
      if (selectedBookId === del) { selectedBookId = null; wz.verdict = null; }
      saveState();
      renderAll();
      showToast('문제집을 삭제했어요');
    } else if (restore) {
      var rb = findBook(restore);
      if (!rb) return;
      rb.status = 'active';
      rb.progressPct = 90;
      rb.clearedAt = null;
      rb.clearedMethod = null;
      saveState();
      renderAll();
      showToast('"' + rb.title + '"을(를) 풀고 있음으로 되돌렸어요');
    }
  }

  function onShelfRangeInput(e) {
    var input = e.target;
    if (!input || !input.getAttribute || !input.getAttribute('data-prog')) return;
    var id = input.getAttribute('data-prog');
    var b = findBook(id);
    if (!b) return;
    b.progressPct = clamp(Math.round(parseFloat(input.value) || 0), 0, 100);
    var label = $('prog-val-' + id);
    if (label) label.textContent = b.progressPct + '%';
  }

  function onShelfRangeChange(e) {
    var input = e.target;
    if (!input || !input.getAttribute || !input.getAttribute('data-prog')) return;
    var id = input.getAttribute('data-prog');
    var b = findBook(id);
    if (!b) return;
    b.progressPct = clamp(Math.round(parseFloat(input.value) || 0), 0, 100);
    var moved = null;
    if (b.progressPct >= 100 && b.status === 'active') { b.status = 'done'; moved = 'done'; }
    else if (b.progressPct < 100 && b.status === 'done') { b.status = 'active'; moved = 'active'; }
    saveState();
    renderShelf();
    if (moved === 'done') showToast('진도율 100% → 다 풀었음(정리 대기)으로 옮겼어요');
    if (moved === 'active') showToast('진도율 ' + b.progressPct + '% → 풀고 있음으로 되돌렸어요');
  }

  /* ---------- book modal ---------- */
  function showBookError(msg) {
    var el = $('book-error');
    if (!msg) { el.hidden = true; el.textContent = ''; return; }
    el.textContent = msg;
    el.hidden = false;
  }

  function openBookModal(book) {
    showBookError('');
    $('book-modal-title').textContent = book ? '문제집 수정' : '문제집 추가';
    $('f-id').value = book ? book.id : '';
    $('f-title').value = book ? book.title : '';
    $('f-subject').value = book ? book.subject : '수학';
    $('f-grade').value = book ? (book.grade || '') : '';
    $('f-pages').value = book ? String(book.pages) : '300';
    $('f-units').value = book ? String(book.units) : '10';
    $('f-weight').value = book && !book.weightEstimated ? String(book.weightKg) : '';
    $('f-progress').value = book ? String(book.progressPct) : '0';
    $('f-progress-label').textContent = (book ? book.progressPct : 0) + '%';
    $('f-status').value = book ? book.status : 'active';
    $('f-memo').value = book ? (book.memo || '') : '';
    openModal($('book-modal'));
  }

  function onBookFormSubmit(e) {
    e.preventDefault();
    var id = $('f-id').value;
    var title = ($('f-title').value || '').trim();
    var pages = parseInt($('f-pages').value, 10);
    var units = parseInt($('f-units').value, 10);
    var err = '';
    if (!title) err = '교재명을 입력해 주세요.';
    else if (!(pages >= 1 && pages <= 2000)) err = '총 페이지는 1~2000 사이로 입력해 주세요.';
    else if (!(units >= 1 && units <= 100)) err = '총 단원 수는 1~100 사이로 입력해 주세요.';
    if (err) { showBookError(err); return; }

    var weightRaw = ($('f-weight').value || '').trim();
    var weightKg, estimated = false;
    if (weightRaw !== '') {
      weightKg = Math.round((parseFloat(weightRaw) || 0) * 10) / 10;
      if (!(weightKg > 0)) { weightKg = estimateWeight(pages); estimated = true; }
      if (weightKg > 5) weightKg = 5;
    } else {
      weightKg = estimateWeight(pages);
      estimated = true;
    }
    var progressPct = clamp(Math.round(parseFloat($('f-progress').value) || 0), 0, 100);
    var status = $('f-status').value;
    if (STATUS_KEYS.indexOf(status) < 0) status = 'active';
    if (progressPct >= 100 && status === 'active') status = 'done';
    if (status === 'cleared') progressPct = 100;

    var subject = SUBJECTS.indexOf($('f-subject').value) >= 0 ? $('f-subject').value : '기타';
    var grade = ($('f-grade').value || '').trim().slice(0, 20);
    var memo = ($('f-memo').value || '').trim().slice(0, 100);

    var existing = id ? findBook(id) : null;
    if (existing) {
      existing.title = title.slice(0, 60);
      existing.subject = subject;
      existing.grade = grade;
      existing.pages = pages;
      existing.units = units;
      existing.weightKg = weightKg;
      existing.weightEstimated = estimated;
      existing.progressPct = progressPct;
      existing.memo = memo;
      if (status === 'cleared' && existing.status !== 'cleared') {
        existing.clearedAt = todayISO();
        existing.clearedMethod = existing.clearedMethod || 'recycle';
      }
      if (status !== 'cleared') { existing.clearedAt = null; existing.clearedMethod = null; }
      existing.status = status;
    } else {
      state.books.push({
        id: uid('b'), subject: subject, grade: grade, title: title.slice(0, 60),
        pages: pages, units: units, progressPct: progressPct, status: status,
        weightKg: weightKg, weightEstimated: estimated, memo: memo,
        createdAt: todayISO(),
        clearedAt: status === 'cleared' ? todayISO() : null,
        clearedMethod: status === 'cleared' ? 'recycle' : null
      });
    }
    saveState();
    closeModal($('book-modal'));
    renderAll();
    showToast(existing ? '문제집 정보를 수정했어요' : '문제집을 책장에 추가했어요');
  }

  /* ---------- clear check wizard ---------- */
  function sortedForPicker() {
    var order = { done: 0, active: 1, cleared: 2 };
    return state.books.slice().sort(function (a, b) {
      var d = (order[a.status] || 0) - (order[b.status] || 0);
      if (d !== 0) return d;
      return (b.progressPct || 0) - (a.progressPct || 0);
    });
  }

  function renderPicker() {
    var ul = $('picker-list');
    if (!ul) return;
    if (state.books.length === 0) {
      ul.innerHTML = '<li class="picker-empty">책장에 문제집이 없어요. 내 책장 탭에서 먼저 추가해 주세요.</li>';
      return;
    }
    ul.innerHTML = sortedForPicker().map(function (b) {
      var cls = SUBJECT_CLASS[b.subject] || 'sub-other';
      var tail = b.status === 'cleared' ? '완료' : b.progressPct + '%';
      return '<li><button type="button" class="picker-item' + (b.id === selectedBookId ? ' active' : '') + '" data-pick="' + esc(b.id) + '" aria-pressed="' + (b.id === selectedBookId ? 'true' : 'false') + '">' +
        '<span class="subject-badge ' + cls + '">' + esc(b.subject) + '</span>' +
        '<span class="pi-title">' + esc(b.title) + '</span>' +
        '<span class="pi-prog">' + esc(tail) + '</span>' +
      '</button></li>';
    }).join('');
  }

  function selectBookForWizard(id) {
    selectedBookId = id;
    wz = { step: 1, reads: '1', blank: 'no', c1: 'yes', c2: 'yes', c3: 'no', c4: 'no', verdict: null };
  }

  function decide(book, a) {
    var reasons = [];
    if (a.reads === '0' || a.blank === 'yes') {
      if (a.reads === '0') reasons.push('0회독(풀다 말았음)이라 아직 다 푼 문제집이 아니에요.');
      if (a.blank === 'yes') reasons.push('손대지 않은 빈 단원이 있어 지금 버리면 나중에 다시 사야 해요.');
      reasons.push('빈 단원을 채우고 1회독을 끝낸 뒤 다시 판정해 보세요.');
      return { key: 'keep', reasons: reasons };
    }
    if (a.c3 === 'yes') {
      return { key: 'keep', reasons: [
        '다음 시험·수능과 연계되는 교재예요.',
        '연계 교재는 시험 직전에 다시 펼칠 일이 많아 보관을 추천해요.',
        '시험이 끝난 뒤 다시 판정하면 그때는 비울 수 있어요.'
      ] };
    }
    if (a.c1 !== 'yes' || a.c2 !== 'yes') {
      if (a.c1 !== 'yes') reasons.push('오답 문제를 아직 오답노트·앱으로 따로 옮기지 않았어요.');
      if (a.c2 !== 'yes') reasons.push('중요한 필기·개념 포스트잇을 아직 챙기지 않았어요.');
      reasons.push('핵심 페이지만 촬영해 사진 보관함에 남기면 종이는 버려도 돼요.');
      if (a.c4 === 'yes') reasons.push('사진으로 남긴 뒤에는 깨끗한 책이라 중고 판매도 가능해요.');
      return { key: 'photo', reasons: reasons };
    }
    if (a.c4 === 'yes') {
      return { key: 'sell', reasons: [
        '1회독 이상 끝내고 오답·필기도 정리했어요.',
        '다음 시험·수능 연계 교재가 아니에요.',
        '책 상태가 깨끗해 알라딘·당근마켓 중고 판매로 책값 일부를 돌려받을 수 있어요.'
      ] };
    }
    return { key: 'recycle', reasons: [
      '1회독 이상 끝내고 오답·필기 정리를 마쳤어요.',
      '다음 시험·수능 연계 교재가 아니에요.',
      '중고로 팔 정도로 깨끗하지 않으니 분리수거로 바로 비우는 게 좋아요.'
    ] };
  }

  function setRadio(name, value) {
    var inputs = all('input[name="' + name + '"]');
    inputs.forEach(function (inp) { inp.checked = inp.value === value; });
  }
  function getRadio(name) {
    var checked = document.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : '';
  }

  function renderWizard() {
    var book = selectedBookId ? findBook(selectedBookId) : null;
    var empty = $('wizard-empty');
    var body = $('wizard-body');
    if (!book) {
      empty.hidden = false;
      body.hidden = true;
      return;
    }
    empty.hidden = true;
    body.hidden = false;

    var badge = $('wz-subject');
    badge.textContent = book.subject;
    badge.className = 'subject-badge ' + (SUBJECT_CLASS[book.subject] || 'sub-other');
    $('wz-title').textContent = book.title;
    var meta = [];
    if (book.grade) meta.push(book.grade);
    meta.push(book.pages + '쪽');
    meta.push(book.units + '단원');
    meta.push('진도율 ' + book.progressPct + '%');
    $('wz-meta').textContent = meta.join(' · ');
    $('wz-progress').textContent = book.progressPct + '%';

    [1, 2, 3].forEach(function (n) {
      var dot = $('step-dot-' + n);
      dot.classList.toggle('active', wz.step === n);
      dot.classList.toggle('done', wz.step > n);
      var sec = $('wz-step-' + n);
      sec.hidden = wz.step !== n;
    });

    setRadio('wz-reads', wz.reads);
    setRadio('wz-blank', wz.blank);
    setRadio('wz-c1', wz.c1);
    setRadio('wz-c2', wz.c2);
    setRadio('wz-c3', wz.c3);
    setRadio('wz-c4', wz.c4);

    if (wz.step === 3) {
      var res = decide(book, wz);
      wz.verdict = res.key;
      var v = VERDICTS[res.key];
      var box = $('verdict-box');
      box.className = 'verdict ' + v.cls;
      $('verdict-emoji').textContent = v.emoji;
      $('verdict-title').textContent = v.title;
      $('verdict-sub').textContent = v.sub;
      $('verdict-reasons').innerHTML = res.reasons.map(function (r) { return '<li>' + esc(r) + '</li>'; }).join('');
      $('verdict-evidence').innerHTML = '<strong>근거</strong> ' + VERDICT_EVIDENCE[res.key];

      var alreadyCleared = book.status === 'cleared';
      var banner = $('cleared-banner');
      if (alreadyCleared) {
        banner.hidden = false;
        banner.textContent = '이미 정리 완료된 문제집이에요 · ' + (book.clearedAt || '') + ' · ' + (METHOD_LABEL[book.clearedMethod] || '정리 완료') + ' · ' + fmtKg(book.weightKg) + ' kg 비움';
      } else {
        banner.hidden = true;
        banner.textContent = '';
      }

      var btnClear = $('btn-clear-done');
      var btnKeep = $('btn-keep-book');
      var btnArch = $('btn-archive-go');
      btnClear.hidden = alreadyCleared;
      btnClear.textContent = '폐기 완료 처리';
      btnKeep.hidden = res.key !== 'keep' || alreadyCleared;
      btnArch.hidden = res.key !== 'photo' || alreadyCleared;
      if (res.key === 'keep') {
        btnClear.className = 'btn btn-secondary';
        btnKeep.className = 'btn btn-primary';
      } else {
        btnClear.className = 'btn btn-primary';
        btnKeep.className = 'btn btn-secondary';
      }
    }
  }

  function markCleared() {
    var book = findBook(selectedBookId);
    if (!book || !wz.verdict) return;
    var wasCleared = book.status === 'cleared';
    book.status = 'cleared';
    book.progressPct = 100;
    if (!wasCleared || !book.clearedAt) book.clearedAt = todayISO();
    book.clearedMethod = wz.verdict;
    saveState();
    renderShelf();
    renderPicker();
    renderWizard();
    renderArchive();
    renderReport();
    showToast(book.title + ' 정리 완료 · ' + fmtKg(book.weightKg) + ' kg을 비웠어요');
  }

  /* ---------- archive ---------- */
  function showArError(msg) {
    var el = $('ar-error');
    if (!msg) { el.hidden = true; el.textContent = ''; return; }
    el.textContent = msg;
    el.hidden = false;
  }

  function compressImage(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('read-failed')); };
      reader.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error('decode-failed')); };
        img.onload = function () {
          try {
            var MAX = 1280;
            var w0 = img.naturalWidth || img.width;
            var h0 = img.naturalHeight || img.height;
            if (!w0 || !h0) { reject(new Error('empty-image')); return; }
            var scale = Math.min(1, MAX / Math.max(w0, h0));
            var w = Math.max(1, Math.round(w0 * scale));
            var h = Math.max(1, Math.round(h0 * scale));
            var canvas = document.createElement('canvas');
            canvas.width = w;
            canvas.height = h;
            var ctx = canvas.getContext('2d');
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            var q = 0.72;
            var dataUrl = canvas.toDataURL('image/jpeg', q);
            var tries = 0;
            while (dataUrl.length > 420000 && q > 0.4 && tries < 3) {
              q -= 0.12;
              dataUrl = canvas.toDataURL('image/jpeg', q);
              tries++;
            }
            var bytes = Math.round((dataUrl.length - 'data:image/jpeg;base64,'.length) * 3 / 4);
            resolve({ dataUrl: dataUrl, w: w, h: h, bytes: bytes, quality: q });
          } catch (err) {
            reject(err);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function handlePhotoFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []).filter(function (f) {
      return f && typeof f.type === 'string' && f.type.indexOf('image/') === 0;
    });
    if (!files.length) { showArError('이미지 파일만 보관할 수 있어요.'); return; }
    showArError('');
    var chain = Promise.resolve();
    files.forEach(function (f) {
      chain = chain.then(function () {
        return compressImage(f).then(function (p) {
          p.name = f.name;
          p.origBytes = f.size;
          pendingPhotos.push(p);
          renderPending();
        }).catch(function () {
          showArError('"' + f.name + '" 파일을 이미지로 읽지 못했어요.');
        });
      });
    });
  }

  function renderPending() {
    var ul = $('pending-list');
    ul.innerHTML = pendingPhotos.map(function (p, i) {
      return '<li class="pending-item">' +
        '<img src="' + p.dataUrl + '" alt="저장 대기 사진 ' + (i + 1) + '">' +
        '<button type="button" class="pending-remove" data-remove-pending="' + i + '" aria-label="대기 사진 빼기">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
        '</button>' +
        '<p class="pending-meta">' + p.w + '×' + p.h + ' · ' + fmtKB(p.bytes) + '<br>' + esc(p.name || '') + '</p>' +
      '</li>';
    }).join('');
    $('ar-save').disabled = pendingPhotos.length === 0;
  }

  function renderArchiveBookSelect() {
    var sel = $('ar-book');
    var current = sel.value;
    var html = '<option value="">직접 입력</option>';
    state.books.forEach(function (b) {
      html += '<option value="' + esc(b.id) + '">' + esc(b.title) + '</option>';
    });
    sel.innerHTML = html;
    if (current && findBook(current)) sel.value = current;
  }

  function renderArchive() {
    renderArchiveBookSelect();
    renderPending();
    all('#ar-filters .chip').forEach(function (chip) {
      var on = chip.getAttribute('data-ar-sub') === archiveFilter;
      chip.classList.toggle('active', on);
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var list = state.archive.filter(function (p) { return archiveFilter === 'all' || p.subject === archiveFilter; });
    var totalBytes = state.archive.reduce(function (s, p) { return s + (p.bytes || 0); }, 0);
    $('ar-count').textContent = state.archive.length + '장';
    $('ar-storage').textContent = fmtKB(totalBytes) + ' / 약 4.5 MB';
    var grid = $('photo-grid');
    grid.innerHTML = list.map(function (p) {
      var cls = SUBJECT_CLASS[p.subject] || 'sub-other';
      var date = (p.createdAt || '').slice(0, 10);
      var memo = p.memo ? '<p class="photo-memo">' + esc(p.memo) + '</p>' : '';
      return '<li class="photo-card" data-photo="' + esc(p.id) + '">' +
        '<button type="button" class="photo-thumb" data-view="' + esc(p.id) + '" aria-label="' + esc(p.title) + ' 사진 크게 보기"><img src="' + p.img + '" alt="' + esc(p.title) + ' 핵심 페이지" loading="lazy"></button>' +
        '<div class="photo-info">' +
          '<p class="photo-title">' + esc(p.title) + '</p>' +
          '<p class="photo-meta"><span class="subject-badge ' + cls + '">' + esc(p.subject) + '</span>' + esc(date) + ' · ' + p.w + '×' + p.h + ' · ' + fmtKB(p.bytes) + '</p>' +
          memo +
          '<button type="button" class="text-btn danger" data-del-photo="' + esc(p.id) + '">삭제</button>' +
        '</div>' +
      '</li>';
    }).join('');
    var empty = $('ar-empty');
    empty.hidden = list.length > 0;
    if (list.length === 0) {
      if (state.archive.length === 0) {
        empty.querySelector('strong').textContent = '아직 보관한 사진이 없어요';
        empty.querySelector('p').textContent = '버리기 전에 남기고 싶은 오답·필기 페이지를 찍어서 올려 보세요. 압축해서 이 브라우저에만 저장돼요.';
      } else {
        empty.querySelector('strong').textContent = '이 과목에 보관한 사진이 없어요';
        empty.querySelector('p').textContent = '다른 과목을 눌러 보거나 "전체"로 돌아가세요.';
      }
    }
  }

  function savePendingPhotos() {
    var title = ($('ar-title').value || '').trim();
    if (!title) { showArError('문제집 이름을 입력하거나 책장에서 골라 주세요.'); return; }
    if (pendingPhotos.length === 0) { showArError('먼저 촬영하거나 이미지 파일을 선택해 주세요.'); return; }
    showArError('');
    var subject = SUBJECTS.indexOf($('ar-subject').value) >= 0 ? $('ar-subject').value : '기타';
    var memo = ($('ar-memo').value || '').trim().slice(0, 100);
    var bookId = $('ar-book').value || '';
    var now = new Date().toISOString();
    var added = pendingPhotos.map(function (p) {
      return { id: uid('p'), bookId: bookId, title: title.slice(0, 60), subject: subject, memo: memo, img: p.dataUrl, w: p.w, h: p.h, bytes: p.bytes, createdAt: now };
    });
    var prev = state.archive.slice();
    state.archive = state.archive.concat(added);
    if (!saveState()) {
      state.archive = prev;
      showArError('저장 공간이 부족해요. 사진을 줄이거나 기존 사진을 정리한 뒤 다시 시도해 주세요.');
      return;
    }
    pendingPhotos = [];
    $('ar-title').value = '';
    $('ar-memo').value = '';
    $('ar-book').value = '';
    archiveFilter = 'all';
    renderArchive();
    renderReport();
    showToast('핵심 페이지 ' + added.length + '장을 보관했어요');
  }

  function openLightbox(photo) {
    var wrap = $('lightbox-img-wrap');
    wrap.innerHTML = '';
    var img = document.createElement('img');
    img.id = 'lightbox-img';
    img.src = photo.img;
    img.alt = photo.title + ' 핵심 페이지';
    wrap.appendChild(img);
    var bits = [photo.title, photo.subject];
    if (photo.memo) bits.push(photo.memo);
    bits.push((photo.createdAt || '').slice(0, 10));
    bits.push(photo.w + '×' + photo.h);
    $('lightbox-caption').textContent = bits.join(' · ');
    openModal($('photo-modal'));
  }

  /* ---------- report ---------- */
  function chartData() {
    return SUBJECTS.map(function (s) {
      var list = state.books.filter(function (b) { return b.subject === s; });
      return {
        subject: s,
        total: list.length,
        done: list.filter(function (b) { return b.progressPct >= 100; }).length,
        cleared: list.filter(function (b) { return b.status === 'cleared'; }).length
      };
    });
  }

  function renderChart() {
    var data = chartData();
    var maxCount = 1;
    data.forEach(function (d) { maxCount = Math.max(maxCount, d.done, d.cleared); });
    var rowH = 54, y0 = 10, barX = 92, maxW = 430;
    var desc = data.map(function (d) { return d.subject + ' 완독 ' + d.done + '권, 폐기 ' + d.cleared + '권'; }).join(' / ');
    var parts = [
      '<title id="chart-title">과목별 완독·폐기 현황 막대 차트</title>',
      '<desc id="chart-desc">' + esc(desc) + '</desc>'
    ];
    data.forEach(function (d, i) {
      var y = y0 + i * rowH;
      var wd = Math.round(d.done / maxCount * maxW);
      var wc = Math.round(d.cleared / maxCount * maxW);
      parts.push('<text class="chart-label" x="72" y="' + (y + 34) + '" text-anchor="end">' + esc(d.subject) + '</text>');
      parts.push('<rect class="bar-done" data-subject="' + esc(d.subject) + '" data-count="' + d.done + '" x="' + barX + '" y="' + (y + 8) + '" width="' + wd + '" height="14" rx="4" fill="#34D399"></rect>');
      parts.push('<text class="chart-count" x="' + (barX + wd + 6) + '" y="' + (y + 20) + '">' + d.done + '권</text>');
      parts.push('<rect class="bar-cleared" data-subject="' + esc(d.subject) + '" data-count="' + d.cleared + '" x="' + barX + '" y="' + (y + 26) + '" width="' + wc + '" height="14" rx="4" fill="#047857"></rect>');
      parts.push('<text class="chart-count" x="' + (barX + wc + 6) + '" y="' + (y + 38) + '">' + d.cleared + '권</text>');
      parts.push('<line class="chart-guide" x1="' + barX + '" y1="' + (y + 45) + '" x2="' + (barX + maxW) + '" y2="' + (y + 45) + '"></line>');
    });
    $('subject-chart').innerHTML = parts.join('');
  }

  function buildReportText() {
    var t = computeTotals();
    var lines = [];
    lines.push('📚 다 푼 문제집 정리 인증 리포트');
    lines.push('날짜: ' + todayISO() + ' (' + weekdayKo(new Date()) + ')');
    lines.push('');
    lines.push('[한눈에]');
    lines.push('- 책장의 문제집: ' + t.total + '권 · 평균 완독률 ' + t.avg + '%');
    lines.push('- 다 풀었음(정리 대기): ' + t.candidates + '권');
    lines.push('- 비운 문제집: ' + t.cleared + '권 · ' + fmtKg(t.kg) + ' kg · ' + t.pages + '쪽');
    lines.push('- 보관한 핵심 페이지 사진: ' + state.archive.length + '장');
    lines.push('');
    var cleared = state.books.filter(function (b) { return b.status === 'cleared'; }).sort(function (a, b) {
      return String(b.clearedAt || '').localeCompare(String(a.clearedAt || ''));
    });
    lines.push('[정리 완료한 문제집]');
    if (cleared.length) {
      cleared.forEach(function (b) {
        lines.push('- ' + b.title + ' (' + b.subject + ' · ' + (b.grade || '학년 미입력') + ') ' + b.pages + '쪽 ' + fmtKg(b.weightKg) + 'kg · ' + (METHOD_LABEL[b.clearedMethod] || '정리 완료') + ' · ' + (b.clearedAt || ''));
      });
    } else {
      lines.push('- 없음');
    }
    lines.push('');
    var pending = state.books.filter(function (b) { return b.status === 'done'; });
    lines.push('[아직 버리기 전 (정리 대기)]');
    if (pending.length) {
      pending.forEach(function (b) {
        lines.push('- ' + b.title + ' (' + b.subject + ' · ' + (b.grade || '학년 미입력') + ') 진도율 ' + b.progressPct + '%');
      });
    } else {
      lines.push('- 없음');
    }
    lines.push('');
    var todayCleared = cleared.filter(function (b) { return b.clearedAt === todayISO(); });
    lines.push('[오늘 비운 문제집]');
    if (todayCleared.length) {
      todayCleared.forEach(function (b) {
        lines.push('- ' + b.title + ' · ' + fmtKg(b.weightKg) + 'kg · ' + (METHOD_LABEL[b.clearedMethod] || '정리 완료'));
      });
    } else {
      lines.push('- 없음');
    }
    lines.push('');
    if (t.cleared > 0) lines.push('정리된 책상이 집중력을 높입니다. 지금까지 종이 ' + fmtKg(t.kg) + ' kg을 비웠어요.');
    else lines.push('첫 문제집을 정리하면 비운 무게와 쪽수가 여기에 쌓여요.');
    return lines.join('\n');
  }

  function renderReport() {
    var t = computeTotals();
    $('rep-total').textContent = String(t.total);
    $('rep-done').textContent = String(t.done);
    $('rep-pending').textContent = String(t.candidates);
    $('rep-cleared').textContent = String(t.cleared);
    $('rep-kg').textContent = fmtKg(t.kg);
    $('rep-pages').textContent = String(t.pages);
    $('rep-photos').textContent = String(state.archive.length);
    $('rep-avg').textContent = String(t.avg);
    renderChart();
    $('report-text').value = buildReportText();
  }

  function renderEvidence() {
    $('evidence-list').innerHTML = EVIDENCE.map(function (ev) {
      var dois = ev.dois.map(function (d) {
        return '<a class="ev-doi" href="https://doi.org/' + esc(d) + '" target="_blank" rel="noopener noreferrer">DOI: ' + esc(d) + '</a>';
      }).join(' ');
      return '<li class="ev-item">' +
        '<span class="ev-tag">' + esc(ev.tag) + '</span>' +
        '<h3 class="ev-title">' + esc(ev.title) + '</h3>' +
        '<p class="ev-cite">' + esc(ev.cite) + '</p>' +
        '<p class="ev-finding">' + esc(ev.finding) + '</p>' +
        '<p class="ev-apply"><strong>앱에 반영:</strong> ' + esc(ev.apply) + '</p>' +
        dois +
      '</li>';
    }).join('');
  }

  function copyReport() {
    var text = $('report-text').value;
    var status = $('copy-status');
    function ok() { status.textContent = '비움 인증 리포트를 복사했어요.'; status.className = 'form-hint ok'; showToast('리포트를 복사했어요'); }
    function fail() { status.textContent = '복사하지 못했어요. 텍스트 상자를 길게 눌러 직접 복사해 주세요.'; status.className = 'form-hint err'; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(ok, function () { fallbackCopy(text) ? ok() : fail(); });
    } else {
      fallbackCopy(text) ? ok() : fail();
    }
  }
  function fallbackCopy(text) {
    try {
      var ta = $('report-text');
      ta.focus();
      ta.select();
      var ok = document.execCommand('copy');
      ta.setSelectionRange(0, 0);
      return ok;
    } catch (e) { return false; }
  }

  function exportJSON() {
    var payload = {
      app: APP_ID,
      version: 1,
      exportedAt: new Date().toISOString(),
      data: { books: state.books, archive: state.archive }
    };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'workbook-clear-backup-' + todayISO() + '.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
    var status = $('backup-status');
    status.textContent = 'JSON 백업 파일을 내려받았어요.';
    status.className = 'form-hint ok';
    showToast('JSON 백업 파일을 만들었어요');
  }

  function importJSONFile(file) {
    var status = $('backup-status');
    if (!file) return;
    var reader = new FileReader();
    reader.onerror = function () {
      status.textContent = '복원 실패: 파일을 읽지 못했어요.';
      status.className = 'form-hint err';
    };
    reader.onload = function () {
      var parsed = null;
      try {
        var obj = JSON.parse(String(reader.result || ''));
        if (obj && obj.app === APP_ID && obj.data) parsed = parseDataObject(obj.data);
        else if (obj && Array.isArray(obj.books) && Array.isArray(obj.archive)) parsed = parseDataObject(obj);
      } catch (e) { parsed = null; }
      if (!parsed) {
        status.textContent = '복원 실패: 올바른 백업 파일이 아니에요. 기존 기록은 그대로 두었어요.';
        status.className = 'form-hint err';
        showToast('복원 실패: 백업 파일을 확인해 주세요');
        return;
      }
      state = parsed;
      selectedBookId = null;
      wz.verdict = null;
      pendingPhotos = [];
      var saved = saveState();
      renderAll();
      if (!saved) {
        status.textContent = '복원은 했지만 브라우저 저장 공간이 부족해 새로고침하면 사라질 수 있어요.';
        status.className = 'form-hint err';
      } else {
        status.textContent = '복원 완료: 문제집 ' + state.books.length + '권 · 보관 사진 ' + state.archive.length + '장';
        status.className = 'form-hint ok';
      }
      showToast('백업을 복원했어요');
    };
    reader.readAsText(file);
  }

  function resetDemo() {
    state = seedData();
    selectedBookId = null;
    wz.verdict = null;
    pendingPhotos = [];
    saveState();
    renderAll();
    var status = $('backup-status');
    status.textContent = '예시 데이터로 되돌렸어요.';
    status.className = 'form-hint ok';
    showToast('예시 문제집 6권으로 되돌렸어요');
  }

  function clearAll() {
    state = { books: [], archive: [] };
    selectedBookId = null;
    wz.verdict = null;
    pendingPhotos = [];
    saveState();
    renderAll();
    var status = $('backup-status');
    status.textContent = '모든 기록을 삭제했어요.';
    status.className = 'form-hint ok';
    showToast('모든 기록을 삭제했어요');
  }

  /* ---------- render all ---------- */
  function renderAll() {
    renderShelf();
    renderPicker();
    renderWizard();
    renderArchive();
    renderReport();
  }

  /* ---------- init ---------- */
  function bindEvents() {
    // tabs
    all('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () { setTab(btn.getAttribute('data-tab')); });
      btn.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
        var idx = TABS.indexOf(btn.getAttribute('data-tab'));
        var next = TABS[(idx + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
        var target = $('tab-' + next);
        if (target) { target.focus(); setTab(next); }
      });
    });
    document.addEventListener('click', function (e) {
      var goto = e.target.closest ? e.target.closest('[data-goto]') : null;
      if (goto) { e.preventDefault(); setTab(goto.getAttribute('data-goto')); }
    });
    window.addEventListener('hashchange', function () {
      var h = (location.hash || '').replace('#', '');
      if (TABS.indexOf(h) >= 0) setTab(h, true);
    });

    // shelf
    $('add-book').addEventListener('click', function () { openBookModal(null); });
    $('empty-add').addEventListener('click', function () { openBookModal(null); });
    $('book-list').addEventListener('click', onShelfClick);
    $('book-list').addEventListener('input', onShelfRangeInput);
    $('book-list').addEventListener('change', onShelfRangeChange);
    $('status-filters').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      shelfFilter = chip.getAttribute('data-status') || 'all';
      renderShelf();
    });
    $('subject-filter').addEventListener('change', function (e) {
      shelfSubject = e.target.value || 'all';
      renderShelf();
    });

    // book modal
    $('book-form').addEventListener('submit', onBookFormSubmit);
    $('book-cancel').addEventListener('click', function () { closeModal($('book-modal')); });
    $('book-modal-close').addEventListener('click', function () { closeModal($('book-modal')); });
    $('book-modal').addEventListener('click', function (e) { if (e.target === $('book-modal')) closeModal($('book-modal')); });
    $('f-progress').addEventListener('input', function (e) {
      var v = clamp(Math.round(parseFloat(e.target.value) || 0), 0, 100);
      $('f-progress-label').textContent = v + '%';
      if (v >= 100 && $('f-status').value === 'active') $('f-status').value = 'done';
    });

    // picker + wizard
    $('picker-list').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-pick]');
      if (!btn) return;
      selectBookForWizard(btn.getAttribute('data-pick'));
      renderPicker();
      renderWizard();
    });
    $('wz-change').addEventListener('click', function () {
      selectedBookId = null;
      wz.verdict = null;
      renderPicker();
      renderWizard();
      $('picker-list').querySelector('button').focus();
    });
    $('wz1-next').addEventListener('click', function () {
      wz.reads = getRadio('wz-reads') || '1';
      wz.blank = getRadio('wz-blank') || 'no';
      wz.step = 2;
      renderWizard();
    });
    $('wizard-body').addEventListener('change', function (e) {
      var t = e.target;
      if (!t || t.type !== 'radio' || !t.name) return;
      if (t.name === 'wz-reads') wz.reads = t.value;
      else if (t.name === 'wz-blank') wz.blank = t.value;
      else if (t.name === 'wz-c1') wz.c1 = t.value;
      else if (t.name === 'wz-c2') wz.c2 = t.value;
      else if (t.name === 'wz-c3') wz.c3 = t.value;
      else if (t.name === 'wz-c4') wz.c4 = t.value;
    });
    $('wz2-back').addEventListener('click', function () { wz.step = 1; renderWizard(); });
    $('wz2-next').addEventListener('click', function () {
      wz.c1 = getRadio('wz-c1') || 'yes';
      wz.c2 = getRadio('wz-c2') || 'yes';
      wz.c3 = getRadio('wz-c3') || 'no';
      wz.c4 = getRadio('wz-c4') || 'no';
      wz.step = 3;
      renderWizard();
    });
    $('wz3-back').addEventListener('click', function () { wz.step = 2; renderWizard(); });
    $('btn-clear-done').addEventListener('click', markCleared);
    $('btn-keep-book').addEventListener('click', function () {
      setTab('shelf');
      showToast('책장에 그대로 두었어요. 시험 끝나면 다시 판정해 보세요.');
    });
    $('btn-archive-go').addEventListener('click', function () {
      var book = findBook(selectedBookId);
      if (book) {
        $('ar-title').value = book.title;
        $('ar-subject').value = book.subject;
        setTab('archive');
        renderArchiveBookSelect();
        $('ar-book').value = book.id;
        showToast('문제집 정보를 채워 두었어요. 페이지를 찍어 보관하세요.');
      } else {
        setTab('archive');
      }
    });

    // archive
    $('ar-camera').addEventListener('change', function (e) {
      handlePhotoFiles(e.target.files);
      e.target.value = '';
    });
    $('ar-files').addEventListener('change', function (e) {
      handlePhotoFiles(e.target.files);
      e.target.value = '';
    });
    $('ar-book').addEventListener('change', function (e) {
      var b = findBook(e.target.value);
      if (b) {
        $('ar-title').value = b.title;
        $('ar-subject').value = b.subject;
      }
    });
    $('pending-list').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-remove-pending]');
      if (!btn) return;
      var idx = parseInt(btn.getAttribute('data-remove-pending'), 10);
      if (idx >= 0 && idx < pendingPhotos.length) {
        pendingPhotos.splice(idx, 1);
        renderPending();
      }
    });
    $('ar-reset-form').addEventListener('click', function () {
      pendingPhotos = [];
      $('ar-title').value = '';
      $('ar-memo').value = '';
      $('ar-book').value = '';
      showArError('');
      renderPending();
    });
    $('ar-save').addEventListener('click', savePendingPhotos);
    $('ar-filters').addEventListener('click', function (e) {
      var chip = e.target.closest('.chip');
      if (!chip) return;
      archiveFilter = chip.getAttribute('data-ar-sub') || 'all';
      renderArchive();
    });
    $('photo-grid').addEventListener('click', function (e) {
      var view = e.target.closest('[data-view]');
      var del = e.target.closest('[data-del-photo]');
      if (view) {
        var p = null;
        for (var i = 0; i < state.archive.length; i++) if (state.archive[i].id === view.getAttribute('data-view')) p = state.archive[i];
        if (p) openLightbox(p);
      } else if (del) {
        var id = del.getAttribute('data-del-photo');
        var prev = state.archive.slice();
        state.archive = state.archive.filter(function (x) { return x.id !== id; });
        if (!saveState()) { state.archive = prev; showArError('삭제를 저장하지 못했어요.'); return; }
        renderArchive();
        renderReport();
        showToast('사진을 삭제했어요');
      }
    });

    // report
    $('copy-report').addEventListener('click', copyReport);
    $('print-report').addEventListener('click', function () { window.print(); });
    $('export-json').addEventListener('click', exportJSON);
    $('import-file').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0];
      importJSONFile(f);
      e.target.value = '';
    });
    $('reset-demo').addEventListener('click', resetDemo);
    $('clear-all').addEventListener('click', function () { openModal($('confirm-modal')); });
    $('confirm-no').addEventListener('click', function () { closeModal($('confirm-modal')); });
    $('confirm-close').addEventListener('click', function () { closeModal($('confirm-modal')); });
    $('confirm-modal').addEventListener('click', function (e) { if (e.target === $('confirm-modal')) closeModal($('confirm-modal')); });
    $('confirm-yes').addEventListener('click', function () { closeModal($('confirm-modal')); clearAll(); });

    // lightbox
    $('lightbox-close').addEventListener('click', function () { closeModal($('photo-modal')); });
    $('photo-modal').addEventListener('click', function (e) { if (e.target === $('photo-modal')) closeModal($('photo-modal')); });

    // global escape
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      ['photo-modal', 'confirm-modal', 'book-modal'].forEach(function (id) {
        var el = $(id);
        if (el && !el.hidden) closeModal(el);
      });
    });
  }

  function init() {
    loadState();
    renderEvidence();
    bindEvents();
    var now = new Date();
    $('header-date').textContent = (now.getMonth() + 1) + '월 ' + now.getDate() + '일 (' + weekdayKo(now) + ')';
    renderAll();
    setTab(initialTab(), true);
    if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
