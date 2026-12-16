import { AD_PROVIDER } from './realAdIds';

/** realAdIds.ts mein AD_PROVIDER ke hisab se sahi ad network start karta hai. */
export async function initNativeAds(): Promise<void> {
  if (AD_PROVIDER === 'startio') {
    const { initNativeStartio } = await import('./nativeStartio');
    await initNativeStartio();
  } else if (AD_PROVIDER === 'admob') {
    const { initNativeAdMob } = await import('./nativeAdMob');
    await initNativeAdMob();
  }
  // 'none' = koi ad nahi
}
