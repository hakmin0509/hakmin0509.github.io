#!/usr/bin/env python3
"""사업 냉정 검증 스튜디오 — PC 단독 HTML(file://) 테스트"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

FILE = 'file:///workspace/downloads/사업_냉정_검증_스튜디오.html'
env = dict(os.environ); env['FONTCONFIG_FILE'] = os.path.expanduser('~/.config/fontconfig/fonts.conf')
env['LD_LIBRARY_PATH'] = '/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:' + env.get('LD_LIBRARY_PATH', '')
passed = 0; failed = []
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1
    else:
        failed.append(f'{name} :: {detail}'); print('FAIL:', name, '::', detail)
def txt(pg, sel): return pg.inner_text(sel).strip()
def set_range(pg, sel, val):
    pg.evaluate("""([sel, val]) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); }""", [sel, str(val)])

# ── AI 자동 채점 모킹 (단독 HTML에서도 브라우저가 Gemini API로 직접 호출) ──
KEY = 'AIzaSyTESTKEY1234567890abcdef'
AI_FIXTURE = {
    'ideaName': 'AI 테스트 사업',
    'scores': [{'score': 4.2, 'comment': '문제 근거 코멘트'}, {'score': 3.8, 'comment': '재무 근거 코멘트'}, {'score': 3.6, 'comment': '시장 근거 코멘트'},
               {'score': 3.1, 'comment': '경쟁 근거 코멘트'}, {'score': 4.0, 'comment': '실행 근거 코멘트'}, {'score': 3.4, 'comment': '리스크 근거 코멘트'}],
    'redFlags': [False, False, False],
    'panel': {'pct': 44, 'reasons': ['거절 사유 하나', '거절 사유 둘', '거절 사유 셋']},
    'finance': {'initial': 800000, 'monthlyFixed': 120000, 'price': 39000, 'unitCost': 9000, 'cac': 8000, 'retention': 5, 'units': 20},
    'leanCanvas': {'problem': 'AI 문제', 'customer': 'AI 고객', 'value': 'AI 가치', 'solution': 'AI 해결', 'channel': 'AI 채널',
                   'revenue': 'AI 수익', 'cost': 'AI 비용', 'metric': 'AI 지표', 'moat': 'AI 해자', 'firstStep': '오늘 지인 3명에게 의향만 묻는다.'},
    'experiment': {'assumption': 'As a 공부방 원장, I state that 월 29,000원을 낼 의향이 있다.', 'criterion': '7일 안에 문의 3건이면 수용'},
    'summary': '냉정한 AI 총평입니다.',
}
captured = {'mode': 'ok', 'posts': [], 'gets': []}

def ai_route(route):
    req = route.request
    hdr = {'content-type': 'application/json', 'access-control-allow-origin': '*',
           'access-control-allow-headers': 'content-type,x-goog-api-key', 'access-control-allow-methods': 'POST, GET, OPTIONS'}
    if req.method == 'OPTIONS':
        route.fulfill(status=204, headers=hdr); return
    if req.method == 'GET':
        captured['gets'].append({'url': req.url, 'key': req.headers.get('x-goog-api-key')})
        route.fulfill(status=200, headers=hdr, body=json.dumps({'name': 'models/gemini-2.5-flash'})); return
    captured['posts'].append({'url': req.url, 'key': req.headers.get('x-goog-api-key')})
    if captured['mode'] == '401':
        route.fulfill(status=401, headers=hdr, body=json.dumps({'error': {'message': 'API key not valid'}}))
    else:
        ok_payload = {'candidates': [{'content': {'parts': [{'text': json.dumps(AI_FIXTURE, ensure_ascii=False)}]}, 'finishReason': 'STOP'}]}
        route.fulfill(status=200, headers=hdr, body=json.dumps(ok_payload, ensure_ascii=False))

html = Path('/workspace/downloads/사업_냉정_검증_스튜디오.html').read_text(encoding='utf-8')
check('standalone exists', len(html) > 100000, str(len(html)))
check('no manifest link', 'rel="manifest"' not in html)
check('no sw register', 'serviceWorker' not in html.replace('서비스워커', '').replace('service worker', '') or 'navigator.serviceWorker.register' not in html)
check('standalone meta', 'name="standalone-file"' in html)
check('apple-touch-icon data URI', 'rel="apple-touch-icon" href="data:image/png;base64,' in html)
check('no external icons ref', './icons/' not in html)
check('intro link live', 'https://hakmin0509.github.io/launch-viability-lab/intro.html' in html)

with sync_playwright() as p:
    b = p.chromium.launch(env=env)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR')
    pg = ctx.new_page()
    errs, reqs = [], []
    def on_console(m):
        if m.type != 'error':
            return
        loc = m.location.get('url', '') if isinstance(m.location, dict) else ''
        if m.text.startswith('Failed to load resource') and loc.startswith('https://generativelanguage.googleapis.com/'):
            return
        errs.append(m.text)
    pg.on('console', on_console)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
    pg.on('request', lambda r: reqs.append(r.url))
    pg.route('https://generativelanguage.googleapis.com/**', ai_route)
    pg.goto(FILE, wait_until='load'); pg.wait_for_timeout(600)
    check('loaded file:// title', '사업 냉정 검증 스튜디오' in pg.title(), pg.title())
    check('default weighted', txt(pg, '#weightedScore') == '4.04 / 5', txt(pg, '#weightedScore'))
    check('default verdict', txt(pg, '#sixVerdict') == 'GO' and txt(pg, '#boardVerdict') == 'Profitable')
    check('install button hidden', pg.get_attribute('#installBtn', 'hidden') is not None)
    check('radar drawn', pg.evaluate("() => { const c = document.getElementById('radarCanvas'); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for (let i=3;i<d.length;i+=4) if (d[i]>0) n++; return n; }") > 5000)
    # preset switch & slider & flag
    pg.click('[data-preset="study"]'); pg.wait_for_timeout(200)
    check('study preset', txt(pg, '#weightedScore') == '3.02 / 5' and txt(pg, '#boardVerdict') == 'Close' and txt(pg, '#panelPct') == '25%', txt(pg, '#weightedScore'))
    set_range(pg, '#score0', '5'); pg.wait_for_timeout(200)
    check('slider updates', txt(pg, '#weightedScore') == '3.42 / 5', txt(pg, '#weightedScore'))
    pg.check('#flag0'); pg.wait_for_timeout(200)
    check('flag override', txt(pg, '#sixVerdict') == 'NO-GO (보류)' and txt(pg, '#boardVerdict') == 'Not yet')
    pg.click('[data-preset="mold"]'); pg.wait_for_timeout(200)
    # finance
    pg.evaluate("() => document.querySelector('[data-tab=\"finance\"]').click()"); pg.wait_for_timeout(300)
    check('finance default', txt(pg, '#finContrib') == '340,000원' and txt(pg, '#finBep') == '1건' and txt(pg, '#finLtvCac') == '13.6 : 1')
    pg.fill('#finPrice', '500000'); pg.wait_for_timeout(250)
    check('finance update', txt(pg, '#finContrib') == '390,000원' and txt(pg, '#finPayback') == '1.3개월', txt(pg, '#finPayback'))
    check('finance 3 scenarios', len(pg.query_selector_all('#scenBody tr')) == 3)
    # canvas
    pg.evaluate("() => document.querySelector('[data-tab=\"canvas\"]').click()"); pg.wait_for_timeout(300)
    check('lean canvas', '베란다' in pg.input_value('#lcProblem'))
    pg.check('#expExecuted'); pg.wait_for_timeout(100)
    check('exp progress', '3/5' in txt(pg, '#expProgress'), txt(pg, '#expProgress'))
    pg.query_selector_all('#expChecklist input')[0].check(); pg.wait_for_timeout(100)
    check('checklist', txt(pg, '#expCheckCount') == '1/10 완료', txt(pg, '#expCheckCount'))
    pg.click('#copyReportBtn'); pg.wait_for_timeout(300)
    check('report contains', '사업 냉정 검증 스튜디오 · 심사 리포트' in txt(pg, '#reportPreview'))
    # save/rank on file://
    pg.evaluate("() => document.querySelector('[data-tab=\"score\"]').click()"); pg.wait_for_timeout(200)
    pg.fill('#ideaName', '단독 파일 저장 테스트')
    pg.click('#saveIdeaBtn'); pg.wait_for_timeout(250)
    ls_ok = pg.evaluate("() => { try { return !!localStorage.getItem('launch-viability-lab.v1'); } catch(e) { return 'err:' + e.message; } }")
    check('file localStorage works', ls_ok is True, str(ls_ok))
    if ls_ok is True:
        check('save ranking', txt(pg, '#ideaCount') == '1개 저장', txt(pg, '#ideaCount'))
        pg.reload(wait_until='load'); pg.wait_for_timeout(500)
        check('reload keeps saved', txt(pg, '#ideaCount') == '1개 저장' and pg.input_value('#ideaName') == '단독 파일 저장 테스트', pg.input_value('#ideaName'))
        check('reload keeps finance', pg.input_value('#finPrice') == '500000', pg.input_value('#finPrice'))
    # ── AI 자동 채점 (단독 HTML: 키 저장·데모·모킹 성공/오류) ──
    check('standalone ai card', pg.is_visible('#t-ai') and pg.is_visible('#aiRunBtn') and pg.is_visible('#aiDemoBtn'))
    pg.fill('#aiIdea', '군포 아파트 입주민에게 베란다 곰팡이 제거·코팅을 25만 원에 시공한다')
    pg.click('#aiDemoBtn'); pg.wait_for_timeout(400)
    check('standalone demo works offline', 'is-warn' in (pg.get_attribute('#aiStatus', 'class') or '') and txt(pg, '#weightedScore') == '3.74 / 5' and '데모 자동 채점' in txt(pg, '#aiStatus'), txt(pg, '#aiStatus')[:100])
    check('standalone demo no gemini call', len(captured['posts']) == 0 and len(captured['gets']) == 0)
    pg.click('#keyBtn'); pg.wait_for_timeout(250)
    check('standalone key dialog opens', pg.evaluate("() => document.getElementById('keyDialog').open") is True)
    check('standalone key privacy', 'Google Gemini API로만 직접 전송됩니다' in txt(pg, '.key-privacy'))
    pg.fill('#keyInput', KEY); pg.click('#keySaveBtn'); pg.wait_for_timeout(250)
    key_ok = pg.evaluate("() => { try { return localStorage.getItem('launch-viability-lab.gemini-key.v1'); } catch(e) { return 'err'; } }")
    check('standalone key localStorage', key_ok == KEY, str(key_ok))
    pg.click('#keyClose'); pg.wait_for_timeout(200)
    captured['mode'] = 'ok'; captured['posts'].clear()
    pg.click('#aiRunBtn'); pg.wait_for_timeout(700)
    check('standalone ai mock success', len(captured['posts']) == 1 and 'is-ok' in (pg.get_attribute('#aiStatus', 'class') or '') and txt(pg, '#weightedScore') == '3.76 / 5', txt(pg, '#aiStatus')[:100])
    check('standalone ai applied', pg.input_value('#score0') == '4.2' and pg.input_value('#finPrice') == '39000' and pg.input_value('#lcProblem') == 'AI 문제' and pg.get_attribute('#dimAi0', 'hidden') is None)
    captured['mode'] = '401'
    pg.click('#aiRunBtn'); pg.wait_for_timeout(500)
    check('standalone ai 401 keeps', 'API 키가 올바르지 않거나' in txt(pg, '#aiStatus') and txt(pg, '#weightedScore') == '3.76 / 5', txt(pg, '#aiStatus'))
    pg.click('[data-preset="mold"]'); pg.wait_for_timeout(300)
    check('standalone preset after ai', txt(pg, '#weightedScore') == '4.04 / 5' and pg.get_attribute('#aiStatus', 'hidden') is not None)
    # tabs work
    for t in ['finance', 'canvas', 'guide', 'score']:
        pg.evaluate("(t) => document.querySelector('[data-tab=\"' + t + '\"]').click()", t); pg.wait_for_timeout(150)
        check('tab ' + t + ' visible', pg.is_visible(f'#panel-{t}'))
    # responsive
    for w in [1440, 1024, 768, 390, 320]:
        pg.set_viewport_size({'width': w, 'height': 900 if w >= 1024 else 844}); pg.wait_for_timeout(200)
        for t in ['score', 'finance', 'canvas', 'guide']:
            pg.evaluate("(t) => document.querySelector('[data-tab=\"' + t + '\"]').click()", t); pg.wait_for_timeout(150)
            o = pg.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth})")
            check(f'standalone no overflow {w} {t}', o['sw'] <= o['iw'] + 1, str(o))
    pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(150)
    pg.evaluate("() => document.querySelector('[data-tab=\"score\"]').click()"); pg.wait_for_timeout(200)
    pg.screenshot(path='/workspace/projects/launch-viability-lab/assets/test/standalone-1440.png')
    check('standalone console errors 0', len(errs) == 0, str(errs[:4]))
    ext = [u for u in reqs if not u.startswith('file://') and not u.startswith('data:') and not u.startswith('https://generativelanguage.googleapis.com/')]
    check('standalone no network requests', len(ext) == 0, str(ext[:4]))
    check('standalone gemini only via mocked route', all(u.startswith('https://generativelanguage.googleapis.com/') for u in reqs if u.startswith('http')))
    b.close()

print(f'\n===== STANDALONE TEST RESULT: {passed} passed, {len(failed)} failed =====')
for f in failed: print(' -', f)
sys.exit(1 if failed else 0)
