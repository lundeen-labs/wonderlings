import "fake-indexeddb/auto";
import { describe, it, expect, beforeEach } from "vitest";
import { deleteDB } from "idb";
import { openWonderlingsDB, getSetting, putSetting } from "../persistence/db";
import { addChild, openChildDB } from "../persistence/children";
import { DEFAULT_SETTINGS, SETTINGS_KEY } from "./settings";
import { importSnapshot } from "../persistence/transfer";
import { adoptRestoredSound, DEVICE_KEYS, loadChildSettings, loadDeviceSettings, saveChildSettings } from "./deviceSettings";

beforeEach(async () => {
  for (const name of ["mathlings", "mathlings.child.child-2"]) await deleteDB(name);
});

describe("settings/deviceSettings", () => {
  it("lists exactly the six sound keys as device-wide", () => {
    expect([...DEVICE_KEYS]).toEqual(["audio", "volume", "music", "musicVolume", "effects", "effectsVolume"]);
  });

  it("copies the sound keys from child 1 once and leaves child 1's record unchanged", async () => {
    const device = await openWonderlingsDB();
    const old = { calmMode: true, reducedMotion: false, audio: false, volume: 0.3, extra: "kept" };
    await putSetting(device, SETTINGS_KEY, old);
    const sound = await loadDeviceSettings(device);
    expect(sound).toMatchObject({ audio: false, volume: 0.3, music: true });
    expect(await getSetting(device, SETTINGS_KEY)).toEqual(old); // untouched
    await putSetting(device, SETTINGS_KEY, { ...old, volume: 0.9 }); // a later change in child 1's record...
    expect((await loadDeviceSettings(device)).volume).toBe(0.3); // ...no longer moves the device's copy
    device.close();
  });

  it("keeps calm mode per child and shares the volume between children", async () => {
    const device = await openWonderlingsDB();
    const child2 = await openChildDB(await addChild(device));
    await saveChildSettings(device, device, { ...DEFAULT_SETTINGS, calmMode: true, volume: 0.2 });
    await saveChildSettings(device, child2, { ...(await loadChildSettings(device, child2)), calmMode: false, volume: 0.8 });
    const one = await loadChildSettings(device, device);
    const two = await loadChildSettings(device, child2);
    expect(one.calmMode).toBe(true);
    expect(two.calmMode).toBe(false);
    expect(one.volume).toBe(0.8); // one volume for the device
    expect(two.volume).toBe(0.8);
    child2.close();
    device.close();
  });

  it("keeps keys in a child's record that this build does not know", async () => {
    const device = await openWonderlingsDB();
    await putSetting(device, SETTINGS_KEY, { ...DEFAULT_SETTINGS, laterKey: 1 });
    await saveChildSettings(device, device, { ...DEFAULT_SETTINGS, calmMode: true });
    expect(await getSetting(device, SETTINGS_KEY)).toMatchObject({ laterKey: 1, calmMode: true });
    device.close();
  });
  it("brings an older backup's volume back on restore, and keeps the device's when the file has none", async () => {
    const device = await openWonderlingsDB();
    await putSetting(device, SETTINGS_KEY, { ...DEFAULT_SETTINGS, volume: 0.3 });
    await loadDeviceSettings(device); // first boot copies 0.3 to the device
    const file = { version: 3, mastery: [], facts: [], collection: [], attempts: [], rewardsOwned: [], choices: [], settings: [{ key: SETTINGS_KEY, value: { ...DEFAULT_SETTINGS, volume: 0.9 } }] };
    await importSnapshot(device, file);
    await adoptRestoredSound(device, device);
    expect((await loadChildSettings(device, device)).volume).toBe(0.9);
    await importSnapshot(device, { ...file, settings: [] }); // a file with no settings
    await adoptRestoredSound(device, device);
    expect((await loadChildSettings(device, device)).volume).toBe(0.9); // the device's sound stays
    device.close();
  });
});
