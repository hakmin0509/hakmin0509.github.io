# 제로키친 (ZeroKitchen)

> **10초 마감 폐기 기록 · 버린 식재료비 계산** — 동네 백반집·반찬가게·빵집·소형 카페 사장님을 위한 무하드웨어 "한국판 위노우" PWA
> **v1.1** — 📷 카메라 AI 자동 인식 + 🎙️ 음성 자동 기록(무료) + 🔍 사진·음성 교차 확인 + 리마인더(.ics) + 한 달 절약 리포트

- 라이브: https://hakmin0509.github.io/zero-kitchen/
- 소개 페이지: https://hakmin0509.github.io/zero-kitchen/intro.html
- 서버·서버비 **0원**. 기록은 브라우저 `localStorage`에만 저장되고, 오프라인에서도 동작합니다(PWA).
- 외부 API 키는 **선택**: 카메라 AI(Gemini)만 무료 키가 필요하고, 음성·수동 기록·분석·발주·리마인더는 키 없이 동작합니다.

---

## 무엇을 하는 앱인가요

| 탭 | 내용 |
|---|---|
| **10초 기록** | 업종 프리셋 4종(백반·한식 / 반찬가게 / 빵집·베이커리 / 카페·디저트), 폐기 사유 1탭 선택(조리과다·유통기한·고객잔반·손질로스), 대표 메뉴 큰 버튼(최소 48px)으로 수량 즉시 기록, 직접 입력, 메뉴·원가·기준 준비량 편집. 상단에 **📷 사진으로 자동 기록** · **🎙️ 말로 자동 기록** 바로가기 |
| **분석·리포트** | **한 달 절약 리포트**(이번 달 버린 원가·가장 많이 버린 메뉴·요일 패턴·목표 절감액, .txt 저장·인쇄/PDF), 이번 주/이번 달 버린 돈, 폐기 TOP 3 품목, 사유별 비중, 요일별(월~일) 폐기 패턴, "이번 달 그대로면 1년 손실", 20/35/50% 절감 목표 시뮬레이터(위노우 3~8% 벤치마크 비교), CSV 내보내기, JSON 백업·복원 |
| **내일 발주** | 최근 14일 기록으로 **지수평활(α=0.3) × 요일 계수 + 뉴스벤더 임계비율** 기반 추천 준비량·줄일 양·예상 절약액·1줄 근거 |
| **근거·설정** | 상호명·원가율·월 식재료비, **카메라 AI Gemini 키(선택)**, **알림·리마인더**(마감 기록/아침 발주 확인 시각, Notification 권한, **.ics 캘린더 반복 알림**), 예시 데이터 다시 불러오기/지우기, 알고리즘 계산식, 학술·기관 근거, GitHub 오픈소스 목록 |

- 첫 방문 시 14일 **예시 데이터**가 자동으로 채워져 차트와 발주 추천을 바로 볼 수 있습니다. `예시 데이터` 배지가 표시되며, **첫 실제 기록을 남기는 순간 예시 데이터는 자동으로 지워지고 실측 기록으로 교체**됩니다.
- **정직 고지**: 사진 AI는 **직접 넣은 무료 Gemini API 키**가 있어야 동작하고, 저울이 없어 정확한 그램(g)이 아니라 **인분·개 단위의 대략적인 양**을 추정합니다. **Bluetooth 저울·POS 연동은 아직 없습니다.** 브라우저 알림은 앱/탭이 열려 있을 때만 울리고, 진짜 백그라운드 푸시와 클라우드 동기화는 나중에 서버를 붙일 때 지원합니다.

## 자동 기록 (v1.1)

### 📷 카메라 AI 자동 인식 (Photo → Waste Log)
- 사진을 찍거나(`capture="environment"`) 갤러리에서 고르면, 클라이언트에서 **최대 1024px JPEG**로 줄여 Google Gemini Vision API로 보냅니다.
- 모델 체인: `gemini-3.5-flash-lite` → `gemini-3.5-flash` → `gemini-2.5-flash` → `gemini-2.0-flash`. 앞 모델이 404·429·503(또는 모델 종료 400)을 내면 다음 모델로 자동 재시도합니다.
- 응답은 strict JSON(`items[]`: name, menu_match, qty, confidence, reason, note + summary)이며, 현재 가게 메뉴 목록과 맞춰 메뉴·수량·사유를 제안합니다. 메뉴에 없는 이름은 `메뉴에서 고르세요`로 남습니다.
- **Review & Confirm**: 인식 결과는 편집 가능한 행(메뉴·수량·사유·체크)으로만 보여 주고, 사용자가 확인을 눌러야만 기록됩니다.
- **키 없이 체험**: `🧪 예시 사진으로 인식 체험`(데모, 실제 AI 아님 — 명시)으로 흐름을 그대로 볼 수 있습니다.
- **키 보관**: Gemini 키는 `localStorage['zerokitchen_gemini_key']`에만 저장되고, 제로키친 서버(없음)와 JSON 백업 파일에는 들어가지 않습니다.

### 🎙️ 음성 자동 기록 (Voice → Waste Log, 무료·키 없음)
- 브라우저 내장 Web Speech API(`SpeechRecognition || webkitSpeechRecognition`, `lang='ko-KR'`)로 말하면 끝나고 자동 분석됩니다. `not-allowed`·`no-speech`·`audio-capture`·`network` 오류는 한국어 안내로 처리합니다.
- 순수 JS 파서(`parseVoice(text, items)`)가 다중 품목·한국어 수사(하나/한·둘/두·셋/세·넷/네·다섯…·일/이/삼…, `반`·`절반`, `1.5`, `두 개 반`)·사유 동의어(남음/버림/잔반 → 고객잔반, 과다/오버/많이 함 → 조리과다, 유통/기한/상함 → 유통기한, 손질/껍질/자투리 → 손질로스)를 해석하고, 메뉴 이름을 정확/부분 일치로 찾습니다. 메뉴에 없는 이름은 목록에서 골라 기록합니다.
- 마이크가 없어도 **직접 말하거나 입력해서 테스트** 칸에 문장을 쓰면 같은 파서가 동작합니다.

### 🔍 사진 + 음성 교차 확인
- 카메라 AI 결과 화면에서 말(또는 입력)로 한 번 더 확인하면, 같은 메뉴끼리 비교해
  - 같으면 `일치`(녹색), 수량·사유가 다르면 **`사진 2 vs 음성 3`**(호박색)으로 표시하고 **음성 값을 기본**으로 씁니다(말한 개수가 저울 없는 사진 추정보다 정확). 한 번에 `사진 값 사용` / `말한 값 사용`을 고르거나 직접 수정할 수 있습니다.
  - 한쪽만 찾은 항목은 `사진만` / `음성만`으로 남습니다.
- 확인 화면의 기본 버튼은 **`✅ 전체 맞음 · 한 번에 저장 (N건)`**으로, 마감 확인을 한 번에 끝냅니다.

### ⏰ 알림 · 리마인더 (0원)
- 설정에서 마감 기록 알림 시각(기본 22:00)과 아침 발주 확인 시각(기본 08:00)을 정합니다.
- **`.ics` 캘린더 반복 알림 받기**: 두 개의 매일 반복(`RRULE:FREQ=DAILY`) + `VALARM` 이벤트가 든 RFC 5545 `.ics` 파일을 내려받아 휴대폰 캘린더에 넣으면 0원으로 확실한 알림을 받습니다.
- 브라우저 알림(Notification) 권한 요청도 제공하지만, **앱/탭이 열려 있을 때만** 울립니다(30초 간격 체크, 같은 날 중복 발송 방지). 진짜 백그라운드 푸시는 서버를 붙일 때 지원합니다.

### ☁️ 저장 어댑터 (ZeroKitchenStore)
- 모든 저장은 `ZeroKitchenStore` 어댑터(`driver: 'localStorage'`)를 거칩니다. 현재는 `localStorage['zerokitchen_v1']` 한 곳에만 저장합니다.
- 나중에 서버를 붙일 때는 `ZeroKitchenStore.attachCloud({ push, pull })`로 어댑터를 끼우면 됩니다. 지금은 `cloud`가 비어 있어 `pushCloud()`가 `{ok:false, reason:'cloud-not-configured'}`로 정직하게 답합니다. **서버·클라우드 동기화는 아직 없습니다.**

## 파일 구조

```
zero-kitchen/
├── index.html            # 메인 PWA (4탭 + 카메라/음성/키 모달)
├── intro.html            # 식당 사장님 눈높이 1페이지 소개 (근거는 접힘)
├── app.css               # 60-30-10 팔레트 디자인 (라이트 모드)
├── app.js                # 앱 로직 + 순수 JS 알고리즘 + 음성 파서 + Gemini 호출 + 저장 어댑터 (외부 의존성 0)
├── sw.js                 # 오프라인 캐시 서비스워커 (zero-kitchen-v2, 네트워크 우선)
├── manifest.webmanifest  # PWA 매니페스트
├── icon.svg / icon-192.png / icon-512.png
└── README.md
```

단독 실행용 PC 파일: `downloads/제로키친_ZeroKitchen.html` (CSS·JS 인라인, `file://`에서 바로 열림).

## 알고리즘 (순수 JavaScript 구현, 외부 라이브러리 없음)

1. **단순 지수평활 (SES)** — `S_t = α·x_t + (1−α)·S_{t−1}`, `α = 0.3` (최근 14일 일별 폐기량)
2. **요일 계수** — `w_d = (n_d·raw_d + 1)/(n_d + 1)`, `raw_d = 요일 d 평균 ÷ 전체 평균` (표본이 적을수록 1로 수축, k=1). 내일 예측 `ŵ = S × w_내일`
3. **뉴스벤더 임계비율** — `CR = C_u/(C_u+C_o) = 1 − 원가율`, `z = Φ⁻¹(CR)` (Scarf의 규칙; 원가율 40% → CR 0.60 → z ≈ 0.253)
4. **추천 준비량** — `Q* = B − max(0, ŵ − z·σ)`, `σ = √mean(e_t²)` (B: 기존 기준 준비량, e_t: 1보 예측오차, 단위 step으로 내림)
5. **예상 절약액** — `(B − Q*) × 단위 원가`
6. **폐기율·연 손실** — `폐기율 = 이번 달 폐기 원가 ÷ 월 식재료비`, `연 손실 = 이번 달 폐기액 × 12`

## 검증된 학술·기관 근거 (2026-12-29 원문 확인)

1. **Hanson, C., & Mitchell, P. (2017). _The Business Case for Reducing Food Loss and Waste_. Champions 12.3 (WRI·WRAP).**
   17개국 700여 개 기업, 약 1,200개 사업장 분석 → 99%가 투자 대비 이익, **중앙값 편익/비용 14:1 (ROI 약 1,300%)**. 영국 가정 폐기물 5년간 21% 감축(투자 1£당 250£).
   https://champions123.org/publication/business-case-reducing-food-loss-and-waste
2. **Clowes, A., Hanson, C., & Swannell, R. (2019). _The Business Case for Reducing Food Loss and Waste: Restaurants_. Champions 12.3.**
   12개국 식당 **114곳** → 3년 평균 **편익/비용 7:1**, 12개월 만에 주방 음식물 폐기량 **평균 26% 감축**(3년 58%), COGS의 **2%포인트 이상** 절감, 1년 내 투자 회수 76%·2년 내 89%, 모든 사업장 투자 $20,000 미만.
   https://champions123.org/publication/business-case-reducing-food-loss-and-waste-restaurants
3. **Eriksson, M., Malefors, C., Callewaert, P. G., Hartikainen, H., Pietiläinen, O., & Strid, I. (2019). What gets measured gets managed – Or does it? Connection between food waste quantification and food waste reduction in the hospitality sector. _Resources, Conservation & Recycling: X_, 4, 100021.**
   유럽 호텔·식당·구내식당 **735곳** 분석 → **61%가 폐기 감소**. 자동화 기록 도구가 더 많은 데이터를 남기고 감소폭도 약간 더 컸음.
   https://doi.org/10.1016/j.rcrx.2019.100021
4. **Leverenz, D., Hafner, G., Moussawel, S., Kranert, M., Goossens, Y., & Schmidt, T. G. (2020). Reducing food waste in hotel kitchens based on self-reported data. _Industrial Marketing Management_, 93, 617–627.**
   독일 호텔 주방 4곳, 12개월 셀프 기록 → 조식 뷔페 잔반 **평균 64.3% 감소**, 주방당 **연 약 9,000유로 절감**.
   https://doi.org/10.1016/j.indmarman.2020.08.008
5. **de Visser-Amundson, A. (2020). A multi-stakeholder partnership to fight food waste in the hospitality industry: a contribution to the United Nations Sustainable Development Goals 12 and 17. _Journal of Sustainable Tourism_, 30(10), 2448–2475.**
   네덜란드 Food Waste Challenge 참여 식당 **172곳** → 행동 개입 후 폐기량 **평균 21% 감소**.
   https://doi.org/10.1080/09669582.2020.1849232
6. **Sakaguchi, L., Pak, N., & Potts, M. D. (2018). Tackling the issue of food waste in restaurants: Options for measurement method, reduction and behavioral change. _Journal of Cleaner Production_, 180, 430–436.**
   버클리 식당 29곳 설문 → **34%는 폐기량을 측정하지 않았고**, 정확한 중량 계량은 약 **7%**(주로 체인)뿐.
   https://doi.org/10.1016/j.jclepro.2017.12.136
7. **Gallego, G., & Moon, I. (1993). The Distribution Free Newsboy Problem: Review and Extensions. _Journal of the Operational Research Society_, 44(8), 825–834.**
   평균·분산만 알아도 최적 발주량이 **Q\* = μ + zσ, z = Φ⁻¹(Cu/(Cu+Co))** (Scarf의 규칙)임을 증명·확장.
   https://doi.org/10.1057/jors.1993.141
8. **Gardner, E. S. Jr. (1985). Exponential smoothing: The state of the art. _Journal of Forecasting_, 4(1), 1–28.**
   지수평활법 표준 리뷰. 단순 지수평활·Holt–Winters·평활상수 지침.
   https://doi.org/10.1002/for.3980040103
9. **위노우(Winnow) 벤치마크** — The Caterer(2021-02-18), Waste360(2024-04-25): 40개국 1,300개 주방 → 폐기량 **평균 50% 감소**, 식재료 구매비 **3~8% 절감**.
   https://www.thecaterer.com/products--equipment/waste-not-want-not-technology ·
   https://www.waste360.com/food-waste/winnow-s-ai-technology-in-food-waste-prevention-reduction-and-rescue

## 참고한 GitHub 오픈소스 (별 수 2026-12-29 GitHub API 확인)

| 저장소 | 별 | 라이선스 | 참고한 부분 |
|---|---:|---|---|
| [Nixtla/statsforecast](https://github.com/Nixtla/statsforecast) | 5,059 | Apache-2.0 | 지수평활(ETS) 모델 패밀리 구현·검증 방식 |
| [awslabs/gluonts](https://github.com/awslabs/gluonts) | 5,278 | Apache-2.0 | 지수평활 베이스라인, 예측 불확실성(표준편차) 처리 |
| [oroojlooy/newsvendor](https://github.com/oroojlooy/newsvendor) | 27 | BSD-3-Clause | 임계비율 → z → 최적 발주량 Q* 흐름 |
| [nchandra/ExponentialSmoothing](https://github.com/nchandra/ExponentialSmoothing) | 35 | 없음 | Holt–Winters 개념만 참고 (코드 미사용) |

위 저장소들의 코드는 복사하지 않았고, 공개된 수식만 순수 JavaScript로 직접 구현했습니다.

## 개인정보·한계

- 모든 기록은 브라우저 `localStorage` 키 `zerokitchen_v1`에만 저장됩니다(리마인더 발송 기록은 `zerokitchen_remind_fired`, Gemini 키는 `zerokitchen_gemini_key`). 서버 전송·계정·추적 없음.
- **Gemini API 키**: 선택 사항. 이 브라우저 localStorage에만 저장되고 JSON 백업에 포함되지 않으며, 사진 인식 때만 Google Gemini API로 전송됩니다.
- **사진**: 인식 버튼을 누를 때만 Google Gemini API로 전송되며 제로키친이 저장하지 않습니다.
- **음성**: 브라우저 내장 Web Speech API를 쓰며, 브라우저에 따라 음성이 브라우저 제조사 서버로 전달될 수 있습니다. 제로키친은 녹음을 저장하지 않습니다.
- 브라우저 데이터를 지우면 기록도 사라지므로 JSON 백업을 제공합니다.
- 예시 데이터 수치는 실제 가게 성과가 아니며, 인용한 해외 연구 결과도 동네 가게에 그대로 보장되지 않습니다.
- **아직 없는 것**: Bluetooth 저울 연동, POS 연동, 서버/클라우드 동기화, 진짜 백그라운드 푸시. 사진 AI는 인분·개 단위의 대략적 추정입니다.

## 변경 이력

- **v1.1** (2026-12-31) — 카메라 AI(Gemini 3.5 Flash-Lite 우선 폴백 체인)·음성 자동 기록(Web Speech API + 한국어 파서)·사진/음성 교차 확인·리마인더(.ics·Notification)·한 달 절약 리포트·ZeroKitchenStore 저장 어댑터·SW `zero-kitchen-v2`(네트워크 우선)
- **v1.0** (2026-12-29) — 최초 공개: 10초 기록·분석·내일 발주·오프라인 PWA
