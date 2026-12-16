-- All dates and times use the salon's local clock (Asia/Bangkok).
create table public.shop_closures (
  id uuid primary key default gen_random_uuid(),
  starts_on date not null,
  ends_on date,
  weekday smallint check (weekday between 0 and 6),
  opens_at time not null default '24:00',
  closes_at time not null default '00:00',
  check (ends_on >= starts_on),
  check (weekday is not null or ends_on is not null),
  check (closes_at < opens_at)
);
alter table public.shop_closures enable row level security;
revoke all on public.shop_closures from public, anon, authenticated;
grant select on public.shop_closures to anon, authenticated;
grant insert, delete on public.shop_closures to authenticated;
grant select, insert, delete on public.shop_closures to service_role;
create policy "Public opening calendar" on public.shop_closures for select using (true);
create policy "Admin add closure" on public.shop_closures for insert to authenticated
  with check (exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'));
create policy "Admin remove closure" on public.shop_closures for delete to authenticated
  using (exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'));

-- Preserve manually disabled slots. Newly generated closed slots remain dormant
-- so reopening works even if the monthly generator has already run.
alter table public.time_slots add column closed_by_shop boolean not null default false;

-- Existing admin-only RLS policy on time_slots controls writes.
grant update (is_active) on public.time_slots to authenticated;

create function public.shop_is_closed(d date, t time, until_time time)
returns boolean language sql stable set search_path = '' as $$
  select exists (select 1 from public.shop_closures c where d >= c.starts_on
    and (c.ends_on is null or d <= c.ends_on)
    and (c.weekday is null or extract(dow from d) = c.weekday)
    and t < c.opens_at and until_time > c.closes_at)
$$;
grant execute on function public.shop_is_closed(date,time,time) to anon, authenticated, service_role;

-- Serialize schedule changes with new slots and appointments.
create function public.shop_guard_time() returns trigger
language plpgsql set search_path = '' as $$
begin
  perform pg_advisory_xact_lock_shared(73811, 1);
  if tg_table_name = 'time_slots' then
    new.closed_by_shop := coalesce(new.is_active, false)
      and public.shop_is_closed(new.slot_date, new.start_time, new.end_time);
    if new.closed_by_shop then new.is_active := false; end if;
  elsif new.status in ('pending','confirmed') and
      public.shop_is_closed(new.slot_date, new.start_time, new.end_time) then
    raise exception 'SHOP_CLOSED';
  end if;
  return new;
end $$;
create trigger guard_shop_slot before insert or update of is_active, slot_date, start_time, end_time
  on public.time_slots for each row execute function public.shop_guard_time();
create trigger guard_shop_booking before insert or update of status, slot_date, start_time, end_time
  on public.bookings for each row execute function public.shop_guard_time();

create function public.shop_sync_closure() returns trigger
language plpgsql set search_path = '' as $$
declare
  rule public.shop_closures;
begin
  perform pg_advisory_xact_lock(73811, 1);
  if tg_op = 'INSERT' then
    rule := new;
    if exists (select 1 from public.bookings b
      where b.status in ('pending','confirmed')
        and b.slot_date >= rule.starts_on and (rule.ends_on is null or b.slot_date <= rule.ends_on)
        and (rule.weekday is null or extract(dow from b.slot_date) = rule.weekday)
        and b.start_time < rule.opens_at and b.end_time > rule.closes_at) then
      raise exception 'SHOP_HAS_BOOKINGS';
    end if;
  else
    rule := old;
  end if;
  -- The slot trigger applies every remaining overlapping rule.
  update public.time_slots s set is_active = true
    where (s.is_active or s.closed_by_shop)
      and s.slot_date >= rule.starts_on and (rule.ends_on is null or s.slot_date <= rule.ends_on)
      and (rule.weekday is null or extract(dow from s.slot_date) = rule.weekday)
      and s.start_time < rule.opens_at and s.end_time > rule.closes_at;
  return null;
end $$;
create trigger sync_shop_closure after insert or delete on public.shop_closures
  for each row execute function public.shop_sync_closure();
