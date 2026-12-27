-- Google is the only way in: one-time password links stop working and create no more accounts.
update private.invites set used_at = now() where used_at is null;

create or replace function private.require_invite() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.member_invites where email = lower(new.email)) then
    raise exception 'Sign-up is by invitation only';
  end if;
  return new;
end $$;

-- claim_invite and release_invite served the removed "join" function.
revoke all on function public.claim_invite(text, text), public.release_invite(text, text) from service_role;
