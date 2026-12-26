# 키네틱 런칭 영상 스튜디오 (Cinetic Web Studio) v1.0

> GitHub Pages 배포: `d0480c5` → `43f0f72`·`541d835` · 검수 로컬 117/117 · 소개 20/20 · 단독 HTML 33/33 · 허브 23/23 · 라이브 52/52 · impeccable 0건 (허브 DOM 재집계: 내 커밋 시점 전체 49 · 유틸/게임 26 → 동시 작업 시네마틱 3D 씬 스튜디오 합류 후 라이브 전체 50 · 유틸/게임 27)

`Leonxlnx/cinetic`(Cinetic v3)의 키네틱 타이포그래피·잉크 스플래시·비트 컷 모션 디자인 원리를 브라우저에서 문구와 잉크 팔레트만 바꿔 바로 재생하고 MP4/WebM/PNG로 저장하는 **「키네틱 런칭 영상 스튜디오 (Cinetic Web Studio)」** — 외부 라이브러리 0의 단일 `index.html` + PWA. **피클 미니앱에는 등록하지 않음.**

- 앱: https://hakmin0509.github.io/cinetic-web-studio/
- 소개: https://hakmin0509.github.io/cinetic-web-studio/intro.html
- PC용 단독 HTML: `/workspace/downloads/키네틱_런칭_영상_스튜디오.html` (`file://`에서 열림 · manifest 링크 제거 · 서비스워커 등록 블록 제거 · apple-touch-icon 192px data URI 인라인 · `standalone-file` 메타 · `./`·`./intro.html` 링크는 라이브 주소로 치환)
- 앱 모음 허브: https://hakmin0509.github.io/apps/ — **유틸/게임** 카테고리에 카드 추가(`data-cinetic-web-studio="1"`, 아이콘 `apps/icons/cinetic-web-studio.png`) · DOM 재집계 **전체 50 · 건강/운동 11 · 학습/코칭 6 · 유틸/게임 27 · 사업 6** (내 커밋 직전 49·26 → 같은 시각 커밋된 시네마틱 3D 씬 스튜디오 카드 포함해 재집계) · `sitemap.xml`에 앱·소개 URL 등록
- 프로젝트 작업 폴더: `/workspace/projects/cinetic-web-studio/` · 배포 저장소 폴더: `/workspace/hakmin0509.github.io-repo/cinetic-web-studio/`

## 디자인

- **라이트 모드 고정** — `color-scheme: light`만 선언하고 `@media (prefers-color-scheme: dark)` 규칙은 앱·소개·단독 HTML 어디에도 없음(테스트 S03·S04·T11·B67). (영상 캔버스 안의 Cut 4는 연출상 색을 반전하지만, 앱 UI 프레임·카드·탭·버튼은 전부 라이트 톤.)
- **시각 톤** — 모션 스튜디오 라이트 톤: 배경 `#F7F8FA`, 카드 `#FFFFFF`, 잉크 `#0F172A`, 코발트 블루 `#1D4ED8`(주 행동·활성 탭) + 코랄 `#F43F5E`(브랜드 마크 포인트)·`#BE123C`(위험 텍스트).
- **모바일 1열 우선** — 320~1023px은 완전 1열 + 하단 탭 바(스튜디오·대본·내보내기·가이드, 52px + safe-area), 1024px+는 상단 탭 + 최대 2열(스튜디오: 무대 + 컨트롤, 대본: 편집 + 프로젝트, 내보내기: 녹화 + PNG). 1440/1024/768/390/320px × 4탭 가로 넘침 0(B68·M08), 터치 타깃 44px 이상(B66·M03·M04·M08).
- **타입·접근성** — 본문 16px, 제목 `clamp()` + `text-wrap: balance`, 숫자 `tabular-nums`, 모든 입력 `<label>` 연결(B25), `role=tablist` 탭(좌우 방향키 이동), `aria-live` 상태·토스트, 포커스 링 3px, 텍스트 대비 WCAG AA 통과(4탭 × 데스크톱·모바일, B62~B65·M06), 제목 단계 유지(보이는 h1 1개, B02).
- **모션** — UI 전환은 160ms `cubic-bezier(.23,1,.32,1)`·누름 `scale(.97)`, `prefers-reduced-motion`에서는 자동 재생을 끄고 Cut 1의 1.8초 정지 프레임으로 시작(움직임만 제거). 자동 스크롤·펄스 도트·블링킹 커서 없음.
- **PWA** — `manifest.json`(id `/cinetic-web-studio/`, standalone, `#F7F8FA`), `sw.js`(캐시 `cinetic-web-studio-v1`, 같은 출처만 네트워크 우선·오프라인 폴백), 아이콘 `icon-192.png`·`icon-512.png`·`icon-maskable-512.png`·`icon.svg`(코발트 바탕에 흰 C 궤적 + 코랄 스프링 밑줄·잉크 방울), 상단 `앱 설치` 버튼(`beforeinstallprompt` → 설치 프롬프트, 없으면 브라우저 메뉴 안내 토스트).
- **`impeccable detect --json` 0건** — `index.html` 0 · `intro.html` 0 · 단독 HTML 0 · 허브 0 · 프로젝트 폴더 0 (`assets/test/detect-*.json`).

## 핵심 기능 4가지

### 1. 실시간 키네틱 타이포 런칭 영상 스튜디오 (스튜디오 탭)
- **순수 HTML5 Canvas 2D + Web Audio** — 외부 라이브러리·외부 에셋·외부 음원 0개(라이브 테스트에서 외부 네트워크 요청 0 확인). 캔버스 논리 해상도는 비율에 따라 1080×1920 / 1920×1080 / 1080×1080.
- **5컷 자동 시퀀스 · 12.5초 루프** — 144 BPM(1비트 = 0.41667초) 기준 **30비트 = 12.5초**, 컷 길이 **7·6·6·5·6비트**.
  1. **Cut 1 · 점프 & 잉크 스플래시 (0.0–2.9초)** — 훅 제목이 들어오며 밑줄이 글자 무게로 아래로 휘었다가(사그라짐), 1.0비트에 놓이는 순간 감쇠 스프링 `uOff = sagMax · (−2.1 · e^(−2.3p) · cos(2π·1.05p))`로 위로 튕기고, 글자가 1.5비트 포물선(`−0.15u · 4p(1−p)`)으로 뛰어올랐다 내려와 squash & stretch로 착지합니다. 착지 지점에서 잉크 방울 **54개**(시드 고정, 중력 2.9u/s²)와 스플래시 얼룩 6개·확산 타원, 이후 흘러내리는 방울 4개가 퍼집니다. 서브 문구는 강조 틱과 함께 왼쪽에서 들어옵니다.
  2. **Cut 2 · 대형 숫자 카운트업 (2.9–5.4초)** — 강조 숫자(`3시간`, `15만 원~`, `198,000원`, `1분`, `100%`, `48개 앱` 등)를 숫자·접미사로 파싱해 0부터 `easeOutExpo`로 올라가며 큰 글씨로 찍습니다. 쉼표·1000 이상 자동 `ko-KR` 포맷, 화면 폭에 맞춰 글자 크기 자동 축소, 팔레트 포인트 색 하드 섀도(Obsidian은 생략), 접미사 밑줄 바, 서브 문구.
  3. **Cut 3 · 3단 키워드 카드 (5.4–7.9초)** — 장점 3개가 1.3비트 간격으로 슬라이드 인(체크 배지 `easeOutBack`)되고 글자 뒤로 형광펜 하이라이트가 `easeOutCubic`으로 쓸립니다. 9:16·1:1은 세로 3장(가운데 카드 살짝 어긋남), 16:9는 가로 3열.
  4. **Cut 4 · 궤도 모션 & 색 반전 (7.9–10.0초)** — 원형 와이프로 배경과 글자 색이 뒤집히고, 동심원 궤도 3겹(점선 링 회전)·진행 아크·회전 사각형·궤도 점 3개가 돌며 가운데 마스크에 브랜드 이름과 서브 문구가 놓입니다.
  5. **Cut 5 · 로고 & CTA 엔딩 (10.0–12.5초)** — 다시 원형 와이프로 밝은 바탕이 열리고 브랜드 첫 글자 로고 마크(회전 팝)·잉크 점·브랜드 이름·서브 문구·CTA 알약 버튼(화살표 원)·바닥 서명이 차례로 들어옵니다.
- **잉크 팔레트 4종 (Cinetic v3 오마주)** — `Cobalt`(코발트 블루 `#1D4ED8` + 탠저린 `#FF7A18`) / `Coral`(코랄 레드 `#E11D48` + 바이올렛 `#7C3AED`) / `Lagoon`(터콰이즈 `#0E7490` + 핑크 `#EC4899`) / `Obsidian`(블랙 `#141414` & 크림 `#F4EFE4`). 버튼 한 번으로 글자·밑줄·잉크 방울·카드 강조가 함께 바뀜(4종 캔버스 결과 모두 다름, B13).
- **화면 비율 3종** — `9:16`(릴스·틱톡·쇼츠, 1080×1920) / `16:9`(유튜브·웹, 1920×1080) / `1:1`(인스타 피드, 1080×1080). 비율을 바꾸면 캔버스 크기·`ratio-*` 클래스·글자 래핑·카드 배치·PNG/녹화 해상도 표기가 다시 계산됨(B14·B15).
- **내장 비트 사운드 신디사이저 (Web Audio, ON/OFF)** — 144 BPM 펀크 비트: 킥(사인 160→44Hz + 노이즈 클릭, 스텝 0·6·10) · 스네어(밴드패스 노이즈 + 트라이앵글, 스텝 4·12) · 하이햇(하이패스 7.2kHz, 8분·오픈) · 베이스(톱니+스퀘어 → 로우패스 560→180Hz, 16분 펑크 패턴) · 컷 경계 스타브 코드(스텝 28·52·76·96) · 잉크 착지 펀치(스텝 10·30·53·58·64·76·96·102). 120스텝(16분음표) 스케줄러가 25ms 간격·140ms 룩어헤드로 예약하고, `DynamicsCompressor`를 거쳐 스피커와 `MediaStreamDestination`(녹화 오디오 트랙)으로 나뉩니다. 소리 토글·자동 재생 시 첫 사용자 동작에서 `AudioContext` 활성(B19~B23).
- **재생 컨트롤** — 재생/일시정지·처음부터·소리 토글·시간 표기(`00:01.8 / 00:12.5`)·컷 세그먼트 5개(진행 막대·클릭 이동)·스크럽 슬라이더. 끝에서 자동으로 처음으로 루프(B18).

### 2. 내 브랜드·앱 홍보 프리셋 & 대본 편집 (대본·프리셋 탭)
- **원클릭 실전 프리셋 5종** — 실제 사업·앱 문구를 그대로 탑재(기억 토픽의 사실만 사용):
  1. **순공코치** — “폰 내려놓고, 순공 3시간” · AI 자세 코치 · 순공 타이머 · 숫자 `3시간`
  2. **하우스온 곰팡이 제거** — “베란다 곰팡이, 13년 시공” · 일라이트 코팅 · 하수구 클리닝 · 숫자 `15만 원~` (장점에 15만 원~·25만 원~·5만 원~ 시작가)
  3. **숨이랑 수면 기기** — “코골이·구강호흡, 오늘 밤부터 편한 숨” · 수면 건강 체크기 · 숫자 `198,000원`
  4. **AI 공부 매니저** — “학원·공부방 출결부터 AI 처방까지” · 계획 배분 · 밀림 재조정 · 자동 보고 · 숫자 `1분`
  5. **커스텀 직접 입력** — 브랜드 이름, 훅 제목, 서브 문구, 강조 숫자, 장점 3가지, 마지막 CTA를 직접 입력
- **대본 편집 8개 입력칸** — 브랜드·로고 이름 / 강조 숫자 / 훅 제목(줄바꿈 가능) / 서브 문구 / 장점 1·2·3 / 마지막 CTA. 입력 즉시 상태·「지금 대본」카드·캔버스(현재 컷)·내보내기 코드에 반영되고 `custom` 프리셋으로 전환(B29~B32). 입력값은 `localStorage` `cinetic.settings.v1`에 자동 저장되어 새로고침 후에도 유지(B39).
- **내 대본 프로젝트** — `localStorage` `cinetic.projects.v1`에 이름·대본·팔레트·비율·저장 시각을 저장. 같은 이름이면 덮어쓰기, 목록에서 불러오기(대본·팔레트·비율 복원)/삭제, 빈 상태 안내, 새로고침 유지(B33~B40).
- **JSON 백업·불러오기** — `cinetic-projects-YYYYMMDD-HHmm.json` 내려받기, 파일 선택으로 복원(형식 검증, 깨진 JSON·목록 없는 JSON은 오류 안내 후 기존 목록 유지, B37·B41~B43).

### 3. 영상 녹화(.webm/.mp4) · 스틸컷(.png) · 편집 가능한 코드 (내보내기 탭)
- **1시퀀스 자동 녹화** — `canvas.captureStream(30)` + `MediaRecorder`. 녹화 버튼 한 번으로 0초부터 12.5초까지 컷을 자동 재생하며 녹화하고 끝나면 `.webm`(VP9→VP8)으로 다운로드합니다. 형식 선택에서 MP4를 고르면 브라우저가 지원할 때 `video/mp4;codecs=avc1…`로 저장하고, 지원하지 않으면 WebM으로 자동 저장(안내 문구 표시). 소리가 켜져 있으면 Web Audio 출력 트랙을 `addTrack`으로 함께 담습니다. 진행 막대·"녹화 중 · n / 12.5초" 상태·버튼 잠금·완료 메시지(`저장 완료 · 파일명 (MB)`). 라이브 실측: 12.5초 녹화 → `cinetic-custom-9x16.webm` 3.0MB(로컬 3.05MB, 라이브 3.09MB).
- **PNG 스틸컷** — 현재 멈춘 프레임을 `canvas.toBlob('image/png')`로 원본 해상도 저장(9:16 1080×1920 · 16:9 1920×1080 · 1:1 1080×1080, B44·B45). `5컷 대표 PNG 5장 저장`은 컷 대표 시점(1.8·4.67·8.12·9.57·12.35초)을 차례로 그려 5장을 내려받습니다.
- **편집 가능한 코드** — 지금 대본·팔레트·비율을 **Python 설정 코드**(`brand = "…"`, `hook = "…"`, `benefits = […]`, `ink = "Cobalt"`, `aspect = "9:16"`, `bpm = 144`, `cut_beats = [7, 6, 6, 5, 6]`, `PALETTE = {…}`) 또는 **HTML 임베드 코드**(`<section data-cinetic-web-studio data-ink="…" data-aspect="…" data-bpm="144">` + `data-field` 요소)로 표시. 복사(클립보드 API → 실패 시 textarea+execCommand 폴백)·`.py`/`.html` 파일 저장. 상태가 바뀌면 코드도 즉시 갱신(B46~B50).

### 4. Cinetic v3 원리 & 설치 가이드 (가이드·근거 탭)
- **`Leonxlnx/cinetic` 실제 구조** — 2026-12-26 저장소 확인 기준: MIT 라이선스, 별 13,476·포크 840, Python 3.10+ · FFmpeg(libx264, ffprobe) · numpy · scipy · skia-python · uharfbuzz · opencv-python-headless, 기본 1920×1080 · 60fps, 합성 효과 8가지, tempo.py 페이스 리뷰, 로컬 리스닝 룸, Jump 예제 `ink = "Cobalt"` → `"Coral"`·4초 루프.
- **설치 명령** — `npx skills add Leonxlnx/cinetic --skill cinetic-studio`, Codex CLI(`codex plugin marketplace add Leonxlnx/cinetic` → `codex plugin add cinetic@cinetic`), Claude Code(`/plugin marketplace add Leonxlnx/cinetic` → `/plugin install cinetic@cinetic`), GitHub 저장소 링크.
- **이 앱이 옮긴 5가지 원리** — 스프링 물리와 잉크 스플래시 / 베이스라인 정렬(`measureText`의 `actualBoundingBoxAscent`·`Descent`로 밑줄·강조선 정렬) / 잉크 팔레트 한 줄 교체 / 144 BPM 컷 편집 / 영상과 함께 주는 편집 가능한 코드. 각 원리의 "이 앱에서는" 구현 위치를 함께 적음.
- **차이와 한계(솔직하게)** — 이 앱은 브라우저 Canvas 실시간 미리보기·MediaRecorder 녹화이며, Cinetic Studio의 Skia·FFmpeg 로컬 렌더러·Remotion 키트·60fps 마스터·8가지 합성 효과·tempo.py는 포함하지 않는다고 명시.

## 파일 구성

```
projects/cinetic-web-studio/
  src/part1_head.html      head·CSS 토큰·레이아웃·브레이크포인트(라이트 고정)
  src/part2_body.html      앱바·상단/하단 탭·4개 패널(스튜디오·대본·내보내기·가이드)·토스트
  src/part3_js.html        Canvas 5컷 렌더러·Web Audio 신디사이저·상태/저장·녹화·코드·디버그 API
  build.py                 index.html 조립 + 단독 HTML + --deploy
  index.html               배포 앱(138,161 bytes)
  intro.html               소개 페이지(실제 앱 스크린샷 17장 사용)
  manifest.json / sw.js    PWA(cinetic-web-studio-v1)
  icons/                   icon-192.png·icon-512.png·icon-maskable-512.png·icon.svg
  assets/intro/            소개용 실제 앱 스크린샷(컷 5장·팔레트 4장·비율 3장·탭 화면·모바일)
  assets/live/             라이브 스크린샷(필수 3장 포함)·라이브 녹화 샘플(live-sample.webm)·live-test.log
  assets/test/             Playwright 테스트 스크립트·로그·detect JSON·다운로드 산출물
hakmin0509.github.io-repo/cinetic-web-studio/  배포본(동일 구조)
downloads/키네틱_런칭_영상_스튜디오.html           PC용 단독 HTML(148,169 bytes)
```

- 빌드: `python3 projects/cinetic-web-studio/build.py` (index.html + 단독 HTML)
- 배포: `python3 projects/cinetic-web-studio/build.py --deploy` → `hakmin0509.github.io-repo/cinetic-web-studio/` 복사 → 커밋·푸시
- 아이콘: `assets/test/tmp-cine-icons.py` · 소개 스크린샷: `assets/test/tmp-cine-shots.py` · 허브 카드: `assets/test/tmp-cine-hub-update.py`

## 검수 결과

| 검수 | 스크립트 | 결과 |
|---|---|---|
| 로컬 전수(정적 S01–S23 + 브라우저 B01–B72 + B08b + 모바일 M01–M08) | `assets/test/tmp-cine-local-test.py` → `local-test.log` | **117/117 PASS** |
| 소개 페이지(`intro.html`) | `assets/test/tmp-cine-intro-test.py` → `intro-test.log` | **20/20 PASS** |
| PC 단독 HTML(`file://`) | `assets/test/tmp-cine-standalone-test.py` → `standalone-test.log` | **33/33 PASS** |
| 앱 모음 허브 카드·카운트·sitemap | `assets/test/tmp-cine-hub-test.py` → `hub-test.log` | **23/23 PASS** |
| 라이브(GitHub Pages) HTTP·SW·Playwright·스크린샷 | `assets/test/tmp-cine-live-test.py` → `assets/live/live-test.log` | **52/52 PASS** |
| `impeccable detect --json` | `assets/test/detect-*.json` | index 0 · intro 0 · 단독 0 · 허브 0 · 폴더 0 |

- **로컬 전수가 확인한 것**: 재생/일시정지 아이콘·소리 아이콘 전환(B08b·B20·B21) / 5종 프리셋 전환(훅·숫자·캔버스 변경) / 4종 팔레트 전환(캔버스 결과 4종 모두 다름) / 3종 비율 전환(1080×1920·1920×1080·1080×1080) / 8개 입력칸 수정 → 상태·현재 컷 캔버스·Cut 2·3·5까지 반영 / 프로젝트 저장·같은 이름 덮어쓰기·불러오기·삭제·새로고침 유지 / JSON 백업·복원·깨진 JSON 거부 / PNG 다운로드(9:16·16:9 해상도 실측) / 12.5초 WebM 녹화(파일 크기·EBML 헤더·완료 상태·버튼 잠금) / 코드 복사(클립보드 실제 값 일치)·.py 저장·팔레트에 따른 코드 갱신 / Web Audio `running`·스텝 재생·일시정지 시 정지 / 서비스워커 active·scope / 1440·1024·768·390·320 × 4탭 넘침 0 / 대비 위반 0 / 터치 타깃 44px / 콘솔 에러 0 / 외부 요청 0.
- **라이브가 확인한 것**: 18개 경로 HTTP 200, 라이브 파일 = 저장소 바이트 일치, SW `cinetic-web-studio-v1` active·scope·캐시, 5컷 렌더·팔레트·비율·프리셋·대본 수정·프로젝트 새로고침 유지·삭제, 코드 복사, PNG 1080×1920, 12.5초 WebM(3.09MB) 다운로드, 가이드, 오프라인 재로드(SW 캐시 껍데기), 허브 카드 노출, 소개 페이지 이미지 전부 로드, 모바일 390 넘침 0, 콘솔 에러 0.

## 라이브 스크린샷

- `assets/live/live-desktop-1440.png` — 라이브 스튜디오 탭 1440×900 (Cut 1 · 1.8초 · Cobalt · 9:16)
- `assets/live/live-mobile-390.png` — 라이브 390×844 모바일 스튜디오 탭
- `assets/live/live-intro-1440.png` — 라이브 소개 페이지 1440×900
- 추가: `live-intro-full-1440.png`·`live-intro-390.png`·`live-mobile-script-390.png`·`live-script-1440.png`·`live-export-1440.png`·`live-guide-1440.png`·`live-hub-card-1440.png`·`live-still-cinetic-custom-cut1-9x16.png`·`live-sample.webm`

## 알려진 한계

- MP4 녹화는 브라우저 `MediaRecorder`가 `video/mp4`를 지원할 때만 됩니다(Chromium 계열 일부). 지원하지 않으면 WebM으로 자동 저장하고 상태 문구로 알립니다.
- 녹화는 실시간 12.5초입니다(빨리 감기 없음). 탭이 백그라운드로 가면 `requestAnimationFrame`이 멈춰 녹화가 끊길 수 있으니 녹화 중에는 탭을 열어 두세요.
- `localStorage`는 같은 브라우저·같은 출처에만 남습니다. 다른 기기로 옮길 때는 JSON 백업을 쓰세요.
- 이 웹앱은 Cinetic v3의 원리를 브라우저로 재해석한 것이며, Skia·FFmpeg 로컬 렌더러·60fps 마스터·8가지 합성 효과·tempo.py 페이스 리뷰는 들어 있지 않습니다(가이드 탭에 명시).
