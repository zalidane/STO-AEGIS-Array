<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useQuery } from "@vue/apollo-composable";
import { storeToRefs } from "pinia";
import {
  InfoboxesDocument,
  ShipsDocument,
  StarshipTraitsDocument,
  TraitsDocument,
  TraySkillsDocument,
} from "@/graphql/generated/graphql";
import { useCollectionStore } from "@/stores/collection";
import { asBoffPower, buildLoadoutCatalog } from "@/logic/loadout/catalogMap";
import {
  defaultMigratedBuildName,
  migrateBuild,
  type MigrateShip,
} from "@/logic/loadout/migrateBuild";
import { loadoutOwnershipKey } from "@/logic/loadout/setBonus";
import { filterShips } from "@/logic/shipsBinder";
import type { CollectionLoadout } from "@/logic/loadout/types";
import type { ShipsQuery } from "@/graphql/generated/graphql";

const props = defineProps<{
  open: boolean;
  loadout: CollectionLoadout | null;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
  saved: [payload: { shipId: number; loadoutId: string }];
}>();

const store = useCollectionStore();
const { state, characters } = storeToRefs(store);

const shipSearch = ref("");
const targetShipId = ref<number | null>(null);
const captainId = ref<string | null>(null);
const draftName = ref("");

const { result: shipsResult } = useQuery(ShipsDocument, {}, {
  enabled: computed(() => props.open),
});
const { result: itemsResult } = useQuery(InfoboxesDocument, {}, {
  enabled: computed(() => props.open),
});
const { result: traitsResult } = useQuery(StarshipTraitsDocument, {}, {
  enabled: computed(() => props.open),
});
const { result: personalResult } = useQuery(TraitsDocument, {}, {
  enabled: computed(() => props.open),
});
const { result: trayResult } = useQuery(TraySkillsDocument, {}, {
  enabled: computed(() => props.open),
});

const ships = computed(() => shipsResult.value?.ships ?? []);
const sourceShip = computed(() =>
  ships.value.find((ship) => ship.id === props.loadout?.shipId) ?? null,
);
const targetShip = computed(() =>
  ships.value.find((ship) => ship.id === targetShipId.value) ?? null,
);
const captain = computed(() =>
  characters.value.find((character) => character.id === captainId.value) ?? null,
);

const shipHits = computed(() =>
  filterShips(ships.value, {
    search: shipSearch.value,
    types: [],
    factions: [],
    tiers: [],
    costs: [],
  }).slice(0, 12),
);

const catalogItems = computed(() =>
  buildLoadoutCatalog({
    items: itemsResult.value?.infoboxes,
    starshipTraits: traitsResult.value?.starshipTraits,
    traits: personalResult.value?.traits,
    traySkills: trayResult.value?.traySkills,
  }),
);

const traySkills = computed(() =>
  catalogItems.value
    .filter((item) => item.catalogKind === "traySkill")
    .map((item) => asBoffPower(item)),
);

const preview = computed(() => {
  if (!props.loadout || !sourceShip.value || !targetShip.value) return null;
  return migrateBuild({
    source: props.loadout,
    sourceShip: asMigrateShip(sourceShip.value),
    targetShip: asMigrateShip(targetShip.value),
    items: catalogItems.value,
    traySkills: traySkills.value,
    captain: captain.value ?? undefined,
    ownedOtherwiseKeys: collectedKeys(),
    sourceGrantKeys: grantKeys(sourceShip.value),
    name: draftName.value,
  });
});

watch(
  () => [props.open, props.loadout?.id] as const,
  () => {
    if (!props.open || !props.loadout) return;
    captainId.value = props.loadout.characterId;
    targetShipId.value = null;
    shipSearch.value = "";
    draftName.value = defaultMigratedBuildName(props.loadout.name, "target ship");
  },
);

watch(targetShip, (ship) => {
  if (!props.loadout || !ship) return;
  draftName.value = defaultMigratedBuildName(props.loadout.name, ship.name);
});

function collectedKeys(): Set<string> {
  const keys = new Set<string>();
  const captainKey = captainId.value;
  if (!captainKey) return keys;
  for (const entry of state.value.entries) {
    if (entry.characterId !== captainKey) continue;
    if (entry.kind === "item" || entry.kind === "starshipTrait") {
      keys.add(loadoutOwnershipKey(entry.kind, entry.catalogId));
    }
  }
  return keys;
}

function grantKeys(ship: ShipsQuery["ships"][number]): Set<string> {
  const keys = new Set<string>();
  if (ship.uniconsoleId != null) {
    keys.add(loadoutOwnershipKey("item", ship.uniconsoleId));
  }
  if (ship.experimentalWeaponId != null) {
    keys.add(loadoutOwnershipKey("item", ship.experimentalWeaponId));
  }
  for (const trait of traitsResult.value?.starshipTraits ?? []) {
    if (trait.ships?.some((row) => row.id === ship.id)) {
      keys.add(loadoutOwnershipKey("starshipTrait", trait.id));
    }
  }
  return keys;
}

function asMigrateShip(ship: ShipsQuery["ships"][number]): MigrateShip {
  return {
    id: ship.id,
    name: ship.name,
    wikiName: ship.wikiName,
    faction: ship.faction,
    tier: ship.tier,
    type: ship.type,
    displayType: ship.displayType,
    displayClass: ship.displayClass,
    foreWeapons: ship.foreWeapons,
    aftWeapons: ship.aftWeapons,
    tacticalSlots: ship.tacticalSlots,
    engineeringSlots: ship.engineeringSlots,
    scienceSlots: ship.scienceSlots,
    devices: ship.devices,
    experimental: ship.experimental,
    secondaryDeflector: ship.secondaryDeflector,
    hangars: ship.hangars,
    boffs: ship.boffs,
    t5uConsole: ship.t5uConsole,
    uniconsoleId: ship.uniconsoleId,
    experimentalWeaponId: ship.experimentalWeaponId,
  };
}

function close() {
  emit("update:open", false);
}

function save() {
  if (!preview.value || !captainId.value || !targetShip.value) return;
  const created = store.addMigratedLoadout({
    characterId: captainId.value,
    shipId: preview.value.shipId,
    shipKey: preview.value.shipKey,
    name: preview.value.name,
    slots: preview.value.slots,
    boffSeatCareers: preview.value.boffSeatCareers,
  });
  if (!created) return;
  if (store.activeCharacterId !== captainId.value) {
    store.selectCharacter(captainId.value);
  }
  emit("saved", { shipId: created.shipId, loadoutId: created.id });
  close();
}
</script>

<template>
  <v-dialog
    :model-value="open"
    max-width="760"
    @update:model-value="emit('update:open', $event)"
  >
    <v-card v-if="loadout" data-testid="migrate-build-dialog">
      <v-card-title>Migrate build</v-card-title>
      <v-card-text>
        <p class="migrate-lede">
          Create a new saved build on another ship. The source build stays as it is.
        </p>
        <v-select
          v-model="captainId"
          :items="characters"
          item-title="name"
          item-value="id"
          label="Captain"
          density="compact"
          variant="outlined"
          hide-details
          class="migrate-field"
        />
        <v-text-field
          v-model="draftName"
          label="New build name"
          density="compact"
          variant="outlined"
          hide-details
          class="migrate-field"
        />
        <v-text-field
          v-model="shipSearch"
          label="Find a target ship"
          density="compact"
          variant="outlined"
          hide-details
          class="migrate-field"
          data-testid="migrate-ship-search"
        />
        <div class="migrate-ships" data-testid="migrate-ship-results">
          <button
            v-for="ship in shipHits"
            :key="ship.id"
            type="button"
            class="migrate-ship"
            :class="{ 'migrate-ship--active': ship.id === targetShipId }"
            @click="targetShipId = ship.id"
          >
            {{ ship.name }}
          </button>
        </div>

        <div v-if="preview" class="migrate-preview" data-testid="migrate-preview">
          <section>
            <h3>Moved</h3>
            <ul>
              <li v-for="(row, index) in preview.preview.moved" :key="`moved-${index}`">
                {{ row.section }}: {{ row.name }} — {{ row.detail }}
              </li>
            </ul>
            <p v-if="preview.preview.moved.length === 0">Nothing moved.</p>
          </section>
          <section>
            <h3>Moved with changes</h3>
            <ul>
              <li v-for="(row, index) in preview.preview.changed" :key="`changed-${index}`">
                {{ row.section }}: {{ row.name }} — {{ row.detail }}
              </li>
            </ul>
            <p v-if="preview.preview.changed.length === 0">Nothing changed rank or socket.</p>
          </section>
          <section>
            <h3>Flagged</h3>
            <ul>
              <li v-for="(row, index) in preview.preview.flagged" :key="`flagged-${index}`">
                {{ row.section }}: {{ row.name }} — {{ row.detail }}
              </li>
            </ul>
            <p v-if="preview.preview.flagged.length === 0">Nothing flagged.</p>
          </section>
          <section>
            <h3>Didn't fit</h3>
            <ul>
              <li v-for="(row, index) in preview.preview.didntFit" :key="`fit-${index}`">
                {{ row.section }}: {{ row.name }} — {{ row.detail }}
              </li>
            </ul>
            <p v-if="preview.preview.didntFit.length === 0">Everything that could move did.</p>
          </section>
        </div>
      </v-card-text>
      <v-card-actions>
        <v-btn variant="text" data-testid="migrate-cancel" @click="close">Cancel</v-btn>
        <v-spacer />
        <v-btn
          color="primary"
          :disabled="!preview"
          data-testid="migrate-save"
          @click="save"
        >
          Save
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<style scoped>
.migrate-lede {
  margin-bottom: 0.75rem;
}

.migrate-field {
  margin-bottom: 0.75rem;
}

.migrate-ships {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
  margin-bottom: 1rem;
}

.migrate-ship {
  border: 1px solid rgba(125, 211, 252, 0.35);
  background: #102033;
  color: inherit;
  border-radius: 999px;
  padding: 0.25rem 0.7rem;
}

.migrate-ship--active {
  border-color: #7dd3fc;
  background: #17324d;
}

.migrate-preview {
  display: grid;
  gap: 0.75rem;
}

.migrate-preview h3 {
  margin: 0 0 0.25rem;
  font-size: 0.95rem;
}

.migrate-preview ul {
  margin: 0;
  padding-left: 1.1rem;
}
</style>
