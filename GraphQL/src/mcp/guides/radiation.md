---
id: radiation
title: Radiation damage
status: draft
aliases:
  - radiation
  - rad
  - exotic radiation
  - radiation damage
keywords:
  - radiation
  - exotic
  - science
  - epg
damageTypes:
  - Radiation
shipRoles:
  - science vessel
  - science carrier
  - science dreadnought
careerFit:
  - science
catalogRefs:
  - kind: item
    name: Console - Universal - Genesis Seed
  - kind: item
    name: Console - Universal - Reactive Radiometric Shielding
  - kind: item
    name: Console - Universal - Destabilized Dimensional Rip
  - kind: item
    name: Console - Universal - Radiation Bombardment Matrix
  - kind: item
    name: Console - Universal - Delphic Tear Generator
  - kind: item
    name: Console - Universal - Entangled Quantum Bombardment
  - kind: item
    name: Console - Universal - Neutronic Eddy Generator
  - kind: item
    name: Console - Universal - Directed Dilithium Resonance Destabilizer
  - kind: item
    name: Console - Universal - Temporal Vortex Probe
  - kind: item
    name: Console - Universal - Dragonsblood Flame Reactor
  - kind: item
    name: Console - Universal - Tholian Crystaline Interlacer
  - kind: item
    name: Console - Tactical - Fek'ihri Torment Engine Mk XII
  - kind: item
    name: Console - Tactical - Counter-Command Multi-Conduit Energy Relay
  - kind: item
    name: Console - Science - Shield Refrequencer
  - kind: item
    name: Console - Science - Particle Generator
  - kind: item
    name: Console - Science - Exotic Particle Focuser
  - kind: item
    name: Console - Advanced Science - Exotic Particle Amplifier
  - kind: item
    name: Deteriorating Secondary Deflector
  - kind: item
    name: Inhibiting Secondary Deflector
  - kind: item
    name: Focused Particle Cannon
  - kind: item
    name: Alliance Hypercannon
  - kind: item
    name: Neutronic Torpedo Launcher Mk XII
  - kind: item
    name: Terran Task Force Photon Torpedo Launcher Mk XII
  - kind: item
    name: Enhanced Bio-Molecular Photon Torpedo Launcher Mk XII
  - kind: item
    name: Advanced Radiant Quantum Torpedo Launcher Mk XII
  - kind: item
    name: Gravimetric Photon Torpedo Launcher
  - kind: item
    name: Particle Emission Plasma Torpedo Launcher Mk XII [CrtD] [CrtH]
  - kind: item
    name: Dark Matter Quantum Torpedo Launcher Mk XII [CrtH]x2 [Dmg]
  - kind: traySkill
    name: Gravity Well
  - kind: traySkill
    name: Tyken's Rift
  - kind: traySkill
    name: Subspace Vortex
  - kind: traySkill
    name: Photonic Shockwave
  - kind: traySkill
    name: Destabilizing Resonance Beam
  - kind: traySkill
    name: Charged Particle Burst
  - kind: traySkill
    name: Tachyon Beam
  - kind: traySkill
    name: Aceton Beam
  - kind: traySkill
    name: Endothermic Inhibitor Beam
  - kind: traySkill
    name: Hyperonic Radiation
  - kind: traySkill
    name: Destabilize Warp Core
  - kind: traySkill
    name: Structural Integrity Collapse
  - kind: traySkill
    name: Kemocite-Laced Weaponry
  - kind: traySkill
    name: Photonic Officer
  - kind: traySkill
    name: Chronometric Inversion Field
  - kind: traySkill
    name: Very Cold In Space
  - kind: traySkill
    name: Ionic Turbulence
  - kind: starshipTrait
    name: Temporal Anchor
  - kind: starshipTrait
    name: Five Magicks
  - kind: starshipTrait
    name: Spore-Infused Anomalies
  - kind: trait
    name: Radiant Detonation Matrix
  - kind: trait
    name: Particle Manipulator
  - kind: trait
    name: Unconventional Systems
---

# Radiation damage

Status: draft. Summaries below are in AEGIS wording. Short source tags match the Sources section. Unresolved claims stay marked **verify** and point at an open question.

Read `damage-mechanics` before comparing two radiation pieces. Radiation is an element. Exotic describes the source, not the element. ([w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage); [exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics))

## What this build is

A radiation build tries to deal Radiation damage. That damage can be exotic or non-exotic depending on the source. Exotic radiation is increased by Exotic Particle Generator. Non-exotic radiation, including many weapon procs, is not. A `+Radiation` bonus can raise both, if the bonus is not limited to weapons or to exotics. ([w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage))

EPG normally adds Category 1 damage on exotic effects: about 0.5% Cat1 per point. EPG, `+Exotic`, matching `+Radiation`, and applicable `+All` share Cat1. `+Bonus Exotic` shares Cat2 with critical hits. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

These science powers are exotic, but they are not radiation:

- Kinetic: `Tyken's Rift`, `Gravity Well`, `Subspace Vortex`, `Photonic Shockwave`. Catalog tray text for `Tyken's Rift` and `Gravity Well` also says Kinetic. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); AEGIS `TraySkill.json`, 2026-11-22)
- Physical: `Destabilizing Resonance Beam` and the Temporal Operative damage abilities listed by STOBetter. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); [w_drb, last revision 2019-06-30](https://sto.fandom.com/wiki/Ability:_Destabilizing_Resonance_Beam))

They still belong on a radiation science ship when they control targets, trigger `Deteriorating Secondary Deflector`, or pick up radiation from a trait such as `Temporal Anchor`. `Gravity Well` itself is kinetic. `Temporal Anchor` is what adds radiation to it. (AEGIS catalog, 2026-11-22; [w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage))

`Five Magicks` is five damage elements, not five bridge officer powers: Fire, Cold, Electrical, Radiation, and Psionic. Only Radiation among those five is radiation. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics))

## Radiation sources

Prefer sources whose catalog or cited text actually says Radiation.

Secondary deflectors:

- `Deteriorating Secondary Deflector` deals radiation to affected targets. STOBetter treats it as central to budget science builds. Listed triggers include `Charged Particle Burst`, `Destabilizing Resonance Beam`, `Tachyon Beam`, and `Tyken's Rift`. The triggering ability can be a different element. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); AEGIS catalog, 2026-11-22) In-game testing by the site owner, Dec 31 2026, logged the Deteriorating Secondary Deflector proc as Radiation. It triggered about 0.2 seconds after Science debuff abilities such as `Charged Particle Burst` and `Destabilizing Resonance Beam`.
- `Inhibiting Secondary Deflector` also deals radiation in catalog text. `Ionic Turbulence` triggers Inhibiting rather than Deteriorating. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); AEGIS catalog, 2026-11-22)

Bridge officer radiation, from catalog tray text and STOBetter:

- `Aceton Beam` and `Endothermic Inhibitor Beam`: Engineering, single-target radiation damage over time. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); AEGIS `TraySkill.json`, 2026-11-22)
- `Hyperonic Radiation`: catalog short text `AoE Radiation DoT`.
- `Destabilize Warp Core`: catalog short text `Radiation DoT`.
- `Kemocite-Laced Weaponry`: catalog short text says extra radiation damage on weapons. The wiki classifies weapon radiation procs as non-exotic. ([w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage))

`Structural Integrity Collapse` is Physical. The wiki and AEGIS tray text already said Physical. In-game testing by the site owner, Dec 31 2026, confirmed Physical on the tooltip and in the combat log. STOBetter's repository label of Radiation is the conflicting older source. ([w_sic, last revision 2018-08-25](https://sto.fandom.com/wiki/Ability:_Structural_Integrity_Collapse); AEGIS `TraySkill.json`, 2026-11-22; [exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics))

Weapons:

- No standard beam, cannon, or turret in the checked AEGIS catalog deals Radiation as its main hit. Thoron-Infused, Bio-Molecular, Withering, and Diffusive Tetryon weapons keep another main type and add a radiation effect. **verify:** open question 8, because the sources do not prove that no such weapon exists. (AEGIS catalog, 2026-11-22; [w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage))
- Experimental weapons are different. `Focused Particle Cannon` deals radiation as its main damage and scales with EPG and Auxiliary Power. In-game testing by the site owner, Dec 31 2026, on the Rallus in Science mode, out of combat, recorded tooltips of 2,376.1 / 2,613.9 / 2,912.7 at EPG 143 / 195 / 257 with Aux 130. The cannon is only active in Tactical mode, so Tactical mode's −15 Aux costs some cannon and Rift damage. `Alliance Hypercannon` shows radiation on its catalog damage line, but the wiki lists it among non-exotic radiation sources. ([w_focused, last revision 2024-07-05](https://sto.fandom.com/wiki/Focused_Particle_Cannon); [w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage); AEGIS catalog, 2026-11-22)
- Radiation torpedoes are covered in the torpedoes guide. Their radiation effects are treated as non-exotic. ([w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage))

## Console scaling

Apply EPG or exotic bonuses only to an effect that accepts them.

- `Console - Universal - Radiation Bombardment Matrix`: radiation cone pulses, plus a resistance debuff. Passive `+15%` exotic damage. STOBetter says the pulses scale with EPG, `+Exotic`, and `+Bonus Exotic`, and not with Auxiliary Power. The published pulse formula uses `0.5 × EPG`, which does not match the usual `0.005 × EPG` rule. Do not plug that coefficient into a calculator. **verify:** open question 4. In-game testing by the site owner, Dec 31 2026, found the pulses scale less with EPG than Genesis Seed: pulses 1,955.2 / 2,046.2 / 2,168.7 and sixth pulse 11,849.9 / 12,401 / 13,143.5 at EPG 143 / 195 / 257. Its slows scale with Control Expertise, 31.6% to 33.6% and 41.2% to 43.4%. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics))
- `Console - Universal - Delphic Tear Generator`: repeated radiation cone pulses. STOBetter says standard Cat1 and Cat2 scaling, including EPG and Auxiliary Power. Passive listing conflicts: the repository says turn rate and shields; the October 2025 mechanics notes and the local catalog say `+20% Bonus Exotic Damage` and `+5% Critical Severity`. Prefer the later catalog and mechanics listing, and still **verify:** open question 5. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt); AEGIS catalog, 2026-11-22)
- `Console - Universal - Genesis Seed`: radiation effect, then a kinetic explosion. Passive `+28.5% Radiation Damage` is Cat1 and helps other radiation, including the secondary deflector. STOBetter says the active scales with EPG as a separate multiplier and does **not** scale with `+Exotic`, `+Bonus Exotic`, or Auxiliary Power. Published equations use `EPG × 0.05`, which conflicts with the usual 0.5% rule. **verify:** open question 4. In-game testing by the site owner, Dec 31 2026, found Genesis Seed damage over time and detonation scale strongly with EPG. At Aux 130: EPG 143 gave 3,034/s and 37,269.4; EPG 195 gave 3,443 and 41,857.9; EPG 257 gave 3,981 and 48,407.5. Damage does not scale with Control Expertise. Repel and disable do: 201.6 and 1.9 s at CE 80, 220.5 and 2.0 s at CE 106. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); [re13, 2022-02-01](https://www.reddit.com/r/stobuilds/comments/sifud4/revisiting_exotics_13_blooming_planets_yeeting/))
- `Console - Science - Shield Refrequencer`: in-game testing by the site owner, Dec 31 2026, found its Protonic proc scales strongly with EPG: 9,539 at EPG 195 and 11,031 at EPG 257, Aux 130.
- `Console - Universal - Destabilized Dimensional Rip`: wiki places it under exotic radiation. In-game testing by the site owner, Dec 31 2026: the forward hit scales with Auxiliary Power and Control Expertise, not EPG. The expand hit scales with Aux, Control Expertise, and EPG. Aux sweep at EPG 143 / CE 80: Aux 55 gave forward 19,320.5 and expand 9,826; Aux 101 gave 34,687.4 and 17,687.1; Aux 130 gave 43,138.9 and 22,104.3. That is near-proportional to Aux, with slightly diminishing returns per point. At Aux 130, +26 CE from the Datacore raised forward to 44,500.3 and expand to 23,337.8. −26 EPG left forward unchanged. EPG 257 gave expand 25,509.5 with forward still 44,500.3. Banish grows with CE, 7.2 to 7.6 s and 3.6 to 3.8 s. Practical guidance: run high Aux for the Rift. `+Exotic`, `+Radiation`, and crit scaling are still open. **verify:** open question 1. ([w_ddr, last revision 2022-12-21](https://sto.fandom.com/wiki/Console_-_Universal_-_Destabilized_Dimensional_Rip))
- `Console - Universal - Reactive Radiometric Shielding`: in-game testing by the site owner, Dec 31 2026, found it reflects exactly twice the resisted energy damage as Radiation. The wiki lists a cap and no modifying skills. Passive `+Radiation` still helps other radiation. ([w_rrsa, last revision 2022-08-22](https://sto.fandom.com/wiki/Ability:_Reactive_Radiometric_Shielding))
- Other radiation actives that STOBetter lists with EPG scaling: `Console - Universal - Entangled Quantum Bombardment`, `Console - Universal - Neutronic Eddy Generator`, `Console - Universal - Tholian Crystaline Interlacer`, and `Console - Universal - Directed Dilithium Resonance Destabilizer`. Directed Dilithium shares the `EPG × 0.05` coefficient conflict. **verify:** open question 4. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics))
- `Console - Universal - Temporal Vortex Probe` is listed as radiation by STOBetter. Scaling was not separately tested in the notes. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics))
- `Console - Tactical - Fek'ihri Torment Engine Mk XII` and `Console - Tactical - Counter-Command Multi-Conduit Energy Relay`: wiki says they increase both exotic and non-exotic radiation. **verify:** open question 19 for which current `+Radiation` bonuses distinguish the two. ([w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage))
- `Console - Universal - Dragonsblood Flame Reactor`: STOBetter says `+20%` bonus damage to several types, including Radiation. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics))

Science consoles such as `Console - Science - Particle Generator` raise EPG. They help exotic radiation. They do not by themselves turn a non-exotic radiation proc into an EPG effect.

October 2026 STOBetter notes say high-end exotic builds gained more from strong active consoles and console cooldown reduction than from stacking more passive EPG. Budget and passive builds remain viable. ([mb20, 2026-10-09](https://www.reddit.com/r/stobuilds/comments/1x236xn/mathbusters_29_console_cooldowns_and_clicky/); [exotic-basics, December 2025](https://www.stobetter.com/new-f2p/exotic-basics))

## Ships, seating, and specializations

Prefer a hull whose `get_ship` result shows:

- a science type
- `secondaryDeflector: true`
- several science console slots
- Commander Science seating when available, so `Gravity Well III` can fit ([exotic-basics, December 2025](https://www.stobetter.com/new-f2p/exotic-basics))

Temporal is the preferred exotic specialization. Recommend a Temporal, Intel, Pilot, Miracle Worker, or Command ability only when `get_ship` shows that seat. Temporal damage abilities are Physical and generally use exotic scaling. `Chronometric Inversion Field` is a priority when the seat exists. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); [exotic-basics, December 2025](https://www.stobetter.com/new-f2p/exotic-basics))

Intel's `Ionic Turbulence` is a resistance debuff, not radiation damage. `Very Cold In Space` is a science control power in the tray catalog. Miracle Worker's main exotic value is often the extra console slot, and `Destabilize Warp Core` is a radiation option. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics); [exotic-basics, December 2025](https://www.stobetter.com/new-f2p/exotic-basics))

Sensor Analysis is an innate toggle on many science hulls. `get_ship` returns `abilities`. Recommend Sensor Analysis only when that text includes it. In-game testing by the site owner, Dec 31 2026, on the Rallus: Sensor Analysis gives `+6%` Bonus Damage per stack, 6 stacks max, about `+36%`, plus bonus power drain, and halves the target's incoming heals at 6 stacks. It is not damage-type specific. On Science Destroyers it works only in Science mode. It logs no combat-log event. The Deteriorating Secondary Deflector's `[SA +Dmg]` is reported to add `+20%` to that buff, about `43%` at 6 stacks. **verify:** that `[SA +Dmg]` figure is unverified. Science Destroyer Tactical mode disables the secondary deflector and Sensor Analysis. Tactical mode versus Science mode also changes Aux and EPG enough to move tooltips, so compare builds in the same mode. ([w_sensor1, last revision 2021-12-11](https://sto.fandom.com/wiki/Ability:_Sensor_Analysis))

## Stat priorities

1. Exotic Particle Generator, for exotic radiation only.
2. `+Radiation Damage`, Cat1, for radiation that accepts that bonus.
3. `+Exotic` and `+Bonus Exotic`, only when the effect scales with exotic damage. Genesis Seed's active is a counterexample.
4. Control Expertise, to group enemies and strengthen control. It is not a general radiation-damage multiplier in the formulas reviewed. In-game testing by the site owner, Dec 31 2026, found Control Expertise scales slows, banish durations, and repel. Take enough to control, then prefer EPG-heavy science modifiers. **verify:** open questions 10 and 11 for any later rework or radius cap. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt); [ctrlwiki, undated](https://sto.fandom.com/wiki/Skill:_Starship_Control_Expertise); [exotic-basics, December 2025](https://www.stobetter.com/new-f2p/exotic-basics))
5. Drain Expertise, for drains and some shield effects. For `Tyken's Rift`, Drain Expertise affects the power drain and EPG affects the kinetic damage over time. ([w_tyken, last revision 2020-12-26](https://sto.fandom.com/wiki/Ability:_Tyken%27s_Rift); [exotic-basics, December 2025](https://www.stobetter.com/new-f2p/exotic-basics))
6. General critical chance and severity, for exotic damage that can crit. Weapon-only crit bonuses do not apply to exotics. `Particle Manipulator` grants exotic crit from EPG. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

`Charged Particle Burst` deals shield damage and scales with Drain Expertise and Auxiliary Power, not EPG. Its science use is triggering Deteriorating Secondary Deflector on several targets. ([exotics, accessed 2026-12-31](https://www.stobetter.com/guides/revisiting-exotics))

## Traits

- `Temporal Anchor`: Gravity Well deals bonus radiation.
- `Five Magicks`: Radiation is one of the five elements.
- `Spore-Infused Anomalies`: mentioned with Intel seating and Ionic Turbulence. ([exotic-basics, December 2025](https://www.stobetter.com/new-f2p/exotic-basics))
- `Unconventional Systems`: reduces active universal-console cooldowns when a control ability is used. ([mb19, 2026-09-30](https://www.reddit.com/r/stobuilds/comments/1wu47xd/mathbusters_28_console_cooldowns_and_clicky/))
- `Radiant Detonation Matrix`: reputation trait, not a console. Wiki says directed energy weapons can deal area radiation and that the proc does not benefit from EPG because it needs a weapon activation. **verify:** open question 3. ([w_rdm, last revision 2022-07-16](https://sto.fandom.com/wiki/Trait:_Radiant_Detonation_Matrix); [w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage))

## Torpedoes

For a performance exotic science build, December 2025 STOBetter guidance prefers `Gravimetric Photon Torpedo Launcher` and `Particle Emission Plasma Torpedo Launcher Mk XII [CrtD] [CrtH]`, whose secondary effects scale with EPG, plus `Dark Matter Quantum Torpedo Launcher Mk XII [CrtH]x2 [Dmg]` as a usual third option. Those secondary effects are Kinetic or Plasma, not Radiation. Treat radiation-proc torpedoes as thematic unless newer evidence says otherwise. **verify:** open question 9. ([exotic-basics, December 2025](https://www.stobetter.com/new-f2p/exotic-basics))

Radiation-proc examples in the catalog: `Neutronic Torpedo Launcher Mk XII`, `Terran Task Force Photon Torpedo Launcher Mk XII`, `Enhanced Bio-Molecular Photon Torpedo Launcher Mk XII`, `Advanced Radiant Quantum Torpedo Launcher Mk XII`. The 2020 torpedo analysis did not list EPG scaling for those radiation effects. That ranking is likely outdated. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))

## What to avoid

- Do not call `Tyken's Rift`, `Gravity Well`, `Subspace Vortex`, `Photonic Shockwave`, or `Destabilizing Resonance Beam` radiation damage.
- Do not treat every `damageType: Radiation` search hit as a radiation weapon. Read `get_item`.
- Do not seat cannons on a hull with `weapons.cannons: false`.
- Do not recommend unowned gear unless asked. Label it unowned when you do.
- Do not invent set bonuses missing from `get_set_bonus`.
- Do not use conflicted EPG coefficients from published console formulas in a calculator.

## search_catalog hints

Use `ownedOnly: true` and the share when building from a collection:

1. `{ "kind": "ship", "type": "Science" }`
2. `{ "kind": "item", "damageType": "Radiation", "ownedOnly": true }` then `get_item`
3. `{ "kind": "item", "type": "universal console", "damageType": "Radiation", "ownedOnly": true }`
4. `{ "kind": "item", "type": "science console", "ownedOnly": true }` then keep EPG / exotic pieces
5. `{ "kind": "item", "type": "secondary deflector", "ownedOnly": true }`
6. `{ "kind": "item", "type": "experimental weapon", "ownedOnly": true }` then keep radiation mains
7. `{ "kind": "item", "text": "Torpedo", "ownedOnly": true }` then read secondary effects
8. `{ "kind": "starshipTrait", "text": "Radiation", "ownedOnly": true }`
9. `{ "kind": "trait", "text": "Radiant", "ownedOnly": true }`

Tray skills are not yet a `search_catalog` kind. Use the exact names in this guide and the tray catalog notes. Then `get_ship`, seat owned fitting gear, and `check_build`.

## Open questions

Keep this guide draft until these are resolved. Combat-log checks should change one stat at a time. ([academy, September 2026](http://stoacademy.com/guides/build-planner-dps))

1. Destabilized Dimensional Rip: Aux, Control Expertise, and EPG scaling of the forward and expand hits are now tested. `+Exotic`, `+Radiation`, and crit scaling are still open.
2. Reactive Radiometric Shielding reflects exactly twice resisted energy damage as Radiation. Whether any damage bonus other than that 2x rule applies is still open.
3. Radiant Detonation Matrix: current radiation and EPG behavior.
4. Genesis Seed, Directed Dilithium, and Radiation Bombardment Matrix EPG coefficients and units.
5. Current Delphic Tear Generator passive.
6. Structural Integrity Collapse is Physical in the Dec 31 2026 tooltip and combat log.
7. Aceton Beam preload units.
8. Any beam or cannon whose main hit is Radiation.
9. Whether radiation-proc torpedoes scale with EPG, and whether they compete with Gravimetric and Particle Emission Plasma.
10. Control Expertise rework, if any.
11. Control Expertise ceiling for Gravity Well radius.
17. Sensor Analysis is not damage-type specific in the Dec 31 2026 test. The Deteriorating Secondary Deflector `[SA +Dmg]` `+20%` figure is still unverified.
19. Which `+Radiation` bonuses distinguish exotic from non-exotic radiation.

## Sources

Accessed 2026-12-31 unless a revision date is given.

- [w_rad](https://sto.fandom.com/wiki/Radiation_Damage) — last revision 2024-02-26
- [exotics](https://www.stobetter.com/guides/revisiting-exotics) — live repository, accessed 2026-12-31; some sections older than others
- [mech](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt) — October 2025
- [exotic-basics](https://www.stobetter.com/new-f2p/exotic-basics) — December 2025
- [w_drb](https://sto.fandom.com/wiki/Ability:_Destabilizing_Resonance_Beam) — last revision 2019-06-30; older page
- [w_sic](https://sto.fandom.com/wiki/Ability:_Structural_Integrity_Collapse) — last revision 2018-08-25; older page
- [w_ddr](https://sto.fandom.com/wiki/Console_-_Universal_-_Destabilized_Dimensional_Rip) — last revision 2022-12-21
- [w_rrsa](https://sto.fandom.com/wiki/Ability:_Reactive_Radiometric_Shielding) — last revision 2022-08-22
- [w_rdm](https://sto.fandom.com/wiki/Trait:_Radiant_Detonation_Matrix) — last revision 2022-07-16
- [w_focused](https://sto.fandom.com/wiki/Focused_Particle_Cannon) — last revision 2024-07-05
- [w_tyken](https://sto.fandom.com/wiki/Ability:_Tyken%27s_Rift) — last revision 2020-12-26; older page
- [w_sensor1](https://sto.fandom.com/wiki/Ability:_Sensor_Analysis) — last revision 2021-12-11
- [cats](https://www.reddit.com/r/stobuilds/wiki/math/damage_categories/) — legacy wiki, notes through 2020; outdated entries remain
- [ctrlwiki](https://sto.fandom.com/wiki/Skill:_Starship_Control_Expertise) — undated; page says part of the ability list needs updating
- [re13](https://www.reddit.com/r/stobuilds/comments/sifud4/revisiting_exotics_13_blooming_planets_yeeting/) — 2022-02-01
- [ted1](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/) — 2020-12-11; likely outdated rankings
- [mb19](https://www.reddit.com/r/stobuilds/comments/1wu47xd/mathbusters_28_console_cooldowns_and_clicky/) — 2026-09-30
- [mb20](https://www.reddit.com/r/stobuilds/comments/1x236xn/mathbusters_29_console_cooldowns_and_clicky/) — 2026-10-09
- [academy](http://stoacademy.com/guides/build-planner-dps) — published 2026-09-08, updated 2026-09-28
- AEGIS Extractor JSON, local commit dated 2026-11-22
- In-game testing by the site owner, Dec 31 2026: Rallus tooltips and combat logs
