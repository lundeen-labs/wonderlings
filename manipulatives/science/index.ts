/**
 * The six Wave C science boards, and the table that picks a board for a science item's kind. The player looks
 * up `SCIENCE_BOARDS[item.type]` and renders it with `ScienceBoardProps`. No side effects at import.
 */

import type { ComponentType } from "react"; // the board component type
import type { ScienceItem } from "../../content/scienceKinds"; // the item union, whose `type` keys the table
import GlowCave from "./GlowCave"; // light_dark_see
import HabitatHills from "./HabitatHills"; // habitat_sort
import MaterialsMarket from "./MaterialsMarket"; // material_sort
import NeedsGarden from "./NeedsGarden"; // needs_provider
import PushPark from "./PushPark"; // push_pull
import WarmLedge from "./WarmLedge"; // sun_shade
import type { ItemOf, ScienceBoardProps } from "./types"; // the props every board takes and the item narrowing

export { GlowCave, HabitatHills, MaterialsMarket, NeedsGarden, PushPark, WarmLedge }; // each board by name
export type { ItemOf, ScienceBoardProps } from "./types"; // the props and the item narrowing

/** The board for each science kind; each entry takes the props of its own kind, so a missing kind is a compile error. */
export const SCIENCE_BOARDS: { [K in ScienceItem["type"]]: ComponentType<ScienceBoardProps<ItemOf<K>>> } = {
  needs_provider: NeedsGarden, // Give It What It Needs
  habitat_sort: HabitatHills, // Who Lives Where?
  push_pull: PushPark, // Roll and Push
  sun_shade: WarmLedge, // Sun, Shade and Warm
  material_sort: MaterialsMarket, // Materials Market
  light_dark_see: GlowCave, // Dark Cave Torch
};

/**
 * The board for one science item, typed for a caller that holds the whole `ScienceItem` union. The table
 * lookup by `item.type` always picks the board of that item's own kind, which is what makes the widening safe.
 */
export function scienceBoardFor(item: ScienceItem): ComponentType<ScienceBoardProps<ScienceItem>> {
  return SCIENCE_BOARDS[item.type] as ComponentType<ScienceBoardProps<ScienceItem>>; // the board of the item's own kind
}
