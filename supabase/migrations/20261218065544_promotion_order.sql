alter table public.website_promotions add column sort_order integer not null default 0;

create function public.move_promotion(expected_ids uuid[], source_index integer, direction integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  ids uuid[];
  src integer := source_index + 1;
  dst integer := src + direction;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise insufficient_privilege;
  end if;
  perform 1 from public.website_promotions order by id for update;
  select array_agg(id order by sort_order, created_at desc, id) into ids from public.website_promotions;
  if ids is distinct from expected_ids or ids is null or src is null or direction is null
     or direction not in (-1, 1) or src not between 1 and cardinality(ids)
     or dst not between 1 and cardinality(ids) then
    return false;
  end if;
  ids[src] := expected_ids[dst];
  ids[dst] := expected_ids[src];
  update public.website_promotions p set sort_order = t.pos
    from unnest(ids) with ordinality as t(id, pos)
    where p.id = t.id and p.sort_order <> t.pos;
  return true;
end;
$$;
revoke all on function public.move_promotion(uuid[],integer,integer) from public, anon;
grant execute on function public.move_promotion(uuid[],integer,integer) to authenticated;
