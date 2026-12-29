import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ClockTime from "./ClockTime";
import type { Activity } from "../core/types";
import { gradeAnswer, type Answer } from "../player/kernel";

const base = { skills: ["time.read"], cpa: "concrete" as const, promptAudio: "a" };

describe("ClockTime", () => {
  it("read mode commits { kind: 'time', hour, minute } matching gradeAnswer", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...base, id: "clk-1", type: "clock_time", mode: "read", hour: 2, minute: 15 };
    render(<ClockTime activity={act} reducedMotion onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("clock-plus-1h"));
    await user.click(screen.getByTestId("clock-plus-1h"));
    await user.click(screen.getByTestId("clock-plus-5m"));
    await user.click(screen.getByTestId("clock-plus-5m"));
    await user.click(screen.getByTestId("clock-plus-5m"));
    expect(screen.getByTestId("clock-readout")).toHaveTextContent("2:15");
    await user.click(screen.getByTestId("clock-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "time", hour: 2, minute: 15 });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("set mode supports clicking an hour marker on the analog face", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = { ...base, id: "clk-2", type: "clock_time", mode: "set", hour: 4, minute: 1 };
    render(<ClockTime activity={act} reducedMotion onAnswer={onAnswer} />);

    await user.click(screen.getByTestId("clock-hour-4"));
    await user.click(screen.getByTestId("clock-plus-1m"));
    await user.click(screen.getByTestId("clock-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "time", hour: 4, minute: 1 });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });

  it("elapsed mode commits elapsed minutes as { kind: 'count', value }", async () => {
    const user = userEvent.setup();
    const onAnswer = vi.fn<(a: Answer) => void>();
    const act: Activity = {
      ...base,
      id: "clk-3",
      type: "clock_time",
      mode: "elapsed",
      hour: 1,
      minute: 10,
      endHour: 1,
      endMinute: 30,
      elapsedMinutes: 20,
    };
    render(<ClockTime activity={act} reducedMotion onAnswer={onAnswer} />);
    await user.click(screen.getByTestId("clock-elapsed-plus-15"));
    await user.click(screen.getByTestId("clock-elapsed-plus-5"));
    await user.click(screen.getByTestId("clock-done"));
    expect(onAnswer).toHaveBeenCalledWith({ kind: "count", value: 20 });
    expect(gradeAnswer(act, onAnswer.mock.calls[0][0]).correct).toBe(true);
  });
});
