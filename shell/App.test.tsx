import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { deleteDB } from "idb";
import App from "./App";
import { getChecks, getLearner } from "../persistence/learner";
import { openWonderlingsDB, putChoice, putMastery } from "../persistence/db";
import { exportSnapshot } from "../persistence/transfer";
import { loadSettings } from "../settings/settings";
import { SANDBOX_BOARDS } from "../sandbox/boards";
import { playSfx, setAudioView, setSoundPrefs } from "../audio/sound";

// The sound facade is spied (the real one, so narration still works): the shell tells it where the child is,
// the grown-up's levels, and asks for the travel and reward sounds.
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

type User = ReturnType<typeof userEvent.setup>;

/** A fresh install first asks a grown-up for the child's name, then the grade: "Skip for now" on both goes on without them. */
async function skipName(user: User) {
  await user.click(await screen.findByTestId("name-skip")); // no name: lines are said without it
  await user.click(await screen.findByTestId("grade-skip")); // the grade is asked with or without a name
}

/** A fresh install opens on the name screen, then the warm-up; skip both to reach the map. */
async function skipWarmup(user: User) {
  await skipName(user); // the grown-up's name screen
  await user.click(await screen.findByTestId("placement-skip")); // the child's warm-up
  await screen.findByTestId("world-map");
}

/** Read the whole database through a second connection (the app keeps its own open). */
async function snapshot() {
  const db = await openWonderlingsDB();
  try {
    return await exportSnapshot(db);
  } finally {
    db.close();
  }
}

function piece(id: string) {
  return screen.getAllByTestId("entity-node").find((n) => n.getAttribute("data-entity-id") === id)!;
}

/**
 * Play the warm-up from its intro: gates 1 (counting) and 2 (adding) all right,
 * then a miss on gate 3 (place value), which ends it. Leaves the end screen up.
 */
/**
 * A kindergartner's warm-up (the grade picked, then six questions on the staircase): 3 berries right (up a grade),
 * 5 + 3 right (up a grade), 23 in blocks missed (the turn: down half a grade), 8 = 5 + 3 judged true (up half),
 * 31 in blocks missed (down half), 5 = 2 + 3 judged true (up half). It ends at 2.0, so play starts at 1.5.
 */
async function warmUpAsKindergartner(user: User) {
  await user.click(await screen.findByTestId("name-skip"));
  await user.click(await screen.findByTestId("grade-K"));
  await user.click(await screen.findByTestId("placement-start"));
  const next = async () => user.click(await screen.findByTestId("placement-next"));
  await screen.findByTestId("tenframe-done"); // each board loads as its own chunk: wait for it
  for (let i = 0; i < 3; i++) {
    piece(`counter-${i}`).focus();
    await user.keyboard("{Enter}{Enter}");
  }
  await user.click(screen.getByTestId("tenframe-done"));
  await next();
  await user.click(await screen.findByTestId("pad-8")); // the number pad's chunk
  await user.click(screen.getByTestId("fact-done"));
  await next();
  await user.click(await screen.findByTestId("baseten-done")); // an empty board: a miss
  await next();
  await user.click(await screen.findByTestId("judge-true"));
  await next();
  await user.click(await screen.findByTestId("baseten-done"));
  await next();
  await user.click(await screen.findByTestId("judge-true"));
  await next();
}

/**
 * Shell smoke/integration: navigation between the ungated views (home / collection /
 * free play), the first-launch warm-up, and the parental-gate-guarded grown-up area.
 */
describe("App shell", () => {
  it("first launch asks a grown-up for the child's name, then opens the warm-up before the world map", async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(await screen.findByTestId("name-view")).toBeInTheDocument(); // the name comes first
    expect(screen.queryByTestId("placement")).not.toBeInTheDocument(); // the warm-up waits for it
    await skipName(user); // "Skip for now"
    expect(await screen.findByTestId("placement")).toBeInTheDocument(); // then the warm-up
    expect(screen.queryByTestId("world-map")).not.toBeInTheDocument();
  });

  it("a saved name stays on the device (profile store, never settings), greets on the map and is asked only once", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await user.type(await screen.findByTestId("name-input"), "Mia"); // the grown-up types it
    await user.click(screen.getByTestId("name-save")); // and saves it
    await user.click(await screen.findByTestId("grade-2")); // then the child's grade (asked once, after a saved name)
    await user.click(await screen.findByTestId("placement-skip")); // the child skips the warm-up
    expect(await screen.findByTestId("map-greeting")).toHaveTextContent("Tap a place to play, Mia!"); // the name on the map
    unmount();
    const device = await openWonderlingsDB();
    expect((await getLearner(device)).gradePicked).toBe("2"); // the grade is child 1's, in the learner store
    device.close();

    const snap = await snapshot();
    expect(snap.profile?.name).toBe("Mia"); // kept in the profile store
    expect(JSON.stringify(snap.settings)).not.toContain("Mia"); // never in settings
    render(<App />); // a second launch
    expect(await screen.findByTestId("world-map")).toBeInTheDocument(); // straight to the map
    expect(screen.queryByTestId("name-view")).not.toBeInTheDocument(); // not asked again
  });

  it("My Jungle opens from the map, and picking a colour theme sets it on the page and keeps it", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await skipWarmup(user);
    await user.click(screen.getByRole("button", { name: /jungle friends/i })); // the map's My Jungle button
    expect(await screen.findByTestId("screen")).toHaveAttribute("data-view", "collection"); // My Jungle is open
    unmount();
    const db = await openWonderlingsDB();
    await putChoice(db, "theme", "theme.calm"); // a saved pick, as the chooser writes it
    db.close();
    render(<App />); // the next launch
    await screen.findByTestId("world-map");
    expect(document.documentElement.getAttribute("data-theme")).toBe("calm"); // applied from the first frame
  });

  it("Skip warm-up goes to the map with zero progress, saves the flag and seeds nothing", async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await skipWarmup(user);
    // The map is up and says what Banana Grove teaches (no counter is shown; the snapshot below proves zero progress).
    expect(screen.getByTestId("topic-number_meadow")).toHaveTextContent("Counting");
    unmount();

    const snap = await snapshot();
    expect(snap.mastery).toEqual([]);
    expect(snap.attempts).toEqual([]);
    const db = await openWonderlingsDB();
    expect((await loadSettings(db)).placementDone).toBe(true);
    db.close();

    // A second launch goes straight to the map.
    render(<App />);
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
    expect(screen.queryByTestId("placement")).not.toBeInTheDocument();
  });

  it("an existing learner (mastery rows, no placement flag) is asked for the name once but never sees the warm-up", async () => {
    const user = userEvent.setup();
    const db = await openWonderlingsDB();
    await putMastery(db, "number_sense.count", { pKnown: 0.5 });
    db.close();
    render(<App />);
    await skipName(user); // the name screen is new to them, so it is offered once
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
    expect(screen.queryByTestId("placement")).not.toBeInTheDocument();
  });

  it("finishing the warm-up saves math's start, its answers and the probably-known seeds, and nothing else", async () => {
    const user = userEvent.setup();
    render(<App />);
    await warmUpAsKindergartner(user);
    await user.click(await screen.findByTestId("placement-finish"));
    await screen.findByTestId("world-map");

    const snap = await snapshot();
    const db = await openWonderlingsDB();
    const learner = await getLearner(db);
    const checks = await getChecks(db);
    db.close();
    expect(learner.subjectStart?.math).toBe("1.5");
    expect(learner.warmupDone?.math).toBe(true);
    const seeded = snap.mastery.map((m) => m.skill);
    expect(seeded).toContain("number_sense.count");
    expect(snap.mastery.every((m) => m.pKnown === 0.6 && m.lastSeenAt === undefined)).toBe(true);
    expect(checks.map((c) => c.skill).sort()).toEqual([...seeded].sort());
    expect(snap.attempts.map((a) => a.kind)).toEqual(Array(6).fill("warmup"));
    expect(snap.facts).toEqual([]);
    expect(snap.collection).toEqual([]);
    expect(snap.settings?.map((s) => s.key)).toEqual(["appSettings", "nameAsked"]); // the settings and the "name screen shown" flag, nothing else
    expect((snap.settings?.[0].value as { placementDone: boolean }).placementDone).toBe(true);
    // Seeded, not mastered (pKnown 0.6 is below the 95% mastery line, and no Wonderling was earned);
    // the map shows the place's topic, not a counter.
    expect(screen.getByTestId("topic-number_meadow")).toHaveTextContent("Counting");
  });

  it("a saving failure never traps the child: Go to the map still reaches the map", async () => {
    const user = userEvent.setup();
    render(<App />);
    await warmUpAsKindergartner(user);
    // Every read inside the warm-up's save now fails (as a broken or full store would).
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(globalThis.IDBObjectStore.prototype, "get").mockImplementation(() => {
      throw new DOMException("store unavailable", "UnknownError");
    });
    await user.click(await screen.findByTestId("placement-finish"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
    expect(error).toHaveBeenCalled();
    vi.restoreAllMocks();
    expect((await snapshot()).mastery).toEqual([]);
  });

  it("free play writes nothing to IndexedDB: play every board, clear, go back", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    const before = await snapshot();

    // Count every write path: object-store mutations and read-write transactions.
    const store = globalThis.IDBObjectStore.prototype;
    const writes = [
      vi.spyOn(store, "put"),
      vi.spyOn(store, "add"),
      vi.spyOn(store, "delete"),
      vi.spyOn(store, "clear"),
    ];
    const tx = vi.spyOn(globalThis.IDBDatabase.prototype, "transaction");

    await user.click(screen.getByTestId("open-sandbox"));
    for (const b of SANDBOX_BOARDS) {
      await user.click(await screen.findByTestId(`sandbox-pick-${b.kind}`));
      const nodes = screen.getAllByTestId("entity-node").slice(0, 4);
      for (const n of nodes) {
        n.focus();
        await user.keyboard("{Enter}{Enter}");
      }
      if (b.kind === "number_line") {
        piece("marker").focus();
        await user.keyboard("{Enter}{ArrowRight}{ArrowRight}{Enter}");
      }
      await user.click(screen.getByTestId("sandbox-clear"));
      await user.click(screen.getByTestId("sandbox-back"));
    }
    await user.click(screen.getByTestId("sandbox-exit"));
    await screen.findByTestId("world-map");

    for (const w of writes) expect(w).not.toHaveBeenCalled();
    expect(tx.mock.calls.filter(([, mode]) => mode === "readwrite" || mode === "versionchange")).toEqual([]);
    vi.restoreAllMocks();
    await waitFor(async () => expect(await snapshot()).toEqual(before));
  }, 15_000); // plays all five boards: about 3 s alone, over the 5 s default when the full suite shares a busy CPU

  it("opens the collection (ungated) and returns home", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);

    await user.click(screen.getByTestId("open-collection"));
    expect(await screen.findByTestId("collection")).toBeInTheDocument();
    expect(screen.getByTestId("collection-count").textContent).toMatch(/0 of 9 friends met/);

    await user.click(screen.getByTestId("collection-back"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
  });

  it("travels the World: Jungle -> globe -> World map -> Coral Reef -> east arrow -> Jungle map", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);

    await user.click(screen.getByRole("button", { name: "World map" })); // the globe on the Jungle map
    expect(await screen.findByTestId("world-view")).toBeInTheDocument(); // the World map
    expect(screen.getByTestId("land-jungle")).toHaveAttribute("data-here", "true"); // the child is in the Jungle

    await user.click(screen.getByTestId("land-reef")); // Coral Reef
    expect(await screen.findByTestId("land-view")).toHaveAttribute("data-land", "reef"); // the Reef's page
    expect(screen.getByRole("heading", { name: "Coral Reef" })).toBeInTheDocument(); // its name in the header

    await user.click(screen.getByTestId("signpost-jungle")); // the Reef's east arrow
    expect(await screen.findByTestId("world-map")).toBeInTheDocument(); // back on the Jungle's journey map

    await user.click(screen.getByRole("button", { name: "World map" })); // the globe again
    expect(await screen.findByTestId("world-view")).toBeInTheDocument(); // the World map
    expect(screen.getByTestId("land-jungle")).toHaveAttribute("data-here", "true"); // the child is home again
  });

  it("guards the grown-up area behind the parental gate; cancel returns home", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);

    await user.click(screen.getByTestId("open-settings"));
    expect(await screen.findByTestId("parental-gate")).toBeInTheDocument();

    await user.click(screen.getByTestId("gate-cancel"));
    expect(await screen.findByTestId("world-map")).toBeInTheDocument();
  });

  it("passing the gate reaches the parent hub (with the play-together cards) and then settings", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);

    await user.click(screen.getByTestId("open-settings"));
    const gate = await screen.findByTestId("parental-gate");

    // Solve the challenge by reading the rendered "a × b" question.
    const match = gate.textContent?.match(/(\d+)\s*[×x*]\s*(\d+)/);
    expect(match).not.toBeNull();
    const product = Number(match![1]) * Number(match![2]);
    await user.type(screen.getByTestId("gate-input"), String(product));
    await user.click(screen.getByTestId("gate-submit"));

    expect(await screen.findByTestId("parent-hub")).toBeInTheDocument();
    expect(await screen.findByRole("region", { name: "Play together" })).toBeInTheDocument();
    expect(screen.getByTestId("parent-host")).not.toHaveAttribute("data-animal"); // a gear, no Sage: the hub is no animal's place
    expect(screen.getByTestId("parent-host")).not.toHaveTextContent(/Sage/);

    await user.click(screen.getByTestId("parent-open-settings"));
    expect(await screen.findByTestId("settings")).toBeInTheDocument();
  });

  it("tells the sound engine where the child is, the grown-up's levels, and plays the travel sound on every trip", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    const lastView = () => vi.mocked(setAudioView).mock.calls.at(-1)?.[0];
    expect(vi.mocked(setSoundPrefs)).toHaveBeenLastCalledWith({ music: 0.6, effects: 0.8, calm: false }); // the defaults
    expect(vi.mocked(setAudioView).mock.calls.some(([v]) => v.view === "name")).toBe(true); // silent while the name is asked
    expect(lastView()).toMatchObject({ view: "home", landId: "jungle", gateOpen: false });

    await user.click(screen.getByRole("button", { name: "World map" }));
    await screen.findByTestId("world-view");
    expect(lastView()).toMatchObject({ view: "world" });
    vi.mocked(playSfx).mockClear();
    await user.click(screen.getByTestId("land-reef"));
    await screen.findByTestId("land-view");
    expect(vi.mocked(playSfx)).toHaveBeenCalledWith("travel", { to: "reef" });
    expect(lastView()).toMatchObject({ view: "land", landId: "reef" });
  });

  it("the grown-ups' gate is quiet, and turning Sound off sets both levels to 0", async () => {
    const user = userEvent.setup();
    render(<App />);
    await skipWarmup(user);
    await user.click(screen.getByTestId("open-settings"));
    await screen.findByTestId("parental-gate");
    expect(vi.mocked(setAudioView).mock.calls.at(-1)?.[0]).toMatchObject({ gateOpen: true });
    const gate = screen.getByTestId("parental-gate");
    const match = gate.textContent?.match(/(\d+)\s*[×x*]\s*(\d+)/);
    await user.type(screen.getByTestId("gate-input"), String(Number(match![1]) * Number(match![2])));
    await user.click(screen.getByTestId("gate-submit"));
    await user.click(await screen.findByTestId("parent-open-settings"));
    await user.click(await screen.findByTestId("toggle-audio"));
    await waitFor(() => expect(vi.mocked(setSoundPrefs)).toHaveBeenLastCalledWith({ music: 0, effects: 0, calm: false }));
  });
});
