/* 월드마블 — 게임 엔진 (규칙·상태·저장·AI)
   금액 단위: 만 원 (정수) */
(function () {
  'use strict';
  const WM = window.WM;
  const D = WM;
  const T = WM.TILES;
  const SAVE_KEY = 'world_marble_3d_save_v1';
  const ACTIVE = 'idle';
  const fmt = WM.fmt;

  let state = null;
  let nextForced = null; // 테스트용 다음 주사위 강제 값
  function setNextRoll(a, b) { nextForced = [a, b]; }

  /* ---------- 작은 도우미 ---------- */
  const rndDie = () => 1 + Math.floor(Math.random() * 6);
  function shuffleInPlace(a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const activePlayers = () => state.players.filter(p => !p.bankrupt);
  const countActive = () => activePlayers().length;
  const cur = () => state.players[state.cur];
  const byId = (pid) => state.players.find(p => p.id === pid);
  function log(text, kind) {
    state.log.push({ text, kind: kind || 'info', t: state.turnCount, r: state.round });
    if (state.log.length > 90) state.log.splice(0, state.log.length - 90);
  }

  /* ---------- 조회 helpers ---------- */
  function ownedTiles(pid) {
    const out = [];
    for (let i = 0; i < T.length; i++) if (state.owners[i] === pid) out.push(i);
    return out;
  }
  function ownedCount(pid) { return ownedTiles(pid).length; }
  function ownsGroup(pid, g) {
    const ids = WM.GROUP_CITIES[g] || [];
    return ids.length > 0 && ids.every(i => state.owners[i] === pid);
  }
  function assetValue(pid) {
    const p = byId(pid); if (!p) return 0;
    let v = p.cash;
    for (let i = 0; i < T.length; i++) {
      if (state.owners[i] !== pid) continue;
      const t = T[i];
      v += t.price;
      if (t.type === 'city') v += WM.buildInvested(t, state.levels[i] || 0);
    }
    return v;
  }
  function rentOf(idx) { return WM.rentOf(T[idx], state.levels[idx] || 0); }

  /* 즉시 매각 가능한지 (균등 철거 규칙 포함) */
  function sellInfo(idx) {
    const t = T[idx];
    const ownerId = state.owners[idx];
    if (ownerId === null || ownerId === undefined) return { ok: false, reason: '보유하지 않은 칸입니다.' };
    if (t.type !== 'city' && t.type !== 'attraction') return { ok: false, reason: '매각할 수 없는 칸입니다.' };
    const gain = WM.sellValueOf(t, state.levels[idx] || 0);
    if (t.type === 'city' && state.levels[idx] > 0) {
      const lv = state.levels[idx];
      const others = (WM.GROUP_CITIES[t.group] || []).filter(i => i !== idx);
      if (others.some(i => (state.levels[i] || 0) > lv)) {
        return { ok: false, reason: '같은 색 도시 중 가장 높은 단계부터 철거할 수 있습니다.', gain };
      }
      return { ok: true, gain, kind: 'building', label: `${D.LEVEL_SHORT[lv]} 철거` };
    }
    return { ok: true, gain, kind: 'land', label: t.type === 'attraction' ? '관광지 매각' : '토지 매각' };
  }

  function canBuild(idx) {
    const t = T[idx];
    if (!t || t.type !== 'city') return { ok: false, reason: '도시에만 건설할 수 있습니다.' };
    if (state.phase !== 'idle') return { ok: false, reason: '지금은 건설할 수 없습니다.' };
    const p = cur();
    if (p.bankrupt) return { ok: false, reason: '파산한 플레이어입니다.' };
    if (state.owners[idx] !== p.id) return { ok: false, reason: '내 도시가 아닙니다.' };
    const lv = state.levels[idx] || 0;
    if (lv >= WM.MAX_LEVEL) return { ok: false, reason: '이미 호텔까지 지었습니다.' };
    if (!ownsGroup(p.id, t.group)) return { ok: false, reason: '같은 색 도시를 모두 모아야 건설할 수 있습니다.' };
    const others = (WM.GROUP_CITIES[t.group] || []).filter(i => i !== idx);
    if (others.some(i => (state.levels[i] || 0) < lv)) {
      return { ok: false, reason: '같은 색 도시에는 균등하게 건설해야 합니다.' };
    }
    const cost = WM.buildStepCost(t, lv + 1);
    if (p.cash < cost) return { ok: false, reason: '현금이 부족합니다.', cost };
    return { ok: true, cost, nextLevel: lv + 1 };
  }

  /* ---------- 새 게임 ---------- */
  function newGame(config) {
    const mode = (config && D.MODES[config.mode]) ? config.mode : 'classic';
    const md = D.MODES[mode];
    const inPlayers = (config && config.players) || [{ name: '플레이어 1', isAI: false }, { name: 'AI', isAI: true, difficulty: 'normal' }];
    const players = inPlayers.map((c, i) => ({
      id: i,
      name: String(c.name || ('플레이어 ' + (i + 1))).trim().slice(0, 12) || ('플레이어 ' + (i + 1)),
      isAI: !!c.isAI,
      difficulty: c.difficulty === 'easy' ? 'easy' : 'normal',
      token: D.TOKENS[i % D.TOKENS.length],
      cash: md.startCash,
      pos: 0,
      jailed: false,
      jailLeft: 0,
      items: { escape: 0, invite: 0, half: 0, free: 0 },
      bankrupt: false,
      doubles: 0
    }));
    state = {
      v: 1,
      mode,
      startCash: md.startCash,
      turnLimit: md.turnLimit,
      players,
      cur: 0,
      turnCount: 0,
      round: 1,
      fund: 0,
      owners: new Array(40).fill(null),
      levels: new Array(40).fill(0),
      phase: 'idle',
      pending: null,
      extraRoll: false,
      deck: shuffleInPlace([...Array(D.CARDS.length).keys()]),
      discard: [],
      lastDice: null,
      lastMove: null,
      cardChain: 0,
      log: [],
      ranking: null,
      endReason: null
    };
    log(`🎉 ${md.icon} ${md.name} 시작! 시작 자금 ${fmt(md.startCash)}`, 'info');
    log(`── ${cur().name}님의 턴 ──`, 'turn');
    save();
    return state;
  }

  /* ---------- 턴 진행 ---------- */
  function endTurn() {
    if (!state || state.phase !== 'turnEnd') return false;
    const finished = cur();
    finished.doubles = 0;
    state.extraRoll = false;
    state.turnCount++;
    if (state.turnLimit && state.turnCount >= state.turnLimit) {
      log(`⏰ ${state.turnLimit}턴 종료 — 총자산 1위를 가립니다!`, 'info');
      finishGame('turnLimit');
      return true;
    }
    if (countActive() <= 1) { finishGame('lastStanding'); return true; }
    let n = state.cur;
    for (let k = 0; k < state.players.length; k++) {
      n = (n + 1) % state.players.length;
      if (!state.players[n].bankrupt) break;
    }
    if (n <= state.cur) state.round++;
    state.cur = n;
    state.phase = 'idle';
    state.pending = null;
    log(`── ${cur().name}님의 턴 ──`, 'turn');
    save();
    return true;
  }

  function afterAction(pid) {
    if (!state || state.phase === 'gameover') return;
    if (countActive() <= 1) { finishGame('lastStanding'); return; }
    const p = byId(pid);
    if (!p || p.bankrupt) { state.phase = 'turnEnd'; state.pending = null; save(); return; }
    if (p.jailed) { p.doubles = 0; state.extraRoll = false; state.phase = 'turnEnd'; save(); return; }
    if (state.extraRoll) {
      state.extraRoll = false;
      state.phase = 'idle';
      log(`✨ ${p.name}: 한 번 더 주사위를 굴립니다!`, 'info');
      save();
      return;
    }
    if (p.doubles > 0) {
      state.phase = 'idle';
      log(`🎲 ${p.name}: 더블! 한 번 더 굴립니다.`, 'info');
      save();
      return;
    }
    state.phase = 'turnEnd';
    save();
  }

  /* ---------- 주사위 & 이동 ---------- */
  function rollDice(forced) {
    if (!state || state.phase !== 'idle') return null;
    const p = cur();
    if (p.bankrupt) return null;
    let d1, d2;
    if (forced && forced.length === 2) { d1 = Math.max(1, Math.min(6, forced[0] | 0)); d2 = Math.max(1, Math.min(6, forced[1] | 0)); }
    else if (nextForced) { d1 = nextForced[0]; d2 = nextForced[1]; nextForced = null; }
    else { d1 = rndDie(); d2 = rndDie(); }
    state.cardChain = 0;
    state.lastMove = null;
    if (p.jailed) return rollJailed(p, d1, d2);

    state.lastDice = [d1, d2];
    if (d1 === d2) {
      p.doubles++;
      if (p.doubles >= 3) {
        p.doubles = 0;
        log(`🎲 ${p.name}: 3연속 더블! (${d1}, ${d2}) → 무인도 직행`, 'jail');
        sendToIsland(p.id, '3연속 더블');
        state.phase = 'turnEnd';
        save();
        return { d1, d2, triple: true };
      }
      log(`🎲 ${p.name}: 더블! (${d1}, ${d2}) → ${d1 + d2}칸`, 'move');
    } else {
      p.doubles = 0;
      log(`🎲 ${p.name}: 주사위 (${d1}, ${d2}) → ${d1 + d2}칸`, 'move');
    }
    moveBy(p.id, d1 + d2);
    save();
    return { d1, d2 };
  }

  function rollJailed(p, d1, d2) {
    state.lastDice = [d1, d2];
    if (d1 === d2) {
      p.jailed = false; p.jailLeft = 0; p.doubles = 0;
      log(`🎲 ${p.name}: 더블 (${d1}, ${d2})! 무인도 탈출 성공`, 'jail');
      moveBy(p.id, d1 + d2);
    } else {
      p.jailLeft = Math.max(0, p.jailLeft - 1);
      log(`🎲 ${p.name}: (${d1}, ${d2}) 탈출 실패 — 남은 대기 ${p.jailLeft}턴`, 'jail');
      if (p.jailLeft <= 0) {
        p.jailed = false; p.jailLeft = 0;
        log(`⛵ ${p.name}: 3턴 대기 완료! 다음 턴부터 자유롭게 이동합니다.`, 'jail');
      }
      state.phase = 'turnEnd';
    }
    save();
    return { d1, d2, jailed: true };
  }

  function moveBy(pid, steps) {
    const p = byId(pid);
    const from = p.pos;
    const path = [];
    for (let i = 1; i <= steps; i++) path.push((from + i) % 40);
    const to = (from + steps) % 40;
    p.pos = to;
    let salary = 0;
    if (from + steps >= 40) {
      salary = WM.SALARY;
      p.cash += salary;
      log(`💵 ${p.name}: 출발 통과 월급 ${fmt(salary)}`, 'gain');
    }
    state.lastMove = { pid, from, to, path, salary, teleport: false };
    resolveLanding(pid);
  }

  /* 카드·초대권으로 보드 어디든 이동. 출발을 지나면 월급. */
  function teleportTo(pid, dest) {
    const p = byId(pid);
    const from = p.pos;
    let salary = 0;
    if (dest === 0 || dest < from) {
      salary = WM.SALARY;
      p.cash += salary;
      log(`💵 ${p.name}: 출발 경유 월급 ${fmt(salary)}`, 'gain');
    }
    p.pos = dest;
    state.lastMove = { pid, from, to: dest, path: [], salary, teleport: true };
    resolveLanding(pid);
  }

  /* 앞쪽(시계 방향)으로 dest까지 이동 (황금열쇠 카드용) */
  function forwardTo(pid, dest) {
    const p = byId(pid);
    const from = p.pos;
    let steps = (dest - from + 40) % 40;
    if (steps === 0) steps = 40;
    const path = [];
    for (let i = 1; i <= steps; i++) path.push((from + i) % 40);
    p.pos = dest;
    let salary = 0;
    if (from + steps >= 40) {
      salary = WM.SALARY;
      p.cash += salary;
      log(`💵 ${p.name}: 출발 통과 월급 ${fmt(salary)}`, 'gain');
    }
    state.lastMove = { pid, from, to: dest, path, salary, teleport: false };
    resolveLanding(pid);
  }

  function sendToIsland(pid, reason) {
    const p = byId(pid);
    const from = p.pos;
    p.pos = 10;
    p.jailed = true;
    p.jailLeft = WM.JAIL_TURNS;
    p.doubles = 0;
    state.extraRoll = false;
    state.lastMove = { pid, from, to: 10, path: [], salary: 0, teleport: true, jail: true };
    log(`🏝️ ${p.name}: 무인도로 이동 (${reason}) — 3턴 대기, 더블·탈출권·보석금 ${fmt(WM.BAIL)}으로 탈출`, 'jail');
  }

  /* ---------- 도착 칸 처리 ---------- */
  function resolveLanding(pid) {
    const p = byId(pid);
    const idx = p.pos;
    const t = T[idx];
    if (!t) { afterAction(pid); return; }
    switch (t.type) {
      case 'start':
        log(`🏁 ${p.name}: 출발 칸 도착`, 'info');
        afterAction(pid);
        break;
      case 'city':
      case 'attraction':
        resolveProperty(p, t, idx);
        break;
      case 'key':
        drawCard(pid);
        break;
      case 'welfarePay': {
        log(`🤲 ${p.name}: 사회복지기금 접수처 — ${fmt(WM.WELFARE_PAY)} 납부`, 'pay');
        const r = charge(pid, WM.WELFARE_PAY, 'fund', '사회복지기금');
        if (r === 'paid') afterAction(pid);
        break;
      }
      case 'welfareCollect': {
        const amt = state.fund;
        if (amt > 0) {
          state.fund = 0;
          p.cash += amt;
          log(`🎁 ${p.name}: 사회복지기금 전액 ${fmt(amt)} 수령!`, 'gain');
        } else {
          log(`🎁 ${p.name}: 사회복지기금 수령처 — 기금이 비어 있습니다.`, 'info');
        }
        afterAction(pid);
        break;
      }
      case 'island':
        sendToIsland(pid, '무인도 도착');
        afterAction(pid);
        break;
      case 'space':
        state.phase = 'awaitSpace';
        state.pending = { type: 'space', kind: 'tile30', pid };
        log(`🪐 ${p.name}: 우주여행 — 이동할 칸을 선택합니다.`, 'info');
        save();
        break;
      default:
        afterAction(pid);
    }
  }

  function resolveProperty(p, t, idx) {
    const ownerId = state.owners[idx];
    if (ownerId === null || ownerId === undefined) {
      if (p.cash >= t.price) {
        state.phase = 'awaitBuy';
        state.pending = { type: 'buy', pid: p.id, tile: idx };
        log(`🏙️ ${p.name}: ${t.name} (${fmt(t.price)}) — 구입 기회!`, 'info');
        save();
      } else {
        log(`🏙️ ${p.name}: ${t.name} — 현금 부족으로 구입할 수 없습니다.`, 'info');
        afterAction(p.id);
      }
      return;
    }
    if (ownerId === p.id) {
      log(`🏠 ${p.name}: 내 땅 ${t.name}에 도착`, 'info');
      afterAction(p.id);
      return;
    }
    const owner = byId(ownerId);
    if (!owner || owner.bankrupt) { afterAction(p.id); return; }
    const base = rentOf(idx);
    let rent = base;
    let note = '';
    if (p.items.free > 0) {
      p.items.free--;
      rent = 0;
      note = ' (통행료 면제권 사용)';
    } else if (p.items.half > 0) {
      p.items.half--;
      rent = Math.round(rent / 2);
      note = ' (통행료 반액 할인권 사용)';
    }
    const label = t.type === 'attraction' ? '관광지 통행료' : '통행료';
    if (rent <= 0) {
      log(`🎖️ ${p.name}: ${owner.name}의 ${t.name}${note} — 면제!`, 'info');
      afterAction(p.id);
      return;
    }
    const extra = base !== rent ? ` (원래 ${fmt(base)})` : '';
    log(`💸 ${p.name}: ${owner.name}의 ${t.name} ${label} ${fmt(rent)}${note}${extra}`, 'pay');
    const r = charge(p.id, rent, owner.id, `${t.name} ${label}`);
    if (r === 'paid') afterAction(p.id);
  }

  /* ---------- 금전 거래 ---------- */
  function payTo(creditor, amount, fromP) {
    if (typeof creditor === 'number') {
      const c = byId(creditor);
      if (c && !c.bankrupt) {
        c.cash += amount;
        log(`💰 ${c.name}: ${fromP.name}에게서 ${fmt(amount)} 수령`, 'gain');
      } else {
        state.fund += amount;
        log(`🤲 사회복지기금 +${fmt(amount)}`, 'info');
      }
    } else if (creditor === 'fund') {
      state.fund += amount;
      log(`🤲 사회복지기금 +${fmt(amount)} (기금 ${fmt(state.fund)})`, 'info');
    }
  }

  /* 현재 플레이어의 지불. 현금 부족 시 debt 단계로 전환 */
  function charge(pid, amount, creditor, reason) {
    const p = byId(pid);
    amount = Math.round(amount);
    if (amount <= 0) return 'paid';
    if (p.cash >= amount) {
      p.cash -= amount;
      payTo(creditor, amount, p);
      log(`💸 ${p.name}: ${reason} ${fmt(amount)} 지불`, 'pay');
      return 'paid';
    }
    state.phase = 'debt';
    state.pending = { type: 'debt', pid, amount, creditor, reason };
    log(`⚠️ ${p.name}: 현금 부족! ${reason} ${fmt(amount)} — 자산 매각 또는 파산 필요`, 'warn');
    save();
    return 'debt';
  }

  /* 다른 플레이어에게서 자동 징수 (생일 카드 등): 부족하면 자동 매각/파산 */
  function chargePassive(payerId, amount, creditorId, reason) {
    const payer = byId(payerId);
    const creditor = byId(creditorId);
    if (!payer || payer.bankrupt) return 0;
    let need = amount;
    if (payer.cash < need) {
      // 자동 매각: 회수액이 큰 자산부터
      let guard = 0;
      while (payer.cash < need && guard++ < 100) {
        if (!autoSellOne(payerId)) break;
      }
    }
    if (payer.cash >= need) {
      payer.cash -= need;
      creditor.cash += need;
      log(`🎂 ${payer.name}: ${reason} ${fmt(need)} → ${creditor.name}`, 'pay');
      log(`💰 ${creditor.name}: ${fmt(need)} 수령`, 'gain');
      return need;
    }
    log(`💥 ${payer.name}: ${reason} ${fmt(need)}을(를) 감당하지 못해 파산!`, 'warn');
    bankruptPlayer(payerId, creditorId);
    return 0;
  }

  /* 자산 하나를 자동 매각 (회수액 최대 우선). 매각했으면 true */
  function autoSellOne(pid) {
    let best = null;
    for (const i of ownedTiles(pid)) {
      const info = sellInfo(i);
      if (!info.ok) continue;
      if (!best || info.gain > best.gain) best = { i, info };
    }
    if (!best) return false;
    const p = byId(pid);
    const t = T[best.i];
    let label = '';
    if (t.type === 'attraction') {
      state.owners[best.i] = null;
      label = '관광지 매각';
    } else if (state.levels[best.i] > 0) {
      state.levels[best.i]--;
      label = `${D.LEVEL_SHORT[state.levels[best.i] + 1]} 철거`;
    } else {
      state.owners[best.i] = null;
      label = '토지 매각';
    }
    p.cash += best.info.gain;
    log(`🏷️ ${p.name}: ${t.name} ${label} → +${fmt(best.info.gain)}`, 'sell');
    return true;
  }

  function payDebt() {
    if (!state || state.phase !== 'debt' || !state.pending) return false;
    const d = state.pending;
    const p = byId(d.pid);
    if (p.cash < d.amount) return false;
    p.cash -= d.amount;
    payTo(d.creditor, d.amount, p);
    log(`✅ ${p.name}: ${d.reason} ${fmt(d.amount)} 지불 완료`, 'pay');
    state.pending = null;
    state.phase = 'idle';
    afterAction(d.pid);
    save();
    return true;
  }

  function declareBankrupt() {
    if (!state || state.phase !== 'debt' || !state.pending) return false;
    const d = state.pending;
    state.pending = null;
    state.phase = 'idle';
    bankruptPlayer(d.pid, d.creditor);
    if (state.phase === 'gameover') { save(); return true; }
    afterAction(d.pid);
    save();
    return true;
  }

  function bankruptPlayer(pid, creditor) {
    const p = byId(pid);
    if (!p || p.bankrupt) return;
    p.bankrupt = true;
    // 현금·자산은 채권자(플레이어/기금/은행)에게
    const cashLeft = p.cash;
    p.cash = 0;
    if (typeof creditor === 'number') {
      const c = byId(creditor);
      if (c && !c.bankrupt) c.cash += cashLeft;
    } else if (creditor === 'fund') {
      state.fund += cashLeft;
    }
    for (const i of ownedTiles(pid)) {
      const t = T[i];
      if (typeof creditor === 'number' && byId(creditor) && !byId(creditor).bankrupt) {
        state.owners[i] = creditor; // 건물 포함 그대로 이전
      } else {
        state.owners[i] = null;
        state.levels[i] = 0;
      }
    }
    p.items = { escape: 0, invite: 0, half: 0, free: 0 };
    p.jailed = false;
    p.jailLeft = 0;
    p.doubles = 0;
    const toName = typeof creditor === 'number' ? (byId(creditor) ? byId(creditor).name : '?') : (creditor === 'fund' ? '사회복지기금' : '은행');
    log(`💥 ${p.name}: 파산! 남은 자산은 ${toName}(으)로 이전됩니다.`, 'warn');
    if (countActive() <= 1) finishGame('lastStanding');
  }

  /* ---------- 구입/건너뛰기 ---------- */
  function buy() {
    if (!state || state.phase !== 'awaitBuy' || !state.pending) return false;
    const { pid, tile } = state.pending;
    const p = byId(pid);
    const t = T[tile];
    if (state.owners[tile] !== null || p.cash < t.price) return false;
    p.cash -= t.price;
    state.owners[tile] = pid;
    state.levels[tile] = 0;
    state.pending = null;
    state.phase = 'idle';
    log(`🏷️ ${p.name}: ${t.name} 구입 완료 (${fmt(t.price)})`, 'buy');
    afterAction(pid);
    save();
    return true;
  }
  function passBuy() {
    if (!state || state.phase !== 'awaitBuy' || !state.pending) return false;
    const { pid, tile } = state.pending;
    const p = byId(pid);
    const t = T[tile];
    state.pending = null;
    state.phase = 'idle';
    log(`🙅 ${p.name}: ${t.name} 구입을 건너뜁니다.`, 'info');
    afterAction(pid);
    save();
    return true;
  }

  /* ---------- 건설/매각 ---------- */
  function build(idx) {
    if (!state || state.phase !== 'idle') return false;
    const c = canBuild(idx);
    if (!c.ok) return false;
    const p = cur();
    const t = T[idx];
    p.cash -= c.cost;
    state.levels[idx] = c.nextLevel;
    log(`🏗️ ${p.name}: ${t.name} ${D.LEVEL_NAMES[c.nextLevel]} 건설 (${fmt(c.cost)}) — 통행료 ${fmt(rentOf(idx))}`, 'build');
    save();
    return true;
  }

  function sellAsset(idx) {
    if (!state) return false;
    const ownerId = state.owners[idx];
    if (ownerId === null || ownerId === undefined) return false;
    if (state.phase === 'idle') {
      if (ownerId !== state.cur) return false;
    } else if (state.phase === 'debt') {
      if (!state.pending || state.pending.pid !== ownerId) return false;
    } else {
      return false;
    }
    const info = sellInfo(idx);
    if (!info.ok) return false;
    const p = byId(ownerId);
    const t = T[idx];
    let label;
    if (t.type === 'attraction') {
      state.owners[idx] = null;
      label = '관광지 매각';
    } else if (state.levels[idx] > 0) {
      state.levels[idx]--;
      label = `${D.LEVEL_SHORT[state.levels[idx] + 1]} 철거`;
    } else {
      state.owners[idx] = null;
      label = '토지 매각';
    }
    p.cash += info.gain;
    log(`🏷️ ${p.name}: ${t.name} ${label} → +${fmt(info.gain)}`, 'sell');
    save();
    return true;
  }

  /* ---------- 무인도 ---------- */
  function payBail() {
    if (!state || state.phase !== 'idle') return false;
    const p = cur();
    if (!p.jailed || p.cash < WM.BAIL) return false;
    p.cash -= WM.BAIL;
    p.jailed = false;
    p.jailLeft = 0;
    log(`💰 ${p.name}: 보석금 ${fmt(WM.BAIL)} 납부 — 무인도에서 석방!`, 'jail');
    save();
    return true;
  }
  function useEscape() {
    if (!state || state.phase !== 'idle') return false;
    const p = cur();
    if (!p.jailed || p.items.escape <= 0) return false;
    p.items.escape--;
    p.jailed = false;
    p.jailLeft = 0;
    log(`📻 ${p.name}: 무인도 탈출권 사용 — 즉시 석방!`, 'jail');
    save();
    return true;
  }

  /* ---------- 우주여행 / 초대권 ---------- */
  function useInvite() {
    if (!state || state.phase !== 'idle') return false;
    const p = cur();
    if (p.jailed || p.items.invite <= 0) return false;
    p.items.invite--;
    p.doubles = 0;
    state.extraRoll = false;
    state.cardChain = 0;
    state.phase = 'awaitSpace';
    state.pending = { type: 'space', kind: 'invite', pid: p.id };
    log(`🪐 ${p.name}: 우주여행 초대권 사용 — 이동할 칸을 선택합니다.`, 'info');
    save();
    return true;
  }
  function chooseSpace(idx) {
    if (!state || state.phase !== 'awaitSpace' || !state.pending) return false;
    idx = Number(idx);
    if (!(idx >= 0 && idx < 40) || idx === 30 || idx === cur().pos) return false;
    const p = cur();
    const kind = state.pending.kind;
    if (p.bankrupt) return false;
    state.pending = null;
    state.phase = 'idle';
    if (kind === 'invite') p.doubles = 0;
    const t = T[idx];
    log(`🪐 ${p.name}: 우주여행으로 ${t.name} 칸 이동`, 'move');
    teleportTo(p.id, idx);
    save();
    return true;
  }

  /* ---------- 황금열쇠 ---------- */
  function drawCard(pid) {
    if (state.deck.length === 0) {
      if (state.discard.length === 0) { afterAction(pid); return; }
      state.deck = shuffleInPlace(state.discard.splice(0));
    }
    if (state.cardChain > 6) {
      log(`🔑 ${playerName(pid)}: 황금열쇠가 연속으로 이어져 여기서 멈춥니다.`, 'info');
      afterAction(pid);
      return;
    }
    const cardId = state.deck.pop();
    state.discard.push(cardId);
    state.cardChain++;
    state.phase = 'awaitCard';
    state.pending = { type: 'card', pid, card: cardId };
    log(`🔑 ${playerName(pid)}: 황금열쇠를 뽑았습니다`, 'card');
    save();
  }
  function playerName(pid) { const p = byId(pid); return p ? p.name : '?'; }

  function ackCard() {
    if (!state || state.phase !== 'awaitCard' || !state.pending) return null;
    const { pid, card } = state.pending;
    const c = D.CARDS[card];
    state.pending = null;
    state.phase = 'idle';
    log(`🔑 ${playerName(pid)}: 「${c.title}」 — ${c.text}`, 'card');
    applyCard(pid, c);
    save();
    return c;
  }

  function applyCard(pid, c) {
    const p = byId(pid);
    const e = c.effect;
    switch (e.type) {
      case 'gain': {
        p.cash += e.amount;
        log(`💰 ${p.name}: ${c.title} +${fmt(e.amount)}`, 'gain');
        afterAction(pid);
        break;
      }
      case 'loss': {
        const r = charge(pid, e.amount, 'bank', c.title);
        if (r === 'paid') afterAction(pid);
        break;
      }
      case 'fundPay': {
        const amt = e.amount || WM.WELFARE_PAY;
        log(`🤝 ${p.name}: 사회복지기금에 ${fmt(amt)} 기부`, 'pay');
        const r = charge(pid, amt, 'fund', c.title);
        if (r === 'paid') afterAction(pid);
        break;
      }
      case 'collectFund': {
        const amt = state.fund;
        if (amt > 0) {
          state.fund = 0;
          p.cash += amt;
          log(`🎁 ${p.name}: 사회복지기금 전액 ${fmt(amt)} 수령!`, 'gain');
        } else {
          log(`🎁 ${p.name}: 사회복지기금이 비어 있습니다.`, 'info');
        }
        afterAction(pid);
        break;
      }
      case 'repair': {
        let v = 0, b = 0, h = 0;
        for (const i of ownedTiles(pid)) {
          if (T[i].type !== 'city') continue;
          const lv = state.levels[i] || 0;
          if (lv >= 1 && lv <= 3) v += 1;
          else if (lv === 4) b += 1;
          else if (lv === 5) h += 1;
        }
        const total = v * 5 + b * 15 + h * 30;
        if (total <= 0) {
          log(`🔨 ${p.name}: 수리할 건물이 없습니다.`, 'info');
          afterAction(pid);
        } else {
          log(`🔨 ${p.name}: 건물 수리비 — 별장 ${v}채·빌딩 ${b}동·호텔 ${h}채 = ${fmt(total)}`, 'pay');
          const r = charge(pid, total, 'bank', '건물 수리비');
          if (r === 'paid') afterAction(pid);
        }
        break;
      }
      case 'item': {
        p.items[e.item] = (p.items[e.item] || 0) + 1;
        const nm = { escape: '무인도 탈출권', invite: '우주여행 초대권', half: '통행료 반액 할인권', free: '통행료 면제권' }[e.item];
        log(`🎴 ${p.name}: ${nm} 획득!`, 'card');
        afterAction(pid);
        break;
      }
      case 'moveStart': {
        log(`🛣️ ${p.name}: 고속 이동 — 출발 칸으로!`, 'move');
        teleportTo(pid, 0);
        break;
      }
      case 'worldTour': {
        p.cash += WM.SALARY;
        log(`🌍 ${p.name}: 세계일주 — 출발 경유 월급 ${fmt(WM.SALARY)}`, 'gain');
        state.lastMove = { pid, from: p.pos, to: p.pos, path: [], salary: WM.SALARY, teleport: true, tour: true };
        afterAction(pid);
        break;
      }
      case 'extraRoll': {
        state.extraRoll = true;
        log(`🎲 ${p.name}: 한 번 더 주사위를 굴립니다!`, 'info');
        afterAction(pid);
        break;
      }
      case 'birthday': {
        const amt = e.amount || 5;
        let got = 0;
        for (const o of state.players) {
          if (o.id === pid || o.bankrupt) continue;
          got += chargePassive(o.id, amt, pid, '생일 축하');
        }
        if (got === 0 && countActive() <= 1) { /* finishGame already called */ }
        afterAction(pid);
        break;
      }
      case 'goIsland': {
        sendToIsland(pid, '무인도 수감');
        afterAction(pid);
        break;
      }
      case 'amnesty': {
        let freed = 0;
        for (const o of state.players) {
          if (o.jailed) {
            o.jailed = false; o.jailLeft = 0; freed++;
            log(`🪶 ${o.name}: 특사로 무인도에서 석방!`, 'jail');
          }
        }
        if (freed === 0) log(`🪶 무인도에 갇힌 플레이어가 없습니다.`, 'info');
        afterAction(pid);
        break;
      }
      case 'nextKey': {
        const keys = WM.KEY_TILES;
        let dest = keys.find(i => i > p.pos);
        if (dest === undefined) dest = keys[0];
        log(`🔑 ${p.name}: 다음 황금열쇠 칸(${T[dest].name})으로 이동`, 'move');
        forwardTo(pid, dest);
        break;
      }
      case 'halfSale': {
        const mine = ownedTiles(pid);
        if (mine.length === 0) {
          p.cash += 15;
          log(`🏷️ ${p.name}: 매각할 도시가 없어 지원금 ${fmt(15)}을 받습니다.`, 'gain');
          afterAction(pid);
        } else {
          // 가장 비싼 곳 (가격 + invested 기준)
          let best = mine[0], bestV = -1;
          for (const i of mine) {
            const val = T[i].price + (T[i].type === 'city' ? WM.buildInvested(T[i], state.levels[i] || 0) : 0);
            if (val > bestV) { bestV = val; best = i; }
          }
          const t = T[best];
          let proceeds = Math.round(t.price / 2);
          if (t.type === 'city') proceeds += Math.round(WM.buildInvested(t, state.levels[best] || 0) / 2);
          state.owners[best] = null;
          state.levels[best] = 0;
          p.cash += proceeds;
          log(`🏷️ ${p.name}: 긴급 유동화 — ${t.name} 반값 매각 → +${fmt(proceeds)}`, 'sell');
          afterAction(pid);
        }
        break;
      }
      default:
        afterAction(pid);
    }
  }

  /* ---------- 게임 종료 ---------- */
  function finishGame(reason) {
    state.phase = 'gameover';
    state.pending = null;
    state.endReason = reason;
    const rows = state.players.map(p => ({
      id: p.id,
      name: p.name,
      isAI: p.isAI,
      difficulty: p.difficulty,
      token: p.token,
      assets: assetValue(p.id),
      cash: p.cash,
      props: ownedCount(p.id),
      bankrupt: p.bankrupt
    }));
    rows.sort((a, b) => (b.assets - a.assets) || ((a.bankrupt ? 1 : 0) - (b.bankrupt ? 1 : 0)) || (a.id - b.id));
    state.ranking = rows;
    const w = rows[0];
    const why = reason === 'turnLimit' ? `${state.turnLimit}턴 종료 · 총자산 1위` : '최후의 1인';
    log(`🏆 ${w.name} 우승! (${why})`, 'win');
    save();
  }

  /* ---------- AI ---------- */
  function aiShouldBuy(p, tile) {
    const t = T[tile];
    const price = t.price;
    if (p.cash < price) return false;
    const left = p.cash - price;
    let completes = false, partial = false;
    if (t.type === 'city') {
      const ids = WM.GROUP_CITIES[t.group] || [];
      completes = ids.every(i => i === tile || state.owners[i] === p.id);
      partial = ids.some(i => i !== tile && state.owners[i] === p.id);
    }
    if (p.difficulty === 'easy') {
      return left >= 25 && Math.random() < 0.72;
    }
    // 보통
    if (completes) return left >= 0;
    if (partial && left >= 12) return true;
    if (t.type === 'attraction') return left >= 40;
    return left >= Math.max(22, Math.round(price * 0.35));
  }

  function aiBuildOnce(p) {
    if (p.difficulty === 'easy' && p.cash < 140) return false;
    const reserve = p.difficulty === 'easy' ? 110 : 35;
    let best = null;
    for (const i of ownedTiles(p.id)) {
      const c = canBuild(i);
      if (!c.ok) continue;
      if (p.cash - c.cost < reserve) continue;
      // 가장 낮은 단계 → 높은 가격 우선
      const score = (10 - (state.levels[i] || 0)) * 1000 + T[i].price;
      if (!best || score > best.score) best = { i, score };
    }
    if (!best) return false;
    return build(best.i);
  }

  function aiChooseSpace(p) {
    let best = -1, bestScore = -Infinity;
    for (let i = 0; i < 40; i++) {
      if (i === 30 || i === p.pos) continue;
      const t = T[i];
      let s = 0;
      if (i === 0 || i < p.pos) s += 20; // 출발 월급
      if (t.type === 'city' || t.type === 'attraction') {
        const own = state.owners[i];
        if (own === null || own === undefined) {
          if (p.cash >= t.price) {
            s += 26 - t.price * 0.22;
            if (t.type === 'city') {
              const ids = WM.GROUP_CITIES[t.group];
              if (ids.every(x => x === i || state.owners[x] === p.id)) s += 70;
              else if (ids.some(x => x !== i && state.owners[x] === p.id)) s += 24;
            } else s += 8;
          } else s += 4;
        } else if (own === p.id) {
          s += 18;
        } else {
          const rent = rentOf(i);
          s -= rent * 1.15 + 10;
        }
      } else if (t.type === 'key') {
        s += 12;
      } else if (t.type === 'welfareCollect') {
        s += state.fund > 0 ? 14 + Math.min(40, state.fund) : 2;
      } else if (t.type === 'welfarePay') {
        s -= 16;
      } else if (t.type === 'island') {
        s -= 26;
      }
      if (p.difficulty === 'easy') s += Math.random() * 16 - 8;
      if (s > bestScore) { bestScore = s; best = i; }
    }
    return best;
  }

  /* AI 한 행동 진행. 진행했으면 true */
  function aiStep() {
    if (!state) return false;
    if (state.phase === 'gameover') return false;
    const p = cur();
    if (!p.isAI && state.phase !== 'turnEnd') return false;
    switch (state.phase) {
      case 'awaitCard':
        ackCard();
        return true;
      case 'awaitBuy': {
        const tile = state.pending.tile;
        if (aiShouldBuy(p, tile)) { if (!buy()) passBuy(); }
        else passBuy();
        return true;
      }
      case 'awaitSpace': {
        const i = aiChooseSpace(p);
        if (i >= 0 && chooseSpace(i)) return true;
        // 안전하게 아무 유효 칸
        for (let k = 1; k < 40; k++) { const j = (p.pos + k) % 40; if (j !== 30 && j !== p.pos) { chooseSpace(j); break; } }
        return true;
      }
      case 'debt': {
        const d = state.pending;
        let guard = 0;
        while (p.cash < d.amount && guard++ < 100) {
          if (!autoSellOne(p.id)) break;
        }
        if (p.cash >= d.amount) payDebt();
        else declareBankrupt();
        return true;
      }
      case 'idle': {
        if (p.jailed) {
          if (p.items.escape > 0) { useEscape(); return true; }
          const bailReserve = p.difficulty === 'easy' ? 70 : 45;
          if (p.cash >= WM.BAIL + bailReserve) { payBail(); return true; }
          rollDice();
          return true;
        }
        if (p.items.invite > 0) { useInvite(); return true; }
        if (aiBuildOnce(p)) return true;
        rollDice();
        return true;
      }
      case 'turnEnd':
        endTurn();
        return true;
      default:
        return false;
    }
  }

  /* ---------- 저장/불러오기 ---------- */
  function save() {
    if (!state) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.players || !Array.isArray(s.players) || s.v !== 1) return null;
      state = s;
      return state;
    } catch (e) { return null; }
  }
  function hasSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return false;
      const s = JSON.parse(raw);
      return !!(s && s.players && s.phase !== 'gameover');
    } catch (e) { return false; }
  }
  function peekSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }
  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* ignore */ }
    state = null;
  }
  function setStateForTest(s) { state = s; }
  function getState() { return state; }

  WM.engine = {
    newGame, endTurn, rollDice, setNextRoll, buy, passBuy, ackCard, chooseSpace,
    payDebt, declareBankrupt, build, sellAsset, payBail, useEscape, useInvite,
    aiStep, getState, setStateForTest, save, load, hasSave, peekSave, clearSave,
    assetValue, ownedTiles, ownedCount, ownsGroup, rentOf, canBuild, sellInfo,
    activePlayers, countActive
  };
})();
