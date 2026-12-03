package com.gsuconnect.app;

import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;

/**
 * Hands a downloaded APK to Android's package installer.
 *
 * A WebView cannot do this: the file has to leave the app through a content://
 * URI with a one-shot read grant, which only native code can build. The path
 * accepted from the web layer is confined to this app's own cache directory, so
 * a compromised page cannot ask Android to install some other file.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    @PluginMethod
    public void install(PluginCall call) {
        String raw = call.getString("uri", "");
        File apk = cacheFileFrom(raw);
        if (apk == null || !apk.isFile()) {
            call.reject("The downloaded update is missing.");
            return;
        }

        // Android 8+ requires the user to allow installs from this app once.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !getContext().getPackageManager().canRequestPackageInstalls()) {
            try {
                Intent settings = new Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:" + getContext().getPackageName()));
                settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(settings);
                call.reject("ALLOW_UNKNOWN_SOURCES",
                        "Allow installs from GSU Connect, then tap Update again.");
            } catch (Exception e) {
                call.reject("Android did not open the install permission screen.", e);
            }
            return;
        }

        try {
            Uri content = FileProvider.getUriForFile(
                    getContext(),
                    getContext().getPackageName() + ".fileprovider",
                    apk);
            Intent intent = new Intent(Intent.ACTION_VIEW);
            intent.setDataAndType(content, "application/vnd.android.package-archive");
            intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            JSObject result = new JSObject();
            result.put("opened", true);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("Could not open the installer.", e);
        }
    }

    /** Accepts a file:// URI or a plain path, and only inside this app's cache. */
    private File cacheFileFrom(String value) {
        if (value == null || value.isEmpty()) return null;
        String path = value;
        if (path.startsWith("file://")) path = path.substring("file://".length());
        try {
            path = URLDecoder.decode(path, StandardCharsets.UTF_8.name());
        } catch (Exception ignored) {
            // Keep the undecoded path; the containment check below still applies.
        }
        try {
            File cache = getContext().getCacheDir();
            File candidate = new File(path).getCanonicalFile();
            if (!candidate.getPath().startsWith(cache.getCanonicalPath() + File.separator)) return null;
            return candidate;
        } catch (Exception e) {
            return null;
        }
    }
}
