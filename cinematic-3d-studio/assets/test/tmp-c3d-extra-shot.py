import os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright
OUT = Path('/workspace/projects/cinematic-3d-studio/assets/intro')
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8855', '--bind', '127.0.0.1'], cwd='/workspace/projects', stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={'width':1440,'height':900}, locale='ko-KR', device_scale_factor=1)
        pg = ctx.new_page(); pg.goto('http://127.0.0.1:8855/cinematic-3d-studio/', wait_until='load'); pg.wait_for_timeout(600)
        pg.click('#tab-studio'); pg.click('#panel-studio [data-scene="manhattan"]'); pg.wait_for_timeout(150)
        pg.click('#tab-direct'); pg.click('#panel-direct [data-mood="golden"]'); pg.click('#panel-direct [data-cam="street"]'); pg.click('#panel-direct [data-weather="clear"]'); pg.wait_for_timeout(150)
        pg.fill('#billboardInput', 'HOUSE ON'); pg.click('#tab-studio'); pg.wait_for_timeout(2600)
        pg.screenshot(path=str(OUT / 'shot-manhattan-street-1440.png'))
        ctx.close(); b.close()
finally:
    srv.terminate()
print('done')
