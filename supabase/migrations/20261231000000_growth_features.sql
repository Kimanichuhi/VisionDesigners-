-- Growth features: safer customer accounts, customer portal, M-Pesa "Pay now", payment
-- ledger + receipts, appointment time slots + reminders, editable website content,
-- wedding group orders, and the workshop board (tailor + fabric used per order).
-- Run after 20261230000000_customer_accounts.sql. Safe to run on a live shop: it only adds.

-- =============================================================== 1. security fix
-- A customer used to see every booking made with "their" email. While email confirmation is
-- off, anyone could sign up with someone else's email and see those bookings. Now a customer
-- sees only bookings made while signed in to their own account (create_booking stores it).
drop policy if exists "bookings: client reads own" on public.bookings;
create policy "bookings: client reads own" on public.bookings for select to authenticated
  using (user_id = (select auth.uid()));

-- =============================================================== 2. profiles: phone
alter table public.profiles add column if not exists phone text not null default ''
  check (length(phone) <= 30);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100),
    left(coalesce(new.raw_user_meta_data ->> 'phone', ''), 30)
  );
  return new;
end;
$$;

-- A signed-in customer edits their own name and phone (never their role).
create function public.update_my_profile(p_name text, p_phone text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first' using errcode = '42501'; end if;
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'Name is required'; end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) not between 9 and 15 then
    raise exception 'Phone is invalid';
  end if;
  update public.profiles
     set full_name = left(trim(p_name), 100), phone = left(trim(p_phone), 30)
   where id = auth.uid();
end;
$$;
revoke execute on function public.update_my_profile(text, text) from public, anon;
grant execute on function public.update_my_profile(text, text) to authenticated;

-- =============================================================== 3. editable website content
-- One JSON document per section (contact details, prices, gallery...). Everyone may read it;
-- only staff may change it. The website falls back to its built-in text for a missing key.
create table public.site_content (
  key text primary key check (key in (
    'contact', 'services', 'collections', 'gallery', 'journal', 'testimonials', 'faqs', 'booking', 'workshop'
  )),
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid() references auth.users (id) on delete set null
);
create trigger site_content_updated_at before update on public.site_content
  for each row execute function public.set_updated_at();
-- set_updated_at() writes updated_at; that column exists here too.

alter table public.site_content enable row level security;
create policy "site content: everyone reads" on public.site_content for select to anon, authenticated using (true);
create policy "site content: admin writes" on public.site_content for insert to authenticated
  with check ((select public.is_admin()));
create policy "site content: admin updates" on public.site_content for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "site content: admin deletes" on public.site_content for delete to authenticated
  using ((select public.is_admin()));
grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;

-- Photos uploaded from the dashboard (public bucket: anyone can view, only staff can upload).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-images', 'site-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
create policy "site images: admin uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-images' and (select public.is_admin()));
create policy "site images: admin updates" on storage.objects for update to authenticated
  using (bucket_id = 'site-images' and (select public.is_admin()));
create policy "site images: admin deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'site-images' and (select public.is_admin()));

-- =============================================================== 4. appointment time slots
alter table public.bookings add column if not exists time text
  check (time is null or time ~ '^[0-2][0-9]:[0-5][0-9]$');
alter table public.bookings add column if not exists reminder_sent_at timestamptz;
create index if not exists bookings_date_time_idx on public.bookings (date, time);

-- Bookable times and how many people fit in one slot. Staff can change them on the
-- dashboard (site_content 'booking'); these are the defaults.
create function public.booking_settings(out slots text[], out capacity integer)
language sql stable security definer set search_path = '' as $$
  select
    coalesce(
      (select array_agg(s order by s) from jsonb_array_elements_text(c.value -> 'slots') s),
      array['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00']
    ),
    greatest(1, least(20, coalesce((c.value ->> 'capacity')::int, 1)))
  from (select 1) one
  left join public.site_content c on c.key = 'booking';
$$;

-- Which times on a day are already full (no names, no phones: just the times).
create function public.full_slots(p_date date) returns setof text
language sql stable security definer set search_path = '' as $$
  select b.time
  from public.bookings b, public.booking_settings() s
  where b.date = p_date and b.time is not null
  group by b.time, s.capacity
  having count(*) >= s.capacity;
$$;

drop function if exists public.create_booking(text, text, text, date, text, text);
create function public.create_booking(
  p_name text, p_phone text, p_email text, p_date date, p_time text, p_service text, p_notes text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  new_id text;
  v_time text := nullif(trim(coalesce(p_time, '')), '');
  v_slots text[];
  v_capacity integer;
  v_taken integer;
begin
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'Name is required'; end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 9 then raise exception 'Phone is invalid'; end if;
  if p_date is null then raise exception 'Date is required'; end if;
  if p_date < (now() at time zone 'Africa/Nairobi')::date then raise exception 'Please choose a date from today onwards'; end if;
  if p_date > (now() at time zone 'Africa/Nairobi')::date + 365 then raise exception 'Please choose a date within the next year'; end if;

  if v_time is not null then
    select slots, capacity into v_slots, v_capacity from public.booking_settings();
    if not (v_time = any (v_slots)) then raise exception 'That time is not available'; end if;
    -- One booking at a time per slot, so two people can never take the last place together.
    perform pg_advisory_xact_lock(hashtext('booking:' || p_date::text || ' ' || v_time));
    select count(*) into v_taken from public.bookings where date = p_date and time = v_time;
    if v_taken >= v_capacity then raise exception 'That time has just been booked. Please choose another'; end if;
  end if;

  insert into public.bookings (name, phone, email, date, time, service, notes, user_id)
  values (
    left(trim(p_name), 100),
    left(trim(p_phone), 30),
    left(lower(trim(coalesce(p_email, ''))), 120),
    p_date,
    v_time,
    coalesce(nullif(left(trim(coalesce(p_service, '')), 150), ''), 'Bespoke Consultation'),
    left(trim(coalesce(p_notes, '')), 1000),
    auth.uid()
  )
  returning id into new_id;
  return new_id;
end;
$$;

revoke execute on function public.booking_settings() from public;
revoke execute on function public.full_slots(date) from public;
revoke execute on function public.create_booking(text, text, text, date, text, text, text) from public;
grant execute on function public.booking_settings() to anon, authenticated;
grant execute on function public.full_slots(date) to anon, authenticated;
grant execute on function public.create_booking(text, text, text, date, text, text, text) to anon, authenticated;

-- =============================================================== 5. weddings (group orders)
create sequence public.wedding_no start 101;
create table public.weddings (
  id text primary key default ('WD-' || nextval('public.wedding_no')),
  title text not null check (length(trim(title)) between 1 and 120),
  wedding_date date,
  contact_name text not null default '' check (length(contact_name) <= 100),
  contact_phone text not null default '' check (length(contact_phone) <= 30),
  package text not null default '' check (length(package) <= 80),
  discount_pct integer not null default 0 check (discount_pct between 0 and 50),
  notes text not null default '' check (length(notes) <= 1000),
  status text not null default 'Planning' check (status in ('Planning', 'In Progress', 'Completed')),
  created_at timestamptz not null default now()
);
alter table public.weddings enable row level security;
create policy "weddings: admin" on public.weddings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update, delete on public.weddings to authenticated;
grant usage on sequence public.wedding_no to authenticated;

-- =============================================================== 6. orders: account, wedding, workshop
alter table public.clients add column if not exists user_id uuid references auth.users (id) on delete set null;
alter table public.clients add column if not exists wedding_id text references public.weddings (id) on delete set null;
alter table public.clients add column if not exists wedding_role text not null default '' check (length(wedding_role) <= 40);
alter table public.clients add column if not exists assigned_to text not null default '' check (length(assigned_to) <= 60);
alter table public.clients add column if not exists fabric_code text references public.fabrics (code) on update cascade on delete set null;
alter table public.clients add column if not exists fabric_meters numeric(6, 2) not null default 0 check (fabric_meters >= 0 and fabric_meters <= 50);
alter table public.clients add column if not exists fabric_deducted_at timestamptz;
alter table public.clients add column if not exists notified_status text not null default '';
create index if not exists clients_user_idx on public.clients (user_id);
create index if not exists clients_wedding_idx on public.clients (wedding_id);

-- A customer reads their own orders (and measurements) once staff link the order to their account.
create policy "clients: owner reads own" on public.clients for select to authenticated
  using (user_id = (select auth.uid()));

-- Fabric leaves the stock once, automatically, when the order moves past "Measured".
create function public.deduct_order_fabric() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.fabric_code is not null and new.fabric_meters > 0 and new.fabric_deducted_at is null
     and new.status <> 'Measured' then
    update public.fabrics set meters = greatest(0, meters - new.fabric_meters) where code = new.fabric_code;
    new.fabric_deducted_at := now();
  end if;
  return new;
end;
$$;
create trigger clients_deduct_fabric before insert or update on public.clients
  for each row execute function public.deduct_order_fabric();
revoke execute on function public.deduct_order_fabric() from public, anon, authenticated;

-- =============================================================== 7. payment ledger (receipts)
-- Every payment is a row; the order's "paid" total follows automatically.
create table public.order_payments (
  id bigint generated always as identity primary key,
  client_id text not null references public.clients (id) on delete cascade,
  amount integer not null check (amount > 0),
  method text not null default 'M-Pesa' check (method in ('M-Pesa', 'Cash', 'Bank')),
  reference text not null default '' check (length(reference) <= 40),
  note text not null default '' check (length(note) <= 200),
  paid_at timestamptz not null default now(),
  created_by uuid default auth.uid() references auth.users (id) on delete set null
);
create index order_payments_client_idx on public.order_payments (client_id, paid_at);
create index order_payments_paid_at_idx on public.order_payments (paid_at);

create function public.apply_order_payment() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.clients
       set paid = paid + new.amount,
           mpesa = case when new.method = 'M-Pesa' and new.reference <> '' then upper(new.reference) else mpesa end
     where id = new.client_id;
    return new;
  end if;
  update public.clients set paid = greatest(0, paid - old.amount) where id = old.client_id;
  return old;
end;
$$;
create trigger order_payments_apply after insert or delete on public.order_payments
  for each row execute function public.apply_order_payment();
revoke execute on function public.apply_order_payment() from public, anon, authenticated;

alter table public.order_payments enable row level security;
create policy "order payments: admin" on public.order_payments for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "order payments: owner reads own" on public.order_payments for select to authenticated
  using (exists (select 1 from public.clients c where c.id = client_id and c.user_id = (select auth.uid())));
grant select, insert, delete on public.order_payments to authenticated;
grant usage on sequence public.order_payments_id_seq to authenticated;

-- One group payment for a wedding, shared out over members who still owe (oldest order first).
create function public.apply_group_payment(p_wedding text, p_amount integer, p_method text, p_reference text)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v_left integer := p_amount;
  v_owing integer;
  v_part integer;
  v_rows integer := 0;
  m record;
begin
  if not public.is_admin() then raise exception 'Only staff can record payments' using errcode = '42501'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Amount must be more than zero'; end if;
  if p_method not in ('M-Pesa', 'Cash', 'Bank') then raise exception 'Unknown payment method'; end if;
  select coalesce(sum(greatest(0, total - paid)), 0) into v_owing from public.clients where wedding_id = p_wedding;
  if v_owing = 0 then raise exception 'Nothing is owed on this wedding'; end if;
  if p_amount > v_owing then raise exception 'That is more than the KES % still owed', v_owing; end if;

  for m in select id, greatest(0, total - paid) as owing from public.clients
           where wedding_id = p_wedding and total > paid order by created_at, id loop
    exit when v_left = 0;
    v_part := least(v_left, m.owing);
    insert into public.order_payments (client_id, amount, method, reference, note)
    values (m.id, v_part, p_method, left(upper(trim(coalesce(p_reference, ''))), 40), 'Group payment ' || p_wedding);
    v_left := v_left - v_part;
    v_rows := v_rows + 1;
  end loop;
  return v_rows;
end;
$$;
revoke execute on function public.apply_group_payment(text, integer, text, text) from public, anon;
grant execute on function public.apply_group_payment(text, integer, text, text) to authenticated;

-- =============================================================== 8. M-Pesa "Pay now" (STK Push)
-- The website asks Safaricom to send a payment prompt to the customer's phone and remembers
-- the request here. When Safaricom confirms it (/api/mpesa/callback), the payment is added
-- to the order exactly once.
create table public.mpesa_requests (
  checkout_request_id text primary key,
  merchant_request_id text not null default '',
  client_id text not null references public.clients (id) on delete cascade,
  amount integer not null check (amount > 0),
  phone text not null,
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  applied_at timestamptz
);
create index mpesa_requests_client_idx on public.mpesa_requests (client_id, created_at desc);
alter table public.mpesa_requests enable row level security;
create policy "mpesa requests: admin read" on public.mpesa_requests for select to authenticated
  using ((select public.is_admin()));
grant select on public.mpesa_requests to authenticated;

create function public.apply_mpesa_callback(p_checkout text, p_receipt text, p_amount numeric) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_client text;
  v_amount integer;
begin
  update public.mpesa_requests set applied_at = now()
   where checkout_request_id = p_checkout and applied_at is null
  returning client_id, amount into v_client, v_amount;
  if v_client is null then return null; end if; -- unknown or already applied
  insert into public.order_payments (client_id, amount, method, reference, note, created_by)
  values (v_client, greatest(1, round(coalesce(p_amount, v_amount))::int), 'M-Pesa', left(upper(coalesce(p_receipt, '')), 40), 'Paid online (M-Pesa prompt)', null);
  return v_client;
end;
$$;
revoke execute on function public.apply_mpesa_callback(text, text, numeric) from public, anon, authenticated;

-- The server (secret key) needs these for "Pay now", the callback and appointment reminders.
grant select on public.clients, public.bookings, public.profiles, public.site_content to service_role;
grant update (reminder_sent_at) on public.bookings to service_role;
grant select, insert, update on public.mpesa_requests to service_role;
grant select, insert on public.order_payments to service_role;
grant execute on function public.apply_mpesa_callback(text, text, numeric) to service_role;

-- =============================================================== 9. customers tab: use the new links
create or replace function public.admin_customer_accounts()
returns table (
  id uuid,
  email text,
  full_name text,
  role text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  email_confirmed_at timestamptz,
  phone text,
  bookings_count integer,
  last_booking_date date,
  enquiries_count integer,
  orders_count integer
)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_admin() then
    raise exception 'Only staff can see customer accounts' using errcode = '42501';
  end if;
  return query
  with b as (
    select p.id as uid, bk.*
    from public.profiles p
    join public.bookings bk
      on bk.user_id = p.id or (p.email <> '' and lower(bk.email) = lower(p.email))
  ),
  phones as (
    select distinct on (uid) uid, phone from b order by uid, created_at desc
  ),
  keys as (
    select p.id as uid, public.phone_key(p.phone) as k from public.profiles p where length(public.phone_key(p.phone)) = 9
    union
    select uid, public.phone_key(phone) from b where length(public.phone_key(phone)) = 9
  )
  select
    p.id,
    p.email,
    p.full_name,
    p.role,
    p.created_at,
    u.last_sign_in_at,
    u.email_confirmed_at,
    coalesce(nullif(p.phone, ''), ph.phone, ''),
    (select count(*)::int from b where b.uid = p.id),
    (select max(b.date) from b where b.uid = p.id),
    (select count(*)::int from public.enquiries e where p.email <> '' and lower(e.email) = lower(p.email)),
    (select count(*)::int from public.clients c
      where c.user_id = p.id
         or public.phone_key(c.phone) in (select k.k from keys k where k.uid = p.id))
  from public.profiles p
  left join auth.users u on u.id = p.id
  left join phones ph on ph.uid = p.id
  order by p.created_at desc;
end;
$$;

create or replace function public.admin_customer_detail(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_email text;
  v_phone text;
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only staff can see customer accounts' using errcode = '42501';
  end if;
  select lower(email), phone into v_email, v_phone from public.profiles where id = p_user;
  if not found then
    raise exception 'No such account';
  end if;

  with b as (
    select * from public.bookings
    where user_id = p_user or (v_email <> '' and lower(email) = v_email)
  ),
  keys as (
    select public.phone_key(v_phone) as k where length(public.phone_key(v_phone)) = 9
    union
    select public.phone_key(phone) from b where length(public.phone_key(phone)) = 9
  )
  select jsonb_build_object(
    'bookings', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'date', date, 'time', time, 'service', service, 'status', status,
        'phone', phone, 'notes', notes, 'createdAt', created_at
      ) order by date desc) from b), '[]'::jsonb),
    'enquiries', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'topic', e.topic, 'message', e.message, 'status', e.status, 'createdAt', e.created_at
      ) order by e.created_at desc)
      from public.enquiries e where v_email <> '' and lower(e.email) = v_email), '[]'::jsonb),
    'orders', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', c.id, 'orderDesc', c.order_desc, 'status', c.status, 'due', c.due,
        'total', c.total, 'paid', c.paid, 'linked', c.user_id = p_user
      ) order by c.created_at desc)
      from public.clients c
      where c.user_id = p_user or public.phone_key(c.phone) in (select k from keys)), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

-- Staff link (or unlink) an order to a customer account, so it appears in their portal.
create function public.link_order_to_account(p_order text, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Only staff can link orders' using errcode = '42501'; end if;
  if p_user is not null and not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'No such account';
  end if;
  update public.clients set user_id = p_user where id = p_order;
  if not found then raise exception 'No such order'; end if;
end;
$$;
revoke execute on function public.link_order_to_account(text, uuid) from public, anon;
grant execute on function public.link_order_to_account(text, uuid) to authenticated;
