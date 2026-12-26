#!/usr/bin/env python3
"""하루 20분 교양 스터디 — 앱 모음 허브 카드·카운트·sitemap 검증 (Playwright)"""
import json, os, re, subprocess, sys, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path("/workspace/hakmin0509.github.io-repo")
PORT = 8817
TESTDIR = Path("/workspace/projects/daily-knowledge/assets/test")
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"], cwd=str(REPO), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        page = ctx.new_page(); page.set_default_timeout(20000)
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.goto(f"http://127.0.0.1:{PORT}/apps/", wait_until="networkidle"); page.wait_for_timeout(200)

        cards = page.evaluate("""() => Array.from(document.querySelectorAll('.app')).map(c => ({cat: c.getAttribute('data-cat'), name: c.querySelector('.app-name').textContent.trim(), meta: c.querySelector('.app-meta').textContent.trim(), icon: c.querySelector('.app-icon').getAttribute('src'), go: c.querySelector('.btn-go').getAttribute('href'), more: (c.querySelector('.btn-more') || {}).getAttribute ? c.querySelector('.btn-more').getAttribute('href') : null, dk: c.getAttribute('data-daily-knowledge')}))""")
        total = len(cards)
        from collections import Counter
        cnt = Counter(c['cat'] for c in cards)
        check('H01 허브 카드 전체 47개 이상(재집계)', total >= 48, total)
        check('H02 카테고리 합 = 전체', sum(cnt.values()) == total, dict(cnt))
        chips = page.evaluate("""() => Object.fromEntries(Array.from(document.querySelectorAll('.chip[data-filter]')).map(c => [c.getAttribute('data-filter'), parseInt(c.querySelector('.n').textContent, 10)]))""")
        check('H03 전체 칩 숫자 = DOM 카드 수', chips['all'] == total, (chips['all'], total))
        check('H04 카테고리 칩 숫자 = DOM 카운트(health/learn/util/biz)', all(chips[k] == cnt.get(k, 0) for k in ('health', 'learn', 'util', 'biz')), (chips, dict(cnt)))
        lead = page.text_content('.lead')
        check('H05 안내 문구 개수 = 전체', f'지금까지 만든 {total}개 앱입니다' in lead, lead[:40])
        og = page.evaluate("() => document.querySelector('meta[property=\"og:description\"]').content")
        check('H06 og:description 개수 = 전체', f'직접 만든 앱 {total}개를' in og, og)
        meta_desc = page.evaluate("() => document.querySelector('meta[name=\"description\"]').content")
        check('H07 meta description에 앱 이름 추가', '하루 20분 교양 스터디' in meta_desc)

        dk = [c for c in cards if c['dk'] == '1']
        check('H08 하루 20분 교양 스터디 카드 1개', len(dk) == 1, len(dk))
        c = dk[0] if dk else {}
        check('H09 카드 분류 learn·학습/코칭 라벨', c.get('cat') == 'learn' and c.get('meta') == '학습/코칭 · v1.0', (c.get('cat'), c.get('meta')))
        check('H10 카드 이름', c.get('name') == '하루 20분 교양 스터디', c.get('name'))
        check('H11 앱 링크·소개 링크', c.get('go') == 'https://hakmin0509.github.io/daily-knowledge/' and c.get('more') == 'https://hakmin0509.github.io/daily-knowledge/intro.html', (c.get('go'), c.get('more')))
        check('H12 카드 설명에 8개 분야·105개 주제·타이머·백업', all(s in (c.get('desc') or page.evaluate("() => document.querySelector('[data-daily-knowledge] .app-desc').textContent")) for s in ['8개 분야', '105개 주제', '타이머', '백업']))
        check('H13 카드 아이콘 파일 존재', (REPO / 'apps' / c.get('icon', '')).exists() and c.get('icon') == 'icons/daily-knowledge.png', c.get('icon'))
        missing_icons = [x['icon'] for x in cards if not (REPO / 'apps' / x['icon']).exists()]
        check('H14 모든 카드 아이콘 파일 존재', not missing_icons, missing_icons[:5])
        dup = [k for k, v in Counter(x['go'] for x in cards).items() if v > 1]
        check('H15 앱 링크 중복 없음', not dup, dup)
        check('H16 카드 이름 중복 없음', not [k for k, v in Counter(x['name'] for x in cards).items() if v > 1])

        # 필터 동작
        page.click('.chip[data-filter="learn"]'); page.wait_for_timeout(120)
        shown = page.locator('.app:visible').count()
        check('H17 학습/코칭 필터 → 칩 숫자만큼 표시', shown == chips['learn'], (shown, chips['learn']))
        names = page.evaluate("() => Array.from(document.querySelectorAll('.app')).filter(c => !c.hidden).map(c => c.querySelector('.app-name').textContent.trim())")
        check('H18 학습/코칭 필터에 교양 스터디 포함', '하루 20분 교양 스터디' in names, names)
        page.click('.chip[data-filter="all"]'); page.wait_for_timeout(120)
        check('H19 전체 필터 → 전체 카드', page.locator('.app:visible').count() == total)
        # 카드 링크 클릭 이동 없이 href 확인(외부 https)
        check('H20 카드 앱 링크 https', c.get('go', '').startswith('https://hakmin0509.github.io/daily-knowledge/'))
        check('H21 콘솔 에러 0', not errors, errors[:3])

        # 카드 스크린샷(허브 카드)
        page.evaluate("() => document.querySelector('[data-daily-knowledge]').scrollIntoView({block:'center'})"); page.wait_for_timeout(200)
        page.locator('[data-daily-knowledge]').screenshot(path=str(TESTDIR / "hub-card-1440.png"))
        ctx.close(); b.close()
finally:
    srv.terminate()

sm = (REPO / 'sitemap.xml').read_text(encoding='utf-8')
locs = re.findall(r'<loc>([^<]+)</loc>', sm)
check('H22 sitemap에 daily-knowledge 앱·소개 등록', 'https://hakmin0509.github.io/daily-knowledge/' in locs and 'https://hakmin0509.github.io/daily-knowledge/intro.html' in locs)
check('H23 sitemap loc 중복 없음', len(locs) == len(set(locs)), len(locs) - len(set(locs)))
check('H24 sitemap 형식 urlset 종료', sm.count('<url>') == sm.count('</url>') and '</urlset>' in sm, (sm.count('<url>'), sm.count('</url>')))

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
(TESTDIR / "hub-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
