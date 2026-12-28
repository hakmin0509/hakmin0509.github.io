# K-Saju · Four Pillars of Destiny (미국인용 K-사주 · 토정비결) v1.0

영어 기본(English-first) 글로벌 웹앱. 생년월일·시각·출생 시간대로 한국의 **사주팔자(四柱八字)** 를 풀고, **궁합 · 2026/2027 세운 · 10년 대운**, 그리고 **토정비결 144괘**까지 브라우저 안에서 계산한다. 피클 미니앱에는 넣지 않았다.

- 라이브 앱(PWA): https://hakmin0509.github.io/k-saju-us/
- 소개 페이지: https://hakmin0509.github.io/k-saju-us/intro.html
- 앱 모음 허브 카드: https://hakmin0509.github.io/apps/ (`data-k-saju-us="1"`, 유틸/게임)
- PC 단독 HTML(오프라인): `downloads/K_Saju_USA_Four_Pillars.html`

## 기능

| 탭 | 내용 |
|---|---|
| **My Saju** | 이름(선택)·생년월일·출생 시각(모름 체크)·성별(Male/Female/Non-binary)·출생 시간대(뉴욕·시카고·덴버·피닉스·LA·앵커리지·호놀룰루·서울·도쿄·런던·베를린·뭄바이·싱가포르·시드니·UTC, IANA 시간대 + 과거 서머타임)·진태양시 토글. 프리셋 3종(Alex·Maya·Liam). 결과: Four Pillars 표(시→일→월→년, 천간·지지 한자/로마자/오행 배지/지장간/십신), Day Master 아키타입 카드(10종), 음양 비율, 오행 균형 막대와 보완 팁(색·방향·루틴), 1080×1350 PNG 공유 카드, 텍스트 요약 복사, 최근 조회 6건(localStorage). |
| **Compatibility** | 두 사람(A/B) 입력 → 일간 합·충·생·극, 일지 육합·삼합·충, 기둥 간 교차 합·충, 오행 보완도로 100점 만점 점수 + 세부 4개 점수. 관계 유형(연인/친구/사업)별 소통 팁. |
| **2027 Forecast** | 2026(병오)·2027(정미) 세운의 십신 → Career/Relationships/Wealth/Health 4개 영역 점수·설명, 10년 대운 타임라인(현재 대운 강조). **Tojeong Bigyeol**: 2026/2027 선택, 괘 번호(상·중·하), 한자 표제·등급, 총운, 작괘 계산 과정(펼침), 12개월(음력) 카드(길/평/주의 신호 + 한 줄 풀이, 양력 시작일). |
| **Science & Refs** | 논문 5편 DOI, 오픈소스 6곳, 계산 방식, 경계 사례(LA 2027-02-03 19:00 → 이미 정미년), 개인정보, 한계. |

- 라이트 모드 고정(`color-scheme: light`), 한지 톤 바탕 + 딥 인디고(#1B2234) + 오행 절제 포인트 컬러.
- EN 기본, 우상단 `EN | KO` 로 UI·사주 용어·해석 즉시 전환.
- 직접 그린 SVG 심볼(브랜드 4기둥, 탭 아이콘, 8괘 트리거램 막대) + `manifest.webmanifest` + `sw.js` + 아이콘 192/512/maskable.
- 애드센스: `<meta name="google-adsense-account">` + 스크립트, 결과 하단 얇은 `ins.adsbygoogle` **1곳**뿐. `data-ad-slot` 이 없으므로 `adsbygoogle.push()` 를 호출하지 않아 콘솔 오류가 없다.
- 개인정보: 생년월일시는 서버로 보내지 않음. 최근 조회 6건만 `localStorage`(`ksaju.history`), 지우기 버튼 제공.

## 계산 엔진 (`src/engine.js`)

### 사주
- **년주**: 입춘(절입) 기준 — 절대 시각을 베이징 시간(UTC+8)으로 바꿔 `lunar-javascript` 의 절기표와 비교.
- **월주**: 12절입 경계.
- **일주**: 60갑자, 23:00(자시 시작)에 다음 날로 전환(한국 만세력 관례).
- **시주**: 두 시간 지지 + 일간에서 천간.
- **시간대**: IANA `Intl.DateTimeFormat` 기반(과거 DST 포함), 실패 시 고정 오프셋 폴백.
- **진태양시**: `(경도 − 표준자오선)×4분 + 균시차` — 예) Alex(뉴욕 1992-07-14 09:30 EDT) → 08:28, 시주 癸巳 → 壬辰.
- 경계 사례: 2027-02-03 19:00 PST LA → 입춘(2027-02-04 09:46 베이징 = 02-03 17:46 PST) 이후라 丁未년.

### 토정비결 (144괘)
```
상괘 = (한국나이 + 태세수) mod 8   (0→8)
중괘 = (당년 음력 생월의 날수 + 월건수) mod 6   (0→6)
하괘 = (음력 생일 + 일진수) mod 3   (0→3)
태세수 = 중천수(년간) + 중천수(년지)
월건수 = 선천수(월간) + 선천수(월지)
일진수 = 선천수(일간) + 중천수(일지)   ← 당년 음력 생일의 일진
```
- 선천수: 甲己子午 9 · 乙庚丑未 8 · 丙辛寅申 7 · 丁壬卯酉 6 · 戊癸辰戌 5 · 巳亥 4
- 중천수: 甲己辰戌丑未 11 · 乙庚申酉 10 · 丙辛亥子 9 · 丁壬寅卯 8 · 戊癸巳午 7
- 음력 변환·월 크기: `korean-lunar-calendar`(KASI) — 2027년 한국 설날은 2월 7일(중국 2월 6일).
- 검증 벡터: 음 1976-08-26(양 1976-09-19) / 2005 → **212**, 음 1975-07-25(양 1975-08-31) / 2024 → **811** (molpass/mcp-tojeong 공개 예시와 일치).
- 프리셋 2027: Alex 1992-07-14 → **711**, Maya 1996-11-03 → **361**, Liam 1988-02-22 → **361**. Alex 2026 → 341.
- 월별 신호(길/평/주의): 고전 월운 문구의 길흉 어휘 균형으로 결정적 분류 (144×12 = 1728건 분포 길 224 · 평 962 · 주의 542).
- 데이터: 괘별 한자 표제·등급·총운 발췌(170자 내외)·12개월 발췌(74자 내외) + 8괘 6시구 영문.

### 참고 (모두 MIT)
- 6tail/lunar-javascript (사주·절기·대운) — `src/lunar.js`
- usingsky/korean-lunar-calendar (KASI 한국 음력) — `src/klc.min.js`
- molpass/mcp-tojeong (작괘 공식·고전 한글 데이터) — 괘 데이터
- shunshi-ai/tojeong-mcp (144괘 표제·등급·영문 시구) — 괘 데이터
- Nhat-Nguyet/nhatnguyet-lunar-ziwei-bazi-numerology, alvamind/bazi-calculator-by-alvamind (참고)

### 논문 (Science & Refs 탭에 DOI 링크)
- Jung & Yang (2015) *Yonsei Med J* https://doi.org/10.3349/ymj.2015.56.3.698
- Ahn (2023) *인문사회 21* https://doi.org/10.22143/hss21.14.2.181
- Hong et al. (2020) *동의신경정신과학회지* https://doi.org/10.7231/jon.2020.31.4.289
- Lim (2015) *동서철학연구* https://doi.org/10.15841/kspew..77.201509.583
- Lee & Kim (2012) *한국예술미디어학회* https://doi.org/10.36726/cammp.2012.11.1.225

## 폴더 구조

```
projects/k-saju-us/
  src/part1_head.html     ← head + CSS(라이트 전용)
  src/part2_body.html     ← 4개 탭 마크업 + SW 등록 마커
  src/lunar.js            ← 6tail/lunar-javascript 1.8.2 (MIT)
  src/klc.min.js          ← korean-lunar-calendar 0.4.0 (MIT)
  src/tojeong_data.js     ← 144괘 요약 데이터(빌드 스크립트 산출)
  src/engine.js           ← 사주·궁합·세운·대운·토정비결 계산
  src/i18n.js             ← EN/KO UI + 해석 콘텐츠 + 논문/근거 HTML
  src/app.js              ← 탭·폼·렌더링·PNG 카드·히스토리
  intro.html              ← 영문 기본 + EN|KO 랜딩 (9 섹션, 실제 스크린샷, 광고 슬롯 없음)
  build.py                ← index.html + PC 단독 HTML + 배포 복사
  manifest.webmanifest, sw.js, icons/
  assets/intro/           ← 소개 페이지용 실사용 화면(라이브 캡처)
  assets/live/            ← 라이브 검증 스크린샷(live-*)
  assets/test/            ← 테스트 스크린샷
  docs/app-list-entry.md  ← 앱 목록 문서 반영용 원문
  tools/build_tojeong_data.py, make_icons.py, update_hub.py, capture_intro.py, detect.py
  tests/test_local.py, test_standalone.py, test_intro.py, test_hub.py, test_live.py
```

## 빌드·검증

```bash
cd /workspace/projects/k-saju-us
python3 tools/build_tojeong_data.py     # (선택) 토정비결 데이터 재생성 (소스: /workspace/tmp-saju)
python3 tools/make_icons.py
python3 build.py                        # index.html + downloads/K_Saju_USA_Four_Pillars.html
python3 tests/test_local.py             # 로컬 Playwright 전수
python3 tests/test_standalone.py        # file:// 단독 HTML
python3 tests/test_intro.py             # intro.html
python3 build.py --deploy && python3 tools/update_hub.py   # 배포 + 허브/사이트맵
python3 tests/test_live.py              # 라이브 검증 + live-* 스크린샷
python3 tools/detect.py index|intro|standalone
```

## 검증 결과 (2026-12-28)

| 검사 | 결과 |
|---|---|
| `tests/test_local.py` | 99 / 99 PASS |
| `tests/test_standalone.py` (file://) | 31 / 31 PASS — 네트워크 요청 0 |
| `tests/test_intro.py` | 28 / 28 PASS |
| `tests/test_hub.py` | 16 / 16 PASS — 허브 67앱(유틸 34), 칩 카운트 == DOM, sitemap 2 URL |
| `tests/test_live.py` | 49 / 49 PASS — 라이브 콘솔 오류 0(실제 AdSense 스크립트, 슬롯 미지정), 허브 칩 67 |
| `tools/detect.py index` | TOTAL 0 (1440/390 · EN/KO · 4탭 상태) |
| `tools/detect.py intro` | TOTAL 0 (1440 EN/KO · 390 EN) |
| `tools/detect.py standalone` | TOTAL 0 |

- PWA: 라이브에서 서비스워커 등록 확인, 오프라인 전환 후 새로고침에도 앱 셸·계산 동작.
- 라이브 스크린샷(`assets/live/`): live-desktop-1440.png · live-mobile-390.png · live-compat-1440.png · live-forecast-1440.png · live-tojeong-1440.png · live-tojeong-1440·live-months-1440 · live-intro-1440.png · live-intro-390.png · live-hub-card.png · live-share-card-1080.png.
- 소개 페이지 스크린샷(`assets/intro/shot-*.png`)은 라이브 앱에서 다시 캡처한 것.

- 가로 넘침 0: 1440 / 1024 / 768 / 390 / 320 (초기·결과·궁합·운세·토정비결).
- 콘솔 오류 0 (로컬·단독·intro·라이브; 광고 스크립트는 슬롯 미지정이라 push 없음).
- PNG 카드 다운로드: `k-saju-four-pillars.png` (1080×1350, 약 155KB).
