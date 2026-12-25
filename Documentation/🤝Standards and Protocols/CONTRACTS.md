# Contracts: STATIONARY.LABEL

## Launcher manifest (`display.json`)

`id` `Stationary_LABEL`, `name` `LABEL`, `group` `Utilities`, `subGroup` `Stationery`, `kind` `web`, `class` `artifact`, `app` `APK:Softapps/STATIONARY/STATIONARY.LABEL/index.html`, `autostart` `false`. No `topic`.

## Softapp SDK `describe()` (`index.html:833`)

Inputs: typed text and code data; an image file; a saved `.label.json`. Outputs: print / PDF of one label; `.label.json` download. Controls: add, move, size, panel fields, snap, zoom, guide, New / Open / Save, Print. Problems: `unsupported_browser`, `script_error`.

## Design file `.label.json`

```json
{ "app": "STATIONARY.LABEL", "version": 1, "snap": 1,
  "sheets": { "portrait": [ ], "landscape": [ ] } }
```

Common box fields: `id`, `kind`, `x`, `y`, `w`, `h` (mm), `rotate` (0, 90, 180, 270).

| `kind` | Own fields (default, limit) |
|---|---|
| `text` | `text`, `size` mm (6; 0.5-150), `font` `sans|serif|mono`, `bold`, `italic`, `align`, `valign`, `border` |
| `line` | `stroke` mm (0.5; 0.1-20); rotate 0 |
| `rect` | `stroke` (0.5; 0-20), `fill`, `radius` (0; 0-50); rotate 0 |
| `image` | `src` (must be a `data:image/...` URI), `fit` `contain|cover|fill` |
| `code128` | `text`, `human`, `size` (3; 0.5-50) |
| `qr` | `text`, `ec` `L|M|Q|H` (M); rotate 0 |

`parseDesign` (`label.js:506`) requires `sheets`, drops unknown fields and unknown kinds, drops an image without a data URI, and clamps every box onto its label. A `snap` that is not 0, 0.5, 1, 2.5 or 5 becomes 1.

## Browser storage

`localStorage['apk.label.design.v1']`: the same JSON (`index.html:275`, `:287-295`). A write failure shows the "not autosaved" warning.

## Module `label.js` (`window.LabelGeom`, CommonJS under Node) — export list at `label.js:524`

- Constants: `STOCKS` (101.6 × 152.4 and 152.4 × 101.6 mm), `SNAPS`, `MIN_W`, `MIN_H`, `PX_PER_MM`, `ROTATIONS`, `FONTS`, `ALIGNS`, `VALIGNS`, `FITS`, `KINDS`.
- Geometry: `snap`, `clampBox`, `moveBox`, `resizeBox(start, handle, dx, dy, step, stock)`, `rotateBox`, `fitZoom`, `pxToMm`, `mmToPt`.
- Boxes and files: `newText`, `newBox`, `emptyDesign`, `parseDesign`, `pageRule(stockId)`.
- Code 128: `C128`, `C128_QUIET` (10 modules), `code128Values`, `code128Bars`, `code128Svg(text, wMm, hMm, opts)`.
- QR: `QR_EC`, `QR_QUIET` (4 modules), `qrDataCodewords`, `qrFormatBits`, `qrVersionBits`, `qrMatrix(text, ec, mask)`, `qrSvg`.

## Page object

`window.LabelPage = { design, addText, addBox, printStock }` (`index.html:830`).

## Print contract

`pageRule` writes `@page { size: <w>mm <h>mm; margin: 0; }` for the printed label; only that label shows, without guide, selection or handles (`index.html:767-776`).

## External standards

ISO/IEC 15417 (Code 128) and ISO/IEC 18004 (QR; byte mode, versions 1-40, levels L/M/Q/H, mask by penalty). `test/label.test.js` scans the output back with zxing-cpp and OpenCV.

## Commands and shared files

`node --test` (27 cases). `vendor/apk-contracts`, `vendor/apk-softapp` are generated copies. `/FrontEnd/shared/apk-palette.css` styles the screen chrome.
