export const SURVIVAL_ABILITIES = [
  "Hazard Emitters",
  "Science Team",
  "Engineering Team",
  "Tactical Team",
  "Emergency Power to Shields",
  "Reverse Shield Polarity",
  "Transfer Shield Strength",
  "Auxiliary Power to the Structural Integrity Field",
  "Polarize Hull",
] as const;

const SURVIVAL_SET = new Set(SURVIVAL_ABILITIES.map((name) => name.toLowerCase()));

export function survivalWarnings(
  abilityNames: readonly string[],
  abilitiesKnown: boolean,
): string[] {
  if (!abilitiesKnown) return ["survivability-unchecked"];
  const seated = uniqueSurvivalAbilities(abilityNames);
  if (seated.length === 0) return ["no-self-heals"];
  if (seated.length < 2) return ["thin-survival-kit"];
  return [];
}

export function uniqueSurvivalAbilities(abilityNames: readonly string[]): string[] {
  const found = new Set<string>();
  for (const name of abilityNames) {
    const key = name.trim().toLowerCase();
    if (SURVIVAL_SET.has(key)) found.add(key);
  }
  return [...found];
}
