import "fake-indexeddb/auto";
import { describe, it, expect, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { deleteDB } from "idb";
import { openWonderlingsDB } from "../persistence/db";
import { setActiveDb } from "../persistence/activeDb";
import { putLevelRow } from "../persistence/learner";
import { LandLevelBadge, landLevelLook } from "./LandLevelBadge";

afterEach(async () => {
  setActiveDb(null);
  await deleteDB("mathlings");
});

describe("a land's level, its own skills only, in kind", () => {
  it("K-1 levels are a growing plant with no number; 2nd grade on, a tree with the grade", () => {
    expect(landLevelLook(null, "Coral Reef")).toBeNull();
    expect(landLevelLook(0, "Coral Reef")).toMatchObject({ icon: "🌱", words: "Sprouting" });
    expect(landLevelLook(3, "Coral Reef")?.words).not.toMatch(/\d/);
    expect(landLevelLook(6, "Coral Reef")).toMatchObject({ icon: "🌳", words: "Grade 3" });
  });

  it("shows the peak among the land's skills, never a skill of another land, and never a drop", async () => {
    const db = await openWonderlingsDB();
    await putLevelRow(db, { skill: "place_value.two_digit", level: "K.5", peak: "2.0", setAt: 1 }); // dropped from 2.0: the peak shows
    await putLevelRow(db, { skill: "patterns.repeat", level: "5.0", setAt: 1 }); // a Jungle skill too
    await putLevelRow(db, { skill: "some.other_land_skill", level: "5.5", setAt: 1 }); // not the Jungle's
    setActiveDb(db);
    render(<LandLevelBadge landId="jungle" landName="Wonderlings Jungle" />);
    expect(await screen.findByTestId("land-level")).toHaveAttribute("data-peak", "10"); // 5.0, the highest Jungle peak
    db.close();
  });

  it("shows nothing before the child has a level in the land", async () => {
    const db = await openWonderlingsDB();
    setActiveDb(db);
    const { container } = render(<LandLevelBadge landId="jungle" landName="Wonderlings Jungle" />);
    await new Promise((r) => setTimeout(r, 20));
    expect(container).toBeEmptyDOMElement();
    db.close();
  });
});
