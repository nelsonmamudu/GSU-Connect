package com.gsuconnect.app;

import android.graphics.Color;
import android.view.Window;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Keeps Android's edge-to-edge status and navigation strips matched to the web
 * theme (`--bg`: #f2f4f1 light, #070a08 dark).
 *
 * On Android 15+ (targetSdk 35/36) edge-to-edge is mandatory and Capacitor pads
 * the WebView inside the system bars, so the Activity window is what shows
 * behind the clock and the gesture bar. Without this, DayNight defaults leave
 * black strips with white icons above and below light screens.
 */
@CapacitorPlugin(name = "SystemChrome")
public class SystemChromePlugin extends Plugin {
    public static final int LIGHT_BG = Color.rgb(0xf2, 0xf4, 0xf1);
    public static final int DARK_BG = Color.rgb(0x07, 0x0a, 0x08);

    public static void apply(Window window, boolean dark) {
        if (window == null) return;
        int color = dark ? DARK_BG : LIGHT_BG;
        window.getDecorView().setBackgroundColor(color);
        // No-ops on API 35+, but colour the bars on Android 7–14 (minSdk 24).
        window.setStatusBarColor(color);
        window.setNavigationBarColor(color);
        WindowInsetsControllerCompat controller =
            WindowCompat.getInsetsController(window, window.getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(!dark);
            controller.setAppearanceLightNavigationBars(!dark);
        }
    }

    @PluginMethod
    public void sync(PluginCall call) {
        final boolean dark = Boolean.TRUE.equals(call.getBoolean("dark"));
        getActivity().runOnUiThread(() -> {
            apply(getActivity().getWindow(), dark);
            call.resolve();
        });
    }
}
