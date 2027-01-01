# Module 9 integration on Module 8

## Scope
This branch is based directly on `graphics/module-8-vegetation` and upgrades its existing three-venue interior system to the six-venue Module 9 system. The Module 8 vegetation code and its integration hooks are retained.

## Included
- Six venue interiors, catalog, runtime rules, NPCs, construction kit, doors, lighting budgets, LOD zones and interactions.
- Persistent venue visits, purchases, arcade tickets/prizes and wardrobe state.
- Boutique jacket colour changes use a per-player material instance.
- Club drinks are represented as alcohol-free mocktails.
- The existing Module 8 PBR test suite is retained and extended to cover the new interior PBR kit.

## Verification status
The original OpenCode report records 129 passing tests and a successful production build on its original graphics baseline. Those results are not treated as validation of this Module 8-based integration. Run the full tests, TypeScript check, production build and browser smoke on this branch before merging it.
