-- Atomic optimistic-concurrency save for each authenticated user's private workspace.
create or replace function public.save_smart_workspace(
  p_payload jsonb,
  p_expected_revision bigint
)
returns bigint
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_revision bigint;
begin
  if v_user_id is null then
    raise exception 'AUTH_REQUIRED' using errcode = '28000';
  end if;

  if jsonb_typeof(p_payload) <> 'object'
     or not (p_payload ? 'version')
     or not (p_payload ? 'cases')
     or not (p_payload ? 'customDiseases')
     or jsonb_typeof(p_payload -> 'cases') <> 'array'
     or jsonb_typeof(p_payload -> 'customDiseases') <> 'array' then
    raise exception 'INVALID_WORKSPACE_PAYLOAD' using errcode = '22023';
  end if;

  if p_expected_revision = 0 then
    insert into public.smart_workspaces (user_id, payload, revision, updated_at)
    values (v_user_id, p_payload, 1, now())
    on conflict (user_id) do nothing
    returning revision into v_revision;
  else
    update public.smart_workspaces
       set payload = p_payload,
           revision = revision + 1,
           updated_at = now()
     where user_id = v_user_id
       and revision = p_expected_revision
    returning revision into v_revision;
  end if;

  if v_revision is null then
    raise exception 'REVISION_CONFLICT' using errcode = '40001';
  end if;

  return v_revision;
end;
$$;

revoke all on function public.save_smart_workspace(jsonb, bigint) from public, anon;
grant execute on function public.save_smart_workspace(jsonb, bigint) to authenticated;
