# Architecture: STATIONARY.LABEL

| Part | File | Holds |
|---|---|---|
| Tile | `display.json` | launcher entry (no `stage`, no `topic`) |
| Geometry and encoders | `label.js` | stocks, snap/move/resize/clamp/rotate, box model, design parsing, page rule, Code 128, QR |
| Page | `index.html` | top bar, two designers built from `STOCKS`, property panel, overlay for selection, pointer and key handling, print, save/open |
| Vendor | `vendor/` | contracts web bundle and softapp SDK |
| Test | `test/label.test.js` | 27 cases |

## Data flow

1. **Load** from `localStorage` through `parseDesign`, or start empty. **Fit** sets the zoom.
2. **Draw.** Each stock is a `div` of its real mm size scaled by `transform: scale(zoom)`; boxes are positioned in mm; barcodes and QR codes are inline SVG. Selection and handles are drawn in an overlay above the stock, so none is cut at the edge.
3. **Edit.** Pointer travel is converted to mm (`pxToMm`). A drag restyles only the moving box; release saves and redraws.
4. **Print.** `printStock` writes `pageRule(stock)` into `<style id="pageRule">`, sets `body.print-<stock>`, calls `window.print()`.
5. **Save / Open.** A JSON download and a parsed upload.

See [DELIVERY](../%F0%9F%8C%8DPublishing/DELIVERY.md) for the image that serves it.
