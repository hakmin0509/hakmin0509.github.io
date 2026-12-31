# 카드뉴스 스튜디오 (CardNews Studio) — 104번째 웹앱

주제 한 줄만 넣으면 카드뉴스 5~7장이 완성되는 무료 정적 웹앱.
서버 0원, API 키 없이 바로 동작하고, 원하면 본인 Gemini API 키로 카피를 다듬습니다.

- 앱: https://hakmin0509.github.io/cardnews-studio/
- 소개: https://hakmin0509.github.io/cardnews-studio/intro.html
- 앱 모음 허브: https://hakmin0509.github.io/apps/ (104번)
- PC 단독 HTML: `downloads/카드뉴스_스튜디오.html` (CSS·JS 인라인, `file://`에서 동작)

## 파일

| 파일 | 설명 |
|---|---|
| `index.html` | 앱 화면 (주제·형식 / 미리보기 / 편집·디자인 / 본문·해시태그 / 논문·깃허브 모달) |
| `app.css` | 반응형 스타일 (모바일 390px · 데스크톱 1440px) |
| `app.js` | 기본 엔진 카피 생성, Canvas 렌더러, PNG·ZIP 내보내기, Gemini(선택), 참고 문헌 |
| `intro.html` | 소개 페이지 (기능·사용법·기법·정직한 한계·논문/깃허브 12선·FAQ) |
| `manifest.json` · `sw.js` | PWA 매니페스트, 서비스워커 `cardnews-studio-v1` (네트워크 우선) |
| `icon.svg` · `icon-192.png` · `icon-512.png` 외 | 앱 아이콘 |

## 기능

1. **주제 한 줄 → 5~7장 자동 생성**
   - 입력: 주제, 채널·브랜드명(선택), 카드 수(5·6·7), 비율(1:1 1080×1080 / 4:5 1080×1350 / 9:16 1080×1920), 톤(정보형·꿀팁형·리스트형·경고·체크형)
   - 원클릭 프리셋 4종: 하우스온 겨울 결로·곰팡이 예방법 / AI 앱 무료로 쓰는 법 / 겨울방학 공부 습관 5가지 / 자영업자 1월 고정비 줄이기
   - 구조: 표지 → 공감 → 핵심 포인트 2~4장 → CTA
   - 카테고리 감지(집 관리·AI·공부·고정비·건강·일반)로 그 주제에 맞는 구체적인 카피를 씁니다. 일반 주제는 조사(은/는·이/가·을/를·과/와)를 자동으로 골라 문장을 만듭니다.
2. **테마 6종 · 실시간 미리보기**: 클린 화이트(기본) · 다크 매거진 · 웜 베이지 · 포레스트 그린 · 딥 네이비 · 코랄 팝
   - 글자 크기(80~130%) · 정렬(좌/중앙) · 상단 배지 텍스트 · 페이지 번호 · 하단 브랜드 표기 토글
   - 슬라이드별 배경 사진 업로드(로컬 파일, 1400px JPEG로 압축) + 어두운 오버레이 0~85%
3. **슬라이드 편집**: 역할 태그(표지·공감·핵심·근거·체크·CTA·요약), 강조 배지, 제목, 본문, 하단 팁, 추가·삭제·위/아래 이동. localStorage 자동 저장.
4. **내보내기**: 현재 장 PNG(1080px 폭) · 전체 슬라이드 + `caption.txt` ZIP(무압축 STORE ZIP을 직접 생성 — 외부 라이브러리 없음)
5. **본문·해시태그**: 유튜브 커뮤니티·인스타·스레드용 본문 + 주제·카테고리 기반 해시태그, 원클릭 복사
6. **선택 Gemini AI**: 본인 키를 `localStorage`에만 저장(백업·내보내기 미포함). 모델 폴백 체인 `gemini-3.5-flash-lite → gemini-3.5-flash → gemini-2.5-flash → gemini-2.0-flash` (404·429·503·모델 종료 400 시 자동 재시도)

## 적용한 기법 (논문·오픈소스 기반)

- **한국어 어절 단위 줄바꿈(keep-all)**: Canvas `wrapText`가 공백 기준으로 줄을 넘기고, 한 어절이 폭보다 길 때만 글자 단위로 나눕니다.
- **Auto-fit 넘침 방지**: 제목·본문·팁 높이를 재어 안전 영역을 넘으면 글자를 5%씩(최대 50%) 줄이고, 미리보기 상단에 “글자 자동 축소” 또는 “⚠ 넘침” 배지를 표시합니다.
- **카드 역할 배지**: 표지 / 공감 / 핵심 / 근거 / 체크 / CTA 태그를 자동 배정하고 편집 화면에서 바꿀 수 있습니다. (Noh & Hong, ACM CHI EA 2026)

## 참고 문헌 12선 (앱 내 📚 모달 · intro.html · 단독 HTML에 동일 수록)

**GitHub 오픈소스 4종**
1. `yunttopia/html-carousel-renderer` (MIT) — https://github.com/yunttopia/html-carousel-renderer
2. `commme/cardnews-builder` (MIT) — https://github.com/commme/cardnews-builder
3. `yenarchivist/card-news-generator` — https://github.com/yenarchivist/card-news-generator
4. `eriscolabs/carousel-kit` (MIT) — https://github.com/eriscolabs/carousel-kit

**해외·국제 논문 4편**
1. Noh & Hong (2026, ACM CHI EA, GIST) — *From a News Article to Cards: Supporting Card News Production in Student Newsrooms via Model Context Protocol* — https://doi.org/10.1145/3772363.3798433
2. Yang et al. (2024, arXiv:2406.02884) — *PosterLLaVA: Constructing a Unified Multi-modal Layout Generator with LLM* — https://arxiv.org/abs/2406.02884
3. Ghosh et al. (2025, ACL 2025, arXiv:2507.20046) — *Infogen: Generating Complex Statistical Infographics from Documents* — https://arxiv.org/abs/2507.20046
4. Tyagi et al. (2022, arXiv:2204.09904) — *Infographics Wizard: Flexible Infographics Authoring and Design Exploration* — https://arxiv.org/abs/2204.09904

**국내 논문 4편**
1. 이현아 외 (2020, 한국HCI학회, 한양대 ERICA) — *CardI: 이미지 카드 기반 뉴스 토픽 요약 시스템* — https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE10402728
2. 양하연 외 (2023, 한국정보처리학회) — *생성형 AI를 이용한 카드뉴스 생성 플랫폼 개발* — https://scienceon.kisti.re.kr/srch/selectPORSrchArticle.do?cn=NPAP14389361
3. 안성희 외 (2025, 한국방송·미디어공학회, 홍익대·충북대병원) — *CDSS 기반 시니어 복약 정보 카드뉴스 자동 생성 시스템 플로어 설계* — https://www.dbpia.co.kr/journal/articleDetail?nodeId=NODE12288290
4. 김동환 외 (2020, KCI) — *알고리즘 기반의 개인화된 카드뉴스 생성 시스템 연구* — https://dspace.kci.go.kr/handle/kci/1412426

## 하지 않는 것 (정직 고지)

- 유튜브 커뮤니티·인스타·스레드 자동 업로드 없음 (PNG와 본문을 직접 게시)
- 카드뉴스 자체에는 유튜브 광고 수익 미적용
- 서버 저장·계정 동기화 없음 (브라우저 localStorage에만 저장)
- Gemini AI는 선택이며 본인 API 키 필요, 결과의 사실 확인은 사람이 수행
- 글꼴은 기기 기본 고딕체 사용 (외부 폰트 다운로드 없음)
- 미니앱 스토어에는 등록하지 않음
