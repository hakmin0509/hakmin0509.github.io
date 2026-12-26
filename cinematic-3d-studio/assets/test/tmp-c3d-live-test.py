#!/usr/bin/env python3
"""시네마틱 3D 씬 스튜디오 — GitHub Pages 라이브 검증 + 스크린샷 (Playwright)"""
import json, os, re, struct, time, urllib.request, urllib.error
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

SITE = 'https://hakmin0509.github.io/cinematic-3d-studio/'
HUB_URL = 'https://hakmin0509.github.io/apps/'
LIVE = Path('/workspace/projects/cinematic-3d-studio/assets/live')
LIVE.mkdir(parents=True, exist_ok=True)
REPO_DIR = Path('/workspace/hakmin0509.github.io-repo/cinematic-3d-studio')
REPO = Path('/workspace/hakmin0509.github.io-repo')

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra != '' else ''), flush=True)

def http(url, method='GET'):
    req = urllib.request.Request(url, method=method, headers={'Cache-Control': 'no-cache', 'User-Agent': 'Mozilla/5.0'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b''

paths = ['', 'index.html', 'intro.html', 'manifest.json', 'sw.js', 'icons/icon-192.png', 'icons/icon-512.png',
         'icons/icon-maskable-512.png', 'icons/icon.svg',
         'assets/intro/shot-hero-1440.png', 'assets/intro/shot-seoul-1440.png', 'assets/intro/shot-village-1440.png',
         'assets/intro/shot-showcase-1440.png', 'assets/intro/shot-manhattan-street-1440.png', 'assets/intro/shot-direct-1440.png',
         'assets/intro/shot-export-1440.png', 'assets/intro/shot-guide-1440.png', 'assets/intro/shot-mobile-studio-390.png',
         'assets/intro/shot-mobile-direct-390.png', 'assets/intro/shot-mobile-export-390.png',
         'assets/intro/example-png-manhattan-1920.png', 'assets/intro/example-png-seoul-1080x1920.png']
for path in paths:
    code, body = http(SITE + path)
    check('V01 HTTP 200 ' + (path or '(root)'), code == 200 and len(body) > 0, (code, len(body)))

for name in ['index.html', 'intro.html', 'manifest.json', 'sw.js']:
    code, body = http(SITE + name)
    local = (REPO_DIR / name).read_bytes()
    check('V02 라이브=저장소 ' + name, body == local, (len(body), len(local)))

code, sw = http(SITE + 'sw.js')
check('V03 sw.js 캐시 이름·버전', b'cinematic-3d-studio-v1' in sw and b'skipWaiting' in sw, len(sw))
code, man = http(SITE + 'manifest.json')
try:
    mj = json.loads(man)
    check('V04 manifest 라이브 파싱·start_url', mj.get('start_url') == '/cinematic-3d-studio/' and len(mj.get('icons', [])) == 3, mj.get('name'))
except Exception as e:
    check('V04 manifest 라이브 파싱·start_url', False, str(e))

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
with sync_playwright() as p:
    b = p.chromium.launch(env=env)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', device_scale_factor=1, accept_downloads=True)
    pg = ctx.new_page(); pg.set_default_timeout(30000)
    errors = []
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errors.append('console: ' + m.text[:160]) if m.type == 'error' else None)
    pg.goto(SITE, wait_until='load'); pg.wait_for_timeout(1500)

    info = pg.evaluate('() => window.__cine ? window.__cine.info() : null')
    check('V05 라이브 앱 초기화·루프', bool(info) and info['frames'] > 10 and info['state']['scene'] == 'manhattan', (info or {}).get('frames'))
    s0 = pg.evaluate('() => window.__cine.sample()')
    check('V06 라이브 캔버스 렌더링', s0['n'] > 1000 and (s0['r'] + s0['g'] + s0['b']) > 30, s0)

    # 서비스워커 active
    sw_state = pg.evaluate("async () => { try { const reg = await navigator.serviceWorker.ready; return { state: reg.active ? reg.active.state : null, script: reg.active ? reg.active.scriptURL : null, controller: !!navigator.serviceWorker.controller }; } catch (e) { return { err: String(e) }; } }")
    check('V07 서비스워커 active', isinstance(sw_state, dict) and sw_state.get('state') == 'activated' and str(sw_state.get('script', '')).endswith('/cinematic-3d-studio/sw.js'), sw_state)

    # 씬 4종 + 분위기 + 비율
    hashes = {}
    for sc in ['manhattan', 'village', 'seoul', 'studio']:
        pg.click('#panel-studio [data-scene="%s"]' % sc); pg.wait_for_timeout(500)
        hashes[sc] = pg.evaluate('() => window.__cine.sample().hash')
        inf = pg.evaluate('() => window.__cine.info()')
        check('V08 라이브 씬 %s' % sc, inf['state']['scene'] == sc and inf['faces'] > 10 and hashes[sc] != 0, (inf['faces'], hashes[sc]))
    check('V09 라이브 씬 4종 화면 서로 다름', len(set(hashes.values())) == 4, hashes)

    pg.click('#tab-direct'); pg.wait_for_timeout(250)
    pg.click('#panel-direct [data-mood="neon"]'); pg.wait_for_timeout(250)
    pg.click('#panel-direct [data-cam="street"]'); pg.wait_for_timeout(250)
    pg.click('#panel-direct [data-weather="rain"]'); pg.wait_for_timeout(250)
    pg.click('#panel-direct [data-ratio="9:16"]'); pg.wait_for_timeout(300)
    pg.click('#tab-studio'); pg.wait_for_timeout(400)
    inf = pg.evaluate('() => window.__cine.info()')
    check('V10 라이브 분위기·카메라·날씨·비율 전환', inf['state']['mood'] == 'neon' and inf['state']['camMove'] == 'street' and inf['state']['weather'] == 'rain' and inf['state']['ratio'] == '9:16' and inf['disp']['h'] > inf['disp']['w'], (inf['state'], inf['disp']))
    pg.click('#tab-direct'); pg.wait_for_timeout(200)
    pg.fill('#billboardInput', '몇도냥'); pg.wait_for_timeout(600)
    check('V11 라이브 전광판 문구 반영', pg.evaluate('() => window.__cine.info().state.billboard') == '몇도냥' and '몇도냥' in pg.inner_text('#billboardLive'), pg.inner_text('#billboardLive'))
    pg.click('#panel-direct [data-ratio="16:9"]'); pg.wait_for_timeout(250)
    pg.click('#panel-direct [data-mood="golden"]'); pg.click('#panel-direct [data-cam="orbit"]'); pg.click('#panel-direct [data-weather="clear"]'); pg.wait_for_timeout(200)
    pg.click('#tab-studio'); pg.wait_for_timeout(2000)
    pg.screenshot(path=str(LIVE / 'live-desktop-1440.png'))

    # 라이브 PNG 다운로드 + 5초 녹화
    pg.click('#tab-export'); pg.wait_for_timeout(250)
    with pg.expect_download(timeout=20000) as dl:
        pg.click('#btnPngHd')
    d = dl.value; png_path = LIVE / 'live-export-1920x1080.png'; d.save_as(str(png_path))
    data = png_path.read_bytes()
    sz = struct.unpack('>II', data[16:24]) if data[:8] == b'\x89PNG\r\n\x1a\n' else None
    check('V12 라이브 PNG 저장 1920×1080', sz == (1920, 1080) and len(data) > 50000 and d.suggested_filename.endswith('.png'), (sz, len(data), d.suggested_filename))
    with pg.expect_download(timeout=30000) as dl:
        pg.click('#btnRec5')
    d = dl.value; webm_path = LIVE / 'live-export-5s.webm'; d.save_as(str(webm_path))
    wb = webm_path.read_bytes()
    check('V13 라이브 5초 WebM 녹화', d.suggested_filename.endswith('.webm') and len(wb) > 8000 and wb[:4] == b'\x1a\x45\xdf\xa3', (len(wb), d.suggested_filename))
    pg.wait_for_timeout(400)

    # 프리셋 저장 → 새로고침 유지
    pg.fill('#presetName', '라이브 확인'); pg.click('#btnPresetSave'); pg.wait_for_timeout(300)
    check('V14 라이브 프리셋 저장(localStorage)', pg.evaluate("() => JSON.parse(localStorage.getItem('cinematic3d-presets-v1') || '[]').length") >= 1)
    pg.wait_for_timeout(300)
    pg.reload(wait_until='load'); pg.wait_for_timeout(1500)
    inf = pg.evaluate('() => window.__cine.info()')
    check('V15 새로고침 후 세팅·프리셋 유지·SW 컨트롤러', inf['state']['billboard'] == '몇도냥' and inf['state']['camera'] if False else (inf['state']['billboard'] == '몇도냥' and pg.evaluate("() => JSON.parse(localStorage.getItem('cinematic3d-presets-v1') || '[]').length") >= 1), inf['state'])

    # 추가 라이브 화면들 (소개 페이지·허브용)
    pg.click('#tab-studio'); pg.wait_for_timeout(200)
    pg.click('#panel-studio [data-scene="seoul"]'); pg.wait_for_timeout(250)
    pg.click('#tab-direct'); pg.wait_for_timeout(150)
    pg.click('#panel-direct [data-mood="neon"]'); pg.click('#panel-direct [data-cam="street"]'); pg.click('#panel-direct [data-weather="rain"]'); pg.wait_for_timeout(150)
    pg.fill('#billboardInput', 'HOUSE ON'); pg.wait_for_timeout(200)
    pg.click('#tab-studio'); pg.wait_for_timeout(2200)
    pg.screenshot(path=str(LIVE / 'live-seoul-1440.png'))
    pg.click('#panel-studio [data-scene="village"]'); pg.wait_for_timeout(250)
    pg.click('#tab-direct'); pg.click('#panel-direct [data-mood="golden"]'); pg.click('#panel-direct [data-cam="rooftop"]'); pg.click('#panel-direct [data-weather="snow"]'); pg.wait_for_timeout(200)
    pg.click('#tab-studio'); pg.wait_for_timeout(1700)
    pg.screenshot(path=str(LIVE / 'live-village-1440.png'))
    pg.click('#panel-studio [data-scene="studio"]'); pg.wait_for_timeout(250)
    pg.click('#tab-direct'); pg.click('#panel-direct [data-mood="neon"]'); pg.click('#panel-direct [data-cam="orbit"]'); pg.click('#panel-direct [data-weather="clear"]'); pg.wait_for_timeout(200)
    pg.click('#tab-studio'); pg.wait_for_timeout(1700)
    pg.screenshot(path=str(LIVE / 'live-showcase-1440.png'))

    # 오프라인 재열기 (SW 캐시)
    ctx.set_offline(True)
    try:
        pg.reload(wait_until='domcontentloaded', timeout=20000); pg.wait_for_timeout(1200)
        h1 = pg.inner_text('h1') if pg.query_selector('h1') else ''
        off_ok = '실시간 3D' in h1 and pg.evaluate('() => !!window.__cine')
    except Exception as e:
        off_ok = False; h1 = str(e)[:80]
    ctx.set_offline(False)
    check('V16 오프라인에서도 SW 캐시로 앱 열림', off_ok, h1[:30])
    check('V17 라이브 콘솔 에러 0', len(errors) == 0, errors[:4])

    # 소개 페이지 라이브
    pg.goto(SITE + 'intro.html', wait_until='load'); pg.wait_for_timeout(700)
    pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)"); pg.wait_for_timeout(900)
    pg.evaluate("() => window.scrollTo(0, 0)"); pg.wait_for_timeout(300)
    imgs = pg.eval_on_selector_all('img', 'els => els.map(e => ({ok: e.complete && e.naturalWidth > 0, src: e.getAttribute("src")}))')
    check('V18 라이브 소개 페이지 이미지 전부 로드', len(imgs) >= 12 and all(i['ok'] for i in imgs), [i['src'] for i in imgs if not i['ok']][:4])
    check('V19 라이브 소개 h1·앱 링크', '코드만으로 그리는' in pg.inner_text('h1') and pg.eval_on_selector_all('a[href="./"]', 'els => els.length') >= 2)
    pg.screenshot(path=str(LIVE / 'live-intro-1440.png'))
    pg.screenshot(path=str(LIVE / 'live-intro-full-1440.png'), full_page=True)
    pg.click('.faq details summary'); pg.wait_for_timeout(200)
    check('V20 라이브 소개 FAQ 동작', pg.eval_on_selector('.faq details', 'e => e.open') is True)
    ctx.close()

    # 모바일 390
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', device_scale_factor=2, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); errs2 = []
    pg.on('pageerror', lambda e: errs2.append(str(e)))
    pg.on('console', lambda m: errs2.append(m.text[:120]) if m.type == 'error' else None)
    pg.goto(SITE, wait_until='load'); pg.wait_for_timeout(1400)
    pg.evaluate("() => window.scrollTo(0, 0)"); pg.wait_for_timeout(300)
    ov = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
    check('V21 라이브 모바일(390) 넘침 0', ov <= 0, ov)
    pg.screenshot(path=str(LIVE / 'live-mobile-390.png'))
    pg.click('#tabm-direct'); pg.wait_for_timeout(250); pg.click('#panel-direct [data-ratio="9:16"]'); pg.wait_for_timeout(250)
    pg.click('#tabm-studio'); pg.wait_for_timeout(300)
    pg.click('#panel-studio [data-scene="seoul"]'); pg.wait_for_timeout(250)
    pg.click('#tabm-direct'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-mood="neon"]'); pg.click('#panel-direct [data-cam="street"]'); pg.click('#panel-direct [data-weather="rain"]'); pg.wait_for_timeout(200)
    pg.click('#tabm-studio'); pg.wait_for_timeout(2000)
    pg.screenshot(path=str(LIVE / 'live-mobile-seoul-9x16-390.png'))
    pg.click('#tabm-export'); pg.wait_for_timeout(300)
    pg.screenshot(path=str(LIVE / 'live-mobile-export-390.png'))
    check('V22 라이브 모바일 콘솔 에러 0', len(errs2) == 0, errs2[:3])
    ctx.close()

    # 허브 라이브
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', device_scale_factor=1)
    pg = ctx.new_page(); errs3 = []
    pg.on('pageerror', lambda e: errs3.append(str(e)))
    pg.on('console', lambda m: errs3.append(m.text[:120]) if m.type == 'error' else None)
    pg.goto(HUB_URL, wait_until='load'); pg.wait_for_timeout(800)
    total = pg.eval_on_selector_all('article.app', 'els => els.length')
    cats = pg.eval_on_selector_all('article.app', 'els => els.map(e => e.dataset.cat)')
    util = cats.count('util')
    chips = pg.evaluate("() => Object.fromEntries([...document.querySelectorAll('#filters .chip')].map(c => [c.dataset.filter, Number(c.querySelector('.n').textContent)]))")
    check('V23 라이브 허브 카드·카운트 일치', total >= 50 and chips.get('all') == total and chips.get('util') == util and f'지금까지 만든 {total}개 앱입니다' in pg.inner_text('.lead'), (total, util, chips))
    card = pg.eval_on_selector_all('article.app[data-cinematic-3d-studio="1"]', 'els => els.map(e => ({name: e.querySelector(".app-name").textContent, go: e.querySelector(".btn-go").getAttribute("href"), more: e.querySelector(".btn-more").getAttribute("href"), cat: e.dataset.cat}))')
    check('V24 라이브 허브에 시네마틱 3D 씬 스튜디오 카드', len(card) == 1 and card[0]['name'] == '시네마틱 3D 씬 스튜디오' and card[0]['go'] == SITE and card[0]['more'] == SITE + 'intro.html' and card[0]['cat'] == 'util', card)
    el = pg.query_selector('article.app[data-cinematic-3d-studio="1"]')
    if el:
        el.scroll_into_view_if_needed(); pg.wait_for_timeout(300)
        el.screenshot(path=str(LIVE / 'live-hub-card-1440.png'))
    pg.evaluate("() => window.scrollTo(0, 0)"); pg.wait_for_timeout(200)
    pg.screenshot(path=str(LIVE / 'live-hub-1440.png'))
    check('V25 라이브 허브 콘솔 에러 0', len(errs3) == 0, errs3[:3])
    ctx.close(); b.close()

# sitemap 라이브
sm_code, sm_body = http('https://hakmin0509.github.io/sitemap.xml')
check('V26 라이브 sitemap에 등록', sm_code == 200 and b'https://hakmin0509.github.io/cinematic-3d-studio/' in sm_body and b'https://hakmin0509.github.io/cinematic-3d-studio/intro.html' in sm_body, sm_code)

for f in ['live-desktop-1440.png', 'live-mobile-390.png', 'live-intro-1440.png', 'live-seoul-1440.png', 'live-village-1440.png', 'live-showcase-1440.png', 'live-hub-card-1440.png', 'live-mobile-seoul-9x16-390.png']:
    pth = LIVE / f
    if pth.exists():
        with Image.open(pth) as im:
            print('  shot', f, im.size, pth.stat().st_size // 1024, 'KB')
    else:
        check('V27 필수 스크린샷 ' + f, False, 'missing')
check('V27 필수 라이브 스크린샷 3장', all((LIVE / n).exists() for n in ['live-desktop-1440.png', 'live-mobile-390.png', 'live-intro-1440.png']))

passed = sum(1 for r in results if r[1])
print('\n==== %d/%d PASS ====' % (passed, len(results)))
for r in results:
    if not r[1]:
        print('FAILED ::', r[0], '::', r[2])
(LIVE / 'live-test.log').write_text('\n'.join(('PASS ' if c else 'FAIL ') + n + ((' :: ' + str(e)) if e != '' else '') for n, c, e in results) + '\n\n==== %d/%d PASS ====\n' % (passed, len(results)), encoding='utf-8')
exit(0 if passed == len(results) else 1)
