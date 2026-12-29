# Site structure and integration notes

The Next.js server serves prerendered editorial pages from typed content modules
in `src/content/`. Participant booking uses Prisma, Neon Postgres and Resend.
The [booking setup](../../README.md#official-world-record-attempt-bookings) covers
registration, migrations, the mail queue and acceptance tests.

## Content modules

| File | What it controls |
| --- | --- |
| `src/content/newbie-team.ts` | Directors, advisers, responsibilities, expertise, optional headshots |
| `src/content/newbie-record-attempt.ts` | Project facts, phases, updates, volunteer roles, sponsor tiers, FAQs |
| `src/content/newbie-projects.ts` | Project index cards |
| `src/content/newbie-volunteer.ts` | Volunteer roles, application steps, commitments and notes |
| `src/content/newbie-partners.ts` | Partner types, sponsorship packages and recognition |
| `src/content/newbie-impact.ts` | Measures, outcomes, reporting steps and published reports |
| `src/content/newbie-resources.ts` | Curated external resources and in-development guides |
| `src/content/newbie-events.ts` | Event types, expectations and public listings |
| `src/content/newbie-cic.ts` | Organisation facts, pillars, governance and "what a CIC is" copy |
| `src/content/newbie-donate.ts` | Giving options, donation impact examples, pledge amounts and FAQs |
| `src/content/newbie-pages.ts` | Editorial pages (about, founders, our work, safeguarding, privacy, media…) |
| `src/content/newbie-site.ts` | Contact details, form endpoint, donation URL and social links |

## Placeholder data

Some content is deliberately placeholder so the pages can be reviewed in full
before the client supplies final copy. Anything marked this way must be
replaced before launch:

- `teamMembers` in `newbie-team.ts` — names and profiles are placeholders and
  render a "Placeholder profile" label.
- `impactStats`, `impactNote` and `projectOutcomes` in `newbie-impact.ts` — a
  working baseline pending verification.
- `sponsorshipPackages`, `grantPriorities` and `grantWindow` in
  `newbie-partners.ts` — indicative figures and review windows.
- `impactReports` — one placeholder report entry; replace it with a real file
  link when the first report is signed off.

The honesty of the site depends on these being corrected, not quietly left in
place. Search for `placeholder` and read the comments beside each collection.

### Add a team member or confirm a profile

1. Add an entry to `teamMembers` in `src/content/newbie-team.ts`.
2. Set `name` when the appointment is confirmed; leave it out to publish the
   role-only profile.
3. To use a photograph, put the file in `public/newbie/team/` and set:

```ts
photo: { src: "/newbie/team/first-last.webp", alt: "First Last, Director of Operations" }
```

The page automatically switches from the role icon to the photograph, removes
the "names will be added" note once every member has a name, and keeps the
responsibilities and expertise lists unchanged.

### Add a project

1. Add a summary to `projects` in `src/content/newbie-projects.ts`.
2. Add the project's detail data (facts, updates, FAQs, ways to take part) to a
   content module.
3. Add a route to `customRoutes` in `src/content/newbie-interiors.ts` and a
   page builder next to `recordAttemptPage()`.

The `/projects/` index reads from the collection, so the new card appears
without changing the index page.

### Publish a project update

Add an entry to `updates` in `src/content/newbie-record-attempt.ts`:

```ts
{ date: "12 March 2027", title: "Record category confirmed", body: "…" }
```

The empty state on the project page is replaced automatically.

### Publish an event

Add a listing to `upcomingEvents` in `src/content/newbie-events.ts`:

```ts
{ title: "…", date: "12 March 2027", venue: "…", summary: "…", bookingUrl: "https://…" }
```

The Events page shows a "no confirmed dates" state while the list is empty. Booking and payment stay with the ticketing provider; the site only links to the booking page.

### Edit the sponsorship packages

`sponsorshipPackages` in `src/content/newbie-partners.ts` holds the indicative asks, what each level supports and the recognition offered. The figures are described as starting points on the page; replace them once the board has agreed real pricing.

### Edit the grant criteria

`grantPriorities`, `grantCriteria`, `grantSteps` and `grantWindow` in `src/content/newbie-partners.ts` drive the grant funding section on `/partners/`. The ranges and review months are indicative. Replace them with the board's approved policy, and keep the "tell us if your funder has a fixed deadline" caveat unless that stops being true.

### Keep the resource list current

`resources` in `src/content/newbie-resources.ts` links to external organisations. Check the links and descriptions at least once a year, and remove anything that has moved or closed.

## Enquiry forms

Forms are rendered as native HTML inside the page content and enhanced by
`src/components/forms/EnquiryForms.tsx`:

- If `NEXT_PUBLIC_FORM_ENDPOINT` is set, submissions are POSTed to that endpoint
  as `FormData` with `Accept: application/json` (Formspree, Basin, Netlify
  Functions, a worker, etc.).
- Otherwise, if `NEXT_PUBLIC_CONTACT_EMAIL` is set, the form opens the visitor's
  email client with the fields pre-filled.
- If neither is set, the form validates and then tells the visitor to use
  Instagram or Facebook. Nothing is silently discarded.

Set the values in `.env.local` (or the hosting provider's environment) and
rebuild, because `NEXT_PUBLIC_*` values are compiled into the static output:

```bash
NEXT_PUBLIC_FORM_ENDPOINT=https://formspree.io/f/xxxxxxxx
NEXT_PUBLIC_CONTACT_EMAIL=hello@example.org
```

The forms include a honeypot field (`_gotcha`) and a `_subject` field for the
receiving service. They do not store submissions themselves.

**Before going live:** confirm the form endpoint, the privacy notice wording and
a retention period for volunteer enquiries. The privacy page should name the
processor (for example Formspree) once one is chosen.

## Future integrations

The brief asks the site to grow into donations, membership, ticketing, online
learning, volunteer management, conferences and awards. The current code is
structured so each can be added without re-platforming, but none of them are
implemented yet.

### Donations

`/donate/` is live. It reads `siteConfig.donationUrl`:

- **Set** (`NEXT_PUBLIC_DONATION_URL`): the page shows a "Donate securely" button
  that opens the hosted payment page and a short "tell us about your gift"
  form.
- **Unset**: the page shows a pledge form and says online card giving is being
  set up. Submissions go through the same form endpoint as every other enquiry.

Recurring giving, Gift Aid declarations and donor receipts should stay inside
the payment provider; do not collect card data in this app. The page already
explains that the organisation is not a registered charity and cannot claim Gift Aid, so
update that answer if the status changes.

### Membership

A static export cannot protect paid content. Use a membership provider that
hosts the gated area (Memberful, Outseta, Ghost, Patreon) and link to it, or
move to a server-rendered deployment with auth before building a members' area.

### Event ticketing

Use Eventbrite, Tito or Ticket Tailor for booking, payment and attendee data.
Add an `events` collection with date, venue, accessibility notes and a booking
URL; embed or link the ticket page. Do not build a checkout in this repo.

### Online learning

Host courses on Thinkific, Teachable or a similar platform. Add a `courses`
collection for titles, summaries and enrolment links. Course progress and
certificates stay with the learning platform.

### Volunteer management

The current forms only send an enquiry. A volunteer pipeline needs a system of
record (Airtable, Notion, VolunteerLocal, a small CRM) with statuses,
availability, references, DBS checks and retention rules. Point the form
endpoint at that system or a serverless function that writes to it.

### Conferences and awards

These are content patterns, not new infrastructure: add a collection and a
listing/detail route, then reuse the project page structure (facts, timeline,
updates, FAQs, media). If the list grows beyond a handful of pages, move the
content modules to a CMS.

### CMS

The content modules are deliberately plain data. A CMS migration means replacing
the imports in `src/content/newbie-interiors.ts` with fetch calls and adding
`generateStaticParams` for the CMS slugs. Sanity, Payload or Contentful all fit;
the layout components do not need to change.

## Cookie consent and analytics

The root layout mounts Vercel Web Analytics when the visitor enables site
analytics. The saved preference is checked before each event. Page addresses
exclude query strings and fragments. Visitors can change their choice on the
cookie policy page.

## Checks

```bash
corepack yarn typecheck   # TypeScript
corepack yarn lint        # ESLint
corepack yarn build       # production Next.js build
corepack yarn start       # run in a separate terminal for the browser check
node scripts/check-in-browser.mjs http://127.0.0.1:3000
```

The browser check covers every route, mobile and desktop widths, interactive
homepage controls and broken internal links.
