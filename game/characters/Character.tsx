/**
 * `<Character>`: one jungle companion, animated frame by frame from its illustrated sprite
 * sequences, as Tyler's BrainBuddies spec chose. Every step of the shared clock picks the frame
 * (`spriteAt`) and swaps the image only when the frame changes. The character appears as soon as
 * its first frame is decoded; a frame that is still on its way leaves the previous one on screen,
 * so a swap never flashes, and an animated character decodes the rest of its frames when idle.
 *
 * Decorative by default (`aria-hidden`), because the words on screen carry every instruction.
 * Give it a `label` and it becomes one `role="img"` with that name.
 */

import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { PALETTE } from "../palette";
import { ClockContext } from "./clock";
import { CONFETTI_STILL_MS, confettiAt, starPath } from "./confetti";
import { usePoseOnly } from "./motionGate";
import { prefetch, prefetchAnimal, useShownUrl } from "./registry";
import { useMouth } from "../../audio/mouth";
import { useFrameScale } from "./frameScale";
import { frameUrl, MOUTH_FRAMES, mouthUrl, SEQUENCE_FRAMES, type SpriteFrame, spriteAt, staggerMs } from "./sprites";
import { extraFrames, useExtras } from "./extras"; // the animal's shipped extended library (variants of each state)
import { type AnimalId, type CharacterState, STATE_DURATION_MS } from "./types";

export interface CharacterProps {
  animal: AnimalId;
  state: CharacterState;
  /** Width and height in CSS pixels. */
  size: number;
  /** Change it to replay the current state (two first-try answers in a row both celebrate). */
  pulse?: number;
  reducedMotion?: boolean;
  calm?: boolean;
  /** A colour wash over the body; Pixel the Chameleon uses it to change colour. */
  tint?: string;
  lively?: boolean;
  /** Called once when a state's time is up and the character has returned to idle. */
  onStateEnd?: (state: CharacterState) => void;
  /** An accessible name. Without it the character is decorative. */
  label?: string;
}

const CONFETTI_COLOURS = [
  PALETTE.orange,
  PALETTE.sky,
  PALETTE.lemon,
  PALETTE.purple,
  PALETTE.coral,
  PALETTE.aqua,
  PALETTE.golden,
  PALETTE.mint,
];

function livelyExpressionAt(ageMs: number, stagger: number): "B" | "E" | null {
  const c = (Math.max(0, ageMs) + stagger) % 14_000;
  if (c >= 5200 && c < 5800) return "B";
  return null;
}

const STEP_MS = 1000 / 60;

function Confetti({ t, still }: { t: number; still: boolean }) {
  const pieces = confettiAt(still ? CONFETTI_STILL_MS : t, STATE_DURATION_MS.celebrate3);
  return (
    <svg
      viewBox="0 0 200 200"
      width="100%"
      height="100%"
      overflow="visible"
      style={{ position: "absolute", inset: 0, overflow: "visible", pointerEvents: "none" }}
      aria-hidden="true"
      data-confetti=""
    >
      {pieces.map((p, i) => {
        const colour = CONFETTI_COLOURS[i % CONFETTI_COLOURS.length];
        const kind = i % 3;
        return (
          <g
            key={i}
            transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.r.toFixed(0)})`}
            opacity={p.o.toFixed(2)}
          >
            {kind === 0 ? (
              <rect x={-4} y={-2.5} width={8} height={5} rx={1.5} fill={colour} />
            ) : kind === 1 ? (
              <path d={starPath(0, 0, 5.5)} fill={colour} />
            ) : (
              <circle r={3.2} fill={colour} />
            )}
          </g>
        );
      })}
    </svg>
  );
}

function SpriteView({ animal, state, size, pulse = 0, reducedMotion, calm, tint, lively = false, onStateEnd, label }: CharacterProps) {
  const clock = useContext(ClockContext);
  const still = usePoseOnly(reducedMotion, calm);
  const stillRef = useRef(still);
  stillRef.current = still;
  const born = useRef(clock.now());
  const since = useRef(clock.now());
  const current = useRef<CharacterState>(state);
  const onEnd = useRef(onStateEnd);
  onEnd.current = onStateEnd;
  const [frame, setFrame] = useState<SpriteFrame>(() => spriteAt(state, 0, 0, still));
  const [livelyMouth, setLivelyMouth] = useState<"B" | "E" | null>(null);
  const [confettiT, setConfettiT] = useState(0);
  const [shown, setShown] = useState<CharacterState>(state);
  const extras = useExtras(animal, SEQUENCE_FRAMES); // its shipped extras, [] until the manifest arrives
  const extrasRef = useRef(extras); // read by the per-frame callback without re-subscribing
  extrasRef.current = extras; // always the latest list
  const pulseRef = useRef(pulse); // how many state entries so far: picks the variant
  pulseRef.current = pulse; // always the latest pulse

  const apply = useCallback((now: number) => {
    let ended: CharacterState | null = null;
    const s = current.current;
    if (s !== "idle" && now - since.current >= STATE_DURATION_MS[s]) {
      ended = s;
      since.current += STATE_DURATION_MS[s];
      current.current = "idle";
    }
    const t = now - since.current;
    // the frame on screen: state, time into it, age, still pose, stagger, and the variant from extras + pulse
    const age = now - born.current;
    const stagger = staggerMs(animal);
    const next = spriteAt(current.current, t, age, stillRef.current, stagger, extrasRef.current, pulseRef.current);
    setFrame((prev) => (prev.sequence === next.sequence && prev.n === next.n && prev.confetti === next.confetti ? prev : next));
    setShown(current.current);
    const nextMouth = lively && !stillRef.current && current.current === "idle" && next.sequence === "idle" ? livelyExpressionAt(age, stagger) : null;
    setLivelyMouth((prev) => (prev === nextMouth ? prev : nextMouth));
    if (next.confetti && !stillRef.current) setConfettiT(Math.floor(t / STEP_MS) * STEP_MS);
    if (ended) onEnd.current?.(ended);
  }, [animal, lively]);

  // Start the state (again, when `pulse` changes) before the browser paints.
  useLayoutEffect(() => {
    current.current = state;
    since.current = clock.now();
    apply(clock.now());
  }, [state, pulse, clock, apply]);

  // A switch of reduced motion or calm mode re-poses at once.
  useLayoutEffect(() => {
    apply(clock.now());
  }, [still, clock, apply]);

  useEffect(() => clock.subscribe(apply), [clock, apply]);

  useEffect(() => {
    if (!still) return prefetchAnimal(animal);
    // The talking frames are wanted even when the animal holds still: lip sync is speech, not motion.
    return prefetch(`mouth:${animal}`, MOUTH_FRAMES.map((m) => mouthUrl(animal, m)));
  }, [animal, still]);

  // Once the manifest is in, warm the extra frames too (only when the animal moves: a still animal never shows them).
  useEffect(() => {
    if (!still && extras.length) return prefetch(`extras:${animal}`, extraFrames(animal, extras, frameUrl)); // decode them in idle time
  }, [animal, still, extras]);

  // While this animal speaks, it holds its resting pose and its mouth follows the words (lip sync).
  const mouth = useMouth(animal);
  const exprMouth = mouth ?? (!still && shown === "idle" && frame.sequence === "idle" ? livelyMouth : null);
  const frameKey = exprMouth ? `mouth_${exprMouth}` : `${frame.sequence}_${String(frame.n).padStart(2, "0")}`;
  const frameScale = useFrameScale(animal, frameKey);
  const scaleTransform = frameScale !== 1 ? `scale(${frameScale})` : undefined;
  const src = useShownUrl(exprMouth ? mouthUrl(animal, exprMouth) : frameUrl(animal, frame.sequence, frame.n));
  if (!src) {
    // Its first frame is still on its way: hold the square so the layout never jumps.
    return (
      <div
        style={{ width: size, height: size }}
        data-testid="character"
        data-animal={animal}
        data-state={shown}
        data-loading="true"
        {...nameProps(label)}
      />
    );
  }
  return (
    <div
      style={{ position: "relative", width: size, height: size }}
      data-testid="character"
      data-animal={animal}
      data-state={shown}
      data-frame={frameKey}
      data-face={mouth ? "mouth" : exprMouth ? "lively" : "core"}
      data-speaking={mouth ? "true" : undefined}
      data-still={still ? "true" : "false"}
      {...nameProps(label)}
    >
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        draggable={false}
        style={{
          display: "block",
          width: size,
          height: size,
          userSelect: "none",
          transform: scaleTransform,
          transformOrigin: "50% 93%",
        }}
      />
      {tint && (
        <div
          data-tint={tint}
          style={{
            position: "absolute",
            inset: 0,
            background: tint,
            mixBlendMode: "color",
            WebkitMaskImage: `url("${src}")`,
            maskImage: `url("${src}")`,
            WebkitMaskSize: "100% 100%",
            maskSize: "100% 100%",
            pointerEvents: "none",
            transform: scaleTransform,
            transformOrigin: "50% 93%",
          }}
        />
      )}
      {frame.confetti && <Confetti t={confettiT} still={still} />}
    </div>
  );
}

/** One named image, or decorative and hidden from assistive technology. */
function nameProps(label: string | undefined) {
  return label ? ({ role: "img", "aria-label": label } as const) : ({ "aria-hidden": true } as const);
}

/** A jungle companion in a given state. */
export function Character(props: CharacterProps) {
  return <SpriteView key={props.animal} {...props} />;
}
