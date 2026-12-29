# 주차 기둥 · 무료주차 타이머 (`parking-timer`)

지하주차장 기둥 사진과 층·번호를 **한 화면에서 남기고**, **무료주차 종료 10분 전**에 화면 배너·소리 차임·한국어 음성·브라우저 알림·캘린더 파일(`.ics`)로 알려 주는 무료 웹앱(PWA)입니다. 기둥 사진을 넣으면 사진 속에서 층(`B2`, `3F`, `옥상`…)과 기둥 번호(`C14`, `E-08`, `12-A`…)를 브라우저 안에서 자동으로 읽어 채워 줍니다. 무료 종료 뒤 10분당 요금으로 예상 초과 요금을 계산하고, 동행자에게 보낼 카톡 문구를 만들어 줍니다. 사진과 기록은 기기 안(IndexedDB)에만 저장됩니다.

- 앱: https://hakmin0509.github.io/parking-timer/
- 소개: https://hakmin0509.github.io/parking-timer/intro.html
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (유틸/게임)
- PC용 단일 HTML: `/workspace/downloads/주차_기둥_무료주차_타이머.html` (`file://`에서 그대로 열림)

## 화면 (탭 4개)

| 탭 | 내용 |
|---|---|
| **지금 주차** | 원버튼 기록: 기둥 사진 촬영·첨부(`input type=file accept=image/* capture=environment`, 캔버스 긴 변 1280px 축소·입차 시각 워터마크), 사진에서 층·기둥 번호 자동 인식(OCR) + `[🔍 사진에서 번호 다시 읽기]` 버튼, 층 칩(B1~B5·1F~5F·옥상), 큰 기둥 번호 입력칸 + 음성 입력(STT), 입차 시각(자동 현재 시각·직접 수정), 주차장 이름·차량 메모, 무료 시간 프리셋(30분·1시간·2시간·3시간·4시간·직접입력), 예시 주차 채우기. 기록 후에는 기둥 사진·위치·큰 카운트다운(`tabular-nums`), 진행률 막대, 상태 배지(여유 있음 / 10분 이내 임박! 주황·빨강 / 무료 시간 초과), 기록 수정·출차 완료 |
| **요금·알림** | 예상 초과 요금 계산기(무료 시간 변경 즉시 재계산, 10분당 500원·1,000원·1,500원·직접입력), 10분 전 알림 카드(알림 시각, 알림 보냄 상태, 브라우저 알림 권한, 소리·음성 토글, 알림 미리보기, `.ics` 캘린더 알림 파일), 동행자 공유(카톡 문구 복사·Web Share) |
| **주차 이력** | 최근 20건(출차 완료 시 저장), 입차→출차 시각·총 주차 시간·무료/초과·예상 요금 태그, 사진 크게 보기, 다시 사용(새 타이머 시작), 삭제 |
| **근거·설정** | 해외 논문 3편 + 국내 논문 3편 + 오픈소스 3건(자세히 보기 다이얼로그, 원문 링크), JSON 백업 내보내기·가져오기, 전체 지우기, 개인정보 안내 |

## 계산 규칙

- **무료 종료** = 입차 시각 + 무료 시간(분 단위, 1~1440).
- **알림 시각** = 무료 종료 - 10분. 남은 시간이 10분 이하가 되면 자동으로 한 번 울립니다: 화면 배너, Web Audio 차임(4음), 한국어 TTS(“무료주차 종료 10분 전입니다. 지하 2층 C14 기둥으로 이동하세요.”), 브라우저 `Notification`(권한 허용 시).
- **.ics**: 무료 종료 10분 전(5분 일정)과 만료 시각(10분 일정) 두 개의 VEVENT, 각각 `TRIGGER:-PT0M` 알람. 무료 시간이 10분 이하면 만료 일정만. 시간은 UTC(`Z`)로 적어 어느 달력에서도 같은 순간에 울립니다.
- **예상 초과 요금** = 무료 종료 뒤 지난 시간을 10분 단위로 올림한 구간 수 × 10분당 요금. 무료 시간 안이면 0원.
- **상태 배지**: 남은 시간 > 10분 `여유 있음`(초록), 0 < 남은 ≤ 10분 `10분 이내 임박!`(5분 이하 빨강), 남은 ≤ 0 `무료 시간 초과`(빨강, 카운트다운은 지난 시간을 올라가며 표시).
- **이력 저장 시**: 출차 시각 기준 총 주차 시간으로 무료 안/초과와 예상 요금을 계산해 태그로 표시, 최대 20건 유지.
- **음성 입력 파싱**: “지하 2층 C14번 기둥”→ B2·C14, “B2 E-08”→ B2·E-08, “지상 1층 A3”→ 1F·A3, “옥상 D2”→ ROOF·D2, “비2 씨14 기둥”→ B2·C14.
- **사진 번호 OCR (2026-12-30 1단계 개선)**: 사진을 넣으면 워터마크를 그리기 전 1280px 사진으로 문자 인식을 돌려 층 칩과 기둥 번호 칸을 채웁니다. ① `window.TextDetector` 가 있는 브라우저(Android Chrome 등)는 즉시 로컬 인식(일부만 읽으면 Tesseract 로 이어 읽어 합침), ② 없으면 사진을 넣을 때만 `Tesseract.js@5.1.1` CDN(`eng`)을 지연 로드합니다(새 라이브러리 0 · 용량 증가 0).
  - **패스 계획(최악 6회 상한 · 조기 종료)**: 사진 평균 밝기로 순서를 정합니다 — 어두운 사진은 `Otsu 이진화 → 반전 → 원본(색)`, 밝은 사진은 `원본(색) → Otsu → 반전` 순으로 PSM 11, 이어서 `대비 1.8× 회색`(PSM 6), `1.5× 업스케일`(PSM 11), `글자 영역 줌`(읽은 글자의 bbox 주변을 1280px 로 확대해 한 줄이면 PSM 7·아니면 PSM 11; 글자를 하나도 못 찾으면 획(에지)이 촘촘한 영역을 잘라 원본 색으로 다시 읽음). 층과 기둥을 둘 다 확실히 읽으면 남은 패스를 건너뜁니다.
  - **Tesseract 설정**: 영문 패스에 `tessedit_char_whitelist = "A-Z0-9- "`(오인식 감소)와 `preserve_interword_spaces=1`, `recognize(..., { blocks: true })` 로 **단어별 신뢰도·bbox**를 받아 라인 단위로 파싱합니다.
  - **투표·신뢰도 판정**: 패스마다 나온 층·기둥 후보를 `신뢰도 × 글자 높이(사진 대비)` 가중치로 셉니다. 고신뢰(≥70, 글자 높이 ≥ 사진 높이 1.2%)이거나 서로 다른 패스 3개 이상이 같은 값을 읽거나 신뢰도 ≥45 인 패스가 2개 이상이면 **자동 입력**(“사진에서 B2 · C14 번호를 읽었습니다”). 그보다 낮은 값은 자동으로 넣지 않고 **후보 버튼**(후보 C14 · 후보 C4…)으로 제시하며, 누르면 그 값이 입력칸(또는 층 칩)에 들어가고 버튼이 사라집니다.
  - **파서 확장**: 층 `B1~B5`·`F1~F5`/`1F~5F`·`지하2층`·`지상 2층`·`2층`·`옥상`/`ROOF`, 기둥 `C14`·`C-14`·`E08`·`A3`·`12-A`·`1A-12`·`N-12`, 층+번호 `B2-14`·`B2-101`·`B2 14`·`지하2층 14번` → 층 `B2` + 기둥 `14`·`101`, 띄어 읽힌 `N 12`·`D 12` → `N-12`·`D-12`, `14번 기둥`·`기둥 14` 문맥의 숫자 단독 번호도 인식합니다(층이나 번/기둥 문맥이 없는 숫자 단독은 받지 않음). `Cl4`·`Ci4`·`N-I2` 같은 오독(1↔I/L, O↔0)을 되돌립니다. 못 읽거나 오프라인이면 “사진이 저장됐습니다. 번호가 안 보이면 직접 입력해 주세요” 토스트가 뜨고 사진 저장은 그대로 유지됩니다. 사진 아래 `[🔍 사진에서 번호 다시 읽기]` 버튼으로 언제든 다시 읽을 수 있습니다(진행률 % 표시).

## 데이터·개인정보

- 모든 기록과 사진은 이 기기 브라우저의 **IndexedDB `parking_timer_db_v1`**(`state` 스토어, 키 `app`)에만 저장됩니다. 서버·계정·광고·분석 도구 없음.
- IndexedDB를 쓸 수 없는 환경(일부 `file://` 등)에서는 자동으로 `localStorage`(`parking_timer_state_v1`)로 대체합니다.
- 사진은 긴 변 1280px 이하 JPEG(품질 0.82)로 줄여 저장하고, 설정이 켜져 있으면 아래에 “입차 2026.12.26 (토) 13:04 · 지하 2층 C14 기둥” 워터마크를 그립니다. OCR 은 워터마크 그리기 전 사진(JPEG 0.92)으로 돌립니다.
- OCR 라이브러리(Tesseract.js)와 `eng` 언어팩, 엔진(wasm·worker)만 사진을 넣을 때 CDN(jsDelivr·tessdata.projectnaptha.com)에서 내려받습니다. 사진 자체는 브라우저 안에서만 처리하고 어디로도 보내지 않습니다. CDN 이 막히거나 오프라인이면 OCR 만 건너뛰고 사진 저장은 정상 동작합니다.
- JSON 백업(내보내기/가져오기)에 사진까지 포함되며, 가져오기 시 20건을 넘는 이력은 앞 20건만 남습니다. 전체 지우기는 확인 다이얼로그 후 IndexedDB·localStorage를 함께 비웁니다.

## 파일 구성

```
parking-timer/
├── index.html        앱 본체(HTML+CSS+JS 단일 파일, 외부 라이브러리 0)
├── intro.html        소개 페이지(실제 앱 스크린샷 5장: 모바일 390·데스크톱 1440)
├── manifest.json     PWA(scope/start_url: /parking-timer/, display: standalone)
├── sw.js             서비스워커 parking-timer-v3 (범위 한정, 네트워크 우선)
├── icons/icon-180·192·512.png
└── assets/           intro.html 용 스크린샷 5장
```

작업 폴더: `/workspace/work/parking-timer/` (`make_icons.py`, `build_standalone.py`, `update_hub.py`, `sync_to_repo.sh`, `tests/`, `screenshots/`)

## 근거

**해외 논문 3편**
1. Feinstein, K. (2024). Photography, Memory, and the Car Park Image. *Advances in Design, Music and Arts III* (EIMAD 2024), Springer, pp. 700-710. https://doi.org/10.1007/978-3-031-74975-9_53
2. Henkel, L. A., & St. Jacques, P. L. (2024). Remembering Digitally: Unpacking the Impact of Technology on Autobiographical Memory. *Psychological Inquiry*, 35(2), 117-123. https://doi.org/10.1080/1047840X.2024.2384134
3. Wang, Y., Schlager, M. S., & Pérez-Quiñones, M. A. (2016). The Impact of the Encoding View in Location-Based Reminders: Improving Prospective Remembering. *ACM CHI 2016*. https://dl.acm.org/doi/10.1145/2858036.2858197

**국내 논문 3편**
4. 강안나, 정태양, 김주희, 김규석, 전문선 (2025). 모바일 센서 데이터를 활용한 실내 주차 위치 서비스의 사용자 수용도 분석. *한국정보기술학회논문지(JKIIT)*, 23(11), 127-138. https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART003265352
5. 정윤영, 김보경, 서예진, 김순태, 유철중 (2021). 옥내 주차장 차량 위치 인식 시스템. *한국정보기술학회 2021년도 하계종합학술대회 논문집*, 573-577. https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE10569036
6. 송인혜, 이홍래, 김지윤, 문미경 (2015). 비콘의 푸쉬알림기능을 활용한 주차위치 확인 시스템. *한국정보통신학회 2015년도 춘계종합학술대회 논문집*, 766-767. https://www.koreascience.kr/article/CFKO201531751944773.page

**오픈소스 3건**
7. pieterjanscheir/parking-ghent — 브라우저에만 저장하는 “어디에 주차했는지”, 1주일 뒤 삭제, 주차권 만료 .ics(10분 전 알림) — https://github.com/pieterjanscheir/parking-ghent
8. sk5s/parking-go-web — “Save photo to help you remember where the car is” — https://github.com/sk5s/parking-go-web
9. kaheichanturtle/ParkEase — 표지판 사진 → 타이머 → 만료 전 알림(기본 15분 전), LocalStorage 전용 — https://github.com/kaheichanturtle/ParkEase

## 검수

- `impeccable detect --json index.html` → **0건**, `intro.html` → **0건**
- 로컬 Playwright 종합 테스트 **261/261**: 폼 검증(기둥·미래 입차·직접입력 무료 시간), 사진 축소(≤1280px)·워터마크·빼기, IndexedDB 저장·새로고침 유지, 수정·취소, 카운트다운 감소, 상태 배지 3단계(여유·임박 주황·5분 이내 빨강·초과), 진행률, 요금 계산(기본 1,000원 2구간 2,000원 → 500원 1,000원 → 1,500원 3,000원 → 직접 2,000원 4,000원 → 무료 3시간 0원 → 직접 90분 10,000원), `.ics` 2개 VEVENT·DTSTART·TRIGGER·CRLF·무료 8분이면 1개, 클립보드 복사·공유 문구, 알림 배너·제목·위치 문구·TTS 문장·소리/음성 끄기·미리보기·모의 Notification 호출, 출차·이력 2건·사진 다이얼로그·다시 사용·삭제, 음성 파싱 6예·applySpeech, 근거 9건 다이얼로그·링크, JSON 내보내기·잘못된 파일·22건 가져오기→20건 절단·상한 유지, 전체 지우기·새로고침, 예시 채우기, 층 칩 11개(B1~B5·1F~5F·옥상), 320/360/390/768/1024/1440 가로 넘침 0(레이아웃 뷰포트 확장 0)·WCAG AA 대비 위반 0, PWA 설치 가능성 오류 `[]`·서비스워커 활성·제어·manifest·아이콘 200, 콘솔 오류 0
- OCR 로컬 테스트 **61/61** (`test_ocr_local.py`): 캔버스로 그린 B2·C14 기둥 이미지 업로드 → Tesseract.js 로 `B2`·`C14` 자동 인식·토스트 “사진에서 B2 · C14 번호를 읽었습니다”·층 칩 B2 pressed·기둥 입력 C14·힌트·저장 후 활성 카드 반영, 층/번호를 지우고 `[🔍 사진에서 번호 다시 읽기]` 수동 재인식(약 0.2초), 글자 없는 사진 → “사진이 저장됐습니다…” 안내·버튼 재활성화, 파서 단위 29예(B1~B5·F1~F5·1F~5F·지하2층·옥상·ROOF·C-14·E08·A3·12-A·`B2C14`·`Cl4`/`CI4`/`Ci4`→C14·`C1O`→C10·잡음 무시), TextDetector 모의 경로(B3·E08 즉시 채움, Tesseract 미로드)와 일부만 읽을 때 Tesseract 합침(B4+C14), CDN 차단(오프라인) 시 안전 안내·사진 저장 유지·복구 후 재인식 성공, 320/390/768/1024/1440 OCR 버튼 표시 상태 넘침 0·대비 위반 0
- **기둥 인식 1단계(2026-12-30) 로컬 검증**: 파서 단위 **48/48**(기존 22 + 신규 26: `B2-14`→B2·14, `B2-101`→B2·101, `B2 14`, `지하2층 14번`, `N 12`→N-12, `D 12`→D-12, `1A-12`, `2B-12`, `2층`→2F, `14번 기둥`, `B2\n14` 등 + 기존 `N-12`·`C14`·`12-A`·`Cl4`→C14·`N-I2`→N-12 회귀) · OCR 파이프라인·UI **84/84**(`work/parking-timer-tests/test_ocr_local.py`): 합성 기둥 20장(예시 B2·C14, `B2-14`, `B2 14`, `N 12`, `D 12`, `1A-12`, `12-A`, `E08`, 어두운 기둥 흰 글씨, 검은 판 반전, 먼·작은 표지, 흐린 사진, 글자 없는 사진) 자동 인식·저신뢰 후보 제시·후보 클릭 입력, 패스 상한 6회(실측 1~6패스, 콜드 1회 포함 약 0.1~1.3초), 다시 읽기, 사진 빼기, 390px 넘침 0·콘솔 오류 0 · 스모크 **24/24**(`smoke_local.py`: 320~1440 가로 넘침 0·후보 표시 상태 포함, 예시+다시 읽기 B2·C14 → 기록 저장 → .ics 2 VEVENT·요금) · 결과 JSON `work/parking-timer-tests/local_results.json`
- 라이브(2026-12-30 1단계 배포 `d7339bd`) 검증 **50/50** (`work/parking-timer-tests/test_ocr_live.py`): 앱·sw.js(`parking-timer-v3`)·manifest·intro·아이콘 200, 서비스워커 활성·캐시 `parking-timer-v3`, 라이브 파서 17예, 데스크톱 1440·모바일 390에서 예시 사진 → B2·C14 자동 인식(5패스, 약 0.8초)·힌트 문구, 합성 기둥 업로드(`B2-14`·`B2 14`·`N 12`→N-12·`1A-12`·어두운 배경 `B2-14`·먼 표지 B2 14·반전 `C14` 후보 버튼 C14·C4 → 클릭 입력·빈 사진) 자동 입력·후보 제시·패스 상한 6회, 가로 넘침 0·콘솔 오류 0·실패 응답 0. 라이브 캡처: `work/parking-timer-tests/shots/live_ocr_desktop-1440.png`, `live_ocr_mobile-390.png`, `live_candidates_mobile_390.png`
- PC 단일 HTML(`file://`) 테스트 **30/30**, 같은 파일 `file://` OCR 테스트 **6/6** (`test_ocr_standalone.py`: B2·C14 자동 인식·토스트·칩)
- intro.html 로컬 테스트 **32/32** (이미지 5장 로드·alt, 근거 링크 9개, 단계 3·FAQ 6, 제목 단계, 320~1440 넘침 0·대비 0, h1 2줄 이내)
- 라이브(GitHub Pages) 스모크 **44/44** — 앱·소개·manifest·SW 200, 라이브 앱 예시 기록·카운트다운·요금·.ics 2 VEVENT·알림 미리보기 배너·출차 이력·근거 9건 다이얼로그, PWA 설치 가능성 오류 `[]`·서비스워커 활성·제어, 1440/390 넘침 0·대비 0, 소개 페이지 이미지 5장 로드·근거 9건, 앱 모음 허브 카드·칩 개수(전체 = DOM)·유틸/게임 필터, 콘솔 오류 0·실패 응답 0
- 라이브 OCR 검증 **29/29** (`test_ocr_live.py`): 라이브 앱에 배포(`parseOcrText`·`parking-timer-v2` 확인) 후 데스크톱 1440·모바일 390 에서 캔버스 B2·C14 사진 업로드 → 자동 인식·토스트·칩·입력·다시 읽기, 넘침 0·대비 0, 서비스워커 활성·캐시 `parking-timer-v2`, 콘솔 오류 0·실패 응답 0. 확인 캡처: `assets/live-ocr-desktop-1440.png`, `assets/live-ocr-mobile-390.png`
- 라이브 스크린샷: `work/parking-timer/screenshots/live-desktop-1440.png`, `live-desktop-1440-fee.png`, `live-mobile-390.png`, `live-intro-1440.png`, `live-intro-1440-full.png`, `live-intro-390.png`, `live-hub-util-1440.png`
- 참고: 커밋·푸시 시점에 같은 저장소에서 동시에 진행 중이던 두 작업(여행 짐 검사기, 반려식물 물 주기 노트)이 이어서 합류해 라이브 허브는 **전체 24 · 유틸/게임 11**이 되었고, 세 카드 모두 링크·아이콘 200을 확인했습니다.
