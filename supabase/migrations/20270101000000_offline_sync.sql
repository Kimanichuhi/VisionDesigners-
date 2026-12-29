-- Offline sync: changes made without a connection are sent later from the device's outbox.
-- If a connection drops just after the server saved something, the device cannot know and
-- sends it again. client_ref (a random id made on the device) lets the database recognise
-- the repeat and ignore it, so a payment is never counted twice.
-- Safe to run more than once.

alter table public.clients add column if not exists client_ref text;
alter table public.order_payments add column if not exists client_ref text;
alter table public.expenses add column if not exists client_ref text;
alter table public.alterations add column if not exists client_ref text;

create unique index if not exists clients_client_ref_key on public.clients (client_ref);
create unique index if not exists order_payments_client_ref_key on public.order_payments (client_ref);
create unique index if not exists expenses_client_ref_key on public.expenses (client_ref);
create unique index if not exists alterations_client_ref_key on public.alterations (client_ref);

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clients_client_ref_len') then
    alter table public.clients add constraint clients_client_ref_len check (client_ref is null or length(client_ref) <= 64);
    alter table public.order_payments add constraint order_payments_client_ref_len check (client_ref is null or length(client_ref) <= 64);
    alter table public.expenses add constraint expenses_client_ref_len check (client_ref is null or length(client_ref) <= 64);
    alter table public.alterations add constraint alterations_client_ref_len check (client_ref is null or length(client_ref) <= 64);
  end if;
end $$;

-- Ask the API to pick up the new columns now.
notify pgrst, 'reload schema';
