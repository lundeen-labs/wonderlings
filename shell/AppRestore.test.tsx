import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { deleteDB } from "idb";
import App from "./App";
import { getMastery, getProfile, openWonderlingsDB, putMastery, putProfile, putSetting } from "../persistence/db";
import { addChild, ensureFirstChild, listChildren, openChildDB } from "../persistence/children";
import { FUTURE_SKILL } from "../persistence/fixtures/oldDatabases";
import snapshotV1 from "../persistence/fixtures/snapshot-v1.json";
import snapshotV3 from "../persistence/fixtures/snapshot-v3.json";
import { putLearner } from "../persistence/learner";
import { DEFAULT_SETTINGS, SETTINGS_KEY } from "../settings/settings";
import { NAME_ASKED_KEY } from "./boot";

// The sound facade is spied so nothing plays (as in App.test.tsx).
vi.mock("../audio/sound", async () => {
  const actual = await vi.importActual<typeof import("../audio/sound")>("../audio/sound");
  return { ...actual, playSfx: vi.fn(), setAudioView: vi.fn(), setSoundPrefs: vi.fn() };
});

const NAMES = ["mathlings", "mathlings.child.child-2", "mathlings.child.child-3"];

beforeEach(async () => {
  for (const name of NAMES) await deleteDB(name);
});

afterEach(() => {
  vi.restoreAllMocks();
});

type Db = Awaited<ReturnType<typeof openWonderlingsDB>>;

/** A placed child with a name and a grade: the map opens straight away and the hub asks nothing first. */
async function seedChild(db: Db, name: string) {
  await putProfile(db, { name, updatedAt: 1 });
  await putSetting(db, NAME_ASKED_KEY, true);
  await putSetting(db, SETTINGS_KEY, { ...DEFAULT_SETTINGS, placementDone: true });
  await putMastery(db, "number_sense.count", { pKnown: 0.9 });
  await putLearner(db, { gradePicked: "1" });
}

/** Child 1 "Mia" (playing) and child 2 "Leo". */
async function seed() {
  const device = await openWonderlingsDB();
  await ensureFirstChild(device);
  await seedChild(device, "Mia");
  const db2 = await openChildDB(await addChild(device));
  await seedChild(db2, "Leo");
  db2.close();
  device.close();
}

type User = ReturnType<typeof userEvent.setup>;

/** Pick Mia, open the grown-ups' hub through the gate. */
async function openHub(user: User) {
  await user.click(await screen.findByTestId("who-child-1"));
  await screen.findByTestId("map-greeting");
  await user.click(screen.getByTestId("open-settings"));
  const gate = await screen.findByTestId("parental-gate");
  const match = gate.textContent?.match(/(\d+)\s*[×x*]\s*(\d+)/);
  await user.type(screen.getByTestId("gate-input"), String(Number(match![1]) * Number(match![2])));
  await user.click(screen.getByTestId("gate-submit"));
  await screen.findByTestId("parent-hub");
}

/** A backup file as the grown-up would choose it. */
const fileOf = (body: unknown) => new File([JSON.stringify(body)], "wonderlings-backup.json", { type: "application/json" });

describe("App: restoring an older one-child backup", () => {
  it("asks which child, confirms naming that child, then replaces only that child (not the one playing)", async () => {
    await seed();
    const user = userEvent.setup();
    render(<App />);
    await openHub(user);
    await user.upload(await screen.findByTestId("restore-input"), fileOf(snapshotV1));
    expect(await screen.findByTestId("restore-chooser")).toHaveTextContent("Which child is this backup for?");
    const db2 = await openWonderlingsDB("mathlings.child.child-2");
    expect(await getMastery(db2, FUTURE_SKILL)).toBeUndefined(); // nothing written while the grown-up decides
    await user.click(screen.getByTestId("restore-for-child-2"));
    expect(screen.getByTestId("restore-confirm-step")).toHaveTextContent("Replace Leo's progress with this backup?");
    await user.click(screen.getByTestId("restore-confirm"));
    expect(await screen.findByTestId("restore-message")).toHaveTextContent("The backup is restored.");
    expect(await getMastery(db2, FUTURE_SKILL)).toEqual({ skill: FUTURE_SKILL, pKnown: 0.4 });
    const device = await openWonderlingsDB();
    expect(await getMastery(device, FUTURE_SKILL)).toBeUndefined(); // Mia, playing, untouched
    expect(await getMastery(device, "number_sense.count")).toMatchObject({ pKnown: 0.9 });
    db2.close();
    device.close();
  });

  it("adds a new child from the backup, and Cancel restores nothing", async () => {
    await seed();
    const user = userEvent.setup();
    render(<App />);
    await openHub(user);
    await user.upload(await screen.findByTestId("restore-input"), fileOf(snapshotV3));
    await user.click(await screen.findByTestId("restore-cancel"));
    expect(await screen.findByTestId("children-card")).toBeInTheDocument();
    await user.upload(await screen.findByTestId("restore-input"), fileOf(snapshotV3));
    await user.click(await screen.findByTestId("restore-for-new"));
    await user.click(screen.getByTestId("restore-confirm"));
    expect(await screen.findByTestId("restore-message")).toHaveTextContent("The backup is restored.");
    await vi.waitFor(() => expect(screen.getByTestId("child-row-child-3")).toHaveTextContent("Mia")); // the name the file carries
    const device = await openWonderlingsDB();
    expect((await listChildren(device)).map((c) => c.id)).toEqual(["child-1", "child-2", "child-3"]);
    const db3 = await openWonderlingsDB("mathlings.child.child-3");
    expect((await getProfile(db3))?.name).toBe("Mia");
    db3.close();
    device.close();
  });

  it("says so, and changes nothing, when the file is not a backup", async () => {
    await seed();
    const user = userEvent.setup();
    render(<App />);
    await openHub(user);
    await user.upload(await screen.findByTestId("restore-input"), fileOf({ version: 3 }));
    expect(await screen.findByTestId("restore-message")).toHaveTextContent("not a Wonderlings backup");
    expect(screen.queryByTestId("restore-chooser")).not.toBeInTheDocument();
  });
});
