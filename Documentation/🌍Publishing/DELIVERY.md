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
