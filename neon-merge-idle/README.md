# 네온 머지 공방 (Neon Merge Idle) — 5×5 머지 퍼즐 + 방치형 공방

같은 숫자 블록을 밀어 합치면 점수와 코인이 쌓이고, 그 코인으로 공방을 올리면 앱을 닫아 둔 동안에도 코인이 모이는 무료 캐주얼 퍼즐 + 방치형 게임. 로그인·결제·광고·서버 없이 모든 기록이 쓰는 기기의 브라우저(localStorage)에만 저장됩니다. 피클 미니앱은 만들지 않았습니다.

- 라이브 게임: https://hakmin0509.github.io/neon-merge-idle/
- 소개 페이지: https://hakmin0509.github.io/neon-merge-idle/intro.html (실제 게임 스크린샷 9장)
- PC용 단독 파일: `downloads/네온_머지_공방.html` (`file://` 동작, 매니페스트 링크 제거 + `standalone-file` 메타·소개 링크 숨김)
- 앱 모음 허브: https://hakmin0509.github.io/apps/ — **유틸/게임** 카드 추가. 2026-12-26 DOM 재집계 **전체 32 = 건강/운동 7 · 학습/코칭 5 · 유틸/게임 16 · 사업 4** (같은 날 병행 작업한 경륜 전략 랩·하우스온 곰팡이 관리 시스템 카드 포함, 칩·hero·og·meta 숫자 일치)
- 커밋: `77c08ae` (게임·소개·허브 카드·sitemap), `7a8aba9` (허브 og 31→32·meta에 하우스온 곰팡이 관리 시스템 추가), README 커밋은 그다음

## 파일

```
projects/neon-merge-idle/
  index.html            게임 (단일 파일, 인라인 CSS·JS) · v1.0
  intro.html            공식 소개 페이지 (실제 앱 스크린샷 9장 · 10섹션)
  manifest.json         PWA 매니페스트 (theme #0b1016, start_url /neon-merge-idle/)
  sw.js                 서비스워커 (cache neon-merge-idle-v1, 같은 출처 GET만 처리)
  icons/                icon.svg · icon-192 · icon-512 · icon-maskable-512 · make_icons.py
  build_standalone.py   downloads/네온_머지_공방.html 생성
  assets/intro/         소개 페이지용 실제 스크린샷 (shot-*.png)
  assets/test/          로컬·intro·단독·허브 검수 로그 4종 + 스크린샷
  assets/live/          라이브 검수 로그 + 스크린샷 (live-desktop-1440 · live-mobile-390 · live-intro-1440 · live-hub-1440 · live-card-1080 등)
```

## 게임 규칙과 수치 (브리프 2 반영)

### 1. 머지 퍼즐 보드 (5×5)

- **조작 4종**: 보드 스와이프(포인터, 24px 이상 이동) · 방향키 · WASD(`KeyW/A/S/D` 코드까지 인식) · 화면 십자 방향 버튼. 방향키는 `preventDefault`로 페이지 스크롤을 막습니다.
- **첫 수 즉시 합치기(First-second play)**: 새 보드를 열면 같은 레벨 블록 두 쌍이 서로 붙은 자리에 놓이고(가로 또는 세로), 보너스 블록 1~2개가 더해져 첫 화면에 블록 5~7개가 보입니다. 시작 팝업·로그인·튜토리얼이 없습니다.
- **블록 레벨**: Lv.1~Lv.11, 값은 `2^(Lv−1)`(1, 2, 4, …, 1024). 같은 레벨 두 개가 만나면 한 단계 위로 합쳐집니다. Lv.11 두 개는 Lv.11로 남고 점수·코인은 그대로 들어옵니다.
- **점수**: 합쳐져 Lv.n이 될 때 `round(10 × 2^(n−1) × 콤보 배수)`.
- **코인**: 합칠 때 `max(1, round(2^(n−1) × 코인 배수 × 콤보 배수))`.
  - 예: Lv.2를 콤보 ×1.0에서 만들면 점수 20·코인 2, 콤보 ×2.0에서 만들면 점수 40(기본 코인 배수 ×1 기준 코인 4).
- **콤보**: 한 수에서 합쳐질 때마다 콤보가 1씩 오르고(한 수에 두 쌍이 합쳐지면 두 칸), 합치지 못한 유효 이동을 두면 0으로 돌아갑니다. 배수는 `1 + 0.5 × (콤보−1)`, 최대 ×5.0. 콤보 2 이상이면 보드 아래에 `콤보 ×1.5` 배지가 붙습니다.
- **웹 오디오 효과음**: Web Audio API로 합치기(레벨에 따라 음이 올라가는 펜타토닉)·콤보·코인·구매·게임오버·방치 보상 소리를 만듭니다. 스피커 버튼으로 끄고 켜며 설정은 저장됩니다. `enumerateDevices()`에 `audiooutput`이 없는 환경(소리 장치 없는 헤드리스 등)에서는 AudioContext를 만들지 않습니다.
- **게임오버**: 빈 칸이 없고 상하좌우에 같은 레벨이 없으면 판이 끝나고 보드 위에 오버레이(점수·최고 레벨·다시 도전)가 뜹니다. **코인·업그레이드·최고 점수·최고 레벨은 유지**되고, 다시 도전을 누르면 새 보드가 바로 열립니다. 최고 점수·최고 레벨은 매 합치기·게임오버 때 갱신됩니다.

### 2. 방치형 공방 업그레이드 & 오프라인 보상

| 항목 | 효과 | 가격 |
|---|---|---|
| 자동 코인 생성기 | 보유 코인 `/초` = 레벨(최대 40레벨) | 첫 구매 25코인, 다음 단계마다 ×1.55 (반올림) |
| 머지 코인 배수 | 합치기 코인 ×(1 + 0.25×레벨), 최고 ×3.5 (최대 10레벨) | 첫 구매 60코인, 다음 단계마다 ×2.1 |
| 시작 블록 레벨 | 새로 생기는 블록 레벨 = 1 + 레벨, 최고 Lv.5 (최대 4레벨) | 첫 구매 150코인, 다음 단계마다 ×4 |
| 긴급 셔플 (아이템) | 보드의 블록 자리를 무작위로 섞음(합칠 수 있는 배치가 나올 때까지 섞음), 콤보 0 | 개당 40코인 |
| 폭탄 (아이템) | 조준 모드에서 원하는 블록 하나를 골라 제거. 조준 중에는 이동 잠김, Esc·다시 누르기로 취소 | 개당 80코인 |

- **오프라인 방치 보상**: 자동 생성기 레벨이 1 이상이고 마지막 방문(저장된 `lastSeen`) 뒤 60초 이상 지났으면, `floor(초당 수익 × min(경과 시간, 8시간))` 코인을 팝업으로 줍니다. "보상 받기"·Esc·배경 클릭으로 받으며, 받기 전에는 틱 코인이 적립되지 않습니다. 20시간을 비워도 8시간 상한(예: 초당 +2 → 57,600코인)이 적용됩니다. 탭만 다른 곳에 두었다 돌아온 경우(`visibilitychange`)는 같은 기준으로 코인을 바로 더하고 토스트로 알립니다.
- 실시간 틱은 250ms 간격으로 `초당 수익 × 경과(최대 5초)`를 더하고, 매 틱 `lastSeen`과 1초마다 상태를 저장합니다.

### 3. 일일 미션 & 1080×1350 자랑 카드 PNG · JSON 백업/복원

- **미션 3종**(기기 현지 날짜로 자정에 초기화):
  1. 콤보 ×2.0 만들기 3회 — 한 수에서 콤보 3단계에 도달할 때마다 1회, 보상 +120코인
  2. Lv.6 블록 만들기 — Lv.5 두 개를 합칠 때, 보상 +200코인
  3. 업그레이드 2회 구매(자동 생성기·머지 코인 배수·시작 블록 레벨) — 보상 +150코인
  - 세 가지를 모두 받으면 완주 보너스 +200코인(하루 1회). 진행 바·`진행 n/m`·받기 버튼 상태가 함께 바뀝니다.
- **자랑 카드 PNG**: 캔버스 1080×1350에 최고 점수·최고 레벨·모은 코인·자동 생성기·여기까지 만든 블록 5개·누적 합치기·플레이 판수·날짜·주소를 그려 `neon-merge-idle-card-YYYYMMDD.png`로 저장합니다.
- **JSON 백업**: `{app:'neon-merge-idle', v:1, exportedAt, state}`를 `neon-merge-idle-backup-YYYYMMDD.json`으로 내려받고, 백업 복원으로 다시 불러옵니다. 보드 25칸·값 범위를 검사해 잘못된 파일은 안내 문구만 띄우고 상태를 유지합니다.
- **기록 초기화**: 확인 모달(취소/초기화)을 거쳐 새 상태(코인 0·업그레이드 0·미션 새로 시작·새 보드)로 돌아갑니다.
- 저장 키: `localStorage['neon-merge-idle-v1']`. 저장 구조를 검증·정규화(`validState`/`normalizeState`)한 뒤 불러옵니다.

## 디자인·접근성 (`work/design-skills/DESIGN_GUIDE.md` 기준)

- **다크 아케이드/슬레이트 무대**: 바탕 `#0b1016`, 패널 `#141d28`, 셀 `#182331`, 잉크 `#f2f7fc`/`#c2cfdd`/`#93a6ba`, 단일 액센트 주황 `#ff8a3d`(주요 버튼·포커스 링·미션 받기). 블록 11색은 청록→연두→노랑→주황→빨강→분홍→흰색 온도 램프이며 어두운 글자(`#071018`)로 대비를 확보했습니다.
- 보라·바이올렛 그라데이션, 색 번짐 글로우, 방사형 후광, 격자 배경, 이모지 아이콘, 그라데이션 글자를 쓰지 않습니다. 그림자는 중립 rgba, 모션은 transform/opacity 기반(`tileIn` 170ms·`tilePop` 230ms·ease-out)만.
- 모바일 PWA 바닥: `viewport-fit=cover`·`interactive-widget=resizes-content`, `100dvh`, `env(safe-area-inset-*)`, `-webkit-tap-highlight-color: transparent`, `touch-action`(보드 `none`, 버튼 `manipulation`), hover 규칙은 `@media (hover:hover) and (pointer:fine)` 안에만, 입력 요소 16px.
- 접근성: 단일 h1(브랜드), 섹션 h2·미션 h3 단계 유지, 모든 버튼 `<button>`·링크 `<a>`, 아이콘 버튼 `aria-label`, 방향 버튼·셔플·폭탄·받기 버튼의 상태 라벨, 폭탄 조준 시 블록 셀에 `role=button`·`tabindex=0`·`aria-label` 부여, `#liveStatus` `aria-live=polite`로 합치기 결과 낭독, 토스트 `role=status`, 모달 `role=dialog aria-modal=true`·Esc 닫기·열 때 포커스 이동, 터치 타깃 44px 이상(최소 40px), `prefers-reduced-motion`에서 애니메이션 제거.
- 소개 페이지는 밝은 화면(`#ffffff`·`#f3f5f8`·액센트 `#b83a0a`)으로 게임 스크린샷과 대비시키고, 히어로→조작(스플릿+휴대폰 화면)→콤보→업그레이드(표)→오프라인(다크 풀블리드 띠)→미션→자랑 카드→게임오버→안내(2열)→마무리 CTA의 10섹션으로 구성했습니다.

## 검수 결과 (2026-12-26)

| 검수 | 결과 | 로그 |
|---|---|---|
| `impeccable detect --json` (index.html, intro.html) | **0건 · 0건** | `tmp-neon/detect-index.json`, `tmp-neon/detect-intro.json` |
| 로컬 게임 전수 테스트 | **129 / 129 PASS** (자산 17개 HTTP 200, SW active, 첫 수 합치기, 조작 4종, 수식·콤보·코인 배수, 미션·완주 보너스, 자정 초기화, 상점·아이템, 오프라인 팝업·8시간 상한·Esc, 셔플·폭탄, 게임오버·다시 도전, 카드 PNG·JSON 백업/복원/오류, 초기화, 새로고침 유지, 6뷰포트) | `assets/test/local-test.log` |
| 소개 페이지 테스트 | **35 / 35 PASS** (이미지 9장 로드·alt·치수, 섹션 10, 표 5행, 내부 링크 200, CTA→게임 이동, 6뷰포트 넘침 0) | `assets/test/intro-test.log` |
| PC 단독 HTML (`file://`) | **21 / 21 PASS** (매니페스트 없음·`data-standalone`·소개 링크 숨김·SW 미등록, 합치기·스와이프, localStorage 유지, 카드 PNG 1080×1350, JSON 백업, 초기화, 3뷰포트) | `assets/test/standalone-test.log` |
| 앱 모음 허브·sitemap | **31 / 31 PASS** (DOM 32장, 칩=DOM 재집계, hero·og 숫자, 새 카드·아이콘, 유틸/게임 필터 16, sitemap URL·중복 0) | `assets/test/hub-test.log` |
| 라이브 GitHub Pages | **45 / 45 PASS** (자산 17개 HTTP 200, SW active `/neon-merge-idle/sw.js`, 캐시 `neon-merge-idle-v1`, 첫 수 합치기, 상점 구매, 미션, 카드 PNG 다운로드, 오프라인 +49,200코인=3시간 25분×4, 게임오버·다시 도전, 6뷰포트 넘침 0·콘솔 에러 0, 소개 이미지 9장·CTA 이동, 허브 32장·필터 16·카드→게임, sitemap) | `assets/live/live-test.log` |

- 6뷰포트: 1440×900 · 1024×768 · 820×1180 · 768×1024 · 390×844 · 320×568 — 모든 뷰포트에서 `scrollWidth ≤ clientWidth`, 보드가 뷰포트 안, 텍스트 잘림 0, 콘솔 에러 0.
- 라이브 스크린샷: `assets/live/live-desktop-1440.png` · `live-board-1440.png` · `live-shop-1440.png` · `live-mobile-390.png` · `live-mobile-320.png` · `live-card-1080.png` · `live-intro-1440.png` · `live-intro-hero-1440.png` · `live-intro-390.png` · `live-hub-card-1440.png` · `live-hub-1440.png`
- 검수 스크립트(작업 공간 루트): `tmp-neon-local-test.py` · `tmp-neon-intro-test.py` · `tmp-neon-standalone-test.py` · `tmp-neon-hub-test.py` · `tmp-neon-live-test.py` · `tmp-neon-shots.py` (헤드리스 Chromium은 `LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu`로 실행)

## 메모·한계

- 기록은 브라우저 `localStorage`에만 있습니다. 서버가 없으므로 같은 기기·같은 브라우저 밖으로 자동 동기화되지 않으며, 브라우저 데이터를 지우면 함께 지워집니다(JSON 백업으로 옮길 수 있음).
- 탭을 여러 개 동시에 열면 마지막에 저장한 탭의 상태가 남습니다(충돌 병합 없음).
- 오프라인 방치 보상은 자동 코인 생성기 수익만 셉니다. 보드를 직접 합쳐 얻는 코인은 포함하지 않습니다.
- 게임 규칙·가격·문구는 모두 이 저장소의 코드와 스크린샷에서 확인한 사실만 적었습니다.
