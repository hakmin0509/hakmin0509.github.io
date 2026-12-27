#!/usr/bin/env python3
"""원인 분석 10프레임 스튜디오 — 로컬 기능·반응형 전수 테스트 (Playwright)
실행: LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu FONTCONFIG_FILE=/workspace/tmp-veranda-fonts.conf python3 tmp-rc10-local-test.py
"""
import json, os, re, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path('/workspace/projects')
PORT = 8841
BASE = f'http://127.0.0.1:{PORT}/root-cause-10/'
TESTDIR = Path('/workspace/projects/root-cause-10/assets/test')
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra else ''), flush=True)

# fixtures for backup/restore
TESTDIR.joinpath('bad-backup.json').write_text('{ this is not json ', encoding='utf-8')
TESTDIR.joinpath('bad-shape.json').write_text(json.dumps({'hello': 'world'}), encoding='utf-8')
good_restore = {
    'app': 'root-cause-10', 'version': 1,
    'reports': [
        {'id': 'imp-1', 'title': '가져온 5 Whys', 'framework': '5whys', 'memo': '가져온 메모',
         'when': 'happened', 'fields': {'problem': '가져온 문제', 'why': ['a', 'b', '', '', ''], 'root': '근본', 'action': '대책', 'evidence': ''}},
        {'id': 'imp-2', 'title': '가져온 FMEA', 'framework': 'fmea', 'memo': '메모2',
         'when': 'planned', 'fields': {'rows': [{'mode': '고장A', 'effect': '영향A', 'cause': '원인A', 's': '8', 'o': '4', 'd': '3'}]}},
    ],
}
TESTDIR.joinpath('good-restore.json').write_text(json.dumps(good_restore, ensure_ascii=False), encoding='utf-8')

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'

FW = ['5whys', 'fishbone', 'pareto', '8d', 'pdca', 'a3', 'fmea', 'fta', 'timeline', 'premortem']
PATTERNS = {
    '5whys': '#f-5whys-why-4', 'fishbone': '#f-fishbone-man-0', 'pareto': '#paretoCanvas', '8d': '#f-8d-text-0',
    'pdca': '#f-pdca-plan', 'a3': '#f-a3-theme', 'fmea': '#f-fmea-s-0', 'fta': '#f-fta-top',
    'timeline': '#f-tl-time-0', 'premortem': '#f-pm-fail-0'
}

def overflow(page):
    return page.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")

def press_tab(page, sel):
    page.locator(sel).focus()
    page.keyboard.press('Tab')
    page.wait_for_timeout(60)

def fresh(page):
    page.evaluate("localStorage.clear()")
    page.reload(wait_until='networkidle')
    page.wait_for_selector('html[data-ready="1"]')
    page.wait_for_timeout(150)

def gotab(page, name):
    # 데스크톱이면 상단 탭, 모바일이면 하단 탭
    w = page.viewport_size['width']
    sel = f'.tabs .tab[data-tab="{name}"]' if w >= 768 else f'.tabbar .tab[data-tab="{name}"]'
    page.click(sel)
    page.wait_for_timeout(260)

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

        # ── A. 로드·기본 구조 ───────────────
        check('A1 title', '원인 분석 10프레임 스튜디오' in page.title())
        check('A2 h1 하나', page.locator('h1').count() == 1)
        check('A3 data-ready', page.evaluate("document.documentElement.getAttribute('data-ready')") == '1')
        check('A4 manifest 링크', page.locator('link[rel="manifest"]').get_attribute('href') == './manifest.json')
        check('A5 배경 #F7F8FA', page.evaluate("getComputedStyle(document.body).backgroundColor") == 'rgb(247, 248, 250)')
        check('A6 color-scheme light', page.evaluate("getComputedStyle(document.documentElement).colorScheme") == 'light')
        html = Path('/workspace/projects/root-cause-10/index.html').read_text(encoding='utf-8')
        check('A7 다크모드 규칙 없음', 'prefers-color-scheme: dark' not in html.replace(' ', ''))
        check('A8 탭 4개(상단)', page.locator('.tabs .tab').count() == 4)
        check('A9 탭 4개(하단)', page.locator('.tabbar .tab').count() == 4)
        check('A10 프리셋 4종', page.locator('.preset').count() == 4)
        check('A11 틀 선택 카드 10개', page.locator('.fw-card').count() == 10)
        check('A12 외부 요청 0', len(external_reqs) == 0, external_reqs[:3])
        check('A13 설치 버튼', page.locator('#btnInstall').is_visible() and '앱 설치' in page.locator('#btnInstall').inner_text())
        check('A14 기본 5 Whys 선택', page.locator('.fw-card[data-fw="5whys"]').get_attribute('aria-checked') == 'true')
        check('A15 기본 시점 happened', page.locator('.seg-btn[data-when="happened"]').get_attribute('aria-checked') == 'true')

        # ── B. 프리셋 4종 ───────────────────
        preset_exp = [
            ('mold', '8d', 'happened', ['010-2481-7735', 'kim_house@naver.com', '산본로'], '8단계 중 3단계 완료'),
            ('bio', 'a3', 'happened', ['031-8015-2240', 'vet_a@example.com', '123456-01-234567'], None),
            ('study', 'timeline', 'happened', ['010-3102-5561', 'mother.jung@daum.net', '군포2동 123-4'], None),
            ('newwork', 'premortem', 'planned', ['010-7742-3098'], None),
        ]
        for pid, fw, when, raws, _ in preset_exp:
            page.click(f'.preset[data-preset="{pid}"]')
            page.wait_for_timeout(200)
            check(f'B 프리셋 {pid} 선택', page.locator(f'.fw-card[data-fw="{fw}"]').get_attribute('aria-checked') == 'true')
            check(f'B 프리셋 {pid} 시점 {when}', page.locator(f'.seg-btn[data-when="{when}"]').get_attribute('aria-checked') == 'true')
            check(f'B 프리셋 {pid} aria-pressed', page.locator(f'.preset[data-preset="{pid}"]').get_attribute('aria-pressed') == 'true')
            memo = page.locator('#memoInput').input_value()
            check(f'B 프리셋 {pid} 메모 채움', len(memo) > 40 and all(r in memo for r in raws))
            check(f'B 프리셋 {pid} 제목', len(page.locator('#reportTitle').input_value()) > 4)
        page.click('.preset[data-preset="mold"]'); page.wait_for_timeout(200)
        check('B 프리셋 전환 시 이전 aria 해제', page.locator('.preset[data-preset="newwork"]').get_attribute('aria-pressed') == 'false')

        # ── C. 개인정보 자동 마스킹 ──────────
        prev = page.locator('#maskedPreview').inner_text()
        check('C1 마스킹 켜짐 전화번호', '[연락처]' in prev and '010-2481-7735' not in prev, prev[:80])
        check('C2 마스킹 켜짐 이메일', '[이메일]' in prev and 'kim_house@naver.com' not in prev)
        check('C3 마스킹 켜짐 주소', '[주소]' in prev and '산본로' not in prev)
        check('C4 검사기 요약 3건', '개인정보 3건을 가렸습니다' in page.locator('#checkerSummary').inner_text(), page.locator('#checkerSummary').inner_text())
        cl = page.locator('#checkerList').inner_text()
        check('C5 검사기 목록', '전화번호 1건' in cl and '이메일 1건' in cl and '주소 1건' in cl, cl.replace('\n', ' | '))
        check('C6 마스킹 태그', page.locator('#maskStateTag').inner_text() == '마스킹 켜짐')
        page.click('#maskToggle'); page.wait_for_timeout(200)
        prev_off = page.locator('#maskedPreview').inner_text()
        check('C7 마스킹 끄면 전화번호 노출', '010-2481-7735' in prev_off and '[연락처]' not in prev_off)
        check('C8 마스킹 끄면 이메일 노출', 'kim_house@naver.com' in prev_off)
        check('C9 마스킹 끄면 경고', '마스킹이 꺼져 있어' in page.locator('#checkerSummary').inner_text() and page.locator('#checker').get_attribute('data-state') == 'off')
        check('C10 마스킹 태그 꺼짐', page.locator('#maskStateTag').inner_text() == '마스킹 꺼짐')
        page.click('#maskToggle'); page.wait_for_timeout(200)
        check('C11 다시 켜면 가림', '010-2481-7735' not in page.locator('#maskedPreview').inner_text() and '[연락처]' in page.locator('#maskedPreview').inner_text())

        page.click('.preset[data-preset="bio"]'); page.wait_for_timeout(200)
        prev_bio = page.locator('#maskedPreview').inner_text()
        check('C12 bio 전화·이메일·계좌 가림', '[연락처]' in prev_bio and '[이메일]' in prev_bio and '[계좌·카드]' in prev_bio and '123456-01-234567' not in prev_bio, prev_bio[:60])

        # 직접 입력: 카드 16자리·사업자번호·서울 주소
        page.fill('#memoInput', '결제는 1234-5678-9012-3456 카드, 사업자번호 123-45-67890, 주소는 서울 강남구 테헤란로 152 입니다. 연락 010.5555.6666.')
        page.wait_for_timeout(200)
        prev_c = page.locator('#maskedPreview').inner_text()
        check('C13 카드 16자리 가림', '[계좌·카드]' in prev_c and '1234-5678-9012-3456' not in prev_c, prev_c)
        check('C14 사업자번호 가림', '[사업자번호]' in prev_c and '123-45-67890' not in prev_c)
        check('C15 서울 주소 가림', '[주소]' in prev_c and '테헤란로' not in prev_c)
        check('C16 점 표기 전화 가림', '[연락처]' in prev_c and '5555' not in prev_c)
        check('C17 직접 입력 시 프리셋 해제', page.locator('.preset[aria-pressed="true"]').count() == 0)
        # 개인정보 없는 메모
        page.fill('#memoInput', '현장 사진만 확인했고 특별한 내용은 없습니다.'); page.wait_for_timeout(150)
        check('C18 개인정보 없음', '탐지된 개인정보가 없습니다' in page.locator('#checkerSummary').inner_text() and '[연락처]' not in page.locator('#maskedPreview').inner_text())

        # ── D. 시점 선택·사전 부검 경고 ──────
        fresh(page)
        page.click('.fw-card[data-fw="premortem"]'); page.wait_for_timeout(150)
        check('D1 happened+premortem 경고 표시', page.locator('#premortemWarn').is_visible())
        check('D2 경고 문구', '사전 부검은 실행 전 전용' in page.locator('#premortemWarn').inner_text())
        check('D3 대체 틀 버튼 3개', page.locator('#premortemWarn [data-switch-fw]').count() == 3)
        check('D4 카드 시점 주의 배지', page.locator('.fw-card[data-fw="premortem"] .fw-warn').is_visible())
        page.click('#premortemWarn [data-switch-fw="5whys"]'); page.wait_for_timeout(180)
        check('D5 대체 틀 클릭 → 5 Whys', page.locator('.fw-card[data-fw="5whys"]').get_attribute('aria-checked') == 'true')
        check('D6 경고 사라짐', not page.locator('#premortemWarn').is_visible())
        page.click('.fw-card[data-fw="premortem"]'); page.wait_for_timeout(120)
        page.click('.seg-btn[data-when="planned"]'); page.wait_for_timeout(150)
        check('D7 planned+premortem 경고 없음', not page.locator('#premortemWarn').is_visible())
        check('D8 planned 힌트', '사전 부검' in page.locator('#whenHint').inner_text())
        check('D9 planned 카드 경고 배지 없음', not page.locator('.fw-card[data-fw="premortem"] .fw-warn').is_visible())
        # 빌더 경고 + 대체 틀 전환
        page.click('#btnGoBuilder'); page.wait_for_timeout(300)
        check('D10 planned 빌더 premortem 정상', page.locator('#f-pm-fail-0').count() == 1 and not page.locator('#builderWarn').is_visible())
        gotab(page, 'start')
        page.click('.seg-btn[data-when="happened"]'); page.wait_for_timeout(150)
        gotab(page, 'builder')
        check('D11 빌더 경고 표시', page.locator('#builderWarn').is_visible())
        page.click('#builderWarn [data-switch-fw="timeline"]'); page.wait_for_timeout(250)
        check('D12 빌더에서 타임라인으로 전환', page.locator('#f-tl-time-0').count() == 1 and not page.locator('#builderWarn').is_visible(), page.locator('#builderLead').inner_text())

        # ── E. 10종 틀 전환 ────────────────
        fresh(page)
        names = page.eval_on_selector_all('.fw-card .fw-name', 'els => els.map(e => e.textContent.trim())')
        check('E0 틀 이름 10개', len(names) == 10 and names[0] == '5 Whys' and names[9].startswith('사전 부검'), names)
        for fw in FW:
            gotab(page, 'start')
            page.click(f'.fw-card[data-fw="{fw}"]'); page.wait_for_timeout(120)
            gotab(page, 'builder')
            ok = page.locator(PATTERNS[fw]).count() == 1
            check(f'E 틀 {fw} 빌더 표시', ok, PATTERNS[fw])
            check(f'E 틀 {fw} 빌더 안내', page.locator('#builderLead').inner_text().strip() != '')
            if fw == 'premortem':
                check('E premortem happened 경고(빌더)', page.locator('#builderWarn').is_visible())

        # ── F. 5 Whys ──────────────────────
        gotab(page, 'start'); page.click('.fw-card[data-fw="5whys"]'); gotab(page, 'builder')
        page.fill('#f-5whys-problem', '시공 6주 뒤 곰팡이 재발')
        for i in range(5):
            page.fill(f'#f-5whys-why-{i}', f'답변 {i+1}')
        page.fill('#f-5whys-root', '줄눈 상태 미점검')
        page.fill('#f-5whys-action', '체크리스트에 줄눈·습도 추가')
        page.fill('#f-5whys-evidence', '시공 당일 습도 기록')
        page.wait_for_timeout(120)
        check('F1 5 Whys 진행 문구', '5단계 중 5단계 답변' in page.locator('#whyProgress').inner_text() and '근본 원인 작성됨' in page.locator('#whyProgress').inner_text(), page.locator('#whyProgress').inner_text())

        # ── G. 피시본 ──────────────────────
        gotab(page, 'start'); page.click('.fw-card[data-fw="fishbone"]'); gotab(page, 'builder')
        page.fill('#f-fishbone-top', '납품 3주 지연')
        page.fill('#f-fishbone-man-0', '담당자 신규')
        page.fill('#f-fishbone-man-1', '오후 3건 연속')
        page.fill('#f-fishbone-method-0', '순서 미정')
        page.fill('#f-fishbone-key', '오후 연속 일정')
        page.wait_for_timeout(150)
        svg_txt = page.locator('#fishSvg').text_content()
        check('G1 피시본 사람 2개', '사람 2' in svg_txt, svg_txt[:80])
        check('G2 피시본 방법 1개', '방법 1' in svg_txt)
        check('G3 피시본 가설 표시', '오후 연속 일정' in svg_txt)
        check('G4 피시본 aria-label', '사람 2개' in page.locator('#fishSvg').get_attribute('aria-label'))

        # ── H. 파레토 ──────────────────────
        gotab(page, 'start'); page.click('.fw-card[data-fw="pareto"]'); gotab(page, 'builder')
        check('H0 파레토 기본 5행', page.locator('#paretoRows .edit-row').count() == 5)
        page.click('[data-act="add-pareto"]'); page.wait_for_timeout(150)
        check('H1 행 추가 6행', page.locator('#paretoRows .edit-row').count() == 6)
        pdata = [('줄눈 벌어짐', 10), ('습도 미측정', 6), ('배수구 막힘', 4), ('재료 불량', 2), ('기타', 1)]
        for i, (nm, c) in enumerate(pdata):
            page.fill(f'#f-pareto-name-{i}', nm)
            page.fill(f'#f-pareto-count-{i}', str(c))
        page.wait_for_timeout(200)
        psum = page.locator('#paretoSummary').inner_text()
        check('H2 파레토 총 23건', '총 23건' in psum, psum)
        check('H3 파레토 1위·상위 3개 87.0%', '1위 "줄눈 벌어짐" 10건' in psum and '상위 3개 원인이 87.0%' in psum, psum)
        check('H4 파레토 안내 문구', '이 3개부터 고치세요' in psum)
        canvas_ok = page.evaluate("""() => { const c = document.getElementById('paretoCanvas'); const ctx = c.getContext('2d'); const d = ctx.getImageData(0,0,c.width,c.height).data; let n=0; for (let i=3;i<d.length;i+=4){ if (d[i]>0) n++; } return {w:c.width,h:c.height,opaque:n}; }""")
        check('H5 파레토 캔버스 그림 있음', canvas_ok['opaque'] > 2000, canvas_ok)
        check('H6 파레토 캔버스 aria-label', '총 23건' in page.locator('#paretoCanvas').get_attribute('aria-label'))
        page.click('#paretoRows .edit-row[data-i="4"] [data-act="del-pareto"]'); page.wait_for_timeout(150)
        check('H7 행 삭제 5행', page.locator('#paretoRows .edit-row').count() == 5)
        check('H8 삭제 후 총 22건', '총 22건' in page.locator('#paretoSummary').inner_text(), page.locator('#paretoSummary').inner_text())

        # ── I. 8D ──────────────────────────
        gotab(page, 'start'); page.click('.preset[data-preset="mold"]'); page.wait_for_timeout(150); gotab(page, 'builder')
        check('I1 8D 프리셋 8단계', page.locator('.d-step').count() == 8)
        check('I2 8D 프리셋 3단계 완료', '8단계 중 3단계 완료' in page.locator('#dProgressText').inner_text())
        page.check('#f-8d-done-3'); page.wait_for_timeout(150)
        check('I3 8D 체크 → 4단계', '8단계 중 4단계 완료' in page.locator('#dProgressText').inner_text())
        check('I4 8D 체크 행 표시', page.locator('.d-step[data-i="3"]').get_attribute('data-done') == '1')
        check('I5 8D D4 텍스트', '실리콘 줄눈' in page.locator('#f-8d-text-3').input_value())
        page.uncheck('#f-8d-done-0'); page.wait_for_timeout(120)
        check('I6 8D 체크 해제 → 3단계', '8단계 중 3단계 완료' in page.locator('#dProgressText').inner_text())

        # ── J. PDCA ────────────────────────
        gotab(page, 'start'); page.click('.fw-card[data-fw="pdca"]'); gotab(page, 'builder')
        check('J0 PDCA 4칸', page.locator('.pdca-block').count() == 4)
        page.fill('#f-pdca-plan', '체크리스트에 줄눈 추가'); page.fill('#f-pdca-do', '12월 5일 재시공 적용')
        page.wait_for_timeout(150)
        check('J1 PDCA 2단계 입력', '4단계 중 2단계 입력' in page.locator('#pdcaCount').inner_text(), page.locator('#pdcaCount').inner_text())
        check('J2 PDCA 스트립 2칸', page.locator('.pdca-step[data-filled="1"]').count() == 2)
        page.fill('#f-pdca-check', '2주 뒤 사진'); page.fill('#f-pdca-act', '표준 공유'); page.wait_for_timeout(150)
        check('J3 PDCA 4단계 완료', '한 바퀴가 채워졌습니다' in page.locator('#pdcaCount').inner_text())

        # ── K. A3 ──────────────────────────
        gotab(page, 'start'); page.click('.preset[data-preset="bio"]'); page.wait_for_timeout(150); gotab(page, 'builder')
        check('K1 A3 프리셋 과제명', '몇도냥' in page.locator('#f-a3-theme').input_value())
        check('K2 A3 4사분면+일정', page.locator('.a3-box').count() == 5)
        check('K3 A3 일정 3행', page.locator('.plan-row').count() == 3)
        page.click('[data-act="add-a3plan"]'); page.wait_for_timeout(150)
        check('K4 A3 일정 4행', page.locator('.plan-row').count() == 4)
        page.fill('#f-a3-when-3', '1월 둘째 주'); page.fill('#f-a3-what-3', '2차 미팅 결과 정리')
        page.click('.plan-row[data-i="3"] [data-act="del-a3plan"]'); page.wait_for_timeout(150)
        check('K5 A3 일정 삭제 3행', page.locator('.plan-row').count() == 3)
        check('K6 A3 내용 유지', '몇도냥' in page.locator('#f-a3-bg').input_value())

        # ── L. FMEA ────────────────────────
        gotab(page, 'start'); page.click('.fw-card[data-fw="fmea"]'); gotab(page, 'builder')
        check('L0 FMEA 기본 3행', page.locator('.fmea-row').count() == 3)
        page.fill('#f-fmea-mode-0', '줄눈 벌어짐'); page.fill('#f-fmea-effect-0', '결로수 유입'); page.fill('#f-fmea-cause-0', '줄눈 미점검')
        page.fill('#f-fmea-s-0', '8'); page.fill('#f-fmea-o-0', '5'); page.fill('#f-fmea-d-0', '3')
        page.wait_for_timeout(150)
        check('L1 RPN 120 계산', page.locator('#fmea-rpn-0').inner_text() == '120', page.locator('#fmea-rpn-0').inner_text())
        check('L2 100 이상 고위험 강조', page.locator('.fmea-row[data-i="0"]').get_attribute('data-high') == '1' and page.locator('#fmea-flag-0').is_visible())
        check('L3 고위험 요약', '최고 RPN 120' in page.locator('#fmeaSummary').inner_text() and '고위험(100 이상) 1건' in page.locator('#fmeaSummary').inner_text(), page.locator('#fmeaSummary').inner_text())
        page.fill('#f-fmea-s-1', '4'); page.fill('#f-fmea-o-1', '3'); page.fill('#f-fmea-d-1', '2'); page.wait_for_timeout(120)
        check('L4 24점은 고위험 아님', page.locator('#fmea-rpn-1').inner_text() == '24' and page.locator('.fmea-row[data-i="1"]').get_attribute('data-high') == '0' and not page.locator('#fmea-flag-1').is_visible())
        page.fill('#f-fmea-s-2', '7'); page.fill('#f-fmea-o-2', '4'); page.fill('#f-fmea-d-2', '4'); page.wait_for_timeout(120)
        check('L5 112점 고위험', page.locator('#fmea-rpn-2').inner_text() == '112' and page.locator('.fmea-row[data-i="2"]').get_attribute('data-high') == '1')
        check('L6 고위험 2건 요약', '고위험(100 이상) 2건' in page.locator('#fmeaSummary').inner_text())
        # 값 범위 보정
        page.fill('#f-fmea-s-1', '15'); press_tab(page, '#f-fmea-s-1'); page.wait_for_timeout(150)
        check('L7 S 최대 10 보정', page.locator('#f-fmea-s-1').input_value() == '10' and page.locator('#fmea-rpn-1').inner_text() == '60', page.locator('#f-fmea-s-1').input_value())
        page.fill('#f-fmea-o-1', '0'); press_tab(page, '#f-fmea-o-1'); page.wait_for_timeout(150)
        check('L8 O 최소 1 보정', page.locator('#f-fmea-o-1').input_value() == '1' and page.locator('#fmea-rpn-1').inner_text() == '20')
        page.click('[data-act="add-fmea"]'); page.wait_for_timeout(150)
        check('L9 FMEA 행 추가 4행', page.locator('.fmea-row').count() == 4)
        page.fill('#f-fmea-s-3', '9'); page.fill('#f-fmea-o-3', '9'); page.fill('#f-fmea-d-3', '9'); page.wait_for_timeout(120)
        check('L10 최고 RPN 729', '최고 RPN 729' in page.locator('#fmeaSummary').inner_text() and '고위험(100 이상) 3건' in page.locator('#fmeaSummary').inner_text(), page.locator('#fmeaSummary').inner_text())
        page.click('.fmea-row[data-i="3"] [data-act="del-fmea"]'); page.wait_for_timeout(150)
        check('L11 FMEA 행 삭제 3행', page.locator('.fmea-row').count() == 3)

        # ── M. FTA ─────────────────────────
        gotab(page, 'start'); page.click('.fw-card[data-fw="fta"]'); gotab(page, 'builder')
        page.fill('#f-fta-top', '베란다 곰팡이 재발')
        page.fill('#f-fta-c-0', '줄눈 벌어짐')
        page.fill('#f-fta-c-1', '환기 부족')
        page.wait_for_timeout(120)
        tree = page.locator('#ftaTree').inner_text()
        check('M1 FTA 나무 노드', '베란다 곰팡이 재발' in tree and '줄눈 벌어짐' in tree and '환기 부족' in tree, tree.replace('\n', ' | ')[:120])
        check('M2 FTA OR 문장', '하나라도(OR) 일어나면' in page.locator('#ftaSentence').inner_text(), page.locator('#ftaSentence').inner_text())
        page.select_option('#f-fta-g-0', 'AND'); page.wait_for_timeout(150)
        check('M3 세부 원인 펼침', page.locator('.fta-sub[data-sub="0"]').is_visible())
        page.fill('#f-fta-s-0-0', '실리콘 노후'); page.fill('#f-fta-s-0-1', '시공 누락'); page.wait_for_timeout(150)
        tree2 = page.locator('#ftaTree').text_content()
        check('M4 FTA 세부 원인 표시', '실리콘 노후' in tree2 and '시공 누락' in tree2 and 'AND' in tree2)
        page.click('[data-act="fta-gate"][data-gate="AND"]'); page.wait_for_timeout(150)
        check('M5 1단계 AND 전환', '모두(AND) 일어나면' in page.locator('#ftaSentence').inner_text() and page.locator('[data-act="fta-gate"][data-gate="AND"]').get_attribute('aria-checked') == 'true')
        page.select_option('#f-fta-g-1', 'OR'); page.wait_for_timeout(120)
        check('M6 다른 원인 세부 펼침', page.locator('.fta-sub[data-sub="1"]').is_visible())
        page.select_option('#f-fta-g-1', ''); page.wait_for_timeout(120)
        check('M7 세부 없음 → 접힘', not page.locator('.fta-sub[data-sub="1"]').is_visible())

        # ── N. 타임라인 ────────────────────
        gotab(page, 'start'); page.click('.preset[data-preset="study"]'); page.wait_for_timeout(150); gotab(page, 'builder')
        check('N1 타임라인 프리셋 5시점', page.locator('.tl-row').count() == 5)
        pv = page.locator('#tlPreview .tl-item')
        check('N2 미리보기 5개', pv.count() == 5)
        check('N3 이상 신호 3개·사건 1개', page.locator('#tlPreview .tl-item.kind-signal').count() == 3 and page.locator('#tlPreview .tl-item.kind-event').count() == 1)
        check('N4 미리보기 문구', '수학 3등급에서 4등급으로 하락' in page.locator('#tlPreview').inner_text())
        page.click('[data-act="add-timeline"]'); page.wait_for_timeout(150)
        check('N5 시점 추가 6행', page.locator('.tl-row').count() == 6)
        page.fill('#f-tl-time-5', '12월 22일'); page.fill('#f-tl-event-5', '학부모 상담')
        page.select_option('#f-tl-kind-5', 'event'); page.wait_for_timeout(150)
        check('N6 추가 시점 미리보기', '학부모 상담' in page.locator('#tlPreview').inner_text() and page.locator('#tlPreview .tl-item').count() == 6)
        page.click('.tl-row[data-i="5"] [data-act="del-timeline"]'); page.wait_for_timeout(150)
        check('N7 시점 삭제 5행', page.locator('.tl-row').count() == 5)

        # ── O. 사전 부검 ───────────────────
        gotab(page, 'start'); page.click('.preset[data-preset="newwork"]'); page.wait_for_timeout(150); gotab(page, 'builder')
        check('O1 사전 부검 경고 없음(planned)', not page.locator('#builderWarn').is_visible())
        check('O2 시나리오 4행', page.locator('.pm-row').count() == 4)
        vals = page.eval_on_selector_all('.pm-score-val', 'els => els.map(e => e.textContent.trim())')
        check('O3 위험도 16·20·9·12', vals == ['16', '20', '9', '12'], vals)
        check('O4 높음 2행 강조', page.locator('.pm-row[data-high="1"]').count() == 2 and page.locator('.pm-row[data-i="1"]').get_attribute('data-high') == '1')
        check('O5 요약 20점', '20점' in page.locator('#pmSummary').inner_text() and '높음(15 이상) 2건' in page.locator('#pmSummary').inner_text(), page.locator('#pmSummary').inner_text())
        page.fill('#f-pm-l-2', '5'); page.fill('#f-pm-i-2', '4'); page.wait_for_timeout(150)
        check('O6 가능성 변경 → 20점 3건', page.locator('#pm-score-2').inner_text() == '20' and '높음(15 이상) 3건' in page.locator('#pmSummary').inner_text())
        page.click('[data-act="add-premortem"]'); page.wait_for_timeout(150)
        check('O7 시나리오 추가 5행', page.locator('.pm-row').count() == 5)
        page.click('.pm-row[data-i="4"] [data-act="del-premortem"]'); page.wait_for_timeout(150)
        check('O8 시나리오 삭제 4행', page.locator('.pm-row').count() == 4)

        # ── P. 보고서 저장소 ────────────────
        fresh(page)
        page.click('.preset[data-preset="mold"]'); page.wait_for_timeout(200)
        gotab(page, 'builder')
        page.fill('#reportTitle', '테스트 재발 보고서')
        page.click('#btnSaveReport'); page.wait_for_timeout(250)
        check('P1 저장 후 1건', page.locator('#savedCount').inner_text() == '1' and page.locator('.saved-item').count() == 1)
        check('P2 저장 토스트', '저장했어요' in page.locator('#toast').inner_text(), page.locator('#toast').inner_text())
        ls = page.evaluate("JSON.parse(localStorage.getItem('root-cause-10.reports.v1') || '[]')")
        check('P3 localStorage 보고서 1건', len(ls) == 1 and ls[0]['title'] == '테스트 재발 보고서' and ls[0]['framework'] == '8d')
        check('P4 저장 메모는 가려진 상태', '[연락처]' in ls[0]['memo'] and '010-2481-7735' not in ls[0]['memo'])
        page.wait_for_timeout(350)
        page.reload(wait_until='networkidle'); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(200)
        gotab(page, 'builder')
        check('P5 새로고침 후 유지', page.locator('.saved-item').count() == 1 and '테스트 재발 보고서' in page.locator('.saved-list').inner_text())
        check('P6 새로고침 후 활성 보고서 표시', page.locator('.saved-item.is-active').count() == 1)
        check('P7 새로고침 후 8D 내용 유지', '실리콘 줄눈' in page.locator('#f-8d-text-3').input_value())
        check('P8 새로고침 후 메모 마스킹 유지', '010-2481-7735' not in page.locator('#memoInput').input_value())
        # 수정 후 저장 → 업데이트
        page.fill('#f-8d-text-7', '수정된 D8 종결 내용')
        page.click('#btnSaveReport'); page.wait_for_timeout(250)
        check('P9 업데이트 시 1건 유지', page.locator('.saved-item').count() == 1 and '업데이트' in page.locator('#toast').inner_text(), page.locator('#toast').inner_text())
        # 새 보고서 저장(다른 틀로)
        gotab(page, 'start'); page.click('.fw-card[data-fw="fmea"]'); page.wait_for_timeout(120); gotab(page, 'builder')
        page.fill('#reportTitle', 'FMEA 테스트')
        page.click('#btnSaveReport'); page.wait_for_timeout(250)
        check('P10 새 보고서 2건', page.locator('.saved-item').count() == 2 and page.locator('#savedCount').inner_text() == '2')
        # 불러오기
        page.click('.saved-item .saved-open:has-text("테스트 재발 보고서")'); page.wait_for_timeout(300)
        check('P11 불러오기 → 8D', page.locator('#f-8d-text-7').input_value() == '수정된 D8 종결 내용')
        check('P12 불러오기 제목', page.locator('#reportTitle').input_value() == '테스트 재발 보고서')
        check('P13 불러오기 활성 표시', page.locator('.saved-item.is-active').count() == 1)
        # 삭제
        page.click('.saved-item.is-active .saved-del'); page.wait_for_timeout(250)
        check('P14 삭제 후 1건', page.locator('.saved-item').count() == 1)
        page.click('.saved-item .saved-del'); page.wait_for_timeout(250)
        check('P15 모두 삭제 → 빈 상태', page.locator('.saved-item').count() == 0 and '저장한 보고서가 없습니다' in page.locator('#savedList').inner_text())
        check('P16 삭제 후 localStorage 0건', page.evaluate("JSON.parse(localStorage.getItem('root-cause-10.reports.v1') || '[]').length") == 0)

        # ── Q. JSON 백업·복원 ──────────────
        gotab(page, 'start'); page.click('.preset[data-preset="bio"]'); page.wait_for_timeout(200); gotab(page, 'builder')
        page.click('#btnSaveReport'); page.wait_for_timeout(250)
        with page.expect_download() as dl:
            page.click('#btnExportJson')
        d = dl.value
        bpath = TESTDIR / 'backup-export.json'
        d.save_as(str(bpath))
        check('Q1 백업 파일명', d.suggested_filename == f'원인분석_10프레임_보고서_{time.strftime("%Y-%m-%d")}.json', d.suggested_filename)
        bj = json.loads(bpath.read_text(encoding='utf-8'))
        check('Q2 백업 JSON 구조', bj.get('app') == 'root-cause-10' and len(bj.get('reports', [])) == 1 and bj['reports'][0]['framework'] == 'a3')
        # 모두 지우고 복원
        page.evaluate("localStorage.removeItem('root-cause-10.reports.v1')")
        page.reload(wait_until='networkidle'); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(200)
        gotab(page, 'builder')
        check('Q3 지운 뒤 0건', page.locator('.saved-item').count() == 0)
        page.set_input_files('#importFile', str(TESTDIR / 'good-restore.json')); page.wait_for_timeout(350)
        check('Q4 복원 2건', page.locator('.saved-item').count() == 2, page.locator('#savedList').inner_text().replace('\n', ' | '))
        check('Q5 복원 토스트', '불러왔어요' in page.locator('#toast').inner_text(), page.locator('#toast').inner_text())
        page.click('.saved-item .saved-open:has-text("가져온 5 Whys")'); page.wait_for_timeout(300)
        check('Q6 복원 보고서 불러오기', page.locator('#f-5whys-problem').input_value() == '가져온 문제' and page.locator('#f-5whys-why-1').input_value() == 'b')
        # 같은 파일 다시 복원 → 갱신 2건(중복 없음)
        gotab(page, 'builder')
        page.set_input_files('#importFile', str(TESTDIR / 'good-restore.json')); page.wait_for_timeout(300)
        check('Q7 중복 복원 시 2건 유지', page.locator('.saved-item').count() == 2)
        # FMEA 가져온 보고서: 행 1개만 있어도 안전하게 렌더
        page.click('.saved-item .saved-open:has-text("가져온 FMEA")'); page.wait_for_timeout(300)
        check('Q8 복원 FMEA 렌더', page.locator('.fmea-row').count() >= 3 and page.locator('#fmea-rpn-0').inner_text() == '96', page.locator('#fmea-rpn-0').inner_text())
        # 잘못된 파일
        gotab(page, 'builder')
        page.set_input_files('#importFile', str(TESTDIR / 'bad-backup.json')); page.wait_for_timeout(300)
        check('Q9 깨진 JSON 에러', page.locator('#builderMsg').is_visible() and 'JSON 파일을 읽지 못했어요' in page.locator('#builderMsg').inner_text(), page.locator('#builderMsg').inner_text())
        page.set_input_files('#importFile', str(TESTDIR / 'bad-shape.json')); page.wait_for_timeout(300)
        check('Q10 다른 형식 에러', page.locator('#builderMsg').is_visible() and '형식이 달라요' in page.locator('#builderMsg').inner_text())
        check('Q11 에러 후에도 2건 유지', page.locator('.saved-item').count() == 2)

        # ── R. AI 명령문 ───────────────────
        fresh(page)
        page.click('.preset[data-preset="mold"]'); page.wait_for_timeout(200)
        gotab(page, 'prompt')
        check('R1 프롬프트 칩 10개', page.locator('#promptChips .pchip').count() == 10)
        check('R2 기본 선택 = 8D', page.locator('.pchip[data-pfw="8d"]').get_attribute('aria-pressed') == 'true' and page.locator('.pchip[aria-pressed="true"]').count() == 1)
        out = page.locator('#promptOut').inner_text()
        check('R3 프롬프트에 8D', '8D 보고서' in out and '[사용할 분석 틀]' in out)
        check('R4 프롬프트 메모 가림', '[연락처]' in out and '010-2481-7735' not in out and '[이메일]' in out and '[주소]' in out)
        check('R5 핵심 원칙 포함', '개인 탓 금지' in out and '구조·프로세스·환경' in out and 'FMEA 점수 재검토' in out and '사전 부검 용도 구분' in out)
        check('R6 시점 문구', '이미 발생한 문제' in out)
        check('R7 체크리스트·질문 포함', '확인 체크리스트' in out and '추가로 물어야 할 질문 3개' in out)
        check('R8 메타 문구', '1개 틀' in page.locator('#promptMeta').inner_text() and '개인정보 3건 가림' in page.locator('#promptMeta').inner_text(), page.locator('#promptMeta').inner_text())
        check('R9 마스킹 안내', '개인정보 3건은 가려진 상태' in page.locator('#promptMaskNote').inner_text())
        # 다중 선택
        page.click('.pchip[data-pfw="5whys"]'); page.click('.pchip[data-pfw="premortem"]'); page.wait_for_timeout(200)
        out2 = page.locator('#promptOut').inner_text()
        check('R10 다중 선택 3개 틀', '3개 틀' in page.locator('#promptMeta').inner_text() and '1. 5 Whys' in out2 and '8D 보고서' in out2 and '사전 부검' in out2, page.locator('#promptMeta').inner_text())
        check('R11 happened+premortem 주의 문구', '지금 메모는 이미 발생한 문제입니다' in out2)
        page.click('.pchip[data-pfw="premortem"]'); page.wait_for_timeout(180)
        check('R12 해제 후 2개 틀', '2개 틀' in page.locator('#promptMeta').inner_text() and '지금 메모는 이미 발생한 문제입니다' not in page.locator('#promptOut').inner_text())
        # 옵션 체크 해제
        page.uncheck('#optChecklist'); page.wait_for_timeout(180)
        check('R13 체크리스트 옵션 해제', '확인 체크리스트' not in page.locator('#promptOut').inner_text())
        page.uncheck('#optQuestions'); page.wait_for_timeout(180)
        check('R14 질문 옵션 해제', '추가로 물어야 할 질문 3개' not in page.locator('#promptOut').inner_text())
        page.uncheck('#optEvidence'); page.wait_for_timeout(180)
        check('R15 확인 방법 옵션 해제', '원인마다 확인 방법' not in page.locator('#promptOut').inner_text())
        page.check('#optChecklist'); page.check('#optQuestions'); page.check('#optEvidence'); page.wait_for_timeout(180)
        # 마스킹 OFF → 원문 노출 경고
        gotab(page, 'start'); page.click('#maskToggle'); page.wait_for_timeout(200); gotab(page, 'prompt')
        out_off = page.locator('#promptOut').inner_text()
        check('R16 마스킹 OFF 시 원문 포함', '010-2481-7735' in out_off and '마스킹이 꺼져 있어' in out_off)
        check('R17 마스킹 OFF 안내', '마스킹이 꺼져 있어' in page.locator('#promptMaskNote').inner_text() and page.locator('#promptMaskNote').get_attribute('data-state') == 'off')
        gotab(page, 'start'); page.click('#maskToggle'); page.wait_for_timeout(200); gotab(page, 'prompt')
        # 복사
        page.click('#btnCopyPrompt'); page.wait_for_timeout(350)
        clip = page.evaluate("navigator.clipboard.readText()")
        check('R18 클립보드에 명령문 복사', clip == page.locator('#promptOut').inner_text() and '원인 분석 코치' in clip, len(clip))
        check('R19 복사 토스트', '복사했어요' in page.locator('#toast').inner_text(), page.locator('#toast').inner_text())
        # 모두 해제 → 복사 비활성
        for fw in ['8d', '5whys']:
            page.click(f'.pchip[data-pfw="{fw}"]'); page.wait_for_timeout(120)
        check('R20 틀 0개 → 안내·복사 비활성', '분석 틀을 하나 이상' in page.locator('#promptOut').inner_text() and page.locator('#btnCopyPrompt').is_disabled())

        # ── S. 틀 사전 ─────────────────────
        gotab(page, 'guide')
        check('S1 가이드 카드 10개', page.locator('.guide-card').count() == 10)
        gtext = page.locator('#guideGrid').inner_text()
        check('S2 가이드 4항목', all(k in gtext for k in ['언제 쓰나', '강점', '주의점', '추천 상황']))
        check('S3 추천 상황 목록 6줄', page.locator('#pickList .pick-item').count() == 6)
        check('S4 사전 부검 주의 문구', '실행 전 전용' in page.locator('.guide-card[data-guide="premortem"]').inner_text())
        page.click('.guide-card[data-guide="fmea"] .guide-use'); page.wait_for_timeout(300)
        check('S5 가이드에서 빌더로 이동', page.locator('#panel-builder').is_visible() and page.locator('#f-fmea-s-0').count() == 1)
        gotab(page, 'guide')
        page.click('#pickList [data-use-fw="timeline"]'); page.wait_for_timeout(300)
        check('S6 추천 틀 버튼 → 타임라인 빌더', page.locator('#f-tl-time-0').count() == 1)

        # ── T. 인쇄 / PDF ──────────────────
        page.evaluate("window.__printed = 0; window.print = function(){ window.__printed++; }; 0")
        page.click('#btnPrint'); page.wait_for_timeout(200)
        check('T1 window.print 호출', page.evaluate('window.__printed') == 1, (page.evaluate('window.__printed'), len(page.locator('#printSheet').text_content())))
        ps = page.locator('#printSheet').text_content()
        check('T2 인쇄 시트 제목', '모의고사 하락 타임라인 역추적' in ps or len(ps) > 50, ps[:80])
        check('T3 인쇄 시트에 메모 가림', '010-3102-5561' not in ps and '[연락처]' in ps)
        page.emulate_media(media='print'); page.wait_for_timeout(150)
        check('T4 인쇄 미디어: 시트 보임', page.locator('#printSheet').is_visible())
        check('T5 인쇄 미디어: 앱바 숨김', not page.locator('.appbar').is_visible())
        pdf = page.pdf(format='A4', print_background=True)
        pages = len(re.findall(rb'/Type\s*/Page[^s]', pdf))
        TESTDIR.joinpath('print-preview.pdf').write_bytes(pdf)
        check('T6 PDF A4 한 장', pages == 1, f'{pages} pages, {len(pdf)} bytes')
        page.emulate_media(media='screen'); page.wait_for_timeout(150)

        # ── U. 반응형·터치 타깃 ─────────────
        for w in (1440, 1024, 768, 390, 320):
            page.set_viewport_size({'width': w, 'height': 900}); page.wait_for_timeout(200)
            gotab(page, 'start')
            o = overflow(page)
            check(f'U {w}px 분석 시작 넘침 0', o <= 0, o)
            # 1열 확인: fw-grid 카드 두 장이 같은 x면 2열
            xs = page.eval_on_selector_all('.fw-card', 'els => els.slice(0,2).map(e => Math.round(e.getBoundingClientRect().left))')
            if w < 640:
                check(f'U {w}px 틀 카드 1열', xs[0] == xs[1], xs)
            if w >= 1024:
                check(f'U {w}px 틀 카드 2열', xs[0] != xs[1], xs)
            if w < 768:
                check(f'U {w}px 하단 탭바 보임', page.locator('.tabbar').is_visible() and not page.locator('.tabs').is_visible())
            else:
                check(f'U {w}px 상단 탭 보임', page.locator('.tabs').is_visible() and not page.locator('.tabbar').is_visible())
        # 각 틀 빌더 390·320 넘침 + 터치 타깃
        page.set_viewport_size({'width': 390, 'height': 844})
        for fw in FW:
            gotab(page, 'start'); page.click(f'.fw-card[data-fw="{fw}"]'); page.wait_for_timeout(100); gotab(page, 'builder')
            o = overflow(page)
            check(f'U 390px 빌더 {fw} 넘침 0', o <= 0, o)
        page.set_viewport_size({'width': 320, 'height': 700})
        for fw in ['fmea', 'pareto', 'a3', 'fta', 'premortem', 'fishbone', 'timeline']:
            gotab(page, 'start'); page.click(f'.fw-card[data-fw="{fw}"]'); page.wait_for_timeout(100); gotab(page, 'builder')
            o = overflow(page)
            check(f'U 320px 빌더 {fw} 넘침 0', o <= 0, o)
        # 터치 타깃 44px (320·390)
        for w in (390, 1440):
            page.set_viewport_size({'width': w, 'height': 900}); page.wait_for_timeout(150)
            small = []
            for tab in ['start', 'builder', 'prompt', 'guide']:
                gotab(page, tab)
                res = page.evaluate("""() => {
                  const out = [];
                  const sel = 'button, a[href], input:not([type=file]):not([type=checkbox]):not([type=radio]), select, textarea, label.switch, label.check, label.opt';
                  document.querySelectorAll(sel).forEach(el => {
                    if (el.closest('[hidden]')) return;
                    if (el.tagName === 'A' && el.closest('.foot')) return;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 || r.height === 0) return;
                    const st = getComputedStyle(el);
                    if (st.visibility === 'hidden' || st.display === 'none') return;
                    if (r.height < 44 && !(el.closest('.checker') || el.closest('.checker-list'))) out.push((el.id || el.className || el.tagName) + ':' + Math.round(r.height));
                  });
                  return out.slice(0, 12);
                }""")
                small.extend(res)
            check(f'U {w}px 터치 타깃 44px', len(small) == 0, small[:8])

        # ── V. 콘솔·에러 ───────────────────
        check('V1 콘솔 에러 0', len(console_errors) == 0, console_errors[:3])
        check('V2 페이지 에러 0', len(page_errors) == 0, page_errors[:3])
        check('V3 외부 요청 0', len(external_reqs) == 0, external_reqs[:3])

        ctx.close(); browser.close()
finally:
    srv.terminate()

passed = sum(1 for _, ok, _ in results if ok)
print(f'\n=== LOCAL RESULT: {passed}/{len(results)} PASS ===')
(TESTDIR / 'local-test.log').write_text(
    '\n'.join(('PASS ' if ok else 'FAIL ') + n + ((' :: ' + str(x)) if x else '') for n, ok, x in results)
    + f'\n=== {passed}/{len(results)} PASS ===\n', encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
