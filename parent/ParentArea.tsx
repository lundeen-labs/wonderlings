import { useRef } from "react";
import type { SkillId } from "../core/types";
import { jungleButton } from "../game/environment/ui";
import { LANDS } from "../story/lands";
import type { StoryState } from "../story/progress";
import { percent, worldKey } from "../world/state"; // the World key's counts, computed from the lands and mastery

export interface ParentAreaProps {
  /** Trigger a JSON snapshot export (write). The shell owns the actual write. */
  onExport: () => void | Promise<void>;
  /** Hand a chosen backup file to the shell to restore from. */
  onRestoreFile: (file: File) => void | Promise<void>;
  /** Leave the parent area. */
  onBack: () => void;
  /** Where the child is in the story, for the learning path. */
  story?: StoryState;
  /** The skills the child has mastered, for the World key's percentages (none when not given). */
  mastered?: ReadonlySet<SkillId>;
  /** Why the map suggests the place it does (mastery/pick.ts), in plain words; hidden when not given. */
  pickReason?: string;
}

/** How each column of the World key is counted, shown as the column's hover text and in the caption. */
const KEY_COLUMNS = [
  { head: "Lands", how: "Lands in this subject (or 1 for a land), from the World map's 14 lands." }, // lands
  { head: "Areas", how: "Places in those lands, built or still being painted, counted from the story's land list." }, // areas
  { head: "Playable now", how: "Areas a child can play today: the places of open lands that are not marked as still being designed." }, // playable areas
  { head: "Skills mastered", how: "Different skills taught in those areas that your child has mastered (95% sure or more, or earned for good), divided by all the different skills taught there, as a whole percentage." }, // mastery share
] as const;

/**
 * The World key for grown-ups (world-design §4): per subject and per land, how many lands and areas there
 * are, how many areas are playable now, and the share of skills mastered, with totals for the whole World.
 * Input: the mastered skills. Returns a table whose every number is computed, never typed in.
 */
function WorldKey({ mastered }: { mastered: ReadonlySet<SkillId> }) {
  const rows = worldKey(mastered); // subject rows, their land rows, then the total
  const total = rows[rows.length - 1]; // the whole World's row
  return (
    <section data-testid="world-key" aria-labelledby="world-key-title" className="flex flex-col gap-2">
      <h3 id="world-key-title" className="m-0 text-xl font-black">
        World key {/* the section's title */}
      </h3>
      <p data-testid="world-key-summary" className="m-0 text-base leading-relaxed">
        {/* The headline numbers in one sentence, all read from the total row. */}
        {total.subjects} subjects, {total.lands} lands and {total.areas} areas; {total.playable} areas can be played now. Children see one dot per
        area on the World map instead of these numbers.
      </p>
      {/* On the narrowest phones the five columns are wider than the screen: the table scrolls inside its own box. */}
      <div className="max-w-full overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <caption className="pb-1 text-left text-xs leading-snug">
          {/* How every column is computed, in plain words. */}
          {KEY_COLUMNS.map((c) => `${c.head}: ${c.how}`).join(" ")}
        </caption>
        <thead>
          <tr>
            <th scope="col" className="border-b-2 border-jg-ink py-1">
              Subject or land {/* the row's name */}
            </th>
            {KEY_COLUMNS.map((c) => (
              <th key={c.head} scope="col" title={c.how} className="border-b-2 border-jg-ink py-1 text-right">
                {c.head} {/* the column, with how it is counted on hover */}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={`${r.kind}-${r.name}`} data-testid={`world-key-${r.kind}-${r.name}`} className={r.kind === "land" ? "" : "font-black"}>
              <th scope="row" className={`py-0.5 font-[inherit] ${r.kind === "land" ? "pl-4" : ""} ${r.kind === "total" ? "border-t-2 border-jg-ink" : ""}`}>
                {r.kind === "total" ? `${r.name} (${r.subjects} subjects)` : r.name /* a land is indented under its subject */}
              </th>
              <td className="py-0.5 text-right">{r.lands /* lands */}</td>
              <td className="py-0.5 text-right">{r.areas /* areas */}</td>
              <td className="py-0.5 text-right">{r.playable /* playable now */}</td>
              <td className="py-0.5 text-right" title={`${r.mastered} of ${r.skills} skills mastered`}>
                {percent(r.mastered, r.skills) /* the share of skills mastered, with the counts on hover */}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </section>
  );
}

/**
 * The learning path a grown-up reads: every land of the story, what it teaches, and how far the
 * child has come, in plain words. The child is told in the journal that grown-ups can see this
 * (UK Children's Code: tell the child when a parent can see their progress).
 */
function LearningPath({ story }: { story: StoryState }) {
  return (
    <section data-testid="learning-path" aria-labelledby="learning-path-title" className="flex flex-col gap-3">
      <h3 id="learning-path-title" className="m-0 text-xl font-black">
        The learning path
      </h3>
      <p className="m-0 text-base leading-relaxed">
        Wonderlings is one story across {LANDS.length} lands. A place opens when the skills before it are mastered (95% sure), never by time
        spent. Mastered skills come back for short review visits so they stick.
      </p>
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {LANDS.map((land) => {
          const stamps = land.places.filter((p) => story.places[p.id] === "helped").length;
          const where = land.status === "charted" ? "being built" : story.helpedLands.includes(land.id) ? "complete" : `${stamps} of ${land.places.length} places mastered`;
          return (
            <li key={land.id} data-testid={`learning-path-${land.id}`} className="rounded-2xl border-[3px] border-jg-ink bg-white px-3 py-2">
              <strong className="text-base">
                {land.order}. {land.name}
              </strong>{" "}
              <span className="text-sm font-black">({where})</span>
              <p className="m-0 text-sm leading-snug">{land.teaches}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/**
 * Parent area (spec §210/§211). Because Wonderlings has no accounts, a versioned JSON
 * snapshot is the only backup path — and on iOS Safari local storage can be evicted
 * after ~7 days idle, so the copy gently nudges periodic backup. This view only fires
 * callbacks: the actual snapshot read/write lives in `persistence/transfer.ts` and is
 * wired by the shell. No PII is ever involved — the snapshot is anonymous progress data.
 */
export default function ParentArea({ onExport, onRestoreFile, onBack, story, mastered = new Set<SkillId>(), pickReason }: ParentAreaProps) {
  const restoreRef = useRef<HTMLInputElement>(null);

  return (
    <div data-testid="parent-area" className="jg-plaque mx-auto flex w-full max-w-lg flex-col items-stretch gap-5 px-6 py-5">
      <h2 className="m-0 text-center text-2xl font-black">Grown-up area</h2>

      <p className="m-0 text-base leading-relaxed">
        No accounts — this file is your backup. Back it up now and then so your child&apos;s jungle friendships and
        progress are never lost.
      </p>

      <button type="button" data-testid="export-btn" data-wiggle="" onClick={() => onExport()} className={jungleButton.primary}>
        Export progress
      </button>

      <label className="flex flex-col gap-2 text-base font-black">
        Restore from a backup file
        <input
          ref={restoreRef}
          data-testid="restore-input"
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onRestoreFile(file);
            // Allow re-selecting the same file later (change won't fire otherwise).
            if (restoreRef.current) restoreRef.current.value = "";
          }}
          className="rounded-2xl border-[3px] border-dashed border-jg-ink bg-white p-3 text-base font-bold"
        />
      </label>

      <WorldKey mastered={mastered} /> {/* the World's numbers for grown-ups */}

      {story && <LearningPath story={story} />}

      {/* The map's suggestion and how it was scored: a suggestion, never a lock. */}
      {pickReason && (
        <p data-testid="pick-reason" className="m-0 text-base leading-relaxed">
          {pickReason}
        </p>
      )}

      {/* Voice credits: the reference recordings are CC BY 4.0, which requires attribution where the voices are used. */}
      <p data-testid="voice-credits" className="m-0 text-sm leading-relaxed">
        {/* Who made the voices and under which licences, in plain words for a grown-up. */}
        Voices made with Chatterbox by Resemble AI (MIT licence), modelled on volunteer readers from the LibriTTS-R
        audiobook corpus (Koizumi et al., 2023, CC BY 4.0). Lip sync by Rhubarb Lip Sync (MIT).
      </p>
      {/* The music's instruments: the Fluid R3 GM SoundFont is MIT-licensed, which asks for its copyright notice. */}
      <p data-testid="music-credits" className="m-0 text-sm leading-relaxed">
        Music played on the Fluid R3 GM SoundFont by Frank Wen (MIT licence).
      </p>

      <button type="button" data-testid="parent-back" data-wiggle="" onClick={onBack} className={jungleButton.secondary}>
        Back to the map
      </button>
    </div>
  );
}
