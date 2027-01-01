<script setup lang="ts">
import { RouterLink } from "vue-router";
import AppBreadcrumbs from "@/components/shared/AppBreadcrumbs.vue";
</script>

<template>
  <v-container class="docs-page" fluid>
    <AppBreadcrumbs />

    <header class="docs-header">
      <h1 class="docs-header__title">Docs</h1>
      <p class="docs-header__lede">
        Short guides for using AEGIS Array beyond the catalog pages.
      </p>
    </header>

    <section class="docs-section" aria-labelledby="mcp-heading">
      <h2 id="mcp-heading" class="docs-section__title">AI agents</h2>
      <p class="docs-section__body">
        Connect Claude, ChatGPT, Cursor, or another MCP client so it can look up
        catalog data and a shared collection.
      </p>
      <p>
        <RouterLink to="/docs/mcp">Connect an AI agent</RouterLink>
      </p>
      <p>
        <RouterLink to="/docs/guides">Build guides</RouterLink>
      </p>
    </section>
  </v-container>
</template>

<style scoped>
.docs-page {
  max-width: 48rem;
  padding-bottom: 2.5rem;
}

.docs-header {
  margin: 0.75rem 0 1.75rem;
}

.docs-header__title {
  margin: 0 0 0.55rem;
  font-size: clamp(1.6rem, 2.4vw, 2.1rem);
  font-weight: 650;
  color: #e8f1fb;
}

.docs-header__lede,
.docs-section__body {
  margin: 0 0 0.7rem;
  color: rgba(200, 214, 230, 0.82);
  line-height: 1.55;
}

.docs-section {
  margin-bottom: 1.75rem;
  padding-top: 0.25rem;
  border-top: 1px solid rgba(63, 167, 255, 0.14);
}

.docs-section__title {
  margin: 1rem 0 0.65rem;
  font-size: 1.15rem;
  font-weight: 600;
  color: #d7e7f8;
}

.docs-section a {
  color: #7ec4ff;
  text-decoration: none;
}

.docs-section a:hover {
  text-decoration: underline;
}
</style>
