import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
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
