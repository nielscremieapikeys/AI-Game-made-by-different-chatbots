# Archive: reference only

This directory is reserved for the owner's existing standalone prototypes and historical reference material.

## Strict isolation rule

**Nothing in `archive/` may be imported, required, dynamically loaded, bundled, executed, or used as a runtime dependency by the new game.**

- Do not add archive paths to source aliases, build roots, bundler inputs, runtime manifests, or test discovery.
- Do not copy prototype code into `src/` automatically.
- Inspect archived material only as reference when the owner asks for it.
- Reimplement any approved idea in the current architecture; do not wire the prototype into the new codebase.
- Record origin and context for archived items where known.

No prototypes are included in the initial 0.0.1 baseline.
