import { ALL_AREAS_OPEN } from "../core/constants";
import { Character } from "../game/characters";
import { jungleButton } from "../game/environment/ui";
import type { Settings } from "./settings";

export interface SettingsViewProps {
  settings: Settings;
  onChange: (next: Settings) => void;
  onBack: () => void;
  /** Show the Sound toggle. False while the audio feature is switched off. */
  soundAvailable?: boolean;
  /**
   * Show the Music and Sound effects rows (core/constants.ts SOUNDSCAPE_FEATURE_ENABLED, or a grown-up's
   * listening preview). False hides them, so nothing is offered that cannot be heard.
   */
  soundscapeAvailable?: boolean;
  /** A level changed: play a short preview of it at the new level, 0..1 (audio/sound.ts previewSound). */
  onPreview?: (kind: "music" | "effects", level: number) => void;
  /** The device's system asks for less motion; offers the "Play animations" switch. */
  deviceReducesMotion?: boolean;
  reducedMotion?: boolean;
}

interface ToggleRowProps {
  testid: string;
  label: string;
  description: string;
  on: boolean;
  onToggle: () => void;
  /** A friend beside the row (Zen the Sloth for calm mode). */
  friend?: React.ReactNode;
}

function ToggleRow({ testid, label, description, on, onToggle, friend }: ToggleRowProps) {
  return (
    <div className="jg-plaque flex items-center justify-between gap-4 px-4 py-3">
      {friend}
      <div className="min-w-0 flex-1 text-left">
        <div className="text-[22px] font-black">{label}</div>
        <div className="text-[15px] font-bold">{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        data-testid={testid}
        data-wiggle=""
        aria-checked={on}
        aria-label={label}
        onClick={onToggle}
        className={`jg-btn min-h-14 min-w-[92px] cursor-pointer rounded-full border-[3px] border-jg-ink px-3 text-lg font-black text-jg-ink ${
          on ? "bg-jg-golden" : "bg-white"
        }`}
      >
        {/* The word and the tick carry on or off; the colour only repeats them. */}
        <span aria-hidden="true">{on ? "✓ On" : "Off"}</span>
      </button>
    </div>
  );
}

/** The five steps of a level row, as shares of full (20% to 100%; Off is the switch). */
const LEVEL_STEPS = [0.2, 0.4, 0.6, 0.8, 1] as const;

/** The step a stored level sits on, 1 to 5. Input: a level 0..1. */
export function levelStep(level: number): number {
  return Math.min(5, Math.max(1, Math.round(level * 5))); // nearest of the five steps
}

interface LevelRowProps {
  id: "music" | "effects";
  label: string;
  description: string;
  on: boolean;
  level: number;
  /** The master Sound is off: the row cannot be used and says so. */
  blocked: boolean;
  onChange: (next: { on: boolean; level: number }) => void;
}

/**
 * A switch and a five-step level, with words and a bar icon for the step (no colour-only state). While the
 * master Sound is off the row is disabled and says "Turn Sound on first".
 */
function LevelRow({ id, label, description, on, level, blocked, onChange }: LevelRowProps) {
  const step = levelStep(level);
  const usable = !blocked && on;
  const stepButton = "jg-btn min-h-14 min-w-14 cursor-pointer rounded-full border-[3px] border-jg-ink bg-white px-3 text-2xl font-black text-jg-ink disabled:cursor-not-allowed disabled:opacity-50";
  return (
    <div className="jg-plaque flex flex-col gap-2 px-4 py-3" data-testid={`${id}-row`}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0 flex-1 text-left">
          <div className="text-[22px] font-black">{label}</div>
          <div className="text-[15px] font-bold" id={`${id}-description`}>
            {blocked ? "Turn Sound on first." : description}
          </div>
        </div>
        <button
          type="button"
          role="switch"
          data-testid={`toggle-${id}`}
          data-wiggle=""
          aria-checked={on && !blocked}
          aria-label={label}
          aria-describedby={`${id}-description`}
          disabled={blocked}
          onClick={() => onChange({ on: !on, level })}
          className={`jg-btn min-h-14 min-w-[92px] cursor-pointer rounded-full border-[3px] border-jg-ink px-3 text-lg font-black text-jg-ink disabled:cursor-not-allowed disabled:opacity-50 ${
            on && !blocked ? "bg-jg-golden" : "bg-white"
          }`}
        >
          <span aria-hidden="true">{on && !blocked ? "✓ On" : "Off"}</span>
        </button>
      </div>
      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          data-testid={`${id}-quieter`}
          aria-label={`${label}: quieter`}
          disabled={!usable || step <= 1}
          onClick={() => onChange({ on, level: LEVEL_STEPS[step - 2] })}
          className={stepButton}
        >
          <span aria-hidden="true">−</span>
        </button>
        {/* Five bars, the filled ones the step, and the words: the level never rests on colour alone. */}
        <span className="flex items-end gap-1" aria-hidden="true">
          {LEVEL_STEPS.map((_, i) => (
            <span
              key={i}
              className={`block w-2.5 rounded-sm border-2 border-jg-ink ${i < step && usable ? "bg-jg-ink" : "bg-white"}`}
              style={{ height: 10 + i * 5 }}
            />
          ))}
        </span>
        <span className="min-w-[5.5rem] text-center text-lg font-black" data-testid={`${id}-level`} aria-live={blocked ? "off" : "polite"}>
          {usable ? `${step} of 5` : "Off"}
        </span>
        <button
          type="button"
          data-testid={`${id}-louder`}
          aria-label={`${label}: louder`}
          disabled={!usable || step >= 5}
          onClick={() => onChange({ on, level: LEVEL_STEPS[step] })}
          className={stepButton}
        >
          <span aria-hidden="true">+</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Presentational settings panel. Owns no state and no persistence: every toggle
 * calls `onChange` with the full next `Settings` object, and the parent (shell)
 * persists + re-renders. Switches for calm mode (Zen the Sloth sits beside it),
 * reduce motion, sound and unlocking every station, plus a Done control. Under Sound, while the soundscape is
 * available: Music and nature sounds, and Sound effects, each a switch and a five-step level that plays a short
 * preview when it changes; both rest while the master Sound is off. On a device whose system
 * asks for less motion it also offers "Play animations", which plays them anyway.
 */
export default function SettingsView({
  settings,
  onChange,
  onBack,
  soundAvailable = true,
  soundscapeAvailable = false,
  onPreview,
  deviceReducesMotion = false,
  reducedMotion,
}: SettingsViewProps) {
  return (
    <section data-testid="settings" aria-label="Settings" className="mx-auto flex max-w-xl flex-col gap-4 text-jg-ink">
      <h1 className="jg-plaque m-0 self-center px-8 py-2 text-3xl font-black">Settings</h1>

      <ToggleRow
        testid="toggle-calm"
        label="Calm mode"
        description="Softer colours, fewer things on screen, and Zen the Sloth keeps you company."
        on={settings.calmMode}
        onToggle={() => onChange({ ...settings, calmMode: !settings.calmMode })}
        friend={
          <span aria-hidden="true" className="-my-2 block shrink-0">
            <Character animal="zen" state="idle" size={72} calm reducedMotion={reducedMotion} />
          </span>
        }
      />

      <ToggleRow
        testid="toggle-reduced-motion"
        label="Reduce motion"
        description="Turn off bouncing and sliding animations."
        on={settings.reducedMotion}
        onToggle={() => onChange({ ...settings, reducedMotion: !settings.reducedMotion })}
      />

      {deviceReducesMotion && (
        <ToggleRow
          testid="toggle-play-motion"
          label="Play animations"
          description="This device asks for less motion, so the jungle holds still. Turn on to bring it to life anyway."
          on={settings.playMotion}
          onToggle={() => onChange({ ...settings, playMotion: !settings.playMotion })}
        />
      )}

      {soundAvailable && (
        <ToggleRow
          testid="toggle-audio"
          label="Sound"
          description={soundscapeAvailable ? "Play Echo's voices, music and sound effects." : "Play Echo's voices and sound effects."}
          on={settings.audio}
          onToggle={() => onChange({ ...settings, audio: !settings.audio })}
          friend={
            <span aria-hidden="true" data-testid="settings-echo" data-animal="echo" className="-my-2 block shrink-0">
              <Character animal="echo" state="idle" size={68} reducedMotion={reducedMotion} calm={settings.calmMode} />
            </span>
          }
        />
      )}

      {soundAvailable && soundscapeAvailable && (
        <>
          <LevelRow
            id="music"
            label="Music and nature sounds"
            description="Each land's own tune and the sounds of its places."
            on={settings.music}
            level={settings.musicVolume}
            blocked={!settings.audio}
            onChange={({ on, level }) => {
              onChange({ ...settings, music: on, musicVolume: level });
              if (on) onPreview?.("music", level); // hear the new level (passed on: the saved settings arrive later)
            }}
          />
          <LevelRow
            id="effects"
            label="Sound effects"
            description="Taps, pieces clicking into place and the cheer for a right answer."
            on={settings.effects}
            level={settings.effectsVolume}
            blocked={!settings.audio}
            onChange={({ on, level }) => {
              onChange({ ...settings, effects: on, effectsVolume: level });
              if (on) onPreview?.("effects", level);
            }}
          />
        </>
      )}

      {/* Shown only if areas can ever be locked again; with ALL_AREAS_OPEN every area is always open. */}
      {!ALL_AREAS_OPEN && (
        <ToggleRow
          testid="toggle-bypass-locks"
          label="Unlock all worlds"
          description="Play any math activity immediately, bypassing prerequisites."
          on={settings.bypassLocks}
          onToggle={() => onChange({ ...settings, bypassLocks: !settings.bypassLocks })}
        />
      )}

      <button type="button" data-testid="settings-back" data-wiggle="" onClick={onBack} className={`${jungleButton.primary} self-start`}>
        Done
      </button>
    </section>
  );
}
