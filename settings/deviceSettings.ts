import type { IDBPDatabase } from "idb";
import type { WonderlingsDB } from "../persistence/db";
import { getSetting } from "../persistence/db";
import { loadSettings, parseSettings, SETTINGS_KEY, saveSettings, type Settings } from "./settings";

/**
 * Sound is the device's, the rest is the child's. Two children on one tablet share its volume, while calm mode,
 * motion, the warm-up flag and the story memory stay with each child. Which keys are device-wide is this one list,
 * so moving a setting between the two is a one-line change (calm mode and motion per child is Tyler's call).
 *
 * The device's sound settings live in the device database ("mathlings") under device/"deviceSettings". An install
 * from before child profiles has none: they are copied once from child 1's `settings/appSettings`, and that row is
 * left exactly as it was, so an older build still finds its values.
 */
export const DEVICE_KEYS = ["audio", "volume", "music", "musicVolume", "effects", "effectsVolume"] as const;

/** The device-wide part of the settings. */
export type DeviceSettings = Pick<Settings, (typeof DEVICE_KEYS)[number]>;

/** The device-store key of the sound settings. */
const DEVICE_SETTINGS_KEY = "deviceSettings";

/** The device-wide keys of a full settings object. */
export function pickDevice(s: Settings): DeviceSettings {
  return Object.fromEntries(DEVICE_KEYS.map((k) => [k, s[k]])) as DeviceSettings;
}

/**
 * Read the device's sound settings, copying them from child 1's settings the first time. Input: the device
 * database (which is child 1's). Returns valid values (defaults for anything missing or out of range).
 */
export async function loadDeviceSettings(device: IDBPDatabase<WonderlingsDB>): Promise<DeviceSettings> {
  const saved = await device.get("device", DEVICE_SETTINGS_KEY);
  if (saved !== undefined) return pickDevice(parseSettings(saved));
  const copied = pickDevice(await loadSettings(device)); // child 1's values, read only
  await device.put("device", copied, DEVICE_SETTINGS_KEY);
  return copied;
}

/** One child's full settings: the child's own record with the device's sound on top. */
export async function loadChildSettings(device: IDBPDatabase<WonderlingsDB>, child: IDBPDatabase<WonderlingsDB>): Promise<Settings> {
  return { ...(await loadSettings(child)), ...(await loadDeviceSettings(device)) };
}

/**
 * Save the settings: the sound keys for the device, the whole record for the child (its sound keys are kept in the
 * child's record too, so an older build reading child 1 still finds them; the device's values win on load).
 */
export async function saveChildSettings(device: IDBPDatabase<WonderlingsDB>, child: IDBPDatabase<WonderlingsDB>, s: Settings): Promise<void> {
  await device.put("device", pickDevice(s), DEVICE_SETTINGS_KEY);
  await saveSettings(child, s);
}

/**
 * After a one-child backup (v1 to v3) is restored into a child, bring the file's sound settings back too: they landed
 * in that child's `appSettings`, which the device's sound would otherwise outrank. Does nothing when the restored
 * record has no sound key, so a file without settings keeps the device's sound. Input: the device database and the
 * restored child's database.
 */
export async function adoptRestoredSound(device: IDBPDatabase<WonderlingsDB>, child: IDBPDatabase<WonderlingsDB>): Promise<void> {
  const raw = await getSetting(child, SETTINGS_KEY);
  if (!raw || typeof raw !== "object" || !DEVICE_KEYS.some((k) => k in raw)) return;
  await device.put("device", pickDevice(parseSettings(raw)), DEVICE_SETTINGS_KEY);
}
