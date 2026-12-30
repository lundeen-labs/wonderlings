/**
 * ArrayGrid — interactive `rows × cols` array, area, perimeter, distributive-split,
 * and Grade 5 layered rectangular prism isometric volume manipulative for `array_grid`.
 * Commits `{ kind: "count", value }` matching `gradeAnswer` in `player/kernel.ts`.
 */
import { useCallback, useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import DoneButton from "../game/DoneButton";
import BoardConfetti from "./BoardConfetti";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type ArraySpec = Extract<Activity, { type: "array_grid" }>;

const INK = "#2B2340";
const OK_BLUE = "#0072B2";
const OK_ORANGE = "#E69F00";
const OK_SKY = "#56B4E9";
const OK_GREEN = "#009E73";

function asArrayGrid(activity: Activity): ArraySpec {
  if (activity.type !== "array_grid") {
    throw new Error(`ArrayGrid expected array_grid, got ${activity.type}`);
  }
  return activity;
}

function IsometricVolume({
  rows,
  cols,
  layers,
  visibleLayers,
}: {
  rows: number;
  cols: number;
  layers: number;
  visibleLayers: number;
}) {
  const dx = 18;
  const dy = 10;
  const dz = 18;
  const maxX = cols * dx + rows * dx + 60;
  const maxY = (cols + rows) * dy + layers * dz + 50;
  const ox = rows * dx + 30;
  const oy = maxY - 26;

  const iso = (c: number, r: number, z: number) => ({
    x: ox + (c - r) * dx,
    y: oy - (c + r) * dy - z * dz,
  });

  const cubes: React.ReactNode[] = [];
  for (let z = 0; z < visibleLayers; z++) {
    for (let r = rows - 1; r >= 0; r--) {
      for (let c = cols - 1; c >= 0; c--) {
        const p = iso(c, r, z);
        const top = `${p.x},${p.y - dz} ${p.x + dx},${p.y - dz - dy} ${p.x},${p.y - dz - 2 * dy} ${p.x - dx},${p.y - dz - dy}`;
        const left = `${p.x - dx},${p.y - dz - dy} ${p.x},${p.y - dz} ${p.x},${p.y} ${p.x - dx},${p.y - dy}`;
        const right = `${p.x},${p.y - dz} ${p.x + dx},${p.y - dz - dy} ${p.x + dx},${p.y - dy} ${p.x},${p.y}`;
        const layerColor = z % 2 === 0 ? OK_SKY : "#B7DEF5";
        cubes.push(
          <g key={`${c}-${r}-${z}`}>
            <polygon points={top} fill={layerColor} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
            <polygon points={left} fill={OK_BLUE} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
            <polygon points={right} fill={z === visibleLayers - 1 ? OK_ORANGE : OK_GREEN} opacity={0.85} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
          </g>,
        );
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${maxX} ${maxY}`}
      role="img"
      aria-label={`Isometric prism: ${rows} rows by ${cols} columns by ${visibleLayers} of ${layers} layers shown`}
      className="h-auto w-full max-w-md"
    >
      {cubes}
    </svg>
  );
}

const PAD_BTN =
  "min-h-14 min-w-14 cursor-pointer rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF8E7] text-2xl font-black text-[#2B2340] shadow-[0_4px_0_#2B2340] transition-transform duration-100 active:translate-y-1 disabled:cursor-default disabled:opacity-50";

export default function ArrayGrid({
  activity,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
  hintHighlight,
}: RendererProps) {
  const spec = asArrayGrid(activity);
  const layers = spec.layers ?? 1;
  const [entry, setEntry] = useState("");
  const [splitCol, setSplitCol] = useState(Math.max(1, Math.floor(spec.cols / 2)));
  const [visibleLayers, setVisibleLayers] = useState(layers);
  const [tapped, setTapped] = useState<Set<string>>(() => new Set());

  const toggleCell = useCallback((key: string) => {
    setTapped((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const typeDigit = useCallback((d: number) => {
    setEntry((prev) => {
      const base = prev === "0" ? "" : prev;
      return base.length >= 3 ? prev : base + String(d);
    });
  }, []);

  const commit = useCallback(() => {
    if (celebrating) return;
    const value = entry !== "" ? Number.parseInt(entry, 10) : tapped.size;
    onAnswer({ kind: "count", value });
  }, [celebrating, entry, tapped.size, onAnswer]);

  const hasHint = hintHighlight !== undefined;
  const motion = !reducedMotion && !calmMode;

  return (
    <div
      data-testid="array-grid"
      data-mode={spec.mode}
      className="flex flex-col items-center gap-4 px-2 pb-2 text-[#2B2340]"
    >
      <BoardConfetti
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
      />

      <div className="rounded-2xl border-[3px] px-4 py-1.5 text-lg font-black" style={activitySurfaceStyle(spec)}>
        {spec.mode === "volume"
          ? `${spec.rows} × ${spec.cols} × ${layers} layers`
          : spec.mode === "perimeter"
            ? `Border around ${spec.rows} × ${spec.cols}`
            : spec.mode === "distributive"
              ? `${spec.rows} × ${spec.cols} = (${spec.rows} × ${splitCol}) + (${spec.rows} × ${spec.cols - splitCol})`
              : `${spec.rows} rows × ${spec.cols} columns`}
      </div>

      {spec.mode === "volume" ? (
        <div className="flex flex-col items-center gap-2 rounded-3xl border-[3px] p-3" style={activitySurfaceStyle(spec)}>
          <IsometricVolume rows={spec.rows} cols={spec.cols} layers={layers} visibleLayers={visibleLayers} />
          <div className="flex items-center gap-2">
            <button
              type="button"
              data-testid="layer-down"
              aria-label="Show fewer layers"
              disabled={visibleLayers <= 1}
              onClick={() => setVisibleLayers((v) => Math.max(1, v - 1))}
              className="min-h-12 min-w-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#FFEBD6] px-3 text-lg font-black disabled:opacity-40"
            >
              − Layer
            </button>
            <span className="px-2 text-base font-black tabular-nums">
              {visibleLayers} / {layers} layers
            </span>
            <button
              type="button"
              data-testid="layer-up"
              aria-label="Show more layers"
              disabled={visibleLayers >= layers}
              onClick={() => setVisibleLayers((v) => Math.min(layers, v + 1))}
              className="min-h-12 min-w-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#E6F4FB] px-3 text-lg font-black disabled:opacity-40"
            >
              + Layer
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-2">
          <div
            className={`relative rounded-2xl p-3 ${spec.mode === "perimeter" ? "border-[6px] border-[#E69F00]" : "border-[3px] border-[#2B2340]"} ${hasHint ? "ring-4 ring-dashed ring-[#E69F00]" : ""} ${hasHint && motion ? "hint-ring-pulse" : ""}`}
            style={activitySurfaceStyle(spec)}
          >
            {spec.mode === "perimeter" && (
              <div className="mb-1 text-center text-sm font-black text-[#0072B2]">
                Top: {spec.cols} · Sides: {spec.rows}
              </div>
            )}
            <fieldset
              aria-label={`${spec.rows} by ${spec.cols} grid`}
              className="m-0 border-0 p-0"
              style={{
                display: "grid",
                gridTemplateColumns: `repeat(${spec.cols}, minmax(26px, 42px))`,
                gap: spec.mode === "area" || spec.mode === "perimeter" ? 2 : 5,
              }}
            >
              {Array.from({ length: spec.rows }, (_, r) =>
                Array.from({ length: spec.cols }, (_, c) => {
                  const key = `${r}-${c}`;
                  const active = tapped.has(key);
                  const isLeftSplit = spec.mode === "distributive" && c < splitCol;
                  const bg =
                    spec.mode === "distributive"
                      ? isLeftSplit
                        ? OK_BLUE
                        : OK_ORANGE
                      : active
                        ? OK_GREEN
                        : spec.mode === "area"
                          ? OK_SKY
                          : "#FFF8E7";
                  return (
                    <button
                      key={key}
                      type="button"
                      data-testid={`array-cell-${r}-${c}`}
                      aria-label={`Row ${r + 1}, column ${c + 1}${active ? ", counted" : ""}`}
                      aria-pressed={active}
                      onClick={() => toggleCell(key)}
                      className="aspect-square min-h-7 cursor-pointer rounded-md border-2 border-[#2B2340] transition-transform duration-100 active:scale-90"
                      style={{ background: bg }}
                    />
                  );
                }),
              )}
            </fieldset>
          </div>

          {spec.mode === "distributive" && spec.cols > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Move split left"
                disabled={splitCol <= 1}
                onClick={() => setSplitCol((s) => Math.max(1, s - 1))}
                className="min-h-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#E6F4FB] px-3 text-base font-black disabled:opacity-40"
              >
                ◀ Split
              </button>
              <span className="text-sm font-black">
                <span className="text-[#0072B2]">{splitCol}</span> + <span className="text-[#E69F00]">{spec.cols - splitCol}</span>
              </span>
              <button
                type="button"
                aria-label="Move split right"
                disabled={splitCol >= spec.cols - 1}
                onClick={() => setSplitCol((s) => Math.min(spec.cols - 1, s + 1))}
                className="min-h-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#FFF0D6] px-3 text-base font-black disabled:opacity-40"
              >
                Split ▶
              </button>
            </div>
          )}
        </div>
      )}

      <div
        data-testid="array-answer-display"
        aria-live="polite"
        className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A] px-6 py-2 text-3xl font-black tabular-nums"
      >
        {entry !== "" ? entry : tapped.size > 0 ? tapped.size : "?"}
      </div>

      <fieldset aria-label="Number pad" className="m-0 grid min-w-0 max-w-xs grid-cols-5 gap-2 border-0 p-0">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button
            key={d}
            type="button"
            data-testid={`array-key-${d}`}
            aria-label={String(d)}
            disabled={celebrating}
            onClick={() => typeDigit(d)}
            className={PAD_BTN}
          >
            {d}
          </button>
        ))}
      </fieldset>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          data-testid="array-clear"
          aria-label="Clear number"
          disabled={celebrating}
          onClick={() => {
            setEntry("");
            setTapped(new Set());
          }}
          className="min-h-14 cursor-pointer rounded-2xl border-[3px] border-[#2B2340] bg-[#FFD3B0] px-5 text-lg font-black text-[#2B2340] shadow-[0_4px_0_#2B2340]"
        >
          Clear
        </button>
        <DoneButton testId="array-done" onClick={commit} disabled={celebrating} />
      </div>
    </div>
  );
}
