create table public.website_promotions (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  headline text not null check (length(trim(headline)) between 1 and 90),
  description text not null default '' check (length(description) <= 400),
  desktop text not null check (desktop ~ '^[a-f0-9-]+[.](jpg|png|webp)$'),
  mobile text check (mobile ~ '^[a-f0-9-]+[.](jpg|png|webp)$'),
  placement text not null check (placement in ('popup','floating','banner')),
  destination text not null check (destination in ('booking','service','line','url')),
  service_id uuid references public.services(id) on delete set null,
  link text check (link ~ '^https://[^[:space:]]+$'),
  label text not null check (length(trim(label)) between 1 and 40),
  starts_on date not null,
  ends_on date not null check (ends_on >= starts_on),
  enabled boolean not null default false,
  check (destination <> 'url' or link is not null)
);
alter table public.website_promotions enable row level security;
revoke all on public.website_promotions from anon, authenticated;
grant select on public.website_promotions to anon, authenticated;
grant insert, update, delete on public.website_promotions to authenticated;
create policy "Read current promotions" on public.website_promotions for select to anon, authenticated
using (enabled and (now() at time zone 'Asia/Bangkok')::date between starts_on and ends_on
  and (destination <> 'service' or exists (
    select 1 from public.services s where s.id = service_id and s.is_active and s.is_bookable and s.web_visible
  )));
create policy "Administrators manage campaigns" on public.website_promotions for all to authenticated
using (exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'))
with check (exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('website-promotions','website-promotions',true,5242880,array['image/jpeg','image/png','image/webp']);
create policy "Administrators upload campaign photos" on storage.objects for insert to authenticated
with check (bucket_id = 'website-promotions' and exists (
  select 1 from public.profiles where id = (select auth.uid()) and role = 'admin'
));
