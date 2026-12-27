#!/usr/bin/env python3
"""반도체 논리회로 & RTL 설계 스튜디오 — PC용 단독 HTML(file://) 검증"""
import json, os, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

FILE = Path('/workspace/downloads/반도체_논리회로_시뮬레이터.html')
TESTDIR = Path('/workspace/projects/logic-verilog-lab/assets/test'); TESTDIR.mkdir(parents=True, exist_ok=True)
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
check('S7b 소개 링크 라이브 URL', 'https://hakmin0509.github.io/logic-verilog-lab/intro.html' in html and './intro.html' not in html)
check('S7c 다크 규칙 없음', 'prefers-color-scheme: dark' not in html.replace(' ', ''))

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
        check('S9 title', '반도체 논리회로' in pg.title())
        check('S10 h1 하나', pg.locator('h1').count() == 1)
        check('S11 외부 요청 없음', all(u.startswith('file:') or u.startswith('data:') or u.startswith('blob:') for u in reqs), [u for u in reqs if not u.startswith('file:')][:3])
        check('S12 실패 요청 없음', len(bad) == 0, bad[:3])
        # 반가산기
        pg.locator('.comp.in').nth(0).click(); pg.wait_for_timeout(150)
        outv = pg.eval_on_selector_all('.comp.out', 'els => els.map(e => +e.dataset.val)')
        check('S13 반가산기 A=1→S=1', outv == [1, 0], outv)
        # DFF + CLK
        pg.click('.preset[data-preset="dff"]'); pg.wait_for_timeout(200)
        pg.locator('.comp.in').nth(0).click(); pg.wait_for_timeout(100)
        pg.click('#btnClkStep'); pg.wait_for_timeout(150)
        check('S14 DFF 클럭 스텝 → Q=1', pg.eval_on_selector_all('.comp.out', 'els => els.map(e => +e.dataset.val)') == [1])
        # 진리표·파형
        pg.click('.preset[data-preset="halfadder"]'); pg.wait_for_timeout(200)
        pg.click('.tabs .tab[data-tab="analyze"]'); pg.wait_for_timeout(320)
        rows = pg.eval_on_selector_all('#truthWrap table.truth tbody tr', 'trs => trs.map(t => Array.from(t.querySelectorAll("td")).map(td => td.textContent.trim()).join(""))')
        check('S15 진리표 4행', rows == ['00000', '10110', '21010', '31101'], rows)
        page_expr = pg.locator('#exprList').inner_text()
        check('S15b 불 대수 식', 'S = (A⊕B)' in page_expr and 'A·B' in page_expr)
        pg.click('#btnWaveStep'); pg.wait_for_timeout(150)
        check('S15c 파형 샘플', pg.evaluate("window.__lvl.state.samples.length") == 3)
        # Verilog + 미션
        pg.click('.tabs .tab[data-tab="verilog"]'); pg.wait_for_timeout(320)
        vcode = pg.locator('#verilogOut').inner_text()
        check('S16 Verilog 생성', 'module circuit_design' in vcode and 'assign xor_1 = A ^ B;' in vcode)
        pg.click('.mission[data-mission="m3"]'); pg.wait_for_timeout(120)
        pg.click('#btnLoadSolution'); pg.wait_for_timeout(220)
        pg.click('#btnRunTb'); pg.wait_for_timeout(200)
        summ = pg.locator('#tbResult .tb-summary').inner_text()
        check('S17 미션 3 모범 회로 PASS', 'PASS' in summ and '미션 통과' in summ, summ)
        pg.click('.mission[data-mission="m4"]'); pg.wait_for_timeout(120)
        pg.click('#btnLoadStarter'); pg.wait_for_timeout(220)
        pg.click('#btnRunTb'); pg.wait_for_timeout(200)
        check('S18 미션 4 스타터 FAIL', 'FAIL' in pg.locator('#tbResult .tb-summary').inner_text())
        # 저장 · reload 유지 (file://)
        pg.click('.tabs .tab[data-tab="design"]'); pg.wait_for_timeout(200)
        pg.click('.preset[data-preset="srlatch"]'); pg.wait_for_timeout(200)
        pg.locator('.comp.in').nth(0).click(); pg.wait_for_timeout(100)   # S=1 → Q=1
        pg.fill('#saveName', '단독 HTML 저장 테스트')
        pg.click('#btnSaveCircuit'); pg.wait_for_timeout(200)
        saved = pg.locator('.saved-item').count()
        ls_ok = pg.evaluate("(() => { try { return JSON.parse(localStorage.getItem('logic-verilog-lab.saved.v1') || '[]').length; } catch (e) { return -1; } })()")
        check('S19 file:// localStorage 저장', saved == 1 and ls_ok == 1, (saved, ls_ok))
        pg.reload(wait_until='load'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(250)
        check('S20 reload 후 유지 (부품 5·S=1)', pg.locator('.comp').count() == 5 and pg.eval_on_selector_all('.comp.in', 'els => els.map(e => +e.dataset.val)') == [1, 0], pg.eval_on_selector_all('.comp.in', 'els => els.map(e => +e.dataset.val)'))
        check('S20b 저장 목록 유지', pg.locator('.saved-item').count() == 1)
        # JSON 내보내기
        with pg.expect_download() as dl:
            pg.click('#btnExportJson')
        d = dl.value
        p2 = TESTDIR / 'standalone-export.json'; d.save_as(str(p2))
        bj = json.loads(p2.read_text(encoding='utf-8'))
        check('S21 JSON 내보내기', bj.get('app') == 'logic-verilog-lab' and len(bj['circuit']['components']) == 5 and len(bj['circuit']['wires']) == 4, d.suggested_filename)
        # .v 다운로드
        pg.click('.tabs .tab[data-tab="verilog"]'); pg.wait_for_timeout(300)
        with pg.expect_download() as dlv:
            pg.click('#btnDownloadV')
        check('S22 .v 다운로드', dlv.value.suggested_filename == 'circuit_design.v')
        pg.click('.tabs .tab[data-tab="design"]'); pg.wait_for_timeout(200)
        # 반응형
        for w in (1440, 1024, 768, 390, 320):
            pg.set_viewport_size({'width': w, 'height': 900}); pg.wait_for_timeout(200)
            o = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            check(f'S23 {w}px 넘침 0', o <= 0, o)
        pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(200)
        pg.screenshot(path=str(TESTDIR / 'standalone-390.png'))
        pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(200)
        pg.screenshot(path=str(TESTDIR / 'standalone-1440.png'))
        check('S24 콘솔·페이지 에러 0', len(errs) == 0, errs[:3])
        b.close()
finally:
    pass
passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== STANDALONE RESULT: {passed}/{len(results)} PASS ===')
(TESTDIR / 'standalone-test.log').write_text('\n'.join(('PASS ' if ok else 'FAIL ') + n + ((' :: ' + str(x)) if x else '') for n, ok, x in results) + f'\n=== {passed}/{len(results)} PASS ===\n', encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
