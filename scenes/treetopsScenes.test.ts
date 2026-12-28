// Toucan Treetops' two scenes round-trip to the grader: the right pieces in the right nests (and the right
// counts) grade correct; each kind of slip grades wrong with the misconception it is.
import { describe, expect, it } from "vitest";
import type { Activity } from "../core/types";
import { CONTENT } from "../content/index";
import { gradeAnswer } from "../player/kernel";
import { moveEntityToSnap, tapEntity, type Scene } from "../interaction/scene";
import { buildPatternStripScene, patternLayout, pieceOfEntity } from "./patternStripScene";
import { buildSortBinsScene } from "./sortBinsScene";
import { expectedCounts } from "../core/treetops";

type Strip = Extract<Activity, { type: "pattern_strip" }>;
type Sort = Extract<Activity, { type: "sort_bins" }>;

const strips = CONTENT.filter((a): a is Strip => a.type === "pattern_strip");
const sorts = CONTENT.filter((a): a is Sort => a.type === "sort_bins");
const find = <T extends Activity>(id: string): T => {
  const item = CONTENT.find((a) => a.id === id);
  if (!item) throw new Error(`no item ${id}`);
  return item as T;
};

/** Fill the child's nests, in order, with these pieces (from the tray). */
function fillNests(scene: Scene, pieces: readonly string[]): void {
  pieces.forEach((piece, i) => {
    const free = [...scene.entities.values()].find((e) => e.draggable && e.occupies === null && pieceOfEntity(e) === piece);
    if (!free) throw new Error(`no ${piece} left in the tray`);
    moveEntityToSnap(scene, free.id, `slot-${i}`);
  });
}

describe("the pattern strip scene", () => {
  it("lets every item be built right, and grades it right, at every tier", () => {
    for (const item of strips) {
      for (const level of ["concrete", "pictorial", "abstract"] as const) {
        const scene = buildPatternStripScene(item, level);
        fillNests(scene, item.answer);
        expect(gradeAnswer(item, scene.deriveAnswer(scene)).correct, `${item.id} ${level}`).toBe(true);
      }
    }
  });

  it("names Palette's nests with their pieces, so a screen reader hears her pattern", () => {
    const item = find<Strip>("tt:copy:feather-berry");
    const scene = buildPatternStripScene(item, "concrete");
    expect(scene.snaps.filter((s) => s.id.startsWith("shown-")).map((s) => s.a11yLabel)).toEqual([
      "Palette's nest 1: feather",
      "Palette's nest 2: berry",
      "Palette's nest 3: feather",
      "Palette's nest 4: berry",
    ]);
    expect(buildPatternStripScene(item, "pictorial").snaps[0].a11yLabel).toBe("Palette's nest 1: feather"); // themed item at pictorial tier too
    expect(buildPatternStripScene(item, "abstract").snaps[1].a11yLabel).toBe("Palette's nest 2: letter B"); // the letter code
  });

  it("gives one more of each kind than the answer needs, so there is always a choice", () => {
    const item = find<Strip>("tt:extend:feather-feather-berry");
    const tray = [...buildPatternStripScene(item, "concrete").entities.values()].filter((e) => e.draggable).map(pieceOfEntity);
    expect(tray.filter((p) => p === "feather")).toHaveLength(3); // the answer needs two
    expect(tray.filter((p) => p === "berry")).toHaveLength(2); // and one
  });

  it("taps the pieces into the nests in reading order", () => {
    const item = find<Strip>("tt:extend:feather-berry");
    const scene = buildPatternStripScene(item, "concrete");
    for (const piece of item.answer) {
      const next = [...scene.entities.values()].find((e) => e.draggable && e.occupies === null && pieceOfEntity(e) === piece);
      if (next) tapEntity(scene, next.id);
    }
    expect(scene.deriveAnswer(scene)).toEqual({ kind: "sequence", value: item.answer });
  });

  it("grades each slip wrong with the misconception it is", () => {
    const extend = find<Strip>("tt:extend:feather-feather-berry"); // feather, feather, berry twice; next: feather, feather, berry
    const swapped = [...extend.answer].reverse();
    let scene = buildPatternStripScene(extend, "concrete");
    fillNests(scene, swapped);
    expect(gradeAnswer(extend, scene.deriveAnswer(scene))).toEqual({ correct: false, misconceptionTag: "pattern.out-of-order" });
    scene = buildPatternStripScene(extend, "concrete");
    fillNests(scene, extend.answer.slice(0, 2));
    expect(gradeAnswer(extend, scene.deriveAnswer(scene)).misconceptionTag).toBe("pattern.incomplete");
    scene = buildPatternStripScene(extend, "concrete");
    fillNests(scene, extend.answer.map(() => "feather"));
    expect(gradeAnswer(extend, scene.deriveAnswer(scene)).misconceptionTag).toBe("pattern.one-kind");
    const grow = find<Strip>("tt:grow:feather-berry:1-2"); // feather berry, feather berry berry: next is feather + 3 berries
    scene = buildPatternStripScene(grow, "concrete");
    fillNests(scene, ["feather", "berry", "berry"]); // the last group again: no growth
    expect(gradeAnswer(grow, scene.deriveAnswer(scene)).misconceptionTag).toBe("pattern.no-growth");
  });

  it("lays a growing pattern out as a staircase: one group per branch, each one nest longer", () => {
    const grow = find<Strip>("tt:grow:feather-berry:2-3");
    const layout = patternLayout(grow);
    expect(layout.branches.map((b) => Math.round((b.x1 - b.x0) / 68))).toEqual([3, 4, 5]); // 3, 4, then the child's 5
    expect(new Set(layout.slots.map((p) => p.y)).size).toBe(1); // the child's group is one branch
  });
});

describe("the sort bins scene", () => {
  /** Put every pile piece in the bin of its kind (a sort) or one in each nest (a match). */
  function sortAll(scene: Scene, item: Sort): void {
    const pile = [...scene.entities.values()].filter((e) => e.draggable);
    if (item.mode === "match") {
      item.bins.forEach((kind, i) => moveEntityToSnap(scene, pile[i].id, `bin-${i}-${kind}`));
      return;
    }
    for (const e of pile) {
      const i = item.bins.indexOf(pieceOfEntity(e) ?? "mango");
      moveEntityToSnap(scene, e.id, `bin-${i}-${item.bins[i]}`);
    }
  }

  it("grades every item right when sorted and counted, at both tiers", () => {
    for (const item of sorts) {
      for (const level of ["concrete", "pictorial"] as const) {
        const want = expectedCounts(item);
        const scene = buildSortBinsScene(item, level, () => want);
        sortAll(scene, item);
        expect(gradeAnswer(item, scene.deriveAnswer(scene)).correct, `${item.id} ${level}`).toBe(true);
      }
    }
  });

  it("grades a miscount, a wrong basket and a piece left out wrong, each with its own misconception", () => {
    const item = find<Sort>("tt:sort:mango2-berry3");
    let counts: (number | null)[] = [2, 4];
    let scene = buildSortBinsScene(item, "concrete", () => counts);
    sortAll(scene, item);
    expect(gradeAnswer(item, scene.deriveAnswer(scene)).misconceptionTag).toBe("sort.miscounted");
    counts = [2, null]; // a count not given yet
    expect(gradeAnswer(item, scene.deriveAnswer(scene)).misconceptionTag).toBe("sort.miscounted");
    counts = [2, 3];
    scene = buildSortBinsScene(item, "concrete", () => counts);
    for (const e of [...scene.entities.values()]) moveEntityToSnap(scene, e.id, "bin-0-mango"); // everything in the mango basket
    expect(gradeAnswer(item, scene.deriveAnswer(scene)).misconceptionTag).toBe("sort.wrong-bin");
    scene = buildSortBinsScene(item, "concrete", () => counts);
    expect(gradeAnswer(item, scene.deriveAnswer(scene)).misconceptionTag).toBe("sort.left-out"); // nothing moved
  });

  it("feeds each chick one berry: a nest holds one, and a hungry chick is a piece left out", () => {
    const item = find<Sort>("tt:match:berry:4+1");
    const scene = buildSortBinsScene(item, "concrete", () => [4]);
    expect(scene.snaps.map((s) => s.capacity)).toEqual([1, 1, 1, 1]);
    expect(scene.snaps.map((s) => s.a11yLabel)).toEqual(["chick 1", "chick 2", "chick 3", "chick 4"]);
    const pile = [...scene.entities.values()];
    for (let i = 0; i < 3; i++) tapEntity(scene, pile[i].id); // three chicks fed by tapping
    expect(gradeAnswer(item, scene.deriveAnswer(scene)).misconceptionTag).toBe("sort.left-out");
    tapEntity(scene, pile[3].id);
    expect(gradeAnswer(item, scene.deriveAnswer(scene)).correct).toBe(true); // one berry is left over, as it should be
  });

  it("names each basket by its kind, in the tier's words", () => {
    const item = find<Sort>("tt:sort:mango1-berry2-flower3");
    expect(buildSortBinsScene(item, "concrete").snaps.map((s) => s.a11yLabel)).toEqual(["mangoes basket", "berries basket", "flowers basket"]);
    expect(buildSortBinsScene(item, "pictorial").snaps.map((s) => s.a11yLabel)).toEqual(["mangoes basket", "berries basket", "flowers basket"]);
  });
});
