# 하우스 플랜 3D — 집짓기 3도면 · 3D 일조 · 위치분석

순수 HTML/CSS/JS + Three.js(r160 로컬 벤더링) PWA. 서버비 0원(GitHub Pages).
라이브: https://hakmin0509.github.io/house-plan-3d/

## 기능
- **① 설계** — 2D 평면도 편집기(SVG): 방 추가/선택/드래그 이동/크기 조절(0.3m 스냅), 변별 창·문 배치(외벽 자동 판정), 창·문 드래그 이동·너비 ±·삭제, 원클릭 프리셋 3종(24평 소형 단독 / 32평 ㄱ자 마당주택 / 38평 남향 패시브), 실시간 면적(㎡·평)·건폐율 참고, 1·2층 편집.
- **② 3도면** — 평면도(치수 체인·총치수·방 이름/면적·창/문·절단선 A–A'), 입면도(동·서·남·북 4면, 지붕·층고·창호, 실제 방위 표기), 단면도(절선 위치·방향 슬라이더, 줄기초·슬래브·벽체 해칭·지붕 트러스·단열). PNG 저장(2× 1800px), 인쇄/A4 가로 PDF(평면 전 층 + 입면 + 단면).
- **③ 3D 일조** — 평면 데이터로 벽·창호(문)·층·지붕을 실시간 3D 생성. 계절(하지/춘추분/동지) × 시각(06~18시) 태양 고도·방위로 실시간 그림자, 지붕 토글, 나침반 방위(0~359°), OrbitControls 회전·줌, WebGL 미지원 폴백 안내.
- **④ 위치 분석** — 지역 위도 프리셋 7곳, 정면 방위, 층수·지붕·층고, 방위별 창호비(WWR) 자동 집계 → 종합 100점(방위 일조 40 + 맞통풍 25 + 창호비 20 + 대지·배치 15), 계절별 태양고도·낮 길이, 여름 과열/겨울 단열/통풍 경고, 방 배치 추천.
- **⑤ 근거·논문** — 검증된 국외 논문 9편(DOI 링크) + GitHub 오픈소스 6선 비교표.
- localStorage 자동 저장(`house_plan_3d_v1`), PWA manifest + service worker(`house-plan-3d-v1`).

## 근거 논문 9편 (2026-12-30 KST OpenAlex·Crossref 조회, DOI 해석 확인)
1. Andersson et al. (1985) Energy and Buildings 8(3) 205–224 — 10.1016/0378-7788(85)90005-2
2. Vasaturo et al. (2018) Building Simulation 11(6) 1163–1177 — 10.1007/s12273-018-0470-8
3. Benincá et al. (2023) Energy and Buildings 285 112838 — 10.1016/j.enbuild.2023.112838
4. Fernandez-Antolin et al. (2019) Sustainability 11(18) 4816 — 10.3390/su11184816
5. Yang et al. (2015) Journal of Engineering 2015 538254 — 10.1155/2015/538254
6. Liu et al. (2021) Sustainability 13(11) 6138 — 10.3390/su13116138
7. Zhong et al. (2022) Building and Environment 212 108797 — 10.1016/j.buildenv.2022.108797
8. Jiang et al. (2020) Sustainability 12(3) 1046 — 10.3390/su12031046
9. Hachem-Vermette et al. (2013) Solar Energy 95 42–64 — 10.1016/j.solener.2013.06.002

## GitHub 오픈소스 (2026-12-30 gh API 조회)
- furnishup/blueprint3d — ★2,015 · MIT
- aalavandhaann/blueprint-js — ★592 · MIT
- cvdlab/react-planner — ★1,496 · MIT
- wy51ai/floorplan-3d — ★4,332 · MIT
- CodyMQ/threejs-3d-room-designer — ★469 · 라이선스 표시 없음
- mrdoob/three.js — ★123,343 · MIT (3D 뷰에 사용)

## 파일
- `index.html`, `css/style.css`, `manifest.json`, `sw.js`, `icons/`
- `js/data.js` 프리셋·논문·저장소·도시 / `js/geom.js` 기하 집계 / `js/analysis.js` 위치분석 엔진
- `js/plan.js` 편집기·평면 도면 / `js/drawings.js` 입면·단면 / `js/scene3d.js` Three.js 3D / `js/app.js` 앱
- `js/vendor/three.module.min.js`(r160, MIT), `js/vendor/OrbitControls.js`(r160, MIT)

※ 간이 예비 설계·교육용 시뮬레이션이며 실제 인허가·건축사 설계를 대체할 수 없습니다.
