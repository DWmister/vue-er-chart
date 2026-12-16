<script setup lang="ts">
import { computed } from 'vue';
import type { ErRelationPath } from '../core/types';

const props = defineProps<{
  paths: ErRelationPath[];
  activeRelationIds: string[];
}>();

const emit = defineEmits<{
  (e: 'select', relationId: string): void;
  (e: 'hover', relationId: string | null): void;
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

const activeIds = computed(() => new Set(props.activeRelationIds));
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
      :class="{
        'er-relation--active': activeIds.has(path.id),
        'er-relation--dim': activeIds.size > 0 && !activeIds.has(path.id),
      }"
    >
      <path
        class="er-relation__hit"
        :d="path.d"
        @pointerdown.stop
        @pointerenter="emit('hover', path.id)"
        @pointerleave="emit('hover', null)"
        @click.stop="emit('select', path.id)"
      />
      <path class="er-relation__line" :d="path.d" />
      <polygon class="er-relation__arrow" :points="path.arrowPoints" />
    </g>
  </svg>
</template>

<style scoped>
.er-relation-layer {
  position: absolute;
  z-index: 0;
  overflow: visible;
  pointer-events: none;
}

.er-relation__hit {
  fill: none;
  stroke: transparent;
  stroke-width: 18;
  vector-effect: non-scaling-stroke;
  pointer-events: stroke;
  cursor: pointer;
}

.er-relation__line {
  fill: none;
  stroke: var(--er-rel-line);
  stroke-width: 1.6;
  stroke-dasharray: 6 5;
  stroke-linecap: round;
  opacity: 0.94;
  pointer-events: none;
  transition:
    opacity 160ms ease,
    stroke 160ms ease,
    stroke-width 160ms ease;
}

.er-relation__arrow {
  fill: var(--er-rel-line);
  opacity: 0.94;
  pointer-events: none;
  transition:
    opacity 160ms ease,
    fill 160ms ease;
}

.er-relation--dim .er-relation__line {
  opacity: 0.16;
}

.er-relation--dim .er-relation__arrow {
  opacity: 0.16;
}

.er-relation--active .er-relation__line {
  stroke: var(--er-line-color);
  stroke-width: 2.2;
  stroke-dasharray: none;
  opacity: 1;
}

.er-relation--active .er-relation__arrow {
  fill: var(--er-line-color);
  opacity: 1;
}
</style>
