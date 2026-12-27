# CleanLoo 실시간 공유 DB — Supabase 무료 설정 (1분, 3단계)

CleanLoo는 **설정을 비워 두면 이 기기에만 저장**(외부 요청 0건)됩니다. 아래 3단계로 무료 Supabase 프로젝트를 연결하면 내가 남긴 리뷰·별점·제보가 **모든 사용자와 공유**되고, 상단 배지가 `내 기기 저장 모드` → `실시간 공유 모드`로 바뀝니다. 앱의 **가이드·근거 탭 맨 아래 「Supabase 실시간 공유 DB 설정」**에서도 같은 안내와 `[SQL 복사]` 버튼을 제공합니다.

## 1단계 — 무료 프로젝트 만들기
1. https://supabase.com 에서 무료(Free) 프로젝트를 만듭니다.
2. **Project Settings → API**에서 **Project URL**(`https://xxxx.supabase.co`)과 **anon public key**(`eyJ…` 또는 `sb_publishable_…`)를 복사합니다.

## 2단계 — 테이블·RLS 정책 SQL 실행
1. Supabase **SQL Editor** → New query를 엽니다.
2. 이 저장소의 [`supabase-schema.sql`](./supabase-schema.sql) 전체(또는 앱의 `[SQL 복사]` 내용)를 붙여넣고 **Run**을 누릅니다.
3. `toilets`, `toilet_reviews` 테이블과 공개 읽기·쓰기 RLS 정책이 만들어집니다. 다시 실행해도 안전합니다.

## 3단계 — 앱에서 연결 테스트 및 저장
1. CleanLoo → **가이드·근거** 탭 맨 아래 **Supabase 실시간 공유 DB 설정**에 Project URL과 anon public key를 넣습니다.
2. **연결 테스트 및 저장**을 누릅니다. 성공하면 상단 배지가 **실시간 공유 모드**가 됩니다.
3. 이후 남기는 리뷰·제보는 `toilet_reviews`·`toilets`에 전송되고, 공유 DB의 리뷰·제보도 함께 읽어 반영합니다.

## 꼭 지켜 주세요
- **anon public key만** 사용하세요. `service_role` 키, `sb_secret_…` 키는 앱이 입력 즉시 차단합니다(서버 전체 권한 키라 공개 앱에 넣으면 위험합니다).
- 네트워크가 끊기거나 전송이 실패하면 리뷰·제보는 `localStorage`의 로컬 대기열에 보관되고, 다음 **연결 테스트 및 저장 / 대기열 동기화** 때 한꺼번에 전송됩니다.
- 연결을 끊으면 **연결 해제(내 기기 모드로)** — 설정·공유 데이터가 지워지고 내 기기 저장 모드로 돌아갑니다.
- anon 키는 공개 키이므로 RLS 정책으로 읽기·쓰기 범위를 제한합니다. 실제 운영에서는 스팸 방지(rate limit 등)를 별도로 두는 것을 권장합니다.
