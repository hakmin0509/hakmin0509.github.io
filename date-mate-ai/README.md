# AI 소개팅 코치 (Date Mate AI)

상대 카톡 메시지를 붙여넣으면 **유쾌형·직진형·신중형 답장 3가지**와 **0~100점 호감 신호**, **Hook → Build → Ask 다음 행동**을 바로 알려 주는 무료 소개팅 코치 웹앱(PWA). 5권역 × 4분위기 × 3예산 데이트 코스와 아이스브레이킹 질문 12선, 소개팅 로그북(JSON 백업·복원), 자기소개 리라이팅, 레드플래그 체크와 연구 5편·오픈소스 4곳을 담았습니다. 순수 HTML/CSS/JS, 외부 라이브러리 0, API 키 없이 이 기기에서 동작하고 Gemini 무료 API 연결은 선택입니다.

- 라이브: https://hakmin0509.github.io/date-mate-ai/ · 소개: https://hakmin0509.github.io/date-mate-ai/intro.html
- PC 단독 파일: `downloads/AI_소개팅_코치.html` (`file://` 동작, manifest 링크·SW 등록 코드 제거, `standalone-file` 메타, 아이콘 인라인 data URI, 설치 버튼 숨김)
- 허브: `/apps/` 유틸/게임 카테고리 — 추가 시점 DOM 재집계 **전체 41 · 건강/운동 10 · 학습/코칭 5 · 유틸/게임 21 · 사업 5**(칩·리드·og 문구까지 DOM과 일치)
- 피클 미니앱 등록은 하지 않음(웹앱·PWA만)

## 파일
- `index.html` — 앱 본체(단일 파일, 외부 의존 없음). localStorage `datemate.logs.v1`, `datemate.qfav.v1`, `datemate.gemini.v1`
- `intro.html` — 소개 페이지(실제 앱 스크린샷 13장 + 앱 아이콘, 섹션 10개)
- `manifest.json`, `sw.js`(cache `date-mate-ai-v1`, precache 7개, `/date-mate-ai/` 스코프 한정 네트워크 우선), `icons/icon-192.png · icon-512.png · icon-maskable-512.png · icon.svg`
- `build_standalone.py` — PC 단독 HTML 빌드 스크립트
- `assets/intro/shot-*.png` — 소개 페이지용 실사용 캡처(데스크톱 1440 · 모바일 390)
- `assets/live/live-*.png` — 라이브 검수 스크린샷(`live-desktop-1440`, `live-mobile-390`, `live-intro-1440` + `live-desktop-full-1440`, `live-intro-full-1440`, `live-mobile-course-390`, `live-mobile-bottom-390`, `live-hub-card-1440`)
- `assets/test/*.log · *.json` — 로컬·소개·단독·허브·라이브·detect 검수 로그

## 탭 구성 (4탭, 모바일 하단 탭 바 · 데스크톱 1024px+ 상단 탭)
1. **답장 코치** — 상대 메시지 입력 + 단계 선택(첫 인사·매칭 / 썸·일상 대화 / 첫 만남·애프터 / 답장 느려짐·정리) → 온디바이스 코칭 엔진이 즉시 분석·생성. 선택형 Gemini 무료 API 연결.
2. **데이트 코스** — 코스 플래너(권역 5 · 분위기 4 · 예산 3)와 아이스브레이킹 질문 12선.
3. **로그·프로필** — 매치 로그북(추가·수정·2단계 삭제·정렬·JSON 내보내기/불러오기)과 자기소개 리라이팅(담백형·유쾌형·진중형).
4. **근거·안전** — 레드플래그 체크리스트 10항목, 연구 5편, 오픈소스 4곳, 면책·개인정보 안내.

## 기능 상세
- **온디바이스 호감 신호 엔진(0~100)**: 질문·호기심(질문 표시·의문사, 0~20) + 유머·놀이(ㅋㅋ·ㅎㅎ·웃기·재밌, 0~20) + 공통 관심사(음식·카페 / 여행·나들이 / 영화·공연·전시 / 운동·건강 / 반려동물 / 취미·만들기 / 일·회사 / 주말·약속 / 날씨 9계열, 0~20) + 미래 약속(다음에·주말·언제·같이·만나·약속·한 잔·어때 등, 0~20) + 답장 온도(길이·느낌표·이모지, 0~20) 합산에서 주의 신호 벌점(단답형 답장 -12 · 바쁘다는 표현 -8 · 거리 두기 표현 -10, 합계 -20 상한)을 뺀 값. 등급: 0~24 신호 흐림 · 25~49 지켜보기 · 50~74 좋은 신호 · 75~100 적극 신호.
  - 예시 “ㅋㅋㅋ 오늘 진짜 웃기다 ㅋㅋ 주말에 뭐 해? 나는 카페 가려고!” → 질문 11 · 유머 19 · 관심사 14 · 미래 약속 12 · 온도 17 = **73점(좋은 신호)**, Ask 단계.
  - “ㅇㅇ” → 0점(신호 흐림), Hook 단계, ‘단답형 답장 (-12)’ 주의 칩.
  - 모든 신호가 최대인 입력 → 100점 상한.
- **Hook → Build → Ask 진단**: 점수·질문·관심사·약속 신호로 단계를 정하고, 4개 대화 단계별로 다른 다음 한 줄 조언을 보여 줌. 답장 느려짐 단계에서는 Ask로 넘어가지 않고 재촉하지 않는 문장만 생성.
- **3가지 톤 답장**: 유쾌형(Playful) · 직진형(Direct) · 신중형(Careful). 감지한 관심사(9계열 + 일반)와 단계에 맞춰 문장을 조립하고, 감지 근거를 담은 추천 이유를 붙임. 원클릭 복사(클립보드 실패 시 textarea 폴백) + “복사됨” 피드백.
- **예시 대화 넣기**: 단계별 샘플 문장.
- **Gemini 선택 연결**: Google AI Studio 무료 키 입력 → `gemini-2.5-flash` `generateContent` 호출(`responseMimeType: application/json`), 404면 `gemini-flash-latest`로 폴백. 응답 JSON(score·summary·step·stepAction·signals·replies)을 정규화해 같은 결과 UI에 반영, 400/401/403(키 오류) · 429(한도) · 파싱 실패 · 네트워크 오류를 각각 안내. 키는 ‘이 기기에 키 저장’ 체크 시에만 localStorage.
- **데이트 코스 플래너**: 5권역(강남·신사 / 홍대·연남 / 을지로·종로 / 판교·분당 / 부산·해운대) × 4분위기(조용한 다이닝 / 캐주얼 펍 / 카페+산책 / 전시·체험) × 3예산(3만 / 5만 / 10만 원+) = 60조합. 1차·2차 장소 유형, 1인 예상 비용 범위(3만 원대 최대 30,000원), 추천 이유, 약속 잡기 초대 멘트(“이번 주 주말 어때요? … 편한 시간 알려 주세요 :)”). 초대 멘트 복사 + 코스 전체 복사.
- **아이스브레이킹 질문 12선**: 음식·여행·취미·가치관 각 3개. 랜덤 뽑기(직전 질문 제외), 스포트라이트 질문과 목록 카드의 하트 찜, ‘찜한 질문만 (N)’ 필터, 찜 0개 빈 안내, localStorage 유지.
- **매치 로그북**: 상대 이름(필수 검증)·만난 날짜·현재 단계·좋아하는 것·싫어하는 것·다음 할 일. 최신 날짜순 정렬, 빈 항목 숨김, 수정(폼 채움·수정 저장·취소), 2단계 삭제(“한 번 더 누르면 삭제”), `총 N명` 카운트, 사용자 입력은 textContent로만 렌더(XSS 안전). JSON 내보내기(`date-mate-logs-YYYY-MM-DD.json`, app·version·exportedAt·logs), 불러오기(검증·정규화, 다른 JSON은 “이 파일은 Date Mate AI 로그 백업이 아니에요.”).
- **자기소개 리라이팅**: 직업·취미·성격 키워드 3칸 검증 → 담백형·유쾌형·진중형 문구. 받침에 따라 조사(을/를, 로/으로) 자동 선택, 문구별 복사.
- **레드플래그 체크리스트 10항목**: 투자·코인 권유, 송금·상품권 요구, 개인정보·인증번호 요구, 사진·신분증 요구, 일방적 연락, 사랑 폭탄, 관계 통제, 야간·외진 곳 고집, 기혼 여부 회피, 술·약 강요. 0개(안심) / 1~2개(주의) / 3개 이상(높은 위험) 안내 + 경찰 112 · 여성긴급전화 1366. 체크는 저장하지 않음.
- **연구 근거 5편 · 오픈소스 4곳**
  1. Matz, S. C., Peters, H., Cerf, M., Grunenberg, E., Eastwick, P. W., & Finkel, E. J. (2026). Large language models can detect verbal indicators of romantic attraction. *Scientific Reports*, 16, 21441. doi:10.1038/s41598-026-52308-x · PMC13350872
  2. Levy, J., Markell, D., & Cerf, M. (2019). Polar Similars: Using Massive Mobile Dating Data to Predict Synchronization and Similarity in Dating Preferences. *Frontiers in Psychology*, 10, 2010. doi:10.3389/fpsyg.2019.02010 · PMC6743509
  3. Baxter, A., Maxwell, J. A., Bales, K. L., Finkel, E. J., Impett, E. A., & Eastwick, P. W. (2022). Initial impressions of compatibility and mate value predict later dating and romantic interest. *PNAS*, 119(45), e2206925119. doi:10.1073/pnas.2206925119 · PMC9659375
  4. Sharabi, L. L. (2020). Online dating profiles, first-date interactions, and the enhancement of communication satisfaction and desires for future interaction. *Communication Monographs*, 88(2), 131–153. doi:10.1080/03637751.2020.1766094
  5. 박윤주 (2012). 상호 대칭적 만족성을 고려한 온라인 데이트시스템. *지능정보연구*, 18(2), 177–192. doi:10.13088/jiis.2012.18.2.177
  - 오픈소스(구조·아이디어만 참고, 코드·프롬프트 미사용): `eibaRRR/FlirtyAI`(MIT), `joshpocock/claude-dating-skills`(MIT, reply council Playful·Direct·Careful와 Hook→Build→Ask 틀 참고), `merchantmoh-debug/EROS-AI-Dating-Repository`(MIT), `replyher/lovecoach-skill`(MIT).

## 디자인
- 산뜻한 로즈 라이트 톤: 바탕 `#FAF7FB`, 카드 `#FFFFFF`, 잉크 `#231A22`/`#55495A`, 포인트 `#BE185D`(흰 글자 대비 6.0:1) · 딥 `#9D174D`, 보조 틴트 `#FCE7F3`.
- **라이트 모드 고정**: `color-scheme: light`, `prefers-color-scheme: dark` 규칙 없음(OS 다크 스킴에서도 배경 유지 확인).
- 모바일(≤1023px) 1열 + 하단 4탭 바(fixed, safe-area), 데스크톱(≥1024px) 상단 탭 + 최대 2열. 320/390/768/1024/1440 가로 넘침 0, 터치 타깃 44px 이상, 입력 16px, hover 게이팅, `:active scale(.97)` 140ms, 축소모션 대체.
- 아이콘·탭·버튼 전부 직접 그린 인라인 SVG(이모지 아이콘 없음), `tabular-nums`, 제목 `text-wrap: balance` · 본문 `pretty`.
- **PWA**: manifest(192·512·maskable 512), sw `date-mate-ai-v1`(스코프 `/date-mate-ai/` 네트워크 우선, 앱 껍데기 캐시 갱신), 상단 `앱 설치` 버튼(SVG 폰 아이콘, `beforeinstallprompt` 있으면 바로 설치, 없으면 브라우저 메뉴 안내 토스트, 단독 파일에서는 숨김).

## 검수 결과 (2026-12-26)
- 로컬 Playwright **248/248 PASS** (`assets/test/local-test.log`) — 빈 입력 검증, 예시 대화, 점수 73·요소별 11/19/14/12/17·상한 100, 3톤 생성·구분·이유·복사(클립보드 일치), 단계 4종 문구 변화, 단답/바쁨/거리 두기 주의 신호, Gemini 모의(성공·키 없음·400·429·파싱 실패·404 폴백·키 저장/해제), 60조합 전수·비용 상한, 초대/전체 복사, 질문 12선 뽑기·찜·필터·새로고침 유지, 로그 검증·추가·정렬·수정·취소·2단계 삭제·XSS 안전·새로고침 유지·JSON 내보내기/불러오기·잘못된 파일, 프로필 검증·조사(을/를, 로/으로)·복사, 레드플래그 0/1~2/3+·초기화, 인용 5편·4곳·외부 링크 12개, 탭 키보드(←→/Home/End)·라벨 연결·터치 타깃·하단 바 fixed·5해상도×4탭 넘침 0·1024 2열/768 1열, manifest·아이콘 200·SW active·캐시 7개·설치 버튼.
- 소개 페이지 **55/55 PASS** (`assets/test/intro-test.log`) — 메타·제목 단계·타이포(h1 62px·h2 42px·본문 17px·h1 2줄)·이미지 14장 로드·alt·width/height·자산 200·해시 링크·필수 사실 문구·6해상도 넘침 0·390 터치 타깃·320 버튼 전체 너비·[앱 열기] 이동.
- PC 단독 HTML **39/39 PASS** (`assets/test/standalone-test.log`) — manifest·sw.js 문자열 없음, standalone-file 메타, apple-touch-icon data URI, 설치 버튼 숨김, file:// 에서 전체 기능·localStorage 유지·JSON 내보내기·3해상도 넘침 0·에러 0·외부 요청 0.
- 허브 **27/27 PASS** (`assets/test/hub-test.log`) — DOM 카드 41·util 21·카테고리 10/5/5, 칩·리드·og 카운트 일치, 새 카드 링크·아이콘 200, 유틸 필터 21장, 넘침 0, sitemap에 앱·소개 URL.
- impeccable detect **0건** — index.html · intro.html · 프로젝트 폴더 · 단독 HTML · 배포 폴더 · 허브 (`assets/test/detect-*.json`).
- 라이브 검증 **55/55 PASS** (`assets/test/live-test.log`) — 자산 22개 HTTP 200, 허브·아이콘·sitemap 200, SW `date-mate-ai-v1` active·스코프 `/date-mate-ai/`·precache 7개, 점수 73·복사 클립보드 일치·코스·질문 찜·로그 유지·프로필·레드플래그, 5해상도×4탭 넘침 0, 모바일 390 하단 탭 fixed, 소개 이미지 14장 로드·[앱 열기] 이동, 허브 카드 41·유틸 21. 콘솔·요청 에러 0.
- 라이브 스크린샷: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-intro-1440.png` (+ full·mobile-course·hub-card).
- 커밋: `7a9f107` (앱·허브·sitemap) → `102cbaa` (README·라이브 스크린샷·검수 로그) (hakmin0509.github.io-repo main)
