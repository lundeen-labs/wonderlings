/**
 * Binds a {@link Scene} to its backends (the accessible DOM mirror + the Pixi
 * canvas) and to the pointer input pipeline (pointer store → gesture arena → scene
 * behaviors). Returns the props each backend needs plus a `commit()` that derives the
 * {@link Answer} and a `pointerHandlers` bag the stage spreads onto its root. How a
 * piece is drawn moving is not this hook's job: the stage's physics world
 * (`game/usePhysics.ts`) reads the scene and its events and runs its own frame loop,
 * only while something moves.
 *
 * Subscription design (correct under React 18/19 concurrent + StrictMode):
 *  - The scene is created EXACTLY ONCE via a lazy `useRef` init. We never rebuild
 *    on re-render or on a StrictMode double-mount (the ref persists).
 *  - React reads scene mutations through `useSyncExternalStore`. The store is a
 *    hook-owned listener `Set`; `getSnapshot` returns `scene.version` (a primitive
 *    that increments on every `bump`, so React's snapshot equality is reliable).
 *  - All mutations funnel through `apply(fn)`: run the behavior (which bumps the
 *    scene's version), then notify the listeners so `useSyncExternalStore` re-reads.
 *    Pointer handlers call `apply` too, so a snap triggers a React re-render exactly
 *    once per event.
 */

import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import type { Scene, SceneEvent } from "./scene";
import { beginDrag, dragTo, endDrag, entityAt, moveEntityToSnap, onSceneEvent, tapEntity } from "./scene";
import type { Answer } from "../player/kernel";
import { createPointerStore, reducePointer, type PointerSample } from "./pointer";
import { createArena, type Arena, type GestureThresholds, type HitResult } from "./arena";
import type { DomBackendProps, PixiBackendProps, PointerHandlers } from "./backends/backend";
import { useAutoCommit } from "../player/autoCommit"; // a correct, settled board answers by itself

export interface UseInteractionOpts {
  reducedMotion: boolean;
  calmMode?: boolean;
  thresholds?: Partial<GestureThresholds>;
  /**
   * Called for every {@link SceneEvent} (pickup / drop) the scene emits — the hook
   * the game layer (characters, player) listens on. Read through a ref, so a fresh
   * closure each render never re-subscribes.
   */
  onEvent?: (ev: SceneEvent) => void;
}

export interface UseInteractionResult {
  scene: Scene;
  version: number;
  domProps: DomBackendProps;
  pixiProps: PixiBackendProps;
  /** Derive the answer from the scene and hand it up. */
  commit: () => void;
  /**
   * Whether the child has changed the board yet. Done waits for it, so tapping Done on an untouched
   * board is not graded as a miss ("So close!") when nothing was tried.
   */
  touched: boolean;
  pointerHandlers: PointerHandlers;
  /** Tap-to-place an entity (free → first open snap; placed → back to its origin). */
  tap: (entityId: string) => void;
}

export function useInteraction(
  buildScene: () => Scene,
  onAnswer: (a: Answer) => void,
  opts: UseInteractionOpts,
): UseInteractionResult {
  // Scene built EXACTLY ONCE (lazy ref init; survives StrictMode double-mount).
  const sceneRef = useRef<Scene | null>(null);
  if (sceneRef.current === null) sceneRef.current = buildScene();
  const scene = sceneRef.current;

  // Forward scene events to the caller (latest closure via ref).
  const onEventRef = useRef(opts.onEvent);
  onEventRef.current = opts.onEvent;
  useEffect(() => onSceneEvent(scene, (ev) => onEventRef.current?.(ev)), [scene]);

  // Hook-owned external store: listeners + version snapshot.
  const listeners = useRef<Set<() => void>>(new Set());
  const subscribe = useCallback((onStoreChange: () => void) => {
    listeners.current.add(onStoreChange);
    return () => {
      listeners.current.delete(onStoreChange);
    };
  }, []);
  const getSnapshot = useCallback(() => scene.version, [scene]);
  const version = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const builtAt = useRef(scene.version);

  const notify = useCallback(() => {
    for (const l of listeners.current) l();
  }, []);

  /** Run a scene behavior (it bumps version), then notify React. */
  const apply = useCallback(
    (fn: () => void) => {
      fn();
      notify();
    },
    [notify],
  );

  // Pointer pipeline (stable across renders).
  const pointerStore = useRef(createPointerStore());
  const arenaRef = useRef<Arena | null>(null);
  if (arenaRef.current === null) arenaRef.current = createArena(opts.thresholds);
  const arena = arenaRef.current;

  // The entity currently under an active pointer-drag (arena resolved "drag").
  const dragId = useRef<string | null>(null);

  const hitAt = useCallback(
    (s: PointerSample): HitResult => {
      const e = entityAt(scene, s.pos);
      return { entityId: e?.id ?? null, draggable: e?.draggable ?? false };
    },
    [scene],
  );

  const onPointerDown = useCallback(
    (s: PointerSample) => {
      reducePointer(pointerStore.current, s);
      const res = arena.resolve(s, hitAt(s));
      // A "down" rarely resolves (only a pan); nothing to commit to the scene yet.
      if (res?.kind === "drag" && res.entityId !== null) {
        dragId.current = res.entityId;
        apply(() => beginDrag(scene, res.entityId!));
      }
    },
    [apply, arena, hitAt, scene],
  );

  const onPointerMove = useCallback(
    (s: PointerSample) => {
      reducePointer(pointerStore.current, s);
      const res = arena.resolve(s, hitAt(s));
      if (res?.kind === "drag" && res.entityId !== null) {
        // First frame the drag latches: lift the entity.
        dragId.current = res.entityId;
        apply(() => {
          beginDrag(scene, res.entityId!);
          dragTo(scene, res.entityId!, s.pos);
        });
        return;
      }
      // Already dragging → follow the pointer.
      if (dragId.current !== null) {
        const id = dragId.current;
        apply(() => dragTo(scene, id, s.pos));
      }
    },
    [apply, arena, hitAt, scene],
  );

  const onPointerUp = useCallback(
    (s: PointerSample) => {
      const res = arena.resolve(s, hitAt(s));
      reducePointer(pointerStore.current, s);
      if (dragId.current !== null) {
        const id = dragId.current;
        dragId.current = null;
        apply(() => endDrag(scene, id));
        return;
      }
      if (res?.kind === "tap" && res.entityId !== null) {
        apply(() => tapEntity(scene, res.entityId!));
      }
    },
    [apply, arena, hitAt, scene],
  );

  const onPointerCancel = useCallback(
    (s: PointerSample) => {
      arena.resolve(s, hitAt(s));
      reducePointer(pointerStore.current, s);
      if (dragId.current !== null) {
        const id = dragId.current;
        dragId.current = null;
        // Treat a cancel like a release with no valid drop: endDrag reverts to home.
        apply(() => endDrag(scene, id));
      }
    },
    [apply, arena, hitAt, scene],
  );

  const commit = useCallback(() => {
    onAnswer(scene.deriveAnswer(scene));
  }, [onAnswer, scene]);

  // Answer by itself once the board is right and has held still (player/autoCommit.ts): only after the child has
  // changed it, never mid-drag (a piece still in the hand waits; its drop is a change that restarts the wait).
  const touched = version !== builtAt.current; // whether the child has changed the board
  useAutoCommit(touched ? scene.deriveAnswer(scene) : null, version, touched, () => {
    if (dragId.current !== null) return false; // a piece is still being carried: wait for its drop
    commit(); // the same commit Done makes
    return true; // answered
  });

  /** Tap-to-place from a non-pointer surface (the stage's keyboard / click path). */
  const tap = useCallback(
    (entityId: string) => {
      apply(() => tapEntity(scene, entityId));
    },
    [apply, scene],
  );

  const onMoveToSnap = useCallback(
    (entityId: string, snapId: string) => {
      apply(() => moveEntityToSnap(scene, entityId, snapId));
    },
    [apply, scene],
  );

  const domProps: DomBackendProps = useMemo(
    () => ({
      scene,
      version,
      onMoveToSnap,
      reducedMotion: opts.reducedMotion,
    }),
    [scene, version, onMoveToSnap, opts.reducedMotion],
  );

  const pointerHandlers: PointerHandlers = useMemo(
    () => ({ onPointerDown, onPointerMove, onPointerUp, onPointerCancel }),
    [onPointerDown, onPointerMove, onPointerUp, onPointerCancel],
  );

  const pixiProps: PixiBackendProps = useMemo(
    () => ({
      scene,
      version,
      pointerHandlers,
      reducedMotion: opts.reducedMotion,
      calmMode: opts.calmMode,
    }),
    [scene, version, pointerHandlers, opts.reducedMotion, opts.calmMode],
  );

  return { scene, version, domProps, pixiProps, commit, touched, pointerHandlers, tap };
}
