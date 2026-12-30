/**
 * Live grounded animal host visible during every activity across all 64 places.
 * Renders the active place's OWN `<Character>` standing on a two-layer multiply contact
 * shadow inside a layout-reserved safe region beside the board (never overlapping pieces,
 * slots, or buttons). Tapping the animal repeats the prompt in its own voice.
 */

import type { CSSProperties } from "react";
import { type AnimalId, Character, type CharacterState } from "../characters";
import { castInfo } from "../characters/roster";
import { useMediaQuery, useShortScreen } from "../viewport";

export interface StageHostProps {
  animal: AnimalId;
  state: CharacterState;
  pulse: number;
  speaking: boolean;
  calm: boolean;
  reducedMotion: boolean;
  side?: "left" | "right";
  onTap: () => void;
}

export function StageHost({
  animal,
  state,
  pulse,
  speaking,
  calm,
  reducedMotion,
  side = "right",
  onTap,
}: StageHostProps) {
  const narrow = useMediaQuery("(max-width: 639px)");
  const short = useShortScreen();
  const size = narrow ? 56 : short ? 68 : 112;

  const ambientShadow: CSSProperties = {
    left: "10%",
    right: "10%",
    bottom: 2,
    height: "14%",
    borderRadius: "50%",
    background: "radial-gradient(ellipse at 50% 50%, rgba(18, 32, 24, 0.42) 0%, rgba(18, 32, 24, 0.14) 60%, transparent 82%)",
    mixBlendMode: "multiply",
  };
  const coreShadow: CSSProperties = {
    left: "24%",
    right: "24%",
    bottom: 5,
    height: "7%",
    borderRadius: "50%",
    background: "radial-gradient(ellipse at 50% 50%, rgba(12, 24, 18, 0.65) 0%, transparent 90%)",
    mixBlendMode: "multiply",
  };

  return (
    <button
      type="button"
      data-testid="stage-host"
      data-animal={animal}
      data-side={side}
      data-speaking={speaking ? "true" : "false"}
      aria-label={`${castInfo(animal).name}, tap to hear again`}
      onClick={onTap}
      className="group relative flex shrink-0 cursor-pointer flex-col items-center justify-end self-end border-0 bg-transparent p-0 focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-jg-ink"
      style={{ width: size, height: size + 8 }}
    >
      {speaking && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-1 rounded-full border-4 border-jg-golden opacity-80"
        />
      )}
      <span aria-hidden="true" className="pointer-events-none absolute block" style={ambientShadow} />
      <span aria-hidden="true" className="pointer-events-none absolute block" style={coreShadow} />
      <span className="relative block">
        <Character
          animal={animal}
          state={state}
          pulse={pulse}
          size={size}
          calm={calm}
          reducedMotion={reducedMotion}
          lively
        />
      </span>
    </button>
  );
}
