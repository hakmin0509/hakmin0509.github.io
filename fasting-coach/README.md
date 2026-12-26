# OMAD · 단식 코치 (Fasting Coach) v1.0

구독료 0원 간헐적 단식·OMAD 코치 PWA. 단일 `index.html`(CSS·JS 내장) + `manifest.json` + `sw.js` + 아이콘 + `intro.html` 소개 페이지.

- 앱: https://hakmin0509.github.io/fasting-coach/
- 소개: https://hakmin0509.github.io/fasting-coach/intro.html
- 피클 미니앱 탭 아이콘: ⏳

## 기능

1. **실시간 원형 타이머 & 5단계 몸 상태**
   - 프로토콜: 12:12 · 16:8 · 18:6 · 20:4 · 23:1 (OMAD) · 직접 설정(1~72h)
   - SVG 진행 링(`tabular-nums`), 남은 시간 카운트다운 → 완료 후 단식 경과 카운트업 + 식사 창 자동 전환 타이머
   - "아까부터 시작했어요"(1·2·4·8·12·16·18·20시간 전 칩 / 직접 시각)로 시작 시간 수정
   - 5단계: 0~4h 혈당 소화 → 4~12h 혈당·인슐린 안정 → 12~16h 지방 연소 시작 → 16~18h 케토시스 가속 → 18h+ 자가포식 ON
   - 생체리듬 배지(낮 시간대 식사 창 권장 / 저녁이면 이른 시간 권장)
   - 30초 맞춤 플랜: 목표(체중 감량·대사·혈당·집중력·자가포식) × 식사 시간(낮·저녁) → 16:8·18:6·20:4·23:1 OMAD 추천 + 단백질 목표(체중 × 1.2g)
2. **야식·간식 참기 SOS**: 60초 호흡 카운트(4초 들이마심 / 6초 내쉼) + 물 250ml 권유 + 응원 문구 + "방금 참았어요!" 기록 → 오늘 참은 횟수 · 연속 성공일 · 28일 히트맵
3. **기록**: 물(목표 2,000ml, +250/+500/−250ml) · 한 끼 단백질(1.2g/kg 목표, 스코어 0~100%, 체크, 메모, 룰 기반 즉시 피드백 또는 Gemini 무료 키 있을 때 AI 피드백) · 체중(목표 비교, SVG 라인 그래프)
4. **단식 인증 카드**: 1080×1350 PNG (단식 시간·도달 단계·연속 성공일·총 완료·날짜·앱 주소) 생성, 저장(다운로드)·공유(Web Share API/문구 복사)
5. **음성 안내(TTS)**: 시작·완료·단계 진입·SOS 응원, ON/OFF
6. **한국어 / English** 상단 1탭 전환 (모든 문구·카드·피드백)
7. **논문 근거 탭 + 의료 면책 고지**
   - Bensalem et al. 2025, *J Physiol*, PMID 40345145 (자가포식 흐름)
   - Chang et al. 2024, *iScience* 27(2):109000, PMC10865403 (체중·복부둘레·공복혈당·HbA1c 메타분석)
   - *BioScience Trends* 2023, PMID 37722875 (생체리듬 맞춘 식사와 자가포식)
8. **개인정보 처리 안내 / 의료 면책 고지**: 설정 탭과 소개 페이지에 명시. 모든 기록은 기기 내 localStorage에만 저장. Gemini 키를 넣은 경우에만 "AI 피드백 받기"를 누를 때 식단 메모가 Google Gemini API로 직접 전송.

## 파일

- `index.html` — 앱 본체 (단일 파일, 외부 라이브러리 0)
- `manifest.json`, `sw.js`, `icons/icon-192.png`, `icons/icon-512.png` — PWA (`/fasting-coach/` 스코프, 네트워크 우선)
- `intro.html` — 공식 소개·홍보 페이지 (실제 앱 스크린샷 `assets/intro/*.png` 사용)
- `assets/intro/share-card.png` — 인증 카드 예시(실제 앱 캔버스 출력 그대로)

## 검수

- `work/fasting-coach/tests/test_local.py` — 로컬 Playwright 120개 체크 (온보딩·프로토콜·타이머·시작시각 수정·SOS·물/단백질/체중/히트맵·한영 전환·다크·320/390/1440 넘침·대비·PWA installability 오류 0)
- `work/fasting-coach/tests/test_live.py` — 라이브(GitHub Pages) 스모크
- `work/fasting-coach/tests/test_intro_local.py` — intro.html 검수 28개 체크
- `impeccable detect projects/fasting-coach/index.html` → 0건, `intro.html` → 0건
- 스크린샷: `work/fasting-coach/screenshots/`

## 배포

`hakmin0509.github.io-repo/fasting-coach/`에 동일 파일 복사 후 커밋·푸시. `downloads/OMAD_단식_코치.html`은 `index.html`과 같은 단일 파일 사본.
