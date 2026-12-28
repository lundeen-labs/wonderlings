import { jungleButton } from "./environment/ui";
import { usePwaInstall } from "./usePwaInstall";

export interface InstallAppButtonProps {
  /** Render a slim pill suitable for a desktop map header. */
  compact?: boolean;
  className?: string;
}

/** Accessible install button shown only when the browser exposes an install prompt. */
export function InstallAppButton({ compact = false, className = "" }: InstallAppButtonProps) {
  const { canInstall, installed, promptInstall } = usePwaInstall();
  if (!canInstall || installed) return null;

  return (
    <button
      type="button"
      data-testid="install-app-button"
      aria-label="Install Wonderlings app"
      onClick={() => void promptInstall()}
      className={
        compact
          ? `pointer-events-auto flex shrink-0 cursor-pointer items-center gap-1 rounded-2xl border-2 border-jg-ink/60 bg-white/90 px-2.5 py-1 text-xs font-black text-jg-ink shadow-[0_2px_0_rgba(43,35,64,0.2)] backdrop-blur-sm ${className}`
          : `${jungleButton.secondary} gap-2 self-center ${className}`
      }
    >
      <svg aria-hidden="true" focusable="false" width={compact ? 14 : 18} height={compact ? 14 : 18} viewBox="0 0 24 24" className="shrink-0">
        <path d="M12 3v12m0 0l-4.5-4.5M12 15l4.5-4.5M4 19h16" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>{compact ? "Install" : "Install app"}</span>
    </button>
  );
}
