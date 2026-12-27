/**
 * The child's name: the rules for what a grown-up may type, and how a line of speech carries it
 * (design: `docs/product/expansion-plan.md` §3). The name is child data: it lives only in the
 * IndexedDB `profile` store on this device, never in `settings`, never in a log, never sent anywhere.
 */

/** The longest name accepted, in characters (expansion-plan §3: 1 to 20). */
export const NAME_MAX_LENGTH = 20;

/** The token a line template uses where the child's name goes ("Great job, {name}!"). */
export const NAME_TOKEN = "{name}";

/** Why a typed name was refused, as a word the grown-up area turns into a sentence. */
export type NameProblem = "empty" | "too-long" | "characters" | "no-letters" | "not-allowed";

/** The result of checking a typed name: the cleaned name, or the reason it was refused. */
export type NameCheck = { ok: true; name: string } | { ok: false; problem: NameProblem };

// Letters of any alphabet, spaces, hyphens and apostrophes (straight and curly): the only characters a name may hold.
const ALLOWED = /^[\p{L}\p{M} '’-]+$/u;
// At least one real letter, so "--" or "' '" is not a name.
const HAS_LETTER = /\p{L}/u;

// A small local list of words a name may not contain, checked whole-word and case-blind (zero-mock-ok: a real filter table, not data).
export const BLOCKED_WORDS: readonly string[] = ["fuck", "shit", "bitch", "cunt", "dick", "pussy", "bastard", "asshole", "whore", "slut", "nigger", "faggot"];

/**
 * Check and clean a name typed by a grown-up.
 * Input: the raw text from the field. Returns the name trimmed with runs of spaces collapsed to one,
 * or the first rule it breaks (empty, longer than 20, other characters, no letters, a blocked word).
 */
export function checkName(raw: string): NameCheck {
  const name = raw.normalize("NFC").trim().replace(/\s+/g, " "); // one canonical form: no edge spaces, single inner spaces
  if (name.length === 0) return { ok: false, problem: "empty" }; // nothing typed
  if ([...name].length > NAME_MAX_LENGTH) return { ok: false, problem: "too-long" }; // counted in characters, not UTF-16 units
  if (!ALLOWED.test(name)) return { ok: false, problem: "characters" }; // digits, emoji or symbols
  if (!HAS_LETTER.test(name)) return { ok: false, problem: "no-letters" }; // only spaces, hyphens or apostrophes
  const words = name.toLowerCase().split(/[ '’-]+/); // the name's words, case-blind
  if (words.some((w) => BLOCKED_WORDS.includes(w))) return { ok: false, problem: "not-allowed" }; // a blocked word
  return { ok: true, name }; // the cleaned name
}

/** The sentence the grown-up area shows for each refusal. */
export const NAME_PROBLEM_TEXT: Record<NameProblem, string> = {
  empty: "Type your child's name.", // nothing typed
  "too-long": `Use ${NAME_MAX_LENGTH} letters or fewer.`, // over the cap
  characters: "Use letters, spaces, hyphens and apostrophes only.", // other characters
  "no-letters": "A name needs at least one letter.", // punctuation only
  "not-allowed": "Please choose a different name.", // a blocked word
};

/**
 * Put the child's name into a line, or take the name's slot out cleanly when there is no name.
 * Input: a template that may hold {name} once, and the name (or null). Returns the line to say or show.
 * "Great job, {name}!" becomes "Great job, Mia!" or, with no name, "Great job!".
 */
export function personalise(template: string, name: string | null): string {
  if (!template.includes(NAME_TOKEN)) return template; // nothing to fill
  if (name) return template.replace(NAME_TOKEN, name); // the name goes in its slot
  return template
    .replace(/,\s*\{name\}/, "") // ", {name}" goes with its comma
    .replace(/\{name\},?\s*/, "") // "{name}, " at the start (or a bare "{name}") goes with its comma
    .replace(/\s+([!?.,])/g, "$1") // no space left before punctuation
    .replace(/^\s*(\p{Ll})/u, (_m, c: string) => c.toUpperCase()) // the line still starts with a capital
    .trim(); // no stray edge spaces
}

/**
 * Split a template at the name's slot into the two halves narration renders as separate clips
 * (expansion-plan §3: "Great job," + name + "!"). Input: a template holding {name}. Returns the text
 * before and after the slot, each trimmed; null when the template has no slot.
 */
export function nameHalves(template: string): { before: string; after: string } | null {
  const at = template.indexOf(NAME_TOKEN); // where the name goes
  if (at < 0) return null; // a line without a name has no halves
  return { before: template.slice(0, at).trim(), after: template.slice(at + NAME_TOKEN.length).trim() }; // text either side of the slot
}
