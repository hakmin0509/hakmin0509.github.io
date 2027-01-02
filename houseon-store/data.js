/* 하우스온 스토어 (House On Store) — 카탈로그 데이터
   가격: 베란다 곰팡이 부분 제거 150,000원~ · 제거+일라이트 코팅 250,000원~ · 한 면 전체+일라이트 코팅 300,000원~ · 하수구 막힘·악취 클리닝 50,000원~
   추가 구성(창틀·실리콘, 사무실·인테리어, 진단·관리)은 상담·현장 확인 기준 시작가입니다. */
window.HOUSEON_STORE = {
  brand: {
    name: 'HOUSE ON',
    ko: '하우스온 스토어',
    regionLine: '군포·산본·평촌·분당'
  },
  categories: [
    { id: 'mold', name: '곰팡이 시공' },
    { id: 'drain', name: '하수구 클리닝' },
    { id: 'window', name: '창틀·실리콘' },
    { id: 'office', name: '사무실·인테리어' },
    { id: 'care', name: '진단·관리' }
  ],
  regions: [
    { id: 'gunpo', name: '군포', note: '' },
    { id: 'sanbon', name: '산본', note: '' },
    { id: 'pyeongchon', name: '평촌', note: '' },
    { id: 'bundang', name: '분당', note: '' },
    { id: 'other', name: '기타', note: '출장 거리에 따라 별도 안내' }
  ],
  coupon: {
    code: 'HOUSEON10000',
    label: '곰팡이 시공 10,000원 할인',
    amount: 10000,
    category: 'mold',
    categoryName: '곰팡이 시공',
    until: '2027-01-23'
  },
  freeVisitThreshold: 150000,
  baseVisitFee: 30000,
  products: [
    {
      id: 'mold-part',
      cat: 'mold',
      art: 'mold',
      name: '베란다 곰팡이 부분 제거',
      summary: '창틀 주변·모서리처럼 눈에 띄는 부분만 집중해서 제거합니다.',
      desc: '베란다 벽면과 창틀 주변 중 곰팡이가 올라온 부분만 골라 긁어내고 약제 처리와 건조까지 진행합니다. 전체 시공이 부담스러울 때 먼저 시도하는 범위입니다.',
      price: 150000,
      badge: '',
      areaLabel: '면적·범위',
      options: [
        { id: 'p1', name: '부분 1곳', delta: 0 },
        { id: 'p2', name: '부분 2곳', delta: 40000 },
        { id: 'p3', name: '부분 3곳', delta: 70000 }
      ],
      includes: ['곰팡이 부분 긁기·제거', '약제 처리 및 건조', '현장 정리·마감 청소'],
      cautions: [
        '부분 제거는 곰팡이 자국·변색이 일부 남을 수 있습니다.',
        '벽지·페인트가 들뜬 곳은 현장에서 보수 범위를 따로 안내합니다.',
        '면적이 넓으면 한 면 전체 시공을 권합니다.'
      ],
      keywords: '곰팡이 부분 제거 베란다 창틀 모서리 15만'
    },
    {
      id: 'mold-coat',
      cat: 'mold',
      art: 'mold',
      name: '베란다 곰팡이 제거 + 일라이트 코팅',
      summary: '제거 후 일라이트 코팅으로 결로가 잦은 벽면을 마감합니다.',
      desc: '베란다 곰팡이를 제거하고, 습기가 차는 벽면에 일라이트 코팅을 입혀 마감합니다. 제거만 하고 끝내지 않고 겨울철 결로에 대비하는 구성을 가장 많이 찾습니다.',
      price: 250000,
      badge: '가장 많이 찾는',
      areaLabel: '면적·범위',
      options: [
        { id: 'c1', name: '베란다 1면 기본', delta: 0 },
        { id: 'c2', name: '창틀·문틀 포함', delta: 40000 },
        { id: 'c3', name: '확장형 베란다', delta: 80000 }
      ],
      includes: ['곰팡이 제거·약제 처리·건조', '일라이트 코팅 마감', '창틀 주변 마감 정리'],
      cautions: [
        '코팅은 벽면 상태가 좋을 때 효과적입니다. 들뜬 벽면은 보수 범위를 현장에서 안내합니다.',
        '시공 후 환기와 건조 시간이 필요합니다.'
      ],
      keywords: '곰팡이 제거 일라이트 코팅 베란다 25만 결로'
    },
    {
      id: 'mold-full',
      cat: 'mold',
      art: 'mold',
      name: '베란다 한 면 전체 시공 + 일라이트 코팅',
      summary: '곰팡이가 넓게 퍼진 한 면을 전체 긁어내고 코팅까지 마감합니다.',
      desc: '벽면 한 면 전체를 긁어내고 정리한 뒤 일라이트 코팅으로 마감합니다. 곰팡이가 한 면에 넓게 퍼졌거나 이사 전후로 전체를 손보고 싶을 때 맞는 구성입니다.',
      price: 300000,
      badge: '',
      areaLabel: '면적·범위',
      options: [
        { id: 'f1', name: '한 면 전체', delta: 0 },
        { id: 'f2', name: '한 면 + 창틀 마감', delta: 50000 },
        { id: 'f3', name: '한 면 + 천장 라인', delta: 70000 }
      ],
      includes: ['한 면 전체 곰팡이 제거', '균열·요철 정리', '일라이트 코팅 마감', '현장 정리'],
      cautions: [
        '2면 이상은 두 면 전체 시공 상담을 권합니다.',
        '벽면 상태와 높이에 따라 작업 시간이 달라집니다.'
      ],
      keywords: '베란다 한 면 전체 곰팡이 제거 일라이트 코팅 30만 이사'
    },
    {
      id: 'drain-block',
      cat: 'drain',
      art: 'drain',
      name: '하수구 막힘·악취 클리닝',
      summary: '싱크대·욕실·베란다 배수구의 막힘과 악취를 뚫고 씻어냅니다.',
      desc: '배수구 막힘을 뚫어내고 관 내부의 악취 원인을 씻어냅니다. 1곳 기준 기본 구성입니다.',
      price: 50000,
      badge: '',
      areaLabel: '처리 내용',
      options: [
        { id: 'd1', name: '막힘 관통', delta: 0 },
        { id: 'd2', name: '관통 + 악취 제거', delta: 20000 },
        { id: 'd3', name: '관통 + 악취 + 내시경 확인', delta: 40000 }
      ],
      includes: ['배수구 막힘 관통', '오물·슬러지 제거', '배수 확인·현장 정리'],
      cautions: [
        '노후 배관은 내시경 확인 후 작업 범위를 안내합니다.',
        '2곳 이상은 묶음 구성을 권합니다.'
      ],
      keywords: '하수구 막힘 악취 클리닝 배수구 싱크대 욕실 베란다 뚫기 5만'
    },
    {
      id: 'drain-two',
      cat: 'drain',
      art: 'drain',
      name: '하수구 클리닝 2곳 묶음',
      summary: '욕실·싱크대·베란다 중 두 곳을 한 번에 정리합니다.',
      desc: '하수구 두 곳을 같은 날 한 번에 정리합니다. 한 곳만 뚫어도 다른 곳에서 냄새가 날 때 묶어서 진행하는 구성입니다.',
      price: 90000,
      badge: '묶음',
      areaLabel: '장소 선택',
      options: [
        { id: 't1', name: '욕실 + 싱크대', delta: 0 },
        { id: 't2', name: '욕실 + 베란다', delta: 0 },
        { id: 't3', name: '싱크대 + 베란다', delta: 0 },
        { id: 't4', name: '3곳으로 확장', delta: 40000 }
      ],
      includes: ['두 곳 막힘 관통·악취 제거', '배수 확인', '현장 정리'],
      cautions: ['세 곳 이상은 현장 확인 후 추가 비용을 안내합니다.'],
      keywords: '하수구 클리닝 두곳 묶음 욕실 싱크대 베란다 9만'
    },
    {
      id: 'window-silicon',
      cat: 'window',
      art: 'window',
      name: '창틀·문틀 실리콘 곰팡이 재시공',
      summary: '실리콘 틈새에 낀 곰팡이를 걷어내고 새로 시공합니다.',
      desc: '창틀·문틀의 오래된 실리콘을 걷어내고 곰팡이 흔적을 정리한 뒤 다시 시공합니다. 실리콘 틈새가 결로와 곰팡이의 출발점이 되는 경우가 많습니다.',
      price: 120000,
      badge: '',
      areaLabel: '면수',
      options: [
        { id: 'w1', name: '1면', delta: 0 },
        { id: 'w2', name: '2면', delta: 35000 },
        { id: 'w3', name: '3면', delta: 65000 }
      ],
      includes: ['기존 실리콘 제거', '틈새 곰팡이 정리', '방수 실리콘 재시공'],
      cautions: [
        '실리콘 경화까지 하루 정도 건조가 필요합니다.',
        '틀 자체가 부식된 곳은 보수 범위를 따로 안내합니다.'
      ],
      keywords: '창틀 문틀 실리콘 곰팡이 재시공 12만 결로'
    },
    {
      id: 'bath-silicon',
      cat: 'window',
      art: 'window',
      name: '욕실·주방 실리콘 줄눈 곰팡이 재시공',
      summary: '욕실·주방 줄눈의 검은 곰팡이를 걷어내고 새 줄눈으로 마감합니다.',
      desc: '욕실·주방의 실리콘 줄눈에 낀 곰팡이를 걷어내고 새 줄눈을 시공합니다. 물때와 곰팡이가 반복되는 곳에 맞는 구성입니다.',
      price: 110000,
      badge: '',
      areaLabel: '장소 선택',
      options: [
        { id: 'b1', name: '욕실 1곳', delta: 0 },
        { id: 'b2', name: '주방 1곳', delta: 0 },
        { id: 'b3', name: '욕실 + 주방', delta: 70000 }
      ],
      includes: ['기존 줄눈 제거·건조', '곰팡이 흔적 정리', '줄눈 재시공'],
      cautions: ['시공 후 24시간은 물 사용을 피해 주세요.'],
      keywords: '욕실 주방 실리콘 줄눈 곰팡이 재시공 11만'
    },
    {
      id: 'office-consult',
      cat: 'office',
      art: 'office',
      name: '사무공간 인테리어 원상복구·리모델링 현장 상담',
      summary: '13년 사무공간 시공 경험으로 원상복구·리모델링 범위를 잡아 드립니다.',
      desc: '사무실 이전·폐업·계약 갱신 때 필요한 원상복구 범위와 리모델링 계획을 현장에서 확인합니다. 상담비는 시공 계약 시 시공비에서 차감합니다.',
      price: 100000,
      badge: '',
      areaLabel: '상담 범위',
      options: [
        { id: 'o1', name: '원상복구 상담', delta: 0 },
        { id: 'o2', name: '리모델링 상담', delta: 0 },
        { id: 'o3', name: '실측 도면 포함', delta: 50000 }
      ],
      includes: ['현장 방문·면적 확인', '원상복구 범위·견적서', '리모델링 일정 상담'],
      cautions: [
        '상담비 100,000원은 시공 계약 시 시공비에서 차감됩니다.',
        '도면·실측이 필요하면 옵션을 추가해 주세요.'
      ],
      keywords: '사무실 사무공간 인테리어 원상복구 리모델링 상담 13년 견적'
    },
    {
      id: 'office-remodel',
      cat: 'office',
      art: 'office',
      name: '사무실 소규모 리모델링 (파티션·바닥·도장)',
      summary: '파티션·바닥·도장을 소규모 사무실에 맞게 시공합니다.',
      desc: '소규모 사무실의 파티션, 바닥, 도장을 한 번에 정리합니다. 정확한 비용은 현장 실측 후 확정합니다.',
      price: 500000,
      badge: '',
      areaLabel: '시공 범위',
      options: [
        { id: 'r1', name: '파티션', delta: 0 },
        { id: 'r2', name: '바닥 10평 이내', delta: 150000 },
        { id: 'r3', name: '파티션 + 바닥', delta: 200000 },
        { id: 'r4', name: '파티션 + 바닥 + 도장', delta: 300000 }
      ],
      includes: ['현장 실측·자재 선택', '파티션·바닥·도장 시공', '시공 후 정리'],
      cautions: [
        '표시 가격은 기본 구성 시작가이며 면적·자재에 따라 달라집니다.',
        '철거·폐기물 처리비는 현장 확인 후 별도 안내합니다.'
      ],
      keywords: '사무실 소규모 리모델링 파티션 바닥 도장 50만'
    },
    {
      id: 'material-samples',
      cat: 'office',
      art: 'office',
      name: '자재 샘플 큐레이션 상담',
      summary: '바닥·벽면·파티션 자재 샘플을 골라 상담합니다.',
      desc: '현장에 맞는 바닥·벽면·파티션 자재 샘플을 골라 보여 드리고 상담합니다.',
      price: 30000,
      badge: '',
      areaLabel: '샘플 구성',
      options: [
        { id: 'm1', name: '샘플 박스 1세트', delta: 0 },
        { id: 'm2', name: '샘플 박스 2세트', delta: 25000 },
        { id: 'm3', name: '현장 자재 미팅 포함', delta: 70000 }
      ],
      includes: ['자재 샘플 박스 준비', '현장 적용 상담'],
      cautions: [
        '샘플은 현장 방문 또는 택배로 전달합니다.',
        '상담비는 시공 계약 시 시공비에서 차감됩니다.'
      ],
      keywords: '자재 샘플 큐레이션 상담 바닥 벽면 파티션 3만'
    },
    {
      id: 'condensation-check',
      cat: 'care',
      art: 'care',
      name: '방문 결로 진단·열화상 체크',
      summary: '열화상으로 결로·단열 취약 지점을 찾아 관리 방법을 안내합니다.',
      desc: '열화상 카메라로 창호·벽면의 온도 차이를 확인해 결로가 생기는 지점과 원인을 찾습니다. 시공이 필요한지, 환기·관리만으로 되는지 먼저 판단합니다.',
      price: 60000,
      badge: '',
      areaLabel: '진단 범위',
      options: [
        { id: 'v1', name: '베란다 1곳', delta: 0 },
        { id: 'v2', name: '베란다 2곳', delta: 30000 },
        { id: 'v3', name: '집 전체 창호', delta: 60000 }
      ],
      includes: ['열화상 촬영', '결로 취약 지점 확인', '관리·시공 방향 안내'],
      cautions: [
        '진단비 60,000원은 시공 계약 시 시공비에서 차감됩니다.',
        '기상 조건에 따라 온도 차이가 작게 보일 수 있습니다.'
      ],
      keywords: '결로 진단 열화상 방문 체크 단열 6만'
    },
    {
      id: 'winter-kit',
      cat: 'care',
      art: 'care',
      name: '겨울철 결로 관리 체크키트',
      summary: '습도계·제습제·관리 체크리스트를 담은 결로 관리 키트.',
      desc: '겨울철 베란다 결로를 관리하는 키트입니다. 습도계, 제습제, 결로 체크리스트와 관리 안내서를 담았습니다.',
      price: 30000,
      badge: '',
      areaLabel: '수량 구성',
      options: [
        { id: 'k1', name: '1세트', delta: 0 },
        { id: 'k2', name: '2세트', delta: 25000 }
      ],
      includes: ['습도계 1개', '제습제', '결로 체크리스트·관리 안내서'],
      cautions: [
        '키트는 현장 전달 또는 택배로 보내 드립니다.',
        '시공 상품과 함께 주문하면 현장에서 함께 드립니다.'
      ],
      keywords: '겨울철 결로 관리 체크키트 습도계 제습제 3만'
    }
  ]
};
