#!/usr/bin/env python3
"""하루 20분 교양 스터디 — 소개 페이지(intro.html) 테스트 (Playwright)"""
import json, os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects")
PROJ = ROOT / "daily-knowledge"
PORT = 8816
URL = f"http://127.0.0.1:{PORT}/daily-knowledge/intro.html"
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
  for (const el of document.querySelectorAll('a[href], button')) {
    if (!vis(el) || el.classList.contains('skip')) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 43.5) res.push([el.tagName, el.textContent.trim().slice(0, 16), Math.round(r.width), Math.round(r.height)]);
  }
  return res;
}
"""
HEAD_JS = r"""
() => {
  const hs = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).filter(h => h.offsetParent !== null);
  return hs.map(h => +h.tagName[1]);
}
"""

src = (PROJ / "intro.html").read_text(encoding="utf-8")
check('S01 소개 페이지 소스: manifest 링크 없음·color-scheme light', 'rel="manifest"' not in src and 'name="color-scheme" content="light"' in src and 'prefers-color-scheme' not in src.replace('@media (prefers-reduced-motion: no-preference)', ''))
check('S02 외부 라이브러리 없음(script src·stylesheet 0)', 'script src' not in src and 'rel="stylesheet"' not in src)
check('S03 canonical·og 태그', 'rel="canonical" href="https://hakmin0509.github.io/daily-knowledge/intro.html"' in src and 'og:title' in src and 'og:description' in src)
check('S04 소개 스크린샷 파일 8장 참조', src.count('assets/intro/shot-') >= 8, src.count('assets/intro/shot-'))
for name in ['shot-hero-1440.png', 'shot-detail-1440.png', 'shot-roadmap-wide-1440.png', 'shot-study-1440.png', 'shot-notes-1440.png', 'shot-mobile-roadmap-390.png', 'shot-mobile-study-390.png', 'shot-mobile-detail-390.png']:
    check('S05 스크린샷 존재 ' + name, (PROJ / 'assets' / 'intro' / name).exists() and (PROJ / 'assets' / 'intro' / name).stat().st_size > 8000)

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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
        page.goto(URL, wait_until="networkidle"); page.wait_for_timeout(400)

        check('I01 title', '하루 20분 교양 스터디' in page.title(), page.title())
        check('I02 h1 1개·hero 문구', page.locator('h1').count() == 1 and '하루 20분' in page.text_content('h1'))
        check('I03 main 섹션 8개 이상', page.locator('main > section').count() >= 8, page.locator('main > section').count())
        check('I04 h2 7개', page.locator('h2').count() == 7, page.locator('h2').count())
        page.evaluate("() => window.scrollTo(0, document.body.scrollHeight)"); page.wait_for_timeout(700)
        page.evaluate("() => window.scrollTo(0, 0)"); page.wait_for_timeout(200)
        check('I05 이미지 8장 모두 로드·alt 있음', page.evaluate("() => { const im = Array.from(document.images); return [im.length, im.filter(i => i.complete && i.naturalWidth > 0).length, im.filter(i => !i.alt).length]; }") == [8, 8, 0], page.evaluate("() => Array.from(document.images).map(i => [i.src.split('/').pop(), i.naturalWidth, i.complete])"))
        check('I06 앱으로 가는 주요 링크 4개 이상', page.locator('a[href="./"]').count() >= 4, page.locator('a[href="./"]').count())
        check('I07 내부 앵커 #structure·#guide 대상 존재', page.locator('#structure').count() == 1 and page.locator('#guide, a[href="./#guide"]').count() >= 1)
        ext = page.evaluate("() => Array.from(document.querySelectorAll('a[target=_blank]')).map(a => a.rel || '')")
        # 소개 페이지엔 외부 새창 링크 없음(앱 가이드 탭으로 안내) — 있으면 rel 확인
        check('I08 새창 링크 있으면 noopener', all('noopener' in r for r in ext), ext[:3])
        check('I09 무료·가입 없음 문구', '무료 · 가입 없음' in page.text_content('body'))
        check('I10 1440 히어로 2단(그리드)', page.evaluate("() => getComputedStyle(document.querySelector('.hero-grid')).gridTemplateColumns.split(' ').length") == 2)
        h1_lines = page.evaluate("() => Math.round(document.querySelector('h1').getBoundingClientRect().height / parseFloat(getComputedStyle(document.querySelector('h1')).lineHeight))")
        check('I11 1440 h1 2줄 이내', h1_lines <= 2, h1_lines)
        # 리빌 후 전부 보임
        page.evaluate("() => window.scrollTo(0, document.body.scrollHeight)"); page.wait_for_timeout(700)
        page.evaluate("() => window.scrollTo(0, 0)"); page.wait_for_timeout(200)
        opac = page.evaluate("() => Array.from(document.querySelectorAll('.reveal')).map(e => parseFloat(getComputedStyle(e).opacity))")
        check('I12 스크롤 후 리빌 이미지 모두 보임', all(o > 0.9 for o in opac), opac)
        # 앵커 이동
        page.click('a[href="#structure"]'); page.wait_for_timeout(500)
        check('I13 "읽는 방식 보기" → #structure 이동', page.evaluate("() => location.hash") == '#structure' and abs(page.evaluate("() => window.scrollY")) > 100, page.evaluate("() => location.hash"))
        page.evaluate("() => window.scrollTo(0, 0)")

        # 폭별 검수
        bad_over = []; bad_touch = []; bad_contrast = []; bad_h1 = []; bad_head = []
        for w, h in [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 700)]:
            page.set_viewport_size({"width": w, "height": h}); page.wait_for_timeout(200)
            ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            if ov > 0: bad_over.append((w, ov))
            lines = page.evaluate("() => Math.round(document.querySelector('h1').getBoundingClientRect().height / parseFloat(getComputedStyle(document.querySelector('h1')).lineHeight))")
            if lines > 2: bad_h1.append((w, lines))
            lv = page.evaluate(HEAD_JS)
            for a, c in zip(lv, lv[1:]):
                if c - a > 1: bad_head.append((w, lv)); break
            mini = page.evaluate(MINI_JS)
            if mini: bad_touch.append((w, mini[:3]))
            con = page.evaluate(CONTRAST_JS)
            if con: bad_contrast.append((w, con[:3]))
            if w in (1440, 390):
                page.screenshot(path=str(TESTDIR / f"intro-local-{w}.png"), full_page=(w == 1440))
        check('I14 5개 폭 가로 넘침 0', not bad_over, bad_over)
        check('I15 5개 폭 h1 2줄 이내', not bad_h1, bad_h1)
        check('I16 제목 단계 건너뜀 없음', not bad_head, bad_head)
        check('I17 터치 타깃 44px 이상(5개 폭)', not bad_touch, bad_touch[:4])
        check('I18 대비 WCAG AA 미달 0(5개 폭)', not bad_contrast, bad_contrast[:4])
        # 390 본문 16px 이상
        page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(120)
        check('I19 390 본문 글자 16px 이상', float(page.evaluate("() => getComputedStyle(document.body).fontSize").replace('px','')) >= 16)
        check('I20 390 CTA 버튼 한 줄 전체 너비', page.evaluate("() => { const b = document.querySelector('.hero .btn-primary').getBoundingClientRect(); const p = document.querySelector('.hero .cta-row').getBoundingClientRect(); return b.width >= p.width - 2; }"))
        # 320 필드 표 예시 열 숨김
        page.set_viewport_size({"width": 320, "height": 700}); page.wait_for_timeout(120)
        check('I21 320 분야 표 예시 열 숨김', page.evaluate("() => getComputedStyle(document.querySelector('.field-table td.ex')).display") == 'none')
        check('I22 콘솔 에러 0', not errors, errors[:3])
        ctx.close(); b.close()
finally:
    srv.terminate()

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
(TESTDIR / "intro-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
