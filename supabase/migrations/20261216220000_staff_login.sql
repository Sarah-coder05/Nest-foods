-- Staff sign in with a phone number or an email.
-- login_email is the email Supabase Auth knows them by: their real email, or,
-- for staff who sign in by phone only, a generated address that never receives mail.

alter table public.staff alter column phone drop not null;
alter table public.staff add column login_email text unique
  check (login_email is null or login_email = lower(login_email));
alter table public.staff add constraint staff_has_phone_or_email
  check (phone is not null or login_email is not null);

-- Staff cannot update their own row (only super admins can), so this is the
-- one change they may make to it: clearing the "must change password" flag
-- after they have set their own password.
create function public.mark_password_changed() returns void
language sql security definer set search_path = '' as $$
  update public.staff set must_change_password = false
  where id = (select auth.uid()) and active
$$;
revoke execute on function public.mark_password_changed() from public, anon;
grant execute on function public.mark_password_changed() to authenticated;
