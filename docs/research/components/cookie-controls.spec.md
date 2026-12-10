# Cookie controls

The saved HTML places `section[role="dialog"][x-data]` outside the main site's app root. Reproduce it as `src/components/layout/CookiePreferences.tsx`, mounted once from the shared layout.

## Layout

The section is fixed to the bottom and spans both horizontal edges. Its classes are `fixed mx-auto px-[--gutter] inset-x-0 text-[12px] p-1em bottom-0 z-overlay`. The supplied CSS sets the overlay z-index to 40 and the horizontal padding to the site's responsive gutter. The panel uses `ml-auto max-w-max-content bg-brand-black border border-[#32302E] rounded-[10px]`. The brand black and brand white resolve in the saved stylesheet to RGB 33, 30, 28 and RGB 242, 239, 237. Secondary text is RGB 167, 167, 167.

Inside the panel, a preferences form appears above the banner. It uses a 36em maximum width, 1em padding, 0.75em vertical padding and a bottom border. The persistent row uses the same padding, aligned flex items and a 1em gap. Its action group has an automatic left margin and a 0.5em gap. The controls have the same markup and classes across viewport sizes. These values and the markup come from the saved HTML and CSS. Browser measurements and screenshots are unavailable in this sandbox.

## Interactions and content

On first visit, the banner reads “This website uses cookies.” The “cookies” link opens the local Cookie Policy in a new tab. Manage reveals the saved explanatory text, necessary-cookie notice, Analytics cookies checkbox and Save preferences action. Its label changes to Close while expanded. Accept all stores an enabled analytics preference, while Save preferences stores the checkbox state. Both dismiss the banner. Escape dismisses it without saving. A link to `#customise-cookies` can reopen the panel after dismissal.

The reference stores a boolean in a first-party cookie for ten years with a site-wide path and SameSite=Lax. The preview uses the separate cookie `preview_cookie_consent`. An enabled preference loads Vercel Web Analytics. Withdrawing permission stops subsequent page views. On first render, wait for access to the document before deciding whether the banner is needed.
