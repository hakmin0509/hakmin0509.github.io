# 보증서 & A/S 알리미 (`warranty-keeper`)

집 안 가전·가구의 **무상보증 만료일**, **공정거래위원회 기준 부품보유기간**, **유상수리 후 2개월 무상 재수리 보증**을 한곳에서 세어 주는 무료 웹앱(PWA)입니다. 영수증·정격라벨 사진과 시리얼을 기기 안(IndexedDB)에 보관하고, 만료 30일·7일 전 캘린더 알림 파일(`.ics`)을 만들어 줍니다.

- 앱: https://hakmin0509.github.io/warranty-keeper/
- 소개: https://hakmin0509.github.io/warranty-keeper/intro.html
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (유틸/게임)
- PC용 단일 HTML: `/workspace/downloads/보증서_AS_알리미.html` (`file://`에서 그대로 열림)

## 화면 (탭 4개)

| 탭 | 내용 |
|---|---|
| **내 보증서** | 요약 타일(전체 등록·무상보증 유효·30일 이내 만료 임박·만료됨), 상태 필터 칩 + 검색, 예시 보증서 3개(예시 지우기/복원), 보증서 카드(무상보증 진행 막대·D-day·부품보유기간·시리얼·사진 썸네일), 제품 추가/수정 모달 |
| **수리 이력 & 2개월 체크** | 유상수리 후 2개월(60일) 무상 재수리 보증 D-day 카드(돌려받을 수리비 표시), 제품별 수리 기록 목록, 수리 기록 추가 모달(제품·수리일·부위·유상/무상·비용·메모) |
| **고객센터 & 분쟁 기준** | 주요 제조사 고객센터 9곳(`tel:` 바로 걸기 + 홈페이지), 품목별 무상보증·부품보유기간 표(공정위 별표 Ⅲ), 영수증 분실 대처 7단계 |
| **학술 근거 & 설정** | 해외 논문 3편 + 공정위 기준 + 오픈소스 2건(자세히 보기 다이얼로그, 원문 링크), JSON 백업 내보내기/가져오기, 전체 지우기, 저장 위치 안내 |

## 계산 기준 (공정거래위원회 「소비자분쟁해결기준」, 시행 2025. 12. 18., 고시 제2025-14호)

- **기산**: 구입일(영수증 있음) 또는 **제조일 + 3개월**(품질보증서·영수증 분실 등으로 판매일 확인 곤란 시). 무상보증 만료일 = 기산일 + 무상보증 개월 수(기본 1년, 2년·3년·직접입력 가능).
- **품목 분류 → 부품보유기간 자동**(별표 Ⅲ, 제조일 기산): TV/냉장고 9년, 에어컨/보일러 8년, 세탁기/청소기/정수기 7년, 컴퓨터/스마트폰 4년, 가구/기타 5년(별도 기간이 정해지지 않은 품목). 무상보증 기본값은 1년으로 채우고 직접 바꿀 수 있음.
- **유상수리 2개월**(「소비자기본법 시행령」 별표 1 제1호 다목): 유상수리일 + 2개월까지 같은 부위에 종전과 같은 고장이 재발하면 무상 재수리, 수리 불가 시 받은 수리비 환급.
- **.ics 알림**: 만료 30일 전·7일 전·만료일(이미 지난 날짜는 건너뜀) 일정을 `text/calendar`로 내려받아 캘린더에 추가. 만료된 보증서는 버튼 비활성.

## 데이터·개인정보

- 모든 기록과 사진은 이 기기 브라우저의 **IndexedDB `warranty_keeper_db_v1`**(`state` 스토어, 키 `app`)**에만** 저장됩니다. 서버·계정·광고 없음.
- IndexedDB를 쓸 수 없는 환경(일부 `file://` 등)에서는 자동으로 `localStorage`(`warranty_keeper_state_v1`)로 대체합니다.
- 사진은 긴 변 1280px 이하·JPEG 품질 0.82로 줄여 저장합니다.
- JSON 백업(내보내기/가져오기)에 사진(data URL)까지 포함됩니다. 전체 지우기는 확인 다이얼로그 후 실행.

## 파일 구성

```
warranty-keeper/
├── index.html        앱 본체(HTML+CSS+JS 단일 파일, 외부 라이브러리 0)
├── intro.html        소개 페이지(실제 앱 스크린샷 390/1440)
├── manifest.json     PWA(scope/start_url: /warranty-keeper/, display: standalone)
├── sw.js             서비스워커 warranty-keeper-v1 (범위 한정, 네트워크 우선)
├── icons/icon-180·192·512.png
└── assets/           intro.html 용 앱 스크린샷 4장
```

작업 폴더: `/workspace/work/warranty-keeper/` (소스 `app/`, `make_icons.py`, `build_standalone.py`, `update_hub.py`, `tests/`, `screenshots/`)

## 근거

1. Riley, B. K. (2019), *Villanova Law Review* 64(2) — https://digitalcommons.law.villanova.edu/vlr/vol64/iss2/4
2. van den Berge, R., Magnier, L., & Mugge, R. (2023), *Journal of Industrial Ecology* 27(3) — https://doi.org/10.1111/jiec.13372
3. Lee, H.-T., & Venkataraman, S. (2022), *Journal of Marketing Research* — https://doi.org/10.1177/00222437211056911
4. 공정거래위원회 「소비자분쟁해결기준」 — https://www.law.go.kr/LSW/admRulInfoR.do?admRulSeq=2100000270136
5. NoyaAdivi/keeply (MIT) — https://github.com/NoyaAdivi/keeply
6. Erhanalp35/Warranty-Tracker (MIT) — https://github.com/Erhanalp35/Warranty-Tracker

## 검수

- `impeccable detect --json index.html` → **0 defects**, `intro.html` → **0 defects**
- 로컬 Playwright 종합 테스트 **291/291**: 제품 CRUD·검증, 제조일+3개월 계산, 품목별 부품보유기간, IndexedDB 사진 저장·새로고침 유지, `.ics` 내용(30일·7일 전 날짜), 2개월 유상수리 D-day(활성/지난 것/무상 제외), 고객센터 tel 9개·웹링크 9개, 기준 표 12행·7단계, 근거 링크 6개, JSON 백업·복원·잘못된 파일 오류, 삭제 확인·연쇄 삭제, 320/390/768/1024/1440 가로 넘침 0, WCAG AA 대비 위반 0, PWA 설치 가능성 오류 `[]`, 콘솔 오류 0
- PC 단일 HTML(`file://`) 테스트 **19/19**
- intro.html 로컬 테스트 **38/38** (5개 해상도 넘침 0·대비 0·이미지 로드·링크)
- 라이브(GitHub Pages) 스모크 **40/40** — 라이브 스크린샷: `work/warranty-keeper/screenshots/live-desktop-1440.png`, `live-mobile-390.png`, `live-intro-1440.png`
