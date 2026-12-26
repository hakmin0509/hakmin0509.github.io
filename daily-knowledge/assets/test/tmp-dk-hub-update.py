#!/usr/bin/env python3
"""하루 20분 교양 스터디 — 앱 모음 허브 카드 추가·DOM 재집계 + sitemap 등록"""
import re, shutil
from pathlib import Path

REPO = Path('/workspace/hakmin0509.github.io-repo')
HUB = REPO / 'apps' / 'index.html'
SITEMAP = REPO / 'sitemap.xml'
ICON = REPO / 'apps' / 'icons' / 'daily-knowledge.png'
SRC_ICON = Path('/workspace/projects/daily-knowledge/icons/icon-192.png')

CARD = '''    <article class="app" data-cat="learn" data-daily-knowledge="1">
      <div class="app-head">
        <img class="app-icon" src="icons/daily-knowledge.png" width="56" height="56" alt="" loading="lazy" decoding="async">
        <div>
          <h2 class="app-name">하루 20분 교양 스터디</h2>
          <p class="app-meta">학습/코칭 · v1.0</p>
        </div>
      </div>
      <p class="app-desc">경제·역사·심리·정치·과학·기술·언어·철학 8개 분야 105개 주제를 3줄 핵심 개념·현실 비유·1분 퀴즈로 익힙니다. 20/10/5분 타이머와 스트릭, 오늘의 추천 3주제, 분야별 진행률·전체 마스터 게이지, 한 줄 지식 노트와 퀴즈 오답 복습, CSV·JSON 백업·복원.</p>
      <div class="app-actions">
        <a class="btn-go" href="https://hakmin0509.github.io/daily-knowledge/" aria-label="하루 20분 교양 스터디 앱 열기">앱 열기
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn-more" href="https://hakmin0509.github.io/daily-knowledge/intro.html" aria-label="하루 20분 교양 스터디 소개 보기">소개 보기</a>
      </div>
    </article>
'''

s = HUB.read_text(encoding='utf-8')

# 기존 카드 제거(재실행 대비)
s = re.sub(r'\n?    <article class="app"[^>]*data-daily-knowledge="1"[^>]*>.*?</article>\n', '\n', s, flags=re.S)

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
if '하루 20분 교양 스터디' not in m.group(2):
    newdesc = m.group(2).rstrip()
    newdesc = newdesc + (', 하루 20분 교양 스터디' if not newdesc.endswith(',') else ' 하루 20분 교양 스터디')
    s = s[:m.start()] + m.group(1) + newdesc + m.group(3) + s[m.end():]

HUB.write_text(s, encoding='utf-8')

# 아이콘
shutil.copy2(SRC_ICON, ICON)

# sitemap
sm = SITEMAP.read_text(encoding='utf-8')
if 'https://hakmin0509.github.io/daily-knowledge/' not in sm:
    entry = '''  <url>
    <loc>https://hakmin0509.github.io/daily-knowledge/</loc>
    <lastmod>2026-12-26</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://hakmin0509.github.io/daily-knowledge/intro.html</loc>
    <lastmod>2026-12-26</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
'''
    assert '</urlset>' in sm
    sm = sm.replace('</urlset>', entry + '</urlset>')
    SITEMAP.write_text(sm, encoding='utf-8')

print('total', total, cnt)
