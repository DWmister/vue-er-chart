<script setup lang="ts">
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
    @pointerdown.stop
    @wheel.stop
    @click="emit('toggle')"
  >
    <svg
      v-if="!props.fullscreen"
      class="er-fullscreen-button__icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M6 2H2v4" />
      <path d="M10 2h4v4" />
      <path d="M14 10v4h-4" />
      <path d="M6 14H2v-4" />
    </svg>
    <svg
      v-else
      class="er-fullscreen-button__icon"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      stroke-width="1.5"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M2 6h4V2" />
      <path d="M14 6h-4V2" />
      <path d="M14 10h-4v4" />
      <path d="M2 10h4v4" />
    </svg>
  </button>
</template>

<style scoped>
.er-fullscreen-button {
  position: absolute;
  right: 12px;
  bottom: 12px;
  z-index: 6;
  display: inline-flex;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid var(--er-card-border);
  border-radius: 8px;
  background: var(--er-panel-bg);
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.1);
  color: var(--er-muted);
  cursor: pointer;
  transition:
    color 120ms ease,
    background-color 120ms ease,
    border-color 120ms ease;
}

.er-fullscreen-button:hover {
  background: var(--er-header-bg);
  color: var(--er-text);
}

.er-fullscreen-button:focus-visible {
  outline: 2px solid var(--er-line-color);
  outline-offset: 1px;
}

.er-fullscreen-button__icon {
  display: block;
  width: 16px;
  height: 16px;
}
</style>
