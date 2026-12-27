import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AddChildView from "./AddChildView";

function setup() {
  const onSave = vi.fn(async () => "child-3");
  const onDone = vi.fn();
  const onCancel = vi.fn();
  render(<AddChildView onSave={onSave} onDone={onDone} onCancel={onCancel} />);
  return { onSave, onDone, onCancel };
}

function enterName(text: string) {
  fireEvent.change(screen.getByTestId("name-input"), { target: { value: text } });
  fireEvent.click(screen.getByTestId("name-save"));
}

describe("AddChildView", () => {
  it("keeps the name rule: a refused name never reaches the grade step", () => {
    const { onSave } = setup();
    enterName("Mia2");
    expect(screen.getByTestId("name-problem").textContent).not.toBe("");
    expect(screen.queryByTestId("grade-view")).not.toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it("saves the name with not sure, then asks whether to play now", async () => {
    const { onSave, onDone } = setup();
    enterName("  Leo ");
    expect(screen.getByRole("heading", { name: "Which grade is Leo in?" })).toBeInTheDocument();
    expect(screen.getAllByRole("button").filter((b) => b.dataset.testid?.startsWith("grade-") && b.dataset.testid !== "grade-skip")).toHaveLength(7);
    fireEvent.click(screen.getByTestId("grade-not_sure"));
    expect(onSave).toHaveBeenCalledWith({ name: "Leo", audio: null, grade: "not_sure" });
    await waitFor(() => expect(screen.getByTestId("add-child-done")).toHaveTextContent("Play now as Leo?"));
    fireEvent.click(screen.getByTestId("add-child-play"));
    expect(onDone).toHaveBeenCalledWith(true, "child-3"); // the id the save gave, not a guess from the list
  });

  it("goes back from the grade to the name, and cancels from the name", () => {
    const { onCancel } = setup();
    enterName("Ana");
    fireEvent.click(screen.getByTestId("grade-skip"));
    expect(screen.getByTestId("name-view")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("name-skip"));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
