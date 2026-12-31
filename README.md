# The Newbie Parent

A Next.js 16 site for The Newbie Parent. The captured Few & Far template supplies the stylesheet, page blocks and motion. The page models supply the organisation’s content, imagery and links.

## Run locally

Use Node.js 24 and enable Yarn via Corepack.

```sh
corepack enable yarn
yarn install --immutable
yarn dev
```

Open http://localhost:3000. For production, run `yarn build` and then `yarn start`. Next.js serves the editorial pages and the participant booking routes.

## 200 Parenting Voices bookings

The campaign’s **Reserve my slot** link opens `/200-parenting-voices/book/`. Participants choose a slot, hold it for five minutes, enter their details (name, email, phone with country code, country and interview topic or bio line, plus optional details and the four participation, recording, publication and privacy consents) and verify their email. The landing page shows the number of slots remaining out of 200 and a countdown when registration is scheduled with `--opens-at`. Each confirmation email carries a signed **Manage your booking** link to `/200-parenting-voices/book/manage/`, where participants can view their slot, reschedule until 48 hours before the interview (which reopens the old slot at once), cancel, and confirm attendance; reschedules and cancellations queue an email notice. Copy `.env.example` to `.env.local` and fill in the settings for the environment you want to use.

| Setting | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon pooled Postgres URL with TLS for the Next.js server |
| `DIRECT_URL` | Direct Neon URL for Prisma migrations |
| `BOOKING_ORIGIN` | Public site origin for email artwork, attendance links and request origin checks |
| `BOOKING_FROM`, `RESEND_API_KEY` | Verified sender address and Resend API key |
| `RESEND_WEBHOOK_SECRET` | Signing secret for the Resend webhook at `/api/booking/webhook/` |
| `BOOKING_SECRET` | Stable random secret of at least 32 characters for verification codes and attendance signatures |

Run `yarn booking:migrate` to create the closed event and its 200 numbered slots. Run `yarn booking:event` to inspect registration. Each interview has six minutes and a one-minute transition. The last transition ends 40 minutes before the 24 hours are up.

The event date, time and time zone saved in the admin panel drive the public site automatically: the homepage promo carousel switches from “to be announced” to a live countdown, the campaign page facts and FAQ show the confirmed date, and the booking page lists only the details still missing. Changes revalidate the public pages when saved, with a 60-second refresh as a fallback, so no content edits are needed.

Use a separate Postgres database or Neon branch for rehearsal. The following command **opens and locks the schedule in the selected database**. These values are a rehearsal fixture. Use the organisers’ confirmed values on the public database.

```sh
yarn booking:event --open --start 2030-10-26T22:58:00Z --zone Europe/London --format "Online rehearsal" --rules "Six minutes per interview followed by a one-minute transition."
```

Subscribe the signed webhook to `email.delivered` and `email.bounced`. On a long-running server the Next.js process drains the confirmation, notice and admin-message queues every five seconds. On Vercel (serverless) the interval cannot run between requests: booking, management and admin routes drain the same queues with Next.js `after()` once the response is sent, and `GET /api/booking/drain/` (protected by `Authorization: Bearer $BOOKING_SECRET`) is available for an external scheduler such as a cron job or uptime pinger. The booking, consent receipts and queued email commit together. Retries reuse the booking reference as the Resend idempotency key. A signed delivery or bounce also settles a missing send acknowledgement.

If an acknowledgement is still ambiguous after 23 hours, check Resend by booking reference before requeuing. These rows have a null `providerId` and a `firstAttemptAt` older than 23 hours. This keeps retries inside the provider’s 24-hour idempotency window.

### Scheduled email drain

Reminders, confirmations and admin messages are queued in Postgres and delivered by the drain worker. Booking, manage and admin requests drain the queues after responding, but time-based reminders also need a scheduler:

- `.github/workflows/drain.yml` calls `GET /api/booking/drain/` every 10 minutes with `Authorization: Bearer $BOOKING_SECRET`. Add the `BOOKING_SECRET` value as a repository Actions secret (Settings → Secrets and variables → Actions).
- `vercel.json` adds a once-daily Vercel Cron hit at `/api/booking/drain/` as a fallback. Set `CRON_SECRET` in Vercel (Vercel sends it as a bearer token; the route accepts either `BOOKING_SECRET` or `CRON_SECRET`).

The drain queues at most one reminder per booking per threshold: 7 days, 24 hours, 1 hour and 15 minutes before the interview. If the scheduler was offline, older missed windows are skipped rather than sent as a burst.

### Admin panel

The admin panel lives at `/admin/` (sign in at `/admin/login/`). It needs the `202612190002_admin_panel` migration: run `yarn booking:migrate` with the admin migration present. Admin accounts sign in with email and password.

Create the first super admin from the command line, then add other staff as **super admin** inside the panel (or with the same script for recovery):

```sh
yarn admin:user --create --email ops@example.org --name "Ops Lead" --super --password "A-long-passphrase-9"
```

Reset a password and clear sessions with `yarn admin:user --reset --email ops@example.org --password "New-passphrase-9"`.

| Role | What they can do |
| --- | --- |
| Super admin | Everything, including users and the audit log |
| Admin | Participants, schedule, control room, messages, evidence and witness sign-off |
| Host / Floor manager | Control room (check-in, start, end, no-show), schedule and witness sign-off |
| Witness (read-only) | Evidence exports and witness sign-off |

Sections: **Dashboard** (registration status, counts, bookings per day, countries, alerts), **Participants** (search, filters, full record, add/edit/move/cancel/restore/block email, bulk messages), **Schedule** (200-slot grid and strip, block/unblock, CSV export), **Control room** (server-clock timer, check-in window, up-next, recent actions with undo), **Evidence** (timing record, drift, witness sign-off, amendments, CSV and printable report), **Messages** (outbox with delivery state), **Settings** (publish the schedule, open/close registration; the schedule locks once registration opens), **Users** and **Audit**.

The control room and evidence log are written on the server clock; evidence records are append-only by database trigger — corrections are added as amendments. Reminder and custom messages are queued in `OutboxMessage` and delivered by the same background worker as booking email. Admin actions require `BOOKING_ORIGIN` to match the page origin.

### Booking acceptance tests

Set `BOOKING_TEST_DATABASE_URL` to a test Postgres role with permission to create databases, then run `yarn booking:test` and `yarn admin:test`. The suite creates and removes its own database, races 300 sessions and exercises expiry, consent, email uniqueness, confirmation retries, signed webhooks, attendance and calendar times. Mail goes to an in-process test receiver. With this variable unset, the calendar checks run on their own.

## Update content

- The [homepage model](src/content/newbie-home.ts) defines the homepage sections. Editorial pages live in [newbie-pages.ts](src/content/newbie-pages.ts); the structured pages (team, projects, volunteer, partners, impact, resources, events, contact, the organisation and donations) each read from their own module under `src/content/`.
- The [podcast catalogue](src/content/newbie-podcast.ts) uses episodes from the [official YouTube playlist](https://www.youtube.com/playlist?list=PLgXAdSzPEizOGVTiSwH_MJLQv3qdajEbI).
- The [brand artwork and family photography](public/newbie) come from [The Newbie Parent’s existing website](https://thenewbieparent.com/). The featured episode artwork is the official YouTube thumbnail. The podcast overview uses a [stock recording photo from Unsplash](https://images.unsplash.com/photo-1648146490209-cc874294354a?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D).
- The donate page reads `NEXT_PUBLIC_DONATION_URL`. Until it is set, visitors can pledge and the site says online card giving is being set up. Team names, impact figures, grant criteria and sponsorship prices are placeholder data that must be confirmed before launch; [INTEGRATIONS.md](docs/research/INTEGRATIONS.md) lists exactly what to replace.
- Contact and collaboration pages point to the official Instagram and Facebook channels. Volunteer intake, newsletter sign-up and other forms need `NEXT_PUBLIC_FORM_ENDPOINT` (or `NEXT_PUBLIC_CONTACT_EMAIL`) before they can accept submissions.

The [reference capture notes](docs/research/BUILD_PLAN.md) describe the source models. The [runtime adapter](scripts/adapt-runtime.mjs) applies the logo and organisation name when the original renderer is imported.

## Verify

`yarn check` runs ESLint, TypeScript and a production build. For the optional browser check, start the site and install Chromium through Playwright.

```sh
yarn playwright install chromium
node scripts/check-in-browser.mjs http://127.0.0.1:3000
```

The check covers the static routes, rotating homepage bulletins, menu navigation, newsletter preview and published podcast links. It saves screenshots to the system temporary directory.
# newbie
