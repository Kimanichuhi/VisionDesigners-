-- Enquiries (contact form + staff inbox), Expenses (money out) and Team (staff access).
-- Run after 20261222000000_init.sql and 20261228000000_table_grants.sql.

-- ---------------------------------------------------------------- enquiries
create sequence public.enquiry_no start 101;

create table public.enquiries (
  id text primary key default ('EQ-' || nextval('public.enquiry_no')),
  name text not null check (length(trim(name)) between 1 and 100),
  phone text not null default '' check (length(phone) <= 30),
  email text not null default '' check (length(email) <= 120),
  topic text not null default 'General'
    check (topic in ('General', 'Pricing', 'Weddings & groups', 'Existing order', 'Other')),
  message text not null check (length(trim(message)) between 1 and 2000),
  status text not null default 'New' check (status in ('New', 'Replied', 'Closed')),
  created_at timestamptz not null default now(),
  constraint enquiries_contact_check check (phone <> '' or email <> '')
);

alter table public.enquiries enable row level security;
create policy "enquiries: admin" on public.enquiries for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, update, delete on public.enquiries to authenticated;

-- Public contact form. Validates input and returns only the new enquiry id.
create function public.submit_enquiry(
  p_name text, p_phone text, p_email text, p_topic text, p_message text
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  new_id text;
  v_phone text := left(trim(coalesce(p_phone, '')), 30);
  v_email text := left(lower(trim(coalesce(p_email, ''))), 120);
begin
  if length(trim(coalesce(p_name, ''))) = 0 then raise exception 'Name is required'; end if;
  if length(trim(coalesce(p_message, ''))) = 0 then raise exception 'Message is required'; end if;
  if v_phone = '' and v_email = '' then raise exception 'A phone number or email is required'; end if;

  insert into public.enquiries (name, phone, email, topic, message)
  values (
    left(trim(p_name), 100),
    v_phone,
    v_email,
    case when p_topic in ('General', 'Pricing', 'Weddings & groups', 'Existing order', 'Other') then p_topic else 'General' end,
    left(trim(p_message), 2000)
  )
  returning id into new_id;
  return new_id;
end;
$$;

revoke execute on function public.submit_enquiry(text, text, text, text, text) from public;
grant execute on function public.submit_enquiry(text, text, text, text, text) to anon, authenticated;

-- ---------------------------------------------------------------- expenses
create sequence public.expense_no start 101;

create table public.expenses (
  id text primary key default ('EX-' || nextval('public.expense_no')),
  date date not null default current_date,
  category text not null
    check (category in ('Fabric & materials', 'Rent', 'Wages', 'Utilities', 'Transport', 'Marketing', 'Equipment', 'Other')),
  description text not null check (length(trim(description)) between 1 and 200),
  amount integer not null check (amount > 0),
  method text not null default 'M-Pesa' check (method in ('M-Pesa', 'Cash', 'Bank')),
  created_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index expenses_date_idx on public.expenses (date desc);

alter table public.expenses enable row level security;
create policy "expenses: admin" on public.expenses for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant select, insert, update, delete on public.expenses to authenticated;
grant usage on sequence public.expense_no to authenticated;

-- ---------------------------------------------------------------- team (staff access)
-- Staff give or remove admin access from the dashboard instead of the SQL editor.
-- Rules: only admins may call it, nobody can change their own role (so the shop can
-- never lock itself out by accident), and only the two known roles are accepted.
create function public.set_user_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'Only staff can change access' using errcode = '42501';
  end if;
  if p_user = auth.uid() then
    raise exception 'You cannot change your own access';
  end if;
  if p_role not in ('admin', 'client') then
    raise exception 'Unknown role';
  end if;
  update public.profiles set role = p_role where id = p_user;
  if not found then
    raise exception 'No such account';
  end if;
end;
$$;

revoke execute on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;
