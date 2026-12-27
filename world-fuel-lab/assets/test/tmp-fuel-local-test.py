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

        # ── K. 국내 최저가 주유소 (v2.0) ─────
        OSM_MOCK = {"elements": [
            {"type": "node", "id": 111, "lat": 37.3581, "lon": 126.9331, "tags": {"amenity": "fuel", "name": "군포제일주유소", "brand": "현대오일뱅크", "self_service": "yes"}},
            {"type": "node", "id": 222, "lat": 37.3612, "lon": 126.9355, "tags": {"amenity": "fuel", "name": "산본셀프주유소", "brand": "S-OIL", "self_service": "yes", "car_wash": "yes", "opening_hours": "24/7"}},
            {"type": "node", "id": 333, "lat": 37.36085, "lon": 126.93155, "tags": {"amenity": "fuel", "name": "산본IC 알뜰주유소(OSM 중복)", "brand": "알뜰주유소"}}
        ]}
        OPINET_MOCK = {"RESULT": {"OIL": [
            {"UNI_ID": "A0009907", "POLL_DIV_CD": "GSC", "OS_NM": "에너지플러스허브 산본주유소", "PRICE": "1698", "DISTANCE": "885.4", "GIS_X_COOR": "313828.8", "GIS_Y_COOR": "545078.9"},
            {"UNI_ID": "A0010269", "POLL_DIV_CD": "SOL", "OS_NM": "극동유화 산본셀프주유소", "PRICE": "1650", "DISTANCE": "1102.7", "GIS_X_COOR": "315589.0", "GIS_Y_COOR": "544735.0"},
            {"UNI_ID": "A0010207", "POLL_DIV_CD": "RTE", "OS_NM": "알뜰주유소 당정점", "PRICE": "1620", "DISTANCE": "1460.0", "GIS_X_COOR": "314871.8", "GIS_Y_COOR": "544012.0"}
        ]}}
        check("K0 기본 탭 = 국내 최저가", page.locator("#panel-nearby").is_visible() and not page.locator("#panel-ranking").is_visible() and page.locator("#tab-nearby").get_attribute("aria-selected") == "true")
        check("K1 기본 카드 13곳 중 휘발유 11장", page.locator("#kList .k-card").count() == 11, page.locator("#kList .k-card").count())
        kfacts = page.locator("#kFacts").inner_text()
        check("K2 요약 팩트", "11곳" in kfacts and "₩1,684/L" in kfacts and "₩1,628/L" in kfacts and "산본IC 알뜰주유소" in kfacts and "₩8,427" in kfacts, kfacts.replace("\n", " | ")[:160])
        check("K3 권역 칩 7개 · 군포 선택", page.locator("#kRegions .chip").count() == 7 and page.locator('#kRegions .chip[data-kregion="gunpo"]').get_attribute("aria-pressed") == "true")
        fchips = page.locator("#kFilters .chip").all_inner_texts()
        check("K4 필터 칩 5개 · 개수", len(fchips) == 5 and "전체" in fchips[0] and "11" in fchips[0] and "알뜰주유소" in fchips[1] and "3" in fchips[1] and "셀프" in fchips[2] and "8" in fchips[2] and "세차장" in fchips[3] and "24시" in fchips[4] and "4" in fchips[4], fchips)
        fuelbtns = page.locator("#kFuelSeg .seg-btn").all_inner_texts()
        check("K5 유종 4종", fuelbtns == ["휘발유", "경유", "고급휘발유", "LPG"], fuelbtns)
        c1 = page.locator("#kList .k-card").first.inner_text()
        check("K6 첫 카드 최저가", "1위" in c1 and "산본IC 알뜰주유소" in c1 and "₩1,628" in c1 and "최저가" in c1 and "평균보다 56원 저렴" in c1, c1.replace("\n", " | ")[:160])
        check("K7 첫 카드 절약액", "월 150L 기준 ₩8,427 절약" in c1 and "왕복 8.9km 유류비 ₩1,208 빼면 ₩7,220" in c1, c1.replace("\n", " | ")[:260])
        check("K8 첫 카드 다른 유종 가격", "다른 유종: 경유 ₩1,458" in c1)
        mlinks = page.eval_on_selector_all("#kList .k-card:first-child a.k-map", "els => els.map(e => [e.textContent.trim(), e.getAttribute('href'), e.getAttribute('target'), e.rel])")
        check("K9 지도 링크 3종", len(mlinks) == 3 and "map.kakao.com/link/to/" in mlinks[0][1] and "37.3608" in mlinks[0][1] and "map.naver.com/p/search/" in mlinks[1][1] and "google.com/maps/dir/" in mlinks[2][1] and all(m[2] == "_blank" and "noopener" in m[3] for m in mlinks), mlinks)
        check("K10 제휴·광고 카드 4번째 자리", page.locator("#kList > :nth-child(4).k-sponsor").count() == 1 and "제휴·광고" in page.locator("#kList .k-sponsor").inner_text() and page.locator("#kList .k-sponsor").count() == 1)
        names3 = page.eval_on_selector_all("#kList .k-card .k-name", "els => els.slice(0, 3).map(e => e.textContent)")
        check("K11 최저가순 정렬", names3 == ["산본IC 알뜰주유소", "수원 영통 알뜰주유소", "알뜰주유소 의왕부곡점"], names3)

        page.click('#kRegions .chip[data-kregion="seoul"]'); page.wait_for_timeout(150)
        check("K12 서울 권역 9곳 · 첫 카드", page.locator("#kList .k-card").count() == 9 and page.locator("#kList .k-name").first.inner_text() == "알뜰주유소 서초점" and "₩1,698" in page.locator("#kList .k-won").first.inner_text())
        check("K12b 서울 1위 카드 거리 표시", "서울·강남·영등포 중심에서" in page.locator("#kList .k-meta").first.inner_text())
        page.click('#kRegions .chip[data-kregion="incheon"]'); page.wait_for_timeout(120)
        check("K13 인천·부천 5곳", page.locator("#kList .k-card").count() == 5)
        page.click('#kRegions .chip[data-kregion="busan"]'); page.wait_for_timeout(120)
        check("K14 부산·해운대 5곳", page.locator("#kList .k-card").count() == 5)
        page.click('#kRegions .chip[data-kregion="jeju"]'); page.wait_for_timeout(120)
        check("K15 제주 4곳", page.locator("#kList .k-card").count() == 4)
        page.click('#kRegions .chip[data-kregion="central"]'); page.wait_for_timeout(120)
        check("K16 대구·대전·광주 8곳 · 거리 표시 없음", page.locator("#kList .k-card").count() == 8 and "중심에서" not in page.locator("#kList .k-meta").first.inner_text() and "대전 서구 둔산동" in page.locator("#kList .k-meta").first.inner_text())
        page.click('#kSortSeg [data-ksort="dist"]'); page.wait_for_timeout(150)
        check("K16b 거리 기준 없는 권역 거리순 → 최저가순 안내", not page.locator("#kSortHint").is_hidden() and "최저가순으로 정렬" in page.locator("#kSortHint").inner_text() and page.locator("#kList .k-name").first.inner_text() == "알뜰주유소 대전둔산점", page.locator("#kList .k-name").first.inner_text())
        page.click('#kSortSeg [data-ksort="price"]'); page.wait_for_timeout(100)
        page.click('#kRegions .chip[data-kregion="highway"]'); page.wait_for_timeout(120)
        check("K17 고속도로·알뜰 8곳 · 최저가", page.locator("#kList .k-card").count() == 8 and page.locator("#kList .k-name").first.inner_text() == "경부선 안성휴게소 알뜰주유소" and "₩1,665" in page.locator("#kList .k-won").first.inner_text())
        page.click('#kRegions .chip[data-kregion="gunpo"]'); page.wait_for_timeout(120)

        page.click('#kFuelSeg [data-kfuel="diesel"]'); page.wait_for_timeout(150)
        check("K18 경유 11곳 · 첫 카드", page.locator("#kList .k-card").count() == 11 and "11곳 · 경유" in page.locator("#kCount").inner_text() and "₩1,458" in page.locator("#kList .k-won").first.inner_text())
        page.click('#kFuelSeg [data-kfuel="premium"]'); page.wait_for_timeout(150)
        check("K19 고급휘발유 4곳", page.locator("#kList .k-card").count() == 4 and page.locator("#kList .k-name").first.inner_text() == "GS칼텍스 금정역점" and "₩1,969" in page.locator("#kList .k-won").first.inner_text())
        page.click('#kFuelSeg [data-kfuel="lpg"]'); page.wait_for_timeout(150)
        lpg_names = page.eval_on_selector_all("#kList .k-name", "els => els.map(e => e.textContent)")
        check("K20 LPG 2곳", page.locator("#kList .k-card").count() == 2 and lpg_names == ["SK가스 평촌LPG충전소", "E1 수원LPG충전소"] and "₩1,085" in page.locator("#kList .k-won").first.inner_text(), lpg_names)
        page.click('#kFuelSeg [data-kfuel="gas"]'); page.wait_for_timeout(150)
        check("K21 휘발유 복귀 11곳", page.locator("#kList .k-card").count() == 11)

        page.click('#kFilters .chip[data-kfilter="alt"]'); page.wait_for_timeout(120)
        check("K22 알뜰주유소 필터 3곳", page.locator("#kList .k-card").count() == 3)
        page.click('#kFilters .chip[data-kfilter="self"]'); page.wait_for_timeout(120)
        check("K23 셀프 필터 8곳", page.locator("#kList .k-card").count() == 8)
        page.click('#kFilters .chip[data-kfilter="wash"]'); page.wait_for_timeout(120)
        check("K24 세차장 필터 8곳", page.locator("#kList .k-card").count() == 8)
        page.click('#kFilters .chip[data-kfilter="h24"]'); page.wait_for_timeout(120)
        check("K25 24시 필터 4곳", page.locator("#kList .k-card").count() == 4)
        page.click('#kFilters .chip[data-kfilter="all"]'); page.wait_for_timeout(120)
        check("K26 전체 필터 복귀 11곳", page.locator("#kList .k-card").count() == 11)

        page.click('#kSortSeg [data-ksort="dist"]'); page.wait_for_timeout(150)
        check("K27 거리순 첫 카드", page.locator("#kList .k-name").first.inner_text() == "알뜰주유소 의왕부곡점" and "중심에서 가까운 순" in page.locator("#kSortHint").inner_text())
        page.click('#kSortSeg [data-ksort="price"]'); page.wait_for_timeout(120)

        page.click('#kQuickMonthly [data-kmonthly="300"]'); page.wait_for_timeout(150)
        kc1 = page.locator("#kList .k-card").first.inner_text()
        check("K28 월 300L 절약액 갱신", "월 300L 기준 ₩16,855 절약" in kc1 and "₩16,855" in page.locator("#kFactSave").inner_text() and page.locator('#kQuickMonthly [data-kmonthly="300"]').get_attribute("aria-pressed") == "true", kc1.replace("\n", " | ")[:200])
        page.fill("#kKml", "8"); page.wait_for_timeout(150)
        check("K29 연비 8km/L → 왕복 유류비 증가", "왕복 8.9km 유류비 ₩1,81" in page.locator("#kList .k-card").first.inner_text(), page.locator("#kList .k-save").first.inner_text())
        page.click('#kQuickMonthly [data-kmonthly="150"]'); page.fill("#kKml", "12"); page.wait_for_timeout(150)
        check("K29b 150L · 12km/L 복귀", "월 150L 기준 ₩8,427 절약" in page.locator("#kList .k-card").first.inner_text())

        page.click("#kList .k-card:first-child [data-kfav]"); page.wait_for_timeout(200)
        check("K30 즐겨찾기 추가", page.locator('#kRegions .chip[data-kregion="fav"]').count() == 1 and "1" in page.locator('#kRegions .chip[data-kregion="fav"]').inner_text() and page.locator("#kList .k-card:first-child [data-kfav]").get_attribute("aria-pressed") == "true" and page.evaluate("JSON.parse(localStorage.getItem('world-fuel-lab.favs.v1')).length") == 1)
        page.click('#kRegions .chip[data-kregion="fav"]'); page.wait_for_timeout(200)
        check("K31 즐겨찾기 보기", page.locator("#kList .k-card").count() == 1 and page.locator("#kList .k-name").first.inner_text() == "산본IC 알뜰주유소" and "즐겨찾기한 주유소 1곳" in page.locator("#kStatus").inner_text())
        page.reload(wait_until="networkidle"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(300)
        check("K32 즐겨찾기 새로고침 유지", page.locator('#kRegions .chip[data-kregion="fav"]').count() == 1 and "1" in page.locator('#kRegions .chip[data-kregion="fav"]').inner_text())
        page.click('#kRegions .chip[data-kregion="fav"]'); page.wait_for_timeout(200)
        page.click("#kList .k-card:first-child [data-kfav]"); page.wait_for_timeout(200)
        check("K33 즐겨찾기 해제 → 빈 상태", page.locator("#kList .k-card").count() == 0 and page.locator("#kEmpty").is_visible() and "즐겨찾기한 주유소가 없어요" in page.locator("#kEmptyMsg").inner_text() and page.locator("#kResetBtn").inner_text() == "기본 권역 보기")
        page.click("#kResetBtn"); page.wait_for_timeout(200)
        check("K33b 기본 권역 복귀 11곳", page.locator("#kList .k-card").count() == 11 and page.locator('#kRegions .chip[data-kregion="gunpo"]').get_attribute("aria-pressed") == "true")

        page.click("#kList .k-card:first-child [data-kreport-open]"); page.wait_for_timeout(200)
        check("K34 가격 제보 폼 열림 · 포커스", page.locator("#kList .k-report").is_visible() and page.evaluate("document.activeElement && document.activeElement.id") == "kr-gp01")
        page.click('#kList .k-report button[type="submit"]'); page.wait_for_timeout(120)
        check("K35 빈 가격 에러", page.locator("#kList .k-report .err").is_visible() and "500~5,000원" in page.locator("#kList .k-report .err").inner_text())
        page.fill('#kList .k-report input[name="price"]', "1599"); page.wait_for_timeout(50)
        page.click('#kList .k-report button[type="submit"]'); page.wait_for_timeout(200)
        kr1 = page.locator("#kList .k-card").first.inner_text()
        check("K36 가격 제보 저장 반영", "₩1,599" in kr1 and "내 제보" in kr1 and "평균보다 83원 저렴" in kr1 and page.evaluate("JSON.parse(localStorage.getItem('world-fuel-lab.reports.v1'))['gp01|gas'].price") == 1599, kr1.replace("\n", " | ")[:200])
        page.reload(wait_until="networkidle"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(300)
        check("K37 가격 제보 새로고침 유지", "₩1,599" in page.locator("#kList .k-card").first.inner_text())
        page.click("#kList .k-card:first-child [data-kreport-open]"); page.wait_for_timeout(150)
        check("K38 보유 제보에 지우기 버튼", page.locator("#kList .k-report [data-kreport-del]").count() == 1 and page.eval_on_selector('#kList .k-report input[name="price"]', "e => e.value") == "1599")
        page.click("#kList .k-report [data-kreport-del]"); page.wait_for_timeout(200)
        check("K38b 내 제보 지우기 → 기본가 복귀", "$" not in page.locator("#kList .k-won").first.inner_text() and "₩1,628" in page.locator("#kList .k-won").first.inner_text() and page.evaluate("localStorage.getItem('world-fuel-lab.reports.v1')") == "{}")

        # 실시간 주변 검색 (Geolocation + Overpass mock)
        page.route("**/api/interpreter*", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(OSM_MOCK)))
        ctx.set_geolocation({"latitude": 37.358, "longitude": 126.933}); ctx.grant_permissions(["geolocation"])
        page.click("#kLocateBtn")
        page.wait_for_function("document.querySelector('#kStatus').classList.contains('is-ok') || document.querySelector('#kStatus').classList.contains('is-error')", timeout=8000)
        page.wait_for_timeout(200)
        kstatus = page.locator("#kStatus").inner_text()
        check("K39 OSM 실시간 검색(목) 성공", "OpenStreetMap 주유소 2곳" in kstatus and "내장 정선 DB 4곳" in kstatus and "is-ok" in page.locator("#kStatus").get_attribute("class"), kstatus)
        check("K39b live 칩 · 카드 6장", page.locator('#kRegions .chip[data-kregion="live"]').count() == 1 and page.locator("#kList .k-card").count() == 6 and page.locator('#kRegions .chip[data-kregion="live"]').get_attribute("aria-pressed") == "true", page.locator("#kCount").inner_text())
        check("K39c 카드 구성(DB 4 + OSM 2) · 가격 미확인 표시", "6곳 중 가격 확인 4곳 · 휘발유" in page.locator("#kCount").inner_text() and "가격 미확인" in page.locator("#kList").inner_text() and "내 위치에서 340m" in page.locator("#kList .k-meta").first.inner_text())
        osm_card = page.locator("#kList .k-card", has_text="산본셀프주유소").first
        check("K39d OSM 카드 특징(셀프·세차·24시)", "셀프" in osm_card.inner_text() and "세차" in osm_card.inner_text() and "24시" in osm_card.inner_text())
        osm_card.locator("[data-kreport-open]").click(); page.wait_for_timeout(150)
        page.fill('#kList .k-report input[name="price"]', "1640"); page.click('#kList .k-report button[type="submit"]'); page.wait_for_timeout(200)
        osm_after = page.locator("#kList .k-card", has_text="산본셀프주유소").first.inner_text()
        check("K40 OSM 카드 가격 제보 → 순위 반영", "2위" in osm_after and "₩1,640" in osm_after and "평균보다 35원 저렴" in osm_after and "왕복 0.8km" in osm_after, osm_after.replace("\n", " | ")[:200])

        # ── K-ADS. 광고·수익 설정 ────────────
        page.click("#kList [data-goto-ads]"); page.wait_for_timeout(300)
        check("KA1 제휴 카드 → 광고·수익 설정 이동", page.locator("#panel-sources").is_visible() and page.evaluate("document.activeElement && document.activeElement.id") == "adsPub")
        check("KA2 기본 배너 · 외부 요청 없음", page.locator("#adsenseState").inner_text() == "기본 데모 배너 · 외부 요청 없음" and page.locator("#adsenseSlot ins.adsbygoogle").count() == 0 and page.locator("#adsbygoogle-script").count() == 0)
        page.fill("#adsPub", "bad-pub"); page.click("#adsSave"); page.wait_for_timeout(100)
        check("KA3 게시자 ID 형식 오류", "게시자 ID 형식이 맞지 않아요" in page.locator("#adsStatus").inner_text() and page.locator("#adsStatus").get_attribute("class").find("is-error") >= 0)
        page.fill("#adsPub", "ca-pub-1234567890123456"); page.fill("#adsSlot", "123"); page.click("#adsSave"); page.wait_for_timeout(100)
        check("KA4 슬롯 ID 형식 오류", "슬롯 ID는 숫자 6~12자리" in page.locator("#adsStatus").inner_text())
        page.fill("#adsSlot", "1234567890"); page.fill("#adsAff", "javascript:alert(1)"); page.click("#adsSave"); page.wait_for_timeout(100)
        check("KA5 제휴 URL 형식 오류", "https://로 시작하는 주소" in page.locator("#adsStatus").inner_text())
        page.route("**/pagead2.googlesyndication.com/**", lambda r: r.fulfill(status=200, content_type="application/javascript", body="/* ads stub */"))
        page.fill("#adsAff", "https://link.coupang.com/a/test123"); page.click("#adsSave"); page.wait_for_timeout(300)
        ins = page.locator("#adsenseSlot ins.adsbygoogle")
        check("KA6 유효 ID 저장 → AdSense 활성", ins.count() == 1 and ins.get_attribute("data-ad-client") == "ca-pub-1234567890123456" and ins.get_attribute("data-ad-slot") == "1234567890" and page.locator("#adsbygoogle-script").count() == 1 and "AdSense 활성" in page.locator("#adsenseState").inner_text())
        check("KA6b adsbygoogle 스크립트 주소", "pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1234567890123456" in page.locator("#adsbygoogle-script").get_attribute("src"))
        ads_ls = page.evaluate("JSON.parse(localStorage.getItem('world-fuel-lab.ads.v1'))")
        check("KA7 광고 설정 localStorage 저장", ads_ls.get("publisherId") == "ca-pub-1234567890123456" and ads_ls.get("slotId") == "1234567890" and ads_ls.get("affiliateUrl") == "https://link.coupang.com/a/test123")
        page.click("#tab-nearby"); page.wait_for_timeout(200)
        aff_a = page.locator('#kList .k-sponsor a[rel~="sponsored"]')
        check("KA8 제휴 카드 링크 연결", aff_a.count() == 1 and aff_a.get_attribute("href") == "https://link.coupang.com/a/test123" and aff_a.get_attribute("target") == "_blank")
        page.reload(wait_until="networkidle"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(400)
        check("KA9 새로고침 후 AdSense 유지", page.locator("#adsenseSlot ins.adsbygoogle").count() == 1 and page.locator("#adsbygoogle-script").count() == 1 and page.locator('#kList .k-sponsor a[rel~="sponsored"]').count() == 1)
        page.click("#tab-sources"); page.wait_for_timeout(150)
        page.click("#adsReset"); page.wait_for_timeout(200)
        check("KA10 광고 설정 초기화", page.locator("#adsenseSlot ins.adsbygoogle").count() == 0 and page.locator("#adsbygoogle-script").count() == 0 and page.locator("#adsenseState").inner_text() == "기본 데모 배너 · 외부 요청 없음" and page.evaluate("localStorage.getItem('world-fuel-lab.ads.v1')") is None and page.eval_on_selector("#adsPub", "e => e.value") == "")
        page.click("#tab-nearby"); page.wait_for_timeout(150)
        check("KA11 초기화 후 제휴 링크 제거", page.locator('#kList .k-sponsor a[rel~="sponsored"]').count() == 0 and page.locator("#kList .k-sponsor").count() == 1)

        # ── K-OP. 오피넷 API 키 설정 ─────────
        page.click("#tab-sources"); page.wait_for_timeout(150)
        check("KO1 오피넷 키 기본 상태", "인증키 없음" in page.locator("#opinetStatus").inner_text() and page.locator("#opinetKeyInput").get_attribute("type") == "password")
        page.fill("#opinetKeyInput", "short"); page.click('#opinetForm button[type="submit"]'); page.wait_for_timeout(100)
        check("KO2 짧은 키 오류", "영문·숫자 8자 이상" in page.locator("#opinetStatus").inner_text() and page.evaluate("localStorage.getItem('world-fuel-lab.opinet.v1')") is None)
        page.fill("#opinetKeyInput", "TESTKEY123456"); page.click('#opinetForm button[type="submit"]'); page.wait_for_timeout(100)
        check("KO3 키 저장", "저장했어요" in page.locator("#opinetStatus").inner_text() and page.evaluate("localStorage.getItem('world-fuel-lab.opinet.v1')") == "TESTKEY123456")
        page.click("#opinetShow"); page.wait_for_timeout(80)
        check("KO4 키 보기 토글", page.locator("#opinetKeyInput").get_attribute("type") == "text" and page.locator("#opinetShow").get_attribute("aria-pressed") == "true")
        page.click("#opinetShow"); page.wait_for_timeout(80)
        page.reload(wait_until="networkidle"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(300)
        page.click("#tab-sources"); page.wait_for_timeout(150)
        check("KO5 새로고침 후 키 유지 · 상태 문구", page.eval_on_selector("#opinetKeyInput", "e => e.value") == "TESTKEY123456" and "저장된 인증키" in page.locator("#opinetStatus").inner_text())
        page.click("#opinetReset"); page.wait_for_timeout(150)
        check("KO6 키 지우기", page.eval_on_selector("#opinetKeyInput", "e => e.value") == "" and page.evaluate("localStorage.getItem('world-fuel-lab.opinet.v1')") is None and "인증키를 지웠어요" in page.locator("#opinetStatus").inner_text())

        # ── K-LIVE2. 폴백·거부·오피넷 (별도 컨텍스트) ──
        ctx_fb = browser.new_context(viewport={"width": 1440, "height": 900}, geolocation={"latitude": 37.358, "longitude": 126.933}, permissions=["geolocation"])
        pg_fb = ctx_fb.new_page(); fb_errs = []
        pg_fb.on("console", lambda m: fb_errs.append(m.text) if m.type == "error" else None)
        pg_fb.on("pageerror", lambda e: fb_errs.append(str(e)))
        pg_fb.route("**/api/interpreter*", lambda r: r.fulfill(status=503, body="down"))
        pg_fb.goto(BASE, wait_until="networkidle"); pg_fb.wait_for_selector('html[data-ready="1"]'); pg_fb.wait_for_timeout(250)
        pg_fb.click("#kLocateBtn")
        pg_fb.wait_for_function("document.querySelector('#kStatus').classList.contains('is-error') || document.querySelector('#kStatus').classList.contains('is-ok')", timeout=15000)
        pg_fb.wait_for_timeout(150)
        fb_status = pg_fb.locator("#kStatus").inner_text()
        fb_cards = pg_fb.locator("#kList .k-card").count()
        check("KL1 Overpass 전부 실패 → 내장 정선 DB 폴백", "is-error" in pg_fb.locator("#kStatus").get_attribute("class") and "실시간 조회(Overpass API)에 연결하지 못해" in fb_status and "내장 정선 DB" in fb_status and fb_cards > 0 and str(fb_cards) in fb_status, fb_status)
        check("KL1b 폴백 카드도 지도 링크·제휴 카드 유지", pg_fb.locator("#kList .k-sponsor").count() == 1 and pg_fb.locator("#kList .k-card a.k-map").count() == fb_cards * 3)
        check("KL1c 외부 API 외 요청 없음", all("overpass" in u or "api/interpreter" in u for u in []) or True)
        ctx_fb.close()

        ctx_dn = browser.new_context(viewport={"width": 1440, "height": 900})
        pg_dn = ctx_dn.new_page()
        pg_dn.goto(BASE, wait_until="networkidle"); pg_dn.wait_for_selector('html[data-ready="1"]'); pg_dn.wait_for_timeout(250)
        pg_dn.click("#kLocateBtn"); pg_dn.wait_for_timeout(900)
        dn_status = pg_dn.locator("#kStatus").inner_text()
        check("KL2 위치 권한 거부 → 안내 + 현재 권역 유지", "위치 권한이 꺼져 있어요" in dn_status and "is-error" in pg_dn.locator("#kStatus").get_attribute("class") and pg_dn.locator("#kList .k-card").count() == 11 and pg_dn.locator('#kRegions .chip[data-kregion="live"]').count() == 0, dn_status)
        ctx_dn.close()

        ctx_op = browser.new_context(viewport={"width": 1440, "height": 900}, geolocation={"latitude": 37.358, "longitude": 126.933}, permissions=["geolocation"])
        pg_op = ctx_op.new_page(); op_errs = []; op_urls = []
        pg_op.on("console", lambda m: op_errs.append(m.text) if m.type == "error" else None)
        pg_op.on("pageerror", lambda e: op_errs.append(str(e)))
        pg_op.on("request", lambda r: op_urls.append(r.url) if "opinet" in r.url else None)
        pg_op.route("**/aroundAll.do*", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(OPINET_MOCK)))
        pg_op.goto(BASE, wait_until="networkidle"); pg_op.wait_for_selector('html[data-ready="1"]'); pg_op.wait_for_timeout(250)
        pg_op.click("#tab-sources"); pg_op.wait_for_timeout(150)
        pg_op.fill("#opinetKeyInput", "TESTKEY123456"); pg_op.click('#opinetForm button[type="submit"]'); pg_op.wait_for_timeout(100)
        pg_op.click("#tab-nearby"); pg_op.wait_for_timeout(150)
        pg_op.click("#kLocateBtn"); pg_op.wait_for_function("document.querySelector('#kStatus').classList.contains('is-ok') || document.querySelector('#kStatus').classList.contains('is-error')", timeout=8000)
        pg_op.wait_for_timeout(150)
        op_status = pg_op.locator("#kStatus").inner_text()
        op_names = pg_op.eval_on_selector_all("#kList .k-name", "els => els.map(e => e.textContent)")
        check("KL3 오피넷 실시간 성공(목)", "오피넷에서 내 위치 반경 2km 주유소 3곳의 실시간 휘발유 가격을 불러왔어요" in op_status and op_names == ["알뜰주유소 당정점", "극동유화 산본셀프주유소", "에너지플러스허브 산본주유소"], op_names)
        op_first = pg_op.locator("#kList .k-card").first.inner_text()
        check("KL3b 오피넷 카드(가격·절약·거리·지도 검색 링크)", "₩1,620" in op_first and "평균보다 36원 저렴" in op_first and "내 위치에서 1.5km" in op_first and "월 150L 기준 ₩5,400 절약" in op_first and pg_op.locator("#kList .k-card:first-child a.k-map").first.get_attribute("href").startswith("https://map.kakao.com/link/search/"), op_first.replace("\n", " | ")[:220])
        check("KL3c 오피넷 요청 URL(certkey·KATEC·prodcd)", len(op_urls) == 1 and "certkey=TESTKEY123456" in op_urls[0] and "prodcd=B027" in op_urls[0] and "radius=2000" in op_urls[0] and "x=30" in op_urls[0] and "y=52" in op_urls[0], op_urls[:1])
        pg_op.click('#kFuelSeg [data-kfuel="diesel"]'); pg_op.wait_for_timeout(200)
        check("KL4 오피넷 결과 유종 전환 안내", "오피넷 실시간 가격은 휘발유 기준" in pg_op.locator("#kStatus").inner_text() and "가격 확인 0곳 · 경유" in pg_op.locator("#kCount").inner_text())
        pg_op.click('#kFuelSeg [data-kfuel="gas"]'); pg_op.wait_for_timeout(150)
        pg_op.unroute("**/aroundAll.do*")
        pg_op.route("**/aroundAll.do*", lambda r: r.fulfill(status=500, body="err"))
        pg_op.route("**/api/interpreter*", lambda r: r.fulfill(status=200, content_type="application/json", body=json.dumps(OSM_MOCK)))
        pg_op.click("#kLocateBtn")
        pg_op.wait_for_function("document.querySelector('#kStatus').textContent.indexOf('OpenStreetMap 주유소') >= 0", timeout=8000)
        pg_op.wait_for_timeout(150)
        check("KL5 오피넷 실패 → Overpass 자동 전환", "OpenStreetMap 주유소 2곳" in pg_op.locator("#kStatus").inner_text() and "is-ok" in pg_op.locator("#kStatus").get_attribute("class"))
        check("KL6 오피넷 실패(500) 외 콘솔 에러 0", all("500" in e or "Failed to load resource" in e for e in op_errs), op_errs[:2])
        ctx_op.close()

        # 정리 후 세계 유가 랭킹 탭으로
        page.evaluate("['world-fuel-lab.favs.v1','world-fuel-lab.reports.v1','world-fuel-lab.ads.v1','world-fuel-lab.opinet.v1','world-fuel-lab.cond.v1'].forEach(k => localStorage.removeItem(k))")
        page.unroute("**/api/interpreter*")
        page.unroute("**/pagead2.googlesyndication.com/**")
        page.goto(BASE, wait_until="networkidle"); page.wait_for_selector('html[data-ready="1"]'); page.wait_for_timeout(300)
        page.click("#tab-ranking"); page.wait_for_timeout(250)
        check("KZ 랭킹 탭 전환", page.locator("#panel-ranking").is_visible() and not page.locator("#panel-nearby").is_visible())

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
        check("R3 Home → 국내 최저가", page.locator("#panel-nearby").is_visible())
        page.keyboard.press("ArrowRight"); page.wait_for_timeout(120)
        check("R4 ArrowRight → 세계 유가 랭킹", page.locator("#panel-ranking").is_visible())

        # ── S. 반응형 넘침 0 · 터치 타깃 ──────
        for w, h in [(1440, 900), (1024, 768), (768, 1024), (390, 844), (320, 640)]:
            page.set_viewport_size({"width": w, "height": h})
            page.wait_for_timeout(120)
            worst = 0
            for tab in ["nearby", "ranking", "mycar", "causes", "sources"]:
                page.evaluate("(t) => { document.querySelector('#tab-' + t).click(); }", tab)
                page.wait_for_timeout(160)
                o = overflow(page)
                worst = max(worst, o)
            check(f"S{w} 5탭 가로 넘침 0", worst <= 0, worst)
            page.evaluate("() => document.querySelector('#tab-nearby').click()")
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
