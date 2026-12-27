import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ChildrenCard from "./ChildrenCard";

const kids = [
  { id: "child-1", name: "Mia", grade: null },
  { id: "child-2", name: "Leo", grade: "3" as const },
];

function setup() {
  const props = { onAdd: vi.fn(), onPlayAs: vi.fn(), onChangeGrade: vi.fn() };
  render(<ChildrenCard kids={kids} activeId="child-1" {...props} />);
  return props;
}

describe("ChildrenCard", () => {
  it("lists every child with their grade, the existing child as not picked yet", () => {
    setup();
    expect(screen.getByTestId("child-row-child-1")).toHaveTextContent("Mia");
    expect(screen.getByTestId("child-row-child-1")).toHaveTextContent("Not picked yet");
    expect(screen.getByTestId("child-row-child-2")).toHaveTextContent("3rd grade");
  });

  it("switches to another child and adds a child", () => {
    const { onPlayAs, onAdd } = setup();
    expect(screen.queryByTestId("play-as-child-1")).not.toBeInTheDocument(); // already playing
    fireEvent.click(screen.getByTestId("play-as-child-2"));
    expect(onPlayAs).toHaveBeenCalledWith("child-2");
    fireEvent.click(screen.getByTestId("add-child"));
    expect(onAdd).toHaveBeenCalledOnce();
  });

  it("changes a child's grade with the grade buttons", () => {
    const { onChangeGrade } = setup();
    fireEvent.click(screen.getByTestId("change-grade-child-1"));
    fireEvent.click(screen.getByTestId("grade-K"));
    expect(onChangeGrade).toHaveBeenCalledWith("child-1", "K");
    expect(screen.getByTestId("child-row-child-1")).toBeInTheDocument(); // back to the list
  });

  it("has no control that deletes a child", () => {
    setup();
    expect(screen.queryAllByRole("button").filter((b) => /delete|remove/i.test(b.textContent ?? ""))).toEqual([]);
  });
});
