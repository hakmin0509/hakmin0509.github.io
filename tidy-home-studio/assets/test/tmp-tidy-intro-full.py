#!/usr/bin/env python3
"""소개 페이지 전체를 900px 창 단위로 나눠 촬영(검수용)"""
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects"); PROJ = ROOT / "tidy-home-studio"; OUT = PROJ / "assets" / "test"
PORT = 8865; BASE = f"http://127.0.0.1:{PORT}/tidy-home-studio/intro.html"
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        page = ctx.new_page()
        page.goto(BASE, wait_until="load"); page.wait_for_timeout(300)
        page.evaluate("() => { document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'); }")
        page.wait_for_timeout(800)
        h = page.evaluate("() => document.body.scrollHeight")
        print("full height", h)
        y = 0; n = 0
        while y < h and n < 12:
            page.evaluate(f"() => window.scrollTo(0, {y})"); page.wait_for_timeout(250)
            page.screenshot(path=str(OUT / f"intro-full-part-{n}.png"))
            y += 850; n += 1
        print("parts", n)
        ctx.close(); b.close()
finally:
    srv.terminate()
