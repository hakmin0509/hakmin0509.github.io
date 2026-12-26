#!/usr/bin/env python3
"""세계 주유소 기름값 랩 — 데이터셋 생성.

원본: GlobalPetrolPrices.com 2026-12-21 스냅샷(gpp_gasoline_20261221.json / gpp_diesel_20261221.json).
브리프에 명시된 앵커 값(한국·일본·미국·대만·칠레·핀란드·스위스·덴마크·이탈리아·프랑스·영국·독일·
쿠웨이트·알제리·바레인·말레이시아)은 브리프 값을 우선 적용한다.
"""
import json
from pathlib import Path

TMP = Path('/workspace/tmp')
OUT = Path('/workspace/tmp-fuel/app-data.js')

gas = {o['slug']: o['usd'] for o in json.load(open(TMP / 'gpp_gasoline_20261221.json', encoding='utf-8'))}
diesel = {o['slug']: o['usd'] for o in json.load(open(TMP / 'gpp_diesel_20261221.json', encoding='utf-8'))}

ASIA, EU, AM, MEA, OC = 'asia', 'europe', 'americas', 'mea', 'oceania'

# (slug, iso2, 한국어, English, 대륙, 세금비중%, 1인당GDP USD)
ROWS = [
    # ── 아시아 ──────────────────────────────
    ('Hong-Kong', 'HK', '홍콩', 'Hong Kong', ASIA, None, 54000),
    ('Singapore', 'SG', '싱가포르', 'Singapore', ASIA, None, 88000),
    ('South-Korea', 'KR', '한국', 'South Korea', ASIA, 46, 33000),
    ('Japan', 'JP', '일본', 'Japan', ASIA, 42, 33000),
    ('Taiwan', 'TW', '대만', 'Taiwan', ASIA, None, 34000),
    ('China', 'CN', '중국', 'China', ASIA, 40, 12600),
    ('India', 'IN', '인도', 'India', ASIA, 50, 2700),
    ('Vietnam', 'VN', '베트남', 'Vietnam', ASIA, None, 4300),
    ('Thailand', 'TH', '태국', 'Thailand', ASIA, None, 7300),
    ('Indonesia', 'ID', '인도네시아', 'Indonesia', ASIA, None, 4900),
    ('Philippines', 'PH', '필리핀', 'Philippines', ASIA, None, 3700),
    ('Malaysia', 'MY', '말레이시아', 'Malaysia', ASIA, None, 12000),
    ('Pakistan', 'PK', '파키스탄', 'Pakistan', ASIA, None, 1600),
    ('Kazakhstan', 'KZ', '카자흐스탄', 'Kazakhstan', ASIA, None, 13000),
    ('Azerbaijan', 'AZ', '아제르바이잔', 'Azerbaijan', ASIA, None, 7800),
    ('Uzbekistan', 'UZ', '우즈베키스탄', 'Uzbekistan', ASIA, None, 2700),
    ('Sri-Lanka', 'LK', '스리랑카', 'Sri Lanka', ASIA, None, 3800),
    ('Cambodia', 'KH', '캄보디아', 'Cambodia', ASIA, None, 2600),
    ('Mongolia', 'MN', '몽골', 'Mongolia', ASIA, None, 5800),
    ('Bangladesh', 'BD', '방글라데시', 'Bangladesh', ASIA, None, 2700),
    ('Nepal', 'NP', '네팔', 'Nepal', ASIA, None, 1400),
    ('Burma-Myanmar', 'MM', '미얀마', 'Myanmar', ASIA, None, 1200),
    ('Laos', 'LA', '라오스', 'Laos', ASIA, None, 2000),
    ('Georgia', 'GE', '조지아', 'Georgia', ASIA, None, 8000),
    ('Armenia', 'AM', '아르메니아', 'Armenia', ASIA, None, 8500),
    ('Maldives', 'MV', '몰디브', 'Maldives', ASIA, None, None),
    ('Bhutan', 'BT', '부탄', 'Bhutan', ASIA, None, None),
    # ── 유럽 ──────────────────────────────
    ('Norway', 'NO', '노르웨이', 'Norway', EU, 55, 88000),
    ('Finland', 'FI', '핀란드', 'Finland', EU, 55, 52000),
    ('Netherlands', 'NL', '네덜란드', 'Netherlands', EU, 56, 63000),
    ('Switzerland', 'CH', '스위스', 'Switzerland', EU, 48, 95000),
    ('Denmark', 'DK', '덴마크', 'Denmark', EU, 55, 68000),
    ('Italy', 'IT', '이탈리아', 'Italy', EU, 55, 39000),
    ('France', 'FR', '프랑스', 'France', EU, 55, 44000),
    ('United-Kingdom', 'GB', '영국', 'United Kingdom', EU, 55, 49000),
    ('Germany', 'DE', '독일', 'Germany', EU, 54, 54000),
    ('Greece', 'GR', '그리스', 'Greece', EU, 52, 24000),
    ('Portugal', 'PT', '포르투갈', 'Portugal', EU, 52, 29000),
    ('Ireland', 'IE', '아일랜드', 'Ireland', EU, 52, 105000),
    ('Belgium', 'BE', '벨기에', 'Belgium', EU, 54, 54000),
    ('Sweden', 'SE', '스웨덴', 'Sweden', EU, 52, 56000),
    ('Austria', 'AT', '오스트리아', 'Austria', EU, 50, 56000),
    ('Spain', 'ES', '스페인', 'Spain', EU, 48, 34000),
    ('Czech-Republic', 'CZ', '체코', 'Czechia', EU, 48, 30000),
    ('Poland', 'PL', '폴란드', 'Poland', EU, 48, 23000),
    ('Hungary', 'HU', '헝가리', 'Hungary', EU, 50, 22000),
    ('Russia', 'RU', '러시아', 'Russia', EU, 20, 14000),
    ('Turkey', 'TR', '튀르키예', 'Turkey', EU, 50, 15000),
    ('Ukraine', 'UA', '우크라이나', 'Ukraine', EU, None, 5500),
    ('Romania', 'RO', '루마니아', 'Romania', EU, 48, 19000),
    ('Bulgaria', 'BG', '불가리아', 'Bulgaria', EU, None, 16000),
    ('Croatia', 'HR', '크로아티아', 'Croatia', EU, None, 22000),
    ('Serbia', 'RS', '세르비아', 'Serbia', EU, None, 12000),
    ('Slovakia', 'SK', '슬로바키아', 'Slovakia', EU, None, 24000),
    ('Slovenia', 'SI', '슬로베니아', 'Slovenia', EU, None, 32000),
    ('Estonia', 'EE', '에스토니아', 'Estonia', EU, None, 30000),
    ('Lithuania', 'LT', '리투아니아', 'Lithuania', EU, None, 28000),
    ('Iceland', 'IS', '아이슬란드', 'Iceland', EU, None, 80000),
    # ── 아메리카 ────────────────────────────
    ('USA', 'US', '미국', 'United States', AM, 15, 82000),
    ('Canada', 'CA', '캐나다', 'Canada', AM, 35, 54000),
    ('Mexico', 'MX', '멕시코', 'Mexico', AM, None, 14000),
    ('Brazil', 'BR', '브라질', 'Brazil', AM, 30, 10000),
    ('Argentina', 'AR', '아르헨티나', 'Argentina', AM, None, 14000),
    ('Chile', 'CL', '칠레', 'Chile', AM, None, 17000),
    ('Colombia', 'CO', '콜롬비아', 'Colombia', AM, None, 8000),
    ('Peru', 'PE', '페루', 'Peru', AM, None, 8000),
    ('Venezuela', 'VE', '베네수엘라', 'Venezuela', AM, 0, 3500),
    ('Bolivia', 'BO', '볼리비아', 'Bolivia', AM, None, 3800),
    ('Ecuador', 'EC', '에콰도르', 'Ecuador', AM, None, 6500),
    ('Uruguay', 'UY', '우루과이', 'Uruguay', AM, None, 22000),
    ('Costa-Rica', 'CR', '코스타리카', 'Costa Rica', AM, None, 16000),
    ('Panama', 'PA', '파나마', 'Panama', AM, None, 19000),
    ('Guatemala', 'GT', '과테말라', 'Guatemala', AM, None, 6000),
    ('Paraguay', 'PY', '파라과이', 'Paraguay', AM, None, 6000),
    ('Jamaica', 'JM', '자메이카', 'Jamaica', AM, None, 7000),
    ('Dominican-Republic', 'DO', '도미니카공화국', 'Dominican Republic', AM, None, 11000),
    ('Trinidad-and-Tobago', 'TT', '트리니다드토바고', 'Trinidad and Tobago', AM, None, None),
    # ── 중동·아프리카 ───────────────────────
    ('Libya', 'LY', '리비아', 'Libya', MEA, 0, 7300),
    ('Iran', 'IR', '이란', 'Iran', MEA, 0, 4500),
    ('Angola', 'AO', '앙골라', 'Angola', MEA, None, 2500),
    ('Algeria', 'DZ', '알제리', 'Algeria', MEA, None, 5000),
    ('Kuwait', 'KW', '쿠웨이트', 'Kuwait', MEA, None, 32000),
    ('Turkmenistan', 'TM', '투르크메니스탄', 'Turkmenistan', MEA, None, 9000),
    ('Egypt', 'EG', '이집트', 'Egypt', MEA, None, 3500),
    ('Iraq', 'IQ', '이라크', 'Iraq', MEA, None, 5500),
    ('Qatar', 'QA', '카타르', 'Qatar', MEA, 0, 80000),
    ('Saudi-Arabia', 'SA', '사우디아라비아', 'Saudi Arabia', MEA, 0, 30000),
    ('Oman', 'OM', '오만', 'Oman', MEA, None, 20000),
    ('Bahrain', 'BH', '바레인', 'Bahrain', MEA, None, 28000),
    ('United-Arab-Emirates', 'AE', '아랍에미리트', 'United Arab Emirates', MEA, None, 49000),
    ('Israel', 'IL', '이스라엘', 'Israel', MEA, 55, 54000),
    ('Nigeria', 'NG', '나이지리아', 'Nigeria', MEA, None, 2100),
    ('Tunisia', 'TN', '튀니지', 'Tunisia', MEA, None, 4000),
    ('Ethiopia', 'ET', '에티오피아', 'Ethiopia', MEA, None, 1300),
    ('Lebanon', 'LB', '레바논', 'Lebanon', MEA, None, 4500),
    ('Jordan', 'JO', '요르단', 'Jordan', MEA, None, 4500),
    ('Morocco', 'MA', '모로코', 'Morocco', MEA, None, 4000),
    ('South-Africa', 'ZA', '남아프리카공화국', 'South Africa', MEA, None, 6000),
    ('Kenya', 'KE', '케냐', 'Kenya', MEA, None, 2100),
    ('Democratic-Republic-of-the-Congo', 'CD', '콩고민주공화국', 'DR Congo', MEA, None, 700),
    ('Ghana', 'GH', '가나', 'Ghana', MEA, None, 2200),
    ('Tanzania', 'TZ', '탄자니아', 'Tanzania', MEA, None, 1200),
    ('Sudan', 'SD', '수단', 'Sudan', MEA, None, 1000),
    ('Senegal', 'SN', '세네갈', 'Senegal', MEA, None, 1800),
    ('Madagascar', 'MG', '마다가스카르', 'Madagascar', MEA, None, 500),
    ('Botswana', 'BW', '보츠와나', 'Botswana', MEA, None, 7000),
    ('Namibia', 'NA', '나미비아', 'Namibia', MEA, None, 4500),
    ('Malawi', 'MW', '말라위', 'Malawi', MEA, None, 600),
    # ── 오세아니아 ──────────────────────────
    ('Australia', 'AU', '호주', 'Australia', OC, 35, 65000),
    ('New-Zealand', 'NZ', '뉴질랜드', 'New Zealand', OC, 45, 48000),
    ('Fiji', 'FJ', '피지', 'Fiji', OC, None, 6000),
]

# 브리프 명시 앵커 값(2026-12-21 / 11-30 기준 반영) — 휘발유 USD/L
OVERRIDE_GAS = {
    'South-Korea': 1.26,   # 브리프: 약 $1.23~1.30/L · 원화 1,680~1,750원대
    'Japan': 1.06,
    'USA': 1.01,
    'Taiwan': 0.99,
    'Chile': 1.51,
    'Finland': 2.29,
    'Switzerland': 2.19,
    'Denmark': 2.13,
    'Italy': 2.09,
    'France': 2.07,
    'United-Kingdom': 2.05,
    'Germany': 2.02,
    'Kuwait': 0.338,
    'Algeria': 0.340,
    'Bahrain': 0.655,
    'Malaysia': 0.839,
}

out = []
missing = []
for slug, iso, ko, en, region, tax, gdp in ROWS:
    if slug not in gas:
        missing.append(slug)
        continue
    g = OVERRIDE_GAS.get(slug, gas[slug])
    d = diesel.get(slug)
    out.append({
        'id': iso.lower(), 'iso': iso, 'ko': ko, 'en': en, 'region': region,
        'gas': round(g, 3),
        'diesel': (round(d, 3) if d is not None else None),
        'tax': tax, 'gdp': gdp,
    })

if missing:
    raise SystemExit('missing slugs: %s' % missing)

assert len({o['iso'] for o in out}) == len(out), 'duplicate iso code'
ids = {o['iso'] for o in out}
for need in ('KR', 'HK', 'US', 'SA', 'LY'):
    assert need in ids, need

js = '/* 세계 주유소 기름값 랩 — 국가별 유가 데이터 (GlobalPetrolPrices.com, 2026-12-21 기준)\n' \
     '   gas · diesel: USD / L · tax: 유류세 비중 참고 추정치(%) · gdp: 1인당 GDP 참고 추정치(USD) */\n'
js += 'var WORLD_AVG = 1.45;\n'
js += 'var WORLD_AVG_DIESEL = 1.53;\n'
js += 'var DATA_DATE = "2026-12-21";\n'
js += 'var COUNTRY_TOTAL = 171;\n'
js += 'var REGIONS = [\n'
js += '  { id: "asia", name: "아시아" },\n'
js += '  { id: "europe", name: "유럽" },\n'
js += '  { id: "americas", name: "아메리카" },\n'
js += '  { id: "mea", name: "중동·아프리카" },\n'
js += '  { id: "oceania", name: "오세아니아" }\n'
js += '];\n'
js += 'var COUNTRIES = ' + json.dumps(out, ensure_ascii=False, indent=None, separators=(',', ':')) + ';\n'

OUT.write_text(js, encoding='utf-8')

# 요약 검증 출력
s = sorted(out, key=lambda o: -o['gas'])
print('countries:', len(out))
print('top5 :', [(o['ko'], o['gas']) for o in s[:6]])
print('bottom5:', [(o['ko'], o['gas']) for o in s[-6:]][::-1])
kr = next(o for o in out if o['iso'] == 'KR')
print('KR:', kr)
print('ratio max/min:', round(s[0]['gas'] / s[-1]['gas'], 1))
print('regions:', {r: sum(1 for o in out if o['region'] == r) for r in ['asia', 'europe', 'americas', 'mea', 'oceania']})
print('no diesel:', [o['ko'] for o in out if o['diesel'] is None])
print('with gdp:', sum(1 for o in out if o['gdp']))
print('ultra<0.5:', sum(1 for o in out if o['gas'] < 0.5), 'low<1.0:', sum(1 for o in out if 0.5 <= o['gas'] < 1.0),
      'mid:', sum(1 for o in out if 1.0 <= o['gas'] < 2.0), 'high>=2.0:', sum(1 for o in out if o['gas'] >= 2.0))
