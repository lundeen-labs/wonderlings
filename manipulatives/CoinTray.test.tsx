import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CoinTray from "./CoinTray";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";

const base = { skills: ["money.coins"], cpa: "concrete" as const, promptAudio: "a" };

describe("CoinTray", () => {
  it("adds coins, removes on tap, shows running total at concrete tier, and grades correct", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...base, id: "ct-1", type: "coin_tray", mode: "make", targetCents: 35 };
    render(<CoinTray activity={act} reducedMotion onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("add-coin-quarter"));
    await user.click(screen.getByTestId("add-coin-dime"));
    await user.click(screen.getByTestId("add-coin-penny"));
    expect(screen.getByTestId("coin-running-total")).toHaveTextContent("36¢");
    await user.click(screen.getByTestId("tray-coin-2"));
    expect(screen.getByTestId("coin-running-total")).toHaveTextContent("35¢");
    await user.click(screen.getByTestId("coin-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 35 });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("hides running total at abstract tier", () => {
    const act: Activity = { ...base, id: "ct-2", type: "coin_tray", mode: "make", targetCents: 50, cpa: "abstract" };
    render(<CoinTray activity={act} reducedMotion onAnswer={vi.fn()} cpaLevel="abstract" />);
    expect(screen.queryByTestId("coin-running-total")).not.toBeInTheDocument();
  });
});
