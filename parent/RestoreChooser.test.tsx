import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import RestoreChooser from "./RestoreChooser";

const KIDS = [
  { id: "child-1", name: "Mia" },
  { id: "child-2", name: null },
];

describe("parent/RestoreChooser", () => {
  it("asks which child, by name (or Child N), or a new child, and replaces nothing until confirmed", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<RestoreChooser kids={KIDS} onConfirm={onConfirm} onCancel={vi.fn()} />);
    expect(screen.getByRole("heading")).toHaveTextContent("Which child is this backup for?");
    expect(screen.getByTestId("restore-for-child-1")).toHaveTextContent("Mia");
    expect(screen.getByTestId("restore-for-child-2")).toHaveTextContent("Child 2");
    expect(screen.getByTestId("restore-for-new")).toHaveTextContent("A new child");
    await user.click(screen.getByTestId("restore-for-child-1"));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole("heading")).toHaveTextContent("Replace Mia's progress with this backup?");
    expect(screen.getByTestId("restore-confirm")).toHaveTextContent("Yes, replace Mia's progress");
    await user.click(screen.getByTestId("restore-confirm"));
    expect(onConfirm).toHaveBeenCalledWith({ kind: "child", id: "child-1" });
  });

  it("names a new child in the confirm step, and Back returns to the question", async () => {
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<RestoreChooser kids={KIDS} onConfirm={onConfirm} onCancel={vi.fn()} />);
    await user.click(screen.getByTestId("restore-for-new"));
    expect(screen.getByRole("heading")).toHaveTextContent("Add this backup as a new child?");
    await user.click(screen.getByTestId("restore-back"));
    expect(screen.getByTestId("restore-chooser")).toBeInTheDocument();
    await user.click(screen.getByTestId("restore-for-new"));
    await user.click(screen.getByTestId("restore-confirm"));
    expect(onConfirm).toHaveBeenCalledWith({ kind: "new" });
  });

  it("cancels without restoring", async () => {
    const onCancel = vi.fn();
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(<RestoreChooser kids={KIDS} onConfirm={onConfirm} onCancel={onCancel} />);
    await user.click(screen.getByTestId("restore-cancel"));
    expect(onCancel).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
