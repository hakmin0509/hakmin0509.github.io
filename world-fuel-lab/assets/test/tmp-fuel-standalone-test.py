#!/usr/bin/env python3
"""세계 주유소 기름값 랩 — PC용 단독 HTML(file://) 테스트"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

FILE = Path('/workspace/downloads/세계_주유소_기름값_랩.html')
URL = FILE.as_uri()
TESTDIR = Path('/workspace/projects/world-fuel-lab/assets/test'); TESTDIR.mkdir(parents=True, exist_ok=True)
results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra)); print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

html = FILE.read_text(encoding='utf-8')
check('S1 파일 존재', FILE.exists() and FILE.stat().st_size > 100000, FILE.stat().st_size)
check('S2 manifest 없음', '<link rel="manifest"' not in html)
check('S3 서비스워커 등록 없음', 'navigator.serviceWorker.register' not in html and '서비스워커 없음' in html)
check('S4 외부 icons 참조 없음', './icons/' not in html and 'icons/icon' not in html)
check('S5 apple-touch-icon data URI', html.count('data:image/png;base64,') >= 1)
check('S6 아이콘 인라인 SVG', 'data:image/svg+xml' in html)
check('S7 intro 링크 라이브 주소', 'https://hakmin0509.github.io/world-fuel-lab/intro.html' in html)
check('S8 외부 라이브러리 없음', 'http://' not in html.replace('http://www.w3.org', '') and '<script src=' not in html and '<link rel="stylesheet"' not in html)

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1280, 'height': 860}, accept_downloads=True)
        pg = ctx.new_page(); errs = []; preqs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('request', lambda r: preqs.append(r.url) if r.url.startswith('http') else None)
        pg.goto(URL, wait_until='load'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(300)
        check('S9 data-ready', pg.evaluate("document.documentElement.getAttribute('data-ready')") == '1')
        check('S10 카드 111', pg.locator('#countryList .country-card').count() == 111)
        check('S11 프로토콜 file', pg.evaluate("location.protocol") == 'file:')
        check('S12 외부 http 요청 0', len(preqs) == 0, preqs[:3])
        # v2.0 국내 최저가 (단독 HTML)
        check('X1 단독 기본 탭 = 국내 최저가 · 카드 11장', pg.locator('#panel-nearby').is_visible() and pg.locator('#kList .k-card').count() == 11 and pg.locator('#kList .k-sponsor').count() == 1)
        check('X2 최저가·절약액 계산', '₩1,628' in pg.locator('#kList .k-card').first.inner_text() and '월 150L 기준 ₩8,427 절약' in pg.locator('#kList .k-card').first.inner_text())
        pg.click('#kList .k-card:first-child [data-kfav]'); pg.wait_for_timeout(150)
        check('X3 단독 즐겨찾기 localStorage', pg.locator('#kRegions .chip[data-kregion="fav"]').count() == 1 and pg.evaluate("JSON.parse(localStorage.getItem('world-fuel-lab.favs.v1')).length") == 1)
        pg.click('#kList .k-card:first-child [data-kreport-open]'); pg.wait_for_timeout(120)
        pg.fill('#kList .k-report input[name="price"]', '1599'); pg.click('#kList .k-report button[type="submit"]'); pg.wait_for_timeout(200)
        check('X4 단독 가격 제보 저장', '₩1,599' in pg.locator('#kList .k-card').first.inner_text() and '내 제보' in pg.locator('#kList .k-card').first.inner_text())
        pg.click('#kRegions .chip[data-kregion="seoul"]'); pg.wait_for_timeout(150)
        check('X5 단독 권역 전환 서울 9곳', pg.locator('#kList .k-card').count() == 9)
        pg.click('#kFuelSeg [data-kfuel="diesel"]'); pg.wait_for_timeout(150)
        check('X6 단독 경유 전환', '9곳 · 경유' in pg.locator('#kCount').inner_text())
        pg.click('#kFuelSeg [data-kfuel="gas"]'); pg.wait_for_timeout(100)
        pg.reload(wait_until='load'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(250)
        check('X7 단독 새로고침 유지(제보·즐겨찾기)', '₩1,599' in pg.locator('#kList .k-card').first.inner_text() and pg.locator('#kRegions .chip[data-kregion="fav"]').count() == 1)
        pg.click('#kList .k-card:first-child [data-kreport-open]'); pg.wait_for_timeout(100)
        pg.click('#kList .k-report [data-kreport-del]'); pg.wait_for_timeout(150)
        check('X8 단독 내 제보 지우기', '₩1,628' in pg.locator('#kList .k-won').first.inner_text())
        pg.click('#tab-sources'); pg.wait_for_timeout(150)
        check('X9 단독 광고·수익 설정 기본(외부 요청 0)', pg.locator('#adsenseState').inner_text() == '기본 데모 배너 · 외부 요청 없음' and pg.locator('#adsenseSlot ins.adsbygoogle').count() == 0 and pg.locator('#adsbygoogle-script').count() == 0 and pg.locator('#opinetSettings').count() == 1)
        check('X10 단독 사설 도메인 요청 여전히 0', len(preqs) == 0, preqs[:3])
        pg.evaluate("['world-fuel-lab.favs.v1','world-fuel-lab.reports.v1'].forEach(k => localStorage.removeItem(k))")
        pg.reload(wait_until='load'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(250)
        pg.click('#tab-ranking'); pg.wait_for_timeout(200)
        # 기능
        pg.fill('#searchInput', '홍콩'); pg.wait_for_timeout(100)
        check('S13 검색', pg.locator('#countryList .country-card').count() == 1)
        pg.fill('#searchInput', ''); pg.wait_for_timeout(100)
        pg.click('#bandChips .chip[data-band="ultra"]'); pg.wait_for_timeout(100)
        check('S14 초저가 8개', pg.locator('#countryList .country-card').count() == 8)
        pg.click('#bandChips .chip[data-band="all"]'); pg.wait_for_timeout(100)
        pg.fill('#fxInput', '1500'); pg.wait_for_timeout(120)
        check('S15 환율 반영', '₩1,890/L' in pg.locator('.country-card[data-iso="KR"]').inner_text())
        pg.fill('#fxInput', '1400'); pg.wait_for_timeout(100)
        pg.click('#viewTableBtn'); pg.wait_for_timeout(100)
        check('S16 목록표', pg.locator('#countryTableWrap').is_visible() and pg.locator('#countryTableBody tr').count() == 111)
        pg.click('#viewCardBtn'); pg.wait_for_timeout(100)
        with pg.expect_download() as dl:
            pg.click('#btnCsv')
        csv_path = TESTDIR / 'standalone-export.csv'; dl.value.save_as(str(csv_path))
        raw = csv_path.read_bytes()
        check('S17 CSV BOM·111행', raw[:3] == b'\xef\xbb\xbf' and len(raw.decode('utf-8-sig').strip().split('\n')) == 112)
        pg.click('#fuelDieselBtn'); pg.wait_for_timeout(120)
        check('S18 경유 110개국', pg.locator('#countryList .country-card').count() == 110)
        pg.click('#fuelGasBtn'); pg.wait_for_timeout(120)
        # 탭
        pg.click('#tab-mycar'); pg.wait_for_timeout(120)
        check('S19 계산기 50L 한국 ₩88,200', '₩88,200' in pg.locator('#compareList .cmp-row[data-iso="KR"]').inner_text())
        pg.fill('#tankInput', '60'); pg.wait_for_timeout(120)
        check('S20 60L ₩105,840', '₩105,840' in pg.locator('#compareList .cmp-row[data-iso="KR"]').inner_text())
        pg.fill('#tankInput', '50'); pg.wait_for_timeout(100)
        # 장부
        pg.fill('#logDate', '2026-12-20'); pg.fill('#logStation', '단독 테스트 주유소'); pg.fill('#logLiters', '40'); pg.fill('#logPrice', '1680'); pg.fill('#logKm', '500')
        pg.click('#btnAddLog'); pg.wait_for_timeout(200)
        check('S21 장부 1건', pg.locator('#logList .log-item').count() == 1 and '₩67,200' in pg.locator('#logList .log-item').inner_text())
        pg.reload(wait_until='load'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(200)
        pg.click('#tab-mycar'); pg.wait_for_timeout(150)
        check('S22 새로고침 유지', pg.locator('#logList .log-item').count() == 1)
        did = pg.locator('#logList [data-del]').get_attribute('data-del')
        pg.click(f'#logList [data-del="{did}"]'); pg.wait_for_timeout(150)
        check('S23 삭제', pg.locator('#logList .log-item').count() == 0 and pg.locator('#logEmpty').is_visible())
        # 세금·원인
        pg.click('#tab-causes'); pg.wait_for_timeout(120)
        check('S24 시뮬레이터', pg.locator('#simUsd').inner_text() == '$1.17' and pg.locator('#taxList .tax-row').count() == 37)
        pg.click('.preset-row .chip[data-preset="oil"]'); pg.wait_for_timeout(100)
        check('S25 프리셋', pg.locator('#simUsd').inner_text() == '$0.05')
        pg.click('#tab-sources'); pg.wait_for_timeout(120)
        check('S26 출처 탭', 'GlobalPetrolPrices.com' in pg.locator('#panel-sources').inner_text())
        # 설치 버튼
        pg.click('#tab-ranking'); pg.wait_for_timeout(100)
        pg.click('#btnInstall'); pg.wait_for_timeout(200)
        check('S27 설치 버튼 안내', '홈 화면' in pg.locator('#toast').inner_text() or '앱 설치' in pg.locator('#toast').inner_text())
        # 반응형
        for w, h in [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 640)]:
            pg.set_viewport_size({'width': w, 'height': h}); pg.wait_for_timeout(150)
            worst = 0
            for tab in ['nearby', 'ranking', 'mycar', 'causes', 'sources']:
                pg.evaluate("(t) => document.querySelector('#tab-' + t).click()", tab); pg.wait_for_timeout(90)
                worst = max(worst, pg.evaluate("document.documentElement.scrollWidth - window.innerWidth"))
            check(f'S28 {w}px 5탭 넘침 0', worst <= 0, worst)
        pg.evaluate("() => document.querySelector('#tab-nearby').click()"); pg.wait_for_timeout(150)
        pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(120)
        pg.screenshot(path=str(TESTDIR / 'standalone-390.png'), full_page=False)
        pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(120)
        pg.screenshot(path=str(TESTDIR / 'standalone-1440.png'), full_page=False)
        check('S29 콘솔 에러 0', len(errs) == 0, errs[:3])
        ctx.close(); b.close()
finally:
    pass
passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== STANDALONE RESULT: {passed}/{len(results)} PASS ===')
Path('/workspace/projects/world-fuel-lab/assets/test/standalone-test.log').write_text(
    "\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(x)) if x else "") for n, ok, x in results) + f"\n=== {passed}/{len(results)} PASS ===\n", encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
