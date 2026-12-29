/* 스윙체크 — 근거 자료 (GitHub 오픈소스 · 해외 논문 · 국내 논문)
   별 수·라이선스는 2026-12-29 GitHub API로, 논문 서지·DOI는 Crossref/출판사·KCI 페이지로 직접 확인한 값입니다. */
(function () {
  'use strict';

  var REFS = {
    github: [
      {
        name: 'wmcnally/golfdb',
        url: 'https://github.com/wmcnally/golfdb',
        stars: '332',
        license: 'CC BY-NC 4.0 (README 명시)',
        meta: 'GolfDB · CVPRW 2019 · Python/PyTorch',
        what: '골프 스윙 8단계 이벤트(Address · Toe-up · Mid-backswing · Top · Mid-downswing · Impact · Mid-follow-through · Finish) 데이터셋과 이벤트 감지 모델 SwingNet. 논문 보고 PCE 76.1%(데이터 증강 포함), 저장소 기본 모델 71.5%.',
        applied: '8단계 이벤트 체계를 프레임 단계 매핑에 적용 — 4개 핵심 단계(어드레스·백스윙 탑·임팩트·피니시)를 정하면 중간 4단계(토우업·미드 백스윙·미드 다운스윙·미드 팔로우스루)를 자동 계산합니다.'
      },
      {
        name: 'google-ai-edge/mediapipe',
        url: 'https://github.com/google-ai-edge/mediapipe',
        stars: '38,420',
        license: 'Apache-2.0',
        meta: 'Google MediaPipe · Tasks Vision PoseLandmarker',
        what: '브라우저(WASM/GPU)에서 실행되는 온디바이스 포즈 추정. PoseLandmarker가 얼굴·몸통 33개 랜드마크를 프레임마다 반환합니다.',
        applied: '업로드 영상 프레임에서 머리·어깨·팔꿈치·손목·골반·무릎·발목 33점을 기기 안에서 추출합니다(CDN에서 라이브러리·모델만 내려받고 영상은 전송하지 않음).'
      },
      {
        name: 'tlouth19/analyze.golf',
        url: 'https://github.com/tlouth19/analyze.golf',
        stars: '66',
        license: '라이선스 파일 없음',
        meta: '브라우저 기반 골프 스윙 분석기 · React/Konva.js · PWA',
        what: '영상 처리를 전부 클라이언트에서 수행하고 캔버스에 스윙 라인을 그리는 웹 분석기. 서버 업로드 없음, 오프라인 PWA.',
        applied: '서버 없이 브라우저 안에서만 영상·기준선·오버레이를 처리하는 구조와 서비스워커 오프라인 캐시 패턴을 참고했습니다.'
      },
      {
        name: 'ryanboscobanze/GolfPosePro',
        url: 'https://github.com/ryanboscobanze/GolfPosePro',
        stars: '35',
        license: 'MIT',
        meta: 'MediaPipe Pose · 손목 궤적 기반 단계 분할',
        what: 'MediaPipe Pose로 손목 궤적(Y)을 추적해 스윙 단계(Address → Top → Impact → Follow-through)를 자동 분할하고 프레임별 시각화를 만드는 분석기.',
        applied: '손목 y 궤적의 최고점(백스윙 탑)·어드레스 높이로 되돌아오는 지점(임팩트) 휴리스틱을 업로드 영상의 자동 단계 초기 제안에 적용했습니다.'
      },
      {
        name: 'MingHanLee/GolfPose',
        url: 'https://github.com/MingHanLee/GolfPose',
        stars: '52',
        license: '라이선스 파일 별도 지정 (NOASSERTION)',
        meta: 'ICPR 2024 · GolfPose: From Regular Posture to Golf Swing Posture',
        what: '단안(monocular) 카메라 영상에서 골프 스윙 자세를 추정하는 공식 구현. 일반 자세 모델을 골프 스윙 자세에 맞게 특화해야 한다는 문제를 다룹니다.',
        applied: '단안 2D 추정의 한계를 인정해 모든 지표를 “참고 지표”로만 표시하고, 자동 감지가 흔들리면 수동 3점 기준점으로 보정하도록 설계했습니다.'
      }
    ],

    intl: [
      {
        authors: 'Grober, R. D. & Cholewicki, J.',
        year: '2006',
        title: 'Towards a Biomechanical Understanding of Tempo in the Golf Swing',
        venue: 'arXiv:physics/0611291 (preprint)',
        link: 'https://arxiv.org/abs/physics/0611291',
        doi: '10.48550/arXiv.physics/0611291',
        finding: '프로 골퍼의 백스윙:다운스윙 시간 비(Tb/Td)는 2.5~3.5, 평균은 3.0에 가깝습니다(Tour Tempo: 프로 24프레임:8프레임, 범위 21/7~30/10).',
        applied: '템포 ‘양호’ 범위 2.5 ~ 3.5 : 1의 기준.'
      },
      {
        authors: 'Grober, R. D.',
        year: '2010',
        title: 'Measuring Tempo, Rhythm, Timing, and the Torques that Generate Power in the Golf Swing',
        venue: 'arXiv:1001.1137 (preprint)',
        link: 'https://arxiv.org/abs/1001.1137',
        doi: '10.48550/arXiv.1001.1137',
        finding: '프로 평균 백스윙 731 ± 21ms, 다운스윙 258 ± 8ms → 비율 2.8 : 1.',
        applied: '템포를 프레임 수가 아닌 초(시간) 단위 비율로 계산하고 2.8:1을 기준점으로 확인.'
      },
      {
        authors: 'Byrne, D. & Kenny, I.',
        year: '2008',
        title: 'Comparison of swing patterns for high and low handicap golfers',
        venue: 'ISBS 2008 (Seoul) Conference Proceedings · DOI 10.34961/7241',
        link: 'https://ojs.ub.uni-konstanz.de/cpa/article/view/1991',
        doi: '10.34961/7241',
        finding: '상급자(Cat 1, hcp 4.5) 수직 머리 이동 19.7mm vs 고핸디(Cat 3&4, hcp 17.8) 117.8mm. 좌우 머리 이동은 탑 54.7 vs 123.7mm, 임팩트 −31.2 vs 52.3mm. 백스윙 시간 비중은 상급자 75%(≈3:1) vs 고핸디 70%.',
        applied: '헤드업 ‘양호’ 상한 4% — 몸통 길이 50cm로 환산하면 19.7mm≈3.9%(mm→% 환산은 본 앱 추정). 템포 양호 범위 보강.'
      },
      {
        authors: 'Bourgain, M., Rouch, P., Rouillon, O., Thoreux, P. & Sauret, C.',
        year: '2022',
        title: 'Golf Swing Biomechanics: A Systematic Review and Methodological Recommendations for Kinematics',
        venue: 'Sports (MDPI), 10(6), 91',
        link: 'https://doi.org/10.3390/sports10060091',
        doi: '10.3390/sports10060091',
        finding: '스윙 국면은 어드레스·백스윙·다운스윙·팔로우스루 4개로 합의. 3D 모션캡처가 표준이며 X-factor 등 일부 지표는 정의·방법론 합의가 없습니다.',
        applied: '4단계 구조 채택, X-factor(어깨−골반 회전차)를 점수에서 제외하고 2D 근사치만 참고로 표시하는 근거.'
      },
      {
        authors: 'Yuan, A. & Ndongmo, B.',
        year: '2026',
        title: 'On the Utility of Pose Estimation Models for Golf Swing Understanding',
        venue: 'Journal of Data Analysis and Information Processing, 14(1), 40–48',
        link: 'https://doi.org/10.4236/jdaip.2026.141003',
        doi: '10.4236/jdaip.2026.141003',
        finding: '골프 스윙 프레임에서 MediaPipe Pose 평균 OKS 0.636(중앙값 0.617), 변동 폭 큼(IQR 0.238). 조명·배경에 민감하고 부분 가림에는 비교적 강함.',
        applied: '“2D 포즈는 참고용” 고지 문구, 자동 감지 실패 시 수동 3점 폴백, 촬영 환경 주의 안내.'
      },
      {
        authors: 'Zhai, V. & Park, A. W.',
        year: '2025',
        title: 'An Intelligent Mobile System for Personalized Golf Swing Analysis Using Computer Vision and Artificial Intelligence',
        venue: 'Computer Science & Information Technology (CSIT), 15(22)',
        link: 'https://doi.org/10.5121/csit.2025.152206',
        doi: '10.5121/csit.2025.152206',
        finding: '모바일 2D 각도 추정 중앙 오차: 측면 3.8°, 후면 5.1°, 정면 6.2°. 촬영 시점에 따라 정확도가 달라집니다.',
        applied: '척추각 변화 임계값(4°/8°)을 2D 측정오차보다 크게 설정하고 측면 촬영을 권장.'
      }
    ],

    kr: [
      {
        authors: '소재무, 김용석, 김재중, 유광수',
        year: '2010',
        title: '골프 드라이버 스윙 시 Early Extension에 의한 임팩트 변화',
        venue: '한국운동역학회지, 20(1), 83',
        link: 'https://doi.org/10.5103/kjsb.2010.20.1.083',
        doi: '10.5103/kjsb.2010.20.1.083',
        finding: 'Early Extension 교정 후 임팩트 골반 전후 이동 −1.74cm, 백스윙 탑 골반 스웨이 −2.00→−0.23cm. 클럽스피드 +6.32km/h, 비거리 +17.96m. 어드레스 척추 전방굴곡 35~45°가 이상적.',
        applied: '스웨이 ‘양호’ 5%(몸통 50cm 환산 2.5cm), 백스윙 스웨이·척추각 지표 정의의 국내 근거.'
      },
      {
        authors: '손지훈, 구도훈',
        year: '2022',
        title: '골프 스윙 시 선수와 비선수의 두부 분절 움직임 패턴 비교: 골프 헤드업에 관한 해석',
        venue: '한국융합과학회지, 11(8), 115–126',
        link: 'https://doi.org/10.24826/kscs.11.8.8',
        doi: '10.24826/kscs.11.8.8',
        finding: '비선수는 백스윙 시 이미 머리 위치가 높아지고 임팩트 때 충분히 내려오지 못함. 선수는 백스윙 중 머리가 하강하고 다운스윙에서 일관된 움직임.',
        applied: '헤드업 ‘상승’ 방향을 개선 대상으로 보고 백스윙 탑·임팩트 모두 측정.'
      },
      {
        authors: '안철진, 곽창수, 백진호',
        year: '2005',
        title: '프로골프선수의 드라이버 스윙 동작에 따른 지면반력 특성 분석',
        venue: '체육과학연구, 16(1), 130–139',
        link: 'https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART000965480',
        doi: '',
        finding: 'KPGA 프로 3명: 백스윙 0.92~0.97초, 다운스윙 0.28~0.32초 → 백스윙:다운스윙 시간 비 약 3:1.',
        applied: '템포 계산(초 단위)과 ‘양호 2.5~3.5 : 1’의 국내 근거.'
      },
      {
        authors: '조창호, 김건도, 이근춘',
        year: '2004',
        title: '골프 스윙의 어드레스와 임팩트에서 척추와 힙의 자세',
        venue: '코칭능력개발지, 6(3), 121–126',
        link: 'https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART001170545',
        doi: '',
        finding: 'KPGA 프로의 어드레스·임팩트 척추각·옆굽힘각을 측정. 아마추어는 척추를 더 굽혀 중심을 낮추다 임팩트에서 몸이 들려 불안정.',
        applied: '척추각 변화(어드레스→임팩트) 지표의 국내 근거.'
      },
      {
        authors: '김창욱',
        year: '2009',
        title: '골프스윙시 각 클럽간의 샷 분석 및 백스윙톱과 임팩트시의 체중이동분석',
        venue: '한국운동역학회지, 19(2), 287–296',
        link: 'https://doi.org/10.5103/kjsb.2009.19.2.287',
        doi: '10.5103/kjsb.2009.19.2.287',
        finding: '백스윙 톱 체중이동이 비숙련자 65.36% vs 숙련자 62.63%, 임팩트 왼발 체중은 숙련자 70.21% vs 비숙련자 57.82%. 비숙련자의 과도한 이동은 스웨이로 해석.',
        applied: '스웨이 ‘주의/개선’ 구분(과도한 백스윙 이동)의 근거.'
      },
      {
        authors: '이경헌, 권문석, 임영태',
        year: '2015',
        title: '드라이버 스윙 시 X-Factor, X-Factor Stretch와 스윙 관련 변인의 상관관계 분석',
        venue: '한국운동역학회지, 25(2), 149–155',
        link: 'https://kiss.kstudy.com/Detail/Ar?key=3348797',
        doi: '',
        finding: '엘리트 골퍼 17명(핸디캡 ≤4): X-factor·X-factor Stretch는 비거리와 유의 상관 없음. 클럽스피드(r=.798)·볼스피드(r=.948)는 상관.',
        applied: 'X-factor를 판정 점수에서 제외하고 ‘어깨선 회전 근사치’를 판정 없는 참고값으로만 표시.'
      }
    ]
  };

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  function renderGithub(list) {
    var html = '<p class="ref-sec-note">2026-12-29 GitHub API로 확인한 실제 별 수·라이선스입니다. 코드를 복사한 것이 아니라 아이디어·구조를 순수 JS로 다시 구현했습니다.</p>';
    list.forEach(function (r, i) {
      html += '<div class="ref-item">'
        + '<div class="ref-title">' + (i + 1) + '. ' + esc(r.name) + '</div>'
        + '<div class="ref-meta"><span class="m-pill star">★ ' + esc(r.stars) + '</span><span class="m-pill">' + esc(r.license) + '</span><span>' + esc(r.meta) + '</span></div>'
        + '<p class="ref-what">' + esc(r.what) + '</p>'
        + '<p class="ref-apply"><b>적용:</b> ' + esc(r.applied) + '</p>'
        + '<a class="ref-link" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.url) + '</a>'
        + '</div>';
    });
    return html;
  }

  function renderPapers(list) {
    var html = '<p class="ref-sec-note">모두 실제 출판물이며 DOI 또는 출판사·학회·KCI 원문 링크를 확인했습니다. 수치는 원문 초록·본문에서 확인한 값만 적었습니다.</p>';
    list.forEach(function (p, i) {
      html += '<div class="ref-item">'
        + '<div class="ref-title">' + (i + 1) + '. ' + esc(p.title) + '</div>'
        + '<div class="ref-meta"><span>' + esc(p.authors) + ' (' + esc(p.year) + ')</span><span>' + esc(p.venue) + '</span></div>'
        + '<p class="ref-what"><b>확인된 내용:</b> ' + esc(p.finding) + '</p>'
        + '<p class="ref-apply"><b>앱 적용:</b> ' + esc(p.applied) + '</p>'
        + (p.doi ? '<div class="ref-meta"><span class="m-pill">DOI ' + esc(p.doi) + '</span></div>' : '')
        + '<a class="ref-link" href="' + esc(p.link) + '" target="_blank" rel="noopener">' + esc(p.link) + '</a>'
        + '</div>';
    });
    return html;
  }

  function renderAll(ids) {
    var gh = document.getElementById(ids.github);
    var it = document.getElementById(ids.intl);
    var kr = document.getElementById(ids.kr);
    if (gh) gh.innerHTML = renderGithub(REFS.github);
    if (it) it.innerHTML = renderPapers(REFS.intl);
    if (kr) kr.innerHTML = renderPapers(REFS.kr);
  }

  window.SWINGCHECK_REFS = REFS;
  window.renderSwingRefs = renderAll;

  // intro.html 처럼 ID가 기본값인 페이지에서는 자동 렌더
  document.addEventListener('DOMContentLoaded', function () {
    if (document.getElementById('refs-github') && !document.getElementById('tab-settings')) {
      renderAll({ github: 'refs-github', intl: 'refs-intl', kr: 'refs-kr' });
    }
  });
})();
