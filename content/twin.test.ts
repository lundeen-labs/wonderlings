import { describe, it, expect } from "vitest";
import { factAnswer } from "../core/answerKey";
import { selectHint } from "../player/hints";
import { CONTENT } from "./index";
import { nearTwin } from "./twin";

describe("nearTwin: a different, similar question to work after a second miss", () => {
  it("is never the item itself, and keeps the board and the skills", () => {
    let found = 0;
    for (const item of CONTENT) {
      const twin = nearTwin(item);
      if (twin === null) continue;
      found += 1;
      expect(twin.id, item.id).not.toBe(item.id);
      expect(twin.type, item.id).toBe(item.type);
      expect(twin.skills, item.id).toEqual(item.skills);
    }
    expect(found / CONTENT.length).toBeGreaterThan(0.95); // nearly every served item has a twin
  });

  it("poses a different problem", () => {
    const item = CONTENT.find((c) => c.type === "ten_frame_build");
    const twin = item && nearTwin(item);
    expect(twin).toBeTruthy();
    expect(JSON.stringify({ ...twin, id: "", promptAudio: "" })).not.toBe(JSON.stringify({ ...item, id: "", promptAudio: "" }));
  });

  it("is never the same problem in other clothes: other worked words, and another number when one exists (4+3 is not twinned with 3+4)", () => {
    for (const item of CONTENT) {
      const twin = nearTwin(item);
      if (!twin) continue;
      expect(selectHint(twin, "worked").speech, item.id).not.toBe(selectHint(item, "worked").speech);
      if (item.type === "fact_recall" && twin.type === "fact_recall") expect(factAnswer(twin), item.id).not.toBe(factAnswer(item));
    }
    const fact = CONTENT.find((c) => c.id === "fact:4+3");
    expect(fact && nearTwin(fact)?.id).not.toBe("fact:3+4");
    const six = CONTENT.find((c) => c.id === "ten_frame_build:6");
    expect(six && nearTwin(six)?.id).not.toBe("ten_frame_build:chain-6");
  });

  it("takes the nearest question on the skill's ladder", () => {
    const pool = CONTENT.filter((c) => c.type === "make_ten").slice(0, 5);
    const twin = nearTwin(pool[2], pool);
    expect([pool[1].id, pool[3].id]).toContain(twin?.id);
  });

  it("has a worked rung of right steps only, ending with the child's turn", () => {
    for (const item of CONTENT.slice(0, 200)) {
      const twin = nearTwin(item);
      if (!twin) continue;
      const worked = selectHint(twin, "worked");
      expect(worked.workedExample?.steps.length, twin.id).toBeGreaterThan(0);
      expect(worked.workedExample?.steps.join(" ") ?? "", twin.id).not.toMatch(/\b(wrong|not right|mistake)\b/i);
    }
  });

  it("returns null when the pool has no other question", () => {
    const item = CONTENT[0];
    expect(nearTwin(item, [item])).toBeNull();
  });
});
