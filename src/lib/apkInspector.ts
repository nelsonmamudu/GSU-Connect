// Typed access to the native ApkInspector plugin.
//
// Kept in its own module so `nativeUpdate.ts` can import the type without
// importing the plugin: the plugin only exists inside the installed app, and a
// browser or Node test must not need Capacitor to typecheck.
export interface ApkInspectorPlugin {
  inspect: (options: { uri: string }) => Promise<{
    packageName: string;
    sha256: string;
    sizeBytes: number;
  }>;
}

/** The plugin's name, used with Capacitor's registerPlugin(). */
export const APK_INSPECTOR_PLUGIN = 'ApkInspector';
