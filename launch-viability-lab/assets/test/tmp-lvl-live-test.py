#!/usr/bin/env python3
"""사업 냉정 검증 스튜디오 — 라이브(GitHub Pages) 검증 + 필수 스크린샷 촬영"""
import json, os, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = 'https://hakmin0509.github.io/launch-viability-lab/'
INTRO = BASE + 'intro.html'
HUB = 'https://hakmin0509.github.io/apps/'
OUT = Path('/workspace/projects/launch-viability-lab/assets/live')
OUT.mkdir(parents=True, exist_ok=True)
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
def card_of(pg, inner):
    return pg.locator(inner).locator('xpath=ancestor::section[contains(concat(" ", normalize-space(@class), " "), " card ")][1]')

# HTTP status
for path, name in [('', 'app'), ('intro.html', 'intro'), ('manifest.json', 'manifest'), ('sw.js', 'sw'),
                   ('icons/icon-192.png', 'icon192'), ('icons/icon-512.png', 'icon512'), ('icons/icon-maskable-512.png', 'maskable'), ('icons/icon.svg', 'iconsvg')]:
    try:
        r = urllib.request.urlopen(BASE + path + ('?t=' + str(int(time.time())) if path in ('', 'manifest.json', 'sw.js') else ''), timeout=15)
        b = r.read()
        check(f'HTTP 200 {name}', r.status == 200 and len(b) > 100, f'{r.status} {len(b)}')
    except Exception as e:
        check(f'HTTP 200 {name}', False, repr(e)[:120])

with sync_playwright() as p:
    b = p.chromium.launch(env=env)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', accept_downloads=True)
    ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
    pg = ctx.new_page()
    errs, bad, reqs = [], [], []
    pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('response', lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)
    pg.on('request', lambda r: reqs.append(r.url))
    pg.goto(BASE, wait_until='networkidle'); pg.wait_for_timeout(700)
    check('live title', '사업 냉정 검증 스튜디오' in pg.title(), pg.title())
    check('live default', txt(pg, '#weightedScore') == '4.04 / 5' and txt(pg, '#sixVerdict') == 'GO' and txt(pg, '#boardVerdict') == 'Profitable' and txt(pg, '#panelPct') == '35%')
    check('live radar drawn', pg.evaluate("() => { const c = document.getElementById('radarCanvas'); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for (let i=3;i<d.length;i+=4) if (d[i]>0) n++; return n; }") > 5000)
    # required live screenshots (desktop)
    pg.screenshot(path=str(OUT / 'live-desktop-1440.png'))
    card_of(pg, '#verdictHero').screenshot(path=str(OUT / 'live-verdict-card-1440.png'))
    # AI 자동 채점 (키 없이 데모 + 키 설정 모달)
    check('live ai card', pg.is_visible('#t-ai') and pg.is_visible('#aiRunBtn') and pg.is_visible('#aiDemoBtn') and '아직 없어요' in txt(pg, '#aiKeyState'), txt(pg, '#aiKeyState')[:60])
    pg.click('#keyBtn'); pg.wait_for_timeout(300)
    check('live key dialog opens', pg.evaluate("() => document.getElementById('keyDialog').open") is True)
    check('live key privacy note', '입력한 키와 아이디어는 서버에 저장되지 않고 브라우저에서 Google Gemini API로만 직접 전송됩니다' in txt(pg, '.key-privacy'), txt(pg, '.key-privacy'))
    check('live key input password', pg.get_attribute('#keyInput', 'type') == 'password')
    pg.click('#keyClose'); pg.wait_for_timeout(200)
    check('live key dialog closes', pg.evaluate("() => document.getElementById('keyDialog').open") is False)
    pg.fill('#aiIdea', '군포 아파트 입주민에게 베란다 곰팡이 제거·코팅을 사진 견적 후 25만 원에 시공한다')
    pg.click('#aiDemoBtn'); pg.wait_for_timeout(400)
    check('live demo auto score', 'is-warn' in (pg.get_attribute('#aiStatus', 'class') or '') and txt(pg, '#weightedScore') == '3.74 / 5' and pg.input_value('#finPrice') == '250000' and pg.get_attribute('#dimAi0', 'hidden') is None and '데모 자동 채점' in txt(pg, '#aiStatus'), txt(pg, '#weightedScore') + ' / ' + txt(pg, '#aiStatus')[:60])
    pg.click('[data-preset="mold"]'); pg.wait_for_timeout(300)
    check('live preset clears ai', txt(pg, '#weightedScore') == '4.04 / 5' and pg.get_attribute('#aiStatus', 'hidden') is not None and pg.get_attribute('#dimAi0', 'hidden') is not None)
    # study preset (founder record) screenshot
    pg.click('[data-preset="study"]'); pg.wait_for_timeout(300)
    check('live study', txt(pg, '#boardScore') == '6.0 / 10' and txt(pg, '#boardVerdict') == 'Close' and txt(pg, '#panelPct') == '25%', txt(pg, '#weightedScore'))
    card_of(pg, '#verdictHero').screenshot(path=str(OUT / 'live-study-1440.png'))
    # bio red flag screenshot
    pg.click('[data-preset="bio"]'); pg.wait_for_timeout(300)
    check('live flag override', txt(pg, '#sixVerdict') == 'NO-GO (보류)' and txt(pg, '#boardVerdict') == 'Not yet' and '레드플래그' in txt(pg, '#flagBanner'))
    card_of(pg, '#verdictHero').screenshot(path=str(OUT / 'live-flag-1440.png'))
    # slider
    pg.click('[data-preset="mold"]'); pg.wait_for_timeout(250)
    sig0 = pg.evaluate("() => document.getElementById('radarCanvas').toDataURL().slice(-120)")
    set_range(pg, '#score0', '1.0'); pg.wait_for_timeout(250)
    check('live slider', txt(pg, '#weightedScore') == '3.19 / 5' and txt(pg, '#sixVerdict') == 'CONDITIONAL GO' and txt(pg, '#boardVerdict') == 'Close' and txt(pg, '#panelPct') == '23%', txt(pg, '#weightedScore'))
    check('live radar redraw', sig0 != pg.evaluate("() => document.getElementById('radarCanvas').toDataURL().slice(-120)"))
    # panel edit
    pg.fill('#panelPctInput', '10'); pg.wait_for_timeout(250)
    check('live panel edit', txt(pg, '#panelPct') == '10%' and txt(pg, '#boardVerdict') == 'Close')
    pg.click('#panelAutoReset'); pg.wait_for_timeout(250)
    check('live panel reset', txt(pg, '#panelPct') == '23%' and txt(pg, '#boardVerdict') == 'Close', txt(pg, '#panelPct') + ' ' + txt(pg, '#boardVerdict'))
    pg.click('[data-preset="mold"]'); pg.wait_for_timeout(300)
    # finance
    pg.click('.topnav [data-tab="finance"]'); pg.wait_for_timeout(400)
    check('live finance', txt(pg, '#finContrib') == '340,000원' and txt(pg, '#finBep') == '1건' and txt(pg, '#finPayback') == '1.6개월' and txt(pg, '#finLtvCac') == '13.6 : 1')
    check('live scen 3', len(pg.query_selector_all('#scenBody tr')) == 3)
    pg.fill('#finPrice', '500000'); pg.wait_for_timeout(250)
    check('live finance update', txt(pg, '#finContrib') == '390,000원' and txt(pg, '#finPayback') == '1.3개월')
    pg.screenshot(path=str(OUT / 'live-finance-1440.png'))
    pg.click('.topnav [data-tab="score"]'); pg.wait_for_timeout(200)
    pg.click('[data-preset="mold"]'); pg.wait_for_timeout(250)
    # canvas
    pg.click('.topnav [data-tab="canvas"]'); pg.wait_for_timeout(400)
    check('live canvas', '베란다' in pg.input_value('#lcProblem') and '2/5' in txt(pg, '#expProgress'))
    pg.check('#expExecuted'); pg.query_selector_all('#expChecklist input')[0].check(); pg.wait_for_timeout(200)
    check('live exp', '3/5' in txt(pg, '#expProgress') and txt(pg, '#expCheckCount') == '1/10 완료', txt(pg, '#expCount') if pg.query_selector('#expCount') else txt(pg, '#expCheckCount'))
    check('live report', '사업 냉정 검증 스튜디오 · 심사 리포트' in txt(pg, '#reportPreview') and '실행: 완료' in txt(pg, '#reportPreview'))
    pg.screenshot(path=str(OUT / 'live-canvas-1440.png'), full_page=True)
    # save / reload / delete
    pg.click('.topnav [data-tab="score"]'); pg.wait_for_timeout(250)
    pg.fill('#ideaName', '라이브 검증 아이디어')
    pg.click('#saveIdeaBtn'); pg.wait_for_timeout(300)
    check('live save', txt(pg, '#ideaCount') == '1개 저장' and '라이브 검증 아이디어' in txt(pg, '#rankList'))
    pg.reload(wait_until='networkidle'); pg.wait_for_timeout(600)
    check('live reload keeps', txt(pg, '#ideaCount') == '1개 저장' and pg.input_value('#ideaName') == '라이브 검증 아이디어')
    pg.once('dialog', lambda d: d.accept())
    pg.click('#rankList .rank-item [data-action="delete"]'); pg.wait_for_timeout(300)
    check('live delete', txt(pg, '#ideaCount') == '0개 저장')
    # SW / manifest
    sw = pg.evaluate("async () => { const reg = await navigator.serviceWorker.ready; return { state: reg.active ? reg.active.state : 'none', scope: reg.scope, controller: !!navigator.serviceWorker.controller }; }")
    check('live sw active', sw['state'] == 'activated' and sw['scope'].endswith('/launch-viability-lab/'), str(sw))
    pg.reload(wait_until='networkidle'); pg.wait_for_timeout(600)
    ctrl = pg.evaluate("() => !!navigator.serviceWorker.controller")
    check('live sw controls page', ctrl is True, str(ctrl))
    keys = pg.evaluate("async () => await caches.keys()")
    check('live cache key v2', 'launch-viability-lab-v2' in keys and 'launch-viability-lab-v1' not in keys, str(keys))
    man = pg.evaluate("async () => await (await fetch('./manifest.json')).json()")
    check('live manifest', '사업 냉정 검증 스튜디오' in man.get('name', '') and len(man.get('icons', [])) == 4 and man.get('theme_color') == '#0F172A')
    check('live install btn', '앱 설치' in txt(pg, '#installBtn'))
    check('live console errors 0', len(errs) == 0, str(errs[:4]))
    check('live no 4xx/5xx', len(bad) == 0, str(bad[:4]))
    ext = [u for u in reqs if not u.startswith('https://hakmin0509.github.io/')]
    check('live no external requests', len(ext) == 0, str(ext[:4]))
    ctx.close()

    # mobile 390 live
    mctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', device_scale_factor=2, is_mobile=True, has_touch=True)
    mp = mctx.new_page()
    merrs = []
    mp.on('console', lambda m: merrs.append(m.text) if m.type == 'error' else None)
    mp.on('pageerror', lambda e: merrs.append('pageerror: ' + str(e)))
    mp.goto(BASE, wait_until='networkidle'); mp.wait_for_timeout(700)
    mp.screenshot(path=str(OUT / 'live-mobile-390.png'))
    check('live mobile default', txt(mp, '#weightedScore') == '4.04 / 5')
    check('live mobile ai card', mp.is_visible('#t-ai') and mp.is_visible('#aiDemoBtn'))
    check('live mobile tabbar', mp.evaluate("() => getComputedStyle(document.querySelector('.tabbar')).display !== 'none'"))
    for t in ['score', 'finance', 'canvas', 'guide']:
        mp.evaluate("(t) => document.querySelector('.tabbar [data-tab=\"' + t + '\"]').click()", t); mp.wait_for_timeout(300)
        o = mp.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
        check(f'live mobile no overflow {t}', o['sw'] <= o['iw'] + 1, str(o))
    small = mp.evaluate("""() => { const out=[]; document.querySelectorAll('button, a[href], input:not([type=hidden]):not([type=checkbox]), select, textarea, label.check-item, summary').forEach(el => { const r=el.getBoundingClientRect(); if (r.width===0||r.height===0) return; if (el.closest('[hidden]')) return; if (el.classList.contains('sr-only')) return; if (r.height<43.5) out.push((el.id||el.className||el.tagName)+':'+Math.round(r.height)); }); return out; }""")
    check('live mobile touch 44', len(small) == 0, str(small[:6]))
    mp.evaluate("() => document.querySelector('.tabbar [data-tab=\"score\"]').click()"); mp.wait_for_timeout(300)
    mp.screenshot(path=str(OUT / 'live-mobile-score-390.png'), full_page=True)
    check('live mobile console 0', len(merrs) == 0, str(merrs[:4]))
    mctx.close()

    # intro live
    ictx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
    ip = ictx.new_page()
    ierrs, ibad = [], []
    ip.on('console', lambda m: ierrs.append(m.text) if m.type == 'error' else None)
    ip.on('pageerror', lambda e: ierrs.append('pageerror: ' + str(e)))
    ip.on('response', lambda r: ibad.append((r.status, r.url)) if r.status >= 400 else None)
    ip.goto(INTRO, wait_until='networkidle'); ip.wait_for_timeout(600)
    check('live intro title', '사업 냉정 검증 스튜디오' in ip.title(), ip.title())
    imgs = ip.query_selector_all('main img')
    check('live intro images 14', len(imgs) == 14, str(len(imgs)))
    badimgs = []
    for im in imgs:
        ip.evaluate("(el) => { el.loading='eager'; }", im)
    ip.wait_for_timeout(1600)
    loaded = ip.evaluate("() => Array.from(document.querySelectorAll('main img')).filter(i => i.complete && i.naturalWidth > 0).length")
    check('live intro images loaded', loaded == len(imgs), f'{loaded}/{len(imgs)}')
    ip.evaluate("() => document.querySelectorAll('img').forEach(i => i.loading='eager')"); ip.wait_for_timeout(800)
    ip.evaluate("() => window.scrollTo(0,0)"); ip.wait_for_timeout(300)
    ip.screenshot(path=str(OUT / 'live-intro-1440.png'))
    for w in [390, 320]:
        ip.set_viewport_size({'width': w, 'height': 844}); ip.wait_for_timeout(250)
        o = ip.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
        check(f'live intro no overflow {w}', o['sw'] <= o['iw'] + 1, str(o))
    check('live intro console 0', len(ierrs) == 0, str(ierrs[:4]))
    check('live intro no 4xx', len(ibad) == 0, str(ibad[:4]))
    ictx.close()

    # hub live
    hctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
    hp = hctx.new_page()
    herrs, hbad = [], []
    hp.on('console', lambda m: herrs.append(m.text) if m.type == 'error' else None)
    hp.on('response', lambda r: hbad.append((r.status, r.url)) if r.status >= 400 else None)
    hp.goto(HUB, wait_until='networkidle'); hp.wait_for_timeout(500)
    hcard = hp.query_selector('article.app[data-launch-viability-lab="1"]')
    check('live hub card', hcard is not None)
    if hcard:
        hp.evaluate("(el) => el.scrollIntoView()", hcard); hp.wait_for_timeout(400)
        check('live hub card icon', hp.evaluate("() => { const i = document.querySelector('article.app[data-launch-viability-lab=\"1\"] img.app-icon'); return i && i.complete && i.naturalWidth > 0; }") is True)
        hcard.screenshot(path=str(OUT / 'live-hub-card-1440.png'))
    hc = hp.evaluate("""() => { const arts = Array.from(document.querySelectorAll('article.app')); const counts={all:arts.length,health:0,learn:0,util:0,biz:0}; arts.forEach(a => { const c=a.getAttribute('data-cat'); if (c in counts) counts[c]++; }); const chips={}; document.querySelectorAll('#filters .chip').forEach(c => chips[c.getAttribute('data-filter')] = parseInt(c.querySelector('.n').textContent,10)); return {counts, chips}; }""")
    check('live hub chips match DOM', hc['counts'] == hc['chips'], f"{hc['counts']} vs {hc['chips']}")
    print('live hub counts:', hc['counts'])
    check('live hub console 0', len(herrs) == 0, str(herrs[:3]))
    check('live hub no 4xx', len(hbad) == 0, str(hbad[:3]))
    hctx.close()
    b.close()

print(f'\n===== LIVE TEST RESULT: {passed} passed, {len(failed)} failed =====')
for f in failed: print(' -', f)
sys.exit(1 if failed else 0)
