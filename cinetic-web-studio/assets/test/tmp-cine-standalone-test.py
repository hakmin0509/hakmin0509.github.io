#!/usr/bin/env python3
"""키네틱 런칭 영상 스튜디오 — PC용 단독 HTML(/workspace/downloads/키네틱_런칭_영상_스튜디오.html) file:// 테스트"""
import hashlib, os, re, sys
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

HTML = Path("/workspace/downloads/키네틱_런칭_영상_스튜디오.html")
TESTDIR = Path("/workspace/projects/cinetic-web-studio/assets/test")
TESTDIR.mkdir(parents=True, exist_ok=True)

results = []
def check(name, cond, extra=""):
    results.append((name, bool(cond), extra))
    print(("PASS " if cond else "FAIL ") + name + ((" :: " + str(extra)) if extra else ""), flush=True)

src = HTML.read_text(encoding="utf-8")
check("T01 단독 HTML 존재·크기", HTML.exists() and HTML.stat().st_size > 120000, HTML.stat().st_size)
check("T02 manifest 링크 제거", 'rel="manifest"' not in src)
check("T03 serviceWorker 제거", "serviceWorker" not in src and "SW-REG" not in src)
check("T04 standalone-file 메타", '<meta name="standalone-file" content="1">' in src)
check("T05 apple-touch-icon data URI", 'rel="apple-touch-icon" href="data:image/png;base64,' in src)
check("T06 favicon data SVG", 'rel="icon" href="data:image/svg+xml,' in src)
check("T07 ./icons/·./manifest.json 참조 0", "./icons/" not in src and "./manifest.json" not in src)
check("T08 소개 링크는 라이브 주소", 'href="https://hakmin0509.github.io/cinetic-web-studio/intro.html"' in src and 'href="./intro.html"' not in src)
check("T09 외부 스크립트/스타일 0", src.count("<script src") == 0 and 'rel="stylesheet"' not in src)
check("T10 소개·앱 모음 링크 라이브 주소", 'href="https://hakmin0509.github.io/cinetic-web-studio/"' in src and 'href="https://hakmin0509.github.io/apps/"' in src)
check("T11 prefers-color-scheme: dark 없음", "prefers-color-scheme: dark" not in src)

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
        page.wait_for_timeout(300)
        st = page.evaluate("() => window.CineticStudio.getState()")

        check("U01 file:// 로드·data-ready", True)
        check("U02 제목", '키네틱 런칭 영상 스튜디오' in page.title(), page.title())
        check("U03 초기 상태·캔버스 1080×1920·자동 재생", st['canvas'] == {'w': 1080, 'h': 1920} and st['playing'] is True and st['ink'] == 'Cobalt')
        t1 = st['t']; page.wait_for_timeout(450); t2 = page.evaluate("() => window.CineticStudio.getState().t")
        check("U04 재생 진행", t2 > t1 + 0.2, (round(t1, 2), round(t2, 2)))
        page.click('#playBtn'); page.wait_for_timeout(80)
        check("U05 일시정지", page.evaluate("() => window.CineticStudio.getState().playing") is False and page.text_content('#playLabel') == '재생')

        # 컷 렌더링
        hs = []
        for t in [1.8, 4.8, 7.9, 8.9, 11.4]:
            page.evaluate(f"() => window.CineticStudio.setTime({t})"); page.wait_for_timeout(50)
            hs.append(hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10])
        check("U06 5컷 모두 다른 캔버스", len(set(hs)) == 5, hs)
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(50)
        h0 = hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10]

        # 팔레트·비율
        page.click('#paletteGroup .palette-btn[data-ink="Coral"]'); page.wait_for_timeout(80)
        page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(50)
        h1 = hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10]
        check("U07 팔레트 전환 → 캔버스 변경", page.evaluate("() => window.CineticStudio.getState().ink") == 'Coral' and h0 != h1)
        page.click('#ratioGroup .seg-btn[data-ratio="1:1"]'); page.wait_for_timeout(80)
        check("U08 비율 전환 1:1 → 1080×1080", page.evaluate("() => window.CineticStudio.getState().canvas") == {'w': 1080, 'h': 1080})
        page.click('#ratioGroup .seg-btn[data-ratio="9:16"]'); page.click('#paletteGroup .palette-btn[data-ink="Cobalt"]'); page.wait_for_timeout(80)

        # 대본 프리셋·수정
        page.click('#tab-script'); page.wait_for_timeout(100)
        page.click('#presetGrid .preset-btn[data-preset="sumirang"]'); page.wait_for_timeout(80)
        s = page.evaluate("() => window.CineticStudio.getState()")
        check("U09 프리셋 전환(숨이랑)", s['script']['hook'] == '코골이·구강호흡,\n오늘 밤부터 편한 숨' and s['script']['number'] == '198,000원' and page.input_value('#fHook').startswith('코골이'))
        page.click('#tab-studio'); page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(50)
        hb = hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10]
        page.click('#tab-script'); page.fill('#fHook', '단독 파일에서\n바꾼 훅'); page.wait_for_timeout(100)
        s = page.evaluate("() => window.CineticStudio.getState()")
        page.click('#tab-studio'); page.wait_for_timeout(60)
        ha = hashlib.sha1(page.evaluate("() => document.querySelector('#stage').toDataURL('image/png')").encode()).hexdigest()[:10]
        check("U10 대본 수정 → 상태·캔버스 반영", s['script']['hook'] == '단독 파일에서\n바꾼 훅' and s['presetId'] == 'custom' and hb != ha)

        # 프로젝트 저장·재로드 유지
        page.click('#tab-script'); page.wait_for_timeout(80)
        page.fill('#projName', '단독 프로젝트'); page.click('#saveProjBtn'); page.wait_for_timeout(120)
        check("U11 프로젝트 저장", page.locator('#projList .proj-item').count() == 1 and '단독 프로젝트' in page.text_content('#projList'))
        page.reload(wait_until="load")
        page.wait_for_function("() => document.documentElement.getAttribute('data-ready') === '1'", timeout=15000)
        page.wait_for_timeout(200)
        page.click('#tab-script'); page.wait_for_timeout(80)
        s = page.evaluate("() => window.CineticStudio.getState()")
        check("U12 file:// 새로고침 후 프로젝트·대본 유지", page.locator('#projList .proj-item').count() == 1 and s['script']['hook'] == '단독 파일에서\n바꾼 훅' and '단독 프로젝트' in page.text_content('#projList'), (s['script']['hook'], page.text_content('#projList')[:40]))
        page.click('#projList button[data-act="del"]'); page.wait_for_timeout(80)
        check("U13 프로젝트 삭제", page.locator('#projList .proj-item').count() == 0)

        # PNG 저장
        page.click('#tab-export'); page.evaluate("() => window.CineticStudio.setTime(1.8)"); page.wait_for_timeout(80)
        with page.expect_download() as dl:
            page.click('#pngBtn')
        d = dl.value; out = TESTDIR / ("standalone-" + d.suggested_filename); d.save_as(str(out))
        with Image.open(out) as im: sz = im.size
        check("U14 PNG 다운로드·크기", d.suggested_filename.endswith('.png') and sz == (1080, 1920) and out.stat().st_size > 20000, (d.suggested_filename, sz))
        code = page.text_content('#codeOut')
        check("U15 코드 출력 갱신", 'ink = "Cobalt"' in code and 'bpm = 144' in code and '단독 파일에서' in code.replace('\\n', ' '), code[:160].replace('\n', ' | '))
        page.click('#codeLang .seg-btn[data-lang="html"]'); page.wait_for_timeout(60)
        check("U16 HTML 코드 전환", 'data-field="hook"' in page.text_content('#codeOut'))

        # 가이드 탭
        page.click('#tab-guide'); page.wait_for_timeout(100)
        gt = page.text_content('#panel-guide')
        check("U17 가이드 탭 내용", 'npx skills add Leonxlnx/cinetic --skill cinetic-studio' in gt and '144 BPM' in gt)

        # 설치 버튼(단독: 안내 토스트)
        page.click('#installBtn'); page.wait_for_timeout(120)
        check("U18 설치 버튼 → 안내 토스트", page.locator('#toast').evaluate("el => el.classList.contains('is-on')") and ('앱 설치' in page.text_content('#toast') or '홈 화면' in page.text_content('#toast')), page.text_content('#toast'))

        # 콘솔 에러 0·네트워크 요청 없음(file/data/blob만)
        check("U19 콘솔·페이지 에러 0", not errors, errors[:3])
        ext = [u for u in reqs if not (u.startswith("file://") or u.startswith("data:") or u.startswith("blob:"))]
        check("U20 외부 네트워크 요청 0", not ext, ext[:3])
        check("U21 SW 등록 시도 없음", page.evaluate("() => !navigator.serviceWorker || navigator.serviceWorker.controller === null"))
        # 넘침
        ovs = []
        for w, hh in [(1440, 900), (390, 844), (320, 700)]:
            page.set_viewport_size({"width": w, "height": hh}); page.wait_for_timeout(100)
            for tab in ['studio', 'script', 'export', 'guide']:
                page.evaluate("(t) => { const b = document.querySelector('.topnav [data-tab=\"' + t + '\"]') || document.querySelector('.bottomnav [data-tab=\"' + t + '\"]'); if (b && b.offsetParent !== null) b.click(); }", tab)
                page.wait_for_timeout(60)
                ov = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
                if ov != 0: ovs.append((w, tab, ov))
        check("U22 1440/390/320 넘침 0", not ovs, ovs)
        ctx.close(); b.close()
finally:
    pass

passed = sum(1 for _, ok, _ in results if ok)
print(f"\n==== {passed}/{len(results)} PASS ====")
(TESTDIR / "standalone-test.log").write_text("\n".join(("PASS " if ok else "FAIL ") + n + ((" :: " + str(e)) if e else "") for n, ok, e in results) + f"\n\n{passed}/{len(results)} PASS\n", encoding="utf-8")
sys.exit(0 if passed == len(results) else 1)
