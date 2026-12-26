#!/usr/bin/env python3
"""앱 허브(apps/index.html)에 세계 주유소 기름값 랩 카드 추가 + DOM 재집계 + sitemap 갱신"""
import json, os, re, shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

REPO = Path('/workspace/hakmin0509.github.io-repo')
HUB = REPO / 'apps/index.html'
SITEMAP = REPO / 'sitemap.xml'
ICON_SRC = Path('/workspace/projects/world-fuel-lab/icons/icon-192.png')
ICON_DST = REPO / 'apps/icons/world-fuel-lab.png'

shutil.copyfile(ICON_SRC, ICON_DST)
html = HUB.read_text(encoding='utf-8')
assert 'world-fuel-lab' not in html, 'already added?'

card = '''
    <article class="app" data-cat="util" data-world-fuel-lab="1">
      <div class="app-head">
        <img class="app-icon" src="icons/world-fuel-lab.png" width="56" height="56" alt="" loading="lazy" decoding="async">
        <div>
          <h2 class="app-name">세계 주유소 기름값 랩</h2>
          <p class="app-meta">유틸/게임 · v1.0</p>
        </div>
      </div>
      <p class="app-desc">2026년 12월 21일 기준 111개국 휘발유·경유 가격 순위를 환율 변환(원/$)·대륙·가격 구간 필터, 카드↔목록표, CSV(BOM) 내보내기로 비교합니다. 내 차 50L 풀탱크 세계 비교 계산기와 오피넷 주변 주유소 링크, 평균 연비·월별 주유비를 집계하는 주유 장부(JSON 백업·복원), 유류세·보조금 시뮬레이터와 소득 대비 고통 지수까지.</p>
      <div class="app-actions">
        <a class="btn-go" href="https://hakmin0509.github.io/world-fuel-lab/" aria-label="세계 주유소 기름값 랩 앱 열기">앱 열기
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn-more" href="https://hakmin0509.github.io/world-fuel-lab/intro.html" aria-label="세계 주유소 기름값 랩 소개 보기">소개 보기</a>
      </div>
    </article>
'''
# 마지막 카드 뒤에 삽입
idx = html.rindex('</article>') + len('</article>')
html = html[:idx] + '\n' + card + html[idx:]

# meta description에 앱 이름 추가
def add_name(m):
    c = m.group(1)
    if '세계 주유소 기름값 랩' in c: return m.group(0)
    if c.endswith('.'): c = c[:-1] + ', 세계 주유소 기름값 랩.'
    else: c = c + ', 세계 주유소 기름값 랩.'
    return '<meta name="description" content="' + c + '">'
html = re.sub(r'<meta name="description" content="([^"]*)">', add_name, html, count=1)
HUB.write_text(html, encoding='utf-8')

# 실제 DOM으로 재집계 (Playwright)
env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-veranda-fonts.conf'
with sync_playwright() as p:
    b = p.chromium.launch(env=env)
    pg = b.new_page(viewport={'width': 1440, 'height': 900})
    pg.goto(HUB.as_uri(), wait_until='load'); pg.wait_for_timeout(300)
    counts = pg.evaluate("""() => {
      const cards = Array.from(document.querySelectorAll('.app'));
      const cats = {};
      cards.forEach(c => { const k = c.getAttribute('data-cat') || 'none'; cats[k] = (cats[k] || 0) + 1; });
      return { total: cards.length, cats };
    }""")
    b.close()

print('DOM counts:', counts)
html = HUB.read_text(encoding='utf-8')
labels = {'all': '전체', 'health': '건강/운동', 'learn': '학습/코칭', 'util': '유틸/게임', 'biz': '사업'}
def set_chip(m):
    key = m.group(1); label = m.group(2)
    n = counts['total'] if key == 'all' else counts['cats'].get(key, 0)
    assert label == labels[key], (key, label)
    return f'data-filter="{key}" aria-pressed="{m.group(3)}">{label}<span class="n">{n}</span>'
html, nsub = re.subn(r'data-filter="(all|health|learn|util|biz)" aria-pressed="(true|false)">([^<]+)<span class="n">\d+</span>',
                     lambda m: f'data-filter="{m.group(1)}" aria-pressed="{m.group(2)}">{m.group(3)}<span class="n">{counts["total"] if m.group(1)=="all" else counts["cats"].get(m.group(1),0)}</span>', html)
assert nsub == 5, nsub
html = re.sub(r'(<meta property="og:description" content="직접 만든 앱 )\d+(개를 한곳에 모았습니다)', lambda m: m.group(1) + str(counts['total']) + m.group(2), html, count=1)
HUB.write_text(html, encoding='utf-8')

# sitemap
sm = SITEMAP.read_text(encoding='utf-8')
if 'world-fuel-lab' not in sm:
    add = '''  <url>
    <loc>https://hakmin0509.github.io/world-fuel-lab/</loc>
    <lastmod>2026-12-26</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://hakmin0509.github.io/world-fuel-lab/intro.html</loc>
    <lastmod>2026-12-26</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
</urlset>'''
    assert sm.rstrip().endswith('</urlset>')
    sm = sm.rstrip()[:-len('</urlset>')] + add + '\n'
    SITEMAP.write_text(sm, encoding='utf-8')

print('hub total after:', counts['total'], 'util:', counts['cats'].get('util', 0))
print('icon:', ICON_DST.exists(), ICON_DST.stat().st_size)
