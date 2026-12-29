/**
 * Lazy module loaders for all 28 manipulatives (14 existing Math, 6 new Math,
 * 6 Reading, and 2 Science). Extracted from `shell/App.tsx` to respect SRP ceilings
 * and keep the initial app entry bundle small.
 */

import { type ComponentType, createElement, lazy, Suspense } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { registerRenderer } from "../player/registry";

type RendererLoader = () => Promise<{ default: ComponentType<RendererProps> }>;

export const RENDERER_LOADERS = {
  // Existing 14 Math manipulatives
  ten_frame_build: () => import("../manipulatives/TenFrame"),
  number_line_jump: () => import("../manipulatives/NumberLine"),
  make_ten: () => import("../manipulatives/MakeTen"),
  base_ten_compose: () => import("../manipulatives/BaseTenBlocks"),
  balance_equation: () => import("../manipulatives/BalanceScale"),
  compare_quantity: () => import("../manipulatives/Counters"),
  fact_recall: () => import("../manipulatives/FactRecall"),
  number_path: () => import("../manipulatives/NumberPath"),
  bar_model: () => import("../manipulatives/BarModel"),
  add_three: () => import("../manipulatives/AddThree"),
  pattern_strip: () => import("../manipulatives/PatternStrip"),
  sort_bins: () => import("../manipulatives/SortBins"),
  number_bond: () => import("../manipulatives/NumberBond"),
  quick_look: () => import("../manipulatives/QuickLook"),
  // New 6 Math manipulatives
  clock_time: () => import("../manipulatives/ClockTime"),
  shape_forge: () => import("../manipulatives/ShapeForge"),
  array_grid: () => import("../manipulatives/ArrayGrid"),
  fraction_bar: () => import("../manipulatives/FractionBar"),
  coin_tray: () => import("../manipulatives/CoinTray"),
  coordinate_grid: () => import("../manipulatives/CoordinateGrid"),
  // New 6 Reading manipulatives (zero microphone)
  rhyme_match: () => import("../manipulatives/RhymeMatch"),
  syllable_drum: () => import("../manipulatives/SyllableDrum"),
  sound_sort: () => import("../manipulatives/SoundSort"),
  sound_boxes: () => import("../manipulatives/SoundBoxes"),
  word_build: () => import("../manipulatives/WordBuild"),
  sentence_build: () => import("../manipulatives/SentenceBuild"),
  // New 2 Science inquiry manipulatives
  science_lab: () => import("../manipulatives/ScienceLab"),
  science_sort: () => import("../manipulatives/ScienceSort"),
} satisfies Record<Activity["type"], RendererLoader>;

/** Wrap a lazy board import in a quiet Suspense boundary. */
function lazyRenderer(load: RendererLoader): ComponentType<RendererProps> {
  const Board = lazy(load);
  return function LazyBoard(props: RendererProps) {
    return createElement(Suspense, { fallback: null }, createElement(Board, props));
  };
}

let registered = false;

/** Register all 28 activity renderers once into the player registry. */
export function registerAllRenderers(): void {
  if (registered) return;
  registered = true;
  for (const [type, load] of Object.entries(RENDERER_LOADERS)) {
    registerRenderer(type as Activity["type"], lazyRenderer(load));
  }
}

/** Prefetch board chunks during browser idle time so opening an activity stays instant. */
export function warmRenderers(): void {
  const warm = () => {
    void import("../player/ActivityPlayer").catch(() => {});
    for (const load of Object.values(RENDERER_LOADERS)) {
      void load().catch(() => {});
    }
  };
  if (typeof window === "undefined") return;
  if ("requestIdleCallback" in window) window.requestIdleCallback(warm, { timeout: 4000 });
  else setTimeout(warm, 1500);
}
