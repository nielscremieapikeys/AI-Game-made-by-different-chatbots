# Changelog

## [0.1.1] - 2026-12-29

### Added
- Reproducible GitHub Actions archive audit and evidence artifact.
- Full file/path/size/CRC inventory for both Cybercab archives and selected text source extraction.
- Feature evidence index for Bayside HTML and the shared Cybercab application bundle.
- Detailed integration matrix grounded in the second successful audit run.

### Changed
- Confirmed the Fase 3 and v0.54 Cybercab packages share 105 paths with identical CRC32 checksums; Fase 3 only adds two Windows launch scripts.
- Added explicit source coordinate conversion requirement: Cybercab forward +Z to unified vehicle-local forward -Z.
- Upgraded Vite to patched 7.3.8 and changed the default dev server to localhost-only.
- Added manual production chunk separation for Three.js and Rapier.

### Verified
- Archive audit run 52428131270 completed successfully.
- TypeScript and production build passed on the earlier Vite 7.0.0 foundation commit; post-security-upgrade build is awaiting CI verification.

### Known limitations
- The current car is an initial arcade rigid-body controller, not a validated wheel/suspension model.
- The runtime is not yet browser-playtested.
- Source features are mapped but not yet integrated into the unified runtime.
- Asset provenance/licence review remains open.

## [0.1.0] - 2026-12-29

### Added
- First Vite + TypeScript application shell.
- Three.js scene renderer with shadows, tone mapping, fog and follow camera.
- Rapier 3D physics world and initial rigid-body vehicle controller.
- Initial circular island blockout, five district zones, road network and placeholder buildings.
- Basic driving HUD and ZQSD input handling.
- AI contributor guide, current-state report, development backlog and decision records.

## [0.0.2] - 2026-12-29

### Changed
- Authorised full integration and architecture reset for the three source archives.
- Removed former documentation-only scope and archive reference-only restrictions.
- Allowed prototype code and assets to be inspected, extracted, adapted and integrated.

## [0.0.1] - 2026-12-29

### Added
- Initial documentation and source directory scaffold.
