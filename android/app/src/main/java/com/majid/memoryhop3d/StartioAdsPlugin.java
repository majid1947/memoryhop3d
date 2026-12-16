package com.majid.memoryhop3d;

import android.app.Activity;
import android.util.Log;
import android.view.Gravity;
import android.view.ViewGroup;
import android.widget.FrameLayout;

import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.startapp.sdk.ads.banner.Banner;
import com.startapp.sdk.adsbase.Ad;
import com.startapp.sdk.adsbase.StartAppAd;
import com.startapp.sdk.adsbase.StartAppSDK;
import com.startapp.sdk.adsbase.adlisteners.AdDisplayListener;
import com.startapp.sdk.adsbase.adlisteners.AdEventListener;
import com.startapp.sdk.adsbase.adlisteners.VideoListener;

/**
 * Capacitor plugin: Start.io ads (interstitial, rewarded video, banner).
 * App ID AndroidManifest.xml mein hai (com.startapp.sdk.APPLICATION_ID).
 * JS side: src/ads/nativeStartio.ts
 */
@CapacitorPlugin(name = "StartioAds")
public class StartioAdsPlugin extends Plugin {
    private static final String TAG = "StartioAdsPlugin";
    private Banner banner;

    @PluginMethod
    public void initialize(PluginCall call) {
        boolean testMode = Boolean.TRUE.equals(call.getBoolean("testMode", false));
        StartAppSDK.setTestAdsEnabled(testMode);
        call.resolve();
    }

    /** kind = "interstitial" ya "rewarded". Pehle load, phir show. */
    @PluginMethod
    public void showAd(final PluginCall call) {
        final Activity activity = getActivity();
        if (activity == null) {
            call.reject("No activity");
            return;
        }
        final boolean rewarded = "rewarded".equals(call.getString("kind", "interstitial"));
        final boolean[] completed = {!rewarded};
        final boolean[] done = {false};

        activity.runOnUiThread(new Runnable() {
            public void run() {
                final StartAppAd ad = new StartAppAd(activity);
                if (rewarded) {
                    ad.setVideoListener(new VideoListener() {
                        public void onVideoCompleted() {
                            completed[0] = true;
                        }
                    });
                }
                ad.loadAd(
                        rewarded ? StartAppAd.AdMode.REWARDED_VIDEO : StartAppAd.AdMode.AUTOMATIC,
                        new AdEventListener() {
                            public void onReceiveAd(Ad received) {
                                activity.runOnUiThread(new Runnable() {
                                    public void run() {
                                        ad.showAd(new AdDisplayListener() {
                                            public void adHidden(Ad a) {
                                                if (done[0]) return;
                                                done[0] = true;
                                                JSObject r = new JSObject();
                                                r.put("completed", completed[0]);
                                                call.resolve(r);
                                            }

                                            public void adDisplayed(Ad a) {}

                                            public void adClicked(Ad a) {}

                                            public void adNotDisplayed(Ad a) {
                                                if (done[0]) return;
                                                done[0] = true;
                                                call.reject("Ad not displayed");
                                            }
                                        });
                                    }
                                });
                            }

                            public void onFailedToReceiveAd(Ad failed) {
                                if (done[0]) return;
                                done[0] = true;
                                String msg = (failed != null && failed.getErrorMessage() != null)
                                        ? failed.getErrorMessage() : "unknown";
                                Log.e(TAG, "Load failed: " + msg);
                                call.reject("Load failed: " + msg);
                            }
                        });
            }
        });
    }

    @PluginMethod
    public void showBanner(final PluginCall call) {
        final boolean top = "top".equals(call.getString("position", "bottom"));
        final Activity activity = getActivity();
        if (activity == null) {
            call.reject("No activity");
            return;
        }
        activity.runOnUiThread(new Runnable() {
            public void run() {
                removeBannerNow();
                banner = new Banner(activity);

                FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.WRAP_CONTENT,
                        ViewGroup.LayoutParams.WRAP_CONTENT,
                        (top ? Gravity.TOP : Gravity.BOTTOM) | Gravity.CENTER_HORIZONTAL);

                // Edge-to-edge hai, isliye status/navigation bar ke neeche na chhupe
                WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(activity.getWindow().getDecorView());
                if (insets != null) {
                    Insets bars = insets.getInsets(WindowInsetsCompat.Type.systemBars());
                    if (top) lp.topMargin = bars.top;
                    else lp.bottomMargin = bars.bottom;
                }

                ViewGroup root = activity.findViewById(android.R.id.content);
                root.addView(banner, lp);

                JSObject r = new JSObject();
                r.put("height", 50);
                call.resolve(r);
            }
        });
    }

    @PluginMethod
    public void hideBanner(final PluginCall call) {
        Activity activity = getActivity();
        if (activity == null) {
            call.resolve();
            return;
        }
        activity.runOnUiThread(new Runnable() {
            public void run() {
                removeBannerNow();
                call.resolve();
            }
        });
    }

    private void removeBannerNow() {
        if (banner != null) {
            ViewGroup parent = (ViewGroup) banner.getParent();
            if (parent != null) parent.removeView(banner);
            banner = null;
        }
    }
}
