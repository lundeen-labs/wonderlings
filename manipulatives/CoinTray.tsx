/**
 * CoinTray — interactive US coins & dollar bills on Yuki's market stall for `coin_tray`.
 * Distinct sizes, shapes, and stamped values (`$1`, `25¢`, `10¢`, `5¢`, `1¢`).
 * Shows running total at `concrete`, `bridge`, and `pictorial` tiers; hides it at `abstract`.
 *
 * Commits `{ kind: "count", value: totalCents }` matching `gradeAnswer` in `player/kernel.ts`.
 */
import { useCallback, useState } from "react";
import type { Activity, CoinKind } from "../core/types";
import type { RendererProps } from "../player/kernel";
import DoneButton from "../game/DoneButton";
import BoardConfetti from "./BoardConfetti";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type CoinSpec = Extract<Activity, { type: "coin_tray" }>;

const ALL_COINS: readonly CoinKind[] = ["dollar", "quarter", "dime", "nickel", "penny"];

interface CoinMeta {
  kind: CoinKind;
  cents: number;
  label: string;
  stamp: string;
  fill: string;
  ring: string;
  size: number;
  isBill?: boolean;
}

const COIN_META: Record<CoinKind, CoinMeta> = {
  dollar: { kind: "dollar", cents: 100, label: "One dollar bill", stamp: "$1", fill: "#A8E6CF", ring: "#009E73", size: 84, isBill: true },
  quarter: { kind: "quarter", cents: 25, label: "Quarter (25 cents)", stamp: "25¢", fill: "#E2E8F0", ring: "#64748B", size: 68 },
  dime: { kind: "dime", cents: 10, label: "Dime (10 cents)", stamp: "10¢", fill: "#F1F5F9", ring: "#475569", size: 56 },
  nickel: { kind: "nickel", cents: 5, label: "Nickel (5 cents)", stamp: "5¢", fill: "#CBD5E1", ring: "#475569", size: 62 },
  penny: { kind: "penny", cents: 1, label: "Penny (1 cent)", stamp: "1¢", fill: "#E69F00", ring: "#92400E", size: 56 },
};

function asCoinTray(activity: Activity): CoinSpec {
  if (activity.type !== "coin_tray") {
    throw new Error(`CoinTray expected coin_tray, got ${activity.type}`);
  }
  return activity;
}

function formatMoney(cents: number): string {
  if (cents >= 100) {
    return `$${(cents / 100).toFixed(2)}`;
  }
  return `${cents}¢`;
}

function CoinFace({ meta, small = false }: { meta: CoinMeta; small?: boolean }) {
  const s = small ? Math.round(meta.size * 0.8) : meta.size;
  if (meta.isBill) {
    return (
      <span
        className="inline-flex items-center justify-center rounded-lg border-[3px] border-[#2B2340] font-black text-[#2B2340]"
        style={{
          width: small ? 68 : 88,
          height: small ? 38 : 48,
          background: meta.fill,
          boxShadow: `inset 0 0 0 3px ${meta.ring}`,
          fontSize: small ? 16 : 20,
        }}
      >
        {meta.stamp}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center rounded-full border-[3px] border-[#2B2340] font-black text-[#2B2340]"
      style={{
        width: s,
        height: s,
        background: meta.fill,
        boxShadow: `inset 0 0 0 3px ${meta.ring}`,
        fontSize: small ? 13 : 16,
      }}
    >
      {meta.stamp}
    </span>
  );
}

export default function CoinTray({
  activity,
  reducedMotion,
  cpaLevel,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
  hintHighlight,
}: RendererProps) {
  const spec = asCoinTray(activity);
  const level = cpaLevel ?? spec.cpa;
  const hideTotal = level === "abstract";
  const allowed = spec.allowed && spec.allowed.length > 0 ? spec.allowed : ALL_COINS;

  const [tray, setTray] = useState<CoinKind[]>([]);
  const totalCents = tray.reduce((sum, kind) => sum + COIN_META[kind].cents, 0);

  const addCoin = useCallback(
    (kind: CoinKind) => {
      if (celebrating) return;
      setTray((prev) => [...prev, kind]);
    },
    [celebrating],
  );

  const removeAt = useCallback(
    (index: number) => {
      if (celebrating) return;
      setTray((prev) => prev.filter((_, i) => i !== index));
    },
    [celebrating],
  );

  const commit = useCallback(() => {
    if (celebrating) return;
    onAnswer({ kind: "count", value: totalCents });
  }, [celebrating, totalCents, onAnswer]);

  const hasHint = hintHighlight !== undefined;
  const motion = !reducedMotion && !calmMode;

  return (
    <div
      data-testid="coin-tray"
      data-mode={spec.mode}
      data-tier={level}
      className="flex w-full flex-col items-center gap-4 px-2 pb-2 text-[#2B2340]"
    >
      <BoardConfetti
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
      />

      <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A] px-5 py-2 text-xl font-black">
        {spec.mode === "change" ? (
          <>
            <span>Paid {formatMoney(spec.paidCents ?? spec.targetCents)}</span>
            <span aria-hidden="true">·</span>
            <span>Price {formatMoney(spec.priceCents ?? 0)}</span>
          </>
        ) : (
          <span>Make {formatMoney(spec.targetCents)}</span>
        )}
      </div>

      {/* Yuki's market tray (placed coins; tap to remove) */}
      <fieldset
        data-testid="coin-placed-tray"
        aria-label="Coins on Yuki's tray"
        className={`m-0 flex min-h-24 w-full max-w-lg flex-wrap items-center justify-center gap-2 rounded-3xl border-[3px] p-3 ${hasHint ? "ring-4 ring-dashed ring-[#E69F00]" : ""} ${hasHint && motion ? "hint-ring-pulse" : ""}`}
        style={activitySurfaceStyle(spec)}
      >
        {tray.length === 0 ? (
          <span className="text-base font-bold opacity-70">Tap money below to put it on the tray</span>
        ) : (
          tray.map((kind, i) => (
            <button
              key={`${kind}-${i}`}
              type="button"
              data-testid={`tray-coin-${i}`}
              aria-label={`Remove ${COIN_META[kind].label}`}
              disabled={celebrating}
              onClick={() => removeAt(i)}
              className="cursor-pointer border-0 bg-transparent p-1 transition-transform duration-100 hover:scale-105 active:scale-90"
            >
              <CoinFace meta={COIN_META[kind]} small />
            </button>
          ))
        )}
      </fieldset>

      {!hideTotal && (
        <div
          data-testid="coin-running-total"
          aria-live="polite"
          className="rounded-2xl border-[3px] px-5 py-1.5 text-2xl font-black tabular-nums text-[#0072B2]"
          style={activitySurfaceStyle(spec)}
        >
          Total: {formatMoney(totalCents)}
        </div>
      )}

      {/* Coin bank */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {allowed.map((kind) => {
          const meta = COIN_META[kind];
          return (
            <button
              key={kind}
              type="button"
              data-testid={`add-coin-${kind}`}
              aria-label={`Add ${meta.label}`}
              disabled={celebrating}
              onClick={() => addCoin(kind)}
              className="flex min-h-16 min-w-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border-[3px] border-[#2B2340] bg-white p-2 shadow-[0_4px_0_#2B2340] transition-transform duration-100 hover:scale-105 active:translate-y-1 active:shadow-[0_1px_0_#2B2340] disabled:opacity-50"
            >
              <CoinFace meta={meta} />
              <span className="text-xs font-black capitalize">{kind}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          data-testid="coin-clear"
          aria-label="Clear tray"
          disabled={celebrating || tray.length === 0}
          onClick={() => setTray([])}
          className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-[#2B2340] bg-[#FFD3B0] px-5 text-lg font-black text-[#2B2340] shadow-[0_4px_0_#2B2340] disabled:opacity-50"
        >
          Clear
        </button>
        <DoneButton testId="coin-done" onClick={commit} disabled={celebrating} />
      </div>
    </div>
  );
}
