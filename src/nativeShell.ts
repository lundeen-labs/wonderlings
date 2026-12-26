/**
 * Native-only start-up, loaded by main.tsx inside the iOS/Android app and never in a browser.
 * The game fills the screen, so the system status bar is hidden. A failure here must never stop
 * the game from starting, so it is reported and swallowed.
 */
export async function startNativeShell(): Promise<void> {
  try {
    const { StatusBar } = await import("@capacitor/status-bar");
    await StatusBar.hide();
  } catch (error) {
    console.error("Wonderlings: could not hide the status bar", error);
  }
}
