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
 *
 * The web layer checks {@link #canInstall} before it spends data on a download,
 * and only calls {@link #install} once it has verified the file's package name
 * and SHA-256 (ApkInspectorPlugin). This class deliberately does not verify:
 * it moves bytes, it does not judge them.
 */
@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {

    /** Android 8+ gates installs behind a per-app user grant. */
    private boolean needsUserGrant() {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !getContext().getPackageManager().canRequestPackageInstalls();
    }

    /**
     * Whether Android would show the install prompt right now.
     *
     * Answered before the download so a phone without the permission is sent to
     * settings without spending the student's data first.
     */
    @PluginMethod
    public void canInstall(PluginCall call) {
        JSObject result = new JSObject();
        result.put("allowed", !needsUserGrant());
        call.resolve(result);
    }

    /** Opens this app's "install unknown apps" screen. */
    @PluginMethod
    public void openInstallSettings(PluginCall call) {
        if (!needsUserGrant()) {
            // Nothing to grant; say so rather than flashing a settings screen.
            call.resolve();
            return;
        }
        try {
            Intent settings = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName()));
            settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(settings);
            call.resolve();
        } catch (Exception e) {
            call.reject("Android did not open the install permission screen.", "NO_SETTINGS", e);
        }
    }

    /**
     * The real Android API level, for push diagnostics.
     *
     * POST_NOTIFICATIONS only exists from API 33. Without this number a
     * "permission denied" report from a 32-or-lower phone cannot be told apart
     * from the same report on a 33+ phone, which is exactly the distinction the
     * 1.0.8 investigation needed. The WebView's user agent carries the release
     * name ("Android 13"), not the SDK integer, so it cannot answer this.
     */
    @PluginMethod
    public void apiLevel(PluginCall call) {
        JSObject result = new JSObject();
        result.put("sdkInt", Build.VERSION.SDK_INT);
        call.resolve(result);
    }

    /**
     * Opens this app's notification settings.
     *
     * Android 13+ reports POST_NOTIFICATIONS as "denied" once the student has
     * switched notifications off, and no further dialog will appear. The only
     * recovery is this screen, so the app links to it rather than asking again.
     */
    @PluginMethod
    public void openNotificationSettings(PluginCall call) {
        // ACTION_APP_NOTIFICATION_SETTINGS is API 26+ (this app ships minSdk 24),
        // so the older app-details page is used below it. That page still has
        // the Notifications row, one tap further in.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            try {
                Intent settings = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                settings.putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
                settings.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                getContext().startActivity(settings);
                call.resolve();
                return;
            } catch (Exception e) {
                // Some OEM skins do not resolve the deep link; fall through to
                // the app-details page rather than failing the student.
            }
        }
        try {
            Intent details = new Intent(
                    Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                    Uri.parse("package:" + getContext().getPackageName()));
            details.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(details);
            call.resolve();
        } catch (Exception fallback) {
            call.reject("Android did not open the notification settings.", "NO_SETTINGS", fallback);
        }
    }

    @PluginMethod
    public void install(PluginCall call) {
        String raw = call.getString("uri", "");
        File apk = cacheFileFrom(raw);
        if (apk == null || !apk.isFile()) {
            call.reject("The downloaded update is missing.", "MISSING_FILE");
            return;
        }

        // The last gate before Android's own. The web layer checks this first,
        // but the permission can be revoked between the check and this call, and
        // Android's answer is the one that counts.
        if (needsUserGrant()) {
            call.reject(
                    "Allow installs from GSU Connect, then tap Install again.",
                    "ALLOW_UNKNOWN_SOURCES");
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
            call.reject("Could not open the installer.", "NO_INSTALLER", e);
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
