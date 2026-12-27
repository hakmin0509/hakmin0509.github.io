#!/usr/bin/env python3
"""사업 냉정 검증 스튜디오 — PC 단독 HTML(file://) 테스트"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

FILE = 'file:///workspace/downloads/사업_냉정_검증_스튜디오.html'
env = dict(os.environ); env['FONTCONFIG_FILE'] = os.path.expanduser('~/.config/fontconfig/fonts.conf')
env['LD_LIBRARY_PATH'] = '/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:' + env.get('LD_LIBRARY_PATH', '')
passed = 0; failed = []
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1
    else:
        failed.append(f'{name} :: {detail}'); print('FAIL:', name, '::', detail)
def txt(pg, sel): return pg.inner_text(sel).strip()
def set_range(pg, sel, val):
    pg.evaluate("""([sel, val]) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); }""", [sel, str(val)])

html = Path('/workspace/downloads/사업_냉정_검증_스튜디오.html').read_text(encoding='utf-8')
check('standalone exists', len(html) > 100000, str(len(html)))
check('no manifest link', 'rel="manifest"' not in html)
check('no sw register', 'serviceWorker' not in html.replace('서비스워커', '').replace('service worker', '') or 'navigator.serviceWorker.register' not in html)
check('standalone meta', 'name="standalone-file"' in html)
check('apple-touch-icon data URI', 'rel="apple-touch-icon" href="data:image/png;base64,' in html)
check('no external icons ref', './icons/' not in html)
check('intro link live', 'https://hakmin0509.github.io/launch-viability-lab/intro.html' in html)

with sync_playwright() as p:
    b = p.chromium.launch(env=env)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
    pg = ctx.new_page()
    errs, reqs = [], []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('request', lambda r: reqs.append(r.url))
    pg.goto(FILE, wait_until='load'); pg.wait_for_timeout(600)
    check('loaded file:// title', '사업 냉정 검증 스튜디오' in pg.title(), pg.title())
    check('default weighted', txt(pg, '#weightedScore') == '4.04 / 5', txt(pg, '#weightedScore'))
    check('default verdict', txt(pg, '#sixVerdict') == 'GO' and txt(pg, '#boardVerdict') == 'Profitable')
    check('install button hidden', pg.get_attribute('#installBtn', 'hidden') is not None)
    check('radar drawn', pg.evaluate("() => { const c = document.getElementById('radarCanvas'); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for (let i=3;i<d.length;i+=4) if (d[i]>0) n++; return n; }") > 5000)
    # preset switch & slider & flag
    pg.click('[data-preset="study"]'); pg.wait_for_timeout(200)
    check('study preset', txt(pg, '#weightedScore') == '3.02 / 5' and txt(pg, '#boardVerdict') == 'Close' and txt(pg, '#panelPct') == '25%', txt(pg, '#weightedScore'))
    set_range(pg, '#score0', '5'); pg.wait_for_timeout(200)
    check('slider updates', txt(pg, '#weightedScore') == '3.42 / 5', txt(pg, '#weightedScore'))
    pg.check('#flag0'); pg.wait_for_timeout(200)
    check('flag override', txt(pg, '#sixVerdict') == 'NO-GO (보류)' and txt(pg, '#boardVerdict') == 'Not yet')
    pg.click('[data-preset="mold"]'); pg.wait_for_timeout(200)
    # finance
    pg.evaluate("() => document.querySelector('[data-tab=\"finance\"]').click()"); pg.wait_for_timeout(300)
    check('finance default', txt(pg, '#finContrib') == '340,000원' and txt(pg, '#finBep') == '1건' and txt(pg, '#finLtvCac') == '13.6 : 1')
    pg.fill('#finPrice', '500000'); pg.wait_for_timeout(250)
    check('finance update', txt(pg, '#finContrib') == '390,000원' and txt(pg, '#finPayback') == '1.3개월', txt(pg, '#finPayback'))
    check('finance 3 scenarios', len(pg.query_selector_all('#scenBody tr')) == 3)
    # canvas
    pg.evaluate("() => document.querySelector('[data-tab=\"canvas\"]').click()"); pg.wait_for_timeout(300)
    check('lean canvas', '베란다' in pg.input_value('#lcProblem'))
    pg.check('#expExecuted'); pg.wait_for_timeout(100)
    check('exp progress', '3/5' in txt(pg, '#expProgress'), txt(pg, '#expProgress'))
    pg.query_selector_all('#expChecklist input')[0].check(); pg.wait_for_timeout(100)
    check('checklist', txt(pg, '#expCheckCount') == '1/10 완료', txt(pg, '#expCheckCount'))
    pg.click('#copyReportBtn'); pg.wait_for_timeout(300)
    check('report contains', '사업 냉정 검증 스튜디오 · 심사 리포트' in txt(pg, '#reportPreview'))
    # save/rank on file://
    pg.evaluate("() => document.querySelector('[data-tab=\"score\"]').click()"); pg.wait_for_timeout(200)
    pg.fill('#ideaName', '단독 파일 저장 테스트')
    pg.click('#saveIdeaBtn'); pg.wait_for_timeout(250)
    ls_ok = pg.evaluate("() => { try { return !!localStorage.getItem('launch-viability-lab.v1'); } catch(e) { return 'err:' + e.message; } }")
    check('file localStorage works', ls_ok is True, str(ls_ok))
    if ls_ok is True:
        check('save ranking', txt(pg, '#ideaCount') == '1개 저장', txt(pg, '#ideaCount'))
        pg.reload(wait_until='load'); pg.wait_for_timeout(500)
        check('reload keeps saved', txt(pg, '#ideaCount') == '1개 저장' and pg.input_value('#ideaName') == '단독 파일 저장 테스트', pg.input_value('#ideaName'))
        check('reload keeps finance', pg.input_value('#finPrice') == '500000', pg.input_value('#finPrice'))
    # tabs work
    for t in ['finance', 'canvas', 'guide', 'score']:
        pg.evaluate("(t) => document.querySelector('[data-tab=\"' + t + '\"]').click()", t); pg.wait_for_timeout(150)
        check('tab ' + t + ' visible', pg.is_visible(f'#panel-{t}'))
    # responsive
    for w in [1440, 1024, 768, 390, 320]:
        pg.set_viewport_size({'width': w, 'height': 900 if w >= 1024 else 844}); pg.wait_for_timeout(200)
        for t in ['score', 'finance', 'canvas', 'guide']:
            pg.evaluate("(t) => document.querySelector('[data-tab=\"' + t + '\"]').click()", t); pg.wait_for_timeout(150)
            o = pg.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
            check(f'standalone no overflow {w} {t}', o['sw'] <= o['iw'] + 1, str(o))
    pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(150)
    pg.evaluate("() => document.querySelector('[data-tab=\"score\"]').click()"); pg.wait_for_timeout(200)
    pg.screenshot(path='/workspace/projects/launch-viability-lab/assets/test/standalone-1440.png')
    check('standalone console errors 0', len(errs) == 0, str(errs[:4]))
    ext = [u for u in reqs if not u.startswith('file://') and not u.startswith('data:')]
    check('standalone no network requests', len(ext) == 0, str(ext[:4]))
    b.close()

print(f'\n===== STANDALONE TEST RESULT: {passed} passed, {len(failed)} failed =====')
for f in failed: print(' -', f)
sys.exit(1 if failed else 0)
