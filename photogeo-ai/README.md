# 포토지오 (PhotoGeo AI) — 사진 한 장 위치·지역 판독기

사진 한 장으로 촬영 위치를 판독하는 무료 웹앱(PWA). 102번째 앱. 피클 미니앱에는 넣지 않는다.

## 파일
- `index.html` · `style.css` · `app.js` — 앱 본체 (3탭: 📍 위치 판독 · 🔍 단서 분석 · 📚 논문·깃허브). 앱 버전 v1.2
- `intro.html` — 소개 페이지 (`assets/intro-1..3.jpg`, 780×1688 라이브 실사용 캡처)
- `manifest.webmanifest` · `sw.js` — PWA (`photogeo-ai-v2`, 캐시 키는 실제 요청 URL 그대로 — intro.html 방문이 index.html 캐시를 덮어쓰지 않음)
- `icons/icon-192.png` · `icons/icon-512.png` — 앱 아이콘 (`.build/make_icons.py`, PIL)
- `assets/intro-1.jpg` · `intro-2.jpg` · `intro-3.jpg` — 390×844 @2x 라이브 캡처

## 기능
1. **위치 판독 탭**
   - 드래그&드롭 / 파일 선택(`accept="image/*"`) + 내장 샘플 2개(① GPS EXIF를 심은 군포2동 JPEG 즉석 생성, ② EXIF 없는 JPEG — '군포2동 주민센터'·'군포역'·'당동초등학교'·'김밥 분식' 간판이 또렷한 정면 간판 구도로 무료 OCR이 실제로 읽고 지도에서 찾는다)
   - 순수 JS EXIF 파서(`DataView`): JPEG APP1 `Exif\0\0` → TIFF IFD0(Make·Model·Orientation·DateTime) · Exif IFD(DateTimeOriginal) · GPS IFD(Lat·Lon·LatRef·LonRef·Altitude·AltitudeRef·ImgDirection·ImgDirectionRef·HPositioningError)
   - 역지오코딩: OpenStreetMap Nominatim `/reverse?format=jsonv2&accept-language=ko` (1.15초 간격, localStorage 캐시 80건)
   - **무료 간판·글자 자동 판독(API 키 불필요)** — `🔤 간판·글자 자동 판독 (키 불필요)` 버튼. EXIF가 없으면 안내 상자(`#ocrOffer`)도 함께 뜬다. 누를 때만 Tesseract.js v5(`https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js`)와 `kor+eng` 판독 모델(jsDelivr `@tesseract.js-data/*/4.0.0_best_int`)을 내려받아 브라우저 안에서 OCR을 돌린다(긴 변 1280px 이하로 축소, 사진은 밖으로 안 나감). 1차로 사진 전체를 읽고, 강한 장소 후보가 2곳 미만이면 위·아래 띠(0.28H–0.62H, 0.48H–0.82H)로 나눠 한 번 더 읽는다. 한국어 OCR이 자주 틀리는 행정지명 글자(돔→동, 담동→당동, 주빈센터→주민센터, 센6→센터, 초듬→초등 등)를 보정한 뒤 ① 시설·역·학교 이름 ② 동·읍·면·시 같은 행정지명 ③ 지역 힌트가 있을 때만 일반 상호 순으로 후보를 뽑아, Nominatim `/search?format=jsonv2&q=…&accept-language=ko&limit=3`로 찾아 첫 후보를 지도에 핀(`badge.ocr` '간판 판독', `source:'ocr'`)으로 꽂고 나머지 후보는 버튼으로 골라 옮길 수 있다. 검색 결과는 `photogeo.searchcache.v1`에 캐시. 단독 업종 단어(약국·미용실 등)는 전국 오매칭을 막기 위해 검색하지 않는다.
   - 지도: Leaflet 1.9.4(unpkg CDN) + OSM 타일, 핀·마커 팝업, AI 추정 시 점선 반경 원, OCR 시 청록색 반경 원(0.3 km). CDN 실패 시 간이 SVG 좌표판 폴백
   - 지도 앱 링크: Google Maps / 네이버 지도 / 카카오맵
   - AI 비전 추정(선택): Gemini `responseSchema`로 구조화 JSON. 모델 폴백 순서 `['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash', 'gemini-2.0-flash']` — 앞 모델이 404·429·503(또는 모델 종료를 알리는 400)을 내면 다음 모델로 자동 재시도하고, 결과 배지·문구는 실제로 성공한 모델명(`GEMINI 3.5 FLASH-LITE` 등)을 표시. 키 오류(400/401/403)·한도 초과(429)·혼잡(503)·모델 없음(404)마다 한국어 안내 문구를 보여 준다. 키는 localStorage에만 저장·`x-goog-api-key` 헤더로만 전송, 저장된 키가 있으면 페이지를 새로 열어도 바로 `AI로 위치 추정`이 동작한다. `📋 프롬프트 복사`로 키 없이도 사용 가능
2. **단서 분석 탭** — 100% 오프라인. 간판 문자(12)·도로 중앙선(5)·번호판(7)·건축·거리 시설(11)·해·그림자(6)·지형·식생(9) = 6묶음 50개 단서 → 15개 후보 지역 일치도 막대 + 확인 팁. 선택은 localStorage에 저장
3. **논문·깃허브 탭** — 해외 논문 5편(CVPR 2024 PIGEON · NeurIPS 2023 GeoCLIP · ECCV 2016 PlaNet · ECCV 2018 CPlaNet · IEEE SDS 2025 ReGeo), 국내 논문 5편(KCI·DBpia), GitHub 오픈소스 4종(pigeon · geo-clip · View-Finder · geosint)

## 단독 실행 HTML
`/workspace/downloads/포토지오_PhotoGeo_AI.html` — CSS·JS·아이콘이 인라인된 PC 단독 파일. `.build/build_standalone.py`로 다시 만든다. (Leaflet·지도 타일·역지오코딩·무료 OCR(CDN)·AI는 인터넷 필요, EXIF 판독·단서 분석은 오프라인 동작. file://에서도 Tesseract.js OCR이 동작한다.)

## 데이터·개인정보
- 서버 없음. 사진·EXIF는 브라우저 밖으로 나가지 않는다.
- 무료 OCR은 Tesseract.js와 판독 모델을 jsDelivr CDN에서 받아 브라우저 안에서 실행하며, 인식된 검색어(글자)만 OpenStreetMap Nominatim `/search`로 보낸다.
- 좌표만 OpenStreetMap Nominatim `/reverse`로, 사진만 (사용자가 키를 저장하고 [AI로 위치 추정]을 누른 경우) Google Gemini로 전송된다.
- 저장: `photogeo.geminiKey.v1`(API 키) · `photogeo.geocache.v1`(역지오코딩 캐시) · `photogeo.searchcache.v1`(장소 검색 캐시) · `photogeo.clues.v1`(단서 선택)

## 검증 스크립트
- `.build/test_local.py <BASE> <OUT>` — 로컬 임시 점검
- `.build/verify_live.py` — 라이브 검증(390×844 · 1440×900, 콘솔·요청·가로 넘침 0, EXIF 샘플·역지오코딩·지도 핀·무료 OCR(샘플 ② → 군포2동 주민센터·당동초등학교·군포역)·AI 모델 폴백(404 → 다음 모델)·오류 안내·단서 분석·논문 링크·소개·허브)
- `.build/verify_standalone.py` — 단독 HTML file:// 검증(무료 OCR 포함)
- `.build/capture_intro.py <BASE> <OUT>` — 소개용 780×1688 캡처 3장
- 실행 시 `LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu FONTCONFIG_FILE=$HOME/.config/fontconfig/fonts.conf` 필요
