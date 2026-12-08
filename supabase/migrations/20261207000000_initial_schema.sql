create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  name text not null default '',
  plan text not null default 'free' check (plan in ('free', 'pro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.prevent_client_plan_change()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.plan is distinct from old.plan
     and coalesce(auth.role(), '') not in ('service_role', 'postgres', 'supabase_admin')
     and current_user not in ('postgres', 'supabase_admin') then
    raise exception 'Only a privileged server can change the account plan.';
  end if;
  return new;
end;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'display_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_auth_user();

drop trigger if exists profiles_plan_guard on public.profiles;
create trigger profiles_plan_guard
  before update on public.profiles
  for each row execute procedure public.prevent_client_plan_change();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure public.set_updated_at();

create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade unique,
  unique (id, owner_id),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);

create table if not exists public.content (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);

create table if not exists public.campaigns (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);

create table if not exists public.customer_segments (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);

create table if not exists public.analytics (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);

create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null,
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (business_id, owner_id) references public.businesses(id, owner_id) on delete cascade
);

create table if not exists public.ai_usage (
  owner_id uuid not null references auth.users(id) on delete cascade,
  month text not null check (month ~ '^\d{4}-\d{2}$'),
  count integer not null default 0 check (count >= 0),
  updated_at timestamptz not null default now(),
  primary key (owner_id, month)
);

create index if not exists products_owner_business_created_idx on public.products (owner_id, business_id, created_at desc);
create index if not exists content_owner_business_created_idx on public.content (owner_id, business_id, created_at desc);
create index if not exists campaigns_owner_business_created_idx on public.campaigns (owner_id, business_id, created_at desc);
create index if not exists customer_segments_owner_business_created_idx on public.customer_segments (owner_id, business_id, created_at desc);
create index if not exists offers_owner_business_created_idx on public.offers (owner_id, business_id, created_at desc);
create index if not exists analytics_owner_business_created_idx on public.analytics (owner_id, business_id, created_at desc);
create index if not exists recommendations_owner_business_created_idx on public.recommendations (owner_id, business_id, created_at desc);

grant usage on schema public to authenticated, service_role;
grant select on public.profiles to authenticated;
grant update (name) on public.profiles to authenticated;
grant select, insert, update, delete on
  public.businesses, public.products, public.content, public.campaigns,
  public.customer_segments, public.offers, public.analytics, public.recommendations
  to authenticated;
grant select on public.ai_usage to authenticated;
grant all on public.profiles, public.businesses, public.products, public.content,
  public.campaigns, public.customer_segments, public.offers, public.analytics,
  public.recommendations, public.ai_usage to service_role;

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'profiles', 'businesses', 'products', 'content', 'campaigns',
    'customer_segments', 'offers', 'analytics', 'recommendations', 'ai_usage'
  ]
  loop
    execute format('alter table public.%I enable row level security', table_name);
  end loop;
end;
$$;

drop policy if exists "Owners can read their profile" on public.profiles;
create policy "Owners can read their profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
drop policy if exists "Owners can update their profile" on public.profiles;
create policy "Owners can update their profile" on public.profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

do $$
declare
  table_name text;
begin
  foreach table_name in array array[
    'businesses', 'products', 'content', 'campaigns',
    'customer_segments', 'offers', 'analytics', 'recommendations'
  ]
  loop
    execute format('drop policy if exists "Owners can manage own rows" on public.%I', table_name);
    execute format(
      'create policy "Owners can manage own rows" on public.%I for all to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()))',
      table_name
    );
    execute format('drop trigger if exists set_updated_at on public.%I', table_name);
    execute format(
      'create trigger set_updated_at before update on public.%I for each row execute procedure public.set_updated_at()',
      table_name
    );
  end loop;
end;
$$;

drop policy if exists "Owners can read own AI usage" on public.ai_usage;
create policy "Owners can read own AI usage" on public.ai_usage
  for select to authenticated using (owner_id = (select auth.uid()));

create or replace function public.increment_ai_usage(p_owner_id uuid, p_month text, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  changed_rows integer;
begin
  insert into public.ai_usage (owner_id, month, count)
  values (p_owner_id, p_month, 1)
  on conflict (owner_id, month) do update
    set count = public.ai_usage.count + 1, updated_at = now()
    where public.ai_usage.count < p_limit;
  get diagnostics changed_rows = row_count;
  return changed_rows = 1;
end;
$$;

revoke all on function public.increment_ai_usage(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.increment_ai_usage(uuid, text, integer) to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marketmate-media', 'marketmate-media', false, 2097152, array['image/*'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can read MarketMate media" on storage.objects;
drop policy if exists "Owners can read MarketMate media" on storage.objects;
create policy "Owners can read MarketMate media" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'marketmate-media'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
drop policy if exists "Owners can upload MarketMate media" on storage.objects;
create policy "Owners can upload MarketMate media" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'marketmate-media'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
drop policy if exists "Owners can update MarketMate media" on storage.objects;
create policy "Owners can update MarketMate media" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'marketmate-media'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'marketmate-media'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
drop policy if exists "Owners can delete MarketMate media" on storage.objects;
create policy "Owners can delete MarketMate media" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'marketmate-media'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );
