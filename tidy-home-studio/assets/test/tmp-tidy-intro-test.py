#!/usr/bin/env python3
"""집안 정리·수납 체크 스튜디오 — 소개 페이지(intro.html) 테스트 + 스크린샷 (Playwright)"""
import os, re, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects")
PROJ = ROOT / "tidy-home-studio"
TESTDIR = PROJ / "assets" / "test"
PORT = 8864
BASE = f"http://127.0.0.1:{PORT}/tidy-home-studio/intro.html"
APP = f"http://127.0.0.1:{PORT}/tidy-home-studio/"

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

intro_html = (PROJ / "intro.html").read_text(encoding="utf-8")
imgs = re.findall(r'<img src="\./(assets/intro/[\w\-\.]+\.png)"', intro_html)
check("I01 소개 페이지 이미지 8장 이상·파일 존재", len(imgs) >= 8 and all((PROJ / p).exists() for p in imgs), (len(imgs), [p for p in imgs if not (PROJ / p).exists()]))
check("I02 외부 스크립트·스타일·폰트 0", intro_html.count("<script src") == 0 and 'rel="stylesheet"' not in intro_html and "fonts.googleapis" not in intro_html)
check("I03 라이트 고정 선언", 'content="light"' in intro_html and "color-scheme: light" in intro_html and "prefers-color-scheme" not in intro_html.replace("prefers-reduced-motion", ""))
check("I04 og·canonical·manifest", 'property="og:image"' in intro_html and 'rel="canonical" href="https://hakmin0509.github.io/tidy-home-studio/intro.html"' in intro_html and 'rel="manifest" href="./manifest.json"' in intro_html)
check("I05 근거 링크 6곳(논문 3·오픈소스 3)", all(u in intro_html for u in ["doi.org/10.6107/JKHA.2024.35.5.025", "PMC11925691", "doi.org/10.1007/s11356-015-5643-8", "github.com/riadh-mnasri/homebase", "github.com/annalbenson/TidyWeb", "github.com/sdcervi/Neatenize"]))
check("I06 소개→앱 링크·앱모음 링크", 'href="./"' in intro_html and "https://hakmin0509.github.io/apps/" in intro_html)

CONTRAST_JS = r"""
() => {
  function parse(c){ const m = String(c).match(/rgba?\(([^)]+)\)/); if(!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return {r:p[0], g:p[1], b:p[2], a: p.length > 3 ? p[3] : 1}; }
  function lin(v){ v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function L(c){ return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }
  function bgOf(el){ let e = el; while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.9) return c; e = e.parentElement; } return {r:255, g:255, b:255, a:1}; }
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (el.closest('details:not([open]) > :not(summary)')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    const fg = parse(cs.color); if (!fg) continue;
    const bg = bgOf(el);
    const fgc = {r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a)};
    const l1 = L(fgc), l2 = L(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight, 10) || 400;
    const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
    if (ratio + 0.01 < (large ? 3 : 4.5)) out.push([el.tagName + '.' + String(el.className).split(' ')[0], el.textContent.trim().slice(0, 24), parseFloat(ratio.toFixed(2))]);
  }
  return out;
}
"""

TINY_JS = r"""
() => {
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    if (el.closest('details:not([open]) > :not(summary)')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < 12) out.push([el.tagName + '.' + String(el.className).split(' ')[0], el.textContent.trim().slice(0, 20), fs]);
  }
  return out;
}
"""

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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
        page.on("requestfailed", lambda r: errors.append("reqfail: " + r.url))
        page.goto(BASE, wait_until="networkidle"); page.wait_for_timeout(400)
        check("I10 제목·언어·h1 1개", "집안 정리·수납 체크 스튜디오" in page.title() and page.evaluate("() => document.documentElement.lang") == "ko" and page.locator("h1").count() == 1)
        page.screenshot(path=str(TESTDIR / "intro-local-1440.png"))
        # 이미지 로드 상태
        bad = page.evaluate("() => Array.from(document.images).filter(i => i.loading !== 'lazy' && !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute('src'))")
        check("I11 첫 화면 이미지(지연 로드 제외) 로드", not bad, bad)
        noalt = page.evaluate("() => Array.from(document.images).filter(i => !i.getAttribute('alt')).length")
        check("I12 모든 이미지 alt 있음", noalt == 0, noalt)
        # 스크롤로 지연 이미지 로드
        page.evaluate("() => window.scrollTo(0, document.body.scrollHeight)"); page.wait_for_timeout(600)
        page.evaluate("() => window.scrollTo(0, 0)"); page.wait_for_timeout(300)
        bad2 = page.evaluate("() => Array.from(document.images).filter(i => !(i.complete && i.naturalWidth > 0)).map(i => i.getAttribute('src'))")
        check("I13 스크롤 후에도 이미지 로드 유지", not bad2, bad2)
        # 앵커 이동
        page.click('a[href="#ref"]'); page.wait_for_timeout(300)
        check("I14 '근거와 논문 보기' 앵커 이동", page.evaluate("() => location.hash") == "#ref" and page.locator("#ref").is_visible())
        page.evaluate("() => window.scrollTo(0, 0)")
        # 외부 링크 새 창
        ext = page.evaluate("() => Array.from(document.querySelectorAll('a[href^=\"https://\"]')).filter(a => a.hostname !== 'hakmin0509.github.io').every(a => a.target === '_blank' && a.rel.includes('noopener'))")
        check("I15 외부 링크 target=_blank·noopener", ext)
        # FAQ
        d0 = page.locator(".faq details").first
        check("I16 FAQ 접힌 상태", not d0.evaluate("el => el.open"))
        d0.locator("summary").click(); page.wait_for_timeout(150)
        check("I17 FAQ 열림·답변 보임", d0.evaluate("el => el.open") and d0.locator("p").is_visible())
        d0.locator("summary").click(); page.wait_for_timeout(100)
        # 대비·작은 글씨
        low = page.evaluate(CONTRAST_JS); tiny = page.evaluate(TINY_JS)
        check("I18 텍스트 대비 WCAG AA", not low, low[:4])
        check("I19 12px 미만 글자 0", not tiny, tiny[:4])
        # 5개 해상도 넘침·터치 타깃
        ov = []
        tg = []
        for w, h in [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 640)]:
            page.set_viewport_size({"width": w, "height": h})
            page.goto(BASE, wait_until="load"); page.wait_for_timeout(300)
            page.evaluate("() => window.scrollTo(0, 0)")
            sw_ = page.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)")
            if sw_ > w: ov.append((w, sw_))
            small = page.evaluate("""() => {
              const out = [];
              for (const el of document.querySelectorAll('.btn-primary, .btn-secondary, .top-link, .brand, .foot a, .faq summary')) {
                const cs = getComputedStyle(el); if (cs.display === 'none') continue;
                const r = el.getBoundingClientRect(); if (r.width < 1 && r.height < 1) continue;
                if (r.height < 43.5 || r.width < 43.5) out.push([el.className, Math.round(r.width), Math.round(r.height), el.textContent.trim().slice(0, 12)]);
              }
              return out;
            }""")
            if small: tg.append((w, small[:4]))
            if w == 390: page.screenshot(path=str(TESTDIR / "intro-local-390.png"))
            if w == 320: page.screenshot(path=str(TESTDIR / "intro-local-320.png"))
        page.set_viewport_size({"width": 1440, "height": 900})
        page.goto(BASE, wait_until="load"); page.wait_for_timeout(300)
        check("I20 5개 해상도 가로 넘침 0", not ov, ov)
        check("I21 버튼·주요 링크 터치 타깃 44px", not tg, tg)
        # 다크 모드에서도 라이트
        c3 = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", color_scheme="dark")
        p3 = c3.new_page(); p3.goto(BASE, wait_until="load"); p3.wait_for_timeout(200)
        check("I22 다크 설정에서도 라이트 배경", p3.evaluate("() => getComputedStyle(document.body).backgroundColor") == "rgb(255, 255, 255)", p3.evaluate("() => getComputedStyle(document.body).backgroundColor"))
        c3.close()
        # 앱 열기 이동
        page.click('.hero .btn-primary'); page.wait_for_timeout(800)
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        check("I23 '앱 열기' → 앱으로 이동·로드", page.url.rstrip("/").endswith("/tidy-home-studio") and page.evaluate("() => document.documentElement.getAttribute('data-ready')") == "1", page.url)
        ctx.close()
        b.close()
finally:
    srv.terminate()

real = [e for e in errors if "favicon" not in e]
check("I24 콘솔 에러·요청 실패 0", len(real) == 0, real[:4])
passed = sum(1 for r in results if r[1])
print("\n==== %d / %d PASS ====" % (passed, len(results)))
if passed != len(results):
    for n, ok, ex in results:
        if not ok: print(" -", n, ex)
sys.exit(0 if passed == len(results) else 1)
