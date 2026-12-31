/* 쇼츠 헌터 (Shorts Hunter) — 한국어 쇼츠 채널·터진 영상 탐색기
   · 외부 라이브러리 0. 모든 데이터는 이 브라우저(localStorage)에만 저장됩니다.
   · API 키는 사용자가 직접 넣은 것만 localStorage에 저장하며 코드에 들어 있지 않습니다. */
(function () {
  'use strict';

  // ─────────────────────────────────────────────
  // 상수
  // ─────────────────────────────────────────────
  var LS = {
    ytKey: 'shortsHunter.ytKey',
    geminiKey: 'shortsHunter.geminiKey',
    saved: 'shortsHunter.saved',
    quota: 'shortsHunter.quota'
  };
  var DAILY_QUOTA = 10000;
  var COST = { search: 100, videos: 1, channels: 1, playlistItems: 1 };
  var GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.0-flash'];
  var YT_API = 'https://www.googleapis.com/youtube/v3/';
  var GEMINI_API = 'https://generativelanguage.googleapis.com/v1beta/models/';
  var MIN = 60000, HOUR = 3600000, DAY = 86400000;

  var LANG_LABELS = { ko: '한국어', en: '영어', ja: '일본어', unknown: '언어 미지정' };
  var LANG_META = {
    ko: { label: '한국어', relevance: 'ko', region: 'KR' },
    en: { label: '영어', relevance: 'en', region: 'US' },
    ja: { label: '일본어', relevance: 'ja', region: 'JP' }
  };
  var NICHES = {
    clean: '생활꿀팁·청소',
    ai: 'AI·생산성',
    money: '재테크·부업',
    pet: '반려동물',
    health: '건강·운동',
    study: '입시·공부'
  };
  var SORT_LABELS = {
    outlier: '아웃라이어 점수순',
    submult: '구독자 대비 배수순',
    views: '조회수순',
    latest: '최신순'
  };
  var SUBS_LABELS = {
    all: '전체',
    '1000-9999': '1천~1만',
    '10000-49999': '1만~5만',
    '50000-99999': '5만~10만',
    '100000-': '10만+'
  };
  var PERIOD_LABELS = { '24': '24시간', '168': '7일', '720': '30일', '2160': '90일', all: '전체' };
  var AGE_LABELS = { all: '전체', '30': '30일 이내 신생', '90': '90일 이내', '365': '1년 이내' };

  // ─────────────────────────────────────────────
  // 예시 데이터 (실제 유튜브가 아닌 체험용 샘플 36건 — 한국어 30 + 영어 3 + 일본어 3)
  //   [id, 분야, 언어, 제목, 채널, 구독자, 채널나이(일), 업로드(시간 전), 조회수, 좋아요, 댓글, 길이(초), 채널평균조회수, 설명]
  // ─────────────────────────────────────────────
  var SAMPLE_RAW = [
    ['c1', 'clean', 'ko', '욕실 실리콘 곰팡이 10분 만에 지우는 법', '살림집사', 42000, 210, 20, 1210000, 52000, 1830, 38, 180000, '실리콘 곰팡이를 뜯지 않고 지우는 순서와 재료를 10분 안에 보여 줍니다. 마지막에 한 번 더 바르면 재발도 줄어듭니다.'],
    ['c2', 'clean', 'ko', '베란다 결로 닦지 말고 이것부터 바르세요', '하우스온 클린', 3800, 26, 70, 412000, 19800, 760, 47, 62000, '베란다 창에 물이 맺힐 때 닦기 전에 먼저 할 일을 순서대로 보여 줍니다. 결로와 곰팡이를 같이 막는 방법입니다.'],
    ['c3', 'clean', 'ko', '주방 후드 기름때 3분 제거, 500원 재료', '청소의 신', 128000, 520, 12, 386000, 12400, 402, 31, 240000, '집에 있는 재료 두 가지로 후드 기름때를 3분 만에 닦는 과정을 보여 줍니다.'],
    ['c4', 'clean', 'ko', '세탁기 고무패킹 검은 곰팡이, 뜯지 말고 이걸로', '살림연구소', 76000, 96, 420, 2310000, 88000, 3200, 52, 310000, '세탁기 고무패킹 안쪽 검은 곰팡이를 분해하지 않고 지우는 방법과 건조 습관을 정리했습니다.'],
    ['c5', 'clean', 'ko', '이불 빨래 안 하고 냄새 없애는 1분 루틴', '1분살림', 9200, 58, 1250, 148000, 5900, 190, 28, 41000, '이불을 세탁하지 못하는 날에도 냄새와 습기를 잡는 1분 루틴입니다.'],
    ['c6', 'clean', 'ja', '浴室のカビ、10分で落とす方法', '暮らしのメモ', 24000, 180, 95, 268000, 9800, 310, 41, 95000, '浴室のシリコンカビをこすらず落とす手順を10分で紹介します。'],

    ['a1', 'ai', 'ko', 'AI로 1시간 걸릴 일 10분 만에 끝내는 법', '일잘러 AI', 58000, 150, 16, 924000, 41000, 2450, 44, 160000, '보고서·정리·요약처럼 1시간 걸리던 일을 AI로 10분 안에 끝내는 순서를 보여 줍니다.'],
    ['a2', 'ai', 'ko', '무료로 쓰는 AI 영상 편집, 이 순서면 끝', 'AI작업실', 6700, 21, 46, 188000, 8900, 512, 36, 44000, '돈을 내지 않고 쓸 수 있는 AI 영상 편집 도구를 순서대로 보여 줍니다.'],
    ['a3', 'ai', 'ko', '엑셀 함수 몰라도 AI로 자동화하는 법', '오피스 해커', 112000, 640, 220, 302000, 9100, 280, 55, 210000, '함수를 몰라도 반복 작업을 자동화하는 방법을 예시와 함께 보여 줍니다.'],
    ['a4', 'ai', 'ko', '프롬프트 한 줄로 회의록 30초 정리', 'AI 생산성 노트', 31000, 74, 620, 1450000, 62000, 2900, 49, 140000, '회의 내용을 붙여 넣고 한 줄 지시만으로 정리된 회의록을 만드는 프롬프트를 공개합니다.'],
    ['a5', 'ai', 'ko', '카톡 정산, 이 앱 하나로 3초 만에 끝', '스마트워크', 4100, 120, 2650, 52000, 1800, 70, 33, 38000, '모임 정산을 앱으로 3초 만에 끝내는 방법을 보여 줍니다.'],
    ['a6', 'ai', 'en', 'Stop typing prompts. Do this instead.', 'Workflow Lab', 46000, 290, 118, 214000, 8700, 390, 40, 88000, 'A faster way to set up reusable prompts for everyday work tasks.'],

    ['m1', 'money', 'ko', '월 30만원 모으는 자동이체 세팅법', '돈모으는 형', 88000, 310, 22, 612000, 24000, 1150, 46, 150000, '월급날 저축이 먼저 빠져나가게 자동이체를 세팅하는 순서를 보여 줍니다.'],
    ['m2', 'money', 'ko', '정부 지원금 신청, 이 순서로 하면 통과', '지원금 헌터', 12500, 48, 26, 2840000, 96000, 4600, 58, 320000, '신청 전에 준비할 서류와 순서를 정리했습니다. 공고마다 조건이 다르니 꼭 원문을 확인하세요.'],
    ['m3', 'money', 'ko', '퇴근 후 1시간 부업, 초보가 돈 버는 순서', '부업일기', 7300, 19, 122, 134000, 5200, 340, 51, 36000, '퇴근 뒤 1시간으로 시작하는 부업의 첫 단계를 순서대로 보여 줍니다.'],
    ['m4', 'money', 'ko', '주식 계좌 쪼개는 법, 세금 아끼는 순서', '머니랩', 156000, 800, 360, 271000, 8400, 265, 42, 260000, '계좌를 나눠 세금을 줄이는 순서를 예시로 설명합니다. 투자 판단은 본인 책임입니다.'],
    ['m5', 'money', 'ko', '카드값 줄이는 생활 고정비 7가지', '알뜰재테크', 3200, 220, 1800, 46000, 1600, 55, 39, 29000, '매달 새는 고정비를 점검하는 7가지를 보여 줍니다.'],
    ['m6', 'money', 'en', 'I saved $400/month with this 2-minute rule', 'Money Simple', 64000, 420, 75, 198000, 7400, 260, 35, 90000, 'A two-minute weekly check that cut one household\'s recurring costs.'],

    ['p1', 'pet', 'ko', '강아지가 밥 안 먹을 때, 원인은 이 3가지', '멍멍 수의사', 134000, 540, 14, 512000, 21000, 1420, 48, 180000, '밥을 거부하는 강아지에게 흔한 원인 세 가지와 병원에 가야 하는 신호를 알려 줍니다.'],
    ['p2', 'pet', 'ko', '고양이 화장실 냄새, 3일 안에 없애는 법', '냥집사 노트', 8600, 27, 50, 226000, 11200, 640, 37, 48000, '화장실 냄새가 남는 이유와 3일 안에 잡는 청소·환기 순서입니다.'],
    ['p3', 'pet', 'ko', '산책 후 발 씻기지 마세요, 이렇게 하세요', '댕댕라이프', 52000, 160, 190, 1580000, 58000, 2300, 43, 190000, '산책 뒤 발을 씻길 때 흔히 하는 실수와 올바른 순서를 보여 줍니다.'],
    ['p4', 'pet', 'ko', '노령견 사료 고르는 3가지 기준', '펫영양사', 27000, 380, 1430, 94000, 3100, 120, 54, 52000, '나이 든 강아지 사료를 고를 때 확인할 세 가지 기준입니다.'],
    ['p5', 'pet', 'ko', '입양 첫날 준비물, 이것만 있으면 됩니다', '유기견 보호소 일기', 5400, 74, 700, 168000, 9300, 410, 45, 30000, '강아지를 입양한 첫날 준비하면 좋은 물건만 골라 담았습니다.'],
    ['p6', 'pet', 'ja', '猫の爪切り、嫌がらせない方法', 'ねこびより', 38000, 240, 140, 142000, 5600, 180, 39, 60000, '爪切りを嫌がる猫に落ち着いてもらう手順を紹介します。'],

    ['h1', 'health', 'ko', '앉아서 허리 통증 없애는 3분 스트레칭', '물리치료사 홈트', 96000, 430, 18, 742000, 33000, 1560, 50, 200000, '의자에 앉아서 하는 3분 허리 스트레칭을 따라 하기 쉽게 보여 줍니다. 통증이 심하면 전문가와 상담하세요.'],
    ['h2', 'health', 'ko', '매일 아침 이 차 한 잔, 붓기 내려가는 법', '약사가 알려주는', 6200, 25, 21, 312000, 14800, 720, 34, 57000, '아침에 마시는 차 한 잔으로 붓기를 다스리는 방법을 약사가 설명합니다.'],
    ['h3', 'health', 'ko', '무릎 아플 때 계단 오르는 법', '재활 트레이너', 44000, 88, 145, 1240000, 44000, 1900, 56, 170000, '무릎이 아플 때 계단을 오르는 자세와 피해야 할 동작을 보여 줍니다.'],
    ['h4', 'health', 'ko', '단백질 제일 많이 든 음식 순위', '헬스 영양소', 210000, 900, 530, 408000, 13200, 480, 32, 380000, '시판 음식과 집밥의 단백질 함량을 비교한 순위입니다.'],
    ['h5', 'health', 'ko', '잠들기 전 10분, 오늘은 꼭 해보세요', '수면코치', 9700, 110, 2010, 87000, 3900, 150, 41, 42000, '잠들기 전 10분 동안 몸과 마음을 가라앉히는 루틴입니다.'],
    ['h6', 'health', 'en', 'Do this 60 seconds before bed (science-backed)', 'Sleep Lab', 58000, 360, 100, 174000, 7200, 240, 45, 70000, 'A one-minute wind-down routine described in sleep research.'],

    ['s1', 'study', 'ko', '시험 전날, 이 3가지만 하면 됩니다', '입시코치 김쌤', 48000, 280, 15, 356000, 15600, 890, 42, 110000, '시험 전날 밤에 꼭 챙길 세 가지와 하지 말아야 할 것을 정리했습니다.'],
    ['s2', 'study', 'ko', '공부 집중 안 될 때 5분 만에 바꾸는 법', '순공 기록', 5900, 23, 50, 198000, 10400, 520, 36, 40000, '집중이 흐트러질 때 5분 만에 자세를 바꾸는 방법을 보여 줍니다.'],
    ['s3', 'study', 'ko', '오답노트 이렇게 쓰면 성적 오릅니다', '공부법 연구소', 72000, 190, 215, 1020000, 39000, 1750, 53, 160000, '오답노트를 시험 직전까지 다시 보게 만드는 쓰는 법입니다.'],
    ['s4', 'study', 'ko', '영어 단어 100개, 7일 만에 외우는 순서', '영어쌤의 비밀', 164000, 700, 480, 332000, 10200, 360, 47, 300000, '하루 15개씩 7일 동안 복습하는 순서를 그대로 따라 할 수 있게 정리했습니다.'],
    ['s5', 'study', 'ko', '수학 문제 풀 때 무조건 거쳐야 할 1단계', '수학 만점 노트', 3600, 250, 1080, 121000, 5800, 230, 49, 34000, '문제를 읽고 바로 풀지 않고 먼저 해야 할 한 가지를 보여 줍니다.'],
    ['s6', 'study', 'ja', 'テスト前日にやること3つ', '勉強チャンネル', 29000, 340, 160, 96000, 3400, 105, 40, 45000, 'テスト前日でも間に合う3つの勉強手順を紹介します。']
  ];

  // ─────────────────────────────────────────────
  // 제목 공식 5종 (무료)
  // ─────────────────────────────────────────────
  var TITLE_PATTERNS = [
    {
      id: 'number', name: '숫자 리스트형',
      build: function (t, g) { return g ? (g + josa(g, '이/가') + ' 꼭 알아야 할 ' + t + ' 3가지') : (t + ', 딱 3가지만 기억하세요'); },
      why: '숫자는 기대치를 정해 줍니다. 몇 가지인지 먼저 알려 주면 끝까지 보려는 마음이 생깁니다.'
    },
    {
      id: 'warn', name: '경고·손실 회피형',
      build: function (t) { return t + ', 이렇게 하면 오히려 손해입니다'; },
      why: '잘못하고 있을 수 있다는 불안이 손가락을 멈추게 합니다. 영상에서 바로 정답을 주면 이탈이 줄어듭니다.'
    },
    {
      id: 'twist', name: '반전·비밀 공개형',
      build: function (t) { return '아무도 안 알려주는 ' + t + '의 진실'; },
      why: '아는 사람만 안다는 느낌으로 궁금증을 만듭니다. 상단 고정 댓글과 후속 편에 잘 붙습니다.'
    },
    {
      id: 'question', name: '질문·호기심형',
      build: function (t) { return t + ', 왜 효과가 없을까요?'; },
      why: '시청자가 이미 겪은 문제를 질문으로 바꾸면 “내 얘기네” 하고 멈춥니다.'
    },
    {
      id: 'howto', name: '따라하기·결과 약속형',
      build: function (t) { return t + josa(t, '을/를') + ' 1분 만에 끝내는 법'; },
      why: '짧은 시간과 끝나는 결과를 함께 약속해 저장과 따라하기를 부릅니다.'
    }
  ];

  // ─────────────────────────────────────────────
  // 상태
  // ─────────────────────────────────────────────
  var state = {
    tab: 'explore',
    mode: 'sample',          // 'sample' | 'api'
    items: [],               // 현재 데이터셋 원본 (예시 36건 또는 유튜브 결과)
    view: [],                // 필터·정렬된 결과 (CSV·상세 조회용)
    lastSearch: null,        // {q, lang, count, at}
    filters: { q: '', lang: 'all', period: 'all', age: 'all', subs: 'all', minViews: '', sort: 'outlier' },
    saved: [],
    ytKey: '',
    geminiKey: '',
    quota: { date: '', used: 0 },
    loading: false,
    error: null,             // {title, text}
    detailItem: null,
    titles: { topic: '', target: '', items: [], source: 'free', model: '', attempts: [], error: null, aiLoading: false }
  };

  // ─────────────────────────────────────────────
  // 유틸
  // ─────────────────────────────────────────────
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(v) {
    return String(v === null || v === undefined ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function trim1(v) {
    var r = Math.round(v * 10) / 10;
    return Math.floor(r) === r ? String(r) : r.toFixed(1);
  }
  function fmtFull(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function fmtCompact(n) {
    n = Number(n || 0);
    if (n >= 100000000) return trim1(n / 100000000) + '억';
    if (n >= 10000) {
      var v = n / 10000;
      return (v >= 100 ? Math.round(v).toLocaleString('ko-KR') : trim1(v)) + '만';
    }
    return Math.round(n).toLocaleString('ko-KR');
  }
  function fmtX(v) { return (Math.round(v * 10) / 10).toFixed(1) + 'x'; }
  function fmtPct(v) { return (Math.round(v * 10) / 10).toFixed(1) + '%'; }
  function fmtDuration(sec) {
    sec = Math.max(0, Math.round(sec || 0));
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ':' + pad2(s);
  }
  function fmtDateAbs(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + '.';
  }
  function fmtWhen(ts, now) {
    now = now || Date.now();
    var diff = Math.max(0, now - ts);
    if (diff < HOUR) return Math.max(1, Math.round(diff / MIN)) + '분 전';
    if (diff < DAY) return Math.floor(diff / HOUR) + '시간 전';
    if (diff < 7 * DAY) return Math.floor(diff / DAY) + '일 전';
    return fmtDateAbs(ts);
  }
  function hasBatchim(word) {
    var s = String(word || '').trim();
    if (!s) return false;
    var ch = s.charCodeAt(s.length - 1);
    if (ch >= 0xAC00 && ch <= 0xD7A3) return (ch - 0xAC00) % 28 !== 0;
    return false;
  }
  function josa(word, pair) {
    var parts = pair.split('/');
    return hasBatchim(word) ? parts[0] : parts[1];
  }
  function cleanTopic(raw) {
    return String(raw || '').replace(/\s+/g, ' ').trim().replace(/[?!.。！？]+$/g, '').slice(0, 40);
  }
  function decodeEntities(str) {
    if (!str) return '';
    try {
      var doc = new DOMParser().parseFromString(String(str), 'text/html');
      return doc.documentElement.textContent || '';
    } catch (e) { return String(str); }
  }
  function storeGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function storeSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function storeDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function validGoogleKey(k) { return /^AIza[0-9A-Za-z_\-]{16,}$/.test(k); }
  function last4(k) { return k ? String(k).slice(-4) : ''; }

  // ─────────────────────────────────────────────
  // 지표
  // ─────────────────────────────────────────────
  function outlierOf(it) { return it.avgViews > 0 ? it.views / it.avgViews : 0; }
  function subMultipleOf(it) { return it.subs > 0 ? it.views / it.subs : 0; }
  function engagementOf(it) { return it.views > 0 ? (it.likes + it.comments) / it.views * 100 : 0; }
  function channelAgeDays(it, now) {
    now = now || Date.now();
    return Math.max(0, Math.floor((now - it.channelCreatedAt) / DAY));
  }
  function badgesOf(it) {
    var o = outlierOf(it), age = channelAgeDays(it), out = [];
    if (o >= 5) out.push({ cls: 'hot', text: '🔥 5배+ 대박' });
    if (age <= 30 && o >= 2) out.push({ cls: 'new', text: '🌱 신생 급상승' });
    if (it.subs > 0 && it.subs < 10000 && it.views >= 100000) out.push({ cls: 'gem', text: '💎 소형 채널 히트' });
    return out;
  }
  function nicheLabel(it) { return it.niche && NICHES[it.niche] ? NICHES[it.niche] : ''; }
  function langLabel(it) { return LANG_LABELS[it.lang] || LANG_LABELS.unknown; }

  // ─────────────────────────────────────────────
  // 예시 데이터 → 정규화
  // ─────────────────────────────────────────────
  function sampleItems() {
    var now = Date.now();
    return SAMPLE_RAW.map(function (r) {
      var id = r[0], niche = r[1], lang = r[2], title = r[3], channel = r[4];
      return {
        key: 's:' + id, source: 'sample', id: id,
        title: title, channelId: 'ch-' + id, channelTitle: channel,
        subs: r[5], channelCreatedAt: now - r[6] * DAY,
        publishedAt: now - r[7] * HOUR,
        views: r[8], likes: r[9], comments: r[10], durationSec: r[11], avgViews: r[12],
        avgBasis: 'sample', avgSample: 0,
        lang: lang, niche: niche, desc: r[13], tags: [],
        videoUrl: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(title + ' ' + channel),
        channelUrl: 'https://www.youtube.com/results?search_query=' + encodeURIComponent(channel)
      };
    });
  }

  // ─────────────────────────────────────────────
  // 저장소 불러오기
  // ─────────────────────────────────────────────
  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function loadQuota() {
    try {
      var raw = JSON.parse(storeGet(LS.quota) || 'null');
      if (raw && raw.date === todayKey() && typeof raw.used === 'number' && isFinite(raw.used)) {
        return { date: raw.date, used: Math.max(0, Math.floor(raw.used)) };
      }
    } catch (e) {}
    return { date: todayKey(), used: 0 };
  }
  function chargeQuota(cost) {
    var q = loadQuota();
    q.used += cost;
    state.quota = q;
    storeSet(LS.quota, JSON.stringify(q));
    renderQuota();
  }
  function loadSaved() {
    try {
      var raw = JSON.parse(storeGet(LS.saved) || '[]');
      if (Array.isArray(raw)) return raw.filter(function (s) { return s && s.key && (s.type === 'video' || s.type === 'channel'); });
    } catch (e) {}
    return [];
  }

  // ─────────────────────────────────────────────
  // 필터 · 정렬
  // ─────────────────────────────────────────────
  function activeFilterCount(f) {
    f = f || state.filters;
    var n = 0;
    if (f.q) n++;
    if (f.lang !== 'all') n++;
    if (f.period !== 'all') n++;
    if (f.age !== 'all') n++;
    if (f.subs !== 'all') n++;
    if (f.minViews !== '' && f.minViews !== null && f.minViews !== undefined) n++;
    return n;
  }
  function passesFilters(it, f, now) {
    // 키워드는 예시 데이터에만 클라이언트 필터로 적용합니다.
    // 유튜브 API 결과는 이미 search.list의 q로 검색된 것이라 다시 거르지 않습니다.
    if (f.q && it.source !== 'api') {
      var hay = [it.title, it.channelTitle, it.desc || '', nicheLabel(it), langLabel(it), (it.tags || []).join(' ')].join(' ').toLowerCase();
      var tokens = f.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < tokens.length; i++) {
        if (hay.indexOf(tokens[i]) === -1) return false;
      }
    }
    if (f.lang !== 'all' && it.lang !== f.lang) return false;
    if (f.period !== 'all' && (now - it.publishedAt) > Number(f.period) * HOUR) return false;
    if (f.age !== 'all' && channelAgeDays(it, now) > Number(f.age)) return false;
    if (f.subs !== 'all') {
      var parts = f.subs.split('-');
      var lo = Number(parts[0]), hi = parts[1] === '' ? Infinity : Number(parts[1]);
      if (!(it.subs >= lo && it.subs <= hi)) return false;
    }
    if (f.minViews !== '' && it.views < Number(f.minViews)) return false;
    return true;
  }
  var SORT_FNS = {
    outlier: function (a, b) { return outlierOf(b) - outlierOf(a) || b.views - a.views; },
    submult: function (a, b) { return subMultipleOf(b) - subMultipleOf(a) || b.views - a.views; },
    views: function (a, b) { return b.views - a.views; },
    latest: function (a, b) { return b.publishedAt - a.publishedAt; }
  };
  function filteredSorted() {
    var f = state.filters, now = Date.now();
    var filtered = state.items.filter(function (it) { return passesFilters(it, f, now); });
    var fn = SORT_FNS[f.sort] || SORT_FNS.outlier;
    return filtered.slice().sort(fn);
  }

  // ─────────────────────────────────────────────
  // 렌더: 사용량 · 상태 배지
  // ─────────────────────────────────────────────
  function renderQuota() {
    var used = state.quota.used, pct = Math.min(100, used / DAILY_QUOTA * 100);
    $('#quotaText').innerHTML = '오늘 사용 <b>' + fmtFull(used) + '</b> / 10,000 유닛';
    $('#quotaLeft').textContent = '남은 검색 약 ' + Math.max(0, Math.floor((DAILY_QUOTA - used) / COST.search)) + '회';
    var fill = $('#quotaFill');
    fill.style.width = pct.toFixed(1) + '%';
    if (used >= 8000) fill.setAttribute('data-level', 'high'); else fill.removeAttribute('data-level');
    $('#quotaTrack').setAttribute('aria-valuenow', String(used));
    var detail = $('#quotaDetail');
    if (detail) detail.textContent = fmtFull(used) + ' / 10,000 유닛 (' + Math.round(pct) + '%)';
  }

  function syncSourceUI() {
    var api = state.mode === 'api';
    var badge = $('#sourceBadge');
    badge.className = 'source-badge ' + (api ? 'api' : 'sample');
    $('#sourceBadgeText').textContent = api
      ? ('YouTube 실시간' + (state.lastSearch && state.lastSearch.q ? ' · "' + state.lastSearch.q + '"' : ''))
      : '예시 데이터';
    $('#sampleNotice').hidden = api;
    $('#btnSample').hidden = !api;
    $('#btnSearchText').textContent = state.ytKey ? '유튜브에서 찾기' : '예시 데이터에서 찾기';
    $('#btnSearch').disabled = state.loading;
    $('#btnRetry').disabled = state.loading;
    $('#btnCsv').disabled = state.loading;
    $('#btnKeyConnect').textContent = state.ytKey ? 'YouTube 연결됨' : '키 연결';
    var errNotice = $('#errorNotice');
    if (state.error) {
      errNotice.hidden = false;
      $('#errorTitle').textContent = state.error.title;
      $('#errorText').textContent = state.error.text;
    } else {
      errNotice.hidden = true;
    }
    $('#loadingLine').hidden = !state.loading;
  }

  // ─────────────────────────────────────────────
  // 렌더: 결과 카드
  // ─────────────────────────────────────────────
  var STAR_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" stroke-width="1.9" aria-hidden="true"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8L12 3.6z" stroke-linejoin="round"/></svg>';
  var EXT_SVG = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14 5h5v5M19 5l-8 8M11 6H7a2 2 0 00-2 2v9a2 2 0 002 2h9a2 2 0 002-2v-4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function isSavedVideo(key) {
    return state.saved.some(function (s) { return s.type === 'video' && s.key === key; });
  }
  function isSavedChannel(channelId) {
    return state.saved.some(function (s) { return s.type === 'channel' && s.channelId === channelId; });
  }

  function cardHtml(it, rank, savedView) {
    var now = Date.now();
    var o = outlierOf(it), sm = subMultipleOf(it), eng = engagementOf(it), age = channelAgeDays(it, now);
    var badges = badgesOf(it).map(function (b) { return '<span class="badge ' + b.cls + '">' + esc(b.text) + '</span>'; }).join('');
    var nl = nicheLabel(it);
    var tags = '';
    if (nl) tags += '<span class="badge tag">' + esc(nl) + '</span>';
    if (it.source === 'api') tags += '<span class="badge tag">' + esc(langLabel(it)) + '</span>';
    var saved = isSavedVideo(it.key);
    var isSample = it.source === 'sample';
    var videoLabel = isSample ? '영상 찾기' : '영상 열기';
    var channelLabel = isSample ? '채널 찾기' : '채널 열기';
    var rankHtml = rank ? '<span class="rank" aria-hidden="true">' + pad2(rank) + '</span>' : '<span class="badge tag">저장됨</span>';
    return '<li class="card" data-key="' + esc(it.key) + '" data-source="' + esc(it.source) + '" data-lang="' + esc(it.lang) + '" data-views="' + it.views + '" data-subs="' + it.subs + '" data-age="' + age + '" data-ago-hours="' + ((now - it.publishedAt) / HOUR).toFixed(2) + '" data-outlier="' + o.toFixed(3) + '" data-submult="' + sm.toFixed(3) + '">'
      + '<div class="card-head">' + rankHtml + '<div class="badges">' + badges + tags + '</div>'
      + '<button class="save-btn" type="button" data-save="' + esc(it.key) + '" aria-pressed="' + (saved ? 'true' : 'false') + '" aria-label="' + (saved ? '찜 해제: ' : '찜하기: ') + esc(it.title) + '">' + STAR_SVG + '</button></div>'
      + '<h3 class="card-title"><a href="' + esc(it.videoUrl) + '" target="_blank" rel="noopener noreferrer">' + esc(it.title) + '</a></h3>'
      + '<p class="card-channel"><b>' + esc(it.channelTitle) + '</b><span class="sep" aria-hidden="true">·</span><span>구독자 ' + fmtCompact(it.subs) + '</span><span class="sep" aria-hidden="true">·</span><span>채널 ' + fmtFull(age) + '일</span></p>'
      + '<dl class="metrics">'
      + '<div class="metric lead-metric"><dt>아웃라이어</dt><dd>' + fmtX(o) + '</dd></div>'
      + '<div class="metric"><dt>구독자 대비</dt><dd>' + fmtX(sm) + '</dd></div>'
      + '<div class="metric"><dt>참여율</dt><dd>' + fmtPct(eng) + '</dd></div>'
      + '<div class="metric"><dt>조회수</dt><dd title="' + fmtFull(it.views) + '회">' + fmtCompact(it.views) + '</dd></div>'
      + '</dl>'
      + '<p class="card-foot">좋아요 ' + fmtCompact(it.likes) + ' · 댓글 ' + fmtCompact(it.comments) + ' · ' + fmtWhen(it.publishedAt, now) + ' · ' + fmtDuration(it.durationSec) + '</p>'
      + '<div class="card-actions">'
      + '<a class="act" href="' + esc(it.videoUrl) + '" target="_blank" rel="noopener noreferrer">' + videoLabel + EXT_SVG + '</a>'
      + '<a class="act" href="' + esc(it.channelUrl) + '" target="_blank" rel="noopener noreferrer">' + channelLabel + EXT_SVG + '</a>'
      + '<button class="act" type="button" data-detail="' + esc(it.key) + '">상세 지표</button>'
      + '</div></li>';
  }

  function emptyTextFor() {
    var active = activeFilterCount();
    if (state.mode === 'api') {
      if (state.filters.q) active -= 1;
      if (active < 0) active = 0;
      if (!state.items.length) return '유튜브에서 이 조건의 영상을 찾지 못했습니다. 키워드를 바꾸거나 다른 언어로 다시 검색해 보세요.';
      return '지금 결과는 유튜브에서 ‘' + (state.lastSearch ? state.lastSearch.q : '') + '’로 가져온 ' + state.items.length + '개입니다. 필터 ' + active + '개 때문에 모두 숨겨졌습니다. 필터를 넓히거나 다시 검색하세요.';
    }
    return active ? '필터를 넓히거나 초기화를 눌러 보세요.' : '예시 데이터가 비어 있습니다.';
  }

  function renderResults() {
    var list = filteredSorted();
    state.view = list;
    $('#resultCount').textContent = String(list.length);
    var sub = SORT_LABELS[state.filters.sort] + ' · 전체 ' + state.items.length + '개 중 ' + list.length + '개 표시';
    $('#resultsSub').textContent = sub;
    $('#results').innerHTML = list.map(function (it, i) { return cardHtml(it, i + 1, false); }).join('');
    var empty = $('#emptyState');
    empty.hidden = list.length > 0;
    if (!list.length) $('#emptyText').textContent = emptyTextFor();
    renderAnalysis(list);
  }

  // ─────────────────────────────────────────────
  // 렌더: 저장함
  // ─────────────────────────────────────────────
  function renderSaved() {
    var vids = state.saved.filter(function (s) { return s.type === 'video'; });
    var chs = state.saved.filter(function (s) { return s.type === 'channel'; });
    $('#savedCount').textContent = String(state.saved.length);
    $('#savedVideoCount').textContent = String(vids.length);
    $('#savedChannelCount').textContent = String(chs.length);
    $('#savedVideos').innerHTML = vids.map(function (s) { return cardHtml(s.item, 0, true); }).join('');
    $('#savedChannels').innerHTML = chs.map(function (s) {
      var now = Date.now();
      var age = Math.max(0, Math.floor((now - s.channelCreatedAt) / DAY));
      var label = s.source === 'sample' ? '채널 찾기' : '채널 열기';
      var meta = '구독자 ' + fmtCompact(s.subs) + ' · 채널 ' + fmtFull(age) + '일' + (s.niche && NICHES[s.niche] ? ' · ' + NICHES[s.niche] : '');
      return '<li class="channel-row" data-key="' + esc(s.key) + '">'
        + '<span class="ch-name">' + esc(s.channelTitle) + '</span>'
        + '<span class="ch-meta">' + esc(meta) + '</span>'
        + '<span class="ch-actions"><a class="act" href="' + esc(s.channelUrl) + '" target="_blank" rel="noopener noreferrer">' + label + EXT_SVG + '</a>'
        + '<button class="act" type="button" data-unsave-channel="' + esc(s.channelId) + '" aria-label="' + esc(s.channelTitle) + ' 채널 저장 삭제">삭제</button></span></li>';
    }).join('');
    $('#savedEmpty').hidden = state.saved.length > 0;
    $('#savedVideos').hidden = vids.length === 0;
    $('#savedChannels').hidden = chs.length === 0;
  }

  function persistSaved() {
    storeSet(LS.saved, JSON.stringify(state.saved));
  }

  function toggleSaveVideo(key) {
    var idx = -1;
    for (var i = 0; i < state.saved.length; i++) {
      if (state.saved[i].type === 'video' && state.saved[i].key === key) { idx = i; break; }
    }
    var added;
    if (idx >= 0) {
      state.saved.splice(idx, 1); added = false;
    } else {
      var it = null;
      for (var j = 0; j < state.items.length; j++) if (state.items[j].key === key) { it = state.items[j]; break; }
      if (!it) {
        for (var m = 0; m < state.saved.length; m++) if (state.saved[m].type === 'video' && state.saved[m].key === key) it = state.saved[m].item;
      }
      if (!it) return;
      state.saved.unshift({ type: 'video', key: key, item: JSON.parse(JSON.stringify(it)), savedAt: Date.now() });
      added = true;
    }
    persistSaved();
    renderSaved();
    renderResults();
    toast(added ? '저장함에 담았어요' : '저장함에서 뺐어요');
  }

  function toggleSaveChannel(src) {
    var cid = src.channelId;
    var idx = -1;
    for (var i = 0; i < state.saved.length; i++) {
      if (state.saved[i].type === 'channel' && state.saved[i].channelId === cid) { idx = i; break; }
    }
    var added;
    if (idx >= 0) {
      state.saved.splice(idx, 1); added = false;
    } else {
      state.saved.unshift({
        type: 'channel', key: 'ch:' + cid, channelId: cid, channelTitle: src.channelTitle,
        subs: src.subs, channelCreatedAt: src.channelCreatedAt, niche: src.niche || '', lang: src.lang || '',
        channelUrl: src.channelUrl, source: src.source, savedAt: Date.now()
      });
      added = true;
    }
    persistSaved();
    renderSaved();
    toast(added ? '채널을 저장함에 담았어요' : '저장한 채널에서 뺐어요');
    if (state.detailItem && state.detailItem.channelId === cid) renderDetailFoot(state.detailItem);
  }

  function removeChannelByInput(inputId) {
    var c = null;
    for (var i = 0; i < state.saved.length; i++) {
      if (state.saved[i].type === 'channel' && state.saved[i].channelId === inputId) { c = state.saved[i]; break; }
    }
    if (!c) return;
    toggleSaveChannel(c);
  }

  // ─────────────────────────────────────────────
  // 렌더: 상세 모달
  // ─────────────────────────────────────────────
  function avgBasisText(it) {
    if (it.avgBasis === 'sample') return '예시 데이터 값';
    if (it.avgBasis === 'recent') return '최근 ' + (it.avgSample || 20) + '개 업로드 영상 평균';
    return '채널 전체 영상 평균 (총 조회수 ÷ 영상 수)';
  }
  function renderDetail(it) {
    state.detailItem = it;
    var now = Date.now();
    var o = outlierOf(it), sm = subMultipleOf(it), eng = engagementOf(it), age = channelAgeDays(it, now);
    $('#detailTitle').textContent = it.title;
    var rows = [];
    rows.push(['조회수', fmtFull(it.views) + '회']);
    rows.push(['좋아요', fmtFull(it.likes) + '개']);
    rows.push(['댓글', fmtFull(it.comments) + '개']);
    rows.push(['참여율', fmtPct(eng) + ' = (좋아요 ' + fmtFull(it.likes) + ' + 댓글 ' + fmtFull(it.comments) + ') ÷ 조회수 ' + fmtFull(it.views)]);
    rows.push(['아웃라이어 점수', fmtX(o) + ' = 조회수 ' + fmtFull(it.views) + ' ÷ 채널 평균 ' + fmtFull(Math.round(it.avgViews))]);
    rows.push(['구독자 대비 배수', fmtX(sm) + ' = 조회수 ' + fmtFull(it.views) + ' ÷ 구독자 ' + fmtFull(it.subs)]);
    rows.push(['채널 평균 조회수', fmtFull(Math.round(it.avgViews)) + '회 · ' + avgBasisText(it)]);
    rows.push(['구독자', fmtFull(it.subs) + '명']);
    rows.push(['채널 개설', fmtDateAbs(it.channelCreatedAt) + ' · ' + fmtFull(age) + '일 됨']);
    rows.push(['업로드', fmtDateAbs(it.publishedAt) + ' · ' + fmtWhen(it.publishedAt, now)]);
    rows.push(['영상 길이', fmtDuration(it.durationSec)]);
    rows.push(['언어', langLabel(it)]);
    rows.push(['분야', nicheLabel(it) || '—']);
    rows.push(['데이터 출처', it.source === 'api' ? 'YouTube Data API v3' : '예시 데이터']);
    if (it.source === 'api') rows.push(['영상 ID', it.id]);
    var badgeHtml = badgesOf(it).map(function (b) { return '<span class="badge ' + b.cls + '">' + esc(b.text) + '</span>'; }).join(' ');
    var html = '<div class="detail-channel"><b>' + esc(it.channelTitle) + '</b><span class="sep" aria-hidden="true">·</span><span>구독자 ' + fmtCompact(it.subs) + '</span><span class="sep" aria-hidden="true">·</span><span>채널 ' + fmtFull(age) + '일</span></div>';
    if (badgeHtml) html += '<div class="badges">' + badgeHtml + '</div>';
    html += '<table class="detail-table"><tbody>' + rows.map(function (r) {
      return '<tr><th scope="row">' + esc(r[0]) + '</th><td>' + esc(r[1]) + '</td></tr>';
    }).join('') + '</tbody></table>';
    html += '<p class="formula-note"><b>계산식</b> 아웃라이어 점수 = 영상 조회수 ÷ 채널 평균 조회수 · 구독자 대비 배수 = 영상 조회수 ÷ 구독자 수 · 참여율 = (좋아요 + 댓글) ÷ 조회수 × 100. 배지 기준: 🔥 5배+ 대박(아웃라이어 5 이상) · 🌱 신생 급상승(채널 30일 이내·아웃라이어 2 이상) · 💎 소형 채널 히트(구독자 1만 미만·조회수 10만 이상).</p>';
    if (it.desc) html += '<p class="detail-desc">' + esc(it.desc) + '</p>';
    if (it.source === 'sample') html += '<p class="formula-note">예시 데이터의 링크는 유튜브 검색으로 연결됩니다. 실제 영상 주소는 YouTube API 키를 연결해 검색하면 나옵니다.</p>';
    $('#detailBody').innerHTML = html;
    $('#detailBody').scrollTop = 0;
    renderDetailFoot(it);
  }
  function renderDetailFoot(it) {
    var isSample = it.source === 'sample';
    var savedCh = isSavedChannel(it.channelId);
    $('#detailFoot').innerHTML =
      '<a class="btn primary sm" href="' + esc(it.videoUrl) + '" target="_blank" rel="noopener noreferrer">' + (isSample ? '유튜브에서 찾기' : '영상 열기') + '</a>'
      + '<a class="btn secondary sm" href="' + esc(it.channelUrl) + '" target="_blank" rel="noopener noreferrer">' + (isSample ? '채널 찾기' : '채널 열기') + '</a>'
      + '<button class="btn secondary sm" type="button" id="btnSaveChannel" data-channel-id="' + esc(it.channelId) + '" aria-pressed="' + (savedCh ? 'true' : 'false') + '">' + (savedCh ? '채널 저장됨' : '채널 저장') + '</button>';
  }
  function openDetail(key) {
    var it = null;
    for (var i = 0; i < state.view.length; i++) if (state.view[i].key === key) { it = state.view[i]; break; }
    if (!it) {
      for (var j = 0; j < state.saved.length; j++) if (state.saved[j].type === 'video' && state.saved[j].key === key) { it = state.saved[j].item; break; }
    }
    if (!it) return;
    renderDetail(it);
    var dlg = $('#detailModal');
    if (dlg.open) dlg.close();
    dlg.showModal();
    $('#detailBody').scrollTop = 0;
  }

  // ─────────────────────────────────────────────
  // 렌더: 제목 패턴 · 분석
  // ─────────────────────────────────────────────
  function renderTitles() {
    var t = state.titles;
    var chip = $('#titleSource');
    if (t.items.length) {
      chip.hidden = false;
      chip.textContent = t.source === 'ai' ? ('Gemini · ' + t.model) : '무료 공식 5종';
      chip.className = 'source-chip' + (t.source === 'ai' ? ' ai' : '');
    } else {
      chip.hidden = true;
    }
    $('#titleEmpty').hidden = t.items.length > 0 || t.aiLoading;
    if ($('#titleEmpty').hidden === false) {
      $('#titleEmpty').innerHTML = t.aiLoading ? 'Gemini가 제목을 쓰고 있습니다…' : '주제를 넣고 <b>무료 공식으로 5개 만들기</b>를 누르면 공식별 제목 5개가 여기에 나옵니다. 마음에 드는 제목은 복사해서 바로 쓸 수 있습니다.';
    }
    var errBox = $('#titleError');
    if (t.error) {
      errBox.hidden = false;
      var html = '<b>' + esc(t.error.head) + '</b> ' + esc(t.error.body || '');
      if (t.attempts && t.attempts.length) {
        html += '<ul>' + t.attempts.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul>';
      }
      errBox.innerHTML = html;
    } else {
      errBox.hidden = true;
      errBox.innerHTML = '';
    }
    $('#titleList').innerHTML = t.items.map(function (it, i) {
      return '<li class="pattern-item"><div class="p-head"><span class="p-name">' + esc(it.pattern) + '</span>'
        + '<button class="act" type="button" data-copy-title="' + i + '" aria-label="제목 복사: ' + esc(it.title) + '">복사</button></div>'
        + '<p class="p-title">' + esc(it.title) + '</p>'
        + (it.reason ? '<p class="p-why">' + esc(it.reason) + '</p>' : '')
        + '</li>';
    }).join('');
    var att = $('#titleAttempts');
    if (t.source === 'ai' && t.attempts && t.attempts.length) {
      att.hidden = false;
      att.textContent = '사용하지 못한 모델: ' + t.attempts.join(' / ');
    } else if (t.source === 'ai') {
      att.hidden = false;
      att.textContent = '마음에 안 들면 ‘무료 공식으로 5개 만들기’를 다시 눌러 무료 제목으로 돌아갈 수 있습니다.';
    } else {
      att.hidden = true;
      att.textContent = '';
    }
    $('#btnFreeTitles').disabled = !!t.aiLoading;
    $('#btnAiTitles').disabled = !!t.aiLoading;
  }

  function analyzeTitles(items) {
    var n = items.length;
    if (!n) return null;
    var stop = { '그리고': 1, '근데': 1, '진짜': 1, '이거': 1, '그거': 1, '저거': 1, '하면': 1, '하는': 1, '하기': 1, '있는': 1, '없는': 1, '이렇게': 1, '그렇게': 1, '때문': 1, '위한': 1, '대한': 1, '에서': 1, '으로': 1, '까지': 1, '부터': 1, '보다': 1, '처럼': 1, '만큼': 1, '한다': 1, '됩니다': 1, '합니다': 1, '이런': 1, '그런': 1, '우리': 1, '여러분': 1, '오늘': 1, '지금': 1, '바로': 1, '정말': 1, '너무': 1, '가장': 1, '모든': 1, '어떤': 1, '무엇': 1, '어떻게': 1, '이것': 1, '그것': 1, '저것': 1, '때': 1, '및': 1, '더': 1, '안': 1, '잘': 1, '딱': 1, '한': 1, '두': 1, '세': 1, '다섯': 1 };
    var len = 0, num = 0, q = 0, br = 0, emo = 0, freq = {};
    for (var i = 0; i < n; i++) {
      var t = items[i].title || '';
      len += t.length;
      if (/\d/.test(t)) num++;
      if (/\?|？/.test(t)) q++;
      if (/[()[\]【】<>]/.test(t)) br++;
      if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(t)) emo++;
      var words = t.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(function (w) {
        return w && w.length >= 2 && !stop[w] && !/^\d+$/.test(w);
      });
      for (var j = 0; j < words.length; j++) freq[words[j]] = (freq[words[j]] || 0) + 1;
    }
    var top = Object.keys(freq).map(function (w) { return [w, freq[w]]; })
      .filter(function (x) { return x[1] >= 2; })
      .sort(function (a, b) { return b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); })
      .slice(0, 8);
    return { n: n, avgLen: len / n, num: Math.round(num / n * 100), q: Math.round(q / n * 100), br: Math.round(br / n * 100), emo: Math.round(emo / n * 100), top: top };
  }

  function renderAnalysis(items) {
    var r = analyzeTitles(items);
    var grid = $('#analysisGrid'), chips = $('#wordChips'), empty = $('#analysisEmpty');
    var src = state.mode === 'api' ? 'YouTube 결과' : '예시 데이터';
    $('#analysisChip').textContent = src + ' ' + items.length + '개';
    if (!r) {
      grid.innerHTML = '';
      chips.innerHTML = '';
      empty.hidden = false;
      $('#analysisSub').textContent = '지금 필터된 결과의 제목을 무료로 분석합니다.';
      return;
    }
    empty.hidden = true;
    $('#analysisSub').textContent = '지금 필터된 결과 ' + r.n + '개의 제목을 무료로 분석한 값입니다. 숫자·질문·괄호·이모지가 얼마나 쓰였는지, 자주 반복된 단어를 보여 줍니다.';
    grid.innerHTML =
      '<div class="analysis-cell"><dt>평균 제목 길이</dt><dd>' + r.avgLen.toFixed(1) + '자</dd></div>'
      + '<div class="analysis-cell"><dt>숫자 포함</dt><dd>' + r.num + '%</dd></div>'
      + '<div class="analysis-cell"><dt>물음표 포함</dt><dd>' + r.q + '%</dd></div>'
      + '<div class="analysis-cell"><dt>괄호·이모지</dt><dd>' + r.br + '% · ' + r.emo + '%</dd></div>';
    if (r.top.length) {
      chips.innerHTML = r.top.map(function (x) {
        return '<span class="word-chip">' + esc(x[0]) + ' <span>' + x[1] + '회</span></span>';
      }).join('');
    } else {
      chips.innerHTML = '<span class="tone-note">두 번 이상 반복된 단어가 없습니다.</span>';
    }
  }

  // ─────────────────────────────────────────────
  // 제목 생성 (무료 · Gemini)
  // ─────────────────────────────────────────────
  function freeTitles(topic, target) {
    return TITLE_PATTERNS.map(function (p) {
      return { pattern: p.name, title: p.build(topic, target), reason: p.why };
    });
  }
  function generateFree(silent) {
    var raw = $('#titleTopic').value.trim();
    if (!raw) {
      state.titles.error = { head: '주제를 입력해 주세요.', body: '예: 겨울 베란다 결로' };
      state.titles.attempts = [];
      renderTitles();
      $('#titleTopic').focus();
      return false;
    }
    var topic = cleanTopic(raw), target = $('#titleTarget').value.trim();
    state.titles.topic = topic;
    state.titles.target = target;
    state.titles.items = freeTitles(topic, target);
    state.titles.source = 'free';
    state.titles.model = '';
    state.titles.attempts = [];
    state.titles.error = null;
    renderTitles();
    if (!silent) toast('무료 공식으로 제목 5개를 만들었어요');
    return true;
  }

  function parseGeminiJson(text) {
    var s = String(text || '').trim();
    s = s.replace(/^```[a-zA-Z]*\s*/, '').replace(/\s*```$/, '');
    var a = s.indexOf('{'), b = s.lastIndexOf('}');
    if (a >= 0 && b > a) s = s.slice(a, b + 1);
    try { return JSON.parse(s); } catch (e) { return null; }
  }
  function normalizeGeminiTitles(obj) {
    var arr = null;
    if (Array.isArray(obj)) arr = obj;
    else if (obj && Array.isArray(obj.titles)) arr = obj.titles;
    else if (obj && typeof obj.titles === 'object') arr = [obj.titles];
    if (!arr) return [];
    var out = [];
    for (var i = 0; i < arr.length && out.length < 5; i++) {
      var x = arr[i];
      if (typeof x === 'string') {
        if (x.trim()) out.push({ pattern: 'Gemini 제목 ' + (out.length + 1), title: x.trim().slice(0, 120), reason: '' });
      } else if (x && typeof x === 'object') {
        var title = String(x.title || x.headline || x.text || '').trim();
        if (title) out.push({
          pattern: String(x.pattern || x.formula || x.type || ('Gemini 제목 ' + (out.length + 1))).slice(0, 30),
          title: title.slice(0, 140),
          reason: String(x.reason || x.why || '').slice(0, 200)
        });
      }
    }
    return out;
  }

  function fetchWithTimeout(url, opts, ms) {
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = null;
    if (ctrl) {
      opts = Object.assign({}, opts, { signal: ctrl.signal });
      timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, ms || 25000);
    }
    return fetch(url, opts).then(function (res) {
      if (timer) clearTimeout(timer);
      return res;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  function geminiGenerate(topic, target) {
    var prompt = '너는 한국어 유튜브 쇼츠 제목 카피라이터다.\n'
      + '주제: ' + topic + '\n'
      + (target ? '보여줄 대상: ' + target + '\n' : '')
      + '아래 5가지 공식으로 클릭하고 싶은 한국어 쇼츠 제목을 하나씩 만들어라.\n'
      + '1) 숫자 리스트형 2) 경고·손실 회피형 3) 반전·비밀 공개형 4) 질문·호기심형 5) 따라하기·결과 약속형\n'
      + '조건: 제목당 30자 이내, 과장·거짓 약속·이모지·해시태그 금지, 자연스러운 한국어.\n'
      + '반드시 아래 JSON 형식으로만 답하라.\n'
      + '{"titles":[{"pattern":"공식 이름","title":"제목","reason":"왜 통하는지 한 문장"}]}';
    var attempts = [];
    var body = JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.9, responseMimeType: 'application/json' }
    });
    var chain = GEMINI_MODELS.slice();

    function tryModel(i) {
      if (i >= chain.length) return Promise.resolve({ ok: false, attempts: attempts, titles: [] });
      var model = chain[i];
      var url = GEMINI_API + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(state.geminiKey);
      return fetchWithTimeout(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body }, 25000)
        .then(function (res) {
          if (!res.ok) {
            return res.text().then(function (txt) {
              var msg = '';
              try { var j = JSON.parse(txt); msg = j && j.error && j.error.message ? j.error.message : ''; } catch (e) { msg = txt.slice(0, 120); }
              attempts.push(model + ': HTTP ' + res.status + (msg ? ' · ' + String(msg).slice(0, 90) : ''));
              return tryModel(i + 1);
            });
          }
          return res.json().then(function (data) {
            var text = '';
            try {
              text = data.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('');
            } catch (e) { text = ''; }
            var titles = normalizeGeminiTitles(parseGeminiJson(text));
            if (!titles.length) {
              attempts.push(model + ': 응답에서 제목 JSON을 찾지 못함');
              return tryModel(i + 1);
            }
            return { ok: true, model: model, titles: titles, attempts: attempts };
          });
        }, function (err) {
          attempts.push(model + ': ' + ((err && err.name === 'AbortError') ? '시간 초과' : '네트워크 오류'));
          return tryModel(i + 1);
        });
    }
    return tryModel(0);
  }

  async function generateAI() {
    var raw = $('#titleTopic').value.trim();
    if (!raw) {
      state.titles.error = { head: '주제를 입력해 주세요.', body: '예: 겨울 베란다 결로' };
      state.titles.attempts = [];
      renderTitles();
      $('#titleTopic').focus();
      return;
    }
    if (!state.geminiKey) {
      $('#geminiFold').open = true;
      state.titles.error = { head: 'Gemini 키가 아직 없습니다.', body: 'Gemini API 키 연결에 키를 넣고 연결을 누르면 AI 제목을 만들 수 있습니다. 무료 공식 제목은 그대로 있습니다.' };
      state.titles.attempts = [];
      renderTitles();
      $('#geminiKeyInput').focus();
      return;
    }
    var topic = cleanTopic(raw), target = $('#titleTarget').value.trim();
    if (!state.titles.items.length || state.titles.topic !== topic || state.titles.source !== 'ai') {
      state.titles.topic = topic;
      state.titles.target = target;
      state.titles.items = freeTitles(topic, target);
      state.titles.source = 'free';
      state.titles.model = '';
    }
    state.titles.error = null;
    state.titles.attempts = [];
    state.titles.aiLoading = true;
    renderTitles();
    var result = await geminiGenerate(topic, target);
    state.titles.aiLoading = false;
    if (result.ok) {
      state.titles.items = result.titles;
      state.titles.source = 'ai';
      state.titles.model = result.model;
      state.titles.attempts = result.attempts;
      state.titles.error = null;
      toast('Gemini ' + result.model + '로 제목을 다듬었어요');
    } else {
      state.titles.source = 'free';
      state.titles.model = '';
      state.titles.attempts = result.attempts;
      state.titles.error = { head: 'AI 제목을 만들지 못했습니다.', body: '무료 공식 제목은 그대로 남아 있습니다. 키와 무료 한도를 확인하거나 잠시 뒤 다시 시도하세요.' };
      toast('AI 제목을 만들지 못해 무료 제목을 유지합니다');
    }
    renderTitles();
  }

  // ─────────────────────────────────────────────
  // YouTube Data API
  // ─────────────────────────────────────────────
  function ytRequest(endpoint, params, cost) {
    var url = new URL(YT_API + endpoint);
    Object.keys(params).forEach(function (k) {
      var v = params[k];
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));
    });
    url.searchParams.set('key', state.ytKey);
    chargeQuota(cost);
    return fetchWithTimeout(url.toString(), { method: 'GET' }, 20000).then(function (res) {
      if (!res.ok) {
        return res.text().then(function (txt) {
          var data = null;
          try { data = JSON.parse(txt); } catch (e) {}
          var err = data && data.error ? data.error : {};
          var reason = err.errors && err.errors[0] ? (err.errors[0].reason || '') : (err.status || '');
          var e = new Error(err.message || ('HTTP ' + res.status));
          e.ytError = { status: res.status, reason: reason, message: err.message || ('HTTP ' + res.status) };
          throw e;
        });
      }
      return res.json();
    });
  }

  function ytErrorText(e) {
    var info = e && e.ytError ? e.ytError : { status: 0, reason: '', message: String(e && e.message || '') };
    var msg = String(info.message || '').slice(0, 160);
    if (info.reason === 'quotaExceeded' || (info.status === 403 && /quota/i.test(info.message || ''))) {
      return '오늘의 무료 할당량(10,000유닛)을 다 썼거나 YouTube가 요청을 거절했습니다(quotaExceeded). 내일 다시 시도하거나 Google Cloud 콘솔에서 할당량을 확인하세요.';
    }
    if (info.reason === 'keyInvalid' || info.reason === 'API_KEY_INVALID' || (info.status === 400 && /API key/i.test(info.message || ''))) {
      return 'API 키가 올바르지 않거나 YouTube Data API v3가 사용 설정되지 않았습니다. 키 연결에서 발급받은 키를 다시 확인해 주세요.';
    }
    if (info.reason === 'accessNotConfigured' || (info.status === 403 && /has not been used|disabled/i.test(info.message || ''))) {
      return '이 프로젝트에서 YouTube Data API v3가 사용 설정되지 않았습니다. Google Cloud 콘솔의 API 라이브러리에서 사용 설정을 눌러 주세요.';
    }
    if (info.status === 400) return '요청이 거절되었습니다(400). ' + (msg || '키워드를 바꿔 다시 시도해 보세요.');
    if (info.status === 403) return 'YouTube가 요청을 거절했습니다(403). ' + (msg || '잠시 뒤 다시 시도해 보세요.');
    if (info.status >= 500) return 'YouTube 서버가 잠시 응답하지 않습니다(' + info.status + '). 잠시 뒤 다시 시도해 보세요.';
    if (!info.status) return '네트워크에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.';
    return 'HTTP ' + info.status + ' · ' + (msg || '알 수 없는 오류');
  }

  function parseISODuration(iso) {
    var m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i.exec(iso || '');
    if (!m) return 0;
    return (+(m[1] || 0)) * 86400 + (+(m[2] || 0)) * 3600 + (+(m[3] || 0)) * 60 + Math.round(+(m[4] || 0));
  }

  async function searchYouTube() {
    if (state.loading) return;
    var f = state.filters;
    var q = f.q.trim();
    if (!q) {
      state.error = { title: '키워드를 입력해 주세요.', text: '유튜브 검색은 키워드가 있어야 합니다. 왼쪽 키워드 칸에 찾고 싶은 말을 넣고 다시 눌러 주세요.' };
      syncSourceUI();
      $('#f-q').focus();
      return;
    }
    setLoading(true);
    state.error = null;
    syncSourceUI();
    var langMeta = LANG_META[f.lang] || null;
    var params = {
      part: 'snippet', q: q, type: 'video', videoDuration: 'short', maxResults: 25,
      order: f.sort === 'latest' ? 'date' : 'viewCount'
    };
    if (langMeta) { params.relevanceLanguage = langMeta.relevance; params.regionCode = langMeta.region; }
    if (f.period !== 'all') params.publishedAfter = new Date(Date.now() - Number(f.period) * HOUR).toISOString();
    try {
      var search = await ytRequest('search', params, COST.search);
      var searchItems = (search.items || []).filter(function (i) { return i && i.id && i.id.videoId; });
      if (!searchItems.length) {
        state.mode = 'api';
        state.items = [];
        state.lastSearch = { q: q, lang: f.lang, count: 0, at: Date.now() };
        toast('유튜브 검색 결과가 없습니다');
        return;
      }
      var ids = searchItems.map(function (i) { return i.id.videoId; }).slice(0, 50);
      var videos = await ytRequest('videos', { part: 'snippet,statistics,contentDetails', id: ids.join(','), maxResults: 50 }, COST.videos);
      var vidById = {};
      (videos.items || []).forEach(function (v) { vidById[v.id] = v; });
      var chIds = [];
      (videos.items || []).forEach(function (v) {
        var cid = v && v.snippet && v.snippet.channelId;
        if (cid && chIds.indexOf(cid) === -1) chIds.push(cid);
      });
      var chById = {};
      if (chIds.length) {
        var chs = await ytRequest('channels', { part: 'snippet,statistics,contentDetails', id: chIds.slice(0, 50).join(','), maxResults: 50 }, COST.channels);
        (chs.items || []).forEach(function (c) { chById[c.id] = c; });
      }

      // 채널 평균 조회수: 최근 업로드 20개 평균(최대 10개 채널) → 실패하면 채널 전체 평균으로 대체
      var avgByChannel = {}, sampleNByChannel = {};
      var uploadsChannels = Object.keys(chById).map(function (id) { return chById[id]; }).filter(function (c) {
        return c.contentDetails && c.contentDetails.relatedPlaylists && c.contentDetails.relatedPlaylists.uploads;
      }).slice(0, 10);
      var lists = [];
      for (var i = 0; i < uploadsChannels.length; i++) {
        var c = uploadsChannels[i];
        try {
          var pl = await ytRequest('playlistItems', { part: 'contentDetails', playlistId: c.contentDetails.relatedPlaylists.uploads, maxResults: 20 }, COST.playlistItems);
          var pids = (pl.items || []).map(function (p) { return p.contentDetails && p.contentDetails.videoId; }).filter(Boolean);
          if (pids.length) lists.push({ cid: c.id, ids: pids });
        } catch (e1) { /* 이 채널은 전체 평균으로 */ }
      }
      var allRecent = [];
      lists.forEach(function (x) { x.ids.forEach(function (id) { if (allRecent.indexOf(id) === -1) allRecent.push(id); }); });
      if (allRecent.length) {
        var statsById = {};
        for (var k = 0; k < allRecent.length; k += 50) {
          var chunk = allRecent.slice(k, k + 50);
          try {
            var r = await ytRequest('videos', { part: 'statistics', id: chunk.join(','), maxResults: 50 }, COST.videos);
            (r.items || []).forEach(function (v) { statsById[v.id] = v; });
          } catch (e2) { /* 무시하고 전체 평균으로 */ }
        }
        lists.forEach(function (x) {
          var vals = [];
          x.ids.forEach(function (id) {
            var v = statsById[id];
            if (v && v.statistics && v.statistics.viewCount !== undefined && v.statistics.viewCount !== null) vals.push(Number(v.statistics.viewCount) || 0);
          });
          if (vals.length) {
            avgByChannel[x.cid] = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
            sampleNByChannel[x.cid] = vals.length;
          }
        });
      }

      var now = Date.now();
      var items = [];
      searchItems.forEach(function (si) {
        var v = vidById[si.id.videoId];
        if (!v || !v.snippet) return;
        var st = v.statistics || {};
        var views = Number(st.viewCount || 0), likes = Number(st.likeCount || 0), comments = Number(st.commentCount || 0);
        var ch = chById[v.snippet.channelId];
        var subs = 0, createdAt = now, avg = 0, basis = 'channel', avgN = 0;
        if (ch) {
          subs = Number((ch.statistics && ch.statistics.subscriberCount) || 0);
          createdAt = ch.snippet && ch.snippet.publishedAt ? Date.parse(ch.snippet.publishedAt) : now;
          if (avgByChannel[ch.id]) { avg = avgByChannel[ch.id]; basis = 'recent'; avgN = sampleNByChannel[ch.id] || 20; }
          else {
            var totalViews = Number((ch.statistics && ch.statistics.viewCount) || 0);
            var videoCount = Number((ch.statistics && ch.statistics.videoCount) || 0);
            if (videoCount > 0) { avg = totalViews / videoCount; basis = 'channel'; }
          }
        }
        if (!avg) avg = views || 1;
        var langKey = f.lang !== 'all' ? f.lang : 'unknown';
        var channelId = v.snippet.channelId || '';
        items.push({
          key: 'v:' + v.id, source: 'api', id: v.id,
          title: decodeEntities(v.snippet.title || si.snippet && si.snippet.title || ''),
          channelId: channelId,
          channelTitle: decodeEntities(v.snippet.channelTitle || (ch && ch.snippet && ch.snippet.title) || ''),
          subs: subs, channelCreatedAt: createdAt,
          publishedAt: Date.parse(v.snippet.publishedAt || (si.snippet && si.snippet.publishedAt) || '') || now,
          views: views, likes: likes, comments: comments,
          durationSec: parseISODuration(v.contentDetails && v.contentDetails.duration),
          avgViews: avg, avgBasis: basis, avgSample: avgN,
          lang: langKey, niche: '', desc: decodeEntities(v.snippet.description || '').slice(0, 600),
          videoUrl: 'https://www.youtube.com/watch?v=' + encodeURIComponent(v.id),
          channelUrl: channelId ? 'https://www.youtube.com/channel/' + encodeURIComponent(channelId) : ('https://www.youtube.com/results?search_query=' + encodeURIComponent(v.snippet.channelTitle || '')),
          tags: Array.isArray(v.snippet.tags) ? v.snippet.tags.slice(0, 20) : []
        });
      });
      state.mode = 'api';
      state.items = items;
      state.lastSearch = { q: q, lang: f.lang, count: items.length, at: Date.now() };
      state.error = null;
      toast('유튜브에서 ' + items.length + '개를 가져왔어요');
    } catch (err) {
      state.error = { title: '유튜브에서 가져오지 못했습니다.', text: ytErrorText(err) };
    } finally {
      state.loading = false;
      renderAll();
    }
  }

  function setLoading(v) {
    state.loading = !!v;
    syncSourceUI();
  }

  // ─────────────────────────────────────────────
  // CSV
  // ─────────────────────────────────────────────
  function csvCell(v) {
    var s = String(v === null || v === undefined ? '' : v);
    if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function buildCsv(list) {
    var head = ['순위', '제목', '채널', '구독자', '조회수', '좋아요', '댓글', '참여율(%)', '아웃라이어점수', '구독자대비배수', '채널평균조회수', '채널나이(일)', '채널개설(ISO)', '업로드(ISO)', '길이(초)', '언어', '분야', '배지', '영상링크', '채널링크', '데이터출처'];
    var now = Date.now();
    var lines = [head.map(csvCell).join(',')];
    list.forEach(function (it, i) {
      var badges = badgesOf(it).map(function (b) { return b.text; }).join(' / ');
      lines.push([
        i + 1, it.title, it.channelTitle, it.subs, it.views, it.likes, it.comments,
        engagementOf(it).toFixed(2), outlierOf(it).toFixed(2), subMultipleOf(it).toFixed(2),
        Math.round(it.avgViews), channelAgeDays(it, now),
        new Date(it.channelCreatedAt).toISOString(), new Date(it.publishedAt).toISOString(),
        it.durationSec, it.lang, nicheLabel(it) || '', badges, it.videoUrl, it.channelUrl,
        it.source === 'api' ? 'YouTube Data API' : '예시 데이터'
      ].map(csvCell).join(','));
    });
    return '\uFEFF' + lines.join('\r\n') + '\r\n';
  }
  function downloadCsv() {
    var list = state.view || [];
    if (!list.length) { toast('내보낼 결과가 없습니다'); return; }
    var csv = buildCsv(list);
    var d = new Date();
    var name = 'shorts-hunter-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.csv';
    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = name; a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 2000);
    toast(list.length + '개를 CSV로 내려받았습니다');
  }

  // ─────────────────────────────────────────────
  // 키 연결 UI
  // ─────────────────────────────────────────────
  function syncKeyUI() {
    var ytOn = !!state.ytKey, gmOn = !!state.geminiKey;
    var ys = $('#ytKeyStatus');
    ys.innerHTML = ytOn
      ? '<span class="on">연결됨 · 키 ••••' + esc(last4(state.ytKey)) + '</span>'
      : '<span class="off">연결되지 않음 · 예시 데이터로 체험 중</span>';
    $('#btnYtDisconnect').hidden = !ytOn;
    $('#btnYtConnect').textContent = ytOn ? '키 바꾸기' : '연결';
    if (ytOn) $('#ytKeyInput').placeholder = '새 키로 바꾸려면 붙여넣고 키 바꾸기';
    else $('#ytKeyInput').placeholder = 'AIza로 시작하는 YouTube API 키';

    var gs = $('#geminiKeyStatus');
    gs.innerHTML = gmOn
      ? '<span class="on">연결됨 · 키 ••••' + esc(last4(state.geminiKey)) + '</span>'
      : '<span class="off">연결되지 않음 · 무료 공식만 사용</span>';
    $('#btnGeminiDisconnect').hidden = !gmOn;
    $('#btnGeminiConnect').textContent = gmOn ? '키 바꾸기' : '연결';
  }

  function openKeyModal() {
    state.quota = loadQuota();
    renderQuota();
    syncKeyUI();
    $('#ytKeyError').hidden = true;
    $('#ytKeyError').textContent = '';
    var dlg = $('#keyModal');
    if (!dlg.open) dlg.showModal();
  }
  function connectYt() {
    var inp = $('#ytKeyInput');
    var k = inp.value.trim();
    var errEl = $('#ytKeyError');
    if (!validGoogleKey(k)) {
      errEl.textContent = '키 형식이 올바르지 않습니다. Google Cloud에서 발급받은 AIza… 키를 그대로 붙여넣어 주세요.';
      errEl.hidden = false;
      inp.focus();
      return;
    }
    state.ytKey = k;
    storeSet(LS.ytKey, k);
    inp.value = '';
    errEl.hidden = true;
    state.error = null;
    syncKeyUI();
    syncSourceUI();
    $('#keyModal').close();
    toast('YouTube 키를 연결했습니다. 이제 유튜브에서 찾을 수 있어요');
  }
  function disconnectYt() {
    state.ytKey = '';
    storeDel(LS.ytKey);
    if (state.mode === 'api') {
      state.mode = 'sample';
      state.items = sampleItems();
      state.lastSearch = null;
    }
    state.error = null;
    $('#ytKeyError').hidden = true;
    syncKeyUI();
    renderAll();
    toast('YouTube 키를 삭제했습니다');
  }
  function connectGemini() {
    var inp = $('#geminiKeyInput');
    var k = inp.value.trim();
    var errEl = $('#geminiKeyError');
    if (!validGoogleKey(k)) {
      errEl.textContent = '키 형식이 올바르지 않습니다. Google AI Studio에서 복사한 AIza… 키를 그대로 붙여넣어 주세요.';
      errEl.hidden = false;
      inp.focus();
      return;
    }
    state.geminiKey = k;
    storeSet(LS.geminiKey, k);
    inp.value = '';
    errEl.hidden = true;
    syncKeyUI();
    $('#geminiFold').open = true;
    toast('Gemini 키를 연결했습니다');
  }
  function disconnectGemini() {
    state.geminiKey = '';
    storeDel(LS.geminiKey);
    $('#geminiKeyError').hidden = true;
    syncKeyUI();
    toast('Gemini 키를 삭제했습니다');
  }

  // ─────────────────────────────────────────────
  // 탭
  // ─────────────────────────────────────────────
  var TABS = ['explore', 'saved', 'titles'];
  function setTab(name, focus) {
    if (TABS.indexOf(name) === -1) name = 'explore';
    state.tab = name;
    TABS.forEach(function (t) {
      var btn = $('#tab-' + t), panel = $('#panel-' + t);
      var on = t === name;
      btn.setAttribute('aria-selected', on ? 'true' : 'false');
      btn.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
      if (on && focus) btn.focus();
    });
  }
  function onTabKey(e) {
    var idx = TABS.indexOf(state.tab);
    if (e.key === 'ArrowRight') { e.preventDefault(); setTab(TABS[(idx + 1) % TABS.length], true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setTab(TABS[(idx - 1 + TABS.length) % TABS.length], true); }
    else if (e.key === 'Home') { e.preventDefault(); setTab(TABS[0], true); }
    else if (e.key === 'End') { e.preventDefault(); setTab(TABS[TABS.length - 1], true); }
  }

  // ─────────────────────────────────────────────
  // 필터 읽기 · 초기화
  // ─────────────────────────────────────────────
  function readFilters() {
    var mv = $('#f-minviews').value;
    var minViews = '';
    if (mv !== '' && isFinite(Number(mv))) minViews = Math.max(0, Math.floor(Number(mv)));
    state.filters = {
      q: $('#f-q').value.trim(),
      lang: $('#f-lang').value,
      period: $('#f-period').value,
      age: $('#f-age').value,
      subs: $('#f-subs').value,
      minViews: minViews,
      sort: $('#f-sort').value
    };
  }
  function resetFilters() {
    $('#f-q').value = '';
    $('#f-lang').value = 'all';
    $('#f-period').value = 'all';
    $('#f-age').value = 'all';
    $('#f-subs').value = 'all';
    $('#f-minviews').value = '';
    $('#f-sort').value = 'outlier';
    readFilters();
    renderResults();
    syncSourceUI();
    toast('필터를 초기화했습니다');
  }

  // ─────────────────────────────────────────────
  // 토스트
  // ─────────────────────────────────────────────
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2400);
  }

  // ─────────────────────────────────────────────
  // 복사
  // ─────────────────────────────────────────────
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }, function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch (e) { return false; }
  }

  // ─────────────────────────────────────────────
  // 전체 렌더 · 초기화
  // ─────────────────────────────────────────────
  function renderAll() {
    syncSourceUI();
    renderQuota();
    syncKeyUI();
    renderResults();
    renderSaved();
    renderTitles();
  }

  function bindEvents() {
    // 탭
    TABS.forEach(function (t) {
      var btn = $('#tab-' + t);
      btn.addEventListener('click', function () { setTab(t, false); });
      btn.addEventListener('keydown', onTabKey);
    });

    // 필터 (즉시 반영)
    ['f-q', 'f-lang', 'f-period', 'f-age', 'f-subs', 'f-minviews', 'f-sort'].forEach(function (id) {
      var el = $('#' + id);
      el.addEventListener('input', function () { readFilters(); renderResults(); });
      el.addEventListener('change', function () { readFilters(); renderResults(); });
    });
    $('#f-q').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); $('#btnSearch').click(); }
    });
    $('#btnSearch').addEventListener('click', function () {
      readFilters();
      if (state.ytKey) { searchYouTube(); return; }
      renderResults();
      var n = state.view.length;
      toast(n ? '예시 데이터에서 ' + n + '개를 찾았어요' : '조건에 맞는 예시 데이터가 없습니다');
      $('#results').scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    $('#btnReset').addEventListener('click', resetFilters);

    // 결과 클릭 위임
    $('#results').addEventListener('click', function (e) {
      var sb = e.target.closest('[data-save]');
      if (sb) { toggleSaveVideo(sb.getAttribute('data-save')); return; }
      var db = e.target.closest('[data-detail]');
      if (db) { openDetail(db.getAttribute('data-detail')); return; }
    });
    $('#savedVideos').addEventListener('click', function (e) {
      var sb = e.target.closest('[data-save]');
      if (sb) { toggleSaveVideo(sb.getAttribute('data-save')); return; }
      var db = e.target.closest('[data-detail]');
      if (db) { openDetail(db.getAttribute('data-detail')); return; }
    });
    $('#savedChannels').addEventListener('click', function (e) {
      var ub = e.target.closest('[data-unsave-channel]');
      if (ub) { removeChannelByInput(ub.getAttribute('data-unsave-channel')); }
    });

    // CSV · 예시 데이터로
    $('#btnCsv').addEventListener('click', downloadCsv);
    $('#btnSample').addEventListener('click', function () {
      state.mode = 'sample';
      state.items = sampleItems();
      state.lastSearch = null;
      state.error = null;
      renderAll();
      toast('예시 데이터로 돌아왔습니다');
    });
    $('#btnRetry').addEventListener('click', function () {
      if (state.ytKey) { searchYouTube(); }
      else { state.error = null; syncSourceUI(); }
    });

    // 키 모달
    $('#btnOpenKey').addEventListener('click', openKeyModal);
    $('#btnKeyConnect').addEventListener('click', openKeyModal);
    $('#btnNoticeKey').addEventListener('click', openKeyModal);
    $('#btnYtConnect').addEventListener('click', connectYt);
    $('#btnYtDisconnect').addEventListener('click', disconnectYt);
    $('#ytKeyInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); connectYt(); } });

    // 모달 닫기 (버튼 · 배경 클릭). Esc는 <dialog> 기본 동작.
    document.addEventListener('click', function (e) {
      var cb = e.target.closest('[data-close]');
      if (cb) {
        var dlg = cb.closest('dialog');
        if (dlg) dlg.close();
        return;
      }
      if (e.target && e.target.tagName === 'DIALOG' && e.target.classList.contains('modal')) {
        e.target.close();
      }
    });
    // 상세 모달의 채널 저장 버튼
    $('#detailFoot').addEventListener('click', function (e) {
      var b = e.target.closest('#btnSaveChannel');
      if (b && state.detailItem) toggleSaveChannel(state.detailItem);
    });

    // 제목 패턴
    $('#btnFreeTitles').addEventListener('click', function () { generateFree(false); });
    $('#btnAiTitles').addEventListener('click', generateAI);
    $('#titleTopic').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); generateFree(false); } });
    $('#titleList').addEventListener('click', function (e) {
      var b = e.target.closest('[data-copy-title]');
      if (!b) return;
      var idx = Number(b.getAttribute('data-copy-title'));
      var it = state.titles.items[idx];
      if (!it) return;
      copyText(it.title).then(function (ok) { toast(ok ? '제목을 복사했어요' : '복사하지 못했습니다. 길게 눌러 직접 복사해 주세요'); });
    });
    $('#btnGeminiConnect').addEventListener('click', connectGemini);
    $('#btnGeminiDisconnect').addEventListener('click', disconnectGemini);
    $('#geminiKeyInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); connectGemini(); } });
  }

  function init() {
    state.ytKey = (storeGet(LS.ytKey) || '').trim();
    if (!validGoogleKey(state.ytKey)) state.ytKey = '';
    state.geminiKey = (storeGet(LS.geminiKey) || '').trim();
    if (!validGoogleKey(state.geminiKey)) state.geminiKey = '';
    state.quota = loadQuota();
    state.saved = loadSaved();
    state.items = sampleItems();
    state.filters = { q: '', lang: 'all', period: 'all', age: 'all', subs: 'all', minViews: '', sort: 'outlier' };
    bindEvents();
    setTab('explore', false);
    renderAll();

    // 날짜가 바뀌면 사용량 자동 리셋
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) {
        var q = loadQuota();
        if (q.date !== state.quota.date || q.used !== state.quota.used) {
          state.quota = q;
          renderQuota();
        }
      }
    });

    // PWA 서비스워커 (http/https에서만)
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  }

  // 검증용 읽기 전용 핸들 (키 값은 노출하지 않음)
  window.ShortsHunter = {
    getState: function () {
      return {
        mode: state.mode,
        count: state.items.length,
        view: state.view.map(function (it) { return it.key; }),
        filters: JSON.parse(JSON.stringify(state.filters)),
        saved: state.saved.map(function (s) { return { type: s.type, key: s.key }; }),
        quota: { date: state.quota.date, used: state.quota.used },
        titles: {
          source: state.titles.source, model: state.titles.model,
          count: state.titles.items.length, topic: state.titles.topic,
          attempts: state.titles.attempts.slice(),
          error: state.titles.error ? state.titles.error.head : null
        },
        ytKeyConnected: !!state.ytKey,
        geminiKeyConnected: !!state.geminiKey,
        loading: state.loading,
        error: state.error ? state.error.title : null
      };
    },
    getView: function () {
      return state.view.map(function (it) {
        return {
          key: it.key, title: it.title, channelTitle: it.channelTitle, source: it.source,
          views: it.views, subs: it.subs, likes: it.likes, comments: it.comments,
          outlier: outlierOf(it), subMultiple: subMultipleOf(it), engagement: engagementOf(it),
          lang: it.lang, niche: it.niche, avgViews: it.avgViews, avgBasis: it.avgBasis,
          ageDays: channelAgeDays(it), videoUrl: it.videoUrl, channelUrl: it.channelUrl
        };
      });
    },
    outlierOf: outlierOf, subMultipleOf: subMultipleOf, engagementOf: engagementOf,
    buildCsv: buildCsv, freeTitles: freeTitles
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
