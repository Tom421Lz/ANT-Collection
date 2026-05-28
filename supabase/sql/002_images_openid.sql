-- Add openid column to images table so uploads can be linked to a user
alter table public.images add column if not exists openid text;
create index if not exists images_openid_idx on public.images(openid);

