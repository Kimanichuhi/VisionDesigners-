# Connecting Vision Designers to Supabase

About 10 minutes, once.

## 1. Create the project
1. Sign in at https://supabase.com and click **New project**.
2. Pick a region close to Kenya (e.g. *Frankfurt* or *South Africa* if offered), and save the database password somewhere safe.

## 2. Create the tables
Easiest: open **SQL Editor -> New query** and run each file in `supabase/migrations/`,
oldest first, in a fresh query each time:
1. `20261222000000_init.sql`: tables, security rules and functions.
2. `20261228000000_table_grants.sql`: table permissions. Newer Supabase projects do not
   grant them automatically; without this even staff get "permission denied for table".
3. `20261229000000_enquiries_expenses_team.sql`: the Enquiries inbox (Contact page form),
   Expenses, and the Team tab's "Make staff" button.
4. `20261230000000_customer_accounts.sql`: the Customers tab (who has signed up, last
   sign-in, and their bookings, messages and orders).
5. `20261231000000_growth_features.sql`: editable website content and photo uploads,
   appointment time slots, customer phone numbers and the My orders portal, payment
   history and receipts, M-Pesa Pay now, text reminders, weddings and the workshop board.
6. `20270101000000_offline_sync.sql`: lets changes made offline be sent again safely (a
   payment, order or expense is never saved twice if the connection drops mid-send).

(Or with the CLI: `npx supabase login`, `npx supabase link --project-ref <ref>`, `npx supabase db push`.)

Optional demo data (orders VD-101 / VD-102 etc.): run `supabase/seed.sql` the same way.
Skip it for a clean live shop.

## 3. Add the keys to the website
**Project Settings -> API Keys**. Copy `.env.example` to `.env.local` in the project root and fill in:

| Variable | Where from | Secret? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL | no |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_...`) or legacy *anon* key | no |
| `SUPABASE_SECRET_KEY` | Secret key (`sb_secret_...`) or legacy *service_role* key | **yes** |

Restart `npm run dev` after editing `.env.local`. On your host (Vercel etc.) add the same three
variables in its settings.

## 4. Allow the email links
**Authentication -> URL Configuration**:
- **Site URL**: your live address, e.g. `https://visiondesigners.co.ke`
- **Redirect URLs**: add `http://localhost:3000/**` and `https://visiondesigners.co.ke/**`

Sign-up confirmation and password-reset emails land on `/auth/callback`.

## 5. Create the staff (admin) account
1. Go to `/login` -> **Create Account** and sign up with the shop owner's email, then confirm it.
2. In **SQL Editor** run:
   ```sql
   update public.profiles set role = 'admin' where email = 'owner@example.com';
   ```
3. Sign in at `/login`: you land on the dashboard. Repeat for each staff member.

Nobody can make themselves admin from the website: only this SQL can.

## 6. M-Pesa (when you have Daraja access)
Set your STK Push `CallBackURL` to
`https://<your-domain>/api/mpesa/callback?token=<MPESA_CALLBACK_TOKEN>`
and put the same random token in `MPESA_CALLBACK_TOKEN`. Payments then appear under
**Dashboard -> Payments -> Received M-Pesa Payments**.

## Who can see what (enforced by the database, not the website)
| | Public visitor | Signed-in client | Staff (admin) |
| --- | --- | --- | --- |
| Book an appointment | yes | yes | yes |
| Track an order (first name + progress only) | yes | yes | yes |
| Their own bookings | - | yes | all |
| Clients, measurements, fabrics, alterations | - | - | yes |
| M-Pesa payments | - | - | read only |
