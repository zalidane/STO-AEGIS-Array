import { createRouter, createWebHistory } from "vue-router";

import Home from "@/views/Home.vue";
import Search from "@/views/Search.vue";
import Collection from "@/views/Collection.vue";
import SharedCollection from "@/views/SharedCollection.vue";
import Builds from "@/views/Builds.vue";
import SharedBuild from "@/views/SharedBuild.vue";
import Ships from "@/views/Ships.vue";
import AdvancedShipSearch from "@/views/AdvancedShipSearch.vue";
import ShipDetails from "@/views/ShipDetails.vue";
import LoadoutBuilder from "@/views/LoadoutBuilder.vue";
import ShipCompare from "@/views/ShipCompare.vue";
import Traits from "@/views/Traits.vue";
import TraitDetails from "@/views/TraitDetails.vue";
import StarshipTraits from "@/views/StarshipTraits.vue";
import StarshipTraitDetails from "@/views/StarshipTraitDetails.vue";
import TraySkills from "@/views/TraySkills.vue";
import TraySkillDetails from "@/views/TraySkillDetails.vue";
import Masteries from "@/views/Masteries.vue";
import MasteryDetails from "@/views/MasteryDetails.vue";
import Reputations from "@/views/Reputations.vue";
import ReputationDetails from "@/views/ReputationDetails.vue";
import Modifiers from "@/views/Modifiers.vue";
import ModifierDetails from "@/views/ModifierDetails.vue";
import Items from "@/views/Items.vue";
import ShipTypes from "@/views/ShipTypes.vue";
import ShipTypeDetails from "@/views/ShipTypeDetails.vue";
import Attributions from "@/views/Attributions.vue";
import About from "@/views/About.vue";
import Docs from "@/views/Docs.vue";
import McpDocs from "@/views/McpDocs.vue";
import BuildGuides from "@/views/BuildGuides.vue";
import Privacy from "@/views/Privacy.vue";
import Terms from "@/views/Terms.vue";
import PackSimulator from "@/views/PackSimulator.vue";
import News from "@/views/News.vue";
import HttpError from "@/views/HttpError.vue";
import { REPUTATION_BROWSER_TITLE } from "@/logic/reputationCatalog";

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) return { el: to.hash, top: 80 };
    return { top: 0 };
  },
  routes: [
    { path: "/", component: Home },
    {
      path: "/collection",
      name: "collection",
      component: Collection,
      meta: { breadcrumb: "Collection" },
    },
    {
      path: "/loadouts",
      name: "loadouts",
      redirect: (to) => ({
        path: "/builds",
        query: { ...to.query, tab: "mine" },
      }),
    },
    {
      path: "/builds",
      name: "builds",
      component: Builds,
      meta: { breadcrumb: "Builds" },
    },
    {
      path: "/b/:code",
      name: "shared-build",
      component: SharedBuild,
      meta: { breadcrumb: "Shared Build" },
    },
    {
      path: "/c/:code",
      name: "shared-collection",
      component: SharedCollection,
      meta: { breadcrumb: "Shared Collection" },
    },
    {
      path: "/search",
      component: Search,
      meta: { breadcrumb: "Search" },
    },
    {
      path: "/ships",
      name: "ships",
      component: Ships,
      meta: { breadcrumb: "Ships" },
    },
    {
      path: "/ships/advanced",
      name: "advanced-ship-search",
      component: AdvancedShipSearch,
      meta: { breadcrumb: "Advanced Search", parent: "/ships" },
    },
    {
      path: "/ships/compare",
      name: "ship-compare",
      component: ShipCompare,
      meta: { breadcrumb: "Compare", parent: "/ships" },
    },
    {
      path: "/ships/:id",
      name: "ship-details",
      component: ShipDetails,
      meta: { breadcrumb: "Ship Details", parent: "/ships" },
    },
    {
      path: "/ships/:id/loadout",
      name: "ship-loadout",
      component: LoadoutBuilder,
      meta: { breadcrumb: "Build", parent: "/ships" },
    },
    {
      path: "/traits",
      name: "traits",
      component: Traits,
      meta: { breadcrumb: "Traits" },
    },
    {
      path: "/traits/:id",
      name: "trait-details",
      component: TraitDetails,
      meta: { breadcrumb: "Trait Details", parent: "/traits" },
    },
    {
      path: "/starship-traits",
      name: "starship-traits",
      component: StarshipTraits,
      meta: { breadcrumb: "Starship Traits" },
    },
    {
      path: "/starship-traits/:id",
      name: "starship-trait-details",
      component: StarshipTraitDetails,
      meta: { breadcrumb: "Starship Trait Details", parent: "/starship-traits" },
    },
    {
      path: "/tray-skills",
      name: "tray-skills",
      component: TraySkills,
      meta: { breadcrumb: "Tray Skills" },
    },
    {
      path: "/tray-skills/:id",
      name: "tray-skill-details",
      component: TraySkillDetails,
      meta: { breadcrumb: "Tray Skill Details", parent: "/tray-skills" },
    },
    {
      path: "/masteries",
      name: "masteries",
      component: Masteries,
      meta: { breadcrumb: "Masteries" },
    },
    {
      path: "/masteries/:id",
      name: "mastery-details",
      component: MasteryDetails,
      meta: { breadcrumb: "Mastery Details", parent: "/masteries" },
    },
    {
      path: "/reputations",
      name: "reputations",
      component: Reputations,
      meta: { breadcrumb: REPUTATION_BROWSER_TITLE },
    },
    {
      path: "/reputations/:id",
      name: "reputation-details",
      component: ReputationDetails,
      meta: { breadcrumb: "Details", parent: "/reputations" },
    },
    {
      path: "/modifiers",
      name: "modifiers",
      component: Modifiers,
      meta: { breadcrumb: "Modifiers" },
    },
    {
      path: "/modifiers/:id",
      name: "modifier-details",
      component: ModifierDetails,
      meta: { breadcrumb: "Modifier Details", parent: "/modifiers" },
    },
    {
      path: "/items",
      name: "items",
      component: Items,
      meta: { breadcrumb: "Items" },
    },
    {
      path: "/items/:id",
      name: "item-details",
      redirect: (to) => ({
        name: "items",
        query: { id: String(to.params.id) },
      }),
    },
    {
      path: "/infoboxes",
      redirect: "/items",
    },
    {
      path: "/infoboxes/:id",
      name: "infobox-details",
      redirect: (to) => ({
        name: "items",
        query: { id: String(to.params.id) },
      }),
    },
    {
      path: "/ship-types",
      name: "ship-types",
      component: ShipTypes,
      meta: { breadcrumb: "Ship Types" },
    },
    {
      path: "/ship-types/:id",
      name: "ship-type-details",
      component: ShipTypeDetails,
      meta: { breadcrumb: "Ship Type Details", parent: "/ship-types" },
    },
    {
      path: "/pack-simulator",
      name: "pack-simulator",
      component: PackSimulator,
      meta: { breadcrumb: "Pack Simulator" },
    },
    {
      path: "/news",
      name: "news",
      component: News,
      meta: { breadcrumb: "News" },
    },
    {
      path: "/about",
      name: "about",
      component: About,
      meta: { breadcrumb: "About" },
    },
    {
      path: "/docs",
      name: "docs",
      component: Docs,
      meta: { breadcrumb: "Docs" },
    },
    {
      path: "/docs/mcp",
      name: "docs-mcp",
      component: McpDocs,
      meta: { breadcrumb: "Connect an AI agent", parent: "/docs" },
    },
    {
      path: "/docs/guides",
      name: "docs-guides",
      component: BuildGuides,
      meta: { breadcrumb: "Build guides", parent: "/docs" },
    },
    {
      path: "/attributions",
      name: "attributions",
      component: Attributions,
      meta: { breadcrumb: "Attributions" },
    },
    {
      path: "/privacy",
      name: "privacy",
      component: Privacy,
      meta: { breadcrumb: "Privacy" },
    },
    {
      path: "/terms",
      name: "terms",
      component: Terms,
      meta: { breadcrumb: "Terms" },
    },
    {
      path: "/500",
      name: "server-error",
      component: HttpError,
      meta: { breadcrumb: "Something went wrong", httpStatus: 500 },
    },
    {
      path: "/:pathMatch(.*)*",
      name: "not-found",
      component: HttpError,
      meta: { breadcrumb: "Not found", httpStatus: 404 },
    },
  ],
});

router.onError(() => {
  if (router.currentRoute.value.name === "server-error") return;
  void router.replace({ name: "server-error" });
});

export default router;
