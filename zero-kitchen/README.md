# 제로키친 (ZeroKitchen)

> **10초 마감 폐기 기록 · 버린 식재료비 계산** — 동네 백반집·반찬가게·빵집·소형 카페 사장님을 위한 무하드웨어 "한국판 위노우" PWA

- 라이브: https://hakmin0509.github.io/zero-kitchen/
- 소개 페이지: https://hakmin0509.github.io/zero-kitchen/intro.html
- 외부 API 키·서버비 **0원**. 모든 기록은 브라우저 `localStorage`에만 저장되고, 오프라인에서도 동작합니다(PWA).

---

## 무엇을 하는 앱인가요

| 탭 | 내용 |
|---|---|
| **10초 기록** | 업종 프리셋 4종(백반·한식 / 반찬가게 / 빵집·베이커리 / 카페·디저트), 폐기 사유 1탭 선택(조리과다·유통기한·고객잔반·손질로스), 대표 메뉴 큰 버튼(최소 48px)으로 수량 즉시 기록, 직접 입력, 메뉴·원가·기준 준비량 편집 |
| **분석·리포트** | 이번 주/이번 달 버린 돈, 폐기 TOP 3 품목, 사유별 비중, 요일별(월~일) 폐기 패턴, "이번 달 그대로면 1년 손실", 20/35/50% 절감 목표 시뮬레이터(위노우 3~8% 벤치마크 비교), CSV 내보내기, JSON 백업·복원 |
| **내일 발주** | 최근 14일 기록으로 **지수평활(α=0.3) × 요일 계수 + 뉴스벤더 임계비율** 기반 추천 준비량·줄일 양·예상 절약액·1줄 근거 |
| **근거·설정** | 상호명·원가율·월 식재료비 설정, 예시 데이터 다시 불러오기/지우기, 알고리즘 계산식, 학술·기관 근거, GitHub 오픈소스 목록 |

- 첫 방문 시 14일 **예시 데이터**가 자동으로 채워져 차트와 발주 추천을 바로 볼 수 있습니다. `예시 데이터` 배지가 표시되며, **첫 실제 기록을 남기는 순간 예시 데이터는 자동으로 지워지고 실측 기록으로 교체**됩니다.
- **정직 고지**: 사진 AI 인식·저울 연동 기능은 없습니다. 손으로 누르는 수동 기록 도구입니다.

## 파일 구조

```
zero-kitchen/
├── index.html            # 메인 PWA (4탭)
├── intro.html            # 식당 사장님 눈높이 1페이지 소개 (근거는 접힘)
├── app.css               # 60-30-10 팔레트 디자인
├── app.js                # 앱 로직 + 순수 JS 알고리즘 (외부 의존성 0)
├── sw.js                 # 오프라인 캐시 서비스워커
├── manifest.webmanifest  # PWA 매니페스트
├── icon.svg / icon-192.png / icon-512.png
└── README.md
```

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

- 모든 데이터는 브라우저 `localStorage` 키 `zerokitchen_v1`에만 저장됩니다. 서버 전송·계정·추적 없음.
- 브라우저 데이터를 지우면 기록도 사라지므로 JSON 백업을 제공합니다.
- 예시 데이터 수치는 실제 가게 성과가 아니며, 인용한 해외 연구 결과도 동네 가게에 그대로 보장되지 않습니다.
