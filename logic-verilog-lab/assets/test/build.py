#!/usr/bin/env python3
"""반도체 논리회로 & RTL 설계 스튜디오 (Logic & Verilog Lab) — index.html 조립 + PC용 단독 HTML 생성"""
import base64
import re
import shutil
from pathlib import Path

PARTS = Path('/workspace/tmp-lvl')
PROJ = Path('/workspace/projects/logic-verilog-lab')
DL = Path('/workspace/downloads')
STANDALONE = DL / '반도체_논리회로_시뮬레이터.html'
LIVE_INTRO = 'https://hakmin0509.github.io/logic-verilog-lab/intro.html'


def read(name):
    return (PARTS / name).read_text(encoding='utf-8')


def build_index():
    html = (read('01_head.html') + read('style.css') + read('02_body.html')
            + read('app-data.js') + '\n' + read('app-logic.js') + '\n' + read('03_tail.html'))
    PROJ.mkdir(parents=True, exist_ok=True)
    (PROJ / 'index.html').write_text(html, encoding='utf-8')
    return html


def build_standalone(html):
    png = base64.b64encode((PROJ / 'icons/icon-192.png').read_bytes()).decode('ascii')
    out = html
    out = out.replace('<link rel="manifest" href="./manifest.json">\n', '')
    out = out.replace('<link rel="apple-touch-icon" href="./icons/icon-192.png">',
                      '<link rel="apple-touch-icon" href="data:image/png;base64,' + png + '">')
    assert '<link rel="manifest"' not in out
    assert './icons/' not in out
    out = out.replace('href="./intro.html"',
                      'href="' + LIVE_INTRO + '" target="_blank" rel="noopener"')
    assert './intro.html' not in out
    out, n = re.subn(r'\n  function registerSW\(\) \{.*?\n  \}\n',
                     '\n  function registerSW() { /* PC용 단독 HTML: 서비스워커 없음 */ }\n',
                     out, count=1, flags=re.S)
    assert n == 1, 'registerSW block not matched'
    assert 'navigator.serviceWorker.register' not in out
    out = out.replace('<!doctype html>\n',
                      '<!doctype html>\n<!-- 반도체 논리회로 & RTL 설계 스튜디오 (Logic & Verilog Lab) PC용 단독 HTML. '
                      '파일을 더블클릭해 열면 바로 동작하고, 회로는 이 브라우저에만 저장됩니다. -->\n', 1)
    DL.mkdir(parents=True, exist_ok=True)
    STANDALONE.write_text(out, encoding='utf-8')
    return out


if __name__ == '__main__':
    html = build_index()
    build_standalone(html)
    shutil.copy2(PARTS / 'intro.html', PROJ / 'intro.html')
    print('index.html', len(html.encode('utf-8')), 'bytes')
    print('standalone', STANDALONE.stat().st_size, 'bytes')
    print('intro.html', (PROJ / 'intro.html').stat().st_size, 'bytes')
