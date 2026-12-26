#!/usr/bin/env python3
"""시네마틱 3D 씬 스튜디오 — 앱 모음 허브 카드 추가·DOM 재집계 + sitemap 등록"""
import re, shutil
from pathlib import Path

REPO = Path('/workspace/hakmin0509.github.io-repo')
HUB = REPO / 'apps' / 'index.html'
SITEMAP = REPO / 'sitemap.xml'
ICON = REPO / 'apps' / 'icons' / 'cinematic-3d-studio.png'
SRC_ICON = Path('/workspace/projects/cinematic-3d-studio/icons/icon-192.png')

CARD = '''    <article class="app" data-cat="util" data-cinematic-3d-studio="1">
      <div class="app-head">
        <img class="app-icon" src="icons/cinematic-3d-studio.png" width="56" height="56" alt="" loading="lazy" decoding="async">
        <div>
          <h2 class="app-name">시네마틱 3D 씬 스튜디오</h2>
          <p class="app-meta">유틸/게임 · v1.0</p>
        </div>
      </div>
      <p class="app-desc">외부 모델·라이브러리 없이 코드만으로 맨해튼 시티, 눈 덮인 산속 마을, 서울 네온 상점가, 제품 쇼케이스 무대를 실시간 3D로 그립니다. 시간대·카메라 무빙·날씨·화면 비율(16:9·9:16·1:1), 브랜드 전광판과 자막 문구를 바꾸고 고화질 PNG 스틸컷과 5초·10초 WebM 클립으로 저장합니다. 프리셋 저장과 JSON 공유까지.</p>
      <div class="app-actions">
        <a class="btn-go" href="https://hakmin0509.github.io/cinematic-3d-studio/" aria-label="시네마틱 3D 씬 스튜디오 앱 열기">앱 열기
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn-more" href="https://hakmin0509.github.io/cinematic-3d-studio/intro.html" aria-label="시네마틱 3D 씬 스튜디오 소개 보기">소개 보기</a>
      </div>
    </article>
'''

s = HUB.read_text(encoding='utf-8')

# 기존 카드 제거(재실행 대비)
s = re.sub(r'\n?    <article class="app"[^>]*data-cinematic-3d-studio="1"[^>]*>.*?</article>\n', '\n', s, flags=re.S)

# 카드 삽입: </section> 직전
idx = s.index('\n  </section>\n</main>')
s = s[:idx] + '\n' + CARD.rstrip('\n') + '\n' + s[idx:]

cards = re.findall(r'<article class="app" data-cat="(\w+)"', s)
total = len(cards)
cnt = {k: cards.count(k) for k in ('health', 'learn', 'util', 'biz')}
assert total == sum(cnt.values()), (total, cnt)


def sub_required(pattern, repl, text, label):
    new, n = re.subn(pattern, repl, text)
    assert n >= 1, 'not matched: ' + label
    return new


s = sub_required(r'(data-filter="all"[^>]*>전체<span class="n">)\d+(</span>)', r'\g<1>%d\g<2>' % total, s, 'all chip')
for k, v in cnt.items():
    s = sub_required(r'(data-filter="%s"[^>]*>[^<]*<span class="n">)\d+(</span>)' % k, r'\g<1>%d\g<2>' % v, s, k + ' chip')
s = sub_required(r'지금까지 만든 \d+개 앱입니다', '지금까지 만든 %d개 앱입니다' % total, s, 'lead')
s = sub_required(r'직접 만든 앱 \d+개를', '직접 만든 앱 %d개를' % total, s, 'og')

# meta description 앱 이름 목록 끝에 추가
m = re.search(r'(<meta name="description" content=")([^"]*)(">)', s)
assert m, 'meta description not found'
if '시네마틱 3D 씬 스튜디오' not in m.group(2):
    newdesc = m.group(2).rstrip()
    newdesc = newdesc + (', 시네마틱 3D 씬 스튜디오' if not newdesc.endswith(',') else ' 시네마틱 3D 씬 스튜디오')
    s = s[:m.start()] + m.group(1) + newdesc + m.group(3) + s[m.end():]

HUB.write_text(s, encoding='utf-8')

# 아이콘
shutil.copy2(SRC_ICON, ICON)

# sitemap
sm = SITEMAP.read_text(encoding='utf-8')
if 'https://hakmin0509.github.io/cinematic-3d-studio/' not in sm:
    entry = '''  <url>
    <loc>https://hakmin0509.github.io/cinematic-3d-studio/</loc>
    <lastmod>2026-12-27</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://hakmin0509.github.io/cinematic-3d-studio/intro.html</loc>
    <lastmod>2026-12-27</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
'''
    assert '</urlset>' in sm
    sm = sm.replace('</urlset>', entry + '</urlset>')
    SITEMAP.write_text(sm, encoding='utf-8')

print('total', total, cnt)
