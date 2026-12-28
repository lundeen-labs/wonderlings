/**
 * Scene builder for Palette's pattern strip (Toucan Treetops). Palette's pattern sits in her own
 * nests on the branch (filled, fixed); the child's empty nests follow it on the branch (`extend`) or
 * hang on a branch of their own below it (`copy`, one under each model piece; `unit`, the part that
 * repeats, under the middle). A growing pattern is a staircase: each group on its own branch, one
 * nest longer than the branch above, and the child's group on the next branch down. A tray of pieces lies under the branches, kind by kind: one
 * more of each kind than the answer needs, so there is always a choice to make.
 *
 * Every nest holds one piece. A tap puts a tray piece in the next empty nest (reading order), so a
 * child can build the pattern by tapping the pieces in order; a drag or the keyboard puts it in any
 * nest. Palette's nests are named with the piece in them ("Palette's nest 3: berry"), so a screen
 * reader hears the pattern too.
 *
 * deriveAnswer reads the child's nests in order, the piece in each or "" for an empty one: the
 * `sequence` answer `gradeAnswer` compares with the item's `answer`.
 *
 * Tiers: concrete pieces are story pieces; pictorial pieces are the same moves drawn as plain marks
 * (75% size); the abstract tier is the same board with each piece a letter tile (A, B, C).
 */

import type { Activity, CpaLevel, TreetopPiece } from "../core/types";
import type { Answer } from "../player/kernel";
import { type Entity, type Scene, type SnapTarget, createScene } from "../interaction/scene";
import { growthRuns, PIECE_WORDS, patternLetters } from "../core/treetops";
import { markSize } from "./tier";

/** A story piece's drawn size (scene px). */
const PATTERN_PIECE = 52;
/** Centre-to-centre distance of two nests on the branch (and two tray pieces). */
const PITCH = 68;
/** Nests in one stretch of branch before it wraps to the next. */
const PER_ROW = 10;
/** Tray pieces in one row. */
const TRAY_PER_ROW = 8;
/** Extra room between two kinds in the tray, so each kind reads as its own little pile. */
const KIND_GAP = 20;
/** A nest's drawn size. */
const NEST = 60;
/** Distance between two branch rows. */
const ROW_GAP = 92;
const LEFT = 44;
const TOP = 40;

type Strip = Extract<Activity, { type: "pattern_strip" }>;
type Point = { x: number; y: number };

function asStrip(activity: Activity): Strip {
  if (activity.type !== "pattern_strip") throw new Error(`buildPatternStripScene received a ${activity.type} activity`);
  return activity;
}

/** How a piece is named at a tier: always its real themed piece below abstract, or "letter A" on abstract. */
function named(piece: TreetopPiece, level: CpaLevel, letters: Map<TreetopPiece, string>): string {
  if (level === "abstract") return `letter ${letters.get(piece) ?? "A"}`;
  return PIECE_WORDS[piece].one;
}

/** Where everything on a pattern board stands. */
export interface PatternLayout {
  shown: Point[];
  slots: Point[];
  tray: { piece: TreetopPiece; pos: Point }[];
  /** Each stretch of branch: its height and its two ends. */
  branches: { y: number; x0: number; x1: number }[];
  /** The board's width and height (scene px), for the canopy behind it. */
  width: number;
  height: number;
}

/** Lay out a pattern board: Palette's nests, the child's nests, the branches and the tray. */
export function patternLayout(activity: Activity): PatternLayout {
  const s = asStrip(activity);
  const together = s.mode === "extend"; // the child's nests carry on along Palette's branch
  const kinds = [...new Set(s.unit)];
  const supply = kinds.map((piece) => ({ piece, n: s.answer.filter((p) => p === piece).length + 1 }));
  const trayCount = supply.reduce((n, k) => n + k.n, 0);
  const trayRows = trayCount > TRAY_PER_ROW ? 2 : 1;
  const runs = s.mode === "grow" ? (growthRuns(s.shown, s.unit) ?? []) : [];
  const stripCols = s.mode === "grow" ? s.answer.length : Math.min(PER_ROW, together ? s.shown.length + s.answer.length : s.shown.length);
  const trayCols = Math.ceil(trayCount / trayRows);
  const span = Math.max((stripCols - 1) * PITCH, (trayCols - 1) * PITCH + (kinds.length - 1) * KIND_GAP); // the widest row
  const width = span + 2 * LEFT;
  const stripLeft = LEFT + (span - (stripCols - 1) * PITCH) / 2;
  const at = (i: number, top: number, left = stripLeft): Point => ({ x: left + (i % PER_ROW) * PITCH, y: top + Math.floor(i / PER_ROW) * ROW_GAP });

  // A growing pattern: group g on row g, every row starting at the left (a staircase).
  const groupAt = (i: number): Point => {
    let left = i;
    for (let g = 0; g < runs.length; g++) {
      if (left <= runs[g]) return { x: stripLeft + left * PITCH, y: TOP + g * ROW_GAP };
      left -= runs[g] + 1;
    }
    return { x: stripLeft, y: TOP };
  };
  const shown = s.shown.map((_, i) => (s.mode === "grow" ? groupAt(i) : at(i, TOP)));
  const shownRows = s.mode === "grow" ? runs.length : Math.ceil((together ? s.shown.length + s.answer.length : s.shown.length) / PER_ROW);
  const childTop = TOP + shownRows * ROW_GAP;
  const slots = together
    ? s.answer.map((_, i) => at(s.shown.length + i, TOP))
    : s.mode === "copy" || s.mode === "grow"
      ? s.answer.map((_, i) => at(i, childTop)) // under each model piece, or the next step of the staircase
      : s.answer.map((_, i) => at(i, childTop, LEFT + (span - (s.answer.length - 1) * PITCH) / 2)); // the part that repeats, centred
  const nestRows = together ? shownRows : shownRows + Math.ceil(s.answer.length / PER_ROW);
  const branches: PatternLayout["branches"] = [];
  for (let r = 0; r < nestRows; r++) {
    const y = TOP + r * ROW_GAP;
    const xs = [...shown, ...slots].filter((p) => p.y === y).map((p) => p.x);
    branches.push({ y, x0: Math.min(...xs) - NEST / 2, x1: Math.max(...xs) + NEST / 2 });
  }

  // The tray, kind by kind, each row centred under the branches.
  const trayTop = TOP + nestRows * ROW_GAP + 6;
  const flat = supply.flatMap((k) => Array.from({ length: k.n }, () => k.piece));
  const perRow = Math.ceil(flat.length / trayRows);
  const tray: PatternLayout["tray"] = [];
  for (let r = 0; r < trayRows; r++) {
    const row = flat.slice(r * perRow, (r + 1) * perRow);
    const gaps = row.reduce((g, p, i) => g + (i > 0 && p !== row[i - 1] ? 1 : 0), 0);
    let x = LEFT + (span - ((row.length - 1) * PITCH + gaps * KIND_GAP)) / 2;
    row.forEach((piece, i) => {
      if (i > 0 && piece !== row[i - 1]) x += KIND_GAP;
      tray.push({ piece, pos: { x, y: trayTop + r * (PITCH + 4) } });
      x += PITCH;
    });
  }
  const height = trayTop + (trayRows - 1) * (PITCH + 4) + PATTERN_PIECE / 2 + 20;
  return { shown, slots, tray, branches, width, height };
}

export function buildPatternStripScene(activity: Activity, level: CpaLevel): Scene {
  const s = asStrip(activity);
  const tier = level === "concrete" ? "concrete" : "pictorial"; // the abstract letters are drawn at mark size
  const size = markSize(PATTERN_PIECE, tier);
  const letters = patternLetters(s.unit);
  const layout = patternLayout(activity);
  const entities = new Map<string, Entity>();
  const snaps: SnapTarget[] = [];

  // Palette's nests, each already holding its piece (fixed: the child copies or continues them).
  s.shown.forEach((piece, i) => {
    const pos = layout.shown[i];
    const id = `shown-${i}`;
    snaps.push({ id: `shown-nest-${i}`, pos, radius: 1, capacity: 1, occupants: [id], accepts: [], a11yLabel: `Palette's nest ${i + 1}: ${named(piece, level, letters)}`, size: { w: NEST, h: NEST } });
    entities.set(id, {
      id,
      kind: "counter",
      pos,
      shape: { type: "rect", w: size, h: size },
      draggable: false,
      occupies: `shown-nest-${i}`,
      a11yLabel: `Palette's ${named(piece, level, letters)}`,
      tabIndexOrder: -1,
      data: { piece, model: 1 },
    });
  });

  // The child's empty nests.
  layout.slots.forEach((pos, i) => {
    snaps.push({ id: `slot-${i}`, pos, radius: Math.round(NEST * 0.75), capacity: 1, occupants: [], accepts: ["counter"], a11yLabel: `your nest ${i + 1}`, size: { w: NEST, h: NEST } });
  });

  // The tray.
  const seen = new Map<TreetopPiece, number>();
  layout.tray.forEach(({ piece, pos }, t) => {
    const k = (seen.get(piece) ?? 0) + 1;
    seen.set(piece, k);
    const id = `piece-${piece}-${k}`;
    entities.set(id, {
      id,
      kind: "counter",
      pos,
      shape: { type: "rect", w: size, h: size },
      draggable: true,
      occupies: null,
      a11yLabel: `${named(piece, level, letters)} ${k}`,
      tabIndexOrder: t,
      data: { piece },
    });
  });

  const deriveAnswer = (scene: Scene): Answer => {
    const value = scene.snaps
      .filter((sn) => sn.id.startsWith("slot-"))
      .sort((a, b) => Number(a.id.slice(5)) - Number(b.id.slice(5)))
      .map((sn) => {
        const occ = sn.occupants.length > 0 ? scene.entities.get(sn.occupants[0]) : undefined;
        return typeof occ?.data?.piece === "string" ? occ.data.piece : "";
      });
    return { kind: "sequence", value };
  };

  return createScene({ entities, snaps, allowPan: false, deriveAnswer });
}

/** The piece an entity of a treetops scene is, if it is one. */
export function pieceOfEntity(e: Entity): TreetopPiece | undefined {
  const p = e.data?.piece;
  return typeof p === "string" ? (p as TreetopPiece) : undefined;
}
