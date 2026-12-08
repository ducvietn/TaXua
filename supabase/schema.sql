begin;
create extension if not exists pgcrypto;
create table if not exists public.tours (
 id uuid primary key default gen_random_uuid(), slug text unique not null,
 title text not null, duration text not null, price_vnd integer not null check(price_vnd>0),
 capacity integer not null default 8 check(capacity>0), departure text not null,
 is_published boolean not null default true, created_at timestamptz default now()
);
create table if not exists public.bookings (
 id uuid primary key default gen_random_uuid(),
 reference text unique not null default ('HD-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,12))),
 tour_id uuid references public.tours(id), name text not null check(char_length(name) between 2 and 120),
 email text not null check(char_length(email)<=200 and position('@' in email)>1),
 preferred_period text not null check(char_length(preferred_period)<=60),
 status text not null default 'new' check(status in ('new','contacted','confirmed','cancelled')),
 created_at timestamptz not null default now()
);
alter table public.tours enable row level security;
alter table public.bookings enable row level security;
drop policy if exists "Published tours are public" on public.tours;
create policy "Published tours are public" on public.tours for select using(is_published);
drop policy if exists "Visitors can create bookings" on public.bookings;
drop policy if exists "Admins can view bookings" on public.bookings;
drop policy if exists "Admins can update bookings" on public.bookings;
create policy "Admins can view bookings" on public.bookings for select to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='admin');
create policy "Admins can update bookings" on public.bookings for update to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='admin')
 with check ((auth.jwt()->'app_metadata'->>'role')='admin');
-- Public submission only returns a reference; visitor cannot read other customers.
create or replace function public.submit_booking(p_tour_id uuid,p_name text,p_email text,p_period text)
returns text language plpgsql security definer set search_path=public as $$
declare result text;
begin
 if not exists(select 1 from public.tours where id=p_tour_id and is_published) then
 raise exception 'Tour không còn nhận yêu cầu'; end if;
 if p_name is null or p_email is null or p_period is null or char_length(trim(p_period))=0 or char_length(trim(p_name))<2 or char_length(p_name)>120 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or char_length(p_email)>200 or char_length(p_period)>60 then
 raise exception 'Thông tin không hợp lệ'; end if;
 insert into public.bookings(tour_id,name,email,preferred_period)
 values(p_tour_id,trim(p_name),lower(trim(p_email)),p_period) returning reference into result;
 return result;
end; $$;
revoke all on function public.submit_booking(uuid,text,text,text) from public;
grant execute on function public.submit_booking(uuid,text,text,text) to anon,authenticated;
insert into public.tours(slug,title,duration,price_vnd,capacity,departure)
 values('ta-xua-beyond-the-clouds','Tà Xùa beyond the clouds','3 ngày, 2 đêm',7100000,8,'Liên hệ để xác nhận ngày khởi hành')
 on conflict(slug) do nothing;
-- Enquiry details: safe to run again on an existing project.
alter table public.bookings add column if not exists guests integer not null default 1 check (guests between 1 and 100);
alter table public.bookings add column if not exists trip_type text not null default 'standard' check (trip_type in ('standard','private','educational'));
alter table public.bookings add column if not exists notes text not null default '' check (char_length(notes)<=1500);
-- Replace the legacy RPC with one signature. Four-argument calls still use defaults.
drop function if exists public.submit_booking(uuid,text,text,text);
create or replace function public.submit_booking(
 p_tour_id uuid,p_name text,p_email text,p_period text,
 p_guests integer default 1,p_trip_type text default 'standard',p_notes text default ''
) returns text language plpgsql security definer set search_path=public as $$
declare result text;
begin
 if not exists(select 1 from public.tours where id=p_tour_id and is_published) then
  raise exception 'Tour không còn nhận yêu cầu'; end if;
 if p_name is null or p_email is null or p_period is null
  or char_length(trim(p_name)) not between 2 and 120
  or char_length(p_email)>200 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  or char_length(trim(p_period)) not between 1 and 60
  or p_guests is null or p_guests not between 1 and 100
  or p_trip_type is null or p_trip_type not in ('standard','private','educational')
  or p_notes is null or char_length(p_notes)>1500 then
  raise exception 'Thông tin không hợp lệ'; end if;
 insert into public.bookings(tour_id,name,email,preferred_period,guests,trip_type,notes)
 values(p_tour_id,trim(p_name),lower(trim(p_email)),trim(p_period),p_guests,p_trip_type,trim(p_notes))
 returning reference into result;
 return result;
end; $$;
revoke all on function public.submit_booking(uuid,text,text,text,integer,text,text) from public;
grant execute on function public.submit_booking(uuid,text,text,text,integer,text,text) to anon,authenticated;
-- To grant access: set app_metadata.role = admin for a verified operator via Dashboard/server.
-- Enable bookings in Supabase Realtime publication to receive admin updates (optional).
notify pgrst, 'reload schema';
commit;
