---
id: energy-weapons
title: Directed energy weapons
status: draft
aliases:
  - dew
  - energy weapons
  - beams
  - beam
  - faw
  - fire at will
  - bo
  - beam overload
  - cannons
  - cannon
  - scatter volley
  - csv
  - rapid fire
  - surgical strikes
  - exceed rated limits
  - erl
  - rrtw
keywords:
  - energy
  - phaser
  - disruptor
  - polaron
  - antiproton
  - plasma
  - tetryon
  - weapon power
  - locator
damageTypes:
  - Phaser
  - Disruptor
  - Polaron
  - Antiproton
  - Plasma
  - Tetryon
shipRoles:
  - escort
  - raider
  - cruiser
  - battlecruiser
  - destroyer
careerFit:
  - tactical
  - engineering
  - science
catalogRefs:
  - kind: traySkill
    name: Beams: Fire at Will
  - kind: traySkill
    name: Beams: Overload
  - kind: traySkill
    name: Cannons: Scatter Volley
  - kind: traySkill
    name: Cannons: Rapid Fire
  - kind: traySkill
    name: Energy Weapons: Surgical Strikes
  - kind: traySkill
    name: Energy Weapons: Exceed Rated Limits
  - kind: traySkill
    name: Energy Weapons: Reroute Reserves to Weapons
  - kind: traySkill
    name: Emergency Power to Weapons
  - kind: traySkill
    name: Attack Pattern Beta
  - kind: traySkill
    name: Auxiliary Power to the Emergency Battery
  - kind: traySkill
    name: Photonic Officer
  - kind: item
    name: Console - Advanced Tactical - Vulnerability Locator
  - kind: item
    name: Console - Advanced Tactical - Vulnerability Exploiter
  - kind: item
    name: Console - Tactical - Lorca's Custom Fire Controls
  - kind: item
    name: Console - Universal - Assimilated Module
  - kind: item
    name: Ba'ul Antiproton Beam Array
  - kind: item
    name: Terran Task Force Phaser Beam Array Mk XII
  - kind: item
    name: Terran Task Force Disruptor Beam Array Mk XII
  - kind: item
    name: Tzenkethi Protomatter Capacitor
  - kind: item
    name: Red Matter Capacitor
  - kind: item
    name: Console - Universal - Enhanced Dynamic Tactical System
  - kind: trait
    name: Precision
  - kind: trait
    name: Advanced Targeting Systems
  - kind: trait
    name: Chrono-Capacitor Array
  - kind: starshipTrait
    name: Emergency Weapon Cycle
  - kind: starshipTrait
    name: Entwined Tactical Matrices
  - kind: starshipTrait
    name: Withering Barrage
  - kind: starshipTrait
    name: Super Charged Weapons
  - kind: ship
    name: Arbiter Battlecruiser
  - kind: ship
    name: Gagarin Miracle Worker Battlecruiser
---

# Directed energy weapons

Status: draft. Summaries are in AEGIS wording. Short source tags match the Sources section. Unresolved claims stay marked **verify**.

Read `damage-mechanics` before comparing two energy pieces, and `survivability` before seating a tray. The site owner's default is a balance of survivability, damage, and cooldown reduction. Others may disagree. Higher-end players often skew toward damage plus cooldown reduction. Never ignore cooldown reduction.

A DEWSci hybrid is a different plan. Read `dew-sci` when the goal mixes energy weapons with exotic science. A pure exotic or radiation science ship is `radiation`.

## What this build is

An energy build deals most of its damage with beams, cannons, or a specialization firing mode. STOBetter treats energy as the most common build type and as strong when fights are short or enemies are spread out, because the weapons do not wait on torpedo travel. The ceiling is often lower than a tuned torpedo or exotic boat in long Elite fights. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [academy-energy, updated 2026-10-06](https://www.stoacademy.com/guides/anatomy-of-a-meta-energy-build); [build-types, 2025-06-09](https://www.stobetter.com/new-f2p/ship-build-types))

Pick one weapon family and one firing mode. Beams or cannons, not both, until the player knows why a mix is there. At most one torpedo, and do not spend consoles or traits on that torpedo. ([new-f2p, accessed 2027-01-01](https://www.stobetter.com/new-f2p); [energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))

Firing modes, from wiki rank tables read through search-indexed pages on 2027-01-01:

- `Beams: Fire at Will`: Tactical, Rank I Ensign, Rank III Lt. Commander. Area beam mode. ([faw](https://stowiki.net/wiki/Beams:_Fire_at_Will_(ability)))
- `Beams: Overload`: Tactical, Rank I Ensign, Rank III Lt. Commander. Single-target beam mode. ([bo](https://stowiki.net/wiki/Beams:_Overload_(ability)))
- `Cannons: Scatter Volley`: Tactical, Rank I Lieutenant, Rank III Commander. Area cannon mode. STOBetter rates Scatter Volley above Rapid Fire for general play. ([csv](https://stowiki.net/wiki/Cannons:_Scatter_Volley_(ability)); [new-f2p, accessed 2027-01-01](https://www.stobetter.com/new-f2p))
- `Cannons: Rapid Fire`: Tactical, Rank I Lieutenant, Rank III Commander. Single-target cannon mode. ([crf](https://stowiki.net/wiki/Cannons:_Rapid_Fire_(ability)))
- `Energy Weapons: Surgical Strikes`: Intelligence, Rank I Lt. Commander, Rank III Commander. Beams and cannons. Needs a Commander Intel seat for Rank III. ([ss](https://stowiki.net/wiki/Energy_Weapons:_Surgical_Strikes_(ability)); [academy-seating, updated 2026-12-15](https://www.stoacademy.com/guides/specialization-seating-explained))
- `Energy Weapons: Exceed Rated Limits`: Miracle Worker, Rank I Lt. Commander, Rank III Commander. Haste, with hull and power drain while active. Needs a Commander Miracle Worker seat for Rank III. ([erl](https://stowiki.net/wiki/Energy_Weapons:_Exceed_Rated_Limits_(ability)))
- `Energy Weapons: Reroute Reserves to Weapons`: Pilot, Rank I Lt. Commander, Rank III Commander. Haste that drains engine power. Needs a Commander Pilot seat for Rank III. ([rrtw](https://stowiki.net/wiki/Energy_Weapons:_Reroute_Reserves_to_Weapons_(ability)))

These modes share a 15 second category cooldown with each other. Slot one main mode. STOBetter says specialization modes are highly suboptimal below Rank III. ([faw](https://stowiki.net/wiki/Beams:_Fire_at_Will_(ability)); [build-types, 2025-06-09](https://www.stobetter.com/new-f2p/ship-build-types))

The owner asked about Entwined firing-mode builds. `Entwined Tactical Matrices` turns Fire at Will or Scatter Volley into a later torpedo spread, and a spread back into those modes at Rank I. That is a trait loop, not a second main firing mode. ([academy-traits, 2026-10-06](https://www.stoacademy.com/guides/must-have-starship-traits); [energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))

## Energy type

The six common energy types are Phaser, Disruptor, Polaron, Antiproton, Plasma, and Tetryon. STOBetter and STO Academy both say all six can clear Advanced and Elite. Stick to one type so type-specific consoles and sets help the whole loadout. Consoles that boost every energy type tend to be expensive. Twinkling Lights makes mixed types more viable for players who know the trade. New players should still pick one type. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [academy-energy, updated 2026-10-06](https://www.stoacademy.com/guides/anatomy-of-a-meta-energy-build); [new-f2p, accessed 2027-01-01](https://www.stobetter.com/new-f2p))

Phaser, Disruptor, and Polaron usually have more easy mission and reputation pieces. Tetryon is harder to fill outside Dual Beam Banks. Antiproton and Plasma are described as thinner for a new free-to-play player. Flavor still matters less than seating, power, and piloting. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))

Beam arrays have a 250 degree arc. In-game tooltip check, Jan 1 2027, on a Ba'ul Antiproton Beam Array tray tooltip. STO Academy's 250 degree figure matches that tooltip. Dual beam banks are 90 degrees and fore-only. Dual cannons are 45 degrees and need a hull that can slot them. Omni beams and turrets are 360 degrees. Beam-array ships broadside. Cannon and dual-bank ships fly nose-on. ([academy-pilot, 2026-10-16](https://www.stoacademy.com/guides/positioning-and-piloting-for-damage); in-game tooltip check, Jan 1 2027)

## Weapon power, drain, and damage categories

Set weapons power to 100 on an energy build. STOBetter calls that non-negotiable for new players. A common PC split is weapons 100, shields 15, engines 15, auxiliary 70. Console presets often use 100 / 50 / 25 / 25. ([new-f2p, accessed 2027-01-01](https://www.stobetter.com/new-f2p); [energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [academy-power, updated 2026-10-06](https://www.stoacademy.com/guides/power-levels-and-subsystem-management))

Weapon power scales energy weapons only, not torpedoes. STO Academy writes the multiplier as `(power + 100) / 200`: 100% at 100 power and 112.5% at the usual 125 cap. Firing temporarily spends weapon power, then refunds it. Power above the cap can refill that spend. The older r/stobuilds power notes are Season 13 era and dated; prefer the October 2025 mechanics notes and the 2026 Academy page when they disagree. ([academy-power, updated 2026-10-06](https://www.stoacademy.com/guides/power-levels-and-subsystem-management); [damage-mechanics](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt); [powerdrain, 2016](https://www.reddit.com/r/stobuilds/wiki/math/powerdrain))

`Emergency Power to Weapons` raises weapon power. Its base cooldown is 45 seconds and its minimum is 30 seconds. `Emergency Weapon Cycle` adds energy haste and a weapon-power-cost cut after that ability. ([academy-cdr, updated 2026-10-06](https://www.stoacademy.com/guides/cooldown-reduction-mechanics); [academy-traits, 2026-10-06](https://www.stoacademy.com/guides/must-have-starship-traits))

Read `damage-mechanics` for Cat1 versus Cat2. Type damage, energy damage, and weapon damage are usually Cat1. `+Bonus Damage` and the expected critical contribution sit in Cat2. A smaller bonus to a less crowded category can beat a larger bonus to a crowded one. Do not use the Season 11.5-13 r/stobuilds category wiki as the current calculator. ([cats, notes through 2020](https://www.reddit.com/r/stobuilds/wiki/math/damage_categories/); [mech, October 2025](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt))

## Crit chance and severity

Base critical chance is 2.5%. Base critical severity is +50%. STO Academy lists Weapon Specialization, Precision, and Lorca's Custom Fire Controls as early chance sources. Weapon `[CrtH]` raises chance and `[CrtD]` raises severity. Compare chance against severity with the current stats, not a fixed rule. The Academy `1 + CrtC × CrtD` model is a rough check only. ([academy-dps, updated 2026-09-28](https://www.stoacademy.com/guides/build-planner-dps); [academy-energy, updated 2026-10-06](https://www.stoacademy.com/guides/anatomy-of-a-meta-energy-build); `damage-mechanics`)

STOBetter prefers critical chance over severity in the tactical skill unlock when choosing between those two. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))

For weapon mods, use the `damage-mechanics` rule. Compare current CrtH, CrtD, and Cat2. `[Dmg]` often wins when crit chance is low, or when severity and Cat2 are already high. `[CrtD]` can win when crit chance is high and severity is still modest. Do not pick by career. In-game tooltip check, Jan 1 2027: each `[CrtD]` is +20% critical severity, a `[CrtD]x2` weapon shows +40%, and `[CrtH]` shows +2% critical chance. `[Dmg]` has no separate tooltip line because it is baked into base damage. Two otherwise identical Disruptor Beam Array Mk XII Very Rare weapons measured `[Dmg]` at +2.39% base damage: 1,270 versus 1,240.3. It likely scales with mark, so Mk XV may be closer to the quoted ~3%. ([league-dmg, 2019-05-01](https://www.sto-league.com/comparing-dmg-and-crtd/); `damage-mechanics`; in-game tooltip check, Jan 1 2027)

## Consoles, traits, and duty officers

Tactical slots are the main damage slots. At a high level:

- Fleet Spire `Console - Advanced Tactical - Vulnerability Locator` adds type damage and critical chance. `Console - Advanced Tactical - Vulnerability Exploiter` trades some of that for critical severity. Match the energy type. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [academy-energy, updated 2026-10-06](https://www.stoacademy.com/guides/anatomy-of-a-meta-energy-build))
- Save a tactical slot for `Console - Tactical - Lorca's Custom Fire Controls` when the player can get the Discovery set piece. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))
- Advanced engineering Isomagnetic consoles are stronger one-for-one than Locators, and harder to get. Do not mix the two families as the main plan. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))
- Leave room for a survival console. A dead ship deals no damage. ([academy-energy, updated 2026-10-06](https://www.stoacademy.com/guides/anatomy-of-a-meta-energy-build))

`Console - Universal - Assimilated Module` is a common Omega piece. Type-specific mission consoles belong only on a matching type.

The October 2026 Kings & Queens review says a directed-energy boat that already uses a red matter capacitor will want the `Tzenkethi Protomatter Capacitor`. That is one reviewer's pairing, not a required console. **verify:** open question 4. ([blog-kings, 2026-10-18](https://www.stoacademy.com/blog/kings_queens_review))

Reputation traits STOBetter lists for energy: Precision and Advanced Targeting Systems always; Chrono-Capacitor Array when cooldowns need help. Starship traits that change the plan include `Emergency Weapon Cycle`, `Entwined Tactical Matrices`, `Withering Barrage` for Scatter Volley, and `Super Charged Weapons`. Obtain is often a ship mastery: **check in-game** or read `get_item` / catalog `obtained`. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [academy-traits, 2026-10-06](https://www.stoacademy.com/guides/must-have-starship-traits))

Duty officers: Energy Weapons Officers for energy crit or firing-mode recharge; Technicians with Aux2Bat; Conn Officers for Attack Pattern recharge. Saved builds do not store duty officers. ([academy-doffs, 2026-10-19](https://www.stoacademy.com/guides/maximizing-your-duty-officer-roster); [energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))

High-end 2026 energy builds can lean on active universal consoles plus `Unconventional Systems`. That plan is more expensive and harder to fly. Passive Locator or Isomag setups remain Elite-capable. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))

## Bridge officers and cooldown reduction

Core energy tray, when the seats exist:

- One firing mode at the highest rank the seat allows.
- `Emergency Power to Weapons` at the highest rank that fits.
- `Attack Pattern Beta` at the highest remaining rank.
- `Tactical Team` at Rank I if a tactical slot remains, mainly for shield distribution.
- At least two heal or resist tools from `survivability`.

Cooldown reduction on energy builds can use Aux2Bat plus Technicians, unlike a high-Aux exotic build. Two copies of `Auxiliary Power to the Emergency Battery` with three Technicians is STOBetter's complete cheap scheme when two Lieutenant-or-better Engineering seats exist. Aux2Bat dumps Auxiliary Power. That is acceptable on a pure energy boat and a poor default on exotic or DEWSci. Photonic Officer is the other common scheme and wants a Science seat. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [academy-cdr, updated 2026-10-06](https://www.stoacademy.com/guides/cooldown-reduction-mechanics); `survivability`)

Specialization seats, only when `get_ship` shows them: Miracle Worker for Narrow Sensor Bands or Exceed Rated Limits; Intel for Override Subsystem Safeties or Surgical Strikes; Pilot for Reroute Reserves to Weapons; Temporal for Recursive Shearing on single-target modes. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [academy-seating, updated 2026-12-15](https://www.stoacademy.com/guides/specialization-seating-explained))

## Ship roles

Use ships for what they are good at. Cannon builds need dual cannons. Beam arrays suit cruisers with aft slots. Escorts and raiders favor forward weapons and tactical seating. Battlecruisers can often mount dual cannons and keep more hull than an escort. Cruisers favor beam arrays and tanking tools. Check `get_ship` for weapon slots, cannon legality, seating, and console counts. ([new-f2p, accessed 2027-01-01](https://www.stobetter.com/new-f2p); [academy-ships, updated 2026-12-13](https://www.stoacademy.com/guides/choosing-an-endgame-ship); [handbook-7, accessed 2027-01-01](https://www.stobetter.com/cadet-handbook/Intermediate-Shipbuilding))

STOBetter ship ranking for energy: more weapons first, then primary seating, then specialization seating, then tactical consoles. Dual-cannon and dual-bank boats care more about fore slots. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics))

STO Academy's late-2026 ship posts judge hulls by stats, not by a full build. They are newer than the STOBetter energy page, and they only cover ships sold by the Ship Acquisitions NPC unless noted. Raiders: Terran Eagle for Zen, with a Commander Tactical/Pilot seat and an enhanced battle cloak that can fire torpedoes while cloaked; Fleet M'Chla for fleet. Escorts: Legendary Jem'Hadar Vanguard Pilot Attack Ship, with Fleet Defiant Pilot Escort as the fleet pick. Cruisers: Tactical Miracle Worker Cruiser, with Fleet Justiciar as the fleet pick. The free Tarellian Miracle Worker Heavy Cruiser trails those cruisers on shield modifier and tactical consoles; its radiation toolkit is a science or radiation plan, not a default energy boat. Lifetime Command Destroyers can mount dual cannons and swap Lotus energy types, and their console trades Auxiliary power in Regenerative mode for weapon power in Tactical mode. Those hulls are a Lifetime perk, not a starter recommendation. Ship Picking 101 still quotes older level-60 escort hull ranges and says to check in game. ([blog-raiders, 2026-12-27](https://www.stoacademy.com/blog/best_endgame_raiders); [blog-escorts, 2026-12-07](https://www.stoacademy.com/blog/best_ships_escorts); [blog-cruisers, 2026-11-21](https://www.stoacademy.com/blog/best_ships_cruisers); [blog-tarellian, 2026-12-19](https://www.stoacademy.com/blog/tarellian_heavy_cruiser_is_the_free_ship_any_good); [blog-destroyers, 2026-11-23](https://www.stoacademy.com/blog/four_free_command_destroyers_for_lifers_a_good_gift_with_a_catch); [blog-pick, 2026-11-07](https://www.stoacademy.com/blog/ship_picking_101_how_to_choose_your_next_ride))

## Gear tiers

Tiers are substitutes, not a different build. Keep one energy type, one firing mode, weapons power 100, and a cooldown plan. STOBetter's new and free-to-play pages are the main source for this section. Mk XII Rare or better can handle Advanced when flown well. Elite usually wants Mk XV. Epic and re-engineering are optimization, not a requirement. ([energy-basics, March 2026](https://www.stobetter.com/new-f2p/energy-basics); [new-f2p, accessed 2027-01-01](https://www.stobetter.com/new-f2p))

### New / free-to-play

Use an owned T5 or early T6 hull. Starter baselines: T5 Sovereign Phaser Beam Overload, T5 Vor'cha Disruptor, and M'Chla Scatter Volley. Fill weapons with mission, reputation, fleet, or cheap exchange pieces of one type. Seat the core tray and two survival tools. Locators wait until a fleet Spire unlock. Do not buy promo gear.

### Mid

Fleet hull or first C-store ship. Add reputation weapons such as Terran Task Force beams or cannons when owned. Add matching Locators if the fleet store is open. Economy baselines include Gagarin Beam Overload, Fleet Arbiter Fire at Will, Earhart Scatter Volley, and Cyclone Surgical Strikes.

### Endgame

Mk XV on a T6 hull the share owns. Add Emergency Weapon Cycle if the Arbiter-line trait is unlocked. Finish reputation sets the player can actually fly. Premium baselines include Legendary Inquiry Fire at Will and Hydra Surgical Strikes.

### Whale (optional)

Promo, lockbox, and Legendary bundle pieces stay optional. Signature baselines include Legendary Excelsior Fire at Will and Inquiry Scatter Volley. Do not put those pieces on the shopping list unless the player asks.

## Shopping list

Owned items stay in the main build. Unowned non-ship upgrades go on the shopping list, ranked by impact, with obtain from `get_item` or `search_catalog`. If obtain is `check in-game`, write check in-game. Ship-granted consoles stay off the list.

Typical non-ship candidates, only when unowned and `shipGranted: false`:

1. Matching Vulnerability Locators, once a fleet Spire is available. Role: tactical console. Tier: Mid and up.
2. `Console - Tactical - Lorca's Custom Fire Controls`. Role: tactical console. Tier: Mid and up.
3. Reputation weapons of the chosen type, such as Terran Task Force pieces. Role: weapon. Tier: Mid and up.
4. `Console - Universal - Assimilated Module`. Role: universal console. Tier: Mid and up.

Promo or very-hard-to-obtain pieces stay optional.

## Reference builds

STOBetter intro builds are the newer baselines. Older r/stobuilds posts from Seasons 11.5-13 are historical. `get_build_guide` returns the matching catalog rows: 13 energy-beam, 18 energy-cannon, and 14 energy-mode builds. Adapt the baseline to the collection. Do not copy a loadout. ([intro-builds, accessed 2027-01-01](https://www.stobetter.com/intro-builds/))

- New: [BO - T5 Sovereign](https://www.stobetter.com/intro-builds/eph289/bo-t5-sovereign), [BO - T5 Vor'cha Retrofit](https://www.stobetter.com/intro-builds/jay/bo-t5-vorcha-retrofit), [CSV - M'Chla](https://www.stobetter.com/intro-builds/eph289/csv-mchla).
- Mid: [BO - Gagarin](https://www.stobetter.com/intro-builds/eph289/bo-gagarin), [CSV - Earhart](https://www.stobetter.com/intro-builds/eph289/csv-earhart), [SS - Fleet Cyclone](https://www.stobetter.com/intro-builds/jay/ss-fleet-cyclone).
- Endgame: [FAW - Legendary Inquiry](https://www.stobetter.com/intro-builds/eph289/Inquiry), [SS - Hydra](https://www.stobetter.com/intro-builds/jay/ss-hydra) is signature; use a premium cannon or beam page when the budget is endgame rather than whale.
- Whale: [CSV - Inquiry](https://www.stobetter.com/intro-builds/jay/csv-inquiry), [FAW - Legendary Excelsior](https://www.stobetter.com/intro-builds/tilor/faw-legendary-excelsior).

## Tools

Point players at these when a number or seating check would help. Summarize; do not paste a calculator.

- STOBetter [Tools](https://www.stobetter.com/tools): TRINITY DPS calculator, cooldown calculator, survivability calculator, ALICIA console recommender, build cost calculator. The index lists the tools; the linked sheets were not opened for this draft.
- STOBetter [Torp Finder](https://www.stobetter.com/guides/torp-finder) for the optional one-torpedo pick.
- STO Academy [Build Planner](https://www.stoacademy.com/) and [Combat Log Reader](https://www.stoacademy.com/combat-log). Use them to check seating and to compare two recorded fights. The Academy `/tools` path returned 404.
- AEGIS `get_ship`, `search_catalog`, and `check_build`.

## search_catalog hints

1. `{ "kind": "ship", "text": "Escort" }` or the hull class the goal names
2. `{ "kind": "item", "text": "Beam Array", "ownedOnly": true }` or cannon / dual beam bank
3. `{ "kind": "item", "text": "Vulnerability Locator", "ownedOnly": true }`
4. `{ "kind": "starshipTrait", "text": "Emergency Weapon Cycle", "ownedOnly": true }`
5. Repeat item searches with `ownedOnly` false for the shopping list

## Open questions

1. Beam array arc is 250 degrees in the Jan 1 2027 tray tooltip.
2. Whether current Vulnerability Locator catalog rows still match the Spire tooltip the player sees.
3. Live stowiki pages were not opened one by one. Rank lines above come from search-indexed wiki pages on 2027-01-01.
4. Whether the Tzenkethi Protomatter Capacitor still pairs with a red matter capacitor on a current energy boat.
5. Current Enhanced Dynamic Tactical System power deltas in Tactical mode versus Regenerative mode.
6. `[Dmg]` measured +2.39% at Mk XII Very Rare. Whether Mk XV is closer to the quoted ~3% is still open.

## Sources

Accessed 2027-01-01 unless a date is given.

- [new-f2p](https://www.stobetter.com/new-f2p) — undated index; used for new and free-to-play rules
- [energy-basics](https://www.stobetter.com/new-f2p/energy-basics) — March 2026
- [build-types](https://www.stobetter.com/new-f2p/ship-build-types) — 2025-06-09
- [handbook](https://www.stobetter.com/cadet-handbook) — accessed 2027-01-01
- [handbook-7](https://www.stobetter.com/cadet-handbook/Intermediate-Shipbuilding) — accessed 2027-01-01
- [tools](https://www.stobetter.com/tools) — accessed 2027-01-01; sheet links not opened
- [intro-builds](https://www.stobetter.com/intro-builds/) — accessed 2027-01-01
- [academy-energy](https://www.stoacademy.com/guides/anatomy-of-a-meta-energy-build) — published 2026-09-29, updated 2026-10-06
- [academy-cdr](https://www.stoacademy.com/guides/cooldown-reduction-mechanics) — published 2026-09-30, updated 2026-10-06
- [academy-power](https://www.stoacademy.com/guides/power-levels-and-subsystem-management) — published 2026-10-03, updated 2026-10-06
- [academy-doffs](https://www.stoacademy.com/guides/maximizing-your-duty-officer-roster) — 2026-10-19
- [academy-seating](https://www.stoacademy.com/guides/specialization-seating-explained) — published 2026-10-05, updated 2026-12-15
- [academy-ships](https://www.stoacademy.com/guides/choosing-an-endgame-ship) — published 2026-09-08, updated 2026-12-13
- [academy-pilot](https://www.stoacademy.com/guides/positioning-and-piloting-for-damage) — 2026-10-16
- [academy-traits](https://www.stoacademy.com/guides/must-have-starship-traits) — 2026-10-06
- [academy-boff](https://www.stoacademy.com/guides/bridge-officer-synergies) — published 2026-10-04, updated 2026-10-06
- [academy-dps](https://www.stoacademy.com/guides/build-planner-dps) — published 2026-09-08, updated 2026-09-28
- [blog-raiders](https://www.stoacademy.com/blog/best_endgame_raiders) — 2026-12-27
- [blog-escorts](https://www.stoacademy.com/blog/best_ships_escorts) — 2026-12-07
- [blog-cruisers](https://www.stoacademy.com/blog/best_ships_cruisers) — 2026-11-21
- [blog-tarellian](https://www.stoacademy.com/blog/tarellian_heavy_cruiser_is_the_free_ship_any_good) — 2026-12-19; hull at level 65 was not listed
- [blog-destroyers](https://www.stoacademy.com/blog/four_free_command_destroyers_for_lifers_a_good_gift_with_a_catch) — 2026-11-23
- [blog-pick](https://www.stoacademy.com/blog/ship_picking_101_how_to_choose_your_next_ride) — 2026-11-07; older hull ranges, check in game
- [blog-kings](https://www.stoacademy.com/blog/kings_queens_review) — 2026-10-18; episode review with one energy-console note
- [league-dmg](https://www.sto-league.com/comparing-dmg-and-crtd/) — 2019-05-01
- [qapla](https://sto.qapla.org/dmg_formula/) — accessed 2027-01-01
- [academy-blog](https://www.stoacademy.com/blog) — accessed 2027-01-01; no patch-note post on energy mechanics
- [faw](https://stowiki.net/wiki/Beams:_Fire_at_Will_(ability)), [bo](https://stowiki.net/wiki/Beams:_Overload_(ability)), [csv](https://stowiki.net/wiki/Cannons:_Scatter_Volley_(ability)), [crf](https://stowiki.net/wiki/Cannons:_Rapid_Fire_(ability)), [ss](https://stowiki.net/wiki/Energy_Weapons:_Surgical_Strikes_(ability)), [erl](https://stowiki.net/wiki/Energy_Weapons:_Exceed_Rated_Limits_(ability)), [rrtw](https://stowiki.net/wiki/Energy_Weapons:_Reroute_Reserves_to_Weapons_(ability)) — search-indexed wiki pages, 2027-01-01
- [cats](https://www.reddit.com/r/stobuilds/wiki/math/damage_categories/) — notes through 2020; dated
- [powerdrain](https://www.reddit.com/r/stobuilds/wiki/math/powerdrain) — 2016 Season 13 notes; dated except the Season 13 formula change
- [mech](https://docs.google.com/presentation/d/1r_ycW1TDQPdRaU8Uh7bo5eUT1D1N9KbxgfFqHSFoVwI/export/txt) — October 2025
- AEGIS Extractor JSON, local commit dated 2026-11-22
- In-game tooltip check, Jan 1 2027: Ba'ul Antiproton Beam Array arc, `[CrtD]` severity, `[CrtH]` chance, and `[Dmg]` measured from two Mk XII Very Rare Disruptor Beam Arrays
