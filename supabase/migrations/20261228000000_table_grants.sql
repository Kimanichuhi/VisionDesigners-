-- Explicit table privileges.
-- Newer Supabase projects no longer grant every role access to new tables automatically,
-- so without this even an admin gets "permission denied for table ...".
-- Privileges decide which operations a role may attempt; the RLS policies in the init
-- migration still decide which rows (if any) it gets. Run this after the init migration.

-- anon (visitors who are not logged in): NO direct table access at all.
-- They only book and track orders through create_booking() and track_order().
revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

-- authenticated (logged-in users): RLS limits clients to their own profile and bookings,
-- and only admins get rows from the staff tables.
grant select on public.profiles to authenticated;
grant select, insert, update, delete on public.clients, public.bookings, public.fabrics, public.alterations
  to authenticated;
grant select on public.mpesa_payments to authenticated;
grant usage on sequence public.client_no, public.booking_no, public.alteration_no to authenticated;

-- service_role (the server's secret key, used only by the M-Pesa callback): bypasses RLS.
grant select, insert, update on public.mpesa_payments to service_role;
