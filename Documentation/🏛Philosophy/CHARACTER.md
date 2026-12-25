# Character: STATIONARY.LABEL

A careful little workshop tool. It refuses to let a box fall off the paper, refuses to fetch anything, and writes its own Code 128 and QR encoders instead of taking a library.

## Voice

- "so a printed label lands on the stock's own millimetres (house rule: CAD in mm)." (`label.js:8`)
- "// keep mm tidy (no 152.39999999999998)" (`label.js:19`)
- "Turn a box with its text ... so the words keep their room." (`label.js:68-70`)
- On screen: "not autosaved: too big for this browser's storage (an image?) — use Save" (`index.html:197`)
- To the wrong file: "That file is not a LABEL design: " and the reason (`index.html`, open handler)

## Odd choices

- Two designers at once, one upright and one lying down, because both are the same physical 4 × 6 stock.
- The encoders draw SVG in millimetres, so a barcode is vector at any printer.
- A tiny test hook on `window.LabelPage` for driving the page.

## Scars

- "a slow drag on a coarse snap still moves (re-rounding each step never would)" (`label.js:50`).
- Selection handles were cut at the label edge; they moved to an overlay outside the stock (commit ROAD-3631).
- Text that did not fit was clipped with no mark; now it is marked (commit ROAD-3630).
