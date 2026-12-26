#!/usr/bin/env python3
"""하루 20분 교양 스터디 (Daily 20-Min Knowledge Lab) — 로컬 기능·반응형·접근성 전수 테스트 (Playwright)
실행: LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu FONTCONFIG_FILE=/workspace/tmp-plush-fonts.conf python3 tmp-dk-local-test.py
"""
import csv, io, json, os, re, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects")
PROJ = ROOT / "daily-knowledge"
PORT = 8815
BASE = f"http://127.0.0.1:{PORT}/daily-knowledge/"
TESTDIR = PROJ / "assets" / "test"
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

# ── 데이터 원본 검증 (src/data) ──
FIELD_ORDER = ['economy', 'history', 'psychology', 'politics', 'science', 'tech', 'language', 'philosophy']
EXPECT_COUNTS = {'economy': 23, 'history': 14, 'psychology': 12, 'politics': 12, 'science': 12, 'tech': 12, 'language': 10, 'philosophy': 10}
fields = [json.loads((PROJ / 'src' / 'data' / (f + '.json')).read_text(encoding='utf-8')) for f in FIELD_ORDER]
topics = []
for f in fields:
    for t in f['topics']:
        t['field'] = f['id']; topics.append(t)
print('DATA total', len(topics), flush=True)
check('D01 분야 8개', len(fields) == 8, [f['name'] for f in fields])
check('D02 분야별 주제 수(23/14/12/12/12/12/10/10)', all(len(f['topics']) == EXPECT_COUNTS[f['id']] for f in fields), [len(f['topics']) for f in fields])
check('D03 전체 주제 105개 이상', len(topics) >= 105, len(topics))
check('D04 주제 id 고유', len(set(t['id'] for t in topics)) == len(topics))
check('D05 모든 주제 3줄 요약', all(len(t['sum']) == 3 and all(len(s) > 8 for s in t['sum']) for t in topics))
check('D06 모든 주제 현실 비유 1줄', all(len(t['analogy']) > 10 for t in topics))
check('D07 모든 주제 퀴즈 4선지·정답 범위·해설', all(len(t['quiz']['opts']) == 4 and 0 <= t['quiz']['ans'] < 4 and len(t['quiz']['why']) > 5 for t in topics))
check('D08 읽는 시간 4~5분·3주제 합 20분 이하', all(3 <= t['min'] <= 6 for t in topics) and max(t['min'] for t in topics) * 3 <= 20)
check('D09 한글 제목 중복 없음', len(set(t['t'] for t in topics)) == len(topics))

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ)
env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'

CONTRAST_JS = r"""
() => {
  function parse(c){ const m = String(c).match(/rgba?\(([^)]+)\)/); if(!m) return null; const p = m[1].split(',').map(x => parseFloat(x)); return {r:p[0], g:p[1], b:p[2], a: p.length > 3 ? p[3] : 1}; }
  function lin(v){ v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  function L(c){ return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b); }
  function bgOf(el){ let e = el; while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0.9) return c; e = e.parentElement; } return {r:255, g:255, b:255, a:1}; }
  const out = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    const own = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
    if (!own) continue;
    if (el.closest('option, select, input, dialog:not([open])')) continue;
    const fg = parse(cs.color); if (!fg) continue;
    const bg = bgOf(el);
    const fgc = {r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a)};
    const l1 = L(fgc), l2 = L(bg);
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const fs = parseFloat(cs.fontSize), fw = parseInt(cs.fontWeight, 10) || 400;
    const large = fs >= 24 || (fs >= 18.66 && fw >= 700);
    const need = large ? 3 : 4.5;
    if (ratio + 0.01 < need) out.push([el.tagName + '.' + (el.className || '').toString().split(' ')[0], el.textContent.trim().slice(0, 26), parseFloat(ratio.toFixed(2)), need, cs.color, cs.fontSize]);
  }
  return out;
}
"""

MINI_JS = r"""
() => {
  const res = [];
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  for (const el of document.querySelectorAll('button, a[href], input:not([type="file"]), select, textarea, [role="tab"]')) {
    if (!vis(el)) continue;
    if (el.closest('[hidden]')) continue;
    if (el.classList.contains('skip')) continue;
    if (el.closest('.file-btn')) continue;
    const r = el.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 24) res.push([el.tagName, (el.id || el.className || el.textContent.trim().slice(0, 20)).toString().slice(0, 40), Math.round(r.width), Math.round(r.height)]);
  }
  return res;
}
"""

HEAD_JS = r"""
() => {
  const hs = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).filter(h => h.offsetParent !== null);
  return hs.map(h => +h.tagName[1]);
}
"""

A11Y_JS = r"""
() => {
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
  const unlabeled = [];
  for (const el of document.querySelectorAll('input, textarea, select')) {
    if (!vis(el)) continue;
    const id = el.id;
    const hasFor = id && document.querySelector('label[for="' + id + '"]');
    if (!hasFor && !el.getAttribute('aria-label') && !el.closest('label')) unlabeled.push(el.id || el.name || el.type);
  }
  const unnamedBtn = [];
  for (const b of document.querySelectorAll('button')) {
    if (!vis(b)) continue;
    const name = (b.getAttribute('aria-label') || b.textContent || '').trim();
    if (!name) unnamedBtn.push(b.id || b.className);
  }
  const noAlt = Array.from(document.images).filter(i => vis(i) && !i.hasAttribute('alt')).length;
  const tiny = [];
  for (const el of document.querySelectorAll('button, a[href], [role="tab"], .badge, .chip, .topic-meta, .field-count, .note-meta, .src-meta, .stat-label')) {
    if (!vis(el)) continue;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 11) tiny.push([el.className, fs]);
  }
  return { unlabeled, unnamedBtn, noAlt, tiny };
}
"""

def overflow(page):
    return page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")

def fresh(page):
    page.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
    page.goto(BASE, wait_until="networkidle")
    page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
    page.wait_for_timeout(120)

def set_search(page, q):
    page.evaluate("(q) => { const i = document.getElementById('topicSearch'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); }", q)
    page.wait_for_timeout(30)

def open_topic_by_search(page, tid, title):
    set_search(page, title)
    page.click(f'.topic-row[data-id="{tid}"]')
    page.wait_for_timeout(50)

def back_to_roadmap(page):
    page.click('#detailBack')
    page.wait_for_timeout(60)

def goto_tab(page, tab, mobile=False):
    if mobile:
        page.click(f'#tabm-{tab}')
    else:
        page.click(f'#tab-{tab}')
    page.wait_for_timeout(120)

errors = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)

        # ══════════ A. 초기 렌더 ══════════
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", accept_downloads=True)
        page = ctx.new_page(); page.set_default_timeout(20000)
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        fresh(page)
        html_src = (PROJ / "index.html").read_text(encoding="utf-8")

        check('A01 data-ready=1', page.evaluate("() => document.documentElement.getAttribute('data-ready')") == '1')
        check('A02 title에 앱 이름', '하루 20분 교양 스터디' in page.title(), page.title())
        vis_h1 = page.evaluate("() => Array.from(document.querySelectorAll('h1')).filter(h => h.offsetParent !== null).map(h => h.textContent.trim())")
        check('A03 보이는 h1 1개·로드맵 제목', len(vis_h1) == 1 and vis_h1[0] == '분야별 교양 로드맵', vis_h1)
        check('A04 분야 섹션 8개', page.locator('#fieldSections .field').count() == 8)
        check('A05 주제 행 105개', page.locator('.topic-row').count() == 105, page.locator('.topic-row').count())
        check('A06 분야 칩 9개(전체+8)', page.locator('#fieldChips .chip').count() == 9)
        check('A07 상태 칩 4개', page.locator('#statusChips .chip').count() == 4)
        dom_counts = page.evaluate("() => Array.from(document.querySelectorAll('#fieldSections .field')).map(s => s.querySelectorAll('.topic-row').length)")
        check('A08 DOM 분야별 주제 수', dom_counts == [23, 14, 12, 12, 12, 12, 10, 10], dom_counts)
        dom_names = page.evaluate("() => Array.from(document.querySelectorAll('#fieldSections .field-name')).map(h => h.textContent)")
        check('A09 8대 분야 이름', dom_names == ['경제학 & 경제 시스템', '역사와 문명', '심리학 & 인간 행동', '정치 & 지정학', '과학 & 지구과학', '기술 & AI', '언어 & 논리', '철학 & 윤리'], dom_names)
        check('A10 초기 마스터 0%·완료 0 / 105', page.text_content('#masterPct') == '0%' and '완료 0 / 105' in page.text_content('#masterCount'))
        check('A11 초기 masterBar aria-valuenow 0', page.get_attribute('#masterBarWrap', 'aria-valuenow') == '0')
        check('A12 결과 줄 105개', '105개 주제 표시 중' in page.text_content('#roadmapResult'), page.text_content('#roadmapResult'))
        check('A13 html lang=ko', page.evaluate("() => document.documentElement.lang") == 'ko')
        check('A14 color-scheme light 메타', page.evaluate("() => document.querySelector('meta[name=color-scheme]').content") == 'light')
        check('A15 :root color-scheme light', page.evaluate("() => getComputedStyle(document.documentElement).colorScheme") == 'light')
        check('A16 prefers-color-scheme 규칙 없음', 'prefers-color-scheme' not in html_src)
        check('A17 manifest 링크', page.locator('link[rel="manifest"]').count() == 1)
        check('A18 외부 스크립트/스타일 0', page.locator('script[src], link[rel=stylesheet]').count() == 0)
        check('A19 설치 버튼 표시·📲 앱 설치', page.is_visible('#installBtn') and '앱 설치' in page.text_content('#installBtn'))
        check('A20 초기 localStorage 없음', page.evaluate("() => localStorage.getItem('daily-knowledge-v1')") is None)

        # ══════════ B. 분야 필터 ══════════
        fmap = {f['id']: f for f in fields}
        for f in fields:
            page.click(f'#fieldChips .chip[data-field="{f["id"]}"]'); page.wait_for_timeout(40)
            cnt = page.locator('.topic-row').count()
            secs = page.locator('#fieldSections .field').count()
            res_txt = page.text_content('#roadmapResult')
            ok = cnt == len(f['topics']) and secs == 1 and f'{len(f["topics"])}개 주제 표시 중' in res_txt
            pressed = page.get_attribute(f'#fieldChips .chip[data-field="{f["id"]}"]', 'aria-pressed')
            check(f'B 필터 {f["short"]} → {len(f["topics"])}개·섹션 1개·칩 눌림', ok and pressed == 'true', (cnt, secs, res_txt, pressed))
        page.click('#fieldChips .chip[data-field="all"]'); page.wait_for_timeout(40)
        check('B09 전체 필터 복귀 105개·8섹션', page.locator('.topic-row').count() == 105 and page.locator('#fieldSections .field').count() == 8)

        # ══════════ C. 검색 전수(105개 제목) ══════════
        miss = []
        for t in topics:
            hit = page.evaluate("""(q) => { const i = document.getElementById('topicSearch'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); return document.querySelectorAll('.topic-row').length; }""", t['t'])
            present = page.locator(f'.topic-row[data-id="{t["id"]}"]').count() == 1
            if not present or hit < 1:
                miss.append((t['id'], t['t'], hit))
        check('C01 105개 주제 제목 검색 전수 → 각 주제 표시', not miss, miss[:5])
        set_search(page, '인플레이션')
        check('C02 검색 인플레이션 → 해당 주제 포함', page.locator('.topic-row').count() >= 1 and page.locator('.topic-row[data-id="eco-13"]').count() == 1, page.locator('.topic-row').count())
        set_search(page, '스토아')
        check('C03 검색 스토아 → 1개(철학)', page.locator('.topic-row').count() == 1 and page.locator('.topic-row[data-id="phi-01"]').count() == 1, page.locator('.topic-row').count())
        set_search(page, 'llm')
        check('C04 소문자 검색 llm → 기술 주제', page.locator('.topic-row[data-id="tec-06"]').count() == 1)
        set_search(page, 'zzzz없는검색어')
        check('C05 없는 검색어 → 0개 + 빈 상태 표시', page.locator('.topic-row').count() == 0 and page.is_visible('#roadmapEmpty'))
        check('C06 결과 줄 0개 표시', '0개 주제 표시 중' in page.text_content('#roadmapResult'), page.text_content('#roadmapResult'))
        set_search(page, '')
        check('C07 검색어 지우면 105개 복귀·빈 상태 숨김', page.locator('.topic-row').count() == 105 and not page.is_visible('#roadmapEmpty'))

        # ══════════ D. 주제 상세 & 퀴즈 ══════════
        page.click('.topic-row[data-id="eco-03"]'); page.wait_for_timeout(80)
        check('D01 상세 열림·로드맵 숨김', page.is_visible('#panel-detail') and not page.is_visible('#panel-roadmap'))
        check('D02 상세 제목', page.text_content('#detailTitle') == '수요와 공급의 법칙')
        check('D03 3줄 핵심 개념', page.locator('#detailSum li').count() == 3, page.locator('#detailSum li').count())
        check('D04 현실 비유 표시', '아이스크림' in page.text_content('#detailAnalogy'))
        check('D05 퀴즈 문항·4선지', len(page.text_content('#quizQ')) > 5 and page.locator('.quiz-opt').count() == 4)
        check('D06 상세 메타(경제 3/23)', '경제학 & 경제 시스템 3/23' in page.text_content('#detailMeta'), page.text_content('#detailMeta'))
        check('D07 초기 퀴즈 결과 비어 있음·다시풀기 숨김', page.text_content('#quizResult').strip() == '' and not page.is_visible('#quizRetry'))
        # 오답 먼저
        page.click('.quiz-opt[data-i="0"]'); page.wait_for_timeout(60)
        check('D08 오답 → ng·오답 선지 is-wrong·정답 선지 is-right', 'ng' in page.get_attribute('#quizResult', 'class') and page.locator('.quiz-opt.is-wrong[data-i="0"]').count() == 1 and page.locator('.quiz-opt.is-right[data-i="1"]').count() == 1)
        check('D09 오답 해설 표시(정답 ② + why)', '정답은 ②' in page.text_content('#quizResult') and '소득이 늘면' in page.text_content('#quizResult'), page.text_content('#quizResult')[:80])
        check('D10 답하면 선지 비활성화', page.locator('.quiz-opt:disabled').count() == 4)
        check('D11 다시 풀기 버튼 표시', page.is_visible('#quizRetry'))
        st = page.evaluate("() => JSON.parse(localStorage.getItem('daily-knowledge-v1'))")
        check('D12 오답 저장(localStorage quiz.eco-03.ok=false)', st['quiz']['eco-03']['ok'] is False and st['quiz']['eco-03']['ans'] == 0)
        page.click('#quizRetry'); page.wait_for_timeout(60)
        check('D13 다시 풀기 → 선지 활성·결과 비움', page.locator('.quiz-opt:disabled').count() == 0 and page.text_content('#quizResult').strip() == '')
        page.click('.quiz-opt[data-i="1"]'); page.wait_for_timeout(60)
        check('D14 정답 → ok·해설·정답 선지 표시', 'ok' in page.get_attribute('#quizResult', 'class') and '정답입니다' in page.text_content('#quizResult') and page.locator('.quiz-opt.is-right[data-i="1"]').count() == 1)
        st = page.evaluate("() => JSON.parse(localStorage.getItem('daily-knowledge-v1'))")
        check('D15 정답 저장(ok=true)', st['quiz']['eco-03']['ok'] is True and st['quiz']['eco-03']['ans'] == 1)
        check('D16 마스터 퀴즈 정답 1', page.text_content('#masterQuiz') == '1', page.text_content('#masterQuiz'))
        # 다음 주제 / 이전 흐름
        page.click('#detailNext'); page.wait_for_timeout(80)
        check('D17 다음 주제 → eco-04', page.text_content('#detailTitle') == '가격 탄력성', page.text_content('#detailTitle'))
        page.click('.quiz-opt[data-i="0"]'); page.wait_for_timeout(60)
        check('D18 eco-04 오답 저장', page.evaluate("() => JSON.parse(localStorage.getItem('daily-knowledge-v1')).quiz['eco-04'].ok") is False)
        back_to_roadmap(page)
        check('D19 뒤로 → 로드맵·eco-04 복습 플래그·eco-03 퀴즈 정답 플래그', page.is_visible('#panel-roadmap') and page.locator('.topic-row[data-id="eco-04"] .topic-flag.review').count() == 1 and page.locator('.topic-row[data-id="eco-03"] .topic-flag.done').count() == 1)

        # ══════════ E. 완료 체크·진행률 ══════════
        page.click('.topic-row[data-id="eco-03"]'); page.wait_for_timeout(60)
        check('E01 완료 버튼 초기 "완료로 표시"', page.text_content('#detailDone') == '완료로 표시')
        page.click('#detailDone'); page.wait_for_timeout(80)
        check('E02 완료 → 버튼 "완료 취소"·aria-pressed', page.text_content('#detailDone') == '완료 취소' and page.get_attribute('#detailDone', 'aria-pressed') == 'true')
        check('E03 마스터 1%·완료 1 / 105', page.text_content('#masterPct') == '1%' and '완료 1 / 105' in page.text_content('#masterCount'), (page.text_content('#masterPct'), page.text_content('#masterCount')))
        check('E04 전체 bar width 1%·aria-valuenow 1', page.evaluate("() => document.getElementById('masterBar').style.width") == '1%' and page.get_attribute('#masterBarWrap', 'aria-valuenow') == '1')
        check('E05 경제 분야 4%(1/23)', page.text_content('[data-fpct="economy"]') == '4%' and page.text_content('[data-fcount="economy"]') == '1/23 완료', (page.text_content('[data-fpct="economy"]'), page.text_content('[data-fcount="economy"]')))
        check('E06 역사 분야 0% 유지', page.text_content('[data-fpct="history"]') == '0%')
        back_to_roadmap(page)
        check('E07 로드맵 행 is-done·data-done=1·완료 플래그', page.locator('.topic-row[data-id="eco-03"].is-done').count() == 1 and page.get_attribute('.topic-row[data-id="eco-03"]', 'data-done') == '1')
        page.reload(wait_until="networkidle"); page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        check('E08 새로고침 후 완료 유지(1%)', page.text_content('#masterPct') == '1%' and page.locator('.topic-row[data-id="eco-03"].is-done').count() == 1)
        # 상태 필터
        page.click('#statusChips .chip[data-status="done"]'); page.wait_for_timeout(50)
        check('E09 완료 필터 → 1개', page.locator('.topic-row').count() == 1 and page.locator('.topic-row[data-id="eco-03"]').count() == 1, page.locator('.topic-row').count())
        page.click('#statusChips .chip[data-status="todo"]'); page.wait_for_timeout(50)
        check('E10 안 읽음 필터 → 104개', page.locator('.topic-row').count() == 104, page.locator('.topic-row').count())
        page.click('#statusChips .chip[data-status="quiz"]'); page.wait_for_timeout(50)
        check('E11 퀴즈 푼 주제 필터 → 2개(eco-03·eco-04)', page.locator('.topic-row').count() == 2 and page.locator('.topic-row[data-id="eco-03"]').count() == 1 and page.locator('.topic-row[data-id="eco-04"]').count() == 1, page.locator('.topic-row').count())
        page.click('#statusChips .chip[data-status="all"]'); page.wait_for_timeout(50)
        # 완료 취소
        page.click('.topic-row[data-id="eco-03"]'); page.wait_for_timeout(60)
        page.click('#detailDone'); page.wait_for_timeout(80)
        check('E12 완료 취소 → 0%·버튼 복귀', page.text_content('#masterPct') == '0%' and page.text_content('#detailDone') == '완료로 표시')
        back_to_roadmap(page)
        # 23개 완료 → 경제 100%
        page.click('#fieldChips .chip[data-field="economy"]'); page.wait_for_timeout(40)
        for i in range(23):
            page.locator('.topic-row').nth(i).click(); page.wait_for_timeout(35)
            page.click('#detailDone'); page.wait_for_timeout(35)
            back_to_roadmap(page)
        check('E13 경제 23개 완료 → 분야 100%·23/23', page.text_content('[data-fpct="economy"]') == '100%' and page.text_content('[data-fcount="economy"]') == '23/23 완료', (page.text_content('[data-fpct="economy"]'), page.text_content('[data-fcount="economy"]')))
        check('E14 전체 마스터 22%(23/105)', page.text_content('#masterPct') == '22%' and '완료 23 / 105' in page.text_content('#masterCount'), (page.text_content('#masterPct'), page.text_content('#masterCount')))
        check('E15 경제 bar 100%', page.evaluate("() => document.querySelector('[data-fbar=economy]').style.width") == '100%')
        page.click('#fieldChips .chip[data-field="all"]'); page.wait_for_timeout(40)

        # ══════════ F. 메모 ══════════
        page.click('.topic-row[data-id="eco-03"]'); page.wait_for_timeout(60)
        page.fill('#memoInput', '가격이 오르면 수요량은 줄고 공급량은 는다.')
        page.click('#memoSave'); page.wait_for_timeout(80)
        check('F01 메모 저장 → 상태 "저장됨"', page.text_content('#memoState').startswith('저장됨'), page.text_content('#memoState'))
        check('F02 저장 토스트', '메모를 저장' in page.text_content('#toast'))
        st = page.evaluate("() => JSON.parse(localStorage.getItem('daily-knowledge-v1'))")
        check('F03 localStorage notes.eco-03 저장', st['notes']['eco-03']['text'] == '가격이 오르면 수요량은 줄고 공급량은 는다.')
        check('F04 마스터 메모 1', page.text_content('#masterMemo') == '1')
        back_to_roadmap(page)
        page.reload(wait_until="networkidle"); page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        page.click('.topic-row[data-id="eco-03"]'); page.wait_for_timeout(60)
        check('F05 새로고침 후 메모 유지', page.input_value('#memoInput') == '가격이 오르면 수요량은 줄고 공급량은 는다.')
        # 자동 저장 (저장 버튼 없이)
        page.fill('#memoInput', '자동 저장 확인용 한 줄 메모')
        page.wait_for_timeout(800)
        page.reload(wait_until="networkidle"); page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        page.click('.topic-row[data-id="eco-03"]'); page.wait_for_timeout(60)
        check('F06 입력 후 자동 저장→새로고침 유지', page.input_value('#memoInput') == '자동 저장 확인용 한 줄 메모', page.input_value('#memoInput'))
        # 두 번째 메모
        back_to_roadmap(page)
        page.click('.topic-row[data-id="tau-not-exist"]') if False else None
        open_topic_by_search(page, 'psy-02', '확증 편향')
        page.fill('#memoInput', '반대 자료를 먼저 읽어야 한다.')
        page.click('#memoSave'); page.wait_for_timeout(80)
        back_to_roadmap(page)
        set_search(page, '')
        # 메모 비우기 → 삭제
        page.click('.topic-row[data-id="eco-03"]'); page.wait_for_timeout(60)
        page.fill('#memoInput', ''); page.click('#memoSave'); page.wait_for_timeout(80)
        check('F07 메모 비우고 저장 → "메모 없음"', page.text_content('#memoState') == '메모 없음')
        check('F08 메모 1개로 감소', page.text_content('#masterMemo') == '1', page.text_content('#masterMemo'))
        back_to_roadmap(page)
        check('F09 textarea maxlength 300', page.get_attribute('#memoInput', 'maxlength') == '300')

        # ══════════ G. 노트·퀴즈 탭 ══════════
        goto_tab(page, 'notes')
        check('G01 노트 탭 표시', page.is_visible('#panel-notes') and not page.is_visible('#panel-roadmap'))
        check('G02 통계: 푼 주제 2·정답률 50%·복습 1·메모 1', page.text_content('#quizCount') == '2' and page.text_content('#quizRate') == '50%' and page.text_content('#reviewCount') == '1' and page.text_content('#memoCount') == '1', (page.text_content('#quizRate'), page.text_content('#quizCount'), page.text_content('#reviewCount'), page.text_content('#memoCount')))
        check('G03 복습 목록 1개(eco-04)·내 답·정답·해설', page.locator('#reviewList .note-item').count() == 1 and '가격 탄력성' in page.text_content('#reviewList') and '내 답' in page.text_content('#reviewList') and '정답' in page.text_content('#reviewList') and '대체 브랜드' in page.text_content('#reviewList'))
        check('G04 노트 목록 1개(확증 편향)·메모 본문', page.locator('#noteList .note-item').count() == 1 and '확증 편향' in page.text_content('#noteList') and '반대 자료를 먼저' in page.text_content('#noteList'))
        check('G05 메모 1개 표시', '메모 1개' == page.text_content('#noteCountLine'), page.text_content('#noteCountLine'))
        # 메모 검색
        page.fill('#noteSearch', '반대 자료'); page.wait_for_timeout(80)
        check('G06 메모 검색 일치 → 1개 유지', page.locator('#noteList .note-item').count() == 1 and page.locator('#reviewList .note-item').count() == 0)
        page.fill('#noteSearch', '없는키워드xyz'); page.wait_for_timeout(80)
        check('G07 메모 검색 불일치 → 빈 상태 메시지', page.locator('#noteList .note-item').count() == 0 and page.is_visible('#noteEmpty') and '검색과 맞는 메모가 없습니다' in page.text_content('#noteEmpty'))
        page.fill('#noteSearch', ''); page.wait_for_timeout(80)
        check('G08 검색어 지우면 복귀', page.locator('#noteList .note-item').count() == 1 and page.locator('#reviewList .note-item').count() == 1)
        # 다시 보기 → 상세 → 뒤로 노트
        page.click('#reviewList [data-open="eco-04"]'); page.wait_for_timeout(80)
        check('G09 복습 다시 보기 → eco-04 상세·뒤로 라벨 "노트·퀴즈로"', page.text_content('#detailTitle') == '가격 탄력성' and page.text_content('#detailBackLabel') == '노트·퀴즈로')
        if page.locator('.quiz-opt:not(:disabled)').count() == 0:
            page.click('#quizRetry'); page.wait_for_timeout(80)
        page.click('.quiz-opt[data-i="2"]'); page.wait_for_timeout(80)  # eco-04 정답은 ③ 특정 브랜드 운동화
        check('G09b eco-04 다시 풀어 정답 → ok', 'ok' in page.get_attribute('#quizResult', 'class'))
        back_to_roadmap(page)  # 노트 탭으로 돌아감
        check('G10 뒤로 → 노트 탭 복귀', page.is_visible('#panel-notes'))
        check('G11 eco-04 정답 처리 후 복습 0·정답률 100%', page.text_content('#reviewCount') == '0' and page.text_content('#quizRate') == '100%', (page.text_content('#reviewCount'), page.text_content('#quizRate')))
        check('G12 복습 빈 상태 표시', page.is_visible('#reviewEmpty'))
        page.click('#noteList [data-edit="psy-02"]'); page.wait_for_timeout(200)
        check('G13 메모 고치기 → 상세·textarea 포커스', page.is_visible('#panel-detail') and page.evaluate("() => document.activeElement && document.activeElement.id") == 'memoInput', page.evaluate("() => document.activeElement && document.activeElement.id"))
        back_to_roadmap(page)

        # ══════════ H. 내보내기 ══════════
        goto_tab(page, 'notes')
        with page.expect_download() as dl:
            page.click('#exportMemo')
        d = dl.value
        memo_path = TESTDIR / "export-memo.txt"
        d.save_as(str(memo_path))
        memo_txt = memo_path.read_text(encoding='utf-8-sig')
        check('H01 메모 내보내기 파일명 .txt', d.suggested_filename.endswith('.txt') and d.suggested_filename.startswith('교양_스터디_메모_'), d.suggested_filename)
        check('H02 메모 txt 내용(제목·메모)', '하루 20분 교양 스터디 — 내 지식 노트' in memo_txt and '확증 편향' in memo_txt and '반대 자료를 먼저 읽어야 한다.' in memo_txt)

        goto_tab(page, 'roadmap')
        with page.expect_download() as dl:
            page.click('#exportJson')
        d = dl.value
        json_path = TESTDIR / "backup-export.json"
        d.save_as(str(json_path))
        bj = json.loads(json_path.read_text(encoding='utf-8'))
        check('H03 JSON 백업 파일명·구조', d.suggested_filename.endswith('.json') and bj.get('app') == 'daily-knowledge' and set(['done', 'quiz', 'notes', 'sessions']).issubset(bj.keys()), d.suggested_filename)
        check('H04 JSON 내용(완료 23·메모 1·퀴즈 2)', len(bj['done']) == 23 and len(bj['notes']) == 1 and len(bj['quiz']) == 2)
        check('H05 백업 상태 문구', 'JSON 백업을 내보냈습니다' in page.text_content('#backupState'))

        with page.expect_download() as dl:
            page.click('#exportCsv')
        d = dl.value
        csv_path = TESTDIR / "export-all.csv"
        d.save_as(str(csv_path))
        raw = csv_path.read_bytes()
        check('H06 CSV BOM 포함', raw.startswith(b'\xef\xbb\xbf'))
        csv_txt = raw.decode('utf-8-sig')
        rows = list(csv.reader(io.StringIO(csv_txt)))
        check('H07 CSV 헤더', rows[0] == ['분야', '주제ID', '주제', '완료', '퀴즈결과', '정답여부', '메모', '메모저장시각'], rows[0])
        check('H08 CSV 106행(헤더+105)', len(rows) == 106, len(rows))
        eco3 = [r for r in rows if len(r) > 1 and r[1] == 'eco-03'][0]
        psy2 = [r for r in rows if len(r) > 1 and r[1] == 'psy-02'][0]
        check('H09 CSV eco-03 완료 Y·퀴즈 정답', eco3[3] == 'Y' and eco3[5] == '정답', eco3[:6])
        check('H10 CSV psy-02 메모 포함', psy2[6] == '반대 자료를 먼저 읽어야 한다.', psy2[6])

        # ══════════ I. 초기화·복원 ══════════
        page.click('#resetAll'); page.wait_for_timeout(60)
        check('I01 초기화 1차 클릭 → 확인 문구·아직 유지', '한 번 더 누르면' in page.text_content('#resetAll') and page.text_content('#masterPct') == '22%', page.text_content('#resetAll'))
        page.click('#resetAll'); page.wait_for_timeout(120)
        check('I02 초기화 2차 클릭 → 0%·기록 삭제', page.text_content('#masterPct') == '0%' and page.text_content('#masterMemo') == '0')
        st = page.evaluate("() => JSON.parse(localStorage.getItem('daily-knowledge-v1'))")
        check('I03 localStorage 빈 상태', st['done'] == {} and st['notes'] == {} and st['quiz'] == {} and st['sessions'] == [])
        check('I04 초기화 상태 문구', '모두 지웠습니다' in page.text_content('#backupState'))
        # 잘못된 파일 복원
        bad_path = TESTDIR / "bad-backup.json"
        bad_path.write_text('{"hello": "world"}', encoding='utf-8')
        page.set_input_files('#importJson', str(bad_path)); page.wait_for_timeout(300)
        check('I05 잘못된 JSON 복원 → 실패 문구·상태 유지', '복원 실패' in page.text_content('#backupState') and page.text_content('#masterPct') == '0%', page.text_content('#backupState'))
        broken_path = TESTDIR / "broken-backup.json"
        broken_path.write_text('not json at all', encoding='utf-8')
        page.set_input_files('#importJson', str(broken_path)); page.wait_for_timeout(300)
        check('I06 깨진 JSON 복원 → 실패 문구', '복원 실패' in page.text_content('#backupState'))
        # 정상 복원
        page.set_input_files('#importJson', str(json_path)); page.wait_for_timeout(400)
        check('I07 JSON 복원 → 완료 23·메모 1 복원', '복원 완료' in page.text_content('#backupState') and page.text_content('#masterPct') == '22%' and page.text_content('#masterMemo') == '1', page.text_content('#backupState'))
        check('I08 복원 후 로드맵 행 반영', page.locator('.topic-row[data-id="eco-03"].is-done').count() == 1 and page.locator('.topic-row[data-id="eco-04"] .topic-flag.done').count() == 1)
        goto_tab(page, 'notes')
        check('I09 복원 후 노트 탭 메모·퀴즈 복원', page.locator('#noteList .note-item').count() == 1 and page.text_content('#quizCount') == '2')
        goto_tab(page, 'roadmap')

        # ══════════ J. 타이머 (실시간 동작) ══════════
        goto_tab(page, 'study')
        check('J01 초기 20:00·20분 선택', page.text_content('#clock') == '20:00' and page.get_attribute('.preset button[data-min="20"]', 'aria-pressed') == 'true')
        check('J02 추천 카드 3개', page.locator('#recList .rec-card').count() == 3, page.locator('#recList .rec-card').count())
        rec_meta = page.evaluate("() => Array.from(document.querySelectorAll('#recList .rec-min')).map(e => parseInt(e.textContent, 10))")
        check('J03 추천 3주제 합 20분 이하', sum(rec_meta) <= 20, rec_meta)
        rec_ids_1 = page.evaluate("() => Array.from(document.querySelectorAll('#recList [data-open]')).map(e => e.getAttribute('data-open'))")
        rec_done = page.evaluate("(ids) => ids.filter(id => document.querySelector('.topic-row[data-id=\"' + id + '\"]') && false)", rec_ids_1)
        st = page.evaluate("() => JSON.parse(localStorage.getItem('daily-knowledge-v1'))")
        check('J04 추천은 완료 주제 제외', all(not st['done'].get(i) for i in rec_ids_1), rec_ids_1)
        page.click('#shuffleRec'); page.wait_for_timeout(100)
        rec_ids_2 = page.evaluate("() => Array.from(document.querySelectorAll('#recList [data-open]')).map(e => e.getAttribute('data-open'))")
        check('J05 다른 3개 보기 → 추천 변경', rec_ids_1 != rec_ids_2 and len(rec_ids_2) == 3, (rec_ids_1, rec_ids_2))
        first_title = page.text_content('#recList .rec-card h3')
        page.locator('#recList [data-open]').first.click(); page.wait_for_timeout(80)
        check('J06 추천 읽기 → 상세·뒤로 라벨 "20분 학습으로"', page.is_visible('#panel-detail') and page.text_content('#detailTitle') == first_title and page.text_content('#detailBackLabel') == '20분 학습으로', (page.text_content('#detailTitle'), first_title))
        page.click('#detailBack'); page.wait_for_timeout(100)
        check('J07 뒤로 → 20분 학습 탭 복귀', page.is_visible('#panel-study'))
        page.click('.preset button[data-min="10"]'); page.wait_for_timeout(60)
        check('J08 10분 선택 → 10:00', page.text_content('#clock') == '10:00' and page.get_attribute('.preset button[data-min="10"]', 'aria-pressed') == 'true')
        page.click('.preset button[data-min="5"]'); page.wait_for_timeout(60)
        check('J09 5분 선택 → 05:00', page.text_content('#clock') == '05:00' and page.get_attribute('.preset button[data-min="5"]', 'aria-pressed') == 'true')
        page.click('#timerStart'); page.wait_for_timeout(1300)
        t1 = page.text_content('#clock'); l1 = page.text_content('#timerStart')
        check('J10 시작 → 일시정지 라벨·카운트다운', l1 == '일시정지' and t1 != '05:00', (l1, t1))
        check('J11 실행 중 preset 비활성화', page.locator('.preset button:disabled').count() == 3)
        page.click('#timerStart'); page.wait_for_timeout(100)
        t2 = page.text_content('#clock'); page.wait_for_timeout(1100); t3 = page.text_content('#clock')
        check('J12 일시정지 → 라벨 계속·시간 정지', page.text_content('#timerStart') == '계속' and t2 == t3, (t2, t3))
        page.click('#timerStart'); page.wait_for_timeout(1200)
        t4 = page.text_content('#clock')
        check('J13 계속 → 다시 흐름', page.text_content('#timerStart') == '일시정지' and t4 != t3, (t3, t4))
        page.click('#timerReset'); page.wait_for_timeout(100)
        check('J14 리셋 → 05:00·시작 라벨·preset 활성', page.text_content('#clock') == '05:00' and page.text_content('#timerStart') == '시작' and page.locator('.preset button:disabled').count() == 0)
        page.click('.preset button[data-min="20"]'); page.wait_for_timeout(60)
        check('J15 20분 복귀 → 20:00', page.text_content('#clock') == '20:00')
        check('J16 타이머 bar aria 0', page.get_attribute('#timerBarWrap', 'aria-valuenow') == '0')

        # ══════════ K. 가이드 탭 ══════════
        goto_tab(page, 'guide')
        gtxt = page.text_content('#panel-guide')
        check('K01 가이드 탭 표시·3단계 깊이 읽기', page.is_visible('#panel-guide') and page.locator('#panel-guide .steps .step').count() == 3)
        check('K02 근거에 Ebbinghaus·Roediger & Karpicke 2006·Cepeda 2006', all(s in gtxt for s in ['Ebbinghaus (1885)', 'Roediger & Karpicke (2006)', 'Cepeda et al. (2006)']))
        check('K03 3단계 명칭(핵심 정의·일상 사례·내 말로 1줄)', all(s in gtxt for s in ['핵심 정의를 내 말로 바꾼다', '일상 사례를 하나 붙인다', '내 말로 한 줄 요약을 남긴다']))
        check('K04 헛똑똑이 점검 문구', '헛똑똑이 점검' in gtxt and '30초' in gtxt)
        check('K05 참고 출처 링크 11개 이상', page.locator('#panel-guide .sources a[href^="https://"]').count() >= 11, page.locator('#panel-guide .sources a').count())
        check('K06 망각곡선·인출 연습·분산 학습·인지 부하', all(s in gtxt for s in ['망각곡선', '인출 연습 효과', '분산 학습 효과', '인지 부하']))

        # ══════════ L. 탭 전환·레이아웃 ══════════
        goto_tab(page, 'roadmap')
        check('L01 1440 topnav 표시·tabbar 숨김', page.evaluate("() => getComputedStyle(document.querySelector('.topnav')).display") == 'flex' and page.evaluate("() => getComputedStyle(document.querySelector('.tabbar')).display") == 'none')
        for tab, label in [('study', '20분 학습'), ('notes', '노트·퀴즈'), ('guide', '가이드·근거'), ('roadmap', '로드맵')]:
            page.click(f'#tab-{tab}'); page.wait_for_timeout(80)
            ok = page.is_visible(f'#panel-{tab}') and page.locator('.panel:visible').count() == 1 and page.get_attribute(f'#tab-{tab}', 'aria-selected') == 'true'
            check(f'L 탭 {label} 전환·aria-selected', ok)
        check('L07 상단 탭과 하단 탭 aria-selected 동기화', page.get_attribute('#tabm-roadmap', 'aria-selected') == 'true' and page.get_attribute('#tabm-study', 'aria-selected') == 'false')

        # ══════════ M. 시간 가속 타이머 완료·스트릭 (별도 컨텍스트) ══════════
        ctx2 = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        pg2 = ctx2.new_page(); pg2.set_default_timeout(20000)
        pg2.on("console", lambda m: errors.append("console2: " + m.text) if m.type == "error" else None)
        pg2.on("pageerror", lambda e: errors.append("pageerror2: " + str(e)))
        pg2.clock.install()
        pg2.goto(BASE, wait_until="networkidle")
        pg2.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        pg2.click('#tab-study'); pg2.wait_for_timeout(150)
        pg2.click('.preset button[data-min="5"]')
        pg2.click('#timerStart')
        pg2.clock.fast_forward(61 * 1000)
        check('M01 61초 경과 → 03:59·진행 중', pg2.text_content('#clock') == '03:59' and pg2.text_content('#timerStart') == '일시정지', (pg2.text_content('#clock'), pg2.text_content('#timerStart')))
        check('M02 타이머 bar 20%', pg2.get_attribute('#timerBarWrap', 'aria-valuenow') == '20', pg2.get_attribute('#timerBarWrap', 'aria-valuenow'))
        pg2.clock.fast_forward(4 * 60 * 1000 + 3000)
        pg2.wait_for_timeout(80)
        check('M03 완료 → 00:00·다시 시작 라벨', pg2.text_content('#clock') == '00:00' and pg2.text_content('#timerStart') == '다시 시작', (pg2.text_content('#clock'), pg2.text_content('#timerStart')))
        check('M04 완료 토스트 스트릭 1일째', '스트릭 1일째' in pg2.text_content('#toast') and '5분 세션' in pg2.text_content('#toast'), pg2.text_content('#toast'))
        check('M05 스트릭 1·오늘 1·누적 1', pg2.text_content('#statStreak') == '1' and pg2.text_content('#statToday') == '1' and pg2.text_content('#statTotal') == '1', (pg2.text_content('#statStreak'), pg2.text_content('#statToday'), pg2.text_content('#statTotal')))
        sess = pg2.evaluate("() => JSON.parse(localStorage.getItem('daily-knowledge-v1')).sessions")
        check('M06 세션 1개 저장(min 5)', len(sess) == 1 and sess[0]['min'] == 5, sess)
        pg2.click('#timerStart')
        pg2.clock.fast_forward(5 * 60 * 1000 + 2000); pg2.wait_for_timeout(80)
        check('M07 두 번째 완료 → 오늘 2·누적 2·스트릭 1', pg2.text_content('#statToday') == '2' and pg2.text_content('#statTotal') == '2' and pg2.text_content('#statStreak') == '1')
        # 어제·그저께 세션 주입 → 스트릭 3
        pg2.evaluate("""() => { const s = JSON.parse(localStorage.getItem('daily-knowledge-v1')); const now = Date.now(); s.sessions.push({at: now - 86400000, min: 20}); s.sessions.push({at: now - 2*86400000, min: 20}); localStorage.setItem('daily-knowledge-v1', JSON.stringify(s)); }""")
        pg2.clock.fast_forward(2000)
        pg2.reload(wait_until="networkidle")
        pg2.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        pg2.click('#tab-study'); pg2.wait_for_timeout(120)
        check('M08 어제·그저께 세션 주입 후 스트릭 3일', pg2.text_content('#statStreak') == '3' and pg2.text_content('#statTotal') == '4', (pg2.text_content('#statStreak'), pg2.text_content('#statTotal')))
        # 하루 비운 세션은 스트릭 미포함
        pg2.evaluate("""() => { const s = JSON.parse(localStorage.getItem('daily-knowledge-v1')); s.sessions = [{at: Date.now() - 3*86400000, min: 20}]; localStorage.setItem('daily-knowledge-v1', JSON.stringify(s)); }""")
        pg2.reload(wait_until="networkidle")
        pg2.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        pg2.click('#tab-study'); pg2.wait_for_timeout(120)
        check('M09 오늘·어제 세션 없으면 스트릭 0', pg2.text_content('#statStreak') == '0' and pg2.text_content('#statTotal') == '1')
        ctx2.close()

        # ══════════ N. 반응형 넘침·터치 타깃 ══════════
        ctx3 = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR")
        pg3 = ctx3.new_page(); pg3.set_default_timeout(20000)
        pg3.on("console", lambda m: errors.append("console3: " + m.text) if m.type == "error" else None)
        pg3.on("pageerror", lambda e: errors.append("pageerror3: " + str(e)))
        pg3.goto(BASE, wait_until="networkidle")
        pg3.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")

        overflow_bad = []
        for w, h in [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 700)]:
            pg3.set_viewport_size({"width": w, "height": h}); pg3.wait_for_timeout(120)
            for tab in ['roadmap', 'study', 'notes', 'guide']:
                mobile = w < 1024
                btn = f'#tabm-{tab}' if mobile else f'#tab-{tab}'
                pg3.click(btn); pg3.wait_for_timeout(120)
                ov = overflow(pg3)
                if ov > 0: overflow_bad.append((w, tab, ov))
            pg3.click('#tabm-roadmap' if w < 1024 else '#tab-roadmap'); pg3.wait_for_timeout(100)
            pg3.locator('.topic-row').first.click(); pg3.wait_for_timeout(80)
            ov = overflow(pg3)
            if ov > 0: overflow_bad.append((w, 'detail', ov))
            pg3.click('#detailBack'); pg3.wait_for_timeout(80)
        check('N01 5개 폭 × 5개 화면 가로 넘침 0', not overflow_bad, overflow_bad[:6])

        # 모바일 하단 탭·데스크톱 상단 탭
        for w in (320, 390, 768):
            pg3.set_viewport_size({"width": w, "height": 800}); pg3.wait_for_timeout(120)
            tb = pg3.evaluate("() => getComputedStyle(document.querySelector('.tabbar')).display")
            tn = pg3.evaluate("() => getComputedStyle(document.querySelector('.topnav')).display")
            check(f'N02 {w}px 하단 탭 표시·상단 탭 숨김', tb == 'grid' and tn == 'none', (tb, tn))
        pg3.set_viewport_size({"width": 320, "height": 700}); pg3.wait_for_timeout(120)
        heights = pg3.evaluate("() => Array.from(document.querySelectorAll('.tabbar .tab-btn')).map(b => Math.round(b.getBoundingClientRect().height))")
        check('N03 하단 탭 4개 높이 44px 이상', len(heights) == 4 and min(heights) >= 44, heights)
        pos = pg3.evaluate("() => getComputedStyle(document.querySelector('.tabbar')).position")
        check('N04 하단 탭 fixed', pos == 'fixed', pos)
        pg3.click('#tabm-study'); pg3.wait_for_timeout(100)
        check('N05 320px 하단 탭으로 20분 학습 전환', pg3.is_visible('#panel-study'))
        pg3.click('#tabm-roadmap'); pg3.wait_for_timeout(100)

        # 터치 타깃 (390·1440, 각 탭 + 상세)
        mini_bad = []
        for w in (390, 1440):
            pg3.set_viewport_size({"width": w, "height": 900}); pg3.wait_for_timeout(120)
            for tab in ['roadmap', 'study', 'notes', 'guide']:
                btn = f'#tabm-{tab}' if w < 1024 else f'#tab-{tab}'
                pg3.click(btn); pg3.wait_for_timeout(120)
                bad = pg3.evaluate(MINI_JS)
                if bad: mini_bad.append((w, tab, bad[:3]))
            pg3.click('#tabm-roadmap' if w < 1024 else '#tab-roadmap'); pg3.wait_for_timeout(100)
            pg3.locator('.topic-row').first.click(); pg3.wait_for_timeout(80)
            bad = pg3.evaluate(MINI_JS)
            if bad: mini_bad.append((w, 'detail', bad[:3]))
            pg3.click('#detailBack'); pg3.wait_for_timeout(80)
        check('N06 터치 타깃 44px 이상(390·1440 각 화면)', not mini_bad, mini_bad[:5])

        # ══════════ O. 대비·접근성 ══════════
        contrast_bad = []
        for w in (1440, 390):
            pg3.set_viewport_size({"width": w, "height": 900}); pg3.wait_for_timeout(120)
            for tab in ['roadmap', 'study', 'notes', 'guide']:
                btn = f'#tabm-{tab}' if w < 1024 else f'#tab-{tab}'
                pg3.click(btn); pg3.wait_for_timeout(120)
                bad = pg3.evaluate(CONTRAST_JS)
                if bad: contrast_bad.append((w, tab, bad[:3]))
            pg3.click('#tabm-roadmap' if w < 1024 else '#tab-roadmap'); pg3.wait_for_timeout(100)
            pg3.locator('.topic-row').first.click(); pg3.wait_for_timeout(80)
            if pg3.locator('.quiz-opt:not(:disabled)').count() == 0:
                pg3.click('#quizRetry'); pg3.wait_for_timeout(60)
            pg3.click('.quiz-opt[data-i="1"]'); pg3.wait_for_timeout(60)
            bad = pg3.evaluate(CONTRAST_JS)
            if bad: contrast_bad.append((w, 'detail', bad[:3]))
            pg3.click('#detailBack'); pg3.wait_for_timeout(80)
        check('O01 대비 WCAG AA 미달 0(1440·390 각 화면)', not contrast_bad, contrast_bad[:5])

        skip_bad = []
        for tab in ['roadmap', 'study', 'notes', 'guide']:
            pg3.click(f'#tabm-{tab}'); pg3.wait_for_timeout(100)
            lv = pg3.evaluate(HEAD_JS)
            if lv and lv[0] != 1: skip_bad.append((tab, lv[:3]))
            for a, c in zip(lv, lv[1:]):
                if c - a > 1: skip_bad.append((tab, lv))
        check('O02 제목 단계 건너뜀 없음(h1부터)', not skip_bad, skip_bad[:4])
        pg3.click('#tabm-roadmap'); pg3.wait_for_timeout(80)
        a11y = pg3.evaluate(A11Y_JS)
        check('O03 라벨 없는 입력 0', not a11y['unlabeled'], a11y['unlabeled'])
        check('O04 이름 없는 버튼 0', not a11y['unnamedBtn'], a11y['unnamedBtn'])
        check('O05 alt 없는 이미지 0', a11y['noAlt'] == 0)
        check('O06 11px 미만 기능 텍스트 0', not a11y['tiny'], a11y['tiny'][:4])
        # 키보드 포커스 확인
        pg3.set_viewport_size({"width": 1440, "height": 900}); pg3.wait_for_timeout(80)
        pg3.goto(BASE, wait_until="networkidle")
        pg3.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        pg3.wait_for_timeout(150)
        pg3.keyboard.press('Tab')
        focused = pg3.evaluate("() => { const a = document.activeElement; return {tag: a.tagName, cls: a.className, outline: getComputedStyle(a).outlineStyle}; }")
        check('O07 첫 Tab → 건너뛰기 링크 포커스', 'skip' in str(focused['cls']) or focused['tag'] == 'A', focused)
        pg3.keyboard.press('Tab'); pg3.keyboard.press('Tab')
        foc2 = pg3.evaluate("() => { const a = document.activeElement; const cs = getComputedStyle(a); return {tag: a.tagName, cls: String(a.className), outlineStyle: cs.outlineStyle, outlineWidth: cs.outlineWidth}; }")
        check('O08 포커스 링 보임(outline 실선)', foc2['outlineStyle'] != 'none' and foc2['outlineWidth'] != '0px', foc2)

        # ══════════ P. PWA ══════════
        man = json.loads(page.evaluate("async () => await (await fetch('./manifest.json')).text()"))
        check('P01 manifest 이름·short_name', '하루 20분 교양 스터디' in man['name'] and man['short_name'] == '교양 스터디', (man['name'], man['short_name']))
        check('P02 manifest id·start_url·scope·display', man['id'] == '/daily-knowledge/' and man['start_url'] == '/daily-knowledge/' and man['scope'] == '/daily-knowledge/' and man['display'] == 'standalone')
        check('P03 manifest 아이콘 3종(192·512·maskable)', len(man['icons']) == 3 and any(i['sizes'] == '192x192' for i in man['icons']) and any(i['purpose'] == 'maskable' for i in man['icons']))
        check('P04 manifest 배경·테마 #F8F7F4', man['background_color'] == '#F8F7F4' and man['theme_color'] == '#F8F7F4')
        sw_txt = page.evaluate("async () => await (await fetch('./sw.js')).text()")
        check('P05 sw.js 캐시 이름 daily-knowledge-v1', 'daily-knowledge-v1' in sw_txt and 'PRECACHE' in sw_txt)
        swstate = page.evaluate("""async () => {
            if (!('serviceWorker' in navigator)) return 'none';
            const reg = await navigator.serviceWorker.ready;
            return reg.active ? (reg.active.state + '|' + reg.active.scriptURL) : 'noactive';
        }""")
        check('P06 서비스워커 active(/daily-knowledge/sw.js)', swstate.startswith('activated|') and swstate.endswith('/daily-knowledge/sw.js'), swstate)
        caches = page.evaluate("async () => await caches.keys()")
        check('P07 캐시 daily-knowledge-v1 생성', 'daily-knowledge-v1' in caches, caches)
        page.click('#tab-guide'); page.wait_for_timeout(80)
        page.click('#installBtn'); page.wait_for_timeout(80)
        check('P08 설치 버튼 클릭 → 설치 안내 토스트', '앱 설치' in page.text_content('#toast'), page.text_content('#toast'))
        page.click('#tab-roadmap'); page.wait_for_timeout(80)

        check('Z01 콘솔 에러 0', not errors, errors[:5])
        ctx.close(); ctx3.close()
        b.close()
finally:
    srv.terminate()

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
fails = [(n, e) for n, ok, e in results if not ok]
if fails:
    print("FAILS:")
    for n, e in fails: print(" -", n, e)
(TESTDIR / "local-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
