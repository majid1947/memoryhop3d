export type AdFormat = 'banner' | 'interstitial' | 'rewarded';
export type BannerPosition = 'top' | 'bottom';
export type InterstitialTriggerRule = 'game_over' | 'level_clear' | 'both';

export interface BannerAdConfig {
  enabled: boolean;
  position: BannerPosition;
  adUnitId: string;
  testAdUnitId: string;
}

export interface InterstitialAdConfig {
  enabled: boolean;
  adUnitId: string;
  testAdUnitId: string;
  triggerOn: InterstitialTriggerRule;
  frequency: number; // Show once every N eligible events (e.g., 3)
  cooldownSeconds: number; // Minimum seconds between interstitials
}

export interface RewardedAdConfig {
  enabled: boolean;
  adUnitId: string;
  testAdUnitId: string;
  rewardLives: number;
  maxContinuesPerRun: number;
  previewDurationSeconds: number;
}

export interface AdMobConfig {
  enabled: boolean;
  testMode: boolean;
  androidAppId: string;
  banner: BannerAdConfig;
  interstitial: InterstitialAdConfig;
  rewarded: RewardedAdConfig;
}

export interface ActiveAdPresentation {
  id: string;
  format: 'interstitial' | 'rewarded';
  adUnitId: string;
  isTestAd: boolean;
  source: 'auto_rule' | 'manual_preview' | 'rewarded_continue';
  durationSeconds: number;
  rewardLabel?: string;
}

export interface AdMobStats {
  bannerImpressions: number;
  interstitialShown: number;
  interstitialBlockedByCooldown: number;
  rewardedCompleted: number;
  rewardedSkipped: number;
  eventsSinceLastInterstitial: number;
  lastInterstitialAt: number;
  continuesUsedThisRun: number;
}

export interface AdMobBridgeAdapter {
  name: string;
  showBanner?: (adUnitId: string, position: BannerPosition) => Promise<void> | void;
  hideBanner?: () => Promise<void> | void;
  showInterstitial?: (adUnitId: string) => Promise<void> | void;
  showRewarded?: (adUnitId: string) => Promise<boolean> | boolean;
}

import { Capacitor } from '@capacitor/core';
import { AD_PROVIDER, REAL_ADMOB_APP_ID, REAL_ADMOB_IDS, STARTIO_APP_ID, USE_TEST_ADS } from './realAdIds';

function cloneConfig<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

const ADMOB_STORAGE_KEY = 'memory_hop_admob_config_v1';

// Official Google AdMob Android Test Ad Unit IDs
export const GOOGLE_TEST_IDS = {
  androidAppId: 'ca-app-pub-3940256099942544~3347511713',
  banner: 'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
} as const;

// Jo network chal raha hai (Start.io / AdMob) uski IDs yahan se aati hain.
// Start.io mein ad unit ID nahi hoti, isliye wahan sirf naam ke labels hain.
const STARTIO_ON = AD_PROVIDER === 'startio';
const ADS_ON = AD_PROVIDER !== 'none';
const STARTIO_UNITS = { banner: 'startio-banner', interstitial: 'startio-interstitial', rewarded: 'startio-rewarded' };
const LIVE = STARTIO_ON
  ? { appId: STARTIO_APP_ID, ...STARTIO_UNITS }
  : { appId: REAL_ADMOB_APP_ID, ...REAL_ADMOB_IDS };
const TEST = STARTIO_ON
  ? { appId: STARTIO_APP_ID, ...STARTIO_UNITS }
  : { ...GOOGLE_TEST_IDS, appId: GOOGLE_TEST_IDS.androidAppId };

export const DEFAULT_ADMOB_CONFIG: AdMobConfig = {
  enabled: ADS_ON,
  testMode: USE_TEST_ADS,
  androidAppId: USE_TEST_ADS ? TEST.appId : LIVE.appId,
  banner: {
    enabled: ADS_ON,
    position: 'bottom',
    adUnitId: LIVE.banner,
    testAdUnitId: TEST.banner,
  },
  interstitial: {
    enabled: ADS_ON,
    adUnitId: LIVE.interstitial,
    testAdUnitId: TEST.interstitial,
    triggerOn: 'game_over',
    frequency: 3,
    cooldownSeconds: 45,
  },
  rewarded: {
    enabled: ADS_ON,
    adUnitId: LIVE.rewarded,
    testAdUnitId: TEST.rewarded,
    rewardLives: 1,
    maxContinuesPerRun: 2,
    previewDurationSeconds: 5,
  },
};

export interface AdMobSnapshot {
  config: AdMobConfig;
  stats: AdMobStats;
  activeAd: ActiveAdPresentation | null;
  cooldownRemainingSeconds: number;
  canOfferRewardedContinue: boolean;
  bannerActive: boolean;
}

type Listener = (snapshot: AdMobSnapshot) => void;

export class AdMobManager {
  private config: AdMobConfig;
  private stats: AdMobStats = {
    bannerImpressions: 0,
    interstitialShown: 0,
    interstitialBlockedByCooldown: 0,
    rewardedCompleted: 0,
    rewardedSkipped: 0,
    eventsSinceLastInterstitial: 0,
    lastInterstitialAt: 0,
    continuesUsedThisRun: 0,
  };
  private activeAd: ActiveAdPresentation | null = null;
  private pendingRewardCallback: ((rewarded: boolean) => void) | null = null;
  private nativeAdapter: AdMobBridgeAdapter | null = null;
  private listeners: Set<Listener> = new Set();

  constructor() {
    this.config = this.loadConfig();
    if (this.isBannerActive()) {
      this.stats.bannerImpressions = 1;
    }
  }

  private loadConfig(): AdMobConfig {
    // In the real Android app the ad settings always come from realAdIds.ts
    if (Capacitor.isNativePlatform()) return cloneConfig(DEFAULT_ADMOB_CONFIG);
    try {
      const raw = localStorage.getItem(ADMOB_STORAGE_KEY);
      if (!raw) return cloneConfig(DEFAULT_ADMOB_CONFIG);
      const parsed = JSON.parse(raw) as Partial<AdMobConfig>;
      return {
        ...DEFAULT_ADMOB_CONFIG,
        ...parsed,
        banner: { ...DEFAULT_ADMOB_CONFIG.banner, ...(parsed.banner ?? {}) },
        interstitial: {
          ...DEFAULT_ADMOB_CONFIG.interstitial,
          ...(parsed.interstitial ?? {}),
        },
        rewarded: { ...DEFAULT_ADMOB_CONFIG.rewarded, ...(parsed.rewarded ?? {}) },
      };
    } catch {
      return cloneConfig(DEFAULT_ADMOB_CONFIG);
    }
  }

  private saveConfig(): void {
    try {
      localStorage.setItem(ADMOB_STORAGE_KEY, JSON.stringify(this.config));
    } catch {
      // ignore storage errors
    }
  }

  public setNativeAdapter(adapter: AdMobBridgeAdapter | null): void {
    this.nativeAdapter = adapter;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  public getConfig(): AdMobConfig {
    return cloneConfig(this.config);
  }

  public updateConfig(updater: (prev: AdMobConfig) => AdMobConfig): void {
    const wasBannerActive = this.isBannerActive();
    this.config = updater(this.getConfig());
    this.saveConfig();

    const nowBannerActive = this.isBannerActive();
    if (!wasBannerActive && nowBannerActive) {
      this.stats.bannerImpressions += 1;
      this.nativeAdapter?.showBanner?.(
        this.getActiveAdUnitId('banner'),
        this.config.banner.position
      );
    } else if (wasBannerActive && !nowBannerActive) {
      this.nativeAdapter?.hideBanner?.();
    }

    this.emit();
  }

  public resetToDefaults(): void {
    this.config = cloneConfig(DEFAULT_ADMOB_CONFIG);
    this.saveConfig();
    this.emit();
  }

  public getActiveAdUnitId(format: AdFormat): string {
    const unit = this.config[format];
    return this.config.testMode ? unit.testAdUnitId : unit.adUnitId;
  }

  public isBannerActive(): boolean {
    return this.config.enabled && this.config.banner.enabled;
  }

  public getCooldownRemainingSeconds(): number {
    if (this.stats.lastInterstitialAt === 0) return 0;
    const elapsedSec = (Date.now() - this.stats.lastInterstitialAt) / 1000;
    return Math.max(0, Math.ceil(this.config.interstitial.cooldownSeconds - elapsedSec));
  }

  public canOfferRewardedContinue(): boolean {
    return (
      this.config.enabled &&
      this.config.rewarded.enabled &&
      this.stats.continuesUsedThisRun < this.config.rewarded.maxContinuesPerRun
    );
  }

  public resetRunCounters(): void {
    this.stats.continuesUsedThisRun = 0;
    this.emit();
  }

  public recordBannerClick(): void {
    this.stats.bannerImpressions += 1;
    this.emit();
  }

  public handleGameEvent(trigger: 'game_over' | 'level_clear'): boolean {
    if (!this.config.enabled || !this.config.interstitial.enabled) {
      return false;
    }

    const { triggerOn, frequency } = this.config.interstitial;
    const matchesRule = triggerOn === 'both' || triggerOn === trigger;
    if (!matchesRule) {
      return false;
    }

    this.stats.eventsSinceLastInterstitial += 1;

    if (this.stats.eventsSinceLastInterstitial < Math.max(1, frequency)) {
      this.emit();
      return false;
    }

    const cooldownLeft = this.getCooldownRemainingSeconds();
    if (cooldownLeft > 0) {
      this.stats.interstitialBlockedByCooldown += 1;
      this.emit();
      return false;
    }

    this.presentInterstitial('auto_rule');
    return true;
  }

  public presentInterstitial(source: 'auto_rule' | 'manual_preview' = 'manual_preview'): void {
    if (!this.config.enabled && source === 'auto_rule') return;

    const adUnitId = this.getActiveAdUnitId('interstitial');
    this.stats.eventsSinceLastInterstitial = 0;
    this.stats.lastInterstitialAt = Date.now();
    this.stats.interstitialShown += 1;

    if (this.nativeAdapter?.showInterstitial) {
      Promise.resolve(this.nativeAdapter.showInterstitial(adUnitId)).catch(() => {});
      this.emit();
      return;
    }

    this.activeAd = {
      id: `interstitial_${Date.now()}`,
      format: 'interstitial',
      adUnitId,
      isTestAd: this.config.testMode,
      source,
      durationSeconds: 3,
    };
    this.emit();
  }

  public requestRewardedAd(
    source: 'rewarded_continue' | 'manual_preview',
    onComplete: (rewardGranted: boolean) => void
  ): void {
    if (!this.config.enabled && source === 'rewarded_continue') {
      onComplete(false);
      return;
    }

    const adUnitId = this.getActiveAdUnitId('rewarded');

    if (this.nativeAdapter?.showRewarded) {
      Promise.resolve(this.nativeAdapter.showRewarded(adUnitId))
        .then((granted) => {
          if (granted) {
            this.stats.rewardedCompleted += 1;
            if (source === 'rewarded_continue') {
              this.stats.continuesUsedThisRun += 1;
            }
          } else {
            this.stats.rewardedSkipped += 1;
          }
          this.emit();
          onComplete(granted);
        })
        .catch(() => onComplete(false));
      return;
    }

    this.pendingRewardCallback = (granted: boolean) => {
      if (granted) {
        this.stats.rewardedCompleted += 1;
        if (source === 'rewarded_continue') {
          this.stats.continuesUsedThisRun += 1;
        }
      } else {
        this.stats.rewardedSkipped += 1;
      }
      this.emit();
      onComplete(granted);
    };

    this.activeAd = {
      id: `rewarded_${Date.now()}`,
      format: 'rewarded',
      adUnitId,
      isTestAd: this.config.testMode,
      source,
      durationSeconds: Math.max(2, this.config.rewarded.previewDurationSeconds),
      rewardLabel: `+${this.config.rewarded.rewardLives} Life`,
    };
    this.emit();
  }

  public completeActiveAd(rewardGranted: boolean): void {
    const cb = this.pendingRewardCallback;
    this.pendingRewardCallback = null;
    this.activeAd = null;
    this.emit();
    if (cb) {
      cb(rewardGranted);
    }
  }

  public getSnapshot(): AdMobSnapshot {
    return {
      config: this.getConfig(),
      stats: { ...this.stats },
      activeAd: this.activeAd ? { ...this.activeAd } : null,
      cooldownRemainingSeconds: this.getCooldownRemainingSeconds(),
      canOfferRewardedContinue: this.canOfferRewardedContinue(),
      bannerActive: this.isBannerActive(),
    };
  }

  public exportCapacitorConfigSnippet(): string {
    const cfg = this.config;
    return `// Capacitor AdMob Configuration (@capacitor-community/admob)
export const ADMOB_EXPORT_CONFIG = {
  appId: '${cfg.androidAppId}',
  initializeForTesting: ${cfg.testMode},
  banner: {
    enabled: ${cfg.banner.enabled},
    adId: '${this.getActiveAdUnitId('banner')}',
    position: '${cfg.banner.position.toUpperCase()}',
  },
  interstitial: {
    enabled: ${cfg.interstitial.enabled},
    adId: '${this.getActiveAdUnitId('interstitial')}',
    triggerOn: '${cfg.interstitial.triggerOn}',
    frequency: ${cfg.interstitial.frequency},
    cooldownSeconds: ${cfg.interstitial.cooldownSeconds},
  },
  rewarded: {
    enabled: ${cfg.rewarded.enabled},
    adId: '${this.getActiveAdUnitId('rewarded')}',
    rewardLives: ${cfg.rewarded.rewardLives},
    maxContinuesPerRun: ${cfg.rewarded.maxContinuesPerRun},
  },
};`;
  }
}

export const adMobManager = new AdMobManager();
