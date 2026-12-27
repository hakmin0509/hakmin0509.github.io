#!/usr/bin/env python3
"""앱 허브(apps/index.html)의 세계 주유소 기름값 랩 카드를 v2.0(한국 전국 최저가 + 세계 111개국)으로 갱신 + sitemap lastmod"""
import re
from pathlib import Path

REPO = Path('/workspace/hakmin0509.github.io-repo')
HUB = REPO / 'apps/index.html'
SITEMAP = REPO / 'sitemap.xml'

NEW_META = '유틸/게임 · v2.0'
NEW_DESC = ('한국 전국 최저가 주유소 찾기(내 위치 주변 실시간 검색·7개 권역 56곳·휘발유·경유·고급휘발유·LPG·알뜰·셀프·세차·24시 필터·'
            '최저가순/거리순·왕복 유류비 대비 절약액·카카오맵·네이버지도·구글맵·즐겨찾기·가격 제보)에 오피넷 API 키(선택)까지. '
            '세계 111개국 휘발유·경유 가격 순위와 환율 변환, 유류세·보조금 시뮬레이터, 내 차 풀탱크 비교, 주유 장부(JSON 백업), '
            '제휴 카드 1곳·AdSense 배너 슬롯 1곳(광고·수익 설정)을 더했습니다.')

html = HUB.read_text(encoding='utf-8')
m = re.search(r'<article class="app" data-cat="util" data-world-fuel-lab="1">.*?</article>', html, flags=re.S)
assert m, 'world-fuel-lab card not found'
card = m.group(0)
new_card = re.sub(r'<p class="app-meta">[^<]*</p>', '<p class="app-meta">' + NEW_META + '</p>', card, count=1)
new_card = re.sub(r'<p class="app-desc">.*?</p>', '<p class="app-desc">' + NEW_DESC + '</p>', new_card, count=1, flags=re.S)
assert new_card != card
html = html[:m.start()] + new_card + html[m.end():]
HUB.write_text(html, encoding='utf-8')

sm = SITEMAP.read_text(encoding='utf-8')
for path in ('https://hakmin0509.github.io/world-fuel-lab/', 'https://hakmin0509.github.io/world-fuel-lab/intro.html'):
    sm, n = re.subn(r'(<loc>' + re.escape(path) + r'</loc>\s*<lastmod>)[^<]*(</lastmod>)', r'\g<1>2026-12-27\g<2>', sm)
    assert n == 1, (path, n)
SITEMAP.write_text(sm, encoding='utf-8')

print('hub card updated:')
print(' ', NEW_META)
print(' ', NEW_DESC[:80] + '...')
print('sitemap world-fuel-lab lastmod → 2026-12-27')
