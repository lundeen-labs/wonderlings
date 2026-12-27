/**
 * The outcome tables of the physical-science kinds (expansion plan §6, Wave C), as pure functions:
 * the same setup always gives the same outcome, frame for frame, with no physics engine and no clock.
 *
 *   S1 Roll and Push (K-PS2-1)        push strength and direction → how far the cart rolls and which way
 *   S3 Sun, Shade and Warm (K-PS3-1/2) a canopy's place → which picnic cells are shaded, and warmer or cooler
 *   S5 Dark Cave Torch (1-PS4-2)      where the torch points → which objects can be seen
 *
 * NGSS assessment boundaries are built in: strengths are small, medium and big (no newtons), temperature
 * is only warmer or cooler (no degrees), and a comparison changes exactly one variable.
 */

// ---- S1 Roll and Push ----

/** How hard Bruno pushes: three steps, never a number of newtons. */
export type Strength = "small" | "medium" | "big";
/** Which way the push goes. */
export type Direction = "left" | "right";
/** One push: its strength and direction. */
export interface Push {
  strength: Strength; // how hard the push is
  direction: Direction; // which way the push goes
}

/** How many path stones the cart rolls for each strength: a bigger push, a longer roll (K-PS2-1). */
export const ROLL_STONES: Readonly<Record<Strength, number>> = { small: 2, medium: 4, big: 6 }; // stones rolled

/** Where the cart stops, counted in stones from the start: negative is left of it, positive right. */
export function rollOutcome(push: Push): number {
  const stones = ROLL_STONES[push.strength]; // how far
  return push.direction === "right" ? stones : -stones; // which way
}

/**
 * Whether two pushes differ in exactly one variable (strength or direction, never both), the fair-test
 * rule K-PS2-1 asks for. Returns the variable changed, or null when none or both changed.
 */
export function oneVariableChanged(a: Push, b: Push): "strength" | "direction" | null {
  const strength = a.strength !== b.strength; // did the strength change?
  const direction = a.direction !== b.direction; // did the direction change?
  if (strength === direction) return null; // none changed, or both did: not a fair comparison
  return strength ? "strength" : "direction"; // the one variable that changed
}

/** Which of two pushes rolls the cart farther from the start, or "same" when they are equal. */
export function fartherPush(a: Push, b: Push): "a" | "b" | "same" {
  const da = Math.abs(rollOutcome(a)); // distance of the first, either way
  const db = Math.abs(rollOutcome(b)); // distance of the second
  return da === db ? "same" : da > db ? "a" : "b"; // the longer roll
}

// ---- S3 Sun, Shade and Warm ----

/** The picnic ground is a row of cells, 0 at the left; the sun shines from one side, low in the sky. */
export const GROUND_CELLS = 8; // eight cells across

/**
 * The cells a canopy shades. The canopy covers `width` cells starting at `at`; with a low sun on one side
 * its shadow falls one cell farther away from the sun. Cells off the ground are dropped. Returns the shaded
 * cell indexes, sorted.
 */
export function shadedCells(at: number, width: number, sunFrom: "left" | "right"): number[] {
  const shift = sunFrom === "left" ? 1 : -1; // the shadow lies away from the sun
  const cells: number[] = []; // the shaded cells
  for (let i = 0; i < width; i++) { // each cell under the canopy
    const cell = at + i + shift; // where its shadow falls
    if (cell >= 0 && cell < GROUND_CELLS) cells.push(cell); // keep it when it is on the ground
  }
  return cells.sort((x, y) => x - y); // left to right
}

/** Whether a cell is warmer (in the sun) or cooler (in shade): the only two words, never degrees (K-PS3-1). */
export function cellWarmth(cell: number, shaded: readonly number[]): "warmer" | "cooler" {
  return shaded.includes(cell) ? "cooler" : "warmer"; // shade is cooler, sun is warmer
}

/** True when every picnic cell is in the shade: the item's goal (K-PS3-2, a structure that reduces warming). */
export function picnicShaded(picnic: readonly number[], shaded: readonly number[]): boolean {
  return picnic.every((c) => shaded.includes(c)); // no picnic cell left in the sun
}

// ---- S5 Dark Cave Torch ----

/** An object in the dark cave: where it sits (degrees around the child, 0 straight ahead) and whether it glows. */
export interface CaveObject {
  id: string; // the object's name
  angle: number; // degrees, -90 (far left) to 90 (far right)
  glows: boolean; // a glow-worm or a firefly makes its own light
}

/** Half the torch beam's width, in degrees: the beam lights everything within this of where it points. */
export const BEAM_HALF_WIDTH = 20; // a 40-degree cone

/**
 * The objects the child can see (1-PS4-2: objects can be seen only when illuminated, or when they give
 * off their own light): every object inside the torch's beam, and every object that glows. Input: the
 * cave's objects and the torch's angle (null when it is off). Returns the visible ids, in the cave's order.
 */
export function visibleObjects(objects: readonly CaveObject[], torchAngle: number | null): string[] {
  return objects // start from every cave object
    .filter((o) => o.glows || (torchAngle !== null && Math.abs(o.angle - torchAngle) <= BEAM_HALF_WIDTH)) // lit or glowing
    .map((o) => o.id); // their ids
}
