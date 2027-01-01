---
id: damage-mechanics
title: Damage mechanics
status: draft
aliases:
  - mechanics
  - damage mechanics
  - damage categories
  - crit
  - accuracy
  - comparing items
  - survivability
keywords:
  - cat1
  - cat2
  - critical
  - armor penetration
  - one damage type
damageTypes: []
shipRoles:
  - any
careerFit:
  - tactical
  - engineering
  - science
catalogRefs: []
---

# Damage mechanics

Status: draft. Use this guide when comparing two items or explaining why a smaller bonus can beat a larger one. Summaries are in AEGIS wording. Read `radiation` or `torpedoes` for those playstyles. Read `survivability` before treating a build as finished. The site owner's default is a balance of survivability, damage, and cooldown reduction. Others may disagree.

## Categories

Damage bonuses add inside a category. Category multipliers, and separate final multipliers, then multiply. There is no priority between Cat1 and Cat2. ([cats, legacy wiki, notes through 2020](https://www.reddit.com/r/stobuilds/wiki/math/damage_categories/); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

Cat1 is usually written as plain `+Damage`, such as `+Phaser Damage` or `+Exotic Damage`. For a Phaser beam, Phaser, Energy, Weapon, Beam, and All can apply. A bonus to a different energy type, or to cannons, does not. ([cats, legacy wiki, notes through 2020](https://www.reddit.com/r/stobuilds/wiki/math/damage_categories/); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

Cat2 is usually written as `+Bonus Damage`. STOBetter also puts the expected critical contribution, CrtH × CrtD, inside the Cat2 multiplier. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt); [exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics))

A simplified model is base × (1 + applicable Cat1) × (1 + applicable Cat2 + CrtH × CrtD), then power, final, shield, accuracy, and resistance factors. Convert catalog percentages to fractions before using that model. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt); [dform, legacy wiki, undated](https://www.reddit.com/r/stobuilds/wiki/math/damage_formulas))

The Reddit categories wiki still keeps some outdated lines next to corrections. Weapon power used Power/50 before Season 13 and `(Power+100)/200` after. Prefer the October 2025 mechanics notes when the legacy wiki disagrees. ([cats, legacy wiki, notes through 2020](https://www.reddit.com/r/stobuilds/wiki/math/damage_categories/); [powerdrain, 2016, Season 13 notes](https://www.reddit.com/r/stobuilds/wiki/math/powerdrain))

## How to compare two items

Compare the relative change in the relevant multiplier: `(1 + existing category total + new bonus)` against `(1 + existing category total)`. A smaller bonus to a less crowded category can beat a larger bonus to an already large category. STOBetter describes this as opportunity cost, not a separate diminishing-return rule. ([dform, legacy wiki, undated](https://www.reddit.com/r/stobuilds/wiki/math/damage_formulas); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

When comparing two catalog items:

1. Read both with `get_item`. Do not compare names alone.
2. Note which bonuses are Cat1, which are Cat2, and which are final multipliers such as `[Dmg]`.
3. Check whether the bonus matches the damage the build actually deals. A `+Phaser` console does not help a Disruptor beam.
4. Prefer the owned item that improves the less crowded applicable category, unless a set, slot, or unique effect changes the plan.
5. If a claim is marked verify in another guide, say so instead of inventing a winner.
6. On a Science Destroyer, compare tooltips in the same mode. In-game testing by the site owner, Dec 31 2026, on the Rallus Temporal Dyson Science Destroyer found Tactical mode versus Science mode changes Auxiliary Power and EPG enough to move tooltips. Tactical mode's −15 Aux costs some Focused Particle Cannon and Destabilized Dimensional Rift damage.

`[Dmg]` is a final multiplier, about ×1.03 each, and several multiply. An Epic damage modifier such as `[CrtD/Dmg]` is about ×1.06. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

## Crit chance and severity

Base critical chance is 2.5%. Base critical severity is +50%, so a base critical hit deals 150% of normal damage. ([academy, September 2026](http://stoacademy.com/guides/build-planner-dps); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

STO Academy's simplified comparison model is average critical multiplier = `1 + CrtC × CrtD`. At base values that is 1.0125. In its example, raising 30% chance and +100% severity by 10 points of chance is worth more than 10 points of severity. The better choice depends on the current stats. This model is for rough comparison only. ([academy, September 2026](http://stoacademy.com/guides/build-planner-dps))

STOBetter places CrtH × CrtD additively inside Cat2. Use that model when comparing a crit bonus with another Cat2 bonus. **verify:** open question 18, whether agents should keep the Academy model only as a rough check. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt); [academy, September 2026](http://stoacademy.com/guides/build-planner-dps))

Weapon-only critical bonuses do not directly affect exotic damage. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

## Accuracy overflow

If attacker accuracy is at least target defense, hit chance is 100%. Otherwise hit chance is `100 / (100 + defense − accuracy)`. A 2017 post also gives a 25% minimum. That minimum is older material; confirm before using it in a calculator. ([accuracy, 2017-07-18](https://www.reddit.com/r/stobuilds/comments/6o56uh/accuracy_and_defense); [academy, September 2026](http://stoacademy.com/guides/build-planner-dps))

Excess accuracy becomes critical stats. With `X = accuracy − defense` and `X > 0`, extra CrtH is `0.125 × X/(X+100)` and extra CrtD is `0.5 × X/(X+100)`, as fractions. The 2017 post and the October 2025 notes agree on that conversion. Torpedo Spreads always hit but do not create overflow. ([accuracy, 2017-07-18](https://www.reddit.com/r/stobuilds/comments/6o56uh/accuracy_and_defense); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

`[Acc]` is +10% accuracy. `[Pen]` ignores 10 armor. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

## Armor penetration and resistance

STO Academy describes armor penetration by its effect on the target's damage resistance. STOBetter treats hull penetration, armor penetration, and damage-resistance reduction as equivalent for personal damage, and says reducing resistance below zero still increases damage. Shield penetration is a separate effect and matters only while the target has shields. ([academy, September 2026](http://stoacademy.com/guides/build-planner-dps); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

The repository and the October 2025 notes write the exotic resistance multiplier differently. For guides, use the qualitative rule: lower resistance raises damage. **verify:** open question 16 before putting a resistance formula in a calculator. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

Kinetic weapon damage takes a 75% penalty against shields. Extra torpedo effects such as radiation or plasma do not take that kinetic penalty and may bypass shields. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

## One weapon damage type

Use the same energy element across energy weapons so type-specific consoles benefit the whole loadout. Fleet Spire Vulnerability Locators and Exploiters are examples. Mixing is more acceptable on exotic or kinetic builds whose weapons are there for set bonuses. March 2026 STOBetter guidance still prefers one element for newer players, while noting that Twinkling Lights makes mixed elements more viable. ([academy, September 2026](http://stoacademy.com/guides/build-planner-dps); [energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [endgame, undated](https://www.stobetter.com/new-f2p))

Begin with one weapon class, beams or cannons, unless a trait or Intel Surgical Strikes specifically supports mixing. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt); [energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))

## Reference builds

STOBetter intro builds cover energy, exotic, projectile, carrier, support, and tank types across starter through signature budgets. Use them as high-damage and budget baselines, then adapt to the collection. Older r/stobuilds posts from Seasons 11.5-13 are historical. Summaries are in AEGIS wording; do not copy loadouts wholesale. The machine-readable list is on `list_build_guides` and `get_build_guide`. ([intro-builds, accessed 2027-01-01](https://www.stobetter.com/intro-builds/))

- Energy beams: [BO - T5 Sovereign](https://www.stobetter.com/intro-builds/eph289/bo-t5-sovereign) (starter) is a free-to-play Phaser Beam Overload cruiser. [BO - Gagarin](https://www.stobetter.com/intro-builds/eph289/bo-gagarin) (economy) is the first C-store step up. [FAW - Legendary Inquiry](https://www.stobetter.com/intro-builds/eph289/Inquiry) (premium) is a survivable Fire at Will platform.
- Energy cannons: [CSV - M'Chla](https://www.stobetter.com/intro-builds/eph289/csv-mchla) (starter) is a no-frills Klingon Scatter Volley bird-of-prey. [CSV - Earhart](https://www.stobetter.com/intro-builds/eph289/csv-earhart) (economy) adds a hangar and experimental weapon. [CSV - Inquiry](https://www.stobetter.com/intro-builds/jay/csv-inquiry) (signature) is a high-cost Scatter Volley battlecruiser.
- Other energy modes: [RRTW - Legendary JHAS](https://www.stobetter.com/intro-builds/eph289/rrtw-legendary-jhas) (economy) is an entry Reroute Reserves to Weapons build. [SS - Hydra](https://www.stobetter.com/intro-builds/jay/ss-hydra) (signature) is a high-end Surgical Strikes destroyer.
- Exotic and DEWSci: see `radiation`. Starter [Exotic - T5 Intrepid](https://www.stobetter.com/intro-builds/jay/exotic-t5-intrepid), economy [Exotic - Palatine](https://www.stobetter.com/intro-builds/eph289/exotic-palatine), premium [Exotic - Verne](https://www.stobetter.com/intro-builds/jay/exotic-verne), signature [Exotic - Annorax](https://www.stobetter.com/intro-builds/jay/exotic-annorax).
- Kinetic and torpedoes: see `torpedoes`. Starter [Kinetic - T5 T'Varo Refit](https://www.stobetter.com/intro-builds/tilor/kinetic-t5-tvaro-refit), economy [Kinetic - Shangri-la](https://www.stobetter.com/intro-builds/tilor/kinetic-shangri-la), premium [Kinetic - Eagle](https://www.stobetter.com/intro-builds/eph289/kinetic-eagle).
- Carriers: [Carrier - Kar'Fi](https://www.stobetter.com/intro-builds/eph289/carrier-karfi) (starter) is an entry two-bay carrier. [Carrier - Vonph](https://www.stobetter.com/intro-builds/eph289/carrier-vonph) (premium) puts more than half its damage into hangar pets.

Keep one energy element on beam and cannon baselines unless a cited hybrid specifically mixes flavors.

## Survivability is not a damage comparison

A higher damage number does not win if the ship dies. Keep a baseline survival kit and some cooldown reduction even on a damage-focused tray. Solo and Advanced or Elite need more heals than a supported group run. Details, ability ranks, and sources are in `survivability`.

## Open questions

16. Which resistance formula a calculator should use.
18. Whether the Academy `1 + CrtC × CrtD` model should stay a rough comparison only.

## Sources

Accessed 2026-12-31 unless a revision date is given.

- [cats](https://www.reddit.com/r/stobuilds/wiki/math/damage_categories/) — legacy wiki, notes through 2020; outdated entries remain
- [dform](https://www.reddit.com/r/stobuilds/wiki/math/damage_formulas) — legacy wiki, undated
- [mech](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt) — October 2025
- [exotics](https://www.stobetter.com/guides/revisiting-exotics) — accessed 2026-12-31
- [academy](http://stoacademy.com/guides/build-planner-dps) — published 2026-09-08, updated 2026-09-28
- [accuracy](https://www.reddit.com/r/stobuilds/comments/6o56uh/accuracy_and_defense) — 2017-07-18; older post
- [powerdrain](https://www.reddit.com/r/stobuilds/wiki/math/powerdrain) — 2016 review with Season 13 notes; outdated except for the Season 13 change
- [energy-basics](https://www.stobetter.com/new-f2p/energy-basics) — March 2026
- [intro-builds](https://www.stobetter.com/intro-builds/) — accessed 2027-01-01; newer than r/stobuilds Season 11.5-13 posts
- [endgame](https://www.stobetter.com/new-f2p) — undated
- In-game testing by the site owner, Dec 31 2026: Rallus tooltips, Science mode, out of combat
