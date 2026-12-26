/**
 * My Jungle (expansion plan §4, "Where the child chooses"): the child's own corner of the app,
 * opened from the map. A one-row tab bar of 56 px tabs, each a picture and a word, switches
 * between three panels:
 * - "Friends": the existing Jungle Friends collection (`CollectionView`);
 * - "Stickers": the sticker book (`StickerBookView`);
 * - "Choose": the background, colour and buddy chooser (`ChooserView`).
 * The panels keep their own header with Back, so the screen never scrolls. Tabs follow the ARIA
 * tabs pattern: the arrow keys, Home and End move between them, and only the open tab is in the
 * Tab order. The shell owns all state and navigation; this component keeps only the open tab.
 */

import { type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react"; // key handling, icon slots, ids, focus targets, the open tab
import { HeartIcon, StarIcon } from "../game/environment/ui"; // the Friends and Stickers tab pictures
import CollectionView from "./CollectionView"; // the Friends panel
import ChooserView, { type ChoiceKey, type Choices } from "./ChooserView"; // the Choose panel and its choice shapes
import StickerBookView from "./StickerBookView"; // the Stickers panel
import { PaletteIcon } from "./rewardArt"; // the Choose tab picture

/** The three tabs of My Jungle. */
export type MyJungleTab = "friends" | "stickers" | "choose"; // collection, sticker book, chooser

export interface MyJungleViewProps {
  /** Ids of the rewards the child owns (the `rewardsOwned` keys); Wonderling ids here also grow friendships. */
  owned: ReadonlySet<string>;
  /** The saved choices (the `choices` store): background, theme and buddy (stored under the key "companion"). */
  choices: Choices;
  /** Called when the child picks an available item in the chooser: the choice key and the item id. */
  onChoose: (key: ChoiceKey, id: string) => void;
  /** Return to the previous surface (shell-owned navigation); every panel's Back calls it. */
  onBack: () => void;
  /** True when motion should be cut (OS or in-app setting). */
  reducedMotion?: boolean;
  /** True in calm mode. */
  calmMode?: boolean;
  /** The tab open when the screen first shows; Friends when not given. */
  initialTab?: MyJungleTab;
}

/** One tab's set-up: its id, the word under its picture and the picture. */
interface TabSpec {
  id: MyJungleTab; // which panel it opens
  label: string; // the word the child hears and reads
  icon: ReactNode; // the picture beside the word
}

/** The tabs in the order the bar shows them. */
const TABS: readonly TabSpec[] = [
  { id: "friends", label: "Friends", icon: <HeartIcon filled size={26} /> }, // the jungle friends and their hearts
  { id: "stickers", label: "Stickers", icon: <StarIcon size={26} /> }, // the sticker book
  { id: "choose", label: "Choose", icon: <PaletteIcon size={26} /> }, // places, colours and buddy
];

/**
 * The My Jungle screen. Inputs: see `MyJungleViewProps`. Returns the tab bar and the open panel,
 * filling the room it is given. Keeps only which tab is open; everything else goes to the props.
 */
export default function MyJungleView({ owned, choices, onChoose, onBack, reducedMotion = false, calmMode = false, initialTab = "friends" }: MyJungleViewProps) {
  const [open, setOpen] = useState<MyJungleTab>(initialTab); // the tab on screen
  const idBase = useId(); // a unique prefix for the tab and panel ids
  const tabRefs = useRef<Partial<Record<MyJungleTab, HTMLButtonElement | null>>>({}); // each tab button, to move focus with the keys

  /**
   * Opens a tab and moves keyboard focus onto it. Input: the tab id. Changes the open tab and the
   * focused element.
   */
  const openAndFocus = (id: MyJungleTab) => {
    setOpen(id); // show that panel
    tabRefs.current[id]?.focus(); // keep focus on the tab the keys moved to
  };

  /**
   * The ARIA tabs keys on the tab bar: Left/Right step (wrapping), Home and End jump to the ends.
   * Input: the key event. Changes the open tab and focus; other keys pass through.
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = TABS.findIndex((t) => t.id === open); // where the open tab sits
    let next = -1; // the tab to move to; -1 means the key is not ours
    if (event.key === "ArrowRight") next = (index + 1) % TABS.length; // step right, wrapping to the first
    else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length; // step left, wrapping to the last
    else if (event.key === "Home") next = 0; // the first tab
    else if (event.key === "End") next = TABS.length - 1; // the last tab
    if (next < 0) return; // leave every other key alone
    event.preventDefault(); // the arrows should not scroll anything
    openAndFocus(TABS[next].id); // open and focus the new tab
  };

  return (
    // The whole screen: the tab bar on top, the open panel filling the rest; nothing scrolls.
    <div data-testid="my-jungle" className="mx-auto flex h-full min-h-0 w-full max-w-6xl flex-col gap-2 text-jg-ink">
      <div role="tablist" aria-label="My Jungle" onKeyDown={onKeyDown} className="flex shrink-0 items-center justify-center gap-2">
        {TABS.map((tab) => {
          const selected = tab.id === open; // whether this tab is the one on screen
          return (
            <button
              key={tab.id} // one button per tab
              ref={(el) => {
                tabRefs.current[tab.id] = el; // remember the button so the keys can focus it
              }}
              type="button" // never submits a form
              role="tab" // part of the tabs pattern
              id={`${idBase}-tab-${tab.id}`} // the panel points back at this id
              data-testid={`my-jungle-tab-${tab.id}`} // lets tests switch tabs
              aria-selected={selected} // a screen reader hears which tab is open
              aria-controls={`${idBase}-panel-${tab.id}`} // the panel this tab opens
              tabIndex={selected ? 0 : -1} // only the open tab is in the Tab order; arrows reach the others
              data-wiggle="" // a little shake on tap
              onClick={() => setOpen(tab.id)} // open this tab
              className={`jg-btn inline-flex h-14 min-w-14 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-lg font-black text-jg-ink ${selected ? "border-[5px] border-jg-ink bg-jg-golden" : "border-[3px] border-jg-ink bg-white"}`} // 56 px tall; the open tab has the thick outline and gold, not colour alone
            >
              {tab.icon /* the picture */}
              {/* the word beside the picture */}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
      <div
        role="tabpanel" // the open tab's content
        id={`${idBase}-panel-${open}`} // matches the open tab's aria-controls
        aria-labelledby={`${idBase}-tab-${open}`} // named by the open tab
        data-testid={`my-jungle-panel-${open}`} // lets tests see which panel shows
        className="flex min-h-0 flex-1 flex-col" // fills the room under the tab bar
      >
        {open === "friends" && <CollectionView owned={owned} onBack={onBack} reducedMotion={reducedMotion} calmMode={calmMode} />}
        {open === "stickers" && <StickerBookView owned={owned} onBack={onBack} reducedMotion={reducedMotion} calmMode={calmMode} />}
        {open === "choose" && <ChooserView owned={owned} choices={choices} onChoose={onChoose} onBack={onBack} />}
      </div>
    </div>
  );
}
