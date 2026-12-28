/**
 * Requests durable on-device storage so browsers do not silently evict local child progress.
 * Safe no-op when the StorageManager API is unavailable or declines.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    const persist = navigator.storage?.persist;
    if (typeof persist !== "function") return false;
    return await persist.call(navigator.storage);
  } catch {
    return false;
  }
}
