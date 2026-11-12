# STATIONARY.LABEL delivery

STATIONARY.LABEL is static files, served as they sit in the tree.

- **Repository:** https://github.com/LikeDotAudio/APK.softapp.STATIONARY.LABEL (private). It is
  a submodule of the APK.audio monorepo at `PODS/POD.THIN/Softapps/STATIONARY/STATIONARY.LABEL`.
- **Build:** none.
- **Images:** `PODS/POD.THIN/WEB.Frontend-Assets/Docker/Dockerfile` copies the whole
  `PODS/POD.THIN/Softapps` tree to `/srv/www/Softapps`. The Storage-Portal (:8080) proxies
  `/APK:Softapps/` to it.
- **Where it lands:** `/APK:Softapps/STATIONARY/STATIONARY.LABEL/index.html`. It has no
  container, port, volume or config of its own.
- **After an edit:** run `up-stack.sh WEB.Frontend-Assets`. Then commit here and bump the
  submodule pointer in APK.audio.
- **Tested:** `node --test` in this folder (15 cases). Driven in headless Chrome on 2026-11-07:
  - placed a box with a double-click, centred on the click;
  - dragged it +10/+20 mm, which landed exactly;
  - dragged its se handle past the label's edge, which stopped at 101.6 mm;
  - ran Fit text to box and rotated a box to 90°;
  - printed the portrait label to PDF, which came out as one 288 × 432 pt (4 × 6 in) page.
- **Vendor:** `vendor/apk-softapp` and `vendor/apk-contracts` are copied from STATIONARY.Grid's
  vendored copies of 2026-11-07.

## Delivered 2026-11-11 – 2026-11-12

From this repository's own commits (the commit message is the record):

- ROAD-3631: LABEL draws a box's selection and handles over the stock, so none is cut at the edge (`97e681f`)
- ROAD-3630: LABEL marks a text box whose text does not fit, on screen only (`51c6a80`)
- ROAD-3632: LABEL places Code 128 barcodes, images, lines and boxes, not only text (`7f09fe7`)
- ROAD-3633: smoke ✅ 3/3 — LABEL is live on apk.audio (`44f7519`)
- vendor: apk-contracts web bundle refreshed from contracts/generated/web (report.ts: LogLine + ProblemRecord, System/Problems family) (`9f7357e`)
- ROAD-3678: LABEL places QR codes — byte mode (UTF-8), levels L/M/Q/H, versions 1–40, drawn as SVG modules in mm (`0398fc6`)
- vendor/apk-softapp: re-vendored — every problem card is reported through the SDK (ROAD-3695 step 2) (`9519402`)
- vendor: apk-contracts web bundle refreshed from contracts/generated/web (five report codes, ROAD-3695; unit-gate, ROAD-3684) (`e05e661`)
- re-vendor apk-contracts web bundle: contracts 2.4.0 retires APK.audio/Tests/{suite} (ROAD-3729) (`15e9eb4`)
