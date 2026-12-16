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

// =====================================================================
// AD PROVIDER  (ek waqt mein sirf ek network chalta hai)
// 'startio' -> Start.io ads (abhi ke liye)
// 'admob'   -> Google AdMob (Play Store par upload karte waqt yahan 'admob' kar dena)
// 'none'    -> koi ad nahi
// =====================================================================
export type AdProvider = 'startio' | 'admob' | 'none';
export const AD_PROVIDER: AdProvider = 'startio';

// Start.io App ID (Start.io dashboard). Android mein bhi strings.xml (startio_app_id) mein hai.
// Start.io mein alag alag ad unit ID nahi hoti, ek hi App ID sab ads ke liye hai.
export const STARTIO_APP_ID = '211135925';

export const REAL_ADMOB_APP_ID = 'ca-app-pub-1859987896448977~2107756063';

export const REAL_ADMOB_IDS = {
  banner: 'ca-app-pub-1859987896448977/2180083260',
  interstitial: 'ca-app-pub-1859987896448977/3656816466',
  rewarded: 'ca-app-pub-1859987896448977/4969898135',
} as const;
