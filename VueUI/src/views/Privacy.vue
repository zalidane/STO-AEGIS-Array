<script setup lang="ts">
import ProseDocument from "@/components/layout/ProseDocument.vue";
import {
  LEGAL_UPDATED_LABEL,
  PRIVACY_LEDE,
  PRIVACY_SECTIONS,
  PRIVACY_TITLE,
} from "@/logic/legal";
</script>

<template>
  <ProseDocument
    :title="PRIVACY_TITLE"
    :lede="PRIVACY_LEDE"
    :updated="LEGAL_UPDATED_LABEL"
    :sections="PRIVACY_SECTIONS"
  />
</template>
