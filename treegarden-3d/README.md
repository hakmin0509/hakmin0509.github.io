# 3D 정원·조경 스튜디오 (TreeGarden 3D)

절차적 3D 나무·정원 생성기 PWA. 나이(1~150년)·키·가지 밀도·잎 풍성함·바람·계절을 슬라이더로 바꾸면
Three.js r160 절차적 나무가 실시간으로 자라납니다. 9종(참나무·소나무·벚나무·단풍나무·버드나무·야자수·관목·바위·꽃밭)
식물을 16×16 정원 격자에 탭해서 심고, 이동·회전·복제·삭제·실행취소(50단계)하고, GLB 3D 모델과 고화질 PNG로 내보냅니다.

## 파일
- `index.html` · `style.css` · `app.js` — 앱 본체 (Three.js r160, OrbitControls, GLTFExporter)
- `intro.html` — 소개 페이지 (`assets/intro-1..3.jpg`, 780×1688 실사용 캡처)
- `manifest.webmanifest` · `sw.js` — PWA (`treegarden-3d-v1`)
- `icons/icon-192.png` · `icons/icon-512.png` — 앱 아이콘 (PIL 제작)
- `vendor/` — three.js r160 배포물 사본
  - `three.min.js` — https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js (MIT)
  - `OrbitControls.js` — https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js (MIT, ESM→클래식 스크립트로 변환)
  - `GLTFExporter.js` — https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/exporters/GLTFExporter.js (MIT, ESM→클래식 스크립트로 변환)
- `.build/make_vendor.py` — 위 변환 스크립트. `index.html`은 CDN의 three.min.js를 먼저 쓰고, 실패하면 `vendor/three.min.js`로 폴백합니다(오프라인 PWA용).

## 단독 실행 HTML
`/workspace/downloads/3D_정원_조경_스튜디오.html` — CSS·JS·three.js가 모두 인라인된 PC 단독 실행 파일.
`.build/build_standalone.py`로 다시 만들 수 있습니다.

## 데이터
서버·계정 없음. 정원 배치와 슬라이더 설정만 브라우저 localStorage(`treegarden3d.v1`)에 저장됩니다.
