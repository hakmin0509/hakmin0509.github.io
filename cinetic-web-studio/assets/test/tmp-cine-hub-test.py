#!/usr/bin/env python3
"""키네틱 런칭 영상 스튜디오 — 앱 모음 허브 카드·카운트·sitemap 검증 (Playwright)"""
import json, os, re, subprocess, sys, time
from collections import Counter
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path("/workspace/hakmin0509.github.io-repo")
PORT = 8848
TESTDIR = Path("/workspace/projects/cinetic-web-studio/assets/test")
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

        cards = page.evaluate("""() => Array.from(document.querySelectorAll('.app')).map(c => ({cat: c.getAttribute('data-cat'), name: c.querySelector('.app-name').textContent.trim(), meta: c.querySelector('.app-meta').textContent.trim(), desc: c.querySelector('.app-desc').textContent.trim(), icon: c.querySelector('.app-icon').getAttribute('src'), go: c.querySelector('.btn-go').getAttribute('href'), more: c.querySelector('.btn-more') ? c.querySelector('.btn-more').getAttribute('href') : null, cn: c.getAttribute('data-cinetic-web-studio')}))""")
        total = len(cards)
        cnt = Counter(c['cat'] for c in cards)
        check("H01 허브 카드 49개 이상(재집계)", total >= 49, total)
        check("H02 카테고리 합 = 전체", sum(cnt.values()) == total, dict(cnt))
        chips = page.evaluate("""() => Object.fromEntries(Array.from(document.querySelectorAll('.chip[data-filter]')).map(c => [c.getAttribute('data-filter'), parseInt(c.querySelector('.n').textContent, 10)]))""")
        check("H03 전체 칩 숫자 = DOM 카드 수", chips['all'] == total, (chips['all'], total))
        check("H04 카테고리 칩 숫자 = DOM 카운트", all(chips[k] == cnt.get(k, 0) for k in ('health', 'learn', 'util', 'biz')), (chips, dict(cnt)))
        lead = page.text_content('.lead')
        check("H05 안내 문구 개수 = 전체", f'지금까지 만든 {total}개 앱입니다' in lead, lead[:40])
        og = page.evaluate("() => document.querySelector('meta[property=\"og:description\"]').content")
        check("H06 og:description 개수 = 전체", f'직접 만든 앱 {total}개를' in og, og)
        meta_desc = page.evaluate("() => document.querySelector('meta[name=\"description\"]').content")
        check("H07 meta description에 앱 이름 추가", '키네틱 런칭 영상 스튜디오' in meta_desc)

        mine = [c for c in cards if c['cn'] == '1']
        check("H08 키네틱 런칭 영상 스튜디오 카드 1개", len(mine) == 1, len(mine))
        c = mine[0] if mine else {}
        check("H09 카드 분류 util·유틸/게임 라벨", c.get('cat') == 'util' and c.get('meta') == '유틸/게임 · v1.0', (c.get('cat'), c.get('meta')))
        check("H10 카드 이름", c.get('name') == '키네틱 런칭 영상 스튜디오', c.get('name'))
        check("H11 앱 링크·소개 링크", c.get('go') == 'https://hakmin0509.github.io/cinetic-web-studio/' and c.get('more') == 'https://hakmin0509.github.io/cinetic-web-studio/intro.html', (c.get('go'), c.get('more')))
        d = c.get('desc') or ''
        check("H12 카드 설명에 12.5초·5컷·Canvas·프리셋·팔레트·WebM·PNG·코드", all(s in d for s in ['12.5초', '5컷', 'Canvas', '프리셋 5종', '잉크 팔레트 4종', 'WebM', 'PNG', '코드']), d[:60])
        check("H13 카드 아이콘 파일 존재", c.get('icon') == 'icons/cinetic-web-studio.png' and (REPO / 'apps' / c.get('icon', '')).exists(), c.get('icon'))
        missing_icons = [x['icon'] for x in cards if not (REPO / 'apps' / x['icon']).exists()]
        check("H14 모든 카드 아이콘 파일 존재", not missing_icons, missing_icons[:5])
        dup = [k for k, v in Counter(x['go'] for x in cards).items() if v > 1]
        check("H15 앱 링크 중복 없음", not dup, dup)
        dupn = [k for k, v in Counter(x['name'] for x in cards).items() if v > 1]
        check("H16 카드 이름 중복 없음", not dupn, dupn)

        # 필터 동작
        page.click('.chip[data-filter="util"]'); page.wait_for_timeout(150)
        shown = page.locator('.app:visible').count()
        check("H17 유틸/게임 필터 → 칩 숫자만큼 표시", shown == chips['util'] == cnt['util'], (shown, chips['util'], cnt['util']))
        names = page.evaluate("() => Array.from(document.querySelectorAll('.app')).filter(c => !c.hidden).map(c => c.querySelector('.app-name').textContent.trim())")
        check("H18 유틸/게임 필터에 키네틱 스튜디오 포함", '키네틱 런칭 영상 스튜디오' in names, len(names))
        page.click('.chip[data-filter="all"]'); page.wait_for_timeout(150)
        check("H19 전체 필터 → 전체 카드", page.locator('.app:visible').count() == total)
        check("H20 콘솔 에러 0", not errors, errors[:3])

        # 카드 스크린샷
        page.evaluate("() => document.querySelector('[data-cinetic-web-studio]').scrollIntoView({block:'center'})"); page.wait_for_timeout(250)
        page.locator('[data-cinetic-web-studio]').screenshot(path=str(TESTDIR / "hub-card-1440.png"))
        ctx.close(); b.close()
finally:
    srv.terminate()

sm = (REPO / 'sitemap.xml').read_text(encoding='utf-8')
locs = re.findall(r'<loc>([^<]+)</loc>', sm)
check("H21 sitemap에 키네틱 앱·소개 등록", 'https://hakmin0509.github.io/cinetic-web-studio/' in locs and 'https://hakmin0509.github.io/cinetic-web-studio/intro.html' in locs)
check("H22 sitemap loc 중복 없음", len(locs) == len(set(locs)), len(locs) - len(set(locs)))
check("H23 sitemap 형식 urlset 종료", sm.count('<url>') == sm.count('</url>') and '</urlset>' in sm, (sm.count('<url>'), sm.count('</url>')))

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
(TESTDIR / "hub-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
