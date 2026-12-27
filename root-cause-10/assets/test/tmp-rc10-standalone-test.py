#!/usr/bin/env python3
"""원인 분석 10프레임 스튜디오 — PC용 단독 HTML(file://) 검증"""
import json, os, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

FILE = Path('/workspace/downloads/원인_분석_10프레임_스튜디오.html')
TESTDIR = Path('/workspace/projects/root-cause-10/assets/test'); TESTDIR.mkdir(parents=True, exist_ok=True)
results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra else ''), flush=True)

html = FILE.read_text(encoding='utf-8')
check('S1 파일 존재·크기', FILE.exists() and FILE.stat().st_size > 120000, FILE.stat().st_size)
check('S2 manifest 링크 없음', '<link rel="manifest"' not in html)
check('S3 SW 등록 코드 없음', 'navigator.serviceWorker.register' not in html)
check('S4 icons 상대경로 없음', './icons/' not in html)
check('S5 apple-touch-icon 인라인', 'rel="apple-touch-icon" href="data:image/png;base64,' in html)
check('S6 favicon 인라인', 'rel="icon" href="data:image/svg+xml,' in html)
check('S7 단독 HTML 주석', 'PC용 단독 HTML' in html[:400])

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True)
        pg = ctx.new_page(); errs = []; bad = []; reqs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('requestfailed', lambda r: bad.append((r.url, r.failure)))
        pg.on('request', lambda r: reqs.append(r.url))
        pg.goto(FILE.as_uri(), wait_until='load')
        pg.wait_for_selector('html[data-ready="1"]', timeout=15000)
        pg.wait_for_timeout(300)
        check('S8 file:// 로드·ready', pg.evaluate("document.documentElement.getAttribute('data-ready')") == '1')
        check('S9 title', '원인 분석 10프레임 스튜디오' in pg.title())
        check('S10 h1 하나', pg.locator('h1').count() == 1)
        check('S11 외부 요청 없음', all(u.startswith('file:') or u.startswith('data:') or u.startswith('blob:') for u in reqs), [u for u in reqs if not u.startswith('file:')][:3])
        check('S12 실패 요청 없음', len(bad) == 0, bad[:3])
        # 기능 스모크
        pg.click('.preset[data-preset="mold"]'); pg.wait_for_timeout(250)
        prev = pg.locator('#maskedPreview').inner_text()
        check('S13 프리셋·마스킹', '[연락처]' in prev and '010-2481-7735' not in prev and '[주소]' in prev)
        pg.click('#btnGoBuilder'); pg.wait_for_timeout(350)
        check('S14 8D 프리셋', page_ok := ('8단계 중 3단계 완료' in pg.locator('#dProgressText').inner_text()))
        pg.check('#f-8d-done-4'); pg.wait_for_timeout(150)
        check('S15 8D 체크', '8단계 중 4단계 완료' in pg.locator('#dProgressText').inner_text())
        pg.click('.tabs .tab[data-tab="start"]'); pg.wait_for_timeout(150)
        pg.click('.fw-card[data-fw="fmea"]'); pg.wait_for_timeout(120)
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(300)
        pg.fill('#f-fmea-s-0', '8'); pg.fill('#f-fmea-o-0', '5'); pg.fill('#f-fmea-d-0', '3'); pg.wait_for_timeout(150)
        check('S16 FMEA RPN 120', pg.locator('#fmea-rpn-0').inner_text() == '120' and pg.locator('.fmea-row[data-i="0"]').get_attribute('data-high') == '1')
        pg.click('.tabs .tab[data-tab="start"]'); pg.wait_for_timeout(120)
        pg.click('.fw-card[data-fw="pareto"]'); pg.wait_for_timeout(120)
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(300)
        pg.fill('#f-pareto-name-0', '줄눈'); pg.fill('#f-pareto-count-0', '10')
        pg.fill('#f-pareto-name-1', '습도'); pg.fill('#f-pareto-count-1', '2'); pg.wait_for_timeout(200)
        check('S17 파레토 요약', '총 12건' in pg.locator('#paretoSummary').inner_text(), pg.locator('#paretoSummary').inner_text())
        # 저장 → localStorage (file://)
        pg.fill('#reportTitle', '단독 HTML 저장 테스트')
        pg.click('#btnSaveReport'); pg.wait_for_timeout(300)
        saved = pg.locator('.saved-item').count()
        ls_ok = pg.evaluate("(() => { try { return JSON.parse(localStorage.getItem('root-cause-10.reports.v1') || '[]').length; } catch (e) { return -1; } })()")
        check('S18 file:// localStorage 저장', saved == 1 and ls_ok == 1, f'items={saved}, ls={ls_ok}, msg={pg.locator("#builderMsg").inner_text() if pg.locator("#builderMsg").is_visible() else ""}')
        pg.wait_for_timeout(350)
        pg.reload(wait_until='load'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(200)
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(300)
        check('S19 reload 후 유지', pg.locator('.saved-item').count() == 1 and '단독 HTML 저장 테스트' in pg.locator('.saved-list').inner_text())
        # JSON 내보내기
        with pg.expect_download() as dl:
            pg.click('#btnExportJson')
        d = dl.value
        p2 = TESTDIR / 'standalone-export.json'; d.save_as(str(p2))
        bj = json.loads(p2.read_text(encoding='utf-8'))
        check('S20 JSON 백업 동작', bj.get('app') == 'root-cause-10' and len(bj.get('reports', [])) == 1, d.suggested_filename)
        # 인쇄 시트
        pg.evaluate("window.__printed = 0; window.print = function(){ window.__printed++; }; 0")
        pg.click('#btnPrint'); pg.wait_for_timeout(200)
        check('S21 인쇄 시트 생성', pg.evaluate('window.__printed') == 1 and len(pg.locator('#printSheet').text_content()) > 80)
        # AI 명령문
        pg.click('.tabs .tab[data-tab="prompt"]'); pg.wait_for_timeout(300)
        out = pg.locator('#promptOut').inner_text()
        check('S22 AI 명령문', '파레토 분석' in out and '개인 탓 금지' in out and '총' not in out[:10])
        # 반응형
        for w in (1440, 1024, 768, 390, 320):
            pg.set_viewport_size({'width': w, 'height': 900}); pg.wait_for_timeout(180)
            o = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            check(f'S23 {w}px 넘침 0', o <= 0, o)
        pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(200)
        pg.screenshot(path=str(TESTDIR / 'standalone-390.png'), full_page=False)
        pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(200)
        pg.screenshot(path=str(TESTDIR / 'standalone-1440.png'), full_page=False)
        check('S24 콘솔·페이지 에러 0', len(errs) == 0, errs[:3])
        b.close()
finally:
    pass
passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== STANDALONE RESULT: {passed}/{len(results)} PASS ===')
(TESTDIR / 'standalone-test.log').write_text('\n'.join(('PASS ' if ok else 'FAIL ') + n + ((' :: ' + str(x)) if x else '') for n, ok, x in results) + f'\n=== {passed}/{len(results)} PASS ===\n', encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
