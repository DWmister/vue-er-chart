<script setup lang="ts">
const props = defineProps<{
  percent: number;
  editable: boolean;
  hasPanel: boolean;
  canCreateRelation: boolean;
}>();

const emit = defineEmits<{
  (e: 'zoom-in'): void;
  (e: 'zoom-out'): void;
  (e: 'reset-layout'): void;
  (e: 'create-table'): void;
  (e: 'create-relation'): void;
  (e: 'exit-edit'): void;
}>();
</script>

<template>
  <div
    class="er-toolbar"
    :class="{ 'er-toolbar--panel-open': props.hasPanel }"
    @pointerdown.stop
    @wheel.stop
  >
    <div v-if="props.editable" class="er-toolbar__group">
      <button
        v-if="props.editable"
        type="button"
        class="er-toolbar__button er-toolbar__create"
        title="新增表"
        aria-label="新增表"
        :disabled="props.hasPanel"
        @click="emit('create-table')"
      >
        + 新增表
      </button>
      <button
        v-if="props.editable"
        type="button"
        class="er-toolbar__button er-toolbar__create"
        title="新增关系（至少两张表）"
        aria-label="新增关系"
        :disabled="props.hasPanel || !props.canCreateRelation"
        @click="emit('create-relation')"
      >
        + 新增关系
      </button>
      <button
        v-if="props.editable"
        type="button"
        class="er-toolbar__button er-toolbar__exit"
        title="退出编辑"
        aria-label="退出编辑"
        @click="emit('exit-edit')"
      >
        退出编辑
      </button>
    </div>

    <div class="er-toolbar__group er-toolbar__group--zoom">
      <button
        type="button"
        class="er-toolbar__button"
        title="缩小"
        aria-label="缩小"
        @click="emit('zoom-out')"
      >
        −
      </button>
      <span class="er-toolbar__scale">{{ props.percent }}%</span>
      <button
        type="button"
        class="er-toolbar__button"
        title="放大"
        aria-label="放大"
        @click="emit('zoom-in')"
      >
        +
      </button>
      <button
        type="button"
        class="er-toolbar__button"
        title="重置布局并居中"
        aria-label="重置布局并居中"
        @click="emit('reset-layout')"
      >
        ⟲
      </button>
    </div>
  </div>
</template>

<style scoped>
.er-toolbar {
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  z-index: 5;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  pointer-events: none;
}

.er-toolbar--panel-open {
  right: calc(min(400px, 100% - 24px) + 24px);
}

@media (max-width: 900px) {
  .er-toolbar--panel-open {
    right: 12px;
  }

  .er-toolbar--panel-open .er-toolbar__group:last-child {
    display: none;
  }
}

.er-toolbar__group {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px;
  border: 1px solid var(--er-card-border);
  border-radius: 8px;
  background: var(--er-panel-bg);
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
  pointer-events: auto;
}

.er-toolbar__group--zoom {
  margin-left: auto;
}

.er-toolbar__button {
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 5px;
  background: transparent;
  color: var(--er-text);
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
}

.er-toolbar__button:hover {
  background: var(--er-header-bg);
  border-color: var(--er-card-border);
}

.er-toolbar__button:focus-visible {
  outline: 2px solid var(--er-line-color);
  outline-offset: 1px;
}

.er-toolbar__scale {
  display: inline-flex;
  min-width: 48px;
  height: 28px;
  align-items: center;
  justify-content: center;
  padding: 0 6px;
  color: var(--er-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.er-toolbar__exit {
  padding: 0 10px;
  font-size: 11px;
  white-space: nowrap;
}

.er-toolbar__create {
  padding: 0 10px;
  border-color: var(--er-line-color);
  color: var(--er-line-color);
  font-size: 11px;
  white-space: nowrap;
}

.er-toolbar__create:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
</style>
