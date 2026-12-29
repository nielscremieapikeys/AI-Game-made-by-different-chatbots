#!/usr/bin/env python3
"""Safely extract JSON.parse data literals from the archived Cybercab bundle.

This does not execute JavaScript. It reads only JSON string literals passed to
JSON.parse, then parses those strings as JSON and writes a data-only snapshot.
"""
from __future__ import annotations

import ast
import json
import re
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE = ROOT / "archive" / "Cybercab-Robotaxi-v0.54.0-production.zip"
BUNDLE_PATH = "assets/index-ZQQV1x2t.js"
OUTPUT = ROOT / "public" / "data" / "cybercab" / "source-datasets.json"
REPORT = ROOT / "reports" / "cybercab-source-datasets.md"

# Names and likely roles are based on the source bundle's data declarations.
# Variables without JSON.parse literals are intentionally not fabricated.
KNOWN_ROLES = {
    "Pb": "road definitions with points, lanes, widths, speed limits and connections",
    "kb": "road-linked spatial objects / intersection references",
    "Rb": "signalised intersection definitions and phase timing",
    "Ib": "district polygons, area, building membership and use",
    "Cb": "building records, archetypes, entrances, footprints and interior metadata",
    "Sb": "sidewalk polygon segments linked to roads",
    "Ob": "palm / foliage placement records",
    "Tb": "streetlamp placement and lighting records",
    "Lb": "marina / harbour compound definition",
    "Gb": "traffic-signal pole/head placement records",
    "Ub": "crosswalk geometry and markings",
    "Kb": "street furniture placement records",
    "ez": "vehicle tuning presets (sports car, SUV, police interceptor)",
    "FF": "interior template definitions, rooms, walls, navigation and collision bounds",
    "qm": "sidewalk / frontage bands referenced by the Ocean Drive world schema",
    "Jm": "base building definitions referenced by the Ocean Drive world schema",
    "Xm": "palm tree placements referenced by the Ocean Drive world schema",
    "jm": "streetlamp placements referenced by the Ocean Drive world schema",
    "Zm": "beach-wall geometry/configuration",
    "$m": "sand, dune vegetation, waterline, ocean and lifeguard tower settings",
    "tb": "crosswalk, street-item and vista-point world metadata",
    "ob": "Robotaxi curb pickup/dropoff zones"
}

SCHEMA_BINDINGS = {
    "roads": "Vm",
    "sidewalks": "qm",
    "buildings": "Jm",
    "palmTrees": "Xm",
    "streetLamps": "jm",
    "beachWall": "Zm",
    "beachOcean": "$m",
    "robotaxiStops": "eb",
    "streetFurniture": "tb",
    "expansionSockets": "rb",
    "expansionConnectors": "ib",
    "trafficRule": "sb",
    "trafficLightPoles": "ab",
    "curbPickupZones": "ob"
}


def parse_js_string_literal(source: str, quote_index: int) -> tuple[str, int]:
    quote = source[quote_index]
    index = quote_index + 1
    escaped = False

    while index < len(source):
        char = source[index]
        if escaped:
            escaped = False
        elif char == "\\":
            escaped = True
        elif char == quote:
            literal = source[quote_index:index + 1]
            if quote == '"':
                value = json.loads(literal)
            else:
                value = ast.literal_eval(literal)
            return value, index + 1
        index += 1

    raise ValueError("Unterminated JavaScript string literal")


def find_json_parse_datasets(bundle: str) -> dict[str, object]:
    datasets: dict[str, object] = {}
    pattern = re.compile(r"(?<![\w$])([A-Za-z_$][\w$]*)\s*=\s*JSON\.parse\(")

    for match in pattern.finditer(bundle):
        variable = match.group(1)
        index = match.end()
        while index < len(bundle) and bundle[index].isspace():
            index += 1

        if index >= len(bundle) or bundle[index] not in ("'", '"'):
            continue

        try:
            json_text, _ = parse_js_string_literal(bundle, index)
            parsed = json.loads(json_text)
        except (ValueError, SyntaxError, json.JSONDecodeError):
            continue

        if isinstance(parsed, (dict, list)):
            datasets[variable] = parsed

    return datasets


def describe(value: object) -> tuple[str, int | None, list[str]]:
    if isinstance(value, list):
        keys = list(value[0].keys()) if value and isinstance(value[0], dict) else []
        return "array", len(value), keys
    if isinstance(value, dict):
        return "object", len(value), list(value.keys())
    return type(value).__name__, None, []


def main() -> int:
    if not ARCHIVE.exists():
        raise FileNotFoundError(f"Cybercab source archive not found: {ARCHIVE}")

    with zipfile.ZipFile(ARCHIVE) as archive:
        bundle = archive.read(BUNDLE_PATH).decode("utf-8", errors="replace")

    datasets = find_json_parse_datasets(bundle)
    if not datasets:
        raise RuntimeError("No JSON.parse datasets were extracted from the Cybercab bundle")

    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(parents=True, exist_ok=True)

    payload = {
        "source": {
            "archive": ARCHIVE.name,
            "bundle": BUNDLE_PATH,
            "bundle_bytes": len(bundle.encode("utf-8")),
            "extraction_method": "static JSON.parse string-literal extraction; JavaScript not executed",
            "world_layout": "cybercab.oceanDriveLayout",
            "world_layout_version": "1.1.0",
            "world_description": "Closed Ocean Drive coastal boulevard loop with north/south turnarounds and a return street behind Art Deco hotels.",
            "world_units": "metres",
            "world_axes": {"right": "+X", "up": "+Y", "forward": "+Z"},
            "handedness": "right"
        },
        "schema_bindings": SCHEMA_BINDINGS,
        "datasets": datasets
    }
    OUTPUT.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")

    lines = [
        "# Cybercab source-data extraction",
        "",
        f"- Source: \`{ARCHIVE.name}!/{BUNDLE_PATH}\`",
        f"- Bundle size: {len(bundle.encode('utf-8')):,} bytes",
        f"- Extracted JSON.parse datasets: {len(datasets)}",
        "- Extraction is static: the JavaScript application bundle is not executed.",
        "- World layout: \`cybercab.oceanDriveLayout\` version \`1.1.0\`.",
        "- Units: metres; axes: right +X, up +Y, forward +Z; right-handed.",
        "",
        "## Schema bindings",
        "",
        "| World field | Bundle variable | Extracted here |",
        "|---|---|---|"
    ]
    for field, variable in SCHEMA_BINDINGS.items():
        lines.append(f"| \`{field}\` | \`{variable}\` | {'yes' if variable in datasets else 'no - JavaScript object literal, not a JSON.parse string'} |")

    lines += ["", "## Extracted datasets", "", "| Variable | Inferred role | Type | Records / keys | First-record fields |", "|---|---|---|---:|---|"]
    for variable, value in sorted(datasets.items()):
        kind, count, keys = describe(value)
        amount = str(count) if count is not None else str(len(keys))
        fields = ", ".join(keys[:12])
        role = KNOWN_ROLES.get(variable, "Unclassified embedded dataset; inspect before integration")
        lines.append(f"| \`{variable}\` | {role} | {kind} | {amount} | {fields} |")

    lines += [
        "",
        "## Integration note",
        "",
        "The embedded data uses +Z as forward. The unified runtime currently uses vehicle-local -Z. Convert coordinates and headings at the data boundary and test the conversion before rendering or simulation.",
        "",
        "Variables in the schema binding table that are not extracted are ordinary JavaScript object/array literals rather than JSON.parse strings. They remain discoverable in the source bundle and must not be silently represented as empty data."
    ]
    REPORT.write_text("\n".join(lines) + "\n", encoding="utf-8")

    print("\n".join(lines))
    print(f"\nWrote {OUTPUT} ({OUTPUT.stat().st_size:,} bytes)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
