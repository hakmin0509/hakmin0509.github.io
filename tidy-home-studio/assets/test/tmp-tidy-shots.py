#!/usr/bin/env python3
"""집안 정리·수납 체크 스튜디오 — 소개 페이지용 스크린샷 촬영 (assets/intro)"""
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects")
PROJ = ROOT / "tidy-home-studio"
OUT = PROJ / "assets" / "intro"
OUT.mkdir(parents=True, exist_ok=True)
PORT = 8863
BASE = f"http://127.0.0.1:{PORT}/tidy-home-studio/"

SEED_JS = r"""
() => {
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const rel = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
  const items = JSON.parse(localStorage.getItem('tidy.items.v1'));
  const byZone = {};
  items.forEach(it => { (byZone[it.zone] = byZone[it.zone] || []).push(it); });
  const up = { living: 4, kitchen: 3, bath: 5, bedroom: 2, balcony: 1, entry: 3 };
  Object.keys(up).forEach(z => {
    for (let i = 0; i < up[z]; i++) items[byZone[z][i].id] = items[byZone[z][i].id] || byZone[z][i];
  });
  // up-to-date: last = today - floor(cycle/2)
  let doneIdx = -1;
  items.forEach(it => {
    const list = byZone[it.zone]; const i = list.indexOf(it);
    if (i < up[it.zone]) it.last = rel(-Math.floor(it.cycle / 2));
  });
  // 주방 한 항목은 밀린 일 (3일 밀림)
  const kOver = byZone.kitchen[3]; kOver.last = rel(-(kOver.cycle + 3));
  // 욕실 마지막 항목은 오늘 완료
  const bDone = byZone.bath[4]; bDone.last = rel(0);
  localStorage.setItem('tidy.items.v1', JSON.stringify(items));
  const now = new Date().toISOString();
  const reviews = [
    { id: 'r1', name: '안 입는 코트', used: true, dup: true, bad: false, verdict: 'share', at: now, recheck: null },
    { id: 'r2', name: '고장난 토스터', used: true, dup: true, bad: true, verdict: 'discard', at: now, recheck: null },
    { id: 'r3', name: '여분 텀블러', used: false, dup: true, bad: false, verdict: 'share', at: now, recheck: null },
    { id: 'r4', name: '계절 이불', used: true, dup: false, bad: false, verdict: 'keep', at: now, recheck: null }
  ];
  localStorage.setItem('tidy.reviews.v1', JSON.stringify(reviews));
  const sNow = new Date().toISOString();
  localStorage.setItem('tidy.sessions.v1', JSON.stringify([
    { at: sNow, minutes: 15, preset: 15, mission: '주방 조리대 위 물건 전부 제자리로 돌려놓기', auto: true },
    { at: sNow, minutes: 5, preset: 5, mission: '현관 신발 3켤레만 정리하기', auto: false }
  ]));
}
"""

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        # ── 데스크톱 1440 ──
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        page = ctx.new_page(); page.set_default_timeout(20000)
        page.goto(BASE, wait_until="networkidle")
        page.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
        page.reload(wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        page.evaluate(SEED_JS)
        page.reload(wait_until="networkidle")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        page.wait_for_timeout(500)
        page.screenshot(path=str(OUT / "shot-hero-1440.png"))
        page.evaluate("() => { const el = document.getElementById('h-list'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 84); }")
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / "shot-check-1440.png"))
        print("check shot; gauges:", page.evaluate("() => Array.from(document.querySelectorAll('#zoneGauges .zg-pct')).map(x => x.textContent)"))

        # 비우기 탭: 15분 타이머 일시정지 + 판정 카드(보류 박스)
        page.evaluate("() => window.scrollTo(0, 0)")
        page.click("#tab-declutter"); page.wait_for_timeout(250)
        page.click('.time-preset[data-min="15"]'); page.wait_for_timeout(150)
        page.click("#timerStart"); page.wait_for_timeout(1600); page.click("#timerStart"); page.wait_for_timeout(200)
        page.fill("#judgeName", "오래된 카메라")
        page.click('.q-btn[data-q="0"][data-v="no"]'); page.click('.q-btn[data-q="1"][data-v="no"]'); page.click('.q-btn[data-q="2"][data-v="no"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(300)
        page.wait_for_function("() => !document.getElementById('toast').classList.contains('is-on')", timeout=8000)
        page.wait_for_timeout(350)
        panel_box = page.evaluate("() => { const r = document.getElementById('panel-declutter').getBoundingClientRect(); return { y: r.top + window.scrollY, h: r.height }; }")
        print("declutter panel box", panel_box)
        page.evaluate("() => { const el = document.getElementById('h-judge'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); }")
        page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / "shot-declutter-1440.png"))
        page.evaluate("() => window.scrollTo(0, 0)"); page.wait_for_timeout(200)
        page.screenshot(path=str(OUT / "shot-declutter-top-1440.png"))

        # 수납 찾기: 검색 '여권'
        page.click("#tab-storage"); page.wait_for_timeout(250)
        page.fill("#storageSearch", "여권"); page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / "shot-storage-1440.png"))
        page.fill("#storageSearch", "여"); page.wait_for_timeout(300)
        page.screenshot(path=str(OUT / "shot-storage-search-1440.png"))

        # 가이드
        page.click("#tab-guide"); page.wait_for_timeout(250)
        page.screenshot(path=str(OUT / "shot-guide-1440.png"))
        page.evaluate("() => { const el = document.getElementById('g-papers'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); }")
        page.wait_for_timeout(250)
        page.screenshot(path=str(OUT / "shot-guide-papers-1440.png"))
        ctx.close()

        # ── 모바일 390×844 (dsf 2 → 780×1688) ──
        ctxm = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR", device_scale_factor=2)
        pm = ctxm.new_page(); pm.set_default_timeout(20000)
        pm.goto(BASE, wait_until="networkidle")
        pm.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
        pm.reload(wait_until="networkidle")
        pm.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        pm.evaluate(SEED_JS)
        pm.reload(wait_until="networkidle")
        pm.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        pm.wait_for_timeout(400)
        pm.screenshot(path=str(OUT / "shot-mobile-check-390.png"))
        pm.evaluate("() => { const el = document.getElementById('h-list'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); }")
        pm.wait_for_timeout(300)
        pm.screenshot(path=str(OUT / "shot-mobile-check-list-390.png"))
        pm.evaluate("() => window.scrollTo(0, 0)")
        pm.click("#tabm-declutter"); pm.wait_for_timeout(250)
        pm.click('.time-preset[data-min="15"]'); pm.wait_for_timeout(120)
        pm.click("#timerStart"); pm.wait_for_timeout(1400); pm.click("#timerStart"); pm.wait_for_timeout(200)
        pm.fill("#judgeName", "오래된 카메라")
        pm.click('.q-btn[data-q="0"][data-v="no"]'); pm.click('.q-btn[data-q="1"][data-v="no"]'); pm.click('.q-btn[data-q="2"][data-v="no"]')
        pm.click("#judgeSubmit"); pm.wait_for_timeout(300)
        pm.wait_for_function("() => !document.getElementById('toast').classList.contains('is-on')", timeout=8000)
        pm.wait_for_timeout(350)
        pm.screenshot(path=str(OUT / "shot-mobile-declutter-390.png"))
        pm.evaluate("() => { const el = document.getElementById('verdictCard'); window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70); }")
        pm.wait_for_timeout(300)
        pm.screenshot(path=str(OUT / "shot-mobile-verdict-390.png"))
        pm.evaluate("() => window.scrollTo(0, 0)")
        pm.click("#tabm-storage"); pm.wait_for_timeout(250)
        pm.fill("#storageSearch", "여"); pm.wait_for_timeout(300)
        pm.screenshot(path=str(OUT / "shot-mobile-storage-390.png"))
        pm.fill("#storageSearch", ""); pm.wait_for_timeout(250)
        pm.screenshot(path=str(OUT / "shot-mobile-storage-all-390.png"))
        ctxm.close()
        b.close()
finally:
    srv.terminate()
for f in sorted(OUT.glob("*.png")):
    print(f.name, f.stat().st_size)
