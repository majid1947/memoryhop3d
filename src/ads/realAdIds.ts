// =====================================================================
// ASLI ADMOB IDs  (AdMob console -> Apps -> Ad units)
// =====================================================================
// USE_TEST_ADS = false  -> asli ads (Play Store release ke liye)
// USE_TEST_ADS = true   -> Google ki test ads (apne phone par testing ke liye)
//
// IMPORTANT: Apne hi asli ads par khud click mat karna, AdMob account ban
// ho sakta hai. Testing karni ho to pehle neeche true kar lo.
//
// AdMob App ID alag jagah hai: android/app/src/main/res/values/strings.xml
// (admob_app_id) - wahan bhi asli App ID laga di gayi hai.
export const USE_TEST_ADS = false;

export const REAL_ADMOB_APP_ID = 'ca-app-pub-1859987896448977~2107756063';

export const REAL_ADMOB_IDS = {
  banner: 'ca-app-pub-1859987896448977/2180083260',
  interstitial: 'ca-app-pub-1859987896448977/3656816466',
  rewarded: 'ca-app-pub-1859987896448977/4969898135',
} as const;
