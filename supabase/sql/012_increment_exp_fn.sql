create or replace function public.increment_user_exp(p_openid text, p_delta integer)
returns void
language plpgsql
security definer
as $$
begin
  update public.wx_users
  set exp = exp + p_delta,
      last_login_at = now()
  where openid = p_openid;
end;
$$;

