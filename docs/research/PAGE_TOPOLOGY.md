# Homepage composition

The public homepage has eight body blocks in seven templates. The model in script#app-json holds their content in document order. The DOM assigns section-1 through section-8. The expanded menu, cookie choices and newsletter layer are independent of this flow.

| Order | Section | Structure and interaction | Specification |
| --- | --- | --- | --- |
| Shared | Fixed header and menu | Wordmark, quick links, menu, optional film | [Header](components/site-header.spec.md), [menu](components/site-menu.spec.md), [cursor and film](components/cursor-film.spec.md) |
| 1 | Hero | Heading, introduction and CTAs, accreditation, responsive image with three manually paginated bulletins | [Hero](components/home-hero.spec.md) |
| 2 | Partner logos | Three to five linked organizations depending on width | [Logos](components/partner-logos.spec.md) |
| 3 | Our impact | Two or three stats, followed by See our work | [Statistics](components/impact-stats.spec.md) |
| 4 | Work that’s making a difference | Three case studies with a sticky layout or horizontal track | [Work](components/work-showcase.spec.md) |
| 5 | Impact Optimiser | Compact signpost with side image and Book now CTA | [Signposts](components/signpost.spec.md) |
| 6 | Nurture Programme | Three manually selected quotes with author details and desktop image | [Testimonials](components/testimonials.spec.md) |
| 7 | Are we a match? | Background photograph with gradient and two contact CTAs | [Signposts](components/signpost.spec.md) |
| 8 | From the Journal | Three linked article rows | [Journal](components/journal.spec.md) |
| Shared | Footer | Credentials, newsletter invitation, links and footnotes | [Footer](components/site-footer.spec.md) |
| Overlay | Newsletter and cookies | Independent bottom panels | [Newsletter](components/newsletter.spec.md), [consent](components/cookie-consent.spec.md) |

## Sizing and layers

The reference stylesheet declares #211e1c for both warm-black surfaces, #f2efed for its principal light surface, #a7a7a7 for default body text, and #b3b0ae for muted labels. Body text uses PP Neue Montreal at 16px/1.6, with PP Eiko for the italic emphasis. The visual section headings use the .h0, .h1, .h2 and .h3 classes independently of semantic heading levels.

| Reference width | Horizontal gutter | Content maximum | Section spacer unit | .h0 / .h1 / .h2 / .h3 |
| --- | --- | --- | --- | --- |
| 390px | 20px | 1600px | 40px | 28 / 24 / 20 / 16px |
| 768px | 60px | 1600px | 60px | 34 / 32 / 28 / 20px |
| 1440px | 110px | 1600px | 120px | 40 / 40 / 36 / 26px |

These are base class declarations. More specific utility classes in an individual template can override typography. Menu, header, overlay and cursor use z-indices 20, 30, 40 and 50 respectively. At widths of 1820px and up, the gutter becomes calc(50vw − 800px). [Behavior details](BEHAVIORS.md)
