# 건물관리 통합 매니저 (BuildingOps) v1.0

소형 건물주·관리소장·상가/원룸 관리 실무자를 위한 무료 건물관리 웹앱(PWA)입니다.

- 라이브 앱: https://hakmin0509.github.io/building-ops/
- 소개 페이지: https://hakmin0509.github.io/building-ops/intro.html
- PC 단독 HTML: `/workspace/downloads/건물관리_통합_매니저.html`
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (사업 카테고리, `data-building-ops="1"`)

## 주요 기능

### 1. 대시보드 · 호실 관리
- 건물 전환·추가·정보 수정·삭제 (샘플 2동 탑재: 군포 하우스온 상가빌딩 6호실, 산본 리버 원룸텔 6호실)
- KPI 4개: 입주율(%), 이번 달 수납률(%·금액), 미납/만기임박 건수, 미해결 시설 민원 건수
- 호실 필터 5개(전체·입주·공실·미납·만기임박), 호실 추가/수정/삭제 모달
- 호실별 원클릭 수납 완료 토글, 월세·관리비 안내 / 만기 확인 카톡 문구 1탭 복사

### 2. 수납 · 임대차 장부
- 월 선택(`input[type=month]`) + 이번 달/지난달 버튼, 호실별 월세·관리비·합계·납부 상태(완납/부분납/미납)
- 만기 D-Day 리스트(D-90 노랑 / D-30 빨강 / 만기 경과 강조 배지)
- 미납·만기 대상자 카톡 안내문 미리보기 + 1탭 복사(미리보기와 클립보드 문자열 일치)
- 장부 CSV 내보내기(UTF-8 BOM, 엑셀 한글 안 깨짐)
- 부분납은 합계의 50%를 수납액으로 계산, 공실은 청구 제외

### 3. 시설 민원 · 예방점검
- 하자·민원 티켓 보드: 접수 → 진행 중 → 완료 상태 변경, 긴급/일반/예방, 호실·담당업체·수리비·메모, 새 민원 등록/삭제
- 예방점검 체크리스트: 승강기 안전점검(30일), 소방시설 작동기능점검(365일), 저수조 청소(180일), 보일러·배관 동파 점검, 옥상 방수·곰팡이 점검, 전기안전점검, 공용부 소화기·비상유도등 점검
- **가까운 점검 묶기(클러스터링)** 추천 배너: 30일 이내 도래 점검 2건 이상이면 자동 표시. 출장비 절감액(회당 8만원 가정)과 점검비 합계 계산, "한 번에 완료 처리"로 일괄 완료·다음 예정일 자동 갱신
- 개별 "점검 완료" 1탭 처리, 점검 항목 추가/삭제

### 4. 근거 · 논문
- De Santis & Rossini (2025), *Journal of Civil Engineering and Management* — https://doi.org/10.3846/jcem.2025.24957 (예방정비 작업 클러스터링, 운영 중단·작업일 58.9% 절감)
- Mahabir & Pun (2022), *Industrial Engineering and Management Journal* — https://doi.org/10.47412/pnyo5452 (ISO 41001:2018 기반 CMMS·티켓 수명주기)
- González-Domínguez et al. (2020), *Applied Sciences* — https://doi.org/10.3390/app10155263 (상태 저하 한계 기반 주기적 예방점검)
- ISO 41001:2018, GitHub 오픈소스 `ryjord/Apex-FM`·`open-condo-software/condo`(둘 다 MIT 라이선스)
- 데이터는 브라우저 localStorage에만 저장(서버 전송 없음) 안내

## 디자인·기술 원칙
- 라이트 모드 고정(`color-scheme: light`, `<meta name="color-scheme" content="light">`, 다크모드 분기 없음)
- 클린 슬레이트/웜 그레이 + 딥 네이비(`#1F3A5F`) 단일 포인트
- 모바일 1열 우선: 390/320/768/1024/1440 가로 넘침 0, 터치 타깃 44px 이상
- 직접 그린 SVG 심볼 아이콘 + `manifest.webmanifest` + `sw.js` + 아이콘 192/512/maskable/180
- 애드센스: `ca-pub-8297080251593582` 메타·스크립트 포함, `ins.adsbygoogle` 슬롯은 대시보드 하단 **1곳만**. `data-ad-slot`은 승인 후 지정할 때까지 두지 않고 `push({})`도 호출하지 않아 콘솔 오류가 나지 않음 (단독 HTML에서는 스크립트·슬롯 제거)
- 데이터 저장: `localStorage` 키 `buildingops.v1` 자동 저장 + "샘플 데이터로 초기화"(확인 모달)

## 폴더 구조
```
projects/building-ops/
  src/part1_head.html   스타일·헤드
  src/part2_body.html   마크업(헤더·4탭·모달·스프라이트)
  src/part3_app.html    앱 로직(상태·렌더·이벤트)
  build.py              index.html 결합 + PC 단독 HTML 생성 + --deploy
  intro.html            소개 페이지(11개 섹션, 라이브 스크린샷, 광고 슬롯 없음)
  manifest.webmanifest · sw.js
  icons/                icon.svg, icon-180/192/512, icon-maskable-512
  assets/intro/         소개 페이지용 라이브 화면(shot-*.jpg)
  assets/live/          라이브 스크린샷(live-*.png)
  tools/make_icons.py   아이콘 생성
  tools/update_hub.py   앱 허브 카드·아이콘·sitemap 반영(1회 실행 완료)
  tests/                local_test.py, detect_local.py, live_shots.py, live_test.py
  docs/app-list-entry.md  memory/topics/app-hub/docs/app-list.md 반영용 항목
```

## 빌드·배포
```bash
cd /workspace/projects/building-ops
python3 build.py            # index.html + /workspace/downloads/건물관리_통합_매니저.html
python3 build.py --deploy   # /workspace/hakmin0509.github.io-repo/building-ops/ 로 복사
```

## 검증 결과
- 로컬 Playwright 전수 검사(`tests/local_test.py`): **250/250 통과** — CRUD, 건물 전환, 수납 토글, 카톡 복사 클립보드 일치, CSV 다운로드(BOM·행 수), 티켓 상태 변경, 예방점검 완료·클러스터링, 새로고침 유지, 1440/1024/768/390/320 넘침 0, 터치 타깃 44px, 콘솔 오류 0, PC 단독 HTML(`file://`) 전수 검사 포함
- `impeccable detect --json`(로컬 `index.html` 대시보드·장부·시설·근거·모달 1440/390 + `intro.html`): **0건**
- 라이브 검증(`tests/live_test.py`) 결과와 스크린샷: 아래 "라이브 검증" 절 참고

## 라이브 검증 (2026-12-28)
(테스트 후 기입)
