import type { Page } from "@playwright/test";

// The measuring half of the fit guard (e2e/fit.spec.ts): what "fits" means on one screen, checked in the page.
// Tyler (2026-12-27): "all designs should fit for all responsive features and technology phone tablet web".

/** Every size Tyler named: phones upright and sideways, tablets both ways, desktop. */
export const FIT_SIZES = [
  { name: "up-390", width: 390, height: 844 },
  { name: "up-320", width: 320, height: 568 },
  { name: "side-844", width: 844, height: 390 },
  { name: "side-667", width: 667, height: 375 },
  { name: "side-640", width: 640, height: 320 },
  { name: "tab-up-820", width: 820, height: 1180 },
  { name: "tab-side-1180", width: 1180, height: 820 },
  { name: "desk-1440", width: 1440, height: 900 },
] as const;

/** Smallest tap target in CSS px: a child's screens 56, the grown-ups' screens 44 (WCAG 2.5.5 / Apple HIG). */
export const CHILD_TARGET = 56;
export const GROWN_UP_TARGET = 44;

/** One thing wrong on one screen, in words a reader can act on. */
export interface FitProblem {
  screen: string;
  what: string;
}

/** What the page reports for one screen. */
interface Report {
  sideways: number;
  problems: string[];
}

/**
 * Measure the screen now on display. `minTarget` is the smallest tap target allowed. Checks, in the page:
 * - nothing scrolls sideways, and no control or text lies outside the window or outside a box that hides overflow,
 *   once scrolled to (so a one-screen frame that cannot scroll hides nothing);
 * - every visible control (button, link, input, tab, slider) is at least `minTarget` both ways, lies inside the window
 *   once scrolled to, and is the element a tap at its centre reaches (nothing covers it);
 * - no text is cut off by its own box (overflow hidden with more text than room);
 * - no animal figure (`[data-fit-figure]`, a guide or host drawing) sits over a control it does not belong to.
 * Pieces drawn by a board (`[data-testid="entity-node"]`) are sized by the board for the screen, so they are checked
 * for cover and reach but their size has its own rule (`pieceMin`, 40 px: a piece can be dragged, not only tapped).
 */
export async function auditScreen(page: Page, screen: string, minTarget: number): Promise<FitProblem[]> {
  await page.getByTestId("trip").waitFor({ state: "detached", timeout: 5000 }).catch(() => undefined); // a land trip's fade
  // Cards that slide in one after another (jg-card-in): measure where they come to rest, not mid-slide.
  await page
    .evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => undefined))), new Promise((done) => setTimeout(done, 3000))]))
    .catch(() => undefined);
  if (process.env.FIT_SHOTS) await page.screenshot({ path: `${process.env.FIT_SHOTS}/${page.viewportSize()?.width}x${page.viewportSize()?.height}-${screen.replace(/[^a-z0-9]+/gi, "_")}.png` });
  const report: Report = await page.evaluate(
    async ({ minTarget }) => {
      const problems: string[] = [];
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const frames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const name = (el: Element) => {
        const id = el.getAttribute("data-testid");
        const label = el.getAttribute("aria-label") ?? (el.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 32);
        return `${el.tagName.toLowerCase()}${id ? `[${id}]` : ""} "${label}"`;
      };
      const hiddenByStyle = (el: Element) => {
        for (let n: Element | null = el; n; n = n.parentElement) {
          const s = getComputedStyle(n);
          if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return true;
          if (n.getAttribute("aria-hidden") === "true" || n.hasAttribute("inert")) return true;
        }
        return false;
      };
      const root = document.scrollingElement ?? document.documentElement;
      const sideways = Math.max(0, root.scrollWidth - vw);
      /** The nearest ancestor that hides overflow and cuts this box off (more than 2 px), named; null when none. */
      const cutBy = (el: Element): string | null => {
        const r = el.getBoundingClientRect();
        for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
          const s = getComputedStyle(n);
          const hides = (v: string) => v === "hidden" || v === "clip";
          if (!hides(s.overflowX) && !hides(s.overflowY)) continue;
          const a = n.getBoundingClientRect();
          const outX = hides(s.overflowX) && (r.left < a.left - 2 || r.right > a.right + 2);
          const outY = hides(s.overflowY) && (r.top < a.top - 2 || r.bottom > a.bottom + 2);
          if (outX || outY) return name(n);
        }
        return null;
      };
      const controls = [...document.querySelectorAll<HTMLElement>('button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [role="slider"], [role="radio"]')]
        .filter((el) => !(el as HTMLButtonElement).disabled && el.getAttribute("aria-disabled") !== "true")
        .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; }) // screen-reader-only mirrors are 1 px
        .filter((el) => !hiddenByStyle(el))
        .filter((el) => !el.parentElement?.closest('button, [role="button"]')); // the outer control is the target
      for (const el of controls) {
        el.scrollIntoView({ block: "nearest", inline: "nearest" });
        await frames();
        const r = el.getBoundingClientRect();
        const piece = el.getAttribute("data-testid") === "entity-node" || el.closest('[data-fit-piece]') !== null;
        const least = piece ? 40 : minTarget;
        // A file input is drawn by its <label>; a range slider's thumb is the target, its track can be thin.
        const isFile = el instanceof HTMLInputElement && el.type === "file";
        const isRange = el instanceof HTMLInputElement && el.type === "range";
        if (!isFile && !isRange && (r.width < least - 0.5 || r.height < least - 0.5)) problems.push(`${name(el)} is ${Math.round(r.width)}x${Math.round(r.height)}, under ${least}`);
        if (r.left < -0.5 || r.top < -0.5 || r.right > vw + 0.5 || r.bottom > vh + 0.5) {
          problems.push(`${name(el)} is cut off at the window edge (${Math.round(r.left)},${Math.round(r.top)} to ${Math.round(r.right)},${Math.round(r.bottom)})`);
          continue;
        }
        const cut = cutBy(el);
        if (cut) problems.push(`${name(el)} is cut off by ${cut}`);
        if (isFile) continue;
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        const hit = document.elementFromPoint(x, y);
        if (!hit || el === hit || el.contains(hit)) {
          if (!hit) problems.push(`${name(el)} is covered by nothing (outside the page)`);
          continue;
        }
        const cover = hit.closest<HTMLElement>('button, [role="button"]');
        // Two pieces of one pile (the same name but its number, "nut 3" under "nut 4"): a tap takes one of them, and
        // they are the same to the child. A figure that stands on its own spot by design (Inky on his pearl: a tap there
        // takes him) is allowed too.
        const stem = (e: Element) => (e.getAttribute("aria-label") ?? e.textContent ?? "").replace(/\d+/g, "#").trim();
        const pile = cover !== null && piece && cover.getAttribute("data-testid") === "entity-node" && stem(cover) === stem(el);
        if (pile || cover?.matches('[data-testid="inky"]')) continue;
        problems.push(`${name(el)} is covered by ${name(hit)}`);
      }
      // Animal figures never sit over a control that is not theirs.
      const figures = [...document.querySelectorAll<HTMLElement>("[data-fit-figure]")].filter((f) => !hiddenByStyle(f));
      for (const f of figures) {
        const fr = f.getBoundingClientRect();
        for (const el of controls) {
          if (f.contains(el) || el.contains(f)) continue;
          const r = el.getBoundingClientRect();
          const w = Math.min(fr.right, r.right) - Math.max(fr.left, r.left);
          const h = Math.min(fr.bottom, r.bottom) - Math.max(fr.top, r.top);
          if (w > 8 && h > 8) problems.push(`the ${f.getAttribute("data-fit-figure")} figure overlaps ${name(el)} by ${Math.round(w)}x${Math.round(h)}`);
        }
      }
      // Text cut off by its own box.
      for (const el of document.querySelectorAll<HTMLElement>("h1, h2, h3, p, span, label, button, li, div")) {
        if (hiddenByStyle(el) || el.closest("svg")) continue;
        const box = el.getBoundingClientRect();
        if (box.width <= 2 || box.height <= 2) continue; // screen-reader-only text is clipped to 1 px on purpose
        const cs = getComputedStyle(el);
        if (cs.position === "absolute" && (cs.clip.startsWith("rect(0") || cs.clipPath.startsWith("inset(50%"))) continue;
        const own = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && (n.textContent ?? "").trim().length > 1);
        if (!own) continue;
        const s = getComputedStyle(el);
        const hidesX = s.overflowX === "hidden" || s.overflowX === "clip" || s.textOverflow === "ellipsis";
        const hidesY = s.overflowY === "hidden" || s.overflowY === "clip" || s.webkitLineClamp !== "none";
        if ((hidesX && el.scrollWidth > el.clientWidth + 2) || (hidesY && el.scrollHeight > el.clientHeight + 2)) {
          problems.push(`text cut off in ${name(el)}`);
          continue;
        }
        el.scrollIntoView({ block: "nearest", inline: "nearest" });
        const t = el.getBoundingClientRect();
        if (t.left < -2 || t.top < -2 || t.right > vw + 2 || t.bottom > vh + 2) problems.push(`text ${name(el)} lies outside the window`);
        else {
          const cut = cutBy(el);
          if (cut) problems.push(`text ${name(el)} is cut off by ${cut}`);
        }
      }
      window.scrollTo(0, 0);
      return { sideways, problems };
    },
    { minTarget },
  );
  const out: FitProblem[] = report.problems.map((what) => ({ screen, what }));
  if (report.sideways > 0) out.push({ screen, what: `the page scrolls ${report.sideways} px sideways` });
  return out;
}

/** Problems as one block of lines, for a readable failure. */
export function describe(problems: FitProblem[]): string {
  return problems.map((p) => `${p.screen}: ${p.what}`).join("\n");
}
