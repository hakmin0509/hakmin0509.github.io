/* K-펫 수출 브릿지 (K-Pet Export) — app.js v1
   단일 파일, 외부 의존성 없음. localStorage 키: kpet-export-v1 */
(function () {
  'use strict';
  var STANDALONE = (typeof window !== 'undefined' && window.KPET_STANDALONE === true);

  /* ───────────────────────── helpers ───────────────────────── */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function nf(n, d) {
    n = Number(n); if (!isFinite(n)) n = 0; d = d || 0;
    return n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function money(n, cur) {
    n = Number(n); if (!isFinite(n)) n = 0;
    var d = cur === 'JPY' || cur === 'KRW' ? 0 : 2;
    return cur + ' ' + nf(n, d);
  }
  function krw(n) { return 'KRW ' + nf(Math.round(Number(n) || 0)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(base, saved) {
    if (!saved || typeof saved !== 'object') return clone(base);
    var out = clone(base);
    Object.keys(saved).forEach(function (k) {
      if (saved[k] && typeof saved[k] === 'object' && !Array.isArray(saved[k]) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
        out[k] = merge(out[k], saved[k]);
      } else if (saved[k] !== undefined) {
        out[k] = saved[k];
      }
    });
    return out;
  }
  function setPath(path, val) {
    var parts = path.split('.'), o = state;
    for (var i = 0; i < parts.length - 1; i++) o = o[parts[i]];
    o[parts[parts.length - 1]] = val;
  }
  function copyText(text, okMsg, failMsg) {
    function done(ok) { toast(ok ? okMsg : failMsg); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.top = '-1000px';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta); done(ok);
      } catch (e) { done(false); }
    }
  }
  var toastTimer = null;
  function toast(msg) {
    var el = $('#toast'); if (!el) return;
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2200);
  }

  /* ───────────────────────── icons ───────────────────────── */
  var ICON = {
    bridge: '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><g fill="currentColor"><ellipse cx="16" cy="12.4" rx="4.7" ry="4"/><ellipse cx="9.3" cy="8.7" rx="2.2" ry="2.8" transform="rotate(-18 9.3 8.7)"/><ellipse cx="13.4" cy="5.6" rx="2.1" ry="2.8" transform="rotate(-6 13.4 5.6)"/><ellipse cx="18.6" cy="5.6" rx="2.1" ry="2.8" transform="rotate(6 18.6 5.6)"/><ellipse cx="22.7" cy="8.7" rx="2.2" ry="2.8" transform="rotate(18 22.7 8.7)"/></g><rect x="3.5" y="18" width="25" height="2.5" rx="1.25" fill="currentColor"/><path d="M5.6 20.5v6.2M26.4 20.5v6.2" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M6.8 26.7c2.6-5.4 15.8-5.4 18.4 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/><path d="M10 13h6M10 17h6"/></svg>',
    calc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8.5 7.5h7"/><path d="M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01" stroke-width="2.2"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8 12.2l2.8 2.8 5.2-5.8"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 5.5A2.5 2.5 0 017 3h13v15.5H7a2.5 2.5 0 00-2.5 2.5z"/><path d="M4.5 19a2.5 2.5 0 012.5-2.5H20"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="12" rx="2"/><path d="M5 15V5a2 2 0 012-2h8"/></svg>',
    print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v7H7z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.4v.2"/></svg>'
  };

  /* ───────────────────────── data: papers ───────────────────────── */
  var PAPERS = [
    {
      id: 'mateo', cats: ['dental'], year: 2020, short: 'Mateo et al. (2020)',
      authorsFull: 'Mateo A, Torre C, Crusafont J, Sallas A, Jeusette IC',
      title: 'Evaluation of Efficacy of a Dental Chew to Reduce Gingivitis, Dental Plaque, Calculus, and Halitosis in Toy Breed Dogs',
      journal: 'Journal of Veterinary Dentistry', doi: '10.1177/0898756420926766',
      cite: 'Mateo A, Torre C, Crusafont J, Sallas A, Jeusette IC. Evaluation of Efficacy of a Dental Chew to Reduce Gingivitis, Dental Plaque, Calculus, and Halitosis in Toy Breed Dogs. J Vet Dent. 2020. doi:10.1177/0898756420926766',
      finding: {
        en: 'A dental chew with mechanical and chemical action reduced gingivitis, plaque, calculus and breath odour in toy-breed dogs when given once daily.',
        ja: '機械的清掃と化学成分を併せ持つデンタルガムを1日1個与えると、小型犬の歯肉炎・歯垢・歯石・口臭が有意に減少した。',
        ko: '기계적 세정과 화학 성분을 함께 갖춘 덴탈껌을 하루 1개 급여하면 소형견의 치은염·치태·치석·구취가 유의하게 줄었다.'
      },
      detail: {
        en: {
          design: 'Crossover trial in 17 toy-breed dogs (8 Yorkshire terriers, 9 Chihuahuas); one chew per day, scored at 4 and 9 weeks against a no-chew period.',
          result: 'Gingivitis fell about 20% and breath volatile sulfur compounds about 19%; plaque and calculus were also significantly lower. A breed effect was observed.',
          use: 'Primary efficacy citation for dental chews in toy breeds; it supports a "mechanical + chemical" formulation story.'
        },
        ja: {
          design: 'トイ犬種17頭（ヨークシャー・テリア8頭、チワワ9頭）のクロスオーバー試験。1日1個給与し、4週・9週で非給与期と比較。',
          result: '歯肉炎が約20%減、口内の揮発性硫黄化合物（VSC）が約19%減。歯垢・歯石も有意に低下し、犬種差も認められた。',
          use: '小型犬向けデンタルガムの主要な有効性根拠。「機械的＋化学的」配合の訴求に使える。'
        },
        ko: {
          design: '토이견 17마리(요크셔테리어 8, 치와와 9) 교차시험. 하루 1개 급여, 4주·9주 시점에 비급여 기간과 비교.',
          result: '치은염 약 20% 감소, 호기 휘발성 황화합물(VSC) 약 19% 감소. 치태·치석도 유의하게 낮아졌고 견종 차이도 관찰됐다.',
          use: "소형견 덴탈껌의 대표 효능 인용 근거. '기계적+화학적' 배합 설명에 쓴다."
        }
      }
    },
    {
      id: 'oba', cats: ['dental'], year: 2021, short: 'Oba et al. (2021)',
      authorsFull: 'Oba PM, Carroll MQ, Alexander C, Somrak AJ, Keating SCJ, Sage AM, Swanson KS',
      title: 'Dental chews positively shift the oral microbiota of adult dogs',
      journal: 'Journal of Animal Science', doi: '10.1093/jas/skab100',
      cite: 'Oba PM, Carroll MQ, Alexander C, et al. Dental chews positively shift the oral microbiota of adult dogs. J Anim Sci. 2021. doi:10.1093/jas/skab100',
      finding: {
        en: 'Dental chews lowered calculus and shifted the oral microbiota of adult dogs toward a healthier profile in a 4×4 Latin-square trial.',
        ja: 'デンタルガムは歯石を減らし、成犬の口腔マイクロバイオータをより好ましい構成へ変化させた。',
        ko: '덴탈껌이 치석을 줄이고 성견의 구강 마이크로바이오타를 더 건강한 쪽으로 변화시켰다.'
      },
      detail: {
        en: {
          design: '12 adult female beagles in a replicated 4×4 Latin square with 28-day periods: diet only vs three dental chews; dental scoring plus salivary, subgingival and supragingival microbiota sequencing.',
          result: 'All chews reduced calculus coverage, and oral microbiota composition shifted with chew feeding — evidence beyond mechanical cleaning alone.',
          use: 'Use to support oral-microbiome and calculus claims for dental chews.'
        },
        ja: {
          design: '成犬ビーグル雌12頭、4×4ラテン方格（28日×4期）。飼料のみと3種のデンタルガムを比較し、歯科スコアと唾液・歯肉縁下・縁上の細菌叢を解析。',
          result: 'すべてのガムで歯石被覆率が低下し、口腔細菌叢も変化。機械的清掃以外のマイクロバイオーム面の根拠になる。',
          use: 'デンタルガムの歯石・口腔フローラ訴求に引用。'
        },
        ko: {
          design: '성견 비글 암컷 12마리, 4×4 라틴스퀘어(28일×4기). 사료만과 덴탈껌 3종을 비교하고 치과 점수와 타액·치은연하·치은연상 미생물 군집을 시퀀싱.',
          result: '모든 덴탈껌에서 치석 피복률이 낮아지고 구강 미생물 조성이 달라졌다. 기계적 세정 외 마이크로바이옴 근거로 쓸 수 있다.',
          use: '덴탈껌의 치석·구강 마이크로바이옴 소구점에 인용.'
        }
      }
    },
    {
      id: 'ragetly', cats: ['joint', 'skin-indirect'], year: 2025, short: 'Ragetly et al. (2025)',
      authorsFull: 'Ragetly GR, Martins Â, Ober CA, Boiocchi S, Nicolas CS',
      title: 'Efficacy of a joint supplement containing eggshell membrane among other ingredients to improve the mobility of dogs with osteoarthritis: a multicenter double-blind randomized placebo-controlled study',
      journal: 'Frontiers in Veterinary Science', doi: '10.3389/fvets.2025.1561793',
      cite: 'Ragetly GR, Martins Â, Ober CA, Boiocchi S, Nicolas CS. Efficacy of a joint supplement containing eggshell membrane among other ingredients to improve the mobility of dogs with osteoarthritis: a multicenter double-blind randomized placebo-controlled study. Front Vet Sci. 2025. doi:10.3389/fvets.2025.1561793',
      finding: {
        en: 'A supplement containing eggshell membrane, krill omega-3, astaxanthin, hyaluronic acid and Boswellia improved mobility and pain scores in dogs with osteoarthritis over 90 days.',
        ja: '卵殻膜・クリルオメガ3・アスタキサンチン・ヒアルロン酸・ボスウェリアを含むサプリが、OA犬の可動性と疼痛スコアを90日間で改善した。',
        ko: '난각막·크릴 오메가-3·아스타잔틴·히알루론산·보스웰리아를 담은 관절 영양제가 90일간 OA 견의 가동성과 통증 점수를 개선했다.'
      },
      detail: {
        en: {
          design: 'Multicentre, double-blind, randomised, placebo-controlled study; 52 dogs with confirmed osteoarthritis (46 completed), 90 days of supplementation; owner questionnaires (CBPI, LOAD) and investigator clinical scores.',
          result: 'The supplement group improved significantly on CBPI pain severity, CBPI pain interference, LOAD, discomfort and clinical score, with significant differences from placebo on several parameters.',
          use: 'Key citation for eggshell-membrane joint formulas that also combine omega-3, astaxanthin, hyaluronic acid and Boswellia.'
        },
        ja: {
          design: '多施設・二重盲検・ランダム化・プラセボ対照試験。OA確定犬52頭（完了46頭）、90日間給与。飼い主評価（CBPI、LOAD）と獣医師の臨床スコアを評価。',
          result: 'サプリ群はCBPI疼痛強度・疼痛干渉、LOAD、不快感、臨床スコアが有意に改善し、複数項目でプラセボと有意差を示した。',
          use: '卵殻膜＋オメガ3＋アスタキサンチン＋ヒアルロン酸＋ボスウェリア配合の関節サプリの中心的根拠。'
        },
        ko: {
          design: '다기관 이중맹검 무작위 위약대조 시험. OA 확진견 52마리(완료 46마리), 90일 급여. 보호자 설문(CBPI·LOAD)과 연구자 임상 점수 평가.',
          result: '영양제군은 CBPI 통증 강도·통증 간섭, LOAD, 불편감, 임상 점수가 유의하게 개선됐고 여러 항목에서 위약과 유의한 차이를 보였다.',
          use: '난각막+오메가3+아스타잔틴+히알루론산+보스웰리아 관절 처방의 핵심 인용.'
        }
      }
    },
    {
      id: 'piccionello', cats: ['joint', 'skin-indirect'], year: 2026, short: 'Palumbo Piccionello et al. (2026)',
      authorsFull: 'Palumbo Piccionello A, Riccio V, Sassaroli S, Tredanari A, Ciabocco F, Galosi M, Fordellone M, Rossi G, Pilati N, Dini F',
      title: 'A randomized, double-blind, controlled study on the efficacy of an oral dietary supplement containing fish oil, ASU and phytotherapeutic extracts in canine osteoarthritis',
      journal: 'Frontiers in Veterinary Science', doi: '10.3389/fvets.2025.1693838',
      cite: 'Palumbo Piccionello A, Riccio V, Sassaroli S, et al. A randomized, double-blind, controlled study on the efficacy of an oral dietary supplement containing fish oil, ASU and phytotherapeutic extracts in canine osteoarthritis. Front Vet Sci. 2026. doi:10.3389/fvets.2025.1693838',
      finding: {
        en: 'A fish-oil, ASU and botanical supplement matched a COX-2 inhibitor (mavacoxib) for pain, lameness and synovial fluid quality in dogs with osteoarthritis.',
        ja: 'フィッシュオイル・ASU・植物抽出物配合サプリが、OA犬の疼痛・跛行・滑液性状でCOX-2阻害薬（マバコキシブ）と同等の成績だった。',
        ko: '생선유·ASU·식물추출물 관절 영양제가 OA 견에서 통증·파행·활액 상태 개선 효과가 COX-2 억제제(마바콕시브)와 비슷했다.'
      },
      detail: {
        en: {
          design: 'Randomised, double-blind controlled study in 20 dogs with osteoarthritis: group A received an oral supplement (fish oil, ASU, turmeric, devil\'s claw, Boswellia, willow bark, astaxanthin and others) for 90 days; group B received mavacoxib; follow-up to day 180.',
          result: 'The supplement was comparable to mavacoxib in reducing pain and lameness and improving synovial fluid quality, and sometimes superior.',
          use: 'Use when positioning a nutraceutical as an alternative or add-on to NSAID therapy — and state the small sample (20 dogs).'
        },
        ja: {
          design: 'OA犬20頭を対象にしたランダム化二重盲検比較試験。A群はフィッシュオイル・ASU・ウコン・デビルズクロー・ボスウェリア・ヤナギ樹皮・アスタキサンチン等を90日間、B群はマバコキシブ。180日まで追跡。',
          result: '疼痛・跛行の改善と滑液性状でマバコキシブに匹敵し、一部では上回る所見だった。',
          use: '非ステロイド薬の代替・併用として訴求する際の根拠。症例数20頭と小規模である点は明記する。'
        },
        ko: {
          design: 'OA 견 20마리 대상 무작위 이중맹검 대조시험. A군은 생선유·ASU·강황·데블스클로·보스웰리아·버드나무껍질·아스타잔틴 등을 90일, B군은 마바콕시브. 180일까지 추적.',
          result: '통증·파행 개선과 활액 품질에서 마바콕시브와 비슷했고 일부 항목은 더 나은 결과를 보였다.',
          use: 'NSAID 대체·보조로 포지셔닝할 때 인용. 표본 20마리의 소규모 연구임을 함께 밝힌다.'
        }
      }
    },
    {
      id: 'kampa', cats: ['joint'], year: 2023, short: 'Kampa et al. (2023)',
      authorsFull: 'Kampa N, Kaenkangploo D, Jitpean S, Srithunyarat T, Seesupa S, Hoisang S, Yongvanit K, Kamlangchai P, Tuchpramuk P, Lascelles BDX',
      title: 'Study of the effectiveness of glucosamine and chondroitin sulfate, marine based fatty acid compounds (PCSO-524 and EAB-277), and carprofen for the treatment of dogs with hip osteoarthritis: a prospective, block-randomized, double-blinded, placebo-controlled clinical trial',
      journal: 'Frontiers in Veterinary Science', doi: '10.3389/fvets.2023.1033188',
      cite: 'Kampa N, Kaenkangploo D, Jitpean S, et al. Study of the effectiveness of glucosamine and chondroitin sulfate, marine based fatty acid compounds (PCSO-524 and EAB-277), and carprofen for the treatment of dogs with hip osteoarthritis: a prospective, block-randomized, double-blinded, placebo-controlled clinical trial. Front Vet Sci. 2023. doi:10.3389/fvets.2023.1033188',
      finding: {
        en: 'In dogs with hip osteoarthritis, PCSO-524 and EAB-277 improved weight-bearing significantly vs placebo at 4–6 weeks; glucosamine/chondroitin did not.',
        ja: '股関節OA犬で、PCSO-524とEAB-277は4〜6週でプラセボより有意に体重支持を改善。グルコサミン・コンドロイチンは有意でなかった。',
        ko: '고관절 OA 견에서 PCSO-524와 EAB-277은 4~6주 시점에 위약보다 체중 지지를 유의하게 개선했다. 글루코사민·콘드로이친은 유의하지 않았다.'
      },
      detail: {
        en: {
          design: 'Prospective, block-randomised, double-blind, placebo-controlled trial; 75 owned dogs with hip osteoarthritis in five arms (PCSO-524, glucosamine + chondroitin sulfate, EAB-277, carprofen, placebo); peak vertical force (PVF) and orthopaedic scores at weeks 0, 2, 4, 6.',
          result: 'At weeks 4–6, PVF increases for PCSO-524, EAB-277 and carprofen were significant and greater than placebo and glucosamine; the glucosamine change sat between placebo and active groups.',
          use: 'Primary citation for marine fatty acid (PCSO-524) claims; also a fair reason to position glucosamine/chondroitin as a supporting ingredient.'
        },
        ja: {
          design: '前向き・ブロック無作為化・二重盲検・プラセボ対照試験。股関節OAの飼い犬75頭を5群（PCSO-524、グルコサミン＋コンドロイチン、EAB-277、カルプロフェン、プラセボ）に割付。0・2・4・6週でPVFと整形外科スコアを評価。',
          result: '4〜6週でPCSO-524群・EAB-277群・カルプロフェン群のPVF増加が有意で、プラセボ群・グルコサミン群より高かった。',
          use: '海洋脂肪酸（PCSO-524）訴求の主要根拠。グルコサミン・コンドロイチンを補助原料として位置づける根拠にもなる。'
        },
        ko: {
          design: '전향적 블록무작위·이중맹검·위약대조 시험. 고관절 OA 반려견 75마리를 5군(PCSO-524, 글루코사민+콘드로이친, EAB-277, 카프로펜, 위약)으로 배정. 0·2·4·6주에 PVF와 정형외과 점수 평가.',
          result: '4~6주에 PCSO-524·EAB-277·카프로펜군의 PVF 증가가 유의했고 위약·글루코사민군보다 컸다.',
          use: '해양 지방산(PCSO-524) 소구점의 주요 근거. 글루코사민·콘드로이친을 보조 원료로 두는 근거로도 쓴다.'
        }
      }
    }
  ];

  var REPOS = [
    {
      name: 'LiorMast/ULTRAPET', url: 'https://github.com/LiorMast/ULTRAPET', lang: 'TypeScript',
      desc: {
        en: 'Source of Ultra Pet Israel\'s B2B wholesale pet-food site: Hebrew-first RTL layout with an English version and plans for Russian and Arabic, built on static product and brand data.',
        ja: 'イスラエル「Ultra Pet Israel」のB2B卸サイト。ヘブライ語優先（RTL）＋英語版、露語・アラビア語を計画し、商品・ブランドの静的データで構成。',
        ko: '이스라엘 Ultra Pet Israel의 B2B 도매 펫푸드 사이트 소스. 히브리어 우선(RTL)에 영어 버전, 러시아어·아랍어를 계획한 다국어 정적 카탈로그 구조.'
      },
      used: {
        en: 'Multi-language catalog and wholesale enquiry flow for an export-facing pet product site.',
        ja: '輸出向けペット商品サイトの多言語カタログ・卸問い合わせ導線の参考。',
        ko: '수출용 펫 제품 사이트의 다국어 카탈로그와 도매 문의 흐름 참고.'
      }
    },
    {
      name: 'gavin8800/ascend-medtech-agent-skills', url: 'https://github.com/gavin8800/ascend-medtech-agent-skills', lang: 'Agent Skills / MCP',
      desc: {
        en: 'Official AI agent skills, AGENTS.md and MCP plugin for a Shanghai medtech supplier: hospital and veterinary equipment BOQ, FOB pricing and compliance workflows.',
        ja: '上海の医療機器サプライヤー向けAIエージェントスキル・AGENTS.md・MCPプラグイン。医療・獣医療機器のBOQ、FOB価格、コンプライアンス業務を扱う。',
        ko: '상하이 메드테크 공급사용 AI 에이전트 스킬·AGENTS.md·MCP 플러그인. 병원·수의 장비 BOQ, FOB 가격, 규제(compliance) 업무를 다룬다.'
      },
      used: {
        en: 'Structure for FOB pricing and compliance checklists in a B2B export workflow.',
        ja: 'B2B輸出フローにおけるFOB価格・コンプライアンス点検の構成を参考。',
        ko: 'B2B 수출 흐름의 FOB 가격·규제 체크리스트 구성 참고.'
      }
    },
    {
      name: 'Rel8ble/go4worldbusiness-scraper', url: 'https://github.com/Rel8ble/go4worldbusiness-scraper', lang: 'Scraper / API',
      desc: {
        en: 'Scraper and API for go4WorldBusiness B2B supplier and exporter leads by product keyword and country: company, website, business type, year founded, annual sales, verified documents, price and MOQ.',
        ja: 'go4WorldBusinessのB2Bサプライヤー・輸出業者リードを製品キーワードと国別に取得するスクレイパーAPI。会社情報、年商、認証書類、価格、MOQを含む。',
        ko: 'go4WorldBusiness의 B2B 공급사·수출업체 리드를 제품 키워드·국가별로 수집하는 스크래퍼·API. 회사·웹사이트·업종·설립연도·연매출·인증서류·가격·MOQ 필드를 제공.'
      },
      used: {
        en: 'How buyer and supplier leads are segmented by product keyword and country for outreach.',
        ja: '製品キーワード・国別にバイヤー／サプライヤーリードを整理する考え方を参考。',
        ko: '제품 키워드·국가별로 바이어·공급사 리드를 나누는 방식 참고.'
      }
    },
    {
      name: 'GeteieGroup/china-b2b-export-benchmarks', url: 'https://github.com/GeteieGroup/china-b2b-export-benchmarks', lang: 'CC-BY-4.0 data',
      desc: {
        en: '2027 China B2B export and 40HQ mixed-container supply-chain benchmarks: seven divisions, AQL 2.5 quality inspection and a DDP matrix.',
        ja: '2027年中国B2B輸出・40HQ混載コンテナのサプライチェーン基準。7部門、AQL 2.5検査、DDPマトリクスを収録。',
        ko: '2027 중국 B2B 수출·40HQ 혼적 컨테이너 공급망 벤치마크. 7개 부문, AQL 2.5 품질검사, DDP 매트릭스 수록.'
      },
      used: {
        en: 'Reference for container loading, AQL inspection and DDP cost thinking in the margin calculator notes.',
        ja: 'コンテナ積載・AQL検査・DDPコストの考え方をマージン計算の注記に反映。',
        ko: '컨테이너 적재·AQL 검사·DDP 원가 사고방식을 마진 계산기 안내에 반영.'
      }
    }
  ];

  /* ───────────────────────── data: ingredients ───────────────────────── */
  var INGREDIENTS = [
    { id: 'kelp', name: { ko: '해조분말 (Ascophyllum nodosum)', en: 'Brown seaweed (Ascophyllum nodosum)', ja: '海藻粉末（Ascophyllum nodosum）' }, why: {
      en: 'Marine ingredient traditionally used in dental chews for plaque control; pair it with a chew texture that gives mechanical cleaning.',
      ja: 'デンタルガムの歯垢ケアに伝統的に使われる海洋原料。噛む機械的清掃と併用する。',
      ko: '덴탈껌의 치석·치태 케어에 쓰이는 해양 원료. 씹는 기계적 세정과 함께 사용.'
    } },
    { id: 'catechin', name: { ko: '녹차 카테킨', en: 'Green tea catechin', ja: '緑茶カテキン' }, why: {
      en: 'Antioxidant polyphenol used in breath and oral-care formulations; supports the chemical side of a dental chew alongside mechanical chewing.',
      ja: '抗酸化ポリフェノール。口臭・口腔ケア配合に広く使われ、デンタルガムの化学的ケアを補強する。',
      ko: '항산화 폴리페놀. 구취·구강 케어 배합에 쓰이며 덴탈껌의 화학적 케어(치석 억제)를 보완.'
    } },
    { id: 'nem', name: { ko: '난각막 (NEM)', en: 'Eggshell membrane (NEM)', ja: '卵殻膜（NEM）' }, why: {
      en: 'Natural source of collagen, elastin and glycosaminoglycans; used in a 90-day randomised placebo-controlled joint supplement trial in dogs with osteoarthritis (Ragetly et al., 2025).',
      ja: 'コラーゲン・エラスチン・グリコサミノグリカンの天然源。変形性関節症犬を対象にした90日間ランダム化プラセボ対照試験の関節サプリに使用（Ragetly et al., 2025）。',
      ko: '콜라겐·엘라스틴·글리코사미노글리칸의 천연 공급원. 관절염(OA) 견 대상 90일 무작위·위약대조 관절 영양제 임상에 사용(Ragetly et al., 2025).'
    } },
    { id: 'pcso', name: { ko: 'PCSO-524 (녹색입홍합)', en: 'PCSO-524 (green-lipped mussel)', ja: 'PCSO-524（緑イガイ）' }, why: {
      en: 'Stabilised marine fatty acids from green-lipped mussel; a 6-week RCT in dogs with hip osteoarthritis showed significant peak vertical force improvement vs placebo (Kampa et al., 2023).',
      ja: '緑イガイ由来の安定化海洋脂肪酸。股関節OA犬の6週間RCTで、プラセボ比のピーク垂直力が有意に改善（Kampa et al., 2023）。',
      ko: '뉴질랜드 녹색입홍합 유래 안정화 해양 지방산. 고관절 OA 견 6주 RCT에서 위약 대비 최대 수직 하중이 유의하게 개선(Kampa et al., 2023).'
    } },
    { id: 'boswellia', name: { ko: '보스웰리아 추출물', en: 'Boswellia serrata extract', ja: 'ボスウェリア抽出物' }, why: {
      en: 'Boswellic acids used in veterinary joint formulations; included in two randomised canine osteoarthritis studies (Ragetly et al., 2025; Palumbo Piccionello et al., 2026).',
      ja: 'ボスウェル酸を主成分とする関節用原料。犬OAのランダム化試験2件の配合に採用（Ragetly et al., 2025; Palumbo Piccionello et al., 2026）。',
      ko: '보스웰산 계열 관절 원료. 견 OA 무작위 임상 2건의 관절 영양제 처방에 포함(Ragetly et al., 2025; Palumbo Piccionello et al., 2026).'
    } },
    { id: 'collagen', name: { ko: '콜라겐 펩타이드', en: 'Hydrolysed collagen peptides', ja: '加水分解コラーゲン' }, why: {
      en: 'Collagen peptides for connective-tissue support; eggshell-membrane collagen was evaluated in canine joint-mobility research (Ragetly et al., 2025).',
      ja: '結合組織のサポートを目的としたコラーゲンペプチド。卵殻膜コラーゲンは犬の関節可動性研究で評価（Ragetly et al., 2025）。',
      ko: '결합조직 지지를 위한 콜라겐 펩타이드. 난각막 유래 콜라겐이 견 관절 가동성 연구에서 평가(Ragetly et al., 2025).'
    } },
    { id: 'gs', name: { ko: '글루코사민·콘드로이친', en: 'Glucosamine + chondroitin sulfate', ja: 'グルコサミン・コンドロイチン' }, why: {
      en: 'Widely used chondroprotective pair; in a 6-week hip-OA RCT the change in peak vertical force was not significant vs placebo, so position it as a supporting ingredient (Kampa et al., 2023).',
      ja: '広く使われる軟骨保護成分。股関節OAの6週間RCTではピーク垂直力の変化がプラセボ比で有意でなかったため、補助原料として位置づける（Kampa et al., 2023）。',
      ko: '널리 쓰이는 연골 보호 성분. 고관절 OA 6주 RCT에서 최대 수직 하중 변화가 위약 대비 유의하지 않아 보조 원료로 배치 권장(Kampa et al., 2023).'
    } },
    { id: 'asu', name: { ko: '아보카도·대두 불검화물 (ASU)', en: 'Avocado/soybean unsaponifiables (ASU)', ja: 'アボカド・大豆不けん化物（ASU）' }, why: {
      en: 'Part of a fish-oil and botanical supplement evaluated against mavacoxib in canine osteoarthritis (Palumbo Piccionello et al., 2026).',
      ja: 'フィッシュオイル・植物抽出物配合サプリの成分として、犬OAでマバコキシブと比較評価（Palumbo Piccionello et al., 2026）。',
      ko: '생선유·식물추출물 관절 영양제의 구성 성분으로, 견 OA에서 마바콕시브와 비교 평가(Palumbo Piccionello et al., 2026).'
    } },
    { id: 'omega3', name: { ko: '오메가-3 (EPA/DHA)', en: 'Omega-3 (EPA/DHA)', ja: 'オメガ3（EPA/DHA）' }, why: {
      en: 'Anti-inflammatory marine fatty acids from fish oil or krill meal, used in the joint supplement arms of canine OA trials (Ragetly et al., 2025; Palumbo Piccionello et al., 2026).',
      ja: 'フィッシュオイルやクリルミール由来の抗炎症性脂肪酸。犬OA試験の関節サプリ群に使用（Ragetly et al., 2025; Palumbo Piccionello et al., 2026）。',
      ko: '생선유·크릴밀 유래 항염 지방산. 견 OA 임상의 관절 영양제군에 사용(Ragetly et al., 2025; Palumbo Piccionello et al., 2026).'
    } },
    { id: 'astaxanthin', name: { ko: '아스타잔틴', en: 'Astaxanthin (Haematococcus pluvialis)', ja: 'アスタキサンチン' }, why: {
      en: 'Carotenoid antioxidant included in the joint supplements evaluated in canine OA trials (Ragetly et al., 2025; Palumbo Piccionello et al., 2026).',
      ja: 'カロテノイド系抗酸化成分。犬OA試験の関節サプリに配合（Ragetly et al., 2025; Palumbo Piccionello et al., 2026）。',
      ko: '카로티노이드 항산화 성분. 견 OA 임상의 관절 영양제에 포함(Ragetly et al., 2025; Palumbo Piccionello et al., 2026).'
    } },
    { id: 'ha', name: { ko: '히알루론산', en: 'Hyaluronic acid', ja: 'ヒアルロン酸' }, why: {
      en: 'Joint-lubricating component included in the eggshell-membrane supplement studied in dogs with osteoarthritis (Ragetly et al., 2025).',
      ja: '関節の潤滑成分。卵殻膜配合サプリの成分として犬OA試験で評価（Ragetly et al., 2025）。',
      ko: '관절 윤활 성분. 난각막 관절 영양제의 구성 성분으로 견 OA 임상에서 평가(Ragetly et al., 2025).'
    } }
  ];

  /* ───────────────────────── data: country checklists ───────────────────────── */
  var COUNTRIES = {
    jp: {
      code: 'JP', name: { ko: '일본', en: 'Japan', ja: '日本' },
      basis: {
        ko: '애완동물사료안전법(愛玩動物用飼料安全法)',
        en: 'Act on Ensuring Safety and Quality of Feed for Companion Animals',
        ja: '愛玩動物用飼料の安全性の確保及び品質の改善に関する法律'
      },
      auth: { ko: '농림수산성(MAFF) · 세관 · 동물검역소', en: 'MAFF · Japan Customs · Animal Quarantine Service', ja: '農林水産省 · 税関 · 動物検疫所' },
      items: [
        { id: 'jp1', t: { ko: '수입·판매업 신고 (애완동물사료)', en: 'Importer/seller notification (companion animal feed)', ja: '輸入・販売業の届出（愛玩動物用飼料）' }, d: { ko: '일본에서 애완동물사료를 수입·판매하려면 MAFF에 사업 신고. 일본 측 수입업자와 역할 분담 확인.', en: 'Notify MAFF as a feed importer/seller in Japan; agree roles with the Japanese importer.', ja: '国内で輸入・販売する事業者は農林水産省へ届出。輸入者との役割分担を確認。' } },
        { id: 'jp2', t: { ko: '성분규격 적합 확인', en: 'Composition standards compliance', ja: '成分規格への適合確認' }, d: { ko: '애완동물사료 성분규격(원료·성분·제조방법 기준)에 맞는지 원료·배합표 검토. 금지 원료·허용 첨가물 확인.', en: 'Check the ingredient list and formula against Japanese feed composition standards and permitted additives.', ja: '原料・配合を成分規格（禁止原料・認可添加物を含む）と照合。' } },
        { id: 'jp3', t: { ko: '일본어 라벨 표기', en: 'Japanese-language labelling', ja: '日本語ラベル表示' }, d: { ko: '제품명·원재료명·원산지·유통기한·제조/수입업자명 등을 일본어로 표기.', en: 'Product name, ingredients, country of origin, best-before date, manufacturer/importer in Japanese.', ja: '名称・原材料名・原産国・賞味期限・製造/輸入業者名などを日本語で表示。' } },
        { id: 'jp4', t: { ko: '수입신고 및 검역 확인', en: 'Import declaration & quarantine check', ja: '輸入申告・検疫確認' }, d: { ko: '세관 수입신고(사전신고 가능)와 동물검역소의 사료 해당 여부·확인 절차 진행.', en: 'File the customs import declaration and confirm the feed status with the Animal Quarantine Service.', ja: '税関への輸入申告と、動物検疫所での飼料該当性・確認手続き。' } },
        { id: 'jp5', t: { ko: '원산지증명서 (한·일 EPA)', en: 'Certificate of origin (Korea–Japan EPA)', ja: '原産地証明書（日韓EPA）' }, d: { ko: '한·일 EPA 협정세율 적용용 원산지증명서 발급 가능 여부를 관세사와 확인.', en: 'Confirm with a customs broker whether a Korea–Japan EPA origin certificate applies.', ja: '日韓EPA協定税率の適用可否を通関業者と確認。' } },
        { id: 'jp6', t: { ko: '자유판매증명서(FSC) · 제조공장 증명', en: 'Free Sale Certificate (FSC) & factory documents', ja: '自由販売証明書（FSC）・工場証明' }, d: { ko: '한국 정부·기관 발급 FSC, 사업자등록·제조시설 증명서 준비.', en: 'Korean FSC, business registration and manufacturing facility documents.', ja: '韓国発行のFSC、事業者登録・製造施設の証明書を準備。' } },
        { id: 'jp7', t: { ko: '성분분석표(COA) · 제조공정도 · HACCP/GMP', en: 'Certificate of analysis (COA), process flow, HACCP/GMP', ja: '成分分析表（COA）・製造工程図・HACCP/GMP' }, d: { ko: '로트별 COA, 제조공정도, HACCP·GMP 등 공장 인증서 영문본.', en: 'Lot COA, process flow chart and HACCP/GMP certificates in English.', ja: 'ロット別COA、製造工程図、HACCP・GMP認証書（英訳）。' } },
        { id: 'jp8', t: { ko: '일본 수입업자 계약·라벨 검수', en: 'Japanese importer contract & label review', ja: '輸入者契約・ラベルレビュー' }, d: { ko: '통관·유통을 책임질 일본 측 수입업자와 계약하고 일본어 라벨을 최종 검수.', en: 'Contract the Japanese importer responsible for clearance and sales, and have labels reviewed.', ja: '通関・販売責任を負う輸入者と契約し、日本語ラベルの最終確認。' } }
      ]
    },
    th: {
      code: 'TH', name: { ko: '태국', en: 'Thailand', ja: 'タイ' },
      basis: { ko: '사료법(Feed Act B.E. 2558) · DLD 사료등록', en: 'Feed Act B.E. 2558 · DLD feed registration', ja: '飼料法（Feed Act B.E. 2558）・DLD飼料登録' },
      auth: { ko: '축산개발국(DLD) · 세관', en: 'Department of Livestock Development (DLD) · Customs', ja: '畜牧開発局（DLD）・税関' },
      items: [
        { id: 'th1', t: { ko: 'DLD 사료제품 등록', en: 'DLD feed product registration', ja: 'DLD飼料製品登録' }, d: { ko: '태국 축산개발국(DLD)에 사료 제품 등록(Feed Act B.E. 2558). 등록 전 사전 상담 권장.', en: 'Register the feed product with the DLD under the Feed Act B.E. 2558; consult DLD before filing.', ja: 'タイ畜牧開発局（DLD）に飼料製品を登録（Feed Act B.E. 2558）。事前相談が推奨。' } },
        { id: 'th2', t: { ko: '자유판매증명서(FSC)', en: 'Free Sale Certificate (FSC)', ja: '自由販売証明書（FSC）' }, d: { ko: '한국 정부·공인기관 발급 FSC 원본·영문본.', en: 'Original Korean FSC issued by an authorised body, in English.', ja: '韓国の公的機関が発行するFSC（英文）。' } },
        { id: 'th3', t: { ko: '성분분석표(COA)', en: 'Certificate of analysis (COA)', ja: '成分分析表（COA）' }, d: { ko: '공인기관 성분·영양·안전성 시험 성적서(로트별).', en: 'Accredited-lab test report for composition, nutrition and safety (lot-specific).', ja: '公的試験機関の成分・栄養・安全性試験成績書（ロット別）。' } },
        { id: 'th4', t: { ko: '제조공장 등록·GMP/HACCP', en: 'Factory registration, GMP/HACCP', ja: '工場登録・GMP/HACCP' }, d: { ko: '제조시설 등록증과 GMP·HACCP·ISO 22000 인증서.', en: 'Factory registration plus GMP/HACCP/ISO 22000 certificates.', ja: '工場登録証とGMP・HACCP・ISO 22000認証。' } },
        { id: 'th5', t: { ko: '태국어 라벨', en: 'Thai-language label', ja: 'タイ語ラベル' }, d: { ko: '제품명·성분·사용법·유통기한·원산지·수입자명을 태국어로 표기.', en: 'Product name, ingredients, directions, best-before, origin and importer in Thai.', ja: '名称・成分・使用方法・賞味期限・原産国・輸入者名をタイ語で記載。' } },
        { id: 'th6', t: { ko: '수입업자(사료 수입 허가 업체) 선정', en: 'Select a licensed feed importer', ja: '飼料輸入許可業者の選定' }, d: { ko: 'DLD 사료 수입 허가를 가진 현지 수입업자와 계약.', en: 'Contract a Thai importer holding a DLD feed import licence.', ja: 'DLDの飼料輸入許可を持つ現地輸入者と契約。' } },
        { id: 'th7', t: { ko: '원산지증명서 (Form AK)', en: 'Certificate of origin (Form AK)', ja: '原産地証明書（Form AK）' }, d: { ko: '한·아세안 FTA 협정관세 적용용 Form AK 발급.', en: 'Issue Form AK to claim AKFTA preferential duty.', ja: 'AKFTA協定税率用のForm AKを取得。' } },
        { id: 'th8', t: { ko: '통관 검사·시료 채취 대응', en: 'Customs inspection & sampling', ja: '通関検査・サンプリング対応' }, d: { ko: '통관 시 DLD 검사·시료 채취에 대비해 시료와 서류 사본 준비.', en: 'Keep spare samples and document copies ready for DLD inspection at import.', ja: '通関時のDLD検査・抜き取りに備え、サンプルと書類控えを用意。' } }
      ]
    },
    vn: {
      code: 'VN', name: { ko: '베트남', en: 'Vietnam', ja: 'ベトナム' },
      basis: { ko: 'MARD 사료 관리 규정 · 적합성 공시', en: 'MARD feed regulations · conformity declaration', ja: 'MARD飼料規制・適合公表' },
      auth: { ko: '농업농촌개발부(MARD) · 축산국 · 세관', en: 'MARD · Department of Livestock Production · Customs', ja: '農業農村開発省（MARD）・畜産局・税関' },
      items: [
        { id: 'vn1', t: { ko: 'MARD 사료 제품 등록·공시', en: 'MARD feed product registration / conformity declaration', ja: 'MARD飼料製品登録・適合公表' }, d: { ko: '베트남 농업농촌개발부(MARD) 규정에 따라 사료 제품 등록·적합성 공시.', en: 'Register the feed product and declare conformity under MARD rules.', ja: 'ベトナム農業農村開発省（MARD）の規定に従い飼料製品を登録・適合公表。' } },
        { id: 'vn2', t: { ko: '제품 표준·시험성적서(COA)', en: 'Product standard & test report (COA)', ja: '製品標準・試験成績書（COA）' }, d: { ko: '베트남 국가기준(QCVN)에 맞춘 제품 표준서와 공인 시험 성적서.', en: 'Product specification aligned to Vietnamese QCVN standards plus an accredited test report.', ja: 'ベトナム国家基準（QCVN）に沿った製品仕様書と公的試験成績書。' } },
        { id: 'vn3', t: { ko: '제조공장 인증 (GMP/HACCP/ISO 22000)', en: 'Factory certification (GMP/HACCP/ISO 22000)', ja: '工場認証（GMP/HACCP/ISO 22000）' }, d: { ko: '제조시설 등록·품질경영 인증서와 공장 실사 대비.', en: 'Factory registration and quality certificates; be ready for a facility audit.', ja: '工場登録・品質認証書を準備し、工場監査に備える。' } },
        { id: 'vn4', t: { ko: '베트남어 라벨', en: 'Vietnamese-language label', ja: 'ベトナム語ラベル' }, d: { ko: '제품명·성분·용도·유통기한·원산지·수입자 정보를 베트남어로 표기.', en: 'Product name, ingredients, use, best-before, origin and importer in Vietnamese.', ja: '名称・成分・用途・賞味期限・原産国・輸入者情報をベトナム語で表示。' } },
        { id: 'vn5', t: { ko: '수입업자 사료 경영 등록 확인', en: "Verify importer's feed business registration", ja: '輸入者の飼料経営登録を確認' }, d: { ko: '베트남 현지 수입업자의 사료 경영 등록·허가 보유 여부 확인.', en: 'Confirm the Vietnamese importer holds a valid feed business registration.', ja: '現地輸入者が有効な飼料経営登録を持つか確認。' } },
        { id: 'vn6', t: { ko: '원산지증명서 (Form VK)', en: 'Certificate of origin (Form VK)', ja: '原産地証明書（Form VK）' }, d: { ko: '한·베트남 FTA 협정관세용 Form VK 발급.', en: 'Issue Form VK for VKFTA preferential duty.', ja: '韓越FTA協定税率用のForm VKを取得。' } },
        { id: 'vn7', t: { ko: '수입 전 품질·검역 검사', en: 'Pre-import quality & quarantine inspection', ja: '輸入前の品質・検疫検査' }, d: { ko: '통관 전 사전 검역·품질 검사 신청 및 시료 대응.', en: 'Apply for pre-clearance quarantine and quality inspection; prepare samples.', ja: '通関前の検疫・品質検査を申請し、サンプルを用意。' } },
        { id: 'vn8', t: { ko: 'FSC·위생 증명', en: 'FSC & hygiene certificate', ja: 'FSC・衛生証明' }, d: { ko: '한국 발급 자유판매증명서와 위생·제조 증명서.', en: 'Korean Free Sale Certificate and hygiene/manufacturing certificates.', ja: '韓国発行の自由販売証明書と衛生・製造証明書。' } }
      ]
    },
    us: {
      code: 'US', name: { ko: '미국', en: 'USA', ja: '米国' },
      basis: { ko: 'FD&C Act · FDA CVM · AAFCO Model Regulations', en: 'FD&C Act · FDA CVM · AAFCO Model Regulations', ja: 'FD&C法・FDA CVM・AAFCOモデル規則' },
      auth: { ko: 'FDA CVM · CBP · 주(州) 사료 관리국', en: 'FDA CVM · CBP · state feed control officials', ja: 'FDA CVM・CBP・州飼料管理当局' },
      items: [
        { id: 'us1', t: { ko: 'FDA 식품시설 등록 (2년 갱신)', en: 'FDA food facility registration (renew every 2 years)', ja: 'FDA食品施設登録（2年ごと更新）' }, d: { ko: '제조시설을 FDA에 등록하고 짝수 해 10~12월 갱신.', en: 'Register the manufacturing facility with FDA and renew in the Oct–Dec window of even years.', ja: '製造施設をFDAに登録し、偶数年の10〜12月に更新。' } },
        { id: 'us2', t: { ko: '미국 대리인(US Agent) · Prior Notice', en: 'US Agent & Prior Notice', ja: '米国代理人（US Agent）・Prior Notice' }, d: { ko: '미국 내 대리인 지정, 선적별 수입 사전 통고(Prior Notice) 제출.', en: 'Appoint a US Agent and file Prior Notice for each shipment.', ja: '米国内代理人を選任し、船積ごとにPrior Noticeを提出。' } },
        { id: 'us3', t: { ko: '성분 적합성 (GRAS·AAFCO 정의)', en: 'Ingredient compliance (GRAS / AAFCO definitions)', ja: '原料適合性（GRAS・AAFCO定義）' }, d: { ko: '모든 성분이 GRAS, 승인 식품첨가물 또는 AAFCO 정의 원료인지 확인.', en: 'Confirm each ingredient is GRAS, an approved food additive, or an AAFCO-defined ingredient.', ja: '全原料がGRAS・認可食品添加物・AAFCO定義原料であることを確認。' } },
        { id: 'us4', t: { ko: 'AAFCO 라벨링', en: 'AAFCO labelling', ja: 'AAFCOラベリング' }, d: { ko: '제품명·보증성분(Guaranteed Analysis)·원재료명·순중량·제조자·급여법 표기.', en: 'Product name, Guaranteed Analysis, ingredient list, net weight, manufacturer and feeding directions.', ja: '名称・保証成分・原材料名・正味量・製造者・給与方法を表示。' } },
        { id: 'us5', t: { ko: '기능성 표방 문구 검토', en: 'Structure/function claim review', ja: '効能表現（Structure/Function claim）の確認' }, d: { ko: '질병 예방·치료 표현은 금지, 허용 범위의 기능 표현만 사용.', en: 'No disease prevention or treatment claims; keep to permitted structure/function language.', ja: '疾病の予防・治療表現は不可。許容される機能表現のみ使用。' } },
        { id: 'us6', t: { ko: 'FSMA 예방통제·cGMP', en: 'FSMA preventive controls & cGMP', ja: 'FSMA予防管理・cGMP' }, d: { ko: '제조시설의 FSMA 예방통제 계획과 cGMP 준수 자료.', en: 'Preventive-control plan and cGMP records for the facility.', ja: '施設のFSMA予防管理計画とcGMP記録。' } },
        { id: 'us7', t: { ko: '통관 서류 일체', en: 'Customs document set', ja: '通関書類一式' }, d: { ko: '상업송장·패킹리스트·FSC·COA·원산지증명서(KORUS).', en: 'Commercial invoice, packing list, FSC, COA and KORUS origin certificate.', ja: '商業送達書・パッキングリスト・FSC・COA・原産地証明書（KORUS）。' } },
        { id: 'us8', t: { ko: '주(州) 사료 등록·현지 유통 계약', en: 'State feed registration & distributor agreement', ja: '州飼料登録・販売契約' }, d: { ko: '판매할 주의 사료 등록 요건과 유통 파트너 계약을 확인.', en: 'Check state feed registration requirements and sign the distribution partner.', ja: '販売する州の飼料登録要件と流通契約を確認。' } }
      ]
    }
  };
  var COUNTRY_KEYS = ['jp', 'th', 'vn', 'us'];

  /* ───────────────────────── i18n: UI strings ───────────────────────── */
  var T = {
    ko: {
      brandSub: 'K-펫 수출 브릿지', introLinkLong: '소개 페이지', introLinkShort: '소개',
      'tab.brochure': 'B2B 제안서', 'tab.margin': '마진 계산기', 'tab.check': '국가 체크리스트', 'tab.ev': '근거·논문',
      'head.brochure.t': '수출용 1장 제품 제안서',
      'head.brochure.l': '카테고리·성분·MOQ·FOB 단가를 넣으면 임상 논문 근거가 자동으로 붙은 영문·일문·국문 B2B 제안서를 만듭니다. 원클릭 복사, A4 인쇄·PDF 저장까지.',
      'head.margin.t': 'FOB · 브로커 수수료 마진 계산기',
      'head.margin.l': '국내 공급가(KRW)에서 출발해 물류비와 제조사 마진을 얹은 FOB 단가, 바이어 도착 원가와 권장 판매가, 내 브로커 수수료 수익을 건당·월 반복 기준으로 계산합니다.',
      'head.check.t': '국가별 동물검역 · 사료등록 체크리스트',
      'head.check.l': '일본·태국·베트남·미국 수출에 필요한 서류를 하나씩 체크하고 진행률을 저장합니다. 하우스온 바이오 수출 연계로 바로 이어집니다.',
      'head.ev.t': '수출 제안서용 임상 논문 · 참고 오픈소스',
      'head.ev.l': '제안서 임상 근거로 쓰는 논문 5편(DOI)과 설계에 참고한 오픈소스 4종입니다. 상세를 열어 요약과 인용문을 복사할 수 있습니다.',
      'b.cat': '카테고리', 'b.cat.dental': '치석제거 덴탈껌', 'b.cat.dental.d': '치태·치석·구취 케어 — 씹는 기계적 세정 + 화학 성분',
      'b.cat.joint': '관절·슬개골 영양제', 'b.cat.joint.d': '관절 가동성·연골 지지 — 노령견·활동견',
      'b.cat.skin': '눈물자국·피부 케어', 'b.cat.skin.d': '눈물자국·피부장벽·항산화',
      'b.outLang': '제안서 출력 언어',
      'b.brand': '브랜드명', 'b.brand.ph': '예: PetWell',
      'b.product': '제품명', 'b.product.ph': '예: FreshSmile Dental Chew',
      'b.actives': '핵심 성분 (복수 선택)', 'b.custom.ph': '직접 입력 (예: L-theanine)', 'b.add': '추가',
      'b.moq': '최소주문량 MOQ (개)', 'b.fob': 'FOB 공급단가', 'b.currency': '통화',
      'b.unit': '단가 기준 단위', 'b.unit.ph': '예: 60 g pouch', 'b.shelf': '유통기한 (개월)',
      'b.vet': '수의사·연구소 개발 제품', 'b.yes': '예', 'b.no': '아니요',
      'b.vetName': '개발 수의사·연구소 (선택)', 'b.vetName.ph': '예: Dr. Park, ABC Veterinary Research Lab',
      'b.market': '타깃 수출국 (복수 선택)', 'b.company': '제조사 표기명 (선택)', 'b.company.ph': '비우면 "Korean Manufacturer"로 표기',
      'b.preview': 'A4 미리보기', 'b.copy': '텍스트 복사', 'b.print': 'A4 인쇄 / PDF',
      'b.toastCopy': '제안서 텍스트를 복사했습니다', 'b.toastCopyFail': '복사가 막혔습니다. 미리보기에서 직접 선택해 복사하세요',
      'b.remove': '삭제',
      'm.supply': '제조사 공급가 (KRW / 개)', 'm.unitLabel': '단가 기준 단위 (선택)', 'm.currency': '표시 통화',
      'm.usdRate': '환율 1 USD = (KRW)', 'm.jpyRate': '환율 100 JPY = (KRW)',
      'm.shipMode': '물류 방식', 'm.sea': '해상 20ft 컨테이너', 'm.air': '항공',
      'm.freight': '1회 선적 물류비 (KRW)', 'm.shipQty': '1회 선적 수량 (개)',
      'm.exporterMargin': '제조사 수출 마진 (%)', 'm.buyerMargin': '바이어 목표 마진 (%)',
      'm.retail': '바이어 목표 소비자가 (선택)', 'm.retailPh': '0이면 자동 계산',
      'm.commission': '브로커 수수료 (%)', 'm.commissionHint': '시장 관행 3~8%',
      'm.newBuyers': '월 신규 바이어 (건)', 'm.cycle': '재구매 주기 (개월)',
      'm.kpi.fob': 'FOB 단가', 'm.kpi.feeUnit': '단위당 브로커 수수료', 'm.kpi.feeOrder': '선적 1건 수수료', 'm.kpi.y12': '12개월 누적 수수료',
      'm.breakdown': '단가 구조 (1개 기준)', 'm.sim': '12개월 수수료 시뮬레이션',
      'm.th.item': '항목', 'm.th.value': '값',
      'm.r.supply': '제조사 공급가', 'm.r.freight': '물류비 배분 / 개', 'm.r.exporter': '제조사 수출 마진',
      'm.r.fobKrw': 'FOB 원화 환산', 'm.r.fobFx': 'FOB 단가 (수출 통화)',
      'm.r.landed': '바이어 도착 원가 (FOB + 물류)', 'm.r.retail': '바이어 판매가', 'm.r.buyerProfit': '바이어 마진',
      'm.r.orderFob': '선적 1건 FOB 금액', 'm.r.feePct': '브로커 수수료율', 'm.r.feeUnit': '개당 브로커 수수료', 'm.r.feeOrder': '선적 1건 브로커 수수료',
      'm.kpiSub.order': '선적 1건 FOB', 'm.kpiSub.feePct': 'FOB 대비', 'm.kpiSub.qty': '선적 수량', 'm.kpiSub.m12': '12개월 차 월 수수료',
      'm.chartTitle': '월별 브로커 수수료 (신규 바이어 + 재구매 주기 반영)',
      'm.warnCom': '브로커 수수료가 일반 범위(3~8%)를 벗어났습니다.', 'm.warnMargin': '바이어 마진이 25% 아래입니다. 판매가나 FOB를 조정해 보세요.',
      'm.badPrice': '바이어 판매가가 도착 원가보다 낮습니다. 금액을 확인하세요.',
      'm.note': 'FOB는 통상 운임·보험을 제외한 본선 인도 가격입니다. 물류비는 참고용 배분이며 실제 인코텀즈(EXW/FOB/CIF/DDP)와 관세·부가세는 별도입니다.',
      'm.note2': '환율은 직접 입력하는 참고값이며 실제 결제 환율과 다를 수 있습니다. 시뮬레이션은 매월 신규 바이어가 첫 발주하고 같은 바이어가 재구매 주기마다 재발주한다고 가정합니다.',
      'c.basis': '근거 법령', 'c.authority': '담당 기관', 'c.reset': '체크 초기화', 'c.resetToast': '체크리스트를 초기화했습니다',
      'c.doneOf': '완료', 'c.allDone': '모든 항목을 확인했습니다',
      'c.contact.t': '하우스온 바이오 수출 연계',
      'c.contact.d': '서류 준비·현지 수입업자 매칭·샘플 발송을 하우스온 바이오에서 함께 진행합니다. 체크 상태를 두고 전화로 문의하세요.',
      'c.tel': '전화', 'c.karrot': '당근 비즈프로필', 'c.call': '전화 걸기', 'c.copyId': '프로필 번호 복사',
      'c.copiedId': '당근 비즈프로필 번호(4295123)를 복사했습니다',
      'c.disclaimer': '각 국가 규정은 개정될 수 있습니다. 최종 서류와 표시는 현지 수입업자·관세사와 확인하세요.',
      'e.papers': '임상 논문 5편', 'e.papersLead': '제안서 임상 근거 섹션에 자동으로 들어가는 논문입니다. 초록 기준 요약이므로 인용 전 원문을 확인하세요.',
      'e.repos': '참고 오픈소스 4종', 'e.reposLead': '이 앱의 구성과 수출 실무 흐름을 설계할 때 참고한 공개 저장소입니다.',
      'e.open': '상세 보기', 'e.close': '닫기', 'e.design': '연구 설계', 'e.result': '결과', 'e.use': '제안서 활용',
      'e.cite': '인용문', 'e.copyCite': '인용문 복사', 'e.copiedCite': '인용문을 복사했습니다', 'e.openDoi': 'DOI 원문',
      'e.cat.dental': '덴탈', 'e.cat.joint': '관절', 'e.cat.skin': '눈물자국·피부(간접 근거)', 'e.cat.skin-indirect': '간접 근거',
      'e.used': '앱에 반영한 점',
      'foot.left': '© 2026 House On Bio · K-Pet Export Bridge', 'foot.right': '가입·서버 없이 브라우저에서만 동작합니다.'
    },
    en: {
      brandSub: 'K-Pet Export Bridge', introLinkLong: 'About this app', introLinkShort: 'About',
      'tab.brochure': 'B2B Proposal', 'tab.margin': 'Margin Calculator', 'tab.check': 'Country Checklist', 'tab.ev': 'Evidence & Papers',
      'head.brochure.t': 'One-page export product proposal',
      'head.brochure.l': 'Enter category, actives, MOQ and FOB price to build an English, Japanese or Korean B2B proposal with clinical citations attached automatically. Copy in one click, or print and save as A4 PDF.',
      'head.margin.t': 'FOB & broker commission calculator',
      'head.margin.l': 'From the Korean supply price (KRW), add the manufacturer export margin to get the FOB unit price, buyer landed cost and suggested retail price, and your broker commission per shipment and over 12 months of reorders.',
      'head.check.t': 'Animal quarantine & feed registration checklist by country',
      'head.check.l': 'Tick the documents needed for Japan, Thailand, Vietnam and the USA one by one and keep your progress. Hand over to House On Bio to move ahead.',
      'head.ev.t': 'Clinical papers & open-source references',
      'head.ev.l': 'Five DOI papers behind the proposal evidence section and four open repositories that informed the design. Open a paper to read the summary and copy the citation.',
      'b.cat': 'Category', 'b.cat.dental': 'Dental chew (plaque & tartar control)', 'b.cat.dental.d': 'Plaque, calculus and breath care — mechanical chewing + chemical actives',
      'b.cat.joint': 'Joint & patella supplement', 'b.cat.joint.d': 'Joint mobility and cartilage support — senior and active dogs',
      'b.cat.skin': 'Tear-stain & skin care', 'b.cat.skin.d': 'Tear staining, skin barrier, antioxidants',
      'b.outLang': 'Proposal output language',
      'b.brand': 'Brand name', 'b.brand.ph': 'e.g. PetWell',
      'b.product': 'Product name', 'b.product.ph': 'e.g. FreshSmile Dental Chew',
      'b.actives': 'Key actives (choose any)', 'b.custom.ph': 'Add your own (e.g. L-theanine)', 'b.add': 'Add',
      'b.moq': 'Minimum order (MOQ, units)', 'b.fob': 'FOB unit price', 'b.currency': 'Currency',
      'b.unit': 'Price basis unit', 'b.unit.ph': 'e.g. 60 g pouch', 'b.shelf': 'Shelf life (months)',
      'b.vet': 'Veterinarian / research-institute developed', 'b.yes': 'Yes', 'b.no': 'No',
      'b.vetName': 'Veterinarian / institute (optional)', 'b.vetName.ph': 'e.g. Dr. Park, ABC Veterinary Research Lab',
      'b.market': 'Target export markets (choose any)', 'b.company': 'Manufacturer display name (optional)', 'b.company.ph': 'Leave blank for "Korean Manufacturer"',
      'b.preview': 'A4 preview', 'b.copy': 'Copy text', 'b.print': 'Print A4 / PDF',
      'b.toastCopy': 'Proposal text copied', 'b.toastCopyFail': 'Copy was blocked. Select the preview text and copy it manually.',
      'b.remove': 'Remove',
      'm.supply': 'Manufacturer supply price (KRW / unit)', 'm.unitLabel': 'Price basis unit (optional)', 'm.currency': 'Display currency',
      'm.usdRate': 'FX 1 USD = (KRW)', 'm.jpyRate': 'FX 100 JPY = (KRW)',
      'm.shipMode': 'Freight mode', 'm.sea': 'Sea, 20ft container', 'm.air': 'Air',
      'm.freight': 'Freight cost per shipment (KRW)', 'm.shipQty': 'Units per shipment',
      'm.exporterMargin': 'Manufacturer export margin (%)', 'm.buyerMargin': 'Buyer target margin (%)',
      'm.retail': 'Buyer target retail price (optional)', 'm.retailPh': '0 = calculate automatically',
      'm.commission': 'Broker commission (%)', 'm.commissionHint': 'Market practice 3–8%',
      'm.newBuyers': 'New buyers per month (orders)', 'm.cycle': 'Reorder cycle (months)',
      'm.kpi.fob': 'FOB unit price', 'm.kpi.feeUnit': 'Broker fee per unit', 'm.kpi.feeOrder': 'Fee per shipment', 'm.kpi.y12': '12-month broker fees',
      'm.breakdown': 'Unit economics (per unit)', 'm.sim': '12-month fee simulation',
      'm.th.item': 'Item', 'm.th.value': 'Value',
      'm.r.supply': 'Manufacturer supply price', 'm.r.freight': 'Freight allocation / unit', 'm.r.exporter': 'Manufacturer export margin',
      'm.r.fobKrw': 'FOB in KRW', 'm.r.fobFx': 'FOB unit price (export currency)',
      'm.r.landed': 'Buyer landed cost (FOB + freight)', 'm.r.retail': 'Buyer retail price', 'm.r.buyerProfit': 'Buyer margin',
      'm.r.orderFob': 'FOB value per shipment', 'm.r.feePct': 'Broker commission rate', 'm.r.feeUnit': 'Broker fee per unit', 'm.r.feeOrder': 'Broker fee per shipment',
      'm.kpiSub.order': 'FOB per shipment', 'm.kpiSub.feePct': 'of FOB', 'm.kpiSub.qty': 'Shipment units', 'm.kpiSub.m12': 'Month-12 fee',
      'm.chartTitle': 'Monthly broker fees (new buyers + reorder cycle)',
      'm.warnCom': 'Commission is outside the usual 3–8% range.', 'm.warnMargin': 'Buyer margin is below 25%. Adjust the retail price or FOB.',
      'm.badPrice': 'The buyer retail price is below landed cost. Check the amount.',
      'm.note': 'FOB normally excludes freight and insurance. Freight here is an indicative allocation; the actual Incoterm (EXW/FOB/CIF/DDP), duties and taxes are handled separately.',
      'm.note2': 'The FX rate is a reference value you enter yourself. The simulation assumes new buyers place a first order each month and reorder every cycle months.',
      'c.basis': 'Legal basis', 'c.authority': 'Authority', 'c.reset': 'Reset checklist', 'c.resetToast': 'Checklist reset',
      'c.doneOf': 'done', 'c.allDone': 'All items checked',
      'c.contact.t': 'House On Bio export support',
      'c.contact.d': 'House On Bio handles document preparation, local importer matching and sample dispatch. Call with your checklist status.',
      'c.tel': 'Phone', 'c.karrot': 'Karrot Biz Profile', 'c.call': 'Call', 'c.copyId': 'Copy profile number',
      'c.copiedId': 'Karrot Biz Profile number (4295123) copied',
      'c.disclaimer': 'Regulations change. Confirm final documents and labelling with the local importer or customs broker.',
      'e.papers': 'Five clinical papers', 'e.papersLead': 'These papers feed the clinical evidence section of the proposal automatically. Summaries are based on abstracts — check the original before citing.',
      'e.repos': 'Four open-source references', 'e.reposLead': 'Public repositories that informed the structure and export workflow of this app.',
      'e.open': 'Details', 'e.close': 'Close', 'e.design': 'Study design', 'e.result': 'Results', 'e.use': 'Use in the proposal',
      'e.cite': 'Citation', 'e.copyCite': 'Copy citation', 'e.copiedCite': 'Citation copied', 'e.openDoi': 'Open DOI',
      'e.cat.dental': 'Dental', 'e.cat.joint': 'Joint', 'e.cat.skin': 'Tear-stain & skin (indirect)', 'e.cat.skin-indirect': 'Indirect evidence',
      'e.used': 'What it informed',
      'foot.left': '© 2026 House On Bio · K-Pet Export Bridge', 'foot.right': 'Runs entirely in the browser — no sign-up, no server.'
    },
    ja: {
      brandSub: 'K-Pet 輸出ブリッジ', introLinkLong: '紹介ページ', introLinkShort: '紹介',
      'tab.brochure': 'B2B提案書', 'tab.margin': 'マージン計算', 'tab.check': '国別チェック', 'tab.ev': '根拠・論文',
      'head.brochure.t': '輸出用1ページ製品提案書',
      'head.brochure.l': 'カテゴリ・成分・MOQ・FOB価格を入れると、臨床文献の根拠が自動で付いた英語・日本語・韓国語のB2B提案書を作成します。ワンクリックコピー、A4印刷・PDF保存まで。',
      'head.margin.t': 'FOB・ブローカー手数料マージン計算',
      'head.margin.l': '韓国の供給価格（KRW）から物流費とメーカー輸出マージンを加えたFOB単価、バイヤーの着地原価と推奨小売価格、ブローカー手数料の収益を1件あたり・月次のリピート前提で計算します。',
      'head.check.t': '国別の動物検疫・飼料登録チェックリスト',
      'head.check.l': '日本・タイ・ベトナム・米国への輸出に必要な書類を1つずつチェックし、進捗を保存します。House On Bioの輸出サポートへそのままつながります。',
      'head.ev.t': '提案書用の臨床論文・参考オープンソース',
      'head.ev.l': '提案書の臨床根拠に使う論文5本（DOI）と、設計の参考にしたオープンソース4件です。詳細を開いて要約と引用文をコピーできます。',
      'b.cat': 'カテゴリ', 'b.cat.dental': 'デンタルガム（歯垢・歯石ケア）', 'b.cat.dental.d': '歯垢・歯石・口臭ケア — 噛む機械的清掃＋化学成分',
      'b.cat.joint': '関節・膝蓋骨サプリ', 'b.cat.joint.d': '関節可動性・軟骨サポート — シニア犬・活動犬',
      'b.cat.skin': '涙やけ・皮膚ケア', 'b.cat.skin.d': '涙やけ・皮膚バリア・抗酸化',
      'b.outLang': '提案書の出力言語',
      'b.brand': 'ブランド名', 'b.brand.ph': '例：PetWell',
      'b.product': '製品名', 'b.product.ph': '例：FreshSmile Dental Chew',
      'b.actives': '主要成分（複数選択可）', 'b.custom.ph': '直接入力（例：L-テアニン）', 'b.add': '追加',
      'b.moq': '最小注文数量 MOQ（個）', 'b.fob': 'FOB供給単価', 'b.currency': '通貨',
      'b.unit': '単価の基準単位', 'b.unit.ph': '例：60 g パウチ', 'b.shelf': '賞味期限（か月）',
      'b.vet': '獣医師・研究機関の開発製品', 'b.yes': 'はい', 'b.no': 'いいえ',
      'b.vetName': '開発した獣医師・研究機関（任意）', 'b.vetName.ph': '例：Dr. Park, ABC Veterinary Research Lab',
      'b.market': '対象輸出先（複数可）', 'b.company': '製造者の表示名（任意）', 'b.company.ph': '空欄なら "Korean Manufacturer" と表示',
      'b.preview': 'A4プレビュー', 'b.copy': 'テキストをコピー', 'b.print': 'A4印刷 / PDF',
      'b.toastCopy': '提案書テキストをコピーしました', 'b.toastCopyFail': 'コピーがブロックされました。プレビューから直接選択してコピーしてください',
      'b.remove': '削除',
      'm.supply': 'メーカー供給価格（KRW / 個）', 'm.unitLabel': '単価の基準単位（任意）', 'm.currency': '表示通貨',
      'm.usdRate': '為替 1 USD = (KRW)', 'm.jpyRate': '為替 100 JPY = (KRW)',
      'm.shipMode': '物流方法', 'm.sea': '海上 20ft コンテナ', 'm.air': '航空',
      'm.freight': '1回の物流費（KRW）', 'm.shipQty': '1回の出荷数量（個）',
      'm.exporterMargin': 'メーカー輸出マージン (%)', 'm.buyerMargin': 'バイヤー目標マージン (%)',
      'm.retail': 'バイヤー目標小売価格（任意）', 'm.retailPh': '0なら自動計算',
      'm.commission': 'ブローカー手数料 (%)', 'm.commissionHint': '市場慣行 3〜8%',
      'm.newBuyers': '月間新規バイヤー（件）', 'm.cycle': 'リピート周期（か月）',
      'm.kpi.fob': 'FOB単価', 'm.kpi.feeUnit': '1個あたり手数料', 'm.kpi.feeOrder': '1出荷あたり手数料', 'm.kpi.y12': '12か月累計手数料',
      'm.breakdown': '単価構造（1個あたり）', 'm.sim': '12か月の手数料シミュレーション',
      'm.th.item': '項目', 'm.th.value': '値',
      'm.r.supply': 'メーカー供給価格', 'm.r.freight': '物流費の配賦 / 個', 'm.r.exporter': 'メーカー輸出マージン',
      'm.r.fobKrw': 'FOB ウォン換算', 'm.r.fobFx': 'FOB単価（輸出通貨）',
      'm.r.landed': 'バイヤー着地原価（FOB＋物流）', 'm.r.retail': 'バイヤー販売価格', 'm.r.buyerProfit': 'バイヤーマージン',
      'm.r.orderFob': '1出荷のFOB金額', 'm.r.feePct': 'ブローカー手数料率', 'm.r.feeUnit': '1個あたり手数料', 'm.r.feeOrder': '1出荷あたり手数料',
      'm.kpiSub.order': '1出荷のFOB', 'm.kpiSub.feePct': 'FOB比', 'm.kpiSub.qty': '出荷数量', 'm.kpiSub.m12': '12か月目の月額',
      'm.chartTitle': '月別ブローカー手数料（新規バイヤー＋リピート周期）',
      'm.warnCom': 'ブローカー手数料が一般的な範囲（3〜8%）を外れています。', 'm.warnMargin': 'バイヤーマージンが25%未満です。販売価格かFOBを調整してください。',
      'm.badPrice': 'バイヤー販売価格が着地原価を下回っています。金額を確認してください。',
      'm.note': 'FOBは通常、運賃・保険を除く本船渡し価格です。物流費は参考配賦であり、実際のインコタームズ（EXW/FOB/CIF/DDP）や関税・付加価値税は別途です。',
      'm.note2': '為替はご自身で入力する参考値です。シミュレーションは毎月新しいバイヤーが初回発注し、同じバイヤーが周期ごとに再発注すると仮定しています。',
      'c.basis': '根拠法令', 'c.authority': '所管機関', 'c.reset': 'チェックをリセット', 'c.resetToast': 'チェックリストをリセットしました',
      'c.doneOf': '完了', 'c.allDone': 'すべての項目を確認しました',
      'c.contact.t': 'House On Bio 輸出サポート',
      'c.contact.d': '書類準備・現地輸入者のマッチング・サンプル発送を House On Bio が伴走します。チェック状況を確認のうえお電話ください。',
      'c.tel': '電話', 'c.karrot': 'Karrot ビジネスプロフィール', 'c.call': '電話をかける', 'c.copyId': 'プロフィール番号をコピー',
      'c.copiedId': 'Karrot ビジネスプロフィール番号（4295123）をコピーしました',
      'c.disclaimer': '各国の規制は改定されることがあります。最終的な書類と表示は現地の輸入者・通関業者にご確認ください。',
      'e.papers': '臨床論文5本', 'e.papersLead': '提案書の臨床根拠セクションに自動で入る論文です。抄録に基づく要約なので、引用前に原文を確認してください。',
      'e.repos': '参考オープンソース4件', 'e.reposLead': '本アプリの構成と輸出実務の流れを設計するときに参考にした公開リポジトリです。',
      'e.open': '詳細を見る', 'e.close': '閉じる', 'e.design': '研究デザイン', 'e.result': '結果', 'e.use': '提案書での使い方',
      'e.cite': '引用文', 'e.copyCite': '引用文をコピー', 'e.copiedCite': '引用文をコピーしました', 'e.openDoi': 'DOI 原文',
      'e.cat.dental': 'デンタル', 'e.cat.joint': '関節', 'e.cat.skin': '涙やけ・皮膚（間接根拠）', 'e.cat.skin-indirect': '間接根拠',
      'e.used': 'アプリへの反映',
      'foot.left': '© 2026 House On Bio · K-Pet Export Bridge', 'foot.right': '登録・サーバー不要。ブラウザだけで動作します。'
    }
  };

  /* ───────────────────────── brochure dictionary ───────────────────────── */
  var BRO = {
    en: {
      docType: 'B2B Product Proposal', conf: 'Confidential — for buyer review',
      cat: { dental: 'Dental Chew', joint: 'Joint & Patella Supplement', skin: 'Tear-Stain & Skin Care' },
      tagline: {
        dental: 'Daily dental chew for plaque, calculus and breath control',
        joint: 'Functional joint formula for mobility and cartilage support',
        skin: 'Functional formula for tear-stain, skin-barrier and antioxidant care'
      },
      sec: { overview: 'Product Overview', actives: 'Key Actives & Rationale', evidence: 'Clinical Evidence', terms: 'Commercial Terms', reg: 'Regulatory Pathway', next: 'Next Step' },
      overview: {
        dental: '{brand} {product} is a dental chew developed for daily oral care in dogs. The chewing action provides mechanical cleaning while {actives} support chemical plaque control, helping to reduce plaque, calculus, gingivitis and bad breath.',
        joint: '{brand} {product} is a functional joint supplement formulated for dogs, including senior dogs and active breeds. {actives} support joint comfort, cartilage and mobility as part of a multimodal joint-care routine.',
        skin: '{brand} {product} is a functional supplement for dogs formulated around tear-stain, skin-barrier and antioxidant support. {actives} are selected to support skin health and normal tear staining in daily care.'
      },
      lab: { moq: 'MOQ', fob: 'FOB unit price', shelf: 'Shelf life', vet: 'Formulation', origin: 'Country of origin', maker: 'Manufacturer', markets: 'Target markets' },
      units: 'units', months: 'months', originVal: 'Republic of Korea', defaultMaker: 'Korean Manufacturer',
      defaultBrand: 'Brand', defaultProduct: 'Product',
      noActives: 'selected functional ingredients',
      noActivesLine: 'Active ingredients as declared by the manufacturer.',
      vetYes: 'Veterinarian-formulated — developed by {vet}', vetYesNoName: 'Veterinarian-formulated', vetNo: 'Standard formulation (not veterinarian-formulated)',
      customWhy: 'Active ingredient as declared by the manufacturer.',
      evNoteSkin: 'Note: no dedicated tear-stain or skin clinical trial is cited in this proposal. The evidence listed comes from joint and anti-inflammatory studies of the same ingredients and should be supported by a dedicated skin study.',
      nextStep: 'Request samples, COA and a full quotation.',
      contactWho: 'House On Bio · K-Pet Export Bridge', contactTel: 'Tel/WhatsApp 010-3001-4507', contactKarrot: 'Karrot Biz Profile 4295123',
      foot: 'Figures are indicative and subject to final quotation, exchange rate and regulatory confirmation. Cited studies are published third-party research on the ingredients, not claims about this specific product.'
    },
    ja: {
      docType: 'B2B 製品提案書', conf: '機密 — バイヤー検討用',
      cat: { dental: 'デンタルガム', joint: '関節・膝蓋骨サプリ', skin: '涙やけ・皮膚ケア' },
      tagline: {
        dental: '歯垢・歯石・口臭ケアの毎日デンタルガム',
        joint: '関節の可動性と軟骨をサポートする機能性関節サプリ',
        skin: '涙やけ・皮膚バリア・抗酸化ケアの機能性サプリ'
      },
      sec: { overview: '製品概要', actives: '主要成分と配合の根拠', evidence: '臨床エビデンス', terms: '取引条件', reg: '規制・輸入手続き', next: '次のステップ' },
      overview: {
        dental: '{brand} {product} は、犬の毎日の口腔ケアのために開発されたデンタルガムです。噛むことで機械的に歯面を清掃し、{actives} が化学的な歯垢ケアを補助して、歯垢・歯石・歯肉炎・口臭の軽減を助けます。',
        joint: '{brand} {product} は、シニア犬や活動量の多い犬を含む犬用の機能性関節サプリメントです。{actives} が関節の快適さ・軟骨・可動性をサポートします。',
        skin: '{brand} {product} は、涙やけ・皮膚バリア・抗酸化ケアを中心に設計した犬用機能性サプリメントです。{actives} が毎日のケアとして皮膚の健康と涙やけのケアをサポートします。'
      },
      lab: { moq: '最小注文数量（MOQ）', fob: 'FOB単価', shelf: '賞味期限', vet: '配合の開発', origin: '原産国', maker: '製造者', markets: '対象市場' },
      units: '個', months: 'か月', originVal: '大韓民国（韓国）', defaultMaker: '韓国製造者',
      defaultBrand: 'ブランド', defaultProduct: '製品名',
      noActives: '選定された機能性成分',
      noActivesLine: '有効成分は製造者の表示に基づきます。',
      vetYes: '獣医師開発 — {vet} による開発', vetYesNoName: '獣医師開発', vetNo: '標準配合（獣医師開発ではありません）',
      customWhy: '製造者が表示する有効成分です。',
      evNoteSkin: '注：涙やけ・皮膚に特化した臨床試験は本提案書では引用していません。掲載の根拠は同じ成分の関節・抗炎症研究からのもので、皮膚に特化した試験による補強が必要です。',
      nextStep: 'サンプル・COA・正式見積をご請求ください。',
      contactWho: 'House On Bio · K-Pet Export Bridge', contactTel: 'Tel/WhatsApp 010-3001-4507', contactKarrot: 'Karrot ビジネスプロフィール 4295123',
      foot: '数値は目安であり、最終見積・為替・規制確認により変動します。引用文献は原料に関する第三者研究であり、本製品の効能を保証するものではありません。'
    },
    ko: {
      docType: 'B2B 제품 제안서', conf: '대외비 — 바이어 검토용',
      cat: { dental: '덴탈껌', joint: '관절·슬개골 영양제', skin: '눈물자국·피부 케어' },
      tagline: {
        dental: '치태·치석·구취 케어 데일리 덴탈껌',
        joint: '관절 가동성과 연골을 돕는 기능성 관절 영양제',
        skin: '눈물자국·피부장벽·항산화 케어 기능성 영양제'
      },
      sec: { overview: '제품 개요', actives: '핵심 성분과 배합 근거', evidence: '임상 근거', terms: '거래 조건', reg: '규제·수입 절차', next: '다음 단계' },
      overview: {
        dental: '{brand} {product}은(는) 반려견의 매일 구강 케어를 위한 덴탈껌입니다. 씹는 동작이 기계적 세정을 하고, {actives}이(가) 화학적 치태 케어를 도와 치태·치석·치은염·구취 완화를 돕습니다.',
        joint: '{brand} {product}은(는) 노령견과 활동량이 많은 견을 포함한 반려견용 기능성 관절 영양제입니다. {actives}이(가) 관절 편안함·연골·가동성을 돕습니다.',
        skin: '{brand} {product}은(는) 눈물자국·피부장벽·항산화 케어를 중심으로 설계한 반려견용 기능성 영양제입니다. {actives}이(가) 피부 건강과 눈물자국 케어를 돕습니다.'
      },
      lab: { moq: '최소주문량(MOQ)', fob: 'FOB 공급단가', shelf: '유통기한', vet: '개발 주체', origin: '원산지', maker: '제조사', markets: '타깃 시장' },
      units: '개', months: '개월', originVal: '대한민국', defaultMaker: '국내 제조사',
      defaultBrand: '브랜드', defaultProduct: '제품명',
      noActives: '선택한 기능성 성분',
      noActivesLine: '유효 성분은 제조사 표시에 따릅니다.',
      vetYes: '수의사 개발 — {vet}', vetYesNoName: '수의사 개발 제품', vetNo: '일반 배합(수의사 개발 아님)',
      customWhy: '제조사가 표시한 기능성 성분입니다.',
      evNoteSkin: '참고: 눈물자국·피부 전용 임상시험은 이 제안서에 인용하지 않았습니다. 아래 근거는 같은 성분의 관절·항염 연구에서 가져온 것이므로 피부 전용 시험으로 보강이 필요합니다.',
      nextStep: '샘플·COA·정식 견적을 요청해 주세요.',
      contactWho: '하우스온 바이오 · K-펫 수출 브릿지', contactTel: '전화/WhatsApp 010-3001-4507', contactKarrot: '당근 비즈프로필 4295123',
      foot: '금액은 참고치이며 최종 견적·환율·규제 확인에 따라 달라집니다. 인용 논문은 원료에 대한 제3자 연구이며 본 제품의 효능을 보증하지 않습니다.'
    }
  };

  /* ───────────────────────── state ───────────────────────── */
  var PRESETS = {
    dental: { brand: 'PetWell', product: 'FreshSmile Dental Chew', unit: '60 g pouch', price: 3.8, currency: 'USD', moq: 3000, shelfLife: 24, actives: ['kelp', 'catechin'] },
    joint: { brand: 'PetWell', product: 'JointCare Plus', unit: '120 tablets (bottle)', price: 8.5, currency: 'USD', moq: 2000, shelfLife: 36, actives: ['nem', 'omega3', 'boswellia'] },
    skin: { brand: 'PetWell', product: 'ClearTear Skin Formula', unit: '90 soft chews (pouch)', price: 6.2, currency: 'USD', moq: 2000, shelfLife: 24, actives: ['omega3', 'collagen', 'astaxanthin'] }
  };
  var DEFAULTS = {
    lang: 'ko', tab: 'brochure',
    brochure: {
      category: 'dental', outLang: 'en',
      brand: 'PetWell', product: 'FreshSmile Dental Chew', actives: ['kelp', 'catechin'], custom: [],
      moq: 3000, price: 3.8, currency: 'USD', unit: '60 g pouch', shelfLife: 24,
      vet: true, vetName: '', markets: ['jp'], company: ''
    },
    margin: {
      supply: 6500, unitLabel: '60 g pouch', cur: 'USD', usdRate: 1380, jpyRate: 900,
      shipMode: 'sea', freight: 4500000, shipQty: 20000,
      exporterMargin: 15, buyerMargin: 35, retail: 0, commission: 5, newBuyers: 1, cycle: 2
    },
    lists: { jp: {}, th: {}, vn: {}, us: {} },
    country: 'jp'
  };
  var STORE_KEY = 'kpet-export-v1';
  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) return merge(DEFAULTS, JSON.parse(raw));
    } catch (e) {}
    return clone(DEFAULTS);
  }
  var state = loadState();
  function save() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {} }
  function t(k) { return (T[state.lang] && T[state.lang][k]) || T.ko[k] || k; }

  /* ───────────────────────── brochure model ───────────────────────── */
  function joinList(arr, L) {
    if (!arr.length) return '';
    if (arr.length === 1) return arr[0];
    if (L === 'en') return arr.slice(0, -1).join(', ') + ' and ' + arr[arr.length - 1];
    return arr.join(', ');
  }
  function activeIngredients() {
    var b = state.brochure, L = b.outLang, out = [];
    INGREDIENTS.forEach(function (g) {
      if (b.actives.indexOf(g.id) !== -1) out.push({ id: g.id, name: g.name[L] || g.name.en, why: g.why[L] || g.why.en });
    });
    (b.custom || []).forEach(function (c) {
      if (c && c.trim()) out.push({ id: 'c-' + c, name: c.trim(), why: BRO[L].customWhy });
    });
    return out;
  }
  function fmtPrice(price, cur) {
    price = Number(price) || 0;
    if (cur === 'JPY') return 'JPY ' + nf(price, 0);
    if (cur === 'KRW') return 'KRW ' + nf(price, 0);
    return 'USD ' + nf(price, price < 100 ? 2 : 2);
  }
  function brochureModel() {
    var b = state.brochure, L = BRO[b.outLang] ? b.outLang : 'en', B = BRO[L];
    var cat = PRESETS[b.category] ? b.category : 'dental';
    var act = activeIngredients();
    var brand = (b.brand || '').trim() || B.defaultBrand;
    var product = (b.product || '').trim() || B.defaultProduct;
    var actInline = joinList(act.map(function (a) { return a.name; }), L) || B.noActives;
    var overview = B.overview[cat].replace('{brand}', brand).replace('{product}', product).replace('{actives}', actInline);
    var papers;
    if (cat === 'dental') papers = PAPERS.filter(function (p) { return p.cats.indexOf('dental') !== -1; });
    else papers = PAPERS.filter(function (p) { return p.cats.indexOf('joint') !== -1; });
    var vetStr = b.vet ? (b.vetName && b.vetName.trim() ? B.vetYes.replace('{vet}', b.vetName.trim()) : B.vetYesNoName) : B.vetNo;
    var marketNames = (b.markets || []).filter(function (k) { return COUNTRIES[k]; }).map(function (k) { return COUNTRIES[k].name[L]; });
    var reg = (b.markets || []).filter(function (k) { return COUNTRIES[k]; }).map(function (k) {
      var c = COUNTRIES[k];
      return { market: c.name[L], docs: c.items.slice(0, 4).map(function (it) { return it.t[L]; }).join(' / ') };
    });
    var spec = [
      { k: B.lab.moq, v: nf(b.moq) + ' ' + B.units },
      { k: B.lab.fob, v: fmtPrice(b.price, b.currency) + ' / ' + ((b.unit || '').trim() || 'unit') },
      { k: B.lab.shelf, v: nf(b.shelfLife) + ' ' + B.months },
      { k: B.lab.vet, v: vetStr },
      { k: B.lab.origin, v: B.originVal },
      { k: B.lab.maker, v: (b.company || '').trim() || B.defaultMaker },
      { k: B.lab.markets, v: marketNames.join(', ') || '—' }
    ];
    return {
      lang: L, cat: cat, catLabel: B.cat[cat], brand: brand, product: product, tagline: B.tagline[cat],
      overview: overview, actives: act, papers: papers, evNote: cat === 'skin' ? B.evNoteSkin : '',
      spec: spec, reg: reg
    };
  }

  function sheetHTML(m) {
    var L = m.lang, B = BRO[L];
    var specItems = m.spec.map(function (s) {
      return '<div class="sh-spec-item"><div class="k">' + esc(s.k) + '</div><div class="v">' + esc(s.v) + '</div></div>';
    }).join('');
    var evHTML = m.papers.map(function (p) {
      return '<li><div class="ev-t">' + esc(p.title) + '</div>' +
        '<div class="ev-m">' + esc(p.short) + ' · ' + esc(p.journal) + ' · ' + p.year +
        ' · <a href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">doi:' + esc(p.doi) + '</a></div>' +
        '<div class="ev-f">' + esc(p.finding[L]) + '</div></li>';
    }).join('');
    var actHTML = m.actives.length
      ? m.actives.map(function (a) { return '<li><b>' + esc(a.name) + '</b> — ' + esc(a.why) + '</li>'; }).join('')
      : '<li>' + esc(B.noActivesLine) + '</li>';
    var regHTML = m.reg.map(function (r) {
      return '<tr><th>' + esc(r.market) + '</th><td>' + esc(r.docs) + '</td></tr>';
    }).join('');
    return '<article class="sheet" id="brochureSheet" aria-label="' + esc(B.docType) + '">' +
      '<div class="sh-top"><div class="sh-brand">' + ICON.bridge + '<span>K-PET EXPORT BRIDGE</span></div>' +
      '<div class="sh-tag">' + esc(B.docType) + ' · ' + esc(B.conf) + '</div></div>' +
      '<span class="sh-cat">' + esc(m.catLabel) + '</span>' +
      '<h2 class="sh-title">' + esc(m.brand + ' ' + m.product) + '</h2>' +
      '<p class="sh-sub">' + esc(m.tagline) + '</p>' +
      '<section class="sh-sec"><h3 class="sh-h">' + esc(B.sec.overview) + '</h3><p class="sh-p">' + esc(m.overview) + '</p></section>' +
      '<section class="sh-sec"><h3 class="sh-h">' + esc(B.sec.actives) + '</h3><ul class="sh-list">' + actHTML + '</ul></section>' +
      '<section class="sh-sec"><h3 class="sh-h">' + esc(B.sec.evidence) + '</h3><ul class="sh-ev">' + evHTML + '</ul>' +
      (m.evNote ? '<p class="sh-note">' + esc(m.evNote) + '</p>' : '') + '</section>' +
      '<section class="sh-sec"><h3 class="sh-h">' + esc(B.sec.terms) + '</h3><div class="sh-spec">' + specItems + '</div></section>' +
      (regHTML ? '<section class="sh-sec"><h3 class="sh-h">' + esc(B.sec.reg) + '</h3><table class="sh-table">' + regHTML + '</table></section>' : '') +
      '<div class="sh-contact"><div><div class="who">' + esc(B.contactWho) + '</div><div class="how">' + esc(B.nextStep) + '</div></div>' +
      '<div class="how">' + esc(B.contactTel) + '<br><b>' + esc(B.contactKarrot) + '</b></div></div>' +
      '<p class="sh-foot">' + esc(B.foot) + '</p>' +
      '</article>';
  }

  function brochureText(m) {
    var L = m.lang, B = BRO[L], out = [];
    out.push('K-PET EXPORT BRIDGE — ' + B.docType);
    out.push(B.conf);
    out.push('');
    out.push('[' + m.catLabel + ']');
    out.push(m.brand + ' ' + m.product);
    out.push(m.tagline);
    out.push('');
    out.push('■ ' + B.sec.overview);
    out.push(m.overview);
    out.push('');
    out.push('■ ' + B.sec.actives);
    if (m.actives.length) m.actives.forEach(function (a) { out.push('- ' + a.name + ': ' + a.why); });
    else out.push('- ' + B.noActivesLine);
    out.push('');
    out.push('■ ' + B.sec.evidence);
    m.papers.forEach(function (p) {
      out.push('- ' + p.short + '. ' + p.title + ' ' + p.journal + ' (' + p.year + '). https://doi.org/' + p.doi);
      out.push('  ' + p.finding[L]);
    });
    if (m.evNote) out.push(m.evNote);
    out.push('');
    out.push('■ ' + B.sec.terms);
    m.spec.forEach(function (s) { out.push('- ' + s.k + ': ' + s.v); });
    out.push('');
    if (m.reg.length) {
      out.push('■ ' + B.sec.reg);
      m.reg.forEach(function (r) { out.push('- ' + r.market + ': ' + r.docs); });
      out.push('');
    }
    out.push('■ ' + B.sec.next);
    out.push(B.nextStep);
    out.push(B.contactWho);
    out.push(B.contactTel + ' · ' + B.contactKarrot);
    out.push('');
    out.push(B.foot);
    return out.join('\n');
  }

  /* ───────────────────────── margin calc ───────────────────────── */
  function calcMargin() {
    var m = state.margin;
    var cur = m.cur === 'JPY' ? 'JPY' : 'USD';
    var fx = cur === 'USD' ? (Number(m.usdRate) > 0 ? Number(m.usdRate) : 1) : (Number(m.jpyRate) > 0 ? Number(m.jpyRate) / 100 : 1);
    var supply = Math.max(0, Number(m.supply) || 0);
    var qty = Math.max(1, Math.round(Number(m.shipQty) || 1));
    var freight = Math.max(0, Number(m.freight) || 0);
    var freightUnit = freight / qty;
    var em = Number(m.exporterMargin) || 0;
    var fobKrw = supply * (1 + em / 100);
    var fobFx = fobKrw / fx;
    var freightUnitFx = freightUnit / fx;
    var landed = fobFx + freightUnitFx;
    var retailFx, marginPct, manualRetail = Number(m.retail) > 0;
    if (manualRetail) {
      retailFx = Number(m.retail);
      marginPct = retailFx > 0 ? (retailFx - landed) / retailFx * 100 : 0;
    } else {
      marginPct = clamp(Number(m.buyerMargin) || 0, 0, 95);
      retailFx = landed / (1 - marginPct / 100);
    }
    var buyerProfit = retailFx - landed;
    var orderFob = fobFx * qty;
    var comPct = Number(m.commission) || 0;
    var feeUnit = fobFx * comPct / 100;
    var feeOrder = orderFob * comPct / 100;
    var nb = Math.max(0, Math.floor(Number(m.newBuyers) || 0));
    var cyc = Math.max(1, Math.floor(Number(m.cycle) || 1));
    var months = [], cum = 0;
    for (var i = 1; i <= 12; i++) {
      var orders = nb * (1 + Math.floor((i - 1) / cyc));
      var fee = orders * feeOrder;
      cum += fee;
      months.push({ i: i, orders: orders, fee: fee });
    }
    return {
      cur: cur, fx: fx, supply: supply, qty: qty, freight: freight, freightUnit: freightUnit,
      em: em, fobKrw: fobKrw, fobFx: fobFx, freightUnitFx: freightUnitFx, landed: landed,
      retailFx: retailFx, marginPct: marginPct, manualRetail: manualRetail, buyerProfit: buyerProfit,
      orderFob: orderFob, comPct: comPct, feeUnit: feeUnit, feeOrder: feeOrder,
      months: months, cum12: cum, month12Fee: months[11].fee, nb: nb, cyc: cyc
    };
  }
  function chartSVG(c) {
    var W = 360, H = 150, padL = 6, padR = 6, padB = 20, padT = 20, gap = 4;
    var max = Math.max.apply(null, c.months.map(function (x) { return x.fee; }).concat([1]));
    var bw = (W - padL - padR - gap * 11) / 12;
    var bars = c.months.map(function (x, idx) {
      var h = x.fee > 0 ? Math.max(3, (x.fee / max) * (H - padB - padT)) : 0;
      var bx = padL + idx * (bw + gap), by = H - padB - h;
      var last = idx === 11;
      var out = '<rect x="' + bx.toFixed(1) + '" y="' + by.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(h, 0).toFixed(1) + '" rx="3" fill="' + (last ? '#07503f' : '#0b6b58') + '"></rect>';
      out += '<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (H - 6) + '" font-size="9" text-anchor="middle" fill="#5f736c">' + x.i + '</text>';
      if (last && h > 0) out += '<text x="' + (bx + bw / 2).toFixed(1) + '" y="' + (by - 4).toFixed(1) + '" font-size="8.5" text-anchor="end" fill="#07503f" font-weight="700">' + esc(nf(x.fee, 0)) + '</text>';
      return out;
    }).join('');
    return '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(t('m.chartTitle')) + ' — ' + esc(t('m.kpi.y12')) + ' ' + esc(money(c.cum12, c.cur)) + '">' +
      '<text x="' + padL + '" y="11" font-size="9" fill="#5f736c">max ' + esc(money(max, c.cur)) + '</text>' + bars + '</svg>';
  }

  function marginFormHTML() {
    var m = state.margin, cur = m.cur === 'JPY' ? 'JPY' : 'USD';
    return '<div class="card">' +
      '<div class="row2">' +
        fldNum('mf-supply', t('m.supply'), 'margin.supply', m.supply, 100) +
        '<div class="field"><label for="mf-unitlabel">' + esc(t('m.unitLabel')) + '</label><input id="mf-unitlabel" type="text" data-bind="margin.unitLabel" value="' + esc(m.unitLabel) + '" maxlength="30"></div>' +
      '</div>' +
      '<div class="row2">' +
        '<div class="field"><span class="field-label">' + esc(t('m.currency')) + '</span><div class="seg" role="group" aria-label="' + esc(t('m.currency')) + '">' +
          '<button type="button" data-action="cur" data-cur="USD" aria-pressed="' + (cur === 'USD') + '">USD</button>' +
          '<button type="button" data-action="cur" data-cur="JPY" aria-pressed="' + (cur === 'JPY') + '">JPY</button></div></div>' +
        (cur === 'USD' ? fldNum('mf-usdrate', t('m.usdRate'), 'margin.usdRate', m.usdRate, 10) : fldNum('mf-jpyrate', t('m.jpyRate'), 'margin.jpyRate', m.jpyRate, 1)) +
      '</div>' +
      '<div class="field"><span class="field-label">' + esc(t('m.shipMode')) + '</span><div class="seg" role="group" aria-label="' + esc(t('m.shipMode')) + '">' +
        '<button type="button" data-action="shipmode" data-mode="sea" aria-pressed="' + (m.shipMode === 'sea') + '">' + esc(t('m.sea')) + '</button>' +
        '<button type="button" data-action="shipmode" data-mode="air" aria-pressed="' + (m.shipMode === 'air') + '">' + esc(t('m.air')) + '</button></div></div>' +
      '<div class="row2">' +
        fldNum('mf-freight', t('m.freight'), 'margin.freight', m.freight, 10000) +
        fldNum('mf-qty', t('m.shipQty'), 'margin.shipQty', m.shipQty, 100) +
      '</div>' +
      '<div class="row2">' +
        fldNum('mf-em', t('m.exporterMargin'), 'margin.exporterMargin', m.exporterMargin, 1) +
        fldNum('mf-bm', t('m.buyerMargin'), 'margin.buyerMargin', m.buyerMargin, 1) +
      '</div>' +
      '<div class="field"><label for="mf-retail">' + esc(t('m.retail')) + '</label><input id="mf-retail" type="number" min="0" step="0.1" inputmode="decimal" data-bind="margin.retail" data-num="1" value="' + esc(m.retail) + '" placeholder="' + esc(t('m.retailPh')) + '"></div>' +
      '<div class="field"><label for="mf-com">' + esc(t('m.commission')) + '</label><input id="mf-com" type="number" min="0" max="30" step="0.5" inputmode="decimal" data-bind="margin.commission" data-num="1" value="' + esc(m.commission) + '"><span class="hint">' + esc(t('m.commissionHint')) + '</span></div>' +
      '<div class="row2">' +
        fldNum('mf-nb', t('m.newBuyers'), 'margin.newBuyers', m.newBuyers, 1) +
        fldNum('mf-cyc', t('m.cycle'), 'margin.cycle', m.cycle, 1) +
      '</div>' +
      '</div>';
  }
  function fldNum(id, label, bind, val, step) {
    return '<div class="field"><label for="' + id + '">' + esc(label) + '</label>' +
      '<input id="' + id + '" type="number" min="0" step="' + (step || 1) + '" inputmode="decimal" data-bind="' + bind + '" data-num="1" value="' + esc(val) + '"></div>';
  }

  function marginResultsHTML() {
    var c = calcMargin(), m = state.margin, cur = c.cur;
    var warns = '';
    if (c.comPct < 3 || c.comPct > 8) warns += '<div class="note warn">' + ICON.info + '<span>' + esc(t('m.warnCom')) + '</span></div>';
    if (c.marginPct < 25) warns += '<div class="note warn">' + ICON.info + '<span>' + esc(t('m.warnMargin')) + '</span></div>';
    if (c.buyerProfit < 0) warns += '<div class="note bad">' + ICON.info + '<span>' + esc(t('m.badPrice')) + '</span></div>';

    function row(k, v, cls) { return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td>' + esc(k) + '</td><td class="num">' + esc(v) + '</td></tr>'; }

    var breakdown = '<div class="card"><div class="card-title">' + esc(t('m.breakdown')) + '</div><div class="table-scroll"><table class="data-table"><thead><tr><th>' + esc(t('m.th.item')) + '</th><th class="num">' + esc(t('m.th.value')) + '</th></tr></thead><tbody>' +
      row(t('m.r.supply'), krw(c.supply)) +
      row(t('m.r.freight'), krw(c.freightUnit)) +
      row(t('m.r.exporter'), c.em + '% · ' + krw(c.supply * c.em / 100)) +
      row(t('m.r.fobKrw'), krw(c.fobKrw)) +
      row(t('m.r.fobFx'), money(c.fobFx, cur)) +
      row(t('m.r.landed'), money(c.landed, cur)) +
      row(t('m.r.retail'), money(c.retailFx, cur)) +
      row(t('m.r.buyerProfit'), money(c.buyerProfit, cur) + ' (' + nf(c.marginPct, 1) + '%)') +
      row(t('m.r.orderFob'), money(c.orderFob, cur) + ' / ' + nf(c.qty) + ' ' + unitWord()) +
      row(t('m.r.feePct'), nf(c.comPct, 1) + '%') +
      row(t('m.r.feeOrder'), money(c.feeOrder, cur), 'total') +
      '</tbody></table></div></div>';

    return '<div class="kpis">' +
        '<div class="kpi"><div class="kpi-k">' + esc(t('m.kpi.fob')) + '</div><div class="kpi-v accent">' + esc(money(c.fobFx, cur)) + '</div><div class="kpi-s">' + esc(t('m.kpiSub.order')) + ' ' + esc(money(c.orderFob, cur)) + '</div></div>' +
        '<div class="kpi"><div class="kpi-k">' + esc(t('m.kpi.feeUnit')) + '</div><div class="kpi-v">' + esc(money(c.feeUnit, cur)) + '</div><div class="kpi-s">' + nf(c.comPct, 1) + '% ' + esc(t('m.kpiSub.feePct')) + '</div></div>' +
        '<div class="kpi"><div class="kpi-k">' + esc(t('m.kpi.feeOrder')) + '</div><div class="kpi-v">' + esc(money(c.feeOrder, cur)) + '</div><div class="kpi-s">' + esc(t('m.kpiSub.qty')) + ' ' + nf(c.qty) + '</div></div>' +
        '<div class="kpi"><div class="kpi-k">' + esc(t('m.kpi.y12')) + '</div><div class="kpi-v accent">' + esc(money(c.cum12, cur)) + '</div><div class="kpi-s">' + esc(t('m.kpiSub.m12')) + ' ' + esc(money(c.month12Fee, cur)) + '</div></div>' +
      '</div>' +
      (warns ? '<div>' + warns + '</div>' : '') +
      breakdown +
      '<div class="card"><div class="card-title">' + esc(t('m.sim')) + '</div><div class="card-desc">' + esc(t('m.chartTitle')) + '</div><div class="chart-wrap">' + chartSVG(c) + '</div>' +
      '<div class="note" style="margin-top:10px">' + ICON.info + '<span>' + esc(t('m.note2')) + '</span></div></div>' +
      '<div class="note">' + ICON.info + '<span>' + esc(t('m.note')) + '</span></div>';
  }
  function unitWord() {
    return state.lang === 'ko' ? '개' : (state.lang === 'ja' ? '個' : 'units');
  }

  function marginHTML() {
    return '<div class="margin-grid"><div>' + marginFormHTML() + '</div><div class="result-col" id="marginResults">' + marginResultsHTML() + '</div></div>';
  }

  /* ───────────────────────── brochure UI ───────────────────────── */
  function brochureFormHTML() {
    var b = state.brochure, L = state.lang;
    var cats = ['dental', 'joint', 'skin'];
    var chips = INGREDIENTS.map(function (g) {
      return '<label class="chip-check"><input type="checkbox" data-active="' + g.id + '"' + (b.actives.indexOf(g.id) !== -1 ? ' checked' : '') + '><span>' + esc(g.name[L] || g.name.en) + '</span></label>';
    }).join('');
    var custom = (b.custom || []).map(function (c, i) {
      return '<span class="custom-tag">' + esc(c) + '<button type="button" data-action="remove-custom" data-idx="' + i + '" aria-label="' + esc(t('b.remove')) + '">×</button></span>';
    }).join('');
    var markets = COUNTRY_KEYS.map(function (k) {
      return '<label class="chip-check"><input type="checkbox" data-market="' + k + '"' + (b.markets.indexOf(k) !== -1 ? ' checked' : '') + '><span>' + esc(COUNTRIES[k].name[L]) + '</span></label>';
    }).join('');
    return '<div class="card">' +
      '<div class="field"><span class="field-label">' + esc(t('b.cat')) + '</span>' +
        '<div class="cat-opts" role="radiogroup" aria-label="' + esc(t('b.cat')) + '">' +
        cats.map(function (c) {
          return '<button type="button" class="cat-opt" role="radio" aria-checked="' + (b.category === c) + '" data-action="cat" data-cat="' + c + '">' +
            '<span class="radio-dot"></span><span>' + esc(t('b.cat.' + c)) + '<small>' + esc(t('b.cat.' + c + '.d')) + '</small></span></button>';
        }).join('') + '</div></div>' +
      '<div class="field"><label for="bf-outlang">' + esc(t('b.outLang')) + '</label><select id="bf-outlang" data-bind="brochure.outLang" data-select="1">' +
        '<option value="en"' + (b.outLang === 'en' ? ' selected' : '') + '>English</option>' +
        '<option value="ja"' + (b.outLang === 'ja' ? ' selected' : '') + '>日本語</option>' +
        '<option value="ko"' + (b.outLang === 'ko' ? ' selected' : '') + '>한국어</option></select></div>' +
      '<div class="field"><label for="bf-brand">' + esc(t('b.brand')) + '</label><input id="bf-brand" type="text" data-bind="brochure.brand" value="' + esc(b.brand) + '" placeholder="' + esc(t('b.brand.ph')) + '" maxlength="40"></div>' +
      '<div class="field"><label for="bf-product">' + esc(t('b.product')) + '</label><input id="bf-product" type="text" data-bind="brochure.product" value="' + esc(b.product) + '" placeholder="' + esc(t('b.product.ph')) + '" maxlength="60"></div>' +
      '<div class="field"><span class="field-label">' + esc(t('b.actives')) + '</span><div class="chips">' + chips + '</div>' +
        (custom ? '<div class="custom-list">' + custom + '</div>' : '') +
        '<div class="custom-add"><input id="bf-custom" type="text" placeholder="' + esc(t('b.custom.ph')) + '" maxlength="40" aria-label="' + esc(t('b.custom.ph')) + '"><button type="button" class="btn btn-ghost btn-sm" data-action="add-custom">' + esc(t('b.add')) + '</button></div></div>' +
      '<div class="row2">' +
        '<div class="field"><label for="bf-moq">' + esc(t('b.moq')) + '</label><input id="bf-moq" type="number" min="0" step="100" inputmode="numeric" data-bind="brochure.moq" data-num="1" value="' + esc(b.moq) + '"></div>' +
        '<div class="field"><label for="bf-shelf">' + esc(t('b.shelf')) + '</label><input id="bf-shelf" type="number" min="1" step="1" inputmode="numeric" data-bind="brochure.shelfLife" data-num="1" value="' + esc(b.shelfLife) + '"></div>' +
      '</div>' +
      '<div class="field"><label for="bf-price">' + esc(t('b.fob')) + '</label><div class="row-price">' +
        '<input id="bf-price" type="number" min="0" step="0.01" inputmode="decimal" data-bind="brochure.price" data-num="1" value="' + esc(b.price) + '">' +
        '<select data-bind="brochure.currency" data-select="1" aria-label="' + esc(t('b.currency')) + '">' +
          '<option value="USD"' + (b.currency === 'USD' ? ' selected' : '') + '>USD</option>' +
          '<option value="JPY"' + (b.currency === 'JPY' ? ' selected' : '') + '>JPY</option>' +
          '<option value="KRW"' + (b.currency === 'KRW' ? ' selected' : '') + '>KRW</option></select></div></div>' +
      '<div class="field"><label for="bf-unit">' + esc(t('b.unit')) + '</label><input id="bf-unit" type="text" data-bind="brochure.unit" value="' + esc(b.unit) + '" placeholder="' + esc(t('b.unit.ph')) + '" maxlength="40"></div>' +
      '<div class="field"><span class="field-label">' + esc(t('b.vet')) + '</span><div class="seg" role="group" aria-label="' + esc(t('b.vet')) + '">' +
        '<button type="button" data-action="vet" data-vet="1" aria-pressed="' + (!!b.vet) + '">' + esc(t('b.yes')) + '</button>' +
        '<button type="button" data-action="vet" data-vet="0" aria-pressed="' + (!b.vet) + '">' + esc(t('b.no')) + '</button></div></div>' +
      (b.vet ? '<div class="field"><label for="bf-vetname">' + esc(t('b.vetName')) + '</label><input id="bf-vetname" type="text" data-bind="brochure.vetName" value="' + esc(b.vetName) + '" placeholder="' + esc(t('b.vetName.ph')) + '" maxlength="60"></div>' : '') +
      '<div class="field"><span class="field-label">' + esc(t('b.market')) + '</span><div class="markets">' + markets + '</div></div>' +
      '<div class="field" style="margin-bottom:0"><label for="bf-company">' + esc(t('b.company')) + '</label><input id="bf-company" type="text" data-bind="brochure.company" value="' + esc(b.company) + '" placeholder="' + esc(t('b.company.ph')) + '" maxlength="60"></div>' +
      '</div>';
  }
  function brochureHTML() {
    return '<div class="work-grid">' +
      '<div class="form-col">' + brochureFormHTML() + '</div>' +
      '<div class="preview-col">' +
        '<div class="preview-bar no-print"><span class="preview-note">' + esc(t('b.preview')) + '</span><span class="spacer"></span>' +
          '<button type="button" class="btn btn-ghost btn-sm" data-action="copy-brochure">' + ICON.copy + esc(t('b.copy')) + '</button>' +
          '<button type="button" class="btn btn-primary btn-sm" data-action="print">' + ICON.print + esc(t('b.print')) + '</button></div>' +
        '<div id="sheetHolder">' + sheetHTML(brochureModel()) + '</div>' +
      '</div></div>';
  }
  function updateBrochure() {
    var holder = $('#sheetHolder');
    if (holder) holder.innerHTML = sheetHTML(brochureModel());
  }

  /* ───────────────────────── checklist UI ───────────────────────── */
  function countryTabsHTML() {
    var L = state.lang;
    return COUNTRY_KEYS.map(function (k) {
      var c = COUNTRIES[k], done = 0;
      c.items.forEach(function (it) { if (state.lists[k] && state.lists[k][it.id]) done++; });
      return '<button type="button" class="country-tab" data-action="country" data-country="' + k + '" aria-pressed="' + (state.country === k) + '">' +
        '<span class="ct-code">' + c.code + '</span><span class="ct-name">' + esc(c.name[L]) + '</span><span class="ct-prog">' + done + '/' + c.items.length + '</span></button>';
    }).join('');
  }
  function checkCardHTML() {
    var k = COUNTRIES[state.country] ? state.country : 'jp', c = COUNTRIES[k], L = state.lang;
    var list = state.lists[k] || {};
    var done = 0;
    c.items.forEach(function (it) { if (list[it.id]) done++; });
    var total = c.items.length, pct = total ? Math.round(done / total * 100) : 0;
    return '<div class="card">' +
      '<div class="check-head"><h2>' + esc(c.name[L]) + '</h2><span class="auth">' + esc(t('c.basis')) + ': ' + esc(c.basis[L]) + ' · ' + esc(t('c.authority')) + ': ' + esc(c.auth[L]) + '</span></div>' +
      '<div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + done + '" aria-label="' + esc(t('c.doneOf')) + '"><i style="width:' + pct + '%"></i></div>' +
      '<div class="check-meta"><span>' + done + ' / ' + total + ' ' + esc(t('c.doneOf')) + ' · ' + pct + '%</span><span>' + (done === total && total > 0 ? esc(t('c.allDone')) : '') + '</span></div>' +
      '<div class="check-list">' + c.items.map(function (it) {
        return '<label class="check-item"><input type="checkbox" data-check="' + it.id + '"' + (list[it.id] ? ' checked' : '') + '><div><div class="ci-t">' + esc(it.t[L]) + '</div><div class="ci-d">' + esc(it.d[L]) + '</div></div></label>';
      }).join('') + '</div>' +
      '<div style="margin-top:12px" class="no-print"><button type="button" class="btn btn-ghost btn-sm" data-action="reset-country">' + esc(t('c.reset')) + '</button></div>' +
      '</div>';
  }
  function contactHTML() {
    return '<aside class="contact">' +
      '<h3>' + esc(t('c.contact.t')) + '</h3><p>' + esc(t('c.contact.d')) + '</p>' +
      '<div class="c-row"><span class="k">' + esc(t('c.tel')) + '</span><span class="v">010-3001-4507</span></div>' +
      '<div class="c-row"><span class="k">' + esc(t('c.karrot')) + '</span><span class="v">4295123</span></div>' +
      '<div class="contact-actions"><a class="btn btn-sm btn-white" href="tel:01030014507">' + ICON.phone + esc(t('c.call')) + '</a>' +
      '<button type="button" class="btn btn-sm btn-line" data-action="copy-id">' + ICON.copy + esc(t('c.copyId')) + '</button></div>' +
      '</aside>';
  }
  function checkHTML() {
    return '<div class="country-tabs" id="countryTabs">' + countryTabsHTML() + '</div>' +
      '<div class="check-layout"><div id="checkCard">' + checkCardHTML() + '</div>' +
      '<div>' + contactHTML() + '<div class="note" style="margin-top:12px">' + ICON.info + '<span>' + esc(t('c.disclaimer')) + '</span></div></div></div>';
  }
  function updateCheck() {
    var tabs = $('#countryTabs'), card = $('#checkCard');
    if (tabs) tabs.innerHTML = countryTabsHTML();
    if (card) card.innerHTML = checkCardHTML();
  }

  /* ───────────────────────── evidence UI ───────────────────────── */
  function paperBadge(p) {
    var cat = p.cats[0];
    if (cat === 'dental') return { text: t('e.cat.dental'), alt: false };
    if (cat === 'joint') return { text: t('e.cat.joint'), alt: false };
    return { text: t('e.cat.skin'), alt: true };
  }
  function evHTML() {
    var L = state.lang;
    var papers = PAPERS.map(function (p) {
      var bg = paperBadge(p);
      return '<article class="paper"><div class="paper-top"><span class="badge' + (bg.alt ? ' alt' : '') + '">' + esc(bg.text) + '</span><span class="badge year">' + p.year + '</span></div>' +
        '<h3>' + esc(p.title) + '</h3>' +
        '<p class="authors">' + esc(p.authorsFull) + '</p>' +
        '<p class="journal">' + esc(p.journal) + ' · ' + p.year + '</p>' +
        '<p class="finding">' + esc(p.finding[L]) + '</p>' +
        '<div class="paper-actions"><a class="doi-link" href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">doi:' + esc(p.doi) + '</a>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-action="open-paper" data-paper="' + p.id + '">' + esc(t('e.open')) + '</button></div></article>';
    }).join('');
    var repos = REPOS.map(function (r) {
      return '<div class="repo"><a class="repo-name" href="' + esc(r.url) + '" target="_blank" rel="noopener">' + esc(r.name) + '</a>' +
        '<p>' + esc(r.desc[L] || r.desc.en) + '</p>' +
        '<p class="used"><b>' + esc(t('e.used')) + ':</b> ' + esc(r.used[L] || r.used.en) + '</p></div>';
    }).join('');
    return '<div class="ev-grid"><div><div class="card-title">' + esc(t('e.papers')) + '</div><p class="card-desc">' + esc(t('e.papersLead')) + '</p>' + papers + '</div>' +
      '<aside class="card"><div class="card-title">' + esc(t('e.repos')) + '</div><p class="card-desc">' + esc(t('e.reposLead')) + '</p>' + repos + '</aside></div>';
  }

  var dlg = null;
  function ensureDialog() {
    if (dlg) return dlg;
    dlg = document.createElement('dialog');
    dlg.className = 'ev-modal';
    document.body.appendChild(dlg);
    return dlg;
  }
  function openPaper(id) {
    var p = PAPERS.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    var L = state.lang, d = p.detail[L] || p.detail.en, bg = paperBadge(p);
    var el = ensureDialog();
    el.innerHTML = '<div class="modal-in"><button type="button" class="modal-close" data-action="close-modal" aria-label="' + esc(t('e.close')) + '">×</button>' +
      '<div class="paper-top"><span class="badge' + (bg.alt ? ' alt' : '') + '">' + esc(bg.text) + '</span><span class="badge year">' + p.year + '</span></div>' +
      '<h2>' + esc(p.title) + '</h2>' +
      '<p class="m-meta">' + esc(p.authorsFull) + ' · ' + esc(p.journal) + ' · ' + p.year + '</p>' +
      '<div class="m-sec"><h4>' + esc(t('e.design')) + '</h4><p>' + esc(d.design) + '</p></div>' +
      '<div class="m-sec"><h4>' + esc(t('e.result')) + '</h4><p>' + esc(d.result) + '</p></div>' +
      '<div class="m-sec"><h4>' + esc(t('e.use')) + '</h4><p>' + esc(d.use) + '</p></div>' +
      '<div class="m-sec"><h4>' + esc(t('e.cite')) + '</h4><p class="m-cite">' + esc(p.cite) + '</p></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-sm btn-ghost" data-action="copy-cite" data-paper="' + p.id + '">' + ICON.copy + esc(t('e.copyCite')) + '</button>' +
      '<a class="btn btn-sm btn-primary" href="https://doi.org/' + esc(p.doi) + '" target="_blank" rel="noopener">' + esc(t('e.openDoi')) + '</a></div></div>';
    if (el.showModal) { if (!el.open) el.showModal(); } else { el.setAttribute('open', ''); }
  }

  /* ───────────────────────── shell & render ───────────────────────── */
  function topbarHTML() {
    var L = state.lang;
    return '<header class="topbar"><div class="topbar-in">' +
      '<div class="brand"><span class="brand-mark">' + ICON.bridge + '</span>' +
      '<div class="brand-text"><div class="brand-name">K-Pet Export</div><div class="brand-sub">' + esc(t('brandSub')) + '</div></div></div>' +
      '<span class="topbar-spacer"></span>' +
      '<div class="lang-switch" role="group" aria-label="Language">' +
        '<button type="button" data-lang="ko" aria-pressed="' + (L === 'ko') + '" title="한국어">KO</button>' +
        '<button type="button" data-lang="en" aria-pressed="' + (L === 'en') + '" title="English">EN</button>' +
        '<button type="button" data-lang="ja" aria-pressed="' + (L === 'ja') + '" title="日本語">JA</button></div>' +
      (STANDALONE ? '' : '<a class="top-link" href="./intro.html"><span class="tl-long">' + esc(t('introLinkLong')) + '</span><span class="tl-short">' + esc(t('introLinkShort')) + '</span></a>') +
      '</div></header>';
  }
  function tabsHTML() {
    var tabs = [['brochure', ICON.doc], ['margin', ICON.calc], ['check', ICON.check], ['ev', ICON.book]];
    return '<div class="tabs" role="tablist" aria-label="K-Pet Export">' + tabs.map(function (tb) {
      return '<button type="button" class="tab" role="tab" id="tab-' + tb[0] + '" aria-controls="panel" aria-selected="' + (state.tab === tb[0]) + '" data-tab="' + tb[0] + '">' + tb[1] + '<span>' + esc(t('tab.' + tb[0])) + '</span></button>';
    }).join('') + '</div>';
  }
  function panelHTML() {
    if (state.tab === 'margin') return marginHTML();
    if (state.tab === 'check') return checkHTML();
    if (state.tab === 'ev') return evHTML();
    return brochureHTML();
  }
  function footHTML() {
    return '<footer class="foot"><span>' + esc(t('foot.left')) + '</span><span>' + esc(t('foot.right')) + '</span></footer>';
  }
  function renderAll() {
    var app = $('#app');
    if (!app) return;
    app.innerHTML = '<a class="skip" href="#main">' + esc(state.lang === 'ko' ? '본문으로 건너뛰기' : (state.lang === 'ja' ? '本文へスキップ' : 'Skip to content')) + '</a>' +
      topbarHTML() +
      '<main id="main" class="wrap">' +
      '<div class="page-head"><h1>' + esc(t('head.' + state.tab + '.t')) + '</h1><p>' + esc(t('head.' + state.tab + '.l')) + '</p></div>' +
      tabsHTML() +
      '<section id="panel" role="tabpanel" aria-labelledby="tab-' + state.tab + '">' + panelHTML() + '</section>' +
      '</main>' + footHTML();
    document.documentElement.lang = state.lang;
  }
  function refreshPanel() {
    var p = $('#panel');
    if (p) p.innerHTML = panelHTML();
  }
  function setLang(l) {
    if (!T[l]) return;
    state.lang = l;
    state.brochure.outLang = l;
    save();
    renderAll();
  }

  /* ───────────────────────── events ───────────────────────── */
  function onInput(e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-select') === '1') return; // handled on change
    if (!el.getAttribute || !el.getAttribute('data-bind')) return;
    var path = el.getAttribute('data-bind');
    var val;
    if (el.hasAttribute('data-num')) {
      val = parseFloat(el.value); if (!isFinite(val)) val = 0;
    } else { val = el.value; }
    setPath(path, val); save();
    if (path.indexOf('margin.') === 0) {
      var r = $('#marginResults'); if (r) r.innerHTML = marginResultsHTML();
    } else if (path.indexOf('brochure.') === 0) {
      updateBrochure();
    }
  }
  function onSelectChange(e) {
    var el = e.target;
    if (!el.getAttribute || el.getAttribute('data-select') !== '1') return;
    var path = el.getAttribute('data-bind');
    if (!path) return;
    setPath(path, el.value); save();
    if (path.indexOf('brochure.') === 0) updateBrochure();
    if (path.indexOf('margin.') === 0) {
      var r = $('#marginResults'); if (r) r.innerHTML = marginResultsHTML();
    }
  }
  function toggleArr(arr, v) {
    var i = arr.indexOf(v);
    if (i === -1) arr.push(v); else arr.splice(i, 1);
  }
  function onChange(e) {
    var el = e.target;
    if (!el.getAttribute) return;
    if (el.getAttribute('data-select') === '1') { onSelectChange(e); return; }
    if (el.hasAttribute('data-active')) {
      toggleArr(state.brochure.actives, el.getAttribute('data-active')); save(); updateBrochure(); return;
    }
    if (el.hasAttribute('data-market')) {
      toggleArr(state.brochure.markets, el.getAttribute('data-market')); save(); updateBrochure(); return;
    }
    if (el.hasAttribute('data-check')) {
      var k = COUNTRIES[state.country] ? state.country : 'jp';
      if (!state.lists[k]) state.lists[k] = {};
      state.lists[k][el.getAttribute('data-check')] = el.checked;
      save(); updateCheck(); return;
    }
  }
  function addCustom() {
    var inp = $('#bf-custom'); if (!inp) return;
    var v = (inp.value || '').trim();
    if (!v) return;
    if (!state.brochure.custom) state.brochure.custom = [];
    if (state.brochure.custom.indexOf(v) === -1) state.brochure.custom.push(v);
    save(); refreshPanel();
    var inp2 = $('#bf-custom'); if (inp2) inp2.focus();
  }
  function onKey(e) {
    if (e.key === 'Enter' && e.target && e.target.id === 'bf-custom') { e.preventDefault(); addCustom(); }
  }
  function onClick(e) {
    var btn = e.target.closest ? e.target.closest('button, [data-action]') : null;
    if (!btn) return;
    if (btn.dataset.lang) { setLang(btn.dataset.lang); return; }
    if (btn.dataset.tab) { state.tab = btn.dataset.tab; save(); renderAll(); return; }
    if (btn.dataset.cur) {
      state.margin.cur = btn.dataset.cur; save(); refreshPanel(); return;
    }
    var act = btn.getAttribute('data-action');
    if (!act) return;
    if (act === 'cat') {
      var c = btn.dataset.cat; if (!PRESETS[c]) return;
      var p = PRESETS[c];
      state.brochure.category = c;
      state.brochure.brand = p.brand; state.brochure.product = p.product; state.brochure.unit = p.unit;
      state.brochure.price = p.price; state.brochure.currency = p.currency; state.brochure.moq = p.moq;
      state.brochure.shelfLife = p.shelfLife; state.brochure.actives = p.actives.slice();
      save(); refreshPanel(); return;
    }
    if (act === 'add-custom') { addCustom(); return; }
    if (act === 'remove-custom') {
      var idx = parseInt(btn.dataset.idx, 10);
      if (isFinite(idx)) state.brochure.custom.splice(idx, 1);
      save(); refreshPanel(); return;
    }
    if (act === 'vet') { state.brochure.vet = btn.dataset.vet === '1'; save(); refreshPanel(); return; }
    if (act === 'copy-brochure') {
      copyText(brochureText(brochureModel()), t('b.toastCopy'), t('b.toastCopyFail')); return;
    }
    if (act === 'print') { window.print(); return; }
    if (act === 'shipmode') {
      var mode = btn.dataset.mode;
      state.margin.shipMode = mode;
      if (mode === 'air') { state.margin.freight = 1800000; state.margin.shipQty = 3000; }
      else { state.margin.freight = 4500000; state.margin.shipQty = 20000; }
      save(); refreshPanel(); return;
    }
    if (act === 'country') { state.country = btn.dataset.country; save(); updateCheck(); return; }
    if (act === 'reset-country') {
      state.lists[state.country] = {}; save(); updateCheck(); toast(t('c.resetToast')); return;
    }
    if (act === 'copy-id') { copyText('4295123', t('c.copiedId'), t('b.toastCopyFail')); return; }
    if (act === 'open-paper') { openPaper(btn.dataset.paper); return; }
    if (act === 'close-modal') { if (dlg && dlg.open) dlg.close(); else if (dlg) dlg.removeAttribute('open'); return; }
    if (act === 'copy-cite') {
      var id = btn.dataset.paper;
      var pp = PAPERS.filter(function (x) { return x.id === id; })[0];
      if (pp) copyText(pp.cite, t('e.copiedCite'), t('b.toastCopyFail'));
      return;
    }
  }

  function init() {
    var hash = (location.hash || '').replace('#', '');
    if (hash === 'brochure' || hash === 'margin' || hash === 'check' || hash === 'ev') state.tab = hash;
    renderAll();
    document.addEventListener('input', onInput);
    document.addEventListener('change', onChange);
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', function (e) {
      if (dlg && dlg.open && e.target === dlg) dlg.close();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
