<script setup lang="ts">
import ErIcon from './er-icon.vue';

const props = defineProps<{
  percent: number;
  editable: boolean;
  hasPanel: boolean;
  hasTables: boolean;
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
    <div
      v-if="props.editable"
      class="er-toolbar__group er-toolbar__group--actions"
    >
      <button
        type="button"
        class="er-button er-button--primary"
        title="新增表"
        aria-label="新增表"
        :disabled="props.hasPanel"
        @click="emit('create-table')"
      >
        <ErIcon name="plus" />
        <span class="er-toolbar__label">新增表</span>
      </button>
      <button
        type="button"
        class="er-button er-button--soft"
        title="新增关系（至少两张表）"
        aria-label="新增关系"
        :disabled="props.hasPanel || !props.canCreateRelation"
        @click="emit('create-relation')"
      >
        <ErIcon name="link" />
        <span class="er-toolbar__label">新增关系</span>
      </button>
      <span class="er-toolbar__divider" aria-hidden="true" />
      <button
        type="button"
        class="er-button er-button--quiet"
        title="退出编辑"
        aria-label="退出编辑"
        @click="emit('exit-edit')"
      >
        <ErIcon name="exit" />
        <span class="er-toolbar__label">退出编辑</span>
      </button>
    </div>

    <div
      v-if="props.hasTables"
      class="er-toolbar__group er-toolbar__group--zoom"
    >
      <button
        type="button"
        class="er-button er-button--quiet er-button--icon"
        title="缩小"
        aria-label="缩小"
        @click="emit('zoom-out')"
      >
        <ErIcon name="minus" />
      </button>
      <span class="er-toolbar__scale">{{ props.percent }}%</span>
      <button
        type="button"
        class="er-button er-button--quiet er-button--icon"
        title="放大"
        aria-label="放大"
        @click="emit('zoom-in')"
      >
        <ErIcon name="plus" />
      </button>
      <span class="er-toolbar__divider" aria-hidden="true" />
      <button
        type="button"
        class="er-button er-button--quiet er-button--icon"
        title="重置布局并居中"
        aria-label="重置布局并居中"
        @click="emit('reset-layout')"
      >
        <ErIcon name="fit" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.er-toolbar {
  position: absolute;
  top: 16px;
  right: 16px;
  left: 16px;
  z-index: 5;
  display: flex;
  gap: 8px;
  pointer-events: none;
}

.er-toolbar--panel-open {
  right: calc(var(--er-panel-width, 388px) + 32px);
}

@media (max-width: 900px) {
  .er-toolbar--panel-open {
    right: 16px;
  }

  .er-toolbar--panel-open .er-toolbar__group--zoom {
    display: none;
  }
}

@media (max-width: 720px) {
  .er-toolbar__group--actions .er-button {
    width: 32px;
    padding: 0;
  }

  .er-toolbar__group--actions .er-toolbar__label {
    display: none;
  }
}

.er-toolbar__group {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  border: 1px solid var(--er-panel-border);
  border-radius: 12px;
  background: var(--er-panel-bg);
  box-shadow: var(--er-float-shadow);
  pointer-events: auto;
  transition:
    background-color 160ms ease,
    border-color 160ms ease;
}

.er-toolbar__group--actions .er-button {
  padding: 0 10px;
}

.er-toolbar__group .er-button svg {
  width: 15px;
  height: 15px;
}

.er-toolbar__group--zoom {
  margin-left: auto;
}

.er-toolbar__divider {
  width: 1px;
  height: 16px;
  margin: 0 3px;
  background: var(--er-panel-border);
}

.er-toolbar__scale {
  display: inline-flex;
  min-width: 46px;
  height: 32px;
  align-items: center;
  justify-content: center;
  color: var(--er-text-2);
  font-family: var(--er-font-mono);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  font-weight: 500;
  line-height: 1;
}
</style>
