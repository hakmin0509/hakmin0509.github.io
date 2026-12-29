/* =====================================================================
   에이지 원더스 — 게임 엔진 (순수 규칙 로직; DOM 의존 없음)
   - 3~7인 동시 카드 드래프팅 (1시대 왼쪽 → 2시대 오른쪽 → 3시대 왼쪽)
   - 자원 생산·이웃 교역 최소 비용 자동 계산, 무료 연쇄, 불가사의 14면
   - 군사 충돌, 최종 점수(과학 와일드 최적화 포함)
   ===================================================================== */
(function () {
  'use strict';
  const AW = window.AW;
  const RES = AW.RES, RAW = AW.RAW, MANUF = AW.MANUF;
  const NR = 7;
  const WIN_VAL = { 1: 1, 2: 3, 3: 5 };

  /* ---------- 유틸 ---------- */
  function zeroVec() { return [0, 0, 0, 0, 0, 0, 0]; }
  function vecFromCost(cost) {
    const v = zeroVec();
    RES.forEach(function (r, i) { if (cost && cost[r]) v[i] += cost[r]; });
    return v;
  }
  function sumVec(v) { let s = 0; for (let i = 0; i < NR; i++) s += v[i]; return s; }
  function vecKey(v) { return v.join(','); }
  function vecObj(v) { const o = {}; RES.forEach(function (r, i) { if (v[i]) o[r] = v[i]; }); return o; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function mulberryStep(state) {
    let a = state.rngState | 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    state.rngState = a;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function rnd(state) { return mulberryStep(state); }

  function bump(state) { state.rev = (state.rev || 0) + 1; }

  /* ---------- 인원/좌석 ---------- */
  function leftOf(state, pi) { return (pi + 1) % state.players.length; }   // 왼쪽 이웃
  function rightOf(state, pi) { return (pi - 1 + state.players.length) % state.players.length; } // 오른쪽 이웃
  function passTarget(state, pi, age) {
    return (age === 2) ? rightOf(state, pi) : leftOf(state, pi);
  }
  function passDir(age) { return age === 2 ? 'right' : 'left'; }

  /* ---------- 불가사의 ---------- */
  function wonderOf(p) { return AW.WONDER_BY_ID[p.wonderId]; }
  function wonderSideOf(p) { return wonderOf(p).sides[p.wonderSide]; }
  function stagesOf(p) { return wonderSideOf(p).stages; }
  function wonderFull(p) { return p.stagesBuilt >= stagesOf(p).length; }
  function hasStageEffect(state, pi, key) {
    const p = state.players[pi];
    const st = stagesOf(p);
    for (let i = 0; i < p.stagesBuilt && i < st.length; i++) {
      if (st[i][key]) return true;
    }
    return false;
  }

  /* ---------- 자원 생산 ---------- */
  function cardOf(id) { return AW.CARD_BY_ID[id]; }

  function getProduction(state, pi) {
    const p = state.players[pi];
    const w = wonderSideOf(p);
    const fixed = zeroVec(), tFixed = zeroVec();
    const either = [], tEither = [];
    let wildRaw = 0, wildManuf = 0;
    // 시작 자원 (교역 가능)
    fixed[RES.indexOf(w.start)] += 1;
    tFixed[RES.indexOf(w.start)] += 1;
    // 불가사의 단계 생산 (교역 불가)
    for (let i = 0; i < p.stagesBuilt && i < w.stages.length; i++) {
      const s = w.stages[i];
      if (s.produce === 'wildRaw') wildRaw++;
      else if (s.produce === 'wildManuf') wildManuf++;
    }
    // 카드 생산
    p.cards.forEach(function (id) {
      const eff = cardOf(id).eff;
      const pr = eff.produce;
      if (!pr) return;
      const tradable = (cardOf(id).color === 'brown' || cardOf(id).color === 'grey');
      if (pr.kind === 'fixed') {
        const ri = RES.indexOf(pr.res);
        fixed[ri] += pr.n;
        if (tradable) tFixed[ri] += pr.n;
      } else if (pr.kind === 'either') {
        const pair = pr.opts.map(function (r) { return RES.indexOf(r); });
        either.push(pair);
        if (tradable) tEither.push(pair);
      } else if (pr.kind === 'wildRaw') {
        wildRaw += 1; // 노란색/불가사의 선택 자원은 교역 불가
      } else if (pr.kind === 'wildManuf') {
        wildManuf += 1;
      }
    });
    return {
      fixed: fixed, either: either, wildRaw: wildRaw, wildManuf: wildManuf,
      tradable: { fixed: tFixed, either: tEither }
    };
  }

  /* 이웃 교역 할인: left/right 각 자원별 true */
  function getDiscount(state, pi) {
    const p = state.players[pi];
    const dl = {}, dr = {};
    function mark(side, resList) {
      const t = side === 'left' ? dl : dr;
      resList.forEach(function (r) { t[r] = true; });
    }
    p.cards.forEach(function (id) {
      const eff = cardOf(id).eff;
      if (!eff.trade) return;
      const res = eff.trade.res;
      if (eff.trade.dir === 'left' || eff.trade.dir === 'both') mark('left', res);
      if (eff.trade.dir === 'right' || eff.trade.dir === 'both') mark('right', res);
    });
    if (hasStageEffect(state, pi, 'discountRawBoth')) {
      mark('left', RAW); mark('right', RAW);
    }
    return { left: dl, right: dr };
  }

  /* 이웃이 공급 가능한지: fixed + either 조합 (매칭, Hall 조건) */
  function canSupply(trad, s) {
    let totalRem = 0;
    const rem = [0, 0, 0, 0];
    for (let i = 0; i < NR; i++) {
      let need = s[i];
      if (!need) continue;
      if (i >= 4) {
        // 가공 자원은 either 짝이 없음 → 고정 생산으로만
        if (need > trad.fixed[i]) return false;
        continue;
      }
      const useFix = Math.min(need, trad.fixed[i]);
      rem[i] = need - useFix;
      totalRem += rem[i];
    }
    if (totalRem === 0) return true;
    const pairs = trad.either;
    if (totalRem > pairs.length) return false;
    // 모든 부분집합 T에 대해: sum(rem[T]) <= T에 걸친 짝 수
    for (let mask = 1; mask < 16; mask++) {
      let need = 0;
      for (let r = 0; r < 4; r++) if (mask & (1 << r)) need += rem[r];
      if (need === 0) continue;
      let adj = 0;
      for (let k = 0; k < pairs.length; k++) {
        const pr = pairs[k];
        if ((mask & (1 << pr[0])) || (mask & (1 << pr[1]))) adj++;
      }
      if (need > adj) return false;
    }
    return true;
  }

  /* req(벡터)를 채우는 최소 교역 비용 계산 (핵심 계산기) */
  function stateSig(state, pi) {
    // 교역 계산은 내 도시·양옆 이웃의 카드/불가사의/단계에만 의존 → 그 부분만 서명으로 캐시 키에 넣는다
    const li = leftOf(state, pi), ri = rightOf(state, pi);
    const parts = [];
    [pi, li, ri].forEach(function (i) {
      const p = state.players[i];
      parts.push(i, p.wonderId, p.wonderSide, p.stagesBuilt, p.cards.join('.'));
    });
    return parts.join('|');
  }
  function computeTrade(state, pi, reqVec) {
    const cache = state._tcache || (state._tcache = {});
    const key = stateSig(state, pi) + '#' + vecKey(reqVec);
    if (cache[key]) return cache[key];
    const res = computeTradeRaw(state, pi, reqVec);
    cache[key] = res;
    if (Object.keys(cache).length > 4000) state._tcache = {};
    return res;
  }

  function computeTradeRaw(state, pi, reqVec) {
    if (sumVec(reqVec) === 0) {
      return { ok: true, cost: 0, own: zeroVec(), left: zeroVec(), right: zeroVec(), ownChart: {}, leftChart: {}, rightChart: {} };
    }
    const prod = getProduction(state, pi);
    const disc = getDiscount(state, pi);
    const n = state.players.length;
    const li = leftOf(state, pi), ri = rightOf(state, pi);
    const nL = n >= 3 ? getProduction(state, li).tradable : null; // 3인 이상 표준
    const nR = n >= 3 ? getProduction(state, ri).tradable : null;
    const priceL = [], priceR = [];
    RES.forEach(function (r) { priceL.push(disc.left[r] ? 1 : 2); priceR.push(disc.right[r] ? 1 : 2); });

    // 내 생산 단위 목록 (각 단위: 선택 가능한 자원 인덱스 배열)
    const units = [];
    for (let r = 0; r < NR; r++) {
      for (let k = 0; k < prod.fixed[r]; k++) units.push([r]);
    }
    prod.either.forEach(function (pair) { units.push(pair); });
    for (let k = 0; k < prod.wildRaw; k++) units.push([0, 1, 2, 3]);
    for (let k = 0; k < prod.wildManuf; k++) units.push([4, 5, 6]);

    // DP: 내 생산으로 커버 가능한 '커버 벡터' 집합
    const states = new Map();
    states.set(vecKey(zeroVec()), zeroVec());
    units.forEach(function (opts) {
      const adds = [];
      states.forEach(function (cov) {
        opts.forEach(function (r) {
          if (cov[r] < reqVec[r]) {
            const nc = cov.slice(); nc[r] += 1;
            adds.push(nc);
          }
        });
      });
      adds.forEach(function (nc) {
        const k = vecKey(nc);
        if (!states.has(k)) states.set(k, nc);
      });
    });

    // 이웃 구매 최소 비용 (b: 구매 벡터)
    const buyMemo = {};
    function buyMin(b) {
      const bk = vecKey(b);
      if (buyMemo[bk]) return buyMemo[bk];
      let best = null;
      const idxs = [];
      for (let r = 0; r < NR; r++) if (b[r] > 0) idxs.push(r);
      if (idxs.length === 0) { const z = { ok: true, cost: 0, left: zeroVec(), right: zeroVec() }; buyMemo[bk] = z; return z; }
      // 이웃이 아예 공급할 수 없는 자원이 있으면 실패
      for (let q = 0; q < idxs.length; q++) {
        const r = idxs[q];
        const canL = nL && canSupplySingle(nL, r);
        const canR = nR && canSupplySingle(nR, r);
        if (!canL && !canR) { buyMemo[bk] = { ok: false }; return buyMemo[bk]; }
      }
      const bL = zeroVec(), bR = zeroVec();
      function rec(k, costSoFar) {
        if (best !== null && costSoFar >= best.cost) return;
        if (k === idxs.length) {
          if (!canSupply(nL, bL)) return;
          if (!canSupply(nR, bR)) return;
          if (best === null || costSoFar < best.cost) {
            best = { ok: true, cost: costSoFar, left: bL.slice(), right: bR.slice() };
          }
          return;
        }
        const r = idxs[k];
        for (let take = 0; take <= b[r]; take++) {
          bL[r] = take; bR[r] = b[r] - take;
          const c = costSoFar + take * priceL[r] + (b[r] - take) * priceR[r];
          rec(k + 1, c);
        }
        bL[r] = 0; bR[r] = 0;
      }
      rec(0, 0);
      buyMemo[bk] = best || { ok: false };
      return buyMemo[bk];
    }
    function canSupplySingle(trad, r) {
      if (r >= 4) return trad.fixed[r] > 0;
      if (trad.fixed[r] > 0) return true;
      for (let k = 0; k < trad.either.length; k++) {
        if (trad.either[k][0] === r || trad.either[k][1] === r) return true;
      }
      return false;
    }

    let bestAll = null;
    states.forEach(function (cov) {
      const b = zeroVec();
      for (let r = 0; r < NR; r++) b[r] = reqVec[r] - cov[r];
      const buy = buyMin(b);
      if (!buy.ok) return;
      if (bestAll === null || buy.cost < bestAll.cost) {
        bestAll = { cost: buy.cost, own: cov.slice(), left: buy.left.slice(), right: buy.right.slice() };
      }
    });
    if (!bestAll) {
      return { ok: false, cost: Infinity, own: zeroVec(), left: zeroVec(), right: zeroVec(), ownChart: {}, leftChart: {}, rightChart: {} };
    }
    return {
      ok: true, cost: bestAll.cost,
      own: bestAll.own, left: bestAll.left, right: bestAll.right,
      ownChart: vecObj(bestAll.own), leftChart: vecObj(bestAll.left), rightChart: vecObj(bestAll.right),
      leftCoins: coinsOf(bestAll.left, priceL), rightCoins: coinsOf(bestAll.right, priceR)
    };
  }
  function coinsOf(v, price) { let c = 0; for (let i = 0; i < NR; i++) c += v[i] * price[i]; return c; }

  /* ---------- 상태 조회 ---------- */
  function shieldsOf(state, pi) {
    const p = state.players[pi];
    let s = 0;
    p.cards.forEach(function (id) { if (cardOf(id).eff.shields) s += cardOf(id).eff.shields; });
    const st = stagesOf(p);
    for (let i = 0; i < p.stagesBuilt && i < st.length; i++) if (st[i].shields) s += st[i].shields;
    return s;
  }
  function countColor(state, pi, color) {
    const p = state.players[pi];
    let c = 0;
    p.cards.forEach(function (id) { if (cardOf(id).color === color) c++; });
    return c;
  }
  function countBy(state, pi, count, scope) {
    if (count === 'wonder') {
      if (scope === 'own') return state.players[pi].stagesBuilt;
      if (scope === 'neighbors') return state.players[leftOf(state, pi)].stagesBuilt + state.players[rightOf(state, pi)].stagesBuilt;
      return state.players[pi].stagesBuilt + state.players[leftOf(state, pi)].stagesBuilt + state.players[rightOf(state, pi)].stagesBuilt;
    }
    const list = Array.isArray(count) ? count : [count];
    function cityCount(idx) {
      let c = 0;
      state.players[idx].cards.forEach(function (id) { if (list.indexOf(cardOf(id).color) >= 0) c++; });
      return c;
    }
    if (scope === 'own') return cityCount(pi);
    if (scope === 'neighbors') return cityCount(leftOf(state, pi)) + cityCount(rightOf(state, pi));
    return cityCount(pi) + cityCount(leftOf(state, pi)) + cityCount(rightOf(state, pi));
  }

  /* 과학 점수: 기호 개수 제곱 합 + 세트(3종)당 7점, 와일드 최적 배분 */
  function scienceScore(counts, wilds) {
    let best = 0;
    for (let a = 0; a <= wilds; a++) {
      for (let b = 0; b <= wilds - a; b++) {
        const c = wilds - a - b;
        const n0 = counts[0] + a, n1 = counts[1] + b, n2 = counts[2] + c;
        const sc = n0 * n0 + n1 * n1 + n2 * n2 + 7 * Math.min(n0, n1, n2);
        if (sc > best) best = sc;
      }
    }
    return best;
  }
  function scienceInfo(state, pi) {
    const p = state.players[pi];
    const counts = [0, 0, 0];
    let wilds = 0;
    p.cards.forEach(function (id) {
      const eff = cardOf(id).eff;
      if (!eff.sci) return;
      if (Array.isArray(eff.sci)) wilds++;
      else counts[AW.SCI.indexOf(eff.sci)]++;
    });
    const st = stagesOf(p);
    for (let i = 0; i < p.stagesBuilt && i < st.length; i++) {
      if (st[i].sciWild) wilds++;
    }
    return { counts: counts, wilds: wilds, score: scienceScore(counts, wilds) };
  }
  function scienceScoreWith(state, pi, seq) {
    // seq: 추가로 더할 기호 인덱스 배열 (예: [2])
    const info = scienceInfo(state, pi);
    const cs = info.counts.slice();
    let w = info.wilds;
    seq.forEach(function (s) { if (s === 3) w++; else cs[s]++; });
    return scienceScore(cs, w);
  }

  /* 길드/상업 종료 점수 한 장 평가 */
  function guildValue(state, pi, cardId) {
    const eff = cardOf(cardId).eff;
    const g = eff.guild;
    if (!g) return 0;
    if (g.count === 'wonderFull') return wonderFull(state.players[pi]) ? g.vp : 0;
    return countBy(state, pi, g.count, g.scope) * g.vp;
  }
  function gainVpValue(state, pi, cardId) {
    const eff = cardOf(cardId).eff;
    if (!eff.gain || !eff.gain.vp) return 0;
    return countBy(state, pi, eff.gain.count, eff.gain.scope) * eff.gain.vp;
  }

  /* ---------- 행동 가능 여부 ---------- */
  function cardNameOf(id) { return cardOf(id).ko; }
  function hasDuplicate(state, pi, cardId) {
    const nm = cardNameOf(cardId);
    return state.players[pi].cards.some(function (id) { return cardNameOf(id) === nm; });
  }
  function hasChain(state, pi, cardId) {
    const c = cardOf(cardId);
    if (!c.chainIn) return false;
    const p = state.players[pi];
    for (let i = 0; i < p.cards.length; i++) {
      if (cardOf(p.cards[i]).chainOut.indexOf(c.chainIn) >= 0) return true;
    }
    return false;
  }

  function canBuild(state, pi, cardId) {
    const p = state.players[pi];
    const c = cardOf(cardId);
    if (!c) return { ok: false, reason: 'unknown' };
    if (hasDuplicate(state, pi, cardId)) return { ok: false, reason: 'duplicate', message: '같은 이름의 건물을 이미 보유' };
    if (hasChain(state, pi, cardId)) {
      return { ok: true, kind: 'chain', cost: 0, trade: null, message: '무료 연쇄 건설' };
    }
    const req = vecFromCost(c.cost);
    const tr = computeTrade(state, pi, req);
    const coinCost = c.cost.coin || 0;
    if (!tr.ok) return { ok: false, reason: 'trade', message: '자원 조달 불가' };
    const total = tr.cost + coinCost;
    if (p.coins < total) return { ok: false, reason: 'coins', message: '코인 부족 (' + total + ' 필요)', cost: total, trade: tr, short: total - p.coins };
    return { ok: true, kind: tr.cost + coinCost === 0 ? 'free' : 'pay', cost: total, trade: tr, coinCost: coinCost };
  }

  function canFreeBuild(state, pi, cardId) {
    const p = state.players[pi];
    if (!hasStageEffect(state, pi, 'freePerAge')) return { ok: false, reason: 'noWonder' };
    if (!p.cards.length && p.stagesBuilt < 2) return { ok: false };
    if (state.freeBuildUsed && state.freeBuildUsed[pi + ':' + state.age]) return { ok: false, reason: 'used', message: '이 시대 무료 건설 사용함' };
    if (hasDuplicate(state, pi, cardId)) return { ok: false, reason: 'duplicate', message: '같은 이름의 건물을 이미 보유' };
    if (hasChain(state, pi, cardId)) return { ok: false, reason: 'chain' };
    return { ok: true, kind: 'olympia', cost: 0, message: '올림피아: 무료 건설' };
  }

  function canWonder(state, pi) {
    const p = state.players[pi];
    const st = stagesOf(p);
    if (p.stagesBuilt >= st.length) return { ok: false, reason: 'complete', message: '불가사의 완성' };
    const stage = st[p.stagesBuilt];
    const req = vecFromCost(stage.cost);
    const tr = computeTrade(state, pi, req);
    const coinCost = stage.cost.coin || 0;
    if (!tr.ok) return { ok: false, reason: 'trade', message: '자원 조달 불가' };
    const total = tr.cost + coinCost;
    if (p.coins < total) return { ok: false, reason: 'coins', message: '코인 부족 (' + total + ' 필요)', cost: total, trade: tr, short: total - p.coins };
    return { ok: true, stageIndex: p.stagesBuilt, cost: total, trade: tr, stage: stage };
  }

  /* 코인 지불: 교역비는 이웃에게, 카드의 코인 비용은 은행으로 */
  function payCost(state, pi, total, trade) {
    const p = state.players[pi];
    p.coins -= total;
    if (trade) {
      const lc = trade.leftCoins || 0, rc = trade.rightCoins || 0;
      if (lc) state.players[leftOf(state, pi)].coins += lc;
      if (rc) state.players[rightOf(state, pi)].coins += rc;
    }
  }

  /* ---------- 카드 효과 적용 ---------- */
  function applyImmediate(state, pi, cardId) {
    const p = state.players[pi];
    const eff = cardOf(cardId).eff;
    let coins = 0;
    if (eff.coins) coins += eff.coins;
    if (eff.gain && eff.gain.coins) {
      coins += countBy(state, pi, eff.gain.count, eff.gain.scope) * eff.gain.coins;
    }
    if (coins) p.coins += coins;
    return coins;
  }

  function buildCard(state, pi, cardId, opts) {
    opts = opts || {};
    const p = state.players[pi];
    const c = cardOf(cardId);
    if (opts.free) {
      // 올림피아 무료 건설
      state.freeBuildUsed = state.freeBuildUsed || {};
      state.freeBuildUsed[pi + ':' + state.age] = true;
    } else if (opts.viaDiscard) {
      // 버려진 카드에서 무료 건설 — 비용 없음
    } else if (opts.freeChain) {
      // 무료 연쇄
    } else {
      const chk = canBuild(state, pi, cardId);
      if (!chk.ok) throw new Error('build not allowed: ' + chk.reason);
      payCost(state, pi, chk.cost, chk.trade);
    }
    p.cards.push(cardId);
    const gained = applyImmediate(state, pi, cardId);
    bump(state);
    return { gained: gained };
  }

  function buildWonderStage(state, pi, cardId) {
    const p = state.players[pi];
    const st = stagesOf(p);
    const idx = p.stagesBuilt;
    if (idx >= st.length) throw new Error('wonder complete');
    const chk = canWonder(state, pi);
    if (!chk.ok) throw new Error('wonder not allowed: ' + chk.reason);
    payCost(state, pi, chk.cost, chk.trade);
    p.stagesBuilt += 1;
    const stage = st[idx];
    let gained = 0;
    if (stage.coins) { p.coins += stage.coins; gained += stage.coins; }
    bump(state);
    return { stage: stage, stageIndex: idx, gained: gained };
  }

  function discardCard(state, pi, cardId) {
    const p = state.players[pi];
    p.coins += 3;
    state.discard.push(cardId);
    bump(state);
    return { coins: 3 };
  }

  /* ---------- 이벤트/로그 ---------- */
  function pushEvent(state, ev) {
    state.events.push(ev);
    if (state.events.length > 400) state.events.splice(0, state.events.length - 400);
  }

  /* ---------- 새 게임 ---------- */
  function newGame(cfg) {
    cfg = cfg || {};
    const seed = (cfg.seed === undefined ? Math.floor(Math.random() * 1e9) : cfg.seed) >>> 0;
    const players = [];
    if (cfg.players && cfg.players.length) {
      cfg.players.forEach(function (pl) {
        players.push({ name: pl.name, isAI: !!pl.isAI, level: pl.level || 'normal', wonderId: pl.wonderId, wonderSide: pl.wonderSide });
      });
    } else {
      const n = clamp(cfg.playerCount || 3, 3, 7);
      for (let i = 0; i < n; i++) {
        players.push({ name: i === 0 ? (cfg.humanName || '나') : 'AI ' + i, isAI: i !== 0, level: cfg.level || 'normal' });
      }
      if (cfg.humanWonder && cfg.humanWonder.id) {
        players[0].wonderId = cfg.humanWonder.id;
        players[0].wonderSide = cfg.humanWonder.side || 'A';
      }
    }
    const state = {
      v: 1, seed: seed, rngState: seed || 1, rev: 1,
      players: [], humanIdx: 0, age: 1, turn: 1, phase: 'pick',
      hands: [], discard: [], pending: {}, queue: [], lastCards: {},
      events: [], conflict: null, lastTurn: null, awaiting: null,
      freeBuildUsed: {}, scores: null, log: [],
      config: { seed: seed, playerCount: players.length, level: cfg.level || 'normal' }
    };
    // 불가사의 배정 (서로 다른 7종; 선택한 불가사의는 제외)
    let wonderPool = AW.WONDERS.slice();
    if (players[0].wonderId && AW.WONDER_BY_ID[players[0].wonderId]) {
      wonderPool = wonderPool.filter(function (w) { return w.id !== players[0].wonderId; });
    } else if (players[0].wonderId) {
      players[0].wonderId = null;
    }
    AW.shuffle(wonderPool, function () { return rnd(state); });
    let wi = 0;
    players.forEach(function (pl, i) {
      if (pl.wonderId && AW.WONDER_BY_ID[pl.wonderId]) {
        if (!pl.wonderSide) pl.wonderSide = rnd(state) < 0.5 ? 'A' : 'B';
      } else {
        const w = wonderPool[wi++];
        pl.wonderId = w.id;
        pl.wonderSide = pl.wonderSide || (rnd(state) < 0.5 ? 'A' : 'B');
      }
      state.players.push({
        id: i, name: pl.name, isAI: !!pl.isAI, level: pl.level || 'normal',
        wonderId: pl.wonderId, wonderSide: pl.wonderSide,
        stagesBuilt: 0, coins: 3, cards: [],
        military: { 1: { win: 0, lose: 0 }, 2: { win: 0, lose: 0 }, 3: { win: 0, lose: 0 } }
      });
    });
    state.humanIdx = 0;
    dealAge(state);
    pushEvent(state, { t: 'start', text: '게임 시작 — ' + state.players.length + '인, 시대 I' });
    return state;
  }

  function dealAge(state) {
    const n = state.players.length;
    const deck = AW.buildAgeDeck(state.age, n, function () { return rnd(state); });
    state.decks = state.decks || {};
    state.decks[state.age] = deck.slice();
    state.hands = [];
    for (let i = 0; i < n; i++) state.hands.push(deck.slice(i * 7, (i + 1) * 7));
    state.pending = {}; state.queue = []; state.lastCards = {};
    state.awaiting = null; state.phase = 'pick'; state.turn = 1;
    bump(state);
  }

  /* ---------- 선택/검증 ---------- */
  function inHand(state, pi, cardId) {
    return state.hands[pi].indexOf(cardId) >= 0;
  }
  function validateAction(state, pi, action, opts) {
    opts = opts || {};
    const cardId = action.cardId;
    const validCard = opts.lastCard ? (state.lastCards[pi] === cardId) : inHand(state, pi, cardId);
    if (!validCard) return { ok: false, reason: 'card', message: '손에 없는 카드' };
    if (action.type === 'build') {
      if (action.free) {
        const f = canFreeBuild(state, pi, cardId);
        if (!f.ok) return f;
        return { ok: true };
      }
      return canBuild(state, pi, cardId);
    }
    if (action.type === 'wonder') {
      if (opts.noWonder) return { ok: false, message: '지금은 불가사의를 지을 수 없습니다' };
      return canWonder(state, pi);
    }
    if (action.type === 'discard') {
      if (opts.noDiscard) return { ok: false, message: '지금은 폐기할 수 없습니다' };
      return { ok: true };
    }
    return { ok: false, message: '알 수 없는 행동' };
  }

  function choose(state, pi, action) {
    if (state.phase !== 'pick') return { ok: false, message: '지금은 선택 단계가 아닙니다' };
    if (state.pending[pi]) return { ok: false, message: '이미 선택했습니다' };
    const v = validateAction(state, pi, action);
    if (!v.ok) return v;
    state.pending[pi] = { type: action.type, cardId: action.cardId, free: !!action.free, cost: v.cost || 0 };
    return { ok: true };
  }

  function chooseAI(state, pi, action) {
    return choose(state, pi, action);
  }

  function allChosen(state) {
    for (let i = 0; i < state.players.length; i++) if (!state.pending[i]) return false;
    return true;
  }

  function aiChooseAll(state) {
    for (let pi = 0; pi < state.players.length; pi++) {
      if (!state.pending[pi] && state.players[pi].isAI) {
        const act = AW.ai.choose(state, pi);
        let r = choose(state, pi, act);
        if (!r.ok) {
          // 안전장치: AI 선택이 거부되면 손패 첫 장을 폐기한다
          r = choose(state, pi, { type: 'discard', cardId: state.hands[pi][0] });
        }
      }
    }
  }

  /* 사람 행동 → 나머지 AI 선택 → 턴 해결 → 다음 결정 지점까지 진행 */
  function playTurn(state, action) {
    const hi = state.humanIdx;
    const c = choose(state, hi, action);
    if (!c.ok) return c;
    aiChooseAll(state);
    if (!allChosen(state)) return { ok: false, message: '아직 선택하지 않은 플레이어가 있습니다' };
    resolveTurn(state);
    return { ok: true };
  }

  function resolveTurn(state) {
    const n = state.players.length;
    const acts = state.pending;
    state.pending = {};
    const summary = [];
    const discardPickers = [];
    for (let pi = 0; pi < n; pi++) {
      const a = acts[pi];
      const p = state.players[pi];
      const cardId = a.cardId;
      const pos = state.hands[pi].indexOf(cardId);
      if (pos >= 0) state.hands[pi].splice(pos, 1);
      const card = cardOf(cardId);
      let rec = { pi: pi, type: a.type, cardId: cardId, cost: 0, gained: 0 };
      if (a.type === 'build') {
        const r = buildCard(state, pi, cardId, { free: a.free });
        rec.cost = a.cost; rec.gained = r.gained; rec.free = !!a.free;
        pushEvent(state, { t: 'build', pi: pi, text: p.name + ' — ' + card.ko + ' 건설' + (r.gained ? ' (+' + r.gained + '코인)' : '') });
      } else if (a.type === 'wonder') {
        const r = buildWonderStage(state, pi, cardId);
        rec.cost = a.cost; rec.gained = r.gained; rec.stageIndex = r.stageIndex;
        pushEvent(state, { t: 'wonder', pi: pi, text: p.name + ' — ' + wonderOf(p).ko + ' ' + (r.stageIndex + 1) + '단계 건설' + (r.gained ? ' (+' + r.gained + '코인)' : '') });
        if (r.stage.playDiscard) discardPickers.push(pi);
      } else {
        const r = discardCard(state, pi, cardId);
        rec.gained = r.coins;
        pushEvent(state, { t: 'discard', pi: pi, text: p.name + ' — ' + card.ko + ' 폐기 (+3코인)' });
      }
      summary.push(rec);
    }
    state.lastTurn = { turn: state.turn, age: state.age, summary: summary };

    // 6번째 턴: 남은 7번째 카드 처리
    if (state.turn === 6) {
      for (let pi = 0; pi < n; pi++) {
        const hand = state.hands[pi];
        if (!hand.length) continue;
        const last = hand.splice(0)[0];
        if (hasStageEffect(state, pi, 'playLastCard')) {
          state.lastCards[pi] = last;
          pushEvent(state, { t: 'babylon', pi: pi, text: state.players[pi].name + ' — 바빌론: 7번째 카드를 플레이합니다' });
        } else {
          state.discard.push(last);
        }
      }
    }
    // 후속 선택 큐: 버려진 카드에서 건설(할리카르나소스) → 마지막 카드(바빌론 B)
    discardPickers.forEach(function (pi) { state.queue.push({ type: 'pickDiscard', pi: pi }); });
    if (state.turn === 6) {
      for (let pi = 0; pi < n; pi++) {
        if (state.lastCards[pi] !== undefined) state.queue.push({ type: 'lastCard', pi: pi, cardId: state.lastCards[pi] });
      }
    }
    processQueue(state);
  }

  function processQueue(state) {
    while (state.queue.length) {
      const task = state.queue[0];
      if (task.type === 'pickDiscard') {
        const pi = task.pi;
        if (state.players[pi].isAI) {
          const pick = AW.ai.chooseDiscard(state, pi);
          applyDiscardPick(state, pi, pick);
          state.queue.shift();
          continue;
        }
        state.phase = 'pickDiscard'; state.awaiting = task; bump(state);
        return;
      }
      if (task.type === 'lastCard') {
        const pi = task.pi;
        if (state.players[pi].isAI) {
          const act = AW.ai.chooseLastCard(state, pi, task.cardId);
          applyLastCard(state, pi, act);
          state.queue.shift();
          continue;
        }
        state.phase = 'lastCard'; state.awaiting = task; bump(state);
        return;
      }
      state.queue.shift();
    }
    finishTurn(state);
  }

  /* 할리카르나소스: 버려진 카드 1장 무료 건설 (null이면 건너뛰기) */
  function applyDiscardPick(state, pi, cardId) {
    const p = state.players[pi];
    if (!cardId) return { ok: true, skipped: true };
    const idx = state.discard.indexOf(cardId);
    if (idx < 0) return { ok: false, message: '버려진 카드에 없습니다' };
    if (hasDuplicate(state, pi, cardId)) return { ok: false, message: '같은 이름의 건물을 이미 보유' };
    state.discard.splice(idx, 1);
    p.cards.push(cardId);
    const gained = applyImmediate(state, pi, cardId);
    bump(state);
    pushEvent(state, { t: 'discardPick', pi: pi, text: p.name + ' — 버려진 카드에서 ' + cardOf(cardId).ko + ' 무료 건설' });
    return { ok: true, cardId: cardId, gained: gained };
  }

  function submitDiscardPick(state, cardId) {
    if (state.phase !== 'pickDiscard' || !state.awaiting) return { ok: false, message: '지금은 버려진 카드 선택 단계가 아닙니다' };
    const pi = state.awaiting.pi;
    if (pi !== state.humanIdx) return { ok: false, message: '사람 차례가 아닙니다' };
    if (cardId && state.discard.indexOf(cardId) < 0) return { ok: false, message: '버려진 카드에 없습니다' };
    if (cardId && hasDuplicate(state, pi, cardId)) return { ok: false, message: '같은 이름의 건물을 이미 보유' };
    const r = applyDiscardPick(state, pi, cardId);
    if (!r.ok) return r;
    state.queue.shift();
    state.awaiting = null; state.phase = 'pick';
    processQueue(state);
    return { ok: true };
  }

  /* 바빌론 B: 7번째 카드로 행동 */
  function applyLastCard(state, pi, action) {
    const p = state.players[pi];
    const cardId = state.lastCards[pi];
    const v = validateAction(state, pi, action, { lastCard: true });
    if (!v.ok) return v;
    let rec = { pi: pi, type: action.type, cardId: cardId, cost: v.cost || 0 };
    if (action.type === 'build') {
      const r = buildCard(state, pi, cardId, {});
      rec.gained = r.gained;
      pushEvent(state, { t: 'build', pi: pi, text: p.name + ' — 7번째 카드 ' + cardOf(cardId).ko + ' 건설' });
    } else if (action.type === 'wonder') {
      const r = buildWonderStage(state, pi, cardId);
      rec.gained = r.gained;
      pushEvent(state, { t: 'wonder', pi: pi, text: p.name + ' — 7번째 카드로 ' + wonderOf(p).ko + ' ' + (r.stageIndex + 1) + '단계 건설' });
    } else {
      const r = discardCard(state, pi, cardId);
      rec.gained = r.coins;
      pushEvent(state, { t: 'discard', pi: pi, text: p.name + ' — 7번째 카드 ' + cardOf(cardId).ko + ' 폐기 (+3코인)' });
    }
    delete state.lastCards[pi];
    return { ok: true, rec: rec };
  }

  function submitLastCard(state, action) {
    if (state.phase !== 'lastCard' || !state.awaiting) return { ok: false, message: '지금은 7번째 카드 단계가 아닙니다' };
    const pi = state.awaiting.pi;
    if (pi !== state.humanIdx) return { ok: false, message: '사람 차례가 아닙니다' };
    if (action.cardId !== state.lastCards[pi]) return { ok: false, message: '카드가 일치하지 않습니다' };
    const r = applyLastCard(state, pi, action);
    if (!r.ok) return r;
    state.queue.shift();
    state.awaiting = null; state.phase = 'pick';
    processQueue(state);
    return { ok: true };
  }

  function finishTurn(state) {
    if (state.turn < 6) {
      // 손패 넘기기
      const n = state.players.length;
      const nh = new Array(n);
      for (let pi = 0; pi < n; pi++) nh[passTarget(state, pi, state.age)] = state.hands[pi];
      state.hands = nh;
      state.turn += 1;
      state.phase = 'pick';
      bump(state);
    } else {
      resolveConflicts(state);
      state.phase = 'conflict';
      state.awaiting = null;
      bump(state);
    }
  }

  /* ---------- 군사 충돌 ---------- */
  function resolveConflicts(state) {
    const n = state.players.length;
    const age = state.age;
    const winVal = WIN_VAL[age];
    const results = [];
    for (let pi = 0; pi < n; pi++) {
      const my = shieldsOf(state, pi);
      const p = state.players[pi];
      const row = { pi: pi, shields: my, vs: [] };
      [['left', leftOf(state, pi)], ['right', rightOf(state, pi)]].forEach(function (pair) {
        const dir = pair[0], opp = pair[1];
        const os = shieldsOf(state, opp);
        let res = my > os ? 'win' : my < os ? 'lose' : 'tie';
        let delta = res === 'win' ? winVal : res === 'lose' ? -1 : 0;
        if (res === 'win') p.military[age].win += 1;
        if (res === 'lose') p.military[age].lose += 1;
        row.vs.push({ dir: dir, opp: opp, oppShields: os, res: res, delta: delta });
      });
      results.push(row);
    }
    state.conflict = { age: age, winVal: winVal, results: results };
    pushEvent(state, { t: 'conflict', text: '시대 ' + ['I', 'II', 'III'][age - 1] + ' 군사 충돌 — 승리 +' + winVal + ' / 패배 -1' });
    bump(state);
    return state.conflict;
  }

  function nextAge(state) {
    if (state.phase !== 'conflict') return { ok: false, message: '지금은 시대 전환 단계가 아닙니다' };
    state.conflict = null;
    if (state.age < 3) {
      state.age += 1;
      pushEvent(state, { t: 'age', text: '시대 ' + ['I', 'II', 'III'][state.age - 1] + ' 시작 — ' + (state.age === 2 ? '오른쪽' : '왼쪽') + '으로 넘기기' });
      dealAge(state);
      return { ok: true };
    }
    state.scores = scoreGame(state);
    state.phase = 'gameOver';
    bump(state);
    return { ok: true, gameOver: true };
  }

  /* ---------- 최종 점수 ---------- */
  function scoreGame(state) {
    const n = state.players.length;
    const rows = [];
    for (let pi = 0; pi < n; pi++) {
      const p = state.players[pi];
      // 군사
      let military = 0;
      const milDetail = {};
      for (let a = 1; a <= 3; a++) {
        military += p.military[a].win * WIN_VAL[a] - p.military[a].lose * 1;
        milDetail[a] = p.military[a].win * WIN_VAL[a] - p.military[a].lose;
      }
      // 국고
      const treasury = Math.floor(p.coins / 3);
      // 불가사의
      let wonder = 0;
      const st = stagesOf(p);
      for (let i = 0; i < p.stagesBuilt && i < st.length; i++) wonder += st[i].vp || 0;
      // 시민
      let civilian = 0;
      p.cards.forEach(function (id) { if (cardOf(id).color === 'blue' && cardOf(id).eff.vp) civilian += cardOf(id).eff.vp; });
      // 과학
      const sci = scienceInfo(state, pi);
      // 상업(종료 승점)
      let commerce = 0;
      p.cards.forEach(function (id) { if (cardOf(id).color === 'yellow') commerce += gainVpValue(state, pi, id); });
      // 길드
      let guilds = 0;
      const guildNotes = [];
      p.cards.forEach(function (id) {
        if (cardOf(id).color !== 'purple') return;
        const g = cardOf(id).eff.guild;
        if (!g) return; // 과학자 길드는 과학에 반영
        const v = guildValue(state, pi, id);
        guilds += v;
        guildNotes.push({ id: id, vp: v });
      });
      // 올림피아 B 3단계: 이웃 길드 복사
      if (hasStageEffect(state, pi, 'copyGuild')) {
        let best = 0, bestId = null;
        [leftOf(state, pi), rightOf(state, pi)].forEach(function (nb) {
          state.players[nb].cards.forEach(function (id) {
            if (cardOf(id).color !== 'purple') return;
            if (!cardOf(id).eff.guild) return;
            const v = guildValue(state, pi, id);
            if (v > best) { best = v; bestId = id; }
          });
        });
        if (best > 0) {
          guilds += best;
          guildNotes.push({ id: bestId, vp: best, copied: true });
        }
      }
      const total = military + treasury + wonder + civilian + sci.score + commerce + guilds;
      rows.push({
        pi: pi, name: p.name, isAI: p.isAI,
        military: military, milDetail: milDetail, treasury: treasury, coins: p.coins,
        wonder: wonder, civilian: civilian, science: sci.score, scienceCounts: sci.counts, scienceWilds: sci.wilds,
        commerce: commerce, guilds: guilds, guildNotes: guildNotes, total: total
      });
    }
    const ranking = rows.slice().sort(function (a, b) {
      if (b.total !== a.total) return b.total - a.total;
      if (b.coins !== a.coins) return b.coins - a.coins;
      return a.pi - b.pi;
    });
    ranking.forEach(function (r, i) { r.rank = i + 1; });
    return { rows: rows, ranking: ranking, winner: ranking[0].pi, tieBreak: ranking.length > 1 && ranking[1].total === ranking[0].total };
  }

  /* ---------- 요약 도우미 (UI 편의) ---------- */
  function playerGlance(state, pi) {
    const p = state.players[pi];
    const pr = getProduction(state, pi);
    return {
      pi: pi, name: p.name, isAI: p.isAI,
      wonderId: p.wonderId, wonderSide: p.wonderSide, stagesBuilt: p.stagesBuilt, stagesTotal: stagesOf(p).length,
      coins: p.coins, shields: shieldsOf(state, pi),
      fixed: pr.fixed, either: pr.either, wildRaw: pr.wildRaw, wildManuf: pr.wildManuf,
      cards: p.cards, discount: getDiscount(state, pi),
      sci: scienceInfo(state, pi)
    };
  }
  function resourceSummary(state, pi) {
    // 화면 표시용: 고정 자원 + 선택형(둘 중 하나) + 와일드
    const pr = getProduction(state, pi);
    const out = [];
    RES.forEach(function (r, i) { if (pr.fixed[i] > 0) out.push({ kind: 'fixed', res: r, n: pr.fixed[i] }); });
    pr.either.forEach(function (pair) { out.push({ kind: 'either', res: [RES[pair[0]], RES[pair[1]]] }); });
    for (let k = 0; k < pr.wildRaw; k++) out.push({ kind: 'wildRaw' });
    for (let k = 0; k < pr.wildManuf; k++) out.push({ kind: 'wildManuf' });
    return out;
  }

  AW.engine = {
    WIN_VAL: WIN_VAL,
    newGame: newGame,
    leftOf: leftOf, rightOf: rightOf, passTarget: passTarget, passDir: passDir,
    getProduction: getProduction, getDiscount: getDiscount, canSupply: canSupply,
    computeTrade: computeTrade, tradeCostFor: function (state, pi, cost) { return computeTrade(state, pi, vecFromCost(cost)); },
    shieldsOf: shieldsOf, countColor: countColor, countBy: countBy,
    scienceScore: scienceScore, scienceInfo: scienceInfo, scienceScoreWith: scienceScoreWith,
    guildValue: guildValue, gainVpValue: gainVpValue,
    hasChain: hasChain, hasDuplicate: hasDuplicate, hasStageEffect: hasStageEffect,
    canBuild: canBuild, canWonder: canWonder, canFreeBuild: canFreeBuild,
    choose: choose, playTurn: playTurn, resolveTurn: resolveTurn,
    submitDiscardPick: submitDiscardPick, submitLastCard: submitLastCard,
    resolveConflicts: resolveConflicts, nextAge: nextAge, scoreGame: scoreGame,
    playerGlance: playerGlance, resourceSummary: resourceSummary,
    wonderOf: wonderOf, stagesOf: stagesOf, wonderFull: wonderFull,
    vecFromCost: vecFromCost, vecObj: vecObj, zeroVec: zeroVec,
    rnd: rnd,
    getState: function () { return AW._state; },
    setState: function (s) { AW._state = s; return s; }
  };
})();
