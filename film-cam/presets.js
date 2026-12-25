/* 담다 (DAMDA) — 오리지널 필름 프리셋 정의 (100% 자체 제작, 외부 의존성 없음) */
(function (global) {
  'use strict';

  /* 공통: curve = [[x, y], ...] 0~1 톤 커브 제어점
     matrix = 3x3 RGB 매트릭스 (행 우선)
     shadows / highlights = 섀도우·하이라이트 색편향(가산, -1~1 스케일)
     sat = 채도 배율, contrast = 대비 배율, fade = 블랙 들뜸 정도, mono = 흑백 */
  var PRESETS = [
    {
      id: 'pogeun', name: '포근 400', desc: '웜 크림 데일리', iso: 'ISO 400',
      swatch: ['#f4d8b4', '#d99e6a', '#6e5240'],
      curve: [[0, 0.045], [0.22, 0.25], [0.5, 0.53], [0.78, 0.79], [1, 0.955]],
      matrix: [1.05, 0.015, -0.01, 0.01, 1.0, 0.0, -0.015, 0.01, 0.92],
      sat: 0.9, contrast: 1.0,
      shadows: [0.02, 0.008, 0.018], highlights: [0.035, 0.012, -0.035], fade: 0.035
    },
    {
      id: 'noeul', name: '노을 200', desc: '골든 아워 선셋', iso: 'ISO 200',
      swatch: ['#ffd08a', '#f07a3a', '#7a2e3c'],
      curve: [[0, 0.03], [0.22, 0.23], [0.5, 0.55], [0.78, 0.83], [1, 1.0]],
      matrix: [1.14, 0.02, -0.03, 0.03, 1.0, -0.01, -0.05, 0.0, 0.86],
      sat: 1.15, contrast: 1.08,
      shadows: [0.03, -0.005, 0.035], highlights: [0.07, 0.02, -0.06], fade: 0.015
    },
    {
      id: 'saebyeok', name: '새벽 800', desc: '블루아워 쿨톤', iso: 'ISO 800',
      swatch: ['#9db8d9', '#4a6a94', '#232c4a'],
      curve: [[0, 0.05], [0.25, 0.27], [0.5, 0.52], [0.75, 0.73], [1, 0.92]],
      matrix: [0.92, 0.0, 0.03, -0.01, 1.0, 0.02, 0.02, 0.02, 1.08],
      sat: 0.85, contrast: 1.02,
      shadows: [0.0, 0.02, 0.06], highlights: [-0.02, 0.01, 0.04], fade: 0.045
    },
    {
      id: 'cheongnyang', name: '청량 100', desc: '프레시 데이라이트', iso: 'ISO 100',
      swatch: ['#e9f7f2', '#7fd0c4', '#2c7a8c'],
      curve: [[0, 0.0], [0.25, 0.27], [0.5, 0.56], [0.75, 0.82], [1, 1.0]],
      matrix: [0.97, 0.0, 0.0, 0.0, 1.03, 0.01, 0.0, 0.03, 1.02],
      sat: 1.1, contrast: 1.05,
      shadows: [-0.01, 0.01, 0.02], highlights: [0.0, 0.01, 0.02], fade: 0.0
    },
    {
      id: 'heukbaek', name: '흑백 400', desc: '클래식 모노크롬', iso: 'ISO 400', mono: true,
      monoW: [0.36, 0.5, 0.14],
      swatch: ['#f0f0ee', '#8a8a88', '#1c1c1c'],
      curve: [[0, 0.02], [0.25, 0.21], [0.5, 0.52], [0.75, 0.83], [1, 0.98]],
      matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      sat: 1, contrast: 1.12,
      shadows: [-0.005, 0.0, 0.01], highlights: [0.015, 0.01, 0.0], fade: 0.02
    },
    {
      id: 'keurim', name: '크림 50', desc: '파스텔 밀크', iso: 'ISO 50',
      swatch: ['#fdeee0', '#f2c9b8', '#c99b8e'],
      curve: [[0, 0.09], [0.25, 0.33], [0.5, 0.58], [0.75, 0.80], [1, 0.94]],
      matrix: [1.04, 0.01, 0.01, 0.01, 1.0, 0.01, 0.01, 0.01, 0.98],
      sat: 0.78, contrast: 0.94,
      shadows: [0.03, 0.015, 0.02], highlights: [0.03, 0.015, 0.0], fade: 0.05
    },
    {
      id: 'binteji', name: '빈티지 98', desc: '페이드 빈티지', iso: 'ISO 98',
      swatch: ['#e3d9b4', '#a8926a', '#5d4c4e'],
      curve: [[0, 0.08], [0.25, 0.30], [0.5, 0.53], [0.75, 0.74], [1, 0.88]],
      matrix: [1.02, 0.03, -0.02, 0.02, 1.02, -0.03, -0.02, 0.02, 0.86],
      sat: 0.8, contrast: 0.98,
      shadows: [0.03, 0.025, 0.0], highlights: [0.02, 0.02, -0.05], fade: 0.06
    },
    {
      id: 'kape', name: '카페 200', desc: '카페 텅스텐 무드', iso: 'ISO 200',
      swatch: ['#e8b98a', '#b5713e', '#4a2f26'],
      curve: [[0, 0.02], [0.25, 0.22], [0.5, 0.50], [0.75, 0.78], [1, 0.94]],
      matrix: [1.10, 0.02, -0.03, 0.02, 0.99, 0.0, -0.04, 0.01, 0.84],
      sat: 0.95, contrast: 1.06,
      shadows: [0.025, 0.005, 0.01], highlights: [0.05, 0.02, -0.05], fade: 0.02
    },
    {
      id: 'dalbit', name: '달빛 800', desc: '문라이트 나이트', iso: 'ISO 800',
      swatch: ['#b6a6e0', '#5a4d94', '#191a33'],
      curve: [[0, 0.015], [0.25, 0.20], [0.5, 0.47], [0.75, 0.74], [1, 0.90]],
      matrix: [0.88, 0.02, 0.04, 0.0, 0.97, 0.03, 0.04, 0.03, 1.10],
      sat: 0.8, contrast: 1.12,
      shadows: [0.01, 0.015, 0.055], highlights: [0.005, 0.01, 0.03], fade: 0.03
    },
    {
      id: 'pilreum', name: '필름 24', desc: '시네마 틸 오렌지', iso: 'ISO 240',
      swatch: ['#f0b27a', '#3e7f86', '#15262e'],
      curve: [[0, 0.04], [0.25, 0.24], [0.5, 0.5], [0.75, 0.76], [1, 0.95]],
      matrix: [1.05, 0.01, -0.02, -0.01, 1.0, 0.01, -0.02, 0.03, 0.98],
      sat: 1.02, contrast: 1.1,
      shadows: [-0.01, 0.025, 0.045], highlights: [0.055, 0.02, -0.05], fade: 0.025
    },
    {
      id: 'none', name: '무필터', desc: '원본 그대로', iso: '',
      swatch: ['#cfcfd4', '#8d8d95', '#3b3b42'],
      curve: [[0, 0], [0.25, 0.25], [0.5, 0.5], [0.75, 0.75], [1, 1]],
      matrix: [1, 0, 0, 0, 1, 0, 0, 0, 1],
      sat: 1, contrast: 1,
      shadows: [0, 0, 0], highlights: [0, 0, 0], fade: 0
    }
  ];

  var BY_ID = {};
  PRESETS.forEach(function (p) { BY_ID[p.id] = p; });

  var ASPECTS = {
    '3:4': [3, 4],
    '4:3': [4, 3],
    '1:1': [1, 1],
    '9:16': [9, 16]
  };

  var QUALITIES = {
    original: { label: '원본 화질', hint: '최대 해상도 그대로', maxSide: 8192 },
    light: { label: '가볍게', hint: '긴 변 2048px', maxSide: 2048 },
    oldphone: { label: '올드폰 질감', hint: '긴 변 1280px', maxSide: 1280 }
  };

  var DEFAULT_RECIPE = {
    presetId: 'pogeun',
    strength: 50,
    grain: 20,
    vignette: 15,
    exposure: 0,
    temp: 0,
    glow: 15,
    quality: 'original',
    jpgQuality: 0.94,
    aspect: '3:4',
    grid: false,
    silent: true,
    timer: 0
  };

  global.DAMDA = {
    PRESETS: PRESETS,
    BY_ID: BY_ID,
    ASPECTS: ASPECTS,
    QUALITIES: QUALITIES,
    DEFAULT_RECIPE: DEFAULT_RECIPE
  };
})(typeof window !== 'undefined' ? window : globalThis);
