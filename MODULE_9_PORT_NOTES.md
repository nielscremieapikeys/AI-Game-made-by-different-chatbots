# Module 9 integration notes

**Status (2027-01-02):** historical integration notes. Module 9 is fully merged into `main`; the temporary integration branches have been removed.

## What was integrated

Module 9 upgraded the three-venue interior system to the six-venue system now in `main`:

- Six walkable venues in `src/game/interiors/venueCatalog.js`, `src/game/interiors/venueRuntime.js` and `src/game/world/interior*.js`: Oceanfront Hotel Lobby, Neon Club, Avalon Tide Boutique, Neon Flamingo Diner, garage and Coral Arcade.
- Catalog, runtime rules, NPCs, construction kit, doors, lighting budgets, LOD zones and interactions.
- Persistent venue visits, purchases, arcade tickets/prizes and wardrobe state.
- Boutique jacket colour changes use a per-player material instance; club drinks are represented as alcohol-free mocktails.
- The Module 8 vegetation system and its hooks remain part of `main` alongside the venues.

## Verification

The current `main` suite includes `tests/vice-interiors.test.mjs` (15 tests) covering the catalog, distinct rooms, lighting/zone/interaction tables, reachable furniture and exits, persistence, runtime timing, purchases, hotel check-in and concierge tips, diner/club economy, garage repair, arcade prizes, rebuild wiring, LOD furnishers, `Game.js` wiring and save validation. On 2027-01-02, consolidated `main` at `a658f9e` passed all 232 tests and the production build. A fresh full browser smoke on consolidated `main` remains open; earlier Module 9 branch browser tests covered all six venues.
