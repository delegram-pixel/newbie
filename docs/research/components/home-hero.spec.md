# Hero and bulletin board

The hero fills at least 100svh on the warm-white surface. At 390px and 768px its content and bulletin board form a vertical flex layout. Text uses 120px top and 50px bottom padding on these widths. At 1024px it switches to two equal grid columns; at 1440px the five rows are 100px, 1fr, auto, 1fr, 100px. The hero heading has an 11em maximum width and body copy 26em. Desktop uses the office photo and mobile the woodland photo. A separate B Corp image anchors the credits.

The heading positions a second word layer from measured line locations, recalculating on font readiness and resize. Words move up from 100% and fade in over 1s at 75ms intervals with cubic-bezier(.16,1,.3,1). After the words settle an inline SVG circle draws around “better” over 1.25s. The hero’s other marked elements use the common entrance with a 900ms initial delay.

Previous and next buttons change the index modulo three. The bullets indicate the active item. Active cards accept pointer input at translateY(0), while surrounding cards translate by their height plus 10px and scale to 90%. The next card has 60% opacity on desktop. Cards use 15px padding and a 300ms transition. The square thumbnail is 70px below 768px and 80px above it. Descriptions are visible from 768px.

Source evidence comes from bundle module 8088, heading module 7620 and #section-1. The values below describe the saved reference.

## Copy in the model

- We help charities make our world a (better) place
- We’re a B Corp™ Certified digital agency that creates brands, websites and fundraising campaigns to make charities resonate with funders and those they help.
- About us
- Book a Call
- Webinar: 17 November
- Telling your charity's story, and making sure it gets heard
- A free webinar for charities on building a brand story worth telling, then getting it found by the people who matter.
- Journal
- Llamau’s digital transformation
- How a Welsh homelessness charity moved off a restrictive site to one it can manage itself, with a faster donor journey and content built around its audience.
- Tools
- Can AI recommend your charity?
- Download our AI Scorecard to assess whether your charity's website is AI-ready. The results will help you identify where to optimise for AI-ready content.

## Assets in the snapshot

- `home.png` → `b30af088a74de93010623d3a0920c4c7.webp`
- `bcorp-certified.svg` → `bcorp-certified.svg`
- `home-mob.png` → `3d84054ac81ed0356274e4997faae6b7.webp`
- `pippa_-1091.jpg` → `37a01e95a52e22c42071fee52efbb684.webp`
- `sara-bass.png` → `37a01e95a52e22c42071fee52efbb684(1).webp`
- `ai-scorecard.png` → `37a01e95a52e22c42071fee52efbb684(2).webp`

## Destinations

- `https://www.bcorporation.net/en-us/find-a-b-corp/company/few-and-far-ltd/`
- `/about`
- `https://fewandfar.co.uk/discovery-call`
- `https://www.eventbrite.com/e/2002540651997?aff=oddtdtcreator`
- `/journal/from-restrictive-platform-to-real-results-llamaus-digital-transformation`
- `/charity-hub/ai-scorecard`
