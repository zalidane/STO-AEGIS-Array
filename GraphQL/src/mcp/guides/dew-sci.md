---
id: dew-sci
title: DEWSci
status: draft
aliases:
  - dew-sci
  - dew sci
  - dew/sci
  - dewSci
  - hybrid
  - energy science
keywords:
  - hybrid
  - epg
  - secondary deflector
  - science destroyer
damageTypes:
  - Phaser
  - Disruptor
  - Plasma
  - Polaron
shipRoles:
  - science vessel
  - science destroyer
  - science warship
  - escort
careerFit:
  - science
  - tactical
catalogRefs:
  - kind: item
    name: Deteriorating Secondary Deflector
  - kind: item
    name: Inhibiting Secondary Deflector
  - kind: item
    name: Focused Particle Cannon
  - kind: item
    name: Console - Universal - Destabilized Dimensional Rip
  - kind: item
    name: Console - Science - Exotic Particle Field Exciter
  - kind: item
    name: Console - Universal - Assimilated Module
  - kind: ship
    name: Augur Temporal Science Vessel
  - kind: item
    name: Gravimetric Photon Torpedo Launcher
  - kind: item
    name: Particle Emission Plasma Torpedo Launcher Mk XII [CrtD] [CrtH]
  - kind: traySkill
    name: Gravity Well
  - kind: traySkill
    name: Photonic Officer
  - kind: traySkill
    name: Destabilizing Resonance Beam
  - kind: traySkill
    name: Tyken's Rift
  - kind: traySkill
    name: Emergency Power to Weapons
  - kind: traySkill
    name: Beams: Fire at Will
  - kind: traySkill
    name: Cannons: Scatter Volley
  - kind: starshipTrait
    name: Improved Photonic Officer
  - kind: ship
    name: Rallus Temporal Dyson Science Destroyer
  - kind: ship
    name: Eternal Temporal Multi-Mission Science Vessel
---

# DEWSci

Status: draft. Summaries are in AEGIS wording. Unresolved claims stay marked **verify**.

Read `energy-weapons`, `radiation`, `damage-mechanics`, and `survivability`. The site owner's default is a balance of survivability, damage, and cooldown reduction. Others may disagree.

## What this build is

DEWSci mixes directed energy weapons with exotic science. STOBetter calls it the most popular hybrid and says the highest map-specific DPS chase currently hybridizes exotic and weapon damage, usually on expensive builds. The ship gains both the steady fire of energy weapons and the area damage of anomalies, and it also inherits both sets of weaknesses. ([build-types, 2025-06-09](https://www.stobetter.com/new-f2p/ship-build-types))

STO Academy has no separate DEWSci guide. Its energy and exotic pages are the two halves of this plan. ([academy-guides, accessed 2027-01-01](https://www.stoacademy.com/guides); [academy-energy, updated 2026-10-06](https://www.stoacademy.com/guides/anatomy-of-a-meta-energy-build); [academy-exotic, updated 2026-10-06](https://www.stoacademy.com/guides/exotic-damage-builds-explained))

How it differs:

- Pure DEW spends seats and consoles on weapon power, firing modes, and energy crit. Auxiliary is useful, not the main damage stat. Aux2Bat can be a cooldown plan. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [academy-cdr, updated 2026-10-06](https://www.stoacademy.com/guides/cooldown-reduction-mechanics))
- Pure EPG spends seats on Gravity Well, secondary-deflector triggers, and Aux. Weapons are often there for set bonuses. Photonic Officer is the usual cooldown plan because Aux2Bat dumps Aux. ([exotic-basics, accessed 2027-01-01](https://www.stobetter.com/new-f2p/exotic-basics); [academy-exotic, updated 2026-10-06](https://www.stoacademy.com/guides/exotic-damage-builds-explained))
- DEWSci has to fund both. Weapon power still scales the energy weapons. Aux and EPG still scale the science half. Weapon crit helps the guns. Exotic crit helps the anomalies. Do not dump every science seat for another cannon power, and do not dump every tactical seat if the energy half is supposed to matter.

STO Academy's exotic page says exotic damage crits, and that stacking EPG with no crit is inefficient. That applies to the science half of a DEWSci boat. Weapon-only crit does not directly raise exotic damage. ([academy-exotic, updated 2026-10-06](https://www.stoacademy.com/guides/exotic-damage-builds-explained); `damage-mechanics`)

On the energy half, use the `damage-mechanics` `[Dmg]` versus `[CrtD]` rule with current weapon CrtH, CrtD, and Cat2. In-game tooltip check, Jan 1 2027: each `[CrtD]` is +20% critical severity, and `[Dmg]` measured +2.39% base damage at Mk XII Very Rare. Mk XV may be closer to the quoted ~3%. Do not apply that weapon-mod rule to Gravity Well or other exotic anomalies. Those use exotic crit. ([league-dmg, 2019-05-01](https://www.sto-league.com/comparing-dmg-and-crtd/); `damage-mechanics`; in-game tooltip check, Jan 1 2027)

## Stats and power

- Weapon power: set high enough that the energy half still works. STOBetter's exotic page says to put weapons at 70 when two or more fore energy weapons are firing, or when the Chronometric Calculations set is in use, because that set's active scales exotic damage from weapon power. A DEWSci boat that wants the guns to matter should not copy a pure-exotic low-weapons preset without checking the tray. **verify:** open question 1. ([exotic-basics, accessed 2027-01-01](https://www.stobetter.com/new-f2p/exotic-basics))
- Auxiliary power: still the science fuel. Academy writes science potency as +2% per Aux point above 50. Exotic builders often chase about 130 Aux. A DEWSci boat that also wants weapon power cannot always hit that number. ([academy-exotic, updated 2026-10-06](https://www.stoacademy.com/guides/exotic-damage-builds-explained); [academy-power, updated 2026-10-06](https://www.stoacademy.com/guides/power-levels-and-subsystem-management))
- EPG: scales exotic science, including many secondary-deflector and anomaly effects. It does not replace Energy Weapon Training.
- Control Expertise: still needed if Gravity Well is the grouping tool.

Prefer Photonic Officer over Aux2Bat unless the energy half is clearly dominant and the player accepts the Aux dump. ([academy-cdr, updated 2026-10-06](https://www.stoacademy.com/guides/cooldown-reduction-mechanics); `survivability`)

## Science Destroyers and Tactical mode

Science Destroyers can switch modes. In-game testing by the site owner on the Rallus Temporal Dyson Science Destroyer, recorded in the radiation guide:

- `Focused Particle Cannon` scales with EPG and Auxiliary Power. It is only active in Tactical mode. In-game tooltip check, Jan 1 2027: Tactical mode, Aux 110, EPG 289, the cannon showed 2,822.6 radiation. Aux dominates that scaling. The exact Aux coefficient is still open. **verify:** open question 3.
- Tactical mode gives +15 weapon power and −15 Aux. In-game tooltip check, Jan 1 2027, confirmed those deltas.
- Tactical mode disables Sensor Analysis and the secondary deflector, and upgrades the Lt. Commander Tactical seat.
- Auxiliary Power feeds the Destabilized Dimensional Rift.

So Tactical mode helps the energy half and the cannon, and costs Aux, Sensor Analysis, and the secondary deflector. Science mode keeps the deflector, Sensor Analysis, and more Aux, and turns the cannon off. Compare builds in the same mode. The cannon being active in Tactical mode while losing Aux is a real trade, not a free upgrade. ([radiation guide](aegis://guides/radiation); in-game testing by the site owner, Dec 31 2026; in-game tooltip check, Jan 1 2027)

Sensor Analysis is an innate toggle on many science hulls. Recommend it only when `get_ship` lists it. On Science Destroyers it works in Science mode. ([radiation guide](aegis://guides/radiation))

## Secondary deflector

Cadet handbook and exotic guidance treat the Deteriorating Secondary Deflector as the default science deflector. It adds radiation damage over time after several science debuffs. Inhibiting is the other common radiation deflector and pairs with Ionic Turbulence. On a Science Destroyer, the deflector is offline in Tactical mode, so a Tactical-mode energy plan should not count on it. ([handbook-7, accessed 2027-01-01](https://www.stobetter.com/cadet-handbook/Intermediate-Shipbuilding); [exotic-basics, accessed 2027-01-01](https://www.stobetter.com/new-f2p/exotic-basics); `radiation`)

## Ship roles

STO Academy's December 2026 science-vessel post ranks Temporal seating first for control, Intel second, and Miracle Worker last for a pure control build. A DEWSci boat can still want Miracle Worker for the energy half. That post also calls the Assimilated Module a staple on control ships. Its Zen and fleet science pick is the Augur, judged on science consoles, science seats, and hull. The post is ship-stat advice, not a DEWSci loadout. ([blog-science, 2026-12-02](https://www.stoacademy.com/blog/best_ships_science_vessels))

The Lifetime Command Destroyers are not science hulls. Their console still illustrates the same power trade a DEWSci boat faces: Regenerative mode adds Aux, Tactical mode adds weapon power. Do not treat that console as a Science Destroyer mode. ([blog-destroyers, 2026-11-23](https://www.stoacademy.com/blog/four_free_command_destroyers_for_lifers_a_good_gift_with_a_catch))

## Example pairings

These are patterns, not copied loadouts.

- Science mode exotic lean: Gravity Well, Destabilizing Resonance Beam, Tyken's Rift, Deteriorating Secondary Deflector, one energy firing mode, Photonic Officer, high Aux.
- Tactical mode destroyer lean: Scatter Volley or Fire at Will, Emergency Power to Weapons, Focused Particle Cannon if owned, accept the Aux and deflector loss.
- Torpedo splash: Gravimetric and Particle Emission Plasma if the science half is real. Those secondaries scale with EPG. A pure energy boat should not spend the build on them. (`torpedoes`; [exotic-basics, accessed 2027-01-01](https://www.stobetter.com/new-f2p/exotic-basics))

Keep one energy type on the guns unless the weapons are only set pieces.

## Gear tiers

### New / free-to-play

Use an owned science hull with a secondary deflector if the share has one. Starter exotic guidance still applies to the science half. A cheap energy firing mode can sit beside it. Do not require a Science Destroyer.

### Mid

Fleet science hull or first science C-store ship. Add EPG consoles and a better deflector when owned. Economy DEWSci baseline: Fleet Scryer.

### Endgame

Mk XV, Temporal or Intel seating if the hull has it, and a clear mode plan on a Science Destroyer. Premium baselines: Eternal, Fleet Nova DEWSci, Rallus plasma DEWSci.

### Whale (optional)

Signature baselines: Lamarr and Kelvin Vengeance. Optional promo pieces stay off the shopping list unless asked.

## Shopping list

Same rule as the other guides. Rank unowned non-ship upgrades by impact. Typical candidates when unowned: Deteriorating Secondary Deflector, an EPG science console, Focused Particle Cannon when the hull has an experimental slot, and Gravimetric or Particle Emission Plasma if the science half is real. Obtain from the catalog tools. If obtain is `check in-game`, write check in-game.

## Reference builds

`get_build_guide` returns the 7 DEWSci catalog rows. ([intro-builds, accessed 2027-01-01](https://www.stobetter.com/intro-builds/))

- Mid: [DEWSci - Fleet Scryer](https://www.stobetter.com/intro-builds/jay/dewsci-fleet-scryer) (economy), [DEWSci - Eternal](https://www.stobetter.com/intro-builds/eph289/Eternal) (midrange).
- Endgame also includes [DEWSci - Fleet Nova](https://www.stobetter.com/intro-builds/jay/USS-Penumbra) (premium).
- Endgame: [DEWSci - Chekov](https://www.stobetter.com/intro-builds/jay/dewsci-chekov), [DEWSci - Rallus](https://www.stobetter.com/intro-builds/tilor/dewsci-rallus).
- Whale: [DEWSci - Lamarr](https://www.stobetter.com/intro-builds/eph289/dewsci-lamarr), [DEWSci - Vengeance](https://www.stobetter.com/intro-builds/jay/dewsci-vengeance).

## Tools

- STOBetter TRINITY calculator for a mixed energy and exotic check, and the cooldown calculator before choosing Aux2Bat or Photonic Officer. ([tools, accessed 2027-01-01](https://www.stobetter.com/tools))
- STO Academy Build Planner and Combat Log Reader. Record Science mode and Tactical mode as separate fights. ([academy](https://www.stoacademy.com/); [combat-log](https://www.stoacademy.com/combat-log))
- AEGIS `get_ship` for mode-related slots, secondary deflector, experimental weapon, and seating.

## search_catalog hints

1. `{ "kind": "ship", "type": "Science" }`
2. `{ "kind": "item", "type": "secondary deflector", "ownedOnly": true }`
3. `{ "kind": "item", "text": "Cannon", "ownedOnly": true }` or beam, matching the hull
4. `{ "kind": "item", "type": "science console", "ownedOnly": true }`

## Open questions

1. Weapon-power preset for a DEWSci boat that wants both guns and Aux-scaled science.
2. Rallus Tactical-mode +15 weapon power and −15 Aux were confirmed on Jan 1 2027.
3. Focused Particle Cannon Aux coefficient. One Tactical-mode reading at Aux 110 and EPG 289 is not enough. One more reading at a known higher Aux would settle it.

## Sources

Accessed 2027-01-01 unless a date is given.

- [build-types](https://www.stobetter.com/new-f2p/ship-build-types) — 2025-06-09
- [energy-basics](https://www.stobetter.com/new-f2p/energy-basics) — March 2026
- [exotic-basics](https://www.stobetter.com/new-f2p/exotic-basics) — accessed 2027-01-01
- [handbook-7](https://www.stobetter.com/cadet-handbook/Intermediate-Shipbuilding) — accessed 2027-01-01
- [intro-builds](https://www.stobetter.com/intro-builds/) — accessed 2027-01-01
- [tools](https://www.stobetter.com/tools) — accessed 2027-01-01
- [academy-guides](https://www.stoacademy.com/guides) — accessed 2027-01-01; no dedicated DEWSci guide
- [academy-energy](https://www.stoacademy.com/guides/anatomy-of-a-meta-energy-build) — updated 2026-10-06
- [academy-exotic](https://www.stoacademy.com/guides/exotic-damage-builds-explained) — published 2026-10-02, updated 2026-10-06
- [academy-cdr](https://www.stoacademy.com/guides/cooldown-reduction-mechanics) — updated 2026-10-06
- [academy-power](https://www.stoacademy.com/guides/power-levels-and-subsystem-management) — updated 2026-10-06
- [blog-science](https://www.stoacademy.com/blog/best_ships_science_vessels) — 2026-12-02; ship stats only, not a full DEWSci build
- [blog-destroyers](https://www.stoacademy.com/blog/four_free_command_destroyers_for_lifers_a_good_gift_with_a_catch) — 2026-11-23; Tactical mode weapon power versus Regenerative mode Aux, Lifetime hulls only
- [league-dmg](https://www.sto-league.com/comparing-dmg-and-crtd/) — 2019-05-01; weapon mods only
- In-game testing by the site owner, Dec 31 2026: Rallus tooltips and mode notes, as recorded in the radiation guide
- In-game tooltip check, Jan 1 2027: Rallus Tactical-mode power deltas, and Focused Particle Cannon at Aux 110 and EPG 289
- AEGIS Extractor JSON, local commit dated 2026-11-22
