#!/usr/bin/env python3
"""하우스온 플랫폼 아이콘 생성기 — 딥 네이비 바탕에 흰 집과 물방울(🫧)."""
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent

HOUSE = (
    '<path d="M256 116 104 236h44v138a18 18 0 0 0 18 18h180a18 18 0 0 0 18-18V236h44L256 116Z" fill="#ffffff"/>'
    '<path d="M196 300a30 30 0 0 1 60 0" fill="none" stroke="#1D5FD1" stroke-width="18" stroke-linecap="round"/>'
    '<circle cx="222" cy="352" r="10" fill="#1D5FD1" opacity=".85"/>'
    '<circle cx="290" cy="352" r="7" fill="#1D5FD1" opacity=".7"/>'
)


def svg(maskable=False):
    if maskable:
        return (
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
            '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
            '<stop offset="0" stop-color="#0F172A"/><stop offset=".6" stop-color="#12376E"/><stop offset="1" stop-color="#1E3A8A"/>'
            '</linearGradient></defs>'
            '<rect width="512" height="512" fill="url(#g)"/>'
            '<g transform="translate(51.2 51.2) scale(0.8)">' + HOUSE + '</g></svg>'
        )
    return (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">'
        '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0" stop-color="#0F172A"/><stop offset=".6" stop-color="#12376E"/><stop offset="1" stop-color="#1E3A8A"/>'
        '</linearGradient></defs>'
        '<rect width="512" height="512" rx="112" fill="url(#g)"/>' + HOUSE + '</svg>'
    )


def main():
    (HERE / "icon.svg").write_text(svg(False), encoding="utf-8")
    with sync_playwright() as p:
        b = p.chromium.launch()
        for name, size, maskable in [
            ("icon-192.png", 192, False),
            ("icon-512.png", 512, False),
            ("icon-maskable-512.png", 512, True),
        ]:
            pg = b.new_page(viewport={"width": size, "height": size})
            html = (
                '<html><body style="margin:0;background:transparent">'
                + svg(maskable).replace("<svg ", f"<svg width={size} height={size} ", 1)
                + "</body></html>"
            )
            pg.set_content(html)
            pg.screenshot(path=str(HERE / name), omit_background=not maskable)
            pg.close()
        b.close()
    print("icons written")


if __name__ == "__main__":
    main()
