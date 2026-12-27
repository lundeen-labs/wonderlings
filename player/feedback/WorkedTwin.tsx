import { HintPanel, type HintPanelProps } from "./HintPanel";

/**
 * The hint bubble's panel, which after a second miss works a different, similar question (step 3): the steps of
 * the near twin (`content/twin.ts`) under "Let's do one like it", right steps only, then "Now you try" sends the
 * child back to their own question. On every other rung it is the plain hint panel. The heading is on screen
 * only; the twin's own worked line is spoken as before, so no new narration line is needed.
 */
export function WorkedTwin({ twin, ...hint }: HintPanelProps & { twin: boolean }) {
  if (!twin) return <HintPanel {...hint} />;
  return (
    <div data-testid="worked-twin" className="flex flex-col gap-2">
      <p className="m-0 text-lg font-bold text-jg-ink">Let's do one like it</p>
      <HintPanel {...hint} />
    </div>
  );
}
