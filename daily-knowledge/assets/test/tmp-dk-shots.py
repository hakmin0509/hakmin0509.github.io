#!/usr/bin/env python3
import os, subprocess, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = "/workspace/projects"; PORT = 8833
OUT = Path("/workspace/projects/daily-knowledge/assets/intro"); OUT.mkdir(parents=True, exist_ok=True)
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
def size(p):
    with Image.open(p) as im: return im.size

try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        # 데스크톱
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", device_scale_factor=1)
        pg = ctx.new_page(); pg.set_default_timeout(20000)
        pg.goto(f"http://127.0.0.1:{PORT}/daily-knowledge/", wait_until="networkidle"); pg.wait_for_timeout(500)
        pg.screenshot(path=str(OUT / "shot-hero-1440.png"))
        pg.screenshot(path=str(OUT / "shot-roadmap-wide-1440.png"), full_page=True, clip={"x":0,"y":0,"width":1440,"height":960})
        # 상세 (퀴즈 정답 + 메모 + 완료 상태)
        pg.click('.topic-row[data-id="eco-03"]'); pg.wait_for_timeout(300)
        pg.click('.quiz-opt[data-i="1"]'); pg.wait_for_timeout(200)
        pg.fill('#memoInput', '가격이 오르면 사려는 양은 줄고 팔려는 양은 는다. 수요 곡선 자체가 움직이는 건 소득·기술 같은 다른 요인이다.'); pg.click('#memoSave'); pg.wait_for_timeout(200)
        pg.click('#detailDone'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / "shot-detail-1440.png"), full_page=True)
        pg.click('#detailBack'); pg.wait_for_timeout(300)
        pg.click('.topic-row[data-id="eco-04"]'); pg.wait_for_timeout(300)
        pg.click('.quiz-opt[data-i="0"]'); pg.wait_for_timeout(200)
        pg.click('#detailBack'); pg.wait_for_timeout(300)
        pg.wait_for_timeout(3200)
        pg.click('#tab-study'); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / "shot-study-1440.png"), full_page=True)
        pg.click('#tab-notes'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / "shot-notes-1440.png"), full_page=True)
        pg.click('#tab-guide'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / "shot-guide-1440.png"), full_page=True)
        ctx.close()
        # 모바일
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", device_scale_factor=1, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); pg.set_default_timeout(20000)
        pg.goto(f"http://127.0.0.1:{PORT}/daily-knowledge/", wait_until="networkidle"); pg.wait_for_timeout(500)
        pg.screenshot(path=str(OUT / "shot-mobile-roadmap-390.png"))
        pg.click('#tabm-study'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / "shot-mobile-study-390.png"))
        pg.click('#tabm-notes'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / "shot-mobile-notes-390.png"))
        pg.click('#tabm-roadmap'); pg.wait_for_timeout(200)
        pg.click('.topic-row[data-id="eco-03"]'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / "shot-mobile-detail-390.png"))
        ctx.close(); b.close()
finally:
    srv.terminate()
for f in sorted(OUT.iterdir()):
    print(f.name, size(f))
