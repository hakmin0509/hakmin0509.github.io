# 베란다 곰팡이 판정 (veranda-mold-guide)

베란다 곰팡이 부위를 고르고 사진을 넣으면 브라우저 Canvas가 색·면적을 분석해 원인(열교·결로형 / 누수·방수 점검형 / 환기 부족·습기 체류형)과 의심 곰팡이 유형을 참고용으로 판정합니다. Magnus 공식 노점온도·결로 위험 계산기, 곰팡이 5계열 백과, 자가 처치 vs 전문 시공 기준, 하우스온 상담 연결(카톡 요약 복사·`.ics` 환기/점검 알림), 논문 6편·오픈소스 3곳 근거를 담은 웹앱(PWA).

- 라이브: https://hakmin0509.github.io/veranda-mold-guide/ · 소개: https://hakmin0509.github.io/veranda-mold-guide/intro.html
- PC 단독 파일: `downloads/베란다_곰팡이_판정.html` (`file://` 동작, 매니페스트·SW 없음)
- 허브: `/apps/` **사업** 카테고리. 내 커밋(`047d6fb`) 기준 전체 26 · 사업 2(DOM 검증). 같은 날 다른 작업이 에어컨 앱을 유틸/게임에 추가해(`d83ebc7`) 현재 라이브는 전체 27 = 건강/운동 7 · 학습/코칭 5 · 유틸/게임 13 · 사업 2이며, 내 카드와 사업 칩 2는 그대로다(다시 확인).
- 커밋: `047d6fb` (hakmin0509.github.io-repo main)

## 파일

- `index.html` — 앱 본체(단일 파일, 외부 의존 0). localStorage(`veranda-mold-guide-v1`). 4탭: 부위 판정 / 결로 계산 / 종류·조치 / 근거·설정.
- `intro.html` — 공식 소개 페이지(실제 앱 스크린샷 3장, 원인 3갈래, 넓은 제품 화면, 부위 5곳, 결로 계산 스플릿, 곰팡이 5계열 표, 자가 처치 vs 전문 시공, 근거 6편·오픈소스 3곳, 하우스온 CTA, FAQ 6개)
- `manifest.json`, `sw.js` (cache `veranda-mold-guide-v1`), `icons/icon-192.png·icon-512.png·icon-maskable-512.png·icon.svg·make_icons.py`
- `build_standalone.py` — PC 단독 HTML 생성 스크립트
- `assets/intro/shot-*.png` — intro.html이 쓰는 실제 앱 화면 캡처 4장
- `assets/test/` — 로컬 검수 캡처·백업·ics, `assets/test/extra-shots/` — 그 밖의 앱 스크린샷
- `assets/live/` — 라이브(1440·390) 검수 캡처

## 기능

- **부위 선택 5곳**: 외벽 모서리(우각부) / 천장 슬래브·배관 / 창호·실리콘 주변 / 바닥·우수관 주변 / 벽면·탄성코트 들뜸 — 부위별 안내 문구
- **사진 찍기·첨부**(`accept="image/*" capture="environment"`) + **예시 사진 1탭 채우기**: 캔버스로 그린 ① 창가 모서리 검은 점상 곰팡이 ② 천장 누수 얼룩+진한 검정 곰팡이(다른 예시로 바로 전환, 부위도 함께 맞춤)
- **브라우저 Canvas 픽셀 분석**: 320px로 줄여 픽셀별 명도·채도·색조 계산 → 어두운 의심 면적(%), 우세 색상 계열(검정·짙은 갈색 / 청록·녹색 / 흰·회색 가루 / 누런 물얼룩 / 뚜렷하지 않음), 의심 셀(32% 이상) 연결 요소 묶음 → 사진 위 마커 상자(켜고 끄기 토글). 서버 전송 0.
- **추가 확인 6종**: 물방울·결로 맺힘 / 위층·배관 누수 의심 얼룩 / 탄성코트·페인트 들뜸 / 빨래 건조·가습기 사용 / 냄새 심함 / 제거 후 재발 + 현장 메모(말로 적기 STT, Web Speech API)
- **판정**: 부위·색상·체크 점수 합산(동점 시 누수 > 열교 > 환기) → 원인 배지 + 근거 목록(왜 이 판정인가) + 차순위 가능성 안내, 예상 곰팡이 카드(유력/가능, 색·좋아하는 습도·주로 생기는 자리·특징·주의), 오염 위험도(낮음/보통/높음), 지금 할 일 3개, "색상만으로 종 확정 불가·참고용" 고지
  - 예시 ①: 열교·결로형 → *Cladosporium sphaerospermum* 의심(저온 결로형) / *Aspergillus niger* 가능
  - 예시 ②: 누수·방수 점검형 → *Stachybotrys chartarum* 의심(고습·누수형) / *Aspergillus versicolor* 가능
- **결로 계산 탭**: 실내 온도(10~35°C)·상대습도(20~95%)·바깥 기온(-20~40°C) 슬라이더+숫자, 표면 유형(일반 외벽 ×0.15 / 모서리·열교 ×0.30 / 창호·유리 ×0.55)으로 벽면 온도 추정, 벽면 온도 슬라이더 직접 조정 가능 → **노점온도(Magnus, a=17.62, b=243.12)**, 벽면 온도, 여유(벽면−노점), 안전/주의/위험(여유 3°C 미만 또는 습도 65% 이상 주의, 여유 ≤0 위험), 3구간 눈금, **오늘 추천 행동 1가지**, 환기 가이드 5항목
- **종류·조치 탭**: 곰팡이 5계열 백과(검출률 74/68/41/32/29%, 색, aw, 자리, 주의사항), 자가 응급 처치 vs 전문 시공 기준(락스 분사 주의 포함), 진단 이력(저장·삭제), **하우스온 상담 카드**(홈페이지 https://hakmin0509.github.io/houseon/ , 진단 요약 카톡 문구 복사, `.ics` — 14일 저녁 21:00 환기 5분 RRULE + 7일 뒤 10:00 경과 점검, VALARM 포함)
- **근거·설정 탭**: 논문 6편(오세민 등 2017 / 이정철 2002 / Al Hallak 2023 PMC10054896 / WHO 2009 NBK143947 / Brambilla 2022 PMC10171410 / 문현준 등 2008 DBpia NODE01212304), 오픈소스 3곳(상세 다이얼로그: fuleinist/mouldrisk, Abimmmm/mold-s, Georgefifth/wall-verdict — MIT), JSON 내보내기·불러오기·전체 초기화, 면책·개인정보
- 해시 딥링크 `#scan #calc #guide #about`(소개 페이지의 「결로 계산기 열기」「진단 요약 만들기」가 사용)

## 디자인

- Clean Daylight / Toss·Naver: `#F2F4F6` 바탕, 22px 무테두리 흰 카드, 짙은 에메랄드·슬레이트 틸 `#0F766E` / `#115E59`(흰 글자 대비 5.5:1 / 7.6:1), `tabular-nums`, 상태색은 배지 글자 병행
- 모바일(≤859px) 하단 4탭 바, 데스크톱(≥860px) 상단 필 내비. 터치 타깃 44px+, 입력 16px, `100dvh`, safe-area, hover 게이팅, `prefers-reduced-motion` 대응
- ⚠ 금지 목록 준수: eyebrow·01/02/03 번호·그라데이션 글자·카드 속 카드·아이콘 타일 없음. 소개 페이지는 섹션 10개, 레이아웃 가족 6가지 이상

## 검수 결과 (2026-12-26)

- `impeccable detect --json`: `index.html` `[]`, `intro.html` `[]`, 허브 `apps/index.html` `[]` (렌더 페이지 `detect http://…/veranda-mold-guide/`·`/intro.html`도 `[]`)
- 로컬 기능·반응형·PWA (`tmp-veranda-local-test.py`): **115/115** — 부위·예시 2종·파일 첨부(깨끗한 벽/녹색 곰팡이)·오버레이 토글·판정 조합·메모·결로 계산(안전/주의/위험/습도 주의)·백과·이력·요약 복사·`.ics` 2이벤트·JSON 내보내기/불러오기/초기화·해시 딥링크·SW active·manifest·아이콘 200·1440/768/390/320 가로 넘침 0·콘솔 에러 0
- 소개 페이지 로컬 (`tmp-veranda-intro-test.py`): **33/33** — 1440/1024/820/390/320 넘침 0, 이미지 3장 로드·alt, h1 2줄(60px), 섹션 ≥8, 앵커·FAQ·콘솔/실패 요청 0
- PC 단독 HTML (`tmp-veranda-standalone-test.py`, `file://`): **26/26** — 매니페스트·SW 없음, 외부 요청 0, 예시·판정·계산·이력·복사·`.ics`·JSON·localStorage 유지·390 넘침 0·콘솔 에러 0
- 라이브 (`tmp-veranda-live-test.py`): **46/46** — 앱·intro·manifest·sw·아이콘·소개용 스크린샷·허브·sitemap HTTP 200, 앱 1440/390 판정·계산·백과·근거·SW active·PWA manifest, intro 1440/390 넘침 0·이미지 3장, **허브 DOM 전체 26 = 건강/운동 7 · 학습/코칭 5 · 유틸/게임 12 · 사업 2**, 칩 숫자 일치, 사업 필터 2장(하우스온·베란다 곰팡이 판정), 콘솔 에러 0 (이후 병행 작업이 에어컨 앱을 추가해 현재 허브는 27 = 7·5·13·2, 내 사업 카드·sitemap 유지 확인)
- 스크린샷 경로
  - 로컬 앱 1440: `assets/test/local-app-top-1440.png`, `local-app-scan-1440.png`, `local-app-result-1440.png`
  - 로컬 앱 390: `assets/test/local-app-top-390.png`, `local-app-result-390.png`, `local-320-scan-result.png`
  - 로컬 intro: `assets/test/intro-1440-top.png`, `intro-1440-full.png`, `intro-390-top.png`, `intro-390-full.png`, `intro-820-top.png`, `intro-320-top.png`, `review-*-{1440,390}.png`
  - 라이브 앱: `assets/live/live-app-top-1440.png`, `live-app-result-1440.png`, `live-app-calc-1440.png`, `live-app-guide-1440.png`, `live-app-top-390.png`, `live-app-result-390.png`
  - 라이브 intro: `assets/live/live-intro-top-1440.png`, `live-intro-full-1440.png`, `live-intro-top-390.png`, `live-intro-full-390.png`
  - 라이브 허브: `assets/live/live-hub-biz-1440.png`
  - 소개 페이지용 앱 화면: `assets/intro/shot-*.png`
