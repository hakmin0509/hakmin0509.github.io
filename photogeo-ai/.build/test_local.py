#!/usr/bin/env python3
"""로컬 임시 점검: 앱 콘솔 오류·가로 넘침·샘플 EXIF 판독·역지오코딩·단서 분석·논문 탭."""
import sys, json
from playwright.sync_api import sync_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8123/photogeo-ai/"
OUT = sys.argv[2] if len(sys.argv) > 2 else "/workspace/photogeo_local"

import os
os.makedirs(OUT, exist_ok=True)

def run(page, vw, vh, tag):
    errors, failed = [], []
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("PAGEERROR " + str(e)))
    page.on("requestfailed", lambda r: failed.append(r.url + " :: " + str(r.failure)))
    page.on("response", lambda r: failed.append(f"{r.status} {r.url}") if r.status >= 400 else None)

    page.goto(BASE, wait_until="networkidle")
    page.wait_for_timeout(600)
    sw = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
    print(f"[{tag}] initial overflow={sw}")

    page.click("#btnSampleGps")
    page.wait_for_selector("#exifGrid:not([hidden])", timeout=8000)
    page.wait_for_function("document.querySelector('#addrCountry').textContent !== '—'", timeout=20000)
    page.wait_for_timeout(1500)
    info = page.evaluate("""() => ({
      kv: [...document.querySelectorAll('#exifGrid .kv-row')].map(r => r.innerText.replace(/\\n/g,': ')),
      coords: document.querySelector('#coordsText').textContent,
      badge: document.querySelector('#mapBadge').textContent,
      addr: [...document.querySelectorAll('.addr-v')].map(x => x.textContent),
      links: ['linkGoogle','linkNaver','linkKakao'].map(id => document.getElementById(id).href),
      markers: document.querySelectorAll('.leaflet-marker-icon').length,
      tiles: document.querySelectorAll('.leaflet-tile-loaded').length,
      overflow: document.documentElement.scrollWidth - window.innerWidth
    })""")
    print(f"[{tag}] GPS sample ->", json.dumps(info, ensure_ascii=False))
    page.screenshot(path=f"{OUT}/{tag}-1-gps.png", full_page=True)

    # 샘플 ② EXIF 없음
    page.click("#btnSampleNoExif")
    page.wait_for_function("document.querySelector('#exifBadge').textContent === 'EXIF 없음'", timeout=8000)
    print(f"[{tag}] noexif badge ->", page.inner_text("#exifEmpty"))

    # 탭2
    page.click("#tab-clues")
    page.wait_for_timeout(300)
    print(f"[{tag}] clue overflow=", page.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
    for sel in ["[data-group='script'] [data-opt='ko']", "[data-group='line'] [data-opt='ld']",
                "[data-group='plate'] [data-opt='krw']", "[data-group='build'] [data-opt='lamps']",
                "[data-group='nature'] [data-opt='pine']"]:
        page.click(sel)
        page.wait_for_timeout(120)
    scores = page.evaluate("""() => [...document.querySelectorAll('.score-item')].map(li => li.getAttribute('data-region') + ' ' + li.querySelector('.score-pct').textContent + ' ' + (li.querySelector('.score-bar i').style.width))""")
    print(f"[{tag}] scores ->", scores)
    page.screenshot(path=f"{OUT}/{tag}-2-clues.png", full_page=True)
    print(f"[{tag}] clue overflow after=", page.evaluate("document.documentElement.scrollWidth - window.innerWidth"))

    # 탭3
    page.click("#tab-papers")
    page.wait_for_timeout(300)
    papers = page.evaluate("""() => ({links: [...document.querySelectorAll('.paper-link')].map(a => a.href), overflow: document.documentElement.scrollWidth - window.innerWidth})""")
    print(f"[{tag}] papers count={len(papers['links'])} overflow={papers['overflow']}")
    print(f"[{tag}] paper links ->", papers["links"])
    page.screenshot(path=f"{OUT}/{tag}-3-papers.png", full_page=True)

    print(f"[{tag}] console errors={errors}")
    print(f"[{tag}] failed requests={failed}")
    page.remove_listener("console", lambda m: None)
    return errors, failed


with sync_playwright() as p:
    b = p.chromium.launch()
    for (vw, vh, tag) in [(390, 844, "m"), (1440, 900, "d")]:
        ctx = b.new_context(viewport={"width": vw, "height": vh}, device_scale_factor=2, locale="ko-KR")
        pg = ctx.new_page()
        run(pg, vw, vh, tag)
        ctx.close()
    b.close()
