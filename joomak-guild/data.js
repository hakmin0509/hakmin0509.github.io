/* ============================================================
   주막 의적단 (Joomak Guild) — 게임 데이터
   100% 오리지널 한국풍 캐주얼 판타지: 직업 4종 · 요괴/사건 12장 ·
   비책 20장 · 공개 임무 12장 · 승급 8갈래.
   외부 요청·CDN 없음. 모든 화면 문구와 그림은 이 앱에서 직접 만든 것.
   ============================================================ */
(function () {
  'use strict';

  // 나무 패 1개를 굴렸을 때 나오는 4가지 결과(0·1·2·3점) 확률
  var DIST = [0.25, 0.40, 0.23, 0.12];

  // 값별 자세 설명 (화면·접근성 라벨)
  var POSE = [
    { name: '빈 면 누움', hint: '그림이 안 보이게 누움', pct: '25%' },
    { name: '그림 면 누움', hint: '그림이 보이게 누움', pct: '40%' },
    { name: '비스듬 섬', hint: '기대어 섬', pct: '23%' },
    { name: '똑바로 섬', hint: '꼿꼿이 섬', pct: '12%' }
  ];

  // ── 직업 4종 ─────────────────────────────────────────────
  var CLASSES = [
    {
      id: 'tiger', name: '호랑이 무사', short: '호랑이', color: '#C84B31',
      tag: '전투 스킬 · 쿨타임 1라운드',
      blurb: '산군의 기운을 두른 앞잡이. 한 패의 힘을 끌어올려 판을 뒤집는다.',
      skill: { name: '호령', kind: 'battle', text: '내 패 1개의 전투력 +1 (최대 4)' },
      passive: '',
      promos: [
        { id: 'tiger-a', name: '산군 대장', vp: 5, text: '호령 강화 — 내 패 1개 전투력 +2 (최대 4).', fx: { powerUp: 2, bonus: 0 } },
        { id: 'tiger-b', name: '녹림 두목', vp: 4, text: '호령 유지 + 기세 — 호령을 쓸 때 이번 전투 내 최종 전투력 +1.', fx: { powerUp: 1, bonus: 1 } }
      ]
    },
    {
      id: 'cloud', name: '구름 도사', short: '도사', color: '#1F6E6C',
      tag: '전투 스킬 · 쿨타임 1라운드',
      blurb: '구름처럼 흐느적거리며 빈 패를 손보는 도인.',
      skill: { name: '구름 발걸', kind: 'battle', text: '0점(빈 면)이 나온 내 패 1개를 즉시 재굴림' },
      passive: '',
      promos: [
        { id: 'cloud-a', name: '태을 도사', vp: 5, text: '구름 발걸 강화 — 0점 패 2개까지 재굴림.', fx: { zeroReroll: 2, fog: 0 } },
        { id: 'cloud-b', name: '안개 장막', vp: 4, text: '구름 발걸 사용 시 안개가 번져 이번 전투에서 다른 참가자 전원의 최종 전투력 -1.', fx: { zeroReroll: 1, fog: 1 } }
      ]
    },
    {
      id: 'merchant', name: '엽전 상인', short: '상인', color: '#C68B2E',
      tag: '보조 스킬 · 휴식 · 쿨타임 1라운드',
      blurb: '주막 진 빚을 받아 내는 셈이 빠른 장사꾼. 휴식마다 살림을 불린다.',
      skill: { name: '흥정', kind: 'rest', text: '휴식 때 엽전 +1, 마패 +1 획득' },
      passive: '',
      promos: [
        { id: 'merchant-a', name: '큰 상단 주인', vp: 5, text: '흥정 강화 — 엽전 +2, 마패 +2.', fx: { gainCoin: 2, gainPass: 2, freeRecover: 0 } },
        { id: 'merchant-b', name: '밀무역 상단', vp: 4, text: '흥정 유지 + 쓴 패 1개 무료 회수 — 엽전 +1, 마패 +1에 쓴 패 1개를 덤으로 되찾는다.', fx: { gainCoin: 1, gainPass: 1, freeRecover: 1 } }
      ]
    },
    {
      id: 'archer', name: '매 명궁', short: '명궁', color: '#4A5D8F',
      tag: '패시브 + 전투 스킬 · 쿨타임 1라운드',
      blurb: '매처럼 멀리 보고 먼저 쏘는 궁수. 전용 보조 패를 하나 더 지닌다.',
      skill: { name: '매의 눈', kind: 'battle', text: '0점(빈 면)이 나온 내 패 1개를 1점으로 보정' },
      passive: '전용 보조 패 1개 추가 보유(손 패 4개) · 동점 재대결에서 우선 승리',
      promos: [
        { id: 'archer-a', name: '신궁', vp: 5, text: '매의 눈 강화 — 0점 패 2개까지 1점으로 보정.', fx: { zeroTo: 1, zeroCount: 2, bonus: 0 } },
        { id: 'archer-b', name: '천리안', vp: 4, text: '매의 눈 유지 + 기세 — 매의 눈을 쓸 때 이번 전투 내 최종 전투력 +1.', fx: { zeroTo: 1, zeroCount: 1, bonus: 1 } }
      ]
    }
  ];

  // ── 비책(아이템) 카드 ────────────────────────────────────
  // kind: 'battle' = 전투 중 사용, 'rest' = 휴식 때 사용, 'prize' = 그 라운드 비책전 우승 상품
  // op: 앱이 실행하는 효과 키. target: 굴린 패를 하나 골라야 하면 'tile' / 'zero'
  var ITEMS = [
    { id: 'it_fire', name: '화공초', kind: 'battle', vp: 1, op: 'power1', target: 'tile', text: '내 패 1개의 전투력 +1 (최대 4).' },
    { id: 'it_lantern', name: '주막 호롱불', kind: 'battle', vp: 0, op: 'power2', target: 'tile', text: '내 패 1개의 전투력 +2 (최대 4).' },
    { id: 'it_firecracker', name: '폭죽 한 묶음', kind: 'battle', vp: 0, op: 'bonus2', target: '', text: '이번 전투 내 최종 전투력 +2.' },
    { id: 'it_drum', name: '전장의 북', kind: 'battle', vp: 1, op: 'bonus1', target: '', text: '이번 전투 내 최종 전투력 +1.' },
    { id: 'it_quicks', name: '빠른 손놀림', kind: 'battle', vp: 1, op: 'reroll', target: 'tile', text: '내 패 1개를 무료로 즉시 재굴림.' },
    { id: 'it_summon', name: '용병 소집령', kind: 'battle', vp: 1, op: 'mercenary', target: '', text: '용병 1명을 무료로 고용해 패 1개를 더 굴림.' },
    { id: 'it_club', name: '도깨비 방망이', kind: 'battle', vp: 0, op: 'zero2', target: 'zero', text: '0점인 내 패 1개를 2점으로 보정.' },
    { id: 'it_hand', name: '은밀한 손', kind: 'battle', vp: 0, op: 'zero1', target: 'zero', text: '0점인 내 패 1개를 1점으로 보정.' },
    { id: 'it_trap', name: '쇠사슬 덫', kind: 'battle', vp: 1, op: 'fog', target: '', text: '이번 전투에서 다른 참가자 전원의 최종 전투력 -1.' },
    { id: 'it_herb', name: '약초 달인물', kind: 'rest', vp: 1, op: 'recover1', target: '', text: '휴식 때 쓴 패 1개를 무료로 회수.' },
    { id: 'it_ledger', name: '주막 매상', kind: 'rest', vp: 1, op: 'coin1pass1', target: '', text: '엽전 +1, 마패 +1.' },
    { id: 'it_pass', name: '역참의 마패', kind: 'rest', vp: 0, op: 'pass2', target: '', text: '마패 +2.' },
    { id: 'it_purse', name: '두꺼운 전대', kind: 'rest', vp: 0, op: 'coin2', target: '', text: '엽전 +2.' },
    { id: 'it_tonic', name: '보약 한 첩', kind: 'rest', vp: 0, op: 'recover1pass1', target: '', text: '쓴 패 1개 무료 회수 + 마패 +1.' },
    { id: 'it_ticket', name: '주막 외상표', kind: 'rest', vp: 1, op: 'recover1coin1', target: '', text: '쓴 패 1개 무료 회수 + 엽전 +1.' },
    // 그 라운드 비책전(4번째 모험) 1등 상품 — 덱에 섞이지 않고 라운드마다 한 장씩 걸린다
    { id: 'pz_banner', name: '의적단의 깃발', kind: 'prize', vp: 2, op: 'bonus2', target: '', text: '전투 중 사용 — 이번 전투 내 최종 전투력 +2.' },
    { id: 'pz_pass', name: '큰길 마패', kind: 'prize', vp: 2, op: 'coin2pass1', target: '', text: '휴식 때 사용 — 엽전 +2, 마패 +1.' },
    { id: 'pz_hat', name: '도깨비 감투', kind: 'prize', vp: 3, op: 'zero3', target: 'zero', text: '전투 중 사용 — 0점인 내 패 1개를 3점으로 보정.' },
    { id: 'pz_letter', name: '왕의 밀지', kind: 'prize', vp: 3, op: 'bonus3', target: '', text: '전투 중 사용 — 이번 전투 내 최종 전투력 +3.' }
  ];
  // 플레이어가 정비 때 뽑는 비책 더미 (16장)
  var ITEM_DECK = [
    'it_fire', 'it_lantern', 'it_firecracker', 'it_firecracker', 'it_drum', 'it_quicks', 'it_summon', 'it_club',
    'it_hand', 'it_trap', 'it_herb', 'it_ledger', 'it_pass', 'it_purse', 'it_tonic', 'it_ticket'
  ];
  // 라운드별 비책전 상품 (1~4라운드)
  var PRIZES = ['pz_banner', 'pz_pass', 'pz_hat', 'pz_letter'];

  // ── 요괴 · 사건 카드 12장 (라운드마다 3장) ──────────────────
  // first: 1등 보상(카드 획득 + 보너스 + 선공 마커) / second: 2등 보상
  var MONSTERS = [
    { id: 'm1a', round: 1, kind: '요괴', name: '삐죽 도깨비', vp: 2, flavor: '쇠솥을 뒤집어 놓고 깔깔대며 달아난 장난꾸러기.', first: { coin: 1, pass: 0 }, second: { coin: 0, pass: 1 } },
    { id: 'm1b', round: 1, kind: '요괴', name: '우물가 청동 두꺼비', vp: 2, flavor: '밤마다 우물에서 울어 마을 물을 흐리는 녀석.', first: { coin: 0, pass: 1 }, second: { coin: 0, pass: 1 } },
    { id: 'm1c', round: 1, kind: '사건', name: '장터 닭 도둑 소동', vp: 2, flavor: '열두 마리 닭이 사라졌다. 범인은 사람이 아니다.', first: { coin: 1, pass: 0 }, second: { coin: 0, pass: 1 } },
    { id: 'm2a', round: 2, kind: '요괴', name: '꼬리 아홉 구미호', vp: 3, flavor: '웃는 얼굴로 사람을 홀리는 고을의 골칫거리.', first: { coin: 1, pass: 1 }, second: { coin: 0, pass: 1 } },
    { id: 'm2b', round: 2, kind: '요괴', name: '닷새장 도깨비불', vp: 3, flavor: '밤새 산길을 돌며 길 잃은 나그네를 괴롭힌다.', first: { coin: 1, pass: 0 }, second: { coin: 0, pass: 2 } },
    { id: 'm2c', round: 2, kind: '사건', name: '석양의 장승 폭주', vp: 3, flavor: '마을을 지키던 장승들이 돌연 길을 막아섰다.', first: { coin: 0, pass: 2 }, second: { coin: 1, pass: 0 } },
    { id: 'm3a', round: 3, kind: '요괴', name: '이무기 강의 주인', vp: 4, flavor: '삼백 년을 산 뱀이 강을 독차지하고 마을을 굶긴다.', first: { coin: 1, pass: 1 }, second: { coin: 0, pass: 2 } },
    { id: 'm3b', round: 3, kind: '사건', name: '한밤 저승 사자 행렬', vp: 4, flavor: '쇠사슬 소리를 내며 명부를 뒤집는 행렬이 지나간다.', first: { coin: 2, pass: 0 }, second: { coin: 0, pass: 1 } },
    { id: 'm3c', round: 3, kind: '요괴', name: '불가마 도깨비 대장', vp: 4, flavor: '대장간 가마를 삼키고 불똥을 마을에 뿌린다.', first: { coin: 0, pass: 2 }, second: { coin: 1, pass: 0 } },
    { id: 'm4a', round: 4, kind: '요괴', name: '천년 묵은 산군의 그림자', vp: 5, flavor: '산 전체를 등에 업은 검은 그림자가 달을 삼킨다.', first: { coin: 2, pass: 0 }, second: { coin: 0, pass: 2 } },
    { id: 'm4b', round: 4, kind: '요괴', name: '붉은 달 대장장이 귀신', vp: 5, flavor: '붉은 달이 뜨면 저승의 쇠를 두드려 사람의 그림자를 빚는다.', first: { coin: 1, pass: 2 }, second: { coin: 1, pass: 0 } },
    { id: 'm4c', round: 4, kind: '사건', name: '마지막 밤 의적 재판', vp: 5, flavor: '의적단 전원이 저잣거리에 불려 나왔다. 누가 살아남을 것인가.', first: { coin: 2, pass: 1 }, second: { coin: 0, pass: 2 } }
  ];

  // ── 공개 임무 12장 (세팅 때 2장 뽑아 모두에게 적용) ──────────
  // key: 최종 점수표에서 판정하는 통계/조건, need: 기준값
  var QUESTS = [
    { id: 'q_hunter', name: '요괴 사냥꾼', pts: 2, desc: '요괴·사건 카드를 3장 이상 획득한 사람', key: 'trophies', need: 3 },
    { id: 'q_train', name: '수련의 결실', pts: 2, desc: '단련 칸을 2칸 이상 완료한 사람', key: 'trained', need: 2 },
    { id: 'q_promo', name: '일취월장', pts: 2, desc: '승급(2차 전직)을 마친 사람', key: 'promoted', need: 1 },
    { id: 'q_token', name: '라운드의 패자', pts: 3, desc: '라운드 징표를 2개 이상 얻은 사람', key: 'tokens', need: 2 },
    { id: 'q_first', name: '맏형의 그릇', pts: 3, desc: '요괴·사건 전투에서 1등을 4번 이상 한 사람', key: 'firsts', need: 4 },
    { id: 'q_wealth', name: '만수르 곳간', pts: 2, desc: '게임 종료 시 엽전·마패를 합쳐 7개 이상 남긴 사람', key: 'money', need: 7 },
    { id: 'q_items', name: '무기 창고', pts: 2, desc: '비책 카드를 5장 이상 획득한 사람', key: 'items', need: 5 },
    { id: 'q_use', name: '지략가', pts: 2, desc: '비책 카드를 3장 이상 사용한 사람', key: 'usedItems', need: 3 },
    { id: 'q_early', name: '일찌감치 승급', pts: 3, desc: '2라운드까지 승급을 마친 사람', key: 'promotedEarly', need: 1 },
    { id: 'q_blast', name: '폭발적인 한 방', pts: 2, desc: '한 전투에서 전투력 8 이상을 낸 사람', key: 'maxPower', need: 8 },
    { id: 'q_coin', name: '알뜰한 지갑', pts: 2, desc: '게임 종료 시 엽전을 3개 이상 남긴 사람', key: 'coin', need: 3 },
    { id: 'q_itemvp', name: '비책의 달인', pts: 2, desc: '획득한 비책 카드의 승점 합계가 4점 이상인 사람', key: 'itemVp', need: 4 }
  ];

  window.JOOMAK_DATA = {
    version: '1.0',
    title: '주막 의적단',
    titleEn: 'Joomak Guild',
    dist: DIST,
    pose: POSE,
    classes: CLASSES,
    items: ITEMS,
    itemDeck: ITEM_DECK,
    prizes: PRIZES,
    monsters: MONSTERS,
    quests: QUESTS,
    trainSlots: [1, 2, 3],
    costs: { promoCoin: 2, promoPass: 3, trainCoin: 2, merc: 1, reroll: 1, recover: 1 },
    income: { coin: 1, pass: 2, item: 1 },
    rounds: 4,
    encountersPerRound: 4
  };
})();
