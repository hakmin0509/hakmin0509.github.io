# 👓 내 얼굴형 안경 찾기 · 주변 안경점 (Eyewear Fit)

정면 사진 한 장으로 얼굴형 6가지와 동공간거리(PD)·적정 안경테 폭을 재고, 6종 안경테를 얼굴에 씌워 보는 무료 앱(PWA, 라이트 모드 고정, 모바일 1열 우선). 가까운 안경점을 OpenStreetMap에서 실시간으로 찾아 네이버 지도·카카오맵 길찾기로 연결합니다.

- 앱: https://hakmin0509.github.io/eyewear-fit/
- 소개: https://hakmin0509.github.io/eyewear-fit/intro.html
- PC 단독 HTML: `downloads/내얼굴형_안경찾기_안경점.html`
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (`data-eyewear-fit="1"`, 유틸/게임, 배포 시점 전체 64개)
- 피클 미니앱에는 등록하지 않음. 분석 결과·설정·저장한 안경점·최근 검색은 `localStorage`(`eyewear-fit.v1`)에만 저장하며, **사진은 저장하지도 전송하지도 않음**.

## 기능

1. **얼굴형 분석** — 사진 올리기 / 카메라 촬영(`getUserMedia`, 권한 거부·실패 상태 안내) / 예시 얼굴 3종(계란형·둥근형·각진형, Canvas 인물화) 중 하나로 시작.
   - **정밀 측정(MediaPipe FaceLandmarker)** — 478개 랜드마크(홍채 468·473 포함)로 광대(234–454)·이마(54–284)·턱선(172–397)·얼굴 길이(10–152)·PD를 계산. 모델은 필요할 때만 CDN에서 받고 사진은 어디에도 보내지 않음.
   - **안전 폴백** — 오프라인·CDN 차단·얼굴 미검출 시 ① 내장 간이 픽셀 분석(피부 마스크 분리 → 행별 너비 프로필 → 목 골(最小)로 턱 찾기 → 어두운 눈동자 무게중심) ② 그래도 못 찾으면 수동 비율 기본값 + `비율 직접 조절` 패널 자동 열림.
   - **결과** — 6가지 얼굴형(계란형·둥근형·각진형·하트형·다이아몬드형·긴 얼굴형) 일치도 순위 막대, 얼굴 세로/가로 비, 이마:광대:턱 비, PD(mm), 적정 안경테 전체 폭(mm), 추정 얼굴 폭(mm), 추천 렌즈 폭(mm), 측정 방법 안내.
   - **비율 직접 조절** — 이마 너비·턱선 너비·얼굴 세로/가로·기준 PD(mm) 슬라이더로 즉시 재계산, `측정값으로 되돌리기`.
   - **측정점 표시** — 이마·광대·턱 수평선, 얼굴 세로선, PD 선 오버레이.
2. **가상 피팅(Canvas)** — 보스턴·웰링턴·라운드·스퀘어·캣아이·하금테 6종 + 색상 4종(토터스·블랙·골드·버건디) + 크기(75~130%)·높이(-25~+25)·기울기(-12°~+12°) 미세 조절, 추천 TOP 3(점수·이유), 스타일별 추천 이유·착용 팁, **2배 해상도(1440×1800) PNG 저장**.
3. **주변 안경점** — 내 위치(GPS) 또는 주요 지역 10곳(군포·산본, 수원 인계, 안양 범계, 강남·신사, 홍대·합정, 잠실, 인천 부평, 대전 둔산, 대구 동성로, 부산 서면), 반경 1·2·5km(기본 5km). OpenStreetMap Overpass API(2개 엔드포인트 자동 재시도, 16초 타임아웃, 최근 결과 캐시)로 `shop=optician`·`healthcare=optometrist`를 거리순 검색 → 매장마다 네이버 지도 검색·카카오맵 길찾기 링크, 저장(북마크). 미검색·오프라인 시 **주요 안경 체인 8곳 공식 홈페이지 안내 폴백**(출처: 한국안경신문 2026 전국 안경 프랜차이즈 운영 현황).
4. **근거·논문** — 개인정보 처리 원칙, 계산식, GitHub 오픈소스 2곳, 논문 3편(DOI 링크), 한계 안내.
5. **광고 자리** — 분석 결과 맨 아래 얇은 AdSense 슬롯 1곳(`ca-pub-8297080251593582` 메타 + `ins.adsbygoogle` 구조, 외부 스크립트 자동 요청 없음). 사진 분석·가상 피팅 화면에는 광고 없음.
6. **PWA** — `manifest.webmanifest`, 서비스워커(`sw.js`, 같은 출처 네트워크 우선·오프라인 캐시), 아이콘 180/192/512/maskable.

## 계산식 (앱 로직과 동일)

- 측정 비율: `이마 비 = 이마 너비 ÷ 광대 너비`, `턱 비 = 턱선 너비 ÷ 광대 너비`, `세로/가로 = (이마 끝→턱 끝) ÷ 광대 너비`, `PD 비율 = 두 눈동자 중심 거리 ÷ 광대 너비`.
- 얼굴형 분류: 6개 프로필(계란형 0.86/0.77/1.30 · 둥근형 0.92/0.86/1.14 · 각진형 0.94/0.92/1.22 · 하트형 0.95/0.66/1.28 · 다이아몬드형 0.78/0.70/1.30 · 긴 얼굴형 0.86/0.80/1.52)과의 가중 정규분포 유사도 `exp(-0.5·Σ((x−t)/σ)²)`, σ = 0.07 / 0.06 / 0.09 → 합 100%로 정규화.
- PD·안경테 폭: `얼굴 폭(mm) = 기준 PD(기본 63mm) ÷ PD 비율`, `적정 테 폭 = 얼굴 폭 − 4mm ~ + 6mm`, `추천 렌즈 폭 = (테 폭 − 28mm) ÷ 2`(브리지 18mm + 힌지 12mm).
- 안경테 추천: 얼굴형 × 안경테 기본 궁합표 + 비율 보정(세로/가로 <1.22 → 스퀘어 +4·라운드 −4·웰링턴 +2, >1.52 → 웰링턴 +4·스퀘어 +2·캣아이 −2·라운드 −2, 턱 비 >0.89 → 라운드·보스턴 +4·스퀘어 −4, 이마−턱 >0.19 → 캣아이 −5·하금테 −2·라운드·보스턴 +2, 이마 <0.83 & 턱 <0.77 → 캣아이·하금테 +3·라운드 −3), 40~98점 클램프 후 정렬.
- 간이 픽셀 분석 보정(공개 테스트 인물 사진 1장에서 MediaPipe 결과와 비교해 스케일 맞춤): 이마 ×0.93 · 턱 ×0.85 · 세로 ×1.02 · PD ×0.85.

## 참고 근거

- GitHub `Nael-Niel/Facefit` — MediaPipe 랜드마크로 브라우저에서 6가지 얼굴형 분류 + 안경 Canvas 가상 피팅 구조
- GitHub `ElevenSpectacles/virtual-try-on` (MIT) — 홍채 기준 동공간거리(PD)·안경테 폭(mm) 적합도 판정
- Rasane et al. (2025), DOI `10.1109/apcit65661.2025.11410736` — 14개 핵심 랜드마크·5대 비율 초경량 얼굴형 분류(91.7%)
- Marinescu (2021), DOI `10.24193/subbi.2021.2.05` — 상안·중안·하관 비율(RTop, RBot, fAR) 정밀 계산
- Zafar & Popa (2016), DOI `10.20380/gi2016.23` — 얼굴 기하학과 안경테 기하학 궁합 점수화, 추천 TOP 3·착용 팁
- 주변 안경점: OpenStreetMap Overpass API (`shop=optician`, `healthcare=optometrist`). 체인 폴백 주소 출처: 한국안경신문 「2026 전국 안경 프랜차이즈 운영 현황」(2026-01-08)

## 파일

- `src/part1_head.html` — head + CSS (라이트 고정, 다크 미디어쿼리 없음)
- `src/part2_body.html` — 마크업 (얼굴형 분석·가상 피팅·주변 안경점·근거·논문 4탭)
- `src/part3_js.html` — 분석 엔진(MediaPipe + 간이 픽셀 + 수동), 예시 얼굴 Canvas, 안경테 Canvas, 추천, Overpass 검색, 저장·복원
- `build.py` — index.html + standalone + `--deploy` 시 `hakmin0509.github.io-repo/eyewear-fit/` 복사
- `intro.html`, `manifest.webmanifest`, `sw.js`, `icons/*`, `assets/intro/*`, `assets/live/*`, `assets/test/*`
- `tests/test_local.py`, `tests/test_standalone.py`, `tests/test_intro.py`, `tests/test_hub.py`, `tests/test_live.py`
- `tools/make_icons.py`, `tools/capture_intro.py`, `tools/update_hub.py`
- `docs/app-list-entry.md` — `memory/topics/app-hub/docs/app-list.md` 반영용 항목

## 검증 결과 (2026-12-28, 마지막 실행 로그 기준)

- `impeccable detect --json index.html` → 0건 · `intro.html` → 0건 · standalone HTML → 0건
- 로컬 Playwright `tests/test_local.py` → **114/114 통과** (예시 얼굴 3종 → 계란형 70%·둥근형·각진형, 수동 슬라이더 → 하트형·긴 얼굴형·PD 66mm→얼굴 폭 150mm·되돌리기, 가상 피팅 TOP 3·6종 선택·4색·크기/높이/기울기·PNG 다운로드(약 600KB)·초기화, 주변 안경점: 군포·산본 5km 5곳 실시간·강남 13곳·반경 1km·부산 0곳 폴백 체인 8곳·내 위치 GPS·북마크 저장/삭제, 근거 탭 GitHub 2·DOI 3, 새로고침 복원, 얼굴 지우기, 사진 업로드 MediaPipe 측정(계란형·PD 63mm)·측정점 오버레이, 가짜 카메라 촬영 흐름, MediaPipe 차단 폴백(간이 분석 계란형·배경 겹침 사진 → 수동 폴백+조절 패널 열림), 1440/390/320 전 탭 가로 넘침 0, 콘솔 오류 0)
- 단독 HTML `tests/test_standalone.py` → **24/24 통과** (`file://`, manifest·SW·소개 링크 제거 확인, 예시 분석·수동 조절·PNG 저장·Overpass 검색 5곳·근거 탭·사진 분석, 1440/390 넘침 0, 콘솔 오류 0)
- 소개 페이지 `tests/test_intro.py` → **23/23 통과** (1440/768/390/320 넘침 0, 이미지 로드·alt, h1 2줄 이하, 섹션 8개, 안경테 6·TOP3 3·근거 5, 내부 앵커 유효, 콘솔 오류 0)
- 허브 `tests/test_hub.py` → **28/28 통과** (카드 `data-eyewear-fit="1"`, 전체 64·유틸 33 칩 일치, 필터, 아이콘 로드, sitemap 2개 URL·유효 XML)
- 라이브 `tests/test_live.py` → **59/59 통과** — https://hakmin0509.github.io/eyewear-fit/ (HTTP 200: 앱·소개·매니페스트·SW·아이콘·허브·sitemap, 예시 3종·수동 조절·TOP 3·6종·PNG 다운로드·실시간 안경점 5곳·내 위치 2곳·근거 탭·사진 MediaPipe 분석·서비스워커 활성·1440/390 전 탭 넘침 0·콘솔 오류 0, 소개 페이지·허브 카드 아이콘)
- 라이브 캡처(`assets/live/`):
  - `live-desktop-1440.png` — 데스크톱 1440 얼굴형 분석 결과
  - `live-mobile-390.png`, `live-mobile-390-result.png` — 모바일 390 분석 화면·결과
  - `live-fit-390.png`, `live-fit-390-controls.png`, `live-fit-desktop-1440.png` — 가상 피팅(모바일·데스크톱)
  - `live-shops-1440.png`, `live-shops-390.png` — 주변 안경점(군포·산본 5km 실시간 5곳)
  - `live-photo-stage.png` — 실제 인물 사진 MediaPipe 분석 화면
  - `live-intro-1440.png`, `live-intro-390.png` — 소개 페이지
  - `live-hub-card.png` — 앱 모음 허브 카드
