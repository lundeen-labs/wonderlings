/**
 * Service-worker caching for the narration sprite, chosen at build time from the
 * audio kill switch (`AUDIO_FEATURE_ENABLED` in `core/constants.ts`).
 *
 * Since every animal speaks in its own voice (2026-10-18) the sprite holds 5,213 clips, 5.75 hours:
 * 83 MiB as WebM/Opus and 118 MiB as MP3, and a browser plays exactly one of them. Workbox does not
 * activate a service worker until its whole precache has downloaded, so precaching the sprite would
 * make every install fetch 83 MiB before the app first opens. So:
 *
 *   audio off  nothing narration-related is cached: the feature is silent, and
 *              the sprite must not tax installs for a sound nobody hears.
 *   audio on   the two small manifests (clip offsets, lip-sync mouth shapes) are precached; the
 *              sprite itself, WebM or MP3, is cached the first time it is fetched (the app fetches
 *              it whole on the first spoken line), so narration works offline from then on.
 *              The music manifest is precached too; each land's music files (Opus or AAC, content-hashed
 *              names) are cached the first time that land plays, so installs never download music for lands
 *              the child has not visited.
 */
import type { VitePWAOptions } from "vite-plugin-pwa";

type WorkboxOptions = NonNullable<VitePWAOptions["workbox"]>;

/**
 * The app shell: vite-plugin-pwa's default globs, the hashed Atkinson font (so the dyslexia font
 * works offline) and only the compact pre-rendered piece sprites (`sprites/pieces/**\/*.webp`, 33 files / ~0.16 MB),
 * so installs stay fast and lean. Full character/land sprites are cached dynamically via `CacheFirst` on first load.
 */
const APP_SHELL_GLOBS = ["**/*.{js,css,html,woff2}", "sprites/pieces/**/*.webp"];

/*
 * The route matchers and plugins below are copied into the generated service worker as source text
 * (workbox-build stringifies them), so each must be self-contained: no outer constant, no import. A matcher
 * that named an outer constant would throw a ReferenceError inside the worker on every request.
 */

/** Character and land WebP sprites, cached on first fetch rather than bloated into the initial precache. */
const SPRITES_ROUTE: NonNullable<WorkboxOptions["runtimeCaching"]>[number] = {
  urlPattern: ({ url }) => /\/sprites\/.+\.webp$/.test(url.pathname),
  handler: "CacheFirst",
  options: {
    cacheName: "sprites",
    cacheableResponse: { statuses: [200] },
    expiration: { maxEntries: 5000, purgeOnQuotaError: true },
    plugins: [
      {
        // A static host's catch-all rewrite answers a missing sprite with index.html and status 200; never
        // keep that HTML page in the image cache.
        cacheWillUpdate: async ({ response }: { response: Response }) =>
          response.status === 200 && !/^text\/html/i.test(response.headers.get("content-type") ?? "") ? response : null,
      },
    ],
  },
};

/** Godot-parity moving-land packs (flow/sway/wave masks, plates, atlases, gears), cached per visited land. */
const LAND_MOTION_ROUTE: NonNullable<WorkboxOptions["runtimeCaching"]>[number] = {
  urlPattern: ({ url }) => /\/motion\/lands\/.+\.(webp|png|json)$/.test(url.pathname),
  handler: "CacheFirst",
  options: {
    cacheName: "land-motion",
    cacheableResponse: { statuses: [200] },
    expiration: { maxEntries: 150, purgeOnQuotaError: true },
    plugins: [
      {
        // Reject SPA index.html 200 catch-all responses so missing motion packs never poison offline cache.
        cacheWillUpdate: async ({ response }: { response: Response }) =>
          response.status === 200 && !/^text\/html/i.test(response.headers.get("content-type") ?? "") ? response : null,
      },
    ],
  },
};

/** Music and nature sounds (docs/plans/specs/audio-music-sfx.md section 3.4): content-hashed files per land. */
const MUSIC_CACHE = "music";
/** One encoding is 139 files today (15 soundscapes x their stems, areas and cues); old hashes are evicted. */
const MUSIC_MAX_ENTRIES = 160;

export function narrationWorkbox(audioEnabled: boolean): WorkboxOptions {
  if (!audioEnabled) {
    return {
      globPatterns: APP_SHELL_GLOBS,
      runtimeCaching: [SPRITES_ROUTE, LAND_MOTION_ROUTE],
    };
  }
  return {
    // The music manifest is tiny and precached; the music itself is cached land by land as the child visits.
    globPatterns: [...APP_SHELL_GLOBS, "audio/narration.json", "audio/narration-mouth.json", "audio/music/manifest.json"],
    runtimeCaching: [
      SPRITES_ROUTE,
      LAND_MOTION_ROUTE,
      {
        // The narration sprite in either encoding.
        urlPattern: ({ url }) => /\/audio\/narration\.(webm|mp3)$/.test(url.pathname),
        handler: "CacheFirst",
        options: {
          cacheName: "narration-sprite",
          cacheableResponse: { statuses: [200] },
          expiration: { maxEntries: 1 },
        },
      },
      {
        // Each land's music, the first time it plays: offline after the first visit, no download before it.
        urlPattern: ({ url }) => /\/audio\/music\/.+\.(webm|m4a)$/.test(url.pathname),
        handler: "CacheFirst",
        options: {
          cacheName: MUSIC_CACHE,
          cacheableResponse: { statuses: [200] },
          expiration: { maxEntries: MUSIC_MAX_ENTRIES, purgeOnQuotaError: true },
          plugins: [
            {
              // A static host's catch-all rewrite answers a missing file with index.html and status 200; never
              // keep that page as a music file forever (critique L5). Only audio bytes are cached.
              cacheWillUpdate: async ({ response }: { response: Response }) =>
                response.status === 200 && !/^text\/html/i.test(response.headers.get("content-type") ?? "") ? response : null,
            },
          ],
        },
      },
    ],
  };
}
