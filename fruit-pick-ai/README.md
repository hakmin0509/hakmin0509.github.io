# 과일 픽 AI (Fruit Pick AI) v1.0

마트 매대를 한 번에 찍어 가장 맛있어 보이는 과일을 1·2·3등으로 골라 주는 장보기 PWA.
단일 `index.html`(CSS·JS 내장, 외부 라이브러리 0) + `manifest.json` + `sw.js` + 아이콘 + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/fruit-pick-ai/
- 소개: https://hakmin0509.github.io/fruit-pick-ai/intro.html

## 기능

1. **매대 스캔 (AI 추천)**
   - 과일 8종: 사과(부사), 귤/오렌지, 바나나, 딸기, 수박, 참외/멜론, 포도(샤인머스캣), 아보카도/키위
   - 시기 토글: 오늘 바로 먹기 / 3~5일 두고 먹기 (과일·시기별 목표 색값이 달라짐)
   - 카메라 촬영(`capture="environment"`), 앨범 업로드, **예시 사진 1탭 체험**(캔버스로 그리는 합성 매대 사진 6표본)
   - **100% 무료 브라우저 비전 엔진**: 칸(자동 감지·2×2·3×2·3×3·직접 누른 자리)마다 RGB→CIELAB(L*, a*, b*, C*, h), HSV 색 분포, 중심부 R/B·B/G 비율, 색 균일도(a*·b* 퍼짐), 갈변·멍 비율을 계산해 0~100점
   - 🥇 1등·🥈 2등·🥉 3등 배지 오버레이, 점수 막대(색·숙도 / 균일도 / 흠집 없음), 수치(L*·a*·b*·C*·R/B·B/G·갈변 멍 %), 한 줄 이유
   - **음성 안내(TTS)**: 1등 과일과 이유를 한국어로 읽어 줌, 자동 읽기 설정
   - **선택 Gemini 분석**: 설정 탭에서 API 키를 넣으면 "Gemini로 사진 한 번 더 보기" 버튼이 열림 (기본은 오프라인 엔진)
2. **과일별 고르는 법 (장보기 치트키)**: 8가지 과일 아코디언, 꼭지·배꼽 / 색깔 / 무늬·껍질 / 무게·소리 / 피해야 할 신호, 과일별 TTS 듣기
3. **내 장바구니 (후기 기록)**: `localStorage`(`fruit_pick_history_v1`)에 저장, 먹어 본 뒤 꿀맛·보통·아쉬움 평가, 적중률 통계(80점 이상 vs 미만), 필터, 삭제
4. **설정 & 과학적 근거**: Gemini 키(저장/보기/지우기), 음성 스위치, 기록 JSON 내보내기·전체 삭제(확인 단계), 논문 5편 + 오픈소스 2건 + 참고용(Brix 아님) 안내, 근거 상세 대화상자

## 과학적 근거 (앱·소개 공통)

1. Barbosa Júnior et al. (2025) Heliyon 11(3):e42288, PMC11834081 — 스마트폰 RGB + ML로 블루베리 TSS·경도 예측 (R² 0.71~0.99)
2. Li et al. (2022) Foods 11(14):2113, PMC9316195 — 키위 중심부 R/B·B/G 비율과 후숙 품질
3. 모찬미·민세철 (2025) 산업식품공학 29(2):138-144 — 스마트폰 영상 기반 바나나 3단계 숙도 (90% 이상)
4. 허은화·박승보 (2024) 인공지능융합기술연구 4(2):43-48, KCI ART003146880 — 색상 분포 기반 후숙 분류
5. 이상훈 외 (2019) 대한전자공학회 추계학술대회, DBpia NODE09282395 — 부사 사과 1,000개 스마트폰 색·형상 당도 예측
- 오픈소스 참고: adveith/FINAL-YEAR-PROJECT (SmartFruit), Rovhona/FreshQ (Visual Freshness Index 0~100)

## 파일

- `index.html` — 앱 본체 (단일 파일)
- `manifest.json`, `sw.js` (캐시 `fruit-pick-ai-v1`), `icons/icon-192.png`, `icons/icon-512.png` — PWA
- `intro.html` — 공식 소개 페이지 (실제 앱 스크린샷 `assets/intro/*.png`)
- `assets/intro/share-card.png` — OG 공유 카드 1200×630

## 검수

- `work/fruit-pick-ai/tests/test_local.py` — 로컬 Playwright 165개 체크 (8과일×2시기 데모 순위, 칸 나누기, 직접 누르기, TTS, 장바구니·평가·적중률·내보내기·삭제, Gemini 모의 응답/403, 과학 대화상자, 대비, 320/390/1440 넘침, PWA installability 0, 오프라인 재열기)
- `work/fruit-pick-ai/tests/test_intro_local.py` — intro.html 34개 체크
- `impeccable detect projects/fruit-pick-ai/index.html` → 0건, `intro.html` → 0건
- 스크린샷: `work/fruit-pick-ai/screenshots/` (`live-desktop-1440.png`, `live-mobile-390.png`, `live-intro-1440.png` 포함)

## 배포

`hakmin0509.github.io-repo/fruit-pick-ai/`에 동일 파일 복사 후 커밋·푸시. `downloads/과일_픽_AI.html`은 `index.html`과 같은 단일 파일 사본. 앱 모음(`/apps/`)에 카드 추가.
