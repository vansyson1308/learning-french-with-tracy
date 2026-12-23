# Google Play pictures

- `phone/vi`, `phone/en`: 1080 x 2400, eight each, taken by the Device acceptance suite on the Android 14 emulator, not on a phone. Made with `python3 -I scripts/store-pictures.py <unpacked device-report-api34-core>`. Source run: **51230480746** (pull request 79, 33933f56, 2026-12-23). Apart from the list of courses, all of them show the Spanish course, the one the suite walks through; the English set shows Vietnamese course text, as the app does.
- `feature-vi.png`, `feature-en.png`: 1024 x 500, `node scripts/store-feature.mjs`. No app name in them: the name waits for the owner (D-3).

The text of the listing is `release/PLAY_STORE_LISTING_V1.md`.
