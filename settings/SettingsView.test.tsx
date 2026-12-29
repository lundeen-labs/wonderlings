import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SettingsView, { levelStep } from "./SettingsView";
import { DEFAULT_SETTINGS, type Settings } from "./settings";

function renderView(overrides: Partial<Settings> = {}) {
  const settings: Settings = { ...DEFAULT_SETTINGS, ...overrides };
  const onChange = vi.fn<(next: Settings) => void>();
  const onBack = vi.fn<() => void>();
  render(<SettingsView settings={settings} onChange={onChange} onBack={onBack} />);
  return { settings, onChange, onBack };
}

describe("SettingsView", () => {
  it("offers Play animations only on a device that asks for less motion", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(next: Settings) => void>();
    const { unmount } = render(<SettingsView settings={DEFAULT_SETTINGS} onChange={onChange} onBack={vi.fn()} />);
    expect(screen.queryByTestId("toggle-play-motion")).not.toBeInTheDocument();
    unmount();
    render(<SettingsView settings={{ ...DEFAULT_SETTINGS, playMotion: false }} onChange={onChange} onBack={vi.fn()} deviceReducesMotion />);
    await user.click(screen.getByTestId("toggle-play-motion"));
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, playMotion: true });
  });

  it("reflects aria-checked from props", () => {
    renderView({ calmMode: true, reducedMotion: false, audio: true, bypassLocks: false });
    expect(screen.getByTestId("toggle-calm")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByTestId("toggle-reduced-motion")).toHaveAttribute("aria-checked", "false");
    expect(screen.getByTestId("toggle-audio")).toHaveAttribute("aria-checked", "true");
  });

  it("toggling Calm mode calls onChange with calmMode flipped", async () => {
    const user = userEvent.setup();
    const { onChange } = renderView({ calmMode: false });
    await user.click(screen.getByTestId("toggle-calm"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, calmMode: true });
  });

  it("toggling Reduce motion calls onChange with reducedMotion flipped", async () => {
    const user = userEvent.setup();
    const { onChange } = renderView({ reducedMotion: false });
    await user.click(screen.getByTestId("toggle-reduced-motion"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, reducedMotion: true });
  });

  it("toggling Sound calls onChange with audio flipped", async () => {
    const user = userEvent.setup();
    // audio defaults true; flipping should produce audio: false.
    const { onChange } = renderView({ audio: true });
    await user.click(screen.getByTestId("toggle-audio"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith({ ...DEFAULT_SETTINGS, audio: false });
  });

  it("hides the unlock toggle while every area is always open", () => {
    renderView({ bypassLocks: false }); // even a saved "locked" setting shows no toggle
    expect(screen.queryByTestId("toggle-bypass-locks")).toBeNull(); // ALL_AREAS_OPEN makes it meaningless
  });

  it("flips only the targeted field, preserving the others", async () => {
    const user = userEvent.setup();
    const { onChange } = renderView({ calmMode: true, reducedMotion: true, audio: false, bypassLocks: false });
    await user.click(screen.getByTestId("toggle-audio"));
    expect(onChange).toHaveBeenCalledWith({ calmMode: true, reducedMotion: true, audio: true, bypassLocks: false, placementDone: false, playMotion: false, volume: 0.6, music: true, musicVolume: 0.6, effects: true, effectsVolume: 0.8 });
  });

  it("Back/Done calls onBack", async () => {
    const user = userEvent.setup();
    const { onBack } = renderView();
    const back = screen.getByTestId("settings-back");
    expect(back).toHaveAccessibleName(/back|done/i);
    await user.click(back);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("shows visible labels for each control", () => {
    renderView();
    expect(screen.getByText("Calm mode")).toBeInTheDocument();
    expect(screen.getByText("Reduce motion")).toBeInTheDocument();
    expect(screen.getByText("Sound")).toBeInTheDocument();
    expect(screen.queryByText("Unlock all worlds")).toBeNull(); // every area is always open, so no toggle
  });

  it("hides the Sound toggle when sound is unavailable (audio feature off)", () => {
    const onChange = vi.fn<(next: Settings) => void>();
    render(
      <SettingsView settings={DEFAULT_SETTINGS} onChange={onChange} onBack={() => {}} soundAvailable={false} />,
    );
    expect(screen.queryByTestId("toggle-audio")).not.toBeInTheDocument();
    expect(screen.getByTestId("toggle-calm")).toBeInTheDocument();
  });

  it("hides the Music and Sound effects rows while the soundscape is not available", () => {
    renderView();
    expect(screen.queryByTestId("toggle-music")).toBeNull();
    expect(screen.queryByTestId("toggle-effects")).toBeNull();
  });

  it("turns music and effects on and off separately from the narration, with a preview of each", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(next: Settings) => void>();
    const onPreview = vi.fn();
    const { rerender } = render(<SettingsView settings={DEFAULT_SETTINGS} onChange={onChange} onBack={vi.fn()} soundscapeAvailable onPreview={onPreview} />);
    expect(screen.getByTestId("toggle-music")).toHaveAttribute("aria-checked", "true");
    expect(screen.getByText("Music and nature sounds")).toBeInTheDocument();
    await user.click(screen.getByTestId("toggle-music"));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, music: false });
    expect(onPreview).not.toHaveBeenCalled(); // switched off: nothing to hear
    await user.click(screen.getByTestId("toggle-effects"));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, effects: false });
    rerender(<SettingsView settings={{ ...DEFAULT_SETTINGS, music: false }} onChange={onChange} onBack={vi.fn()} soundscapeAvailable onPreview={onPreview} />);
    expect(screen.getByTestId("music-level")).toHaveTextContent("Off");
    expect(screen.getByTestId("music-louder")).toBeDisabled();
    await user.click(screen.getByTestId("toggle-music"));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, music: true });
    expect(onPreview).toHaveBeenLastCalledWith("music", DEFAULT_SETTINGS.musicVolume); // the level travels with the preview
  });

  it("steps each level through five steps with words, and previews the new level", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn<(next: Settings) => void>();
    const onPreview = vi.fn();
    render(<SettingsView settings={DEFAULT_SETTINGS} onChange={onChange} onBack={vi.fn()} soundscapeAvailable onPreview={onPreview} />);
    expect(screen.getByTestId("music-level")).toHaveTextContent("3 of 5"); // 60%
    expect(screen.getByTestId("effects-level")).toHaveTextContent("4 of 5"); // 80%
    await user.click(screen.getByTestId("music-louder"));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, musicVolume: 0.8 });
    expect(onPreview).toHaveBeenLastCalledWith("music", 0.8);
    await user.click(screen.getByTestId("effects-quieter"));
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_SETTINGS, effectsVolume: 0.6 });
    expect(onPreview).toHaveBeenLastCalledWith("effects", 0.6);
    expect(levelStep(0.2)).toBe(1);
    expect(levelStep(1)).toBe(5);
    expect(levelStep(0)).toBe(1);
  });

  it("rests both rows while the master Sound is off, and says why", () => {
    render(<SettingsView settings={{ ...DEFAULT_SETTINGS, audio: false }} onChange={vi.fn()} onBack={vi.fn()} soundscapeAvailable />);
    expect(screen.getByTestId("toggle-music")).toBeDisabled();
    expect(screen.getByTestId("toggle-effects")).toBeDisabled();
    expect(screen.getByTestId("toggle-music")).toHaveAttribute("aria-checked", "false");
    expect(screen.getAllByText("Turn Sound on first.")).toHaveLength(2);
    expect(screen.getByTestId("effects-quieter")).toBeDisabled();
  });
});
