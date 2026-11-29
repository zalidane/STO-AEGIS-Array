<script setup lang="ts">
import { RouterLink } from "vue-router";
import AppBreadcrumbs from "@/components/shared/AppBreadcrumbs.vue";
import { isInternalHref } from "@/logic/about";
import type { LegalSection } from "@/logic/legal";

defineProps<{
  title: string;
  lede: string;
  updated: string;
  sections: LegalSection[];
}>();
</script>

<template>
  <v-container class="prose-page" fluid>
    <AppBreadcrumbs />

    <header class="prose-header">
      <h1 class="prose-header__title">{{ title }}</h1>
      <p class="prose-header__lede">{{ lede }}</p>
      <p class="prose-header__updated">Last updated {{ updated }}</p>
    </header>

    <section
      v-for="section in sections"
      :id="section.id"
      :key="section.id"
      class="prose-section"
      :aria-labelledby="`${section.id}-heading`"
    >
      <h2 :id="`${section.id}-heading`" class="prose-section__title">
        {{ section.title }}
      </h2>
      <p
        v-for="(paragraph, index) in section.paragraphs"
        :key="`${section.id}-${index}`"
        class="prose-section__body"
      >
        {{ paragraph }}
      </p>
      <ul v-if="section.links.length" class="prose-section__links">
        <li v-for="link in section.links" :key="link.href">
          <RouterLink v-if="isInternalHref(link.href)" :to="link.href">
            {{ link.label }}
          </RouterLink>
          <a v-else :href="link.href" target="_blank" rel="noopener noreferrer">
            {{ link.label }}
          </a>
        </li>
      </ul>
    </section>
  </v-container>
</template>

<style scoped>
.prose-page {
  max-width: 48rem;
  padding-bottom: 2.5rem;
}

.prose-header {
  margin: 0.75rem 0 1.75rem;
}

.prose-header__title {
  margin: 0 0 0.55rem;
  font-size: clamp(1.6rem, 2.4vw, 2.1rem);
  font-weight: 650;
  letter-spacing: 0.02em;
  color: #e8f1fb;
}

.prose-header__lede,
.prose-header__updated {
  margin: 0;
  color: rgba(200, 214, 230, 0.78);
  line-height: 1.55;
}

.prose-header__updated {
  margin-top: 0.55rem;
  font-size: 0.9rem;
}

.prose-section {
  margin-bottom: 1.75rem;
  padding-top: 0.25rem;
  border-top: 1px solid rgba(63, 167, 255, 0.14);
}

.prose-section__title {
  margin: 1rem 0 0.65rem;
  font-size: 1.15rem;
  font-weight: 600;
  color: #d7e7f8;
}

.prose-section__body {
  margin: 0 0 0.7rem;
  color: rgba(200, 214, 230, 0.82);
  line-height: 1.55;
}

.prose-section__links {
  margin: 0;
  padding-left: 1.1rem;
  color: rgba(200, 214, 230, 0.75);
}

.prose-section__links a {
  color: #7ec4ff;
  text-decoration: none;
}

.prose-section__links a:hover {
  text-decoration: underline;
}
</style>
