# 📄 Filee Studio — PDF·이미지 초간단 변환기

틱톡 9위 Filee 스타일에서 착안한 **서버 업로드 없는 100% 브라우저 처리(Zero-Egress)** 변환기.
파일을 끌어다 놓으면 이 브라우저 안에서만 바꾸고, 결과를 바로 저장합니다. 설치·회원가입·워터마크 없음.

- 라이브 앱: https://hakmin0509.github.io/filee-studio/
- 소개 페이지: https://hakmin0509.github.io/filee-studio/intro.html
- 앱 모음 허브 카드: https://hakmin0509.github.io/apps/ (유틸/게임 · `data-filee-studio="1"`)
- PC 단독 실행 파일: `downloads/PDF_이미지_초간단_변환기.html` (2.48MB, 라이브러리·PDF.js 워커 base64 내장, 오프라인 `file://` 동작)
- 피클 미니앱: **등록하지 않음** (사용자 지시). 앱·소개 페이지에 개인 아이디(`hakmin0509`)·개인 이메일을 노출하지 않음(canonical·og:url도 생략).

## 핵심 기능 (4탭)

| 탭 | 내용 |
|---|---|
| **이미지 변환·압축** | JPG·PNG·WebP·GIF·BMP 입력 → JPG/PNG/WebP 출력. 품질 10~100%, 최대 너비 2560/1920/1280/800/원본. 파일마다 `원본 → 결과` 용량·치수·절감(증가)% 배지. 개별 저장·전체 ZIP. 캔버스 재드로잉으로 EXIF 자동 제거. PNG는 무손실(품질 슬라이더 비활성), JPG 변환 시 투명 영역 흰색 채움. |
| **이미지 → PDF** | 다중 드래그&드롭, 순서 번호·위/아래 이동·삭제, **A4에 맞춤**(비율 유지·가운데, 가로 사진은 A4 가로 자동) 또는 **원본 비율**(이미지 크기 그대로 페이지). JPG/PNG는 원본 바이트로 embed, WebP·GIF·BMP는 캔버스→JPEG(0.92)로 변환 후 embed. |
| **PDF → 이미지** | PDF 1개(100MB까지·최대 100페이지). 업로드 직후 페이지별 미리보기(앞 24페이지)와 `595×842 pt` 크기 표시, 이후 PNG/JPG × 1.5x/2x 배율로 렌더(흰 배경 채움). 페이지별 저장·전체 ZIP, 설정을 바꾸면 저장 잠금 + “다시 변환” 안내. |
| **PDF 합치기·추출** | **합치기**: 여러 PDF 순서대로 이어 붙이기(원본 페이지 크기 유지). **추출**: `1-3, 5`·`3-1`·쉼표/공백 혼용 해석, 중복 제거, 오류(범위 초과·형식 오류)는 입력 칸 아래에서 즉시 안내 + 선택 페이지 칩 표시. |

공통: 상단 안심 배지 **“서버 전송 0% · 내 기기 안에서만 처리 · 워터마크 없음”**, 라이트 테마 유틸리티 스튜디오 UI(데스크톱 좌측 작업영역 + 우측 설정 카드, 390px·320px 1열·탭 2×2), `role=tablist` 키보드 좌우 이동, `aria-live` 상태, PWA(manifest·서비스워커 `filee-studio-v1`, vendor까지 프리캐시), 애드센스 슬롯 1곳(단독 HTML에서는 제거).

## 적용 기술·근거

| 라이브러리 | 버전 | 라이선스 | 역할 | 파일 |
|---|---|---|---|---|
| PDF.js (pdfjs-dist) | 3.11.174 | Apache-2.0 | PDF 페이지 렌더링 → PNG/JPG | `vendor/pdf.min.js`, `vendor/pdf.worker.min.js` |
| pdf-lib | 1.17.1 | MIT | PDF 병합·페이지 추출·이미지→PDF | `vendor/pdf-lib.min.js` |
| JSZip | 3.10.1 | MIT (GPLv3 듀얼) | 다중 파일 ZIP | `vendor/jszip.min.js` |
| Canvas API | 브라우저 내장 | — | 이미지 변환·리사이즈·압축 | 앱 코드 |

- 참고 논문: FlexPDF (Pranjal Srivastava, 2026, DOI: 10.22214/ijraset.2026.81759), HandleMyFile (Fadhlillah, 2026, DOI: 10.21203/rs.3.rs-11526637/v1), EditPDF(PDF.js 렌더링·추출 + pdf-lib 구조 편집 파이프라인). 상세 `vendor/LICENSES.md`.
- 구조 참고 오픈소스(코드 복사 없음): `KnifeLemon/Filee`(MIT, 40.5k★, C# 데스크톱), `CodingMation/PDF-Tools`(MIT), `colin-110/papercut`(MIT).
- 단독 HTML: `pdf.min.js`/`pdf-lib.min.js`/`jszip.min.js`를 `<script>`로 인라인, `pdf.worker.min.js`는 base64 → `Blob` URL 워커(`window.__FILEE_STANDALONE__`, `window.__FILEE_WORKER_B64__`). 애드센스·매니페스트·SW·소개 링크 제거.

## 폴더 구조

```
projects/filee-studio/
  src/part1_head.html · part2_body.html · part3_js.html   원본 소스
  build.py            part → index.html, 단독 HTML(downloads/), --deploy 시 저장소로 복사
  index.html          빌드 결과(앱)
  intro.html          소개 페이지(섹션 8개, 실제 앱 스크린샷 6장, FAQ 6개)
  manifest.webmanifest · sw.js
  vendor/             pdf.min.js · pdf.worker.min.js · pdf-lib.min.js · jszip.min.js · LICENSES.md
  icons/              icon.svg · icon-180/192/512 · icon-maskable-512.png (tools/make_icons.py)
  assets/intro/       shot-*.png (앱 화면 6장)
  assets/live/        live-desktop-1440.png · live-mobile-390.png · live-result-1440.png (+ live-intro/hub/pdfimg/extract/mobile-result 등)
  assets/test/        intro-*.png (로컬 소개 캡처)
  tests/              make_fixtures.py · test_local.py · test_standalone.py · test_intro.py · test_hub.py · test_live.py · *.log
  tests/fixtures/     photo-landscape.jpg · photo-portrait.jpg · shot-large.png · graphic-alpha.png · small.webp · tiny.bmp · sample-3p.pdf · merge-a.pdf · merge-b.pdf · not-a-pdf.txt
  tools/              make_icons.py · capture_intro.py · update_hub.py
  docs/app-list-entry.md   memory/topics/app-hub/docs/app-list.md 반영용 요약
```

## 빌드·배포

```bash
cd projects/filee-studio
python3 tools/make_icons.py        # 아이콘
python3 build.py                   # index.html + downloads/PDF_이미지_초간단_변환기.html
python3 build.py --deploy          # hakmin0509.github.io-repo/filee-studio/ 로 복사
python3 tools/update_hub.py        # /apps/ 허브 카드 추가·개수 재계산 + sitemap + 아이콘
# 저장소에서 git add filee-studio apps/index.html apps/icons/filee-studio.png sitemap.xml && git commit && git push
```

## 검증 결과 (2026-12-29)

| 테스트 | 대상 | 결과 | 로그 |
|---|---|---|---|
| `tests/test_local.py` | 로컬 HTTP(127.0.0.1:8151) — 실제 더미 이미지·PDF로 4탭 전 기능 + zero-egress + 390/320 | **67/67 통과** | `tests/local-test.log` |
| `tests/test_standalone.py` | `file://` 오프라인 단독 HTML — 5개 변환 전부 + 다운로드 파일 검증 | **13/13 통과** | `tests/standalone-test.log` |
| `tests/test_intro.py` | 소개 페이지 구조·이미지 6장·FAQ·앵커·해상도 5종 | **18/18 통과** | `tests/intro-test.log` |
| `tests/test_hub.py` | 라이브 `/apps/` 카드·칩 개수 일치·유틸 필터·아이콘 | **7/7 통과** | `tests/hub-test.log` |
| `tests/test_live.py` | 라이브 URL 4탭 전 기능·다운로드 파일 내용·소개·허브·모바일 | **39/39 통과** | `tests/live-test.log` |
| `impeccable detect --json index.html` / `intro.html` | 디자인 63규칙 | **0건 / 0건** | — |

- 로컬 검증 실측: JPG 82%·최대 1280 → 1600×1200 74.1KB → 1280×960 18.5KB(75% 절감), PNG 알파 800×800 → PNG 무손실(알파 유지) 및 JPG 저장. 이미지→PDF A4 2페이지(595.28×841.89pt·가로 841.89×595.28pt), 원본 비율 600×600·1200×900pt. PDF→이미지 PNG 2x 1191×1684px 3장(내용 픽셀 확인), JPG 2x, 1.5x 893×1263px. 합치기 B(3p)+A(2p)=5페이지(텍스트 순서 확인), 추출 `2-3` → 2페이지(내용 확인), `5` 입력 시 "3페이지보다 커요" 오류.
- 라이브 검증 실측: 이미지 3장 → 총 2.55MB → 575KB(78% 절감, 개별 47%/80%/44%), ZIP 3장. 이미지→PDF A4 2페이지(가로 자동), PDF→PNG 2x ZIP `sample-3p-p1..p3.png`(1191×1684), 합치기 5페이지, 추출 `1, 3` → 2페이지.
- 요청: 변환 중 외부 요청 0건(광고 도메인 차단 제외), 로컬 서버 POST 0건, 콘솔·페이지 오류 0건.
- 시각 검수: `assets/live/live-desktop-1440.png`, `live-mobile-390.png`, `live-result-1440.png`(+`live-mobile-result-390.png`, `live-intro-1440.png`, `live-hub-card-1440.png`, `live-pdfimg-1440.png`, `live-extract-1440.png`)와 `assets/test/intro-1440.png`·`intro-390.png`·`intro-1440-full.png`를 직접 확인.

## 한계

- HEIC 미지원(JPG·PNG·WebP·GIF·BMP만), 비밀번호 걸린 PDF는 열지 않고 안내(PDF→이미지: "비밀번호가 걸린 PDF예요…", 합치기·추출: "열 수 없는 PDF예요").
- 이미지 파일당 40MB, PDF 파일당 100MB, PDF→이미지 최대 100페이지, 미리보기는 앞 24페이지.
- PDF 로드 시 CMaps/표준폰트 데이터는 별도 배포하지 않음(글꼴이 PDF에 내장된 일반 문서 기준).
- 테스트 픽스처(합성 이미지·샘플 PDF)는 `tests/`에만 두고 저장소에는 배포하지 않음.
