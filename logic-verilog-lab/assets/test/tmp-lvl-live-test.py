#!/usr/bin/env python3
"""반도체 논리회로 & RTL 설계 스튜디오 — 라이브(GitHub Pages) 검수 테스트"""
import json, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = "https://hakmin0509.github.io/logic-verilog-lab/"
INTRO = BASE + "intro.html"
HUB = "https://hakmin0509.github.io/apps/"
SHOTS = Path("/workspace/projects/logic-verilog-lab/assets/live"); SHOTS.mkdir(parents=True, exist_ok=True)
TESTDIR = Path("/workspace/projects/logic-verilog-lab/assets/test"); TESTDIR.mkdir(parents=True, exist_ok=True)
results = []


def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)


def http(url):
    try:
        req = urllib.request.Request(url, headers={"Cache-Control": "no-cache"})
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, len(r.read())
    except Exception as e:
        return 0, str(e)


# ── 정적 자산 200 확인 ─────────────────────────
assets = [
    BASE, INTRO, BASE + "manifest.json", BASE + "sw.js",
    BASE + "icons/icon-192.png", BASE + "icons/icon-512.png", BASE + "icons/icon-maskable-512.png", BASE + "icons/icon.svg",
    BASE + "assets/intro/shot-hero-1440.png", BASE + "assets/intro/shot-fulladder-1440.png",
    BASE + "assets/intro/shot-wave-1440.png", BASE + "assets/intro/shot-truth-1440.png",
    BASE + "assets/intro/shot-verilog-1440.png", BASE + "assets/intro/shot-mission-1440.png",
    BASE + "assets/intro/shot-mobile-design-390.png", BASE + "assets/intro/shot-mobile-analyze-390.png",
    BASE + "assets/intro/shot-mobile-verilog-390.png", BASE + "assets/intro/shot-mobile-guide-390.png",
    "https://hakmin0509.github.io/apps/icons/logic-verilog-lab.png",
    HUB, "https://hakmin0509.github.io/sitemap.xml",
]
bad = []
for u in assets:
    code, size = http(u)
    if code != 200:
        bad.append((u, code, size))
check(f"all {len(assets)} live assets HTTP 200", len(bad) == 0, bad)
sm = urllib.request.urlopen("https://hakmin0509.github.io/sitemap.xml", timeout=30).read().decode("utf-8")
check("sitemap has logic-verilog-lab + intro", "https://hakmin0509.github.io/logic-verilog-lab/" in sm and "https://hakmin0509.github.io/logic-verilog-lab/intro.html" in sm)

def gotab(pg, name):
    w = pg.viewport_size["width"]
    pg.click((f'.tabs .tab[data-tab="{name}"]' if w >= 768 else f'.tabbar .tab[data-tab="{name}"]'))
    pg.wait_for_timeout(340)

def hide_toast(pg):
    pg.evaluate("(() => { const t = document.getElementById('toast'); if (t) { t.classList.remove('show'); t.style.transition = 'none'; t.style.opacity = '0'; } })()")

with sync_playwright() as p:
    browser = p.chromium.launch()

    # ── 라이브 앱 (1440) ──────────────────────────
    ctx = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", permissions=["clipboard-read", "clipboard-write"])
    page = ctx.new_page(); page.set_default_timeout(15000)
    errs = []; ext = []
    page.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    page.on("request", lambda r: ext.append(r.url) if r.url.startswith("http") and not r.url.startswith("https://hakmin0509.github.io/") else None)
    page.goto(BASE, wait_until="load"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(500)
    check("live title", "반도체 논리회로" in page.title() and "Logic & Verilog Lab" in page.title(), page.title())
    check("live data-ready", page.evaluate("document.documentElement.getAttribute('data-ready')") == "1")
    check("live manifest link", page.locator('link[rel="manifest"]').get_attribute("href") == "./manifest.json")
    sw = page.evaluate("""() => new Promise(res => {
        if (!('serviceWorker' in navigator)) return res(null);
        let done = false;
        navigator.serviceWorker.ready.then(r => { done = true; res(r.active ? r.active.scriptURL : 'no-active'); });
        setTimeout(() => { if (!done) res('timeout'); }, 10000);
    })""")
    check("live SW active", sw and sw.endswith("/logic-verilog-lab/sw.js"), sw)
    scope = page.evaluate("""async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? r.scope : null; }""")
    check("live SW scope", scope and scope.endswith("/logic-verilog-lab/"), scope)
    page.reload(wait_until="load"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(400)
    ctrl = page.evaluate("navigator.serviceWorker.controller ? navigator.serviceWorker.controller.scriptURL : null")
    check("live SW 페이지 제어(controller)", ctrl and ctrl.endswith("/logic-verilog-lab/sw.js"), ctrl)
    man = page.evaluate("async () => { const r = await fetch('./manifest.json'); const j = await r.json(); return {name:j.name, start:j.start_url, scope:j.scope, display:j.display, icons:j.icons.length, maskable:j.icons.some(i=>i.purpose==='maskable'), svg:j.icons.some(i=>i.type==='image/svg+xml'), theme:j.theme_color}; }")
    check("live manifest", "Logic & Verilog Lab" in man["name"] and man["start"] == "/logic-verilog-lab/" and man["display"] == "standalone" and man["icons"] == 4 and man["maskable"] and man["svg"], man)
    # 기본 반가산기
    check("live default halfadder 6/6", page.locator(".comp").count() == 6 and page.locator(".wire").count() == 6)
    page.locator(".comp.in").nth(0).click(); page.wait_for_timeout(150)
    outv = page.eval_on_selector_all(".comp.out", "els => els.map(e => +e.dataset.val)")
    check("live toggle A → S=1", outv == [1, 0], outv)
    check("live wire-flow on", page.locator(".wire-flow.on").count() >= 1)
    page.keyboard.press("Escape"); hide_toast(page); page.wait_for_timeout(120)
    page.screenshot(path=str(SHOTS / "live-desktop-1440.png"))
    # 전가산기
    page.click('.preset[data-preset="fulladder"]'); page.wait_for_timeout(250)
    check("live fulladder 10/12", page.locator(".comp").count() == 10 and page.locator(".wire").count() == 12)
    page.locator(".comp.in").nth(0).click(); page.locator(".comp.in").nth(2).click(); page.wait_for_timeout(120)
    outv = page.eval_on_selector_all(".comp.out", "els => els.map(e => +e.dataset.val)")
    check("live fulladder A=1,B=0,Cin=1 → S=0,Cout=1", outv == [0, 1], outv)
    # DFF + 클럭
    page.click('.preset[data-preset="dff"]'); page.wait_for_timeout(250)
    page.locator(".comp.in").nth(0).click(); page.wait_for_timeout(100)
    page.click("#btnClkStep"); page.wait_for_timeout(150)
    check("live DFF step → Q=1", page.eval_on_selector_all(".comp.out", "els => els.map(e => +e.dataset.val)") == [1])
    # 진리표 · 파형
    page.click('.preset[data-preset="halfadder"]'); page.wait_for_timeout(250)
    gotab(page, "analyze")
    rows = page.eval_on_selector_all("#truthWrap table.truth tbody tr", 'trs => trs.map(t => Array.from(t.querySelectorAll("td")).map(td => td.textContent.trim()).join(""))')
    check("live truth table 4 rows", rows == ["00000", "10110", "21010", "31101"], rows)
    expr = page.locator("#exprList").inner_text()
    check("live bool expr", "S = (A⊕B)" in expr and "Σm(1, 2)" in expr)
    page.click("#btnCopyCsv"); page.wait_for_timeout(250)
    try:
        csv = page.evaluate("navigator.clipboard.readText()")
        check("live CSV copy", csv.split("\n")[0] == "#,A,B,S,C" and len(csv.split("\n")) == 5, csv.replace("\n", " | ")[:80])
    except Exception as e:
        check("live CSV copy", False, str(e))
    page.click("#btnWaveStep"); page.wait_for_timeout(200)
    check("live wave samples 3", page.evaluate("window.__lvl.state.samples.length") == 3)
    # Verilog + 미션
    gotab(page, "verilog")
    vcode = page.locator("#verilogOut").inner_text()
    check("live verilog module", "module circuit_design" in vcode and "assign xor_1 = A ^ B;" in vcode and "endmodule" in vcode)
    page.click('.mission[data-mission="m2"]'); page.wait_for_timeout(120)
    page.click("#btnLoadSolution"); page.wait_for_timeout(240)
    page.click("#btnRunTb"); page.wait_for_timeout(220)
    summ = page.locator("#tbResult .tb-summary").inner_text()
    check("live mission m2 solution PASS", "PASS" in summ and "미션 통과" in summ, summ)
    page.click('.mission[data-mission="m4"]'); page.wait_for_timeout(120)
    page.click("#btnLoadStarter"); page.wait_for_timeout(240)
    page.click("#btnRunTb"); page.wait_for_timeout(220)
    check("live mission m4 starter FAIL", "FAIL" in page.locator("#tbResult .tb-summary").inner_text())
    # 저장
    gotab(page, "design")
    page.click('.preset[data-preset="srlatch"]'); page.wait_for_timeout(250)
    page.fill("#saveName", "라이브 검수 회로")
    page.click("#btnSaveCircuit"); page.wait_for_timeout(200)
    check("live save to localStorage", page.locator(".saved-item").count() == 1 and "라이브 검수 회로" in page.locator("#savedList").inner_text())
    page.reload(wait_until="load"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(350)
    check("live reload 유지", page.locator(".comp").count() == 5 and page.locator(".saved-item").count() == 1)
    check("live desktop no overflow", page.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
    check("live app console errors 0", len(errs) == 0, errs[:4])
    check("live app 외부 도메인 요청 0", len(ext) == 0, ext[:3])
    ctx.close()

    # ── 라이브 앱 (390 모바일) ────────────────────
    m = browser.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", device_scale_factor=2)
    mp = m.new_page(); mp.set_default_timeout(15000)
    merrs = []
    mp.on("console", lambda x: merrs.append(x.text) if x.type == "error" else None)
    mp.on("pageerror", lambda e: merrs.append("pageerror: " + str(e)))
    mp.goto(BASE, wait_until="load"); mp.wait_for_selector('html[data-ready="1"]'); mp.wait_for_timeout(300)
    mp.evaluate("localStorage.clear()"); mp.reload(wait_until="load"); mp.wait_for_selector('html[data-ready="1"]'); mp.wait_for_timeout(300)
    check("live mobile 하단 탭·상단 탭 숨김", mp.locator(".tabbar").is_visible() and not mp.locator(".tabs").is_visible())
    mp.locator(".comp.in").nth(0).click(); mp.wait_for_timeout(180)
    check("live mobile toggle A → S=1", mp.eval_on_selector_all(".comp.out", "els => els.map(e => +e.dataset.val)") == [1, 0])
    mp.keyboard.press("Escape"); hide_toast(mp); mp.wait_for_timeout(120)
    mp.screenshot(path=str(SHOTS / "live-mobile-390.png"))
    check("live mobile overflow 0", mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0, mp.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
    gotab(mp, "analyze")
    check("live mobile analyze overflow 0", mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
    mp.click("#btnWaveStep"); mp.wait_for_timeout(200)
    mp.screenshot(path=str(SHOTS / "live-mobile-390-analyze.png"))
    gotab(mp, "verilog")
    check("live mobile verilog overflow 0", mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
    gotab(mp, "guide")
    check("live mobile guide overflow 0", mp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
    check("live mobile console errors 0", len(merrs) == 0, merrs[:4])
    m.close()

    # ── 라이브 소개 페이지 ─────────────────────────
    ic = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
    ip = ic.new_page(); ip.set_default_timeout(15000)
    ierrs = []
    ip.on("console", lambda x: ierrs.append(x.text) if x.type == "error" else None)
    ip.on("pageerror", lambda e: ierrs.append("pageerror: " + str(e)))
    resp = ip.goto(INTRO, wait_until="load"); ip.wait_for_timeout(500)
    check("live intro HTTP 200", resp.status == 200, resp.status)
    check("live intro title", "반도체 논리회로" in ip.title())
    ip.evaluate("""async () => { const de = document.documentElement; de.style.scrollBehavior = 'auto'; const h = de.scrollHeight; for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } window.scrollTo(0, 0); }""")
    ip.wait_for_timeout(500)
    imgs = ip.evaluate("Array.from(document.images).map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0}))")
    check("live intro images 11 loaded", len(imgs) == 11 and all(i["ok"] for i in imgs), [i["src"] for i in imgs if not i["ok"]])
    check("live intro overflow 0", ip.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
    check("live intro console errors 0", len(ierrs) == 0, ierrs[:3])
    ip.screenshot(path=str(SHOTS / "live-intro-1440.png"))
    ip.screenshot(path=str(SHOTS / "live-intro-1440-full.png"), full_page=True)
    ic.close()
    im = browser.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", device_scale_factor=2)
    imp = im.new_page(); imp.goto(INTRO, wait_until="load"); imp.wait_for_timeout(400)
    check("live intro 390 overflow 0", imp.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 0)
    imp.screenshot(path=str(SHOTS / "live-intro-390.png"))
    im.close()

    # ── 라이브 허브 ────────────────────────────────
    hc = browser.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
    hp = hc.new_page(); hp.set_default_timeout(15000)
    herrs = []
    hp.on("console", lambda x: herrs.append(x.text) if x.type == "error" else None)
    hp.on("pageerror", lambda e: herrs.append("pageerror: " + str(e)))
    hp.goto(HUB, wait_until="load"); hp.wait_for_timeout(500)
    dom = hp.evaluate("""() => { const cards = Array.from(document.querySelectorAll('article.app')); const cats = {}; cards.forEach(c => cats[c.dataset.cat] = (cats[c.dataset.cat]||0)+1); return {total: cards.length, cats}; }""")
    chips = hp.evaluate("""() => { const o = {}; document.querySelectorAll('#filters .chip').forEach(c => o[c.dataset.filter] = +c.querySelector('.n').textContent); return o; }""")
    check("live hub 카드 수 = 전체 칩", chips["all"] == dom["total"], f"{chips['all']} vs {dom['total']}")
    okcats = all(chips[k] == dom["cats"].get(k, 0) for k in ("health", "learn", "util", "biz"))
    check("live hub 카테고리 칩 = DOM", okcats, (chips, dom["cats"]))
    check("live hub 내 카드 1개·학습/코칭", hp.locator('article.app[data-logic-verilog-lab="1"]').count() == 1 and hp.locator('article.app[data-logic-verilog-lab="1"]').get_attribute("data-cat") == "learn")
    hp.click('#filters .chip[data-filter="learn"]'); hp.wait_for_timeout(250)
    vis = hp.evaluate("() => Array.from(document.querySelectorAll('.app')).filter(a => !a.hidden).length")
    check("live hub 학습/코칭 필터 = DOM", vis == dom["cats"]["learn"], f"{vis} vs {dom['cats']['learn']}")
    card = hp.locator('article.app[data-logic-verilog-lab="1"]')
    card.scroll_into_view_if_needed(); hp.wait_for_timeout(400)
    okicon = hp.evaluate("""() => { const i = document.querySelector('article[data-logic-verilog-lab] img.app-icon'); return i && i.complete && i.naturalWidth > 0; }""")
    check("live hub 내 카드 아이콘 로드", okicon)
    hp.screenshot(path=str(SHOTS / "live-hub-1440.png"))
    check("live hub console errors 0", len(herrs) == 0, herrs[:3])
    hc.close()
    browser.close()

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n=== LIVE RESULT: {passed}/{len(results)} PASS ===")
(TESTDIR / "live-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(x)) if x else "") for n, ok, x in results) + f"\n=== {passed}/{len(results)} PASS ===\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
