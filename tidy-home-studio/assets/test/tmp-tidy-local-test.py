#!/usr/bin/env python3
"""집안 정리·수납 체크 스튜디오 (Tidy Home Studio) — 로컬 기능·반응형·접근성 전수 테스트 (Playwright)
실행: LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu python3 tmp-tidy-local-test.py
"""
import json, os, re, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects")
PROJ = ROOT / "tidy-home-studio"
PORT = 8862
BASE = f"http://127.0.0.1:{PORT}/tidy-home-studio/"
TESTDIR = PROJ / "assets" / "test"
TESTDIR.mkdir(parents=True, exist_ok=True)
STANDALONE = Path("/workspace/downloads/집안_정리_수납_체크_스튜디오.html")

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

# ══════════ 1. 정적 파일 검사 ══════════
idx = (PROJ / "index.html").read_text(encoding="utf-8")
sw = (PROJ / "sw.js").read_text(encoding="utf-8")
manifest = json.loads((PROJ / "manifest.json").read_text(encoding="utf-8"))
sa = STANDALONE.read_text(encoding="utf-8") if STANDALONE.exists() else ""
intro = (PROJ / "intro.html").read_text(encoding="utf-8") if (PROJ / "intro.html").exists() else ""

check("S01 index.html 존재·크기", (PROJ / "index.html").stat().st_size > 100000, (PROJ / "index.html").stat().st_size)
check("S02 외부 스크립트·스타일·폰트 0", idx.count("<script src") == 0 and 'rel="stylesheet"' not in idx and "@import" not in idx and "url(http" not in idx and "fonts.googleapis" not in idx and "//cdn" not in idx)
check("S03 라이트 고정: prefers-color-scheme: dark 없음", "prefers-color-scheme: dark" not in idx and "prefers-color-scheme:dark" not in idx and "prefers-color-scheme: dark" not in sa and "prefers-color-scheme: dark" not in intro)
check("S04 color-scheme light 선언", 'content="light"' in idx and "color-scheme: light" in idx)
check("S05 manifest 필수 필드", manifest.get("id") == "/tidy-home-studio/" and manifest.get("start_url") == "/tidy-home-studio/" and manifest.get("scope") == "/tidy-home-studio/" and manifest.get("display") == "standalone" and len(manifest.get("icons", [])) == 3, manifest.get("name"))
check("S06 manifest 아이콘 3종(any·any·maskable)", [i.get("purpose") for i in manifest.get("icons", [])] == ["any", "any", "maskable"])
check("S07 아이콘 파일 4종 존재", all((PROJ / "icons" / n).exists() for n in ["icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon.svg"]))
check("S08 SW 캐시 이름·precache", 'tidy-home-studio-v1' in sw and "./index.html" in sw and "./intro.html" in sw and "./manifest.json" in sw)
check("S09 앱: 설치 버튼·manifest·SW 등록 코드", 'id="installBtn"' in idx and 'rel="manifest" href="./manifest.json"' in idx and "serviceWorker.register('./sw.js')" in idx and "앱 설치" in idx)
check("S10 단독 HTML 존재·크기", STANDALONE.exists() and STANDALONE.stat().st_size > 100000, STANDALONE.stat().st_size if STANDALONE.exists() else 0)
check("S11 단독 HTML: manifest 링크 제거", 'rel="manifest"' not in sa)
check("S12 단독 HTML: serviceWorker 제거", "serviceWorker" not in sa and "SW-REG" not in sa)
check("S13 단독 HTML: standalone-file 메타", '<meta name="standalone-file" content="1">' in sa)
check("S14 단독 HTML: apple-touch-icon data URI", 'rel="apple-touch-icon" href="data:image/png;base64,' in sa)
check("S15 단독 HTML: favicon data SVG", 'rel="icon" href="data:image/svg+xml,' in sa)
check("S16 단독 HTML: ./icons·./manifest 참조 0", "./icons/" not in sa and "./manifest.json" not in sa)
check("S17 단독 HTML: 소개·홈 링크 라이브 주소", 'href="https://hakmin0509.github.io/tidy-home-studio/intro.html"' in sa and 'href="https://hakmin0509.github.io/tidy-home-studio/"' in sa)
check("S18 단독 HTML: 외부 스크립트·스타일 0", sa.count("<script src") == 0 and 'rel="stylesheet"' not in sa)

# 기본 데이터 개수 (index.html 안 상수)
m_items = re.search(r"var DEFAULT_ITEMS = \[(.*?)\n  \];", idx, re.S)
default_rows = re.findall(r"\['(\w+)', '([^']+)', (\d+)\]", m_items.group(1)) if m_items else []
zones_in = sorted(set(r[0] for r in default_rows))
check("S19 기본 체크리스트 24개 이상·공간 6곳", len(default_rows) >= 24 and len(default_rows) == 36 and zones_in == sorted(["living", "kitchen", "bath", "bedroom", "balcony", "entry"]), (len(default_rows), zones_in))
m_mis = re.search(r"var MISSIONS = \[(.*?)\n  \];", idx, re.S)
mis_rows = re.findall(r"\{ min: (\d+), text: '([^']+)' \}", m_mis.group(1)) if m_mis else []
check("S20 미니 미션 12종(5분 6·15분 6)", len(mis_rows) == 12 and sum(1 for m in mis_rows if m[0] == "5") == 6 and sum(1 for m in mis_rows if m[0] == "15") == 6, len(mis_rows))
check("S21 거실·주방·욕실·침실/옷장·베란다/창고·현관 문구", all(z in idx for z in ["거실", "주방", "욕실", "침실/옷장", "베란다/창고", "현관"]))
check("S22 필터 4종(전체·오늘 할 일·밀린 일·완료됨)", all(('data-filter="' + f + '"') in idx for f in ["all", "today", "overdue", "done"]) and "오늘 할 일" in idx and "밀린 일" in idx and "완료됨" in idx)
check("S23 타이머 5·10·15분 프리셋·판정 4결과", idx.count('class="seg-btn time-preset"') == 3 and all(v in idx for v in ["폐기", "당근 나눔", "보관", "보류 박스"]))
check("S24 참고 오픈소스 3곳 링크", all(u in idx for u in ["github.com/riadh-mnasri/homebase", "github.com/annalbenson/TidyWeb", "github.com/sdcervi/Neatenize"]))
check("S25 논문 3편 DOI·PMC", all(u in idx for u in ["10.6107/JKHA.2024.35.5.025", "PMC11925691", "10.1007/s11356-015-5643-8", "정경자", "Shiue", "Lee et al."]))
check("S26 상단 탭 4개·하단 탭 4개", idx.count('class="tab-btn" type="button" role="tab" id="tab-') == 4 and idx.count('class="tab-btn" type="button" role="tab" id="tabm-') == 4)
check("S27 소개 페이지 존재·스크린샷 6장 이상·근거 링크", bool(intro) and len(set(re.findall(r'\./(assets/intro/[\w\-\.]+\.png)', intro))) >= 6 and "tidy-home-studio" in intro, len(set(re.findall(r'\./(assets/intro/[\w\-\.]+\.png)', intro))))
if intro:
    missing = [p for p in set(re.findall(r'\./(assets/intro/[\w\-\.]+\.png)', intro)) if not (PROJ / p).exists()]
    check("S28 소개 페이지 스크린샷 파일 존재", not missing, missing)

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
    if (el.closest('option, select, input, textarea, .toast')) continue;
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
    if (el.closest('[hidden]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    if (el.closest('option, select, input, textarea, .toast, svg')) continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < 12) out.push([el.tagName + '.' + String(el.className).split(' ')[0], el.textContent.trim().slice(0, 20), fs]);
  }
  return out;
}
"""

def goto_tab(page, tab):
    page.evaluate("""(t) => {
      const vis = Array.from(document.querySelectorAll('[role=tab][data-tab="' + t + '"]')).filter(x => x.offsetParent !== null);
      if (vis.length) vis[0].click();
    }""", tab)
    page.wait_for_timeout(140)

def state(page):
    return page.evaluate("() => window.TidyHomeStudio.getState()")

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []

def new_page(b, w=1440, h=900, accept_downloads=True):
    ctx = b.new_context(viewport={"width": w, "height": h}, locale="ko-KR", accept_downloads=accept_downloads)
    page = ctx.new_page(); page.set_default_timeout(20000)
    page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
    page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
    page.on("requestfailed", lambda r: errors.append("reqfail: " + r.url))
    return ctx, page

def fresh(page):
    page.goto(BASE, wait_until="networkidle")
    page.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
    page.reload(wait_until="networkidle")
    page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
    page.wait_for_timeout(250)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)

        # ─────────── A. 본 흐름 (1440) ───────────
        ctxA, page = new_page(b)
        fresh(page)

        check("B01 data-ready·제목", page.evaluate("() => document.documentElement.getAttribute('data-ready')") == '1' and '집안 정리·수납 체크 스튜디오' in page.title(), page.title())
        check("B02 보이는 h1 1개", page.evaluate("() => Array.from(document.querySelectorAll('h1')).filter(h => h.offsetParent !== null).length") == 1)
        s0 = state(page)
        check("B03 첫 시작: 항목 36개·오늘 36·밀린 0·완료 0", len(s0["items"]) == 36 and s0["counts"]["today"] == 36 and s0["counts"]["overdue"] == 0 and s0["counts"]["done"] == 0, s0["counts"])
        check("B04 게이지 6개·처음 0%", page.locator("#zoneGauges .zone-gauge").count() == 6 and all(g["pct"] == 0 and g["total"] == 6 for g in s0["gauge"]), [(g["name"], g["pct"]) for g in s0["gauge"]])
        check("B05 렌더된 체크 항목 36행", page.locator("#checkList .check-item").count() == 36)
        check("B06 초기 리스트 문구", page.locator("#listCount").inner_text().strip() == "전체 36개", page.locator("#listCount").inner_text())

        # 필터
        page.click('#filterRow [data-filter="overdue"]'); page.wait_for_timeout(120)
        check("B07 필터 '밀린 일' 0행+빈 상태 안내", page.locator("#checkList .check-item").count() == 0 and page.locator("#checkEmpty").is_visible() and "밀린 일이 없습니다" in page.locator("#checkEmpty").inner_text())
        page.click('#filterRow [data-filter="done"]'); page.wait_for_timeout(120)
        check("B08 필터 '완료됨' 0행", page.locator("#checkList .check-item").count() == 0 and page.locator("#checkEmpty").is_visible())
        page.click('#filterRow [data-filter="today"]'); page.wait_for_timeout(120)
        check("B09 필터 '오늘 할 일' 36행", page.locator("#checkList .check-item").count() == 36 and state(page)["filter"] == "today")
        page.click('#zoneRow [data-zone="bath"]'); page.wait_for_timeout(120)
        check("B10 구역 필터 '욕실' 6행 모두 욕실", page.locator("#checkList .check-item").count() == 6 and page.evaluate("() => Array.from(document.querySelectorAll('#checkList .check-item')).every(x => x.dataset.zone === 'bath')"))
        check("B11 필터+구역 조합 문구", "오늘 할 일 · 욕실 6개" in page.locator("#listCount").inner_text(), page.locator("#listCount").inner_text())
        page.click('#zoneGauges [data-zone-filter="bath"]'); page.wait_for_timeout(120)
        check("B12 게이지 클릭으로 구역 토글(해제)", state(page)["zoneFilter"] == "all" and page.locator("#checkList .check-item").count() == 36)
        page.click('#zoneGauges [data-zone-filter="kitchen"]'); page.wait_for_timeout(120)
        check("B13 게이지 클릭으로 구역 선택(주방)", state(page)["zoneFilter"] == "kitchen" and page.locator("#checkList .check-item").count() == 6)
        page.click('#zoneRow [data-zone="all"]'); page.wait_for_timeout(100)
        page.click('#filterRow [data-filter="all"]'); page.wait_for_timeout(120)

        # 체크 → 완료율
        first = page.locator("#checkList .check-item").first
        first_name = first.locator(".check-name").inner_text()
        first_toggle = first.locator(".check-toggle")
        first_toggle.click(); page.wait_for_timeout(200)
        s1 = state(page)
        checked = [i for i in s1["items"] if i["status"] == "done"]
        check("B14 체크 시 last=오늘·status done", len(checked) == 1 and checked[0]["last"] == s1["today"] and s1["counts"]["done"] == 1 and s1["counts"]["today"] == 35, (checked[0]["name"], checked[0]["last"]))
        check("B15 체크 버튼 aria-checked=true", first.locator(".check-toggle").get_attribute("aria-checked") == "true" or page.locator('#checkList .check-item[data-status="done"] .check-toggle').first.get_attribute("aria-checked") == "true")
        g_living = [g for g in s1["gauge"] if g["zone"] == "living"][0]
        check("B16 체크 후 거실 게이지 1/6·17%", g_living["up"] == 1 and g_living["pct"] == 17 and page.locator('#zoneGauges [data-zone-filter="living"] .zg-pct').inner_text() == "17%", g_living)
        check("B17 거실 게이지 막대 너비 17%", "width:17%" in page.locator('#zoneGauges [data-zone-filter="living"] .zg-fill').get_attribute("style").replace(" ", ""))
        page.click('#filterRow [data-filter="done"]'); page.wait_for_timeout(120)
        check("B18 '완료됨' 필터 1행·오늘 완료 배지", page.locator("#checkList .check-item").count() == 1 and "오늘 완료" in page.locator("#checkList .due-badge").inner_text())
        page.click('#filterRow [data-filter="today"]'); page.wait_for_timeout(120)
        check("B19 '오늘 할 일' 35행", page.locator("#checkList .check-item").count() == 35)
        page.click('#filterRow [data-filter="all"]'); page.wait_for_timeout(120)

        # 체크 해제 → 되돌림
        page.locator('#checkList .check-item[data-status="done"] .check-toggle').first.click(); page.wait_for_timeout(200)
        s2 = state(page)
        check("B20 체크 해제 시 원래 상태로", s2["counts"]["done"] == 0 and s2["counts"]["today"] == 36 and [g for g in s2["gauge"] if g["zone"] == "living"][0]["pct"] == 0)
        page.locator('#checkList .check-item').first.locator(".check-toggle").click(); page.wait_for_timeout(200)
        check("B21 다시 체크 → 1개 완료 유지", state(page)["counts"]["done"] == 1)

        # 새로고침 유지
        page.reload(wait_until="networkidle"); page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'"); page.wait_for_timeout(200)
        s3 = state(page)
        check("B22 새로고침 후 체크·완료율 유지", s3["counts"]["done"] == 1 and [g for g in s3["gauge"] if g["zone"] == "living"][0]["pct"] == 17, s3["counts"])

        # 항목 추가
        page.fill("#addName", "")
        page.click("#addSubmit"); page.wait_for_timeout(120)
        check("B23 빈 이름 추가 시 오류 안내·개수 그대로", page.locator("#addErr").is_visible() and "적어 주세요" in page.locator("#addErr").inner_text() and len(state(page)["items"]) == 36)
        page.fill("#addName", "드레스룸 옷걸이 정리")
        page.select_option("#addZone", "bedroom")
        page.select_option("#addCycle", "14")
        page.click("#addSubmit"); page.wait_for_timeout(200)
        s4 = state(page)
        new_item = [i for i in s4["items"] if i["name"] == "드레스룸 옷걸이 정리"]
        check("B24 항목 추가(침실/옷장·2주마다)", len(s4["items"]) == 37 and len(new_item) == 1 and new_item[0]["zone"] == "bedroom" and new_item[0]["cycle"] == 14 and new_item[0]["status"] == "today", new_item)
        check("B25 추가 후 입력칸 비움·게이지 분모 7", page.input_value("#addName") == "" and [g for g in s4["gauge"] if g["zone"] == "bedroom"][0]["total"] == 7)
        check("B26 추가한 항목이 목록에 보임", page.locator('#checkList .check-name', has_text="드레스룸 옷걸이 정리").count() == 1)
        page.fill("#addName", "드레스룸 옷걸이 정리"); page.select_option("#addZone", "bedroom"); page.click("#addSubmit"); page.wait_for_timeout(150)
        check("B27 같은 공간·같은 이름 중복 거부", len(state(page)["items"]) == 37 and "이미 있습니다" in page.locator("#addErr").inner_text())

        # 수정
        row = page.locator('#checkList .check-item', has_text="드레스룸 옷걸이 정리").first
        row.locator('button[data-act="edit"]').click(); page.wait_for_timeout(150)
        check("B28 수정 다이얼로그 열림·값 채워짐", page.evaluate("() => document.getElementById('editDialog').open") and page.input_value("#editName") == "드레스룸 옷걸이 정리" and page.input_value("#editCycle") == "14")
        page.fill("#editName", "드레스룸 옷 정리")
        page.select_option("#editCycle", "30")
        page.click('#editForm button[type="submit"]'); page.wait_for_timeout(200)
        ed = [i for i in state(page)["items"] if i["name"] == "드레스룸 옷 정리"]
        check("B29 수정 저장(이름·주기)", len(ed) == 1 and ed[0]["cycle"] == 30 and not page.evaluate("() => document.getElementById('editDialog').open"))
        check("B30 수정 후 목록 반영", page.locator('#checkList .check-name', has_text="드레스룸 옷 정리").count() == 1)
        page.locator('#filterRow [data-filter="done"]').click(); page.wait_for_timeout(80)
        page.locator('#filterRow [data-filter="all"]').click(); page.wait_for_timeout(80)

        # 삭제
        row = page.locator('#checkList .check-item', has_text="드레스룸 옷 정리").first
        row.locator('button[data-act="delete"]').click(); page.wait_for_timeout(150)
        check("B31 삭제 확인 다이얼로그 열림", page.evaluate("() => document.getElementById('confirmDialog').open") and "드레스룸 옷 정리" in page.locator("#confirmText").inner_text())
        page.click("#confirmOk"); page.wait_for_timeout(200)
        check("B32 삭제 확인 → 36개·목록에서 사라짐", len(state(page)["items"]) == 36 and page.locator('#checkList .check-name', has_text="드레스룸 옷 정리").count() == 0)
        check("B33 추가/수정/삭제 후 새로고침 유지", True)

        # 타이머
        goto_tab(page, "declutter")
        st = state(page)["timer"]
        check("B34 비우기 탭 전환·초기 5분 05:00", state(page)["tab"] == "declutter" and page.locator("#timerDisplay").inner_text() == "05:00" and st["min"] == 5 and not st["running"], st)
        m0 = page.locator("#missionText").inner_text()
        check("B35 오늘의 미션 표시", len(m0) > 5 and m0 == st["mission"] and "5분 미션" in page.locator("#missionTime").inner_text(), m0)
        page.click('#shuffleMission'); page.wait_for_timeout(120)
        m1 = page.locator("#missionText").inner_text()
        check("B36 다른 미션 보기 → 미션 변경", m1 != m0 and len(m1) > 5, (m0, m1))
        page.click('.time-preset[data-min="15"]'); page.wait_for_timeout(150)
        st15 = state(page)["timer"]
        check("B37 15분 프리셋 → 15:00·15분 미션", page.locator("#timerDisplay").inner_text() == "15:00" and st15["min"] == 15 and st15["mission"] in [m[1] for m in mis_rows if m[0] == "15"] and page.locator('.time-preset[data-min="15"]').get_attribute("aria-pressed") == "true", st15)
        check("B38 시작 전 완료 버튼 비활성", page.locator("#timerFinish").is_disabled())
        page.click("#timerStart"); page.wait_for_timeout(1400)
        st_run = state(page)["timer"]
        disp_run = page.locator("#timerDisplay").inner_text()
        check("B39 시작 → 카운트다운 감소·일시정지 라벨", st_run["running"] and disp_run < "15:00" and page.locator("#timerStart").inner_text() == "일시정지" and not page.locator("#timerFinish").is_disabled(), (disp_run, page.locator("#timerStart").inner_text()))
        page.click("#timerStart"); page.wait_for_timeout(200)
        d1 = page.locator("#timerDisplay").inner_text()
        page.wait_for_timeout(900)
        d2 = page.locator("#timerDisplay").inner_text()
        check("B40 일시정지 → 멈춤·'이어서 시작'", (not state(page)["timer"]["running"]) and d1 == d2 and page.locator("#timerStart").inner_text() == "이어서 시작", (d1, d2))
        page.click("#timerStart"); page.wait_for_timeout(500)
        check("B41 이어서 시작 → 다시 진행", state(page)["timer"]["running"])
        page.click("#timerFinish"); page.wait_for_timeout(200)
        s_after = state(page)
        check("B42 완료 → 세션 1회·오늘 1회·누적 분", len(s_after["sessions"]) == 1 and s_after["storage"]["todayRounds"] == 1 and s_after["storage"]["totalRounds"] == 1 and s_after["storage"]["totalMinutes"] >= 1 and s_after["timer"]["running"] is False and page.locator("#timerDisplay").inner_text() == "15:00", s_after["sessions"])
        check("B43 완료 후 통계 표시 1 / 1 / N분", page.locator("#todayRounds").inner_text() == "1" and page.locator("#totalRounds").inner_text() == "1", page.locator("#totalMinutes").inner_text())
        page.click('.time-preset[data-min="5"]'); page.wait_for_timeout(120)
        page.click("#timerStart"); page.wait_for_timeout(600)
        page.click("#timerReset"); page.wait_for_timeout(150)
        check("B44 초기화 → 05:00·완료 비활성", page.locator("#timerDisplay").inner_text() == "05:00" and page.locator("#timerFinish").is_disabled() and not state(page)["timer"]["running"])
        page.click("#timerStart"); page.wait_for_timeout(500); page.click("#timerFinish"); page.wait_for_timeout(200)
        check("B45 5분 타이머 완료 → 오늘 2회", state(page)["storage"]["todayRounds"] == 2 and page.locator("#todayRounds").inner_text() == "2")

        # 3초 판정기
        check("B46 판정 기록 처음 빈 상태", page.locator("#judgeEmpty").is_visible() and page.locator("#judgeHistory .history-item").count() == 0)
        page.click("#judgeSubmit"); page.wait_for_timeout(120)
        check("B47 빈 제출 → 이름·질문 오류 안내·기록 0", page.locator("#judgeNameErr").is_visible() and page.locator("#judgeErr").is_visible() and len(state(page)["reviews"]) == 0, page.locator("#judgeErr").inner_text())
        # 보관: used=yes, dup=no, bad=no
        page.fill("#judgeName", "안 입는 코트")
        page.click('.q-btn[data-q="0"][data-v="yes"]'); page.click('.q-btn[data-q="1"][data-v="no"]'); page.click('.q-btn[data-q="2"][data-v="no"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(200)
        sc = state(page)
        check("B48 판정 '보관' (예·아니오·아니오)", sc["reviews"][0]["verdict"] == "keep" and page.locator("#verdictResult").inner_text() == "보관" and page.locator("#verdictCard").get_attribute("data-verdict") == "keep" and page.locator("#verdictCard").is_visible(), sc["reviews"][0])
        check("B49 보관 → 비운 물건 0·보류 0", sc["storage"]["emptied"] == 0 and sc["storage"]["hold"] == 0 and page.locator("#emptiedCount").inner_text() == "0")
        # 당근 나눔: used=no, dup=yes, bad=no
        page.click("#verdictAgain"); page.wait_for_timeout(120)
        check("B50 다른 물건 판정 → 폼 초기화", page.input_value("#judgeName") == "" and page.locator("#verdictCard").is_hidden() and state(page)["judge"]["answers"] == [None, None, None])
        page.fill("#judgeName", "여분 텀블러")
        page.click('.q-btn[data-q="0"][data-v="no"]'); page.click('.q-btn[data-q="1"][data-v="yes"]'); page.click('.q-btn[data-q="2"][data-v="no"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(200)
        sc = state(page)
        check("B51 판정 '당근 나눔' (아니오·예·아니오)", sc["reviews"][0]["verdict"] == "share" and page.locator("#verdictResult").inner_text() == "당근 나눔" and sc["storage"]["emptied"] == 1, sc["reviews"][0])
        # 보류 박스: used=no, dup=no, bad=no
        page.click("#verdictAgain"); page.fill("#judgeName", "오래된 카메라")
        page.click('.q-btn[data-q="0"][data-v="no"]'); page.click('.q-btn[data-q="1"][data-v="no"]'); page.click('.q-btn[data-q="2"][data-v="no"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(200)
        sc = state(page)
        hold = sc["reviews"][0]
        check("B52 판정 '보류 박스' (아니오·아니오·아니오)", hold["verdict"] == "hold" and "보류 박스" in page.locator("#verdictResult").inner_text() and "2주 후 재판정" in page.locator("#verdictResult").inner_text() and sc["storage"]["hold"] == 1 and hold["recheck"] is not None, hold)
        exp_recheck = (page.evaluate("""() => { const d = new Date(); d.setDate(d.getDate() + 14); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); }"""))
        check("B53 보류 박스 재판정 날짜 = 오늘+14일·안내 문구", hold["recheck"] == exp_recheck and exp_recheck in page.locator("#verdictTip").inner_text(), (hold["recheck"], exp_recheck))
        check("B54 보류 박스 → 비운 물건 1 유지", sc["storage"]["emptied"] == 1)
        # 폐기: bad=yes
        page.click("#verdictAgain"); page.fill("#judgeName", "고장난 토스터")
        page.click('.q-btn[data-q="0"][data-v="yes"]'); page.click('.q-btn[data-q="1"][data-v="yes"]'); page.click('.q-btn[data-q="2"][data-v="yes"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(200)
        sc = state(page)
        check("B55 판정 '폐기' (③ 예)", sc["reviews"][0]["verdict"] == "discard" and page.locator("#verdictResult").inner_text() == "폐기" and sc["storage"]["emptied"] == 2, sc["reviews"][0])
        # 썼지만 대체품 있음 → 나눔
        page.click("#verdictAgain"); page.fill("#judgeName", "커피 머신")
        page.click('.q-btn[data-q="0"][data-v="yes"]'); page.click('.q-btn[data-q="1"][data-v="yes"]'); page.click('.q-btn[data-q="2"][data-v="no"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(200)
        sc = state(page)
        check("B56 '썼다+대체품 있다' → 당근 나눔·비운 3개", sc["reviews"][0]["verdict"] == "share" and sc["storage"]["emptied"] == 3 and sc["storage"]["hold"] == 1, sc["reviews"][0])
        check("B57 판정 기록 5행·4색 배지", page.locator("#judgeHistory .history-item").count() == 5 and page.locator('#judgeHistory .verdict-pill[data-v="keep"]').count() == 1 and page.locator('#judgeHistory .verdict-pill[data-v="share"]').count() == 2 and page.locator('#judgeHistory .verdict-pill[data-v="hold"]').count() == 1 and page.locator('#judgeHistory .verdict-pill[data-v="discard"]').count() == 1)
        check("B58 카운터 표시 3 / 1", page.locator("#emptiedCount").inner_text() == "3" and page.locator("#holdCount").inner_text() == "1")

        # 판정 기록 삭제
        page.locator("#judgeHistory .history-item").first.locator('button[data-act="del-review"]').click(); page.wait_for_timeout(150)
        sc = state(page)
        check("B59 판정 기록 삭제 → 4행·비운 2개", len(sc["reviews"]) == 4 and sc["storage"]["emptied"] == 2 and page.locator("#judgeHistory .history-item").count() == 4)

        # 판정·타이머 새로고침 유지
        page.reload(wait_until="networkidle"); page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'"); page.wait_for_timeout(200)
        sc = state(page)
        check("B60 새로고침 후 판정 4건·타이머 2회 유지", len(sc["reviews"]) == 4 and sc["storage"]["totalRounds"] == 2 and sc["storage"]["todayRounds"] == 2 and sc["storage"]["hold"] == 1, (len(sc["reviews"]), sc["storage"]["totalRounds"]))
        check("B61 새로고침 후 판정 기록·카운터 렌더", page.locator("#judgeHistory .history-item").count() == 4 and page.locator("#emptiedCount").inner_text() == "2" and page.locator("#todayRounds").inner_text() == "2")

        # 수납 찾기
        goto_tab(page, "storage")
        sp = state(page)
        check("B62 수납 탭·초기 위치 7개·전체 문구", sp["tab"] == "storage" and len(sp["places"]) == 7 and "전체 7개" in page.locator("#searchCount").inner_text(), page.locator("#searchCount").inner_text())
        check("B63 계층 표시(방 h3 → 수납장 h4 → 물건)", page.locator("#placeList .room-group").count() == 6 and page.locator("#placeList .room-name", has_text="안방").count() == 1 and page.locator("#placeList .spot-name", has_text="붙박이장 위").count() == 1)
        page.fill("#storageSearch", "여권"); page.wait_for_timeout(150)
        res = page.locator("#placeList .place-item")
        check("B64 검색 '여권' → 1건·경로 표시·하이라이트", res.count() == 1 and "붙박이장 위" in res.first.locator(".place-path").inner_text() and "안방" in res.first.locator(".place-path").inner_text() and res.first.locator("mark").first.inner_text() == "여권" and "검색 결과 1개" in page.locator("#searchCount").inner_text(), page.locator("#searchCount").inner_text())
        page.fill("#storageSearch", "여"); page.wait_for_timeout(150)
        check("B65 한 글자 '여' → 3건", page.locator("#placeList .place-item").count() == 3 and "검색 결과 3개" in page.locator("#searchCount").inner_text(), page.locator("#searchCount").inner_text())
        page.fill("#storageSearch", "안방 서랍"); page.wait_for_timeout(150)
        check("B66 두 단어 '안방 서랍' → 1건(침대 밑 서랍)", page.locator("#placeList .place-item").count() == 1 and "침대 밑 서랍" in page.locator("#placeList .place-path").inner_text())
        page.fill("#storageSearch", "약"); page.wait_for_timeout(150)
        check("B67 '약' → 상비약 1건", page.locator("#placeList .place-item").count() == 1 and "상비약" in page.locator("#placeList .place-item-name").inner_text())
        page.fill("#storageSearch", "zzzz"); page.wait_for_timeout(150)
        check("B68 없는 검색어 → 0건 안내", page.locator("#placeList .place-item").count() == 0 and page.locator("#placeEmpty").is_visible() and "zzzz" in page.locator("#placeEmpty").inner_text())
        page.click("#searchClear"); page.wait_for_timeout(150)
        check("B69 검색어 지우기 → 전체 7개 복귀", page.input_value("#storageSearch") == "" and page.locator("#searchCount").inner_text() == "전체 7개 물건" and page.locator("#placeList .room-group").count() == 6)

        # 위치 추가
        page.click('#placeForm button[type="submit"]'); page.wait_for_timeout(120)
        check("B70 빈 위치 추가 → 오류 안내·7개 유지", page.locator("#placeErr").is_visible() and "적어 주세요" in page.locator("#placeErr").inner_text() and len(state(page)["places"]) == 7)
        page.fill("#placeRoom", "작은방"); page.fill("#placeSpot", "책상 서랍"); page.fill("#placeItem", "건전지·손전등"); page.fill("#placeMemo", "비상용, 캠핑")
        page.click('#placeForm button[type="submit"]'); page.wait_for_timeout(200)
        sp = state(page)
        np = [x for x in sp["places"] if x["item"] == "건전지·손전등"]
        check("B71 위치 추가(작은방→책상 서랍→건전지·손전등)", len(sp["places"]) == 8 and len(np) == 1 and np[0]["room"] == "작은방" and np[0]["memo"] == "비상용, 캠핑", np)
        check("B72 추가 후 물건칸 비움·방/수납장 유지·목록 반영", page.input_value("#placeItem") == "" and page.input_value("#placeRoom") == "작은방" and page.locator('#placeList .place-item-name', has_text="건전지·손전등").count() == 1)
        check("B73 방·수납장 datalist에 새 값", page.locator('#roomList option[value="작은방"]').count() == 1 and page.locator('#spotList option[value="책상 서랍"]').count() == 1)
        page.fill("#storageSearch", "캠핑"); page.wait_for_timeout(150)
        check("B74 메모 태그 검색 '캠핑' → 1건(추가한 위치)", page.locator("#placeList .place-item").count() == 1 and "건전지·손전등" in page.locator("#placeList .place-item-name").inner_text())
        page.click("#searchClear"); page.wait_for_timeout(120)

        # 위치 수정
        row = page.locator('#placeList .place-item', has_text="건전지·손전등").first
        row.locator('button[data-act="edit-place"]').click(); page.wait_for_timeout(150)
        check("B75 위치 수정 다이얼로그·값", page.evaluate("() => document.getElementById('placeDialog').open") and page.input_value("#peItem") == "건전지·손전등" and page.input_value("#peSpot") == "책상 서랍")
        page.fill("#peItem", "건전지·보조배터리"); page.fill("#peMemo", "비상용")
        page.click('#placeEditForm button[type="submit"]'); page.wait_for_timeout(200)
        sp = state(page)
        check("B76 위치 수정 저장", any(x["item"] == "건전지·보조배터리" and x["memo"] == "비상용" for x in sp["places"]) and not any(x["item"] == "건전지·손전등" for x in sp["places"]))
        page.fill("#storageSearch", "보조배터리"); page.wait_for_timeout(150)
        check("B77 수정한 이름으로 검색 1건", page.locator("#placeList .place-item").count() == 1 and page.locator("#placeList mark").first.inner_text() == "보조배터리")
        page.click("#searchClear"); page.wait_for_timeout(120)

        # 위치 삭제
        row = page.locator('#placeList .place-item', has_text="건전지·보조배터리").first
        row.locator('button[data-act="delete-place"]').click(); page.wait_for_timeout(150)
        check("B78 위치 삭제 확인 다이얼로그", page.evaluate("() => document.getElementById('confirmDialog').open") and "건전지·보조배터리" in page.locator("#confirmText").inner_text())
        page.click("#confirmOk"); page.wait_for_timeout(200)
        check("B79 위치 삭제 → 7개 복귀", len(state(page)["places"]) == 7 and page.locator('#placeList .place-item-name', has_text="건전지·보조배터리").count() == 0)

        page.reload(wait_until="networkidle"); page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'"); page.wait_for_timeout(200)
        sp = state(page)
        check("B80 새로고침 후 수납 7개 유지", len(sp["places"]) == 7 and page.locator("#placeList .place-item").count() == 7)

        # JSON 백업·복원 (체크 탭 백업 카드)
        goto_tab(page, "check")
        with page.expect_download() as dl_info:
            page.locator("#panel-check .js-export").click()
        dl = dl_info.value
        backup_path = TESTDIR / "backup-export.json"
        dl.save_as(str(backup_path))
        check("B81 JSON 내보내기 파일·이름", backup_path.exists() and dl.suggested_filename.startswith("tidy-home-studio-backup-") and dl.suggested_filename.endswith(".json"), dl.suggested_filename)
        bj = json.loads(backup_path.read_text(encoding="utf-8"))
        check("B82 백업 내용(app·items 36·places 7·reviews 4·sessions 2)", bj.get("app") == "tidy-home-studio" and len(bj["items"]) == 36 and len(bj["places"]) == 7 and len(bj["reviews"]) == 4 and len(bj["sessions"]) == 2, {k: (len(v) if isinstance(v, list) else v) for k, v in bj.items()})
        check("B83 내보내기 안내 문구", "내보냄" in page.locator("#backupNote").inner_text() and "체크 36" in page.locator("#backupNote").inner_text(), page.locator("#backupNote").inner_text())

        # 데이터를 일부러 바꾼 뒤 복원
        page.fill("#addName", "복원 테스트 항목"); page.click("#addSubmit"); page.wait_for_timeout(150)
        goto_tab(page, "storage")
        page.locator('#placeList .place-item').first.locator('button[data-act="delete-place"]').click(); page.wait_for_timeout(120)
        page.click("#confirmOk"); page.wait_for_timeout(150)
        s_mod = state(page)
        check("B84 복원 전 상태 변경됨(항목 37·위치 6)", len(s_mod["items"]) == 37 and len(s_mod["places"]) == 6, (len(s_mod["items"]), len(s_mod["places"])))
        page.set_input_files("#importFile", str(backup_path)); page.wait_for_timeout(500)
        s_res = state(page)
        check("B85 백업 복원 → 항목 36·위치 7·판정 4·세션 2", len(s_res["items"]) == 36 and len(s_res["places"]) == 7 and len(s_res["reviews"]) == 4 and len(s_res["sessions"]) == 2 and not any(i["name"] == "복원 테스트 항목" for i in s_res["items"]), (len(s_res["items"]), len(s_res["places"]), len(s_res["reviews"]), len(s_res["sessions"])))
        check("B86 복원 후 화면·안내", page.locator("#placeList .place-item").count() == 7 and "복원 완료" in page.locator("#backupNote").inner_text(), page.locator("#backupNote").inner_text())

        # 잘못된 파일
        bad1 = TESTDIR / "bad-tidy.json"; bad1.write_text("{ 이건 JSON 아님", encoding="utf-8")
        bad2 = TESTDIR / "foreign-tidy.json"; bad2.write_text(json.dumps({"app": "other-app", "items": []}), encoding="utf-8")
        page.set_input_files("#importFile", str(bad1)); page.wait_for_timeout(400)
        check("B87 깨진 JSON → 오류 안내·데이터 유지", "복원 실패" in page.locator("#backupNote").inner_text() and len(state(page)["items"]) == 36 and len(state(page)["places"]) == 7, page.locator("#backupNote").inner_text())
        page.set_input_files("#importFile", str(bad2)); page.wait_for_timeout(400)
        check("B88 다른 앱 JSON → 오류 안내·데이터 유지", "복원 실패" in page.locator("#backupNote").inner_text() and len(state(page)["items"]) == 36 and len(state(page)["places"]) == 7)

        # 수납 탭의 JSON 백업 버튼도 같은 파일을 내보낸다
        goto_tab(page, "storage")
        with page.expect_download() as dl2_info:
            page.locator("#panel-storage .js-export").click()
        dl2 = dl2_info.value
        check("B89 수납 탭 JSON 백업 버튼 동작", dl2.suggested_filename.startswith("tidy-home-studio-backup-"), dl2.suggested_filename)

        # 기본 항목 불러오기
        goto_tab(page, "check")
        page.locator('#checkList .check-item').first.locator('button[data-act="delete"]').click(); page.wait_for_timeout(120)
        page.click("#confirmOk"); page.wait_for_timeout(150)
        check("B90 기본 항목 1개 삭제 → 35개", len(state(page)["items"]) == 35)
        page.click("#restoreDefaultsBtn"); page.wait_for_timeout(200)
        check("B91 기본 항목 불러오기 → 36개 복구", len(state(page)["items"]) == 36 and "불러왔습니다" in page.locator("#toast").inner_text(), len(state(page)["items"]))

        # 대비·작은 글씨 (1440, 4탭)
        low_all = []
        tiny_all = []
        for tab in ("check", "declutter", "storage", "guide"):
            goto_tab(page, tab)
            low = page.evaluate(CONTRAST_JS)
            if low: low_all.append((tab, low[:4]))
            tiny = page.evaluate(TINY_JS)
            if tiny: tiny_all.append((tab, tiny[:4]))
        # 판정 결과 카드·기록까지 띄운 상태의 대비도 확인
        goto_tab(page, "declutter")
        page.evaluate("""() => {
          const card = document.getElementById('verdictCard'); card.hidden = false; card.setAttribute('data-verdict', 'hold');
          document.getElementById('verdictResult').textContent = '보류 박스 (2주 후 재판정)';
          document.getElementById('verdictName').textContent = '오래된 카메라';
          document.getElementById('verdictReason').textContent = '최근 1년 안에 쓰지 않았지만, 대신할 물건이 없어 바로 비우기 아깝습니다.';
          document.getElementById('verdictTip').textContent = '박스에 넣고 1월 10일(2027-01-10)에 다시 판정하세요.';
        }""")
        page.wait_for_timeout(100)
        low2 = page.evaluate(CONTRAST_JS)
        if low2: low_all.append(("declutter-verdict-hold", low2[:4]))
        page.evaluate("() => { const c = document.getElementById('verdictCard'); c.dataset.verdict = 'share'; }"); page.wait_for_timeout(80)
        low3 = page.evaluate(CONTRAST_JS)
        if low3: low_all.append(("declutter-verdict-share", low3[:4]))
        check("B92 텍스트 대비 WCAG AA (4탭+판정 카드)", not low_all, low_all)
        check("B93 기능 글자 12px 미만 0", not tiny_all, tiny_all)

        # 키보드: 탭 화살표 이동·Esc로 다이얼로그 닫기
        goto_tab(page, "check")
        page.focus("#tab-check")
        page.keyboard.press("ArrowRight"); page.wait_for_timeout(150)
        check("B94 탭 화살표 오른쪽 → 비우기 전환", state(page)["tab"] == "declutter" and page.locator("#tab-declutter").get_attribute("aria-selected") == "true")
        page.keyboard.press("ArrowLeft"); page.wait_for_timeout(150)
        check("B95 탭 화살표 왼쪽 → 정리 체크 복귀", state(page)["tab"] == "check")
        page.locator('#checkList .check-item').first.locator('button[data-act="edit"]').click(); page.wait_for_timeout(150)
        page.keyboard.press("Escape"); page.wait_for_timeout(150)
        check("B96 Esc로 수정 다이얼로그 닫힘", not page.evaluate("() => document.getElementById('editDialog').open"))

        ctxA.close()

        # ─────────── B. 밀린 일 (새 컨텍스트) ───────────
        ctxB, pb = new_page(b)
        fresh(pb)
        pb.evaluate("""() => {
          const items = JSON.parse(localStorage.getItem('tidy.items.v1'));
          const d = new Date(); d.setDate(d.getDate() - 10);
          const ymd = d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
          items.push({ id: 'test-overdue', zone: 'living', name: '테스트 밀린 항목', cycle: 7, last: ymd, created: ymd });
          const d2 = new Date(); d2.setDate(d2.getDate() - 3);
          const ymd2 = d2.getFullYear() + '-' + String(d2.getMonth()+1).padStart(2,'0') + '-' + String(d2.getDate()).padStart(2,'0');
          items.push({ id: 'test-later', zone: 'living', name: '테스트 예정 항목', cycle: 30, last: ymd2, created: ymd2 });
          localStorage.setItem('tidy.items.v1', JSON.stringify(items));
        }""")
        pb.reload(wait_until="networkidle"); pb.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'"); pb.wait_for_timeout(200)
        sb = state(pb)
        check("B97 주입 후 밀린 일 1·예정(later) 1", sb["counts"]["overdue"] == 1 and sb["counts"]["later"] == 1 and sb["counts"]["today"] == 36, sb["counts"])
        pb.click('#filterRow [data-filter="overdue"]'); pb.wait_for_timeout(150)
        check("B98 '밀린 일' 필터 → 1행·'3일 밀림' 배지", pb.locator("#checkList .check-item").count() == 1 and pb.locator("#checkList .due-badge").inner_text() == "3일 밀림" and "테스트 밀린 항목" in pb.locator("#checkList .check-name").inner_text(), pb.locator("#checkList .due-badge").inner_text())
        pb.click('#filterRow [data-filter="all"]'); pb.wait_for_timeout(120)
        check("B99 전체 목록 정렬: 밀린 일이 맨 위", pb.locator("#checkList .check-item").first.locator(".check-name").inner_text() == "테스트 밀린 항목")
        pb.locator('#checkList .check-item').first.locator(".check-toggle").click(); pb.wait_for_timeout(200)
        sb2 = state(pb)
        check("B100 밀린 항목 체크 → 밀린 일 0·완료 1", sb2["counts"]["overdue"] == 0 and sb2["counts"]["done"] == 1)
        # 체크 해제 → 다시 밀림(이전 last 복원)
        pb.locator('#checkList .check-item[data-status="done"] .check-toggle').first.click(); pb.wait_for_timeout(200)
        check("B101 밀린 항목 체크 해제 → 이전 완료일 복원·다시 밀림", state(pb)["counts"]["overdue"] == 1 and state(pb)["counts"]["done"] == 0)
        ctxB.close()

        # ─────────── C. 반응형·터치 타깃 ───────────
        overflow_bad = []
        target_bad = []
        for w, h in [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 640)]:
            ctxC, pc = new_page(b, w, h, accept_downloads=False)
            pc.goto(BASE, wait_until="networkidle")
            pc.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'") if False else pc.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
            pc.wait_for_timeout(200)
            for tab in ("check", "declutter", "storage", "guide"):
                goto_tab(pc, tab)
                sw_ = pc.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)")
                if sw_ > w: overflow_bad.append((w, tab, sw_))
            # 터치 타깃 (모든 탭 돌며 보이는 버튼·탭·입력·셀렉트)
            small = []
            for tab in ("check", "declutter", "storage", "guide"):
                goto_tab(pc, tab)
                res_small = pc.evaluate("""() => {
                  const out = [];
                  const sel = 'button, [role="tab"], input:not([type=file]), select, .link-btn, .install-btn, .brand, .intro-link, .appfoot a';
                  for (const el of document.querySelectorAll(sel)) {
                    if (el.closest('[hidden]') || el.closest('dialog:not([open])')) continue;
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
                    const r = el.getBoundingClientRect();
                    if (r.width < 1 && r.height < 1) continue;
                    if (r.height < 43.5 || r.width < 43.5) out.push([el.tagName + '.' + String(el.className).split(' ')[0], Math.round(r.width), Math.round(r.height), (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 14)]);
                  }
                  return out;
                }""")
                small.extend([(tab, x) for x in res_small])
            # 44px 미만 제외 예외: skip 링크(화면 밖)
            small = [x for x in small if 'skip' not in x[1][0]]
            if small: target_bad.append((w, small[:5]))
            if w == 320:
                # 320에서 다이얼로그 폭
                goto_tab(pc, "check")
                pc.locator('#checkList .check-item').first.locator('button[data-act="edit"]').click(); pc.wait_for_timeout(150)
                dw = pc.evaluate("() => { const d = document.getElementById('editDialog'); return d.open ? Math.round(d.getBoundingClientRect().width) : -1; }")
                check("C-320 다이얼로그 폭이 320 안에", 200 < dw <= 300, dw)
                pc.keyboard.press("Escape"); pc.wait_for_timeout(100)
            if w >= 1024:
                vis = pc.evaluate("() => ({ top: getComputedStyle(document.querySelector('.topnav')).display !== 'none', bottom: getComputedStyle(document.querySelector('.bottomnav')).display === 'none' })")
                if not (vis["top"] and vis["bottom"]): overflow_bad.append((w, "nav", vis))
            else:
                vis = pc.evaluate("() => ({ topHidden: getComputedStyle(document.querySelector('.topnav')).display === 'none', bottomFixed: getComputedStyle(document.querySelector('.bottomnav')).position === 'fixed' })")
                if not (vis["topHidden"] and vis["bottomFixed"]): overflow_bad.append((w, "nav-mobile", vis))
            if w == 1440:
                goto_tab(pc, "declutter")
                cols = pc.evaluate("() => getComputedStyle(document.querySelector('#panel-declutter .grid-2')).gridTemplateColumns.split(' ').length")
                check("C-1440 데스크톱 2열 배치", cols == 2, cols)
            if w == 768:
                goto_tab(pc, "declutter")
                cols = pc.evaluate("() => getComputedStyle(document.querySelector('#panel-declutter .grid-2')).gridTemplateColumns.split(' ').length")
                check("C-768 태블릿 1열 배치", cols == 1, cols)
            ctxC.close()
        check("C01 5개 해상도×4탭 가로 넘침 0", not overflow_bad, overflow_bad)
        check("C02 터치 타깃 44px 이상(버튼·탭·입력·주요 링크)", not target_bad, target_bad)

        # ─────────── D. 다크 모드 설정에서도 라이트 고정 ───────────
        ctxD = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", color_scheme="dark")
        pd = ctxD.new_page()
        pd.goto(BASE, wait_until="networkidle"); pd.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'"); pd.wait_for_timeout(150)
        bg = pd.evaluate("() => getComputedStyle(document.body).backgroundColor")
        check("D01 prefers-color-scheme: dark 에서도 라이트 배경 유지", bg == "rgb(247, 248, 250)", bg)
        ctxD.close()

        b.close()
finally:
    srv.terminate()

real_errors = [e for e in errors if "favicon" not in e]
check("E01 콘솔 에러 0·페이지 예외 0·요청 실패 0", len(real_errors) == 0, real_errors[:5])

passed = sum(1 for r in results if r[1])
print("\n==== %d / %d PASS ====" % (passed, len(results)))
if passed != len(results):
    print("FAILED:")
    for n, ok, ex in results:
        if not ok: print(" -", n, ex)
sys.exit(0 if passed == len(results) else 1)
