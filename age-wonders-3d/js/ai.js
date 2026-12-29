/* =====================================================================
   에이지 원더스 — AI 플레이어 (휴리스틱 평가 + 난이도별 변동)
   쉬움: 변동 큼 / 보통: 중간 / 전략: 작음 + 세밀한 평가
   ===================================================================== */
(function () {
  'use strict';
  const AW = window.AW;
  const E = function () { return AW.engine; };

  function shieldsVal(state, pi, add) {
    const eng = E();
    const age = state.age;
    const my = eng.shieldsOf(state, pi);
    const n = state.players.length;
    const li = eng.leftOf(state, pi), ri = eng.rightOf(state, pi);
    const win = eng.WIN_VAL[age];
    function out(a, b) { return a > b ? win : a < b ? -1 : 0; }
    let delta = 0;
    [li, ri].forEach(function (nb) {
      if (nb === pi) return;
      const os = eng.shieldsOf(state, nb);
      delta += out(my + add, os) - out(my, os);
    });
    const factor = age === 1 ? 1.1 : age === 2 ? 1.0 : 0.95;
    return delta * factor + add * 0.35;
  }

  function sciDelta(state, pi, sci) {
    const eng = E();
    const info = eng.scienceInfo(state, pi);
    if (Array.isArray(sci)) {
      return eng.scienceScore(info.counts, info.wilds + 1) - info.score;
    }
    const idx = AW.SCI.indexOf(sci);
    const cs = info.counts.slice(); cs[idx] += 1;
    return eng.scienceScore(cs, info.wilds) - info.score;
  }

  function produceValue(state, pi, produce, age) {
    const eng = E();
    const prod = eng.getProduction(state, pi);
    let base = age === 1 ? 2.0 : age === 2 ? 1.55 : 0.65;
    const n = state.players.length;
    const nbProd = [eng.getProduction(state, eng.leftOf(state, pi)).tradable, eng.getProduction(state, eng.rightOf(state, pi)).tradable];
    function nbHas(ri) {
      return nbProd.some(function (t) { return t.fixed[ri] > 0 || t.either.some(function (p) { return p[0] === ri || p[1] === ri; }); });
    }
    if (produce.kind === 'fixed') {
      const ri = AW.RES.indexOf(produce.res);
      let v = base * (produce.n || 1) * (produce.n > 1 ? 0.8 : 1);
      if (prod.fixed[ri] > 0) v *= 0.55;
      if (nbHas(ri)) v *= 0.85;
      return v;
    }
    if (produce.kind === 'either') {
      let v = base * 1.15;
      // 두 옵션 모두 이미 보유하면 가치 하락
      const hasBoth = produce.opts.every(function (r) { return prod.fixed[AW.RES.indexOf(r)] > 0; });
      if (hasBoth) v *= 0.6;
      return v;
    }
    if (produce.kind === 'wildRaw') return base * 1.95;
    if (produce.kind === 'wildManuf') return base * 1.85;
    return base;
  }

  function tradeBonus(eff, age) {
    let v = age === 1 ? 1.25 : age === 2 ? 0.8 : 0.25;
    if (eff.trade.dir === 'both') v *= 1.15;
    return v;
  }

  function cardValue(state, pi, card) {
    const eng = E();
    const eff = card.eff;
    const age = state.age;
    let v = 0;
    if (card.color === 'blue') v += eff.vp || 0;
    if (eff.shields) v += shieldsVal(state, pi, eff.shields);
    if (eff.sci) v += sciDelta(state, pi, eff.sci);
    if (eff.produce) v += produceValue(state, pi, eff.produce, age);
    if (eff.coins) v += eff.coins / 3;
    if (eff.trade) v += tradeBonus(eff, age);
    if (eff.gain) {
      const cnt = eng.countBy(state, pi, eff.gain.count, eff.gain.scope);
      const addCard = (eff.gain.scope === 'own' && eff.gain.count === card.color) ? 1 : 0;
      const c2 = cnt + addCard;
      v += (eff.gain.coins ? c2 * eff.gain.coins / 3 : 0) + (eff.gain.vp ? c2 * eff.gain.vp : 0);
    }
    if (eff.guild) {
      // 건설 후 상태 기준에 가깝게: 이 카드가 내 도시에 추가된다고 가정
      const p = state.players[pi];
      const wasIn = p.cards.indexOf(card.id) >= 0;
      if (!wasIn) p.cards.push(card.id);
      let gv = eng.guildValue(state, pi, card.id);
      if (!wasIn) p.cards.pop();
      v += gv * 0.9;
    }
    if (card.chainOut && card.chainOut.length && card.age < 3) v += 0.3;
    return v;
  }

  function costPenalty(state, pi, cost) {
    const p = state.players[pi];
    let pen = cost * 0.33;
    if (cost > 0 && p.coins - cost <= 0) pen += 0.4;
    return pen;
  }

  function wonderValue(state, pi) {
    const eng = E();
    const p = state.players[pi];
    const st = eng.stagesOf(p);
    if (p.stagesBuilt >= st.length) return -1;
    const stage = st[p.stagesBuilt];
    const age = state.age;
    let v = 0;
    if (stage.vp) v += stage.vp;
    if (stage.coins) v += stage.coins / 3;
    if (stage.shields) v += shieldsVal(state, pi, stage.shields);
    if (stage.produce === 'wildRaw') v += age === 1 ? 2.6 : age === 2 ? 2.0 : 1.0;
    if (stage.produce === 'wildManuf') v += age === 1 ? 2.4 : age === 2 ? 1.8 : 0.8;
    if (stage.sciWild) v += sciDelta(state, pi, ['compass', 'tablet', 'gear']);
    if (stage.playDiscard) {
      let best = 1.2;
      state.discard.forEach(function (id) {
        if (eng.hasDuplicate(state, pi, id)) return;
        const cv = cardValue(state, pi, AW.CARD_BY_ID[id]) * 0.85;
        if (cv > best) best = cv;
      });
      v += best;
    }
    if (stage.freePerAge) {
      const used = state.freeBuildUsed && state.freeBuildUsed[pi + ':' + state.age];
      v += used ? 0.9 : 2.4;
    }
    if (stage.discountRawBoth) v += age === 1 ? 1.3 : age === 2 ? 0.9 : 0.3;
    if (stage.playLastCard) v += 1.35;
    if (stage.copyGuild) {
      let best = 0;
      [eng.leftOf(state, pi), eng.rightOf(state, pi)].forEach(function (nb) {
        state.players[nb].cards.forEach(function (id) {
          if (AW.CARD_BY_ID[id].color !== 'purple' || !AW.CARD_BY_ID[id].eff.guild) return;
          const gv = eng.guildValue(state, pi, id);
          if (gv > best) best = gv;
        });
      });
      v += best > 0 ? best : 1.6;
    }
    return v;
  }

  function discardValue(state, pi) {
    const p = state.players[pi];
    let v = 1.0; // 3코인 = 1점
    if (p.coins <= 1) v += 0.45;
    return v;
  }

  function difficulty(level) {
    if (level === 'easy') return { noise: [0.45, 1.55], topK: 3 };
    if (level === 'strategic') return { noise: [0.94, 1.08], topK: 1 };
    return { noise: [0.82, 1.24], topK: 2 };
  }

  function optionScore(state, pi, card, kind) {
    const eng = E();
    const p = state.players[pi];
    if (kind === 'build') {
      const chk = eng.canBuild(state, pi, card.id);
      if (!chk.ok) return null;
      return cardValue(state, pi, card) - costPenalty(state, pi, chk.cost || 0);
    }
    if (kind === 'free') {
      const chk = eng.canFreeBuild(state, pi, card.id);
      if (!chk.ok) return null;
      return cardValue(state, pi, card) - 0.35;
    }
    if (kind === 'wonder') {
      const chk = eng.canWonder(state, pi);
      if (!chk.ok) return null;
      return wonderValue(state, pi) - costPenalty(state, pi, chk.cost || 0);
    }
    if (kind === 'discard') return discardValue(state, pi);
    return null;
  }

  function pickBest(state, pi, cardIds, opts) {
    opts = opts || {};
    const eng = E();
    const p = state.players[pi];
    const r = eng.rnd(state);
    const level = p.level || 'normal';
    const df = difficulty(level);
    const cands = [];
    cardIds.forEach(function (id) {
      const card = AW.CARD_BY_ID[id];
      const kinds = opts.kinds || (opts.lastCard ? ['build', 'wonder', 'discard'] : ['build', 'free', 'wonder', 'discard']);
      kinds.forEach(function (k) {
        if (k === 'free' && opts.lastCard) return;
        const sc = optionScore(state, pi, card, k);
        if (sc === null) return;
        const noisy = sc * (df.noise[0] + r * (df.noise[1] - df.noise[0]));
        cands.push({ type: k === 'free' ? 'build' : k, free: k === 'free', cardId: id, score: noisy, raw: sc });
      });
    });
    if (!cands.length) {
      const id = cardIds[0];
      return { type: 'discard', cardId: id };
    }
    cands.sort(function (a, b) { return b.score - a.score; });
    let pick;
    if (df.topK > 1 && cands.length > 1) {
      // 상위 K개 중 확률적으로 (쉬움 난이도는 더 자주 흔들림)
      const k = Math.min(df.topK, cands.length);
      let weights = cands.slice(0, k).map(function (c, i) { return 1 / (i + 1); });
      const total = weights.reduce(function (a, b) { return a + b; }, 0);
      let x = r * total;
      for (let i = 0; i < k; i++) { x -= weights[i]; if (x <= 0) { pick = cands[i]; break; } }
      if (!pick) pick = cands[0];
    } else pick = cands[0];
    return { type: pick.type, cardId: pick.cardId, free: !!pick.free };
  }

  function choose(state, pi) {
    return pickBest(state, pi, state.hands[pi].slice());
  }

  function chooseDiscard(state, pi) {
    const eng = E();
    let best = null, bestV = 0.9;
    state.discard.forEach(function (id) {
      if (eng.hasDuplicate(state, pi, id)) return;
      const v = cardValue(state, pi, AW.CARD_BY_ID[id]);
      if (v > bestV) { bestV = v; best = id; }
    });
    return best;
  }

  function chooseLastCard(state, pi, cardId) {
    return pickBest(state, pi, [cardId], { lastCard: true, kinds: ['build', 'wonder', 'discard'] });
  }

  AW.ai = {
    choose: choose, chooseDiscard: chooseDiscard, chooseLastCard: chooseLastCard,
    cardValue: cardValue, wonderValue: wonderValue, optionScore: optionScore
  };
})();
