# 사업 냉정 검증 스튜디오 (Launch Viability Lab)

사업 아이디어를 **6차원 가중 채점**으로 냉정하게 가르고, **이사회 점수(10점)와 가상 고객 패널 10인**의 반응, **단위경제·손익분기·현금 회수**, **9칸 린 캔버스와 0원 검증 실험 5단계**까지 한 화면에서 정리하는 무료 웹앱(PWA)입니다. v1.1에서는 **한 줄 아이디어 설명 → 🤖 AI 자동 채점(무료 Gemini API, 선택)**을 더했습니다.

- **라이브 앱**: https://hakmin0509.github.io/launch-viability-lab/
- **소개 페이지**: https://hakmin0509.github.io/launch-viability-lab/intro.html
- **앱 허브**: https://hakmin0509.github.io/apps/ (사업 카테고리. DOM 재집계 전체 57·사업 10)
- **PC용 단독 HTML**: `/workspace/downloads/사업_냉정_검증_스튜디오.html` (더블클릭해 `file://`로 열림, manifest·서비스워커 없음, 아이콘 인라인 data URI)
- **소스 폴더**: `/workspace/projects/launch-viability-lab/` → 배포 저장소 `launch-viability-lab/`
- **커밋**: `980693a` (v1.1 AI 자동 채점·허브 카드 v1.1·검수 스크립트), `fb2a95b` (README·소개/라이브 스크린샷·검수 로그), `5227bb3`·`0eacf72` (v1.0 최초 배포)

---

## 1. 핵심 기능 5가지

### ① 사업 아이디어 6차원 냉정 채점 & GO/NO-GO 판정 + 레이더 차트 (검증 채점 탭)
- **원클릭 실전 프리셋 5종**
  1. 하우스온 곰팡이 제거 (당근/숨고 0원 영업) · 가중 4.04/5 · GO · Profitable
  2. 순공코치 / AI 공부 매니저 (공부방 B2B·학부모) · 가중 3.02/5 · CONDITIONAL GO · Close — **founder-skill v15.3 실제 검증 기록(이사회 6.0/10 · 패널 25% · 개선 여지 있음)을 기본값으로 탑재**
  3. 몇도냥 · 숨이랑 (동물병원/아마존 유통) · 가중 3.20/5 · 법규/인증 미해결 레드플래그 → NO-GO(보류) · Not yet
  4. 해외 양방향 AI 꽃배달 컨시어지 · 가중 3.14/5 · 머릿속 아이디어 레드플래그 → NO-GO(보류) · Not yet
  5. 사업 검증 사이트 유료 서비스 · 가중 2.73/5 · 머릿속 아이디어 레드플래그 → NO-GO(보류) · Not yet
- **6대 가중치 채점** (합 100%): ① 문제-해결 적합성 25% ② 재무·현금흐름 적합성 25% ③ 시장 크기·수요 빈도 20% ④ 경쟁 우위·차별화 15% ⑤ 실행 준비도·창업자 적합 10% ⑥ 법적·운영 리스크 5%. 각 차원 1.0~5.0 슬라이더.
- **6차원 판정**: 가중 4.0+ `GO` / 3.0~3.9 `CONDITIONAL GO` / 3.0 미만 `NO-GO`
- **치명적 레드플래그 오버라이드** (3종 체크박스)
  - 선투입 현금 1,000만 원 이상인데 사전 구매 검증 0건
  - 법규/인증 미해결 상태에서 판매
  - 고객 고통이 아닌 내 머릿속 아이디어
  - 켜지면 GO → `CONDITIONAL GO` 강제 하향, 나머지는 `NO-GO (보류)`로 내려가고 빨간 경고 배너 표시. 이사회 판정은 `Not yet`.
- **이사회 심사 점수 & 3단계 판정 (founder-skill 통합)**
  - 이사회 종합 점수(10점) = 6차원 가중 점수(5점) × 2 (소수 1자리)
  - `Profitable` = 이사회 7.0점 이상 **그리고** 패널 20% 이상 · `Close` = 5.0~6.9점 · `Not yet` = 5.0점 미만 또는 레드플래그 발동
- **가상 고객 패널 10인 냉정 반응 시뮬레이터**
  - 의향 비율(%) = round(문제 해결 적합성 × 3.5 + 가격대 수용 × 3.0 + 대체재 대비 차별성 × 2.3), 0~100% 클램프
  - 세부 값 3개는 6차원 점수(①②④)에서 자동으로 들어오고 슬라이더로 직접 수정 가능
  - 의향 비율 칸(%) 직접 수정 가능 → 직접 고치면 그 값이 우선하며 `Profitable` 판정도 다시 계산(예: 35% → 10%면 Close)
  - `자동 계산으로 되돌리기` 버튼, 10칸 지갑 열 인원 도트, 합격선 20% 눈금 미터
  - **패널의 솔직한 거절 사유 3가지** 자동 생성(가장 약한 축 순) + 입력칸에서 직접 수정 가능
- **Canvas 6각형 레이더 차트** 실시간 렌더링(4.0·3.0 기준선 강조, 좁은 화면은 짧은 축 라벨), 비교 아이디어 겹쳐 보기
- **localStorage 다중 아이디어 저장·비교 랭킹 보드**: 저장·점수순 정렬·불러오기·비교(레이더 겹침)·삭제(확인)·새 아이디어로 비우기
- 하단 `실험·캔버스` 탭에 **JSON 백업(내보내기)/복원(불러오기)** — 깨진 JSON·모양 다른 JSON 에러 처리

### ② 단위경제(Unit Economics) · 손익분기점 & 현금 버팀 계산기 (재무·손익 탭)
- **입력 7가지**: 초기 선투입 비용, 월 고정비(광고·서버·임대료), 건당 판매가, 건당 원가·수수료, 고객 획득 비용(CAC), 월 예상 재구매·유지 개월, 월 예상 판매 건수(기본 시나리오)
- **자동 계산**: 건당 공헌이익, 마진율(%), 손익분기 판매량(BEP = 월 고정비 ÷ (공헌이익 - CAC)), 초기 투자금 회수 개월, LTV(공헌이익 × 유지 개월), LTV:CAC(3:1 이상 양호, 1:1 미만 적자 경고, CAC 0원이면 ∞), 기본 월 매출·월 순이익
- **현금 버팀 진단 배너**: 건당 첫 거래 순이익 0원 이하 / LTV:CAC 1:1 미만 / 기본 월 적자 / LTV:CAC 3:1 미만 / 양호
- **Canvas 손익 막대 차트**: 보수 50%·기본 100%·낙관 150% 시나리오별 월 매출(네이비)·월 비용(회색)·월 순이익(그린/레드) + 적자 막대 아래로
- **3가지 시나리오 테이블**: 시나리오·월 판매·월 매출·월 비용·월 순이익·회수 개월
- 계산 공식 4개를 같은 탭에 설명
- 프리셋 숫자 예: 하우스온 곰팡이(투자 150만·고정 30만·판매가 45만·원가 11만·CAC 2.5만·유지 1개월·월 4건 → 공헌이익 340,000원 75.6%·BEP 1건·회수 1.6개월·LTV:CAC 13.6), 순공코치(투자 4만·고정 1만·월 29,000원·변동비 3,070원·CAC 1만·유지 6개월·월 3곳 → 공헌이익 25,930원 89.4%·BEP 1건·회수 1.1개월·LTV 155,580원·LTV:CAC 15.6)

### ③ 9칸 린 캔버스 & 0원 검증 실험 설계기 (실험·캔버스 탭)
- **린 캔버스 9칸**: 문제 / 고객 / 핵심가치 / 해결책 / 채널 / 수익 / 비용 / 핵심지표 / 경쟁우위 — 프리셋마다 자동 채움, 자동 높이 조절
- **0원 검증 실험 5단계 보드** (The Experimentation Machine, Paliwal, Jansen & Brinkkemper 2022): 가정 정의(As a [역할], I state that [문장]) → 실험 설계 → 실행 → 증거 수집(문의·반선결제·예약 수, 메모) → 결정(수용/기각/수정). 단계별 완료 표시와 진행 N/5
- **0원 검증 액션 체크리스트 10개**(프리셋마다 문구가 다름) + 완료 N/10. 예: 당근 무료 소식으로 시공 전·후 사례 올리기, 지인 5명에게 의향만 묻기, 경쟁사 불만 리뷰 10개 수집, 공부방 5곳 파일럿 제안, 인증 요구사항 1장 정리
- 수용 기준 칸, **한 장 심사 리포트 복사** (판정·차원별 점수·패널·거절 사유·손익·3시나리오·린 캔버스 9칸·실험 5단계를 텍스트로) + 미리보기
- **JSON 백업·복원·전체 초기화**

### ④ 참고 오픈소스·국내외 논문 근거 (근거·가이드 탭)
- 오픈소스 4곳: `zhan1206/startup-idea-validator`, `usamadoescode/startup-idea-validator`, `elvismusli/business-validator`, `Mathews-Tom/armory` — 링크·역할 정리
- 논문 5편
  1. 김재현·남정민(2018), 소상공인의 창업 경영진단과 컨설팅을 위한 린 스타트업의 활용 사례연구, 벤처창업연구 13(4), 183~196, `doi:10.16972/apjbve.13.4.201808.183`
  2. 진재근(2019), 소상공인의 핵심성공요인에 관한 연구, KBM Journal 3(2), 59~78
  3. Harms & Schwery(2020), Lean Startup: Operationalizing Lean Startup Capability and testing its performance implications, JSBM 58(1), 200~223, `doi:10.1080/00472778.2019.1659677`
  4. Rentucan, Largo, Racaza, Lavilles & Velasco(2026), Business viability expert system model for startups in developing economies, Procedia Computer Science, `doi:10.1016/j.procs.2026.07.092`
  5. Paliwal, Jansen & Brinkkemper(2022), The Experimentation Machine, CEUR-WS Vol-3316 industry paper 2
- 6차원 채점표·판정 규칙·사용 5단계·FAQ·개인정보와 한계

### ⑤ 🤖 AI 자동 채점 (선택 · 무료 Gemini API) + ⚙️ API 키 설정
- **검증 채점 탭 맨 위 AI 자동 채점 카드**: `아이디어 한 줄 설명 (누구에게 무엇을 얼마에 파는지)` 입력칸 + `🤖 AI 자동 채점` 버튼.
- **⚙️ API 키 설정 모달** (상단 바 ⚙️ 버튼·카드 안 `⚙️ API 키` 버튼으로 열기):
  - `type="password"` 입력칸 + `보기/숨기기` 토글, 키는 `localStorage`(`launch-viability-lab.gemini-key.v1`)에만 저장하고 다시 표시하지 않음(마스킹 `••••끝4자`).
  - `키 저장/키 바꾸기`·`연결 테스트`(GET `/v1beta/models/{model}`)·`키 삭제`, 모델 선택(`gemini-2.5-flash` 기본 / `gemini-2.5-flash-lite`).
  - 안내 문구: "입력한 키와 아이디어는 서버에 저장되지 않고 브라우저에서 Google Gemini API로만 직접 전송됩니다."
  - **API 키가 없어도 프리셋 5종·슬라이더·손익 계산기·린 캔버스·0원 실험은 100% 그대로 동작**합니다.
- **키가 있을 때**: 브라우저가 `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`를 직접 호출(`x-goog-api-key` 헤더, `responseMimeType: "application/json"`, `gemini-2.5-*`는 `thinkingConfig.thinkingBudget: 0`, 냉철한 `founder-skill` 시스템 프롬프트)해 아래 JSON을 한 번에 받아 화면 모든 입력값에 반영합니다.
  - `scores`: 6차원 점수(1.0~5.0) + 차원별 짧은 근거 코멘트 → 슬라이더·총점·판정·레이더 갱신, 각 차원 아래 `AI 근거 · …` 표시
  - `redFlags`: 레드플래그 3종 → 체크박스·강제 하향 배너
  - `panel`: 가상 고객 패널 의향 비율(%)·거절 사유 3가지 → 패널 카드(`AI가 제시한 비율` 표시)
  - `finance`: 초기 선투입·월 고정비·판매가·원가·CAC·재구매 유지 개월·월 판매 건수 → 재무·손익 계산·3시나리오·차트
  - `leanCanvas`: 9칸 요약 + `firstStep`(오늘 해볼 0원 실험 1단계) → 린 캔버스·실험 설계·첫 체크리스트·수용 기준·가정
  - `ideaName`(프리셋 상태에서만)·`summary`(AI 총평) → 이름·상태 문구·심사 리포트 `AI 채점 근거`/`AI 총평` 줄
  - 호출 중 로딩 상태(`AI 채점 중…`, 버튼 비활성·`aria-busy`, 라이브 리전) 표시. 오류(400/401/403·429·404 모델 폴백·네트워크·타임아웃·JSON 파싱·차단) 시 **기존 값은 유지**하고 한국어 안내 표시.
  - 모델 404/400(모델 오류)이면 `gemini-2.5-flash-lite` → `gemini-2.0-flash` 순으로 자동 재시도.
- **키가 없을 때**: `🤖 AI 자동 채점`을 누르면 키 설정 모달이 열리고, `키가 아직 없어요 · 데모 자동 채점(규칙 기반 키워드 분석)으로 채워보기` 버튼(카드 안·모달 안)으로 키 없이 체험할 수 있습니다. 데모는 카테고리 키워드 8종(청소·시공, 학습·교육, 앱·AI·구독, 음식·카페, 반려동물, 미용·건강, 제품 판매·수출, 상담·B2B)과 금액 추출·레드플래그 규칙으로 같은 JSON 모양을 만들어 채웁니다(네트워크 호출 0).
- **저장·개인정보**: AI 근거는 아이디어 저장·JSON 백업·새로고침에 함께 유지되며, API 키는 앱 저장소(`launch-viability-lab.v1`)·JSON 내보내기에 절대 섞이지 않습니다.

---

## 2. 디자인·기술 원칙

- **라이트 모드 고정**: `color-scheme: light`, `@media (prefers-color-scheme: dark)` 규칙 없음 (다크 설정 브라우저에서도 배경 `#F7F8FA` 확인)
- **모바일 1열 우선**: 320~767px 완전 1열 + 하단 탭 바(4탭, safe-area 대응), 768px+ 상단 탭, 1024px+ 최대 2열
- **시각 톤**: `#F7F8FA` 배경 · `#FFFFFF` 카드 · 심사 네이비 `#0F172A` · 패스 그린 `#059669` · 레드플래그 `#DC2626` · 주의 앰버 `#D97706`
- **외부 라이브러리 0** (폰트·스크립트·CSS 외부 요청 0), 아이콘은 인라인 SVG
- **PWA 완비**: `manifest.json`(id `/launch-viability-lab/`, 테마 `#0F172A`, 아이콘 192/512/maskable-512/svg), `sw.js`(`launch-viability-lab-v2`, 네트워크 우선+오프리인 캐시 — 다른 출처 Gemini API 요청은 가로채지 않음), 상단 `📲 앱 설치` 버튼(beforeinstallprompt + 미지원 부라우저 안내 다이얼로그)
- **v1.1 앱 메타**: `app-version v1.1`, 상단 바 `⚙️ API 키` 버튼(저장되면 그린 틴트), 모달은 `Esc`·배경 클릭·닫기 버튼으로 닫힘, 키 입력과 AI 결과는 모두 `localStorage`에만 저장
- **접근성**: 터치 타깃 44px 이상(모든 버튼·탭·칩·입력·체크 행·요약·링크), `role="tablist"` 대신 버튼 탭 + `aria-current`, `:focus-visible` 링, 라이브 리전(`role="status"`), 폼 `label`·`aria-describedby`, 레드플래그 배너 `role="alert"`, `prefers-reduced-motion` 대체
- **아이콘**: 네이비 라운드 사각형 + 흰 돋보기 + 그린 체크 + 레드 깃발 (`icons/icon.svg`, `icon-maskable.svg`에서 192/512/maskable PNG 렌더)

### 파일 구조
```
projects/launch-viability-lab/
  index.html            # 앱 본체 (조립된 단일 HTML)
  intro.html            # 소개 페이지 (실제 앱 스크린샷 14장)
  manifest.json · sw.js
  icons/                # icon.svg, icon-maskable.svg, icon-192.png, icon-512.png, icon-maskable-512.png
  src/                  # head.html(CSS), body.html, data.js(프리셋), app.js(로직)
  build.py · make-icons.py
  assets/intro/         # 소개 페이지용 실제 앱 스크린샷 23장 (1440/390)
  assets/live/          # 라이브 검증 스크린샷
  assets/test/          # 테스트 스크립트·로그·detect JSON·샘플
  README.md
```

---

## 3. 검수 결과

| 검수 | 결과 | 비고 |
|---|---|---|
| 로컬 전수 테스트 (`tmp-lvl-local-test.py`) | **307/307 PASS** | 기존 204개 전부 통과(프리셋 5종·슬라이더·레드플래그·패널·재무·캔버스·랭킹·JSON·반응형 1440/1024/768/390/320 넘침 0·터치 44px·라이트 고정·PWA) + v1.1 AI 103개: 키 없음 상태·데모 라벨·빈/짧은 입력 에러·키 모달(비밀번호·보기 토글·짧은 키 에러·저장·마스킹·로컬 저장·연결 테스트 200/401·모델 변경)·Gemini 모킹 성공(요청 URL·`x-goog-api-key`·`responseMimeType`·`thinkingConfig`·founder-skill 프롬프트·입력 포함·로딩 상태·6차원 점수·레드플래그 강제 하향·패널 44%·재무 계산·린 캔버스 9칸·firstStep·리포트·저장소에 키 미포함·새로고침 유지)·오류 401/429/400 모델 폴백/깨진 JSON/차단/네트워크에서 기존 값 유지·키 삭제·데모 3종(청소 3.74/수출 인증 레드플래그·공부방 29,000원)·모달 데모 버튼·키 없이 프리셋 정상·외부 요청은 모킹한 Gemini 도메인뿐·콘솔 0 |
| 소개 페이지 (`tmp-lvl-intro-test.py`) | **56/56 PASS** | h1 1개·섹션 9개·이미지 14장 로드·alt·앵커 6개·CTA→앱 이동·1440/1024/768/390/320 넘침 0·터치 44px·라이트 고정·콘솔 0·외부 요청 0 (v1.1 AI FAQ·안내 문구 반영) |
| PC 단독 HTML `file://` (`tmp-lvl-standalone-test.py`) | **63/63 PASS** | manifest·SW 없음, standalone 메타, apple-touch-icon data URI, 외부 icons 참조 0, `file://`에서 프리셋·슬라이더·레드플래그·재무·캔버스·체크리스트·리포트·localStorage 저장/새로고침 유지·탭·320~1440 넘침 0·콘솔 0 + AI(키 모달·키 로컬 저장·모킹 성공·401 유지·데모 오프라인 동작·네트워크 0) |
| 앱 허브 (`tmp-lvl-hub-test.py`) | **30/30 PASS** | DOM 재집계로 칩 숫자(전체 57·건강/운동 11·학습/코칭 8·유틸/게임 28·사업 10)=DOM, 안내 문구·og:description·meta description 일치, 카드 메타 `사업 · v1.1`·설명 AI 문구·아이콘 200·링크·aria-label·사업 필터 표시·sitemap 2건 추가·XML 유효·중복 0·콘솔 0·4xx 0·넘침 0 |
| 라이브 검증 (`tmp-lvl-live-test.py`) | **62/62 PASS** | HTTP 200(앱·소개·manifest·sw·아이콘 4종), SW active·제어·캐시 `launch-viability-lab-v2`(v1 삭제), 라이브 AI 카드·키 모달·보안 문구·비밀번호 입력·데모 자동 채점 3.74/5·프리셋 전환 시 AI 상태 초기화, 라이브 프리셋(순공코치 6.0/10·25% Close, 몇도냥 레드플래그 NO-GO 보류)·슬라이더·패널 직접 수정/자동 되돌리기·재무·캔버스/실험·저장/새로고침 유지/삭제·소개 이미지 14장 로드·허브 라이브 카드·DOM 일치(전 57·사업 10), 콘솔/페이지 에러 0, 4xx/5xx 0, 외부 도메인 요청 0, 모바일 390 전 탭 넘침 0·터치 44px |
| `impeccable detect` | **0건 / 0건 / 0건** | `index.html` 0건, `intro.html` 0건, 프로젝트 폴더 0건 (`assets/test/detect-index.json`, `detect-intro.json`, `detect-folder.json`) |

- 테스트 스크립트: `/workspace/tmp-lvl-local-test.py`, `tmp-lvl-intro-test.py`, `tmp-lvl-standalone-test.py`, `tmp-lvl-hub-test.py`, `tmp-lvl-live-test.py`, `tmp-lvl-shots.py`, `tmp-lvl-hub-update.py` (사본은 `assets/test/`)
- 빌드: `python3 /workspace/projects/launch-viability-lab/build.py` → `index.html` + `/workspace/downloads/사업_냉정_검증_스튜디오.html` · `--deploy`로 배포 저장소 복사
- **필수 라이브 스크린샷 3장**: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-intro-1440.png` (+ `live-study-1440.png`, `live-flag-1440.png`, `live-finance-1440.png`, `live-canvas-1440.png`, `live-hub-card-1440.png`, `live-mobile-score-390.png`, `live-verdict-card-1440.png`)

---

## 4. 알려진 한계

- 점수·이사회 점수·고객 패널은 입력한 점수와 숫자로 계산한 **참고용 추정**입니다. 투자·법률·세무 자문이 아니며 실제 고객 인터뷰·선결제를 대신하지 않습니다.
- **🤖 AI 자동 채점**은 사용자가 넣은 무료 Gemini API 키로 브라우저가 `generativelanguage.googleapis.com`을 직접 호출할 때만 동작합니다. AI가 만든 점수·재무 수치·린 캔버스는 부정확하거나 과장될 수 있는 **참고용 추정**이며, 실제 시장 가격·법규는 직접 확인해야 합니다. 키가 없으면 규칙 기반 데모 자동 채점(카테고리 키워드 8종 기반 예시)만 동작합니다.
- Gemini API 키는 이 브라우저의 `localStorage`에만 저장됩니다. 공용 기기에서는 ⚙️ API 키 설정에서 키를 삭제하세요. 브라우저 데이터를 지우면 키도 사라집니다.
- 가상 고객 패널 의향(%)은 세 축(문제 해결 적합성·가격대 수용·대체재 대비 차별성)의 가중 합산 공식 값이며, 사용자가 직접 고칠 수 있습니다.
- 프리셋의 사업 수치와 내용은 공개 사업 메모를 바탕으로 한 시작용 예시이고, 순공코치 프리셋만 founder-skill 실검증 기록(이사회 6.0/10·패널 25%)을 반영했습니다.
- 모든 기록은 브라우저 `localStorage`에만 저장되므로 브라우저 데이터를 지우면 함께 사라집니다(JSON 백업으로 보관 가능).
- 스크린샷은 2026-12-27 v1.1 시점의 앱 화면입니다.
