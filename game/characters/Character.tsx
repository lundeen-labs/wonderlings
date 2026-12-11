/**
 * `<Character>`: one jungle animal, animated frame by frame from its illustrated sprite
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
import { frameUrl, MOUTH_FRAMES, mouthUrl, type SpriteFrame, spriteAt, staggerMs } from "./sprites";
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

function SpriteView({ animal, state, size, pulse = 0, reducedMotion, calm, tint, onStateEnd, label }: CharacterProps) {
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
  const [confettiT, setConfettiT] = useState(0);
  const [shown, setShown] = useState<CharacterState>(state);

  const apply = useCallback((now: number) => {
    let ended: CharacterState | null = null;
    const s = current.current;
    if (s !== "idle" && now - since.current >= STATE_DURATION_MS[s]) {
      ended = s;
      since.current += STATE_DURATION_MS[s];
      current.current = "idle";
    }
    const t = now - since.current;
    const next = spriteAt(current.current, t, now - born.current, stillRef.current, staggerMs(animal));
    setFrame((prev) => (prev.sequence === next.sequence && prev.n === next.n && prev.confetti === next.confetti ? prev : next));
    setShown(current.current);
    if (next.confetti && !stillRef.current) setConfettiT(Math.floor(t / STEP_MS) * STEP_MS);
    if (ended) onEnd.current?.(ended);
  }, [animal]);

  // Start the state (again, when `pulse` changes) before the browser paints.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `pulse` replays the same state
  useLayoutEffect(() => {
    current.current = state;
    since.current = clock.now();
    apply(clock.now());
  }, [state, pulse, clock, apply]);

  // A switch of reduced motion or calm mode re-poses at once.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `still` is the trigger (apply reads it through a ref)
  useLayoutEffect(() => {
    apply(clock.now());
  }, [still, clock, apply]);

  useEffect(() => clock.subscribe(apply), [clock, apply]);

  useEffect(() => {
    if (!still) prefetchAnimal(animal);
    // The talking frames are wanted even when the animal holds still: lip sync is speech, not motion.
    else prefetch(`mouth:${animal}`, MOUTH_FRAMES.map((m) => mouthUrl(animal, m)));
  }, [animal, still]);

  // While this animal speaks, it holds its resting pose and its mouth follows the words (lip sync).
  const mouth = useMouth(animal);
  const src = useShownUrl(mouth ? mouthUrl(animal, mouth) : frameUrl(animal, frame.sequence, frame.n));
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
      data-frame={mouth ? `mouth_${mouth}` : `${frame.sequence}_${String(frame.n).padStart(2, "0")}`}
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
        style={{ display: "block", width: size, height: size, userSelect: "none" }}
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

/** A jungle animal in a given state. */
export function Character(props: CharacterProps) {
  return <SpriteView key={props.animal} {...props} />;
}
