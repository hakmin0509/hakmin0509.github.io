#!/usr/bin/env python3
"""키네틱 런칭 영상 스튜디오 — 소개 페이지용 실제 앱 스크린샷 촬영"""
import base64, os, subprocess, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = "/workspace/projects"; PORT = 8842
PROJ = Path("/workspace/projects/cinetic-web-studio")
OUT = PROJ / "assets" / "intro"; OUT.mkdir(parents=True, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
BASE = f"http://127.0.0.1:{PORT}/cinetic-web-studio/"

def save_canvas(pg, name):
    data = pg.evaluate("() => document.querySelector('#stage').toDataURL('image/png')")
    b64 = data.split(',', 1)[1]
    (OUT / name).write_bytes(base64.b64decode(b64))
    print('canvas', name, Image.open(OUT / name).size)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", device_scale_factor=1)
        pg = ctx.new_page(); pg.set_default_timeout(20000)
        pg.goto(BASE, wait_until="load")
        pg.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        pg.wait_for_timeout(300)
        # 1) 히어로: Cut 1 Cobalt 9:16
        pg.evaluate("() => window.CineticStudio.setTime(1.8)")
        pg.wait_for_timeout(200)
        pg.screenshot(path=str(OUT / "shot-hero-1440.png"))
        save_canvas(pg, "cut-1-916.png")
        for i, t in enumerate([4.8, 7.9, 8.9, 11.4], start=2):
            pg.evaluate(f"() => window.CineticStudio.setTime({t})"); pg.wait_for_timeout(120)
            save_canvas(pg, f"cut-{i}-916.png")
        # 2) 팔레트 4종 (Cut 1, 1.8초)
        for ink in ["Cobalt", "Coral", "Lagoon", "Obsidian"]:
            pg.click(f'#paletteGroup .palette-btn[data-ink="{ink}"]'); pg.wait_for_timeout(100)
            pg.evaluate("() => window.CineticStudio.setTime(1.8)"); pg.wait_for_timeout(120)
            save_canvas(pg, f"palette-{ink.lower()}.png")
        pg.click('#paletteGroup .palette-btn[data-ink="Cobalt"]'); pg.wait_for_timeout(100)
        # 3) 비율 16:9, 1:1
        pg.click('#ratioGroup .seg-btn[data-ratio="16:9"]'); pg.wait_for_timeout(120)
        pg.evaluate("() => window.CineticStudio.setTime(1.8)"); pg.wait_for_timeout(120)
        save_canvas(pg, "ratio-169.png")
        pg.evaluate("() => window.CineticStudio.setTime(7.9)"); pg.wait_for_timeout(120)
        save_canvas(pg, "ratio-169-cards.png")
        pg.click('#ratioGroup .seg-btn[data-ratio="1:1"]'); pg.wait_for_timeout(120)
        pg.evaluate("() => window.CineticStudio.setTime(4.8)"); pg.wait_for_timeout(120)
        save_canvas(pg, "ratio-11.png")
        pg.click('#ratioGroup .seg-btn[data-ratio="9:16"]'); pg.wait_for_timeout(120)
        # 4) 대본 탭 (프로젝트 1개 저장된 상태)
        pg.click('#tab-script'); pg.wait_for_timeout(250)
        pg.fill('#projName', '순공코치 봄 캠페인')
        pg.click('#saveProjBtn'); pg.wait_for_timeout(250)
        pg.evaluate("() => window.CineticStudio.setTime(1.8)")
        pg.screenshot(path=str(OUT / "shot-script-1440.png"), full_page=True)
        # 5) 내보내기 탭
        pg.click('#tab-export'); pg.wait_for_timeout(250)
        pg.screenshot(path=str(OUT / "shot-export-1440.png"), full_page=True)
        # 6) 가이드 탭
        pg.click('#tab-guide'); pg.wait_for_timeout(250)
        pg.screenshot(path=str(OUT / "shot-guide-1440.png"), full_page=True)
        ctx.close()

        # 모바일 390
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); pg.set_default_timeout(20000)
        pg.goto(BASE, wait_until="load")
        pg.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        pg.wait_for_timeout(300)
        pg.evaluate("() => window.CineticStudio.setTime(1.8)"); pg.wait_for_timeout(200)
        pg.screenshot(path=str(OUT / "shot-mobile-390.png"))
        pg.click('#tabm-script'); pg.wait_for_timeout(250)
        pg.screenshot(path=str(OUT / "shot-mobile-script-390.png"))
        pg.click('#tabm-export'); pg.wait_for_timeout(250)
        pg.screenshot(path=str(OUT / "shot-mobile-export-390.png"))
        ctx.close(); b.close()
finally:
    srv.terminate()
for f in sorted(OUT.iterdir()):
    with Image.open(f) as im:
        print(f.name, im.size, f.stat().st_size)
