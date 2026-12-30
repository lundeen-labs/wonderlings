/**
 * `<JungleBackdrop>`: the place a screen happens in, from the designed world (concept art of
 * 2026-10-17): each map region plays in a close-up painting of its own place (Banana Grove's stage
 * under the banana trees, Rhythm's lily pond, Atlas's cliffs, Pixel's river), and every other screen
 * in the painted world map itself, all in the animals' own glossy cartoon style. The painting is
 * alive (`LivingPainting`: its water ripples, its leaves sway, sun rays and pollen drift); where
 * WebGL2 is unavailable it steps through the spec's 4 sunbeam phases (normal, brighter, peak,
 * returning), made in code from the one painting, 2 s each. The separately drawn leaves, butterflies
 * and props were removed: they were a different art style laid over the scene, and the world is one
 * painting now.
 *
 * The scene slides a little when the camera moves (parallax). Reduced motion or calm mode holds the
 * light still; calm mode also softens the scene and shows Zen the Sloth hanging from the canopy.
 * Purely decorative (`aria-hidden`).
 */

import { type CSSProperties, type ReactNode, useRef } from "react";
import { Character } from "../characters";
import { usePoseOnly } from "../characters/motionGate";
import { PALETTE } from "../palette";
import { LivingPainting } from "./LivingPainting";
import { useParallaxCamera } from "./parallax";
import { useLoopSrc, useSequenceFrame } from "./SpriteLoop";

/** The scenes: the journey map's open jungle, and one per map station. */
export type JungleVariant = "journey" | "grove" | "pond" | "cliffs" | "river";

export const JUNGLE_VARIANTS: readonly JungleVariant[] = ["journey", "grove", "pond", "cliffs", "river"];

/** The backdrop each map region plays in (region ids are the stable catalog ids). */
export const REGION_VARIANT: Record<string, JungleVariant> = {
  number_meadow: "grove",
  fact_forest: "pond",
  place_valley: "cliffs",
  balance_bay: "river",
};

/** The spec's "Ambient Light Filtering (4 sprites needed)": one base background per phase. */
export const SUNBEAM_FRAMES = 4;
export const SUNBEAM_MS = 8000;

export function sceneUrl(variant: JungleVariant, n: number): string {
  // Seesaw River uses the log-free river base painting so the real painted wooden seesaw tilts live on top.
  if (variant === "river") return `${import.meta.env.BASE_URL}sprites/jungle/river_stage_base.webp`;
  return `${import.meta.env.BASE_URL}sprites/jungle/${variant}_${String(n).padStart(2, "0")}.webp`;
}

export interface JungleBackdropProps {
  variant?: JungleVariant;
  /** Calm mode: fewer things on screen, everything still, and Zen the Sloth hangs from the canopy. */
  calm?: boolean;
  /** false: no Zen in calm mode (the play screen while SHOW_PLAY_GUIDES is off: no guide while a child plays). */
  calmGuide?: boolean;
  reducedMotion?: boolean;
  /** Where the camera looks, each coordinate in [0, 1] across the screen. Without it, the pointer leads. */
  focus?: { x: number; y: number } | null;
  /** `fixed` fills the window behind the page; `fill` fills the nearest positioned parent. */
  mode?: "fixed" | "fill";
}

const FILL: CSSProperties = { position: "absolute", inset: 0 };

/**
 * One depth of the jungle in its own compositor layer, a little larger than the screen so a slid
 * layer never shows a bare edge. Moving the camera only slides these boxes (no repaint).
 */
function Layer({ depth, children }: { depth: number; children: ReactNode }) {
  return (
    <div className="jg-layer" style={{ position: "absolute", inset: "-3%" }} data-depth={depth}>
      {children}
    </div>
  );
}

function Scene({ variant, still }: { variant: JungleVariant; still: boolean }) {
  const n = useSequenceFrame(SUNBEAM_FRAMES, SUNBEAM_MS, true, still, 1);
  const src = useLoopSrc(variant, SUNBEAM_FRAMES, n, still);
  if (!src) return null;
  return (
    <img
      src={src}
      fetchPriority="high"
      alt=""
      aria-hidden="true"
      draggable={false}
      data-testid="jungle-scene"
      data-frame={n}
      style={{ ...FILL, width: "100%", height: "100%", objectFit: "cover", pointerEvents: "none" }}
    />
  );
}

const LAYER_CSS =
  ".jg-layer { transition: transform 900ms cubic-bezier(.22,.9,.3,1); will-change: transform; }" +
  ' [data-still="true"] .jg-layer { transition: none; }';

export function JungleBackdrop({ variant = "journey", calm = false, calmGuide = true, reducedMotion = false, focus = null, mode = "fixed" }: JungleBackdropProps) {
  const still = usePoseOnly(reducedMotion, calm);
  const ref = useRef<HTMLDivElement | null>(null);
  useParallaxCamera(ref, still, focus);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-testid="jungle-backdrop"
      data-variant={variant}
      data-still={still ? "true" : "false"}
      data-calm={calm ? "true" : "false"}
      style={{
        position: mode === "fixed" ? "fixed" : "absolute",
        inset: 0,
        zIndex: 0,
        overflow: "hidden",
        pointerEvents: "none",
        background: PALETTE.canopy,
      }}
    >
      <style>{LAYER_CSS}</style>
      <Layer depth={0.2}>
        <LivingPainting
          src={sceneUrl(variant, 1)}
          maskSrc={`${import.meta.env.BASE_URL}sprites/jungle/mask_${variant}.webp`}
          aspect={1664 / 928}
          still={still}
          calm={calm}
          fallback={<Scene variant={variant} still={still} />}
        />
      </Layer>
      {calm && <div style={{ ...FILL, background: "rgba(255, 255, 255, 0.22)" }} />}
      {calm && calmGuide && (
        <div data-testid="calm-zen" style={{ position: "absolute", top: 0, right: "7%" }}>
          <Character animal="zen" state="idle" size={132} calm />
        </div>
      )}
    </div>
  );
}
