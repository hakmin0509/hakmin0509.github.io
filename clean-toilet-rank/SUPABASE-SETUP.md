# CleanLoo 실시간 별점 공유 — Supabase 무료 설정 (5분, 3단계)

CleanLoo는 **설정을 비워 두면 이 기기에만 저장**(외부 요청 0건)됩니다.
아래 3단계로 무료 Supabase 프로젝트를 연결하면, 방문자 리뷰·별점·제보가 **모든 기기에 함께 보입니다**. 회원가입·로그인·카드 등록은 없습니다.

---

## 1단계 — 무료 계정과 프로젝트 만들기 (약 2분)

1. https://supabase.com 에 접속해 **Start your project** → GitHub 또는 이메일로 가입합니다.
2. **New project** 를 누르고 아래처럼 입력합니다.
   - **Name**: `cleanloo` (아무 이름이나 괜찮아요)
   - **Database Password**: 자동 생성된 비밀번호를 그대로 두거나 메모해 둡니다(앱에는 넣지 않아요).
   - **Region**: 한국에서 가장 가까운 곳 — `Northeast Asia (Tokyo)` 또는 `Southeast Asia (Singapore)`
   - **Plan**: **Free**
3. **Create new project** 를 누르고 1~2분 기다리면 프로젝트가 열립니다.

## 2단계 — 표 만들기 (SQL 한 번 실행, 약 1분)

1. 왼쪽 메뉴에서 **SQL Editor** 를 엽니다.
2. **New query** 를 누르고, 이 저장소의 [`supabase-schema.sql`](./supabase-schema.sql) 파일 내용을 **전체 그대로** 복사해 붙여넣습니다.
3. 오른쪽 아래 **Run** 을 누릅니다.
4. 아래 결과에 `toilets`, `reviews` 두 줄이 보이면 성공입니다. (`Success. No rows returned` 가 떠도 정상입니다.)

> 이 SQL은 `toilets`(제보 화장실)와 `reviews`(청결 별점·한줄평) 표를 만들고, **누구나 읽기 + 새 글 추가만** 허용합니다. 수정·삭제는 막혀 있고, 이메일·이름 같은 개인정보 열은 없습니다.

## 3단계 — URL과 Anon Key 복사해 넣기 (약 1분)

1. Supabase 왼쪽 메뉴 **Project Settings (⚙)** → **API** (또는 **Data API**) 로 갑니다.
2. 두 값을 복사합니다.
   - **Project URL** — `https://abcdefgh.supabase.co` 형태
   - **anon public** key — `eyJ...` 로 시작하는 긴 문자열 (또는 `sb_publishable_...`)
3. CleanLoo 앱(https://hakmin0509.github.io/clean-toilet-rank/) 을 열고 **가이드·근거** 탭 맨 아래 **「실시간 별점 공유(Supabase) 설정」** 에 붙여넣습니다.
4. **저장하고 연결 테스트** 를 누릅니다.
   - 앱 상단 배지가 **「실시간 공유 모드」** 로 바뀌고 `연결 성공 · 공유 리뷰 …건` 이 보이면 끝입니다.

---

## 꼭 지켜 주세요

- **anon public 키만** 넣으세요. `service_role` 키나 `sb_secret_...` 키는 절대 넣지 마세요(앱이 입력을 거부합니다). anon key는 공개용 키이며, 위 SQL의 RLS 정책 덕분에 읽기·추가 외에는 아무것도 할 수 없습니다.
- 앱에 저장한 URL·Anon Key는 그 기기의 `localStorage`와 내보내기 JSON 백업에만 들어갑니다.

## 문제 해결

| 증상 | 원인과 해결 |
| --- | --- |
| `401/403` 오류 | anon public 키가 잘못됨 — Project Settings → API에서 다시 복사 |
| `404` 오류 | 2단계 SQL을 아직 실행하지 않음 — SQL Editor에서 `supabase-schema.sql` 실행 |
| `연결하지 못했어요` | URL 오타(`https://` 포함, 끝 `/` 없이) 또는 인터넷 연결 확인 |
| 상단 배지가 주황색 | 연결 실패 상태 — 리뷰·제보는 이 기기에 보관되고, 다시 연결되면 자동으로 올라갑니다 |

## 끄기 / 초기화

**가이드·근거** 탭의 같은 카드에서 **공유 설정 초기화** 를 누르면 URL·Key와 대기 중인 업로드가 지워지고 **내 기기 저장 모드**(외부 요청 0건)로 돌아갑니다. 「내 데이터 백업·정리」의 **전체 초기화** 를 눌러도 함께 지워집니다.

## 무료 플랜 참고

Supabase Free 플랜은 프로젝트 1개당 DB 500MB 수준으로, 화장실 제보·리뷰 텍스트에는 충분합니다. 자세한 한도는 Supabase 요금 페이지를 확인하세요.
