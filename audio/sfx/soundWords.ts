/**
 * Sound words for the jungle animals who guide no place, so story/lands.ts gives them none (critique M4):
 * Echo and Journey. Every other guide's sound word is its place's `guide.sound` in story/lands.ts (Newton's
 * is Clean-Up Creek's, 2026-12-10). scripts/sfx/make-stings.ts reads both. Their land is the Jungle.
 */
export const EXTRA_SOUND_WORDS: Readonly<Record<"echo" | "journey", string>> = {
  echo: "Awk, awk!", // a parrot's friendly call, said twice as a parrot repeats
  journey: "Flutter-by!", // a butterfly floating up
};
