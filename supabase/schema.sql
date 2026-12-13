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
-- Demo orders are separate from real enquiries and never represent real payments.
create table if not exists public.demo_orders (
 reference text primary key check (reference ~ '^DEMO-[A-F0-9]{12}$'),
 name text not null, email text not null, departure_date date not null,
 guests integer not null check (guests between 1 and 100),
 total_vnd bigint not null check (total_vnd > 0),
 payment_status text not null default 'simulated' check (payment_status='simulated'),
 status text not null default 'new' check (status in ('new','contacted','confirmed','cancelled')),
 details jsonb not null, created_at timestamptz not null default now()
);
alter table public.demo_orders enable row level security;
drop policy if exists "Admins read demo orders" on public.demo_orders;
create policy "Admins read demo orders" on public.demo_orders for select to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "Admins update demo orders" on public.demo_orders;
create policy "Admins update demo orders" on public.demo_orders for update to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='admin')
 with check ((auth.jwt()->'app_metadata'->>'role')='admin');
create or replace function public.submit_demo_order(p_order jsonb)
returns text language plpgsql security definer set search_path=public as $$
declare
 s jsonb; g integer; departure date; unit bigint; base bigint; upgrade bigint; addon bigint := 0;
 merchandise bigint := 0; reduction bigint := 0; total bigint; code text; pkg text; quantity integer; item text;
begin
 if p_order is null or jsonb_typeof(p_order)<>'object' or octet_length(p_order::text)>15000
  or coalesce(p_order->>'reference','') !~ '^DEMO-[A-F0-9]{12}$'
  or coalesce(p_order->>'paymentStatus','')<>'simulated'
  or coalesce(p_order->>'method','') not in ('Visa','Mastercard')
  or coalesce(p_order->>'language','') not in ('vi','en')
  or char_length(trim(coalesce(p_order->>'name',''))) not between 2 and 120
  or char_length(coalesce(p_order->>'email',''))>200
  or coalesce(p_order->>'email','') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
  raise exception 'Invalid demo order'; end if;
 s := p_order->'selection';
 g := (s->>'guests')::integer; departure := (s->>'date')::date; pkg := s->>'package';
 if g is null or g not between 1 and 100 or departure is null or departure <= (now() at time zone 'Asia/Ho_Chi_Minh')::date
  or pkg is null or pkg not in ('standard','one-to-one','private','educational')
  or jsonb_typeof(s->'items') is distinct from 'object' or jsonb_typeof(s->'extras') is distinct from 'array' then
  raise exception 'Invalid selection'; end if;
 if exists(select 1 from jsonb_array_elements_text(s->'extras') x where x not in ('bath','foot','tea')) then
  raise exception 'Invalid extra'; end if;
 unit := case when g>=4 or departure >= (now() at time zone 'Asia/Ho_Chi_Minh')::date+30 then 6500000 else 7100000 end;
 base := unit*g;
 upgrade := g * case pkg when 'one-to-one' then 900000 when 'private' then 600000 when 'educational' then 300000 else 0 end;
 if (s->'extras') ? 'bath' then addon := addon+150000*g; end if;
 if (s->'extras') ? 'foot' then addon := addon+80000*g; end if;
 if (s->'extras') ? 'tea' then addon := addon+120000*g; end if;
 for item in select jsonb_object_keys(s->'items') loop
  if item not in ('pouch','scarf','cover') then raise exception 'Invalid item'; end if;
  quantity := (s->'items'->>item)::integer;
  if quantity is null or quantity not between 0 and 20 then raise exception 'Invalid quantity'; end if;
  merchandise := merchandise + quantity * case item when 'pouch' then 250000 when 'scarf' then 450000 else 180000 end;
 end loop;
 code := upper(trim(coalesce(s->>'coupon','')));
 if code not in ('','FRIEND5','RETURN10') then raise exception 'Invalid coupon'; end if;
 reduction := case code when 'FRIEND5' then round(base*0.05) when 'RETURN10' then round(base*0.10) else 0 end;
 total := base+upgrade+addon+merchandise-reduction;
 -- The server calculates the demo total independently of browser-provided pricing.
 insert into public.demo_orders(reference,name,email,departure_date,guests,total_vnd,details)
 values(p_order->>'reference',trim(p_order->>'name'),lower(trim(p_order->>'email')),departure,g,total,
 jsonb_build_object('selection',s,'method',p_order->>'method','language',p_order->>'language','paymentStatus','simulated'))
 on conflict(reference) do nothing;
 return p_order->>'reference';
end; $$;
revoke all on function public.submit_demo_order(jsonb) from public;
grant execute on function public.submit_demo_order(jsonb) to anon,authenticated;
-- Two-way visitor consultation. The unguessable visitor secret is stored only as a hash.
create table if not exists public.consultations (
 id uuid primary key default gen_random_uuid(), token_hash text unique not null,
 name text not null, email text not null, created_at timestamptz not null default now()
);
create table if not exists public.consultation_messages (
 id bigint generated always as identity primary key,
 conversation_id uuid not null references public.consultations(id) on delete cascade,
 sender text not null check(sender in ('visitor','admin')),
 body text not null check(char_length(trim(body)) between 1 and 2000),
 created_at timestamptz not null default now()
);
alter table public.consultations enable row level security;
alter table public.consultation_messages enable row level security;
drop policy if exists "Admins read consultations" on public.consultations;
create policy "Admins read consultations" on public.consultations for select to authenticated using ((auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "Admins read messages" on public.consultation_messages;
create policy "Admins read messages" on public.consultation_messages for select to authenticated using ((auth.jwt()->'app_metadata'->>'role')='admin');
drop policy if exists "Admins reply" on public.consultation_messages;
create policy "Admins reply" on public.consultation_messages for insert to authenticated with check ((auth.jwt()->'app_metadata'->>'role')='admin' and sender='admin');
create or replace function public.consultation_visit(p_token text,p_action text,p_body text default '',p_name text default '',p_email text default '')
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare cid uuid; hashed text;
begin
 if p_token is null or p_token !~ '^[a-f0-9-]{72}$' or p_action is null or p_action not in ('start','read','send') then raise exception 'Invalid request'; end if;
 hashed := encode(digest(p_token,'sha256'),'hex');
 select id into cid from public.consultations where token_hash=hashed;
 if p_action='start' then
  if p_name is null or char_length(trim(p_name)) not between 2 and 120 or p_email is null or char_length(p_email)>200 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'Invalid contact'; end if;
  if cid is null then
   insert into public.consultations(token_hash,name,email) values(hashed,trim(p_name),lower(trim(p_email))) returning id into cid;
  end if;
 end if;
 if cid is null then raise exception 'Conversation unavailable'; end if;
 if p_action in ('start','send') then
  -- Lock the thread while checking the visitor send limit.
  perform 1 from public.consultations where id=cid for update;
  if p_body is null or char_length(trim(p_body)) not between 1 and 2000 then raise exception 'Invalid message'; end if;
  if (select count(*) from public.consultation_messages where conversation_id=cid and sender='visitor' and created_at>now()-interval '1 minute')>=10 then raise exception 'Please wait before sending again'; end if;
  insert into public.consultation_messages(conversation_id,sender,body) values(cid,'visitor',trim(p_body));
 end if;
 return coalesce((select jsonb_agg(row_to_json(m) order by m.id) from (select id,body,sender,created_at from public.consultation_messages where conversation_id=cid order by id desc limit 200) m),'[]'::jsonb);
end; $$;
revoke all on function public.consultation_visit(text,text,text,text,text) from public;
grant execute on function public.consultation_visit(text,text,text,text,text) to anon,authenticated;
grant select on public.consultations,public.consultation_messages to authenticated;
grant insert on public.consultation_messages to authenticated;
grant usage,select on sequence public.consultation_messages_id_seq to authenticated;
-- Visitor feedback. Emails are stored privately and masked before leaving the database.
create table if not exists public.feedback (
 id uuid primary key default gen_random_uuid(),
 name text not null check(char_length(trim(name)) between 2 and 80),
 email text not null check(char_length(email)<=200 and position('@' in email)>1),
 rating integer not null check(rating between 1 and 5),
 body text not null check(char_length(trim(body)) between 5 and 1200),
 is_published boolean not null default true,
 created_at timestamptz not null default now()
);
alter table public.feedback enable row level security;
drop policy if exists "Admins manage feedback" on public.feedback;
create policy "Admins manage feedback" on public.feedback for all to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='admin')
 with check ((auth.jwt()->'app_metadata'->>'role')='admin');
-- Like/dislike counters, kept in sync with one vote per browser per review.
alter table public.feedback add column if not exists likes integer not null default 0;
alter table public.feedback add column if not exists dislikes integer not null default 0;
create table if not exists public.feedback_votes (
 feedback_id uuid not null references public.feedback(id) on delete cascade,
 voter_hash text not null check(char_length(voter_hash)=64),
 vote text not null check(vote in ('like','dislike')),
 created_at timestamptz not null default now(),
 primary key (feedback_id, voter_hash)
);
alter table public.feedback_votes enable row level security;
drop policy if exists "Admins read feedback votes" on public.feedback_votes;
create policy "Admins read feedback votes" on public.feedback_votes for select to authenticated
 using ((auth.jwt()->'app_metadata'->>'role')='admin');
-- Keeps the local part's first characters and masks the rest, e.g. ducviet@gmail.com -> duc***@gmail.com.
create or replace function public.mask_email(p_email text,p_keep integer default 3)
returns text language sql immutable as $$
 select case when p_email is null or position('@' in p_email)=0 then ''
  else left(split_part(p_email,'@',1),greatest(0,least(p_keep,char_length(split_part(p_email,'@',1)))))
   || '***@' || split_part(p_email,'@',2) end;
$$;
create or replace function public.submit_feedback(p_name text,p_email text,p_rating integer,p_body text)
returns text language plpgsql security definer set search_path=public as $$
begin
 if p_name is null or p_email is null or p_body is null
  or char_length(trim(p_name)) not between 2 and 80
  or char_length(p_email)>200 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  or p_rating is null or p_rating not between 1 and 5
  or char_length(trim(p_body)) not between 5 and 1200 then
  raise exception 'Invalid feedback'; end if;
 -- Same email may not post more than three reviews in an hour.
 if (select count(*) from public.feedback where email=lower(trim(p_email)) and created_at>now()-interval '1 hour')>=3 then
  raise exception 'Please wait before posting again'; end if;
 insert into public.feedback(name,email,rating,body) values(trim(p_name),lower(trim(p_email)),p_rating,trim(p_body));
 return 'ok';
end; $$;
revoke all on function public.submit_feedback(text,text,integer,text) from public;
grant execute on function public.submit_feedback(text,text,integer,text) to anon,authenticated;
-- Returns published reviews with masked emails; the raw address never leaves the database.
create or replace function public.list_feedback(p_limit integer default 30)
returns jsonb language sql stable security definer set search_path=public as $$
 select coalesce(jsonb_agg(row_to_json(f) order by f.created_at desc),'[]'::jsonb) from (
  select id,name,public.mask_email(email) as email,rating,body,likes,dislikes,created_at
  from public.feedback where is_published order by created_at desc limit least(greatest(coalesce(p_limit,30),1),100)
 ) f;
$$;
revoke all on function public.list_feedback(integer) from public;
grant execute on function public.list_feedback(integer) to anon,authenticated;
-- One vote per browser per review; passing an empty vote removes it. Counts are recomputed server-side.
create or replace function public.vote_feedback(p_feedback_id uuid,p_voter text,p_vote text)
returns jsonb language plpgsql security definer set search_path=public,extensions as $$
declare hashed text; v_likes integer; v_dislikes integer;
begin
 if p_feedback_id is null or p_voter is null or p_voter !~ '^[a-f0-9]{32,72}$'
  or p_vote is null or p_vote not in ('like','dislike','') then raise exception 'Invalid vote'; end if;
 if not exists(select 1 from public.feedback where id=p_feedback_id and is_published) then raise exception 'Review unavailable'; end if;
 hashed := encode(digest(p_voter,'sha256'),'hex');
 perform 1 from public.feedback where id=p_feedback_id for update;
 if p_vote='' then
  delete from public.feedback_votes where feedback_id=p_feedback_id and voter_hash=hashed;
 else
  insert into public.feedback_votes(feedback_id,voter_hash,vote) values(p_feedback_id,hashed,p_vote)
  on conflict(feedback_id,voter_hash) do update set vote=excluded.vote;
 end if;
 select count(*) filter(where vote='like'),count(*) filter(where vote='dislike')
  into v_likes,v_dislikes from public.feedback_votes where feedback_id=p_feedback_id;
 update public.feedback set likes=v_likes,dislikes=v_dislikes where id=p_feedback_id;
 return jsonb_build_object('likes',v_likes,'dislikes',v_dislikes,'vote',p_vote);
end; $$;
revoke all on function public.vote_feedback(uuid,text,text) from public;
grant execute on function public.vote_feedback(uuid,text,text) to anon,authenticated;
grant select on public.feedback_votes to authenticated;
grant select,update,delete on public.feedback to authenticated;
notify pgrst, 'reload schema';
commit;
