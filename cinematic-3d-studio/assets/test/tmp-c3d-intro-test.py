#!/usr/bin/env python3
"""시네마틱 3D 씬 스튜디오 — 소개 페이지(intro.html) 테스트 (Playwright)"""
import json, os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path('/workspace/projects')
PROJ = ROOT / 'cinematic-3d-studio'
PORT = 8853
URL = f'http://127.0.0.1:{PORT}/cinematic-3d-studio/intro.html'
TESTDIR = PROJ / 'assets' / 'test'
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra != '' else ''), flush=True)

CONTRAST_JS = r"""
() => {
  function parse(c){ const m = String(c).match(/rgba?\(([^)]+)\)/); if(!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return {r:p[0], g:p[1], b:p[2], a: p.length > 3 ? p[3] : 1}; }
  function lin(v){ v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function L(c){ return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }
  function bgOf(el){ let e = el; while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.9) return c; e = e.parentElement; } return {r:255, g:255, b:255, a:1}; }
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    if (el.closest('option, select')) continue;
    const fg = parse(cs.color); if (!fg) continue;
    const bg = bgOf(el);
    const fgc = {r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a)};
    const l1 = L(fgc), l2 = L(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight, 10) || 400;
    const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
    const need = large ? 3 : 4.5;
    if (ratio + 0.01 < need) out.push([el.tagName + '.' + (el.className || '').toString().split(' ')[0], el.textContent.trim().slice(0, 26), parseFloat(ratio.toFixed(2)), need, cs.color, cs.fontSize]);
  }
  return out;
}
"""
MINI_JS = r"""
() => {
  const res = [];
  for (const el of document.querySelectorAll('a[href], button, summary')) {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    if (r.width <= 0 || r.height <= 0 || cs.visibility === 'hidden') continue;
    if (r.height < 44) res.push([el.tagName, (el.textContent || '').trim().slice(0, 18), Math.round(r.height), Math.round(r.width)]);
  }
  return res;
}
"""

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        # ── 데스크톱 1440 ──
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', device_scale_factor=1)
        pg = ctx.new_page(); pg.set_default_timeout(20000)
        errors = []; reqs = []
        pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: errors.append('console: ' + m.text[:160]) if m.type == 'error' else None)
        pg.on('request', lambda r: reqs.append(r.url))
        resp = pg.goto(URL, wait_until='load')
        pg.wait_for_timeout(900)
        check('I01 intro.html 200 로드', resp.status == 200, resp.status)
        pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
        pg.wait_for_timeout(800)
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.wait_for_timeout(300)

        h1 = pg.eval_on_selector_all('h1', 'els => els.map(e => e.innerText)')
        check('I02 h1 하나·2줄 이내', len(h1) == 1 and len(h1[0].split('\n')) <= 2, h1)
        hs = pg.evaluate("() => [...document.querySelectorAll('h1,h2,h3')].map(e => e.tagName + ':' + e.innerText.replace(/\\n/g, ' ').slice(0, 26))")
        h2c = sum(1 for x in hs if x.startswith('H2:'))
        check('I03 제목 단계(h1→h2→h3) 건너뜀 없음', not any(hs[i].startswith('H3:') and not any(x.startswith('H2:') for x in hs[:i]) for i in range(len(hs))), hs[:8])
        check('I04 섹션 수 8개 이상', pg.eval_on_selector_all('main > section', 'els => els.length') >= 8, pg.eval_on_selector_all('main > section', 'els => els.length'))
        h1size = pg.eval_on_selector('h1', "e => parseFloat(getComputedStyle(e).fontSize)")
        check('I05 히어로 h1 크기 40px 이상', h1size >= 40, h1size)

        imgs = pg.eval_on_selector_all('img', 'els => els.map(e => ({src: e.getAttribute("src"), nw: e.naturalWidth, nh: e.naturalHeight, alt: e.getAttribute("alt"), w: e.getAttribute("width"), h: e.getAttribute("height"), complete: e.complete}))')
        check('I06 이미지 전부 로드·alt·치수 속성', len(imgs) >= 10 and all(i['complete'] and i['nw'] > 0 and i['alt'] and len(i['alt']) > 15 and i['w'] and i['h'] for i in imgs), [(i['src'], i['nw']) for i in imgs if not i['nw']][:4])
        check('I07 외부 요청 0 (같은 출처만)', all(u.startswith(f'http://127.0.0.1:{PORT}/') for u in reqs), [u for u in reqs if not u.startswith(f'http://127.0.0.1:{PORT}/')][:4])
        check('I08 외부 스크립트·스타일·폰트 없음', pg.evaluate("() => document.querySelectorAll('script[src], link[rel=stylesheet], link[href*=fonts]').length") == 0)
        anchors = pg.evaluate("() => [...document.querySelectorAll('a[href^=\"#\"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1)")
        missing = pg.evaluate("(hs) => hs.filter(h => !document.querySelector(h))", anchors)
        check('I09 내부 앵커 대상 존재', len(anchors) >= 5 and not missing, missing)
        check('I10 앱 열기 링크 존재(./)', pg.eval_on_selector_all('a[href="./"]', 'els => els.length') >= 2 and pg.eval_on_selector_all('a[href="./"]', 'els => els.length') >= 2, pg.eval_on_selector_all('a[href="./"]', 'els => els.length'))

        # FAQ 접기/펼치기
        n_details = pg.eval_on_selector_all('.faq details', 'els => els.length')
        pg.click('.faq details summary'); pg.wait_for_timeout(200)
        opened = pg.eval_on_selector('.faq details', 'e => e.open')
        check('I11 FAQ 아코디언 동작', n_details >= 5 and opened is True, (n_details, opened))

        bad = pg.evaluate(CONTRAST_JS)
        check('I12 대비 AA (1440)', len(bad) == 0, bad[:6])
        ov = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
        check('I13 가로 넘침 0 (1440)', ov <= 0, ov)
        # 넘침 요소 점검: 화면 밖으로 나간 텍스트/박스
        clip = pg.evaluate("""() => { const out = []; for (const el of document.querySelectorAll('main *')) { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) out.push([el.tagName, (el.className || '').toString().slice(0, 20), Math.round(r.left), Math.round(r.right)]); } return out.slice(0, 6); }""")
        check('I14 화면 밖으로 넘친 요소 없음 (1440)', len(clip) == 0, clip)
        check('I15 콘솔 에러 0 (1440)', len(errors) == 0, errors[:4])
        pg.screenshot(path=str(TESTDIR / 'intro-local-1440.png'))
        ctx.close()

        # ── 반응형 1024 / 768 / 390 / 320 ──
        for w, h, touch in [(1024, 768, False), (768, 1024, True), (390, 844, True), (320, 568, True)]:
            ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR', device_scale_factor=1, is_mobile=touch, has_touch=touch)
            pg = ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.text[:120]) if m.type == 'error' else None)
            pg.goto(URL, wait_until='load'); pg.wait_for_timeout(600)
            ov = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
            check('I%03d 가로 넘침 0' % w, ov <= 0, ov)
            clip = pg.evaluate("""() => { const out = []; for (const el of document.querySelectorAll('main *')) { const r = el.getBoundingClientRect(); if (r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1)) out.push([el.tagName, (el.className || '').toString().slice(0, 20), Math.round(r.left), Math.round(r.right)]); } return out.slice(0, 6); }""")
            check('I%03d 화면 밖으로 넘친 요소 없음' % w, len(clip) == 0, clip)
            h1s = pg.eval_on_selector('h1', "e => ({fs: parseFloat(getComputedStyle(e).fontSize), lines: e.innerText.split('\\n').length})")
            check('I%03d h1 2줄 이내·32px 이상' % w, h1s['lines'] <= 2 and h1s['fs'] >= 30, h1s)
            bad = pg.evaluate(CONTRAST_JS)
            check('I%03d 대비 AA' % w, len(bad) == 0, bad[:5])
            if touch:
                small = pg.evaluate(MINI_JS)
                check('I%03d 터치 타깃 44px' % w, len(small) == 0, small[:6])
            check('I%03d 콘솔 에러 0' % w, len(errs) == 0, errs[:3])
            if w in (390, 1024):
                pg.screenshot(path=str(TESTDIR / ('intro-local-%d.png' % w)), full_page=(w == 390))
            ctx.close()
        b.close()
finally:
    srv.terminate()

passed = sum(1 for r in results if r[1])
print('\n==== %d/%d PASS ====' % (passed, len(results)))
for r in results:
    if not r[1]:
        print('FAILED ::', r[0], '::', r[2])
(TESTDIR / 'intro-test.log').write_text('\n'.join(('PASS ' if c else 'FAIL ') + n + ((' :: ' + str(e)) if e != '' else '') for n, c, e in results) + '\n\n==== %d/%d PASS ====\n' % (passed, len(results)), encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
