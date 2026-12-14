---
layout: home
title: Vue ER Chart
titleTemplate: false
description: 面向 Vue 3 的字段级 ER 图组件，支持无限画布、只读全屏查看与全屏编辑。
hero:
  name: Vue ER Chart
  text: 面向 Vue 3 的字段级 ER 图组件
  tagline: 自动布局、无限画布与字段级关系；默认只读，内置全屏查看与全屏编辑器。
features:
  - icon: 🧭
    title: 无限画布
    details: 基于 CSS transform 的无限画布，支持缩放、平移、拖拽表格，并对较大图形做视口裁剪。
  - icon: 🔗
    title: 字段级关系
    details: 直接连接具体字段而不是整张表；稳定的 ID 让表名或字段名重命名后关系依然有效。
  - icon: 👀
    title: 默认只读
    details: 自动布局、PK/FK 徽标和描述开箱即用，右下角图标可进入专注的全屏查看模式。
  - icon: ✏️
    title: 全屏编辑
    details: 开启编辑后，通过右侧面板新增、修改和删除表、字段与关系。
  - icon: 🎨
    title: 明暗主题
    details: 组件内局部 CSS 变量同时支持明暗主题，线色、缩放范围和表格高度均可通过属性调整。
  - icon: 📦
    title: 零运行时依赖
    details: 只依赖 Vue 3 与 TypeScript，提供 ESM/CJS 构建、类型声明和单一样式文件。
---

<script setup>
import { withBase } from 'vitepress';
</script>

<div class="er-landing__showcase">
  <h2>一眼读懂整张 Schema</h2>
  <p>每张表都是可滚动的 HTML 卡片，每条关系都是字段级曲线。布局自动计算，画布始终可以自由缩放与平移。</p>
  <img :src="withBase('/screenshots/read-only.png')" alt="Vue ER Chart 渲染包含十张表的电商 Schema" />
</div>

## 快速开始

安装组件并引入样式：

```bash
pnpm add vue-er-chart
```

把图数据交给 `ErChart`：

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
  <h2>继续阅读完整指南</h2>
  <p>属性、事件、数据模型与编辑规则——把组件接进项目所需的全部内容都在这里。</p>
  <div class="er-landing__actions">
    <a class="er-landing__button" :href="withBase('/zh/guide/')">阅读文档</a>
    <a class="er-landing__button er-landing__button--ghost" href="https://github.com/DWmister/vue-er-chart">GitHub 加星</a>
  </div>
</div>
