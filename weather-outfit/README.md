# 오늘 뭐 입지 · 날씨 옷차림 & 착장 체크 v1.0

현재 위치(Geolocation)나 고른 도시의 **Open-Meteo 실시간 날씨**로 오늘 필요한 **착의량(clo)**을 계산해 상의·아우터·하의·소품 착장을 추천하고, 입고 있는 옷 사진을 올리면 브라우저 Canvas 안에서만 **주 색 3가지·톤·색 조화·어울리는 상황**을 분석해 주는 무료 웹앱(PWA)입니다. 입은 옷 구성을 고르면 오늘 목표 clo와 비교해 **딱 맞음 / 추울 수 있음 / 더울 수 있음**을 판정합니다.

- 앱: https://hakmin0509.github.io/weather-outfit/
- 소개: https://hakmin0509.github.io/weather-outfit/intro.html
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (`유틸/게임`, `data-weather-outfit="1"`, 전체 63개·유틸 32개로 갱신)
- PC용 단독 HTML: `/workspace/downloads/오늘뭐입지_날씨옷차림_코치.html`
- 피클 미니앱에는 넣지 않음(미니앱 제외 규칙).

---

## 1. 화면과 기능

### 오늘 탭
- **도시**: `내 위치`(Geolocation) + 서울·군포·인천·수원·부산·대구·대전·광주·강릉·춘천·제주 11개 도시 칩. 고른 도시는 `localStorage`에 저장됩니다.
- **실시간 날씨(Open-Meteo, API 키 없음)**: 현재 기온, 체감온도, 오전 6시 기온(시간별 06:00), 낮 최고·최저, 일교차(최고 − 최저), 풍속(km/h), 습도, 강수확률, 시간별 기온(6·12·최고 시각·21시). 연결이 안 되면 마지막으로 불러온 날씨를 “저장된 날씨”로, 저장 값도 없으면 “예시 날씨”로 폴백합니다.
- **첫 화면**: 날씨 카드 + 오늘의 한 줄 착장(`h1`, 예: “오늘은 패딩에 목도리·장갑”), 체감 기준 목표 clo, 추천 아이템 요약, 주 행동 버튼 「이 착장으로 체크하기」.
- **일교차 경보**: 일교차 ≥ 10°C이면 “레이어드가 필요해요” 경보(아침 6시·낮 최고·실내 약 20°C 안내), 그보다 작으면 차분한 안내로 바뀝니다.
- **오늘 날씨 한눈에**: 오전 6시 / 낮 최고 / 일교차 / 풍속 / 습도 / 강수확률 6지표.
- **오늘의 추천 착장**: 상의·아우터·하의·소품 4줄, 각 후보의 clo와 대체안. 강수확률 ≥ 60%이거나 비·눈 코드면 소품에 우산을 더합니다.
- **하루 온도 변화**: 오전 6시·낮 12시·최고 시각(13~17시)·밤 9시의 기온·체감·아이콘·한 줄 조언.
- **광고 자리**: AdSense `ca-pub-8297080251593582` 메타·스크립트와 `ins.adsbygoogle` 슬롯(`data-ad-client`·`data-ad-slot`·`data-ad-format="auto"`·`data-full-width-responsive`). 슬롯 ID를 채우기 전에는 `push`를 부르지 않아 콘솔 오류가 없습니다.

### 착장 체크 탭
- **착장 사진 분석**(100% 브라우저 Canvas, 서버 전송 0): 카메라(`capture="user"`)·파일 선택·드래그&드롭.
  - 주 색 3가지(hex·색 이름·비율), 톤(웜톤/쿨톤/뉴트럴·모노톤/웜·쿨 믹스), 밝기, 채도
  - 색 조화 점수(45~96)와 등급·설명, 진행 막대
  - 어울리는 상황 3종(출근·캐주얼·운동) 배지와 한 줄 설명, 스타일 팁
  - 잘못된 파일(이미지 아님·20MB 초과·열 수 없음)마다 문제와 복구 방법을 안내하고, “사진 지우기”로 초기 상태로 돌아갑니다.
- **입은 옷 구성**: 상의 7 · 아우터 7(없음 포함) · 하의 5 · 소품 4(목도리·장갑·비니·부츠, 다중 선택) = 23개 칩. 양말·신발 기본 0.05 clo 포함.
- **보온도 판정**: 현재 착장 clo 합계 vs 오늘 목표 clo.
  - 차이 ±0.20 clo 이내 → “오늘 날씨에 딱 맞아요”
  - 0.20 clo 넘게 부족 → “추울 수 있어요” + 부족 clo + 아우터/니트/히트텍 제안
  - 0.20 clo 넘게 과함 → “더울 수 있어요” + 과한 clo + 겉옷 벗기·얇게 입기 제안
  - 현재 vs 목표를 보여 주는 막대(목표 표시선), “추천 착장 불러오기”, “오늘 착장 저장”
- **최근 착장 기록**: localStorage에 최대 20개(도시·판정·시각·체감·조화 점수·주 색 점·현재/목표 clo), 삭제 버튼.

### 근거·논문 탭
- 날씨 데이터(Open-Meteo·CC BY 4.0), 체감온도 → clo 보간 표 8행(27°C 0.42 / 21°C 0.72 / 15°C 1.10 / 9°C 1.52 / 3°C 1.85 / -3°C 2.15 / -10°C 2.45 / -15°C 2.70), 일교차 레이어드, 사진 분석 원리, 오픈소스 2곳, 논문 3편(DOI 링크), 한계·주의 문구.

---

## 2. 계산 방식

### 목표 착의량(clo) — ISO 9920 · Yamamoto et al. 2018
체감온도(풍속·습도 반영)를 아래 표에 선형 보간하고, 풍속 ≥ 30 km/h이면 +0.05 clo, ≥ 50 km/h이면 +0.10 clo를 더합니다.

| 체감온도(°C) | 30 | 27 | 24 | 21 | 18 | 15 | 12 | 9 | 6 | 3 | 0 | -3 | -6 | -10 | -15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 목표 clo | 0.30 | 0.42 | 0.55 | 0.72 | 0.90 | 1.10 | 1.32 | 1.52 | 1.68 | 1.85 | 2.00 | 2.15 | 2.30 | 2.45 | 2.70 |

### 추천 밴드(체감온도) — 추천 합계가 목표 ±0.20 clo 안에 들도록 구성
| 체감온도 | 상의 | 아우터 | 하의 | 소품 | 합계(기본 0.05 포함) |
|---|---|---|---|---|---|
| ≥ 27 | 반팔 티 0.10 | 없음 | 반바지 0.10 | 없음 | 0.25 |
| 22.5–27 | 긴팔 셔츠 0.25 | 없음 | 면바지 0.20 | 없음 | 0.50 |
| 18.5–22.5 | 얇은 니트 0.30 | 가디건 0.25 | 면바지 0.20 | 없음 | 0.80 |
| 15–18.5 | 얇은 니트 0.30 | 자켓·트렌치 0.35 | 청바지 0.25 | 없음 | 0.95 |
| 11.5–15 | 두꺼운 니트 0.40 | 코트 0.50 | 청바지 0.25 | 목도리 0.10 | 1.30 |
| 6.5–11.5 | 히트텍+니트 0.55 | 코트 0.50 | 기모 바지 0.32 | 목도리 0.10 | 1.52 |
| 3–6.5 | 히트텍+니트 0.55 | 숏패딩 0.65 | 기모 바지 0.32 | 목도리 0.10 | 1.67 |
| -3–3 | 히트텍+두꺼운 니트 0.70 | 숏패딩 0.65 | 히트텍+기모 0.45 | 목도리·장갑 0.15 | 2.00 |
| -8–-3 | 히트텍+두꺼운 니트 0.70 | 롱패딩 0.80 | 히트텍+기모 0.45 | 목도리·장갑·비니 0.20 | 2.20 |
| < -8 | 히트텍+기모 티+두꺼운 니트 0.85 | 롱패딩 0.80 | 히트텍+기모 0.45 | 목도리·장갑·비니 0.20 | 2.35 |

### 일교차 레이어드 — Aparicio-Ruiz et al. 2024
- 일교차(최고 − 최저) ≥ 10°C → 경보. 오전 6시 기온과 낮 최고, 실내 약 20°C를 함께 안내.

### 착장 사진 분석 — Liu et al. 2017 (Weather-to-Garment) 참고
1. 사진을 최대 200px로 줄여 픽셀을 5bit RGB 히스토그램(최대 90빈)으로 모읍니다.
2. RGB 거리 46 이내 빈을 묶어 클러스터를 만들고, 밝기 ≥ 0.90·채도 ≤ 0.10인 흰·회색 배경 클러스터는 제외합니다.
3. 남은 클러스터 상위 3개가 주 색(hex·색 이름·비율).
4. 색상(hue)·채도·밝기로 웜/쿨/뉴트럴, 밝기 3단계, 채도 3단계를 판정합니다.
5. 조화 점수: 주 색 쌍의 색상 거리(≤20° 90점, ≤45° 92점, ≤80° 80점, ≤110° 72점, ≤150° 62점, >150° 보색 86점)를 채도로 가중 평균, 고채도 색 3개 이상 -8, 한 색이 50% 이상 +2, 45~96으로 제한.
6. 상황 점수(출근·캐주얼·운동)는 톤·채도·밝기 규칙으로 계산해 “잘 어울려요 / 무난해요 / 아쉬울 수 있어요” 배지로 보여 줍니다.

---

## 3. 디자인 · 접근성
- `work/design-skills/DESIGN_GUIDE.md` 준수: **라이트 모드 고정**(`color-scheme: light`, `prefers-color-scheme: dark` 없음), 모바일 1열 우선, 데스크톱(≥820px) 상단 탭 + 모바일 하단 고정 탭바(safe-area 대응).
- 토큰: 바탕 `#F4F6F8`(서늘한 아침 안개빛 회색), 표면 `#FFFFFF`, 잉크 `#14181F`, 강조 데님 인디고 `#2A4A7F` 1색. 의미색은 ok `#1D6A4E`·warm `#854707`·hot `#A2352A`.
- 터치 타깃 44px 이상(도시 칩·탭·옷 칩·버튼·기록 삭제), 버튼 `:active scale(.97)`, `@media (hover:hover)` 게이팅, `transition`은 필요한 속성만, `prefers-reduced-motion`에서 전환만 제거.
- 키보드 포커스 링(`:focus-visible`), 단일 `h1`, `role="tablist"/"tab"/"tabpanel"`, `aria-pressed`, `aria-live` 상태 안내, `role="alert"` 오류, 본문 건너뛰기 링크.
- 아이콘은 직접 그린 일관된 선 SVG(이모지 없음), 그라데이션·글로우·유리 효과 없음.

## 4. PWA · 배포 · 파일 구조
- `manifest.webmanifest`(standalone, 아이콘 192/512/maskable 512, 테마 `#F4F6F8`, lang ko), `sw.js`(동일 출처 GET 네트워크 우선, 캐시 `weather-outfit-v1`).
- `build.py`: `src/part1_head.html`(메타·CSS) + `src/part2_body.html`(마크업) + `src/part3_script.html`(JS) → `index.html`, PC용 단독 HTML 생성(manifest·canonical 제거, apple-touch-icon data URI 인라인, `standalone-file` 메타, 서비스워커 등록 제거, `./` 링크를 라이브 주소로 치환), `--deploy` 시 `hakmin0509.github.io-repo/weather-outfit/`로 복사(README·icons·assets/intro·assets/live 포함).
- 아이콘: `make-icons.py`(Playwright SVG 렌더) → `icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`. 허브 아이콘 `apps/icons/weather-outfit.png`.
- 화면 캡처: `shoot-intro.py` → `assets/intro/*.jpg`(소개 페이지·OG 이미지).

```
projects/weather-outfit/
  src/part1_head.html      메타·CSS 토큰·레이아웃
  src/part2_body.html      마크업(오늘·착장 체크·근거·논문)
  src/part3_script.html    날씨·clo·추천·판정·Canvas 사진 분석·기록·탭
  build.py  make-icons.py  shoot-intro.py  manifest.webmanifest  sw.js  intro.html  README.md
  icons/                   icon-192 · icon-512 · icon-maskable-512
  assets/intro/            shot-hero/recs/check/verdict/sources-1440 · shot-mobile-390 · shot-mobile-check-390 (jpg)
  assets/live/             live-desktop-1440 · live-mobile-390 · live-outfit-analysis-1440 (+ live-outfit-verdict-1440 · live-mobile-analysis-390 · live-intro-1440 · live-hub-util-1280)
  assets/test/             outfit-sample.png · 로컬 검증 스크린샷 (배포 제외)
  index.html (빌드 산출물)
```

## 5. 검증
- **로컬 전수 검사**(`/workspace/tmp-wo-local-test.py`, Playwright Chromium): **94/94 통과**
  - 데스크톱 1440(광고 스크립트 실사용): 콘솔 에러 0 · 4xx 0 · AdSense 메타·스크립트·슬롯 · 단일 h1 · 12개 도시 칩(기본 서울) · 실시간 날씨 로드 · 히어로/일교차 경보/6지표/추천 4줄/시간 4점 · 1440 넘침 0 · 44px 타깃 · 탭 전환 · 근거 탭(clo 표 8행·논문 3편 DOI·오픈소스 2곳) · 목표 clo 선형 보간 검증 · 추천 합계 ±0.20 clo · 기본 판정 good.
  - 도시 전환(군포→부산→제주): 라이브 갱신·저장, 제주 목표 1.82 clo · “추천 착장 불러오기” good.
  - 착장 체크: 초기 빈 상태 → 잘못된 파일 오류 → 샘플 착장 분석(주 색 3·조화 87점·쿨톤·중간 밝기·보통 채도·상황 3·팁) → 사진 지우기 초기화 → good / cold(-1.85 clo) / hot(+0.30 clo) 판정 → 기록 저장 → 새로고침 후 도시·옷·기록 유지 → 기록 삭제.
  - Geolocation 허용(부산 좌표 → “내 위치” 라이브) / 거부(군포 폴백 + 안내 문구). API 차단 시 “예시 날씨”, 라이브 후 차단 새로고침 시 “저장된 날씨” 폴백.
  - API 모의 응답으로 **일교차 12.0°C·체감 -4.0°·풍속 40 km/h** 예보를 주입: “일교차 12.0° · 레이어드가 필요해요” 경보와 실내 약 20°C 안내, 풍속 +0.05 clo 보정으로 목표 2.25 clo 계산, 추천 2.20 clo good 판정 확인.
  - PWA: manifest 필드·sw.js·등록·아이콘 3종 200 및 크기 192/512/512. 라이트 고정 확인.
  - 반응형 1024/820/768/390/320: 오늘·착장 체크·근거 탭 넘침 0, 콘솔 0, 390/320 44px 타깃.
- **소개 페이지 검사**(`/workspace/tmp-wo-intro-test.py`): **32/32 통과** — 1440/1024/768/390/320 넘침 0, 이미지 7개 로드·width/height 일치, 9개 섹션·단일 h1(2줄, 40~66px), 앵커 4개 유효, CTA `./`, 콘솔 0·4xx 0.
- **PC 단독 HTML(file://) 검사**(`/workspace/tmp-wo-standalone-test.py`): **17/17 통과** — `standalone-file` 메타, manifest·canonical·SW 없음, apple-touch-icon data URI, 절대 intro 링크, file://에서 실시간 날씨 로드, 추천·시간·판정, 콘솔 0, 사진 분석·cold/good 판정·기록 저장·탭 전환.
- **impeccable detect 4.13.20**: `index.html` → **0건**, `intro.html` → **0건**.
- **라이브 검증**(`/workspace/tmp-wo-live-test.py`, 푸시 후 `https://hakmin0509.github.io/weather-outfit/`): **32/32 통과** — 정적 자원 8개 200, sitemap 2개 URL, 허브 카드·아이콘·카운트(63개/유틸 32), 라이브 실시간 날씨·도시 전환(부산)·착장 사진 분석·cold→good 판정·근거 탭, 1440/390 넘침 0·콘솔 0, 소개 페이지 9섹션·이미지 전부 로드, 허브 유틸 필터에서 카드 노출(32개).
- **라이브 스크린샷**(`assets/live/`): `live-desktop-1440.png`, `live-mobile-390.png`, `live-outfit-analysis-1440.png` (+ `live-outfit-verdict-1440.png`, `live-mobile-analysis-390.png`, `live-intro-1440.png`, `live-hub-util-1280.png`).
- **메모리 목록**: `memory/topics/app-hub/docs/app-list.md`는 이 작업 환경에서 읽기 전용(`read_only_path`)이라 직접 쓰지 못했습니다. 들어갈 항목 원문은 `projects/weather-outfit/app-list-entry.md`에 두었습니다.

## 6. 변경 이력
- **v1.0 (2026-12-28)** 최초 배포. 오늘 탭(실시간 날씨·일교차 경보·6지표·clo 추천·시간별 안내), 착장 체크 탭(Canvas 색·톤·조화·상황 분석, 23개 옷 칩 clo 판정, 기록), 근거·논문 탭(오픈소스 2·논문 3·DOI), PWA, 소개 페이지, PC 단독 HTML, 허브 63개·sitemap 갱신.
