#!/usr/bin/env python3
"""키네틱 런칭 영상 스튜디오 — 앱 모음 허브 카드 추가·DOM 재집계 + sitemap 등록 (재실행 안전)"""
import re, shutil
from pathlib import Path

REPO = Path('/workspace/hakmin0509.github.io-repo')
HUB = REPO / 'apps' / 'index.html'
SITEMAP = REPO / 'sitemap.xml'
ICON = REPO / 'apps' / 'icons' / 'cinetic-web-studio.png'
SRC_ICON = Path('/workspace/projects/cinetic-web-studio/icons/icon-192.png')
LASTMOD = '2026-12-27'

CARD = '''    <article class="app" data-cat="util" data-cinetic-web-studio="1">
      <div class="app-head">
        <img class="app-icon" src="icons/cinetic-web-studio.png" width="56" height="56" alt="" loading="lazy" decoding="async">
        <div>
          <h2 class="app-name">키네틱 런칭 영상 스튜디오</h2>
          <p class="app-meta">유틸/게임 · v1.0</p>
        </div>
      </div>
      <p class="app-desc">문구와 잉크 팔레트만 바꾸면 12.5초·5컷 키네틱 타이포 런칭 영상이 바로 재생됩니다. 점프 &amp; 잉크 스플래시, 숫자 카운트업, 3단 키워드 카드, 궤도 모션 &amp; 색 반전, 로고 &amp; CTA 엔딩을 순수 Canvas로 그리고 144 BPM 비트를 Web Audio로 만듭니다. 프리셋 5종(순공코치·하우스온 곰팡이·숨이랑·AI 공부 매니저·커스텀), 잉크 팔레트 4종, 화면 비율 3종(9:16·16:9·1:1), 대본 저장·JSON 백업, WebM·MP4 녹화·PNG 스틸컷·편집 가능한 코드.</p>
      <div class="app-actions">
        <a class="btn-go" href="https://hakmin0509.github.io/cinetic-web-studio/" aria-label="키네틱 런칭 영상 스튜디오 앱 열기">앱 열기
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn-more" href="https://hakmin0509.github.io/cinetic-web-studio/intro.html" aria-label="키네틱 런칭 영상 스튜디오 소개 보기">소개 보기</a>
      </div>
    </article>
'''

s = HUB.read_text(encoding='utf-8')

# 기존 카드 제거(재실행 대비)
s = re.sub(r'\n?    <article class="app"[^>]*data-cinetic-web-studio="1"[^>]*>.*?</article>\n', '\n', s, flags=re.S)

# 카드 삽입: </section> 직전
anchor = '\n\n  </section>\n</main>'
if anchor not in s:
    anchor = '\n  </section>\n</main>'
assert anchor in s, 'hub section end anchor not found'
idx = s.index(anchor)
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
if '키네틱 런칭 영상 스튜디오' not in m.group(2):
    newdesc = m.group(2).rstrip()
    if newdesc.endswith('.'):
        newdesc = newdesc[:-1]
    newdesc = newdesc + ', 키네틱 런칭 영상 스튜디오'
    s = s[:m.start()] + m.group(1) + newdesc + m.group(3) + s[m.end():]

HUB.write_text(s, encoding='utf-8')

# 아이콘
ICON.parent.mkdir(parents=True, exist_ok=True)
shutil.copy2(SRC_ICON, ICON)

# sitemap
sm = SITEMAP.read_text(encoding='utf-8')
if 'https://hakmin0509.github.io/cinetic-web-studio/' not in sm:
    entry = f'''  <url>
    <loc>https://hakmin0509.github.io/cinetic-web-studio/</loc>
    <lastmod>{LASTMOD}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://hakmin0509.github.io/cinetic-web-studio/intro.html</loc>
    <lastmod>{LASTMOD}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
'''
    assert '</urlset>' in sm
    sm = sm.replace('</urlset>', entry + '</urlset>')
    SITEMAP.write_text(sm, encoding='utf-8')

print('total', total, cnt)
