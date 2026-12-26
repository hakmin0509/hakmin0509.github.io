# 역사 한눈에 · 타임라인 (History Timeline) v1.0

한국사 63개·세계사 57개, 120개 사건을 한 시간 축 위의 점으로 펼쳐 보며 내신·한능검 역사를 공부하는 PWA.
단일 `index.html`(CSS·JS 내장, 외부 라이브러리 0) + `manifest.json` + `sw.js` + `icons/` + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/history-timeline/
- 소개: https://hakmin0509.github.io/history-timeline/intro.html
- PC용 단일 HTML: `downloads/역사_한눈에_타임라인.html` (file://에서 열림, manifest 없음)

## 기능

1. **인터랙티브 점 타임라인** — 위쪽 띠 한국사 63개, 아래쪽 띠 세계사 57개. Histography의 점 지도 방식을 공부용으로 다시 구현
   - 사건이 많은 시대일수록 폭을 넓게 배분하는 시간 축(지수 0.35) + 레인 자동 쌓기 → 점이 겹치지 않음
   - 시대 프리셋: 전체(BC 3000~2026) / 고대(~600) / 중세·고려(600~1392) / 근세·조선(1392~1897) / 근현대(1897~2026) / 직접 범위 조절(시작·끝 슬라이더, 배율 표시)
   - 분류 필터(정치·전쟁 79 / 문화·유산 12 / 과학·발명 18 / 인물·사상 11), 검색, **랜덤 탐험(Feeling Lucky)**, 트랙 띠 켜고 끄기, **미암기만 보기**
   - 점 클릭·호버 툴팁·키보드(←→ 옆 사건, ↑↓ 다른 띠 같은 시기, Enter 카드). 범위·필터가 바뀌면 점이 부드럽게 새 좌표로 이동
   - 사건 카드: 연도, 트랙, 시대 맥락, 핵심 요약, **시험 핵심 포인트**, 연관 인물·문화재, 전후 인과 1줄, **읽어 주기(TTS)**, **외웠음 ✓** 토글
   - 공부 진행: `암기 완료 N/120` 진행 막대, 외운 사건은 속 빈 점
2. **내 연표 만들기** — 연도·제목·트랙·분류·메모로 사건 추가/수정/삭제(`localStorage` `history_timeline_custom_v1`), 타임라인에 ◇ 점 표시 토글, JSON 내보내기·가져오기
3. **연대기 순서 퀴즈** — (A) 순서 맞추기(3개 사건을 먼저 일어난 순서대로), (B) 같은 시대 찾기(기준 사건 ±60년 안의 다른 트랙 사건). 점수(10점)·연속 정답·정답률·복습 필요, **오답만 다시 풀기**, 오답에서 **타임라인에서 보기**로 해당 점으로 이동
4. **근거 & 설정** — 논문 6편(국제 3·국내 3) 접이식 상세와 원문 링크, 오픈소스 참고(Histography, visjs/vis-timeline, NUKnightLab/TimelineJS3), TTS ON/OFF, 내 연표 표시 ON/OFF, 암기·퀴즈·내 연표 초기화(두 번 눌러 확인)

## 저장소 키 (localStorage)

- `history_timeline_custom_v1` — 내 연표 `[{id, year, title, track, cat, note}]`
- `history_timeline_mastery_v1` — 외웠음 사건 id 배열
- `history_timeline_wrong_v1` — 복습 필요 사건 id 배열
- `history_timeline_quiz_v1` — `{score, streak, best, correct, total, mode}`
- `history_timeline_settings_v1` — `{tts, showCustom}`

## 학술 근거 6편

1. Prangsma, van Boxtel & Kanselaar (2007), Instructional Science 36, 117-136 — https://doi.org/10.1007/s11251-007-9026-5 (시간 관계 문항 p = .01)
2. Ofianto 외 (2022), IJLTER 21(4), 114-133 — https://ijlter.org/index.php/ijlter/article/view/5025 (N-Gain 68%)
3. Nory & Ofianto (2020), Jurnal Kronologi 2(1) — https://doi.org/10.24036/jk.v2i1.27 (N-Gain 0.68)
4. 김부경 (2016), 역사교육연구 24, 7-49 — KCI ART002093663 (맥락·시간 거리)
5. 김덕진 (2003), 사회과교육 42(3), 87-106 — DBpia NODE01749350 (학생 자작 연표)
6. 권구순 (1996), 사회과교육연구 3, 127-149 — https://www.earticle.net/Article/A32417 (연표 학습과 시간 개념)

## 파일

- `index.html` — 앱 본체 (단일 파일, `work/history-timeline/build/`의 parts를 `build.py`로 합쳐 생성)
- `manifest.json` (`scope: /history-timeline/`), `sw.js` (캐시 `history-timeline-v1`), `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-maskable-512.png`, `icons/icon.svg`
- `intro.html` — 소개 페이지 (실제 앱 스크린샷 `assets/intro/*.png`: 1440px 4장 · 390px 3장)

## 검수

- `work/history-timeline/tests/test_local.py` — 로컬 Playwright 종합 체크 (데이터 120·한국사 60+·세계사 55+, 점 클릭·상세 카드, 툴팁, 분류·검색·랜덤·프리셋·슬라이더·트랙 필터, 외웠음·미암기만 보기, TTS 모의, 키보드, 내 연표 CRUD·저장·내보내기·가져오기, 퀴즈 2종·오답만 다시 풀기·타임라인 이동, 설정·초기화, WCAG AA 대비, 320/390/768/1024/1440 넘침, PWA installability 0·오프라인, PC 단일 HTML, intro.html)
- `impeccable detect work/... index.html` → 0건, `intro.html` → 0건
- 스크린샷: `work/history-timeline/screenshots/` (`live-desktop-1440.png`, `live-mobile-390.png`, `live-intro-1440.png` 포함)

## 배포

`hakmin0509.github.io-repo/history-timeline/`에 동일 파일 복사 후 커밋·푸시. `apps/index.html`(학습/코칭 카드, 전체 16·학습/코칭 4)과 `sitemap.xml` 등록.
