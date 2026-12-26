# 🧳 외국인 렌탈 스튜디오 (K-Rental Ops)

방한 외국인 관광객 대상 소자본 렌탈 사업(짐 보관·보조배터리·인스탁스·K-POP 응원봉/폰·다이슨/마사지기·유모차·한복)을 운영하는 사장님용 올인원 웹앱.

| 구분 | 주소·경로 |
|---|---|
| 라이브 앱 | https://hakmin0509.github.io/k-rental-ops/ |
| 소개 페이지 | https://hakmin0509.github.io/k-rental-ops/intro.html |
| 배포 저장소 | `/workspace/hakmin0509.github.io-repo/k-rental-ops/` |
| 프로젝트 폴더 | `/workspace/projects/k-rental-ops/` |
| PC 단독 HTML (`file://`) | `/workspace/downloads/외국인_렌탈_스튜디오.html` |
| 앱 허브 카드 | `/workspace/hakmin0509.github.io-repo/apps/index.html` (사업, 전체 47·사업 6) + `sitemap.xml` |

- 피클 미니앱 등록 없음. 외부 라이브러리 0, 외부 요청 0, 라이트 모드 고정(`color-scheme: light`, `prefers-color-scheme` 규칙 없음).
- 기록(대여 대장·체크리스트·매장 문구)은 이 기기 브라우저 `localStorage`(`k-rental-ops.v1`)에만 저장되고 외부로 전송되지 않음.

## 파일 구성

```
projects/k-rental-ops/
  src/part1_head.html   디자인 토큰·CSS (네이비 #1E3A8A · 에메랄드/앰버 배지 · #F7F8FA 배경)
  src/part2_body.html   앱 바·하단 탭 바·4개 패널·다이얼로그·토스트·A4 인쇄 시트
  src/part3_js.html     데이터(18종·4개 국어 카드·체크리스트)·전 기능 스크립트
  build.py              index.html 조립 + 단독 HTML + --deploy 시 저장소 복사
  icons/                icon-192.png · icon-512.png · icon-maskable-512.png · icon.svg · make_icons.py
  manifest.json         id/start_url /k-rental-ops/ · 아이콘 3종 · theme #F7F8FA
  sw.js                 서비스워커 k-rental-ops-v1 (네트워크 우선, 오프라인 캐시)
  intro.html            소개 페이지 (실제 화면 스크린샷 13장, 섹션 11개, FAQ 8개)
  assets/intro/         소개용 스크린샷 17장 (1440·390)
  assets/live/          라이브 검증 스크린샷·CSV·JSON (필수 3장: live-desktop-1440, live-mobile-390, live-intro-1440)
  assets/test/          각 테스트 로그·결과물(CSV·JSON·PDF·해상도별 캡처)
  README.md
```

## 탭 4개와 기능

### 1. 수익·시세 — 렌탈 18종 시세표 + 샵인샵 수익 시뮬레이터
- **18종 카탈로그**: 당일 짐 보관, 60,000mAh 파워뱅크, 인스탁스 미니 에보, DJI 오즈모 액션캠, 고프로 액션캠, K-POP 공식 응원봉, 갤럭시 S25/S26 울트라, 다이슨 에어랩, 프리볼트 드라이어, 풀리오 종아리 마사지기, 휴대용 유모차, 휴대용 카시트, 폴딩 휠체어, 유아 웨건, 롤레이터, 여행용 아기침대, 한복 1벌, 한복 액세서리 세트.
- 항목마다 **초기 매입비 · 1일 권장 대여료 · 권장 보증금 · 손익분기 대여일수(매입비 ÷ 일 대여료, 소수 1자리) · 파손/분실 리스크 등급(하·중·상) · 서울 시세 참고 · 운영 팁**.
- 카테고리 칩 8종 + 전체, 초기 투자비 필터(10만 미만 / 10만~30만 / 30만~50만 / 50만 이상), 검색, 정렬 5종(추천·대여료↑↓·매입비↑·손익분기↑), **카드 ↔ 목록표** 전환, **CSV 내보내기(UTF-8 BOM, 현재 필터·정렬 반영, 10열)**.
- **수익 시뮬레이터**: 품목 선택(선택 시 1일 단가 자동) · 보유 대수 · 일 평균 대여율(%) · 1일 단가 · 월 고정비 입력 → 초기 투자금, 일 예상 매출, 월 예상 매출(×30), 월 순이익, **원금 회수 기간(개월, 1자리)**, 12개월 예상 순이익. 순이익 ≤ 0이면 「회수 불가」, 초기 투자 0이면 「즉시 회수」. 보증금은 매출에서 제외.
  - 예: 인스탁스 미니 에보 4대 · 60% · 8,000원 → 초기 876,000원, 일 19,200원, 월 576,000원, 회수 1.5개월, 12개월 6,912,000원.

### 2. 대여 대장 — 대여 · 보증금 · 반납 관리
- 기록 항목: 손님 이름, 국적, **여권 뒤 4자리(••••마스킹 — 저장도 4자리만)**, 연락 수단(WhatsApp·LINE·카카오톡·WeChat·이메일·기타), 연락처, 품목(18종 + 기타 직접 입력), 대여일, 반납 예정일, 대여료, 보증금(현금/카드), 상태(대여 중 / 반납 완료 · 보증금 환불 / 연체·확인 필요).
- 품목·날짜를 고르면 **대여료 = 1일 대여료 × 일수(달력 날짜 모두 포함)** 와 권장 보증금이 자동 입력.
- 요약 4종: 대여 중(+연체 건수), 오늘 반납 예정, 이번 달 대여 매출, **보증금 보관 총액(대여 중+연체)**.
- **오늘 반납 예정 행 강조(`is-due`) + 「오늘 반납」 배지**, 반납일이 지난 대여 중 행 「반납일 지남」 배지.
- 행 동작: 반납 완료 · 보증금 환불 / 연체 표시 / 대여 중으로 / 삭제(확인 다이얼로그). 상태 필터(전체·대여 중·반납 완료·연체).
- **JSON 백업 내보내기 · 복원**(형식 검증·정제, 복원 전 확인, 깨진 파일 거부) · 전체 삭제(확인). 새로고침 후에도 유지.

### 3. 4국어 응대 — 카운터 보여주기 카드 4종 + 입점 문구 생성기
- **응대 카드 4종**(한국어 / English / 日本語 / 中文(繁體) 전환, 선택 언어 저장): ① 대여 및 보증금 안내(반납 시 전액 환불) ② 여권/연락처 확인 요청(사본 미보관) ③ 반납 시간·연체료 ④ 기기 작동/파손 주의(100Wh 초과 배터리 기내 반입 제한). 큰 글씨(본문 clamp 19~25px).
- **입점 문구 생성기**: 매장명(기본 오장동 91플러스)·위치·대여 품목·요금·운영 시간·추가 안내 입력 → 영어·일본어·중국어(번체) 소개 + 이용 4단계 + 주의사항 4줄 자동 생성. 시세표 품목 담기, 입력 즉시 반영, **원클릭 복사**(클립보드+폴백), **`@media print` A4 매장 안내판 인쇄**(조작부 숨김·3개 언어 출력). 입력값 기기 저장.

### 4. 운영·가이드 — 체크리스트 · 플랫폼 비교 · 법적 안내 · 출처
- **출고/반납 6단계 체크리스트**(작동 확인→사진 촬영→충전 상태→구성품 확인→보증금 수령→반납 확인 후 환불), 진행률 `n / 6`, 초기화, 상태 저장.
- **입점 플랫폼 비교표**(로카로라 / KPLANZ / APIOZ, 9개 항목) + 각 공식 페이지 링크.
- **면책·법적 안내 4항목**: 여권·개인정보(뒤 4자리만·사본 미보관·기기 저장), 전자기기 KC 인증, 리튬배터리 기내 반입(100Wh 이하 기내만·100~160Wh 승인·160Wh 초과 금지, 60,000mAh ≈ 222Wh), 참고 추정치.
- **참고 출처 8곳**(로카로라 파트너·콘서트·즉석카메라, KPLANZ 이동보조·뷰티유아·FAQ, APIOZ 사무실 짐보관·짐배송).

## 데이터 기준 (2026-12 공개 자료, 검색으로 확인)

- **로카로라(LOCARORA) 파트너**(https://partner.locarora.com/ko): 입점비 0원·월 이용료 0원·판매수수료 0원, NET 공급가 정산, 8개 언어 자동 번역, 해외 결제·환율 처리, 이용 종료 예약 다음 달 10일 입금, 예약 대기→일정·재고 확인→확정, 신청~검토 영업일 1~3일, 평균 4.6일 첫 거래. 예약 고객 언어 일본어 46%·한국어 37%·영어 14%·중국어(번체) 4%, 매장과 다른 언어 64%(2026-12-03 집계).
- **로카로라 시세**: Fantory K-POP 공식 응원봉 14,800원/1일(2일 19,800·3일 24,800), 갤럭시 S24·S25·S26 울트라 홍대 19,800원/일(콘서트장 수령 34,800원/일), 원데이카메라 인스탁스 미니 에보 7,175원~/일(미니에보 시네마 16,260원~), 모도랩 DJI 오즈모 액션 6 11,385원~/일, Fantory 콘서트장 짐 보관 8,000원~.
- **KPLANZ**(visit.kplanz.com): 홍대입구역 3번 출구 연결, 최소 2박 3일(달력 날짜), RYAN Prime Lite 유모차 15,000원/일·보증금 150,000원, 접이식 수동 휠체어 15,000원/일·보증금 150,000원, Keeve KV-R1 롤레이터 21,000원/일·보증금 300,000원, Rollz Motion 2 38,000원/일, 유아 웨건 Pompolarr N2 26,000원/일·보증금 300,000원, SoonSung Billy·Joie Steadi 카시트 10,000원/일, BabyBjörn Travel Cot Light 15,000원/일, Upang UV 젖병소독기 15,000원/일, 다이슨 에어랩 11,000원~/일, 카메라·마사지기 보증금 150,000원·파워뱅크 50,000원, 예약금 20,000원(PayPal), 숙소 배송 편도 15,000~50,000원, 예약금 취소 5일 전 17:00 전액·2일 전 50%.
- **APIOZ**(apioz.co.kr): 짐 보관 캐빈 6,000원/짐·일·카고 9,000원/짐·일, 공항↔호텔 짐배송 30,000원~(S·M 평일), 역→호텔 20,000원~, 유모차(리안 그램·시크 나노5) 26,565원~/일, 유닉스 디오 폴드 프리볼트 드라이어 12,420원~/일, 풀리오 종아리 마사지기 15,525원~/일, 갤럭시 울트라 32,775원~/일, 호텔 15:00까지·에어비앤비·공항 30분 단위 수령, 호텔 반납 다음 날 13:00 이전.
- **한복남**: 경복궁점 촬영 패키지 43,800원, 한복 대여 18,900원~, 체험·헤어 스타일링 8,100원~.
- **매입비**는 일반 판매가 기준 추정치, 시세·수익은 참고용이며 계약 전 확인이 필요하다고 앱·소개 페이지 양쪽에 명시.
- 리튬배터리 기준: 100Wh 이하 기내 반입(1인 최대 5개), 100~160Wh 항공사 승인, 160Wh 초과 반입 금지. 60,000mAh × 3.7V = 222Wh(기내 반입 기준 초과).

## 검수 결과 (2026-12-26)

| 검수 | 스크립트 | 결과 | 기록 |
|---|---|---|---|
| 로컬 전수(기능·반응형·접근성) | `/workspace/tmp-krental-local-test.py` | **136 / 136** | `assets/test/local-test.log` |
| 소개 페이지(intro.html) | `/workspace/tmp-krental-intro-test.py` | **28 / 28** | `assets/test/intro-test.log` |
| PC 단독 HTML(file://) | `/workspace/tmp-krental-standalone-test.py` | **32 / 32** | `assets/test/standalone-test.log` |
| 앱 허브 카드·재집계 | `/workspace/tmp-krental-hub-test.py` | **14 / 14** | `assets/test/hub-test.log` |
| GitHub Pages 라이브 | `/workspace/tmp-krental-live-test.py` | **44 / 44** | `assets/test/live-test.log` |
| impeccable detect (63규칙) | `impeccable detect --json` | **0건** (src·index·intro·standalone·허브) | — |

주요 확인 항목:
- 시세표: 18종 카드, 카테고리 8종 칩(합계 일치), 투자비 필터(3/2종), 검색(1종·빈 상태), 정렬 5종 첫 품목, 목록표 18행, CSV BOM·19행·10열·쉼표 인용·필터 반영.
- 시뮬레이터: 파워뱅크 10대·50%·3,000원 → 590,000 / 15,000 / 450,000 / 450,000 / 1.3개월 / 5,400,000; 고정비 50,000원 → 400,000·1.5개월; 대여율 0% → 회수 불가; 인스탁스 10대·50% → 2,190,000 / 40,000 / 1,200,000 / 1.8개월; 대수 0 → 즉시 회수.
- 대여 대장: 빈 상태·검증 오류 5종(이름·여권 4자리·반납일 역전·대여료 숫자 등), 자동 대여료(같은 날 8,000 / 2일 30,000), 등록 3건 요약(대여 중·오늘 반납·이번 달 매출·보증금), 마스킹(••••AB12·저장도 4자리), 오늘 반납 강조, 반납 완료→보증금 차감, 연체 표시/되돌리기, 새로고침 유지, 필터 4종, 삭제 취소/확인, JSON 내보내기·복원(비정상 항목 정제)·잘못된 파일 거부·전체 삭제.
- 4국어: 4개 언어 × 카드 4종 전환·`lang` 속성·큰 글씨(≥19px)·선택 언어 저장. 입점 문구 3개 언어 생성, 매장명·품목 담기·추가 안내 반영/제거, 클립보드 복사, A4 인쇄 시트(`@media print`: 안내판만 block·앱 none, PDF 생성).
- 가이드: 6단계 체크 진행·저장·초기화, 비교표 3곳 4열, 법적 안내 4항목(100Wh·160Wh·222Wh), 출처 8곳(https·새 창).
- 접근성: 제목 단계 건너뜀 없음(4탭), 입력 라벨 연결, 명도 대비 위반 0(1440·390·320), 터치 타깃 ≥44px, 탭 화살표 이동.
- 반응형: 1440 / 1024 / 768 / 390 / 320 가로 넘침 0(4탭 모두), 1024+ 상단 탭·그 외 하단 탭 바, 320px 목록표는 표 내부만 가로 스크롤, 다크 설정에서도 배경 rgb(247,248,250)·colorScheme light.
- PWA: 로컬·라이브 SW `activated`(…/k-rental-ops/sw.js), manifest name·icons 3·start_url, 아이콘 4개 HTTP 200.
- 라이브: HTTP 200, 4xx/5xx 0, 외부 요청 0, 콘솔 에러 0, 허브 카드(사업 6·전체 47)·아이콘·링크.
- 소개: 섹션 11개, h1 1개, 이미지 13장 로드·alt, 앵커 7개, FAQ 펼침, 1440~320 넘침 0, 명도 대비·터치 타깃 통과.

필수 라이브 스크린샷:
- `assets/live/live-desktop-1440.png` — 라이브 1440 첫 화면(시세표)
- `assets/live/live-mobile-390.png` — 라이브 390 모바일(하단 탭 바)
- `assets/live/live-intro-1440.png` — 라이브 소개 페이지 1440 첫 화면

그 밖에 라이브 화면: `live-rentals-1440.png`, `live-rentals-list-1440.png`, `live-counter-1440.png`, `live-listing-1440.png`, `live-guide-1440.png`, `live-platforms-1440.png`, `live-sim-1440.png`, `live-table-1440.png`, `live-mobile-rentals-390.png`, `live-mobile-counter-390.png`, `live-mobile-guide-390.png`, `live-hub-card-1440.png`(`live-hub-1440.png`), `live-catalog.csv`, `live-backup.json`.

## 빌드 · 배포 · 테스트 재실행

```bash
# 빌드( index.html + 단독 HTML ) — 저장소 복사는 --deploy
cd /workspace/projects/k-rental-ops && python3 build.py --deploy

# 아이콘 재생성
python3 /workspace/projects/k-rental-ops/icons/make_icons.py

# 허브 갱신(멱등) — 전체 47·사업 6 재집계 + sitemap
python3 /workspace/tmp-krental-hub-update.py

# impeccable
cd /workspace && work/design-skills/impeccable/plugin/skills/impeccable/scripts/impeccable detect --json projects/k-rental-ops

# 테스트 (Playwright)
export LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu
export FONTCONFIG_FILE=/workspace/tmp-plush-fonts.conf
python3 /workspace/tmp-krental-local-test.py        # 136
python3 /workspace/tmp-krental-intro-test.py        # 28
python3 /workspace/tmp-krental-standalone-test.py   # 32
python3 /workspace/tmp-krental-hub-test.py          # 14
python3 /workspace/tmp-krental-live-test.py         # 44 (라이브)

# 소개용 스크린샷 재캡처
python3 /workspace/tmp-krental-shots.py
```

## 참고

- 앱 허브: 전체 47개(건강/운동 11 · 학습/코칭 5 · 유틸/게임 25 · 사업 6), 새 카드는 마지막 사업 카드(시내버스 자동점검 시스템) 뒤에 추가하고 DOM에서 카드 수를 다시 세어 칩·안내 문구·og를 맞췄다.
- `sw.js` 캐시 이름 `k-rental-ops-v1` (앞으로 내용을 바꾸면 버전을 올릴 것).
- 대여 대장의 예시 손님 이름·번호는 테스트용 가상 데이터다.
