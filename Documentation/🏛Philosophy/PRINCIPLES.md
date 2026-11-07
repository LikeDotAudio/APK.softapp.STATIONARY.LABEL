# STATIONARY.LABEL principles

STATIONARY.LABEL is a label maker in the browser. A 4 × 6 in portrait label and a 6 × 4 in
landscape label are designed side by side. Text boxes are placed, moved and sized on each, and
either label is printed alone at true size. It exists so a shipping, rack or case label can be
laid out and printed on a 4 × 6 label printer from the bench, without a drawing program.

## The rules it keeps

1. **Both stocks are on screen together.** The two designers sit side by side (`.designers`,
   `flex-wrap: nowrap`). **Fit** picks the zoom that holds both (`fitZoom` in `label.js`).
2. **Everything is in millimetres.** Box position and size and the text's height are mm
   (`label.js`). A 4 × 6 in label is 101.6 × 152.4 mm (`STOCKS`). The pt figure in the panel is
   only a readout (`mmToPt`).
3. **A box never leaves its label.** Every move, resize, rotation, panel edit and loaded file
   goes through `clampBox` / `moveBox` / `resizeBox` / `rotateBox`. A box is never smaller than
   3 × 3 mm.
4. **Drags are measured from where they started.** `moveBox` and `resizeBox` take the start box
   and the total travel, so a slow drag on a 5 mm snap still moves. The opposite edge of a
   resize stays put.
5. **Rotation turns the box with its words.** Going from upright to sideways swaps width and
   height about the centre (`rotateBox`), so the text keeps its room.
6. **What prints is the one label and nothing else.** `printStock` writes `@page` at that
   label's size with no margin (`pageRule`). The print CSS shows only that label at 1:1, with no
   guide, selection, handles or chrome.
7. **Geometry is a pure, tested module.** `label.js` has no DOM. `node --test` checks it, the
   manifest and the palette wiring.
8. **Declared, not discovered.** `display.json` is the launcher tile. The page uses no bus,
   fetch or server. The design lives in this browser (localStorage, wrapped in try/catch) and
   in `.label.json` files the user saves.

## Where it breaks them

- **Text only.** No barcodes, images, lines or boxes yet.
- **No overflow warning.** Text larger than its box is clipped without a mark. *Fit text to box*
  is the cure, but nothing prompts it.
- **Handles at a label's edge are half hidden.** The stock clips its overflow, so a box flush
  with the edge shows half of its outer handles.
