#!/usr/bin/env python3
"""포토지오 소개 페이지용 실사용 화면 3장 캡처 (390×844 @2x = 780×1688 JPG).
사용: python3 capture_intro.py <BASE_URL> <OUT_DIR>"""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8123/photogeo-ai/"
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else "/workspace/photogeo_local/intro")
OUT.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, locale="ko-KR")
    pg = ctx.new_page()
    pg.set_default_timeout(25000)

    # ── 1. 위치 판독: GPS 샘플 → EXIF·지도 핀·주소 ──
    pg.goto(BASE, wait_until="networkidle")
    pg.wait_for_timeout(400)
    pg.click("#btnSampleGps")
    pg.wait_for_selector("#exifGrid:not([hidden])")
    pg.wait_for_function("document.querySelector('#addrCountry').textContent !== '—'")
    pg.wait_for_function("document.querySelectorAll('.leaflet-tile-loaded').length >= 4")
    pg.wait_for_function("!document.querySelector('#toast').classList.contains('show')")
    pg.wait_for_timeout(500)
    # 지도 카드가 화면에 보이도록 스크롤 (사진 미리보기 위주 → 지도·주소까지 보이는 위치)
    pg.evaluate("window.scrollTo(0, document.querySelector('#mapCard').offsetTop - 120)")
    pg.wait_for_timeout(500)
    pg.screenshot(path=str(OUT / "intro-1.jpg"), type="jpeg", quality=88)

    # ── 2. 단서 분석: 대한민국 1순위 ──
    pg.click("#tab-clues")
    for sel in ["[data-group='script'] [data-opt='ko']", "[data-group='line'] [data-opt='ld']",
                "[data-group='plate'] [data-opt='krw']", "[data-group='build'] [data-opt='lamps']",
                "[data-group='nature'] [data-opt='pine']"]:
        pg.locator(sel).scroll_into_view_if_needed()
        pg.click(sel)
        pg.wait_for_timeout(120)
    pg.evaluate("window.scrollTo(0, 0)")
    pg.wait_for_timeout(500)
    pg.screenshot(path=str(OUT / "intro-2.jpg"), type="jpeg", quality=88)

    # ── 3. 논문·깃허브 ──
    pg.click("#tab-papers")
    pg.evaluate("window.scrollTo(0, 0)")
    pg.wait_for_timeout(500)
    pg.screenshot(path=str(OUT / "intro-3.jpg"), type="jpeg", quality=88)

    b.close()

from PIL import Image
for f in ["intro-1.jpg", "intro-2.jpg", "intro-3.jpg"]:
    im = Image.open(OUT / f)
    print(f, im.size, f"{(OUT / f).stat().st_size:,} bytes")
