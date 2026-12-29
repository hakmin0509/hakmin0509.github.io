# 에이지 원더스 3D (age-wonders-3d)

고대 7대 불가사의 3D 미니어처가 땅에서 솟아오르는 원탁 위에서 즐기는 카드 드래프팅 보드게임.
2D 버전(`../age-wonders/`)의 **검증된 규칙 엔진을 바이트 단위로 그대로 재사용**하고, 화면만 Three.js 3D 원탁 씬 + HUD 오버레이로 새로 만들었습니다.

- 라이브: https://hakmin0509.github.io/age-wonders-3d/
- 2D 버전(무수정): https://hakmin0509.github.io/age-wonders/

## 구성

| 파일 | 역할 |
| --- | --- |
| `js/data.js` `js/icons.js` `js/engine.js` `js/ai.js` `js/audio.js` | 2D 검증본과 **동일한 원본**(카드 80종, 불가사의 7종×A/B=14보드, 3~7인, 3시대 동시 드래프트, 교역 최저가 자동 계산, 무료 연쇄, 군사 충돌, 과학 와일드 최적, 길드 10종) |
| `js/scene3d.js` | Three.js r160 3D 씬: 지중해 노을 스카이 돔·바다·석조 테라스·트래버틴 원탁, 중앙 시대(I/II/III) 엠블럼 & 손패 넘기기 방향 회전 링, 7대 불가사의 로우폴리 미니어처(단계별 솟아오름), 좌석별 색깔 타일 스택, 코인 포물선 비행, 군사 충돌 빔·방패 이펙트, Raycaster 좌석 클릭, OrbitControls 성격의 드래그/휠/핀치 + 시점 프리셋 |
| `js/ui3d.js` | 2D HUD·흐름: 설정 화면, 상단 슬림 바, 이웃 요약 칩, 내 불가사의 칩, 하단 손패 독(가로 스크롤), 카드 상세·교역 계산 바텀시트, 도시 모달, 규칙/메뉴, 충돌·최종 점수 모달, 자동 저장 |
| `js/vendor/three.module.min.js` | Three.js **0.160.0** 고정 사본 (CDN `cdn.jsdelivr.net/npm/three@0.160.0/...` 우선, 실패 시 이 로컬 사본으로 폴백 → 오프라인에서도 동작) |
| `css/base.css` | 2D 검증본의 카드·모달·시트·표 스타일을 그대로 복사해 재사용 |
| `css/style3d.css` | 3D 캔버스 위 HUD 레이아웃 (데스크톱 1280×800 / 모바일 390×844) |
| `manifest.json` `sw.js` `icons/` | PWA. 서비스워커 캐시 `age-wonders-3d-v1`, 전용 3D 아이콘 |

## 2D 버전과의 분리

- 자동 저장 키: `age_wonders_3d_save_v1` (2D는 `aw.save.v1`) — 서로 덮어쓰지 않음
- UI 설정 키: `age_wonders_3d_ui_v1`
- 서비스워커 캐시: `age-wonders-3d-v1`
- `age-wonders/` 2D 폴더는 전혀 수정하지 않음

## 3D 조작

- 빈 공간 드래그: 원탁 회전 · 휠/핀치: 확대·축소
- 상단 버튼: `내 도시` / `전체 원탁` / `이웃 비교`
- 원탁 위 불가사의 받침대·도시 타일 탭(Raycaster): 해당 도시 상세 모달
- 하단 손패 카드 탭: 카드 상세 + `[건설] [불가사의 단계] [폐기 +3코인]`

## 성능·안전장치

- `devicePixelRatio` 최대 2로 제한
- WebGL 미지원 브라우저: 3D 영역에 폴백 안내 + 2D 버전 링크를 띄우고, 게임 진행은 HUD 카드로 계속 가능
- Three.js CDN·로컬 모두 실패해도 같은 폴백 안내

## 검증

`/workspace/age-wonders-3d-tests/verify.py` — Playwright + SwiftShader WebGL 로 로컬/라이브를 같은 흐름으로 검증합니다.

```
LD_LIBRARY_PATH=/workspace/scratch/libs/usr/lib/x86_64-linux-gnu python3 verify.py local desktop
LD_LIBRARY_PATH=/workspace/scratch/libs/usr/lib/x86_64-linux-gnu python3 verify.py local mobile
LD_LIBRARY_PATH=/workspace/scratch/libs/usr/lib/x86_64-linux-gnu python3 verify.py live desktop
LD_LIBRARY_PATH=/workspace/scratch/libs/usr/lib/x86_64-linux-gnu python3 verify.py live mobile
```

## 검증 결과 (2026-12-30, Playwright + SwiftShader WebGL)

| 대상 | 결과 |
| --- | --- |
| 로컬 (데스크톱 1280×800) | 62/62 통과 |
| 로컬 (모바일 390×844, DPR 2) | 57/57 통과 |
| 라이브 (데스크톱 1280×800) | 70/70 통과 |
| 라이브 (모바일 390×844, DPR 2) | 54/54 통과 |

모든 실행에서 콘솔 에러·페이지 에러·요청 실패 0건. 스크린샷은 `/workspace/age-wonders-3d-screenshots/`,
결과 JSON·로그는 `/workspace/age-wonders-3d-tests/` 에 저장됩니다.

검증 항목: 엔진 5파일 동일성(sha256), 설정 화면, 3D 씬(Three r160·렌더 콜·삼각형·캔버스 픽셀 색상 다양성),
HUD/레이아웃(가로 넘침 0·겹침 없음), 카드 시트, UI 건설(3D 타일 +1), 불가사의 단계 3D 솟아오름,
코인 3D 비행, 배속/효과음, 시점 프리셋 3종·드래그·휠, Raycaster 좌석 클릭, 새로고침 이어하기(3D 재구성),
시대 전환(넘기기 방향 →), 군사 충돌(3D 이펙트 + 2D 모달), 최종 점수, 콘솔 에러 0건,
7인 게임(7대 불가사의 전부 표시), CDN 차단 폴백, WebGL 불가 폴백.
