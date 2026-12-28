import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InstallAppButton } from "./InstallAppButton";
import type { BeforeInstallPromptEvent } from "./usePwaInstall";

function makeInstallEvent(outcome: "accepted" | "dismissed" = "accepted") {
  const prompt = vi.fn(async () => {});
  const event = new Event("beforeinstallprompt", { cancelable: true }) as BeforeInstallPromptEvent;
  event.prompt = prompt;
  event.userChoice = Promise.resolve({ outcome });
  return { event, prompt };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("InstallAppButton", () => {
  it("stays hidden until beforeinstallprompt fires, prompts on click, and hides after install", async () => {
    render(<InstallAppButton />);
    expect(screen.queryByTestId("install-app-button")).toBeNull();

    const { event, prompt } = makeInstallEvent("accepted");
    act(() => {
      window.dispatchEvent(event);
    });
    expect(event.defaultPrevented).toBe(true);

    const btn = screen.getByTestId("install-app-button");
    expect(btn).toHaveAccessibleName("Install Wonderlings app");
    await userEvent.setup().click(btn);
    expect(prompt).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("install-app-button")).toBeNull();
  });

  it("hides when appinstalled fires", () => {
    render(<InstallAppButton compact />);
    const { event } = makeInstallEvent("dismissed");
    act(() => {
      window.dispatchEvent(event);
    });
    expect(screen.getByTestId("install-app-button")).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(screen.queryByTestId("install-app-button")).toBeNull();
  });

  it("stays hidden when already running in standalone mode", () => {
    const original = window.matchMedia;
    window.matchMedia = ((q: string) => ({
      matches: q.includes("standalone"),
      media: q,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })) as typeof window.matchMedia;
    try {
      render(<InstallAppButton />);
      const { event } = makeInstallEvent("accepted");
      act(() => {
        window.dispatchEvent(event);
      });
      expect(screen.queryByTestId("install-app-button")).toBeNull();
    } finally {
      window.matchMedia = original;
    }
  });
});
