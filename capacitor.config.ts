import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gsuconnect.app',
  appName: 'GSU Connect',
  webDir: 'dist',
  // The splash is the brand tile on the app's own canvas — white in the light,
  // black in the dark (drawable-night) — so the first paint never flashes a
  // green field. The tile itself is assets/splash.png / splash-dark.png.
  backgroundColor: '#ffffff',
  // No `server.url`: the app must launch the screens bundled in `dist`.
  // Pointing this at https://gsuconnect.com turned every build into a WebView
  // wrapper around the live site.
  plugins: {
    SplashScreen: {
      backgroundColor: '#ffffff',
      showSpinner: false,
    },
    StatusBar: {
      backgroundColor: '#ffffff',
      style: 'DARK',
    },
  },
};

export default config;
