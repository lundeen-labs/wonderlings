/**
 * Sound words for jungle animals who guide no place, so story/lands.ts gives them none (critique M4).
 * Since 2026-12-10 every jungle animal guides one place (Newton Clean-Up Creek, Journey Butterfly Meadow,
 * Echo Parrot Perch), so each sound word is its place's `guide.sound` and this list is empty. It stays as
 * the hook scripts/sfx/make-stings.ts reads, for an animal added before its place is written.
 */
export const EXTRA_SOUND_WORDS: Readonly<Record<string, string>> = {};
