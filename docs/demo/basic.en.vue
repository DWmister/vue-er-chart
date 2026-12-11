<script setup lang="ts">
import { ref } from 'vue';
import { useData } from 'vitepress';
import { ErChart, type ErDiagramData } from 'vue-er-chart';
import { createMockData } from './mock-data';

const { isDark } = useData();
const data = ref<ErDiagramData>(createMockData('en'));
</script>

<template>
  <div class="demo-frame">
    <ErChart v-model:data="data" :height="520" :dark-mode="isDark" />
  </div>
</template>

<style scoped>
.demo-frame {
  margin: 20px 0;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
}
</style>
