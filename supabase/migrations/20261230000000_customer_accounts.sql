-- Customers tab: who has signed up on the website, with everything the shop knows about them.
-- Run after 20261229000000_enquiries_expenses_team.sql.
--
-- Sign-in details (last sign-in, email confirmed) live in auth.users, which the browser can
-- never read. These two functions run as the database owner, check that the caller is staff,
-- and return only the fields the dashboard shows (never passwords or tokens).

-- Helper: the last 9 digits of a phone number, so "0712 345 678" and "+254712345678" match.
create function public.phone_key(p text) returns text
language sql immutable set search_path = '' as $$
  select right(regexp_replace(coalesce(p, ''), '\D', '', 'g'), 9);
$$;

-- One row per account, newest first.
create function public.admin_customer_accounts()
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
  )
  select
    p.id,
    p.email,
    p.full_name,
    p.role,
    p.created_at,
    u.last_sign_in_at,
    u.email_confirmed_at,
    coalesce(ph.phone, ''),
    (select count(*)::int from b where b.uid = p.id),
    (select max(b.date) from b where b.uid = p.id),
    (select count(*)::int from public.enquiries e where p.email <> '' and lower(e.email) = lower(p.email)),
    (select count(*)::int from public.clients c
      where length(public.phone_key(c.phone)) = 9
        and public.phone_key(c.phone) in (select public.phone_key(b.phone) from b where b.uid = p.id))
  from public.profiles p
  left join auth.users u on u.id = p.id
  left join phones ph on ph.uid = p.id
  order by p.created_at desc;
end;
$$;

-- Everything linked to one account: bookings, messages and tailoring orders (matched by phone).
create function public.admin_customer_detail(p_user uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_email text;
  result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only staff can see customer accounts' using errcode = '42501';
  end if;
  select lower(email) into v_email from public.profiles where id = p_user;
  if not found then
    raise exception 'No such account';
  end if;

  with b as (
    select * from public.bookings
    where user_id = p_user or (v_email <> '' and lower(email) = v_email)
  )
  select jsonb_build_object(
    'bookings', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'date', date, 'service', service, 'status', status,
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
        'total', c.total, 'paid', c.paid
      ) order by c.created_at desc)
      from public.clients c
      where length(public.phone_key(c.phone)) = 9
        and public.phone_key(c.phone) in (select public.phone_key(phone) from b)), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

revoke execute on function public.admin_customer_accounts() from public, anon;
revoke execute on function public.admin_customer_detail(uuid) from public, anon;
grant execute on function public.admin_customer_accounts() to authenticated;
grant execute on function public.admin_customer_detail(uuid) to authenticated;
