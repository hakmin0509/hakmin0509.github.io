#!/usr/bin/env python3
"""네온 머지 공방 아이콘 생성기 — 슬레이트 바탕에 청록 블록 두 개가 주황 블록 하나로 합쳐지는 마크."""
import os
from PIL import Image, ImageDraw, ImageFont

S = 4  # supersample
BG = "#0b1016"
TEAL = "#2dd4bf"
ORANGE = "#ff8a3d"
INK = "#1d1005"
FONT_CANDIDATES = [
    "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
]


def get_font(size):
    for p in FONT_CANDIDATES:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_icon(size, maskable=False):
    W = size * S
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if maskable:
        d.rectangle([0, 0, W, W], fill=BG)
        k = 0.76
    else:
        r = int(W * 0.22)
        d.rounded_rectangle([0, 0, W - 1, W - 1], radius=r, fill=BG)
        k = 1.0

    def T(v):
        """512 기준 좌표를 가운데 정렬해 축소."""
        return W / 2 + (v - 256) * W / 512 * k

    def R(v):
        return v * W / 512 * k

    def tile(x, y, w, r, fill):
        x0, y0 = T(x), T(y)
        x1, y1 = T(x + w), T(y + w)
        d.rounded_rectangle([x0, y0, x1, y1], radius=R(r), fill=fill)

    # 왼쪽: 청록 블록 두 개 (합쳐지기 직전)
    tile(56, 104, 150, 36, TEAL)
    tile(56, 276, 150, 36, TEAL)

    # 가운데: 합침 표시(플러스)
    cx, cy = T(256), T(266)
    bar = R(14)
    arm = R(52)
    d.rounded_rectangle([cx - arm, cy - bar, cx + arm, cy + bar], radius=bar, fill="#f2f7fc")
    d.rounded_rectangle([cx - bar, cy - arm, cx + bar, cy + arm], radius=bar, fill="#f2f7fc")

    # 오른쪽: 주황 결과 블록 (Lv.2)
    tile(312, 180, 168, 44, ORANGE)
    font = get_font(int(R(104)))
    text = "2"
    tb = d.textbbox((0, 0), text, font=font)
    tw, th = tb[2] - tb[0], tb[3] - tb[1]
    tx = T(312 + 84) - tw / 2 - tb[0]
    ty = T(180 + 84) - th / 2 - tb[1]
    d.text((tx, ty), text, font=font, fill=INK)

    return img.resize((size, size), Image.LANCZOS)


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    draw_icon(192).save(os.path.join(here, "icon-192.png"))
    draw_icon(512).save(os.path.join(here, "icon-512.png"))
    draw_icon(512, maskable=True).save(os.path.join(here, "icon-maskable-512.png"))
    print("icons written")


if __name__ == "__main__":
    main()
