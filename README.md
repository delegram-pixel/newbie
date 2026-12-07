# The Newbie Parent

A Next.js 16 site for The Newbie Parent and The Newbie Parent CIC. The captured Few & Far template supplies the stylesheet, page blocks and motion. The page models supply the organisation’s content, imagery and links.

## Run locally

Use Node.js 24 and enable Yarn via Corepack.

```sh
corepack enable yarn
yarn install --immutable
yarn dev
```

Open http://localhost:3000. For a static production preview, run `yarn build` and then `yarn start`. The export is in `out/`.

## Update content

- The [homepage model](src/content/newbie-home.ts) fills the original eight homepage blocks. Editorial pages live in [newbie-pages.ts](src/content/newbie-pages.ts); the structured pages (team, projects, volunteer, partners, impact, resources, events, contact, the CIC and donations) each read from their own module under `src/content/`.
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
