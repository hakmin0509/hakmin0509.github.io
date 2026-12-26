# 하루 20분 교양 스터디 (Daily 20-Min Knowledge Lab) v1.0

> GitHub Pages 배포: 앱·허브·sitemap `3150367` · 라이브 검수 53/53 · 허브 전체 48(학습/코칭 6)

심심할 때 SNS 대신 하루 20분씩 꺼내 공부하는 **「하루 20분 교양 스터디 (Daily 20-Min Knowledge Lab)」** — 무료 웹앱. 외부 라이브러리 0의 단일 `index.html`(CSS·JS·데이터 내장) + `manifest.json` + `sw.js` + 아이콘 3종·svg + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/daily-knowledge/
- 소개: https://hakmin0509.github.io/daily-knowledge/intro.html
- PC용 단독 HTML: `/workspace/downloads/하루_20분_교양_스터디.html` (`file://`에서 열림 · manifest 링크 제거 · 서비스워커 등록 제거 · 192px 아이콘 data URI 인라인 · `standalone-file` 메타 · 소개 링크는 라이브 주소)
- 앱 모음 허브: https://hakmin0509.github.io/apps/ — **학습/코칭** 카테고리에 카드 추가(**DOM 재집계 전체 48 · 건강/운동 11 · 학습/코칭 6 · 유틸/게임 25 · 사업 6**), `sitemap.xml`에 앱·소개 URL 등록
- **피클 미니앱에는 등록하지 않음** — GitHub Pages + `/apps/` 허브 + PC HTML 전용
- 프로젝트 작업 폴더: `/workspace/projects/daily-knowledge/` · 배포 저장소 폴더: `/workspace/hakmin0509.github.io-repo/daily-knowledge/`

## 디자인

- **라이트 모드 고정** — `color-scheme: light`만 선언하고 `@media (prefers-color-scheme: dark)` 규칙은 소스·스타일시트 어디에도 없음(테스트 A15·A16).
- **시각 톤** — 지적인 에디토리얼 라이트 톤: 웜 페이퍼 배경 `#F8F7F4`, 카드 `#FFFFFF`, 딥 포레스트/에메랄드 포인트 `#0F766E` · 진한 강조 `#0A4A45` · 옅은 강조 `#E3F2EF`, 앰버 배지 `#7A5200`/`#FCEFCF`(경제·언어), 인디고 배지 `#3730A3`/`#E5E8FA`(역사·정치·기술), 에메랄드 배지 `#0A4A45`/`#E3F2EF`(심리·과학·철학), 위험 `#A3221A`/`#FBE6E2`(퀴즈 오답).
- **모바일 1열 우선** — 320~1023px은 완전 1열 + 하단 탭 바(4탭, 58px + safe-area), 1024px+는 상단 탭 + 최대 2열(주제 목록·추천 카드·노트 목록 2열, 패널 최대 1120px). 1440/1024/768/390/320px × 로드맵·20분 학습·노트·가이드·상세에서 가로 넘침 0(N01), 버튼·탭·칩·선지·링크 44px 이상(N06).
- **타입·접근성** — 본문 16px, 제목 `clamp()` + `text-wrap: balance`, 숫자 `tabular-nums`, 모든 입력 `<label>` 연결(O03), `role=tablist` 탭, `aria-live` 결과·토스트, 포커스 링 3px, 본문 대비 WCAG AA 통과(O01), 제목 단계 건너뜀 없음(O02), `prefers-reduced-motion`에서는 위치·크기 변화만 제거.
- **PWA** — `manifest.json`(id `/daily-knowledge/`, standalone, `#F8F7F4`), `sw.js`(캐시 `daily-knowledge-v1`, 같은 출처만 네트워크 우선·오프라인 폴백), 아이콘 `icon-192.png`·`icon-512.png`·`icon-maskable-512.png`·`icon.svg`(에메랄드 바탕 흰 펼친 책 + 앰버 시계), 상단 `📲 앱 설치` 버튼.
- `impeccable detect --json` 결과: `index.html` 0 · `intro.html` 0 · 프로젝트 폴더 0 · 단독 HTML 0 · 허브 0 (`assets/test/detect-*.json`). 렌더 URL 스캔은 이 환경의 Chromium 샌드박스 제한으로 못 돌렸고, 대신 렌더 검증(대비·넘침·터치 타깃·제목 단계)을 Playwright로 직접 측정했다.

## 핵심 기능 4가지

### 1. 분야별 교양 로드맵 (로드맵 탭)
- **8대 교양 분야 · 105개 주제** (모두 `src/data/*.json` 원본, 빌드 때 `index.html`에 주입)

| 분야 | 주제 수 | 주제 예시 |
|---|---:|---|
| 경제학 & 경제 시스템 | 23 | 미시/거시경제, 희소성과 기회비용, 수요와 공급, 가격 탄력성, 한계효용 체감, 시장 실패와 외부효과, 공공재와 무임승차, 정보 비대칭(역선택·도덕적 해이), 독점과 과점, 게임 이론과 죄수의 딜레마, 행동경제학과 넛지, 전망 이론과 손실 회피, 인플레이션과 디플레이션, 금리, 통화정책과 중앙은행, 재정정책, GDP와 국민소득, 경기순환, 실업의 세 얼굴, 비교우위와 무역, 환율과 국제수지, 케인즈 vs 고전학파, 비교경제체제 |
| 역사와 문명 | 14 | 메소포타미아, 그리스 폴리스, 로마 제국, 비잔티움, 이슬람 황금시대, 몽골 제국, 오스만 제국, 페르시아 제국, 아즈텍과 마야, 르네상스와 인쇄술, 종교개혁, 대항해시대와 세계 무역, 메이지 유신, 독일 통일 |
| 심리학 & 인간 행동 | 12 | 인지 편향, 확증 편향, 손실 회피, 앵커링, 습관 루프, 내적·외적 동기, 자기효능감, 애착 이론, 인지 부조화, 사회적 증명과 동조, 스트레스 반응, 성장 마인드셋 |
| 정치 & 지정학 | 12 | 삼권분립, 대통령제와 의원내각제, 선거제도, 정당과 정치 스펙트럼, 헌법과 기본권, 단일제와 연방제, 지정학과 요충지, 패권 경쟁과 권력 이행, 공급망과 자원, 해양 패권과 항로, 국제기구와 다자주의, 외교의 수단 |
| 과학 & 지구과학 | 12 | 엔트로피와 열역학 제2법칙, 상대성 이론, 양자역학의 태동, 빅뱅과 우주의 나이, 판구조론, 자전·공전과 계절, 탄소 순환, 기후 변화 메커니즘, 물 순환, 대기 순환과 코리올리 효과, 생태계와 먹이사슬, DNA와 유전 정보 |
| 기술 & AI | 12 | 알고리즘과 빅오 복잡도, 데이터 구조, 이진수와 논리 게이트, 인터넷과 패킷 전환, 암호화와 블록체인, 트랜스포머와 LLM, 머신러닝 세 갈래, 과적합과 일반화, 반도체 공정, 클라우드와 데이터센터, 양자컴퓨터와 큐비트, 추천 알고리즘과 필터 버블 |
| 언어 & 논리 | 10 | 어원 계보, 수사학 3요소(에토스·파토스·로고스), 논리적 오류, 연역과 귀납, 프레이밍 효과, 비유와 은유, 사피어-워프 가설, 외연과 내포, 화행 이론, 그라이스의 대화 격률 |
| 철학 & 윤리 | 10 | 스토아 학파, 에피쿠로스와 쾌락주의, 공리주의 vs 의무론, 칸트의 정언명령, 덕 윤리학, 실존주의, 트롤리 딜레마, 롤스의 정의론, 자유의 두 개념, 사회계약론 |

- **주제마다 3줄 핵심 개념 + 현실 비유 1줄 + 1분 확인 퀴즈(객관식 4선지·정답·해설)** — 데이터 검증 D01~D09(105개 제목 고유, 3줄, 4선지, 정답 범위, 해설, 읽는 시간 4~5분 → 3주제 합 20분 이하).
- **탐색·필터·검색** — 분야 칩 9개(건수 표시), 상태 칩(전체·안 읽음·완료·퀴즈 푼 주제), 검색(제목·3줄 요약·비유·분야명, 대소문자 무시). 105개 주제 제목 검색 전수 통과(C01), 상세 전수(제목·3줄·4선지) 통과(F).
- **완료 체크와 진행률** — 완료 시 분야별 진행률 막대·% (`data-fpct`, 23개 완료 시 경제 100%), 전체 마스터 게이지(23/105 → 22%), 분야별 `N/23 완료`, 새로고침 유지(E01~E15).
- **CSV/JSON 백업·복원** — JSON 백업(완료·퀴즈·메모·세션·preset), CSV 백업(UTF-8 BOM, 8열 × 105행 + 헤더), JSON 복원(형태 검증·깨진 파일 거부), `학습 기록 모두 지우기`(두 번 눌러 확인).
- 모든 기록은 `localStorage` 키 `daily-knowledge-v1`에만 저장.

### 2. 하루 20분 집중 타이머 & 오늘의 추천 코스 (20분 학습 탭)
- **20 / 10 / 5분 프리셋** — 큰 숫자 시계(`tabular-nums`), 진행 막대, 시작·일시정지·계속·리셋, 실행 중 프리셋 잠금.
- **완료 시 오늘의 스트릭 +1** — 세션(`{at, min}`)을 기록하고 연속 일수(어제·오늘 기준)·오늘 완료 수·누적 세션·오늘 읽은 주제를 집계 (Playwright 시계 가속으로 5분 완주·스트릭 3일 시나리오까지 검증 M01~M09).
- **오늘의 랜덤/맞춤 3주제** — 아직 안 읽은 주제 중 서로 다른 분야를 우선해 20분 안에 끝낼 3개를 날짜 시드로 큐레이션, `다른 3개 보기`로 교체, `읽기` 버튼으로 바로 상세 열기(뒤로 가면 20분 학습 탭 복귀).

### 3. 내 지식 노트 & 퀴즈 오답/복습 (노트·퀴즈 탭)
- 주제를 읽으며 남기는 **한 줄 내 생각** — 저장 버튼 + 입력 0.5초 뒤 자동 저장, 새로고침 유지, 비우면 삭제, 최대 300자.
- **퀴즈 정답률·푼 주제·복습 필요·메모한 주제** 통계, 틀린 주제는 `내 답 · 정답 · 해설`과 함께 복습 목록에 모이고 `다시 보기`로 다시 풀기.
- **검색** (메모·제목·분야), **메모 내보내기** (`교양_스터디_메모_YYYY-MM-DD.txt`), `메모 고치기` 시 주제 상세로 이동해 입력칸 포커스.

### 4. 학습법 & 참고 출처 (가이드·근거 탭)
- **3단계 깊이 읽기** — 핵심 정의를 내 말로 바꾸기 → 일상 사례 붙이기 → 내 말로 한 줄 요약(메모) + 헛똑똑이 점검 3문항.
- **과학적 근거** — Ebbinghaus(1885) 망각곡선, Cepeda et al.(2006) 분산 학습 효과, Roediger & Karpicke(2006) 인출 연습 효과, Karpicke & Roediger(2008), Dunlosky et al.(2013) 학습 기법 비교, Bjork & Bjork(2011) 바람직한 어려움, Sweller(1988) 인지 부하.
- **참고 문헌 12건** — DOI·원문 링크(11개 외부 링크 + Grice 1975 단행본 수록 논문).

## 파일 구성

```
projects/daily-knowledge/
  src/part1_head.html      head·CSS 토큰·레이아웃·브레이크포인트
  src/part2_body.html      앱바·탭(상단/하단)·4개 패널·상세·백업
  src/part3_js.html        데이터 주입 자리 + 상태·타이머·추천·노트·백업 로직
  src/data/{economy,history,psychology,politics,science,tech,language,philosophy}.json  (105주제 원본)
  build.py                 index.html 조립 + 단독 HTML + --deploy
  index.html               배포 앱(180,231 bytes)
  intro.html               소개 페이지(실제 스크린샷 8장)
  manifest.json / sw.js    PWA
  icons/                   icon-192 · icon-512 · icon-maskable-512 · icon.svg
  assets/intro/            소개용 실제 화면 스크린샷 9장
  assets/live/             라이브 스크린샷(live-desktop-1440 · live-mobile-390 · live-intro-1440 등) + live-test.log
  assets/test/             테스트 스크립트 사본·로그·백업 샘플·detect 결과
downloads/하루_20분_교양_스터디.html   PC용 단독 HTML(190,317 bytes)
```

## 검수 결과

| 구분 | 결과 | 로그 |
|---|---|---:|
| 로컬 Playwright 전수 (기능·필터·검색 105 전수·상세·퀴즈·완료·메모·노트·내보내기·복원·타이머·시계 가속 완주·스트릭·5폭 넘침·터치 타깃·대비·접근성·PWA) | **183 / 183** | `assets/test/local-test.log` |
| 소개 페이지 `intro.html` (5폭·이미지 8장·리빌·앵커·터치·대비·제목 단계) | **34 / 34** | `assets/test/intro-test.log` |
| PC용 단독 HTML `file://` (manifest·SW 제거·data URI·105주제·저장 유지·다운로드·네트워크 0) | **33 / 33** | `assets/test/standalone-test.log` |
| 앱 모음 허브 카드·칩 카운트 DOM 재집계·sitemap | **24 / 24** | `assets/test/hub-test.log` |
| GitHub Pages 라이브 (HTTP 200 17개·라이브=저장소·SW active·캐시·기능·모바일·소개·허브·콘솔 0) | **53 / 53** | `assets/live/live-test.log` |
| `impeccable detect --json` (index·intro·단독 HTML·폴더·허브) | **0건** | `assets/test/detect-*.json` |

필수 라이브 스크린샷: `assets/live/live-desktop-1440.png` · `assets/live/live-mobile-390.png` · `assets/live/live-intro-1440.png` (추가: live-detail-1440 · live-study-1440 · live-notes-1440 · live-guide-1440 · live-mobile-study-390 · live-mobile-detail-390 · live-intro-full-1440 · live-intro-390 · live-hub-card-1440).

## 참고

- 주제 요약은 학부 개론·교양서 수준의 표준 개념 정리이며, 세부 수치·최신 사안은 앱 '가이드·근거' 탭의 원 출처 링크를 확인하도록 안내 문구를 넣었다.
- 학습 기록은 서버로 보내지 않고 브라우저 localStorage에만 저장.
- 빌드: `python3 build.py` (index + 단독 HTML) · `python3 build.py --deploy` (저장소 복사).
