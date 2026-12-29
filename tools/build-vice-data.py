#!/usr/bin/env python3
"""Compact the Cybercab world datasets into public/assets/cybercab/vice.json.

Input: the JSON written by the archive extractor (all JSON.parse datasets of the Cybercab bundle), e.g.
  git show origin/integration/chatgpt-playable-foundation:public/data/cybercab/source-datasets.json > cc.json
  python3 tools/build-vice-data.py cc.json
"""
import json, pathlib, sys

data = json.load(open(sys.argv[1]))["datasets"]
r = lambda v: round(v, 2)
heroes = {b["id"]: b for b in data["Jm"]}

def building(b):
    p, f, c = b["position"], b["footprint"], b.get("colorScheme", {})
    hero = heroes.get(b["id"])
    sign = (hero or b).get("signage", {}).get("text") if isinstance((hero or b).get("signage"), dict) else None
    return [r(p["x"]), r(p["z"]), r(b["rotationY"]), r(f["width"]), r(f["depth"]), r(b["height"]),
            c.get("stucco", "#f4ebd0"), c.get("trim", "#ffffff"), c.get("neonAccent", "#2ee6d6"), b["archetype"], sign]

ids = {b["id"] for b in data["Cb"]}
out = {
    "buildings": [building(b) for b in data["Cb"]] + [building(b) for b in data["Jm"] if b["id"] not in ids],
    "palms": [[r(p["position"]["x"]), r(p["position"]["z"]), r(p["height"]), r(p["rotationY"]), p["species"]]
              for p in data["Xm"] + data["Ob"]],
    "lamps": [[r(p["position"]["x"]), r(p["position"]["z"]), r(p["rotationY"])] for p in data["jm"] + data["Tb"]],
    "furniture": [[p["kind"], r(p["position"]["x"]), r(p["position"]["z"]), r(p["rotationY"]), p.get("color", "#cccccc")]
                  for p in data["Kb"]],
}
dest = pathlib.Path(__file__).resolve().parent.parent / "public/assets/cybercab/vice.json"
dest.write_text(json.dumps(out, separators=(",", ":")))
print({k: len(v) for k, v in out.items()}, dest.stat().st_size)
