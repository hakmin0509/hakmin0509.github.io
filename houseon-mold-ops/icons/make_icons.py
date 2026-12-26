#!/usr/bin/env python3
"""하우스온 곰팡이 관리 시스템 아이콘 생성기 — 틸 바탕에 흰 집과 체크."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
GLYPH = ('<path d="M256 124 120 232h40v132a20 20 0 0 0 20 20h152a20 20 0 0 0 20-20V232h40L256 124Z" fill="#fff"/>'
         '<path d="M204 296l38 38 70-80" fill="none" stroke="#0F766E" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/>')


def svg(maskable=False):
    if maskable:
        return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0F766E"/>'
                '<g transform="translate(51.2 51.2) scale(0.8)">' + GLYPH + '</g></svg>')
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#0F766E"/>'
            + GLYPH + '</svg>')


def main():
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, size, maskable in [("icon-192.png", 192, False), ("icon-512.png", 512, False), ("icon-maskable-512.png", 512, True)]:
            pg = b.new_page(viewport={"width": size, "height": size})
            html = f'<html><body style="margin:0;background:transparent">{svg(maskable).replace("<svg ", f"<svg width={size} height={size} ")}</body></html>'
            pg.set_content(html)
            pg.screenshot(path=str(HERE / name), omit_background=not maskable)
            pg.close()
        b.close()
    print("icons written")


if __name__ == "__main__":
    main()
