/**
 * Base-ten blocks — preserves the existing tens/ones drag-to-regroup `Stage` path,
 * AND adds `mode: "hundreds"` (100-flats to 1,000) and `mode: "decimals"` (ones,
 * tenths, hundredths for Grade 5 Starlit Space!).
 */
import { useEffect, useRef, useState } from "react";
import type { Activity } from "../core/types";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { onSceneEvent as subscribeToScene } from "../interaction/scene";
import {
  buildBaseTenScene,
  regroupOnesZone,
  settleBreakZone,
  unitHomesBounds,
  TENS_ZONE,
  ONES_ZONE,
} from "../scenes/baseTenScene";
import type { SceneTier } from "../scenes/tier";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import AbstractPad from "./AbstractPad";
import BoardConfetti from "./BoardConfetti";
import { activitySurfaceStyle } from "../game/environment/EnvironmentSurface";

const SNAP_ALIASES = { "place-value-mat": [TENS_ZONE, ONES_ZONE] } as const;

type BaseTenSpec = Extract<Activity, { type: "base_ten_compose" }>;

export interface BaseTenBlocksProps extends RendererProps {
  testHarness?: boolean;
}

export default function BaseTenBlocks(props: BaseTenBlocksProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  const spec = props.activity.type === "base_ten_compose" ? props.activity : null;
  const mode = spec?.mode ?? "tens_ones";

  return (
    <div data-testid="base-ten" data-tier={level} data-mode={mode}>
      {mode === "decimals" && spec ? (
        <DecimalsBoard {...props} spec={spec} />
      ) : level === "abstract" ? (
        <AbstractPad {...props} />
      ) : mode === "hundreds" && spec ? (
        <HundredsBoard {...props} spec={spec} />
      ) : (
        <BaseTenBoard key={level} {...props} tier={level === "bridge" ? "pictorial" : level} />
      )}
    </div>
  );
}

const STEP_BTN =
  "min-h-14 min-w-14 cursor-pointer rounded-2xl border-[3px] border-[#2B2340] text-2xl font-black text-[#2B2340] shadow-[0_4px_0_#2B2340] transition-transform duration-100 active:translate-y-1 disabled:opacity-40";

function HundredsBoard({
  spec,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
}: BaseTenBlocksProps & { spec: BaseTenSpec }) {
  const [hundreds, setHundreds] = useState(0);
  const [tens, setTens] = useState(0);
  const [ones, setOnes] = useState(0);
  const total = hundreds * 100 + tens * 10 + ones;
  const surface = activitySurfaceStyle(spec);

  return (
    <div data-testid="baseten-hundreds" className="flex flex-col items-center gap-4 px-2 pb-2 text-[#2B2340]">
      <BoardConfetti celebrating={celebrating} bigCelebration={bigCelebration} reducedMotion={reducedMotion} calmMode={calmMode} />
      <div className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A]/90 px-5 py-2 text-2xl font-black tabular-nums backdrop-blur-sm">
        Build {spec.value}
      </div>
      <div className="grid w-full max-w-xl grid-cols-3 gap-3">
        {[
          { label: "Hundreds", count: hundreds, set: setHundreds, max: 10, color: "#56B4E9", test: "hundreds", shape: "h-12 w-12 rounded-md border-2 border-[#2B2340]" },
          { label: "Tens", count: tens, set: setTens, max: 10, color: "#E69F00", test: "tens", shape: "h-12 w-4 rounded-sm border-2 border-[#2B2340]" },
          { label: "Ones", count: ones, set: setOnes, max: 10, color: "#009E73", test: "ones", shape: "h-5 w-5 rounded-sm border-2 border-[#2B2340]" },
        ].map((col) => (
          <div key={col.test} className="flex flex-col items-center gap-2 rounded-3xl border-[3px] p-3" style={surface}>
            <span className="text-base font-black">{col.label}</span>
            <div className="flex min-h-16 flex-wrap items-center justify-center gap-1">
              {Array.from({ length: col.count }, (_, i) => (
                <span key={i} className={col.shape} style={{ background: col.color }} aria-hidden="true" />
              ))}
            </div>
            <span data-testid={`count-${col.test}`} className="text-2xl font-black tabular-nums">{col.count}</span>
            <div className="flex gap-2">
              <button
                type="button"
                data-testid={`minus-${col.test}`}
                aria-label={`Remove one ${col.label.toLowerCase()}`}
                disabled={col.count <= 0 || celebrating}
                onClick={() => col.set((v) => Math.max(0, v - 1))}
                className={STEP_BTN}
                style={{ background: "#FFEBD6" }}
              >
                −
              </button>
              <button
                type="button"
                data-testid={`plus-${col.test}`}
                aria-label={`Add one ${col.label.toLowerCase()}`}
                disabled={col.count >= col.max || celebrating}
                onClick={() => col.set((v) => Math.min(col.max, v + 1))}
                className={STEP_BTN}
                style={{ background: "#E6F4FB" }}
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>
      <div data-testid="baseten-hundreds-total" aria-live="polite" className="rounded-2xl border-[3px] border-[#2B2340] bg-white px-5 py-1.5 text-2xl font-black tabular-nums text-[#0072B2]">
        Total: {total}
      </div>
      <DoneButton
        testId="baseten-done"
        onClick={() => onAnswer({ kind: "compose", hundreds, tens, ones })}
        disabled={celebrating}
      />
    </div>
  );
}

function DecimalsBoard({
  spec,
  reducedMotion,
  calmMode = false,
  celebrating = false,
  bigCelebration = false,
  onAnswer,
}: BaseTenBlocksProps & { spec: BaseTenSpec }) {
  const [ones, setOnes] = useState(0);
  const [tenths, setTenths] = useState(0);
  const [hundredths, setHundredths] = useState(0);
  const total = (ones + tenths * 0.1 + hundredths * 0.01).toFixed(2);
  const surface = activitySurfaceStyle(spec);

  return (
    <div data-testid="baseten-decimals" className="flex flex-col items-center gap-4 px-2 pb-2 text-[#2B2340]">
      <BoardConfetti celebrating={celebrating} bigCelebration={bigCelebration} reducedMotion={reducedMotion} calmMode={calmMode} />
      <div className="rounded-2xl border-[3px] border-[#2B2340] bg-[#FFF07A]/90 px-5 py-2 text-2xl font-black tabular-nums backdrop-blur-sm">
        Build {spec.value}
      </div>
      <div className="grid w-full max-w-xl grid-cols-3 gap-3">
        {[
          { label: "Ones (1)", count: ones, set: setOnes, max: 9, color: "#0072B2", test: "ones", shape: "h-12 w-12 rounded-md border-2 border-[#2B2340]" },
          { label: "Tenths (0.1)", count: tenths, set: setTenths, max: 10, color: "#56B4E9", test: "tenths", shape: "h-12 w-3.5 rounded-sm border-2 border-[#2B2340]" },
          { label: "Hundredths (0.01)", count: hundredths, set: setHundredths, max: 10, color: "#E69F00", test: "hundredths", shape: "h-4 w-4 rounded-sm border-2 border-[#2B2340]" },
        ].map((col) => (
          <div key={col.test} className="flex flex-col items-center gap-2 rounded-3xl border-[3px] p-3" style={surface}>
            <span className="text-center text-sm font-black">{col.label}</span>
            <div className="flex min-h-16 flex-wrap items-center justify-center gap-1">
              {Array.from({ length: col.count }, (_, i) => (
                <span key={i} className={col.shape} style={{ background: col.color }} aria-hidden="true" />
              ))}
            </div>
            <span data-testid={`count-${col.test}`} className="text-2xl font-black tabular-nums">{col.count}</span>
            <div className="flex gap-2">
              <button
                type="button"
                data-testid={`minus-${col.test}`}
                aria-label={`Remove one ${col.label}`}
                disabled={col.count <= 0 || celebrating}
                onClick={() => col.set((v) => Math.max(0, v - 1))}
                className={STEP_BTN}
                style={{ background: "#FFEBD6" }}
              >
                −
              </button>
              <button
                type="button"
                data-testid={`plus-${col.test}`}
                aria-label={`Add one ${col.label}`}
                disabled={col.count >= col.max || celebrating}
                onClick={() => col.set((v) => Math.min(col.max, v + 1))}
                className={STEP_BTN}
                style={{ background: "#E6F4FB" }}
              >
                +
              </button>
            </div>
          </div>
        ))}
      </div>
      <div data-testid="baseten-decimals-total" aria-live="polite" className="rounded-2xl border-[3px] border-[#2B2340] bg-white px-5 py-1.5 text-2xl font-black tabular-nums text-[#0072B2]">
        Total: {total}
      </div>
      <DoneButton
        testId="baseten-done"
        onClick={() => onAnswer({ kind: "compose", tens: 0, ones, tenths, hundredths })}
        disabled={celebrating}
      />
    </div>
  );
}

function BaseTenBoard({
  activity,
  reducedMotion,
  calmMode,
  celebrating,
  onUntouchedDone,
  bigCelebration,
  demonstrating,
  onAnswer,
  onSceneEvent,
  hintHighlight,
  tier,
}: BaseTenBlocksProps & { tier: SceneTier }) {
  const interaction = useInteraction(() => buildBaseTenScene(activity, tier), onAnswer, {
    reducedMotion,
    calmMode,
    onEvent: onSceneEvent,
  });
  const { scene, version } = interaction;

  const oneDropped = useRef(false);
  useEffect(
    () =>
      subscribeToScene(scene, (ev) => {
        if (ev.type === "drop" && ev.snapId === ONES_ZONE && scene.entities.get(ev.entityId)?.kind === "unit") {
          oneDropped.current = true;
        }
      }),
    [scene],
  );
  const [, setRegroupTick] = useState(0);
  useEffect(() => {
    const broke = settleBreakZone(scene, tier) !== null;
    const regrouped = oneDropped.current && regroupOnesZone(scene);
    oneDropped.current = false;
    if (broke || regrouped) setRegroupTick((t) => t + 1);
  }, [scene, version, tier]);

  return (
    <div className="flex flex-col">
      <BoardConfetti celebrating={celebrating} bigCelebration={bigCelebration} reducedMotion={reducedMotion} calmMode={calmMode} />
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        demonstrating={demonstrating}
        tier={tier}
        hintHighlight={hintHighlight}
        snapAliases={SNAP_ALIASES}
        label="Tens zone and ones zone, with bamboo sticks of ten and bamboo shoots to build with"
        snapCaption={(snap) => (snap.id === TENS_ZONE ? "Tens" : snap.id === ONES_ZONE ? "Ones" : undefined)}
        decorBounds={unitHomesBounds()}
      />
      <DoneButton testId="baseten-done" onClick={interaction.touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </div>
  );
}
