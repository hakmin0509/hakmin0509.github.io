# 클린루 (CleanLoo) · 깨끗한 화장실 지도

내 주변 공중화장실을 **청결 별점(5.0 만점)·거리순**으로 비교하고, 비데·기저귀교환대·장애인칸·24시간 개방 등 6종 필터로 걸러 **Google Maps·카카오맵·네이버지도로 바로 길찾기**하는 무료 웹앱(PWA)입니다. **v2.1**은 미니멀 UI 다이어트 — 상단 컨트롤 2줄, 화장실 카드 4줄·버튼 2개(길찾기·상세 · 제보), 전체 기능은 상세 모달로 접었고, 여기에 **매장별 QR 스캔 카운터(`?spot=`)·사장님용 QR 통계판(`?stats=`)·매장 전용 QR 생성기·5개 언어 QR 스티커 시안**을 더했습니다. v2.0은 첫 화면 1초 컷 리뉴얼·지금 열림·원터치 상태 제보·외국인용 한국어 보여주기(Ask Local)·가장 가까운 열린 곳 바로 길찾기·남녀공용/분리 배지를 더했고, v1.2는 **프리미엄 UI**, **서울 25개 자치구 전 지역 + 전국 181곳 정선 데이터**, **전국 공공데이터 23,895곳 실시간 연결(주변 5km·전국 검색)**, **구·동·역·장소명 실시간 검색**, **1·2·5km OSM 실시간 검색**, **Supabase 실시간 공유 DB(선택)**, **한국어(KO)·영어(EN)·일본어(JP)·중국어 간체(CN)·중국어 번체(TW)·베트남어(VI)·태국어(TH)·인도네시아어(ID) 8개 국어**를 담았습니다. URL 쿼리 `?lang=zh-TW`처럼 언어를 지정해 바로 열 수도 있습니다.

- **라이브 앱**: https://hakmin0509.github.io/clean-toilet-rank/
- **소개 페이지**: https://hakmin0509.github.io/clean-toilet-rank/intro.html
- **앱 허브**: https://hakmin0509.github.io/apps/ (유틸/게임 카테고리. 카드 설명 `v2.1 · 미니멀 2줄 컨트롤·4줄 카드·상세 모달·8개 국어`)
- **PC용 단독 HTML**: `/workspace/downloads/클린루_깨끗한_화장실_지도.html` (더블클릭해 `file://`로 열림, manifest·서비스워커 없음, 아이콘 인라인 data URI, 8개 국어·181곳 포함, `?lang=` 지원)
- **소스 폴더**: `/workspace/projects/clean-toilet-rank/` → 배포 저장소 `clean-toilet-rank/`
- **피클 미니앱 등록 없음** (2026-12-26 이후 새 앱은 미니앱 제외)


## v2.1 (2026-12-28) — 매장 QR 스캔 카운터 · 사장님 통계판 · 5개 언어 QR 스티커 시안

### ① 매장별 QR 스캔 카운터 (`?spot=<spotId>`)
- QR을 열면 기존 `toilet_reviews` 테이블에 **`[[scan:<spotId>|<lang>|<hour>]]`**(rating 3, client_id `q-…`) 행으로 기록합니다(스키마 변경 없음·anon 공개 RLS 그대로). 언어는 `?lang=` 또는 브라우저 언어를 `ko·en·ja·zh-CN·zh-TW·vi·th·id`로 정규화하고, 시간은 **서울 시각(Asia/Seoul) 0~23시**를 태그에 남깁니다.
- **60초 중복 방지**: 같은 브라우저에서 같은 `spotId`를 60초 안에 다시 열거나 새로고침하면 `localStorage.cleanloo_scan_ts_v1` 타임스탬프로 판단해 다시 세지 않습니다.
- **localStorage 폴백**: 공유 DB 연결이 끊겼거나 POST가 실패하면 `localStorage.cleanloo_scans_v1`에 남아 통계판이 그대로 동작합니다. 기록 성공 시 전용 조회 `text=like.[[scan:<spotId>|*`로 최대 2,000건을 따로 불러와 통계판에 합칩니다.
- 화면에는 `?spot=` 진입 시에만 작은 배지 `📍 매장 체크 · <spotId> · 통계 보기 →`가 나타나고 기존 첫 화면 흐름은 바꾸지 않습니다.

### ② 리뷰 오염 0 · 상태 제보 매장 연결
- `pullShared()`는 `[[scan:…]]` 행을 **리뷰 목록·별점 평균·리뷰 수·상태 제보 어디에도 넣지 않고** 스팟별 스캔 통계(`S.sharedScans`)로만 분리합니다.
- 원터치 상태 제보는 `?spot=`으로 들어온 세션이면 `[[status:<closed|nopaper|code>|spot:<spotId>]]`로 매장을 함께 남깁니다(기존 `[[status:…]]` 태그와 100% 호환). 통계판은 `이 매장 QR에서 들어온 제보`와 `전체 연결 제보`를 구분해 보여 줍니다.

### ③ 사장님용 QR 통계판 (`?stats=<spotId>` · 가이드·근거 탭 → `📊 매장 QR 통계`)
- 매장 ID 입력·`새로고침` + **오늘 / 최근 7일 / 누적 스캔** 카드 3개, **언어별 비중 막대**(실제 집계 언어), **시간대별 분포 0~23시 미니 막대**(가장 붐비는 시간 강조), **상태 제보 건수**(문 닫힘·휴지 없음·비번 필요), **데이터 출처 배지**(`실시간 공유 DB` vs `내 기기 저장`), `QR만 열린 횟수 기준(중복 60초 제외)` 안내.
- `?stats=demo-sanbon-01`로 직접 열면 가이드 탭의 통계 블록으로 자동 이동합니다. 기본 매장 ID는 `demo-sanbon-01`(또는 접속한 `?spot=` 값).

### ④ 매장 전용 QR 생성기 + 5개 언어 스티커 시안
- 매장 ID + 기본 언어(자동 감지 / 8개 언어) → `https://hakmin0509.github.io/clean-toilet-rank/?spot=<id>(&lang=…)` 주소를 만들고 **로컬 `assets/qrcode.js`(qrcode-generator 1.4.4, MIT, 외부 CDN 없음)** 로 실제 스캔 가능한 QR(SVG)을 그립니다. `QR PNG 저장`(흰 여백 포함 PNG 다운로드)과 `인쇄용 보기`(인쇄 시트) 제공.
- **테스트용 스티커 시안**: `/workspace/downloads/cleanloo-qr-sticker-sample.html` · `.png` (1080×1520). `demo-sanbon-01` QR, `깨끗한 화장실 안내 · CleanLoo` 한·英·简·繁·日 한 줄 헤더, 3개 아이콘(휴지 버리는 곳·비데 사용법·휴지 없음·고장 신고) 5개 언어 안내, 하단 `DEMO · demo-sanbon-01 · 스캔 횟수 자동 집계`. PNG는 OpenCV `QRCodeDetector`로 디코딩해 URL 일치를 확인했습니다.
- 8개 국어 UI 문구 36개를 `CLEANLOO_QR_I18N`으로 추가 병합 · `sw.js` 캐시 **`clean-toilet-rank-v9`**(`assets/qrcode.js` 프리캐시 포함) · footer `CleanLoo v2.1`.

### ⑤ 검수 (2026-12-28)
- **실제 Supabase `cleanloo-db`**: `?spot=demo-sanbon-01&lang=zh-TW` 페이지에서 실제 POST→`toilet_reviews` id 22 저장 성공(`[[scan:demo-sanbon-01|zh-TW|12]]`, rating 3, client_id `q-…`), 새로고침 시 60초 중복 방지로 추가 POST 0건, `?stats=demo-sanbon-01`에서 공유 DB 1건 조회·언어/시간대/출처 표시 확인.
- **로컬 Playwright 85/85** (콘솔·JS 에러 0, 390×844·1440×900 넘침 0, 리뷰 오염 0, QR 생성기 PNG·스티커 PNG 디코딩 일치 포함).
- **라이브 Playwright 31/31**: 기본·`?stats=demo-sanbon-01` HTTP 200, `sw.js` `clean-toilet-rank-v9`, `assets/qrcode.js` 200, 390×844·1440×900 콘솔/JS/4xx 0·가로 넘침 0, 라이브 통계판 실시간 공유 DB 1건(zh-TW·12시) 표시, QR 생성기 PNG 다운로드 디코딩 일치, 스크린샷 `cleanloo-screenshots/v21-stats-mobile.png`·`v21-stats-desktop.png` 저장.
- 테스트로 공유 DB에 남은 `demo-sanbon-01` 스캔 행 1건은 anon 정책상 삭제할 수 없어 유지했습니다.

---

## v2.1 (2026-12-28) — 미니멀 UI 다이어트 (기능 유지 · 겉면만 절반 이하)

### ① 상단 컨트롤 4줄 → 2줄
- **1줄**: 넓은 검색창(`#place-search`) + `[내 주변]`(`#geo-btn`) + `[최단 길찾기]` 컴팩트 아이콘(`#near-open-btn`, 카카오/Google 길찾기·토스트 유지).
- **2줄**: `[📍 군포·산본역 ▾]` 권역 드롭다운(`#region-toggle` → 12개 권역 팝오버 `#preset-row`) + `[지금 열림]` 토글(`#open-now-btn`) + `[청결순 ▾]` 정렬 드롭다운(`#sort-toggle`, 청결순·거리순) + `[필터 ▾]` 팝오버(`#filter-toggle`, 시설 7종 + OSM 1/2/5km 반경).
- 기존 가로 스크롤 권역 칩줄·필터 칩줄·긴 첫 화면 안내는 접었고, `#region-current`는 스크린리더용으로만 유지했습니다. 390px에서 8개 국어 모두 두 줄·가로 넘침 0·권역 라벨 말줄임 0.

### ② 화장실 카드 4줄·버튼 2개
- 겉면은 `t-head`(순위 배지 + 이름 + ★별점), `t-info-line`(위치·거리·도보·열림 상태 + 최근 상태 제보 경고 1개), `t-facility-line`(핵심 시설 최대 3개 + `+N`), `t-actions`(초록 `[길찾기]` + `[상세 · 제보]`)만 남겼습니다. 기존 전체 배지 8개·상태 제보 3버튼·리뷰 폼·즐겨찾기는 카드 겉면에서 제거해 지도 요약 카드도 같은 미니멀 규칙으로 맞췄습니다.
- 카드 본문 클릭·`[상세 · 제보]` 버튼 모두 상세 모달을 엽니다. 390×844 첫 화면에 1·2·3위 카드가 시원하게 보이고, 1440에서는 1·2위 카드가 2열로 들어옵니다.

### ③ 상세 모달(`#detail-modal`)에 전체 기능 보존
- 주소(위치 힌트·메모 포함)·운영시간·출처·요금, 청결도 게이지, 전체 시설 태그(남녀공용/분리 포함), 원터치 상태 제보 3종(문 닫힘·휴지 없음·비번 필요), 지도 앱 선택(카카오맵·네이버지도·Google Maps), 리뷰·별점, 즐겨찾기 저장, 지도 탭에서는 `목록에서 보기`.
- 공유 DB 갱신·제보·즐겨찾기로 모달을 다시 그려도 입력 중인 리뷰 초안(별점·한줄평)은 유지합니다. Esc·배경 클릭·×로 닫히고 배경 스크롤 잠금·포커스 트랩·포커스 복귀를 적용했습니다.
- **참고(공유 DB 테스트 데이터)**: v2.1 초기 로컬 검수 중 POST 차단 전에 `gp-cityhall`의 `toilet_reviews`에 테스트 리뷰 6건(id 12·13·15·17·19·21: 내용 4건 `아주 깨끗하고 냄새가 없어요` 4점, 빈 한줄평 2건 5점)과 상태 제보 `[[status:nopaper]]` 7건(id 9·10·11·14·16·18·20)이 기록되었습니다. 상태 제보는 최근 3시간만 카드에 표시되고 자동 만료되며, 리뷰는 누적됩니다. anon 정책상 삭제 권한이 없어 Supabase 대시보드의 Table Editor에서 해당 id 행을 지워야 완전히 제거됩니다. 이후 로컬·라이브 검수는 POST를 모의 응답으로 가로채 추가 기록이 없습니다.

### ④ 다국어·배포·검수
- 새 UI 키 22개 추가: 총 **336개 UI 키 × 8개 국어** (`ko, en, ja, zh, zh-TW, vi, th, id`), 외국어 모드 한글 잔존 0(Ask Local 큰 한글 문장만 예외), `?lang=` 유지.
- `sw.js` 캐시 **`clean-toilet-rank-v9`**, `manifest.json`·메타·푸터 v2.1, `/apps/` 허브 카드 v2.1, `intro.html` 문구·스크린샷 10장 갱신, `/workspace/downloads/클린루_깨끗한_화장실_지도.html` 덮어쓰기(**899,397 bytes**). 피클 미니앱 등록 없음.
- **로컬 Playwright 94/94**: i18n 8개 국어×336키, 390×844 8개 국어 2줄 컨트롤·카드 2장 이상 완전 노출·가로 넘침 0·권역 라벨 말줄임 0, 1440 컨트롤 2줄·카드 2장, 팝오버 3종(12개 권역·정렬 2·필터 7칩+반경 3), 지금 열림 토글, 비데 필터·OSM 반경, 카드 4줄·버튼 2개, 상세 모달 전체 기능·상태 제보·즐겨찾기·리뷰 저장·초안 유지, Ask Local, 지도 요약 카드, 가이드·광고 슬롯, 외국어 Google 길찾기·한글 0.
- **라이브 Playwright 71/71**: v2.1 메타·푸터·SW v8·실시간 공유 모드, 390×844 카드 2장 완전 노출, 1440 카드 2장, 팝오버·상세 모달·상태 제보·즐겨찾기·Ask Local·지도·가이드, 8개 국어 `?lang=` 넘침 0·한글 0, 소개·허브 v2.1, 콘솔·4xx 0.
- **PC 단독 HTML 18/18** (`file://`, manifest·SW 없음, v2.1 카드·팝오버·상세 모달·영어 전환).
- **`impeccable detect` 0건**: index 390/1440 주변·랭킹, 1440 지도, 390/1440 가이드, 390 상세 모달, intro 1440.
- 새 라이브 스크린샷: `assets/live/live-mobile-390.png`, `live-desktop-1440.png`, `live-detail-modal-390.png`, `live-detail-after-report-390.png`, `live-map-390.png`, `live-mobile-390-{en,ja,zh,zh-TW,vi,th,id}.png`, `live-intro-1440.png`, `live-hub-card-1440.png`.

---

## v2.0 (2026-12-28) — 첫 화면 1초 컷 리뉴얼 + 경쟁 앱 보완 4가지

### ① 첫 화면 1초 컷 리뉴얼 (모바일 390×844 + 데스크톱 1440×900)
- **모드 스트립 이동**: 헤더의 `● 실시간 공유 모드 | 공유 DB 설정` 바를 첫 화면에서 제거하고 **가이드·근거 탭 맨 위(`.guide-mode-strip`)로 이동**했습니다. 같은 `#mode-badge`·`#queue-chip`·`#mode-set-btn` 요소를 그대로 씁니다.
- **지역 12개 프리셋 → 가로 1줄 스크롤 칩**: `#preset-row`를 `display:flex; flex-wrap:nowrap; overflow-x:auto; white-space:nowrap` 한 줄(높이 44px 칩)으로 압축하고, 선택된 권역 칩이 보이도록 `scrollPresetActive()`가 가로 스크롤 위치를 맞춥니다. (2열 6줄 격자 CSS 제거)
- **첫 화면 위쪽 순서**: `[내 위치 주변 바로 찾기(주 버튼) + 가장 가까운 열린 곳 바로 길찾기(노란 강조)] → [검색창 1줄 + OSM 1·2·5km 반경 같은 줄] → [지역 칩 한 줄] → [정렬 + 필터 한 줄(가로 스크롤)] → 목록`. 주변·랭킹 탭의 긴 제목·설명(`.panel-head`)은 시각적으로 숨기고(`sr-only`) 스크린리더용으로만 남겼습니다.
- **실측 (라이브 `?cb=` 새 로드, 390×844)**: 카드 1위 군포시청 민원실 화장실 `top 336 → bottom 715` (하단 탭바 상단 777)으로 **스크롤 없이 1위 카드 전체 + 2위 카드 제목부(top 723)까지** 보입니다. 8개 국어 모두 카드 1위가 첫 화면에 들어오며(vi/id는 카드 높이 413px로 1위가 끝까지 보임), 1440×900에서는 1·2위 카드가 2열로 `bottom 832`에 들어옵니다.

### ② 경쟁 앱(모두의 화장실·화장실 어디?·급해·Flush) 보완 4가지
1. **`지금 열림` 필터·배지 (`openNow`)**: 필터 칩 2번째에 추가. `analyzeHours(t)`가 **서울 시각(Asia/Seoul)** 기준으로 운영시간을 해석합니다 — `open24`·`24시간`·`24`·`상시`·`00:00~24:00` → `24시간`, 파싱 가능한 시간 범위(야간 `18:00~09:00`·자정 `10:00~00:00`·`6시~23시`·`정시(09:00~18:00, 평일만)`·`(평일)… (토요일)…`·`월요일휴관` 포함) → `지금 열림`/`지금 닫힘`, 해석이 어려운 공공데이터(`연중무휴`, `9`, 빈 값) → 보수적으로 `운영시간 확인`(필터에서 제외). 카드에는 `지금 열림`(민트)·`지금 닫힘`(빨강)·`24시간`(앰버)·`운영시간 확인`(블루) 배지 + 운영시간 배지.
2. **원터치 상태 제보 (`문 닫힘`·`휴지 없음`·`비번 필요`)**: 카드와 지도 요약 카드에 44px 버튼 3개(`data-act="report-status"`). 누르면 즉시 `localStorage.cleanloo_status_v1`에 저장되고 카드 배지 `휴지 없음 제보 · 방금`(최근 3시간, 60초 중복 차단)이 뜹니다. 공유 DB에는 **기존 `toilet_reviews` 테이블에 전용 태그 `[[status:closed|nopaper|code]]`(rating 3, client_id `s-…`)로 POST**하고, `pullShared()`가 이 태그 행을 리뷰 평균에서 빼고 상태 제보로만 읽습니다(스키마 변경 없음, 실패 시 기기 저장만 유지). 같은 기기에서 `문 닫힘` 제보가 최근 3시간 안이면 `지금 열림` 필터와 `가장 가까운 열린 곳`에서 제외합니다.
3. **외국인용 한국어 보여주기 (`🙋 화장실 묻기` / Ask Local)**: 헤더 오른쪽 앰버 버튼(모바일은 🙋 아이콘, 600px+는 글자 포함). 누르면 전체 화면 모달(`#ask-modal`, `role="dialog" aria-modal="true"`)에 큰 한글 **“죄송하지만, 가장 가까운 화장실이 어디에 있나요?”**(28~42px, `lang="ko"`, 8개 국어에서도 한국어 유지) + 현재 언어 설명·`알겠어요` 버튼. `Esc`·배경 클릭·닫기·`알겠어요`로 닫히고 포커스가 원래 버튼으로 돌아가며 배경 스크롤을 잠급니다.
4. **가장 가까운 열린 곳 바로 길찾기 + 남녀공용/분리 배지**:
   - `#near-open-btn`: 현재 목록(필터·검색 반영)에서 `지금 열림/24시간`이고 최근 `문 닫힘` 제보가 없는 곳 중 최단 거리 1곳을 골라 한국어는 **카카오맵 길찾기**, 그 외 언어는 **Google Maps 길찾기**로 새 창을 열고 토스트 `가장 가까운 열린 곳: {name} · {dist}`를 띄웁니다. 열린 곳이 없으면 안내 토스트.
   - **남녀공용 / 남녀분리**: OSM `unisex=yes` → `남녀공용`, `unisex=no`+`male/female` 또는 `male=yes & female=yes` → `남녀분리` 배지. 목록 스냅샷·백업 JSON에 `unisex` 필드를 보존합니다(데이터가 있는 화장실에만 표시).

### ③ 다국어·배포·검수
- **가이드 사용법(howto) 8개 국어 갱신**: 새 첫 화면(내 위치 주변 바로 찾기·가장 가까운 열린 곳 바로 길찾기·가로 스크롤 지역 칩·7가지 필터·지금 열림 배지·원터치 상태 제보·🙋 화장실 묻기)에 맞게 사용법 4단계 HTML을 ko(body.html)+7개 국어(i18n guide.howto) 모두 고쳤습니다.
- 새 키 27개(총 **314개 UI 키 × 8개 국어**): `geoBtn` 갱신, `nearOpenBtn`, `toastNearOpen`, `toastNearOpenNone`, `askLocalBtn`, `askLocalAria`, `askKicker`, `askExplain`, `askDone`, `askCloseAria`, `filterOpenNow`, `badgeClosedNow`, `badgeHoursCheck`, `badge24h`, `badgeUnisex`, `badgeSeparate`, `statusReportLabel`, `statusReportAria`, `repClosed`, `repNoPaper`, `repCode`, `repBadgeFmt`, `agoNow`, `agoMin`, `agoHour`, `toastStatusReported`, `toastStatusDuplicate`. 인도네시아어 `btnGoogle`/`btnKakao`를 `Rute Google Maps`/`Rute Kakao Map`으로 줄여 모바일 카드가 2줄 안에 들어가게 했습니다.
- 외국어 모드 한글 잔존 0(단, Ask Local 모달의 큰 한글 문장 `.ask-ko`만 예외) · `sw.js` 캐시 **`clean-toilet-rank-v7`** · `manifest.json` 설명 갱신 · `/apps/` 허브 카드 `v2.0` · `intro.html` v2.0 문구·FAQ·스크린샷 10장 갱신 · PC 단독 HTML `/workspace/downloads/클린루_깨끗한_화장실_지도.html` 덮어쓰기(865,197 bytes). 피클 미니앱 등록 없음.
- **로컬 Playwright 158/158**: i18n 8개 국어×314키, 390×844 8개 국어 첫 화면(ko 카드1 완전+카드2 노출, 외국어 카드1 노출), 1440 첫 화면 1·2위 카드, 헤더 모드 스트립 제거·가이드 이동, 프리셋 12개 가로 스크롤 한 줄, 정렬·필터 한 줄, `analyzeHours` 21케이스(평일·토요일·야간·자정·월요일휴관·`24`·`9`·`연중무휴`·빈 값·`정시()`·`6시~23시`), openNow 필터(닫힘·미상 제외), 상태 제보 저장·배지·중복 차단·새로고침 유지·openNow 제외·POST 본문(`[[status:nopaper]]`, rating 3)·공유 태그 파싱(별점 미반영 52+1=53), Ask Local 모달 8개 국어(문장·큰 글씨·번역·Esc·배경·버튼·포커스 복귀), 가장 가까운 열린 곳(카카오/구글 + 최단거리), OSM 목업 남녀공용·분리·24시간 배지(ko/en/ja), 넘침 0(320/390/768/1440 × 8개 국어 × 4탭 = 128뷰), 외국어 한글 누출 0, PC 단독 HTML(`file://`, 8개 국어·`?lang=vi`, manifest/SW 없음).
- **라이브 Playwright 72/72**: v2.0 메타·푸터·SW v7·`clean-toilet-rank-v7`·실시간 공유 모드, 390×844 첫 화면 카드1 `336–715`(탭바 777)·카드2 `723`·프리셋 한 줄 스크롤·모드 스트립 첫 화면 비노출·가이드 탭 상단 노출, 1440×900 1·2위 카드 완전 노출, openNow 필터 112곳(닫힘 0), 원터치 상태 제보(모의 POST로 공유 DB 오염 없이 본문 확인), Ask Local 모달 ko/en, 가장 가까운 열린 곳 카카오맵·토스트, `?lang=` 8개 국어 제목·칩·버튼·aria·넘침 0·카드 노출, 소개·허브 카드 v2.0, 콘솔·4xx/5xx 0.
- **`impeccable detect` 0건**: index 1440 around/guide, intro 1440, index 390 around/guide/ask modal.
- 새 라이브 스크린샷: `assets/live/live-mobile-390.png`, `live-desktop-1440.png`, `live-ask-local-390.png`, `live-ask-local-en-1440.png`, `live-opennow-390.png`, `live-opennow-1440.png`, `live-status-report-390.png`, `live-guide-1440.png`, `live-mobile-guide-390.png`, `live-mobile-guide-sb-390.png`, `live-mobile-map-390.png`, `live-mobile-report-390.png`, `live-search-1440.png`, `live-map-1440.png`, `live-menu-1440.png`, `live-menu-390.png`, `live-mobile-390-{en,ja,zh,zh-TW,vi,th,id}.png`, `live-desktop-1440-{en,zh-TW,vi,th,id}.png`, `live-hub-card-1440.png`, `live-intro-1440.png`.
- **참고**: 검수 중 라이브 공유 DB `toilet_reviews`에 테스트 상태 제보 1건(`gp-cityhall`, `[[status:nopaper]]`, 2026-12-28 07:08 KST)이 실제로 기록되어 화면에 `휴지 없음 제보`로 3시간 동안 표시되다 자동으로 사라집니다(anon 정책상 삭제 불가). 이 행이 다른 기기에서도 공유 상태 배지로 읽히는 것을 라이브에서 확인했습니다.

---

## 1. v1.2 핵심 기능

### ⓪ 프리미엄 UI (라이트 고정)
- **딥 미드나잇 틸/에메랄드 + 웜 스노우 오프화이트**(`#0A1F1C` 잉크, `#0C5C55` 프라이머리, `#F4F6F2` 배경), 미세한 1px 보더 + **2단 소프트 섀도**(`0 1px 2px` + `0 8~12px 20~26px -12~-14px`)로 카드 깊이감.
- **상단 정리**: 반투명 블러 앱바, 딥 에메랄드 그라디언트 브랜드 타일, 캡슐형 상단 탭·언어 선택기 드롭다운(`🌐 KO ▾`, 8개 언어), 그 아래 얇은 **모드 스트립**(`내 기기 저장 모드` / `실시간 공유 모드` 배지 + 대기열 칩 + `공유 DB 설정` 링크).
- **1·2·3위 카드**: 골드·실버·브론즈 **순위 메달 원형 뱃지** + 카드 테두리와 섀도 강조(`.is-top1/2/3`, `.t-rank.is-gold/is-silver/is-bronze`).
- **우측 청결도 미니 프로그레스 바**: 별점 옆에 `청결도 %` 바(`.score-bar`, 4.5+는 골드 톤, 미평가 카드는 없음), `role="img"` + `aria-label`.
- **시설 태그·정보 위계**: 시설 배지(있음: 민트 틴트 + 보더 / 없음: 뉴트럴), 운영시간·도보·거리·요금·출처는 소프트 패널(`.t-meta`)로 묶고, 길찾기 첫 버튼은 딥 에메랄드 채움으로 가장 눈에 띄게, 리뷰·즐겨찾기는 차분한 외곽선으로 위계 정리. 터치 타깃 44px 유지, 라이트 고정(`color-scheme: light`, 다크 미디어쿼리 없음).

### ① Supabase 실시간 공유 DB (기본 자동 연결 · 연결 해제 시 내 기기 모드)
- 가이드·근거 탭 맨 아래 **`#sb-settings` — Supabase 실시간 공유 DB 설정**:
  - `Project URL`(`https://xxxx.supabase.co`만 허용) · `anon public key`(`eyJ…` JWT 또는 `sb_publishable_…`) 입력.
  - **`service_role`·`secret` 키 자동 차단**: 입력 즉시(문자열에 `service_role` 포함, `sb_secret_…`, JWT payload의 `role`이 `service_role`/`anon`이 아닌 경우 모두) 경고 표시 + `aria-invalid` + 저장·네트워크 요청 차단. anon 공개 키만 허용.
  - **기본 자동 연결**: `DEFAULT_SB_URL = https://dikjsvdeogqmncjddljr.supabase.co`, `DEFAULT_SB_KEY = sb_publishable_2PmvPmGe0gekmf2JBnGlRg_Arho4veu`. 저장된 설정이 없고 `cleanloo_supabase_disconnected_v1` 플래그가 없으면 첫 진입부터 **실시간 공유 모드**로 동작하며 `toilets`·`toilet_reviews`를 바로 불러옵니다.
  - **`sb_publishable_…` 키 헤더**: non-JWT 키는 `apikey` 헤더만 전송(레거시 `eyJ…` anon JWT일 때만 `Authorization: Bearer` 추가).
  - **`연결 테스트 및 저장`**(`GET /rest/v1/toilets?select=id&limit=1`) 성공 시에만 `localStorage.cleanloo_supabase_v1` 저장·**실시간 공유 모드** 전환. 401/403(키 거부), 404·PGRST205(테이블 없음 → SQL 먼저 실행 안내), 네트워크·타임아웃을 구분해 안내.
  - **`대기열 동기화`**(`#sb-sync`): 대기열 일괄 전송 + 공유 DB의 화장실·리뷰 다시 읽어 반영. 연결 전에 필드가 채워져 있으면 연결 테스트부터 시작.
  - **`연결 해제(내 기기 모드로)`**(`#sb-disconnect`): 설정 제거·`cleanloo_supabase_disconnected_v1='1'` 저장·공유 데이터 제거·로컬 모드 복귀(새로고침 후에도 유지, 재연결 저장 시 플래그 삭제).
  - **실패 시 로컬 보관 대기열(Offline/Sync Queue)**: 공유 모드에서 리뷰(`toilet_reviews` POST)·제보(`toilets` POST, `resolution=merge-duplicates`) 전송이 실패·타임아웃하면 `localStorage.cleanloo_sync_queue_v1`에 안전 보관 → 배지 옆 `대기 N건` 칩 + 설정창 `로컬 대기열 N건` → 다음 연결/동기화 버튼에서 일괄 전송·반영. 로컬 저장은 그대로 유지되어 리뷰·제보를 잃지 않음.
  - **SQL 스키마 + RLS 공개 정책**(`#sb-sql`, `[SQL 복사]`): `public.toilets`, `public.toilet_reviews` 생성 + `enable row level security` + `toilets_public_read/insert/update`, `reviews_public_read/insert` 정책(`drop policy if exists` 후 재생성이라 재실행 안전) + `anon` grant 4줄(`grant usage on schema public`, `grant select, insert, update on public.toilets`, `grant select, insert on public.toilet_reviews`, `grant usage, select on all sequences in schema public`). 3단계 초간단 안내 + 안전 안내.
  - 연결 시 `toilets`·`toilet_reviews`를 읽어 다른 사용자의 제보·리뷰를 목록·평균 별점에 반영(내 리뷰는 `client_id`로 중복 제외).
- **기본 상태 = 실시간 공유 모드** — 첫 진입 시 기본 Supabase 프로젝트로 연결되어 배지 `실시간 공유 모드`, 리뷰·제보는 공유 DB에 저장·공유. 연결을 해제하면 배지 `내 기기 저장 모드`로 돌아가고 외부 Supabase 요청은 0.

### ② 데이터 대폭 확충 — 전국 181곳 · 12개 권역 · 서울 25개 자치구 전 지역
- **서울 25개 자치구 103곳**: 중구(12)·종로(5)·용산(5)·강남(9)·서초(5)·송파(3)·강동(3)·마포(5)·서대문(4)·은평(4)·성동(3)·광진(3)·동대문(3)·중랑(3)·성북(3)·강북(3)·도봉(3)·노원(3)·영등포(6)·양천(3)·강서(3)·구로(3)·금천(3)·동작(3)·관악(3) — 백화점·쇼핑몰·호텔·구청·도서관·공원·주요 역사 화장실.
- **비서울 78곳**: 군포·산본 13, 부산 해운대·서면 13, 판교·분당 13, 수원·광교 13, 인천·송도 13, 제주 13.
- **권역 프리셋 12곳**: `서울 전체`, `도심 중구·종로·용산`, `강남·서초·송파·강동`, `마포·서대문·은평`, `성동·광진·동대문·노원`, `영등포·강서·구로·관악`, `군포·산본역`, `해운대·서면`, `판교·분당`, `수원·광교`, `인천·송도`, `제주`.
- **실시간 텍스트 검색**(`#place-search`): 구·동·역·장소명으로 입력 즉시 필터(한글·영어·일본어·중국어 표기 모두 매칭, 공백으로 여러 단어 AND 검색). 현재 프리셋 밖 권역까지 전체 DB에서 찾고 `‘송파’ 검색 결과 3곳 · 전체 권역에서 찾음` 안내 + 지우기 버튼. 프리셋을 누르면 검색이 초기화됩니다.
- **공공데이터 안내**: 가이드 데이터 출처에 **행정안전부 전국 공중화장실 표준데이터(약 5.2만 곳, 공공데이터포털 15012892)** 항목 추가 — 같은 항목 구조의 CSV를 `data.js` 형식으로 바꿔 전국 확장하는 구조 설명.
- **8개 국어 데이터 번역**: 181곳의 이름·위치·메모, 12개 권역 이름·짧은 이름·설명, 출처 표기를 KO·EN·JP·CN·TW·VI·TH·ID로 빠짐없이 제공(외국어 모드에서 한글 잔존 0).

### ②-b 전국 공공데이터 23,895곳 연결 (Supabase `toilets` · `region_id = 'kr-public'`)
- **주변 5km 합쳐 표시(`pullPublicNearby`)**: 권역 프리셋을 고르거나 `내 위치 주변 실시간 검색`을 누르면 현재 중심 좌표 박스(위도 ±0.045 · 경도 ±0.055 ≈ 5km)를 `lat=gte…&lat=lte…&lng=gte…&lng=lte…&limit=300`으로 조회해 목록·지도에 합칩니다. `inRegion()`은 `kr-public` 행을 프리셋 일치 대신 기준 좌표 거리(내 위치 1/2km 선택 반영·그 외 5km) 또는 검색어 매칭으로 통과시킵니다.
- **중복 제거·배지**: 정선 181곳 시드·내 제보를 우선하고 60m 이내 같은 이름(공백·`화장실` 제거 후 포함 관계)은 공공데이터 행을 건너뜁니다. `rating === null`인 행은 제목 옆 `공공데이터` 배지 + 점수 `미평가`로 표시하고, 리뷰를 쓰면 바로 실시간 별점(5.0 등)으로 반영됩니다.
- **전국 실시간 검색(`pullPublicSearch`)**: 검색창(`#place-search`)에 2글자 이상 입력하면 300ms 디바운스 후 `or=(name.ilike.*q*,area.ilike.*q*,district.ilike.*q*,note.ilike.*q*)&limit=150`을 Supabase에 보내 전국 어디든(대전·수원·군포 등) 한 번에 찾습니다. 결과가 모두 현재 기준에서 5km 밖이면 그 검색 결과의 중앙값 좌표를 지도·거리 기준으로 잡아(`S.mapFocus`) 지도 반경 5km·거리순이 그 지역 기준으로 동작합니다.
- **회귀 0**: `pullShared()`는 `region_id=neq.kr-public`으로 사용자 제보만 읽어(500건 한도에 공공데이터가 섞이지 않게) 기존 리뷰·제보 공유를 유지하고, `sb_publishable_` 키는 `apikey` 헤더만 전송합니다. `연결 해제(내 기기 모드로)` 시 공공데이터 레이어를 비우고 외부 요청 0.
- **8개 국어**: `pubBadge`("공공데이터"/"Public data"/"公共データ"/"公共数据"/"公開資料"/"Dữ liệu công cộng"/"ข้อมูลสาธารณะ"/"Data publik"), `searchMapFocus`, `searchFocusSub`, 출처 `행안부 공공데이터`(MOIS public data 등), 범례 `미평가` 문구 번역 추가. 배지 스타일 `.badge-public`, SW 캐시 `clean-toilet-rank-v4`.

### ③ 주변·랭킹 탭
- **1·2·5km OSM 실시간 검색**: 반경 선택 버튼(`data-osm-radius`, 기본 2km) → Overpass API `around:1000/2000/5000`. 실시간 데이터가 있을 때 반경을 바꾸면 바로 다시 조회. 조회 실패·위치 거부 시 내장 정선 DB 폴백 + 상태 배너 안내(반경 표시 포함), 최대 300곳 표시.
- 정렬 2종(청결도순·거리순), 필터 6종(전체·청결 4.5+·비데·기저귀교환대·장애인칸·24시간 개방), 시니어 큰 글씨 모드(가+/A+/あ+/字+), 화장실 카드(순위 메달·별점·프로그레스 바·시설 배지·도보 분·요금·출처·길찾기·리뷰 폼·즐겨찾기), 제휴·광고 카드 1곳(세 번째 카드 뒤).

### ④ 지도 뷰 탭
- 외부 지도 SDK 없이 자체 SVG 거리 원 + HTML 좌표 핀. 반경 500m/1km/2km/5km, 목록 정렬·필터·검색 반영, 핀 탭 요약 카드, `지도 앱에서 열기`(한국어 카카오맵 / 외국어 Google Maps).

### ⑤ 제보·즐겨찾기 탭
- 즐겨찾기 목록(스냅샷), 새 화장실 제보(이름·위치 힌트·별점·현장 체크리스트 8항목·한줄평), 내 제보 목록·삭제, JSON 백업·불러오기·전체 초기화(언어 유지, 공유 DB 설정·대기열·검색·반경도 초기화).
- localStorage 키: `cleanloo_favs_v1`, `cleanloo_reviews_v1`, `cleanloo_user_toilets_v1`, `cleanloo_senior_v1`, `cleanloo_ads_v1`, `cleanloo_lang_v1`, `cleanloo_supabase_v1`, `cleanloo_supabase_disconnected_v1`, `cleanloo_sync_queue_v1`.

### ⑥ 가이드·근거 탭
- AdSense 배너 슬롯 1곳(기본 데모, 외부 요청 0), 사용 방법 4단계, 데이터 출처(공공데이터포털 15012892 · **행정안전부 표준데이터 약 5.2만 곳 · 23,895곳 연결** · OpenStreetMap Overpass · 내장 정선 DB), 참고 오픈소스 5곳, 논문 4편, 해외 사업체 비교표, 무료 지도·광고·제휴 모델, **광고·수익 설정**(`#ads-settings`), **Supabase 실시간 공유 DB 설정**(`#sb-settings`).

### ⑦ 8개 국어
- 브라우저 언어 자동 감지(en/ja/zh/zh-TW/vi/th/id/그 외 ko) + 상단 **`🌐 KO ▾` 언어 선택기 드롭다운**(8개 언어, `localStorage.cleanloo_lang_v1` 우선) + URL 쿼리 `?lang=ko|en|ja|zh|zh-TW|vi|th|id`.
- `navigator.language` 매핑: `zh-TW`·`zh-HK`·`zh-MO`·`zh-Hant*` → 번체(`zh-TW`), 그 외 `zh*` → 간체(`zh`), `vi*`·`th*`·`id*`/`in*`(구형 인도네시아 코드) → 각 언어.
- 모드 배지·검색창·반경 버튼·Supabase 설정·SQL 안내 문구·오류 메시지·토스트까지 전부 번역(288개 UI 키 × 8개 언어). 외국어에서는 Google Maps 길찾기를 첫 버튼으로 제공하고 Kakao·Naver도 유지.

---

## 2. 디자인·품질
- `work/design-skills/DESIGN_GUIDE.md` 준수: 라이트 모드 고정, 터치 타깃 44px 이상(언어·탭·칩·프리셋·반경·검색 지우기·모드 링크·Supabase 버튼 포함), 가로 넘침 0(320~1440 × 4개 국어 × 4탭), `prefers-reduced-motion` 대체, 포커스 링, 랜드마크·`aria-*`·탭 키보드 이동(←/→/Home/End).
- 모바일 390px: 1열 카드 + 하단 고정 탭 바, 헤더 2행(브랜드·큰 글씨 / 언어 전환 4등분) + 모드 스트립. 프리셋은 2열(폰) → 3열(768+) → 4열(1024+). 1024px+: 상단 탭 + 최대 2열 카드 그리드.
- `impeccable detect --json`: 로컬 `index.html`(1440·390) **0건**, `intro.html` **0건** (`assets/test/detect-*.json`).

## 3. 파일 구조
```
projects/clean-toilet-rank/
  src/head.html      # <head> + 전체 CSS (프리미엄 팔레트·2단 섀도·반응형·시니어)
  src/body.html      # 헤더 모드 스트립 + 4개 탭 패널 + 검색·반경 + 광고·Supabase 설정 + 가이드 정적 콘텐츠
  src/data.js        # 내장 정선 DB (권역 12곳·화장실 181곳, 한국어 원본 + district)
  src/i18n.js        # 8개 국어 사전(ko·en·ja·zh·zh-TW·vi·th·id) — UI·가이드 HTML·권역 12곳·화장실 181곳 번역
  src/app.js         # 상태·localStorage·8개 국어·?lang=·검색·필터/정렬·리뷰·제보·지도 SVG·Overpass(1/2/5km)·광고 설정·Supabase 공유 DB/대기열
  build.py           # index.html + PC 단독 HTML + --deploy
  make-icons.py      # PWA 아이콘 생성
  manifest.json  sw.js  icons/  intro.html  README.md
  assets/intro/  assets/live/  assets/test/
```

## 4. 빌드·배포
```bash
cd /workspace/projects/clean-toilet-rank
python3 build.py --deploy   # index.html·단독 HTML·배포 저장소 복사
```

## 5. 검수 기록 (2026-12-28, v1.2)
- **로컬 Playwright: 379/379 통과** — v1.1 회귀(4개 국어 전환·자동 감지, 프리셋 전환, 정렬·필터, 리뷰 저장/평가 갱신(4.6·평가 53), 즐겨찾기, 제보 추가/삭제, 지도 핀(1km 9곳·5km 13곳), 가이드 링크·논문, 광고 검증, 시니어, 탭 키보드, 넘침 0·터치 44px) + 프리미엄 UI(배경 `rgb(244,246,242)`, 골드/실버/브론즈 메달+`is-top1/2/3`, 프로그레스 바 94%·is-high·aria, EN aria 일치) + 데이터(181곳·권역 12·서울 25개 자치구 각 3곳 이상·서울 전체 103·권역별 13~24) + 검색(송파 3·홍대입구 1·성수역·강남구·빈 결과·지우기·프리셋 초기화·전체 권역 검색) + OSM 반경(기본 2km `around:2000`, 5km 12곳·1km 2곳, 상태 문구 `5 km`) + Supabase(설정 위치·SQL 내용·클립보드 복사·빈 값/URL/키 형식 오류·`service_role` JWT·문자열·`sb_secret_`·role=authenticated 즉시 차단·테이블 없음 404·네트워크 실패·연결 성공·리뷰 POST 본문·제보 POST 본문·실패 대기열 2건·동기화 일괄 전송·연결 해제·해제 후 요청 0·재연결 시 대기열 자동 전송·새로고침 유지·전체 초기화·기본 상태 외부 요청 0) + `impeccable detect` 0건.
- **PC 단독 HTML(`file://`): 133/133 통과** — manifest·SW 없음, 181곳·12권역, 서울 전체 103·검색 3, 프리미엄 메달/바, Supabase SQL·`service_role` 차단·SQL 복사·`file://`에서도 연결 테스트 성공(모의 fetch)·해제, 4개 국어·자동 감지, 4개 국어 × 5해상도 × 4탭 넘침 0, 외부 요청 0(모의 연결 제외), 콘솔 에러 0.
- **라이브 Playwright(GitHub Pages): 114/114 통과** — v1.2 메타·카드 13곳·프리셋 12·스폰서 3번째 카드 뒤·SW 캐시 `clean-toilet-rank-v3`·기본 외부 요청 0·4xx/5xx 0·콘솔 에러 0, 프리미엄 UI(배경 `rgb(244,246,242)`, 골드/실버/브론즈 메달·`is-top1`·프로그레스 바 13), 서울 전체 103·검색 `송파구` 3곳·권역 전환(강남 20)·정렬·필터, 리뷰·즐겨찾기·제보·새로고침 유지, 가이드 Supabase 설정·SQL·`service_role` 차단·모의 Supabase 연결/해제, EN/JA/ZH 전환(한글 잔존 0·번역 확인), 모바일 390 4개 국어 × 4탭 넘침 0·터치 44px, 실제 Overpass 실시간 검색(**2km 83곳** → **5km 233곳**), 자동 감지 3개 언어, 소개 페이지(이미지 10장 로드·v1.2 문구·외부 요청 0), 허브 카드 v1.2.
- **`impeccable detect` 0건** — index(1440·390), intro(1440) (`assets/test/detect-index.json`, `detect-intro.json`, `detect-mobile.json`, `detect-folder.json` 모두 `[]`).
- 스크린샷: `assets/live/live-desktop-1440.png`, `live-mobile-390.png`, `live-guide-1440.png`, `live-search-1440.png`, `live-rank-1440.png`, `live-mobile-rank-cards-390.png`, `live-mobile-search-390.png`, `live-mobile-guide-sb-390.png`, `live-desktop-1440-en.png`, `live-map-1440.png`, `live-mobile-390-en/ja/zh.png`, `live-mobile-map-390.png`, `live-mobile-report-390.png`, `live-mobile-guide-390.png`, `live-mobile-geo-390.png`, `live-intro-1440.png`, `live-hub-card-1440.png`.
- sw 캐시: `clean-toilet-rank-v3`

### 2026-12-28 패치 — Supabase `cleanloo-db` 기본 자동 연결
- `DEFAULT_SB_URL = https://dikjsvdeogqmncjddljr.supabase.co`, `DEFAULT_SB_KEY = sb_publishable_2PmvPmGe0gekmf2JBnGlRg_Arho4veu` — 저장 설정이 없고 `cleanloo_supabase_disconnected_v1` 플래그가 없으면 첫 진입부터 **실시간 공유 모드**, 바로 `toilets`·`toilet_reviews` GET.
- `sbFetch()`: `sb_publishable_…` 키는 `apikey` 헤더만 전송(레거시 `eyJ…` anon JWT일 때만 `Authorization: Bearer` 동반).
- `supabase-schema.sql`·앱 `[SQL 복사]`에 `anon` grant 4줄(`grant usage on schema public`, `grant select, insert, update on public.toilets`, `grant select, insert on public.toilet_reviews`, `grant usage, select on all sequences in schema public`) 추가.
- `연결 해제(내 기기 모드로)` → 로컬 모드 + 플래그 저장(새로고침 유지, Supabase 요청 0), `연결 테스트 및 저장` → 재연결·플래그 삭제. 전체 초기화는 해제 선택을 보존.
- 검수: **로컬 Playwright 32/32**, **라이브 Playwright 20/20** (배지 `실시간 공유 모드`, Supabase GET 200, `Authorization` 미전송, 해제·재로드·재연결, JWT 모의 시 Bearer 동반, `file://` 단독 HTML 자동 연결, 콘솔·HTTP 오류 0).
- 라이브 스크린샷 갱신: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`.

### 2026-12-28 패치 — 전국 공공데이터 23,895곳(`kr-public`) 주변 조회·전국 검색 연결
- `cleanloo-db` `toilets`에 적재된 행안부 공공데이터 **23,895건**(`region_id = 'kr-public'`, `source = '행안부 공공데이터'`, REST `count=exact` 확인 `0-999/23895`)을 앱에 연결.
- `pullPublicNearby()`(프리셋·내 위치 시 5km 박스 300건) · `pullPublicSearch()`(2글자 이상 300ms 디바운스, ilike 4필드 150건) · `inRegion()`의 `kr-public` 거리/검색 통과 규칙 · 시드 우선 중복 제거(60m) · `공공데이터` 배지/`미평가` 표시 · 리뷰 즉시 별점 반영 · 원거리 검색 시 `S.mapFocus`(중앙값 좌표·5km)로 지도·거리 기준 이동.
- `pullShared()` `region_id=neq.kr-public` 필터, 연결 해제 시 공공데이터 레이어 제거·외부 요청 0, `apikey` 전용 헤더 유지, 4개 국어 배지·출처·지도 라벨 번역, 가이드 전국 데이터 문구 갱신, SW 캐시 `clean-toilet-rank-v4`.
- 검수: **로컬 Playwright 88/88**, **모바일 390·320 4개 국어 × 4탭 넘침 74/74**, **라이브 Playwright 36/36** — 초기 군포 `291곳`(정선 13 + 공공데이터 278), 서울 전체·수원 프리셋 공공데이터 표시, 검색 `대전` 150곳(전부 공공데이터·중구/서구 우선)·`수원`·`군포`, 지도 `대전` 핀 100개·라벨 `기준 ‘대전’ 검색 결과 지도 · 반경 5km 안 100곳`, 리뷰 작성 시 5.0/평가 1·1위 반영, 즐겨찾기, 연결 해제 후 요청 0·새로고침 유지·재연결 복귀, 1글자 검색 쿼리 없음, 내 위치(군포 좌표·Overpass 모의) OSM+공공데이터 합산, PC 단독 HTML `file://`, 콘솔·4xx/5xx 0.
- 라이브 스크린샷 갱신: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `live-search-1440.png`, `live-map-1440.png`, `live-mobile-search-390.png`, `live-mobile-map-390.png`.
- 로컬 검수 스크린샷: `assets/test/v13-local-gunpo-1440.png`, `v13-local-search-daejeon-1440.png`, `v13-local-map-daejeon-1440.png`, `v13-local-mobile-390.png`, `v13-local-mobile-search-390.png`, `v13-local-mobile-map-390.png`.
- sw 캐시: `clean-toilet-rank-v4`

### 2026-12-28 패치 — 앱 이름 `클린루 (CleanLoo) · 깨끗한 화장실 지도`로 변경
- 한국어 브랜드 표기를 `깨끗한 화장실 랭킹 (CleanLoo)` → **`클린루 (CleanLoo) · 깨끗한 화장실 지도`**로 일괄 변경: 헤더(`클린루` + 작은 글씨 `깨끗한 화장실 지도`, i18n `brandName`/`brandSmall`), `<title>`·`docTitle`, `manifest.json`(`name`: `클린루 (CleanLoo) · 깨끗한 화장실 지도`, `short_name`: `클린루 CleanLoo`), i18n 한국어 문자열(`guideLead`·`guideFootHtml`·`sbDesc`·`sponsorSrc`·`importErr*`), `intro.html`(title·og:title·brand·본문·CTA·푸터), `README.md`, 허브 카드 `apps/index.html`.
- 영어·일본어·중국어 브랜드는 `CleanLoo` 중심 유지(`brandName: CleanLoo`, docTitle·brandSmall 그대로). 배포 URL `/clean-toilet-rank/` 유지.
- PC 단독 HTML: `/workspace/downloads/클린루_깨끗한_화장실_지도.html` 생성. SW 캐시 `clean-toilet-rank-v5`.
- 검수: **로컬 Playwright 66/66** (헤더 `클린루`+`깨끗한 화장실 지도`, 1440·1200·1024 헤더 겹침 0, 4개 국어 CleanLoo 유지, Supabase 실시간 공유 모드·공공데이터 291곳(정선 13+278), 모바일 390 넘침 0, 단독 HTML·소개·허브), **라이브 Playwright 70/70** (kr-public `0-999/23895`, 실시간 공유 모드, 검색 `대전` 150곳, 지도 핀, 4개 국어, 콘솔·HTTP 오류 0, SW 캐시 v5).
- 라이브 스크린샷 갱신: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `live-search-1440.png`, `live-map-1440.png`, `live-mobile-search-390.png`, `live-mobile-map-390.png`.
- 로컬 검수 스크린샷: `assets/test/rename-local-1440.png`, `rename-local-mobile-390.png`, `rename-local-intro-1440.png`.
- sw 캐시: `clean-toilet-rank-v5`

### 2026-12-28 패치 — 8개 국어(중국어 번체·베트남어·태국어·인도네시아어) 확장·`?lang=`·언어 선택기 드롭다운
- **언어 확장**: `ko`(클린루) · `en` · `ja` · `zh`(간체) · **`zh-TW`(繁體中文)** · **`vi`(Tiếng Việt)** · **`th`(ภาษาไทย)** · **`id`(Bahasa Indonesia)** — 288개 UI 키(헤더·탭·필터·검색·배지·정렬·리뷰·제보·Supabase 설정·가이드·토스트·오류 문구 전부), 가이드 HTML 6개 블록(howto·data·oss·papers·compare·model), 권역 12곳, 출처 10개, 화장실 181곳(이름·위치·메모)을 4개 신규 언어로 빠짐없이 번역. 브랜드는 `CleanLoo` + 자국어 부제(`乾淨廁所地圖` / `Nhà vệ sinh sạch` / `แผนที่ห้องน้ำสะอาด` / `Toilet Bersih`).
- **언어 선택기 UI**: 상단 `KO·EN·JP·CN` 4분할 캡슐 → **`🌐 KO ▾` 드롭다운**(`.lang-picker` / `#lang-toggle` / `#lang-menu`, 2열 8개 버튼, 현재 언어 약어 `KO·EN·JP·CN·TW·VI·TH·ID`). 바깥 클릭·선택·`Esc`로 닫힘, `aria-expanded`·`aria-pressed`·`aria-haspopup`·`aria-controls`. 1440/1200/1024/390px에서 헤더 겹침 0·가로 넘침 0(메뉴는 뷰포트 안, 모바일은 우측 정렬 320px).
- **자동 감지**: `zh-TW`·`zh-HK`·`zh-MO`·`zh-Hant*` → `zh-TW`, 그 외 `zh*` → `zh`, `vi*` → `vi`, `th*` → `th`, `id*`·`in*` → `id`, `en*`→`en`, `ja*`→`ja`, 그 외 `ko`.
- **URL 쿼리 `?lang=`**: `https://hakmin0509.github.io/clean-toilet-rank/?lang=zh-TW`처럼 열면 저장된 언어·브라우저 언어와 무관하게 즉시 해당 언어로 열림(대소문자·`zh_tw`·`zh-CN`·`in` 등 정규화, 8개 언어 전부, 선택은 `localStorage`에 저장). PC 단독 HTML(`file://`)에서도 `?lang=vi` 동작.
- **외국어 잔존 한글 0**: Supabase SQL 안내문의 한국어 주석 1줄을 영문 주석으로 바꿔 `#sb-settings`까지 외국어 모드 한글 0 확인(공공데이터 원본 화장실 이름·주소는 데이터 자체로 제외).
- **캐시·배포**: `sw.js` 캐시 `clean-toilet-rank-v6`, `manifest.json`·`intro.html`·허브 카드 `apps/index.html` 설명 `8개 국어`(한국어·영어·일본어·중국어 간체·번체·베트남어·태국어·인도네시아어), PC 단독 HTML `/workspace/downloads/클린루_깨끗한_화장실_지도.html` 갱신(824,135 bytes).
- **검수 (2026-12-28)**:
  - 자동 감지·`?lang=` **29/29**: locale 15종(`zh-TW`·`zh-HK`·`zh-Hant`·`zh-CN`·`vi-VN`·`th-TH`·`id-ID`·`in-ID` 등) 매핑, `?lang=` 12종 정규화, 저장 언어 덮어쓰기·유지.
  - 레이아웃 **228/228**: 1440·1200·1024·390px × 8개 언어 × 헤더 겹침 0·메뉴 뷰포트 내·4탭 가로 넘침 0, 콘솔 오류 0.
  - 외국어 한글 잔존 **29/29**(7개 외국어 × 정적 UI·정선 카드·지도·지역 프리셋·가이드).
  - 기능 **84/84**(로컬): 8개 언어 로드(각 288 UI 키·181곳), 8개 언어 전환·문서 제목·필터·배지·길찾기 첫 버튼(ko 카카오 / 그 외 Google), Supabase `kr-public` 주변 조회 `limit=300`, 군포 291곳(정선 13+공공 278), 검색 `대전` 150곳·지도 핀, 리뷰·즐겨찾기, `?lang=zh-TW`, PC 단독 HTML(`file://`, 8개 언어·`?lang=vi`).
  - 라이브 Playwright **108/108**: `?lang=` 8개 언어 × 1440·390 전환·제목·라벨·넘침 0·카드 291곳, 검색 `대전` 150곳·지도 핀, 드롭다운·`Esc`, SW 캐시 v6, 콘솔·4xx/5xx 0.
  - 검수 시점 Supabase `kr-public` `count=exact` **68,792행**(직전 기록 23,895곳 이후 표준데이터가 추가 적재된 상태 — 앱은 반경 5km 300건·검색 150건 한도로 동일 동작).
  - 라이브 스크린샷 갱신: `assets/live/live-desktop-1440.png`, `live-mobile-390.png`, `live-menu-1440.png`, `live-menu-390.png`, `live-desktop-1440-{en,zh-TW,vi,th,id}.png`, `live-mobile-390-{en,ja,zh,zh-TW,vi,th,id}.png`, `live-mobile-search-zh-TW-390.png`, `live-mobile-map-zh-TW-390.png`, `live-search-1440.png`, `live-map-1440.png`.
  - sw 캐시: `clean-toilet-rank-v6`

## 6. 알려진 한계
- 청결 별점·평가 수는 공식 실측이 아닌 **초기 시드(예시)** 값이며 화면에 그렇게 표시합니다. 사용자 리뷰·별점은 기본 실시간 공유 모드에서 공유 DB에 저장·공유되고, 연결을 해제하면 이 기기에만 저장됩니다.
- 실시간 검색은 OpenStreetMap Overpass API 공개 서버를 쓰므로 일시적으로 느리거나 막힐 수 있고, 이때 내장 정선 DB로 자동 폴백합니다. 5km 검색은 결과가 많아 최대 300곳까지만 표시합니다.
- Supabase 공유 DB는 기본 제공 프로젝트로 자동 연결되고, 사용자가 다른 무료 프로젝트로 바꾸거나 연결을 해제할 수 있습니다. `sb_publishable_…` 키는 공개 키이므로 RLS 정책으로 읽기·쓰기 범위를 제한하는 구조입니다. 실제 운영에서는 스팸 방지(rate limit·captcha 등)를 별도로 두는 것이 좋습니다.
- 외국어 모드에서도 카카오맵·네이버지도 링크는 한국어 지도 서비스라 검색어에 원래 한국어 이름을 씁니다.
- AdSense는 게시자 ID와 슬롯 ID를 저장했을 때만 스크립트를 불러옵니다.
