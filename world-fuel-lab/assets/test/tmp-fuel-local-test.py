#!/usr/bin/env python3
"""세계 주유소 기름값 랩 — 로컬 기능·반응형 전수 테스트 (Playwright)
실행: LD_LIBRARY_PATH=/workspace/tmp-libs/root/usr/lib/x86_64-linux-gnu:/workspace/tmp-libs/root/lib/x86_64-linux-gnu FONTCONFIG_FILE=/workspace/tmp-veranda-fonts.conf python3 tmp-fuel-local-test.py
"""
import csv, io, json, os, subprocess, sys, time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path("/workspace/projects")
PORT = 8803
BASE = f"http://127.0.0.1:{PORT}/world-fuel-lab/"
TESTDIR = Path("/workspace/projects/world-fuel-lab/assets/test")
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

# 테스트 픽스처
(TESTDIR / "bad-backup.json").write_text("{ this is not json ", encoding="utf-8")
(TESTDIR / "bad-shape.json").write_text(json.dumps({"hello": "world"}), encoding="utf-8")
good_restore = {
    "app": "world-fuel-lab", "version": 1,
    "records": [
        {"id": "r1", "date": "2026-12-03", "station": "S-OIL 당동", "liters": 35, "price": 1650, "km": 420},
        {"id": "r2", "date": "2026-12-12", "station": "현대오일뱅크", "liters": 25, "price": 1700, "km": 0},
        {"id": "r3", "date": "2026-11-08", "station": "알뜰주유소", "liters": 20, "price": 1600, "km": 250},
    ],
}
(TESTDIR / "good-restore.json").write_text(json.dumps(good_restore, ensure_ascii=False), encoding="utf-8")

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "--bind", "127.0.0.1"],
                       cwd=str(ROOT), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1.0)
env = dict(os.environ); env["FONTCONFIG_FILE"] = "/workspace/tmp-veranda-fonts.conf"

def overflow(page):
    return page.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")

def set_range(page, sel, val):
    page.evaluate("([s, v]) => { const el = document.querySelector(s); el.value = v; el.dispatchEvent(new Event('input', {bubbles:true})); }", [sel, str(val)])
    page.wait_for_timeout(80)

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(env=env)
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
        page = ctx.new_page()
        console_errors, page_errors, external_reqs = [], [], []
        page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: page_errors.append(str(e)))
        page.on("request", lambda r: external_reqs.append(r.url) if r.url.startswith("http") and f"127.0.0.1:{PORT}" not in r.url else None)

        page.goto(BASE, wait_until="networkidle")
        page.wait_for_selector('html[data-ready="1"]')
        page.wait_for_timeout(300)

        # ── A. 로드·기본 ──────────────────────
        check("A1 title", "세계 주유소 기름값 랩" in page.title())
        check("A2 h1 하나", page.locator("h1").count() == 1)
        check("A3 카드 111장", page.locator("#countryList .country-card").count() == 111)
        check("A4 data-ready", page.evaluate("document.documentElement.getAttribute('data-ready')") == "1")
        check("A5 manifest 링크", page.locator('link[rel="manifest"]').get_attribute("href") == "./manifest.json")
        check("A6 color-scheme light", page.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(245, 247, 250)")
        check("A7 data 개수 111", page.evaluate("COUNTRIES.length") == 111, page.evaluate("COUNTRIES.length"))
        check("A8 외부 요청 0", len(external_reqs) == 0, external_reqs[:3])

        # ── B. 요약 팩트 ──────────────────────
        facts = page.locator("#factsGas").inner_text()
        check("B1 세계 평균 $1.45", "$1.45" in facts)
        check("B2 최고가 홍콩 $4.43", "$4.43" in facts and "홍콩" in facts)
        check("B3 최저가 리비아 $0.023", "$0.023" in facts and "리비아" in facts)
        check("B4 193배", "193배" in facts)

        # ── C. 기본 정렬(높은 순) ─────────────
        names = page.eval_on_selector_all("#countryList .cc-name", "els => els.map(e => e.textContent.trim())")
        check("C1 기본 정렬 첫 5개", names[:5] == ["홍콩", "말라위", "노르웨이", "싱가포르", "이스라엘"], names[:5])
        check("C2 기본 정렬 마지막 5개", names[-5:] == ["쿠웨이트", "앙골라", "베네수엘라", "이란", "리비아"], names[-5:])
        usd = page.eval_on_selector_all("#countryList .cc-usd", "els => els.map(e => e.textContent.trim())")
        check("C3 가격 내림차순", all(float(usd[i].replace("$", "")) >= float(usd[i+1].replace("$", "")) for i in range(len(usd)-1)))
        kr_txt = page.locator('.country-card[data-iso="KR"]').inner_text()
        check("C4 한국 $1.26 · ₩1,764/L", "$1.26" in kr_txt and "₩1,764/L" in kr_txt, kr_txt.replace("\n", " | ")[:120])
        check("C5 최고가 1위 배지", page.locator('.country-card[data-iso="HK"] .cc-badge.high').count() == 1)
        check("C6 최저가 배지", page.locator('.country-card[data-iso="LY"] .cc-badge.low').count() == 1)
        check("C7 결과 수", "111개국 모두 표시" in page.locator("#resultCount").inner_text())

        # ── D. 정렬 변경 ─────────────────────
        page.select_option("#sortSelect", "price-asc"); page.wait_for_timeout(100)
        first = page.locator("#countryList .cc-name").first.inner_text()
        check("D1 낮은 순 첫 = 리비아", first == "리비아", first)
        page.select_option("#sortSelect", "avg-desc"); page.wait_for_timeout(100)
        check("D2 세계 평균 대비 높은 순 첫 = 홍콩", page.locator("#countryList .cc-name").first.inner_text() == "홍콩")
        page.select_option("#sortSelect", "avg-asc"); page.wait_for_timeout(100)
        check("D3 세계 평균 대비 낮은 순 첫 = 리비아", page.locator("#countryList .cc-name").first.inner_text() == "리비아")
        page.select_option("#sortSelect", "name-asc"); page.wait_for_timeout(100)
        page.select_option("#sortSelect", "price-desc"); page.wait_for_timeout(100)

        # ── E. 대륙 필터 ─────────────────────
        exp_regions = page.evaluate("() => REGIONS.map(r => ({id: r.id, n: COUNTRIES.filter(c => c.region === r.id).length}))")
        for r in exp_regions:
            page.click(f'#regionChips .chip[data-region="{r["id"]}"]'); page.wait_for_timeout(90)
            n = page.locator("#countryList .country-card").count()
            check(f"E 대륙 {r['id']} {r['n']}개", n == r["n"], f"{n} vs {r['n']}")
            pressed = page.locator(f'#regionChips .chip[data-region="{r["id"]}"]').get_attribute("aria-pressed")
            check(f"E 대륙 {r['id']} aria-pressed", pressed == "true")
        page.click('#regionChips .chip[data-region="asia"]'); page.wait_for_timeout(90)
        check("E 아시아 1위 홍콩", page.locator("#countryList .cc-name").first.inner_text() == "홍콩")
        page.click('#regionChips .chip[data-region="all"]'); page.wait_for_timeout(90)
        check("E 전체 복귀 111", page.locator("#countryList .country-card").count() == 111)

        # ── F. 가격 구간 필터 ─────────────────
        exp_bands = page.evaluate("""() => {
          const band = p => p < 0.5 ? 'ultra' : p < 1.0 ? 'low' : p < 2.0 ? 'mid' : 'high';
          const out = {};
          ['ultra','low','mid','high'].forEach(b => out[b] = COUNTRIES.filter(c => band(c.gas) === b).length);
          return out;
        }""")
        for b, n_exp in exp_bands.items():
            page.click(f'#bandChips .chip[data-band="{b}"]'); page.wait_for_timeout(90)
            n = page.locator("#countryList .country-card").count()
            check(f"F 구간 {b} {n_exp}개", n == n_exp, f"{n} vs {n_exp}")
        page.click('#bandChips .chip[data-band="ultra"]'); page.wait_for_timeout(90)
        ultra_prices = page.eval_on_selector_all("#countryList .cc-usd", "els => els.map(e => parseFloat(e.textContent.replace('$','')))")
        check("F 초저가 전부 $0.5 미만", all(v < 0.5 for v in ultra_prices), ultra_prices)
        page.click('#bandChips .chip[data-band="high"]'); page.wait_for_timeout(90)
        high_prices = page.eval_on_selector_all("#countryList .cc-usd", "els => els.map(e => parseFloat(e.textContent.replace('$','')))")
        check("F 고가 전부 $2.0 이상", all(v >= 2.0 for v in high_prices))
        page.click('#bandChips .chip[data-band="all"]'); page.wait_for_timeout(90)

        # ── G. 검색 ─────────────────────────
        page.fill("#searchInput", "한국"); page.wait_for_timeout(120)
        check("G1 검색 한국 = 1개", page.locator("#countryList .country-card").count() == 1)
        check("G2 검색 한국 = 한국 카드", page.locator("#countryList .cc-name").first.inner_text() == "한국")
        check("G3 검색어 지우기 버튼 보임", page.locator("#searchClear").is_visible())
        page.fill("#searchInput", "Japan"); page.wait_for_timeout(120)
        check("G4 검색 Japan = 일본", page.locator("#countryList .cc-name").first.inner_text() == "일본")
        page.fill("#searchInput", "아시아"); page.wait_for_timeout(120)
        check("G5 대륙명 검색 = 27개", page.locator("#countryList .country-card").count() == 27)
        page.fill("#searchInput", "zzzz"); page.wait_for_timeout(120)
        check("G6 결과 0 + 빈 상태", page.locator("#emptyState").is_visible() and page.locator("#countryList .country-card").count() == 0)
        check("G7 결과 수 0 표시", "0개국" in page.locator("#resultCount").inner_text())
        page.click("#btnResetFilters"); page.wait_for_timeout(120)
        check("G8 필터 초기화 = 111", page.locator("#countryList .country-card").count() == 111 and page.locator("#searchInput").input_value() == "")
        page.fill("#searchInput", "홍콩"); page.wait_for_timeout(100)
        page.click("#searchClear"); page.wait_for_timeout(100)
        check("G9 검색 지우기 버튼", page.locator("#countryList .country-card").count() == 111 and page.locator("#searchInput").input_value() == "")

        # ── H. 복합 필터 ──────────────────────
        page.click('#regionChips .chip[data-region="europe"]'); page.wait_for_timeout(80)
        page.click('#bandChips .chip[data-band="high"]'); page.wait_for_timeout(80)
        exp_combo = page.evaluate("() => COUNTRIES.filter(c => c.region === 'europe' && c.gas >= 2.0).length")
        check("H 유럽+고가 복합", page.locator("#countryList .country-card").count() == exp_combo, f"{page.locator('#countryList .country-card').count()} vs {exp_combo}")
        page.click('#regionChips .chip[data-region="all"]'); page.click('#bandChips .chip[data-band="all"]'); page.wait_for_timeout(100)
        check("H2 필터 해제 111", page.locator("#countryList .country-card").count() == 111)

        # ── I. 목록표 보기 ────────────────────
        page.click("#viewTableBtn"); page.wait_for_timeout(120)
        check("I1 목록표 보임", page.locator("#countryTableWrap").is_visible() and not page.locator("#countryList").is_visible())
        rows = page.locator("#countryTableBody tr").count()
        check("I2 목록표 111행", rows == 111, rows)
        check("I3 목록표 첫 행 홍콩", "홍콩" in page.locator("#countryTableBody tr").first.inner_text())
        check("I4 목록표 열 6개", page.locator("#countryTable thead th").count() == 6)
        page.click("#viewTableBtn"); page.wait_for_timeout(100)
        page.click("#viewCardBtn"); page.wait_for_timeout(100)
        check("I5 카드 보기 복귀", page.locator("#countryList").is_visible() and not page.locator("#countryTableWrap").is_visible())

        # ── J. 환율 ───────────────────────────
        page.fill("#fxInput", "1500"); page.wait_for_timeout(150)
        kr_txt = page.locator('.country-card[data-iso="KR"]').inner_text()
        check("J1 환율 1500 → 한국 ₩1,890/L", "₩1,890/L" in kr_txt, kr_txt.replace("\n", " | ")[:100])
        check("J2 슬라이더 동기화", page.eval_on_selector("#fxRange", "e => e.value") == "1500")
        facts = page.locator("#factsGas").inner_text()
        check("J3 팩트 홍콩 원화 갱신 ₩6,648", "₩6,648" in facts, facts.replace("\n", " ")[:120])
        set_range(page, "#fxRange", 1300); page.wait_for_timeout(120)
        kr_txt = page.locator('.country-card[data-iso="KR"]').inner_text()
        check("J4 슬라이더 1300 → 한국 ₩1,638/L", "₩1,638/L" in kr_txt)
        check("J5 입력칸 동기화 1300", page.eval_on_selector("#fxInput", "e => e.value") == "1300")
        page.click("#tab-mycar"); page.wait_for_timeout(150)
        check("J6 계산기 환율 동기화", page.eval_on_selector("#calcFx", "e => e.value") == "1300")
        kr_total = page.locator('#compareList .cmp-row[data-iso="KR"] .cmp-total').inner_text()
        check("J7 1300 기준 한국 50L ₩81,900", "₩81,900" in kr_total, kr_total)
        page.fill("#calcFx", "1400"); page.wait_for_timeout(150)
        check("J8 계산기에서 환율 변경 → 랭킹 동기화", page.eval_on_selector("#fxInput", "e => e.value") == "1400")
        kr_total = page.locator('#compareList .cmp-row[data-iso="KR"] .cmp-total').inner_text()
        check("J9 1400 기준 한국 50L ₩88,200", "₩88,200" in kr_total, kr_total)
        page.click("#tab-ranking"); page.wait_for_timeout(150)

        # ── K. 경유 전환 ──────────────────────
        page.click("#fuelDieselBtn"); page.wait_for_timeout(150)
        check("K1 경유 110개국(이라크 제외)", page.locator("#countryList .country-card").count() == 110, page.locator("#countryList .country-card").count())
        names_d = page.eval_on_selector_all("#countryList .cc-name", "els => els.map(e => e.textContent.trim())")
        check("K2 경유 1위 홍콩", names_d[0] == "홍콩")
        check("K3 경유 최저 베네수엘라", names_d[-1] == "베네수엘라", names_d[-1])
        facts_d = page.locator("#factsGas").inner_text()
        check("K4 경유 평균 $1.53", "$1.53" in facts_d)
        kr_d = page.locator('.country-card[data-iso="KR"]').inner_text()
        check("K5 한국 경유 $1.39 · ₩1,940/L", "$1.39" in kr_d and "₩1,940/L" in kr_d, kr_d.replace("\n", " | ")[:100])
        page.click("#tab-mycar"); page.wait_for_timeout(120)
        check("K6 계산기 경유 반영(홍콩 4.68)", "$4.68" in page.locator('#compareList .cmp-row[data-iso="HK"]').inner_text())
        page.click("#tab-ranking"); page.wait_for_timeout(100)
        page.click("#fuelGasBtn"); page.wait_for_timeout(150)
        check("K7 휘발유 복귀 111", page.locator("#countryList .country-card").count() == 111)

        # ── L. CSV ────────────────────────────
        with page.expect_download() as dl:
            page.click("#btnCsv")
        d = dl.value
        csv_path = TESTDIR / "export-all.csv"
        d.save_as(str(csv_path))
        raw = csv_path.read_bytes()
        check("L1 CSV 파일명", "세계_주유소_기름값_휘발유_2026-12-21" in d.suggested_filename, d.suggested_filename)
        check("L2 CSV BOM", raw[:3] == b"\xef\xbb\xbf")
        text = raw.decode("utf-8-sig")
        parsed = list(csv.reader(io.StringIO(text)))
        check("L3 CSV 112행(헤더+111)", len(parsed) == 112, len(parsed))
        check("L4 CSV 헤더", parsed[0][0] == "순위" and "가격(USD/L)" in parsed[0] and "가격(KRW/L)" in parsed[0], parsed[0])
        check("L5 CSV 첫 행 홍콩 4.432", parsed[1][1] == "홍콩" and parsed[1][6] == "4.432" and parsed[1][7] == "6205", parsed[1])
        kr_row = [r for r in parsed if r[1] == "한국"][0]
        check("L6 CSV 한국 1.26/1764", kr_row[6] == "1.26" and kr_row[7] == "1764", kr_row)
        page.click('#regionChips .chip[data-region="oceania"]'); page.wait_for_timeout(100)
        with page.expect_download() as dl2:
            page.click("#btnCsv")
        p2 = TESTDIR / "export-oceania.csv"; dl2.value.save_as(str(p2))
        parsed2 = list(csv.reader(io.StringIO(p2.read_bytes().decode("utf-8-sig"))))
        check("L7 필터 CSV = 헤더+3행", len(parsed2) == 4 and parsed2[1][1] == "뉴질랜드" and {r[1] for r in parsed2[1:]} == {"뉴질랜드", "피지", "호주"}, parsed2[1:])
        page.click('#regionChips .chip[data-region="all"]'); page.wait_for_timeout(100)
        check("L8 오세아니아 해제 111", page.locator("#countryList .country-card").count() == 111)

        # ── M. 내 차 주유비 계산기 ────────────
        page.click("#tab-mycar"); page.wait_for_timeout(150)
        check("M1 계산기 탭 보임", page.locator("#panel-mycar").is_visible() and not page.locator("#panel-ranking").is_visible())
        check("M2 계산 기준 문구", "탱크 50L 기준" in page.locator("#calcNote").inner_text() and "2026-12-21" in page.locator("#calcNote").inner_text())
        cmps = page.eval_on_selector_all("#compareList .cmp-row", "els => els.map(e => e.getAttribute('data-iso'))")
        check("M3 비교 5개국 순서", cmps == ["KR", "HK", "US", "SA", "LY"], cmps)
        totals = page.eval_on_selector_all("#compareList .cmp-total", "els => els.map(e => e.textContent.trim())")
        check("M4 한국 50L ₩88,200", totals[0] == "50L ₩88,200", totals[0])
        check("M5 홍콩 50L ₩310,240", totals[1] == "50L ₩310,240", totals[1])
        check("M6 미국 50L ₩70,700", totals[2] == "50L ₩70,700", totals[2])
        check("M7 사우디 50L ₩43,330", totals[3] == "50L ₩43,330", totals[3])
        check("M8 리비아 50L ₩1,610", totals[4] == "50L ₩1,610", totals[4])
        hk_row = page.locator('#compareList .cmp-row[data-iso="HK"]').inner_text()
        check("M9 홍콩 3.5배 문구", "3.5배" in hk_row and "+₩222,040" in hk_row, hk_row.replace("\n", " | ")[:140])
        ly_row = page.locator('#compareList .cmp-row[data-iso="LY"]').inner_text()
        check("M10 리비아 1/55 문구", "1/55" in ly_row and "−₩86,590" in ly_row, ly_row.replace("\n", " | ")[:140])
        check("M11 오피넷 링크", "opinet.co.kr/searRgSelect.do" in page.locator('#panel-mycar a[href*="opinet"]').get_attribute("href") and page.locator('#panel-mycar a[href*="opinet"]').get_attribute("target") == "_blank")
        page.fill("#tankInput", "60"); page.wait_for_timeout(150)
        totals = page.eval_on_selector_all("#compareList .cmp-total", "els => els.map(e => e.textContent.trim())")
        check("M12 60L 한국 ₩105,840", totals[0] == "60L ₩105,840", totals[0])
        check("M13 60L 기준 문구", "탱크 60L 기준" in page.locator("#calcNote").inner_text())
        page.click('.quick .chip[data-tank="70"]'); page.wait_for_timeout(150)
        totals = page.eval_on_selector_all("#compareList .cmp-total", "els => els.map(e => e.textContent.trim())")
        check("M14 70L 퀵버튼 한국 ₩123,480", totals[0] == "70L ₩123,480", totals[0])
        check("M15 퀵버튼 aria-pressed", page.locator('.quick .chip[data-tank="70"]').get_attribute("aria-pressed") == "true")
        check("M16 tankInput = 70", page.eval_on_selector("#tankInput", "e => e.value") == "70")
        page.fill("#calcFx", "1500"); page.wait_for_timeout(150)
        totals = page.eval_on_selector_all("#compareList .cmp-total", "els => els.map(e => e.textContent.trim())")
        check("M17 환율 1500·70L 한국 ₩132,300", totals[0] == "70L ₩132,300", totals[0])
        page.fill("#calcFx", "1400"); page.fill("#tankInput", "50"); page.wait_for_timeout(150)

        # ── N. 주유 장부 ──────────────────────
        check("N0 빈 상태", page.locator("#logEmpty").is_visible() and not page.locator("#logSummary").is_visible())
        page.click("#btnAddLog"); page.wait_for_timeout(120)
        check("N1 빈 입력 에러", page.locator("#logErr").is_visible() and "주유량" in page.locator("#logErr").inner_text(), page.locator("#logErr").inner_text())
        page.fill("#logDate", "2026-12-01")
        page.fill("#logStation", "GS칼텍스 군포점")
        page.fill("#logLiters", "40")
        page.fill("#logPrice", "1680")
        page.wait_for_timeout(100)
        check("N2 실시간 총액 미리보기", "₩67,200" in page.locator("#logTotal").inner_text(), page.locator("#logTotal").inner_text())
        page.fill("#logKm", "520"); page.wait_for_timeout(80)
        page.click("#btnAddLog"); page.wait_for_timeout(200)
        check("N3 1건 추가됨", page.locator("#logList .log-item").count() == 1)
        item = page.locator("#logList .log-item").first.inner_text()
        check("N4 기록 내용", "GS칼텍스 군포점" in item and "40L × 1,680원/L" in item and "₩67,200" in item and "13.0 km/L" in item, item.replace("\n", " | ")[:160])
        stats = page.locator("#logSummary").inner_text()
        check("N5 총 주유비 ₩67,200", "₩67,200" in stats)
        check("N6 평균 연비 13.0 km/L", "13.0 km/L" in stats)
        check("N7 월별 2026년 12월", "2026년 12월" in page.locator("#monthList").inner_text() and "₩67,200 · 1회" in page.locator("#monthList").inner_text(), page.locator("#monthList").inner_text().replace("\n", " ")[:80])
        check("N8 폼 비워짐", page.eval_on_selector("#logLiters", "e => e.value") == "" and page.eval_on_selector("#logStation", "e => e.value") == "")
        # 잘못된 입력
        page.fill("#logDate", "2026-12-15"); page.fill("#logLiters", "0"); page.fill("#logPrice", "1750"); page.click("#btnAddLog"); page.wait_for_timeout(100)
        check("N9 0리터 에러", page.locator("#logErr").is_visible() and page.locator("#logList .log-item").count() == 1)
        page.fill("#logLiters", "30"); page.fill("#logPrice", ""); page.click("#btnAddLog"); page.wait_for_timeout(100)
        check("N10 단가 누락 에러", page.locator("#logErr").is_visible() and "단가" in page.locator("#logErr").inner_text())
        # 2건째
        page.fill("#logStation", "SK엔크린"); page.fill("#logLiters", "30"); page.fill("#logPrice", "1750"); page.fill("#logKm", "400"); page.click("#btnAddLog"); page.wait_for_timeout(200)
        check("N11 2건 추가", page.locator("#logList .log-item").count() == 2)
        stats = page.locator("#logSummary").inner_text()
        check("N12 합계 ₩119,700", "₩119,700" in stats, stats.replace("\n", " ")[:100])
        check("N13 총 70L", "70L" in stats)
        check("N14 평균 연비 13.1 km/L", "13.1 km/L" in stats, stats.replace("\n", " ")[:120])
        check("N15 최근 기록이 첫 줄", "SK엔크린" in page.locator("#logList .log-item").first.inner_text())
        # 3건째 (다른 달, 주행거리 없음, 주유소명 비움 → '주유소')
        page.fill("#logDate", "2026-11-20"); page.fill("#logStation", ""); page.fill("#logLiters", "20"); page.fill("#logPrice", "1600"); page.fill("#logKm", ""); page.click("#btnAddLog"); page.wait_for_timeout(200)
        check("N16 3건 추가", page.locator("#logList .log-item").count() == 3)
        ml = page.locator("#monthList").inner_text()
        check("N17 월별 2개월", "2026년 12월" in ml and "2026년 11월" in ml and "₩32,000 · 1회" in ml, ml.replace("\n", " ")[:120])
        check("N18 주유소명 기본값", "주유소" in page.locator("#logList .log-item").last.inner_text())
        stats = page.locator("#logSummary").inner_text()
        check("N19 총액 ₩151,700", "₩151,700" in stats)
        # 새로고침 유지
        page.reload(wait_until="networkidle"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(200)
        page.click("#tab-mycar"); page.wait_for_timeout(150)
        check("N20 새로고침 후 3건 유지", page.locator("#logList .log-item").count() == 3)
        check("N21 새로고침 후 합계 유지", "₩151,700" in page.locator("#logSummary").inner_text())
        stored = page.evaluate("JSON.parse(localStorage.getItem('world-fuel-lab.log.v1') || '[]')")
        check("N22 localStorage 저장", isinstance(stored, list) and len(stored) == 3)
        # 삭제
        mid = page.locator('#logList .log-item:has-text("SK엔크린") [data-del]').get_attribute("data-del")
        page.click(f'#logList [data-del="{mid}"]'); page.wait_for_timeout(200)
        check("N23 삭제 후 2건", page.locator("#logList .log-item").count() == 2)
        check("N24 삭제 후 합계 ₩99,200", "₩99,200" in page.locator("#logSummary").inner_text())
        page.reload(wait_until="networkidle"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(150)
        page.click("#tab-mycar"); page.wait_for_timeout(120)
        check("N25 삭제 유지", page.locator("#logList .log-item").count() == 2)
        # JSON 백업
        with page.expect_download() as dl3:
            page.click("#btnBackup")
        d3 = dl3.value
        bak = TESTDIR / "backup-export.json"
        d3.save_as(str(bak))
        bak_data = json.loads(bak.read_text(encoding="utf-8"))
        check("N26 백업 파일명", d3.suggested_filename.startswith("주유장부_백업_") and d3.suggested_filename.endswith(".json"), d3.suggested_filename)
        check("N27 백업 내용 2건", bak_data.get("app") == "world-fuel-lab" and len(bak_data.get("records", [])) == 2)
        # 잘못된 복원
        page.set_input_files("#restoreInput", str(TESTDIR / "bad-backup.json")); page.wait_for_timeout(250)
        check("N28 깨진 JSON 복원 에러", page.locator("#restoreErr").is_visible() and "파일을 읽지 못했어요" in page.locator("#restoreErr").inner_text())
        check("N29 에러 후 기록 유지", page.locator("#logList .log-item").count() == 2)
        page.set_input_files("#restoreInput", str(TESTDIR / "bad-shape.json")); page.wait_for_timeout(250)
        check("N30 모양 다른 JSON 에러", page.locator("#restoreErr").is_visible())
        page.set_input_files("#restoreInput", str(bak)); page.wait_for_timeout(300)
        check("N31 백업 복원 = 2건 유지", page.locator("#logList .log-item").count() == 2 and not page.locator("#restoreErr").is_visible())
        page.set_input_files("#restoreInput", str(TESTDIR / "good-restore.json")); page.wait_for_timeout(300)
        check("N32 다른 백업 복원 = 3건", page.locator("#logList .log-item").count() == 3)
        check("N33 복원 합계 ₩132,250", "₩132,250" in page.locator("#logSummary").inner_text(), page.locator("#logSummary").inner_text().replace("\n", " ")[:80])
        page.evaluate("localStorage.removeItem('world-fuel-lab.log.v1')")
        page.reload(wait_until="networkidle"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(150)

        # ── O. 세금·원인 ──────────────────────
        page.click("#tab-causes"); page.wait_for_timeout(150)
        check("O1 세금 탭 보임", page.locator("#panel-causes").is_visible())
        tax_rows = page.locator("#taxList .tax-row").count()
        check("O2 유류세 행 37개", tax_rows == 37, tax_rows)
        first_tax = page.locator("#taxList .tax-row").first.inner_text().replace("\n", " ")
        check("O3 1위 네덜란드 56%", "네덜란드" in first_tax and "56%" in first_tax, first_tax)
        kr_tax = page.locator('#taxList .tax-row[data-iso="KR"]').inner_text()
        check("O4 한국 46%", "46%" in kr_tax)
        us_tax = page.locator('#taxList .tax-row[data-iso="US"]').inner_text()
        check("O5 미국 15%", "15%" in us_tax)
        ly_tax = page.locator('#taxList .tax-row[data-iso="LY"]').inner_text()
        check("O6 리비아 보조금형", "보조금형" in ly_tax)
        check("O7 190배 문구", "190배" in page.locator("#panel-causes").inner_text() and "193배" in page.locator("#panel-causes").inner_text())
        check("O8 기본 시뮬 $1.17", page.locator("#simUsd").inner_text() == "$1.17", page.locator("#simUsd").inner_text())
        check("O9 기본 시뮬 ₩1,635", page.locator("#simKrw").inner_text() == "1,635", page.locator("#simKrw").inner_text())
        check("O10 기본 시뮬 50L ₩81,760", page.locator("#simTank").inner_text() == "81,760", page.locator("#simTank").inner_text())
        set_range(page, "#simTax", 55); page.wait_for_timeout(100)
        check("O11 세율 55% → $1.24", page.locator("#simUsd").inner_text() == "$1.24", page.locator("#simUsd").inner_text())
        set_range(page, "#simSub", 0.5); page.wait_for_timeout(100)
        check("O12 보조금 0.5 → $0.74", page.locator("#simUsd").inner_text() == "$0.74", page.locator("#simUsd").inner_text())
        check("O13 보조금 음수 표기", "−$0.50" in page.locator("#simLegendSub").inner_text())
        page.click('.preset-row .chip[data-preset="us"]'); page.wait_for_timeout(100)
        check("O14 미국형 프리셋 $0.92", page.locator("#simUsd").inner_text() == "$0.92" and page.eval_on_selector("#simTax", "e => e.value") == "15")
        page.click('.preset-row .chip[data-preset="oil"]'); page.wait_for_timeout(100)
        check("O15 산유국 프리셋 $0.05", page.locator("#simUsd").inner_text() == "$0.05" and page.locator("#simTank").inner_text() == "3,500", page.locator("#simTank").inner_text())
        page.click('.preset-row .chip[data-preset="eu"]'); page.wait_for_timeout(100)
        check("O16 유럽형 프리셋 $1.24", page.locator("#simUsd").inner_text() == "$1.24")
        page.click('.preset-row .chip[data-preset="kr"]'); page.wait_for_timeout(100)
        check("O17 한국형 프리셋 복귀 $1.17", page.locator("#simUsd").inner_text() == "$1.17")
        set_range(page, "#simCost", 1.00); page.wait_for_timeout(100)
        check("O18 원가 1.00 → $1.46", page.locator("#simUsd").inner_text() == "$1.46" and page.locator("#simCostOut").inner_text() == "$1.00/L", page.locator("#simUsd").inner_text())
        page.click('.preset-row .chip[data-preset="kr"]'); page.wait_for_timeout(100)
        # 고통 지수
        note = page.locator("#painRankNote").inner_text()
        check("O19 고통 지수 한국 순위 문구", "108개국 중" in note and "6.9%" in note, note)
        check("O20 고통 표 13행(12+한국)", page.locator("#painTableBody tr").count() == 13, page.locator("#painTableBody tr").count())
        check("O21 1위 말라위", "말라위" in page.locator("#painTableBody tr").first.inner_text())
        first_row = page.locator("#painTableBody tr").first.inner_text()
        check("O22 말라위 월 주유비 ₩680,610", "₩680,610" in first_row and "972.3%" in first_row, first_row.replace("\t", " | ")[:120])
        check("O23 한국 행 강조", page.locator('#painTableBody tr.is-kr').count() == 1 and "한국" in page.locator('#painTableBody tr.is-kr').inner_text())
        set_range(page, "#painLiters", 300); page.wait_for_timeout(120)
        check("O24 300L → 말라위 ₩1,361,220", "₩1,361,220" in page.locator("#painTableBody tr").first.inner_text(), page.locator("#painTableBody tr").first.inner_text().replace("\t", " | ")[:120])
        check("O25 300L 한국 부담률 13.7%", "13.7%" in page.locator("#painRankNote").inner_text() or "13.8%" in page.locator("#painRankNote").inner_text(), page.locator("#painRankNote").inner_text())
        set_range(page, "#painLiters", 150); page.wait_for_timeout(100)

        # ── P. 근거·가이드 ────────────────────
        page.click("#tab-sources"); page.wait_for_timeout(120)
        src_txt = page.locator("#panel-sources").inner_text()
        for needle in ["GlobalPetrolPrices.com", "2026-12-21", "오피넷", "외부성을 고려한 합리적 유류세 도출",
                       "주요국 수송용 석유제품가격 및 관련제도 비교 연구", "수송용 유류세 현황 및 주요 이슈",
                       "The Taxation of Motor Fuel", "GeiserX/Pumperly", "ww4/openfumes", "fdittgen-png/tankstellen",
                       "woheller69/spritpreise", "Drivstoffpriser/Drivstoffpriser-App", "171개국"]:
            check(f"P 출처 문구: {needle}", needle in src_txt)
        oss_links = page.eval_on_selector_all("#panel-sources .oss-item a", "els => els.map(e => e.href)")
        check("P 오픈소스 링크 5개", len(oss_links) == 5 and all(h.startswith("https://github.com/") for h in oss_links), oss_links)
        ext_links = page.eval_on_selector_all('#panel-sources a[target="_blank"]', "els => els.map(e => e.rel)")
        check("P 외부 링크 noopener", len(ext_links) >= 8 and all("noopener" in r for r in ext_links), len(ext_links))

        # ── Q. PWA ────────────────────────────
        page.click("#tab-ranking"); page.wait_for_timeout(100)
        check("Q1 설치 버튼 라벨", page.locator("#btnInstallLabel").inner_text() in ("앱 설치", "설치됨"))
        check("Q2 설치 버튼 44px 이상", page.locator("#btnInstall").bounding_box()["height"] >= 44)
        page.click("#btnInstall"); page.wait_for_timeout(200)
        check("Q3 설치 안내 토스트", "홈 화면" in page.locator("#toast").inner_text() or "앱 설치" in page.locator("#toast").inner_text(), page.locator("#toast").inner_text())
        sw = page.evaluate("""async () => {
          const reg = await navigator.serviceWorker.ready;
          return { scope: reg.scope, active: !!reg.active, state: reg.active ? reg.active.state : null, script: reg.active ? reg.active.scriptURL : null };
        }""")
        check("Q4 SW active", sw["active"] and sw["state"] == "activated" and sw["script"].endswith("/world-fuel-lab/sw.js"), sw)
        page.reload(wait_until="networkidle"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(300)
        check("Q5 SW가 페이지 제어", page.evaluate("!!navigator.serviceWorker.controller"))
        man = page.evaluate("async () => { const r = await fetch('./manifest.json'); return await r.json(); }")
        check("Q6 manifest name", "세계 주유소 기름값 랩" in man.get("name", "") and man.get("start_url") == "/world-fuel-lab/", man.get("name"))
        check("Q7 manifest 아이콘 4개", len(man.get("icons", [])) == 4 and any(i.get("purpose") == "maskable" for i in man["icons"]))
        check("Q8 manifest 테마색", man.get("theme_color") == "#0F766E" and man.get("background_color") == "#F5F7FA")
        for ic in ["icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/icon.svg"]:
            r = page.evaluate("async (u) => (await fetch(u)).status", ic)
            check(f"Q9 아이콘 200 {ic}", r == 200)

        # ── R. 키보드 탭 이동 ─────────────────
        page.focus("#tab-ranking")
        page.keyboard.press("ArrowRight"); page.wait_for_timeout(120)
        check("R1 ArrowRight → 내 차 주유비", page.locator("#tab-mycar").get_attribute("aria-selected") == "true" and page.locator("#panel-mycar").is_visible())
        page.keyboard.press("End"); page.wait_for_timeout(120)
        check("R2 End → 근거·가이드", page.locator("#panel-sources").is_visible())
        page.keyboard.press("Home"); page.wait_for_timeout(120)
        check("R3 Home → 유가 랭킹", page.locator("#panel-ranking").is_visible())

        # ── S. 반응형 넘침 0 · 터치 타깃 ──────
        for w, h in [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 640)]:
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(120)
            worst = 0
            for tab in ["ranking", "mycar", "causes", "sources"]:
                page.evaluate("(t) => { document.querySelector('#tab-' + t).click(); }", tab)
                page.wait_for_timeout(160)
                o = overflow(page)
                worst = max(worst, o)
            check(f"S{w} 4탭 가로 넘침 0", worst <= 0, worst)
            page.evaluate("() => document.querySelector('#tab-ranking').click()")
            page.wait_for_timeout(120)
            smalls = page.evaluate("""() => {
              const els = Array.from(document.querySelectorAll('button, a.btn, input:not([type=file]), select, .file-btn'));
              const bad = [];
              els.forEach(e => {
                const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
                if (r.width === 0 || r.height === 0 || cs.visibility === 'hidden') return;
                if (r.bottom < 0 || r.top > innerHeight) return;
                if (r.width < 44 || r.height < 44) bad.push((e.id || e.className || e.tagName) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
              });
              return bad;
            }""")
            check(f"S{w} 터치 타깃 44px 이상(첫 화면)", len(smalls) == 0, smalls[:5])
        page.set_viewport_size({"width": 1440, "height": 900})

        # ── T. 다크 모드에서도 라이트 고정 ────
        ctx_dark = browser.new_context(viewport={"width": 1440, "height": 900}, color_scheme="dark")
        pd = ctx_dark.new_page()
        pd.goto(BASE, wait_until="networkidle"); pd.wait_for_selector('html[data-ready="1"]'); pd.wait_for_timeout(200)
        check("T1 다크 설정에서도 배경 라이트", pd.evaluate("getComputedStyle(document.body).backgroundColor") == "rgb(245, 247, 250)")
        check("T2 color-scheme light 고정", pd.evaluate("getComputedStyle(document.documentElement).colorScheme") == "light")
        ctx_dark.close()

        # ── U. 콘솔·페이지 에러 0 ─────────────
        check("U1 콘솔 에러 0", len(console_errors) == 0, console_errors[:3])
        check("U2 페이지 에러 0", len(page_errors) == 0, page_errors[:3])

        ctx.close(); browser.close()
finally:
    srv.terminate()

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n=== RESULT: {passed}/{len(results)} PASS ===")
Path("/workspace/projects/world-fuel-lab/assets/test/local-test.log").write_text(
    "\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(x)) if x else "") for n, ok, x in results) + f"\n=== {passed}/{len(results)} PASS ===\n",
    encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
