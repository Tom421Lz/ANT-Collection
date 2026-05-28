-- Minimal tables for openid + session auth

create table if not exists public.wx_users (
  openid text primary key,
  nick_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists public.wx_sessions (
  id bigserial primary key,
  openid text not null references public.wx_users(openid) on delete cascade,
  token_hash text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index if not exists wx_sessions_token_hash_idx on public.wx_sessions(token_hash);
create index if not exists wx_sessions_openid_idx on public.wx_sessions(openid);

