# Mobile companion: feature specification

- **Zoho:** Mathlings (JE-25) · LG03 · decision record: `docs/architecture/adr-mobile-companion.md`
- **Status:** approved by the Product owner (Tyler Lundeen), 2026-10-31

## Who it is for

- **The child (4-8, often a pre-reader):** plays Wonderlings on the family phone or a tablet, in the
  car or on the couch, with no Wi-Fi.
- **The grown-up:** installs it, sets calm / reduce motion / sound, moves progress between devices,
  plays together using the co-play cards.

## Stories

| # | As a... | I can... | So that... | Screen | Acceptance |
|---|---|---|---|---|---|
| 1 | child | open the app and land on the jungle map with no sign-in | I play straight away | world map | Cold start to map under 3 s on the low-end tablet; no network request |
| 2 | child | play every region's games with my finger | I learn by moving the maths | Stage | Every touch target at least 56 CSS px on a 667x375 phone (LG12) |
| 3 | child | hear the prompt read aloud | I do not need to read | Stage | Narration plays when sound is on; silent when off |
| 4 | child | play with no internet | the car is fine | all | Airplane-mode e2e passes; nothing fails to load |
| 5 | grown-up | open the grown-up area through the parental gate | my child cannot change settings | parental gate | Gate on every grown-up screen and any external link |
| 6 | grown-up | export progress to a file and restore it on another device | my child continues on the tablet | grown-up area | Round trip phone to tablet restores mastery and the collection |
| 7 | grown-up | turn on calm mode and reduce motion | the game suits my child | settings | Same behaviour as the web build |

## Orientation and layout

Landscape only on every device. Phones in landscape are 360-430 CSS px tall, so the stage uses the
full height, hides the status bar and keeps the companion and hint panel out of the play area.

## Out of scope for the first store release

Accounts, cloud sync (pending LG04), push notifications, purchases, ads, analytics SDKs,
a portrait phone layout.
