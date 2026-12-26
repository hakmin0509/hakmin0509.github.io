# 시험장 멘탈 5분 루틴 (Exam Mental 5m) v1.0

시험 시작 전 5분 동안 불안 점수를 재고, 2분 호흡과 마음 문장 한 개를 골라 마음을 가라앉히는 무료 웹앱(PWA). 입시 마인드코치 브랜드의 문장과 논문 6편·오픈소스 2건의 근거를 바탕으로 만들었다. Pickle 미니앱으로는 등록하지 않는다(GitHub Pages + `/apps/` 허브 + PC 단일 HTML).

- 앱: https://hakmin0509.github.io/exam-mental-5m/
- 소개: https://hakmin0509.github.io/exam-mental-5m/intro.html
- PC 단일 HTML: `downloads/시험장_멘탈_5분_루틴.html` (file://에서 동작, 아이콘 data URI 내장)

## 탭 4개

1. **5분 루틴** (4단계 안내 흐름)
   - 불안 점수 체크(1~10점): 큰 숫자 + 슬라이더 + 1~10 빠른 탭 + 시험 종류(수능·모의고사 / 내신 / 자격증 / 면접·논술, 선택)
   - 2분 호흡 타이머: 시험장 4-4-4-4(약 2분·8회) / 빠른 진정 4-6(2분·12회) / 전날 숙면 4-7-8(약 3분·9회). 원형 호흡 애니메이션 + 단계 카운트다운 + 남은 시간·회차, Web Audio 알림음(외부 파일 없음), 한국어 TTS 음성 안내, Screen Wake Lock, 일시정지·계속·처음부터·건너뛰기
   - 마음 문장 카드 6장(머리가 하얘질 때, 남들보다 늦어 보일 때, 전날 잠이 안 올 때, 실수 하나에 흔들릴 때, 시험이 너무 어려워 보일 때, 가슴이 빨리 뛸 때) + 내 문장 추가·삭제 + ‘음성으로 듣기’
   - 루틴 후 불안 재체크 → 전 → 후 점수, 변화 폭(−4 등), 전후 막대, 코치 한 줄, 연속 일수·평균 감소. 기록은 `localStorage` `exam_mental_5m_logs_v1`
2. **시험장 준비물**: 전날 밤 6개·당일 아침 5개 체크리스트, 진행 막대, 직접 항목 추가·삭제, 체크 모두 지우기. 호흡을 마치면 ‘2분 호흡 완료’가 자동 체크된다. `exam_mental_5m_checklist_v1`
3. **마인드셋 노트와 기록**: 시험 중 위기 순간 대처 카드 5장 + 내 불안 변화 히스토리(날짜, 시험 종류, 패턴, 걸린 시간, 전 → 후, −N) + 요약 문장
4. **근거와 설정**: 논문 6편·오픈소스 2건(각각 `<dialog>` 상세와 링크), 알림음·음성 안내 토글, 모든 데이터 지우기(확인 다이얼로그), 앱 정보

## localStorage 키

- `exam_mental_5m_logs_v1` — 불안 기록 배열
- `exam_mental_5m_checklist_v1` — `{ checked, custom: { night, morning } }`
- `exam_mental_5m_custom_v1` — 내 문장 배열
- `exam_mental_5m_settings_v1` — `{ sound, tts }`

## 근거

- Reinhardt et al. (2025) *J Applied School Psychology* — 시험 전 약 2분 마음챙김 심호흡, 수학 시험불안 감소 (d = .51) — https://www.tandfonline.com/doi/abs/10.1080/15377903.2025.2609067
- Khng (2016) *Cognition and Emotion* — 심호흡 → 상태불안 감소·생각 조절 → 시험 수행 향상 — https://pubmed.ncbi.nlm.nih.gov/27666392/
- Sun et al. (2025) *BMC Psychology* PMC11884040 — 1회 즉각 완화 + 5일 훈련 성적 방어 (p = .004) — https://pmc.ncbi.nlm.nih.gov/articles/PMC11884040/
- Cho et al. (2016) *PLOS ONE* PMC5072593 — 호흡 훈련 시험불안 감소 (d = 1.42) + 긍정 자동사고 상승 — https://pmc.ncbi.nlm.nih.gov/articles/PMC5072593/
- 이은영·현명호 (2011) 청소년학연구 — MBSR과 REBT, 걱정·정서성 — https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART001603897
- 김덕연·이봉건 (2011) 한국명상치유학회지 — 청소년 시험불안 인지적·정서적 요인 — https://kotsa.newnonmun.com/article=27708
- 오픈소스: CryptoRMac4/breathwork-timer (MIT), devmonirul12/Deep-Breathing (MIT)

## 파일

- `index.html` — 앱 본체 (CSS·JS 내장, 외부 라이브러리 0)
- `manifest.json`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/maskable-192.png`, `icons/maskable-512.png`, `icons/icon.svg` — PWA(`/exam-mental-5m/` 스코프, 네트워크 우선, `exam-mental-5m-v1`)
- `intro.html` — 공식 소개 페이지 (실제 앱 스크린샷 `assets/intro/*.png`, 390px·1440px)
- 허브 카드 아이콘: `apps/icons/exam-mental.png`

## 검수

- `work/exam-mental-5m/tests/test_local.py` — 로컬 Playwright 251개 체크: 4탭·4단계 플로우, 호흡 시작·일시정지·재개·완료(Web Audio·TTS·Wake Lock 모의), 패턴 3종, 마음 문장·내 문장·음성 듣기, 결과 리포트·기록 영속성, 준비물 체크·직접 추가·초기화, 논문 다이얼로그 6+2·링크·Esc·포커스 복귀, 설정·전체 삭제, 390/320/1440 넘침 0, WCAG AA 대비 0 위반, PWA installability 오류 `[]`, 콘솔 오류 0, PC 단일 HTML(file://) 무오류
- `work/exam-mental-5m/tests/test_intro_local.py` — intro.html 35개 체크 (이미지·링크·FAQ·h1 2줄·대비·넘침·콘솔 0)
- `work/exam-mental-5m/tests/test_hub_local.py` — 허브 카드 수(17개·학습/코칭 5개)와 링크 확인
- `impeccable detect --json exam-mental-5m/index.html` → `[]`, `intro.html` → `[]`
- 스크린샷: `work/exam-mental-5m/screenshots/` (로컬 390/1440/320, 라이브 `live-desktop-1440.png`·`live-mobile-390.png`·`live-intro-1440.png`)
