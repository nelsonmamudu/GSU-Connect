package com.gsuconnect.app;

import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;
import java.security.MessageDigest;

/**
 * Answers two questions about a downloaded file before it is offered to Android:
 * which package does it declare, and what is its SHA-256?
 *
 * Both have to be read natively. The package name lives in the APK's binary
 * AndroidManifest.xml, and hashing 10 MB by reading it into the WebView would
 * mean base64-ing the whole thing twice. The plugin only ever looks at files
 * inside this app's own cache directory, the same confinement AppUpdaterPlugin
 * uses, so a compromised page cannot ask it to hash arbitrary storage.
 */
@CapacitorPlugin(name = "ApkInspector")
public class ApkInspectorPlugin extends Plugin {

    /** 64 KiB: enough for any manifest, and a ceiling on a malformed one. */
    private static final int MAX_MANIFEST_BYTES = 64 * 1024;

    @PluginMethod
    public void inspect(PluginCall call) {
        String raw = call.getString("uri", "");
        File apk = cacheFileFrom(raw);
        if (apk == null || !apk.isFile() || apk.length() == 0) {
            call.reject("The downloaded update is missing.", "MISSING_FILE");
            return;
        }

        try {
            String packageName = apkPackageName(apk);
            if (packageName == null) {
                call.reject("The downloaded file is not an Android package.", "NOT_AN_APK");
                return;
            }
            JSObject result = new JSObject();
            result.put("packageName", packageName);
            result.put("sha256", sha256(apk));
            result.put("sizeBytes", apk.length());
            call.resolve(result);
        } catch (Exception e) {
            call.reject("The downloaded update could not be read.", "UNREADABLE", e);
        }
    }

    /** The package name a package manager would see, straight from the archive. */
    private String apkPackageName(File apk) {
        PackageManager pm = getContext().getPackageManager();
        PackageInfo info = pm.getPackageArchiveInfo(apk.getAbsolutePath(), 0);
        return info == null ? null : info.packageName;
    }

    /** Lower-case hex, the spelling the release notes and the web layer use. */
    private static String sha256(File file) throws Exception {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] buffer = new byte[8192];
        try (InputStream in = new FileInputStream(file)) {
            int read;
            while ((read = in.read(buffer)) != -1) {
                digest.update(buffer, 0, read);
            }
        }
        StringBuilder hex = new StringBuilder(64);
        for (byte b : digest.digest()) {
            hex.append(String.format("%02x", b));
        }
        return hex.toString();
    }

    /** Accepts a file:// URI or a plain path, and only inside this app's cache. */
    private File cacheFileFrom(String value) {
        if (value == null || value.isEmpty()) return null;
        String path = value;
        if (path.startsWith("file://")) path = path.substring("file://".length());
        try {
            path = java.net.URLDecoder.decode(path, java.nio.charset.StandardCharsets.UTF_8.name());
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
