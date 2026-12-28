-- Demo data (the same records the original single-file site shipped with).
-- Loaded automatically by `supabase db reset` locally. Do not run it on your live project
-- unless you want these sample records there.

insert into public.clients (id, name, phone, order_desc, total, paid, mpesa, due, status, measurements) values
  ('VD-101', 'George Mwangi', '0712 111 222', '3-Piece Ceremonial Suit', 26000, 16000, 'SJL48K9M2P', '2026-12-27', 'Basted Fitting',
   '{"Chest": 40, "Waist": 34, "Shoulder": 18.5, "Sleeve Length": 25}'),
  ('VD-102', 'Eric Mutua', '0722 333 444', 'Obsidian Director (VD-G03)', 19500, 19500, 'SJM92T4L1K', '2026-12-22', 'Ready for Pickup',
   '{"Chest": 42, "Waist": 36, "Shoulder": 19, "Sleeve Length": 25.5}');
select setval('public.client_no', 102);

insert into public.bookings (id, name, phone, email, date, service, notes, status) values
  ('BK-101', 'Brian Kamau', '0712 456 789', 'brian@example.com', '2026-12-23', '3-Piece Ceremonial Suit', 'Wedding fitting with best man', 'Confirmed'),
  ('BK-102', 'Kevin Ochieng', '0722 987 654', 'kevin@example.com', '2026-12-26', 'VD-G05 - Sovereign 6x2 Navy', 'Coming from Nakuru', 'Pending');
select setval('public.booking_no', 102);

insert into public.fabrics (code, name, type, color, meters, price) values
  ('FAB-001', 'Super 150s Italian Wool', 'Wool', 'Midnight Navy', 22, 3200),
  ('FAB-002', 'Highland Worsted Wool', 'Wool', 'Jungle Green', 18, 2900),
  ('FAB-003', 'Pure Irish Garden Linen', 'Linen', 'Warm Sand', 16, 2400);

insert into public.alterations (id, client, garment, type, due, fee, status) values
  ('ALT-201', 'George Mwangi', 'Charcoal Trousers', 'Hemming', '2026-12-22', 800, 'In Progress');
select setval('public.alteration_no', 201);
