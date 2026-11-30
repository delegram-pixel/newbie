# Cookie preferences

A small fixed panel is aligned to the right inside the site gutter, 1em from the bottom at z-index 40. It uses 12px type, #211e1c fill, 1px #32302e border and 10px corners. The bar reads “This website uses cookies.” with a cookie-policy link, “Manage” and “Accept all”. Manage reveals a form up to 36em wide listing necessary and analytics cookies, a checkbox, and “Save preferences”. Its toggle changes to “Close” while expanded.

Initialization reads the cookie_consent cookie. When analytics has no Boolean choice yet, its checkbox defaults to false and the bar opens. Accept all stores true and closes the panel. Save preferences stores the chosen value and closes. The original cookie uses path=/, SameSite=Lax, and a ten-year maximum age. Escape hides the bar. The saved outer markup uses Alpine show/toggle directives. Offline UI testing should cover both first visit and returning visit.

Source evidence comes from the saved HTML section[role=dialog][x-data]. The values below describe the saved reference.
