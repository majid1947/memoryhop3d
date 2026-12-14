import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { adMobManager } from './AdMobManager';

// Native banner floats ABOVE the web page, so tell the HUD how much room to leave.
let bannerPosition: 'top' | 'bottom' = 'bottom';
function setBannerSpace(position: 'top' | 'bottom', px: number): void {
  const root = document.documentElement.style;
  root.setProperty('--banner-top', position === 'top' ? `${px}px` : '0px');
  root.setProperty('--banner-bottom', position === 'bottom' ? `${px}px` : '0px');
}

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

  try {
    await AdMob.addListener(BannerAdPluginEvents.SizeChanged, (size) => {
      setBannerSpace(bannerPosition, Math.ceil(size.height));
    });
  } catch (e) {
    console.warn('Banner size listener failed', e);
  }

  adMobManager.setNativeAdapter({
    name: 'capacitor-admob',

    showBanner: async (adUnitId, position) => {
      bannerPosition = position === 'top' ? 'top' : 'bottom';
      setBannerSpace(bannerPosition, 60); // safe guess until the real size arrives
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
      setBannerSpace(bannerPosition, 0);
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
      bannerPosition = cfg.banner.position === 'top' ? 'top' : 'bottom';
      setBannerSpace(bannerPosition, 60); // safe guess until the real size arrives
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
