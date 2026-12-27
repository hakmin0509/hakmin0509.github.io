#!/usr/bin/env python3
"""세계 주유소 기름값 랩 v2.0 — 소개 페이지용 실제 앱 스크린샷 촬영"""
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path('/workspace/projects')
PORT = 8804
BASE = f'http://127.0.0.1:{PORT}/world-fuel-lab/'
OUT = Path('/workspace/projects/world-fuel-lab/assets/intro')
OUT.mkdir(parents=True, exist_ok=True)

SAMPLE_LOG = [
    {"id": "s1", "date": "2026-12-02", "station": "GS칼텍스 군포점", "liters": 40, "price": 1680, "km": 520},
    {"id": "s2", "date": "2026-11-18", "station": "SK엔크린 당동주유소", "liters": 35.5, "price": 1720, "km": 455},
    {"id": "s3", "date": "2026-11-02", "station": "알뜰주유소", "liters": 38, "price": 1650, "km": 490},
]

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'

def scroll_to(pg, sel, offset=-70):
    pg.evaluate("([s, o]) => { const el = document.querySelector(s); if (!el) return; const y = el.getBoundingClientRect().top + window.scrollY + o; window.scrollTo(0, Math.max(0, y)); }", [sel, offset])
    pg.wait_for_timeout(350)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        pg = ctx.new_page()
        pg.goto(BASE, wait_until='networkidle'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(400)
        pg.evaluate("['world-fuel-lab.log.v1','world-fuel-lab.favs.v1','world-fuel-lab.reports.v1','world-fuel-lab.ads.v1','world-fuel-lab.opinet.v1','world-fuel-lab.cond.v1'].forEach(k => localStorage.removeItem(k))")
        pg.reload(wait_until='networkidle'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(350)

        # 국내 최저가 (기본 탭)
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(200)
        pg.screenshot(path=str(OUT / 'shot-hero-1440.png'))
        scroll_to(pg, '.k-toolbar', -64)
        pg.screenshot(path=str(OUT / 'shot-nearby-filter-1440.png'))
        scroll_to(pg, '#kList .k-card:first-child', -84)
        pg.screenshot(path=str(OUT / 'shot-nearby-1440.png'))
        scroll_to(pg, '#kList .k-sponsor', -230)
        pg.screenshot(path=str(OUT / 'shot-nearby-sponsor-1440.png'))

        # 세계 유가 랭킹
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(120)
        pg.click('#tab-ranking'); pg.wait_for_timeout(300)
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(150)
        scroll_to(pg, '#countryList', -90)
        pg.screenshot(path=str(OUT / 'shot-cards-1440.png'))

        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(150)
        pg.click('#regionChips .chip[data-region="asia"]')
        pg.select_option('#sortSelect', 'price-asc'); pg.wait_for_timeout(200)
        scroll_to(pg, '#countryList', -90)
        pg.screenshot(path=str(OUT / 'shot-filter-1440.png'))
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(150)
        pg.click('#regionChips .chip[data-region="all"]')
        pg.select_option('#sortSelect', 'price-desc'); pg.wait_for_timeout(200)

        pg.click('#viewTableBtn'); pg.wait_for_timeout(200)
        scroll_to(pg, '#countryTableWrap', -90)
        pg.screenshot(path=str(OUT / 'shot-table-1440.png'))
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(120)
        pg.click('#viewCardBtn'); pg.wait_for_timeout(150)

        # 내 차 주유비 (로그 샘플)
        pg.evaluate("(recs) => localStorage.setItem('world-fuel-lab.log.v1', JSON.stringify(recs))", SAMPLE_LOG)
        pg.reload(wait_until='networkidle'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(300)
        pg.click('#tab-mycar'); pg.wait_for_timeout(300)
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(150)
        pg.screenshot(path=str(OUT / 'shot-mycar-1440.png'))
        scroll_to(pg, '#logList', -220)
        pg.screenshot(path=str(OUT / 'shot-log-1440.png'))

        # 세금·원인
        pg.click('#tab-causes'); pg.wait_for_timeout(300)
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(150)
        pg.screenshot(path=str(OUT / 'shot-causes-1440.png'))
        scroll_to(pg, '#simTitle', -80)
        pg.screenshot(path=str(OUT / 'shot-sim-1440.png'))
        scroll_to(pg, '#painTitle', -80)
        pg.screenshot(path=str(OUT / 'shot-pain-1440.png'))

        # 근거·가이드 + 광고 설정
        pg.click('#tab-sources'); pg.wait_for_timeout(300)
        pg.evaluate("window.scrollTo(0,0)"); pg.wait_for_timeout(150)
        pg.screenshot(path=str(OUT / 'shot-sources-1440.png'))
        scroll_to(pg, '#adsSettings', -80)
        pg.screenshot(path=str(OUT / 'shot-ads-1440.png'))
        ctx.close()

        # 모바일 390
        ctx2 = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        m = ctx2.new_page()
        m.goto(BASE, wait_until='networkidle'); m.wait_for_selector('html[data-ready="1"]'); m.wait_for_timeout(400)
        m.evaluate("['world-fuel-lab.log.v1','world-fuel-lab.favs.v1','world-fuel-lab.reports.v1','world-fuel-lab.ads.v1','world-fuel-lab.opinet.v1','world-fuel-lab.cond.v1'].forEach(k => localStorage.removeItem(k))")
        m.reload(wait_until='networkidle'); m.wait_for_selector('html[data-ready="1"]'); m.wait_for_timeout(300)
        m.screenshot(path=str(OUT / 'shot-mobile-nearby-390.png'))
        scroll_to(m, '#kList .k-card:first-child', -70)
        m.screenshot(path=str(OUT / 'shot-mobile-nearby-cards-390.png'))
        m.evaluate("window.scrollTo(0,0)"); m.wait_for_timeout(120)
        m.click('#btab-ranking'); m.wait_for_timeout(250)
        m.evaluate("window.scrollTo(0,0)"); m.wait_for_timeout(120)
        m.screenshot(path=str(OUT / 'shot-mobile-ranking-390.png'))
        scroll_to(m, '#countryList', -60)
        m.screenshot(path=str(OUT / 'shot-mobile-cards-390.png'))
        scroll_to(m, '#countryList .country-card[data-iso="KR"]', -260)
        m.screenshot(path=str(OUT / 'shot-mobile-korea-390.png'))
        m.evaluate("window.scrollTo(0,0)"); m.wait_for_timeout(120)
        m.click('#btab-mycar'); m.wait_for_timeout(250)
        m.screenshot(path=str(OUT / 'shot-mobile-mycar-390.png'))
        m.evaluate("(recs) => localStorage.setItem('world-fuel-lab.log.v1', JSON.stringify(recs))", SAMPLE_LOG)
        m.reload(wait_until='networkidle'); m.wait_for_selector('html[data-ready="1"]'); m.wait_for_timeout(250)
        m.click('#btab-mycar'); m.wait_for_timeout(250)
        scroll_to(m, '#logList', -60)
        m.screenshot(path=str(OUT / 'shot-mobile-log-390.png'))
        m.evaluate("window.scrollTo(0,0)"); m.wait_for_timeout(120)
        m.click('#btab-causes'); m.wait_for_timeout(250)
        m.screenshot(path=str(OUT / 'shot-mobile-causes-390.png'))
        m.evaluate("window.scrollTo(0,0)"); m.wait_for_timeout(120)
        m.click('#btab-sources'); m.wait_for_timeout(250)
        m.screenshot(path=str(OUT / 'shot-mobile-sources-390.png'))
        m.evaluate("localStorage.removeItem('world-fuel-lab.log.v1')")
        ctx2.close(); b.close()
finally:
    srv.terminate()

for f in sorted(OUT.glob('*.png')):
    print(f.name, f.stat().st_size)
