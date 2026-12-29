/* =====================================================================
   에이지 원더스 — 자체 제작 SVG 아이콘 세트 (외부 이미지·폰트 의존 없음)
   ===================================================================== */
(function () {
  'use strict';
  const AW = window.AW;

  const P = {
    /* 자원 */
    wood: '<rect x="3" y="8.5" width="15" height="7" rx="3.5" fill="#b07a3c"/><circle cx="15.5" cy="12" r="3.5" fill="#e7c08d"/><circle cx="15.5" cy="12" r="1.5" fill="none" stroke="#8a5a2b" stroke-width="1"/><rect x="6" y="5" width="14" height="6.2" rx="3.1" fill="#c98f4e" transform="rotate(-14 13 8)"/>',
    clay: '<rect x="2.5" y="6" width="9" height="5" rx="1.2" fill="#c1502e"/><rect x="12.5" y="6" width="9" height="5" rx="1.2" fill="#d8673f"/><rect x="7.5" y="12" width="9" height="5" rx="1.2" fill="#b84627"/><rect x="2.5" y="12" width="4" height="5" rx="1.2" fill="#d8673f"/><rect x="17.5" y="12" width="4" height="5" rx="1.2" fill="#c1502e"/>',
    stone: '<path d="M12 3.2 20.5 7.5v8.9L12 20.8 3.5 16.4V7.5L12 3.2z" fill="#c7ccd1"/><path d="M12 3.2 20.5 7.5 12 11.8 3.5 7.5 12 3.2z" fill="#e8ebee"/><path d="M12 11.8v9L3.5 16.4V7.5L12 11.8z" fill="#9da5ac"/>',
    ore: '<path d="M12 3 19 8l-1.6 9.2L12 21l-6.8-3.8L4 8l8-5z" fill="#5d6b78"/><path d="M12 3 19 8l-4.2 3.2L12 8.6 9.2 11.2 4 8l8-5z" fill="#93a6b5"/><path d="M12 8.6v12.4l5.4-4-1.6-5.8L12 8.6z" fill="#3f4b56"/>',
    glass: '<path d="M7 3.5h10l-1 2.2c2 1.6 3 3.6 3 6.3 0 4-2.6 6.8-6 7.7v-6.4c0-1.6 1.4-2.2 1.4-4.4 0-1.6-1-3-3.4-3.6L7 3.5z" fill="#8fd3e6"/><path d="M17 5.7c2 1.6 3 3.6 3 6.3 0 4-2.6 6.8-6 7.7v-1.4c2.6-.8 4.4-3.1 4.4-6.3 0-2.2-.8-3.8-2.2-5.1L17 5.7z" fill="#c9eef7"/>',
    papyrus: '<rect x="5" y="4" width="14" height="16" rx="2" fill="#d9c290"/><path d="M8 8h8M8 11.5h8M8 15h5" stroke="#8a6d3b" stroke-width="1.4" stroke-linecap="round"/><rect x="3.5" y="4" width="3" height="16" rx="1.5" fill="#b99a5f"/><rect x="17.5" y="4" width="3" height="16" rx="1.5" fill="#b99a5f"/>',
    cloth: '<path d="M4 7c3-2 5 2 8 0s5-2 8 0v10c-3 2-5-2-8 0s-5 2-8 0V7z" fill="#c95f7a"/><path d="M4 11c3-2 5 2 8 0s5-2 8 0" stroke="#f1c6d2" stroke-width="1.3" fill="none"/><path d="M4 14.5c3-2 5 2 8 0s5-2 8 0" stroke="#a8445e" stroke-width="1.1" fill="none"/>',
    /* 진행/점수 */
    coin: '<circle cx="12" cy="12" r="9" fill="#e2b33c"/><circle cx="12" cy="12" r="6.6" fill="none" stroke="#9c7016" stroke-width="1.3"/><path d="M12 8.4l1.1 2.4 2.6.3-2 1.8.6 2.6L12 14.2l-2.3 1.3.6-2.6-2-1.8 2.6-.3z" fill="#9c7016"/>',
    shield: '<path d="M12 2.6 20 5.6v6.2c0 4.6-3.3 8-8 9.6-4.7-1.6-8-5-8-9.6V5.6l8-3z" fill="#b23a2c"/><path d="M12 2.6 20 5.6v6.2c0 4.6-3.3 8-8 9.6V2.6z" fill="#d45643"/><path d="M12 6.5l4.2 1.6v4c0 2.6-1.8 4.7-4.2 5.7V6.5z" fill="#f0c08a" opacity=".85"/>',
    vp: '<circle cx="12" cy="12" r="9.2" fill="#f6e2a8" stroke="#b8892f" stroke-width="1.4"/><path d="M12 5.6l1.9 4 4.4.6-3.2 3 .8 4.4-3.9-2.1-3.9 2.1.8-4.4-3.2-3 4.4-.6z" fill="#c9971f"/>',
    /* 과학 */
    compass: '<circle cx="12" cy="12" r="8.8" fill="#e3eef2" stroke="#2f7d4f" stroke-width="1.6"/><path d="M15.8 8.2 13.4 13.4 8.2 15.8l2.4-5.2z" fill="#2f7d4f"/><circle cx="12" cy="12" r="1.2" fill="#f3fbf1"/>',
    tablet: '<rect x="4.5" y="3.5" width="15" height="17" rx="2.4" fill="#e8ddc0" stroke="#2f7d4f" stroke-width="1.6"/><path d="M8 8h8M8 11.5h8M8 15h5.5" stroke="#2f7d4f" stroke-width="1.5" stroke-linecap="round"/>',
    gear: '<g fill="#2f7d4f"><circle cx="12" cy="12" r="4.6"/><rect x="10.7" y="1.8" width="2.6" height="4.2" rx="1"/><rect x="10.7" y="18" width="2.6" height="4.2" rx="1"/><rect x="1.8" y="10.7" width="4.2" height="2.6" rx="1"/><rect x="18" y="10.7" width="4.2" height="2.6" rx="1"/><rect x="4.2" y="4.2" width="2.6" height="4.2" rx="1" transform="rotate(-45 5.5 6.3)"/><rect x="17.2" y="15.6" width="2.6" height="4.2" rx="1" transform="rotate(-45 18.5 17.7)"/><rect x="15.6" y="4.2" width="2.6" height="4.2" rx="1" transform="rotate(45 16.9 6.3)"/><rect x="4.2" y="15.6" width="2.6" height="4.2" rx="1" transform="rotate(45 5.5 17.7)"/></g><circle cx="12" cy="12" r="1.9" fill="#e3eef2"/>',
    /* 상태 */
    chain: '<path d="M10 14a4 4 0 0 1 0-5.6l2.2-2.2a4 4 0 0 1 5.6 5.6L16.4 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M14 10a4 4 0 0 1 0 5.6l-2.2 2.2a4 4 0 0 1-5.6-5.6L7.6 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    trade: '<path d="M4 8h13l-3.2-3.2M20 16H7l3.2 3.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    arrowLeft: '<path d="M19 12H5m5.5-5.5L5 12l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    arrowRight: '<path d="M5 12h14m-5.5-5.5L19 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15 9a4.6 4.6 0 0 1 0 6M17.6 6.6a8 8 0 0 1 0 10.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9.5l5 5m0-5l-5 5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
    /* 불가사의 문양 */
    pharos: '<path d="M9 20h6l-1-12h-4z" fill="currentColor" opacity=".9"/><path d="M8 8h8M11 4h2l1 4h-4z" stroke="currentColor" stroke-width="1.6" fill="currentColor"/><path d="M6 20h12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    gardens: '<path d="M4 20h16M6 20V9h3v11M15 20V9h3v11M9 20V5h6v15" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M9 8c1.5-1.4 2-2 3-2s1.5.6 3 2" stroke="currentColor" stroke-width="1.4" fill="none"/>',
    temple: '<path d="M3 9l9-5 9 5M5 9v9M9 9v9M15 9v9M19 9v9M3 20h18M4 18h16" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
    pyramid: '<path d="M2.5 20 12 4l9.5 16z" fill="currentColor"/><path d="M12 4v16M6 20l6-16M18 20 12 4" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>',
    mausoleum: '<path d="M4 20h16M6 20v-8h12v8M5 12l7-5 7 5M9 12v8M12 12v8M15 12v8" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round"/>',
    zeus: '<path d="M13 2 6 13h5l-1 9 8-12h-5z" fill="currentColor"/>',
    colossus: '<circle cx="12" cy="4.2" r="2.2" fill="currentColor"/><path d="M12 6.5v8M12 8l-5-3M12 8l5-3M12 14.5l-3 5.5M12 14.5l3 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
  };

  AW.icon = function (name, cls) {
    const inner = P[name] || '';
    const vb = (name === 'chain' || name === 'trade' || name === 'arrowLeft' || name === 'arrowRight' || name === 'sound' || name === 'mute' || name === 'pharos' || name === 'gardens' || name === 'temple' || name === 'mausoleum' || name === 'colossus' || name === 'zeus') ? '0 0 24 24' : '0 0 24 24';
    return '<svg class="ic ' + (cls || '') + '" viewBox="' + vb + '" aria-hidden="true" focusable="false">' + inner + '</svg>';
  };

  /* 카드 안 색상 문양(작은 심볼) — 카드 종류별 */
  AW.colorGlyph = function (color) {
    switch (color) {
      case 'brown': return '제';
      case 'grey': return '가';
      case 'blue': return '시';
      case 'yellow': return '상';
      case 'red': return '군';
      case 'green': return '과';
      case 'purple': return '길';
      default: return '';
    }
  };
})();
