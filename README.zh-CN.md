# Vue ER Chart

[English](./README.md) | 中文

[GitHub](https://github.com/DWmister/vue-er-chart) · [文档](https://dwmister.github.io/vue-er-chart/zh/guide/) · [npm](https://www.npmjs.com/package/vue-er-chart)

一个基于 Vue 3 的字段级 ER 图组件。

它使用 HTML 表格卡片展示数据库表，自动完成布局，并在基于 CSS transform 的无限画布上绘制字段级关系。默认只读；可以通过 `editable` 打开全屏编辑器，编辑表、字段和关系。

![只读 ER 图](./assets/screenshots/read-only.png)

## 特性

- Vue 3 + TypeScript，不依赖外部图布局运行时。
- 默认只读：自动布局、缩放、平移和表格拖拽。
- 只读全屏查看：右下角图标一键铺满视口，按 `Esc` 或再次点击图标退出。
- 全屏编辑：表、字段、关系的新增、编辑和删除。
- 字段级关系使用稳定 ID；重命名表或字段不会破坏关系。
- 支持跨库关系，以及不同库中的同名表。
- PK/FK 徽标、描述、复合标记。
- 无限画布、视口裁剪和画布键盘操作。
- 悬停表或选中关系时聚焦相关关系线；字段行使用细分隔线和高对比度 PK/FK 徽标。
- 组件内局部 CSS 变量支持明暗主题；SVG 关系层不依赖全局 marker ID。

## 安装

```bash
npm install vue-er-chart
```

或：

```bash
pnpm add vue-er-chart
```

## 快速开始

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
      description: '订单',
      fields: [
        { id: 'f_order_id', name: 'id', description: '主键', isPrimary: true },
        {
          id: 'f_order_user_id',
          name: 'user_id',
          description: '用户 ID',
          isForeign: true,
        },
      ],
    },
    {
      id: 't_user',
      database: 'crm',
      name: 'user',
      description: '用户',
      fields: [
        { id: 'f_user_id', name: 'id', description: '主键', isPrimary: true },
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

## 编辑模式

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

编辑模式支持：

- 通过工具栏或空状态按钮新增表；
- 双击表格或点击表头“编辑”打开表面板；
- 点击关系线编辑或删除关系；
- `新增表` / `新增关系` 创建对象；`退出编辑` 触发
  `update:editable(false)`。

### 编辑规则

- 同库内表名唯一；不同库允许同名表。
- 字段名在表内唯一，不能为空。
- 关系是字段级的，可以连接不同表上的任意字段。
- 允许跨库关系；禁止同一张表自联。
- 禁止重复关系、相同端点和悬空引用。
- 删除表会级联删除关系；删除被引用字段会先确认，保存后移除相关关系。
- `PK`/`FK` 是展示元数据，编辑关系不会自动改写这些标记。

![编辑关系](./assets/screenshots/editing-relation.png)

## 数据模型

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

组件会在渲染前归一化输入：补齐缺失 ID 和库名，丢弃重复的表/字段 ID 以及悬空关系。

## 组件属性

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

## 组件事件

| 事件              | 参数              | 说明                                           |
| ----------------- | ----------------- | ---------------------------------------------- |
| `update:data`     | `ErDiagramData`   | 保存/删除提交后的完整数据。                    |
| `update:editable` | `boolean`         | 退出编辑请求。                                 |
| `change`          | `ErChangePayload` | `{ data, action, targetId }`，便于宿主持久化。 |

`ErChangeAction` 包括 `table:create`、`table:update`、`table:delete`、
`relation:create`、`relation:update`、`relation:delete`。

只有保存/删除提交会触发数据变更。平移、缩放、拖拽、选中、打开面板和表单输入都属于本地视图状态。

## 键盘与画布

- 滚轮：以鼠标位置为中心缩放。
- 拖拽空白：平移画布。
- 拖拽表格卡片：调整表格位置。
- 画布聚焦后：`+` / `-` 缩放，`0` 重置布局并居中。
- 只读模式保留缩放/重置控制，但不显示新增/编辑入口。
- 只读全屏查看：点击右下角展开图标进入全屏，按 `Esc` 或再次点击该图标退出。

## 本地开发

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
pnpm typecheck
```

文档和在线演示（VitePress）：

```bash
pnpm docs:dev
pnpm docs:build
pnpm docs:preview
```

## 技术说明

- HTML 表格 + CSS transform 无限画布 + 单个 SVG 关系层。
- 不使用 `foreignObject`，不依赖外部布局引擎。
- 关系箭头使用 polygon，不使用 marker ID；多实例不会共享 ID。
- 表格位置属于视图状态，不写入 `ErDiagramData`。
- 主题变量作用域位于 `.er-chart` / `.er-chart--dark`，覆盖这些 CSS 变量即可自定义明暗主题。

## 许可证

[MIT](./LICENSE)
