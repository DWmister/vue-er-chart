<script setup lang="ts">
import { ref } from 'vue';
import { useData } from 'vitepress';
import { ErChart, type ErDiagramData } from 'vue-er-chart';

const { isDark } = useData();
const editing = ref(false);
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
        { id: 'f_order_amount', name: 'amount', description: '订单金额' },
      ],
    },
    {
      id: 't_user',
      database: 'crm',
      name: 'user',
      description: '用户',
      fields: [
        { id: 'f_user_id', name: 'id', description: '主键', isPrimary: true },
        { id: 'f_user_name', name: 'name', description: '用户名' },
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
  <div class="demo-frame">
    <div class="demo-toolbar">
      <button type="button" @click="editing = true">进入编辑</button>
      <span>可编辑表、字段和关系；点击“退出编辑”返回。</span>
    </div>
    <ErChart
      v-model:data="data"
      v-model:editable="editing"
      :height="420"
      :dark-mode="isDark"
      :max-table-height="220"
    />
  </div>
</template>

<style scoped>
.demo-frame {
  margin: 20px 0;
  overflow: hidden;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg);
}

.demo-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  border-bottom: 1px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
  font-size: 12px;
}

.demo-toolbar button {
  padding: 5px 10px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 5px;
  background: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  cursor: pointer;
}
</style>
