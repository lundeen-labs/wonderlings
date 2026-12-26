# Wonderlings — End-to-End Deployment Checklist

**Scope:** A free, no-accounts, local-first K-2 math PWA. No backend, no database server, no auth, no
billing, no PII. Distribution is a **static web build** first (zero app-store review), then an optional
**Capacitor** native wrap for App Store / Google Play shelf presence (post-v1, same web build).

Because there is no server, the classic production lifecycles collapse hard: there is **no G5 (webhooks),
no G6 (auth/session), no G7 (billing), no server-side G3 (DB migration), no G12 (server data retention/DSAR)**.
What remains and matters: **build/test gates, IndexedDB client-side migration safety, PWA/offline, accessibility,
COPPA-by-construction, performance budgets, static hosting + CDN, privacy-preserving observability, rollback,
and the Capacitor store path.** This checklist is organized by phase; every box must be checked (or explicitly
marked N/A with a reason) before the corresponding release.

Legend: 🔴 blocker · 🟠 strongly recommended before public launch · 🟡 polish/nice-to-have · ▶ command to run

---

## Phase 0 — Pre-deploy blockers (open audit findings)

> A public child-facing release must not ship with these open. Each maps to a finding from the 2026-05-28
> implementation audit. v1 cannot launch until the engine is correct, because there is no server-side
> hotfix path — a bug ships to every installed PWA until the SW updates.

- [x] 🔴 **Item selection consults the skill DAG.** `selectNextItem` filters candidates to unlocked
      (prereqs mastered) **and** non-mastered skills before scoring. (audit C1, `mastery/select.ts`) — done `fd0aac5`
- [x] 🔴 **Snapshot import is shape-validated.** `importSnapshot` runs a Zod `snapshotSchema.parse()`
      and rejects malformed `version:1` payloads **before** opening the write txn — no partial commit.
      (audit C2, `persistence/transfer.ts`) — done `c54028a`
- [x] 🔴 **IndexedDB migration ladder.** `upgrade(db, oldVersion, …)` guards each `createObjectStore`
      behind `if (oldVersion < N)`. Verified a `DB_VERSION` bump does **not** throw `ConstraintError`
      against an existing v1 DB. (audit H-pers4, `persistence/db.ts`) — done `c54028a`
- [x] 🟠 **BKT does not reward wrong answers.** A wrong response decreases (or holds) `pKnown` from any
      realistic prior; the contract is asserted by a test that starts from a mid/high prior. (audit H2, `mastery/bkt.ts`) — done `816f60d`
- [x] 🟠 **`balance_equation` items are validated to actually balance** in `validateContent` (evaluate both
      `Expr` sides, assert equality). (audit H1) — done `81dfe6f`
- [x] 🟠 **`settings` store round-trips through export/restore** (calm-mode, reduce-motion, audio, parental
      gate survive a backup). (audit H-pers2) — done `c54028a`
- [x] 🟠 **`validateContent(CONTENT)` runs at module load** (throws on import, fails the build), and every
      schema variant is `.strict()` so authoring typos error instead of being silently stripped. (audit M1/M2) — done `81dfe6f`
- [x] 🟡 Resolve the remaining empty activity types (`number_line_jump`, `compare_quantity`): generate
      content + add renderers in M3, or formally defer and drop the orphan `number_sense.compare` leaf.
      (audit H2-content; the root `number_sense.count` skill now has content via small ten-frames — `fa731d6`) — done in M3

---

## Phase 1 — Code quality & test gates (G2)

- [ ] ▶ `npm run typecheck` — `tsc --noEmit` clean, zero errors.
- [ ] ▶ `npm test` — full Vitest suite green; **report actual pass count**, not "should pass".
- [ ] 🟠 **Test runner picks up M2 code.** Vitest `environment` is `happy-dom`/`jsdom` (not `node`) and
      `include` is a glob (`**/*.test.{ts,tsx}`), not a hard-coded domain allowlist — otherwise new
      `player/`/`shell/`/`a11y/` tests silently never run. Same for `tsconfig.json` `include`. (audit H-ui1/2/3)
- [ ] 🟠 **Coverage thresholds** set for engine domains (`core`, `content`, `mastery`, `persistence` ≥ 80%
      per project rule); CI fails under threshold.
- [ ] Playwright E2E green: new-learner cold-start session, a full activity loop, and **export→restore
      round-trips progress exactly** (spec §19).
- [ ] `@axe-core/playwright` accessibility pass with **zero serious/critical violations** on every screen
      (home, activity player, settings, parental gate, onboarding). (spec §19, M5)
- [ ] No `TODO`/`FIXME`/placeholder/`any`/dead code in shipped paths (project rule: 100% implementation accuracy).
- [ ] Dependencies pinned to exact versions; `package-lock.json` committed and in sync (`npm ci` reproduces).
- [ ] ▶ `npm audit` — no high/critical advisories (or each documented + accepted).

---

## Phase 2 — Build & artifact (G1/G2)

- [ ] ▶ `npm ci` from a clean checkout (not `npm install`) — reproducible install.
- [ ] ▶ `npm run build` succeeds; `dist/` produced.
- [ ] Build is **deterministic & content-hashed** — asset filenames carry hashes for cache-busting.
- [ ] Source maps generated but **not** referenced in production bundle for prod debugging only (decide:
      upload to error tracker if used, don't serve publicly).
- [ ] **Bundle budget enforced:** initial JS + CSS within target (set a budget, e.g. ≤ 250 KB gz initial;
      PixiJS is heavy — code-split the canvas renderer from the shell so first paint isn't blocked).
- [ ] `rollup-plugin-visualizer` (or `vite build --report`) reviewed for accidental bloat (no dev-only libs,
      no duplicate React, PixiJS tree-shaken).
- [ ] Git: release commit on `main`, tagged `v0.1.0` (semver), clean working tree (G1).
- [ ] `CHANGELOG.md` entry for the release (G2 release lifecycle).

---

## Phase 3 — PWA & offline (the product's headline identity)

> None of this exists yet (audit H-ui5/6). It is required for "installable tablet PWA" + offline play.

- [ ] `vite-plugin-pwa` (Workbox) added; service worker precaches the engine + app shell + audio sprites.
- [ ] `manifest.webmanifest`: `name`, `short_name`, `description`, `display: standalone`,
      `orientation` (landscape-primary for tablet manipulatives, or `any`), `theme_color`,
      `background_color`, `start_url`, `scope`.
- [ ] **Icon set:** 192×192, 512×512, **maskable** (`purpose: "maskable"`), `apple-touch-icon` (180×180),
      favicon. Generated into `public/`.
- [ ] `index.html` meta: `theme-color` (light/dark via media), `apple-mobile-web-app-capable`,
      `apple-mobile-web-app-status-bar-style`, `apple-touch-icon` link, `description`.
      (`viewport-fit=cover` + `lang="en"` already present ✅.) (audit H-ui6)
- [ ] **Offline verification:** load app, go offline (DevTools → Network → Offline), reload — app boots and
      a previously-started session is fully playable from precache + IndexedDB.
- [ ] **SW update strategy chosen and tested:** prompt-to-refresh or auto-update on next launch. Confirm a
      new deploy actually reaches an already-installed client (this is your only "hotfix" channel — verify it).
- [ ] **iOS Safari eviction mitigation** (spec §211): payload kept tiny; periodic "back up your Wonderlings"
      export affordance behind the parental gate; tested that export works on iOS Safari. Document the
      ~7-day idle eviction risk in user-facing copy.
- [ ] **Graceful degradation** (spec §17): IndexedDB unavailable → in-memory session + export-prompt;
      WebGL unavailable → DOM/Canvas2D renderer fallback (or a clear unsupported-device message);
      audio autoplay blocked → unlock-on-first-tap.

---

## Phase 4 — Accessibility (non-negotiable, spec §11)

> The single most expensive thing to retrofit (audit H-ui8) — verify it before public launch, not after.

- [ ] Dyslexia-friendly fonts (Atkinson Hyperlegible / Lexend) **self-hosted** via `@font-face` with
      `font-display: swap` + preload — **never** Google Fonts CDN (would break the no-third-party stance).
- [ ] Body text ≥ 18px, line-height ≥ 1.5, off-white background (not pure `#fff`).
- [ ] `prefers-reduced-motion: reduce` honored globally; PixiJS tweens collapse to instant state changes.
- [ ] **Calm / low-stim mode** toggle wired to the settings store and applied via `<html>` attribute/class.
- [ ] **Color is never the sole signal** — every state pairs color with icon/shape. Verified against a
      color-blindness simulator and grayscale.
- [ ] Contrast ratios meet WCAG **AA** (text 4.5:1, large 3:1, UI components 3:1).
- [ ] **Voice-first for pre-readers:** every instruction has audio narration; replay affordance present;
      no read-required-to-progress path.
- [ ] Canvas content mirrored to an **ARIA-live region** / DOM semantics for screen readers (PixiJS a11y
      plugin or hand-rolled mirror — canvas a11y is manual, spec §11 / tech-stack §75).
- [ ] Full **keyboard operability** (focus order, visible focus ring, no keyboard traps) — required even on
      a touch-first app for switch-access and external keyboards.
- [ ] OS text-scaling respected (rem-based sizing; UI doesn't break at 200%).
- [ ] Semantic landmarks (`<main>`, `<nav>`, headings) and a meaningful `<title>` per view.

---

## Phase 5 — Privacy, COPPA & legal (G12, adapted)

> COPPA-clean by construction is the project's core promise. Verify it stays true through build & hosting.

- [ ] **Zero network egress for child data.** Confirm at runtime (DevTools Network tab during a full
      session): no XHR/fetch/beacon/websocket to any origin. No analytics, no ads, no telemetry, no fonts CDN.
- [ ] **No PII stored anywhere** — IndexedDB holds only anonymous learning state (verified clean in audit).
      No name/email/birthdate/device-id field exists.
- [ ] No third-party scripts in the bundle or `index.html` (no tag managers, no A/B tools, no chat widgets).
- [ ] **Privacy policy** page/document: states no data collection, local-only storage, no third parties.
      Required for app-store listings even when nothing is collected.
- [ ] **CSP header** locked down (see Phase 7) — `connect-src 'self'`, no `unsafe-eval`, no third-party origins.
- [ ] Parental gate present for the export/restore + settings surfaces (spec) — not a data gate, an
      age-gate convention for the few "adult" affordances.
- [ ] License + attribution: fonts (Atkinson Hyperlegible / Lexend OFL), audio sprites, any art assets —
      licenses compatible with free distribution and documented.
- [ ] If/when a Capacitor store build ships: complete the **Kids Category** declarations (Apple) /
      **Designed for Families** + **Data safety** form (Google) honestly — "no data collected."

---

## Phase 6 — Performance (G2 verification)

- [ ] **Lighthouse** (mobile preset, throttled): Performance ≥ 90, Accessibility = 100, Best-Practices ≥ 95,
      PWA installable check passes.
- [ ] **Core Web Vitals** within budget: LCP, CLS, INP measured on a real mid-tier tablet (not just desktop).
- [ ] **Cold install → first interactive activity** timed on a low-end Android tablet; within target.
- [ ] PixiJS renderer: steady 60fps on target tablet during a manipulative drag; no jank, no memory growth
      across repeated activities (take a heap snapshot before/after 20 activities — no leak).
- [ ] Audio sprites preloaded/decoded without blocking first paint; no autoplay-policy stalls.
- [ ] Touch base styles present (audit H-ui14): `touch-action: none` on canvas, `overscroll-behavior: none`,
      `-webkit-tap-highlight-color: transparent`, `user-select: none` on interactive surfaces — no scroll/drag
      gesture conflicts, no pull-to-refresh interrupting a drag.

---

## Phase 7 — Web hosting & deploy (static)

> Target: a static host with global CDN + automatic HTTPS (Vercel / Netlify / Cloudflare Pages all fit a
> no-backend SPA). Decision pending — pick one and record it in CLAUDE.md.

- [ ] Host chosen and project linked; build command `npm run build`, output dir `dist`, Node ≥ 20.19 pinned.
- [ ] **SPA fallback / rewrite** configured (all routes → `index.html`) so deep links work.
- [ ] **HTTPS enforced**, HSTS header set; HTTP→HTTPS redirect.
- [ ] **Security headers** at the edge: `Content-Security-Policy` (locked per Phase 5), `X-Content-Type-Options:
      nosniff`, `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`), `Referrer-Policy: no-referrer`,
      `Permissions-Policy` (deny camera/mic/geolocation — none needed).
- [ ] **Caching:** hashed assets `immutable, max-age=31536000`; `index.html` + `manifest` + `sw.js`
      **no-cache / must-revalidate** so SW updates propagate (a stale `sw.js` is the classic "deploy that
      never reaches users" bug).
- [ ] Custom domain + DNS configured; certificate valid; `www`↔apex redirect decided.
- [ ] **Preview deploy** of the release commit smoke-tested before promoting to production (G4 promote).
- [ ] Production deploy is **immutable + instantly rollback-able** (host keeps prior deployments).

---

## Phase 8 — Post-deploy verification (smoke, on production URL)

- [ ] App loads over HTTPS on: desktop Chrome, iPad Safari, Android Chrome tablet.
- [ ] **Installable:** Add-to-Home-Screen works on Android (auto prompt) and iOS Safari (manual share-sheet);
      installed icon launches standalone, correct orientation, correct theme color.
- [ ] Full activity loop playable end-to-end; mastery advances; a Wonderling unlocks.
- [ ] Reload mid-progress → state restored from IndexedDB.
- [ ] Export → wipe site data → restore → progress identical (the no-account backup path, live).
- [ ] Offline reload works (Phase 3 verified again on the real URL).
- [ ] Network tab confirms **no third-party / no child-data requests** in production (Phase 5 re-verified live).
- [ ] Security headers present on the production response (check with an SSL/headers scanner).
- [ ] Lighthouse re-run against production URL meets Phase 6 budgets.

---

## Phase 9 — Observability (privacy-preserving, G8)

> Constraint: you may **not** track children. Observability must be either fully anonymous + opt-in, or absent.

- [ ] **Decision recorded:** ship with zero telemetry (simplest, safest, fully COPPA-clean) — *or* a
      self-hosted, cookieless, IP-anonymized, no-PII aggregate counter (e.g. self-hosted Plausible/Umami)
      gated behind a clear notice. Default to **zero** unless there's a concrete need.
- [ ] **Client error capture** (optional): if used, a self-hosted/no-PII error sink that scrubs all state;
      no Sentry-with-defaults (it can capture breadcrumbs/IP). Otherwise rely on reproducible local QA.
- [ ] Uptime check on the static URL (host-provided or external pinger) — alert on origin/CDN down.
- [ ] A documented way to know a deploy succeeded (host deploy log / status) — your release "metric."

---

## Phase 10 — Rollback & incident (G9)

- [ ] **Rollback drill:** confirm one-click revert to the previous deployment on the chosen host, and that
      an installed PWA's SW picks up the rolled-back build on next launch.
- [ ] **SW kill-switch plan:** know how to ship a SW update that forces clients off a broken cached build
      (bump SW version / `skipWaiting` + `clients.claim`) — your only remote remediation lever.
- [ ] **Bad-data resilience:** a corrupt IndexedDB or bad snapshot can't brick the app — it falls back to a
      fresh in-memory session and surfaces a kid-safe "let's start fresh / restore a backup" path
      (depends on Phase 0 C2 + graceful degradation).
- [ ] Minimal runbook in `docs/`: how to roll back, how to push a SW update, how to reproduce + triage a
      report (there's no live log, so a repro recipe is the incident tool).

---

## Phase 11 — Capacitor native store wrap (post-v1)

> Same web build, native shell. Removes iOS storage eviction (native storage). Adds store-review surface.

- [ ] Capacitor added; `npx cap add ios` / `android`; web `dist` synced (`npx cap sync`).
- [ ] Native storage path replaces/augments IndexedDB so progress can't be evicted (spec §211).
- [ ] iOS: bundle id, signing (P12 + provisioning profile + App Store Connect API key), `Info.plist`
      privacy strings, **Kids Category** review requirements (no third-party analytics/ads — already true).
- [ ] Android: applicationId, `key.properties` + Gradle signing, **Designed for Families** program,
      **Data safety** form = "no data collected," target API level current.
- [ ] App icons / splash for both platforms; orientation; safe-area handled in the wrapped webview.
- [ ] Deep-link / universal-link config if used; otherwise none.
- [ ] Store listings: screenshots (tablet), age rating, privacy policy URL, support contact.
- [ ] TestFlight / Play internal-testing build verified on real devices before submission.

---

## Phase 12 — Release management & docs (G2, doc-currency)

- [ ] Semver bump + git tag + `CHANGELOG.md` updated.
- [ ] `CLAUDE.md` updated: milestone state, hosting target + URL, deploy command, new `docs/` artifacts,
      any dependency additions (PixiJS, Howler, vite-plugin-pwa, Playwright, axe).
- [ ] Run the lifecycle audit and confirm gaps closed:
      ▶ `node "C:\Users\tyler\.claude\scripts\audit_lifecycles.mjs" --project "E:\source\repos\Apps\Mathlings"`
- [ ] Domain `README.md`s reflect current responsibilities.
- [ ] This checklist updated with any new gate discovered during the deploy.

---

### Quick gate summary (the must-not-skip set for a public child-facing web launch)

1. Phase 0 blockers closed (engine correct — no server hotfix exists).
2. Phase 1 green: typecheck + full suite + Playwright + axe zero-serious.
3. Phase 3 PWA installable + offline verified.
4. Phase 4 accessibility verified (it's a non-negotiable, not polish).
5. Phase 5 privacy re-verified live: zero network egress for child data.
6. Phase 7 HTTPS + locked CSP + correct SW cache headers.
7. Phase 8 smoke pass on the real production URL across desktop/iPad/Android.
8. Phase 10 rollback + SW kill-switch drilled (your only remediation channel).
