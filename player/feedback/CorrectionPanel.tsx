import { useEffect } from "react";
import type { Correction } from "../../content/misconceptions";

export interface CorrectionPanelProps {
  correction: Correction;
  audioEnabled: boolean;
  /** Replay the spoken correction (the 🔊 button). */
  onReplay?: () => void;
  /**
   * Speak the correction line. Decoupling choice: rather than import the Howler
   * audio layer directly, the panel takes an injectable `onSpeak(text)`. This
   * keeps the component pure/presentational and unit-testable in happy-dom (no
   * AudioContext to stub), and lets the integration step wire the real narrator.
   * When omitted, the panel renders silently (the caption still carries the
   * message for pre-readers' grown-ups and for color+icon redundancy).
   */
  onSpeak?: (text: string) => void;
}

/**
 * Diagnostic-feedback panel shown on a wrong answer (spec §8). Presentational:
 * an icon + caption (color **and** icon — never color alone, spec §11) plus a
 * replay button. Speaks the correction on mount when audio is on, via the
 * injected `onSpeak`. `ActivityPlayer` shows it with Newton's hint, above the board.
 */
export function CorrectionPanel({
  correction,
  audioEnabled,
  onReplay,
  onSpeak,
}: CorrectionPanelProps) {
  useEffect(() => {
    if (audioEnabled && onSpeak) onSpeak(correction.speech);
    // Re-speak only when the message itself changes (a new misconception).
  }, [audioEnabled, onSpeak, correction.speech]);

  return (
    // biome-ignore lint/a11y/useSemanticElements: <output> only allows phrasing content, and this live region holds block children.
    <div
      role="status"
      data-feedback="correction"
      data-cpa-hint={correction.cpaHint}
      className="flex items-center gap-2.5 rounded-[22px] border-[3px] border-jg-ink bg-[#FFF3E6] px-4 py-2 text-jg-ink shadow-[0_3px_0_var(--color-jg-ink)]"
    >
      <span aria-hidden="true" className="text-3xl">
        {correction.icon}
      </span>
      <p className="m-0 flex-1 text-lg font-bold">{correction.caption}</p>
      {onReplay && (
        <button
          type="button"
          data-testid="correction-replay"
          aria-label="Hear it again"
          onClick={onReplay}
          className="flex min-h-12 min-w-12 shrink-0 items-center justify-center rounded-xl border-[3px] border-jg-ink bg-jg-peach text-2xl text-jg-ink transition-transform duration-150 hover:scale-105 active:scale-95"
        >
          <span aria-hidden="true">🔊</span>
        </button>
      )}
    </div>
  );
}
