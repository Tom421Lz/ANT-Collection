-- Tieba-like forum schema (openid-based)

create table if not exists public.tb_posts (
  id bigserial primary key,
  openid text not null references public.wx_users(openid) on delete cascade,
  title text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists tb_posts_created_at_idx on public.tb_posts(created_at desc);
create index if not exists tb_posts_openid_idx on public.tb_posts(openid);

create table if not exists public.tb_replies (
  id bigserial primary key,
  post_id bigint not null references public.tb_posts(id) on delete cascade,
  openid text not null references public.wx_users(openid) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists tb_replies_post_id_idx on public.tb_replies(post_id);
create index if not exists tb_replies_created_at_idx on public.tb_replies(created_at asc);

alter table public.wx_users add column if not exists exp integer not null default 0;

