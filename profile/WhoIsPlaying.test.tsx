import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import WhoIsPlaying from "./WhoIsPlaying";

describe("WhoIsPlaying", () => {
  const kids = [
    { id: "child-1", name: "Mia" },
    { id: "child-2", name: null },
  ];

  it("shows each child's name, or Child 2, and nothing about grade or progress", () => {
    render(<WhoIsPlaying kids={kids} onPick={vi.fn()} speak={false} />);
    expect(screen.getByTestId("who-child-1")).toHaveTextContent("Mia");
    expect(screen.getByTestId("who-child-2")).toHaveTextContent("Child 2");
    const text = screen.getByTestId("who-is-playing").textContent ?? "";
    expect(text).not.toMatch(/grade|level|%|mastered|Kindergarten/i);
  });

  it("picks the child tapped", () => {
    const onPick = vi.fn();
    render(<WhoIsPlaying kids={kids} onPick={onPick} speak={false} />);
    fireEvent.click(screen.getByTestId("who-child-2"));
    expect(onPick).toHaveBeenCalledWith("child-2");
  });

  it("offers a hear button per child only when sound is on", () => {
    const { rerender } = render(<WhoIsPlaying kids={kids} onPick={vi.fn()} speak={false} />);
    expect(screen.queryByTestId("who-hear-child-1")).not.toBeInTheDocument();
    rerender(<WhoIsPlaying kids={kids} onPick={vi.fn()} speak />);
    expect(screen.getByRole("button", { name: "Hear Mia" })).toBeInTheDocument();
  });
});
