/* 하우스온 스토어 (House On Store) — 쇼피파이형 0원 자사몰
   카탈로그·검색·카테고리 필터·정렬·옵션별 가격·localStorage 장바구니·쿠폰·출장비 무료 진행 바·
   주문서(HO-YYMMDD-XXXX)·영수증 복사/공유/인쇄·최근 주문 20건.
   서버 전송 없음: 이름·연락처는 주문서 텍스트에만 쓰고 이 브라우저에만 저장합니다. */
(function () {
  'use strict';

  var D = window.HOUSEON_STORE;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var LS_CART = 'houseon-store-cart-v1';
  var LS_ORDERS = 'houseon-store-orders-v1';
  var MAX_QTY = 9;
  var COUPON_DEADLINE = new Date(D.coupon.until + 'T23:59:59+09:00').getTime();
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  function pad2(n) { return String(n).padStart(2, '0'); }
  function won(n) { return Number(n).toLocaleString('ko-KR') + '원'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── 상품 일러스트 (카테고리별 라인 아트, 한 가지 그림 언어) ── */
  var ART = {
    mold: '<svg viewBox="0 0 120 76" aria-hidden="true" focusable="false">' +
      '<rect x="18" y="8" width="84" height="60" rx="4" fill="#ffffff" stroke="#1f5c4a" stroke-width="2"/>' +
      '<path d="M60 8v60M18 38h84" fill="none" stroke="#1f5c4a" stroke-width="2"/>' +
      '<rect x="62" y="10.5" width="37.5" height="55" rx="2" fill="#1f5c4a" opacity=".1"/>' +
      '<circle cx="29" cy="47" r="3.4" fill="#1f5c4a" opacity=".3"/>' +
      '<circle cx="37" cy="55" r="2.4" fill="#1f5c4a" opacity=".24"/>' +
      '<circle cx="44" cy="46" r="2" fill="#1f5c4a" opacity=".22"/>' +
      '<circle cx="31" cy="61" r="2.8" fill="#1f5c4a" opacity=".26"/>' +
      '<circle cx="46" cy="58" r="2.2" fill="#1f5c4a" opacity=".24"/>' +
      '<circle cx="24" cy="54" r="1.8" fill="#1f5c4a" opacity=".2"/>' +
      '<path d="M81 20c.7 3.4 1.6 4.3 5 5-3.4.7-4.3 1.6-5 5-.7-3.4-1.6-4.3-5-5 3.4-.7 4.3-1.6 5-5Z" fill="#1f5c4a" opacity=".38"/>' +
      '</svg>',
    drain: '<svg viewBox="0 0 120 76" aria-hidden="true" focusable="false">' +
      '<ellipse cx="60" cy="56" rx="36" ry="12.5" fill="#ffffff" stroke="#1f5c4a" stroke-width="2"/>' +
      '<ellipse cx="60" cy="54" rx="15" ry="6" fill="none" stroke="#1f5c4a" stroke-width="2"/>' +
      '<path d="M51 54h18M56 50l8 8M64 50l-8 8" fill="none" stroke="#1f5c4a" stroke-width="1.5" stroke-linecap="round" opacity=".65"/>' +
      '<path d="M60 16c3.4 5.4 5.4 8.6 5.4 11.4a5.4 5.4 0 0 1-10.8 0c0-2.8 2-6 5.4-11.4Z" fill="#1f5c4a" opacity=".22"/>' +
      '<path d="M30 40c5-8 13-12 20-12M90 40c-5-8-13-12-20-12" fill="none" stroke="#1f5c4a" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 5"/>' +
      '</svg>',
    window: '<svg viewBox="0 0 120 76" aria-hidden="true" focusable="false">' +
      '<rect x="22" y="8" width="76" height="60" rx="4" fill="#ffffff" stroke="#1f5c4a" stroke-width="2"/>' +
      '<path d="M22 40h76M60 8v60" fill="none" stroke="#1f5c4a" stroke-width="2"/>' +
      '<path d="M27 62.5h66" fill="none" stroke="#1f5c4a" stroke-width="5" stroke-linecap="round" opacity=".2"/>' +
      '<path d="M27 45h25M68 45h25" fill="none" stroke="#1f5c4a" stroke-width="5" stroke-linecap="round" opacity=".2"/>' +
      '<circle cx="31" cy="33" r="2.6" fill="#1f5c4a" opacity=".3"/>' +
      '<circle cx="38" cy="29" r="1.8" fill="#1f5c4a" opacity=".24"/>' +
      '<circle cx="35" cy="36" r="1.5" fill="#1f5c4a" opacity=".2"/>' +
      '</svg>',
    office: '<svg viewBox="0 0 120 76" aria-hidden="true" focusable="false">' +
      '<path d="M14 64h92" fill="none" stroke="#1f5c4a" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="20" y="16" width="34" height="48" rx="2" fill="#ffffff" stroke="#1f5c4a" stroke-width="2"/>' +
      '<path d="M20 32h34M20 48h34" fill="none" stroke="#1f5c4a" stroke-width="1.8"/>' +
      '<rect x="64" y="44" width="40" height="5" rx="1.5" fill="#1f5c4a" opacity=".85"/>' +
      '<path d="M68 49v15M100 49v15" fill="none" stroke="#1f5c4a" stroke-width="2" stroke-linecap="round"/>' +
      '<rect x="72" y="20" width="24" height="17" rx="2" fill="#ffffff" stroke="#1f5c4a" stroke-width="2"/>' +
      '<path d="M84 37v7" fill="none" stroke="#1f5c4a" stroke-width="2" stroke-linecap="round"/>' +
      '</svg>',
    care: '<svg viewBox="0 0 120 76" aria-hidden="true" focusable="false">' +
      '<path d="M28 38l32-24 32 24" fill="none" stroke="#1f5c4a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M35 36v30h50V36" fill="none" stroke="#1f5c4a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="55.5" y="27" width="9" height="30" rx="4.5" fill="#ffffff" stroke="#1f5c4a" stroke-width="2"/>' +
      '<path d="M60 35v16" fill="none" stroke="#1f5c4a" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="60" cy="58" r="5.5" fill="#1f5c4a"/>' +
      '<path d="M96 26c3.4 4.6 3.4 9.4 0 14M104 22c4.6 6.4 4.6 15 0 22" fill="none" stroke="#1f5c4a" stroke-width="2" stroke-linecap="round" opacity=".45"/>' +
      '</svg>'
  };

  var ICO = {
    x: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    chev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    tick: '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    tickBig: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    camera: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M4.5 8.3h3l1.4-2h6.2l1.4 2h3A1.5 1.5 0 0 1 21 9.8v8.2a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V9.8a1.5 1.5 0 0 1 1.5-1.5Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13.8" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    ext: '<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><path d="M8 6h10v10M18 6 7 17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    bag: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M5 8h14l-1.1 11.2a1.6 1.6 0 0 1-1.6 1.4H7.7a1.6 1.6 0 0 1-1.6-1.4L5 8Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9 10V7a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
  };

  /* ── 상태 ── */
  var state = {
    cat: 'all',
    q: '',
    sort: 'rec',
    view: 'shop',
    cart: loadCart(),
    orders: loadOrders(),
    product: null
  };
  var openStack = [];
  var toastTimer = null;

  function catName(id) {
    for (var i = 0; i < D.categories.length; i++) if (D.categories[i].id === id) return D.categories[i].name;
    return '';
  }
  function prodById(id) {
    for (var i = 0; i < D.products.length; i++) if (D.products[i].id === id) return D.products[i];
    return null;
  }
  function regionById(id) {
    for (var i = 0; i < D.regions.length; i++) if (D.regions[i].id === id) return D.regions[i];
    return D.regions[0];
  }
  function regionIndex(id) {
    for (var i = 0; i < D.regions.length; i++) if (D.regions[i].id === id) return i;
    return 0;
  }

  /* ── 저장 ── */
  function loadCart() {
    try {
      var raw = localStorage.getItem(LS_CART);
      if (!raw) return { items: [], coupon: null };
      var c = JSON.parse(raw) || {};
      var items = [];
      (Array.isArray(c.items) ? c.items : []).forEach(function (it) {
        var p = it && prodById(it.id);
        if (!p) return;
        var a = Math.min(Math.max(0, Number(it.a) || 0), p.options.length - 1);
        var r = Math.min(Math.max(0, Number(it.r) || 0), D.regions.length - 1);
        var qty = Math.min(MAX_QTY, Math.max(1, Number(it.qty) || 1));
        var key = p.id + '|' + a + '|' + r;
        var ex = null;
        for (var k = 0; k < items.length; k++) if (items[k].key === key) ex = items[k];
        if (ex) ex.qty = Math.min(MAX_QTY, ex.qty + qty);
        else items.push({ key: key, id: p.id, a: a, r: r, qty: qty });
      });
      var coupon = c.coupon === D.coupon.code ? D.coupon.code : null;
      return { items: items, coupon: coupon };
    } catch (e) {
      return { items: [], coupon: null };
    }
  }
  function saveCart() {
    try { localStorage.setItem(LS_CART, JSON.stringify(state.cart)); } catch (e) {}
  }
  function loadOrders() {
    try {
      var a = JSON.parse(localStorage.getItem(LS_ORDERS) || '[]');
      if (!Array.isArray(a)) return [];
      var list = a.filter(function (o) { return o && o.no; });
      if (list.length > 20) {
        list = list.slice(0, 20);
        try { localStorage.setItem(LS_ORDERS, JSON.stringify(list)); } catch (e2) {}
      }
      return list.slice(0, 20);
    } catch (e) { return []; }
  }
  function saveOrders() {
    try { localStorage.setItem(LS_ORDERS, JSON.stringify(state.orders.slice(0, 20))); } catch (e) {}
  }

  /* ── 금액 ── */
  function cartLines() {
    return state.cart.items.map(function (it) {
      var p = prodById(it.id);
      var a = p.options[it.a] || p.options[0];
      var r = regionById(D.regions[it.r] ? D.regions[it.r].id : D.regions[0].id);
      var unit = p.price + (a.delta || 0);
      return {
        key: it.key, id: p.id, name: p.name, cat: p.cat, art: p.art,
        areaName: a.name, regionName: r.name, regionOther: r.id === 'other',
        unit: unit, qty: it.qty, total: unit * it.qty
      };
    });
  }
  function couponEligible(lines) {
    return lines.some(function (l) { return l.cat === D.coupon.category; });
  }
  function totalsFor(lines) {
    var subtotal = lines.reduce(function (s, l) { return s + l.total; }, 0);
    var eligible = couponEligible(lines);
    var couponOn = state.cart.coupon === D.coupon.code;
    var valid = couponOn && subtotal > 0 && eligible && Date.now() <= COUPON_DEADLINE;
    var discount = valid ? Math.min(D.coupon.amount, subtotal) : 0;
    var fee = (subtotal > 0 && subtotal < D.freeVisitThreshold) ? D.baseVisitFee : 0;
    return { subtotal: subtotal, discount: discount, fee: fee, total: Math.max(0, subtotal - discount) + fee, couponOn: couponOn, eligible: eligible, valid: valid };
  }
  function totals() { return totalsFor(cartLines()); }

  /* ── 토스트 ── */
  function toast(msg) {
    var t = $('#toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
  }

  /* ── 오버레이 ── */
  function showOverlay(root, focusSel) {
    root.hidden = false;
    void root.offsetWidth;
    root.classList.add('is-open');
    document.body.classList.add('no-scroll');
    if (openStack.indexOf(root) === -1) openStack.push(root);
    root._lastFocus = document.activeElement;
    if (focusSel) {
      var el = $(focusSel, root);
      if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
    }
  }
  function closeOverlay(root) {
    if (!root || root.hidden) return;
    root.classList.remove('is-open');
    openStack = openStack.filter(function (r) { return r !== root; });
    if (!openStack.length) document.body.classList.remove('no-scroll');
    setTimeout(function () { if (!root.classList.contains('is-open')) root.hidden = true; }, 240);
    if (root._lastFocus && document.contains(root._lastFocus)) {
      try { root._lastFocus.focus({ preventScroll: true }); } catch (e) {}
    }
  }
  function topOverlay() { return openStack.length ? openStack[openStack.length - 1] : null; }

  /* ── 헤더 · 탭 · 카탈로그 ── */
  function renderTabs() {
    var tabs = [{ id: 'all', name: '전체', n: D.products.length }].concat(D.categories.map(function (c) {
      return { id: c.id, name: c.name, n: D.products.filter(function (p) { return p.cat === c.id; }).length };
    }));
    $('#tabs').innerHTML = tabs.map(function (t) {
      var on = state.cat === t.id;
      return '<button class="tab' + (on ? ' is-on' : '') + '" type="button" data-cat="' + t.id + '" aria-pressed="' + on + '">' + esc(t.name) + ' <span class="tab-n">' + t.n + '</span></button>';
    }).join('');
  }

  function visibleProducts() {
    var q = state.q.trim().toLowerCase();
    var terms = q ? q.split(/\s+/) : [];
    var list = D.products.filter(function (p) {
      if (state.cat !== 'all' && p.cat !== state.cat) return false;
      if (!terms.length) return true;
      var hay = (p.name + ' ' + p.summary + ' ' + p.desc + ' ' + p.keywords + ' ' + catName(p.cat) + ' ' + p.options.map(function (o) { return o.name; }).join(' ')).toLowerCase();
      return terms.every(function (t) { return hay.indexOf(t) !== -1; });
    });
    if (state.sort === 'low') list = list.slice().sort(function (a, b) { return a.price - b.price; });
    else if (state.sort === 'high') list = list.slice().sort(function (a, b) { return b.price - a.price; });
    else if (state.sort === 'name') list = list.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ko'); });
    return list;
  }

  function renderGrid() {
    var list = visibleProducts();
    var grid = $('#grid');
    grid.innerHTML = list.map(function (p) {
      return '<a class="card" href="#p=' + p.id + '" data-open="' + p.id + '" aria-label="' + esc(p.name) + ', ' + won(p.price) + '부터, 상세 보기">' +
        '<div class="card-art">' + ART[p.art] + (p.badge ? '<span class="badge">' + esc(p.badge) + '</span>' : '') + '</div>' +
        '<div class="card-body">' +
          '<span class="card-cat">' + esc(catName(p.cat)) + '</span>' +
          '<h3 class="card-name">' + esc(p.name) + '</h3>' +
          '<p class="card-sum">' + esc(p.summary) + '</p>' +
          '<div class="card-foot"><span class="price">' + won(p.price) + '<small>부터</small></span><span class="card-go" aria-hidden="true">' + ICO.chev + '</span></div>' +
        '</div>' +
      '</a>';
    }).join('');
    grid.hidden = list.length === 0;
    $('#empty').hidden = list.length !== 0;
    var q = state.q.trim();
    var label;
    if (q) label = '‘' + q + '’ 검색 결과 ' + list.length + '개';
    else if (state.cat !== 'all') label = catName(state.cat) + ' ' + list.length + '개';
    else label = '전체 ' + D.products.length + '개 상품';
    $('#resultCount').textContent = label;
    if (!list.length) {
      $('#emptyTitle').textContent = '‘' + (q || catName(state.cat)) + '’에 맞는 상품이 없습니다.';
    }
  }

  function resetShop() {
    state.cat = 'all';
    state.q = '';
    state.sort = 'rec';
    var q = $('#q'); if (q) q.value = '';
    var c = $('#qClear'); if (c) c.hidden = true;
    var s = $('#sort'); if (s) s.value = 'rec';
    renderTabs();
    renderGrid();
  }

  function setView(v, noScroll) {
    state.view = v;
    $('#shop').hidden = v !== 'shop';
    $('#ordersView').hidden = v !== 'orders';
    $('#ordersBtn').setAttribute('aria-pressed', String(v === 'orders'));
    document.body.classList.toggle('view-orders', v === 'orders');
    if (v === 'orders') renderOrders();
    if (!noScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ── 상품 상세 ── */
  function openProduct(id) {
    var p = prodById(id);
    if (!p) return;
    var s = { id: p.id, a: 0, r: regionIndex('gunpo'), qty: 1 };
    state.product = s;
    var root = $('#modalRoot');
    root.className = 'overlay sheet-ov';
    root.innerHTML =
      '<div class="sheet product-sheet" role="dialog" aria-modal="true" aria-labelledby="pName">' +
        '<div class="p-art">' +
          '<span class="p-art-svg">' + ART[p.art] + '</span>' +
          (p.badge ? '<span class="badge">' + esc(p.badge) + '</span>' : '') +
          '<button class="icon-btn p-close" type="button" data-close aria-label="상세 닫기">' + ICO.x + '</button>' +
        '</div>' +
        '<div class="p-body">' +
          '<p class="p-cat">' + esc(catName(p.cat)) + '</p>' +
          '<h2 class="p-name" id="pName">' + esc(p.name) + '</h2>' +
          '<p class="p-price"><span id="pPrice">' + won(p.price) + '</span><small>부터 · 옵션에 따라 달라집니다</small></p>' +
          '<p class="p-desc">' + esc(p.desc) + '</p>' +
          '<fieldset class="opt-group"><legend>' + esc(p.areaLabel) + '</legend>' +
            '<div class="opt-list" id="optArea">' +
              p.options.map(function (o, i) {
                return '<button class="opt" type="button" data-a="' + i + '" aria-pressed="' + (i === s.a) + '"><span>' + esc(o.name) + '</span><span class="opt-d">' + (o.delta ? '+' + won(o.delta) : '기본') + '</span></button>';
              }).join('') +
            '</div>' +
          '</fieldset>' +
          '<fieldset class="opt-group"><legend>방문 지역</legend>' +
            '<div class="opt-list row" id="optRegion">' +
              D.regions.map(function (rg, i) {
                return '<button class="opt" type="button" data-r="' + i + '" aria-pressed="' + (i === s.r) + '">' + esc(rg.name) + '</button>';
              }).join('') +
            '</div>' +
            '<p class="opt-note" id="pRegionNote" hidden>기타 지역은 출장 거리에 따라 출장비를 별도로 안내합니다.</p>' +
          '</fieldset>' +
          '<div class="p-qty-row">' +
            '<span class="qty-label">수량</span>' +
            '<div class="stepper">' +
              '<button type="button" data-q="-1" aria-label="수량 줄이기">−</button>' +
              '<span class="q" id="pQty" aria-live="polite">1</span>' +
              '<button type="button" data-q="1" aria-label="수량 늘리기">+</button>' +
            '</div>' +
            '<span class="p-line-total" id="pLineTotal">' + won(p.price) + '</span>' +
          '</div>' +
          '<h3 class="p-sub">시공 포함 내역</h3>' +
          '<ul class="p-list check">' + p.includes.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          '<h3 class="p-sub">주의사항</h3>' +
          '<ul class="p-list dot">' + p.cautions.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
          (p.cat === 'mold' ? '<a class="p-inline-link" href="https://hakmin0509.github.io/wallpaper-check/" target="_blank" rel="noopener">' + ICO.camera + ' 시공 전 벽지가 궁금하면 — 내 벽지 AI 체크하기 ' + ICO.ext + '</a>' : '') +
          '<p class="p-artnote">표시 가격은 시작가이며 최종 금액은 현장 확인 후 확정합니다. 선결제 없음.</p>' +
        '</div>' +
        '<div class="p-foot">' +
          '<button class="btn btn-tonal" type="button" id="pAdd">장바구니 담기</button>' +
          '<button class="btn btn-primary" type="button" id="pBuy">바로 주문서 작성</button>' +
        '</div>' +
      '</div>';
    showOverlay(root, '.p-close');
    syncProduct();
  }

  function syncProduct() {
    var s = state.product;
    if (!s) return;
    var p = prodById(s.id);
    var unit = p.price + p.options[s.a].delta;
    $$('#modalRoot [data-a]').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-a')) === s.a)); });
    $$('#modalRoot [data-r]').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-r')) === s.r)); });
    var note = $('#pRegionNote');
    if (note) note.hidden = D.regions[s.r].id !== 'other';
    $('#pPrice').textContent = won(unit);
    $('#pQty').textContent = s.qty;
    $('#pLineTotal').textContent = won(unit * s.qty);
    var minus = $('#modalRoot [data-q="-1"]'), plus = $('#modalRoot [data-q="1"]');
    if (minus) minus.disabled = s.qty <= 1;
    if (plus) plus.disabled = s.qty >= MAX_QTY;
  }

  function addToCart(goCheckout) {
    var s = state.product;
    if (!s) return;
    var key = s.id + '|' + s.a + '|' + s.r;
    var ex = null;
    state.cart.items.forEach(function (i) { if (i.key === key) ex = i; });
    if (ex) ex.qty = Math.min(MAX_QTY, ex.qty + s.qty);
    else state.cart.items.push({ key: key, id: s.id, a: s.a, r: s.r, qty: s.qty });
    saveCart();
    syncCartUI();
    renderCart();
    closeOverlay($('#modalRoot'));
    if (goCheckout) {
      openCheckout();
    } else {
      openCart();
      toast('장바구니에 담았어요');
    }
  }

  /* ── 장바구니 ── */
  function syncCartUI() {
    var n = state.cart.items.reduce(function (s, i) { return s + i.qty; }, 0);
    var b = $('#cartCount');
    b.textContent = String(n);
    b.hidden = n === 0;
    $('#cartOpen').setAttribute('aria-label', n ? '장바구니 열기, ' + n + '개 담김' : '장바구니 열기');
  }

  function cartItemHTML(l) {
    return '<li class="ci" data-key="' + esc(l.key) + '">' +
      '<div class="ci-art" aria-hidden="true">' + ART[l.art] + '</div>' +
      '<div class="ci-main">' +
        '<p class="ci-name">' + esc(l.name) + '</p>' +
        '<p class="ci-opt">' + esc(l.areaName) + ' · 방문 ' + esc(l.regionName) + '</p>' +
        '<div class="ci-row">' +
          '<div class="stepper sm">' +
            '<button type="button" data-ci="-1" aria-label="' + esc(l.name) + ' 수량 줄이기"' + (l.qty <= 1 ? ' disabled' : '') + '>−</button>' +
            '<span class="q">' + l.qty + '</span>' +
            '<button type="button" data-ci="1" aria-label="' + esc(l.name) + ' 수량 늘리기"' + (l.qty >= MAX_QTY ? ' disabled' : '') + '>+</button>' +
          '</div>' +
          '<span class="ci-price">' + won(l.total) + '</span>' +
          '<button type="button" class="ci-remove" data-ci-remove aria-label="' + esc(l.name) + ' 삭제">삭제</button>' +
        '</div>' +
      '</div>' +
    '</li>';
  }

  function couponBoxHTML() {
    if (state.cart.coupon === D.coupon.code) {
      return '<div class="coupon-box">' +
        '<div class="coupon-applied"><span class="ca-chip">' + ICO.tick + ' <code>' + D.coupon.code + '</code> · −' + won(D.coupon.amount) + '</span>' +
        '<button type="button" id="couponRemove">해제</button></div>' +
        '<p class="cb-hint">' + esc(D.coupon.label) + ' · ' + D.coupon.until + '까지</p>' +
      '</div>';
    }
    return '<div class="coupon-box">' +
      '<div class="cb-row">' +
        '<input id="couponInput" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="쿠폰 코드 입력" aria-label="쿠폰 코드 입력" maxlength="24">' +
        '<button class="btn btn-tonal btn-sm" type="button" id="couponApply">적용</button>' +
      '</div>' +
      '<p class="cb-hint">당근 무료 쿠폰 · ' + esc(D.coupon.code) + ' 입력 시 ' + esc(D.coupon.label) + ' · ' + D.coupon.until + '까지</p>' +
      '<p class="cb-err" id="couponErr" role="alert" hidden></p>' +
    '</div>';
  }

  function progressHTML(subtotal) {
    var th = D.freeVisitThreshold;
    var pct = Math.min(100, Math.round(subtotal / th * 100));
    var done = subtotal >= th;
    var remain = Math.max(0, th - subtotal);
    return '<div class="visit-progress' + (done ? ' is-done' : '') + '">' +
      '<div class="vp-head"><span>' + (done ? '기본 출장비 무료가 적용됐어요' : '기본 출장비 무료까지 ' + won(remain) + ' 남았어요') + '</span><span class="pct">' + pct + '%</span></div>' +
      '<div class="vp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + th + '" aria-valuenow="' + Math.min(subtotal, th) + '" aria-label="기본 출장비 무료 진행"><span class="vp-fill" style="width:' + pct + '%"></span></div>' +
      '<p class="vp-sub">군포·산본·평촌·분당 방문 기준 · ' + won(th) + ' 이상 담으면 기본 출장비 ' + won(D.baseVisitFee) + '이 무료예요.</p>' +
    '</div>';
  }

  function summaryHTML(t) {
    return '<div class="sum-row"><span>상품 합계</span><span id="sumSubtotal">' + won(t.subtotal) + '</span></div>' +
      (t.discount ? '<div class="sum-row disc"><span>쿠폰 할인 (' + esc(D.coupon.code) + ')</span><span id="sumDiscount">−' + won(t.discount) + '</span></div>' : '') +
      '<div class="sum-row"><span>기본 출장비</span><span id="sumVisit">' + (t.fee ? won(t.fee) : '0원 · 무료') + '</span></div>' +
      '<div class="sum-row sum-total"><span>예상 총액</span><span id="sumTotal">' + won(t.total) + '</span></div>' +
      '<p class="foot-note">최종 금액은 현장 확인 후 확정됩니다. 최종 일정·현장 견적 확정 후 결제(선결제 없음).</p>' +
      '<button class="btn btn-primary btn-block" type="button" id="toCheckout">주문서 작성하기</button>';
  }

  function renderCart() {
    var root = $('#cartRoot');
    if (root.hidden && !root.innerHTML) return;
    var body = $('#cartBody'), foot = $('#cartFoot'), head = $('#cartHeadCount');
    if (!body || !foot) return;
    var lines = cartLines();
    var t = totalsFor(lines);
    if (head) head.textContent = lines.length ? lines.reduce(function (s, l) { return s + l.qty; }, 0) + '개' : '';
    if (!lines.length) {
      body.innerHTML = '<div class="cart-empty">' +
        '<span class="ce-ico" aria-hidden="true">' + ICO.bag + '</span>' +
        '<p class="ce-title">아직 담긴 상품이 없어요.</p>' +
        '<p class="ce-desc">곰팡이 시공·하수구 클리닝부터 담아 보세요.</p>' +
        '<button class="btn btn-tonal" type="button" data-cart-browse>상품 보러 가기</button>' +
      '</div>';
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = '<ul class="cart-list">' + lines.map(cartItemHTML).join('') + '</ul>' + couponBoxHTML() + progressHTML(t.subtotal);
    foot.innerHTML = summaryHTML(t);
  }

  function ensureCartShell() {
    var root = $('#cartRoot');
    if (!$('#cartBody')) {
      root.innerHTML =
        '<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="cartTitle">' +
          '<header class="drawer-head"><h2 id="cartTitle">장바구니<span class="cnt" id="cartHeadCount"></span></h2>' +
            '<button class="icon-btn" type="button" data-close aria-label="장바구니 닫기">' + ICO.x + '</button></header>' +
          '<div class="drawer-body" id="cartBody"></div>' +
          '<footer class="drawer-foot" id="cartFoot"></footer>' +
        '</aside>';
    }
  }

  function openCart() {
    var root = $('#cartRoot');
    root.className = 'overlay drawer-ov';
    ensureCartShell();
    renderCart();
    showOverlay(root, '[data-close]');
  }

  function afterCartChange() {
    if (state.cart.coupon) {
      var lines = cartLines();
      if (!lines.length || !couponEligible(lines)) {
        state.cart.coupon = null;
        toast('곰팡이 시공 상품이 빠져 쿠폰이 자동 해제됐어요');
      }
    }
    saveCart();
    syncCartUI();
    renderCart();
  }

  function changeQty(key, d) {
    var it = null;
    state.cart.items.forEach(function (i) { if (i.key === key) it = i; });
    if (!it) return;
    var next = Math.max(1, Math.min(MAX_QTY, it.qty + d));
    if (next === it.qty) return;
    it.qty = next;
    afterCartChange();
  }

  function removeItem(key) {
    state.cart.items = state.cart.items.filter(function (i) { return i.key !== key; });
    var lines = cartLines();
    var autoRelease = !!state.cart.coupon && (!lines.length || !couponEligible(lines));
    afterCartChange();
    if (!autoRelease) toast('상품을 뺐어요');
  }

  function applyCoupon() {
    var inp = $('#couponInput'), err = $('#couponErr');
    if (!inp || !err) return;
    var code = (inp.value || '').trim().toUpperCase();
    var fail = function (m) { err.textContent = m; err.hidden = false; };
    if (!code) { fail('쿠폰 코드를 입력해 주세요.'); inp.focus(); return; }
    if (code !== D.coupon.code) { fail('쿠폰 코드를 확인해 주세요. (' + D.coupon.code + ')'); inp.focus(); return; }
    if (Date.now() > COUPON_DEADLINE) { fail('쿠폰 기간이 끝났습니다 (' + D.coupon.until + '까지).'); return; }
    if (!couponEligible(cartLines())) { fail('곰팡이 시공 상품이 담겨 있을 때 적용됩니다.'); return; }
    state.cart.coupon = D.coupon.code;
    saveCart();
    renderCart();
    toast('쿠폰을 적용했어요 · ' + won(D.coupon.amount) + ' 할인');
  }

  /* ── 주문서 ── */
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function fmtTs(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d.getTime())) return iso;
    return iso + ' (' + WEEK[d.getDay()] + ')';
  }

  function defaultCheckoutRegion(lines) {
    var count = {};
    lines.forEach(function (l) {
      var r = regionById(l.regionName === '군포' ? 'gunpo' : l.regionName === '산본' ? 'sanbon' : l.regionName === '평촌' ? 'pyeongchon' : l.regionName === '분당' ? 'bundang' : 'other');
      count[r.id] = (count[r.id] || 0) + 1;
    });
    var best = 'gunpo', n = -1;
    D.regions.forEach(function (r) {
      if (r.id === 'other') return;
      if ((count[r.id] || 0) > n) { n = count[r.id] || 0; best = r.id; }
    });
    return best;
  }

  function openCheckout() {
    var lines = cartLines();
    if (!lines.length) { toast('장바구니가 비어 있어요'); return; }
    var t = totalsFor(lines);
    var defRegion = defaultCheckoutRegion(lines);
    var root = $('#checkoutRoot');
    root.className = 'overlay sheet-ov';
    root.innerHTML =
      '<div class="sheet checkout-sheet" role="dialog" aria-modal="true" aria-labelledby="coTitle">' +
        '<header class="sheet-head"><h2 id="coTitle">주문서 작성</h2><button class="icon-btn" type="button" data-close aria-label="주문서 닫기">' + ICO.x + '</button></header>' +
        '<form class="co-form" id="coForm" novalidate>' +
          '<div class="co-body">' +
            '<p class="co-lead">주문서를 완성하면 주문 번호가 발급됩니다. 이름·연락처는 주문서 텍스트에만 쓰이고 어디로도 전송되지 않습니다.</p>' +
            '<div class="co-items">' + lines.map(function (l) {
              return '<div class="co-item"><span class="n">' + esc(l.name) + '<small>' + esc(l.areaName) + ' · 방문 ' + esc(l.regionName) + ' · ' + l.qty + '개</small></span><span class="p">' + won(l.total) + '</span></div>';
            }).join('') + '</div>' +
            '<div class="co-total-line"><span>예상 총액</span><b id="coTotal">' + won(t.total) + '</b></div>' +
            '<div class="field"><label for="fName">이름 <span class="req" aria-hidden="true">*</span></label>' +
              '<input id="fName" name="name" type="text" autocomplete="name" placeholder="예: 홍길동" maxlength="30" aria-required="true" aria-describedby="eName">' +
              '<p class="err" id="eName" hidden></p></div>' +
            '<div class="field"><label for="fPhone">연락처 <span class="req" aria-hidden="true">*</span></label>' +
              '<input id="fPhone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="010-0000-0000" maxlength="20" aria-required="true" aria-describedby="ePhone">' +
              '<p class="err" id="ePhone" hidden></p></div>' +
            '<div class="field-row">' +
              '<div class="field"><label for="fRegion">희망 지역 <span class="req" aria-hidden="true">*</span></label>' +
                '<select id="fRegion" name="region" aria-required="true" aria-describedby="eRegion">' +
                  D.regions.map(function (r) { return '<option value="' + r.id + '"' + (r.id === defRegion ? ' selected' : '') + '>' + esc(r.name) + (r.id === 'other' ? ' (상담)' : '') + '</option>'; }).join('') +
                '</select><p class="err" id="eRegion" hidden></p></div>' +
              '<div class="field"><label for="fDate">희망 날짜 <span class="req" aria-hidden="true">*</span></label>' +
                '<input id="fDate" name="date" type="date" min="' + todayISO() + '" aria-required="true" aria-describedby="eDate">' +
                '<p class="err" id="eDate" hidden></p></div>' +
            '</div>' +
            '<div class="field"><label for="fTime">희망 시간대 <span class="req" aria-hidden="true">*</span></label>' +
              '<select id="fTime" name="time" aria-required="true" aria-describedby="eTime">' +
                '<option value="">선택해 주세요</option>' +
                '<option value="오전 9시~12시">오전 9시~12시</option>' +
                '<option value="오후 12시~3시">오후 12시~3시</option>' +
                '<option value="오후 3시~6시">오후 3시~6시</option>' +
                '<option value="상담 후 조율">상담 후 조율</option>' +
              '</select><p class="err" id="eTime" hidden></p></div>' +
            '<div class="field"><label for="fMemo">참고 사진 메모 <span class="opt-tag">선택</span></label>' +
              '<textarea id="fMemo" name="memo" maxlength="600" placeholder="현장 사진·특이사항을 적어 주세요. 사진은 주문 후 문자·카톡으로 이어서 보내 주세요."></textarea></div>' +
            '<p class="privacy-note">이름·연락처는 주문서 텍스트에만 쓰이고 서버로 전송되지 않습니다. 주문 내역은 이 브라우저에만 저장됩니다.</p>' +
          '</div>' +
          '<footer class="sheet-foot">' +
            '<p class="co-demo">0원 예약·견적 주문 데모 · 현장 확인 후 결제</p>' +
            '<button class="btn btn-primary btn-block" type="submit" id="coSubmit">주문서 완성</button>' +
          '</footer>' +
        '</form>' +
      '</div>';
    showOverlay(root, '[data-close]');
  }

  function fieldError(inputId, errId, msg) {
    var el = $('#' + inputId), err = $('#' + errId);
    if (!el || !err) return true;
    var field = el.closest('.field');
    if (msg) {
      if (field) field.classList.add('is-err');
      el.setAttribute('aria-invalid', 'true');
      err.textContent = msg;
      err.hidden = false;
      return false;
    }
    if (field) field.classList.remove('is-err');
    el.removeAttribute('aria-invalid');
    err.hidden = true;
    return true;
  }

  function nextOrderNo(now) {
    var yy = String(now.getFullYear()).slice(-2);
    var base = 'HO-' + yy + pad2(now.getMonth() + 1) + pad2(now.getDate()) + '-';
    var no, guard = 0;
    do {
      no = base + String(Math.floor(1000 + Math.random() * 9000));
      guard++;
    } while (guard < 30 && state.orders.some(function (o) { return o.no === no; }));
    return no;
  }

  function buildOrder(data) {
    var now = new Date();
    var lines = cartLines();
    var t = totalsFor(lines);
    var rg = regionById(data.region);
    return {
      no: nextOrderNo(now),
      ts: now.getTime(),
      status: '예약·견적 요청',
      customer: {
        name: data.name, phone: data.phone, region: rg.id, regionName: rg.name,
        date: data.date, time: data.time, memo: data.memo
      },
      items: lines.map(function (l) {
        return { id: l.id, name: l.name, areaName: l.areaName, regionName: l.regionName, unit: l.unit, qty: l.qty, total: l.total };
      }),
      subtotal: t.subtotal,
      discount: t.discount,
      coupon: t.discount ? D.coupon.code : null,
      visitFee: t.fee,
      total: t.total
    };
  }

  function submitCheckout(e) {
    if (e) e.preventDefault();
    var name = $('#fName').value.trim();
    var phone = $('#fPhone').value.trim();
    var region = $('#fRegion').value;
    var date = $('#fDate').value;
    var time = $('#fTime').value;
    var memo = $('#fMemo').value.trim();
    var digits = phone.replace(/\D/g, '');
    var firstBad = null;
    if (!fieldError('fName', 'eName', name ? '' : '이름을 입력해 주세요.')) firstBad = firstBad || $('#fName');
    if (!fieldError('fPhone', 'ePhone', (digits.length >= 9 && digits.length <= 12) ? '' : '연락처를 숫자 9~12자리로 입력해 주세요.')) firstBad = firstBad || $('#fPhone');
    if (!fieldError('fRegion', 'eRegion', region ? '' : '희망 지역을 선택해 주세요.')) firstBad = firstBad || $('#fRegion');
    var dateMsg = !date ? '희망 날짜를 선택해 주세요.' : (date < todayISO() ? '오늘 이후 날짜를 선택해 주세요.' : '');
    if (!fieldError('fDate', 'eDate', dateMsg)) firstBad = firstBad || $('#fDate');
    if (!fieldError('fTime', 'eTime', time ? '' : '희망 시간대를 선택해 주세요.')) firstBad = firstBad || $('#fTime');
    if (firstBad) {
      firstBad.focus();
      toast('주문서에 빠진 항목이 있어요');
      return;
    }
    var order = buildOrder({ name: name, phone: phone, region: region, date: date, time: time, memo: memo });
    state.orders.unshift(order);
    state.orders = state.orders.slice(0, 20);
    saveOrders();
    state.cart = { items: [], coupon: null };
    saveCart();
    syncCartUI();
    renderCart();
    renderOrders();
    closeOverlay($('#checkoutRoot'));
    closeOverlay($('#cartRoot'));
    openReceipt(order, true);
    toast('주문서가 완성됐어요 · ' + order.no);
  }

  /* ── 주문서 텍스트 · 영수증 ── */
  function orderToText(o) {
    var lines = [];
    lines.push('[하우스온 스토어 주문서]');
    lines.push('주문 번호: ' + o.no);
    lines.push('접수 일시: ' + fmtTs(o.ts));
    lines.push('상태: ' + o.status + ' (결제 전)');
    lines.push('');
    lines.push('고객: ' + o.customer.name + ' / ' + o.customer.phone);
    lines.push('방문 희망: ' + o.customer.regionName + ' · ' + fmtDate(o.customer.date) + ' · ' + o.customer.time);
    lines.push('');
    lines.push('주문 내역');
    o.items.forEach(function (it, i) {
      lines.push((i + 1) + '. ' + it.name);
      lines.push('   옵션: ' + it.areaName + ' · 방문 ' + it.regionName + ' / 수량 ' + it.qty + ' / ' + won(it.unit) + ' = ' + won(it.total));
    });
    lines.push('');
    lines.push('상품 합계: ' + won(o.subtotal));
    if (o.discount) lines.push('쿠폰 할인 (' + o.coupon + '): −' + won(o.discount));
    lines.push('기본 출장비: ' + (o.visitFee ? won(o.visitFee) : '0원 (150,000원 이상 무료)'));
    lines.push('예상 총액: ' + won(o.total));
    if (o.customer.memo) {
      lines.push('');
      lines.push('요청 메모: ' + o.customer.memo);
    }
    lines.push('');
    lines.push('※ 0원 예약·견적 주문 데모입니다. 카드 결제는 연결되어 있지 않으며, 최종 일정·현장 견적 확정 후 결제합니다(선결제 없음).');
    lines.push('※ 문의: 당근 비즈프로필 ‘하우스온’ (군포·산본·평촌·분당)');
    return lines.join('\n');
  }

  function openReceipt(order, fresh) {
    var root = $('#receiptRoot');
    root.className = 'overlay center-ov';
    root._order = order;
    root.innerHTML =
      '<div class="sheet receipt-sheet" role="dialog" aria-modal="true" aria-labelledby="rcTitle">' +
        '<header class="sheet-head"><h2 id="rcTitle">' + (fresh ? '주문서 완성' : '주문 영수증') + '</h2><button class="icon-btn" type="button" data-close aria-label="영수증 닫기">' + ICO.x + '</button></header>' +
        '<div class="rc-body">' +
          '<div class="rc-hero">' +
            '<span class="rc-check" aria-hidden="true">' + ICO.tickBig + '</span>' +
            '<h2>' + (fresh ? '주문서가 완성됐어요' : '저장된 주문서를 열었어요') + '</h2>' +
            '<p class="rc-no">' + esc(order.no) + '</p>' +
            '<p class="rc-demo">0원 예약·견적 주문 데모 · 현장 확인 후 결제</p>' +
          '</div>' +
          '<div class="rc-ticket">' +
            '<div class="rc-row"><span>접수 일시</span><b>' + fmtTs(order.ts) + '</b></div>' +
            '<div class="rc-row"><span>고객</span><b>' + esc(order.customer.name) + ' · ' + esc(order.customer.phone) + '</b></div>' +
            '<div class="rc-row"><span>방문 희망</span><b>' + esc(order.customer.regionName) + ' · ' + esc(fmtDate(order.customer.date)) + ' · ' + esc(order.customer.time) + '</b></div>' +
            '<div class="rc-row"><span>상태</span><b>' + esc(order.status) + ' (결제 전)</b></div>' +
            '<div class="rc-rule"></div>' +
            order.items.map(function (it) {
              return '<div class="rc-item"><p class="nm">' + esc(it.name) + '</p>' +
                '<p class="op">' + esc(it.areaName) + ' · 방문 ' + esc(it.regionName) + '</p>' +
                '<div class="ln"><small>' + won(it.unit) + ' × ' + it.qty + '</small><span>' + won(it.total) + '</span></div></div>';
            }).join('') +
            '<div class="rc-rule"></div>' +
            '<div class="rc-row"><span>상품 합계</span><b>' + won(order.subtotal) + '</b></div>' +
            (order.discount ? '<div class="rc-row"><span>쿠폰 할인 (' + esc(order.coupon) + ')</span><b>−' + won(order.discount) + '</b></div>' : '') +
            '<div class="rc-row"><span>기본 출장비</span><b>' + (order.visitFee ? won(order.visitFee) : '0원 (무료)') + '</b></div>' +
            '<div class="rc-total"><span>예상 총액 (결제 전)</span><b>' + won(order.total) + '</b></div>' +
            (order.customer.memo ? '<p class="rc-memo"><b>요청 메모</b><br>' + esc(order.customer.memo) + '</p>' : '') +
            '<p class="rc-note">최종 일정·현장 견적 확정 후 결제(선결제 없음). 이 주문서는 결제가 아니라 예약·견적 요청입니다. 문의는 당근 비즈프로필 ‘하우스온’으로 주세요.</p>' +
          '</div>' +
        '</div>' +
        '<footer class="sheet-foot">' +
          '<div class="rc-actions">' +
            '<button class="btn btn-primary" type="button" id="rcCopy">주문서 복사</button>' +
            '<button class="btn btn-tonal" type="button" id="rcShare">문자·카톡으로 보내기</button>' +
            '<button class="btn btn-outline wide" type="button" id="rcPrint">인쇄하기</button>' +
          '</div>' +
        '</footer>' +
      '</div>';
    showOverlay(root, '[data-close]');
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
      ta.style.position = 'fixed';
      ta.style.top = '0';
      ta.style.left = '0';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function copyOrder(o) {
    if (!o) return;
    copyText(orderToText(o)).then(function (ok) {
      toast(ok ? '주문서를 복사했어요. 문자·카톡에 붙여 넣어 보내세요.' : '복사가 막혔어요. 주문서를 길게 눌러 복사해 주세요.');
    });
  }
  function shareOrder(o) {
    if (!o) return;
    var text = orderToText(o);
    var title = '하우스온 스토어 주문서 ' + o.no;
    if (navigator.share) {
      navigator.share({ title: title, text: text }).catch(function (err) {
        if (err && err.name === 'AbortError') return;
        toast('공유를 열 수 없어요. 주문서 복사를 이용해 주세요.');
      });
      return;
    }
    toast('문자 앱을 열게요. 열리지 않으면 주문서 복사를 이용해 주세요.');
    try { window.location.href = 'sms:?body=' + encodeURIComponent(text); } catch (e) {}
  }
  function printOrder() {
    document.body.classList.add('is-printing');
    var done = false;
    var cleanup = function () {
      if (done) return;
      done = true;
      document.body.classList.remove('is-printing');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    try { window.print(); } catch (e) { cleanup(); }
    setTimeout(cleanup, 1200);
  }

  /* ── 주문 내역 ── */
  function renderOrders() {
    var list = $('#ordersList');
    if (!list) return;
    var count = state.orders.length;
    var oc = $('#orderCount');
    oc.hidden = count === 0;
    oc.textContent = String(count);
    if (!count) {
      list.innerHTML = '<p class="orders-empty">아직 주문 내역이 없습니다. 상품을 담아 주문서를 완성하면 여기에 저장됩니다.</p>';
      return;
    }
    list.innerHTML = state.orders.map(function (o, idx) {
      var more = o.items.length > 1 ? ' 외 ' + (o.items.length - 1) + '건' : '';
      return '<article class="order-card">' +
        '<div class="oc-top"><span class="oc-no">' + esc(o.no) + '</span><span class="oc-status">' + esc(o.status) + '</span></div>' +
        '<p class="oc-date">' + fmtTs(o.ts) + ' · 방문 희망 ' + esc(fmtDate(o.customer.date)) + ' ' + esc(o.customer.time) + '</p>' +
        '<p class="oc-items">' + esc(o.items[0].name) + more + ' · ' + esc(o.customer.name) + '</p>' +
        '<div class="oc-foot"><span class="oc-total">' + won(o.total) + '</span>' +
          '<div class="oc-btns">' +
            '<button class="btn btn-outline" type="button" data-order-view="' + idx + '">영수증 보기</button>' +
            '<button class="btn btn-tonal" type="button" data-order-copy="' + idx + '">주문서 복사</button>' +
          '</div></div>' +
      '</article>';
    }).join('');
  }

  /* ── 이벤트 연결 ── */
  function bind() {
    var qEl = $('#q'), qClear = $('#qClear'), sortEl = $('#sort');

    qEl.addEventListener('input', function () {
      state.q = qEl.value;
      qClear.hidden = !qEl.value;
      if (state.view !== 'shop') setView('shop', true);
      renderGrid();
    });
    qClear.addEventListener('click', function () {
      qEl.value = '';
      state.q = '';
      qClear.hidden = true;
      renderGrid();
      qEl.focus();
    });
    sortEl.addEventListener('change', function () {
      state.sort = sortEl.value;
      renderGrid();
    });

    $('#tabs').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat]');
      if (!b) return;
      state.cat = b.getAttribute('data-cat');
      if (state.view !== 'shop') setView('shop', true);
      renderTabs();
      renderGrid();
    });

    $('#grid').addEventListener('click', function (e) {
      var a = e.target.closest('[data-open]');
      if (!a) return;
      e.preventDefault();
      openProduct(a.getAttribute('data-open'));
    });

    $('#emptyReset').addEventListener('click', function () {
      resetShop();
    });

    $('#ordersBtn').addEventListener('click', function () {
      setView(state.view === 'orders' ? 'shop' : 'orders');
    });
    $('#ordersBack').addEventListener('click', function () { setView('shop'); });

    $('#ordersList').addEventListener('click', function (e) {
      var v = e.target.closest('[data-order-view]');
      if (v) {
        var o = state.orders[Number(v.getAttribute('data-order-view'))];
        if (o) openReceipt(o, false);
        return;
      }
      var c = e.target.closest('[data-order-copy]');
      if (c) {
        var o2 = state.orders[Number(c.getAttribute('data-order-copy'))];
        if (o2) copyOrder(o2);
      }
    });

    $('#cartOpen').addEventListener('click', openCart);

    $('#couponCopy').addEventListener('click', function () {
      copyText(D.coupon.code).then(function (ok) {
        toast(ok ? '쿠폰 코드 ' + D.coupon.code + '를 복사했어요' : '쿠폰 코드: ' + D.coupon.code);
      });
    });

    $('#brandHome').addEventListener('click', function (e) {
      e.preventDefault();
      if (state.view !== 'shop') setView('shop', true);
      resetShop();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    /* 상품 상세 모달 */
    $('#modalRoot').addEventListener('click', function (e) {
      var root = e.currentTarget;
      if (e.target === root) { closeOverlay(root); return; }
      if (e.target.closest('[data-close]')) { closeOverlay(root); return; }
      var a = e.target.closest('[data-a]');
      if (a) { state.product.a = Number(a.getAttribute('data-a')); syncProduct(); return; }
      var r = e.target.closest('[data-r]');
      if (r) { state.product.r = Number(r.getAttribute('data-r')); syncProduct(); return; }
      var qb = e.target.closest('[data-q]');
      if (qb) {
        state.product.qty = Math.max(1, Math.min(MAX_QTY, state.product.qty + Number(qb.getAttribute('data-q'))));
        syncProduct();
        return;
      }
      if (e.target.closest('#pAdd')) { addToCart(false); return; }
      if (e.target.closest('#pBuy')) { addToCart(true); }
    });

    /* 장바구니 드로어 */
    $('#cartRoot').addEventListener('click', function (e) {
      var root = e.currentTarget;
      if (e.target === root) { closeOverlay(root); return; }
      if (e.target.closest('[data-close]')) { closeOverlay(root); return; }
      if (e.target.closest('[data-cart-browse]')) { closeOverlay(root); return; }
      var ci = e.target.closest('.ci');
      if (e.target.closest('[data-ci]')) {
        if (ci) changeQty(ci.getAttribute('data-key'), Number(e.target.closest('[data-ci]').getAttribute('data-ci')));
        return;
      }
      if (e.target.closest('[data-ci-remove]')) {
        if (ci) removeItem(ci.getAttribute('data-key'));
        return;
      }
      if (e.target.closest('#couponApply')) { applyCoupon(); return; }
      if (e.target.closest('#couponRemove')) {
        state.cart.coupon = null;
        saveCart();
        renderCart();
        toast('쿠폰을 해제했어요');
        return;
      }
      if (e.target.closest('#toCheckout')) { openCheckout(); }
    });
    $('#cartRoot').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target && e.target.id === 'couponInput') {
        e.preventDefault();
        applyCoupon();
      }
    });

    /* 주문서 */
    $('#checkoutRoot').addEventListener('click', function (e) {
      if (e.target === e.currentTarget) { closeOverlay(e.currentTarget); return; }
      if (e.target.closest('[data-close]')) { closeOverlay(e.currentTarget); }
    });
    $('#checkoutRoot').addEventListener('submit', function (e) {
      if (e.target && e.target.id === 'coForm') submitCheckout(e);
    });
    $('#checkoutRoot').addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !t.id) return;
      var map = { fName: 'eName', fPhone: 'ePhone', fDate: 'eDate', fTime: 'eTime', fRegion: 'eRegion' };
      if (map[t.id]) fieldError(t.id, map[t.id], '');
    });

    /* 영수증 */
    $('#receiptRoot').addEventListener('click', function (e) {
      var root = e.currentTarget;
      if (e.target === root) { closeOverlay(root); return; }
      if (e.target.closest('[data-close]')) { closeOverlay(root); return; }
      if (e.target.closest('#rcCopy')) { copyOrder(root._order); return; }
      if (e.target.closest('#rcShare')) { shareOrder(root._order); return; }
      if (e.target.closest('#rcPrint')) { printOrder(); }
    });

    /* 키보드: ESC 닫기 · 포커스 가두기 */
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && openStack.length) {
        e.preventDefault();
        closeOverlay(topOverlay());
        return;
      }
      if (e.key === 'Tab' && openStack.length) {
        var top = topOverlay();
        var f = $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])', top).filter(function (el) { return el.offsetParent !== null; });
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        else if (!top.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      }
    });

    /* 해시로 상품 바로 열기 (#p=id) */
    window.addEventListener('hashchange', function () {
      var m = /^#p=([a-z0-9-]+)$/i.exec(location.hash);
      if (m && prodById(m[1])) openProduct(m[1]);
    });
  }

  function init() {
    renderTabs();
    renderGrid();
    renderOrders();
    syncCartUI();
    bind();
    var m = /^#p=([a-z0-9-]+)$/i.exec(location.hash);
    if (m && prodById(m[1])) openProduct(m[1]);
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      try { navigator.serviceWorker.register('./sw.js').catch(function () {}); } catch (e) {}
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
