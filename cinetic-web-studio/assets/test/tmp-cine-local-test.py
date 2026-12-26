#!/usr/bin/env python3
"""키네틱 런칭 영상 스튜디오 (Cinetic Web Studio) — 로컬 기능·반응형·접근성 전수 테스트 (Playwright)
실행: LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu FONTCONFIG_FILE=/workspace/tmp-plush-fonts.conf python3 tmp-cine-local-test.py
"""
import hashlib, json, os, re, subprocess, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects")
PROJ = ROOT / "cinetic-web-studio"
PORT = 8846
BASE = f"http://127.0.0.1:{PORT}/cinetic-web-studio/"
TESTDIR = PROJ / "assets" / "test"
TESTDIR.mkdir(parents=True, exist_ok=True)
STANDALONE = Path("/workspace/downloads/키네틱_런칭_영상_스튜디오.html")

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

# ══════════ 1. 정적 파일 검사 ══════════
idx = (PROJ / "index.html").read_text(encoding="utf-8")
intro = (PROJ / "intro.html").read_text(encoding="utf-8")
sw = (PROJ / "sw.js").read_text(encoding="utf-8")
manifest = json.loads((PROJ / "manifest.json").read_text(encoding="utf-8"))
sa = STANDALONE.read_text(encoding="utf-8") if STANDALONE.exists() else ""

check("S01 index.html 존재·크기", (PROJ / "index.html").stat().st_size > 100000, (PROJ / "index.html").stat().st_size)
check("S02 외부 스크립트·스타일·폰트 0", idx.count("<script src") == 0 and 'rel="stylesheet"' not in idx and "@import" not in idx and "url(http" not in idx and "https://fonts" not in idx)
check("S03 라이트 고정: prefers-color-scheme: dark 없음", "prefers-color-scheme: dark" not in idx and "prefers-color-scheme: dark" not in intro and "prefers-color-scheme:dark" not in idx)
check("S04 color-scheme light 선언", 'content="light"' in idx and "color-scheme: light" in idx and "color-scheme: light" in intro)
check("S05 manifest 필수 필드", manifest.get("id") == "/cinetic-web-studio/" and manifest.get("start_url") == "/cinetic-web-studio/" and manifest.get("scope") == "/cinetic-web-studio/" and manifest.get("display") == "standalone" and len(manifest.get("icons", [])) == 3, manifest.get("name"))
check("S06 manifest 아이콘 3종(any·any·maskable)", [i.get("purpose") for i in manifest.get("icons", [])] == ["any", "any", "maskable"])
check("S07 아이콘 파일 4종 존재", all((PROJ / "icons" / n).exists() for n in ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon.svg"]))
check("S08 SW 캐시 이름", 'cinetic-web-studio-v1' in sw and "./index.html" in sw and "./intro.html" in sw and "./manifest.json" in sw)
check("S09 앱: 설치 버튼·manifest·SW 등록 코드", 'id="installBtn"' in idx and 'rel="manifest" href="./manifest.json"' in idx and "serviceWorker.register('./sw.js')" in idx)
check("S10 단독 HTML 존재·크기", STANDALONE.exists() and STANDALONE.stat().st_size > 100000, STANDALONE.stat().st_size if STANDALONE.exists() else 0)
check("S11 단독 HTML: manifest 링크 제거", 'rel="manifest"' not in sa)
check("S12 단독 HTML: serviceWorker 제거", "serviceWorker" not in sa and "SW-REG" not in sa)
check("S13 단독 HTML: standalone-file 메타", '<meta name="standalone-file" content="1">' in sa)
check("S14 단독 HTML: apple-touch-icon data URI", 'rel="apple-touch-icon" href="data:image/png;base64,' in sa)
check("S15 단독 HTML: favicon data SVG", "rel=\"icon\" href=\"data:image/svg+xml," in sa)
check("S16 단독 HTML: ./icons·./manifest 참조 0", "./icons/" not in sa and "./manifest.json" not in sa)
check("S17 단독 HTML: 소개 링크 라이브 주소", 'href="https://hakmin0509.github.io/cinetic-web-studio/intro.html"' in sa)
check("S18 단독 HTML: 외부 스크립트·스타일 0", sa.count("<script src") == 0 and 'rel="stylesheet"' not in sa)
check("S19 소개 페이지: 스크린샷 참조 파일 존재", all((PROJ / p).exists() for p in set(re.findall(r'\./(assets/intro/[\w\-\.]+\.png)', intro))))
check("S20 소개 페이지: 스크린샷 10장 이상 사용", len(set(re.findall(r'\./(assets/intro/[\w\-\.]+\.png)', intro))) >= 10, len(set(re.findall(r'\./(assets/intro/[\w\-\.]+\.png)', intro))))
check("S21 소개 페이지: 소개→스튜디오 링크", 'href="./"' in intro and "https://hakmin0509.github.io/apps/" in intro and "github.com/Leonxlnx/cinetic" in intro)
check("S22 프리셋 5종·팔레트 4종·비율 3종·컷 5개 마크업", idx.count('class="preset-btn"') == 5 and idx.count('class="palette-btn"') == 4 and idx.count('class="seg-btn" type="button" data-ratio') == 3 and idx.count('class="cut-seg"') == 5)
check("S23 하단 탭 바 4개(모바일)", idx.count('id="tabm-') == 4 and idx.count('class="tab-btn" type="button" role="tab" id="tab-') == 4)

# ══════════ 2. 공용 JS ══════════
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
    if (el.closest('[hidden]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    if (el.closest('option, select, input, textarea')) continue;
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
  for (const el of document.querySelectorAll('button, a[href], input:not([type="file"]):not([type="range"]), select, textarea, [role="tab"]')) {
    if (!vis(el)) continue;
    if (el.closest('[hidden]')) continue;
    if (el.classList.contains('skip')) continue;
    if (el.closest('.file-btn')) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 24) res.push([el.tagName, (el.id || el.className || el.textContent.trim().slice(0, 20)).toString().slice(0, 40), Math.round(r.width), Math.round(r.height)]);
  }
  return res;
}
"""
A11Y_JS = r"""
() => {
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const unlabeled = [];
  for (const el of document.querySelectorAll('input, textarea, select')) {
    if (!vis(el)) continue;
    if (el.closest('[hidden]')) continue;
    const id = el.id;
    const hasFor = id && document.querySelector('label[for="' + id + '"]');
    if (!hasFor && !el.getAttribute('aria-label') && !el.closest('label')) unlabeled.push(el.id || el.name || el.type);
  }
  const unnamedBtn = [];
  for (const b of document.querySelectorAll('button')) {
    if (!vis(b)) continue;
    if (b.closest('[hidden]')) continue;
    const name = (b.getAttribute('aria-label') || b.textContent || '').trim();
    if (!name) unnamedBtn.push(b.id || b.className);
  }
  const noAlt = Array.from(document.images).filter(i => vis(i) && !i.hasAttribute('alt')).length;
  const tiny = [];
  for (const el of document.querySelectorAll('button, a[href], [role="tab"], .cut-seg-name, .cut-seg-time, .hint, .field-hint, .palette-text small, .seg-btn small, .preset-tag, .palette-text b, .seg-btn b')) {
    if (!vis(el)) continue;
    if (el.closest('[hidden]')) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 12) tiny.push([el.className, fs]);
  }
  return { unlabeled, unnamedBtn, noAlt, tiny };
}
"""
HEAD_JS = r"""
() => {
  const hs = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).filter(h => h.offsetParent !== null);
  return hs.map(h => +h.tagName[1]);
}
"""

def overflow(page):
    return page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")

def canvas_hash(page):
    data = page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')")
    return hashlib.sha1(data.encode()).hexdigest()[:12], len(data)

def goto_tab(page, tab, mobile=False):
    page.click(f'#tabm-{tab}' if mobile else f'#tab-{tab}')
    page.wait_for_timeout(120)

def state(page):
    return page.evaluate("() => window.CineticStudio.getState()")

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ)
env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []

try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", accept_downloads=True)
        ctx.grant_permissions(["clipboard-read", "clipboard-write"], origin=f"http://127.0.0.1:{PORT}")
        page = ctx.new_page(); page.set_default_timeout(20000)
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        reqs = []
        page.on("request", lambda r: reqs.append(r.url))

        page.goto(BASE, wait_until="networkidle")
        page.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
        page.reload(wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        page.wait_for_timeout(300)

        # ── 기본 로드 ──
        check("B01 data-ready·제목", page.evaluate("() => document.documentElement.getAttribute('data-ready')") == '1' and '키네틱 런칭 영상 스튜디오' in page.title(), page.title())
        check("B02 보이는 h1 1개", page.evaluate("() => Array.from(document.querySelectorAll('h1')).filter(h => h.offsetParent !== null).length") == 1)
        s0 = state(page)
        check("B03 초기 상태: 9:16·Cobalt·소리 켜짐·자동 재생", s0['ratio'] == '9:16' and s0['ink'] == 'Cobalt' and s0['sound'] is True and s0['playing'] is True, (s0['ratio'], s0['ink'], s0['sound'], s0['playing']))
        check("B04 캔버스 1080×1920·ratio 클래스", s0['canvas'] == {'w': 1080, 'h': 1920} and page.locator('#stage').evaluate("el => el.classList.contains('ratio-9-16')"))
        t1 = state(page)['t']; page.wait_for_timeout(500); t2 = state(page)['t']
        check("B05 자동 재생 진행(t 증가)", t2 > t1 + 0.2, (round(t1, 2), round(t2, 2)))
        check("B06 시간 표기·컷 라벨", re.match(r"00:0\d\.\d", page.text_content('#timeNow')) is not None and page.text_content('#timeTotal') == '00:12.5', (page.text_content('#timeNow'), page.text_content('#timeTotal')))
        check("B07 컷 이름 5개·총 길이 12.5초·144 BPM", page.evaluate("() => window.CineticStudio.cutNames.length === 5 && Math.abs(window.CineticStudio.total - 12.5) < 1e-6 && window.CineticStudio.bpm === 144"))

        # ── 일시정지와 5컷 렌더링 ──
        page.click('#playBtn'); page.wait_for_timeout(100)
        s1 = state(page)
        check("B08 일시정지 버튼", s1['playing'] is False and page.text_content('#playLabel') == '재생' and page.get_attribute('#playBtn', 'aria-pressed') == 'false', (s1['playing'], page.text_content('#playLabel')))
        check("B08b 일시정지 아이콘 전환(재생 아이콘 보임·일시정지 숨김)", page.locator('#icoPlay').is_visible() and not page.locator('#icoPause').is_visible())
        hashes = {}; sizes = {}
        for i, t in enumerate([1.8, 4.8, 7.9, 8.9, 11.4]):
            page.evaluate(f"() => window.CineticStudio.setTime({t})"); page.wait_for_timeout(60)
            h, ln = canvas_hash(page); hashes[i] = h; sizes[i] = ln
            label = page.text_content('#nowCut')
            check(f"B09-{i+1} Cut {i+1} 라벨·활성 세그", label.startswith(f"Cut {i+1} / 5") and page.locator('.cut-seg').nth(i).evaluate("el => el.classList.contains('is-active')"), label)
        check("B10 5컷 캔버스 모두 다름(비어 있지 않음)", len(set(hashes.values())) == 5 and all(v > 20000 for v in sizes.values()), (list(hashes.values()), list(sizes.values())))
        # 캔버스 픽셀 다양성
        px = page.evaluate("""() => { const c = document.querySelector('#stage'); const x = c.getContext('2d'); const d = x.getImageData(0, 0, c.width, c.height).data; const set = new Set(); for (let i = 0; i < d.length; i += 4 * 997) set.add(d[i] + ',' + d[i+1] + ',' + d[i+2]); return set.size; }""")
        check("B11 캔버스 픽셀 색 10종 이상", px >= 10, px)

        # ── 잉크 팔레트 4종 ──
        pal_hashes = {}
        for ink in ["Cobalt", "Coral", "Lagoon", "Obsidian"]:
            page.click(f'#paletteGroup .palette-btn[data-ink="{ink}"]'); page.wait_for_timeout(80)
            page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(60)
            st = state(page)
            pressed = page.get_attribute(f'#paletteGroup .palette-btn[data-ink="{ink}"]', 'aria-pressed') == 'true'
            others = page.evaluate("(ink) => Array.from(document.querySelectorAll('#paletteGroup .palette-btn')).filter(b => b.dataset.ink !== ink && b.getAttribute('aria-pressed') === 'true').length", ink)
            h, _ = canvas_hash(page); pal_hashes[ink] = h
            check(f"B12 팔레트 {ink}", st['ink'] == ink and pressed and others == 0 and ink in page.text_content('#nowMeta'), (st['ink'], pressed, others))
        check("B13 팔레트 4종 캔버스 색 결과 모두 다름", len(set(pal_hashes.values())) == 4, list(pal_hashes.values()))
        page.click('#paletteGroup .palette-btn[data-ink="Cobalt"]'); page.wait_for_timeout(60)

        # ── 화면 비율 3종 ──
        ratio_expect = {"9:16": (1080, 1920), "16:9": (1920, 1080), "1:1": (1080, 1080)}
        ratio_hashes = {}
        for r, (w, h) in ratio_expect.items():
            page.click(f'#ratioGroup .seg-btn[data-ratio="{r}"]'); page.wait_for_timeout(80)
            page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(60)
            st = state(page)
            ch, _ = canvas_hash(page); ratio_hashes[r] = ch
            cls = page.locator('#stage').evaluate("el => el.className")
            check(f"B14 비율 {r}", st['ratio'] == r and st['canvas'] == {'w': w, 'h': h} and f"ratio-{r.replace(':', '-')}" in cls and f"{w} × {h}" in page.text_content('#pngRes') and f"{w} × {h}" in page.text_content('#recRes'), (st['ratio'], st['canvas'], page.text_content('#pngRes')))
        check("B15 비율 3종 캔버스 결과 모두 다름", len(set(ratio_hashes.values())) == 3)
        page.click('#ratioGroup .seg-btn[data-ratio="9:16"]'); page.wait_for_timeout(60)

        # ── 컷 세그 클릭·스크럽 ──
        page.click('.cut-seg[data-cut="3"]'); page.wait_for_timeout(80)
        check("B16 컷 세그 클릭 → Cut 4", page.text_content('#nowCut').startswith('Cut 4 / 5') and abs(state(page)['t'] - 7.94) < 0.05, page.text_content('#nowCut'))
        page.evaluate("() => { const s = document.getElementById('scrub'); s.value = '11000'; s.dispatchEvent(new Event('input', { bubbles: true })); }"); page.wait_for_timeout(80)
        check("B17 스크럽 입력 → 11.0초 Cut 5", abs(state(page)['t'] - 11.0) < 0.02 and page.text_content('#nowCut').startswith('Cut 5 / 5'), state(page)['t'])
        # 루프: 끝에서 재생하면 처음으로 돌아감
        page.evaluate("() => window.CineticStudio.setTime(12.2)"); page.click('#playBtn'); page.wait_for_timeout(700)
        sl = state(page)
        check("B18 끝에서 재생 → 루프로 처음으로", sl['playing'] is True and sl['t'] < 1.5, sl['t'])
        page.click('#playBtn'); page.wait_for_timeout(80)

        # ── 소리 토글·오디오 ──
        check("B19 소리 버튼 초기 켜짐", page.get_attribute('#soundBtn', 'aria-pressed') == 'true' and page.text_content('#soundLabel') == '소리 켜짐')
        page.click('#soundBtn'); page.wait_for_timeout(60)
        check("B20 소리 끄기", state(page)['sound'] is False and page.text_content('#soundLabel') == '소리 꺼짐' and page.get_attribute('#soundBtn', 'aria-pressed') == 'false' and page.locator('#icoSoundOff').is_visible() and not page.locator('#icoSoundOn').is_visible())
        page.click('#soundBtn'); page.wait_for_timeout(60)
        check("B21 소리 다시 켜기", state(page)['sound'] is True and page.text_content('#soundLabel') == '소리 켜짐' and page.locator('#icoSoundOn').is_visible() and not page.locator('#icoSoundOff').is_visible())
        page.evaluate("() => window.CineticStudio.setTime(0)")
        page.click('#playBtn'); page.wait_for_timeout(900)
        a = state(page)['audio']
        check("B22 Web Audio 실행(running)·비트 스텝 재생", a['ctx'] == 'running' and a['played'] > 0 and a['on'] is True, a)
        page.click('#playBtn'); page.wait_for_timeout(80)
        check("B23 일시정지 → 오디오 정지", state(page)['audio']['on'] is False and page.text_content('#playLabel') == '재생')

        # ── 탭 전환 ──
        goto_tab(page, 'script')
        check("B24 탭: 대본 패널 보임", page.is_visible('#panel-script') and not page.is_visible('#panel-studio') and page.get_attribute('#tab-script', 'aria-selected') == 'true')
        check("B25 대본 탭 a11y 이름·라벨", page.evaluate(A11Y_JS)['unlabeled'] == [] and page.evaluate(A11Y_JS)['unnamedBtn'] == [], page.evaluate(A11Y_JS))

        # ── 프리셋 5종 ──
        exp_hooks = {
            "sungong": "폰 내려놓고,\n순공 3시간",
            "mold": "베란다 곰팡이,\n13년 시공",
            "sumirang": "코골이·구강호흡,\n오늘 밤부터 편한 숨",
            "study": "학원·공부방\n출결부터 AI 처방까지",
            "custom": "여기에 훅 제목",
        }
        exp_numbers = {"sungong": "3시간", "mold": "15만 원~", "sumirang": "198,000원", "study": "1분", "custom": "100%"}
        for pid, hook in exp_hooks.items():
            page.click(f'#presetGrid .preset-btn[data-preset="{pid}"]'); page.wait_for_timeout(80)
            st = state(page)
            pressed = page.get_attribute(f'#presetGrid .preset-btn[data-preset="{pid}"]', 'aria-pressed') == 'true'
            others = page.evaluate("(pid) => Array.from(document.querySelectorAll('#presetGrid .preset-btn')).filter(b => b.dataset.preset !== pid && b.getAttribute('aria-pressed') === 'true').length", pid)
            ok = st['presetId'] == pid and st['script']['hook'] == hook and st['script']['number'] == exp_numbers[pid] and len(st['script']['benefits']) == 3 and all(st['script']['benefits']) and page.input_value('#fHook') == hook and pressed and others == 0
            check(f"B26 프리셋 {pid}", ok, (st['presetId'], st['script']['hook'], st['script']['number']))
        # 프리셋이 바뀌면 캔버스도 바뀜
        page.click('#presetGrid .preset-btn[data-preset="sungong"]'); page.wait_for_timeout(60)
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(60)
        h_sungong, _ = canvas_hash(page)
        page.click('#presetGrid .preset-btn[data-preset="mold"]'); page.wait_for_timeout(60)
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(60)
        h_mold, _ = canvas_hash(page)
        check("B27 프리셋 전환 → 캔버스 렌더 변경", h_sungong != h_mold)
        check("B28 지금 대본 카드 반영", '하우스온' in page.text_content('#nowPreset') and '베란다 곰팡이' in page.text_content('#nowHook'), (page.text_content('#nowPreset'), page.text_content('#nowHook')))

        # ── 대본 수정 → 캔버스·상태 반영 ──
        page.click('#presetGrid .preset-btn[data-preset="sungong"]'); page.wait_for_timeout(60)
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(80)
        h_before, _ = canvas_hash(page)
        page.fill('#fHook', '오늘만 무료로\n열어 봅니다'); page.wait_for_timeout(120)
        st = state(page)
        h_after, _ = canvas_hash(page)
        check("B29 훅 수정 → 상태 반영·custom 전환·캔버스 변경", st['script']['hook'] == '오늘만 무료로\n열어 봅니다' and st['presetId'] == 'custom' and h_before != h_after, (st['script']['hook'], st['presetId'], h_before, h_after))
        check("B30 수정 상태 표시 '반영됨'", '반영됨' in page.text_content('#scriptStateText') and '오늘만 무료로' in page.text_content('#nowHook'), page.text_content('#scriptStateText'))
        page.fill('#fBrand', '테스트브랜드'); page.fill('#fSub', '테스트 서브 문구'); page.fill('#fNumber', '48개 앱')
        page.fill('#fB1', '장점 하나'); page.fill('#fB2', '장점 둘'); page.fill('#fB3', '장점 셋'); page.fill('#fCta', '지금 눌러 보기')
        page.wait_for_timeout(120)
        st = state(page)
        ok = st['script'] == {'brand': '테스트브랜드', 'hook': '오늘만 무료로\n열어 봅니다', 'sub': '테스트 서브 문구', 'number': '48개 앱', 'benefits': ['장점 하나', '장점 둘', '장점 셋'], 'cta': '지금 눌러 보기'}
        check("B31 8개 입력칸 모두 상태 반영", ok, st['script'])
        # 각 컷에서 수정 내용이 캔버스에 반영되는지(해시 변화)
        cut_diffs = 0
        for i, t in enumerate([4.8, 7.9, 11.0]):
            page.click('#presetGrid .preset-btn[data-preset="study"]'); page.wait_for_timeout(60)
            page.evaluate(f"() => window.CineticStudio.setTime({t})"); page.wait_for_timeout(60)
            h1, _ = canvas_hash(page)
            page.fill('#fBrand', '바뀐브랜드'); page.fill('#fNumber', '777개 앱'); page.fill('#fB1', '바뀐 첫 장점'); page.fill('#fB2', '바뀐 둘째 장점'); page.fill('#fB3', '바뀐 셋째 장점'); page.fill('#fCta', '바뀐 CTA 버튼'); page.fill('#fSub', '바뀐 서브'); page.fill('#fHook', '바뀐 훅 제목')
            page.wait_for_timeout(120)
            h2, _ = canvas_hash(page)
            cut_diffs += (1 if h1 != h2 else 0)
        check("B32 숫자·카드·엔딩 컷에도 수정 반영", cut_diffs == 3, cut_diffs)

        # ── 프로젝트 저장·새로고침 유지·불러오기·삭제·JSON ──
        page.click('#presetGrid .preset-btn[data-preset="mold"]'); page.wait_for_timeout(60)
        page.fill('#projName', '테스트 프로젝트 A'); page.click('#saveProjBtn'); page.wait_for_timeout(120)
        check("B33 프로젝트 저장 → 목록 1개", page.locator('#projList .proj-item').count() == 1 and '테스트 프로젝트 A' in page.text_content('#projList') and '저장했습니다' in page.text_content('#projMsg'), page.text_content('#projMsg'))
        check("B34 빈 이름 저장 → 안내", (page.fill('#projName', ''), page.click('#saveProjBtn'), page.wait_for_timeout(60), '이름을 먼저' in page.text_content('#projMsg'))[-1], page.text_content('#projMsg'))
        page.fill('#projName', '테스트 프로젝트 A'); page.click('#saveProjBtn'); page.wait_for_timeout(100)
        check("B35 같은 이름 → 덮어쓰기(1개 유지)", page.locator('#projList .proj-item').count() == 1 and '바꿔 저장' in page.text_content('#projMsg'), page.text_content('#projMsg'))
        # 다른 팔레트·비율로 바꾼 뒤 저장된 프로젝트 불러오기
        goto_tab(page, 'studio'); page.click('#paletteGroup .palette-btn[data-ink="Lagoon"]'); page.click('#ratioGroup .seg-btn[data-ratio="16:9"]'); page.wait_for_timeout(80)
        goto_tab(page, 'script'); page.click('#presetGrid .preset-btn[data-preset="study"]'); page.wait_for_timeout(80)
        page.click('#projList button[data-act="load"]'); page.wait_for_timeout(150)
        st = state(page)
        check("B36 프로젝트 불러오기 → 대본·팔레트·비율 복원", st['script']['hook'] == '베란다 곰팡이,\n13년 시공' and st['ink'] == 'Cobalt' and st['ratio'] == '9:16' and '불러왔습니다' in page.text_content('#projMsg'), (st['script']['hook'], st['ink'], st['ratio'], page.text_content('#projMsg')))

        # JSON 백업
        with page.expect_download() as dl:
            page.click('#exportJsonBtn')
        d = dl.value; bak_path = TESTDIR / d.suggested_filename; d.save_as(str(bak_path))
        bak = json.loads(bak_path.read_text(encoding='utf-8'))
        check("B37 JSON 백업 다운로드", d.suggested_filename.startswith('cinetic-projects-') and d.suggested_filename.endswith('.json') and len(bak.get('projects', [])) == 1 and bak['projects'][0]['name'] == '테스트 프로젝트 A', d.suggested_filename)

        # 새로고침 유지
        page.reload(wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        page.wait_for_timeout(250)
        goto_tab(page, 'script')
        st = state(page)
        check("B38 새로고침 후 프로젝트 유지", page.locator('#projList .proj-item').count() == 1 and '테스트 프로젝트 A' in page.text_content('#projList'), page.text_content('#projList'))
        check("B39 새로고침 후 설정 복원(대본·팔레트·비율)", st['script']['hook'] == '베란다 곰팡이,\n13년 시공' and st['ink'] == 'Cobalt' and st['ratio'] == '9:16', (st['ink'], st['ratio'], st['script']['hook']))

        # 삭제
        page.click('#projList button[data-act="del"]'); page.wait_for_timeout(100)
        check("B40 프로젝트 삭제 → 빈 상태", page.locator('#projList .proj-item').count() == 0 and page.is_visible('#projEmpty') and '삭제했습니다' in page.text_content('#projMsg'), page.text_content('#projMsg'))

        # JSON 불러오기(복원 + 잘못된 파일)
        page.set_input_files('#importJsonInput', str(bak_path)); page.wait_for_timeout(200)
        check("B41 JSON 불러오기 → 프로젝트 복원", page.locator('#projList .proj-item').count() == 1 and '1개 프로젝트를 불러왔습니다' in page.text_content('#projMsg'), page.text_content('#projMsg'))
        bad = TESTDIR / "bad-cinetic.json"; bad.write_text('{"hello": 1}', encoding='utf-8')
        page.set_input_files('#importJsonInput', str(bad)); page.wait_for_timeout(200)
        check("B42 잘못된 JSON → 오류 안내·목록 유지", page.locator('#projList .proj-item').count() == 1 and 'projects 목록이 없습니다' in page.text_content('#projMsg'), page.text_content('#projMsg'))
        broken = TESTDIR / "broken-cinetic.json"; broken.write_text('{not json', encoding='utf-8')
        page.set_input_files('#importJsonInput', str(broken)); page.wait_for_timeout(200)
        check("B43 깨진 JSON → 오류 안내", '읽지 못했습니다' in page.text_content('#projMsg'), page.text_content('#projMsg'))

        # ── 내보내기 탭: PNG ──
        goto_tab(page, 'export')
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(80)
        # 팔레트/비율을 기본값(9:16 Cobalt)인지 확인 — 현재 9:16 Cobalt
        with page.expect_download() as dl2:
            page.click('#pngBtn')
        d2 = dl2.value; png_path = TESTDIR / d2.suggested_filename; d2.save_as(str(png_path))
        ok_png = d2.suggested_filename.startswith('cinetic-') and d2.suggested_filename.endswith('.png') and png_path.read_bytes()[:8] == b'\x89PNG\r\n\x1a\n'
        with Image.open(png_path) as im:
            ok_png = ok_png and im.size == (1080, 1920)
            png_size = im.size
        check("B44 PNG 스틸컷 다운로드(1080×1920)", ok_png, (d2.suggested_filename, png_size, png_path.stat().st_size))
        # 16:9로 바꾸면 1920×1080 PNG
        goto_tab(page, 'studio'); page.click('#ratioGroup .seg-btn[data-ratio="16:9"]'); page.wait_for_timeout(80)
        goto_tab(page, 'export'); page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(80)
        with page.expect_download() as dl3:
            page.click('#pngBtn')
        d3 = dl3.value; png169 = TESTDIR / d3.suggested_filename; d3.save_as(str(png169))
        with Image.open(png169) as im: size169 = im.size
        check("B45 16:9 PNG는 1920×1080", size169 == (1920, 1080) and '16x9' in d3.suggested_filename, (d3.suggested_filename, size169))
        goto_tab(page, 'studio'); page.click('#ratioGroup .seg-btn[data-ratio="9:16"]'); page.wait_for_timeout(80)

        # ── 코드 내보내기 ──
        goto_tab(page, 'export')
        code_py = page.text_content('#codeOut')
        st = state(page)
        check("B46 Python 코드: ink·bpm·cut_beats·brand", 'ink = "Cobalt"' in code_py and 'bpm = 144' in code_py and 'cut_beats = [7, 6, 6, 5, 6]' in code_py and 'brand = "하우스온"' in code_py and 'aspect = "9:16"' in code_py, code_py[:200])
        page.click('#codeLang .seg-btn[data-lang="html"]'); page.wait_for_timeout(80)
        code_html = page.text_content('#codeOut')
        check("B47 HTML 임베드 코드", 'data-ink="Cobalt"' in code_html and 'data-field="hook"' in code_html and 'data-field="benefit"' in code_html and 'data-bpm="144"' in code_html and state(page)['codeLang'] == 'html')
        page.click('#codeLang .seg-btn[data-lang="py"]'); page.wait_for_timeout(80)
        page.click('#copyCodeBtn'); page.wait_for_timeout(300)
        try:
            clip = page.evaluate("() => navigator.clipboard.readText()")
        except Exception as e:
            clip = ''
        check("B48 코드 복사 → 클립보드·안내", '코드가 복사되었습니다' in page.text_content('#codeMsg') and clip == page.text_content('#codeOut') and 'bpm = 144' in clip, (page.text_content('#codeMsg'), clip[:40]))
        with page.expect_download() as dl4:
            page.click('#downloadCodeBtn')
        d4 = dl4.value; py_path = TESTDIR / d4.suggested_filename; d4.save_as(str(py_path))
        check("B49 코드 .py 저장", d4.suggested_filename.endswith('.py') and 'ink = "Cobalt"' in py_path.read_text(encoding='utf-8'), d4.suggested_filename)
        # 코드는 상태 따라 갱신
        goto_tab(page, 'studio'); page.click('#paletteGroup .palette-btn[data-ink="Coral"]'); page.wait_for_timeout(80)
        goto_tab(page, 'export')
        check("B50 팔레트 바꾸면 코드 ink도 바뀜", 'ink = "Coral"' in page.text_content('#codeOut') and '"accent": "#7C3AED"' in page.text_content('#codeOut'))
        goto_tab(page, 'studio'); page.click('#paletteGroup .palette-btn[data-ink="Cobalt"]'); page.wait_for_timeout(80)

        # ── 영상 녹화 (12.5초 자동 녹화 → webm) ──
        goto_tab(page, 'export')
        page.select_option('#recFormat', 'webm')
        rec_start = time.time()
        with page.expect_download(timeout=40000) as dl5:
            page.click('#recordBtn')
            page.wait_for_timeout(400)
            mid = state(page)
            check("B51 녹화 중 상태·버튼 잠금", mid['recording'] is True and page.is_disabled('#recordBtn') and '녹화 중' in page.text_content('#recStatus') and page.locator('#recBar').evaluate("el => el.value > 0"), (mid['recording'], page.text_content('#recStatus')))
        d5 = dl5.value; webm_path = TESTDIR / d5.suggested_filename; d5.save_as(str(webm_path))
        dur = time.time() - rec_start
        page.wait_for_timeout(300)
        st5 = state(page)
        check("B52 녹화 파일 .webm 다운로드", d5.suggested_filename.endswith('.webm') and webm_path.stat().st_size > 30000 and webm_path.read_bytes()[:4] == b'\x1a\x45\xdf\xa3', (d5.suggested_filename, webm_path.stat().st_size, round(dur, 1)))
        check("B53 녹화 12.5초 근처·완료 상태 복귀", 11.5 <= dur <= 20 and '저장 완료' in page.text_content('#recStatus') and st5['recording'] is False and page.is_enabled('#recordBtn') and st5['lastRecName'] == d5.suggested_filename, (round(dur, 1), page.text_content('#recStatus')))
        # MP4 옵션 폴백 확인(브라우저가 지원하면 mp4, 아니면 webm)
        sup = page.evaluate("() => { const t=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm','video/mp4;codecs=avc1.42E01E','video/mp4']; return t.map(x=>MediaRecorder.isTypeSupported(x)); }")
        check("B54 MediaRecorder 코드 지원 확인", sup[0] is True and sup[2] is True, sup)

        # ── 가이드 탭 ──
        goto_tab(page, 'guide')
        gt = page.text_content('#panel-guide')
        check("B55 가이드: 설치 명령·실제 구조", 'npx skills add Leonxlnx/cinetic --skill cinetic-studio' in gt and 'Python 3.10' in gt and 'Skia' in gt and 'FFmpeg' in gt and '1920 × 1080' in gt and '60fps' in gt and '13,476' in gt and 'MIT' in gt)
        check("B56 가이드: 5가지 원리", all(k in gt for k in ['스프링 물리', '베이스라인 정렬', '잉크 팔레트 한 줄 교체', '144 BPM 컷 편집', '편집 가능한 코드']))
        check("B57 가이드: 외부 저장소 링크", page.locator('#panel-guide a[href="https://github.com/Leonxlnx/cinetic"]').count() >= 1)

        # ── 설치 버튼 ──
        page.click('#installBtn'); page.wait_for_timeout(150)
        check("B58 앱 설치 버튼 → 안내 토스트", page.locator('#toast').evaluate("el => el.classList.contains('is-on')") and ('앱 설치' in page.text_content('#toast') or '홈 화면' in page.text_content('#toast')), page.text_content('#toast'))

        # ── 서비스워커 ──
        try:
            swstate = page.evaluate("""async () => { const reg = await navigator.serviceWorker.ready; await new Promise(r => setTimeout(r, 300)); return { scope: reg.scope, active: !!(reg.active && reg.active.state === 'activated'), script: reg.active ? reg.active.scriptURL : '' }; }""")
        except Exception as e:
            swstate = {'scope': '', 'active': False, 'error': str(e)}
        check("B59 서비스워커 active·scope", swstate.get('active') is True and '/cinetic-web-studio/' in swstate.get('scope', ''), swstate)

        # ── 콘솔 에러 0 ──
        check("B60 콘솔·페이지 에러 0", not errors, errors[:3])
        # 외부 요청 0 (http(s) 요청이 로컬 서버 외 없음)
        ext = [u for u in reqs if not u.startswith(f"http://127.0.0.1:{PORT}") and not u.startswith("data:") and not u.startswith("blob:")]
        check("B61 외부 네트워크 요청 0", not ext, ext[:3])

        # ── 대비 검사(스튜디오·가이드) ──
        goto_tab(page, 'studio'); page.wait_for_timeout(100)
        c_studio = page.evaluate(CONTRAST_JS)
        goto_tab(page, 'script'); page.wait_for_timeout(100)
        c_script = page.evaluate(CONTRAST_JS)
        goto_tab(page, 'export'); page.wait_for_timeout(100)
        c_export = page.evaluate(CONTRAST_JS)
        goto_tab(page, 'guide'); page.wait_for_timeout(100)
        c_guide = page.evaluate(CONTRAST_JS)
        check("B62 대비 위반 0 (스튜디오)", not c_studio, c_studio[:4])
        check("B63 대비 위반 0 (대본)", not c_script, c_script[:4])
        check("B64 대비 위반 0 (내보내기)", not c_export, c_export[:4])
        check("B65 대비 위반 0 (가이드)", not c_guide, c_guide[:4])

        # ── 터치 타깃(데스크톱) ──
        goto_tab(page, 'studio')
        mini = page.evaluate(MINI_JS)
        check("B66 터치 타깃 44px(스튜디오, 데스크톱)", not mini, mini[:5])
        check("B67 라이트 고정(computed color-scheme)", page.evaluate("() => getComputedStyle(document.documentElement).colorScheme") == 'light' and page.evaluate("() => getComputedStyle(document.body).backgroundColor") == 'rgb(247, 248, 250)')

        # ── 반응형 넘침 검사(전 탭 × 5폭) ──
        widths = [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 700)]
        ovf_bad = []
        for w, hh in widths:
            page.set_viewport_size({"width": w, "height": hh}); page.wait_for_timeout(120)
            for tab in ['studio', 'script', 'export', 'guide']:
                if w >= 1024: goto_tab(page, tab)
                else: goto_tab(page, tab, mobile=True)
                page.wait_for_timeout(80)
                ov = overflow(page)
                if ov != 0: ovf_bad.append((w, tab, ov))
        check("B68 1440/1024/768/390/320 전 탭 가로 넘침 0", not ovf_bad, ovf_bad)
        # 모바일 레이아웃: 1024+ 상단 탭 보임·하단 숨김, <1024 반대
        page.set_viewport_size({"width": 1440, "height": 900}); page.wait_for_timeout(100)
        top_vis = page.is_visible('.topnav'); bot_vis = page.is_visible('.bottomnav')
        page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(100)
        top_vis_m = page.is_visible('.topnav'); bot_vis_m = page.is_visible('.bottomnav')
        check("B69 데스크톱 상단 탭·모바일 하단 탭 바", top_vis and not bot_vis and not top_vis_m and bot_vis_m, (top_vis, bot_vis, top_vis_m, bot_vis_m))
        # 1024에서 스튜디오 2열 확인
        page.set_viewport_size({"width": 1024, "height": 768}); page.wait_for_timeout(100)
        goto_tab(page, 'studio')
        cols = page.evaluate("() => getComputedStyle(document.querySelector('.studio-grid')).gridTemplateColumns.split(' ').length")
        check("B70 1024px 스튜디오 2열", cols == 2, cols)
        page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(100)
        cols_m = page.evaluate("() => getComputedStyle(document.querySelector('.studio-grid')).gridTemplateColumns.split(' ').length")
        check("B71 390px 스튜디오 1열", cols_m == 1, cols_m)
        # 모바일 스튜디오 캔버스가 뷰포트 안에
        box = page.locator('#stage').bounding_box()
        check("B72 390px 캔버스 뷰포트 폭 안", box and box['width'] <= 390 and box['width'] > 200 and box['height'] > box['width'], box)
        ctx.close()

        # ══════════ 모바일 컨텍스트 ══════════
        ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", is_mobile=True, has_touch=True, device_scale_factor=2)
        page = ctx.new_page(); page.set_default_timeout(20000)
        m_errors = []
        page.on("console", lambda m: m_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: m_errors.append(str(e)))
        page.goto(BASE, wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        page.wait_for_timeout(250)
        check("M01 모바일 하단 탭 4개 보임", page.locator('.bottomnav .tab-btn').count() == 4 and all(page.locator('.bottomnav .tab-btn').nth(i).is_visible() for i in range(4)))
        page.click('.bottomnav .tab-btn[data-tab="script"]'); page.wait_for_timeout(120)
        check("M02 모바일 탭 전환(대본)", page.is_visible('#panel-script') and page.get_attribute('#tabm-script', 'aria-selected') == 'true')
        mini_m = page.evaluate(MINI_JS)
        check("M03 모바일 터치 타깃 44px(대본)", not mini_m, mini_m[:6])
        page.click('.bottomnav .tab-btn[data-tab="studio"]'); page.wait_for_timeout(120)
        mini_m2 = page.evaluate(MINI_JS)
        check("M04 모바일 터치 타깃 44px(스튜디오)", not mini_m2, mini_m2[:6])
        page.click('#paletteGroup .palette-btn[data-ink="Lagoon"]'); page.click('#ratioGroup .seg-btn[data-ratio="1:1"]'); page.wait_for_timeout(120)
        st = state(page)
        check("M05 모바일 팔레트·비율 조작", st['ink'] == 'Lagoon' and st['ratio'] == '1:1' and st['canvas'] == {'w': 1080, 'h': 1080}, (st['ink'], st['ratio']))
        c_m = page.evaluate(CONTRAST_JS)
        check("M06 모바일 대비 위반 0", not c_m, c_m[:4])
        check("M07 모바일 콘솔 에러 0", not m_errors, m_errors[:3])
        # 320px 모바일에서 하단 탭·헤더 넘침
        page.set_viewport_size({"width": 320, "height": 640}); page.wait_for_timeout(150)
        ov320 = overflow(page)
        header_ov = page.evaluate("() => { const h = document.querySelector('.appbar-in'); return h.scrollWidth - h.clientWidth; }")
        mini320 = page.evaluate(MINI_JS)
        check("M08 320px 넘침 0·헤더 넘침 0·터치 44", ov320 == 0 and header_ov == 0 and not mini320, (ov320, header_ov, mini320[:4]))
        page.screenshot(path=str(TESTDIR / "mobile-320-studio.png"))
        ctx.close(); b.close()
finally:
    srv.terminate()

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
(TESTDIR / "local-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
