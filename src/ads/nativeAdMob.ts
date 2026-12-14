import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPosition,
  BannerAdSize,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { adMobManager } from './AdMobManager';

/** Connects the game's ad manager to the real Google AdMob SDK (Android app only). */
export async function initNativeAdMob(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  const cfg = adMobManager.getConfig();

  try {
    // Consent form (required by Google for users in the EEA / UK)
    const info = await AdMob.requestConsentInfo();
    if (
      info.isConsentFormAvailable &&
      info.status === AdmobConsentStatus.REQUIRED
    ) {
      await AdMob.showConsentForm();
    }
  } catch (e) {
    console.warn('AdMob consent step skipped', e);
  }

  try {
    await AdMob.initialize({ initializeForTesting: cfg.testMode });
  } catch (e) {
    console.warn('AdMob initialize failed', e);
    return;
  }

  adMobManager.setNativeAdapter({
    name: 'capacitor-admob',

    showBanner: async (adUnitId, position) => {
      await AdMob.showBanner({
        adId: adUnitId,
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position:
          position === 'top'
            ? BannerAdPosition.TOP_CENTER
            : BannerAdPosition.BOTTOM_CENTER,
        isTesting: adMobManager.getConfig().testMode,
      });
    },

    hideBanner: async () => {
      await AdMob.removeBanner();
    },

    showInterstitial: async (adUnitId) => {
      await AdMob.prepareInterstitial({
        adId: adUnitId,
        isTesting: adMobManager.getConfig().testMode,
      });
      await AdMob.showInterstitial();
    },

    showRewarded: async (adUnitId) => {
      let rewarded = false;
      const handle = await AdMob.addListener(
        RewardAdPluginEvents.Rewarded,
        () => {
          rewarded = true;
        }
      );
      try {
        await AdMob.prepareRewardVideoAd({
          adId: adUnitId,
          isTesting: adMobManager.getConfig().testMode,
        });
        await AdMob.showRewardVideoAd();
      } catch (e) {
        console.warn('Rewarded ad failed', e);
      } finally {
        await handle.remove();
      }
      return rewarded;
    },
  });

  // Show the first banner
  if (adMobManager.isBannerActive()) {
    try {
      await AdMob.showBanner({
        adId: adMobManager.getActiveAdUnitId('banner'),
        adSize: BannerAdSize.ADAPTIVE_BANNER,
        position:
          cfg.banner.position === 'top'
            ? BannerAdPosition.TOP_CENTER
            : BannerAdPosition.BOTTOM_CENTER,
        isTesting: cfg.testMode,
      });
    } catch (e) {
      console.warn('Banner failed', e);
    }
  }
}
