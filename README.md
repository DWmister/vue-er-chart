# Vue ER Chart

English | [中文](./README.zh-CN.md)

[GitHub](https://github.com/DWmister/vue-er-chart) · [Documentation](https://dwmister.github.io/vue-er-chart/guide/) · [npm](https://www.npmjs.com/package/vue-er-chart)

A Vue 3 component for field-level entity relationship diagrams.

It renders database tables as HTML cards, lays them out automatically, and draws
field-level relations on an infinite CSS-transform canvas. Read-only viewing is
the default; opt in to a fullscreen editor for tables, fields and relationships.

![Read-only ER diagram](./assets/screenshots/read-only.png)

## Features

- Vue 3 + TypeScript, no diagram runtime dependency.
- Read-only by default: automatic layout, zoom, pan and table dragging.
- Read-only fullscreen view: a bottom-right toggle expands the diagram; press
  `Esc` or click the toggle again to exit.
- Fullscreen editing: create/update/delete tables, fields and relations.
- Field-level relations with stable IDs; renaming a table or field does not break links.
- Cross-database relations and same-name tables in different databases.
- PK/FK badges, optional descriptions, composite flags.
- Infinite canvas with viewport culling and a focused keyboard mode.
- Hover a table or select a relation to focus its lines; field rows use subtle
  separators and high-contrast PK/FK badges.
- Local CSS variables for light/dark themes; SVG relation overlay without global marker IDs.

## Install

```bash
npm install vue-er-chart
```

or:

```bash
pnpm add vue-er-chart
```

## Quick start

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { ErChart, type ErDiagramData } from 'vue-er-chart';
import 'vue-er-chart/style.css';

const data = ref<ErDiagramData>({
  tables: [
    {
      id: 't_order',
      database: 'sales',
      name: 'order',
      description: 'Order',
      fields: [
        {
          id: 'f_order_id',
          name: 'id',
          description: 'Primary key',
          isPrimary: true,
        },
        {
          id: 'f_order_user_id',
          name: 'user_id',
          description: 'User ID',
          isForeign: true,
        },
      ],
    },
    {
      id: 't_user',
      database: 'crm',
      name: 'user',
      description: 'User',
      fields: [
        {
          id: 'f_user_id',
          name: 'id',
          description: 'Primary key',
          isPrimary: true,
        },
      ],
    },
  ],
  relations: [
    {
      id: 'r_order_user',
      sourceTableId: 't_order',
      sourceFieldId: 'f_order_user_id',
      targetTableId: 't_user',
      targetFieldId: 'f_user_id',
    },
  ],
});
</script>

<template>
  <ErChart v-model:data="data" :height="480" />
</template>
```

## Editable mode

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { ErChart, type ErDiagramData } from 'vue-er-chart';
import 'vue-er-chart/style.css';

const editing = ref(false);
const data = ref<ErDiagramData>({ tables: [], relations: [] });
</script>

<template>
  <ErChart v-model:data="data" v-model:editable="editing" :height="480" />
</template>
```

In editable mode:

- Create tables with the toolbar or the empty-state action.
- Double-click a table, or use its edit button, to open the table inspector.
- Click a relation line to edit or delete the relation.
- The Add table / Add relation toolbar actions create objects; Exit editing emits
  `update:editable(false)`.

### Editing rules

- Table names are unique within a database; different databases may contain the
  same table name.
- Field names are unique within a table and cannot be empty.
- Relations are field-level and can connect any fields on different tables.
- Cross-database relations are allowed; same-table self-relations are rejected.
- Duplicate relations, identical endpoints and dangling references are rejected.
- Deleting a table cascades its relations. Deleting a referenced field asks for
  confirmation and removes affected relations on save.
- `PK`/`FK` are metadata badges; relation editing does not rewrite those flags.

## Data model

```ts
interface ErField {
  id: string;
  name: string;
  description?: string;
  isPrimary?: boolean;
  isForeign?: boolean;
}

interface ErTable {
  id: string;
  database: string;
  name: string;
  description?: string;
  fields: ErField[];
}

interface ErRelation {
  id: string;
  sourceTableId: string;
  sourceFieldId: string;
  targetTableId: string;
  targetFieldId: string;
}

interface ErDiagramData {
  tables: ErTable[];
  relations: ErRelation[];
}
```

Input is normalized before rendering: missing IDs and databases get safe
fallbacks, duplicate table/field IDs and dangling relations are removed.

## Props

| Prop             | Type               | Default                          | Description                               |
| ---------------- | ------------------ | -------------------------------- | ----------------------------------------- |
| `data`           | `ErDiagramData`    | `{ tables: [], relations: [] }`  | Diagram data.                             |
| `editable`       | `boolean`          | `false`                          | Enable fullscreen editing.                |
| `width`          | `string \| number` | `'100%'`                         | Read-only width.                          |
| `height`         | `string \| number` | `'600px'`                        | Read-only height.                         |
| `darkMode`       | `boolean`          | `false`                          | Use the dark CSS variables.               |
| `lineColor`      | `string`           | light `#2f6fed` / dark `#7aa8ff` | Relation line, arrow and selection color. |
| `minScale`       | `number`           | `0.1`                            | Minimum zoom.                             |
| `maxScale`       | `number`           | `3`                              | Maximum zoom.                             |
| `zoomStep`       | `number`           | `0.1`                            | Wheel/button/keyboard zoom step.          |
| `maxTableHeight` | `number`           | `220`                            | Maximum visible table body height.        |
| `fitOnInit`      | `boolean`          | `true`                           | Fit content when data first appears.      |

## Events

| Event             | Payload           | Description                                   |
| ----------------- | ----------------- | --------------------------------------------- |
| `update:data`     | `ErDiagramData`   | Committed diagram data.                       |
| `update:editable` | `boolean`         | Exit-editing request.                         |
| `change`          | `ErChangePayload` | `{ data, action, targetId }` for persistence. |

`ErChangeAction` is one of `table:create`, `table:update`, `table:delete`,
`relation:create`, `relation:update`, `relation:delete`.

Only save/delete commits emit data changes. Panning, zooming, drag, selection,
opening panels and form input are local view state.

## Keyboard and canvas

- Wheel: zoom around the pointer.
- Drag background: pan.
- Drag table card: move it on the canvas.
- Focus the canvas: `+` / `-` zoom, `0` reset layout and center.
- Read-only mode keeps zoom/reset controls but exposes no create/edit entry points.
- Read-only fullscreen view: click the expand icon in the bottom-right corner;
  press `Esc` or click the same corner icon to exit.

## Local development

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
pnpm typecheck
```

Documentation and live demos (VitePress):

```bash
pnpm docs:dev
pnpm docs:build
pnpm docs:preview
```

## Tech notes

- HTML tables + CSS transform infinite canvas + one SVG relation overlay.
- No `foreignObject`, no external layout engine.
- Relation arrows use polygons, not marker IDs; multiple instances do not share IDs.
- Table positions are view state and are not written into `ErDiagramData`.
- Theme tokens are scoped to `.er-chart` / `.er-chart--dark`; override these
  CSS variables to customise the light and dark themes.

## License

[MIT](./LICENSE)
