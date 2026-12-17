-- Keep the existing trigger and POS service checks. Only website admins
-- can override the online booking flag, never the active flag.
create or replace function private.require_bookable_booking_services()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  requested_ids uuid[] := coalesce(new.service_ids, array[new.service_id]);
  is_admin boolean := exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
begin
  if new.service_id is null or cardinality(requested_ids) = 0 then
    raise exception 'booking service is required';
  end if;
  if exists (
    select 1 from unnest(array_append(requested_ids, new.service_id)) as requested(id)
    left join public.services s on s.id = requested.id and s.is_active and (s.is_bookable or is_admin)
    where s.id is null
  ) then
    raise exception 'one or more services are not available for booking';
  end if;
  return new;
end;
$$;

-- Direct client inserts must also validate secondary services. Staff POS
-- functions and website admin inserts retain their existing access.
create policy "Guest web extras" on public.bookings as restrictive for insert to anon
with check (not exists (
  select 1 from unnest(bookings.service_ids) requested(id)
  left join public.services s on s.id=requested.id and s.web_visible
  where s.id is null
));
create policy "Member web extras" on public.bookings as restrictive for insert to authenticated
with check (exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin')
  or not exists (
    select 1 from unnest(bookings.service_ids) requested(id)
    left join public.services s on s.id=requested.id and s.web_visible
    where s.id is null
  ));
