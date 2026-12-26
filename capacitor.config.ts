import type { CapacitorConfig } from "@capacitor/cli";

/**
 * The mobile companion is the same Vite build (dist/) running inside a native WebView on iOS
 * and Android. Nothing is fetched from a server: the bundle ships inside the app, so the
 * no-network promise of the web build (CSP `connect-src 'self'`) holds on the phone too.
 */
const config: CapacitorConfig = {
  appId: "com.lundeenlabs.mathlings",
  appName: "Wonderlings",
  webDir: "dist",
  // A kids app never loads remote content; navigation stays inside the bundle.
  server: { androidScheme: "https" },
  android: {
    // Children's apps must not be debuggable in release builds; the WebView inspector is
    // only switched on for debug builds by Capacitor itself.
    allowMixedContent: false,
  },
  ios: {
    contentInset: "never",
  },
  plugins: {
    StatusBar: { overlaysWebView: true },
  },
};

export default config;
