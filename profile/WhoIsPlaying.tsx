/**
 * "Who is playing?" — shown at launch when the device has two or more children. One big card per child with the
 * child's name (or "Child 2" when there is none) and a speaker button that says it (the grown-up's recording, else an
 * on-device voice). No gate: it is the child's own choice. It shows no grade, no level and no progress.
 *
 * For pre-readers the question itself is said on arrival (an on-device voice until a narration clip is rendered),
 * when sound is on. On a short screen (a sideways phone) the cards sit two to a row, each speaker beside its name, and
 * a name too long for two lines of its card ends in "..." (its button and speaker still carry the whole name), so six children
 * fit in 320 px of height: a child's screen never scrolls.
 */
import { useEffect } from "react";
import { speakName } from "../audio/nameClip";
import { jungleButton } from "../game/environment/ui";
import type { NameAudioRow } from "../persistence/db";
import { childLabel } from "./grades";

/** One child on the picker. */
export interface PickerChild {
  id: string; // the child's id
  name: string | null; // the name, when a grown-up gave one
  nameAudio?: NameAudioRow; // its recording, when made
}

export interface WhoIsPlayingProps {
  kids: readonly PickerChild[];
  /** The child tapped. */
  onPick: (id: string) => void;
  /** Whether names may be spoken (sound on). */
  speak: boolean;
}

/** The question, as said aloud. */
export const WHO_IS_PLAYING = "Who is playing?";

/** The picker described above. Returns the screen. */
export default function WhoIsPlaying({ kids, onPick, speak }: WhoIsPlayingProps) {
  useEffect(() => {
    if (speak) void speakName(WHO_IS_PLAYING, undefined); // said once on arrival, for children who cannot read it yet
  }, [speak]);
  return (
    <div data-testid="who-is-playing" className="mx-auto flex h-full w-full max-w-4xl flex-col items-center justify-center-safe gap-4 overflow-y-auto px-4 py-2 short:gap-2">
      <h1 className="jg-plaque m-0 px-8 py-2 text-3xl font-black short:py-0.5 short:text-xl">{WHO_IS_PLAYING}</h1>
      <ul className="m-0 flex list-none flex-wrap justify-center gap-4 p-0 max-sm:grid max-sm:w-full max-sm:grid-cols-1 max-sm:gap-2 short:grid short:w-full short:grid-cols-2 short:gap-2">
        {kids.map((child, i) => {
          const label = childLabel(child.name, i);
          return (
            <li key={child.id} className="jg-plaque flex flex-col items-center gap-2 px-4 py-3 max-sm:min-w-0 max-sm:flex-row max-sm:px-2 max-sm:py-1 short:min-w-0 short:flex-row short:px-2 short:py-0.5">
              <button
                type="button"
                data-testid={`who-${child.id}`}
                data-wiggle=""
                onClick={() => onPick(child.id)}
                className={`${jungleButton.primary} min-h-20 min-w-40 text-2xl! max-sm:min-h-14 max-sm:min-w-0 max-sm:flex-1 max-sm:px-3 max-sm:text-lg! max-sm:leading-snug short:min-h-14 short:min-w-0 short:flex-1 short:px-3 short:text-base! short:leading-snug`}
              >
                <span className="max-sm:line-clamp-2 max-sm:[overflow-wrap:anywhere] short:line-clamp-2 short:[overflow-wrap:anywhere]">{label}</span>
              </button>
              {speak && (
                <button
                  type="button"
                  data-testid={`who-hear-${child.id}`}
                  aria-label={`Hear ${label}`}
                  onClick={() => void speakName(label, child.nameAudio)}
                  className={`${jungleButton.quiet} max-sm:min-w-14 max-sm:shrink-0 max-sm:px-3 short:min-w-14 short:shrink-0 short:px-3`}
                >
                  <span aria-hidden="true">🔊</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
