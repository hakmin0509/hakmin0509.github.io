# 📸 한장공부 (OnePage Study) — 112번

프린트·교재 사진 한 장이나 글을 올리면 **오늘 계획 · 핵심 요약 · 퀴즈 3장**으로 정리해 주는 초심플 무료 웹앱(PWA).
순공코치는 건드리지 않는다 — 별도 앱으로 두고, 결과에서 `⏱️ 순공코치로 공부 시작하기`로 새 탭 연결만 한다.

- 라이브: https://hakmin0509.github.io/onepage-study/
- 소개: https://hakmin0509.github.io/onepage-study/intro.html
- 허브: https://hakmin0509.github.io/apps/ (112. 한장공부 · 학습/코칭)
- PC 단독 파일: `downloads/한장공부_OnePageStudy.html`

## 첫 화면 (딱 3개)

1. **목적 칩 3개** — `내신 정리` · `수능·모의고사` · `암기 퀴즈` (기본 추천 시간 50 / 90 / 30분, 모드 문구·계획 2단계·퀴즈 수에 반영)
2. **큰 점선 업로드 카드 1개** — `📸 프린트·교재 사진 올리기`(카메라 `capture="environment"`) + `🖼️ 앨범에서 고르기` + `⌨️ 텍스트 붙여넣기` 전환
3. **예시 자료 3종** — `국어 비문학` · `영어 독해` · `과학 핵심`, 배지 `예시 데이터`

접이식 `🔑 내 Gemini 무료 키 설정 (선택)`과 `🕘 최근 학습 기록`은 첫 화면(390×844) 아래에 접혀 있다.

## 결과 3탭

| 탭 | 내용 |
|---|---|
| `📋 오늘 계획` | 30분·50분·90분 선택 → 3~4단계 체크리스트(단계별 시간 합 = 선택 시간), 체크 시 완료선·진행률 %·`aria-valuenow`, 목적 모드 문구, `⚡ 시험 직전 포인트`(데이터 2 + 모드 1) |
| `📝 핵심 요약` | 핵심 개념 3~5줄 + 헷갈리는 함정·오답 주의 2줄 |
| `❓ 퀴즈` | 객관식 4지선다·OX 혼합 3~5문제, 즉시 채점(✓ 정답 / ✗ 오답)·해설·`틀린 문제만 다시 풀기`·`전체 문제 보기` |

결과 아래: `📋 카톡/노트용 복사`(계획 체크 상태 포함) · `⏱️ 순공코치로 공부 시작하기`(https://hakmin0509.github.io/sungong-coach/?v=1571, 새 탭, `rel="noopener"`).

## 0원 AI + 안전한 폴백

- 본인 무료 Gemini API 키를 `localStorage`(`onepageStudy.geminiKey.v1`)에만 저장. 코드·HTML 하드코딩 0건, 입력은 `type="password"`·마스킹 표시.
- 사진은 브라우저에서 **최대 1024px JPEG**(흰 배경 합성, 품질 0.82)로 줄여 `inline_data`로 전송.
- 폴백 체인: `gemini-3.5-flash-lite → gemini-3.5-flash → gemini-2.5-flash → gemini-2.0-flash` (404·429·500·503, 모델 관련 400, JSON 해석 실패 시 다음 모델로). 403 등은 재시도 없이 안내.
- 응답은 `responseMimeType: application/json`, 코드 펜스/잡텍스트가 섞여도 `{…}`만 잘라 파싱하고 형태를 검증·보정.
- 키가 없거나 AI가 실패하면: 텍스트는 **무료 규칙 기반 생성기**(문장 분리 → 핵심어 추출 → 요약 3~5줄 → 함정 2줄 → 빈칸 4지선다 + OX 퀴즈 → 계획 4단계)로 대신 정리. 사진은 키 발급 안내를 띄우고 키 상자를 펼친다.

## 저장

- `onepageStudy.history.v1` — 최근 20건(제목·시각·목적·출처·결과 JSON), 같은 결과는 중복 없이 맨 위로. 목록에서 열람(누르면 결과 복원)·복사(📋, 열지 않고 카톡/노트용 텍스트 복사)·삭제(🗑️).
- `onepageStudy.pref.v1` — 마지막 목적·시간.
- 서버 없음. 모든 처리는 브라우저에서.

## 파일

- `index.html` — 앱 본체(CSS·JS 인라인, 라이트 모드 고정)
- `intro.html` — 소개 페이지
- `manifest.webmanifest` — 이름 `한장공부 (OnePage Study)`, 테마 `#4f46e5`, 아이콘 3종
- `sw.js` — `onepage-study-v1`, 같은 출처 GET만 네트워크 우선·오프라인 캐시
- `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-512-maskable.png`, 허브용 `apps/icons/onepage-study.png`

## 검증 (2027-01-01)

- 로컬 Playwright **114 / 114 PASS** (`tmp-ops-local-test.py`) — 390×844·1440×900, 가로 넘침 0, 예시 3종, 계획 체크·진행률, 요약, 퀴즈 채점·오답 다시 풀기, 텍스트 규칙 정리, Gemini 모의 응답(폴백 체인·1024px 리사이즈·JSON 파싱·403), 기록, 복사, 순공코치 링크, intro, 단독 HTML(`file://`), 정적 검사.
- 허브 로컬 **13 / 13 PASS**, 라이브 **31 / 31 PASS**
- `impeccable detect` **11개 상태 전부 0건** (`tmp-ops-detect.py`).
- 실제 Gemini API 키 실호출은 하지 못했다(키 미보유) — `page.route` 모의 응답으로만 검증.

피클 미니앱 스토어에는 등록하지 않았습니다.
