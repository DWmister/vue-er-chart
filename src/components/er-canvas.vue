<script setup lang="ts">
import { computed, ref } from 'vue';
import type {
  ErPosition,
  ErRelationPath,
  ErTable,
  ErTableMetrics,
} from '../core/types';
import ErTableNode from './er-table-node.vue';
import ErRelationLayer from './er-relation-layer.vue';

const props = defineProps<{
  tables: ErTable[];
  positions: Record<string, ErPosition>;
  metrics: Record<string, ErTableMetrics>;
  relationPaths: ErRelationPath[];
  selectedTableId: string | null;
  activeRelationIds: string[];
  editable: boolean;
  showDatabasePrefix: boolean;
  connectedFieldIds: Record<string, string[]>;
  scrollTops: Record<string, number>;
  gridStyle: Record<string, string>;
  worldStyle: Record<string, string>;
  zoomStep: number;
}>();

const emit = defineEmits<{
  (e: 'pan', dx: number, dy: number): void;
  (e: 'zoom', payload: { factor: number; x: number; y: number }): void;
  (e: 'table-drag', payload: { tableId: string; dx: number; dy: number }): void;
  (e: 'table-select', tableId: string): void;
  (e: 'table-edit', tableId: string): void;
  (e: 'table-scroll', payload: { tableId: string; top: number }): void;
  (e: 'relation-select', relationId: string): void;
  (e: 'table-hover', tableId: string | null): void;
  (e: 'relation-hover', relationId: string | null): void;
  (e: 'background-click'): void;
}>();

type DragState =
  | {
      kind: 'pan';
      pointerId: number;
      lastX: number;
      lastY: number;
      moved: boolean;
    }
  | {
      kind: 'table';
      pointerId: number;
      tableId: string;
      lastX: number;
      lastY: number;
      moved: boolean;
    };

const rootRef = ref<HTMLElement | null>(null);
const drag = ref<DragState | null>(null);

const isPanning = computed(() => drag.value?.kind === 'pan');

function capturePointer(event: PointerEvent) {
  const root = rootRef.value;
  if (!root) return;
  try {
    root.setPointerCapture(event.pointerId);
  } catch {
    // 浏览器可能因 pointer 已释放而拒绝 capture，不影响后续事件。
  }
}

function releasePointer(pointerId: number) {
  const root = rootRef.value;
  if (!root) return;
  if (root.hasPointerCapture(pointerId)) {
    root.releasePointerCapture(pointerId);
  }
}

function startDrag(event: PointerEvent, state: DragState) {
  event.preventDefault();
  capturePointer(event);
  drag.value = state;
}

function onBackgroundPointerDown(event: PointerEvent) {
  if (event.button !== 0 && event.button !== 1) return;
  startDrag(event, {
    kind: 'pan',
    pointerId: event.pointerId,
    lastX: event.clientX,
    lastY: event.clientY,
    moved: false,
  });
}

function onTableDragStart(tableId: string, event: PointerEvent) {
  if (event.button !== 0) return;
  startDrag(event, {
    kind: 'table',
    pointerId: event.pointerId,
    tableId,
    lastX: event.clientX,
    lastY: event.clientY,
    moved: false,
  });
}

function onPointerMove(event: PointerEvent) {
  const current = drag.value;
  if (!current || event.pointerId !== current.pointerId) return;

  const dx = event.clientX - current.lastX;
  const dy = event.clientY - current.lastY;

  if (!current.moved && Math.hypot(dx, dy) < 3) return;

  current.moved = true;
  current.lastX = event.clientX;
  current.lastY = event.clientY;

  if (current.kind === 'pan') {
    emit('pan', dx, dy);
    return;
  }

  emit('table-drag', { tableId: current.tableId, dx, dy });
}

function onPointerUp(event: PointerEvent) {
  const current = drag.value;
  if (!current || event.pointerId !== current.pointerId) return;

  if (!current.moved) {
    if (current.kind === 'table') {
      emit('table-select', current.tableId);
    } else {
      emit('background-click');
    }
  }

  releasePointer(event.pointerId);
  drag.value = null;
}

function onPointerCancel(event: PointerEvent) {
  const current = drag.value;
  if (!current || event.pointerId !== current.pointerId) return;
  releasePointer(event.pointerId);
  drag.value = null;
}

function onWheel(event: WheelEvent) {
  event.preventDefault();

  const root = rootRef.value;
  if (!root) return;

  const rect = root.getBoundingClientRect();
  const factor = event.deltaY > 0 ? 1 - props.zoomStep : 1 + props.zoomStep;

  emit('zoom', {
    factor,
    x: event.clientX - rect.left,
    y: event.clientY - rect.top,
  });
}
</script>

<template>
  <div
    ref="rootRef"
    class="er-canvas"
    :class="{ 'er-canvas--panning': isPanning }"
    @pointerdown="onBackgroundPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @wheel.prevent="onWheel"
  >
    <div class="er-canvas__grid" :style="props.gridStyle" aria-hidden="true" />

    <div class="er-canvas__world" :style="props.worldStyle">
      <er-relation-layer
        v-if="props.relationPaths.length > 0"
        :paths="props.relationPaths"
        :active-relation-ids="props.activeRelationIds"
        @select="emit('relation-select', $event)"
        @hover="emit('relation-hover', $event)"
      />

      <er-table-node
        v-for="table in props.tables"
        :key="table.id"
        :table="table"
        :position="props.positions[table.id] ?? { x: 0, y: 0 }"
        :metrics="
          props.metrics[table.id] ?? {
            width: 200,
            height: 72,
            contentHeight: 72,
            bodyHeight: 28,
            scrollable: false,
          }
        "
        :selected="table.id === props.selectedTableId"
        :editable="props.editable"
        :show-database-prefix="props.showDatabasePrefix"
        :connected-field-ids="props.connectedFieldIds[table.id] ?? []"
        :scroll-top="props.scrollTops[table.id] ?? 0"
        @drag-start="onTableDragStart(table.id, $event)"
        @select="emit('table-select', table.id)"
        @edit="emit('table-edit', table.id)"
        @scroll="emit('table-scroll', { tableId: table.id, top: $event })"
        @pointerenter="emit('table-hover', table.id)"
        @pointerleave="emit('table-hover', null)"
      />
    </div>
  </div>
</template>

<style scoped>
.er-canvas {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: var(--er-canvas-bg);
  cursor: grab;
  touch-action: none;
  user-select: none;
  transition: background-color 180ms ease;
}

.er-canvas--panning {
  cursor: grabbing;
}

.er-canvas__grid {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(
    circle,
    var(--er-grid-dot) 1px,
    transparent 1.25px
  );
  opacity: 0.9;
  pointer-events: none;
}

.er-canvas__world {
  position: absolute;
  left: 0;
  top: 0;
  width: 0;
  height: 0;
  transform-origin: 0 0;
  will-change: transform;
}
</style>
