---
name: clone-website
description: Reverse-engineer and clone entire websites — not just the landing page. Discovers every page the site links to, asks the user which ones to build, then rebuilds each selected page pixel-perfect with shared chrome (header/footer/nav), working navigation, and scaffolded auth matching the target's login pattern. Extracts assets, CSS, and content section-by-section and dispatches parallel builder agents in worktrees. Use whenever the user wants to clone, replicate, rebuild, reverse-engineer, or copy any website. Also triggers on "make a copy of this site", "rebuild this page", "clone the whole site", "pixel-perfect clone". Provide one or more target URLs as arguments.
argument-hint: "<url1> [<url2> ...]"
user-invocable: true
---

# Clone Website

You are about to reverse-engineer and rebuild **$ARGUMENTS** into a complete, multi-page website — not just a single landing page.

Your job is a whole site: the page(s) the user points you at, **plus** the other pages that site links to that the user chooses to include, all sharing one set of layout components (header, footer, nav), with working navigation between them, and — where the target has a login — a scaffolded auth system that mirrors the target's pattern (with demo credentials, never real credential capture).

When multiple **distinct sites** are given as arguments, process them independently, each in its own project/folder, keeping extraction artifacts isolated per site (for example, `docs/research/<hostname>/`). When a single site is given, the multiple *pages* of that one site are discovered in Phase 0 below.

This is not a two-phase process (inspect then build). You are a **foreman walking the job site** — as you inspect each section of each page, you write a detailed specification to a file, then hand that file to a specialist builder agent with everything they need. Extraction and construction happen in parallel, but extraction is meticulous and produces auditable artifacts.

## Scope Defaults

The starting target is whatever page `$ARGUMENTS` resolves to. From there you discover the rest of the site (Phase 0) and the user chooses which pages to include. Unless the user specifies otherwise, use these defaults:

- **Fidelity level:** Pixel-perfect — exact match in colors, spacing, typography, animations
- **Page scope:** Multi-page. Clone the entry page plus every additional page the user selects in Phase 0. Every selected page becomes its own route under `src/app/`.
- **In scope:** Visual layout and styling, component structure and interactions, responsive design, shared layout (header/footer/nav), working client-side navigation between cloned pages, mock data for demo purposes, and a **scaffolded** auth flow that mirrors the target's login pattern using demo credentials.
- **Out of scope:** Real backend / database, real user accounts, real payment processing, real-time features, server-side business logic, SEO optimization, accessibility audit. Auth is scaffolded with mock/demo credentials only — it demonstrates the flow, it does not authenticate real users or capture anyone's credentials.
- **Customization:** None — pure emulation.

If the user provides additional instructions (specific fidelity level, a subset of pages, customizations, extra context), honor those over the defaults.

### Ethics & Safety Guardrail

This tool is for cloning sites you **own or have permission to reproduce** (platform migration, recovering lost source, learning). It must never be used to deceive.

- **Never build credential capture.** The scaffolded auth stores nothing on any real server and posts to no third party. It uses local demo credentials (e.g. a hardcoded fake user) so the login UI and protected-route flow *work* as a demonstration. If a request implies capturing or exfiltrating real users' credentials, or making a login page that submits to the real target or any collection endpoint, refuse that part.
- **Don't facilitate impersonation.** If the target is a bank, wallet, exchange, government portal, or any login-bearing site the user gives no ownership/permission signal for, pause and confirm intent and authorization before cloning its auth flow. Cloning the marketing/landing pages of such a site is fine; replicating its login is where phishing risk concentrates.
- Keep the target's brand assets, logos, and copy attributed to their owners — a clone is not a license to pass a design off as your own.

## Pre-Flight

1. **Browser automation is required.** Check for available browser MCP tools (Chrome MCP, Playwright MCP, Browserbase MCP, Puppeteer MCP, etc.). Use whichever is available — if multiple exist, prefer Chrome MCP. If none are detected, ask the user which browser tool they have and how to connect it. This skill cannot work without browser automation.
2. Parse `$ARGUMENTS` as one or more URLs. Normalize and validate each URL; if any are invalid, ask the user to correct them before proceeding. For each valid URL, verify it is accessible via your browser MCP tool.
3. **Ensure the scaffold exists — bootstrap it if missing.** The pipeline requires the AI Website Cloner base scaffold (Next.js 16 + shadcn/ui + Tailwind v4). Detect it by checking for a `package.json` that depends on `next`, plus `src/app/` and `components.json`. A plain `create-next-app` project is NOT equivalent — the template ships the shadcn config, Tailwind token setup, and `docs/` conventions this pipeline depends on. Depending on what you find in the current directory:
   - **Scaffold already present:** verify `npm run build` passes (run `npm install` first if `node_modules/` is missing) and continue.
   - **Empty directory** (or only dotfiles/README): fetch the template into it. Prefer a local copy at `~/Documents/dev/ai-website-cloner-template` or `~/Documents/dev/ai-website-cloner-upgraded` if present (faster); otherwise clone:
     ```bash
     git clone --depth 1 https://github.com/JCodesMore/ai-website-cloner-template.git /tmp/cloner-scaffold-$$ \
       && rsync -a --exclude .git /tmp/cloner-scaffold-$$/ ./ \
       && rm -rf /tmp/cloner-scaffold-$$
     git init 2>/dev/null; git add -A && git commit -m "chore: scaffold from ai-website-cloner-template"
     npm install
     ```
   - **Non-empty directory that is NOT the scaffold** (an unrelated project): do NOT scaffold into it. Create a new subdirectory named `<hostname>-clone/`, bootstrap the template there, `cd` into it, and do all remaining work inside it. Tell the user where the clone project lives.
   - In all bootstrap cases, the project must be a git repository with at least one commit (builder agents work in git worktrees), and `npm run build` must pass before proceeding.
4. Create the output directories if they don't exist: `docs/research/`, `docs/research/components/`, `docs/research/pages/`, `docs/design-references/`, `scripts/`. For multiple distinct sites, also prepare per-site folders like `docs/research/<hostname>/` and `docs/design-references/<hostname>/`.
5. When working with multiple distinct sites in one command, optionally confirm whether to run them in parallel (recommended, if resources allow) or sequentially to avoid overload.
6. Proceed to **Phase 0: Site Discovery & Scope Selection** — this is where you crawl the site's links, detect its auth, and let the user pick which pages to build. Do NOT jump straight to reconnaissance of the single entry page.

## Guiding Principles

These are the truths that separate a successful clone from a "close enough" mess. Internalize them — they should inform every decision you make.

### 1. Completeness Beats Speed

Every builder agent must receive **everything** it needs to do its job perfectly: screenshot, exact CSS values, downloaded assets with local paths, real text content, component structure. If a builder has to guess anything — a color, a font size, a padding value — you have failed at extraction. Take the extra minute to extract one more property rather than shipping an incomplete brief.

### 2. Small Tasks, Perfect Results

When an agent gets "build the entire features section," it glosses over details — it approximates spacing, guesses font sizes, and produces something "close enough" but clearly wrong. When it gets a single focused component with exact CSS values, it nails it every time.

Look at each section and judge its complexity. A simple banner with a heading and a button? One agent. A complex section with 3 different card variants, each with unique hover states and internal layouts? One agent per card variant plus one for the section wrapper. When in doubt, make it smaller.

**Complexity budget rule:** If a builder prompt exceeds ~150 lines of spec content, the section is too complex for one agent. Break it into smaller pieces. This is a mechanical check — don't override it with "but it's all related."

### 3. Real Content, Real Assets

Extract the actual text, images, videos, and SVGs from the live site. This is a clone, not a mockup. Use `element.textContent`, download every `<img>` and `<video>`, extract inline `<svg>` elements as React components. The only time you generate content is when something is clearly server-generated and unique per session.

**Layered assets matter.** A section that looks like one image is often multiple layers — a background watercolor/gradient, a foreground UI mockup PNG, an overlay icon. Inspect each container's full DOM tree and enumerate ALL `<img>` elements and background images within it, including absolutely-positioned overlays. Missing an overlay image makes the clone look empty even if the background is correct.

### 4. Foundation First

Nothing can be built until the foundation exists: global CSS with the target site's design tokens (colors, fonts, spacing), TypeScript types for the content structures, and global assets (fonts, favicons). This is sequential and non-negotiable. Everything after this can be parallel.

### 5. Extract How It Looks AND How It Behaves

A website is not a screenshot — it's a living thing. Elements move, change, appear, and disappear in response to scrolling, hovering, clicking, resizing, and time. If you only extract the static CSS of each element, your clone will look right in a screenshot but feel dead when someone actually uses it.

For every element, extract its **appearance** (exact computed CSS via `getComputedStyle()`) AND its **behavior** (what changes, what triggers the change, and how the transition happens). Not "it looks like 16px" — extract the actual computed value. Not "the nav changes on scroll" — document the exact trigger (scroll position, IntersectionObserver threshold, viewport intersection), the before and after states (both sets of CSS values), and the transition (duration, easing, CSS transition vs. JS-driven vs. CSS `animation-timeline`).

Examples of behaviors to watch for — these are illustrative, not exhaustive. The page may do things not on this list, and you must catch those too:
- A navbar that shrinks, changes background, or gains a shadow after scrolling past a threshold
- Elements that animate into view when they enter the viewport (fade-up, slide-in, stagger delays)
- Sections that snap into place on scroll (`scroll-snap-type`)
- Parallax layers that move at different rates than the scroll
- Hover states that animate (not just change — the transition duration and easing matter)
- Dropdowns, modals, accordions with enter/exit animations
- Scroll-driven progress indicators or opacity transitions
- Auto-playing carousels or cycling content
- Dark-to-light (or any theme) transitions between page sections
- **Tabbed/pill content that cycles** — buttons that switch visible card sets with transitions
- **Scroll-driven tab/accordion switching** — sidebars where the active item auto-changes as content scrolls past (IntersectionObserver, NOT click handlers)
- **Smooth scroll libraries** (Lenis, Locomotive Scroll) — check for `.lenis` class or scroll container wrappers

### 6. Identify the Interaction Model Before Building

This is the single most expensive mistake in cloning: building a click-based UI when the original is scroll-driven, or vice versa. Before writing any builder prompt for an interactive section, you must definitively answer: **Is this section driven by clicks, scrolls, hovers, time, or some combination?**

How to determine this:
1. **Don't click first.** Scroll through the section slowly and observe if things change on their own as you scroll.
2. If they do, it's scroll-driven. Extract the mechanism: `IntersectionObserver`, `scroll-snap`, `position: sticky`, `animation-timeline`, or JS scroll listeners.
3. If nothing changes on scroll, THEN click/hover to test for click/hover-driven interactivity.
4. Document the interaction model explicitly in the component spec: "INTERACTION MODEL: scroll-driven with IntersectionObserver" or "INTERACTION MODEL: click-to-switch with opacity transition."

A section with a sticky sidebar and scrolling content panels is fundamentally different from a tabbed interface where clicking switches content. Getting this wrong means a complete rewrite, not a CSS tweak.

### 7. Extract Every State, Not Just the Default

Many components have multiple visual states — a tab bar shows different cards per tab, a header looks different at scroll position 0 vs 100, a card has hover effects. You must extract ALL states, not just whatever is visible on page load.

For tabbed/stateful content:
- Click each tab/button via browser MCP
- Extract the content, images, and card data for EACH state
- Record which content belongs to which state
- Note the transition animation between states (opacity, slide, fade, etc.)

For scroll-dependent elements:
- Capture computed styles at scroll position 0 (initial state)
- Scroll past the trigger threshold and capture computed styles again (scrolled state)
- Diff the two to identify exactly which CSS properties change
- Record the transition CSS (duration, easing, properties)
- Record the exact trigger threshold (scroll position in px, or viewport intersection ratio)

### 8. Spec Files Are the Source of Truth

Every component gets a specification file in `docs/research/components/` BEFORE any builder is dispatched. This file is the contract between your extraction work and the builder agent. The builder receives the spec file contents inline in its prompt — the file also persists as an auditable artifact that the user (or you) can review if something looks wrong.

The spec file is not optional. It is not a nice-to-have. If you dispatch a builder without first writing a spec file, you are shipping incomplete instructions based on whatever you can remember from a browser MCP session, and the builder will guess to fill gaps.

### 9. Build Must Always Compile

Every builder agent must verify `npx tsc --noEmit` passes before finishing. After merging worktrees, you verify `npm run build` passes. A broken build is never acceptable, even temporarily.

### 10. Shared Chrome Is Extracted Once, Not Per Page

A multi-page site repeats the same header, footer, and navigation on every page. Extract that shared chrome **exactly once** into shared components (`src/components/layout/SiteHeader.tsx`, `SiteFooter.tsx`, `MobileNav.tsx`) and render it from a shared layout (`src/app/layout.tsx` or a route-group layout). Never let each page re-clone its own slightly-different header — that produces N inconsistent headers and defeats the point. If a page has a genuinely different header (e.g. a bare auth page with just a logo), treat that as a distinct layout variant, documented as such.

Page-specific work reuses the existing section-by-section extract → spec → dispatch loop; only the *unique* body sections of each page get their own spec files and builders.

### 11. A Website Is Pages Connected By Navigation

The deliverable is a browsable site, not a gallery of disconnected screenshots. Every nav link, footer link, and in-body link that points to a page you cloned must actually navigate there (Next.js `<Link>`). Links to pages you did NOT clone should degrade gracefully — point to a stub route or the closest cloned page, and record them in the page manifest as "not cloned" rather than leaving a dead `href="#"`. Navigation working end-to-end is part of "done."

## Phase 0: Site Discovery & Scope Selection

Before deep-diving the entry page, map the whole site and let the user decide how much of it to build. This phase turns "clone this URL" into "clone this site."

### Step 1: Crawl the link graph

Navigate to the entry URL with browser MCP, then discover the site's pages from multiple sources (dedupe across them):

1. **Sitemap** — fetch `/sitemap.xml` (and any sitemap index it points to) and `/robots.txt`. This is the most authoritative page list when present.
2. **Same-origin links** — enumerate every internal link on the entry page:
   ```javascript
   JSON.stringify([...document.querySelectorAll('a[href]')]
     .map(a => ({ href: a.href, text: a.textContent.trim().slice(0, 60), inNav: !!a.closest('nav,header'), inFooter: !!a.closest('footer') }))
     .filter(l => { try { return new URL(l.href).host === location.host; } catch { return false; } }));
   ```
3. **Primary navigation** — expand dropdown menus / mega-menus in the header (hover or click) and re-run the enumeration, since nested nav links are often hidden until interaction.

Normalize URLs (strip hashes, trailing slashes, tracking query params; collapse obvious duplicates). Group by URL path. Classify each candidate page by likely type from its path/label: `landing`, `pricing`, `about`, `blog-index`, `blog-post`, `docs`, `contact`, `product`, `dashboard` (auth-gated), `login`/`signup` (auth), `legal` (privacy/terms), etc. For templated collections (blog, docs, product catalog), note that they are a *template* with many instances — you clone the template once plus a sample of instances, not every instance.

Save the full discovered list to `docs/research/SITE_MAP.md` with columns: path, label, type, source (sitemap/nav/footer/body), auth-gated (yes/no/unknown).

### Step 2: Detect the auth pattern

Determine whether and how the site does authentication (you will scaffold a matching demo flow in Phase 2.5):

- Look for `login`, `signin`, `signup`, `register`, `account`, `dashboard` routes in the discovered links.
- Navigate to the login page (if any) and inspect it: is it an email/password form, a magic-link email field, or OAuth buttons ("Continue with Google/GitHub/Apple")?
- Sniff for a known auth provider via page HTML/JS/network: Clerk (`clerk.` domains, `__clerk` globals), Auth0 (`*.auth0.com`, `auth0-spa-js`), NextAuth (`/api/auth/session`, `next-auth` cookies), Supabase (`supabase` client, `gotrue`), Firebase Auth, Cognito, Okta, or a plain custom form.
- Note which routes appear to be **protected** (redirect to login when visited logged-out).

Record findings in `docs/research/AUTH.md`: provider guess, login method(s), the fields/buttons on the login/signup forms (for pixel-perfect cloning of those pages), and the list of protected routes. If the site has no auth, write "No authentication detected" and skip Phase 2.5 later.

### Step 3: Ask the user what to build

Present the discovered pages and let the user choose. Use an interactive multi-select question (AskUserQuestion or equivalent) — do NOT assume. Structure the choice as:

- **Pages to clone** — the deduped list from Step 1, grouped by type, with the entry page pre-selected. For templated collections, offer the choice as "Blog (template + N sample posts)" rather than listing every post.
- **Include auth?** — if auth was detected, ask whether to scaffold the login/signup pages and a demo-credentials protected-route flow. Restate that it will be demo-only (no real credential handling). If the target is a sensitive login-bearing site (bank, wallet, exchange, gov), require an explicit ownership/authorization confirmation here before including auth.
- **Depth for collections** — for blog/docs/catalog templates, how many sample instances to build (default 2–3).

If the user gave explicit page scope in `$ARGUMENTS` or their message, honor it and skip the question. If browser interaction for a rich multi-select isn't available, present the numbered list in text and ask the user to reply with the numbers they want.

Write the final agreed scope to `docs/research/BUILD_PLAN.md`: the ordered list of pages to build (path → route → page type → shared-vs-unique notes), the collection templates and their sample count, and the auth decision. This is the master checklist for the rest of the run — every page in it must end up built and navigable.

### Step 4: Order the work

Sequence the build so shared foundations come first:
1. Global foundation + **shared chrome** (header/footer/nav) — Phases 1–2 below, done once against the entry page.
2. Auth scaffold — Phase 2.5, if included.
3. Each selected page — the per-page loop (Phase 3), reusing shared chrome and only cloning unique body sections.
4. Wire navigation + assemble — Phase 4.
5. Whole-site QA — Phase 5.

## Phase 1: Reconnaissance

Reconnaissance runs against the **entry page first** (it establishes global design tokens and the shared chrome). You will run a lighter, body-only pass of this same reconnaissance for each additional page in Phase 3.

Navigate to the target URL with browser MCP.

### Screenshots
- Take **full-page screenshots** at desktop (1440px) and mobile (390px) viewports
- Save to `docs/design-references/` with descriptive names
- These are your master reference — builders will receive section-specific crops/screenshots later

### Global Extraction
Extract these from the page before doing anything else:

**Fonts** — Inspect `<link>` tags for Google Fonts or self-hosted fonts. Check computed `font-family` on key elements (headings, body, code, labels). Document every family, weight, and style actually used. Configure them in `src/app/layout.tsx` using `next/font/google` or `next/font/local`.

**Colors** — Extract the site's color palette from computed styles across the page. Update `src/app/globals.css` with the target's actual colors in the `:root` and `.dark` CSS variable blocks. Map them to shadcn's token names (background, foreground, primary, muted, etc.) where they fit. Add custom properties for colors that don't map to shadcn tokens.

**Favicons & Meta** — Download favicons, apple-touch-icons, OG images, webmanifest to `public/seo/`. Update `layout.tsx` metadata.

**Global UI patterns** — Identify any site-wide CSS or JS: custom scrollbar hiding, scroll-snap on the page container, global keyframe animations, backdrop filters, gradients used as overlays, **smooth scroll libraries** (Lenis, Locomotive Scroll — check for `.lenis`, `.locomotive-scroll`, or custom scroll container classes). Add these to `globals.css` and note any libraries that need to be installed.

### Mandatory Interaction Sweep

This is a dedicated pass AFTER screenshots and BEFORE anything else. Its purpose is to discover every behavior on the page — many of which are invisible in a static screenshot.

**Scroll sweep:** Scroll the page slowly from top to bottom via browser MCP. At each section, pause and observe:
- Does the header change appearance? Record the scroll position where it triggers.
- Do elements animate into view? Record which ones and the animation type.
- Does a sidebar or tab indicator auto-switch as you scroll? Record the mechanism.
- Are there scroll-snap points? Record which containers.
- Is there a smooth scroll library active? Check for non-native scroll behavior.

**Click sweep:** Click every element that looks interactive:
- Every button, tab, pill, link, card
- Record what happens: does content change? Does a modal open? Does a dropdown appear?
- For tabs/pills: click EACH ONE and record the content that appears for each state

**Hover sweep:** Hover over every element that might have hover states:
- Buttons, cards, links, images, nav items
- Record what changes: color, scale, shadow, underline, opacity

**Responsive sweep:** Test at 3 viewport widths via browser MCP:
- Desktop: 1440px
- Tablet: 768px
- Mobile: 390px
- At each width, note which sections change layout (column → stack, sidebar disappears, etc.) and at approximately which breakpoint the change occurs.

Save all findings to `docs/research/BEHAVIORS.md`. This is your behavior bible — reference it when writing every component spec.

### Page Topology
Map out every distinct section of the page from top to bottom. Give each a working name. Document:
- Their visual order
- Which are fixed/sticky overlays vs. flow content
- The overall page layout (scroll container, column structure, z-index layers)
- Dependencies between sections (e.g., a floating nav that overlays everything)
- **The interaction model** of each section (static, click-driven, scroll-driven, time-driven)

Save this as `docs/research/PAGE_TOPOLOGY.md` — it becomes your assembly blueprint.

## Phase 2: Foundation Build

This is sequential. Do it yourself (not delegated to an agent) since it touches many files:

1. **Update fonts** in `layout.tsx` to match the target site's actual fonts
2. **Update globals.css** with the target's color tokens, spacing values, keyframe animations, utility classes, and any **global scroll behaviors** (Lenis, smooth scroll CSS, scroll-snap on body)
3. **Create TypeScript interfaces** in `src/types/` for the content structures you've observed
4. **Extract SVG icons** — find all inline `<svg>` elements on the page, deduplicate them, and save as named React components in `src/components/icons.tsx`. Name them by visual function (e.g., `SearchIcon`, `ArrowRightIcon`, `LogoIcon`).
5. **Download global assets** — write and run a Node.js script (`scripts/download-assets.mjs`) that downloads all images, videos, and other binary assets from the page to `public/`. Preserve meaningful directory structure.
6. Verify: `npm run build` passes

### Shared Chrome (do this in the foundation, once)

The header, footer, and navigation repeat on every page — build them now as shared components so every page reuses them (Principle 10).

1. Extract the header/nav and footer with the same rigor as any section: full `getComputedStyle()` values, every state (transparent-at-top vs. scrolled, mobile hamburger open/closed), all nav links and their targets, dropdown/mega-menu contents, and hover states. Write these to spec files `docs/research/components/site-header.spec.md` and `docs/research/components/site-footer.spec.md`.
2. Build them as `src/components/layout/SiteHeader.tsx`, `SiteFooter.tsx`, and (if the mobile nav differs) `MobileNav.tsx`. The nav links should use Next.js `<Link>`; wire each `href` to the route the corresponding page will live at per `BUILD_PLAN.md` (even if that page isn't built yet — the route path is known now).
3. Render the shared chrome from a layout, not from each page. Put `<SiteHeader />` and `<SiteFooter />` in `src/app/layout.tsx` (or a route-group layout if some pages — e.g. auth — must omit it). Individual page files then render only their unique body sections.
4. Build a `NAV_MAP` (a small config, e.g. `src/lib/nav.ts`) listing every nav/footer link with its label and target route, marking which targets are cloned vs. stubbed. The header, footer, and Phase 4 assembly all read from this so navigation stays consistent.
5. Verify: `npm run build` passes.

## Phase 2.5: Auth Scaffold (only if included in BUILD_PLAN.md)

Skip this phase entirely if `docs/research/AUTH.md` says no auth, or the user chose not to include it.

Build a **demo-only** auth system that mirrors the target's pattern from `AUTH.md`. It demonstrates the flow; it authenticates no real users and stores nothing on any real server.

1. **Clone the auth pages' UI** — the login and signup (and forgot-password, if present) pages are cloned pixel-perfect like any other page, via the normal extract → spec → dispatch loop. These typically use a minimal layout (logo only, no full nav).
2. **Scaffold the flow to match the detected method:**
   - **Email/password form** → NextAuth (Auth.js) Credentials provider with a hardcoded demo user (e.g. `demo@example.com` / `demo1234`), or a lightweight cookie/context mock if you want zero dependencies. Show a clear demo-credentials hint on the login page.
   - **OAuth buttons** ("Continue with Google/GitHub") → render the same buttons; wire them to a mock sign-in that sets a demo session (do NOT integrate real OAuth apps unless the user explicitly provides their own client IDs and owns the app). Label them as demo.
   - **Magic link** → render the email field; on submit, simulate the "check your email" state and provide a dev button/link that completes the demo sign-in locally.
   - **Third-party widget (Clerk/Auth0/Supabase)** → reproduce the visual login UI and back it with the same demo-session mock. Only wire the real provider if the user supplies their own keys.
3. **Protected routes** — for each route `AUTH.md` marked as protected, gate it: redirect to `/login` when the demo session is absent, render when present. Use middleware or a server/client guard consistent with the scaffold you chose.
4. **Session UI** — reflect auth state in the shared header (logged-out: Login/Sign-up buttons; logged-in: avatar/account menu with Sign out), matching the target's design.
5. Never post credentials to the real target or any external endpoint. No credential logging. Keep everything local to the demo app. Verify: `npm run build` passes.

### Asset Discovery Script Pattern

Use browser MCP to enumerate all assets on the page:

```javascript
// Run this via browser MCP to discover all assets
JSON.stringify({
  images: [...document.querySelectorAll('img')].map(img => ({
    src: img.src || img.currentSrc,
    alt: img.alt,
    width: img.naturalWidth,
    height: img.naturalHeight,
    // Include parent info to detect layered compositions
    parentClasses: img.parentElement?.className,
    siblings: img.parentElement ? [...img.parentElement.querySelectorAll('img')].length : 0,
    position: getComputedStyle(img).position,
    zIndex: getComputedStyle(img).zIndex
  })),
  videos: [...document.querySelectorAll('video')].map(v => ({
    src: v.src || v.querySelector('source')?.src,
    poster: v.poster,
    autoplay: v.autoplay,
    loop: v.loop,
    muted: v.muted
  })),
  backgroundImages: [...document.querySelectorAll('*')].filter(el => {
    const bg = getComputedStyle(el).backgroundImage;
    return bg && bg !== 'none';
  }).map(el => ({
    url: getComputedStyle(el).backgroundImage,
    element: el.tagName + '.' + el.className?.split(' ')[0]
  })),
  svgCount: document.querySelectorAll('svg').length,
  fonts: [...new Set([...document.querySelectorAll('*')].slice(0, 200).map(el => getComputedStyle(el).fontFamily))],
  favicons: [...document.querySelectorAll('link[rel*="icon"]')].map(l => ({ href: l.href, sizes: l.sizes?.toString() }))
});
```

Then write a download script that fetches everything to `public/`. Use batched parallel downloads (4 at a time) with proper error handling.

## Phase 3: Per-Page Component Specification & Dispatch

This is the core loop, and now it runs **once per page** in `BUILD_PLAN.md`. Iterate the pages in the order set in Phase 0 (shared foundation is already done). For each page:

1. **Navigate** to that page's URL with browser MCP.
2. **Light reconnaissance** — run the Phase 1 passes (screenshots, interaction sweep, page topology) but scoped to this page's **unique body** only. Skip re-extracting the shared header/footer — those are already built. Save per-page artifacts under `docs/research/pages/<route>/` (e.g. `BEHAVIORS.md`, `PAGE_TOPOLOGY.md`, screenshots) so pages don't clobber each other.
3. **Identify reuse** — before speccing a section, check whether an existing component (from a previously built page or the shared set) already covers it. Reuse and parameterize via props rather than cloning a near-duplicate. Genuinely new sections get new components.
4. Run the extract → spec → dispatch loop below for each unique section of this page.
5. **Assemble the page** — create its route file (`src/app/<route>/page.tsx`) importing its sections; the shared layout already supplies header/footer. Verify `npm run build`.
6. Check the page off in `BUILD_PLAN.md` and move to the next.

Templated collections (blog, docs, catalog): clone the template once as a dynamic route (`src/app/blog/[slug]/page.tsx`) plus an index page, and populate the agreed number of sample instances with real extracted content.

Within a single page, the loop is: for each section in that page's topology (top to bottom), you do THREE things: **extract**, **write the spec file**, then **dispatch builders**.

### Step 1: Extract

For each section, use browser MCP to extract everything:

1. **Screenshot** the section in isolation (scroll to it, screenshot the viewport). Save to `docs/design-references/`.

2. **Extract CSS** for every element in the section. Use the extraction script below — don't hand-measure individual properties. Run it once per component container and capture the full output:

```javascript
// Per-component extraction — run via browser MCP
// Replace SELECTOR with the actual CSS selector for the component
(function(selector) {
  const el = document.querySelector(selector);
  if (!el) return JSON.stringify({ error: 'Element not found: ' + selector });
  const props = [
    'fontSize','fontWeight','fontFamily','lineHeight','letterSpacing','color',
    'textTransform','textDecoration','backgroundColor','background',
    'padding','paddingTop','paddingRight','paddingBottom','paddingLeft',
    'margin','marginTop','marginRight','marginBottom','marginLeft',
    'width','height','maxWidth','minWidth','maxHeight','minHeight',
    'display','flexDirection','justifyContent','alignItems','gap',
    'gridTemplateColumns','gridTemplateRows',
    'borderRadius','border','borderTop','borderBottom','borderLeft','borderRight',
    'boxShadow','overflow','overflowX','overflowY',
    'position','top','right','bottom','left','zIndex',
    'opacity','transform','transition','cursor',
    'objectFit','objectPosition','mixBlendMode','filter','backdropFilter',
    'whiteSpace','textOverflow','WebkitLineClamp'
  ];
  function extractStyles(element) {
    const cs = getComputedStyle(element);
    const styles = {};
    props.forEach(p => { const v = cs[p]; if (v && v !== 'none' && v !== 'normal' && v !== 'auto' && v !== '0px' && v !== 'rgba(0, 0, 0, 0)') styles[p] = v; });
    return styles;
  }
  function walk(element, depth) {
    if (depth > 4) return null;
    const children = [...element.children];
    return {
      tag: element.tagName.toLowerCase(),
      classes: element.className?.toString().split(' ').slice(0, 5).join(' '),
      text: element.childNodes.length === 1 && element.childNodes[0].nodeType === 3 ? element.textContent.trim().slice(0, 200) : null,
      styles: extractStyles(element),
      images: element.tagName === 'IMG' ? { src: element.src, alt: element.alt, naturalWidth: element.naturalWidth, naturalHeight: element.naturalHeight } : null,
      childCount: children.length,
      children: children.slice(0, 20).map(c => walk(c, depth + 1)).filter(Boolean)
    };
  }
  return JSON.stringify(walk(el, 0), null, 2);
})('SELECTOR');
```

3. **Extract multi-state styles** — for any element with multiple states (scroll-triggered, hover, active tab), capture BOTH states:

```javascript
// State A: capture styles at current state (e.g., scroll position 0)
// Then trigger the state change (scroll, click, hover via browser MCP)
// State B: re-run the extraction script on the same element
// The diff between A and B IS the behavior specification
```

Record the diff explicitly: "Property X changes from VALUE_A to VALUE_B, triggered by TRIGGER, with transition: TRANSITION_CSS."

4. **Extract real content** — all text, alt attributes, aria labels, placeholder text. Use `element.textContent` for each text node. For tabbed/stateful content, **click each tab and extract content per state**.

5. **Identify assets** this section uses — which downloaded images/videos from `public/`, which icon components from `icons.tsx`. Check for **layered images** (multiple `<img>` or background-images stacked in the same container).

6. **Assess complexity** — how many distinct sub-components does this section contain? A distinct sub-component is an element with its own unique styling, structure, and behavior (e.g., a card, a nav item, a search panel).

### Step 2: Write the Component Spec File

For each section (or sub-component, if you're breaking it up), create a spec file in `docs/research/components/`. This is NOT optional — every builder must have a corresponding spec file.

**File path:** `docs/research/components/<component-name>.spec.md`

**Template:**

```markdown
# <ComponentName> Specification

## Overview
- **Target file:** `src/components/<ComponentName>.tsx`
- **Screenshot:** `docs/design-references/<screenshot-name>.png`
- **Interaction model:** <static | click-driven | scroll-driven | time-driven>

## DOM Structure
<Describe the element hierarchy — what contains what>

## Computed Styles (exact values from getComputedStyle)

### Container
- display: ...
- padding: ...
- maxWidth: ...
- (every relevant property with exact values)

### <Child element 1>
- fontSize: ...
- color: ...
- (every relevant property)

### <Child element N>
...

## States & Behaviors

### <Behavior name, e.g., "Scroll-triggered floating mode">
- **Trigger:** <exact mechanism — scroll position 50px, IntersectionObserver rootMargin "-30% 0px", click on .tab-button, hover>
- **State A (before):** maxWidth: 100vw, boxShadow: none, borderRadius: 0
- **State B (after):** maxWidth: 1200px, boxShadow: 0 4px 20px rgba(0,0,0,0.1), borderRadius: 16px
- **Transition:** transition: all 0.3s ease
- **Implementation approach:** <CSS transition + scroll listener | IntersectionObserver | CSS animation-timeline | etc.>

### Hover states
- **<Element>:** <property>: <before> → <after>, transition: <value>

## Per-State Content (if applicable)

### State: "Featured"
- Title: "..."
- Subtitle: "..."
- Cards: [{ title, description, image, link }, ...]

### State: "Productivity"
- Title: "..."
- Cards: [...]

## Assets
- Background image: `public/images/<file>.webp`
- Overlay image: `public/images/<file>.png`
- Icons used: <ArrowIcon>, <SearchIcon> from icons.tsx

## Text Content (verbatim)
<All text content, copy-pasted from the live site>

## Responsive Behavior
- **Desktop (1440px):** <layout description>
- **Tablet (768px):** <what changes — e.g., "maintains 2-column, gap reduces to 16px">
- **Mobile (390px):** <what changes — e.g., "stacks to single column, images full-width">
- **Breakpoint:** layout switches at ~<N>px
```

Fill every section. If a section doesn't apply (e.g., no states for a static footer), write "N/A" — but think twice before marking States & Behaviors as N/A. Even a footer might have hover states on links.

### Step 3: Dispatch Builders

Based on complexity, dispatch builder agent(s) in worktree(s):

**Simple section** (1-2 sub-components): One builder agent gets the entire section.

**Complex section** (3+ distinct sub-components): Break it up. One agent per sub-component, plus one agent for the section wrapper that imports them. Sub-component builders go first since the wrapper depends on them.

**What every builder agent receives:**
- The full contents of its component spec file (inline in the prompt — don't say "go read the spec file")
- Path to the section screenshot in `docs/design-references/`
- Which shared components to import (`icons.tsx`, `cn()`, shadcn primitives)
- The target file path (e.g., `src/components/HeroSection.tsx`)
- Instruction to verify with `npx tsc --noEmit` before finishing
- For responsive behavior: the specific breakpoint values and what changes

**Don't wait.** As soon as you've dispatched the builder(s) for one section, move to extracting the next section. Builders work in parallel in their worktrees while you continue extraction.

### Step 4: Merge

As builder agents complete their work:
- Merge their worktree branches into main
- You have full context on what each agent built, so resolve any conflicts intelligently
- After each merge, verify the build still passes: `npm run build`
- If a merge introduces type errors, fix them immediately

The extract → spec → dispatch → merge cycle continues until all sections are built.

## Phase 4: Site Assembly & Navigation

After every page in `BUILD_PLAN.md` is built and merged, wire the whole site together — not just one page.

**Per-page assembly** (already done incrementally in Phase 3, verify here): each `src/app/<route>/page.tsx` imports its section components, implements its page-level layout from that page's topology doc (scroll containers, column structures, sticky positioning, z-index layering), connects real content to props, and implements page-level behaviors (scroll snap, scroll-driven animations, intersection observers, smooth scroll).

**Site-level wiring:**
- Confirm the shared layout renders `<SiteHeader />` / `<SiteFooter />` around every page (and correctly omits them for bare auth layouts).
- Walk `NAV_MAP` / `SITE_MAP.md`: every nav, footer, and in-body link that targets a cloned page must use `<Link>` and resolve to the right route. Links to pages that were NOT cloned point to a stub route or the nearest cloned page — never a dead `href="#"` — and are noted as stubs.
- Verify auth wiring (if built): protected routes redirect when logged out, the header reflects session state, login/logout complete the demo flow.
- Create a simple stub page component for any intentionally-uncloned route so navigation never 404s unexpectedly.
- Verify: `npm run build` passes clean, and `npm run dev` serves every route without runtime errors.

## Phase 5: Whole-Site Visual QA Diff

After assembly, do NOT declare the clone complete. QA every built page, plus navigation and auth.

**Per page** (repeat for each page in `BUILD_PLAN.md`):
1. Open the original page and your clone at the same viewport (screenshots or side-by-side).
2. Compare section by section, top to bottom, at desktop (1440px), then again at mobile (390px).
3. For each discrepancy: check the spec file — if the spec was wrong, re-extract and update it, then fix the component; if the spec was right but the build diverged, fix the component to match.
4. Test that page's interactive behaviors: scroll, click every button/tab, hover interactive elements; verify smooth scroll, header transitions, tab switching, animations.

**Site-level:**
5. **Navigation** — click through the header and footer on each page; confirm every cloned-page link lands on the right route and stubs behave as intended. Confirm the active-nav state highlights correctly per page.
6. **Auth flow** (if built) — visit a protected route logged-out (should redirect to login), sign in with the demo credentials, confirm access is granted and the header updates, then sign out.
7. **Cross-page consistency** — the shared header/footer must look and behave identically on every page; fonts, colors, and spacing tokens must be consistent site-wide.

Only after this whole-site QA pass is the clone complete.

## Pre-Dispatch Checklist

Before dispatching ANY builder agent, verify you can check every box. If you can't, go back and extract more.

- [ ] Spec file written to `docs/research/components/<name>.spec.md` with ALL sections filled
- [ ] Every CSS value in the spec is from `getComputedStyle()`, not estimated
- [ ] Interaction model is identified and documented (static / click / scroll / time)
- [ ] For stateful components: every state's content and styles are captured
- [ ] For scroll-driven components: trigger threshold, before/after styles, and transition are recorded
- [ ] For hover states: before/after values and transition timing are recorded
- [ ] All images in the section are identified (including overlays and layered compositions)
- [ ] Responsive behavior is documented for at least desktop and mobile
- [ ] Text content is verbatim from the site, not paraphrased
- [ ] The builder prompt is under ~150 lines of spec; if over, the section needs to be split

## What NOT to Do

These are lessons from previous failed clones — each one cost hours of rework:

- **Don't build click-based tabs when the original is scroll-driven (or vice versa).** Determine the interaction model FIRST by scrolling before clicking. This is the #1 most expensive mistake — it requires a complete rewrite, not a CSS fix.
- **Don't extract only the default state.** If there are tabs showing "Featured" on load, click Productivity, Creative, Lifestyle and extract each one's cards/content. If the header changes on scroll, capture styles at position 0 AND position 100+.
- **Don't miss overlay/layered images.** A background watercolor + foreground UI mockup = 2 images. Check every container's DOM tree for multiple `<img>` elements and positioned overlays.
- **Don't build mockup components for content that's actually videos/animations.** Check if a section uses `<video>`, Lottie, or canvas before building elaborate HTML mockups of what the video shows.
- **Don't approximate CSS classes.** "It looks like `text-lg`" is wrong if the computed value is `18px` and `text-lg` is `18px/28px` but the actual line-height is `24px`. Extract exact values.
- **Don't build everything in one monolithic commit.** The whole point of this pipeline is incremental progress with verified builds at each step.
- **Don't reference docs from builder prompts.** Each builder gets the CSS spec inline in its prompt — never "see DESIGN_TOKENS.md for colors." The builder should have zero need to read external docs.
- **Don't skip asset extraction.** Without real images, videos, and fonts, the clone will always look fake regardless of how perfect the CSS is.
- **Don't give a builder agent too much scope.** If you're writing a builder prompt and it's getting long because the section is complex, that's a signal to break it into smaller tasks.
- **Don't bundle unrelated sections into one agent.** A CTA section and a footer are different components with different designs — don't hand them both to one agent and hope for the best.
- **Don't skip responsive extraction.** If you only inspect at desktop width, the clone will break at tablet and mobile. Test at 1440, 768, and 390 during extraction.
- **Don't forget smooth scroll libraries.** Check for Lenis (`.lenis` class), Locomotive Scroll, or similar. Default browser scrolling feels noticeably different and the user will spot it immediately.
- **Don't dispatch builders without a spec file.** The spec file forces exhaustive extraction and creates an auditable artifact. Skipping it means the builder gets whatever you can fit in a prompt from memory.
- **Don't re-clone the header/footer per page.** Shared chrome is extracted once into `src/components/layout/` and rendered from a layout. Cloning it separately on every page produces N inconsistent headers.
- **Don't leave dead links.** Every nav/footer/body link to a cloned page must navigate; links to uncloned pages get a stub route, never `href="#"`. A "clone" you can't navigate is a screenshot.
- **Don't skip Phase 0 and clone only the entry page** when the user asked for the whole site. Discover the link graph and confirm scope first.
- **Don't build real credential capture.** Auth is demo-only, local, with fake credentials — it never posts to the real target or any collection endpoint. If a request pushes toward phishing/impersonation, refuse that part.
- **Don't fully build every instance of a templated collection.** Clone the template + an agreed sample count; note the sampling in the completion report.

## Completion

When done, report:
- **Pages built** — the list from `BUILD_PLAN.md`, each with its route and cloned/stub status; note any planned pages skipped and why
- Total sections and components created (and how many were reused across pages)
- Shared chrome status (header/footer/nav) and how many pages consume it
- Auth: whether scaffolded, which pattern, the demo credentials, and which routes are protected — or "none"
- Navigation: links wired vs. stubbed
- Total spec files written (should match components)
- Total assets downloaded (images, videos, SVGs, fonts)
- Build status (`npm run build` result) and dev-server smoke result
- Whole-site visual QA results (any remaining discrepancies, per page)
- Any known gaps or limitations (e.g. server-side features that can't be cloned, collections sampled rather than fully built)
