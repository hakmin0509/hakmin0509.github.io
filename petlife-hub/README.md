# 펫라이프 허브 (PetLife Hub) v1.0

> GitHub Pages 배포: 앱·허브·sitemap `d14216f` · 라이브 검수 45/45 · 허브 전체 45(유틸/게임 24)

반려동물 분양·입양, 사료·장난감·용품 샵 시세 비교(1일 실제 급여 비용 계산기 포함), 동물병원·펫호텔 찾기, 몇도냥 체온·건강 수첩을 한곳에 담은 **「펫라이프 허브 (PetLife Hub)」** — 무료 웹앱. 외부 라이브러리 0의 단일 `index.html`(CSS·JS 내장) + `manifest.json` + `sw.js` + 아이콘 3종·svg + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/petlife-hub/
- 소개: https://hakmin0509.github.io/petlife-hub/intro.html
- PC용 단독 HTML: `/workspace/downloads/펫라이프_허브.html` (`file://`에서 열림 · manifest 링크 제거 · 서비스워커 등록 제거 · 192px 아이콘 data URI 인라인 · `standalone-file` 메타 · 소개 링크는 라이브 주소)
- 앱 모음 허브: https://hakmin0509.github.io/apps/ — 유틸/게임 카테고리에 카드 추가(**DOM 재집계 전체 45 · 건강/운동 11 · 학습/코칭 5 · 유틸/게임 24 · 사업 5**), `sitemap.xml`에 앱·소개 URL 등록
- **피클 미니앱에는 등록하지 않음** — GitHub Pages + `/apps/` 허브 + PC HTML 전용
- 프로젝트 작업 폴더: `/workspace/projects/petlife-hub/` · 배포 저장소 폴더: `/workspace/hakmin0509.github.io-repo/petlife-hub/`

## 디자인

- **라이트 모드 고정** — `color-scheme: light`만 선언하고 `@media (prefers-color-scheme: dark)` 규칙은 소스·스타일시트 어디에도 없음(테스트 A13·A23, 소개 I05). 다크 모드 에뮬레이션에서도 바탕 `rgb(250,249,246)`·카드 흰색 유지(A24·A25).
- **시각 톤** — 따뜻한 펫 케어 라이트 톤: 배경 `#FAF9F6`, 카드 `#FFFFFF`(중립 그림자 1종), 웜 테라코타/코랄 포인트 `#C2410C` · 채운 버튼 `#9A3412`(흰 글자 대비 8.5:1) · 진한 강조 글자 `#7C2D12`, 세이지 배지 `#2F4A35`/`#E8F0E6`(정상 체온·완료), 앰버 배지 `#7A5200`/`#FCEFCF`(안내·저체온·임박), 위험 `#A3221A`/`#FBE6E2`(발열·오류).
- **모바일 1열 우선** — 320~1023px은 완전 1열 + 하단 탭 바(4탭, 58px + safe-area), 1024px+는 상단 필 탭 + 최대 2열(카드 grid 2열, 패널 최대 1120px). 1440/1024/768/390/320px 모든 탭에서 가로 넘침 0(K01·K02), 버튼·입력·칩·아이콘 버튼 44px 이상(K09).
- **타입·접근성** — 본문 16px, 제목 `clamp()` + `text-wrap: balance`, 숫자 `tabular-nums`, 모든 입력에 `<label>` 연결(J05), 탭 `role=tablist` 화살표·Home·End 이동(J01~J03), `aria-live` 판정·토스트, 네이티브 `<dialog>` 확인, 본문 대비 WCAG AA 통과(J06~J08), 장식용 애니메이션 없음, `prefers-reduced-motion`에서는 위치·크기 변화만 제거.
- **PWA** — `manifest.json`(id `/petlife-hub/`, standalone, `#FAF9F6`), `sw.js`(캐시 `petlife-hub-v1`, 같은 출처만 네트워크 우선·오프라인 폴백), 아이콘 `icon-192.png`·`icon-512.png`·`icon-maskable-512.png`·`icon.svg`(테라코타 바탕 흰 발바닥), 상단 `📲 앱 설치` 버튼.
- `impeccable detect --json` 결과: `index.html` 0 · `intro.html` 0 · 프로젝트 폴더 0 · 단일 HTML 0 · 허브 0.

## 기능

### 1. 입양 · 분양 & 보호소 (분양·입양 탭)
- **인기 강아지·고양이 16품종 가이드**
  - 강아지 8종: 말티즈 · 토이 푸들 · 포메라니안 · 비숑 프리제 · 시츄 · 웰시코기 · 골든 리트리버 · 시바이누
  - 고양이 8종: 코리안 숏헤어 · 러시안 블루 · 스코티시 폴드 · 페르시안 · 샴 · 아메리칸 숏헤어 · 벵골 · 먼치킨
  - 카드마다 성격, 털 빠짐(적음/보통/많음), 하루 운동량(분), 평균 수명, 예상 월 양육비(만 원), 주의 유전병, 한 줄 조언. 반려종 필터(전체 16 / 강아지 8 / 고양이 8).
- **내 라이프스타일 맞춤 품종 추천 필터** — 반려종 선호, 주거 형태(원룸·오피스텔 / 아파트 / 단독주택·마당), 하루 산책·놀이 시간(30분 미만 / 30분~1시간 / 1시간 이상), 키워본 경험, 털 빠짐 선호를 점수화(공간 3점·운동량 3점·경험 2점·털 2점, 부족하면 감점)해 잘 맞는 3종을 **적합도 %와 이유 칩**으로 보여 줌. 조건에 맞는 품종이 없으면 안내 문구, 「조건 초기화」.
- **공공데이터포털 실시간 구조동물·보호센터 조회 (선택 키 입력)**
  - 서비스키는 별도 localStorage 키(`petlife_hub_api_key_v1`)에만 저장(비밀번호 입력칸, Encoding/Decoding 키 모두 처리, JSON 백업에 미포함), 저장 시 끝 4자리 마스킹 표시.
  - 구조동물 `15098931` → `https://apis.data.go.kr/1543061/abandonmentPublicService_v2/abandonmentPublic_v2` (`_type=json`, `upkind` 417000/422400, `state` protect/notice, `upr_cd` 시도 17개, `numOfRows` 12/24). 카드: 품종·나이·체중·성별·중성화·상태 배지, 구조일/장소, 공고번호·기간, 보호소·전화, 특징, 사진(https 변환·로드 실패 시 숨김).
  - 보호센터 `15025454` → `https://apis.data.go.kr/1543061/animalShelterSrvc_v2/shelterInfo_v2` (`care_nm` 검색, 20곳).
  - 키가 없거나, 키 오류(`SERVICE_KEY_IS_NULL` 등)·네트워크/CORS 실패 시 **이유를 표시하고 샘플 프리뷰(샘플 배지 4마리·3곳)** 로 대체. 「샘플 프리뷰 보기」 버튼.
- **지역별 대표 보호소 4곳**(공개 자료 확인): 용인시 동물보호센터, 고양시 동물보호센터, 가평군 유기동물보호소, 광명반함센터 — 주소·전화·운영 메모·지도 검색 링크.
- **입양 절차 체크리스트 8단계** — 체크 상태 localStorage 유지, 진행률 `N / 8 완료`, 초기화.

### 2. 사료 · 장난감 · 용품 샵 비교 (사료·용품샵 탭)
- **카탈로그 26종** — 사료 10(강아지 5·고양이 5), 간식 2, 장난감·놀이(노즈워크 포함) 6, 캣타워 2, 배변·위생 4, 이동·외출 2. 항목마다 브랜드, 가격, 규격, 특징 태그, 메모, 사료는 kg당 가격.
- **필터·정렬·보기** — 분류 칩(건수 표시), 반려종 칩(강아지 11·고양이 13·공용 2), 검색(제품·브랜드·특징·메모·규격), 정렬(기본/가격 낮은 순/높은 순), `카드 ↔ 목록표` 전환, **CSV 내보내기(UTF-8 BOM, 지금 걸러진 목록, 8열)**.
- **사료 1일 실제 급여 비용 계산기 (Doherty 2016, Can Vet J 57(7):785-787 방식)**
  - 입력: 포대 가격(원) · 포대 무게(kg) · 반려동물 몸무게(kg) · 하루 급여량(g). 카탈로그 사료 10종 불러오기.
  - 즉시 산출: **1일 급여비 · 월(30일) 사료비 · kg당 가격 · 100g당 가격 · 한 포대 소진 일수 · 연간(365일) 사료비**.
  - 급여량 제안: RER `70×체중^0.75` × 생활 유형 계수(중성화 성견 1.6·미중성화 성견 1.8·활동적 성견 2.0·중성화 성묘 1.2·미중성화 성묘 1.4·노령 1.4) ÷ 사료 열량(kcal/100g, 기본 350) → g 제안·적용.
  - 잘못된 입력은 문제와 복구 방법을 문구로 안내(`예: 32000 / 2 / 120`).
- **처방식 vs 프리미엄 사료 가성비 비교** — A(처방식)·B(프리미엄 스토어) 각각 이름·가격·무게·급여량을 넣어 하루·한 달·1년 비용과 연간 차액(하루·한 달·1년) 표시. 기본값: A 48,000원/3kg/120g vs B 42,000원/2kg/120g → A가 1년 219,000원 저렴.

### 3. 동물병원 · 펫호텔 & 몇도냥 케어수첩 (병원·호텔 탭)
- **동물병원 고르는 기준** — 24시 응급 병원 5항목(야간 전담 수의사·장비·할증 안내·이동 시간·연계 병원), 일반 병원 5항목(예상 견적·항목별 영수증·접종 기록·외부 검사·정기 검진 주기).
- **펫호텔 위탁 전 체크리스트 12가지** — 동물위탁관리업 등록, CCTV, 개별 룸, 예방접종 기준, 외부 기생충·심장사상충, 응급 연계 병원, 사료·약, 산책·놀이, 냉난방·소독, 견학, 요금·보상 규정, 상태 사진. 진행률 저장·초기화.
- **공공데이터 동물병원 조회 `15154952`** → `https://apis.data.go.kr/1741000/animal_hospitals/info` (`returnType=json`, `cond[SALS_STTS_CD::EQ]=01`, `cond[ROAD_NM_ADDR::LIKE]`, `cond[BPLC_NM::LIKE]`). 키가 없거나 실패하면 샘플 3곳.
- **24시 동물병원 17곳 · 펫호텔·위탁 4곳 샘플 디렉터리** — 공개 자료(2026-12 확인)의 주소·전화·운영 메모, 종류 필터, 네이버 지도 검색 링크. 방문 전 전화 확인 안내.
- **몇도냥 체온·건강 수첩** (localStorage `petlife_hub_v1`, 서버 전송 없음)
  - **반려동물 프로필**: 이름·종(개/고양이)·품종·생년월일/나이·몸무게(kg)·몇도냥 칩 번호, 여러 마리 등록·수정·선택·삭제(연쇄 기록 경고).
  - **체온 기록**: 측정 시각(datetime-local)·체온(℃)·측정 부위(귀·겨드랑이·직장·기타)·메모. **38.0~39.2℃ 정상 / 39.3℃ 이상 발열 / 37.9℃ 이하 저체온** 자동 배지 판정, 최신 체온 요약, 목록 삭제, 30~45℃ 범위 검증.
  - **예방접종·구충 일정**: 종류(예방접종·내부 구충·외부 구충·심장사상충·정기 검진), 이름, 예정일, 반려동물 → `D-N` / `오늘 (D-0)` / `D+N 지남` 배지, 완료 토글, 삭제.
  - **월간 반려동물 가계부**: 기준 월(`month`), 날짜·항목(사료·간식·병원·용품·호텔·기타)·금액·메모·반려동물 추가/삭제, **총 지출·기록 수·하루 평균(그 달 일수 기준)·가장 큰 항목·항목별 막대**.
  - **JSON 백업·복원·전체 삭제** — 백업 파일에 서비스키 없음, 배열 누락·깨진 JSON은 사유를 알리고 거부, 복원·전체 삭제 전 `<dialog>` 확인.

### 4. 근거 · 오픈소스 & 안전 가이드 (근거·가이드 탭)
- **논문 5편** (PMC 원문 링크·서지·요약)
  1. Lee JE (2025) *How pet food selection attributes influence customer satisfaction and loyalty: evidence from South Korea* — Front Nutr 12:1576518 · PMC12343553
  2. Rah H, Choi SH (2023) *Are Veterinary Costs and Socioeconomic Status Risk Factors for Companion Animal Relinquishment in the Republic of Korea?* — Animals 13(21):3406 · PMC10647300
  3. Noonan A (2024) *Cost of owning a pet* — Can Vet J 65(11):1197–1201 · PMC11486100
  4. Doherty C (2016) *Veterinary diet pricing: Competing with the pet food store* — Can Vet J 57(7):785–787 · PMC4904820
  5. Schleicher M, Cash SB, Freeman LM (2019) *Determinants of pet food purchasing decisions* — Can Vet J 60(6):644–650 · PMC6515811
- **참고 오픈소스 5곳** (2026-12-26 GitHub 확인): `ahmed-husssain/Petcare`(FurShield, PHP), `Tharaka4452/Pet-Care-Management-System`(JS, MIT), `KhandakerFahim/PawConnect--a-pet-care-platform`(Java), `HasibNirjhar07/pet-care`(JS, MIT), `jhasabhishek17/PetPaws`(JS).
- **동물보호법 기반 합법 분양 안내 4카드** — ① 영업 허가·등록(동물생산·수입·판매·장묘 허가제, 전시·위탁관리(펫호텔)·미용·운송 등록제, 무허가 2년 이하 징역 또는 2천만원 이하 벌금) ② 판매 규칙(2개월령 미만 판매 금지, 구매자 명의 동물등록 후 판매, 거래내역 월 신고, 12개월령 미만 교배·출산 금지) ③ 가정분양 사기 주의 ④ 입양 후 동물등록(30일 이내). 근거 조문(법 제69·73·78·79·80조, 시행령 제10조)과 확인처(1577-0954) 안내.

### 소개 페이지 (`intro.html`)
- 13개 섹션(첫 화면 · 문제 제기 · 품종·입양 · 사료·용품 · 급여비 계산 · 병원·호텔 · 몇도냥 수첩 · 모바일·설치 · 근거 · FAQ 7문항 · 마무리 CTA), 실제 앱 스크린샷 16장(`assets/intro/shot-*.png`), Doherty(2016) 인용과 하루 120g 기준 비용 예시 표.

## 데이터·면책

- 사료·용품 가격은 2026년 12월 국내 온라인 판매가를 참고한 추정치, 품종·양육비·유전병 정보는 일반 자료 정리, 24시 병원·펫호텔 디렉터리는 공개 자료에서 확인한 내용(2026-12)입니다. 실제 가격·운영 시간·요금은 달라질 수 있습니다.
- 기록(프로필·체온·일정·가계부·체크리스트)과 서비스키는 이 기기의 브라우저 localStorage에만 저장됩니다.
- 공공데이터 API는 브라우저에서 직접 호출합니다(data.go.kr은 CORS 허용). 서비스키가 없거나 실패하면 샘플 프리뷰를 보여 줍니다. 시도 코드는 국가동물보호정보시스템 변경에 따라 달라질 수 있어 결과가 없으면 전국으로 조회합니다.

## 검수

| 검수 | 결과 | 로그 |
|---|---|---|
| 로컬 Playwright 전수 테스트 (`tmp-petlife-local-test.py`) | **230 / 230 통과** | `assets/test/local-test.log` |
| 소개 페이지 테스트 (`tmp-petlife-intro-test.py`) | **42 / 42 통과** | `assets/test/intro-test.log` |
| PC 단독 HTML `file://` 테스트 (`tmp-petlife-standalone-test.py`) | **24 / 24 통과** | `assets/test/standalone-test.log` |
| 앱 모음 허브 테스트 (`tmp-petlife-hub-test.py`) | **14 / 14 통과** | `assets/test/hub-test.log` |
| GitHub Pages 라이브 테스트 (`tmp-petlife-live-test.py`) | **45 / 45 통과** | `assets/test/live-test.log` |
| `impeccable detect --json` | index 0 · intro 0 · 폴더 0 · 단일 HTML 0 · 허브 0 | — |

로컬 테스트 범위: 기본 렌더·PWA(manifest·SW active·아이콘 200·설치 버튼)·라이트 고정·외부 요청 0 / 품종 추천(강아지·고양이 조건, 적합도 100%·이유 칩, 초기화)·품종 필터 / 카탈로그 필터·검색·정렬·카드↔목록표·CSV(BOM·헤더·행수·내용) / 급여비 계산(1,920원·57,600원·16.7일 등)·잘못된 입력 에러·급여량 제안(107g)·비교 요약(219,000원·832,200원) / 체크리스트 12·8항목·새로고침 유지·초기화 / 공공데이터 목 응답(파라미터 검증: `upkind`·`state`·`upr_cd`·`care_nm`·`cond[...]`), 키 오류·네트워크 실패 안내, 키 없으면 샘플, 키 디코딩 저장·삭제 / 수첩(반려동물 등록·수정·삭제, 체온 경계값 37.9/38.0/39.2/39.3/39.6·오류 검증·다른 반려동물 분리·삭제, 일정 D-7·D+1 지남·오늘·완료·삭제, 가계부 총액·하루 평균·최대 항목·막대·월 전환·삭제·새로고침 유지) / JSON 백업(키 미포함)·깨진/형식 오류 거부·전체 삭제 확인·복원·반려동물 연쇄 삭제 / 디렉터리 21곳·지도 링크 25개 / 논문 5편·오픈소스 5곳·법령 카드 / 탭 키보드 이동·헤딩 단계·입력 라벨·대비 AA / 1440·1024·768·390·320px 넘침 0·목록표 내부 스크롤·터치 타깃 44px·긴 값 최악 데이터.

## 파일 구조

```
projects/petlife-hub/
├─ src/part1_head.html   ← CSS (토큰·컴포넌트·브레이크포인트)
├─ src/part2_body.html   ← 4탭 마크업
├─ src/part3_js.html     ← 데이터(품종 16·카탈로그 26·디렉터리 21·논문/오픈소스/법령) + 로직
├─ build.py              ← index.html 조립 · 단독 HTML · --deploy(저장소로 복사)
├─ index.html            ← 빌드 결과 (약 189 KB)
├─ intro.html            ← 소개 페이지 (실제 스크린샷 16장)
├─ manifest.json · sw.js ← PWA (petlife-hub-v1)
├─ icons/                ← icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png
├─ assets/intro/         ← 소개 페이지용 스크린샷 (shot-*.png)
├─ assets/live/          ← 라이브 스크린샷 (live-desktop-1440·live-mobile-390·live-intro-1440 등) + live-backup.json · live-catalog.csv
├─ assets/test/          ← 테스트 로그·검수 캡처·백업 샘플
└─ README.md
downloads/펫라이프_허브.html        ← PC용 단독 HTML (약 197 KB)
hakmin0509.github.io-repo/petlife-hub/  ← 배포 저장소 사본 (index·intro·manifest·sw·icons·assets·README)
```

## 테스트 재현

```bash
cd /workspace/projects/petlife-hub && python3 build.py            # index.html + /workspace/downloads/펫라이프_허브.html
python3 build.py --deploy                                          # 저장소 petlife-hub/ 로 복사 (README·assets 포함)
export LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu
export FONTCONFIG_FILE=/workspace/tmp-plush-fonts.conf
python3 /workspace/tmp-petlife-local-test.py        # 로컬 230
python3 /workspace/tmp-petlife-intro-test.py        # 소개 42
python3 /workspace/tmp-petlife-standalone-test.py   # 단독 HTML 24
python3 /workspace/tmp-petlife-hub-test.py          # 허브 14
python3 /workspace/tmp-petlife-live-test.py         # 라이브 45 + assets/live 스크린샷
python3 /workspace/tmp-petlife-hub-update.py        # 허브 카드 재반영(멱등)·DOM 재집계
```

- 라이브 필수 스크린샷: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-intro-1440.png` (추가: `live-shop-1440`, `live-calc-1440`, `live-temp-1440`, `live-directory-1440`, `live-hub-card-1440`, `live-mobile-temp-390`, `live-mobile-calc-390`, `live-intro-390`, `live-intro-full-1440`).
- 라이브 검증 요지: 앱·소개·manifest·sw·아이콘·소개 이미지 HTTP 200, 라이브 본문 = 저장소 파일 바이트 일치, SW `activated|…/petlife-hub/sw.js`, 캐시 `petlife-hub-v1`, 추천 3종·급여비 1,920원·비교 219,000원·CSV BOM·체온 39.4 발열/38.5 정상·가계부 32,000원·샘플 프리뷰·JSON 백업·390 저체온 판정·허브 카드 45장·콘솔 에러 0.
