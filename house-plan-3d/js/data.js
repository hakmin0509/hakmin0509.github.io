/* =====================================================================
   하우스 플랜 3D — 데이터 (js/data.js)
   · 방 유형 · 프리셋 · 지역 위도 · 검증된 논문 9편 · GitHub 오픈소스 6선
   ※ 논문/저장소 수치는 2026-12-30 KST에 OpenAlex·Crossref·gh API로 직접 확인한 값만 수록.
   ===================================================================== */

export const APP = {
  name: '하우스 플랜 3D',
  version: '1.0.0',
  storageKey: 'house_plan_3d_v1',
  verifiedAt: '2026-12-30'
};

/* 방 유형: color=평면 채움색, accent=테두리 */
export const ROOM_TYPES = {
  living:  { label: '거실',        color: '#F0E2C4', accent: '#9C7B4A' },
  master:  { label: '안방',        color: '#EAD7B7', accent: '#9C7B4A' },
  bedroom: { label: '침실',        color: '#EEE1C9', accent: '#9C7B4A' },
  kitchen: { label: '주방/식당',   color: '#F3E6CB', accent: '#9C7B4A' },
  bath:    { label: '욕실',        color: '#D8E3E8', accent: '#5C7E8E' },
  entry:   { label: '현관',        color: '#E4D8C4', accent: '#8A7356' },
  hall:    { label: '복도',        color: '#EEE7D9', accent: '#8A7356' },
  stairs:  { label: '계단실',      color: '#E1D7C5', accent: '#8A7356' },
  utility: { label: '다용도실',    color: '#DDD7C9', accent: '#8A7356' },
  study:   { label: '서재',        color: '#E6E0D0', accent: '#9C7B4A' },
  family:  { label: '가족실',      color: '#F0E3CB', accent: '#9C7B4A' },
  balcony: { label: '발코니',      color: '#D7E1D3', accent: '#5F7D63' },
  terrace: { label: '테라스',      color: '#D3DECC', accent: '#5F7D63' },
  yard:    { label: '마당/테라스', color: '#CDD9BF', accent: '#5F7D63', outdoor: true }
};

export const ROOM_PALETTE = ['living', 'master', 'bedroom', 'kitchen', 'bath', 'entry', 'hall', 'study', 'utility', 'balcony'];

export const ROOF_TYPES = {
  gable: { label: '박공지붕(맞배)', pitch: 0.35, rise: 0.35 },
  hip:   { label: '우진각지붕',     pitch: 0.32, rise: 0.32 },
  shed:  { label: '외쪽지붕',       pitch: 0.22, rise: 0.22 },
  flat:  { label: '평지붕',         pitch: 0.02, rise: 0.02 }
};

export const DIR_ORDER = ['N', 'E', 'S', 'W'];
export const DIRS = DIR_ORDER;
export const DIR_LABEL = { N: '북', E: '동', S: '남', W: '서' };
export const DIR_LABEL_LONG = { N: '북향', E: '동향', S: '남향', W: '서향' };
/* 부호: N=위(-z), E=+x, S=아래(+z), W=-x */

export const CITIES = [
  { id: 'seoul',  name: '서울',      lat: 37.57 },
  { id: 'gyeonggi', name: '경기(수원)', lat: 37.26 },
  { id: 'daejeon', name: '대전',     lat: 36.35 },
  { id: 'daegu',  name: '대구',      lat: 35.87 },
  { id: 'gwangju', name: '광주',     lat: 35.16 },
  { id: 'busan',  name: '부산',      lat: 35.18 },
  { id: 'jeju',   name: '제주',      lat: 33.50 }
];

export const SEASONS = {
  summer:  { label: '하지',   decl: 23.44,  desc: '연중 해가 가장 높음' },
  equinox: { label: '춘추분', decl: 0,      desc: '낮과 밤이 같음' },
  winter:  { label: '동지',   decl: -23.44, desc: '연중 해가 가장 낮음' }
};

export const GRID = 0.3;   // 건축 모듈(m) — 스냅 단위
export const MIN_ROOM = 1.2;

/* =====================================================================
   방·창호 생성 헬퍼 (프리셋 정의용)
   ===================================================================== */
let _uid = 0;
const rid = (p) => `${p}${++_uid}`;
const R = (type, name, x, y, w, h, floor = 0) => ({ id: rid('r'), type, name, x, y, w, h, floor });
const W = (room, dir, pos, width, sill = 0.9, height = 1.2) => ({ id: rid('o'), room: room.id, dir, pos, width, type: 'window', sill, height });
const D = (room, dir, pos, width, height = 2.1) => ({ id: rid('o'), room: room.id, dir, pos, width, type: 'door', sill: 0, height });

/* =====================================================================
   한국형 프리셋 3종
   ===================================================================== */
export function buildPresets() {
  _uid = 0;
  const out = [];

  /* ---------- 1) 24평 소형 단독주택 (1층, 8.7 × 9.0 = 78.3㎡ ≈ 23.7평) ---------- */
  {
    const entry = R('entry', '현관', 0, 0, 1.8, 2.7);
    const bath = R('bath', '욕실', 1.8, 0, 1.5, 2.7);
    const kitchen = R('kitchen', '주방/식당', 3.3, 0, 5.4, 3.6);
    const hall = R('hall', '복도', 0, 2.7, 3.3, 0.9);
    const master = R('master', '안방', 0, 3.6, 3.3, 5.4);
    const living = R('living', '거실', 3.3, 3.6, 5.4, 3.9);
    const balcony = R('balcony', '발코니', 3.3, 7.5, 5.4, 1.5);
    out.push({
      id: 'p24',
      name: '24평 소형 단독주택',
      desc: '남향 거실·안방 + 남향 발코니. 1층 78.3㎡(23.7평), 박공지붕, 층고 2.4m.',
      building: { floors: 1, roof: 'gable', floorH: 2.4, bearing: 180, city: 'seoul', lat: 37.57, siteArea: 200, title: '24평 소형 단독주택' },
      rooms: [entry, bath, kitchen, hall, master, living, balcony],
      openings: [
        D(entry, 'N', 0.45, 0.9, 2.1),
        W(bath, 'N', 0.45, 0.6, 1.5, 0.6),
        W(kitchen, 'E', 0.9, 1.5, 0.9, 1.2),
        W(kitchen, 'N', 1.5, 1.2, 1.2, 0.9),
        W(hall, 'W', 0.15, 0.6, 1.2, 0.9),
        W(master, 'S', 0.75, 1.8, 0.9, 1.2),
        W(master, 'W', 1.5, 1.2, 0.9, 1.2),
        D(living, 'S', 1.05, 2.1, 2.1),
        W(living, 'E', 1.2, 1.2, 0.9, 1.2),
        W(balcony, 'S', 0.6, 3.0, 0.3, 1.8),
        W(balcony, 'E', 0.3, 0.9, 0.9, 1.2)
      ]
    });
  }

  /* ---------- 2) 32평 ㄱ자 마당주택 (1층, 실내 106.7㎡ ≈ 32.3평 + 마당 37.3㎡) ---------- */
  {
    const entry = R('entry', '현관', 0, 0, 2.1, 3.0);
    const bath = R('bath', '욕실', 2.1, 0, 2.1, 3.0);
    const util = R('utility', '다용도실', 4.2, 0, 2.4, 3.0);
    const master = R('master', '안방', 0, 3.0, 3.6, 4.5);
    const kitchen = R('kitchen', '주방/식당', 3.6, 3.0, 3.0, 4.5);
    const living = R('living', '거실', 0, 7.5, 4.2, 4.5);
    const small = R('bedroom', '작은방', 4.2, 7.5, 2.4, 4.5);
    const study = R('study', '서재', 6.6, 6.9, 3.0, 5.1);
    const guest = R('bedroom', '손님방', 9.6, 6.9, 2.4, 5.1);
    const yard = R('yard', '마당/테라스', 6.6, 0, 5.4, 6.9);
    out.push({
      id: 'p32',
      name: '32평 ㄱ자 마당주택',
      desc: 'ㄱ자 매스로 마당(37.3㎡)을 품은 남향 배치. 실내 106.7㎡(32.3평), 우진각지붕, 층고 2.4m.',
      building: { floors: 1, roof: 'hip', floorH: 2.4, bearing: 180, city: 'daejeon', lat: 36.35, siteArea: 320, title: '32평 ㄱ자 마당주택' },
      rooms: [entry, bath, util, master, kitchen, living, small, study, guest, yard],
      openings: [
        D(entry, 'W', 0.9, 0.9, 2.1),
        W(bath, 'N', 0.6, 0.9, 1.5, 0.6),
        W(util, 'N', 0.6, 1.2, 1.2, 0.9),
        W(master, 'W', 1.5, 1.5, 0.9, 1.2),
        W(kitchen, 'E', 1.05, 2.4, 0.9, 1.2),
        W(living, 'S', 1.2, 2.4, 0.6, 1.5),
        W(living, 'W', 1.2, 1.2, 0.9, 1.2),
        W(small, 'S', 0.6, 1.2, 0.9, 1.2),
        W(study, 'N', 0.9, 1.2, 1.2, 0.9),
        W(study, 'S', 0.9, 1.2, 0.9, 1.2),
        W(guest, 'S', 0.6, 1.5, 0.9, 1.2),
        W(guest, 'E', 0.9, 1.2, 0.9, 1.2)
      ]
    });
  }

  /* ---------- 3) 38평 남향 패시브주택 (2층, 1층 65.5 + 2층 60.5 = 126.0㎡ ≈ 38.1평) ---------- */
  {
    const entry = R('entry', '현관', 0, 0, 1.8, 2.1, 0);
    const bath = R('bath', '욕실', 1.8, 0, 1.8, 2.1, 0);
    const kitchen = R('kitchen', '주방/식당', 3.6, 0, 4.8, 3.0, 0);
    const stairs = R('stairs', '계단실', 0, 2.1, 3.6, 0.9, 0);
    const living = R('living', '거실', 0, 3.0, 4.8, 4.8, 0);
    const master = R('master', '안방', 4.8, 3.0, 3.6, 3.0, 0);
    const balcony = R('balcony', '발코니', 4.8, 6.0, 3.6, 1.8, 0);
    const bd2 = R('bedroom', '침실2', 0, 0, 3.0, 3.3, 1);
    const bd3 = R('bedroom', '침실3', 3.0, 0, 2.4, 3.3, 1);
    const study = R('study', '서재', 5.4, 0, 3.0, 3.3, 1);
    const family = R('family', '가족실', 0, 3.3, 4.5, 3.9, 1);
    const bd4 = R('bedroom', '침실4', 4.5, 3.3, 3.9, 2.1, 1);
    const bbalc = R('balcony', '베란다', 4.5, 5.4, 3.9, 1.8, 1);
    out.push({
      id: 'p38',
      name: '38평 남향 패시브주택',
      desc: '2층 남향형 패시브 주택. 1층 65.5 + 2층 60.5 = 126.0㎡(38.1평), 박공지붕, 층고 2.7m.',
      building: { floors: 2, roof: 'gable', floorH: 2.7, bearing: 180, city: 'gyeonggi', lat: 37.26, siteArea: 260, title: '38평 남향 패시브주택' },
      rooms: [entry, bath, kitchen, stairs, living, master, balcony, bd2, bd3, study, family, bd4, bbalc],
      openings: [
        D(entry, 'N', 0.45, 0.9, 2.1),
        W(bath, 'N', 0.6, 0.6, 1.5, 0.6),
        W(kitchen, 'E', 1.2, 1.5, 0.9, 1.2),
        W(kitchen, 'N', 1.5, 1.2, 1.2, 0.9),
        W(living, 'S', 0.9, 3.0, 0.6, 1.8),
        W(living, 'W', 1.5, 1.5, 0.9, 1.2),
        W(master, 'S', 0.9, 1.8, 0.9, 1.2),
        W(balcony, 'S', 0.6, 2.4, 0.3, 1.8),
        W(bd2, 'W', 0.9, 1.5, 0.9, 1.2),
        W(bd2, 'N', 0.9, 1.2, 1.2, 0.9),
        W(bd3, 'N', 0.45, 1.5, 0.9, 1.2),
        W(study, 'E', 0.9, 1.2, 0.9, 1.2),
        W(study, 'N', 0.9, 1.0, 1.2, 0.9),
        W(family, 'S', 1.0, 1.8, 0.9, 1.2),
        W(family, 'W', 1.2, 1.2, 0.9, 1.2),
        W(bd4, 'E', 0.45, 1.2, 0.9, 1.2),
        W(bbalc, 'S', 0.75, 2.4, 0.3, 1.8)
      ]
    });
  }

  return out;
}

/* =====================================================================
   검증된 국외 논문 9편
   part: orient(방위·일조) / layout(배치·WWR·환기) / site(대지·패시브)
   ===================================================================== */
export const PAPERS = [
  {
    id: 'andersson1985', part: 'orient',
    authors: 'Andersson, B., Place, W., Kammerud, R., & Scofield, M. P.',
    year: 1985,
    title: 'The impact of building orientation on residential heating and cooling',
    journal: 'Energy and Buildings, 8(3), 205–224',
    doi: '10.1016/0378-7788(85)90005-2',
    url: 'https://doi.org/10.1016/0378-7788(85)90005-2',
    finding: '미국 25개 기후를 BLAST로 해석: 남향 대비 동/서향은 연간 총부하(난방+냉방)가 북부 10~20%, 습한 남동부 20~35%, 건조 남서부 30~70% 증가. 남향 대비 북향은 대부분 기후에서 5~20% 증가(고지대 25~45%)이고, 최남단 냉방 우위 기후에서만 최대 12% 감소. 서향은 냉방 피크가 가장 높음.',
    apply: '방위 일조 점수 — 남향 100% 기준, 동·서향 40%, 북향 25% 가중과 서향 냉방 페널티에 반영.'
  },
  {
    id: 'vasaturo2018', part: 'orient',
    authors: 'Vasaturo, R., van Hooff, T., Kalkman, I., & Blocken, B.',
    year: 2018,
    title: 'Impact of passive climate adaptation measures and building orientation on the energy demand of a detached lightweight semi-portable building',
    journal: 'Building Simulation, 11(6), 1163–1177',
    doi: '10.1007/s12273-018-0470-8',
    url: 'https://doi.org/10.1007/s12273-018-0470-8',
    finding: '네덜란드 현재·2050 기후 시뮬레이션: 외부 차양+외피 단열 강화 조합으로 8개 방위 평균 연간 냉난방 수요 11%(현재)·15%(2050) 감소. 8개 방위 평균 대비 단일 방위의 연간 냉방 수요 변동은 −31%~+22%(현재), −24%~+18%(2050). 방위 최적화만으로는 연간 총에너지 약 4%(현재)·3%(2050) 절감.',
    apply: '방위 편차별 냉방 민감도 경고와 “차양+단열” 개선 추천 문구에 반영.'
  },
  {
    id: 'beninca2023', part: 'orient',
    authors: 'Benincá, L., Crespo Sánchez, E., Passuello, A. C. B., Leitzke, R. K., et al.',
    year: 2023,
    title: 'Multi-objective optimization of the solar orientation of two residential multifamily buildings in south Brazil',
    journal: 'Energy and Buildings, 285, 112838',
    doi: '10.1016/j.enbuild.2023.112838',
    url: 'https://doi.org/10.1016/j.enbuild.2023.112838',
    finding: 'EnergyPlus + NSGA-II 8만 회 시뮬레이션(남브라질 Cfa): 방위 최적화로 총 수요 4%(H형)·22%(선형) 감소(단독 배치), 공동주택 배치에서는 2%·8%. 장방형(선형) 건물이 방위에 훨씬 민감.',
    apply: '장방형(종횡비 큰) 건물은 방위 이탈 감점을 가중하고 “선형 매스는 방위 민감도 큼” 조언에 반영.'
  },
  {
    id: 'fernandez2019', part: 'site',
    authors: 'Fernandez-Antolin, M.-M., del Río Campos, J. M., Costanzo, V., & Nocera, F.',
    year: 2019,
    title: 'Passive Design Strategies for Residential Buildings in Different Spanish Climate Zones',
    journal: 'Sustainability, 11(18), 4816',
    doi: '10.3390/su11184816',
    url: 'https://doi.org/10.3390/su11184816',
    finding: '스페인 5개 기후대 DesignBuilder 파라메트릭: 모든 기후대에서 남-북(N-S) 향이 최적, 형상계수 0.48 이하, 창호비(WWR) 20% 이하, 외벽 U값 0.35 W/m²K 이하가 패시브하우스 수준에 도달하는 조합. 더운 지역은 밝은 외벽색, 추운 지역은 어두운 색이 유리.',
    apply: 'WWR 적정 밴드(15~20% 중심, 25% 초과 감점)와 형상계수·외피 컴팩트니스 평가에 반영.'
  },
  {
    id: 'yang2015', part: 'layout',
    authors: 'Yang, Q., Liu, M., Shu, C., & Mmereki, D.',
    year: 2015,
    title: 'Impact Analysis of Window-Wall Ratio on Heating and Cooling Energy Consumption of Residential Buildings in Hot Summer and Cold Winter Zone in China',
    journal: 'Journal of Engineering, 2015, 538254',
    doi: '10.1155/2015/538254',
    url: 'https://doi.org/10.1155/2015/538254',
    finding: '중국 한난동하 지대 충칭·상하이·우한을 DeST로 해석: 창호비가 커질수록 연간 총에너지가 증가하며, 특히 동·서향 창에서 증가폭이 뚜렷. Low-E 유리가 중공(복층) 유리보다 효율적.',
    apply: '동·서향 WWR 가중 페널티와 “서향 창 과다 → 여름 오후 과열” 경고에 반영.'
  },
  {
    id: 'liu2021', part: 'layout',
    authors: 'Liu, H., Zhang, Z., Ma, X., & Lu, W.',
    year: 2021,
    title: 'Optimization Analysis of the Residential Window-to-Wall Ratio Based on Numerical Calculation of Energy Consumption in the Hot-Summer and Cold-Winter Zone of China',
    journal: 'Sustainability, 13(11), 6138',
    doi: '10.3390/su13116138',
    url: 'https://doi.org/10.3390/su13116138',
    finding: '단독·다세대·고층 주택 유형별로 WWR과 냉방·난방·연간 에너지의 상관식을 계산해 유형별 최적 WWR 설계 권고를 제시. 최적 WWR은 건물 유형과 계절에 따라 달라짐.',
    apply: '단독주택 기준 WWR 15~25% 적정 밴드, 과대(>35%)·과소(<10%) 경고에 반영.'
  },
  {
    id: 'zhong2022', part: 'layout',
    authors: 'Zhong, H.-Y., Sun, Y., Shang, J., Qian, F.-P., Zhao, F.-Y., Kikumoto, H., et al.',
    year: 2022,
    title: 'Single-sided natural ventilation in buildings: a critical literature review',
    journal: 'Building and Environment, 212, 108797',
    doi: '10.1016/j.buildenv.2022.108797',
    url: 'https://doi.org/10.1016/j.buildenv.2022.108797',
    finding: '맞통풍(CV: 서로 다른 2개 이상 외벽의 창)이 단면 환기(SSV)보다 환기량이 크고, SSV는 같은 외벽에서도 창 2개(SS2)가 1개(SS1)보다 유리하며 창 간격이 멀수록 촉진. 깊은 평면·큰 공간은 SSV만으로 부족해 기계환기 보완이 필요.',
    apply: '맞통풍 지수 — 대향 2축(N-S·E-W) 모두 창이 있으면 최고(100), 1축만 70, 서로 다른 2면 45, 단면만 20.'
  },
  {
    id: 'jiang2020', part: 'layout',
    authors: 'Jiang, Y., Wu, C., & Teng, M.',
    year: 2020,
    title: 'Impact of Residential Building Layouts on Microclimate in a High Temperature and High Humidity Region',
    journal: 'Sustainability, 12(3), 1046',
    doi: '10.3390/su12031046',
    url: 'https://doi.org/10.3390/su12031046',
    finding: '우한 ENVI-met 6개 배치: 평행 배치가 통풍 회랑을 만들어 풍속 약 +0.3 m/s, 주풍향과 정렬된 엇배치가 통풍을 더 촉진. 풍상측 건물이 고온 공기를 막아 기온을 약 1.0℃(평행)·1.4℃(폐쇄) 저감.',
    apply: '대지·배치 점수 — 주풍향(여름 남동·남, 겨울 북서)과 창 방향·맞통풍 축 정렬도, 환기 회랑 조언에 반영.'
  },
  {
    id: 'hachem2013', part: 'site',
    authors: 'Hachem-Vermette, C., Fazio, P., & Athienitis, A. K.',
    year: 2013,
    title: 'Solar optimized residential neighborhoods: Evaluation and design methodology',
    journal: 'Solar Energy, 95, 42–64',
    doi: '10.1016/j.solener.2013.06.002',
    url: 'https://doi.org/10.1016/j.solener.2013.06.002',
    finding: '북반구 중위도 2층 주택·단지 설계: 직사각형(볼록) 매스는 종횡비와 남향 대비 방위가 핵심, ㄱ자·ㄷ자(비볼록)는 날개 간 자기 차양(깊이비·날개 수·끼인 각)이 중요. 평행 열 배치에서는 열 간격을 “차양 없는 최소 간격”의 85% 이상으로 두도록 권장.',
    apply: 'ㄱ자형 자기 차양 감점과 “마당·열 간격은 무차양 최소 간격의 85% 이상” 배치 조언에 반영.'
  }
];

/* =====================================================================
   GitHub 오픈소스 프로그램 (2026-12-30 gh API 확인)
   ===================================================================== */
export const REPOS = [
  {
    name: 'furnishup/blueprint3d',
    url: 'https://github.com/furnishup/blueprint3d',
    stars: 2015, license: 'MIT', lang: 'TypeScript', pushed: '2021-01-20',
    kind: '브라우저 2D 평면 → 3D 인테리어 플래너(원조)',
    pros: '방·벽·가구 배치와 2D/3D 동기화 구조의 대표 참고작. Three.js 기반.',
    cons: '2015년 이후 개발 정체(마지막 푸시 2021). 입면도·단면도·방위/일조 분석 없음.'
  },
  {
    name: 'aalavandhaann/blueprint-js',
    url: 'https://github.com/aalavandhaann/blueprint-js',
    stars: 592, license: 'MIT', lang: 'JavaScript', pushed: '2026-11-11',
    kind: 'blueprint3d의 ES6 포팅판',
    pros: '의존성이 적고 순수 JS/ES6 모듈로 구조를 읽기 쉬움. 지속 갱신.',
    cons: '가구 3D 모델 별도 필요. 건축 도면(평면·입면·단면) 자동 생성은 없음.'
  },
  {
    name: 'cvdlab/react-planner',
    url: 'https://github.com/cvdlab/react-planner',
    stars: 1496, license: 'MIT', lang: 'JavaScript (React)', pushed: '2024-04-20',
    kind: 'React 컴포넌트 2D 평면 편집 → 3D 탐색',
    pros: '2D 편집 UX(드래그·스냅·카탈로그) 참고에 좋음. 문서·데모 충실.',
    cons: 'React/Redux/Immutable 의존. 입면·단면·일조 분석 기능 없음.'
  },
  {
    name: 'wy51ai/floorplan-3d',
    url: 'https://github.com/wy51ai/floorplan-3d',
    stars: 4332, license: 'MIT', lang: 'HTML/JS (단일 index.html)', pushed: '2026-10-02',
    kind: '중국식 2D 가구 배치 + Three.js 3D(일조 시간 슬라이더·1인칭 산책)',
    pros: '단일 index.html로 서버 없이 배포하는 구조와 3D 일조 시간 슬라이더가 참고됨.',
    cons: '실내 인테리어 중심 — 외관 입면·단면·대지 방위 분석 없음. 중국어 UI.'
  },
  {
    name: 'CodyMQ/threejs-3d-room-designer',
    url: 'https://github.com/CodyMQ/threejs-3d-room-designer',
    stars: 469, license: '표시 없음(재사용 주의)', lang: 'React + Three.js', pushed: '2024-03-20',
    kind: '방 플래너 + 제품 컨피규레이터',
    pros: '치수 변경(morph)·재질·스타일 변경 UX 참고.',
    cons: '라이선스가 명시되어 있지 않아 코드 재사용 불가. 정적 빌드 번들.'
  },
  {
    name: 'mrdoob/three.js',
    url: 'https://github.com/mrdoob/three.js',
    stars: 123343, license: 'MIT', lang: 'JavaScript', pushed: '2026-12-29',
    kind: 'WebGL 3D 라이브러리(본 앱의 3D 뷰에 사용)',
    pros: 'r160 로컬 벤더링 + OrbitControls. 태양광·그림자 시뮬레이션 구현에 충분.',
    cons: '설계 도면(치수·입면·단면) 기능은 없어 자체 SVG 생성기 필요.'
  }
];

export const REPO_NOTE = '참고: 데스크톱 오픈소스 Sweet Home 3D(GPL v2, SourceForge 배포)는 2D 평면+3D 뷰를 제공하지만 Java 데스크톱 앱이라 이번 웹앱에는 구조만 참고. 위 별(★)·라이선스·마지막 푸시는 2026-12-30 KST에 gh API로 직접 조회한 값입니다.';

export const DISCLAIMER = '※ 이 앱의 3도면·3D·위치 분석은 간이 예비 설계·교육용 시뮬레이션입니다. 실제 건축 인허가, 구조 안전, 에너지 성능의 확정은 건축사·구조기술사·에너지 평가 전문가의 설계로 대체할 수 없습니다.';
