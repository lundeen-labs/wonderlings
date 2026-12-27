import type { Activity, ActivityType } from "../core/types";

/**
 * The fewest items a kind may ship with (docs/curriculum/architecture.md §4: "at least 24 per kind").
 * A kind here is an activity type (`Activity["type"]`): each is one board with its own item family.
 */
export const MIN_ITEMS_PER_KIND = 24;

/**
 * Kinds whose standard allows fewer distinct problems than {@link MIN_ITEMS_PER_KIND}, each with its own floor
 * and the reason (the doc's "except where the range is small"). Every other kind must reach the full floor.
 */
export const SMALL_RANGE_KINDS: Readonly<Partial<Record<ActivityType, { floor: number; reason: string }>>> = {
  make_ten: {
    floor: 9,
    reason: "Make Ten asks for the partner of ten: there are nine of them, 1 + 9 to 9 + 1 (K.OA.4).",
  },
};

/** The items of each kind present in the pool, keyed by activity type. */
export function itemsByKind(items: readonly Activity[]): Map<ActivityType, Activity[]> {
  const kinds = new Map<ActivityType, Activity[]>();
  for (const item of items) {
    const list = kinds.get(item.type);
    if (list) list.push(item);
    else kinds.set(item.type, [item]);
  }
  return kinds;
}

/** This kind's floor: {@link MIN_ITEMS_PER_KIND}, or its small-range floor. */
export function kindFloor(kind: ActivityType): number {
  return SMALL_RANGE_KINDS[kind]?.floor ?? MIN_ITEMS_PER_KIND;
}

/**
 * The per-kind item floor: every kind in the pool has at least its floor of items, or the build fails,
 * naming the kind. Run over the served pool (`CONTENT`), so a kind a child meets is never a thin one.
 */
export function assertKindFloors(items: readonly Activity[]): void {
  for (const [kind, kindItems] of itemsByKind(items)) {
    const floor = kindFloor(kind);
    if (kindItems.length < floor) {
      throw new Error(`Kind ${kind} has ${kindItems.length} items: it needs at least ${floor}`);
    }
  }
}
