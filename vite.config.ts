import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {resolveRelease} from './scripts/release.mjs';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || env.supabaseviteanonkey || process.env.supabaseviteanonkey;
  return {
    plugins: [react(), tailwindcss()],
    // Reuse the existing project configuration; only the public anon key is
    // exposed to the browser, never a service-role key.
    define: {
      // Compared with dist/version.json so a stale tab can offer a safe reload.
      __RELEASE__: JSON.stringify(resolveRelease()),
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(
        env.VITE_SUPABASE_URL || 'https://wctkyqydjoepgmlhfsiw.supabase.co'
      ),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(supabaseAnonKey || ''),
    },
    resolve: {
      alias: {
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
