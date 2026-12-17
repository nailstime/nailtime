create function public.move_admin_service(expected_ids uuid[], source_position integer, direction integer)
returns boolean
language plpgsql security invoker
set search_path = ''
as $$
declare
  ids uuid[];
  destination integer := source_position + direction;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise insufficient_privilege;
  end if;

  -- Serialize moves and reject an outdated view rather than moving a different row.
  lock table public.services in share row exclusive mode;
  select array_agg(id order by sort_order, created_at, id) into ids from public.services;
  if ids is null or ids is distinct from expected_ids
     or direction is null or direction not in (-1, 1)
     or source_position is null or source_position not between 1 and cardinality(ids)
     or destination not between 1 and cardinality(ids) then
    return false;
  end if;

  ids[source_position] := expected_ids[destination];
  ids[destination] := expected_ids[source_position];
  update public.services s set sort_order = ranked.position::integer
  from unnest(ids) with ordinality as ranked(id, position)
  where s.id = ranked.id and s.sort_order is distinct from ranked.position;
  return true;
end;
$$;
revoke execute on function public.move_admin_service(uuid[], integer, integer) from public, anon;
grant execute on function public.move_admin_service(uuid[], integer, integer) to authenticated;
