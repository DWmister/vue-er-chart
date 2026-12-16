<script setup lang="ts">
import ErIcon from './er-icon.vue';

defineOptions({ name: 'ErFullscreenButton' });

const props = defineProps<{
  fullscreen: boolean;
}>();

const emit = defineEmits<{
  (e: 'toggle'): void;
}>();

const label = () => (props.fullscreen ? '退出全屏' : '全屏查看');
</script>

<template>
  <button
    type="button"
    class="er-fullscreen-button"
    :title="label()"
    :aria-label="label()"
    :aria-pressed="props.fullscreen"
    @pointerdown.stop
    @wheel.stop
    @click="emit('toggle')"
  >
    <ErIcon :name="props.fullscreen ? 'fullscreen-exit' : 'fullscreen'" />
  </button>
</template>

<style scoped>
.er-fullscreen-button {
  position: absolute;
  right: 16px;
  bottom: 16px;
  z-index: 6;
  display: inline-flex;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid var(--er-panel-border);
  border-radius: 11px;
  background: var(--er-panel-bg);
  box-shadow: var(--er-float-shadow);
  color: var(--er-muted);
  cursor: pointer;
  transition:
    color 140ms ease,
    background-color 140ms ease,
    border-color 140ms ease;
}

.er-fullscreen-button:hover {
  background: var(--er-surface-2);
  color: var(--er-text);
}

.er-fullscreen-button:focus-visible {
  outline: 2px solid var(--er-focus);
  outline-offset: 2px;
}

.er-fullscreen-button svg {
  display: block;
  width: 17px;
  height: 17px;
}
</style>
