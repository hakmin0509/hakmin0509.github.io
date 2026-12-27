#!/usr/bin/env python3
"""집안 정리·수납 체크 스튜디오 (Tidy Home Studio) — 앱 모음 허브 카드 추가·DOM 재집계 + sitemap 등록
커밋 직전에 실행해 apps/index.html의 article.app 을 그때그때 다시 세어 칩 숫자·안내 문구·og·meta description을 맞춘다."""
import re, shutil, sys
from pathlib import Path

REPO = Path('/workspace/hakmin0509.github.io-repo')
HUB = REPO / 'apps' / 'index.html'
SITEMAP = REPO / 'sitemap.xml'
ICON = REPO / 'apps' / 'icons' / 'tidy-home-studio.png'
SRC_ICON = Path('/workspace/projects/tidy-home-studio/icons/icon-192.png')
NAME = '집안 정리·수납 체크 스튜디오'

CARD = '''    <article class="app" data-cat="util" data-tidy-home-studio="1">
      <div class="app-head">
        <img class="app-icon" src="icons/tidy-home-studio.png" width="56" height="56" alt="" loading="lazy" decoding="async">
        <div>
          <h2 class="app-name">집안 정리·수납 체크 스튜디오</h2>
          <p class="app-meta">유틸/게임 · v1.0</p>
        </div>
      </div>
      <p class="app-desc">거실·주방·욕실·침실/옷장·베란다/창고·현관 6개 공간 36개 정리·청소 주기 체크리스트(오늘 할 일·밀린 일·완료됨 필터, 공간별 완료율 게이지, 항목 추가·수정·삭제), 5·10·15분 퀵 정리 타이머와 미니 미션 12종, 질문 3개로 폐기·당근 나눔·보관·보류 박스(2주 후 재판정)로 나누는 '버릴까 말까' 3초 판정기, 방 → 수납장 → 물건 수납 위치 장부와 한 글자 실시간 검색, JSON 백업·복원, 논문 3편·오픈소스 3곳 근거 가이드까지.</p>
      <div class="app-actions">
        <a class="btn-go" href="https://hakmin0509.github.io/tidy-home-studio/" aria-label="집안 정리·수납 체크 스튜디오 앱 열기">앱 열기
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </a>
        <a class="btn-more" href="https://hakmin0509.github.io/tidy-home-studio/intro.html" aria-label="집안 정리·수납 체크 스튜디오 소개 보기">소개 보기</a>
      </div>
    </article>
'''

s = HUB.read_text(encoding='utf-8')

# 기존 카드 제거(재실행 대비)
s = re.sub(r'\n?    <article class="app"[^>]*data-tidy-home-studio="1"[^>]*>.*?</article>\n', '\n', s, flags=re.S)

# 카드 삽입: </section>\n</main> 직전
idx = s.index('\n  </section>\n</main>')
s = s[:idx] + '\n' + CARD.rstrip('\n') + '\n' + s[idx:]

# DOM의 article.app 재집계
cards = re.findall(r'<article class="app" data-cat="(\w+)"', s)
total = len(cards)
cnt = {k: cards.count(k) for k in ('health', 'learn', 'util', 'biz')}
assert total == sum(cnt.values()), (total, cnt)
assert s.count('<article class="app"') == total, (s.count('<article class="app"'), total)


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
if NAME not in m.group(2):
    newdesc = m.group(2).rstrip()
    newdesc = newdesc + (', ' + NAME if not newdesc.endswith(',') else ' ' + NAME)
    s = s[:m.start()] + m.group(1) + newdesc + m.group(3) + s[m.end():]

HUB.write_text(s, encoding='utf-8')

# 아이콘
shutil.copy2(SRC_ICON, ICON)

# sitemap
sm = SITEMAP.read_text(encoding='utf-8')
if 'https://hakmin0509.github.io/tidy-home-studio/' not in sm:
    entry = '''  <url>
    <loc>https://hakmin0509.github.io/tidy-home-studio/</loc>
    <lastmod>2026-12-27</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>https://hakmin0509.github.io/tidy-home-studio/intro.html</loc>
    <lastmod>2026-12-27</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.7</priority>
  </url>
'''
    assert '</urlset>' in sm
    sm = sm.replace('</urlset>', entry + '</urlset>')
    SITEMAP.write_text(sm, encoding='utf-8')

# 검증
s2 = HUB.read_text(encoding='utf-8')
chips = re.findall(r'data-filter="(\w+)"[^>]*>[^<]*<span class="n">(\d+)</span>', s2)
print('total', total, cnt)
print('chips', chips)
print('lead', re.search(r'지금까지 만든 \d+개 앱입니다', s2).group(0))
print('og', re.search(r'직접 만든 앱 \d+개를', s2).group(0))
print('card', 'data-tidy-home-studio="1"' in s2, 'sitemap', 'tidy-home-studio/intro.html' in sm)
