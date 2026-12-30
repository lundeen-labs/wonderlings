# Game UI, Sprites & Stage Presentation

Contains the visual game chrome, manipulative stage wrappers, palette tokens, physics hooks, and static pre-rendered WebP piece helpers (`public/sprites/pieces/`).

## Inventory

- **Stage & Chrome**: `Stage.tsx`, `Stage.test.tsx`, `DoneButton.tsx`, `FruitCounter.tsx`, `PagedGrid.tsx`, `boardFit.ts`, `viewport.ts`, `stationLabels.ts`, `stationLabels.test.ts`, `usePwaInstall.ts`, `usePwaInstall.test.tsx`, `InstallAppButton.tsx`, `guides.ts`, `guides.test.ts`, `placeThemes.ts`, `placeThemes.test.ts`, `story.ts`, `storyExtra.ts`, `particles.ts`, `palette.ts`, `palette.test.ts`, `usePhysics.ts`, `usePhysics.test.tsx`, `game.test.ts`
- **Piece, Area & Environment Art**: `art.tsx`, `boards.tsx`, `bondSnapArt.tsx`, `padArt.tsx`, `gardenArt.tsx`, `garden.test.ts`, `gardenStory.ts`, `rocksArt.tsx`, `hammockArt.tsx`, `areaStory.ts`, `jungleAreas.test.ts`, `treetops.tsx`, `treetops.test.tsx`, `treetopsStory.ts`, `octopusCave.ts`, `octopusCave.test.ts`, `reef.test.ts`, `jungle.css`, `octopusCave.css`, `pieceSprites.tsx`, `pieceSprites.test.tsx`, `areaSprites.tsx`, `gardenSprites.ts`, `treetopsSprites.ts`, `caveArt.tsx`, `piece-sprites/`
- **Subdomains**: `characters/` (sprites, state machine, LRU frame cache, backstories, roster), `environment/` (`SpriteLoop`), `physics/` (`world.ts`, `clock.ts`, `lever.ts`, `ballistic.ts`)

## Tried, Superseded & Do-Not-Duplicate

- **Runtime 3D / Blender Art Generation (Retired 2026-12-09 / 2026-12-10)**: Replaced Blender piece-build doc references across `pieceSprites.tsx`, `areaSprites.tsx`, `gardenSprites.ts`, `caveArt.tsx`, and `treetopsSprites.ts` with direct references to static pre-rendered WebP piece assets under `public/sprites/pieces/` (`sprites/pieces/**/*.webp` precache). Do not couple game rendering to Blender scripts.

## Progress Log

### 2026-12-29
- Hid Seesaw River's idle dashed drop-zone outline in `art.tsx` (`strokeOpacity={hot ? 0.7 : 0}`) so only active drag-over highlights appear over the painted log seesaw.
- Made `.bubble-pop` (`160 ms`, `0.78 -> 1` opacity) and `.praise-rise` (`180 ms`, `0.8 -> 1` opacity) instantly legible in `jungle.css`, toned down idle dashed outlines in `art.tsx` (`river`) and `bondSnapArt.tsx` (`hammock`), replaced `treetops.tsx` `Canopy`'s opaque mint box with a soft translucent sunlit wash, and moved `hammock_hollow`'s host side to `"l"` in `placeThemes.ts` so Zen stands on the left mossy bank.
- Resolved `Stage.tsx`'s fit box via `fitBox?.current ?? el.closest('[data-testid="board"]')` and coalesced `ResizeObserver` refits through `requestAnimationFrame` so shrinking fit-boxes after hints always recalculate board scale cleanly, and tightened `DoneButton.tsx` narrow vertical padding.
- Added `placeThemes.ts` and `placeThemes.test.ts` covering all 64 open places across 14 lands with environment palettes, host placement, and item/container copy; fixed cross-place `guides.ts`, `story.ts`, `storyExtra.ts`, `gardenStory.ts`, `treetopsStory.ts`, and `padArt.tsx` leaks (including `balance_bay` river vs `clam`, `shell_beach` singular/plural, `number_meadow`, `kite_ridge`, `aurora_pond`, `balloon_port`, `pine_hollow`, `termite_towers`, `star_bridge`, `cloud_meadow`, `oasis`, `switchback_trail`, `moon_garden`, and `digraph_docks`).
- Wired pre-rendered WebP piece sprites (`banana`, `coconut`, `bamboo`, `stone`, `shell`) into `art.tsx`, added 7 biome piece skins (`date`, `pinecone`, `pod`, `snowball`, `star_crystal`, `lantern`, `raindrop`), made Jungle slots/frames translucent (`boards.tsx`), and removed dead generic `RiverBed`/`WovenPan`/`PixelOnLog` exports.

### 2026-12-28
- Added `storyExtra.ts` (`CONCRETE_NOUN` covering every `PieceSkin`, plus `storyExtraFor` and `praiseExtraFor` with short process praise across all 14 new Math, Reading, and Science activity types), updated `guides.ts` and `story.ts` exhaustively for all 28 activity types (including `*`/`/` facts, `judge` balance, hundreds/decimals base-ten), raised `MAX_PARTICLES` to `400` (`particles.ts`), emitted `LAND_PUFF` splashes on `NumberLine` hops (`physics/world.ts`), and added `data-wiggle` press feedback (`DoneButton.tsx`).
- Added `PHONE_SCREEN_QUERY` / `usePhoneScreen` (`viewport.ts`), pure deterministic collision-free phone label layout helpers (`stationLabels.ts`, `stationLabels.test.ts`, accounting for the global `56px` button minimum width/height in `toLabelOffset`), and installable Progressive Web App hooks/UI (`usePwaInstall.ts`, `usePwaInstall.test.tsx`, `InstallAppButton.tsx`).
- Guarded `deferred.prompt()` and `deferred.userChoice` in `usePwaInstall.ts` with `try/catch/finally` so dismissed or rejected install prompts clear stale events cleanly.

### 2026-12-27
- Removed the Banana Grove `layout: "chain"` `"barrel of monkeys"` prompt/praise override in `story.ts` so vertical banana baskets always ask for bananas (matching the rendered bananas and baskets), and updated Atlas's backstory in `characters/backstories/groupA.ts` to `"young bamboo shoots"`.
- Replaced Atlas the Gorilla's acorns/nuts with illustrated young bamboo shoots (`BambooShoot` / `shoot` skin in `art.tsx` and `story.ts`, `"bamboo shoot"` accessible labels and copy), unified concrete and pictorial spoken prompts & praise across `story.ts`, `gardenStory.ts`, `areaStory.ts`, `octopusCave.ts`, and `treetopsStory.ts` (zero worksheet `"dots"`/`"sticks"`/`"chart"`/`"boxes"` copy below `abstract`), removed dead generic-shape code (`dot`/`stick`/`square`/`pin` cases in `art.tsx`, `PieceMark` in `treetops.tsx`, `ttmark-` in `treetopsStory.ts`), and strengthened the pictorial `BalanceScale` assertion in `Stage.test.tsx`.
- Replaced all remaining generic pictorial skins, slots, and markers across `art.tsx` (removed `PictorialSnapArt` and `starPath`; `MarkerPiece` now renders habitat-themed banana/coconut/shell/bubble items), `story.ts` (removed generic dot/square/stick/pin fallback and `monkey` chain override), `Stage.tsx` (always `pictorial={false}` on slot art, removed temporary `themedSlots` opt-in), `boards.tsx` (removed unused `MonkeyBranch`), `caveArt.tsx` (removed `ChartCell`, pearls on step buttons), `gardenArt.tsx`, `gardenStory.ts`, `hammockArt.tsx`, `bondSnapArt.tsx`, `rocksArt.tsx`, `treetops.tsx`, `treetopsStory.ts`, and `FruitCounter.tsx`.

### 2026-12-25
- Upgraded `PagedGrid.tsx` page-turner arrows from 56 px Unicode glyphs to 64 px buttons with crisp 28 px bold SVG chevrons.

### 2026-12-10
- Cleaned the remaining Blender pipeline doc comment in `treetopsSprites.ts`, wired unmount prefetch cancellation in `characters/Character.tsx` and `environment/SpriteLoop.tsx`, and upgraded `characters/registry.ts`.

### 2026-12-09
- Updated sprite doc comments (`pieceSprites.tsx`, `areaSprites.tsx`, `gardenSprites.ts`, `caveArt.tsx`) to reflect static pre-rendered WebP assets and piece-only PWA precaching after retiring Blender.
