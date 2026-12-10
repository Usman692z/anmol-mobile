-- Admin "Users" page: list, add (by email) and remove admins, and list website accounts. Only an admin can call these.
-- A person must sign in once at /login (that creates their account) before they can be added.

create or replace function shop.list_admins()
returns table (user_id uuid, email text, last_sign_in_at timestamptz, is_me boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
    select a.user_id, u.email::text, u.last_sign_in_at, a.user_id = auth.uid()
      from public.admins a join auth.users u on u.id = a.user_id
     order by u.email;
end $$;

create or replace function shop.add_admin(p_email text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then
    raise exception 'No account for % yet. Ask them to sign in once at anmolmobile.store/login, then add them here.', trim(p_email);
  end if;
  insert into public.admins (user_id) values (v_id) on conflict do nothing;
  return lower(trim(p_email));
end $$;

create or replace function shop.remove_admin(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_user = auth.uid() then raise exception 'You can''t remove yourself. Ask another admin to do it.'; end if;
  delete from public.admins where user_id = p_user;
end $$;

-- Every website account (customers who signed in with email), newest first
create or replace function shop.list_accounts()
returns table (user_id uuid, email text, created_at timestamptz, last_sign_in_at timestamptz, is_admin boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  return query
    select u.id, u.email::text, u.created_at, u.last_sign_in_at, exists (select 1 from public.admins a where a.user_id = u.id)
      from auth.users u
     order by u.created_at desc
     limit 1000;
end $$;

revoke all on function shop.list_admins(), shop.add_admin(text), shop.remove_admin(uuid), shop.list_accounts() from public, anon;
grant execute on function shop.list_admins(), shop.add_admin(text), shop.remove_admin(uuid), shop.list_accounts() to authenticated;
