import { useRef } from "react";
import type { SkillId } from "../core/types";
import { jungleButton } from "../game/environment/ui";
import { LANDS } from "../story/lands";
import type { StoryState } from "../story/progress";
import { WorldKey } from "./WorldKey";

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
        Wonderlings spans Pre-K through Grade 5 across {LANDS.length} open lands. Mastered skills come back for short
        review visits so they stick, and earned stars are kept for good.
      </p>
      <ol className="m-0 flex list-none flex-col gap-2 p-0">
        {LANDS.map((land) => {
          const stamps = land.places.filter((p) => story.places[p.id] === "helped").length;
          const where = story.helpedLands.includes(land.id) ? "complete" : `${stamps} of ${land.places.length} places mastered`;
          return (
            <li key={land.id} data-testid={`learning-path-${land.id}`} className="rounded-2xl border-[3px] border-jg-ink bg-white px-3 py-2">
              <strong className="text-base">
                {land.order}. {land.name}
              </strong>{" "}
              <span className="rounded-full border border-jg-ink/60 bg-white px-1.5 text-xs font-black">{land.gradeBand}</span>{" "}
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
export default function ParentArea({ onExport, onRestoreFile, onBack, story, mastered = new Set<SkillId>() }: ParentAreaProps) {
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
