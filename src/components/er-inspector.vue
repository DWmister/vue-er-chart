<script setup lang="ts">
import ErIcon from './er-icon.vue';

defineOptions({ name: 'ErInspector' });

const props = defineProps<{
  title: string;
  subtitle?: string;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

function onClose() {
  emit('close');
}
</script>

<template>
  <aside
    class="er-inspector"
    role="dialog"
    aria-modal="false"
    :aria-label="props.title"
    @pointerdown.stop
    @keydown.esc.stop="onClose"
  >
    <header class="er-inspector__header">
      <div class="er-inspector__heading">
        <strong class="er-inspector__title">{{ props.title }}</strong>
        <span v-if="props.subtitle" class="er-inspector__subtitle">{{
          props.subtitle
        }}</span>
      </div>
      <button
        type="button"
        class="er-inspector__close"
        title="关闭"
        aria-label="关闭"
        @click="onClose"
      >
        <ErIcon name="close" />
      </button>
    </header>

    <div class="er-inspector__body" @wheel.stop>
      <slot />
    </div>
  </aside>
</template>

<style scoped>
.er-inspector {
  position: absolute;
  top: 16px;
  right: 16px;
  bottom: 16px;
  z-index: 20;
  display: flex;
  width: var(--er-panel-width, min(388px, calc(100% - 32px)));
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--er-panel-border);
  border-radius: 14px;
  background: var(--er-panel-bg);
  box-shadow: var(--er-panel-shadow);
  color: var(--er-text);
}

.er-inspector__header {
  display: flex;
  flex: 0 0 56px;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px 0 18px;
  border-bottom: 1px solid var(--er-panel-border);
}

.er-inspector__heading {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 9px;
}

.er-inspector__title {
  color: var(--er-text);
  font-size: 14px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.er-inspector__subtitle {
  overflow: hidden;
  color: var(--er-muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-inspector__close {
  display: inline-flex;
  width: 30px;
  height: 30px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--er-muted);
  cursor: pointer;
  transition:
    background-color 140ms ease,
    border-color 140ms ease,
    color 140ms ease;
}

.er-inspector__close:hover {
  border-color: var(--er-panel-border);
  background: var(--er-surface-2);
  color: var(--er-text);
}

.er-inspector__close:focus-visible {
  outline: 2px solid var(--er-focus);
  outline-offset: 1px;
}

.er-inspector__close svg {
  display: block;
  width: 16px;
  height: 16px;
}

.er-inspector__body {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
}
</style>
