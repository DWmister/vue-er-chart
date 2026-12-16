<script setup lang="ts">
import { onMounted, ref } from 'vue';

defineOptions({ name: 'ErConfirm' });

const props = withDefaults(
  defineProps<{
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    danger?: boolean;
  }>(),
  {
    confirmText: '确定',
    cancelText: '取消',
    danger: true,
  },
);

const emit = defineEmits<{
  (e: 'confirm'): void;
  (e: 'cancel'): void;
}>();

const cancelRef = ref<HTMLButtonElement | null>(null);

onMounted(() => {
  cancelRef.value?.focus();
});
</script>

<template>
  <div
    class="er-confirm"
    role="presentation"
    @pointerdown.stop
    @wheel.stop
    @keydown.esc.stop="emit('cancel')"
  >
    <section
      class="er-confirm__dialog"
      role="alertdialog"
      aria-modal="true"
      :aria-label="props.title"
      tabindex="-1"
    >
      <h3 class="er-confirm__title">{{ props.title }}</h3>
      <p class="er-confirm__message">{{ props.message }}</p>
      <footer class="er-confirm__footer">
        <button
          ref="cancelRef"
          type="button"
          class="er-button"
          @click="emit('cancel')"
        >
          {{ props.cancelText }}
        </button>
        <button
          type="button"
          class="er-button"
          :class="props.danger ? 'er-button--danger' : 'er-button--primary'"
          @click="emit('confirm')"
        >
          {{ props.confirmText }}
        </button>
      </footer>
    </section>
  </div>
</template>

<style scoped>
.er-confirm {
  position: absolute;
  inset: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: var(--er-scrim);
  backdrop-filter: blur(3px);
}

.er-confirm__dialog {
  width: min(360px, 100%);
  padding: 20px;
  border: 1px solid var(--er-panel-border);
  border-radius: 14px;
  background: var(--er-panel-bg);
  box-shadow: var(--er-panel-shadow);
  color: var(--er-text);
}

.er-confirm__title {
  margin: 0 0 8px;
  color: var(--er-text);
  font-size: 15px;
  font-weight: 650;
  letter-spacing: -0.01em;
}

.er-confirm__message {
  margin: 0;
  color: var(--er-muted);
  font-size: 12px;
  line-height: 1.65;
  white-space: pre-wrap;
}

.er-confirm__footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  gap: 8px;
}
</style>
