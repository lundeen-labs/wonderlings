/**
 * The jungle world around the activities: each place's painted scene with its light cycle, and the
 * parallax camera that slides it.
 */

export {
  JUNGLE_VARIANTS,
  JungleBackdrop,
  type JungleBackdropProps,
  type JungleVariant,
  REGION_VARIANT,
  SUNBEAM_FRAMES,
  SUNBEAM_MS,
  sceneUrl,
} from "./JungleBackdrop";
export { layerOffset, PARALLAX_REACH, useParallaxCamera } from "./parallax";
export { PlaceBackdrop, type PlaceBackdropProps } from "./PlaceBackdrop";
export { StageHost, type StageHostProps } from "./StageHost";
export { activitySurfaceStyle, envSurfaceStyle } from "./EnvironmentSurface";
export { jungleFrameUrl, sequenceFrame } from "./SpriteLoop";
