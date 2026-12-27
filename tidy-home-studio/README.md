# 집안 정리·수납 체크 스튜디오 (Tidy Home Studio) v1.0

> GitHub Pages 배포: `c347241` → (최종 갱신 커밋) · 검수 로컬 136/136 · 소개 21/21 · 단독 HTML 24/24 · 허브 14/14 · 라이브 50/50 · impeccable 0건

집안 6개 공간의 정리·청소 주기를 체크하고, 15분 퀵 정리 타이머와 '버릴까 말까' 3초 판정기, 한 글자로 찾는 수납 위치 장부를 한곳에 담은 **「집안 정리·수납 체크 스튜디오 (Tidy Home Studio)」** — 외부 라이브러리 0의 단일 `index.html` + PWA. **피클 미니앱에는 등록하지 않음.**

- 앱: https://hakmin0509.github.io/tidy-home-studio/
- 소개: https://hakmin0509.github.io/tidy-home-studio/intro.html (실제 앱 스크린샷 8장)
- PC용 단독 HTML: `/workspace/downloads/집안_정리_수납_체크_스튜디오.html` (`file://`에서 열림 · manifest 링크·canonical 제거 · 서비스워커 등록 블록 제거 · apple-touch-icon 192px data URI 인라인 · `standalone-file` 메타 · `./`·`./intro.html` 링크는 라이브 주소로 치환)
- 앱 모음 허브: https://hakmin0509.github.io/apps/ — **유틸/게임** 카테고리에 카드 추가(`data-tidy-home-studio="1"`, 아이콘 `apps/icons/tidy-home-studio.png`) · 커밋 직전 DOM 재집계: **전체 51 · 건강/운동 11 · 학습/코칭 6 · 유틸/게임 28 · 사업 6** · `sitemap.xml`에 앱·소개 URL 등록
- 프로젝트 작업 폴더: `/workspace/projects/tidy-home-studio/` · 배포 저장소 폴더: `/workspace/hakmin0509.github.io-repo/tidy-home-studio/`

## 디자인

- **라이트 모드 고정** — `color-scheme: light`만 선언하고 `@media (prefers-color-scheme: dark)` 규칙은 앱·소개·단독 HTML 어디에도 없음(테스트 S03·D01·I03·I22).
- **시각 톤** — 따뜻한 주거 정리 라이트 톤: 배경 `#F7F8FA`, 카드 `#FFFFFF`, 프레시 세이지 그린 `#059669`(게이지·활성 탭·포커스) + 웜 앰버 `#D97706`(오늘 할 일·미션·나눔 배지). 채운 주 행동 버튼은 흰 글씨 대비 4.5:1을 넘기도록 `#047857`을 씀(테스트 B92·I18).
- **모바일 1열 우선** — 320~1023px은 완전 1열 + 하단 탭 바(정리 체크·비우기·수납 찾기·가이드, 52px + safe-area), 1024px+는 상단 탭 + 최대 2열(체크리스트 2열, 비우기·수납 찾기·가이드 2열). 1440/1024/768/390/320px × 4탭 가로 넘침 0(테스트 C01·F23·I20), 터치 타깃 44px 이상(C02·I21).
- **타입·접근성** — 본문 16px, 제목 `clamp()` + `text-wrap: balance`, 숫자 `tabular-nums`, 모든 입력 `<label>` 연결, `role=tablist` 탭(좌우 방향키·Home·End), `<dialog>` 모달(Esc 닫기·바깥 클릭 닫기), `aria-live` 상태·토스트, 포커스 링 3px, 텍스트 대비 WCAG AA 통과(B92·I18), 12px 미만 글자 0(B93·I19).
- **모션** — UI 전환은 160ms `cubic-bezier(.23,1,.32,1)`·누름 `scale(.97)`, 게이지·타이머 막대만 220~260ms. `prefers-reduced-motion`에서는 누름 변형과 전환만 제거. 자동 스크롤·펄스 도트·깜빡이는 커서 없음.
- **PWA** — `manifest.json`(id `/tidy-home-studio/`, standalone, `#F7F8FA`), `sw.js`(캐시 `tidy-home-studio-v1`, 같은 출처만 네트워크 우선·오프라인 폴백), 아이콘 `icon-192.png`·`icon-512.png`·`icon-maskable-512.png`·`icon.svg`(세이지 바탕에 흰 집 + 앰버 체크 배지), 상단 `앱 설치` 버튼(`beforeinstallprompt` → 설치 프롬프트, 없으면 브라우저 메뉴 안내 토스트).
- **`impeccable detect --json` 0건** — `index.html` 0 · `intro.html` 0 · 단독 HTML 0 · 허브 0 (`assets/test/detect-*.json`).

## 핵심 기능 4가지

### 1. 공간별 정리·청소 주기 체크 (정리 체크 탭)
- **구역 6종** — 거실 · 주방 · 욕실 · 침실/옷장 · 베란다/창고 · 현관. 기본 체크리스트 **36개**(공간마다 6개, `homebase`·`TidyWeb` 구조 참고). 예: 싱크대·개수대 청소(매일), 냉장고 유통기한 지난 음식 정리(매주), 샤워 커튼·욕조 곰팡이 확인(2주마다), 세탁기 통 세척(매월), 옷장 안 옷 정리(분기), 겨울·여름 옷 교체(반기).
- **주기 8단계** — 매일(1) · 3일마다 · 매주 · 2주마다 · 매월 · 분기 · 반기 · 1년. 체크하면 `last`(마지막 완료일)가 기록되고 다음 예정일 = `last + 주기`가 자동으로 잡힘. 체크를 풀면 직전 완료일로 되돌아감(`prev`).
- **주기 필터 4종** — 전체 · 오늘 할 일(예정일이 오늘 또는 기록 없음) · 밀린 일(예정일이 지남, "N일 밀림" 붉은 배지) · 완료됨(오늘 완료). 공간 칩 7개(전체 공간 + 6곳)와 조합 가능하고, 완료율 게이지를 눌러도 같은 공간 필터가 토글됨.
- **공간별 완료율 게이지** — 공간마다 "최신 유지 항목 / 전체 항목"을 %와 막대(`width:%`)로 표시. 체크할 때마다 다시 계산(B16·B17: 거실 1개 체크 → 17%).
- **항목 추가·수정·삭제** — 추가(이름·공간·주기, 같은 공간 같은 이름 중복 거부), 수정 다이얼로그(`<dialog>`), 삭제 확인 다이얼로그. 지운 기본 항목은 "기본 항목 불러오기"로 복구. 빈 이름·중복은 입력칸 옆 오류 문구로 안내(B23~B33·B90·B91).
- **자동 저장·JSON 내보내기/복원** — `localStorage` 키 `tidy.items.v1`에 바뀔 때마다 저장. 내보내기 파일 `tidy-home-studio-backup-YYYYMMDD-HHmm.json`에는 `{app:'tidy-home-studio', version, exportedAt, items, places, reviews, sessions}`. 잘못된 JSON·다른 앱 JSON은 오류 안내 후 기존 데이터 유지(B81~B89).

### 2. 15분 퀵 정리 타이머 & '버릴까 말까' 3초 판정기 (비우기 탭)
- **5·10·15분 퀵 정리 타이머** — 큰 카운트다운(`05:00`~`15:00`, tabular-nums), 시작/일시정지/이어서 시작/완료/처음으로 되돌리기. 진행 막대는 `scaleX()` 220ms linear. 완료하면 세션을 기록해 "오늘 N회 · 누적 N회 · N분"을 갱신(자동 종료는 설정 시간, 수동 완료는 경과 분 반올림의 최소 1분).
- **오늘의 미니 미션 12종** — 5분 6개 · 15분 6개 (예: "현관 신발 3켤레만 정리하기", "냉장고 유통기한 지난 소스 3개 버리기", "냉장고 한 칸 통째로 비우고 닦기", "욕실 선반 전체 비우고 물때 닦기"). 날짜+분으로 정해지는 오늘의 미션을 보여 주고, "다른 미션 보기"로 즉시 바꿈.
- **버릴까 말까 3초 판정기** (`Neatenize`·정리수납 원리) — 물건 이름 + 질문 3개(① 최근 1년 안에 썼나? ② 집에 비슷한 대체품이 있나? ③ 당장 고장·유통기한 지났나?)에 예/아니오로 답하면 자동 분류:

| 결과 | 조건 |
|---|---|
| **폐기** | ③ 예 (고장·유통기한 지남) |
| **당근 나눔** | ③ 아니오이고, ① 아니오·② 예(1년 안에 안 썼고 대체품 있음) 또는 ① 예·② 예(썼지만 중복) |
| **보관** | ① 예·② 아니오·③ 아니오 |
| **보류 박스 (2주 후 재판정)** | ① 아니오·② 아니오·③ 아니오 (재판정 날짜 = 오늘 + 14일) |

- 결과 카드에 판정·이유·다음 행동(폐기는 폐기물 구분, 나눔은 당근마켓 나눔 올리기, 보관은 수납 찾기 탭에 위치 기록, 보류 박스는 2주 뒤 날짜)이 나오고, **비운 물건(폐기+나눔) 누적 수**와 **보류 박스 수**를 센다. 판정 기록은 `tidy.reviews.v1`에 최신순으로 쌓이고 기록별 삭제가 된다(B46~B61: 네 가지 결과와 ①예②예 → 나눔까지 5가지 조합 확인).

### 3. 우리 집 수납 위치 장부 (수납 찾기 탭)
- **계층형 위치 기록** — `방 → 수납장/선반 → 물건 이름 + 메모/태그`. 예: `안방 → 붙박이장 위 → 여권·등기권리증`. 방·수납장 입력에는 기존 값과 기본 목록을 `datalist`로 제안.
- **실시간 통합 검색** — 입력할 때마다(`input`) 방·수납장·물건·메모를 합친 글자에서 찾음. 한 글자('여' → 3건)도, 두 단어('안방 서랍' → 1건)도 찾고, 검색 결과는 `방 › 수납장` 경로와 함께 나오며 맞는 글자를 `<mark>`로 표시(B64~B69).
- **추가·수정·삭제·예시** — 예시 위치 7개를 처음에 넣어 두고, 모두 지우면 "예시 위치 7개 불러오기"가 나타남. 모바일에서는 검색 결과 카드가 검색창 바로 아래에 오도록 순서를 바꿈(데스크톱은 왼쪽 추가 양식 · 오른쪽 목록).
- **저장** — `tidy.places.v1`. 체크 탭과 같은 JSON 백업으로 함께 내보내고 복원(B70~B80).

### 4. 정리수납 논문·오픈소스 가이드 (가이드·근거 탭)
- **오픈소스 3곳** — `riadh-mnasri/homebase`(방→구역→물건 계층, 경로 표시 전체 검색, Overdue·Never done·Due today·Up to date), `annalbenson/TidyWeb`(All·Overdue·Due today·Upcoming 필터, lastDone·완료 횟수, 모바일 하단 탭 바, 5분 퀵 과제), `sdcervi/Neatenize`(물건 종류별 콘마리식 체크리스트, 카테고리 완료 체크, 접기·펼치기, 인쇄용, 375px 반응형). 각각 "이 앱에서는" 어디에 반영했는지 적음.
- **논문 3편** — 정경자·신호상 (2024) 한국주거학회논문집 35(5), 025–034 `doi:10.6107/JKHA.2024.35.5.025` (SH 정리수납 서비스 50가구, 서비스 전·직후·2주 후 설문, 2주 뒤에도 다수 가구 유지) / Lee et al. (2022) Soc Psychol Personal Sci 14(4), 381–394, `PMC11925691`, `doi:10.1177/19485506221099428` (영·미·캐나다 성인 3,066명, 실제 청소·모의 청소가 스트레스 반응 완화) / Shiue (2015) Environ Sci Pollut Res 22(24), 20312–20315, `doi:10.1007/s11356-015-5643-8`, PMID 26503003 (일본 종합사회조사 5,003명, 덜 청소할수록 나쁜 건강 RRR 1.52·불행감 1.47, 둘 다 안 하면 2.61·2.72, 단면 조사라 관련성).
- **2주 유지 관리 팁 7개** — 보류 박스 2주 재판정, 밀린 일은 하나씩, 한 공간에 박스 하나, 새 물건은 자리부터, 검색할 다른 이름 메모, 2주 날짜 적어 두기, 항목은 집에 맞게 고치기.
- **데이터·개인정보** — 서버 전송 없음, 외부 라이브러리·폰트 0, 브라우저 저장소를 지우면 사라짐 안내, 오프라인 사용 안내.

## 파일 구성

```
projects/tidy-home-studio/
  build.py                     src 3조각 → index.html, 단독 HTML 생성, --deploy 시 배포 폴더 복사
  src/part1_head.html          <head>·CSS 토큰·전체 스타일
  src/part2_body.html          상단 바·4개 탭 패널·하단 탭 바·다이얼로그
  src/part3_js.html            데이터·상태 계산·타이머·판정·검색·백업·탭·설치·SW 등록
  index.html                   빌드 결과(단일 파일 앱)
  intro.html                   소개 페이지(실제 앱 스크린샷 8장)
  manifest.json  sw.js         PWA (캐시 tidy-home-studio-v1)
  icons/                       icon-192.png · icon-512.png · icon-maskable-512.png · icon.svg · make_icons.py
  assets/intro/                소개용 스크린샷 14장(1440 8장 · 390 모바일 6장)
  assets/live/                 라이브 검증 스크린샷(live-desktop-1440 · live-mobile-390 · live-intro-1440 등)과 live-test.log
  assets/test/                 전수 테스트 스크립트·로그·detect 결과·백업 샘플
  README.md
downloads/집안_정리_수납_체크_스튜디오.html   PC용 단독 HTML (file://)
```

## 검수 요약

| 구분 | 결과 | 스크립트·로그 |
|---|---|---|
| 로컬 기능·반응형·접근성 (Playwright) | **136 / 136 PASS** | `assets/test/tmp-tidy-local-test.py` · `local-test.log` |
| 소개 페이지 (Playwright) | **21 / 21 PASS** | `assets/test/tmp-tidy-intro-test.py` · `intro-test.log` |
| PC 단독 HTML `file://` (Playwright) | **24 / 24 PASS** | `assets/test/tmp-tidy-standalone-test.py` · `standalone-test.log` |
| 앱 모음 허브 (Playwright, 로컬) | **14 / 14 PASS** (허브 전체 51 · 유틸/게임 28) | `assets/test/tmp-tidy-hub-test.py` · `hub-test.log` |
| GitHub Pages 라이브 (HTTP·SW·Playwright) | **50 / 50 PASS** | `assets/test/tmp-tidy-live-test.py` · `assets/live/live-test.log` |
| `impeccable detect --json` | **0건** (index · intro · 단독 HTML · 허브) | `assets/test/detect-*.json` |

- 로컬 테스트가 확인한 것: 구역 6종·기본 36항목, 필터 4종(전체·오늘·밀린 일·완료됨)·공간 필터 조합, 체크/해제 시 `last`·완료율(17%)·게이지 막대 갱신, 새로고침 유지, 항목 추가·중복 거부·수정·삭제·기본 복구, 밀린 일(3일 밀림) 계산·정렬·체크 해제 복원, 5·10·15분 타이머 시작/일시정지/이어서/완료/초기화·미션 12종·미션 바꾸기, 판정 4결과 5조합·재판정 날짜(+14일)·카운터·기록 삭제·새로고침 유지, 수납 위치 추가·수정·삭제·한 글자/두 단어 검색·하이라이트·새로고침 유지, JSON 내보내기·복원·깨진 JSON/다른 앱 JSON 오류 처리, 대비 WCAG AA·12px 미만 0, 1440/1024/768/390/320 넘침 0, 터치 타깃 44px, 다크 설정에서도 라이트, 탭 방향키·Esc, 콘솔 에러 0.
- 라이브 테스트가 확인한 것: 앱·소개·매니페스트·SW·아이콘·소개 스크린샷 HTTP 200, 라이브=저장소 파일 일치, SW `tidy-home-studio-v1` active·제어, 라이브 Playwright로 체크·타이머·판정·검색·백업 동작, 허브 카드·카운트, 라이브 스크린샷 3장(`assets/live/live-desktop-1440.png`, `live-mobile-390.png`, `live-intro-1440.png`).

## 재현 명령

```bash
# 빌드 (+ 배포 폴더 복사)
cd /workspace/projects/tidy-home-studio && python3 build.py --deploy

# 로컬 테스트 (셋 다)
cd assets/test
export LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu
python3 tmp-tidy-local-test.py && python3 tmp-tidy-intro-test.py && python3 tmp-tidy-standalone-test.py

# 허브 카드 갱신 + DOM 재집계 + sitemap
python3 tmp-tidy-hub-update.py && python3 tmp-tidy-hub-test.py

# impeccable detect
SKILL=/workspace/work/design-skills/impeccable/plugin/skills/impeccable/scripts/impeccable
$SKILL detect --json /workspace/projects/tidy-home-studio/index.html
$SKILL detect --json /workspace/projects/tidy-home-studio/intro.html
$SKILL detect --json "/workspace/downloads/집안_정리_수납_체크_스튜디오.html"
$SKILL detect --json /workspace/hakmin0509.github.io-repo/apps/index.html

# 라이브 검증
python3 tmp-tidy-live-test.py
```
