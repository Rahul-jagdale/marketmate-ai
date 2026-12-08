-- Bound authenticated AI request bursts across all Flask workers.
update storage.buckets
set public = false,
    file_size_limit = 2097152,
    allowed_mime_types = array['image/*']
where id = 'marketmate-media';

drop policy if exists "Public can read MarketMate media" on storage.objects;
drop policy if exists "Owners can read MarketMate media" on storage.objects;
create policy "Owners can read MarketMate media" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'marketmate-media'
    and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text
  );

create table if not exists public.ai_request_limits (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  window_start timestamptz not null,
  count integer not null default 0 check (count >= 0)
);

alter table public.ai_request_limits enable row level security;
revoke all on public.ai_request_limits from public, anon, authenticated;
grant all on public.ai_request_limits to service_role;

create or replace function public.reserve_ai_rate_limit(p_owner_id uuid, p_limit integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  changed_rows integer;
  current_window timestamptz := date_trunc('minute', now());
begin
  insert into public.ai_request_limits (owner_id, window_start, count)
  values (p_owner_id, current_window, 1)
  on conflict (owner_id) do update
    set window_start = excluded.window_start,
        count = case
          when public.ai_request_limits.window_start = excluded.window_start
            then public.ai_request_limits.count + 1
          else 1
        end
    where public.ai_request_limits.window_start <> excluded.window_start
       or public.ai_request_limits.count < greatest(p_limit, 1);
  get diagnostics changed_rows = row_count;
  return changed_rows = 1;
end;
$$;

revoke all on function public.reserve_ai_rate_limit(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_ai_rate_limit(uuid, integer) to service_role;

-- Keep flexible JSON records bounded while allowing existing rows to remain readable.
do $$
declare
  table_name text;
  constraint_name text;
begin
  foreach table_name in array array[
    'businesses', 'products', 'content', 'campaigns',
    'customer_segments', 'offers', 'analytics', 'recommendations'
  ]
  loop
    constraint_name := table_name || '_data_size_limit';
    if not exists (
      select 1 from pg_constraint
      where conrelid = format('public.%I', table_name)::regclass
        and conname = constraint_name
    ) then
      execute format(
        'alter table public.%I add constraint %I check (octet_length(data::text) <= 1048576) not valid',
        table_name, constraint_name
      );
    end if;
  end loop;
end;
$$;
