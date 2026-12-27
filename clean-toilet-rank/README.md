# 깨끗한 화장실 랭킹 (CleanLoo)

내 주변 공중화장실을 **청결 별점(5.0 만점)·거리순**으로 비교하고, 비데·기저귀교환대·장애인칸·24시간 개방 등 6종 필터로 걸러 **Google Maps·카카오맵·네이버지도로 바로 길찾기**하는 무료 웹앱(PWA)입니다. v1.1은 **한국어(KO)·영어(EN)·일본어(JP)·중국어 간체(CN) 4개 국어**를 지원합니다 — 브라우저 언어를 자동 감지하고, 상단 언어 버튼(`KO · EN · JP · CN`)으로 언제든 바꿀 수 있습니다. v1.0의 오픈소스 5곳·해외 논문 4편·해외 사업체 비교 가이드, 비침습적 광고 슬롯 2곳(제휴 카드 1곳 + AdSense 배너 1곳)과 광고·수익 설정 패널은 그대로입니다. **v1.2**는 소개 페이지를 일반 사용자용으로 다듬고(연구 근거는 하단 접힘 `<details>`로 이동), 선택형 **Supabase 무료 공유 DB** 연동(`supabase-schema.sql` · `SUPABASE-SETUP.md`)을 추가했습니다 — 기본 설정에서는 외부 요청 0건으로 이 기기에만 저장합니다. **v1.3**은 주변·랭킹 탭 상단의 지역 프리셋 버튼 4개를 없애고 **`내 위치 주변 실시간 검색` 버튼 하나**를 중심 트리거로 남긴 UI 단순화 버전입니다(검색 전에는 군포·산본역 주변 기본 목록을 보여 주고, 위치 권한 거부·실패 시에도 보던 목록을 그대로 유지합니다).

- **라이브 앱**: https://hakmin0509.github.io/clean-toilet-rank/
- **소개 페이지**: https://hakmin0509.github.io/clean-toilet-rank/intro.html
- **앱 허브**: https://hakmin0509.github.io/apps/ (유틸/게임 카테고리. 카드 설명 `v1.1 · 한·영·일·중 4개 국어 지원`)
- **PC용 단독 HTML**: `/workspace/downloads/깨끗한_화장실_랭킹.html` (더블클릭해 `file://`로 열림, manifest·서비스워커 없음, 아이콘 인라인 data URI, 4개 국어 포함)
- **소스 폴더**: `/workspace/projects/clean-toilet-rank/` → 배포 저장소 `clean-toilet-rank/`
- **피클 미니앱 등록 없음** (2026-12-26 이후 새 앱은 미니앱 제외)

---

## 1. 핵심 기능

### ⓪ 4개 국어 (v1.1)
- **브라우저 언어 자동 감지**: 처음 접속할 때 `navigator.language`가 `en*` → 영어, `ja*` → 일본어, `zh*`(간체·번체) → 중국어 간체, 그 외 → 한국어. 사용자가 상단 언어 토글을 누르면 `localStorage.cleanloo_lang_v1`에 저장되어 다음부터는 저장값이 우선합니다.
- **상단 언어 전환 `KO · EN · JP · CN`**: 각 버튼 44px 이상 터치 타깃. 1024px+에서는 상단 탭 오른쪽 한 줄, 600px 미만(폰)에서는 헤더 두 번째 줄 전체 너비 4등분으로 놓여 가로 넘침이 없습니다.
- **화면 전체 번역**: 상단·하단 탭 4개, 패널 제목·설명, 기준 줄(기본 목록·가까운 기본 목록·기준, 내 위치, 화장실 N곳·좌표), 실시간 검색 버튼·상태 배너·폴백 문구, 정렬 2종·필터 6종, 화장실 카드(이름·위치·시설 배지 있음/없음·운영시간·도보 분·요금·출처·리뷰 폼·버튼·aria-label), 지도 탭(반경·범례·핀 라벨·요약 카드), 제보·즐겨찾기 탭(폼 라벨·플레이스홀더·체크리스트 8항목·내 제보·백업·초기화 확인), 가이드·근거 탭 6개 블록과 광고·수익 설정·AdSense 데모·제휴 카드, 토스트·폼 검증 오류·상태 메시지까지 모두 해당 언어로 바뀝니다.
- **데이터 번역 사전** (`src/i18n.js`): 내장 화장실 44곳의 이름·위치·메모, 지역 4곳, 출처 표기, OSM 실시간 기본 문구(미평가·이름 미등록·24시간 개방·유료 등)를 영어·일본어·중국어로 제공합니다. 사용자가 직접 제보한 이름·한줄평은 입력한 그대로 보여 줍니다.
- **길찾기 링크**: 한국어에서는 카카오맵 길찾기 + 네이버지도. 영어·일본어·중국어에서는 **Google Maps 길찾기**(`https://www.google.com/maps/dir/?api=1&destination=위도,경도`)를 첫 버튼으로 함께 제공하고, **Kakao Map·Naver Map** 버튼도 유지합니다(검색 주소에는 원래 한국어 이름을 사용해 길찾기가 깨지지 않음). 지도 탭의 `지도 앱에서 열기`도 외국어에서는 Google Maps로 연결됩니다.
- `<html lang>`·문서 제목·meta description이 언어에 맞게 바뀝니다. `전체 초기화`는 즐겨찾기·리뷰·제보·설정만 지우고 선택한 언어는 유지합니다.

### ① 주변·랭킹 탭
- **내 위치 주변 실시간 검색 버튼 하나**: 카드 안에 아이콘+GPS 라벨 버튼을 크게 두고, 그 위 기준 줄에 `기본 목록 군포·산본역 · 화장실 10곳`처럼 현재 보는 목록의 기준을 표시(내장 정선 DB: 군포·산본역/명동·을지로/강남역·역삼/해운대·서면 4개 지역, 합계 44곳). 지역 프리셋 버튼 4개는 제거.
- **실시간 검색 동작**: 브라우저 Geolocation → OpenStreetMap Overpass API(`amenity=toilets`, 반경 1.5km, 무료) 호출. 성공 시 기준 줄이 `기준 내 위치 · 화장실 N곳`으로 바뀌고 `실시간 다시 조회` 버튼이 나타납니다. 위치는 얻었는데 Overpass 조회가 실패하면 좌표 기준 **내장 정선 DB 폴백** + 상태 배너 안내. 위치 권한 거부·실패·시간 초과 시에는 보던 목록(기본 목록)을 그대로 두고 안내 배너만 띄웁니다.
- **정렬 2종**: 청결도(별점)순 / 거리순 — 하버사인 거리(m)와 도보 시간(80m/분) 계산
- **필터 칩 6종**: 전체 · 청결 4.5+ · 비데 · 기저귀교환대 · 장애인칸 · 24시간 개방 (아이콘은 인라인 SVG)
- **시니어 큰 글씨 모드(`가+`/`A+`/`あ+`/`字+`)**: 상단 토글, `body.senior`로 글씨·버튼·칩 확대(localStorage 유지), 44px 이상 터치 타깃
- **화장실 카드**: 순위 배지, 청결 별점(`4.7/5` + 별 5개 + 평가 수·초기 시드 표기, OSM 미평가는 `미평가`/`Unrated`/`未評価`/`未评分`), 시설 배지(비데·기저귀교환대·유모차·비상벨·장애인칸 + 있음/없음), 개방시간·24시간 배지, 도보 분·거리·요금·출처, **길찾기 버튼**(한국어: 카카오맵 길찾기·네이버지도 / 외국어: Google Maps 길찾기·Kakao Map·Naver Map), **리뷰·별점 남기기**(인라인 폼, 별점 라디오 1~5 + 한줄평), **즐겨찾기(저장)** 토글
- **제휴·광고 카드 1곳**: 목록 세 번째 카드 뒤에 삽입. `제휴·광고` 라벨, 위생용품(휴대용 비데·물티슈·손소독제) 슬롯. 제휴 URL이 저장돼 있으면 `rel="sponsored"` 링크, 없으면 설정 패널로 안내(외부 요청 0).

### ② 지도 뷰 탭
- 외부 지도 SDK·CDN 없이 **자체 SVG 거리 원(동심원 3개 + 십자선) + HTML 좌표 핀**으로 그리는 인터랙티브 지도. 좌표를 화면 픽셀로 정확히 투영, 가까운 핀은 원형으로 자동 비켜 배치.
- 반경 4단계(500m / 1km / 2km / 5km), 목록 정렬·필터 그대로 반영, 핀 탭 시 하단 요약 카드(별점·배지·도보 거리·길찾기·목록에서 보기·즐겨찾기), `지도 앱에서 열기`(한국어: 카카오맵 / 외국어: Google Maps), 범례, 빈 반경 안내.

### ③ 제보·즐겨찾기 탭
- **즐겨찾기 목록**: 저장 시점 스냅샷(localStorage `cleanloo_favs_v1`), 현재 기준 위치에서 거리 재계산, 길찾기·빼기. 언어를 바꾸면 내장 화장실 이름·위치가 해당 언어로 보입니다.
- **새 깨끗한 화장실 제보**: 이름(필수)·위치 힌트·청결 별점(1~5)·**현장 체크리스트**(변기·세면대 청결, 잠금장치·조명 정상, 손씻기 용품, 비데, 기저귀교환대, 장애인칸, 24시간 개방, 비상벨 — Swayne et al. 2023·Kuhlmann et al. 2025 항목 적용)·한줄평 → 현재 지역 중심 좌표에 저장, 목록에 `내 제보` 배지로 표시. 내가 제보한 화장실 목록·삭제.
- **백업**: JSON 내보내기(`cleanloo-backup-YYYYMMDD.json`) / 불러오기(형식 검증·오류 안내) / 전체 초기화(2단계 확인).
- localStorage 키: `cleanloo_favs_v1`, `cleanloo_reviews_v1`, `cleanloo_user_toilets_v1`, `cleanloo_senior_v1`, `cleanloo_ads_v1`, `cleanloo_lang_v1`, `cleanloo_supabase_v1`(선택), `cleanloo_supa_pending_v1`(선택·업로드 대기).

### ④ 가이드·근거 탭
- **AdSense 배너 슬롯 1곳**(탭 상단): 기본은 깔끔한 안내 데모 배너, 외부 스크립트 로드 0.
- 사용 방법 4단계, 데이터 출처(공공데이터포털 **15012892** 전국공중화장실표준데이터, OpenStreetMap Overpass API `amenity=toilets`, 내장 정선 DB와 초기 시드 별점 고지) — 4개 국어 번역.
- **참고 오픈소스 5곳**(링크·역할·태그): `yuneunmi814-cmyk/oh-my-toilet`, `mineco-de/Loocator`, `public-convenience-ltd/toiletmap`, `woheller69/lavatories`, `Gantal01/Toilet-finder`
- **논문 4편**(링크·적용 내용): Swayne et al. (2023) `PMC10343041`, Kuhlmann et al. (2025) `10.1016/j.healthplace.2025.103584`, Bichard & Ramster (2012) `10.1680/muen.12.00017`, Bihade et al. (2025) `10.55041/ijsrem53603`
- **해외 사업체 비교 표**: Flush / Good2Go / Looques / CleanLoo(한국형)
- 무료 지도·광고·제휴 수익 모델·신뢰 원칙

### ⑤ 📢 광고·수익 설정 (가이드 탭 하단, `#ads-settings`)
- 입력: **AdSense 게시자 ID**(`ca-pub-` + 숫자 16자리 검증), **광고 슬롯 ID**(숫자 6~12자리), **제휴 링크 URL**(http/https 검증). `설정 저장` / `광고 설정 초기화`.
- 저장 규칙: `localStorage.cleanloo_ads_v1`. 형식이 틀리면 문제와 고칠 방법을 `#ads-status`에 표시하고 저장하지 않음.
- 활성화: **유효한 게시자 ID+슬롯 ID가 저장됐을 때만** `#adsense-slot`이 `<ins class="adsbygoogle" data-ad-client data-ad-slot>`로 바뀌고 AdSense 스크립트를 그때 불러옵니다. 기본·초기화 상태에서는 외부 광고 요청이 전혀 없습니다.
- 제휴 URL 저장 시 목록의 `제휴·광고` 카드 CTA가 그 링크(`target="_blank" rel="noopener sponsored"`)로 바뀝니다.

### ⑥ ☁️ 실시간 별점 공유(Supabase) 설정 (가이드 탭 하단, `#supabase-settings`)
- **기본값은 빈 문자열** — Project URL·Anon Key를 넣지 않으면 외부 요청 0건으로 기존 `localStorage` 모드 그대로 동작합니다. 상단 모드 배지는 `내 기기 저장 모드`.
- 저장(우리 앱이 아니라 사용자의 Supabase 프로젝트): `localStorage.cleanloo_supabase_v1` = `{url, anonKey}`. 「저장하고 연결 테스트」·「연결 테스트」·「공유 설정 초기화」 버튼, JSON 백업에도 설정이 있으면 `supabase` 항목으로 포함됩니다.
- **연결되면**: `https://<프로젝트>.supabase.co/rest/v1/reviews`, `/toilets`를 `apikey`+`Authorization: Bearer <anon>` 헤더로 GET → 다른 기기 리뷰를 초기 시드·내 리뷰와 합산(cid로 중복 제거)하고 공유 제보를 `공유 제보` 배지로 목록에 표시. 상단 배지가 `실시간 공유 모드`(연결 실패 시 주황 점 + 설정 카드에 안내).
- **새 리뷰·제보 제출 시**: `localStorage` 저장 + Supabase POST 동시 시도. 실패하면 리뷰/제보는 로컬에 그대로 남고 `cleanloo_supa_pending_v1` 대기열에 보관 → `업로드 대기 N건 · 기기 보관 중` 배지 → 다시 연결/저장할 때 자동 재전송.
- **검증**: URL은 `https://<id>.supabase.co` 형식만, Key는 anon public만 허용(`service_role`·`sb_secret_` 키는 JWT role 검사로 거부). 401/403·404(스키마 미실행)·네트워크 오류를 구분해 안내.
- **SQL/안내**: [`supabase-schema.sql`](./supabase-schema.sql) — `toilets`·`reviews` 표 + 익명 읽기/추가 RLS 정책(개인정보 열 없음) / [`SUPABASE-SETUP.md`](./SUPABASE-SETUP.md) — 무료 계정·SQL 실행·URL/Key 입력 3단계.

---

## 2. 디자인·품질
- `work/design-skills/DESIGN_GUIDE.md` 준수: 클린 블루/민트(`#0284C7` / `#0D9488` / `#F8FAFC`), **라이트 모드 고정**(`color-scheme: light`, 다크 미디어쿼리 없음), 터치 타깃 44px 이상(언어 버튼 포함), 가로 넘침 0(320~1440 × 4개 국어 × 4탭), `prefers-reduced-motion` 대체, 포커스 링, 랜드마크·`aria-*`·탭 키보드 이동(←/→/Home/End).
- 모바일 390px: 1열 카드 + **하단 고정 탭 바**(58px + safe-area), 헤더는 2행(브랜드·큰 글씨 / 언어 전환 4등분). 1024px+: **상단 탭** + 최대 **2열** 그리드, 1200px+: 브랜드 부제·소개 링크 표시.
- 외국어는 `word-break: normal`로 두어 긴 일본어·중국어 문장과 320px에서도 버튼·칩·안내문이 줄바꿈으로 맞춰집니다. 실시간 검색 버튼 라벨은 줄바꿈 허용(데스크톱은 전체 너비).
- 폰트: 시스템 한글 폰트 스택(Pretendard → Apple SD Gothic Neo → Noto Sans KR → Malgun Gothic), 일본어·중국어는 시스템 폰트로 자연스럽게 폴백.
- `impeccable detect --json`: `index.html` **0건**, `intro.html` **0건**, 프로젝트 폴더 **0건** (`assets/test/detect-*.json`).

## 3. 파일 구조
```
projects/clean-toilet-rank/
  src/head.html      # <head> + 전체 CSS (라이트 고정, 반응형, 언어 전환, 시니어 모드)
  src/body.html      # 4개 탭 패널 + 상·하단 탭 바 + 언어 토글 + 광고·수익 설정 폼 + 가이드 정적 콘텐츠(data-i18n)
  src/data.js        # 내장 정선 DB (지역 4곳·화장실 44곳, 한국어 원본)
  src/i18n.js        # 4개 국어 사전(ko·en·ja·zh) — UI 문구·가이드 6블록 HTML·지역/화장실 44곳/출처 번역
  src/app.js         # 상태·localStorage·언어 감지/전환·필터/정렬·리뷰·제보·지도 SVG·Overpass·광고 설정
  build.py           # index.html + PC 단독 HTML + --deploy
  make-icons.py      # PWA 아이콘 생성 (192/512/maskable)
  manifest.json  sw.js  icons/  intro.html  README.md
  supabase-schema.sql   # toilets·reviews 표 + RLS 정책 SQL
  SUPABASE-SETUP.md     # 무료 Supabase 5분 3단계 안내
  assets/intro/      # 소개 페이지용 앱 화면 10장
  assets/live/       # 라이브 검수 스크린샷 (live-desktop-1440, live-mobile-390, live-intro-1440 + 4개 국어 모바일·EN 데스크톱 등)
  assets/test/       # impeccable detect 결과
```

## 4. 빌드·배포
```bash
cd /workspace/projects/clean-toilet-rank
python3 make-icons.py      # 아이콘 재생성(필요 시)
python3 build.py --deploy  # index.html·단독 HTML·배포 저장소 복사
```

## 5. 검수 기록 (2026-12-27, v1.3)
- **로컬 Playwright(v1.3): 124/124 통과** — 모바일 390×844·데스크톱 1280×900에서 콘솔/JS 에러 0, 가로 넘침 0px, 프리셋 요소(`#preset-row`·`.preset-btn`) 0개, `내 위치 주변 실시간 검색` 버튼·아이콘·기본 목록 기준 줄 확인, KO/EN/JP/CN 전환 시 안내 문구·버튼·기준 줄 번역 및 프리셋 문구 잔존 0, 4개 국어 × 6개 폭(320~1440) 넘침 0·버튼 뷰포트 안쪽, Geolocation mock 성공(Overpass mock 3곳 → `기준 내 위치`, 상태 배너 ok, 다시 조회 버튼), Geolocation 성공+Overpass 실패(내장 정선 DB 폴백), Geolocation 거부(기본 목록 유지 + 오류 배너 + 단일 버튼), 정렬·필터·지도 핀·제보·가이드·큰 글씨·리뷰 저장/새로고침 유지, intro.html 390/1280 에러·넘침·프리셋 문구 0.
- **라이브 Playwright(GitHub Pages): 31/31 통과** — `https://hakmin0509.github.io/clean-toilet-rank/` HTTP 200·v1.3 반영, 모바일 390·데스크톱 1280 콘솔/JS 에러 0·가로 넘침 0·프리셋 요소 0·`내 위치 주변 실시간 검색` 버튼·기본 목록 기준 줄, Geolocation mock 성공(2곳 실시간)·거부(기본 목록 유지+안내 배너), EN/JP/ZH 버튼 라벨·프리셋 문구 0, intro.html HTTP 200·이미지 정상·프리셋 문구 0.
- **스크린샷**: `/workspace/cleanloo-screenshots/live-only-mobile.png`, `live-only-desktop.png`.
- **소개 페이지 스크린샷 갱신**: `assets/intro/shot-hero-1440.png`, `shot-rank-1440.png`, `shot-guide-1440.png`, `shot-mobile-rank-390.png`, `shot-mobile-senior-390.png`.
- **sw 캐시**: `clean-toilet-rank-v3`.
- v1.2 검수 기록은 아래에 유지.

### v1.2 검수 기록 (2026-12-27)
- **로컬 Playwright(v1.2): 126/126 통과** — intro.html·index.html 모바일 390×844·데스크톱 1280×900 + 320px: 콘솔/JS 에러 0, 가로 넘침 0px, `<details>` 접힘/펼침, 오픈소스 5곳·논문 4편·비교표 4행 유지, 내부 앵커 유효, 「Canvas/SVG 없이」 문구 제거, 기본 상태 Supabase 요청 0건, 모드 배지, 설정 검증(빈값·URL·service_role 거부)·연결 테스트·저장·실시간 합산(4.7×52+1→4.6, 평가 53)·공유 제보 표시·리뷰/제보 POST·업로드 실패 대기열·재연결 자동 전송·404/401 안내·JSON 백업 포함·초기화·재로드 자동 연결·언어 전환.
- **폭 검사**: 4개 국어 × 15개 폭(320~1440) 가로 넘침 0·헤더 겹침 0.
- **스크린샷**: `/workspace/cleanloo-screenshots/intro-mobile.png`, `app-guide-mobile.png`.
- v1.1 검수 기록(325/325 · 단독 HTML 65/65 · 라이브 103/103)은 아래에 유지.

### 이전 검수 (2026-12-27, v1.1)
- **로컬 Playwright: 325/325 통과** — v1.0 회귀(프리셋 4·카드·스폰서 3번째 카드 뒤·필터 6·정렬 2·리뷰 저장/평가 갱신·즐겨찾기·제보 추가/삭제·지도 핀·가이드 링크·광고 검증·시니어) + v1.1(4개 국어 전환 시 탭·제목·프리셋·필터·카드 이름·배지·도보·길찾기·지도·제보 폼·가이드 블록·광고 설정·토스트·aria-label 번역, 외국어 카드 한글 잔존 0, Google Maps 길찾기 URL 좌표 확인, `localStorage` 저장·새로고침 유지, 저장 언어가 브라우저 언어보다 우선, fav/review 언어 전환에도 유지, 리셋 시 언어 유지) + 자동 감지(en-US·en-GB→en, ja-JP→ja, zh-CN·zh-TW→zh, fr-FR·de-DE→ko) + EN/JA 실시간 검색 메시지·빈 상태·폴백·위치 거부 폴백 + EN 광고 활성/언어 전환 + 4개 국어 × 5개 해상도(1440·1024·768·390·320) × 4탭 넘침 0 + 언어·탭·칩·프리셋 터치 타깃 44px.
- **PC 단독 HTML(`file://`): 65/65 통과** — manifest·SW 없음, 아이콘 data URI, 4개 국어 포함·전환·자동 감지(en/ja), Google Maps 링크, 리뷰·즐겨찾기·제보·내보내기·지도·가이드·광고 검증, 4개 국어 × 5개 해상도 넘침 0, 외부 요청 0, 콘솔 에러 0.
- **라이브 Playwright(GitHub Pages): 103/103 통과** — v1.1 배포 로드, SW 캐시 `clean-toilet-rank-v2`, KO/EN/JA/ZH 전환(카드·지도·가이드·제보·즐겨찾기 번역, EN Google Maps 링크), 모바일 390 4개 국어 × 4탭 넘침 0·터치 타깃 44px, 실제 Geolocation(서울 명동)+Overpass API 실시간 **53곳** 조회 성공, 자동 감지(en-US/ja-JP/zh-CN), 리뷰·즐겨찾기·제보 새로고침 유지, 소개 페이지(이미지 10장·링크·CTA), 허브 카드 v1.1 설명, 콘솔 에러 0·4xx/5xx 0·기본 외부 요청 0.
- **`impeccable detect` 0건** — `index.html`, `intro.html`, 프로젝트 폴더 (`assets/test/detect-*.json`).
- 스크린샷: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-intro-1440.png` 갱신 (+ `live-desktop-1440-en`, `live-mobile-390-en/ja/zh`, `live-map-1440`, `live-guide-1440`, `live-mobile-map-390`, `live-mobile-report-390`, `live-mobile-guide-390`, `live-mobile-geo-390`, `live-hub-card-1440`)
- sw 캐시: `clean-toilet-rank-v2`
- 커밋: `e80020c` (v1.1 4개 국어 지원: i18n 사전·언어 토글·Google Maps 길찾기·sw v2·허브 카드), 라이브 스크린샷·README 갱신 커밋은 `git log` 참고

## 6. 알려진 한계
- 청결 별점·평가 수는 공식 실측이 아닌 **초기 시드(예시)** 값이며 화면에 그렇게 표시합니다. 리뷰·제보·즐겨찾기는 **기본으로 이 기기에만** 저장됩니다(서버 없음). 무료 Supabase 공유 DB를 연결한 경우에만 리뷰·제보가 모든 기기에 함께 보이며, 공유된 제보는 수정·삭제 정책이 없어 서버에서 지워지지 않습니다(내 기기 목록에서만 삭제).
- 공유 DB의 Project URL·Anon Key는 공개용 키로 이 기기의 localStorage와 백업 JSON에 저장됩니다. `service_role`·secret 키는 앱이 거부합니다.
- 실시간 검색은 OpenStreetMap Overpass API 공개 서버를 쓰므로 일시적으로 느리거나 막힐 수 있고, 이때 내장 정선 DB로 자동 폴백합니다. OSM에 등록된 화장실 이름은 OSM에 적힌 언어 그대로 표시됩니다.
- 외국어 모드에서도 카카오맵·네이버지도 링크는 한국어 지도 서비스라 검색어에 원래 한국어 이름을 씁니다. 외국어에서는 Google Maps 길찾기를 첫 버튼으로 제공합니다.
- AdSense는 게시자 ID를 저장했을 때만 스크립트를 불러오며, 실제 광고 게재·수익 지급은 Google AdSense 계정 승인 뒤에 시작됩니다.
