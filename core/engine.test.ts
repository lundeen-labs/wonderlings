import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { CONTENT } from "../content/index";
import { SKILL_DAG } from "../mastery/dag";
import { initBkt, updateBkt, isMastered } from "../mastery/bkt";
import { selectNextItem, type MasteryState } from "../mastery/select";
import { openWonderlingsDB, putMastery, getMastery } from "../persistence/db";

beforeEach(async () => {
  await deleteDB("mathlings");
});

describe("engine integration", () => {
  it("every skill referenced by content exists in the skill DAG", () => {
    const missing: string[] = [];
    for (const item of CONTENT) {
      for (const skill of item.skills) {
        if (!SKILL_DAG[skill]) missing.push(`${item.id} -> ${skill}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it("a session of correct answers masters a skill and survives a reload", async () => {
    const skill = "fluency.make_ten";
    const candidates = CONTENT.filter((c) => c.skills.includes(skill));
    expect(candidates.length).toBeGreaterThan(0);

    // The DAG-aware selector (audit C1) only serves unlocked skills, so the
    // prerequisites of `fluency.make_ten` must be mastered first. Seeding them
    // mastered both satisfies the gate and exercises the new gating path.
    let mastery: MasteryState = {
      "number_sense.count": { pKnown: 1 },
      "number_sense.cardinality": { pKnown: 1 },
      [skill]: initBkt(),
    };

    for (let i = 0; i < 50 && !isMastered(mastery[skill]); i++) {
      const next = selectNextItem(candidates, mastery);
      expect(next).not.toBeNull();
      mastery = { ...mastery, [skill]: updateBkt(mastery[skill], true) };
    }
    expect(isMastered(mastery[skill])).toBe(true);

    const db1 = await openWonderlingsDB();
    await putMastery(db1, skill, mastery[skill]);
    db1.close();

    const db2 = await openWonderlingsDB();
    const reloaded = await getMastery(db2, skill);
    expect(reloaded?.pKnown).toBeCloseTo(mastery[skill].pKnown, 10);
    db2.close();
  });
});
