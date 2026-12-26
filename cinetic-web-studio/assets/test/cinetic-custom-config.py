# Cinetic Web Studio 설정 코드 (Cinetic v3 스타일)
# Leonxlnx/cinetic 처럼 ink 한 줄만 바꾸면 잉크 팔레트가 바뀝니다.

brand = "하우스온"
hook = "베란다 곰팡이,\n13년 시공"
sub = "일라이트 코팅 · 하수구 클리닝"
number = "15만 원~"
benefits = ["베란다 곰팡이 부분 제거 15만 원~", "제거 + 일라이트 코팅 25만 원~", "하수구 막힘·악취 클리닝 5만 원~"]
cta = "010-3001-4507 견적 문의"

ink = "Cobalt"        # Cobalt | Coral | Lagoon | Obsidian
aspect = "9:16"     # 9:16 | 16:9 | 1:1
bpm = 144
cut_beats = [7, 6, 6, 5, 6]   # 30비트 = 12.5초

PALETTE = {
    "bg": "#EEF3FF", "ink": "#1D4ED8", "accent": "#FF7A18",
    "card": "#FFFFFF", "soft": "#CBD9FF",
}

# 이 스튜디오에서 같은 설정을 다시 만들려면:
#   잉크 팔레트 = ink 값, 화면 비율 = aspect 값, 대본 = 위 문자열
# 실제 Cinetic Studio에서 렌더하려면 터미널에서:
#   npx skills add Leonxlnx/cinetic --skill cinetic-studio
