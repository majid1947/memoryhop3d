// =====================================================================
// YAHAN APNI ASLI ADMOB IDs LAGAO  (AdMob console -> Apps -> Ad units)
// =====================================================================
// Jab tak USE_TEST_ADS = true hai, Google ki test ads chalengi
// (safe, koi paise nahi, aur account ban nahi hota).
// Play Store par bhejne se pehle:
//   1. neeche asli IDs likho
//   2. USE_TEST_ADS = false karo
//   3. android/app/src/main/res/values/strings.xml mein admob_app_id bhi badlo
// Apne hi asli ads par khud click mat karna, AdMob account ban ho sakta hai.
export const USE_TEST_ADS = true;

export const REAL_ADMOB_IDS = {
  banner: 'ca-app-pub-XXXXXXXXXXXXXXXX/1111111111',
  interstitial: 'ca-app-pub-XXXXXXXXXXXXXXXX/2222222222',
  rewarded: 'ca-app-pub-XXXXXXXXXXXXXXXX/3333333333',
} as const;
