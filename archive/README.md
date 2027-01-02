# Original game prototypes

The files in this directory are the original game sources for the unified-game project, plus archived integration uploads.

## Source projects

1. `Bayside Island Garage Edition.html`
2. `Cybercab-Robotaxi-Fase3-Polished-Playable.zip`
3. `Cybercab-Robotaxi-v0.54.0-production.zip`

Inspect both ZIP files completely, including nested folders, source files, assets, configuration, and documentation. Do not assume a ZIP contains only one project or that its filename fully describes its contents.

Additional source and fix archives kept for provenance and the integration helper (`tools/integration/apply_archive_integration.py`):

- `VIBE-cinematics.zip.part001` / `VIBE-cinematics.zip.part002`
- `single_interiors.zip`
- `gtao-horizon-fix.zip`
- `integration-inputs/BAYSIDE_Cybercab_implementation_bundle.zip`
- `integration-inputs/samenhang-bestanden.zip`
- `integration-inputs/samenhang-bestanden-latest.zip`

The root uploads `module9-complete.zip` and the duplicate root `samenhang-bestanden.zip` were removed on 2027-01-02 after verification: Module 9 is already in `src/game/interiors/`, and the latest upload is identical to `integration-inputs/samenhang-bestanden-latest.zip`.

## Use in the unified game

These prototypes are source material, not a forbidden area.

The integration team is authorized to:
- Inspect and run prototypes when technically safe and useful for analysis.
- Extract files and assets.
- Reuse, copy, adapt, port, or rewrite code.
- Merge functionality and assets into the new project.
- Change or reorganize the new project's architecture to support integration.

There is no blanket rule forbidding imports or runtime use of material originating here. Choose a technically sound integration approach that results in one coherent game rather than disconnected prototype silos.

## Preserve functionality

Create an inventory of all relevant features in all three projects. Account for each feature in the unified game. When systems overlap, compare their actual capabilities and preserve the union of useful behaviours, modes, options, and features.

Keep track of source provenance when practical, especially for third-party assets and dependencies. Original archives may be retained for reference and traceability, but preserving their exact structure must not prevent necessary integration work.
