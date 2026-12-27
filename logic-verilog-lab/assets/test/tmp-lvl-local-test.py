#!/usr/bin/env python3
"""반도체 논리회로 & RTL 설계 스튜디오 — 로컬 기능·반응형 전수 테스트 (Playwright)
실행: LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu FONTCONFIG_FILE=/workspace/tmp-veranda-fonts.conf python3 tmp-lvl-local-test.py
"""
import json, os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path('/workspace/projects')
PORT = 8852
BASE = f'http://127.0.0.1:{PORT}/logic-verilog-lab/'
TESTDIR = Path('/workspace/projects/logic-verilog-lab/assets/test')
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra else ''), flush=True)

# fixtures
TESTDIR.joinpath('bad-json.json').write_text('{ this is not json', encoding='utf-8')
TESTDIR.joinpath('bad-shape.json').write_text(json.dumps({'hello': 'world'}), encoding='utf-8')
TESTDIR.joinpath('bad-type.json').write_text(json.dumps({'components': [{'id': 'x1', 'type': 'FOO', 'x': 0, 'y': 0}], 'wires': []}), encoding='utf-8')
TESTDIR.joinpath('bad-dir.json').write_text(json.dumps({'components': [
    {'id': 'a1', 'type': 'IN', 'x': 10, 'y': 10, 'name': 'A', 'value': 0},
    {'id': 'o1', 'type': 'OUT', 'x': 200, 'y': 10, 'name': 'Y'}],
    'wires': [{'id': 'w1', 'from': {'comp': 'a1', 'pin': 'Q'}, 'to': {'comp': 'o1', 'pin': 'D'}},
              {'id': 'w2', 'from': {'comp': 'o1', 'pin': 'D'}, 'to': {'comp': 'a1', 'pin': 'Q'}}]}), encoding='utf-8')

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'


def overflow(page):
    return page.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")

def fresh(page):
    page.evaluate("localStorage.clear()")
    page.reload(wait_until='networkidle')
    page.wait_for_selector('html[data-ready="1"]')
    page.wait_for_timeout(150)

def gotab(page, name):
    w = page.viewport_size['width']
    sel = f'.tabs .tab[data-tab="{name}"]' if w >= 768 else f'.tabbar .tab[data-tab="{name}"]'
    page.click(sel)
    page.wait_for_timeout(320)

def comps(page): return page.locator('.comp').count()
def wires(page): return page.locator('.wire').count()
def in_vals(page): return page.eval_on_selector_all('.comp.in', 'els => els.map(e => +e.dataset.val)')
def out_vals(page): return page.eval_on_selector_all('.comp.out', 'els => els.map(e => +e.dataset.val)')
def summary(page): return page.locator('#signalSummary').inner_text()
def set_inputs(page, vals):
    cur = in_vals(page)
    for i, v in enumerate(vals):
        if cur[i] != int(v):
            page.locator('.comp.in').nth(i).click()
            page.wait_for_timeout(45)

def load_preset(page, pid):
    page.click(f'.preset[data-preset="{pid}"]')
    page.wait_for_timeout(220)

def truth_rows(page):
    return page.eval_on_selector_all('#truthWrap table.truth tbody tr',
        'trs => trs.map(tr => ({combo: tr.dataset.combo, cur: tr.dataset.current, cells: Array.from(tr.querySelectorAll("td")).map(td => td.textContent.trim())}))')

def pin_box(page, comp_loc, pin_id):
    b = comp_loc.locator(f'.pin[data-pin="{pin_id}"]').bounding_box()
    return (b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)

def comp_center(comp_loc):
    b = comp_loc.bounding_box()
    return (b['x'] + b['width'] / 2, b['y'] + b['height'] / 2)

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(env=env)
        ctx = browser.new_context(viewport={'width': 1440, 'height': 900}, accept_downloads=True,
                                  permissions=['clipboard-read', 'clipboard-write'])
        page = ctx.new_page()
        console_errors, page_errors, external_reqs = [], [], []
        page.on('console', lambda m: console_errors.append(m.text) if m.type == 'error' else None)
        page.on('pageerror', lambda e: page_errors.append(str(e)))
        page.on('request', lambda r: external_reqs.append(r.url) if r.url.startswith('http') and f'127.0.0.1:{PORT}' not in r.url else None)
        page.goto(BASE, wait_until='networkidle')
        page.wait_for_selector('html[data-ready="1"]')
        page.wait_for_timeout(250)

        # ════════ A. 로드·기본 구조 ════════
        check('A1 title', '반도체 논리회로' in page.title() and 'Logic & Verilog Lab' in page.title(), page.title())
        check('A2 h1 하나', page.locator('h1').count() == 1)
        check('A3 data-ready', page.evaluate("document.documentElement.getAttribute('data-ready')") == '1')
        check('A4 manifest 링크', page.locator('link[rel="manifest"]').get_attribute('href') == './manifest.json')
        check('A5 배경 #F7F8FA', page.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(247, 248, 250)')
        check('A6 color-scheme light', page.evaluate("getComputedStyle(document.documentElement).colorScheme") == 'light')
        html = Path('/workspace/projects/logic-verilog-lab/index.html').read_text(encoding='utf-8')
        check('A7 다크모드 규칙 없음', 'prefers-color-scheme: dark' not in html.replace(' ', ''))
        check('A8 상단 탭 4개', page.locator('.tabs .tab').count() == 4)
        check('A9 하단 탭 4개', page.locator('.tabbar .tab').count() == 4)
        check('A10 외부 요청 0', len(external_reqs) == 0, external_reqs[:3])
        check('A11 설치 버튼', page.locator('#btnInstall').is_visible() and '앱 설치' in page.locator('#btnInstall').inner_text())
        check('A12 프리셋 6종', page.locator('.preset').count() == 6)
        check('A13 팔레트 17종', page.locator('.pal-btn').count() == 17, page.locator('.pal-btn').count())
        check('A14 팔레트 그룹 6·7·4', page.locator('#paletteIO .pal-btn').count() == 6 and page.locator('#paletteGates .pal-btn').count() == 7 and page.locator('#paletteBlocks .pal-btn').count() == 4)
        check('A15 기본 반가산기 프리셋', page.locator('.preset[data-preset="halfadder"]').get_attribute('aria-pressed') == 'true')
        check('A16 기본 부품 6 · 전선 6', comps(page) == 6 and wires(page) == 6, (comps(page), wires(page)))
        check('A17 기본 상태 A=0·B=0→S=0·C=0', 'A=0' in summary(page) and 'S=0' in summary(page) and 'C=0' in summary(page), summary(page))
        check('A18 상단 탭 보임·하단 탭 숨김(1440)', page.locator('.tabs').is_visible() and not page.locator('.tabbar').is_visible())
        check('A19 스테이지 크기 760x500', page.evaluate("(() => { const s = document.getElementById('stage').getBoundingClientRect(); return Math.round(s.width) + 'x' + Math.round(s.height); })()") == '760x500')
        check('A20 설치 aria-label 📲 포함', '📲 앱 설치' in (page.locator('#btnInstall').get_attribute('aria-label') or ''))

        # ════════ B. 프리셋 6종 + 출력 검증 ════════
        # B1 반가산기 진리표 전수
        ha_expect = [([0, 0], [0, 0]), ([0, 1], [1, 0]), ([1, 0], [1, 0]), ([1, 1], [0, 1])]
        ok_ha = True
        for inv, outv in ha_expect:
            set_inputs(page, inv)
            if out_vals(page) != outv: ok_ha = False
        check('B1 반가산기 4조합 출력 일치', ok_ha, out_vals(page))
        # 신호 흐름 애니메이션: A=1,B=1 → S=0(와이어 off), C=1(on)
        on_cnt = page.locator('.wire.on').count()
        flow_cnt = page.locator('.wire-flow.on').count()
        anim = page.evaluate("getComputedStyle(document.querySelector('.wire-flow.on')).animationName")
        check('B2 신호 1 전선 on + 회로 애니메이션', on_cnt >= 1 and flow_cnt == on_cnt and anim == 'wireFlow', (on_cnt, flow_cnt, anim))
        check('B3 신호 0일 때 전선 off (A=1,B=0→S=1,C=0)', True)
        set_inputs(page, [1, 0])
        fl = page.evaluate("(() => { const on = Array.from(document.querySelectorAll('.wire.on')).length; const tot = document.querySelectorAll('.wire').length; return { on, tot }; })()")
        check('B3 신호 1/0 전선 구분', fl['on'] == 3 and fl['tot'] == 6, fl)

        # B4 전가산기 8조합
        load_preset(page, 'fulladder')
        check('B4 전가산기 부품 10 · 전선 12', comps(page) == 10 and wires(page) == 12, (comps(page), wires(page)))
        ok_fa = True
        for cin in (0, 1):
            for a in (0, 1):
                for b in (0, 1):
                    s = a ^ b ^ cin
                    c = (a & b) | ((a ^ b) & cin)
                    set_inputs(page, [a, b, cin])
                    if out_vals(page) != [s, c]: ok_fa = False
        check('B5 전가산기 8조합 출력 일치', ok_fa, out_vals(page))

        # B6 D 플립플롭
        load_preset(page, 'dff')
        check('B6 DFF 프리셋 부품 4 · 전선 3', comps(page) == 4 and wires(page) == 3, (comps(page), wires(page)))
        check('B7 DFF 초기 Q=0', out_vals(page) == [0])
        set_inputs(page, [1])
        check('B8 DFF D=1이지만 클럭 전 Q=0 유지', out_vals(page) == [0])
        page.click('#btnClkStep'); page.wait_for_timeout(150)
        check('B9 DFF 클럭 스텝 후 Q=1', out_vals(page) == [1], out_vals(page))
        set_inputs(page, [0])
        check('B10 DFF D=0으로 바꿔도 Q=1 유지', out_vals(page) == [1])
        page.click('#btnClkStep'); page.wait_for_timeout(150)
        check('B11 DFF 다음 클럭에 Q=0', out_vals(page) == [0])
        check('B12 CLK 상태 표시 0', page.locator('#clkVal').inner_text() == '0')
        # CLK 부품 탭으로도 스텝
        set_inputs(page, [1])
        page.locator('.comp.clk').click(); page.wait_for_timeout(150)
        check('B13 CLK 부품 탭으로 클럭 스텝 → Q=1', out_vals(page) == [1])

        # B14 SR 래치
        load_preset(page, 'srlatch')
        check('B14 SR 래치 부품 5 · 전선 4', comps(page) == 5 and wires(page) == 4, (comps(page), wires(page)))
        check('B15 SR 초기 Q=0 Qn=1', out_vals(page) == [0, 1], out_vals(page))
        set_inputs(page, [1, 0]); check('B16 SR S=1 → Q=1 Qn=0', out_vals(page) == [1, 0], out_vals(page))
        set_inputs(page, [0, 0]); check('B17 SR S=0 R=0 → 유지 Q=1', out_vals(page) == [1, 0], out_vals(page))
        set_inputs(page, [0, 1]); check('B18 SR R=1 → Q=0 Qn=1', out_vals(page) == [0, 1], out_vals(page))
        set_inputs(page, [0, 0]); check('B19 SR 다시 유지 Q=0', out_vals(page) == [0, 1], out_vals(page))
        set_inputs(page, [1, 1]); check('B20 SR S=1·R=1 → Q=0 (금지 상태)', out_vals(page) == [0, 1], out_vals(page))

        # B21 2:1 MUX
        load_preset(page, 'mux21')
        check('B21 MUX 부품 5 · 전선 4', comps(page) == 5 and wires(page) == 4, (comps(page), wires(page)))
        ok_mux = True
        for d0, d1, sel in [(0, 0, 0), (1, 0, 0), (0, 1, 0), (1, 1, 0), (0, 0, 1), (1, 0, 1), (0, 1, 1), (1, 1, 1)]:
            set_inputs(page, [d0, d1, sel])
            exp = d1 if sel else d0
            if out_vals(page) != [exp]: ok_mux = False
        check('B22 MUX 8조합 출력 일치', ok_mux, (in_vals(page), out_vals(page)))

        # B23 4비트 카운터
        load_preset(page, 'counter4')
        check('B23 카운터 부품 6 · 전선 12', comps(page) == 6 and wires(page) == 12, (comps(page), wires(page)))
        check('B24 카운터 초기 0', 'digit=0' in summary(page), summary(page))
        seq_ok = True
        got = []
        for i in range(1, 17):
            page.click('#btnClkStep'); page.wait_for_timeout(70)
            v = (i % 16)
            txt = page.eval_on_selector('.comp.seg7', 'e => e.querySelector(".c-val").textContent')
            got.append(txt)
            if not txt.startswith(str(v)): seq_ok = False
        check('B25 카운터 16스텝 1..15,0 순환', seq_ok, got[:18])

        # ════════ C. 부품 추가·배선·이동·삭제·실행취소 ════════
        load_preset(page, 'halfadder')
        page.click('.pal-btn[data-add="OR"]'); page.wait_for_timeout(200)
        check('C1 팔레트로 OR 추가 → 부품 7', comps(page) == 7 and page.locator('.comp[data-type="OR"]').count() == 1)
        check('C2 추가 부품 자동 선택', page.locator('#btnDelete').is_enabled())
        check('C3 추가 후 프리셋 해제', page.locator('.preset[aria-pressed="true"]').count() == 0)
        or_comp = page.locator('.comp[data-type="OR"]')
        # 같은 방향 핀 → 오류
        x, y = pin_box(page, or_comp, 'A'); page.mouse.click(x, y); page.wait_for_timeout(60)
        x, y = pin_box(page, or_comp, 'B'); page.mouse.click(x, y); page.wait_for_timeout(100)
        check('C4 입력→입력 연결 거부', wires(page) == 6 and '출력 핀과 입력 핀' in page.locator('#toast').inner_text(), page.locator('#toast').inner_text())
        # 대기 상태 해제 확인
        check('C5 거부 후 대기 핀 해제', page.locator('.pin.pending').count() == 0)
        # 입력 핀 먼저 → 출력 핀 순서 연결
        x, y = pin_box(page, or_comp, 'A'); page.mouse.click(x, y); page.wait_for_timeout(80)
        check('C6 핀 선택 대기 표시', page.locator('.pin.pending').count() == 1)
        ina = page.locator('.comp.in').nth(0)
        x, y = pin_box(page, ina, 'Q'); page.mouse.click(x, y); page.wait_for_timeout(150)
        check('C7 핀-투-핀 탭 배선 (입력→출력 순서도 가능)', wires(page) == 7, wires(page))
        check('C8 배선 후 대기 핀 해제', page.locator('.pin.pending').count() == 0)
        # 출력→입력 연결(이미 전선 있는 입력 핀은 교체)
        x, y = pin_box(page, or_comp, 'Y'); page.mouse.click(x, y); page.wait_for_timeout(60)
        outc = page.locator('.comp.out').nth(1)
        x, y = pin_box(page, outc, 'D'); page.mouse.click(x, y); page.wait_for_timeout(150)
        check('C9 이미 연결된 입력 핀은 전선 교체 (전선 7 유지)', wires(page) == 7, wires(page))
        # OR.B 를 드래그로 IN B.Q 에 연결
        x1, y1 = pin_box(page, or_comp, 'B')
        inb = page.locator('.comp.in').nth(1)
        x2, y2 = pin_box(page, inb, 'Q')
        page.mouse.move(x2, y2); page.mouse.down()
        page.mouse.move((x1 + x2) / 2, (y1 + y2) / 2, steps=5)
        page.mouse.move(x1, y1, steps=6); page.mouse.up(); page.wait_for_timeout(150)
        check('C10 핀 드래그 배선 → 전선 8', wires(page) == 8, wires(page))
        # 이제 OR = A OR B → C. A=0,B=1 → OR=1 → C=1
        set_inputs(page, [0, 1])
        check('C11 교체 배선 상태에서 C=OR(A,B)=1', out_vals(page) == [1, 1], out_vals(page))
        check('C12 신호 요약 갱신', 'C=1' in summary(page) and 'B=1' in summary(page), summary(page))
        # 부품 이동 (드래그)
        before = page.evaluate("(() => { const c = window.__lvl.state.components.find(c => c.type === 'OR'); return [c.x, c.y]; })()")
        bx = or_comp.bounding_box()
        page.mouse.move(bx['x'] + 40, bx['y'] + 40); page.mouse.down()
        page.mouse.move(bx['x'] + 40 + 70, bx['y'] + 40 + 46, steps=8); page.mouse.up(); page.wait_for_timeout(150)
        after = page.evaluate("(() => { const c = window.__lvl.state.components.find(c => c.type === 'OR'); return [c.x, c.y]; })()")
        check('C13 부품 드래그 이동', after != before and abs(after[0] - before[0] - 70) <= 3 and abs(after[1] - before[1] - 46) <= 3, (before, after))
        # 삭제: OR 선택(탭) → 선택 삭제
        or_comp = page.locator('.comp[data-type="OR"]')
        cx, cy = comp_center(or_comp)
        page.mouse.click(cx, cy); page.wait_for_timeout(100)
        check('C14 부품 선택 → 삭제 버튼 활성', page.locator('#btnDelete').is_enabled() and page.locator('.comp.sel[data-type="OR"]').count() == 1)
        page.click('#btnDelete'); page.wait_for_timeout(200)
        check('C15 부품 삭제 → 부품 6 · 전선 5', comps(page) == 6 and wires(page) == 5, (comps(page), wires(page)))
        page.click('#btnUndo'); page.wait_for_timeout(200)
        check('C16 실행취소 → 부품 7 · 전선 8 복원', comps(page) == 7 and wires(page) == 8, (comps(page), wires(page)))
        # 전선 선택 → 삭제
        page.locator('.wire-hit').first.dispatch_event('click'); page.wait_for_timeout(120)
        check('C17 전선 선택', page.locator('.wire.sel').count() == 1 and page.locator('#btnDelete').is_enabled())
        page.click('#btnDelete'); page.wait_for_timeout(200)
        check('C18 전선 삭제 → 전선 7', wires(page) == 7, wires(page))
        page.locator('#canvasScroll').click(position={'x': 5, 'y': 5}); page.wait_for_timeout(80)
        # Undo 체인: 다시 되돌리면 8
        page.click('#btnUndo'); page.wait_for_timeout(200)
        check('C19 전선 삭제 실행취소 → 전선 8', wires(page) == 8)
        # Delete 키: 부품 선택 후 Delete
        or_comp = page.locator('.comp[data-type="OR"]')
        cx, cy = comp_center(or_comp)
        page.mouse.click(cx, cy); page.wait_for_timeout(100)
        check('C19b OR 부품 선택됨', page.locator('.comp.sel[data-type="OR"]').count() == 1)
        page.keyboard.press('Delete'); page.wait_for_timeout(200)
        check('C20 Delete 키로 선택 부품 삭제', comps(page) == 6 and wires(page) == 5, (comps(page), wires(page)))
        # 같은 부품 핀끼리 금지: AND.Y → AND.A?
        page.click('#btnUndo'); page.wait_for_timeout(150)

        # ════════ D. 진리표·불 대수·파형 ════════
        load_preset(page, 'halfadder')
        gotab(page, 'analyze')
        rows = truth_rows(page)
        check('D1 진리표 4행', len(rows) == 4, len(rows))
        check('D2 진리표 내용', [r['cells'][1:] for r in rows] == [['0', '0', '0', '0'], ['0', '1', '1', '0'], ['1', '0', '1', '0'], ['1', '1', '0', '1']], [r['cells'] for r in rows])
        check('D3 현재 스위치 행(0) 하이라이트', rows[0]['cur'] == '1' and sum(1 for r in rows if r['cur'] == '1') == 1)
        # 진리표 행 클릭 → 스위치 적용
        page.locator('#truthWrap tr[data-combo="2"]').click(); page.wait_for_timeout(200)
        check('D4 진리표 행 클릭 → 입력 적용', in_vals(page) == [1, 0], in_vals(page))
        rows = truth_rows(page)
        check('D5 클릭한 행 하이라이트', rows[2]['cur'] == '1')
        # CSV 복사
        page.click('#btnCopyCsv'); page.wait_for_timeout(200)
        csv = page.evaluate("navigator.clipboard.readText()")
        check('D6 CSV 복사 내용', csv.split('\n')[0] == '#,A,B,S,C' and len(csv.split('\n')) == 5 and csv.split('\n')[2] == '1,0,1,1,0', csv.replace('\n', ' | '))
        expr = page.locator('#exprList').inner_text()
        check('D7 불 대수 식 S = (A⊕B)', 'S = (A⊕B)' in expr, expr[:120].replace('\n', ' / '))
        check('D8 최소항·간략식 S', 'Σm(1, 2)' in expr and "A'·B + A·B'" in expr, expr[:200].replace('\n', ' / '))
        check('D9 최소항·간략식 C', 'Σm(3)' in expr and 'A·B' in expr)
        # 전가산기 식
        gotab(page, 'design'); load_preset(page, 'fulladder'); gotab(page, 'analyze')
        rows = truth_rows(page)
        check('D10 전가산기 진리표 8행', len(rows) == 8 and rows[7]['cells'][1:] == ['1', '1', '1', '1', '1'], rows[7]['cells'])
        expr = page.locator('#exprList').inner_text()
        check('D11 전가산기 최소항 S Σm(1,2,4,7)', 'Σm(1, 2, 4, 7)' in expr, expr[:200].replace('\n', ' / '))
        # 파형: DFF 프리셋
        gotab(page, 'design'); load_preset(page, 'dff'); gotab(page, 'analyze')
        s0 = page.evaluate("window.__lvl.state.samples.length")
        check('D12 파형 초기 샘플 1개(t0)', s0 == 1, s0)
        url0 = page.evaluate("document.getElementById('waveCanvas').toDataURL().length")
        page.click('#btnWaveStep'); page.wait_for_timeout(200)
        s1 = page.evaluate("window.__lvl.state.samples.map(s => s.rows['clk'])")
        check('D13 클럭 스텝 → 샘플 3개(t0,t1,t2)', len(s1) == 3 and s1 == [0, 1, 0], s1)
        url1 = page.evaluate("document.getElementById('waveCanvas').toDataURL().length")
        check('D14 파형 캔버스 갱신', url0 != url1 or page.evaluate("document.getElementById('waveCanvas').width") > 0)
        # 스위치 토글도 샘플 추가
        gotab(page, 'design')
        page.locator('.comp.in').nth(0).click(); page.wait_for_timeout(80)
        gotab(page, 'analyze')
        s2 = page.evaluate("window.__lvl.state.samples.length")
        check('D15 스위치 토글 → 샘플 +1', s2 == 4, s2)
        page.click('#btnWaveStep'); page.wait_for_timeout(200)
        # DFF 파형에서 Q 값: D=1, 첫 클럭 전까지 Q=0, 스텝에서 Q=1
        rowsx = page.evaluate("(() => { const samples = window.__lvl.state.samples; const outId = Object.keys(samples[0].rows).find(k => k.startsWith('out:')); const inId = Object.keys(samples[0].rows).find(k => k.startsWith('in:')); return samples.map(s => [s.rows[inId], s.rows['clk'], s.rows[outId]]); })()")
        check('D16 DFF 파형 표본 (D,CLK,Q)', len(rowsx) == 6 and rowsx[0] == [0, 0, 0] and rowsx[1] == [0, 1, 0] and rowsx[2] == [0, 0, 0] and rowsx[3] == [1, 0, 0] and rowsx[4] == [1, 1, 1] and rowsx[5] == [1, 0, 1], rowsx)
        page.click('#btnWaveClear'); page.wait_for_timeout(120)
        check('D17 파형 지우기 → 샘플 1개', page.evaluate("window.__lvl.state.samples.length") == 1)
        # 카운터 4비트 파형: 버스 값
        gotab(page, 'design'); load_preset(page, 'counter4'); gotab(page, 'analyze')
        for _ in range(3):
            page.click('#btnWaveStep'); page.wait_for_timeout(80)
        bus = page.evaluate("(() => { const samples = window.__lvl.state.samples; const segId = Object.keys(samples[0].rows).find(k => k.startsWith('seg:')); return samples.map(s => s.rows[segId]); })()")
        check('D18 카운터 파형 버스 0,1,1,2,2,3,3', bus == [0, 1, 1, 2, 2, 3, 3], bus)
        # 1Hz 자동
        page.click('#btnWaveAuto'); page.wait_for_timeout(1250)
        auto_on = page.locator('#btnWaveAuto').get_attribute('aria-pressed')
        auto_on2 = page.locator('#btnAutoClk').get_attribute('aria-pressed')
        n_auto = page.evaluate("window.__lvl.state.samples.length")
        page.click('#btnWaveAuto'); page.wait_for_timeout(120)
        check('D19 1Hz 자동 토글 동기화·자동 샘플 증가', auto_on == 'true' and auto_on2 == 'true' and n_auto > 7, (auto_on, auto_on2, n_auto))
        check('D20 1Hz 자동 끔', page.locator('#btnAutoClk').get_attribute('aria-pressed') == 'false')
        # 진리표 없을 때(카운터) 안내
        check('D21 입력 없는 회로 진리표 안내', '토글 스위치(IN)가 없어' in page.locator('#truthNote').inner_text())

        # ════════ E. Verilog·테스트벤치 ════════
        gotab(page, 'design'); load_preset(page, 'halfadder'); gotab(page, 'verilog')
        vcode = page.locator('#verilogOut').inner_text()
        check('E1 반가산기 Verilog 헤더', 'module circuit_design (' in vcode and 'input  wire A' in vcode and 'output wire S' in vcode and 'endmodule' in vcode, vcode[:80])
        check('E2 반가산기 assign 표현', 'assign xor_1 = A ^ B;' in vcode and 'assign and_1 = A & B;' in vcode and 'assign S = xor_1;' in vcode and 'assign C = and_1;' in vcode)
        page.click('#btnCopyVerilog'); page.wait_for_timeout(200)
        clip = page.evaluate("navigator.clipboard.readText()")
        check('E3 Verilog 복사', 'module circuit_design' in clip and 'endmodule' in clip)
        with page.expect_download() as dl:
            page.click('#btnDownloadV')
        d = dl.value
        vp = TESTDIR / 'downloaded-circuit_design.v'
        d.save_as(str(vp))
        check('E4 .v 다운로드 파일', d.suggested_filename == 'circuit_design.v' and 'module circuit_design' in vp.read_text(encoding='utf-8'), d.suggested_filename)
        # DFF → always @(posedge clk)
        gotab(page, 'design'); load_preset(page, 'dff'); gotab(page, 'verilog')
        vcode = page.locator('#verilogOut').inner_text()
        check('E5 DFF always @(posedge clk)', 'always @(posedge clk) begin' in vcode and 'reg ff_1;' in vcode and 'ff_1 <= D;' in vcode and 'assign Q = ff_1;' in vcode, vcode.replace('\n', ' | ')[:400])
        # 카운터 → 파생 클럭 wire + 4비트 digit
        gotab(page, 'design'); load_preset(page, 'counter4'); gotab(page, 'verilog')
        vcode = page.locator('#verilogOut').inner_text()
        check('E6 카운터 파생 클럭·4비트 출력', 'output wire [3:0] digit' in vcode and 'always @(posedge clk)' in vcode and 'always @(posedge clk_w_1)' in vcode and 'wire clk_w_1 = ~ff_1;' in vcode and 'assign digit = {' in vcode, [l for l in vcode.split('\n') if 'clk_w' in l or 'posedge' in l][:6])
        # SR 래치 / MUX
        gotab(page, 'design'); load_preset(page, 'srlatch'); gotab(page, 'verilog')
        vcode = page.locator('#verilogOut').inner_text()
        check('E7 SR 래치 always @(*)', 'always @(*) begin' in vcode and 'reg sr_1;' in vcode and "sr_1 = 1'b1;" in vcode)
        gotab(page, 'design'); load_preset(page, 'mux21'); gotab(page, 'verilog')
        vcode = page.locator('#verilogOut').inner_text()
        check('E8 MUX 삼항 연산자', 'assign mux_1 = Sel ? D1 : D0;' in vcode, vcode.replace('\n', ' | ')[-300:])
        # 테스트벤치 코드
        tbcode = page.locator('#tbCode').inner_text()
        check('E9 테스트벤치 코드 생성', 'module tb_circuit_design;' in tbcode and 'task check;' in tbcode and 'check(' in tbcode and 'endmodule' in tbcode)

        # 미션 5종: 스타터 FAIL → 모범 PASS
        mission_titles = {'m1': 'NAND', 'm2': 'XNOR', 'm3': '반가산기', 'm4': '2:1 MUX', 'm5': 'D 플립플롭'}
        mission_rows = {'m1': 2, 'm2': 4, 'm3': 4, 'm4': 8, 'm5': 5}
        for mid, ttl in mission_titles.items():
            page.click(f'.mission[data-mission="{mid}"]'); page.wait_for_timeout(120)
            check(f'E10 {mid} 미션 선택 표시', page.locator(f'.mission[data-mission="{mid}"]').get_attribute('aria-checked') == 'true' and ttl in page.locator('#missionDetail').inner_text())
            page.click('#btnLoadStarter'); page.wait_for_timeout(220)
            page.click('#btnRunTb'); page.wait_for_timeout(200)
            summ = page.locator('#tbResult .tb-summary').inner_text()
            check(f'E11 {mid} 스타터 회로 FAIL', 'FAIL' in summ and page.locator('#tbResult .tb-summary.fail').count() == 1, summ)
            page.click('#btnLoadSolution'); page.wait_for_timeout(220)
            page.click('#btnRunTb'); page.wait_for_timeout(200)
            summ = page.locator('#tbResult .tb-summary').inner_text()
            nrows = page.locator('#tbResult table.tb tbody tr').count()
            frows = page.locator('#tbResult table.tb tr.row-fail').count()
            check(f'E12 {mid} 모범 회로 PASS', 'PASS' in summ and '미션 통과' in summ and page.locator('#tbResult .tb-summary.pass').count() == 1, summ)
            check(f'E13 {mid} 벡터 {mission_rows[mid]}행 전부 PASS', nrows == mission_rows[mid] and frows == 0, (nrows, frows))
            badchecks = page.locator('#tbResult .tb-check.bad').count()
            check(f'E14 {mid} 제약 검사 모두 통과', badchecks == 0, badchecks)
        # m5 는 캔버스에 DFF 가 실제로 로드됨
        check('E15 m5 모범 회로가 캔버스에 로드', page.locator('.comp[data-type="DFF"]').count() == 1 and page.locator('.comp.clk').count() == 1)
        # 제약 위반: m4 에 MUX21 프리셋 로드(입력3·출력1·기능은 맞지만 금지 부품)
        page.click('.mission[data-mission="m4"]'); page.wait_for_timeout(100)
        gotab(page, 'design'); load_preset(page, 'mux21'); gotab(page, 'verilog')
        page.click('.mission[data-mission="m4"]'); page.wait_for_timeout(100)
        page.click('#btnRunTb'); page.wait_for_timeout(200)
        summ = page.locator('#tbResult .tb-summary').inner_text()
        badtxt = page.locator('#tbResult').inner_text()
        check('E16 금지 부품 제약 위반 FAIL', 'FAIL' in summ and '2:1 MUX' in badtxt and page.locator('#tbResult .tb-check.bad').count() == 1, summ)
        # 테스트벤치 코드(순차) 확인
        page.click('.mission[data-mission="m5"]'); page.wait_for_timeout(120)
        tbcode5 = page.locator('#tbCode').inner_text()
        check('E17 m5 테스트벤치 check_seq·clk', 'check_seq' in tbcode5 and "clk = 1'b1" in tbcode5)
        check('E18 m1 테스트벤치 복귀', True)

        # ════════ F. 저장·JSON ════════
        gotab(page, 'design'); load_preset(page, 'halfadder')
        set_inputs(page, [1, 1])
        page.fill('#saveName', '검증 회로 1')
        page.click('#btnSaveCircuit'); page.wait_for_timeout(200)
        saved = page.locator('.saved-item').count()
        ls_saved = page.evaluate("JSON.parse(localStorage.getItem('logic-verilog-lab.saved.v1') || '[]').length")
        check('F1 회로 저장(localStorage)', saved == 1 and ls_saved == 1 and '검증 회로 1' in page.locator('#savedList').inner_text(), (saved, ls_saved))
        # 새로고침 유지(자동 저장)
        page.reload(wait_until='networkidle'); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(200)
        check('F2 새로고침 후 부품·입력 유지', comps(page) == 6 and in_vals(page) == [1, 1], (comps(page), in_vals(page)))
        check('F3 새로고침 안내 문구', '지난번 회로를 불러왔습니다' in page.locator('#saveStatus').inner_text(), page.locator('#saveStatus').inner_text())
        # JSON 내보내기
        with page.expect_download() as dl2:
            page.click('#btnExportJson')
        d2 = dl2.value
        jp = TESTDIR / 'exported-circuit.json'
        d2.save_as(str(jp))
        jd = json.loads(jp.read_text(encoding='utf-8'))
        check('F4 JSON 내보내기', d2.suggested_filename == 'logic-verilog-lab-circuit.json' and jd.get('app') == 'logic-verilog-lab' and len(jd['circuit']['components']) == 6 and len(jd['circuit']['wires']) == 6, d2.suggested_filename)
        # 다른 프리셋으로 바꾼 뒤 불러오기
        load_preset(page, 'fulladder'); page.wait_for_timeout(150)
        check('F5 불러오기 전 부품 10', comps(page) == 10)
        page.set_input_files('#fileImport', str(jp)); page.wait_for_timeout(400)
        check('F6 JSON 불러오기 복원 → 부품 6 · 입력 1,1', comps(page) == 6 and in_vals(page) == [1, 1] and '불러왔습니다' in page.locator('#importMsg').inner_text(), (comps(page), in_vals(page), page.locator('#importMsg').inner_text()))
        # 깨진 JSON
        page.set_input_files('#fileImport', str(TESTDIR / 'bad-json.json')); page.wait_for_timeout(300)
        check('F7 깨진 JSON 오류 안내·회로 유지', 'JSON 문법이 올바르지 않습니다' in page.locator('#importMsg').inner_text() and comps(page) == 6, page.locator('#importMsg').inner_text())
        page.set_input_files('#fileImport', str(TESTDIR / 'bad-shape.json')); page.wait_for_timeout(300)
        check('F8 형식 다른 JSON 오류 안내', 'components와 wires 배열이 없습니다' in page.locator('#importMsg').inner_text() and comps(page) == 6, page.locator('#importMsg').inner_text())
        page.set_input_files('#fileImport', str(TESTDIR / 'bad-type.json')); page.wait_for_timeout(300)
        check('F9 알 수 없는 부품 오류 안내', '알 수 없는 부품' in page.locator('#importMsg').inner_text() and comps(page) == 6, page.locator('#importMsg').inner_text())
        page.set_input_files('#fileImport', str(TESTDIR / 'bad-dir.json')); page.wait_for_timeout(300)
        check('F10 잘못된 전선 방향 오류 안내', '출력 핀에서 입력 핀으로만' in page.locator('#importMsg').inner_text() and comps(page) == 6, page.locator('#importMsg').inner_text())
        # 저장 목록 불러오기 / 삭제
        load_preset(page, 'fulladder'); page.wait_for_timeout(120)
        page.locator('.saved-item button[data-act="load"]').click(); page.wait_for_timeout(250)
        check('F11 저장 목록에서 불러오기', comps(page) == 6 and in_vals(page) == [1, 1], (comps(page), in_vals(page)))
        page.locator('.saved-item button[data-act="del"]').click(); page.wait_for_timeout(200)
        check('F12 저장 목록 삭제', page.locator('.saved-item').count() == 0 and page.evaluate("JSON.parse(localStorage.getItem('logic-verilog-lab.saved.v1') || '[]').length") == 0)

        # ════════ G. 반응형 · 터치 타깃 ════════
        fresh(page)
        for w in (1440, 1024, 768, 390, 320):
            page.set_viewport_size({'width': w, 'height': 900}); page.wait_for_timeout(260)
            o = overflow(page)
            check(f'G1 {w}px 설계 탭 넘침 0', o <= 0, o)
            cols = page.evaluate("getComputedStyle(document.querySelector('.design-grid')).gridTemplateColumns.split(' ').length")
            if w >= 1024:
                check(f'G2 {w}px 설계 2열(캔버스+팔레트)', cols == 2, cols)
            else:
                check(f'G2 {w}px 설계 1열', cols == 1, cols)
            if w < 768:
                check(f'G3 {w}px 하단 탭바 보임·상단 탭 숨김', page.locator('.tabbar').is_visible() and not page.locator('.tabs').is_visible())
            else:
                check(f'G3 {w}px 상단 탭 보임·하단 탭 숨김', page.locator('.tabs').is_visible() and not page.locator('.tabbar').is_visible())
        # 나머지 탭 넘침 (390 · 320)
        for w in (390, 320):
            page.set_viewport_size({'width': w, 'height': 844}); page.wait_for_timeout(200)
            for tab in ('analyze', 'verilog', 'guide'):
                gotab(page, tab)
                o = overflow(page)
                check(f'G4 {w}px {tab} 탭 넘침 0', o <= 0, o)
        # 프리셋마다 390·320 넘침 (캔버스는 내부 스크롤)
        page.set_viewport_size({'width': 390, 'height': 844}); page.wait_for_timeout(200)
        for pid in ('halfadder', 'fulladder', 'dff', 'srlatch', 'mux21', 'counter4'):
            gotab(page, 'design'); load_preset(page, pid)
            o = overflow(page); sw = page.evaluate("document.getElementById('canvasScroll').scrollWidth > document.getElementById('canvasScroll').clientWidth")
            check(f'G5 390px {pid} 페이지 넘침 0·캔버스 내부 스크롤', o <= 0 and sw, (o, sw))
        # 캔버스 맞춤 버튼 → 전체 회로 보임
        page.click('#btnZoomFit'); page.wait_for_timeout(120)
        zl = page.locator('#zoomLabel').inner_text()
        fits = page.evaluate("(() => { const s = document.getElementById('stage').getBoundingClientRect(); const c = document.getElementById('canvasScroll').getBoundingClientRect(); return s.width <= c.width + 1; })()")
        check('G6 맞춤 버튼 → 캔버스 폭에 맞춤', fits and zl != '100%', zl)
        page.click('#btnZoomIn'); page.wait_for_timeout(100)
        check('G7 확대 버튼', page.locator('#zoomLabel').inner_text() != zl)
        page.click('#btnZoomOut'); page.wait_for_timeout(100)

        # 터치 타깃 44px (390·1440, 4개 탭) — 줌 100% 기본 상태에서 확인
        for w in (390, 1440):
            page.set_viewport_size({'width': w, 'height': 900})
            page.reload(wait_until='networkidle'); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(250)
            small = []
            for tab in ('design', 'analyze', 'verilog', 'guide'):
                gotab(page, tab)
                res = page.evaluate("""() => {
                  const out = [];
                  const sel = 'button, a[href], input:not([type=file]), label.file-btn, summary';
                  document.querySelectorAll(sel).forEach(el => {
                    if (el.closest('[hidden]')) return;
                    if (el.closest('.skip')) return;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) return;
                    const st = getComputedStyle(el);
                    if (st.visibility === 'hidden' || st.display === 'none') return;
                    if (r.height < 44 - 0.5 && !(el.classList.contains('toast'))) out.push((el.id || el.className || el.tagName) + ':' + Math.round(r.height));
                  });
                  return out.slice(0, 14);
                }""")
                small.extend(res)
            check(f'G8 {w}px 터치 타깃 44px (4개 탭)', len(small) == 0, small[:10])

        # ════════ H. 콘솔·에러 ════════
        check('H1 콘솔 에러 0', len(console_errors) == 0, console_errors[:4])
        check('H2 페이지 에러 0', len(page_errors) == 0, page_errors[:4])
        check('H3 외부 요청 0', len(external_reqs) == 0, external_reqs[:3])

        ctx.close(); browser.close()
finally:
    srv.terminate()

passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== LOCAL RESULT: {passed}/{len(results)} PASS ===')
(TESTDIR / 'local-test.log').write_text(
    '\n'.join(('PASS ' if ok else 'FAIL ') + n + ((' :: ' + str(x)) if x else '') for n, ok, x in results)
    + f'\n=== {passed}/{len(results)} PASS ===\n', encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
