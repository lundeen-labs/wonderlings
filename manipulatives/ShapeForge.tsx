/**
 * ShapeForge — interactive 2D/3D shape workbench for `shape_forge`.
 * Renders crisp SVG shapes with labeled sides, vertex dots, right-angle squares,
 * parallel ticks, and 3D depth shading. Supports `identify`, `sides`, `corners`,
 * `dimension`, and `classify`.
 *
 * Commits `{ kind: "count", value }` when `target` is numeric, otherwise
 * `{ kind: "choice", value }` — matching `gradeAnswer` in `player/kernel.ts`.
 */
import { useCallback, useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import DoneButton from "../game/DoneButton";
import BoardConfetti from "./BoardConfetti";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

type ShapeSpec = Extract<Activity, { type: "shape_forge" }>;

const INK = "#2B2340";
const OK_BLUE = "#0072B2";
const OK_ORANGE = "#E69F00";
const OK_SKY = "#56B4E9";
const OK_GREEN = "#009E73";
const OK_PURPLE = "#CC79A7";

function asShapeForge(activity: Activity): ShapeSpec {
  if (activity.type !== "shape_forge") {
    throw new Error(`ShapeForge expected shape_forge, got ${activity.type}`);
  }
  return activity;
}

function normName(s: string): string {
  return s.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function prettyName(s: string): string {
  return s
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

function ShapeSvg({
  name,
  size = 110,
  showDetails = true,
  highlightParts = false,
}: {
  name: string;
  size?: number;
  showDetails?: boolean;
  highlightParts?: boolean;
}) {
  const k = normName(name);
  const stroke = INK;
  const fill = highlightParts ? "#FFF07A" : OK_SKY;

  const drawPoly = (
    pts: [number, number][],
    opts?: { rightAngles?: number[]; parallelPairs?: [number, number][]; color?: string },
  ) => {
    const d = pts.map(([x, y]) => `${x},${y}`).join(" ");
    return (
      <>
        <polygon points={d} fill={opts?.color ?? fill} stroke={stroke} strokeWidth={3.5} strokeLinejoin="round" />
        {showDetails &&
          opts?.rightAngles?.map((idx) => {
            const [vx, vy] = pts[idx];
            const prev = pts[(idx - 1 + pts.length) % pts.length];
            const next = pts[(idx + 1) % pts.length];
            const u1x = (prev[0] - vx) / (Math.hypot(prev[0] - vx, prev[1] - vy) || 1);
            const u1y = (prev[1] - vy) / (Math.hypot(prev[0] - vx, prev[1] - vy) || 1);
            const u2x = (next[0] - vx) / (Math.hypot(next[0] - vx, next[1] - vy) || 1);
            const u2y = (next[1] - vy) / (Math.hypot(next[0] - vx, next[1] - vy) || 1);
            const s = 10;
            const p1 = `${vx + u1x * s},${vy + u1y * s}`;
            const p2 = `${vx + (u1x + u2x) * s},${vy + (u1y + u2y) * s}`;
            const p3 = `${vx + u2x * s},${vy + u2y * s}`;
            return <polyline key={`ra-${idx}`} points={`${p1} ${p2} ${p3}`} fill="none" stroke={OK_BLUE} strokeWidth={2.4} />;
          })}
        {showDetails &&
          opts?.parallelPairs?.map(([a, b], pairIdx) =>
            [a, b].map((edgeIdx) => {
              const p1 = pts[edgeIdx];
              const p2 = pts[(edgeIdx + 1) % pts.length];
              const mx = (p1[0] + p2[0]) / 2;
              const my = (p1[1] + p2[1]) / 2;
              const dx = p2[0] - p1[0];
              const dy = p2[1] - p1[1];
              const len = Math.hypot(dx, dy) || 1;
              const nx = -dy / len;
              const ny = dx / len;
              return (
                <line
                  key={`par-${pairIdx}-${edgeIdx}`}
                  x1={mx - nx * 5}
                  y1={my - ny * 5}
                  x2={mx + nx * 5}
                  y2={my + ny * 5}
                  stroke={pairIdx === 0 ? OK_ORANGE : OK_GREEN}
                  strokeWidth={2.4}
                />
              );
            }),
          )}
        {showDetails &&
          pts.map(([vx, vy], i) => (
            <circle key={i} cx={vx} cy={vy} r={4.5} fill={OK_ORANGE} stroke={INK} strokeWidth={1.8} />
          ))}
      </>
    );
  };

  let body: React.ReactNode;
  if (k === "circle") {
    body = <circle cx={50} cy={50} r={34} fill={OK_SKY} stroke={stroke} strokeWidth={3.5} />;
  } else if (k === "oval" || k === "ellipse") {
    body = <ellipse cx={50} cy={50} rx={38} ry={25} fill={OK_SKY} stroke={stroke} strokeWidth={3.5} />;
  } else if (k === "triangle" || k === "right_triangle") {
    body = drawPoly(
      k === "right_triangle" ? [[20, 80], [80, 80], [20, 20]] : [[50, 16], [84, 80], [16, 80]],
      k === "right_triangle" ? { rightAngles: [0], color: "#A8E6CF" } : { color: "#A8E6CF" },
    );
  } else if (k === "square") {
    body = drawPoly(
      [[20, 20], [80, 20], [80, 80], [20, 80]],
      { rightAngles: [0, 1, 2, 3], parallelPairs: [[0, 2], [1, 3]] },
    );
  } else if (k === "rectangle" || k === "quadrilateral") {
    body = drawPoly(
      [[12, 26], [88, 26], [88, 74], [12, 74]],
      { rightAngles: [0, 1, 2, 3], parallelPairs: [[0, 2], [1, 3]] },
    );
  } else if (k === "rhombus" || k === "diamond") {
    body = drawPoly(
      [[50, 14], [84, 50], [50, 86], [16, 50]],
      { parallelPairs: [[0, 2], [1, 3]], color: OK_PURPLE },
    );
  } else if (k === "parallelogram") {
    body = drawPoly(
      [[26, 26], [88, 26], [74, 74], [12, 74]],
      { parallelPairs: [[0, 2], [1, 3]], color: "#FFD3B0" },
    );
  } else if (k === "trapezoid") {
    body = drawPoly(
      [[30, 26], [70, 26], [88, 74], [12, 74]],
      { parallelPairs: [[0, 2]], color: "#FFD3B0" },
    );
  } else if (k === "pentagon") {
    body = drawPoly([[50, 14], [86, 40], [72, 84], [28, 84], [14, 40]], { color: "#D9C8F5" });
  } else if (k === "hexagon") {
    body = drawPoly([[50, 12], [84, 31], [84, 69], [50, 88], [16, 69], [16, 31]], { color: "#FFF07A" });
  } else if (k === "octagon") {
    body = drawPoly(
      [[34, 14], [66, 14], [86, 34], [86, 66], [66, 86], [34, 86], [14, 66], [14, 34]],
      { color: "#FF9E9E" },
    );
  } else if (k === "cube" || k === "rectangular_prism" || k === "prism") {
    const w = k === "cube" ? 44 : 52;
    const h = k === "cube" ? 44 : 34;
    const x0 = 18;
    const y0 = 36;
    const dx = 18;
    const dy = -16;
    body = (
      <g>
        <polygon points={`${x0},${y0} ${x0 + dx},${y0 + dy} ${x0 + w + dx},${y0 + dy} ${x0 + w},${y0}`} fill="#B7DEF5" stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
        <polygon points={`${x0 + w},${y0} ${x0 + w + dx},${y0 + dy} ${x0 + w + dx},${y0 + h + dy} ${x0 + w},${y0 + h}`} fill={OK_BLUE} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
        <rect x={x0} y={y0} width={w} height={h} fill={OK_SKY} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
        {showDetails && (
          <>
            <circle cx={x0} cy={y0} r={3.8} fill={OK_ORANGE} stroke={INK} strokeWidth={1.5} />
            <circle cx={x0 + w} cy={y0} r={3.8} fill={OK_ORANGE} stroke={INK} strokeWidth={1.5} />
            <circle cx={x0} cy={y0 + h} r={3.8} fill={OK_ORANGE} stroke={INK} strokeWidth={1.5} />
            <circle cx={x0 + w} cy={y0 + h} r={3.8} fill={OK_ORANGE} stroke={INK} strokeWidth={1.5} />
          </>
        )}
      </g>
    );
  } else if (k === "sphere") {
    body = (
      <g>
        <defs>
          <radialGradient id={`sph-${size}`} cx="35%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor={OK_SKY} />
            <stop offset="100%" stopColor={OK_BLUE} />
          </radialGradient>
        </defs>
        <circle cx={50} cy={50} r={34} fill={`url(#sph-${size})`} stroke={stroke} strokeWidth={3.5} />
        <ellipse cx={50} cy={50} rx={34} ry={10} fill="none" stroke={INK} strokeWidth={1.8} strokeDasharray="4 4" opacity={0.55} />
      </g>
    );
  } else if (k === "cylinder") {
    body = (
      <g>
        <path d="M 22 26 L 22 72 A 28 11 0 0 0 78 72 L 78 26 Z" fill={OK_SKY} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
        <ellipse cx={50} cy={26} rx={28} ry={11} fill="#B7DEF5" stroke={stroke} strokeWidth={3} />
        <path d="M 22 72 A 28 11 0 0 1 78 72" fill="none" stroke={INK} strokeWidth={1.6} strokeDasharray="4 4" opacity={0.5} />
      </g>
    );
  } else if (k === "cone") {
    body = (
      <g>
        <path d="M 50 14 L 80 76 A 30 11 0 0 1 20 76 Z" fill={OK_ORANGE} opacity={0.85} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
        <ellipse cx={50} cy={76} rx={30} ry={11} fill="#FFD3B0" stroke={stroke} strokeWidth={3} />
        {showDetails && <circle cx={50} cy={14} r={4} fill={OK_BLUE} stroke={INK} strokeWidth={1.5} />}
      </g>
    );
  } else if (k === "pyramid") {
    body = (
      <g>
        <polygon points="50,14 20,76 54,86" fill={OK_SKY} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
        <polygon points="50,14 54,86 82,70" fill={OK_BLUE} stroke={stroke} strokeWidth={3} strokeLinejoin="round" />
        {showDetails &&
          [[50, 14], [20, 76], [54, 86], [82, 70]].map(([vx, vy], i) => (
            <circle key={i} cx={vx} cy={vy} r={3.8} fill={OK_ORANGE} stroke={INK} strokeWidth={1.5} />
          ))}
      </g>
    );
  } else {
    body = (
      <g>
        <rect x={16} y={24} width={68} height={52} rx={12} fill="#FFF07A" stroke={stroke} strokeWidth={3.5} />
        <text x={50} y={55} textAnchor="middle" fontSize={12} fontWeight={900} fill={INK}>
          {prettyName(name)}
        </text>
      </g>
    );
  }

  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" style={{ maxWidth: "100%", height: "auto" }}>
      {body}
    </svg>
  );
}

const CHOICE_BTN =
  "flex min-h-16 min-w-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-3xl border-[3px] border-[#2B2340] bg-white px-4 py-3 text-lg font-black text-[#2B2340] shadow-[0_5px_0_#2B2340] transition-transform duration-100 hover:scale-[1.03] active:translate-y-1 active:shadow-[0_2px_0_#2B2340] disabled:cursor-default disabled:opacity-50";

export default function ShapeForge({
  activity,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
  hintHighlight,
}: RendererProps) {
  const spec = asShapeForge(activity);
  const isNumeric = typeof spec.target === "number";
  const [count, setCount] = useState<number>(0);

  const choose = useCallback(
    (value: string) => {
      if (celebrating) return;
      onAnswer({ kind: "choice", value });
    },
    [celebrating, onAnswer],
  );

  const commitCount = useCallback(() => {
    if (celebrating) return;
    onAnswer({ kind: "count", value: count });
  }, [celebrating, count, onAnswer]);

  const primaryShape = spec.shapes[0] ?? "square";
  const hasHint = hintHighlight !== undefined;
  const motion = !reducedMotion && !calmMode;

  return (
    <div
      data-testid="shape-forge"
      data-mode={spec.mode}
      className="flex flex-col items-center gap-4 px-2 pb-2 text-[#2B2340]"
    >
      <BoardConfetti
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
      />

      {spec.promptHint && (
        <div className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A] px-4 py-1.5 text-center text-lg font-black">
          {spec.promptHint}
        </div>
      )}

      {isNumeric ? (
        <div className="flex flex-col items-center gap-4">
          <div
            className={`rounded-3xl border-[3px] p-4 ${hasHint ? "ring-4 ring-dashed ring-[#E69F00]" : ""} ${hasHint && motion ? "hint-ring-pulse" : ""}`}
            style={activitySurfaceStyle(spec)}
          >
            <ShapeSvg name={primaryShape} size={180} showDetails highlightParts />
            <div className="mt-1 text-center text-lg font-black">{prettyName(primaryShape)}</div>
          </div>

          <div className="flex items-center gap-3 text-sm font-bold">
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-full border border-[#2B2340] bg-[#E69F00]" aria-hidden="true" />
              Corner (vertex)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 border-r-2 border-t-2 border-[#0072B2]" aria-hidden="true" />
              Right angle
            </span>
          </div>

          <div
            data-testid="shape-count-display"
            aria-live="polite"
            className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A] px-6 py-2 text-4xl font-black tabular-nums"
          >
            {count} {spec.mode === "corners" ? "corners" : "sides"}
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {[0, 3, 4, 5, 6, 8, 12].map((n) => (
              <button
                key={n}
                type="button"
                data-testid={`shape-num-${n}`}
                aria-label={`Choose ${n}`}
                disabled={celebrating}
                onClick={() => setCount(n)}
                className="min-h-14 min-w-14 cursor-pointer rounded-2xl border-[3px] border-[#2B2340] px-4 text-xl font-black text-[#2B2340] shadow-[0_4px_0_#2B2340] transition-transform duration-100 active:translate-y-1"
                style={{ background: count === n ? "#FFF07A" : "#FFFFFF" }}
              >
                {n}
              </button>
            ))}
          </div>

          <DoneButton testId="shape-done" onClick={commitCount} disabled={celebrating} />
        </div>
      ) : spec.mode === "dimension" ? (
        <div className="flex flex-col items-center gap-4">
          <div className="rounded-3xl border-[3px] p-4" style={activitySurfaceStyle(spec)}>
            <ShapeSvg name={primaryShape} size={180} showDetails />
            <div className="mt-1 text-center text-xl font-black">{prettyName(primaryShape)}</div>
          </div>
          <div className="flex flex-wrap justify-center gap-4">
            <button
              type="button"
              data-testid="shape-choice-2D"
              aria-label="2D flat shape"
              disabled={celebrating}
              onClick={() => choose("2D")}
              className={CHOICE_BTN}
              style={{ background: "#E6F4FB" }}
            >
              <span className="text-2xl" aria-hidden="true">▭</span>
              <span>2D (Flat)</span>
            </button>
            <button
              type="button"
              data-testid="shape-choice-3D"
              aria-label="3D solid shape"
              disabled={celebrating}
              onClick={() => choose("3D")}
              className={CHOICE_BTN}
              style={{ background: "#FFF0D6" }}
            >
              <span className="text-2xl" aria-hidden="true">🧊</span>
              <span>3D (Solid)</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap justify-center gap-4">
          {spec.shapes.map((shape) => (
            <button
              key={shape}
              type="button"
              data-testid={`shape-choice-${shape}`}
              aria-label={prettyName(shape)}
              disabled={celebrating}
              onClick={() => choose(shape)}
              className={`${CHOICE_BTN} ${hasHint ? "ring-2 ring-dashed ring-[#E69F00]" : ""}`}
            >
              <ShapeSvg name={shape} size={104} showDetails />
              <span>{prettyName(shape)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
