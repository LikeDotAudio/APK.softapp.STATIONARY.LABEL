# Development ideas: STATIONARY.LABEL

Visible in the code and history. Not a plan; roadmap items live only in the monorepo's root `roadmap.htm`. The history cites ROAD-3630 (overflow mark), ROAD-3631 (handles over the stock), ROAD-3632 (barcodes, images, lines, boxes), ROAD-3633 (live on apk.audio) and ROAD-3678 (QR codes), all delivered.

- **A label is a small drawing in mm.** Six box kinds share one move, size and clamp model, so a new kind only adds its own fields and renderer.
- **Own encoders.** Code 128 and QR are written in the module: no dependency, offline, vector output, and tests that read the codes back.
- **Files over servers.** `.label.json` carries images as data URIs, so one file is the whole design; `version: 1` leaves room for the format to change.
- **Honest screen.** Marks that matter to the user (does not fit, not saved) are shown on screen and kept off the paper.
