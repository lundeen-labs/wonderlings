import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ErrorBoundary } from "./ErrorBoundary";

function Boom(): never {
  throw new Error("boom");
}

describe("ErrorBoundary", () => {
  it("renders children when healthy", () => {
    render(
      <ErrorBoundary>
        <p>Safe jungle</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText("Safe jungle")).toBeInTheDocument();
  });

  it("renders a calm recovery screen on error and triggers reload", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const onReload = vi.fn();
    try {
      render(
        <ErrorBoundary onReload={onReload}>
          <Boom />
        </ErrorBoundary>,
      );
      expect(screen.getByTestId("error-boundary")).toBeInTheDocument();
      expect(screen.getByText("Oops! Something bumped the jungle.")).toBeInTheDocument();
      await userEvent.setup().click(screen.getByTestId("error-reload"));
      expect(onReload).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
  });
});
