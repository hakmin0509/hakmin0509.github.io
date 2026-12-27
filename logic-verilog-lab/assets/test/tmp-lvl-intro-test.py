#!/usr/bin/env python3
"""반도체 논리회로 & RTL 설계 스튜디오 — 소개 페이지(intro.html) 로컬 검증"""
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path('/workspace/projects'); PORT = 8856
BASE = f'http://127.0.0.1:{PORT}/logic-verilog-lab/intro.html'
OUT = Path('/workspace/projects/logic-verilog-lab/assets/intro')
TESTDIR = Path('/workspace/projects/logic-verilog-lab/assets/test'); TESTDIR.mkdir(parents=True, exist_ok=True)
results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra else ''), flush=True)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900})
        pg = ctx.new_page(); errs = []; ext = []; bad = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('response', lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)
        pg.on('request', lambda r: ext.append(r.url) if r.url.startswith('http') and f'127.0.0.1:{PORT}' not in r.url else None)
        resp = pg.goto(BASE, wait_until='networkidle'); pg.wait_for_timeout(400)
        check('I1 HTTP 200', resp.status == 200)
        check('I2 title', '반도체 논리회로' in pg.title() and 'Logic & Verilog Lab' in pg.title())
        check('I3 h1 하나', pg.locator('h1').count() == 1)
        lines = pg.evaluate("(() => { const h = document.querySelector('h1'); const cs = getComputedStyle(h); return Math.round(h.getBoundingClientRect().height / parseFloat(cs.lineHeight)); })()")
        check('I4 h1 두 줄 이내(1440)', lines <= 2, lines)
        html = (ROOT / 'logic-verilog-lab/intro.html').read_text(encoding='utf-8')
        check('I5 다크 규칙 없음', 'prefers-color-scheme: dark' not in html.replace(' ', ''))
        check('I6 배경색 #F7F8FA', pg.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(247, 248, 250)')
        pg.evaluate("""async () => { const de = document.documentElement; de.style.scrollBehavior = 'auto'; const h = de.scrollHeight; for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); }""")
        pg.wait_for_timeout(500)
        imgs = pg.evaluate("Array.from(document.images).map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, alt: i.getAttribute('alt'), w: i.naturalWidth}))")
        check('I7 이미지 11장', len(imgs) == 11, len(imgs))
        check('I8 이미지 전부 로드', all(i['ok'] for i in imgs), [i['src'] for i in imgs if not i['ok']])
        check('I9 본문 이미지 alt', all((i['alt'] or '').strip() for i in imgs if i['src'] != './icons/icon-192.png'))
        check('I10 섹션 10개(8개 이상)', pg.locator('main > section').count() >= 8, pg.locator('main > section').count())
        check('I11 앱 링크 3곳 이상', pg.locator('a[href="./"]').count() >= 3, pg.locator('a[href="./"]').count())
        hrefs = pg.eval_on_selector_all('a[href^="#"]', 'els => els.map(e => e.getAttribute("href"))')
        anchors_ok = all(pg.locator(h).count() == 1 for h in hrefs)
        check('I12 내부 앵커 대상 존재', anchors_ok and len(hrefs) >= 5, hrefs)
        check('I13 외부 도메인 요청 0', len(ext) == 0, ext[:3])
        check('I14 4xx/5xx 0', len(bad) == 0, bad[:3])
        # 이미지 크기 속성 실제와 일치 (CLS 방지)
        dims = pg.evaluate("Array.from(document.images).filter(i => i.getAttribute('src') !== './icons/icon-192.png').map(i => ({src: i.getAttribute('src').split('/').pop(), ok: +i.getAttribute('width') === i.naturalWidth && +i.getAttribute('height') === i.naturalHeight}))")
        check('I14b 이미지 width/height 속성 일치', all(d['ok'] for d in dims), [d for d in dims if not d['ok']])
        small = pg.evaluate("""() => { const out=[]; document.querySelectorAll('a, button').forEach(el => { const r = el.getBoundingClientRect(); if (r.width && r.height && r.height < 44 && !el.closest('p')) out.push((el.className||el.tagName)+':'+Math.round(r.height)); }); return out; }""")
        check('I15 터치 타깃 44px', len(small) == 0, small[:6])
        for w in (1440, 1024, 820, 768, 390, 320):
            pg.set_viewport_size({'width': w, 'height': 900}); pg.wait_for_timeout(200)
            o = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            check(f'I16 {w}px 넘침 0', o <= 0, o)
            cols = pg.evaluate("getComputedStyle(document.querySelector('.hero-grid')).gridTemplateColumns.split(' ').length")
            if w <= 899:
                check(f'I17 {w}px 히어로 1열', cols == 1, cols)
            else:
                check(f'I17 {w}px 히어로 2열', cols == 2, cols)
        pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(200)
        lines_m = pg.evaluate("(() => { const h = document.querySelector('h1'); const cs = getComputedStyle(h); return Math.round(h.getBoundingClientRect().height / parseFloat(cs.lineHeight)); })()")
        check('I18 390px h1 두 줄 이내', lines_m <= 2, lines_m)
        pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(250)
        pg.screenshot(path=str(OUT / 'intro-local-1440.png'), full_page=True)
        pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(250)
        pg.screenshot(path=str(OUT / 'intro-local-390.png'), full_page=True)
        pg.set_viewport_size({'width': 320, 'height': 700}); pg.wait_for_timeout(200)
        pg.screenshot(path=str(OUT / 'intro-local-320.png'), full_page=True)
        check('I19 콘솔·페이지 에러 0', len(errs) == 0, errs[:3])
        b.close()
finally:
    srv.terminate()
passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== INTRO RESULT: {passed}/{len(results)} PASS ===')
(TESTDIR / 'intro-test.log').write_text('\n'.join(('PASS ' if ok else 'FAIL ') + n + ((' :: ' + str(x)) if x else '') for n, ok, x in results) + f'\n=== {passed}/{len(results)} PASS ===\n', encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
