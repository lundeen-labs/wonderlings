/**
 * The story's words, frozen in one place (writing rule 3: the same word for the same thing in every
 * land). `child` is what a child hears and reads; `code` is the stable id used in data and tests;
 * `grownUp` is the word in the grown-up area. Rationale: `docs/design/story-bible.md`, "Terminology".
 * "Realm", "quest", "chapter" and "level" are never shown to a child: they are hard to decode at 5,
 * and "level" implies rank.
 */

export interface Term {
  code: string;
  child: string;
  grownUp: string;
  meaning: string;
}

export const TERMS: readonly Term[] = [
  { code: "saga", child: "Wonderlings", grownUp: "The Wonderlings story", meaning: "The whole adventure, from the Jungle to the stars." },
  { code: "land", child: "land", grownUp: "Land", meaning: "A biome with its own painting, travel and souvenir (the Jungle, the Coral Reef...)." },
  { code: "place", child: "(the place's name)", grownUp: "Place", meaning: "One stop on a land's path, with a guide on a painted stage." },
  { code: "adventure", child: "adventure", grownUp: "Adventure", meaning: "The story of helping one place: arrive, a need, favours, thanks." },
  { code: "favour", child: "help", grownUp: "Activity", meaning: "One activity, asked by the guide as a favour." },
  { code: "guide", child: "friend", grownUp: "Guide", meaning: "The animal who lives in a place and asks for help." },
  { code: "wonderling", child: "Wonderling", grownUp: "Wonderling", meaning: "A small creature of starlight, one per skill, who comes home when the skill is mastered." },
  { code: "stamp", child: "stamp", grownUp: "Place stamp", meaning: "A mark in the field journal for a place whose skills are all mastered." },
  { code: "souvenir", child: "souvenir", grownUp: "Land souvenir", meaning: "A keepsake for helping every place in a land; each one becomes a part of the Star Rocket." },
  { code: "journal", child: "journal", grownUp: "Field journal", meaning: "The book of lands, stamps, souvenirs and animal facts." },
  { code: "path", child: "path", grownUp: "Path", meaning: "The trail between places and lands." },
  { code: "visit_back", child: "visit", grownUp: "Review visit", meaning: "A friend asks the child back when a mastered skill is due for review." },
];

/** The words never used in a child's copy. */
export const BANNED_CHILD_WORDS = ["realm", "quest", "chapter", "level", "mission", "score", "points", "streak", "wrong", "fail", "smart", "clever"] as const;
