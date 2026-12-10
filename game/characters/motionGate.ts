/**
 * Whether characters may move. They stand still (pose changes only; blinks continue) when any of
 * these is on: the `reducedMotion` or `calm` prop, the operating system's reduced-motion setting,
 * the in-app reduce-motion switch (`html[data-reduce-motion="true"]`) or calm mode
 * (`html[data-calm="true"]`). A prop can add stillness but never removes a child's setting. The
 * system request is set aside only when a grown-up turned on "Play animations"
 * (`html[data-motion="full"]`, settings `playMotion`).
 */

import { useEffect, useState } from "react";
import { useReducedMotion } from "../../a11y/motion";

function readHtmlFlags(): boolean {
  if (typeof document === "undefined") return false;
  const html = document.documentElement;
  return html.getAttribute("data-reduce-motion") === "true" || html.getAttribute("data-calm") === "true";
}

/** A grown-up turned on "Play animations" for a device whose system asks for less motion. */
function readOverride(): boolean {
  return typeof document !== "undefined" && document.documentElement.getAttribute("data-motion") === "full";
}

const read = () => ({ still: readHtmlFlags(), override: readOverride() });

function useHtmlFlags(): { still: boolean; override: boolean } {
  const [flags, setFlags] = useState(read);
  useEffect(() => {
    if (typeof MutationObserver === "undefined") return;
    setFlags(read());
    const observer = new MutationObserver(() => setFlags(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-reduce-motion", "data-calm", "data-motion"] });
    return () => observer.disconnect();
  }, []);
  return flags;
}

export function usePoseOnly(reducedMotion?: boolean, calm?: boolean): boolean {
  const os = useReducedMotion();
  const html = useHtmlFlags();
  return reducedMotion === true || calm === true || (os && !html.override) || html.still;
}
