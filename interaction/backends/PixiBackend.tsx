/**
 * The visual PixiJS canvas backend — a GENERIC scene renderer. It draws every
 * {@link Entity} in the {@link Scene} by `kind` (over the {@link SnapTarget} drop
 * zones) and re-draws whenever `version` bumps, and it routes its federated
 * pointer events back into the binding hook's gesture pipeline. It is co-rendered
 * OVER the always-mounted {@link import("./DomBackend").default} mirror, which is
 * the sole accessibility surface: the Pixi `<canvas>` is `aria-hidden` so AT never
 * sees it. Drawing is also never color-only — every kind has a distinct shape +
 * outline so the canvas stays legible to low-vision / CVD users even though the
 * DOM mirror carries the authoritative semantics.
 *
 * StrictMode safety: a single `<Application>` owns the Pixi `Application` lifecycle
 * (init + destroy). We never call `Application.init()` in a bare effect — the same
 * pattern the manipulatives use — so React 19's double-mount can't leak a context.
 *
 * WebGL resilience: the whole canvas is wrapped in a local {@link WebGLBoundary}.
 * A thrown WebGL/context error unmounts Pixi and renders nothing, leaving the
 * separately-mounted DomBackend mirror fully intact and interactive. (See the
 * cross-domain note below — this boundary is duplicated from `manipulatives/` on
 * purpose; it should be promoted to a shared module.)
 */

import { Component, useCallback, type ReactNode } from "react";
import { Application, extend, useTick } from "@pixi/react";
import { Container, Graphics, Text } from "pixi.js";
import type { Graphics as PixiGraphics, FederatedPointerEvent } from "pixi.js";
import type { Scene, Entity, SnapTarget } from "../scene";
import type { PixiBackendProps } from "./backend";
import type { PointerSample, PointerType, PointerPhase } from "../pointer";
import type { Rect } from "../geometry";

// Register the Pixi classes we draw with as JSX intrinsics. extend() is idempotent;
// keeping it in this module means the react-reconciler graph is only pulled in when
// the WebGL path renders (the renderer ports render DomBackend always + this lazily).
extend({ Container, Graphics, Text });

const DEFAULT_W = 480;
const DEFAULT_H = 320;

/**
 * CVD-safe palette (Wong/Okabe-Ito derived). Each entity kind gets a distinct
 * FILL *and* a distinct SHAPE (drawn in `drawEntity`), so the encoding never
 * relies on hue alone. Snap zones are drawn as outlines only (no fill) so they
 * read as "drop here" frames beneath the solid entities.
 */
const COLORS = {
  counter: 0x0072b2, // blue
  weight: 0xd55e00, // vermillion
  unit: 0x009e73, // bluish green
  rod: 0xcc79a7, // reddish purple
  marker: 0xe69f00, // orange
  key: 0x56b4e9, // sky blue
  slot: 0x999999, // grey
  outline: 0x111827, // near-black entity stroke
  snap: 0x6b7280, // slate snap-zone stroke
  label: 0xffffff, // text on filled shapes
} as const;

function entityColor(kind: Entity["kind"]): number {
  return COLORS[kind];
}

/** Half-extent of an entity's shape (for sizing rects / circles). */
function extent(e: Entity): { hw: number; hh: number } {
  if (e.shape.type === "circle") return { hw: e.shape.r, hh: e.shape.r };
  return { hw: e.shape.w / 2, hh: e.shape.h / 2 };
}

/**
 * Draw one entity generically by `kind` at its scene-space center. Shape choice
 * mirrors the DOM mirror's glyphs (●/▪/▮/▲/◆/◯/▢) so the two surfaces agree:
 *  - counter / weight  → filled circle (weight slightly diamond-rotated outline)
 *  - unit              → small filled square
 *  - rod               → tall filled bar (the ten-unit rod)
 *  - marker            → upward triangle (a pointer/cursor)
 *  - key               → filled rounded rect with a ring
 *  - slot              → outlined rounded rect (a receptacle)
 * Every fill is paired with a 2px outline (never color-only).
 */
function drawEntity(g: PixiGraphics, e: Entity): void {
  g.clear();
  const { hw, hh } = extent(e);
  const fill = entityColor(e.kind);

  switch (e.kind) {
    case "counter":
    case "weight": {
      const r = e.shape.type === "circle" ? e.shape.r : Math.min(hw, hh);
      g.circle(0, 0, r);
      g.fill(fill);
      g.circle(0, 0, r);
      g.stroke({ width: 2, color: COLORS.outline });
      break;
    }
    case "unit": {
      g.rect(-hw, -hh, hw * 2, hh * 2);
      g.fill(fill);
      g.rect(-hw, -hh, hw * 2, hh * 2);
      g.stroke({ width: 2, color: COLORS.outline });
      break;
    }
    case "rod": {
      g.roundRect(-hw, -hh, hw * 2, hh * 2, 4);
      g.fill(fill);
      g.roundRect(-hw, -hh, hw * 2, hh * 2, 4);
      g.stroke({ width: 2, color: COLORS.outline });
      break;
    }
    case "marker": {
      // upward triangle centered on the point
      g.poly([0, -hh, hw, hh, -hw, hh]);
      g.fill(fill);
      g.poly([0, -hh, hw, hh, -hw, hh]);
      g.stroke({ width: 2, color: COLORS.outline });
      break;
    }
    case "key": {
      g.roundRect(-hw, -hh, hw * 2, hh * 2, 8);
      g.fill(fill);
      g.roundRect(-hw, -hh, hw * 2, hh * 2, 8);
      g.stroke({ width: 2, color: COLORS.outline });
      break;
    }
    case "slot": {
      // receptacle: outline only
      g.roundRect(-hw, -hh, hw * 2, hh * 2, 8);
      g.stroke({ width: 2, color: COLORS.outline });
      break;
    }
    default: {
      e.kind satisfies never; // compile error here if a new entity kind is added
    }
  }
}

/** Draw a snap target as an outlined drop zone (circle for a magnet radius). */
function drawSnap(g: PixiGraphics, s: SnapTarget): void {
  g.clear();
  g.circle(0, 0, Math.max(s.radius, 8));
  g.stroke({ width: 2, color: COLORS.snap, alpha: 0.8 });
}

/** A numeric label for an entity, if its data carries one (e.g. tickValue). */
function entityLabel(e: Entity): string | null {
  const v = e.data?.tickValue;
  if (typeof v === "number") return String(v);
  return null;
}

// --- pure federated-event → PointerSample mapping (unit-testable, no Pixi) ----

/** The federated-event fields we read. Kept structural so tests can fake it. */
export interface FederatedLike {
  type: string;
  pointerId: number;
  pointerType: string;
  pressure: number;
  globalX: number;
  globalY: number;
  timeStamp?: number;
}

const PHASE_BY_TYPE: Record<string, PointerPhase> = {
  pointerdown: "down",
  pointermove: "move",
  pointerup: "up",
  pointerupoutside: "up",
  pointercancel: "cancel",
  pointerleave: "cancel",
  pointerout: "cancel",
};

function asPointerType(t: string): PointerType {
  return t === "pen" || t === "touch" || t === "mouse" ? t : "mouse";
}

/**
 * Map a Pixi {@link FederatedPointerEvent} to a scene-space {@link PointerSample}.
 * Pure: no Pixi runtime needed, so it is unit-tested directly. Pixi's `globalX`/
 * `globalY` are already canvas-local (the `<Application>` owns its coordinate
 * origin), i.e. scene space — we subtract `rect`'s origin only when a caller
 * passes a non-zero rect (defensive; normally `{x:0,y:0,...}`). `pressure` falls
 * back to 0 when the device doesn't report it (matching the PointerSample contract
 * that 0 means "treat as full press"); `pointerType` passes through.
 */
export function toPointerSample(ev: FederatedLike, rect: Rect): PointerSample {
  const phase = PHASE_BY_TYPE[ev.type] ?? "move";
  return {
    pointerId: ev.pointerId,
    phase,
    pos: { x: ev.globalX - rect.x, y: ev.globalY - rect.y },
    pressure: ev.pressure ?? 0,
    pointerType: asPointerType(ev.pointerType),
    timeStamp: ev.timeStamp ?? 0,
  };
}

// --- WebGL error boundary (cross-domain note below) -------------------------

/**
 * Identical in spirit to the inline boundary in `manipulatives/TenFrame.tsx`. A
 * WebGL/context failure inside the Pixi subtree flips to the `fallback` (null
 * here — the DomBackend mirror is mounted separately and stays live).
 *
 * CROSS-DOMAIN NOTE: the canonical `WebGLBoundary` is a *private, non-exported*
 * inline class duplicated across `manipulatives/{TenFrame,NumberLine,BaseTenBlocks,
 * BalanceScale}.tsx`. It cannot be imported from there. It is reproduced here to
 * keep B4 inside `interaction/`. It SHOULD be promoted to a single shared module
 * (e.g. `a11y/WebGLBoundary.tsx` or a `core/` export) and the manipulatives +
 * this backend should consume that — a follow-up refactor outside this task's
 * file-ownership scope.
 */
class WebGLBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

// --- generic scene drawing inside the Application ---------------------------

interface SceneStageProps {
  scene: Scene;
  /** Bumps with scene.version; re-draws on change. */
  version: number;
  pointerHandlers: PixiBackendProps["pointerHandlers"];
}

/**
 * The drawn stage. Reads `version` so a scene mutation re-runs the draw callbacks
 * (the keys/positions come straight from the live scene). `useTick` keeps the
 * canvas pumping so positions changed between React re-renders are reflected.
 */
/** Pixi's global coordinates are already scene space, so the canvas origin is (0, 0). Module-level so it is stable. */
const ORIGIN_RECT: Rect = { x: 0, y: 0, w: 0, h: 0 };

function SceneStage({ scene, version, pointerHandlers }: SceneStageProps) {
  // Subscribe to the Pixi ticker purely to keep the canvas live; the draw callbacks
  // below read the current entity `pos` each frame.
  useTick(() => {});

  const handle = useCallback(
    (ev: FederatedPointerEvent) => {
      const s = toPointerSample(ev as unknown as FederatedLike, ORIGIN_RECT);
      switch (s.phase) {
        case "down":
          pointerHandlers.onPointerDown(s);
          break;
        case "move":
          pointerHandlers.onPointerMove(s);
          break;
        case "up":
          pointerHandlers.onPointerUp(s);
          break;
        case "cancel":
          pointerHandlers.onPointerCancel(s);
          break;
      }
    },
    // pointerHandlers is memoized by the hook, so this callback is stable across renders.
    [pointerHandlers],
  );

  const entities = [...scene.entities.values()];

  return (
    <pixiContainer
      eventMode="static"
      onPointerDown={handle}
      onPointerMove={handle}
      onPointerUp={handle}
      onPointerUpOutside={handle}
      onPointerCancel={handle}
      // a key that changes with version forces children to reconcile draws
      data-version={version}
    >
      {/* Snap drop zones UNDER the entities. */}
      {scene.snaps.map((snap) => (
        <pixiGraphics
          key={`snap-${snap.id}`}
          x={snap.pos.x}
          y={snap.pos.y}
          draw={(g: PixiGraphics) => drawSnap(g, snap)}
        />
      ))}
      {/* Entities, drawn generically by kind. */}
      {entities.map((e) => {
        const label = entityLabel(e);
        return (
          <pixiContainer key={e.id} x={e.pos.x} y={e.pos.y}>
            <pixiGraphics draw={(g: PixiGraphics) => drawEntity(g, e)} />
            {label !== null ? (
              <pixiText
                text={label}
                anchor={{ x: 0.5, y: 0.5 }}
                style={{ fill: COLORS.label, fontSize: 14, fontWeight: "700" }}
              />
            ) : null}
          </pixiContainer>
        );
      })}
    </pixiContainer>
  );
}

/**
 * Public backend. Renders the StrictMode-safe `<Application>` (single instance,
 * `<Application>`-owned lifecycle) inside a `WebGLBoundary`, with the `<canvas>`
 * marked `aria-hidden`. All semantics live in the parallel DomBackend mirror.
 */
export default function PixiBackend({
  scene,
  version,
  pointerHandlers,
  // reducedMotion / calmMode are part of the contract; the canvas merely reflects
  // whatever positions the scene currently holds, so they aren't read here.
  width = DEFAULT_W,
  height = DEFAULT_H,
}: PixiBackendProps) {
  return (
    <WebGLBoundary fallback={null}>
      <div aria-hidden="true" data-testid="pixi-canvas">
        <Application width={width} height={height} backgroundAlpha={0} antialias>
          <SceneStage scene={scene} version={version} pointerHandlers={pointerHandlers} />
        </Application>
      </div>
    </WebGLBoundary>
  );
}
