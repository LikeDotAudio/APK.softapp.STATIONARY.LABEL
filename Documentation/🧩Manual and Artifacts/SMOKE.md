# Smoke test — STATIONARY.LABEL

Is `STATIONARY.LABEL` deployed? Written by `.apk.scripts/smoke.py` from the module's own shape; what each check means is in that script's header.

← [Wiki home](../README.md)

**✅ PASS** — 3/3 checks, since 2026-11-11 18:54 EST

| Check | Target | Result | Detail |
|---|---|---|---|
| pushed | [APK.softapp.STATIONARY.LABEL](https://github.com/LikeDotAudio/APK.softapp.STATIONARY.LABEL.git) | ✅ | HEAD is on origin |
| web | [index.html](https://apk.audio/APK%3ASoftapps/STATIONARY/STATIONARY.LABEL/index.html) | ✅ | HTTP 200 |
| app | `OS/LABEL` → `PODS/POD.THIN/Softapps/STATIONARY/STATIONARY.LABEL/index.html` | ✅ | present |

Re-run: `python3 .apk.scripts/smoke.py PODS/POD.THIN/Softapps/STATIONARY/STATIONARY.LABEL`

<!-- smoke:sig 0e7e9c7e032f since 2026-11-11 18:54 EST -->
