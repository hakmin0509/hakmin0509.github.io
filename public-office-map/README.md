# 🏛️ 내 주변 관공서 지도 (Public Office Map) v1.0

내 주변 관공서를 지도와 가까운 순서 목록으로 찾는 무료 웹앱. 시청·구청·주민센터부터 우체국, 경찰서·지구대·파출소, 소방서·119안전센터, 세무서·등기소, 법원·검찰청, 보건소까지 7종을 종류별 색 핀·필터로 나누고, 위치 버튼이나 빠른 지역 칩을 누르면 반경 2km·5km 안을 OpenStreetMap Overpass API로 실시간 조회해 내장 196곳 데이터와 합쳐 보여 줍니다. 피클 미니앱에는 넣지 않았다.

- 라이브 앱(PWA): https://hakmin0509.github.io/public-office-map/
- 소개 페이지: https://hakmin0509.github.io/public-office-map/intro.html
- 앱 모음 허브 카드: https://hakmin0509.github.io/apps/ (`data-public-office-map="1"`, 유틸/게임)
- PC 단독 HTML(오프라인): `downloads/내주변_관공서_지도.html`

## 기능

| 구분 | 내용 |
|---|---|
| **7종 관공서와 필터** | ① 시청·구청·주민센터(행정복지센터, 네이비 `#1E3A5F`) ② 우체국(오렌지레드 `#C2410C`) ③ 경찰서·지구대·파출소(블루 `#1D4ED8`) ④ 소방서·119안전센터(레드 `#C92A2A`) ⑤ 세무서·등기소(에메랄드 `#047857`) ⑥ 법원·검찰청(퍼플 `#5B3FA0`) ⑦ 보건소(틸 `#0F766E`). 종류별 핀 아이콘(SVG)·목록 이름표·종류 칩(곳수 표시)이 같은 색을 씁니다. 지도는 Leaflet 1.9.4 + OpenStreetMap 타일 + Leaflet.markercluster(핀 묶음, 숫자 클러스터). |
| **내 주변 실시간 탐색** | `📍 내 위치 주변 찾기`(브라우저 Geolocation, 거부·실패 시 안내 후 빠른 지역 사용) 또는 빠른 지역 칩 **군포·산본, 서울 시청·중구, 강남·서초, 성남·분당, 수원, 안양·평촌**. 반경 **2km / 5km** 토글. 선택하면 OSM Overpass API(`amenity=townhall|post_office|police|fire_station|courthouse`, `office=government|tax`, 이름에 보건소·세무서·등기소·지방법원·검찰청)를 공개 미러 4곳에 동시에 요청해 먼저 온 응답으로 내장 목록과 합칩니다(같은 종류·150m 안 중복 제외, 관리사무소·치안센터·방범대 등 소음 제외, `remark` 오류 응답은 실패로 처리, 모두 실패·오프라인·`file://`에서는 내장 목록만). 실시간 결과에는 `OSM 실시간` 배지. |
| **"어디 가야 하지?" 민원 매칭** | 민원 칩 8종: 등초본·전입신고→주민센터(행정복지센터), 여권 발급→시청·구청, 사업자·세금→세무서·등기소, 내용증명·등기우편→우체국, 건강진단·보건증→보건소, 교통사고·분실물→경찰서·지구대·파출소, 화재·구급→소방서, 고소장·소송→법원·검찰청. 누르면 해당 종류·세부 분류(시청·구청 vs 주민센터)만 남기고 처리 기관·팁·곳수를 배너로 보여 줍니다(다시 누르면 해제, 배너의 '민원 선택 해제' 버튼). 검색어에 "여권·전입·보건증…" 같은 민원 단어를 넣어도 같은 매칭이 적용됩니다. |
| **검색·목록** | 기관명·주소·종류·지역 실시간 검색(전체 내장 DB 대상, 검색 중에는 반경 무시), 가까운 순 거리 표시, 거리순 정렬, 결과 없음 빈 상태(반경 넓히기·필터 모두 풀기 버튼). |
| **상세 카드** | `<dialog>` 상세 카드. 현재 서울 시각 기준 **운영 중 / 점심 교대 / 운영 전 / 운영 종료 / 주말 휴무 / 24시간 운영** 배지(평일 09:00~18:00, 점심 12:00~13:00 교대, 경찰·소방 24시간). **네이버지도 길찾기**(지도 검색 링크) · **카카오맵 길찾기**(`map.kakao.com/link/to/이름,위도,경도`) · **전화 걸기**(`tel:`), 주소 복사(토스트), 종류, 운영시간 안내, **휠체어·점자블록 안내**. |
| **휠체어·점자블록 안내** | 종류별 문구(행정복지센터·시청·구청·보건소·세무서·등기소·법원·검찰·우체국·경찰·소방). 행정복지센터·시청·구청 문구는 김남희 외(2021) 자주식 휠체어 사용자 접근성 실태 조사(출입구 턱, 민원 창구 높이, 끊긴 점자블록)를 인용합니다. |
| **출처 표기** | 앱 하단 '데이터와 출처': 오픈소스 `keewon/pins_on_the_map`(MIT), `seoul-fit/seoul-fit-fe`(MIT), Leaflet(BSD-2-Clause), Leaflet.markercluster(MIT), 논문 DOI `https://doi.org/10.5934/kjhe.2021.30.6.1031`, OpenStreetMap ODbL, 개인정보(위치·검색어는 브라우저 안에서만), 운영 판정의 한계. |
| **PWA** | `manifest.webmanifest` + `sw.js`(앱 셸 프리캐시·network-first) + 아이콘 192/512/maskable + 설치 버튼(`beforeinstallprompt`). |

- 라이트 모드 고정(`color-scheme: light`), 한국어(`lang="ko"`), 네이비 `#1E3A5F` + 웜 화이트 `#F7F8FA`.
- 애드센스: `<meta name="google-adsense-account" content="ca-pub-8297080251593582">` + 스크립트, `<ins class="adsbygoogle">` 슬롯은 **목록 하단(`#adsenseSlot`) 1곳**뿐. `data-ad-slot` 이 없고 `adsbygoogle.push()` 를 부르지 않아 미승인 상태 콘솔 오류 0(라이브 실측: 콘솔 오류 0, AdSense 가 자동 광고용 ins 를 스스로 끼워 넣을 때는 `#adsenseSlot ins.adsbygoogle` 이 1개 그대로). `intro.html`·PC 단독 HTML 에는 광고 없음.
- 개인정보: 위치는 브라우저 안에서 거리 계산에만 쓰고 서버로 보내지 않음. 검색어·선택 기록 저장 없음.

## 내장 데이터 196곳 (`src/data.js`)

- 유형별: admin 90 · post 30 · police 30 · fire 8 · tax 14 · court 12 · health 12. **196곳 모두 좌표·주소·전화번호 있음.**
- 지역: 군포·산본 26, 안양·평촌 32, 서울 시청·중구·종로 36, 강남·서초 36, 성남·분당 23, 수원 43.
- 좌표: OpenStreetMap Overpass/Nominatim(2026-12-28). 주소·전화번호: 각 지자체 홈페이지, 경기남부·서울경찰청, 소방청, 국세청 `전국세무관서 기본사항`, 대법원 `각급법원 안내`, 대검찰청, 우정사업본부, 행정복지센터 공개 디렉터리(boda.or.kr·bokjicard.co.kr) 교차 확인. 자세한 표는 `docs/sources.md`.
- 수원시 전화번호는 2025-07-01 개편(031-228 → 031-5191) 반영, 수원 경찰서는 2025-08 명칭 변경(수원중앙→수원장안, 수원남부→수원영통) 반영.

## 폴더 구조

```
projects/public-office-map/
  src/part1_head.html     ← head + CSS(라이트 전용)
  src/part2_body.html     ← 앱 마크업 + SW 등록 마커
  src/data.js             ← 내장 196곳 DB (tools/build_data.py 산출)
  src/app.js              ← 지도·필터·검색·민원 매칭·Overpass·상세 카드·상태 판정
  src/vendor/             ← leaflet.css/js 1.9.4, MarkerCluster css/js 1.5.3 (빌드 시 인라인)
  intro.html              ← 소개 페이지(섹션 9개, 실사용 스크린샷, 광고 없음)
  build.py                ← index.html + PC 단독 HTML + 배포 복사
  manifest.webmanifest, sw.js, icons/
  assets/intro/           ← 소개 페이지 스크린샷(라이브 앱 캡처 shot-*.png)
  assets/live/            ← 라이브 검증 스크린샷(live-*.png)
  assets/test/            ← 테스트 로그
  docs/app-list-entry.md  ← 앱 목록 문서 반영용 원문
  docs/sources.md         ← 데이터 출처·확인 기록
  tools/build_data.py, make_icons.py, update_hub.py, capture_intro.py, detect.py
  tests/test_local.py, test_standalone.py, test_intro.py, test_hub.py, test_live.py
```

## 빌드·검증

```bash
cd /workspace/projects/public-office-map
python3 tools/build_data.py             # (필요 시) src/data.js 재생성
python3 tools/make_icons.py
python3 build.py                        # index.html + downloads/내주변_관공서_지도.html
python3 tests/test_local.py             # 로컬 Playwright 전수 (104)
python3 tests/test_standalone.py        # file:// 단독 HTML (23)
python3 tests/test_intro.py             # intro.html (31)
python3 build.py --deploy && python3 tools/update_hub.py   # 배포 + 허브/사이트맵
python3 tests/test_hub.py               # 허브 카드·sitemap (18)
python3 tests/test_live.py              # 라이브 검증 + live-* 스크린샷 (54)
python3 tools/detect.py index|intro|standalone              # impeccable detect
```

## 검증 결과 (2026-12-28)

| 검사 | 결과 |
|---|---|
| `tests/test_local.py` | 104 / 104 PASS — 내장 196곳·전화번호 196·7종, 필터·민원 매칭 8종·검색·빈 상태·반경 2km/5km, 빠른 지역 6곳, 상세 카드(운영 배지·네이버/카카오/전화·접근성·논문·복사), 지오로케이션(성공/거부), Overpass 모의(우체국·행정복지센터·보건소 추가, 관리사무소 소음 제외, 전화 정규화) 및 실패 폴백, 1440/390/320 넘침 0, 콘솔 오류 0 |
| `tests/test_standalone.py` | 23 / 23 PASS — 오프라인 `file://`: 광고·Overpass 요청 0(타일만), 목록·지역·민원·검색·상세 동작, 페이지 오류 0 |
| `tests/test_intro.py` | 31 / 31 PASS — h1 1개·제목 단계·섹션 8+, 이미지 8장 로드·alt·치수, 광고 0, 외부 링크 noopener, MIT 2곳·DOI 링크, 1440/1024/768/390/320 넘침 0 |
| `tests/test_hub.py` | 18 / 18 PASS — 허브 카드 1개(`data-public-office-map`,`util`), 칩 카운트 == DOM(작업 시점 69개·유틸 36), sitemap 앱·소개 2 URL(중복 0), 앱 lastmod 2026-12-28 |
| `tests/test_live.py` | 54 / 54 PASS — 라이브 HTTP 200(앱·소개·manifest·sw·아이콘·소개 샷·허브·허브 아이콘·sitemap), 실제 AdSense 스크립트로 콘솔 오류 0, Overpass 실시간 응답(군포·산본 5km: 내장 51곳 + 실시간 41곳 = 92곳 안팎), 필터·민원·지역·상세·모바일·SW·허브 카드·소개 페이지 확인 |
| `tools/detect.py index` | TOTAL 0 (1440 5상태 · 390 3상태) |
| `tools/detect.py intro` | TOTAL 0 (1440 · 390) |
| `tools/detect.py standalone` | TOTAL 0 (기본 · 상세 카드) |

- 라이브 스크린샷(`assets/live/`): `live-desktop-1440.png`, `live-mobile-390.png`, `live-filter-1440.png` (+ `live-seoul-1440.png`, `live-case-1440.png`, `live-detail-1440.png`, `live-mobile-list-390.png`, `live-mobile-case-390.png`, `live-hub-card.png`, `live-intro-1440.png`, `live-intro-full-1440.png`, `live-intro-390.png`).
- PC 단독 HTML: `/workspace/downloads/내주변_관공서_지도.html` (308,592 bytes, Leaflet·마커클러스터·내장 DB·CSS·JS 인라인).
- 실시간 조회 실측(2026-12-28, 군포·산본 5km): 내장 51곳 + OSM 실시간 41곳 = 92곳(의왕시청·의왕우체국·안양 각 동 행정복지센터 등). 서울 시청·중구 5km 에서는 내장 + 실시간으로 100곳 이상.
- 같은 날 저녁 Overpass 공개 서버가 429·504 로 몰리자, 앱은 15초 안에 "실시간 조회에 연결하지 못했습니다. 내장 목록만 보여 드립니다." 로 폴백하고 내장 목록(군포·산본 5km 51곳)을 그대로 보여 주는 것을 라이브에서 확인했다(그래서 라이브 재실행 스크린샷 일부는 실시간 결과 대신 이 폴백 문구를 보여 줄 수 있다. `assets/intro/shot-*.png` 는 실시간 41곳이 더해진 상태로 캡처).

## 참고

- `docs/sources.md`: 유형별 개수·좌표·전화번호 출처와 확인 경로.
- `docs/app-list-entry.md`: 앱 모음 허브 목록 문서(`memory/topics/app-hub/docs/app-list.md`)에 붙일 항목.
- 피클 미니앱 등록 없음. GitHub Pages(`hakmin0509/hakmin0509.github.io` 저장소의 `public-office-map/`) + `/apps/` 허브 카드 + `sitemap.xml` 2 URL 만 만들었다.
