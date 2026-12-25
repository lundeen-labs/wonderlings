"""Builds the animation review page (Zoho MA1-T67) from docs/product/chibi-spec.json and world/graph.ts.

One self-contained HTML page: all 67 animals (land, home place, idle routine, signature action) and all 14 lands
(ambient loops, background moments), with Approve / Needs change marks kept in the viewer's browser and a button
that copies the notes. Published as a claude.ai artifact for review; not part of the app.

Usage: python scripts/docs/animation-review/build.py <out.html>
"""
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parents[2]


def lands() -> list[dict]:
    spec = json.loads((ROOT / "docs/product/chibi-spec.json").read_text(encoding="utf-8"))
    graph = (ROOT / "world/graph.ts").read_text(encoding="utf-8")
    grid = {m[0]: (m[1], int(m[2]), int(m[3])) for m in
            re.findall(r'id: "(\w+)", subject: "(\w+)", host: host\("\w+"\), col: (\d), row: (\d)', graph)}
    if len(grid) != len(spec):
        raise SystemExit(f"world/graph.ts lists {len(grid)} lands, the spec {len(spec)}")
    out = []
    for land in spec:
        subject, col, row = grid[land["land"]]
        out.append({
            "id": land["land"], "name": land["land_name"], "subject": subject, "col": col, "row": row,
            "loops": [{"n": x["name"], "layer": x["layer"], "m": x["motion"], "s": x["loop_s"]} for x in land["ambient_loops"]],
            "bg": land["background_motion"],
            "animals": [{
                "id": a["id"], "name": a["name"], "species": a["species"],
                "home": a["home"].split(":")[0].split(" (")[0],
                "idle": a["idle_routine"]["beats"], "idleLen": a["idle_routine"]["length_s"],
                "idleEvery": a["idle_routine"]["every_s"],
                "sig": a["signature_action"]["name"], "prop": a["signature_action"]["home_prop"],
                "sigBeats": a["signature_action"]["beats"], "sigLen": a["signature_action"]["length_s"],
            } for a in land["animals"]],
        })
    return out


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    data = lands()
    page = (HERE / "template.html").read_text(encoding="utf-8")
    page = page.replace("__DATA__", json.dumps(data, ensure_ascii=False).replace("</", "<\\/"))
    Path(sys.argv[1]).write_text(page, encoding="utf-8")
    print(f"wrote {sys.argv[1]}: {len(data)} lands, {sum(len(x['animals']) for x in data)} animals")


if __name__ == "__main__":
    main()
