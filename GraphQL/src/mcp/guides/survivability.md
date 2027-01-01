---
id: survivability
title: Survivability and cooldown reduction
status: draft
aliases:
  - survivability
  - survival
  - heals
  - cooldown reduction
  - cdr
keywords:
  - hazard emitters
  - science team
  - engineering team
  - shield restoration
  - cooldown
damageTypes: []
shipRoles:
  - any
careerFit:
  - tactical
  - engineering
  - science
catalogRefs:
  - kind: traySkill
    name: Hazard Emitters
  - kind: traySkill
    name: Science Team
  - kind: traySkill
    name: Engineering Team
  - kind: traySkill
    name: Tactical Team
  - kind: traySkill
    name: Emergency Power to Shields
  - kind: traySkill
    name: Reverse Shield Polarity
  - kind: traySkill
    name: Transfer Shield Strength
  - kind: traySkill
    name: Auxiliary Power to the Structural Integrity Field
  - kind: traySkill
    name: Polarize Hull
  - kind: traySkill
    name: Extend Shields
  - kind: traySkill
    name: Photonic Officer
  - kind: traySkill
    name: Auxiliary Power to the Emergency Battery
  - kind: traySkill
    name: Emergency Power to Auxiliary
  - kind: trait
    name: Unconventional Systems
  - kind: trait
    name: The Boimler Effect
  - kind: trait
    name: Photonic Capacitor
  - kind: trait
    name: Repair Crews
  - kind: trait
    name: Grace Under Fire
  - kind: starshipTrait
    name: Improved Photonic Officer
  - kind: starshipTrait
    name: Calm Before the Storm
  - kind: item
    name: Console - Science - Emitter Array
  - kind: item
    name: Console - Engineering - Reinforced Armaments
---

# Survivability and cooldown reduction

Status: draft. Summaries are in AEGIS wording. This is the site owner's recommendation: a build balances three pillars, survivability, damage, and cooldown reduction. Others may disagree. Higher-end players often skew toward damage and cooldown reduction, using recharge tools to keep defensive and offensive abilities available and relying on skill to stay alive. The default suggestion is still a balanced build. Never ignore cooldown reduction.

Read `energy-weapons`, `dew-sci`, `radiation`, or `torpedoes` for those playstyles, and `damage-mechanics` before comparing two damage items.

## Three pillars

1. Survivability: hull and shield heals, cleanses, and resistance tools that keep the ship alive.
2. Damage: the playstyle's damage sources and the stats that scale them.
3. Cooldown reduction: recharge tools that let those heals and damage abilities come back often enough to matter.

A max-damage tray that drops every heal is not a finished build. The site owner died many times on an Advanced patrol with a radiation Science Tester tray that had almost no self-heals and low Shield Restoration. In-game testing by the site owner.

When suggesting a build, state which pillar balance it uses: balanced, solo-safe, or high-end / max performance. Default to balanced. Offer a high-end skew toward damage plus cooldown reduction when the player asks, or when the collection and play context suggest it. Offer a solo-safe variant when the player flies solo or on Advanced or Elite.

## Play context

Ask or infer solo versus group, and Normal, Advanced, or Elite. Solo and higher difficulty need more survival tools. Group play can share some heals, but `Extend Shields` cannot target self, so it is a poor solo pick. Rank I is Lieutenant and Rank III needs a Commander seat. ([extend, accessed 2027-01-01](https://stowiki.net/wiki/Extend_Shields_(ability)))

Baseline: keep at least two heal or resist bridge officer tools. Solo, Advanced, and Elite need more than that baseline.

A November 2026 STO Academy ship-picking post says an escort still needs survivability, because a dead ship deals no damage, and a tank should survive first. A December 2026 cruiser post judges tanks on shield modifier, hull, and tactical consoles. Those posts do not change the heal kit above. ([blog-pick, 2026-11-07](https://www.stoacademy.com/blog/ship_picking_101_how_to_choose_your_next_ride); [blog-cruisers, 2026-11-21](https://www.stoacademy.com/blog/best_ships_cruisers))

## Baseline survival kit

Seat these when the hull has the matching career seat and rank. Rank I / II / III follow Ensign, Lieutenant, and Lt. Commander unless noted. Rank III of Reverse Shield Polarity, Auxiliary Power to the Structural Integrity Field, and Extend Shields needs a Commander seat.

- `Hazard Emitters`: Science, Rank I Ensign. Hull heal over time, hazard cleanse, and a resistance buff. Heal and resistance scale with Auxiliary Power. ([hazard, accessed 2027-01-01](https://stowiki.net/wiki/Hazard_Emitters_(ability)))
- `Science Team`: Science, Rank I Ensign. Shield repair and science-debuff cleanse. Shield heal scales with Shield Restoration. ([science-team, accessed 2027-01-01](https://stowiki.net/wiki/Science_Team_(ability)))
- `Engineering Team`: Engineering, Rank I Ensign. Instant hull heal and engineering cleanse. Heal scales with Hull Restoration. ([eng-team, accessed 2027-01-01](https://stowiki.net/wiki/Engineering_Team_(ability)))
- `Tactical Team`: Tactical, Rank I Ensign. Redistributes shields under attack and clears tactical debuffs. ([tac-team, accessed 2027-01-01](https://stowiki.net/wiki/Tactical_Team_(ability)))
- `Emergency Power to Shields`: Engineering, Rank I Ensign. Shield heal, shield power, and shield resistance. Heal scales with Shield Restoration. Shares a category cooldown with other Emergency Power abilities. ([epts, accessed 2027-01-01](https://stowiki.net/wiki/Emergency_Power_to_Shields_(ability)))
- `Reverse Shield Polarity`: Engineering, Rank I Lieutenant, Rank III Commander. Incoming energy damage heals the hit facing. Heal scales with Shield Restoration and shield power. ([rsp, accessed 2027-01-01](https://stowiki.net/wiki/Reverse_Shield_Polarity_(ability)))
- `Transfer Shield Strength`: Science, Rank I Ensign. Shield heal over time and a small shield-resistance buff. Effectiveness scales with Auxiliary Power. Shield heal also scales with Shield Restoration. ([tss, accessed 2027-01-01](https://stowiki.net/wiki/Transfer_Shield_Strength_(ability)))
- `Auxiliary Power to the Structural Integrity Field`: Engineering, Rank I Lieutenant, Rank III Commander. Instant hull heal and damage resistance. Heal and resistance scale with Auxiliary Power, which pairs well with high-Aux exotic builds. ([a2sif, accessed 2027-01-01](https://stowiki.net/wiki/Auxiliary_Power_to_the_Structural_Integrity_Field_(ability)))
- `Polarize Hull`: Science, Rank I Ensign. Large damage resistance plus tractor and teleport immunity. Resistance scales with Auxiliary Power. ([polarize, accessed 2027-01-01](https://stowiki.net/wiki/Polarize_Hull_(ability)))

Do not give up every heal for damage.

## Captain and career abilities

Captain abilities are innate. They are not bridge officer seats.

- Science: `Sensor Scan` unlocks at level 7 and is a resistance debuff, not a self-heal. `Science Fleet` unlocks at level 47 and gives team shield resistance plus Shield Restoration. ([sensor, accessed 2027-01-01](https://stowiki.net/wiki/Sensor_Scan_(ability)); [science-fleet, accessed 2027-01-01](https://stowiki.net/wiki/Science_Fleet_(ability)); [captain, accessed 2027-01-01](https://stowiki.net/wiki/Captain_ability))
- Engineering: `Rotate Shield Frequency` unlocks at level 7. `Miraculous Repairs` unlocks at level 37 and restores hull, shields, and subsystems. ([rotate, accessed 2027-01-01](https://stowiki.net/wiki/Rotate_Shield_Frequency_(ability)); [miraculous, accessed 2027-01-01](https://stowiki.net/wiki/Miraculous_Repairs_(ability)); [rank, accessed 2027-01-01](https://stowiki.net/wiki/Rank))
- Tactical captain survival tools were not separately verified for this draft. **verify:** check in-game or on stowiki before naming a Tactical captain heal.

Use the career heal the captain actually has. Do not invent a captain ability the career does not unlock.

## Consoles, traits, and skills

- Shield Restoration raises outgoing shield heals, including `Science Team`, `Transfer Shield Strength`, `Emergency Power to Shields`, and `Rotate Shield Frequency`. Hull Restoration raises hull heals, including `Hazard Emitters`, `Engineering Team`, and `Auxiliary Power to the Structural Integrity Field`. ([shield-rest, accessed 2027-01-01](https://stowiki.net/wiki/Skill:_Shield_Restoration); [hull-rest, accessed 2027-01-01](https://stowiki.net/wiki/Skill:_Hull_Restoration))
- `Console - Science - Emitter Array` raises Shield Restoration. Catalog `who` is empty: obtain, check in-game. ([emitter, accessed 2027-01-01](https://stowiki.net/wiki/Console_-_Science_-_Emitter_Array); AEGIS catalog, 2026-11-22)
- `Console - Engineering - Reinforced Armaments` is listed on the Hull Restoration skill page as a hull-heal modifier. Obtain: check in-game. ([hull-rest, accessed 2027-01-01](https://stowiki.net/wiki/Skill:_Hull_Restoration))
- `Repair Crews`: stacking combat resistance and hull repair. Catalog `source` is empty: check in-game. The wiki lists a lockbox pack. ([repair-crews, accessed 2027-01-01](https://stowiki.net/wiki/Repair_Crews_(space_trait)))
- `Grace Under Fire`: Engineering career trait that can reset `Miraculous Repairs`. ([grace, accessed 2027-01-01](https://stowiki.net/wiki/Grace_Under_Fire_(space_trait)))

Keep some Shield Restoration or Hull Restoration on a science exotic build. Particle Generator consoles do not replace those skills.

## Cooldown reduction

Never ignore this pillar. Heals that sit on cooldown do not keep a solo ship alive.

- Bridge officer: `Photonic Officer`, Science, Rank I Lieutenant. Reduces other bridge officer recharge over time and does not reduce its own recharge. ([photonic, accessed 2027-01-01](https://stowiki.net/wiki/Photonic_Officer_(ability)))
- Duty officers: Technician specialization reduces bridge officer recharge after `Auxiliary Power to the Emergency Battery`. Up to three Technicians can be assigned. `Auxiliary Power to the Emergency Battery` dumps Auxiliary Power, which conflicts with high-Aux exotic damage and Aux-scaled heals. Treat Aux2Bat as a high-end or energy-build option, not the default radiation plan. Saved builds do not store duty officers. ([technician, accessed 2027-01-01](https://stowiki.net/wiki/Specialization:_Technician); [aux2bat, accessed 2027-01-01](https://stowiki.net/wiki/Auxiliary_Power_to_the_Emergency_Battery_(ability)))
- Captain traits: `Unconventional Systems` reduces universal-console cooldowns when a control bridge officer ability is used. `The Boimler Effect` can recharge other bridge officer abilities. `Photonic Capacitor` is Science-only and reduces Photonic Fleet cooldown, not general bridge officer recharge. ([uncon, accessed 2027-01-01](https://stowiki.net/wiki/Unconventional_Systems_(space_trait)); [boimler, accessed 2027-01-01](https://stowiki.net/wiki/The_Boimler_Effect_(space_trait)); [photonic-cap, accessed 2027-01-01](https://stowiki.net/wiki/Photonic_Capacitor_(space_trait)))
- Starship traits: `Improved Photonic Officer` extends Photonic Officer and adds healing and exotic bonuses. `Calm Before the Storm` periodically speeds bridge officer recharge and adds resistance while Calm stacks. Catalog `obtained` names the granting ships. ([ipo, accessed 2027-01-01](https://stowiki.net/wiki/Trait:_Improved_Photonic_Officer); [calm, accessed 2027-01-01](https://stowiki.net/wiki/Calm_Before_the_Storm_(starship_trait)); AEGIS catalog, 2026-11-22)
- Consoles that reduce recharge: **verify:** name a specific recharge console only after `get_item` shows that effect.

`Emergency Power to Auxiliary` raises Aux, Exotic Particle Generator, and Control Expertise. It is an Aux tool, not a general bridge officer cooldown reset. ([epta, accessed 2027-01-01](https://stowiki.net/wiki/Emergency_Power_to_Auxiliary_(ability)))

## Reference builds

STOBetter intro builds are newer Elite-capable baselines across budgets. Older r/stobuilds posts from Seasons 11.5-13 are historical. Use a matching tank or balanced damage baseline, then keep the three-pillar default unless the player asks for a high-end skew. Do not copy a loadout wholesale. ([intro-builds, accessed 2027-01-01](https://www.stobetter.com/intro-builds/))

- New / free-to-play: [BO - T5 Sovereign](https://www.stobetter.com/intro-builds/eph289/bo-t5-sovereign) (Eph289, starter) is a Beam Overload cruiser described as survivable through Advanced on a barebones budget.
- Mid: [HvyTank - Fleet Buran](https://www.stobetter.com/intro-builds/tilor/hvytank-fleet-buran) (Tilor, economy) is a low-cost heavy tank that can also serve as a durable generalist. [HvyTank - Lexington](https://www.stobetter.com/intro-builds/tilor/uss-dragonscale-tank) (Tilor, midrange) holds about 90% attacks-in.
- Endgame: [HvyTank - Chronos](https://www.stobetter.com/intro-builds/eph289/Chronos) (Eph289, premium) is a plasma Fire at Will tank built to draw fire on punishing TFOs. Eph289's non-support builds are meant to stay independently capable on Elite maps, with survivability alongside DPS.
- Whale (optional): [HvyTank - Verity](https://www.stobetter.com/intro-builds/jay/USS-Bedivere) (Jay, signature) is a high-cost Legendary Command Dreadnought tank tuned for about 90% attacks-in on Hive Space Elite.
- Caution: [Kinetic - Tzen-tar](https://www.stobetter.com/intro-builds/tilor/kinetic-tzen-tar) (Tilor, signature) posts high kinetic DPS and spends almost nothing on survivability. Do not treat that trade as the default.

## check_build heuristic

`check_build` warns `no-self-heals` when bridge officer abilities are known and none of the baseline survival names above are seated. It warns `thin-survival-kit` when only one is seated, and `survivability-unchecked` when no bridge officer abilities were provided. The heuristic does not see captain abilities, traits, or duty officers.

## Sources

Accessed 2027-01-01.

- [hazard](https://stowiki.net/wiki/Hazard_Emitters_(ability))
- [science-team](https://stowiki.net/wiki/Science_Team_(ability))
- [eng-team](https://stowiki.net/wiki/Engineering_Team_(ability))
- [tac-team](https://stowiki.net/wiki/Tactical_Team_(ability))
- [epts](https://stowiki.net/wiki/Emergency_Power_to_Shields_(ability))
- [rsp](https://stowiki.net/wiki/Reverse_Shield_Polarity_(ability))
- [tss](https://stowiki.net/wiki/Transfer_Shield_Strength_(ability))
- [a2sif](https://stowiki.net/wiki/Auxiliary_Power_to_the_Structural_Integrity_Field_(ability))
- [polarize](https://stowiki.net/wiki/Polarize_Hull_(ability))
- [extend](https://stowiki.net/wiki/Extend_Shields_(ability))
- [photonic](https://stowiki.net/wiki/Photonic_Officer_(ability))
- [aux2bat](https://stowiki.net/wiki/Auxiliary_Power_to_the_Emergency_Battery_(ability))
- [epta](https://stowiki.net/wiki/Emergency_Power_to_Auxiliary_(ability))
- [technician](https://stowiki.net/wiki/Specialization:_Technician)
- [shield-rest](https://stowiki.net/wiki/Skill:_Shield_Restoration)
- [hull-rest](https://stowiki.net/wiki/Skill:_Hull_Restoration)
- [emitter](https://stowiki.net/wiki/Console_-_Science_-_Emitter_Array)
- [sensor](https://stowiki.net/wiki/Sensor_Scan_(ability))
- [science-fleet](https://stowiki.net/wiki/Science_Fleet_(ability))
- [rotate](https://stowiki.net/wiki/Rotate_Shield_Frequency_(ability))
- [miraculous](https://stowiki.net/wiki/Miraculous_Repairs_(ability))
- [captain](https://stowiki.net/wiki/Captain_ability)
- [rank](https://stowiki.net/wiki/Rank)
- [uncon](https://stowiki.net/wiki/Unconventional_Systems_(space_trait))
- [boimler](https://stowiki.net/wiki/The_Boimler_Effect_(space_trait))
- [photonic-cap](https://stowiki.net/wiki/Photonic_Capacitor_(space_trait))
- [repair-crews](https://stowiki.net/wiki/Repair_Crews_(space_trait))
- [grace](https://stowiki.net/wiki/Grace_Under_Fire_(space_trait))
- [ipo](https://stowiki.net/wiki/Trait:_Improved_Photonic_Officer)
- [calm](https://stowiki.net/wiki/Calm_Before_the_Storm_(starship_trait))
- [intro-builds](https://www.stobetter.com/intro-builds/) — accessed 2027-01-01; newer than r/stobuilds Season 11.5-13 posts
- [blog-pick](https://www.stoacademy.com/blog/ship_picking_101_how_to_choose_your_next_ride) — 2026-11-07
- [blog-cruisers](https://www.stoacademy.com/blog/best_ships_cruisers) — 2026-11-21
- AEGIS Extractor JSON, local commit dated 2026-11-22
- In-game testing by the site owner: Advanced patrol deaths on a radiation Science Tester tray with almost no self-heals
