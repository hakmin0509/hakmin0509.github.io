#!/usr/bin/env python3
"""포토지오 (PhotoGeo AI) 라이브(GitHub Pages) 검증.
390×844 · 1440×900 — 콘솔/페이지 오류 0, 실패 요청 0, 가로 넘침 0,
EXIF 샘플 판독·역지오코딩·지도 핀, AI 비전 파이프라인(모의 응답), 단서 점수기, 논문 링크 14,
소개 페이지(780×1688 캡처 3장), 앱 허브(102), PWA 서비스워커·오프라인."""
import json
import os
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

# 기본은 라이브(GitHub Pages). 로컬 점검은 PHOTOGEO_BASE=http://127.0.0.1:8123/photogeo-ai/ 로 
BASE = os.environ.get("PHOTOGEO_BASE", "https://hakmin0509.github.io/photogeo-ai/")
INTRO = BASE + "intro.html"
HUB = BASE.replace("/photogeo-ai/", "/apps/")
ONLY = os.environ.get("PHOTOGEO_ONLY", "")
SAVE = Path("/workspace/projects/photogeo-ai/live")
SAVE.mkdir(parents=True, exist_ok=True)

results = []


def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra != "" else ""), flush=True)


EXPECTED_PAPERS = [
    "https://doi.org/10.1109/cvpr52733.2024.01225",
    "https://papers.neurips.cc/paper_files/paper/2023/file/1b57aaddf85ab01a2445a79c9edc1f4b-Paper-Conference.pdf",
    "https://doi.org/10.1007/978-3-319-46484-8_3",
    "https://doi.org/10.1007/978-3-030-01249-6_33",
    "https://doi.org/10.1109/sds66131.2025.00035",
    "https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART002024402",
    "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE02160828",
    "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE07614018",
    "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE11442327",
    "https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE11628242",
    "https://github.com/lukashaas/pigeon",
    "https://github.com/VicenteVivan/geo-clip",
    "https://github.com/its-arnavtech/View-Finder",
    "https://github.com/ferlosec/geosint",
]

PERSONAL = ["hakmin0509", "bobkim", "3001-4507", "@gmail", "@naver", "kimhagmin"]
AD_HOSTS = ["googlesyndication", "doubleclick", "googletagmanager", "googleads", "adservice", "google-analytics"]


def attach(pg, errs, failed, ignore_hosts=False):
    def on_console(m):
        if m.type == "error":
            if ignore_hosts and any(h in m.text for h in AD_HOSTS):
                return
            errs.append(m.text[:300])

    def on_response(r):
        if r.status >= 400:
            if ignore_hosts and any(h in r.url for h in AD_HOSTS):
                return
            failed.append(f"{r.status} {r.url}")

    def on_failed(r):
        if ignore_hosts and any(h in r.url for h in AD_HOSTS):
            return
        failed.append(f"REQFAIL {r.url} :: {r.failure}")

    pg.on("console", on_console)
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)[:300]))
    pg.on("response", on_response)
    pg.on("requestfailed", on_failed)


def overflow(pg):
    return pg.evaluate("document.documentElement.scrollWidth - window.innerWidth")


def run_app(b, vw, vh, tag):
    print(f"\n===== APP {tag} ({vw}x{vh}) =====", flush=True)
    ctx = b.new_context(viewport={"width": vw, "height": vh}, locale="ko-KR",
                        permissions=["clipboard-read", "clipboard-write"])
    pg = ctx.new_page()
    pg.set_default_timeout(25000)
    errs, failed = [], []
    attach(pg, errs, failed)
    ai_reqs = []

    r = pg.goto(BASE, wait_until="networkidle")
    check(f"{tag} app live 200", r.status == 200, r.status)
    check(f"{tag} title", "포토지오" in pg.title() and "PhotoGeo AI" in pg.title(), pg.title())
    pg.wait_for_timeout(500)
    check(f"{tag} overflow initial", overflow(pg) <= 0, overflow(pg))

    # 매니페스트·아이콘
    man = pg.evaluate("""async () => {
        const j = await (await fetch('./manifest.webmanifest')).json();
        const icons = [];
        for (const i of j.icons) { const rr = await fetch(i.src); icons.push([i.src, rr.status]); }
        return {name: j.name, short: j.short_name, start: j.start_url, display: j.display, icons};
    }""")
    check(f"{tag} manifest name/short/start", man["name"] == "포토지오 PhotoGeo AI" and man["short"] == "포토지오"
          and man["start"] == "./" and man["display"] == "standalone", man)
    check(f"{tag} manifest icons 200", all(x[1] == 200 for x in man["icons"]) and len(man["icons"]) == 3, man["icons"])

    # 서비스워커
    sw = pg.evaluate("""async () => {
        if (!('serviceWorker' in navigator)) return 'none';
        const reg = await navigator.serviceWorker.ready;
        return reg.active ? [reg.active.scriptURL, reg.scope] : 'no-active';
    }""")
    check(f"{tag} SW active", isinstance(sw, list) and sw[0].endswith("/photogeo-ai/sw.js") and sw[1].endswith("/photogeo-ai/"), sw)
    swtxt = pg.evaluate("fetch('./sw.js').then(r => r.text())")
    check(f"{tag} SW cache photogeo-ai-v2", "'photogeo-ai-v2'" in swtxt, swtxt[:70].replace("\n", " "))

    # 개인 식별 정보 없음
    html = pg.content()
    leaked = [x for x in PERSONAL if x in html]
    check(f"{tag} no personal identifiers in app HTML", not leaked, leaked)

    # ── 샘플 ① GPS 포함 ──
    pg.click("#btnSampleGps")
    pg.wait_for_selector("#exifGrid:not([hidden])")
    pg.wait_for_function("document.querySelector('#addrCountry').textContent !== '—'", timeout=30000)
    pg.wait_for_function("document.querySelectorAll('.leaflet-tile-loaded').length >= 1", timeout=20000)
    pg.wait_for_function("!document.querySelector('#toast').classList.contains('show')", timeout=8000)
    info = pg.evaluate("""() => ({
        kv: [...document.querySelectorAll('#exifGrid .kv-row')].map(r => r.innerText.replace(/\\n/g, ': ')),
        coords: document.querySelector('#coordsText').textContent,
        badge: document.querySelector('#mapBadge').textContent,
        addr: [...document.querySelectorAll('.addr-v')].map(x => x.textContent),
        links: ['linkGoogle','linkNaver','linkKakao'].map(id => document.getElementById(id).href),
        markers: document.querySelectorAll('.leaflet-marker-icon').length,
        tiles: document.querySelectorAll('.leaflet-tile-loaded').length,
        preview: [document.querySelector('#previewImg').naturalWidth, document.querySelector('#previewImg').naturalHeight],
        overflow: document.documentElement.scrollWidth - window.innerWidth
    })""")
    kv = "\n".join(info["kv"])
    check(f"{tag} EXIF 위도/경도", "위도: 37.35000° N" in kv and "경도: 126.94800° E" in kv, info["kv"][:2])
    check(f"{tag} EXIF 고도/방위각/일시/카메라",
          "고도: 42 m (해발)" in kv and "135° 남동 (SE)" in kv and "2026-12-30 14:05:22" in kv and "PhotoGeo PG-Sample 100" in kv,
          info["kv"][2:])
    check(f"{tag} sample preview 1200x900", info["preview"] == [1200, 900], info["preview"])
    check(f"{tag} coords text", info["coords"] == "37.35000, 126.94800", info["coords"])
    check(f"{tag} map badge EXIF GPS", info["badge"] == "EXIF GPS", info["badge"])
    check(f"{tag} Leaflet marker + tiles", info["markers"] >= 1 and info["tiles"] >= 1, (info["markers"], info["tiles"]))
    check(f"{tag} reverse geocoding 5 fields",
          info["addr"] == ["대한민국 (KR)", "경기도", "군포시", "당동", "군포역1길 96"], info["addr"])
    check(f"{tag} Google link", info["links"][0] == "https://www.google.com/maps/search/?api=1&query=37.350000,126.948000", info["links"][0])
    check(f"{tag} Naver link", info["links"][1].startswith("https://map.naver.com/p/search/") and "%EA%B5%B0%ED%8F%AC" in info["links"][1], info["links"][1])
    check(f"{tag} Kakao link", info["links"][2].startswith("https://map.kakao.com/link/map/") and info["links"][2].endswith(",37.350000,126.948000"), info["links"][2])
    check(f"{tag} overflow after GPS sample", info["overflow"] <= 0, info["overflow"])
    pg.screenshot(path=str(SAVE / f"{tag}-1-locate-gps.png"), full_page=True)

    # ── 샘플 ② EXIF 없음 ──
    pg.click("#btnSampleNoExif")
    pg.wait_for_function("document.querySelector('#exifBadge').textContent === 'EXIF 없음'", timeout=10000)
    pg.wait_for_timeout(400)
    noexif = pg.evaluate("""() => ({
        empty: document.querySelector('#exifEmpty').textContent,
        coords: document.querySelector('#coordsText').textContent,
        badge: document.querySelector('#mapBadge').textContent,
        disabled: ['linkGoogle','linkNaver','linkKakao'].map(id => document.getElementById(id).getAttribute('aria-disabled')),
        markers: document.querySelectorAll('.leaflet-marker-icon').length
    })""")
    check(f"{tag} EXIF-less sample detected", "EXIF 메타데이터가 없습니다" in noexif["empty"], noexif["empty"][:50])
    check(f"{tag} EXIF-less clears location", noexif["coords"] == "위치 없음" and noexif["badge"] == "위치 대기"
          and noexif["disabled"] == ["true", "true", "true"] and noexif["markers"] == 0, noexif)

    # ── 무료 간판 OCR (Tesseract.js kor+eng → Nominatim /search) — 샘플 ② ──
    check(f"{tag} OCR button next to AI (키 불필요)", "간판·글자 자동 판독" in pg.inner_text("#btnOcr") and "키 불필요" in pg.inner_text("#btnOcr"), pg.inner_text("#btnOcr"))
    check(f"{tag} OCR offer shown when EXIF missing", pg.is_visible("#ocrOffer") and pg.is_visible("#btnOcrOffer"), pg.is_visible("#ocrOffer"))
    ocr_reqs = []
    pg.on("request", lambda r: ocr_reqs.append(r.url) if ("nominatim.openstreetmap.org/search" in r.url or "tesseract" in r.url) else None)
    pg.click("#btnOcr")
    pg.wait_for_function("document.querySelector('#ocrResult').getAttribute('data-ocr-done') === '1'", timeout=120000)
    pg.wait_for_function("document.querySelector('#addrRoad').textContent.indexOf('고산로') >= 0", timeout=30000)
    pg.wait_for_function("document.querySelectorAll('.leaflet-tile-loaded').length >= 1", timeout=20000)
    pg.wait_for_timeout(600)
    ocr = pg.evaluate("""() => ({
        text: document.querySelector('#ocrResult').innerText,
        chips: [...document.querySelectorAll('#ocrResult .ocr-chip')].map(x => x.textContent),
        matches: document.querySelector('#ocrResult').getAttribute('data-ocr-matches'),
        picks: [...document.querySelectorAll('#ocrResult .ocr-pick')].map(x => x.textContent),
        coords: document.querySelector('#coordsText').textContent,
        badge: document.querySelector('#mapBadge').textContent,
        radius: document.querySelector('#radiusText').textContent,
        addr: [...document.querySelectorAll('.addr-v')].map(x => x.textContent),
        markers: document.querySelectorAll('.leaflet-marker-icon').length,
        circles: [...document.querySelectorAll('#map path.leaflet-interactive')].map(p => p.getAttribute('stroke')),
        overflow: document.documentElement.scrollWidth - window.innerWidth
    })""")
    check(f"{tag} OCR reads sign text (군포2동 주민센터·당동초등학교·군포역)",
          all(any(k in c for c in ocr["chips"]) for k in ["군포2동 주민센터", "당동초등학교", "군포역"]), ocr["chips"])
    check(f"{tag} OCR 3 OSM matches", ocr["matches"] == "3" and len(ocr["picks"]) == 3, (ocr["matches"], ocr["picks"]))
    check(f"{tag} OCR top match pin 군포2동 주민센터", ocr["coords"] == "37.34634, 126.94309" and ocr["badge"] == "간판 판독"
          and "간판 글자로 찾은 장소" in ocr["radius"] and ocr["markers"] >= 1, (ocr["coords"], ocr["badge"], ocr["radius"]))
    check(f"{tag} OCR matched address shown", "군포2동 주민센터" in ocr["text"] and "고산로" in ocr["text"] and "대한민국" in ocr["text"], ocr["text"][:90].replace("\n", " / "))
    check(f"{tag} OCR reverse geocoding 군포2동 주민센터", ocr["addr"] == ["대한민국 (KR)", "경기도", "군포시", "당동", "고산로 263"], ocr["addr"])
    check(f"{tag} OCR teal radius circle", len(ocr["circles"]) >= 1 and any(c and c.lower() == "#0f766e" for c in ocr["circles"]), ocr["circles"][:3])
    check(f"{tag} OCR used Nominatim /search limit=3", any("nominatim.openstreetmap.org/search" in u and "limit=3" in u and "format=jsonv2" in u and "accept-language=ko" in u for u in ocr_reqs), ocr_reqs[:4])
    check(f"{tag} OCR used Tesseract.js v5 CDN", any("cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js" in u for u in ocr_reqs), [u for u in ocr_reqs if "tesseract" in u][:3])
    check(f"{tag} overflow after OCR result", ocr["overflow"] <= 0, ocr["overflow"])
    pg.screenshot(path=str(SAVE / f"{tag}-5-ocr.png"), full_page=True)

    # OCR 대안 후보 클릭 → 군포역(37.35374, 126.94846)으로 핀 이동 후 첫 후보로 되돌리기
    pg.click("#ocrResult .ocr-pick[data-idx='2']")
    pg.wait_for_function("document.querySelector('#coordsText').textContent === '37.35374, 126.94846'", timeout=10000)
    pg.wait_for_function("document.querySelector('#addrDong').textContent.indexOf('군포1동') >= 0", timeout=30000)
    alt = pg.evaluate("() => [document.querySelector('#coordsText').textContent, document.querySelector('#mapBadge').textContent, document.querySelector('#addrDong').textContent]")
    check(f"{tag} OCR alternative pick 군포역 moves pin", alt[0] == "37.35374, 126.94846" and alt[1] == "간판 판독" and "군포1동" in alt[2], alt)
    pg.click("#ocrResult .ocr-pick[data-idx='0']")
    pg.wait_for_function("document.querySelector('#coordsText').textContent === '37.34634, 126.94309'", timeout=10000)
    pg.wait_for_function("document.querySelector('#addrRoad').textContent.indexOf('고산로') >= 0", timeout=30000)
    pg.wait_for_timeout(300)

    # EXIF GPS가 있는 사진(샘플 ①)에서는 OCR이 EXIF 핀을 덮어쓰지 않고 안내만 한다
    pg.click("#btnSampleGps")
    pg.wait_for_function("document.querySelector('#exifBadge').textContent === 'GPS 발견'", timeout=10000)
    pg.wait_for_function("document.querySelector('#coordsText').textContent === '37.35000, 126.94800'", timeout=8000)
    pg.wait_for_timeout(300)
    check(f"{tag} OCR offer hidden when GPS present", not pg.is_visible("#ocrOffer"))
    pg.click("#btnSampleNoExif")
    pg.wait_for_function("document.querySelector('#exifBadge').textContent === 'EXIF 없음'", timeout=10000)
    pg.wait_for_timeout(300)

    # ── AI 비전 추정 (Gemini 응답을 모의로 가로채 파이프라인 검증) ──
    def ai_route(route):
        req = route.request
        ai_reqs.append({"url": req.url, "headers": req.headers, "post": req.post_data})
        mock = {
            "country": "대한민국", "region": "서울특별시", "city_district": "중구 명동",
            "estimated_lat": 37.5665, "estimated_lon": 126.978, "confidence_pct": 72, "radius_km": 1.5,
            "visual_clues": ["한글 간판", "노란 중앙선", "흰 번호판 12가 3456"],
            "reasoning": "한글 간판과 노란 중앙선, 흰 번호판 형식이 대한민국 도로 규격과 일치합니다."
        }
        route.fulfill(status=200, content_type="application/json",
                      body=json.dumps({"candidates": [{"content": {"parts": [{"text": json.dumps(mock, ensure_ascii=False)}]}}]}))

    pg.route(re.compile(r"generateContent"), ai_route)
    pg.click("#keyBox summary")
    pg.fill("#geminiKey", "TEST_KEY_1234")
    pg.click("#btnSaveKey")
    pg.wait_for_timeout(200)
    key_state = pg.evaluate("() => [localStorage.getItem('photogeo.geminiKey.v1'), document.querySelector('#keyStatus').textContent]")
    check(f"{tag} Gemini key saved to localStorage", key_state[0] == "TEST_KEY_1234" and "키 저장됨" in key_state[1], key_state[1])

    pg.click("#btnAi")
    pg.wait_for_function("document.querySelector('#aiResult') && document.querySelector('#aiResult').getAttribute('data-ai-done') === '1'", timeout=20000)
    pg.wait_for_function("document.querySelector('#coordsText').textContent === '37.56650, 126.97800'", timeout=10000)
    pg.wait_for_function("document.querySelector('#addrSido').textContent === '서울특별시'", timeout=30000)
    pg.wait_for_timeout(600)
    ai = pg.evaluate("""() => ({
        text: document.querySelector('#aiResult').innerText,
        conf: document.querySelector('#aiResult .conf-bar i').getAttribute('data-conf'),
        badge: document.querySelector('#mapBadge').textContent,
        coords: document.querySelector('#coordsText').textContent,
        radius: document.querySelector('#radiusText').textContent,
        addr: [...document.querySelectorAll('.addr-v')].map(x => x.textContent),
        circles: document.querySelectorAll('#map path.leaflet-interactive').length,
        dashed: [...document.querySelectorAll('#map path.leaflet-interactive')].map(p => p.getAttribute('stroke-dasharray')),
        overflow: document.documentElement.scrollWidth - window.innerWidth
    })""")
    check(f"{tag} AI result rendered", all(k in ai["text"] for k in ["대한민국", "서울특별시", "중구 명동", "72%", "한글 간판", "노란 중앙선", "추정 반경", "±1.5 km"]), ai["text"][:80].replace("\n", " / "))
    check(f"{tag} AI confidence bar 72", ai["conf"] == "72", ai["conf"])
    check(f"{tag} AI applied to map (badge/coords/radius)", ai["badge"] == "AI 추정" and ai["coords"] == "37.56650, 126.97800" and "1.5 km" in ai["radius"], (ai["badge"], ai["coords"], ai["radius"]))
    check(f"{tag} AI radius circle (dashed)", ai["circles"] >= 1 and any(d and d != "none" for d in ai["dashed"]), (ai["circles"], ai["dashed"]))
    check(f"{tag} AI reverse geocoding Seoul", ai["addr"][0] == "대한민국 (KR)" and ai["addr"][1] == "서울특별시" and ai["addr"][2] == "중구" and ("명동" in ai["addr"][3]) and "세종대로" in ai["addr"][4], ai["addr"])
    req = ai_reqs[0] if ai_reqs else {"url": "", "headers": {}, "post": ""}
    check(f"{tag} Gemini request one-shot", len(ai_reqs) == 1, len(ai_reqs))
    check(f"{tag} Gemini URL model gemini-3.5-flash-lite + key NOT in URL", req["url"].endswith("/models/gemini-3.5-flash-lite:generateContent") and "TEST_KEY" not in req["url"], req["url"])
    check(f"{tag} Gemini result kicker GEMINI 3.5 FLASH-LITE", "GEMINI 3.5 FLASH-LITE" in ai["text"], ai["text"][:40].replace("\n", " / "))
    check(f"{tag} Gemini key sent in x-goog-api-key header", req["headers"].get("x-goog-api-key") == "TEST_KEY_1234", list(req["headers"].keys()))
    post = req["post"] or ""
    check(f"{tag} Gemini body has image + schema + prompt", '"inline_data"' in post and '"responseSchema"' in post and '"estimated_lat"' in post and "GEOINT" in post and len(post) > 20000, len(post))
    check(f"{tag} overflow after AI result", ai["overflow"] <= 0, ai["overflow"])
    pg.screenshot(path=str(SAVE / f"{tag}-2-locate-ai.png"), full_page=True)

    # AI 오류(400) 표시
    pg.unroute(re.compile(r"generateContent"))
    pg.route(re.compile(r"generateContent"), lambda route: route.fulfill(status=400, content_type="application/json",
              body=json.dumps({"error": {"message": "API key not valid. Please pass a valid API key."}})))
    pg.click("#btnAi")
    pg.wait_for_function("document.querySelector('#aiStatus').textContent.includes('API 키')", timeout=10000)
    err_text = pg.inner_text("#aiStatus")
    check(f"{tag} AI 400 error message shown", "API 키가 올바르지 않거나" in err_text, err_text[:60])
    pg.unroute(re.compile(r"generateContent"))
    # 위 400은 우리가 모의로 주입한 응답 → 이 항목만 오류 예산에서 제외
    errs[:] = [e for e in errs if "400" not in e]
    failed[:] = [f for f in failed if "generateContent" not in f]

    # ── Gemini 모델 폴백: 첫 모델이 404(종료) → 다음 모델(gemini-3.5-flash)로 자동 재시도 ──
    fb_reqs = []
    mock_busan = {
        "country": "대한민국", "region": "부산광역시", "city_district": "해운대구",
        "estimated_lat": 35.1587, "estimated_lon": 129.1604, "confidence_pct": 64, "radius_km": 2.0,
        "visual_clues": ["한글 간판", "해안 도로"],
        "reasoning": "한글 간판과 해안 도로 표지가 부산 해운대 일대와 일치합니다."
    }

    def fb_route(route):
        url = route.request.url
        fb_reqs.append(url)
        if "gemini-3.5-flash-lite" in url:
            route.fulfill(status=404, content_type="application/json", body=json.dumps({
                "error": {"code": 404, "message": "This model models/gemini-3.5-flash-lite is no longer available to new users. Please update your code to use models/gemini-3.5-flash for the...", "status": "NOT_FOUND"}}))
        else:
            route.fulfill(status=200, content_type="application/json", body=json.dumps({
                "candidates": [{"content": {"parts": [{"text": json.dumps(mock_busan, ensure_ascii=False)}]}}]}))

    pg.route(re.compile(r"generateContent"), fb_route)
    pg.click("#btnAi")
    pg.wait_for_function("document.querySelector('#aiResult') && document.querySelector('#aiResult').getAttribute('data-ai-done') === '1'", timeout=20000)
    pg.wait_for_function("document.querySelector('#coordsText').textContent === '35.15870, 129.16040'", timeout=10000)
    pg.wait_for_timeout(300)
    fb = pg.evaluate("""() => ({
        text: document.querySelector('#aiResult').innerText,
        badge: document.querySelector('#mapBadge').textContent,
        coords: document.querySelector('#coordsText').textContent
    })""")
    check(f"{tag} Gemini 404 fallback tried models in order", len(fb_reqs) == 2 and fb_reqs[0].endswith("/models/gemini-3.5-flash-lite:generateContent") and fb_reqs[1].endswith("/models/gemini-3.5-flash:generateContent"), [u.rsplit("/", 1)[-1] for u in fb_reqs])
    check(f"{tag} Gemini 404 fallback result from 3.5-flash", "GEMINI 3.5 FLASH ·" in fb["text"] and "부산광역시" in fb["text"] and fb["badge"] == "AI 추정" and fb["coords"] == "35.15870, 129.16040", fb["text"][:50].replace("\n", " / "))
    pg.unroute(re.compile(r"generateContent"))
    pg.wait_for_function("document.querySelector('#addrSido').textContent === '부산광역시'", timeout=30000)

    # ── 모든 모델 429(무료 한도 초과) → 명확한 한국어 안내 + 무료 OCR 대안 언급 ──
    quota_reqs = []
    def quota_route(route):
        quota_reqs.append(route.request.url)
        route.fulfill(status=429, content_type="application/json", body=json.dumps({
            "error": {"code": 429, "message": "Resource has been exhausted (e.g. check quota).", "status": "RESOURCE_EXHAUSTED"}}))
    pg.route(re.compile(r"generateContent"), quota_route)
    pg.click("#btnAi")
    pg.wait_for_function("document.querySelector('#aiStatus').textContent.includes('요청 한도')", timeout=20000)
    quota_text = pg.inner_text("#aiStatus")
    check(f"{tag} Gemini 429 all-models message + OCR hint", "요청 한도" in quota_text and "간판·글자 자동 판독" in quota_text, quota_text[:80])
    check(f"{tag} Gemini 429 tried all 4 models in order", len(quota_reqs) == 4 and [u.split("/models/")[1].split(":")[0] for u in quota_reqs] == ["gemini-3.5-flash-lite", "gemini-3.5-flash", "gemini-2.5-flash", "gemini-2.0-flash"], [u.split("/models/")[1].split(":")[0] for u in quota_reqs])
    pg.unroute(re.compile(r"generateContent"))
    errs[:] = [e for e in errs if "status of 404" not in e and "status of 429" not in e]
    failed[:] = [f for f in failed if "generateContent" not in f]

    # 키 삭제
    pg.click("#btnClearKey")
    pg.wait_for_timeout(200)
    cleared = pg.evaluate("() => [localStorage.getItem('photogeo.geminiKey.v1'), document.querySelector('#keyStatus').textContent]")
    check(f"{tag} Gemini key cleared", cleared[0] is None and "저장된 키 없음" in cleared[1], cleared[1])

    # 프롬프트 복사
    prompt_val = pg.input_value("#promptFallback")
    check(f"{tag} prompt fallback filled", "estimated_lat" in prompt_val and "GEOINT" in prompt_val and len(prompt_val) > 400, len(prompt_val))
    pg.click("#btnCopyPrompt")
    pg.wait_for_timeout(400)
    try:
        clip = pg.evaluate("navigator.clipboard.readText()")
    except Exception as e:
        clip = "ERR " + str(e)[:80]
    check(f"{tag} copy prompt to clipboard", isinstance(clip, str) and "estimated_lat" in clip, clip[:40])

    # ── 탭 2: 단서 분석 ──
    pg.click("#tab-clues")
    pg.wait_for_timeout(300)
    check(f"{tag} clue tab overflow", overflow(pg) <= 0, overflow(pg))
    check(f"{tag} clue empty state shown", pg.is_visible("#scoreEmpty") and not pg.is_visible("#scoreList"))
    check(f"{tag} clue options count 50", pg.locator(".clue-opt").count() == 50, pg.locator(".clue-opt").count())
    for sel in ["[data-group='script'] [data-opt='ko']", "[data-group='line'] [data-opt='ld']",
                "[data-group='plate'] [data-opt='krw']", "[data-group='build'] [data-opt='lamps']",
                "[data-group='nature'] [data-opt='pine']"]:
        pg.locator(sel).scroll_into_view_if_needed()
        pg.click(sel)
        pg.wait_for_timeout(100)
    scores = pg.evaluate("""() => [...document.querySelectorAll('.score-item')].map(li => ({
        region: li.getAttribute('data-region'), pct: li.querySelector('.score-pct').textContent,
        width: li.querySelector('.score-bar i').style.width, pts: li.querySelector('.score-pts').textContent }))""")
    check(f"{tag} clue scorer KR 1st 100%", scores and scores[0]["region"] == "KR" and scores[0]["pct"] == "100%" and scores[0]["width"] == "100%", scores[:2])
    check(f"{tag} clue scorer ranked list + tips", len(scores) >= 3 and pg.is_visible("#tipBox") and pg.locator("#tipList li").count() >= 3, (len(scores), pg.locator("#tipList li").count()))
    check(f"{tag} clue storage saved", json.loads(pg.evaluate("localStorage.getItem('photogeo.clues.v1')") or "{}").get("script") == "ko")
    pg.screenshot(path=str(SAVE / f"{tag}-3-clues.png"), full_page=True)

    # 선택 유지(새로고침 후 #clues 해시 + 선택 상태 복원)
    pg.reload(wait_until="networkidle")
    pg.wait_for_timeout(500)
    persisted = pg.evaluate("""() => ({
        hash: location.hash, visible: !document.querySelector('#panel-clues').hidden,
        pressed: document.querySelector("[data-group='script'] [data-opt='ko']").getAttribute('aria-pressed'),
        top: document.querySelector('.score-item') ? document.querySelector('.score-item').getAttribute('data-region') : null
    })""")
    check(f"{tag} clues persist after reload (#clues)", persisted["hash"] == "#clues" and persisted["visible"] and persisted["pressed"] == "true" and persisted["top"] == "KR", persisted)
    pg.click("#btnResetClues")
    pg.wait_for_timeout(200)
    check(f"{tag} clue reset", pg.is_visible("#scoreEmpty") and pg.evaluate("localStorage.getItem('photogeo.clues.v1')") is None)

    # ── 탭 3: 논문·깃허브 ──
    pg.click("#tab-papers")
    pg.wait_for_timeout(300)
    papers = pg.evaluate("""() => ({
        links: [...document.querySelectorAll('.paper-link')].map(a => [a.href, a.target, a.rel]),
        groups: [...document.querySelectorAll('.paper-sec > h2')].map(h => h.innerText.replace(/\\s+/g, ' ').trim()),
        overflow: document.documentElement.scrollWidth - window.innerWidth
    })""")
    check(f"{tag} 14 paper/repo links exact", [x[0] for x in papers["links"]] == EXPECTED_PAPERS, len(papers["links"]))
    check(f"{tag} paper links open new tab safely", all(x[1] == "_blank" and "noopener" in x[2] for x in papers["links"]))
    check(f"{tag} paper sections", any("해외 논문" in g and "5편" in g for g in papers["groups"])
          and any("국내 논문" in g and "5편" in g for g in papers["groups"])
          and any("GitHub 오픈소스" in g and "4종" in g for g in papers["groups"]), papers["groups"])
    check(f"{tag} papers tab overflow", papers["overflow"] <= 0, papers["overflow"])
    pg.screenshot(path=str(SAVE / f"{tag}-4-papers.png"), full_page=True)

    check(f"{tag} 0 console/page errors", len(errs) == 0, errs[:4])
    check(f"{tag} 0 failed requests", len(failed) == 0, failed[:4])
    ctx.close()


def run_intro(b, vw, vh, tag):
    print(f"\n===== INTRO {tag} ({vw}x{vh}) =====", flush=True)
    ctx = b.new_context(viewport={"width": vw, "height": vh}, locale="ko-KR")
    pg = ctx.new_page()
    pg.set_default_timeout(20000)
    errs, failed = [], []
    attach(pg, errs, failed)
    r = pg.goto(INTRO, wait_until="networkidle")
    check(f"{tag} intro 200", r.status == 200, r.status)
    check(f"{tag} intro title", pg.title().startswith("포토지오 (PhotoGeo AI) 소개"), pg.title())
    pg.wait_for_timeout(600)
    shots = pg.evaluate("[...document.querySelectorAll('.shot img')].map(i => [i.naturalWidth, i.naturalHeight, i.complete])")
    check(f"{tag} intro 3 live screenshots 780x1688", shots == [[780, 1688, True]] * 3, shots)
    links = pg.evaluate("""() => ({
        top: document.querySelector('.top-cta').href, hero: document.querySelector('.hero .btn.primary').href,
        hub: document.querySelector('.foot a[href$="apps/"]').href,
        oh: document.documentElement.scrollWidth - window.innerWidth,
        sections: document.querySelectorAll('main section').length
    })""")
    check(f"{tag} intro CTAs -> app, footer -> hub", links["top"] == BASE and links["hero"] == BASE and links["hub"] == HUB, links)
    check(f"{tag} intro overflow", links["oh"] <= 0, links["oh"])
    check(f"{tag} intro no personal identifiers", not [x for x in PERSONAL if x in pg.content()])
    pg.screenshot(path=str(SAVE / f"{tag}-intro.png"), full_page=True)
    check(f"{tag} intro 0 console errors", len(errs) == 0, errs[:4])
    check(f"{tag} intro 0 failed requests", len(failed) == 0, failed[:4])
    ctx.close()


def run_hub(b, vw, vh, tag):
    print(f"\n===== HUB {tag} ({vw}x{vh}) =====", flush=True)
    ctx = b.new_context(viewport={"width": vw, "height": vh}, locale="ko-KR")
    pg = ctx.new_page()
    pg.set_default_timeout(20000)
    errs, failed = [], []
    attach(pg, errs, failed, ignore_hosts=True)
    r = pg.goto(HUB, wait_until="domcontentloaded")
    pg.wait_for_timeout(1500)
    check(f"{tag} hub 200", r.status == 200, r.status)
    hub = pg.evaluate("""() => {
        const card = document.querySelector('article.app[data-photogeo-ai="1"]');
        const all = [...document.querySelectorAll('article.app')];
        const chips = {}; document.querySelectorAll('.chip').forEach(c => chips[c.getAttribute('data-filter')] = c.querySelector('.n').textContent);
        return {
          total: all.length,
          lead: document.querySelector('.lead').textContent,
          og: document.querySelector('meta[property="og:description"]').content,
          chips,
          utilCount: all.filter(c => c.getAttribute('data-cat') === 'util').length,
          card: card ? {
            name: card.querySelector('.app-name').textContent,
            cat: card.getAttribute('data-cat'),
            icon: card.querySelector('.app-icon').src,
            go: card.querySelector('.btn-go').href, more: card.querySelector('.btn-more').href,
            desc: card.querySelector('.app-desc').textContent.length, hidden: card.hidden
          } : null,
          oh: document.documentElement.scrollWidth - window.innerWidth
        };
    }""")
    icon_status = pg.evaluate("fetch('icons/photogeo-ai.png').then(r => r.status)")
    check(f"{tag} hub has 102 cards", hub["total"] == 102, hub["total"])
    check(f"{tag} hub lead/og say 102", "102개 앱" in hub["lead"] and "102개" in hub["og"], hub["lead"][:40])
    c = hub["card"] or {}
    check(f"{tag} card 102 포토지오", c.get("name") == "102. 포토지오 (PhotoGeo AI)" and c.get("cat") == "util" and c.get("desc", 0) > 400, c.get("name"))
    check(f"{tag} card icon + links", c.get("icon", "").endswith("/apps/icons/photogeo-ai.png") and icon_status == 200
          and c.get("go") == BASE and c.get("more") == INTRO, (c.get("icon"), icon_status, c.get("go"), c.get("more")))
    check(f"{tag} hub chip counts match cards", hub["chips"].get("all") == "102" and hub["chips"].get("util") == str(hub["utilCount"]), hub["chips"])
    check(f"{tag} hub overflow", hub["oh"] <= 0, hub["oh"])
    swtxt = pg.evaluate("fetch('./sw.js').then(r => r.text())")
    check(f"{tag} hub SW cache apps-hub-v17", "apps-hub-v17" in swtxt)
    pg.screenshot(path=str(SAVE / f"{tag}-hub.png"), full_page=False)
    check(f"{tag} hub 0 console errors (ads ignored)", len(errs) == 0, errs[:4])
    check(f"{tag} hub 0 failed requests (ads ignored)", len(failed) == 0, failed[:4])
    ctx.close()


def run_offline(b):
    print("\n===== OFFLINE (SW) =====", flush=True)
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR")
    pg = ctx.new_page()
    pg.goto(BASE, wait_until="networkidle")
    pg.wait_for_function("navigator.serviceWorker.ready.then(() => true)")
    pg.evaluate("navigator.serviceWorker.ready.then(() => true)")
    pg.wait_for_timeout(800)
    pg.reload(wait_until="networkidle")
    ctx.set_offline(True)
    try:
        pg.reload(wait_until="domcontentloaded")
        pg.wait_for_timeout(1200)
        title = pg.title()
        pg.click("#btnSampleGps")
        pg.wait_for_function("document.querySelector('#coordsText').textContent === '37.35000, 126.94800'", timeout=8000)
        pg.wait_for_timeout(600)
        off = pg.evaluate("""() => ({
            title: document.title,
            exifRows: document.querySelectorAll('#exifGrid .kv-row').length,
            fallbackShown: !document.querySelector('#mapFallback').hidden,
            fallbackLabel: document.querySelector('#fallbackLabel').textContent,
            mapHidden: document.querySelector('#map').hidden,
            addrStatus: document.querySelector('#addrStatus').textContent
        })""")
        check("offline reload served by SW", "포토지오" in off["title"], off["title"])
        check("offline EXIF parse works", off["exifRows"] >= 6, off["exifRows"])
        check("offline map SVG fallback shown", off["fallbackShown"] and off["mapHidden"] and "37.350" in off["fallbackLabel"], (off["fallbackShown"], off["fallbackLabel"]))
        pg.click("#tab-clues")
        pg.click("[data-group='script'] [data-opt='ko']")
        top = pg.evaluate("document.querySelector('.score-item').getAttribute('data-region')")
        check("offline clue scorer works", top == "KR", top)
        pg.screenshot(path=str(SAVE / "m-offline-fallback.png"), full_page=True)
    finally:
        ctx.set_offline(False)
        ctx.close()


def run_ai_saved_key(b):
    """localStorage에 키가 이미 저장된 상태로 페이지를 열면 AI로 위치 추정이 곧바로 동작해야 한다."""
    print("\n===== AI SAVED KEY (m 390x844) =====", flush=True)
    ctx = b.new_context(viewport={"width": 390, "height": 844}, locale="ko-KR")
    ctx.add_init_script("try { localStorage.setItem('photogeo.geminiKey.v1', 'SAVED_KEY_999'); } catch (e) {}")
    pg = ctx.new_page()
    pg.set_default_timeout(25000)
    errs, failed = [], []
    attach(pg, errs, failed)
    ai_reqs = []
    mock = {
        "country": "대한민국", "region": "경기도", "city_district": "군포시",
        "estimated_lat": 37.36, "estimated_lon": 126.94, "confidence_pct": 80, "radius_km": 1.0,
        "visual_clues": ["한글 간판"], "reasoning": "한글 간판이 확인됩니다."
    }

    def route_ok(route):
        ai_reqs.append({"url": route.request.url, "key": route.request.headers.get("x-goog-api-key")})
        route.fulfill(status=200, content_type="application/json", body=json.dumps({
            "candidates": [{"content": {"parts": [{"text": json.dumps(mock, ensure_ascii=False)}]}}]}))

    pg.route(re.compile(r"generateContent"), route_ok)
    pg.goto(BASE, wait_until="networkidle")
    pg.wait_for_timeout(500)
    key_state = pg.evaluate("() => [document.querySelector('#keyStatus').textContent, document.querySelector('#geminiKey').value, document.querySelector('#keyBox').open]")
    check("saved key recognized on load (box stays closed)", "키 저장됨" in key_state[0] and key_state[1] == "" and key_state[2] is False, key_state)
    pg.click("#btnSampleNoExif")
    pg.wait_for_function("document.querySelector('#exifBadge').textContent === 'EXIF 없음'", timeout=10000)
    pg.wait_for_timeout(300)
    need_hidden = pg.evaluate("() => document.querySelector('#aiNeed').hidden")
    check("saved key hides aiNeed hint right away", need_hidden is True, need_hidden)
    pg.click("#btnAi")
    pg.wait_for_function("document.querySelector('#aiResult') && document.querySelector('#aiResult').getAttribute('data-ai-done') === '1'", timeout=20000)
    pg.wait_for_function("document.querySelector('#coordsText').textContent === '37.36000, 126.94000'", timeout=10000)
    st = pg.evaluate("() => ({ text: document.querySelector('#aiResult').innerText, status: document.querySelector('#aiStatus').hidden, box: document.querySelector('#keyBox').open })")
    check("saved key -> AI works immediately without opening key box", len(ai_reqs) == 1 and ai_reqs[0]["key"] == "SAVED_KEY_999"
          and ai_reqs[0]["url"].endswith("/models/gemini-3.5-flash-lite:generateContent") and "GEMINI 3.5 FLASH-LITE" in st["text"] and st["box"] is False, (len(ai_reqs), ai_reqs[0]["url"][-50:] if ai_reqs else None))
    pg.wait_for_function("document.querySelector('#addrSido').textContent !== '—'", timeout=30000)
    check("saved key AI result reverse geocoded", "경기도" in pg.inner_text("#addrSido"), pg.inner_text("#addrSido"))
    check("saved key 0 console/page errors", len(errs) == 0, errs[:4])
    check("saved key 0 failed requests", len(failed) == 0, failed[:4])
    pg.screenshot(path=str(SAVE / "m-6-ai-saved-key.png"), full_page=True)
    ctx.close()


PARTS = [p.strip() for p in ONLY.split(",") if p.strip()]


def want(name):
    return not PARTS or name in PARTS


with sync_playwright() as p:
    b = p.chromium.launch()
    if want("app-d"):
        run_app(b, 1440, 900, "d")
    if want("app-m"):
        run_app(b, 390, 844, "m")
    if want("saved"):
        run_ai_saved_key(b)
    if want("intro-d"):
        run_intro(b, 1440, 900, "d")
    if want("intro-m"):
        run_intro(b, 390, 844, "m")
    if want("hub-d"):
        run_hub(b, 1440, 900, "d")
    if want("hub-m"):
        run_hub(b, 390, 844, "m")
    if want("offline"):
        run_offline(b)
    b.close()

fails = [r for r in results if not r[1]]
print("\n===== SUMMARY =====", flush=True)
print(f"TOTAL {len(results)} · PASS {len(results) - len(fails)} · FAIL {len(fails)}", flush=True)
for name, _, extra in fails:
    print("FAILED:", name, "::", extra, flush=True)
sys.exit(1 if fails else 0)
