import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PlacementView from "./PlacementView";
import { WARMUP_ACKS } from "./placement";
import { clearRenderers, registerRenderer } from "../player/registry";
import type { Activity, ActivityType } from "../core/types";
import type { Answer, RendererProps } from "../player/kernel";
import TenFrame from "../manipulatives/TenFrame";
import { balanceHolds, balanceKey } from "../content/balance";
import { missingPart } from "../core/answerKey";
import type { GradePick } from "../rules/warmup";

/** The answer that grades correct for each probe item, and one that grades wrong. */
function answerFor(a: Activity, right: boolean): Answer {
  const off = right ? 0 : 1;
  switch (a.type) {
    case "ten_frame_build":
      return { kind: "count", value: a.target + off };
    case "number_line_jump":
      return { kind: "position", value: a.target + off };
    case "fact_recall":
      return { kind: "count", value: (a.fact[1] === "+" ? a.fact[0] + a.fact[2] : a.fact[0] - a.fact[2]) + off };
    case "base_ten_compose":
      return { kind: "compose", tens: Math.floor(a.value / 10), ones: (a.value % 10) + off };
    case "make_ten":
      return { kind: "count", value: missingPart(a) + off };
    case "balance_equation":
      if (a.missing === "neither") return { kind: "truth", value: right === balanceHolds(a) }; // a true-or-false seesaw
      return { kind: "count", value: balanceKey(a) + off }; // the number in the box
    default:
      return { kind: "count", value: -1 };
  }
}

/** A stand-in renderer: two buttons that commit a right or a wrong answer. */
function Stub({ activity, onAnswer, cpaLevel }: RendererProps) {
  return (
    <div data-testid="stub-renderer" data-activity={activity.id} data-cpa={cpaLevel}>
      <button type="button" onClick={() => onAnswer(answerFor(activity, true))}>
        answer right
      </button>
      <button type="button" onClick={() => onAnswer(answerFor(activity, false))}>
        answer wrong
      </button>
    </div>
  );
}

const TYPES: ActivityType[] = ["ten_frame_build", "number_line_jump", "fact_recall", "base_ten_compose", "balance_equation", "make_ten"];

beforeEach(() => {
  for (const t of TYPES) registerRenderer(t, Stub);
});
afterEach(() => clearRenderers());

function setup(gradePicked: GradePick = "K") {
  const onFinish = vi.fn();
  const onSkip = vi.fn();
  render(<PlacementView reducedMotion calmMode={false} gradePicked={gradePicked} onFinish={onFinish} onSkip={onSkip} />);
  return { onFinish, onSkip, user: userEvent.setup() };
}

/** Answer the current item, then press Next; returns the acknowledgement shown. */
async function answer(user: ReturnType<typeof userEvent.setup>, right: boolean): Promise<string> {
  await user.click(screen.getByRole("button", { name: right ? "answer right" : "answer wrong" }));
  const ack = screen.getByTestId("placement-ack").textContent ?? "";
  await user.click(screen.getByTestId("placement-next"));
  return ack;
}

describe("PlacementView — the silent warm-up", () => {
  it("opens with the narrator's welcome (no animal greets the child), a Let's play button and a big Skip warm-up button", () => {
    setup();
    expect(screen.getByRole("heading", { name: "Warm-up games" })).toBeInTheDocument();
    const card = screen.getByTestId("warmup-speech");
    expect(card).toHaveAttribute("data-speaker", "narrator");
    expect(card).not.toHaveAttribute("data-animal"); // no companion
    expect(screen.getByTestId("placement").querySelector("[data-animal]")).toBeNull();
    expect(card).toHaveTextContent("Hello! Let's play a few warm-up games together.");
    expect(screen.getByTestId("placement").textContent).not.toMatch(/Newton/);
    expect(screen.getByTestId("placement-start")).toHaveTextContent("Let's play");
    expect(screen.getByTestId("placement-skip")).toHaveTextContent("Skip warm-up");
    expect(screen.getByTestId("placement-skip").className).toMatch(/min-h-14/);
  });

  it("Skip at the start calls onSkip and never onFinish", async () => {
    const { onSkip, onFinish, user } = setup();
    await user.click(screen.getByTestId("placement-skip"));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("Skip mid-way still seeds nothing (onSkip only)", async () => {
    const { onSkip, onFinish, user } = setup();
    await user.click(screen.getByTestId("placement-start"));
    await answer(user, true);
    await user.click(screen.getByTestId("placement-skip"));
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("all right from kindergarten: six questions climbing the staircase at the concrete level, capped half a grade above the hardest questions (2.0)", async () => {
    const { onFinish, user } = setup();
    await user.click(screen.getByTestId("placement-start"));
    const seen: string[] = [];
    for (let i = 0; i < 6; i++) {
      const stub = screen.getByTestId("stub-renderer");
      seen.push(stub.getAttribute("data-activity")!);
      expect(stub).toHaveAttribute("data-cpa", "concrete");
      await answer(user, true);
    }
    expect(seen).toEqual(["ten_frame_build:3", "fact:5+3", "base_ten:23", "balance:tf:8=5+3", "base_ten:31", "balance:tf:5=2+3"]);
    expect(screen.getByTestId("placement-end")).toBeInTheDocument();
    await user.click(screen.getByTestId("placement-finish"));
    const [state, answers] = onFinish.mock.calls[0];
    expect(state).toMatchObject({ done: true, asked: 6, level: 4 }); // 2.0, not 5.5: the warm-up has no questions above 1.5
    expect(answers.map((a: { item: Activity; correct: boolean }) => [a.item.id, a.correct])).toEqual(seen.map((id) => [id, true]));
  });

  it("misses step down: \"not sure\" starts at K.5 and a miss there asks a counting board next", async () => {
    const { onFinish, user } = setup("not_sure");
    await user.click(screen.getByTestId("placement-start"));
    expect(screen.getByTestId("stub-renderer")).toHaveAttribute("data-activity", "ten_frame_build:7");
    await answer(user, false);
    expect(screen.getByTestId("stub-renderer")).toHaveAttribute("data-activity", "ten_frame_build:3");
    for (let i = 0; i < 5; i++) await answer(user, false);
    expect(screen.queryByTestId("stub-renderer")).not.toBeInTheDocument();
    await user.click(screen.getByTestId("placement-finish"));
    expect(onFinish.mock.calls[0][0]).toMatchObject({ done: true, level: 0 });
  });

  it("is silent about scores: the same warm words after a right and a wrong answer, no hints, no stars", async () => {
    const { user } = setup();
    await user.click(screen.getByTestId("placement-start"));
    const afterRight = await answer(user, true);
    await user.click(screen.getByRole("button", { name: "answer wrong" }));
    const afterWrong = screen.getByTestId("placement-ack").textContent;
    expect(afterRight).toBe(WARMUP_ACKS[0]);
    expect(afterWrong).toBe(WARMUP_ACKS[1]);
    // The place's animal gives the same small nod for a right and a wrong answer.
    expect(screen.getByTestId("warmup-speech")).toHaveAttribute("data-state", "celebrate1");
    expect(screen.getByTestId("warmup-speech").getAttribute("data-animal")).not.toBe("newton"); // the place's own animal, never a companion
    // Everything outside the (stub) board: the animal's words, the buttons, the heading.
    const page = (screen.getByTestId("placement").textContent ?? "").replace(
      screen.getByTestId("placement-board").textContent ?? "",
      "",
    );
    expect(page).not.toMatch(/wrong|correct|try again|not quite|score|star/i);
    expect(screen.queryByTestId("hint-panel")).not.toBeInTheDocument();
    expect(screen.queryByTestId("beat-praise")).not.toBeInTheDocument();
    expect(screen.queryByTestId("drop-to-concrete")).not.toBeInTheDocument();
    // the acknowledgement is the only status message on screen
    expect(screen.getAllByRole("status")).toEqual([screen.getByTestId("placement-ack")]);
  });

  it("one answer per item: the board is inert during the acknowledgement and a second answer is ignored", async () => {
    const { user, onFinish } = setup();
    await user.click(screen.getByTestId("placement-start"));
    await user.click(screen.getByRole("button", { name: "answer right" }));
    const board = screen.getByTestId("placement-board");
    expect(board).toHaveAttribute("inert");
    // A stray second commit while acknowledging does not advance the warm-up.
    within(board).getByRole("button", { name: "answer wrong", hidden: true }).click();
    await user.click(screen.getByTestId("placement-next"));
    expect(screen.getByTestId("stub-renderer")).toHaveAttribute("data-activity", "fact:5+3"); // the right answer climbed a grade
    expect(onFinish).not.toHaveBeenCalled();
  });

  it("plays the real ten-frame renderer: tap three berries in, press Done, get the acknowledgement", async () => {
    clearRenderers();
    registerRenderer("ten_frame_build", TenFrame);
    const { user } = setup();
    await user.click(screen.getByTestId("placement-start"));
    expect(screen.getByTestId("story-ask")).toHaveTextContent("Put 3 bananas in my basket");
    const berries = screen.getAllByTestId("entity-node").slice(0, 3);
    for (const b of berries) {
      b.focus();
      await user.keyboard("{Enter}{Enter}");
    }
    await user.click(screen.getByTestId("tenframe-done"));
    expect(screen.getByTestId("placement-ack")).toHaveTextContent(WARMUP_ACKS[0]);
  });
});
