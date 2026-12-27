-- Sign-in with Google. A Google address on the household's invite list gets in; nobody else can create an account.
alter table public.members add column avatar_url text not null default '';

create table public.member_invites (
  email text primary key check (email = lower(email) and email like '%_@_%'),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.member_invites (household_id);
alter table public.member_invites enable row level security;
revoke all on public.member_invites from anon, authenticated;
grant select, insert, delete on public.member_invites to authenticated;
grant select, insert, update, delete on public.member_invites to service_role;
create policy "own household" on public.member_invites for all to authenticated
  using (household_id = (select private.my_household())) with check (household_id = (select private.my_household()));

create or replace function private.require_invite() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select 1 from public.member_invites where email = lower(new.email)) then
    return new;
  end if;
  update private.allowed_emails set until = now() where email = lower(new.email) and until > now();
  if not found then
    raise exception 'Sign-up is by invitation only';
  end if;
  return new;
end $$;

-- Called after every sign-in. Membership needs a Google identity with a verified email, so a
-- password sign-up with someone else's invited address gets nothing.
create function public.sync_me() returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  google jsonb;
begin
  select identity_data into google from auth.identities
  where user_id = uid and provider = 'google' order by last_sign_in_at desc nulls last limit 1;

  if google is not null and (google ->> 'email_verified')::boolean then
    insert into public.members (user_id, household_id, name, avatar_url)
    select uid, i.household_id,
      left(coalesce(nullif(split_part(coalesce(google ->> 'full_name', google ->> 'name', ''), ' ', 1), ''), split_part(i.email, '@', 1)), 40),
      coalesce(google ->> 'avatar_url', google ->> 'picture', '')
    from public.member_invites i where i.email = lower(google ->> 'email')
    on conflict (user_id) do update set avatar_url = excluded.avatar_url;
  end if;
  return exists (select 1 from public.members where user_id = uid);
end $$;
revoke all on function public.sync_me() from public, anon;
grant execute on function public.sync_me() to authenticated;

alter publication supabase_realtime add table public.members, public.member_invites;
