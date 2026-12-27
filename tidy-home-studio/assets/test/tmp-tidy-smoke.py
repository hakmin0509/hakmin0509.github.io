#!/usr/bin/env python3
"""집안 정리·수납 체크 스튜디오 — 첫 스모크(로드·콘솔·스크린샷)"""
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects")
PROJ = ROOT / "tidy-home-studio"
OUT = PROJ / "assets" / "test"
PORT = 8861
BASE = f"http://127.0.0.1:{PORT}/tidy-home-studio/"

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        page = ctx.new_page()
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("requestfailed", lambda r: errors.append("reqfail: " + r.url))
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        page.wait_for_timeout(400)
        print("title:", page.title())
        print("ready ok; items:", page.evaluate("() => window.TidyHomeStudio.getState().items.length"))
        page.screenshot(path=str(OUT / "smoke-1440-check.png"), full_page=False)
        for tab in ("declutter", "storage", "guide"):
            page.click(f"#tab-{tab}")
            page.wait_for_timeout(250)
            page.screenshot(path=str(OUT / f"smoke-1440-{tab}.png"), full_page=False)
            sw = page.evaluate("() => document.documentElement.scrollWidth")
            print(tab, "scrollWidth 1440:", sw)
        ctx2 = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", device_scale_factor=2)
        page2 = ctx2.new_page()
        page2.on("console", lambda m: errors.append("console(390): " + m.text) if m.type == "error" else None)
        page2.on("pageerror", lambda e: errors.append("pageerror(390): " + str(e)))
        page2.goto(BASE, wait_until="networkidle")
        page2.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        page2.wait_for_timeout(300)
        page2.screenshot(path=str(OUT / "smoke-390-check.png"))
        for tab in ("declutter", "storage", "guide"):
            page2.click(f"#tabm-{tab}")
            page2.wait_for_timeout(250)
            page2.screenshot(path=str(OUT / f"smoke-390-{tab}.png"))
            print(tab, "scrollWidth 390:", page2.evaluate("() => document.documentElement.scrollWidth"))
        ctx3 = b.new_context(viewport={"width": 320, "height": 640}, locale="ko-KR")
        page3 = ctx3.new_page()
        page3.goto(BASE, wait_until="networkidle")
        page3.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        page3.wait_for_timeout(300)
        page3.screenshot(path=str(OUT / "smoke-320-check.png"))
        for tab in ("declutter", "storage", "guide"):
            page3.click(f"#tabm-{tab}")
            page3.wait_for_timeout(250)
            print(tab, "scrollWidth 320:", page3.evaluate("() => document.documentElement.scrollWidth"))
        b.close()
finally:
    srv.terminate()
print("ERRORS:", errors)
