#!/usr/bin/env python3
"""원인 분석 10프레임 스튜디오 — 라이브(GitHub Pages) 검증 + 필수 스크린샷"""
import json, os, re, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = 'https://hakmin0509.github.io/root-cause-10/'
INTRO = 'https://hakmin0509.github.io/root-cause-10/intro.html'
HUB = 'https://hakmin0509.github.io/apps/'
LIVE = Path('/workspace/projects/root-cause-10/assets/live'); LIVE.mkdir(parents=True, exist_ok=True)
TEST = Path('/workspace/projects/root-cause-10/assets/test'); TEST.mkdir(parents=True, exist_ok=True)
results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra)); print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra else ''), flush=True)

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True,
                            permissions=['clipboard-read', 'clipboard-write'])
        pg = ctx.new_page(); errs = []; bad = []; ext = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('response', lambda r: bad.append((r.status, r.url)) if r.status >= 400 else None)
        pg.on('request', lambda r: ext.append(r.url) if r.url.startswith('http') and 'hakmin0509.github.io' not in r.url else None)
        resp = pg.goto(BASE, wait_until='networkidle')
        check('L1 라이브 HTTP 200', resp.status == 200, resp.status)
        pg.wait_for_selector('html[data-ready="1"]', timeout=20000); pg.wait_for_timeout(500)
        check('L2 라이브 ready·h1', pg.evaluate("document.documentElement.getAttribute('data-ready')") == '1' and pg.locator('h1').count() == 1)
        check('L3 라이브 프리셋 4·틀 10', pg.locator('.preset').count() == 4 and pg.locator('.fw-card').count() == 10)
        # SW
        sw = pg.evaluate("""async () => { const reg = await navigator.serviceWorker.ready; return { scope: reg.scope, active: !!reg.active, state: reg.active ? reg.active.state : null, script: reg.active ? reg.active.scriptURL : null }; }""")
        check('L4 라이브 SW active', sw['active'] and sw['state'] == 'activated' and sw['script'].endswith('/root-cause-10/sw.js'), sw)
        pg.reload(wait_until='networkidle'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(500)
        check('L5 라이브 SW가 페이지 제어', pg.evaluate("!!navigator.serviceWorker.controller"))
        check('L6 캐시 존재', pg.evaluate("async () => (await caches.keys()).includes('root-cause-10-v1')"))
        man = pg.evaluate("async () => (await fetch('./manifest.json')).json()")
        check('L7 manifest', man.get('id') == '/root-cause-10/' and man.get('display') == 'standalone' and len(man.get('icons', [])) == 4, man.get('name'))
        # 기능 스모크
        pg.click('.preset[data-preset="mold"]'); pg.wait_for_timeout(400)
        prev = pg.locator('#maskedPreview').inner_text()
        check('L8 마스킹', '[연락처]' in prev and '010-2481-7735' not in prev and '[이메일]' in prev and '[주소]' in prev)
        check('L9 검사기 3건', '개인정보 3건을 가렸습니다' in pg.locator('#checkerSummary').inner_text())
        pg.evaluate("document.getElementById('toast').classList.remove('show'); void 0"); pg.wait_for_timeout(520)
        pg.evaluate("window.scrollTo(0,0); void 0"); pg.wait_for_timeout(200)
        pg.screenshot(path=str(LIVE / 'live-desktop-1440.png'))
        pg.click('#btnGoBuilder'); pg.wait_for_timeout(400)
        check('L10 8D 프리셋 빌더', pg.locator('.d-step').count() == 8 and '8단계 중 3단계 완료' in pg.locator('#dProgressText').inner_text())
        pg.screenshot(path=str(LIVE / 'live-builder-8d-1440.png'))
        # FMEA
        pg.click('.tabs .tab[data-tab="start"]'); pg.wait_for_timeout(150)
        pg.click('.fw-card[data-fw="fmea"]'); pg.wait_for_timeout(120)
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(350)
        pg.fill('#f-fmea-mode-0', '줄눈 벌어짐'); pg.fill('#f-fmea-effect-0', '결로수 유입'); pg.fill('#f-fmea-cause-0', '줄눈 미점검')
        pg.fill('#f-fmea-s-0', '8'); pg.fill('#f-fmea-o-0', '5'); pg.fill('#f-fmea-d-0', '3'); pg.wait_for_timeout(200)
        check('L11 FMEA RPN 120·고위험', pg.locator('#fmea-rpn-0').inner_text() == '120' and pg.locator('.fmea-row[data-i="0"]').get_attribute('data-high') == '1')
        pg.fill('#f-fmea-s-1', '4'); pg.fill('#f-fmea-o-1', '3'); pg.fill('#f-fmea-d-1', '2'); pg.wait_for_timeout(150)
        check('L12 FMEA 24 비고위험', pg.locator('#fmea-rpn-1').inner_text() == '24' and pg.locator('.fmea-row[data-i="1"]').get_attribute('data-high') == '0')
        pg.evaluate("document.getElementById('toast').classList.remove('show'); void 0")
        pg.evaluate("document.documentElement.style.scrollBehavior='auto'; document.getElementById('builderForm').scrollIntoView({block:'start'}); window.scrollBy(0,-70); void 0"); pg.wait_for_timeout(200)
        pg.screenshot(path=str(LIVE / 'live-fmea-1440.png'))
        # 파레토
        pg.evaluate("window.scrollTo(0,0); void 0")
        pg.click('.tabs .tab[data-tab="start"]'); pg.wait_for_timeout(150)
        pg.click('.fw-card[data-fw="pareto"]'); pg.wait_for_timeout(120)
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(350)
        for i, (nm, ct) in enumerate([('줄눈 벌어짐', 10), ('습도 미측정', 6), ('배수구 막힘', 4), ('재료 불량', 2), ('기타', 1)]):
            pg.fill(f'#f-pareto-name-{i}', nm); pg.fill(f'#f-pareto-count-{i}', str(ct))
        pg.wait_for_timeout(300)
        check('L13 파레토 87.0% 요약', '총 23건' in pg.locator('#paretoSummary').inner_text() and '상위 3개 원인이 87.0%' in pg.locator('#paretoSummary').inner_text(), pg.locator('#paretoSummary').inner_text())
        cv = pg.evaluate("(() => { const c = document.getElementById('paretoCanvas'); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for (let i=3;i<d.length;i+=4) if (d[i]>0) n++; return n; })()")
        check('L14 파레토 캔버스 그림', cv > 2000, cv)
        pg.evaluate("document.getElementById('toast').classList.remove('show'); void 0")
        pg.evaluate("document.getElementById('builderForm').scrollIntoView({block:'start'}); window.scrollBy(0,-70); void 0"); pg.wait_for_timeout(200)
        pg.screenshot(path=str(LIVE / 'live-pareto-1440.png'))
        # 사전 부검 경고
        pg.evaluate("window.scrollTo(0,0); void 0")
        pg.click('.tabs .tab[data-tab="start"]'); pg.wait_for_timeout(150)
        pg.click('.fw-card[data-fw="premortem"]'); pg.wait_for_timeout(200)
        pg.evaluate("document.getElementById('toast').classList.remove('show'); void 0")
        check('L15 사전 부검 오용 경고', pg.locator('#premortemWarn').is_visible() and pg.locator('#premortemWarn [data-switch-fw]').count() == 3)
        pg.click('#premortemWarn [data-switch-fw="5whys"]'); pg.wait_for_timeout(200)
        check('L16 대체 틀 전환', pg.locator('.fw-card[data-fw="5whys"]').get_attribute('aria-checked') == 'true' and not pg.locator('#premortemWarn').is_visible())
        # 저장·새로고침·삭제
        pg.click('.preset[data-preset="bio"]'); pg.wait_for_timeout(250)
        pg.click('#btnGoBuilder'); pg.wait_for_timeout(350)
        pg.fill('#reportTitle', '라이브 검수 보고서')
        pg.click('#btnSaveReport'); pg.wait_for_timeout(300)
        check('L17 보고서 저장', pg.locator('.saved-item').count() == 1 and pg.locator('#savedCount').inner_text() == '1')
        pg.wait_for_timeout(400)
        pg.reload(wait_until='networkidle'); pg.wait_for_selector('html[data-ready="1"]'); pg.wait_for_timeout(400)
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(350)
        check('L18 새로고침 후 유지', pg.locator('.saved-item').count() == 1 and '라이브 검수 보고서' in pg.locator('.saved-list').inner_text())
        check('L19 A3 내용 유지', '몇도냥' in pg.locator('#f-a3-theme').input_value())
        check('L20 메모 마스킹 유지', '031-8015-2240' not in pg.locator('#memoInput').input_value())
        # JSON 내보내기
        with pg.expect_download() as dl:
            pg.click('#btnExportJson')
        cp = TEST / 'live-export.json'; dl.value.save_as(str(cp))
        bj = json.loads(cp.read_text(encoding='utf-8'))
        check('L21 JSON 내보내기', bj.get('app') == 'root-cause-10' and len(bj.get('reports', [])) == 1 and bj['reports'][0]['title'] == '라이브 검수 보고서')
        # AI 명령문 복사
        pg.click('.tabs .tab[data-tab="prompt"]'); pg.wait_for_timeout(350)
        out = pg.locator('#promptOut').inner_text()
        check('L22 AI 명령문', 'A3 한 장 보고서' in out and '개인 탓 금지' in out and '[연락처]' in out and '031-8015-2240' not in out)
        pg.click('#btnCopyPrompt'); pg.wait_for_timeout(400)
        clip = pg.evaluate("navigator.clipboard.readText()")
        check('L23 명령문 복사', '원인 분석 코치' in clip and len(clip) > 400, len(clip))
        pg.evaluate("document.getElementById('toast').classList.remove('show'); void 0"); pg.wait_for_timeout(520)
        pg.screenshot(path=str(LIVE / 'live-prompt-1440.png'))
        # 인쇄 시트
        pg.evaluate("window.__printed = 0; window.print = function(){ window.__printed++; }; 0")
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(300)
        pg.click('#btnPrint'); pg.wait_for_timeout(200)
        psheet = pg.locator('#printSheet').text_content()
        check('L24 인쇄 시트', pg.evaluate('window.__printed') == 1 and '라이브 검수 보고서' in psheet and '031-8015-2240' not in psheet)
        # 삭제
        pg.click('.saved-item .saved-del'); pg.wait_for_timeout(300)
        check('L25 보고서 삭제', pg.locator('.saved-item').count() == 0)
        # 틀 사전
        pg.click('.tabs .tab[data-tab="guide"]'); pg.wait_for_timeout(300)
        check('L26 틀 사전 10장', pg.locator('.guide-card').count() == 10)
        pg.evaluate("document.getElementById('toast').classList.remove('show'); void 0"); pg.wait_for_timeout(520)
        pg.screenshot(path=str(LIVE / 'live-guide-1440.png'))
        check('L27 콘솔·페이지 에러 0', len(errs) == 0, errs[:3])
        check('L28 4xx/5xx 응답 0', len(bad) == 0, bad[:3])
        check('L29 외부 도메인 요청 0', len(ext) == 0, ext[:3])
        pg.set_viewport_size({'width': 390, 'height': 844}); pg.wait_for_timeout(200)
        pg.click('.tabbar .tab[data-tab="start"]'); pg.wait_for_timeout(250)
        pg.click('.preset[data-preset="study"]'); pg.wait_for_timeout(350)
        pg.evaluate("document.getElementById('toast').classList.remove('show'); void 0"); pg.wait_for_timeout(520)
        pg.evaluate("window.scrollTo(0,0); void 0"); pg.wait_for_timeout(150)
        pg.screenshot(path=str(LIVE / 'live-mobile-390.png'))
        o = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('L30 라이브 390px 넘침 0', o <= 0, o)
        pg.click('.tabbar .tab[data-tab="builder"]'); pg.wait_for_timeout(400)
        pg.evaluate("document.getElementById('toast').classList.remove('show'); void 0"); pg.wait_for_timeout(520)
        pg.screenshot(path=str(LIVE / 'live-mobile-builder-390.png'))
        o = pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('L31 라이브 390px 빌더 넘침 0', o <= 0, o)
        ctx.close()

        # ── 소개 페이지 라이브 ──
        ctx2 = b.new_context(viewport={'width': 1440, 'height': 900})
        p2 = ctx2.new_page(); errs2 = []; bad2 = []
        p2.on('console', lambda m: errs2.append(m.text) if m.type == 'error' else None)
        p2.on('pageerror', lambda e: errs2.append(str(e)))
        p2.on('response', lambda r: bad2.append((r.status, r.url)) if r.status >= 400 else None)
        r2 = p2.goto(INTRO, wait_until='networkidle'); p2.wait_for_timeout(400)
        check('L32 소개 HTTP 200', r2.status == 200)
        check('L33 소개 h1·배경', p2.locator('h1').count() == 1 and p2.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(247, 248, 250)')
        p2.evaluate("""async () => { const de = document.documentElement; de.style.scrollBehavior='auto'; const h = de.scrollHeight; for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 50)); } window.scrollTo(0, 0); }""")
        p2.wait_for_timeout(500)
        imgs = p2.evaluate("Array.from(document.images).map(i => ({src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0}))")
        check('L34 소개 이미지 13장 로드', len(imgs) == 13 and all(i['ok'] for i in imgs), [i['src'] for i in imgs if not i['ok']])
        p2.screenshot(path=str(LIVE / 'live-intro-1440.png'))
        p2.screenshot(path=str(LIVE / 'live-intro-full-1440.png'), full_page=True)
        for w in (1024, 768, 390, 320):
            p2.set_viewport_size({'width': w, 'height': 900}); p2.wait_for_timeout(180)
            o = p2.evaluate('document.documentElement.scrollWidth - window.innerWidth')
            check(f'L35 소개 {w}px 넘침 0', o <= 0, o)
        p2.set_viewport_size({'width': 390, 'height': 844}); p2.wait_for_timeout(200)
        p2.evaluate("window.scrollTo(0,0); void 0"); p2.wait_for_timeout(150)
        p2.screenshot(path=str(LIVE / 'live-intro-mobile-390.png'))
        check('L36 소개 에러 0', len(errs2) == 0 and len(bad2) == 0, errs2[:2] + bad2[:2])
        ctx2.close()

        # ── 허브 라이브 ──
        ctx3 = b.new_context(viewport={'width': 1440, 'height': 900})
        p3 = ctx3.new_page(); errs3 = []
        p3.on('console', lambda m: errs3.append(m.text) if m.type == 'error' else None)
        p3.on('pageerror', lambda e: errs3.append(str(e)))
        r3 = p3.goto(HUB, wait_until='networkidle'); p3.wait_for_timeout(400)
        check('L37 허브 HTTP 200', r3.status == 200)
        card = p3.locator('article.app[data-root-cause-10="1"]')
        check('L38 허브 카드 1개', card.count() == 1)
        card.scroll_into_view_if_needed(); p3.wait_for_timeout(600)
        ok = p3.evaluate("""() => { const i = document.querySelector('article[data-root-cause-10] img.app-icon'); return i && i.complete && i.naturalWidth > 0; }""")
        check('L39 허브 카드 아이콘', ok)
        p3.evaluate("document.querySelector('article[data-root-cause-10]').scrollIntoView({block:'center'}); void 0"); p3.wait_for_timeout(300)
        p3.screenshot(path=str(LIVE / 'live-hub-card-1440.png'))
        totals = p3.evaluate("() => { const cards = document.querySelectorAll('article.app').length; const chips = {}; document.querySelectorAll('#filters .chip').forEach(c => chips[c.dataset.filter] = +c.querySelector('.n').textContent); return {cards, chips}; }")
        check('L40 허브 카운트 일치', totals['cards'] == totals['chips']['all'] and totals['chips']['biz'] >= 7, totals)
        check('L41 허브 에러 0', len(errs3) == 0, errs3[:2])
        ctx3.close(); b.close()
finally:
    pass
passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== LIVE RESULT: {passed}/{len(results)} PASS ===')
(TEST / 'live-test.log').write_text('\n'.join(('PASS ' if ok else 'FAIL ') + n + ((' :: ' + str(x)) if x else '') for n, ok, x in results) + f'\n=== {passed}/{len(results)} PASS ===\n', encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
