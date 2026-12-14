---
layout: home
title: Vue ER Chart
titleTemplate: false
description: A Vue 3 component for field-level entity relationship diagrams with an infinite canvas, a read-only viewer and a fullscreen editor.
hero:
  name: Vue ER Chart
  text: Field-level ER diagrams for Vue 3
  tagline: Automatic table layout, an infinite canvas and field-level relations. Read-only by default, with a fullscreen viewer and editor built in.
features:
  - icon: 🧭
    title: Infinite canvas
    details: Zoom, pan and drag tables on a CSS-transform canvas, with viewport culling for larger diagrams.
  - icon: 🔗
    title: Field-level relations
    details: Connect individual fields instead of whole tables. Stable IDs keep relations intact when tables or fields are renamed.
  - icon: 👀
    title: Read-only by default
    details: Automatic layout, PK/FK badges and descriptions out of the box, plus a corner button for a distraction-free fullscreen view.
  - icon: ✏️
    title: Fullscreen editor
    details: Create, edit and delete tables, fields and relations from the side inspector when editing is enabled.
  - icon: 🎨
    title: Light and dark themes
    details: Scoped CSS variables for both themes. Tune the line color, scale limits and table height with props.
  - icon: 📦
    title: No runtime dependencies
    details: Vue 3 and TypeScript only. Ships ESM and CJS builds with type declarations and a single stylesheet.
---

<script setup>
import { withBase } from 'vitepress';
</script>

<div class="er-landing__showcase">
  <h2>Read a schema at a glance</h2>
  <p>Every table is a scrollable HTML card and every relation is a field-level curve. The layout is computed for you, and the canvas stays fluid while you explore.</p>
  <img :src="withBase('/screenshots/read-only.png')" alt="Vue ER Chart rendering a ten-table commerce schema" />
</div>

## Quick start

Install the package and import the stylesheet:

```bash
pnpm add vue-er-chart
```

Pass `ErChart` your diagram data:

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { ErChart, type ErDiagramData } from 'vue-er-chart';
import 'vue-er-chart/style.css';

const data = ref<ErDiagramData>({ tables: [], relations: [] });
</script>

<template>
  <ErChart v-model:data="data" :height="520" />
</template>
```

<div class="er-landing__cta">
  <h2>Read the full guide</h2>
  <p>Props, events, the data model and editing rules — everything needed to wire the chart into your app.</p>
  <div class="er-landing__actions">
    <a class="er-landing__button" :href="withBase('/guide/')">Read the docs</a>
    <a class="er-landing__button er-landing__button--ghost" href="https://github.com/DWmister/vue-er-chart">Star on GitHub</a>
  </div>
</div>
