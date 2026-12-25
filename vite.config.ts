import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { AUDIO_FEATURE_ENABLED } from "./core/constants";
import { narrationWorkbox } from "./scripts/narration/workbox";

/**
 * The Content-Security-Policy the shipped app runs under. `connect-src 'self'` is the
 * technical form of "no network calls to anyone else", and nothing outside the app's own
 * origin may load a script, font, image or frame. `style-src` keeps 'unsafe-inline' because
 * React writes inline `style` attributes on every game piece.
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self' blob: data:",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join("; ");

/**
 * Injects the policy as a `<meta http-equiv>` tag into the built index.html, straight after
 * the charset declaration so it is in force before the first script or stylesheet request.
 * Build only: the dev server is exempt because Vite's React refresh preamble is an inline script.
 */
function contentSecurityPolicy(): Plugin {
  const tag = `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`;
  return {
    name: "wonderlings-content-security-policy",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html) {
        const charset = /<meta charset="[^"]*"\s*\/?>/i;
        if (!charset.test(html)) throw new Error("index.html needs a <meta charset> for the CSP tag to follow");
        return html.replace(charset, (match) => `${match}
    ${tag}`);
      },
    },
  };
}

/**
 * While audio is switched off, the 95 MB narration sprite in `public/audio` is never requested,
 * so it is removed from the build output instead of being uploaded with every deploy.
 */
function dropSilentAudio(): Plugin {
  let outDir = "dist";
  return {
    name: "wonderlings-drop-silent-audio",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    writeBundle() {
      if (!AUDIO_FEATURE_ENABLED) rmSync(resolve(outDir, "audio"), { recursive: true, force: true });
    },
  };
}

export default defineConfig({
  plugins: [
    contentSecurityPolicy(),
    dropSilentAudio(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      // Narration sprite caching follows the audio kill switch (see the module).
      workbox: narrationWorkbox(AUDIO_FEATURE_ENABLED),
      includeAssets: ["favicon.ico", "apple-touch-icon.png"],
      manifest: {
        name: "Wonderlings",
        short_name: "Wonderlings",
        description: "Interactive K-2 math manipulatives and learning app",
        theme_color: "#fbf9f4",
        background_color: "#fbf9f4",
        display: "standalone",
        orientation: "landscape",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "wonderlings-icon-192.png",
            sizes: "192x192",
            type: "image/png"
          },
          {
            src: "wonderlings-icon-512.png",
            sizes: "512x512",
            type: "image/png"
          },
          {
            src: "wonderlings-icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable"
          }
        ]
      }
    })
  ],
  test: {
    environment: "happy-dom",
    globals: true,
    testTimeout: 15_000,
    setupFiles: ["./vitest.setup.ts"],
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", "dist/**", "e2e/**", ".claude/**", "Mathlings-*/**"], // .claude and Mathlings-*: worktrees and stray copies, each a whole checkout
  },
});
