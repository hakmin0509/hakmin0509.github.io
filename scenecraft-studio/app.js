/* SceneCraft AI · AI 영상 연출 스튜디오 (scenecraft-studio) — app.js
   가입·서버 없음. 주제 한 줄 → 5컷 스토리보드·한/영 대본·스킬별 완성 프롬프트 + 4가지 실시간 캔버스 미리보기.
   모든 상태는 브라우저(localStorage)에만 저장됩니다. */
(function () {
  'use strict';

  /* ── 데이터 ─────────────────────────────────────────── */
  var STYLES = [
    {
      id: 'paper-cutout', num: '①', name: '종이 오려 붙인 다큐', short: '종이 컷아웃',
      repo: 'joshpocock/paper-cutout', tag: '16fps 스톱모션 · 종이 타일',
      desc: '크래프트·모눈·코르크 책상 위에 흰 가위 테두리 종이 컷아웃과 단어 타일이 16fps 스톱모션으로 톡톡 튀어 오르며 카메라가 줌인합니다.'
    },
    {
      id: 'watercolor', num: '②', name: '빈 종이에서 채워지는 수채화', short: '수채화',
      repo: 'costacx/watercolor', tag: '세피아 잉크 · 물감 방울 · 젖은 번짐',
      desc: '냉압수채화지 질감 위에 세피아 잉크 선이 그려지고, 물감 방울이 떨어져 젖은 번짐(블룸)과 진한 테두리로 채워지는 미리보기입니다.'
    },
    {
      id: 'painted-cinema', num: '③', name: '움직이는 명화', short: '움직이는 명화',
      repo: 'ChandraSKN/painted-cinema', tag: '임파스토 붓터치 · 바람 · 빛 · 패닝',
      desc: '유화 붓터치(임파스토) 질감으로 화면이 다시 칠해지면서 미세한 바람·빛 흔들림·카메라 패닝이 살아 움직이는 미리보기입니다.'
    },
    {
      id: 'continuous-one-take', num: '④', name: '끊기지 않는 원테이크', short: '원테이크',
      repo: 'deenukhan/animation-styles', tag: '하드 컷 0 · 리본 경로 · 매치컷',
      desc: '컷이 끊기지 않고 한 장면에서 다음 장면으로 카메라와 오브젝트가 자연스럽게 이어지는 모션 캔버스 미리보기입니다.'
    }
  ];

  var PRESETS = [
    {
      id: 'mold', chip: '하우스온 베란다 곰팡이 제거', topic: '하우스온 베란다 곰팡이 제거', art: 'mold',
      keys: ['곰팡이', '베란다', '결로', '일라이트'],
      cuts: [
        { role: '훅', label: '베란다 곰팡이, 닦지 마세요',
          visual: '베란다 창틀과 벽 모서리의 검은 곰팡이 클로즈업. 스프레이가 아니라 손가락으로 곰팡이를 가리키는 컷',
          camera: '클로즈업에서 천천히 줌인(1.0→1.12), 종이 컷아웃이 톡 튀어 오름',
          kr: '베란다 곰팡이, 락스로 닦았다고 끝난 게 아닙니다.',
          en: 'That balcony mold did not end with a splash of bleach.' },
        { role: '문제', label: '결로가 남으면 다시 올라옵니다',
          visual: '겨울 창가의 물방울에서 시작해 벽지를 타고 번지는 곰팡이 단면까지 이어지는 장면',
          camera: '왼쪽에서 오른쪽으로 패닝하며 물방울 → 곰팡이 순서로 따라가기',
          kr: '원인은 겨울 결로. 표면만 닦으면 다음 겨울에 또 올라옵니다.',
          en: 'The cause is winter condensation. Wipe the surface, and it returns next winter.' },
        { role: '해결', label: '제거 + 일라이트 코팅 한 번에',
          visual: '곰팡이를 걷어낸 벽면에 일라이트 코팅 롤러가 지나가고 깨끗한 베란다로 마무리되는 장면',
          camera: '롤러를 따라가는 연속 트래킹 — 도구가 화면을 벗어나지 않음',
          kr: '곰팡이를 걷어내고 일라이트 코팅까지 한 번에 마무리합니다.',
          en: 'We strip the mold and finish with an ilite coating in one visit.' },
        { role: '증거', label: '부분 15만 원 · 코팅 25만 원~',
          visual: '시공 전·후 사진이 좌우로 갈라지며 비교되고, 가격 종이 타일이 툭툭 떨어지는 장면',
          camera: '고정 프레임에서 살짝 줌아웃하며 전·후와 가격을 한 화면에 담기',
          kr: '부분 제거 15만 원, 제거와 코팅 25만 원부터. 하수구 클리닝은 5만 원부터입니다.',
          en: 'Partial removal from 150,000 won, removal plus coating from 250,000 won, drain cleaning from 50,000 won.' },
        { role: 'CTA', label: '산본·평촌·분당, 사진 1장이면 끝',
          visual: '베란다 사진 한 장이 말풍선으로 날아와 견적 카드로 바뀌고, 화면이 여백으로 정리되는 엔딩',
          camera: '천천히 줌아웃하며 중앙에 로고와 문의 버튼을 남기기',
          kr: '산본·평촌·분당. 베란다 사진 한 장이면 1분 안에 견적을 안내드립니다.',
          en: 'Sanbon, Pyeongchon, Bundang. One photo of your balcony gets a quote in a minute.' }
      ]
    },
    {
      id: 'chip', chip: '몇도냥 체온 마이크로칩', topic: '몇도냥 체온 마이크로칩', art: 'chip',
      keys: ['몇도냥', '마이크로칩', '체온', '동물병원', '반려동물'],
      cuts: [
        { role: '훅', label: '체온 잴 때마다 전쟁이라면',
          visual: '진료대 위 고양이와 디지털 체온계 클로즈업, 옆에서 울리는 타이머',
          camera: '체온계에서 고양이 얼굴로 빠르게 팬한 뒤 정지',
          kr: '반려동물 체온을 잴 때마다 진료실이 전쟁터라면.',
          en: 'If taking a pet’s temperature turns the clinic into a battlefield…' },
        { role: '문제', label: '붙잡아 재는 체온계는 모두를 지치게 합니다',
          visual: '움직이는 고양이, 떨어지는 체온계, 초침이 도는 2분 타이머가 번갈아 놓이는 장면',
          camera: '핸드헬드처럼 미세하게 흔들리는 패닝으로 불안감을 표현',
          kr: '붙잡아 재는 체온계는 아이도, 보호자도, 선생님도 지치게 합니다.',
          en: 'A thermometer you have to hold tires the pet, the owner, and the vet.' },
        { role: '해결', label: '1.4mm 체온칩, 스캔 한 번이면 끝',
          visual: '손끝 위 1.4mm 마이크로칩에서 스캐너 빛이 이어지고 체온 숫자가 화면에 떠오르는 장면',
          camera: '칩에서 스캐너로 이어지는 매치컷, 멈추지 않고 이동',
          kr: '1.4mm 체온 마이크로칩 몇도냥. 스캐너 한 번으로 체온을 바로 읽습니다.',
          en: 'Mydodnyang, a 1.4 mm temperature chip. One scan reads body temperature.' },
        { role: '증거', label: '1.4mm·2.12mm 두 사이즈',
          visual: '두 가지 크기의 칩이 나란히 놓이고, 체온 수치 카드가 옆에 차곡차곡 쌓이는 장면',
          camera: '탑뷰에서 살짝 기울며 두 칩과 수치를 함께 보여 주기',
          kr: '1.4mm와 2.12mm 두 사이즈. 도입 상담 때 현장 데모로 직접 확인하세요.',
          en: 'Two sizes, 1.4 mm and 2.12 mm. See a live demo during your onboarding consult.' },
        { role: 'CTA', label: '동물병원 도입 상담, 지금 열려 있습니다',
          visual: '병원 간판과 스캐너 아이콘이 화면 가운데로 모이며 문의 카드가 나타나는 엔딩',
          camera: '천천히 줌아웃하며 여백에 문의 안내를 배치',
          kr: '24시 응급·고양이 전문 병원 도입 상담을 받고 있습니다. 프로필 링크로 문의하세요.',
          en: 'We are taking onboarding inquiries from 24-hour emergency and cat-only clinics. Contact us via the link in bio.' }
      ]
    },
    {
      id: 'study', chip: '순공코치 공부 타이머', topic: '순공코치 공부 타이머', art: 'study',
      keys: ['순공', '공부', '타이머', '집중', '거북목', '학생'],
      cuts: [
        { role: '훅', label: '3시간 앉았는데 순공 40분?',
          visual: '책상 위 스마트폰 타이머 00:40 클로즈업, 흐릿하게 굽은 어깨 실루엣',
          camera: '타이머 화면으로 빠르게 줌인하다 멈춤',
          kr: '세 시간 앉아 있었는데, 순공 시간은 40분이었다면.',
          en: 'Three hours at the desk, but only forty minutes of real focus?' },
        { role: '문제', label: '졸음·거북목·딴짓은 기록이 안 됩니다',
          visual: '고개가 꺾이는 자세, 화면 밖으로 나가는 시선, 멈춘 타이머가 차례로 겹치는 장면',
          camera: '자세 실루엣을 따라 아래에서 위로 패닝',
          kr: '왜 집중이 깨졌는지는 아무도 알려주지 않습니다.',
          en: 'Nobody tells you why your focus broke.' },
        { role: '해결', label: '카메라가 자세와 졸음을 실시간 코칭',
          visual: '노트북 카메라 프레임 안에 자세 점 8개, 초록 자세 → 경고 → 회복으로 바뀌는 장면',
          camera: '카메라 프레임 안으로 들어가는 줌인, 시점은 그대로',
          kr: '순공코치가 카메라로 졸음·거북목·딴짓을 감지해 바로 알려줍니다.',
          en: 'Sungong Coach uses the camera to catch drowsiness, neck posture, and distractions.' },
        { role: '증거', label: '영상 저장 0% · 브라우저에서만',
          visual: '영상 파일 위에 사선이 그어지고 방패 아이콘과 ‘저장 0%’ 스탬프가 찍히는 장면',
          camera: '스탬프에 정지한 뒤 미세하게 줌인',
          kr: '영상은 저장하지 않습니다. 감시가 아니라 학생 스스로 쓰는 공부 페이스메이커입니다.',
          en: 'No video is saved. It is not surveillance — it is a pacemaker the student runs for themselves.' },
        { role: 'CTA', label: '오늘 공부, 순공코치로 시작하세요',
          visual: '타이머와 데일리 리포트 카드가 나란히 놓인 엔딩 카드',
          camera: '줌아웃하며 타이머와 리포트 전체를 담기',
          kr: '무료로 시작할 수 있습니다. 프로필 링크에서 순공코치를 열어보세요.',
          en: 'Start free. Open Sungong Coach from the link in bio.' }
      ]
    },
    {
      id: 'ktea', chip: 'K-티 해외 수출', topic: 'K-티 해외 수출', art: 'tea',
      keys: ['K-티', 'K-티', '티', '수출', '아마존', '차'],
      cuts: [
        { role: '훅', label: '한국 차 한 잔이 아마존에 오르는 법',
          visual: '찻잔에서 김이 피어오르고, 그 김이 박스·컨테이너로 이어지는 장면',
          camera: '찻잔 클로즈업에서 천천히 위로 상승',
          kr: '한국 차 한 잔이 아마존에서 팔리기까지, 계산은 마진부터입니다.',
          en: 'From a Korean tea cup to an Amazon listing, the math starts with margin.' },
        { role: '문제', label: '부피무게·수수료 빼면 남는 게 없습니다',
          visual: '스틱 박스가 부풀어 부피무게 저울 위로 올라가고, 수수료 화살표가 마진을 깎아 먹는 장면',
          camera: '저울 위 박스를 중심으로 느린 패닝',
          kr: '스틱형과 액상, 항공과 해상에 따라 남는 돈이 완전히 달라집니다.',
          en: 'Stick or liquid, air or sea — what you keep is completely different.' },
        { role: '해결', label: 'K-티 수출 스튜디오로 5초 만에 계산',
          visual: '도매가·판매가·수수료가 입력되고 개당 마진 막대가 올라가는 계산 화면',
          camera: '계산기 화면을 따라 왼쪽에서 오른쪽으로 트래킹',
          kr: 'K-티 수출 스튜디오에 도매가와 판매가를 넣으면 개당 순이익과 손익분기를 바로 보여줍니다.',
          en: 'Enter your cost and price, and the studio shows profit per unit and break-even at once.' },
        { role: '증거', label: '스틱 150g · 티백 80g · 부피무게 ÷6000',
          visual: '스틱 150g과 티백 80g 카드가 좌우로 놓이고, ÷6000 공식 타일이 사이에 떨어지는 장면',
          camera: '두 제품 카드를 한 화면에 담는 줌아웃',
          kr: '스틱 150g, 티백 80g. 부피무게는 가로×세로×높이를 6000으로 나눈 값과 실제 무게 중 큰 쪽입니다.',
          en: 'A 150 g stick and an 80 g tea bag. Chargeable weight is the greater of volume divided by 6000 and actual weight.' },
        { role: 'CTA', label: '아마존·쇼피·큐텐, 3개국 통관 체크까지',
          visual: '미국·일본·동남아 국가 타일과 통관 체크리스트가 차례로 채워지는 엔딩',
          camera: '줌아웃하며 3개국 타일을 모두 담기',
          kr: '아마존 FBA·쇼피·큐텐 수수료와 3개국 통관 체크리스트까지 한 화면에서 확인하세요.',
          en: 'Amazon FBA, Shopee and Quten fees plus a three-country customs checklist in one screen.' }
      ]
    }
  ];

  var CHECKS = [
    { id: 'hardcut', title: '하드 컷 남발', sub: '뚝뚝 끊기는 장면 전환',
      why: '장면이 바뀔 때마다 화면이 통째로 바뀌면 시청자는 “슬라이드가 넘어간다”고 느낍니다. AI 영상 특유의 어색한 컷 점프도 여기서 드러납니다.',
      fix: '카메라가 오브젝트를 따라가 한 장면에서 다음 장면으로 이어지게 하세요. 전환은 하드 컷 대신 매치컷·형태 변형·페인트오버로.',
      style: 'continuous-one-take', styleName: '끊기지 않는 원테이크' },
    { id: 'stillcam', title: '카메라 정지', sub: '한 프레임에 멈춰 있는 화면',
      why: '카메라가 가만히 있으면 그림이 아니라 발표 자료처럼 보입니다. 시선이 머물 이유도, 다음에 볼 이유도 없어집니다.',
      fix: '매 컷마다 느린 줌인·줌아웃이나 패닝을 넣고, 그림 속 빛·바람·먼지를 미세하게 움직이세요.',
      style: 'painted-cinema', styleName: '움직이는 명화' },
    { id: 'flat', title: '질감 부재', sub: '매끈한 디지털 벡터·그라데이션',
      why: '깔끔한 단색과 부드러운 그라데이션은 AI 앱 화면처럼 보입니다. 눈이 “만든 틀”을 먼저 인식하면 내용이 아니라 틀을 보게 됩니다.',
      fix: '종이(크래프트·모눈·코르크)나 냉압수채화지, 임파스토 붓터치 같은 물성 질감을 화면 바닥에 깔세요.',
      style: 'watercolor', styleName: '빈 종이에서 채워지는 수채화' },
    { id: 'textslide', title: '텍스트가 화면을 지배', sub: '문장을 한 번에 띄우는 자막 카드',
      why: '긴 문장을 한 번에 띄우면 영상이 아니라 슬라이드입니다. 읽는 데 시간이 걸려 몰입이 끊깁니다.',
      fix: '화면 문구는 9단어 이하로 줄이고, 단어 타일은 한 단어씩 톡톡 등장시키거나 손글씨처럼 한 글자씩 그리세요.',
      style: 'paper-cutout', styleName: '종이 오려 붙인 다큐' },
    { id: 'uniform', title: '기계적인 균일 움직임', sub: '모든 요소가 같은 속도로 페이드',
      why: '모든 요소가 동시에 같은 이징으로 나타나면 템플릿 티가 납니다. 실제 사물은 튀고, 번지고, 흔들리며 다르게 움직입니다.',
      fix: '16fps 스톱모션 계단, 물감 번짐, 미세한 바람·흔들림처럼 물리 법칙이 다른 움직임을 섞으세요.',
      style: 'watercolor', styleName: '빈 종이에서 채워지는 수채화' }
  ];

  var SKILLS = [
    { name: 'paper-cutout', repo: 'joshpocock/paper-cutout', stars: 1, tag: '종이 스톱모션',
      desc: '대본·사진·목소리를 종이 오려 붙인 스톱모션 영상으로 만드는 Claude Code 스킬. 크래프트·모눈·코르크·펠트·나무·커팅매트 책상 6종을 코드로 그리고, 단어 타일과 카메라 푸시를 16fps 스톱모션으로 얹습니다. AI 영상 모델도, 편집기도, API 키도 쓰지 않습니다.',
      use: '15~45초 세로 쇼츠 · 16포즈/초 · 1.5초마다 책상 교체 · 흰 가위 테두리',
      cmd: 'git clone https://github.com/joshpocock/paper-cutout.git ~/.claude/skills/paper-cutout',
      url: 'https://github.com/joshpocock/paper-cutout' },
    { name: 'watercolor', repo: 'costacx/watercolor', stars: 0, tag: '수채화 스토리북',
      desc: '스토리북 수채화 애니메이션 스킬. 세피아 잉크 선이 먼저 그려지고, 떨어진 물감 방울에서 색이 번지며, 마른 가장자리는 진하게 남고, 종이 결이 살아 있습니다. 그림 생성기 없이 순수 코드로 그립니다.',
      use: '세피아 잉크 → 물감 방울 → 젖은 번짐(블룸) → 진한 마른 테두리 · 글자도 물감으로',
      cmd: 'npx skills add costacx/watercolor',
      url: 'https://github.com/costacx/watercolor' },
    { name: 'painted-cinema', repo: 'ChandraSKN/painted-cinema', stars: 0, tag: '유화 애니메이션',
      desc: '이야기를 유화 애니메이션 단편으로 만드는 Claude Code 스킬. 샷마다 그림 1장을 두고, 수천 개의 붓터치가 거친 것에서 고운 순서로 다시 칠해지며, 카메라가 그림 안을 푸시·팬하고 빛과 먼지가 흔들립니다. 영상은 film.json 하나로 지시합니다.',
      use: '샷당 그림 1장 · 임파스토 붓터치 · 페인트오버 전환 · 빛·먼지·바람',
      cmd: 'git clone https://github.com/ChandraSKN/painted-cinema.git ~/.claude/skills/painted-cinema',
      url: 'https://github.com/ChandraSKN/painted-cinema' },
    { name: 'painter-skill (pAInter)', repo: 'ninjasweb/painter-skill', stars: 1, tag: '코드로 그림 그리기',
      desc: '에이전트가 코드로 장면을 그리는 스킬(등록 이름 painterly-video). 구성 → 명암 덩어리 → 안료 혼합 → 붓획 순서로 캔버스를 칠하고, 바람·구름·물·파랄랙스 카메라까지 붙여 MP4로 내보냅니다. 스타터 장면 11종과 이미지 스터디 도구가 들어 있습니다.',
      use: '구성·안료·붓획 워크플로 · WebGPU 렌더 · 파랄랙스 카메라 · MP4 내보내기',
      cmd: 'git clone https://github.com/ninjasweb/painter-skill.git ~/.claude/skills/painter-skill',
      url: 'https://github.com/ninjasweb/painter-skill' },
    { name: 'animation-styles', repo: 'deenukhan/animation-styles', stars: 561, tag: '39가지 스타일',
      desc: '같은 5초 이야기(주전자로 차를 따르는 장면)를 39가지 스타일로 다시 그리는 Claude Code 스킬. 화이트보드·칠판·수채화·우키요에·스테인드글라스·종이 컷아웃·픽셀 아트·무성영화·홀로그램 등을 SVG·Canvas(Remotion)로 코드에서 그립니다. 반복과 컷아웃에 특히 강합니다.',
      use: '39가지 스타일 목록에서 골라 같은 이야기를 다시 그리기 · Remotion 렌더 · 4:5',
      cmd: 'git clone --depth 1 https://github.com/deenukhan/animation-styles.git ~/.claude/skills/animation-styles && cd ~/.claude/skills/animation-styles && npm install',
      url: 'https://github.com/deenukhan/animation-styles' },
    { name: 'animation-styles-skill', repo: 'seansongx/animation-styles-skill', stars: 1, tag: '7가지 수제 스타일',
      desc: '손그림 애니메이션·가사 영상을 코드로 그리는 Claude Code 스킬. 수채화·픽셀·종이 컷아웃·크레용·분필·네온·리소그래프 7가지를 같은 장면 코드로 골라 렌더합니다. 장면 코드는 그대로 두고 스타일만 한 줄로 바꾸는 구조라 원테이크 장면에도 쓰기 좋습니다.',
      use: '7가지 스타일 전환 · 장면 코드 재사용 · 가사·비트 동기화 · Edge/Chrome 렌더',
      cmd: 'git clone https://github.com/seansongx/animation-styles-skill.git ~/.claude/skills/animation-styles-skill',
      url: 'https://github.com/seansongx/animation-styles-skill' }
  ];

  var DURATIONS = {
    15: [[0, 3], [3, 7], [7, 11], [11, 13], [13, 15]],
    30: [[0, 5], [5, 13], [13, 22], [22, 27], [27, 30]]
  };
  var ROLE_COLORS = { '훅': '#bf3a2b', '문제': '#8a6418', '해결': '#2f6b47', '증거': '#35597d', 'CTA': '#1c1915' };
  var ROLE_EN = { '훅': 'Hook', '문제': 'Problem', '해결': 'Solution', '증거': 'Proof', 'CTA': 'CTA' };

  /* ── 유틸 ───────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(x) { return 1 - Math.pow(1 - x, 3); }
  function easeInOut(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function rgb(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }

  /* ── 상태 ───────────────────────────────────────────── */
  var LS_KEY = 'scenecraft:v1';
  var state = {
    topic: PRESETS[0].topic, presetId: 'mold', style: 'paper-cutout',
    ratio: '9:16', dur: 15, lang: 'ko', tab: 'studio',
    checks: {}, playing: true, pkg: null
  };
  try {
    var saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      if (typeof saved.topic === 'string' && saved.topic.trim()) state.topic = saved.topic.trim().slice(0, 60);
      if (saved.style && STYLES.some(function (s) { return s.id === saved.style; })) state.style = saved.style;
      if (saved.ratio && (saved.ratio === '9:16' || saved.ratio === '16:9' || saved.ratio === '4:5')) state.ratio = saved.ratio;
      if (saved.dur === 15 || saved.dur === 30) state.dur = saved.dur;
      if (saved.lang === 'ko' || saved.lang === 'en') state.lang = saved.lang;
      if (saved.checks && typeof saved.checks === 'object') state.checks = saved.checks;
    }
  } catch (e) { /* 저장소를 못 읽어도 기본값으로 동작 */ }
  function save() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        topic: state.topic, style: state.style, ratio: state.ratio, dur: state.dur, lang: state.lang, checks: state.checks
      }));
    } catch (e) { /* ignore */ }
  }

  /* ── 생성기: 주제 한 줄 → 5컷 패키지 ─────────────────── */
  function findPreset(topic) {
    var t = topic.replace(/\s+/g, ' ').trim().toLowerCase();
    for (var i = 0; i < PRESETS.length; i++) {
      if (PRESETS[i].topic.toLowerCase() === t) return PRESETS[i];
    }
    for (var j = 0; j < PRESETS.length; j++) {
      var keys = PRESETS[j].keys;
      for (var k = 0; k < keys.length; k++) {
        if (t.indexOf(keys[k].toLowerCase()) !== -1) return PRESETS[j];
      }
    }
    return null;
  }

  function genericCuts(topic) {
    var short = topic.length > 14 ? topic.slice(0, 14) : topic;
    return [
      { role: '훅', label: short + ', 이렇게 하면 끝',
        visual: '“' + topic + '”의 가장 흔한 잘못을 클로즈업으로 보여 주고, 손가락으로 그 부분을 짚는 첫 컷',
        camera: '클로즈업에서 천천히 줌인(1.0→1.12), 오브젝트가 화면 중심으로',
        kr: topic + '. 대부분 여기서 실수합니다.',
        en: 'Most people get ' + topic + ' wrong right here.' },
      { role: '문제', label: '왜 자꾸 돌아올까요?',
        visual: '문제가 반복되는 순간을 원인 → 결과 → 되돌아옴 세 단으로 보여 주는 장면',
        camera: '왼쪽에서 오른쪽으로 패닝하며 세 단계를 차례로 훑기',
        kr: '원인을 그대로 두면 같은 일이 계속 반복됩니다.',
        en: 'Leave the cause in place, and the same problem keeps coming back.' },
      { role: '해결', label: '원인부터 바꾸면 달라집니다',
        visual: '해결 도구가 화면에 들어와 문제를 한 번에 정리하고, 결과가 깨끗하게 바뀌는 장면',
        camera: '도구를 따라가는 트래킹 — 멈추지 않고 한 번에 이어짐',
        kr: topic + '의 핵심은 원인부터 바꾸는 것. 순서만 바꿔도 결과가 달라집니다.',
        en: 'The key to ' + topic + ' is fixing the cause first. Change the order and the result changes.' },
      { role: '증거', label: '숫자 3개로 확인하세요',
        visual: '숫자 카드 세 장이 하나씩 툭툭 떨어지며 근거가 차곡차곡 쌓이는 장면',
        camera: '숫자 카드에 맞춰 살짝 줌아웃하며 세 장을 한 화면에 담기',
        kr: '말로만 하지 말고 숫자 세 개로 확인하세요.',
        en: 'Don’t just say it — check it with three numbers.' },
      { role: 'CTA', label: '자세한 방법은 프로필 링크에',
        visual: '화면 요소가 한곳으로 모이며 프로필 링크와 문의 버튼을 가리키는 엔딩',
        camera: '천천히 줌아웃하며 여백에 로고와 링크를 남기기',
        kr: '자세한 방법은 프로필 링크에서 확인하세요.',
        en: 'The full how-to is in the link in bio.' }
    ];
  }

  function buildPackage(topic, presetId) {
    var preset = null;
    if (presetId) { preset = PRESETS.filter(function (p) { return p.id === presetId; })[0] || null; }
    if (!preset) preset = findPreset(topic);
    var src = preset ? preset.cuts : genericCuts(topic);
    var ranges = DURATIONS[state.dur];
    var cuts = src.map(function (c, i) {
      return {
        role: c.role, label: c.label, visual: c.visual, camera: c.camera, kr: c.kr, en: c.en,
        start: ranges[i][0], end: ranges[i][1]
      };
    });
    return {
      topic: topic, presetId: preset ? preset.id : null,
      art: preset ? preset.art : 'generic',
      hook: cuts[0].label, cuts: cuts
    };
  }

  /* ── 프롬프트 생성 ──────────────────────────────────── */
  var STYLE_RULES = {
    'paper-cutout': {
      head: 'Use the paper-cutout skill.',
      what: '종이 오려 붙인 다큐 — 스톱모션 종이 컷아웃 쇼츠',
      rules: [
        '크래프트·모눈·코르크·펠트·나무 책상 5종을 약 1.5초마다 바꿔 깔아줘',
        '단어 타일은 초당 16포즈 스톱모션으로 톡톡 등장하게 해줘 (부드러운 30fps 아님)',
        '모든 종이 컷아웃과 단어 타일에 흰 가위 테두리를 넣어줘',
        '카메라는 매 컷마다 천천히 줌인 또는 줌아웃하고, 컷 전환은 단어 등장보다 2프레임 먼저'
      ]
    },
    'watercolor': {
      head: 'Use the watercolor skill.',
      what: '빈 냉압수채화지에서 채워지는 수채화 스토리북 애니메이션',
      rules: [
        '세피아 잉크 선을 먼저 그리고, 색은 물감 방울이 떨어진 자리에서 번지게 해줘',
        '마른 가장자리는 진하게, 물감이 겹치는 곳은 젖어 있을 때 섞이게 해줘',
        '화면 문구는 물감처럼 한 글자씩 그려지게 해줘',
        '물감 조각은 움직일 때도 색을 유지하고 미세하게 떨리게(boiling) 해줘'
      ]
    },
    'painted-cinema': {
      head: 'Use the painted-cinema skill.',
      what: '움직이는 명화 — 샷마다 유화 1장, 임파스토 붓터치로 다시 칠해지는 애니메이션',
      rules: [
        '샷마다 그림 1장을 만들어줘: 하늘 · 능선 · 들판 · 주제 오브젝트가 들어간 유화',
        '붓터치는 거친 것에서 고운 순서로 화면을 다시 칠하고, 다음 샷은 페인트오버로 덮어줘',
        '미세한 바람, 빛의 흔들림, 먼지가 항상 살아 있게 해줘',
        '카메라는 푸시·팬으로 천천히 움직이고, 자막은 그림 하단에 얹어줘'
      ]
    },
    'continuous-one-take': {
      head: 'Use the animation-styles(color-cutout 또는 watercolor) 스킬 또는 painter 스킬.',
      what: '끊기지 않는 원테이크 — 하드 컷 없이 한 장면에서 다음 장면으로 이어지는 모션 애니메이션',
      rules: [
        '하드 컷은 0회. 장면 1→2→3→4→5가 하나의 리본 경로로 물리적으로 연결되게 해줘',
        '카메라는 강조 오브젝트(여행자)를 계속 추적하고, 장면을 지날 때 잠깐 머물다 이어서 이동해줘',
        '장면 전환은 매치컷·형태 변형으로만: 원 → 사각형 → 아이콘 → 체크로 자연스럽게 변신하게 해줘',
        '시작 프레임과 끝 프레임이 이어져 루프로 돌려도 끊기지 않게 해줘'
      ]
    }
  };

  function buildPrompts(pkg, dur, ratio) {
    return STYLES.map(function (st) {
      var r = STYLE_RULES[st.id];
      var lines = [];
      lines.push(r.head + ' [' + ratio + '] ' + (ratio === '9:16' ? '세로' : ratio === '16:9' ? '가로' : '인스타 4:5') + ' · [' + dur + ']초 쇼츠');
      lines.push(r.what);
      lines.push('');
      lines.push('주제: [' + pkg.topic + ']');
      lines.push('후킹 한 줄: "' + pkg.hook + '"');
      lines.push('연출 규칙:');
      r.rules.forEach(function (rule) { lines.push('- [' + rule + ']'); });
      lines.push('');
      lines.push('[컷]');
      pkg.cuts.forEach(function (c, i) {
        lines.push('[' + (i + 1) + '컷 · ' + c.start + '~' + c.end + '초 · ' + c.role + '] 화면 문구: "' + c.label + '"');
        lines.push('  장면: ' + c.visual);
        lines.push('  카메라: ' + c.camera);
        lines.push('  내레이션: ' + c.kr);
      });
      lines.push('');
      lines.push('마무리: 마지막 프레임을 확인하고, 화면 문구가 9단어를 넘지 않게 줄여서 렌더해줘.');
      return { style: st, text: lines.join('\n') };
    });
  }

  /* ── DOM: 프리셋·스타일·체크·스킬 렌더 ──────────────── */
  var toastTimer = null;
  function toast(msg) {
    var el = $('toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1900);
  }
  function copyText(text, okMsg) {
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast(okMsg); } catch (e) { toast('복사에 실패했습니다. 직접 선택해 복사해 주세요.'); }
      ta.remove();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast(okMsg); }, fallback);
    } else fallback();
  }

  function renderPresets() {
    $('presets').innerHTML = PRESETS.map(function (p) {
      return '<button type="button" class="preset" data-preset="' + p.id + '" aria-pressed="' + (state.presetId === p.id ? 'true' : 'false') + '">' + esc(p.chip) + '</button>';
    }).join('');
  }

  function renderStyleCards() {
    $('style-list').innerHTML = STYLES.map(function (s) {
      var sw = s.id === 'paper-cutout' ? 'sw-paper' : s.id === 'watercolor' ? 'sw-water' : s.id === 'painted-cinema' ? 'sw-paint' : 'sw-take';
      return '<button type="button" class="style-card" role="radio" data-style="' + s.id + '" aria-checked="' + (state.style === s.id ? 'true' : 'false') + '">' +
        '<span class="style-swatch ' + sw + '" aria-hidden="true"></span>' +
        '<span class="style-body"><b>' + s.num + ' ' + esc(s.name) + '</b><code>' + s.id + '</code><span>' + esc(s.desc) + '</span></span>' +
        '<span class="style-check" aria-hidden="true">✓</span></button>';
    }).join('');
  }

  function renderChecks() {
    $('checks').innerHTML = CHECKS.map(function (c, i) {
      var on = !!state.checks[c.id];
      return '<li class="check-item' + (on ? ' checked' : '') + '" data-check-item="' + c.id + '">' +
        '<span class="check-box"><input type="checkbox" id="chk-' + c.id + '" data-check="' + c.id + '"' + (on ? ' checked' : '') + '><span aria-hidden="true">✓</span></span>' +
        '<div class="check-body">' +
        '<h3><label for="chk-' + c.id + '">' + (i + 1) + '. ' + esc(c.title) + '</label><small>' + esc(c.sub) + '</small></h3>' +
        '<p class="why">' + esc(c.why) + '</p>' +
        '<div class="fix"><p><b>처방</b> · ' + esc(c.fix) + '</p>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-fix-style="' + c.style + '">▶ ' + esc(c.styleName) + ' 미리보기</button></div>' +
        '</div></li>';
    }).join('');
    updateCheckScore();
  }

  function updateCheckScore() {
    var n = 0;
    CHECKS.forEach(function (c) { if (state.checks[c.id]) n += 1; });
    var verdict = n === 0 ? 'AI 티 거의 없음 — 지금 연출 그대로 가면 됩니다.'
      : n === 1 ? '1가지 항목만 손보면 됩니다. 아래 처방 한 가지를 바로 적용하세요.'
      : n === 2 ? '슬라이드 느낌이 조금 남았습니다. 처방 두 가지를 적용하세요.'
      : n === 3 ? '발표자료처럼 보입니다. 처방 세 가지를 위에서부터 적용하세요.'
      : '완전한 AI 슬라이드쇼입니다. 스타일 미리보기로 차이를 먼저 확인하세요.';
    var el = $('check-score');
    if (!el) return;
    el.innerHTML = '<div class="check-meter" style="--p:' + (n * 20) + '"><span>' + n + '/5</span></div>' +
      '<div class="check-verdict"><b>' + esc(verdict) + '</b><p>내 영상에 해당하는 항목 ' + n + '개 · 남은 처방 ' + (5 - n) + '개</p></div>';
  }

  function renderSkills() {
    $('skills-grid').innerHTML = SKILLS.map(function (s, i) {
      return '<article class="skill-card">' +
        '<div class="skill-top"><h3 class="skill-name">' + esc(s.name) + '<code>' + esc(s.repo) + '</code></h3>' +
        '<span class="skill-stars' + (s.stars ? '' : ' zero') + '">★ ' + s.stars + '</span></div>' +
        '<p class="skill-desc">' + esc(s.desc) + '</p>' +
        '<p class="skill-use">' + esc(s.use) + '</p>' +
        '<div class="skill-cmd"><code>' + esc(s.cmd) + '</code><button type="button" class="btn btn-sm" data-copy-cmd="' + i + '">복사</button></div>' +
        '<div class="skill-foot"><span class="skill-tag">' + esc(s.tag) + '</span>' +
        '<a class="skill-link" href="' + s.url + '" target="_blank" rel="noopener noreferrer">저장소 열기 ↗</a></div>' +
        '</article>';
    }).join('');
  }

  /* ── 스토리보드/대본 DOM 갱신 ───────────────────────── */
  function renderStory() {
    var pkg = state.pkg;
    var ranges = DURATIONS[state.dur];
    $('story-topic-label').textContent = pkg.topic;
    $('sb-duration').textContent = state.dur + '초 · 5컷';
    $('print-meta').textContent = pkg.topic + ' · ' + state.dur + '초 · ' + state.ratio + ' · 5컷';

    $('cuts').innerHTML = pkg.cuts.map(function (c, i) {
      var col = ROLE_COLORS[c.role] || '#bf3a2b';
      return '<li class="cut" style="--role:' + col + '">' +
        '<div class="cut-top"><span class="cut-range">' + c.start + '~' + c.end + '초</span><span class="cut-role">' + esc(c.role) + '</span></div>' +
        '<h3>' + esc(c.label) + '</h3>' +
        '<dl><dt>장면</dt><dd>' + esc(c.visual) + '</dd>' +
        '<dt>카메라</dt><dd>' + esc(c.camera) + '</dd>' +
        '<dt>내레이션</dt><dd class="kr">' + esc(c.kr) + '</dd></dl>' +
        '</li>';
    }).join('');

    renderNarration();

    $('prompts').innerHTML = buildPrompts(pkg, state.dur, state.ratio).map(function (p, i) {
      return '<div class="prompt-card">' +
        '<div class="prompt-head"><div><b>' + esc(p.style.num + ' ' + p.style.name) + '</b><code>' + p.style.repo + '</code></div>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-copy-prompt="' + i + '">복사</button></div>' +
        '<pre class="prompt-text" tabindex="0" aria-label="' + esc(p.style.name) + ' 완성 프롬프트">' + esc(p.text) + '</pre></div>';
    }).join('');
  }

  function renderNarration() {
    var pkg = state.pkg;
    var lang = state.lang;
    $('narration').innerHTML = pkg.cuts.map(function (c) {
      var text = lang === 'ko' ? c.kr : c.en;
      var tag = lang === 'ko' ? c.role : ROLE_EN[c.role];
      return '<div class="nar-line" data-lang="' + lang + '">' +
        '<span class="nar-time">' + c.start + '~' + c.end + '초<br>' + esc(tag) + '</span>' +
        '<p class="nar-text">' + esc(text) + '</p></div>';
    }).join('');
    Array.prototype.forEach.call(document.querySelectorAll('#lang-seg button'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === lang ? 'true' : 'false');
    });
  }

  function narrationTextAll() {
    var pkg = state.pkg;
    var ko = pkg.cuts.map(function (c) { return c.start + '~' + c.end + '초 (' + c.role + ') ' + c.kr; }).join('\n');
    var en = pkg.cuts.map(function (c) { return c.start + '-' + c.end + 's (' + ROLE_EN[c.role] + ') ' + c.en; }).join('\n');
    return '[' + pkg.topic + ' · ' + state.dur + '초]\n\n[한국어 내레이션]\n' + ko + '\n\n[English narration]\n' + en;
  }

  function renderStageMeta() {
    var s = STYLES.filter(function (x) { return x.id === state.style; })[0];
    $('stage-tag').textContent = s.num + ' ' + s.name + ' · ' + s.id;
    $('stage-desc').textContent = s.desc + ' 스킬 저장소: ' + s.repo;
    Array.prototype.forEach.call(document.querySelectorAll('#style-list .style-card'), function (c) {
      c.setAttribute('aria-checked', c.getAttribute('data-style') === state.style ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#presets .preset'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-preset') === state.presetId ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('.seg [data-ratio]'), function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-ratio') === state.ratio ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('#dur-seg [data-dur]'), function (b) {
      b.setAttribute('aria-pressed', Number(b.getAttribute('data-dur')) === state.dur ? 'true' : 'false');
    });
  }

  /* ── 캔버스 공통 ────────────────────────────────────── */
  var LOOP = 12;
  var BEATS = [0, 0.2, 0.4667, 0.7333, 0.8667, 1];
  var RATIOS = { '9:16': [540, 960], '16:9': [960, 540], '4:5': [600, 750] };
  var FONT_SANS = '"Pretendard Variable", Pretendard, -apple-system, "Apple SD Gothic Neo", "Noto Sans CJK KR", "Malgun Gothic", sans-serif';
  var FONT_SERIF = '"Nanum Myeongjo", "Noto Serif KR", "AppleMyungjo", Batang, Georgia, serif';
  var canvas = $('canvas');
  var ctx = canvas.getContext('2d');
  var cache = { tex: {}, ink: {}, paint: {}, blooms: null, bloomsKey: '' };
  function clearCaches() { cache.tex = {}; cache.ink = {}; cache.paint = {}; cache.blooms = null; cache.bloomsKey = ''; }

  function beatIndex(p) { for (var i = 4; i >= 0; i--) { if (p >= BEATS[i]) return i; } return 0; }
  function beatLocal(p, i) { return clamp((p - BEATS[i]) / (BEATS[i + 1] - BEATS[i]), 0, 1); }
  function makeCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function wrapLines(c, text, maxW, font) {
    c.font = font;
    var words = String(text).split(/\s+/).filter(Boolean);
    var lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var wd = words[i];
      if (c.measureText(wd).width > maxW) {
        var pieces = [], chunk = '';
        for (var k = 0; k < wd.length; k++) {
          if (c.measureText(chunk + wd[k]).width > maxW && chunk) { pieces.push(chunk); chunk = wd[k]; } else chunk += wd[k];
        }
        if (chunk) pieces.push(chunk);
        words.splice.apply(words, [i, 1].concat(pieces));
        i -= 1; continue;
      }
      var t = cur ? cur + ' ' + wd : wd;
      if (c.measureText(t).width <= maxW || !cur) cur = t;
      else { lines.push(cur); cur = wd; }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  /* ── ① 종이 오려 붙인 다큐 (paper-cutout) ────────────── */
  var PAPER_DESKS = ['cork', 'kraft', 'grid', 'felt', 'wood'];

  function getDeskTex(kind, w, h) {
    var key = 'desk_' + kind + '_' + w + 'x' + h;
    if (cache.tex[key]) return cache.tex[key];
    var c = makeCanvas(w, h), x = c.getContext('2d');
    var rng = mulberry32(hashStr(kind) + w * 7 + h);
    var i;
    if (kind === 'cork') {
      x.fillStyle = '#c8935a'; x.fillRect(0, 0, w, h);
      for (i = 0; i < 1600; i++) {
        var r = 0.6 + rng() * 2.4;
        x.fillStyle = rng() < 0.55 ? 'rgba(96,62,28,' + (0.12 + rng() * 0.3) + ')' : 'rgba(244,206,152,' + (0.12 + rng() * 0.22) + ')';
        x.beginPath(); x.ellipse(rng() * w, rng() * h, r, r * (0.6 + rng() * 0.6), rng() * 3, 0, Math.PI * 2); x.fill();
      }
      for (i = 0; i < 24; i++) {
        var bx = rng() * w, by = rng() * h, br = 40 + rng() * 90;
        var g = x.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(0, 'rgba(90,55,20,.08)'); g.addColorStop(1, 'rgba(90,55,20,0)');
        x.fillStyle = g; x.fillRect(bx - br, by - br, br * 2, br * 2);
      }
    } else if (kind === 'kraft') {
      x.fillStyle = '#c9a375'; x.fillRect(0, 0, w, h);
      for (i = 0; i < 90; i++) {
        x.strokeStyle = 'rgba(95,65,28,' + (0.05 + rng() * 0.08) + ')'; x.lineWidth = 1 + rng();
        var y0 = rng() * h; x.beginPath(); x.moveTo(-10, y0);
        for (var xx = 0; xx <= w + 10; xx += 24) x.lineTo(xx, y0 + Math.sin(xx * 0.02 + i) * 6 + (rng() - 0.5) * 6);
        x.stroke();
      }
      for (i = 0; i < 700; i++) { x.fillStyle = rng() < 0.5 ? 'rgba(255,235,200,.14)' : 'rgba(100,70,35,.12)'; x.fillRect(rng() * w, rng() * h, 1.5, 1.5); }
    } else if (kind === 'grid') {
      x.fillStyle = '#f3eedf'; x.fillRect(0, 0, w, h);
      var stepG = Math.max(18, Math.round(Math.min(w, h) / 24));
      for (i = 0; i <= w; i += stepG) {
        var heavy = Math.round(i / stepG) % 5 === 0;
        x.strokeStyle = heavy ? 'rgba(110,100,82,.34)' : 'rgba(110,100,82,.16)'; x.lineWidth = heavy ? 1.6 : 1;
        x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke();
      }
      for (i = 0; i <= h; i += stepG) {
        var heavy2 = Math.round(i / stepG) % 5 === 0;
        x.strokeStyle = heavy2 ? 'rgba(110,100,82,.34)' : 'rgba(110,100,82,.16)'; x.lineWidth = heavy2 ? 1.6 : 1;
        x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke();
      }
      x.strokeStyle = 'rgba(190,84,66,.32)'; x.lineWidth = 2; x.beginPath(); x.moveTo(w * 0.1, 0); x.lineTo(w * 0.1, h); x.stroke();
      for (i = 0; i < 300; i++) { x.fillStyle = 'rgba(120,105,80,.05)'; x.fillRect(rng() * w, rng() * h, 2, 2); }
    } else if (kind === 'felt') {
      x.fillStyle = '#41614f'; x.fillRect(0, 0, w, h);
      for (i = 0; i < 2200; i++) {
        x.fillStyle = rng() < 0.5 ? 'rgba(28,48,36,' + (0.15 + rng() * 0.25) + ')' : 'rgba(110,150,126,' + (0.1 + rng() * 0.22) + ')';
        x.beginPath(); x.arc(rng() * w, rng() * h, 0.6 + rng() * 1.8, 0, Math.PI * 2); x.fill();
      }
    } else {
      x.fillStyle = '#a8723f'; x.fillRect(0, 0, w, h);
      for (i = 0; i < 80; i++) {
        x.strokeStyle = rng() < 0.5 ? 'rgba(74,42,16,' + (0.08 + rng() * 0.16) + ')' : 'rgba(240,200,150,' + (0.05 + rng() * 0.1) + ')';
        x.lineWidth = 1 + rng() * 2.4;
        var yy = rng() * h; x.beginPath(); x.moveTo(-10, yy);
        for (var x2 = 0; x2 <= w + 10; x2 += 30) x.lineTo(x2, yy + Math.sin(x2 * 0.014 + i * 1.7) * 10 + (rng() - 0.5) * 5);
        x.stroke();
      }
      for (i = 0; i < 4; i++) {
        var kx = rng() * w, ky = rng() * h;
        x.strokeStyle = 'rgba(60,32,10,.22)'; x.lineWidth = 2;
        for (var kk = 1; kk <= 3; kk++) { x.beginPath(); x.ellipse(kx, ky, 6 * kk, 3 * kk, 0.3, 0, Math.PI * 2); x.stroke(); }
      }
    }
    var vg = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(30,18,8,.3)');
    x.fillStyle = vg; x.fillRect(0, 0, w, h);
    cache.tex[key] = c; return c;
  }

  function pshape(drawPath, fill, white, blur, off) {
    white = white == null ? 6 : white;
    ctx.save();
    ctx.shadowColor = 'rgba(35,20,8,.32)'; ctx.shadowBlur = blur == null ? 9 : blur; ctx.shadowOffsetY = off == null ? 4 : off;
    ctx.strokeStyle = '#fdfaf1'; ctx.lineWidth = white * 2; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    drawPath(); ctx.stroke();
    ctx.restore();
    ctx.save(); drawPath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  }
  function ePath(cx, cy, rx, ry, rot) { ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, rot || 0, 0, Math.PI * 2); }
  function rPath(x, y, w, h, r) { rr(ctx, x, y, w, h, r || 2); }
  function pPath(pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }

  function paperArt(kind, cx, cy, s, ts) {
    var cream = '#f4ecdb', ink = '#2a241d', acc = '#bf3a2b', green = '#5f7d4a', blue = '#7fa3b5', ochre = '#d69a3c';
    var i, a;
    if (kind === 'mold') {
      pshape(function () { rPath(cx - s * 0.40, cy - s * 0.36, s * 0.80, s * 0.64, s * 0.03); }, '#ebe1cc', 5);
      pshape(function () { rPath(cx - s * 0.33, cy - s * 0.29, s * 0.66, s * 0.50, s * 0.01); }, blue, 0, 0, 0);
      pshape(function () { rPath(cx - s * 0.02, cy - s * 0.29, s * 0.04, s * 0.50, 1); }, '#ebe1cc', 0, 2, 1);
      pshape(function () { rPath(cx - s * 0.33, cy - s * 0.06, s * 0.66, s * 0.04, 1); }, '#ebe1cc', 0, 2, 1);
      [[-0.24, -0.02], [-0.12, 0.10], [0.08, -0.18]].forEach(function (p) {
        pshape(function () { ctx.beginPath(); ctx.ellipse(cx + p[0] * s, cy + p[1] * s, s * 0.028, s * 0.042, 0.2, 0, Math.PI * 2); }, '#cfe5ee', 2, 4, 2);
      });
      [[0.26, 0.20, 0.075], [0.16, 0.24, 0.06], [0.31, 0.10, 0.05], [0.22, 0.13, 0.045], [0.36, 0.20, 0.038]].forEach(function (p, idx) {
        pshape(function () { ePath(cx + p[0] * s, cy + p[1] * s, s * p[2], s * p[2] * 0.88, idx); }, idx % 2 ? '#48583d' : '#5e7450', 4, 6, 3);
      });
      pshape(function () { rPath(cx - s * 0.52, cy + s * 0.02, s * 0.17, s * 0.28, s * 0.03); }, acc, 4);
      pshape(function () { rPath(cx - s * 0.48, cy - s * 0.06, s * 0.09, s * 0.1, s * 0.015); }, ink, 4);
      pshape(function () { pPath([[cx - s * 0.47, cy - s * 0.06], [cx - s * 0.34, cy - s * 0.05], [cx - s * 0.46, cy - s * 0.14]]); }, ink, 4);
    } else if (kind === 'chip') {
      pshape(function () { ePath(cx - s * 0.08, cy + s * 0.12, s * 0.2, s * 0.16, -0.1); }, cream, 5);
      [[-0.30, -0.12], [-0.12, -0.24], [0.08, -0.25], [0.24, -0.14]].forEach(function (p, idx) {
        pshape(function () { ePath(cx + p[0] * s - s * 0.06, cy + p[1] * s, s * 0.075, s * 0.095, idx * 0.4 - 0.5); }, cream, 5);
      });
      ctx.save(); ctx.translate(cx + s * 0.24, cy + s * 0.04); ctx.rotate(-0.5);
      pshape(function () { rr(ctx, -s * 0.14, -s * 0.055, s * 0.28, s * 0.11, s * 0.055); }, '#2e3941', 4);
      ctx.restore();
      ctx.save();
      for (a = 0; a < 3; a++) { ctx.strokeStyle = '#fdfaf1'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx + s * 0.30, cy - s * 0.02, s * 0.10 + a * s * 0.085, -0.9, 0.5); ctx.stroke(); }
      for (a = 0; a < 3; a++) { ctx.strokeStyle = acc; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.arc(cx + s * 0.30, cy - s * 0.02, s * 0.10 + a * s * 0.085, -0.9, 0.5); ctx.stroke(); }
      ctx.restore();
      pshape(function () { rPath(cx - s * 0.46, cy - s * 0.30, s * 0.075, s * 0.26, s * 0.036); }, '#ffffff', 4);
      pshape(function () { ePath(cx - s * 0.422, cy - s * 0.02, s * 0.055, s * 0.055, 0); }, acc, 4);
    } else if (kind === 'study') {
      pshape(function () { pPath([[cx - s * 0.44, cy - s * 0.04], [cx - s * 0.04, cy - s * 0.14], [cx - s * 0.04, cy + s * 0.20], [cx - s * 0.44, cy + s * 0.28]]); }, cream, 5);
      pshape(function () { pPath([[cx + s * 0.44, cy - s * 0.04], [cx + s * 0.04, cy - s * 0.14], [cx + s * 0.04, cy + s * 0.20], [cx + s * 0.44, cy + s * 0.28]]); }, '#f1e7d4', 5);
      ctx.save(); ctx.strokeStyle = 'rgba(70,58,44,.5)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(cx - s * 0.37, cy + s * 0.02 + i * s * 0.07); ctx.lineTo(cx - s * 0.12, cy - s * 0.03 + i * s * 0.07); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + s * 0.12, cy - s * 0.03 + i * s * 0.07); ctx.lineTo(cx + s * 0.37, cy + s * 0.02 + i * s * 0.07); ctx.stroke();
      }
      ctx.restore();
      pshape(function () { ePath(cx + s * 0.32, cy - s * 0.30, s * 0.16, s * 0.16, 0); }, acc, 5);
      pshape(function () { ePath(cx + s * 0.32, cy - s * 0.30, s * 0.11, s * 0.11, 0); }, '#fff8ec', 0, 0, 0);
      ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = s * 0.03; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(cx + s * 0.32, cy - s * 0.30); ctx.lineTo(cx + s * 0.32, cy - s * 0.385); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + s * 0.32, cy - s * 0.30); ctx.lineTo(cx + s * 0.385, cy - s * 0.27); ctx.stroke();
      ctx.restore();
      pshape(function () { rPath(cx + s * 0.285, cy - s * 0.50, s * 0.07, s * 0.05, 2); }, ink, 3);
      ctx.save(); ctx.translate(cx - s * 0.28, cy + s * 0.36); ctx.rotate(-0.3);
      pshape(function () { rPath(-s * 0.18, -s * 0.035, s * 0.36, s * 0.07, 2); }, ochre, 4);
      ctx.restore();
    } else if (kind === 'tea') {
      pshape(function () { ePath(cx, cy + s * 0.26, s * 0.34, s * 0.06, 0); }, '#e6dbc4', 5);
      ctx.save();
      ctx.strokeStyle = '#fdfaf1'; ctx.lineWidth = s * 0.11; ctx.beginPath(); ctx.arc(cx + s * 0.20, cy + s * 0.07, s * 0.085, -1.1, 1.3); ctx.stroke();
      ctx.strokeStyle = cream; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(cx + s * 0.20, cy + s * 0.07, s * 0.085, -1.1, 1.3); ctx.stroke();
      ctx.restore();
      pshape(function () { pPath([[cx - s * 0.24, cy - s * 0.08], [cx + s * 0.24, cy - s * 0.08], [cx + s * 0.17, cy + s * 0.22], [cx - s * 0.17, cy + s * 0.22]]); }, cream, 5);
      pshape(function () { ePath(cx, cy - s * 0.08, s * 0.24, s * 0.055, 0); }, '#b5652f', 4);
      ctx.save(); ctx.strokeStyle = 'rgba(120,108,92,.65)'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
      for (i = 0; i < 3; i++) {
        var sx = cx - s * 0.12 + i * s * 0.12, off = Math.sin(ts * 2.4 + i * 1.7) * s * 0.025;
        ctx.beginPath(); ctx.moveTo(sx, cy - s * 0.18); ctx.bezierCurveTo(sx - s * 0.05, cy - s * 0.26 + off, sx + s * 0.06, cy - s * 0.32 + off, sx - s * 0.01, cy - s * 0.42 + off); ctx.stroke();
      }
      ctx.restore();
      ctx.save(); ctx.translate(cx - s * 0.34, cy + s * 0.16); ctx.rotate(-0.6);
      pshape(function () { ctx.beginPath(); ctx.ellipse(0, 0, s * 0.10, s * 0.045, 0, 0, Math.PI * 2); }, green, 4);
      ctx.restore();
    } else {
      pshape(function () { rPath(cx - s * 0.34, cy - s * 0.14, s * 0.68, s * 0.46, s * 0.04); }, cream, 5);
      pshape(function () { pPath([[cx - s * 0.06, cy + s * 0.01], [cx - s * 0.06, cy + s * 0.25], [cx + s * 0.18, cy + s * 0.13]]); }, acc, 0, 3, 2);
      ctx.save(); ctx.translate(cx - s * 0.34, cy - s * 0.17); ctx.rotate(-0.16);
      pshape(function () { rPath(0, -s * 0.13, s * 0.68, s * 0.12, s * 0.02); }, '#2a241d', 5);
      ctx.fillStyle = cream;
      for (i = 0; i < 5; i++) { ctx.save(); ctx.transform(1, 0, -0.35, 1, i * s * 0.145 + s * 0.03, 0); ctx.fillRect(0, -s * 0.11, s * 0.05, s * 0.08); ctx.restore(); }
      ctx.restore();
      pshape(function () {
        ctx.beginPath();
        for (var k = 0; k < 10; k++) { var rr2 = k % 2 ? s * 0.055 : s * 0.12, an = -Math.PI / 2 + k * Math.PI / 5; var px = cx + s * 0.34 + Math.cos(an) * rr2, py = cy - s * 0.32 + Math.sin(an) * rr2; if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
        ctx.closePath();
      }, ochre, 4);
    }
  }

  function drawPaperTag(text, x, y, rot, bg, color, fontPx) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    fontPx = Math.round(fontPx);
    ctx.font = '800 ' + fontPx + 'px ' + FONT_SANS;
    var tw = ctx.measureText(text).width;
    var pw = tw + fontPx * 0.9, ph = fontPx * 1.72;
    ctx.save(); ctx.shadowColor = 'rgba(25,14,6,.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4; ctx.fillStyle = '#fdfaf1';
    rr(ctx, -fontPx * 0.26, -ph / 2, pw + fontPx * 0.5, ph, 5); ctx.fill(); ctx.restore();
    ctx.fillStyle = bg; rr(ctx, -fontPx * 0.16, -ph / 2 + fontPx * 0.11, pw + fontPx * 0.32, ph - fontPx * 0.22, 4); ctx.fill();
    ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, fontPx * 0.08, 1);
    ctx.restore();
  }

  function drawPaperTiles(label, box, beatStartStep, curStep, vertical) {
    var fontPx = box.font, font, lines, i, k, gap, padX;
    var maxLines = vertical ? 3 : 4;
    for (var attempt = 0; attempt < 10; attempt++) {
      gap = fontPx * 0.24; padX = fontPx * 0.32;
      font = '800 ' + Math.round(fontPx) + 'px ' + FONT_SANS;
      lines = wrapLines(ctx, label, box.maxW * 0.86, font);
      var ok = lines.length <= maxLines;
      if (ok) {
        for (var li = 0; li < lines.length; li++) {
          var lts = lines[li].split(' ').filter(Boolean);
          var lw2 = gap * Math.max(0, lts.length - 1);
          for (var lk = 0; lk < lts.length; lk++) lw2 += ctx.measureText(lts[lk]).width + padX * 2;
          if (lw2 > box.maxW) { ok = false; break; }
        }
      }
      if (ok || fontPx < box.font * 0.55) break;
      fontPx *= 0.92;
    }
    gap = fontPx * 0.24; padX = fontPx * 0.32;
    font = '800 ' + Math.round(fontPx) + 'px ' + FONT_SANS;
    ctx.font = font;
    var lineH = fontPx * 1.62;
    var tokensAll = [];
    lines.forEach(function (line) { line.split(' ').forEach(function (tok) { if (tok) tokensAll.push(tok); }); });
    var totalTokens = tokensAll.length;
    var ti = 0;
    for (i = 0; i < lines.length; i++) {
      var toks = lines[i].split(' ').filter(Boolean);
      var widths = toks.map(function (tk) { return ctx.measureText(tk).width + padX * 2; });
      var lineW = widths.reduce(function (a, b) { return a + b; }, 0) + gap * Math.max(0, toks.length - 1);
      var x = box.x + (box.maxW - lineW) / 2;
      for (k = 0; k < toks.length; k++) {
        var appear = beatStartStep + 1 + ti;
        ti += 1;
        var dt = curStep - appear;
        var tw = widths[k], th = fontPx * 1.36;
        var cx = x + tw / 2, cy = box.y + i * lineH + lineH / 2;
        x += tw + gap;
        if (dt < 0) continue;
        var sc = dt === 0 ? 0.72 : dt === 1 ? 1.07 : 1;
        var yoff = dt === 0 ? fontPx * 0.5 : dt === 1 ? -fontPx * 0.07 : 0;
        var rot = ((ti % 2 ? 1 : -1) * (1.6 + (ti % 3) * 0.5)) * Math.PI / 180 * (dt < 2 ? 1.9 : 1);
        var isLast = ti === totalTokens;
        ctx.save();
        ctx.translate(cx, cy + yoff); ctx.rotate(rot); ctx.scale(sc, sc);
        ctx.save(); ctx.shadowColor = 'rgba(25,14,6,.4)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5; ctx.fillStyle = '#fdfaf1';
        rr(ctx, -tw / 2 - 5, -th / 2 - 5, tw + 10, th + 10, 4); ctx.fill(); ctx.restore();
        ctx.fillStyle = isLast ? '#bf3a2b' : '#fbf6e8'; rr(ctx, -tw / 2, -th / 2, tw, th, 3); ctx.fill();
        ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = isLast ? '#fff' : '#26201a';
        ctx.fillText(toks[k], 0, fontPx * 0.05);
        ctx.restore();
      }
    }
  }

  function renderPaper(t) {
    var w = canvas.width, h = canvas.height, pkg = state.pkg;
    var STEP = 1 / 16;
    var ts = Math.floor(t / STEP) * STEP;
    var p = (ts % LOOP) / LOOP;
    var bi = beatIndex(p), cut = pkg.cuts[bi];
    var vertical = h >= w;
    var curStep = Math.floor((ts % LOOP) / STEP + 1e-6);

    ctx.drawImage(getDeskTex(PAPER_DESKS[bi % PAPER_DESKS.length], w, h), 0, 0);

    // 16fps 계단식 카메라 줌인
    ctx.save();
    var zoom = 1 + 0.12 * p;
    ctx.translate(w / 2, h / 2); ctx.scale(zoom, zoom); ctx.translate(-w / 2, -h / 2);

    var card, wordBox;
    if (vertical) {
      card = { x: w * 0.09, y: h * 0.155, w: w * 0.82, h: h * 0.43 };
      wordBox = { x: w * 0.09, y: h * 0.628, maxW: w * 0.82, font: w * 0.094 };
    } else {
      card = { x: w * 0.055, y: h * 0.115, w: w * 0.455, h: h * 0.75 };
      wordBox = { x: w * 0.545, y: h * 0.29, maxW: w * 0.415, font: w * 0.058 };
    }
    var rot = (bi % 2 ? 1 : -1) * 0.022;
    ctx.save(); ctx.translate(card.x + card.w / 2, card.y + card.h / 2); ctx.rotate(rot);
    ctx.save(); ctx.shadowColor = 'rgba(25,14,6,.4)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 9; ctx.fillStyle = '#fcf9f0';
    rr(ctx, -card.w / 2 - 8, -card.h / 2 - 8, card.w + 16, card.h + 16, 4); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#f7f0df'; rr(ctx, -card.w / 2, -card.h / 2, card.w, card.h, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(120,100,70,.08)'; ctx.lineWidth = 1;
    for (var ly = -card.h / 2 + 18; ly < card.h / 2; ly += 26) { ctx.beginPath(); ctx.moveTo(-card.w / 2 + 10, ly); ctx.lineTo(card.w / 2 - 10, ly); ctx.stroke(); }
    ctx.save(); ctx.fillStyle = 'rgba(226,206,158,.85)'; ctx.translate(-card.w / 2 + 34, -card.h / 2 + 2); ctx.rotate(-0.55); ctx.fillRect(-26, -13, 52, 26); ctx.restore();
    ctx.save(); ctx.fillStyle = 'rgba(226,206,158,.85)'; ctx.translate(card.w / 2 - 34, -card.h / 2 + 2); ctx.rotate(0.55); ctx.fillRect(-26, -13, 52, 26); ctx.restore();
    ctx.restore();

    var icx = card.x + card.w / 2, icy = card.y + card.h / 2;
    var s = Math.min(card.w, card.h) * 0.78;
    ctx.save(); ctx.translate(icx, icy); ctx.rotate(rot); ctx.translate(-icx, -icy);
    paperArt(pkg.art, icx, icy, s, ts);
    ctx.restore();

    drawPaperTag('CUT ' + (bi + 1) + ' · ' + cut.role, vertical ? w * 0.085 : w * 0.05, vertical ? h * 0.07 : h * 0.06, -0.05, '#bf3a2b', '#fff', vertical ? w * 0.036 : w * 0.022);

    var beatStartStep = Math.round(BEATS[bi] * LOOP / STEP);
    drawPaperTiles(cut.label, wordBox, beatStartStep, curStep, vertical);

    // 하단 브랜드 띠
    var tText = 'SCENECRAFT AI · ' + (pkg.topic.length > 16 ? pkg.topic.slice(0, 16) + '…' : pkg.topic);
    var bFont = Math.round(w * (vertical ? 0.027 : 0.017));
    ctx.save();
    ctx.font = '700 ' + bFont + 'px ' + FONT_SANS;
    var bw = Math.min(w * 0.84, ctx.measureText(tText).width + bFont * 1.6);
    ctx.fillStyle = 'rgba(251,247,238,.85)'; rr(ctx, w / 2 - bw / 2, h - h * 0.062, bw, bFont * 1.9, bFont);
    ctx.fill();
    ctx.fillStyle = '#3a332a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(tText, w / 2, h - h * 0.062 + bFont * 0.98, bw - bFont);
    ctx.restore();

    ctx.restore();
  }

  /* ── ② 빈 종이에서 채워지는 수채화 (watercolor) ──────── */
  var WC_PALETTE = [[61, 90, 128], [201, 138, 46], [180, 83, 92], [92, 125, 74], [63, 125, 122]];

  function getWcPaper(w, h) {
    var key = 'wc_' + w + 'x' + h;
    if (cache.tex[key]) return cache.tex[key];
    var c = makeCanvas(w, h), x = c.getContext('2d');
    x.fillStyle = '#f7f3e9'; x.fillRect(0, 0, w, h);
    var rng = mulberry32(77), i;
    for (i = 0; i < 70; i++) {
      var r = 40 + rng() * 160, gx = rng() * w, gy = rng() * h;
      var g = x.createRadialGradient(gx, gy, 0, gx, gy, r);
      var dark = rng() < 0.5;
      g.addColorStop(0, dark ? 'rgba(210,198,172,.10)' : 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(gx - r, gy - r, r * 2, r * 2);
    }
    for (i = 0; i < 7000; i++) {
      x.fillStyle = rng() < 0.5 ? 'rgba(120,104,80,' + (0.03 + rng() * 0.06) + ')' : 'rgba(255,255,255,' + (0.1 + rng() * 0.2) + ')';
      x.fillRect(rng() * w, rng() * h, 1 + rng() * 1.4, 1 + rng() * 1.4);
    }
    for (i = 0; i < 500; i++) {
      x.strokeStyle = 'rgba(130,112,86,' + (0.03 + rng() * 0.05) + ')'; x.lineWidth = 0.8;
      var fx = rng() * w, fy = rng() * h, len = 4 + rng() * 12, a = rng() * Math.PI;
      x.beginPath(); x.moveTo(fx, fy); x.lineTo(fx + Math.cos(a) * len, fy + Math.sin(a) * len); x.stroke();
    }
    var vg = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.78);
    vg.addColorStop(0, 'rgba(90,70,40,0)'); vg.addColorStop(1, 'rgba(90,70,40,.14)');
    x.fillStyle = vg; x.fillRect(0, 0, w, h);
    cache.tex[key] = c; return c;
  }

  function wcArtBox(w, h, vertical) {
    if (vertical) return { cx: w * 0.5, cy: h * 0.35, s: w * 0.62 };
    return { cx: w * 0.28, cy: h * 0.46, s: Math.min(w * 0.40, h * 0.72) };
  }

  function inkArt(g, kind, cx, cy, s) {
    g.strokeStyle = '#5b4533'; g.lineWidth = Math.max(2.4, s * 0.013); g.lineCap = 'round'; g.lineJoin = 'round';
    var i;
    function line(x1, y1, x2, y2) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
    function ell(x, y, rx, ry, rot) { g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); g.stroke(); }
    function poly(pts) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (var k = 1; k < pts.length; k++) g.lineTo(pts[k][0], pts[k][1]); g.closePath(); g.stroke(); }
    if (kind === 'mold') {
      g.strokeRect(cx - s * 0.42, cy - s * 0.36, s * 0.66, s * 0.62);
      g.strokeRect(cx - s * 0.35, cy - s * 0.29, s * 0.52, s * 0.48);
      line(cx - s * 0.09, cy - s * 0.29, cx - s * 0.09, cy + s * 0.19);
      line(cx - s * 0.35, cy - s * 0.05, cx + s * 0.17, cy - s * 0.05);
      [[0.30, 0.20, 0.07], [0.22, 0.27, 0.05], [0.37, 0.10, 0.045], [0.27, 0.11, 0.035], [0.41, 0.23, 0.03]].forEach(function (p) { ell(cx + p[0] * s, cy + p[1] * s, s * p[2], s * p[2] * 0.85, 0.3); });
      for (i = 0; i < 8; i++) { g.beginPath(); g.arc(cx + (0.19 + (i % 4) * 0.055) * s, cy + (0.14 + Math.floor(i / 4) * 0.07) * s, s * 0.008, 0, Math.PI * 2); g.fillStyle = '#5b4533'; g.fill(); }
      g.strokeRect(cx - s * 0.54, cy + s * 0.04, s * 0.16, s * 0.26);
      g.strokeRect(cx - s * 0.50, cy - s * 0.05, s * 0.09, s * 0.09);
      poly([[cx - s * 0.48, cy - s * 0.05], [cx - s * 0.36, cy - s * 0.04], [cx - s * 0.48, cy - s * 0.13]]);
    } else if (kind === 'chip') {
      ell(cx - s * 0.08, cy + s * 0.12, s * 0.2, s * 0.16, -0.1);
      [[-0.30, -0.12], [-0.12, -0.24], [0.08, -0.25], [0.24, -0.14]].forEach(function (p, idx) { ell(cx + p[0] * s - s * 0.06, cy + p[1] * s, s * 0.075, s * 0.095, idx * 0.4 - 0.5); });
      g.save(); g.translate(cx + s * 0.24, cy + s * 0.04); g.rotate(-0.5); g.strokeRect(-s * 0.14, -s * 0.055, s * 0.28, s * 0.11); g.restore();
      for (i = 0; i < 3; i++) { g.beginPath(); g.arc(cx + s * 0.30, cy - s * 0.02, s * 0.10 + i * s * 0.085, -0.9, 0.5); g.stroke(); }
      g.strokeRect(cx - s * 0.47, cy - s * 0.32, s * 0.075, s * 0.28);
      ell(cx - s * 0.432, cy - s * 0.0, s * 0.05, s * 0.05, 0);
    } else if (kind === 'study') {
      poly([[cx - s * 0.44, cy - s * 0.04], [cx - s * 0.04, cy - s * 0.14], [cx - s * 0.04, cy + s * 0.20], [cx - s * 0.44, cy + s * 0.28]]);
      poly([[cx + s * 0.44, cy - s * 0.04], [cx + s * 0.04, cy - s * 0.14], [cx + s * 0.04, cy + s * 0.20], [cx + s * 0.44, cy + s * 0.28]]);
      for (i = 0; i < 3; i++) {
        line(cx - s * 0.37, cy + s * 0.02 + i * s * 0.07, cx - s * 0.12, cy - s * 0.03 + i * s * 0.07);
        line(cx + s * 0.12, cy - s * 0.03 + i * s * 0.07, cx + s * 0.37, cy + s * 0.02 + i * s * 0.07);
      }
      ell(cx + s * 0.32, cy - s * 0.30, s * 0.16, s * 0.16, 0);
      ell(cx + s * 0.32, cy - s * 0.30, s * 0.105, s * 0.105, 0);
      line(cx + s * 0.32, cy - s * 0.30, cx + s * 0.32, cy - s * 0.39);
      line(cx + s * 0.32, cy - s * 0.30, cx + s * 0.385, cy - s * 0.27);
      g.strokeRect(cx + s * 0.285, cy - s * 0.51, s * 0.07, s * 0.05);
      g.save(); g.translate(cx - s * 0.28, cy + s * 0.37); g.rotate(-0.3); g.strokeRect(-s * 0.18, -s * 0.035, s * 0.36, s * 0.07); g.restore();
    } else if (kind === 'tea') {
      ell(cx, cy + s * 0.26, s * 0.34, s * 0.06, 0);
      g.beginPath(); g.arc(cx + s * 0.20, cy + s * 0.07, s * 0.085, -1.1, 1.3); g.stroke();
      poly([[cx - s * 0.24, cy - s * 0.08], [cx + s * 0.24, cy - s * 0.08], [cx + s * 0.17, cy + s * 0.22], [cx - s * 0.17, cy + s * 0.22]]);
      ell(cx, cy - s * 0.08, s * 0.24, s * 0.055, 0);
      for (i = 0; i < 3; i++) {
        var sx = cx - s * 0.12 + i * s * 0.12;
        g.beginPath(); g.moveTo(sx, cy - s * 0.18); g.bezierCurveTo(sx - s * 0.05, cy - s * 0.26, sx + s * 0.06, cy - s * 0.32, sx - s * 0.01, cy - s * 0.42); g.stroke();
      }
      g.save(); g.translate(cx - s * 0.34, cy + s * 0.17); g.rotate(-0.6); g.beginPath(); g.ellipse(0, 0, s * 0.10, s * 0.045, 0, 0, Math.PI * 2); g.stroke(); g.restore();
    } else {
      g.strokeRect(cx - s * 0.34, cy - s * 0.12, s * 0.68, s * 0.44);
      poly([[cx - s * 0.06, cy + s * 0.02], [cx - s * 0.06, cy + s * 0.25], [cx + s * 0.18, cy + s * 0.13]]);
      g.save(); g.translate(cx - s * 0.34, cy - s * 0.15); g.rotate(-0.16); g.strokeRect(0, -s * 0.13, s * 0.68, s * 0.12);
      for (i = 0; i < 4; i++) line(i * s * 0.17 + s * 0.07, -s * 0.13, i * s * 0.17 - s * 0.01, -s * 0.01);
      g.restore();
      g.beginPath();
      for (var k = 0; k < 10; k++) { var rr2 = k % 2 ? s * 0.05 : s * 0.11, an = -Math.PI / 2 + k * Math.PI / 5; var px = cx + s * 0.36 + Math.cos(an) * rr2, py = cy - s * 0.34 + Math.sin(an) * rr2; if (k === 0) g.moveTo(px, py); else g.lineTo(px, py); }
      g.closePath(); g.stroke();
    }
    // 바닥 선과 풀 한 줌
    g.save(); g.globalAlpha = 0.7;
    line(cx - s * 0.62, cy + s * 0.40, cx + s * 0.62, cy + s * 0.40);
    for (i = 0; i < 9; i++) { var gx = cx - s * 0.5 + i * s * 0.12 + (i % 3) * 0.01 * s; line(gx, cy + s * 0.40, gx + (i % 2 ? 5 : -4), cy + s * 0.40 - s * 0.07); }
    g.restore();
  }

  function getInkTex(kind, w, h, vertical) {
    var key = 'ink_' + kind + '_' + w + 'x' + h;
    if (cache.ink[key]) return cache.ink[key];
    var c = makeCanvas(w, h), g = c.getContext('2d');
    var box = wcArtBox(w, h, vertical);
    inkArt(g, kind, box.cx, box.cy, box.s);
    cache.ink[key] = c; return c;
  }

  function blobPath(cx, cy, R, seed, t) {
    ctx.beginPath();
    var N = 36;
    for (var k = 0; k <= N; k++) {
      var th = k / N * Math.PI * 2;
      var wob = 1 + 0.10 * Math.sin(3 * th + seed) + 0.06 * Math.sin(5 * th + seed * 1.7 + t * 0.5) + 0.04 * Math.sin(8 * th + seed * 0.6);
      var x = cx + Math.cos(th) * R * wob, y = cy + Math.sin(th) * R * wob;
      if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function drawBloom(cx, cy, R, c, seed, t, alpha) {
    if (R < 1.2) return;
    var dark = [Math.round(c[0] * 0.62), Math.round(c[1] * 0.62), Math.round(c[2] * 0.62)];
    ctx.save();
    blobPath(cx, cy, R, seed, t);
    var g = ctx.createRadialGradient(cx - R * 0.18, cy - R * 0.22, R * 0.05, cx, cy, R * 1.04);
    g.addColorStop(0, rgba(c, 0.2 * alpha));
    g.addColorStop(0.55, rgba(c, 0.32 * alpha));
    g.addColorStop(0.86, rgba(c, 0.46 * alpha));
    g.addColorStop(1, rgba(c, 0.3 * alpha));
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.lineWidth = Math.max(2.5, R * 0.075);
    ctx.strokeStyle = rgba(dark, 0.5 * alpha);
    blobPath(cx, cy, R, seed, t); ctx.stroke();
    var rng = mulberry32(Math.floor(seed * 1000) + 9);
    for (var k = 0; k < 10; k++) {
      var a = rng() * Math.PI * 2, rr2 = R * Math.sqrt(rng()) * 0.85;
      ctx.fillStyle = rgba(dark, 0.1 * alpha);
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2, 1 + rng() * 2.2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  function wcBlooms(pkg, w, h, vertical) {
    var key = pkg.topic + '|' + pkg.art + '|' + w + 'x' + h;
    if (cache.blooms && cache.bloomsKey === key) return cache.blooms;
    var rng = mulberry32(hashStr(pkg.topic + pkg.art) + 5);
    var art = wcArtBox(w, h, vertical);
    var out = [], N = 15, j;
    for (j = 0; j < N; j++) {
      var isArt = j < 10, cx, cy, R;
      if (isArt) {
        cx = art.cx + (rng() - 0.5) * art.s * 1.15;
        cy = art.cy + (rng() - 0.5) * art.s * 0.9;
        R = Math.min(w, h) * (0.075 + rng() * 0.075);
      } else {
        cx = (vertical ? w * 0.5 : w * 0.73) + (rng() - 0.5) * (vertical ? w * 0.62 : w * 0.34);
        cy = (vertical ? h * 0.7 : h * 0.5) + (rng() - 0.5) * (vertical ? h * 0.2 : h * 0.46);
        R = Math.min(w, h) * (0.06 + rng() * 0.07);
      }
      out.push({ x: cx, y: cy, R: R, startP: 0.02 + (j / N) * 0.7 + rng() * 0.025, col: WC_PALETTE[j % WC_PALETTE.length], seed: rng() * 9 + 0.5 });
    }
    cache.blooms = out; cache.bloomsKey = key;
    return out;
  }

  function drawWcHeadline(cut, bi, local, w, h, vertical) {
    var size = vertical ? Math.min(w * 0.088, h * 0.056) : w * 0.05;
    var maxW = vertical ? w * 0.82 : w * 0.42;
    var x = vertical ? w * 0.09 : w * 0.52;
    var y = vertical ? h * 0.63 : h * 0.30;
    var font = '700 ' + Math.round(size) + 'px ' + FONT_SERIF;
    var lines;
    for (var a = 0; a < 4; a++) {
      lines = wrapLines(ctx, cut.label, maxW, font);
      if (lines.length <= (vertical ? 3 : 4)) break;
      size *= 0.86; font = '700 ' + Math.round(size) + 'px ' + FONT_SERIF;
    }
    var lineH = size * 1.32;
    var total = 0; lines.forEach(function (l) { total += l.length + 1; });
    var shown = Math.floor(total * clamp(local * 1.6 + 0.15, 0, 1));
    var bs = Math.floor(local * 8);
    var jy = Math.sin(bs * 12.9898) * 0.8;
    ctx.save();
    ctx.font = font; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    var left = 0;
    lines.forEach(function (line, li) {
      var part = line.slice(0, Math.max(0, Math.min(line.length, shown - left)));
      left += line.length + 1;
      if (!part) return;
      var yy = y + li * lineH + jy;
      ctx.fillStyle = 'rgba(91,69,51,.26)'; ctx.fillText(part, x + 1.5, yy + 1.5);
      ctx.fillStyle = '#3a2c21'; ctx.fillText(part, x, yy);
    });
    ctx.strokeStyle = 'rgba(191,58,43,.72)'; ctx.lineWidth = Math.max(3, size * 0.075); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + lines.length * lineH + 6);
    ctx.lineTo(x + Math.min(maxW, w * 0.24) * clamp(local * 1.4, 0, 1), y + lines.length * lineH + 6); ctx.stroke();
    ctx.restore();
  }

  function renderWatercolor(t) {
    var w = canvas.width, h = canvas.height, pkg = state.pkg;
    var p = (t % LOOP) / LOOP, bi = beatIndex(p), local = beatLocal(p, bi), cut = pkg.cuts[bi];
    var vertical = h >= w;

    ctx.drawImage(getWcPaper(w, h), 0, 0);

    // 세피아 잉크 선 그리기 (진행률 0~52%)
    var reveal = easeInOut(clamp(p / 0.52, 0, 1));
    if (reveal > 0) {
      var ink = getInkTex(pkg.art, w, h, vertical);
      ctx.save();
      ctx.beginPath();
      var edgeX = -12 + (w + 24) * reveal;
      ctx.moveTo(-12, -12);
      for (var yy = 0; yy <= h; yy += h / 12) ctx.lineTo(edgeX + Math.sin(yy * 0.05 + p * 24) * 9, yy);
      ctx.lineTo(-12, h + 12); ctx.closePath(); ctx.clip();
      var bs = Math.floor(t * 8);
      ctx.drawImage(ink, Math.sin(bs * 12.9898) * 0.7, Math.cos(bs * 78.233) * 0.7);
      ctx.restore();
    }

    // 물감 방울 → 젖은 번짐(블룸)
    var blooms = wcBlooms(pkg, w, h, vertical);
    for (var i = 0; i < blooms.length; i++) {
      var b = blooms[i], age = p - b.startP;
      if (age < 0) continue;
      if (age < 0.03) {
        var k = age / 0.03;
        var dy = lerp(-26, b.y, k * k);
        ctx.save(); ctx.fillStyle = rgba(b.col, 0.78);
        ctx.beginPath(); ctx.ellipse(b.x, dy, 6, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        continue;
      }
      var grow = easeOutCubic(clamp((age - 0.03) / 0.14, 0, 1));
      if (grow <= 0) continue;
      drawBloom(b.x, b.y, b.R * grow, b.col, b.seed, t, 1);
    }

    drawWcHeadline(cut, bi, local, w, h, vertical);

    // 태그
    ctx.save();
    ctx.font = '700 ' + Math.round(vertical ? w * 0.03 : w * 0.018) + 'px ' + FONT_SANS;
    ctx.fillStyle = 'rgba(91,69,51,.82)'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('WATERCOLOR · CUT ' + (bi + 1) + '/5 · ' + cut.role, vertical ? w * 0.07 : w * 0.045, vertical ? h * 0.05 : h * 0.045);
    ctx.restore();
  }

  /* ── ③ 움직이는 명화 (painted-cinema) ────────────────── */
  var CIN_PALETTES = [
    { skyTop: [44, 66, 104], skyMid: [112, 124, 152], skyLow: [238, 176, 118], sun: [255, 228, 160], hill1: [52, 72, 78], hill2: [86, 104, 74], field: [142, 136, 76] },
    { skyTop: [70, 120, 170], skyMid: [150, 190, 214], skyLow: [246, 226, 180], sun: [255, 244, 200], hill1: [58, 92, 86], hill2: [98, 126, 82], field: [160, 156, 86] },
    { skyTop: [92, 104, 150], skyMid: [214, 144, 104], skyLow: [250, 206, 140], sun: [255, 222, 150], hill1: [70, 66, 86], hill2: [118, 100, 70], field: [176, 138, 72] },
    { skyTop: [38, 44, 78], skyMid: [126, 88, 110], skyLow: [236, 140, 96], sun: [255, 196, 120], hill1: [44, 48, 66], hill2: [76, 70, 66], field: [114, 94, 54] },
    { skyTop: [28, 42, 72], skyMid: [52, 78, 116], skyLow: [120, 124, 140], sun: [244, 238, 210], hill1: [32, 46, 56], hill2: [52, 68, 62], field: [74, 84, 58] }
  ];

  function mixc(a, b, t) { return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))]; }

  function paintMotif(g, kind, pal, w, h, rng, dab, jit) {
    var mx = w * 0.30, my = h * 0.60, ms = Math.min(w, h) * 0.30;
    function dabDisc(cx, cy, rx, ry, n, cols, angBase) {
      for (var k = 0; k < n; k++) {
        var a = rng() * Math.PI * 2, r = Math.sqrt(rng());
        var x = cx + Math.cos(a) * r * rx, y = cy + Math.sin(a) * r * ry;
        dab(x, y, Math.max(rx, ry) * 0.5, (angBase || 0) + (rng() - 0.5) * 0.7, Math.max(4, Math.min(rx, ry) * 0.2 + 3), jit(cols[Math.floor(rng() * cols.length)], 16), 0.95);
      }
    }
    function dabRect(x0, y0, rw, rh, n, cols, angBase) { dabDisc(x0 + rw / 2, y0 + rh / 2, rw / 2, rh / 2, n, cols, angBase == null ? 0.05 : angBase); }
    function dabTri(ax, ay, bx, by, cx2, cy2, n, cols, angBase) {
      for (var k = 0; k < n; k++) {
        var u = rng(), v = rng(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
        var x = ax + u * (bx - ax) + v * (cx2 - ax), y = ay + u * (by - ay) + v * (cy2 - ay);
        dab(x, y, ms * 0.2, (angBase || 0) + (rng() - 0.5) * 0.4, Math.max(4, ms * 0.032 + 3), jit(cols[Math.floor(rng() * cols.length)], 16), 0.95);
      }
    }
    var cream = [238, 226, 202], terra = [176, 86, 62], dark = [44, 40, 38], green = [96, 122, 74];
    if (kind === 'mold' || kind === 'generic') {
      dabRect(mx - ms * 0.40, my - ms * 0.10, ms * 0.80, ms * 0.50, 76, [cream, [226, 210, 184], [244, 234, 212]], 0.04);
      dabTri(mx - ms * 0.54, my - ms * 0.08, mx, my - ms * 0.58, mx, my - ms * 0.08, 48, [terra, [160, 72, 54], [204, 104, 78]], -0.52);
      dabTri(mx + ms * 0.54, my - ms * 0.08, mx, my - ms * 0.58, mx, my - ms * 0.08, 48, [terra, [160, 72, 54], [204, 104, 78]], 0.52);
      dabRect(mx - ms * 0.10, my + ms * 0.14, ms * 0.20, ms * 0.26, 18, [dark, [72, 58, 46]], 1.57);
      dabRect(mx + ms * 0.13, my + ms * 0.0, ms * 0.17, ms * 0.16, 12, [pal.sun, [252, 224, 156]], 0.02);
      dabDisc(mx - ms * 0.31, my + ms * 0.29, ms * 0.12, ms * 0.085, 16, [green, [74, 96, 60]], 0.1);
    } else if (kind === 'chip') {
      dabDisc(mx, my + ms * 0.14, ms * 0.25, ms * 0.19, 74, [cream, [226, 212, 190], [246, 236, 216]], 0.1);
      [[-0.33, -0.15], [-0.12, -0.31], [0.12, -0.32], [0.32, -0.17]].forEach(function (p) {
        dabDisc(mx + p[0] * ms, my + p[1] * ms, ms * 0.085, ms * 0.11, 20, [cream, [226, 212, 190]], 0.6);
      });
      dabRect(mx + ms * 0.36, my + ms * 0.06, ms * 0.26, ms * 0.11, 14, [dark, pal.sun], -0.5);
    } else if (kind === 'study') {
      dabTri(mx - ms * 0.5, my - ms * 0.06, mx - ms * 0.04, my - ms * 0.2, mx - ms * 0.04, my + ms * 0.26, 66, [cream, [226, 212, 188], [246, 236, 216]], -0.15);
      dabTri(mx + ms * 0.5, my - ms * 0.06, mx + ms * 0.04, my - ms * 0.2, mx + ms * 0.04, my + ms * 0.26, 66, [cream, [226, 212, 188], [246, 236, 216]], 0.15);
      dabDisc(mx + ms * 0.36, my - ms * 0.42, ms * 0.16, ms * 0.16, 44, [[191, 58, 43], [226, 124, 98], [160, 44, 34]], 0.4);
    } else if (kind === 'tea') {
      dabTri(mx - ms * 0.25, my - ms * 0.12, mx + ms * 0.25, my - ms * 0.12, mx, my + ms * 0.36, 66, [cream, [228, 214, 190], [246, 238, 220]], 1.45);
      dabDisc(mx, my - ms * 0.10, ms * 0.25, ms * 0.065, 24, [[181, 101, 47], [208, 134, 72]], 0.05);
      dabDisc(mx + ms * 0.34, my + ms * 0.08, ms * 0.115, ms * 0.135, 22, [cream, [224, 210, 186]], 1.2);
      for (var i = 0; i < 3; i++) {
        for (var s = 0; s < 7; s++) dab(mx - ms * 0.12 + i * ms * 0.12, my - ms * 0.26 - s * ms * 0.07, ms * 0.16, -1.35 + (rng() - 0.5) * 0.5, ms * 0.045, [238, 230, 214], 0.72);
      }
    }
  }

  function makePainting(pal, kind, w, h) {
    var c = makeCanvas(w, h), g = c.getContext('2d');
    var rng = mulberry32(hashStr(kind) + w * 3 + h);
    g.fillStyle = rgb(pal.skyMid); g.fillRect(0, 0, w, h);
    function jit(col, amt) { var j = (rng() - 0.5) * amt; return [clamp(Math.round(col[0] + j), 0, 255), clamp(Math.round(col[1] + j), 0, 255), clamp(Math.round(col[2] + j), 0, 255)]; }
    function dab(x, y, len, ang, wd, col, alpha) {
      g.save(); g.globalAlpha = alpha == null ? 1 : alpha; g.strokeStyle = rgb(col); g.lineWidth = wd; g.lineCap = 'round';
      var dx = Math.cos(ang) * len / 2, dy = Math.sin(ang) * len / 2;
      g.beginPath(); g.moveTo(x - dx, y - dy);
      g.quadraticCurveTo(x + (rng() - 0.5) * len * 0.35, y + (rng() - 0.5) * len * 0.35, x + dx, y + dy);
      g.stroke(); g.restore();
    }
    var i, x, y;
    for (i = 0; i < 520; i++) {
      y = rng() * h * 0.62; x = rng() * w;
      var t = clamp(y / (h * 0.62), 0, 1);
      var base = t < 0.5 ? mixc(pal.skyTop, pal.skyMid, t * 2) : mixc(pal.skyMid, pal.skyLow, (t - 0.5) * 2);
      dab(x, y, w * (0.03 + rng() * 0.055), (rng() - 0.5) * 0.35, h * (0.012 + rng() * 0.022), jit(base, 26), 0.92);
    }
    var sx = w * 0.74, sy = h * 0.23, sr = Math.min(w, h) * 0.1;
    for (i = 0; i < 90; i++) {
      var an = rng() * Math.PI * 2, rr2 = Math.sqrt(rng()) * sr;
      dab(sx + Math.cos(an) * rr2, sy + Math.sin(an) * rr2, sr * 0.55, an + Math.PI / 2 + (rng() - 0.5) * 0.5, sr * (0.12 + rng() * 0.14), jit(pal.sun, 22), 0.9);
    }
    function ridge1(px) { return h * 0.57 + Math.sin(px / w * Math.PI * 2 * 1.3 + 0.7) * h * 0.035; }
    function ridge2(px) { return h * 0.66 + Math.sin(px / w * Math.PI * 2 * 1.9 + 2.1) * h * 0.03; }
    for (i = 0; i < 460; i++) {
      x = rng() * w; var r1 = ridge1(x);
      y = lerp(r1, h * 0.7, rng());
      var tt = clamp((y - r1) / Math.max(1, h * 0.7 - r1), 0, 1);
      var hc = mixc(pal.hill1, pal.hill2, tt * 0.55 + rng() * 0.35);
      var slope = Math.cos(x / w * Math.PI * 2 * 1.3 + 0.7) * 0.18;
      dab(x, y, w * (0.035 + rng() * 0.03), slope + (rng() - 0.5) * 0.45, h * (0.014 + rng() * 0.014), jit(hc, 24), 0.95);
    }
    for (i = 0; i < 520; i++) {
      x = rng() * w; var r2b = ridge2(x);
      y = lerp(r2b, h * 1.02, rng());
      var t2 = clamp((y - r2b) / Math.max(1, h - r2b), 0, 1);
      var fc = mixc(pal.hill2, pal.field, clamp(t2 + (rng() - 0.5) * 0.3, 0, 1));
      var ang2 = lerp(0.12, -1.28, t2) + (rng() - 0.5) * 0.4;
      dab(x, y, w * (0.028 + rng() * 0.03), ang2, h * (0.012 + rng() * 0.014), jit(fc, 30), 0.95);
    }
    paintMotif(g, kind, pal, w, h, rng, dab, jit);
    // 임파스토 하이라이트
    for (i = 0; i < 300; i++) {
      x = rng() * w; y = rng() * h;
      g.save(); g.globalAlpha = 0.14 + rng() * 0.16; g.strokeStyle = rng() < 0.6 ? '#fff6e0' : '#1e160e'; g.lineWidth = 1.4 + rng() * 1.4; g.lineCap = 'round';
      var hl = w * (0.018 + rng() * 0.022), ha = (rng() - 0.5) * 2.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(ha) * hl, y + Math.sin(ha) * hl); g.stroke(); g.restore();
    }
    var vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(20,14,8,0)'); vg.addColorStop(1, 'rgba(20,14,8,.36)');
    g.fillStyle = vg; g.fillRect(0, 0, w, h);
    return c;
  }

  function getPainting(bi, kind, w, h) {
    var key = bi + '|' + kind + '|' + w + 'x' + h;
    if (cache.paint[key]) return cache.paint[key];
    var img = makePainting(CIN_PALETTES[bi % CIN_PALETTES.length], kind, w, h);
    cache.paint[key] = img; return img;
  }

  function drawWindGrass(t, w, h) {
    var rng = mulberry32(4242), i;
    for (i = 0; i < 34; i++) {
      var bx = rng() * w, bh = h * (0.05 + rng() * 0.1), bw = 2.2 + rng() * 2.2;
      var sway = Math.sin(t * 2.1 + bx * 0.02) * bh * 0.28 + Math.sin(t * 3.4 + bx * 0.01) * bh * 0.1;
      ctx.strokeStyle = rng() < 0.5 ? 'rgba(46,62,34,.6)' : 'rgba(64,78,42,.55)'; ctx.lineWidth = bw; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(bx, h + 4); ctx.quadraticCurveTo(bx + sway * 0.4, h - bh * 0.55, bx + sway, h - bh); ctx.stroke();
    }
    var rng2 = mulberry32(9191);
    for (i = 0; i < 34; i++) {
      var px = (rng2() * w + t * (6 + rng2() * 10)) % w;
      var py = rng2() * h * 0.8;
      var tw = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.3);
      ctx.fillStyle = 'rgba(255,240,204,' + (0.1 + tw * 0.25) + ')';
      ctx.beginPath(); ctx.arc(px, py + Math.sin(t * 0.8 + i) * 6, 1 + rng2() * 1.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawCinemaHeadline(cut, bi, local, w, h, vertical) {
    var alpha = clamp(local / 0.16, 0, 1);
    var size = vertical ? Math.min(w * 0.078, h * 0.048) : w * 0.044;
    var maxW = vertical ? w * 0.84 : w * 0.62;
    var font = '700 ' + Math.round(size) + 'px ' + FONT_SERIF;
    var lines;
    for (var a = 0; a < 4; a++) {
      lines = wrapLines(ctx, cut.label, maxW, font);
      if (lines.length <= 2) break;
      size *= 0.88; font = '700 ' + Math.round(size) + 'px ' + FONT_SERIF;
    }
    var lineH = size * 1.28;
    var bottom = vertical ? h * 0.915 : h * 0.92;
    var top = bottom - lines.length * lineH;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.shadowColor = 'rgba(12,8,4,.9)'; ctx.shadowBlur = Math.max(8, size * 0.35); ctx.shadowOffsetY = 3;
    ctx.fillStyle = '#fdf4df';
    lines.forEach(function (line, li) { ctx.fillText(line, w / 2, top + li * lineH + (1 - alpha) * 10); });
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
    var uw = Math.min(w * 0.22, size * 3.2);
    ctx.fillStyle = 'rgba(191,58,43,.92)';
    rr(ctx, w / 2 - uw / 2, bottom + 4, uw * alpha, 6, 3); ctx.fill();
    ctx.restore();
  }

  function renderPainted(t) {
    var w = canvas.width, h = canvas.height, pkg = state.pkg;
    var p = (t % LOOP) / LOOP, bi = beatIndex(p), local = beatLocal(p, bi), cut = pkg.cuts[bi];
    var vertical = h >= w;
    var cur = getPainting(bi, pkg.art, w, h);
    var prev = getPainting((bi + 4) % 5, pkg.art, w, h);
    var trans = 0.16;

    var z = 1.07 + 0.02 * Math.sin(t * 0.45);
    var tx = Math.sin(t * 0.33 + bi) * w * 0.02, ty = Math.cos(t * 0.29) * h * 0.012;
    ctx.save();
    ctx.translate(w / 2 + tx, h / 2 + ty); ctx.scale(z, z); ctx.translate(-w / 2, -h / 2);
    ctx.drawImage(prev, -w * 0.03, -h * 0.03, w * 1.06, h * 1.06);
    if (local < trans) {
      // 페인트오버: 새 그림이 왼쪽에서 오른쪽으로 덧칠
      var k = easeInOut(local / trans);
      ctx.save();
      ctx.beginPath();
      var edge = -30 + (w + 60) * k;
      ctx.moveTo(-60, -60);
      for (var yy = -60; yy <= h + 60; yy += h / 8) ctx.lineTo(edge + Math.sin(yy * 0.045 + bi) * 22 + Math.sin(yy * 0.11) * 8, yy);
      ctx.lineTo(-60, h + 60); ctx.closePath(); ctx.clip();
      ctx.drawImage(cur, -w * 0.03, -h * 0.03, w * 1.06, h * 1.06);
      ctx.restore();
      // 붓 날 가장자리 하이라이트
      ctx.save();
      ctx.strokeStyle = 'rgba(255,246,224,.4)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath();
      var first = true;
      for (var yy2 = -60; yy2 <= h + 60; yy2 += h / 8) {
        var ex = edge + Math.sin(yy2 * 0.045 + bi) * 22 + Math.sin(yy2 * 0.11) * 8;
        if (first) { ctx.moveTo(ex, yy2); first = false; } else ctx.lineTo(ex, yy2);
      }
      ctx.stroke(); ctx.restore();
    } else {
      ctx.drawImage(cur, -w * 0.03, -h * 0.03, w * 1.06, h * 1.06);
    }
    drawWindGrass(t, w, h);
    ctx.restore();

    // 빛 스윕
    ctx.save();
    var lx = (((t * 0.1) % 1.4) - 0.2) * w;
    var lg = ctx.createLinearGradient(lx, 0, lx + w * 0.28, h * 0.25);
    lg.addColorStop(0, 'rgba(255,240,210,0)'); lg.addColorStop(0.5, 'rgba(255,240,210,.16)'); lg.addColorStop(1, 'rgba(255,240,210,0)');
    ctx.fillStyle = lg; ctx.fillRect(0, 0, w, h);
    ctx.restore();

    drawCinemaHeadline(cut, bi, local, w, h, vertical);

    ctx.save();
    ctx.font = '700 ' + Math.round(vertical ? w * 0.028 : w * 0.017) + 'px ' + FONT_SANS;
    ctx.fillStyle = 'rgba(253,244,223,.92)'; ctx.shadowColor = 'rgba(12,8,4,.8)'; ctx.shadowBlur = 6;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('PAINTED CINEMA · CUT ' + (bi + 1) + '/5 · ' + cut.role, vertical ? w * 0.06 : w * 0.035, vertical ? h * 0.038 : h * 0.04);
    ctx.restore();
  }

  /* ── ④ 끊기지 않는 원테이크 (continuous-one-take) ───── */
  function drawRoleGlyph(g, i, cx, cy, r, color) {
    g.save(); g.strokeStyle = color; g.fillStyle = color; g.lineWidth = r * 0.34; g.lineCap = 'round'; g.lineJoin = 'round';
    if (i === 0) {
      g.beginPath(); g.moveTo(cx - r * 0.42, cy - r * 0.72); g.lineTo(cx - r * 0.42, cy + r * 0.72); g.lineTo(cx + r * 0.74, cy); g.closePath(); g.fill();
    } else if (i === 1) {
      g.beginPath(); g.moveTo(cx, cy - r * 0.78); g.lineTo(cx + r * 0.82, cy + r * 0.66); g.lineTo(cx - r * 0.82, cy + r * 0.66); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(cx, cy - r * 0.2); g.lineTo(cx, cy + r * 0.2); g.stroke();
      g.beginPath(); g.arc(cx, cy + r * 0.43, r * 0.1, 0, Math.PI * 2); g.fill();
    } else if (i === 2) {
      g.beginPath(); g.moveTo(cx - r * 0.72, cy + r * 0.02); g.lineTo(cx - r * 0.16, cy + r * 0.56); g.lineTo(cx + r * 0.8, cy - r * 0.6); g.stroke();
    } else if (i === 3) {
      g.fillRect(cx - r * 0.74, cy + r * 0.05, r * 0.34, r * 0.62);
      g.fillRect(cx - r * 0.16, cy - r * 0.66, r * 0.34, r * 1.33);
      g.fillRect(cx + r * 0.42, cy - r * 0.28, r * 0.34, r * 0.95);
    } else {
      g.beginPath(); g.moveTo(cx - r * 0.82, cy); g.lineTo(cx + r * 0.7, cy); g.stroke();
      g.beginPath(); g.moveTo(cx + r * 0.18, cy - r * 0.56); g.lineTo(cx + r * 0.76, cy); g.lineTo(cx + r * 0.18, cy + r * 0.56); g.stroke();
    }
    g.restore();
  }

  function oneTakePos(p, w, h, span) {
    var q = clamp(p, 0, 1) * 5;
    var i = Math.min(4, Math.floor(q));
    var loc = q - i;
    var e = i === 4 ? 0.5 : easeInOut(clamp(loc, 0, 1));
    function yAt(k) { return h * 0.5 + Math.sin(k * 1.35 + 0.5) * h * 0.055; }
    return { x: lerp(i * span, Math.min(4, i + 1) * span, e), y: lerp(yAt(i), yAt(Math.min(4, i + 1)), e), i: i };
  }

  function drawTakeTitle(text, alpha, dy, w, h, vertical) {
    if (alpha <= 0.01) return;
    var size = vertical ? Math.min(w * 0.082, h * 0.05) : w * 0.05;
    var maxW = vertical ? w * 0.84 : w * 0.7;
    var font = '800 ' + Math.round(size) + 'px ' + FONT_SANS;
    var lines;
    for (var a = 0; a < 4; a++) {
      lines = wrapLines(ctx, text, maxW, font);
      if (lines.length <= 2) break;
      size *= 0.88; font = '800 ' + Math.round(size) + 'px ' + FONT_SANS;
    }
    var lineH = size * 1.26;
    var top = vertical ? h * 0.085 : h * 0.075;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = '#241f1a';
    lines.forEach(function (line, li) { ctx.fillText(line, w / 2, top + li * lineH + dy); });
    ctx.fillStyle = '#bf3a2b';
    rr(ctx, w / 2 - 34, top + lines.length * lineH + 10 + dy, 68, 6, 3); ctx.fill();
    ctx.restore();
  }

  function renderOneTake(t) {
    var w = canvas.width, h = canvas.height, pkg = state.pkg;
    var p = (t % LOOP) / LOOP;
    var bi = Math.min(4, Math.floor(p * 5));
    var local = clamp(p * 5 - bi, 0, 1);
    var cut = pkg.cuts[bi];
    var vertical = h >= w;
    var span = w * 0.92;
    var pos = oneTakePos(p, w, h, span);
    var camX = pos.x + w * 0.03;
    function screenX(wx, depth) { return w / 2 + (wx - camX) * depth; }
    function yAt(k) { return h * 0.5 + Math.sin(k * 1.35 + 0.5) * h * 0.055; }
    function ribbonY(wx) {
      var q = wx / span, i2 = Math.floor(q), f = q - i2, e = f * f * (3 - 2 * f);
      return lerp(yAt(i2), yAt(i2 + 1), e);
    }
    var k, i;

    var bgG = ctx.createLinearGradient(0, 0, 0, h);
    bgG.addColorStop(0, '#f6f1e6'); bgG.addColorStop(1, '#ebe3d3');
    ctx.fillStyle = bgG; ctx.fillRect(0, 0, w, h);

    // 패럴랙스 배경 (깊이 0.3)
    for (k = -1; k < 10; k++) {
      var bx = screenX(k * span * 0.8 + 120, 0.3);
      var cy = h * (0.22 + (((k % 3) + 3) % 3) * 0.26);
      var br = h * 0.24;
      ctx.fillStyle = ['rgba(232,222,204,.8)', 'rgba(236,232,220,.85)', 'rgba(240,230,212,.8)'][((k % 3) + 3) % 3];
      ctx.beginPath(); ctx.arc(bx, cy, br, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(191,58,43,.10)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, cy, br * 0.72, 0, Math.PI * 2); ctx.stroke();
    }
    // 구름 (깊이 0.5)
    for (k = -1; k < 8; k++) {
      var cx2 = screenX(k * span + t * 14, 0.5);
      var cy2 = h * (0.14 + (((k % 4) + 4) % 4) * 0.07);
      ctx.fillStyle = 'rgba(255,255,255,.55)';
      ctx.beginPath(); ctx.ellipse(cx2, cy2, w * 0.12, h * 0.028, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(cx2 + w * 0.05, cy2 - h * 0.014, w * 0.07, h * 0.022, 0, 0, Math.PI * 2); ctx.fill();
    }

    // 세계 레이어
    ctx.save();
    ctx.translate(w / 2 - camX, 0);

    // 연속 리본 경로
    ctx.beginPath();
    for (var wx = -span; wx <= 5 * span; wx += 16) {
      var wy = ribbonY(wx);
      if (wx === -span) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
    }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(191,58,43,.14)'; ctx.lineWidth = 28; ctx.stroke();
    ctx.strokeStyle = '#bf3a2b'; ctx.lineWidth = 8; ctx.stroke();
    ctx.save(); ctx.setLineDash([2, 18]); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4; ctx.stroke(); ctx.restore();

    // 스테이션 노드 (리본 위쪽에 위치)
    var Rn = vertical ? w * 0.105 : h * 0.115;
    for (i = 0; i < 5; i++) {
      var sx = i * span, ry = yAt(i), ny = ry - Rn * 1.18;
      var reached = p * 5 >= i - 0.001;
      var isCur = i === bi;
      // 바닥 그림자
      ctx.fillStyle = 'rgba(60,40,20,.10)';
      ctx.beginPath(); ctx.ellipse(sx, ry + 16, Rn * 1.25, Rn * 0.22, 0, 0, Math.PI * 2); ctx.fill();
      // 연결선
      ctx.strokeStyle = reached ? 'rgba(191,58,43,.7)' : 'rgba(120,108,92,.4)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(sx, ny + Rn); ctx.lineTo(sx, ry); ctx.stroke();
      // 펄스
      if (isCur) {
        ctx.strokeStyle = 'rgba(191,58,43,' + (0.4 * (1 - local)) + ')'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(sx, ny, Rn + local * Rn * 0.55, 0, Math.PI * 2); ctx.stroke();
      }
      // 노드
      ctx.save(); ctx.shadowColor = 'rgba(40,26,14,.18)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
      ctx.fillStyle = reached ? '#bf3a2b' : '#ffffff';
      ctx.beginPath(); ctx.arc(sx, ny, Rn, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.strokeStyle = reached ? '#96281c' : 'rgba(191,58,43,.4)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(sx, ny, Rn, 0, Math.PI * 2); ctx.stroke();
      drawRoleGlyph(ctx, i, sx, ny, Rn * 0.5, reached ? '#ffffff' : '#bf3a2b');
      // 큰 고스트 번호 (스테이션 표식)
      ctx.save(); ctx.font = '800 ' + Math.round(Rn * 2.1) + 'px ' + FONT_SANS; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(60,48,36,.07)';
      ctx.fillText('0' + (i + 1), sx + Rn * 1.5, ny + Rn * 0.1);
      ctx.restore();
      // 역할 이름
      ctx.save(); ctx.font = '800 ' + Math.round(Rn * 0.42) + 'px ' + FONT_SANS; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
      ctx.fillStyle = reached ? '#3a2f26' : '#8a7d6c';
      ctx.fillText(pkg.cuts[i].role, sx, ny - Rn - Rn * 0.16);
      ctx.restore();
      // 궤도 점
      var oa = t * 0.9 + i * 1.7;
      ctx.fillStyle = 'rgba(191,58,43,.5)';
      ctx.beginPath(); ctx.arc(sx + Math.cos(oa) * (Rn + Rn * 0.26), ny + Math.sin(oa) * (Rn + Rn * 0.26), 4.5, 0, Math.PI * 2); ctx.fill();
    }

    // 여행자 궤적
    for (k = 1; k <= 12; k++) {
      var pt = oneTakePos(clamp(p - k * 0.007, 0, 1), w, h, span);
      ctx.fillStyle = 'rgba(191,58,43,' + Math.max(0, 0.34 - k * 0.024) + ')';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, Math.max(2, 15 - k * 1.0), 0, Math.PI * 2); ctx.fill();
    }
    // 여행자
    var g2 = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, 52);
    g2.addColorStop(0, 'rgba(191,58,43,.35)'); g2.addColorStop(1, 'rgba(191,58,43,0)');
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(pos.x, pos.y, 52, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.shadowColor = 'rgba(40,20,10,.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(pos.x, pos.y, 21, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#bf3a2b'; ctx.beginPath(); ctx.arc(pos.x, pos.y, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(pos.x, pos.y, 5, 0, Math.PI * 2); ctx.fill();

    ctx.restore();

    // HUD 제목: 겹치지 않게 — 이전 문구가 먼저 빠지고 새 문구가 들어옴(하드 컷 없음)
    var alphaPrev = clamp(1 - local / 0.06, 0, 1);
    var alphaCur = clamp((local - 0.06) / 0.09, 0, 1);
    if (bi > 0 || p * 5 > 0.06) drawTakeTitle(pkg.cuts[(bi + 4) % 5].label, alphaPrev, -10 * (1 - alphaPrev), w, h, vertical);
    drawTakeTitle(cut.label, alphaCur, 10 * (1 - alphaCur), w, h, vertical);

    // 하단 연속 진행 점
    var dy2 = h * 0.945, gap = Math.min(w * 0.075, 40), x0 = w / 2 - gap * 2;
    ctx.strokeStyle = 'rgba(28,25,21,.2)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, dy2); ctx.lineTo(x0 + gap * 4, dy2); ctx.stroke();
    for (i = 0; i < 5; i++) {
      var reached2 = p * 5 >= i - 0.001;
      ctx.fillStyle = reached2 ? '#bf3a2b' : '#ffffff';
      ctx.strokeStyle = reached2 ? '#96281c' : 'rgba(28,25,21,.3)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(x0 + i * gap, dy2, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    var phi = clamp(p, 0, 1) * 4;
    ctx.fillStyle = '#241f1a'; ctx.beginPath(); ctx.arc(x0 + phi * gap, dy2 - 15, 4.5, 0, Math.PI * 2); ctx.fill();

    // 태그
    ctx.save();
    ctx.font = '700 ' + Math.round(vertical ? w * 0.028 : w * 0.017) + 'px ' + FONT_SANS;
    ctx.fillStyle = 'rgba(60,52,42,.8)'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText('ONE-TAKE · CUT ' + (bi + 1) + '/5 · NO HARD CUTS', vertical ? w * 0.06 : w * 0.035, vertical ? h * 0.038 : h * 0.04);
    ctx.restore();
  }

  /* ── 렌더 디스패처 ──────────────────────────────────── */
  function render(t) {
    if (!state.pkg) return;
    var p = (t % LOOP) / LOOP;
    if (state.style === 'paper-cutout') renderPaper(t);
    else if (state.style === 'watercolor') renderWatercolor(t);
    else if (state.style === 'painted-cinema') renderPainted(t);
    else renderOneTake(t);
    var bi = state.style === 'continuous-one-take' ? Math.min(4, Math.floor(p * 5)) : beatIndex(p);
    var fill = $('progress-fill'); if (fill) fill.style.width = (p * 100).toFixed(1) + '%';
    var cutEl = $('stage-cut'); if (cutEl) {
      var txt = 'CUT ' + (bi + 1) + ' · ' + state.pkg.cuts[bi].role;
      if (cutEl.textContent !== txt) cutEl.textContent = txt;
    }
  }

  /* ── 캔버스 크기·루프·탭 ─────────────────────────────── */
  function sizeCanvasCss() {
    var wrap = canvas.parentElement;
    if (!wrap) return;
    var availW = Math.max(160, wrap.clientWidth - 20);
    var maxH = Math.min(window.innerHeight * 0.66, 640);
    if (window.innerWidth <= 980) maxH = Math.min(window.innerHeight * 0.56, 520);
    var ar = canvas.width / canvas.height;
    var w = Math.min(availW, maxH * ar);
    canvas.style.width = Math.round(w) + 'px';
    canvas.style.height = Math.round(w / ar) + 'px';
  }
  function setupCanvas() {
    var dim = RATIOS[state.ratio];
    if (canvas.width !== dim[0] || canvas.height !== dim[1]) {
      canvas.width = dim[0]; canvas.height = dim[1];
      clearCaches();
    }
    sizeCanvasCss();
  }

  var elapsed = 0, lastNow = 0, rafId = 0;
  function frame(now) {
    var dt = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;
    if (state.playing) { elapsed += dt; render(elapsed); }
    rafId = requestAnimationFrame(frame);
  }
  function startLoop() { lastNow = performance.now(); if (!rafId) rafId = requestAnimationFrame(frame); }
  function requestRender() { render(elapsed); }

  function setPlaying(v) {
    state.playing = !!v;
    var b = $('btn-play');
    if (b) { b.textContent = state.playing ? '일시정지' : '재생'; b.setAttribute('aria-pressed', state.playing ? 'true' : 'false'); }
    if (!state.playing) render(elapsed); else lastNow = performance.now();
  }

  function activateTab(id, focus) {
    var tabs = document.querySelectorAll('.tab');
    Array.prototype.forEach.call(tabs, function (t) {
      var on = t.getAttribute('data-tab') === id;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    Array.prototype.forEach.call(document.querySelectorAll('.panel'), function (p) {
      p.hidden = p.id !== 'panel-' + id;
    });
    state.tab = id;
    if (id === 'studio') { sizeCanvasCss(); requestRender(); }
    if (focus !== 'no-scroll') { try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, 0); } }
  }

  function applyTopic(topic, presetId, fromInput) {
    topic = String(topic == null ? '' : topic).replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!topic) topic = PRESETS[0].topic;
    var pkg = buildPackage(topic, presetId || null);
    state.topic = topic;
    state.pkg = pkg;
    state.presetId = pkg.presetId;
    cache.blooms = null; cache.bloomsKey = '';
    if (!fromInput) $('topic').value = topic;
    renderPresets();
    renderStageMeta();
    renderStory();
    render(elapsed);
    save();
  }

  /* ── 이벤트 연결 ────────────────────────────────────── */
  var inputTimer = null;
  $('topic').addEventListener('input', function () {
    var v = $('topic').value;
    if (inputTimer) clearTimeout(inputTimer);
    inputTimer = setTimeout(function () { applyTopic(v, null, true); }, 180);
  });
  $('topic').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); if (inputTimer) clearTimeout(inputTimer); applyTopic($('topic').value, null, true); }
  });
  $('btn-apply').addEventListener('click', function () {
    if (inputTimer) clearTimeout(inputTimer);
    applyTopic($('topic').value, null, true);
    toast('주제를 적용했습니다');
  });

  $('presets').addEventListener('click', function (e) {
    var b = e.target.closest('[data-preset]'); if (!b) return;
    var p = PRESETS.filter(function (x) { return x.id === b.getAttribute('data-preset'); })[0];
    if (!p) return;
    $('topic').value = p.topic;
    applyTopic(p.topic, p.id, true);
    toast('프리셋 적용 · ' + p.chip);
  });

  $('style-list').addEventListener('click', function (e) {
    var b = e.target.closest('[data-style]'); if (!b) return;
    state.style = b.getAttribute('data-style');
    renderStageMeta(); render(elapsed); save();
  });

  Array.prototype.forEach.call(document.querySelectorAll('.seg [data-ratio]'), function (b) {
    b.addEventListener('click', function () {
      state.ratio = b.getAttribute('data-ratio');
      setupCanvas(); renderStageMeta(); render(elapsed); save();
    });
  });
  $('dur-seg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-dur]'); if (!b) return;
    state.dur = Number(b.getAttribute('data-dur'));
    applyTopic(state.topic, state.presetId, false);
  });
  $('lang-seg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lang]'); if (!b) return;
    state.lang = b.getAttribute('data-lang');
    renderNarration(); save();
  });

  $('checks').addEventListener('change', function (e) {
    var cb = e.target.closest('input[data-check]'); if (!cb) return;
    state.checks[cb.getAttribute('data-check')] = cb.checked;
    var li = cb.closest('.check-item'); if (li) li.classList.toggle('checked', cb.checked);
    updateCheckScore(); save();
  });

  document.addEventListener('click', function (e) {
    var t = e.target.closest ? e.target.closest('button') : null;
    if (!t) return;
    if (t.hasAttribute('data-copy-prompt')) {
      var i = Number(t.getAttribute('data-copy-prompt'));
      var pr = buildPrompts(state.pkg, state.dur, state.ratio)[i];
      if (pr) copyText(pr.text, pr.style.num + ' ' + pr.style.name + ' 프롬프트를 복사했습니다');
    } else if (t.hasAttribute('data-copy-cmd')) {
      var si = Number(t.getAttribute('data-copy-cmd'));
      if (SKILLS[si]) copyText(SKILLS[si].cmd, SKILLS[si].name + ' 설치 명령을 복사했습니다');
    } else if (t.hasAttribute('data-fix-style')) {
      state.style = t.getAttribute('data-fix-style');
      renderStageMeta(); save();
      activateTab('studio');
      render(elapsed);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  $('btn-play').addEventListener('click', function () { setPlaying(!state.playing); });
  $('btn-frame').addEventListener('click', function () {
    render(elapsed);
    var a = document.createElement('a');
    a.download = 'scenecraft_' + state.style + '_' + state.ratio.replace(':', 'x') + '.png';
    a.href = canvas.toDataURL('image/png');
    document.body.appendChild(a); a.click(); a.remove();
    toast('현재 프레임을 PNG로 저장했습니다');
  });
  $('btn-to-story').addEventListener('click', function () {
    activateTab('story');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  $('btn-copy-narration').addEventListener('click', function () { copyText(narrationTextAll(), '한국어·영어 대본을 복사했습니다'); });
  $('btn-copy-prompts').addEventListener('click', function () {
    var all = buildPrompts(state.pkg, state.dur, state.ratio).map(function (p) {
      return '=== ' + p.style.num + ' ' + p.style.name + ' (' + p.style.repo + ') ===\n' + p.text;
    }).join('\n\n');
    copyText(all, '완성 프롬프트 4개를 모두 복사했습니다');
  });
  $('btn-print').addEventListener('click', function () { window.print(); });
  window.addEventListener('beforeprint', function () { document.body.classList.add('print-package'); });
  window.addEventListener('afterprint', function () { document.body.classList.remove('print-package'); });

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { sizeCanvasCss(); render(elapsed); }, 120);
  });

  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
    t.addEventListener('click', function () { activateTab(t.getAttribute('data-tab')); });
    t.addEventListener('keydown', function (e) {
      var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
      var idx = tabs.indexOf(t);
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(idx + 1) % tabs.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(idx - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); activateTab(next.getAttribute('data-tab'), true); }
    });
  });

  /* ── 시작 ──────────────────────────────────────────── */
  function init() {
    setupCanvas();
    renderPresets();
    renderStyleCards();
    renderChecks();
    renderSkills();
    $('topic').value = state.topic;
    state.pkg = buildPackage(state.topic, state.presetId);
    state.presetId = state.pkg.presetId;
    renderStageMeta();
    renderStory();
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    state.playing = !reduce;
    var bp = $('btn-play');
    bp.textContent = state.playing ? '일시정지' : '재생';
    bp.setAttribute('aria-pressed', state.playing ? 'true' : 'false');
    render(0.001);
    startLoop();
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () { /* 오프라인 캐시는 없어도 동작 */ });
      });
    }
  }

  // 검증용 최소 핸들 (읽기·제어)
  window.SceneCraft = {
    version: '1.0',
    getState: function () { return { topic: state.topic, style: state.style, ratio: state.ratio, dur: state.dur, lang: state.lang, tab: state.tab, presetId: state.presetId, playing: state.playing, checks: state.checks }; },
    applyTopic: applyTopic, setPlaying: setPlaying, activateTab: activateTab, render: render
  };

  init();
})();
