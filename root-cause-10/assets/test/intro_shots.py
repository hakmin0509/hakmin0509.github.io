#!/usr/bin/env python3
"""소개 페이지(intro.html)용 실제 앱 스크린샷 촬영"""
import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path('/workspace/projects'); PORT = 8825
BASE = f'http://127.0.0.1:{PORT}/root-cause-10/'
OUT = Path('/workspace/projects/root-cause-10/assets/intro'); OUT.mkdir(parents=True, exist_ok=True)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)


def blur(pg):
    try:
        pg.evaluate("document.activeElement && document.activeElement.blur && document.activeElement.blur(); void 0")
    except Exception:
        pass


def hide_toast(pg):
    pg.evaluate("document.getElementById('toast').classList.remove('show'); void 0")


def scroll_to(pg, el_id):
    pg.evaluate("(id) => { const de = document.documentElement; de.style.scrollBehavior = 'auto'; const el = document.getElementById(id); if (el) el.scrollIntoView({block:'start'}); window.scrollBy(0, -70); de.style.scrollBehavior = ''; }", el_id)
    pg.wait_for_timeout(250)


try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        # ── 데스크톱 1440 ──
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(BASE, wait_until='networkidle'); pg.wait_for_timeout(300)
        pg.click('.preset[data-preset="mold"]'); pg.wait_for_timeout(450)
        hide_toast(pg); pg.wait_for_timeout(120)
        blur(pg); pg.screenshot(path=str(OUT / 'shot-hero-1440.png'))
        # 메모·마스킹 영역
        scroll_to(pg, 'memoCard'); hide_toast(pg)
        blur(pg); pg.screenshot(path=str(OUT / 'shot-mask-1440.png'))
        # 틀 선택기
        scroll_to(pg, 'frameworkCard'); hide_toast(pg)
        blur(pg); pg.screenshot(path=str(OUT / 'shot-picker-1440.png'))

        # 8D 빌더
        pg.click('#btnGoBuilder'); pg.wait_for_timeout(450); hide_toast(pg)
        blur(pg); pg.screenshot(path=str(OUT / 'shot-builder-8d-1440.png'))

        # FMEA
        pg.click('.tabs .tab[data-tab="start"]'); pg.wait_for_timeout(200)
        pg.click('.fw-card[data-fw="fmea"]'); pg.wait_for_timeout(150)
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(350)
        fmea = [('줄눈 벌어짐', '결로수 유입, 곰팡이 재발', '창호 줄눈 상태 미점검', '8', '5', '3'),
                ('시공 당일 습도 높음', '코팅 접착 불량', '습도 측정 절차 없음', '7', '4', '4'),
                ('배수구 막힘', '물 고임, 악취', '배수 점검 누락', '4', '3', '2')]
        for i, (m, e, c, s, o, d) in enumerate(fmea):
            pg.fill(f'#f-fmea-mode-{i}', m); pg.fill(f'#f-fmea-effect-{i}', e); pg.fill(f'#f-fmea-cause-{i}', c)
            pg.fill(f'#f-fmea-s-{i}', s); pg.fill(f'#f-fmea-o-{i}', o); pg.fill(f'#f-fmea-d-{i}', d)
        pg.wait_for_timeout(300); hide_toast(pg)
        scroll_to(pg, 'builderForm')
        blur(pg); pg.screenshot(path=str(OUT / 'shot-fmea-1440.png'))

        # 파레토
        pg.click('.tabs .tab[data-tab="start"]'); pg.wait_for_timeout(200)
        pg.click('.fw-card[data-fw="pareto"]'); pg.wait_for_timeout(150)
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(350)
        pdata = [('줄눈 벌어짐', 10), ('습도 미측정', 6), ('배수구 막힘', 4), ('재료 불량', 2), ('기타', 1)]
        for i, (nm, ct) in enumerate(pdata):
            pg.fill(f'#f-pareto-name-{i}', nm); pg.fill(f'#f-pareto-count-{i}', str(ct))
        pg.wait_for_timeout(350); hide_toast(pg)
        scroll_to(pg, 'builderForm')
        blur(pg); pg.screenshot(path=str(OUT / 'shot-pareto-1440.png'))

        # 사전 부검(경고 상태)
        pg.click('.tabs .tab[data-tab="start"]'); pg.wait_for_timeout(200)
        pg.click('.fw-card[data-fw="premortem"]'); pg.wait_for_timeout(300); hide_toast(pg)
        scroll_to(pg, 'whenCard')
        blur(pg); pg.screenshot(path=str(OUT / 'shot-premortem-warn-1440.png'))

        # AI 명령문 (mold 프리셋 + 8D)
        pg.click('.preset[data-preset="mold"]'); pg.wait_for_timeout(350)
        pg.click('.tabs .tab[data-tab="prompt"]'); pg.wait_for_timeout(400); hide_toast(pg)
        blur(pg); pg.screenshot(path=str(OUT / 'shot-prompt-1440.png'))

        # 틀 사전
        pg.click('.tabs .tab[data-tab="guide"]'); pg.wait_for_timeout(400); hide_toast(pg)
        blur(pg); pg.screenshot(path=str(OUT / 'shot-guide-1440.png'))

        # 인쇄 미리보기 (A4)
        pg.click('.tabs .tab[data-tab="builder"]'); pg.wait_for_timeout(350)
        pg.evaluate("window.print = function(){}; 0")
        pg.click('#btnPrint'); pg.wait_for_timeout(200)
        pg.emulate_media(media='print'); pg.wait_for_timeout(200)
        pdf_bytes = pg.pdf(prefer_css_page_size=True, print_background=True)
        import fitz
        doc = fitz.open(stream=pdf_bytes, filetype='pdf')
        pix = doc[0].get_pixmap(matrix=fitz.Matrix(2.0, 2.0))
        pix.save(str(OUT / 'shot-print-a4.png'))
        doc.close()
        pg.emulate_media(media='screen')

        # ── 모바일 390 ──
        m = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=1)
        mp = m.new_page()
        mp.on('pageerror', lambda e: errs.append('m:' + str(e)))
        mp.goto(BASE, wait_until='networkidle'); mp.wait_for_timeout(300)
        mp.click('.preset[data-preset="study"]'); mp.wait_for_timeout(400); hide_toast(mp)
        mp.screenshot(path=str(OUT / 'shot-mobile-start-390.png'))
        mp.click('.tabbar .tab[data-tab="builder"]'); mp.wait_for_timeout(400); hide_toast(mp)
        mp.screenshot(path=str(OUT / 'shot-mobile-builder-390.png'))
        mp.click('.tabbar .tab[data-tab="prompt"]'); mp.wait_for_timeout(400); hide_toast(mp)
        mp.screenshot(path=str(OUT / 'shot-mobile-prompt-390.png'))
        print('errors:', errs)
        b.close()
finally:
    srv.terminate()
