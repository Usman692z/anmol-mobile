-- Give an account access to /admin. The person signs in once at /login (email code) first,
-- then run this in the SQL Editor with their email:
insert into public.admins (user_id)
select id from auth.users where email = 'owner@example.com'
on conflict do nothing;

-- Local dev test admin (local Supabase only): admin-test@anmol.test, sign in with the code from Mailpit.
