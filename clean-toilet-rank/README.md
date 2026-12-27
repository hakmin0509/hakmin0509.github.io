# 깨끗한 화장실 랭킹 (CleanLoo)

내 주변 공중화장실을 **청결 별점(5.0 만점)·거리순**으로 비교하고, 비데·기저귀교환대·장애인칸·24시간 개방 등 6종 필터로 걸러 **카카오맵·네이버지도로 바로 길찾기**하는 무료 웹앱(PWA)입니다. v1.0에 **오픈소스 5곳·해외 논문 4편·해외 사업체 비교**를 가이드·근거 탭에 반영했고, 사용자 요청으로 **비침습적 광고 슬롯 2곳**(목록 세 번째 카드 뒤 제휴 카드 1곳 + 가이드 탭 AdSense 배너 슬롯 1곳)과 **광고·수익 설정 패널**을 넣었습니다.

- **라이브 앱**: https://hakmin0509.github.io/clean-toilet-rank/
- **소개 페이지**: https://hakmin0509.github.io/clean-toilet-rank/intro.html
- **앱 허브**: https://hakmin0509.github.io/apps/ (유틸/게임 카테고리. DOM 재집계 전체 58·유틸/게임 29)
- **PC용 단독 HTML**: `/workspace/downloads/깨끗한_화장실_랭킹.html` (더블클릭해 `file://`로 열림, manifest·서비스워커 없음, 아이콘 인라인 data URI)
- **소스 폴더**: `/workspace/projects/clean-toilet-rank/` → 배포 저장소 `clean-toilet-rank/`
- **피클 미니앱 등록 없음** (2026-12-26 이후 새 앱은 미니앱 제외)

---

## 1. 핵심 기능

### ① 주변·랭킹 탭
- **원클릭 지역 프리셋 4종**: 군포·산본역 / 서울 명동·을지로 / 서울 강남역·역삼 / 부산 해운대·서면 (내장 정선 DB: 각 지역 10~12곳, 합계 44곳)
- **내 위치 주변 실시간 검색**: 브라우저 Geolocation → OpenStreetMap Overpass API(`amenity=toilets`, 반경 1.5km, 무료) 호출. 실패·차단·오프라인·위치 거부 시 **내장 정선 DB 폴백** + 상태 배너 안내, `실시간 다시 조회` 버튼.
- **정렬 2종**: 청결도(별점)순 / 거리순 — 하버사인 거리(m)와 도보 시간(80m/분) 계산
- **필터 칩 6종**: 전체 · 청결 4.5+ · 비데 · 기저귀교환대 · 장애인칸 · 24시간 개방 (아이콘은 인라인 SVG)
- **시니어 큰 글씨 모드(`가+`)**: 상단 토글, `body.senior`로 글씨·버튼·칩 확대(localStorage 유지), 44px 이상 터치 타깃
- **화장실 카드**: 순위 배지, 청결 별점(`4.7/5` + 별 5개 + 평가 수·초기 시드 표기, OSM 미평가는 `미평가`), 시설 배지(비데·기저귀교환대·유모차·비상벨·장애인칸 + 있음/없음), 개방시간·24시간 배지, 도보 분·거리·요금·출처, **카카오맵 길찾기**(`map.kakao.com/link/to/이름,위도,경도`)·**네이버지도** 링크, **리뷰·별점 남기기**(인라인 폼, 별점 라디오 1~5 + 한줄평), **즐겨찾기(저장)** 토글
- **제휴·광고 카드 1곳**: 목록 세 번째 카드 뒤에 삽입. `제휴·광고` 라벨, 위생용품(휴대용 비데·물티슈·손소독제) 슬롯. 제휴 URL이 저장돼 있으면 `rel="sponsored"` 링크, 없으면 설정 패널로 안내(외부 요청 0).

### ② 지도 뷰 탭
- 외부 지도 SDK·CDN 없이 **자체 SVG 거리 원(동심원 3개 + 십자선) + HTML 좌표 핀**으로 그리는 인터랙티브 지도. 좌표를 화면 픽셀로 정확히 투영, 가까운 핀은 원형으로 자동 비켜 배치.
- 반경 4단계(500m / 1km / 2km / 5km), 목록 정렬·필터 그대로 반영, 핀 탭 시 하단 요약 카드(별점·배지·도보 거리·카카오맵·네이버지도·목록에서 보기·즐겨찾기), `지도 앱에서 열기`(카카오맵), 범례, 빈 반경 안내.

### ③ 제보·즐겨찾기 탭
- **즐겨찾기 목록**: 저장 시점 스냅샷(localStorage `cleanloo_favs_v1`), 현재 기준 위치에서 거리 재계산, 길찾기·빼기.
- **새 깨끗한 화장실 제보**: 이름(필수)·위치 힌트·청결 별점(1~5)·**현장 체크리스트**(변기·세면대 청결, 잠금장치·조명 정상, 손씻기 용품, 비데, 기저귀교환대, 장애인칸, 24시간 개방, 비상벨 — Swayne et al. 2023·Kuhlmann et al. 2025 항목 적용)·한줄평 → 현재 지역 중심 좌표에 저장, 목록에 `내 제보` 배지로 표시. 내가 제보한 화장실 목록·삭제.
- **백업**: JSON 내보내기(`cleanloo-backup-YYYYMMDD.json`) / 불러오기(형식 검증·오류 안내) / 전체 초기화(2단계 확인).
- localStorage 키: `cleanloo_favs_v1`, `cleanloo_reviews_v1`, `cleanloo_user_toilets_v1`, `cleanloo_senior_v1`, `cleanloo_ads_v1`.

### ④ 가이드·근거 탭
- **AdSense 배너 슬롯 1곳**(탭 상단): 기본은 깔끔한 안내 데모 배너, 외부 스크립트 로드 0.
- 사용 방법 4단계, 데이터 출처(공공데이터포털 **15012892** 전국공중화장실표준데이터, OpenStreetMap Overpass API `amenity=toilets`, 내장 정선 DB와 초기 시드 별점 고지)
- **참고 오픈소스 5곳**(링크·역할·태그):
  - `yuneunmi814-cmyk/oh-my-toilet` — 전국 표준데이터+OSM 병합, 시니어 큰 글씨, 카카오맵
  - `mineco-de/Loocator` — MIT, PWA, 휠체어·기저귀교환대 필터, 청결 투표·카르마
  - `public-convenience-ltd/toiletmap` — MIT, 영국 14,000+ 공공데이터, 스폰서 지원 모델
  - `woheller69/lavatories` — GPLv3, Overpass API 현재 위치 조회
  - `Gantal01/Toilet-finder` — 무료·휠체어 필터, 리뷰·수정 제안
- **논문 4편**(링크·적용 내용):
  - Swayne et al. (2023) `PMC10343041` — 공간 DB+현장 평가+사용자 경험 삼각검증 → 제보 체크리스트·시설 배지
  - Kuhlmann et al. (2025) `10.1016/j.healthplace.2025.103584` — UNICEF 청결도 단계·기능성(물내림·잠금·손잡이·조명) → 청결 별점·잠금·조명 항목
  - Bichard & Ramster (2012) `10.1680/muen.12.00017` — 공공 오픈데이터 화장실 지도와 시니어·의료적 니즈 접근성 → 큰 글씨 모드·개방시간·장애인칸 우선
  - Bihade et al. (2025) `10.55041/ijsrem53603` — 위치 기반 청결도·접근성 평가 앱 → 주변 검색·랭킹·리뷰 흐름
- **해외 사업체 비교 표**: Flush(미국, CES 2024, 카페·식당 유료 화장실 중개 최대 $10, 피해 방지 평점제) / Good2Go(미국, $7M 투자 후 터치리스·QR 유료 운영 → 경제성 한계로 도어락 기술로 피벗) / Looques(영국, £1~£3 선결제 후 15분 QR 입장, 호스트 80% 정산·플랫폼 20% 수수료, 3점 미만 재검수) / **CleanLoo(한국형 무료 랭킹 + 애드센스·주변 제휴·위생템 파트너스)**
- 무료 지도(OSM Overpass + 카카오·네이버 링크)와 광고·제휴 수익 모델·신뢰 원칙

### ⑤ 📢 광고·수익 설정 (가이드 탭 하단, `#ads-settings`)
- 입력: **AdSense 게시자 ID**(`ca-pub-` + 숫자 16자리 검증), **광고 슬롯 ID**(숫자 6~12자리), **제휴 링크 URL**(http/https 검증). `설정 저장` / `광고 설정 초기화`.
- 저장 규칙: `localStorage.cleanloo_ads_v1`. 형식이 틀리면 문제와 고칠 방법을 `#ads-status`에 표시하고 저장하지 않음.
- 활성화: **유효한 게시자 ID+슬롯 ID가 저장됐을 때만** `#adsense-slot`이 `<ins class="adsbygoogle" data-ad-client data-ad-slot>`로 바뀌고 AdSense 스크립트(`pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=...`)를 그때 불러옵니다. 기본·초기화 상태에서는 외부 광고 요청이 전혀 없습니다.
- 제휴 URL 저장 시 목록의 `제휴·광고` 카드 CTA가 그 링크(`target="_blank" rel="noopener sponsored"`)로 바뀝니다.
- 광고는 순위·별점에 관여하지 않으며 모든 광고에 라벨 표기.

---

## 2. 디자인·품질
- `work/design-skills/DESIGN_GUIDE.md` 준수: 클린 블루/민트(`#0284C7` / `#0D9488` / `#F8FAFC`), **라이트 모드 고정**(`color-scheme: light`, 다크 미디어쿼리 없음), 터치 타깃 44px 이상, 가로 넘침 0(320~1440), `prefers-reduced-motion` 대체, 포커스 링, 랜드마크·`aria-*`·탭 키보드 이동(←/→/Home/End).
- 모바일 390px: 1열 카드 + **하단 고정 탭 바**(58px + safe-area). 1024px+: **상단 탭** + 최대 **2열** 그리드.
- 폰트: 시스템 한글 폰트 스택(Pretendard → Apple SD Gothic Neo → Noto Sans KR → Malgun Gothic).
- `impeccable detect --json`: `index.html` **0건**, `intro.html` **0건**, 프로젝트 폴더 **0건** (`assets/test/detect-*.json`).

## 3. 파일 구조
```
projects/clean-toilet-rank/
  src/head.html      # <head> + 전체 CSS (라이트 고정, 반응형, 시니어 모드)
  src/body.html      # 4개 탭 패널 + 상·하단 탭 바 + 광고·수익 설정 폼 + 가이드 정적 콘텐츠
  src/data.js        # 내장 정선 DB (지역 4곳·화장실 44곳)
  src/app.js         # 상태·localStorage·필터/정렬·리뷰·제보·지도 SVG·Overpass·광고 설정
  build.py           # index.html + PC 단독 HTML + --deploy
  make-icons.py      # PWA 아이콘 생성 (192/512/maskable)
  manifest.json  sw.js  icons/  intro.html  README.md
  assets/intro/      # 소개 페이지용 앱 화면 10장
  assets/live/       # 라이브 검수 스크린샷 (live-desktop-1440, live-mobile-390, live-intro-1440 등)
  assets/test/       # impeccable detect 결과
```

## 4. 빌드·배포
```bash
cd /workspace/projects/clean-toilet-rank
python3 make-icons.py      # 아이콘 재생성(필요 시)
python3 build.py --deploy  # index.html·단독 HTML·배포 저장소 복사
```

## 5. 검수 기록 (2026-12-27)
- **로컬 Playwright: 210/210 통과** — 기본(프리셋 4·카드 10·스폰서 3번째 카드 뒤·필터 6·정렬 2), 리뷰 저장/새로고침 유지, 즐겨찾기, 제보 추가/삭제, JSON 내보내기/불러오기/오류 처리/초기화, 지도 핀·반경·요약 카드, 가이드 링크(오픈소스 5·논문 4), 광고 설정(검증 오류·저장·AdSense `ins`/스크립트 활성화·제휴 `rel=sponsored`·초기화·기본 외부 요청 0), 시니어 모드, 5개 해상도×4탭 넘침 0, 터치 타깃 44px, Geolocation+Overpass 성공(mock)·실패 DB 폴백·위치 거부 폴백, 키보드 탭 이동.
- **소개 페이지 Playwright: 74/74 통과** — h1 1개·1440/390 모두 2줄, 섹션 8개 이상, 이미지 10장 로드·alt, 오픈소스 5·논문 4 외부 링크, 앵커, CTA→앱 이동, FAQ, 6개 해상도 넘침 0·터치 타깃, 콘솔 에러 0, 404 0, 외부 요청 0.
- **PC 단독 HTML(`file://`): 37/37 통과** — manifest·SW 없음, 아이콘 data URI, 카드·필터·리뷰·즐겨찾기·제보·내보내기·지도·가이드·광고 검증·시니어, 외부 요청 0.
- **앱 허브: 32/32 통과** — 카드·아이콘 200, DOM 재집계 전체 58·유틸/게임 29와 칩·lead·og 일치, 유틸 필터 29개, 1440/390/320 넘침 0, sitemap 95개 URL·중복 0.
- **라이브 Playwright(GitHub Pages): 51/51 통과** — 앱(로드·탭·필터·리뷰/즐겨찾기/제보·새로고침 유지·지도·가이드·광고 검증·기본 외부 요청 0), 실제 Geolocation(서울 명동)+Overpass API 실시간 **53곳** 조회 성공, 모바일 390 4탭, 소개 페이지 이미지·링크·CTA, 허브 카드.
- **`impeccable detect` 0건** — `index.html`, `intro.html`, 프로젝트 폴더 (`assets/test/detect-*.json`).
- 스크린샷: `assets/live/live-desktop-1440.png`, `assets/live/live-mobile-390.png`, `assets/live/live-intro-1440.png` (+ `live-map-1440`, `live-guide-1440`, `live-mobile-map-390`, `live-mobile-report-390`, `live-mobile-guide-390`, `live-mobile-geo-390`, `live-hub-card-1440`), 소개용 `assets/intro/shot-*.png` 10장
- sw 캐시: `clean-toilet-rank-v1`
- 커밋: `006b461` (v1.0 최초 배포: 앱·소개·허브 카드·sitemap·검수 로그), `56e0454` (소개 h1 2줄 조정·라이브 스크린샷·검수 기록), 최종 README·라이브 스크린샷 갱신 커밋은 `git log` 참고

## 6. 알려진 한계
- 청결 별점·평가 수는 공식 실측이 아닌 **초기 시드(예시)** 값이며 화면에 그렇게 표시합니다. 사용자 리뷰·별점은 이 기기에만 저장됩니다(서버 없음).
- 실시간 검색은 OpenStreetMap Overpass API 공개 서버를 쓰므로 일시적으로 느리거나 막힐 수 있고, 이때 내장 정선 DB로 자동 폴백합니다.
- AdSense는 게시자 ID를 저장했을 때만 스크립트를 불러오며, 실제 광고 게재·수익 지급은 Google AdSense 계정 승인 뒤에 시작됩니다.
