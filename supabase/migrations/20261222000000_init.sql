-- Vision Designers: initial schema.
-- Security model:
--   * Every table has Row Level Security ON. The browser only ever uses the public (anon) key,
--     so these policies are the real gatekeeper, not the website.
--   * Staff = profiles.role = 'admin'. Admins can read/write everything.
--   * Clients (signed-in customers) can only read their own bookings.
--   * The public can only book an appointment and track an order, through two
--     SECURITY DEFINER functions that expose exactly what they need and nothing more.
--   * M-Pesa callbacks are written by the server with the secret key (bypasses RLS).

-- ---------------------------------------------------------------- readable ids
create sequence public.client_no start 101;
create sequence public.booking_no start 101;
create sequence public.alteration_no start 201;

-- ---------------------------------------------------------------- profiles
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  role text not null default 'client' check (role in ('admin', 'client')),
  created_at timestamptz not null default now()
);

-- Every new auth user gets a 'client' profile. Promote staff with:
--   update public.profiles set role = 'admin' where email = 'you@example.com';
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------- clients (+ their current order)
create table public.clients (
  id text primary key default ('VD-' || nextval('public.client_no')),
  name text not null check (length(trim(name)) between 1 and 100),
  phone text not null check (length(trim(phone)) between 1 and 30),
  order_desc text not null check (length(trim(order_desc)) between 1 and 200),
  total integer not null default 0 check (total >= 0),
  paid integer not null default 0 check (paid >= 0),
  mpesa text not null default '',
  due date,
  status text not null default 'Measured'
    check (status in ('Measured', 'Fabric Cut', 'Basted Fitting', 'Final Finishing', 'Ready for Pickup')),
  measurements jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- bookings
create table public.bookings (
  id text primary key default ('BK-' || nextval('public.booking_no')),
  name text not null check (length(trim(name)) between 1 and 100),
  phone text not null check (length(trim(phone)) between 1 and 30),
  email text not null default '' check (length(email) <= 120),
  date date not null,
  service text not null default 'Bespoke Consultation' check (length(service) <= 150),
  notes text not null default '' check (length(notes) <= 1000),
  status text not null default 'Pending' check (status in ('Pending', 'Confirmed', 'Completed')),
  user_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index bookings_email_idx on public.bookings (lower(email));

-- ---------------------------------------------------------------- fabric inventory
create table public.fabrics (
  code text primary key check (length(trim(code)) between 1 and 30),
  name text not null check (length(trim(name)) between 1 and 100),
  type text not null check (type in ('Wool', 'Linen', 'Velvet', 'Mohair')),
  color text not null check (length(trim(color)) between 1 and 60),
  meters numeric(8, 2) not null default 0 check (meters >= 0),
  price integer not null default 0 check (price >= 0),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- alterations
create table public.alterations (
  id text primary key default ('ALT-' || nextval('public.alteration_no')),
  client text not null check (length(trim(client)) between 1 and 100),
  garment text not null check (length(trim(garment)) between 1 and 100),
  type text not null check (type in ('Hemming', 'Waist Tapering', 'Sleeve Adjust', 'Repair')),
  due date,
  fee integer not null default 0 check (fee >= 0),
  status text not null default 'Pending' check (status in ('Pending', 'In Progress', 'Completed')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- M-Pesa (Daraja STK callbacks)
create table public.mpesa_payments (
  id bigint generated always as identity primary key,
  checkout_request_id text not null unique,
  merchant_request_id text not null default '',
  status text not null check (status in ('success', 'failed')),
  result_code integer not null,
  result_desc text not null default '',
  receipt_number text unique,
  amount numeric(12, 2),
  phone text,
  transaction_date text,
  raw jsonb not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- row level security
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.bookings enable row level security;
alter table public.fabrics enable row level security;
alter table public.alterations enable row level security;
alter table public.mpesa_payments enable row level security;

-- Profiles: read your own; admins read all. Nobody can change roles from the browser.
create policy "profiles: read own" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));

-- Staff-only tables
create policy "clients: admin" on public.clients for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "fabrics: admin" on public.fabrics for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "alterations: admin" on public.alterations for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "mpesa: admin read" on public.mpesa_payments for select to authenticated
  using ((select public.is_admin()));

-- Bookings: admins manage all; a signed-in client reads the ones made with their email.
create policy "bookings: admin" on public.bookings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "bookings: client reads own" on public.bookings for select to authenticated
  using (
    user_id = (select auth.uid())
    or lower(email) = lower(coalesce((select auth.jwt()) ->> 'email', ''))
  );

-- ---------------------------------------------------------------- public functions
-- Public booking form. Validates input and returns only the new booking id.
create function public.create_booking(
  p_name text, p_phone text, p_email text, p_date date, p_service text, p_notes text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  new_id text;
begin
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'Name is required'; end if;
  if length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) < 9 then raise exception 'Phone is invalid'; end if;
  if p_date is null then raise exception 'Date is required'; end if;

  insert into public.bookings (name, phone, email, date, service, notes, user_id)
  values (
    left(trim(p_name), 100),
    left(trim(p_phone), 30),
    left(lower(trim(coalesce(p_email, ''))), 120),
    p_date,
    coalesce(nullif(left(trim(coalesce(p_service, '')), 150), ''), 'Bespoke Consultation'),
    left(trim(coalesce(p_notes, '')), 1000),
    auth.uid()
  )
  returning id into new_id;
  return new_id;
end;
$$;

-- "Track My Suit": look up one order by id ("VD-101") or phone (at least 6 digits).
-- Returns the public view only: first name, no phone number, no measurements.
create function public.track_order(q text)
returns table (id text, first_name text, order_desc text, status text, due date, total integer, paid integer)
language sql stable security definer set search_path = '' as $$
  with needle as (select lower(regexp_replace(coalesce(q, ''), '\s', '', 'g')) as v)
  select c.id, split_part(c.name, ' ', 1), c.order_desc, c.status, c.due, c.total, c.paid
  from public.clients c, needle n
  where n.v <> ''
    and (lower(c.id) = n.v
         or (length(n.v) >= 6 and regexp_replace(c.phone, '\s', '', 'g') like '%' || n.v || '%'))
  order by (lower(c.id) = n.v) desc, c.created_at desc
  limit 1;
$$;

-- Atomic stock change, so two devices adjusting at once cannot overwrite each other.
-- SECURITY INVOKER: the fabrics RLS policy still applies, so only admins can call it usefully.
create function public.adjust_fabric_stock(p_code text, p_delta numeric) returns numeric
language sql security invoker set search_path = '' as $$
  update public.fabrics set meters = greatest(0, meters + p_delta) where code = p_code returning meters;
$$;

-- Lock function access down to exactly who needs it.
revoke execute on function public.create_booking(text, text, text, date, text, text) from public;
revoke execute on function public.track_order(text) from public;
revoke execute on function public.adjust_fabric_stock(text, numeric) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.create_booking(text, text, text, date, text, text) to anon, authenticated;
grant execute on function public.track_order(text) to anon, authenticated;
grant execute on function public.adjust_fabric_stock(text, numeric) to authenticated;
