/* 월드마블 — UI·렌더링·애니메이션·효과음 연결 */
(function () {
  'use strict';
  const WM = window.WM;
  const D = WM;
  const T = WM.TILES;
  const E = WM.engine;
  const A = WM.audio;
  const SETTINGS_KEY = 'world-marble-settings-v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const sleep = (ms) => new Promise(res => setTimeout(res, ms));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- 설정/상태 ---------- */
  let settings = { sound: true, speed: 1 };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) { const s = JSON.parse(raw); if (typeof s.sound === 'boolean') settings.sound = s.sound; if (s.speed === 2 || s.speed === 1) settings.speed = s.speed; }
  } catch (e) { /* ignore */ }
  A.setEnabled(settings.sound);
  const speed = () => (settings.speed === 2 ? 2 : 1);
  function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ } }

  const ui = {
    autoRun: true,
    busy: false,
    overlay: null,       // 'rules' | 'menu' | 'confirmNew'
    infoTile: null,
    manageOpen: false,
    setupConfig: {
      mode: 'classic',
      count: 2,
      players: [
        { name: '김민', isAI: false, difficulty: 'normal' },
        { name: 'AI 1', isAI: true, difficulty: 'normal' },
        { name: 'AI 2', isAI: true, difficulty: 'easy' },
        { name: 'AI 3', isAI: true, difficulty: 'easy' }
      ]
    }
  };
  let aiTimer = null;
  let lastOverlayKey = '';
  let lastCardSoundKey = '';
  const getState = () => E.getState();
  const curP = () => { const s = getState(); return s.players[s.cur]; };
  const byId = (pid) => getState().players.find(p => p.id === pid);

  /* =====================================================
     보드 정적 구성
     ===================================================== */
  function gridPos(i) {
    if (i <= 10) return { row: 11, col: 11 - i };
    if (i <= 20) return { row: 11 - (i - 10), col: 1 };
    if (i <= 30) return { row: 1, col: 1 + (i - 20) };
    return { row: 1 + (i - 30), col: 11 };
  }
  function sideOf(i) {
    if (i === 0 || i === 10 || i === 20 || i === 30) return (i === 0 || i === 10) ? 'bottom' : 'top';
    if (i < 10) return 'bottom';
    if (i < 20) return 'left';
    if (i < 30) return 'top';
    return 'right';
  }
  const isCorner = (i) => i === 0 || i === 10 || i === 20 || i === 30;
  function linesHTML(lines) {
    return (lines || []).map(l => `<span>${esc(l)}</span>`).join('');
  }

  function buildBoard() {
    const board = $('#board');
    if (!board) return;
    $$('.tile', board).forEach(el => el.remove());
    T.forEach((t, i) => {
      const gp = gridPos(i);
      const side = sideOf(i);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `tile t-${t.type} side-${side}` + (isCorner(i) ? ' corner' : '');
      btn.dataset.idx = String(i);
      btn.dataset.action = 'tile';
      btn.dataset.type = t.type;
      btn.style.gridRow = String(gp.row);
      btn.style.gridColumn = String(gp.col);
      if (t.group) btn.style.setProperty('--g', D.GROUPS[t.group].color);
      btn.setAttribute('aria-label', `${t.name} 칸`);

      let html = '';
      if (t.type === 'city') {
        html = `<span class="band"></span>
          <span class="tile-body">
            <span class="tile-top"><span class="flag">${t.flag}</span></span>
            <span class="tile-name ${t.lines.length > 1 ? 'multi' : ''}">${linesHTML(t.lines)}</span>
            <span class="builds"><span class="tile-price">${t.price}만</span></span>
          </span>
          <span class="owner-dot" hidden></span>`;
      } else if (t.type === 'attraction') {
        html = `<span class="band band-star"></span>
          <span class="tile-body">
            <span class="tile-top"><span class="flag">${t.flag}</span></span>
            <span class="tile-name ${t.lines.length > 1 ? 'multi' : ''}">${linesHTML(t.lines)}</span>
            <span class="builds"><span class="att-mark">★${t.toll}</span></span>
          </span>
          <span class="owner-dot" hidden></span>`;
      } else if (t.type === 'key') {
        html = `<span class="tile-body special key-body"><span class="sp-icon">🔑</span><span class="sp-name">${linesHTML(t.lines)}</span></span>`;
      } else if (t.type === 'welfarePay') {
        html = `<span class="tile-body special pay-body"><span class="sp-icon">🤲</span><span class="sp-name">${linesHTML(t.lines)}</span><span class="sp-sub">${t.sub || ''}</span></span>`;
      } else {
        html = `<span class="corner-body"><span class="c-icon">${t.icon || ''}</span><span class="c-name">${linesHTML(t.lines)}</span><span class="c-sub">${t.sub || ''}</span></span>`;
      }
      btn.innerHTML = html;
      board.appendChild(btn);
    });
    // 토큰 레이어 보장
    if (!$('#tokenLayer')) {
      const layer = document.createElement('div');
      layer.id = 'tokenLayer'; layer.className = 'token-layer';
      board.appendChild(layer);
    }
  }

  function buildTokens() {
    const layer = $('#tokenLayer');
    if (!layer) return;
    layer.innerHTML = '';
    D.TOKENS.forEach((tk, i) => {
      const el = document.createElement('div');
      el.className = 'token token-' + i;
      el.dataset.pid = String(i);
      el.style.setProperty('--tc', tk.color);
      el.style.setProperty('--td', tk.dark);
      el.textContent = tk.icon;
      layer.appendChild(el);
    });
  }

  function tileCenter(idx) {
    const board = $('#board');
    const tile = board ? board.querySelector(`.tile[data-idx="${idx}"]`) : null;
    if (!board || !tile) return null;
    const br = board.getBoundingClientRect();
    const tr = tile.getBoundingClientRect();
    return { x: tr.left - br.left + tr.width / 2, y: tr.top - br.top + tr.height / 2, w: tr.width, h: tr.height };
  }

  function tokenOffsets(w) {
    const o = w * 0.16;
    return [ { x: -o, y: -o }, { x: o, y: -o }, { x: -o, y: o }, { x: o, y: o } ];
  }

  function positionToken(pid, posIdx) {
    const state = getState(); if (!state) return;
    const el = $(`#tokenLayer .token[data-pid="${pid}"]`);
    if (!el) return;
    const tileEl = $(`.tile[data-idx="${posIdx}"]`);
    if (tileEl) tileEl.classList.add('has-token');
    const c = tileCenter(posIdx);
    if (!c) return;
    const offs = tokenOffsets(c.w);
    const off = offs[pid % 4];
    el.style.left = (c.x + off.x) + 'px';
    el.style.top = (c.y + off.y) + 'px';
  }

  function positionTokens() {
    const state = getState(); if (!state) return;
    $$('#board .tile.has-token').forEach(t => t.classList.remove('has-token'));
    $$('#tokenLayer .token').forEach(el => {
      const pid = Number(el.dataset.pid);
      const p = state.players[pid];
      el.classList.toggle('gone', !p || !!p.bankrupt);
      if (p) positionToken(pid, p.pos);
    });
  }

  function updateSizes() {
    const board = $('#board');
    if (!board) return;
    const bw = board.clientWidth;
    if (!bw) return;
    const tile = bw / 11;
    board.style.setProperty('--tile', tile.toFixed(2) + 'px');
    const tok = Math.max(12.5, Math.min(26, tile * 0.38));
    board.style.setProperty('--tok', tok.toFixed(1) + 'px');
    positionTokens();
  }

  /* =====================================================
     동적 렌더링
     ===================================================== */
  function renderTopbar() {
    const state = getState(); if (!state) return;
    const md = D.MODES[state.mode];
    const mp = $('#modePill');
    if (state.mode === 'quick') mp.textContent = `${md.icon} ${md.name} · ${Math.min(state.turnCount, state.turnLimit)}/${state.turnLimit}턴`;
    else mp.textContent = `${md.icon} ${md.name} · ${state.round}라운드`;
    $('#fundPill').textContent = `🎁 기금 ${WM.fmtShort(state.fund)}`;
    const bs = $('#btnSpeed'); bs.textContent = `${speed()}×`; bs.classList.toggle('on', speed() === 2);
    const bsn = $('#btnSound'); bsn.textContent = settings.sound ? '🔊' : '🔇'; bsn.classList.toggle('off', !settings.sound);
  }

  function renderTiles() {
    const state = getState(); if (!state) return;
    const p = curP();
    const humanSpace = state.phase === 'awaitSpace' && !p.isAI;
    T.forEach((t, i) => {
      const el = $(`.tile[data-idx="${i}"]`);
      if (!el) return;
      const owner = state.owners[i];
      const dot = el.querySelector('.owner-dot');
      if (dot) {
        if (owner !== null && owner !== undefined) {
          dot.hidden = false;
          dot.style.background = state.players[owner].token.color;
          dot.title = state.players[owner].name;
        } else dot.hidden = true;
      }
      el.classList.toggle('owned', owner !== null && owner !== undefined);
      // 건물
      const builds = el.querySelector('.builds');
      if (builds && t.type === 'city') {
        const lv = state.levels[i] || 0;
        let h = '';
        if (lv === 0) h = `<span class="tile-price">${t.price}만</span>`;
        else if (lv >= 1 && lv <= 3) { for (let k = 0; k < lv; k++) h += '<i class="bld villa"></i>'; }
        else if (lv === 4) h = '<i class="bld building"></i>';
        else if (lv === 5) h = '<i class="bld hotel"></i>';
        if (builds.dataset.lv !== String(lv)) { builds.innerHTML = h; builds.dataset.lv = String(lv); }
      }
      // 하이라이트
      const pendingBuy = state.phase === 'awaitBuy' && state.pending && state.pending.tile === i;
      el.classList.toggle('pending', !!pendingBuy);
      if (humanSpace) {
        const valid = i !== 30 && i !== p.pos;
        el.classList.toggle('space-target', valid);
        el.classList.toggle('space-invalid', !valid);
      } else {
        el.classList.remove('space-target', 'space-invalid');
      }
    });
  }

  function dieHTML(n) {
    if (!n) return '<span class="die-q">?</span>';
    const map = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
    const pips = new Set(map[n] || []);
    let h = '';
    for (let i = 1; i <= 9; i++) h += `<span class="${pips.has(i) ? 'pip' : 'cell'}"></span>`;
    return h;
  }
  function showDice(a, b, rolling) {
    const d1 = $('#die1'), d2 = $('#die2');
    if (!d1 || !d2) return;
    d1.innerHTML = dieHTML(a); d2.innerHTML = dieHTML(b);
    d1.classList.toggle('rolling', !!rolling); d2.classList.toggle('rolling', !!rolling);
    d1.classList.toggle('empty', !a); d2.classList.toggle('empty', !b);
  }

  function promptShort() {
    const state = getState(); if (!state) return '';
    const p = curP();
    switch (state.phase) {
      case 'gameover': return '게임 종료!';
      case 'awaitBuy': return `${T[state.pending.tile].name} 구입 기회!`;
      case 'awaitCard': return '🔑 황금열쇠 확인 중…';
      case 'awaitSpace': return p.isAI ? '🪐 AI가 이동할 칸을 고르는 중…' : '🪐 이동할 칸을 클릭!';
      case 'debt': return '⚠️ 현금이 부족합니다!';
      case 'turnEnd': return '다음 플레이어로…';
      default:
        if (p.bankrupt) return '다음 플레이어로…';
        if (p.jailed) return p.isAI ? '🏝️ AI가 탈출을 시도합니다' : '🏝️ 무인도 — 더블·탈출권·보석금!';
        if (p.isAI) return '🤖 AI가 생각 중…';
        if (p.doubles > 0 || state.extraRoll) return '✨ 한 번 더 주사위를 굴리세요!';
        return '주사위를 굴려 출발!';
    }
  }

  function renderCenter() {
    const state = getState(); if (!state) return;
    const p = curP();
    const d = state.lastDice;
    showDice(d ? d[0] : 0, d ? d[1] : 0, false);
    const ct = $('#centerTurn'), cm = $('#centerMsg');
    if (ct) ct.innerHTML = `<span class="tk mini" style="--c:${p.token.color};--d:${p.token.dark}">${p.token.icon}</span><span class="ct-txt"><b>${esc(p.name)}</b>의 차례</span>`;
    if (cm) cm.textContent = promptShort();
    const hint = $('#spaceHint');
    if (hint) {
      const show = state.phase === 'awaitSpace';
      hint.classList.toggle('hidden', !show);
      if (show) hint.innerHTML = p.isAI ? `🪐 <b>${esc(p.name)}</b>가 이동할 칸을 고르는 중…` : '🪐 <b>이동할 칸을 클릭하세요</b> · 출발을 지나면 월급 +20만 원';
    }
    const board = $('#board');
    if (board) board.classList.toggle('selecting', state.phase === 'awaitSpace' && !p.isAI);
  }

  function diffLabel(p) { return p.difficulty === 'easy' ? 'AI·쉬움' : 'AI·보통'; }
  function tokenHTML(p, cls) {
    return `<span class="tk ${cls || ''}" style="--c:${p.token.color};--d:${p.token.dark}">${p.token.icon}</span>`;
  }
  function itemChipsHTML(p) {
    let h = '';
    if (p.items.escape > 0) h += `<span class="ic" title="무인도 탈출권">📻${p.items.escape}</span>`;
    if (p.items.invite > 0) h += `<span class="ic" title="우주여행 초대권">🪐${p.items.invite}</span>`;
    if (p.items.half > 0) h += `<span class="ic" title="통행료 반액 할인권">🎫${p.items.half}</span>`;
    if (p.items.free > 0) h += `<span class="ic" title="통행료 면제권">🎖️${p.items.free}</span>`;
    return h;
  }

  function renderTurnCard() {
    const state = getState(); if (!state) return;
    const root = $('#turnCard'); if (!root) return;
    const p = curP();
    const humanTurn = !p.isAI && !ui.busy;
    const canRoll = state.phase === 'idle' && humanTurn && !p.bankrupt;
    const prompt = promptShort();
    let sub = '';
    if (p.jailed && state.phase === 'idle') sub = `남은 대기 ${p.jailLeft}턴 · 더블이 나오면 즉시 탈출`;
    else if (state.phase === 'awaitSpace' && !p.isAI) sub = '보드에서 원하는 칸을 클릭하세요';
    else if (state.phase === 'idle' && !p.isAI && !p.jailed) sub = (p.doubles > 0 || state.extraRoll) ? '더블 보너스 턴이 이어집니다' : '턴 시작 — 건설·매각은 내 도시에서';
    else if (state.phase === 'idle' && p.isAI) sub = '잠시만 기다려 주세요…';

    let rollHTML;
    if (canRoll) rollHTML = `<button class="btn-roll" data-action="roll">${p.jailed ? '🎲 더블 도전!' : '🎲 주사위 굴리기'}</button>`;
    else if (state.phase === 'gameover') rollHTML = `<button class="btn-roll" data-action="same-config">🔄 한 판 더</button>`;
    else if (state.phase === 'idle' && p.isAI) rollHTML = `<button class="btn-roll" disabled>🤖 AI 생각 중…</button>`;
    else rollHTML = `<button class="btn-roll" disabled>${ui.busy ? '🎲 굴리는 중…' : state.phase === 'turnEnd' ? '턴 넘기는 중…' : '진행 중…'}</button>`;

    let chips = '';
    if (state.phase === 'idle' && humanTurn) {
      if (E.ownedCount(p.id) > 0) chips += `<button class="chip" data-action="manage">🏙️ 내 도시 ${E.ownedCount(p.id)}</button>`;
      if (p.jailed) {
        if (p.items.escape > 0) chips += `<button class="chip gold" data-action="escape">📻 탈출권 ${p.items.escape}</button>`;
        chips += `<button class="chip" data-action="bail" ${p.cash < WM.BAIL ? 'disabled' : ''}>💰 보석금 20만</button>`;
      } else if (p.items.invite > 0) {
        chips += `<button class="chip purple" data-action="invite">🪐 초대권 ${p.items.invite}</button>`;
      }
      if (p.items.half > 0) chips += `<span class="chip ghost">🎫 반액 ${p.items.half}</span>`;
      if (p.items.free > 0) chips += `<span class="chip ghost">🎖️ 면제 ${p.items.free}</span>`;
    }

    root.innerHTML = `
      <div class="tc-head">
        ${tokenHTML(p, 'big')}
        <div class="tc-id"><b class="tc-name">${esc(p.name)}</b><span class="tc-role">${p.isAI ? diffLabel(p) : '사람'}${state.players.length > 1 ? '' : ''}</span></div>
        <div class="tc-cash"><span class="cash-num">${p.cash.toLocaleString('ko-KR')}</span><small>만 원</small></div>
      </div>
      <div class="tc-prompt ${state.phase !== 'idle' ? 'phase' : ''}"><span class="tc-prompt-txt">${esc(prompt)}</span>${sub ? `<span class="tc-sub">${esc(sub)}</span>` : ''}</div>
      <div class="tc-actions">${rollHTML}</div>
      ${chips ? `<div class="tc-chips">${chips}</div>` : ''}
    `;
  }

  function renderPlayers() {
    const state = getState(); if (!state) return;
    const root = $('#playersCard'); if (!root) return;
    const cards = state.players.map(p => {
      const active = p.id === state.cur && !p.bankrupt && state.phase !== 'gameover';
      const assets = E.assetValue(p.id);
      return `<div class="pl-card ${active ? 'active' : ''} ${p.bankrupt ? 'dead' : ''}" data-pid="${p.id}">
        <div class="pl-top">${tokenHTML(p)}<b class="pl-name">${esc(p.name)}</b>${p.isAI ? `<span class="ai-tag">${p.difficulty === 'easy' ? 'AI·쉬움' : 'AI·보통'}</span>` : (state.players.length > 1 ? '' : '')}</div>
        <div class="pl-cash">${p.cash.toLocaleString('ko-KR')}<small>만 원</small></div>
        <div class="pl-sub">총자산 <b>${assets.toLocaleString('ko-KR')}만</b> · 보유 ${E.ownedCount(p.id)}곳</div>
        ${itemChipsHTML(p) ? `<div class="pl-items">${itemChipsHTML(p)}</div>` : ''}
        ${p.jailed && !p.bankrupt ? `<span class="pl-jail">🏝️ 무인도 ${p.jailLeft}턴</span>` : ''}
        ${p.bankrupt ? `<span class="dead-stamp">파산</span>` : ''}
      </div>`;
    }).join('');
    root.innerHTML = `<div class="card-head"><span>플레이어 현황</span><span class="muted">현금 · 총자산</span></div><div class="pl-grid">${cards}</div>`;
  }

  function renderLog() {
    const state = getState(); if (!state) return;
    const el = $('#logList'); if (!el) return;
    el.innerHTML = state.log.map(e => `<div class="log-item k-${e.kind || 'info'}">${esc(e.text)}</div>`).join('');
    el.scrollTop = el.scrollHeight;
  }

  /* =====================================================
     오버레이(시트/모달)
     ===================================================== */
  function sheetWrap(inner, opts) {
    opts = opts || {};
    const close = opts.close === false ? '' : `<button class="sheet-x" data-action="close-overlay" aria-label="닫기">✕</button>`;
    return `<div class="overlay ${opts.blocking ? 'blocking' : ''}" data-action="overlay-backdrop">
      <div class="sheet ${opts.cls || ''}" role="dialog" aria-modal="true">${close}${inner}</div></div>`;
  }

  function buyHTML() {
    const state = getState(); const { tile, pid } = state.pending;
    const t = T[tile]; const p = byId(pid);
    const price = t.price;
    const isCity = t.type === 'city';
    const g = t.group ? D.GROUPS[t.group] : null;
    const toll0 = isCity ? WM.tollTable(t)[0] : t.toll;
    const tollMax = isCity ? WM.tollTable(t)[5] : t.toll;
    return sheetWrap(`
      <div class="buy-head" ${g ? `style="--g:${g.color}"` : ''}>
        <span class="buy-flag">${t.flag}</span>
        <div class="buy-title">
          <span class="buy-kicker">${isCity ? (g ? g.name + ' · 도시' : '도시') : '관광지'}${p.isAI ? ' · AI' : ''} 구입 기회</span>
          <h3>${esc(t.name)}</h3>
          <span class="buy-country">${esc(t.country || '')}</span>
        </div>
      </div>
      <div class="buy-price-row"><span>구입가</span><b>${WM.fmt(price)}</b></div>
      <div class="buy-meta">
        <div><span>구입 후 현금</span><b class="${p.cash - price < 20 ? 'warn' : ''}">${WM.fmt(p.cash - price)}</b></div>
        <div><span>${isCity ? '토지 통행료' : '고정 통행료'}</span><b>${WM.fmt(toll0)}</b></div>
        <div><span>${isCity ? '호텔 통행료' : '건설'}</span><b>${isCity ? WM.fmt(tollMax) : '불가'}</b></div>
      </div>
      <div class="buy-actions">
        <button class="btn-primary" data-action="buy">구입하기 <span>−${WM.fmtShort(price)}</span></button>
        <button class="btn-ghost" data-action="pass-buy">건너뛰기</button>
      </div>`, { blocking: true, close: false, cls: 'sheet-buy' });
  }

  function cardHTML() {
    const state = getState(); const { card, pid } = state.pending;
    const c = D.CARDS[card]; const p = byId(pid);
    return sheetWrap(`
      <div class="card-topline"><span class="card-brand">🔑 황금열쇠</span><span class="card-drawer">${tokenHTML(p, 'mini')} ${esc(p.name)}${p.isAI ? ' · AI' : ''}</span></div>
      <div class="gkey-card">
        <div class="gkey-ico">${c.icon}</div>
        <h3 class="gkey-title">${esc(c.title)}</h3>
        <p class="gkey-text">${esc(c.text)}</p>
      </div>
      ${p.isAI ? `<div class="ai-card-note">🤖 AI가 카드를 확인하고 있습니다…</div>`
        : `<div class="buy-actions single"><button class="btn-gold" data-action="ack-card">확인</button></div>`}`,
      { blocking: true, close: false, cls: 'sheet-card' });
  }

  function debtHTML() {
    const state = getState(); const d = state.pending;
    const p = byId(d.pid);
    const creditorName = typeof d.creditor === 'number' ? byId(d.creditor).name : d.creditor === 'fund' ? '사회복지기금' : '은행';
    const mine = E.ownedTiles(p.id);
    let recover = p.cash;
    const rows = mine.map(i => {
      const t = T[i]; const s = E.sellInfo(i);
      if (s.ok) recover += s.gain;
      const lv = state.levels[i] || 0;
      return `<div class="debt-row">
        <span class="dr-ico">${t.flag || '🏙️'}</span>
        <div class="dr-info"><b>${esc(t.name)}</b><span>${t.type === 'city' ? D.LEVEL_NAMES[lv] : '관광지'}${s.ok ? ` · +${WM.fmtShort(s.gain)}` : ''}</span></div>
        <button class="btn-mini sell" data-action="sell" data-idx="${i}" ${s.ok ? '' : 'disabled'} title="${esc(s.reason || '')}">${s.ok ? '매각 +' + WM.fmtShort(s.gain) : '매각 불가'}</button>
      </div>`;
    }).join('');
    const enough = p.cash >= d.amount;
    const impossible = recover < d.amount;
    return sheetWrap(`
      <div class="debt-head"><span class="debt-warn">⚠️</span><div><span class="debt-kicker">현금이 부족합니다</span><h3>${esc(d.reason)}</h3><p>${esc(p.name)} → ${esc(creditorName)} · <b>${WM.fmt(d.amount)}</b></p></div></div>
      <div class="debt-meter">
        <div class="dm-line"><span>보유 현금</span><b class="${enough ? 'ok' : 'warn'}">${WM.fmt(p.cash)}</b></div>
        <div class="dm-bar"><i style="width:${Math.min(100, Math.round(p.cash / d.amount * 100))}%"></i></div>
        <div class="dm-line small"><span>필요 금액 ${WM.fmt(d.amount)}</span><span>${impossible ? '자산을 모두 팔아도 부족!' : '자산을 반값에 매각해 모으세요'}</span></div>
      </div>
      <div class="debt-list">${rows || '<div class="empty-note">매각할 자산이 없습니다.</div>'}</div>
      <div class="debt-actions">
        <button class="btn-primary" data-action="pay-debt" ${enough ? '' : 'disabled'}>${WM.fmt(d.amount)} 지불하기</button>
        <button class="btn-danger" data-action="bankrupt">파산 선언</button>
      </div>`, { blocking: true, close: false, cls: 'sheet-debt' });
  }

  function gameoverHTML() {
    const state = getState();
    const w = state.ranking[0];
    const wt = state.players.find(p => p.id === w.id);
    const why = state.endReason === 'turnLimit' ? `${state.turnLimit}턴 종료 · 총자산 1위` : '최후의 1인 승리';
    const medals = ['🥇', '🥈', '🥉'];
    const rows = state.ranking.map((r, i) => `
      <div class="res-row ${i === 0 ? 'win' : ''} ${r.bankrupt ? 'dead' : ''}">
        <span class="res-rank">${medals[i] || (i + 1) + '위'}</span>
        ${tokenHTML(wt && wt.id === r.id ? wt : { token: r.token }, 'mini')}
        <div class="res-info"><b>${esc(r.name)}</b>${r.isAI ? `<span class="ai-tag">${r.difficulty === 'easy' ? 'AI·쉬움' : 'AI·보통'}</span>` : ''}${r.bankrupt ? '<span class="res-dead">파산</span>' : ''}<span class="res-sub">현금 ${WM.fmtShort(r.cash)} · 보유 ${r.props}곳</span></div>
        <div class="res-assets">${r.assets.toLocaleString('ko-KR')}<small>만</small></div>
      </div>`).join('');
    return sheetWrap(`
      <div class="over-head">
        <div class="over-trophy">🏆</div>
        <span class="over-kicker">${esc(why)}</span>
        <h3 class="over-title">${esc(w.name)} 우승!</h3>
      </div>
      <div class="res-list">${rows}</div>
      <div class="over-actions">
        <button class="btn-primary" data-action="same-config">🔄 같은 설정으로 한 판 더</button>
        <button class="btn-ghost" data-action="new-game-setup">새 게임 설정</button>
      </div>`, { blocking: true, close: false, cls: 'sheet-over' });
  }

  function tollTableHTML(t, lv) {
    if (t.type === 'attraction') {
      return `<div class="toll-table single"><div class="toll-row now"><span>★ 고정 통행료</span><span>${WM.fmt(t.toll)}</span></div></div>`;
    }
    const tt = WM.tollTable(t);
    return `<div class="toll-table">${tt.map((v, i) => `<div class="toll-row ${i === lv ? 'now' : ''}"><span>${D.LEVEL_NAMES[i]}</span><span>${WM.fmt(v)}</span></div>`).join('')}</div>`;
  }

  function tileInfoHTML(idx) {
    const state = getState(); const t = T[idx];
    const ownerId = state.owners[idx];
    const owner = (ownerId !== null && ownerId !== undefined) ? state.players[ownerId] : null;
    const lv = state.levels[idx] || 0;
    let body = '';
    if (t.type === 'city') {
      const g = D.GROUPS[t.group];
      const cur = (ownerId === state.cur && state.phase === 'idle');
      body = `
        <div class="ti-head" style="--g:${g.color}">
          <span class="ti-flag">${t.flag}</span>
          <div class="ti-title"><span class="ti-kicker"><i class="gdot" style="background:${g.color}"></i>${g.name}${owner ? ' · 독점' : ''}</span><h3>${esc(t.name)}</h3><span class="ti-country">${esc(t.country)}</span></div>
        </div>
        <div class="ti-owner">
          ${owner ? `<span class="ti-owner-chip">${tokenHTML(owner, 'mini')} <b>${esc(owner.name)}</b> 소유</span>` : `<span class="ti-owner-chip none">아직 주인이 없습니다</span>`}
          <span class="ti-level">${D.LEVEL_NAMES[lv]}</span>
        </div>
        <div class="ti-now"><span>현재 통행료</span><b>${WM.fmt(WM.rentOf(t, lv))}</b></div>
        ${tollTableHTML(t, lv)}
        <div class="ti-costs">
          <div><span>구입가</span><b>${WM.fmt(t.price)}</b></div>
          <div><span>별장 건설비</span><b>${WM.fmt(WM.buildStepCost(t, 1))} × 3</b></div>
          <div><span>빌딩 건설비</span><b>${WM.fmt(WM.buildStepCost(t, 4))}</b></div>
          <div><span>호텔 건설비</span><b>${WM.fmt(WM.buildStepCost(t, 5))}</b></div>
        </div>
        <p class="ti-note">같은 색 도시를 모두 모으면 독점! 단계는 별장 1·2·3 → 빌딩 → 호텔 순서이며, 같은 색 도시에는 균등하게 건설합니다.</p>
        ${cur && lv < 5 ? `<button class="btn-primary" data-action="manage" data-from-info="1">🏙️ 내 도시 관리에서 건설하기</button>` : ''}`;
    } else if (t.type === 'attraction') {
      body = `
        <div class="ti-head attr" style="--g:#c99a2e">
          <span class="ti-flag">${t.flag}</span>
          <div class="ti-title"><span class="ti-kicker"><i class="gdot" style="background:#c99a2e"></i>관광지 · 특수명소</span><h3>${esc(t.name)}</h3><span class="ti-country">${esc(t.country)}</span></div>
        </div>
        <div class="ti-owner">
          ${owner ? `<span class="ti-owner-chip">${tokenHTML(owner, 'mini')} <b>${esc(owner.name)}</b> 소유</span>` : `<span class="ti-owner-chip none">아직 주인이 없습니다</span>`}
          <span class="ti-level">건설 불가</span>
        </div>
        <div class="ti-now"><span>고정 통행료</span><b>${WM.fmt(t.toll)}</b></div>
        <p class="ti-desc">${esc(t.desc || '')}</p>
        <div class="ti-costs"><div><span>구입가</span><b>${WM.fmt(t.price)}</b></div><div><span>반값 매각</span><b>${WM.fmt(Math.round(t.price / 2))}</b></div></div>
        <p class="ti-note">관광지는 건물을 지을 수 없지만 구입가 대비 높은 고정 통행료를 받습니다.</p>`;
    } else if (t.type === 'key') {
      body = `<div class="ti-head special"><span class="ti-flag">🔑</span><div class="ti-title"><span class="ti-kicker">특수 칸</span><h3>황금열쇠</h3><span class="ti-country">Golden Key</span></div></div>
        <p class="ti-desc">${esc(t.desc)}</p>
        <p class="ti-note">총 ${D.CARDS.length}종의 카드 더미에서 한 장을 뽑습니다. 한 바퀴 다 쓰면 다시 섞습니다.</p>`;
    } else {
      body = `<div class="ti-head special"><span class="ti-flag">${t.icon || '✨'}</span><div class="ti-title"><span class="ti-kicker">${WM.typeLabel(t.type)}</span><h3>${esc(t.name)}</h3><span class="ti-country">${isCorner(idx) ? '모서리 칸' : '특수 칸'}</span></div></div>
        <p class="ti-desc">${esc(t.desc || '')}</p>
        ${idx === 20 ? `<div class="ti-now"><span>현재 사회복지기금</span><b>${WM.fmt(state.fund)}</b></div>` : ''}
        ${idx === 10 ? `<div class="ti-now"><span>보석금</span><b>${WM.fmt(WM.BAIL)}</b></div>` : ''}`;
    }
    return sheetWrap(`<div class="tile-info">${body}</div>`, { cls: 'sheet-info' });
  }

  function manageHTML() {
    const state = getState(); const p = curP();
    let html = '';
    Object.keys(D.GROUPS).forEach(g => {
      const mine = D.GROUP_CITIES[g].filter(i => state.owners[i] === p.id);
      if (!mine.length) return;
      const mono = E.ownsGroup(p.id, g);
      html += `<div class="mg-group"><div class="mg-ghead"><span class="gdot" style="background:${D.GROUPS[g].color}"></span><b>${D.GROUPS[g].name}</b><span class="mg-gtag ${mono ? 'mono' : ''}">${mono ? '독점 · 건설 가능' : '같은 색 모두 모으면 건설'}</span></div>`;
      mine.forEach(i => {
        const t = T[i]; const lv = state.levels[i] || 0;
        const c = E.canBuild(i); const s = E.sellInfo(i);
        html += `<div class="mg-row">
          <div class="mg-info"><span class="mg-flag">${t.flag}</span><div class="mg-names"><b>${esc(t.name)}</b><span>${D.LEVEL_NAMES[lv]} · 통행료 ${WM.fmtShort(E.rentOf(i))}</span></div></div>
          <div class="mg-btns">
            ${lv < WM.MAX_LEVEL ? `<button class="btn-mini build" data-action="build" data-idx="${i}" ${c.ok ? '' : 'disabled'}>${c.ok ? `건설 +${WM.fmtShort(c.cost)}` : '건설 불가'}</button>` : `<span class="mg-max">호텔 완성</span>`}
            <button class="btn-mini sell" data-action="sell" data-idx="${i}" ${s.ok ? '' : 'disabled'}>${s.ok ? `매각 +${WM.fmtShort(s.gain)}` : '매각 불가'}</button>
          </div>
          ${(!c.ok && lv < WM.MAX_LEVEL && c.reason && c.reason !== '현금이 부족합니다.') ? `<div class="mg-note">${esc(c.reason)}</div>` : ''}
          ${(!s.ok && s.reason) ? `<div class="mg-note">${esc(s.reason)}</div>` : ''}
        </div>`;
      });
      html += '</div>';
    });
    const atts = D.ATTRACTION_TILES.filter(i => state.owners[i] === p.id);
    if (atts.length) {
      html += `<div class="mg-group"><div class="mg-ghead"><span class="gdot" style="background:#c99a2e"></span><b>관광지</b><span class="mg-gtag">건설 불가 · 고정 통행료</span></div>`;
      atts.forEach(i => {
        const t = T[i]; const s = E.sellInfo(i);
        html += `<div class="mg-row">
          <div class="mg-info"><span class="mg-flag">${t.flag}</span><div class="mg-names"><b>${esc(t.name)}</b><span>고정 통행료 ${WM.fmtShort(t.toll)}</span></div></div>
          <div class="mg-btns"><button class="btn-mini sell" data-action="sell" data-idx="${i}" ${s.ok ? '' : 'disabled'}>매각 +${WM.fmtShort(s.gain)}</button></div>
        </div>`;
      });
      html += '</div>';
    }
    if (!html) html = `<div class="empty-note big"><span>🏙️</span>아직 보유한 도시가 없습니다.<br>도시 칸에 멈추면 구입할 수 있어요.</div>`;
    return sheetWrap(`
      <div class="sheet-head"><h3>🏙️ 내 도시 관리</h3><span class="mg-cash">현금 <b>${WM.fmt(p.cash)}</b></span></div>
      ${html}
      <p class="ti-note">건설비·매각 반환액은 구입가 기준입니다. 매각은 반값으로 되돌려 받습니다.</p>
      <button class="btn-ghost wide" data-action="close-overlay">닫기</button>`, { cls: 'sheet-manage' });
  }

  function rulesHTML() {
    const cards = D.CARDS.map(c => `<div class="rule-card"><span>${c.icon}</span><div><b>${esc(c.title)}</b><p>${esc(c.text)}</p></div></div>`).join('');
    return sheetWrap(`
      <div class="sheet-head"><h3>📖 월드마블 규칙</h3></div>
      <div class="rules-body">
        <h4>🎯 목표</h4>
        <p>주사위 두 개를 굴려 세계일주 보드를 돌며 도시·관광지를 사고 건물을 지어 통행료를 모읍니다. 다른 플레이어를 모두 파산시키면 승리!</p>
        <h4>🎲 주사위와 이동</h4>
        <p>· 두 주사위 합만큼 시계 방향으로 이동합니다.<br>· <b>더블</b>이 나오면 한 번 더 굴립니다. 단, <b>3연속 더블</b>이면 즉시 무인도로 갑니다.<br>· <b>출발</b>을 지나거나 도착하면 월급 20만 원을 받습니다.</p>
        <h4>🏙️ 도시·관광지</h4>
        <p>· 도시에 멈춰 아직 주인이 없으면 구입할 수 있습니다.<br>· 남의 도시에 멈추면 건설 단계별 통행료를 냅니다.<br>· 관광지는 건설 없이 고정 통행료를 받습니다.</p>
        <h4>🏗️ 건설 (별장 1~3 → 빌딩 → 호텔)</h4>
        <p>· 같은 색 도시를 <b>모두 독점</b>해야 건설할 수 있습니다.<br>· 같은 색 도시에는 <b>균등하게</b> 단계를 올려야 합니다(단계 차이 1 이하).<br>· 매각은 반값이며, 같은 색 도시 중 가장 높은 단계부터 철거합니다.</p>
        <h4>🏝️ 무인도 · 🪐 우주여행 · 🤲 복지기금</h4>
        <p>· 무인도: 3턴 대기. 더블 즉시 탈출 / 탈출권 사용 / 보석금 20만 원 납부.<br>· 우주여행: 보드 위 원하는 칸을 클릭해 즉시 이동. 출발을 지나면 월급 20만 원.<br>· 사회복지기금: 접수처에서 10만 원씩 모여 수령처에 도착한 사람이 전액 획득.</p>
        <h4>💸 자금 부족 · 파산</h4>
        <p>지불할 현금이 부족하면 보유 도시·건물을 반값에 매각해 돈을 마련합니다. 모두 팔아도 부족하면 파산하며 남은 자산은 채권자에게 넘어갑니다. 최후의 1인이 남거나(클래식·끝장전), 20턴이 끝나면 총자산 1위(빠른 대전)가 우승합니다.</p>
        <h4>🔑 황금열쇠 (${D.CARDS.length}종)</h4>
        <div class="rule-cards">${cards}</div>
      </div>
      <button class="btn-ghost wide" data-action="close-overlay">닫기</button>`, { cls: 'sheet-rules' });
  }

  function menuHTML() {
    const state = getState();
    return sheetWrap(`
      <div class="sheet-head"><h3>☰ 메뉴</h3></div>
      <div class="menu-list">
        <button class="menu-btn" data-action="close-overlay">▶ <span>게임으로 돌아가기</span></button>
        <button class="menu-btn" data-action="rules">📖 <span>게임 규칙</span></button>
        <button class="menu-btn" data-action="speed">⏩ <span>배속 ${settings.speed}× → ${speed() === 1 ? '2' : '1'}×</span></button>
        <button class="menu-btn" data-action="sound">${settings.sound ? '🔊' : '🔇'} <span>효과음 ${settings.sound ? '끄기' : '켜기'}</span></button>
        <button class="menu-btn danger" data-action="ask-new">🔄 <span>새 게임 시작…</span></button>
      </div>
      ${state ? `<p class="ti-note">현재 진행 상황은 자동으로 저장됩니다. (${state.mode === 'quick' ? Math.min(state.turnCount, state.turnLimit) + '/' + state.turnLimit + '턴' : state.round + '라운드'})</p>` : ''}`, { cls: 'sheet-menu' });
  }
  function confirmNewHTML() {
    return sheetWrap(`
      <div class="confirm-body"><div class="confirm-ico">⚠️</div><h3>새 게임을 시작할까요?</h3><p>지금 진행 중인 게임은 저장 내용까지 사라집니다.</p></div>
      <div class="over-actions"><button class="btn-danger" data-action="new-game-setup">새 게임 시작</button><button class="btn-ghost" data-action="close-overlay">취소</button></div>`,
      { cls: 'sheet-confirm' });
  }

  function syncOverlays() {
    const root = $('#overlayRoot'); if (!root) return;
    const state = getState();
    let html = '', key = '';
    let blocking = false;
    if (state) {
      const p = curP();
      if (state.phase === 'gameover') { key = 'gameover:' + (state.ranking ? state.ranking[0].id : ''); html = gameoverHTML(); blocking = true; }
      else if (state.phase === 'awaitBuy' && !p.isAI) { key = `buy:${state.pending.tile}:${state.pending.pid}`; html = buyHTML(); blocking = true; }
      else if (state.phase === 'awaitCard') { key = `card:${state.pending.card}:${state.pending.pid}`; html = cardHTML(); blocking = true; }
      else if (state.phase === 'debt' && !p.isAI) { key = `debt:${JSON.stringify(state.pending)}:${p.cash}:${JSON.stringify(state.levels)}:${JSON.stringify(state.owners)}:${p.items.escape}`; html = debtHTML(); blocking = true; }
      else if (state.phase === 'debt' && p.isAI) { key = ''; html = ''; }
      else if (ui.overlay === 'rules') { key = 'rules'; html = rulesHTML(); }
      else if (ui.overlay === 'menu') { key = 'menu:' + settings.speed + settings.sound; html = menuHTML(); }
      else if (ui.overlay === 'confirmNew') { key = 'confirmNew'; html = confirmNewHTML(); }
      else if (ui.manageOpen && state.phase === 'idle' && !p.isAI) {
        key = `manage:${p.id}:${p.cash}:${JSON.stringify(state.levels)}:${JSON.stringify(state.owners)}`;
        html = manageHTML();
      } else if (ui.infoTile != null && state.phase !== 'awaitSpace') {
        const i = ui.infoTile;
        key = `info:${i}:${state.owners[i]}:${state.levels[i]}:${state.fund}:${state.cur}:${state.phase}`;
        html = tileInfoHTML(i);
      }
    }
    if (key === lastOverlayKey) return;
    lastOverlayKey = key;
    root.innerHTML = html;
    root.classList.toggle('has-blocking', blocking);
    if (key.indexOf('card:') === 0 && key !== lastCardSoundKey) {
      lastCardSoundKey = key;
      if (settings.sound) A.card();
    }
    if (!key) lastCardSoundKey = '';
  }

  /* =====================================================
     화면 전환 · 전체 렌더
     ===================================================== */
  function renderAll() {
    const state = getState();
    if (!state) return;
    renderTopbar();
    renderTiles();
    renderCenter();
    renderTurnCard();
    renderPlayers();
    renderLog();
    positionTokens();
    syncOverlays();
    updateSizes();
  }

  function showScreen(name) {
    $('#setupScreen').classList.toggle('hidden', name !== 'setup');
    $('#gameScreen').classList.toggle('hidden', name !== 'game');
    document.body.classList.toggle('in-game', name === 'game');
    if (name === 'game') {
      requestAnimationFrame(() => { updateSizes(); positionTokens(); });
    }
  }

  /* =====================================================
     타이머/AI 진행
     ===================================================== */
  function clearTimers() { if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; } }

  function playSoundsForNewLogs(prevLast) {
    const state = getState(); if (!state) return;
    const idx = state.log.indexOf(prevLast);
    const news = idx >= 0 ? state.log.slice(idx + 1) : state.log.slice(-3);
    if (prevLast === undefined) return;
    if (!news.length) return;
    if (news.some(e => e.kind === 'win')) { A.win(); return; }
    if (news.some(e => e.kind === 'jail')) { A.jail(); return; }
    if (news.some(e => e.kind === 'card')) { /* 카드 모달 사운드가 따로 재생됨 */ }
    if (news.some(e => e.kind === 'build' || e.kind === 'buy')) { A.build(); return; }
    if (news.some(e => e.kind === 'move')) { A.dice(); return; }
    if (news.some(e => e.kind === 'pay' || e.kind === 'warn')) { A.pay(); return; }
    if (news.some(e => e.kind === 'gain' || e.kind === 'sell')) { A.coin(); return; }
    if (news.some(e => e.kind === 'turn')) { A.turn(); }
  }

  function scheduleNext() {
    clearTimers();
    if (!ui.autoRun) return;
    const state = getState();
    if (!state || state.phase === 'gameover') return;
    const sp = speed();
    if (state.phase === 'turnEnd') {
      aiTimer = setTimeout(() => {
        aiTimer = null;
        const s2 = getState();
        if (!s2 || s2.phase !== 'turnEnd') return;
        if (ui.busy) { scheduleNext(); return; }
        E.endTurn();
        if (settings.sound) A.turn();
        renderAll();
        scheduleNext();
      }, Math.round(430 / sp));
      return;
    }
    const p = curP();
    if (!p.isAI) return;
    let ms = Math.round(620 / sp);
    if (state.phase === 'awaitCard') ms = Math.round(1050 / sp);
    else if (state.phase === 'awaitBuy') ms = Math.round(720 / sp);
    else if (state.phase === 'awaitSpace') ms = Math.round(820 / sp);
    else if (state.phase === 'debt') ms = Math.round(420 / sp);
    aiTimer = setTimeout(() => {
      aiTimer = null;
      const s2 = getState();
      if (!s2 || s2.phase === 'gameover') return;
      if (ui.busy) { scheduleNext(); return; }
      const prevLast = s2.log[s2.log.length - 1];
      const prevDice = s2.lastDice;
      E.aiStep();
      const after = getState();
      if (after.lastDice !== prevDice || (after.lastMove && after.lastMove.pid === s2.cur)) {
        // 주사위를 굴렸을 수 있음 → 효과음은 로그 기반으로
      }
      if (settings.sound) playSoundsForNewLogs(prevLast);
      renderAll();
      scheduleNext();
    }, ms);
  }

  /* =====================================================
     사람 턴 애니메이션
     ===================================================== */
  async function runRollAnimation(res) {
    const sp = speed();
    if (settings.sound) A.dice();
    const dur = Math.round(300 / sp);
    const t0 = performance.now();
    while (performance.now() - t0 < dur) {
      showDice(1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6), true);
      await sleep(55);
    }
    showDice(res.d1, res.d2, false);
    const state = getState();
    const lm = state.lastMove;
    if (lm && lm.pid != null) {
      if (lm.path && lm.path.length && !lm.teleport) {
        for (const idx of lm.path) {
          positionToken(lm.pid, idx);
          if (settings.sound) A.step();
          await sleep(Math.round(58 / sp));
          if (idx === 0 && settings.sound) A.coin();
        }
      } else if (lm.teleport) {
        if (settings.sound) { if (lm.jail) A.jail(); else A.space(); }
        positionToken(lm.pid, lm.to);
        await sleep(Math.round(180 / sp));
      }
      await sleep(Math.round(110 / sp));
    } else if (res.triple) {
      await sleep(150);
    }
  }

  async function humanRoll() {
    const state = getState();
    if (!state || ui.busy || state.phase !== 'idle') return;
    const p = curP();
    if (p.isAI) return;
    A.unlock();
    ui.busy = true;
    renderTurnCard();
    const res = E.rollDice();
    if (!res) { ui.busy = false; renderAll(); return; }
    await runRollAnimation(res);
    // 도착 효과음(로그 기반)
    const tail = state.log.slice(-4);
    if (settings.sound) {
      if (tail.some(e => e.kind === 'jail')) A.jail();
      else if (tail.some(e => e.kind === 'buy')) A.build();
      else if (tail.some(e => e.kind === 'pay')) A.pay();
      else if (tail.some(e => e.kind === 'gain')) A.coin();
      else if (tail.some(e => e.kind === 'move')) A.step();
    }
    ui.busy = false;
    renderAll();
    scheduleNext();
  }

  /* =====================================================
     사람 액션
     ===================================================== */
  function closeNonBlocking() {
    ui.infoTile = null;
    ui.manageOpen = false;
    ui.overlay = null;
    syncOverlays();
  }
  function afterHumanAction(opt) {
    if (opt && opt.sound && settings.sound) A[opt.sound]();
    renderAll();
    scheduleNext();
  }

  function handleAction(act, ds, ev) {
    const state = getState();
    switch (act) {
      /* ----- 설정 화면 ----- */
      case 'mode': ui.setupConfig.mode = ds.mode; if (settings.sound) A.click(); renderSetup(); return;
      case 'count': ui.setupConfig.count = Number(ds.n); if (settings.sound) A.click(); renderSetup(); return;
      case 'ptype': {
        const i = Number(ds.i); const p = ui.setupConfig.players[i];
        p.isAI = ds.v === 'ai';
        if (p.isAI && (!p.name || p.name.indexOf('플레이어') === 0)) p.name = 'AI ' + i;
        if (!p.isAI && (!p.name || p.name.indexOf('AI') === 0)) p.name = '플레이어 ' + (i + 1);
        if (settings.sound) A.click(); renderSetup(); return;
      }
      case 'pdiff': ui.setupConfig.players[Number(ds.i)].difficulty = ds.v === 'easy' ? 'easy' : 'normal'; if (settings.sound) A.click(); renderSetup(); return;
      case 'start-game': startNewGame(); return;
      case 'continue': continueGame(); return;
      case 'same-config': startSameConfig(); return;
      case 'new-game-setup': startFreshSetup(); return;
      case 'ask-new': ui.overlay = 'confirmNew'; if (settings.sound) A.click(); syncOverlays(); return;

      /* ----- 상단/메뉴 ----- */
      case 'speed': settings.speed = speed() === 1 ? 2 : 1; saveSettings(); if (settings.sound) A.click(); renderTopbar(); if (ui.overlay === 'menu') syncOverlays(); return;
      case 'sound': settings.sound = !settings.sound; A.setEnabled(settings.sound); saveSettings(); if (settings.sound) A.click(); renderTopbar(); if (ui.overlay === 'menu') syncOverlays(); return;
      case 'rules': ui.overlay = 'rules'; ui.infoTile = null; ui.manageOpen = false; if (settings.sound) A.click(); syncOverlays(); return;
      case 'menu': ui.overlay = 'menu'; ui.infoTile = null; ui.manageOpen = false; if (settings.sound) A.click(); syncOverlays(); return;
      case 'overlay-backdrop':
        if (ev.target === ev.currentTarget) {
          if (!ev.currentTarget.classList.contains('blocking')) closeNonBlocking();
        }
        return;
      case 'close-overlay': if (settings.sound) A.click(); closeNonBlocking(); return;

      /* ----- 보드 ----- */
      case 'tile': {
        if (!state) return;
        const idx = Number(ds.idx);
        if (state.phase === 'awaitSpace') {
          const p = curP();
          if (p.isAI) return;
          if (E.chooseSpace(idx)) {
            if (settings.sound) { A.space(); }
            renderAll();
            scheduleNext();
          } else {
            const el = ev.target.closest('.tile');
            if (el) { el.classList.add('shake'); setTimeout(() => el.classList.remove('shake'), 320); }
          }
          return;
        }
        if (state.phase !== 'idle' && state.phase !== 'turnEnd') return; // 차단 모달 중
        ui.infoTile = idx; ui.manageOpen = false; ui.overlay = null;
        if (settings.sound) A.click();
        syncOverlays();
        return;
      }
      case 'roll': humanRoll(); return;
      case 'manage': ui.manageOpen = true; ui.infoTile = null; ui.overlay = null; if (settings.sound) A.click(); syncOverlays(); return;
      case 'buy': {
        if (E.buy()) afterHumanAction({ sound: 'build' }); return;
      }
      case 'pass-buy': if (E.passBuy()) afterHumanAction({ sound: 'click' }); return;
      case 'ack-card': {
        const c = E.ackCard();
        let snd = 'click';
        if (c) {
          const ty = c.effect.type;
          if (ty === 'gain' || ty === 'collectFund' || ty === 'item' || ty === 'worldTour' || ty === 'birthday' || ty === 'halfSale') snd = 'coin';
          else if (ty === 'loss' || ty === 'fundPay' || ty === 'repair') snd = 'pay';
          else if (ty === 'goIsland') snd = 'jail';
          else if (ty === 'moveStart' || ty === 'nextKey') snd = 'space';
          else if (ty === 'amnesty' || ty === 'extraRoll') snd = 'click';
        }
        afterHumanAction({ sound: snd });
        return;
      }
      case 'build': {
        if (E.build(Number(ds.idx))) afterHumanAction({ sound: 'build' });
        return;
      }
      case 'sell': {
        if (E.sellAsset(Number(ds.idx))) afterHumanAction({ sound: 'coin' });
        return;
      }
      case 'bail': if (E.payBail()) afterHumanAction({ sound: 'jail' }); return;
      case 'escape': if (E.useEscape()) afterHumanAction({ sound: 'jail' }); return;
      case 'invite': if (E.useInvite()) afterHumanAction({ sound: 'space' }); return;
      case 'pay-debt': if (E.payDebt()) afterHumanAction({ sound: 'pay' }); return;
      case 'bankrupt': if (E.declareBankrupt()) afterHumanAction({ sound: 'pay' }); return;
      default: return;
    }
  }

  /* ---------- 새 게임 / 이어하기 ---------- */
  function configFromSetup() {
    const cfg = ui.setupConfig;
    const players = [];
    for (let i = 0; i < cfg.count; i++) {
      const p = cfg.players[i];
      let name = (p.name || '').trim();
      if (!name) name = p.isAI ? `AI ${i}` : `플레이어 ${i + 1}`;
      players.push({ name, isAI: !!p.isAI, difficulty: p.difficulty || 'normal' });
    }
    return { mode: cfg.mode, players };
  }
  function beginGameWithConfig(config) {
    clearTimers();
    ui.busy = false; ui.overlay = null; ui.infoTile = null; ui.manageOpen = false;
    E.newGame(config);
    showScreen('game');
    A.unlock();
    renderAll();
    if (settings.sound) A.turn();
    scheduleNext();
  }
  let lastConfig = null;
  function startNewGame() {
    lastConfig = configFromSetup();
    beginGameWithConfig(lastConfig);
  }
  function startSameConfig() {
    if (lastConfig) beginGameWithConfig(JSON.parse(JSON.stringify(lastConfig)));
    else { const s = getState(); if (s) { const c = { mode: s.mode, players: s.players.map(p => ({ name: p.name, isAI: p.isAI, difficulty: p.difficulty })) }; lastConfig = c; beginGameWithConfig(c); } else startFreshSetup(); }
  }
  function startFreshSetup() {
    clearTimers();
    E.clearSave();
    ui.overlay = null; ui.infoTile = null; ui.manageOpen = false; ui.busy = false;
    showScreen('setup');
    renderSetup();
  }
  function continueGame() {
    clearTimers();
    const s = E.load();
    if (!s) { renderSetup(); return; }
    lastConfig = { mode: s.mode, players: s.players.map(p => ({ name: p.name, isAI: p.isAI, difficulty: p.difficulty })) };
    ui.busy = false; ui.overlay = null; ui.infoTile = null; ui.manageOpen = false;
    showScreen('game');
    renderAll();
    scheduleNext();
  }

  /* =====================================================
     설정 화면
     ===================================================== */
  function renderSetup() {
    const el = $('#setupScreen'); if (!el) return;
    const cfg = ui.setupConfig;
    const save = E.peekSave();
    const canCont = E.hasSave() && save;
    const cont = canCont ? `<div class="continue-banner">
        <div class="cb-ico">💾</div>
        <div class="cb-txt"><b>이어할 게임이 있어요</b><span>${esc(D.MODES[save.mode] ? D.MODES[save.mode].name : save.mode)} · ${save.round}라운드 · ${esc(save.players[save.cur].name)}${save.players[save.cur].isAI ? ' (AI)' : ''} 차례</span></div>
        <button class="btn-continue" data-action="continue">▶ 이어하기</button>
      </div>` : '';
    const modeCards = Object.values(D.MODES).map(m => `<button class="mode-card ${cfg.mode === m.key ? 'on' : ''}" data-action="mode" data-mode="${m.key}">
        <span class="mc-ico">${m.icon}</span><span class="mc-name">${m.name}</span><span class="mc-desc">${esc(m.desc)}</span></button>`).join('');
    const countSeg = [2, 3, 4].map(n => `<button class="seg-btn ${cfg.count === n ? 'on' : ''}" data-action="count" data-n="${n}">${n}인</button>`).join('');
    const rows = [];
    for (let i = 0; i < cfg.count; i++) {
      const p = cfg.players[i]; const tk = D.TOKENS[i];
      rows.push(`<div class="ps-row">
        <span class="ps-token" style="--c:${tk.color};--d:${tk.dark}">${tk.icon}</span>
        <input class="ps-name" type="text" maxlength="12" value="${esc(p.name)}" data-role="pname" data-i="${i}" aria-label="플레이어 ${i + 1} 이름" placeholder="플레이어 ${i + 1}">
        <div class="seg ps-type">
          <button class="seg-btn ${!p.isAI ? 'on' : ''}" data-action="ptype" data-i="${i}" data-v="human">사람</button>
          <button class="seg-btn ${p.isAI ? 'on' : ''}" data-action="ptype" data-i="${i}" data-v="ai">AI</button>
        </div>
        ${p.isAI ? `<div class="seg ps-diff"><button class="seg-btn ${p.difficulty === 'easy' ? 'on' : ''}" data-action="pdiff" data-i="${i}" data-v="easy">쉬움</button><button class="seg-btn ${p.difficulty === 'normal' ? 'on' : ''}" data-action="pdiff" data-i="${i}" data-v="normal">보통</button></div>` : `<span class="ps-note">같은 기기에서 번갈아 조작</span>`}
      </div>`);
    }
    el.innerHTML = `<div class="setup-inner">
      <header class="hero">
        <div class="hero-globe">🌍</div>
        <div class="hero-txt"><h1 class="hero-title">월드마블</h1><p class="hero-sub">주사위 두 개로 떠나는 세계일주 보드게임</p></div>
      </header>
      ${cont}
      <div class="setup-card">
        <div class="setup-sec"><h2><span>1</span> 게임 모드</h2><div class="mode-grid">${modeCards}</div></div>
        <div class="setup-sec"><h2><span>2</span> 플레이어</h2>
          <div class="count-row"><span class="lbl">인원</span><div class="seg">${countSeg}</div><span class="hint">사람과 AI를 자유롭게 섞어 보세요</span></div>
          <div class="ps-list">${rows.join('')}</div>
        </div>
        <button class="btn-start" data-action="start-game"><span>🌍 게임 시작</span></button>
        <p class="setup-foot">100% 브라우저에서 실행 · 서버 없음 · 자동 저장 · 오프라인 플레이(PWA)</p>
      </div>
    </div>`;
  }

  /* =====================================================
     초기화
     ===================================================== */
  function bindEvents() {
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-action]');
      if (!t) return;
      handleAction(t.dataset.action, t.dataset, e);
    });
    document.addEventListener('input', (e) => {
      const t = e.target;
      if (t && t.matches && t.matches('[data-role="pname"]')) {
        const i = Number(t.dataset.i);
        if (ui.setupConfig.players[i]) ui.setupConfig.players[i].name = t.value;
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const st = getState();
        const root = $('#overlayRoot');
        if (root && !root.classList.contains('has-blocking') && lastOverlayKey) closeNonBlocking();
      }
    });
    window.addEventListener('resize', () => { const s = getState(); if (s && !$('#gameScreen').classList.contains('hidden')) updateSizes(); });
    if ('ResizeObserver' in window) {
      const board = $('#board');
      if (board) new ResizeObserver(() => { const s = getState(); if (s && board.clientWidth) updateSizes(); }).observe(board);
    }
  }

  function init() {
    buildBoard();
    buildTokens();
    bindEvents();
    showScreen('setup');
    renderSetup();
    // 서비스워커
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }
  }

  WM.ui = {
    refresh: () => { renderAll(); scheduleNext(); },
    renderSetup,
    showScreen,
    stopTimers: clearTimers,
    setAuto: (v) => { ui.autoRun = !!v; if (!v) clearTimers(); },
    state: ui,
    settings: () => settings
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
