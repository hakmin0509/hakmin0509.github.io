#!/usr/bin/env python3
"""세계 주유소 기름값 랩 — 라이브(GitHub Pages) 검증 + 필수 스크린샷"""
import json, os, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = 'https://hakmin0509.github.io/world-fuel-lab/'
HUB = 'https://hakmin0509.github.io/apps/'
LIVE = Path('/workspace/projects/world-fuel-lab/assets/live'); LIVE.mkdir(parents=True, exist_ok=True)
TEST = Path('/workspace/projects/world-fuel-lab/assets/test'); TEST.mkdir(parents=True, exist_ok=True)
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra)); print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
        pg = ctx.new_page(); errs = []; bad = []; ext = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('response', lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)
        pg.on('request', lambda r: ext.append(r.url) if r.url.startswith('http') and 'hakmin0509.github.io' not in r.url else None)
        resp = pg.goto(BASE, wait_until='networkidle')
        check('L1 라이브 HTTP 200', resp.status == 200, resp.status)
        pg.wait_for_selector('html[data-ready="1"]', timeout=20000); pg.wait_for_timeout(400)
        check('L2 라이브 카드 111', pg.locator('#countryList .country-card').count() == 111)
        check('L3 라이브 요약', '$4.43' in pg.locator('#factsGas').inner_text() and '193배' in pg.locator('#factsGas').inner_text())
        check('L4 라이브 첫 카드 홍콩', pg.locator('#countryList .cc-name').first.inner_text() == '홍콩')
        # SW
        sw = pg.evaluate("""async () => { const reg = await navigator.serviceWorker.ready; return { scope: reg.scope, active: !!reg.active, state: reg.active ? reg.active.state : null, script: reg.active ? reg.active.scriptURL : null }; }""")
        check('L5 라이브 SW active', sw['active'] and sw['state'] == 'activated' and sw['script'].endswith('/world-fuel-lab/sw.js'), sw)
        pg.reload(wait_until='networkidle'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(500)
        ctl = pg.evaluate("!!navigator.serviceWorker.controller")
        check('L6 라이브 SW가 페이지 제어', ctl)
        check('L7 캐시 존재', pg.evaluate("async () => (await caches.keys()).includes('world-fuel-lab-v1')"))
        # 기능 스모크
        pg.fill('#searchInput', '한국'); pg.wait_for_timeout(150)
        check('L8 검색', pg.locator('#countryList .country-card').count() == 1)
        pg.click('#searchClear'); pg.wait_for_timeout(120)
        pg.click('#regionChips .chip[data-region="europe"]'); pg.wait_for_timeout(150)
        check('L9 유럽 31개국', pg.locator('#countryList .country-card').count() == 31)
        pg.click('#regionChips .chip[data-region="all"]'); pg.wait_for_timeout(120)
        pg.fill('#fxInput', '1500'); pg.wait_for_timeout(150)
        check('L10 환율 반영', '₩1,890/L' in pg.locator('.country-card[data-iso="KR"]').inner_text())
        pg.fill('#fxInput', '1400'); pg.wait_for_timeout(120)
        pg.click('#viewTableBtn'); pg.wait_for_timeout(150)
        check('L11 목록표 111행', pg.locator('#countryTableBody tr').count() == 111)
        pg.click('#viewCardBtn'); pg.wait_for_timeout(120)
        with pg.expect_download() as dl:
            pg.click('#btnCsv')
        cp = TEST / 'live-export.csv'; dl.value.save_as(str(cp))
        raw = cp.read_bytes()
        check('L12 CSV BOM·112행', raw[:3] == b'\xef\xbb\xbf' and len(raw.decode('utf-8-sig').strip().split('\n')) == 112)
        pg.click('#fuelDieselBtn'); pg.wait_for_timeout(150)
        check('L13 경유 110개국', pg.locator('#countryList .country-card').count() == 110)
        pg.click('#fuelGasBtn'); pg.wait_for_timeout(150)
        pg.reload(wait_until='networkidle'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(600)
        pg.screenshot(path=str(LIVE / 'live-desktop-1440.png'))
        pg.click('#tab-mycar'); pg.wait_for_timeout(200)
        check('L14 계산기 50L 한국 ₩88,200', '₩88,200' in pg.locator('#compareList .cmp-row[data-iso="KR"]').inner_text())
        pg.screenshot(path=str(LIVE / 'live-mycar-1440.png'))
        pg.fill('#logDate', '2026-12-26'); pg.fill('#logStation', '라이브 점검 주유소'); pg.fill('#logLiters', '40'); pg.fill('#logPrice', '1680'); pg.fill('#logKm', '500')
        pg.click('#btnAddLog'); pg.wait_for_timeout(200)
        check('L15 장부 추가', pg.locator('#logList .log-item').count() == 1)
        pg.reload(wait_until='networkidle'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(300)
        pg.click('#tab-mycar'); pg.wait_for_timeout(200)
        check('L16 새로고침 유지', pg.locator('#logList .log-item').count() == 1)
        did = pg.locator('#logList [data-del]').get_attribute('data-del')
        pg.click(f'#logList [data-del="{did}"]'); pg.wait_for_timeout(200)
        check('L17 삭제', pg.locator('#logList .log-item').count() == 0)
        pg.click('#tab-causes'); pg.wait_for_timeout(200)
        check('L18 시뮬레이터·세금표', pg.locator('#simUsd').inner_text() == '$1.17' and pg.locator('#taxList .tax-row').count() == 37)
        pg.click('.preset-row .chip[data-preset="oil"]'); pg.wait_for_timeout(120)
        check('L19 프리셋', pg.locator('#simUsd').inner_text() == '$0.05')
        pg.click('.preset-row .chip[data-preset="kr"]'); pg.wait_for_timeout(120)
        pg.screenshot(path=str(LIVE / 'live-causes-1440.png'))
        pg.click('#tab-sources'); pg.wait_for_timeout(200)
        check('L20 출처 탭', 'GlobalPetrolPrices.com' in pg.locator('#panel-sources').inner_text() and 'GeiserX/Pumperly' in pg.locator('#panel-sources').inner_text())
        pg.click('#tab-ranking'); pg.wait_for_timeout(150)
        pg.click('#viewTableBtn'); pg.wait_for_timeout(200)
        pg.evaluate("() => document.querySelector('#countryTableWrap').scrollIntoView()"); pg.wait_for_timeout(300)
        pg.screenshot(path=str(LIVE / 'live-table-1440.png'))
        pg.click('#viewCardBtn'); pg.wait_for_timeout(120)
        check('L21 콘솔·페이지 에러 0', len(errs) == 0, errs[:3])
        check('L22 4xx/5xx 응답 0', len(bad) == 0, bad[:3])
        check('L23 외부 도메인 요청 0', len(ext) == 0, ext[:3])
        # manifest / sw
        man = pg.evaluate("async () => (await fetch('./manifest.json')).json()")
        check('L24 라이브 manifest', man.get('name', '').startswith('세계 주유소 기름값 랩') and man.get('theme_color') == '#0F766E')
        ctx.close()

        # 모바일 라이브
        ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        m = ctx2.new_page(); merrs = []
        m.on('console', lambda x: merrs.append(x.text) if x.type == 'error' else None)
        m.on('pageerror', lambda e: merrs.append(str(e)))
        r2 = m.goto(BASE, wait_until='networkidle'); m.wait_for_selector('html[data-ready="1"]'); m.wait_for_timeout(400)
        check('L25 모바일 라이브 200·카드 111', r2.status == 200 and m.locator('#countryList .country-card').count() == 111)
        check('L26 모바일 하단 탭 바 보임', m.locator('.tabbar').is_visible() and not m.locator('.tabs').is_visible())
        check('L27 모바일 넘침 0', m.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
        m.screenshot(path=str(LIVE / 'live-mobile-390.png'))
        m.evaluate("() => document.querySelector('#countryList').scrollIntoView()"); m.wait_for_timeout(300)
        m.screenshot(path=str(LIVE / 'live-mobile-cards-390.png'))
        m.click('#btab-mycar'); m.wait_for_timeout(250)
        m.screenshot(path=str(LIVE / 'live-mobile-mycar-390.png'))
        check('L28 모바일 콘솔 에러 0', len(merrs) == 0, merrs[:3])
        ctx2.close()

        # 소개 페이지 라이브
        ctx3 = b.new_context(viewport={'width': 1440, 'height': 900})
        pg3 = ctx3.new_page(); errs3 = []
        pg3.on('console', lambda x: errs3.append(x.text) if x.type == 'error' else None)
        pg3.on('pageerror', lambda e: errs3.append(str(e)))
        r3 = pg3.goto(BASE + 'intro.html', wait_until='networkidle'); pg3.wait_for_timeout(300)
        check('L29 소개 페이지 200', r3.status == 200, r3.status)
        n_img = pg3.locator('img').count()
        for k in range(n_img):
            pg3.locator('img').nth(k).scroll_into_view_if_needed(); pg3.wait_for_timeout(60)
        pg3.wait_for_timeout(500)
        pg3.evaluate("window.scrollTo(0,0)"); pg3.wait_for_timeout(200)
        imgs = pg3.evaluate("() => Array.from(document.images).map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0}))")
        check('L30 소개 이미지 전부 로드', all(i['ok'] for i in imgs) and len(imgs) >= 10, [i['src'] for i in imgs if not i['ok']])
        check('L31 소개 h1·섹션', pg3.locator('h1').count() == 1 and pg3.locator('main > section').count() >= 8)
        check('L32 소개 넘침 0', pg3.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
        pg3.screenshot(path=str(LIVE / 'live-intro-1440.png'))
        pg3.screenshot(path=str(TEST / 'live-intro-full-1440.png'), full_page=True)
        pg3.click('a.btn-primary[href="./"]'); pg3.wait_for_selector('html[data-ready="1"]', timeout=20000)
        check('L33 소개→앱 이동', '세계 유가 랭킹' in pg3.locator('#panel-ranking').inner_text())
        check('L34 소개 콘솔 에러 0', len(errs3) == 0, errs3[:3])
        ctx3.close()

        # 허브 라이브
        ctx4 = b.new_context(viewport={'width': 1440, 'height': 900})
        ph = ctx4.new_page()
        r4 = ph.goto(HUB, wait_until='networkidle'); ph.wait_for_timeout(300)
        check('L35 허브 라이브 200', r4.status == 200, r4.status)
        dom = ph.evaluate("() => ({total: document.querySelectorAll('.app').length, util: document.querySelectorAll('.app[data-cat=\"util\"]').length, all: +document.querySelector('#filters .chip[data-filter=\"all\"] .n').textContent, utilChip: +document.querySelector('#filters .chip[data-filter=\"util\"] .n').textContent})")
        check('L36 허브 카드·칩 일치', dom['total'] == dom['all'] and dom['util'] == dom['utilChip'], dom)
        card = ph.locator('article.app[data-world-fuel-lab="1"]')
        check('L37 허브에 내 카드', card.count() == 1)
        card.scroll_into_view_if_needed(); ph.wait_for_timeout(500)
        card.screenshot(path=str(LIVE / 'live-hub-card-1440.png'))
        ok = ph.evaluate("() => { const i = document.querySelector('article[data-world-fuel-lab] img.app-icon'); return i && i.complete && i.naturalWidth > 0; }")
        check('L38 허브 카드 아이콘 로드', ok)
        ctx4.close(); b.close()
finally:
    pass
passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== LIVE RESULT: {passed}/{len(results)} PASS ===')
Path('/workspace/projects/world-fuel-lab/assets/test/live-test.log').write_text(
    "\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(x)) if x else "") for n, ok, x in results) + f"\n=== {passed}/{len(results)} PASS ===\n", encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
