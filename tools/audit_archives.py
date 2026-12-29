#!/usr/bin/env python3
"""Read-only inventory of archived game sources; never executes archive contents."""
from __future__ import annotations

import csv
import hashlib
import html
import io
import json
import re
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parents[1]
ARCHIVE_DIR = ROOT / "archive"
OUT_DIR = ROOT / "audit-output"
EXTRACT_DIR = OUT_DIR / "source-extracts"

TEXT_EXTENSIONS = {
    ".html", ".htm", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx",
    ".css", ".scss", ".sass", ".json", ".md", ".txt", ".glsl", ".vert",
    ".frag", ".wgsl", ".xml", ".svg", ".yml", ".yaml", ".toml", ".vue",
    ".svelte", ".shader", ".material"
}
SKIP_PARTS = {
    "node_modules", "vendor", "vendors", "coverage",
    ".git", ".cache", ".vite", "third_party", "third-party"
}
FEATURE_PATTERNS = {
    "vehicles_and_driving": r"\b(vehicle|vehicles|car|cars|drive|driving|handling|steer|steering|wheel|wheels|tire|tyre|engine|gearbox|transmission|suspension|brake|damage)\b",
    "garage_and_customization": r"\b(garage|dealership|dealer|catalogue|catalog|owned.?car|customi[sz]|upgrade|tuning|repair|paint|rim|body.?kit|inventory)\b",
    "robotaxi_and_autonomy": r"\b(robotaxi|taxi.?mode|autopilot|self.?driv|autonomous|fsd|waypoint|route.?follow|summon|destination|drop.?off|pick.?up)\b",
    "traffic_and_pedestrians": r"\b(traffic|pedestrian|npc|walker|vehicle.?ai|lane|intersection|signal|crosswalk|yield|spawn.?point|navigation.?mesh)\b",
    "world_and_environment": r"\b(world|island|district|terrain|coast|ocean|water|beach|road|street|building|interior|vegetation|streaming|chunk|weather|time.?of.?day)\b",
    "ui_phone_and_hud": r"\b(phone|mobile|app|hud|dashboard|speedometer|minimap|map|reality.?view|menu|garage.?ui|tablet|screen|interface)\b",
    "missions_and_economy": r"\b(mission|job|contract|economy|cash|money|wallet|currency|reward|payment|fare|passenger|progression|save.?game)\b",
    "rendering_and_graphics": r"\b(three\.?js|webgl|shader|material|pbr|texture|lighting|shadow|reflection|post.?process|bloom|ambient.?occlusion|god.?ray|sun.?ray|tone.?mapping)\b",
    "audio_and_feedback": r"\b(audio|sound|music|engine.?sound|horn|sfx|soundtrack|voice|notification)\b",
}
SOURCE_LIMIT_PER_FILE = 8 * 1024 * 1024
SOURCE_LIMIT_TOTAL = 48 * 1024 * 1024
SNIPPET_LIMIT_PER_CATEGORY = 5
SNIPPET_WINDOW = 190


def safe_output_path(base: Path, relative: str) -> Path:
    parts = [p for p in PurePosixPath(relative).parts if p not in ("", ".", "..")]
    target = base.joinpath(*parts)
    if base.resolve() not in target.resolve().parents and target.resolve() != base.resolve():
        raise ValueError(f"Unsafe archive path: {relative}")
    return target


def decode_text(data: bytes) -> str:
    for encoding in ("utf-8", "utf-8-sig", "cp1252", "latin-1"):
        try:
            return data.decode(encoding)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", errors="replace")


def should_skip(path: str) -> bool:
    parts = {part.lower() for part in PurePosixPath(path).parts}
    return bool(parts & SKIP_PARTS)


def analyze_text(source_id: str, display_path: str, data: bytes, report_rows: list, evidence: dict) -> None:
    text = decode_text(data)
    for category, pattern in FEATURE_PATTERNS.items():
        matches = list(re.finditer(pattern, text, flags=re.IGNORECASE))
        if not matches:
            continue
        category_record = evidence.setdefault(source_id, {}).setdefault(category, {"match_count": 0, "files": []})
        category_record["match_count"] += len(matches)
        file_record = {"path": display_path, "matches": len(matches), "snippets": []}
        seen = set()
        for match in matches:
            start = max(0, match.start() - SNIPPET_WINDOW)
            end = min(len(text), match.end() + SNIPPET_WINDOW)
            snippet = re.sub(r"\s+", " ", text[start:end]).strip()
            if snippet and snippet not in seen and len(file_record["snippets"]) < SNIPPET_LIMIT_PER_CATEGORY:
                seen.add(snippet)
                file_record["snippets"].append(snippet)
        category_record["files"].append(file_record)
        report_rows.append({
            "source": source_id,
            "path": display_path,
            "category": category,
            "match_count": len(matches),
            "sample": file_record["snippets"][0] if file_record["snippets"] else ""
        })


def main() -> int:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    EXTRACT_DIR.mkdir(parents=True, exist_ok=True)
    inventory = []
    evidence = {}
    evidence_rows = []
    source_files = []
    source_bytes_written = 0
    source_errors = []

    for archive_path in sorted(p for p in ARCHIVE_DIR.iterdir() if p.is_file()):
        source_id = archive_path.name
        suffix = archive_path.suffix.lower()

        if suffix in (".html", ".htm"):
            data = archive_path.read_bytes()
            text = decode_text(data)
            inventory.append({
                "source": source_id,
                "path": archive_path.name,
                "kind": "standalone-html",
                "uncompressed_bytes": len(data),
                "compressed_bytes": archive_path.stat().st_size,
                "sha256": hashlib.sha256(data).hexdigest(),
                "extension": suffix,
            })
            analyze_text(source_id, archive_path.name, data, evidence_rows, evidence)
            if source_bytes_written + len(data) <= SOURCE_LIMIT_TOTAL:
                html_target = safe_output_path(EXTRACT_DIR / source_id, archive_path.name)
                html_target.parent.mkdir(parents=True, exist_ok=True)
                html_target.write_bytes(data)
                source_bytes_written += len(data)
                source_files.append({
                    "source": source_id,
                    "path": archive_path.name,
                    "bytes": len(data),
                    "extracted_path": str(html_target.relative_to(OUT_DIR)),
                })
            title_match = re.search(r"<title[^>]*>(.*?)</title>", text, flags=re.I | re.S)
            evidence.setdefault(source_id, {})["html_structure"] = {
                "external_script_sources": re.findall(r"<script\b[^>]*\bsrc\s*=\s*['\"]([^'\"]+)", text, flags=re.I)[:200],
                "inline_script_count": len(re.findall(r"<script\b(?![^>]*\bsrc\s*=)[^>]*>", text, flags=re.I)),
                "title": html.unescape(title_match.group(1)).strip()[:200] if title_match else "",
            }
            continue

        if suffix != ".zip":
            continue

        try:
            with zipfile.ZipFile(archive_path) as zf:
                infos = zf.infolist()
                total_uncompressed = sum(i.file_size for i in infos if not i.is_dir())
                inventory.append({
                    "source": source_id,
                    "kind": "zip",
                    "archive_bytes": archive_path.stat().st_size,
                    "entry_count": len(infos),
                    "file_count": sum(not i.is_dir() for i in infos),
                    "total_uncompressed_bytes": total_uncompressed,
                    "comment": decode_text(zf.comment) if zf.comment else "",
                })

                for info in infos:
                    if info.is_dir():
                        continue
                    relative = info.filename
                    ext = PurePosixPath(relative).suffix.lower()
                    inventory.append({
                        "source": source_id,
                        "path": relative,
                        "kind": "file",
                        "uncompressed_bytes": info.file_size,
                        "compressed_bytes": info.compress_size,
                        "compression": info.compress_type,
                        "crc32": f"{info.CRC:08x}",
                        "extension": ext,
                        "skipped_directory": should_skip(relative),
                    })

                    if should_skip(relative) or ext not in TEXT_EXTENSIONS:
                        continue
                    if info.file_size > SOURCE_LIMIT_PER_FILE:
                        source_errors.append(f"Large text candidate not extracted: {source_id}!/{relative} ({info.file_size} bytes)")
                        continue
                    if source_bytes_written + info.file_size > SOURCE_LIMIT_TOTAL:
                        source_errors.append(f"Extraction budget reached; skipped {source_id}!/{relative}")
                        continue
                    try:
                        data = zf.read(info)
                    except Exception as exc:
                        source_errors.append(f"Could not read {source_id}!/{relative}: {exc}")
                        continue

                    display_path = f"{source_id}!/{relative}"
                    analyze_text(source_id, display_path, data, evidence_rows, evidence)
                    lower_name = PurePosixPath(relative).name.lower()
                    is_generated = (
                        lower_name.endswith(".min.js")
                        or lower_name.endswith(".bundle.js")
                        or ".chunk." in lower_name
                        or lower_name.endswith(".map")
                    )
                    if not is_generated:
                        target = safe_output_path(EXTRACT_DIR / source_id, relative)
                        target.parent.mkdir(parents=True, exist_ok=True)
                        target.write_bytes(data)
                        source_bytes_written += len(data)
                        source_files.append({
                            "source": source_id,
                            "path": relative,
                            "bytes": len(data),
                            "extracted_path": str(target.relative_to(OUT_DIR)),
                        })

                nested_infos = [i for i in infos if not i.is_dir() and i.filename.lower().endswith(".zip")]
                for nested in nested_infos:
                    if nested.file_size > 60 * 1024 * 1024:
                        source_errors.append(f"Nested archive too large to inspect: {source_id}!/{nested.filename}")
                        continue
                    try:
                        with zipfile.ZipFile(io.BytesIO(zf.read(nested))) as nested_zip:
                            for nested_info in nested_zip.infolist():
                                if not nested_info.is_dir():
                                    inventory.append({
                                        "source": source_id,
                                        "path": f"{nested.filename}!/{nested_info.filename}",
                                        "kind": "nested-zip-file",
                                        "uncompressed_bytes": nested_info.file_size,
                                        "compressed_bytes": nested_info.compress_size,
                                        "extension": PurePosixPath(nested_info.filename).suffix.lower(),
                                    })
                    except Exception as exc:
                        source_errors.append(f"Could not inspect nested archive {source_id}!/{nested.filename}: {exc}")
        except zipfile.BadZipFile as exc:
            source_errors.append(f"Bad ZIP archive {source_id}: {exc}")
        except Exception as exc:
            source_errors.append(f"Could not scan {source_id}: {exc}")

    (OUT_DIR / "inventory.json").write_text(json.dumps(inventory, indent=2, ensure_ascii=False), encoding="utf-8")
    (OUT_DIR / "feature-evidence.json").write_text(json.dumps(evidence, indent=2, ensure_ascii=False), encoding="utf-8")
    with (OUT_DIR / "source-files.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=["source", "path", "bytes", "extracted_path"])
        writer.writeheader()
        writer.writerows(source_files)
    with (OUT_DIR / "feature-evidence.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=["source", "path", "category", "match_count", "sample"])
        writer.writeheader()
        writer.writerows(evidence_rows)

    lines = [
        "# Archived source audit",
        "",
        "Generated in GitHub Actions. This read-only audit inventories source archives and never executes archive contents.",
        "",
        "## Summary",
        "",
        f"- Entries inventoried: {len(inventory)}",
        f"- Text source files extracted for review: {len(source_files)}",
        f"- Text source bytes extracted: {source_bytes_written:,}",
        f"- Feature evidence records: {len(evidence_rows)}",
        f"- Warnings: {len(source_errors)}",
        "",
        "## Sources",
        "",
    ]
    for item in inventory:
        if item.get("kind") == "zip":
            lines.append(f"- **{item['source']}**: {item['file_count']} files, {item['total_uncompressed_bytes']:,} uncompressed bytes.")
        elif item.get("kind") == "standalone-html":
            lines.append(f"- **{item['source']}**: standalone HTML, {item['uncompressed_bytes']:,} bytes.")
    zip_maps = {}
    for item in inventory:
        if item.get("kind") != "file" or not str(item.get("source", "")).lower().endswith(".zip"):
            continue
        normalized_path = item["path"][5:] if item["path"].startswith("dist/") else item["path"]
        zip_maps.setdefault(item["source"], {})[normalized_path] = item

    zip_names = sorted(zip_maps)
    lines += ["", "## Cybercab build comparison", ""]
    if len(zip_names) >= 2:
        first_name, second_name = zip_names[:2]
        first_map, second_map = zip_maps[first_name], zip_maps[second_name]
        shared = set(first_map) & set(second_map)
        same_crc = [p for p in shared if first_map[p].get("crc32") == second_map[p].get("crc32")]
        different_crc = [p for p in shared if first_map[p].get("crc32") != second_map[p].get("crc32")]
        lines.append(f"- Compared {first_name} with {second_name}, normalizing a leading dist/ folder.")
        lines.append(f"- Shared paths: {len(shared)}; identical CRC32: {len(same_crc)}; differing CRC32: {len(different_crc)}.")
        lines.append(f"- Only in {first_name}: {len(set(first_map) - set(second_map))}.")
        lines.append(f"- Only in {second_name}: {len(set(second_map) - set(first_map))}.")
        if different_crc:
            lines.append("- Different files:")
            lines.extend([f"  - {p}: {first_map[p].get('uncompressed_bytes')} vs {second_map[p].get('uncompressed_bytes')} bytes" for p in sorted(different_crc)])
        lines.append("")
    else:
        lines.append("- Fewer than two ZIP sources were found for a build comparison.")
        lines.append("")

    lines += ["## Feature keyword evidence", ""]
    for source_id, categories in evidence.items():
        lines += [f"### {source_id}", ""]
        for category, record in categories.items():
            if category == "html_structure":
                continue
            lines.append(f"- **{category}**: {record['match_count']} keyword hits in {len(record['files'])} files.")
            for file_record in record["files"][:8]:
                lines.append(f"  - {file_record['path']} ({file_record['matches']} hits)")
                for snippet in file_record["snippets"][:2]:
                    lines.append(f"    - {snippet[:360]}")
        lines.append("")
    if source_errors:
        lines += ["## Warnings", ""]
        lines += [f"- {error}" for error in source_errors]
    (OUT_DIR / "AUDIT_REPORT.md").write_text("\n".join(lines) + "\n", encoding="utf-8")

    with zipfile.ZipFile(OUT_DIR / "selected-source-files.zip", "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as out_zip:
        for path in EXTRACT_DIR.rglob("*"):
            if path.is_file():
                out_zip.write(path, path.relative_to(OUT_DIR).as_posix())

    print((OUT_DIR / "AUDIT_REPORT.md").read_text(encoding="utf-8"))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
