# Shared contracts

This directory contains canonical cross-system data contracts. Contracts may evolve as the unified game is integrated; update consumers and tests together when a shape changes.

## Vehicle contract

vehicle.ts is the current shared vehicle boundary. It defines:
- Vehicle source provenance and categories.
- Chassis dimensions and drivetrain layouts.
- Source-specific Bayside handling records and Cybercab tuning references.
- Common motion profiles, control input and simulation state.

Source-specific values must remain identifiable. In particular, Bayside grip/drag fields must not be silently relabelled as measured tyre friction/aerodynamic coefficients. Use an explicit, documented adapter.

The vehicle simulator currently uses a first-pass bicycle/longitudinal approximation. The Cybercab four-wheel suspension, tyre-force, collision and damage model remains a required integration task.
