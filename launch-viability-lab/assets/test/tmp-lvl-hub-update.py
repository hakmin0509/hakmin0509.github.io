#!/usr/bin/env python3
"""앱 모음 허브(apps/index.html)에 「사업 냉정 검증 스튜디오」 카드 추가 + DOM 재집계로 칩·문구·메타 일치"""
import re, shutil
from pathlib import Path

HUB = Path('/workspace/hakmin0509.github.io-repo/apps/index.html')
SITEMAP = Path('/workspace/hakmin0509.github.io-repo/sitemap.xml')
ICON_SRC = Path('/workspace/projects/launch-viability-lab/icons/icon-192.png')
ICON_DST = Path('/workspace/hakmin0509.github.io-repo/apps/icons/launch-viability-lab.png')

CARD = '''    <article class="app" data-cat="biz" data-launch-viability-lab="1">
      <div class="app-head">
        <img class="app-icon" src="icons/launch-viability-lab.png" width="56" height="56" alt="" loading="lazy" decoding="async">
        <div>
          <h2 class="app-name">사업 냉정 검증 스튜디오</h2>
          <p class="app-meta">사업 · v1.1</p>
        </div>
      </div>
      <p class="app-desc">사업 아이디어를 6차원 가중 채점(문제-해결·재무·시장·차별화·실행·법적 리스크)과 이사회 점수(10점)·가상 고객 패널 10인 반응으로 냉정하게 판정합니다. 한 줄 설명으로 무료 Gemini AI 자동 채점(키가 없으면 규칙 기반 데모), 레드플래그 강제 하향, 6각형 레이더 차트, 단위경제·손익분기·투자 회수·LTV:CAC 계산기와 3개 시나리오, 9칸 린 캔버스, 0원 검증 실험 5단계, 프리셋 5종, 랭킹 보드·JSON 백업까지.</p>
      <div class="app-actions">
        <a class="btn-go" href="https://hakmin0509.github.io/launch-viability-lab/" aria-label="사업 냉정 검증 스튜디오 앱 열기">앱 열기
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn-more" href="https://hakmin0509.github.io/launch-viability-lab/intro.html" aria-label="사업 냉정 검증 스튜디오 소개 보기">소개 보기</a>
      </div>
    </article>
'''

html = HUB.read_text(encoding='utf-8')

if 'data-launch-viability-lab="1"' not in html:
    arts = list(re.finditer(r'<article class="app"[^>]*>.*?</article>', html, flags=re.S))
    biz = [m for m in arts if 'data-cat="biz"' in m.group(0)]
    assert biz, 'no biz article to anchor insertion'
    anchor = biz[-1]
    pos = anchor.end()
    html = html[:pos] + '\n' + CARD.rstrip('\n') + html[pos:]

# DOM(정적 article) 재집계
arts = re.findall(r'<article class="app"([^>]*)>', html)
counts = {'all': len(arts), 'health': 0, 'learn': 0, 'util': 0, 'biz': 0}
for attr in arts:
    m = re.search(r'data-cat="(\w+)"', attr)
    assert m, 'article without data-cat: ' + attr[:80]
    if m.group(1) in counts:
        counts[m.group(1)] += 1
print('DOM counts:', counts)

# 칩 숫자
for key, n in counts.items():
    pat = re.compile(r'(<button class="chip"[^>]*data-filter="' + key + r'"[^>]*>[^<]*<span class="n">)(\d+)(</span>)')
    new, k = pat.subn(lambda m: m.group(1) + str(n) + m.group(3), html)
    assert k == 1, f'chip {key} replace count {k}'
    html = new
# 안내 문구
html, k = re.subn(r'(<p class="lead">지금까지 만든 )\d+(개 앱입니다\.)', lambda m: m.group(1) + str(counts['all']) + m.group(2), html)
assert k == 1, f'lead replace {k}'
# og:description
html, k = re.subn(r'(<meta property="og:description" content="직접 만든 앱 )\d+(개를 한곳에 모았습니다\. 버튼을 누르면 바로 열립니다\.">)', lambda m: m.group(1) + str(counts['all']) + m.group(2), html)
assert k == 1, f'og replace {k}'
# meta description: 새 앱 이름 추가
if '사업 냉정 검증 스튜디오' not in re.search(r'<meta name="description" content="([^"]*)">', html).group(1):
    html, k = re.subn(r'(<meta name="description" content=")([^"]*)(">)', lambda m: m.group(1) + m.group(2).rstrip('.,') + ', 사업 냉정 검증 스튜디오' + m.group(3), html, count=1)
    assert k == 1

HUB.write_text(html, encoding='utf-8')
ICON_DST.parent.mkdir(parents=True, exist_ok=True)
shutil.copy2(ICON_SRC, ICON_DST)

# sitemap
sm = SITEMAP.read_text(encoding='utf-8')
if 'launch-viability-lab/' not in sm:
    add = '''  <url>
    <loc>https://hakmin0509.github.io/launch-viability-lab/</loc>
    <lastmod>2026-12-27</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://hakmin0509.github.io/launch-viability-lab/intro.html</loc>
    <lastmod>2026-12-27</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
'''
    sm = sm.replace('</urlset>', add + '</urlset>')
    SITEMAP.write_text(sm, encoding='utf-8')
print('hub updated. total=', counts['all'], 'biz=', counts['biz'])
