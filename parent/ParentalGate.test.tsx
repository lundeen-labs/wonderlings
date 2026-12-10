import { describe, it, expect, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ParentalGate, { GATE_REST_MS, GATE_TRIES } from "./ParentalGate";

/** Read the rendered "What is a × b?" prompt and return the correct product string. */
function correctAnswerFromDom(): string {
  const text = screen.getByTestId("parental-gate").textContent ?? "";
  const m = text.match(/What is (\d+) × (\d+)\?/);
  if (!m) throw new Error(`gate question not found in: ${text}`);
  return String(Number(m[1]) * Number(m[2]));
}

describe("ParentalGate", () => {
  it("calls onPass when the correct answer is submitted", async () => {
    const user = userEvent.setup();
    const onPass = vi.fn();
    const onCancel = vi.fn();
    render(<ParentalGate onPass={onPass} onCancel={onCancel} />);

    await user.type(screen.getByTestId("gate-input"), correctAnswerFromDom());
    await user.click(screen.getByTestId("gate-submit"));

    expect(onPass).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.queryByTestId("gate-error")).toBeNull();
  });

  it("asks beside a gear, with no animal: the grown-ups' gate is no animal's place", () => {
    render(<ParentalGate onPass={vi.fn()} onCancel={vi.fn()} />);
    expect(screen.getByTestId("gate-host")).not.toHaveAttribute("data-animal");
    expect(screen.getByTestId("parental-gate").querySelector('[data-animal], [data-icon="gear"]')?.getAttribute("data-icon")).toBe("gear");
  });

  it("does NOT call onPass on a wrong answer and shows a retry message", async () => {
    const user = userEvent.setup();
    const onPass = vi.fn();
    const onCancel = vi.fn();
    render(<ParentalGate onPass={onPass} onCancel={onCancel} />);

    const wrong = String(Number(correctAnswerFromDom()) + 1);
    await user.type(screen.getByTestId("gate-input"), wrong);
    await user.click(screen.getByTestId("gate-submit"));

    expect(onPass).not.toHaveBeenCalled();
    const err = screen.getByTestId("gate-error");
    expect(err).toBeInTheDocument();
    expect(err).toHaveAttribute("aria-live", "polite");
  });

  it("recovers: a wrong attempt then the correct answer calls onPass", async () => {
    const user = userEvent.setup();
    const onPass = vi.fn();
    render(<ParentalGate onPass={onPass} onCancel={vi.fn()} />);

    const input = screen.getByTestId("gate-input");

    await user.type(input, "0");
    await user.click(screen.getByTestId("gate-submit"));
    expect(onPass).not.toHaveBeenCalled();

    // A miss brings a new question (so answers cannot be tried in turn); answer the new one.
    await user.type(input, correctAnswerFromDom());
    await user.click(screen.getByTestId("gate-submit"));
    expect(onPass).toHaveBeenCalledTimes(1);
  });

  it("calls onCancel when Cancel is pressed", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(<ParentalGate onPass={vi.fn()} onCancel={onCancel} />);

    await user.click(screen.getByTestId("gate-cancel"));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("rests after three wrong answers in a row, then accepts the next right answer", () => {
    vi.useFakeTimers();
    const onPass = vi.fn();
    render(<ParentalGate onPass={onPass} onCancel={vi.fn()} />);
    const input = screen.getByTestId("gate-input");
    for (let i = 0; i < GATE_TRIES; i++) {
      fireEvent.change(input, { target: { value: "0" } });
      fireEvent.click(screen.getByTestId("gate-submit"));
    }
    expect(screen.getByTestId("gate-submit")).toBeDisabled();
    expect(screen.getByTestId("gate-error")).toHaveTextContent("wait half a minute");
    act(() => { vi.advanceTimersByTime(GATE_REST_MS); });
    expect(screen.getByTestId("gate-submit")).not.toBeDisabled();
    fireEvent.change(input, { target: { value: correctAnswerFromDom() } });
    fireEvent.click(screen.getByTestId("gate-submit"));
    expect(onPass).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
