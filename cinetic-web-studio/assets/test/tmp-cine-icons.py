from pathlib import Path
from playwright.sync_api import sync_playwright

proj = Path('/workspace/projects/cinetic-web-studio')
(proj / 'icons').mkdir(parents=True, exist_ok=True)
svg = (proj / 'icons/icon.svg').read_text(encoding='utf-8')
inner = svg.split('>', 1)[1].rsplit('</svg>', 1)[0].strip()
without_bg = inner.split('/>', 1)[1]
mask_svg = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'
            '<rect width="512" height="512" fill="#1D4ED8"/>'
            '<g transform="translate(256,256) scale(0.72) translate(-256,-256)">' + without_bg + '</g></svg>')
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={'width': 512, 'height': 512})
    for name, body, size in [('icon-512.png', svg, 512), ('icon-192.png', svg, 192), ('icon-maskable-512.png', mask_svg, 512)]:
        pg.set_viewport_size({'width': size, 'height': size})
        sized = body.replace('width="512" height="512"', f'width="{size}" height="{size}"', 1)
        pg.set_content(f'<html><body style="margin:0;background:transparent"><div id="w" style="width:{size}px;height:{size}px">{sized}</div></body></html>')
        pg.locator('#w').screenshot(path=str(proj / 'icons' / name), omit_background=True)
        print('wrote', name)
    b.close()
