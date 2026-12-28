/**
 * Pure, deterministic phone-screen layout helpers for painted habitat maps.
 * Keeps every animal's feet pinned to its painted stage while scaling tight guides
 * and nudging compact topic labels so nothing overlaps, blocks taps, or clips off-screen.
 */

export interface StationAnchor {
  id: string;
  /** Animal feet X coordinate in stage-container CSS px. */
  x: number;
  /** Animal feet Y coordinate in stage-container CSS px. */
  y: number;
  /** Rendered guide square side length in CSS px. */
  guideSize: number;
  /** Estimated rendered label width in CSS px. */
  labelW: number;
  /** Estimated rendered label height in CSS px. */
  labelH: number;
}

export interface ResolvedLabel {
  id: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface LabelOffset {
  /** Horizontal offset from the station button's top-left corner `(x - max(guideSize, 56)/2, y - max(guideSize, 56))`. */
  dx: number;
  /** Vertical offset from the station button's top-left corner `(x - max(guideSize, 56)/2, y - max(guideSize, 56))`. */
  dy: number;
  /** Maximum width applied to the label box. */
  maxWidth: number;
}

interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const GAP = 4;
const OVERLAP_WEIGHT = 1000;

function overlapArea(a: Box, b: Box): number {
  const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return ox > 0 && oy > 0 ? ox * oy : 0;
}

function clamp(value: number, lo: number, hi: number): number {
  if (hi < lo) return lo;
  return Math.max(lo, Math.min(hi, value));
}

function bodyBox(s: StationAnchor): Box {
  const halfW = s.guideSize * 0.48;
  return { left: s.x - halfW, top: s.y - s.guideSize, right: s.x + halfW, bottom: s.y };
}

function toBox(left: number, top: number, w: number, h: number): Box {
  return { left, top, right: left + w, bottom: top + h };
}

/**
 * Scales a guide height to stay proportional and never collide with a neighboring station on tight phone maps.
 */
export function fitPhoneGuideSize(
  stations: readonly { x: number; y: number }[],
  desired: number,
  minPx = 32,
  maxPx = 60,
): number {
  let clamped = Math.max(minPx, Math.min(maxPx, Math.round(desired)));
  if (stations.length < 2) return clamped;

  let minDist = Number.POSITIVE_INFINITY;
  for (let i = 0; i < stations.length; i++) {
    for (let j = i + 1; j < stations.length; j++) {
      const dist = Math.hypot(stations[i].x - stations[j].x, stations[i].y - stations[j].y);
      if (dist < minDist) minDist = dist;
    }
  }
  if (minDist < clamped * 1.15) {
    clamped = Math.max(minPx, Math.floor(minDist * 0.72));
  }
  return clamped;
}

function candidatesFor(s: StationAnchor, stageW: number, stageH: number, margin: number): { left: number; top: number; penalty: number }[] {
  const maxLeft = Math.max(margin, stageW - margin - s.labelW);
  const maxTop = Math.max(margin, stageH - margin - s.labelH);
  const aboveY = s.y - s.guideSize - GAP - s.labelH;
  const belowY = s.y + GAP;
  const centerX = s.x - s.labelW / 2;
  const halfW = s.guideSize * 0.5;
  const xShifts = [0, -0.45 * s.labelW, 0.45 * s.labelW, -0.9 * s.labelW, 0.9 * s.labelW];

  const list: { left: number; top: number; penalty: number }[] = [];
  const push = (rawL: number, rawT: number, kindPenalty: number) => {
    const left = clamp(rawL, margin, maxLeft);
    const top = clamp(rawT, margin, maxTop);
    const dist = Math.hypot(left - centerX, top - aboveY);
    list.push({ left, top, penalty: kindPenalty + dist * 0.1 });
  };

  // Preferred: directly above the animal's head, then gentle horizontal nudges.
  for (const dx of xShifts) push(centerX + dx, aboveY, 0);
  push(s.x - halfW, aboveY, 2);
  push(s.x + halfW - s.labelW, aboveY, 2);

  // Side placements beside the animal body.
  const leftX = s.x - halfW - GAP - s.labelW;
  const rightX = s.x + halfW + GAP;
  const sideYs = [s.y - s.guideSize, s.y - s.guideSize / 2 - s.labelH / 2, s.y - s.labelH];
  for (const sy of sideYs) {
    push(leftX, sy, 6);
    push(rightX, sy, 6);
  }

  // Below the animal's feet.
  for (const dx of xShifts) push(centerX + dx, belowY, 8);
  push(s.x - halfW, belowY, 10);
  push(s.x + halfW - s.labelW, belowY, 10);

  return list;
}

function fineGridCandidates(s: StationAnchor, stageW: number, stageH: number, margin: number): { left: number; top: number; penalty: number }[] {
  const maxLeft = Math.max(margin, stageW - margin - s.labelW);
  const maxTop = Math.max(margin, stageH - margin - s.labelH);
  const centerX = s.x - s.labelW / 2;
  const aboveY = s.y - s.guideSize - GAP - s.labelH;
  const stepX = Math.max(16, Math.round((maxLeft - margin) / 8));
  const stepY = Math.max(14, Math.round((maxTop - margin) / 8));
  const out: { left: number; top: number; penalty: number }[] = [];
  for (let top = margin; top <= maxTop; top += stepY) {
    for (let left = margin; left <= maxLeft; left += stepX) {
      out.push({ left, top, penalty: 20 + Math.hypot(left - centerX, top - aboveY) * 0.15 });
    }
  }
  out.push({ left: maxLeft, top: maxTop, penalty: 20 + Math.hypot(maxLeft - centerX, maxTop - aboveY) * 0.15 });
  return out;
}

function pickBest(
  s: StationAnchor,
  bodies: readonly Box[],
  otherLabels: readonly Box[],
  stageW: number,
  stageH: number,
  margin: number,
): ResolvedLabel {
  const score = (c: { left: number; top: number; penalty: number }) => {
    const box = toBox(c.left, c.top, s.labelW, s.labelH);
    let overlap = 0;
    for (const b of bodies) overlap += overlapArea(box, b);
    for (const l of otherLabels) overlap += overlapArea(box, l);
    return overlap * OVERLAP_WEIGHT + c.penalty;
  };

  let best = candidatesFor(s, stageW, stageH, margin)[0];
  let bestScore = Number.POSITIVE_INFINITY;
  for (const c of candidatesFor(s, stageW, stageH, margin)) {
    const sc = score(c);
    if (sc < bestScore) {
      bestScore = sc;
      best = c;
    }
  }
  if (bestScore >= OVERLAP_WEIGHT) {
    for (const c of fineGridCandidates(s, stageW, stageH, margin)) {
      const sc = score(c);
      if (sc < bestScore) {
        bestScore = sc;
        best = c;
      }
    }
  }
  return {
    id: s.id,
    left: Math.round(best.left),
    top: Math.round(best.top),
    width: s.labelW,
    height: s.labelH,
  };
}

/**
 * Computes viewport-clamped, pairwise de-overlapped label rectangles for all stations on a stage.
 * Uses deterministic ordering (top-to-bottom, left-to-right) plus a second relaxation pass.
 */
export function resolveStationLabels(
  stations: readonly StationAnchor[],
  stageW: number,
  stageH: number,
  margin = 4,
): Record<string, ResolvedLabel> {
  if (stations.length === 0) return {};
  const ordered = [...stations].sort((a, b) => a.y - b.y || a.x - b.x || a.id.localeCompare(b.id));
  const bodies = ordered.map(bodyBox);
  const placed = new Map<string, ResolvedLabel>();

  // Pass 1: greedy deterministic placement.
  for (const s of ordered) {
    const otherBoxes = [...placed.values()].map((l) => toBox(l.left, l.top, l.width, l.height));
    placed.set(s.id, pickBest(s, bodies, otherBoxes, stageW, stageH, margin));
  }

  // Pass 2: relaxation pass against all other placed labels to fix ordering artifacts.
  for (const s of ordered) {
    const otherBoxes = [...placed.values()]
      .filter((l) => l.id !== s.id)
      .map((l) => toBox(l.left, l.top, l.width, l.height));
    placed.set(s.id, pickBest(s, bodies, otherBoxes, stageW, stageH, margin));
  }

  return Object.fromEntries(placed);
}

/**
 * Converts a stage-space resolved label rect into offsets relative to a station button's top-left corner.
 * Accounts for the global `min-width/min-height: 56px` touch-target floor on buttons when `guideSize < 56`.
 */
export function toLabelOffset(anchor: StationAnchor, label: ResolvedLabel, minButtonSize = 56): LabelOffset {
  const boxSide = Math.max(anchor.guideSize, minButtonSize);
  const buttonLeft = anchor.x - boxSide / 2;
  const buttonTop = anchor.y - boxSide;
  return {
    dx: Math.round(label.left - buttonLeft),
    dy: Math.round(label.top - buttonTop),
    maxWidth: label.width,
  };
}
