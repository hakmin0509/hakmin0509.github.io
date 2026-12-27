#!/usr/bin/env python3
"""집안 정리·수납 체크 스튜디오 — PC용 단독 HTML(file://) 테스트 (Playwright)"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

PROJ = Path("/workspace/projects/tidy-home-studio")
TESTDIR = PROJ / "assets" / "test"
SA = Path("/workspace/downloads/집안_정리_수납_체크_스튜디오.html")
URL = SA.as_uri()

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

def state(page):
    return page.evaluate("() => window.TidyHomeStudio.getState()")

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
        page.goto(URL, wait_until="load")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        page.wait_for_timeout(300)
        check("F01 file:// 로드·data-ready·제목", page.url.startswith("file://") and "집안 정리·수납 체크 스튜디오" in page.title())
        check("F02 외부·파일 추가 요청 0 (자기 문서 하나만)", len(reqs) == 1 and reqs[0].startswith("file://"), reqs[:3])
        sw_n = page.evaluate("async () => { try { const r = await navigator.serviceWorker.getRegistrations(); return r.length; } catch (e) { return -1; } }")
        check("F03 서비스워커 미등록(file:// 에선 미지원·-1 이거나 0건)", sw_n in (0, -1) and "serviceWorker" not in SA.read_text(encoding="utf-8"), sw_n)
        check("F04 manifest 링크 없음·apple-touch-icon data URI", page.evaluate("() => !document.querySelector('link[rel=manifest]') && (document.querySelector('link[rel=apple-touch-icon]') || {}).href?.startsWith('data:image/png;base64,')"))
        check("F05 설치 버튼은 있음(안내 토스트)", page.locator("#installBtn").count() == 1)
        page.evaluate("() => { try { localStorage.clear(); } catch (e) {} }")
        page.reload(wait_until="load")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'")
        page.wait_for_timeout(200)
        s0 = state(page)
        check("F06 기본 데이터 36개·위치 7개", len(s0["items"]) == 36 and len(s0["places"]) == 7, (len(s0["items"]), len(s0["places"])))
        page.screenshot(path=str(TESTDIR / "standalone-1440.png"))
        # 체크 → 게이지
        page.locator("#checkList .check-item").first.locator(".check-toggle").click(); page.wait_for_timeout(200)
        s1 = state(page)
        check("F07 항목 체크 → 완료 1·거실 17%", s1["counts"]["done"] == 1 and [g for g in s1["gauge"] if g["zone"] == "living"][0]["pct"] == 17)
        # 필터
        page.click('#filterRow [data-filter="done"]'); page.wait_for_timeout(120)
        check("F08 '완료됨' 필터 1행", page.locator("#checkList .check-item").count() == 1)
        page.click('#filterRow [data-filter="all"]'); page.wait_for_timeout(100)
        # 추가·수정·삭제
        page.fill("#addName", "베란다 화분 정리"); page.select_option("#addZone", "balcony"); page.select_option("#addCycle", "7"); page.click("#addSubmit"); page.wait_for_timeout(150)
        check("F09 항목 추가 37개", len(state(page)["items"]) == 37 and len([i for i in state(page)["items"] if i["name"] == "베란다 화분 정리"]) == 1)
        row = page.locator('#checkList .check-item', has_text="베란다 화분 정리").first
        row.locator('button[data-act="edit"]').click(); page.wait_for_timeout(120)
        page.fill("#editName", "베란다 화분·화분받침 정리"); page.click('#editForm button[type="submit"]'); page.wait_for_timeout(150)
        check("F10 항목 수정", any(i["name"] == "베란다 화분·화분받침 정리" for i in state(page)["items"]))
        row = page.locator('#checkList .check-item', has_text="베란다 화분·화분받침 정리").first
        row.locator('button[data-act="delete"]').click(); page.wait_for_timeout(120)
        page.click("#confirmOk"); page.wait_for_timeout(150)
        check("F11 항목 삭제 → 36개", len(state(page)["items"]) == 36)
        # 타이머
        page.click("#tab-declutter"); page.wait_for_timeout(150)
        page.click('.time-preset[data-min="15"]'); page.wait_for_timeout(120)
        check("F12 15분 프리셋 15:00", page.locator("#timerDisplay").inner_text() == "15:00")
        page.click("#timerStart"); page.wait_for_timeout(1200)
        disp = page.locator("#timerDisplay").inner_text()
        check("F13 타이머 시작 → 카운트다운", disp < "15:00" and state(page)["timer"]["running"], disp)
        page.click("#timerStart"); page.wait_for_timeout(150)
        d1 = page.locator("#timerDisplay").inner_text(); page.wait_for_timeout(700); d2 = page.locator("#timerDisplay").inner_text()
        check("F14 일시정지 → 정지", d1 == d2 and not state(page)["timer"]["running"])
        page.click("#timerFinish"); page.wait_for_timeout(200)
        check("F15 완료 → 오늘 1회", state(page)["storage"]["todayRounds"] == 1)
        # 판정기
        page.fill("#judgeName", "안 입는 코트")
        page.click('.q-btn[data-q="0"][data-v="yes"]'); page.click('.q-btn[data-q="1"][data-v="no"]'); page.click('.q-btn[data-q="2"][data-v="no"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(200)
        check("F16 판정 '보관'", state(page)["reviews"][0]["verdict"] == "keep" and page.locator("#verdictResult").inner_text() == "보관")
        page.click("#verdictAgain"); page.fill("#judgeName", "여분 텀블러")
        page.click('.q-btn[data-q="0"][data-v="no"]'); page.click('.q-btn[data-q="1"][data-v="yes"]'); page.click('.q-btn[data-q="2"][data-v="no"]')
        page.click("#judgeSubmit"); page.wait_for_timeout(200)
        check("F17 판정 '당근 나눔'·비운 1개", state(page)["reviews"][0]["verdict"] == "share" and state(page)["storage"]["emptied"] == 1)
        # 수납 찾기
        page.click("#tab-storage"); page.wait_for_timeout(150)
        page.fill("#storageSearch", "여권"); page.wait_for_timeout(150)
        check("F18 수납 검색 '여권' 1건·하이라이트", page.locator("#placeList .place-item").count() == 1 and page.locator("#placeList mark").first.inner_text() == "여권")
        page.click("#searchClear"); page.wait_for_timeout(120)
        page.fill("#placeRoom", "베란다"); page.fill("#placeSpot", "세탁기 위"); page.fill("#placeItem", "세탁망·섬유유연제"); page.fill("#placeMemo", "빨래, 세탁"); page.click('#placeForm button[type="submit"]'); page.wait_for_timeout(150)
        check("F19 수납 위치 추가 8개", len(state(page)["places"]) == 8 and len([x for x in state(page)["places"] if x["item"] == "세탁망·섬유유연제"]) == 1)
        # 내보내기 → 복원
        page.click("#tab-check"); page.wait_for_timeout(120)
        with page.expect_download() as dl_info:
            page.locator("#panel-check .js-export").click()
        bp = TESTDIR / "standalone-backup.json"; dl_info.value.save_as(str(bp))
        bj = json.loads(bp.read_text(encoding="utf-8"))
        check("F20 JSON 내보내기(앱·항목 36·위치 8·판정 2·세션 1)", bj.get("app") == "tidy-home-studio" and len(bj["items"]) == 36 and len(bj["places"]) == 8 and len(bj["reviews"]) == 2 and len(bj["sessions"]) == 1)
        page.fill("#addName", "복원 전 추가 항목"); page.click("#addSubmit"); page.wait_for_timeout(120)
        page.set_input_files("#importFile", str(bp)); page.wait_for_timeout(500)
        check("F21 백업 복원 → 36개로 되돌림", len(state(page)["items"]) == 36 and "복원 완료" in page.locator("#backupNote").inner_text())
        # 새로고침 유지 (file:// localStorage)
        page.reload(wait_until="load"); page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'"); page.wait_for_timeout(200)
        s2 = state(page)
        check("F22 새로고침 후 체크·위치·판정·세션 유지", s2["counts"]["done"] == 1 and len(s2["places"]) == 8 and len(s2["reviews"]) == 2 and s2["storage"]["totalRounds"] == 1, (s2["counts"]["done"], len(s2["places"]), len(s2["reviews"])))
        # 해상도 넘침
        ov = []
        for w, h in [(1440, 900), (768, 1024), (390, 844), (320, 640)]:
            page.set_viewport_size({"width": w, "height": h}); page.wait_for_timeout(200)
            for tab in ("check", "declutter", "storage", "guide"):
                page.evaluate("(t) => { const vis = Array.from(document.querySelectorAll('[role=tab][data-tab=\"' + t + '\"]')).filter(x => x.offsetParent !== null); if (vis.length) vis[0].click(); }", tab)
                page.wait_for_timeout(100)
                sw_ = page.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)")
                if sw_ > w: ov.append((w, tab, sw_))
        check("F23 단독 HTML 4개 해상도×4탭 넘침 0", not ov, ov)
        page.set_viewport_size({"width": 390, "height": 844}); page.wait_for_timeout(200)
        page.screenshot(path=str(TESTDIR / "standalone-390.png"))
        ctx.close(); b.close()
finally:
    pass

real = [e for e in errors if "favicon" not in e]
check("F24 콘솔 에러·페이지 예외 0", len(real) == 0, real[:4])
passed = sum(1 for r in results if r[1])
print("\n==== %d / %d PASS ====" % (passed, len(results)))
if passed != len(results):
    for n, ok, ex in results:
        if not ok: print(" -", n, ex)
sys.exit(0 if passed == len(results) else 1)
