/**
 * Jungle Friends: the collection as friendships with the nine jungle animals (Newton, the tenth drawn
 * BrainBuddies animal, guides Clean-Up Creek in Rainy Wetlands, which has no Wonderling yet). A friendship grows
 * one heart for each skill the child masters that this animal cares about, so it is earned only by
 * genuine progress and is the same on every device for the same progress (no randomness, no loot,
 * no timers).
 *
 * The earned ids stored on devices are the eight Wonderling ids (`WONDERLINGS`, one per skill), so
 * every friendship is read from those ids: progress saved before the jungle revamp still loads and
 * shows the same friendships.
 *
 * Which skills grow which friendship (the plan's cast table, `docs/plans/2026-10-16-jungle-revamp.md`):
 * the four station guides grow with their station's skills; Echo the Parrot with the skills that
 * are about maths words (how many, more and less, equals); Palette the Toucan with the first skill
 * of each station, where each picture starts; Sage the Jaguar with the last skill of each station,
 * where each story ends (Seesaw River's two last skills, Equa and Boxy: Equa was its last before Boxy
 * came, and a save must never lose a heart it earned); Zen the Sloth with the skills that take patient, careful building (make
 * ten, teen numbers, tens and ones); and Journey the Butterfly with every skill.
 *
 * Zen and Journey each live in one place of their own (Hammock Hollow and Butterfly Meadow, both charted, not
 * open yet, 2026-12-10) and no longer calm or celebrate in every activity. Their friendships keep exactly the
 * Wonderling ids they had, because hearts are a count of those ids and a save must never lose one: Journey's
 * friendship is the slow one that grows with all your progress while her meadow is being painted.
 */

import type { JungleId } from "../game/characters/types"; // a drawn jungle animal (the region guides and friends are all from the Jungle)
import { WONDERLINGS, type Wonderling, REGIONS } from "./catalog";

export interface Friend {
  animal: JungleId;
  /** The Wonderling ids (one per skill) whose mastery grows this friendship, one heart each. */
  wonderlingIds: readonly string[];
  /** How the friendship grows, in a sentence a grown-up can read to a child. */
  grows: string;
}

/** Every jungle friend, in the order the Jungle Friends screen shows them. */
export const FRIENDS: readonly Friend[] = [
  { animal: "beaker", wonderlingIds: ["tally", "nextdoor", "howmany", "moreless"], grows: "Beaker grows closer with each Banana Grove skill." },
  { animal: "rhythm", wonderlingIds: ["tenny", "sumo"], grows: "Rhythm grows closer with each Lily Pond skill." },
  { animal: "atlas", wonderlingIds: ["teenie", "rodney"], grows: "Atlas grows closer with each Tower Cliffs skill." },
  { animal: "pixel", wonderlingIds: ["equa", "boxy"], grows: "Pixel grows closer with each Seesaw River skill." },
  { animal: "echo", wonderlingIds: ["howmany", "moreless", "equa"], grows: "Echo grows closer with each maths word you learn: how many, more and less, equals." },
  { animal: "palette", wonderlingIds: ["tally", "tenny", "teenie", "equa"], grows: "Palette grows closer with the first skill of each place." },
  // Equa stays (it was Seesaw River's last skill before Boxy), so a save never loses a heart it earned.
  { animal: "sage", wonderlingIds: ["moreless", "sumo", "rodney", "equa", "boxy"], grows: "Sage grows closer with the last skills of each place, where its story ends." },
  { animal: "zen", wonderlingIds: ["tenny", "teenie", "rodney"], grows: "Zen grows closer with the skills that take careful building." },
  { animal: "journey", wonderlingIds: WONDERLINGS.map((m) => m.id), grows: "Journey grows closer with every skill you master, while she waits in Butterfly Meadow." }, // every id kept: hearts never drop
];

/** Hearts earned with this friend: how many of its skills are mastered. Whole numbers only. */
export function friendshipHearts(friend: Friend, owned: ReadonlySet<string>): number {
  return friend.wonderlingIds.reduce((n, id) => (owned.has(id) ? n + 1 : n), 0);
}

/** The friend whose station a mastered skill belongs to: the animal of the friendship moment. */
export function guideForWonderling(wonderling: Wonderling): JungleId {
  return REGIONS.find((r) => r.id === wonderling.region)?.guide ?? "beaker"; // the Jungle's host when a station is unknown
}

/** Each skill as the thing a child practises, for "you kept practising ..." and "master ... to meet". */
export const PRACTICE: Record<string, string> = {
  tally: "counting",
  nextdoor: "one more and one less",
  howmany: "counting how many in all",
  moreless: "more and less",
  tenny: "making ten",
  sumo: "adding within 20",
  teenie: "teen numbers",
  rodney: "tens and ones",
  equa: "the equals sign",
  boxy: "finding the missing number",
};

/** The concepts (from the Wonderling catalog) that grow a friendship, in catalog order. */
export function friendConcepts(friend: Friend): string[] {
  return WONDERLINGS.filter((m) => friend.wonderlingIds.includes(m.id)).map((m) => m.concept);
}
