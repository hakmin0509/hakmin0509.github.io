/* ===== K-티 수출 스튜디오 — 01. UI 문구(한/영/일) + 플랫폼·형태 데이터 ===== */

var STR = {
  ko: {
    brand: 'K-티 수출 스튜디오',
    brandSub: 'K-TEA GLOBAL STUDIO',
    tagline: '프리미엄 K-티 & 제로 한방·건강 음료 역직구·B2B 수출 스튜디오',
    tab_calc: '마진 계산기',
    tab_catalog: '수출 카탈로그',
    tab_check: '통관·라벨',
    tab_papers: '학술·근거',
    calc_kicker: 'REVERSE-SELL MARGIN CALCULATOR',
    calc_title: '아마존·쇼피·큐텐 역직구 마진 & 부피무게 배송비',
    calc_sub: '채널과 제품 형태를 고르고 숫자만 넣으면 개당 순이익·마진율·손익분기 판매가(BEP)를 바로 계산합니다.',
    lbl_platform: '판매 채널',
    lbl_form: '제품 형태',
    lbl_wholesale: '도매가 ({cur}/개)',
    lbl_price: '목표 판매가 ({cur})',
    lbl_fee: '플랫폼 수수료 (%)',
    lbl_roas: '광고 ROAS (매출 ÷ 광고비)',
    lbl_ship: '배송 방식',
    lbl_airrate: '항공 단가 (원/kg)',
    lbl_searate: '해상 단가 (원/kg)',
    lbl_qty: '월 예상 판매량 (개)',
    ship_air: '항공',
    ship_sea: '해상',
    ship_air_hint: '7~12일',
    ship_sea_hint: '30~45일',
    rate_note_fx: '적용 환율 1 {code} = ₩{rate} · 수수료·환율은 기본 참고값이니 실제 계약 조건으로 바꿔 보세요.',
    rate_note_krw: '원화(KRW) 직접 입력 — 환율 변환 없음.',
    res_label: '개당 결과',
    res_profit: '개당 순이익',
    res_margin: '마진율',
    res_bep: '손익분기 판매가 (BEP)',
    res_month: '월 예상 순이익',
    res_roi: '투자수익률(ROI)',
    res_sale: '판매가',
    res_fee: '플랫폼 수수료',
    res_ship: '배송비',
    res_ad: '광고비',
    res_whole: '도매가',
    res_profit_row: '순이익',
    res_bep_hint: '이 가격 아래로 팔면 손해입니다.',
    res_bep_na: '수수료율 + 1/ROAS가 100%를 넘어 흑자가 구조적으로 불가능한 구조입니다.',
    res_ship_note: '청구무게 {cw}kg · 부피무게 {vw}kg · 실물 {aw}kg · 박스 {l}×{w}×{h}cm ÷ 6000',
    per_unit: '/개',
    per_month: '/월',
    verdict_strong: '강력 추천 · 마진 25% 이상',
    verdict_good: '양호 · 마진 15% 이상',
    verdict_thin: '박리다매 · 마진 5% 이상',
    verdict_bad: '재검토 · 마진 5% 미만',
    verdict_loss: '손실 · 팔수록 손해',
    cmp_title: '제품 형태별 항공 배송비 비교 — 액상 대비 스틱·티백 절감액',
    cmp_sub: '실제 무게와 부피무게(가로×세로×높이÷6000) 중 큰 값에 항공 단가를 적용한 1건 기준 비교입니다.',
    cmp_unit: '1건 항공비',
    cmp_serving: '1잔(서빙)당',
    cmp_weight: '청구무게',
    cmp_servings: '{n}서빙',
    cmp_current: '선택됨',
    cmp_save: '액상 1,200g 대비 {pct}% 절감 · 건당 ₩{amt}',
    cmp_save_serving: '1잔당 ₩{amt} 절감',
    cmp_lead: '스틱·티백은 물을 빼고 농축했기 때문에 같은 한 잔을 훨씬 가벼운 박스로 보냅니다.',
    cmp_using: '항공 단가 ₩{rate}/kg + 기본료 ₩2,000 기준 · 해상은 ₩{sea}/kg + ₩1,000',
    formula: '순이익 = 판매가 − 수수료 − 배송비 − 광고비 − 도매가 · BEP = (도매가 + 배송비) ÷ (1 − 수수료율 − 1/ROAS)',
    cat_kicker: '6 K-TEA & ZERO DRINK CATALOG',
    cat_title: '6대 K-티 & 제로 음료 수출 카탈로그',
    cat_sub: '품목을 누르면 영문·일문 세일즈 포인트, 국내 농가·제조사 무재고 위탁 제안 문자, 해외 카페·바이어 피치 메일을 원클릭으로 복사할 수 있습니다.',
    cat_open: '카피·제안서 보기',
    cat_points_ko: '국문 세일즈 포인트',
    cat_points_en: 'English sales points',
    cat_points_ja: '日本語セールスポイント',
    cat_farm_title: '국내 농가·제조사 무재고 위탁 제안 문자',
    cat_pitch_en_title: '해외 카페·바이어 피치 메일 (English)',
    cat_pitch_ja_title: '海外カフェ・バイヤー向けピッチメール (日本語)',
    cat_terms: '무재고 위탁 기본 조건 — 초도 50박스 · 판매된 만큼만 월말 정산 · 포장·라벨·수출 서류 당사 제작 · 잔여 재고 반품 가능',
    cat_form: '추천 형태',
    cat_use_calc: '이 품목으로 마진 계산 →',
    cat_close: '닫기',
    copy: '복사',
    copy_done: '복사됨 ✓',
    copy_fail: '복사 실패 — 길게 눌러 선택해 복사하세요',
    chk_kicker: 'IMPORT & LABELING CHECKLIST',
    chk_title: '국가별 식품 통관·라벨링 체크리스트',
    chk_sub: '미국·일본·동남아 필수 체크를 하나씩 눌러 확인하세요. 체크 상태는 이 브라우저에 저장됩니다.',
    chk_progress: '{done} / {total} 완료',
    chk_reset: '체크 초기화',
    chk_us: '미국 · FDA / FBA',
    chk_us_sub: '시설등록·FSVP·영양성분표',
    chk_jp: '일본 · 후생노동성',
    chk_jp_sub: '식품위생법·잔류농약·식품표시',
    chk_sea: '동남아 · 쇼피',
    chk_sea_sub: '할랄·무알코올·방습 포장',
    chk_common: '공통 서류·계약',
    chk_common_sub: 'HS코드·원산지증명·COA',
    chk_disclaimer: '※ 수입·통관 규정은 수시로 바뀝니다. 최종 확인은 수입자·현지 통관사·식품 수출 지원 기관에 문의하세요.',
    ev_kicker: 'EVIDENCE & OPEN SOURCE',
    ev_title: '학술 근거 5편 & 참고 오픈소스 4종',
    ev_sub: '이 스튜디오의 카피·계산·체크리스트는 아래 임상 연구와 공개 도구를 참고했습니다.',
    ev_papers: '학술 논문 5편',
    ev_oss: '참고 오픈소스 4종',
    ev_doi: 'DOI 열기',
    ev_takeaway: '핵심 포인트',
    ev_use: '참고한 점',
    ev_note: '※ 계산 수치는 입력값 기반 참고용이며 통관·세무·법률 자문이 아닙니다. 실제 판매·계약 전 전문가 확인을 권장합니다.',
    foot: 'K-Tea Global Studio · 계산·체크 데이터는 이 기기에만 저장됩니다.',
    lang_aria: '언어 선택'
  },
  en: {
    brand: 'K-Tea Global Studio',
    brandSub: 'K-TEA GLOBAL STUDIO',
    tagline: 'Reverse-sell & B2B export studio for premium Korean tea and zero herbal drinks',
    tab_calc: 'Margin Calculator',
    tab_catalog: 'Export Catalog',
    tab_check: 'Import & Label',
    tab_papers: 'Research',
    calc_kicker: 'REVERSE-SELL MARGIN CALCULATOR',
    calc_title: 'Amazon · Shopee · Qoo10 margin & volumetric shipping calculator',
    calc_sub: 'Pick a channel and a pack format, enter your numbers, and get unit net profit, margin and break-even price instantly.',
    lbl_platform: 'Sales channel',
    lbl_form: 'Pack format',
    lbl_wholesale: 'Wholesale cost ({cur}/unit)',
    lbl_price: 'Target sale price ({cur})',
    lbl_fee: 'Platform fee (%)',
    lbl_roas: 'Ad ROAS (revenue ÷ ad spend)',
    lbl_ship: 'Shipping mode',
    lbl_airrate: 'Air rate (KRW/kg)',
    lbl_searate: 'Sea rate (KRW/kg)',
    lbl_qty: 'Est. monthly units',
    ship_air: 'Air',
    ship_sea: 'Sea',
    ship_air_hint: '7–12 days',
    ship_sea_hint: '30–45 days',
    rate_note_fx: 'FX 1 {code} = ₩{rate} · Fees and FX are editable defaults — replace them with your real contract terms.',
    rate_note_krw: 'Entered directly in KRW — no FX conversion.',
    res_label: 'Per unit',
    res_profit: 'Net profit / unit',
    res_margin: 'Margin',
    res_bep: 'Break-even price (BEP)',
    res_month: 'Est. monthly profit',
    res_roi: 'Return on cost (ROI)',
    res_sale: 'Sale price',
    res_fee: 'Platform fee',
    res_ship: 'Shipping',
    res_ad: 'Ad spend',
    res_whole: 'Wholesale cost',
    res_profit_row: 'Net profit',
    res_bep_hint: 'Below this price you lose money.',
    res_bep_na: 'Fee rate + 1/ROAS exceeds 100% — no price can be profitable with this structure.',
    res_ship_note: 'Billable {cw} kg · volumetric {vw} kg · actual {aw} kg · box {l}×{w}×{h} cm ÷ 6000',
    per_unit: '/unit',
    per_month: '/mo',
    verdict_strong: 'Strong — margin 25%+',
    verdict_good: 'Healthy — margin 15%+',
    verdict_thin: 'Thin — margin 5%+',
    verdict_bad: 'Rework — margin under 5%',
    verdict_loss: 'Loss — every sale loses money',
    cmp_title: 'Air freight by pack format — stick & tea bag savings vs liquid',
    cmp_sub: 'One shipment, chargeable weight = the larger of actual weight and volumetric weight (L×W×H ÷ 6000), at the air rate.',
    cmp_unit: 'Air cost / shipment',
    cmp_serving: 'Per serving',
    cmp_weight: 'Chargeable',
    cmp_servings: '{n} servings',
    cmp_current: 'Selected',
    cmp_save: '{pct}% less than 1,200 g liquid · ₩{amt} saved per unit',
    cmp_save_serving: '₩{amt} saved per serving',
    cmp_lead: 'Sticks and tea bags are concentrated without water, so the same cup ships in a far lighter box.',
    cmp_using: 'Air ₩{rate}/kg + ₩2,000 handling · sea ₩{sea}/kg + ₩1,000',
    formula: 'Net profit = price − fee − shipping − ad spend − wholesale · BEP = (wholesale + shipping) ÷ (1 − fee rate − 1/ROAS)',
    cat_kicker: '6 K-TEA & ZERO DRINK CATALOG',
    cat_title: '6 K-Tea & Zero Drink export catalog',
    cat_sub: 'Tap a product for English/Japanese sales points, a Korean farm zero-inventory consignment message, and ready-to-send buyer pitch emails — one-click copy.',
    cat_open: 'View copy & pitches',
    cat_points_ko: 'Korean sales points',
    cat_points_en: 'English sales points',
    cat_points_ja: '日本語セールスポイント',
    cat_farm_title: 'Korean farm / maker — zero-inventory consignment message',
    cat_pitch_en_title: 'Overseas cafe & buyer pitch email (English)',
    cat_pitch_ja_title: '海外カフェ・バイヤー向けピッチメール (日本語)',
    cat_terms: 'Consignment basics — 50 boxes to start · monthly settlement on units sold · we design packaging, labels and export papers · unsold stock returnable',
    cat_form: 'Suggested format',
    cat_use_calc: 'Run margin for this product →',
    cat_close: 'Close',
    copy: 'Copy',
    copy_done: 'Copied ✓',
    copy_fail: 'Copy failed — long-press to select and copy',
    chk_kicker: 'IMPORT & LABELING CHECKLIST',
    chk_title: 'Country-by-country food import & labeling checklist',
    chk_sub: 'Tick off the US, Japan and Southeast Asia essentials. Your ticks are saved in this browser.',
    chk_progress: '{done} / {total} done',
    chk_reset: 'Reset checks',
    chk_us: 'United States · FDA / FBA',
    chk_us_sub: 'Facility registration · FSVP · Nutrition Facts',
    chk_jp: 'Japan · MHLW',
    chk_jp_sub: 'Food Sanitation Act · residues · labeling',
    chk_sea: 'Southeast Asia · Shopee',
    chk_sea_sub: 'Halal · alcohol-free · moisture-proof packs',
    chk_common: 'Shared documents & contracts',
    chk_common_sub: 'HS code · CO · COA',
    chk_disclaimer: '※ Import rules change often. Confirm the final details with your importer, local customs broker or food export support agency.',
    ev_kicker: 'EVIDENCE & OPEN SOURCE',
    ev_title: '5 peer-reviewed papers & 4 open-source references',
    ev_sub: 'Our copy, calculator and checklist draw on the clinical research and open tools below.',
    ev_papers: 'Peer-reviewed papers (5)',
    ev_oss: 'Open-source references (4)',
    ev_doi: 'Open DOI',
    ev_takeaway: 'Why it matters',
    ev_use: 'What we referenced',
    ev_note: '※ Figures are estimates based on the numbers you enter — not customs, tax or legal advice. Confirm with a professional before selling or signing.',
    foot: 'K-Tea Global Studio · Calculations and checklist stay on this device.',
    lang_aria: 'Choose language'
  },
  ja: {
    brand: 'K-ティー輸出スタジオ',
    brandSub: 'K-TEA GLOBAL STUDIO',
    tagline: 'プレミアムK-ティー＆ゼロ漢方・健康飲料の逆輸入・B2B輸出スタジオ',
    tab_calc: '利益計算',
    tab_catalog: '輸出カタログ',
    tab_check: '通関・ラベル',
    tab_papers: '学術・出典',
    calc_kicker: 'REVERSE-SELL MARGIN CALCULATOR',
    calc_title: 'Amazon・Shopee・Qoo10 逆輸入の利益＆容積重量送料計算',
    calc_sub: '販路と形態を選び数字を入れるだけ。1個あたりの純利益・利益率・損益分岐価格（BEP）をすぐに計算します。',
    lbl_platform: '販売チャネル',
    lbl_form: '商品形態',
    lbl_wholesale: '仕入原価（{cur}/個）',
    lbl_price: '目標販売価格（{cur}）',
    lbl_fee: 'プラットフォーム手数料（%）',
    lbl_roas: '広告ROAS（売上 ÷ 広告費）',
    lbl_ship: '配送方法',
    lbl_airrate: '航空単価（ウォン/kg）',
    lbl_searate: '海上単価（ウォン/kg）',
    lbl_qty: '月間想定販売数（個）',
    ship_air: '航空',
    ship_sea: '海上',
    ship_air_hint: '7〜12日',
    ship_sea_hint: '30〜45日',
    rate_note_fx: '適用為替 1 {code} = ₩{rate} · 手数料・為替は初期値です。実際の契約条件に書き換えてください。',
    rate_note_krw: 'ウォン（KRW）直接入力 — 為替換算なし。',
    res_label: '1個あたり',
    res_profit: '1個あたり純利益',
    res_margin: '利益率',
    res_bep: '損益分岐価格（BEP）',
    res_month: '月間想定利益',
    res_roi: '投資収益率（ROI）',
    res_sale: '販売価格',
    res_fee: 'プラットフォーム手数料',
    res_ship: '送料',
    res_ad: '広告費',
    res_whole: '仕入原価',
    res_profit_row: '純利益',
    res_bep_hint: 'この価格を下回ると赤字です。',
    res_bep_na: '手数料率＋1/ROASが100%を超えており、黒字化が構造的に不可能です。',
    res_ship_note: '請求重量 {cw}kg · 容積重量 {vw}kg · 実重量 {aw}kg · 箱 {l}×{w}×{h}cm ÷ 6000',
    per_unit: '/個',
    per_month: '/月',
    verdict_strong: '強く推奨 · 利益率25%以上',
    verdict_good: '良好 · 利益率15%以上',
    verdict_thin: '薄利多売 · 利益率5%以上',
    verdict_bad: '再検討 · 利益率5%未満',
    verdict_loss: '赤字 · 売るほど損',
    cmp_title: '形態別の航空送料比較 — 液体パウチに対するスティック・ティーバッグの節約額',
    cmp_sub: '1梱包あたり、実重量と容積重量（縦×横×高さ÷6000）の大きい方に航空単価を適用。',
    cmp_unit: '1件の航空費',
    cmp_serving: '1杯あたり',
    cmp_weight: '請求重量',
    cmp_servings: '{n}杯分',
    cmp_current: '選択中',
    cmp_save: '液体1,200g比 {pct}%削減 · 1件あたり₩{amt}節約',
    cmp_save_serving: '1杯あたり₩{amt}節約',
    cmp_lead: 'スティックとティーバッグは水分を抜いて濃縮しているため、同じ1杯をはるかに軽い箱で送れます。',
    cmp_using: '航空 ₩{rate}/kg + 基本料 ₩2,000 · 海上 ₩{sea}/kg + ₩1,000',
    formula: '純利益 = 販売価格 − 手数料 − 送料 − 広告費 − 仕入原価 · BEP = (仕入原価 + 送料) ÷ (1 − 手数料率 − 1/ROAS)',
    cat_kicker: '6 K-TEA & ZERO DRINK CATALOG',
    cat_title: '6大K-ティー＆ゼロ飲料 輸出カタログ',
    cat_sub: '商品をタップすると英語・日本語のセールスポイント、韓国農家向け無在庫委託の提案文、海外バイヤー向けピッチメールをワンクリックでコピーできます。',
    cat_open: 'コピー文を見る',
    cat_points_ko: '韓国語セールスポイント',
    cat_points_en: 'English sales points',
    cat_points_ja: '日本語セールスポイント',
    cat_farm_title: '韓国農家・メーカー向け 無在庫委託の提案文',
    cat_pitch_en_title: '海外カフェ・バイヤー向けピッチメール (English)',
    cat_pitch_ja_title: '海外カフェ・バイヤー向けピッチメール (日本語)',
    cat_terms: '無在庫委託の基本条件 — 初回50箱 · 販売分のみ月末精算 · 包材・ラベル・輸出書類は当社作成 · 残在庫は返品可',
    cat_form: 'おすすめ形態',
    cat_use_calc: 'この商品で利益計算 →',
    cat_close: '閉じる',
    copy: 'コピー',
    copy_done: 'コピーしました ✓',
    copy_fail: 'コピー失敗 — 長押しで選択してコピーしてください',
    chk_kicker: 'IMPORT & LABELING CHECKLIST',
    chk_title: '国別 食品通関・ラベル確認チェックリスト',
    chk_sub: '米国・日本・東南アジアの必須項目をチェックしてください。状態はこのブラウザに保存されます。',
    chk_progress: '{done} / {total} 完了',
    chk_reset: 'チェックをリセット',
    chk_us: '米国 · FDA / FBA',
    chk_us_sub: '施設登録 · FSVP · 栄養成分表示',
    chk_jp: '日本 · 厚生労働省',
    chk_jp_sub: '食品衛生法 · 残留農薬 · 食品表示',
    chk_sea: '東南アジア · Shopee',
    chk_sea_sub: 'ハラール · ノンアルコール · 防湿包装',
    chk_common: '共通書類・契約',
    chk_common_sub: 'HSコード · 原産地証明 · COA',
    chk_disclaimer: '※ 輸入・通関の規定は随時変わります。最終確認は輸入者・現地通関業者・食品輸出支援機関へお問い合わせください。',
    ev_kicker: 'EVIDENCE & OPEN SOURCE',
    ev_title: '学術論文5本＆参考オープンソース4件',
    ev_sub: '当スタジオのコピー・計算・チェックリストは下記の臨床研究と公開ツールを参考にしています。',
    ev_papers: '学術論文5本',
    ev_oss: '参考オープンソース4件',
    ev_doi: 'DOIを開く',
    ev_takeaway: 'ポイント',
    ev_use: '参考にした点',
    ev_note: '※ 計算値は入力値に基づく目安であり、通関・税務・法務の助言ではありません。販売・契約前に専門家へご確認ください。',
    foot: 'K-Tea Global Studio · 計算・チェックはこの端末にのみ保存されます。',
    lang_aria: '言語の選択'
  }
};

/* ===== 판매 채널 ===== */
var PLATFORMS = {
  amazon: {
    ko: '아마존 FBA (미국)', en: 'Amazon FBA (US)', ja: 'Amazon FBA（米国）',
    short: 'Amazon', cur: 'USD', code: 'USD', sym: '$', rate: 1380, dec: 2,
    feePct: 15, price: 24.99, roas: 4.0,
    hint: { ko: '추천 수수료 15%', en: 'Referral fee 15%', ja: '紹介手数料15%' }
  },
  shopee: {
    ko: '쇼피 (동남아)', en: 'Shopee (SE Asia)', ja: 'Shopee（東南アジア）',
    short: 'Shopee', cur: 'USD', code: 'USD', sym: '$', rate: 1380, dec: 2,
    feePct: 12, price: 19.99, roas: 5.0,
    hint: { ko: '수수료 12%', en: 'Commission 12%', ja: '手数料12%' }
  },
  quten: {
    ko: '큐텐 Qoo10 (일본)', en: 'Qoo10 (Japan)', ja: 'Qoo10（日本）',
    short: 'Qoo10', cur: 'JPY', code: 'JPY', sym: '¥', rate: 9.2, dec: 0,
    feePct: 10, price: 2980, roas: 3.0,
    hint: { ko: '수수료 10%', en: 'Commission 10%', ja: '手数料10%' }
  },
  b2b: {
    ko: '해외 카페 B2B 도매', en: 'Overseas cafe B2B', ja: '海外カフェB2B卸',
    short: 'B2B', cur: 'KRW', code: 'KRW', sym: '₩', rate: 1, dec: 0,
    feePct: 0, price: 18000, roas: 20,
    hint: { ko: '수수료 0%', en: 'No marketplace fee', ja: '手数料0%' }
  }
};

/* ===== 제품 형태 ===== */
var FORMS = {
  stick: {
    ko: '스틱형 150g', en: 'Stick 150 g', ja: 'スティック 150g',
    spec: { ko: '30스틱 · 5g×30', en: '30 sticks · 5 g each', ja: '30本 · 5g×30' },
    weightG: 150, box: [18, 12, 6], servings: 30, wholesale: 5500
  },
  teabag: {
    ko: '티백형 80g', en: 'Tea bag 80 g', ja: 'ティーバッグ 80g',
    spec: { ko: '40티백 · 2g×40', en: '40 tea bags · 2 g each', ja: '40袋 · 2g×40' },
    weightG: 80, box: [16, 11, 5], servings: 40, wholesale: 4500
  },
  liquid: {
    ko: '액상파우치 1,200g', en: 'Liquid pouch 1,200 g', ja: '液体パウチ 1,200g',
    spec: { ko: '6잔 · 200g×6', en: '6 servings · 200 g each', ja: '6杯 · 200g×6' },
    weightG: 1200, box: [22, 12, 9], servings: 6, wholesale: 3200
  }
};

/* ===== K-티 수출 스튜디오 — 02. 카탈로그·체크리스트·논문·오픈소스 데이터 ===== */

var CATALOG = [
  {
    id: 'burdock', emoji: '🌿', form: 'stick', tint: '#e3efe4',
    name: { ko: '우엉·메밀 콤부차', en: 'Burdock & Buckwheat Kombucha', ja: 'ごぼう・そばコンブチャ' },
    tag:  { ko: '발효 콤부차 · 스틱 150g', en: 'Fermented kombucha · 150 g stick', ja: '発酵コンブチャ・スティック150g' },
    summary: {
      ko: '국내산 우엉과 타타리메밀을 저온 발효한 무알코올 콤부차 스틱. 설탕 0g, 냉장 없이 12개월 보관.',
      en: 'Low-temperature fermented burdock & Tartary buckwheat kombucha in a 5 g stick — 0 g sugar, zero alcohol, no cold chain.',
      ja: '国産ごぼうとダッタンそばを低温発酵したノンアルコールコンブチャスティック。砂糖0g・常温12か月保存。'
    },
    points: {
      ko: [
        '우엉차 무작위 임상연구(Mizuki et al., 2019)와 우엉·메밀 콤부차 항산화 연구(Lee et al., 2023)를 근거로 ‘장 건강·항산화’ 스토리를 그대로 씁니다.',
        '5g 스틱 30개입 — 물 300ml에 하나만 녹이면 끝. RTD 액상 대비 항공 운송량이 1/6입니다.',
        '설탕 0g·제로 칼로리, 알코올 0.5% 미만 무알코올 표기로 할랄·무슬림 시장 진입이 쉽습니다.'
      ],
      en: [
        'Fermented burdock & Tartary buckwheat kombucha — 5 g stick, 0 g sugar, zero alcohol.',
        'Evidence-backed story: burdock tea lowered diverticulitis recurrence in an RCT (Mizuki et al., Sci Rep 2019), and buckwheat–burdock kombucha showed strong antioxidant activity (Lee et al., Prev Nutr Food Sci 2023).',
        'FBA-friendly: 30 shelf-stable sticks per 150 g box, no cold chain, and up to 72% lower air freight than a 1.2 kg liquid pouch.'
      ],
      ja: [
        '国産ごぼうとダッタンそばを低温発酵したノンアルコールコンブチャスティック。砂糖0g・5g×30本。',
        'ごぼう茶のRCT（Mizuki et al., Sci Rep 2019）とごぼう・そばコンブチャの抗酸化研究（Lee et al., 2023）に基づく「腸活・抗酸化」訴求。',
        '常温12か月保存・要冷蔵なし。液体パウチ（1.2kg）に比べ容積重量が軽く、航空送料を約7割削減。'
      ]
    },
    farm: '국내산 우엉과 타타리메밀을 활용한 ‘우엉·메밀 콤부차 스틱’을 해외 아마존·큐텐·쇼피에서 판매할 상품으로 찾고 있습니다.',
    subjectEn: 'Korean Burdock & Buckwheat Kombucha Sticks — 0 g sugar, retail-ready 150 g box',
    subjectJa: '【卸・OEM】ごぼう・そばコンブチャ スティック（砂糖0・常温12か月）のご提案'
  },
  {
    id: 'yuzu', emoji: '🍋', form: 'stick', tint: '#faf0cf',
    name: { ko: '유자·생강 제로 스틱', en: 'Yuzu & Ginger Zero Stick', ja: 'ゆず・生姜ゼロスティック' },
    tag:  { ko: '제로 스틱 · 스틱 150g', en: 'Zero stick · 150 g stick', ja: 'ゼロスティック・150g' },
    summary: {
      ko: '국내산 유자와 생강을 갈아 넣은 무설탕 제로 스틱. 뜨거운 물 한 잔에 녹이면 유자차·생강차가 됩니다.',
      en: 'Real Korean yuzu and ginger in a sugar-free stick — add hot water for instant yuzu tea or ginger tea.',
      ja: '国産ゆずと生姜をすりおろした無糖ゼロスティック。お湯を注ぐだけでゆず茶・生姜茶に。'
    },
    points: {
      ko: [
        '무설탕·제로 칼로리. 패키지의 신뢰감과 지각된 가치가 구매 의향을 높인다는 무설탕 차 연구(Ding et al., 2024)를 패키지 문구에 반영했습니다.',
        '유자차·생강차 두 이름으로 검색 수요가 큰 품목 — 겨울 시즌 프로모션 상품으로 적합합니다.',
        '10g 스틱 15개입(150g)으로 한 잔에 하나씩 — 액상 원액 대비 항공 배송비를 70% 이상 줄입니다.'
      ],
      en: [
        'Real Korean yuzu and ginger, pressed into 10 g sticks — just add hot water; 0 g sugar, zero calories.',
        'Dual demand: one SKU covers both “yuzu tea” and “ginger tea” searches — a strong winter seasonal promo item.',
        'Smooth and aromatic, never sharp — the perceived-value cues studied for sugar-free tea (Ding et al., 2024) are built into our pack copy.'
      ],
      ja: [
        '国産ゆずと生姜をすりおろして10gスティックに。お湯を注ぐだけでゆず茶・生姜茶に。砂糖0g・カロリーゼロ。',
        '「ゆず茶」「生姜茶」どちらの検索にも対応する冬の季節商品。',
        '無糖茶の知覚価値研究（Ding et al., 2024）に基づくパッケージ訴求で、ギフト需要にも対応。'
      ]
    },
    farm: '국내산 유자와 생강을 활용한 ‘유자·생강 제로 스틱’을 해외 아마존·큐텐·쇼피에서 판매할 상품으로 찾고 있습니다.',
    subjectEn: 'Korean Yuzu & Ginger Zero Sticks — 0 g sugar, hot-water tea in 10 g sticks',
    subjectJa: '【卸・OEM】ゆず・生姜ゼロスティック（砂糖0）冬の季節商品のご提案'
  },
  {
    id: 'barley', emoji: '🌾', form: 'teabag', tint: '#f1e6d2',
    name: { ko: '보리·결명자 티백', en: 'Barley & Cassia Seed Tea Bag', ja: '大麦・決明子ティーバッグ' },
    tag:  { ko: '카페인 프리 티백 · 80g', en: 'Caffeine-free tea bag · 80 g', ja: 'カフェインフリーティーバッグ・80g' },
    summary: {
      ko: '국내산 겉보리와 결명자를 볶아 담은 카페인 프리 티백. 구수한 식후차로 매일 마시는 데일리 티.',
      en: 'Roasted Korean barley and cassia seed in 2 g tea bags — naturally caffeine-free, nutty and smooth.',
      ja: '国産大麦と決明子を焙煎したカフェイン0のティーバッグ。香ばしい食後茶として毎日飲めるデイリーティー。'
    },
    points: {
      ko: [
        '카페인 0mg — 임신부·어린이·저녁 차로 검색 수요가 꾸준한 무카페인 티.',
        '결명자는 ‘눈 건강·혈당’ 전통차로 한·중·일 모두 낯익은 원료라 설명이 필요 없습니다.',
        '2g 티백 40개입(80g). 가장 가벼운 티백형은 액상 대비 항공 배송비를 77% 줄입니다.'
      ],
      en: [
        'Roasted Korean barley and cassia seed (決明子) in 2 g tea bags — naturally caffeine-free, nutty and smooth.',
        'One SKU for every daypart: kids’ table, after-dinner, evening. No caffeine, no sugar, no additives.',
        'Feather-weight: an 80 g box (40 bags) costs 77% less to fly than a 1.2 kg liquid pouch, and ships at room temperature.'
      ],
      ja: [
        '国産大麦と決明子を焙煎した2gティーバッグ。カフェイン0mgで子どもから夜のお茶まで。',
        '「決明子茶」は日本でもなじみのある原料。説明不要で売れます。',
        '80g（40袋）の軽量設計。液体パウチ比で航空送料を約77%削減。'
      ]
    },
    farm: '국내산 겉보리와 결명자를 활용한 ‘보리·결명자 티백’을 해외 아마존·큐텐·쇼피에서 판매할 상품으로 찾고 있습니다.',
    subjectEn: 'Roasted Barley & Cassia Seed Tea Bags — caffeine-free 80 g box (40 bags)',
    subjectJa: '【卸・OEM】大麦・決明子ティーバッグ（カフェイン0・80g/40袋）のご提案'
  },
  {
    id: 'bellflower', emoji: '🍐', form: 'stick', tint: '#e8eedd',
    name: { ko: '도라지배 스틱', en: 'Bellflower & Pear Stick', ja: '桔梗・梨スティック' },
    tag:  { ko: '제로 스틱 · 스틱 150g', en: 'Zero stick · 150 g stick', ja: 'ゼロスティック・150g' },
    summary: {
      ko: '국내산 도라지와 배를 저온 진공 농축한 스틱. 목이 칼칼할 때 한 잔, 도라지배차.',
      en: 'Korean bellflower root and pear, slow-concentrated into 10 g sticks — the classic Korean “throat-soothing” duo.',
      ja: '国産キキョウ根（トラジ）と梨を低温濃縮した10gスティック。韓国の伝統的な「喉ケア」の組み合わせ。'
    },
    points: {
      ko: [
        '도라지·배는 국내 전통 ‘목 관리’ 조합 — 한국 소비자에게 이름만으로 통하는 품목입니다.',
        '10g 스틱 15개입(150g). 따뜻한 물 300ml에 녹이면 도라지배차 완성.',
        '설탕 0g 제로 스틱으로, 단맛은 배 농축액과 스테비아로 냅니다.'
      ],
      en: [
        'Korean bellflower root (doraji) and pear, slow-concentrated into 10 g sticks — the classic Korean throat-soothing duo.',
        'Just add hot water: a gentle, sweet-savory herbal tea with 0 g sugar and no artificial colors.',
        '150 g box of 15 sticks; shelf-stable 12 months, FBA-ready.'
      ],
      ja: [
        '国産キキョウ根（トラジ）と梨を低温濃縮した10gスティック。韓国の伝統的な「喉ケア」の組み合わせ。',
        'お湯300mlを注ぐだけ。砂糖0gでやさしい甘さ。',
        '150g・15本入り、常温12か月保存。そのまま販売可能。'
      ]
    },
    farm: '국내산 도라지와 배를 활용한 ‘도라지배 스틱’을 해외 아마존·큐텐·쇼피에서 판매할 상품으로 찾고 있습니다.',
    subjectEn: 'Korean Bellflower & Pear Throat Tea Sticks — 0 g sugar, 150 g box',
    subjectJa: '【卸・OEM】桔梗・梨スティック（喉ケア・砂糖0）のご提案'
  },
  {
    id: 'pumpkin', emoji: '🎃', form: 'teabag', tint: '#f8e3d2',
    name: { ko: '호박·팥 붓기차', en: 'Pumpkin & Red Bean De-bloat Tea', ja: 'かぼちゃ・小豆むくみ茶' },
    tag:  { ko: '붓기차 티백 · 80g', en: 'De-bloat tea bag · 80 g', ja: 'むくみ茶ティーバッグ・80g' },
    summary: {
      ko: '늙은 호박과 국내산 팥을 볶아 담은 붓기차 티백. 아침 얼굴·다리 붓기가 신경 쓰이는 날 한 잔.',
      en: 'Roasted aged pumpkin and red bean (adzuki) tea bags — Korea’s classic de-bloat pairing in a 2 g tea bag.',
      ja: '熟成かぼちゃと小豆を焙煎したむくみ茶ティーバッグ。朝の顔・脚のむくみが気になる日に一杯。'
    },
    points: {
      ko: [
        '‘붓기차’는 검색량이 꾸준한 키워드 — 늙은 호박·팥은 한국 전통 부기 관리 조합입니다.',
        '칼륨이 풍부한 호박·팥, 카페인 0mg, 설탕 0g — 저녁에도 부담 없는 티백.',
        '2g 티백 40개입(80g). 티백형은 액상 대비 항공 배송비가 가장 저렴합니다.'
      ],
      en: [
        '“De-bloat tea” is a steady high-intent search term; this is the Korean-local answer in a category dominated by generic detox teas.',
        'Naturally caffeine-free, 0 g sugar, 80 g box of 40 bags — the lightest form to ship, 77% less air freight than liquid.',
        'Roasted aged pumpkin and red bean: a familiar, gentle taste that needs no detox scare-claims to sell.'
      ],
      ja: [
        '「むくみ茶」は検索需要の安定したキーワード。熟成かぼちゃと小豆は韓国で定番のむくみ対策の組み合わせ。',
        'カフェイン0・砂糖0で夜でも飲めます。',
        '80g（40袋）の最軽量タイプ。航空送料を液体パウチ比で約77%削減。'
      ]
    },
    farm: '국내산 늙은 호박과 팥을 활용한 ‘호박·팥 붓기차’를 해외 아마존·큐텐·쇼피에서 판매할 상품으로 찾고 있습니다.',
    subjectEn: 'Aged Pumpkin & Red Bean De-bloat Tea — 80 g box (40 tea bags), 0 g sugar',
    subjectJa: '【卸・OEM】かぼちゃ・小豆むくみ茶ティーバッグ（80g/40袋）のご提案'
  },
  {
    id: 'omija', emoji: '🫐', form: 'stick', tint: '#f4dfe6',
    name: { ko: '오미자 제로 에이드', en: 'Omija Zero Ade', ja: '五味子ゼロエード' },
    tag:  { ko: '제로 에이드 스틱 · 150g', en: 'Zero ade stick · 150 g', ja: 'ゼロエードスティック・150g' },
    summary: {
      ko: '국내산 오미자를 저온 추출한 제로 에이드 스틱. 탄산수에 타면 붉은 오미자 에이드가 됩니다.',
      en: 'Cold-extracted Korean omija (five-flavor berry) in a sugar-free stick — pour into sparkling water for a ruby-red cafe-style ade.',
      ja: '国産五味子を低温抽出したゼロエードスティック。炭酸水に溶かせば鮮やかな赤色の五味子エードに。'
    },
    points: {
      ko: [
        '오미자의 다섯 가지 맛(신·단·쓴·짠·매운) — ‘오미자 에이드’는 비주얼이 좋아 숏폼·카페 메뉴로 잘 팔립니다.',
        '설탕 0g·제로 칼로리. 탄산수 300ml에 스틱 하나로 카페 수준 에이드 완성.',
        '10g 스틱 15개입(150g). 액상 원액 대비 항공 운송량을 70% 이상 줄였습니다.'
      ],
      en: [
        'Cold-extracted Korean omija (five-flavor berry) in a sugar-free stick — pour into sparkling water for a ruby-red cafe-style ade.',
        'Instagram-friendly color and a “five flavors” story; zero sugar, zero calories.',
        '150 g box of 15 sticks — over 70% less air freight than a liquid concentrate, no cold chain.'
      ],
      ja: [
        '国産五味子を低温抽出したゼロエードスティック。炭酸水に溶かせば鮮やかな五味子エードに。',
        '「五味（甘・酸・苦・辛・鹹）」のストーリーと映える赤色でSNS・カフェメニュー向き。',
        '砂糖0g・カロリーゼロ。10g×15本（150g）で、液体濃縮液に比べ航空送料を約7割削減。'
      ]
    },
    farm: '국내산 오미자를 활용한 ‘오미자 제로 에이드 스틱’을 해외 아마존·큐텐·쇼피에서 판매할 상품으로 찾고 있습니다.',
    subjectEn: 'Omija Five-Flavor Zero Ade Sticks — ruby-red cafe ade in a 150 g box',
    subjectJa: '【卸・OEM】五味子ゼロエードスティック（砂糖0・映える赤色）のご提案'
  }
];

/* ===== 복사용 문구 생성 ===== */
function farmSmsText(p) {
  return (
    '[○○농장] 대표님, 안녕하세요. K-티 수출 스튜디오 담당자입니다.\n' +
    p.farm + '\n' +
    '초기 재고 부담이 없도록 ‘무재고 위탁’으로 진행하고 싶습니다 — 초도 50박스, 판매된 만큼만 월말 정산, 포장·라벨·수출 서류는 저희가 맡습니다.\n' +
    '원물 단가와 월 공급 가능 수량, 샘플 2박스 가능 여부만 회신 주세요. 감사합니다.'
  );
}

function pitchEnText(p) {
  return (
    'Subject: ' + p.subjectEn + '\n\n' +
    'Hello [Buyer name],\n\n' +
    'I\'m [Your name] from [Company], a Korean export studio for premium teas and zero-sugar herbal drinks. I\'d like to recommend ' + p.name.en + ' for your [store / Amazon listing / cafe menu].\n\n' +
    'Why it sells:\n' +
    p.points.en.map(function (s) { return '• ' + s; }).join('\n') + '\n\n' +
    'Wholesale: USD [x.xx]/box (MOQ 50 boxes), FOB Korea. Private label with your logo from 300 boxes.\n' +
    'Samples: 2 boxes shipped within 5 business days.\n' +
    'May I send the spec sheet, label artwork and COA?\n\n' +
    '[Your name] · [Company] · [email] · [phone]'
  );
}

function pitchJaText(p) {
  return (
    '件名: ' + p.subjectJa + '\n\n' +
    '[担当者名]様\n\n' +
    'はじめまして。[会社名]の[名前]と申します。韓国のプレミアム茶・ゼロシュガー飲料の輸出スタジオです。このたび「' + p.name.ja + '」の卸・OEM供給のご提案をさせていただきます。\n\n' +
    'おすすめポイント\n' +
    p.points.ja.map(function (s) { return '・' + s; }).join('\n') + '\n\n' +
    '卸価格: [x,xxx]円/箱（最小ロット50箱）、FOB韓国。OEMは300箱よりロゴ入れ可能。\n' +
    'サンプル: 2箱を5営業日以内に発送いたします。\n' +
    '仕様書・日本語ラベル案・成分分析書をお送りしてよろしいでしょうか。\n\n' +
    '[名前]・[会社名]・[email]・[電話]'
  );
}

function pointsText(p, lang) {
  var head = lang === 'ko' ? '【국문 세일즈 포인트】' : lang === 'en' ? '【English sales points】' : '【日本語セールスポイント】';
  return head + ' ' + p.name[lang] + '\n' + p.points[lang].map(function (s) { return '- ' + s; }).join('\n');
}

/* ===== 국가별 통관·라벨 체크리스트 ===== */
var CHECK = {
  us: {
    emoji: '🇺🇸',
    items: [
      { id: 'us1', ko: 'FDA 식품시설등록(FFR) — 해외 제조공장 기준, 격년(짝수 해) 갱신 확인', en: 'FDA Food Facility Registration (FFR) — overseas manufacturer, renewed every even year', ja: 'FDA 食品施設登録（FFR）— 海外製造施設、偶数年に更新' },
      { id: 'us2', ko: 'FSVP — 미국 수입자가 Foreign Supplier Verification Program에 따라 공급자·원료 검증 문서 보관', en: 'FSVP — US importer keeps supplier and ingredient verification records under the Foreign Supplier Verification Program', ja: 'FSVP — 米国輸入者が海外供給者検証プログラムに基づき供給者・原料の検証記録を保管' },
      { id: 'us3', ko: '영양성분표(Nutrition Facts) — 21 CFR 101 서빙 크기·칼로리·당류 표기, “0 g sugar”는 0.5g 미만일 때만', en: 'Nutrition Facts — 21 CFR 101 serving size, calories, sugars; “0 g sugar” only when under 0.5 g', ja: '栄養成分表示（Nutrition Facts）— 21 CFR 101 の1食分・カロリー・糖類。“0 g sugar”は0.5g未満のときのみ' },
      { id: 'us4', ko: '영문 라벨 — 제품명·원재료·알레르겐(Common Name)·Net Weight(oz/g)·제조사·수입자 주소', en: 'English label — product name, ingredients, allergen common name, net weight (oz/g), maker and importer address', ja: '英語ラベル — 品名・原材料・アレルゲンの一般名・内容量（oz/g）・製造者・輸入者住所' },
      { id: 'us5', ko: 'Prior Notice — 선적 전 FDA Prior Notice System Interface로 수입 식품 통보', en: 'Prior Notice — file imported-food notice through the FDA Prior Notice System Interface before shipment', ja: 'Prior Notice — 出荷前にFDAのPrior Notice System Interfaceで輸入食品を届出' },
      { id: 'us6', ko: '원료 적격성 — 우엉·결명자 등 약용 원료의 일반식품 vs Dietary Supplement 분류, 신규식품(NDI) 해당 여부 확인', en: 'Ingredient status — classify burdock/cassia seed as conventional food or dietary supplement; check new dietary ingredient (NDI) status', ja: '原料の適格性 — ごぼう・決明子などの薬用原料を一般食品かサプリメント（Dietary Supplement）かに分類し、新規食品（NDI）に該当しないか確認' },
      { id: 'us7', ko: '아마존 FBA — FNSKU 바코드·케이스 라벨·수입자 정보(Importer of Record)·아마존 상품 라벨 규정 확인', en: 'Amazon FBA — FNSKU barcode, case labels, importer of record, Amazon product labeling rules', ja: 'Amazon FBA — FNSKUバーコード・ケースラベル・輸入者（Importer of Record）・Amazon商品ラベル規則を確認' }
    ]
  },
  jp: {
    emoji: '🇯🇵',
    items: [
      { id: 'jp1', ko: '후생노동성 식품위생법 — 수입식품 검사·신고(食品等輸入届出書)를 검역소에 제출', en: 'MHLW Food Sanitation Act — submit the import notification (食品等輸入届出書) to the quarantine station', ja: '厚生労働省 食品衛生法 — 「食品等輸入届出書」を検疫所へ提出' },
      { id: 'jp2', ko: '잔류농약 Positive List — 원물별 기준 이하 확인, 필요 시 자체 검사 성적서 첨부', en: 'Pesticide residue Positive List — confirm each raw material is under limits; attach test reports if asked', ja: '残留農薬ポジティブリスト — 原料ごとに基準以下を確認し、必要に応じて検査成績書を添付' },
      { id: 'jp3', ko: '일본어 식품표시 — 名称·原材料名·内容量·賞味期限·保存方法·輸入者(住所·氏名)', en: 'Japanese food labeling — name, ingredients, net content, best-by date, storage method, importer (address · name)', ja: '日本語の食品表示 — 名称・原材料名・内容量・賞味期限・保存方法・輸入者（住所・氏名）' },
      { id: 'jp4', ko: '영양성분표시 — 5성분(열량·단백질·지방·탄수화물·식염상당량) 의무 표시', en: 'Nutrition labeling — five mandatory items (energy, protein, fat, carbohydrate, salt equivalent)', ja: '栄養成分表示 — 5項目（熱量・たんぱく質・脂質・炭水化物・食塩相当量）の義務表示' },
      { id: 'jp5', ko: '첨가물·표시 규정 — 착색료·감미료(스테비아) 사용 기준, 「無糖」「ゼロ」 표기 조건 확인', en: 'Additives & claims — coloring/sweetener (stevia) limits and the conditions for 「無糖」/「ゼロ」 claims', ja: '添加物・表示規制 — 着色料・甘味料（ステビア）の使用基準と「無糖」「ゼロ」表示の条件を確認' },
      { id: 'jp6', ko: '관세·통관 — 음료(HS 2202) vs 차(HS 0902·2106) 분류와 수입자·통관업자 사전 확인', en: 'Duty & clearance — classify beverage (HS 2202) vs tea (HS 0902/2106); confirm importer and customs broker in advance', ja: '関税・通関 — 飲料（HS 2202）か茶（HS 0902・2106）かの分類、輸入者・通関業者を事前確認' },
      { id: 'jp7', ko: '방사능 검사 성명서 — 일부 품목은 원산지 증명서·검사 성적서 요구 가능', en: 'Radiation test certificate — some items may require a certificate of origin or test report', ja: '放射性物質検査証明書 — 品目によっては原産地証明書・検査成績書が求められる場合あり' }
    ]
  },
  sea: {
    emoji: '🌴',
    items: [
      { id: 'sea1', ko: '할랄(Halal) 인증 — 말레이시아 JAKIM·인도네시아 BPJPH·싱가포르 MUIS 등 현지 인증 확인', en: 'Halal certification — check local bodies: JAKIM (Malaysia), BPJPH (Indonesia), MUIS (Singapore)', ja: 'ハラール認証 — マレーシアJAKIM・インドネシアBPJPH・シンガポールMUISなどの現地認証を確認' },
      { id: 'sea2', ko: '무알코올 표기 — 콤부차 등 발효 음료는 알코올 0.5% 미만 확인 후 “Non-alcoholic” 표기', en: 'Alcohol-free labeling — confirm fermented drinks such as kombucha are under 0.5% ABV before “Non-alcoholic” claims', ja: 'ノンアルコール表示 — コンブチャなど発酵飲料はアルコール0.5%未満を確認してから“Non-alcoholic”と表示' },
      { id: 'sea3', ko: '현지어 라벨 — 말레이어/인도네시아어(Bahasa)·태국어·베트남어로 원재료·유통기한·수입자 표기', en: 'Local-language label — ingredients, expiry and importer in Bahasa, Thai or Vietnamese', ja: '現地語ラベル — 原材料・賞味期限・輸入者をマレー語/インドネシア語（Bahasa）・タイ語・ベトナム語で表示' },
      { id: 'sea4', ko: '열대 습기 방습 포장 — 알루미늄 적층 필름·실리카겔·질소 충전으로 흡습·곰팡이 방지', en: 'Tropical humidity-proof packing — aluminum laminate film, silica gel and nitrogen flush against moisture and mold', ja: '熱帯の湿気対策 — アルミラミネート・シリカゲル・窒素充填で吸湿・カビを防止' },
      { id: 'sea5', ko: '수입 허가 — 말레이시아 SIRIM·인도네시아 BPOM·태국 FDA·베트남 MARD 등 등록', en: 'Import permits — register with Malaysia SIRIM, Indonesia BPOM, Thailand FDA, Vietnam MARD, etc.', ja: '輸入許可 — マレーシアSIRIM・インドネシアBPOM・タイFDA・ベトナムMARDなどに登録' },
      { id: 'sea6', ko: '유통기한 표기 — 현지 형식(DD/MM/YYYY)과 제조·유통기한 표기 순서 확인', en: 'Expiry date format — use local DD/MM/YYYY order and the required best-before wording', ja: '賞味期限の表記 — 現地形式（DD/MM/YYYY）と製造・賞味期限の記載順を確認' },
      { id: 'sea7', ko: '제로·무설탕 표기 규정 — 현지 “No Sugar Added”·“Zero” 표기 조건 확인', en: 'Zero / no-sugar claims — check local conditions for “No Sugar Added” and “Zero”', ja: 'ゼロ・無糖表示の規制 — 現地の“No Sugar Added”・“Zero”表示の条件を確認' }
    ]
  },
  common: {
    emoji: '📑',
    items: [
      { id: 'cm1', ko: 'HS Code·원산지 증명(CO, Certificate of Origin) 준비', en: 'HS code and Certificate of Origin (CO) ready', ja: 'HSコード・原産地証明書（CO）を準備' },
      { id: 'cm2', ko: '인코텀즈(FOB/CIF)와 결제 조건(T/T·L/C) 계약서에 명시', en: 'Incoterms (FOB/CIF) and payment terms (T/T, L/C) written in the contract', ja: 'インコタームズ（FOB/CIF）と決済条件（T/T・L/C）を契約書に明記' },
      { id: 'cm3', ko: '영문 성분분석서(COA)·제조공정도·알레르겐 진술서', en: 'English COA, manufacturing flow chart and allergen statement', ja: '英文の成分分析書（COA）・製造工程図・アレルゲン申告書' },
      { id: 'cm4', ko: '표시광고 규정 검토 — 효능·질병 치료 표현 금지', en: 'Check ad claims — no cure or disease-treatment wording', ja: '表示・広告規制を確認 — 効能・疾病治療の表現は禁止' }
    ]
  }
};

/* ===== 학술 논문 5편 ===== */
var PAPERS = [
  {
    tag: { ko: '임상 · 우엉', en: 'Clinical · Burdock', ja: '臨床・ごぼう' },
    title: 'Effects of Burdock tea on recurrence of colonic diverticulitis and diverticular bleeding: An open-labelled randomized clinical trial',
    authors: 'Mizuki N, Tatemichi M, Nakazawa A, Tsukada K, et al.',
    journal: 'Scientific Reports', year: 2019, doi: '10.1038/s41598-019-43236-0',
    takeaway: {
      ko: '우엉차가 대장 게실염 재발을 낮췄다는 무작위 임상시험 — 우엉 콤부차의 ‘장 건강’ 스토리 근거입니다.',
      en: 'Open-label RCT: burdock tea lowered recurrence of colonic diverticulitis — the clinical anchor for our burdock kombucha gut-health story.',
      ja: 'ごぼう茶が大腸憩室炎の再発を低下させたオープンラベルRCT。ごぼうコンブチャの「腸活」訴求の根拠。'
    }
  },
  {
    tag: { ko: '항산화 · 콤부차', en: 'Antioxidant · Kombucha', ja: '抗酸化・コンブチャ' },
    title: 'Antioxidant Properties of Kombucha Made with Tartary Buckwheat Tea and Burdock Tea',
    authors: 'Lee J, Kang H, Yi S, Jung J, et al.',
    journal: 'Preventive Nutrition and Food Science', year: 2023, doi: '10.3746/pnf.2023.28.3.347',
    takeaway: {
      ko: '타타리메밀·우엉차로 만든 콤부차의 항산화 활성 분석 — 원료 조합의 과학적 근거입니다.',
      en: 'Antioxidant activity of kombucha brewed from Tartary buckwheat and burdock tea — the science behind our ingredient pairing.',
      ja: 'ダッタンそば・ごぼう茶で作ったコンブチャの抗酸化活性分析。原料の組み合わせの科学的根拠。'
    }
  },
  {
    tag: { ko: '체계적 문헌고찰 · 발효', en: 'Systematic review · Fermentation', ja: '系統的レビュー・発酵' },
    title: 'Benefits of Kombucha Consumption: A Systematic Review of Clinical Trials Focused on Microbiota and Metabolic Health',
    authors: 'Fraiz GM, Bonifácio DM, de Paulo CB, Teixeira LG, et al.',
    journal: 'Fermentation', year: 2025, doi: '10.3390/fermentation11060353',
    takeaway: {
      ko: '콤부차 임상시험 체계적 문헌고찰 — 장내미생물·대사 건강 효익을 정리해 과장 없는 카피에 활용했습니다.',
      en: 'Systematic review of kombucha clinical trials — gut microbiota and metabolic health benefits, used to keep our copy honest.',
      ja: 'コンブチャ臨床試験の系統的レビュー — 腸内細菌・代謝健康の効能を整理し、誇張のないコピーに活用。'
    }
  },
  {
    tag: { ko: '소비자 · 무설탕 패키지', en: 'Consumer · Sugar-free packs', ja: '消費者・無糖パッケージ' },
    title: 'Study on the Impact of Packaging Design Elements and Perceived Value of Sugar-Free Tea Beverages on Consumer Purchasing Behavior',
    authors: 'Ding Y, Yun S, Chen Y.',
    journal: 'Korean Academy of International Commerce', year: 2024, doi: '10.18104/kalc.2024.39.2.229',
    takeaway: {
      ko: '무설탕 차 음료의 패키지 디자인·지각된 가치가 구매 의향에 미치는 영향 — 제로 스틱의 패키지·라벨 문구 설계 근거입니다.',
      en: 'How packaging design and perceived value drive purchase intent for sugar-free tea — the basis for our zero-stick pack and label copy.',
      ja: '無糖茶飲料のパッケージデザインと知覚価値が購買行動に与える影響 — ゼロスティックの包材・ラベル訴求の根拠。'
    }
  },
  {
    tag: { ko: '기호도 · RTD 차', en: 'Liking · RTD tea', ja: '嗜好性・RTD茶' },
    title: 'The preference mapping and the drivers of liking for ready-to-drink tea beverages',
    authors: 'Tenadi A, Ervina E.',
    journal: 'IOP Conference Series: Earth and Environmental Science', year: 2024, doi: '10.1088/1755-1315/1413/1/012062',
    takeaway: {
      ko: 'RTD 차 음료의 선호 맵핑과 기호도 요인 — 타깃 시장별 맛·향·단맛 설계와 시음 테스트 설계에 참고했습니다.',
      en: 'Preference mapping and drivers of liking for ready-to-drink tea — used to tune sweetness, aroma and tasting tests per market.',
      ja: 'RTD茶飲料の選好マッピングと嗜好要因 — 市場別の味・香り・甘さの設計と試飲テスト設計の参考に。'
    }
  }
];

/* ===== 참고 오픈소스 4종 ===== */
var OSS = [
  {
    repo: 'itsukiken1/bulkcalc', lang: 'HTML', stars: 0,
    what: { ko: '해외 이커머스 셀러용 배치 수익 계산기 (Batch Profit Calculator)', en: 'Batch Profit Calculator for cross-border e-commerce sellers', ja: '越境EC向けバッチ利益計算ツール' },
    use: {
      ko: '도매가·수수료·배송비·광고비를 묶어 개당 순이익을 계산하는 배치 방식',
      en: 'Batch approach that combines wholesale, fees, shipping and ad spend into unit profit',
      ja: '仕入・手数料・送料・広告費をまとめて1個あたり利益を出すバッチ方式'
    }
  },
  {
    repo: 'mingyaoxin931-lgtm/crossborder-landed-cost-calculator', lang: 'HTML', stars: 0,
    what: { ko: '아마존·쇼피·DTC 셀러용 Landed cost·마진 계산기 — 단일 HTML, 100% 로컬 동작', en: 'Landed cost & margin calculator for Amazon, Shopify and DTC sellers — single HTML, 100% local', ja: 'Amazon・Shopify・DTC向け着地原価・利益計算 — 単一HTMLで完全ローカル動作' },
    use: {
      ko: '단일 HTML·로컬 계산 구조와 Landed cost(물류비 포함 원가) 항목 구성',
      en: 'Single-file local-first structure and landed-cost line items',
      ja: '単一HTML・ローカル完結の構成と着地原価の項目設計'
    }
  },
  {
    repo: 'Mutafy-Lab/shopee-tiktok-fee-math', lang: 'JavaScript', stars: 0,
    what: { ko: '쇼피 말레이시아 수수료(SST 8% + RM0.50)·TikTok ROAS·1688 Landed cost 계산', en: 'Shopee MY fees (8% SST + RM0.50), TikTok affiliate ROAS and 1688 landed cost math', ja: 'Shopee MY手数料（SST 8% + RM0.50）・TikTokアフィリエイトROAS・1688着地原価の計算' },
    use: {
      ko: '쇼피 수수료·고정 수수료, ROAS 기반 광고비 계산식',
      en: 'Shopee fee structure and ROAS-based ad spend formula',
      ja: 'Shopeeの手数料・固定費、ROASに基づく広告費計算式'
    }
  },
  {
    repo: 'biblobi/LT-TOOL', lang: 'HTML', stars: 8,
    what: { ko: '브라우저에서 바로 쓰는 경량 HTML 도구 모음 (小工具)', en: 'Lightweight browser-only HTML utility collection (小工具)', ja: 'ブラウザで使う軽量HTMLツール集（小工具）' },
    use: {
      ko: '외부 의존성 없는 단일 도구의 경량 UI 구성',
      en: 'Dependency-free single-tool UI structure',
      ja: '外部依存なしの単一ツールUI構成'
    }
  }
];

/* ===== K-티 수출 스튜디오 — 03. 상태·계산·렌더·이벤트 ===== */

(function () {
  'use strict';

  var STORE_KEY = 'ktea-global-v1';
  var TABS = ['calc', 'catalog', 'check', 'papers'];
  var AIR_BASE = 2000;
  var SEA_BASE = 1000;
  var VOL_DIV = 6000;

  var state = {
    lang: 'ko', tab: 'calc',
    platform: 'amazon', form: 'stick', ship: 'air',
    airRate: 12000, seaRate: 1800, qty: 300,
    platforms: {
      amazon: { price: 24.99, feePct: 15, roas: 4.0 },
      shopee: { price: 19.99, feePct: 12, roas: 5.0 },
      quten: { price: 2980, feePct: 10, roas: 3.0 },
      b2b: { price: 18000, feePct: 0, roas: 20 }
    },
    wholesale: { stick: 5500, teabag: 4500, liquid: 3200 },
    checks: {}
  };

  /* ---------- helpers ---------- */
  function $(sel) { return document.querySelector(sel); }
  function $all(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function t(key, vars) {
    var dict = STR[state.lang] || STR.ko;
    var s = dict[key];
    if (s === undefined) s = STR.ko[key];
    if (s === undefined) s = key;
    if (vars) {
      s = s.replace(/\{(\w+)\}/g, function (m, n) { return vars[n] !== undefined ? vars[n] : m; });
    }
    return s;
  }
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function comma(n) { return Math.round(n).toLocaleString('en-US'); }
  function won(n) { var r = Math.round(n); return (r < 0 ? '-₩' : '₩') + Math.abs(r).toLocaleString('en-US'); }
  function localMoney(amountKrw, p) {
    if (p.code === 'KRW') return '';
    var v = amountKrw / p.rate;
    if (p.dec === 0) return p.sym + Math.round(v).toLocaleString('en-US');
    return (v < 0 ? '-' : '') + p.sym + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function setText(bind, text) {
    var el = document.querySelector('[data-bind="' + bind + '"]');
    if (el) el.textContent = text;
  }

  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return;
      if (s.lang && STR[s.lang]) state.lang = s.lang;
      if (s.tab && TABS.indexOf(s.tab) >= 0) state.tab = s.tab;
      if (s.platform && PLATFORMS[s.platform]) state.platform = s.platform;
      if (s.form && FORMS[s.form]) state.form = s.form;
      if (s.ship === 'air' || s.ship === 'sea') state.ship = s.ship;
      ['airRate', 'seaRate'].forEach(function (k) {
        if (typeof s[k] === 'number' && isFinite(s[k]) && s[k] >= 0) state[k] = s[k];
      });
      if (typeof s.qty === 'number' && isFinite(s.qty) && s.qty >= 0) state.qty = Math.round(s.qty);
      if (s.platforms) {
        Object.keys(PLATFORMS).forEach(function (k) {
          var v = s.platforms[k];
          if (!v) return;
          ['price', 'feePct', 'roas'].forEach(function (f) {
            if (typeof v[f] === 'number' && isFinite(v[f]) && v[f] >= 0) state.platforms[k][f] = v[f];
          });
        });
      }
      if (s.wholesale) {
        Object.keys(FORMS).forEach(function (k) {
          if (typeof s.wholesale[k] === 'number' && isFinite(s.wholesale[k]) && s.wholesale[k] >= 0) state.wholesale[k] = s.wholesale[k];
        });
      }
      if (s.checks && typeof s.checks === 'object') {
        Object.keys(s.checks).forEach(function (k) { if (s.checks[k]) state.checks[k] = true; });
      }
    } catch (e) {}
  }

  /* ---------- 계산 ---------- */
  function formWeight(key) {
    var f = FORMS[key];
    var vol = f.box[0] * f.box[1] * f.box[2] / VOL_DIV;
    var actual = f.weightG / 1000;
    // 부동소수점 오차(0.21600000000000003 등)를 없앤 뒤 10g 단위 올림
    var charge = Math.ceil(Math.max(actual, vol) * 100 - 1e-6) / 100;
    return { vol: vol, actual: actual, charge: charge };
  }
  function airCost(key) {
    return formWeight(key).charge * state.airRate + AIR_BASE;
  }
  function calcUnit(formKey) {
    var p = PLATFORMS[state.platform];
    var st = state.platforms[state.platform];
    var w = formWeight(formKey);
    var priceKrw = st.price * p.rate;
    var fee = priceKrw * st.feePct / 100;
    var ship = state.ship === 'air' ? (w.charge * state.airRate + AIR_BASE) : (w.charge * state.seaRate + SEA_BASE);
    var ad = priceKrw / st.roas;
    var whole = state.wholesale[formKey];
    var profit = priceKrw - fee - ship - ad - whole;
    var margin = priceKrw > 0 ? profit / priceKrw * 100 : 0;
    var denom = 1 - st.feePct / 100 - 1 / st.roas;
    var bep = denom > 0 ? (whole + ship) / denom : null;
    var invested = whole + ship + fee + ad;
    var roi = invested > 0 ? profit / invested * 100 : 0;
    return {
      priceKrw: priceKrw, fee: fee, ship: ship, ad: ad, whole: whole,
      profit: profit, margin: margin, bep: bep, denom: denom, roi: roi,
      charge: w.charge, vol: w.vol, actual: w.actual
    };
  }

  /* ---------- 정적 문구 ---------- */
  function applyStatic() {
    $all('[data-i18n]').forEach(function (el) {
      var k = el.getAttribute('data-i18n');
      el.textContent = t(k);
    });
    $all('[data-tab-label]').forEach(function (el) {
      el.textContent = t(el.getAttribute('data-tab-label'));
    });
    $all('[data-action="lang"]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-lang') === state.lang ? 'true' : 'false');
    });
    $all('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === state.tab;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.setAttribute('tabindex', on ? '0' : '-1');
    });
    document.documentElement.setAttribute('lang', state.lang);
    document.title = state.lang === 'ko'
      ? 'K-티 수출 스튜디오 (K-Tea Global) · 역직구 마진·부피무게 계산기'
      : state.lang === 'en'
        ? 'K-Tea Global Studio — Korean tea export margin & shipping calculator'
        : 'K-ティー輸出スタジオ (K-Tea Global) · 利益・容積重量送料計算';
  }

  /* ---------- 계산기 패널 ---------- */
  function segButtons(keys, dataAttr, cur, labelFn, subFn) {
    return keys.map(function (k) {
      return '<button type="button" class="seg-btn" data-action="' + dataAttr + '" data-' + dataAttr + '="' + k + '" aria-pressed="' + (k === cur ? 'true' : 'false') + '">' +
        '<b>' + esc(labelFn(k)) + '</b><small>' + esc(subFn(k)) + '</small></button>';
    }).join('');
  }

  function calcPanelHTML() {
    var p = PLATFORMS[state.platform];
    var st = state.platforms[state.platform];
    var f = FORMS[state.form];
    var priceStep = p.dec === 0 ? '1' : '0.01';

    var legend = [
      ['whole', t('res_whole')],
      ['ship', t('res_ship')],
      ['fee', t('res_fee')],
      ['ad', t('res_ad')],
      ['profit', t('res_profit_row')]
    ].map(function (x) {
      return '<li><i class="dot d-' + x[0] + '"></i>' + esc(x[1]) + '</li>';
    }).join('');

    return '' +
      '<section class="head-sec">' +
        '<span class="kicker">' + esc(t('calc_kicker')) + '</span>' +
        '<h1>' + esc(t('calc_title')) + '</h1>' +
        '<p class="lead">' + esc(t('calc_sub')) + '</p>' +
      '</section>' +

      '<div class="calc-grid">' +
        '<div class="card form-card">' +
          '<div class="field">' +
            '<span class="lbl">' + esc(t('lbl_platform')) + '</span>' +
            '<div class="seg seg-4" role="group" aria-label="' + esc(t('lbl_platform')) + '">' +
              segButtons(Object.keys(PLATFORMS), 'platform', state.platform,
                function (k) { return PLATFORMS[k][state.lang]; },
                function (k) { return PLATFORMS[k].hint[state.lang]; }) +
            '</div>' +
          '</div>' +
          '<div class="field">' +
            '<span class="lbl">' + esc(t('lbl_form')) + '</span>' +
            '<div class="seg seg-3" role="group" aria-label="' + esc(t('lbl_form')) + '">' +
              segButtons(Object.keys(FORMS), 'form', state.form,
                function (k) { return FORMS[k][state.lang]; },
                function (k) { return FORMS[k].spec[state.lang]; }) +
            '</div>' +
          '</div>' +
          '<div class="field-row">' +
            '<div class="field">' +
              '<label class="lbl" for="inWholesale" data-bind="lblWhole"></label>' +
              '<input id="inWholesale" data-input="wholesale" type="number" inputmode="decimal" min="0" step="100" value="' + state.wholesale[state.form] + '">' +
            '</div>' +
            '<div class="field">' +
              '<label class="lbl" for="inPrice" data-bind="lblPrice"></label>' +
              '<input id="inPrice" data-input="price" type="number" inputmode="decimal" min="0" step="' + priceStep + '" value="' + st.price + '">' +
            '</div>' +
          '</div>' +
          '<div class="field-row">' +
            '<div class="field">' +
              '<label class="lbl" for="inFee">' + esc(t('lbl_fee')) + '</label>' +
              '<input id="inFee" data-input="feePct" type="number" inputmode="decimal" min="0" max="99" step="0.1" value="' + st.feePct + '">' +
            '</div>' +
            '<div class="field">' +
              '<label class="lbl" for="inRoas">' + esc(t('lbl_roas')) + '</label>' +
              '<input id="inRoas" data-input="roas" type="number" inputmode="decimal" min="0.1" step="0.1" value="' + st.roas + '">' +
            '</div>' +
          '</div>' +
          '<div class="field">' +
            '<span class="lbl">' + esc(t('lbl_ship')) + '</span>' +
            '<div class="seg seg-2" role="group" aria-label="' + esc(t('lbl_ship')) + '">' +
              '<button type="button" class="seg-btn" data-action="ship" data-ship="air" aria-pressed="' + (state.ship === 'air' ? 'true' : 'false') + '"><b>' + esc(t('ship_air')) + '</b><small>' + esc(t('ship_air_hint')) + '</small></button>' +
              '<button type="button" class="seg-btn" data-action="ship" data-ship="sea" aria-pressed="' + (state.ship === 'sea' ? 'true' : 'false') + '"><b>' + esc(t('ship_sea')) + '</b><small>' + esc(t('ship_sea_hint')) + '</small></button>' +
            '</div>' +
          '</div>' +
          '<div class="field-row">' +
            '<div class="field">' +
              '<label class="lbl" for="inAir">' + esc(t('lbl_airrate')) + '</label>' +
              '<input id="inAir" data-input="airRate" type="number" inputmode="numeric" min="0" step="500" value="' + state.airRate + '">' +
            '</div>' +
            '<div class="field">' +
              '<label class="lbl" for="inSea">' + esc(t('lbl_searate')) + '</label>' +
              '<input id="inSea" data-input="seaRate" type="number" inputmode="numeric" min="0" step="100" value="' + state.seaRate + '">' +
            '</div>' +
          '</div>' +
          '<div class="field">' +
            '<label class="lbl" for="inQty">' + esc(t('lbl_qty')) + '</label>' +
            '<input id="inQty" data-input="qty" type="number" inputmode="numeric" min="0" step="10" value="' + state.qty + '">' +
          '</div>' +
          '<p class="rate-note" data-bind="rateNote"></p>' +
        '</div>' +

        '<div class="card result-card" id="resultCard">' +
          '<span class="verdict" data-bind="verdict" data-v=""></span>' +
          '<p class="res-label">' + esc(t('res_profit')) + ' <span>' + esc(p.short) + ' · ' + esc(f[state.lang]) + '</span></p>' +
          '<div class="big"><strong data-bind="netProfit">₩0</strong><span data-bind="netProfitLocal"></span></div>' +
          '<div class="kpis">' +
            '<div class="kpi"><span>' + esc(t('res_margin')) + '</span><b data-bind="marginPct">0%</b></div>' +
            '<div class="kpi"><span>' + esc(t('res_bep')) + '</span><b data-bind="bepKrw">₩0</b><small data-bind="bepLocal"></small></div>' +
            '<div class="kpi"><span>' + esc(t('res_month')) + '</span><b data-bind="monthProfit">₩0</b></div>' +
            '<div class="kpi"><span>' + esc(t('res_roi')) + '</span><b data-bind="roiPct">0%</b></div>' +
          '</div>' +
          '<div class="stack" aria-hidden="true">' +
            '<i class="s-whole" data-bind="barWhole"></i><i class="s-ship" data-bind="barShip"></i><i class="s-fee" data-bind="barFee"></i><i class="s-ad" data-bind="barAd"></i><i class="s-profit" data-bind="barProfit"></i>' +
          '</div>' +
          '<ul class="legend">' + legend + '</ul>' +
          '<ul class="rows">' +
            '<li><span>' + esc(t('res_sale')) + '</span><b data-bind="rowSale">₩0</b></li>' +
            '<li><span>' + esc(t('res_whole')) + '</span><b data-bind="rowWhole">−₩0</b></li>' +
            '<li><span>' + esc(t('res_ship')) + '</span><b data-bind="rowShip">−₩0</b></li>' +
            '<li><span>' + esc(t('res_fee')) + '</span><b data-bind="rowFee">−₩0</b></li>' +
            '<li><span>' + esc(t('res_ad')) + '</span><b data-bind="rowAd">−₩0</b></li>' +
            '<li class="tot"><span>' + esc(t('res_profit_row')) + '</span><b data-bind="rowProfit">₩0</b></li>' +
          '</ul>' +
          '<p class="ship-note" data-bind="shipNote"></p>' +
          '<p class="bep-hint" data-bind="bepHint"></p>' +
        '</div>' +
      '</div>' +

      '<section class="card cmp-card" id="compareCard">' +
        '<h2>' + esc(t('cmp_title')) + '</h2>' +
        '<p class="sub">' + esc(t('cmp_sub')) + '</p>' +
        '<p class="cmp-lead">' + esc(t('cmp_lead')) + '</p>' +
        '<div class="cmp-list" data-bind="cmpList"></div>' +
        '<p class="using" data-bind="cmpUsing"></p>' +
        '<p class="formula">' + esc(t('formula')) + '</p>' +
      '</section>';
  }

  function updateCalc() {
    if (state.tab !== 'calc') return;
    var p = PLATFORMS[state.platform];
    var st = state.platforms[state.platform];
    var f = FORMS[state.form];
    var r = calcUnit(state.form);

    setText('lblWhole', t('lbl_wholesale', { cur: p.code }));
    setText('lblPrice', t('lbl_price', { cur: p.code }));
    setText('rateNote', p.code === 'KRW' ? t('rate_note_krw') : t('rate_note_fx', { code: p.code, rate: comma(p.rate) }));

    setText('netProfit', won(r.profit));
    setText('netProfitLocal', localMoney(r.profit, p));
    setText('marginPct', (r.margin >= 0 ? '' : '') + r.margin.toFixed(1) + '%');
    setText('roiPct', r.roi.toFixed(0) + '%');
    setText('monthProfit', won(r.profit * state.qty));

    if (r.bep === null) {
      setText('bepKrw', '—');
      setText('bepLocal', '');
      setText('bepHint', t('res_bep_na'));
    } else {
      setText('bepKrw', won(r.bep));
      setText('bepLocal', localMoney(r.bep, p));
      setText('bepHint', t('res_bep_hint'));
    }

    var vk, vv;
    if (r.margin < 0) { vk = 'verdict_loss'; vv = 'loss'; }
    else if (r.margin >= 25) { vk = 'verdict_strong'; vv = 'strong'; }
    else if (r.margin >= 15) { vk = 'verdict_good'; vv = 'good'; }
    else if (r.margin >= 5) { vk = 'verdict_thin'; vv = 'thin'; }
    else { vk = 'verdict_bad'; vv = 'bad'; }
    var vEl = document.querySelector('[data-bind="verdict"]');
    if (vEl) { vEl.textContent = t(vk); vEl.setAttribute('data-v', vv); }
    var rc = document.getElementById('resultCard');
    if (rc) rc.setAttribute('data-v', vv);

    // stacked bar
    var total = Math.max(r.priceKrw, r.whole + r.ship + r.fee + r.ad + Math.max(r.profit, 0), 1);
    function w(x) { return (Math.max(0, x) / total * 100).toFixed(2) + '%'; }
    ['barWhole', 'barShip', 'barFee', 'barAd', 'barProfit'].forEach(function (b) {
      var el = document.querySelector('[data-bind="' + b + '"]');
      if (!el) return;
      var val = b === 'barWhole' ? r.whole : b === 'barShip' ? r.ship : b === 'barFee' ? r.fee : b === 'barAd' ? r.ad : Math.max(r.profit, 0);
      el.style.width = w(val);
    });

    setText('rowSale', won(r.priceKrw) + (p.code === 'KRW' ? '' : ' · ' + localMoney(r.priceKrw, p)));
    setText('rowWhole', '−' + won(r.whole));
    setText('rowShip', '−' + won(r.ship));
    setText('rowFee', '−' + won(r.fee) + '  (' + st.feePct + '%)');
    setText('rowAd', '−' + won(r.ad) + '  (ROAS ' + st.roas + ')');
    setText('rowProfit', won(r.profit));
    setText('shipNote', t('res_ship_note', {
      cw: r.charge.toFixed(r.charge < 1 ? 3 : 2), vw: r.vol.toFixed(3), aw: r.actual.toFixed(2),
      l: f.box[0], w: f.box[1], h: f.box[2]
    }));

    renderCompare();
  }

  function renderCompare() {
    var box = document.querySelector('[data-bind="cmpList"]');
    if (!box) return;
    var keys = ['stick', 'teabag', 'liquid'];
    var data = keys.map(function (k) {
      var w = formWeight(k);
      var air = w.charge * state.airRate + AIR_BASE;
      return { k: k, charge: w.charge, air: air, per: air / FORMS[k].servings };
    });
    var liquid = data[2];
    var html = data.map(function (d) {
      var x = FORMS[d.k];
      var cur = d.k === state.form;
      var width = Math.max(8, d.air / liquid.air * 100);
      var saveLine = '';
      if (d.k !== 'liquid') {
        var pct = (1 - d.air / liquid.air) * 100;
        var amt = liquid.air - d.air;
        var perAmt = liquid.per - d.per;
        saveLine = '<div class="cmp-save">' + esc(t('cmp_save', { pct: Math.round(pct), amt: Math.round(amt).toLocaleString('en-US') })) +
          ' · ' + esc(t('cmp_save_serving', { amt: Math.round(perAmt).toLocaleString('en-US') })) + '</div>';
      }
      return '<div class="cmp-row' + (cur ? ' is-current' : '') + '" data-cmp="' + d.k + '">' +
        '<div class="cmp-top">' +
          '<b>' + esc(x[state.lang]) + '</b>' +
          '<span class="cmp-spec">' + esc(x.spec[state.lang]) + ' · ' + esc(t('cmp_servings', { n: x.servings })) + '</span>' +
          (cur ? '<span class="pill">' + esc(t('cmp_current')) + '</span>' : '') +
          '<span class="cmp-cost">' + esc(won(d.air)) + '</span>' +
        '</div>' +
        '<div class="cmp-bar"><i style="width:' + width.toFixed(1) + '%"></i></div>' +
        '<div class="cmp-meta"><span>' + esc(t('cmp_weight')) + ' ' + d.charge.toFixed(2) + 'kg</span><span>' + esc(t('cmp_unit')) + ' ' + esc(won(d.air)) + '</span><span>' + esc(t('cmp_serving')) + ' ' + esc(won(d.per)) + '</span></div>' +
        saveLine +
      '</div>';
    }).join('');
    box.innerHTML = html;
    setText('cmpUsing', t('cmp_using', { rate: comma(state.airRate), sea: comma(state.seaRate) }));
  }

  /* ---------- 카탈로그 패널 ---------- */
  function catalogPanelHTML() {
    var cards = CATALOG.map(function (p) {
      return '<button type="button" class="p-card" data-action="open" data-id="' + p.id + '" style="--tint:' + p.tint + '">' +
        '<span class="p-emoji" aria-hidden="true">' + p.emoji + '</span>' +
        '<span class="p-body">' +
          '<span class="p-tag">' + esc(p.tag[state.lang]) + '</span>' +
          '<strong class="p-name">' + esc(p.name[state.lang]) + '</strong>' +
          '<span class="p-sum">' + esc(p.summary[state.lang]) + '</span>' +
          '<span class="p-open">' + esc(t('cat_open')) + ' →</span>' +
        '</span>' +
      '</button>';
    }).join('');
    return '' +
      '<section class="head-sec">' +
        '<span class="kicker">' + esc(t('cat_kicker')) + '</span>' +
        '<h1>' + esc(t('cat_title')) + '</h1>' +
        '<p class="lead">' + esc(t('cat_sub')) + '</p>' +
      '</section>' +
      '<div class="cat-grid">' + cards + '</div>' +
      '<p class="cat-terms">' + esc(t('cat_terms')) + '</p>';
  }

  function copyTextFor(id, kind) {
    var p = null;
    for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) p = CATALOG[i];
    if (!p) return '';
    if (kind === 'farm') return farmSmsText(p);
    if (kind === 'pitchEn') return pitchEnText(p);
    if (kind === 'pitchJa') return pitchJaText(p);
    if (kind === 'pointsKo') return pointsText(p, 'ko');
    if (kind === 'pointsEn') return pointsText(p, 'en');
    if (kind === 'pointsJa') return pointsText(p, 'ja');
    return '';
  }

  function copyBlock(kind, title, p) {
    var text = copyTextFor(p.id, kind);
    return '<div class="copy-block">' +
      '<div class="cb-head"><h3>' + esc(title) + '</h3>' +
      '<button type="button" class="copy-btn" data-action="copy" data-kind="' + kind + '" data-id="' + p.id + '">' + esc(t('copy')) + '</button></div>' +
      '<pre class="cb-text">' + esc(text) + '</pre>' +
    '</div>';
  }

  function openModal(id) {
    var p = null;
    for (var i = 0; i < CATALOG.length; i++) if (CATALOG[i].id === id) p = CATALOG[i];
    if (!p) return;
    var modal = document.getElementById('modal');
    var f = FORMS[p.form];
    modal.innerHTML = '<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle">' +
      '<div class="modal-head">' +
        '<span class="p-emoji small" aria-hidden="true" style="--tint:' + p.tint + '">' + p.emoji + '</span>' +
        '<div class="mh-txt"><small>' + esc(p.tag[state.lang]) + '</small><h2 id="modalTitle">' + esc(p.name[state.lang]) + '</h2></div>' +
        '<button type="button" class="mclose" data-action="close-modal" aria-label="' + esc(t('cat_close')) + '">✕</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<p class="m-sum">' + esc(p.summary[state.lang]) + '</p>' +
        '<p class="m-form"><b>' + esc(t('cat_form')) + '</b> ' + esc(f[state.lang]) + ' · ' + esc(f.spec[state.lang]) + '</p>' +
        copyBlock('pointsKo', t('cat_points_ko'), p) +
        copyBlock('pointsEn', t('cat_points_en'), p) +
        copyBlock('pointsJa', t('cat_points_ja'), p) +
        copyBlock('farm', t('cat_farm_title'), p) +
        copyBlock('pitchEn', t('cat_pitch_en_title'), p) +
        copyBlock('pitchJa', t('cat_pitch_ja_title'), p) +
        '<p class="cat-terms">' + esc(t('cat_terms')) + '</p>' +
        '<button type="button" class="btn-use" data-action="use-calc" data-id="' + p.id + '">' + esc(t('cat_use_calc')) + '</button>' +
      '</div>' +
    '</div>';
    modal.hidden = false;
    document.body.classList.add('modal-open');
    var closeBtn = modal.querySelector('.mclose');
    if (closeBtn) closeBtn.focus();
  }
  function closeModal() {
    var modal = document.getElementById('modal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    modal.innerHTML = '';
    document.body.classList.remove('modal-open');
  }

  /* ---------- 체크리스트 패널 ---------- */
  var CHECK_KEYS = ['us', 'jp', 'sea', 'common'];
  function checkCounts() {
    var out = { total: 0, done: 0, by: {} };
    CHECK_KEYS.forEach(function (c) {
      var items = CHECK[c].items;
      var d = 0;
      items.forEach(function (it) { if (state.checks[it.id]) d++; });
      out.by[c] = { done: d, total: items.length };
      out.total += items.length; out.done += d;
    });
    return out;
  }
  function updateCheckUI() {
    if (state.tab !== 'check') return;
    var c = checkCounts();
    setText('chkTotal', t('chk_progress', { done: c.done, total: c.total }));
    CHECK_KEYS.forEach(function (k) {
      var bar = document.querySelector('[data-chk-bar="' + k + '"]');
      var cnt = document.querySelector('[data-chk-count="' + k + '"]');
      var x = c.by[k];
      if (bar) bar.style.width = (x.total ? (x.done / x.total * 100) : 0) + '%';
      if (cnt) cnt.textContent = t('chk_progress', { done: x.done, total: x.total });
    });
  }
  function checkPanelHTML() {
    var cards = CHECK_KEYS.map(function (c) {
      var items = CHECK[c].items.map(function (it) {
        return '<li><label class="chk-item"><input type="checkbox" data-check="' + it.id + '"' + (state.checks[it.id] ? ' checked' : '') + '><span>' + esc(it[state.lang]) + '</span></label></li>';
      }).join('');
      return '<section class="card chk-card" data-chk-card="' + c + '">' +
        '<div class="chk-head"><span class="flag" aria-hidden="true">' + CHECK[c].emoji + '</span>' +
        '<div><h2>' + esc(t('chk_' + c)) + '</h2><p class="sub">' + esc(t('chk_' + c + '_sub')) + '</p></div></div>' +
        '<div class="bar"><i data-chk-bar="' + c + '"></i></div>' +
        '<p class="chk-count" data-chk-count="' + c + '"></p>' +
        '<ul class="chk-list">' + items + '</ul>' +
      '</section>';
    }).join('');
    return '' +
      '<section class="head-sec">' +
        '<span class="kicker">' + esc(t('chk_kicker')) + '</span>' +
        '<h1>' + esc(t('chk_title')) + '</h1>' +
        '<p class="lead">' + esc(t('chk_sub')) + '</p>' +
      '</section>' +
      '<div class="chk-top">' +
        '<p class="chk-total" data-bind="chkTotal"></p>' +
        '<button type="button" class="btn-ghost" data-action="reset-checks">' + esc(t('chk_reset')) + '</button>' +
      '</div>' +
      '<div class="chk-grid">' + cards + '</div>' +
      '<p class="note">' + esc(t('chk_disclaimer')) + '</p>';
  }

  /* ---------- 근거 패널 ---------- */
  function papersPanelHTML() {
    var papers = PAPERS.map(function (x, i) {
      return '<li class="card paper">' +
        '<div class="paper-top"><span class="pnum">' + (i + 1) + '</span><span class="ptag">' + esc(x.tag[state.lang]) + '</span><span class="pyear">' + x.year + '</span></div>' +
        '<h3>' + esc(x.title) + '</h3>' +
        '<p class="authors">' + esc(x.authors) + ' · <i>' + esc(x.journal) + '</i> ' + x.year + '</p>' +
        '<p class="take"><b>' + esc(t('ev_takeaway')) + '</b> ' + esc(x.takeaway[state.lang]) + '</p>' +
        '<a class="doi" href="https://doi.org/' + esc(x.doi) + '" target="_blank" rel="noopener">' + esc(t('ev_doi')) + ' · ' + esc(x.doi) + ' ↗</a>' +
      '</li>';
    }).join('');
    var oss = OSS.map(function (o) {
      return '<div class="card oss">' +
        '<div class="oss-top"><a href="https://github.com/' + esc(o.repo) + '" target="_blank" rel="noopener"><b>' + esc(o.repo) + '</b></a><span class="lang-tag">' + esc(o.lang) + '</span></div>' +
        '<p class="oss-what">' + esc(o.what[state.lang]) + '</p>' +
        '<p class="oss-use"><b>' + esc(t('ev_use')) + '</b> ' + esc(o.use[state.lang]) + '</p>' +
      '</div>';
    }).join('');
    return '' +
      '<section class="head-sec">' +
        '<span class="kicker">' + esc(t('ev_kicker')) + '</span>' +
        '<h1>' + esc(t('ev_title')) + '</h1>' +
        '<p class="lead">' + esc(t('ev_sub')) + '</p>' +
      '</section>' +
      '<h2 class="sec-h">' + esc(t('ev_papers')) + '</h2>' +
      '<ol class="papers">' + papers + '</ol>' +
      '<h2 class="sec-h">' + esc(t('ev_oss')) + '</h2>' +
      '<div class="oss-grid">' + oss + '</div>' +
      '<p class="note">' + esc(t('ev_note')) + '</p>';
  }

  /* ---------- 렌더 ---------- */
  function renderPanel() {
    var panel = document.getElementById('panel');
    if (!panel) return;
    if (state.tab === 'calc') {
      panel.innerHTML = calcPanelHTML();
      updateCalc();
    } else if (state.tab === 'catalog') {
      panel.innerHTML = catalogPanelHTML();
    } else if (state.tab === 'check') {
      panel.innerHTML = checkPanelHTML();
      updateCheckUI();
    } else {
      panel.innerHTML = papersPanelHTML();
    }
    panel.setAttribute('data-tab', state.tab);
  }
  function renderAll() {
    applyStatic();
    renderPanel();
  }

  /* ---------- 복사 ---------- */
  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1800);
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }
  function copyWithFeedback(text, btn) {
    function done() {
      toast(t('copy_done'));
      if (btn) {
        btn.textContent = t('copy_done');
        btn.classList.add('done');
        setTimeout(function () { btn.textContent = t('copy'); btn.classList.remove('done'); }, 1500);
      }
    }
    function fail() { toast(t('copy_fail')); }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(function () { if (fallbackCopy(text)) done(); else fail(); });
    } else if (fallbackCopy(text)) done(); else fail();
  }

  /* ---------- 이벤트 ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) {
      if (e.target && e.target.id === 'modal') closeModal();
      return;
    }
    var act = el.getAttribute('data-action');
    if (act === 'lang') {
      var lang = el.getAttribute('data-lang');
      if (!STR[lang] || lang === state.lang) return;
      state.lang = lang; save(); closeModal(); renderAll();
    } else if (act === 'tab') {
      var tab = el.getAttribute('data-tab');
      if (TABS.indexOf(tab) < 0) return;
      state.tab = tab; save(); closeModal(); renderAll();
      window.scrollTo(0, 0);
    } else if (act === 'platform') {
      var pf = el.getAttribute('data-platform');
      if (!PLATFORMS[pf] || pf === state.platform) return;
      state.platform = pf; save(); renderPanel();
    } else if (act === 'form') {
      var fm = el.getAttribute('data-form');
      if (!FORMS[fm] || fm === state.form) return;
      state.form = fm; save(); renderPanel();
    } else if (act === 'ship') {
      var sh = el.getAttribute('data-ship');
      if (state.ship === sh) return;
      state.ship = sh; save(); renderPanel();
    } else if (act === 'open') {
      openModal(el.getAttribute('data-id'));
    } else if (act === 'close-modal') {
      closeModal();
    } else if (act === 'copy') {
      e.preventDefault();
      var text = copyTextFor(el.getAttribute('data-id'), el.getAttribute('data-kind'));
      copyWithFeedback(text, el);
    } else if (act === 'use-calc') {
      var pid = el.getAttribute('data-id');
      for (var i = 0; i < CATALOG.length; i++) {
        if (CATALOG[i].id === pid) state.form = CATALOG[i].form;
      }
      state.tab = 'calc'; save(); closeModal(); renderAll(); window.scrollTo(0, 0);
    } else if (act === 'reset-checks') {
      state.checks = {}; save(); renderPanel();
    }
  });

  document.addEventListener('input', function (e) {
    var inp = e.target.closest ? e.target.closest('[data-input]') : null;
    if (!inp) return;
    var key = inp.getAttribute('data-input');
    var v = parseFloat(String(inp.value).replace(',', '.'));
    if (!isFinite(v) || v < 0) v = 0;
    if (key === 'wholesale') state.wholesale[state.form] = v;
    else if (key === 'price') state.platforms[state.platform].price = v;
    else if (key === 'feePct') state.platforms[state.platform].feePct = Math.min(v, 99);
    else if (key === 'roas') state.platforms[state.platform].roas = v < 0.1 ? 0.1 : v;
    else if (key === 'airRate') state.airRate = v;
    else if (key === 'seaRate') state.seaRate = v;
    else if (key === 'qty') state.qty = Math.round(v);
    save();
    updateCalc();
  });

  document.addEventListener('change', function (e) {
    var cb = e.target.closest ? e.target.closest('[data-check]') : null;
    if (!cb) return;
    var id = cb.getAttribute('data-check');
    if (cb.checked) state.checks[id] = true; else delete state.checks[id];
    save();
    updateCheckUI();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });

  /* ---------- 시작 ---------- */
  function init() {
    loadState();
    renderAll();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
