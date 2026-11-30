# Header and wordmark

The fixed header spans the viewport and uses the site gutter. Its inner flex row is 100px high below 768px, 140px from 768px, and 200px when width is at least 768px and height at least 800px. The maximum content width is 1600px. A home anchor wraps layered SVG wordmark fragments and an accessible image. Quick links follow, then the 70 × 40px menu toggle. The three quick links appear from 768px.

A passive scroll handler turns overlay mode on at `scrollY > 50`. With the menu closed, it fades the two text fragments out and the marque in. Each opacity step takes 400ms with cubic-bezier(.33,1,.68,1). The header text switches between warm black and warm white as the hero crosses an observer with a −100px top margin. Menu open forces the dark logo and moves its “Far” fragment along the x-axis for 1.25s. Desktop open toggles the menu button height to 70px. The header’s pointer layer passes through clicks outside its controls.

Source evidence comes from bundle module 5466 and the saved header element. The values below describe the saved reference.

## Copy in the model

- About us
- Our Work
- Charity Hub

## Destinations

- `/about`
- `/case-studies`
- `/charity-hub`
