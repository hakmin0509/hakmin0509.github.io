#!/usr/bin/env python3
"""키네틱 런칭 영상 스튜디오 — 소개 페이지(intro.html) 테스트 (Playwright)"""
import json, os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects")
PROJ = ROOT / "cinetic-web-studio"
PORT = 8847
URL = f"http://127.0.0.1:{PORT}/cinetic-web-studio/intro.html"
TESTDIR = PROJ / "assets" / "test"
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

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
MINI_JS = r"""
() => {
  const res = [];
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  for (const el of document.querySelectorAll('a[href], button, summary')) {
    if (!vis(el)) continue;
    if (el.classList.contains('skip')) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 24) res.push([el.tagName, (el.id || el.className || el.textContent.trim().slice(0, 20)).toString().slice(0, 40), Math.round(r.width), Math.round(r.height)]);
  }
  return res;
}
"""

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []

def load_full(page):
    page.goto(URL, wait_until="networkidle")
    page.wait_for_timeout(250)
    h = page.evaluate("() => document.documentElement.scrollHeight")
    y = 0
    while y < h:
        page.evaluate(f"window.scrollTo(0,{y})"); page.wait_for_timeout(90); y += 650
        h = page.evaluate("() => document.documentElement.scrollHeight")
    page.wait_for_timeout(400)
    page.evaluate("window.scrollTo(0,0)"); page.wait_for_timeout(150)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        page = ctx.new_page(); page.set_default_timeout(20000)
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        load_full(page)

        check("I01 제목·h1", '키네틱 런칭 영상 스튜디오' in page.title() and page.locator('h1').count() == 1, page.title())
        check("I02 h1 2줄 이내(1440)", page.evaluate("() => { const h = document.querySelector('h1'); const cs = getComputedStyle(h); return Math.round(h.getBoundingClientRect().height / parseFloat(cs.lineHeight)); }") <= 2)
        secs = page.evaluate("() => document.querySelectorAll('main > section, main > .band').length")
        check("I03 섹션 8개 이상", secs >= 8, secs)
        hs = page.evaluate("() => { const hs = Array.from(document.querySelectorAll('h1,h2,h3')).filter(h => h.offsetParent !== null).map(h => +h.tagName[1]); return hs; }")
        bad = [i for i in range(1, len(hs)) if hs[i] > hs[i-1] + 1]
        check("I04 제목 단계 건너뜀 없음", not bad and hs.count(1) == 1, hs)
        check("I05 eyebrow·numbered 라벨 없음", page.locator('.eyebrow, .kicker, .section-no, .num-label').count() == 0)
        imgs = page.evaluate("() => Array.from(document.images).map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0, alt: i.hasAttribute('alt')}))")
        check("I06 이미지 15장 이상·전부 로드·전부 alt", len(imgs) >= 15 and all(i['ok'] for i in imgs) and all(i['alt'] for i in imgs), (len(imgs), [i['src'] for i in imgs if not i['ok']]))
        check("I07 주요 CTA 링크: 스튜디오·허브·GitHub", page.locator('a[href="./"]').count() >= 3 and page.locator('a[href="https://hakmin0509.github.io/apps/"]').count() >= 2 and page.locator('a[href="https://github.com/Leonxlnx/cinetic"]').count() >= 2)
        check("I08 히어로 실제 스크린샷 사용", page.locator('.hero-shot img[src="./assets/intro/shot-hero-1440.png"]').count() == 1)
        gt = page.text_content('body')
        check("I09 Cinetic v3 설치 명령·원리 언급", 'npx skills add Leonxlnx/cinetic --skill cinetic-studio' in gt and '144 BPM' in gt and 'Skia' in gt and 'FFmpeg' in gt and '스프링' in gt)
        # FAQ 접기/펼치기
        page.click('.faq details:nth-of-type(2) summary'); page.wait_for_timeout(100)
        check("I10 FAQ 열기", page.evaluate("() => document.querySelectorAll('.faq details')[1].open") is True)
        # 대비
        c = page.evaluate(CONTRAST_JS)
        check("I11 대비 위반 0(1440)", not c, c[:4])
        mini = page.evaluate(MINI_JS)
        check("I12 터치 타깃 44px(1440)", not mini, mini[:5])
        page.screenshot(path=str(TESTDIR / "intro-local-1440.png"))
        page.screenshot(path=str(TESTDIR / "intro-local-full-1440.png"), full_page=True)
        ctx.close()

        # 반응형 폭 검사
        bad_ov = []; h1_lines = {}
        for w, hh in [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 700)]:
            ctx = b.new_context(viewport={"width": w, "height": hh}, locale="ko-KR", is_mobile=(w <= 390), has_touch=(w <= 390))
            page = ctx.new_page(); page.set_default_timeout(20000)
            page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
            load_full(page)
            ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            lines = page.evaluate("() => { const h = document.querySelector('h1'); const cs = getComputedStyle(h); return Math.round(h.getBoundingClientRect().height / parseFloat(cs.lineHeight)); }")
            h1_lines[w] = lines
            if ov != 0: bad_ov.append((w, ov))
            if w == 390:
                page.screenshot(path=str(TESTDIR / "intro-local-390.png"))
            if w == 768:
                mini768 = page.evaluate(MINI_JS)
                check("I13 터치 타깃 44px(768)", not mini768, mini768[:4])
                c768 = page.evaluate(CONTRAST_JS)
                check("I14 대비 위반 0(768)", not c768, c768[:3])
            if w == 390:
                c390 = page.evaluate(CONTRAST_JS)
                check("I15 대비 위반 0(390)", not c390, c390[:3])
                mini390 = page.evaluate(MINI_JS)
                check("I16 터치 타깃 44px(390)", not mini390, mini390[:4])
                broken = page.evaluate("() => Array.from(document.images).filter(i => !i.complete || i.naturalWidth === 0).length")
                check("I17 390 이미지 전부 로드", broken == 0, broken)
            ctx.close()
        check("I18 1440/1024/768/390/320 가로 넘침 0", not bad_ov, bad_ov)
        check("I19 h1 모든 폭에서 2줄 이내", all(v <= 2 for v in h1_lines.values()), h1_lines)
        check("I20 콘솔·페이지 에러 0", not errors, errors[:3])
        b.close()
finally:
    srv.terminate()

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
(TESTDIR / "intro-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
