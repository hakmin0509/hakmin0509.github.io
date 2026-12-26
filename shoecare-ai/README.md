# 슈케어 AI (ShoeCare AI) v1.0

신발 교체·수선 타이밍을 **걸음 수**와 **뒤굽 사진**으로 예측해 주는 PWA. 단일 `index.html`(CSS·JS 내장, 외부 라이브러리 0) + `manifest.json` + `sw.js` + 아이콘 + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/shoecare-ai/
- 소개: https://hakmin0509.github.io/shoecare-ai/intro.html
- PC용 단일 파일: `downloads/슈케어_AI.html` (= `index.html` 사본)
- 피클 미니앱에는 등록하지 않음 (깃허브 웹앱 전용)

## 기능

1. **내 신발장 & 로테이션 관리 (localStorage)**
   - 여러 켤레 등록: 별명 · 종류(러닝화 600km / 일상 운동화 800km / 구두·워커 1,000km / 등산화 700km 기본값, 목표 수명 수정 가능) · 구매일 · 지금까지 걸은 거리 · 왼발/오른발 · 굽 두께(mm).
   - 걸음 수 ↔ km 자동 환산: 기본 보폭 72cm → **1만 보 ≈ 7.2km**. 체중 계수 `(체중/65)^0.7`(0.8~1.3)과 노면 계수(아스팔트 1.0 · 트랙 0.94 · 트레드밀 0.90 · 흙·등산로 0.85)로 수명 소모를 보정.
   - `+5,000보`, `+10,000보` 칩과 직접 입력 → 실시간 **남은 수명 % 게이지**와 **예상 교체·수선 D-Day**(최근 14일 걸음 기록의 하루 평균 기준, 기록이 없으면 설정의 하루 걸음 가정).
2. **뒤굽 사진 마모 측정 & AI 판독**
   - ① **수동 마모 라인 측정(100% 오프라인)**: 사진을 올리거나 카메라로 찍고, **원래 굽 높이선 · 안 닳은 바닥선 · 가장 닳은 지점** 손잡이 세 개를 손가락으로 끌어 맞추면 **마모율(%) · 마모 깊이(mm) · 편마모 방향(바깥쪽/안쪽/균등)** 을 즉시 계산. 방향 보정(자동/외측/내측/균등) 가능. 사진이 없으면 마모율 슬라이더로 직접 입력.
   - ② **Gemini 무료 API 키(선택)**: 사진 + 수치(누적 거리·수명 소모·마모율·편마모 방향·체중)를 보내 AI 소견을 받음. "바깥쪽 뒤굽 5mm 이상 → 밑창 보강(수선) 검토" 기준을 프롬프트에 포함. 키와 사진은 기기에만 저장되고, 버튼을 누를 때만 Google로 전송.
3. **수선 vs 교체 3단계 판정 카드 & 1080×1350 공유 리포트**
   - 종합 소모 = 보정 수명 소모 60% + 뒤굽 마모율 40%. 신발 종류별 기준 적용.
     - **양호**: 모든 기준 아래.
     - **밑창 수선 추천**: 러닝화·등산화 마모 40% 이상(또는 거리 70% + 마모 30%) · 구두·워커·운동화 마모 35% 이상 또는 거리 70% 이상 → 슈구(밑창 보강) / 굽갈이.
     - **즉시 교체 권장**: 러닝화·등산화 거리 100% 도달 · 마모 75% 이상 · 거리 75% + 마모 55% · (편마모 5mm 이상 + 거리 70%) · 종합 85% 이상. 구두·워커·운동화는 거리 130% · 마모 90% · (거리 110% + 마모 60%).
   - 판정 근거 7줄(누적 거리, 보정 수명 소모, 체중 보정, 노면 보정, 뒤굽 마모, 종합 소모, 신발 종류)와 다음에 할 일, 로테이션 팁(2켤레 교대 시 폼 회복).
   - **1080×1350 PNG 리포트** 캔버스 생성 → 이미지 저장 / Web Share API(없으면 문구 복사).
4. **해외·국내 논문 5편 근거 탭**
   1. Cornwall & McPoil, *Int J Sports Phys Ther* 2017;12(4):616–624 (PMC5534152) — 480km에서 뒤꿈치 쿠션 16~33% 저하, 자각 불가.
   2. Song et al., *J Biomech* 2025;112517 (PMID 39823845) — 마모 시 뒤꿈치 압력 +24.42%, 종골 응력 +22.79%.
   3. Chen et al., *Front Bioeng Biotechnol* 2022;10:824297 (PMC8863942) — 외측 뒤굽 마모 시 무릎 내측·고관절 모멘트 유의 증가(p < .05).
   4. 김소민 외, 한국신경근육재활학회지 2025;15(1):59–66 (earticle A462911) — 외측 마모군 Q각·족저압 유의 상관 24개(내측 3개).
   5. 강명수 외, 체육과학연구 2016;27(1):53–64 (DBpia NODE08827120) — 아웃솔 내·외측 마모 시 무게중심·지면반력·발목·무릎 관절 모멘트 변화.
   - 의료 진단 아님, 개인정보(기기 내 localStorage 저장) 안내, 데이터 모두 지우기.
5. **UI/UX · PWA · 홍보 페이지**
   - 클린 카드 UI, 🇰🇷 한국어 / 🇺🇸 English 1탭 전환(문구·판정·리포트·캔버스 라벨까지), 라이트/다크 모드, 320/390/1440 반응형.
   - `manifest.json`, `icons/icon-192.png`, `icons/icon-512.png`, `sw.js`(`/shoecare-ai/` 스코프, 네트워크 우선).
   - `intro.html`: 실제 앱 스크린샷 기반 소개 페이지(12개 섹션).

## 파일

- `index.html` — 앱 본체 (단일 파일, 외부 라이브러리 0)
- `manifest.json`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png` — PWA
- `intro.html` — 소개·홍보 페이지
- `assets/intro/*.png` — 실제 앱에서 캡처한 스크린샷(390px, 1440px)과 `share-card.png`(1080×1350 리포트 예시)
- `assets/demo-heel.jpg` — "예시 사진으로 해 보기"용 뒤굽 사진

## 검수

- `work/shoecare-ai/tests/test_local.py` — 로컬 Playwright 196개 체크 (빈 상태·샘플·걸음 수·판정 3단계·뒤굽 캔버스 드래그/방향 보정/굽 두께/수동 입력/파일 업로드·설정 검증·Gemini 스텁 200/400/429·리포트 1080×1350·공유·한영 전환(영어 모드 한글 잔여 0)·신발 등록/수정/삭제·새로고침 유지·320/390/1440 넘침 0·라이트/다크 대비 0·PWA(manifest·아이콘·SW)·데이터 지우기·콘솔 에러 0)
- `work/shoecare-ai/tests/test_intro_local.py` — intro.html 검수 36개 체크
- `work/shoecare-ai/tests/test_intro_live.py` — intro 라이브 검수 12개 체크(이미지 로드·CTA로 앱 이동·390/320 넘침 0)
- `work/shoecare-ai/tests/test_live.py` — 라이브(GitHub Pages) 스모크 23개 체크
- `work/shoecare-ai/tests/test_standalone.py` — PC용 단일 파일(`downloads/슈케어_AI.html`)을 file://로 열어 확인 11개 체크 (예시 사진 내장 base64 폴백 포함)
- `work/shoecare-ai/tests/contrast_probe.py` — WCAG AA 대비 프로브
- `work/shoecare-ai/tests/take_intro_shots.py` — intro 스크린샷·리포트 PNG 재생성
- `impeccable detect work/shoecare-ai/app/index.html` → 0건, `intro.html` → 0건
- 스크린샷: `work/shoecare-ai/screenshots/` (`local-*`, `intro-*`, `live-*`)

## 배포

`work/shoecare-ai/app/` 파일을 `hakmin0509.github.io-repo/shoecare-ai/`에 복사 후 커밋·푸시. `downloads/슈케어_AI.html`은 `index.html`과 같은 단일 파일 사본에 예시 뒤굽 사진(base64)을 심어 file://에서도 '예시 사진으로 해 보기'가 동작한다.
