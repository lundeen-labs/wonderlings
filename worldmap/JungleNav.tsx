import type { RefObject } from "react";
import { Character } from "../game/characters";
import { jungleButton } from "../game/environment/ui";
import { PALETTE } from "../game/palette";
import type { JungleZone } from "./journey";

export interface JungleNavProps {
  zone: JungleZone;
  compact: boolean;
  shortScreen: boolean;
  /** Docked normal-flow bar at the bottom of phone screens (never overlaps map stations). */
  docked: boolean;
  calmMode: boolean;
  navRef?: RefObject<HTMLElement | null>;
  onToggleZone: () => void;
  onOpenSettings: () => void;
}

/** Crisp settings cogwheel icon for the home screen controls. */
function SettingsCog({ size }: { size: number }) {
  return (
    <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" className="block shrink-0">
      <path
        d="M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Zm7.4-2.2a7.5 7.5 0 0 0 .06-1l1.94-1.52-1.8-3.12-2.32.78a7.4 7.4 0 0 0-1.74-1L15 4.7H11.4l-.54 2.44a7.4 7.4 0 0 0-1.74 1l-2.32-.78-1.8 3.12L6.94 12a7.5 7.5 0 0 0 .06 1l-1.94 1.52 1.8 3.12 2.32-.78a7.4 7.4 0 0 0 1.74 1l.54 2.44H15l.54-2.44a7.4 7.4 0 0 0 1.74-1l2.32.78 1.8-3.12L19.4 13Z"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinejoin="round"
        transform="translate(-1.2 0)"
      />
    </svg>
  );
}

/** The Jungle's bottom action bar: zone switch and a Settings cogwheel button. */
export function JungleNav({
  zone,
  compact,
  shortScreen,
  docked,
  calmMode,
  navRef,
  onToggleZone,
  onOpenSettings,
}: JungleNavProps) {
  const navIcon = docked ? (shortScreen ? 20 : 22) : shortScreen ? 36 : compact ? 40 : 48;
  const cogSize = docked ? (shortScreen ? 18 : 20) : shortScreen ? 22 : 24;
  const navButton = docked
    ? `${jungleButton.secondary} min-w-0 min-h-[44px] flex-1 max-w-[210px] ${shortScreen ? "flex-row gap-1 px-2 py-0.5 text-xs min-h-[38px]" : "flex-row gap-1 px-1.5 py-1 text-[11px] min-[400px]:text-xs"} leading-tight`
    : shortScreen
      ? `${jungleButton.secondary} min-w-0 gap-1.5 px-3 text-base leading-tight`
      : `${jungleButton.secondary} gap-2 px-4`;

  return (
    <nav
      ref={navRef}
      aria-label="More"
      data-docked={docked ? "true" : "false"}
      className={
        docked
          ? "relative z-30 flex w-full shrink-0 items-stretch justify-center gap-2 px-2 pt-0.5 pb-1.5 short:pb-1"
          : "absolute inset-x-3 bottom-3 z-30 flex justify-center gap-3 short:bottom-2"
      }
    >
      <button
        type="button"
        data-testid="toggle-jungle-zone"
        data-wiggle=""
        onClick={onToggleZone}
        className={navButton}
        style={{ background: PALETTE.golden }}
      >
        <span aria-hidden="true" className={docked ? "block shrink-0" : "-my-2 block shrink-0"}>
          <Character animal={zone === "trail" ? "palette" : "beaker"} state="idle" size={navIcon} calm={calmMode} reducedMotion />
        </span>
        <span className="min-w-0 whitespace-nowrap">{zone === "trail" ? "Canopy & Glade" : "Jungle Trail"}</span>
      </button>
      <button
        type="button"
        data-testid="open-settings"
        data-wiggle=""
        aria-label="Settings"
        onClick={onOpenSettings}
        className={navButton}
        style={{ background: PALETTE.lavender }}
      >
        <SettingsCog size={cogSize} />
        <span>Settings</span>
      </button>
    </nav>
  );
}
