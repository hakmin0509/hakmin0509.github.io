#!/usr/bin/env python3
"""집안 정리·수납 체크 스튜디오 — 앱 모음 허브 카드·재집계·sitemap 테스트 (Playwright)"""
import os, re, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path("/workspace/hakmin0509.github.io-repo")
HUB = REPO / "apps" / "index.html"
SITEMAP = REPO / "sitemap.xml"
ICON = REPO / "apps" / "icons" / "tidy-home-studio.png"
PORT = 8866

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

hub = HUB.read_text(encoding="utf-8")
sm = SITEMAP.read_text(encoding="utf-8")
cards = re.findall(r'<article class="app" data-cat="(\w+)"', hub)
total = len(cards)
cnt = {k: cards.count(k) for k in ("health", "learn", "util", "biz")}
chip = dict((k, int(v)) for k, v in re.findall(r'data-filter="(\w+)"[^>]*>[^<]*<span class="n">(\d+)</span>', hub))
check("H01 허브에 카드 있음·유틸/게임", 'data-tidy-home-studio="1"' in hub and 'data-cat="util"' in hub.split('data-tidy-home-studio="1"')[0][-80:] and "집안 정리·수납 체크 스튜디오" in hub)
check("H02 article.app 수 = 칩 합계", total == sum(cnt.values()) and chip.get("all") == total and all(chip.get(k) == cnt[k] for k in cnt), (total, cnt, chip))
check("H03 안내 문구·og 개수 일치", ("지금까지 만든 %d개 앱입니다" % total) in hub and ("직접 만든 앱 %d개를" % total) in hub)
check("H04 meta description에 앱 이름", "집안 정리·수납 체크 스튜디오" in re.search(r'<meta name="description" content="([^"]*)"', hub).group(1))
check("H05 아이콘 파일 존재·apps/icons 참조", ICON.exists() and ICON.stat().st_size > 5000 and 'src="icons/tidy-home-studio.png"' in hub, ICON.stat().st_size if ICON.exists() else 0)
check("H06 sitemap 앱·소개 URL", "https://hakmin0509.github.io/tidy-home-studio/" in sm and "https://hakmin0509.github.io/tidy-home-studio/intro.html" in sm)
check("H07 카드 링크 앱·소개", 'href="https://hakmin0509.github.io/tidy-home-studio/"' in hub and 'href="https://hakmin0509.github.io/tidy-home-studio/intro.html"' in hub)

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=str(REPO), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        page = ctx.new_page(); page.set_default_timeout(20000)
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.goto(f"http://127.0.0.1:{PORT}/apps/", wait_until="networkidle"); page.wait_for_timeout(400)
        n = page.locator("article.app").count()
        n_util = page.locator('article.app[data-cat="util"]').count()
        vis_n = page.evaluate("() => Array.from(document.querySelectorAll('article.app')).filter(a => a.offsetParent !== null).length")
        check("H10 허브 DOM: article.app %d개·유틸/게임 %d개" % (n, n_util), n == total and n_util == cnt["util"] and vis_n == total, (n, n_util, vis_n))
        chip_all = page.locator('.chip[data-filter="all"] .n').inner_text()
        chip_util = page.locator('.chip[data-filter="util"] .n').inner_text()
        check("H11 칩 숫자 = DOM 개수", chip_all == str(n) and chip_util == str(n_util), (chip_all, chip_util))
        card = page.locator('article.app[data-tidy-home-studio="1"]')
        check("H12 내 카드 보임·이름·링크", card.count() == 1 and card.is_visible() and card.locator(".app-name").inner_text() == "집안 정리·수납 체크 스튜디오" and card.locator("a.btn-go").get_attribute("href") == "https://hakmin0509.github.io/tidy-home-studio/")
        card.scroll_into_view_if_needed(); page.wait_for_timeout(400)
        ok_icon = card.locator("img.app-icon").evaluate("i => i.complete && i.naturalWidth > 0")
        check("H13 내 카드 아이콘 로드", ok_icon)
        card.screenshot(path=str(Path("/workspace/projects/tidy-home-studio/assets/test") / "hub-card-1440.png"))
        page.click('.chip[data-filter="util"]'); page.wait_for_timeout(300)
        vis_util = page.evaluate("() => Array.from(document.querySelectorAll('article.app')).filter(a => a.offsetParent !== null).length")
        check("H14 '유틸/게임' 필터 → %d개·내 카드 포함" % cnt["util"], vis_util == cnt["util"] and card.is_visible(), vis_util)
        page.click('.chip[data-filter="all"]'); page.wait_for_timeout(200)
        # 390 넘침
        page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(300)
        sw_ = page.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)")
        check("H15 허브 390px 가로 넘침 0", sw_ <= 390, sw_)
        ctx.close(); b.close()
finally:
    srv.terminate()
real = [e for e in errors if "favicon" not in e]
check("H16 허브 콘솔 에러 0", len(real) == 0, real[:3])
passed = sum(1 for r in results if r[1])
print("\n==== %d / %d PASS ==== (허브 전체 %d · 유틸/게임 %d)" % (passed, len(results), total, cnt["util"]))
if passed != len(results):
    for nm, ok, ex in results:
        if not ok: print(" -", nm, ex)
sys.exit(0 if passed == len(results) else 1)
