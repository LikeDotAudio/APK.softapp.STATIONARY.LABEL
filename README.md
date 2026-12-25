# STATIONARY.LABEL

A label maker for `APK.audio`. One page in the browser holds two designers side by side: a
**4 × 6 in portrait** label (101.6 × 152.4 mm) and a **6 × 4 in landscape** label
(152.4 × 101.6 mm). Place text boxes on either, move them, size them by any of eight handles,
and set each box's text height (mm, with its pt equivalent), font, bold/italic, rotation,
alignment and border. **+ Add…** places the other kinds with the same move and size: a
**Code 128** barcode (text under the bars optional; the panel gives its module width), a
**QR code** (any text or URL, UTF-8; error correction L / M / Q / H; the panel gives its version
and module size), a
**line**, a **box** (outline, corner radius, filled) and an **image** from this computer, kept
in the design as a data URI. Text that does not fit its box gets a red corner on screen. Each designer has its own **Print**, which prints that label alone on a
page the label's size with no margin — for a 4 × 6 thermal label printer or a PDF.

Everything is in millimetres, on a 0.5 / 1 / 2.5 / 5 mm snap (or free). The design autosaves in
this browser and **Save** / **Open…** move it as a `.label.json`. The launcher files it from
`display.json` as Utilities → Stationery → *LABEL*.

- `index.html` — the page; `label.js` — the stocks, snap, move/resize/clamp, design parsing and the Code 128 and QR encoders, pure functions. The tests scan both back with zxing-cpp (CAPTURE.Scan's vendored copy) and the QR with OpenCV too.
- Test: `node --test` in this folder (Node 18+, no dependencies).
- Use: double-click a label to place text there (or **+ Text**), drag to move, drag a handle
  to size, arrows nudge (Shift ×10), Del removes, Ctrl+D duplicates, *Fit text to box* sizes
  the text to fill its box.

- [Principles](Documentation/🏛Philosophy/PRINCIPLES.md) — what it keeps, and where it falls short.
- [Architecture](Documentation/🧩Manual and Artifacts/ARCHITECTURE.md) — how it is used, its parts, and its data flow.
- [Delivery](Documentation/🌍Publishing/DELIVERY.md) — which image carries it and where it lands.

Remote: https://github.com/LikeDotAudio/APK.softapp.STATIONARY.LABEL

- [Manual](Documentation/%F0%9F%A7%A9Manual%20and%20Artifacts/MANUAL.md) — operate the page (Simplified Technical English), with screenshot.
- [Contracts](Documentation/%F0%9F%A4%9DStandards%20and%20Protocols/CONTRACTS.md) — every interface the code keeps.
- [Character](Documentation/%F0%9F%8F%9BPhilosophy/CHARACTER.md) — the voice of the code.
- [Ideas](Documentation/%F0%9F%92%A1Notes%20and%20Ideas/DEVELOPMENT-IDEAS.md) — design directions.

<!-- wiki:smoke -->
**Smoke test** — ✅ PASS 3/3 since 2026-11-12 00:40 EST — [results](Documentation/%F0%9F%A7%A9Manual%20and%20Artifacts/SMOKE.md)
<!-- /wiki:smoke -->
