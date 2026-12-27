# 🎒 학생 오답·공부 원인 분석 10프레임 (Study Root 10)

시험에서 반복되는 오답의 원인을 **10가지 분석 틀**로 정리하고, 이번 주에 해 볼 공부 한 가지를 정하는 학생·코칭용 PWA입니다.

- 앱: https://hakmin0509.github.io/study-root-10/
- 소개: https://hakmin0509.github.io/study-root-10/intro.html
- PC 단독 HTML: `/workspace/downloads/학생_오답_원인_분석_10프레임.html` (`file://` 동작, manifest·SW 제거)
- 허브: https://hakmin0509.github.io/apps/ (`학습/코칭` 카테고리)

## 핵심 기능

1. **분석 시작 탭**
   - 학생 고민 프리셋 4종: ① 시험 시간 부족·뒤 문제 찍기 ② 아는 문제 실수·조건 놓침 ③ 집중력 붕괴·스마트폰 딴짓 ④ 다음 시험·수능 전 리스크 점검(사전 부검)
   - 시점 선택(이미 끝난 시험 vs 다가오는 시험·계획), 과목·시험명·고민 메모
   - 개인정보 가림 토글: 학생 이름 → `[학생]`, 학교명 → `[학교]`, 전화번호·이메일 → `[연락처]` (입력값·저장·리포트·복사·AI 질문 전체 적용)
   - 사전 부검을 지난 시험 시점에 고르면 안내 배지 표시
2. **학생 맞춤 10가지 원인 분석 틀** — 각 틀마다 전용 입력 폼
   - ① 왜? 5번 묻기 ② 공부 방해 4요소(피시본 4M) ③ 오답 파레토 80:20 ④ 8단계 오답 처방전(8D 학생판) ⑤ 이번 주 PDCA 루프 ⑥ 한 장 오답 리포트(A3) ⑦ 실수 위험도 점수(FMEA RPN) ⑧ 성적 하락 연결고리(FTA AND/OR 트리) ⑨ 시험 전날~당일 타임라인 ⑩ 시험 전 사전 부검
3. **오답 리포트 탭**
   - Canvas 오답 파레토 차트(막대=잃은 점수, 선=누적 비중) + 실수 위험도 `빈도×배점 충격×발견 난이도` 자동 계산(200 이상 ‘매우 높음’)
   - 한 줄 진단·이번 주 먼저 할 일이 담긴 A4 한 장 리포트, 인쇄(`@media print`, 실제 PDF 1페이지)·복사
   - `localStorage` 날짜·과목별 기록 저장/업데이트/불러오기/삭제, JSON 백업·복원(깨진 파일 안전 처리)
4. **AI 질문 탭** — 선택한 틀·메모·계산 결과로 `“내 탓하지 말고 공부 구조 고쳐줘”`가 들어간 학생용 AI 프롬프트 생성, 원클릭 복사
5. **틀 가이드 탭** — 10가지 틀을 비유·예시·추천 상황으로 설명하는 모바일 대응 표

## 디자인·PWA

- 라이트 모드 고정(`color-scheme: light`, 다크 모드 규칙 없음), `#F7F8FA` 배경 · `#FFFFFF` 카드 · 코칭 블루 `#2563EB` + 민트 `#10B981`
- 320~767px 모바일 완전 1열 + 하단 탭 바, 1024px+ 상단 탭 + 최대 2열, 전 해상도 가로 넘침 0, 터치 타깃 ≥44px
- 외부 라이브러리·외부 폰트 0, `manifest.json`, `sw.js`(오프라인 앱 셸), 아이콘 3종(PNG 192/512/maskable)+SVG, 상단 `📲 앱 설치` 버튼
- `impeccable detect`: `index.html` 0건 · `intro.html` 0건 · 단독 HTML 0건

## 파일

```
projects/study-root-10/
  index.html · intro.html · manifest.json · sw.js
  icons/ (icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png, make_icons.py)
  src/ (part1_head.html, part2_body.html, part3_js.html) — build.py가 index.html로 조립
  build.py — index.html·PC 단독 HTML 빌드, --deploy로 Pages 저장소 복사
  tools/update_hub.py — apps/index.html·sitemap.xml에 멱등 반영 + DOM 재집계
  tests/ (test_local.py, test_hub.py)
  assets/intro/ (actual app screenshots)
  assets/live/ (live-desktop-1440.png, live-mobile-390.png, live-intro-1440.png)
  assets/test/ (test logs, detect JSON)
downloads/학생_오답_원인_분석_10프레임.html
hakmin0509.github.io-repo/study-root-10/
```

## 재빌드·검수

```bash
cd projects/study-root-10 && python3 build.py --deploy

LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu \
  python3 projects/study-root-10/tests/test_local.py

LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu \
  python3 projects/study-root-10/tests/test_hub.py
```

## 검수 결과

- 로컬 전수 테스트: **291/291 통과** (`assets/test/local-test.log`)
  - 프리셋 4종, 틀 10종 전환·입력 유지, 파레토·RPN 계산, Canvas 렌더, 사전 부검 안내 배지, 개인정보 가림, AI 질문 복사, 기록 저장/새로고침 유지/불러오기/삭제, JSON 백업·복원·오류 처리, A4 PDF 1페이지, SW active·오프라인, 1440/1024/768/390/320 넘침 0·터치 44px, 소개 페이지, PC 단독 HTML
- `impeccable detect`: index 0 · intro 0 · standalone 0 (`assets/test/detect-*.json`)
- 허브 테스트: **30/30 통과** (`assets/test/hub-test.log`) — DOM article.app 재집계와 칩·리드·og·sitemap 일치
- 라이브 검증: **59/59 통과** (`assets/test/live-test.log`)
  - `https://hakmin0509.github.io/study-root-10/`·`intro.html`·manifest·sw·아이콘 HTTP 200
  - 라이브 앱: 프리셋·10개 틀·파레토 Canvas·RPN 280/560·개인정보 가림·AI 질문 복사·기록 저장/새로고침/불러오기/삭제·SW active·콘솔 에러 0
  - 라이브 허브: 칩=DOM 재집계(당시 전체 53·학습/코칭 7), Study Root 카드 노출·아이콘 로드
- 라이브 스크린샷 (`assets/live/`): `live-desktop-1440.png`, `live-mobile-390.png`, `live-intro-1440.png` + `live-report-1440.png`, `live-hub-card-1440.png`, `live-intro-390.png`
- 배포 커밋: 앱·소개 `af7efee`, 허브·sitemap `31ebfcc`
