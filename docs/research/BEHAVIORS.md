# Motion and interaction evidence

The saved DOM, app.css, app.js and lenis.js are the sources for the values below. The component specifications name the relevant bundle modules and selectors. These are source-derived values. A live visual comparison at 390, 768 and 1440px remains a separate test.

| Interaction | Trigger and behavior in source |
| --- | --- |
| Initial reveal | On window load, module 307 sets introIsEntered and isBlocksVisible. The CSS entrance starts with opacity 0 and 10px blur. Its visible class reaches opacity 1 and clears blur over 2s with cubic-bezier(.16,1,.3,1). |
| Scroll smoothing | The page creates Lenis with duration 1.35 and enables autoRaf, autoToggle, anchors, allowNestedScroll, naiveDimensions and stopInertiaOnNavigate. Native horizontal lists coexist with this page scroll. |
| Viewport entrance | Module 837 registers a one-shot IntersectionObserver with bottom root margin −200px. A positive intersection releases the observer and sets visible. Module 2764 normally waits 200ms, fades marked children from opacity 0 to 1, and moves them from translateY(−.5em) to zero over 1.25s with .3s stagger. Some components override the initial delay. |
| Heading lettering | Module 7620 positions visible word spans using an in-flow measuring copy, recalculating on resize, window load and document.fonts.ready. Each word rises from 100% and fades in over 1s with .075s stagger. Parenthesized emphasis adds a drawn SVG outline with a 1.25s stroke animation. |
| Scroll-linked opacity | Module 2764 clamps viewport-relative progress to [0,1] and interpolates toward a section’s opacity target each frame at .05. Hover changes the target to 1. Visibility is continuous and independent of the one-time entrance. |
| Header | Crossing 50px exchanges the wordmark and marque in two 400ms opacity steps. Desktop quick links hide for overlay mode. At page top, the hero’s observer changes logo color. |
| Menu | A click slides the panel in from the right, and shifts content left. Both use 1.25s cubic-bezier(.76,0,.24,1). The desktop menu reveals service descriptions on hover. |
| Hero | Two buttons cycle three bulletins. These cards change once per click and wrap across both ends. |
| Work | Sticky vertical sections with scroll-linked overlays at desktop/tablet widths. Native horizontal swipe cards below 768px. |
| Testimonials | A button cycles Elect Her, Solving Kids’ Cancer UK and Lennox Children’s Cancer Fund. Each switch uses an exit fade and overlapped entry fades/translations. |
| Newsletter | Clicking the footer signup link opens the bottom drawer, locks page scroll and focuses the email field. Closing restores the opener’s focus and clears the email. |
| Consent | Manage reveals the analytics checkbox. Accept all and Save preferences persist the selected value. Escape dismisses. |
| Menu film | The smiley opens the intro, film, progress indicators and outro. Its local media file is missing. |
| CTA and cursor | The pill inverts its fill/text on hover in .5s. Arrow CTAs animate their SVG strokes with Anime.js. The desktop cursor follows the pointer and can orbit CTA controls. |
| Journal | Hovering an article de-emphasizes its siblings. Each row links to a detail page. |

## Asset recovery

The supplied DOM stores the image variants visible in the browser when the user saved it. Header menu photographs and alternate testimonial photographs exist as original URLs in model.header.menu_ctas and model.blocks[5].items. The local companion folder lacks these seven images. Their source filenames appear in the relevant component specifications. Reopen the menu, cycle each testimonial, and save the loaded files from the browser Network panel, or capture the model’s asset URLs on a networked machine.

The original CSS requests /static/fonts/PPEiko-Regular.woff2, /static/fonts/PPEiko-RegularItalic.woff2, /static/fonts/PPNeueMontreal-Book.woff2 and /static/fonts/PPNeueMontreal-Medium.woff2. It also names WOFF fallbacks for the Eiko faces. The saved folder contains no fonts. The type family files determine word wrapping and the coordinates of the animated text. Provide the licensed fonts or choose the final brand fonts and repeat the breakpoint comparison with those files loaded.

The film requires /assets/misc/calm.mp4. The stylesheet also references /static/images/impact-2024.svg and /static/images/impact-2024-mobile.svg for other applicable templates. Capturing an inner-page model or complete page export supplies its actual body, content and routes for further discovery. The saved homepage alone does not establish the live site's total page count.
