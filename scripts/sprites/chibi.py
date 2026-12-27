"""The chibi repaint's prompts, read from docs/product/chibi-spec.json (Tyler, 2026-12-10: "everything chibi, animals AND
environments").

Pure text: no PIL, no numpy, no network, so `repaint.py plan --dry-run` and the tests run on any machine.

What comes from where:
  - an animal's base picture: its `chibi_look` from the spec, in the cast's chibi STYLE (cast.py);
  - every frame: the cast's "Same <animal> ..." edit method (cast.py `frame_prompt`), with the identifying parts taken
    from the chibi look instead of the old KEEP list (the old list names Newton's graduation cap, which the chibi
    Newton no longer wears);
  - the sequences: every existing one (cast.py `sequences`), plus `routine` (the spec's idle routine, played every so
    often) and `signature` (its signature action at home), with frame counts by duration like the existing ones;
  - land maps, jungle maps, jungle backgrounds and place scenes: the layout cast.py already uses (each place's stage
    from story/lands.ts in a fixed region), painted in the land's chibi `look` from the spec.

Prompt lessons kept (docs/product/land-art-pipeline.md): a place's name comes back as a painted, misspelled sign, so no
place or land name is ever sent; "storybook" and "book" drew an open book around the picture, so neither word is sent;
quoted speech and sound words are dropped because the model letters them.
"""

import functools
import json
import math
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import cast  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]  # the repo root
SPEC = json.loads((ROOT / "docs" / "product" / "chibi-spec.json").read_text(encoding="utf-8"))  # 14 lands, 67 animals

LANDS = {land["land"]: land for land in SPEC}  # land id -> its spec row (look, ambient loops, animals)
ANIMALS = {a["id"]: dict(a, land=land["land"]) for land in SPEC for a in land["animals"]}  # animal id -> its spec row


# ---- Names that must never reach a prompt ----------------------------------------------------------------------------

def _all_places() -> dict[str, dict]:
    """Every place in story/lands.ts, the Jungle's included: place id -> {name, land}. cast.LANDS leaves the Jungle out."""
    out: dict[str, dict] = {}
    text = cast._LANDS_TS
    starts = [m.start() for m in re.finditer(r'\n  \{\n    id: "', text)]  # each land's opening brace
    for i, start in enumerate(starts):
        block = text[start:starts[i + 1] if i + 1 < len(starts) else len(text)]
        land_id = cast._field(block, "id")
        for pm in re.finditer(r'\n      \{\n        id: "(\w+)"', block):
            pblock = block[pm.start():block.find("\n      },", pm.start())]
            out[pm.group(1)] = {"name": cast._field(pblock, "name"), "land": land_id}
    # The Jungle's first four places are written with a helper in lands.ts and take their names from game/guides.ts.
    guides = (ROOT / "game" / "guides.ts").read_text(encoding="utf-8")
    for pid, name in re.findall(r'(\w+): \{ id: "\w+", name: "([^"]+)", guide:', guides):
        out[pid] = {"name": name, "land": "jungle"}
    return out


PLACES = _all_places()  # place id -> {name, land}
LAND_NAMES = sorted({land["land_name"] for land in SPEC}, key=len, reverse=True)  # "Wonderlings Jungle", "Storybook Town", ...
PLACE_NAMES = sorted({p["name"] for p in PLACES.values() if p["name"]}, key=len, reverse=True)  # "Banana Grove", "Oasis", ...
ANIMAL_NAMES = {a["id"]: a["name"] for a in ANIMALS.values()}  # "beaker" -> "Beaker"

# What each land is, in plain words, for the start of its map prompt (its name would come back as a sign, and
# "Alphabet Orchard" or "Word Waterfall" would invite letters).
LAND_NOUN = {
    "jungle": "a sunny jungle",
    "reef": "a coral reef under a clear blue sea",
    "sky": "little floating islands in a bright sky",
    "desert": "a sunny desert",
    "mountains": "snowy mountains",
    "savanna": "a sunny savanna",
    "polar": "a polar land of ice, snow and sea",
    "space": "a starry outer space",
    "waterfall": "a green valley with a big waterfall and a river",
    "orchard": "a fruit orchard in blossom",
    "town": "a little cosy town",
    "grove": "a sunny woodland grove",
    "canyon": "a warm rocky canyon",
    "wetlands": "rainy green wetlands",
}

# Words that invite lettering in an environment: a sentence of a look that mentions any of them is left out
# (the town's look asks for "short friendly words ... on signs").
_LETTERING = re.compile(r"\b(words?|letters?|lettering|lettered|type|typeface|signs?|signposts?|writing|written|labels?|alphabet|spell\w*|captions?)\b", re.I)
_BOOK = re.compile(r"\b(?:story)?books?\b", re.I)


_PREPOSITIONS = {"at", "in", "on", "to", "from", "by", "near", "of", "into", "beside", "over", "under", "through", "past",
                 "toward", "towards", "with", "for", "onto", "across", "around", "behind", "above", "below", "off"}


@functools.lru_cache(maxsize=None)
def _patterns() -> tuple[list[tuple[re.Pattern, str]], dict[str, tuple[re.Pattern, re.Pattern]]]:
    """The name patterns, compiled once: (place or land pattern, its plain noun), and each animal's two patterns."""
    places = [(re.compile(rf"(\b[A-Za-z-]+\s+)?\b{re.escape(n)}\b"), n.split()[-1].lower()) for n in LAND_NAMES + PLACE_NAMES]
    animals = {aid: (re.compile(rf"\b{re.escape(n)}'s\b"), re.compile(rf"\b{re.escape(n)}\b")) for aid, n in ANIMAL_NAMES.items()}
    return places, animals


def _strip_names(text: str, own: str = "", noun: str = "", animals: bool = True) -> str:
    """Land, place and animal names out of a text. A place name becomes the plain noun of its last word: "the Banana
    Grove platform" -> "the grove platform", "at Shell Beach" -> "at the beach", "the wooden Weather Tower" -> "the
    wooden tower", "Oasis" -> "the oasis". The animal's own name becomes "the <noun>", another animal's "a friend"
    (environment prompts keep animal names: "Moss" or "Frost" opening a sentence of a look is a word there)."""
    places, names = _patterns()
    for pattern, last in places:

        def repl(m: re.Match, last: str = last) -> str:
            before = m.group(1) or ""
            word = before.strip().lower()
            if word in ("the", "a", "an") or (word and word not in _PREPOSITIONS):
                return f"{before}{last}"  # an article or an adjective already leads the noun
            return f"{before}the {last}"  # sentence start or after a preposition

        text = pattern.sub(repl, text)
    if animals:
        for aid, (possessive, plain) in names.items():
            text = possessive.sub(f"the {noun}'s" if aid == own and noun else "a friend's", text)
            text = plain.sub(f"the {noun}" if aid == own and noun else "a friend", text)
    text = re.sub(r"\b[a-z]+(?:_[a-z]+)+\b", "", text)  # snake_case ids such as number_meadow
    return text


def _tidy(text: str) -> str:
    text = re.sub(r"\(\s*\)", "", text)  # parentheses left empty
    text = re.sub(r"\s+([,.;:])", r"\1", text)  # no space before punctuation
    text = re.sub(r"([,;:])\1+", r"\1", text)
    text = re.sub(r"\bthe the\b", "the", text, flags=re.I)
    return re.sub(r"\s{2,}", " ", text).strip(" ,;:")


def _drop_speech(text: str) -> str:
    """Quoted speech and sound words out: the model letters them ("'Hop, hop, hooray!'", "Thwip!", "pok-pok-pok")."""
    text = re.sub(r":?\s*[‘“\"][^’”\"]*[’”\"]", "", text)  # curly or straight double quotes
    text = re.sub(r":?\s*(?<![A-Za-z])'[^']+'(?![A-Za-z])", "", text)  # single-quoted speech, never an apostrophe
    text = re.sub(r"\b(\w+)(?:-\1)+\b,?", "", text)  # pok-pok-pok
    text = re.sub(r"\b[A-Z][a-z]+!\s*", "", text)  # Thwip!
    text = re.sub(r"\b[A-Z][a-z]+-[a-z]+\b", "", text)  # Pfoo-woo
    return text


def _clauses(sentence: str) -> list[str]:
    """A sentence split at the commas outside parentheses."""
    out, depth, cur = [], 0, ""
    for ch in sentence:
        depth += ch == "("
        depth -= ch == ")"
        if ch == "," and depth == 0:
            out.append(cur)
            cur = ""
        else:
            cur += ch
    return out + [cur]


@functools.lru_cache(maxsize=None)
def env_text(text: str) -> str:
    """A look (or a stage) made safe for an environment prompt: no names, no lettering, no books, no file names. A clause
    that asks for letters or a book is left out; when it is the sentence's first clause (its subject), so is the sentence."""
    palette = r"(?:\bThe\s+)?\bpalette(?:\s+comes)?(?:\s+\(?(?:straight\s+)?from\s+(?:lands\.ts|the land)\)?)?\s*:"
    text = re.sub(palette, "Colours:", text, flags=re.I)  # "Palette straight from lands.ts:", "The palette comes from lands.ts:"
    text = re.sub(r"\s*\(?(?:straight )?from (?:lands\.ts|the land)\)?", "", text)
    text = re.sub(r"\bstorybook\s+", "", text, flags=re.I)  # "Chibi storybook jungle" -> "Chibi jungle"
    kept = []
    for s in re.split(r"(?<=[.!?])\s+", text):
        parts = _clauses(s)
        bad = [bool(_LETTERING.search(c) or _BOOK.search(c)) for c in parts]
        if bad[0] or re.search(r"\b(?:animals?|characters?)\b", s, re.I):  # environments draw no animal
            continue
        s = ",".join(c for c, b in zip(parts, bad) if not b)
        if not re.search(r"[.!?]$", s.strip()):
            s = s.rstrip(" ,") + "."
        kept.append(s)
    return _tidy(_strip_names(_drop_speech(" ".join(kept)), animals=False))


@functools.lru_cache(maxsize=None)
def animal_text(aid: str, text: str) -> str:
    """A beat, a prop or a look made safe for an animal prompt: its own name becomes its species, no other names, no
    quoted speech, and a book becomes a picture card (the "book" lesson)."""
    noun = species(aid)
    for old, new in LOOK_FIX.get(aid, []):
        text = text.replace(old, new)
    text = _drop_speech(text)
    text = re.sub(r"\((?=[^)]*[|\d])[^)]*\)", "", text)  # parenthesised number or split-word lists: "(pump|kin, rab|bit)"
    text = re.sub(r"\bread as\b", "look like", text)  # "make her read as a caravan camel": no reading in a prompt
    text = re.sub(r"\breads as\b", "looks like", text)
    text = re.sub(r"\breadable as\b", "recognisable as", text)
    text = re.sub(r"\b(?:story\s*)?books\b", "picture cards", text)
    text = re.sub(r"\b(?:story\s*)?book\b", "picture card", text)
    return _tidy(_strip_names(text, aid, noun))


# ---- Animals ---------------------------------------------------------------------------------------------------------

def species(aid: str) -> str:
    """The animal as a plain noun: "hermit crab", "monkey"."""
    return ANIMALS[aid]["species"].lower()


# Body plans the chibi look does not spell out, kept from cast.KEEP: an octopus drawn with "arms" became a two-legged blob
# (2026-11-02), Atlas gained a monkey tail (2026-10-17).
ANATOMY = {
    "clementine": "a fish: fins and tail, no legs, feet or hands",
    "sal": "a fish: fins and tail, no legs, feet or hands",
    "bella": "a whale: flippers and tail, no legs, feet or hands",
    "inchy": "a caterpillar: a soft segmented body with tiny stubby legs and no hands",
    "inky": "an octopus: eight curly tentacles it rests on, no legs, feet or hands",
    "atlas": "a gorilla, and gorillas have no tail",
}
# Words in the spec that would draw the wrong body (Inky's "curly arms" are tentacles) or ask for lettering. A home prop or
# a beat about words, letters, numbers, labels or signs comes back as painted, misspelled text, and the frame prompt's
# "no objects other than <prop>" would allow it; so each is re-worded here as the picture it stands for. Applied to the
# spec text before anything else, in order. test_repaint.py checks no animal prompt asks for lettering.
LOOK_FIX = {
    "inky": [("curly arms", "curly tentacles"), ("arm tips", "tentacle tips"), ("arms", "tentacles"),
             (", a number sparkle popping up for each, 1 to 10", ", a little sparkle popping up for each"),
             ("claps the other six: ten!", "claps the other six")],
    "bea": [("a fallen letter fruit", "a fallen fruit"), ("the biggest letter tree", "the biggest fruit tree")],
    "bluebell": [("taps each one with her wing to count it", "taps each one with her wing, one by one")],
    "bo": [("spaced along the number line from 0 to 1", "spaced in a row"), ("the 0 floe", "the first floe"),
           ("the one-half floe", "the middle floe"), ("stop at 0", "stop back at the first floe")],
    "dabble": [("a pair of letter magnets and a little name boat", "a pair of little round magnets and a little toy boat"),
               (" with a blank name", ""), ("an sh letter-magnet pair", "a little round magnet pair")],
    "echo": [("and says 'Above! Above!', beak moving", "and squawks happily, beak moving"),
             ("Says 'Below! Below!' and tucks", "Squawks again and tucks"),
             (", her words bouncing back smaller from the trees", "")],
    "gracie": [("the trail markers on the switchback ledge (hundreds, tens and ones)",
                "three round trail posts on the switchback ledge, a big one, a middle one and a tiny one"),
               ("the big 100 marker", "the big post"), ("the 100 marker", "the big post"),
               ("the 10 marker, then the tiny 1 marker", "the middle post, then the tiny post"),
               ("the 1 marker", "the tiny post")],
    "hazel": [("the stone switch and its word sign", "the stone switch and the round picture stone beside it"),
              ("the word sign beside it swaps from cap to cape", "the picture stone beside it swaps from a little cap to a little cape")],
    "inchy": [("that rung's word glows", "that rung glows"), ("the next word glows", "the next rung glows")],
    "millie": [("the big word sacks by the windmill door (pump|kin, rab|bit)", "the big flour sacks by the windmill door"),
               ("a big word sack", "a big flour sack"),
               ("along the word 'pumpkin' to feel where it splits", "along the sack to feel where it splits"),
               ("two smaller sacks, 'pump' and 'kin',", "two smaller sacks")],
    "mimi": [("the short story books on the shelf of her cosy reading nook", "the little round music boxes on the shelf of her cosy nook"),
             ("her reading nook", "her cosy nook"),
             ("the books on her shelf tip open", "the music boxes on her shelf pop open"),
             ("the books close softly", "the music boxes close softly"),
             ("Turns a page of the little story book in her nook with her beak", "Fluffs the little cushion in her nook with her beak")],
    "newton": [(" (trash, recycling, reuse) and", ", each a different colour, and"), ("; the bin's arrows glow", "; the bin glows"),
               ("trumpets a happy little Pfoo-woo", "trumpets a happy little toot")],
    "nutmeg": [("the wooden letter tiles and the three word slots under a picture",
                "three round wooden pieces and three matching slots under a picture"),
               ("three wooden letter tiles", "three round wooden pieces"), ("into the word slots", "into the slots")],
    "ollie": [("a sentence card ('The cat naps.')", "a picture card of a sleeping cat"),
              ("holds up the card 'The cat naps.'", "holds up the picture card of a sleeping cat"),
              ("a little 'z' bubble floating up", "a little sleepy bubble floating up")],
    "penny": [("the path stones with words on them (the, is, said)", "the round glowing path stones"),
              ("the line of word stones", "the line of path stones"), ("she coos its word", "she coos softly"),
              ("each word lighting up in turn", "each stone lighting up in turn")],
    "roxie": [("its word labels and fruit and toy pictures", "its little blank paper tags and fruit and toy pictures"),
              ("pulls out a word label, 'apple', and reads it with a happy chirr", "pulls out a round apple sticker and looks at it with a happy chirr"),
              ("pats the label onto", "pats the sticker onto")],
}
VIEW = {"palette": "Same three-quarter side view as the picture with the big beak pointing to the right, eyes looking at the viewer"}


def look(aid: str) -> str:
    return animal_text(aid, ANIMALS[aid]["chibi_look"]).rstrip(".")


def base_prompt(aid: str) -> str:
    """An animal's base picture: its chibi look in the cast's chibi STYLE."""
    return f"A chibi {species(aid)}. {look(aid)}. {cast.STYLE}"


def frames_for(length_s: float) -> int:
    """Frame count by duration, the cast's rule (2 s -> 4, 3 s -> 6, 4 s -> 8) carried on: two frames a second, rounded up."""
    return 2 * math.ceil(length_s)


def _spread(beats: list[str], n: int) -> list[str]:
    """`n` frame phrases over the beats, in order: the earlier beats take the spare frames; a beat drawn on several frames
    begins, peaks and finishes."""
    k, extra = divmod(n, len(beats))
    out = []
    for i, beat in enumerate(beats):
        count = k + (1 if i < extra else 0)
        b = beat[0].lower() + beat[1:]
        for j in range(count):
            if count == 1:
                out.append(b)
            elif j == 0:
                out.append(f"beginning the move: {b}")
            elif j == count - 1:
                out.append(f"finishing the move: {b}")
            else:
                out.append(f"at the peak of the move: {b}")
    return out


def routine(aid: str) -> list[str]:
    """The idle routine's frames: its beats over two frames a second, ending back at rest so it can play every so often."""
    r = ANIMALS[aid]["idle_routine"]
    phrases = _spread([animal_text(aid, b) for b in r["beats"]], frames_for(r["length_s"]))
    phrases[-1] += ", then settling back into its natural resting pose"
    return phrases


def signature(aid: str) -> list[str]:
    """The signature action's frames, each with the home prop it uses."""
    s = ANIMALS[aid]["signature_action"]
    phrases = _spread([animal_text(aid, b) for b in s["beats"]], frames_for(s["length_s"]))
    phrases[-1] += ", ending in its natural pose, beaming at the viewer"
    return phrases


def prop(aid: str) -> str:
    """The home prop a signature action uses, as a phrase: "the row of five lily pads on the pond"."""
    text = animal_text(aid, ANIMALS[aid]["signature_action"]["home_prop"]).rstrip(".")
    return text[0].lower() + text[1:]


# Gestures the old cast had that the chibi animal can no longer make: chibi Newton wears no graduation cap and chibi Sage
# carries no book (chibi-spec.json), so their moves are re-worded; every other gesture is cast.py's.
GESTURE_FIX = {
    "newton": {"big": "raising his trunk high and trumpeting proudly"},
    "sage": {"big": "striking a proud victory pose with one paw held high", "habit": "pushing his round reading glasses up his nose",
             "demo": "patting a smooth sunny rock with one paw"},
}


def sequences(aid: str) -> dict[str, list[str]]:
    """Every sequence of the repaint: the existing ones (cast.py, same frames and order), then the idle routine and the
    signature action. Every phrase is cleaned like a beat (no names, no book)."""
    return {k: list(v) for k, v in _sequences(aid).items()}  # a copy: callers may change theirs


@functools.lru_cache(maxsize=None)
def _sequences(aid: str) -> dict[str, list[str]]:
    old = cast.GESTURE[aid]
    cast.GESTURE[aid] = dict(old, **GESTURE_FIX.get(aid, {}))
    try:
        seqs = {name: [animal_text(aid, p) for p in phrases] for name, phrases in cast.sequences(aid).items()}
    finally:
        cast.GESTURE[aid] = old
    seqs["routine"] = routine(aid)
    seqs["signature"] = signature(aid)
    return seqs


def frame_prompt(aid: str, phrase: str, seq: str = "") -> str:
    """One frame: the cast's "Same <animal>" edit of the chosen base, naming what the chibi look shows. A signature frame
    may draw the home prop it uses; every other frame keeps the picture free of extra objects."""
    action = re.sub(r",?\s*(?:[a-z ]+ )?(?:frame|position) \d+ of \d+", "", phrase).strip(" ,")  # no "frame N of M"
    body = f", {ANATOMY[aid]}" if aid in ANATOMY else ""
    view = VIEW.get(aid, "Front view, still facing the viewer")
    objects = f"no objects other than {prop(aid)}" if seq == "signature" else "no extra objects"
    return (f"Same {species(aid)} with exactly the same design, colors, markings and art style as the picture: {look(aid)}; "
            f"wearing only what the picture shows, with no added clothes, hats or accessories{body}. {action}. {view}. "
            "Keep the character the same size and in the same place in the picture, with the whole body inside the picture "
            "and empty white space below the feet, keep the same glossy chibi cartoon style, outline and shading, plain "
            f"pure white background, no text, no letters, no captions, {objects}.")


# ---- Environments ----------------------------------------------------------------------------------------------------

STYLE_ENV = ("Chibi cartoon game art: everything round, soft and squashy with simplified chunky shapes, thick clean "
             "outlines on every shape (in the colour the look names, else warm brown), flat fills with one soft highlight and one soft shadow, bright saturated "
             "candy colours, warm gentle light. Absolutely no words, labels, letters or writing anywhere in the picture, no "
             "signs, no animals, no characters, no people")


def land_look(land: str) -> str:
    return env_text(LANDS[land]["look"]).rstrip(".")


def _stage(text: str) -> str:
    return f"{env_text(text).rstrip('.')}, left empty as a stage"


def land_map_prompt(land: str) -> str:
    """A land's map: every place's stage in its fixed region on one winding path (cast.land_map's layout, so the stages
    can be measured the same way), painted in the land's chibi look."""
    places = list(cast.LANDS[land]["places"].values())
    stops = ". ".join(f"{where}: {_stage(p['stage'])}" for where, p in zip(cast.SPOTS[len(places)], places))
    return (f"A chibi cartoon landscape of {LAND_NOUN[land]} for a preschool kids game, seen from above at a gentle tilt "
            "like a game's level map, the land itself filling the whole picture edge to edge: no paper, no page, no border, "
            f"no frame. A wide winding path enters at the bottom left and visits {len(places)} big clearly separate places "
            f"in order. {stops}. The look of the whole land: {land_look(land)}. {STYLE_ENV}.")


def _jungle_places() -> dict[str, str]:
    """The Jungle map's four places from cast.PLACES with their names cut off ("Banana Grove: a sunny ..." -> "a sunny ...")."""
    return {rid: env_text(text.split(": ", 1)[1]).rstrip(".") for rid, text in cast.PLACES.items()}


JUNGLE_ARTS = ("landscape", "portrait")
JUNGLE_BACKGROUNDS = ("journey", "grove", "pond", "cliffs", "river")  # game/environment/JungleBackdrop.tsx JUNGLE_VARIANTS
_BG_PLACE = {"grove": "number_meadow", "pond": "fact_forest", "cliffs": "place_valley", "river": "balance_bay"}


def jungle_map_prompt(art: str) -> str:
    """The Jungle's map (landscape or portrait), the layout cast.WORLD_MAP uses, in the jungle's chibi look."""
    p = _jungle_places()
    if art == "landscape":
        layout = ("A wide winding sandy path enters at the bottom left, visits four big clearly separate places and leaves at "
                  f"the right edge. Bottom left: {p['number_meadow']}. Top left: {p['fact_forest']}. Top right: "
                  f"{p['place_valley']}. Bottom right: {p['balance_bay']}")
    else:
        layout = ("A wide winding sandy path enters at the bottom and zigzags up through four big clearly separate places, one "
                  f"above the other. Bottom: {p['number_meadow']}. Above it: {p['fact_forest']}. Above that: "
                  f"{p['place_valley']}. Top: {p['balance_bay']}")
    return (f"A chibi cartoon landscape of {LAND_NOUN['jungle']} for a preschool kids game, seen from above at a gentle tilt "
            f"like a game's level map, filling the whole picture edge to edge: no paper, no page, no border, no frame. {layout}. "
            f"The look of the whole land: {land_look('jungle')}. {STYLE_ENV}.")


def jungle_background_prompt(scene: str) -> str:
    """A jungle backdrop: `journey` is the open clearing behind every screen off the map; the others are a close-up of one
    map place with its empty stage on the left third and a calm open middle where the board sits."""
    if scene == "journey":
        what = ("A jungle clearing seen at a gentle three-quarter angle, rounded jungle plants and big glossy leaves around "
                "the edges, a soft leafy canopy along the top, a calm open space in the middle")
    else:
        what = (f"A close-up of one place in a jungle, eye level: {_jungle_places()[_BG_PLACE[scene]]}. The empty stage is on "
                "the left third of the picture; the middle and right are a calm open soft space with gentle plants at the edges")
    return f"{what}, for a preschool kids game. The look: {land_look('jungle')}. {STYLE_ENV}."


def place_scene_prompt(place_id: str) -> str:
    """The close-up scene behind one place's activity in any land beyond the Jungle, in that land's chibi look."""
    for land_id, land in cast.LANDS.items():
        if place_id in land["places"]:
            p = land["places"][place_id]
            return (f"A close-up of one place in {LAND_NOUN[land_id]} for a preschool kids game, eye level. {_stage(p['stage'])}. "
                    "The empty stage is on the left third of the picture; the middle and right are a calm open soft space "
                    f"with gentle scenery at the edges. The look: {land_look(land_id)}. {STYLE_ENV}.")
    raise KeyError(f"no land beyond the Jungle has a place {place_id}")


def loop_key(name: str) -> str:
    """An ambient loop's preview file name, as scripts/docs/build-chibi-spec.mjs spells it."""
    return re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9]+", "-", name.lower()))
