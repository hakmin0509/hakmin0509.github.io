#!/usr/bin/env python3
"""포토지오 (PhotoGeo AI) 앱 아이콘 생성 — 지도 핀 + 카메라 렌즈.
4배 슈퍼샘플링 후 LANCZOS로 줄여 가장자리를 매끄럽게 만든다."""
from PIL import Image, ImageDraw, ImageFilter

S = 4                 # supersample
N = 512 * S           # working canvas


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def build():
    img = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # ── 둥근 사각 배경 그라데이션 (#3b82f6 → #1d4ed8) ──
    grad = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    gp = grad.load()
    c1, c2 = (59, 130, 246), (29, 78, 216)
    for y in range(N):
        for x in range(0, N, 8):
            t = (x + y) / (2 * N)
            col = lerp(c1, c2, t) + (255,)
            for k in range(8):
                if x + k < N:
                    gp[x + k, y] = col
    mask = Image.new("L", (N, N), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, N - 1, N - 1], radius=int(N * 0.225), fill=255)
    img.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(img)

    # ── 은은한 레이더/격자 링 ──
    ring = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ring)
    cx, cy = N // 2, int(N * 0.40)
    for k, r in enumerate([0.30, 0.40, 0.50]):
        rr = int(N * r)
        rd.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(255, 255, 255, 46 - k * 10), width=int(N * 0.006))
    for a in range(0, 360, 30):
        import math
        x2 = cx + int(N * 0.50 * math.cos(math.radians(a)))
        y2 = cy + int(N * 0.50 * math.sin(math.radians(a)))
        rd.line([cx, cy, x2, y2], fill=(255, 255, 255, 26), width=int(N * 0.005))
    img.alpha_composite(Image.composite(ring, Image.new("RGBA", (N, N), (0, 0, 0, 0)), mask))

    # ── 핀 그림자 ──
    sh = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    pr = int(N * 0.215)
    tri_y = int(N * 0.50)
    tip_y = int(N * 0.865)
    sd.ellipse([cx - pr, cy - pr + int(N * 0.02), cx + pr, cy + pr + int(N * 0.02)], fill=(10, 30, 90, 110))
    sd.polygon([(cx - int(pr * 0.80), tri_y + int(N * 0.02)), (cx + int(pr * 0.80), tri_y + int(N * 0.02)),
                (cx, tip_y + int(N * 0.02))], fill=(10, 30, 90, 110))
    sh = sh.filter(ImageFilter.GaussianBlur(int(N * 0.018)))
    img.alpha_composite(Image.composite(sh, Image.new("RGBA", (N, N), (0, 0, 0, 0)), mask))
    d = ImageDraw.Draw(img)

    # ── 흰 핀 ──
    d.ellipse([cx - pr, cy - pr, cx + pr, cy + pr], fill=(255, 255, 255, 255))
    # 삼각형은 원 안쪽까지 겹쳐 이음새를 없앤다
    d.polygon([(cx - int(pr * 0.80), cy + int(pr * 0.42)), (cx + int(pr * 0.80), cy + int(pr * 0.42)),
               (cx, tip_y)], fill=(255, 255, 255, 255))

    # ── 카메라 렌즈 (핀 머리 안) ──
    lr = int(N * 0.130)            # 렌즈 하우징 반지름
    d.ellipse([cx - lr, cy - lr, cx + lr, cy + lr], fill=(227, 237, 255, 255))
    d.ellipse([cx - lr, cy - lr, cx + lr, cy + lr], outline=(37, 99, 235, 255), width=int(N * 0.026))
    gr = int(N * 0.072)            # 유리 반지름
    d.ellipse([cx - gr, cy - gr, cx + gr, cy + gr], fill=(29, 78, 216, 255))
    d.ellipse([cx - gr, cy - gr, cx + gr, cy + gr], outline=(14, 165, 233, 255), width=int(N * 0.012))
    # 하이라이트
    hr = int(N * 0.024)
    hx, hy = cx - int(lr * 0.34), cy - int(lr * 0.34)
    d.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=(255, 255, 255, 225))
    sr = int(N * 0.011)
    sx, sy = cx + int(lr * 0.30), cy + int(lr * 0.30)
    d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=(191, 219, 254, 190))

    # ── 핀 속 작은 앰버 포인트(위치 점) ──
    # (렌즈 중앙의 렌즈 반사로 대신함)

    out = img.resize((512, 512), Image.LANCZOS)
    out.save("icons/icon-512.png", optimize=True)
    out.resize((192, 192), Image.LANCZOS).save("icons/icon-192.png", optimize=True)
    print("saved icons/icon-512.png, icons/icon-192.png")


if __name__ == "__main__":
    import os
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    build()
