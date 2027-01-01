---
id: torpedoes
title: Torpedoes
status: draft
aliases:
  - torpedo
  - torpedoes
  - projectile
  - kinetic
keywords:
  - torpedo
  - neutronic
  - gravimetric
  - radiation torpedo
damageTypes:
  - Kinetic
  - Radiation
shipRoles:
  - science vessel
  - escort
  - cruiser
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
---

# Torpedoes

Status: draft. Short notes for agents choosing projectile weapons. Read `damage-mechanics` before comparing two launchers, and `radiation` when the goal is radiation.

## How torpedoes differ from energy weapons

Individual torpedoes differ more than standard energy weapons, largely because secondary effects trigger more often. Shared launch cooldown is normally 1.5 seconds. Torpedo Spread hits several targets. High Yield concentrates on one target. Kinetic impact damage takes a shield penalty; extra effects such as radiation or plasma do not take that kinetic penalty. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

The 2020 torpedo posts are useful for effect descriptions and likely outdated for rankings. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))

## Radiation-proc torpedoes

Catalog names whose text includes a radiation effect:

- `Neutronic Torpedo Launcher Mk XII`: area radiation near impact. 2020 notes said the radiation scaled with Mark, `+Projectile`, Projectile Weapon Training, and `+Radiation`. Long reload is a drawback. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/); AEGIS catalog, 2026-11-22)
- `Terran Task Force Photon Torpedo Launcher Mk XII`: chance of radiation and Withering Radiation stacks. 2020 notes said that radiation did not use Projectile Weapon Training. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))
- `Enhanced Bio-Molecular Photon Torpedo Launcher Mk XII`: delayed radiation after impact. 2020 notes said it scaled with `+Radiation` and `+All`, not `+Projectile`. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))
- `Advanced Radiant Quantum Torpedo Launcher Mk XII`: chance to apply radiation to nearby targets. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))
- `Thoron Infused Quantum Torpedo Launcher`: catalog text includes Unstable Thoron Radiation. TED #1 preferred reputation set versions over the basic Thoron launcher. ([ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/); AEGIS catalog, 2026-11-22)

The wiki classifies listed torpedo radiation effects as non-exotic. None of the 2020 descriptions listed EPG scaling. **verify:** open question 9. ([w_rad, last revision 2024-02-26](https://sto.fandom.com/wiki/Radiation_Damage); [ted1, 2020-12-11](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/))

## Exotic science preference

December 2025 STOBetter guidance for exotic science builds prefers `Gravimetric Photon Torpedo Launcher` and `Particle Emission Plasma Torpedo Launcher Mk XII [CrtD] [CrtH]`, whose secondary effects scale with EPG, plus `Dark Matter Quantum Torpedo Launcher Mk XII [CrtH]x2 [Dmg]` as a usual third option. Gravimetric rifts are Kinetic. Particle Emission clouds are Plasma. Radiation-proc torpedoes are thematic unless newer evidence shows better performance. ([exotic-basics, December 2025](https://www.stobetter.com/new-f2p/exotic-basics))

On an energy build, use at most one torpedo and do not dedicate consoles or traits to it. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))

## Reference builds

STOBetter kinetic and TorpSci intro builds are the newer projectile baselines. Older r/stobuilds torpedo rankings from 2020 and Season 11.5-13 posts are historical. Summaries are in AEGIS wording; adapt the matching baseline to owned launchers, the three-pillar balance, and the shopping list. ([intro-builds, accessed 2027-01-01](https://www.stobetter.com/intro-builds/))

- New / free-to-play: [Kinetic - T5 T'Varo Refit](https://www.stobetter.com/intro-builds/tilor/kinetic-t5-tvaro-refit) (Tilor, starter) is a T5 projectile boat with no C-store ship and a modest EC spend. The hull is glassy.
- Mid: [Kinetic - Shangri-la](https://www.stobetter.com/intro-builds/tilor/kinetic-shangri-la) (Tilor, economy) is a C-store Constitution torpedo boat. [Kinetic - Scimitar](https://www.stobetter.com/intro-builds/eph289/Projectile-Scimitar) (Eph289, midrange) is a mixed torpedo, mine, and projectile hybrid.
- Endgame: [Kinetic - Eagle](https://www.stobetter.com/intro-builds/eph289/kinetic-eagle) (Eph289, premium) uses the Covert Warhead Module and Pilot seating. [TorpSci - Trailblazer](https://www.stobetter.com/intro-builds/eph289/torpsci-trailblazer) mixes kinetic torpedoes with exotic science.
- Whale (optional): [Kinetic - Tzen-tar](https://www.stobetter.com/intro-builds/tilor/kinetic-tzen-tar) (Tilor, signature) is a high-DPS mixed projectile carrier that spends almost nothing on survivability. Pair it with `survivability` before treating it as a finished tray.

## search_catalog hints

1. `{ "kind": "item", "text": "Torpedo Launcher", "ownedOnly": true }`
2. `get_item` on each hit and keep launchers whose text matches the goal.
3. For a radiation goal, also read `radiation` before seating a radiation-proc torpedo over an EPG science torpedo.

## Open questions

9. Whether current radiation-proc torpedoes scale with EPG, and whether they compete with Gravimetric and Particle Emission Plasma on a radiation science build.

## Sources

Accessed 2026-12-31 unless a revision date is given.

- [ted1](https://www.reddit.com/r/stobuilds/comments/kb590j/torpedo_effects_and_damage_1_photons_and_quantums/) — 2020-12-11; likely outdated rankings
- [mech](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt) — October 2025
- [w_rad](https://sto.fandom.com/wiki/Radiation_Damage) — last revision 2024-02-26
- [exotic-basics](https://www.stobetter.com/new-f2p/exotic-basics) — December 2025
- [energy-basics](https://www.stobetter.com/new-f2p/energy-basics) — March 2026
- [intro-builds](https://www.stobetter.com/intro-builds/) — accessed 2027-01-01; newer than r/stobuilds Season 11.5-13 posts
- AEGIS Extractor JSON, local commit dated 2026-11-22
