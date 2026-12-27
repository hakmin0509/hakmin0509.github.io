#!/usr/bin/env python3
"""사업 냉정 검증 스튜디오 — 로컬 전수 테스트 (Playwright)"""
import json, os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = '/workspace/projects'
PORT = 8792
BASE = f'http://127.0.0.1:{PORT}/launch-viability-lab/'
SHOTS = Path('/workspace/projects/launch-viability-lab/assets/test')
SHOTS.mkdir(parents=True, exist_ok=True)
env = dict(os.environ); env['FONTCONFIG_FILE'] = os.path.expanduser('~/.config/fontconfig/fonts.conf')
env['LD_LIBRARY_PATH'] = '/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:' + env.get('LD_LIBRARY_PATH', '')

passed = 0
failed = []

def check(name, cond, detail=''):
    global passed
    if cond:
        passed += 1
    else:
        failed.append(f'{name} :: {detail}')
        print('FAIL:', name, '::', detail)

def set_range(pg, sel, val):
    pg.evaluate("""([sel, val]) => { const el = document.querySelector(sel); el.value = val; el.dispatchEvent(new Event('input', {bubbles:true})); el.dispatchEvent(new Event('change', {bubbles:true})); }""", [sel, str(val)])

def txt(pg, sel):
    return pg.inner_text(sel).strip()

def canvas_sig(pg, sel):
    return pg.evaluate("(sel) => { const c = document.querySelector(sel); return c.toDataURL().length + ':' + c.toDataURL().slice(-80); }", sel)

def overflow(pg):
    return pg.evaluate("() => ({sw: document.documentElement.scrollWidth, iw: window.innerWidth, bw: document.body.scrollWidth})")

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', accept_downloads=True)
        ctx.grant_permissions(['clipboard-read', 'clipboard-write'])
        pg = ctx.new_page()
        errs = []
        reqs = []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('request', lambda r: reqs.append(r.url))
        pg.goto(BASE, wait_until='networkidle'); pg.wait_for_timeout(500)

        # ── 1. 초기 로드·프리셋 1 ──
        check('title', '사업 냉정 검증 스튜디오' in pg.title(), pg.title())
        check('default weighted 4.04', txt(pg, '#weightedScore') == '4.04 / 5', txt(pg, '#weightedScore'))
        check('default board 8.1', txt(pg, '#boardScore') == '8.1 / 10', txt(pg, '#boardScore'))
        check('default six GO', txt(pg, '#sixVerdict') == 'GO', txt(pg, '#sixVerdict'))
        check('default founder Profitable', txt(pg, '#boardVerdict') == 'Profitable', txt(pg, '#boardVerdict'))
        check('default panel 35%', txt(pg, '#panelPct') == '35%', txt(pg, '#panelPct'))
        check('default panel count', '10명 중 4명' in txt(pg, '#panelCount'), txt(pg, '#panelCount'))
        check('default panel input 35', pg.input_value('#panelPctInput') == '35', pg.input_value('#panelPctInput'))
        check('default flag hidden', pg.get_attribute('#flagBanner', 'hidden') is not None)
        check('default preset active', 'is-active' in (pg.get_attribute('[data-preset="mold"]', 'class') or ''))
        check('radar canvas drawn', pg.evaluate("() => { const c = document.getElementById('radarCanvas'); const d = c.getContext('2d').getImageData(0,0,c.width,c.height).data; let n=0; for (let i=3;i<d.length;i+=4) if (d[i]>0) n++; return n; }") > 5000)
        check('radar legend current', '현재 아이디어' in txt(pg, '#radarLegend'))
        check('panel dots wallet 4', pg.evaluate("() => document.querySelectorAll('#panelDots .is-wallet').length") == 4)
        check('reasons 3 filled', all(len(pg.input_value(f'#reason{i}')) > 5 for i in range(3)))

        # ── 2. 프리셋 2 순공코치 ──
        pg.click('[data-preset="study"]'); pg.wait_for_timeout(200)
        check('study weighted 3.02', txt(pg, '#weightedScore') == '3.02 / 5', txt(pg, '#weightedScore'))
        check('study board 6.0', txt(pg, '#boardScore') == '6.0 / 10', txt(pg, '#boardScore'))
        check('study six CONDITIONAL GO', txt(pg, '#sixVerdict') == 'CONDITIONAL GO', txt(pg, '#sixVerdict'))
        check('study founder Close', txt(pg, '#boardVerdict') == 'Close', txt(pg, '#boardVerdict'))
        check('study panel 25%', txt(pg, '#panelPct') == '25%', txt(pg, '#panelPct'))
        check('study panel input 25', pg.input_value('#panelPctInput') == '25', pg.input_value('#panelPctInput'))
        note = txt(pg, '#presetNote')
        check('study note real record', '6.0/10' in note and '25%' in note and 'Close' in note, note)
        check('study canvas prefilled', '순공' in pg.input_value('#lcProblem') and '공부방' in pg.input_value('#lcCustomer'))
        check('study ideaName', pg.input_value('#ideaName') == '순공코치 공부방 B2B 구독', pg.input_value('#ideaName'))

        # ── 3. 프리셋 3~5 ──
        pg.click('[data-preset="bio"]'); pg.wait_for_timeout(200)
        check('bio board 6.4', txt(pg, '#boardScore') == '6.4 / 10', txt(pg, '#boardScore'))
        check('bio flag1 checked', pg.is_checked('#flag1') and not pg.is_checked('#flag0'))
        check('bio six NO-GO 보류', txt(pg, '#sixVerdict') == 'NO-GO (보류)', txt(pg, '#sixVerdict'))
        check('bio founder Not yet', txt(pg, '#boardVerdict') == 'Not yet', txt(pg, '#boardVerdict'))
        check('bio flag banner shown', pg.get_attribute('#flagBanner', 'hidden') is None and '레드플래그 강제 하향' in txt(pg, '#flagBanner'))
        check('bio finance initial 15000000', pg.input_value('#finInitial') == '15000000', pg.input_value('#finInitial'))
        check('bio payback long', txt(pg, '#finPayback') == '75.0개월', txt(pg, '#finPayback'))

        pg.click('[data-preset="flower"]'); pg.wait_for_timeout(200)
        check('flower board 6.3', txt(pg, '#boardScore') == '6.3 / 10', txt(pg, '#boardScore'))
        check('flower flag2 checked', pg.is_checked('#flag2'))
        check('flower six NO-GO 보류', txt(pg, '#sixVerdict') == 'NO-GO (보류)', txt(pg, '#sixVerdict'))
        check('flower founder Not yet', txt(pg, '#boardVerdict') == 'Not yet')

        pg.click('[data-preset="validator"]'); pg.wait_for_timeout(200)
        check('validator weight 2.73', txt(pg, '#weightedScore') == '2.73 / 5', txt(pg, '#weightedScore'))
        check('validator board 5.5', txt(pg, '#boardScore') == '5.5 / 10', txt(pg, '#boardScore'))
        check('validator six NO-GO 보류', txt(pg, '#sixVerdict') == 'NO-GO (보류)', txt(pg, '#sixVerdict'))
        check('validator founder Not yet', txt(pg, '#boardVerdict') == 'Not yet')

        # ── 4. 슬라이더 조절 → 총점·판정·레이더 갱신 ──
        pg.click('[data-preset="mold"]'); pg.wait_for_timeout(200)
        sig0 = canvas_sig(pg, '#radarCanvas')
        set_range(pg, '#score0', '1.0'); pg.wait_for_timeout(200)
        check('slider scoreVal0 1.0', txt(pg, '#scoreVal0') == '1.0', txt(pg, '#scoreVal0'))
        check('slider weighted 3.19', txt(pg, '#weightedScore') == '3.19 / 5', txt(pg, '#weightedScore'))
        check('slider board 6.4', txt(pg, '#boardScore') == '6.4 / 10', txt(pg, '#boardScore'))
        check('slider six CONDITIONAL GO', txt(pg, '#sixVerdict') == 'CONDITIONAL GO', txt(pg, '#sixVerdict'))
        check('slider founder Close', txt(pg, '#boardVerdict') == 'Close', txt(pg, '#boardVerdict'))
        check('slider panel auto 23%', txt(pg, '#panelPct') == '23%', txt(pg, '#panelPct'))
        check('slider driver0 synced', pg.input_value('#pDriver0') == '1', pg.input_value('#pDriver0'))
        sig1 = canvas_sig(pg, '#radarCanvas')
        check('radar redrawn on slider', sig0 != sig1)
        set_range(pg, '#score1', '1.0'); pg.wait_for_timeout(150)
        check('slider2 weighted drops 0.8', txt(pg, '#weightedScore') == '2.39 / 5', txt(pg, '#weightedScore'))
        check('slider2 six NO-GO', txt(pg, '#sixVerdict') == 'NO-GO', txt(pg, '#sixVerdict'))
        check('slider2 founder Not yet', txt(pg, '#boardVerdict') == 'Not yet', txt(pg, '#boardVerdict'))

        # ── 5. 레드플래그 오버라이드 ──
        pg.click('[data-preset="mold"]'); pg.wait_for_timeout(200)
        pg.check('#flag0'); pg.wait_for_timeout(200)
        check('flag0 forces CONDITIONAL GO', txt(pg, '#sixVerdict') == 'CONDITIONAL GO', txt(pg, '#sixVerdict'))
        check('flag0 founder Not yet', txt(pg, '#boardVerdict') == 'Not yet', txt(pg, '#boardVerdict'))
        check('flag0 banner text', '레드플래그 강제 하향' in txt(pg, '#flagBanner') and '선투입' in txt(pg, '#flagBanner'), txt(pg, '#flagBanner'))
        check('flag0 six desc forced', '강제 하향' in txt(pg, '#sixVerdictDesc'), txt(pg, '#sixVerdictDesc'))
        check('flag0 board desc', '레드플래그' in txt(pg, '#boardVerdictDesc'), txt(pg, '#boardVerdictDesc'))
        pg.uncheck('#flag0'); pg.wait_for_timeout(200)
        check('flag0 off restores GO', txt(pg, '#sixVerdict') == 'GO' and txt(pg, '#boardVerdict') == 'Profitable')
        check('flag off banner hidden', pg.get_attribute('#flagBanner', 'hidden') is not None)
        # CONDITIONAL GO + flag → NO-GO 보류
        pg.click('[data-preset="study"]'); pg.wait_for_timeout(150)
        pg.check('#flag0'); pg.wait_for_timeout(150)
        check('flag on COND forces NO-GO 보류', txt(pg, '#sixVerdict') == 'NO-GO (보류)', txt(pg, '#sixVerdict'))
        pg.click('[data-preset="mold"]'); pg.wait_for_timeout(150)

        # ── 6. 고객 패널 직접 수정 ──
        pg.fill('#panelPctInput', '10'); pg.wait_for_timeout(200)
        check('panel edit 10%', txt(pg, '#panelPct') == '10%', txt(pg, '#panelPct'))
        check('panel edit count', '10명 중 1명' in txt(pg, '#panelCount'), txt(pg, '#panelCount'))
        check('panel edit founder Close', txt(pg, '#boardVerdict') == 'Close', txt(pg, '#boardVerdict'))
        check('panel edit founder desc', '패널 의향이 20% 미만' in txt(pg, '#boardVerdictDesc'), txt(pg, '#boardVerdictDesc'))
        check('panel override note', '직접 수정' in txt(pg, '#panelOverrideNote'), txt(pg, '#panelOverrideNote'))
        check('panel dots 1 wallet', pg.evaluate("() => document.querySelectorAll('#panelDots .is-wallet').length") == 1)
        pg.click('#panelAutoReset'); pg.wait_for_timeout(200)
        check('panel auto reset 35%', txt(pg, '#panelPct') == '35%' and txt(pg, '#boardVerdict') == 'Profitable', txt(pg, '#panelPct'))
        set_range(pg, '#pDriver0', '1.0'); pg.wait_for_timeout(200)
        check('panel driver edit → 23%', txt(pg, '#panelPct') == '23%', txt(pg, '#panelPct'))
        check('panel driver edit keeps Profitable at 23%', txt(pg, '#boardVerdict') == 'Profitable', txt(pg, '#boardVerdict'))
        set_range(pg, '#pDriver1', '1.0'); pg.wait_for_timeout(200)
        check('panel driver2 edit → 14%', txt(pg, '#panelPct') == '14%', txt(pg, '#panelPct'))
        check('panel driver2 edit → Close', txt(pg, '#boardVerdict') == 'Close', txt(pg, '#boardVerdict'))
        pg.fill('#reason0', '커스텀 거절 사유 하나'); pg.wait_for_timeout(100)
        pg.click('#panelAutoReset'); pg.wait_for_timeout(150)
        # auto reset resets reasons dirty -> back to auto reasons
        check('panel auto reset restores reasons', '커스텀 거절' not in pg.input_value('#reason0'))
        pg.fill('#reason0', '커스텀 거절 사유 하나'); pg.wait_for_timeout(100)
        pg.click('[data-tab="canvas"]'); pg.wait_for_timeout(250)
        check('custom reason in report', '커스텀 거절 사유 하나' in txt(pg, '#reportPreview'))
        pg.click('[data-tab="score"]'); pg.wait_for_timeout(200)
        pg.click('[data-preset="mold"]'); pg.wait_for_timeout(200)

        # ── 7. 재무·손익 ──
        pg.click('[data-tab="finance"]'); pg.wait_for_timeout(300)
        check('fin contrib 340,000', txt(pg, '#finContrib') == '340,000원', txt(pg, '#finContrib'))
        check('fin margin 75.6%', txt(pg, '#finMargin') == '75.6%', txt(pg, '#finMargin'))
        check('fin bep 1건', txt(pg, '#finBep') == '1건', txt(pg, '#finBep'))
        check('fin payback 1.6개월', txt(pg, '#finPayback') == '1.6개월', txt(pg, '#finPayback'))
        check('fin ltv 340,000', txt(pg, '#finLtv') == '340,000원', txt(pg, '#finLtv'))
        check('fin ltv:cac 13.6', txt(pg, '#finLtvCac') == '13.6 : 1', txt(pg, '#finLtvCac'))
        check('fin monthly rev', txt(pg, '#finMonthlyRev') == '1,800,000원', txt(pg, '#finMonthlyRev'))
        check('fin monthly profit', txt(pg, '#finMonthlyProfit') == '960,000원', txt(pg, '#finMonthlyProfit'))
        check('fin alert ok', '양호' in txt(pg, '#finAlertTitle'), txt(pg, '#finAlertTitle'))
        rows = pg.query_selector_all('#scenBody tr')
        check('fin 3 scenarios', len(rows) == 3, str(len(rows)))
        r0 = rows[0].inner_text().replace('\t', ' | ')
        check('fin scen conservative row', '2건' in r0 and '900,000원' in r0 and '570,000원' in r0 and '330,000원' in r0 and '4.5개월' in r0, r0)
        r1 = rows[1].inner_text().replace('\t', ' | ')
        check('fin scen base row', '4건' in r1 and '1,800,000원' in r1 and '960,000원' in r1 and '1.6개월' in r1, r1)
        r2 = rows[2].inner_text().replace('\t', ' | ')
        check('fin scen optimistic row', '6건' in r2 and '2,700,000원' in r2 and '1,590,000원' in r2 and '0.9개월' in r2, r2)
        sig_f0 = canvas_sig(pg, '#finCanvas')
        pg.fill('#finPrice', '500000'); pg.wait_for_timeout(250)
        check('fin price change contrib', txt(pg, '#finContrib') == '390,000원', txt(pg, '#finContrib'))
        check('fin price change margin', txt(pg, '#finMargin') == '78.0%', txt(pg, '#finMargin'))
        check('fin price change payback', txt(pg, '#finPayback') == '1.3개월', txt(pg, '#finPayback'))
        check('fin price change ltv:cac', txt(pg, '#finLtvCac') == '15.6 : 1', txt(pg, '#finLtvCac'))
        check('fin price change scen', '1,160,000원' in pg.query_selector_all('#scenBody tr')[1].inner_text(), pg.query_selector_all('#scenBody tr')[1].inner_text())
        sig_f1 = canvas_sig(pg, '#finCanvas')
        check('fin chart redraw on input', sig_f0 != sig_f1)
        # CAC 0 → ∞
        pg.fill('#finCac', '0'); pg.wait_for_timeout(200)
        check('fin cac 0 → ∞', '∞' in txt(pg, '#finLtvCac'), txt(pg, '#finLtvCac'))
        # negative contribution
        pg.fill('#finPrice', '10000'); pg.fill('#finUnitCost', '50000'); pg.wait_for_timeout(250)
        check('fin negative alert bad', '0원 이하' in txt(pg, '#finAlertTitle'), txt(pg, '#finAlertTitle'))
        check('fin negative bep', txt(pg, '#finBep') == '달성 불가', txt(pg, '#finBep'))
        check('fin negative payback', txt(pg, '#finPayback') == '회수 불가', txt(pg, '#finPayback'))
        check('fin alert class bad', 'is-bad' in (pg.get_attribute('#finAlert', 'class') or ''))
        pg.click('[data-tab="score"]'); pg.wait_for_timeout(150)
        pg.click('[data-preset="study"]'); pg.wait_for_timeout(200)
        pg.click('[data-tab="finance"]'); pg.wait_for_timeout(250)
        check('study fin contrib 25,930', txt(pg, '#finContrib') == '25,930원', txt(pg, '#finContrib'))
        check('study fin margin 89.4%', txt(pg, '#finMargin') == '89.4%', txt(pg, '#finMargin'))
        check('study fin bep 1건', txt(pg, '#finBep') == '1건', txt(pg, '#finBep'))
        check('study fin payback 1.1개월', txt(pg, '#finPayback') == '1.1개월', txt(pg, '#finPayback'))
        check('study fin ltv 155,580', txt(pg, '#finLtv') == '155,580원', txt(pg, '#finLtv'))
        check('study fin ltv:cac 15.6', txt(pg, '#finLtvCac') == '15.6 : 1', txt(pg, '#finLtvCac'))
        # LTV:CAC < 1
        pg.fill('#finCac', '500000'); pg.wait_for_timeout(250)
        check('fin ltv:cac <1 alert', '1:1 미만' in txt(pg, '#finAlertTitle'), txt(pg, '#finAlertTitle'))
        check('fin ltv:cac <1 value', txt(pg, '#finLtvCac') == '0.3 : 1', txt(pg, '#finLtvCac'))
        pg.click('[data-tab="score"]'); pg.wait_for_timeout(150)
        pg.click('[data-preset="mold"]'); pg.wait_for_timeout(200)

        # ── 8. 린 캔버스·실험·체크리스트 ──
        pg.click('[data-tab="canvas"]'); pg.wait_for_timeout(300)
        check('canvas problem mold', '베란다' in pg.input_value('#lcProblem'))
        check('canvas 9 fields filled', all(len(pg.input_value(f'#lc{k}')) > 10 for k in ['Problem','Customer','Value','Solution','Channel','Revenue','Cost','Metric','Moat']))
        check('exp initial 2/5', '2/5' in txt(pg, '#expProgress'), txt(pg, '#expProgress'))
        pg.fill('#expAssumption', 'As a 테스트 고객, I state that 25만 원을 낼 의향이 있다.'); pg.wait_for_timeout(100)
        pg.check('#expExecuted'); pg.wait_for_timeout(100)
        check('exp 3/5 after executed', '3/5' in txt(pg, '#expProgress'), txt(pg, '#expProgress'))
        pg.fill('#expInquiries', '5'); pg.wait_for_timeout(100)
        check('exp 4/5 after evidence', '4/5' in txt(pg, '#expProgress'), txt(pg, '#expProgress'))
        pg.select_option('#expDecision', 'accepted'); pg.wait_for_timeout(100)
        check('exp 5/5 after decision', '5/5' in txt(pg, '#expProgress'), txt(pg, '#expProgress'))
        check('exp step0 done class', 'is-done' in (pg.get_attribute('#expStep0', 'class') or ''))
        checks = pg.query_selector_all('#expChecklist input[type=checkbox]')
        check('exp checklist 10', len(checks) == 10, str(len(checks)))
        checks[0].check(); checks[1].check(); pg.wait_for_timeout(150)
        check('exp check count 2/10', txt(pg, '#expCheckCount') == '2/10 완료', txt(pg, '#expCheckCount'))
        pg.fill('#lcProblem', '수정한 문제 문장'); pg.wait_for_timeout(100)
        rep = txt(pg, '#reportPreview')
        check('report reflects canvas', '수정한 문제 문장' in rep)
        check('report reflects exp', '문의 5건' in rep and '가정 수용' in rep and '5/5' in rep, rep[:200])
        check('report measures', '6차원 가중 점수: 4.04 / 5 → GO' in rep and '이사회 점수: 8.1 / 10 → Profitable' in rep)
        # copy report
        pg.click('#copyReportBtn'); pg.wait_for_timeout(400)
        toast = txt(pg, '#toast')
        clip = pg.evaluate("async () => { try { return await navigator.clipboard.readText(); } catch(e) { return ''; } }")
        check('copy toast', '복사' in toast, toast)
        check('clipboard has report', '사업 냉정 검증 스튜디오 · 심사 리포트' in clip and '하우스온 베란다 곰팡이 제거' in clip, clip[:120])

        # ── 9. 저장·랭킹·비교·새로고침 유지·삭제 ──
        pg.click('[data-tab="score"]'); pg.wait_for_timeout(200)
        pg.fill('#ideaName', '테스트 아이디어 A'); pg.click('#saveIdeaBtn'); pg.wait_for_timeout(250)
        check('save note', '저장했습니다' in txt(pg, '#saveNote'), txt(pg, '#saveNote'))
        check('idea count 1', txt(pg, '#ideaCount') == '1개 저장', txt(pg, '#ideaCount'))
        items = pg.query_selector_all('#rankList .rank-item')
        check('rank item 1', len(items) == 1)
        check('rank item name', '테스트 아이디어 A' in items[0].inner_text())
        check('rank badges', 'GO' in items[0].inner_text() and 'Profitable' in items[0].inner_text())
        pg.click('[data-preset="study"]'); pg.wait_for_timeout(200)
        pg.fill('#ideaName', '테스트 아이디어 B'); pg.click('#saveIdeaBtn'); pg.wait_for_timeout(250)
        check('idea count 2', txt(pg, '#ideaCount') == '2개 저장', txt(pg, '#ideaCount'))
        items = pg.query_selector_all('#rankList .rank-item')
        names = [i.query_selector('.rank-name').inner_text() for i in items]
        check('ranking sorted desc', names[0] == '테스트 아이디어 A' and names[1] == '테스트 아이디어 B', str(names))
        check('rank 2 badges close', 'CONDITIONAL GO' in items[1].inner_text() and 'Close' in items[1].inner_text(), items[1].inner_text())
        sig_c0 = canvas_sig(pg, '#radarCanvas')
        pg.click('#rankList .rank-item[data-id] [data-action="compare"]'); pg.wait_for_timeout(250)
        cmp_items = pg.query_selector_all('#rankList .rank-item.is-compare')
        check('compare highlights item', len(cmp_items) == 1)
        check('compare legend', '비교:' in txt(pg, '#radarLegend') and '테스트 아이디어' in txt(pg, '#radarLegend'), txt(pg, '#radarLegend'))
        sig_c1 = canvas_sig(pg, '#radarCanvas')
        check('compare redraws radar', sig_c0 != sig_c1)
        # load B (rank 2) → compare toggles off? loading doesn't clear compare. load
        pg.click('#rankList .rank-item[data-id] [data-action="load"] >> nth=1'); pg.wait_for_timeout(300)
        check('load B ideaName', pg.input_value('#ideaName') == '테스트 아이디어 B', pg.input_value('#ideaName'))
        check('load B weighted 3.02', txt(pg, '#weightedScore') == '3.02 / 5', txt(pg, '#weightedScore'))
        check('load B finance', pg.input_value('#finPrice') == '29000', pg.input_value('#finPrice'))
        # reload persistence
        pg.reload(wait_until='networkidle'); pg.wait_for_timeout(500)
        check('reload keeps ideas', txt(pg, '#ideaCount') == '2개 저장', txt(pg, '#ideaCount'))
        check('reload keeps current', pg.input_value('#ideaName') == '테스트 아이디어 B' and txt(pg, '#weightedScore') == '3.02 / 5')
        check('reload keeps compare', len(pg.query_selector_all('#rankList .rank-item.is-compare')) == 1)
        # delete B with confirm
        pg.once('dialog', lambda d: d.accept())
        pg.click('#rankList .rank-item[data-id] [data-action="delete"] >> nth=1'); pg.wait_for_timeout(300)
        check('delete reduces to 1', txt(pg, '#ideaCount') == '1개 저장', txt(pg, '#ideaCount'))
        # delete A
        pg.once('dialog', lambda d: d.accept())
        pg.click('#rankList .rank-item[data-id] [data-action="delete"]'); pg.wait_for_timeout(300)
        check('delete all empty', txt(pg, '#ideaCount') == '0개 저장' and pg.is_visible('#rankEmpty'), txt(pg, '#ideaCount'))
        # delete cancel keeps item
        pg.click('[data-preset="mold"]'); pg.wait_for_timeout(150)
        pg.fill('#ideaName', '취소 테스트'); pg.click('#saveIdeaBtn'); pg.wait_for_timeout(200)
        pg.once('dialog', lambda d: d.dismiss())
        pg.click('#rankList .rank-item [data-action="delete"]'); pg.wait_for_timeout(200)
        check('delete cancel keeps', txt(pg, '#ideaCount') == '1개 저장', txt(pg, '#ideaCount'))

        # ── 10. JSON 백업/복원 ──
        pg.click('[data-tab="canvas"]'); pg.wait_for_timeout(250)
        with pg.expect_download() as dl:
            pg.click('#exportBtn')
        d = dl.value
        dl_path = '/workspace/tmp-lvl-export.json'
        d.save_as(dl_path)
        exported = json.loads(Path(dl_path).read_text(encoding='utf-8'))
        check('export app key', exported.get('app') == 'launch-viability-lab')
        check('export has current', exported.get('current', {}).get('ideaName') == '취소 테스트', str(exported.get('current', {}).get('ideaName')))
        check('export has ideas 1', len(exported.get('ideas', [])) == 1)
        check('export filename', d.suggested_filename.endswith('.json') and '사업_냉정_검증_백업' in d.suggested_filename, d.suggested_filename)
        check('export note', '내보냈습니다' in txt(pg, '#backupNote'), txt(pg, '#backupNote'))
        # reset all
        pg.once('dialog', lambda x: x.accept())
        pg.click('#resetAllBtn'); pg.wait_for_timeout(300)
        check('reset clears ideas', txt(pg, '#ideaCount') == '0개 저장', txt(pg, '#ideaCount'))
        check('reset restores mold', txt(pg, '#weightedScore') == '4.04 / 5' and pg.input_value('#ideaName') == '하우스온 베란다 곰팡이 제거', pg.input_value('#ideaName'))
        check('reset note', '되돌렸습니다' in txt(pg, '#backupNote'), txt(pg, '#backupNote'))
        # import good
        pg.set_input_files('#importInput', dl_path); pg.wait_for_timeout(500)
        check('import note ok', '불러왔습니다' in txt(pg, '#backupNote'), txt(pg, '#backupNote'))
        check('import restores ideas', txt(pg, '#ideaCount') == '1개 저장', txt(pg, '#ideaCount'))
        check('import restores current', pg.input_value('#ideaName') == '취소 테스트', pg.input_value('#ideaName'))
        # import bad json
        bad = '/workspace/tmp-lvl-bad.json'; Path(bad).write_text('{not json', encoding='utf-8')
        pg.set_input_files('#importInput', bad); pg.wait_for_timeout(400)
        check('import bad json error', '읽지 못했습니다' in txt(pg, '#backupNote') and 'is-bad' in (pg.get_attribute('#backupNote', 'class') or ''), txt(pg, '#backupNote'))
        check('import bad keeps state', txt(pg, '#ideaCount') == '1개 저장')
        badshape = '/workspace/tmp-lvl-badshape.json'; Path(badshape).write_text('{"foo": 1}', encoding='utf-8')
        pg.set_input_files('#importInput', badshape); pg.wait_for_timeout(400)
        check('import bad shape error', '읽지 못했습니다' in txt(pg, '#backupNote'), txt(pg, '#backupNote'))

        # ── 11. 새 아이디어 비우기 ──
        pg.click('[data-tab="score"]'); pg.wait_for_timeout(200)
        pg.once('dialog', lambda x: x.accept())
        pg.click('#newIdeaBtn'); pg.wait_for_timeout(300)
        check('new idea blank', pg.input_value('#ideaName') == '' and txt(pg, '#weightedScore') == '3.00 / 5', pg.input_value('#ideaName'))
        check('new idea preset note hidden', pg.get_attribute('#presetNote', 'hidden') is not None)
        check('new idea toast/note', '빈 화면' in txt(pg, '#saveNote'), txt(pg, '#saveNote'))
        pg.click('#saveIdeaBtn'); pg.wait_for_timeout(200)
        check('save empty name error', '이름을 먼저' in txt(pg, '#saveNote') and 'is-bad' in (pg.get_attribute('#saveNote', 'class') or ''), txt(pg, '#saveNote'))

        # ── 12. 반응형 넘침·터치 타깃 ──
        pg.click('[data-preset="mold"]'); pg.wait_for_timeout(200)
        widths = [1440, 1024, 768, 390, 320]
        tabs = ['score', 'finance', 'canvas', 'guide']
        for w in widths:
            pg.set_viewport_size({'width': w, 'height': 900 if w >= 1024 else 844})
            pg.wait_for_timeout(200)
            for t in tabs:
                pg.evaluate("(t) => document.querySelector('[data-tab=\"' + t + '\"]').click()", t)
                pg.wait_for_timeout(200)
                o = overflow(pg)
                check(f'no overflow {w}px {t}', o['sw'] <= o['iw'] + 1 and o['bw'] <= o['iw'] + 1, str(o))
                if w in (390, 320) and t in ('score', 'finance', 'canvas', 'guide'):
                    pg.screenshot(path=str(SHOTS / f'local-{w}-{t}.png'), full_page=True)
        # touch targets at 390 & 320
        for w in (390, 320):
            pg.set_viewport_size({'width': w, 'height': 844}); pg.wait_for_timeout(150)
            for t in tabs:
                pg.evaluate("(t) => document.querySelector('[data-tab=\"' + t + '\"]').click()", t)
                pg.wait_for_timeout(200)
                small = pg.evaluate("""() => {
                  const out = [];
                  const sel = 'button, a[href], input:not([type=hidden]):not([type=checkbox]), select, textarea, label.check-item, summary';
                  document.querySelectorAll(sel).forEach(el => {
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) return;
                    if (el.closest('[hidden]')) return;
                    if (el.classList.contains('sr-only')) return;
                    if (getComputedStyle(el).visibility === 'hidden') return;
                    if (r.height < 43.5) out.push((el.id || el.className || el.tagName) + ':' + Math.round(r.height));
                  });
                  return out;
                }""")
                # range inputs inside driver rows have height 44; textareas fine
                check(f'touch 44 {w}px {t}', len(small) == 0, str(small[:8]))
            # bottom tabbar visible on mobile
            check(f'tabbar visible {w}', pg.evaluate("() => getComputedStyle(document.querySelector('.tabbar')).display !== 'none'"))
        # checkbox rows 48px
        pg.set_viewport_size({'width': 1440, 'height': 900}); pg.wait_for_timeout(150)

        # ── 13. 라이트 고정·PWA ──
        darkctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', color_scheme='dark')
        dpg = darkctx.new_page()
        dctx_errs = []
        dpg.on('console', lambda m: dctx_errs.append(m.text) if m.type == 'error' else None)
        dpg.goto(BASE, wait_until='networkidle'); dpg.wait_for_timeout(400)
        bg = dpg.evaluate("() => getComputedStyle(document.body).backgroundColor")
        cs = dpg.evaluate("() => getComputedStyle(document.documentElement).colorScheme")
        check('light fixed under dark scheme', bg == 'rgb(247, 248, 250)' and cs == 'light', f'{bg} {cs}')
        darkctx.close()

        pg.evaluate("() => document.querySelector('[data-tab=\"score\"]').click()")
        pg.wait_for_timeout(200)
        check('manifest link present', pg.query_selector('link[rel=manifest]') is not None)
        check('install button text', '앱 설치' in txt(pg, '#installBtn'), txt(pg, '#installBtn'))
        pg.click('#installBtn'); pg.wait_for_timeout(300)
        check('install dialog opens', pg.evaluate("() => document.getElementById('installDialog').open") is True)
        pg.click('#installClose'); pg.wait_for_timeout(200)
        check('install dialog closes', pg.evaluate("() => document.getElementById('installDialog').open") is False)
        sw_state = pg.evaluate("""async () => { const reg = await navigator.serviceWorker.ready; return { state: reg.active ? reg.active.state : 'none', scope: reg.scope }; }""")
        check('service worker active', sw_state['state'] == 'activated', str(sw_state))
        check('sw scope', sw_state['scope'].endswith('/launch-viability-lab/'), sw_state['scope'])
        cache_keys = pg.evaluate("async () => await caches.keys()")
        check('cache launch-viability-lab-v1', any(k == 'launch-viability-lab-v1' for k in cache_keys), str(cache_keys))
        man = pg.evaluate("async () => { const r = await fetch('./manifest.json'); return await r.json(); }")
        check('manifest name', '사업 냉정 검증 스튜디오' in man.get('name', ''))
        check('manifest icons 4', len(man.get('icons', [])) == 4)
        check('manifest theme navy', man.get('theme_color') == '#0F172A')
        for ic in man['icons']:
            ok = pg.evaluate("async (u) => { const r = await fetch('./' + u); return r.status; }", ic['src'])
            check('icon 200 ' + ic['src'], ok == 200, str(ok))
        # tabs ARIA + keyboard focus
        check('tab aria-current one', pg.evaluate("() => document.querySelectorAll('[data-tab][aria-current=page]').length") == 2)  # topnav + bottom tabbar
        pg.keyboard.press('Tab')
        check('focus visible outline exists', pg.evaluate("() => { const el = document.activeElement; if (!el) return false; return el.className.indexOf('skip') >= 0 || el.tagName === 'BUTTON' || el.tagName === 'A'; }"))

        # ── 14. 콘솔·외부 요청 ──
        check('no console errors', len(errs) == 0, str(errs[:5]))
        ext = [u for u in reqs if not u.startswith(f'http://127.0.0.1:{PORT}/')]
        check('no external requests', len(ext) == 0, str(ext[:5]))
        ext_dark = [e for e in dctx_errs]
        check('no dark ctx errors', len(ext_dark) == 0, str(ext_dark))

        b.close()
finally:
    srv.terminate()

print(f'\n===== LOCAL TEST RESULT: {passed} passed, {len(failed)} failed =====')
for f in failed:
    print(' -', f)
sys.exit(1 if failed else 0)
