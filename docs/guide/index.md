---
title: Vue ER Chart
---

<script setup>
import DemoBasic from '../demo/basic.en.vue';
import DemoEditable from '../demo/editable.en.vue';
</script>

# Vue ER Chart

A Vue 3 component for field-level entity relationship diagrams. It uses HTML
table cards, a CSS-transform infinite canvas and an SVG relation layer.

- Read-only by default: automatic layout, zoom, pan, table dragging and PK/FK badges.
- Read-only fullscreen view: a bottom-right icon expands the diagram to the
  viewport; press `Esc` or click the same icon to exit.
- `editable`: fullscreen table, field and relationship editing.
- Cross-database relations, same-name tables in different databases and
  viewport culling for larger diagrams.
- Hovering a table or selecting a relation focuses its lines; field rows use
  subtle separators and high-contrast PK/FK badges.

## Basic usage

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { ErChart, type ErDiagramData } from 'vue-er-chart';
import 'vue-er-chart/style.css';
import { createMockData } from './mock-data';

// The live demo uses a 10-table commerce/event mock schema.
const data = ref<ErDiagramData>(createMockData('en'));
</script>

<template>
  <ErChart v-model:data="data" :height="480" />
</template>
```

<DemoBasic />

## Editing

Pass `:editable="true"` to open the fullscreen editor. The toolbar can create
tables and relations, reset the layout or exit editing. Table cards and relation
lines open the right-side inspector.

```vue
<ErChart v-model:data="data" v-model:editable="editing" :height="480" />
```

<DemoEditable />

Editing rules:

- Table names must be unique within the same database; different databases may
  contain tables with the same name.
- Fields belong to a table and must have unique names.
- Relations are field-level and may connect any fields on different tables.
- Cross-database relations are allowed. Same-table self relations are blocked.
- Duplicate relations and dangling references are rejected.
- Deleting a table cascades its relations. Deleting a referenced field asks for
  confirmation and removes affected relations on save.

## Keyboard and canvas

- Mouse wheel zooms around the pointer; drag the background to pan.
- Drag a table card to move it inside the canvas.
- With the canvas focused, `+` / `-` zoom and `0` resets the layout.
- The read-only view keeps zoom/reset controls but exposes no mutation entry points.
- Click the expand icon in the bottom-right corner of the read-only chart to open
  the fullscreen view; `Esc` or the same corner icon returns to the embedded size.

## API

### Props

| Parameter      | Type               | Default                          | Description                               |
| -------------- | ------------------ | -------------------------------- | ----------------------------------------- |
| data           | `ErDiagramData`    | `{ tables: [], relations: [] }`  | Diagram data.                             |
| editable       | `boolean`          | `false`                          | Enable fullscreen editing.                |
| width          | `string \| number` | `'100%'`                         | Read-only width.                          |
| height         | `string \| number` | `'600px'`                        | Read-only height.                         |
| darkMode       | `boolean`          | `false`                          | Use dark CSS variables.                   |
| lineColor      | `string`           | light `#2f6fed` / dark `#7aa8ff` | Relation line, arrow and selection color. |
| minScale       | `number`           | `0.1`                            | Minimum zoom.                             |
| maxScale       | `number`           | `3`                              | Maximum zoom.                             |
| zoomStep       | `number`           | `0.1`                            | Wheel/button/keyboard zoom step.          |
| maxTableHeight | `number`           | `220`                            | Maximum visible table body height.        |
| fitOnInit      | `boolean`          | `true`                           | Fit content when data first appears.      |

### Events

| Event             | Payload           | Description                                   |
| ----------------- | ----------------- | --------------------------------------------- |
| `update:data`     | `ErDiagramData`   | Committed diagram data.                       |
| `update:editable` | `boolean`         | Exit-editing request.                         |
| `change`          | `ErChangePayload` | `{ data, action, targetId }` for persistence. |

### ErDiagramData

| Parameter | Type           | Default | Description            |
| --------- | -------------- | ------- | ---------------------- |
| tables    | `ErTable[]`    | `[]`    | Tables.                |
| relations | `ErRelation[]` | `[]`    | Field-level relations. |

### ErTable

| Parameter   | Type        | Default     | Description               |
| ----------- | ----------- | ----------- | ------------------------- |
| id          | `string`    | `-`         | Globally unique table ID. |
| database    | `string`    | `'default'` | Database name.            |
| name        | `string`    | `-`         | Table name.               |
| description | `string`    | `-`         | Optional description.     |
| fields      | `ErField[]` | `[]`        | Fields.                   |

### ErField

| Parameter   | Type      | Default | Description               |
| ----------- | --------- | ------- | ------------------------- |
| id          | `string`  | `-`     | Globally unique field ID. |
| name        | `string`  | `-`     | Field name.               |
| description | `string`  | `-`     | Optional description.     |
| isPrimary   | `boolean` | `false` | Show a PK badge.          |
| isForeign   | `boolean` | `false` | Show an FK badge.         |

### ErRelation

| Parameter     | Type     | Default | Description      |
| ------------- | -------- | ------- | ---------------- |
| id            | `string` | `-`     | Relation ID.     |
| sourceTableId | `string` | `-`     | Source table ID. |
| sourceFieldId | `string` | `-`     | Source field ID. |
| targetTableId | `string` | `-`     | Target table ID. |
| targetFieldId | `string` | `-`     | Target field ID. |
