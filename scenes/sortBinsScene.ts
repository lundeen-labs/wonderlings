/**
 * Scene builder for Toucan Treetops' sort bins. The pile lies on the branch at the top; under it hang
 * the baskets (a sort: one per kind, each labelled with its picture and its word) or sit the hungry
 * chicks' nests (a match: one nest per chick, one item each).
 *
 * A basket holds every piece the pile has (pieces settle in rows inside it); a chick's nest holds one.
 * A tap puts a pile piece in the first basket or the next hungry chick; a drag or the keyboard puts
 * it in any basket or nest.
 *
 * The counting half of the task (how many in each basket, how many the chicks were given) is answered
 * on the board's fruit tiles, outside the scene, so `deriveAnswer` reads the counts through
 * `counts()`: the renderer hands it the tiles' current values (null = not given yet). The answer is
 * the `sort` shape `gradeAnswer` checks: the pieces in each bin, in bin order, and those counts.
 *
 * Tiers: the pictorial tier draws the same scene as plain marks (75% size) in plain boxes and spots.
 */

import type { Activity, CpaLevel, TreetopPiece } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Entity, type Scene, type SnapTarget, createScene } from "../interaction/scene";
import { PIECE_WORDS } from "../core/treetops";
import { markSize } from "./tier";

/** A pile piece's drawn size (scene px). */
export const SORT_PIECE = 50;
/** Pile pieces in one row. */
const PILE_PER_ROW = 5;
const PILE_PITCH = 66;
/** A basket's drawn size: three pieces across, up to three rows. */
export const BASKET = { w: 178, h: 132 } as const;
const BASKET_GAP = 36;
/** A chick's nest. */
const NEST = 72;
const NEST_PITCH = 90;
const TOP = 36;

type Sort = Extract<Activity, { type: "sort_bins" }>;

function asSort(activity: Activity): Sort {
  if (activity.type !== "sort_bins") throw new Error(`buildSortBinsScene received a ${activity.type} activity`);
  return activity;
}

function named(piece: TreetopPiece, _level: CpaLevel, many = false): string {
  const words = PIECE_WORDS[piece];
  return many ? words.many : words.one;
}

/** The width of the row of baskets or nests, which the pile is centred over. */
export function binsWidth(activity: Activity): number {
  const s = asSort(activity);
  return s.mode === "sort" ? s.bins.length * BASKET.w + (s.bins.length - 1) * BASKET_GAP : (s.bins.length - 1) * NEST_PITCH + NEST;
}

export function buildSortBinsScene(activity: Activity, level: CpaLevel, counts: () => readonly (number | null)[] = () => []): Scene {
  const s = asSort(activity);
  const tier = level === "concrete" ? "concrete" : "pictorial";
  const size = markSize(SORT_PIECE, tier);
  const width = binsWidth(activity);
  const entities = new Map<string, Entity>();
  const snaps: SnapTarget[] = [];

  // The pile, centred over the bins, in rows of five.
  const perRow = Math.min(PILE_PER_ROW, s.items.length);
  const pileLeft = width / 2 - ((perRow - 1) * PILE_PITCH) / 2;
  const seen = new Map<TreetopPiece, number>();
  s.items.forEach((piece, i) => {
    const n = (seen.get(piece) ?? 0) + 1;
    seen.set(piece, n);
    const id = `item-${i}`;
    entities.set(id, {
      id,
      kind: "counter",
      pos: { x: pileLeft + (i % PILE_PER_ROW) * PILE_PITCH, y: TOP + Math.floor(i / PILE_PER_ROW) * PILE_PITCH },
      shape: { type: "rect", w: size, h: size },
      draggable: true,
      occupies: null,
      a11yLabel: `${named(piece, level)} ${n}`,
      tabIndexOrder: i,
      data: { piece },
    });
  });
  const pileBottom = TOP + (Math.ceil(s.items.length / PILE_PER_ROW) - 1) * PILE_PITCH + size / 2;

  if (s.mode === "sort") {
    // The labelled baskets hang below the pile (their labels need ~50 px over the rim).
    const y = pileBottom + 70 + BASKET.h / 2;
    s.bins.forEach((kind, i) => {
      snaps.push({
        id: `bin-${i}-${kind}`,
        pos: { x: BASKET.w / 2 + i * (BASKET.w + BASKET_GAP), y },
        radius: Math.round(BASKET.w * 0.6),
        capacity: s.items.length,
        occupants: [],
        accepts: ["counter"],
        a11yLabel: `${named(kind, level, true)} basket`,
        size: { w: BASKET.w, h: BASKET.h },
      });
    });
  } else {
    // One nest per hungry chick, in a row below the pile.
    const y = pileBottom + 30 + NEST;
    s.bins.forEach((kind, i) => {
      snaps.push({
        id: `bin-${i}-${kind}`,
        pos: { x: NEST / 2 + i * NEST_PITCH, y },
        radius: Math.round(NEST * 0.7),
        capacity: 1,
        occupants: [],
        accepts: ["counter"],
        a11yLabel: `chick ${i + 1}`,
        size: { w: NEST, h: NEST },
      });
    });
  }

  const deriveAnswer = (scene: Scene): Answer => {
    const bins = scene.snaps
      .filter((sn) => sn.id.startsWith("bin-"))
      .sort((a, b) => Number(a.id.split("-")[1]) - Number(b.id.split("-")[1]))
      .map((sn) =>
        sn.occupants.flatMap((id) => {
          const p = scene.entities.get(id)?.data?.piece;
          return typeof p === "string" ? [p] : [];
        }),
      );
    return { kind: "sort", bins, counts: [...counts()] };
  };

  return createScene({ entities, snaps, allowPan: false, deriveAnswer });
}
