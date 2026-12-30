#!/usr/bin/env python3
"""PC 단독 HTML(/workspace/downloads/포토지오_PhotoGeo_AI.html) file:// 검증 (1440×900)."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

FILE = Path("/workspace/downloads/포토지오_PhotoGeo_AI.html")
URL = FILE.as_uri()
SAVE = Path("/workspace/projects/photogeo-ai/live")
SAVE.mkdir(parents=True, exist_ok=True)
results = []


def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra != "" else ""), flush=True)


src = FILE.read_text(encoding="utf-8")
check("standalone file exists & big", FILE.stat().st_size > 150000, FILE.stat().st_size)
check("standalone has inline style + script", "<style>" in src and "포토지오 (PhotoGeo AI) — app.js" in src)
check("standalone no personal identifiers", not any(x in src for x in ["hakmin0509", "bobkim", "3001-4507", "@gmail", "@naver"]), [x for x in ["hakmin0509", "bobkim", "3001-4507", "@gmail", "@naver"] if x in src])
check("standalone no intro link", 'href="./intro.html"' not in src and 'href="./style.css"' not in src and 'src="./app.js"' not in src)

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
    pg = ctx.new_page()
    pg.set_default_timeout(25000)
    errs, failed = [], []
    pg.on("console", lambda m: errs.append(m.text[:200]) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)[:200]))
    pg.on("requestfailed", lambda r: failed.append(r.url))
    pg.on("response", lambda r: failed.append(f"{r.status} {r.url}") if r.status >= 400 else None)

    pg.goto(URL, wait_until="load")
    pg.wait_for_timeout(1200)
    check("standalone title", "포토지오" in pg.title(), pg.title())
    check("standalone overflow 1440", pg.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)

    pg.click("#btnSampleGps")
    pg.wait_for_selector("#exifGrid:not([hidden])")
    pg.wait_for_function("document.querySelector('#coordsText').textContent === '37.35000, 126.94800'", timeout=8000)
    pg.wait_for_function("document.querySelector('#addrCountry').textContent !== '—'", timeout=30000)
    pg.wait_for_timeout(1200)
    info = pg.evaluate("""() => ({
        kv: document.querySelectorAll('#exifGrid .kv-row').length,
        coords: document.querySelector('#coordsText').textContent,
        badge: document.querySelector('#mapBadge').textContent,
        addr: [...document.querySelectorAll('.addr-v')].map(x => x.textContent),
        markers: document.querySelectorAll('.leaflet-marker-icon').length,
        tiles: document.querySelectorAll('.leaflet-tile-loaded').length
    })""")
    check("standalone EXIF parse", info["kv"] >= 6 and info["coords"] == "37.35000, 126.94800" and info["badge"] == "EXIF GPS", info)
    check("standalone Leaflet map from CDN", info["markers"] >= 1 and info["tiles"] >= 1, (info["markers"], info["tiles"]))
    check("standalone reverse geocoding", info["addr"] == ["대한민국 (KR)", "경기도", "군포시", "당동", "군포역1길 96"], info["addr"])

    pg.click("#tab-clues")
    for sel in ["[data-group='script'] [data-opt='ko']", "[data-group='line'] [data-opt='ld']", "[data-group='plate'] [data-opt='krw']", "[data-group='build'] [data-opt='lamps']"]:
        pg.locator(sel).scroll_into_view_if_needed()
        pg.click(sel)
    top = pg.evaluate("document.querySelector('.score-item').getAttribute('data-region')")
    check("standalone clue scorer KR", top == "KR", top)

    pg.click("#tab-papers")
    n = pg.locator(".paper-link").count()
    check("standalone 14 paper links", n == 14, n)
    pg.click("#tab-locate")
    pg.evaluate("window.scrollTo(0, 0)")
    pg.wait_for_timeout(400)
    pg.screenshot(path=str(SAVE / "standalone-1440.png"), full_page=False)

    check("standalone 0 console errors", len(errs) == 0, errs[:4])
    check("standalone 0 failed requests", len(failed) == 0, failed[:4])
    b.close()

fails = [r for r in results if not r[1]]
print(f"\nSTANDALONE TOTAL {len(results)} · PASS {len(results) - len(fails)} · FAIL {len(fails)}", flush=True)
sys.exit(1 if fails else 0)
