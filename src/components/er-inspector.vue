<script setup lang="ts">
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
        ×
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
  top: 12px;
  right: 12px;
  bottom: 12px;
  z-index: 20;
  display: flex;
  width: min(400px, calc(100% - 24px));
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--er-card-border);
  border-radius: 10px;
  background: var(--er-panel-bg);
  box-shadow: 0 16px 40px rgba(15, 23, 42, 0.22);
  color: var(--er-text);
}

.er-inspector__header {
  display: flex;
  flex: 0 0 48px;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px 0 16px;
  border-bottom: 1px solid var(--er-card-border);
}

.er-inspector__heading {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 8px;
}

.er-inspector__title {
  font-size: 14px;
  font-weight: 700;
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
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  border: 1px solid transparent;
  border-radius: 5px;
  background: transparent;
  color: var(--er-muted);
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}

.er-inspector__close:hover {
  background: var(--er-header-bg);
  border-color: var(--er-card-border);
  color: var(--er-text);
}

.er-inspector__close:focus-visible {
  outline: 2px solid var(--er-line-color);
  outline-offset: 1px;
}

.er-inspector__body {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
}
</style>
