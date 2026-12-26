#!/usr/bin/env python3
"""하루 20분 교양 스터디 — PC용 단독 HTML(/workspace/downloads/하루_20분_교양_스터디.html) file:// 테스트"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

HTML = Path("/workspace/downloads/하루_20분_교양_스터디.html")
TESTDIR = Path("/workspace/projects/daily-knowledge/assets/test")
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

src = HTML.read_text(encoding="utf-8")
check('T01 단독 HTML 존재·크기', HTML.exists() and HTML.stat().st_size > 150000, HTML.stat().st_size)
check('T02 manifest 링크 제거', 'rel="manifest"' not in src)
check('T03 serviceWorker.register 제거', 'serviceWorker.register' not in src and "'serviceWorker' in navigator" not in src)
check('T04 standalone-file 메타', '<meta name="standalone-file" content="1">' in src)
check('T05 apple-touch-icon data URI', 'rel="apple-touch-icon" href="data:image/png;base64,' in src)
check('T06 favicon data SVG', 'rel="icon" href="data:image/svg+xml,' in src)
check('T07 ./icons/·manifest.json 참조 0', './icons/' not in src and './manifest.json' not in src)
check('T08 소개 링크는 라이브 주소', 'href="https://hakmin0509.github.io/daily-knowledge/intro.html"' in src)
check('T09 외부 스크립트/스타일 0', src.count('<script src') == 0 and 'rel="stylesheet"' not in src)
check('T10 데이터 105주제 포함', src.count('"id":"eco-01"') == 1 and src.count('"min":') >= 100)

env = dict(os.environ); env['FONTCONFIG_FILE'] = '/workspace/tmp-plush-fonts.conf'
errors = []; reqs = []
try:
    with sync_playwright() as p:
        b = p.chromium.launch(env=env)
        ctx = b.new_context(viewport={"width": 1440, "height": 900}, locale="ko-KR", accept_downloads=True)
        page = ctx.new_page(); page.set_default_timeout(20000)
        page.on("console", lambda m: errors.append("console: " + m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append("pageerror: " + str(e)))
        page.on("request", lambda r: reqs.append(r.url))
        page.goto(HTML.as_uri(), wait_until="load")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        page.wait_for_timeout(200)

        check('U01 file:// 로드·data-ready', page.evaluate("() => document.documentElement.getAttribute('data-ready')") == '1')
        check('U02 제목', '하루 20분 교양 스터디' in page.title())
        check('U03 8분야·105주제', page.locator('#fieldSections .field').count() == 8 and page.locator('.topic-row').count() == 105)
        check('U04 마스터 0%·타이머 20:00', page.text_content('#masterPct') == '0%' and page.text_content('#clock') == '20:00')
        check('U05 설치 버튼(안내 토스트)', page.is_visible('#installBtn'))
        page.click('#installBtn'); page.wait_for_timeout(80)
        check('U06 설치 버튼 클릭 → 안내 토스트', '앱 설치' in page.text_content('#toast'))

        # 검색·필터
        page.fill('#topicSearch', '스토아'); page.wait_for_timeout(80)
        check('U07 검색 스토아 → 1개', page.locator('.topic-row').count() == 1 and page.locator('.topic-row[data-id="phi-01"]').count() == 1)
        page.fill('#topicSearch', ''); page.wait_for_timeout(80)
        page.click('#fieldChips .chip[data-field="tech"]'); page.wait_for_timeout(60)
        check('U08 기술 필터 → 12개', page.locator('.topic-row').count() == 12)
        page.click('#fieldChips .chip[data-field="all"]'); page.wait_for_timeout(60)

        # 상세·퀴즈·완료·메모
        page.click('.topic-row[data-id="eco-03"]'); page.wait_for_timeout(80)
        check('U09 상세 열림·3줄·4선지', page.is_visible('#panel-detail') and page.locator('#detailSum li').count() == 3 and page.locator('.quiz-opt').count() == 4)
        page.click('.quiz-opt[data-i="1"]'); page.wait_for_timeout(80)
        check('U10 정답 → 결과 ok', 'ok' in page.get_attribute('#quizResult', 'class') and '정답입니다' in page.text_content('#quizResult'))
        page.fill('#memoInput', '단독 HTML에서 남긴 메모'); page.click('#memoSave'); page.wait_for_timeout(80)
        check('U11 메모 저장', page.text_content('#memoState').startswith('저장됨'))
        page.click('#detailDone'); page.wait_for_timeout(80)
        check('U12 완료 → 1%', page.text_content('#masterPct') == '1%')
        page.click('#detailBack'); page.wait_for_timeout(80)

        # 새로고침(재로드) 유지
        page.reload(wait_until="load")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        check('U13 file:// 다시 열어도 완료 1%·행 is-done', page.text_content('#masterPct') == '1%' and page.locator('.topic-row[data-id="eco-03"].is-done').count() == 1)
        page.click('#tab-notes'); page.wait_for_timeout(100)
        check('U14 메모 유지·노트 목록 1개', page.locator('#noteList .note-item').count() == 1 and '단독 HTML에서 남긴 메모' in page.text_content('#noteList'))

        # 탭·타이머
        page.click('#tab-study'); page.wait_for_timeout(100)
        check('U15 20분 학습 탭·추천 3개', page.is_visible('#panel-study') and page.locator('#recList .rec-card').count() == 3)
        page.click('.preset button[data-min="5"]'); page.wait_for_timeout(60)
        page.click('#timerStart'); page.wait_for_timeout(1300)
        check('U16 타이머 시작 → 05:00에서 줄어듦', page.text_content('#clock') != '05:00' and page.text_content('#timerStart') == '일시정지', page.text_content('#clock'))
        page.click('#timerReset'); page.wait_for_timeout(80)
        check('U17 리셋 → 05:00', page.text_content('#clock') == '05:00')
        page.click('#tab-guide'); page.wait_for_timeout(100)
        check('U18 가이드 탭 근거·출처', page.is_visible('#panel-guide') and page.locator('#panel-guide .sources li').count() >= 11)

        # 내보내기 (blob 다운로드)
        page.click('#tab-roadmap'); page.wait_for_timeout(100)
        dl_ok = False
        try:
            with page.expect_download(timeout=8000) as dl:
                page.click('#exportJson')
            d = dl.value; out = TESTDIR / "standalone-backup.json"; d.save_as(str(out))
            bj = json.loads(out.read_text(encoding='utf-8'))
            dl_ok = bj.get('app') == 'daily-knowledge' and 'eco-03' in bj.get('done', {}) and len(bj.get('notes', {})) == 1
        except Exception as e:
            dl_ok = False
        check('U19 단독 HTML에서 JSON 백업 다운로드', dl_ok)

        # file:// 외 요청 없음
        ext_reqs = [u for u in reqs if not u.startswith('file://')]
        check('U20 네트워크 요청 0(file://만)', not ext_reqs, ext_reqs[:3])

        # 390 반응형
        page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(150)
        ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        check('U21 390px 가로 넘침 0', ov == 0, ov)
        check('U22 390px 하단 탭 보임·상단 탭 숨김', page.evaluate("() => getComputedStyle(document.querySelector('.tabbar')).display") == 'grid' and page.evaluate("() => getComputedStyle(document.querySelector('.topnav')).display") == 'none')
        check('U23 콘솔 에러 0', not errors, errors[:3])
        ctx.close(); b.close()
finally:
    pass

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
(TESTDIR / "standalone-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
