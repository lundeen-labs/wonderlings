/**
 * Octopus Cave's pearl path (`number_path`): the numbers to 120 hang in strings of ten pearls, and the
 * child swims Inky the Octopus from his start pearl to the one asked for. A window of three strings is
 * shown (`numberPathLayout.ts`), so each pearl stays at least 56 CSS px on a sideways phone.
 *
 * Moves, all on the `interaction/` runtime (`buildNumberPathScene`; grading reads its `deriveAnswer`):
 *   - drag Inky and let go over a pearl (magnetic: he lands on the nearest one);
 *   - tap a pearl: Inky swims there;
 *   - the step buttons: one pearl back or on (counting), one string up or down (ten less, ten more);
 *   - keyboard: Tab to Inky; Left and Right move one pearl along the path, Up and Down one string.
 * Every pearl is a real button with its number as its name, Inky is a real button, and every move is
 * announced ("Inky on pearl 42"). Done commits; Done on an untouched path asks for a hint instead.
 *
 * CPA tiers (from `cpaLevel`, else the authored `activity.cpa`):
 *   concrete  — Inky's pearls on their threads in the cave, Inky holding the pearl he is on;
 *   pictorial — a plain chart: square cells, the same numbers and moves, an orange pin (deliberately
 *               plain, no cave and no Inky);
 *   abstract  — the sentence only ("38 + 4 = ?") on the {@link AbstractPad}.
 * Both board tiers mark the start pearl with a dashed ring and light every pearl passed on the way
 * (a pattern as well as a colour), so the count is drawn as it is made.
 *
 * Sound cues for the audio system (docs/plans/specs/audio-music-sfx.md): the board names each move in
 * `data-move` on its root ("pearl" for one pearl, "string" for one string, "swim" for a tap or a drag
 * landing on any pearl, "lift" while Inky is held), so the SFX events `pearlpath.lift`,
 * `pearlpath.step-pearl`, `pearlpath.step-string` and `pearlpath.land` can hang off one place.
 *
 * Art: `game/caveArt.tsx` (SVG, reef ink style); the Blender pearl sprite plugs in at `caveSpriteUrl`.
 */
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import type { RendererProps } from "../player/kernel";
import type { HintHighlight } from "../core/types";
import { useInteraction } from "../interaction/useInteraction";
import { entityAt } from "../interaction/scene";
import type { PointerSample, PointerType } from "../interaction/pointer";
import { buildNumberPathScene, pearlId, pearlNumber } from "../scenes/numberPathScene";
import type { SceneTier } from "../scenes/tier";
import { asNumberPath, PEARL_R, PER_STRING, PITCH, pearlPos, SCENE_H, SCENE_W, windowNumbers, type PathSpec } from "./numberPathLayout";
import AbstractPad from "./AbstractPad";
import DoneButton from "../game/DoneButton";
import { sceneRoomInBox, useBoardFitBox } from "../game/boardFit";
import { CaveLedge, Pearl, PearlThread, StepIcon } from "../game/caveArt";
import { Character } from "../game/characters";
import { MarkerPiece } from "../game/art";
import { SHOW_PLAY_GUIDES } from "../core/constants";
import { usePoseOnly } from "../game/characters/motionGate";
import { PALETTE } from "../game/palette";
import "../game/octopusCave.css";

const INK = PALETTE.ink;
/** Every pearl and button is at least this big on screen (CSS px). */
const MIN_TARGET_PX = 56;
/**
 * The smallest a pearl pitch is drawn (CSS px) when the screen is short of room: on a sideways phone, whose task
 * words keep their own band above the path, the pearls are drawn down to here rather than run off screen. Every
 * pearl's press box stays MIN_TARGET_PX, so neighbouring boxes overlap a little and a press at a pearl's centre
 * is always that pearl.
 */
const MIN_PITCH_PX = 36;
/** The biggest a pearl pitch is drawn (CSS px), so a tablet's path stays one calm row of pearls. */
const MAX_PITCH_PX = 100;
/** Scene units of ledge around the strings on each side. */
const MARGIN_X = 16;
const MARGIN_Y = 4;

export interface NumberPathProps extends RendererProps {
  /** Kept for API compatibility with the other renderers; the path is always the DOM/SVG board. */
  testHarness?: boolean;
}

export default function NumberPath(props: NumberPathProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="number-path" data-tier={level}>
      {level === "abstract" ? <AbstractPad {...props} /> : <PearlPathBoard key={level} {...props} tier={level} />}
    </div>
  );
}

/** The pearls a hint rings: a run of pearls (`pulse-ticks`) or one pearl by id (`pulse-snap`). */
export function ringedPearls(highlight: HintHighlight | undefined, shown: readonly number[]): Set<number> {
  const out = new Set<number>();
  if (highlight === undefined) return out;
  if (highlight.kind === "pulse-ticks") {
    const lo = Math.min(highlight.from, highlight.to);
    const hi = Math.max(highlight.from, highlight.to);
    for (const n of shown) if (n >= lo && n <= hi) out.add(n);
  } else if (highlight.kind === "pulse-snap") {
    const n = pearlNumber(highlight.snapId);
    if (n !== null && shown.includes(n)) out.add(n);
  }
  return out;
}

/** The pearls passed from `start` to `at` along the path, `at` included and `start` not. */
export function passedPearls(start: number, at: number): number[] {
  const dir = at >= start ? 1 : -1;
  const out: number[] = [];
  for (let n = start; n !== at; n += dir) out.push(n + dir);
  return out;
}

/** Where a move takes Inky: one pearl along the path, or one string of ten up or down. */
function stepTo(at: number, by: -10 | -1 | 1 | 10, spec: PathSpec): number | null {
  const next = at + by;
  return windowNumbers(spec).includes(next) ? next : null;
}

function asPointerType(t: string): PointerType {
  return t === "pen" || t === "touch" ? t : "mouse";
}

type Move = "pearl" | "string" | "swim" | "lift";

function PearlPathBoard({
  activity,
  reducedMotion,
  calmMode,
  celebrating = false,
  onUntouchedDone,
  onAnswer,
  onSceneEvent,
  hintHighlight,
  tier,
}: NumberPathProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildNumberPathScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene, pointerHandlers, domProps } = interaction;
  const spec = asNumberPath(activity);
  const numbers = windowNumbers(spec);
  const motion = !usePoseOnly(reducedMotion, calmMode);
  const who = "Inky";

  // ---- the scale: one pitch is 56 to 100 CSS px, as wide as the card and as tall as the box allows ----
  const outerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fitBox = useBoardFitBox();
  const [pitchPx, setPitchPx] = useState(64);
  useLayoutEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    const fit = () => {
      const w = outer.clientWidth;
      if (!w) return;
      let px = (w * PITCH) / (SCENE_W + MARGIN_X * 2); // as wide as the card
      const box = fitBox?.current;
      const stage = stageRef.current;
      const room = box && stage ? sceneRoomInBox(box, stage) : null; // the height left for the path
      if (room !== null && room > 0) px = Math.min(px, (room * PITCH) / (SCENE_H + MARGIN_Y * 2));
      setPitchPx(Math.max(MIN_PITCH_PX, Math.min(MAX_PITCH_PX, px)));
    };
    fit();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(fit);
    ro.observe(outer);
    if (fitBox?.current) ro.observe(fitBox.current);
    return () => ro.disconnect();
  }, [fitBox]);
  const scale = pitchPx / PITCH;
  scene.hitMin = MIN_TARGET_PX / scale; // Inky takes a 56 px press whatever the scale

  // ---- where Inky is ----
  const marker = scene.entities.get("marker");
  const held = marker !== undefined && marker.occupies === null; // lifted by a drag
  const at = pearlNumber(marker?.occupies ?? null) ?? spec.start;
  const passed = new Set(passedPearls(spec.start, at));
  const ringed = ringedPearls(hintHighlight, numbers);
  const [message, setMessage] = useState("");
  const [lastMove, setLastMove] = useState<Move | null>(null);

  const moveTo = useCallback(
    (n: number, move: Move) => {
      if (celebrating || !numbers.includes(n)) return;
      domProps.onMoveToSnap("marker", pearlId(n));
      setLastMove(move);
      setMessage(`${who} on pearl ${n}`);
    },
    [celebrating, numbers, domProps, who],
  );
  const step = (by: -10 | -1 | 1 | 10) => {
    const next = stepTo(at, by, spec);
    if (next !== null) moveTo(next, Math.abs(by) === 10 ? "string" : "pearl");
  };

  // ---- pointer: a press on Inky drags him; a press anywhere else is left to the pearl buttons ----
  const activePointer = useRef<number | null>(null);
  const toSample = (ev: React.PointerEvent, phase: PointerSample["phase"]): PointerSample => {
    const r = stageRef.current?.getBoundingClientRect();
    return {
      pointerId: ev.pointerId,
      phase,
      pos: { x: (ev.clientX - (r?.left ?? 0)) / scale - MARGIN_X, y: (ev.clientY - (r?.top ?? 0)) / scale - MARGIN_Y },
      pressure: ev.pressure ?? 0,
      pointerType: asPointerType(ev.pointerType),
      timeStamp: ev.timeStamp ?? 0,
    };
  };
  const onPointerDown = (ev: React.PointerEvent) => {
    if (celebrating || activePointer.current !== null) return;
    if (ev.button !== undefined && ev.button > 0) return;
    const s = toSample(ev, "down");
    if (entityAt(scene, s.pos) === null) return; // not on Inky: a pearl button takes the tap
    activePointer.current = ev.pointerId;
    try {
      (ev.currentTarget as HTMLElement).setPointerCapture?.(ev.pointerId);
    } catch {
      /* synthetic events in tests have no active pointer */
    }
    pointerHandlers.onPointerDown(s);
  };
  const onPointerMove = (ev: React.PointerEvent) => {
    if (activePointer.current !== ev.pointerId) return;
    pointerHandlers.onPointerMove(toSample(ev, "move"));
    if (scene.entities.get("marker")?.occupies === null) setLastMove("lift");
  };
  const finish = (ev: React.PointerEvent, phase: "up" | "cancel") => {
    if (activePointer.current !== ev.pointerId) return;
    activePointer.current = null;
    const s = toSample(ev, phase);
    if (phase === "up") pointerHandlers.onPointerUp(s);
    else pointerHandlers.onPointerCancel(s);
    const landed = pearlNumber(scene.entities.get("marker")?.occupies ?? null);
    if (landed !== null) {
      setLastMove("swim");
      setMessage(`${who} on pearl ${landed}`);
    }
  };

  // ---- keyboard on Inky: Left / Right one pearl, Up / Down one string ----
  const onInkyKey = (ev: React.KeyboardEvent) => {
    const by = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -10, ArrowDown: 10 } as const)[ev.key as "ArrowLeft"];
    if (by === undefined) return;
    ev.preventDefault();
    step(by);
  };

  const commit = interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone;
  const W = SCENE_W + MARGIN_X * 2;
  const H = SCENE_H + MARGIN_Y * 2;
  const px = (v: number) => v * scale; // scene units to CSS px
  const inkyPos = marker?.pos ?? pearlPos(spec, spec.start);
  const hitBox = Math.max(MIN_TARGET_PX, px(PEARL_R * 2 + 12));
  const rows = Array.from({ length: numbers.length / PER_STRING }, (_, i) => numbers.slice(i * PER_STRING, (i + 1) * PER_STRING));
  const label = `Inky's pearl path: strings of ten pearls from ${numbers[0]} to ${numbers[numbers.length - 1]}. Inky is on pearl ${at}.`;

  return (
    // On a sideways phone the Map and sound buttons float over the board's top corners: the path starts below them.
    <div ref={outerRef} data-testid="pearl-path" data-board="pearls" data-move={lastMove ?? undefined} className="short:pt-12">
      {/* biome-ignore lint/a11y/useSemanticElements: the path is a pointer-driven drag surface, not a form; a <fieldset> would add form layout to an absolutely positioned board. */}
      <div
        ref={stageRef}
        role="group"
        aria-label={label}
        data-testid="pearl-stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={(ev) => finish(ev, "up")}
        onPointerCancel={(ev) => finish(ev, "cancel")}
        style={{ position: "relative", width: px(W), height: px(H), margin: "0 auto", touchAction: "pan-y", userSelect: "none" }}
      >
        {/* The cave and the threads, under everything (decorative). */}
        <svg aria-hidden="true" width={px(W)} height={px(H)} viewBox={`${-MARGIN_X} ${-MARGIN_Y} ${W} ${H}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
          <CaveLedge w={SCENE_W} h={SCENE_H} />
          {rows.map((row) => {
            const y = pearlPos(spec, row[0]).y;
            return <PearlThread key={row[0]} x0={pearlPos(spec, row[0]).x - PEARL_R - 8} x1={pearlPos(spec, row[row.length - 1]).x + PEARL_R + 8} y={y} />;
          })}
        </svg>

        {/* Inky, drawn under the pearls so the number he holds stays readable; lifted above them while carried. */}
        <span
          aria-hidden="true"
          data-testid="inky-art"
          className={motion && !held ? (celebrating ? "inky-swim inky-bob" : "inky-swim") : undefined}
          style={{
            position: "absolute",
            left: px(inkyPos.x + MARGIN_X) - px(PITCH * 1.1) / 2,
            top: px(inkyPos.y + MARGIN_Y) - px(PITCH * 0.9),
            width: px(PITCH * 1.1),
            height: px(PITCH * 1.1),
            zIndex: held ? 30 : 5,
            pointerEvents: "none",
          }}
        >
          {SHOW_PLAY_GUIDES ? (
            <Character animal="inky" state={celebrating ? "celebrate1" : "idle"} size={px(PITCH * 1.1)} reducedMotion={reducedMotion} calm={calmMode} />
          ) : (
            <MarkerPiece animal="inky" w={px(PITCH * 1.1)} h={px(PITCH * 1.1)} />
          )}
        </span>

        {/* The pearls: each one a button named by its number. */}
        {numbers.map((n) => {
          const c = pearlPos(spec, n);
          const size = Math.max(MIN_TARGET_PX, px(PEARL_R * 2 + 10));
          const here = n === at;
          const lit = passed.has(n);
          const name = `pearl ${n}${here ? `, Inky is here` : ""}${n === spec.start ? ", start" : ""}`;
          return (
            <button
              key={n}
              type="button"
              tabIndex={-1}
              data-testid={`pearl-${n}`}
              data-here={here ? "true" : undefined}
              data-lit={lit ? "true" : undefined}
              aria-label={name}
              disabled={celebrating}
              onClick={() => moveTo(n, "swim")}
              style={{
                position: "absolute",
                left: px(c.x + MARGIN_X) - size / 2,
                top: px(c.y + MARGIN_Y) - size / 2,
                width: size,
                height: size,
                padding: 0,
                border: 0,
                borderRadius: "50%",
                background: "transparent",
                cursor: celebrating ? "default" : "pointer",
                zIndex: 10,
              }}
            >
              <svg aria-hidden="true" width={size} height={size} viewBox={`${-size / 2 / scale} ${-size / 2 / scale} ${size / scale} ${size / scale}`} style={{ display: "block", overflow: "visible" }}>
                <g className={motion && celebrating && lit ? "pearl-twinkle" : undefined} style={motion && celebrating && lit ? { animationDelay: `${passedPearls(spec.start, at).indexOf(n) * 90}ms` } : undefined}>
                  <Pearl x={0} y={0} r={PEARL_R} n={n} lit={lit} />
                </g>
                {n === spec.start && <circle cx={0} cy={0} r={PEARL_R + 6} fill="none" stroke={INK} strokeWidth={3} strokeDasharray="4 6" />}
                {here && <InkyHold r={PEARL_R} />}
                {ringed.has(n) && (
                  <g data-testid="hint-ring" data-pearl={n} className={motion ? "pearl-hint-pulse" : undefined}>
                    <circle cx={0} cy={0} r={PEARL_R + 11} fill="none" stroke={PALETTE.orange} strokeWidth={6} />
                    <circle cx={0} cy={0} r={PEARL_R + 6} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="6 5" />
                  </g>
                )}
              </svg>
            </button>
          );
        })}

        {/* Inky (or the marker) as a button: drag him, or Tab to him and use the arrow keys. */}
        <button
          type="button"
          data-testid="inky"
          aria-label={`Inky the octopus, on ${at}`}
          aria-describedby="pearl-path-keys"
          disabled={celebrating}
          onKeyDown={onInkyKey}
          className={motion && !held ? "inky-swim" : undefined}
          style={{
            position: "absolute",
            left: px(inkyPos.x + MARGIN_X) - hitBox / 2,
            top: px(inkyPos.y + MARGIN_Y) - hitBox / 2,
            width: hitBox,
            height: hitBox,
            padding: 0,
            border: 0,
            borderRadius: "50%",
            background: "transparent",
            cursor: celebrating ? "default" : held ? "grabbing" : "grab",
            touchAction: "none",
            outlineOffset: 3,
            zIndex: 20,
          }}
        />
        <span id="pearl-path-keys" className="sr-only">
          Left and right arrows move one pearl. Up and down arrows move one string of ten.
        </span>
      </div>

      {/* One pearl back or on, Done, one string up or down. On a sideways phone the row keeps to the right, clear of
          the guide in the bottom-left corner. */}
      <div className="flex flex-wrap items-end justify-center gap-2 short:justify-end short:gap-1">
        <StepButton label="Back one pearl" arrow="◀" icon="pearl" disabled={celebrating || stepTo(at, -1, spec) === null} onClick={() => step(-1)} testId="step-back" />
        <StepButton label="On one pearl" arrow="▶" icon="pearl" disabled={celebrating || stepTo(at, 1, spec) === null} onClick={() => step(1)} testId="step-on" />
        <DoneButton testId="numberpath-done" onClick={commit} disabled={celebrating} />
        <StepButton label="Up one string: ten less" arrow="▲" icon="string" disabled={celebrating || stepTo(at, -10, spec) === null} onClick={() => step(-10)} testId="step-up" />
        <StepButton label="Down one string: ten more" arrow="▼" icon="string" disabled={celebrating || stepTo(at, 10, spec) === null} onClick={() => step(10)} testId="step-down" />
      </div>

      <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="pearl-path-live">
        {message}
      </div>
    </div>
  );
}

/** Inky's purple. */
const INKY = "#9C6BD3";

/**
 * Inky's arm tips curled round the front of the pearl he is on, so he is seen holding it while his head
 * peeks over the top (his body is drawn behind the pearls, so the number he holds stays readable).
 */
function InkyHold({ r }: { r: number }) {
  const arm = (side: 1 | -1) => `M ${side * (r + 6)} ${-r * 0.2} C ${side * (r + 12)} ${r * 0.5}, ${side * r * 0.75} ${r * 1.05}, ${side * r * 0.35} ${r * 0.88}`;
  return (
    <g data-testid="inky-hold">
      <circle cx={0} cy={0} r={r + 3} fill="none" stroke={INK} strokeWidth={4} />
      {([-1, 1] as const).map((side) => (
        <g key={side}>
          <path d={arm(side)} fill="none" stroke={INK} strokeWidth={12} strokeLinecap="round" />
          <path d={arm(side)} fill="none" stroke={INKY} strokeWidth={7} strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

/** A step button: an arrow over a pearl (one along) or a little string (ten), at least 56 px. */
function StepButton({
  label,
  arrow,
  icon,
  disabled,
  onClick,
  testId,
}: {
  label: string;
  arrow: string;
  icon: "pearl" | "string";
  disabled: boolean;
  onClick: () => void;
  testId: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-16 w-16 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border-[3px] border-jg-ink bg-[#FFF8E7] text-xl font-black text-jg-ink shadow-[0_4px_0_var(--color-jg-ink)] active:translate-y-1 disabled:cursor-default disabled:opacity-40"
    >
      <span aria-hidden="true" className="leading-none">
        {arrow}
      </span>
      <StepIcon kind={icon} pictorial={false} />
    </button>
  );
}
