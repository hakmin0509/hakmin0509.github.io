# 세계 주유소 기름값 랩 (World Fuel Price Lab) v2.0

**한국 전국 최저가 주유소 찾기**(내 위치 주변 실시간·권역 프리셋 7곳 56곳·유종 4종·필터·절약액·길찾기·즐겨찾기·가격 제보)와 **세계 111개국 휘발유·경유 가격 순위**, 유류세·보조금 분석, **내 차 풀탱크 세계 비교 계산기**, **주유 장부**를 한 화면에 담은 무료 웹앱(PWA)입니다. v2.0에서 국내 최저가 탭과 **제휴·광고 카드 1곳 + AdSense 배너 슬롯 1곳 + 광고·수익 설정**, 선택형 **한국석유공사 오피넷(Opinet) API 키** 설정을 더했습니다. (피클 미니앱 등록 없음)

- **라이브 앱**: https://hakmin0509.github.io/world-fuel-lab/
- **소개 페이지**: https://hakmin0509.github.io/world-fuel-lab/intro.html
- **앱 허브**: https://hakmin0509.github.io/apps/ (유틸/게임 카테고리. DOM 재집계 전체 58·유틸/게임 29, 카드 `유틸/게임 · v2.0`)
- **PC용 단독 HTML**: `/workspace/downloads/세계_주유소_기름값_랩.html` (더블클릭해 `file://`로 열림, manifest·서비스워커 없음, 아이콘 인라인 data URI)
- **소스 폴더**: `/workspace/projects/world-fuel-lab/` → 배포 저장소 `world-fuel-lab/`
- **조립 소스**: `/workspace/tmp-fuel/` (`01_head.html`, `style.css`, `02_body.html`, `app-data.js`, `korea-data.js`, `app-logic.js`, `03_tail.html`, `build.py`, `build_data.py`, `build_korea_data.py`)

---

## 1. 핵심 기능

### ① 한국 전국 최저가 주유소 (기본 탭 · `panel-nearby`)
- **실시간 주변 검색**: `내 위치 주변 주유소 찾기` → 브라우저 Geolocation → OpenStreetMap **Overpass API**(`amenity=fuel`, 반경 2km, 무료)로 실제 주유소 탐색. 엔드포인트 4곳 순차 시도(`overpass-api.de` → `maps.mail.ru` → `overpass.private.coffee` → `overpass.kumi.systems`). 실패·차단·위치 거부 시 **내장 정선 DB 폴백**(내 위치 20km 안 → 없으면 가장 가까운 권역) + 상태 배너 안내.
  - OSM에는 가격이 없어 `가격 미확인`으로 표시하고, 카드의 **가격 제보**로 저장하면 순위·절약액에 바로 반영.
  - 내장 DB와 150m 이내 중복은 DB 쪽(가격 있음)만 남기고 합칩니다.
- **권역 프리셋 7곳 · 내장 정선 DB 56곳**: 군포·안양·수원(13) / 서울·강남·영등포(10) / 인천·부천(6) / 부산·해운대(6) / 대구·대전·광주(9) / 제주(4) / 고속도로·알뜰(8). 2026년 12월 국내 시세 수준을 반영한 참고값(휘발유 1,628~1,805원/L, 경유 · 고급휘발유 · LPG 포함).
  - 여러 도시·노선에 걸친 권역(대구·대전·광주, 고속도로·알뜰)은 센터가 없어 거리 표시를 생략하고, 거리순을 고르면 최저가순으로 정렬하며 안내 문구를 보여 줍니다.
- **유종 4종**: 휘발유 · 경유 · 고급휘발유 · LPG (유종마다 취급 주유소만 표시, 카드에 다른 유종 가격도 함께 표시)
- **필터 5종**: 전체 · 알뜰주유소 · 셀프 · 세차장 · 24시 (칩에 개수 표시) / **정렬 2종**: 최저가순 · 거리순(하버사인)
- **내 주유 조건 → 절약액 계산**: 한 달 주유량(기본 150L, 100/150/200/300L 빠른 선택)과 내 차 연비(기본 12km/L)를 넣으면 카드마다
  - 평균가 대비 차이(예: `평균보다 56원 저렴`)
  - `월 150L 기준 ₩8,427 절약`
  - `왕복 8.9km 유류비 ₩1,208 빼면 ₩7,220` (왕복 거리 ÷ 연비 × 가격을 차감)
  을 계산하고, 요약 팩트(표시 주유소 · 평균 가격 · 최저가 · 월 최대 절약)도 갱신합니다.
- **주유소 카드**: 순위 배지(1위 최저가) · 상호 · 브랜드 · 지역/거리 · 리터당 가격 · 평균 대비 · 가격 막대 · 특징 태그(알뜰·셀프·세차·24시) · 절약액 · **카카오맵(`map.kakao.com/link/to/이름,위도,경도`)·네이버지도·구글맵 길찾기 원클릭 링크** · **☆ 즐겨찾기** · **가격 제보**(리터당 원, 500~5,000원 검증, 내 제보 지우기)
- **즐겨찾기**: 스냅샷을 `localStorage`에 저장, 권역 칩 `★ 즐겨찾기 N`에서 모아 보기(빈 상태 안내 포함)
- **가격 제보**: `localStorage`에 `주유소ID|유종` 키로 저장(제보 날짜 표시), 목록 정렬·평균·절약액에 즉시 반영
- **제휴·광고 카드 1곳**: 목록 세 번째 카드 뒤 `제휴·광고` 라벨의 차량용품·세차·블랙박스 슬롯. 제휴 URL이 저장돼 있으면 `rel="noopener sponsored"` 링크, 없으면 `광고·수익 설정` 버튼(외부 요청 0)
- **오피넷 API 키(선택)**: `근거·가이드` 탭에서 무료 인증키를 저장하면 `내 위치 주변 주유소 찾기` 때 **오피넷 `aroundAll.do`**(WGS84→KATEC 좌표 변환, `prodcd` B027/D047/B034/K015, 반경 2000m, `out=json`)를 먼저 시도하고, 실패하면 Overpass → 내장 DB 순으로 자동 전환. 키가 없으면 오피넷 요청 자체를 하지 않습니다(기본 상태 외부 요청 0).
- localStorage 키: `world-fuel-lab.favs.v1`, `world-fuel-lab.reports.v1`, `world-fuel-lab.cond.v1`, `world-fuel-lab.opinet.v1`, `world-fuel-lab.ads.v1` (+ 기존 `world-fuel-lab.log.v1`)

### ② 세계 유가 랭킹 & 비교 (v1.0 기능 그대로 유지)
- **111개국 최신 데이터 (GlobalPetrolPrices.com 2026-12-21 기준, 원자료 171개국 중 대륙별 대표 111개국)**
  - 최고가: 홍콩 $4.43, 말라위 $3.24, 노르웨이 $2.56, 싱가포르 $2.43, 이스라엘 $2.36 …
  - 최저가: 리비아 $0.023, 이란 $0.029, 베네수엘라 $0.035 …
  - 한국 $1.26, 일본 $1.06, 미국 $1.01, 대만 $0.99, 세계 평균 $1.45, 최고가 ÷ 최저가 약 193배
- 휘발유 ↔ 경유 토글(경유 110개국, 이라크 제외), 환율 변환기(슬라이더 1,100~1,700원 + 숫자 500~3,000원, 기본 1,400원/$), 정렬 5종, 대륙 5개·가격 구간 4개 필터, 국가 검색, 카드↔목록표 전환, CSV(BOM) 내보내기 — 모두 v1.0과 동일

### ③ 내 차 주유비 & 주유 장부 (`panel-mycar`)
- 풀탱크 세계 비교 계산기(한국·홍콩·미국·사우디아라비아·리비아, 50L 기준 한국 ₩88,200 등), 오피넷 주변 주유소 링크
- 주유 장부(날짜·주유소명·주유량·단가·주행거리 → 총 주유비·평균 연비·월별 주유비), 입력 검증, JSON 백업·복원, 깨진 파일 에러 처리 — v1.0과 동일

### ④ 세금·원인 (`panel-causes`)
- 가격 차이 193배 설명, 나라별 유류세 비중 37개국 막대, 유류세·보조금 시뮬레이터(프리셋 4종), 소득 대비 유류비 고통 지수(108개국) — v1.0과 동일

### ⑤ 근거·가이드 + 광고·수익 설정 (`panel-sources`)
- **AdSense 배너 슬롯 1곳**(탭 상단): 기본은 안내 데모 배너, 외부 스크립트 로드 0
- **📢 광고·수익 설정 (`#adsSettings`)**: AdSense 게시자 ID(`ca-pub-` + 숫자 16자리 검증) · 광고 슬롯 ID(숫자 6~12자리) · 제휴 링크 URL(https 검증) 저장/초기화. 유효한 게시자 ID+슬롯 ID가 저장됐을 때만 `#adsenseSlot`이 `<ins class="adsbygoogle" data-ad-client data-ad-slot>`로 바뀌고 AdSense 스크립트(`pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=...`)를 불러옵니다. 초기화하면 스크립트까지 제거.
- **오피넷 API 키 설정 (`#opinetSettings`)**: 영문·숫자 8자 이상 검증, 저장·키 보기(마스킹 토글)·지우기, localStorage에만 보관
- 데이터 출처(GlobalPetrolPrices.com · 오피넷 · 국내 정선 DB 56곳 · OpenStreetMap Overpass API), 논문·보고서 4편, 참고 오픈소스 5곳, 사용 안내 5단계, 데이터 주의점, 앱 정보(v2.0 · 2026-12-21 · 세계 111개국 · 국내 56곳)

---

## 2. 디자인·품질

- `work/design-skills/DESIGN_GUIDE.md` 준수: 라이트 모드 고정(`color-scheme: light`, 다크 미디어쿼리 없음), 배경 `#F5F7FA` · 카드 `#FFFFFF` · 딥 에메랄드 `#0F766E` 포인트, 최고가 코랄 `#B42318` / 최저가 에메랄드 `#047857`
- 모바일 390px: 1열 카드 + **하단 5탭 바**(국내 최저가·세계 유가·내 차·세금·원인·가이드, safe-area 대응) / 768px+ 상단 탭 / 1024px+ 국내 카드 2열·세계 카드 2열
- 터치 타깃 44px 이상(버튼·칩·지도 링크·즐겨찾기·제보·입력·탭), 가로 넘침 0(320~1440), `:focus-visible` 링, 라이브 리전(`role="status"`), 폼 `label`·에러 `role="alert"`, `prefers-reduced-motion` 대체
- 외부 라이브러리 0(폰트·스크립트·CSS 외부 요청 0), 아이콘은 인라인 SVG. 기본 상태에서 네트워크 요청은 같은 출처(HTML·매니페스트·아이콘)뿐
- PWA: `manifest.json`(테마 `#0F766E`, 아이콘 4종), `sw.js` 캐시 **`world-fuel-lab-v2`**(네트워크 우선 + 오프라인 캐시)
- `impeccable detect --json`: `index.html` **0건**, `intro.html` **0건**, 프로젝트 폴더 **0건** (`assets/test/detect-*.json`)

### 파일 구조
```
projects/world-fuel-lab/
  index.html            # 앱 본체 (조립된 단일 HTML, v2.0)
  intro.html            # 소개 페이지 (v2.0 · 실제 앱 스크린샷 16장)
  manifest.json · sw.js
  icons/                # icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png
  assets/intro/         # 소개 페이지용 실제 앱 스크린샷 23장 (1440/390)
  assets/live/          # 라이브 검증 스크린샷
  assets/test/          # 테스트 로그·테스트 스크립트 사본·detect JSON·빌드 스크립트 사본
  README.md
/workspace/tmp-fuel/    # 조립 소스: 01_head.html, style.css, 02_body.html, app-data.js, korea-data.js, app-logic.js, 03_tail.html, build.py, build_data.py, build_korea_data.py, sw.js, manifest.json
```

---

## 3. 빌드·배포

```bash
python3 /workspace/tmp-fuel/build_korea_data.py   # (필요 시) 국내 정선 DB korea-data.js 재생성
python3 /workspace/tmp-fuel/build_data.py         # (필요 시) 세계 111개국 app-data.js 재생성
python3 /workspace/tmp-fuel/build.py              # index.html + PC 단독 HTML + 배포 저장소(world-fuel-lab/) 복사 + 허브 아이콘
python3 /workspace/tmp-fuel-hub-v2-update.py      # 앱 허브 카드 v2.0 문구·sitemap lastmod 갱신
```

---

## 4. 검수 결과 (2026-12-27)

| 검수 | 결과 | 비고 |
|---|---|---|
| 로컬 전수 테스트 (`tmp-fuel-local-test.py`) | **279/279 PASS** | v1.0 200건 회귀 + v2.0 79건: 국내 최저가 기본 탭·카드 11장·요약 팩트·권역 7곳(서울 9·인천 5·부산 5·제주 4·대구대전광주 8·고속도로 8)·유종 4종(경유 11·고급 4·LPG 2)·필터 5종·정렬 2종·거리 기준 없는 권역 안내·월 주유량 300L·연비 8km/L 절약액 재계산·즐겨찾기 추가/보기/새로고침 유지/해제·가격 제보 열기/빈 값 에러/저장/유지/지우기·OSM 실시간(mock) 병합·가격 제보 순위 반영·Overpass 전부 실패 폴백·위치 권한 거부·오피넷 실시간(mock)·오피넷 실패→Overpass 전환·광고 설정 검증 3종/저장/AdSense ins·스크립트/제휴 링크 `rel~=sponsored`/유지/초기화·오피넷 키 검증/저장/보기/유지/초기화·5탭 키보드 이동·5개 해상도 5탭 넘침 0·터치 타깃 44px·다크 설정에서 라이트 고정·콘솔 에러 0 |
| 소개 페이지 (`tmp-fuel-intro-test.py`) | **53/53 PASS** | v2 h1·섹션 9+·이미지 16장 로드·alt·앵커 7개·CTA→앱 이동·1440/1024/768/390/320 넘침 0·터치 타깃·콘솔 0 |
| PC 단독 HTML `file://` (`tmp-fuel-standalone-test.py`) | **43/43 PASS** | v1 33건 회귀 + 국내 최저가·즐겨찾기·가격 제보·새로고침 유지·광고 설정 기본·외부 요청 0·5탭 5해상도 넘침 0 |
| 앱 허브 (`tmp-fuel-hub-test.py`) | **25/25 PASS** | 전체 58·유틸/게임 29 DOM 일치, 카드 v2.0 문구, 아이콘, 링크, sitemap, 넘침 0 |
| 라이브 검증 (`tmp-fuel-live-test.py`) | **51/51 PASS** | HTTP 200, 기본 국내 최저가 카드 11·요약 팩트, 세계 111개국 회귀(검색·유럽 31·환율·목록표·CSV·경유 110), SW active·제어·캐시 `world-fuel-lab-v2`, **실제 Geolocation(군포 산본)+Overpass 실시간 — OSM 3곳+내장 DB 4곳=7곳**, live 칩·내 위치 거리, 광고 설정 저장→AdSense ins·스크립트→제휴 링크→초기화, 오피넷 키 저장·초기화, 모바일 390 5탭·내려침 0, 소개 페이지 이미지 16장·앱 이동, 허브 카드 v2.0, 콘솔·4xx·외부 요청 0 |
| `impeccable detect` | **0건 / 0건 / 0건** | `index.html`, `intro.html`, 프로젝트 폴더 (`assets/test/detect-index.json`, `detect-intro.json`, `detect-folder.json`) |

- 테스트 스크립트: `/workspace/tmp-fuel-local-test.py`, `tmp-fuel-intro-test.py`, `tmp-fuel-standalone-test.py`, `tmp-fuel-hub-test.py`, `tmp-fuel-live-test.py`, `tmp-fuel-shots.py`, `tmp-fuel-hub-v2-update.py` (사본은 `assets/test/`)
- **필수 라이브 스크린샷 3장**: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-intro-1440.png` (+ `live-nearby-1440.png`, `live-nearby-geo-1440.png`, `live-ranking-1440.png`, `live-mycar-1440.png`, `live-causes-1440.png`, `live-guide-1440.png`, `live-mobile-nearby-cards-390.png`, `live-mobile-ranking-390.png`, `live-mobile-mycar-390.png`, `live-hub-card-1440.png`)
- **배포 커밋**: `19bf78e` (v2.0 본배포: 앱·소개·허브 카드·sitemap·검수 로그), 라이브 스크린샷·README 갱신 커밋은 `git log` 참고

---

## 5. 알려진 한계

- 세계 유가(2026-12-21 기준 국가별 평균 소매가)와 국내 정선 DB(2026년 12월 시세 수준 참고값)는 실제 주유소 가격과 다를 수 있습니다. 가격 제보와 지도 앱·오피넷에서 최신 가격을 확인하세요.
- 실시간 주변 검색은 OpenStreetMap Overpass API 공개 서버를 쓰므로 일시적으로 느리거나 막힐 수 있고, 이때 내장 정선 DB로 자동 폴백합니다. 한국 OSM의 주유소 등록 수는 지역에 따라 적을 수 있습니다.
- 오피넷 API는 무료 인증키와 하루 호출 한도가 있고, 브라우저에서 직접 호출이 막히면 Overpass/내장 DB로 자동 전환됩니다.
- AdSense는 유효한 게시자 ID·슬롯 ID를 저장했을 때만 스크립트를 불러오며, 실제 광고 게재·수익 지급은 Google AdSense 계정 승인 뒤에 시작됩니다.
- 즐겨찾기·가격 제보·주유 장부·설정은 브라우저 `localStorage`에만 저장되므로 브라우저 데이터를 지우면 함께 사라집니다(주유 장부는 JSON 백업 가능).
- 경유 데이터가 없는 이라크는 세계 랭킹 경유 보기에서 제외됩니다(휘발유 111개국, 경유 110개국).
