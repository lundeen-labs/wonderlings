import marimo

__generated_with = "0.24.2"
app = marimo.App(width="full")


@app.cell
def _():
    import json
    from pathlib import Path

    import altair as alt
    import duckdb
    import marimo as mo
    import pandas as pd

    return Path, alt, duckdb, json, mo, pd


@app.cell
def _(mo):
    mo.md(
        """
# Wonderlings: tooling and competitor landscape (2026-10-15)

**Problem.** Wonderlings works and is well tested, but nobody has asked which tools, pipelines and
competitor ideas would most improve it next, or which ones would break its promises (no accounts,
no data collection, no timers, no streaks).

**Context.** Four research agents covered top K-2 maths apps, kids-game design and regulation, web
tooling, and the Godot and content pipelines. Four adversarial agents then checked each strand
against primary sources. Their corrections are attached to every row they touched.

**Objective.** Rank 93 candidate changes by **impact (1 to 5)** against **effort (S, M, L)**. Move
the weights to see how the order changes. Full write-up:
`docs/research/2026-10-15-tooling-and-competitors.md`.
"""
    )
    return


@app.cell
def _(Path, duckdb, json, mo, pd):
    _root = Path(mo.notebook_dir()).parent
    _rows = json.loads((_root / "docs/research/2026-10-15-landscape.json").read_text(encoding="utf-8"))
    for _r in _rows:
        _r["source_count"] = len(_r.pop("sources") or [])
    _frame = pd.DataFrame(_rows)
    _frame["effort_points"] = _frame["effort"].map({"S": 1, "M": 2, "L": 3})
    con = duckdb.connect(str(Path(mo.notebook_dir()) / "research.duckdb"))
    con.register("landscape_frame", _frame)
    con.execute("CREATE OR REPLACE TABLE landscape AS SELECT * FROM landscape_frame")
    con.unregister("landscape_frame")
    landscape = con.execute("SELECT * FROM landscape").df()
    return con, landscape


@app.cell
def _(landscape, mo):
    strand_pick = mo.ui.multiselect(
        options=sorted(landscape["strand"].unique()),
        value=sorted(landscape["strand"].unique()),
        label="Research strand",
    )
    verdict_pick = mo.ui.multiselect(
        options=["adopt", "trial", "avoid", "already_have"],
        value=["adopt", "trial"],
        label="Verdict",
    )
    impact_weight = mo.ui.slider(1, 5, value=3, step=1, label="Weight on impact", show_value=True)
    effort_weight = mo.ui.slider(0, 5, value=2, step=1, label="Penalty per effort step (S=1, M=2, L=3)", show_value=True)
    search_box = mo.ui.text(placeholder="filter by name, e.g. playwright", label="Search")
    mo.hstack([strand_pick, verdict_pick, impact_weight, effort_weight, search_box], wrap=True)
    return effort_weight, impact_weight, search_box, strand_pick, verdict_pick


@app.cell
def _(con, effort_weight, impact_weight, search_box, strand_pick, verdict_pick):
    _strands = list(strand_pick.value) or ["__none__"]
    _verdicts = list(verdict_pick.value) or ["__none__"]
    ranked = con.execute(
        """
        SELECT name, strand, category, verdict, impact, effort,
               impact * ? - effort_points * ? AS priority_score,
               cost, privacy_risk, verifier_correction, why_for_wonderlings, what_it_is, status,
               effort_points, origin, source_count,
               effort_points + (hash(name) % 100) / 250.0 - 0.2 AS effort_jittered,
               impact + (hash(name || 'y') % 100) / 300.0 - 0.17 AS impact_jittered
        FROM landscape
        WHERE strand IN (SELECT unnest(?)) AND verdict IN (SELECT unnest(?))
          AND lower(name) LIKE '%' || lower(?) || '%'
        ORDER BY priority_score DESC, impact DESC, name
        """,
        [impact_weight.value, effort_weight.value, _strands, _verdicts, search_box.value],
    ).df()
    return (ranked,)


@app.cell
def _(alt, mo, ranked):
    _palette = alt.Scale(
        domain=["adopt", "trial", "avoid", "already_have"],
        range=["#E69F00", "#56B4E9", "#0072B2", "#999999"],
    )
    _shapes = alt.Scale(
        domain=["competitors", "design", "web-tooling", "godot-and-content"],
        range=["circle", "square", "triangle-up", "diamond"],
    )
    _chart = (
        alt.Chart(ranked)
        .mark_point(size=160, filled=True, opacity=0.85)
        .encode(
            x=alt.X("effort_jittered:Q", title="Effort (1 = small, 2 = medium, 3 = large)", scale=alt.Scale(domain=[0.5, 3.5])),
            y=alt.Y("impact_jittered:Q", title="Impact on Wonderlings (1 to 5)", scale=alt.Scale(domain=[0.5, 5.5])),
            color=alt.Color("verdict:N", scale=_palette, title="Verdict"),
            shape=alt.Shape("strand:N", scale=_shapes, title="Strand"),
            tooltip=["name", "verdict", "impact", "effort", "priority_score", "cost", "verifier_correction"],
        )
        .properties(width=720, height=380, title="Each point is one candidate change: top-left is high impact for little effort")
        .interactive()
    )
    picked = mo.ui.altair_chart(_chart)
    mo.vstack([
        mo.md(
            f"""
**How to read it.** Orange = adopt, sky blue = trial, dark blue = avoid, grey = already in the repo.
Shape shows the strand. Hover a point for its cost and the verifier's correction. Drag a box to
filter the ranked table below. **{len(ranked)} items** match the current filters.
"""
        ),
        picked,
    ])
    return (picked,)


@app.cell
def _(mo, picked, ranked):
    _sel = picked.value
    _view = ranked if _sel is None or len(_sel) == 0 else ranked[ranked["name"].isin(_sel["name"])]
    mo.vstack([
        mo.md("### Ranked list (priority = impact x weight - effort x penalty)"),
        mo.ui.table(
            _view[["name", "strand", "verdict", "impact", "effort", "priority_score", "cost", "verifier_correction"]],
            page_size=15,
            selection=None,
        ),
    ])
    return


@app.cell
def _(mo, ranked):
    detail_pick = mo.ui.dropdown(options=list(ranked["name"]), value=list(ranked["name"])[0] if len(ranked) else None, label="Open one item")
    detail_pick
    return (detail_pick,)


@app.cell
def _(detail_pick, mo, ranked):
    _md = mo.md("Nothing selected.")
    if detail_pick.value is not None:
        _r = ranked[ranked["name"] == detail_pick.value].iloc[0]
        _text = (
            f"### {_r['name']}\n\n"
            f"**Verdict:** {_r['verdict']} · **Impact:** {_r['impact']} of 5 · **Effort:** {_r['effort']} · "
            f"**Cost:** {_r['cost'] or 'n/a'}\n\n"
            f"**What it is.** {_r['what_it_is']}\n\n"
            f"**Why for Wonderlings.** {_r['why_for_wonderlings']}\n\n"
            f"**Privacy risk.** {_r['privacy_risk'] or 'n/a'}\n\n"
            f"**Verifier correction.** {_r['verifier_correction'] or 'none: the verifier confirmed it or did not check it'}\n\n"
            f"**Status checked.** {_r['status'] or 'n/a'} · **Sources cited:** {_r['source_count']}"
        )
        _md = mo.md(_text)
    _md
    return


@app.cell
def _(alt, landscape, mo):
    _columns = [
        ("strand", "Research strand"),
        ("category", "Category"),
        ("verdict", "Verdict"),
        ("effort", "Effort"),
        ("impact", "Impact (1 to 5)"),
        ("origin", "Found by (researcher or verifier)"),
        ("source_count", "Number of sources cited"),
    ]
    _panels = [
        alt.Chart(landscape)
        .mark_bar(color="#0072B2")
        .encode(
            x=alt.X(f"{_col}:N", sort="-y", title=None),
            y=alt.Y("count():Q", title="Items"),
            tooltip=[_col, "count()"],
        )
        .properties(width=230, height=150, title=_label)
        for _col, _label in _columns
    ]
    mo.vstack([
        mo.md("### Every column, one panel each (all 93 items, unfiltered)"),
        mo.ui.altair_chart(alt.concat(*_panels, columns=4)),
        mo.md("The text columns (name, what it is, why, cost, correction) are read in the ranked table and the item view above."),
    ])
    return


@app.cell
def _(con, mo):
    _summary = con.execute(
        """
        SELECT strand,
               count(*) AS items,
               round(avg(impact), 1) AS mean_impact,
               median(impact) AS median_impact,
               round(stddev_samp(impact), 1) AS standard_deviation,
               round(skewness(impact), 1) AS skewness,
               round(kurtosis(impact), 1) AS kurtosis,
               quantile_cont(impact, 0.25) AS percentile_25,
               quantile_cont(impact, 0.75) AS percentile_75,
               min(impact) AS min_impact,
               max(impact) AS max_impact
        FROM landscape GROUP BY strand ORDER BY strand
        """
    ).df()
    mo.vstack([
        mo.md("### Impact distribution by strand (the eight numbers)"),
        mo.ui.table(_summary, selection=None),
    ])
    return


@app.cell
def _(con, mo):
    _comp = con.execute(
        """
        SELECT name, verdict, impact, cost, privacy_risk, why_for_wonderlings, verifier_correction
        FROM landscape WHERE strand = 'competitors' ORDER BY impact DESC, name
        """
    ).df()
    mo.vstack([
        mo.md("### Competitor teardown: what to copy and what to avoid"),
        mo.ui.table(_comp, page_size=20, selection=None),
    ])
    return


@app.cell
def _(Path, con, json, mo, pd):
    _status_path = Path(mo.notebook_dir()).parent / "docs/plans/2026-10-15-roadmap-status.json"
    _steps = json.loads(_status_path.read_text(encoding="utf-8"))
    con.register("status_frame", pd.DataFrame(_steps))
    con.execute("CREATE OR REPLACE TABLE roadmap_status AS SELECT * FROM status_frame")
    con.unregister("status_frame")
    roadmap = con.execute("SELECT * FROM roadmap_status").df()
    mo.md(
        """
---
# Build plan: from research to shipped code (2026-10-15)

**Problem.** The research ranked what to build; this section tracks building it. Five work
packages ran in parallel git worktrees, each followed by an adversarial reviewer that tried to
break it and fixed what it found. Plan: `docs/plans/2026-10-15-research-roadmap.md`.
"""
    )
    return (roadmap,)


@app.cell
def _(mo):
    diagram_pick = mo.ui.radio(
        options={
            "What runs on every push": "pipeline",
            "How the packages were built": "workflow",
            "CPA ladder (concrete, pictorial, abstract)": "cpa",
            "Narration pipeline (extract, render, load)": "narration",
        },
        value="What runs on every push",
        label="Diagram",
    )
    diagram_pick
    return (diagram_pick,)


@app.cell
def _(diagram_pick, mo):
    _diagrams = {
        "pipeline": """flowchart LR
  push([git push]) --> ci{{ci.yml}}
  ci --> tc[typecheck] & unit[vitest] & lint[Biome a11y lint] & knip[Knip]
  ci --> build[vite build + CSP]
  build --> budget[bundle budget] & e2e[Playwright + axe<br/>keyboard play, zero third-party requests,<br/>visual snapshots] & lh[Lighthouse CI]
  push --> gd{{godot.yml}} --> gut[GUT + TS parity]
  push --> dep{{Dependabot weekly}}""",
        "workflow": """flowchart TD
  F[Foundation] --> W1[WP1 pipelines] & W2[WP2 CPA + hint overlay] & W3[WP3 sandbox, co-play, placement] & W4[WP4 Kokoro narration] & W5[WP5 Godot parity + CI]
  W1 --> R1[adversarial review + fix]
  W2 --> R2[adversarial review + fix]
  W3 --> R3[adversarial review + fix]
  W4 --> R4[adversarial review + fix]
  W5 --> R5[adversarial review + fix]
  R1 & R2 & R3 & R4 & R5 --> M[merge] --> V[full gate + browser check] --> P[push]""",
        "cpa": """stateDiagram-v2
  [*] --> Concrete: authored level
  Concrete --> Pictorial: mastery above 70%
  Pictorial --> Abstract: mastery above 70%
  Abstract --> Pictorial: 2 misses
  Pictorial --> Concrete: 2 misses or Show me with blocks
  Abstract --> Concrete: 4 misses""",
        "narration": """flowchart LR
  gen[content + story + hints] -->|extract| lines[lines.json]
  lines -->|Kokoro-82M on GPU| wav[per-line WAV]
  wav -->|ffmpeg| sprite[narration.webm + .mp3 + manifest]
  sprite --> howler[Howler sprite]
  howler -->|line missing| ws[Web Speech, on-device voices only]""",
    }
    mo.mermaid(_diagrams[diagram_pick.value])
    return


@app.cell
def _(alt, mo, roadmap):
    _shape = alt.Scale(domain=["done", "blocked", "needs-decision"], range=["circle", "cross", "triangle-up"])
    _color = alt.Scale(domain=["done", "blocked", "needs-decision"], range=["#E69F00", "#0072B2", "#CC79A7"])
    _frame = roadmap.assign(step_number=roadmap.groupby("package", sort=False).cumcount() + 1)
    _chart = (
        alt.Chart(_frame)
        .mark_point(size=220, filled=True)
        .encode(
            y=alt.Y("package:N", title="Work package", sort=None),
            x=alt.X("step_number:O", title="Step number within the package (hover for its name)"),
            color=alt.Color("status:N", scale=_color, title="Status"),
            shape=alt.Shape("status:N", scale=_shape, title="Status"),
            tooltip=["package", "step", "status", "gate", "evidence"],
        )
        .properties(width=520, height=320, title="Every step of every package: orange circle = done and its gate is green")
    )
    _done = int((roadmap["status"] == "done").sum())
    mo.vstack([
        mo.md(f"**{_done} of {len(roadmap)} steps done ({round(100 * _done / max(len(roadmap), 1))}%).** Hover a point for the gate that closed it and the measured evidence."),
        mo.ui.altair_chart(_chart),
        mo.ui.table(roadmap, page_size=40, selection=None),
    ])
    return


if __name__ == "__main__":
    app.run()
