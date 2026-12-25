# Manual: LABEL

This manual uses ASD-STE100 Simplified Technical English.

## Purpose

LABEL designs and prints labels. It shows a 4 × 6 in portrait label and a 6 × 4 in landscape label side by side.
You place text, Code 128 barcodes, QR codes, images, lines and boxes. All sizes are in millimetres.

## Before you start

- Use a current browser.
- Load label stock of 101.6 × 152.4 mm in the printer.

CAUTION: Set the print scale to 100 % and the margins to none. A different setting changes the size.

CAUTION: The browser keeps the design. A large image can be too big for this store. Then use **Save**.

## Start

1. Open the **LABEL** tile in Utilities, Stationery.
2. As an alternative, open `index.html` from a checkout.

## The screen

![The two label designers and the property panel](../%F0%9F%93%B8Shots/designer.png)

The picture shows the real page in headless Chrome with sample boxes. The **?** button opens help.

| Area | Contents |
|---|---|
| Top bar | Snap, Zoom, **Fit**, 5 mm guide, **New**, **Open…**, **Save** |
| Each label | **+ Text**, **+ Add…**, **Print** |
| Right panel | Position, size and the settings of the selected box |

## Make a label

1. Double-click the label where you want text. As an alternative, press **+ Text**.
2. Type the text in the panel.
3. Select a box type in **+ Add…** for a barcode, QR code, line, box or image.
4. Drag a box to move it.
5. Drag one of the eight handles to change its size.
6. Press the arrow keys to move the selected box by the snap. Hold Shift to move 10 times more.
7. Press **Fit text to box** to make the text as large as the box permits.
8. Press **Print** above the label that you want.

## Change boxes

- Press Ctrl+D to duplicate the selected box.
- Press **Copy to other label** to copy the box.
- Press Delete to remove the box.
- Press Escape to clear the selection.

## Save and open

1. Press **Save**. The browser downloads `label.label.json` with both labels.
2. Press **Open…** to load a saved file.

WARNING: **New** clears both labels. The page asks you to confirm.

## Troubleshooting

| Problem | Cause | Action |
|---|---|---|
| The panel says the text does not fit | The text is larger than the box | Press **Fit text to box** |
| The top bar says the design is not saved | The browser store is full or blocked | Press **Save** to keep a file |
| `That file is not a LABEL design` | The file is not a saved design | Open a `.label.json` file |
| A barcode or QR code shows an error | The data has characters or a length that the code cannot hold | Use printable ASCII for Code 128. Shorten QR data |
| The printed size is wrong | The printer scales the page | Set scale 100 % and no margins |
| A scanner cannot read the code | The bars or modules are too small | Make the box wider. Read the module size in the panel |

## Limits

- Two label sizes only.
- Code 128 uses code sets B and C with printable ASCII.
- A box is never smaller than 3 × 3 mm.
- The design is in one browser only, unless you save a file.
