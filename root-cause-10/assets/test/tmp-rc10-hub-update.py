#!/usr/bin/env python3
"""원인 분석 10프레임 스튜디오 — 앱 모음 허브 카드 추가·DOM 재집계 + sitemap 등록"""
import os, re, shutil, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path('/workspace/hakmin0509.github.io-repo')
HUB = REPO / 'apps' / 'index.html'
SITEMAP = REPO / 'sitemap.xml'
ICON = REPO / 'apps' / 'icons' / 'root-cause-10.png'
SRC_ICON = Path('/workspace/projects/root-cause-10/icons/icon-192.png')
NAME = '원인 분석 10프레임 스튜디오'

CARD = '''    <article class="app" data-cat="biz" data-root-cause-10="1">
      <div class="app-head">
        <img class="app-icon" src="icons/root-cause-10.png" width="56" height="56" alt="" loading="lazy" decoding="async">
        <div>
          <h2 class="app-name">원인 분석 10프레임 스튜디오</h2>
          <p class="app-meta">사업 · v1.0</p>
        </div>
      </div>
      <p class="app-desc">실수·불량·클레임의 원인을 5 Whys, 피시본, 파레토(누적 80% 차트), 8D, PDCA, A3, FMEA(RPN = S×O×D 자동 계산·100 이상 고위험), FTA(AND/OR 나무), 타임라인 역추적, 사전 부검까지 10가지 틀로 정리합니다. 사업 프리셋 4종(하우스온 곰팡이·인테리어, 하우스온 바이오 영업, 입시 코칭·순공코치, 신사업 영업 실행 전), 전화·이메일·계좌·주소 자동 마스킹 검사기, 보고서 저장·JSON 백업·A4 한 장 인쇄, AI에 붙여넣는 명령문 복사까지.</p>
      <div class="app-actions">
        <a class="btn-go" href="https://hakmin0509.github.io/root-cause-10/" aria-label="원인 분석 10프레임 스튜디오 앱 열기">앱 열기
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn-more" href="https://hakmin0509.github.io/root-cause-10/intro.html" aria-label="원인 분석 10프레임 스튜디오 소개 보기">소개 보기</a>
      </div>
    </article>
'''

s = HUB.read_text(encoding='utf-8')

# 재실행 대비 기존 카드 제거
s = re.sub(r'\n?    <article class="app"[^>]*data-root-cause-10="1"[^>]*>.*?</article>\n', '\n', s, flags=re.S)

# biz 카테고리의 마지막 카드 뒤에 삽입
biz_ends = [m.end() for m in re.finditer(r'<article class="app" data-cat="biz"[^>]*>.*?</article>', s, flags=re.S)]
assert biz_ends, 'biz card not found'
idx = biz_ends[-1]
s = s[:idx] + '\n' + CARD.rstrip('\n') + s[idx:]

# 실제 DOM으로 재집계
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
tmp_html = Path('/workspace/tmp-rc10/hub-tmp.html'); tmp_html.write_text(s, encoding='utf-8')
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        pg = b.new_page(viewport={'width': 1440, 'height': 900})
        pg.goto(tmp_html.as_uri(), wait_until='load'); pg.wait_for_timeout(300)
        counts = pg.evaluate("""() => {
          const cards = Array.from(document.querySelectorAll('.app'));
          const cats = {};
          cards.forEach(c => { const k = c.getAttribute('data-cat') || 'none'; cats[k] = (cats[k] || 0) + 1; });
          return { total: cards.length, cats };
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
if NAME not in m.group(2):
    desc = m.group(2).rstrip()
    desc = desc + (', ' + NAME if not desc.endswith(',') else ' ' + NAME)
    s = s[:m.start()] + m.group(1) + desc + m.group(3) + s[m.end():]

HUB.write_text(s, encoding='utf-8')
shutil.copy2(SRC_ICON, ICON)

# sitemap
sm = SITEMAP.read_text(encoding='utf-8')
if 'https://hakmin0509.github.io/root-cause-10/' not in sm:
    entry = '''  <url>
    <loc>https://hakmin0509.github.io/root-cause-10/</loc>
    <lastmod>2026-12-27</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://hakmin0509.github.io/root-cause-10/intro.html</loc>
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
