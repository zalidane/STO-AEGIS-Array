---
id: torpedoes
title: Torpedoes
status: draft
aliases:
  - torpedo
  - torpedoes
  - torps
  - projectile
  - kinetic
  - torpedo boat
keywords:
  - torpedo
  - neutronic
  - gravimetric
  - radiation torpedo
  - high yield
  - spread
  - concentrate firepower
damageTypes:
  - Kinetic
  - Radiation
shipRoles:
  - escort
  - destroyer
  - cruiser
  - science vessel
careerFit:
  - tactical
  - science
catalogRefs:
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
  - kind: item
    name: Thoron Infused Quantum Torpedo Launcher
  - kind: item
    name: Delphic Distortion Torpedo Launcher
  - kind: item
    name: Quantum Phase Torpedo Mk XII
  - kind: item
    name: Console - Universal - Ferrofluid Hydraulic Assembly
  - kind: item
    name: Console - Universal - Ordnance Accelerator
  - kind: item
    name: Console - Universal - Proton Particle Stabilizer
  - kind: item
    name: Console - Tactical - Lorca's Custom Fire Controls
  - kind: traySkill
    name: Torpedoes: High Yield
  - kind: traySkill
    name: Torpedoes: Spread
  - kind: traySkill
    name: Concentrate Firepower
  - kind: traySkill
    name: Attack Pattern Beta
  - kind: traySkill
    name: Photonic Officer
  - kind: trait
    name: Omega Kinetic Shearing
  - kind: trait
    name: Torpedo Pre-Fire Sequence
  - kind: starshipTrait
    name: Entwined Tactical Matrices
  - kind: starshipTrait
    name: Ceaseless Momentum
---

# Torpedoes

Status: draft. Summaries are in AEGIS wording. Unresolved claims stay marked **verify**.

Read `damage-mechanics` before comparing two launchers, `radiation` when the goal is radiation, and `survivability` before seating a tray. The site owner's default is a balance of survivability, damage, and cooldown reduction. Others may disagree. A pure energy boat uses at most one torpedo; that case is in `energy-weapons`. A science boat whose torpedoes are there for EPG secondaries is closer to `radiation` or `dew-sci`.

## What a torpedo build is

A kinetic or projectile build spends its damage on torpedoes, sometimes with mines. STOBetter separates that from an exotic boat: some EPG effects can appear, but the kinetic hit is the point. Torpedo boats shine more on harder maps, where targets live long enough for slow weapons to land. They struggle against many fast, weak ships. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics); [academy-torps, updated 2026-12-20](https://www.stoacademy.com/guides/torpedo-boat-fundamentals))

TorpSci mixes kinetic torpedoes with exotic science. STOBetter treats that line as blurry and says the player has to decide which half has priority. The catalog has one TorpSci intro build. ([build-types, 2025-06-09](https://www.stobetter.com/new-f2p/ship-build-types))

STO Academy's blog, accessed 2027-01-01, has no torpedo or TorpSci post. Its December 2026 raider post notes that the Terran Eagle's enhanced battle cloak can fire torpedoes while cloaked. That is a hull note, not a kinetic ranking. The Lifetime Command Destroyers have a Commander Tactical / Command seat, which can hold Concentrate Firepower III, but they are a Lifetime perk. ([academy-blog, accessed 2027-01-01](https://www.stoacademy.com/blog); [blog-raiders, 2026-12-27](https://www.stoacademy.com/blog/best_endgame_raiders); [blog-destroyers, 2026-11-23](https://www.stoacademy.com/blog/four_free_command_destroyers_for_lifers_a_good_gift_with_a_catch))

## Mechanics

Kinetic impact damage takes about a 75% penalty against shields. Extra effects such as radiation or plasma do not take that kinetic penalty. Weapon power does not scale torpedoes. Shared launch timing is normally 1.5 seconds. Launchers often reload in 6 to 12 seconds. ([mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt); [academy-torps, updated 2026-12-20](https://www.stoacademy.com/guides/torpedo-boat-fundamentals); [projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics))

`Torpedoes: High Yield` and `Torpedoes: Spread` are Tactical, Rank I Ensign, Rank III Lt. Commander. They share a 15 second category cooldown. High Yield turns the next shot into a single-target salvo. Spread hits several targets. Do not slot both as the main mode unless a trait loop needs the second one at a low rank. ([hy](https://stowiki.net/wiki/Torpedoes:_High_Yield_(ability)); [ts](https://stowiki.net/wiki/Torpedoes:_Spread_(ability)); [projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics))

`Concentrate Firepower` is the kinetic engine. Rank III wants a Lt. Commander Command seat. It marks a target, adds kinetic damage with shield penetration, and periodically grants High Yield I plus a torpedo cooldown reset. A lower rank copy can overwrite a higher rank mark, so slot one copy at the best rank. STOBetter says a torpedo boat without Concentrate Firepower III is gimped, and that the hull should keep a separate Lt. Commander Tactical seat. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics); [academy-torps, updated 2026-12-20](https://www.stoacademy.com/guides/torpedo-boat-fundamentals); [academy-seating, updated 2026-12-15](https://www.stoacademy.com/guides/specialization-seating-explained))

High-end kinetic trays often prefer High Yield over Spread once Subspatial Warheads or Entwined Tactical Matrices is in play. Entwined Tactical Matrices needs Fire at Will I and Scatter Volley I as triggers. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics); [academy-traits, 2026-10-06](https://www.stoacademy.com/guides/must-have-starship-traits))

## Torpedo picks

STOBetter says most torpedoes are weak, and that Transphasic, Chroniton, and Tricobalt are poor kinetic picks. March 2026 kinetic examples include Enhanced Bio-Molecular, Neutronic, Delphic Distortion, and Dark Matter, with Quantum Phase as a cheaper Delphic substitute. Use Torp Finder rather than a frozen ranking. The 2020 r/stobuilds torpedo posts are useful for effect descriptions and dated for rankings. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics); [torp-finder, accessed 2027-01-01](https://www.stobetter.com/guides/torp-finder); [ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))

Named launchers:

- `Neutronic Torpedo Launcher Mk XII`: area radiation near impact. Long reload is a drawback. In-game tooltip check, Jan 1 2027, on a Neutronic Torpedo Mk XV: the splash was 2,164.4 radiation in 3 km, with −30.3 all subsystem power and −21 power transfer rate for 6 seconds, plus 11,101.2 kinetic. Those radiation numbers were identical at CE 131 / EPG 175 and at CE 158 / EPG 289. Under Torpedoes: Spread, the Neutronic fired 1 torpedo per target, while Enhanced Bio-Molecular fired 4 per target. Keep the Neutronic for High Yield or single targets. Whether the Spread count is intended is still open. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/); [ts](https://stowiki.net/wiki/Torpedoes:_Spread_(ability)); in-game tooltip check, Jan 1 2027)
- `Gravimetric Photon Torpedo Launcher`: rift secondary scales with EPG. Preferred on exotic and TorpSci boats, not as a default kinetic nuke. ([exotic-basics, accessed 2027-01-01](https://www.stobetter.com/new-f2p/exotic-basics))
- `Dark Matter Quantum Torpedo Launcher Mk XII [CrtH]x2 [Dmg]`: common kinetic and set piece. Its passive ticks can feed Target That Explosion when the other pieces are present. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics))
- `Terran Task Force Photon Torpedo Launcher Mk XII`: chance of radiation and Withering Radiation stacks. 2020 notes said that radiation did not use Projectile Weapon Training. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))
- `Enhanced Bio-Molecular Photon Torpedo Launcher Mk XII`: delayed radiation after impact. 2020 notes said it scaled with `+Radiation` and `+All`, not `+Projectile`. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))
- `Advanced Radiant Quantum Torpedo Launcher Mk XII`: chance to apply radiation to nearby targets. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))
- `Thoron Infused Quantum Torpedo Launcher`: catalog text includes Unstable Thoron Radiation. TED #1 preferred reputation set versions over the basic Thoron launcher. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))
- Radiation-proc torpedoes: wiki classifies listed radiation effects as non-exotic. In-game tooltip check, Jan 1 2027: the checked weapon radiation procs were flat. They did not change with EPG or Control Expertise. A shared 2.5% chance radiation burst in 1 km, which removes 1 buff, showed 2,311.1 in the tray and 1,829.3 in the inventory tooltip. That tray figure is about 1.263 times the inventory figure, and it did not change between the two stat states. The burst scales with some general damage modifier, not EPG or Control Expertise. Which modifier is still open. ([w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage); in-game tooltip check, Jan 1 2027)

On an exotic science build, December 2025 STOBetter guidance still prefers Gravimetric and Particle Emission Plasma, with Dark Matter as a usual third. Those secondaries are Kinetic or Plasma, not Radiation. (`radiation`)

## Consoles, traits, and duty officers

Tactical slots: matching projectile Locators, or generic torpedo consoles when the launchers are mixed. Save a slot for Lorca's Custom Fire Controls when available. STOBetter says Exploiters are usually behind Locators for projectile DPS until crit is already high. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics))

High-value free or reputation consoles named by STOBetter: Ferrofluid Hydraulic Assembly, Ordnance Accelerator, Proton Particle Stabilizer on photon boats, Covert Munition Deployment on quantum boats. Obtain: **check in-game** if the catalog does not name a source.

Reputation traits STOBetter lists for projectiles: Precision, Advanced Targeting Systems, Omega Kinetic Shearing, Torpedo Pre-Fire Sequence. Starship traits: Entwined Tactical Matrices, Ceaseless Momentum, Subspatial Warheads. Projectile Weapons Officers are the duty-officer priority. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics); [academy-doffs, 2026-10-19](https://www.stoacademy.com/guides/maximizing-your-duty-officer-roster); [academy-torps, updated 2026-12-20](https://www.stoacademy.com/guides/torpedo-boat-fundamentals))

## Bridge officers and cooldown reduction

Core kinetic tray, when seats exist:

- `Concentrate Firepower III` in a Lt. Commander Command seat.
- `Torpedoes: High Yield` at the highest rank, or Spread if the player is not on the High Yield trait plan.
- `Attack Pattern Beta`.
- Fire at Will I and Scatter Volley I only when Entwined Tactical Matrices is owned.
- Photonic Officer, or Aux2Bat plus Technicians. Torpedo damage does not need Aux, so Aux2Bat is allowed. Photonic Officer is the simpler Science-seat plan. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics); [academy-cdr, updated 2026-10-06](https://www.stoacademy.com/guides/cooldown-reduction-mechanics))
- At least two heal or resist tools from `survivability`.

Power: torpedoes do not scale with weapon power. STOBetter's non-Aux2Bat projectile preset puts Aux at 100 when exotic pieces or Aux traits matter, and weapons lower. An Aux2Bat boat can still run weapons 100. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics))

## Gear tiers

STOBetter says a kinetic boat is a poor first ship unless the share already has Lt. Commander Command seating. Fleet Command hulls become realistic after reputation fleet modules. ([projectile-basics, March 2026](https://www.stobetter.com/new-f2p/projectile-basics))

### New / free-to-play

Starter baseline: T5 T'Varo projectile boat. It is glassy and needs no C-store ship. Use owned photon or quantum launchers the catalog can confirm. Do not require Concentrate Firepower III if the hull cannot seat it; say the tray is incomplete.

### Mid

Economy baselines: Shangri-la and Typhon kinetic boats. Add Ferrofluid and a Command seat when the share can fly a fleet Command hull. Midrange baseline: Legendary Scimitar mixed kinetic.

### Endgame

Mk XV, Concentrate Firepower III, and a real torpedo set. Premium baselines: Eagle, Earhart quantum, Garrett.

### Whale (optional)

Signature baselines: Eagle kinetic at the top of the catalog's premium/signature split, and Tzen-tar. The Tzen-tar page spends almost nothing on survivability. Pair it with `survivability`. Delphic Distortion is expensive; keep it optional.

## Shopping list

Owned launchers stay in the main build. Unowned non-ship torpedoes and consoles go on the shopping list with obtain from the catalog tools. Ferrofluid, Ordnance Accelerator, and a missing kinetic launcher are typical candidates when `shipGranted: false`. Delphic Distortion stays optional unless asked.

## Reference builds

`get_build_guide` returns 14 kinetic rows and 1 TorpSci row. Older r/stobuilds Season 11.5-13 posts are historical. ([intro-builds, accessed 2027-01-01](https://www.stobetter.com/intro-builds/))

- New: [Kinetic - T5 T'Varo Refit](https://www.stobetter.com/intro-builds/tilor/kinetic-t5-tvaro-refit).
- Mid: [Kinetic - Shangri-la](https://www.stobetter.com/intro-builds/tilor/kinetic-shangri-la), [Kinetic - Scimitar](https://www.stobetter.com/intro-builds/eph289/Projectile-Scimitar).
- Endgame: [Kinetic - Eagle](https://www.stobetter.com/intro-builds/eph289/kinetic-eagle), [TorpSci - Trailblazer](https://www.stobetter.com/intro-builds/eph289/torpsci-trailblazer).
- Whale: [Kinetic - Tzen-tar](https://www.stobetter.com/intro-builds/tilor/kinetic-tzen-tar).

## Tools

- STOBetter [Torp Finder](https://www.stobetter.com/guides/torp-finder), TRINITY calculator, and cooldown calculator. ([tools, accessed 2027-01-01](https://www.stobetter.com/tools))
- STO Academy Build Planner, to check Command and Tactical seats, and the Combat Log Reader. ([academy](https://www.stoacademy.com/); [combat-log](https://www.stoacademy.com/combat-log))
- AEGIS `get_ship` for Command seating, fore slots, and cannons.

## search_catalog hints

1. `{ "kind": "item", "text": "Torpedo Launcher", "ownedOnly": true }`
2. `get_item` on each hit and keep launchers whose text matches the goal.
3. `{ "kind": "ship", "text": "Command" }` only as a hint; confirm seating with `get_ship`.
4. For a radiation goal, also read `radiation` before seating a radiation-proc torpedo over an EPG science torpedo.

## Open questions

9. Checked radiation procs did not scale with EPG or Control Expertise on Jan 1 2027. Whether those procs compete with Gravimetric and Particle Emission Plasma on a radiation science build is still a playstyle question. The general damage modifier on the shared radiation burst is still open.
10. Neutronic Spread fired 1 torpedo per target on Jan 1 2027. Whether that count is intended is still open.
11. Live stowiki High Yield and Spread pages were read through search-indexed copies on 2027-01-01.

## Sources

Accessed 2027-01-01 unless a date is given.

- [projectile-basics](https://www.stobetter.com/new-f2p/projectile-basics) — March 2026
- [new-f2p](https://www.stobetter.com/new-f2p) — accessed 2027-01-01
- [build-types](https://www.stobetter.com/new-f2p/ship-build-types) — 2025-06-09
- [exotic-basics](https://www.stobetter.com/new-f2p/exotic-basics) — accessed 2027-01-01
- [torp-finder](https://www.stobetter.com/guides/torp-finder) — accessed 2027-01-01
- [tools](https://www.stobetter.com/tools) — accessed 2027-01-01
- [intro-builds](https://www.stobetter.com/intro-builds/) — accessed 2027-01-01
- [academy-torps](https://www.stoacademy.com/guides/torpedo-boat-fundamentals) — published 2026-10-01, updated 2026-12-20
- [academy-seating](https://www.stoacademy.com/guides/specialization-seating-explained) — updated 2026-12-15
- [academy-cdr](https://www.stoacademy.com/guides/cooldown-reduction-mechanics) — updated 2026-10-06
- [academy-doffs](https://www.stoacademy.com/guides/maximizing-your-duty-officer-roster) — 2026-10-19
- [academy-traits](https://www.stoacademy.com/guides/must-have-starship-traits) — 2026-10-06
- [academy-blog](https://www.stoacademy.com/blog) — accessed 2027-01-01; no torpedo or TorpSci post
- [blog-raiders](https://www.stoacademy.com/blog/best_endgame_raiders) — 2026-12-27
- [blog-destroyers](https://www.stoacademy.com/blog/four_free_command_destroyers_for_lifers_a_good_gift_with_a_catch) — 2026-11-23
- [hy](https://stowiki.net/wiki/Torpedoes:_High_Yield_(ability)) — search-indexed, 2027-01-01
- [ts](https://stowiki.net/wiki/Torpedoes:_Spread_(ability)) — search-indexed, 2027-01-01
- [ted1](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/) — 2020-12-11; dated rankings
- [mech](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt) — October 2025
- [w_rad](https://sto.fandom.com/wiki/Radiation_Damage) — last revision 2024-02-26
- AEGIS Extractor JSON, local commit dated 2026-11-22
- In-game tooltip check, Jan 1 2027: Neutronic Mk XV splash and Spread count, Enhanced Bio-Molecular Spread count, and flat radiation procs
