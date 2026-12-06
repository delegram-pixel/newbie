# Site structure and integration notes

This site is a statically exported Next.js app (`output: "export"`). There is no
server, database or authentication layer at build time. The pages that need to
change regularly are powered by typed content modules in `src/content/` so they
can move to a CMS later without rewriting the layout.

## Content modules

| File | What it controls |
| --- | --- |
| `src/content/newbie-team.ts` | Directors, advisers, responsibilities, expertise, optional headshots |
| `src/content/newbie-guinness.ts` | Project facts, phases, updates, volunteer roles, sponsor tiers, FAQs |
| `src/content/newbie-projects.ts` | Project index cards |
| `src/content/newbie-pages.ts` | Editorial pages (about, resources, events, partners, contact…) |
| `src/content/newbie-site.ts` | Contact details, form endpoint, donation URL and social links |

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
   page builder next to `guinnessPage()`.

The `/projects/` index reads from the collection, so the new card appears
without changing the index page.

### Publish a project update

Add an entry to `updates` in `src/content/newbie-guinness.ts`:

```ts
{ date: "12 March 2027", title: "Record category confirmed", body: "…" }
```

The empty state on the project page is replaced automatically.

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

`siteConfig.donationUrl` exists for a hosted payment page (Stripe Payment Link,
JustGiving, Enthuse, Givey). Put a donate link in the header CTA or a dedicated
support section. Recurring giving, Gift Aid declarations and donor receipts
should stay inside the payment provider; do not collect card data in this app.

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

The cookie banner only stores the visitor's preference; the site currently runs
no analytics. If analytics or advertising is added, gate it on the saved
preference in `CookiePreferences.tsx` and update the cookie policy and privacy
page at the same time.

## Checks

```bash
corepack yarn typecheck   # TypeScript
corepack yarn lint        # ESLint
corepack yarn build       # static export to out/
node scripts/check-in-browser.mjs http://127.0.0.1:3000
```

The browser check covers every route, mobile and desktop widths, interactive
homepage controls and broken internal links.
