/**
 * "Who is playing?" — shown at launch when the device has two or more children. One big card per child with the
 * child's name (or "Child 2" when there is none) and a speaker button that says it (the grown-up's recording, else an
 * on-device voice). No gate: it is the child's own choice. It shows no grade, no level and no progress.
 */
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

/** The picker described above. Returns the screen. */
export default function WhoIsPlaying({ kids, onPick, speak }: WhoIsPlayingProps) {
  return (
    <div data-testid="who-is-playing" className="mx-auto flex h-full w-full max-w-4xl flex-col items-center justify-center gap-4 px-4">
      <h1 className="jg-plaque m-0 px-8 py-2 text-3xl font-black">Who is playing?</h1>
      <ul className="m-0 flex list-none flex-wrap justify-center gap-4 p-0">
        {kids.map((child, i) => {
          const label = childLabel(child.name, i);
          return (
            <li key={child.id} className="jg-plaque flex flex-col items-center gap-2 px-4 py-3">
              <button type="button" data-testid={`who-${child.id}`} data-wiggle="" onClick={() => onPick(child.id)} className={`${jungleButton.primary} min-h-20 min-w-40 text-2xl!`}>
                {label}
              </button>
              {speak && (
                <button type="button" data-testid={`who-hear-${child.id}`} aria-label={`Hear ${label}`} onClick={() => void speakName(label, child.nameAudio)} className={jungleButton.quiet}>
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
