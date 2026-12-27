#!/usr/bin/env python3
"""반도체 논리회로 & RTL 설계 스튜디오 — 앱 모음 허브 카드 추가·DOM 재집계 + sitemap 등록"""
import os, re, shutil, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path('/workspace/hakmin0509.github.io-repo')
HUB = REPO / 'apps' / 'index.html'
SITEMAP = REPO / 'sitemap.xml'
ICON = REPO / 'apps' / 'icons' / 'logic-verilog-lab.png'
SRC_ICON = Path('/workspace/projects/logic-verilog-lab/icons/icon-192.png')
NAME = '반도체 논리회로 & RTL 설계 스튜디오'

CARD = '''    <article class="app" data-cat="learn" data-logic-verilog-lab="1">
      <div class="app-head">
        <img class="app-icon" src="icons/logic-verilog-lab.png" width="56" height="56" alt="" loading="lazy" decoding="async">
        <div>
          <h2 class="app-name">반도체 논리회로 &amp; RTL 설계 스튜디오</h2>
          <p class="app-meta">학습/코칭 · v1.0</p>
        </div>
      </div>
      <p class="app-desc">게이트 7종·토글 스위치·CLK·D 플립플롭·SR 래치·2:1 MUX·반가산기·7세그먼트까지 17종 부품을 놓고 이어 회로를 그리면 0/1 신호 흐름 애니메이션, 자동 진리표와 불 대수 간략식, 로직 애널라이저 타이밍 파형, Verilog RTL(assign·always @(posedge clk)) 자동 변환·.v 다운로드, 설계 미션 5종 자동 테스트벤치 PASS/FAIL 채점, 프리셋 6종, 회로 저장·JSON 내보내기·불러오기까지 한 화면에서 확인합니다.</p>
      <div class="app-actions">
        <a class="btn-go" href="https://hakmin0509.github.io/logic-verilog-lab/" aria-label="반도체 논리회로 &amp; RTL 설계 스튜디오 앱 열기">앱 열기
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn-more" href="https://hakmin0509.github.io/logic-verilog-lab/intro.html" aria-label="반도체 논리회로 &amp; RTL 설계 스튜디오 소개 보기">소개 보기</a>
      </div>
    </article>
'''

s = HUB.read_text(encoding='utf-8')

# 재실행 대비 기존 카드 제거
s = re.sub(r'\n?    <article class="app"[^>]*data-logic-verilog-lab="1"[^>]*>.*?</article>\n', '\n', s, flags=re.S)

# learn 카테고리의 마지막 카드 뒤에 삽입
learn_ends = [m.end() for m in re.finditer(r'<article class="app"[^>]*data-cat="learn"[^>]*>.*?</article>', s, flags=re.S)]
assert learn_ends, 'learn card not found'
idx = learn_ends[-1]
s = s[:idx] + '\n' + CARD.rstrip('\n') + s[idx:]

# 실제 DOM으로 재집계
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
tmp_html = Path('/workspace/tmp-lvl/hub-tmp.html'); tmp_html.write_text(s, encoding='utf-8')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        pg.goto(tmp_html.as_uri(), wait_until='load'); pg.wait_for_timeout(300)
        counts = pg.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('.app'));
          const cats = {};
          cards.forEach(c => { const k = c.getAttribute('data-cat') || 'none'; cats[k] = (cats[k] || 0) + 1; });
          const dups = new Set(); let dupCount = 0;
          cards.forEach(c => { const k = c.getAttribute('data-logic-verilog-lab') + '|' + (c.querySelector('.app-name') || {}).textContent; if (dups.has(k)) dupCount++; dups.add(k); });
          return { total: cards.length, cats, dupCount };
        }""")
        b.close()
finally:
    tmp_html.unlink(missing_ok=True)
print('DOM counts:', counts)


def sub_required(pattern, repl, text, label):
    new, n = re.subn(pattern, repl, text)
    assert n >= 1, 'not matched: ' + label
    return new


s = sub_required(r'(data-filter="all"[^>]*>전체<span class="n">)\d+(</span>)', r'\g<1>%d\g<2>' % counts['total'], s, 'all chip')
for k in ('health', 'learn', 'util', 'biz'):
    v = counts['cats'].get(k, 0)
    s = sub_required(r'(data-filter="%s"[^>]*>[^<]*<span class="n">)\d+(</span>)' % k, r'\g<1>%d\g<2>' % v, s, k + ' chip')
s = sub_required(r'지금까지 만든 \d+개 앱입니다', '지금까지 만든 %d개 앱입니다' % counts['total'], s, 'lead')
s = sub_required(r'직접 만든 앱 \d+개를', '직접 만든 앱 %d개를' % counts['total'], s, 'og')

# meta description 앱 이름 목록 끝에 추가
m = re.search(r'(<meta name="description" content=")([^"]*)(">)', s)
assert m, 'meta description not found'
NAME_HTML = NAME.replace('&', '&amp;')
if NAME_HTML not in m.group(2):
    desc = m.group(2).rstrip()
    if NAME in desc:
        desc = desc.replace(NAME, NAME_HTML)
    else:
        desc = desc + (', ' + NAME_HTML if not desc.endswith(',') else ' ' + NAME_HTML)
    s = s[:m.start()] + m.group(1) + desc + m.group(3) + s[m.end():]

HUB.write_text(s, encoding='utf-8')
shutil.copy2(SRC_ICON, ICON)

# sitemap
sm = SITEMAP.read_text(encoding='utf-8')
if 'https://hakmin0509.github.io/logic-verilog-lab/' not in sm:
    entry = '''  <url>
    <loc>https://hakmin0509.github.io/logic-verilog-lab/</loc>
    <lastmod>2026-12-27</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://hakmin0509.github.io/logic-verilog-lab/intro.html</loc>
    <lastmod>2026-12-27</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
'''
    assert '</urlset>' in sm
    sm = sm.replace('</urlset>', entry + '</urlset>')
    SITEMAP.write_text(sm, encoding='utf-8')

print('total', counts['total'], counts['cats'])
print('icon:', ICON.exists(), ICON.stat().st_size)
