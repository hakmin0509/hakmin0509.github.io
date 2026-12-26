#!/usr/bin/env python3
"""시네마틱 3D 씬 스튜디오 — 소개 페이지용 실제 앱 스크린샷 · 내보내기 예시 캡처"""
import os, subprocess, sys, time
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = '/workspace/projects'; PORT = 8852
OUT = Path('/workspace/projects/cinematic-3d-studio/assets/intro'); OUT.mkdir(parents=True, exist_ok=True)
URL = f'http://127.0.0.1:{PORT}/cinematic-3d-studio/'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1'], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'

def click_scene(pg, sc):
    pg.click('#tab-studio'); pg.wait_for_timeout(150)
    pg.click('#panel-studio [data-scene="%s"]' % sc); pg.wait_for_timeout(150)
    pg.click('#tab-direct'); pg.wait_for_timeout(150)
def set_opt(pg, attr, val):
    pg.click('#panel-direct [data-%s="%s"]' % (attr, val)); pg.wait_for_timeout(120)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        # ── 데스크톱 1440 ──
        ctx = b.new_context(viewport={'width': 1440, 'height': 900}, locale='ko-KR', device_scale_factor=1, accept_downloads=True)
        pg = ctx.new_page(); pg.set_default_timeout(20000)
        pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1600)
        # 1) 히어로: 맨해튼 골든 아워 드론 오빗
        click_scene(pg, 'manhattan'); set_opt(pg, 'mood', 'golden'); set_opt(pg, 'cam', 'orbit')
        pg.click('#tab-studio'); pg.wait_for_timeout(2100)
        pg.screenshot(path=str(OUT / 'shot-hero-1440.png'))

        # 2) 서울 네온 야시장 (스트리트 로우앵글 + 비)
        click_scene(pg, 'seoul'); set_opt(pg, 'mood', 'neon'); set_opt(pg, 'cam', 'street'); set_opt(pg, 'weather', 'rain')
        pg.fill('#billboardInput', 'HOUSE ON'); pg.wait_for_timeout(300)
        pg.click('#tab-studio'); pg.wait_for_timeout(2200)
        pg.screenshot(path=str(OUT / 'shot-seoul-1440.png'))

        # 3) 눈 덮인 산속 마을 (루프탑 패닝)
        click_scene(pg, 'village'); set_opt(pg, 'mood', 'golden'); set_opt(pg, 'cam', 'rooftop'); set_opt(pg, 'weather', 'snow')
        pg.click('#tab-studio'); pg.wait_for_timeout(1600)
        pg.screenshot(path=str(OUT / 'shot-village-1440.png'))

        # 4) 제품 쇼케이스 무대 (9:16 세로? 여기선 16:9 로)
        click_scene(pg, 'studio'); set_opt(pg, 'mood', 'neon'); set_opt(pg, 'cam', 'orbit'); set_opt(pg, 'weather', 'clear')
        pg.fill('#billboardInput', '몇도냥'); pg.wait_for_timeout(200)
        pg.click('#tab-studio'); pg.wait_for_timeout(1600)
        pg.screenshot(path=str(OUT / 'shot-showcase-1440.png'))

        # 5) 연출·문구 탭
        click_scene(pg, 'manhattan'); set_opt(pg, 'mood', 'golden'); set_opt(pg, 'cam', 'orbit'); set_opt(pg, 'weather', 'clear')
        pg.fill('#billboardInput', 'HOUSE ON'); pg.fill('#subtitleInput', '서울에서 만드는 내 브랜드'); pg.wait_for_timeout(200)
        pg.click('#tab-direct'); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / 'shot-direct-1440.png'), full_page=True)
        pg.click('#tab-studio'); pg.wait_for_timeout(400)

        # 6) 내보내기 탭: 프리셋 저장 + PNG 저장 상태
        pg.click('#tab-export'); pg.wait_for_timeout(300)
        pg.fill('#presetName', '하우스온 골든 아워 숏폼'); pg.click('#btnPresetSave'); pg.wait_for_timeout(300)
        pg.click('#btnJsonExport'); pg.wait_for_timeout(200)
        with pg.expect_download(timeout=15000) as dl:
            pg.click('#btnPngHd')
        dl.value.save_as(str(OUT / 'example-png-manhattan-1920.png')); pg.wait_for_timeout(500)
        pg.screenshot(path=str(OUT / 'shot-export-1440.png'), full_page=True)

        # 7) 가이드 탭
        pg.click('#tab-guide'); pg.wait_for_timeout(400)
        pg.screenshot(path=str(OUT / 'shot-guide-1440.png'), full_page=True)

        # 8) 서울 네온 9:16 내보내기 예시 (1080×1920)
        click_scene(pg, 'seoul'); set_opt(pg, 'mood', 'neon'); set_opt(pg, 'cam', 'street'); set_opt(pg, 'weather', 'rain')
        set_opt(pg, 'ratio', '9:16')
        pg.click('#tab-export'); pg.wait_for_timeout(300)
        with pg.expect_download(timeout=15000) as dl:
            pg.click('#btnPngHd')
        dl.value.save_as(str(OUT / 'example-png-seoul-1080x1920.png')); pg.wait_for_timeout(300)
        pg.click('#tab-direct'); pg.wait_for_timeout(200)
        set_opt(pg, 'ratio', '16:9')
        ctx.close()

        # ── 모바일 390 (dpr 2) ──
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page(); pg.set_default_timeout(20000)
        pg.goto(URL, wait_until='load'); pg.wait_for_timeout(1200)
        pg.click('#tabm-direct'); pg.wait_for_timeout(200)
        pg.click('#panel-direct [data-ratio="9:16"]'); pg.wait_for_timeout(250)
        pg.click('#tabm-studio'); pg.wait_for_timeout(300)
        pg.click('#panel-studio [data-scene="seoul"]'); pg.wait_for_timeout(250)
        pg.click('#panel-studio [data-mood="neon"]'); pg.wait_for_timeout(250)
        pg.click('#panel-studio [data-mood="golden"]'); pg.wait_for_timeout(200)
        pg.click('#panel-studio [data-mood="neon"]'); pg.wait_for_timeout(200)
        pg.click('#tabm-direct'); pg.wait_for_timeout(200)
        pg.click('#panel-direct [data-cam="street"]'); pg.wait_for_timeout(200)
        pg.click('#tabm-studio'); pg.wait_for_timeout(2200)
        pg.screenshot(path=str(OUT / 'shot-mobile-studio-390.png'))
        pg.click('#tabm-direct'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / 'shot-mobile-direct-390.png'), full_page=True)
        pg.click('#tabm-export'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / 'shot-mobile-export-390.png'), full_page=True)
        pg.click('#tabm-guide'); pg.wait_for_timeout(300)
        pg.screenshot(path=str(OUT / 'shot-mobile-guide-390.png'), full_page=True)
        ctx.close(); b.close()
finally:
    srv.terminate()
for f in sorted(OUT.iterdir()):
    with Image.open(f) as im:
        print(f.name, im.size, f.stat().st_size // 1024, 'KB')
