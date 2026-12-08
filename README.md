# Scoutly

Admin panel for a lead-referral programme: field agents ("media") refer real-estate leads,
admins verify them and pay the agents (regular referral fees, bonuses, cash payouts).

Next.js 16 · tRPC 11 · Drizzle ORM · Postgres (Neon in production, PGlite locally) · Vercel Blob · Better Auth · Base UI · TanStack Query

## Run locally (no accounts needed)

```bash
bun install
cp .env.example .env      # set BETTER_AUTH_SECRET (openssl rand -base64 32); the rest is optional
bun run demo:seed         # optional: sample data + demo login (demo@scoutly.dev / scoutly-demo)
bun run dev
```

Locally the app uses **PGlite** (embedded Postgres in `./.data/pglite`) and stores files in
`./.data/storage`. Migrations run automatically. Without the demo seed, the first account registered
at `/registration` becomes `superadmin`; after that only signed-in admins can register accounts.

## Deploy to Vercel (free Hobby plan)

Vercel functions have no persistent disk, so production uses **Neon Postgres** and a **private
Vercel Blob** store instead of PGlite and the local disk. Same code; chosen by environment variables.

1. Push the repo to GitHub and **import it in Vercel** (framework: Next.js).
2. **Database:** Project → *Storage* → *Create Database* → **Neon** → *Create New Neon Account*
   (no separate signup; billing goes through Vercel) → Free plan. This adds `DATABASE_URL`.
3. **Files:** Project → *Storage* → *Create* → **Blob** → access **Private** → tick
   *Add a read-write token env var* (needed for browser uploads of voice notes). This adds
   `BLOB_READ_WRITE_TOKEN`.
4. **Environment variables** (Settings → Environment Variables):
   - `BETTER_AUTH_SECRET` — `openssl rand -base64 32`
   - `CRON_SECRET` — any long random string (protects the nightly demo reset)
   - optional: `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` (desktop notifications)
   - optional: `DEMO_MODE=off` to hide the demo login, or `DEMO_EMAIL` / `DEMO_PASSWORD`
5. **Deploy.** The build runs `bun run db:migrate` against Neon, then `next build`.
6. Load the demo data once: open `https://<your-app>/api/cron/reset-demo` with header
   `Authorization: Bearer <CRON_SECRET>` (e.g. `curl -H "Authorization: Bearer $CRON_SECRET" ...`).
   After that, **Vercel Cron** resets it every night at 00:00 UTC (`vercel.json`).

Free-tier notes: Blob gives 1 GB storage and 2,000 uploads/operations a month; functions accept
4.5 MB request bodies, so photos are downscaled in the browser and voice notes upload straight to
Blob. Preview deployments share the production database.

## Notifications

Admins upload voice notes from the panel (Media → Voice Notes → *Upload voice note*; there is no
mobile app). Each upload (`recordings.upload` → `src/server/services/recordings.ts`) alerts the other admins:

- **While the panel is open**: it polls `notifications.poll` every ~20 s → toast + media table refresh
  (`src/components/notifications/notification-listener.tsx`). Serverless functions can't hold streams.
- **Desktop, even when the tab is closed**: standard Web Push (`web-push`, no Firebase). Admins opt in
  from the user menu → *Enable desktop notifications*. Needs `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY`
  (`bunx web-push generate-vapid-keys`). Service worker: `public/sw.js`.
  Brave blocks Web Push by default: enable *Use Google services for push messaging* in
  `brave://settings/privacy`.

## Branding

All colours live in **`src/lib/brand.ts`**. The root layout turns them into CSS variables, Tailwind
exposes them as utilities (`bg-brand`, `text-success`, `bg-brand-soft`…), and the browser theme colour
and PWA manifest read them too. After changing colours, regenerate the logo, favicons, app icons and
social card with `bun run brand:images`.

## Scripts

| Script | What it does |
|---|---|
| `bun run dev` | Dev server |
| `bun run db:generate` | Generate a migration after editing `src/server/db/schema.ts` |
| `bun run db:migrate` | Apply migrations (also done on server start) |
| `bun run db:seed` | Create the first superadmin |
| `bun run demo:seed` | Reset to the demo data set (+ demo login) |
| `bun run brand:images` | Regenerate logo, icons and social card from `src/lib/brand.ts` |
| `bun run db:studio` | Drizzle Studio |
| `bun run typecheck` | `tsc --noEmit` |

Local PGlite allows **one process per data directory**: stop the dev server before running
`db:seed` / `demo:seed` / `db:migrate` / `db:studio` (a lock file refuses a second process).

## Layout

```
src/server/
  db/            schema.ts (Drizzle), index.ts (Neon via pg, or lazy PGlite + lock), migrate.ts
  auth.ts        Better Auth (email/password, sign-up via createPanelUser only)
  trpc.ts        context, adminProcedure, valibot error formatting
  routers/       auth, dashboard, media, recordings, leads, settings, billing, notifications
  demo.ts        demo login + sample data reset (cron: src/app/api/cron/reset-demo)
  services/      earnings (payable rules), recordings, push, serializers, settings, imports
  lib/           pagination, storage (Blob or disk), spreadsheet (ExcelJS), input (FormData), validators
src/app/api/trpc     tRPC HTTP endpoint
src/trpc/            browser side: client.ts (trpcClient, toFormData), react.tsx (provider, useTRPC)
src/types/api.ts     response types inferred from the router
src/app/api/auth     Better Auth endpoint
src/app/api/files    authenticated file serving (uploads + exports)
src/app/api/uploads  token route for direct browser → Blob voice-note uploads
drizzle/             SQL migrations
docs/BACKEND_SPEC.md domain + business rules
```

Local data lives in `./.data/` (`DATABASE_DIR`, `STORAGE_DIR`).
