/**
 * The grown-up hub's "Play together" section: one card per
 * journey-map station, in map order, each headed by that station's own guide (the animal of its one place) and holding a short
 * everyday maths conversation (see `coplay.ts`). Each card
 * is an `<article>` headed by the region and the activity, with its parts under
 * visible labels, so a screen reader can move card by card and part by part.
 */

import { useId } from "react";
import { Character } from "../game/characters";
import { REGIONS } from "../rewards/catalog";
import { coplayCardFor } from "./coplay";

const PARTS = [
  { key: "talk", label: "Talk about it", icon: "💬" },
  { key: "followUp", label: "Bigger challenge", icon: "⬆️" },
  { key: "builds", label: "What it builds", icon: "🧠" },
  { key: "praise", label: "Words to say", icon: "👏" },
] as const;

export default function CoPlayCards() {
  const uid = useId();
  return (
    <section
      data-testid="coplay"
      aria-labelledby={`${uid}-title`}
      className="mx-auto flex w-full max-w-3xl flex-col gap-4"
    >
      <h2 id={`${uid}-title`} className="jg-plaque m-0 self-center px-6 py-1 text-2xl font-black">
        Play together
      </h2>
      <p className="jg-plaque m-0 px-5 py-3 text-base leading-relaxed">
        A one or two minute maths chat for each part of the map, with things you already have at home.
        Say what your child did (&ldquo;you counted each one&rdquo;) rather than how clever they are.
      </p>
      <ul className="m-0 flex list-none flex-col gap-4 p-0">
        {REGIONS.map((region) => {
          const card = coplayCardFor(region.id);
          if (!card) return null;
          const titleId = `${uid}-${region.id}`;
          return (
            <li key={region.id}>
              <article
                data-testid={`coplay-card-${region.id}`}
                aria-labelledby={titleId}
                className="jg-plaque flex flex-col gap-3 p-5"
              >
                <h3 id={titleId} className="m-0 flex items-center gap-3 text-xl font-black">
                  <span aria-hidden="true" className="-my-3 block shrink-0">
                    <Character animal={region.guide} state="idle" size={60} />
                  </span>
                  <span>
                    {region.name}: {card.title}
                  </span>
                </h3>
                <dl className="m-0 flex flex-col gap-2">
                  {PARTS.map((part) => (
                    <div key={part.key}>
                      <dt className="text-sm font-black uppercase tracking-wide">
                        <span aria-hidden="true">{part.icon} </span>
                        {part.label}
                      </dt>
                      <dd className="m-0 text-base leading-relaxed">{card[part.key]}</dd>
                    </div>
                  ))}
                </dl>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
