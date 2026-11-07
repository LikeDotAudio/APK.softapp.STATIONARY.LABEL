# STATIONARY.LABEL architecture

## Using it

The folder's `display.json` declares the tile: id `Stationary_LABEL`, *LABEL*, 🏷️, group
Utilities, subGroup Stationery, `kind: "web"`, `class: "artifact"`,
`app: APK:Softapps/STATIONARY/STATIONARY.LABEL/index.html`. WEB.OsApi's `project_apps()` reads it
(`read_app_manifest`/`place_app`). Like Grid Paper it has no `stage` (it is not a pipeline step)
and no `topic` (it is off the bus).

Open `/APK:Softapps/STATIONARY/STATIONARY.LABEL/index.html` on web-static or on the Storage-Portal
at :8080, or open `index.html` from a checkout.

- **Place:** double-click a label (the box centres on the click) or press **+ Text**.
- **Move:** drag the box. Arrow keys nudge by the snap; Shift nudges ×10.
- **Size:** drag any of the eight handles. Set the text height in the panel, or press *Fit
  text to box*.
- **Edit:** the Text box panel holds the text, X/Y/W/H in mm, font, rotation, bold, italic,
  horizontal and vertical alignment and border.
- **Box actions:** Duplicate (Ctrl+D), Copy to the other label, Delete (Del).
- **Print:** each designer's **Print** prints that label at its own page size.

## Parts

| Part | File | What it holds |
| :-- | :-- | :-- |
| Manifest | `display.json` | The launcher tile. |
| Geometry | `label.js` | `STOCKS` (4 × 6 in both ways, mm), `snap`, `clampBox`, `moveBox`, `resizeBox` (n s e w and corners), `rotateBox`, `fitZoom`, `pxToMm`, `mmToPt`, `newText`, `emptyDesign`, `parseDesign`, `pageRule`. Classic script (`window.LabelGeom`) in the page, CommonJS under Node. |
| Page | `index.html` | Top bar (snap, zoom, Fit, 5 mm guide, New/Open/Save), the two designers built from `STOCKS`, the Text box panel, pointer and key handling, print. |
| Chrome colours | `index.html` `:root` | `--desk`, `--bar-*` read the house palette with literal fallbacks. The labels are paper and ink and never themed. |
| Tests | `test/label.test.js` | `node --test`: stocks, snap, move/resize/clamp/rotate, fit zoom, design parsing, page rule, manifest, palette. |

## Data flow

1. **Load.** The design comes from `localStorage['apk.label.design.v1']` through `parseDesign`,
   or starts empty. **Fit** sets the zoom.
2. **Draw.** Each stock is a `<div>` of its real mm size, scaled by `transform: scale(zoom)`.
   Each text box is a positioned div in mm, with its text in an inner block rotated about the
   centre.
3. **Edit.** Pointer travel is converted to mm at the zoom (`pxToMm`). During a drag only the
   moving box is restyled. On release the design is saved and redrawn.
4. **Print.** `printStock` writes `pageRule(stock)` into `<style id="pageRule">`, tags
   `body.print-<stock>`, and calls `window.print()`.
5. **Save / Open.** Save downloads the design as `label.label.json`. Open reads one back through
   `parseDesign`, which drops unknown fields and clamps every box.
