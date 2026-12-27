# Curriculum Mapping & Benchmarks

Pedagogical standards alignment, competitor analysis datasets, and voice/narration scoping artifacts for K-2 learning progression.

## Inventory

- `architecture.md` — Curriculum architecture linking activity families to CCSS skills and progressions.
- `k5-activities.psv` — The K-5 activity table as the plan wrote it (Doc tab "Build brief: activities", 2026-12-27 copy, with the Dec 26 "what the animal does" wording): 204 lines, one per activity, 12 fields split by `|`: land, place, animal, grade, proposed skill id, skill, Washington 2026 standards, boards (`*` = new), what the animal does, what the child thinks about, research change (`keep` = as it was), evidence. A record, not the source: `story/activities/` is the typed list both engines read, and its test compares every row to this file field by field.
- `land-alignment.json`, `land-alignment.md` — Cross-land curriculum concept alignment dataset and specification.
- `research-competitors.json` — Structured feature comparison dataset across early-learning competitors.
- `research-voice.json` — Voice-first narration design dataset.
- `standards.md` — Common Core K–2 standards mapping and progression reference.

## Progress Log

### 2026-12-27
- Added `k5-activities.psv`, the 204-row K-5 activity table, word for word; `story/activities/` is the typed list built from it, and `architecture.md` points there.

### 2026-12-13
- Integrated `standards.md` from `feat/curriculum-waves`.
- Integrated `land-alignment.json` and `land-alignment.md` from `claude/cool-mayer-anbxg7`.

### 2026-12-10
- Added `docs/curriculum/README.md` with complete file inventory.
