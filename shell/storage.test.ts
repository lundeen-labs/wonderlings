import { afterEach, describe, expect, it, vi } from "vitest";
import { requestPersistentStorage } from "./storage";

const originalStorage = navigator.storage;

function setStorage(value: unknown) {
  Object.defineProperty(navigator, "storage", { configurable: true, value });
}

afterEach(() => {
  setStorage(originalStorage);
});

describe("requestPersistentStorage", () => {
  it("returns true when storage persistence is granted", async () => {
    const persist = vi.fn(async () => true);
    setStorage({ persist });
    expect(await requestPersistentStorage()).toBe(true);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it("returns false when storage persistence is denied", async () => {
    setStorage({ persist: vi.fn(async () => false) });
    expect(await requestPersistentStorage()).toBe(false);
  });

  it("returns false when persist is missing or rejects", async () => {
    setStorage(undefined);
    expect(await requestPersistentStorage()).toBe(false);

    setStorage({
      persist: vi.fn(async () => {
        throw new Error("blocked");
      }),
    });
    expect(await requestPersistentStorage()).toBe(false);
  });
});
