# PR 코치 (PR Coach)

한·영(kg / lbs) 겸용 운동 PR(개인 최고 기록) 웹앱입니다. 서버가 없고, 단일 HTML 파일로 브라우저에서 바로 열립니다.

- **오늘 기록**: 스쿼트·벤치프레스·데드리프트·오버헤드프레스·바벨로우·풀업 + 커스텀 종목. 무게·횟수·RPE(6~10)를 넣으면 이중 보정 e1RM, PR 여부(최고 중량·e1RM·볼륨), 다음 목표(+2.5 kg / +5 lbs 또는 +1회)를 바로 계산합니다. 세트를 기록하면 휴식 타이머가 자동으로 시작합니다.
- **휴식 타이머**: 60초(대사) / 90초(근비대) / 150초(스트렝스) 프리셋, 일시정지·건너뛰기, Web Audio 비프음과 진동.
- **PR 보드**: 종목별 최고 중량·최고 e1RM·최고 볼륨, 3대 운동(SBD) 합계 게이지와 등급(참고 구간), 샘플 데이터 불러오기/초기화.
- **1RM · 원판 계산기**: Brzycki / Epley / 보정값 비교, RM 1~12 훈련 중량표, 바벨 원판 로더(한국 20 kg 바벨 + 20/15/10/5/2.5/1.25 kg ↔ 미국 45 lb 바벨 + 45/35/25/10/5/2.5 lb).
- **PR 인증 카드**: 1080 × 1350(4:5) Canvas 카드(`오운완 PR 달성!` / `NEW PR UNLOCKED`)를 PNG로 저장하거나 Web Share로 공유.
- **과학 근거**: 앱 안 '과학 근거' 모달에 논문 3편의 제목·출처·요약을 한국어/영어로 정리했습니다.

## 과학 근거

1. Mayhew JL et al. (1995), J Sports Med Phys Fitness 35(2):108–113, PMID 7500624 + Wood TM et al. (1999), Med Sci Sports Exerc 31(5 Suppl) / Meas Phys Educ Exerc Sci 6(2):67–94 (2002)
   → 1회는 실제 무게, 2~10회는 Brzycki, 11회 이상은 Epley 공식.
2. Singer A, Wolf M, … Schoenfeld BJ et al. (2024), Front Sports Act Living 6:1429789, PMC11349676, PMID 39205815
   → 세트 간 휴식 60초 초과가 근비대에 약간 유리, 90초 이후 이득 평탄화 → 90 / 150 / 60초 프리셋.
3. Mcleod JC, Currier BS, Lowisz CV, Phillips SM (2023), J Sport Health Sci 13(1):47–60, PMC10818109, PMID 37385345
   → 볼륨·부하·빈도·운동 순서가 근력 향상에 영향 → 점진적 과부하와 SBD PR 추적.

## 쓰는 법

1. https://hakmin0509.github.io/pr-coach/ 를 엽니다. 피클 미니앱으로도 등록되어 있습니다.
2. 오른쪽 위 `🇺🇸 English · lbs` 버튼으로 UI·단위·원판 세트가 한 번에 바뀝니다.
3. 기록이 없을 때는 PR 보드의 `샘플 데이터 불러오기`로 예시 기록을 넣어 볼 수 있습니다.
4. 모든 기록은 이 브라우저의 `localStorage`에만 저장됩니다 (`prcoach.sets.v1`, `prcoach.custom.v1`, `prcoach.settings.v1`, `prcoach.preset.v1`).

## 파일

- `index.html`: 앱 전체 (HTML + CSS + JS 한 파일, 외부 의존성 없음)
- `tests/test_local.py`: 로컬 Playwright 테스트 (1440×900, 390×844 라이트/다크, 320×640)
- `screenshots/`: 로컬 검증 스크린샷
