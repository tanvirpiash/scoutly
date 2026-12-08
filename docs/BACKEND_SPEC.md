# Scoutly backend spec (reverse-engineered from the frontend)

The original backend was an external REST API (Laravel-style: `{ status, message, ... }`
envelopes, Laravel paginator fields, `FormData` bodies, `POST /resource/{id}` for updates).
Its source is not available, so this spec was derived from the old frontend's server actions and types,
`src/lib/schema` and the components that consume them.

## Domain

- **Admin users** (`user` / `admin` / `superadmin`): log in to this panel with email + password.
- **Media**: field agents (Security, Manager, Caretaker, Floating) who refer real-estate
  leads. Human-readable code `uuid` like `MED171571` (editable, used in import files).
  (Old system: had a mobile-app password — removed, see Decisions.) Mobile-banking details (bKash/Nagad/Rocket/Upay),
  optional NID number + NID front/back images + photo. Status Active/Inactive. Soft-deleted.
- **Leads**: referred by a media. Type Buyer/Seller/Tenant/Landlord.
  `status` Pending → Verified | Rejected (sets `verified_at` / `rejected_at`).
  `result` Pending → Won | Lost | Closed (sets `won_at` / `closed_at`; "Lost Date" column).
  `amount` decimal string. Has a code `uuid`.
- **Recordings**: voice notes (old system: uploaded from a mobile app; now uploaded by admins), polymorphic file rows
  (`fileable_type`/`fileable_id`), `is_viewed` 0/1, `extra_data.duration`. Admin lists them per
  media (paginated) and marks one viewed when played. Arrival is pushed to admins over FCM
  topic `scoutly_recordings`.
- **Settings** (key/value rows): `contact_number`, `whatsapp_number`, `conditions` (HTML),
  `bonus_payment_cycle` (month|year), `bonus_payment_tenure` (int ≥ 1),
  `lead_referral_payment` (decimal > 0), `lead_payment_tenure` (Monthly|Weekly|Quarterly).
- **Payables / payments**:
  - `media_payables` (id, media, `payment_type` regular|bonus, amount) linked to leads through
    `media_payable_leads` (lead, payable, `payment_status` Paid|Unpaid, `paid_at`).
  - **Regular payment** list = unpaid regular payables per media (`media_payable_id`, media
    name/uuid, banking type/number, amount). Admin exports it, pays outside the system, then
    imports a sheet: Media ID, Banking Type, Banking Number, Upfront Payment Amount,
    Upfront Transaction Number, Upfront Payment Date → marks payables Paid, records payments.
  - **Bonus payment**: same flow, columns prefixed `Bonus ...`.
  - **Cash payment**: admin pays a media for one specific *Verified* lead, with amount,
    remarks and optional attachment (jpeg/png/pdf ≤ 2 MB).
  - **Payment history**: every payment made (Regular/Cash/Bonus) with transaction id/date,
    filterable by type and date range, exportable.
- **Per-media stats** returned with the media list: `total_amount_paid`,
  `total_regular_payable_amount`, `total_receivable_bonus_amount`, `maturity_date`,
  `verification_rate`, `success_rate`, `total_leads_provided`, `total_verified_leads`,
  `total_successfull_leads`, `unread_recordings_count`; list also returns `lead_referral_payment`.
- **Dashboard**: `total_media`, `total_leads`, `total_payable`, `already_spent`,
  `cumulative_bonus`, and lead counts by pending/verified/rejected/won/lost.

## Endpoint contract (old REST → what each server action needs)

| Area | Old endpoint | Input | Output |
|---|---|---|---|
| Auth | `POST login` | email, password | user + token (now: session cookie) |
| Auth | `POST logout` | – | – |
| Auth | `POST registration` | name, email, password (auth'd) | `{status,message}` |
| Dashboard | `GET dashboard` | – | `DashboardData` |
| Media | `GET media` | search, page, per_page, sort_by, sort_order | paginated `MediaItem` + `lead_referral_payment` |
| Media | `POST media` | create form + files (photo, nid_front, nid_back) | `MediaItem` |
| Media | `POST media/{id}` | update form + files, **or** just `status` | `MediaItem` |
| Media | `DELETE media/{id}` | – | `{status,message}` |
| Media | `GET media-export` | id[], search | `file_url` |
| Media | `POST media-import` | csv/xlsx | `{success_count, failed_rows, failed_count, error_count}` |
| Media | `GET media/import/sample` | – | `file_url, filename` |
| Recordings | `GET recordings` | media_id, page, per_page | paginated `Recording` |
| Recordings | `POST view-recording/{id}` | – | `RecordingData` |
| Leads | `GET lead` | search, page, per_page, sort, type[], status[], result[], payment_status, media_id | paginated `LeadItem` (with `media.user`, `media_payable_leads[].media_payable`) |
| Leads | `POST lead`, `POST lead/{id}` | lead form | `LeadItem` |
| Leads | `GET lead-export`, `POST lead-import`, `GET lead/import/sample` | as media | as media |
| Settings | `GET settings` / `POST settings` | key/value subset | `Setting[]` / `{status,message}` |
| Billing | `GET payments` | payment_type regular\|bonus, search, page, sort | paginated payable rows |
| Billing | `GET download-payments` | payment_type, media_id[], search | `file_url` |
| Billing | `POST import-payments?payment_type=` | xlsx | import result |
| Billing | `GET cash-pay` / `POST cash-pay` | list / create (media_id, lead_id, amount, remarks, file) | paginated / record |
| Billing | `GET download-cash-payments` | transaction_id[], search | `file_url` |
| Billing | `GET payment-history` / `GET export-payment-history` | payment_type, date_range[2], search, id[] | paginated / `file_url` |

Notes:
- Tables use `manualSorting` but no column exposes a sort UI, so `sort_by` is effectively `id`.
- Infinite lists page with `current_page < last_page`; tables use `total`.
- Exports are opened with `window.open(file_url)`, so the backend must serve generated files.
- Lead import columns: media_phone_number, lead_name, lead_type, lead_contact_number,
  lead_payment_amount, lead_address. Media import: name, uuid, phone, designation,
  mobile_banking, mobile_banking_number, address, joined_at, nid_number.
- Phone numbers are normalised to `+8801XXXXXXXXX` by the shared valibot schemas.

## Not derivable from the frontend (business rules to confirm)

1. How a **regular payable** is produced: presumably `lead_referral_payment` per *Verified*
   lead, batched per media every `lead_payment_tenure`.
2. How the **bonus** amount is computed, and what `maturity_date` is (likely
   `joined_at + bonus_payment_tenure × bonus_payment_cycle`).
3. What `lead.amount` represents (deal value? referral amount override?).
4. Whether cash payment amount is free-form or must equal the lead's payable.
5. `total_payable` / `already_spent` / `cumulative_bonus` exact formulas.
6. ~~Mobile-app API~~ — decided: there is no mobile app.
7. Who may register admins (old API required a logged-in admin), and role differences.

## Decisions (2026-12-08)

- **Regular payable**: when a lead becomes *Verified*, the current `lead_referral_payment`
  setting is added to that media's open (unpaid) regular payable via a `media_payable_leads`
  row. Rejecting a verified-but-unpaid lead removes it again. Paid via regular-payment import
  (or cash payment for a single lead).
- **Bonus**: when a lead becomes *Won*, `lead.amount` is added to the media's open bonus
  payable. `maturity_date = joined_at + bonus_payment_tenure × bonus_payment_cycle`; the bonus
  list only shows media whose maturity date has passed. `cumulative_bonus` = all unpaid bonus.
- **Scope**: admin panel only. The media mobile-app API (media login, lead submission,
  recording upload) is out of scope for now; recordings get storage + list + mark-viewed.
- **Admin registration**: the first account may self-register (bootstrap) and becomes
  `superadmin`; after that only a logged-in admin/superadmin can register admins.
  `bun run db:seed` also creates a default superadmin.

## Decisions (2026-12-08, later)

- **Firebase removed.** Recording alerts no longer use FCM topics. New recordings go through
  `services/recordings.createRecording`, which emits a live event (tRPC SSE subscription) and sends
  standard Web Push (VAPID) to browsers that opted in. The unauthenticated `/api/fcm/*` routes are gone.
- **No mobile app, ever.** Media never sign in; the media "login password" was removed (form,
  validation, `media.password_hash` column). Voice notes are uploaded by admins from the panel
  (Voice Notes dialog → *Upload voice note* → `recordings.upload`); other admins are alerted, the
  uploader is not. File `path` fields in API responses are public URLs (`/api/files/...`).
- **Hosting: Vercel Hobby (portfolio).** Production uses Neon Postgres (`DATABASE_URL`, `pg` driver)
  and a private Vercel Blob store; local dev keeps PGlite + disk. Open panels poll for new voice
  notes (~20 s) instead of SSE. Voice notes upload browser → Blob directly (4.5 MB function limit);
  photos are downscaled client-side. Public demo login with nightly reset via Vercel Cron.
