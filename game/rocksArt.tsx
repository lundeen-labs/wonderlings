/**
 * Jaguar Rocks' quick looks, drawn in the jungle style (ink outlines, palette fills). Sage shows things in
 * groups, openly and for as long as the child likes (never flashed, never hidden):
 *
 *   dice       jaguar spots (rosettes) on Sage's flat rock die, in die patterns
 *   scatter    paw prints on the sunny rock, in small clusters
 *   ten_frame  fireflies resting in a frame of twigs, five on top and the rest below
 *   fingers    one or two hands, fingers up
 *   domino     berries on two leaves, each leaf a die pattern
 *
 * The pictorial tier draws the same positions as plain dots (and the ten-frame and die as plain outlines),
 * CPA's plain marks. The hint rings each group, to teach "see the groups" ("3 and 2").
 *
 * Pure layout (`lookLayout`) plus the drawing; the picture is labelled by its renderer.
 */

import type { Activity } from "../core/types";
import { SpriteOr } from "./areaSprites";
import { PALETTE } from "./palette";

const INK = PALETTE.ink;
export const LOOK_W = 360;
export const LOOK_H = 220;

type Look = Extract<Activity, { type: "quick_look" }>;

/** One thing in the picture: where it is and which group the eye sees it in. */
export interface LookThing {
  x: number;
  y: number;
  group: number;
}

type P = [number, number];

/** Die-face spots in a square of half-size `d` around (cx, cy), the patterns every child knows. */
function diePattern(n: number, cx: number, cy: number, d: number): P[] {
  const TL: P = [cx - d, cy - d];
  const TR: P = [cx + d, cy - d];
  const ML: P = [cx - d, cy];
  const C: P = [cx, cy];
  const MR: P = [cx + d, cy];
  const BL: P = [cx - d, cy + d];
  const BR: P = [cx + d, cy + d];
  switch (n) {
    case 1:
      return [C];
    case 2:
      return [TL, BR];
    case 3:
      return [TL, C, BR];
    case 4:
      return [TL, TR, BL, BR];
    case 5:
      return [TL, TR, BL, BR, C];
    default:
      return [TL, ML, BL, TR, MR, BR];
  }
}

/** A small cluster's shape: one, a pair, a triangle, a square. */
function cluster(n: number, cx: number, cy: number, s: number): P[] {
  const h = s / 2;
  if (n === 1) return [[cx, cy]];
  if (n === 2) return [[cx - h, cy], [cx + h, cy]];
  if (n === 3) return [[cx, cy - h], [cx - h, cy + h], [cx + h, cy + h]];
  return [[cx - h, cy - h], [cx + h, cy - h], [cx - h, cy + h], [cx + h, cy + h]];
}

/** Each hand's centre: one hand in the middle, or two side by side. */
export function handCentres(count: number): P[] {
  return count <= 5 ? [[180, 112]] : [[102, 112], [258, 112]];
}

/** Finger x offsets from the palm centre (index to little finger), and the thumb. */
const FINGER_DX = [-27, -9, 9, 27];
const FINGER_UP = 58;

/** The fingertips of the raised fingers of one hand: index, middle, ring, little, then the thumb. */
function raisedTips(up: number, cx: number, cy: number, thumbSide: 1 | -1): P[] {
  const tips: P[] = [];
  for (let i = 0; i < Math.min(4, up); i++) tips.push([cx + FINGER_DX[i] * -thumbSide, cy - 20 - FINGER_UP]);
  if (up >= 5) tips.push([cx + thumbSide * 52, cy - 22]);
  return tips;
}

/** Where every thing in a quick look sits, with its group: the same for both tiers. */
export function lookLayout(look: Look): LookThing[] {
  const out: LookThing[] = [];
  const push = (points: P[], group: number) => {
    for (const [x, y] of points) out.push({ x, y, group });
  };
  switch (look.arrangement) {
    case "dice": {
      const spots = diePattern(look.count, 180, 110, 58);
      // The groups the eye sees on a die: two pairs (4), the corners and the middle (5), two columns (6).
      let start = 0;
      look.groups.forEach((g, i) => {
        push(spots.slice(start, start + g), i);
        start += g;
      });
      break;
    }
    case "scatter": {
      const centres: P[] = look.groups.length === 1 ? [[180, 110]] : [[112, 96], [252, 126]];
      look.groups.forEach((g, i) => push(cluster(g, centres[i][0], centres[i][1], 60), i));
      break;
    }
    case "ten_frame": {
      for (let k = 0; k < look.count; k++) push([[60 + (k % 5) * 60, 80 + Math.floor(k / 5) * 60]], k < 5 ? 0 : 1);
      break;
    }
    case "fingers": {
      const hands = handCentres(look.count);
      push(raisedTips(Math.min(5, look.count), hands[0][0], hands[0][1], 1), 0);
      if (look.count > 5) push(raisedTips(look.count - 5, hands[1][0], hands[1][1], -1), 1);
      break;
    }
    case "domino": {
      push(diePattern(look.groups[0], 100, 110, 44), 0);
      push(diePattern(look.groups[1], 260, 110, 44), 1);
      break;
    }
    default: {
      const _exhaustive: never = look.arrangement;
      return _exhaustive;
    }
  }
  return out;
}

/** A jaguar rosette: a golden centre ringed by dark spots, Sage's own pattern. */
function Rosette({ x, y }: { x: number; y: number }) {
  return (
    <SpriteOr id="rosette" x={x - 26} y={y - 26} w={52} h={52}>
      <g>
        <circle cx={x} cy={y} r={15} fill={PALETTE.golden} stroke={INK} strokeWidth={3} />
        {[0, 72, 144, 216, 288].map((a) => {
          const rad = ((a - 90) * Math.PI) / 180;
          const [ex, ey] = [x + Math.cos(rad) * 20, y + Math.sin(rad) * 20];
          return <ellipse key={a} cx={ex} cy={ey} rx={8} ry={5.5} fill="#3B2A1E" stroke={INK} strokeWidth={1} transform={`rotate(${a} ${ex} ${ey})`} />;
        })}
      </g>
    </SpriteOr>
  );
}

/** A paw print: one wide pad and four toes. */
function PawPrint({ x, y }: { x: number; y: number }) {
  return (
    <SpriteOr id="paw-print" x={x - 23} y={y - 23} w={46} h={46}>
      <g fill={PALETTE.bark} stroke={INK} strokeWidth={2}>
        <path d={`M ${x - 13} ${y + 14} C ${x - 18} ${y + 2}, ${x - 8} ${y - 4}, ${x} ${y - 4} C ${x + 8} ${y - 4}, ${x + 18} ${y + 2}, ${x + 13} ${y + 14} C ${x + 8} ${y + 20}, ${x - 8} ${y + 20}, ${x - 13} ${y + 14} Z`} />
        <ellipse cx={x - 16} cy={y - 10} rx={5} ry={6.5} />
        <ellipse cx={x - 6} cy={y - 18} rx={5} ry={6.5} />
        <ellipse cx={x + 6} cy={y - 18} rx={5} ry={6.5} />
        <ellipse cx={x + 16} cy={y - 10} rx={5} ry={6.5} />
      </g>
    </SpriteOr>
  );
}

/** A firefly resting in a frame space: a dark body, clear wings, a glowing tail. */
function Firefly({ x, y }: { x: number; y: number }) {
  return (
    <SpriteOr id="firefly" x={x - 26} y={y - 26} w={52} h={52}>
      <g>
        <circle cx={x} cy={y + 7} r={24} fill={PALETTE.lemon} opacity={0.3} />
        <circle cx={x} cy={y + 9} r={16} fill={PALETTE.lemon} opacity={0.55} />
        <ellipse cx={x - 11} cy={y - 10} rx={11} ry={7} fill="#FFFFFF" fillOpacity={0.9} stroke={INK} strokeWidth={1.5} transform={`rotate(-25 ${x - 11} ${y - 10})`} />
        <ellipse cx={x + 11} cy={y - 10} rx={11} ry={7} fill="#FFFFFF" fillOpacity={0.9} stroke={INK} strokeWidth={1.5} transform={`rotate(25 ${x + 11} ${y - 10})`} />
        <ellipse cx={x} cy={y - 3} rx={7} ry={11} fill={INK} />
        <circle cx={x} cy={y + 11} r={10} fill={PALETTE.lemon} stroke={INK} strokeWidth={2.5} />
      </g>
    </SpriteOr>
  );
}

/** A berry: round fruit with a leaf cap and a gleam. */
function Berry({ x, y }: { x: number; y: number }) {
  return (
    <SpriteOr id="berry" x={x - 21} y={y - 21} w={42} h={42}>
      <g>
        <circle cx={x} cy={y + 2} r={17} fill={PALETTE.purple} stroke={INK} strokeWidth={2.5} />
        <path d={`M ${x - 7} ${y - 14} l 7 5 l 7 -5`} fill="none" stroke={PALETTE.canopy} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={x - 6} cy={y - 3} r={4.5} fill="#FFFFFF" opacity={0.7} />
      </g>
    </SpriteOr>
  );
}

/** One open hand with `up` fingers raised (index first, the thumb at five); the rest folded down. */
function Hand({ cx, cy, up, thumbSide }: { cx: number; cy: number; up: number; thumbSide: 1 | -1 }) {
  const skin = PALETTE.peach;
  return (
    <SpriteOr id="hand" x={cx - 60} y={cy - 90} w={120} h={170}>
      <g stroke={INK} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round">
        {FINGER_DX.map((dx, i) => {
          const x = cx + dx * -thumbSide;
          const raised = i < up;
          const top = raised ? cy - 20 - FINGER_UP - 8 : cy - 30;
          return <rect key={dx} x={x - 8} y={top} width={16} height={cy - top + 6} rx={8} fill={skin} />;
        })}
        <path
          d={up >= 5 ? `M ${cx + thumbSide * 26} ${cy + 18} L ${cx + thumbSide * 58} ${cy - 26}` : `M ${cx + thumbSide * 26} ${cy + 16} L ${cx + thumbSide * 34} ${cy + 2}`}
          stroke={INK}
          strokeWidth={19}
        />
        <path
          d={up >= 5 ? `M ${cx + thumbSide * 26} ${cy + 18} L ${cx + thumbSide * 58} ${cy - 26}` : `M ${cx + thumbSide * 26} ${cy + 16} L ${cx + thumbSide * 34} ${cy + 2}`}
          stroke={skin}
          strokeWidth={13}
        />
        <rect x={cx - 38} y={cy - 22} width={76} height={74} rx={26} fill={skin} />
        {/* the folded fingers' knuckles across the palm */}
        {FINGER_DX.map((dx, i) => (i < up ? null : <path key={dx} d={`M ${cx + dx * -thumbSide - 7} ${cy - 16} q 7 8 14 0`} fill="none" strokeWidth={2} />))}
        <rect x={cx - 26} y={cy + 50} width={52} height={26} rx={8} fill={skin} />
      </g>
    </SpriteOr>
  );
}

/** What the picture stands on: Sage's sunny rock, a twig frame at dusk, or two leaves. */
function Backdrop({ look }: { look: Look }) {
  switch (look.arrangement) {
    case "dice":
      return (
        <SpriteOr id="rock-die" x={75} y={5} w={210} h={210}>
          <g strokeLinejoin="round">
            <rect x={75} y={9} width={210} height={210} rx={34} fill={INK} opacity={0.18} />
            <rect x={75} y={5} width={210} height={206} rx={34} fill="#E3D3B4" stroke={INK} strokeWidth={4} />
            <path d="M 98 30 q 30 -10 60 -6 M 250 190 q 14 -8 18 -22" fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
            <path d="M 262 196 q 10 -6 14 -16" fill="none" stroke="#8A6A3E" strokeWidth={2} opacity={0.5} />
          </g>
        </SpriteOr>
      );
    case "scatter":
      return (
        <g strokeLinejoin="round">
          <path d="M 20 60 C 30 14, 140 4, 220 12 C 320 20, 350 70, 344 130 C 338 196, 250 214, 160 210 C 60 206, 10 170, 20 60 Z" fill="#E8D8B8" stroke={INK} strokeWidth={4} />
          <path d="M 50 50 q 40 -26 100 -28" fill="none" stroke="#FFFFFF" strokeWidth={5} strokeLinecap="round" opacity={0.6} />
        </g>
      );
    case "ten_frame":
      return (
        <SpriteOr id="firefly-frame" x={25} y={44} w={310} h={132}>
          <g strokeLinejoin="round">
            <rect x={22} y={40} width={316} height={140} rx={18} fill="#2E4A3E" stroke={INK} strokeWidth={4} />
            <g stroke={PALETTE.bark} strokeWidth={5} strokeLinecap="round">
              <line x1={30} y1={110} x2={330} y2={110} />
              {[90, 150, 210, 270].map((x) => (
                <line key={x} x1={x} y1={48} x2={x} y2={172} />
              ))}
            </g>
          </g>
        </SpriteOr>
      );
    case "fingers":
      return <rect x={10} y={8} width={340} height={204} rx={30} fill={PALETTE.mint} stroke={INK} strokeWidth={3} opacity={0.7} />;
    case "domino":
      return (
        <g>
          {[100, 260].map((x) => (
            <SpriteOr key={x} id="berry-leaf" x={x - 75} y={20} w={150} h={180}>
              <g strokeLinejoin="round">
                <path d={`M ${x} 18 C ${x + 104} 46, ${x + 104} 174, ${x} 206 C ${x - 104} 174, ${x - 104} 46, ${x} 18 Z`} fill={PALETTE.canopy} stroke={INK} strokeWidth={4} />
                <path d={`M ${x} 26 L ${x} 196`} stroke={PALETTE.mint} strokeWidth={3} opacity={0.6} />
              </g>
            </SpriteOr>
          ))}
        </g>
      );
    default: {
      const _exhaustive: never = look.arrangement;
      return _exhaustive;
    }
  }
}

/** One hint ring: thick orange with a dashed ink ring inside (a pattern, never colour alone). */
function Ring({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={Math.min(22, w / 2)} fill="none" stroke={PALETTE.orange} strokeWidth={6} />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} rx={Math.min(18, w / 2 - 5)} fill="none" stroke={INK} strokeWidth={2} strokeDasharray="6 5" />
    </>
  );
}

/**
 * A ring round each group the eye should see (the hint). A group whose box would also hold another group's
 * things (the corners of a 5 round its middle) is ringed thing by thing instead. With several groups each
 * ring carries its group's size on a little tag ("4" and "1"), the parts the hint names.
 */
function GroupRings({ things, pulse }: { things: LookThing[]; pulse: boolean }) {
  const groups = [...new Set(things.map((t) => t.group))];
  const pad = 30;
  return (
    <g data-testid="look-group-rings">
      {groups.map((g) => {
        const own = things.filter((t) => t.group === g);
        const x0 = Math.min(...own.map((t) => t.x)) - pad;
        const y0 = Math.min(...own.map((t) => t.y)) - pad;
        const x1 = Math.max(...own.map((t) => t.x)) + pad;
        const y1 = Math.max(...own.map((t) => t.y)) + pad;
        const holdsOthers = things.some((t) => t.group !== g && t.x > x0 && t.x < x1 && t.y > y0 && t.y < y1);
        const tag = groups.length > 1 ? { x: x0 + 6, y: y0 + 6 } : null;
        return (
          <g key={g} data-testid="look-group-ring" data-size={own.length} className={pulse ? "hint-ring-pulse" : undefined}>
            {holdsOthers ? own.map((t, i) => <Ring key={i} x={t.x - pad} y={t.y - pad} w={pad * 2} h={pad * 2} />) : <Ring x={x0} y={y0} w={x1 - x0} h={y1 - y0} />}
            {tag && (
              <g data-testid="look-group-size">
                <circle cx={tag.x} cy={tag.y} r={15} fill="#FFFFFF" stroke={INK} strokeWidth={3} />
                <text x={tag.x} y={tag.y + 1} textAnchor="middle" dominantBaseline="middle" fontSize={20} fontWeight={900} fill={INK}>
                  {own.length}
                </text>
              </g>
            )}
          </g>
        );
      })}
    </g>
  );
}

/**
 * The quick-look picture's drawing (no label of its own). Inputs: the activity, whether it is pictorial,
 * whether the hint rings the groups, and whether the rings may pulse.
 */
export function LookPicture({ look, rings, pulse }: { look: Look; pictorial: boolean; rings: boolean; pulse: boolean }) {
  const things = lookLayout(look);
  const hands = handCentres(look.count);
  return (
    <g data-arrangement={look.arrangement}>
      <Backdrop look={look} />
      {look.arrangement === "fingers" && (
        <>
          <Hand cx={hands[0][0]} cy={hands[0][1]} up={Math.min(5, look.count)} thumbSide={1} />
          {look.count > 5 && <Hand cx={hands[1][0]} cy={hands[1][1]} up={look.count - 5} thumbSide={-1} />}
        </>
      )}
      <g data-testid="look-things" data-count={things.length}>
        {things.map((t, i) => {
          switch (look.arrangement) {
            case "dice":
              return <Rosette key={i} x={t.x} y={t.y} />;
            case "scatter":
              return <PawPrint key={i} x={t.x} y={t.y} />;
            case "ten_frame":
              return <Firefly key={i} x={t.x} y={t.y} />;
            case "domino":
              return <Berry key={i} x={t.x} y={t.y} />;
            default:
              return null; // a raised finger is drawn by its hand
          }
        })}
      </g>
      {rings && <GroupRings things={things} pulse={pulse} />}
    </g>
  );
}
