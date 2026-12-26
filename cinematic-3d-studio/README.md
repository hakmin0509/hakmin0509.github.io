# 🎬 시네마틱 3D 씬 스튜디오 (Cinematic 3D Studio)

외부 모델·라이브러리 없이 **순수 JavaScript + Canvas 2D 원근 투영**만으로 맨해튼 시티, 눈 덮인 산속 마을, 서울 네온 상점가, 미니멀 제품 쇼케이스 무대를 실시간 렌더링하는 웹앱입니다. 시간대·카메라 무빙·날씨·브랜드 문구를 바꾸고 **PNG 스틸컷**과 **5초·10초 WebM 클립**으로 저장해 스레드·인스타그램·틱톡 홍보에 바로 씁니다.

- 앱: https://hakmin0509.github.io/cinematic-3d-studio/
- 소개: https://hakmin0509.github.io/cinematic-3d-studio/intro.html
- PC 단독 HTML: `/workspace/downloads/시네마틱_3D_씬_스튜디오.html` (`file://` 동작, manifest·SW 제거, 아이콘 인라인)

## 핵심 기능

| 영역 | 내용 |
|---|---|
| 씬 프리셋 4종 | ① 맨해튼 시네마틱 시티(고층 빌딩·옥상 물탱크·굴뚝·가로등·차량·행인·증기·사선 햇살) ② 눈 덮인 산속 마을(박공지붕 집·교회 첨탑·굴뚝 연기·소나무·분홍빛 능선) ③ 서울 네온 야시장·상점가(가로 간판·세로 현수막·네온관·젖은 도로 반사·우산 행인·노점) ④ 미니멀 제품 쇼케이스 무대(회전 제품·네온 링·스포트라이트 빛기둥·벽면 브랜드 문구) |
| 분위기 4종 | 골든 아워 · 블루 아워 · 네온 나이트 · 미스티 데이 (하늘·햇빛 방향·창문 불빛·안개·빛줄기·별) |
| 카메라 무빙 4종 | 드론 오빗 · 스트리트 로우앵글(주행) · 루프탑 패닝 · 스틸 고정 샷 + 이동 속도·줌 슬라이더, 드래그 회전, 휠/핀치 줌 |
| 날씨 4종 | 맑음 · 눈 내림 · 가벼운 비 · 짙은 안개 + 밀도 슬라이더 |
| 문구 | 빌딩 전광판(한 자씩 타이핑)과 하단 레터박스 자막. PNG·영상에 함께 저장 |
| 비율 | 16:9(유튜브·웹) · 9:16(릴스·틱톡·쇼츠) · 1:1(인스타 피드) |
| 내보내기 | 고화질 PNG 1920×1080 / 1080×1920 / 1440×1440 · WebM 30fps 5초·10초(`MediaRecorder` + `canvas.captureStream`, 미지원 환경 안내) |
| 프리셋 | 이름 붙여 `localStorage` 저장·불러오기·삭제(최대 20개), JSON 내보내기·복사·불러오기 |
| 가이드 탭 | `Prithvi-Web/cinematic-city-blender` 저장소 구조·핵심 아이디어 6가지·공식 링크, 윈도우 Blender 5.3+ 4단계, 이 앱 엔진 원리 |
| PWA | `manifest.json` · `sw.js`(cinematic-3d-studio-v1, 네트워크 우선·오프라인 폴백) · 아이콘 3종 + SVG · 앱 설치 버튼 |
| 디자인 | 라이트 모드 고정(`color-scheme: light`, 다크 미디어쿼리 없음), 모바일 1열 + 하단 탭 바, 데스크톱 상단 탭 + 2열, 터치 타깃 44px, 대비 AA |

## 파일 구성

```
projects/cinematic-3d-studio/
├── src/part1_head.html        # head·CSS·마크업 (스튜디오/연출·문구/내보내기/가이드 탭)
├── src/part2_js_core.html     # 상태·팔레트 4종·카메라 리그·원근 투영·창문/간판/빛줄기/날씨/레터박스 렌더
├── src/part3_js_scenes.html   # 씬 빌더 4종 + 실시간 업데이트(차량·행인·연기·스포트라이트)
├── src/part4_js_ui.html       # 탭·컨트롤 동기화·드래그/휠/핀치·PNG/WebM·프리셋·루프·SW 등록
├── build.py                   # index.html 조립 + PC 단독 HTML + --deploy 복사
├── make-icons.py              # icons/icon.svg → PNG 3종
├── index.html                 # 빌드 산출물 (배포본과 동일)
├── intro.html                 # 소개 페이지 (실제 앱 스크린샷 14장·내보내기 예시 2장)
├── manifest.json / sw.js / icons/
├── assets/intro/              # 소개 페이지 스크린샷·PNG 내보내기 예시
├── assets/live/               # 라이브 검증 스크린샷·로그 (live-desktop-1440.png, live-mobile-390.png, live-intro-1440.png 등)
└── assets/test/               # 테스트 스크립트·로그·impeccable detect 결과(전부 [] 0건)
```

배포 위치: `hakmin0509.github.io-repo/cinematic-3d-studio/` · 앱 허브 카드 `apps/index.html`(유틸/게임) · `sitemap.xml`

## 엔진 메모

- **원근 투영**: 월드 → 카메라 요·피치 회전 → `focal = 1.05 × 화면 높이 × 줌`, `x = cx + (x/z)·f`
- **깊이 정렬**: 화가 알고리즘(먼 면 먼저). 전광판·간판·창문 같은 덧붙임 면은 `bias`로 같은 벽보다 늦게(가깝게) 그려 겹침을 피함
- **뒷면 컬링**: 면 법선 · (카메라 − 면 중심) > 0 인 면만 그림. 근평면(0.4)은 다각형 클리핑
- **셰이딩·안개**: 법선·태양 내적 + 주변광, 거리 비례 안개 혼합. 스튜디오 씬은 별도 스튜디오 라이트
- **창문**: 면의 네 모서리를 이중선형 보간해 창 격자를 만들고 미리 뽑은 난수로 불 켜진 창을 한 패스로 채움
- **간판·전광판**: 글자를 캔버스 스프라이트로 미리 그리고, 세 모서리(좌상·우상·좌하)로 아핀 변환해 면에 붙임
- **파티클**: 눈·비는 화면 좌표, 굴뚝 연기·증기는 월드 좌표에서 투영. 빛줄기·스포트라이트는 가산 혼합
- **저장**: `canvas.toBlob('image/png')` / `canvas.captureStream(30)` + `MediaRecorder`(vp9→vp8→webm)

## 빌드 · 검수 명령

```bash
python3 projects/cinematic-3d-studio/make-icons.py
python3 projects/cinematic-3d-studio/build.py            # index.html + 단독 HTML
python3 projects/cinematic-3d-studio/build.py --deploy   # 배포 저장소로 복사

# 테스트 (Playwright, 로컬 http 서버 8851~8857 사용)
LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu \
FONTCONFIG_FILE=/workspace/tmp-plush-fonts.conf python3 projects/cinematic-3d-studio/assets/test/tmp-c3d-local-test.py
#  → tmp-c3d-intro-test.py · tmp-c3d-standalone-test.py · tmp-c3d-hub-test.py · tmp-c3d-live-test.py
```

## 검수 결과 (2026-12-27)

| 항목 | 결과 |
|---|---|
| 로컬 전수 테스트 (`local-test.log`) | **148 / 148 PASS** — 씬 4종·분위기 4종·카메라 4종·날씨 4종·비율 3종 전환과 화면 변화, 전광판 타이핑·자막, 드래그·휠·슬라이더, PNG 3규격 다운로드, 5초 녹화(WebM EBML 시그니처)·10초 녹화 중 진행률/버튼 잠금/멈추기, 프리셋 저장·불러오기·삭제·새로고침 유지, JSON 내보내기·불러오기·오류 처리, 5개 해상도(1440·1024·768·390·320) 넘침 0·터치 타깃 44px·대비 AA·콘솔 에러 0 |
| 소개 페이지 (`intro-test.log`) | **38 / 38 PASS** — 이미지 16장 로드·alt·치수, h1 2줄, 제목 단계, 섹션 8개, FAQ, 5개 해상도 넘침 0·화면 밖 요소 0·대비 AA·터치 타깃 44px |
| PC 단독 HTML (`standalone-test.log`) | **22 / 22 PASS** — `file://` 로드, 외부 요청 0, SW 미등록, 4종 씬, PNG 1920×1080·9:16 1080×1920 저장, localStorage 유지, 390px 넘침 0 |
| 앱 허브·sitemap (`hub-test.log`) | **23 / 23 PASS** — 허브 전체 **50**, 유틸/게임 **27** (DOM 재집계; 착수 시점 49·26에서 다른 작업이 1개 추가해 50·27로 맞춤). 칩·안내·og·meta·아이콘·링크 중복·필터 동작·sitemap XML(79 url) |
| 라이브 검증 (`assets/live/live-test.log`) | **54 / 54 PASS** — HTTP 200 전 자산, 라이브=저장소 바이트 일치, **SW active**(activated, controller), 씬·분위기·카메라·날씨·비율·문구, 라이브 PNG 1920×1080(1.48MB), 라이브 5초 WebM(vp9, 1.59MB), 프리셋 새로고침 유지, **오프라인 reload** 동작, 소개 이미지 로드, 허브 카드·카운트 일치, sitemap 등록 |
| `impeccable detect` | index.html **0** · intro.html **0** · 단독 HTML **0** · 허브 **0** · 프로젝트 폴더 **0** (`assets/test/detect-*.json` 전부 `[]`) |
| 필수 라이브 스크린샷 | `assets/live/live-desktop-1440.png` · `live-mobile-390.png` · `live-intro-1440.png` (그 외 live-seoul / live-village / live-showcase / live-hub-card / live-mobile-seoul-9x16 등) |

> 참고: 허브 카드 수는 브리프의 예상(48→49, 유틸 25→26)과 달리 착수 직전 다른 작업으로 이미 49·26이 되어 있었고, 이 작업에서 1개를 더해 **50·27**이 되었습니다. 모든 숫자는 페이지 DOM의 `article.app`을 다시 세어 맞췄습니다.

## 알려진 한계

- 영상 녹화는 브라우저의 `MediaRecorder`·`canvas.captureStream` 지원에 의존합니다(최신 Chromium·Safari 계열 확인). 미지원 환경에서는 안내 문구를 보여 주고 PNG 저장은 그대로 됩니다.
- 헤드리스 측정 기준 1440 뷰포트에서 45~60fps이며, 프레임이 느린 기기는 자동으로 30fps 저전력 모드로 내려 표시합니다.
- 3D는 소프트웨어 렌더러(Canvas 2D)이므로 화면 해상도에 비례해 비용이 늘어납니다. 픽셀을 GPU로 그리지 않고, PNG 고화질 출력은 캔버스를 잠시 1920px 등으로 키워 한 프레임을 다시 그려 뽑습니다.
- 저장소 참고 프로젝트(`Prithvi-Web/cinematic-city-blender`)와 공식적으로 연결된 것은 아니며, 모델·소스·크레딧은 원 저장소에 있습니다.

## 출처

- 참고: https://github.com/Prithvi-Web/cinematic-city-blender (MIT, 2026-12-16 공개). 10초 8K 맨해튼 필름과 15장 가이드, Claude Code 스킬. 구도·카메라 무빙 원안은 Abrar Ahmed(@wired_sloth)의 *CINEMATIC CITY*.
- 이 앱의 코드·소개 페이지·스크린샷: 김학민 (하우스온 / HOUSE ON) · 2026-12-27
