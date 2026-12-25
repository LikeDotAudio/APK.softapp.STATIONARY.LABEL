# STATIONARY.LABEL principles

LABEL lays out a shipping, rack or case label and prints it at true size, without a drawing program.

## The rules it keeps

1. **Both stocks on screen together** (`.designers`; **Fit** uses `fitZoom`, `label.js:82`).
2. **Everything is in millimetres.** The pt figure in the panel is only a readout (`mmToPt`).
3. **A box never leaves its label.** Moves, resizes, rotations, panel edits and loaded files pass through `clampBox`, `moveBox`, `resizeBox` or `rotateBox`. Minimum 3 × 3 mm.
4. **Drags are measured from where they started**, so a slow drag on a coarse snap still moves; the opposite edge of a resize stays put.
5. **Rotation turns the box with its words** (`rotateBox`).
6. **What prints is the one label and nothing else** (`pageRule`, print CSS).
7. **The geometry and the encoders are pure and tested.** `label.js` has no DOM; its barcodes and QR codes are scanned back by real decoders in the tests.
8. **Say when it does not fit, and when it did not save.** A clipped text box is marked on screen only; a failed autosave is named in the bar.
9. **Nothing leaves the browser.** No bus, fetch or server.

## Where it breaks them

- **Only two stock sizes** (`STOCKS`, `label.js:20`).
- **One browser holds the autosave.** Another machine needs the `.label.json` file.
