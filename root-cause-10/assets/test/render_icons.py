#!/usr/bin/env python3
"""원인 분석 10프레임 스튜디오 — SVG 아이콘을 192/512/maskable PNG로 렌더"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

ICONS = Path('/workspace/projects/root-cause-10/icons')
ICONS.mkdir(parents=True, exist_ok=True)

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'


def render(svg_path, out_png, size):
    svg = svg_path.read_text(encoding='utf-8')
    html = '<!doctype html><html><head><style>html,body{margin:0;background:transparent}svg{display:block;width:%dpx;height:%dpx}</style></head><body>%s</body></html>' % (size, size, svg)
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        pg = b.new_page(viewport={'width': size, 'height': size}, device_scale_factor=1)
        pg.set_content(html)
        pg.screenshot(path=str(out_png), omit_background=True, clip={'x': 0, 'y': 0, 'width': size, 'height': size})
        b.close()


render(ICONS / 'icon.svg', ICONS / 'icon-512.png', 512)
render(ICONS / 'icon.svg', ICONS / 'icon-192.png', 192)
render(ICONS / 'icon-maskable.svg', ICONS / 'icon-maskable-512.png', 512)

for f in ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']:
    im = Image.open(ICONS / f)
    print(f, im.size, im.mode, (ICONS / f).stat().st_size)
im = Image.open(ICONS / 'icon-192.png').resize((384, 384), Image.LANCZOS)
im.save('/workspace/tmp-rc10/icon-preview.png')
