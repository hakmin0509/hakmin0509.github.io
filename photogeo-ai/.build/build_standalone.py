#!/usr/bin/env python3
"""포토지오(PhotoGeo AI) PC 단독 실행 HTML 빌더.
index.html의 style.css / app.js를 인라인하고, 소개 페이지 링크와 PWA 전용 링크를 정리한다.
출력: /workspace/downloads/포토지오_PhotoGeo_AI.html"""
import base64
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP = HERE.parent
ROOT = APP.parent.parent          # /workspace
OUT = ROOT / "downloads" / "포토지오_PhotoGeo_AI.html"

html = (APP / "index.html").read_text(encoding="utf-8")
css = (APP / "style.css").read_text(encoding="utf-8")
js = (APP / "app.js").read_text(encoding="utf-8")
icon_b64 = base64.b64encode((APP / "icons" / "icon-192.png").read_bytes()).decode("ascii")

# 1) 매니페스트·아이콘 링크 → 파비콘 data URI만 남김
html = html.replace('<link rel="manifest" href="./manifest.webmanifest">\n', "")
html = html.replace('<link rel="icon" href="./icons/icon-192.png">',
                    f'<link rel="icon" href="data:image/png;base64,{icon_b64}">')
html = html.replace('<link rel="apple-touch-icon" href="./icons/icon-192.png">',
                    f'<link rel="apple-touch-icon" href="data:image/png;base64,{icon_b64}">')

# 2) 인라인 로고 이미지 → data URI
html = html.replace('<img class="brand-icon" src="./icons/icon-192.png" width="34" height="34" alt="">',
                    f'<img class="brand-icon" src="data:image/png;base64,{icon_b64}" width="34" height="34" alt="">')

# 3) 소개 페이지 링크 제거 (단독 파일에는 intro.html이 없음)
html = html.replace('        <a class="brand-link" href="./intro.html">소개</a>\n', "")
html = html.replace(' · <a href="./intro.html">소개 페이지</a>', "")

# 4) CSS / JS 인라인
html = html.replace('<link rel="stylesheet" href="./style.css">', "<style>\n" + css + "\n</style>")
html = html.replace('<script src="./app.js"></script>', "<script>\n" + js + "\n</script>")

# 5) 서비스워커 등록은 file://에서 자동으로 건너뛰지만, 문구도 확실히 정리
assert "app.js" not in html.replace("포토지오 (PhotoGeo AI) — app.js", ""), "app.js 참조가 남아 있습니다"
assert "./style.css" not in html, "style.css 참조가 남아 있습니다"

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(html, encoding="utf-8")
print("saved", OUT, f"{OUT.stat().st_size:,} bytes")
