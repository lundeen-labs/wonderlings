/**
 * Stateful coordinator binding a living landscape painting and its resident cast animals into one
 * calm reactive ecosystem: each resident runs its own independent `AnimalBrain` autonomous behavior
 * loop while responding smoothly to hover/focus/tap interactions.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { CharacterState } from "../characters/types";
import { type AnimalBrain, acknowledgePlayer, createAnimalBrain, stepAnimalBrain } from "./animalBehavior";
import { biomeFor, computeAmbientGust } from "./biomes";
import { type DisturbanceSource, reactionForDisturbance, type WorldRipple } from "./habitat";

export interface HabitatResident {
  readonly id: string;
  readonly u: number;
  readonly v: number;
}

export interface ActiveReaction {
  readonly state: CharacterState;
  readonly pulse: number;
  readonly until: number;
}

const MAX_RIPPLES = 4;
const RIPPLE_TTL_MS = 2200;
const REACTION_MS = 2200;
const GLOBAL_AUTONOMOUS_COOLDOWN_MS = 7000;

export function useHabitatInteraction(biomeId: string, residents: readonly HabitatResident[], still: boolean) {
  const ripplesRef = useRef<WorldRipple[]>([]);
  const gustRef = useRef(0);
  const residentsRef = useRef(residents);
  residentsRef.current = residents;
  const brainsRef = useRef<Record<string, AnimalBrain>>({});
  const reactionsRef = useRef<Readonly<Record<string, ActiveReaction>>>({});
  const lastAutonomousAtRef = useRef(0);
  const nextRippleId = useRef(1);
  const pulseCounter = useRef(1);
  const [gust, setGust] = useState(gustRef.current);
  const [phase, setPhase] = useState(0);
  const [reactions, setReactions] = useState<Readonly<Record<string, ActiveReaction>>>({});
  reactionsRef.current = reactions;

  const emitRipple = useCallback((u: number, v: number, strength: number, now: number) => {
    const fresh: WorldRipple = {
      id: nextRippleId.current++,
      u: Math.max(0, Math.min(1, u)),
      v: Math.max(0, Math.min(1, v)),
      startedAtMs: now,
      strength: Math.max(0.1, Math.min(1.2, strength)),
    };
    const alive = ripplesRef.current.filter((r) => now - r.startedAtMs < RIPPLE_TTL_MS);
    ripplesRef.current = [...alive.slice(-(MAX_RIPPLES - 1)), fresh];
  }, []);

  const emitDisturbance = useCallback(
    (u: number, v: number, source: DisturbanceSource, targetAnimalId?: string) => {
      if (still) return;
      const now = performance.now();
      emitRipple(u, v, source === "gust" ? 0.65 : 1.0, now);
      if (source === "gust") gustRef.current = Math.min(0.65, biomeFor(biomeId).windGustAmp);
      else gustRef.current = Math.min(0.65, gustRef.current + 0.18);
      if (residentsRef.current.length === 0) return;
      setGust(gustRef.current);

      const updates: Record<string, ActiveReaction> = {};
      for (const r of residentsRef.current) {
        if (targetAnimalId && source === "animal" && r.id !== targetAnimalId) continue;
        const dist = targetAnimalId === r.id ? 0 : Math.hypot(u - r.u, v - r.v);
        const rx = reactionForDisturbance(r.id, biomeId, dist, source);
        if (!rx) continue;
        const curBrain = brainsRef.current[r.id] ?? createAnimalBrain(r.id, now);
        const ack = acknowledgePlayer(curBrain, now);
        brainsRef.current[r.id] = ack.brain;
        const nextState = source === "animal" ? ack.action : rx.state;
        updates[r.id] = { state: nextState, pulse: pulseCounter.current++, until: now + REACTION_MS };
        if (source === "tap" && rx.rippleStrength > 0.4 && dist > 0.05) {
          emitRipple(r.u, r.v, rx.rippleStrength, now + 90);
        }
      }
      if (Object.keys(updates).length > 0) {
        setReactions((prev) => ({ ...prev, ...updates }));
      }
    },
    [biomeId, emitRipple, still],
  );

  // Per-animal autonomous AI scheduler (~6 Hz tick when active, zero timers when reduced motion/calm).
  useEffect(() => {
    if (still) {
      ripplesRef.current = [];
      brainsRef.current = {};
      setReactions((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      gustRef.current = 0;
      setGust((prev) => (prev === 0 ? prev : 0));
      return;
    }
    const climate = biomeFor(biomeId);
    const startNow = performance.now();
    for (const r of residentsRef.current) {
      if (!brainsRef.current[r.id]) brainsRef.current[r.id] = createAnimalBrain(r.id, startNow);
    }

    const timer = window.setInterval(() => {
      const now = performance.now();
      const tSec = now / 1000;
      const baseGust = computeAmbientGust(climate, tSec);
      gustRef.current = gustRef.current * 0.82 + baseGust * 0.18;

      if (residentsRef.current.length > 0) {
        setGust(gustRef.current);
        setPhase(tSec);

        const next: Record<string, ActiveReaction> = {};
        let changed = false;
        const activeSnapshot = reactionsRef.current;

        for (const [k, val] of Object.entries(activeSnapshot)) {
          if (val.until > now) next[k] = val;
          else changed = true;
        }

        const canAutonomous =
          now - lastAutonomousAtRef.current >= GLOBAL_AUTONOMOUS_COOLDOWN_MS && Object.keys(next).length === 0;
        let triggered = false;
        for (const r of residentsRef.current) {
          const curBrain = brainsRef.current[r.id] ?? createAnimalBrain(r.id, now);
          const isBusy = Boolean(next[r.id]) || !canAutonomous || triggered;
          const res = stepAnimalBrain(curBrain, now, isBusy);
          brainsRef.current[r.id] = res.brain;
          if (res.action) {
            next[r.id] = { state: res.action, pulse: pulseCounter.current++, until: now + REACTION_MS };
            lastAutonomousAtRef.current = now;
            triggered = true;
            changed = true;
          }
        }

        if (changed) {
          setReactions(next);
        }
      }
    }, 160);
    return () => window.clearInterval(timer);
  }, [biomeId, emitDisturbance, still]);

  return { ripplesRef, gustRef, gust, phase, reactions, emitDisturbance };
}
