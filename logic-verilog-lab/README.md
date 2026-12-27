# 반도체 논리회로 & RTL 설계 스튜디오 (Logic & Verilog Lab)

AND·OR·NOT부터 D 플립플롭·SR 래치·2:1 MUX·7세그먼트까지 17종 부품을 놓고 이어 회로를 그리면, 0/1 신호 흐름 애니메이션·자동 진리표와 불 대수 간략식·로직 애널라이저 타이밍 파형·Verilog RTL 변환·테스트벤치 5종 채점까지 한 화면에서 확인하는 무료 웹앱(PWA). 외부 라이브러리 0개, 회로는 이 브라우저에만 저장합니다.

- 라이브: https://hakmin0509.github.io/logic-verilog-lab/ · 소개: https://hakmin0509.github.io/logic-verilog-lab/intro.html
- PC 단독 파일: `downloads/반도체_논리회로_시뮬레이터.html` (`file://` 동작, manifest 링크 제거·SW 등록 제거·apple-touch-icon data URI 인라인·소개 링크는 라이브 URL로 치환)
- 허브: `/apps/` **학습/코칭** 카테고리 (커밋 시점 DOM 재집계 전체 56 · 건강/운동 11 · 학습/코칭 8 · 유틸/게임 28 · 사업 9)
- 커밋: `5b431c9` (hakmin0509.github.io-repo main, 앱·허브·sitemap) + README·라이브 검수 커밋
- 피클 미니앱은 만들지 않음(웹앱·PWA만). 외부 라이브러리 0개.

## 파일
- `src` 역할의 작업 폴더 `/workspace/tmp-lvl/`: `01_head.html`(헤드·CSS 앞부분) + `style.css` + `02_body.html`(4탭 본문·탭바·토스트) + `app-data.js`(부품 정의·프리셋 6종·미션 5종) + `app-logic.js`(시뮬레이터·캔버스·진리표·파형·Verilog·테스트벤치) + `03_tail.html` → `build.py`가 `index.html`로 합치고 PC 단독 HTML·`intro.html` 배포본을 만듦
- `index.html` — 앱 본체(단일 파일, 외부 의존 없음). localStorage에 현재 회로·저장 목록 보관, PWA 등록(http/https에서만)
- `intro.html` — 소개 페이지(실제 앱 스크린샷 10장, 부품·프리셋 6종, 파형 밴드, 진리표, Verilog, 미션 5종 표, 폰 화면 4장, 사용 순서 5단계, 오픈소스 4곳·논문 4편)
- `manifest.json`, `sw.js`(cache `logic-verilog-lab-v1`), `icons/icon-192.png·icon-512.png·icon-maskable-512.png·icon.svg·icon-maskable.svg`
- `assets/intro/shot-*.png` — 소개 페이지용 실제 앱 화면 캡처(1440 6장, 390 4장) + `intro-local-*.png`
- `assets/test/*`, `assets/live/*` — 검수 로그·캡처(로컬/라이브)
- `assets/test/build.py`, `assets/test/tmp-lvl-*.py` — 빌드·검수 스크립트 사본

## 탭 구성 (4탭, 모바일 하단 탭 바 · 768px+ 상단 탭 · 1024px+ 최대 2열)
1. **회로 설계** — 760×500 논리 캔버스(DOM 부품 + SVG 전선 레이어)와 부품 팔레트 17종(입력·출력 6: 토글 스위치 IN, 클럭 발생기 CLK, 상수 0/1, 출력 LED, 7세그먼트 4비트 BCD / 기본 게이트 7: AND·OR·NOT·NAND·NOR·XOR·XNOR IEEE/ANSI 심볼 SVG / 순차·조합 블록 4: D 플립플롭, SR 래치, 2:1 MUX, 반가산기). 프리셋 6종(반가산기·전가산기·D 플립플롭·SR 래치·2:1 MUX·4비트 7세그먼트 카운터). 핀-투-핀 탭/드래그 배선(출력→입력, 이미 전선이 있으면 교체), 부품 드래그 이동, 선택 삭제(버튼·Delete 키), 실행취소(60단계), 줌(−/＋/맞춤), 클럭 스텝·1Hz 자동(두 탭의 버튼 동기화), 회로 이름 저장·저장 목록·JSON 내보내기/불러오기. 신호 1인 전선은 초록 + 흐르는 펄스 점(`wireFlow`), 0인 전선은 회색
2. **진리표·파형** — 2^N 입력 조합 자동 시뮬레이션 진리표(현재 스위치 행 파란 강조, 행을 누르면 입력 적용, CSV 복사), 출력 LED마다 회로 연결식(⊕···+·′ 표기)과 최소항 Σm·Quine–McCluskey 간략 SOP 식, 로직 애널라이저 Canvas(입력·CLK·출력 사각파, 7세그먼트는 버스 값, t0·t1·t2… 시간축, 현재 시점 강조, 최대 60표본, 파형 지우기, 1Hz 자동)
3. **Verilog·검증** — 캔버스 회로를 `module circuit_design (...)` Verilog로 자동 변환(게이트 `assign`, D-FF `always @(posedge clk)`, SR 래치 `always @(*)`, MUX 삼항 연산자, 파생 클럭은 `wire clk_w_n`으로, 세그먼트는 `output wire [3:0] digit`), 구문 강조·복사·`circuit_design.v` 다운로드. 설계 미션 5종(① NAND만으로 NOT ② XNOR 구현 ③ 반가산기 완성 ④ 2:1 MUX 구현 ⑤ D-FF 클럭 동기화) — 미션 회로 불러오기·모범 회로 보기·[테스트벤치 실행] → 모든 입력 벡터 인가·기댓값 비교 PASS/FAIL 표 + 부품 제약 검사 + (순차 미션) clk↑ 전 Q 유지 검사, 생성된 테스트벤치 코드(`tb_circuit_design`)
4. **가이드·근거** — 다섯 단계 학습 가이드, 기본 게이트 7종 레퍼런스 표, 참고 오픈소스 4곳(링크), 교육·설계 논문 4편(서지·DOI), Verilog 변환 한계 고지

## 시뮬레이터 요약
- **전파 엔진** `evaluate(circuit, sim)`: 입력 핀 값(전선을 따라온 출력 값, 미연결 0) → 순차 소자(D-FF 상승 에지 `clkPrev 0→1`, SR 래치 S/R 규칙 S=R=1이면 0) → 출력 계산 순을 변화가 없을 때까지 반복(최대 90회). D-FF 저장값 Q·Q̄는 첫 패스 전에 심어 초기 전파에서 가짜 상승 에지가 생기지 않게 하고 `init` 플래그로 첫 클럭 값은 에지 없이 기록.
- **리플 카운터**: ff0.CLK=CLK, ff_k.D = Q̄_k, ff_{k+1}.CLK = Q̄_k (Q̄의 상승 에지 = Q의 하강 에지). 클럭 스텝(0→1→0)마다 0~15 순환, 7세그먼트에 16진 숫자(10~15는 A~F).
- **불 대수**: 입력 ≤5(앞 5개만 조합), 출력 LED별 최소항 Σm → Quine–McCluskey 소수 내포항 + 필수항·탐욕 커버로 간략 SOP. 회로 연결식은 전선을 거꾸로 따라가 만든 구조식.
- **Verilog**: 포트 이름은 부품 이름을 식별자로 정리(중복·예약어 회피), 같은 이름의 입력·출력·CLK은 자동 번호. 미연결 입력은 `1'b0`.
- **테스트벤치**: 캔버스 회로를 복제한 임시 시뮬레이터에서 벡터를 차례로 인가(순차 미션은 clk=0으로 D 적용 → 유지 검사 → clk 0→1→0). 판정은 `passed = 포트 일치 && 제약 통과 && 전 벡터 일치`.

## 디자인
- 라이트 모드 고정(`color-scheme: light`, `prefers-color-scheme: dark` 규칙 없음). `#F7F8FA` 바탕 · `#FFFFFF` 카드 · 클린 시안 블루 `#0284C7`(버튼·텍스트는 `#0369A1`) · 신호 그린 `#16A34A`(`#15803D`) · 클럭 앰버 `#D97706`(`#B45309`).
- 모바일 1열 + 하단 탭 바, 768px+ 상단 탭, 1024px+ 설계 탭 2열(캔버스+스티키 팔레트). 320~1440px 가로 넘침 0, 버튼·핀 44px 이상, 본문 16px, 라벨 12px 이상, `tabular-nums`, `text-wrap: balance/pretty`.
- 모션은 `:active scale(.97)`(100ms대)·토스트 400ms·전선 펄스(`wireFlow`, 0.9s linear)만, `prefers-reduced-motion`에서 전선 애니메이션·전환 최소화.
- SVG 게이트는 IEEE/ANSI 형태의 AND(D자)·OR·NOT·XOR(이중 아크)와 NAND·NOR·XNOR(출력 버블) 직접 그림. 7세그먼트는 세그먼트 7개 `<line>` 활성/비활성 전환, D-FF·SR·MUX·반가산기는 핀 라벨 블록.

## 데이터·개인정보
- 계산·시뮬레이션 전부 브라우저 안에서. 서버 전송·로그인·광고·추적 없음(외부 요청 0).
- localStorage 키: `logic-verilog-lab.work.v1`(현재 회로 자동 저장: `{app, version, savedAt, presetId, circuitName, circuit:{components, wires}}`), `logic-verilog-lab.saved.v1`(저장 목록 최대 12개).
- JSON 내보내기 `logic-verilog-lab-circuit.json` = 위 `work`와 같은 형식. 불러오기는 `{circuit:{...}}` 또는 `{components, wires}` 모두 허용, 부품 종류·id 중복·좌표·핀 방향(출력→입력)을 검증하고 오류면 이유를 보여 주고 회로를 바꾸지 않음.

## 근거 (오픈소스 4곳 · 논문 4편)
- `hermes98761234/logic-gate-simulator`(TypeScript) · `kaiwen-z/simplecircuitsim`(JavaScript) · `rachitajmera19/logicsim-gate-simulator`(HTML) · `Anumaan1/Digital-Logic-Gate-Simulator`(HTML)
- Prabawa, Nuraeni, Judhie & Kusnendar (2020) Lgate-S: Simulation Media for Learning Logic Gate, MSCEIS 2019 — DOI 10.4108/eai.12-10-2019.2296509
- Castro & Azevedo (2020) Circuitly: A visual and constructive framework for teaching digital circuits, IJCAE 9(1), 10–15 — DOI 10.5753/ijcae.2020.4839 (자동 테스트벤치 채점 원리)
- Haase (2022) Flipped Classroom with Digital Circuits: An HTML5-based Interactive Simulation Tool, IEEE EDUCON 2022, 307–312 — DOI 10.1109/EDUCON52537.2022.9766782
- Alsadoon, Prasad & Beg (2016) Using software simulators to enhance the learning of digital logic design for the information technology students, European Journal of Engineering Education — DOI 10.1080/03043797.2016.1196344

## 검수 결과 (2026-12-27)
- `impeccable detect` 소스: index.html `[]`, intro.html `[]`, 단독 HTML `[]`
- 로컬 Playwright(`assets/test/tmp-lvl-local-test.py`): **172/172** — 로드·구조(탭 4·팔레트 17·프리셋 6), 프리셋 6종 출력 전수(반가산기 4조합·전가산기 8조합·D-FF 에지·SR 래치 유지/금지 상태·MUX 8조합·4비트 카운터 16스텝 순환), 신호 1 전선 `on`+`wireFlow` 애니메이션, 팔레트 추가·핀 탭/드래그 배선·입력 핀 교체·드래그 이동·선택 삭제·전선 삭제·Delete 키·실행취소, 진리표 4/8행·행 클릭 적용·하이라이트·CSV 복사·불 대수 간략식, 파형 표본(t0…t2 CLK, D-FF Q, 카운터 버스 0,1,1,2,2,3,3)·스위치 토글 +1·파형 지우기·1Hz 자동, Verilog 생성(반가산기·D-FF `always @(posedge clk)`·카운터 파생 클럭 `clk_w_1`·SR 래치·MUX)·복사·.v 다운로드, 미션 5종 스타터 FAIL → 모범 PASS + 벡터 행 수 + 제약 검사 + 금지 부품 위반 FAIL, 저장·자동 저장·새로고침 유지·JSON 내보내기/복원·오류 4종(문법·형식·부품 종류·전선 방향)·저장 목록 불러오기/삭제, 1440/1024/768/390/320 넘침 0·1열/2열·탭 바 전환·맞춤/확대, 44px 터치 타깃(4탭), 콘솔·페이지 에러 0·외부 요청 0
- 소개 페이지(`assets/test/tmp-lvl-intro-test.py`): **30/30** (이미지 11장 로드·alt·width/height 일치, h1 2줄, 섹션 10개, 앵커 6개, 1440/1024/820/768/390/320 넘침 0, 터치 타깃, 콘솔 에러 0)
- PC 단독 파일(`assets/test/tmp-lvl-standalone-test.py`, file://): **33/33** (manifest·SW·상대 아이콘 없음·인라인 아이콘·소개 링크 라이브 URL, 반가산기·D-FF·진리표·파형·Verilog·미션 PASS/FAIL, localStorage 저장·새로고침 유지·저장 목록, JSON 내보내기, .v 다운로드, 5개 폭 넘침 0, 콘솔 0)
- 허브 로컬(`assets/test/tmp-lvl-hub-test.py`): **26/26** (전체 56 = 11+8+28+9, 칩·lead·og 문구 일치, 내 카드 학습/코칭·링크·아이콘 로드, 학습/코칭 필터)
- 라이브(`assets/test/tmp-lvl-live-test.py`): **46/46**

## 라이브 검수 (2026-12-27)
- `https://hakmin0509.github.io/logic-verilog-lab/` HTTP 200, `intro.html` 200, `manifest.json`·`sw.js`·아이콘 4종 200, 소개 이미지 10장 200, 허브·sitemap 200 · SW active·scope `/logic-verilog-lab/`·페이지 제어(controller), manifest(standalone·아이콘 4종·maskable·svg·theme #0284C7) · 라이브 반가산기 A 토글 → S=1·wire-flow on, 전가산기 10/12·A=1·Cin=1 → S=0·Cout=1, D-FF 클럭 스텝 → Q=1, 진리표 4행·불 대수 식·CSV 복사·파형 3표본, Verilog module·`assign xor_1 = A ^ B;`, 미션 m2 모범 PASS(4/4)·m4 스타터 FAIL, 저장·새로고침 유지, 콘솔 에러 0·외부 요청 0 · 모바일 390: 하단 탭·4탭 넘침 0·A 토글 → S=1·콘솔 0 · 소개 1440/390: 이미지 11장 로드·넘침 0·콘솔 0 · 허브: DOM 56 = 건강/운동 11 · 학습/코칭 8 · 유틸/게임 28 · 사업 9, 칩·문구 일치, 내 카드(학습/코칭)·아이콘 로드·학습/코칭 필터 8
- 필수 스크린샷 3장: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-intro-1440.png`
