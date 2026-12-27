# 채광·단열·환기 현장 진단 스튜디오 (Sun & Air Check)

건물 안팎의 온도·햇빛(남향/북향)·지형·환기를 현장에서 한 화면으로 진단하는 무료 웹앱(PWA). 방위·폰 나침반·NOAA 태양 위치·앞동 가림으로 동지 일조권(연속 2시간·1.8H)을 계산하고, 실내외 온습도로 절대습도·이슬점·온도계수 fRsi·결로와 곰팡이의 주원인(BMI)을 판정합니다. 17개 현장 체크리스트와 A~D 종합 등급, 고객용 요약 리포트, 현장 기록 저장·JSON 백업까지 제공합니다.

- 라이브: https://hakmin0509.github.io/sun-air-check/ · 소개: https://hakmin0509.github.io/sun-air-check/intro.html
- PC 단독 파일: `downloads/채광_단열_환기_현장_진단_스튜디오.html` (`file://` 동작, manifest 링크 제거·SW 등록 제거·apple-touch-icon data URI 인라인·`standalone-file` 메타)
- 허브: `/apps/` **사업** 카테고리 (커밋 시점 DOM 재집계 전체 54 · 건강/운동 11 · 학습/코칭 7 · 유틸/게임 28 · 사업 8)
- 커밋: `83c9a50` (hakmin0509.github.io-repo main, 앱·허브·sitemap·README) + 라이브 검수·README 커밋
- 피클 미니앱은 만들지 않음(웹앱·PWA만). 외부 라이브러리 0개.

## 파일
- `src/head.html`(헤드·CSS) + `src/body.html`(4탭 본문·탭바·다이얼로그) + `src/app.js`(계산·Canvas·저장) → `build.py`가 `index.html`로 합치고 PC 단독 HTML·배포본을 생성
- `index.html` — 앱 본체(단일 파일, 외부 의존 없음). localStorage에 입력값·현장 기록 저장, PWA 등록(http/https에서만)
- `intro.html` — 소개 페이지(실제 앱 스크린샷 7장, 질문 3개, 기능 3섹션, 예시 리포트, 논문 6편·오픈소스 7곳, 사용 순서, 설치 벤토, 폰 화면, FAQ 5개)
- `manifest.json`, `sw.js`(cache `sun-air-check-v1`), `icons/icon-192.png·icon-512.png·icon-maskable-512.png·icon.svg`
- `assets/intro/shot-*.png` — 소개 페이지용 실사용 화면 캡처(1440 데스크톱 5장, 390 모바일 4장)
- `assets/test/*`, `assets/live/*` — 검수 캡처(로컬/라이브)
- `build.py`, `make-icons.py` — 빌드·아이콘 생성 스크립트

## 탭 구성 (4탭, 모바일 하단 탭 바 · 데스크톱 1024px+ 상단 탭 + 최대 2열)
1. **일조·향** — 방위각 슬라이더(0~360°)·숫자 입력·프리셋 8개·폰 나침반(`DeviceOrientationEvent`, `webkitCompassHeading`, iOS `requestPermission`), 남향권(방위 145°~210° = 동남 35°~서남 30°), 지역 프리셋(군포·서울·수원·부산·제주·현재 위치·직접 입력), 날짜(동지·춘분·하지·추분·직접), 시각 슬라이더·일출/정오/일몰 이동, NOAA 태양 고도·방위·일출·일몰·남중 고도·주요 시각 표·하늘 돔 Canvas, 앞동 가림 일조권 시뮬레이터(내 층수·층고·앞동 층수/높이(m)·동간 거리 → 단면도 Canvas·그늘 높이·햇빛 드는 층·연속 2시간 일조·1.8H 판정)
2. **온도·환기** — 계절 빠른 입력 4종(겨울 난방·장마철·여름 한낮·환절기), 실내외 온·습도, 표면 온도 직접 입력 또는 단열 프리셋(fRsi 0.85·0.78·0.70·0.55·0.40), 절대습도 비교 막대, 환기 판정(열면 건조/닫기/변화 없음)과 추천 환기 시간, 이슬점·표면 여유·표면 결로·fRsi 등급·표면 상대습도(aw 80% 이상 곰팡이 위험), BMI 원인 분리(단열·열교 / 난방·실내 습기 / 환기 부족, 0~6점)와 주원인·조치
3. **현장 진단** — 지금 진단 요약 4칩, 17개 체크리스트(맞통풍·개구부 4 / 세대 위치 4 / 주변 지형·환경 5 / 결로·곰팡이 흔적 4, 위험 가중치 합 103점), 자동 감점(최대 30점), A~D 등급(85·65·45점 경계), 현장명·방문일·메모, 현장 기록 저장(최대 30건)·불러오기·리포트 복사·삭제, 고객용 요약 리포트 텍스트, 하우스온 상담·가격 안내
4. **근거·가이드** — 계산 공식 7개, 논문 6편(DOI·링크), 오픈소스 7곳, 현장 사용 순서 4단계, FAQ 5개, JSON 내보내기/불러오기/전체 초기화, 개인정보와 한계

## 계산 요약
- **태양 위치(NOAA 근사식)**: 적위·균시차를 연중일로 계산, 진태양시 시각각 H로 고도 `90° − acos(sinφ·sinδ + cosφ·cosδ·cosH)`, 방위 `atan2(sinH, cosH·sinφ − tanδ·cosφ) + 180°`. 일출·일몰은 고도 −0.833° 교차를 1분 간격 탐색. KST(UTC+9) 기준.
- **남향권**: 방위 145°~210°(동남 35°~서남 30°)는 정남과 같은 일조 조건(허윤경·이성호 2001).
- **앞동 가림**: 창 중심 높이 `(내 층수−0.5)·층고`, 그늘 높이 `h_s = H_f − D·tan(고도)/cos(Δ방위)`. 09:00~15:00을 1분 간격으로 훑어 가장 긴 연속 일조 시간을 계산(동지는 `YYYY-12-21` 고정). 1.8H 인동거리 `D ≥ 1.8·H_f`. DOM에서 고른 날짜·위치·방위로 단면도와 햇빛 드는 층을 갱신.
- **습도(Magnus-Tetens)**: `e_s(T)=6.112·exp(17.62T/(243.12+T)) hPa`, `AH=216.7·(RH/100)·e_s(T)/(273.15+T) g/m³`, 이슬점 `T_d = 243.12·α/(17.62−α)`. 절대습도 차 +0.5 g/m³ 초과면 열 때 건조, −0.5 미만이면 습해짐, 사이는 변화 없음. 추천 시간 `t½ = ln2/ACH×60분`(맞통풍 ACH 3.0 ≈ 14분, 한쪽 창 ACH 1.5 ≈ 28분 가정).
- **결로·온도계수**: `fRsi=(Tsi−Te)/(Ti−Te)`(소수 4자리 반올림), 0.70 이상 양호·0.70 미만 취약, 0.80 이상 매우 양호. 표면 상대습도 `aw = e_i/e_s(Tsi)×100%`, 80% 이상 곰팡이 위험. 프리셋 모드면 `Tsi = Te + f·(Ti−Te)`.
- **BMI 원인 분리(López-Arce 2020 단순화)**: BMI-E(fRsi·aw·결로), BMI-H(실내 온도·상대습도), BMI-V(수증기압 차 VPE, 0.6~0.9 kPa 임계 참고)를 0~6점으로 비교, 최댓값 원인을 주원인으로 표시(동점이면 복합 원인).
- **종합 등급**: `100 − 체크리스트 위험 − min(30, 자동 감점)`. 자동 감점 = 연속 2시간 미달 10 · 1.8H 미달 5 · 북향계 5 · fRsi 0.70 미만 10(0.60 미만 15) · 표면 결로 10 · aw 80% 이상 6 · 환기 부족 우세 4 · 단열·열교 우세 4. A 85~ · B 65~ · C 45~ · D 44 이하.

## 근거 (논문 6편 · 오픈소스 7곳 · ISO)
1. 김호정, 김진수 (2018) Sustainability 10(9), 3154, DOI 10.3390/su10093154 — 동지 09~15시 연속 2시간 일조, 정남 배치 남북 1.8H
2. 허윤경, 이성호 (2001) 국토계획 36(5), 139~147 — 동남 35°~서남 30° 남향권, 평행 배치 1.8D/H
3. 최재솔, 김의종, 윤성훈 (2021) 한국태양에너지학회 논문집 41(2), 39~49 — CFD, 2열 배치가 4열보다 자연환기 유리
4. 황하진, 김종엽, 이종성 (2011) LHI Journal 2(3), 269~276, DOI 10.5804/lhij.2011.2.3.269 — 189세대 실측, 측세대 약 1°C 낮음, 저외기온 표면결로
5. 송승영 외 (2012) 대한건축학회논문집 계획계 28(11), 383~392 · ISO 13788:2012 — 최소 온도계수 fRsi 0.7, 표면 상대습도 80%
6. López-Arce et al. (2020) Building Simulation 13, 999~1008, DOI 10.1007/s12273-020-0680-8 — Building Moisture Index(BMI-E·H·V, VPE)
- 오픈소스(구조·아이디어만 참고, 코드 미사용): Siddhesh3586/sunpath-solar, mc96107/sunNshadow, matijarma/suncalc.app(MIT), ctcpip/should-i-open-the-windows, viberfasend/kann-ich-lueften, mtedaldi/dewpoint-lab(MIT), michalcichon/humidity-app(MIT).

## 디자인
- 라이트 모드 고정(`color-scheme: light`, `prefers-color-scheme: dark` 규칙 없음). `#F7F8FA` 바탕 · `#FFFFFF` 카드 · 햇빛 앰버 `#D97706` · 진단 청록 `#0F766E`, 텍스트 `#1A1816`/`#4A525C`/`#5A6470`.
- 모바일 1열 + 하단 탭 바, 1024px+ 상단 탭 + 2열 그리드. 0~320px 가로 넘침 0, 주요 컨트롤 44px 이상, 본문 16px, 13px 이상 라벨, `tabular-nums`, `text-wrap: balance/pretty`.
- 상태색은 숫자·라벨 병행(색만으로 구분하지 않음). 모션은 140~240ms `ease-out`과 `:active scale(.97)`만, 축소모션 존중.
- Canvas 2종: 하늘 돔(태양 궤적·남향권 띠·현재 태양) / 앞동 가림 단면도(층별 햇빛·그늘·내 층 강조·거리 치수·한낮 고도) — DPR 대응, `role="img"` + 동적 `aria-label`.

## 데이터·개인정보
- 계산은 전부 브라우저 안에서. 서버 전송·로그인·광고·추적 없음.
- 입력값·현장 기록은 localStorage(`sunAirCheck.state.v1`, `sunAirCheck.records.v1`)에만 저장. 현재 위치는 버튼을 눌렀을 때만 지오로케이션 좌표를 받아 위도·경도 칸에 넣고 이 브라우저에만 저장. 나침반 센서 값은 기기 안에서만 방위각으로 변환.
- JSON 백업: `{app:"sun-air-check", version:1, exportedAt, state, records}`. 불러오기는 확인 후 교체, 형식 오류면 안내 후 유지. 전체 초기화는 확인 후 localStorage 2키 삭제.
- 고지: 참고용 개략 추정이며 공인 일조·결로 진단이 아님.

## 검수 결과 (2026-12-27)
- `impeccable detect` 소스: index.html `[]`, intro.html `[]`, 단독 HTML `[]`, 허브 apps/index.html `[]`
- `impeccable detect` 렌더(CDP): 390×844 앱·소개·허브 `0`, 1440×900 앱·소개 `0` (앱 4탭 순회 후)
- 로컬 Playwright(`tmp-sunair-local-test.py`): **212/212** — 일조·방위·나침반·지역/날짜/시각·가림(거리 80m 충족·앞동 30층·높이 모드·동향·북향)·Canvas 갱신, 온도·환기(환기 판정 3종·프리셋 5종·계절 4종·fRsi·aw·BMI·원인 분리·경계값), 체크리스트 17항목·등급 A~D, 저장·새로고침 유지·불러오기·삭제, 리포트 복사, JSON 내보내기/불러오기/오류/초기화, 설치 다이얼로그, SW active, 1440/1024/768/390/320 넘침 0, 44px, 콘솔 에러 0
- 소개 페이지(`tmp-sunair-intro-test.py`): **36/36** (이미지 7장 로드, h1 2줄·54px, 6개 해상도 넘침 0, 앵커·FAQ·DOI·GitHub 링크·터치 타깃·콘솔 에러 0)
- PC 단독 파일(`tmp-sunair-standalone-test.py`, file://): **29/29** (meta·manifest 제거·SW 없음·설치 버튼 숨김·핵심 계산·저장·복사·JSON·리로드 유지·리사이즈·콘솔 0)
- 허브 로컬(`tmp-sunair-hub-test.py`): **16/16** (전체 54 = 11+7+28+8, 칩·lead·og 문구 일치, 내 카드 사업·링크·아이콘 200, 사업 필터 8개)
- 라이브(`tmp-sunair-live-test.py`): **46/46** — 앱·소개·manifest·sw.js·아이콘 4종·허브 HTTP 200, sitemap 2개 URL, 라이브 기본값·방위 145°·하지 76.1°·거리 80m 5시간 39분 충족·환기 판정·장마철 닫기·현장 진단 73점 B·기록 저장/새로고침 유지·요약 리포트 복사, **SW active(activated)·scope `/sun-air-check/`·페이지 제어**, manifest 아이콘 3종, 모바일 390 넘침 0·하단 탭, 소개 이미지 7장·콘솔 에러 0, 허브 54(11/7/28/8)·내 카드·사업 필터 8

## 라이브 검수 (2026-12-27)
- `https://hakmin0509.github.io/sun-air-check/` HTTP 200, `intro.html` 200, `sw.js` active, manifest 아이콘 3종 200
- 필수 스크린샷 3장: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-intro-1440.png`
- 추가: `assets/live/live-1440-air.png`, `live-1440-site.png`, `live-mobile-390-air.png`, `live-intro-1440-full.png`, `live-intro-1440-install.png`, `live-intro-390.png`, `live-hub-1440.png`
- 노트: 페이지 전체 스크린샷은 sticky 헤더가 중간에 겹쳐 찍히지 않도록 캡처 중에만 `.appbar{position:static}`을 적용함(캡처 장면 외 동작은 라이브 그대로).
- 라이브 허브: 전체 54 = 건강/운동 11 · 학습/코칭 7 · 유틸/게임 28 · 사업 8 (DOM·칩·hero·og 문구 일치)
