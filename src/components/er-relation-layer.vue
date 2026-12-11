<script setup lang="ts">
import { computed } from 'vue';
import type { ErRelationPath } from '../core/types';

const props = defineProps<{
  paths: ErRelationPath[];
  selectedRelationId: string | null;
  lineColor: string;
}>();

const emit = defineEmits<{
  (e: 'select', relationId: string): void;
}>();

const box = computed(() => {
  if (props.paths.length === 0) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  props.paths.forEach((path) => {
    minX = Math.min(minX, path.bbox.x);
    minY = Math.min(minY, path.bbox.y);
    maxX = Math.max(maxX, path.bbox.x + path.bbox.width);
    maxY = Math.max(maxY, path.bbox.y + path.bbox.height);
  });

  const padding = 8;
  return {
    x: minX - padding,
    y: minY - padding,
    width: Math.max(maxX - minX + padding * 2, 1),
    height: Math.max(maxY - minY + padding * 2, 1),
  };
});

const viewBox = computed(
  () => `${box.value.x} ${box.value.y} ${box.value.width} ${box.value.height}`,
);

const layerStyle = computed<Record<string, string>>(() => ({
  left: `${box.value.x}px`,
  top: `${box.value.y}px`,
  width: `${box.value.width}px`,
  height: `${box.value.height}px`,
}));
</script>

<template>
  <svg
    class="er-relation-layer"
    :viewBox="viewBox"
    :style="layerStyle"
    aria-hidden="true"
  >
    <g
      v-for="path in props.paths"
      :key="path.id"
      class="er-relation"
      :class="{ 'er-relation--selected': path.id === props.selectedRelationId }"
    >
      <path
        class="er-relation__hit"
        :d="path.d"
        @pointerdown.stop
        @click.stop="emit('select', path.id)"
      />
      <path class="er-relation__line" :d="path.d" />
      <polygon
        class="er-relation__arrow"
        :points="path.arrowPoints"
        :fill="props.lineColor"
      />
    </g>
  </svg>
</template>

<style scoped>
.er-relation-layer {
  position: absolute;
  overflow: visible;
  pointer-events: none;
}

.er-relation__hit {
  fill: none;
  stroke: transparent;
  stroke-width: 16;
  vector-effect: non-scaling-stroke;
  pointer-events: stroke;
  cursor: pointer;
}

.er-relation__line {
  fill: none;
  stroke: var(--er-line-color);
  stroke-width: 2;
  stroke-dasharray: 8 5;
  vector-effect: non-scaling-stroke;
  pointer-events: none;
  animation: er-relation-flow 1s linear infinite;
}

.er-relation__arrow {
  pointer-events: none;
}

.er-relation--selected .er-relation__line {
  stroke-width: 3;
  stroke-dasharray: none;
  animation: none;
}

@keyframes er-relation-flow {
  to {
    stroke-dashoffset: -13;
  }
}

@media (prefers-reduced-motion: reduce) {
  .er-relation__line {
    animation: none;
  }
}
</style>
