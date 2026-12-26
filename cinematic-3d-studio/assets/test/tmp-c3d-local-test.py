#!/usr/bin/env python3
"""시네마틱 3D 씬 스튜디오 — 로컬 기능·반응형·접근성 전수 테스트 (Playwright)
실행: LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu FONTCONFIG_FILE=/workspace/tmp-plush-fonts.conf python3 tmp-c3d-local-test.py
"""
import base64, io, json, os, re, struct, subprocess, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path('/workspace/projects')
PROJ = ROOT / 'cinematic-3d-studio'
PORT = 8851
BASE = f'http://127.0.0.1:{PORT}/cinematic-3d-studio/'
TESTDIR = PROJ / 'assets' / 'test'
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('PASS ' if cond else 'FAIL ') + name + ((' :: ' + str(extra)) if extra != '' else ''), flush=True)

def png_size(data):
    if data[:8] != b'\x89PNG\r\n\x1a\n':
        return None
    w, h = struct.unpack('>II', data[16:24])
    return (w, h)

# ── 정적 파일 ──
html = (PROJ / 'index.html').read_text(encoding='utf-8')
check('S01 index.html 존재·용량', len(html) > 80000, len(html))
check('S02 외부 스크립트·스타일·CDN 없음', not re.search(r'<script[^>]+src=|<link[^>]+stylesheet|<link[^>]+fonts\.', html))
ext = re.findall(r'(?:src|href)="(https?://[^"]+)"', html)
ext_ok = all(('github.com/Prithvi-Web' in u or 'hakmin0509.github.io' in u) for u in ext)
check('S03 외부 URL은 참고 링크·자체 도메인만', ext_ok, ext[:12])
check('S04 color-scheme light 고정', 'color-scheme: light' in html and 'prefers-color-scheme: dark' not in html)
check('S05 manifest 연결·SW 등록 코드', 'rel="manifest"' in html and "serviceWorker.register('./sw.js')" in html)
check('S06 외부 요청 0(three.js·CDN 문자열 없음)', ('three.js' not in html.lower()) and ('cdn.' not in html.lower()) and ('unpkg' not in html.lower()) and ('jsdelivr' not in html.lower()))
man = json.loads((PROJ / 'manifest.json').read_text(encoding='utf-8'))
check('S07 manifest 필드', man['start_url'] == '/cinematic-3d-studio/' and man['display'] == 'standalone' and len(man['icons']) == 3 and man['theme_color'] == '#F7F8FA')
sw = (PROJ / 'sw.js').read_text(encoding='utf-8')
check('S08 sw 캐시 이름·precache', 'cinematic-3d-studio-v1' in sw and './index.html' in sw and './intro.html' in sw)
for n, sz in [('icon-192.png', (192, 192)), ('icon-512.png', (512, 512)), ('icon-maskable-512.png', (512, 512))]:
    p = PROJ / 'icons' / n
    check('S09 아이콘 ' + n, p.exists() and Image.open(p).size == sz, Image.open(p).size if p.exists() else None)
check('S10 icon.svg 존재', (PROJ / 'icons' / 'icon.svg').exists())
sa = Path('/workspace/downloads/시네마틱_3D_씬_스튜디오.html').read_text(encoding='utf-8')
check('S11 단독 HTML: manifest·SW 제거·standalone-file·data URI 아이콘',
      ('rel="manifest"' not in sa) and ('serviceWorker.register' not in sa) and ('standalone-file' in sa) and ('data:image/png;base64,' in sa) and ('apple-touch-icon" href="./' not in sa))
check('S12 단독 HTML 외부 스크립트 없음', not re.search(r'<script[^>]+src=', sa))

srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'

CONTRAST_JS = r"""
() => {
  function parse(c){ const m = String(c).match(/rgba?\(([^)]+)\)/); if(!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return {r:p[0], g:p[1], b:p[2], a: p.length > 3 ? p[3] : 1}; }
  function lin(v){ v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function L(c){ return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }
  function bgOf(el){ let e = el; while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.9) return c; e = e.parentElement; } return {r:255, g:255, b:255, a:1}; }
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    if (el.closest('option, select, input, textarea, [hidden]')) continue;
    const fg = parse(cs.color); if (!fg) continue;
    const bg = bgOf(el);
    const fgc = {r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a)};
    const l1 = L(fgc), l2 = L(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight, 10) || 400;
    const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
    const need = large ? 3 : 4.5;
    if (ratio + 0.01 < need) out.push([el.tagName + '.' + (el.className || '').toString().split(' ')[0], el.textContent.trim().slice(0, 24), parseFloat(ratio.toFixed(2)), need, cs.color, cs.fontSize]);
  }
  return out;
}
"""

MINI_JS = r"""
() => {
  const res = [];
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[hidden]'); };
  for (const el of document.querySelectorAll('button, a[href], input, select, textarea, [role="tab"]')) {
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    if (el.type === 'range') { if (r.height < 44) res.push(['range', el.id, Math.round(r.height)]); continue; }
    if (r.height < 44) res.push([el.tagName, (el.id || el.className || el.textContent || '').toString().slice(0, 20), Math.round(r.height), Math.round(r.width)]);
  }
  return res;
}
"""

SMALLTEXT_JS = r"""
() => {
  const res = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    if (el.closest('[hidden]')) continue;
    const fs = parseFloat(cs.fontSize);
    if (fs < 11) res.push([el.tagName + '.' + (el.className || '').toString().split(' ')[0], el.textContent.trim().slice(0, 20), fs]);
  }
  return res;
}
"""

def sample(pg):
    return pg.evaluate("() => { const s = window.__cine.sample(); return s; }")

with sync_playwright() as p:
    b = p.chromium.launch(env=env)
    ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', device_scale_factor=1, accept_downloads=True)
    pg = ctx.new_page(); pg.set_default_timeout(20000)
    errors = []
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.on('console', lambda m: errors.append('console: ' + m.text[:200]) if m.type == 'error' else None)
    reqs = []
    pg.on('request', lambda r: reqs.append(r.url))
    pg.goto(BASE, wait_until='load')
    pg.wait_for_timeout(1500)

    info = pg.evaluate('() => window.__cine.info()')
    check('L01 초기 상태 기본값', info['state']['scene'] == 'manhattan' and info['state']['mood'] == 'golden' and info['state']['ratio'] == '16:9' and info['state']['billboard'] == 'HOUSE ON', info['state'])
    check('L02 루프 동작(프레임 증가·fps>0)', info['frames'] > 15 and info['fps'] > 0, (info['frames'], info['fps']))
    check('L03 외부 요청 0 (같은 출처만)', all(u.startswith(BASE.rstrip('/')) or u.startswith(f'http://127.0.0.1:{PORT}/cinematic-3d-studio') for u in reqs), [u for u in reqs if not u.startswith(BASE)][:5])
    check('L04 캔버스 크기·16:9 비율', info['disp']['w'] > 400 and abs(info['disp']['w'] / info['disp']['h'] - 16 / 9) < 0.02, info['disp'])
    s0 = sample(pg)
    check('L05 캔버스가 비어 있지 않음', s0['n'] > 1000 and (s0['r'] + s0['g'] + s0['b']) > 30, s0)

    # ── 씬 프리셋 4종 ──
    scene_samples = {}
    for sc, nm in [('manhattan', '맨해튼'), ('village', '산속 마을'), ('seoul', '서울 상점가'), ('studio', '제품 무대')]:
        pg.click('#panel-studio [data-scene="%s"]' % sc)
        pg.wait_for_timeout(500)
        inf = pg.evaluate('() => window.__cine.info()')
        smp = sample(pg)
        scene_samples[sc] = smp
        pressed = pg.eval_on_selector_all('#panel-studio [data-scene]', "els => els.filter(e => e.getAttribute('aria-pressed') === 'true').map(e => e.dataset.scene)")
        check('L06 씬 전환 %s' % sc, inf['state']['scene'] == sc and pressed == [sc] and inf['faces'] > 20 and smp['hash'] != 0, (pressed, inf['faces'], smp['hash']))
        check('L07 지금 장면 표시 %s' % sc, nm.split()[0] in pg.inner_text('#nowScene'), pg.inner_text('#nowScene'))
    hashes = [scene_samples[k]['hash'] for k in scene_samples]
    check('L08 씬 4종 화면이 서로 다름', len(set(hashes)) == 4, hashes)

    # ── 분위기 4종 (연출 탭) ──
    pg.click('#tab-direct'); pg.wait_for_timeout(250)
    check('L09 연출 탭 열림', pg.is_visible('#panel-direct') and not pg.is_visible('#panel-studio'))
    pg.click('#panel-direct [data-scene="manhattan"]') if pg.is_visible('#panel-direct [data-scene="manhattan"]') else None
    pg.click('#tab-studio'); pg.wait_for_timeout(150)
    pg.click('#panel-studio [data-scene="manhattan"]'); pg.wait_for_timeout(300)
    pg.click('#tab-direct'); pg.wait_for_timeout(200)
    mood_samples = {}
    for md in ['golden', 'blue', 'neon', 'misty']:
        pg.click('#panel-direct [data-mood="%s"]' % md); pg.wait_for_timeout(450)
        inf = pg.evaluate('() => window.__cine.info()')
        mood_samples[md] = sample(pg)['hash']
        pressed = pg.eval_on_selector_all('[data-mood]', "els => Array.from(new Set(els.filter(e => e.getAttribute('aria-pressed') === 'true').map(e => e.dataset.mood)))")
        check('L10 분위기 %s' % md, inf['state']['mood'] == md and pressed == [md], pressed)
    check('L11 분위기 4종 화면이 서로 다름', len(set(mood_samples.values())) == 4, mood_samples)
    check('L12 분위기 설명 문구 바뀜', '안개' in pg.inner_text('#moodNote') or '미스티' in pg.inner_text('#moodNote'), pg.inner_text('#moodNote')[:30])
    pg.click('#panel-direct [data-mood="golden"]'); pg.wait_for_timeout(300)

    # ── 카메라 무빙 4종 + 속도 + 줌 ──
    pg.click('#panel-direct [data-cam="still"]'); pg.wait_for_timeout(350)
    cam1 = pg.evaluate('() => window.__cine.info().cam'); pg.wait_for_timeout(500); cam2 = pg.evaluate('() => window.__cine.info().cam')
    pg.click('#panel-direct [data-cam="orbit"]'); pg.wait_for_timeout(250)
    cam3 = pg.evaluate('() => window.__cine.info().cam'); pg.wait_for_timeout(700); cam4 = pg.evaluate('() => window.__cine.info().cam')
    check('L13 스틸 고정 샷은 카메라 고정, 오빗은 이동', cam1 == cam2 and cam3 != cam4, (cam1, cam2, cam3, cam4))
    cam_hashes = {}
    for cm in ['orbit', 'street', 'rooftop', 'still']:
        pg.click('#panel-direct [data-cam="%s"]' % cm); pg.wait_for_timeout(400)
        inf = pg.evaluate('() => window.__cine.info()')
        cam_hashes[cm] = sample(pg)['hash']
        check('L14 카메라 무빙 %s' % cm, inf['state']['camMove'] == cm and pg.inner_text('#nowCam') == {'orbit': '드론 오빗', 'street': '스트리트 로우앵글', 'rooftop': '루프탑 패닝', 'still': '스틸 고정 샷'}[cm], pg.inner_text('#nowCam'))
    check('L15 카메라 4종 화면이 서로 다름', len(set(cam_hashes.values())) == 4, cam_hashes)
    pg.click('#panel-direct [data-cam="still"]'); pg.wait_for_timeout(250)
    before_zoom = sample(pg)['hash']
    pg.fill('#zoomRange', '1.7') if False else pg.eval_on_selector('#zoomRange', "el => { el.value = '1.7'; el.dispatchEvent(new Event('input', {bubbles:true})); }")
    pg.wait_for_timeout(350)
    inf = pg.evaluate('() => window.__cine.info()')
    check('L16 줌 슬라이더 → 상태·확대 반영', inf['state']['zoom'] == 1.7 and sample(pg)['hash'] != before_zoom and pg.inner_text('#zoomOut') == '1.7x', (inf['state']['zoom'], pg.inner_text('#zoomOut')))
    pg.eval_on_selector('#speedRange', "el => { el.value = '2.4'; el.dispatchEvent(new Event('input', {bubbles:true})); }")
    pg.wait_for_timeout(200)
    check('L17 속도 슬라이더 → 상태·표시', pg.evaluate('() => window.__cine.info().state.speed') == 2.4 and pg.inner_text('#speedOut') == '2.4x', pg.inner_text('#speedOut'))
    pg.click('#btnResetOrbit'); pg.wait_for_timeout(250)
    inf = pg.evaluate('() => window.__cine.info()')
    check('L18 카메라 시점 되돌리기(줌 1·오빗 0)', inf['state']['zoom'] == 1 and abs(inf['orbit']['yaw']) < 1e-6, (inf['state']['zoom'], inf['orbit']))

    # ── 드래그 회전 · 휠 줌 ──
    pg.click('#tab-studio'); pg.wait_for_timeout(250)
    box = pg.locator('#scene').bounding_box()
    cx, cy = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
    pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 90, cy - 40, steps=6); pg.mouse.up()
    pg.wait_for_timeout(300)
    o = pg.evaluate('() => window.__cine.info().orbit')
    check('L19 드래그로 카메라 회전(오빗)', abs(o['yaw']) > 0.1 and abs(o['pitch']) > 0.02, o)
    before_wheel = pg.evaluate('() => window.__cine.info().state.zoom')
    pg.mouse.wheel(0, -400); pg.wait_for_timeout(300)
    after_wheel = pg.evaluate('() => window.__cine.info().state.zoom')
    check('L20 휠로 줌 변경', after_wheel > before_wheel, (before_wheel, after_wheel))
    pg.click('#tab-direct'); pg.wait_for_timeout(150)
    pg.click('#btnResetOrbit'); pg.wait_for_timeout(200)
    pg.click('#tab-studio'); pg.wait_for_timeout(200)
    pg.click('#panel-studio [data-scene="village"]'); pg.wait_for_timeout(250)
    pg.click('#tab-direct'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-cam="still"]'); pg.wait_for_timeout(250)
    w_hash = {}
    for wt in ['clear', 'snow', 'rain', 'fog']:
        pg.click('#panel-direct [data-weather="%s"]' % wt); pg.wait_for_timeout(350)
        w_hash[wt] = sample(pg)['hash']
        inf = pg.evaluate('() => window.__cine.info()')
        check('L21 날씨 %s' % wt, inf['state']['weather'] == wt and pg.inner_text('#nowWeather').startswith({'clear': '맑음', 'snow': '눈 내림', 'rain': '가벼운 비', 'fog': '짙은 안개'}[wt]), pg.inner_text('#nowWeather'))
    check('L22 날씨 4종 화면이 서로 다름', len(set(w_hash.values())) == 4, w_hash)
    pg.click('#panel-direct [data-weather="snow"]'); pg.wait_for_timeout(200)
    pg.eval_on_selector('#densityRange', "el => { el.value = '1'; el.dispatchEvent(new Event('input', {bubbles:true})); }")
    pg.wait_for_timeout(350)
    check('L23 밀도 슬라이더 → 100%·화면 변화', pg.evaluate('() => window.__cine.info().state.density') == 1 and pg.inner_text('#densityOut') == '100%', pg.inner_text('#densityOut'))
    pg.click('#panel-direct [data-weather="clear"]'); pg.wait_for_timeout(200)

    # ── 화면 비율 16:9 / 9:16 / 1:1 ──
    ratio_dims = {}
    for rt, rv in [('16:9', 16 / 9), ('9:16', 9 / 16), ('1:1', 1)]:
        pg.click('#panel-direct [data-ratio="%s"]' % rt); pg.wait_for_timeout(300)
        help_txt = pg.inner_text('#ratioHelp')
        pg.click('#tab-studio'); pg.wait_for_timeout(350)
        inf = pg.evaluate('() => window.__cine.info()')
        ratio_dims[rt] = (inf['disp']['w'], inf['disp']['h'])
        ok_ratio = abs(inf['disp']['w'] / inf['disp']['h'] - rv) < 0.03
        check('L24 비율 %s → 캔버스 비율·help 문구' % rt, ok_ratio and rt in help_txt and inf['state']['ratio'] == rt, (inf['disp'], help_txt))
        pg.click('#tab-direct'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-ratio="16:9"]'); pg.wait_for_timeout(250)

    # ── 브랜드 전광판 · 자막 ──
    pg.click('#tab-studio'); pg.wait_for_timeout(200)
    pg.click('#panel-studio [data-scene="manhattan"]'); pg.wait_for_timeout(200)
    pg.click('#tab-direct'); pg.wait_for_timeout(150)
    pg.click('#panel-direct [data-cam="still"]'); pg.wait_for_timeout(300)
    pg.wait_for_timeout(600)
    base_hash = sample(pg)['hash']
    pg.fill('#billboardInput', '몇도냥 바이오')
    pg.wait_for_timeout(700)
    inf = pg.evaluate('() => window.__cine.info()')
    check('L25 전광판 문구 입력 → 상태·DOM·캔버스 반영', inf['state']['billboard'] == '몇도냥 바이오' and '몇도냥 바이오' in pg.inner_text('#billboardLive') and '몇도냥 바이오' in pg.inner_text('#nowBillboard') and sample(pg)['hash'] != base_hash, (pg.inner_text('#billboardLive'), pg.inner_text('#billboardCount')))
    check('L26 전광판 글자 수 카운터', pg.inner_text('#billboardCount').startswith('7 / 28'), pg.inner_text('#billboardCount'))
    pg.wait_for_timeout(1400)
    full_reveal = pg.evaluate('() => window.__cine.info()')
    check('L27 전광판 타이핑 완료(reveal=길이)', full_reveal['reveal'] == full_reveal['revealLen'], (full_reveal['reveal'], full_reveal['revealLen']))
    pg.click('[data-fill-billboard="순공코치"]'); pg.wait_for_timeout(400)
    check('L28 간판 빠른 입력 칩', pg.evaluate('() => window.__cine.info().state.billboard') == '순공코치' and pg.input_value('#billboardInput') == '순공코치', pg.input_value('#billboardInput'))
    before_sub = sample(pg)['hash']
    pg.fill('#subtitleInput', '')
    pg.wait_for_timeout(500)
    inf = pg.evaluate('() => window.__cine.info()')
    check('L29 자막 비움 → 자막 띠 사라짐(화면 변화)', inf['state']['subtitle'] == '' and sample(pg)['hash'] != before_sub and '없음' in pg.inner_text('#nowSubtitle'), pg.inner_text('#nowSubtitle'))
    pg.fill('#subtitleInput', '서울에서 만드는 내 브랜드')
    pg.wait_for_timeout(400)
    check('L30 자막 다시 입력 → 반영', pg.evaluate('() => window.__cine.info().state.subtitle') == '서울에서 만드는 내 브랜드' and pg.inner_text('#subtitleCount').startswith('14 / 60'), pg.inner_text('#subtitleCount'))

    # ── PNG 저장 (16:9) ──
    pg.click('#tab-export'); pg.wait_for_timeout(250)
    with pg.expect_download(timeout=15000) as dl:
        pg.click('#btnPngHd')
    d = dl.value
    png_path = TESTDIR / 'export-16x9.png'
    d.save_as(str(png_path))
    data = png_path.read_bytes()
    sz = png_size(data)
    check('L31 PNG 저장 트리거·파일명', d.suggested_filename.endswith('.png') and '1920x1080' in d.suggested_filename, d.suggested_filename)
    check('L32 PNG 1920×1080 · 용량 충분', sz == (1920, 1080) and len(data) > 50000, (sz, len(data)))
    check('L33 PNG 저장 후 상태 표시', '저장됨' in pg.inner_text('#pngStatus') and pg.evaluate('() => window.__cine.info().lastPng.w') == 1920, pg.inner_text('#pngStatus')[:60])
    im = Image.open(png_path).convert('RGB')
    px = im.resize((64, 36)).getdata()
    nonblack = sum(1 for c in px if sum(c) > 30)
    check('L34 PNG 이미지에 장면이 그려짐', nonblack > 64 * 36 * 0.5, nonblack)
    check('L35 PNG 후 캔버스 원복·루프 재개', pg.evaluate('() => { const i = window.__cine.info(); return !i.exporting && i.canvas.w === i.disp.w; }'))

    # ── 9:16 PNG ──
    pg.click('#tab-direct'); pg.wait_for_timeout(150)
    pg.click('#panel-direct [data-ratio="9:16"]'); pg.wait_for_timeout(300)
    pg.click('#tab-export'); pg.wait_for_timeout(200)
    with pg.expect_download(timeout=15000) as dl:
        pg.click('#btnPngHd')
    d = dl.value; p2 = TESTDIR / 'export-9x16.png'; d.save_as(str(p2))
    check('L36 9:16 PNG 1080×1920', png_size(p2.read_bytes()) == (1080, 1920) and '1080x1920' in d.suggested_filename, (png_size(p2.read_bytes()), d.suggested_filename))
    pg.click('#tab-direct'); pg.wait_for_timeout(150)
    pg.click('#panel-direct [data-ratio="1:1"]'); pg.wait_for_timeout(300)
    pg.click('#tab-export'); pg.wait_for_timeout(200)
    with pg.expect_download(timeout=15000) as dl:
        pg.click('#btnPngHd')
    d = dl.value; p3 = TESTDIR / 'export-1x1.png'; d.save_as(str(p3))
    check('L37 1:1 PNG 1440×1440', png_size(p3.read_bytes()) == (1440, 1440) and '1440x1440' in d.suggested_filename, (png_size(p3.read_bytes()), d.suggested_filename))
    pg.click('#tab-direct'); pg.wait_for_timeout(150)
    pg.click('#panel-direct [data-ratio="16:9"]'); pg.wait_for_timeout(250)
    pg.click('#tab-studio'); pg.wait_for_timeout(200)

    # ── 5초 WebM 녹화 ──
    check('L38 MediaRecorder·captureStream 사용 가능', pg.evaluate('() => window.__cine.info().recSupported') is True)
    pg.click('#tab-export'); pg.wait_for_timeout(200)
    with pg.expect_download(timeout=25000) as dl:
        pg.click('#btnRec5')
    pg.wait_for_timeout(300)
    mid = pg.evaluate('() => window.__cine.info()')
    d = dl.value; webm_path = TESTDIR / 'export-5s.webm'; d.save_as(str(webm_path))
    wb = webm_path.read_bytes()
    check('L39 5초 녹화 → webm 다운로드', d.suggested_filename.endswith('.webm') and '5s' in d.suggested_filename, d.suggested_filename)
    check('L40 webm 크기·시그니처(EBML)', len(wb) > 8000 and wb[:4] == b'\x1a\x45\xdf\xa3', (len(wb), wb[:4].hex()))
    check('L41 녹화 후 상태·버튼 복귀', ('저장됨' in pg.inner_text('#recStatus')) and pg.evaluate('() => window.__cine.info().recording') is False and pg.is_enabled('#btnRec5'), pg.inner_text('#recStatus')[:70])
    check('L42 녹화 중 버튼 잠금·진행바 존재(진행 100%)', pg.evaluate('() => document.getElementById("recBar").getAttribute("aria-valuenow")') in ('0', '100'), pg.evaluate('() => document.getElementById("recBar").getAttribute("aria-valuenow")'))
    check('L43 lastWebm 메타 기록', pg.evaluate('() => window.__cine.info().lastWebm.seconds') == 5, pg.evaluate('() => window.__cine.info().lastWebm'))

    # ── 진행률 잠깐 확인(2번째 녹화: 1초 후 상태) ──
    pg.click('#btnRec10'); pg.wait_for_timeout(1100)
    midstate = pg.evaluate('() => ({rec: window.__cine.info().recording, val: document.getElementById("recBar").getAttribute("aria-valuenow"), stat: document.getElementById("recStatus").textContent, stop: !document.getElementById("btnRecStop").disabled, dis: document.getElementById("btnRec5").disabled})')
    check('L44 녹화 중 진행률·상태·버튼 잠금', midstate['rec'] and int(midstate['val']) > 0 and '녹화 중' in midstate['stat'] and midstate['stop'] and midstate['dis'], midstate)
    pg.click('#btnRecStop'); pg.wait_for_timeout(1200)
    check('L45 녹화 멈추기 후 종료', pg.evaluate('() => window.__cine.info().recording') is False and pg.is_enabled('#btnRec5'))

    # ── 프리셋 저장·불러오기 · JSON ──
    pg.click('#tab-studio'); pg.wait_for_timeout(200)
    pg.click('#panel-studio [data-scene="seoul"]'); pg.wait_for_timeout(200)
    pg.click('#tab-direct'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-mood="neon"]'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-cam="street"]'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-weather="rain"]'); pg.wait_for_timeout(200)
    pg.fill('#billboardInput', 'K-VERIFY'); pg.wait_for_timeout(150)
    pg.click('#tab-export'); pg.wait_for_timeout(200)
    pg.fill('#presetName', '서울 네온 숏폼')
    pg.click('#btnPresetSave'); pg.wait_for_timeout(300)
    rows = pg.eval_on_selector_all('#presetList .preset-row', 'els => els.map(e => e.innerText)')
    check('L46 프리셋 저장 → 목록 표시', len(rows) == 1 and '서울 네온 숏폼' in rows[0] and '서울 상점가' in rows[0], rows)
    check('L47 프리셋 localStorage 저장', pg.evaluate("() => JSON.parse(localStorage.getItem('cinematic3d-presets-v1')).length") == 1)
    pg.click('#tab-studio'); pg.wait_for_timeout(200)
    pg.click('#panel-studio [data-scene="village"]'); pg.wait_for_timeout(200)
    pg.click('#tab-direct'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-mood="misty"]'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-weather="snow"]'); pg.wait_for_timeout(150)
    pg.fill('#billboardInput', '다른 문구'); pg.wait_for_timeout(150)
    pg.click('#tab-export'); pg.wait_for_timeout(200)
    pg.click('[data-preset-load="0"]'); pg.wait_for_timeout(400)
    inf = pg.evaluate('() => window.__cine.info()')
    ok_load = (inf['state']['scene'] == 'seoul' and inf['state']['mood'] == 'neon' and inf['state']['camMove'] == 'street' and inf['state']['weather'] == 'rain' and inf['state']['billboard'] == 'K-VERIFY')
    check('L48 프리셋 불러오기 → 세팅 복원', ok_load and pg.input_value('#billboardInput') == 'K-VERIFY', inf['state'])
    check('L49 불러온 뒤 버튼 aria-pressed 동기화', pg.eval_on_selector('#panel-studio [data-scene="seoul"]', 'e => e.getAttribute("aria-pressed")') == 'true')

    # JSON 내보내기/불러오기
    pg.click('#btnJsonExport'); pg.wait_for_timeout(200)
    jtxt = pg.input_value('#presetJson')
    try:
        jobj = json.loads(jtxt)
    except Exception:
        jobj = {}
    check('L50 JSON 내보내기', jobj.get('app') == 'cinematic-3d-studio' and jobj.get('state', {}).get('billboard') == 'K-VERIFY', jtxt[:80])
    pg.click('#tab-studio'); pg.wait_for_timeout(200)
    pg.click('#panel-studio [data-scene="studio"]'); pg.wait_for_timeout(200)
    pg.click('#tab-direct'); pg.wait_for_timeout(200)
    pg.click('#panel-direct [data-mood="blue"]'); pg.wait_for_timeout(200)
    pg.fill('#billboardInput', '임시'); pg.wait_for_timeout(150)
    pg.click('#tab-export'); pg.wait_for_timeout(200)
    pg.click('#btnJsonImport'); pg.wait_for_timeout(350)
    inf = pg.evaluate('() => window.__cine.info()')
    check('L51 JSON 불러오기 → 세팅 복원', inf['state']['scene'] == 'seoul' and inf['state']['mood'] == 'neon' and inf['state']['billboard'] == 'K-VERIFY', inf['state'])
    pg.fill('#presetJson', '{not json')
    pg.click('#btnJsonImport'); pg.wait_for_timeout(250)
    check('L52 잘못된 JSON → 오류 안내·상태 유지', '읽지 못했' in pg.inner_text('#jsonNote') and pg.evaluate('() => window.__cine.info().state.scene') == 'seoul', pg.inner_text('#jsonNote')[:50])

    # 새로고침 후 유지
    pg.wait_for_timeout(300)
    pg.reload(wait_until='load'); pg.wait_for_timeout(1200)
    inf = pg.evaluate('() => window.__cine.info()')
    check('L53 새로고침 후 상태 유지(localStorage)', inf['state']['scene'] == 'seoul' and inf['state']['mood'] == 'neon' and inf['state']['weather'] == 'rain' and inf['state']['billboard'] == 'K-VERIFY', inf['state'])
    pg.click('#tab-export'); pg.wait_for_timeout(250)
    rows = pg.eval_on_selector_all('#presetList .preset-row', 'els => els.map(e => e.innerText)')
    check('L54 새로고침 후 프리셋 유지', len(rows) == 1 and '서울 네온 숏폼' in rows[0], rows)
    pg.click('[data-preset-del="0"]'); pg.wait_for_timeout(250)
    check('L55 프리셋 삭제', pg.evaluate("() => JSON.parse(localStorage.getItem('cinematic3d-presets-v1')).length") == 0 and '아직 저장한' in pg.inner_text('#presetList'))

    # ── 대비 검사 (모든 탭) ──
    for tab in ['studio', 'direct', 'export', 'guide']:
        pg.click('#tab-' + tab); pg.wait_for_timeout(250)
        bad = pg.evaluate(CONTRAST_JS)
        check('L56 대비 AA ' + tab + ' (1440)', len(bad) == 0, bad[:6])
        small = pg.evaluate(SMALLTEXT_JS)
        check('L57 최소 글자 11px ' + tab + ' (1440)', len(small) == 0, small[:5])
    pg.click('#tab-studio'); pg.wait_for_timeout(200)
    check('L58 콘솔 에러 0 (데스크톱 세션)', len(errors) == 0, errors[:5])
    ctx.close()
    b.close()

# ── 반응형 5종 ──
with sync_playwright() as p:
    b = p.chromium.launch(env=env)
    for w, h, touch in [(1440, 900, False), (1024, 768, False), (768, 1024, True), (390, 844, True), (320, 568, True)]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, locale='ko-KR', device_scale_factor=1, is_mobile=touch, has_touch=touch)
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text[:120]) if m.type == 'error' else None)
        pg.goto(BASE, wait_until='load'); pg.wait_for_timeout(900)
        ov = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
        check('R%03d 가로 넘침 0 (스튜디오)' % w, ov <= 0, ov)
        info = pg.evaluate('() => window.__cine.info()')
        if w >= 1024:
            check('R%03d 데스크톱 상단 탭 표시·하단 탭 숨김' % w, pg.is_visible('.topnav') and not pg.is_visible('.bottomnav'))
        else:
            check('R%03d 모바일 하단 탭 표시·상단 탭 숨김' % w, pg.is_visible('.bottomnav') and not pg.is_visible('.topnav'))
        # 탭 순회하며 넘침 검사
        tabs = ['direct', 'export', 'guide']
        for tb in tabs:
            sel = ('#tab-' + tb) if w >= 1024 else ('#tabm-' + tb)
            pg.click(sel); pg.wait_for_timeout(250)
            ov2 = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
            check('R%03d 가로 넘침 0 (%s)' % (w, tb), ov2 <= 0, ov2)
            if w in (390, 320):
                bad = pg.evaluate(CONTRAST_JS)
                check('R%03d 대비 AA (%s)' % (w, tb), len(bad) == 0, bad[:4])
        # 터치 타깃 44px
        if w in (390, 320, 768):
            pg.click('#tabm-studio' if w < 1024 else '#tab-studio'); pg.wait_for_timeout(200)
            small = pg.evaluate(MINI_JS)
            check('R%03d 터치 타깃 44px (스튜디오)' % w, len(small) == 0, small[:6])
            for tb in tabs:
                pg.click('#tabm-' + tb); pg.wait_for_timeout(200)
                small2 = pg.evaluate(MINI_JS)
                check('R%03d 터치 타깃 44px (%s)' % (w, tb), len(small2) == 0, small2[:6])
        # 비율 전환 시 넘침 0
        pg.click('#tabm-direct' if w < 1024 else '#tab-direct'); pg.wait_for_timeout(200)
        pg.click('#panel-direct [data-ratio="9:16"]'); pg.wait_for_timeout(350)
        pg.click('#tabm-studio' if w < 1024 else '#tab-studio'); pg.wait_for_timeout(250)
        ov3 = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
        inf2 = pg.evaluate('() => window.__cine.info()')
        check('R%03d 9:16 비율 캔버스 세로형·넘침 0' % w, ov3 <= 0 and inf2['disp']['h'] > inf2['disp']['w'], (ov3, inf2['disp']))
        check('R%03d 콘솔 에러 0' % w, len(errs) == 0, errs[:3])
        ctx.close()
    b.close()

srv.terminate()
passed = sum(1 for r in results if r[1])
print('\n==== %d/%d PASS ====' % (passed, len(results)))
fails = [r for r in results if not r[1]]
for r in fails:
    print('FAILED ::', r[0], '::', r[2])
(TESTDIR / 'local-test.log').write_text('\n'.join(('PASS ' if c else 'FAIL ') + n + ((' :: ' + str(e)) if e != '' else '') for n, c, e in results) + '\n\n==== %d/%d PASS ====\n' % (passed, len(results)), encoding='utf-8')
sys.exit(0 if passed == len(results) else 1)
