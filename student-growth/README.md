# 학생 출결·공부 성취도 매니저 (Student Growth)

학교 출결 달력·원터치 기록, 과목별 단원 진도·성취기준 도달률·점수 추이 그래프, 3단계 조기경보, 카톡 전송용 리포트를 한곳에 담은 무료 학습관리 앱(PWA, 라이트 모드 고정, 모바일 1열 우선).

- 앱: https://hakmin0509.github.io/student-growth/
- 소개: https://hakmin0509.github.io/student-growth/intro.html
- PC 단독 HTML: `downloads/학생_출결_공부성취도_매니저.html`
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (`data-student-growth="1"`, 학습/코칭, 전체 61개)
- 피클 미니앱에는 등록하지 않음. 기록은 `localStorage`(`student-growth.v1`)에만 저장.

## 기능

1. **학생 프로필** — 이름·학교·학년 추가, 상단 선택 상자로 전환. `예시 학생 채우기`로 2명(김하늘 🟢 안정 / 박서준 🔴 집중 관리) 1초 체험.
2. **출결** — 달력에서 날짜 선택 → 출석·지각·조퇴·질병/인정/미인정 결석 원터치 + 메모. 월간 달력 색 점, 월별 출석률·횟수 자동 집계, 양호(≥80%)·주의(70~79%)·경고(<70%) 배지, 75% 미만 또는 연속 지각·결석 2회 경보(Premshaw23/Learnova).
3. **성취도** — 과목 추가(기본 프리셋 국어·영어·수학·탐구·한국사), 목표 성취도, 완료/목표 단원 스텝퍼 + 진도 막대, 성취기준 도달률(≥80 숙달 / 60~79 보강 / <60 미달), 시험·모의고사·단원평가 점수 기록 + SVG 추이 그래프(평균·향상폭·기울기).
4. **리포트** — 주간(최근 7일)/월간(이번 달) 전환, 조기경보 배너, 출결 요약·최근 출결 추이, 학습 행동 위험도, 종합 성취도, 과목별 표, 가장 약한 성취기준, 코치 한 줄, 개입 추천. 카톡 문구 1탭 복사, JSON 백업·복원.
5. **근거·논문** — 계산식, GitHub 오픈소스 2곳, 논문 3편(제목·DOI·적용 공식).
6. **광고 자리** — 리포트 탭 맨 아래 얇은 AdSense 슬롯 1곳(`ca-pub-8297080251593582` 메타 + `ins.adsbygoogle` 구조, 외부 스크립트 자동 요청 없음).

## 계산식 (앱 로직과 동일)

- 종합 성취도 = 시험·평가 평균 × 55% + 단원 진도율 × 25% + 출결·학습성실도 × 20% (기록 없는 항목은 빼고 가중치 재정규화). 등급 A+ 95 / A 90 / B+ 85 / B 80 / C+ 75 / C 70 / D+ 65 / D 60 / F <60.
- 출석률 = (출석 + 지각 + 조퇴) ÷ 기록한 날 × 100. 학습성실도 = (출석×100 + 지각·조퇴×70) ÷ 기록한 날.
- 학습 행동 위험도(0~100) = (100−성실)×0.4 + (100−진도)×0.3 + (100−평가)×0.3. <25 낮음 / 25~49 보통 / ≥50 높음.
- 출석 기울기 = 최근 5회 기록 값(출석 1.0, 지각·조퇴 0.6, 결석 0)의 최소제곱 기울기. 점수 기울기 = 과목별 점수 최소제곱 기울기 중 최솟값.
- 3단계 조기경보(Zhou 2026): 🔴 집중 관리 = 출석률 <70 · 기울기 ≤ −0.20 · 최근 2주 출석률 <60 · 결석 2회 연속 · 점수 기울기 ≤ −5 · 위험도 ≥60 중 하나 / 🟡 주의 = 출석률 <80 · 기울기 < −0.05 · 최근 2주 <75 · 지각 2회 연속 · 점수 기울기 ≤ −1.5 · 위험도 ≥35 중 하나 / 그 외 🟢 안정.
- 성취기준(Marbouti 2016): ≥80 숙달 / 60~79 보강 / <60 미달.

## 참고 근거

- `stackiid/studenthub` (MIT) — localStorage 무서버 구조, 평가 55% + 과제·진도 25% + 출결·성실 20%, A+~F, 출결 양호 ≥80%·경고 <70%
- `Premshaw23/Learnova` (MIT) — 출석률 75% 미만 또는 연속 지각·결석 시 리포트 자동 경보 배지
- Zhou (2026), *A Machine Learning-Based Early Warning System for Student Academic Performance Prediction*, DOI `10.1145/3839592.3839667` — 최근 출석 기울기(Attendance Slope) + 성적 하락 추이 → 3단계 조기경보
- Yang et al. (2024), *Student Learning Behavior Analysis and Early Warning System Based on Machine Learning*, DOI `10.1109/ltdh64262.2024.00042` — 학습 행동 위험도 0~100 + 맞춤 개입 추천
- Marbouti et al. (2016), *Models for early prediction of at-risk students in a course using standards-based grading*, DOI `10.1016/j.compedu.2016.09.005` — 과목·단원별 성취기준 도달률 80/60 구분

## 파일

- `src/part1_head.html` — head + CSS (라이트 고정, 다크 미디어쿼리 없음)
- `src/part2_body.html` — 마크업 (요약·출결·성취도·리포트·근거·논문 5탭)
- `src/part3_js.html` — 계산·저장·렌더·이벤트
- `build.py` — index.html + standalone + `--deploy` 시 `hakmin0509.github.io-repo/student-growth/` 복사
- `intro.html`, `manifest.webmanifest`, `sw.js`, `icons/*`, `assets/intro/*`, `assets/live/*`, `assets/test/*`
- `tests/test_local.py`, `tests/test_standalone.py`, `tests/test_intro.py`, `tests/test_hub.py`, `tests/test_live.py`
- `tools/make_icons.py`, `tools/capture_intro.py`, `tools/update_hub.py`

## 검증 결과 (2026-12-28, 마지막 실행 로그 기준)

- `impeccable detect --json index.html` → 0건 · `intro.html` → 0건 · standalone HTML → 0건
- 로컬 Playwright `tests/test_local.py` → **145/145 통과** (출결 기록·달력 반영·월 이동·성취도 점수 추가/삭제·SVG 그래프·성취기준 80/60 배지·카톡 복사 클립보드 일치·JSON 백업/복원·잘못된 JSON 거부·근거·논문·학생 추가 다이얼로그·다크 스킴에서도 라이트 고정·1440/390/320 전 탭 가로 넘침 0·390 터치 타깃 ≥44px·콘솔 오류 0)
- 단독 HTML `tests/test_standalone.py` → **27/27 통과** (`file://`, manifest/SW/사이트 링크 제거 확인, 백업 다운로드·복원, 1440/390 넘침 0, 콘솔 오류 0)
- 소개 페이지 `tests/test_intro.py` → **43/43 통과** (1440/390/320 넘침 0, 이미지 5장 로드, FAQ 토글, CTA → 앱 이동, 핵심 사실 문구, 콘솔 오류 0)
- 허브 `tests/test_hub.py` → **15/15 통과** (카드 `data-student-growth="1"`, 학습/코칭 9·전체 61 칩 일치, 필터, 아이콘 로드, sitemap 2개 URL)
- 라이브 `tests/test_live.py` → **27/27 통과** — https://hakmin0509.github.io/student-growth/ (200, SW 활성, 1440/390 전 탭 넘침 0, 카톡 복사 클립보드 일치, 🔴 집중 관리 경보·추이 문구, 근거·논문, 소개 페이지·허브 카드)
- 라이브 캡처: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-report-1440.png` (+ `live-mobile-390-report.png`, `live-intro-390.png`, `live-hub-card.png`)

