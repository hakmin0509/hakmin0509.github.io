#!/usr/bin/env python3
"""네온 머지 공방 — PC용 단독 HTML(downloads/네온_머지_공방.html) 생성.
index.html에서 매니페스트 연결만 빼고 standalone-file 표시를 넣는다. (file:// 동작용)"""
import re
from pathlib import Path

SRC = Path(__file__).with_name("index.html")
OUT = Path("/workspace/downloads/네온_머지_공방.html")


def main():
    html = SRC.read_text(encoding="utf-8")
    assert '<meta name="app-version" content="v1.0">' in html
    html = html.replace(
        '<meta name="app-version" content="v1.0">',
        '<meta name="app-version" content="v1.0">\n<meta name="standalone-file" content="1">',
        1,
    )
    html = re.sub(r'\n<link rel="manifest" href="\./manifest\.json">', "", html, count=1)
    assert 'rel="manifest"' not in html
    OUT.write_text(html, encoding="utf-8")
    print("wrote", OUT, len(html), "chars")


if __name__ == "__main__":
    main()
