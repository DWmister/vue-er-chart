<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

defineOptions({ name: 'ErChartWrapper' });

const props = withDefaults(
  defineProps<{
    width?: string | number;
    height?: string | number;
    background?: string;
  }>(),
  {
    width: '100%',
    height: '100%',
    background: 'transparent',
  },
);

const emit = defineEmits<{
  (e: 'resize', width: number, height: number): void;
}>();

const container = ref<HTMLElement | null>(null);

const style = computed(() => ({
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
  background: props.background,
}));

function resize() {
  if (!container.value) return;
  emit('resize', container.value.clientWidth, container.value.clientHeight);
}

let observer: ResizeObserver | null = null;

onMounted(() => {
  resize();
  observer = new ResizeObserver(resize);
  if (container.value) observer.observe(container.value);
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

defineExpose({ $dom: container });
</script>

<template>
  <div ref="container" class="er-chart-wrapper" :style="style">
    <slot />
  </div>
</template>

<style scoped>
.er-chart-wrapper {
  position: relative;
}
</style>
