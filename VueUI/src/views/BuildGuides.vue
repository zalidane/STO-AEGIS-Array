<script setup lang="ts">
import { RouterLink } from "vue-router";
import AppBreadcrumbs from "@/components/shared/AppBreadcrumbs.vue";
import {
  BUILD_GUIDES_LEDE,
  PUBLIC_BUILD_GUIDES,
  buildGuidesTitle,
} from "@/logic/buildGuides";

const title = buildGuidesTitle();
</script>

<template>
  <v-container class="guides-page" fluid>
    <AppBreadcrumbs />

    <header class="guides-header">
      <p class="guides-header__kicker">
        <RouterLink to="/docs">Docs</RouterLink>
      </p>
      <h1 class="guides-header__title">{{ title }}</h1>
      <p class="guides-header__lede">{{ BUILD_GUIDES_LEDE }}</p>
    </header>

    <section
      v-for="guide in PUBLIC_BUILD_GUIDES"
      :id="guide.id"
      :key="guide.id"
      class="guides-section"
      :aria-labelledby="`${guide.id}-heading`"
    >
      <h2 :id="`${guide.id}-heading`" class="guides-section__title">
        {{ guide.title }}
      </h2>
      <p class="guides-section__meta">
        Status: {{ guide.status }}. Aliases: {{ guide.aliases.join(", ") }}.
      </p>
      <p class="guides-section__body">{{ guide.summary }}</p>
    </section>
  </v-container>
</template>

<style scoped>
.guides-page {
  max-width: 48rem;
  padding-bottom: 2.5rem;
}

.guides-header {
  margin: 0.75rem 0 1.75rem;
}

.guides-header__kicker {
  margin: 0 0 0.45rem;
}

.guides-header__kicker a,
.guides-section a {
  color: #7ec4ff;
  text-decoration: none;
}

.guides-header__title {
  margin: 0 0 0.55rem;
  font-size: clamp(1.6rem, 2.4vw, 2.1rem);
  font-weight: 650;
  color: #e8f1fb;
}

.guides-header__lede,
.guides-section__body,
.guides-section__meta {
  margin: 0 0 0.7rem;
  color: rgba(200, 214, 230, 0.82);
  line-height: 1.55;
}

.guides-section {
  margin-bottom: 1.75rem;
  padding-top: 0.25rem;
  border-top: 1px solid rgba(63, 167, 255, 0.14);
}

.guides-section__title {
  margin: 1rem 0 0.65rem;
  font-size: 1.15rem;
  font-weight: 600;
  color: #d7e7f8;
}
</style>
