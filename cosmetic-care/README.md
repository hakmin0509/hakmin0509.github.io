# 화장품 케어 (Cosmetic Care)

내 화장품 선반의 개봉일·PAO 남은 날과 단지형 위생 배지, 같은 시간대에 쓰면 안 되는 성분 궁합, 아침·저녁 루틴과 4일 스킨 사이클링, 피부 컨디션·패치테스트 일지를 한곳에서 챙기는 무료 단일 HTML 웹앱(PWA)입니다. 기록은 기기 브라우저의 `localStorage`에만 저장되고 서버로 보내지 않습니다. 화장품 사용 관리 참고용이며 피부 질환은 피부과 전문의 상담을 권장합니다.

- 라이브 앱: https://hakmin0509.github.io/cosmetic-care/ (PWA `manifest.json`, `sw.js` 캐시 `cosmetic-care-v1`, 아이콘 3종+svg, 상단 `앱 설치` 버튼)
- 소개 페이지: https://hakmin0509.github.io/cosmetic-care/intro.html (실제 앱 스크린샷 7장, 논문 8편·오픈소스 4곳)
- PC 단독 파일: `downloads/화장품_케어.html` (`file://` 동작, 매니페스트 링크 제거, 아이콘 data URI, 소개 링크는 라이브 주소)
- 허브: https://hakmin0509.github.io/apps/ **건강/운동** 카테고리 (전체 35 · 건강/운동 9 · 학습/코칭 5 · 유틸/게임 16 · 사업 5, DOM 재집계) + `apps/icons/cosmetic-care.png` + `sitemap.xml`
- 커밋: `1360f18`(앱·소개·허브·sitemap 배포) · 이후 README·라이브 스크린샷 갱신 커밋은 `hakmin0509.github.io-repo` main 로그 참고
- 피클 미니앱 등록은 하지 않음(웹앱·PWA만).

## 파일
- `index.html` — 앱 본체(HTML+CSS+JS 한 파일, 외부 라이브러리·CDN 없음)
- `intro.html` — 소개 페이지(실제 앱 스크린샷, 충돌 규칙, 사이클링, 일지, 사실 기반 근거, 설치·개인정보)
- `manifest.json`, `sw.js`(cache `cosmetic-care-v1`), `icons/icon-192.png·icon-512.png·icon-maskable-512.png·icon.svg`
- `assets/intro/shot-*.png` — 소개 페이지용 실제 앱 캡처(1440·390)
- `assets/live/live-*.png` — 라이브 배포 후 검수 캡처(`live-app-1440.png`, `live-app-390.png`, `live-intro-1440.png`, `live-hub-card-1440.png` 등)
- `assets/test/*` — 로컬/소개/단독 HTML/허브/라이브 검사 로그와 캡처
- `build_standalone.py` — PC 단독 HTML 빌드 스크립트
- `README.md`

## 탭 구성 (5탭, 모바일 하단 탭 바 · 데스크톱 상단 필 내비)
1. **선반** — 오늘 챙길 화장품 요약, 상태 필터, 제품 카드, 다 쓴 제품·공병 리뷰
2. **궁합** — 같은 시간대 성분 궁합 체크(아침/저녁), 충돌·보완 배너, 규칙 카드
3. **루틴** — 4일 스킨 사이클링 카드, 아침·저녁 체크리스트, 시간대별 담은 제품과 경고 배너
4. **일지** — 오늘 피부 컨디션(수분·유분·트러블·따가움), 최근 7일 추세, 패치테스트 24·48시간 반응
5. **근거** — 면책, PAO 설명, 국내외 논문 8편, 오픈소스 4곳, FAQ, JSON 백업·불러오기·전체 지우기

## 기능 상세

### 1) 내 화장품 선반 (개봉일·PAO·위생 관리)
- **제품 추가·수정 창**: 이름(필수, 빈 이름이면 오류 문구), 브랜드, 카테고리 7종(클렌저·토너·세럼·앰플·크림·선크림·각질·레티놀·마스크), 용기 형태(펌프·튜브 / 단지형), 주요 활성 성분 태그 7종, 개봉일(선택)·PAO(3M/6M/12M/24M), 제조·유통기한(선택).
- **카테고리별 PAO 기본값**: 클렌저 12M, 토너 12M, 세럼·앰플 6M, 크림 6M, 선크림 6M, 각질·레티놀 3M, 마스크 12M.
- **단지형 위생 배지**: 용기를 ‘단지형(손으로 뜸)’으로 고르면 입력 창에 미리보기가 뜨고, 저장하면 카드에 `스패출러 사용 · 위생 주의` 배지가 자동으로 붙습니다(근거: 김선형·임도연 2009, 손가락으로 떠 쓴 크림이 도구 대비 일반 세균 205배).
- **상태 자동 계산**: `미개봉` / `사용중` / `만료 임박(30일 이내)` / `사용기한 지남(폐기 권장)` / `다 씀`. 개봉일이 있으면 `개봉일 + PAO`가 기준(기준 예: 개봉 2026-12-26 + 3M → 2027-03-26), 개봉일이 없으면 유통기한 기준으로 미개봉 D-day를 셉니다.
- **남은 날 진행 막대**(`role=progressbar`, aria-valuenow·aria-valuetext), D-day 표기(D-15 / D+110 / 오늘까지), 만료 임박 임박색·지남 경고색.
- **미개봉 → 오늘 개봉** 버튼, **다 씀 → 공병 리뷰**(별점 1~5, 다시 살래요 체크, 한 줄 리뷰 저장, 선반으로 되돌리기), 삭제는 확인 창(취소 시 유지).
- 상태 필터 칩(전체·사용중·만료 임박·기한 지남·미개봉·다 씀)과 개수 표시. 빈 상태에서 `예시 선반 채워 보기`(예시 제품 9개+일지 4일+패치테스트 1건) 가능.

### 2) 성분 궁합 · 충돌 자동 체커
- 태그 7종: 레티놀/레티날, AHA/BHA/PHA, 고함량 비타민C, 나이아신아마이드, 벤조일퍼옥사이드, 히알루론산/세라마이드/판테놀, SPF 자외선차단제.
- 시간대(아침/저녁)별로 태그를 고르면 즉시 결과가 바뀝니다(`role=alert` 배너) + `내 루틴에서 불러오기`, `비우기`.
- 규칙:
  - 레티놀 + AHA/BHA → 장벽 자극·건조 위험 (격일 스킨 사이클링 권장)
  - 레티놀 + 고함량 비타민C → pH·자극 부담 (비타민C는 아침, 레티놀은 밤 분리 권장)
  - 레티놀 + 벤조일퍼옥사이드 → 산화·자극 (동시 사용 비권장)
  - 레티놀 + 히알루론산/세라마이드/판테놀 → 자극 완화 보완 조합
- 충돌 시 내 선반에서 해당하는 **제품 이름**을 함께 보여 줍니다(만료·다 쓴 제품은 제외).

### 3) 아침·저녁 루틴 & 4일 스킨 사이클링
- **체크리스트**: 아침 4단계(세안 → 진정·항산화 → 보습 → 선크림) / 저녁 3단계(세안 → 활성·회복 → 장벽 크림). 단계를 누르면 오늘 날짜(`log[YYYY-MM-DD]`)에 저장되고 `0/4` 카운트, 모두 체크하면 완료 토스트, `체크 비우기` 지원. 각 단계 아래에는 이 시간대에 담은 제품 이름이 연결돼 보입니다.
- **4일 스킨 사이클링**: 1일차 각질·산 / 2일차 레티놀 / 3~4일차 장벽 회복. 오늘 차례를 강조(`aria-current="step"`)하고, 드롭다운으로 오늘을 1~4일차로 다시 맞출 수 있습니다(`cycleStart` 변경).
- **오늘 사이클 제품 넣기**: 그날 태그(acid/retinol/barrier)에 맞는 선반 제품을 저녁 루틴에 넣고, 같은 날 쓰면 안 되는 성분(예: 1일차에 레티놀)은 빼서 토스트로 알려 줍니다.
- **시간대별 담은 제품**: 선반 제품을 고르거나 뺄 수 있고, 담는 순간 같은 시간대 성분을 평가해 **충돌 배너**(`role=alert`), 보완 조합 배너, 사용기한 지난 제품 경고가 루틴 카드 위에 즉시 표시됩니다.

### 4) 피부 컨디션 · 패치테스트 일지
- **오늘 피부 컨디션**: 수분·유분·트러블·따가움을 1~5로 선택(각 5버튼, `aria-pressed`), 한 줄 메모. 점수 = `(수분 + (6−유분) + (6−트러블) + (6−따가움) − 4) ÷ 16 × 100`으로 100점 환산(예: 4·2·1·1 → 88점). 저장 전에는 `수정 중 · N점`, 저장 후 `저장됨 · N점`.
- **최근 7일 추세**: 기록이 있는 날의 막대(60점 이상 초록, 40~59점 주황, 40점 미만 빨강)와 평균·어제 대비 문장. 기록 없는 날은 `-`.
- **새 제품 패치테스트**: 제품(선반 이름 자동완성), 부위(귀 뒤·팔 안쪽·턱선·목·손목), 시작일(오늘 기본). 기록마다 24시간·48시간 반응(아직 안 봤어요 / 반응 없음 / 약한 붉어짐 / 가려움 / 따가움 / 붉은 발진)을 고르면 판정이 `관찰 중` → `통과`(48시간 반응 없음) 또는 `중단 권장`(붉어짐·가려움·따가움·발진 중 하나)으로 자동 변경.

### 5) 근거·가이드 탭
- 면책: **화장품 사용 관리 참고용이며 피부 질환은 피부과 전문의 상담을 권장합니다.**
- PAO(개봉 후 사용기한) 설명, 국내외 논문 8편(브리프의 6개 항목: 국내 2편·해외 6편), 오픈소스 4곳(구조만 참고, 코드 미사용), FAQ, 기록 관리(JSON 백업/불러오기/전체 지우기).
- **논문 8편(원문 확인 후 표기)**
  1. 김선형, 임도연. 화장품의 사용기간과 사용방법에 따른 미생물 오염도. 한국미용학회지 2009;15(3):1059-1065. (KCI ART001381197) — 손가락 크림 vs 도구 크림 일반 세균 205배
  2. 김광곤, 강인숙, 류종아, 하동룡, 김은선, 서진종. 화장품의 보존제 함량 및 사용기간에 따른 미생물오염도 조사. 한국피부미용향장학회지 2013;8(1):39-47. (earticle A200230) — 3개월 사용 후 30개 중 13개에서 일반 세균·효모·곰팡이 검출(허용 기준 이내)
  3. Lee HJ, Jeong SE, Lee S, Kim S, Han H, Jeon CO. Effects of cosmetics on the skin microbiome of facial cheeks with different hydration levels. MicrobiologyOpen 2017;7(2):e00557. PMC5911989 — 4주 후 수분 증가·TEWL·거칠기 감소
  4. Hwang BK, Lee S, Myoung J, Hwang SJ, Jeong ET, Park SG, Youn SH. Effect of the skincare product on facial skin microbial structure and biophysical parameters: A pilot study. MicrobiologyOpen 2021;10(5):e1236. PMC8494714 — 한국인 여성 25명 4주, 수분·결 개선
  5. Haftbaradaran B, Abedi D, Jalali M, Bagherinejad MR. Microbial quality survey of sunscreen products in Iranian market. Adv Biomed Res 2014;3:180. PMC4166056 — 개봉 3개월 36.6/70/46.6%, 6개월 36.6/70/50%에서 문제 미생물 검출
  6. Zhong J, Zhao N, Song Q, Du Z, Shu P. Topical retinoids: Novel derivatives, nano lipid-based carriers, and combinations to improve chemical instability and skin irritation. J Cosmet Dermatol 2024;23(10):3102-3115. PMC13649105
  7. Narsa AC, Suhandi C, Afidika J, Ghaliya S, Elamin KM. A Comprehensive Review of the Strategies to Reduce Retinoid-Induced Skin Irritation in Topical Formulation. Dermatol Res Pract 2024;2024:5551774. PMC11344648 — 레티노이드 피부염과 보습·장벽 개선 병행
  8. Pryor S, Semersky A, Sabev T. Stackable Medical-Grade Skincare for the Cosmetic Medicine Patient: A Long-Term Pilot Assessment. Aesthet Surg J Open Forum 2024;6:ojae037. PMC11150041 — 다중 활성 겹침 자극, 4단계 루틴 1년 순응도
  - 브리프 표기와 다른 점: 5번은 원문상 제1저자가 **Haftbaradaran B**이고 Bagherinejad MR이 교신저자입니다. 그래서 앱·소개 페이지에는 `Haftbaradaran·Bagherinejad 등`으로 정확히 표기했습니다.
- **오픈소스 4곳**: `htetoowai219/KuroShelf`(Kotlin, 오프라인 AM/PM 루틴·PAO 추적), `JStanoeva/dewy`(TypeScript, 루틴·제품 추적), `Bethashcroft/skinroutine-app`(TypeScript), `linettekuhn/glasskyn`(React Native·FastAPI·LangChain, RAG 성분 안전 분석). 구조와 기능 구성만 참고, 코드 미사용.

## 디자인
- 밝은 민트그레이 바탕 `#F1F4F3`, 22px 무테두리 흰 카드, 단일 강조색 딥 틸 `#0B6B5F`(흰 글자 대비 6.4:1), 상태색 ok `#0B6B5F`·warn `#8A4B00`(연한 틴트 위 5.9:1)·bad `#A8261A`(연한 틴트 위 6.1:1), `tabular-nums`, 본문 16px, 라벨 12.5px 이상.
- **라이트 모드 고정**: `color-scheme: light`, `theme-color` `#F1F4F3`, `@media (prefers-color-scheme: dark)` 규칙 없음. 시스템이 다크 모드여도 같은 라이트 화면(검사 C6·L15).
- 모바일(390·320) 1열 카드 + 하단 탭 바, 데스크톱(1440) 2열 카드 + 상단 탭 필. 모든 뷰포트에서 가로 넘침 0. 버튼·칩·단계·탭은 최소 24px(대부분 40~56px) 터치 타깃.
- 모션: 패널 전환 페이드 220ms `ease-out`, 버튼 `:active scale(0.97)` 140ms, 토스트 240ms, 호버는 `(hover:hover) and (pointer:fine)`에서만, `prefers-reduced-motion`에서 위치·스케일 모션만 제거.

## 검수 결과 (2026-12-26)
- **로컬 전수 테스트 153/153 통과** (`assets/test/local-test.log`): 빈 상태, 제품 추가·이름/미래 개봉일 오류, 단지형 미리보기·배지, 사용중/만료 임박/기한 지남/미개봉 경계, 오늘 개봉, 필터, 수정, 다 씀→공병 별점·재구매·리뷰→새로고침 유지→선반 복원, 삭제 취소/확정, Esc 닫기, 궁합 충돌 3종·보완 1종·루틴 불러오기·비우기, 루틴 사이클 1·2·3일차 적용과 충돌 배너, 체크 저장·초기화, 일지 점수·7일 추세·저장, 패치테스트 추가·48시간 판정 전환·삭제, 면책·논문 8·오픈소스 4·링크, JSON 백업(9개 제품·일지 4일·패치 1건), 탭 방향키, 전체 초기화, 5뷰포트(1440·1024·768·390·320) 넘침 0·화면 밖 요소 0·터치 타깃 24px 이상·모든 탭 넘침 0, 다크 설정에서 라이트 고정.
- **소개 페이지 36/36 통과** (`assets/test/intro-test.log`): 5뷰포트 넘침 0, 화면 밖 요소 0, 이미지 7장 로드, 콘솔·404 0, 섹션 9개, h1 1개, 본문 이미지 alt, 논문 8·오픈소스 4·면책·4일 카드 4·규칙 4, 외부 링크 새 창, 다크 설정 라이트.
- **PC 단독 HTML 15/15 통과** (`assets/test/standalone-test.log`): `file://`에서 매니페스트 없음·아이콘 data URI·소개 링크 라이브 주소, 예시 8개, 제품 추가, 새로고침 유지, 탭 전환, 논문 8·오픈소스 4, 오류 0.
- **허브 12/12 통과** (`assets/test/hub-test.log`): DOM 전체 35 = 건강/운동 9 + 학습/코칭 5 + 유틸/게임 16 + 사업 5, 필터 칩 숫자 = DOM, 리드·og 35개, 카드 링크·아이콘, 건강/운동 필터 9개.
- **라이브 25/25 통과** (`assets/live/live-test.log`): 라이브 앱·소개·허브, 매니페스트·SW·아이콘 200, 서비스워커 active, 충돌 배너·루틴 2일차·체크 저장·일지 88점, 새로고침 유지, 390·320·1440 넘침 0, 다크 설정 라이트, 라이브 소개 이미지 7장, 허브 DOM 35·건강/운동 9.
- **impeccable detect**: `index.html` 0건 · `intro.html` 0건 (v4.13.20).
- **라이브 스크린샷**: `projects/cosmetic-care/assets/live/live-app-1440.png`, `live-app-390.png`, `live-intro-1440.png` (+ `live-check-1440.png`, `live-routine-1440.png`, `live-journal-1440.png`, `live-hub-1440.png`, `live-hub-card-1440.png`, `live-intro-390.png`). 저장소에도 `cosmetic-care/assets/live/`로 복사.

## 참고·한계
- 데이터는 기기 브라우저 `localStorage`(`cosmetic-care-v1`)에만 저장합니다. 계정·서버 동기화는 없고 JSON 백업으로 옮길 수 있습니다.
- ‘예시 선반 채워 보기’는 이름이 아니라 예시 데이터이며, 언제든 수정·삭제·전체 초기화할 수 있습니다.
- 생리 주기·임신·복합성 피부 등 개인별 활성 성분 반응은 다를 수 있습니다. 충돌 경고는 논문에서 보고된 조합을 규칙으로 정리한 참고 정보이며 진단이 아닙니다.
- 두 날짜 입력은 브라우저 로케일 설정에 따라 표시 형식(mm/dd/yyyy 등)이 달라질 수 있습니다.
- 수출바우처·타 앱과 무관한 독립 웹앱이며, 기존 `suncare-ai`(선케어·저속노화 AI)와는 기능이 겹치지 않게 선반(PAO·위생)·성분 궁합·스킨 사이클링·패치테스트 일지에 한정했습니다.
