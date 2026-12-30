#!/usr/bin/env python3
"""Convert the official three.js r160 ESM addons (OrbitControls, GLTFExporter)
into classic scripts that read their imports from the UMD global `window.THREE`."""
import re, pathlib

root = pathlib.Path(__file__).resolve().parent
out = root.parent / "vendor"

def convert(src_name, out_name, global_name):
    src = (root / src_name).read_text(encoding="utf-8")
    m = re.match(r"import\s*\{(.*?)\}\s*from\s*'three';\s*", src, re.S)
    names = [n.strip() for n in m.group(1).split(",") if n.strip()]
    body = src[m.end():]
    body = re.sub(
        r"import\s*\{[^}]*\}\s*from\s*'\./\.\./utils/TextureUtils\.js';\s*",
        "const decompress = function () { throw new Error('CompressedTexture export is not supported in this build'); };\n",
        body,
    )
    body = re.sub(r"\nexport\s*\{\s*" + global_name + r"\s*\};?\s*$", "\n", body)
    header = (
        "/* three.js r160 addon - converted from official ESM to a classic script (MIT License).\n"
        "   Source: https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/ (see README.md) */\n"
        "(function () {\n"
        "'use strict';\n"
        "const { " + ", ".join(names) + " } = window.THREE;\n"
    )
    footer = "\nwindow." + global_name + " = " + global_name + ";\n})();\n"
    (out / out_name).write_text(header + body + footer, encoding="utf-8")
    print("wrote", out / out_name, len(names), "imports")

convert("OrbitControls.src.js", "OrbitControls.js", "OrbitControls")
convert("GLTFExporter.src.js", "GLTFExporter.js", "GLTFExporter")
