<script setup lang="ts">
import { RouterLink } from "vue-router";
import AppBreadcrumbs from "@/components/shared/AppBreadcrumbs.vue";
import {
  MCP_DOCS_LEDE,
  MCP_DOCS_SECTIONS,
  mcpDocsTitle,
} from "@/logic/mcpDocs";

const title = mcpDocsTitle();
</script>

<template>
  <v-container class="mcp-docs-page" fluid>
    <AppBreadcrumbs />

    <header class="mcp-docs-header">
      <p class="mcp-docs-header__kicker">
        <RouterLink to="/docs">Docs</RouterLink>
      </p>
      <h1 class="mcp-docs-header__title">{{ title }}</h1>
      <p class="mcp-docs-header__lede">{{ MCP_DOCS_LEDE }}</p>
      <p class="mcp-docs-header__lede">
        <RouterLink to="/docs/guides">Build guides</RouterLink>
      </p>
    </header>

    <section
      v-for="section in MCP_DOCS_SECTIONS"
      :id="section.id"
      :key="section.id"
      class="mcp-docs-section"
      :aria-labelledby="`${section.id}-heading`"
    >
      <h2 :id="`${section.id}-heading`" class="mcp-docs-section__title">
        {{ section.title }}
      </h2>
      <p
        v-for="(paragraph, index) in section.paragraphs"
        :key="`${section.id}-${index}`"
        class="mcp-docs-section__body"
      >
        {{ paragraph }}
      </p>
      <pre v-if="section.code" class="mcp-docs-section__code">{{ section.code }}</pre>
    </section>
  </v-container>
</template>

<style scoped>
.mcp-docs-page {
  max-width: 48rem;
  padding-bottom: 2.5rem;
}

.mcp-docs-header {
  margin: 0.75rem 0 1.75rem;
}

.mcp-docs-header__kicker {
  margin: 0 0 0.45rem;
}

.mcp-docs-header__kicker a {
  color: #7ec4ff;
  text-decoration: none;
}

.mcp-docs-header__title {
  margin: 0 0 0.55rem;
  font-size: clamp(1.6rem, 2.4vw, 2.1rem);
  font-weight: 650;
  color: #e8f1fb;
}

.mcp-docs-header__lede,
.mcp-docs-section__body {
  margin: 0 0 0.7rem;
  color: rgba(200, 214, 230, 0.82);
  line-height: 1.55;
}

.mcp-docs-section {
  margin-bottom: 1.75rem;
  padding-top: 0.25rem;
  border-top: 1px solid rgba(63, 167, 255, 0.14);
}

.mcp-docs-section__title {
  margin: 1rem 0 0.65rem;
  font-size: 1.15rem;
  font-weight: 600;
  color: #d7e7f8;
}

.mcp-docs-section__code {
  margin: 0.4rem 0 0;
  padding: 0.85rem 1rem;
  overflow-x: auto;
  border-radius: 0.4rem;
  background: rgba(4, 16, 32, 0.85);
  color: #d7e7f8;
  font-size: 0.85rem;
  line-height: 1.45;
  white-space: pre-wrap;
}
</style>
