#!/usr/bin/env python3
"""집안 정리·수납 체크 스튜디오 (Tidy Home Studio) — PWA 아이콘 4종 생성
icon-192.png · icon-512.png · icon-maskable-512.png · icon.svg
세이지 그린 바탕에 흰 집 + 앰버 체크 배지."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent
SAGE = (5, 150, 105, 255)      # #059669
AMBER = (217, 119, 6, 255)     # #D97706
WHITE = (255, 255, 255, 255)

HOUSE = [(248, 112), (84, 250), (134, 250), (134, 398), (362, 398), (362, 250), (412, 250)]
CHECK = [(343, 366), (364, 387), (401, 346)]
BADGE_C = (372, 366)


def tf(pt, scale, cx=256.0, cy=256.0):
    return (cx + (pt[0] - cx) * scale, cy + (pt[1] - cy) * scale)


def draw_icon(size, maskable=False):
    S = 4
    W = size * S
    k = W / 512.0
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if maskable:
        d.rectangle([0, 0, W, W], fill=SAGE)
        sc = 0.70
    else:
        r = int(112 * k)
        d.rounded_rectangle([0, 0, W - 1, W - 1], radius=r, fill=SAGE)
        sc = 1.0

    # 집
    d.polygon([(tf(p, sc)[0] * k, tf(p, sc)[1] * k) for p in HOUSE], fill=WHITE)
    # 문 (바탕색으로 파냄)
    dx0, dy0 = tf((224, 306), sc)
    dx1, dy1 = tf((280, 420), sc)
    d.rounded_rectangle([dx0 * k, dy0 * k, dx1 * k, dy1 * k], radius=int(18 * sc * k), fill=SAGE)
    # 체크 배지
    bx, by = tf(BADGE_C, sc)
    for rr, col in ((86, WHITE), (66, AMBER)):
        rk = rr * sc * k
        d.ellipse([bx * k - rk, by * k - rk, bx * k + rk, by * k + rk], fill=col)
    pts = [(tf(p, sc)[0] * k, tf(p, sc)[1] * k) for p in CHECK]
    lw = max(2, int(20 * sc * k))
    d.line(pts, fill=WHITE, width=lw, joint="curve")
    cap = lw / 2.0
    for px, py in pts:
        d.ellipse([px - cap, py - cap, px + cap, py + cap], fill=WHITE)

    return img.resize((size, size), Image.LANCZOS)


SVG = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="집안 정리·수납 체크 스튜디오">
  <rect width="512" height="512" rx="112" fill="#059669"/>
  <path d="M248 112 L84 250 H134 V398 H362 V250 H412 Z" fill="#FFFFFF"/>
  <rect x="224" y="306" width="56" height="114" rx="18" fill="#059669"/>
  <circle cx="372" cy="366" r="86" fill="#FFFFFF"/>
  <circle cx="372" cy="366" r="66" fill="#D97706"/>
  <path d="M343 366 L364 387 L401 346" fill="none" stroke="#FFFFFF" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
'''


def main():
    draw_icon(192).save(OUT / "icon-192.png")
    draw_icon(512).save(OUT / "icon-512.png")
    draw_icon(512, maskable=True).save(OUT / "icon-maskable-512.png")
    (OUT / "icon.svg").write_text(SVG, encoding="utf-8")
    for n in ("icon-192.png", "icon-512.png", "icon-maskable-512.png", "icon.svg"):
        print(n, (OUT / n).stat().st_size)


if __name__ == "__main__":
    main()
