#!/usr/bin/env python3
"""키네틱 런칭 영상 스튜디오 — GitHub Pages 라이브 검증 + 스크린샷 (Playwright)"""
import hashlib, json, os, re, sys, time, urllib.request, urllib.error
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

SITE = "https://hakmin0509.github.io/cinetic-web-studio/"
HUB_URL = "https://hakmin0509.github.io/apps/"
LIVE = Path("/workspace/projects/cinetic-web-studio/assets/live")
LIVE.mkdir(parents=True, exist_ok=True)
REPO_DIR = Path("/workspace/hakmin0509.github.io-repo/cinetic-web-studio")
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
         "assets/intro/shot-hero-1440.png", "assets/intro/cut-1-916.png", "assets/intro/cut-5-916.png",
         "assets/intro/palette-cobalt.png", "assets/intro/ratio-169.png", "assets/intro/shot-script-1440.png",
         "assets/intro/shot-export-1440.png", "assets/intro/shot-mobile-390.png", "assets/intro/shot-mobile-script-390.png"]
for path in paths:
    code, body = http(SITE + path)
    check("L01 HTTP 200 " + (path or "(root)"), code == 200 and len(body) > 0, (code, len(body)))

for name in ["index.html", "intro.html", "manifest.json", "sw.js"]:
    code, body = http(SITE + name)
    local = (REPO_DIR / name).read_bytes()
    check("L02 라이브=저장소 " + name, body == local, (len(body), len(local)))

code, sw = http(SITE + "sw.js")
check("L03 SW 버전 cinetic-web-studio-v1", b'cinetic-web-studio-v1' in sw)

code, hub_body = http(HUB_URL)
hub = hub_body.decode("utf-8", "ignore")
check("L04 라이브 허브에 키네틱 카드·카운트", 'data-cinetic-web-studio="1"' in hub and 'cinetic-web-studio/intro.html' in hub and ('전체<span class="n">49</span>' in hub or '전체<span class="n">50</span>' in hub), re.findall(r'전체<span class="n">\d+</span>', hub)[:1])

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", accept_downloads=True)
        ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin="https://hakmin0509.github.io")
        page = ctx.new_page(); page.set_default_timeout(30000)
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.goto(SITE, wait_until="networkidle"); page.wait_for_timeout(500)
        page.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
        page.reload(wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000)
        page.wait_for_timeout(400)

        st = page.evaluate("() => window.CineticStudio.getState()")
        check("L05 라이브 data-ready·제목", '키네틱 런칭 영상 스튜디오' in page.title(), page.title())
        check("L06 라이브 초기 상태·캔버스·자동 재생", st['canvas'] == {'w': 1080, 'h': 1920} and st['ink'] == 'Cobalt' and st['ratio'] == '9:16' and st['playing'] is True, (st['canvas'], st['ink'], st['playing']))
        t1 = st['t']; page.wait_for_timeout(500); t2 = page.evaluate("() => window.CineticStudio.getState().t")
        check("L07 라이브 재생 진행", t2 > t1 + 0.2, (round(t1, 2), round(t2, 2)))
        # SW
        try:
            swi = page.evaluate("""async () => { const reg = await navigator.serviceWorker.ready; await new Promise(r => setTimeout(r, 600)); const keys = await caches.keys(); return { scope: reg.scope, active: !!(reg.active && reg.active.state === 'activated'), keys }; }""")
        except Exception as e:
            swi = {'scope': '', 'active': False, 'keys': [], 'err': str(e)}
        check("L08 라이브 SW active·scope·캐시", swi.get('active') is True and '/cinetic-web-studio/' in swi.get('scope', '') and 'cinetic-web-studio-v1' in swi.get('keys', []), swi)

        # 라이브 히어로 스크린샷 (1440) — Cut 1, 1.8초
        page.click('#playBtn'); page.wait_for_timeout(100)
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(250)
        page.screenshot(path=str(LIVE / "live-desktop-1440.png"))

        # 팔레트·비율·컷 (라이브)
        hs = []
        for t in [1.8, 4.8, 7.9, 8.9, 11.4]:
            page.evaluate(f"() => window.CineticStudio.setTime({t})"); page.wait_for_timeout(60)
            hs.append(hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10])
        check("L09 라이브 5컷 모두 다른 캔버스", len(set(hs)) == 5, hs)
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(60)
        h0 = hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10]
        page.click('#paletteGroup .palette-btn[data-ink="Lagoon"]'); page.wait_for_timeout(100)
        h1 = hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10]
        check("L10 라이브 팔레트 전환 → 캔버스 변경", page.evaluate("() => window.CineticStudio.getState().ink") == 'Lagoon' and h0 != h1)
        page.click('#ratioGroup .seg-btn[data-ratio="16:9"]'); page.wait_for_timeout(100)
        check("L11 라이브 비율 16:9 → 1920×1080", page.evaluate("() => window.CineticStudio.getState().canvas") == {'w': 1920, 'h': 1080})
        page.click('#ratioGroup .seg-btn[data-ratio="9:16"]'); page.click('#paletteGroup .palette-btn[data-ink="Cobalt"]'); page.wait_for_timeout(100)

        # 프리셋·대본 수정 (라이브)
        page.click('#tab-script'); page.wait_for_timeout(200)
        page.click('#presetGrid .preset-btn[data-preset="mold"]'); page.wait_for_timeout(120)
        s = page.evaluate("() => window.CineticStudio.getState()")
        check("L12 라이브 프리셋 전환(하우스온)", s['script']['hook'] == '베란다 곰팡이,\n13년 시공' and s['script']['number'] == '15만 원~' and page.input_value('#fHook').startswith('베란다'), s['script']['hook'])
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(60)
        hb = hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10]
        page.fill('#fHook', '라이브에서 고친\n베란다 곰팡이'); page.wait_for_timeout(150)
        s = page.evaluate("() => window.CineticStudio.getState()")
        ha = hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10]
        check("L13 라이브 대본 수정 → 상태·캔버스 반영", s['script']['hook'] == '라이브에서 고친\n베란다 곰팡이' and s['presetId'] == 'custom' and hb != ha, (s['presetId'], hb, ha))
        # 프로젝트 저장 → 재로드 유지
        page.fill('#projName', '라이브 검증 프로젝트'); page.click('#saveProjBtn'); page.wait_for_timeout(150)
        page.screenshot(path=str(LIVE / "live-script-1440.png"), full_page=True)
        check("L14 라이브 프로젝트 저장", page.locator('#projList .proj-item').count() == 1 and '라이브 검증 프로젝트' in page.text_content('#projList'))
        page.reload(wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000)
        page.wait_for_timeout(300)
        page.click('#tab-script'); page.wait_for_timeout(150)
        s = page.evaluate("() => window.CineticStudio.getState()")
        check("L15 라이브 새로고침 후 프로젝트·대본 유지", page.locator('#projList .proj-item').count() == 1 and s['script']['hook'] == '라이브에서 고친\n베란다 곰팡이', (s['script']['hook'], page.text_content('#projList')[:30]))
        page.click('#projList button[data-act="del"]'); page.wait_for_timeout(100)
        check("L16 라이브 프로젝트 삭제", page.locator('#projList .proj-item').count() == 0)

        # 내보내기: PNG·코드·녹화
        page.click('#tab-export'); page.wait_for_timeout(200)
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(100)
        page.screenshot(path=str(LIVE / "live-export-1440.png"), full_page=True)
        code_live = page.text_content('#codeOut')
        check("L17 라이브 코드 출력", 'ink = "Cobalt"' in code_live and 'bpm = 144' in code_live and 'hook = "라이브에서 고친\\n베란다 곰팡이"' in code_live, code_live[:120].replace('\n', ' | '))
        page.click('#copyCodeBtn'); page.wait_for_timeout(300)
        try: clip = page.evaluate("() => navigator.clipboard.readText()")
        except Exception: clip = ''
        check("L18 라이브 코드 복사", '코드가 복사되었습니다' in page.text_content('#codeMsg') and 'bpm = 144' in clip, (page.text_content('#codeMsg'), clip[:30]))
        with page.expect_download() as dl:
            page.click('#pngBtn')
        dpng = dl.value; png_live = LIVE / ("live-still-" + dpng.suggested_filename); dpng.save_as(str(png_live))
        with Image.open(png_live) as im: png_sz = im.size
        check("L19 라이브 PNG 스틸컷 다운로드", dpng.suggested_filename.endswith('.png') and png_sz == (1080, 1920) and png_live.stat().st_size > 20000, (dpng.suggested_filename, png_sz, png_live.stat().st_size))

        page.select_option('#recFormat', 'webm')
        t0 = time.time()
        with page.expect_download(timeout=45000) as dl2:
            page.click('#recordBtn')
            page.wait_for_timeout(500)
            mid = page.evaluate("() => window.CineticStudio.getState()")
            check("L20 라이브 녹화 중 상태", mid['recording'] is True and page.is_disabled('#recordBtn'), mid['recording'])
        dv = dl2.value; webm_live = LIVE / "live-sample.webm"; dv.save_as(str(webm_live)); dur = time.time() - t0
        page.wait_for_timeout(400)
        check("L21 라이브 WebM 녹화 다운로드(12.5초 시퀀스)", dv.suggested_filename.endswith('.webm') and webm_live.stat().st_size > 30000 and webm_live.read_bytes()[:4] == b'\x1a\x45\xdf\xa3' and 11.5 <= dur <= 22 and '저장 완료' in page.text_content('#recStatus'), (dv.suggested_filename, webm_live.stat().st_size, round(dur, 1)))
        (LIVE / "live-export-memo.txt").write_text(f"webm: {dv.suggested_filename} {webm_live.stat().st_size} bytes\npng: {dpng.suggested_filename} {png_sz}\ncode head:\n{code_live[:400]}\n", encoding="utf-8")

        # 가이드 탭
        page.click('#tab-guide'); page.wait_for_timeout(200)
        gt = page.text_content('#panel-guide')
        check("L22 라이브 가이드 내용", 'npx skills add Leonxlnx/cinetic --skill cinetic-studio' in gt and '144 BPM' in gt and 'Skia' in gt)
        page.screenshot(path=str(LIVE / "live-guide-1440.png"), full_page=True)

        # 오프라인 껍데기(서비스워커 캐시) — 현재 열린 페이지에서 오프라인 재로드
        offline_ok = False
        try:
            page.click('#tab-studio'); page.wait_for_timeout(150)
            ctx.set_offline(True)
            page.reload(wait_until="domcontentloaded", timeout=15000)
            page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
            offline_ok = page.evaluate("() => !!window.CineticStudio && document.querySelector('#stage').width === 1080")
        except Exception as e:
            errors.append("offline: " + str(e))
        finally:
            ctx.set_offline(False)
        check("L23 오프라인에서도 앱 껍데기 열림(SW 캐시)", offline_ok)

        # 콘솔 에러 0 (오프라인 테스트 중 낸 네트워크 에러 제외)
        real_err = [e for e in errors if not e.startswith('offline:') and 'ERR_INTERNET_DISCONNECTED' not in e and 'Failed to load resource' not in e]
        check("L24 라이브 콘솔·페이지 에러 0", not real_err, real_err[:3])

        # 허브 라이브 스크린샷(카드)
        ctx2 = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        p2 = ctx2.new_page(); p2.set_default_timeout(30000)
        p2.goto(HUB_URL, wait_until="networkidle"); p2.wait_for_timeout(400)
        if p2.locator('[data-cinetic-web-studio]').count() == 1:
            p2.locator('[data-cinetic-web-studio]').scroll_into_view_if_needed(); p2.wait_for_timeout(250)
            p2.locator('[data-cinetic-web-studio]').screenshot(path=str(LIVE / "live-hub-card-1440.png"))
            check("L25 라이브 허브 카드 노출", True)
        else:
            check("L25 라이브 허브 카드 노출", False)
        ctx2.close(); ctx.close()

        # 소개 페이지 라이브 (1440 + 390)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        page = ctx.new_page(); page.set_default_timeout(30000)
        i_err = []
        page.on("console", lambda m: i_err.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: i_err.append(str(e)))
        page.goto(SITE + "intro.html", wait_until="networkidle"); page.wait_for_timeout(400)
        page.screenshot(path=str(LIVE / "live-intro-1440.png"))
        h = page.evaluate("() => document.documentElement.scrollHeight"); y = 0
        while y < h:
            page.evaluate(f"window.scrollTo(0,{y})"); page.wait_for_timeout(80); y += 650
            h = page.evaluate("() => document.documentElement.scrollHeight")
        page.wait_for_timeout(350)
        broken = page.evaluate("() => Array.from(document.images).filter(i => !i.complete || i.naturalWidth === 0).map(i => i.getAttribute('src'))")
        check("L26 라이브 소개 페이지 이미지 전부 로드", not broken, broken[:3])
        page.evaluate("window.scrollTo(0,0)"); page.wait_for_timeout(200)
        page.screenshot(path=str(LIVE / "live-intro-full-1440.png"), full_page=True)
        check("L27 라이브 소개 페이지 콘솔 에러 0", not i_err, i_err[:2])
        ctx.close()

        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", is_mobile=True, has_touch=True, device_scale_factor=2)
        page = ctx.new_page(); page.set_default_timeout(30000)
        page.goto(SITE, wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=20000)
        page.wait_for_timeout(300)
        page.evaluate("() => { const s = document.querySelector('#playBtn'); if (s && s.getAttribute('aria-pressed') === 'true') s.click(); }")
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(250)
        page.screenshot(path=str(LIVE / "live-mobile-390.png"))
        page.click('#tabm-script'); page.wait_for_timeout(250)
        page.screenshot(path=str(LIVE / "live-mobile-script-390.png"))
        ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        check("L28 라이브 모바일 390 넘침 0", ov == 0, ov)
        ctx.close()

        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", is_mobile=True, has_touch=True, device_scale_factor=2)
        page = ctx.new_page(); page.set_default_timeout(30000)
        page.goto(SITE + "intro.html", wait_until="networkidle"); page.wait_for_timeout(350)
        page.screenshot(path=str(LIVE / "live-intro-390.png"))
        ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        check("L29 라이브 소개 390 넘침 0", ov == 0, ov)
        ctx.close(); b.close()
finally:
    pass

for f in ["live-desktop-1440.png", "live-mobile-390.png", "live-intro-1440.png"]:
    ok = (LIVE / f).exists() and (LIVE / f).stat().st_size > 10000
    sz = None
    if (LIVE / f).exists():
        with Image.open(LIVE / f) as im: sz = im.size
    check("L30 필수 스크린샷 " + f, ok, sz)

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
(LIVE / "live-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
