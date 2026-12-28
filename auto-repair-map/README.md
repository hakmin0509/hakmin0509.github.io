# 🔧 내 주변 정비소·검사소 지도 (Auto Repair & Inspection Map)

내 위치나 지역을 고르면 반경 3km·5km 안의 **교통안전공단 자동차검사소, 민간 지정 종합검사정비소, 일반 정비소·카센터, 타이어·배터리·경정비**를 지도에서 찾아 주는 무료 앱(PWA, 라이트 모드 고정, 모바일 1열 우선). Leaflet·OpenStreetMap 지도에 4색 커스텀 핀으로 표시하고, Overpass API로 주변 정비소를 실시간으로 더 찾으며, 내장 169곳은 인터넷이 없어도 바로 보여 줍니다. ‘내 차 검사 언제지?’ 검사 주기 계산기와 준비물 체크리스트도 들어 있습니다.

- 앱: https://hakmin0509.github.io/auto-repair-map/
- 소개: https://hakmin0509.github.io/auto-repair-map/intro.html
- PC 단독 HTML: `downloads/내주변_정비소_검사소_지도.html`
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (`data-auto-repair-map="1"`, 유틸/게임, 2026-12-28 밤 기준 전체 70개 · 유틸 36개)
- 피클 미니앱에는 등록하지 않음. 체크리스트 상태만 `localStorage`(`auto-repair-map.prep.v1`)에 저장하며, **위치 좌표는 브라우저 안에서만 사용하고 저장·전송하지 않음**.

## 기능

1. **4대 정비·검사소 종류별 지도 마커 & 필터** — Leaflet 1.9.4 + OpenStreetMap 타일 + 커스텀 SVG 핀(분류 글자 TS·검·정·타).
   - ① **교통안전공단(TS) 직영 자동차검사소** (파랑 `#1D4ED8`, 전국 59곳)
   - ② **민간 지정 종합검사정비소** (초록 `#047857`, 43곳 — 군포 당동 `OK자동차1급정비공장`·`군포역현대서비스`·`㈜삼손종합정비`·`동군포현대서비스`, 군포 당동 경계 `이카검사정비(주)`, 의왕·안양·수원·성남·서울 강남·서초·마포·영등포)
   - ③ **일반 정비소·카센터** (주황 `#C2410C`, 40곳)
   - ④ **타이어·배터리·경정비** (보라 `#6D28D9`, 27곳)
   - 필터 칩 4개로 종류별 켜기/끄기(켜기 전에도 해당 반경의 개수를 칩에 표시), 거리순 정렬, 30곳씩 ‘더 보기’.
2. **실시간 내 주변 탐색(OSM Overpass API) + 내장 기본 DB 169곳**
   - `📍 내 위치 주변 찾기`(Geolocation, 권한 거부·실패 안내) 또는 빠른 지역 칩 5개: `군포·당동·산본`, `안양·의왕`, `서울 강남·서초`, `서울 마포·영등포`, `수원·분당`. 반경 3km/5km 토글(기본 5km; 수원·분당과 마포·영등포 칩은 두 중심점의 합집합).
   - Overpass 질의: `shop=car_repair`, `shop=tyres`, `amenity=vehicle_inspection` → 중심점별 `around:R,lat,lng`, `out center tags 200`. 엔드포인트 5곳을 묶음으로 나눠 같은 묶음 2곳에 동시에 요청해 먼저 답한 쪽을 사용(① overpass.openstreetmap.fr + overpass-api.de → ② kumi.systems + lz4.overpass-api.de → ③ private.coffee, 각 9초 타임아웃; 공개 Overpass 서버가 붐빌 때를 대비).
   - OSM 결과 분류: 이름/태그로 ①~④ 자동 배정, 전화번호 `+82` 정규화, 내장 DB·OSM 항목과 이름 같고 0.5km 이내 또는 40m 이내면 중복 제거.
   - 실패·오프라인 시: 상태 문구만 경고로 바꾸고 내장 목록 유지. Leaflet CDN을 못 불러오면 **SVG 간이 약도**(검색 반경 원·북쪽 표시·색 핀 클릭)로 자동 전환.
   - `file://`·오프라인에서도 즉시 동작(내장 169곳·계산기·체크리스트는 네트워크 없이 동작).
3. **“내 차 검사 언제지?” 검사 주기 계산기**
   - 입력: 최초 등록 연·월, 차종(비사업용 승용 / 비사업용 경·소형 승합·화물 / 사업용 승용·경·소형 승합·화물), 등록 지역(수도권·광역시=종합검사 시행지역 / 그 외).
   - 규칙(자동차관리법 시행규칙 별표 15의2, 2024.12.17 개정): 비사업용 승용 = 최초 유효기간 5년 후 2년마다(차령 4년 초과 + 수도권·광역시면 종합검사); 비사업용 경·소형 승합·화물 = 최초 2년, 차령 4년 이하 2년·초과 1년; 사업용(승용·경·소형) = 최초 2년 후 1년마다.
   - 결과: 다음 검사 예정일(유효기간 만료일), D-day와 상태(예정/검사 기간/기한 후 31일 이내/기한 초과), 검사 종류와 사유, 차령, 검사 가능 기간(만료 전 90일~후 31일), 예상 수수료(TS 공단 기준: 정기 17,000~29,000원, 종합 부하 48,000~65,000원·무부하 34,000~49,000원), 앞으로 3회 일정, 직전 기한이 지났을 때 경고 문구.
   - 준비물 체크리스트 6가지(자동차등록증·신분증·의무보험·검사 통지서·미납 과태료/세금·사이버검사소 예약) + `TS 사이버검사소 예약(cyberts.kr)`·`1577-0990` 링크.
4. **상세 카드 & 원터치 길찾기**
   - 목록 카드·상세 시트에 현재 영업 여부 배지(한국 시간 기준: 평일·토요일 시간 비교, 일요일 휴무, 토요일 시간 미확인은 ‘전화 확인’, 시간 정보 없음은 ‘영업시간 확인 필요’).
   - 상세 시트: 종류 배지·거리·이름·영업 여부·운영시간·주소·전화·안내·출처. **네이버지도 검색 / 카카오맵 길찾기(내 위치를 찾았다면 from 자동 입력) / 전화 걸기(`tel:`)**. 목록 카드에서도 전화·지도 바로 가기.
5. **안내 탭** — 마커 4종 설명, 정기검사와 종합검사 차이, TS 공단 수수료 표, 데이터 출처·한계, 검사 전 1분 자가 점검.
6. **광고 자리** — 목록 하단 1곳에만 AdSense `<ins class="adsbygoogle">`(meta `google-adsense-account` + 스크립트 포함, `data-ad-slot`·push 없음 → 미승인 상태 콘솔 오류 0). 소개 페이지·PC 단독 HTML에는 광고 없음(빌드 시 제거).
7. **PWA** — `manifest.webmanifest`, 서비스워커(`sw.js`, 같은 출처 네트워크 우선·오프라인 캐시), 아이콘 180/192/512/maskable.

## 내장 데이터 (169곳)

| 구분 | 수 | 출처 |
|---|---|---|
| ① 교통안전공단(TS) 직영 검사소 | 59 | 한국교통안전공단 자동차검사소 안내(주소·대표전화), 좌표는 공공데이터포털 「전국자동차검사소표준데이터」 공공 행 |
| ② 민간 지정 종합검사정비소 | 43 | 「전국자동차검사소표준데이터」 + 공개 지정정비사업자 목록(의왕·안양·성남·강남·서초·마포·영등포)로 교차 확인 |
| ③ 일반 정비소·카센터 | 40 | 「전국자동차정비업체표준데이터」에서 1·2급 위주로 선별 |
| ④ 타이어·배터리·경정비 | 27 | 「전국자동차정비업체표준데이터」에서 이름 기준 선별 |

- 좌표: 공공데이터 위경도 우선, 일부 민간 지정정비사업자는 공개 지도·공공데이터 좌표로 보완. DB 생성 스크립트는 `tools/build_places.py`, 결과는 `src/places.json`.
- 빠른 지역 3·5km 반경 내 내장 항목 수(예: 군포·당동·산본 5km 35곳, 안양·의왕 5km 42곳, 서울 마포·영등포 5km 20곳)와 무관하게, 전체 내장 목록은 169곳.

## 계산식 (앱 로직과 동일)

- 날짜는 UTC 자정 기준 연·월·일(등록일을 모르므로 매월 1일)로 계산하고, ‘오늘’은 `Date.now() + 9h`의 UTC 날짜(한국 시간)를 사용.
- 만료일 열: `exp[0] = 등록일 + (승용 60개월 / 그 외 24개월)`, `exp[n+1] = exp[n] + validityMonths(type, monthsBetween(등록일, exp[n]))` — `passenger` 24개월, `commercial` 12개월, `small`은 만료 시점 차령 ≤ 48개월이면 24개월·초과면 12개월.
- 다음 검사: `exp[i] + 31일 ≥ 오늘`을 만족하는 첫 `exp[i]`. 상태: `오늘 > exp+31일`(over, 선택상 도달 안 함) / `exp ≤ 오늘 ≤ exp+31일`(late, 기한 후 31일 이내) / `0 ≤ D-day ≤ 90`(window, 검사 기간) / 그 외(wait). 직전 만료일이 이미 `+31일`을 넘겼으면 `prevPast`로 경고 문구 추가.
- 검사 종류: `area === 'metro' && monthsBetween(등록일, 다음 만료일) > 48` → 종합검사, 아니면 정기검사.
- 영업 여부: 한국 시간 요일·시각(분 포함 소수)과 `hours = [평일 시작, 평일 종료, 토요일 시작, 토요일 종료]` 비교.
- 거리: Haversine(지구 반지름 6371km). 다중 중심점은 최소 거리로 판정.

## 파일

- `src/part1_head.html` — head + CSS(라이트 고정, 다크 미디어쿼리 없음)
- `src/part2_body.html` — 마크업(주변 찾기·검사 계산기·안내 3탭, 상세 시트, 광고 자리)
- `src/part3_js.html` — 지도·필터·Overpass·폴백 약도·상세 시트·계산기·체크리스트 로직(`/*__PLACES__*/[]` 자리에 빌드 시 DB 주입)
- `src/places.json` — 내장 DB 169곳(빌드 산출물)
- `build.py` — index.html + PC 단독 HTML(`downloads/내주변_정비소_검사소_지도.html`, 광고·SW·소개 링크 제거) + `--deploy` 시 `hakmin0509.github.io-repo/auto-repair-map/` 복사
- `intro.html`, `manifest.webmanifest`, `sw.js`, `icons/*`, `assets/intro/*`, `assets/live/*`, `assets/test/*`
- `tests/test_local.py`, `tests/test_standalone.py`, `tests/test_intro.py`, `tests/test_hub.py`, `tests/test_live.py`, `tests/fixtures/overpass-gunpo.json`
- `tools/build_places.py`, `tools/make_icons.py`, `tools/capture_intro.py`, `tools/update_hub.py`
- `docs/app-list-entry.md` — `memory/topics/app-hub/docs/app-list.md` 반영용 항목

## 검증 결과 (2026-12-28)

- `impeccable detect --json` → `index.html` 0건 · `intro.html` 0건 · PC 단독 HTML 0건
- 로컬 Playwright `tests/test_local.py` → **157/157 통과** (내장 DB 169곳·4종 분포·좌표/전화 검증, 이카검사정비·TS 안양 포함, Leaflet 지도·마커 수 일치·거리순 정렬·중복 제거, OSM 픽스처 병합 21곳, 필터/지역 칩/반경 3·5km, 상세 시트·tel/네이버/카카오 링크·Escape·전화번호 없는 곳 tel 숨김, 영업 여부 8케이스, 계산기 18케이스(2019-06·2022-03·2024-03·2015·2000-01·2026-12·지연 등)·렌더 8케이스, 체크리스트 저장/복원/초기화, 탭·해시, 내 위치 GPS·kakao from, 권한 거부 메시지, Overpass 실패 폴백, Leaflet 차단 SVG 약도 클릭, 1440/390/320 넘침 0·콘솔 오류 0)
- 단독 HTML `tests/test_standalone.py` → **39/39 통과** (`file://`, 광고·SW·manifest·소개 링크 제거, 온라인 Leaflet+OSM 동작, 오프라인 Leaflet 없음→SVG 약도 35핀·내장 35곳·계산기, 1440/390 넘침 0·콘솔 오류 0)
- 소개 페이지 `tests/test_intro.py` → **47/47 통과** (1440/768/390/320 넘침 0, h1 2줄 이하, 섹션 8개, 이미지 5장 로드·alt, 카드 4·기능 4·단계 3·FAQ 4, 로컬 링크 유효, 광고 없음, 콘솔 오류 0)
- 허브 `tests/test_hub.py` → **33/33 통과** (카드 `data-auto-repair-map="1"`, 전체 70·유틸 36 칩 일치, 필터, 아이콘 로드, sitemap 2개 URL·유효 XML·lastmod 2026-12-28)
- 라이브 `tests/test_live.py` → **47/47 통과** — https://hakmin0509.github.io/auto-repair-map/ (HTTP 200: 앱·소개·매니페스트·SW·아이콘·허브 카드·허브 아이콘·sitemap, Leaflet CDN 지도·실시간 Overpass 21곳 병합(내장 35곳+OSM 21곳=56곳)·마커 수 일치, 상세 시트·네이버지도·카카오맵·tel 링크, 필터 토글·안양·의왕 칩과 TS 안양 검사소, 계산기 2022-03 → 2027-03-01·2024-03 사업용, 서비스워커 등록, 소개 페이지 이미지 로드, 허브 카드·유틸 필터, 1440/390 넘침 0·콘솔 오류 0). 라이브 스크린샷: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-calculator-1440.png`(그 밖에 live-detail-1440·live-mobile-390-detail·live-calculator-390·live-intro-1440·live-intro-390·live-hub-card)
- 공개 Overpass 서버가 한때 504를 연달아 돌려줄 때가 있어(라이브 검증 중 overpass-api.de·kumi.systems 등 동시 장애 확인), 5개 인스턴스를 3묶음(openstreetmap.fr+overpass-api.de → kumi+lz4 → private.coffee)으로 묶어 2곳 동시 요청·먼저 응답 우선으로 바꿔 라이브 47/47을 통과했습니다. 모두 실패하면 내장 목록만으로 동작합니다.
