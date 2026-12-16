---
title: Vue ER Chart
---

<script setup>
import DemoBasic from '../../demo/basic.vue';
import DemoEditable from '../../demo/editable.vue';
</script>

# Vue ER Chart

[English](/guide/) | 中文

一个基于 Vue 3 的字段级 ER 图组件。

它使用 HTML 表格卡片展示数据库表，自动完成布局，并在基于 CSS transform 的无限画布上绘制字段级关系。默认只读；可以通过 `editable` 打开全屏编辑器，编辑表、字段和关系。

- 默认只读：自动布局、缩放、平移和表格拖拽。
- 只读全屏查看：右下角图标把图铺满视口，按 `Esc` 或点击同一图标退出。
- 全屏编辑：表、字段、关系的新增、编辑和删除。
- 跨库关系、不同库中的同名表、PK/FK 徽标和视口裁剪。
- 悬停表或选中关系时聚焦相关关系线；字段行使用细分隔线和高对比度 PK/FK 徽标。

## 基础用法

```vue
<script setup lang="ts">
import { ref } from 'vue';
import { ErChart, type ErDiagramData } from 'vue-er-chart';
import 'vue-er-chart/style.css';
import { createMockData } from './mock-data';

// 在线演示使用 10 张表的电商/演出 mock 数据。
const data = ref<ErDiagramData>(createMockData('zh'));
</script>

<template>
  <ErChart v-model:data="data" :height="480" />
</template>
```

<DemoBasic />

## 编辑模式

通过 `v-model:editable` 打开全屏编辑器。工具栏可以新增表、新增关系、重置布局或退出编辑；点击表格卡片或关系线打开右侧面板。

```vue
<ErChart v-model:data="data" v-model:editable="editing" :height="480" />
```

<DemoEditable />

编辑规则：

- 同库内表名唯一；不同库允许同名表。
- 字段属于某张表，字段名在表内唯一。
- 关系是字段级的，可以连接不同表上的任意字段。
- 允许跨库关系；禁止同一张表自联。
- 禁止重复关系、相同端点和悬空引用。
- 删除表会级联删除关系；删除被引用字段会先确认，保存后移除相关关系。

## 键盘与画布

- 鼠标滚轮：以鼠标位置为中心缩放。
- 拖拽空白：平移画布。
- 拖拽表格卡片：调整表格位置。
- 画布聚焦后：`+` / `-` 缩放，`0` 重置布局并居中。
- 只读模式保留缩放/重置控制，但不显示新增/编辑入口。
- 只读态右下角有全屏查看图标；进入全屏后按 `Esc` 或再次点击该图标退出。

## 组件接口

### 属性

| 参数             | 类型               | 默认值                          | 说明                       |
| ---------------- | ------------------ | ------------------------------- | -------------------------- |
| `data`           | `ErDiagramData`    | `{ tables: [], relations: [] }` | 图数据。                   |
| `editable`       | `boolean`          | `false`                         | 是否开启全屏编辑。         |
| `width`          | `string \| number` | `'100%'`                        | 只读态宽度。               |
| `height`         | `string \| number` | `'600px'`                       | 只读态高度。               |
| `darkMode`       | `boolean`          | `false`                         | 使用暗色 CSS 变量。        |
| `lineColor`      | `string`           | 浅色 `#2f6fed` / 深色 `#7aa8ff` | 关系线、箭头和选中颜色。   |
| `minScale`       | `number`           | `0.1`                           | 最小缩放。                 |
| `maxScale`       | `number`           | `3`                             | 最大缩放。                 |
| `zoomStep`       | `number`           | `0.1`                           | 滚轮/按钮/键盘缩放步长。   |
| `maxTableHeight` | `number`           | `220`                           | 表格字段区最大可见高度。   |
| `fitOnInit`      | `boolean`          | `true`                          | 首次有数据时自动适应视图。 |

### 事件

| 事件              | 参数              | 说明                                           |
| ----------------- | ----------------- | ---------------------------------------------- |
| `update:data`     | `ErDiagramData`   | 保存/删除提交后的完整数据。                    |
| `update:editable` | `boolean`         | 退出编辑请求。                                 |
| `change`          | `ErChangePayload` | `{ data, action, targetId }`，便于宿主持久化。 |

### ErDiagramData

| 参数        | 类型           | 默认值 | 说明             |
| ----------- | -------------- | ------ | ---------------- |
| `tables`    | `ErTable[]`    | `[]`   | 所有表。         |
| `relations` | `ErRelation[]` | `[]`   | 所有字段级关系。 |

### ErTable

| 参数          | 类型        | 默认值      | 说明              |
| ------------- | ----------- | ----------- | ----------------- |
| `id`          | `string`    | `-`         | 全图唯一的表 ID。 |
| `database`    | `string`    | `'default'` | 库名。            |
| `name`        | `string`    | `-`         | 表名。            |
| `description` | `string`    | `-`         | 表描述。          |
| `fields`      | `ErField[]` | `[]`        | 字段列表。        |

### ErField

| 参数          | 类型      | 默认值  | 说明                |
| ------------- | --------- | ------- | ------------------- |
| `id`          | `string`  | `-`     | 全图唯一的字段 ID。 |
| `name`        | `string`  | `-`     | 字段名。            |
| `description` | `string`  | `-`     | 字段描述。          |
| `isPrimary`   | `boolean` | `false` | 显示 PK 徽标。      |
| `isForeign`   | `boolean` | `false` | 显示 FK 徽标。      |

### ErRelation

| 参数            | 类型     | 默认值 | 说明          |
| --------------- | -------- | ------ | ------------- |
| `id`            | `string` | `-`    | 关系 ID。     |
| `sourceTableId` | `string` | `-`    | 源表 ID。     |
| `sourceFieldId` | `string` | `-`    | 源字段 ID。   |
| `targetTableId` | `string` | `-`    | 目标表 ID。   |
| `targetFieldId` | `string` | `-`    | 目标字段 ID。 |
