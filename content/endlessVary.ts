/**
 * Fresh faces of a place's own items for endless play: the same numbers and the same answer, asked the
 * other way round where the board allows it (2 + 7 as 7 + 2, the seesaw's pans swapped, a number bond's
 * parts swapped, the bunches traded sides, three schools of fish in another order). Nothing here makes a
 * new number: the item stays inside its place's standards, and its answer key, hints and corrections
 * still hold (`content/endless.ts` re-checks every one with `validateContent`).
 */

import type { Activity, Expr } from "../core/types";

/** One face of an item: a short tag naming the change ("as" for the item as written) and the item. */
export interface ItemFace {
  tag: string;
  item: Activity;
}

/** The other pan of a seesaw. */
const OTHER = { left: "right", right: "left" } as const;

/** A sum written the other way round (`a + b` as `b + a`); a plain number or a difference is left alone. */
function commute(expr: Expr): Expr {
  return typeof expr === "number" || expr.op !== "+" ? expr : { left: expr.right, op: "+", right: expr.left };
}

/**
 * The faces of an item, the item itself first. Input: a served item. Returns one to three faces, each a
 * whole item with the template's id (the caller gives each its endless id). Pure.
 */
export function facesOf(item: Activity): ItemFace[] {
  const faces: ItemFace[] = [{ tag: "as", item }];
  switch (item.type) {
    case "fact_recall": {
      const [a, op, b] = item.fact;
      if (op === "+" && a !== b) faces.push({ tag: "turn", item: { ...item, fact: [b, op, a] } }); // the turnaround fact
      break;
    }
    case "compare_quantity":
      if (item.a !== item.b) faces.push({ tag: "trade", item: { ...item, a: item.b, b: item.a } }); // the bunches trade sides
      break;
    case "number_bond":
      if (item.parts[0] !== item.parts[1]) faces.push({ tag: "swap", item: { ...item, parts: [item.parts[1], item.parts[0]] } }); // the other part asked for
      break;
    case "add_three": {
      const [x, y, z] = item.addends;
      faces.push({ tag: "roll", item: { ...item, addends: [y, z, x] } }); // the schools in another order
      break;
    }
    case "balance_equation": {
      // The pans change places: the loaded pan, the box and the stones beside it go with their side.
      const missing = item.missing === "neither" ? "neither" : OTHER[item.missing];
      faces.push({ tag: "mirror", item: { ...item, left: item.right, right: item.left, missing } });
      // A pan with no box inside it may also be written the other way round (3 + 4 as 4 + 3).
      if (item.unknown === undefined) {
        const turned = { ...item, left: commute(item.left), right: commute(item.right) };
        if (JSON.stringify(turned) !== JSON.stringify(item)) faces.push({ tag: "turn", item: turned });
      }
      break;
    }
    default:
      break; // a board with one way to ask it: tiers move through its items and its pictures instead
  }
  return faces;
}
