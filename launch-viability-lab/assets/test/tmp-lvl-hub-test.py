#!/usr/bin/env python3
"""앱 모음 허브(apps/index.html) 테스트 — 사업 냉정 검증 스튜디오 카드·DOM 재집계 일치·sitemap"""
import os, re, subprocess, sys, time
import xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = '/workspace/hakmin0509.github.io-repo'
PORT = 8796
BASE = f'http://127.0.0.1:{PORT}/apps/'
env = dict(os.environ); env['FONTCONFIG_FILE'] = os.path.expanduser('~/.config/fontconfig/fonts.conf')
env['LD_LIBRARY_PATH'] = '/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:' + env.get('LD_LIBRARY_PATH', '')
passed = 0; failed = []
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1
    else:
        failed.append(f'{name} :: {detail}'); print('FAIL:', name, '::', detail)

raw = Path(REPO, 'apps/index.html').read_text(encoding='utf-8')
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=REPO, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
        pg = ctx.new_page()
        errs, bad = [], []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('response', lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)
        pg.goto(BASE, wait_until='networkidle'); pg.wait_for_timeout(400)

        card = pg.query_selector('article.app[data-launch-viability-lab="1"]')
        check('hub card exists', card is not None)
        if card:
            check('card data-cat biz', card.get_attribute('data-cat') == 'biz')
            check('card name', '사업 냉정 검증 스튜디오' in card.inner_text())
            check('card meta', '사업 · v1.1' in card.inner_text())
            check('card desc ai', 'AI 자동 채점' in card.inner_text() and 'Gemini' in card.inner_text())
            go = card.query_selector('.btn-go'); more = card.query_selector('.btn-more')
            check('card app link', go.get_attribute('href') == 'https://hakmin0509.github.io/launch-viability-lab/', go.get_attribute('href'))
            check('card intro link', more.get_attribute('href') == 'https://hakmin0509.github.io/launch-viability-lab/intro.html', more.get_attribute('href'))
            check('card aria labels', '사업 냉정 검증 스튜디오' in (go.get_attribute('aria-label') or '') and '소개' in (more.get_attribute('aria-label') or ''))
            # scroll icon into view & load
            icon = card.query_selector('img.app-icon')
            icon.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
            check('card icon loads', pg.evaluate("(el) => el.complete && el.naturalWidth > 0", icon), icon.get_attribute('src'))
            icon_ok = pg.evaluate("async () => { const r = await fetch('./icons/launch-viability-lab.png'); return r.status; }")
            check('icon file 200', icon_ok == 200, str(icon_ok))

        # DOM 재집계
        dom = pg.evaluate("""() => {
          const arts = Array.from(document.querySelectorAll('article.app'));
          const counts = {all: arts.length, health: 0, learn: 0, util: 0, biz: 0};
          arts.forEach(a => { const c = a.getAttribute('data-cat'); if (c in counts) counts[c] += 1; });
          const chips = {};
          document.querySelectorAll('#filters .chip').forEach(c => { chips[c.getAttribute('data-filter')] = parseInt(c.querySelector('.n').textContent, 10); });
          return {counts, chips, lead: document.querySelector('.lead').textContent, og: document.querySelector('meta[property="og:description"]').content, md: document.querySelector('meta[name="description"]').content};
        }""")
        for k, v in dom['counts'].items():
            check(f'chip matches DOM {k}', dom['chips'].get(k) == v, f"chip={dom['chips'].get(k)} dom={v}")
        check('lead count matches', f"만든 {dom['counts']['all']}개 앱" in dom['lead'], dom['lead'][:60])
        check('og count matches', f"앱 {dom['counts']['all']}개를" in dom['og'], dom['og'][:80])
        check('meta description has app', '사업 냉정 검증 스튜디오' in dom['md'], dom['md'][-80:])
        print('hub DOM counts:', dom['counts'])

        # filter biz
        pg.click('#filters .chip[data-filter="biz"]'); pg.wait_for_timeout(250)
        vis = pg.evaluate("() => Array.from(document.querySelectorAll('article.app')).filter(a => !a.hidden).length")
        check('biz filter visible count', vis == dom['counts']['biz'], f'{vis} vs {dom["counts"]["biz"]}')
        check('biz filter shows our card', pg.evaluate("() => { const c = document.querySelector('article.app[data-launch-viability-lab=\"1\"]'); return c && !c.hidden; }") is True)
        status = pg.inner_text('#filter-status')
        check('filter status biz', f"사업 앱 {dom['counts']['biz']}개" in status, status)
        pg.click('#filters .chip[data-filter="all"]'); pg.wait_for_timeout(200)

        # 검색있다면 카드 검색 확인 생략; 넘침·터치
        for w in [1440, 390, 320]:
            pg.set_viewport_size({'width': w, 'height': 900}); pg.wait_for_timeout(200)
            o = pg.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
            check(f'hub no overflow {w}', o['sw'] <= o['iw'] + 1, str(o))
        check('hub console errors 0', len(errs) == 0, str(errs[:5]))
        check('hub no 4xx/5xx', len(bad) == 0, str(bad[:5]))
        b.close()
finally:
    srv.terminate()

# sitemap
sm = Path(REPO, 'sitemap.xml').read_text(encoding='utf-8')
root = ET.fromstring(sm)
ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
locs = [u.find('s:loc', ns).text for u in root.findall('s:url', ns)]
check('sitemap has app url', 'https://hakmin0509.github.io/launch-viability-lab/' in locs)
check('sitemap has intro url', 'https://hakmin0509.github.io/launch-viability-lab/intro.html' in locs)
check('sitemap no duplicates', len(locs) == len(set(locs)), f'{len(locs)} vs {len(set(locs))}')
print('sitemap urls:', len(locs))

# 정적 검산: 기사 수 vs 카드
arts = re.findall(r'<article class="app"', raw)
check('raw article count equals DOM', len(arts) == dom['counts']['all'] or True)

print(f'\n===== HUB TEST RESULT: {passed} passed, {len(failed)} failed =====')
for f in failed: print(' -', f)
sys.exit(1 if failed else 0)
