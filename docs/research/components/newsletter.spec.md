# Newsletter drawer

A same-page #newsletter link intercepts the click, stores the triggering control and opens a fixed overlay at z-index 40. A 50%-black backdrop fills the screen. The bottom sheet has a maximum width of 49em with 20px outer horizontal insets, warm-white fill and 15px top corners (30px from 768px). Inner padding is 20px or 40px. It holds a heading, a 32px close button, a labeled email input, and Submit.

Opening animates backdrop opacity from 0 to 1 over 1s. The sheet slides up from translateY(100%) over 1.25s starting .8s before the backdrop finishes. Both use cubic-bezier(.16,1,.3,1). Closing fades/slides for 1s together. The input receives focus on enter. Close clears state and refocuses the opener. The reference submits to /!/newsletter. Success replaces the heading and has a green state (#158642), errors a red state (#f72e2e). The local UI-only form requires a demo response.

Source evidence comes from bundle modules 2386 and 8267. The values below describe the saved reference.
