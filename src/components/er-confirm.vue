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
          class="er-confirm__button"
          @click="emit('cancel')"
        >
          {{ props.cancelText }}
        </button>
        <button
          type="button"
          class="er-confirm__button"
          :class="
            props.danger
              ? 'er-confirm__button--danger'
              : 'er-confirm__button--primary'
          "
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
  background: rgba(15, 23, 42, 0.35);
}

.er-confirm__dialog {
  width: min(360px, 100%);
  padding: 20px;
  border: 1px solid var(--er-card-border);
  border-radius: 10px;
  background: var(--er-panel-bg);
  box-shadow: 0 20px 48px rgba(15, 23, 42, 0.28);
  color: var(--er-text);
}

.er-confirm__title {
  margin: 0 0 8px;
  font-size: 15px;
  font-weight: 700;
}

.er-confirm__message {
  margin: 0;
  color: var(--er-muted);
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.er-confirm__footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
  gap: 8px;
}

.er-confirm__button {
  height: 30px;
  padding: 0 14px;
  border: 1px solid var(--er-card-border);
  border-radius: 5px;
  background: transparent;
  color: var(--er-text);
  font-size: 12px;
  cursor: pointer;
}

.er-confirm__button:hover {
  background: var(--er-header-bg);
}

.er-confirm__button:focus-visible {
  outline: 2px solid var(--er-line-color);
  outline-offset: 1px;
}

.er-confirm__button--danger {
  border-color: transparent;
  background: var(--er-danger);
  color: #ffffff;
}

.er-confirm__button--danger:hover {
  background: #b42318;
}

.er-confirm__button--primary {
  border-color: transparent;
  background: var(--er-primary);
  color: #ffffff;
}

.er-confirm__button--primary:hover {
  background: #1d4ed8;
}
</style>
