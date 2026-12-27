/**
 * Where the child is, as the sound engine hears it (docs/plans/specs/audio-music-sfx.md section 2.5): the shell's
 * view, land and region become an AudioScene, and a scene becomes the mix's kind of screen. Pure.
 */
import { REGIONS } from "../rewards/catalog";
import { openPlaceById } from "../story/lands";
import { subjectOf } from "../world/graph";
import type { MixKind } from "./mixMath";
import type { AudioScene, AudioView } from "./sound";
import { SOUND_LANDS, type SoundLandId } from "./soundIds";

/** The Jungle place free play and the warm-up sound like. */
const JUNGLE_PLAY_PLACE = "number_meadow";

/** A land id as a sound land (an unknown id is heard as the Jungle). */
function soundLand(landId: string): SoundLandId {
  return (SOUND_LANDS as readonly string[]).includes(landId) && landId !== "world" ? (landId as SoundLandId) : "jungle";
}

/**
 * The scene for a screen. Input: the shell's view, the land the child is in, the region being played, whether the
 * grown-ups' gate is open and whether a story moment is laid over the map. Returns: silent on the name screens
 * and adding a child (the microphone may be on); quiet for the grown-ups, the grade question and "who is playing?"; the World theme on the World map; the land's theme on the
 * Jungle map and every land page (aside under the journal, My Jungle or a story moment); an area's mix in an
 * activity, in the land its region belongs to (critique M4: from openPlaceById, as the shell does), and free play
 * and the warm-up as a Jungle activity.
 */
export function sceneForView(input: AudioView): AudioScene {
  const { view, landId, regionId, gateOpen, storyMoment } = input;
  if (view === "addChild") return { kind: "silent" }; // a grown-up may be recording the new child's name
  if (gateOpen || view === "parent" || view === "settings" || view === "grade" || view === "who") return { kind: "quiet" };
  switch (view) {
    case "name":
    case "name-edit":
      return { kind: "silent" };
    case "loading": // the app is still opening: effects only, the land's music once it knows where the child is
      return { kind: "quiet" };
    case "world":
      return { kind: "world" };
    case "home":
      return storyMoment ? { kind: "land", land: "jungle", aside: true } : { kind: "land", land: "jungle" };
    case "land":
      return { kind: "land", land: soundLand(landId) };
    case "journal":
    case "collection":
      return { kind: "land", land: soundLand(landId), aside: true };
    case "placement":
    case "sandbox":
      return { kind: "area", land: "jungle", place: JUNGLE_PLAY_PLACE };
    case "activity": {
      if (regionId === null) return { kind: "land", land: soundLand(landId) };
      const open = openPlaceById(regionId); // a live place of an open land, the Jungle's included
      if (open) return { kind: "area", land: soundLand(open.land.id), place: regionId };
      if (REGIONS.some((r) => r.id === regionId)) return { kind: "area", land: "jungle", place: regionId };
      return { kind: "area", land: soundLand(landId), place: regionId };
    }
    default:
      return { kind: "land", land: soundLand(landId) };
  }
}

/** Whether a land plays music under its activities ("music") or keeps them for clean speech ("quiet": reading lands). */
export function activityProfile(land: SoundLandId): "music" | "quiet" {
  if (land === "world") return "music";
  return subjectOf(land) === "reading" ? "quiet" : "music"; // phoneme work needs clean speech (spec 1.1)
}

/** The mix's kind of screen for a scene. Input: the scene. Returns silent, quiet, world, land, activity or reading. */
export function mixKind(scene: AudioScene): MixKind {
  if (scene.kind === "area") return activityProfile(scene.land) === "quiet" ? "reading" : "activity";
  return scene.kind;
}

/** The land whose music a scene plays (the World theme is "world"), or null for the silent and quiet scenes. */
export function sceneLand(scene: AudioScene): SoundLandId | null {
  if (scene.kind === "world") return "world";
  if (scene.kind === "land" || scene.kind === "area") return scene.land;
  return null;
}

/** A short name for a scene, for the `data-sound-scene` diagnostic: silent, quiet, world, land:reef, area:reef/shell_beach. */
export function sceneName(scene: AudioScene): string {
  if (scene.kind === "land") return `land:${scene.land}`;
  if (scene.kind === "area") return `area:${scene.land}/${scene.place}`;
  return scene.kind;
}
