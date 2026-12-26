# 세계 와인 도감 (World Wine Atlas) v1.0

11개국 대표 와인 51종의 대표 빈티지·스토리·국내 참고 시세를 카드와 목록표로 한눈에 보고, 검색·필터·정렬과 CSV(BOM)·인쇄용 목록표로 내보내는 무료 와인 도감. 도감에서 찜하거나 마신 날의 날짜·빈티지·가격·별점·한 줄 메모를 시음 노트로 남기고, 상황별 원터치 추천과 산지별 빈티지 가이드까지 담았습니다. 단일 `index.html`(CSS·JS 내장, 외부 라이브러리 0) + `manifest.json` + `sw.js` + 아이콘 3종 + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/world-wine-atlas/
- 소개: https://hakmin0509.github.io/world-wine-atlas/intro.html
- PC용 단일 파일: `/workspace/downloads/세계_와인_도감.html` (file://에서 열림, 192px 아이콘 data URI 인라인, manifest 제거, 서비스워커 미등록)
- 앱 모음 허브: https://hakmin0509.github.io/apps/ — 유틸/게임 카테고리 카드 추가 (DOM 재집계: 전체 39개 · 유틸/게임 19개)
- **피클 미니앱에는 등록하지 않음** — GitHub Pages + `/apps/` 허브 + PC HTML 전용

## 디자인

- 웜 아이보리 라이트 UI 고정: 바탕 `#FAF8F6`, 흰 카드 `#FFFFFF`, 딥 버건디 액센트 `#7A1C33`(흰 글자 대비 10.3:1)·`#5E1427`·`#F6E8EC`, 보조 배지 골드 `#7A5B14`/`#F5EDD6`·올리브 `#4E5A22`/`#ECEFDB`, 모든 숫자 `tabular-nums`.
- **라이트 모드 고정** — `color-scheme: light` 메타만 두고 `prefers-color-scheme: dark` 규칙은 넣지 않았습니다(다크 모드 에뮬레이션에서도 바탕 `rgb(250,248,246)`·카드 `rgb(255,255,255)` 유지).
- 모바일(≤979px): 화면 아래 고정 3탭 바(도감 / 내 노트 / 추천·가이드, safe-area 대응, `100dvh`). 데스크톱(≥980px): 같은 3탭을 상단 탭으로 보여 주고 본문은 1120px 한 칸. 320~767px 완전 1열, 768~1099px 카드 2열, 1100px+ 3열. 320~1440px 전 화면 가로 넘침 0.
- 목록표: 1100px+ 8열 표, 820px 이하에서는 항목 이름(`data-label`)이 붙은 줄바꿈 목록으로 바뀌어 가로 잘림이 없습니다.
- 모션: 버튼·칩·탭 `:active scale(.97)` 140ms, 토스트 240ms ease-out, 다이얼로그는 네이티브 `<dialog>`(`showModal`, Esc·배경 클릭으로 닫힘), `prefers-reduced-motion`에서 위치·크기 변화만 제거.
- 접근성: 탭 `role=tablist`(←/→/Home/End 이동), 필터 칩 `aria-pressed`, 결과 수 `aria-live`, 폼 라벨·힌트·`aria-invalid`급 오류 문구(`role=alert`), 별점은 `role=radiogroup` + 44px 별 버튼, 모든 버튼·칩·탭 44px 이상, 390px 입력 폰트 16px, 대비 위반 0.
- `impeccable detect --json` 결과: 프로젝트 폴더 0 · `index.html` 0 · `intro.html` 0 · 단독 HTML 0.

## 와인 데이터 (51종 · 11개국)

- 나라: 프랑스 9 · 이탈리아 7 · 스페인 6 · 독일 3 · 포르투갈 5 · 미국 6 · 칠레 3 · 아르헨티나 3 · 호주 4 · 뉴질랜드 2 · 남아프리카공화국 3
- 종류: 레드 32 · 화이트 11 · 스파클링 3 · 디저트 5
- 가격대(국내 참고 시세 중간값 기준): 5만 원 이하 가성비 15 · 5~20만 원 17 · 20~100만 원 11 · 100만 원+ 명품 8
- 각 와인 데이터: 나라/산지, 한글명·영문명, 종류, 주 품종, 대표 빈티지 3~5개, 와인 스토리 2~3문장, 국내 참고 시세(원 단위 하한·상한 → 만 원 표기), 가격대 구간, 어울리는 음식(페어링), 등급/성격 배지.
- 초고가: 스크리밍 이글, DRC 에셰조, 라피트, 마고, 무통, 디켐, 베가 시실리아 우니코, 노발 나시오날. 데일리: 카시예로 델 디아블로(9,000원~), 제이콥스 크릭, 까바, 아벨레다, 카테나 말벡, 몬다비 프라이빗 셀렉션 등.
- 가격은 데일리샷·와인21·해외 평균을 참고한 국내 참고 시세이며 빈티지·판매처·환율에 따라 달라집니다(2026년 12월 기준). 앱 툴바·인쇄 목록표·소개 페이지에 명시.

## 기능

1. **세계 와인 도감 (도감 탭)**
   - 카드 보기 ↔ 목록표 보기 원터치 전환(모바일에서도 넘침 0). 카드에는 배지·종류·한글/영문명·나라/산지·품종·대표 빈티지 칩·스토리·국내 시세+가격대 배지·페어링·`찜`/`시음 기록` 버튼.
   - 필터: 나라 11개국+전체, 종류 4종+전체, 가격대 4구간+전체(각 칩에 와인 수 표시). 검색: 이름·영문명·품종·스토리·산지·페어링·배지(예: `피노 누아` 5종, `라피트` 1종, `1855` 2종). 정렬: 가격 낮은순/높은순/나라순. 조건에 맞는 결과 수 실시간 표시, 0건 빈 상태 문구.
   - **CSV 내보내기**: 현재 필터·정렬된 목록을 UTF-8 BOM CSV(`세계_와인_도감.csv`)로 저장. 14열(번호·나라·산지·한글명·영문명·종류·주요 품종·대표 빈티지·시세 하한/상한(원)·가격대·페어링·배지·스토리).
   - **인쇄용 목록표**: `@media print`에서 A4 가로 목록표만 출력(상단바·탭·툴바·카드·담기 열 숨김, 인쇄 제목·출처 주석 표시). 카드 보기 상태에서 인쇄해도 목록표가 나옵니다.
2. **내 와인 셀러 & 시음 노트 (내 노트 탭)**
   - 도감·목록표·추천 목록에서 `찜` 토글(위시리스트)과 `시음 기록` 다이얼로그(와인 이름 자동 채움, 구매 빈티지 연도·마신 날짜·구매 가격·별점 1~5·한 줄 시음 메모).
   - 요약 타일: 찜한 와인(종) · 시음 노트(잔) · 평균 별점. 찜 목록에서 바로 시음 기록/찜 해제, 시음 노트 수정·삭제(확인 다이얼로그).
   - **새 와인 직접 등록**: 이름·영문명·나라·종류·빈티지·날짜·가격·별점·메모 → '직접 등록' 배지로 시음 노트에 저장.
   - 입력 검증: 빈 날짜, 네 자리 연도가 아닌 빈티지, 음수·비숫자 가격, 별점 미선택, 빈 이름.
   - **JSON 백업/복원**: `세계_와인_도감_내노트_YYYYMMDD.json` 내려받기, 파일 선택 후 확인 다이얼로그로 현재 기록 교체, 잘못된 JSON·형식 오류 메시지. `전체 지우기`(확인 다이얼로그).
   - 모든 기록은 `localStorage` 키 `world-wine-atlas.v1`에만 저장(서버 전송 없음), 새로고침 후 유지.
3. **상황별 추천 & 빈티지 가이드 (추천·가이드 탭)**
   - 원터치 큐레이션 6종: `1~3만 원대 가성비`(6종) · `10만 원대 선물·기념일`(6종) · `이야깃거리가 풍부한 명품`(8종) · `치킨 페어링`(6종) · `삼겹살 페어링`(5종) · `해산물 페어링`(6종). 목록에서 찜·시음 기록·`도감에서 보기`(도감 탭으로 이동해 그 와인 검색).
   - 주요 산지 5곳(보르도·부르고뉴·토스카나·나파밸리·리오하)의 2015·2016·2018·2019·2020 빈티지를 5점 별점과 한 줄 평가로 요약(25행). 나파밸리 2020년은 산불 연기 영향 주의 표시(2점). 빈티지 고르는 법 3항목.
4. **PWA**: `manifest.json`(id `/world-wine-atlas/`, 테마 `#7A1C33`, 배경 `#FAF8F6`, 아이콘 192·512·maskable 512), `sw.js` 캐시 `world-wine-atlas-v1` 프리캐시(index·intro·manifest·아이콘) + 네트워크 우선, 상단 `앱 설치` 버튼(`beforeinstallprompt` → 설치 프롬프트, 미지원 브라우저는 홈 화면 추가 안내 토스트), `icon.svg`(버건디 타일 + 흰 와인잔 + 골드 와인).
5. **소개 페이지 (`intro.html`)**: 히어로·카드/목록표·필터/내보내기·시음 노트·상황별 추천·빈티지 가이드·모바일 3장·설치 방법·가격/한계 안내·마무리 행동 10개 섹션. 실제 앱 스크린샷 13장(`assets/intro/`, 데스크톱 8 + 모바일 5) 포함, 외부 라이브러리·스크립트 0.

## 검수 결과

| 검수 | 결과 |
|---|---|
| 로컬 Playwright 전수 테스트 (`tmp-wine-local-test.py`) | **203/203 PASS** — 51종 렌더링·데이터 무결성, 나라/종류/가격대 필터, 검색·정렬, 카드↔목록표, CSV BOM(52행·14열), 인쇄 CSS·PDF, 찜·시음 노트 저장/수정/삭제/새로고침 유지, 직접 등록, JSON 백업·복원·오류, 추천 6종·빈티지 가이드 25행, 탭 키보드, 다크 에뮬레이션 라이트 고정, 1440/1024/768/390/320 넘침 0, 터치 타깃 44px, 콘솔 에러 0 |
| 소개 페이지 테스트 (`tmp-wine-intro-test.py`) | **48/48 PASS** — 섹션 10개, 이미지 12장 로드·alt·치수, CTA→앱 이동, 5개 해상도 넘침 0, 콘솔 에러 0 |
| PC 단독 HTML `file://` 테스트 (`tmp-wine-standalone-test.py`) | **33/33 PASS** — manifest·SW 없음, 아이콘 data URI, 필터·목록표·찜·시음 노트·새로고침 유지·CSV·JSON 백업·가이드·설치 안내, 320~1280 넘침 0, 콘솔 에러 0 |
| 허브·sitemap 테스트 (`tmp-wine-hub-test.py`) | **23/23 PASS** — 실제 DOM 39장(건강/운동 10·학습/코칭 5·유틸/게임 19·사업 5)과 칩 숫자·문구 일치, 새 카드 링크·아이콘·필터, sitemap 2개 URL |
| 라이브 검증 (`tmp-wine-live-test.py`, GitHub Pages) | **36/36 PASS** — 앱·소개·manifest·sw·아이콘·스크린샷 HTTP 200, SW `activated`·캐시 `world-wine-atlas-v1` 프리캐시 확인, 필터·검색·목록표·찜·시음 노트 새로고침 유지·CSV·가이드, 라이브 허브 39/19 및 카드 링크, 모바일 390 넘침 0, 콘솔 에러 0 |
| `impeccable detect --json` | 프로젝트 폴더 0 · `index.html` 0 · `intro.html` 0 · 단독 HTML 0 |

## 라이브 스크린샷

- `assets/live/live-desktop-1440.png` — 라이브 도감 첫 화면 (1440×900)
- `assets/live/live-mobile-390.png` — 라이브 모바일 도감 카드 (390×844 @2x)
- `assets/live/live-intro-1440.png` — 라이브 소개 페이지 첫 화면 (1440×900)
- 추가: `live-table-1440.png`, `live-cellar-1440.png`, `live-mobile-table-390.png`, `live-hub-card-1440.png`

## 파일

- `/workspace/projects/world-wine-atlas/` — `index.html`, `intro.html`, `manifest.json`, `sw.js`, `icons/`(icon.svg·192·512·maskable-512), `assets/intro/`(스크린샷 13장), `assets/live/`(라이브 스크린샷 7장), `assets/test/`(테스트 캡처·로그), `README.md`
- `/workspace/hakmin0509.github.io-repo/world-wine-atlas/` — 배포본(index·intro·manifest·sw·icons·assets/intro·assets/live·README)
- `/workspace/hakmin0509.github.io-repo/apps/index.html` — 유틸/게임 카드 추가, 전체 39·유틸/게임 19 재집계
- `/workspace/hakmin0509.github.io-repo/sitemap.xml` — `world-wine-atlas/`·`world-wine-atlas/intro.html` 등록
- `/workspace/downloads/세계_와인_도감.html` — PC용 단독 HTML
- 테스트 스크립트: `/workspace/tmp-wine-local-test.py`, `tmp-wine-intro-test.py`, `tmp-wine-standalone-test.py`, `tmp-wine-hub-test.py`, `tmp-wine-live-test.py`, `tmp-wine-shots.py`, `tmp-wine-icons.py`, `tmp-wine/build.py` (소스 조각 `tmp-wine/`)
