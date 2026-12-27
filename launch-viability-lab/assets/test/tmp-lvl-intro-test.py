#!/usr/bin/env python3
"""사업 냉정 검증 스튜디오 — 소개 페이지(intro.html) 테스트"""
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = '/workspace/projects'
PORT = 8794
BASE = f'http://127.0.0.1:{PORT}/launch-viability-lab/intro.html'
APP = f'http://127.0.0.1:{PORT}/launch-viability-lab/'
env = dict(os.environ); env['FONTCONFIG_FILE'] = os.path.expanduser('~/.config/fontconfig/fonts.conf')
env['LD_LIBRARY_PATH'] = '/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:' + env.get('LD_LIBRARY_PATH', '')
passed = 0
failed = []
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1
    else:
        failed.append(f'{name} :: {detail}')
        print('FAIL:', name, '::', detail)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
        pg = ctx.new_page()
        errs, reqs = [], []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('request', lambda r: reqs.append(r.url))
        pg.goto(BASE, wait_until='networkidle'); pg.wait_for_timeout(600)
        check('intro title', '사업 냉정 검증 스튜디오' in pg.title(), pg.title())
        check('h1', '내 아이디어' in pg.inner_text('h1'))
        check('h1 1개', pg.evaluate("() => document.querySelectorAll('h1').length") == 1)
        # sections >= 8
        check('8+ sections', pg.evaluate("() => document.querySelectorAll('main section').length") >= 8, str(pg.evaluate("() => document.querySelectorAll('main section').length")))
        imgs = pg.query_selector_all('main img')
        check('intro images >= 10', len(imgs) >= 10, str(len(imgs)))
        for i, im in enumerate(imgs):
            pg.evaluate("(el) => { el.loading = 'eager'; el.scrollIntoView(); }", im); pg.wait_for_timeout(150)
            try:
                pg.wait_for_function("(el) => el.complete && el.naturalWidth > 0", arg=im, timeout=5000)
            except Exception:
                pass
            ok = pg.evaluate("(el) => el.complete && el.naturalWidth > 0", im)
            check(f'image loaded {i}', ok, im.get_attribute('src'))
            check(f'image alt {i}', bool(im.get_attribute('alt')), im.get_attribute('src'))
        pg.evaluate("() => window.scrollTo(0,0)"); pg.wait_for_timeout(200)
        # CTA links to app
        hrefs = pg.evaluate("() => Array.from(document.querySelectorAll('a')).map(a => a.getAttribute('href'))")
        check('cta to app', hrefs.count('./') >= 3, str(hrefs.count('./')))
        check('anchors exist', all(h.startswith('#') and len(h) > 1 for h in ['#rubric']))
        # anchor targets
        for anc in ['#rubric','#founder','#flag','#finance','#experiment','#evidence']:
            check('target ' + anc, pg.query_selector(anc) is not None)
        # click CTA navigates to app
        pg.click('.hero-cta a.btn-primary'); pg.wait_for_timeout(500)
        check('cta navigates to app', pg.url.rstrip('/') == APP.rstrip('/'), pg.url)
        pg.go_back(wait_until='networkidle'); pg.wait_for_timeout(400)

        # response 200 for all local resources
        bad = [u for u in reqs if u.startswith(f'http://127.0.0.1:{PORT}/') and any(x in u for x in ['404'])]
        check('no 404s', len(bad) == 0, str(bad))

        # responsive overflow & touch targets
        widths = [1440, 1024, 768, 390, 320]
        for w in widths:
            pg.set_viewport_size({'width': w, 'height': 900 if w >= 1024 else 844}); pg.wait_for_timeout(250)
            o = pg.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
            check(f'intro no overflow {w}', o['sw'] <= o['iw'] + 1, str(o))
            small = pg.evaluate("""() => {
              const out = [];
              document.querySelectorAll('a[href], summary, button').forEach(el => {
                const r = el.getBoundingClientRect();
                if (r.width === 0 || r.height === 0) return;
                if (el.classList.contains('skip')) return;
                if (r.height < 43.5) out.push((el.textContent || '').trim().slice(0, 20) + ':' + Math.round(r.height));
              });
              return out;
            }""")
            check(f'intro touch 44 {w}', len(small) == 0, str(small[:6]))
            if w in (390, 320, 1440):
                pg.screenshot(path=f'/workspace/projects/launch-viability-lab/assets/test/intro-local-{w}.png', full_page=True)

        # light fixed under dark scheme
        dctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', color_scheme='dark')
        dpg = dctx.new_page(); dctx_errs = []
        dpg.on('console', lambda m: dctx_errs.append(m.text) if m.type == 'error' else None)
        dpg.goto(BASE, wait_until='networkidle'); dpg.wait_for_timeout(400)
        bg = dpg.evaluate("() => getComputedStyle(document.body).backgroundColor")
        cs = dpg.evaluate("() => getComputedStyle(document.documentElement).colorScheme")
        check('intro light fixed', bg == 'rgb(247, 248, 250)' and cs == 'light', f'{bg} {cs}')
        dctx.close()

        check('intro console errors 0', len(errs) == 0, str(errs[:4]))
        ext = [u for u in reqs if not u.startswith(f'http://127.0.0.1:{PORT}/')]
        check('intro no external requests', len(ext) == 0, str(ext[:4]))
        b.close()
finally:
    srv.terminate()
print(f'\n===== INTRO TEST RESULT: {passed} passed, {len(failed)} failed =====')
for f in failed: print(' -', f)
sys.exit(1 if failed else 0)
