<div align="center">
  <img src="assets/cover.webp" width="320" alt="Memory Hop 3D" />

  # Memory Hop 3D

  A 3D memory game: watch the sequence of glowing music tiles, then hop through them in the same order.
</div>

## Tech

React, Vite, TypeScript, three.js, Tailwind CSS

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Run the app:
   `npm run dev`
3. Open http://localhost:3000

## Build

`npm run build` creates a production build in `dist/`.

## Ads

Ad unit IDs in `src/ads/AdMobManager.ts` are Google test/placeholder IDs. Put your real AdMob IDs in a local `.env.local` file and never commit them.

## Android app (APK / Play Store)

- Ads: edit `src/ads/realAdIds.ts` (real AdMob IDs + `USE_TEST_ADS`) and `android/app/src/main/res/values/strings.xml` (`admob_app_id`).
- Test APK: GitHub Actions -> "Build Android APK (test)" -> download the artifact.
- Play Store build (.aab + signed .apk): add the 3 signing secrets, then run "Build Play Store release".
