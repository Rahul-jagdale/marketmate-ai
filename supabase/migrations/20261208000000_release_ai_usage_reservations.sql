create or replace function public.release_ai_usage(p_owner_id uuid, p_month text)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  changed_rows integer;
begin
  update public.ai_usage
  set count = count - 1, updated_at = now()
  where owner_id = p_owner_id
    and month = p_month
    and count > 0;
  get diagnostics changed_rows = row_count;
  return changed_rows = 1;
end;
$$;

revoke all on function public.release_ai_usage(uuid, text) from public, anon, authenticated;
grant execute on function public.release_ai_usage(uuid, text) to service_role;
