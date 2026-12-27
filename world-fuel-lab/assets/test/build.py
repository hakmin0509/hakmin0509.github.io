#!/usr/bin/env python3
"""세계 주유소 기름값 랩 v2.0 — index.html 조립 + PC용 단독 HTML + 배포 저장소 반영"""
import base64
import re
import shutil
import sys
from pathlib import Path

PARTS = Path('/workspace/tmp-fuel')
PROJ = Path('/workspace/projects/world-fuel-lab')
REPO = Path('/workspace/hakmin0509.github.io-repo/world-fuel-lab')
HUB_ICON = Path('/workspace/hakmin0509.github.io-repo/apps/icons/world-fuel-lab.png')
DL = Path('/workspace/downloads')
STANDALONE = DL / '세계_주유소_기름값_랩.html'
LIVE_INTRO = 'https://hakmin0509.github.io/world-fuel-lab/intro.html'


def read(name):
    return (PARTS / name).read_text(encoding='utf-8')


def build_index():
    html = (read('01_head.html') + read('style.css') + read('02_body.html')
            + read('app-data.js') + '\n' + read('korea-data.js') + '\n' + read('app-logic.js') + '\n' + read('03_tail.html'))
    (PROJ / 'index.html').write_text(html, encoding='utf-8')
    # 서비스워커·매니페스트 최신본을 프로젝트 폴더로 반영
    for name in ('sw.js', 'manifest.json'):
        shutil.copy2(PARTS / name, PROJ / name)
    return html


def build_standalone(html):
    png = base64.b64encode((PROJ / 'icons/icon-192.png').read_bytes()).decode('ascii')
    out = html
    out = out.replace('<link rel="manifest" href="./manifest.json">\n', '')
    out = out.replace('<link rel="apple-touch-icon" href="./icons/icon-192.png">',
                      '<link rel="apple-touch-icon" href="data:image/png;base64,' + png + '">')
    assert '<link rel="manifest"' not in out
    assert './icons/' not in out, 'standalone must not reference external icons'
    out = out.replace('href="./intro.html"',
                      'href="' + LIVE_INTRO + '" target="_blank" rel="noopener"')
    assert './intro.html' not in out
    # file:// 에서는 서비스워커 등록이 이미 건너뛰어지지만, 단독 파일에서는 등록 코드 자체를 뺀다
    out = re.sub(r'\n\s*function registerSW\(\) \{.*?\n  \}\n',
                 '\n  function registerSW() { /* PC용 단독 HTML: 서비스워커 없음 */ }\n', out, flags=re.S)
    assert 'navigator.serviceWorker.register' not in out
    out = out.replace('<!doctype html>\n',
                      '<!doctype html>\n<!-- 세계 주유소 기름값 랩 (World Fuel Price Lab) v2.0 PC용 단독 HTML. '
                      '파일을 더블클릭해 열면 바로 동작하고, 주유 기록·즐겨찾기·가격 제보는 이 브라우저에만 저장됩니다. -->\n', 1)
    DL.mkdir(parents=True, exist_ok=True)
    STANDALONE.write_text(out, encoding='utf-8')
    return out


def deploy():
    REPO.mkdir(parents=True, exist_ok=True)
    for name in ('index.html', 'intro.html', 'manifest.json', 'sw.js', 'README.md'):
        src = PROJ / name
        if src.exists():
            shutil.copy2(src, REPO / name)
    for sub in ('icons', 'assets/intro', 'assets/live', 'assets/test'):
        src_dir = PROJ / sub
        if src_dir.exists():
            dst = REPO / sub
            dst.mkdir(parents=True, exist_ok=True)
            for f in src_dir.iterdir():
                if f.is_file():
                    shutil.copy2(f, dst / f.name)
    if HUB_ICON.parent.exists():
        shutil.copy2(PROJ / 'icons/icon-192.png', HUB_ICON)


if __name__ == '__main__':
    html = build_index()
    build_standalone(html)
    if '--no-deploy' not in sys.argv:
        deploy()
    print('index.html', len(html.encode('utf-8')), 'bytes')
    print('standalone', STANDALONE.stat().st_size, 'bytes')
