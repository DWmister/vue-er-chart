<script setup lang="ts">
import ErIcon from './er-icon.vue';

defineOptions({ name: 'ErChartEmpty' });

const props = withDefaults(
  defineProps<{
    title?: string;
    description?: string;
    actionText?: string;
  }>(),
  {
    title: '暂无数据',
    description: '',
    actionText: '',
  },
);

const emit = defineEmits<{
  (e: 'action'): void;
}>();
</script>

<template>
  <div class="er-chart-empty">
    <svg
      class="er-chart-empty__icon"
      viewBox="0 0 180 112"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="14"
        y="16"
        width="64"
        height="80"
        rx="10"
        fill="var(--er-card-bg)"
        stroke="var(--er-panel-border)"
      />
      <path d="M14 36h64" stroke="var(--er-panel-border)" />
      <circle cx="25" cy="26" r="3" fill="var(--er-line-color)" opacity="0.8" />
      <path
        d="M34 27h24"
        stroke="var(--er-muted)"
        stroke-width="2.4"
        stroke-linecap="round"
        opacity="0.5"
      />
      <path
        d="M26 50h27M26 64h34M26 78h20"
        stroke="var(--er-muted)"
        stroke-width="4"
        stroke-linecap="round"
        opacity="0.25"
      />
      <rect
        x="102"
        y="28"
        width="64"
        height="68"
        rx="10"
        fill="var(--er-card-bg)"
        stroke="var(--er-panel-border)"
      />
      <path d="M102 48h64" stroke="var(--er-panel-border)" />
      <circle cx="113" cy="38" r="3" fill="var(--er-muted)" opacity="0.55" />
      <path
        d="M122 39h24"
        stroke="var(--er-muted)"
        stroke-width="2.4"
        stroke-linecap="round"
        opacity="0.45"
      />
      <path
        d="M114 61h29M114 75h22"
        stroke="var(--er-muted)"
        stroke-width="4"
        stroke-linecap="round"
        opacity="0.25"
      />
      <path
        d="M78 58c13 0 12-19 24-19"
        stroke="var(--er-line-color)"
        stroke-width="2"
        stroke-dasharray="4 4"
        stroke-linecap="round"
      />
      <path
        d="m95.5 37.2 6.7 1.8-3.8 5.7"
        stroke="var(--er-line-color)"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>

    <div class="er-chart-empty__title">{{ props.title }}</div>
    <p v-if="props.description" class="er-chart-empty__text">
      {{ props.description }}
    </p>

    <button
      v-if="props.actionText"
      type="button"
      class="er-button er-button--primary er-chart-empty__action"
      @click="emit('action')"
    >
      <ErIcon name="plus" />
      <span>{{ props.actionText }}</span>
    </button>
  </div>
</template>

<style scoped>
.er-chart-empty {
  display: flex;
  width: min(360px, 100%);
  flex-direction: column;
  align-items: center;
  box-sizing: border-box;
  padding: 28px 30px 26px;
  border: 1px solid var(--er-panel-border);
  border-radius: 18px;
  background: var(--er-panel-bg);
  box-shadow: var(--er-float-shadow);
  color: var(--er-text);
  line-height: 1.5;
  text-align: center;
  pointer-events: auto;
}

.er-chart-empty__icon {
  width: 176px;
  max-width: 74%;
  height: auto;
  margin-bottom: 9px;
}

.er-chart-empty__title {
  color: var(--er-text);
  font-size: 17px;
  font-weight: 650;
  letter-spacing: -0.015em;
  line-height: 1.35;
}

.er-chart-empty__text {
  margin: 6px 0 0;
  color: var(--er-muted);
  font-size: 11.5px;
  line-height: 1.65;
}

.er-chart-empty__action {
  margin-top: 16px;
}

@media (max-width: 420px) {
  .er-chart-empty {
    padding: 22px 20px 20px;
  }

  .er-chart-empty__icon {
    width: 150px;
  }
}
</style>
