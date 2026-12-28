# 📚 전국 학원 · 독서실 · 스터디카페 지도 (Academy & Study Map) v1.0

지도 한 장에서 전국 주요 학원가의 **입시·보습·국영수 학원, 예체능·어학·코딩 학원, 독서실, 24시간 스터디카페, 공공도서관·열람실**을 찾는 무료 웹앱입니다.
8개 권역 **246곳 내장 DB**가 파일을 열자마자 뜨고, `내 위치 주변 찾기` 또는 빠른 지역 칩을 누르면 **OpenStreetMap Overpass API**로 반경 2km·5km의 학원·독서실·스터디카페·도서관을 실시간으로 더합니다.
라이트 모드 고정(`color-scheme: light`), 한국어 기본, 모바일 1열 우선. 피클 미니앱에는 등록하지 않았습니다.

- 앱(PWA): https://hakmin0509.github.io/academy-study-map/
- 소개: https://hakmin0509.github.io/academy-study-map/intro.html
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (`학습/코칭`, `data-academy-study-map="1"`, 전체 70개·학습/코칭 12개)
- PC 단독 HTML: `/workspace/downloads/전국_학원_독서실_지도.html`
- 허브 목록 반영용 항목: `projects/academy-study-map/docs/app-list-entry.md`

---

## 1. 기능

| 영역 | 내용 |
|---|---|
| **5종 공간 종류별 색 핀·필터** | ① 입시·보습·국영수 학원(인디고 `#312E81`, 글자 '입') ② 예체능·어학·코딩 학원(오렌지 `#EA580C`, '예') ③ 독서실(에메랄드 `#059669`, '독') ④ 스터디카페(스카이블루 `#0EA5E9`, '스') ⑤ 공공도서관·열람실(슬레이트 `#475569`, '도'). Leaflet divIcon 커스텀 핀, 종류 칩에 개수 표시 |
| **내 주변 실시간 탐색** | `내 위치 주변 찾기` → 브라우저 위치 권한 → 반경 2km/5km. Overpass로 `amenity=library/prep_school/college/language_school/music_school` 1차 질의 + 이름에 `학원/독서실/스터디카페/스터디 카페`가 든 곳 2차 질의. 운전학원·문고·GS25·부동산·카페·편의점 등 잡음 제거, 내장 DB와 겹치면 내장 항목(운영시간·전화) 유지, 새 곳만 'OpenStreetMap 실시간 조회' 표시로 추가 |
| **전국 8개 권역 내장 DB 246곳** | 군포·산본·평촌 56 · 분당·수지 41 · 강남·대치동 48 · 목동 17 · 노원·중계 24 · 부산 21 · 대구 23 · 대전 16. 빠른 지역 칩 5개(군포·산본·평촌 / 분당·수지 / 강남·대치동 / 목동·노원(중계) / 부산·대구·대전), 묶음 칩은 세부 지역 칩 2~3개로 펼침 |
| **검색·필터** | 이름·주소·설명·태그·종류 검색, 종류 칩(개수 자동), `지금 열려있는 곳`(공개 운영시간으로 지금 영업 중이거나 24시간인 곳), `필터 초기화`, 결과 없음 빈 상태 |
| **목록·지도 양방향** | 목록 카드 → `지도에서 보기`(flyTo+popup), 핀 클릭 → 해당 카드 선택. 거리(m·km) 표시, 현재 기준(지역 중심 또는 내 위치) 가까운 순 정렬, `지도 핀 N곳` 배지 |
| **운영정보·길찾기** | 운영시간(24시간 연속 운영 / 매일 HH:MM~HH:MM / 확인 필요), 공개된 전화(`tel:`), 도로명 주소(보간·근사 좌표는 `위치 근사` 표시), **네이버지도** 검색·**카카오맵 길찾기**(`map.kakao.com/link/to/이름,위도,경도`)·전화 원터치 |
| **실패·오프라인 대응** | 미러 3곳 동시 질의, 12초 제한. 모두 실패하면 12초 안에 `실시간 조회에 실패해 내장 DB만 보여 드립니다` + `다시 시도` 버튼. 오프라인이면 내장 DB만 표시. Leaflet 로드 실패 시 지도 영역 대체 문구 + 목록은 그대로 동작 |
| **출처 표기** | OpenStreetMap 기여자(ODbL), Leaflet, 참고 오픈소스 `newclear2222-idea/ACADEMY-search` · `keewon/pins_on_the_map` 링크를 앱 푸터와 소개 페이지에 표기 |

## 2. 내장 DB 246곳

| 종류 | 수 | 권역 | 수 |
|---|---:|---|---:|
| 입시·보습·국영수 학원 | 77 | 군포·산본·평촌 | 56 |
| 공공도서관·열람실 | 62 | 강남·대치동 | 48 |
| 스터디카페 | 49 | 분당·수지 | 41 |
| 예체능·어학·코딩 학원 | 38 | 노원·중계 | 24 |
| 독서실 | 20 | 대구 | 23 |
| | | 부산 | 21 |
| | | 목동 | 17 |
| | | 대전 | 16 |

- 35곳이 `24시간` 운영, 71곳은 공개 전화번호 포함.
- **좌표**: OSM 주소 포인트(`addr:street`+`addr:housenumber`) 정확 일치 216곳, 같은 도로 앞뒤 번호 보간 21곳(`approx`), 가장 가까운 번호 근사 7곳(`loose`), 도로 중심선 2곳(`centerline`). 정확 일치가 아닌 곳은 목록에 `위치 근사` 태그가 붙습니다.
- **주요 사례**: 카공족·초월·타임유·시스(산본), 베리타스·스터디플러스·스터디캡슐 독서실, 평촌청솔·깊은생각·CMS, 커피랑도서관(수내·정자·은행사거리), 두각·강대마이맥·시대인재 본관·러셀 대치·대치스터디벙커·비밀의 서재, 목동종로·목동대성·하이스트, 미래탐구·칼수학·단디 중계, 부산 부전/시민도서관·범일 어학원, 대구 송원·지성·셜대·잇올, 대전 러셀 대전·멘토즈 시청역 등.
- 데이터 파이프라인: `tools/build_data.py`가 장소 정의 + OSM 주소 인덱스(`addr_*.json`, Overpass에서 수집한 `addr:housenumber` 포인트)로 좌표를 채워 `src/places.json` 생성 → `build.py`가 앱 HTML에 JSON 인라인.

## 3. 실시간 Overpass 질의

```
1차 [out:json][timeout:20];
( nwr["amenity"="library"](around:R,lat,lng);
  nwr["amenity"="prep_school"](around:R,lat,lng);
  nwr["amenity"="college"](around:R,lat,lng);
  nwr["amenity"="language_school"](around:R,lat,lng);
  nwr["amenity"="music_school"](around:R,lat,lng); );
out center tags 250;

2차 (1차 성공 뒤에만) [out:json][timeout:20];
nwr["name"~"학원|독서실|스터디카페|스터디 카페"](around:R,lat,lng); out center tags 250;
```
- 미러: `maps.mail.ru/osm/tools/overpass/api/interpreter`, `overpass.kumi.systems/api/interpreter`, `overpass-api.de/api/interpreter`에 **동시 질의**, 가장 먼저 성공한 응답 사용(각 12초 제한). 공개 미러가 일시적으로 504를 내면 나머지로 넘어갑니다.
- 결과는 `classifyOsm()`으로 5종 분류: 스터디카페 → 독서실 → 도서관 → (잡음 제외) → 어학원·음악학원·예체능·코딩 → 학원. `문고`, 운전학원, GS25·CU·카페·약국·부동산·미용실·편의점·아파트·학교 등 제외.
- 내장 DB 병합: 이름 정규화 일치 또는 55m 이내 + 이름 포함 관계면 내장 항목 유지.
- 지역을 빠르게 연달아 바꿔도 이전 응답이 덮어쓰지 않도록 토큰(`liveToken`)으로 폐기. 같은 중심·반경 결과는 캐시.
- 2026-12-28 라이브 확인: 산본·평촌 반경 5km → 내장 56 + OSM 실시간 20 = 76곳, 스터디카페+지금 열려있는 곳 필터 16곳.

## 4. 디자인·접근성·광고

- `work/design-skills/DESIGN_GUIDE.md` 준수: 라이트 고정, 딥 인디고 `#312E81` + 에메랄드 `#059669` + 웜 화이트 `#F8FAFC`, 시스템 한국어 폰트, 종류별 점 색 5종.
- 데스크톱: 왼쪽 430px 사이드바(검색·필터·목록 스크롤) + 오른쪽 지도 `100dvh` 그리드. 모바일(<960px): 헤더 → 필터 → 지도 44dvh → 목록 1열. 320~1440px 가로 넘침 0.
- 접근성: `aria-pressed` 칩·토글, 검색 `label`, 상태 `role="status" aria-live="polite"`, 결과 없음 빈 상태와 초기화 버튼, 키보드 포커스 링, 44px 터치 타깃, `prefers-reduced-motion` 대체, 핀 `title`·키보드 포커스.
- 모션: 버튼 `:active scale(.97)` 140ms, hover는 `(hover:hover) and (pointer:fine)` 안에서만, `transition: all` 없음.
- **광고 자리**: `<head>`에 애드센스 메타·스크립트(`ca-pub-8297080251593582`), `<ins class="adsbygoogle">` 슬롯은 **목록 맨 아래 `#adSlot` 1곳만**. `intro.html`과 PC 단독 HTML에는 광고 없음(단독 HTML은 `adsbygoogle` 문자열 자체가 없음).
- `impeccable detect` 4.13.20: `index.html` **0건**, `intro.html` **0건**, PC 단독 HTML **0건**.

## 5. PWA·배포·파일 구조

- `manifest.webmanifest`(standalone, 이름 "전국 학원 · 독서실 · 스터디카페 지도", 테마 `#312E81`), `sw.js`(동일 출처 GET 네트워크 우선, 캐시 `academy-study-map-v1`, 외부 요청은 건드리지 않음), 아이콘 192/512/maskable 512/180 + `icon.svg`(인디고 타일 + 흰 핀 + 에메랄드 펼친 책).
- `build.py`: `src/part1_head.html + part2_body.html + places.json + part4_app.js → index.html`, PC 단독 HTML 생성(AdSense·manifest·canonical·SW 제거, `./intro.html` → 라이브 주소, `standalone-file` 메타), `--deploy` 시 `hakmin0509.github.io-repo/academy-study-map/`로 복사.

```
projects/academy-study-map/
  src/part1_head.html   메타·CSS 토큰·레이아웃·컴포넌트
  src/part2_body.html   마크업(헤더·검색/필터·지도·목록·광고 슬롯·푸터)
  src/part4_app.js      앱 로직(지역/위치 전환·Overpass·필터·카드·핀·팝업)
  src/places.json       내장 DB 246곳 (빌드 산출물)
  tools/build_data.py   장소 정의 + OSM 주소 좌표 보간 → places.json
  tools/make_icons.py   아이콘 5종
  tools/capture_live.py 라이브 스크린샷 → assets/live·assets/intro
  tools/update_hub.py   /apps/ 허브 카드 + sitemap
  build.py  intro.html  manifest.webmanifest  sw.js  README.md  icons/
  docs/app-list-entry.md
  tests/ test_local.py · test_standalone.py · test_intro.py · test_hub.py · test_live.py
  assets/intro/ shot-map-1440 · shot-filter-1440 · shot-mobile-390 · shot-popup-1440
  assets/live/  live-desktop-1440 · live-mobile-390 · live-filter-1440 · live-popup-1440
  assets/test/  로컬·소개·라이브 검증 스크린샷과 테스트 로그 (배포 제외)
```

## 6. 검증 결과 (2026-12-28)

| 테스트 | 결과 | 내용 |
|---|---|---|
| `tests/test_local.py` | **109 / 109 PASS** | 1440·390·320 레이아웃, 내장 246·8권역·5종, 모의 Overpass 병합(신규 4·중복 1 제외·GS25·운전·문고·무명 제외), 종류 칩 개수 일치, 스터디카페·영업중 필터, 검색·빈 상태·초기화, tel/네이버/카카오 링크, 팝업, 핀→카드 선택, 지역 칩·세부 칩, 내 위치(5km→2km), 위치 거부 안내, Overpass 실패→재시도 성공, 콘솔 에러 0 |
| `tests/test_standalone.py` | **23 / 23 PASS** | PC 단독 HTML: 광고 문자열 0, manifest/SW/canonical 없음, file://에서 56+1곳·지도·지역 칩·필터·검색, 오프라인에서 Leaflet 대체 문구 + 56곳 목록 + 대전 16곳 + 검색 |
| `tests/test_intro.py` | **33 / 33 PASS** | 광고 없음, 섹션 10개, 스크린샷 4장 로드, 권역 표·종류 수 실제 값(56/41/48/17/24/21/23/16, 77/38/20/49/62), FAQ 5개, 오픈소스 출처, 1440·390·320 넘침 0 |
| `tests/test_hub.py` | **25 / 25 PASS** | 허브 카드 1개(`data-cat="learn" data-academy-study-map="1"`), 칩 카운트 == DOM(전체 70·학습/코칭 12), sitemap 앱+소개 2 URL, 배포 파일 일치 |
| `tests/test_live.py` | **28 / 28 PASS** | 라이브 HTTP 200, 산본·평촌 76곳(내장 56 + OSM 실시간 20), 필터 16곳, 강남·대치동 내장 48, 검색 `두각` 3곳, 모바일 390, 소개 페이지 |
| `impeccable detect` | **0 / 0 / 0** | index.html · intro.html · PC 단독 HTML |

테스트 로그: `assets/test/local.log` · `standalone.log` · `intro.log` · `hub.log` · `live.log`

## 7. 한계와 약속

- 운영시간·전화·주소는 공개 정보이고 바뀔 수 있습니다. 방문·등록 전에 시설에 직접 확인해야 합니다. 앱은 학원의 광고·추천 순위를 싣지 않습니다.
- OpenStreetMap에 등록되지 않은 동네·시설은 실시간 결과가 적을 수 있고, 공개 Overpass 미러가 일시적으로 503/504를 낼 수 있습니다(이때 12초 안에 재시도 버튼).
- 위치는 `내 위치 주변 찾기`를 눌렀을 때만 브라우저에서 받아 조회에 사용하며 서버에 저장하지 않습니다. 계정·로그인 없음.
