# 입주·퇴실 증거노트 (Move-In Check) v1.0

입주·퇴실 때 방·항목별 상태를 체크하고, 촬영 시각·주소 워터마크와 SHA-256 지문을 새긴 사진으로 남기는 보증금 보호 점검 PWA.
단일 `index.html`(CSS·JS 내장, 외부 라이브러리 0) + `manifest.json` + `sw.js` + `icons/` + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/move-in-check/
- 소개: https://hakmin0509.github.io/move-in-check/intro.html
- PC용 단일 HTML: `downloads/입주_퇴실_증거노트.html` (file://에서 열림, manifest 없음)
- 피클 미니앱 스토어에는 등록하지 않음(깃허브 페이지 + `/apps/` 허브 + PC 단일 HTML만).

## 기능

1. **점검 탭 — 방·항목 체크리스트 + 사진 증거 스탬퍼**
   - 집 정보: 주소, 호실/동, 점검 구분(`입주 전 점검` / `퇴실 시 점검` — 구분별로 상태·메모·사진을 따로 저장), 보증금(원 단위 콤마 자동), 임대인 메모, 사진 워터마크 주소 표시 토글
   - 1탭 **"예시 데이터 채우기"**: 주소·보증금·17개 항목 상태(입주·퇴실)·캔버스 생성 샘플 사진 8장(워터마크·SHA-256 포함)을 한 번에 채움. 기존 기록이 있으면 확인 대화상자를 거침
   - 기본 4개 방·17개 항목: 현관·거실(벽지, 장판/마루, 도어락, 인터폰) / 주방(싱크대 수전/하부장, 인덕션/가스레인지, 후드, 냉장고) / 욕실(타일, 세면대/배수, 변기, 환풍기, 온수) / 방·창호(창문 잠금, 방충망, 결로/곰팡이, 에어컨/세탁기). 방·항목 추가/삭제(사용자 추가분만)
   - 상태 4단계: `양호` / `생활흔적(통상손모)` / `파손·하자` / `해당없음`, 항목별 메모(textarea) + **음성 입력(STT, Web Speech API `ko-KR`)** — 미지원·권한 오류·무음 안내, 듣는 중 상태 표시
   - **사진 스탬퍼**: `<input type="file" accept="image/*" capture="environment">`(카메라) 또는 앨범 선택 → 캔버스에 촬영 시각(KST)·방·항목·주소(선택)와 상단 배지(점검 구분, 샘플 표시)를 새기고, 긴 변 1600px JPEG로 줄여 **워터마크 포함 파일 그대로의 SHA-256 지문** 계산(Web Crypto `crypto.subtle.digest`, 미지원 시 순수 JS 구현 폴백) → `IndexedDB`(`move_in_check_db_v1`: `kv` / `photos` 저장소)에 메타·원본(data URL) 저장
   - 사진 대화상자: 원본 보기, 촬영 시각·방·항목·구분·크기·주소·64자리 SHA-256, 지문 복사, 사진 저장, 사진 삭제
2. **비교·리포트 탭**
   - 요약 통계(새로 생긴 하자 / 기존 하자 / 생활흔적 생김 / 사진·SHA-256 지문), 필터(전체·새 하자·기존 하자·그 밖의 변화)
   - 항목별 입주 vs 퇴실 나란히 비교: `새로 생긴 하자`(퇴실이 파손·하자로 새로 바뀜) / `기존 하자`(입주 때부터 파손·하자) / `생활흔적 생김` / `상태 호전` / `입주 기록 없음`(입주 기록이 없으면 새 하자로 단정하지 않음) / `확인 필요` / `변화 없음`, 썸네일 클릭으로 사진 대화상자
   - **한 장 요약 리포트**: 인쇄 전용 CSS(`@page A4`)로 `window.print()` → PDF 저장, **1080×1350 PNG** 다운로드(캔버스에 통계·새/기존 하자·사진 3장·지문 앞자리), **공유용 요약 문구 복사**, **전체 백업 JSON 내보내기/불러오기**(사진 data URL 포함, 불러오기 전 확인)
3. **통상손모 판별 가이드 탭**
   - 민법 제615조·제654조와 최현태(2024)·변우주(2014)·김학환(2012)을 바탕으로 한 안내
   - **사례 퀴즈 6문항**(가구 눌림 자국·햇빛 변색·경미한 못 자국 = 통상손모 / 못 자국 과다·반려동물 긁힘·결로 방치 곰팡이 = 원상복구 대상), 정오답 이유, 점수, 다시 풀기
   - **기준 8개 한눈에 정리**(전체/통상손모/원상복구 필터), **계약서 특약 주의 문구 4개**(도배·장판 전면 교체, 청소비 일괄 공제 등)
4. **근거·설정 탭**
   - 국내외 논문 6편(대화상자 상세 + 원문 링크): Antoniades(2007) UTS, Ugonabo 외(2025) AJBEGR 7(4), Hamilton(2022) ABlawg, 최현태(2024) 부동산법학 28(4), 변우주(2014) 민사법의 이론과 실무, 김학환(2012) 대한부동산학회지
   - 오픈소스 2건: QuickCasa/rental-inspection(AGPL-3.0), ianroyes-sys/deposit-shield-renters
   - 저장 위치 안내(IndexedDB `move_in_check_db_v1`, 서버 전송 없음), 소개 페이지 링크, 전체 데이터 초기화(확인 대화상자), 법률 자문 아님 면책 문구

## 저장소·캐시

- IndexedDB `move_in_check_db_v1` — `kv.state`(속성·방·항목·평가·사진 메타·checkedAt), `photos`(keyPath `id`, `{id, dataUrl}`)
- localStorage 미사용(사진 5MB 한도 회피). 서비스워커 캐시 `move-in-check-v1`, 범위 `/move-in-check/`
- manifest: `id`/`start_url`/`scope` `/move-in-check/`, `display: standalone`, 아이콘 `icons/icon-192.png`·`icon-512.png`(maskable 겸용), `theme_color #F2F4F6`

## 디자인

- DESIGN_GUIDE 토큰: `#F2F4F6` 바탕, 테두리 없는 `22px` 흰 카드, `tabular-nums`, 깊은 파랑 `#2563EB`/`#1D4ED8`(흰 글자 5.17:1), 모바일 하단 4탭 바·데스크톱 상단 알약 탭, 키커·01/02 번호·보라 그라데이션 없음, h1 1줄
- 버튼 `:active scale(.97)` 140ms, 대화상자 220ms `scale(.96)→1`, `prefers-reduced-motion`에서 움직임만 제거, hover는 `(hover:hover) and (pointer:fine)` 안에서만, 입력 16px, 터치 타깃 44px, `100dvh`, safe-area

## 파일

- `index.html` — 앱 본체 (`work/move-in-check/build/`의 `app_head.html` + `app_body.html` + `app_script.js`를 `assemble.py`로 합쳐 생성)
- `manifest.json`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png`, `icons/icon-180.png`
- `intro.html` — 소개 페이지(실제 앱 스크린샷 `assets/intro/app-mobile-*.png` 390px 4장 · `app-desktop-*.png` 1440px 2장)
- 허브: `apps/index.html` 유틸/게임 카드 + `apps/icons/move-in-check.png`, `sitemap.xml` 2줄

## 검수

- `work/move-in-check/tests/test_local.py` — **256 / 256 통과**: 구조·기본 방/항목, 속성 입력·콤마, 상태·메모·방 카운트, 사진 업로드(캡처 input)·워터마크(하단 어두운 띠·원본 대비 차이)·SHA-256 == Python `hashlib` 계산, IndexedDB `move_in_check_db_v1`·새로고침 유지, 사진 대화상자·지문 복사, 예시 데이터(8장 해시 일치), 모드 전환, 비교 17행·분류·필터, 인쇄 호출, PNG 1080×1350, 공유 문구 클립보드, JSON 백업·초기화·불러오기·유지, 가이드 퀴즈 6·필터 8, 논문 6·대화상자·URL, 오픈소스 2, 390/320/1440 넘침 0·WCAG AA 대비 0, PWA manifest·아이콘·SW 범위·`Page.getInstallabilityErrors` `[]`, 커스텀 방/항목 추가·삭제, STT 가짜 인식기로 메모 붙임, SubtleCrypto 비활성 시 SHA-256 폴백 일치, 콘솔·페이지 에러 0
- `work/move-in-check/tests/test_intro_local.py` — **47 / 47 통과**: 이미지 6장 로드, h1 줄 수, 앵커, 논문·오픈소스 링크, 320/390/768/1440 넘침 0·대비 0, 콘솔 에러 0
- `work/move-in-check/tests/test_standalone.py` — **28 / 28 통과**: `file://`에서 로드·예시 데이터·사진 대화상자·비교·PNG/JSON 다운로드·새로고침 유지·대화상자·320 넘침 0
- `work/move-in-check/tests/test_hub_local.py` — **12 / 12 통과**: 허브 카드 18·유틸/게임 6, 링크·아이콘
- `work/move-in-check/tests/test_live.py` — **54 / 54 통과** (GitHub Pages 라이브: 앱 데스크톱/모바일, 예시 데이터, 비교, PNG 다운로드, 공유 문구, 논문 대화상자, 대비·넘침, PWA 설치가능성 `[]`, 소개 1440/390, 허브, 사이트맵)
- `impeccable detect --json` → `index.html` 0건, `intro.html` 0건
- 스크린샷: `work/move-in-check/screenshots/` (`live-desktop-1440.png`, `live-mobile-390.png`, `live-intro-1440.png`, `live-report-1080x1350.png` 등)

## 배포

`hakmin0509.github.io-repo/move-in-check/`에 파일 커밋·푸시. `apps/index.html`(유틸/게임 카드, 전체 18·유틸/게임 6)과 `sitemap.xml` 등록. PC 단일 HTML은 `work/move-in-check/build_standalone.py`로 `downloads/입주_퇴실_증거노트.html` 생성.
