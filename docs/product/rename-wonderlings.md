# Rename: Mathlings becomes Wonderlings (2026-12-26)

Tyler (2026-12-26): *"Rename mathings to Wonderlings everywhere and again I all sprites to be being generated right now regarding all animals and their activities using godot 4"*.

This page records what the rename changed, what it deliberately left as `mathlings` and why, and the
steps that need Tyler or another system before the old name is gone everywhere.

## What changed

- **Every tracked text file** (110 files): a case-preserving replace of `Mathling(s)` with `Wonderling(s)`,
  including identifiers: `WonderlingsDB`, `openWonderlingsDB`, `upgradeWonderlingsDB`, `WONDERLINGS`,
  `Wonderling`, `wonderlingForSkill`, `earnedWonderlings`, `guideForWonderling`, `wonderlingIds`.
- **What the child and grown-up see:** the land is "Wonderlings Jungle" (`story/lands.ts`, the map title in
  `worldmap/WorldMapView.tsx`), the World map title is "The Wonderlings World" (`WORLD_TITLE` in
  `world/WorldView.tsx`), the collectible creatures are Wonderlings (`rewards/catalog.ts`), the glossary
  term is `wonderling` (`story/terms.ts`), the story copy says Wonderlings.
- **App names (display only):** browser tab title and `apple-mobile-web-app-title` (`index.html`), the PWA
  manifest `name`/`short_name` (`vite.config.ts`), Capacitor `appName` (`capacitor.config.ts`), Android
  `app_name`/`title_activity_main` (`android/app/src/main/res/values/strings.xml`), iOS `CFBundleDisplayName`
  (`ios/App/App/Info.plist`), the npm package name (`package.json`, `package-lock.json`), the Godot project
  name and Windows export (`godot/project.godot`, `builds/windows/Wonderlings.exe`).
- **Files renamed:** `public/wonderlings-icon-{192,512}.png`; `docs/superpowers/plans/2026-05-28-wonderlings-m1-foundation.md`,
  `docs/superpowers/plans/2026-05-28-wonderlings-m2-first-playable.md`, `docs/superpowers/specs/2026-05-28-wonderlings-design.md`.
- **Downloads:** a backup is saved as `wonderlings-backup.json` (`shell/App.tsx`); the APK download header
  names the file `Wonderlings.apk` (`firebase.json`). Restore takes any `.json` file whatever its name
  (`parent/ParentArea.tsx` `accept=".json,application/json"`), so old `mathlings-backup.json` files still restore.
- **Research data:** the JSON keys `why_for_mathlings` became `why_for_wonderlings`
  (`docs/research/2026-10-15-landscape.json`, read by `notebooks/research_landscape.py`, updated to match) and
  `fit_for_mathlings` became `fit_for_wonderlings` (`docs/product/expansion-research.json`, read by no code).
- **Docs:** the open question "Decide public product name" is marked decided in
  `docs/product/expansion-plan.md` (question 1) and `docs/product/world-design.md` (item 7).

- **Godot save renamed, old save copied once:** the Godot build now saves to `user://wonderlings_save.json`
  (`SAVE_PATH` in `godot/scripts/game.gd`). `load_game` first calls `migrate_legacy_save`: when no new save
  exists it copies the first readable old save it finds, `user://mathlings_save.json` (old file name in the new
  folder) or `app_userdata/Mathlings/mathlings_save.json` (old file in the old project folder beside it), to the
  new path, once. It never deletes the old file. Keep `LEGACY_SAVE_NAME`, `LEGACY_USER_DIR` and the migration:
  they are how returning Godot players keep their progress, not dead code.

Unchanged on purpose: Tyler's quoted words keep what he literally said (the two "Mathlings jungle" quotes in
`CLAUDE.md`), and the historical APK file names already on the Drive (`Mathlings-family-test-2026-11-02*.apk`
in `docs/deployment/family-test.md`).

## Deliberately kept as `mathlings`

| Kept | Where | Why | What would break if renamed |
|---|---|---|---|
| IndexedDB name `"mathlings"` | `persistence/db.ts` `DB_NAME`; `deleteDB("mathlings")` / `openDB(..., "mathlings", ...)` in tests | The database name is the key every saved game lives under | A new name opens an empty database: every child's mastery, rewards, name and recording would be left behind in the old one |
| App id `com.lundeenlabs.mathlings` and the Java package path `android/app/src/main/java/com/lundeenlabs/mathlings/` | `capacitor.config.ts`, `android/`, `ios/` | The store identity of the app | Google Play and the App Store treat a new id as a new app: installed copies never update, reviews and the listing do not carry over, and on-device data stays with the old app |
| Android key alias `"mathlings"` | `android/app/build.gradle` `keyAlias` | The name of the key inside the existing keystore | Release signing fails (no such alias); a new key cannot update installs signed with the old one |
| Keystore env vars `MATHLINGS_ANDROID_KEYSTORE_*` and `mathlings-upload.jks` | `android/app/build.gradle`, `docs/deployment/family-test.md`, Tyler's secrets | Names set on Tyler's machine and in `Tools/dotfiles/secrets` | The release build stops finding the keystore and password |
| Firebase project id `lundeen-labs-mathlings` and its `*.web.app` sites | `.firebaserc`, `scripts/mobile/deploy-family.mjs`, docs | Firebase project ids cannot be renamed | Deploys go to a project that does not exist; links already shared with family stop working |
| GitHub repo `lundeen-labs/Mathlings` and links to it | docs, `docs/agent-work-log.md` | Tyler's decision: leave the repo name alone | Nothing until the repo is renamed (GitHub redirects old links) |
| Local folder `E:/source/repos/Apps/Mathlings` | `CLAUDE.md`, `README.md`, docs, `docs/research/2026-10-15-landscape.json` source paths | That is where the checkout lives on Tyler's PC | Commands in the docs would point at a folder that does not exist |
| Google Drive folder `gdrive:Mathlings` | `docs/deployment/family-test.md` | The real folder holding the family-test APKs (new uploads are named `Wonderlings-family-test-<date>.apk` inside it) | `rclone` uploads and share links would miss |
| Zoho project name "Mathlings (JE-25)" | `CLAUDE.md`, `docs/architecture/adr-mobile-companion.md`, `docs/product/mobile-companion.md` | The name of the project in the Adorn portal today | Searches for tasks (`MA1-T`, `MA2-T`) would not find the project |

## Steps that need Tyler or another system

1. **GitHub repo rename (optional).** Renaming `lundeen-labs/Mathlings` to `lundeen-labs/Wonderlings` is done
   in the repo's settings. GitHub redirects old URLs and git remotes, but then update the links in docs,
   `git remote set-url origin`, and any Dependabot or Lighthouse CI settings that name the repo.
2. **Store app id.** Keep `com.lundeenlabs.mathlings`. Only the display name changed; the store listing title is
   edited in Play Console and App Store Connect. A new id would publish a separate app.
3. **Firebase.** The project id cannot change. A hosting site named for Wonderlings
   (`firebase hosting:sites:create <name>`) plus a deploy target in `firebase.json` would give a new URL; the old
   `lundeen-labs-mathlings.web.app` keeps serving until it is taken down. Optional.
4. **Recorded narration.** Clips for lines that now say "Wonderlings" need the next GPU narration render
   (`npm run narration:build` on the PC). Until then those lines play in the on-device voice. The list is below.
5. **Google Drive folder.** Rename `gdrive:Mathlings` in Drive if wanted, then update the `rclone` lines in
   `docs/deployment/family-test.md`. Existing share links keep working after a rename.
6. **Keystore env vars.** Rename `MATHLINGS_ANDROID_KEYSTORE_*` (and the `.jks` file name) on Tyler's machine,
   in `Tools/dotfiles/secrets` and in `android/app/build.gradle` together, or leave them. The key alias inside
   the keystore stays `mathlings` either way unless the keystore is re-made, which would break updates.
7. **Zoho project name.** Rename "Mathlings (JE-25)" in the Adorn portal if wanted, then the three doc mentions.
8. **Local folder.** Renaming `E:/source/repos/Apps/Mathlings` is Tyler's choice; then update the paths in
   `CLAUDE.md`, `README.md`, the chibi repaint docs and `docs/deployment-checklist.md`. Close every running
   session and queue (the chibi repaint queue writes its manifest under the repo) first.
9. **e2e snapshot re-baseline.** The World-map screenshots show the title "Wonderlings Jungle"
   (`worldmap/WorldMapView.tsx`), so `e2e/visual.spec.ts-snapshots/world-map-*-{linux,win32}.png` (4 files) need
   `npm run e2e:update` on Windows and in the Linux Playwright container. `activity-*.png` show no title.
   No e2e test asserts the old name as text. **2026-12-27:** the two Linux files are re-baselined (ab89be10, on
   the integration branch; they also show the new button icons and places). The two win32 files,
   `world-map-{desktop-chromium,ipad-landscape}-win32.png`, still show main's old map and need
   `npm run e2e:update -- visual` on Tyler's PC.

## Narration lines to re-record

Nine lines say "Wonderlings" now and have no recorded clip until the next GPU narration render
(`npm run narration:build` on the PC). Until then they play in the on-device voice. `audio/lines.test.ts`
("the rename batch is only the Wonderlings signposts and the narrator's prologue") pins this batch.

| Speaker | Kind | Line |
|---|---|---|
| bluebell | world | This way to Wonderlings Jungle, for math! |
| dash | world | This way to Wonderlings Jungle, for math! |
| dottie | world | This way to Wonderlings Jungle, for math! |
| shelly | world | This way to Wonderlings Jungle, for math! |
| narrator | story | Hello, explorer! A big storm blew the Wonderlings out of the sky. They are hiding all over the jungle. Atlas needs help. Then a Wonderling can come home! Tap Tower Cliffs to help! |
| narrator | story | Hello, explorer! A big storm blew the Wonderlings out of the sky. They are hiding all over the jungle. Beaker needs help. Then a Wonderling can come home! Tap Banana Grove to help! |
| narrator | story | Hello, explorer! A big storm blew the Wonderlings out of the sky. They are hiding all over the jungle. Pixel needs help. Then a Wonderling can come home! Tap Seesaw River to help! |
| narrator | story | Hello, explorer! A big storm blew the Wonderlings out of the sky. They are hiding all over the jungle. Rhythm needs help. Then a Wonderling can come home! Tap Lily Pond to help! |
| narrator | story | Hello, explorer! A big storm blew the Wonderlings out of the sky. They are hiding all over the jungle. Every friend helps a Wonderling come home! |
