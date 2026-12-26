#!/usr/bin/env python3
"""하루 20분 교양 스터디 — GitHub Pages 라이브 검증 + 스크린샷 (Playwright)"""
import json, os, re, time, urllib.request, urllib.error
from pathlib import Path
from playwright.sync_api import sync_playwright

SITE = "https://hakmin0509.github.io/daily-knowledge/"
HUB_URL = "https://hakmin0509.github.io/apps/"
LIVE = Path("/workspace/projects/daily-knowledge/assets/live")
LIVE.mkdir(parents=True, exist_ok=True)
REPO_DIR = Path("/workspace/hakmin0509.github.io-repo/daily-knowledge")
REPO = Path("/workspace/hakmin0509.github.io-repo")

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

def http(url, method="GET"):
    req = urllib.request.Request(url, method=method, headers={"Cache-Control": "no-cache", "User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b""

paths = ["", "index.html", "intro.html", "manifest.json", "sw.js", "icons/icon-192.png", "icons/icon-512.png",
         "icons/icon-maskable-512.png", "icons/icon.svg", "assets/intro/shot-hero-1440.png", "assets/intro/shot-detail-1440.png",
         "assets/intro/shot-roadmap-wide-1440.png", "assets/intro/shot-study-1440.png", "assets/intro/shot-notes-1440.png",
         "assets/intro/shot-mobile-roadmap-390.png", "assets/intro/shot-mobile-study-390.png", "assets/intro/shot-mobile-detail-390.png"]
for path in paths:
    code, body = http(SITE + path)
    check("L01 HTTP 200 " + (path or "(root)"), code == 200 and len(body) > 0, (code, len(body)))

for name in ["index.html", "intro.html", "manifest.json", "sw.js"]:
    code, body = http(SITE + name)
    local = (REPO_DIR / name).read_bytes()
    check("L02 라이브=저장소 " + name, body == local, (len(body), len(local)))

code, sw = http(SITE + "sw.js")
check("L03 SW 버전 daily-knowledge-v1", b'daily-knowledge-v1' in sw)

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []
with sync_playwright() as p:
    b = p.chromium.launch(env=env)
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", accept_downloads=True)
    page = ctx.new_page(); page.set_default_timeout(30000)
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.goto(SITE, wait_until="networkidle"); page.wait_for_timeout(700)
    page.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
    page.reload(wait_until="networkidle")
    page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000)
    page.wait_for_timeout(400)

    check('L04 라이브 title', '하루 20분 교양 스터디' in page.title(), page.title())
    check('L05 data-ready·h1 1개·로드맵', page.evaluate("() => document.documentElement.getAttribute('data-ready')") == '1' and page.evaluate("() => Array.from(document.querySelectorAll('h1')).filter(h => h.offsetParent !== null).length") == 1)
    check('L06 라이브 8분야·105주제', page.locator('#fieldSections .field').count() == 8 and page.locator('.topic-row').count() == 105)
    check('L07 라이브 초기 0%·타이머 20:00', page.text_content('#masterPct') == '0%' and page.text_content('#clock') == '20:00')
    page.screenshot(path=str(LIVE / "live-desktop-1440.png"))

    swstate = page.evaluate("""async () => {
        if (!('serviceWorker' in navigator)) return 'none';
        const reg = await navigator.serviceWorker.ready;
        return reg.active ? (reg.active.state + '|' + reg.active.scriptURL) : 'noactive';
    }""")
    check('L08 라이브 SW active', swstate.startswith("activated|") and swstate.endswith("/daily-knowledge/sw.js"), swstate)
    cache_names = page.evaluate("async () => (await caches.keys())")
    check('L09 라이브 캐시 daily-knowledge-v1', "daily-knowledge-v1" in cache_names, cache_names)

    # 필터·검색
    page.click('#fieldChips .chip[data-field="tech"]'); page.wait_for_timeout(120)
    check('L10 라이브 기술 필터 12개', page.locator('.topic-row').count() == 12, page.locator('.topic-row').count())
    page.click('#fieldChips .chip[data-field="all"]'); page.wait_for_timeout(120)
    page.fill('#topicSearch', '어텐션'); page.wait_for_timeout(120)
    check('L11 라이브 검색 어텐션 → tec-06', page.locator('.topic-row[data-id="tec-06"]').count() == 1)
    page.fill('#topicSearch', ''); page.wait_for_timeout(120)

    # 상세·퀴즈·메모·완료
    page.click('.topic-row[data-id="eco-03"]'); page.wait_for_timeout(150)
    check('L12 라이브 상세 3줄·4선지', page.is_visible('#panel-detail') and page.locator('#detailSum li').count() == 3 and page.locator('.quiz-opt').count() == 4)
    page.click('.quiz-opt[data-i="0"]'); page.wait_for_timeout(120)
    check('L13 라이브 오답 → 해설·복습 표시', 'ng' in page.get_attribute('#quizResult', 'class') and '정답은 ②' in page.text_content('#quizResult'))
    page.click('#quizRetry'); page.wait_for_timeout(100)
    page.click('.quiz-opt[data-i="1"]'); page.wait_for_timeout(120)
    check('L14 라이브 정답 → ok', 'ok' in page.get_attribute('#quizResult', 'class'))
    page.fill('#memoInput', '라이브 확인용 한 줄 메모: 가격이 오르면 수요량이 준다.'); page.click('#memoSave'); page.wait_for_timeout(120)
    page.click('#detailDone'); page.wait_for_timeout(150)
    check('L15 라이브 완료 → 1%', page.text_content('#masterPct') == '1%', page.text_content('#masterPct'))
    page.wait_for_timeout(3000)
    page.evaluate("() => window.scrollTo(0, 0)"); page.wait_for_timeout(100)
    page.screenshot(path=str(LIVE / "live-detail-1440.png"), full_page=True)
    page.click('#detailBack'); page.wait_for_timeout(120)
    page.click('.topic-row[data-id="eco-04"]'); page.wait_for_timeout(120)
    page.click('.quiz-opt[data-i="0"]'); page.wait_for_timeout(120)
    page.click('#detailBack'); page.wait_for_timeout(120)

    page.reload(wait_until="networkidle")
    page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000)
    page.wait_for_timeout(200)
    check('L16 라이브 새로고침 유지(완료 1%·행 is-done)', page.text_content('#masterPct') == '1%' and page.locator('.topic-row[data-id="eco-03"].is-done').count() == 1)

    page.click('#tab-study'); page.wait_for_timeout(200)
    check('L17 라이브 20분 학습 추천 3주제', page.is_visible('#panel-study') and page.locator('#recList .rec-card').count() == 3)
    page.screenshot(path=str(LIVE / "live-study-1440.png"), full_page=True)
    page.click('.preset button[data-min="5"]'); page.wait_for_timeout(80)
    page.click('#timerStart'); page.wait_for_timeout(1300)
    check('L18 라이브 타이머 카운트다운', page.text_content('#clock') != '05:00' and page.text_content('#timerStart') == '일시정지', page.text_content('#clock'))
    page.click('#timerReset'); page.wait_for_timeout(80)

    page.click('#tab-notes'); page.wait_for_timeout(200)
    check('L19 라이브 노트 탭(복습 1·메모 1·정답률 50%)', page.text_content('#reviewCount') == '1' and page.text_content('#memoCount') == '1' and page.text_content('#quizRate') == '50%' and page.locator('#reviewList .note-item').count() == 1, (page.text_content('#reviewCount'), page.text_content('#memoCount'), page.text_content('#quizRate')))
    page.screenshot(path=str(LIVE / "live-notes-1440.png"), full_page=True)
    with page.expect_download() as dl:
        page.click('#exportMemo')
    d = dl.value; out = LIVE / "live-export-memo.txt"; d.save_as(str(out))
    check('L20 라이브 메모 내보내기', d.suggested_filename.endswith('.txt') and '라이브 확인용 한 줄 메모' in out.read_text(encoding='utf-8-sig'))

    page.click('#tab-guide'); page.wait_for_timeout(200)
    gtxt = page.text_content('#panel-guide')
    check('L21 라이브 가이드 탭 근거·출처', 'Roediger & Karpicke (2006)' in gtxt and page.locator('#panel-guide .sources a[href^="https://"]').count() >= 11)
    page.screenshot(path=str(LIVE / "live-guide-1440.png"), full_page=True)

    page.click('#tab-roadmap'); page.wait_for_timeout(150)
    ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    check('L22 라이브 1440 가로 넘침 0', ov == 0, ov)
    page.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
    ctx.close()

    # 모바일 라이브
    ctxm = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", is_mobile=True, has_touch=True)
    pm = ctxm.new_page(); pm.set_default_timeout(30000)
    pm.on("console", lambda m: errors.append("console-m: " + m.text) if m.type == "error" else None)
    pm.on("pageerror", lambda e: errors.append("pageerror-m: " + str(e)))
    pm.goto(SITE, wait_until="networkidle"); pm.wait_for_timeout(700)
    pm.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
    pm.reload(wait_until="networkidle")
    pm.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000)
    pm.wait_for_timeout(400)
    check('L23 라이브 모바일 data-ready·하단 탭', pm.evaluate("() => document.documentElement.getAttribute('data-ready')") == '1' and pm.evaluate("() => getComputedStyle(document.querySelector('.tabbar')).display") == 'grid')
    check('L24 라이브 390 가로 넘침 0', pm.evaluate("() => document.documentElement.scrollWidth - window.innerWidth") == 0, pm.evaluate("() => document.documentElement.scrollWidth - window.innerWidth"))
    pm.screenshot(path=str(LIVE / "live-mobile-390.png"))
    pm.click('#tabm-study'); pm.wait_for_timeout(200)
    pm.screenshot(path=str(LIVE / "live-mobile-study-390.png"), full_page=False)
    pm.click('#tabm-roadmap'); pm.wait_for_timeout(150)
    pm.click('.topic-row[data-id="eco-03"]'); pm.wait_for_timeout(200)
    check('L25 라이브 모바일 상세 열림·넘침 0', pm.is_visible('#panel-detail') and pm.evaluate("() => document.documentElement.scrollWidth - window.innerWidth") == 0)
    pm.screenshot(path=str(LIVE / "live-mobile-detail-390.png"))
    pm.click('#detailBack'); pm.wait_for_timeout(100)
    pm.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
    ctxm.close()

    # 소개 페이지 라이브
    ctx2 = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
    p2 = ctx2.new_page(); p2.set_default_timeout(30000)
    p2.on("console", lambda m: errors.append("console-intro: " + m.text) if m.type == "error" else None)
    p2.on("pageerror", lambda e: errors.append("pageerror-intro: " + str(e)))
    p2.goto(SITE + "intro.html", wait_until="networkidle"); p2.wait_for_timeout(600)
    check('L26 라이브 소개 title·h1·섹션 8개', '하루 20분 교양 스터디' in p2.title() and p2.locator('h1').count() == 1 and p2.locator('main > section').count() >= 8)
    p2.screenshot(path=str(LIVE / "live-intro-1440.png"))
    p2.evaluate("() => window.scrollTo(0, document.body.scrollHeight)"); p2.wait_for_timeout(800)
    p2.evaluate("() => window.scrollTo(0, 0)"); p2.wait_for_timeout(200)
    im = p2.evaluate("() => { const a = Array.from(document.images); return [a.length, a.filter(i => i.complete && i.naturalWidth > 0).length]; }")
    check('L27 라이브 소개 이미지 8장 로드', im == [8, 8], im)
    check('L28 라이브 소개 가로 넘침 0(1440)', p2.evaluate("() => document.documentElement.scrollWidth - window.innerWidth") == 0)
    check('L29 라이브 소개 CTA → 라이브 앱 링크', p2.locator('a[href="./"]').count() >= 4 and p2.locator('a[href="./"]').first.get_attribute('href') == './')
    p2.screenshot(path=str(LIVE / "live-intro-full-1440.png"), full_page=True)
    ctx2.close()

    ctx3 = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", is_mobile=True, has_touch=True)
    p3 = ctx3.new_page(); p3.set_default_timeout(30000)
    p3.goto(SITE + "intro.html", wait_until="networkidle"); p3.wait_for_timeout(600)
    check('L30 라이브 소개 390 가로 넘침 0', p3.evaluate("() => document.documentElement.scrollWidth - window.innerWidth") == 0, p3.evaluate("() => document.documentElement.scrollWidth - window.innerWidth"))
    p3.screenshot(path=str(LIVE / "live-intro-390.png"))
    ctx3.close()

    # 앱 모음 허브 라이브
    ctx4 = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
    p4 = ctx4.new_page(); p4.set_default_timeout(30000)
    p4.on("console", lambda m: errors.append("console-hub: " + m.text) if m.type == "error" else None)
    p4.goto(HUB_URL, wait_until="networkidle"); p4.wait_for_timeout(400)
    cards = p4.evaluate("() => Array.from(document.querySelectorAll('.app')).map(c => ({cat: c.getAttribute('data-cat'), dk: c.getAttribute('data-daily-knowledge'), name: c.querySelector('.app-name').textContent.trim(), go: c.querySelector('.btn-go').getAttribute('href')}))")
    total = len(cards)
    from collections import Counter
    cnt = Counter(c['cat'] for c in cards)
    chips = p4.evaluate("() => Object.fromEntries(Array.from(document.querySelectorAll('.chip[data-filter]')).map(c => [c.getAttribute('data-filter'), parseInt(c.querySelector('.n').textContent, 10)]))")
    dk = [c for c in cards if c['dk'] == '1']
    check('L31 라이브 허브 카드·링크', len(dk) == 1 and dk[0]['go'] == 'https://hakmin0509.github.io/daily-knowledge/' and dk[0]['name'] == '하루 20분 교양 스터디', dk)
    check('L32 라이브 허브 칩 = DOM 재집계', chips['all'] == total and all(chips[k] == cnt.get(k, 0) for k in ('health', 'learn', 'util', 'biz')) and dk[0]['cat'] == 'learn', (chips, dict(cnt), total))
    check('L33 라이브 허브 학습/코칭 필터에 카드', (p4.click('.chip[data-filter="learn"]') or p4.wait_for_timeout(200) or True) and p4.locator('.app:visible').count() == chips['learn'] and '하루 20분 교양 스터디' in p4.evaluate("() => Array.from(document.querySelectorAll('.app')).filter(c => !c.hidden).map(c => c.querySelector('.app-name').textContent.trim())"))
    p4.click('.chip[data-filter="all"]'); p4.wait_for_timeout(200)
    p4.evaluate("() => document.querySelector('[data-daily-knowledge]').scrollIntoView({block:'center'})"); p4.wait_for_timeout(300)
    p4.locator('[data-daily-knowledge]').screenshot(path=str(LIVE / "live-hub-card-1440.png"))
    ctx4.close()

    b.close()

check('L34 라이브 콘솔 에러 0', not errors, errors[:5])

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
(LIVE / "live-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
import sys
sys.exit(0 if passed == len(results) else 1)
