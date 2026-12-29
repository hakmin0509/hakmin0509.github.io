/* =====================================================================
   하우스 플랜 3D — 집 위치·배치 분석 엔진 (js/analysis.js)
   모든 가중치·규칙은 js/data.js의 PAPERS(검증된 논문 9편)에 근거한다.
   ===================================================================== */
import { DIRS, DIR_LABEL, SEASONS, ROOF_TYPES } from './data.js';
import { buildGeometry, activeRooms, isOutdoor, roomLabel, roomArea, openingExterior, exteriorIntervals } from './geom.js';
import { ROOM_TYPES } from './data.js';

const RAD = Math.PI / 180;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PLAN_AZ = { N: 0, E: 90, S: 180, W: 270 };

export function angDiff(a, b) {
  let d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
}

/* 태양 위치: 위도 lat, 적위 decl, 태양시 hour(6~18) → 고도·방위(북=0, 시계방향) */
export function solarPosition(lat, decl, hour) {
  const phi = lat * RAD, del = decl * RAD;
  const H = 15 * (hour - 12) * RAD;
  const sinAlt = Math.sin(phi) * Math.sin(del) + Math.cos(phi) * Math.cos(del) * Math.cos(H);
  const alt = Math.asin(clamp(sinAlt, -1, 1)) / RAD;
  const den = Math.cos(H) * Math.sin(phi) - Math.tan(del) * Math.cos(phi);
  let az = Math.atan2(Math.sin(H), den) / RAD + 180;
  az = ((az % 360) + 360) % 360;
  return { alt, az };
}

export function seasonStats(lat, decl) {
  const noonAlt = 90 - Math.abs(lat - decl);
  const phi = lat * RAD, del = decl * RAD;
  let cosH0 = -Math.tan(phi) * Math.tan(del);
  let dayLen, sunrise, sunset;
  if (cosH0 <= -1) { dayLen = 24; sunrise = 0; sunset = 24; }
  else if (cosH0 >= 1) { dayLen = 0; sunrise = 12; sunset = 12; }
  else {
    const H0 = Math.acos(cosH0) / RAD;
    dayLen = 2 * H0 / 15;
    sunrise = 12 - dayLen / 2;
    sunset = 12 + dayLen / 2;
  }
  return { noonAlt, dayLen, sunrise, sunset };
}

/* 방위(정면 기준) 보정 계수: 남향 1.0 → 동/서 0.40 → 북 0.25 (Andersson 1985) */
export function orientFactor(deltaFromSouth) {
  const d = deltaFromSouth;
  if (d <= 90) return 0.40 + 0.60 * Math.cos(d * RAD);
  return 0.40 - 0.15 * Math.min(1, (d - 90) / 90);
}

/* 평면 방위 → 실제 방위(정면 bearing 회전 반영) */
export function realAzimuth(planDir, bearing) {
  return ((PLAN_AZ[planDir] + bearing - 180) % 360 + 360) % 360;
}
export function azimuthToDir(az) {
  if (az < 45 || az >= 315) return 'N';
  if (az < 135) return 'E';
  if (az < 225) return 'S';
  return 'W';
}

export function analyze(state) {
  const bld = state.building;
  const g = buildGeometry(state);
  const bearing = ((bld.bearing % 360) + 360) % 360;
  const lat = bld.lat || 37.57;

  /* ---- 실제 방위별 창면적·벽면적 ---- */
  const realWin = { N: 0, E: 0, S: 0, W: 0 };
  const realWall = { N: 0, E: 0, S: 0, W: 0 };
  const realOpenDir = { N: 0, E: 0, S: 0, W: 0 };
  for (const pd of DIRS) {
    const rd = azimuthToDir(realAzimuth(pd, bearing));
    realWin[rd] += g.windowAreaByDir[pd];
    realWall[rd] += g.wallAreaByDir[pd];
    realOpenDir[rd] += g.openingCountByDir[pd];
  }
  const wwrByDir = {};
  for (const d of DIRS) wwrByDir[d] = realWall[d] > 0.01 ? realWin[d] / realWall[d] : 0;
  const totalWWR = g.totalWallArea > 0 ? g.totalWindowArea / g.totalWallArea : 0;

  /* ---- 1) 방위 일조 점수 (40) ---- */
  const dOrient = angDiff(bearing, 180);
  const fOrient = orientFactor(dOrient);
  let fWin = 0;
  if (g.totalWindowArea > 0.01) {
    let acc = 0;
    for (const pd of DIRS) {
      const az = realAzimuth(pd, bearing);
      acc += g.windowAreaByDir[pd] * orientFactor(angDiff(az, 180));
    }
    fWin = acc / g.totalWindowArea;
  } else fWin = 0.5;
  const solarScore = 40 * (0.45 * fOrient + 0.55 * fWin);

  /* ---- 2) 맞통풍 지수 (25) ---- */
  const hasN = realOpenDir.N > 0, hasE = realOpenDir.E > 0, hasS = realOpenDir.S > 0, hasW = realOpenDir.W > 0;
  const pairs = (hasN && hasS ? 1 : 0) + (hasE && hasW ? 1 : 0);
  const dirCount = [hasN, hasE, hasS, hasW].filter(Boolean).length;
  let ventBase = pairs === 2 ? 100 : pairs === 1 ? 70 : dirCount >= 2 ? 45 : dirCount === 1 ? 20 : 0;
  const openingRatio = g.floorArea > 0 ? (g.totalWindowArea + g.doorCount * 1.9 * 0.5) / g.floorArea : 0;
  let ventIndex = ventBase > 0 ? Math.min(100, ventBase + Math.min(10, Math.round(openingRatio * 250))) : 0;
  const ventScore = 25 * (ventIndex / 100);
  const ventLabel = pairs === 2 ? '맞통풍 2축 (최상)' : pairs === 1 ? '맞통풍 1축' : dirCount >= 2 ? '두 면 창(약한 통풍)' : dirCount === 1 ? '단면 환기' : '창 없음';

  /* ---- 3) 창호비(WWR) 점수 (20) ---- */
  let wwrScore;
  if (totalWWR >= 0.15 && totalWWR <= 0.25) wwrScore = 20;
  else if ((totalWWR >= 0.10 && totalWWR < 0.15) || (totalWWR > 0.25 && totalWWR <= 0.30)) wwrScore = 16;
  else if ((totalWWR >= 0.06 && totalWWR < 0.10) || (totalWWR > 0.30 && totalWWR <= 0.38)) wwrScore = 11;
  else wwrScore = 6;
  if (wwrByDir.W > 0.25) wwrScore -= 4;   // Yang 2015: 동·서향 WWR 증가 시 총에너지 ↑ 뚜렷
  if (wwrByDir.N > 0.20) wwrScore -= 3;   // 북향 겨울 열손실
  if (wwrByDir.E > 0.30) wwrScore -= 2;
  if (wwrByDir.S < 0.08 && totalWWR < 0.14) wwrScore -= 2; // 남향 창 부족
  wwrScore = clamp(wwrScore, 0, 20);

  /* ---- 4) 대지·배치 점수 (15) ---- */
  let siteScore = 15;
  const sitePens = [];
  if (g.aspect > 2.5) { siteScore -= 2; sitePens.push('종횡비 ' + g.aspect.toFixed(1) + ' — 장방형 매스는 방위 민감'); }
  else if (g.aspect > 2.0) { siteScore -= 1; sitePens.push('종횡비 ' + g.aspect.toFixed(1) + ' — 다소 긴 매스'); }
  if (g.fillRatio < 0.80) { siteScore -= 4; sitePens.push('ㄱ자/비볼록 매스 — 날개 간 자기 차양'); }
  else if (g.fillRatio < 0.90) { siteScore -= 1; sitePens.push('약간의 요철 매스'); }
  if (g.compactness < 0.62) { siteScore -= 1; sitePens.push('외피 컴팩트니스 낮음'); }
  if (g.roof === 'flat') { siteScore -= 1; sitePens.push('평지붕 — 여름 일사·단열 부담'); }
  siteScore = clamp(Math.round(siteScore), 4, 15);

  const total = Math.round(solarScore + ventScore + wwrScore + siteScore);
  let grade, gradeLabel;
  if (total >= 90) { grade = 'A'; gradeLabel = '우수'; }
  else if (total >= 78) { grade = 'B'; gradeLabel = '양호'; }
  else if (total >= 65) { grade = 'C'; gradeLabel = '보통'; }
  else { grade = 'D'; gradeLabel = '개선 권장'; }

  /* ---- 계절별 태양고도 ---- */
  const seasons = ['summer', 'equinox', 'winter'].map(k => {
    const st = seasonStats(lat, SEASONS[k].decl);
    return { key: k, label: SEASONS[k].label, decl: SEASONS[k].decl, ...st };
  });

  /* ---- 경고 ---- */
  const warnings = [];
  if (totalWWR > 0.35) warnings.push({ level: 'warn', title: '창호비 과다', text: `전체 WWR ${(totalWWR * 100).toFixed(1)}% — 여름 과열·겨울 열손실 위험. 15~25% 권장 (Fernandez-Antolin 2019; Liu 2021).` });
  if (totalWWR < 0.10) warnings.push({ level: 'warn', title: '채광 부족', text: `전체 WWR ${(totalWWR * 100).toFixed(1)}% — 15~25% 권장 (Liu 2021).` });
  if (wwrByDir.W > 0.25) warnings.push({ level: 'warn', title: '서향 창 과다 — 여름 오후 과열', text: `서향 WWR ${(wwrByDir.W * 100).toFixed(1)}% — 저각의 오후 일사로 냉방부하가 크게 증가 (Yang 2015: 동·서향 창에서 WWR 증가 영향 뚜렷). 차양·루버 검토.` });
  if (wwrByDir.E > 0.30) warnings.push({ level: 'caution', title: '동향 창 과다', text: `동향 WWR ${(wwrByDir.E * 100).toFixed(1)}% — 아침 저각 일사 차단을 위한 차양 검토 (Yang 2015).` });
  if (wwrByDir.N > 0.20) warnings.push({ level: 'caution', title: '북향 창 과다 — 겨울 열손실', text: `북향 WWR ${(wwrByDir.N * 100).toFixed(1)}% — 겨울 철 직사일사 없음. 북향 창 축소·고단열 유리 권장.` });
  if (wwrByDir.S < 0.08) warnings.push({ level: 'caution', title: '남향 창 부족', text: `남향 WWR ${(wwrByDir.S * 100).toFixed(1)}% — 겨울 태양열 획득이 적어 난방 부하↑ (Andersson 1985).` });
  if (dOrient > 60) warnings.push({ level: dOrient > 105 ? 'warn' : 'caution', title: '주 방향이 남향에서 벗어남', text: `정면 방위 ${Math.round(bearing)}° (남향 대비 ${Math.round(dOrient)}° 이탈) — 남향 대비 동·서향은 총부하 10~70%↑, 북향은 5~20%↑ 가능 (Andersson 1985; Vasaturo 2018: 방위별 냉방 −31%~+22%).` });
  if (pairs === 0) warnings.push({ level: dirCount <= 1 ? 'warn' : 'caution', title: '맞통풍 불가', text: dirCount <= 1 ? '창이 한 면에만 있어 단면 환기만 가능 — 깊은 공간은 환기량 부족 (Zhong 2022).' : '대향하는 두 외벽에 창이 없어 맞통풍이 어렵습니다 (Zhong 2022).' });
  if (g.fillRatio < 0.80) warnings.push({ level: 'caution', title: 'ㄱ자형 자기 차양', text: `최상층 충전율 ${(g.fillRatio * 100).toFixed(0)}% — 날개가 서로의 일사를 가립니다. 마당 깊이·날개 각도 검토, 열 간격은 무차양 최소 간격의 85% 이상 (Hachem-Vermette 2013).` });
  if (g.aspect > 2.2) warnings.push({ level: 'caution', title: '긴 장방형 매스', text: `종횡비 ${g.aspect.toFixed(1)} — 선형 건물은 방위 최적화 효과/민감도가 큼 (Benincá 2023: 선형 최대 22% vs H형 4% 감소).` });
  if (!warnings.length) warnings.push({ level: 'ok', title: '균형 양호', text: '방위·창호비·맞통풍·매스 형상에서 뚜렷한 위험 신호가 없습니다.' });

  /* ---- 개선 추천 ---- */
  const recs = [];
  if (dOrient > 15) recs.push({ title: '정면 방위 조정', text: `현재 정면 ${Math.round(bearing)}° → 남향(180°)에 가깝게 ${dOrient > 90 ? '회전' : '미세 조정'}하면 겨울 일사·여름 차양에 유리합니다 (Andersson 1985; Fernandez-Antolin 2019: 전 기후대 N-S 향 최적).` });
  if (wwrByDir.W > 0.25) recs.push({ title: '서향 차양', text: '서향 창을 줄이거나 오버행·수직 루버·로우E 유리로 오후 저각 일사를 차단하세요 (Yang 2015; Vasaturo 2018: 차양+단열 조합으로 냉난방 11~15%↓).' });
  if (pairs === 0) recs.push({ title: '맞통풍 창 배치', text: '대향하는 두 외벽(남-북 또는 동-서)에 창을 배치하거나, 같은 면이면 창 2개를 간격을 멀리 두세요 (Zhong 2022: 맞통풍 > 단면 환기, 창 간격이 멀수록 유리).' });
  if (g.fillRatio < 0.80) recs.push({ title: 'ㄱ자 마당 간격', text: '마당 폭과 이웃 건물/열 간격이 차양 없는 최소 간격의 85% 이상이 되도록 배치하세요 (Hachem-Vermette 2013).' });

  /* 방별 배치 추천 */
  const rooms = activeRooms(state);
  const openings = state.openings || [];
  const kindOf = (t) => (['living', 'family'].includes(t) ? 'living'
    : ['master', 'bedroom'].includes(t) ? 'bedroom'
    : t === 'kitchen' ? 'kitchen'
    : ['bath', 'entry', 'hall', 'stairs', 'utility'].includes(t) ? 'service'
    : t === 'balcony' || t === 'terrace' ? 'balcony' : 'other');
  const rank = { living: 0, bedroom: 1, kitchen: 2, balcony: 3, service: 4, other: 5 };
  const roomDirCache = new Map();
  for (const room of rooms) {
    if (isOutdoor(room)) continue;
    const dirs = new Set();
    for (const op of openings) {
      if (op.room !== room.id) continue;
      if (!openingExterior(room, op, rooms).exterior) continue;
      dirs.add(azimuthToDir(realAzimuth(op.dir, bearing)));
    }
    roomDirCache.set(room.id, dirs);
  }
  const sorted = rooms.filter(r => !isOutdoor(r) && (roomDirCache.get(r.id) || new Set()).size > 0)
    .sort((a, b) => rank[kindOf(a.type)] - rank[kindOf(b.type)]);
  const seenKinds = new Set();
  for (const room of sorted) {
    if (recs.length >= 9) break;
    const kind = kindOf(room.type);
    if (seenKinds.has(kind) && kind !== 'living') continue;
    const dirs = [...roomDirCache.get(room.id)];
    const dTxt = dirs.map(d => DIR_LABEL[d] + '향').join('·');
    let text = '';
    if (kind === 'living') {
      if (dirs.includes('S')) text = `${roomLabel(room)} 남향(${dTxt}) — 최적. 여름 과열은 처마·차양으로 차단하세요.`;
      else if (dirs.includes('W')) text = `${roomLabel(room)} 서향(${dTxt}) — 오후 과열 주의: 차양·로우E 유리, 창 면적 축소 검토.`;
      else if (dirs.includes('E')) text = `${roomLabel(room)} 동향(${dTxt}) — 아침 채광 유리, 남향 창을 더하면 겨울 일사 보완.`;
      else text = `${roomLabel(room)} 북향(${dTxt}) — 직사일사 약함: 남향 배치로 옮기거나 창을 키우세요.`;
    } else if (kind === 'bedroom') {
      if (dirs.includes('S') || dirs.includes('E') || dirs.includes('W')) text = `${roomLabel(room)} ${dTxt} — 침실은 남·동향이 무난, 서향은 오후 더위 주의.`;
      else text = `${roomLabel(room)} 북향(${dTxt}) — 수면 공간으로 냉랭: 남향·동향 배치 권장.`;
    } else if (kind === 'kitchen') {
      if (dirs.includes('W')) text = `${roomLabel(room)} 서향(${dTxt}) — 오후 열 부담: 차양 또는 동·북향 배치 권장.`;
      else text = `${roomLabel(room)} ${dTxt} — 동향 아침 일사·북향 조합이 무난합니다.`;
    } else if (kind === 'service') {
      if (dirs.includes('S')) text = `${roomLabel(room)} 남향(${dTxt}) — 남향 창을 거실·침실에 양보하고 북·서향 배치 권장.`;
      else text = `${roomLabel(room)} ${dTxt} — 욕실·현관·계단은 북향·서향 배치가 남향을 아껴 유리합니다.`;
    } else if (kind === 'balcony') {
      text = `${roomLabel(room)} ${dTxt} — 남향 발코니는 겨울 온실 버퍼존으로 유리, 여름에는 환기 가능한 창호로.`;
    } else {
      text = `${roomLabel(room)} ${dTxt} — 용도에 맞게 창밝기·차양을 조정하세요.`;
    }
    recs.push({ title: roomLabel(room) + ' 배치', text });
    seenKinds.add(kind);
  }

  return {
    total, grade, gradeLabel,
    parts: {
      solar: { score: solarScore, max: 40 },
      vent: { score: ventScore, max: 25 },
      wwr: { score: wwrScore, max: 20 },
      site: { score: siteScore, max: 15 }
    },
    bearing, lat, dOrient,
    totalWWR, wwrByDir, realWin, realWall, realOpenDir,
    vent: { index: ventIndex, pairs, dirCount, label: ventLabel, openingRatio },
    site: { ...g, sitePens },
    seasons, warnings, recs,
    geom: g
  };
}
