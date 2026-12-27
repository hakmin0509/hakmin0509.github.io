#!/usr/bin/env python3
"""앱 허브(apps/index.html) — 반도체 논리회로 & RTL 설계 스튜디오 카드·카운트·sitemap 검증"""
import os, re, sys, xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path('/workspace/hakmin0509.github.io-repo')
HUB = REPO / 'apps/index.html'
SITEMAP = REPO / 'sitemap.xml'
TESTDIR = Path('/workspace/projects/logic-verilog-lab/assets/test'); TESTDIR.mkdir(parents=True, exist_ok=True)
results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra else ''), flush=True)

html = HUB.read_text(encoding='utf-8')
sm = SITEMAP.read_text(encoding='utf-8')
check('H1 카드 존재', '반도체 논리회로 &amp; RTL 설계 스튜디오' in html and 'data-logic-verilog-lab="1"' in html)
check('H2 앱 링크', 'https://hakmin0509.github.io/logic-verilog-lab/' in html)
check('H3 소개 링크', 'https://hakmin0509.github.io/logic-verilog-lab/intro.html' in html)
check('H4 허브 아이콘 파일', (REPO / 'apps/icons/logic-verilog-lab.png').exists() and (REPO / 'apps/icons/logic-verilog-lab.png').stat().st_size > 1000)
check('H5 meta description에 앱 이름', '반도체 논리회로 &amp; RTL 설계 스튜디오' in re.search(r'<meta name="description" content="([^"]*)"', html).group(1))
check('H6 sitemap 2건 추가', sm.count('logic-verilog-lab/') >= 2 and 'logic-verilog-lab/intro.html' in sm)
try:
    root = ET.fromstring(sm)
    urls = [e.text for e in root.iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
    check('H7 sitemap XML 유효', 'https://hakmin0509.github.io/logic-verilog-lab/' in urls and 'https://hakmin0509.github.io/logic-verilog-lab/intro.html' in urls, len(urls))
except Exception as e:
    check('H7 sitemap XML 유효', False, str(e))
check('H8 sitemap 중복 없음', len(re.findall(r'<loc>([^<]+)</loc>', sm)) == len(set(re.findall(r'<loc>([^<]+)</loc>', sm))))

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900})
        pg = ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(HUB.as_uri(), wait_until='load'); pg.wait_for_timeout(400)
        dom = pg.evaluate("""() => { const cards = Array.from(document.querySelectorAll('article.app')); const cats = {}; cards.forEach(c => cats[c.dataset.cat] = (cats[c.dataset.cat]||0)+1); return {total: cards.length, cats}; }""")
        chips = pg.evaluate("""() => { const o = {}; document.querySelectorAll('#filters .chip').forEach(c => o[c.dataset.filter] = +c.querySelector('.n').textContent); return o; }""")
        check('H9 DOM 카드 수 = 전체 칩', chips['all'] == dom['total'], f"{chips['all']} vs {dom['total']}")
        for k in ['health', 'learn', 'util', 'biz']:
            check(f'H10 카테고리 {k} 칩 = DOM', chips[k] == dom['cats'].get(k, 0), f"{chips[k]} vs {dom['cats'].get(k,0)}")
        check('H11 og:description 총 수', f"직접 만든 앱 {dom['total']}개" in html)
        check('H11b lead 총 수', f"지금까지 만든 {dom['total']}개 앱입니다" in html)
        card = pg.locator('article.app[data-logic-verilog-lab="1"]')
        check('H12 카드 1개', card.count() == 1, card.count())
        check('H13 카드 카테고리 learn(학습/코칭)', card.get_attribute('data-cat') == 'learn')
        card.scroll_into_view_if_needed(); pg.wait_for_timeout(500)
        ok = pg.evaluate("""() => { const i = document.querySelector('article[data-logic-verilog-lab] img.app-icon'); return i && i.complete && i.naturalWidth > 0; }""")
        check('H14 카드 아이콘 로드', ok)
        hrefs = card.locator('a').evaluate_all("els => els.map(e => e.getAttribute('href'))")
        check('H15 카드 버튼 2개 링크', hrefs == ['https://hakmin0509.github.io/logic-verilog-lab/', 'https://hakmin0509.github.io/logic-verilog-lab/intro.html'], hrefs)
        pg.click('#filters .chip[data-filter="learn"]'); pg.wait_for_timeout(200)
        vis = pg.evaluate("() => Array.from(document.querySelectorAll('.app')).filter(a => !a.hidden).length")
        check('H16 learn 필터 표시 수', vis == dom['cats']['learn'], f"{vis} vs {dom['cats']['learn']}")
        check('H17 learn 필터 후 내 카드 보임', pg.locator('article.app[data-logic-verilog-lab="1"]').is_visible())
        pg.click('#filters .chip[data-filter="all"]'); pg.wait_for_timeout(200)
        vis = pg.evaluate("() => Array.from(document.querySelectorAll('.app')).filter(a => !a.hidden).length")
        check('H18 전체 필터 표시 수', vis == dom['total'])
        check('H19 허브 콘솔 에러 0', len(errs) == 0, errs[:3])
        for w in (1440, 390, 320):
            pg.set_viewport_size({'width': w, 'height': 800}); pg.wait_for_timeout(150)
            o = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            check(f'H20 {w}px 허브 넘침 0', o <= 0, o)
        ctx.close(); b.close()
finally:
    pass
passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== HUB RESULT: {passed}/{len(results)} PASS (전체 {dom["total"]} · 학습/코칭 {dom["cats"].get("learn")}) ===')
(TESTDIR / 'hub-test.log').write_text('\n'.join(('PASS ' if ok else 'FAIL ') + n + ((' :: ' + str(x)) if x else '') for n, ok, x in results) + f'\n=== {passed}/{len(results)} PASS ===\n', encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
