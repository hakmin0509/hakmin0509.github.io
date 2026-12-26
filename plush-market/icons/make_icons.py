#!/usr/bin/env python3
"""인형·캐릭터 시세 랩 — 아이콘 생성기 (코랄 타일 + 흰 곰인형 얼굴 + 민트 원화 배지)."""
import os
from PIL import Image, ImageDraw, ImageFont

S = 4  # supersample
CORAL = "#D9435A"
CORAL_DEEP = "#9E223A"
MINT = "#0F7A66"
INK = "#2B1E22"
TAG = "#FFFFFF"
FONT = "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf"


def draw_icon(size, maskable=False):
    W = size * S
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, W, W], fill=CORAL)
        k = 0.80
    else:
        r = int(W * 0.225)
        d.rounded_rectangle([0, 0, W - 1, W - 1], radius=r, fill=CORAL)
        k = 1.0

    def T(v):
        return W / 2 + (v - 256) * W / 512 * k

    def R(v):
        return v * W / 512 * k

    # 귀 두 개 (뒤) — 흰색
    for ex in (156, 356):
        d.ellipse([T(ex) - R(62), T(122) - R(62), T(ex) + R(62), T(122) + R(62)], fill=TAG)
    # 귀 안쪽 — 연분홍
    for ex in (156, 356):
        d.ellipse([T(ex) - R(30), T(128) - R(30), T(ex) + R(30), T(128) + R(30)], fill="#F8C9D1")
    # 얼굴
    d.ellipse([T(256) - R(150), T(238) - R(146), T(256) + R(150), T(238) + R(146)], fill=TAG)
    # 눈
    for ex in (202, 310):
        d.ellipse([T(ex) - R(17), T(222) - R(19), T(ex) + R(17), T(222) + R(19)], fill=INK)
        d.ellipse([T(ex) - R(7), T(214) - R(7), T(ex) + R(4), T(214) + R(4)], fill="#FFFFFF")
    # 코·입
    d.ellipse([T(256) - R(20), T(264) - R(14), T(256) + R(20), T(264) + R(14)], fill=CORAL_DEEP)
    d.arc([T(256) - R(26), T(272) - R(20), T(256) + R(26), T(272) + R(34)], 20, 160, fill=INK, width=int(max(2, R(7))))
    # 볼터치
    for bx in (166, 346):
        d.ellipse([T(bx) - R(22), T(282) - R(13), T(bx) + R(22), T(282) + R(13)], fill="#F9C3CC")
    # 민트 원화 배지
    cx, cy, br = 388, 402, 66
    d.ellipse([T(cx) - R(br), T(cy) - R(br), T(cx) + R(br), T(cy) + R(br)], fill=MINT)
    d.ellipse([T(cx) - R(br - 9), T(cy) - R(br - 9), T(cx) + R(br - 9), T(cy) + R(br - 9)], outline="#FFFFFF", width=int(max(2, R(5))))
    # 원화 기호(₩) 직접 그리기 — 폰트 글리프 누락 방지
    wcol = "#FFFFFF"
    lw = int(max(3, R(11)))
    pts = [(cx - 38, cy - 30), (cx - 22, cy + 30), (cx, cy - 14), (cx + 22, cy + 30), (cx + 38, cy - 30)]
    d.line([(T(x), T(y)) for (x, y) in pts], fill=wcol, width=lw, joint="curve")
    for yy in (cy - 6, cy + 10):
        d.line([(T(cx - 38), T(yy)), (T(cx + 38), T(yy))], fill=wcol, width=lw)
    return img.resize((size, size), Image.LANCZOS)


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    draw_icon(192).save(os.path.join(here, "icon-192.png"))
    draw_icon(512).save(os.path.join(here, "icon-512.png"))
    draw_icon(512, maskable=True).save(os.path.join(here, "icon-maskable-512.png"))
    print("icons written")


if __name__ == "__main__":
    main()
