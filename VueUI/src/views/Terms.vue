<script setup lang="ts">
import ProseDocument from "@/components/layout/ProseDocument.vue";
import {
  LEGAL_UPDATED_LABEL,
  TERMS_LEDE,
  TERMS_SECTIONS,
  TERMS_TITLE,
} from "@/logic/legal";
</script>

<template>
  <ProseDocument
    :title="TERMS_TITLE"
    :lede="TERMS_LEDE"
    :updated="LEGAL_UPDATED_LABEL"
    :sections="TERMS_SECTIONS"
  />
</template>
