/**
 * CoordinateGrid — interactive Grade 5 Quadrant-I `(x, y)` star-map coordinate grid
 * and measurement line plot for `coordinate_grid`.
 *
 * Commits `{ kind: "coords", x, y }` for `plot`/`read`, and `{ kind: "coords", x, y, points }`
 * for `line_plot` — matching `gradeAnswer` in `player/kernel.ts`.
 */
import { useCallback, useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import DoneButton from "../game/DoneButton";
import BoardConfetti from "./BoardConfetti";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type GridSpec = Extract<Activity, { type: "coordinate_grid" }>;

const INK = "#2B2340";
const OK_BLUE = "#0072B2";
const OK_ORANGE = "#E69F00";
const OK_SKY = "#56B4E9";

function asGrid(activity: Activity): GridSpec {
  if (activity.type !== "coordinate_grid") {
    throw new Error(`CoordinateGrid expected coordinate_grid, got ${activity.type}`);
  }
  return activity;
}

function ptKey(p: { x: number; y: number }): string {
  return `${p.x},${p.y}`;
}

function StarGlyph({ cx, cy, fill = OK_ORANGE, r = 9 }: { cx: number; cy: number; fill?: string; r?: number }) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = ((i * 36 - 90) * Math.PI) / 180;
    const dist = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${cx + dist * Math.cos(rad)},${cy + dist * Math.sin(rad)}`);
  }
  return <polygon points={pts.join(" ")} fill={fill} stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />;
}

export default function CoordinateGrid({
  activity,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
  hintHighlight,
}: RendererProps) {
  const spec = asGrid(activity);
  const max = Math.max(2, spec.gridMax);
  const [selX, setSelX] = useState(0);
  const [selY, setSelY] = useState(0);
  const [hover, setHover] = useState<{ x: number; y: number } | null>(null);
  const [plotted, setPlotted] = useState<{ x: number; y: number }[]>([]);

  const pad = 36;
  const step = Math.min(44, Math.floor(264 / max));
  const size = pad * 2 + max * step;
  const toSvg = (x: number, y: number) => ({
    sx: pad + x * step,
    sy: pad + (max - y) * step,
  });

  const handlePointClick = useCallback(
    (x: number, y: number) => {
      if (celebrating) return;
      if (spec.mode === "plot") {
        setSelX(x);
        setSelY(y);
      } else if (spec.mode === "line_plot") {
        setPlotted((prev) => {
          const k = ptKey({ x, y });
          return prev.some((p) => ptKey(p) === k) ? prev.filter((p) => ptKey(p) !== k) : [...prev, { x, y }];
        });
      }
    },
    [celebrating, spec.mode],
  );

  const commit = useCallback(() => {
    if (celebrating) return;
    if (spec.mode === "line_plot" && spec.points) {
      onAnswer({ kind: "coords", x: spec.targetX, y: spec.targetY, points: plotted });
    } else {
      onAnswer({ kind: "coords", x: selX, y: selY });
    }
  }, [celebrating, spec.mode, spec.points, spec.targetX, spec.targetY, plotted, selX, selY, onAnswer]);

  const preview = hover ?? (spec.mode === "plot" ? { x: selX, y: selY } : null);
  const hasHint = hintHighlight !== undefined;
  const motion = !reducedMotion && !calmMode;

  return (
    <div
      data-testid="coordinate-grid"
      data-mode={spec.mode}
      className="flex flex-col items-center gap-4 px-2 pb-2 text-[#2B2340]"
    >
      <BoardConfetti
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
      />

      <div className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A] px-5 py-1.5 text-xl font-black tabular-nums">
        {spec.mode === "plot"
          ? `Plot (${spec.targetX}, ${spec.targetY})`
          : spec.mode === "read"
            ? "Find the star's (x, y)"
            : "Mark every point on the plot"}
      </div>

      <div
        className={`rounded-3xl border-[3px] p-2 ${hasHint ? "ring-4 ring-dashed ring-[#E69F00]" : ""} ${hasHint && motion ? "hint-ring-pulse" : ""}`}
        style={activitySurfaceStyle(spec)}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: interactive SVG coordinate grid cannot use HTML <fieldset> */}
        <svg
          viewBox={`0 0 ${size} ${size}`}
          width={Math.min(340, size)}
          height={Math.min(340, size)}
          role="group"
          aria-label={`Coordinate grid from 0 to ${max}`}
          className="max-w-full select-none"
        >
          {/* Grid lines */}
          {Array.from({ length: max + 1 }, (_, i) => {
            const p1 = toSvg(i, 0);
            const p2 = toSvg(i, max);
            const h1 = toSvg(0, i);
            const h2 = toSvg(max, i);
            return (
              <g key={i}>
                <line x1={p1.sx} y1={p1.sy} x2={p2.sx} y2={p2.sy} stroke={i === 0 ? INK : "#CBD5E1"} strokeWidth={i === 0 ? 3 : 1.4} />
                <line x1={h1.sx} y1={h1.sy} x2={h2.sx} y2={h2.sy} stroke={i === 0 ? INK : "#CBD5E1"} strokeWidth={i === 0 ? 3 : 1.4} />
                <text x={p1.sx} y={p1.sy + 18} textAnchor="middle" fontSize={12} fontWeight={900} fill={INK}>
                  {i}
                </text>
                <text x={h1.sx - 16} y={h1.sy + 4} textAnchor="middle" fontSize={12} fontWeight={900} fill={INK}>
                  {i}
                </text>
              </g>
            );
          })}

          {/* Crosshair guide lines */}
          {preview && (
            <g opacity={0.55} strokeDasharray="4 4">
              <line x1={toSvg(preview.x, 0).sx} y1={toSvg(preview.x, 0).sy} x2={toSvg(preview.x, preview.y).sx} y2={toSvg(preview.x, preview.y).sy} stroke={OK_BLUE} strokeWidth={2.2} />
              <line x1={toSvg(0, preview.y).sx} y1={toSvg(0, preview.y).sy} x2={toSvg(preview.x, preview.y).sx} y2={toSvg(preview.x, preview.y).sy} stroke={OK_ORANGE} strokeWidth={2.2} />
            </g>
          )}

          {/* Axis labels */}
          <text x={size - 12} y={pad + max * step + 18} fontSize={12} fontWeight={900} fill={OK_BLUE}>x</text>
          <text x={pad - 16} y={pad - 14} fontSize={12} fontWeight={900} fill={OK_ORANGE}>y</text>

          {/* Read mode target star */}
          {spec.mode === "read" && <StarGlyph cx={toSvg(spec.targetX, spec.targetY).sx} cy={toSvg(spec.targetX, spec.targetY).sy} fill={OK_ORANGE} r={11} />}

          {/* Clickable intersections */}
          {spec.mode !== "read" &&
            Array.from({ length: max + 1 }, (_, x) =>
              Array.from({ length: max + 1 }, (_, y) => {
                const { sx, sy } = toSvg(x, y);
                const isSelected =
                  spec.mode === "plot" ? selX === x && selY === y : plotted.some((p) => p.x === x && p.y === y);
                return (
                  // biome-ignore lint/a11y/useSemanticElements: SVG plot intersection cannot be an HTML <button>
                  <g
                    key={`${x}-${y}`}
                    role="button"
                    tabIndex={0}
                    data-testid={`grid-pt-${x}-${y}`}
                    aria-label={`Point ${x}, ${y}${isSelected ? ", selected" : ""}`}
                    onClick={() => handlePointClick(x, y)}
                    onMouseEnter={() => setHover({ x, y })}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover({ x, y })}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        handlePointClick(x, y);
                      }
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    <circle cx={sx} cy={sy} r={Math.max(12, step * 0.42)} fill="transparent" />
                    {isSelected ? (
                      spec.mode === "plot" ? (
                        <StarGlyph cx={sx} cy={sy} fill={OK_ORANGE} r={10} />
                      ) : (
                        <circle cx={sx} cy={sy} r={7} fill={OK_SKY} stroke={INK} strokeWidth={2} />
                      )
                    ) : (
                      <circle cx={sx} cy={sy} r={3} fill={INK} opacity={0.35} />
                    )}
                  </g>
                );
              }),
            )}
        </svg>
      </div>

      {spec.mode === "read" ? (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex items-center gap-2 rounded-2xl border-[3px] px-3 py-2" style={activitySurfaceStyle(spec)}>
            <span className="font-black text-[#0072B2]">x:</span>
            <button type="button" data-testid="grid-x-minus" aria-label="Decrease x" onClick={() => setSelX((v) => Math.max(0, v - 1))} className="min-h-12 min-w-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#FFEBD6] font-black">−</button>
            <span data-testid="grid-x-val" className="w-8 text-center text-2xl font-black tabular-nums">{selX}</span>
            <button type="button" data-testid="grid-x-plus" aria-label="Increase x" onClick={() => setSelX((v) => Math.min(max, v + 1))} className="min-h-12 min-w-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#E6F4FB] font-black">+</button>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border-[3px] px-3 py-2" style={activitySurfaceStyle(spec)}>
            <span className="font-black text-[#E69F00]">y:</span>
            <button type="button" data-testid="grid-y-minus" aria-label="Decrease y" onClick={() => setSelY((v) => Math.max(0, v - 1))} className="min-h-12 min-w-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#FFEBD6] font-black">−</button>
            <span data-testid="grid-y-val" className="w-8 text-center text-2xl font-black tabular-nums">{selY}</span>
            <button type="button" data-testid="grid-y-plus" aria-label="Increase y" onClick={() => setSelY((v) => Math.min(max, v + 1))} className="min-h-12 min-w-12 cursor-pointer rounded-xl border-2 border-[#2B2340] bg-[#E6F4FB] font-black">+</button>
          </div>
        </div>
      ) : (
        <div data-testid="grid-readout" aria-live="polite" className="rounded-2xl border-[3px] px-5 py-1.5 text-xl font-black tabular-nums" style={activitySurfaceStyle(spec)}>
          {spec.mode === "plot" ? `Selected: (${selX}, ${selY})` : `Plotted: ${plotted.length} points`}
        </div>
      )}

      <DoneButton testId="grid-done" onClick={commit} disabled={celebrating} />
    </div>
  );
}
