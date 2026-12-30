#!/usr/bin/env python3
"""index.html + style.css + app.js + vendor JS 를 하나의 단독 실행 HTML로 묶습니다."""
import pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
html = (root / "index.html").read_text(encoding="utf-8")
css = (root / "style.css").read_text(encoding="utf-8")
app = (root / "app.js").read_text(encoding="utf-8")
three = (root / "vendor/three.min.js").read_text(encoding="utf-8")
orbit = (root / "vendor/OrbitControls.js").read_text(encoding="utf-8")
gltf = (root / "vendor/GLTFExporter.js").read_text(encoding="utf-8")

# CSS 인라인
html = html.replace('<link rel="stylesheet" href="./style.css">', "<style>\n" + css + "\n.brand-link{display:none}\n</style>")
# PWA 전용 링크 제거 (file:// 단독 실행에서는 필요 없음)
html = html.replace('<link rel="manifest" href="./manifest.webmanifest">\n', "")
html = html.replace('<link rel="icon" href="./icons/icon-192.png">\n', "")
html = html.replace('<link rel="apple-touch-icon" href="./icons/icon-192.png">\n', "")
html = html.replace('src="./icons/icon-192.png"', 'src="data:image/png;base64,__ICON_B64__"')
import base64
icon_b64 = base64.b64encode((root / "icons/icon-192.png").read_bytes()).decode("ascii")
html = html.replace("__ICON_B64__", icon_b64)

# 스크립트 5줄 → 인라인 1블록
marker = '<script src="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js"></script>'
start = html.index(marker)
end = html.index('<script src="./app.js"></script>') + len('<script src="./app.js"></script>')
def esc(s):
    return s.replace("</script", "<\\/script")
bundle = ("<script>\n/* three.js r160 (MIT) */\n" + esc(three) + "\n</script>\n"
          "<script>\n" + esc(orbit) + "\n</script>\n"
          "<script>\n" + esc(gltf) + "\n</script>\n"
          "<script>\n" + esc(app) + "\n</script>")
html = html[:start] + bundle + html[end:]
html = html.replace("<title>3D 정원·조경 스튜디오 (TreeGarden 3D)</title>", "<title>3D 정원·조경 스튜디오 (TreeGarden 3D) — 단독 실행</title>")

out = pathlib.Path("/workspace/downloads/3D_정원_조경_스튜디오.html")
out.write_text(html, encoding="utf-8")
print("wrote", out, len(html), "chars")
