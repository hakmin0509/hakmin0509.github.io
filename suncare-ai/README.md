# 선케어 · 저속노화 AI (Suncare & Slow-Aging AI)

내 피부 타입에 맞는 선크림을 찾아 주고, 실시간 자외선 지수에 맞춘 도포·덧바르기 알림과 하루 5분 저속노화 루틴까지 하나로 묶은 데일리 안티에이징 PWA.

- 앱: https://hakmin0509.github.io/suncare-ai/
- 소개: https://hakmin0509.github.io/suncare-ai/intro.html
- PC용 단일 HTML: `downloads/선케어_저속노화_AI.html`

## 화면

1. **오늘 UV & 덧바르기 타이머** — Open-Meteo 무료 시간별 `uv_index`(키 없음)로 지금 자외선 지수와 6시~20시 막대 차트를 보여 주고, UV 3 이상 시간대를 강조합니다. 도시 6곳(군포·서울·부산·제주·도쿄·뉴욕)과 현재 위치(GPS)를 지원하며, 연결이 안 되면 계절 평균 추정치로 대체합니다. 도포량 계산기는 피부 타입·활동·바른 양·제품 SPF로 예상 실효 SPF(`표기 SPF ^ (도포량 ÷ 2.0)`)를 계산하고, 두 손가락 두 줄 가이드와 덧바르기 타이머(덜 발랐으면 30분, 땀·운동 90분, 표준 120분)를 제공합니다. 타이머는 WebAudio 차임, 한국어 TTS, 브라우저 Notification, 진동으로 알립니다.
2. **맞춤 선크림 찾기** — 피부 타입, 백탁·사용감 선호, 주요 환경·고민 3단계 선택으로 무기자차·유기자차·혼합자차, SPF/PA 등급, 철분산화물(톤업), 함께 쓰면 좋은 항산화 성분, 성분표 확인 팁을 추천하고 요약을 음성으로 읽어 줍니다.
3. **하루 5분 저속노화 루틴** — 아침 3분·낮(필요할 때)·저녁 2분, 7개 체크 항목. `localStorage`(`suncare_ai_state_v1`)에 저장하고 연속 일수와 최근 28일 히트맵을 보여 줍니다.
4. **설정 & 과학적 근거** — 기본 도시, 소리·음성·알림 설정, 기록 초기화, 5편 논문 근거 모달, 면책·개인정보 안내.

## 과학적 근거

- 김상민 외 (건국대), J Am Acad Dermatol 2010;62(2):218-222 · PMID 19962787 — 아시아인 피부에서 도포량이 줄면 SPF가 기하급수로 감소
- Taylor & Diffey, BMJ 2002;324(7352):1526 · PMC1123459 — 실제 도포량 0.5~1.5 mg/cm², 두 손가락 규칙, 덜 발랐으면 30분 안에 재도포
- Krutmann 외, Photodermatol Photoimmunol Photomed 2021;37(6):482-489 · PMID 33896049 — 매일 광범위 차단제 + 항산화제
- Passeron 외, J Eur Acad Dermatol Venereol 2021;35(7):1460-1469 · PMC8252523 — 아시아 피부형의 색소침착, PA++++와 가시광선(철분산화물)
- Morriss & Scardamaglia, Aust Prescr 2025;48(5):173-178 · PMC12566446 — UV 3 이상이면 매일, 외출 20분 전, 2시간마다 덧바르기

## 오픈소스 참고

- Sami-Gor/daymark — Open-Meteo 기반 날씨 PWA
- danielluca/solar-scout — 키 없이 Open-Meteo 시간별 uv_index를 쓰는 UV 스카우트
- jondcallahan/sunburntimer — Fitzpatrick 피부형·SPF·땀에 따른 보호 감소 모델링

## 파일

- `index.html` 앱 본체 (단일 파일)
- `intro.html` 소개 페이지 (`assets/intro/`에 실제 앱 스크린샷)
- `manifest.json` · `sw.js`(`suncare-ai-v1`) · `icons/icon-192.png`, `icons/icon-512.png`

## 면책

스킨케어 참고 정보 제공 도구이며 의학적 진단·치료를 대신하지 않습니다.
