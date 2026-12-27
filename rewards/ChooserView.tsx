/**
 * The chooser (expansion plan §4, "Where the child chooses"): the child picks the map background
 * ("Places"), the colour theme ("Colours") and the corner buddy, a Wonderling ("Buddy"), from
 * what they own. Every item is shown. Ones not earned yet stay visible but cannot be picked: the
 * button is disabled, drawn with a dashed outline and a faded picture, and points with
 * `aria-describedby` at the words saying how to earn it. The current pick is marked by a tick icon
 * and the word "Chosen", never by colour alone. Default, calm and high-contrast colours are always
 * pickable (accessibility is never a reward; `isAvailable` sees their `alwaysOwned` rule).
 *
 * One screen, no scrolling: the header holds Back and the three kind buttons; the items sit in a
 * `PagedGrid` turned with the ◀ ▶ arrows. The shell owns all state; a pick calls `onChoose`.
 */

import { type ReactNode, useId, useState } from "react"; // icon slots, stable ids for aria-describedby, the open kind
import { PagedGrid } from "../game/PagedGrid"; // pages with arrows instead of scrolling
import { jungleButton } from "../game/environment/ui"; // the shared button looks
import { isAvailable } from "./earn"; // whether an item can be chosen (always owned, or earned)
import { BACKGROUNDS, CHARACTERS, describeRule, THEMES } from "./rewardCatalog"; // the items per kind, and rules in words
import { ChosenIcon, PaletteIcon, PlaceIcon, rewardArtUrl } from "./rewardArt"; // picture URLs and the state icons
import { DEFAULT_THEME_ID } from "./applyTheme"; // the theme used when nothing is chosen
import type { RewardItem } from "./rewardTypes"; // the catalogue item shape

/** The three things a child chooses, the same strings as the keys of the `choices` store. */
export type ChoiceKey = "background" | "theme" | "companion"; // map scenery, colour set, corner buddy (the stored key keeps its old name)

/** The child's saved choices, one optional item id per key (unset means the default). */
export interface Choices {
  background?: string; // a BACKGROUNDS id, e.g. "background.fact_forest"
  theme?: string; // a THEMES id, e.g. "theme.autumn"
  companion?: string; // a CHARACTERS id (a Wonderling), e.g. "tally"
}

export interface ChooserViewProps {
  /** Ids of the rewards the child owns (the keys of the `rewardsOwned` store). */
  owned: ReadonlySet<string>;
  /** The saved choices; unset keys fall back to `DEFAULT_CHOICES`. */
  choices: Choices;
  /** Called when the child picks an available item: the choice key and the item id. */
  onChoose: (key: ChoiceKey, id: string) => void;
  /** Return to the previous surface (shell-owned navigation). */
  onBack: () => void;
}

/** The background used when none is chosen: the jungle path, always owned. */
export const DEFAULT_BACKGROUND_ID = "background.journey"; // the starting scenery

/** What each key means when the child has not chosen yet; no buddy is shown by default. */
export const DEFAULT_CHOICES: Readonly<Choices> = { background: DEFAULT_BACKGROUND_ID, theme: DEFAULT_THEME_ID }; // the starting looks

/**
 * The item id in effect for one key. Inputs: the saved choices and a key. Returns the saved id, or
 * the default for that key (undefined for the buddy). Changes nothing.
 */
export function effectiveChoice(choices: Choices, key: ChoiceKey): string | undefined {
  return choices[key] ?? DEFAULT_CHOICES[key]; // the saved pick wins over the default
}

/** One kind button's set-up: its key, its word, the items it lists and the arrow-label noun. */
interface KindTab {
  key: ChoiceKey; // which choice it changes
  label: string; // the word under its picture
  items: readonly RewardItem[]; // the catalogue items of this kind
  noun: string; // what the arrows say ("More places")
}

/** The three kinds in the order the header shows them. */
const KIND_TABS: readonly KindTab[] = [
  { key: "background", label: "Places", items: BACKGROUNDS, noun: "places" }, // the scenery behind map and play
  { key: "theme", label: "Colours", items: THEMES, noun: "colours" }, // the whole app's colour set
  { key: "companion", label: "Buddy", items: CHARACTERS, noun: "buddies" }, // the Wonderling in the corner
];

/** The narrowest a choice card may be, in CSS px. */
const CHOICE_CARD_MIN_WIDTH = 128; // a readable picture plus the "Chosen" mark

/** Every choice card's height, in CSS px (PagedGrid shrinks a lone row to the room it has). */
const CHOICE_CARD_HEIGHT = 150; // picture, name and the chosen mark

/**
 * The small picture on a kind button. Input: the kind. Returns its icon: a landscape for places,
 * a palette for colours, and the first Wonderling's picture for the buddy.
 */
function KindIcon({ kind }: { kind: ChoiceKey }): ReactNode {
  if (kind === "background") return <PlaceIcon size={28} />; // a little landscape
  if (kind === "theme") return <PaletteIcon size={28} />; // a painter's palette
  return <img src={rewardArtUrl(CHARACTERS[0])} alt="" aria-hidden="true" draggable={false} className="h-8 w-8 object-contain" />; // a Wonderling's own picture
}

/**
 * One item the child may pick. Inputs: the item, whether it is available, whether it is the current
 * pick, the id of its rule words and the pick handler. Returns a button that is disabled (and
 * described by its rule) when not yet earned, and marked with a tick and "Chosen" when picked.
 */
function ChoiceCard({ item, available, chosen, ruleId, onPick }: { item: RewardItem; available: boolean; chosen: boolean; ruleId: string; onPick: () => void }) {
  const isScene = item.art.source === "jungle-scene"; // scenes fill the frame; animal sprites sit whole inside it
  const frame = chosen
    ? "border-[5px] border-solid border-jg-ink bg-jg-golden shadow-[0_6px_0_rgba(43,35,64,0.3)]" // the pick: the thickest outline
    : available
      ? "border-[3px] border-solid border-jg-ink bg-white shadow-[0_5px_0_rgba(43,35,64,0.22)]" // available: a solid card
      : "border-[3px] border-dashed border-jg-ink/50 bg-white/60 cursor-not-allowed"; // not yet: a soft dashed outline
  return (
    <button
      type="button" // never submits a form
      data-testid={`choice-${item.id}`} // lets tests find one item
      data-chosen={chosen ? "true" : "false"} // the current pick, for tests
      data-available={available ? "true" : "false"} // pickable or not yet, for tests
      disabled={!available} // a locked item cannot be picked
      aria-pressed={chosen} // a screen reader hears "pressed" on the current pick
      aria-describedby={available ? undefined : ruleId} // a locked item reads its rule
      data-wiggle={available ? "" : undefined} // only pickable items wiggle on tap
      onClick={onPick} // the shell saves and applies the pick
      className={`jg-friend flex h-full w-full flex-col items-center gap-1 overflow-hidden rounded-[20px] p-1.5 text-center text-jg-ink ${available ? "cursor-pointer" : ""} ${frame}`} // a card that fills its grid cell
    >
      <img
        src={rewardArtUrl(item)} // the item's picture, a file the app ships
        alt="" // decorative: the name below says what it is
        aria-hidden="true" // keep the picture out of the reading order
        draggable={false} // a tap should not start an image drag
        className={`min-h-0 w-full flex-1 rounded-[12px] ${isScene ? "object-cover" : "object-contain"}`} // the picture takes the room left by the words
        style={available ? undefined : { filter: "saturate(0.2)", opacity: 0.45 }} // not yet: faded and greyed
      />
      {/* The item's name, read by everyone */}
      <strong className="text-sm leading-tight short:text-xs">{item.name}</strong>
      {chosen && (
        // The current pick: a tick and the word, so it never rests on colour.
        <span data-testid="chosen-mark" className="flex items-center gap-1 text-sm font-black leading-none">
          <ChosenIcon size={18} />
          Chosen
        </span>
      )}
      {!available && (
        // The rule in plain words for a screen reader, pointed at by aria-describedby.
        <span id={ruleId} className="sr-only">{`Not yet. ${describeRule(item.rule)}.`}</span>
      )}
    </button>
  );
}

/**
 * The chooser screen. Inputs: see `ChooserViewProps`. Returns a one-screen section: a header with
 * Back and the three kind buttons, then the open kind's items on arrow-turned pages. Keeps only
 * which kind is open; a pick calls `onChoose(key, id)` and Back calls `onBack`.
 */
export default function ChooserView({ owned, choices, onChoose, onBack }: ChooserViewProps) {
  const [openKind, setOpenKind] = useState<ChoiceKey>("background"); // which kind's items are showing
  const idBase = useId(); // a unique prefix for this screen's rule-text ids
  const tab = KIND_TABS.find((t) => t.key === openKind) ?? KIND_TABS[0]; // the open kind's set-up
  const current = effectiveChoice(choices, tab.key); // the id picked for that kind, or its default
  return (
    // One screen, no scrolling: a slim header, then the items on pages the child turns with the arrows.
    <section data-testid="chooser" aria-labelledby={`${idBase}-title`} className="relative mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-2 text-jg-ink">
      <header className="jg-plaque flex items-center gap-2 px-3 py-1">
        {/* Back to the previous screen */}
        <button type="button" data-testid="chooser-back" data-wiggle="" onClick={onBack} className={jungleButton.secondary}>
          <span aria-hidden="true">←</span> {/* the arrow is decoration; the word says it */}
          Back
        </button>
        {/* The title; on a sideways or narrow phone only a screen reader needs it, so the kind buttons fit */}
        <h1 id={`${idBase}-title`} className="m-0 text-2xl font-black short:sr-only max-sm:sr-only">
          Choose
        </h1>
        {/* The three kinds: a picture and a word each, the open one pressed and outlined thickly */}
        <fieldset aria-label="What to choose" className="m-0 ml-auto flex min-w-0 items-center gap-2 border-0 p-0">
          {KIND_TABS.map((k) => (
            <button
              key={k.key} // one button per kind
              type="button" // never submits a form
              data-testid={`chooser-kind-${k.key}`} // lets tests open a kind
              aria-pressed={k.key === openKind} // the open kind reads as pressed
              data-wiggle="" // a little shake on tap
              onClick={() => setOpenKind(k.key)} // show this kind's items
              className={`jg-btn inline-flex min-h-14 min-w-14 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-base font-black text-jg-ink ${k.key === openKind ? "border-[5px] border-jg-ink bg-jg-golden" : "border-[3px] border-jg-ink bg-white"}`} // pressed: thick outline and gold; others: thin and white
            >
              <KindIcon kind={k.key} /> {/* the picture */}
              {/* the word beside the picture; on a narrow phone only a screen reader reads it */}
              <span className="short:text-sm max-sm:sr-only">{k.label}</span>
            </button>
          ))}
        </fieldset>
      </header>
      <PagedGrid
        key={tab.key} // a new kind starts on its first page
        items={tab.items} // every item of the open kind, owned or not
        keyOf={(item) => item.id} // stable key per item
        minCardWidth={CHOICE_CARD_MIN_WIDTH} // narrowest card
        cardHeight={CHOICE_CARD_HEIGHT} // card height
        noun={tab.noun} // arrow labels: "More places"
        testId="chooser-grid" // the grid's test id
        renderItem={(item) => (
          <ChoiceCard
            item={item} // the item on this card
            available={isAvailable(item, owned)} // always owned or earned
            chosen={item.id === current} // the pick in effect for this kind
            ruleId={`${idBase}-rule-${item.id}`} // where its rule words live
            onPick={() => onChoose(tab.key, item.id)} // save this pick for this kind
          />
        )}
      />
    </section>
  );
}
