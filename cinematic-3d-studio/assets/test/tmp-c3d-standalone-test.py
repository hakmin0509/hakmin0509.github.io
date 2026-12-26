#!/usr/bin/env python3
"""시네마틱 3D 씬 스튜디오 — PC 단독 HTML(file://) 테스트 (Playwright)"""
import base64, json, os, struct, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

SA = Path('/workspace/downloads/시네마틱_3D_씬_스튜디오.html')
TESTDIR = Path('/workspace/projects/cinematic-3d-studio/assets/test')
TESTDIR.mkdir(parents=True, exist_ok=True)
URL = 'file://' + str(SA)

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra != '' else ''), flush=True)

s = SA.read_text(encoding='utf-8')
check('T01 단독 HTML 존재·용량', SA.stat().st_size > 120000, SA.stat().st_size)
check('T02 manifest·canonical·SW 등록 없음', ('rel="manifest"' not in s) and ('rel="canonical"' not in s) and ('serviceWorker.register' not in s) and ('navigator.serviceWorker' not in s.split('SW-REG-START')[0][-200:] + ''))
check('T03 standalone-file 메타·data URI 아이콘', 'name="standalone-file"' in s and 'apple-touch-icon" href="data:image/png;base64,' in s)
ext_scripts = [m for m in __import__('re').findall(r'<script[^>]+src="([^"]+)"', s)]
check('T04 외부 스크립트·스타일 요청 없음', len(ext_scripts) == 0 and '<link rel="stylesheet"' not in s, ext_scripts)
check('T05 소개 링크는 사이트 주소로 치환', 'https://hakmin0509.github.io/cinematic-3d-studio/intro.html' in s and 'href="./intro.html"' not in s)

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
with sync_playwright() as p:
    b = p.chromium.launch(env=env)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', device_scale_factor=1, accept_downloads=True)
    pg = ctx.new_page(); pg.set_default_timeout(20000)
    errors = []; reqs = []
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errors.append('console: ' + m.text[:160]) if m.type == 'error' else None)
    pg.on('request', lambda r: reqs.append(r.url))
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1400)

    info = pg.evaluate('() => window.__cine ? window.__cine.info() : null')
    check('T06 file:// 에서 앱 초기화·루프 동작', bool(info) and info['frames'] > 10 and info['state']['scene'] == 'manhattan', (info or {}).get('frames'))
    check('T07 네트워크 요청 0 (file:// 외 없음)', all(u.startswith('file://') or u.startswith('blob:') or u.startswith('data:') for u in reqs), [u for u in reqs if not u.startswith('file://')][:5])
    check('T08 서비스워커 미등록', pg.evaluate("async () => { try { if (!('serviceWorker' in navigator)) return 0; const rs = await navigator.serviceWorker.getRegistrations(); return rs.length; } catch (e) { return 0; } }") == 0)
    s0 = pg.evaluate('() => window.__cine.sample()')
    check('T09 캔버스에 장면이 그려짐', s0['n'] > 1000 and (s0['r'] + s0['g'] + s0['b']) > 30, s0)

    hashes = {}
    for sc in ['manhattan', 'village', 'seoul', 'studio']:
        pg.click('#panel-studio [data-scene="%s"]' % sc); pg.wait_for_timeout(450)
        hashes[sc] = pg.evaluate('() => window.__cine.sample().hash')
        inf = pg.evaluate('() => window.__cine.info()')
        check('T10 씬 %s 동작' % sc, inf['state']['scene'] == sc and inf['faces'] > 10 and hashes[sc] != 0, (inf['faces'], hashes[sc]))
    check('T11 씬 4종 화면 서로 다름', len(set(hashes.values())) == 4, hashes)

    # 분위기·카메라·날씨·비율
    pg.click('#tab-direct'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-mood="neon"]'); pg.wait_for_timeout(250)
    pg.click('#panel-direct [data-cam="street"]'); pg.wait_for_timeout(250)
    pg.click('#panel-direct [data-weather="rain"]'); pg.wait_for_timeout(250)
    pg.click('#panel-direct [data-ratio="9:16"]'); pg.wait_for_timeout(250)
    pg.click('#tab-studio'); pg.wait_for_timeout(350)
    inf = pg.evaluate('() => window.__cine.info()')
    check('T12 분위기·카메라·날씨·비율 전환', inf['state']['mood'] == 'neon' and inf['state']['camMove'] == 'street' and inf['state']['weather'] == 'rain' and inf['state']['ratio'] == '9:16' and inf['disp']['h'] > inf['disp']['w'], (inf['state'], inf['disp']))

    # 전광판 문구
    pg.click('#tab-direct'); pg.wait_for_timeout(150)
    pg.fill('#billboardInput', '몇도냥'); pg.wait_for_timeout(500)
    check('T13 전광판 문구 반영', pg.evaluate('() => window.__cine.info().state.billboard') == '몇도냥' and '몇도냥' in pg.inner_text('#billboardLive'), pg.inner_text('#billboardLive'))
    pg.click('#tab-direct'); pg.click('#panel-direct [data-ratio="16:9"]'); pg.wait_for_timeout(250)

    # PNG 저장
    pg.click('#tab-export'); pg.wait_for_timeout(200)
    with pg.expect_download(timeout=15000) as dl:
        pg.click('#btnPngHd')
    d = dl.value; out = TESTDIR / 'standalone-export.png'; d.save_as(str(out))
    data = out.read_bytes()
    sz = None
    if data[:8] == b'\x89PNG\r\n\x1a\n':
        sz = struct.unpack('>II', data[16:24])
    check('T14 단독 HTML에서 PNG 저장(1920×1080)', sz == (1920, 1080) and len(data) > 50000 and d.suggested_filename.endswith('.png'), (sz, len(data)))

    # 프리셋 저장 → 새로고침 유지
    pg.fill('#presetName', '단독 테스트'); pg.click('#btnPresetSave'); pg.wait_for_timeout(300)
    check('T15 프리셋 저장(localStorage)', pg.evaluate("() => JSON.parse(localStorage.getItem('cinematic3d-presets-v1') || '[]').length") == 1)
    pg.wait_for_timeout(300)
    pg.reload(wait_until='load'); pg.wait_for_timeout(1200)
    inf = pg.evaluate('() => window.__cine.info()')
    check('T16 새로고침 후 세팅·프리셋 유지', inf['state']['mood'] == 'neon' and inf['state']['billboard'] == '몇도냥' and pg.evaluate("() => JSON.parse(localStorage.getItem('cinematic3d-presets-v1') || '[]').length") == 1, inf['state'])

    # 9:16 PNG
    pg.click('#tab-direct'); pg.click('#panel-direct [data-ratio="9:16"]'); pg.wait_for_timeout(250)
    pg.click('#tab-export'); pg.wait_for_timeout(200)
    with pg.expect_download(timeout=15000) as dl:
        pg.click('#btnPngHd')
    d = dl.value; out2 = TESTDIR / 'standalone-export-9x16.png'; d.save_as(str(out2))
    data2 = out2.read_bytes()
    sz2 = struct.unpack('>II', data2[16:24]) if data2[:8] == b'\x89PNG\r\n\x1a\n' else None
    check('T17 단독 HTML 9:16 PNG(1080×1920)', sz2 == (1080, 1920), sz2)

    # 넘침 0 (390)
    ctx.close()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', device_scale_factor=1, is_mobile=True, has_touch=True)
    pg = ctx.new_page(); e2 = []
    pg.on('pageerror', lambda e: e2.append(str(e)))
    pg.on('console', lambda m: e2.append(m.text[:120]) if m.type == 'error' else None)
    pg.goto(URL, wait_until='load'); pg.wait_for_timeout(900)
    ov = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
    check('T18 390px 가로 넘침 0', ov <= 0, ov)
    check('T19 단독 HTML 콘솔 에러 0', len(errors) == 0 and len(e2) == 0, (errors[:3], e2[:3]))
    ctx.close(); b.close()

passed = sum(1 for r in results if r[1])
print('\n==== %d/%d PASS ====' % (passed, len(results)))
for r in results:
    if not r[1]:
        print('FAILED ::', r[0], '::', r[2])
(TESTDIR / 'standalone-test.log').write_text('\n'.join(('PASS ' if c else 'FAIL ') + n + ((' :: ' + str(e)) if e != '' else '') for n, c, e in results) + '\n\n==== %d/%d PASS ====\n' % (passed, len(results)), encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
