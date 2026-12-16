import { Capacitor } from '@capacitor/core';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';
import { adMobManager } from './AdMobManager';
import { adDebug, errText } from './adDebug';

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
    adDebug.log(`Consent: status=${info.status}, formAvailable=${info.isConsentFormAvailable}`);
    if (
      info.isConsentFormAvailable &&
      info.status === AdmobConsentStatus.REQUIRED
    ) {
      await AdMob.showConsentForm();
    }
  } catch (e) {
    console.warn('AdMob consent step skipped', e);
    adDebug.log(`Consent skipped: ${errText(e)}`);
  }

  try {
    await AdMob.initialize({ initializeForTesting: cfg.testMode });
  } catch (e) {
    console.warn('AdMob initialize failed', e);
    adDebug.log(`AdMob initialize FAILED: ${errText(e)}`);
    return;
  }
  adDebug.log(`AdMob initialized (testMode=${cfg.testMode})`);

  const watch = async (
    ev: string,
    label: string
  ): Promise<void> => {
    try {
      await AdMob.addListener(ev as never, ((info: unknown) => {
        adDebug.log(`${label}${info ? ': ' + errText(info) : ''}`);
      }) as never);
    } catch {
      // ignore
    }
  };
  await watch(BannerAdPluginEvents.Loaded, 'Banner loaded');
  await watch(BannerAdPluginEvents.FailedToLoad, 'Banner FAILED to load');
  await watch(InterstitialAdPluginEvents.Loaded, 'Interstitial loaded');
  await watch(InterstitialAdPluginEvents.FailedToLoad, 'Interstitial FAILED to load');
  await watch(RewardAdPluginEvents.Loaded, 'Rewarded loaded');
  await watch(RewardAdPluginEvents.FailedToLoad, 'Rewarded FAILED to load');
  await watch(RewardAdPluginEvents.FailedToShow, 'Rewarded FAILED to show');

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
      try {
        await AdMob.prepareInterstitial({
          adId: adUnitId,
          isTesting: adMobManager.getConfig().testMode,
        });
        await AdMob.showInterstitial();
      } catch (e) {
        adDebug.log(`Interstitial error: ${errText(e)}`);
        throw e;
      }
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
        adDebug.log(`Rewarded error: ${errText(e)}`);
        adDebug.toast('No ad is available right now. Please try again in a moment.');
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
      adDebug.log(`Banner error: ${errText(e)}`);
    }
  }
}
