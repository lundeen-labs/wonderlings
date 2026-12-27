/**
 * A story moment on the map: the narrator or a place's guide speaks a few short lines, then asks the
 * child to do something (Dora's call and response: "Tap Banana Grove to help!"). The child answers
 * with the big button, which goes straight to the place, or with "Later", which only closes the
 * card. Either way the moment is marked seen and never comes back; nothing is lost by skipping it.
 *
 * A dialog over a dimmed map, with focus on the answer button, so a keyboard or switch user lands
 * on the same choice a finger does. Words are short and every one can be narrated.
 */

import { useEffect, useRef } from "react";
import { speakText, stopSpeaking } from "../audio/narration";
import { Character } from "../game/characters";
import { castInfo } from "../game/characters/roster"; // the speaker's full name
import { isDrawn, NARRATOR } from "../game/characters/types"; // whether the speaker's frames ship, and the storyteller
import { HostFace } from "../world/pieces"; // the name-tag face for an animal not drawn yet
import { BookIcon, jungleButton } from "../game/environment/ui"; // the storybook marks the narrator's lines
import { beatSpeech } from "./progress";
import type { Beat } from "./types";

export interface StoryMomentProps {
  beat: Beat;
  /** `go`: the child took the ask (go to its place); otherwise they closed the card. */
  onDone: (beat: Beat, go: boolean) => void;
  reducedMotion?: boolean;
  calmMode?: boolean;
  /** Say the moment aloud in the speaker's voice (its mouth moves with the words). */
  audioEnabled?: boolean;
}

export function StoryMoment({ beat, onDone, reducedMotion = false, calmMode = false, audioEnabled = false }: StoryMomentProps) {
  const answer = useRef<HTMLButtonElement | null>(null);
  const done = useRef(false);
  const finish = (go: boolean) => {
    if (done.current) return; // a double tap answers once
    done.current = true;
    onDone(beat, go);
  };
  // Focus the answer; give focus back to where it was (the station the child came back to) on close.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new `beat.key` resets and refocuses
  useEffect(() => {
    done.current = false;
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    answer.current?.focus({ preventScroll: true });
    return () => before?.focus({ preventScroll: true });
  }, [beat.key]);
  // Escape closes the card; Tab stays inside it (the map behind it is inert).
  const card = useRef<HTMLElement | null>(null);
  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finishRef.current(false);
      if (e.key !== "Tab" || !card.current) return;
      const items = [...card.current.querySelectorAll<HTMLButtonElement>("button")];
      const at = items.indexOf(document.activeElement as HTMLButtonElement);
      e.preventDefault();
      items[(at + (e.shiftKey ? -1 : 1) + items.length) % items.length]?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!audioEnabled) return;
    void speakText(beatSpeech(beat), beat.speaker);
    return () => stopSpeaking();
  }, [audioEnabled, beat]);
  const titleId = `story-${beat.key.replace(/[^a-z0-9]/gi, "-")}`;
  return (
    <div className="fixed inset-0 z-50 flex items-center-safe justify-center overflow-y-auto p-4 short:p-2" style={{ background: "rgba(43, 35, 64, 0.35)" }}>
      <section
        ref={card}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        data-testid="story-moment"
        data-beat={beat.key}
        data-kind={beat.kind}
        className="jg-pop jg-plaque flex w-full max-w-2xl flex-col items-center gap-4 px-5 py-5 sm:flex-row sm:items-end compact:gap-2 compact:py-3 short:py-2"
      >
        <span aria-hidden="true" className="-mb-2 block shrink-0 compact:hidden">
          {beat.speaker === NARRATOR ? (
            <span data-testid="story-narrator" className="flex h-[96px] w-[96px] items-center justify-center"><BookIcon size={88} /></span> // the narrator: a storybook, no animal
          ) : isDrawn(beat.speaker) ? (
            <Character animal={beat.speaker} state="welcome" size={150} reducedMotion={reducedMotion} calm={calmMode} /> // the drawn speaker, waving hello
          ) : (
            <HostFace name={castInfo(beat.speaker).fullName} size={150} /> // a speaker not drawn yet: its name-tag face
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-3 short:gap-1.5">
          <div id={titleId} className="flex flex-col gap-1.5">
            {beat.lines.map((line) => (
              <p key={line} className="m-0 text-xl font-black leading-snug sm:text-2xl compact:text-lg! short:text-base!">
                {line}
              </p>
            ))}
          </div>
          {beat.ask && <p className="m-0 text-lg font-bold">{beat.ask.say}</p>}
          <div className="flex flex-wrap gap-3">
            <button
              ref={answer}
              type="button"
              data-testid="story-go"
              data-wiggle=""
              onClick={() => finish(Boolean(beat.ask?.placeId))}
              className={jungleButton.primary}
            >
              {beat.ask?.button ?? "Yay!"}
            </button>
            {beat.ask && (
              <button type="button" data-testid="story-later" data-wiggle="" onClick={() => finish(false)} className={jungleButton.secondary}>
                Later
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
