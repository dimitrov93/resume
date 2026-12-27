-- What the morning price update did, for the app and for the notification.
create table public.price_updates (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  created_at timestamptz not null default now(),
  checked int not null,
  changes jsonb not null default '[]',
  loads jsonb not null default '[]'
);
create index on public.price_updates (household_id, created_at desc);
alter table public.price_updates enable row level security;
revoke all on public.price_updates from anon, authenticated;
grant select on public.price_updates to authenticated;
grant select, insert, delete on public.price_updates to service_role;
create policy "own household" on public.price_updates for select to authenticated
  using (household_id = (select private.my_household()));
alter publication supabase_realtime add table public.price_updates;

-- One row per phone that wants the notification.
create table public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  household_id uuid not null default private.my_household() references public.households (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  created_at timestamptz not null default now()
);
create index on public.push_subscriptions (household_id);
create index on public.push_subscriptions (user_id);
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant select, delete on public.push_subscriptions to service_role;
create policy "own phone" on public.push_subscriptions for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and household_id = (select private.my_household()));

-- The keys that sign the notifications. The function makes them the first time.
create function public.push_keys(new_public text default null, new_private text default null) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if new_public is not null and new_private is not null then
    insert into private.secrets values ('push_public', new_public), ('push_private', new_private) on conflict (name) do nothing;
  end if;
  return (select jsonb_object_agg(name, value) from private.secrets where name in ('push_public', 'push_private'));
end $$;

-- The answers of the store loads from the last half an hour: {"chain", "products"} or {"chain", "offers"}, or an "error".
create function public.recent_loads() returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(content::jsonb order by id), '[]') from net._http_response
  where created > now() - interval '30 minutes' and char_length(content) < 500
    and (content like '{"chain":%' or content like '{"error":%"chain":%')
$$;
revoke all on function public.push_keys(text, text), public.recent_loads() from public, anon, authenticated;
grant execute on function public.push_keys(text, text), public.recent_loads() to service_role;
