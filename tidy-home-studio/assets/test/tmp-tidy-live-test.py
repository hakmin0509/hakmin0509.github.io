#!/usr/bin/env python3
"""집안 정리·수납 체크 스튜디오 — GitHub Pages 라이브 검증 + 스크린샷 (Playwright)"""
import json, os, re, sys, time, urllib.request, urllib.error
from pathlib import Path
from playwright.sync_api import sync_playwright

SITE = "https://hakmin0509.github.io/tidy-home-studio/"
HUB_URL = "https://hakmin0509.github.io/apps/"
PROJ = Path("/workspace/projects/tidy-home-studio")
LIVE = PROJ / "assets" / "live"
LIVE.mkdir(parents=True, exist_ok=True)
REPO_DIR = Path("/workspace/hakmin0509.github.io-repo/tidy-home-studio")
REPO = Path("/workspace/hakmin0509.github.io-repo")

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

def http(url):
    req = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b""

paths = ["", "index.html", "intro.html", "manifest.json", "sw.js", "icons/icon-192.png", "icons/icon-512.png",
         "icons/icon-maskable-512.png", "icons/icon.svg",
         "assets/intro/shot-hero-1440.png", "assets/intro/shot-check-1440.png", "assets/intro/shot-declutter-1440.png",
         "assets/intro/shot-storage-1440.png", "assets/intro/shot-guide-papers-1440.png",
         "assets/intro/shot-mobile-check-390.png", "assets/intro/shot-mobile-verdict-390.png", "assets/intro/shot-mobile-storage-390.png"]
for path in paths:
    code, body = http(SITE + path)
    check("L01 HTTP 200 " + (path or "(root)"), code == 200 and len(body) > 0, (code, len(body)))

for name in ["index.html", "intro.html", "manifest.json", "sw.js", "icons/icon-192.png", "assets/intro/shot-hero-1440.png"]:
    code, body = http(SITE + name)
    local = (REPO_DIR / name).read_bytes()
    check("L02 라이브=저장소 " + name, body == local, (len(body), len(local)))

code, swb = http(SITE + "sw.js")
check("L03 SW 버전 tidy-home-studio-v1", b'tidy-home-studio-v1' in swb)

code, hub_body = http(HUB_URL)
hub = hub_body.decode("utf-8", "ignore")
hub_cards = re.findall(r'<article class="app" data-cat="(\w+)"', hub)
hub_chip = dict((k, int(v)) for k, v in re.findall(r'data-filter="(\w+)"[^>]*>[^<]*<span class="n">(\d+)</span>', hub))
hub_ok = ('data-tidy-home-studio="1"' in hub and 'tidy-home-studio/intro.html' in hub and hub_chip.get("all") == len(hub_cards)
          and hub_chip.get("util") == hub_cards.count("util") and hub_chip.get("health") == hub_cards.count("health")
          and hub_chip.get("learn") == hub_cards.count("learn") and hub_chip.get("biz") == hub_cards.count("biz"))
check("L04 라이브 허브: 내 카드·칩 = DOM 재집계", hub_ok, (len(hub_cards), hub_chip))

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []; ext_reqs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", accept_downloads=True)
        page = ctx.new_page(); page.set_default_timeout(30000)
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("request", lambda r: ext_reqs.append(r.url) if not r.url.startswith("https://hakmin0509.github.io/") and not r.url.startswith("data:") else None)
        page.goto(SITE, wait_until="networkidle")
        page.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
        page.reload(wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000)
        page.wait_for_timeout(400)
        st = page.evaluate("() => window.TidyHomeStudio.getState()")
        check("L05 라이브 data-ready·제목", "집안 정리·수납 체크 스튜디오" in page.title(), page.title())
        check("L06 라이브 초기 36항목·게이지 6·오늘 36", len(st["items"]) == 36 and len(st["gauge"]) == 6 and st["counts"]["today"] == 36 and len(st["places"]) == 7, st["counts"])
        try:
            swi = page.evaluate("""async () => { const reg = await navigator.serviceWorker.ready; await new Promise(r => setTimeout(r, 600)); const keys = await caches.keys(); return { scope: reg.scope, active: !!(reg.active && reg.active.state === 'activated'), keys, controller: !!navigator.serviceWorker.controller }; }""")
        except Exception as e:
            swi = {'scope': '', 'active': False, 'keys': [], 'err': str(e)}
        check("L07 라이브 SW active·scope·캐시", swi.get("active") is True and "/tidy-home-studio/" in swi.get("scope", "") and "tidy-home-studio-v1" in swi.get("keys", []), swi)
        page.reload(wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000)
        page.wait_for_timeout(300)
        ctl = page.evaluate("() => !!navigator.serviceWorker.controller")
        check("L08 라이브 SW가 페이지를 제어(controller)", ctl)

        # 라이브 히어로 스크린샷: 항목 하나 체크한 상태
        page.evaluate("() => document.querySelector('#checkList .check-toggle').click()"); page.wait_for_timeout(250)
        page.wait_for_function("() => !document.getElementById('toast').classList.contains('is-on')", timeout=8000)
        page.evaluate("() => window.scrollTo(0, 0)"); page.wait_for_timeout(400)
        page.screenshot(path=str(LIVE / "live-desktop-1440.png"))
        st = page.evaluate("() => window.TidyHomeStudio.getState()")
        check("L09 라이브 체크 → 완료 1·거실 17%", st["counts"]["done"] == 1 and [g for g in st["gauge"] if g["zone"] == "living"][0]["pct"] == 17, st["counts"])
        page.click('#filterRow [data-filter="done"]'); page.wait_for_timeout(150)
        n_done = page.locator("#checkList .check-item").count()
        page.click('#filterRow [data-filter="all"]'); page.wait_for_timeout(150)
        check("L10 라이브 '완료됨' 필터 1행", n_done == 1, n_done)
        page.fill("#addName", "라이브 검증 항목"); page.select_option("#addZone", "entry"); page.click("#addSubmit"); page.wait_for_timeout(200)
        st = page.evaluate("() => window.TidyHomeStudio.getState()")
        check("L11 라이브 항목 추가 37개", len(st["items"]) == 37 and any(i["name"] == "라이브 검증 항목" for i in st["items"]))
        row = page.locator("#checkList .check-item", has_text="라이브 검증 항목").first
        row.locator('button[data-act="delete"]').click(); page.wait_for_timeout(150)
        page.click("#confirmOk"); page.wait_for_timeout(200)
        check("L12 라이브 항목 삭제 → 36개", len(page.evaluate("() => window.TidyHomeStudio.getState()")["items"]) == 36)

        # 비우기: 타이머 + 판정
        page.click("#tab-declutter"); page.wait_for_timeout(200)
        page.click('.time-preset[data-min="15"]'); page.wait_for_timeout(120)
        page.click("#timerStart"); page.wait_for_timeout(1300)
        d_run = page.locator("#timerDisplay").inner_text()
        page.click("#timerStart"); page.wait_for_timeout(200)
        d_p1 = page.locator("#timerDisplay").inner_text(); page.wait_for_timeout(600); d_p2 = page.locator("#timerDisplay").inner_text()
        page.click("#timerFinish"); page.wait_for_timeout(200)
        check("L13 라이브 15분 타이머 시작·일시정지·완료", d_run < "15:00" and d_p1 == d_p2 and page.evaluate("() => window.TidyHomeStudio.getState().storage.todayRounds") == 1, (d_run, d_p1, d_p2))
        page.fill("#judgeName", "고장난 토스터")
        page.click('.q-btn[data-q="0"][data-v="yes"]'); page.click('.q-btn[data-q="1"][data-v="yes"]'); page.click('.q-btn[data-q="2"][data-v="yes"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(200)
        v1 = page.evaluate("() => window.TidyHomeStudio.getState().reviews[0].verdict")
        page.click("#verdictAgain"); page.fill("#judgeName", "오래된 카메라")
        page.click('.q-btn[data-q="0"][data-v="no"]'); page.click('.q-btn[data-q="1"][data-v="no"]'); page.click('.q-btn[data-q="2"][data-v="no"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(200)
        rr = page.evaluate("() => window.TidyHomeStudio.getState()")
        check("L14 라이브 판정 '폐기'·'보류 박스'·카운터", v1 == "discard" and rr["reviews"][0]["verdict"] == "hold" and rr["storage"]["emptied"] == 1 and rr["storage"]["hold"] == 1 and rr["reviews"][0]["recheck"] is not None, (v1, rr["reviews"][0]["verdict"], rr["reviews"][0]["recheck"]))

        # 수납 찾기
        page.click("#tab-storage"); page.wait_for_timeout(200)
        page.fill("#storageSearch", "여"); page.wait_for_timeout(150)
        n3 = page.locator("#placeList .place-item").count()
        page.fill("#storageSearch", "여권"); page.wait_for_timeout(150)
        n1 = page.locator("#placeList .place-item").count()
        hl = page.locator("#placeList mark").first.inner_text()
        check("L15 라이브 수납 검색 '여' 3건·'여권' 1건·하이라이트", n3 == 3 and n1 == 1 and hl == "여권", (n3, n1, hl))
        page.click("#searchClear"); page.wait_for_timeout(120)
        page.fill("#placeRoom", "베란다"); page.fill("#placeSpot", "세탁기 위"); page.fill("#placeItem", "세탁망·섬유유연제"); page.click('#placeForm button[type="submit"]'); page.wait_for_timeout(200)
        check("L16 라이브 수납 위치 추가 8개", len(page.evaluate("() => window.TidyHomeStudio.getState()")["places"]) == 8)

        # 백업·복원
        page.click("#tab-check"); page.wait_for_timeout(150)
        with page.expect_download() as dl:
            page.locator("#panel-check .js-export").click()
        bp = LIVE / "live-backup.json"; dl.value.save_as(str(bp))
        bj = json.loads(bp.read_text(encoding="utf-8"))
        check("L17 라이브 JSON 내보내기", dl.value.suggested_filename.startswith("tidy-home-studio-backup-") and bj.get("app") == "tidy-home-studio" and len(bj["items"]) == 36 and len(bj["places"]) == 8 and len(bj["reviews"]) == 2 and len(bj["sessions"]) == 1, (dl.value.suggested_filename, len(bj.get("items", [])), len(bj.get("places", []))))
        page.fill("#addName", "복원 전 임시 항목"); page.click("#addSubmit"); page.wait_for_timeout(150)
        page.set_input_files("#importFile", str(bp)); page.wait_for_timeout(500)
        st = page.evaluate("() => window.TidyHomeStudio.getState()")
        check("L18 라이브 JSON 복원 → 36개 유지", len(st["items"]) == 36 and not any(i["name"] == "복원 전 임시 항목" for i in st["items"]) and "복원 완료" in page.locator("#backupNote").inner_text(), len(st["items"]))

        # 새로고침 유지
        page.reload(wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000); page.wait_for_timeout(250)
        st = page.evaluate("() => window.TidyHomeStudio.getState()")
        check("L19 라이브 새로고침 후 체크·수납·판정·타이머 유지", st["counts"]["done"] == 1 and len(st["places"]) == 8 and len(st["reviews"]) == 2 and st["storage"]["totalRounds"] == 1, (st["counts"]["done"], len(st["places"]), len(st["reviews"]), st["storage"]["totalRounds"]))

        # 오프라인 껍데기 (SW)
        offline_ok = False
        try:
            ctx.set_offline(True)
            page.reload(wait_until="domcontentloaded", timeout=20000)
            page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
            offline_ok = page.evaluate("() => !!window.TidyHomeStudio && document.querySelectorAll('#checkList .check-item').length === 36")
        except Exception as e:
            errors.append("offline: " + str(e))
        finally:
            ctx.set_offline(False)
        check("L20 라이브 오프라인에서도 앱 껍데기 열림(SW 캐시)", offline_ok)

        real_err = [e for e in errors if not e.startswith("offline:") and "ERR_INTERNET_DISCONNECTED" not in e and "Failed to load resource" not in e]
        check("L21 라이브 콘솔·페이지 에러 0", not real_err, real_err[:3])
        check("L22 라이브 외부 도메인 요청 0", not ext_reqs, ext_reqs[:3])
        ctx.close()

        # 모바일 390 라이브
        ctxm = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", device_scale_factor=2)
        pm = ctxm.new_page(); pm.set_default_timeout(30000)
        m_err = []
        pm.on("console", lambda m: m_err.append(m.text) if m.type == "error" else None)
        pm.on("pageerror", lambda e: m_err.append(str(e)))
        pm.goto(SITE, wait_until="networkidle")
        pm.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
        pm.reload(wait_until="networkidle")
        pm.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000); pm.wait_for_timeout(300)
        pm.evaluate("() => document.querySelector('#checkList .check-toggle').click()"); pm.wait_for_timeout(250)
        pm.wait_for_function("() => !document.getElementById('toast').classList.contains('is-on')", timeout=8000)
        pm.evaluate("() => window.scrollTo(0, 0)"); pm.wait_for_timeout(400)
        pm.screenshot(path=str(LIVE / "live-mobile-390.png"))
        ov = []
        for tab in ("check", "declutter", "storage", "guide"):
            pm.evaluate("(t) => { const vis = Array.from(document.querySelectorAll('[role=tab][data-tab=\"' + t + '\"]')).filter(x => x.offsetParent !== null); if (vis.length) vis[0].click(); }", tab)
            pm.wait_for_timeout(120)
            sw_ = pm.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)")
            if sw_ > 390: ov.append((tab, sw_))
        check("L23 라이브 모바일 390 4탭 넘침 0·하단 탭 바", not ov and pm.evaluate("() => getComputedStyle(document.querySelector('.bottomnav')).position") == "fixed", ov)
        check("L24 라이브 모바일 콘솔 에러 0", not m_err, m_err[:3])
        ctxm.close()

        # 허브 라이브 카드
        ctxh = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        ph = ctxh.new_page(); ph.set_default_timeout(30000)
        ph.goto(HUB_URL, wait_until="networkidle"); ph.wait_for_timeout(400)
        card = ph.locator('[data-tidy-home-studio="1"]')
        check("L25 라이브 허브에 내 카드 1장", card.count() == 1 and card.is_visible())
        if card.count() == 1:
            card.scroll_into_view_if_needed(); ph.wait_for_timeout(400)
            card.screenshot(path=str(LIVE / "live-hub-card-1440.png"))
            check("L26 라이브 허브 카드 아이콘·링크", card.locator("img.app-icon").evaluate("i => i.complete && i.naturalWidth > 0") and card.locator("a.btn-go").get_attribute("href") == SITE)
        ctxh.close()

        # 소개 페이지 라이브
        ctxi = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        pi = ctxi.new_page(); pi.set_default_timeout(30000)
        i_err = []
        pi.on("console", lambda m: i_err.append(m.text) if m.type == "error" else None)
        pi.on("pageerror", lambda e: i_err.append(str(e)))
        pi.goto(SITE + "intro.html", wait_until="networkidle"); pi.wait_for_timeout(500)
        pi.screenshot(path=str(LIVE / "live-intro-1440.png"))
        h = pi.evaluate("() => document.documentElement.scrollHeight"); y = 0
        while y < h:
            pi.evaluate(f"window.scrollTo(0,{y})"); pi.wait_for_timeout(90); y += 650
            h = pi.evaluate("() => document.documentElement.scrollHeight")
        pi.wait_for_timeout(400)
        broken = pi.evaluate("() => Array.from(document.images).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src'))")
        check("L27 라이브 소개 이미지 전부 로드(%d장)" % pi.evaluate("() => document.images.length"), not broken and pi.evaluate("() => document.images.length") >= 8, broken[:3])
        swi2 = pi.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)")
        check("L28 라이브 소개 1440 넘침 0·콘솔 에러 0", swi2 <= 1440 and not i_err, (swi2, i_err[:2]))
        pi.evaluate("window.scrollTo(0,0)"); pi.wait_for_timeout(200)
        pi.set_viewport_size({"width": 390, "height": 844}); pi.wait_for_timeout(300)
        pi.screenshot(path=str(LIVE / "live-intro-390.png"))
        check("L29 라이브 소개 390 넘침 0", pi.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)") <= 390)
        ctxi.close()
        b.close()
finally:
    pass

(LIVE / "live-memo.txt").write_text(
    "site: %s\nlive desktop 1440: live-desktop-1440.png\nlive mobile 390: live-mobile-390.png\nlive intro 1440: live-intro-1440.png\nlive backup: live-backup.json\n" % SITE,
    encoding="utf-8")
passed = sum(1 for r in results if r[1])
print("\n==== %d / %d PASS ====" % (passed, len(results)))
if passed != len(results):
    for n, ok, ex in results:
        if not ok: print(" -", n, ex)
sys.exit(0 if passed == len(results) else 1)
