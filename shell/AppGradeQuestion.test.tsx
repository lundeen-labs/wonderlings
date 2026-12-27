import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { deleteDB } from "idb";
import App from "./App";
import { getMastery, openWonderlingsDB, putMastery, putProfile, putSetting } from "../persistence/db";
import { ensureFirstChild } from "../persistence/children";
import { getLearner } from "../persistence/learner";
import { DEFAULT_SETTINGS, SETTINGS_KEY } from "../settings/settings";
import { NAME_ASKED_KEY } from "./boot";

// The sound facade is spied so nothing plays (as in App.test.tsx).
vi.mock("../audio/sound", async () => {
  const actual = await vi.importActual<typeof import("../audio/sound")>("../audio/sound");
  return { ...actual, playSfx: vi.fn(), setAudioView: vi.fn(), setSoundPrefs: vi.fn() };
});

beforeEach(async () => {
  await deleteDB("mathlings");
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** "Mia", who already plays (from before grades): progress, no grade, never asked. */
async function seed() {
  const device = await openWonderlingsDB();
  await ensureFirstChild(device);
  await putProfile(device, { name: "Mia", updatedAt: 1 });
  await putSetting(device, NAME_ASKED_KEY, true);
  await putSetting(device, SETTINGS_KEY, { ...DEFAULT_SETTINGS, placementDone: true });
  await putMastery(device, "number_sense.count", { pKnown: 0.9 });
  device.close();
}

type User = ReturnType<typeof userEvent.setup>;

/** Open the grown-ups' hub through the gate. */
async function openHub(user: User) {
  await user.click(screen.getByTestId("open-settings"));
  const gate = await screen.findByTestId("parental-gate");
  const match = gate.textContent?.match(/(\d+)\s*[×x*]\s*(\d+)/);
  await user.type(screen.getByTestId("gate-input"), String(Number(match![1]) * Number(match![2])));
  await user.click(screen.getByTestId("gate-submit"));
  await screen.findByTestId("parent-hub");
}

describe("App: the grade of a child who already plays", () => {
  it("is not asked at launch; the hub asks once, keeps every bit of progress, and never asks again", async () => {
    await seed();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId("map-greeting"); // straight to the map: the child is never stopped
    expect(screen.queryByTestId("grade-question")).not.toBeInTheDocument();
    await openHub(user);
    expect(await screen.findByTestId("grade-question")).toHaveTextContent("Which grade is Mia in?");
    expect(screen.getByTestId("grade-question-note")).toHaveTextContent("progress stays as it is");
    await user.click(screen.getByTestId("grade-2"));
    await vi.waitFor(() => expect(screen.queryByTestId("grade-question")).not.toBeInTheDocument());
    expect(screen.getByTestId("child-row-child-1")).toHaveTextContent("2nd grade");
    const db = await openWonderlingsDB();
    expect(await getLearner(db)).toMatchObject({ gradePicked: "2", gradeAsked: true });
    expect(await getMastery(db, "number_sense.count")).toMatchObject({ pKnown: 0.9 }); // progress untouched
    db.close();
    await user.click(screen.getByTestId("parent-back"));
    await openHub(user);
    expect(screen.queryByTestId("grade-question")).not.toBeInTheDocument();
  });

  it("'Not now' leaves the grade unpicked, records that it was asked, and is not asked again", async () => {
    await seed();
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId("map-greeting");
    await openHub(user);
    await user.click(await screen.findByTestId("grade-skip"));
    await vi.waitFor(() => expect(screen.queryByTestId("grade-question")).not.toBeInTheDocument());
    const db = await openWonderlingsDB();
    const learner = await getLearner(db);
    expect(learner.gradePicked).toBeNull(); // play goes on from the inferred start
    expect(learner.gradeAsked).toBe(true);
    db.close();
    await user.click(screen.getByTestId("parent-back"));
    await openHub(user);
    expect(screen.queryByTestId("grade-question")).not.toBeInTheDocument();
  });
});
