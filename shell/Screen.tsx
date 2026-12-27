import { type ReactNode, Suspense } from "react";
import { JungleBackdrop, type JungleVariant, REGION_VARIANT } from "../game/environment";
import { rewardById } from "../rewards/rewardCatalog"; // a reward's name and picture, by id
import { rewardArtUrl } from "../rewards/rewardArt"; // the URL of a reward's picture

/** The background id that is the region painting each play screen would use anyway. */
const BACKGROUND_PREFIX = "background."; // ids look like "background.fact_forest"

/**
 * The painting behind screens without a scene of their own, from the child's background pick. Inputs:
 * the chosen background id, the motion flags. Returns the jungle painting for the starting path or a
 * place, or the whole-jungle map painting.
 */
function ChosenBackdrop({ backgroundId, calm, reducedMotion }: { backgroundId: string | undefined; calm: boolean; reducedMotion: boolean }) {
  const item = backgroundId ? rewardById(backgroundId) : undefined; // the chosen background, if it is a known one
  if (item && item.art.source === "jungle-scene" && backgroundId === `${BACKGROUND_PREFIX}jungle_map`) {
    // The whole jungle as one wide picture, covering the screen behind the content.
    return <div aria-hidden="true" data-testid="chosen-backdrop" data-background={backgroundId} className="absolute inset-0" style={{ backgroundImage: `url(${rewardArtUrl(item)})`, backgroundSize: "cover", backgroundPosition: "center" }} />;
  }
  const region = backgroundId?.startsWith(BACKGROUND_PREFIX) ? backgroundId.slice(BACKGROUND_PREFIX.length) : ""; // "fact_forest" from "background.fact_forest"
  return <JungleBackdrop variant={REGION_VARIANT[region] ?? "journey"} calm={calm} reducedMotion={reducedMotion} />; // a place's painting, or the jungle path
}

/**
 * Every screen but the map (which draws its own, to steer the parallax camera) stands in front of
 * the jungle backdrop, and slides in with a little bounce when it opens (Tyler's slide-in and
 * slide-and-bounce preferences; still under reduced motion and calm mode).
 */
export function Screen({
  view,
  variant,
  background,
  calm,
  reducedMotion,
  grownUp = false,
  backdrop,
  children,
}: {
  view: string;
  /** This screen's own jungle scene; without one it stands in front of the child's chosen background. */
  variant?: JungleVariant;
  /** The child's chosen background id (My Jungle → Places), used when the screen has no scene of its own. */
  background?: string;
  calm: boolean;
  reducedMotion: boolean;
  /** A grown-up-only screen behind the parental gate: its long forms may scroll inside the frame. */
  grownUp?: boolean;
  /** A painting to stand in front of instead of the jungle (the World's sea, a land's biome). */
  backdrop?: ReactNode;
  children: ReactNode;
}) {
  return (
    // Exactly one screen tall and never scrolls (Tyler, 2026-11-01: "I don't want the kids to have to scroll at all"):
    // each view lays itself out inside this frame.
    <main className="relative flex h-[100dvh] flex-col overflow-hidden px-3 py-2 sm:px-8 sm:py-4">
      {backdrop ?? (variant ? <JungleBackdrop variant={variant} calm={calm} reducedMotion={reducedMotion} /> : <ChosenBackdrop backgroundId={background} calm={calm} reducedMotion={reducedMotion} />)} {/* the given painting, else this screen's scene, else the child's chosen background */}
      <div key={view} data-testid="screen" data-view={view} className={`jg-view-in relative z-10 flex min-h-0 flex-1 flex-col ${grownUp ? "overflow-y-auto" : ""}`}>
        <Suspense fallback={null}>{children}</Suspense> {/* a lazy screen shows nothing for the moment its chunk loads (from the offline cache) */}
      </div>
    </main>
  );
}
