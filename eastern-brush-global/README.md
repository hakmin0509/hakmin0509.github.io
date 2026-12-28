# Eastern Brush Global — 아시아 6개국 거장 화법 스튜디오 v1.0

한국·중국·일본·태국·베트남·인도 6개국, **30가지 거장 화법**으로 사진을 바꾸고 이름 낙관·액자까지 마무리하는 무료 글로벌 웹앱.
영어(EN) 기본 + 브라우저 언어 자동 감지 + 상단 언어 전환(`EN · KO · ZH · JA · TH · VI`) + `?lang=ko` 쿼리 지원.

- 앱(스튜디오): https://hakmin0509.github.io/eastern-brush-global/
- 소개: https://hakmin0509.github.io/eastern-brush-global/intro.html
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (`유틸/게임`, `data-eastern-brush-global="1"`, 전체 60개·유틸 31개로 갱신)
- PC용 단독 HTML: `/workspace/downloads/아시아_거장_화법_스튜디오.html`
- 피클 미니앱에는 넣지 않음(`미니앱 제외` 규칙).

---

## 1. 30가지 화법 엔진 (6개국 × 5)

| 나라(탭 색) | # | id | 이름 | 화풍 | 사진 변환(Canvas 2D) |
|---|---|---|---|---|---|
| **Korea** `#2F6E6A` | 1 | `jeongseon` | Jeong Seon (정선) | 진경산수 · 갈필 묵선 | 한지 바탕 + 청록·황토 담채 + 먹 농담 + 마른 붓 갈필 선 |
| | 2 | `kimhongdo` | Kim Hong-do (김홍도) | 풍속화 · 담채 먹선 | 황토 담채 + 굵기 리듬 먹 캡슐 선 + 색 담채 터치 |
| | 3 | `sinyoonbok` | Shin Yun-bok (신윤복) | 세필 · 오방색 | 오방색 계열 맑은 채색 + 가는 세필 먹 윤곽 |
| | 4 | `jangseungup` | Jang Seung-eop (장승업) | 호방한 발묵 · 파묵 | 큰 먹 번짐(발묵) + 강한 윤곽 붓획 + 먹물 튀김(파묵) |
| | 5 | `minhwa` | Joseon Minhwa (조선 민화) | 민화 · 오방색 | 오방색 평면 색면 + 검은 윤곽 + 상·하단 길상 꽃 테두리 + 금가루 |
| **China** `#9A3324` | 6 | `fankuan` | Fan Kuan (범관) | 웅장한 수묵 · 빗방울 준법 | 고대비 먹 농담 + 수직 빗방울 준법 + 상단 먹 덩어리·하단 안개 띠 |
| | 7 | `zhangzeduan` | Zhang Zeduan (장택단) | 세밀 두루마리 | 세피아 바탕 + 가는 먹선 세밀 묘사 + 가로 종이 결 + 수장 낙관 |
| | 8 | `qibaishi` | Qi Baishi (제백석) | 수묵 + 주홍 | 넉넉한 여백 + 느슨한 수묵 + 주홍 꽃점·잎 터치 + 굵은 먹선 |
| | 9 | `xubeihong` | Xu Beihong (서비홍) | 역동 붓질 | 엣지 흐름을 따르는 길고 가늘어지는 휘몰이 먹선 |
| | 10 | `bluegreen` | Splashed Blue-Green (발채 청록산수) | 청록산수 | 석청·석록·황토·금색 광물 안료 면 + 금선 윤곽 + 금가루 |
| **Japan** `#2C4A7C` | 11 | `hokusai` | Hokusai (호쿠사이) | 우키요에 · 큰 파도 | 평면 목판 색 + 굵은 주판 윤곽 + 아래 1/3 소용돌이 프러시안 블루 파도·갈고리 물보라 + 목판 결 |
| | 12 | `hiroshige` | Hiroshige (히로시게) | 우키요에 · 보카시 비·눈 | 평면 색 + 윤곽 + 하늘 인디고 보카시·지평선 주황 띠 + 비스듬한 빗줄기 |
| | 13 | `taikan` | Yokoyama Taikan (요코야마 다이칸) | 니혼가 · 안개 먹번짐 | 큰 반경 소프트 먹번짐 + 옅은 색 번짐 + 물결치는 안개 띠 |
| | 14 | `neodots` | Neo Infinity Dots | 무한 점 · 그물 화풍 | 흰 바탕 + 색색 물방울 점 + 고리 그물망 + 어두운 곳 동심원 |
| | 15 | `neopop` | Neo Pop Blossoms | 팝 아트 웃는 꽃 | 채도 높은 바탕 + 굵은 검은 윤곽의 웃는 꽃 그리드 |
| **Thailand** `#8A5E0E` | 16 | `tigerink` | Dark Ink Tiger | 거친 검은 먹선 · 호랑이 줄무늬 | 따뜻한 양피지 + 거친 마른 먹선 + 물결치는 호랑이 줄무늬 + 먹물 튀김 |
| | 17 | `silvertemple` | White Silver Temple | 하얀 사원 은빛 모자이크 | 흰 바탕 + 은빛 거울 타일 모자이크(그라우트·광택·반짝임) + 상·하단 은테 |
| | 18 | `lotusimp` | Lotus Impression | 연꽃 인상파 | 파스텔 인상파 터치 + 물빛 + 연잎·연꽃 + 수면 반짝임 |
| | 19 | `templegeo` | Temple Geometric | 사원 색면 분할 | 빨강·금·초록·파랑 삼각 색면 분할 + 금테 + 상·하단 사원 박공 띠 |
| | 20 | `siamese` | Siamese Folk Legend | 전통 설화 삽화 | 짙은 청록 바탕 + 금·불꽃빨강·에메랄드 평면 + 금 윤곽 + 불꽃 문양 + 금테 |
| **Vietnam** `#7A4A2A` | 21 | `phai` | Bui Xuan Phai | 하노이 옛 거리 · 황토와 녹슨 색 | 황토·녹슨 빨강·쪽빛 분필 같은 색면 블록 + 짙은 윤곽 |
| | 22 | `lepho` | Le Pho | 비단 꽃 · 부드러운 파스텔 | 부드러운 파스텔 번짐 + 비단 광택 + 위 두 모서리 꽃가지 |
| | 23 | `maithu` | Mai Trung Thu | 맑은 비단 채색 | 맑은 파스텔 색면 + 아주 가는 갈색 윤곽 + 비단 결 |
| | 24 | `nguyentri` | Nguyen Gia Tri | 금빛 옻칠 · 달걀 껍질 | 짙은 옻칠 바탕 + 금박 조각 + 달걀 껍질 흰 조각 + 바니시 광택 |
| | 25 | `tongocvan` | To Ngoc Van | 밝은 유화 | 밝고 vivid한 유화 터치(임파스토) + 왼쪽 위 햇살 글로우 |
| **India** `#B4491F` | 26 | `ravivarma` | Raja Ravi Varma | 신화 유화 · 극적인 빛 | 어두운 갈색 바탕 + 따뜻한 명암 대비 + 금·보석 하이라이트 + 비네트 |
| | 27 | `shergil` | Amrita Sher-Gil | 진한 채색 면 | 흙빛 빨강·황토·파랑·올리브 평면 + 무거운 어두운 윤곽 + 캔버스 결 |
| | 28 | `boldgallop` | Bold Line Gallop | 굵고 역동적인 선 | 연한 바탕 + 흐름을 따르는 큰 검은 붓 호(가늘어지는 캡슐) + 붉은 강조 |
| | 29 | `jaminiroy` | Jamini Roy | 민화 굵은 윤곽 · 템페라 | 황토 바탕 + 평면 템페라 색 + 매우 굵은 검은 윤곽 + 민화 테두리 |
| | 30 | `diagonal` | Diagonal Modern | 대각선 색면 분할 | 대각선 7개 띠의 사진 평균색 vivid 색면 + 흰/검 하드에지 경계선 |

- 저작권·상표권 안전: 생존·현대 작가는 실명을 쓰지 않고 스타일명(`Neo Infinity Dots`, `Neo Pop Blossoms`, `Dark Ink Tiger`, `White Silver Temple`, `Lotus Impression`, `Temple Geometric`, `Siamese Folk Legend`, `Bold Line Gallop`, `Diagonal Modern`)으로 표기. 고인(정선·김홍도·신윤복·장승업·범관·장택단·제백석·서비홍·호쿠사이·히로시게·요코야마 다이칸·부이 쑤언 파이·레 포·마이 쭝 투·응우옌 자 찌·또 응옥 반·라자 라비 바르마·암리타 셰르길·자미니 로이)은 이름과 화풍 설명만 사용.
- 변환 원리: 스트로크 기반 렌더링(Hertzmann 2003) — 1200×1200 정사각 크롭 → 6단계 밉맵(1200·600·300·150·75·38) → 색·밝기·Sobel 엣지(방향/강도) 샘플링 → 화풍별 규칙으로 굵은 붓질부터 다시 그림. 100% 브라우저 로컬 Canvas, API 키·외부 요청 0, 변환 1회 60~180ms.

### 사진 변환 흐름
- 큰 3단계 버튼: `1. Photo` → `2. Asian Style` → `3. Seal & Frame`(모바일 첫 화면 상단 3열, 데스크톱 상단 바).
- `Photo`: `Take Photo`(`capture="environment"`) / `Choose Photo`(파일·드래그&드롭) · 잘못된 파일 안내 · 미리보기 · 변환 강도 1~5(`1 Very bold` ~ `5 Very fine`) · 대상 화법 표시.
- 변환 후 사진을 유지해 **화법을 바꾸면 자동으로 다시 변환**(변환 중 연속 클릭은 마지막 클릭이 이김 — `pendingConvert` 큐). 변환은 실행취소 한 번으로 되돌아가고 그 위에 붓으로 덧칠 가능.

### 직접 덧칠·도구
- 변환 위에 포인터(마우스·터치·펜)로 덧칠. 화풍 시그니처 5색 팔레트 + 직접 색 고르기, 붓 크기(4~84), 붓 밀도(1~5, 갈필 스트리크), 지우개(destination-out → 종이 노출), 실행취소 30동작 이상(`Ctrl/⌘+Z`), 전체 지우기(되돌리기 가능).

### 낙관·액자 3종
- `Seal & Frame` 모달: 이름(최대 6자, 한글·한자·가나·태국어·라틴 모두) → 우측 하단 전통 붉은 인장 낙관. `Add seal & signature` 토글.
- 액자: **Wood Frame**(원목 결+금 내선+종이 매트) / **Silk Scroll**(비단 장황+나무 축) / **Gallery Frame**(검은 얇은 프레임+넓은 매트). 화풍별 기본 액자(한국·중국·베트남=Silk Scroll, 일본·태국·인도=Wood/Gallery).
- 미리보기 그대로 **1600×1600 PNG 저장**, 공유(Web Share → 클립보드 → PNG 저장 폴백). 액자 제목은 현재 언어의 화풍 이름(`Hokusai style` / `호쿠사이 화법` 등).

### 3탭
- **Studio** — 위 전체 기능.
- **Gallery** — `localStorage`(`ebg.gallery.v1`) 최대 20점. 카드마다 `Continue`(이어 그리기)·`PNG`(960 PNG)·`Delete`(두 번 눌러 확인). 공간 부족 시 오래된 것부터 정리.
- **Guide & Sources** — 6개국 30화풍 해설(6개 언어) + 변환 원리 + 팁 + 오픈소스 4곳(`PKU-IMRE/ChipGAN`, `junyanz/pytorch-CycleGAN-and-pix2pix`, `jcjohnson/neural-style`, `bryandlee/animegan2-pytorch`) + 논문 4편:
  - ChipGAN (He et al., ACM MM 2018) — DOI 10.1145/3240508.3240655
  - SRAGAN (Gao & Zhang, Pattern Recognition 2025) — DOI 10.1016/j.patcog.2025.111344 · arXiv:2404.15743
  - Hertzmann (2003) A Survey of Stroke-Based Rendering — DOI 10.1109/MCG.2003.1210867
  - Seo, Park & Yoon (2009) — DOI 10.2312/COMPAESTH/COMPAESTH09/009-016

### 다국어 (6)
- `EN`(기본) · `KO` · `ZH` · `JA` · `TH` · `VI`. UI 문구 약 140키 + 화풍 이름·태그·설명 30×3필드를 6개 언어로 번역.
- 우선순위: `?lang=xx` 쿼리 → 저장된 선택(`ebg.lang.v1`) → `navigator.languages` 자동 감지(ko/zh/ja/th/vi/en, 그 외 EN) → EN.
- 전환 시 `<html lang>`, `document.title`, 메타 description, 나라 이름, 화풍 목록·해설, 가이드, 갤러리, 모달, 액자 이미지 제목까지 즉시 갱신.

---

## 2. 디자인 · 접근성
- `work/design-skills/DESIGN_GUIDE.md` 준수: **라이트 모드 고정**, 320~1440px 가로 넘침 0, 터치 타깃 44px 이상, 버튼 `:active scale(.97)` 160ms, 모달 250ms, 축소모션 대체, 키보드 포커스 링, `role=tab`/`aria-pressed`/`aria-live`, 모달 Esc·포커스 트랩·포커스 복귀.
- 토큰: 바탕 셀라돈빛 한지 `#F1F3EF`, 표면 `#FFFFFF`, 잉크 `#161A17`, 강조 청록 `#1E5B4F` 1색(채운 강조 버튼은 화면당 1개: 「Photo → Asian style」). 낙관 붉은색 `#B3362A`는 작품 위 재료로만. 나라 탭 6색(`#2F6E6A`·`#9A3324`·`#2C4A7C`·`#8A5E0E`·`#7A4A2A`·`#B4491F`)으로 국가별 구분.
- 모바일: 1열 + 하단 고정 탭 바(Studio·Gallery·Guide), `display: contents`로 축소된 스타일 패널을 풀어 `h1 → 나라 탭 → 화법 칩(가로 스크롤) → 무대(캔버스) → 화풍 해설 → 도구` 순서. 980px 이상: 데스크톱 상단 탭 + 사이드바(나라·화법·해설) + 무대 + 조작 패널.
- 애드센스: `<meta name="google-adsense-account" content="ca-pub-8297080251593582">` + `adsbygoogle.js?client=ca-pub-8297080251593582` 를 index.html·intro.html 에 포함.
- **impeccable detect 4.13.20**: 로컬 index 10개 상태(1440 스튜디오·사진 모달·변환 후·액자 모달·갤러리 빈/1점·가이드, 390 스튜디오·사진 모달·가이드) → **0건**, intro(1440·390) → **0건**.

## 3. PWA · 배포 · 파일 구조
- `manifest.json`(standalone, 아이콘 192/512/maskable), `sw.js`(동일 출처 GET 네트워크 우선, 캐시 `eastern-brush-global-v1`).
- `build.py`: `src/part1_head + part2_body + part3a_ui_i18n + part3b_style_i18n + part4_core + part5_sbr + part6_ui → index.html`, PC용 단독 HTML 생성(manifest·canonical 제거, apple-touch-icon data URI 인라인, `standalone-file` 메타, 서비스워커 등록 제거, 상대 링크를 라이브 주소로 치환), `--deploy` 시 `hakmin0509.github.io-repo/eastern-brush-global/`로 복사(icons·assets/intro·assets/live).
```
projects/eastern-brush-global/
  src/part1_head.html         메타·CSS 토큰·레이아웃·컴포넌트
  src/part2_body.html         마크업(영어 기본 + data-i18n 키)
  src/part3a_ui_i18n.html     I18N UI 문구 6개 언어
  src/part3b_style_i18n.html  STYLE_I18N 30화풍 이름·태그·설명 6개 언어
  src/part4_core.html         색 유틸·30화풍 정의·종이 질감·붓
  src/part5_sbr.html          사진 → 30화풍 변환기 + 엣지/밉맵
  src/part6_ui.html           액자 3종·낙관·언어 전환·상태·갤러리·모달·탭·초기화
  build.py  manifest.json  sw.js  intro.html  README.md  icons/
  index.html (빌드 산출물)
  assets/intro/   shot-hero-1440 · shot-studio-1440 · shot-mobile-390 · styles-30 · photo-before · conv-<12종> · frame-wood/scroll/gallery (jpg)
  assets/live/    live-desktop-1440.png · live-mobile-390.png · live-intro-1440.png (+ live-frame-download.png · live-hub-util-1280.png)
  assets/test/    로컬 검증 스크린샷·30종 변환 PNG·콘택트 시트 (배포 제외)
```

## 4. 검증
- **로컬 전수 검사**(`tmp-ebg-local-test.py`, Playwright Chromium): **126/126 통과**
  - 데스크톱 1440: 콘솔 에러 0 · 4xx 0 · 애드센스 메타·스크립트 · 기본 EN·단일 h1 · 나라 탭 6 · 기본 한국 5화법 · 3단계 라벨 · 캔버스 1200 · 1440 넘침 0 · **모든 버튼 44px 이상** · 언어 6종 전환(언어별 `lang`·화법명·나라명·넘침 0) · `?lang=ko` · 브라우저 `ko-KR` 자동 감지 · 미지원 로케일 EN 폴백 · 나라 탭으로 30화법 수집 · 사진 모달(잘못된 파일 안내 → 미리보기 → 변환→모달 닫힘) · **30화법 전부 변환(각 비어 있지 않음·30개 해시 모두 다름)** · 연속 클릭 큐(마지막 화법이 이김) · 변환 위 덧칠 → 실행취소 → Ctrl+Z → 지우개(투명 픽셀 2,000+) → 되돌리기 → 전체 지우기·힌트 → 되돌리기 · **PNG 1600×1600 다운로드** · 공유 폴백 · 액자 모달 3종 시각 차이·이름 낙관 변화·사인 토글·**액자 PNG 1600×1600** · 갤러리 저장/새로고침 유지/PNG 960/이어 그리기/두 번 눌러 삭제/빈 상태 · 가이드 30항목·논문 4편 DOI·오픈소스 4곳 링크 · 1024/768/390/320 스튜디오·가이드 넘침 0.
  - 모바일 390: 3단계 버튼 첫 화면(상단 123px, 높이 88px, 3열) · 캔버스 362px 정사각 · 하단 탭 바 고정 · 넘침 0 · 44px 타깃 · 사진→변환→호쿠사이 · 위에 그리기 · 액자 모달 화면 안에 맞음 · 가이드 탭 · 320 넘침 0 · 콘솔 에러 0.
  - **PC 단독 HTML(file://)**: `standalone-file` 메타·manifest 없음·apple-touch-icon data URI·intro 링크 절대 주소 · 로드 에러 0 · 사진 변환 · 한국어 전환 · PNG 1600 다운로드.
- **소개 페이지 검사**(`tmp-ebg-intro-test.py`): 1440/1024/768/390/320 넘침 0, 이미지 16개 전부 로드(깨진 이미지 0), 6개국 30화풍, 갤러리 9컷·액자 3컷, h1 1개·2줄 이내, 콘솔 에러 0 → **26/26 통과**, intro detect 0.
- **impeccable detect**: 로컬 index 10개 상태 + intro 2개 상태 → **0건**.
- **라이브 검증**(배포 후 `tmp-ebg-live-test.py`): **38/38 통과** — 라이브 index·intro·manifest·sw·icon·hero/styles-30/frame 이미지·허브 카드·허브 카운트(60개/유틸 31)·sitemap·허브 아이콘 200, 라이브에서 EN 기본·6개국 탭·3단계·사진→변환(정선→호쿠사이→히로시게→호쿠사이, 해시 동일성 확인)·덧칠/되돌리기·액자 3종+낙관+1600 PNG 다운로드·갤러리 저장·KO 전환·가이드 30항목/논문 4편·에러 0, 모바일 390(태국 화법 변환·넘침 0·하단 탭 바), 소개 페이지 이미지 전부 로드, 허브 유틸 필터에서 카드 노출(31개). 스크린샷: `assets/live/live-desktop-1440.png`, `live-mobile-390.png`, `live-intro-1440.png`(+`live-frame-download.png`, `live-hub-util-1280.png`).

## 5. 변경 이력
- **v1.0 (2026-12-28)** 최초 배포. 6개국 30화법(한·중·일·태·베·인 각 5), 사진→화법 자동 변환 30종, 변환 위 덧칠·지우개·실행취소, 이름 낙관 + Wood Frame·Silk Scroll·Gallery Frame, 고화질 1600 PNG·공유, 내 갤러리(20점), 가이드·근거(오픈소스 4·논문 4), 6개 언어(EN 기본·자동 감지·`?lang=`), PWA, 소개 페이지, 허브 60개·sitemap 갱신, PC 단독 HTML.
