import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gsuconnect.app',
  appName: 'GSU Connect',
  webDir: 'dist',
  backgroundColor: '#047857',
  // No `server.url`: the app must launch the screens bundled in `dist`.
  // Pointing this at https://gsuconnect.com turned every build into a WebView
  // wrapper around the live site.
  plugins: {
    SplashScreen: {
      backgroundColor: '#047857',
      showSpinner: false,
    },
    StatusBar: {
      backgroundColor: '#047857',
      style: 'DARK',
    },
  },
};

export default config;
