# settings/

App-level preferences and their persistence.

## Files

| File | Responsibility |
|---|---|
| `settings.ts`, `settings.test.ts` | `Settings` model + `DEFAULT_SETTINGS`, Zod `settingsSchema`, and `loadSettings`/`saveSettings` against the `settings` object store (key `appSettings`). |
| `SettingsView.tsx`, `SettingsView.test.tsx` | Presentational panel: three `role="switch"` toggles + a Done button. Owns no state/persistence; the shell passes `settings` and handles `onChange`/`onBack`. |

## Model

```ts
interface Settings { calmMode: boolean; reducedMotion: boolean; audio: boolean }
```

- **`calmMode`** / **`reducedMotion`** are app-level overrides layered on top of the OS
  `prefers-reduced-motion` signal — `DEFAULT_SETTINGS.playMotion` defaults `true` so desktop/Windows
  accessibility flags do not unexpectedly freeze animated habitats unless the user turns on
  in-app `reducedMotion` or `calmMode` (or switches off `playMotion`).

## Progress Log

### 2026-12-29
- Mounted Echo the Parrot (`data-testid="settings-echo"`, `data-animal="echo"`) beside the Sound switch in `SettingsView.tsx` so all 67 cast animals are live inside the app.

### 2026-12-28
- Updated `DEFAULT_SETTINGS.playMotion` and schema fallback in `settings.ts` to `false` so operating-system `prefers-reduced-motion` is honored by default while keeping the opt-in "Play animations" switch on reduced-motion devices (`settings.test.ts`, `SettingsView.test.tsx`).

### 2026-12-10
- Set `DEFAULT_SETTINGS.playMotion = true` and updated `settings.ts` JSDoc (`SettingsView.test.tsx`, `settings.test.ts`) so devices with OS `prefers-reduced-motion` play habitat animations by default while preserving in-app `reducedMotion` / `calmMode` switches.
- **`audio`** gates narration and sound effects.
- **`music`** / **`musicVolume`** and **`effects`** / **`effectsVolume`** (2026-11-29, `docs/plans/specs/audio-music-sfx.md`
  section 2.4): music and nature sounds, and sound effects, each on/off with a 0..1 level under the master
  `volume`, separate from the narration. Defaults: on, 0.6 and 0.8. Older records load with these defaults
  (`.catch` in the schema; no database version change) and the salvage path keeps each field that is valid on
  its own. `soundLevels(settings)` gives the sound engine its effective bus levels (0 while `audio` is off).
  The rows (`toggle-music`, `music-quieter`, `music-louder`, `music-level`; the same for `effects`) show only
  while the soundscape is available (`soundscapeAvailable`; core/constants.ts `SOUNDSCAPE_FEATURE_ENABLED` or the
  grown-up's `?soundscape=1` preview), are disabled with "Turn Sound on first." while Sound is off, and call
  `onPreview` after a change so the grown-up hears the new level.

`loadSettings` validates the persisted record with `safeParse`; missing or invalid data falls
back to `DEFAULT_SETTINGS`, and a partial/legacy record has its individually-valid boolean
fields merged over the defaults (so a one-field-bad record never wipes the others).

## Contract

The view is pure (see `docs/superpowers/plans/2026-05-29-m4-view-contracts.md`): it renders from
props and reports interactions via callbacks. DOM hooks the shell + tests depend on:

- container `data-testid="settings"`
- `data-testid="toggle-calm" | "toggle-reduced-motion" | "toggle-audio"`, each `role="switch"`
  with `aria-checked` mirroring the field
- `data-testid="settings-back"` (accessible name matches `/back|done/i`) → `onBack`

Each toggle calls `onChange` with the **full next `Settings`** object (one field flipped).

## Depends on

`persistence/db` (DB type + `getSetting`/`putSetting`), `zod`. No coupling to mastery or content.
