# Filee Studio가 사용하는 오픈소스 라이브러리

모두 브라우저 안에서만 실행되며, vendor 폴더에 원본 배포 파일(pdf.min.js 3.11.174 · pdf.worker.min.js 3.11.174 · pdf-lib.min.js 1.17.1 · jszip.min.js 3.10.1)을 그대로 두고 사용합니다.

| 라이브러리 | 버전 | 라이선스 | 하는 일 | 출처 |
|---|---|---|---|---|
| PDF.js (`pdfjs-dist`) | 3.11.174 | Apache-2.0 | PDF 페이지를 캔버스에 렌더링해 PNG/JPG로 추출 | https://github.com/mozilla/pdf.js |
| pdf-lib | 1.17.1 | MIT | PDF 병합·페이지 추출·이미지→PDF 생성 | https://github.com/Hopding/pdf-lib |
| JSZip | 3.10.1 | MIT (GPLv3 듀얼) | 여러 결과 파일을 ZIP 한 개로 묶기 | https://github.com/Stuk/jszip |

- PDF.js 라이선스 전문: https://github.com/mozilla/pdf.js/blob/master/LICENSE (Apache License 2.0)
- pdf-lib 라이선스: https://github.com/Hopding/pdf-lib/blob/master/LICENSE.md (MIT)
- JSZip 라이선스: https://github.com/Stuk/jszip/blob/main/LICENSE.markdown (MIT 또는 GPLv3)

## 참고한 공개 프로젝트와 논문 (코드 복사 없음, 구조·기능 참고)

- `KnifeLemon/Filee` (MIT, C# 데스크톱 앱) — "끌어다 놓으면 끝"인 초간단 변환기 UX와 도구 구성의 착안점
- `CodingMation/PDF-Tools` (MIT) — 도구별로 나뉜 Zero-Egress 웹 구조와 vendor 폴더에 라이브러리를 직접 두는 방식
- `colin-110/papercut` (MIT) — PDF.js + pdf-lib + Canvas + JSZip 조합, 이미지→PDF·PDF→이미지·ZIP 일괄 다운로드 흐름
- Srivastava, P. (2026). FlexPDF. *IJRASET*. DOI: 10.22214/ijraset.2026.81759 — pdf-lib + pdf.js 기반 서버리스 문서·이미지 처리
- Fadhlillah (2026). HandleMyFile — Zero-Egress 브라우저 내 문서 처리의 성능·보안 우위. DOI: 10.21203/rs.3.rs-11526637/v1
- EditPDF — PDF.js(렌더링·추출)와 pdf-lib(구조 편집·쓰기)의 역할 분리 파이프라인
