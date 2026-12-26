# 임플란트 케어 노트 (Implant Care Note) v1.1

임플란트 **상담 질문 체크리스트 · 병원별 견적 비교 · 시술 후 D+1~D+14 회복·복약 기록 · 3·6·9·12개월 평생 관리**를 한곳에 담은 무료 기록 노트. 단일 `index.html`(CSS·JS 내장, 외부 라이브러리 0) + `manifest.json` + `sw.js` + 아이콘 + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/implant-care/
- 소개: https://hakmin0509.github.io/implant-care/intro.html
- PC용 단일 파일: `/workspace/downloads/임플란트_케어_노트.html` (file://에서 열림, 180px 아이콘 data URI 인라인)
- 피클 미니앱에는 등록하지 않음 (GitHub Pages + `/apps/` 허브 + PC HTML 전용)

## 디자인

- Toss/Naver식 라이트 UI: 바탕 `#F2F4F6`, 테두리 없는 22px 흰 카드, `tabular-nums`, 의료 청록 액센트 `#0F766E`(흰 글자 버튼 대비 5.47:1) · `#0D9488`(아이콘·배지), 다크 모드 지원.
- 모바일 하단 4탭 바 / 데스크톱(≥900px) 상단 알약 탭, 우상단 저장 상태 표시.
- `impeccable detect --json` 결과 `index.html` 0건 · `intro.html` 0건.

## 기능

1. **상담·견적 비교**
   - 상담 전 질문 체크리스트 10개(픽스처 국산/수입, 뼈이식·상악동 거상술 포함 여부, 기성/맞춤 지대주, 지르코니아/PFM, 수면·진정 비용, 픽스처·보철 AS 보증 기간, 65세 이상 건강보험·본인부담금, 내원 횟수·기간, CBCT 검사비, 추가 비용 동의 절차) — 체크 상태 저장 + 내 질문 추가·삭제.
   - 병원별 견적: 병원명·상담일·식립 개수·픽스처 브랜드·개당 단가·뼈이식·맞춤 지대주·지르코니아 크라운·수면·진정·보증기간·상담 메모 → **총액 = 개수×단가 + 추가 비용 합**, **1개당 실질 단가** 자동 계산.
   - 데스크톱 비교표 / 모바일 카드 자동 전환, `최저 견적`·`최장 보증` 배지, **최종 선택 병원** 지정(새로고침에도 유지), 예시 견적 2건 기본 제공(`예시 지우기`·`예시 견적 보기`), 추가·수정·삭제(확인 모달).
2. **시술 후 회복 트래커 (D+1~D+14)**
   - 시술일 입력 또는 `오늘 시술함` / `시술 3일차 체험` 원탭 버튼. 오늘의 D-day, 회복 단계(당일 → D+1~2 지혈·냉찜질·유동식 → D+3~4 통증·붓기 피크 후 감소 → D+5~6 → D+7 실밥 제거 → D+8~13 → D+14 불편감 소실), 정상 범위, 오늘 챙길 것, 4단계 단계 지도, 근거 논문 표기.
   - **3일차 리마인드 배너**(D+0~D+4 표시, D+3 문구 분기) + **위험 신호 카드**(출혈 지속·38℃ 이상 발열·악화되는 통증·고름·악취 → 즉시 치과 연락).
   - 오늘의 기록: 항생제·소염진통제 아침/점심/저녁 토글, 클로르헥시딘 가글, 부드러운 식사, 금주, 금연, 냉·온찜질, 통증 점수 NRS 0~10, 붓기 4단계, 붓기 메모, **오늘 회복 메모** → 날짜별 localStorage 저장, 최근 기록 목록.
3. **평생 관리·점검**
   - 3·6·9·12개월 점검(스케일링·방사선, 전문가 구강위생관리, 정기검진·보철 확인) 날짜와 D-Day 자동 계산 + 완료 체크.
   - 구강위생 보조용품 가이드(치간칫솔·워터픽·슈퍼플로스, 시작 시점과 사용법) + 날짜별 데일리 루틴 4항목 체크.
   - 내보내기: 요약 미리보기, 한 번에 클립보드 복사, JSON 백업 파일 다운로드.
4. **학술 근거·설정**
   - 논문 6편(각 `<dialog>` 상세 + 원문 링크, URL 원문 확인 완료):
     1. Keleş & Öncü (2026) EurAsian J Oral Maxillofac Surg — https://dergipark.org.tr/en/pub/ejoms/article/1892729
     2. Kahn et al. (2021) Medicina — https://www.mdpi.com/1648-9144/57/10/1111
     3. Wu et al. (2022) BMJ Open — https://pmc.ncbi.nlm.nih.gov/articles/PMC9207936/
     4. 유진실 외 (2020) 한국치위생학회지 — https://journal.kci.go.kr/jksdh/archive/articleView?artiId=ART002616711
     5. 문선정 외 (2015) 한국산학기술학회논문지 — https://www.kerd.co.kr/papers/k-lGE1I-TonO
     6. 김영선·오미정 (2009) 치위생과학회지 — https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART001409931
   - 오픈소스 2건(MIT): `dentalcoverageguide/dental-plan-cost-calculator`, `hathix/medicompare`.
   - 개인 상담·관리 기록 도구이며 의료 진단·처방이 아닙니다. TTS 읽기 토글·지금 듣기, 모든 기록 지우기(확인 모달).
5. **음성 입력(말로 적기, STT)** — Web Speech API(`SpeechRecognition`/`webkitSpeechRecognition`, `lang = ko-KR`)
   - 마이크 버튼 4곳: **내 질문 추가** 입력칸, 견적 모달의 **병원 상담 메모**, 회복 탭 **붓기 메모**, **오늘 회복 메모**. 기존 글이 있으면 한 칸 띄어 이어 적습니다.
   - 듣는 동안 버튼이 `그만 듣기`로 바뀌고 상태 줄에 `듣고 있어요…`와 말한 내용이 실시간으로 보입니다. 한 번 더 누르면 멈추고 확정합니다.
   - **오늘 회복 메모 음성 명령**: `항생제 먹었음`(시간대에 맞는 아침/점심/저녁 칸), `가글 했음`, `찜질 했음`, `붓기 약간·뚜렷·심해·없음`, `통증 3점` 같은 말을 체크에 반영하고 토스트로 알려 줍니다. `안 먹었음` 같은 부정 문장과 `붓기 조금 빠짐` 같은 경향 표현은 체크하지 않습니다.
   - 미지원 브라우저(Firefox·iOS WKWebView 등)에서는 버튼을 누르면 안내 문구를 보여 주고, 마이크 권한 거부·무음·네트워크 오류도 한국어로 안내합니다.
   - 설정 탭의 `말로 적기(음성인식) 버튼` 스위치로 4곳 버튼을 한 번에 숨기거나 다시 보이게 할 수 있습니다(기본 켜짐, 설정 유지). 말소리는 브라우저 음성인식을 거쳐 글자로 바뀌고, 바뀐 글자만 이 기기에 저장됩니다.

## 파일

- `index.html` — 앱 본체 (단일 파일, 외부 라이브러리 0)
- `manifest.json`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-180.png`, `icons/icon.svg` — PWA
- `intro.html` — 실제 앱 스크린샷(390px·1440px) 기반 소개 페이지
- `assets/intro/*.png` — 로컬 앱에서 캡처한 스크린샷
- `/workspace/work/implant-care/` — 아이콘 생성 스크립트, 단일 HTML 빌드 스크립트, 테스트, 작업 스크린샷

## 검수

- `work/implant-care/tests/test_local.py` — 로컬 Playwright **212개 체크 통과**: 질문 체크·커스텀 질문·견적 추가/검증/총액 계산/수정/삭제/최종 선택/예시 지우기·복원·회복 단계(D+0·D+3·D+7·D+14)·3일차 리마인드·위험 신호·복약/가글/NRS/붓기 기록과 새로고침 유지·점검 D-Day/완료·루틴·요약 복사/JSON 다운로드·논문 6편 링크/다이얼로그·오픈소스·TTS·전체 지우기·320/390/1440/1024/768 넘침 0·라이트/다크 WCAG AA 위반 0·manifest/아이콘/SW·PWA installability errors `[]`·콘솔 에러 0
- `work/implant-care/tests/test_stt_local.py` — 음성 입력(STT) Playwright **152개 체크 통과**: 모의 `SpeechRecognition`으로 `ko-KR`·듣고 있어요 상태·실시간 미리보기·확정 이어 적기를 4곳 모두 검증, 회복 메모 음성 명령(항생제 시간대·가글·붓기·통증·부정/경향 문장 무시), 미지원 브라우저 안내, 권한 거부/무음/빈 결과 안내, 설정 토글 숨김·유지, 320/390/1440/1024/768 넘침 0, 라이트·다크·듣는 중·오류 상태 WCAG AA 위반 0, 콘솔 오류 0
- `work/implant-care/tests/test_intro_local.py` — intro 23개 체크(이미지 로드·링크·FAQ·섹션·h1 2줄·넘침 0·대비 0)
- `work/implant-care/tests/test_standalone.py` — PC 단일 HTML(file://) 20개 체크
- `work/implant-care/tests/test_live.py` — GitHub Pages 라이브 **42개 체크 통과** + 라이브 스크린샷(`work/implant-care/screenshots/live-desktop-1440.png`, `live-mobile-390.png`, `live-mobile-390-stt.png`, `live-mobile-390-recovery.png`, `live-intro-1440.png`) — 라이브 음성 버튼 4곳·듣고 있어요 상태·회복 메모 저장·음성 명령(gargle/swell) 반영·sw 캐시 `implant-care-v2` 확인 포함
