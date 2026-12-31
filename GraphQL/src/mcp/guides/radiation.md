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
    name: Console - Universal - Polaron Particle Inverter
  - kind: item
    name: Console - Universal - Dampening Wave Emitter
  - kind: item
    name: Console - Universal - Theta Radiation Vents
  - kind: item
    name: Console - Science - Particle Generator
  - kind: item
    name: Console - Science - Exotic Particle Focuser
  - kind: item
    name: Console - Science - Exotic Particle Field Exciter
  - kind: item
    name: Console - Advanced Science - Exotic Particle Amplifier
  - kind: item
    name: Console - Science - Flow Capacitor
  - kind: item
    name: Console - Tactical - Fek'ihri Torment Engine Mk XII
  - kind: item
    name: Deteriorating Secondary Deflector
  - kind: item
    name: Inhibiting Secondary Deflector
  - kind: item
    name: Neutronic Torpedo Launcher Mk XII
  - kind: item
    name: Thoron Infused Quantum Torpedo Launcher
  - kind: traySkill
    name: Gravity Well
  - kind: traySkill
    name: Tyken's Rift
  - kind: traySkill
    name: Charged Particle Burst
  - kind: traySkill
    name: Destabilizing Resonance Beam
  - kind: traySkill
    name: Tachyon Beam
  - kind: traySkill
    name: Aceton Beam
  - kind: traySkill
    name: Hyperonic Radiation
  - kind: traySkill
    name: Kemocite-Laced Weaponry
  - kind: starshipTrait
    name: Temporal Anchor
  - kind: starshipTrait
    name: Theta Radiation Infused Evasive Maneuvers
  - kind: starshipTrait
    name: Improved Weaponized Emitters
  - kind: starshipTrait
    name: Kemocite Overload
  - kind: starshipTrait
    name: Leaking Radiation Signature
  - kind: starshipTrait
    name: S.I.F. Burst
  - kind: starshipTrait
    name: Five Magicks
  - kind: starshipTrait
    name: Virulence Mastery
  - kind: trait
    name: Radiant Detonation Matrix
---

# Radiation damage

Status: draft. Claims below come from AEGIS catalog text unless marked **verify**.

## What this build is

A radiation build tries to deal Radiation damage, usually through science and exotic sources rather than a weapon energy type such as Phaser or Disruptor.

Catalog text that actually says Radiation includes:

- Universal consoles whose click or passive deals Radiation damage, or whose passive says `+% Radiation Damage`. Examples: `Console - Universal - Genesis Seed` (`+28.5% Radiation Damage`), `Console - Universal - Reactive Radiometric Shielding` (`+25% Radiation Damage`), `Console - Universal - Radiation Bombardment Matrix` (cone AoE Radiation damage), `Console - Universal - Destabilized Dimensional Rip` (`+12.8% Radiation Damage`).
- Secondary deflectors `Deteriorating Secondary Deflector` and `Inhibiting Secondary Deflector`, whose catalog text says they deal Radiation damage to affected targets.
- Torpedoes that add Radiation on top of kinetic damage: `Neutronic Torpedo Launcher Mk XII` (Radiation damage near the impact) and `Thoron Infused Quantum Torpedo Launcher` (chance to apply Unstable Thoron Radiation).
- Bridge officer ability `Hyperonic Radiation` (`AoE Radiation DoT`) and `Aceton Beam` (`Radiation DoT`).
- Starship traits whose short text mentions Radiation, including `Temporal Anchor` (`Gravity Well deals bonus Radiation Dmg`).

`Gravity Well` catalog text says kinetic damage, not Radiation. It is still a common science control power, and `Temporal Anchor` is what adds Radiation to it.

There is no catalog weapon whose type is "Radiation Beam Array". Energy weapons stay their own damage type unless a specific proc says Radiation. **verify:** whether any owned beam or cannon in the current catalog deals Radiation as its primary damage.

Science consoles in this catalog generally do not say Radiation. They still matter when they raise Exotic Particle Generator or Exotic Damage, because many radiation sources are exotic science powers or console clicks. **verify:** which radiation console clicks scale with Exotic Particle Generator in the current game, not only in older notes.

## Ships and seating

Prefer a hull whose `get_ship` result shows:

- type containing Science, such as Science Vessel, Multi-Mission Science Vessel, Science Dreadnought, or Science Carrier
- `secondaryDeflector: true`, so a deteriorating or inhibiting secondary deflector can be seated
- several science console slots
- Lt. Commander or Commander Science seating, so higher ranks of science powers fit

Intel, Temporal Operative, Command, Miracle Worker, or Pilot seats can help if the owned hull has them. Do not assume every science vessel has those specializations. Read `seats` and `specializations` from `get_ship`.

Sensor Analysis is a ship ability on some science hulls. **verify:** whether the chosen hull's `abilities` text includes Sensor Analysis before recommending it.

A science carrier can still run this plan, but hangar pets are a separate choice and are not required for the radiation core.

## Stat priorities

From catalog wording, not from a DPS sim:

1. Exotic Particle Generator, because catalog science consoles say it improves Exotic Damage.
2. Radiation Damage percent, when a console passive says `+% Radiation Damage`.
3. Control Expertise, if the build leans on control powers such as Gravity Well. **verify:** current Control Expertise scaling.
4. Drain Expertise, if the build uses drain powers or `Console - Science - Flow Capacitor`. Drain is related, not the same as Radiation.
5. Critical chance and severity, as a general damage help. Do not invent crit values.

## Bridge officer abilities

Seat these only when `search_catalog` or a tray-skill lookup finds the exact catalog name, and only if the hull seating can use that rank. This catalog stores tray skills by name; rank availability is not fully checked by `check_build`.

Candidates whose catalog text supports the plan:

- `Hyperonic Radiation` — AoE Radiation DoT
- `Aceton Beam` — Radiation DoT
- `Gravity Well` — science control; Radiation only if a trait such as `Temporal Anchor` adds it
- `Tyken's Rift` — science rift power. **verify:** current damage type in game; catalog short text was not re-read for this draft
- `Charged Particle Burst` — catalog text says shield damage and cloak disable, not Radiation
- `Destabilizing Resonance Beam` — catalog text says AoE damage and debuff. **verify:** damage type
- `Tachyon Beam` — catalog text says drain shields
- `Kemocite-Laced Weaponry` — pairs with starship trait `Kemocite Overload` (`AoE Radiation Explosion from Beam Overload`)

## Gear candidates

Use exact catalog names. Prefer owned copies.

Consoles that catalog text ties to Radiation or exotic damage:

- `Console - Universal - Genesis Seed`
- `Console - Universal - Reactive Radiometric Shielding`
- `Console - Universal - Destabilized Dimensional Rip`
- `Console - Universal - Radiation Bombardment Matrix`
- `Console - Universal - Delphic Tear Generator` (`+20% Bonus Exotic Damage`)
- `Console - Universal - Entangled Quantum Bombardment` (catalog text includes Radiation Damage)
- `Console - Universal - Polaron Particle Inverter` (catalog text includes Radiation)
- `Console - Universal - Dampening Wave Emitter` (catalog text includes Radiation DoT)
- `Console - Universal - Theta Radiation Vents` (Theta Radiation Cloud; catalog text is mostly debuffs)
- `Console - Science - Particle Generator`
- `Console - Science - Exotic Particle Focuser`
- `Console - Science - Exotic Particle Field Exciter`
- `Console - Advanced Science - Exotic Particle Amplifier`
- `Console - Tactical - Fek'ihri Torment Engine Mk XII` (catalog text includes increased Radiation Damage)

Deflectors:

- `Deteriorating Secondary Deflector`
- `Inhibiting Secondary Deflector`

Weapons:

- `Neutronic Torpedo Launcher Mk XII`
- `Thoron Infused Quantum Torpedo Launcher`

Starship traits:

- `Temporal Anchor`
- `Theta Radiation Infused Evasive Maneuvers`
- `Improved Weaponized Emitters`
- `Kemocite Overload`
- `Leaking Radiation Signature`
- `S.I.F. Burst`
- `Five Magicks` — **verify:** which of the five magicks are Radiation
- `Virulence Mastery`

Personal or reputation trait:

- `Radiant Detonation Matrix` — catalog short text says chance to inflict AoE Damage and Remove Buffs. **verify:** that this AoE is Radiation

Sets: this catalog currently has only six set-bonus rows, none of them a dedicated radiation set. Do not invent set bonuses that are missing from `get_set_bonus`.

## What to avoid

- Do not treat every `search_catalog` hit for `damageType: Radiation` as a radiation piece. The filter is a text match. Read `get_item` stats.
- Do not fill science slots with cannons or beams just because they appeared in a Radiation text search.
- Do not seat cannons on a hull whose `get_ship` result has `weapons.cannons: false`.
- Do not recommend unowned gear unless the site user asked. If you mention an unowned upgrade, label it unowned.
- Do not invent missing set bonuses, modifiers, or unique consoles.

## search_catalog hints

Run these with `ownedOnly: true` and the share when building from a collection:

1. `{ "kind": "ship", "type": "Science Vessel" }` and also `Science` if the first page is thin.
2. `{ "kind": "item", "damageType": "Radiation", "ownedOnly": true }` then `get_item` on each hit.
3. `{ "kind": "item", "type": "universal console", "damageType": "Radiation", "ownedOnly": true }`
4. `{ "kind": "item", "type": "science console", "ownedOnly": true }` then keep Particle Generator / Exotic Particle pieces.
5. `{ "kind": "item", "type": "secondary deflector", "ownedOnly": true }`
6. `{ "kind": "item", "text": "Torpedo", "ownedOnly": true }` then keep launchers whose `get_item` text mentions Radiation.
7. `{ "kind": "starshipTrait", "damageType": "Radiation", "ownedOnly": true }`
8. `{ "kind": "trait", "text": "Radiant", "ownedOnly": true }`

After picking a hull, call `get_ship`, seat only owned fitting gear, and finish with `check_build`.
