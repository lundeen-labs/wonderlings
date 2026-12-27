import { describe, expect, it } from "vitest";
import { BOARD_IDS, BOARD_NAMES, BOARDS } from "./boards";

describe("the activity boards", () => {
  it("describes every board id once", () => {
    expect(Object.keys(BOARDS).sort()).toEqual([...BOARD_IDS].sort());
    expect(new Set(BOARD_IDS).size).toBe(BOARD_IDS.length);
  });

  it("has exactly 15 new boards, none of them built yet", () => {
    const fresh = BOARD_IDS.filter((id) => BOARDS[id].isNew);
    expect(fresh).toHaveLength(15);
    for (const id of fresh) expect(BOARDS[id].plays, id).toBeNull();
    expect(fresh.map((id) => BOARDS[id].subject).filter((s) => s === "math")).toHaveLength(9);
  });

  it("gives every board that exists the kind it plays as today", () => {
    for (const id of BOARD_IDS.filter((b) => !BOARDS[b].isNew)) expect(BOARDS[id].plays, id).not.toBeNull();
  });

  it("maps each of the table's board words to a board, with a mode only where the board has that mode", () => {
    for (const [words, use] of Object.entries(BOARD_NAMES)) {
      expect(BOARD_IDS, words).toContain(use.board);
      if (use.mode) expect(BOARDS[use.board].modes, words).toContain(use.mode);
    }
    const named = new Set(Object.values(BOARD_NAMES).map((u) => u.board));
    expect([...named].sort()).toEqual([...BOARD_IDS].sort());
  });
});
