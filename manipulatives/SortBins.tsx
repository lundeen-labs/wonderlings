/**
 * Toucan Treetops' sort bins. A sort: the child moves every piece of the pile into the canopy basket
 * with its picture and word, then sets each basket's fruit tile to how many it holds (K.MD.3). A
 * match: one berry (or mango) into each hungry chick's nest, then the tile to how many were given
 * (one-to-one, K.CC.4a). Done grades the baskets and the counts together.
 *
 * CPA tiers: concrete and pictorial both render story pieces, woven baskets, and hungry chicks; the
 * abstract tier has no sentence of its own here, so it plays the same board.
 */

import { useRef, useState } from "react";
import type { RendererProps } from "../player/kernel";
import { useInteraction } from "../interaction/useInteraction";
import { binsWidth, buildSortBinsScene } from "../scenes/sortBinsScene";
import { pieceOfEntity } from "../scenes/patternStripScene";
import Stage from "../game/Stage";
import DoneButton from "../game/DoneButton";
import FruitCounter from "../game/FruitCounter";
import { Canopy } from "../game/treetops";
import { treetopSkin } from "../game/treetopsStory";
import { expectedCounts, PIECE_WORDS } from "../core/treetops";
import type { CpaLevel } from "../core/types";

export default function SortBins(props: RendererProps) {
  const level = props.cpaLevel ?? props.activity.cpa;
  return (
    <div data-testid="sort-bins" data-tier={level}>
      <SortBoard key={level} {...props} level={level === "abstract" ? "pictorial" : level} />
    </div>
  );
}

function SortBoard({ activity, reducedMotion, calmMode, celebrating, onUntouchedDone, bigCelebration, demonstrating, onAnswer, onSceneEvent, hintHighlight, level }: RendererProps & { level: CpaLevel }) {
  const asked = activity.type === "sort_bins" ? expectedCounts(activity).length : 0;
  const [counts, setCounts] = useState<(number | null)[]>(() => Array.from({ length: asked }, () => null));
  const countsRef = useRef(counts);
  countsRef.current = counts;
  const interaction = useInteraction(() => buildSortBinsScene(activity, level, () => countsRef.current), onAnswer, { reducedMotion, calmMode, onEvent: onSceneEvent });
  if (activity.type !== "sort_bins") return null;
  const width = binsWidth(activity);
  const ys = [...interaction.scene.snaps.map((s) => s.pos.y + (s.size?.h ?? 0) / 2), ...[...interaction.scene.entities.values()].map((e) => e.pos.y + 30)];
  const bottom = Math.max(...ys) + 16;
  const kindMany = (k: (typeof activity.bins)[number]) => PIECE_WORDS[k].many;
  // The hint names "bin-0"; the scene's basket ids also carry their kind ("bin-0-mango").
  const aliases = Object.fromEntries(interaction.scene.snaps.map((s) => [s.id.split("-").slice(0, 2).join("-"), [s.id]]));
  const setCount = (i: number, v: number) => setCounts((c) => c.map((x, j) => (j === i ? v : x)));
  const touched = interaction.touched || counts.some((c) => c !== null);
  const isSky = activity.place === "cloud_meadow";
  const label = isSky
    ? activity.mode === "sort"
      ? `Bluebell's sky treasures and cloud baskets: ${activity.bins.map(kindMany).join(", ")}`
      : `Bluebell's sky treasures and ${activity.bins.length} cloud baskets`
    : activity.mode === "sort"
      ? `Palette's pile and the baskets: ${activity.bins.map(kindMany).join(", ")}`
      : `Palette's pile and ${activity.bins.length} hungry chicks`;
  return (
    <>
      {/* The board and its fruit tiles: tiles under the board, or beside it on a sideways phone (short screen). */}
      <div className="flex flex-col short:flex-row short:items-center short:gap-2">
      <div className="min-w-0 short:flex-1">
      <Stage
        interaction={interaction}
        activity={activity}
        reducedMotion={reducedMotion}
        calmMode={calmMode}
        celebrating={celebrating}
        bigCelebration={bigCelebration}
        demonstrating={demonstrating}
        tier="concrete"
        hintHighlight={hintHighlight}
        snapAliases={aliases}
        label={label}
        pieceSkin={(e) => (isSky ? "raindrop" : treetopSkin(pieceOfEntity(e) ?? activity.bins[0], level))}
        decor={
          isSky ? (
            <rect x={-16} y={-8} width={width + 32} height={bottom + 8} rx={28} fill="#F0F9FF" fillOpacity={0.38} stroke="#2B4C7E" strokeWidth={3} />
          ) : (
            <Canopy x={-24} y={-12} w={width + 48} h={bottom + 12} pictorial={false} />
          )
        }
        decorBounds={{ x: -28, y: -16, w: width + 56, h: bottom + 20 }}
      />
      </div>
      {/* How many: one fruit tile per basket (a sort), or one for the chicks (a match), in the baskets' order. */}
      <div data-testid="sort-counts" className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 short:flex-col short:flex-nowrap short:gap-1 short:pt-0">
        {activity.mode === "sort" ? (
          activity.bins.map((kind, i) => (
            <FruitCounter
              key={kind}
              testId={String(i)}
              piece={kind}
              value={counts[i] ?? null}
              max={activity.items.length}
              onChange={(v) => setCount(i, v)}
              pictorial={false}
              label={`How many ${kindMany(kind)} in the ${kindMany(kind)} basket?`}
              disabled={celebrating}
            />
          ))
        ) : (
          <div className="flex items-center gap-3 short:flex-col short:gap-1">
            <span className="text-lg font-black text-jg-ink short:text-base" aria-hidden="true">
              Chicks fed:
            </span>
            <FruitCounter
              testId="0"
              piece={activity.bins[0]}
              value={counts[0] ?? null}
              max={activity.items.length}
              onChange={(v) => setCount(0, v)}
              pictorial={false}
              label={`How many ${kindMany(activity.bins[0])} did the chicks get?`}
              disabled={celebrating}
            />
          </div>
        )}
      </div>
      </div>
      <DoneButton testId="sort-done" onClick={touched || !onUntouchedDone ? interaction.commit : onUntouchedDone} disabled={celebrating} />
    </>
  );
}
