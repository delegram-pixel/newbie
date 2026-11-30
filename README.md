# Few and Far

A UI-only reference build in Next.js 16. The supplied homepage includes its layout, content, original compiled UI and animations. The Newbie Parent rebrand and proposal are reserved for a later pass.

## Run locally

Use Node.js 24. The current workspace already has dependencies. On a fresh checkout, run `npm ci`.

```sh
npm run dev
```

Open http://localhost:3000. To serve the production export, run `npm run build` and then `npm start`. The static site is in `out/`. The preview server and capture helper use Python 3.

## Current pages

The browser save contains the full homepage with eight sections. Its menu, footer and content identify 21 more destinations. Seventeen local pages use the available excerpts and imagery. Careers, Colophon, Cookie Policy and Privacy Policy provide a link to the original because their body copy was absent. The route inventory records the source of each page. [Page inventory](docs/research/BUILD_PLAN.md)

The local renderer uses the saved CSS, Lenis and the site's original UI bundle. This keeps the animated word outlines, menu transitions, responsive bulletin board, scroll-driven case studies, testimonial controls, pointer effects and newsletter motion. The Next.js host supplies local models, page metadata, asset paths and cookie preferences. Newsletter submission demonstrates validation and confirmation locally. The app stores the visitor's cookie preference. It sends no newsletter email.

The capture contains 17 raster images and 12 SVG images. Seven further menu/testimonial images, the original typefaces, the calming film and two Impact background SVGs were absent. Missing photographs use a neutral surface, the type uses local fallbacks, and the calming-film sequence uses an animated breathing exercise until its video is imported. [Resource inventory](docs/research/IMPORT.md)

## Import the full site

Run these from the project directory on a computer with internet access.

```sh
python3 scripts/capture-site.py
npm run import:pages
npm run build
```

The helper discovers public page models from the sitemap and links, then downloads their fonts and media into `.source-cache/`. It prints any failed URLs and can resume downloads. The import uses the successful captures even if a few resources failed. A full page model takes precedence over its excerpt and adds its own routes. Start the development server again or serve the new production export to see the changes.

You can also save individual pages as **Webpage, Complete**. Keep each HTML file beside its matching assets folder in the project root or under `docs/design-references/`. Run `npm run import:pages` and rebuild. Keep the original homepage archive alongside the project for subsequent imports. The raw saves and the private redesign proposal are outside the public site.

## Verification

`npm run check` runs ESLint, TypeScript and the production build. All 22 initial routes also mounted successfully in a DOM test at 1440px and 390px. The test exercised the menu, all three bulletins, all three testimonials, newsletter validation and focus restoration. It also checked first-visit and returning cookie preferences separately.

The sandbox prevented Chromium from starting. Pixel alignment, actual scroll feel, and animation timing still need a real-browser comparison. With the site running locally, use the optional browser check to exercise navigation and save screenshots at 1440px, 768px and 390px. Run `node scripts/check-in-browser.mjs --help` for setup. [Behavior notes](docs/research/BEHAVIORS.md)

## Source and future branding

The reference design, content, motion code, marks and photography belong to Few and Far and their respective owners. The app retains the original attribution. The base scaffold comes from JCodesMore's AI Website Cloner Template.

The host palette and type tokens live in `src/app/globals.css`. The route-to-model index is in `src/content/routes.json`. The importer localizes assets and generates the page data, and `scripts/adapt-runtime.mjs` records the small changes made to the captured runtime. The original header wordmark includes animated SVG paths, which will need new artwork when the brand is supplied.
