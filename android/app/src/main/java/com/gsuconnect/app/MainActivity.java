package com.gsuconnect.app;

import android.content.res.Configuration;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Registered before the bridge starts so the web layer can find them on
        // first use. Capacitor requires this order.
        registerPlugin(AppUpdaterPlugin.class);
        registerPlugin(SystemChromePlugin.class);
        super.onCreate(savedInstanceState);

        // Match system-bar strips and icon brightness before the web bundle
        // reports its saved theme (no black flash on light screens).
        int night = getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK;
        SystemChromePlugin.apply(getWindow(), night == Configuration.UI_MODE_NIGHT_YES);

        // Finger scrolling is unchanged; only the grey native scrollbar thumb on
        // the right edge of the WebView is hidden.
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setVerticalScrollBarEnabled(false);
            getBridge().getWebView().setHorizontalScrollBarEnabled(false);
        }
    }
}
