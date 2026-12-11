import { ALL_AREAS_OPEN } from "../core/constants";
import { jungleButton } from "../game/environment/ui";
import type { Settings } from "./settings";

export interface SettingsViewProps {
  settings: Settings;
  onChange: (next: Settings) => void;
  onBack: () => void;
  /** Show the Sound toggle. False while the audio feature is switched off. */
  soundAvailable?: boolean;
  /** The device's system asks for less motion; offers the "Play animations" switch. */
  deviceReducesMotion?: boolean;
}

interface ToggleRowProps {
  testid: string;
  label: string;
  description: string;
  on: boolean;
  onToggle: () => void;
}

function ToggleRow({ testid, label, description, on, onToggle }: ToggleRowProps) {
  return (
    <div className="jg-plaque flex items-center justify-between gap-4 px-4 py-3">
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

/**
 * Presentational settings panel. Owns no state and no persistence: every toggle
 * calls `onChange` with the full next `Settings` object, and the parent (shell)
 * persists + re-renders. Switches for calm mode (no animal sits beside it: Zen lives in Hammock Hollow only),
 * reduce motion, sound and unlocking every station, plus a Done control. On a device whose system
 * asks for less motion it also offers "Play animations", which plays them anyway.
 */
export default function SettingsView({ settings, onChange, onBack, soundAvailable = true, deviceReducesMotion = false }: SettingsViewProps) {
  return (
    <section data-testid="settings" aria-label="Settings" className="mx-auto flex max-w-xl flex-col gap-4 text-jg-ink">
      <h1 className="jg-plaque m-0 self-center px-8 py-2 text-3xl font-black">Settings</h1>

      <ToggleRow
        testid="toggle-calm"
        label="Calm mode"
        description="Softer colours, fewer things on screen, and everything moves gently."
        on={settings.calmMode}
        onToggle={() => onChange({ ...settings, calmMode: !settings.calmMode })}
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
          description="Play voices and sound effects."
          on={settings.audio}
          onToggle={() => onChange({ ...settings, audio: !settings.audio })}
        />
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
