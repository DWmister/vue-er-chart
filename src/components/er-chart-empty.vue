<script setup lang="ts">
defineOptions({ name: 'ErChartEmpty' });

const props = withDefaults(defineProps<{ text?: string }>(), { text: '' });
</script>

<template>
  <div class="er-chart-empty">
    <svg
      class="er-chart-empty__icon"
      viewBox="0 0 120 96"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="18"
        y="18"
        width="84"
        height="56"
        rx="8"
        fill="currentColor"
        opacity="0.08"
      />
      <path
        d="M28 64h64"
        stroke="currentColor"
        stroke-width="4"
        stroke-linecap="round"
        opacity="0.28"
      />
      <path
        d="M36 54V42M52 54V34M68 54V46M84 54V30"
        stroke="currentColor"
        stroke-width="6"
        stroke-linecap="round"
        opacity="0.52"
      />
      <path
        d="M42 80h36"
        stroke="currentColor"
        stroke-width="4"
        stroke-linecap="round"
        opacity="0.18"
      />
    </svg>
    <div class="er-chart-empty__text">
      <slot>{{ props.text }}</slot>
    </div>
  </div>
</template>

<style scoped>
.er-chart-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  padding: 12px 0;
  color: #999;
  line-height: 2;
}

.er-chart-empty__icon {
  width: 120px;
  max-width: 48%;
  height: auto;
  margin-bottom: 4px;
}

.er-chart-empty__text {
  text-align: center;
}
</style>
