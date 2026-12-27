#!/usr/bin/env python3
"""사업 냉정 검증 스튜디오 — 소개 페이지용 실제 스크린샷 촬영 (로컬)"""
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = '/workspace/projects'
PORT = 8793
BASE = f'http://127.0.0.1:{PORT}/launch-viability-lab/'
OUT = Path('/workspace/projects/launch-viability-lab/assets/intro')
OUT.mkdir(parents=True, exist_ok=True)
env = dict(os.environ); env['FONTCONFIG_FILE'] = os.path.expanduser('~/.config/fontconfig/fonts.conf')
env['LD_LIBRARY_PATH'] = '/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:' + env.get('LD_LIBRARY_PATH', '')

def card_of(pg, inner_sel):
    return pg.locator(inner_sel).locator('xpath=ancestor::section[contains(concat(" ", normalize-space(@class), " "), " card ")][1]')

def add_clean_css(pg):
    pg.evaluate("""() => { if (document.getElementById('shotCleanup')) return; const st = document.createElement('style'); st.id='shotCleanup'; st.textContent = 'html.shot-clean .appbar, html.shot-clean .tabbar, html.shot-clean .foot, html.shot-clean .toast { display: none !important; }'; document.head.appendChild(st); }""")

def clean(pg, on=True):
    pg.evaluate("(on) => document.documentElement.classList.toggle('shot-clean', on)", on)

def tab(pg, name):
    pg.evaluate("(n) => document.querySelector('[data-tab=\"' + n + '\"]').click()", name)

def set_range(pg, sel, val):
    pg.evaluate("""([sel, val]) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); }""", [sel, str(val)])

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        # ── Desktop 1440 ──
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', device_scale_factor=1)
        pg = ctx.new_page()
        pg.goto(BASE, wait_until='networkidle'); pg.wait_for_timeout(600)
        pg.evaluate("() => localStorage.removeItem('launch-viability-lab.v1')")
        pg.reload(wait_until='networkidle'); pg.wait_for_timeout(600)
        add_clean_css(pg)
        pg.screenshot(path=str(OUT / 'shot-hero-1440.png'))
        clean(pg, True)
        # full score page (clean: sticky bars removed)
        pg.screenshot(path=str(OUT / 'shot-score-full-1440.png'), full_page=True)
        card_of(pg, '#verdictHero').screenshot(path=str(OUT / 'shot-verdict-1440.png'))
        card_of(pg, '#panelPct').screenshot(path=str(OUT / 'shot-panel-1440.png'))
        card_of(pg, '#t-dims').screenshot(path=str(OUT / 'shot-dims-1440.png'))
        # study preset (founder real record)
        pg.click('[data-preset="study"]'); pg.wait_for_timeout(400)
        card_of(pg, '#verdictHero').screenshot(path=str(OUT / 'shot-study-verdict-1440.png'))
        # bio preset → red flag override
        pg.click('[data-preset="bio"]'); pg.wait_for_timeout(400)
        card_of(pg, '#verdictHero').screenshot(path=str(OUT / 'shot-flag-verdict-1440.png'))
        # panel edit example (study 25% → custom 10%)
        pg.click('[data-preset="study"]'); pg.wait_for_timeout(300)
        pg.fill('#panelPctInput', '10'); pg.wait_for_timeout(300)
        card_of(pg, '#panelPct').screenshot(path=str(OUT / 'shot-panel-edit-1440.png'))
        # finance tab (mold)
        pg.click('[data-preset="mold"]'); pg.wait_for_timeout(300)
        clean(pg, False)
        tab(pg, 'finance'); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / 'shot-finance-1440.png'))
        clean(pg, True)
        # finance negative example
        pg.fill('#finPrice', '100000'); pg.fill('#finUnitCost', '120000'); pg.wait_for_timeout(300)
        card_of(pg, '#finContrib').screenshot(path=str(OUT / 'shot-finance-warn-1440.png'))
        tab(pg, 'score'); pg.wait_for_timeout(200)
        pg.click('[data-preset="mold"]'); pg.wait_for_timeout(300)
        # canvas tab
        tab(pg, 'canvas'); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / 'shot-canvas-1440.png'), full_page=True)
        pg.locator('#lcProblem').locator('xpath=ancestor::section[contains(@class,"card")][1]').screenshot(path=str(OUT / 'shot-lean-1440.png'))
        pg.locator('#expAssumption').locator('xpath=ancestor::section[contains(@class,"card")][1]').screenshot(path=str(OUT / 'shot-exp-1440.png'))
        # checklist + report
        pg.locator('#expChecklist').locator('xpath=ancestor::section[contains(@class,"card")][1]').screenshot(path=str(OUT / 'shot-checklist-1440.png'))
        # guide tab
        tab(pg, 'guide'); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / 'shot-guide-1440.png'), full_page=True)
        # ranking board: save 4 ideas & compare
        tab(pg, 'score'); pg.wait_for_timeout(200)
        for key in ['mold', 'study', 'flower', 'validator']:
            pg.click(f'[data-preset="{key}"]'); pg.wait_for_timeout(200)
            pg.click('#saveIdeaBtn'); pg.wait_for_timeout(250)
        pg.click('#rankList .rank-item [data-action="compare"] >> nth=1'); pg.wait_for_timeout(300)
        card_of(pg, '#t-rank').screenshot(path=str(OUT / 'shot-ranking-1440.png'))
        card_of(pg, '#verdictHero').screenshot(path=str(OUT / 'shot-compare-verdict-1440.png'))
        ctx.close()

        # ── Mobile 390 ──
        mctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = mctx.new_page()
        mp.goto(BASE, wait_until='networkidle'); mp.wait_for_timeout(500)
        mp.evaluate("() => localStorage.removeItem('launch-viability-lab.v1')")
        mp.reload(wait_until='networkidle'); mp.wait_for_timeout(600)
        add_clean_css(mp)
        mp.screenshot(path=str(OUT / 'shot-mobile-score-390.png'))
        clean(mp, True)
        card_of(mp, '#verdictHero').screenshot(path=str(OUT / 'shot-mobile-verdict-390.png'))
        card_of(mp, '#panelPct').screenshot(path=str(OUT / 'shot-mobile-panel-390.png'))
        mp.evaluate("() => document.querySelector('.tabbar [data-tab=\"finance\"]').click()"); mp.wait_for_timeout(400)
        card_of(mp, '#finContrib').screenshot(path=str(OUT / 'shot-mobile-finance-390.png'))
        mp.evaluate("() => document.querySelector('.tabbar [data-tab=\"canvas\"]').click()"); mp.wait_for_timeout(400)
        card_of(mp, '#lcProblem').screenshot(path=str(OUT / 'shot-mobile-lean-390.png'))
        card_of(mp, '#expAssumption').screenshot(path=str(OUT / 'shot-mobile-exp-390.png'))
        mp.evaluate("() => document.querySelector('.tabbar [data-tab=\"guide\"]').click()"); mp.wait_for_timeout(400)
        clean(mp, False)
        mp.evaluate("() => document.querySelector('.tabbar [data-tab=\"guide\"]').click()"); mp.wait_for_timeout(300)
        mp.screenshot(path=str(OUT / 'shot-mobile-guide-390.png'))
        mctx.close()
        b.close()
finally:
    srv.terminate()

for f in sorted(OUT.iterdir()):
    print(f.name, f.stat().st_size)
