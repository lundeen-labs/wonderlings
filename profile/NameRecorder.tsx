/**
 * The grown-up's control for recording how the child's name is said (expansion-plan §3, option D).
 *
 * Record asks for the microphone (audio only) and records for at most two seconds, stopping early on
 * Stop. The new recording can be played back, kept or thrown away; a kept recording can be played,
 * replaced by recording again, or deleted. Every button is at least 56 px tall. The bytes never leave
 * the device: this component hands them to its parent through `onChange`, and the parent stores them
 * in IndexedDB. When the microphone is refused or missing, the status line says the device voice will
 * say the name instead, and nothing else changes.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { playNameClip, prepareNameClip, stopNameClip } from "../audio/nameClip";
import { jungleButton } from "../game/environment/ui";
import type { NameAudioRow } from "../persistence/db";

/** The longest a recording runs before it stops by itself, in ms ("about 2 seconds"). */
export const NAME_RECORD_MS = 2000;

/** The sentence shown when the microphone is refused. */
export const MIC_DENIED_TEXT = "Microphone not allowed: the device voice will say the name instead.";
/** The sentence shown when this device cannot record at all. */
export const MIC_MISSING_TEXT = "This device cannot record: the device voice will say the name instead.";
/** The sentence shown when a recording failed for another reason. */
export const RECORD_FAILED_TEXT = "The recording did not work. Try again, or the device voice will say the name.";

// Media types tried in order; the first this browser can record is used (Opus where it can, AAC on Safari).
const MIME_CHOICES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"] as const;

/** Where the recorder is: nothing yet, asking, recording, a fresh take to judge, or a refusal. */
type Stage = "idle" | "asking" | "recording" | "take" | "error";

export interface NameRecorderProps {
  /** The recording kept so far, or null when there is none. */
  value: NameAudioRow | null;
  /** Called with the recording when the grown-up keeps one, and with null when they delete it. */
  onChange: (audio: NameAudioRow | null) => void;
}

/**
 * The first media type this browser's MediaRecorder can produce, or "" to let the browser choose.
 * Returns the chosen type string.
 */
function pickMime(): string {
  const probe = (MediaRecorder as unknown as { isTypeSupported?: (t: string) => boolean }).isTypeSupported; // older engines lack the probe
  if (typeof probe !== "function") return ""; // no probe: the browser's default
  return MIME_CHOICES.find((t) => probe.call(MediaRecorder, t)) ?? ""; // the best supported type, else the default
}

/**
 * The recorder control described above. Props: the kept recording and the change callback.
 * Renders the status line and the buttons for the current stage; owns the microphone while recording
 * and releases it as soon as the take ends or the control goes away.
 */
export default function NameRecorder({ value, onChange }: NameRecorderProps) {
  const [stage, setStage] = useState<Stage>("idle"); // where the recorder is
  const [take, setTake] = useState<NameAudioRow | null>(null); // the fresh recording waiting to be kept or thrown away
  const [error, setError] = useState(""); // the sentence shown after a refusal or failure
  const [playing, setPlaying] = useState(false); // true while a recording is being played back
  const recorderRef = useRef<MediaRecorder | null>(null); // the running MediaRecorder, while recording
  const streamRef = useRef<MediaStream | null>(null); // the microphone stream, while it is open
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null); // the two-second auto-stop
  const aliveRef = useRef(true); // false once the control is gone, so late events change nothing

  /** Close the microphone and clear the auto-stop. Returns nothing. */
  const releaseMic = useCallback((): void => {
    if (timerRef.current) clearTimeout(timerRef.current); // no auto-stop after this
    timerRef.current = null; // forget it
    for (const track of streamRef.current?.getTracks() ?? []) track.stop(); // turn the microphone off (its light goes out)
    streamRef.current = null; // forget the stream
  }, []); // refs only: stable, so the unmount cleanup below never re-runs

  useEffect(() => {
    aliveRef.current = true; // mounted (again, under StrictMode)
    return () => {
      aliveRef.current = false; // nothing may update state after this
      const recorder = recorderRef.current; // a recording still running?
      recorderRef.current = null; // forget it
      if (recorder && recorder.state !== "inactive") recorder.stop(); // stop it
      releaseMic(); // and close the microphone
      stopNameClip(); // and silence any playback
    };
  }, [releaseMic]);

  /**
   * Ask for the microphone and start a recording that stops itself after two seconds.
   * Effects: opens the microphone, sets the stage, and on stop turns the take into a row for judging.
   */
  async function record(): Promise<void> {
    stopNameClip(); // no playback over a new recording
    setError(""); // clear an old refusal
    setTake(null); // a new take replaces any unkept one
    const media = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined; // the device's media access
    if (!media?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError(MIC_MISSING_TEXT); // this device cannot record
      setStage("error"); // show the sentence
      return; // nothing more to do
    }
    setStage("asking"); // the browser's permission prompt is up
    let stream: MediaStream; // the open microphone
    try {
      stream = await media.getUserMedia({ audio: true, video: false }); // microphone only, never the camera
    } catch (err) {
      if (!aliveRef.current) return; // the control went away while asking
      const refused = err instanceof Error && (err.name === "NotAllowedError" || err.name === "SecurityError"); // the grown-up or the browser said no
      const missing = err instanceof Error && (err.name === "NotFoundError" || err.name === "OverconstrainedError"); // no microphone on the device
      setError(refused ? MIC_DENIED_TEXT : missing ? MIC_MISSING_TEXT : RECORD_FAILED_TEXT); // the matching sentence
      setStage("error"); // show it
      return; // nothing more to do
    }
    if (!aliveRef.current) {
      for (const track of stream.getTracks()) track.stop(); // the control went away: close the microphone at once
      return; // nothing more to do
    }
    streamRef.current = stream; // remember it so it can be closed
    try {
      const mime = pickMime(); // the best type this browser records
      const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream); // the recorder on the microphone
      const chunks: Blob[] = []; // the recorded pieces
      const startedAt = performance.now(); // when recording began, to measure its length
      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) chunks.push(event.data); // keep each non-empty piece
      };
      recorder.onstop = () => {
        const recordedMs = performance.now() - startedAt; // how long it ran
        recorderRef.current = null; // the recorder is finished
        releaseMic(); // close the microphone straight away
        const type = recorder.mimeType || mime || chunks[0]?.type || "audio/webm"; // the type the browser actually produced
        void new Blob(chunks, { type })
          .arrayBuffer() // the bytes of the whole take
          .then((bytes) => prepareNameClip(bytes, type, recordedMs)) // measured for storing, bytes unchanged
          .then((row) => {
            if (!aliveRef.current) return; // the control went away meanwhile
            if (row.bytes.byteLength === 0) {
              setError(RECORD_FAILED_TEXT); // nothing was captured
              setStage("error"); // show it
              return; // nothing to judge
            }
            setTake(row); // the take to play back, keep or throw away
            setStage("take"); // show those buttons
          })
          .catch(() => {
            if (!aliveRef.current) return; // the control went away meanwhile
            setError(RECORD_FAILED_TEXT); // the bytes could not be read
            setStage("error"); // show it
          });
      };
      recorderRef.current = recorder; // remember it so Stop can end it
      recorder.start(); // start recording
      setStage("recording"); // show Stop
      timerRef.current = setTimeout(stop, NAME_RECORD_MS); // stop by itself after two seconds
    } catch {
      releaseMic(); // the recorder could not start: close the microphone
      setError(RECORD_FAILED_TEXT); // say so
      setStage("error"); // show it
    }
  }

  /** End the recording now (Stop, or the two-second limit). Effects: the recorder fires its stop event. */
  function stop(): void {
    if (timerRef.current) clearTimeout(timerRef.current); // the limit is no longer needed
    timerRef.current = null; // forget it
    const recorder = recorderRef.current; // the running recorder
    if (recorder && recorder.state !== "inactive") recorder.stop(); // ask it to finish; onstop does the rest
  }

  /**
   * Play a recording back through the master volume. Input: the row to play. Effects: marks playing
   * until it ends.
   */
  async function playBack(row: NameAudioRow): Promise<void> {
    setPlaying(true); // disable Play while it plays
    await playNameClip(row); // play it and wait for the end
    if (aliveRef.current) setPlaying(false); // Play is available again
  }

  /** Keep the fresh take: hand it to the parent. Effects: clears the take and returns to the kept view. */
  function keep(): void {
    if (!take) return; // nothing to keep
    stopNameClip(); // stop any playback
    onChange(take); // the parent stores it
    setTake(null); // it is no longer a fresh take
    setStage("idle"); // show the kept-recording buttons
  }

  /**
   * Throw away the fresh take, or, when there is none, delete the kept recording.
   * Effects: clears the take or calls onChange(null).
   */
  function remove(): void {
    stopNameClip(); // stop any playback
    if (take) setTake(null); // discard the take; the kept one (if any) stays
    else onChange(null); // no take: delete the kept recording
    setError(""); // nothing to report
    setStage("idle"); // back to the start
  }

  const shown = take ?? value; // the recording the Play button plays: the fresh take first, else the kept one
  const button = `${jungleButton.secondary} short:px-3 short:text-base`; // a white jungle button, narrower on a sideways phone
  const status =
    stage === "asking"
      ? "Allow the microphone to record." // the permission prompt is up
      : stage === "recording"
        ? "Recording… say the name now." // the microphone is on
        : stage === "take"
          ? "Listen, then tap Keep to use this recording." // a take to judge
          : stage === "error"
            ? error // the refusal or failure sentence
            : value
              ? "Your recording is kept on this device." // a kept recording
              : "Optional: record how you say the name."; // nothing yet

  return (
    <section data-testid="name-recorder" aria-label="Record the name" className="flex min-w-0 flex-col gap-2 short:gap-1"> {/* the recorder's box */}
      <output data-testid="name-recorder-status" aria-live="polite" className="m-0 block text-base font-bold text-jg-ink short:text-sm"> {/* the status line, read out when it changes */}
        {stage === "recording" ? <span aria-hidden="true">● </span> : null} {/* a dot beside the words, so recording is not shown by colour alone */}
        {status} {/* the sentence for this stage */}
      </output>
      <div className="flex flex-wrap gap-2 short:gap-1"> {/* the buttons, wrapping onto a second row when narrow */}
        {stage === "recording" ? (
          <button type="button" data-testid="name-stop" data-wiggle="" onClick={stop} className={jungleButton.primary}> {/* end the recording now */}
            <span aria-hidden="true">■</span> Stop {/* square stop sign and its word */}
          </button>
        ) : (
          <button type="button" data-testid="name-record" data-wiggle="" disabled={stage === "asking"} onClick={() => void record()} className={button}> {/* start (or redo) a recording */}
            <span aria-hidden="true">●</span> {shown ? "Record again" : "Record"} {/* round record sign and its word */}
          </button>
        )}
        {shown && stage !== "recording" ? (
          <button type="button" data-testid="name-play" data-wiggle="" disabled={playing} onClick={() => void playBack(shown)} className={button}> {/* hear the recording */}
            <span aria-hidden="true">▶</span> {take ? "Play back" : "Play"} {/* play sign and its word */}
          </button>
        ) : null}
        {take && stage === "take" ? (
          <button type="button" data-testid="name-keep" data-wiggle="" onClick={keep} className={`${jungleButton.primary} short:px-3 short:text-base`}> {/* keep the fresh take */}
            <span aria-hidden="true">✓</span> Keep {/* tick and its word */}
          </button>
        ) : null}
        {shown && stage !== "recording" ? (
          <button type="button" data-testid="name-delete" data-wiggle="" onClick={remove} className={button}> {/* throw the take away, or delete the kept one */}
            <span aria-hidden="true">✕</span> Delete {/* cross and its word */}
          </button>
        ) : null}
      </div>
    </section>
  );
}
