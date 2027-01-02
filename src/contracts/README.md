# Shared contracts

This directory contains canonical cross-system data contracts. Contracts may evolve as the unified game is integrated; update consumers and tests together when a shape changes.

## Vehicle contract

`vehicle.ts` is the shared vehicle data boundary. It defines:
- Vehicle source provenance and categories.
- Chassis dimensions and drivetrain layouts.
- Source-specific Bayside handling records and Cybercab tuning references.
- Common motion profiles, control input and simulation state.

Source-specific values must remain identifiable. In particular, Bayside grip/drag fields must not be silently relabelled as measured tyre friction/aerodynamic coefficients. Use an explicit, documented adapter.

The active playable runtime uses `src/game/vehicles/vehiclePhysics.js` with Rapier. The TypeScript `src/core/vehicles/vehicle-simulator.ts` remains a tested first-pass bicycle/longitudinal reference, not the runtime controller. The Cybercab four-wheel suspension, nonlinear tyre-force, collision and damage parity remains a tracked integration task.
