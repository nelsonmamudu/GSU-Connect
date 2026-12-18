import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import {readFileSync} from 'node:fs';
import path from 'path';
import {defineConfig} from 'vite';
import {resolveRelease} from './scripts/release.mjs';
import {dynamicTypeCss} from './scripts/vite-dynamic-type.mjs';

// The Play version students see in Settings → Help. Read from the file
// build.gradle also reads, so the two can never disagree.
function resolveAppVersion() {
  try {
    const props = readFileSync(
      path.resolve(import.meta.dirname, 'android/version.properties'),
      'utf8',
    );
    const match = /^VERSION_NAME\s*=\s*(.+)$/m.exec(props);
    if (match) return match[1].trim();
  } catch {
    // Web-only checkout without the Android project: fall back below.
  }
  return '1.0.4';
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), dynamicTypeCss()],
    // The release this bundle was built from, compared with dist/version.json at
    // runtime so a stale tab can offer a reload instead of quietly breaking.
    define: {
      __RELEASE__: JSON.stringify(resolveRelease()),
      __APP_VERSION__: JSON.stringify(resolveAppVersion()),
    },
    resolve: {
      alias: {
        'lucide-react': path.resolve(import.meta.dirname, 'src/components/system/icons/final.tsx'),
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      rolldownOptions: {
        output: {
          assetFileNames(asset) {
            // Tesseract appends /eng.traineddata.gz to langPath.
            return asset.names.includes('eng.traineddata.gz') ? 'assets/ocr/[name][extname]' : 'assets/[name]-[hash][extname]';
          },
                    manualChunks(id) {
            if (id.includes('node_modules/@supabase/')) {
              return 'vendor-supabase';
            }
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'vendor-react';
            }
            // Icons are deliberately not hoisted into a shared chunk. Most of
            // them belong to lazy screens; a vendor chunk would pull every one
            // of them into the first load, where only the shell's own are used.
          },
        },
      },
    },
    server: {
      // Allow the hosted preview proxy (e2b.app) to reach this dev server.
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
