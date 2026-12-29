/* =====================================================================
   에이지 원더스 (Age Wonders) — 데이터: 카드 · 불가사의 · 자원 · 규칙
   7원더스 기본판 규칙을 충실히 구현하되 명칭·설명·아이콘·디자인은 자체 제작.
   ===================================================================== */
window.AW = window.AW || {};

AW.RES = ['wood', 'stone', 'ore', 'clay', 'glass', 'papyrus', 'cloth'];
AW.RAW = ['wood', 'stone', 'ore', 'clay'];
AW.MANUF = ['glass', 'papyrus', 'cloth'];
AW.RESMETA = {
  wood:    { ko: '목재',   cat: 'raw',   short: '목' },
  stone:   { ko: '석재',   cat: 'raw',   short: '석' },
  ore:     { ko: '광석',   cat: 'raw',   short: '광' },
  clay:    { ko: '벽돌',   cat: 'raw',   short: '벽' },
  glass:   { ko: '유리',   cat: 'manuf', short: '유' },
  papyrus: { ko: '양피지', cat: 'manuf', short: '양' },
  cloth:   { ko: '직물',   cat: 'manuf', short: '직' }
};
AW.SCI = ['compass', 'tablet', 'gear'];
AW.SCIMETA = {
  compass: { ko: '나침반' },
  tablet:  { ko: '석판' },
  gear:    { ko: '톱니' }
};
AW.COLORS = {
  brown:  { ko: '기본 자원',  cls: 'brown' },
  grey:   { ko: '가공 자원',  cls: 'grey' },
  blue:   { ko: '시민 건물',  cls: 'blue' },
  yellow: { ko: '상업 건물',  cls: 'yellow' },
  red:    { ko: '군사 건물',  cls: 'red' },
  green:  { ko: '과학 건물',  cls: 'green' },
  purple: { ko: '길드',      cls: 'purple' }
};
AW.CNT_KO = { brown: '갈색', grey: '회색', blue: '파란색', yellow: '노란색', red: '빨간색', green: '초록색', purple: '보라색', wonder: '불가사의 단계' };

AW.CARDS = [
  {"id":"lumber_yard_i","en":"Lumber Yard","ko":"제재소","age":1,"color":"brown","cost":{},"at":[3,4],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"wood","n":1}}},
  {"id":"stone_pit_i","en":"Stone Pit","ko":"채석장","age":1,"color":"brown","cost":{},"at":[3,5],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"stone","n":1}}},
  {"id":"clay_pool_i","en":"Clay Pool","ko":"점토 웅덩이","age":1,"color":"brown","cost":{},"at":[3,5],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"clay","n":1}}},
  {"id":"ore_vein_i","en":"Ore Vein","ko":"광석 광산","age":1,"color":"brown","cost":{},"at":[3,4],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"ore","n":1}}},
  {"id":"tree_farm_i","en":"Tree Farm","ko":"수목 농장","age":1,"color":"brown","cost":{"coin":1},"at":[6],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"either","opts":["wood","clay"]}}},
  {"id":"excavation_i","en":"Excavation","ko":"발굴 현장","age":1,"color":"brown","cost":{"coin":1},"at":[4],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"either","opts":["stone","clay"]}}},
  {"id":"clay_pit_i","en":"Clay Pit","ko":"점토 채굴장","age":1,"color":"brown","cost":{"coin":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"either","opts":["clay","ore"]}}},
  {"id":"timber_yard_i","en":"Timber Yard","ko":"목재 야적장","age":1,"color":"brown","cost":{"coin":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"either","opts":["wood","stone"]}}},
  {"id":"forest_cave_i","en":"Forest Cave","ko":"숲속 동굴","age":1,"color":"brown","cost":{"coin":1},"at":[5],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"either","opts":["wood","ore"]}}},
  {"id":"mine_i","en":"Mine","ko":"광산","age":1,"color":"brown","cost":{"coin":1},"at":[6],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"either","opts":["ore","stone"]}}},
  {"id":"glassworks_i","en":"Glassworks","ko":"유리 공방","age":1,"color":"grey","cost":{},"at":[3,6],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"glass","n":1}}},
  {"id":"press_i","en":"Press","ko":"양피지 공방","age":1,"color":"grey","cost":{},"at":[3,6],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"papyrus","n":1}}},
  {"id":"loom_i","en":"Loom","ko":"직조 공방","age":1,"color":"grey","cost":{},"at":[3,6],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"cloth","n":1}}},
  {"id":"well_i","en":"Well","ko":"우물","age":1,"color":"blue","cost":{},"at":[4,7],"chainIn":null,"chainOut":["hammer"],"eff":{"vp":3}},
  {"id":"baths_i","en":"Baths","ko":"목욕탕","age":1,"color":"blue","cost":{"stone":1},"at":[3,7],"chainIn":null,"chainOut":["water_drop"],"eff":{"vp":3}},
  {"id":"altar_i","en":"Altar","ko":"제단","age":1,"color":"blue","cost":{},"at":[3,5],"chainIn":null,"chainOut":["star"],"eff":{"vp":3}},
  {"id":"theater_i","en":"Theater","ko":"극장","age":1,"color":"blue","cost":{},"at":[3,6],"chainIn":null,"chainOut":["mask"],"eff":{"vp":3}},
  {"id":"tavern_i","en":"Tavern","ko":"선술집","age":1,"color":"yellow","cost":{},"at":[4,5,7],"chainIn":null,"chainOut":[],"eff":{"coins":5}},
  {"id":"marketplace_i","en":"Marketplace","ko":"시장","age":1,"color":"yellow","cost":{},"at":[3,6],"chainIn":null,"chainOut":["camel"],"eff":{"trade":{"res":["glass","cloth","papyrus"],"dir":"both"}}},
  {"id":"west_trading_post_i","en":"West Trading Post","ko":"서쪽 교역소","age":1,"color":"yellow","cost":{},"at":[3,7],"chainIn":null,"chainOut":["trading_post_stall"],"eff":{"trade":{"res":["wood","stone","ore","clay"],"dir":"left"}}},
  {"id":"east_trading_post_i","en":"East Trading Post","ko":"동쪽 교역소","age":1,"color":"yellow","cost":{},"at":[3,7],"chainIn":null,"chainOut":["trading_post_stall"],"eff":{"trade":{"res":["wood","stone","ore","clay"],"dir":"right"}}},
  {"id":"stockade_i","en":"Stockade","ko":"방책","age":1,"color":"red","cost":{"wood":1},"at":[3,7],"chainIn":null,"chainOut":[],"eff":{"shields":1}},
  {"id":"barracks_i","en":"Barracks","ko":"병영","age":1,"color":"red","cost":{"ore":1},"at":[3,5],"chainIn":null,"chainOut":[],"eff":{"shields":1}},
  {"id":"guard_tower_i","en":"Guard Tower","ko":"망루","age":1,"color":"red","cost":{"clay":1},"at":[3,4],"chainIn":null,"chainOut":[],"eff":{"shields":1}},
  {"id":"apothecary_i","en":"Apothecary","ko":"약국","age":1,"color":"green","cost":{"cloth":1},"at":[3,5],"chainIn":null,"chainOut":["horseshoe","mortar_pestle"],"eff":{"sci":"compass"}},
  {"id":"workshop_i","en":"Workshop","ko":"작업장","age":1,"color":"green","cost":{"glass":1},"at":[3,7],"chainIn":null,"chainOut":["target","teapot"],"eff":{"sci":"gear"}},
  {"id":"scriptorium_i","en":"Scriptorium","ko":"필사실","age":1,"color":"green","cost":{"papyrus":1},"at":[3,4],"chainIn":null,"chainOut":["scales","open_book"],"eff":{"sci":"tablet"}},
  {"id":"sawmill_ii","en":"Sawmill","ko":"제재 공장","age":2,"color":"brown","cost":{"coin":1},"at":[3,4],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"wood","n":2}}},
  {"id":"quarry_ii","en":"Quarry","ko":"채석 공장","age":2,"color":"brown","cost":{"coin":1},"at":[3,4],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"stone","n":2}}},
  {"id":"brickyard_ii","en":"Brickyard","ko":"벽돌 공장","age":2,"color":"brown","cost":{"coin":1},"at":[3,4],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"clay","n":2}}},
  {"id":"foundry_ii","en":"Foundry","ko":"제련소","age":2,"color":"brown","cost":{"coin":1},"at":[3,4],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"ore","n":2}}},
  {"id":"glassworks_ii","en":"Glassworks","ko":"유리 공방","age":2,"color":"grey","cost":{},"at":[3,5],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"glass","n":1}}},
  {"id":"press_ii","en":"Press","ko":"양피지 공방","age":2,"color":"grey","cost":{},"at":[3,5],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"papyrus","n":1}}},
  {"id":"loom_ii","en":"Loom","ko":"직조 공방","age":2,"color":"grey","cost":{},"at":[3,5],"chainIn":null,"chainOut":[],"eff":{"produce":{"kind":"fixed","res":"cloth","n":1}}},
  {"id":"statue_ii","en":"Statue","ko":"조각상","age":2,"color":"blue","cost":{"wood":1,"ore":2},"at":[3,7],"chainIn":"hammer","chainOut":[],"eff":{"vp":4}},
  {"id":"aqueduct_ii","en":"Aqueduct","ko":"수로교","age":2,"color":"blue","cost":{"stone":3},"at":[3,7],"chainIn":"water_drop","chainOut":[],"eff":{"vp":5}},
  {"id":"temple_ii","en":"Temple","ko":"신전","age":2,"color":"blue","cost":{"wood":1,"clay":1,"glass":1},"at":[3,6],"chainIn":null,"chainOut":[],"eff":{"vp":4}},
  {"id":"courthouse_ii","en":"Courthouse","ko":"법원","age":2,"color":"blue","cost":{"clay":2,"cloth":1},"at":[3,5],"chainIn":"scales","chainOut":[],"eff":{"vp":4}},
  {"id":"caravansery_ii","en":"Caravansery","ko":"대상 숙소","age":2,"color":"yellow","cost":{"wood":2},"at":[3,5,6],"chainIn":"camel","chainOut":["lighthouse"],"eff":{"produce":{"kind":"wildRaw","opts":["wood","stone","ore","clay"]}}},
  {"id":"forum_ii","en":"Forum","ko":"포럼","age":2,"color":"yellow","cost":{"clay":2},"at":[3,6,7],"chainIn":"trading_post_stall","chainOut":["barrel"],"eff":{"produce":{"kind":"wildManuf","opts":["glass","papyrus","cloth"]}}},
  {"id":"vineyard_ii","en":"Vineyard","ko":"포도밭","age":2,"color":"yellow","cost":{},"at":[3,6],"chainIn":null,"chainOut":[],"eff":{"gain":{"count":"brown","scope":"all","coins":1,"vp":0}}},
  {"id":"bazar_ii","en":"Bazar","ko":"바자르","age":2,"color":"yellow","cost":{},"at":[4,7],"chainIn":null,"chainOut":[],"eff":{"gain":{"count":"grey","scope":"all","coins":2,"vp":0}}},
  {"id":"stables_ii","en":"Stables","ko":"마구간","age":2,"color":"red","cost":{"wood":1,"ore":1,"clay":1},"at":[3,5],"chainIn":"horseshoe","chainOut":[],"eff":{"shields":2}},
  {"id":"archery_range_ii","en":"Archery Range","ko":"사격장","age":2,"color":"red","cost":{"wood":2,"ore":1},"at":[3,6],"chainIn":"target","chainOut":[],"eff":{"shields":2}},
  {"id":"walls_ii","en":"Walls","ko":"성벽","age":2,"color":"red","cost":{"stone":3},"at":[3,7],"chainIn":null,"chainOut":["tower"],"eff":{"shields":2}},
  {"id":"training_ground_ii","en":"Training Ground","ko":"훈련장","age":2,"color":"red","cost":{"ore":2,"wood":1},"at":[4,6,7],"chainIn":null,"chainOut":["helmet"],"eff":{"shields":2}},
  {"id":"dispensary_ii","en":"Dispensary","ko":"진료소","age":2,"color":"green","cost":{"ore":2,"glass":1},"at":[3,4],"chainIn":"mortar_pestle","chainOut":["lightning","torch"],"eff":{"sci":"compass"}},
  {"id":"laboratory_ii","en":"Laboratory","ko":"실험실","age":2,"color":"green","cost":{"clay":2,"papyrus":1},"at":[3,5],"chainIn":"teapot","chainOut":["saw","planet"],"eff":{"sci":"gear"}},
  {"id":"library_ii","en":"Library","ko":"도서관","age":2,"color":"green","cost":{"stone":2,"cloth":1},"at":[3,6],"chainIn":"open_book","chainOut":["pillars","scroll"],"eff":{"sci":"tablet"}},
  {"id":"school_ii","en":"School","ko":"학교","age":2,"color":"green","cost":{"wood":1,"papyrus":1},"at":[3,7],"chainIn":null,"chainOut":["lyre","feather"],"eff":{"sci":"tablet"}},
  {"id":"pantheon_iii","en":"Pantheon","ko":"판테온","age":3,"color":"blue","cost":{"clay":2,"ore":1,"glass":1,"papyrus":1,"cloth":1},"at":[3,6],"chainIn":"star","chainOut":[],"eff":{"vp":7}},
  {"id":"gardens_iii","en":"Gardens","ko":"정원","age":3,"color":"blue","cost":{"clay":2,"papyrus":1},"at":[3,4],"chainIn":"mask","chainOut":[],"eff":{"vp":5}},
  {"id":"town_hall_iii","en":"Town Hall","ko":"시청","age":3,"color":"blue","cost":{"stone":2,"ore":1,"glass":1},"at":[3,6],"chainIn":null,"chainOut":[],"eff":{"vp":6}},
  {"id":"palace_iii","en":"Palace","ko":"궁전","age":3,"color":"blue","cost":{"wood":1,"stone":1,"ore":1,"clay":1,"glass":1,"papyrus":1,"cloth":1},"at":[3,7],"chainIn":null,"chainOut":[],"eff":{"vp":8}},
  {"id":"senate_iii","en":"Senate","ko":"원로원","age":3,"color":"blue","cost":{"wood":2,"stone":1,"ore":1},"at":[3,5],"chainIn":"pillars","chainOut":[],"eff":{"vp":6}},
  {"id":"lighthouse_iii","en":"Lighthouse","ko":"등대","age":3,"color":"yellow","cost":{"stone":1,"glass":1},"at":[3,6],"chainIn":"lighthouse","chainOut":[],"eff":{"gain":{"count":"yellow","scope":"own","coins":1,"vp":1}}},
  {"id":"haven_iii","en":"Haven","ko":"항구","age":3,"color":"yellow","cost":{"wood":1,"ore":1,"cloth":1},"at":[3,4],"chainIn":"barrel","chainOut":[],"eff":{"gain":{"count":"brown","scope":"own","coins":1,"vp":1}}},
  {"id":"chamber_of_commerce_iii","en":"Chamber of Commerce","ko":"상공회의소","age":3,"color":"yellow","cost":{"clay":2,"papyrus":1},"at":[4,6],"chainIn":null,"chainOut":[],"eff":{"gain":{"count":"grey","scope":"own","coins":2,"vp":2}}},
  {"id":"ludus_iii","en":"Ludus","ko":"검투학교","age":3,"color":"yellow","cost":{"stone":1,"ore":1},"at":[5,7],"chainIn":null,"chainOut":[],"eff":{"gain":{"count":"red","scope":"own","coins":3,"vp":1}}},
  {"id":"arena_iii","en":"Arena","ko":"경기장","age":3,"color":"yellow","cost":{"stone":2,"ore":1},"at":[3,5],"chainIn":"lightning","chainOut":[],"eff":{"gain":{"count":"wonder","scope":"own","coins":3,"vp":1}}},
  {"id":"castrum_iii","en":"Castrum","ko":"요새","age":3,"color":"red","cost":{"clay":2,"wood":1,"papyrus":1},"at":[4,7],"chainIn":null,"chainOut":[],"eff":{"shields":3}},
  {"id":"fortifications_iii","en":"Fortifications","ko":"성채","age":3,"color":"red","cost":{"ore":3,"clay":1},"at":[3,7],"chainIn":"tower","chainOut":[],"eff":{"shields":3}},
  {"id":"circus_iii","en":"Circus","ko":"원형경기장","age":3,"color":"red","cost":{"stone":3,"ore":1},"at":[4,6],"chainIn":"helmet","chainOut":[],"eff":{"shields":3}},
  {"id":"arsenal_iii","en":"Arsenal","ko":"병기고","age":3,"color":"red","cost":{"wood":2,"ore":1,"cloth":1},"at":[3,5],"chainIn":null,"chainOut":[],"eff":{"shields":3}},
  {"id":"siege_workshop_iii","en":"Siege Workshop","ko":"공성 작업장","age":3,"color":"red","cost":{"clay":3,"wood":1},"at":[3,5],"chainIn":"saw","chainOut":[],"eff":{"shields":3}},
  {"id":"lodge_iii","en":"Lodge","ko":"산장","age":3,"color":"green","cost":{"clay":2,"papyrus":1,"cloth":1},"at":[3,6],"chainIn":"torch","chainOut":[],"eff":{"sci":"compass"}},
  {"id":"academy_iii","en":"Academy","ko":"아카데미","age":3,"color":"green","cost":{"stone":3,"glass":1},"at":[3,7],"chainIn":"lyre","chainOut":[],"eff":{"sci":"compass"}},
  {"id":"observatory_iii","en":"Observatory","ko":"천문대","age":3,"color":"green","cost":{"ore":2,"glass":1,"cloth":1},"at":[3,7],"chainIn":"planet","chainOut":[],"eff":{"sci":"gear"}},
  {"id":"study_iii","en":"Study","ko":"서재","age":3,"color":"green","cost":{"wood":1,"papyrus":1,"cloth":1},"at":[3,5],"chainIn":"feather","chainOut":[],"eff":{"sci":"gear"}},
  {"id":"university_iii","en":"University","ko":"대학교","age":3,"color":"green","cost":{"wood":2,"glass":1,"papyrus":1},"at":[3,4],"chainIn":"scroll","chainOut":[],"eff":{"sci":"tablet"}},
  {"id":"workers_guild_iii","en":"Workers Guild","ko":"노동자 길드","age":3,"color":"purple","cost":{"ore":2,"wood":1,"stone":1,"clay":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"guild":{"count":"brown","scope":"neighbors","vp":1}}},
  {"id":"craftsmens_guild_iii","en":"Craftsmen's Guild","ko":"장인 길드","age":3,"color":"purple","cost":{"stone":2,"ore":2},"at":[3],"chainIn":null,"chainOut":[],"eff":{"guild":{"count":"grey","scope":"neighbors","vp":2}}},
  {"id":"magistrates_guild_iii","en":"Magistrates Guild","ko":"행정관 길드","age":3,"color":"purple","cost":{"wood":3,"stone":1,"cloth":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"guild":{"count":"blue","scope":"neighbors","vp":1}}},
  {"id":"traders_guild_iii","en":"Traders Guild","ko":"상인 길드","age":3,"color":"purple","cost":{"glass":1,"papyrus":1,"cloth":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"guild":{"count":"yellow","scope":"neighbors","vp":1}}},
  {"id":"spies_guild_iii","en":"Spies Guild","ko":"첩보원 길드","age":3,"color":"purple","cost":{"clay":2,"glass":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"guild":{"count":"red","scope":"neighbors","vp":1}}},
  {"id":"philosophers_guild_iii","en":"Philosophers Guild","ko":"철학자 길드","age":3,"color":"purple","cost":{"clay":3,"papyrus":1,"cloth":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"guild":{"count":"green","scope":"neighbors","vp":1}}},
  {"id":"scientists_guild_iii","en":"Scientists Guild","ko":"과학자 길드","age":3,"color":"purple","cost":{"wood":2,"ore":2,"papyrus":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"sci":["compass","tablet","gear"]}},
  {"id":"shipowners_guild_iii","en":"Shipowners Guild","ko":"선주 길드","age":3,"color":"purple","cost":{"wood":3,"glass":1,"papyrus":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"guild":{"count":["brown","grey","purple"],"scope":"own","vp":1}}},
  {"id":"builders_guild_iii","en":"Builders Guild","ko":"건축가 길드","age":3,"color":"purple","cost":{"stone":3,"clay":2,"glass":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"guild":{"count":"wonder","scope":"all","vp":1}}},
  {"id":"decorators_guild_iii","en":"Decorators Guild","ko":"장식가 길드","age":3,"color":"purple","cost":{"ore":2,"stone":1,"cloth":1},"at":[3],"chainIn":null,"chainOut":[],"eff":{"guild":{"count":"wonderFull","scope":"own","vp":7}}}
];

AW.WONDERS = [
  { id: 'alexandria', ko: '알렉산드리아 등대', city: '알렉산드리아', sub: '파로스의 등대', glyph: 'pharos',
    sides: {
      A: { start: 'glass', stages: [
        { cost: { stone: 2 }, vp: 3 },
        { cost: { ore: 2 }, produce: 'wildRaw' },
        { cost: { glass: 2 }, vp: 7 } ] },
      B: { start: 'glass', stages: [
        { cost: { clay: 2 }, produce: 'wildRaw' },
        { cost: { wood: 2 }, produce: 'wildManuf' },
        { cost: { stone: 3 }, vp: 7 } ] } } },
  { id: 'babylon', ko: '바빌론 공중정원', city: '바빌론', sub: '공중정원', glyph: 'gardens',
    sides: {
      A: { start: 'clay', stages: [
        { cost: { clay: 2 }, vp: 3 },
        { cost: { wood: 3 }, sciWild: true },
        { cost: { clay: 4 }, vp: 7 } ] },
      B: { start: 'clay', stages: [
        { cost: { clay: 1, cloth: 1 }, vp: 3 },
        { cost: { wood: 2, glass: 1 }, playLastCard: true },
        { cost: { clay: 3, papyrus: 1 }, sciWild: true } ] } } },
  { id: 'ephesos', ko: '에페소스 아르테미스 신전', city: '에페소스', sub: '아르테미스 신전', glyph: 'temple',
    sides: {
      A: { start: 'papyrus', stages: [
        { cost: { stone: 2 }, vp: 3 },
        { cost: { wood: 2 }, coins: 9 },
        { cost: { papyrus: 2 }, vp: 7 } ] },
      B: { start: 'papyrus', stages: [
        { cost: { stone: 2 }, coins: 4, vp: 2 },
        { cost: { wood: 2 }, coins: 4, vp: 3 },
        { cost: { glass: 1, papyrus: 1, cloth: 1 }, coins: 4, vp: 5 } ] } } },
  { id: 'gizah', ko: '기자 대피라미드', city: '기자', sub: '대피라미드', glyph: 'pyramid',
    sides: {
      A: { start: 'stone', stages: [
        { cost: { stone: 2 }, vp: 3 },
        { cost: { wood: 3 }, vp: 5 },
        { cost: { stone: 4 }, vp: 7 } ] },
      B: { start: 'stone', stages: [
        { cost: { wood: 2 }, vp: 3 },
        { cost: { stone: 3 }, vp: 5 },
        { cost: { clay: 3 }, vp: 5 },
        { cost: { stone: 4, papyrus: 1 }, vp: 7 } ] } } },
  { id: 'halikarnassos', ko: '할리카르나소스 영묘', city: '할리카르나소스', sub: '마우솔로스 영묘', glyph: 'mausoleum',
    sides: {
      A: { start: 'cloth', stages: [
        { cost: { clay: 2 }, vp: 3 },
        { cost: { ore: 3 }, playDiscard: true },
        { cost: { cloth: 2 }, vp: 7 } ] },
      B: { start: 'cloth', stages: [
        { cost: { ore: 2 }, vp: 2, playDiscard: true },
        { cost: { clay: 3 }, vp: 1, playDiscard: true },
        { cost: { glass: 1, papyrus: 1, cloth: 1 }, playDiscard: true } ] } } },
  { id: 'olympia', ko: '올림피아 제우스 신상', city: '올림피아', sub: '제우스 신상', glyph: 'zeus',
    sides: {
      A: { start: 'wood', stages: [
        { cost: { wood: 2 }, vp: 3 },
        { cost: { stone: 2 }, freePerAge: true },
        { cost: { ore: 2 }, vp: 7 } ] },
      B: { start: 'wood', stages: [
        { cost: { wood: 2 }, discountRawBoth: true },
        { cost: { stone: 2 }, vp: 5 },
        { cost: { ore: 2, cloth: 1 }, copyGuild: true } ] } } },
  { id: 'rhodos', ko: '로도스 거상', city: '로도스', sub: '헬리오스의 거상', glyph: 'colossus',
    sides: {
      A: { start: 'ore', stages: [
        { cost: { wood: 2 }, vp: 3 },
        { cost: { clay: 3 }, shields: 2 },
        { cost: { ore: 4 }, vp: 7 } ] },
      B: { start: 'ore', stages: [
        { cost: { stone: 3 }, coins: 3, shields: 1, vp: 3 },
        { cost: { ore: 4 }, coins: 4, shields: 1, vp: 4 } ] } } }
];

AW.SIDE_KO = { A: 'A면 · 낮', B: 'B면 · 밤' };

/* 시대별 카드 더미: 인원 N일 때 복사 수 = appears-at 중 N 이하 값의 개수 */
AW.buildAgeDeck = function (age, nPlayers, rng) {
  const out = [];
  const guilds = [];
  AW.CARDS.forEach(function (c) {
    if (c.age !== age) return;
    let copies = 0;
    c.at.forEach(function (t) { if (t <= nPlayers) copies++; });
    if (copies <= 0) return;
    if (c.color === 'purple') { if (age === 3) guilds.push(c.id); return; }
    for (let i = 0; i < copies; i++) out.push(c.id);
  });
  if (age === 3) {
    // 길드는 인원 + 2장을 무작위로 추첨해 섞는다
    AW.shuffle(guilds, rng);
    const take = guilds.slice(0, nPlayers + 2);
    take.forEach(function (id) { out.push(id); });
  }
  AW.shuffle(out, rng);
  return out;
};

AW.shuffle = function (arr, rng) {
  const r = rng || Math.random;
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
};

AW.CARD_BY_ID = {};
AW.CARDS.forEach(function (c) { AW.CARD_BY_ID[c.id] = c; });
AW.WONDER_BY_ID = {};
AW.WONDERS.forEach(function (w) { AW.WONDER_BY_ID[w.id] = w; });

/* 카드/단계 효과를 한국어 문장 배열로 설명 */
AW.describeEffect = function (eff, isWonder) {
  const L = [];
  const meta = AW.RESMETA;
  if (eff.produce) {
    const p = eff.produce;
    if (p.kind === 'fixed') L.push(meta[p.res].ko + ' ' + p.n + ' 생산');
    else if (p.kind === 'either') L.push(meta[p.opts[0]].ko + ' 또는 ' + meta[p.opts[1]].ko + ' 1 생산');
    else if (p.kind === 'wildRaw') L.push('기본 자원(목재·석재·광석·벽돌) 중 1개 생산' + (isWonder ? ' (교역 불가)' : ' (교역 불가)'));
    else if (p.kind === 'wildManuf') L.push('가공 자원(유리·양피지·직물) 중 1개 생산 (교역 불가)');
  }
  if (eff.sci) {
    if (Array.isArray(eff.sci)) L.push('과학 기호 1개 선택 (나침반·석판·톱니 중 최적)');
    else L.push('과학 기호: ' + AW.SCIMETA[eff.sci].ko);
  }
  if (eff.shields) L.push('방패 ' + eff.shields);
  if (eff.vp) L.push('승점 ' + eff.vp);
  if (eff.coins) L.push('즉시 코인 +' + eff.coins);
  if (eff.trade) {
    const names = eff.trade.res.map(function (r) { return meta[r].ko; }).join('·');
    const dirKo = eff.trade.dir === 'left' ? '왼쪽 이웃' : eff.trade.dir === 'right' ? '오른쪽 이웃' : '양쪽 이웃';
    L.push(dirKo + '에게 ' + names + ' 구매 시 코인 1 (2 대신)');
  }
  if (eff.gain) {
    const g = eff.gain;
    const where = g.scope === 'own' ? '내 도시' : g.scope === 'neighbors' ? '이웃 도시' : '내 도시와 양쪽 이웃 도시';
    const who = g.count === 'wonder' ? '불가사의 단계' : AW.CNT_KO[g.count] + ' 카드';
    if (g.coins && g.vp) L.push('건설 시 ' + where + '의 ' + who + ' 1개당 코인 +' + g.coins + ', 게임 종료 시 1개당 승점 ' + g.vp);
    else if (g.coins) L.push('건설 시 ' + where + '의 ' + who + ' 1개당 코인 +' + g.coins);
    else if (g.vp) L.push('게임 종료 시 ' + where + '의 ' + who + ' 1개당 승점 ' + g.vp);
  }
  if (eff.guild) {
    const g = eff.guild;
    if (g.count === 'wonderFull') L.push('내 불가사의를 완성하면 승점 7');
    else {
      const where = g.scope === 'own' ? '내 도시' : g.scope === 'neighbors' ? '양쪽 이웃 도시' : '내 도시와 양쪽 이웃 도시';
      let who;
      if (Array.isArray(g.count)) who = g.count.map(function (c) { return AW.CNT_KO[c]; }).join('·') + ' 카드';
      else who = g.count === 'wonder' ? '불가사의 단계' : AW.CNT_KO[g.count] + ' 카드';
      L.push('게임 종료 시 ' + where + '의 ' + who + ' 1개당 승점 ' + g.vp + (g.scope === 'own' && g.count !== 'wonder' ? ' (이 카드 포함)' : ''));
    }
  }
  if (eff.playDiscard) L.push('버려진 카드 더미에서 1장을 골라 무료로 건설');
  if (eff.freePerAge) L.push('시대마다 1회, 카드 1장을 무료로 건설');
  if (eff.discountRawBoth) L.push('양쪽 이웃에게 기본 자원 구매 시 코인 1 (2 대신)');
  if (eff.playLastCard) L.push('시대의 마지막 7번째 카드를 버리지 않고 플레이');
  if (eff.copyGuild) L.push('게임 종료 시 이웃이 보유한 길드 1개의 점수를 복사');
  if (eff.sciWild) L.push('과학 기호 1개 선택 (게임 종료 시 최적 조합)');
  return L;
};

AW.costText = function (cost) {
  const parts = [];
  AW.RES.forEach(function (r) { if (cost[r]) parts.push(AW.RESMETA[r].ko + ' ' + cost[r]); });
  if (cost.coin) parts.push('코인 ' + cost.coin);
  return parts.length ? parts.join(' + ') : '무료';
};
