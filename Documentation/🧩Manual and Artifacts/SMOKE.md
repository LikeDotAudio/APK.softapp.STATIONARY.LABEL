# Smoke test — STATIONARY.LABEL

Is `STATIONARY.LABEL` deployed? Written by `.apk.scripts/smoke.py` from the module's own shape; what each check means is in that script's header.

← [Wiki home](../README.md)

**❌ FAIL** — 2/3 checks, since 2026-11-12 00:16 EST

| Check | Target | Result | Detail |
|---|---|---|---|
| pushed | [APK.softapp.STATIONARY.LABEL](https://github.com/LikeDotAudio/APK.softapp.STATIONARY.LABEL.git) | ❌ | 1 commit(s) not pushed |
| web | [index.html](https://apk.audio/APK%3ASoftapps/STATIONARY/STATIONARY.LABEL/index.html) | ✅ | HTTP 200 |
| app | `OS/LABEL` → `PODS/POD.THIN/Softapps/STATIONARY/STATIONARY.LABEL/index.html` | ✅ | present |

Re-run: `python3 .apk.scripts/smoke.py PODS/POD.THIN/Softapps/STATIONARY/STATIONARY.LABEL`

<!-- smoke:sig 55bf9123af97 since 2026-11-12 00:16 EST -->
