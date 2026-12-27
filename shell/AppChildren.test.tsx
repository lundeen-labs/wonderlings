import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { deleteDB } from "idb";
import App from "./App";
import { openWonderlingsDB, getSetting, putMastery, putProfile, putSetting } from "../persistence/db";
import { addChild, ensureFirstChild, openChildDB } from "../persistence/children";
import { DEFAULT_SETTINGS, SETTINGS_KEY } from "../settings/settings";
import { NAME_ASKED_KEY } from "./boot";

// The sound facade is spied so nothing plays (as in App.test.tsx).
vi.mock("../audio/sound", async () => {
  const actual = await vi.importActual<typeof import("../audio/sound")>("../audio/sound");
  return { ...actual, playSfx: vi.fn(), setAudioView: vi.fn(), setSoundPrefs: vi.fn() };
});

const NAMES = ["mathlings", "mathlings.child.child-2"];

beforeEach(async () => {
  for (const name of NAMES) await deleteDB(name);
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** A placed child with a name: the map opens straight away. */
async function seedChild(db: Awaited<ReturnType<typeof openWonderlingsDB>>, name: string, pKnown: number) {
  await putProfile(db, { name, updatedAt: 1 });
  await putSetting(db, NAME_ASKED_KEY, true);
  await putSetting(db, SETTINGS_KEY, { ...DEFAULT_SETTINGS, placementDone: true });
  await putMastery(db, "number_sense.count", { pKnown });
}

/** Child 1 "Mia" and, when asked, child 2 "Leo". */
async function seed(two: boolean) {
  const device = await openWonderlingsDB();
  await ensureFirstChild(device);
  await seedChild(device, "Mia", 0.9);
  if (two) {
    const db2 = await openChildDB(await addChild(device));
    await seedChild(db2, "Leo", 0.1);
    db2.close();
  }
  device.close();
}

type User = ReturnType<typeof userEvent.setup>;

/** Pass the parental gate by reading its question. */
async function passGate(user: User) {
  await user.click(screen.getByTestId("open-settings"));
  const gate = await screen.findByTestId("parental-gate");
  const match = gate.textContent?.match(/(\d+)\s*[×x*]\s*(\d+)/);
  await user.type(screen.getByTestId("gate-input"), String(Number(match![1]) * Number(match![2])));
  await user.click(screen.getByTestId("gate-submit"));
  await screen.findByTestId("parent-hub");
}

describe("App with child profiles", () => {
  it("with one child boots as before: no picker and no Switch button", async () => {
    await seed(false);
    render(<App />);
    expect(await screen.findByTestId("map-greeting")).toHaveTextContent("Mia");
    expect(screen.queryByTestId("who-is-playing")).not.toBeInTheDocument();
    expect(screen.queryByTestId("map-switch-child")).not.toBeInTheDocument();
  });

  it("with two children asks who is playing first, then opens that child's map", async () => {
    await seed(true);
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByTestId("who-is-playing")).toBeInTheDocument();
    await user.click(screen.getByTestId("who-child-2"));
    expect(await screen.findByTestId("map-greeting")).toHaveTextContent("Leo");
  });

  it("switches child from the map and from the grown-ups' hub, reloading each child's own progress", async () => {
    await seed(true);
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByTestId("who-child-1"));
    expect(await screen.findByTestId("map-greeting")).toHaveTextContent("Mia");
    await user.click(screen.getByTestId("map-switch-child"));
    await user.click(await screen.findByTestId("who-child-2"));
    expect(await screen.findByTestId("map-greeting")).toHaveTextContent("Leo");
    await passGate(user);
    expect(screen.getByTestId("child-row-child-2")).toHaveTextContent("Playing now");
    await user.click(screen.getByTestId("play-as-child-1"));
    expect(await screen.findByTestId("map-greeting")).toHaveTextContent("Mia");
    await passGate(user); // a name changed in the hub shows on the picker
    await user.click(screen.getByTestId("parent-open-name"));
    const field = await screen.findByTestId("name-input");
    await user.clear(field);
    await user.type(field, "Mira");
    await user.click(screen.getByTestId("name-save"));
    await vi.waitFor(() => expect(screen.getByTestId("child-row-child-1")).toHaveTextContent("Mira"));
  });

  it("saves a setting changed while child 2 plays into child 2's database only", async () => {
    await seed(true);
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByTestId("who-child-2"));
    await screen.findByTestId("map-greeting");
    await passGate(user);
    await user.click(screen.getByTestId("parent-open-settings"));
    await user.click(await screen.findByTestId("toggle-calm"));
    const device = await openWonderlingsDB();
    const db2 = await openWonderlingsDB("mathlings.child.child-2");
    await vi.waitFor(async () => expect(await getSetting(db2, SETTINGS_KEY)).toMatchObject({ calmMode: true }));
    expect(await getSetting(device, SETTINGS_KEY)).toMatchObject({ calmMode: false });
    db2.close();
    device.close();
  });

  it("a grown-up adds a child from the hub, who then plays with a grade and their own empty progress", async () => {
    await seed(false);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByTestId("map-greeting");
    await passGate(user);
    await user.click(screen.getByTestId("add-child"));
    await user.type(await screen.findByTestId("name-input"), "Ana");
    await user.click(screen.getByTestId("name-save"));
    await user.click(await screen.findByTestId("grade-4"));
    await user.click(await screen.findByTestId("add-child-play"));
    expect(await screen.findByTestId("placement")).toBeInTheDocument(); // a new child gets the warm-up
  });
});
