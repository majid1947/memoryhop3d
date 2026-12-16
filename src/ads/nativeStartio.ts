import { Capacitor, registerPlugin } from '@capacitor/core';
import { adMobManager } from './AdMobManager';
import { adDebug, errText } from './adDebug';
import { USE_TEST_ADS } from './realAdIds';

// Android plugin: android/app/src/main/java/com/majid/memoryhop3d/StartioAdsPlugin.java
interface StartioAdsPlugin {
  initialize(o: { testMode: boolean }): Promise<void>;
  /** Ad load karta hai aur dikhata hai. completed=true jab user ne poora dekha. */
  showAd(o: { kind: 'interstitial' | 'rewarded' }): Promise<{ completed: boolean }>;
  showBanner(o: { position: 'top' | 'bottom' }): Promise<{ height: number }>;
  hideBanner(): Promise<void>;
}

const StartioAds = registerPlugin<StartioAdsPlugin>('StartioAds');

// Native banner web page ke UPAR aata hai, isliye HUD ko batate hain kitni jagah chhodni hai.
function setBannerSpace(position: 'top' | 'bottom', px: number): void {
  const root = document.documentElement.style;
  root.setProperty('--banner-top', position === 'top' ? `${px}px` : '0px');
  root.setProperty('--banner-bottom', position === 'bottom' ? `${px}px` : '0px');
}

/** Game ke ad manager ko Start.io SDK se jodta hai (sirf Android app mein). */
export async function initNativeStartio(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  const cfg = adMobManager.getConfig();

  try {
    await StartioAds.initialize({ testMode: USE_TEST_ADS });
  } catch (e) {
    console.warn('Start.io init failed', e);
    adDebug.log(`Start.io init FAILED: ${errText(e)}`);
    return;
  }
  adDebug.log(`Start.io ready (testMode=${USE_TEST_ADS})`);

  let bannerPosition: 'top' | 'bottom' = cfg.banner.position === 'top' ? 'top' : 'bottom';

  const showBanner = async (position: 'top' | 'bottom'): Promise<void> => {
    bannerPosition = position;
    setBannerSpace(position, 60); // jab tak asli size na aaye
    try {
      const r = await StartioAds.showBanner({ position });
      setBannerSpace(position, Math.ceil(r?.height ?? 50) + 4);
    } catch (e) {
      setBannerSpace(position, 0);
      adDebug.log(`Banner error: ${errText(e)}`);
    }
  };

  adMobManager.setNativeAdapter({
    name: 'startio',

    showBanner: (_unit, position) => showBanner(position === 'top' ? 'top' : 'bottom'),

    hideBanner: async () => {
      await StartioAds.hideBanner();
      setBannerSpace(bannerPosition, 0);
    },

    showInterstitial: async () => {
      try {
        await StartioAds.showAd({ kind: 'interstitial' });
      } catch (e) {
        adDebug.log(`Interstitial error: ${errText(e)}`);
        throw e;
      }
    },

    showRewarded: async () => {
      try {
        const r = await StartioAds.showAd({ kind: 'rewarded' });
        return !!r?.completed;
      } catch (e) {
        adDebug.log(`Rewarded error: ${errText(e)}`);
        adDebug.toast('No ad is available right now. Please try again in a moment.');
        return false;
      }
    },
  });

  if (adMobManager.isBannerActive()) {
    await showBanner(bannerPosition);
  }
}
