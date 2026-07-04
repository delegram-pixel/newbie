---
name: clone-website
description: Turn a website (or two) into your own product. Takes a design reference URL, an optional PRD, a build mode (UI-only frontend, or full application with a real Convex backend + Convex Auth), and a design mode — clone (exact), rebrand (clone the structure but apply your brand colors/fonts/logo), or remix (fuse two references into one coherent design). Discovers the site's pages, asks which to build, extracts CSS/assets/content section-by-section, and dispatches parallel builder agents in worktrees. Use whenever the user wants to clone, replicate, rebuild, reverse-engineer, rebrand, remix, fuse, or bootstrap a product from a website. Also triggers on "make a copy of this site", "rebuild this page", "clone the whole site", "reskin this with my brand", "combine these two sites", "build my app from this design", "pixel-perfect clone". Arguments: one or more URLs, optionally a PRD (pasted or a file path), optionally "ui only"/"full app", optionally "rebrand"/"remix".
argument-hint: "<url> [<url2>] [prd: <text|path>] [ui-only|full-app] [clone|rebrand|remix]"
user-invocable: true
---

# Clone Website

You take a **design reference** (`$ARGUMENTS` — one or more website URLs), the user's **PRD** (what they actually want to build), a **build mode**, and a **design mode**, and produce a complete, multi-page product — not just a single landing page.

Phase 0.0 establishes two independent, composable choices before any building:

**Build mode** — *how much of the stack:*
- **UI-only** — a pixel-perfect, multi-page **frontend**: the pages the user selects, shared layout (header/footer/nav), working navigation, and login/dashboard *UI* backed by mock data. No real backend.
- **Full application** — everything UI-only produces, **plus a real backend on Convex** (database, server functions) and **Convex Auth** (real sign-up/sign-in, protected routes), wired to the cloned UI and **running locally** (`npx convex dev` + `npm run dev`). This builds the user's actual app, using the reference as the design and the PRD as the product spec.

**Design mode** — *whose look:*
- **clone** (default) — reproduce the reference's design exactly.
- **rebrand** — reproduce the reference's *structure, layout, and motion*, but apply the **user's brand** (colors, fonts, logo). Because the whole build references design tokens, this is a token remap, not a rebuild.
- **remix** — take **two (or more) references** and **fuse them into one coherent design system** (e.g. structure from A, visual style from B; or a blend), then build against that single fused system.

The two are orthogonal: any build mode combines with any design mode (e.g. *full-app + rebrand*, *ui-only + remix*). The reference supplies the **look**, the PRD supplies the **product** (features, real content/messaging, data model), and the design mode decides **how faithfully the look is reproduced vs. transformed**. With no PRD and design mode `clone`, you default to a faithful copy.

When multiple **distinct sites** are given, the design mode decides their role: in `remix` they are fused; otherwise the first is the primary reference and the others are supplementary. Keep extraction artifacts isolated per site (for example, `docs/research/<hostname>/`). The multiple *pages* of a single site are discovered in Phase 0.

This is not a two-phase process (inspect then build). You are a **foreman walking the job site** — as you inspect each section of each page, you write a detailed specification to a file, then hand that file to a specialist builder agent with everything they need. Extraction and construction happen in parallel, but extraction is meticulous and produces auditable artifacts.

## Scope Defaults

The design reference is whatever page(s) `$ARGUMENTS` resolves to. From there you discover the rest of the site (Phase 0) and the user chooses which pages to include. The **build mode** (UI-only vs full application), the **design mode** (clone/rebrand/remix), and the **PRD** are established in Phase 0.0. Unless the user specifies otherwise, use these defaults:

- **Design mode (default `clone`):** `clone` reproduces the reference's design exactly. `rebrand` keeps its structure/layout/motion but swaps in the user's brand tokens (colors, fonts, logo). `remix` fuses two references into one coherent design system. In all three, layout/structure fidelity stays high — only the *visual identity* changes (rebrand) or *combines* (remix).
- **Fidelity level:** Pixel-perfect design — exact match in colors, spacing, typography, animations. (When a PRD adapts content/branding, or design mode is rebrand/remix, keep the reference's *structural* design language — spacing rhythm, layout, component anatomy, motion — even as the palette/type/logo change.)
- **Page scope:** Multi-page. Build the entry page plus every additional page the user selects in Phase 0 (and any pages the PRD requires that the reference doesn't have). Every page becomes its own route under `src/app/`.
- **Stack:** Next.js 16 + shadcn/ui + Tailwind v4 (the scaffold). **Backend is always Convex** when a backend is needed; **auth is always Convex Auth**. Never substitute another backend/auth provider.
- **Mode — UI-only (default when unstated is to ASK):** Visual layout & styling, component structure & interactions, responsive design, shared layout, working client-side navigation, and login/dashboard UI backed by **mock data** (no real backend; auth is UI-only with a demo session).
- **Mode — Full application:** Everything above **plus** a real Convex backend (schema + queries/mutations inferred from the UI and the PRD), real Convex Auth (sign-up/sign-in, sessions, protected routes), the cloned UI wired to live data, and the whole thing **running locally**. Real payments/third-party integrations are out of scope unless the user supplies their own keys.
- **Out of scope (both modes):** SEO optimization, accessibility audit, production deployment/hosting, and any real business logic the PRD doesn't specify (you infer a plausible data model and confirm it with the user).

If the user provides additional instructions (a subset of pages, branding, customizations, extra PRD context), honor those over the defaults.

### Ethics & Safety Guardrail

This tool is for building **your own product** or reproducing sites you **own or have permission to reproduce** (platform migration, recovering lost source, bootstrapping an app from a design you like, learning). It must never be used to deceive.

- **The reference is design, not identity.** Full-app mode builds the *user's own app* on the user's own Convex backend — real auth here means real accounts in *their* database, which is legitimate. What's never OK: making a page that impersonates the reference site to capture *its* users' credentials, or posting any credentials to the real target or a third-party collection endpoint. If a request points that way, refuse that part.
- **Don't facilitate impersonation.** If the reference is a bank, wallet, exchange, government portal, or similar, and the user gives no ownership/permission or clear "building my own product" signal, pause and confirm intent before reproducing its login. Cloning marketing/landing pages is fine; a pixel-identical login of someone else's brand is where phishing risk concentrates.
- Keep the reference's brand assets, logos, and copy attributed to their owners — a clone is not a license to pass a design off as your own. When a PRD is present, swap in the user's brand/content rather than shipping the reference's.

## Pre-Flight

1. **Browser automation is required.** Check for available browser MCP tools (Chrome MCP, Playwright MCP, Browserbase MCP, Puppeteer MCP, etc.). Use whichever is available — if multiple exist, prefer Chrome MCP. If none are detected, ask the user which browser tool they have and how to connect it. This skill cannot work without browser automation.
2. Parse `$ARGUMENTS` into three things: the **URL(s)** (design reference), an optional **PRD** (inline text after `prd:` or a file path like `./PRD.md`), and an optional **mode** token (`ui-only` / `full-app`). Normalize and validate each URL; if any are invalid, ask the user to correct them. For each valid URL, verify it is accessible via your browser MCP tool. Do not infer the mode or invent a PRD — Phase 0.0 gathers whatever wasn't passed.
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
6. Proceed to **Phase 0.0: Intake** (mode + PRD), then **Phase 0: Site Discovery & Scope Selection**. Do NOT jump straight to reconnaissance of the single entry page.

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

**PRD override:** when `INTAKE.md` specifies content/branding overrides, still extract the reference's real content (so the *structure and shape* of the content is right — heading + subhead + 3 cards, not a guess), but substitute the user's copy, brand name, logo, and colors in the builder specs. You keep the reference's design language and layout; you swap in the user's product. With no PRD, clone content verbatim.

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

## Phase 0.0: Intake — Mode & PRD

Before touching the reference site's structure, establish *what you're building*. This is the difference between "copy a website" and "build my product from this design." Do this first, every time — right after Pre-Flight.

### 1. Establish the build mode — ALWAYS ASK if not passed

If `$ARGUMENTS` didn't include `ui-only` / `full-app`, ask the user directly (a single clear question, e.g. via AskUserQuestion):

> **Is this a UI-only clone or a full application?**
> - **UI-only** — pixel-perfect multi-page frontend with mock data. No backend.
> - **Full application** — the frontend **plus a real Convex backend + Convex Auth**, wired to live data and running locally.

Never assume. The mode changes the whole downstream plan (whether the Convex backend and real-auth phases run). Record it in `docs/research/INTAKE.md`.

### 2. Establish the design mode — clone / rebrand / remix

Ask (or read from `$ARGUMENTS`) which design mode applies. This decides *whose look* the product wears. Record it in `INTAKE.md`.

- **clone (default)** — reproduce the reference's design exactly. No extra input needed.
- **rebrand** — reproduce the reference's structure/layout/motion, apply the user's brand. **Gather the brand inputs now** and save to `docs/research/BRAND.md`:
  - **Colors** — the user's palette (hex values), or a single primary brand color to derive a harmonious palette from, or a logo to sample brand colors out of. Capture light + dark if they have both.
  - **Fonts** — heading + body font families (Google Fonts names or provided font files → `public/fonts/`).
  - **Logo** — a logo file (SVG preferred) → `public/brand/`, plus favicon/OG source if provided. If none, note that the wordmark stays text-based with the new brand name.
  - **Brand name / wordmark text** and any tagline, if the header/footer show one.
  - If the user has none of this ready, offer to derive a full token set from just a primary color + font pairing, and record that you inferred it. ^[inferred]
- **remix** — fuse two (or more) references. **Requires ≥2 URLs** (if only one was given, ask for the second). Capture the **fusion strategy** in `docs/research/REMIX.md`:
  - Which reference is the **structural base** (layout, information architecture, page/section anatomy).
  - Which reference supplies the **visual style** (palette, typography, motion, texture) — may be the same or the other.
  - Any **section-level cherry-picks** ("A's hero, B's pricing, A's footer").
  - The user directs; if they're unsure, propose a default (*structure from the first URL, style from the second*) and confirm.

### 3. Gather the PRD

Ask the user to paste their PRD (product requirements) or give a file path, unless one was already provided. Prompt them for it explicitly:

> **Paste your PRD** (what you're building, who it's for, key features, the main entities/data, any pages the reference doesn't have). A file path is fine too. If you just want a faithful clone with no product changes, say "no PRD — clone as-is."

Save it verbatim to `docs/research/PRD.md`. Then distill it into a short structured brief in `docs/research/INTAKE.md`:
- **Product**: one-line what-it-is and who it's for.
- **Features**: the core capabilities the app must have (these drive routes + backend functions).
- **Entities & data**: the nouns the app manages (users, projects, posts, orders…) — the seed of the Convex schema in full-app mode.
- **Content/branding overrides**: where the user's copy, brand name, logo, colors replace the reference's.
- **Reference role**: for each URL, what to take from it (whole design, just the layout, a specific section, the visual style). When multiple references are given, the PRD dictates how they combine.
- **Gaps**: pages/features the PRD needs that the reference doesn't have (you'll design these in the reference's style), and vice-versa (reference pages irrelevant to the product — skip or adapt).

If the user says "no PRD," write that in `INTAKE.md`, treat the run as a faithful clone (content verbatim, no branding changes), and — if full-app was chosen — infer the data model from the UI alone (with a confirmation checkpoint in the Convex backend phase).

### 4. Reconcile PRD + design mode against the reference in Phase 0

Carry `INTAKE.md` (and `BRAND.md`/`REMIX.md` if present) into Phase 0: when you present the page list, mark which discovered pages the PRD actually needs, flag PRD-required pages the reference lacks (to be designed, not cloned), and let the build mode, design mode, and PRD shape the final `BUILD_PLAN.md`. In `remix` mode, run discovery (Phase 0) and reconnaissance (Phase 1) against **each** reference and note, per page/section, which reference it draws from.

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

Determine whether and how the reference site does authentication. This informs the login/signup **UI** you clone, and — in full-app mode — how you configure **Convex Auth** (which always backs real auth here, regardless of what provider the reference used):

- Look for `login`, `signin`, `signup`, `register`, `account`, `dashboard` routes in the discovered links.
- Navigate to the login page (if any) and inspect it: is it an email/password form, a magic-link email field, or OAuth buttons ("Continue with Google/GitHub/Apple")?
- Sniff for a known auth provider via page HTML/JS/network: Clerk, Auth0, NextAuth, Supabase, Firebase Auth, Cognito, Okta, or a plain custom form. (This tells you the *UX pattern* to reproduce — Convex Auth will implement it, so you don't adopt the reference's provider.)
- Note which routes appear to be **protected** (redirect to login when visited logged-out).

Record findings in `docs/research/AUTH.md`: login method(s) to reproduce (password / OAuth providers / magic link), the exact fields/buttons on the login/signup forms (for pixel-perfect cloning of those pages), and the list of protected routes. If the site has no auth but the PRD needs it, note the PRD's auth requirement instead. If neither has auth, write "No authentication" and skip the auth work later.

### Step 3: Ask the user what to build

Present the discovered pages (reconciled against the PRD from `INTAKE.md`) and let the user choose. Use an interactive multi-select question (AskUserQuestion or equivalent) — do NOT assume. Structure the choice as:

- **Pages to build** — the deduped list from Step 1, grouped by type, entry page pre-selected, with PRD-needed pages flagged and PRD-required-but-missing pages listed as "design new (in reference style)." For templated collections, offer "Blog (template + N sample posts)" rather than listing every post.
- **Auth** — if auth is in scope (reference has it or the PRD needs it): in **UI-only** mode, confirm cloning the login/signup pages with a demo (mock) session; in **full-app** mode, confirm building **real Convex Auth** with the detected login method(s). For a sensitive login-bearing reference (bank, wallet, exchange, gov) where the user hasn't signaled they're building their own product, require an explicit "this is my own app / I have permission" confirmation before reproducing its login.
- **Depth for collections** — for blog/docs/catalog templates, how many sample instances (default 2–3).

If the user already gave explicit page scope in `$ARGUMENTS`/PRD, honor it and skip the question. If a rich multi-select isn't available, present a numbered list in text and ask them to reply with numbers.

Write the final agreed scope to `docs/research/BUILD_PLAN.md`: the mode (ui-only/full-app), the ordered list of pages to build (path → route → page type → clone-vs-design-new → shared-vs-unique notes), the collection templates and sample count, and the auth decision. This is the master checklist for the rest of the run — every page in it must end up built and navigable.

### Step 4: Order the work

Sequence the build so shared foundations come first:
1. Global foundation + **shared chrome** (header/footer/nav) — Phases 1–2, done once against the entry page.
2. **Convex backend** (full-app only) — Phase 2.5: schema + functions from the UI and PRD.
3. **Auth** — Phase 2.6: cloned login UI (both modes) wired to a demo session (UI-only) or real Convex Auth (full-app).
4. Each selected page — the per-page loop (Phase 3), reusing shared chrome and (full-app) wiring to Convex.
5. Wire navigation + assemble — Phase 4.
6. Whole-site QA + local run — Phase 5.

## Phase 1: Reconnaissance

Reconnaissance runs against the **entry page first** (it establishes global design tokens and the shared chrome). You will run a lighter, body-only pass of this same reconnaissance for each additional page in Phase 3.

**In `remix` mode, run this whole phase against each reference** (the structural base *and* the style source), storing each site's artifacts under `docs/research/<hostname>/`.

### Capture the Design DNA (rebrand & remix modes)

Regardless of mode you extract the reference's tokens below — but in `rebrand` and `remix` you also distill each reference into a portable **Design DNA** file (`docs/research/<hostname>/DESIGN_DNA.md`) so the transform in Phase 2 has clean inputs:
- **Palette** — the core colors and their roles (background, surface, primary/accent, text, borders), as values.
- **Typography** — heading + body families, the type scale (sizes/weights/line-heights actually used), letter-spacing habits.
- **Spacing & radius** — the spacing rhythm (common gaps/paddings), border-radius scale, container max-widths.
- **Motion** — transition durations/easings, scroll behaviors, signature animations.
- **Layout & section anatomy** — how sections are structured (hero shape, card patterns, nav style, grid habits).

This is what makes rebrand a clean token-remap and remix a reconciliation of two DNAs rather than a copy-paste of two sites.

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

In `clone` mode, the foundation above uses the reference's tokens verbatim — skip the Design Transform and go to Shared Chrome. In `rebrand`/`remix`, do the Design Transform next, because it rewrites the tokens every downstream builder inherits.

### Design Transform (rebrand / remix modes)

The whole build references design tokens (CSS variables in `globals.css`, fonts in `layout.tsx`), so changing identity is a **token operation done once, here** — not per-component. This is exactly why extraction maps colors to variables and never hardcodes hex. Do this before Shared Chrome and before any page builders run.

**Rebrand — remap the tokens to the user's brand (from `BRAND.md`):**
1. **Colors** — replace the token *values* in the `:root`/`.dark` blocks with the user's palette while keeping the token *names and structure* intact. If the user gave only a primary color, derive a full, harmonious set (accent, muted, borders, states) and matching dark-mode values from it; record what you generated. ^[inferred] Preserve the reference's contrast relationships (if their primary was high-contrast on the background, keep that).
2. **Fonts** — swap the font families in `layout.tsx` to the user's heading/body fonts (`next/font/google` or `next/font/local` from `public/fonts/`); keep the reference's weights/sizes/line-heights (the *scale* is structural).
3. **Logo & wordmark** — replace the logo component/asset in `public/brand/`, the favicon/OG in `public/seo/`, and the wordmark text/brand name wherever the chrome shows it.
4. **Leave layout, spacing, radius, and motion as the reference's** — rebrand changes identity, not structure.
5. Sanity-check: grep the codebase for hardcoded colors/hex that bypass the tokens and convert them to variables, or the rebrand will leak the old brand. Verify `npm run build`.

**Remix — reconcile the DNAs into ONE design system (from `REMIX.md` + each `DESIGN_DNA.md`):**
1. **Decide sources per token group** per the fusion strategy: structural tokens (spacing, radius, layout, container widths, section anatomy) usually follow the **structural base**; visual tokens (palette, typography, motion) usually follow the **style source**. Section-level cherry-picks override per section.
2. **Build a single unified token set** in `globals.css`/`layout.tsx` — one palette, one type scale, one spacing/radius scale, one motion language. This reconciled set is the ONLY design system the builders see. Do not ship two token systems.
3. **Resolve conflicts deliberately** — when the two references clash (e.g. A is tight/dense, B is airy), pick one rhythm and apply it consistently rather than alternating. Write the resolved decisions to `docs/research/DESIGN_SYSTEM.md` so every builder spec is coherent.
4. **The goal is a masterpiece, not a Frankenstein** — the output must read as one intentional design. If a fused choice looks incoherent, adjust the token set, not individual components.
5. Verify `npm run build`, then take a quick visual gut-check screenshot of a sample section to confirm the fused system holds together before mass-dispatching builders.

After the transform, every builder inherits the new/fused tokens automatically — their specs cite token names, never raw values from a single reference.

### Shared Chrome (do this in the foundation, once)

The header, footer, and navigation repeat on every page — build them now as shared components so every page reuses them (Principle 10).

1. Extract the header/nav and footer with the same rigor as any section: full `getComputedStyle()` values, every state (transparent-at-top vs. scrolled, mobile hamburger open/closed), all nav links and their targets, dropdown/mega-menu contents, and hover states. Write these to spec files `docs/research/components/site-header.spec.md` and `docs/research/components/site-footer.spec.md`.
2. Build them as `src/components/layout/SiteHeader.tsx`, `SiteFooter.tsx`, and (if the mobile nav differs) `MobileNav.tsx`. The nav links should use Next.js `<Link>`; wire each `href` to the route the corresponding page will live at per `BUILD_PLAN.md` (even if that page isn't built yet — the route path is known now).
3. Render the shared chrome from a layout, not from each page. Put `<SiteHeader />` and `<SiteFooter />` in `src/app/layout.tsx` (or a route-group layout if some pages — e.g. auth — must omit it). Individual page files then render only their unique body sections.
4. Build a `NAV_MAP` (a small config, e.g. `src/lib/nav.ts`) listing every nav/footer link with its label and target route, marking which targets are cloned vs. stubbed. The header, footer, and Phase 4 assembly all read from this so navigation stays consistent.
5. Verify: `npm run build` passes.

## Phase 2.5: Convex Backend (full application mode only)

**Skip this entire phase in UI-only mode** — there, data stays mock (typed fixtures in `src/lib/mock-data.ts`) and you jump to Phase 2.6.

In full-app mode, stand up the real backend on **Convex** (always Convex — never Supabase/Firebase/Prisma/a custom API). The backend is inferred from two sources: the **UI you're cloning** (the tables, forms, lists, cards, and detail views reveal the entities) and the **PRD** (`INTAKE.md` — the features and entities the product actually needs). Convex also runs the whole app **locally** during dev.

### 1. Initialize Convex

```bash
npm install convex
npx convex dev   # provisions a dev deployment, creates convex/, writes NEXT_PUBLIC_CONVEX_URL to .env.local
```

Leave `npx convex dev` running (it hot-reloads functions and the schema). It is one half of the local dev stack; `npm run dev` (Next.js) is the other. Follow the official Convex + Next.js App Router quickstart for exact wiring if anything drifts.

### 2. Wire the Convex client into Next.js

Create a client provider (`src/app/ConvexClientProvider.tsx`, a `"use client"` component) that instantiates `new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!)` and wraps children in `<ConvexProvider>` (or the Convex Auth provider from Phase 2.6). Mount it in `src/app/layout.tsx` around `{children}` so every page/component can call Convex hooks.

### 3. Derive the schema (confirmation checkpoint)

From the UI + PRD, write `convex/schema.ts` using `defineSchema` / `defineTable` and the `v` validators from `convex/values`. Map what you saw to tables:
- A dashboard list of items → a table for that entity, columns → fields.
- A create/edit form → the fields (and types) of that entity.
- A pricing page → a `plans` table; a blog → `posts` (+ `authors`); an e-commerce grid → `products` (+ `orders`, `cartItems`); etc.
- Relationships → `v.id("otherTable")` references; ownership → an `ownerId` referencing the users table.

**This is a guess and the user must confirm it.** The tool sees the frontend, not the real server. Write the proposed schema to `docs/research/DATA_MODEL.md` in plain language (tables, fields, relationships) and present it to the user for confirmation/edits BEFORE building functions on top of it. Honor their corrections.

### 4. Backend functions

For each entity/feature, write Convex functions in `convex/<entity>.ts` from `./_generated/server`:
- `query` functions for reads (list, get-by-id, filtered/paginated lists the UI needs).
- `mutation` functions for writes (create/update/delete, and any state changes the UI triggers).
- `action` functions only where you need external calls (email, third-party APIs) — and only if the user supplies keys.
- Enforce access in functions (e.g. only the owner can mutate their rows) using the authenticated identity from Phase 2.6.
- Seed representative data (a `convex/seed.ts` mutation or the dashboard reflecting real PRD-shaped content) so the UI isn't empty.

### 5. Keep it real but honest

The backend implements the *observable* behavior plus what the PRD specifies. It does not reverse-engineer the reference's hidden server logic (you can't see it). Where the PRD is silent, implement the straightforward CRUD the UI implies and note assumptions in `DATA_MODEL.md`. Verify: `npm run build` passes and `npx convex dev` reports no schema/function errors.

## Phase 2.6: Auth (only if included in BUILD_PLAN.md)

Skip if `AUTH.md`/PRD indicate no auth. The **login/signup UI is cloned pixel-perfect in both modes** (via the normal extract → spec → dispatch loop; these pages usually use a minimal logo-only layout). What differs is what backs it:

### UI-only mode — demo session

- Back the cloned login/signup UI with a lightweight client-side demo session (a context/cookie), a hardcoded demo user (e.g. `demo@example.com` / `demo1234`), and a visible demo-credentials hint.
- OAuth buttons and magic-link flows are reproduced visually and wired to set the demo session locally (no real provider).
- Protected routes redirect to `/login` when the demo session is absent.
- Never posts credentials anywhere real. Purely a UX demonstration.

### Full-app mode — real Convex Auth

Use **Convex Auth** (`@convex-dev/auth`) — real accounts stored in the user's own Convex deployment.

```bash
npm install @convex-dev/auth @auth/core
npx @convex-dev/auth   # scaffolds convex/auth.ts, auth.config.ts, adds auth tables
```

- **Providers = the reproduced method from `AUTH.md`:** email/password → the `Password` provider; "Continue with Google/GitHub" → the matching `@auth/core/providers` OAuth providers (real OAuth needs the user's own client IDs/secrets in env — ask for them, otherwise ship Password and leave OAuth buttons stubbed with a note); magic link → an email provider (needs the user's email service keys).
- Swap the client provider from Phase 2.5 to Convex Auth's Next.js provider (`ConvexAuthNextjsServerProvider` + `ConvexAuthProvider`), and use `convexAuthNextjsMiddleware` to guard the protected routes from `AUTH.md`.
- Wire the cloned login/signup forms to `useAuthActions()` (`signIn` / `signOut`). Gate content with `<Authenticated>` / `<Unauthenticated>` / `<AuthLoading>` from `convex/react`, and read the current user in functions via `ctx.auth.getUserIdentity()` to enforce per-user access.
- **Session UI** — reflect real auth state in the shared header (logged-out: Login/Sign-up; logged-in: avatar/account menu with Sign out), matching the reference's design.

This is real auth for the user's **own** app — legitimate. The guardrail still holds: never build a login that submits to the reference site or any third-party collector, and never log credentials. Verify: `npm run build` passes and sign-up → sign-in → protected-route → sign-out works against the local Convex dev deployment.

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
5. **Data wiring** — **UI-only:** feed sections typed mock data from `src/lib/mock-data.ts`. **Full-app:** wire data-backed sections (lists, tables, forms, detail views, anything user-specific) to the Convex functions from Phase 2.5 via `useQuery`/`useMutation`; forms call mutations; auth-gated pages read the Convex Auth session. Static marketing sections stay static in both modes.
6. **Assemble the page** — create its route file (`src/app/<route>/page.tsx`) importing its sections; the shared layout already supplies header/footer. Verify `npm run build`.
7. Check the page off in `BUILD_PLAN.md` and move to the next.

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
- **Content source:** verbatim reference copy, OR the PRD's override copy/branding when `INTAKE.md` specifies it (give the builder the exact final text — don't make it decide)
- **Data source (full-app):** the exact Convex function(s) to call (`api.<entity>.<fn>`) and the prop/return shape, so the component renders live data — not the mock fixtures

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
- Confirm the shared layout renders `<SiteHeader />` / `<SiteFooter />` around every page (and correctly omits them for bare auth layouts), inside the Convex client provider (full-app).
- Walk `NAV_MAP` / `SITE_MAP.md`: every nav, footer, and in-body link that targets a cloned page must use `<Link>` and resolve to the right route. Links to pages that were NOT cloned point to a stub route or the nearest cloned page — never a dead `href="#"` — and are noted as stubs.
- Verify auth wiring (if built): protected routes redirect when logged out; header reflects session state; **UI-only** completes the demo flow, **full-app** completes real Convex Auth sign-up/sign-in/sign-out.
- **Full-app data wiring:** confirm data-backed pages read/write through Convex functions (no leftover mock imports on live pages), and mutations reflect in the UI (Convex is reactive — writes should update queries automatically).
- Create a simple stub page component for any intentionally-uncloned route so navigation never 404s unexpectedly.
- Verify: `npm run build` passes clean. Run the local stack — `npx convex dev` (full-app) **and** `npm run dev` — and confirm every route serves without runtime errors.

## Phase 5: Whole-Site Visual QA Diff

After assembly, do NOT declare the clone complete. QA every built page, plus navigation and auth.

**Per page** (repeat for each page in `BUILD_PLAN.md`):
1. Open the original page and your clone at the same viewport (screenshots or side-by-side).
2. Compare section by section, top to bottom, at desktop (1440px), then again at mobile (390px).
3. For each discrepancy: check the spec file — if the spec was wrong, re-extract and update it, then fix the component; if the spec was right but the build diverged, fix the component to match.
4. Test that page's interactive behaviors: scroll, click every button/tab, hover interactive elements; verify smooth scroll, header transitions, tab switching, animations.

**Site-level:**
5. **Navigation** — click through the header and footer on each page; confirm every cloned-page link lands on the right route and stubs behave as intended. Confirm the active-nav state highlights correctly per page.
6. **Auth flow** (if built) — visit a protected route logged-out (should redirect to login); **UI-only:** sign in with the demo credentials; **full-app:** actually sign up a new account, sign in, confirm the session persists and the header updates, then sign out. Confirm protected data is only visible when authenticated.
7. **Data flow** (full-app) — exercise the real backend: create/edit/delete through the UI and confirm it persists in Convex (reload the page; check the Convex dashboard/data). Confirm per-user access holds (one demo user can't see another's private rows).
8. **Cross-page consistency** — the shared header/footer must look and behave identically on every page; fonts, colors, and spacing tokens must be consistent site-wide.

Only after this whole-site QA pass is the clone complete.

### Local run — how the finished app starts

Document this in the completion report and a short `README` note. Full-app needs both processes running:
```bash
npx convex dev     # terminal 1 — Convex backend (functions + data), local dev deployment
npm run dev        # terminal 2 — Next.js frontend at http://localhost:3000
```
UI-only needs just `npm run dev`. First-time full-app setup requires the one-time `npx convex dev` login/provision and any provider keys the user supplied (OAuth/email) in `.env.local`.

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
- **Don't build credential capture or a login that submits to the reference site / a third party.** Full-app auth is REAL but points at the user's OWN Convex deployment (their accounts, their data). UI-only auth is a local demo session. Neither ever posts to the reference or a collector, and neither logs credentials. If a request pushes toward phishing/impersonation, refuse that part.
- **Don't skip the mode question.** Always establish UI-only vs full-app in Phase 0.0 before building — it decides whether the Convex backend and real auth get built at all.
- **Don't substitute the backend/auth stack.** Full-app is always Convex + Convex Auth. Don't reach for Supabase/Firebase/Prisma/NextAuth/a custom Express API because it feels familiar.
- **Don't ship the inferred schema without confirming it.** The data model is a guess from the UI + PRD — present `DATA_MODEL.md` and get the user's OK before building functions on it.
- **Don't leave live pages on mock data in full-app mode** (or wire mock pages to Convex in UI-only mode). Match the data source to the mode.
- **Don't ignore the PRD.** When one is provided, swap in the user's copy/brand/features — don't ship the reference's marketing copy as if it were the user's product.
- **Don't hardcode colors/fonts that bypass the tokens.** Rebrand and remix depend on everything referencing CSS variables. A component with a raw hex will leak the old brand through a rebrand and break a remix. Route every color/font through the token layer.
- **Don't do the rebrand/remix transform per-component.** It's a one-time token operation in Phase 2 foundation. Rewriting identity component-by-component guarantees drift and inconsistency.
- **Don't ship a remix as two design systems glued together.** Reconcile the references' DNAs into ONE unified token set first; resolve rhythm/scale conflicts deliberately. A Frankenstein of A's header and B's body with mismatched spacing is a failure, not a fusion.
- **Don't start a remix with one reference.** Remix needs ≥2 URLs — ask for the second (and the fusion strategy) before building.
- **Don't fully build every instance of a templated collection.** Clone the template + an agreed sample count; note the sampling in the completion report.

## Completion

When done, report:
- **Build mode** — UI-only or full application — and a one-line summary of the PRD/product if one was given
- **Design mode** — clone / rebrand / remix. For rebrand: the brand tokens applied (palette, fonts, logo) and anything derived/inferred. For remix: the references fused, the fusion strategy (structure vs. style source), and where `DESIGN_SYSTEM.md` records the resolved decisions
- **Pages built** — the list from `BUILD_PLAN.md`, each with its route and cloned / designed-new / stub status; note any planned pages skipped and why
- Total sections and components created (and how many were reused across pages)
- Shared chrome status (header/footer/nav) and how many pages consume it
- **Backend (full-app)** — Convex tables in the schema, the key functions written, and the confirmed data model (or "none — UI-only")
- **Auth** — none / UI-only demo (with demo credentials) / real Convex Auth (which providers, which routes protected)
- Navigation: links wired vs. stubbed
- Total spec files written (should match components)
- Total assets downloaded (images, videos, SVGs, fonts)
- Build status (`npm run build`), and for full-app whether `npx convex dev` is clean
- Whole-site visual QA results (any remaining discrepancies, per page); auth + data-flow results for full-app
- **How to run it locally** — the exact commands (`npx convex dev` + `npm run dev` for full-app, `npm run dev` for UI-only) and any keys the user still needs to add (OAuth/email) to `.env.local`
- **Known gaps / assumptions** — inferred data-model assumptions, stubbed OAuth, sampled collections, anything the PRD left unspecified
- Any known gaps or limitations (e.g. server-side features that can't be cloned, collections sampled rather than fully built)
