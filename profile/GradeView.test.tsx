import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import GradeView from "./GradeView";
import { GRADE_CHOICES, gradeLabel, childLabel } from "./grades";

describe("GradeView", () => {
  it("offers seven grade buttons in words, each at least 56 px tall", () => {
    render(<GradeView onPick={vi.fn()} onSkip={vi.fn()} />);
    const labels = GRADE_CHOICES.map((g) => screen.getByTestId(`grade-${g.value}`));
    expect(labels).toHaveLength(7);
    expect(labels.map((b) => b.textContent)).toEqual(["Kindergarten", "1st grade", "2nd grade", "3rd grade", "4th grade", "5th grade", "Not sure"]);
    for (const b of labels) expect(b.className).toContain("min-h-14"); // 3.5rem = 56 px
  });

  it("hands back the grade tapped, including not sure", () => {
    const onPick = vi.fn();
    render(<GradeView onPick={onPick} onSkip={vi.fn()} />);
    fireEvent.click(screen.getByTestId("grade-not_sure"));
    fireEvent.click(screen.getByTestId("grade-K"));
    expect(onPick.mock.calls).toEqual([["not_sure"], ["K"]]);
  });

  it("marks the grade already picked with a tick and aria-pressed, not colour alone", () => {
    render(<GradeView onPick={vi.fn()} onSkip={vi.fn()} current="3" />);
    expect(screen.getByTestId("grade-3")).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByTestId("grade-3").textContent).toContain("✓");
  });

  it("skips without picking", () => {
    const onSkip = vi.fn();
    render(<GradeView onPick={vi.fn()} onSkip={onSkip} />);
    fireEvent.click(screen.getByTestId("grade-skip"));
    expect(onSkip).toHaveBeenCalledOnce();
  });

  it("words every pick and names a child with no name by position", () => {
    expect(gradeLabel(null)).toBe("Not picked yet");
    expect(gradeLabel("PK")).toBe("Preschool");
    expect(gradeLabel("not_sure")).toBe("Not sure");
    expect(childLabel(null, 1)).toBe("Child 2");
    expect(childLabel("Mia", 0)).toBe("Mia");
  });
});
