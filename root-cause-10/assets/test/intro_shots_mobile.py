#!/usr/bin/env python3
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path('/workspace/projects'); PORT = 8826
BASE = f'http://127.0.0.1:{PORT}/root-cause-10/'
OUT = Path('/workspace/projects/root-cause-10/assets/intro'); OUT.mkdir(parents=True, exist_ok=True)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        m = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
        mp = m.new_page()
        errs = []
        mp.on('pageerror', lambda e: errs.append(str(e)))
        mp.goto(BASE, wait_until='domcontentloaded'); mp.wait_for_selector('html[data-ready="1"]'); mp.wait_for_timeout(400)
        mp.click('.preset[data-preset="study"]'); mp.wait_for_timeout(450)
        mp.evaluate("document.getElementById('toast').classList.remove('show'); void 0")
        mp.wait_for_timeout(150)
        mp.screenshot(path=str(OUT / 'shot-mobile-start-390.png'))
        mp.click('.tabbar .tab[data-tab="builder"]'); mp.wait_for_timeout(450)
        mp.evaluate("document.getElementById('toast').classList.remove('show'); void 0")
        mp.wait_for_timeout(150)
        mp.screenshot(path=str(OUT / 'shot-mobile-builder-390.png'))
        mp.click('.tabbar .tab[data-tab="prompt"]'); mp.wait_for_timeout(450)
        mp.evaluate("document.getElementById('toast').classList.remove('show'); void 0")
        mp.wait_for_timeout(150)
        mp.screenshot(path=str(OUT / 'shot-mobile-prompt-390.png'))
        print('errors:', errs)
        b.close()
finally:
    srv.terminate()
