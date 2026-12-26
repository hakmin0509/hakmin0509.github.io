#!/usr/bin/env python3
"""시네마틱 3D 씬 스튜디오 — 앱 모음 허브 카드·카운트·sitemap 검증 (Playwright)"""
import json, os, re, subprocess, sys, time
import xml.etree.ElementTree as ET
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path('/workspace/hakmin0509.github.io-repo')
TESTDIR = Path('/workspace/projects/cinematic-3d-studio/assets/test')
TESTDIR.mkdir(parents=True, exist_ok=True)
PORT = 8857

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra != '' else ''), flush=True)

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(REPO), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', device_scale_factor=1)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text[:120]) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{PORT}/apps/', wait_until='load'); pg.wait_for_timeout(700)

        total = pg.eval_on_selector_all('article.app', 'els => els.length')
        cats = pg.eval_on_selector_all('article.app', 'els => els.map(e => e.dataset.cat)')
        cnt = {k: cats.count(k) for k in ('health', 'learn', 'util', 'biz')}
        check('H01 허브 카드 전체 50개(재집계)·카테고리 합 일치', total == 50 and sum(cnt.values()) == total and cnt == {'health': 11, 'learn': 6, 'util': 27, 'biz': 6}, (total, cnt))
        chips = pg.evaluate("() => Object.fromEntries([...document.querySelectorAll('#filters .chip')].map(c => [c.dataset.filter, Number(c.querySelector('.n').textContent)]))")
        check('H02 전체 칩 숫자 = DOM 카드 수', chips.get('all') == total, (chips.get('all'), total))
        check('H03 카테고리 칩 숫자 = DOM 카운트', all(chips.get(k) == v for k, v in cnt.items()), chips)
        lead = pg.inner_text('.lead')
        check('H04 안내 문구 개수 = 전체', f'지금까지 만든 {total}개 앱입니다' in lead, lead[:40])
        og = pg.evaluate("() => document.querySelector('meta[property=\"og:description\"]').content")
        check('H05 og:description 개수 = 전체', f'직접 만든 앱 {total}개를' in og, og[:40])
        desc = pg.evaluate("() => document.querySelector('meta[name=\"description\"]').content")
        check('H06 meta description에 앱 이름 추가', '시네마틱 3D 씬 스튜디오' in desc)
        card = pg.eval_on_selector_all('article.app[data-cinematic-3d-studio="1"]', 'els => els.length')
        check('H07 시네마틱 3D 씬 스튜디오 카드 1개', card == 1, card)
        info = pg.evaluate("""() => { const c = document.querySelector('article.app[data-cinematic-3d-studio="1"]'); if (!c) return null; return {cat: c.dataset.cat, meta: c.querySelector('.app-meta').textContent, name: c.querySelector('.app-name').textContent, go: c.querySelector('.btn-go').getAttribute('href'), more: c.querySelector('.btn-more').getAttribute('href'), icon: c.querySelector('.app-icon').getAttribute('src'), desc: c.querySelector('.app-desc').textContent}; }""")
        check('H08 카드 분류 util·유틸/게임 라벨', info and info['cat'] == 'util' and info['meta'] == '유틸/게임 · v1.0', (info or {}).get('meta'))
        check('H09 카드 이름', info and info['name'] == '시네마틱 3D 씬 스튜디오', (info or {}).get('name'))
        check('H10 앱 링크·소개 링크', info and info['go'] == 'https://hakmin0509.github.io/cinematic-3d-studio/' and info['more'] == 'https://hakmin0509.github.io/cinematic-3d-studio/intro.html', (info or {}).get('go'))
        d = (info or {}).get('desc', '')
        check('H11 카드 설명에 4종 장면·화면 비율·PNG·WebM', all(k in d for k in ['맨해튼', '산속 마을', '네온 상점가', '제품 쇼케이스', '16:9', 'PNG', 'WebM']), len(d))
        check('H12 카드 아이콘 파일 존재', (REPO / 'apps' / info['icon']).exists() and (REPO / 'apps' / 'icons' / 'cinematic-3d-studio.png').stat().st_size > 1000)
        pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(600)
        broken = pg.eval_on_selector_all('article.app .app-icon', 'els => els.filter(e => !e.complete || e.naturalWidth === 0).map(e => e.getAttribute("src"))')
        check('H13 모든 카드 아이콘 로드', len(broken) == 0, broken[:5])
        all_links = pg.eval_on_selector_all('article.app .btn-go', 'els => els.map(e => e.getAttribute("href"))')
        names = pg.eval_on_selector_all('article.app .app-name', 'els => els.map(e => e.textContent.trim())')
        check('H14 앱 링크 중복 없음', len(set(all_links)) == len(all_links), len(all_links) - len(set(all_links)))
        check('H15 카드 이름 중복 없음', len(set(names)) == len(names), len(names) - len(set(names)))
        check('H16 카드 앱 링크 https', all(l.startswith('https://') for l in all_links))

        # 필터 동작
        pg.evaluate("() => window.scrollTo(0, 0)")
        pg.click('#filters [data-filter="util"]'); pg.wait_for_timeout(300)
        vis = pg.eval_on_selector_all('article.app', 'els => els.filter(e => getComputedStyle(e).display !== "none" && !e.hidden).length')
        check('H17 유틸/게임 필터 → 칩 숫자만큼 표시', vis == chips['util'], (vis, chips['util']))
        vis_names = pg.eval_on_selector_all('article.app', 'els => els.filter(e => getComputedStyle(e).display !== "none" && !e.hidden).map(e => e.querySelector(".app-name").textContent.trim())')
        check('H18 유틸/게임 필터에 시네마틱 3D 씬 스튜디오 포함', '시네마틱 3D 씬 스튜디오' in vis_names, vis_names[:5])
        pg.click('#filters [data-filter="all"]'); pg.wait_for_timeout(300)
        vis2 = pg.eval_on_selector_all('article.app', 'els => els.filter(e => getComputedStyle(e).display !== "none" && !e.hidden).length')
        check('H19 전체 필터 → 전체 카드', vis2 == total, vis2)
        # 카드 스크린샷
        el = pg.query_selector('article.app[data-cinematic-3d-studio="1"]')
        if el:
            el.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
            el.screenshot(path=str(TESTDIR / 'hub-card-1440.png'))
        check('H20 콘솔 에러 0', len(errs) == 0, errs[:3])
        ctx.close(); b.close()
finally:
    srv.terminate()

sm = (REPO / 'sitemap.xml').read_text(encoding='utf-8')
locs = re.findall(r'<loc>([^<]+)</loc>', sm)
check('H21 sitemap에 앱·소개 등록', 'https://hakmin0509.github.io/cinematic-3d-studio/' in locs and 'https://hakmin0509.github.io/cinematic-3d-studio/intro.html' in locs)
check('H22 sitemap loc 중복 없음', len(set(locs)) == len(locs), len(locs) - len(set(locs)))
try:
    root = ET.fromstring(sm)
    n = len(root.findall('{http://www.sitemaps.org/schemas/sitemap/0.9}url'))
    check('H23 sitemap XML 유효·url 수', n == len(locs), (n, len(locs)))
except Exception as e:
    check('H23 sitemap XML 유효·url 수', False, str(e))

passed = sum(1 for r in results if r[1])
print('\n==== %d/%d PASS ====' % (passed, len(results)))
for r in results:
    if not r[1]:
        print('FAILED ::', r[0], '::', r[2])
(TESTDIR / 'hub-test.log').write_text('\n'.join(('PASS ' if c else 'FAIL ') + n + ((' :: ' + str(e)) if e != '' else '') for n, c, e in results) + '\n\n==== %d/%d PASS ====\n' % (passed, len(results)), encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
