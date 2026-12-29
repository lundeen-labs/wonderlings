import type { Activity } from "../core/types";
import { PRODUCIBLE_TAGS } from "../player/diagnose";

/**
 * Coral Garden (Clementine the Clownfish, `place: "coral_garden"`, Grade 1):
 * STRICTLY `bar_model` ONLY (join/separate/compare story problems within 20).
 * Former `add_three` items moved to Sky Isles Balloon Port (`balloonPortAddThreeItems`).
 */
export function gardenItems(): Activity[] {
  const items: Activity[] = [];
  const place = "coral_garden";

  const bar = (
    action: "join" | "leave",
    unknown: "result" | "change" | "start" | "difference" | "larger" | "smaller",
    p: number,
    q: number,
    skills: string[] = ["operations.story_problems_20"],
  ): Activity => ({
    id: `garden:bar:${action}-${unknown}:${p}-${q}`,
    type: "bar_model",
    parts: [p, q],
    action,
    unknown,
    skills,
    cpa: p + q <= 10 ? "concrete" : "pictorial",
    place,
    grade: "1",
    promptAudio: `garden.bar.${action}.${unknown}.${p}.${q}`,
    misconceptionTags: PRODUCIBLE_TAGS.bar_model,
  });

  for (const action of ["join", "leave"] as const) {
    for (let p = 2; p <= 9; p++) {
      for (let q = 2; q <= 5; q++) {
        items.push(bar(action, "result", p, q));
        items.push(bar(action, "change", p, q));
        if (p + q <= 12) items.push(bar(action, "start", p, q));
      }
    }
    for (let p = 6; p <= 10; p++) {
      for (let q = 6; q <= 10; q++) {
        items.push(bar(action, "result", p, q));
      }
    }
  }
  // Compare bar models & turn-around pairs covering remaining Coral Garden skill tags
  for (let a = 5; a <= 12; a++) {
    const b = a - 3;
    items.push(bar("leave", "difference", a, b, ["operations.story_problems_20", "operations.add_three"]));
    items.push(bar("join", "larger", a, b, ["operations.properties"]));
    items.push(bar("leave", "smaller", a, b, ["operations.properties"]));
  }
  return items;
}

/**
 * Three-addend items moved from Coral Garden to Sky Isles Balloon Port (Hummy, G2, `add_three`).
 */
export function balloonPortAddThreeItems(): Activity[] {
  const items: Activity[] = [];
  const three = (skill: string, addends: [number, number, number]): Activity => {
    const sum = addends[0] + addends[1] + addends[2];
    return {
      id: `garden:three:${addends.join("-")}`,
      type: "add_three",
      addends,
      skills: [skill],
      cpa: sum <= 12 ? "concrete" : "pictorial",
      place: "balloon_port",
      grade: "2",
      promptAudio: `garden.three.${addends.join(".")}`,
      misconceptionTags: PRODUCIBLE_TAGS.add_three,
    };
  };
  for (let a = 2; a <= 6; a++) {
    for (let b = 1; b <= 4; b++) {
      for (let c = 1; c <= 3; c++) {
        if (a + b === 10 || a + c === 10 || b + c === 10) continue;
        items.push(three("skip_count.fives_tens", [a, b, c]));
      }
    }
  }
  for (let x = 1; x <= 9; x++) {
    for (const middle of [2, 4, 5, 6, 8]) {
      const end = 10 - x;
      if (middle === x || middle === end) continue;
      items.push(three("measurement.length_problems", [x, middle, end]));
    }
  }
  return items;
}
