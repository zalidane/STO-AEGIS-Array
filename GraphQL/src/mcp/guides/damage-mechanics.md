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
  - damage formula
  - dmg
  - crtd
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

Status: draft. Use this guide when comparing two items or explaining why a smaller bonus can beat a larger one. Summaries are in AEGIS wording. Read `energy-weapons`, `dew-sci`, `radiation`, or `torpedoes` for those playstyles. Read `survivability` before treating a build as finished. The site owner's default is a balance of survivability, damage, and cooldown reduction. Others may disagree.

## Damage formula

This section is the weapon-damage model. Exotic and some console effects can use a different formula. Say so when a tooltip does not fit this model. ([qapla, accessed 2027-01-01](https://sto.qapla.org/dmg_formula/); [league-dmg, 2019-05-01](https://www.sto-league.com/comparing-dmg-and-crtd/))

Outgoing weapon damage, before resistance, is base damage times the weapon-power multiplier, times Cat1, times expected Cat2, times final multipliers, times range falloff. Cat1 bonuses add with each other. Cat2 bonuses add with each other. Final multipliers multiply. Weapon power uses `(power + 100) / 200`. Torpedoes treat weapon power as 100, so that term drops out. Range falloff is 1 inside 2 km and for non-energy weapons. ([qapla, accessed 2027-01-01](https://sto.qapla.org/dmg_formula/))

Expected Cat2 includes critical hits: `(CrtH × (1 + Cat2 + CrtD)) + ((1 − CrtH) × (1 + Cat2))`, which is the same as `1 + Cat2 + CrtH × CrtD`. Critical severity sits in Cat2 on a critical hit. `[Dmg]` is baked into the weapon's base damage and has no separate tooltip line. The quoted figure is about +3%. In-game tooltip check, Jan 1 2027, measured +2.39% on a Mk XII Very Rare Disruptor Beam Array. `[CrtD]` is +20% severity, which is Cat2 and only applies on a critical hit. `[CrtH]` is +2% critical chance. ([qapla, accessed 2027-01-01](https://sto.qapla.org/dmg_formula/); [league-dmg, 2019-05-01](https://www.sto-league.com/comparing-dmg-and-crtd/); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

After that, damage splits by shield bleedthrough. The hull share uses the hull resistance multiplier. The shield share uses the shield resistance multiplier. The qapla page leaves the shield term unfinished. Kinetic weapon damage still takes the separate 75% shield penalty from the October 2025 notes. Hull resistance on that page uses damage-resistance rating reductions, rating increases, and rating bonuses. **verify:** open question 16, because the exotic repository writes resistance differently. ([qapla, accessed 2027-01-01](https://sto.qapla.org/dmg_formula/); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

The combined formula on the qapla page has two typesetting problems: one copy writes `(WpnPwr + 100 / 200)` and `(1 − R)`. Use the outgoing formula, which writes `(WpnPwr + 100) / 200` and multiplies by range. **verify:** open question 21.

Worked example, using fractions:

- Base 1,000, weapon power 100, so the power multiplier is 1.
- Cat1 +80%, so Cat1 is 1.80.
- Cat2 +40%, CrtH 25%, CrtD +100%. Expected Cat2 is `1 + 0.40 + 0.25 × 1.00 = 1.65`.
- One `[Dmg]` makes the final multiplier 1.03 in this quoted example. Range is 1. A Mk XII Very Rare measurement was 1.0239, not 1.03.
- Pre-resistance damage is `1000 × 1 × 1.80 × 1.65 × 1.03 = 3,059.1`. Without that `[Dmg]` it is 2,970.

If the target is unshielded, bleedthrough is 0 and the hull resistance multiplier applies to the whole hit. This example does not invent a resistance rating.

## `[Dmg]` versus `[CrtD]`

Compare current CrtH, CrtD, and Cat2. Base damage, Cat1, and other final multipliers do not change which of these two mods wins. For one pair of mods, `[Dmg]` beats `[CrtD]` when `(1 + CrtH × CrtD + Cat2) / CrtH` is greater than `0.20` divided by the `[Dmg]` fraction. The 2019 rule uses 0.03, so the threshold is about 6.667. Higher CrtD and higher Cat2 favor `[Dmg]`. Higher CrtH favors `[CrtD]`, until severity and Cat2 are already high. ([league-dmg, 2019-05-01](https://www.sto-league.com/comparing-dmg-and-crtd/))

Rule of thumb for agents:

- If CrtH is low, `[Dmg]` often wins, because `[CrtD]` only pays on a critical hit.
- If CrtH is already high and CrtD or Cat2 is still modest, `[CrtD]` can win.
- If CrtH is 100% and CrtD plus Cat2 is above about 567% for one mod, 557% for two, 547% for three, or 537% for four, `[Dmg]` wins regardless of chance.
- Do not use a career rule. Plug in the current stats.
- The 2019 post assumes `[Dmg]` is +3% and `[CrtD]` is +20%. In-game tooltip check, Jan 1 2027: each `[CrtD]` is +20% critical severity, a `[CrtD]x2` weapon shows +40%, and `[CrtH]` shows +2% critical chance. Two otherwise identical Disruptor Beam Array Mk XII Very Rare weapons differed only in `[CrtH]` versus `[Dmg]`. Inventory tooltips were 1,240.3 damage and 992.3 DPS for `[Acc][CrtD][CrtH]`, and 1,270 damage and 1,016 DPS for `[Acc][CrtD][Dmg]`. That is `[Dmg]` = +2.39% base damage at Mk XII Very Rare. It likely scales with mark, so Mk XV may be closer to the quoted ~3%. **verify:** open question 22 for the Mk XV value.
- Keep the `[Dmg]` versus `[CrtD]` rule. At Mk XII, use 0.0239 in the threshold if the comparison is for that mark. The 6.667 threshold stays the quoted ~3% rule.

Worked comparison, one mod:

- CrtH 25%, CrtD 150%, Cat2 50%: `(1 + 0.25 × 1.50 + 0.50) / 0.25 = 7.5`, which is above 6.667, so `[Dmg]` wins.
- CrtH 40%, CrtD 100%, Cat2 20%: `(1 + 0.40 × 1.00 + 0.20) / 0.40 = 4.0`, which is below 6.667, so `[CrtD]` wins.

Energy and DEWSci guides use this rule for weapon mods. Exotic anomalies use exotic crit, not weapon `[CrtD]`.

## Tooltip checks against the weapon formula

In-game testing by the site owner, Dec 31 2026, recorded Rallus tooltips in Science mode, out of combat. In-game tooltip check, Jan 1 2027, added later readings. The weapon formula above does not include Auxiliary Power, so it cannot explain Aux scaling by itself.

Destabilized Dimensional Rift, Science mode, Jan 1 2027, EPG 289, CE 158: Aux 50 / 80 / 125 gave forward 17,349.1 / 27,292.4 / 43,979.5 and expand 10,314.3 / 16,304.6 / 26,273.6. Forward is close to linear in Aux, about 347 per Aux point, with a power-fit exponent of 1.015. That per-Aux figure is close to the Dec 31 forward readings at EPG 143, so EPG does little for the forward hit. Expand is about 207 per Aux point on Jan 1, against about 175 on Dec 31 at EPG 143, so expand scales with Aux and EPG. Banish duration scales with Control Expertise: 7.2 s at CE 80, 7.6 s at CE 106, and 8.4 s at CE 158. Exotic Aux scaling is a different formula from the weapon model. **verify:** open question 23 for the exact Aux equation.

EPG and console checks:

- Focused Particle Cannon: Dec 31 Science-mode readings were 2,376.1 / 2,613.9 / 2,912.7 at EPG 143 / 195 / 257 with Aux 130. Jan 1 Tactical mode, Aux 110, EPG 289, showed 2,822.6. Aux dominates the cannon. The exact Aux coefficient is still open. One more reading at a known higher Aux would settle it. **verify:** open question 4 in `radiation`.
- Genesis Seed, Jan 1, EPG 289, max Aux 125: 4,197/s and detonation 55,843.1 kinetic. The per-second figure fits a linear EPG trend from the Dec 31 readings; the predicted value was 4,240. Detonation came in 8.7% above that trend. Aux was lower than on Dec 31, so Aux does not explain the extra detonation. Control Expertise rose from 80/106 to 158, and Drain Expertise was 203, both from the Revolutionary deflector. That cause is likely, not proven. **verify:** open question 4 in `radiation`.
- Radiation Bombardment Matrix, Jan 1, EPG 289, max Aux 125: pulse 2,313.5, sixth pulse 14,021.5. Pulses gain only about 0.1% per EPG point and came in 3.9% above the Dec 31 trend. The same likely Control Expertise or Drain Expertise cause applies, and it is not proven. The weapon formula does not explain those pulses. **verify:** open question 4 in `radiation`.
- Weapon radiation procs checked on Jan 1 did not scale with EPG or Control Expertise. They are outside the exotic EPG term.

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

`[Dmg]` is baked into base damage, and several multiply. The quoted figure is about ×1.03. In-game tooltip check, Jan 1 2027, measured ×1.0239 at Mk XII Very Rare. An Epic damage modifier such as `[CrtD/Dmg]` is about ×1.06. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt); in-game tooltip check, Jan 1 2027)

## Crit chance and severity

Base critical chance is 2.5%. Base critical severity is +50%, so a base critical hit deals 150% of normal damage. ([academy, September 2026](http://stoacademy.com/guides/build-planner-dps); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

STO Academy's simplified comparison model is average critical multiplier = `1 + CrtC × CrtD`. At base values that is 1.0125. In its example, raising 30% chance and +100% severity by 10 points of chance is worth more than 10 points of severity. The better choice depends on the current stats. This model is for rough comparison only. ([academy, September 2026](http://stoacademy.com/guides/build-planner-dps))

A November 2026 STO Academy blog post still tells new players that critical chance and critical severity help DPS. It does not replace the current-stat comparison above. ([blog-pick, 2026-11-07](https://www.stoacademy.com/blog/ship_picking_101_how_to_choose_your_next_ride))

The same winter-event coverage names Cryogenic Modifications as a cold damage-over-time trait. That is cold damage, not radiation, and it is not a change to energy, torpedo, or exotic formulas. ([blog-winter, 2026-12-09](https://www.stoacademy.com/blog/q_s_winter_wonderland_2026_don_t_miss_this_one))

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

- Energy beams, cannons, and firing modes: see `energy-weapons`. Starter [BO - T5 Sovereign](https://www.stobetter.com/intro-builds/eph289/bo-t5-sovereign), [CSV - M'Chla](https://www.stobetter.com/intro-builds/eph289/csv-mchla). Economy [BO - Gagarin](https://www.stobetter.com/intro-builds/eph289/bo-gagarin), [CSV - Earhart](https://www.stobetter.com/intro-builds/eph289/csv-earhart). Premium [FAW - Legendary Inquiry](https://www.stobetter.com/intro-builds/eph289/Inquiry). Signature [CSV - Inquiry](https://www.stobetter.com/intro-builds/jay/csv-inquiry), [SS - Hydra](https://www.stobetter.com/intro-builds/jay/ss-hydra).
- DEWSci: see `dew-sci`. Economy [DEWSci - Fleet Scryer](https://www.stobetter.com/intro-builds/jay/dewsci-fleet-scryer), premium [DEWSci - Eternal](https://www.stobetter.com/intro-builds/eph289/Eternal).
- Exotic: see `radiation`. Starter [Exotic - T5 Intrepid](https://www.stobetter.com/intro-builds/jay/exotic-t5-intrepid), economy [Exotic - Palatine](https://www.stobetter.com/intro-builds/eph289/exotic-palatine), premium [Exotic - Verne](https://www.stobetter.com/intro-builds/jay/exotic-verne), signature [Exotic - Annorax](https://www.stobetter.com/intro-builds/jay/exotic-annorax).
- Kinetic and torpedoes: see `torpedoes`. Starter [Kinetic - T5 T'Varo Refit](https://www.stobetter.com/intro-builds/tilor/kinetic-t5-tvaro-refit), economy [Kinetic - Shangri-la](https://www.stobetter.com/intro-builds/tilor/kinetic-shangri-la), premium [Kinetic - Eagle](https://www.stobetter.com/intro-builds/eph289/kinetic-eagle).
- Carriers: [Carrier - Kar'Fi](https://www.stobetter.com/intro-builds/eph289/carrier-karfi) (starter) is an entry two-bay carrier. [Carrier - Vonph](https://www.stobetter.com/intro-builds/eph289/carrier-vonph) (premium) puts more than half its damage into hangar pets.

Keep one energy element on beam and cannon baselines unless a cited hybrid specifically mixes flavors.

## Survivability is not a damage comparison

A higher damage number does not win if the ship dies. Keep a baseline survival kit and some cooldown reduction even on a damage-focused tray. Solo and Advanced or Elite need more heals than a supported group run. Details, ability ranks, and sources are in `survivability`.

## Open questions

16. Which resistance formula a calculator should use. Hull resistance was not tested on Jan 1 2027.
18. Whether the Academy `1 + CrtC × CrtD` model should stay a rough comparison only.
21. Whether the live qapla combined formula still has the `(WpnPwr + 100 / 200)` and `(1 − R)` typesetting, and whether the unfinished shield term has been filled in.
22. `[CrtD]` is +20% severity per mod, and `[CrtH]` is +2% chance, in the Jan 1 2027 tooltips. `[Dmg]` measured +2.39% at Mk XII Very Rare. Whether Mk XV is closer to the quoted ~3% is still open.
23. Rift forward damage is close to linear in Aux. The exact Aux equation is still open.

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
- [blog-pick](https://www.stoacademy.com/blog/ship_picking_101_how_to_choose_your_next_ride) — 2026-11-07
- [blog-winter](https://www.stoacademy.com/blog/q_s_winter_wonderland_2026_don_t_miss_this_one) — 2026-12-09; event post, used only for the cold-trait note
- [qapla](https://sto.qapla.org/dmg_formula/) — accessed 2027-01-01; page footer year 2027; shield term unfinished
- [league-dmg](https://www.sto-league.com/comparing-dmg-and-crtd/) — 2019-05-01
- In-game testing by the site owner, Dec 31 2026: Rallus tooltips, Science mode, out of combat
- In-game tooltip check, Jan 1 2027: `[CrtD]` severity, `[CrtH]` chance, `[Dmg]` measured from two Mk XII Very Rare Disruptor Beam Arrays, Rift Aux and Control Expertise readings, Focused Particle Cannon, Genesis Seed, and Radiation Bombardment Matrix
