#!/usr/bin/env python3
"""세계 주유소 기름값 랩 — 소개 페이지(intro.html) 테스트"""
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path('/workspace/projects'); PORT = 8805
BASE = f'http://127.0.0.1:{PORT}/world-fuel-lab/'
TESTDIR = Path('/workspace/projects/world-fuel-lab/assets/test'); TESTDIR.mkdir(parents=True, exist_ok=True)
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.9)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900})
        pg = ctx.new_page(); errs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE + 'intro.html', wait_until='networkidle'); pg.wait_for_timeout(400)
        check('I1 title', '세계 주유소 기름값 랩' in pg.title())
        check('I2 h1 하나', pg.locator('h1').count() == 1)
        check('I3 섹션 8개 이상', pg.locator('main > section').count() >= 8, pg.locator('main > section').count())
        # 지연 로드 이미지를 하나씩 화면에 올려 로드를 유도
        n_img = pg.locator('img').count()
        for k in range(n_img):
            pg.locator('img').nth(k).scroll_into_view_if_needed()
            pg.wait_for_timeout(80)
        pg.wait_for_timeout(700)
        pg.evaluate("window.scrollTo(0, 0)")
        pg.wait_for_timeout(200)
        imgs = pg.evaluate("() => Array.from(document.images).map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, w: i.naturalWidth, alt: i.alt}))")
        check('I4 이미지 전부 로드', len(imgs) >= 10 and all(i['ok'] for i in imgs), [(i['src'], i['w']) for i in imgs if not i['ok']])
        check('I5 스크린샷 10장 이상', len(imgs) >= 10, len(imgs))
        check('I6 alt 전부 있음(장식 아이콘 제외)', all((len(i['alt']) > 5) or i['src'].endswith('icon.svg') for i in imgs), [i['src'] for i in imgs if len(i['alt']) <= 5 and not i['src'].endswith('icon.svg')])
        txt = pg.locator('body').inner_text()
        for needle in ['한국 최저가 주유소', '세계 111개국', '국내 정선 DB 56곳', 'OpenStreetMap', 'Overpass API', '광고·수익 설정', '제휴·광고',
                       '111개국', '$4.43', '$0.023', '193배', '1,680~1,750', '88,200', '310,240', '70,700', '43,330', '1,610',
                       '45~48%', '50~56%', '14~19%', '오피넷', 'GlobalPetrolPrices.com', '외부성을 고려한 합리적 유류세 도출',
                       '주요국 수송용 석유제품가격 및 관련제도 비교 연구', '수송용 유류세 현황 및 주요 이슈', 'The Taxation of Motor Fuel']:
            check(f'I7 문구: {needle}', needle in txt)
        check('I8 CTA 앱 열기 링크', pg.locator('a.btn[href="./"]').count() >= 3)
        check('I9 앱 소개→앱 이동', pg.evaluate("() => { const a = document.querySelector('a.btn-primary[href=\"./\"]'); return !!a; }"))
        for anchor in ['#nearby', '#rank', '#calc', '#log', '#why', '#mobile', '#sources']:
            check(f'I10 앵커 {anchor}', pg.locator(f'{anchor}').count() == 1)
        ext = pg.eval_on_selector_all('a[target="_blank"]', "els => els.map(e => e.rel)")
        check('I11 외부 링크 noopener', len(ext) >= 2 and all('noopener' in r for r in ext), len(ext))
        check('I12 1440 넘침 0', pg.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
        pg.screenshot(path=str(TESTDIR / 'intro-local-1440.png'))
        pg.screenshot(path=str(TESTDIR / 'intro-local-1440-full.png'), full_page=True)

        # 반응형
        for w, h in [(1024, 768), (768, 1024), (390, 844), (320, 640)]:
            pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(200)
            o = pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            check(f'I13 {w}px 넘침 0', o <= 0, o)
            small = pg.evaluate("""() => Array.from(document.querySelectorAll('a.btn, .head-nav a, .brand')).map(e => { const r = e.getBoundingClientRect(); return {t: (e.textContent||'').trim().slice(0,20), w: Math.round(r.width), h: Math.round(r.height)}; }).filter(x => x.w > 0 && (x.h < 44 || x.w < 44))""")
            check(f'I14 {w}px 터치 타깃 44px', len(small) == 0, small[:4])
        pg.set_viewport_size({'width': 390, 'height': 844})
        pg.screenshot(path=str(TESTDIR / 'intro-local-390-full.png'), full_page=True)
        pg.set_viewport_size({'width': 1440, 'height': 900})
        # 링크로 앱 이동
        pg.goto(BASE + 'intro.html', wait_until='networkidle')
        pg.click('a.btn-primary[href="./"]')
        pg.wait_for_selector('html[data-ready="1"]')
        check('I15 앱 열기 버튼 → 앱 로드', '세계 유가 랭킹' in pg.locator('#panel-ranking').inner_text())
        check('I16 콘솔 에러 0', len(errs) == 0, errs[:3])
        ctx.close(); b.close()
finally:
    srv.terminate()
passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== INTRO RESULT: {passed}/{len(results)} PASS ===')
Path('/workspace/projects/world-fuel-lab/assets/test/intro-test.log').write_text(
    "\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(x)) if x else "") for n, ok, x in results) + f"\n=== {passed}/{len(results)} PASS ===\n", encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
