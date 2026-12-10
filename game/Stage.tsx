/**
 * The Stage — Wonderlings' play surface. ONE layer that is both what the child sees
 * and what assistive tech uses, replacing the old pair of a Pixi canvas (visual)
 * stacked under a transparent DOM mirror (accessible). That pair had two defects
 * the play-test measured: the two layers disagreed on geometry (a 480×320 canvas
 * vs. the DOM layout), and the opaque mirror buttons sat on top of the canvas and
 * swallowed every drag. Here every piece is a real `<button>` drawn as an SVG
 * creature-skin, so a pointer drag, a tap, a keyboard move and a screen reader all
 * act on the same object at the same place.
 *
 * Input: the scene's own gesture pipeline (`pointerHandlers` from
 * {@link useInteraction}) receives scene-space samples from pointer events on the
 * stage root (pointer-captured, so a drag never escapes). A short tap places a free
 * piece in the next open slot (tap-to-place) or sends a placed piece home.
 * Keyboard: Tab to a piece, Enter to pick up, an Arrow to aim, Enter to drop
 * (Enter without aiming = tap-to-place), Escape to put it down.
 *
 * Motion is physics ({@link usePhysics}, a fixed-step world): a dragged piece
 * follows the finger through a spring and stretches with its speed; released, it
 * falls into its slot with one bounce and settles exactly on it; a miss flies home
 * to the tray on a spring arc; the frog hops lily pad by lily pad; the seesaw beam
 * tilts from the stones' torque and wobbles level; ten ones gather into a ten; a tap
 * wiggles. The scene (and so grading, every label and the live region) changes at
 * once; only the drawing travels. Under reduced motion or calm mode every motion is
 * already at its end. The slot under a dragged piece glows, a landing throws a small
 * puff and the celebration throws confetti while the placed pieces jump in turn.
 *
 * Responsive: the scene is laid out in scene px and scaled to the card width (and
 * capped to the viewport height), so a 56px cell is a ~100px target on a tablet.
 *
 * CPA tier: `tier="pictorial"` draws the same scene as plain marks (dots, sticks,
 * squares, a pin; ink-outline slots) through the pictorial skins in `art.tsx`. Every
 * piece is still the same button with the same label, so the moves and the answer
 * are identical at both tiers.
 *
 * Hint highlight: during a "narrowed" hint the renderer passes the hint's
 * {@link HintHighlight}; the stage rings the matching slots in thick Okabe-Ito
 * orange with a dashed ink ring inside it (a pattern, so it never relies on
 * colour). The ring pulses only when motion is allowed (not reduced motion, not
 * calm mode) and is static otherwise. It is decorative and aria-hidden: the hint
 * panel's text already says what to do.
 */

import { sceneRoomInBox, useBoardFitBox } from "./boardFit"; // the play screen's fit box
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Activity, HintHighlight } from "../core/types";
import type { SceneTier } from "../scenes/tier";
import type { UseInteractionResult } from "../interaction/useInteraction";
import { entityAt, firstOpenSnap, onSceneEvent, type Entity, type Scene, type SnapTarget } from "../interaction/scene";
import { resolveSnap } from "../interaction/snap";
import type { PointerSample, PointerType } from "../interaction/pointer";
import { ARROW_DIR, nearestSnapInDirection } from "../interaction/backends/DomBackend";
import { burst, createEmitter, drawParticles, stepEmitter, BIG_CELEBRATION, CELEBRATION, LAND_PUFF } from "./particles";
import { pieceLabel, skinFor, type PieceSkin } from "./story";
import { PieceArt, SnapArt } from "./art";
import { BondSnapArt } from "./bondSnapArt"; // Hammock Hollow's number bond drop zone
import { boardThemeFor } from "./guides";
import { PALETTE } from "./palette";
import { STATE_DURATION_MS } from "./characters";
import "./jungle.css";
import { artTransform, pieceShadow, pieceTransform, usePhysics, type LeverView, type StageLever } from "./usePhysics";
import { matchesMedia, SHORT_SCREEN_QUERY } from "./viewport";

/** Scene-px floor for layout bounds. */
const MIN_HIT = 44;
/** Every piece takes at least this big a press on screen, in CSS px, whatever the board's scale. */
const MIN_HIT_PX = 56;
const PAD = 14;
const MAX_SCALE = 2;
/** Height a sideways phone spends outside the board: page padding (32), board padding (8), Done row (72), slack (16). */
const SHORT_SCREEN_CHROME_PX = 128;
/** The smallest scale a board is drawn at; hit boxes grow to stay 56 px on screen below 1 (see hitMin). */
const MIN_FIT_SCALE = 0.3;
/** When the celebration's second confetti burst goes off. */
const ENCORE_MS = 1100;
/** Gap between a highlighted slot's edge and its hint ring (scene px). */
const RING_GAP = 7;
const INK = PALETTE.ink;

export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StageProps {
  interaction: UseInteractionResult;
  activity: Activity;
  reducedMotion: boolean;
  calmMode?: boolean;
  /** Accessible name of the play area ("Banana basket with ten spaces, and bananas to put in it"). */
  label: string;
  /**
   * SVG drawn in scene coordinates UNDER the slots and pieces (frames, beams, logs). A
   * function receives the seesaw's current pose (when the stage has a `lever`), so a beam
   * and its pans are drawn where the physics has them; mark them `data-lever-part="beam" |
   * "pan-left" | "pan-right"` and the frame loop moves them between renders.
   */
  decor?: ReactNode | ((lever: LeverView | null) => ReactNode);
  /** A seesaw on the board: its beam tilts from the torque of the stones on its pans. */
  lever?: StageLever;
  /** Extra scene-space area the decor needs, unioned into the fitted bounds. */
  decorBounds?: Bounds;
  /** Visible caption for a slot (e.g. a number-line tick's number, "Tens"). */
  snapCaption?: (snap: SnapTarget) => string | undefined;
  /** Text drawn on a piece (e.g. a weight's value). */
  pieceCaption?: (entity: Entity) => string | undefined;
  /** True through the celebration beat: confetti + every placed piece dances. */
  celebrating?: boolean;
  /** A skill was just mastered: the celebration throws the big confetti burst. */
  bigCelebration?: boolean;
  /**
   * The guide is demonstrating (the spec's 3 s "shows how to interact"): a see-through copy of a
   * free piece is carried to the first open slot and back. It is drawn only, never placed, and goes
   * away the moment the child touches the board.
   */
  demonstrating?: boolean;
  /** Optional explicit live-region message (else derived from the last move). */
  liveMessage?: string;
  /** CPA tier to draw: story pieces (`concrete`, the default) or plain marks (`pictorial`). */
  tier?: SceneTier;
  /** The active hint's overlay directive; the matching slots get the hint ring. */
  hintHighlight?: HintHighlight;
  /**
   * Hint-library snap names that stand for this scene's own snap ids (the hint copy
   * names "the place-value mat"; the scene has a tens zone and a ones zone).
   */
  snapAliases?: Readonly<Record<string, readonly string[]>>;
  /**
   * A piece's own skin when pieces of one kind differ: Coral Garden's schools (each fish its own shape) and
   * Toucan Treetops' patterns (each piece its own feather, berry or flower). Returns undefined, or is absent,
   * to fall back to the activity's skin for the kind (`skinFor`).
   */
  pieceSkin?: (entity: Entity, tier: SceneTier) => PieceSkin | undefined;
}

/**
 * The scene snap ids a hint highlight points at, in scene order:
 *   pulse-cells i…  → the ten-frame / make-ten cells `cell-<i>`;
 *   pulse-ticks a…b → every number-line tick `tick-<n>` with a ≤ n ≤ b;
 *   pulse-snap id   → that snap (or the scene ids `aliases[id]` stands for).
 * Ids that are not in this scene are dropped, so a stale directive draws nothing.
 */
export function highlightedSnapIds(
  highlight: HintHighlight | undefined,
  snaps: readonly SnapTarget[],
  aliases: Readonly<Record<string, readonly string[]>> = {},
): string[] {
  if (highlight === undefined) return [];
  let wanted: Set<string>;
  switch (highlight.kind) {
    case "pulse-cells":
      wanted = new Set(highlight.cells.map((i) => `cell-${i}`));
      break;
    case "pulse-ticks": {
      wanted = new Set<string>();
      const lo = Math.min(highlight.from, highlight.to);
      const hi = Math.max(highlight.from, highlight.to);
      for (let n = lo; n <= hi; n++) wanted.add(`tick-${n}`);
      break;
    }
    case "pulse-snap":
      wanted = new Set(aliases[highlight.snapId] ?? [highlight.snapId]);
      break;
    default: {
      const _exhaustive: never = highlight;
      return _exhaustive;
    }
  }
  return snaps.filter((s) => wanted.has(s.id)).map((s) => s.id);
}

function extent(e: Entity): { w: number; h: number } {
  return e.shape.type === "circle" ? { w: e.shape.r * 2, h: e.shape.r * 2 } : { w: e.shape.w, h: e.shape.h };
}

function snapBox(s: SnapTarget): { w: number; h: number } {
  if (s.size) return s.size;
  const d = Math.max(s.radius * 1.3, 24);
  return { w: d, h: d };
}

/** Scene-space bounds of everything drawn, padded. Computed from the initial layout. */
export function sceneBounds(
  entities: Iterable<Entity>,
  snaps: SnapTarget[],
  extra?: Bounds,
): Bounds {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const add = (cx: number, cy: number, w: number, h: number) => {
    x0 = Math.min(x0, cx - w / 2);
    y0 = Math.min(y0, cy - h / 2);
    x1 = Math.max(x1, cx + w / 2);
    y1 = Math.max(y1, cy + h / 2);
  };
  for (const e of entities) {
    const { w, h } = extent(e);
    add(e.pos.x, e.pos.y, Math.max(w, MIN_HIT), Math.max(h, MIN_HIT));
  }
  for (const s of snaps) {
    const { w, h } = snapBox(s);
    add(s.pos.x, s.pos.y + (s.accepts.includes("marker") ? 14 : 0), w, h + 28);
  }
  if (extra) {
    x0 = Math.min(x0, extra.x);
    y0 = Math.min(y0, extra.y);
    x1 = Math.max(x1, extra.x + extra.w);
    y1 = Math.max(y1, extra.y + extra.h);
  }
  if (!Number.isFinite(x0)) return { x: 0, y: 0, w: 320, h: 200 };
  return { x: x0 - PAD, y: y0 - PAD, w: x1 - x0 + PAD * 2, h: y1 - y0 + PAD * 2 };
}

/**
 * What the guide's demonstration carries: the first free piece and where it would go (its first
 * open slot), or, for Rhythm on the number line, one lily pad along. Null when nothing can move.
 */
export function demoMove(scene: Scene): { entity: Entity; to: { x: number; y: number } } | null {
  const pieces = [...scene.entities.values()]
    .filter((e) => e.draggable && !e.data?.locked)
    .sort((a, b) => a.tabIndexOrder - b.tabIndexOrder);
  for (const entity of pieces) {
    if (entity.constraint?.type === "axis") {
      const at = scene.snaps.findIndex((s) => s.id === entity.occupies);
      const next = scene.snaps[at + 1] ?? scene.snaps[at - 1];
      if (next !== undefined) return { entity, to: next.pos };
      continue;
    }
    if (entity.occupies !== null) continue;
    const snap = firstOpenSnap(scene, entity);
    if (snap !== null) return { entity, to: snap.pos };
  }
  return null;
}

function asPointerType(t: string): PointerType {
  return t === "pen" || t === "touch" ? t : "mouse";
}

export default function Stage({
  interaction,
  activity,
  reducedMotion,
  calmMode = false,
  label,
  decor,
  decorBounds,
  snapCaption,
  pieceCaption,
  celebrating = false,
  bigCelebration = false,
  demonstrating = false,
  liveMessage,
  tier = "concrete",
  hintHighlight,
  snapAliases,
  lever,
  pieceSkin,
}: StageProps) {
  const { scene, pointerHandlers, domProps, tap } = interaction;
  const motion = !reducedMotion && !calmMode;
  const theme = boardThemeFor(activity);
  /** A piece's name in its story's words ("banana 3", "Rhythm the frog"). */
  const skinOf = (e: Entity): PieceSkin => pieceSkin?.(e, tier) ?? skinFor(activity, e.kind, tier);
  const nameOf = (e: Entity) => pieceLabel(e.a11yLabel, e.kind, skinOf(e));
  const nameRef = useRef(nameOf);
  nameRef.current = nameOf;
  const [demoDismissed, setDemoDismissed] = useState(false);

  // ---- fitted scale -------------------------------------------------------
  // biome-ignore lint/correctness/useExhaustiveDependencies: measured from the initial layout only; pieces move inside these bounds
  const bounds = useMemo(
    () => sceneBounds(scene.entities.values(), scene.snaps, decorBounds),
    [scene],
  );
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [outerW, setOuterW] = useState(0);
  const fitBox = useBoardFitBox(); // the play screen's fit box, if this board sits in one
  useLayoutEffect(() => {
    const el = outerRef.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      if (!w) return;
      setOuterW(w);
      const byWidth = w / bounds.w;
      const box = fitBox?.current; // the box the whole board must fit inside, when the screen provides one
      const room = box ? sceneRoomInBox(box, el) : null; // the height left for the scene in that box
      let byHeight: number; // the largest scale the height allows
      if (room !== null) {
        byHeight = room / bounds.h; // fill the box exactly: no scrolling, Done always on screen
      } else {
        // No box: estimate from the window. Half of it leaves room for the prompt and Done on a tablet;
        // on a sideways phone the board takes the height left after the padding and the Done button.
        const vh = typeof window !== "undefined" ? window.innerHeight : 0; // window height
        const boardHeight = matchesMedia(SHORT_SCREEN_QUERY) ? vh - SHORT_SCREEN_CHROME_PX : vh * 0.5; // estimated room
        byHeight = vh > 0 ? Math.max(0, boardHeight) / bounds.h : Infinity;
      }
      setScale(Math.max(MIN_FIT_SCALE, Math.min(MAX_SCALE, byWidth, byHeight))); // never so small the pieces vanish
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit); // refit when the stage or its box changes size (rotation, a bubble, the keyboard)
    ro.observe(el);
    if (fitBox?.current) ro.observe(fitBox.current);
    return () => ro.disconnect();
  }, [bounds, fitBox]);

  // Hit boxes are sized in scene px, so a board drawn at 60% needs bigger ones to stay 56 px on
  // screen. Never under 56 scene px either: that is the CSS floor every button already has.
  const hitMin = Math.max(MIN_HIT_PX, MIN_HIT_PX / scale);
  scene.hitMin = hitMin;

  // ---- pointer → scene ----------------------------------------------------
  const activePointer = useRef<number | null>(null);
  const [pressedId, setPressedId] = useState<string | null>(null);

  const toSample = useCallback(
    (ev: React.PointerEvent, phase: PointerSample["phase"]): PointerSample => {
      const r = innerRef.current?.getBoundingClientRect();
      const left = r?.left ?? 0;
      const top = r?.top ?? 0;
      return {
        pointerId: ev.pointerId,
        phase,
        pos: { x: (ev.clientX - left) / scale + bounds.x, y: (ev.clientY - top) / scale + bounds.y },
        pressure: ev.pressure ?? 0,
        pointerType: asPointerType(ev.pointerType),
        timeStamp: ev.timeStamp ?? 0,
      };
    },
    [scale, bounds],
  );

  const onPointerDown = (ev: React.PointerEvent) => {
    setDemoDismissed(true);
    if (celebrating || activePointer.current !== null) return;
    if (ev.button !== undefined && ev.button > 0) return;
    const s = toSample(ev, "down");
    activePointer.current = ev.pointerId;
    try {
      (ev.currentTarget as HTMLElement).setPointerCapture?.(ev.pointerId);
    } catch {
      /* synthetic events in tests have no active pointer */
    }
    const hit = entityAt(scene, s.pos)?.id ?? null;
    setPressedId(hit);
    physics.markPress();
    if (hit !== null) physics.setHeld(hit, true);
    pointerHandlers.onPointerDown(s);
  };
  const onPointerMove = (ev: React.PointerEvent) => {
    if (activePointer.current !== ev.pointerId) return;
    pointerHandlers.onPointerMove(toSample(ev, "move"));
  };
  const finish = (ev: React.PointerEvent, phase: "up" | "cancel") => {
    if (activePointer.current !== ev.pointerId) return;
    activePointer.current = null;
    const was = pressedId;
    setPressedId(null);
    if (was !== null) physics.setHeld(was, false);
    const s = toSample(ev, phase);
    // A release with no pick-up since the press was a tap: the piece wiggles.
    if (was !== null && !physics.pickedSincePress()) physics.wiggle(was);
    if (phase === "up") pointerHandlers.onPointerUp(s);
    else pointerHandlers.onPointerCancel(s);
  };

  // ---- particles: landing puffs and the celebration confetti ---------------
  const [autoMessage, setAutoMessage] = useState("");
  const emitter = useRef(createEmitter(7));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const raf = useRef<number | null>(null);

  const runParticles = useCallback(() => {
    if (raf.current !== null || typeof requestAnimationFrame === "undefined") return;
    let last = performance.now();
    const tick = (now: number) => {
      const alive = stepEmitter(emitter.current, now - last);
      last = now;
      const c = canvasRef.current;
      const ctx = c?.getContext?.("2d") ?? null;
      if (c && ctx) {
        const k = scale * (window.devicePixelRatio || 1);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, c.width, c.height);
        ctx.setTransform(k, 0, 0, k, -bounds.x * k, -bounds.y * k);
        drawParticles(ctx, emitter.current);
      }
      raf.current = alive > 0 ? requestAnimationFrame(tick) : null;
      if (raf.current === null) outerRef.current?.setAttribute("data-particles", "idle");
    };
    raf.current = requestAnimationFrame(tick);
    outerRef.current?.setAttribute("data-particles", "live");
  }, [scale, bounds]);
  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    },
    [],
  );

  // ---- physics: how the pieces are drawn moving ----------------------------
  const physics = usePhysics({
    scene, bounds, motion, lever,
    origin: { x: bounds.x, y: bounds.y },
    root: outerRef,
    axisTravel: theme === "vines" && tier === "concrete" ? "swing" : "hop", // Beaker swings knot to knot on the vine; other pieces hop
    onLand: (x, y) => {
      burst(emitter.current, x, y, LAND_PUFF);
      runParticles();
    },
  });
  physics.sync();

  useEffect(
    () =>
      onSceneEvent(scene, (ev) => {
        if (ev.type !== "drop") return;
        const entity = scene.entities.get(ev.entityId);
        const name = entity === undefined ? "piece" : nameRef.current(entity);
        if (ev.snapId !== null) {
          const snap = scene.snaps.find((s) => s.id === ev.snapId);
          setAutoMessage(`${name} placed in ${snap?.a11yLabel ?? "a slot"}`);
        } else {
          setAutoMessage(`${name} back in the tray`);
        }
      }),
    [scene],
  );

  const celebrate = physics.celebrate;
  useEffect(() => {
    if (!celebrating || !motion) return;
    const cx = bounds.x + bounds.w / 2;
    const y = bounds.y + bounds.h * 0.75;
    const opts = bigCelebration ? BIG_CELEBRATION : CELEBRATION;
    burst(emitter.current, cx - bounds.w * 0.3, y, opts);
    burst(emitter.current, cx + bounds.w * 0.3, y, opts);
    if (bigCelebration) burst(emitter.current, cx, bounds.y + bounds.h * 0.4, opts);
    runParticles();
    // every placed piece jumps, one after another
    celebrate([...scene.entities.values()].filter((e) => e.occupies !== null).map((e) => e.id));
    // A second, gentler burst once the first has fallen, so the beat keeps moving to its end.
    const again = setTimeout(() => {
      burst(emitter.current, cx, bounds.y + bounds.h * 0.55, CELEBRATION);
      runParticles();
    }, ENCORE_MS);
    return () => clearTimeout(again);
  }, [celebrating, bigCelebration, motion, bounds, runParticles, celebrate, scene]);

  // ---- keyboard pick-up / aim / drop -------------------------------------
  const [heldId, setHeldId] = useState<string | null>(null);
  const [aimSnap, setAimSnap] = useState<string | null>(null);
  useEffect(() => {
    if (heldId !== null && !scene.entities.has(heldId)) {
      setHeldId(null);
      setAimSnap(null);
    }
  });
  // A piece picked up from the keyboard lifts off the board (and wiggles) until it is put down.
  const liftedByKey = useRef<string | null>(null);
  useEffect(() => {
    const prev = liftedByKey.current;
    if (prev === heldId) return;
    if (prev !== null) physics.setHeld(prev, false);
    if (heldId !== null) {
      physics.setHeld(heldId, true);
      physics.wiggle(heldId, 3);
    }
    liftedByKey.current = heldId;
  });

  function onKeyDown(entity: Entity, ev: React.KeyboardEvent) {
    if (celebrating) return;
    const dir = ARROW_DIR[ev.key];
    if (dir !== undefined) {
      ev.preventDefault();
      if (heldId !== entity.id) return;
      // Step from the current aim, so repeated arrows walk across the slots.
      const aimed = aimSnap !== null ? scene.snaps.find((s) => s.id === aimSnap) : undefined;
      const from = aimed !== undefined ? { ...entity, pos: aimed.pos } : entity;
      const sid = nearestSnapInDirection(from, scene.snaps, dir);
      if (sid !== null) {
        setAimSnap(sid);
        const snap = scene.snaps.find((s) => s.id === sid);
        setAutoMessage(`${nameOf(entity)} aimed at ${snap?.a11yLabel ?? sid}`);
      }
      return;
    }
    if (ev.key === "Escape" && heldId === entity.id) {
      ev.preventDefault();
      setHeldId(null);
      setAimSnap(null);
      setAutoMessage(`${nameOf(entity)} put down`);
      return;
    }
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (heldId !== entity.id) {
        setHeldId(entity.id);
        setAimSnap(null);
        setAutoMessage(`${nameOf(entity)} picked up`);
        return;
      }
      if (aimSnap !== null) {
        domProps.onMoveToSnap(entity.id, aimSnap);
      } else if (entity.constraint?.type === "axis") {
        // The frog only moves along the log: keep holding it and say how to aim.
        setAutoMessage(`${nameOf(entity)}: use the arrow keys to choose a number`);
        return;
      } else if (entity.occupies === null && firstOpenSnap(scene, entity) === null) {
        setAutoMessage("No empty spaces left");
        return;
      } else {
        tap(entity.id); // no aim → tap-to-place / send home
      }
      setHeldId(null);
      setAimSnap(null);
    }
  }

  // ---- derived view state -------------------------------------------------
  // Pointer-drag candidate: the slot a lifted free piece would snap into right now.
  const pressed = pressedId !== null ? scene.entities.get(pressedId) : undefined;
  const dragCandidate =
    pressed && pressed.occupies === null && pressed.draggable ? resolveSnap(scene, pressed).snapId : null;
  const hot = new Set([dragCandidate, aimSnap].filter((x): x is string => x !== null));
  // A snap drawn as another snap (the break-a-ten target over the Ones zone) glows that snap.
  for (const id of [...hot]) {
    const alias = scene.snaps.find((s) => s.id === id)?.drawnAs;
    if (alias !== undefined) hot.add(alias);
  }

  const draggables = [...scene.entities.values()]
    .filter((e) => e.draggable)
    .sort((a, b) => a.tabIndexOrder - b.tabIndexOrder);
  const fixed = [...scene.entities.values()].filter((e) => !e.draggable);
  const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
  const message = liveMessage ?? autoMessage;
  const ringIds = new Set(highlightedSnapIds(hintHighlight, scene.snaps, snapAliases));

  const origin = { x: bounds.x, y: bounds.y };
  const demo = demonstrating && !demoDismissed && !celebrating ? demoMove(scene) : null;

  /**
   * The demonstration: a see-through copy of the piece lifts, travels to its slot and comes back
   * (a CSS animation the length of the spec's 3 s demonstration). With motion off it is a still
   * picture instead: the copy waiting at the slot and a dashed path back to the piece.
   */
  const renderDemo = ({ entity, to }: NonNullable<ReturnType<typeof demoMove>>) => {
    const { w, h } = extent(entity);
    const dx = to.x - entity.pos.x;
    const dy = to.y - entity.pos.y;
    const art = <PieceArt skin={skinOf(entity)} w={w} h={h} />;
    return (
      <div aria-hidden="true" data-testid="demo-ghost" data-motion={motion ? "on" : "off"} style={{ pointerEvents: "none" }}>
        {!motion && (
          <svg
            aria-hidden="true"
            width={bounds.w}
            height={bounds.h}
            viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`}
            style={{ position: "absolute", inset: 0, overflow: "visible", zIndex: 34 }}
          >
            <path
              d={`M ${entity.pos.x} ${entity.pos.y} Q ${(entity.pos.x + to.x) / 2} ${Math.min(entity.pos.y, to.y) - 40} ${to.x} ${to.y}`}
              fill="none"
              stroke={INK}
              strokeWidth={3}
              strokeDasharray="7 6"
              strokeLinecap="round"
            />
          </svg>
        )}
        <span
          className={motion ? "demo-carry" : undefined}
          style={
            {
              position: "absolute",
              left: (motion ? entity.pos.x : to.x) - origin.x - w / 2,
              top: (motion ? entity.pos.y : to.y) - origin.y - h / 2,
              width: w,
              height: h,
              opacity: motion ? undefined : 0.6,
              zIndex: 35,
              "--demo-dx": `${dx}px`,
              "--demo-dy": `${dy}px`,
              animationDuration: `${STATE_DURATION_MS.demonstrate}ms`,
            } as React.CSSProperties
          }
        >
          {art}
        </span>
      </div>
    );
  };

  const renderPiece = (entity: Entity, interactive: boolean) => {
    const { w, h } = extent(entity);
    const box = { w: Math.max(w, hitMin), h: Math.max(h, hitMin) };
    const lifted = pressedId === entity.id || heldId === entity.id;
    const skin = skinOf(entity);
    const caption = pieceCaption?.(entity);
    const pose = physics.pose(entity.id);
    const art = (
      <span data-piece-art="" className="piece-art" style={{ width: w, height: h, transform: pose ? artTransform(pose) : "none" }}>
        <PieceArt skin={skin} w={w} h={h} locked={Boolean(entity.data?.locked)} caption={caption} />
      </span>
    );
    const z = lifted ? 30 : entity.occupies !== null ? 10 : 20;
    const style: React.CSSProperties = {
      position: "absolute",
      left: 0,
      top: 0,
      width: box.w,
      height: box.h,
      transform: pose
        ? pieceTransform(pose, box, origin)
        : `translate(${entity.pos.x - origin.x - box.w / 2}px, ${entity.pos.y - origin.y - box.h / 2}px) scale(1)`,
      opacity: pose?.hidden ? 0 : undefined,
      // a piece that is moving (or lifted) is drawn above the rest
      zIndex: pose !== null && (pose.lift > 0 || !physics.world.bodies.get(entity.id)?.asleep) ? 30 : z,
      filter: pose ? pieceShadow(pose) : "drop-shadow(0 2px 2px rgba(0,0,0,.18))",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: 0,
      border: 0,
      background: "transparent",
      borderRadius: 12,
      cursor: interactive ? (lifted ? "grabbing" : "grab") : "default",
      touchAction: "none",
      outlineOffset: 3,
    };
    const register = (el: HTMLElement | null) => {
      physics.register(entity.id, el, el?.querySelector<HTMLElement>("[data-piece-art]") ?? null, box, z);
    };
    if (!interactive) {
      return (
        <span key={entity.id} ref={register} aria-hidden="true" data-testid="fixed-piece" style={style}>
          {art}
        </span>
      );
    }
    const where = entity.occupies !== null ? "placed" : "free";
    const name = nameOf(entity);
    return (
      <button
        key={entity.id}
        ref={register}
        type="button"
        data-testid="entity-node"
        data-entity-id={entity.id}
        aria-label={name}
        aria-describedby={`${entity.id}-where`}
        aria-pressed={heldId === entity.id}
        onKeyDown={(ev) => onKeyDown(entity, ev)}
        // Screen-reader / switch activation fires a click with detail 0 (real mouse
        // and touch clicks are already handled by the pointer path).
        onClick={(ev) => {
          if (ev.detail === 0 && !celebrating) tap(entity.id);
        }}
        style={{
          ...style,
          outline: heldId === entity.id ? `4px solid ${PALETTE.teal}` : undefined,
        }}
      >
        {art}
        {/* Where the piece is, read with its name every time focus reaches it. */}
        <span id={`${entity.id}-where`} className="sr-only">
          {name}, {where}
          {heldId === entity.id ? ", held" : ""}
        </span>
      </button>
    );
  };

  /** A piece that has left the scene but is still drawn on its way out (ones gathering into a ten). */
  const renderGhost = (g: ReturnType<typeof physics.ghosts>[number]) => {
    const w = g.shape.type === "circle" ? g.shape.r * 2 : g.shape.w;
    const h = g.shape.type === "circle" ? g.shape.r * 2 : g.shape.h;
    const box = { w: Math.max(w, hitMin), h: Math.max(h, hitMin) };
    const pose = physics.pose(g.id);
    if (pose === null) return null;
    return (
      <span
        key={`ghost-${g.id}`}
        ref={(el) => physics.register(g.id, el, el?.querySelector<HTMLElement>("[data-piece-art]") ?? null, box, 25)}
        aria-hidden="true"
        data-testid="ghost-piece"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: box.w,
          height: box.h,
          transform: pieceTransform(pose, box, origin),
          filter: pieceShadow(pose),
          zIndex: 25,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
        }}
      >
        <span data-piece-art="" className="piece-art" style={{ width: w, height: h, transform: artTransform(pose) }}>
          <PieceArt skin={skinFor(activity, g.kind, tier)} w={w} h={h} locked={g.locked} />
        </span>
      </span>
    );
  };

  // A lever pan's slot art (and its hint ring) hangs from the beam with the pan.
  const panPart = (snapId: string): "pan-left" | "pan-right" | null =>
    lever === undefined ? null : lever.left.snapId === snapId ? "pan-left" : lever.right.snapId === snapId ? "pan-right" : null;
  const panTransform = (part: "pan-left" | "pan-right" | null): string | undefined => {
    const view = physics.lever;
    if (part === null || view === null) return undefined;
    const o = part === "pan-left" ? view.left : view.right;
    return `translate(${o.x.toFixed(3)} ${o.y.toFixed(3)})`;
  };
  const decorNode = typeof decor === "function" ? decor(physics.lever) : decor;

  return (
    // biome-ignore lint/a11y/useSemanticElements: the stage is a pointer-driven drag surface, not a form; a <fieldset> would add form-control layout and legend semantics to an absolutely positioned board.
    <div
      ref={outerRef}
      data-testid="dom-mirror"
      role="group"
      aria-label={label}
      data-tier={tier}
      data-theme={theme}
      data-physics="asleep"
      data-particles="idle"
      className={celebrating ? "stage stage-celebrating" : "stage"}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(ev) => finish(ev, "up")}
      onPointerCancel={(ev) => finish(ev, "cancel")}
      style={{
        position: "relative",
        width: "100%",
        height: bounds.h * scale,
        // pieces set touch-action:none themselves; empty board still scrolls the page
        touchAction: "pan-y",
        userSelect: "none",
      }}
    >
      <div
        ref={innerRef}
        style={{
          position: "absolute",
          left: Math.max(0, ((outerW || outerRef.current?.clientWidth || bounds.w * scale) - bounds.w * scale) / 2),
          top: 0,
          width: bounds.w,
          height: bounds.h,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
          // Board captions read this to stay at least 16 px on screen (see `readable` in art.tsx).
          ["--board-scale" as string]: scale,
        }}
      >
        <svg
          aria-hidden="true"
          width={bounds.w}
          height={bounds.h}
          viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`}
          style={{ position: "absolute", inset: 0, overflow: "visible" }}
        >
          {decorNode}
          {scene.snaps.map((snap) => {
            if (snap.drawnAs !== undefined) return null;
            const part = panPart(snap.id);
            const art =
              theme === "hammock" ? (
                <BondSnapArt key={snap.id} snap={snap} box={snapBox(snap)} hot={hot.has(snap.id)} pictorial={tier === "pictorial"} />
              ) : (
                <SnapArt
                  key={snap.id}
                  snap={snap}
                  box={snapBox(snap)}
                  hot={hot.has(snap.id)}
                  caption={snapCaption?.(snap)}
                  pictorial={tier === "pictorial"}
                  theme={theme}
                />
              );
            return part === null ? (
              art
            ) : (
              <g key={snap.id} data-lever-part={part} transform={panTransform(part)}>
                {art}
              </g>
            );
          })}
          {scene.snaps
            .filter((snap) => ringIds.has(snap.id))
            .map((snap) => {
              const { w, h } = snapBox(snap);
              // A small slot is ringed outside its edge; a drawn zone (pan, tens/ones)
              // is ringed just inside it, so the ring never covers the zone's caption.
              const gap = snap.capacity > 1 && snap.size !== undefined ? -RING_GAP : RING_GAP;
              const x = snap.pos.x - w / 2 - gap;
              const y = snap.pos.y - h / 2 - gap;
              const rw = w + gap * 2;
              const rh = h + gap * 2;
              const part = panPart(snap.id);
              return (
                <g
                  key={`ring-${snap.id}`}
                  data-lever-part={part ?? undefined}
                  transform={panTransform(part)}
                >
                  <g
                    data-testid="hint-ring"
                    data-snap-id={snap.id}
                    data-pulse={motion ? "true" : "false"}
                    className={motion ? "hint-ring-pulse" : undefined}
                  >
                    <rect x={x} y={y} width={rw} height={rh} rx={14} fill="none" stroke={PALETTE.orange} strokeWidth={6} />
                    <rect
                      x={x + 5}
                      y={y + 5}
                      width={rw - 10}
                      height={rh - 10}
                      rx={10}
                      fill="none"
                      stroke={INK}
                      strokeWidth={2}
                      strokeDasharray="7 5"
                    />
                  </g>
                </g>
              );
            })}
        </svg>

        {/* Slots — addressable regions with text occupancy (never colour-only). */}
        {scene.snaps.map((snap) => {
          const state =
            snap.occupants.length > 0 ? `filled, ${snap.occupants.length} of ${snap.capacity}` : "empty";
          const { w, h } = snapBox(snap);
          return (
            // biome-ignore lint/a11y/useSemanticElements: a slot is an absolutely positioned, pointer-transparent region over the board, not a form group.
            <div
              key={snap.id}
              data-testid={`snap-${snap.id}`}
              data-snap-id={snap.id}
              data-hot={hot.has(snap.id) ? "true" : undefined}
              role="group"
              aria-label={`${snap.a11yLabel}: ${state}`}
              style={{
                position: "absolute",
                left: snap.pos.x - bounds.x - w / 2,
                top: snap.pos.y - bounds.y - h / 2,
                width: w,
                height: h,
                pointerEvents: "none",
              }}
            >
              <span className="sr-only">
                {snap.a11yLabel}: {state}
              </span>
            </div>
          );
        })}

        {fixed.map((e) => renderPiece(e, false))}
        {draggables.map((e) => renderPiece(e, !celebrating))}
        {physics.ghosts().map(renderGhost)}
        {demo !== null && renderDemo(demo)}

        {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: the canvas only draws decorative particles; it has no tabindex and takes no focus, so hiding it from assistive tech is correct. */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          width={Math.ceil(bounds.w * scale * dpr)}
          height={Math.ceil(bounds.h * scale * dpr)}
          style={{ position: "absolute", inset: 0, width: bounds.w, height: bounds.h, pointerEvents: "none", zIndex: 40 }}
        />
      </div>

      <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="dom-mirror-live">
        {message}
      </div>
    </div>
  );
}
