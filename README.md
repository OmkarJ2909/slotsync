# SlotSync

A full-stack scheduling app, similar to a lightweight Calendly. Hosts set their weekly hours and share one link. Guests pick an open time **in their own time zone** and book without creating an account.

**Live demo:** _add your Vercel URL here_

<!-- Add a screenshot or GIF here: ![SlotSync demo](docs/demo.gif) -->

## Features

- **Sign in** with email or Google (Clerk)
- **Weekly availability**: choose which days you work and your hours for each
- **Public booking page** at `/your-username` showing open 30-minute slots for the next 14 days
- **Time-zone aware**: availability is stored in the host's zone, and guests see slots converted to theirs (with a picker to change it). Daylight saving changes are handled.
- **Dashboard** with upcoming bookings, past and cancelled bookings, and one-click cancel
- **Double-booking protection** enforced by the database, so two guests can't book the same slot even if they click at the same moment

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions, Cache Components) |
| Language | TypeScript |
| Styling | Tailwind CSS v4 |
| Auth | Clerk |
| Database | PostgreSQL on Supabase |
| ORM | Drizzle ORM + drizzle-kit migrations |
| Validation | Zod |
| Dates | `@date-fns/tz` and the `Intl` API |
| Tests | Vitest (unit + database integration tests) |

## How it works

### Time zones

Availability like "Mon–Fri, 9 AM–5 PM" only makes sense in the host's local time, so it's stored as minutes after midnight plus the host's IANA zone (for example `America/New_York`). `src/lib/slots.ts` turns each window into real UTC instants using that zone, which also gets daylight saving time right: 9 AM stays 9 AM local after the clocks change. Bookings are stored in UTC, and the browser formats each slot in the guest's zone.

### Preventing double bookings

Checking "is this slot free?" in code and then inserting a row has a race condition: two requests can both pass the check. So the guarantee lives in the database as a partial unique index:

```sql
CREATE UNIQUE INDEX bookings_no_double_booking_idx
  ON bookings (host_id, starts_at)
  WHERE status = 'confirmed';
```

If two guests submit the same slot, one insert wins and the other gets a unique-violation error, which the app turns into a friendly "someone just booked that slot" message. Because the index only covers confirmed bookings, a cancelled slot can be booked again.

### Never trusting the client

The booking Server Action re-generates the host's real slots on the server and checks that the requested time is one of them, so a modified request can't book outside working hours or off the 30-minute grid.

## Getting started

### 1. Install

```bash
npm install
```

### 2. Environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

- **Clerk**: from dashboard.clerk.com, open your application and go to **API Keys**.
- **Supabase**: in your project, click **Connect**, choose **ORM**, and copy `DATABASE_URL` (port 6543) and `DIRECT_URL` (port 5432). Replace `[YOUR-PASSWORD]` with your database password.

`.env.local` is git-ignored. Never commit it.

### 3. Create the database tables

```bash
npm run db:migrate
```

### 4. Run it

```bash
npm run dev
```

Open http://localhost:3000, sign up, choose your username and time zone, then open your booking link in a private window to try booking as a guest.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm test` | Run tests |
| `npm run db:generate` | Create a new migration after changing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations to the database |
| `npm run db:studio` | Browse the database in Drizzle Studio |

### Tests

`npm test` runs the slot-generation unit tests (time zones, daylight saving, minimum notice, booked slots).

The integration tests run the real booking action against Postgres, including two simultaneous requests for the same slot. They're skipped unless you point them at a **separate test database** with migrations applied:

```bash
TEST_DATABASE_URL=postgres://... npm test
```

## Deploying to Vercel

1. Push this repo to GitHub.
2. Import it at vercel.com/new.
3. Add every variable from `.env.local` under **Settings → Environment Variables**.
4. Deploy, then add your Vercel domain in the Clerk dashboard if it asks you to.

## Project structure

```
src/
  app/
    page.tsx                 Landing page
    [username]/              Public booking page + booking Server Action
    dashboard/               Host dashboard, onboarding, availability, cancel
    sign-in/, sign-up/       Clerk auth pages
  db/
    schema.ts                Tables: users, availability, bookings
    index.ts                 Database connection
  lib/
    slots.ts                 Slot generation (pure, unit tested)
    data.ts                  Data access layer (all reads go through here)
    format.ts                Date formatting helpers
  proxy.ts                   Protects /dashboard routes
drizzle/                     SQL migrations
```

## Roadmap

- [ ] Email confirmations for host and guest
- [ ] Multiple event types (15 / 30 / 60 minutes)
- [ ] Google Calendar sync to block busy times
- [ ] Buffer time between meetings
- [ ] Guest self-service reschedule and cancel links
