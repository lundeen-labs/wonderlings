/**
 * A physics pose (`physics/world.ts` `Pose`) as CSS: the outer element's lift and shadow, and the
 * art's own wiggle, squash and stretch. At rest every value is exactly the static layout's, so a
 * piece drawn still is drawn where the scene counts it. `usePhysics` writes these every frame;
 * `Stage` writes them on render. Split out of `usePhysics.ts`.
 */

import type { Pose } from "./physics/world";

/** Extra lift scale and shadow at full lift. */
const LIFT_SCALE = 0.14;

/** The outer (button) transform and shadow for a pose. At rest it is exactly the static layout's. */
export function pieceTransform(pose: Pose, box: { w: number; h: number }, origin: { x: number; y: number }): string {
  const left = pose.x - origin.x - box.w / 2;
  const top = pose.y - origin.y - box.h / 2;
  return `translate(${left}px, ${top}px) scale(${1 + LIFT_SCALE * pose.lift})`;
}

export function pieceShadow(pose: Pose): string {
  const l = pose.lift;
  if (l === 0) return "drop-shadow(0 2px 2px rgba(0,0,0,.18))";
  return `drop-shadow(0 ${(2 + 8 * l).toFixed(2)}px ${(2 + 6 * l).toFixed(2)}px rgba(0,0,0,${(0.18 + 0.1 * l).toFixed(3)}))`;
}

/** The art's own transform: wiggle angle, landing squash, drag stretch. `none` at rest. */
export function artTransform(pose: Pose): string {
  const still = pose.angle === 0 && pose.scaleX === 1 && pose.scaleY === 1 && pose.stretch === 0;
  if (still) return "none";
  const s = 1 + pose.stretch;
  return (
    `rotate(${pose.angle.toFixed(3)}deg) scale(${pose.scaleX.toFixed(4)}, ${pose.scaleY.toFixed(4)}) ` +
    `rotate(${pose.stretchDir.toFixed(2)}deg) scale(${s.toFixed(4)}, ${(1 / s).toFixed(4)}) rotate(${(-pose.stretchDir).toFixed(2)}deg)`
  );
}
