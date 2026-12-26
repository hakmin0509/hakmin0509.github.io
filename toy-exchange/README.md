# 장난감 거래소 (Toy Exchange) v1.0

> GitHub Pages 배포: 앱·허브·sitemap `f54b989` · 라이브 검수 51/51 · 허브 전체 46(유틸/게임 25)

레고·건프라·피규어·유아 장난감 **40종의 신품 정가와 중고 시세 비교, 내 장난감 등록·실수령액 계산, 구성품 체크와 당근·중고나라·번개장터용 판매글 자동 생성·복사, 레고 정품·호환 구별·건프라·피규어·유아 KC 안전·사기 예방 체크리스트(S/A/B 등급·거래 판정), 내 장난감 거래 장부**를 한곳에 담은 무료 웹앱. 외부 라이브러리 0의 단일 `index.html`(CSS·JS 내장) + `manifest.json` + `sw.js` + 아이콘 3종·svg + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/toy-exchange/
- 소개: https://hakmin0509.github.io/toy-exchange/intro.html
- PC용 단일 파일: `/workspace/downloads/장난감_거래소.html` (`file://`에서 열림, manifest 제거, 서비스워커 미등록, 192px 아이콘 data URI 인라인, 설치·소개 버튼 숨김)
- 앱 모음 허브: https://hakmin0509.github.io/apps/ — 유틸/게임 카테고리 카드 추가 (**DOM 재집계 전체 46개 · 건강/운동 11 · 학습/코칭 5 · 유틸/게임 25 · 사업 5**), `sitemap.xml`에 앱·소개 URL 등록
- **피클 미니앱에는 등록하지 않음** — GitHub Pages + `/apps/` 허브 + PC HTML 전용

## 디자인

- **라이트 모드 고정** — `color-scheme: light` 메타만 두고 `@media (prefers-color-scheme: dark)` 규칙은 없음. 다크 모드 에뮬레이션에서도 바탕 `rgb(247,248,250)`·카드 흰색 유지(로컬 테스트 A13·A14·A21·A22).
- **시각 톤** — 경쾌한 브릭/토이 라이트 톤: 배경 `#F7F8FA`, 카드 `#FFFFFF`(중립 그림자 1종, 테두리 없음), 오렌지 브릭 포인트 `#EA580C` · 채운 버튼 `#C2410C`(흰 글자 대비 5.2:1) · 진한 강조 글자 `#9A3412` · 옅은 오렌지 `#FFF1E6`, 코발트 배지 `#1D4ED8`/`#1E3A8A`/`#E8EEFC`, 세이지 `#0F6B58`/`#E2F3EE`, 상태 초록 `#14613C`/`#E2F3E9`, 앰버 `#7A4E00`/`#FDF1C2`, 위험 `#9B1C1C`/`#FCE8E6`.
- **모바일 1열 우선** — 320~1023px은 완전 1열 + 하단 탭 바(4탭, 58px + safe-area), 1024px+는 상단 필 탭 + 최대 2열(시세 카드 2열). 320/390/768/1024/1440px 가로 넘침 0, 모든 버튼·입력·칩 44px 이상.
- **타입·접근성** — 본문 16~17px, 제목 `clamp()`·`text-wrap: balance`, 숫자 `tabular-nums`, 모든 입력에 `<label>` 연결, 오류 문구 + `aria-invalid` + 포커스 이동, 탭 `role=tablist` 화살표·Home·End 이동, `aria-live` 판정·토스트, 네이티브 `<dialog>` 확인(취소/확정), 장식용 애니메이션 없음, `prefers-reduced-motion`에서는 위치·크기 변화만 제거.
- `impeccable detect --json` 결과: `index.html` 0 · `intro.html` 0 · 프로젝트 폴더 0 · 단일 HTML 0.

## 기능

### 1. 인기 장난감 시세표 (시세표 탭)
- **4개 카테고리 40종**:
  - **레고 13종**: 10307 에펠탑, 10294 타이타닉(단종), 75192 밀레니엄 팔콘, 75313 AT-AT(단종), 42115 람보르기니 시안(단종), 42056 포르쉐 911 GT3 RS(단종), 42141 맥라렌 포뮬러 1, 76914 페라리 812 컴페티치오네, 71043 호그와트 성, 75978 다이애건 앨리(단종), 10297 부티크 호텔(단종), 10255 어셈블리 스퀘어(단종), 21330 나 홀로 집에(단종).
  - **건프라 9종**: PG 언리쉬드 RX-78-2 건담, PG 유니콘 건담, RG 하이뉴 건담, RG 사자비, MG 사자비 버카, MG RX-78-2 건담 3.0, HG 에어리얼, HG 칼리번, MGEX 스트라이크 프리덤.
  - **피규어 8종**: 넨도로이드 고조 사토루·네즈코·하츠네 미쿠, 메탈로봇혼 ν건담, 메탈빌드 스트라이크 프리덤, 굿스마일 1/7 스케일 하츠네 미쿠, 펀코 팝 스파이더맨, 이치방쿠지 루피 A상.
  - **유아·어린이 10종**: 캐치! 티니핑 슈팅스타 세트·슈퍼스타 캐슬, 뽀로로 꿈놀이하우스·코딩컴퓨터, 실바니안 패밀리 시골집 세트, 레고 듀플로 10975 세계의 야생동물, 꼬마버스 타요 스쿨버스, 브리오 클래식 레일 세트 33613, 블루마블, 루미큐브 클래식.
- 항목마다 **브랜드 · 품명 · 카테고리 · 권장 연령 · 신품 정가 · 중고 시세(미개봉 / 조립·개봉 상 / 박스없음·중) · 단종·프리미엄 여부 · 특징**.
- **필터**: 카테고리 칩(건수 표시 13·9·8·10), 권장 연령대(5세 이하 8종 / 6~8세 4종 / 9~13세 1종 / 14세 이상 27종), 가격대(미개봉 시세 기준 3만 원 미만 5종 / 3만~10만 원 15종 / 10만~30만 원 8종 / 30만 원 이상 12종), 키워드 검색(품명·브랜드·상세·카테고리·연령·특징), 정렬(추천순, 미개봉 시세 높은·낮은 순, 신품 정가 높은·낮은 순), 「필터 초기화」.
- **보기 전환**: 카드 ↔ 목록표(카테고리·브랜드와 품명·권장 연령·신품 정가·미개봉·조립·개봉 상·박스없음·중·단종·프리미엄·특징, 980px min-width로 좁은 화면에서는 표만 가로 스크롤).
- **CSV 내보내기**: 지금 걸러진 목록을 엑셀용 CSV(UTF-8 BOM + CRLF, 11열, 쉼표·줄바꿈 따옴표 처리)로 내려받기. 파일명 `toy-exchange-prices.csv`.
- 상단 안내: 시세는 2026년 12월 온라인 판매가·중고 거래가(당근·번개장터·중고나라·크림·바이룩)를 참고한 추정 범위이며 구성품·박스 유무·단종 여부·시점에 따라 변동됨을 명시.

### 2. 내 장난감 등록 & 판매글 자동 생성 (판매글·장터 탭)
- **내 매물 등록**: 시세표에서 불러오기(40종 옵트그룹, 고르면 품명·중고 시세 조립·개봉 상 자동 입력) 또는 직접 입력. 품명(1~40자), 상태 **S 미개봉 / A 최상 / B 사용감**, 판매 희망가(100~10,000,000원), 배송 방식 **직거래 0원 / GS·CU 반값택배 1,800원 / 일반택배 3,500원**, 하자 메모(선택 60자), **구성품 체크 4종**(박스 있음 / 설명서 있음 / 부품 누락 없음 / 건전지 작동 정상).
- **실수령액** = 희망 판매가 − 판매자 부담 배송비. 입력 즉시 미리보기(예: 500,000원·반값택배 → 498,200원, 일반택배 → 496,500원)와 체크한 구성품 개수 표시. 0원 미만도 `−2,300원`처럼 표시.
- **매물 등록** → `localStorage`의 내 장터 목록에 추가(상태 배지·희망가·배송·실수령액·구성품·메모) 및 새 매물 판매글 자동 생성. 잘못된 입력은 오류 문구 + `aria-invalid` + 포커스 이동.
- **당근·중고나라·번개장터용 판매글 자동 생성**: 매물 선택 시 제목(`[판매] 품명 (상태) · 금액원`) + 본문(모델·권장 연령, 상태, **구성품 체크 결과와 누락·작동 이상 여부**, **카테고리에 맞는 정품·KC 안전 체크 결과와 판정**, KC 인증 확인 안내(유아 제품은 소형부품 삼킴 주의 안내 포함), 판매가, 거래 방식·실수령액, 하자 고지 + 추가 메모, 직거래·안전결제·네고 안내)을 실시간 생성. **판매글 복사(제목+본문)**, **본문만 복사** 버튼(클립보드 API, 실패 시 `execCommand` 폴백).
- **내 장터 목록**: 행마다 「판매글」 버튼(해당 매물 판매글 다시 보기)·「삭제」(확인 다이얼로그), 새로고침 후에도 유지.

### 3. 정품·KC 안전·사기 예방 체크리스트 (안전체크 탭)
- **모드 4종, 각 6항목** (치명 항목 3점 · 일반 항목 1점):
  - **레고 정품·호환 구별**: 스터드 LEGO 각인(치명), 미니피규어 발밑·다리 안쪽 LEGO 표기(치명), 박스 세트 번호·부품 수 일치, 호환 브랜드 무광 사출·이음새·냄새, 투명 부품 헤이즈·클립·힌지, 설명서·스티커 인쇄.
  - **건프라·피규어**: 반다이 로고 색·위치(치명), 얼굴 인쇄·변색(치명), 관절 헐거움·백화, 사출 게이트 자국, 정품 박스·블리스터, 정품 스티커·러너 번호.
  - **유아 장난감 KC 안전**: KC 마크·인증번호(치명), 인증번호 유효 조회(치명), 해외직구 미인증·리콜 여부(치명), 3세 미만 소형부품·자석 주의, 모서리·페인트, 작동·건전지함 나사.
  - **직거래·택배 사기 예방**: 시세 대비 30% 이상 급처(치명), 판매자 후기·거래 이력(치명), 앱 안 공식 안전결제(치명), 가짜 안전결제 링크·외부 메신저 유도, 예금주·연락처 일치, 공공장소 직거래·송장·영상.
- **판정**: 레고·건프라·피규어·KC는 **S(0점) / A(1~2점) / B(3점 이상, 판매 보류 권장)** 등급, 사기 예방은 **안전 / 주의 / 위험(거래 보류 권장)** 거래 판정. 6항목을 다 확인하기 전에는 「확인 중」.
- 버튼을 다시 누르면 해제되고, 「모두 정상으로 표시」·「체크 초기화」 제공. 체크 상태는 기기에 저장되고 판매글의 정품·KC 체크 줄에 그대로 반영됨.

### 4. 내 장난감 거래 장부 & 근거 (장부·근거 탭)
- **거래 장부**: 샀어요(구매) / 팔았어요(판매)를 품명·금액(1~10,000,000원)·날짜와 함께 기록. 요약 카드 **총 지출 · 총 판매 수익 · 순비용/순수익(지출 − 수익) · 기록 수**, 유형 필터(전체·샀어요·팔았어요), 삭제(확인 다이얼로그), 전체 삭제, 새로고침 후 유지.
- **JSON 백업·복원**: 장부·매물(구성품 포함)·체크 상태·선택한 체크 모드를 `toy-exchange-backup-YYYYMMDD.json`으로 내려받고 복원(덮어쓰기 확인 다이얼로그, 다른 앱 파일·깨진 JSON·복원 불가 기록은 거부). 파일명 접두사 `toy-exchange`.
- **근거·오픈소스** (탭 전환):
  - 오픈소스 4곳: `bricktrackdev/bricktrack-mcp`, `zgyorkei/lego-tracker`, `brendanml/dafig`, `Lunik/BrickSeeker` (원문 링크·새 창·`noopener`).
  - 논문·보고서 4편: 박민지·손상희(2015) 「소비자의 혜택 및 위험 지각이 중고유아용품 구매의도에 미치는 영향」, 이세정(2025, 한국법제연구원) 「어린이제품 안전제도 확립을 위한 법제 개선방안 마련 연구」, Inae Park & Youhyun Lee(2026) *A Comparative Study on Safety Management Systems for Overseas Direct Purchase Products*, 김승돈·손기상(2010) 「장난감 유해물질 평가 및 관리 방안 연구」.

### PWA
- `manifest.json`(id `/toy-exchange/`, standalone, theme `#F7F8FA`, 아이콘 192·512·maskable 512), `sw.js`(캐시 `toy-exchange-v1`, 같은 출처 네트워크 우선 + 오프라인 폴백, 앱 껍데기 캐시 보호), 상단 `📲 앱 설치` 버튼(`beforeinstallprompt` → 미지원 시 안내 토스트), `icons/icon.svg`·`make_icons.py`(코발트 타일 + 오렌지 2×2 브릭).

### 소개 페이지 (`intro.html`)
- 히어로(실제 첫 화면 스크린샷) → 문제 제기 → 시세표(목록표 스크린샷) → 판매글·장터(판매글 스크린샷 + 배송별 실수령액 예시표) → 안전체크(B·S 판정 스크린샷 2장) → 장부·근거(장부·근거 스크린샷 2장) → 모바일 4장 + 설치 안내 → FAQ 7개 → CTA. 스크린샷 11장 전부 실제 앱 화면.

## 데이터·면책
- 시세표 40종과 판매글·체크리스트 문구는 `src/part3_js.html`의 `ITEMS`·`CHECK_TYPES`에 정리되어 있습니다. 시세는 2026년 12월 기준 참고용 추정치이며 실제 거래 결과를 보장하지 않습니다.
- 기록(매물·장부·체크)은 이 기기의 브라우저 `localStorage`(`toyexchange.v1`)에만 저장됩니다. 서버 전송·추적 없음.

## 검수

| 구분 | 결과 | 로그 |
|---|---|---|
| 로컬 전수(Playwright, 시세표·판매글·안전체크 4종·장부·백업·반응형 1440/1024/768/390/320·대비 AA·터치 44px) | **280/280** | `assets/test/local-test.log` |
| 소개 페이지 (`intro.html`) | **35/35** | `assets/test/intro-test.log` |
| PC 단독 HTML (`file://`, manifest·SW 제거) | **32/32** | `assets/test/standalone-test.log` |
| 앱 모음 허브 (`/apps/`, DOM 카운트·필터·자산 200·sitemap) | **28/28** | `assets/test/hub-test.log` |
| 라이브 (GitHub Pages HTTP 200·SW active·전 기능·소개·허브·스크린샷) | **51/51** | `assets/test/live-test.log` |
| `impeccable detect --json` (index·intro·폴더·단독 HTML) | **0건** | — |

- 로컬·소개·단독·허브·라이브 모두 콘솔 에러 0, 가로 넘침 0.
- 필수 라이브 스크린샷: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-intro-1440.png` (+ `live-check-1440`, `live-post-1440`, `live-ledger-1440`, `live-hub-card-1440`, `live-mobile-post/check/ledger-390`).

## 파일 구조

```
projects/toy-exchange/
  src/part1_head.html · part2_body.html · part3_js.html   빌드 소스 (head+CSS / body / JS)
  build.py            index.html 합치기 · PC 단독 HTML 생성 · --deploy 시 저장소 복사
  index.html          앱 (단일 파일, CSS·JS 내장, 128KB)
  intro.html          소개 페이지
  README.md           이 문서
  manifest.json · sw.js · icons/ (icon-192/512, maskable-512, icon.svg, make_icons.py)
  assets/intro/       소개 페이지 스크린샷 14장
  assets/test/        테스트 로그·증빙 (local·intro·standalone·hub·live)
  assets/live/        라이브 스크린샷·CSV·백업 JSON
/workspace/downloads/장난감_거래소.html          PC용 단독 HTML
/workspace/hakmin0509.github.io-repo/toy-exchange/   GitHub Pages 배포본
/workspace/hakmin0509.github.io-repo/apps/index.html · apps/icons/toy-exchange.png · sitemap.xml   허브 카드·sitemap
/workspace/tmp-toy-local-test.py · tmp-toy-intro-test.py · tmp-toy-standalone-test.py · tmp-toy-hub-test.py · tmp-toy-live-test.py · tmp-toy-shots.py · tmp-toy-hub-update.py    테스트·캡처·허브 스크립트
```

## 테스트 재현

```bash
cd /workspace/projects/toy-exchange && python3 build.py --deploy
LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu \
FONTCONFIG_FILE=/workspace/tmp-plush-fonts.conf python3 /workspace/tmp-toy-local-test.py
# 소개: /workspace/tmp-toy-intro-test.py · 단독: /workspace/tmp-toy-standalone-test.py
# 허브: /workspace/tmp-toy-hub-test.py · 라이브: /workspace/tmp-toy-live-test.py
# 스크린샷: /workspace/tmp-toy-shots.py · 허브 갱신: python3 /workspace/tmp-toy-hub-update.py
```
