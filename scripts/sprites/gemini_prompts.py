"""The chibi repaint's prompts, written out for Google Gemini's image generation (Zoho MA1-T68).

The repaint kit (repaint.py) draws on the local GPU. This writes the same base-picture and land-map prompts as one
document a person can paste into Gemini by hand, one prompt per animal (67) and per land (14), each with the chibi
style rules and the size and background the kit expects. It makes no network call and needs no key: nothing here
talks to Gemini.

What Gemini can stand in for: an animal's base picture and a land's map. The animation frames are drawn by editing
the chosen base on the GPU (repaint.py frames), so a Gemini base still goes through that queue; see
docs/product/gemini-prompts.md "Using a Gemini picture" for where to save one.

Usage:
  python scripts/sprites/gemini_prompts.py           # rewrite docs/product/gemini-prompts.md
  python scripts/sprites/gemini_prompts.py --check   # exit 1 if that file is out of date (the spec or a prompt changed)
"""

import argparse
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
import chibi  # noqa: E402

OUT = chibi.ROOT / "docs" / "product" / "gemini-prompts.md"

# The kit's sizes (repaint.py): bases are drawn at 1024 x 1024; land maps and the Jungle's landscape map at 1664 x 928.
ANIMAL_SIZE = (1024, 1024)
MAP_SIZE = (1664, 928)

ANIMAL_TAIL = ("Square picture, 1:1. Exactly one character, standing, the whole body inside the picture with a clear margin "
               "on every side, no cast shadow, no ground, no scenery, no extra objects beyond what is described. "
               "Flat solid pure white background (#FFFFFF) everywhere around the character, no gradient, no vignette. "
               "No text, letters, numbers, logos or watermark.")
MAP_TAIL = ("Wide landscape picture, 16:9. The painted land fills the whole picture to every edge. "
            "No text, letters, numbers, signs, logos or watermark anywhere.")

RULES = f"""\
## Rules every picture follows

These are the repaint's own rules (`scripts/sprites/cast.py` `STYLE`, `scripts/sprites/chibi.py` `STYLE_ENV`), already
inside each prompt below. They are listed here so a picture can be checked against them.

**Chibi look (animals):** oversized round head about as big as the body, small rounded body, huge shiny eyes with big
white highlights, rosy cheeks, a wide happy smile, a glossy airbrushed 2.5D look with soft gradient shading and a soft
rim light, a clean soft dark-brown outline, bright candy colours, smooth surfaces with no fur strands, full body,
centred, facing the viewer.

**Chibi look (lands):** everything round, soft and squashy with chunky simple shapes, thick clean outlines in the colour each land's
look names (warm brown in the Jungle, deep teal on the reef), flat fills with one soft highlight and one soft shadow, bright candy colours, warm gentle light, nothing dark or scary.

**Never in a picture:** words, letters, numbers, signs, labels, books, logos, watermarks. A land map has no animals,
characters or people: the animals are drawn separately and stand on the map's empty stages.

**Size and background:**

| Picture | Shape to ask for | Size the kit uses | Background |
|---|---|---|---|
| Animal base | square, 1:1 | {ANIMAL_SIZE[0]} x {ANIMAL_SIZE[1]} px | flat pure white `#FFFFFF`; the kit cuts the animal out to transparency itself |
| Land map | landscape, 16:9 | {MAP_SIZE[0]} x {MAP_SIZE[1]} px | the land fills every edge; no white, no border, no frame |

Gemini picks its own output resolution for a given shape. Save the largest version it offers, then scale it to the
size in the table: a square picture to {ANIMAL_SIZE[0]} px a side, a 16:9 picture to {MAP_SIZE[0]} px wide, trimming
the few rows top and bottom that 16:9 has beyond {MAP_SIZE[0]}x{MAP_SIZE[1]} (about 0.8%). Ask for no transparency:
image generators paint a checkerboard instead of real transparency, and the kit's cut-out expects white.
"""

HOW = """\
## How to use these with Gemini

Nothing in this repository calls Gemini, holds a Gemini key or documents a Gemini workflow: the repaint kit draws
locally with Qwen-Image in ComfyUI (`docs/product/chibi-repaint.md`). These prompts are for pasting by hand into
Gemini's image generation (the Gemini app, or Google AI Studio with an image model).

1. Paste one prompt per new chat, so one picture's look does not carry into the next.
2. For an animal, ask for three or four tries and keep the best; check it against the rules below.
3. Hold this until the animation list is approved (Zoho MA1-T67): no new art is made before then.

### Using a Gemini picture

- **Animal base:** save it as `<SPRITE_RAW>/<animal>/base4.raw.png` (default `SPRITE_RAW` is `E:/tmp/sprites-chibi`),
  {size} px on white. The frames are drawn by editing that file on the GPU, so run `repaint.py choose <animal> 4
  --force`, then the queue. Packing also needs the cut-out `base4.cut.png` (transparent background), which the kit's
  BiRefNet step makes for its own bases; a Gemini base needs the same cut-out before `pack.py animal <animal> --chibi`.
- **Land map:** save it as `<SPRITE_RAW>/world/chibi_land_<land>_g.raw.png` at {map} px, name it in
  `world/land-maps.json`, and measure its stages again, as for any repainted map (`docs/product/chibi-repaint.md`).
  The Jungle's map is not in `land-maps.json`: save it as `<SPRITE_RAW>/world/chibi_world_landscape_g.raw.png`; its
  journey map is fitted again after any repaint, as the runbook says.
""".format(size=f"{ANIMAL_SIZE[0]} x {ANIMAL_SIZE[1]}", map=f"{MAP_SIZE[0]} x {MAP_SIZE[1]}")


def animal_prompt(aid: str) -> str:
    """An animal's base picture for Gemini: the kit's base prompt plus the shape and background it expects."""
    return f"{chibi.base_prompt(aid)}. {ANIMAL_TAIL}"


def land_prompt(land: str) -> str:
    """A land's map for Gemini: the kit's map prompt (the Jungle's landscape map) plus the shape it expects."""
    base = chibi.jungle_map_prompt("landscape") if land == "jungle" else chibi.land_map_prompt(land)
    return f"{base} {MAP_TAIL}"


def prompts() -> dict[str, list[tuple[str, str, str]]]:
    """Every prompt, in spec order: {"lands": [(id, title, prompt)], "animals": [(id, title, prompt)]}."""
    lands = [(row["land"], row["land_name"], land_prompt(row["land"])) for row in chibi.SPEC]
    animals = [(a["id"], f"{a['name']} the {a['species']} ({row['land_name']})", animal_prompt(a["id"]))
               for row in chibi.SPEC for a in row["animals"]]
    return {"lands": lands, "animals": animals}


def document() -> str:
    p = prompts()
    out = ["# Gemini prompts for the chibi repaint", "",
           "Generated by `python scripts/sprites/gemini_prompts.py` from `docs/product/chibi-spec.json` and the repaint's "
           "prompt code (`scripts/sprites/chibi.py`). Edit those, not this file. Zoho task MA1-T68.", "",
           f"{len(p['animals'])} animal base pictures and {len(p['lands'])} land maps, one prompt each.", "",
           HOW, RULES, "## Land maps", ""]
    for lid, title, text in p["lands"]:
        out += [f"### {title} (`{lid}`)", "", "```text", text, "```", ""]
    out += ["## Animal base pictures", ""]
    for aid, title, text in p["animals"]:
        out += [f"### {title} (`{aid}`)", "", "```text", text, "```", ""]
    return "\n".join(out).rstrip() + "\n"


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", action="store_true", help="fail if docs/product/gemini-prompts.md is out of date")
    args = ap.parse_args(argv)
    text = document()
    if args.check:
        current = OUT.read_text(encoding="utf-8") if OUT.exists() else ""
        if current != text:
            print(f"{OUT} is out of date: run python scripts/sprites/gemini_prompts.py")
            return 1
        print("gemini prompts: up to date")
        return 0
    OUT.write_text(text, encoding="utf-8", newline="\n")
    print(f"wrote {OUT} ({len(text.splitlines())} lines)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
