<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { ErPosition, ErTable, ErTableMetrics } from '../core/types';
import { getTableDisplayName } from '../core/model';

const props = defineProps<{
  table: ErTable;
  position: ErPosition;
  metrics: ErTableMetrics;
  selected: boolean;
  editable: boolean;
  showDatabasePrefix: boolean;
  connectedFieldIds: string[];
  scrollTop: number;
}>();

const emit = defineEmits<{
  (e: 'drag-start', event: PointerEvent): void;
  (e: 'select'): void;
  (e: 'edit'): void;
  (e: 'scroll', top: number): void;
}>();

const bodyRef = ref<HTMLElement | null>(null);

const displayName = computed(() =>
  getTableDisplayName(props.table, props.showDatabasePrefix),
);

const tableStyle = computed<Record<string, string>>(() => ({
  transform: `translate3d(${props.position.x}px, ${props.position.y}px, 0)`,
  width: `${props.metrics.width}px`,
  height: `${props.metrics.height}px`,
}));

const ariaLabel = computed(() => {
  const description = props.table.description
    ? `，${props.table.description}`
    : '';
  const action = props.editable ? '，回车编辑' : '';
  return `表 ${displayName.value}${description}${action}`;
});

const connectedFields = computed(() => new Set(props.connectedFieldIds));

function isConnected(fieldId: string): boolean {
  return connectedFields.value.has(fieldId);
}

function onEdit() {
  if (!props.editable) return;
  emit('edit');
}

function onDoubleClick() {
  onEdit();
}

function onScroll(event: Event) {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) return;
  emit('scroll', target.scrollTop);
}

watch(
  () => props.scrollTop,
  (value) => {
    const element = bodyRef.value;
    if (element && element.scrollTop !== value) {
      element.scrollTop = value;
    }
  },
);

onMounted(() => {
  const element = bodyRef.value;
  if (element && element.scrollTop !== props.scrollTop) {
    element.scrollTop = props.scrollTop;
  }
});
</script>

<template>
  <div
    class="er-table"
    :class="{ 'er-table--selected': props.selected }"
    :style="tableStyle"
    :data-table-id="props.table.id"
    :role="'group'"
    :tabindex="props.editable ? 0 : undefined"
    :aria-label="ariaLabel"
    @pointerdown.stop
    @click.stop="emit('select')"
    @dblclick.stop="onDoubleClick"
    @keydown.enter.stop="onEdit"
  >
    <div
      class="er-table__header"
      @pointerdown.stop="emit('drag-start', $event)"
    >
      <div class="er-table__title">
        <span class="er-table__name" :title="displayName">{{
          displayName
        }}</span>
        <span
          v-if="props.table.description"
          class="er-table__description"
          :title="props.table.description"
        >
          {{ props.table.description }}
        </span>
      </div>
      <button
        v-if="props.editable"
        type="button"
        class="er-table__edit"
        title="编辑表"
        aria-label="编辑表"
        @pointerdown.stop
        @click.stop="emit('edit')"
      >
        编辑
      </button>
    </div>

    <div
      ref="bodyRef"
      class="er-table__body"
      :class="{ 'er-table__body--scrollable': props.metrics.scrollable }"
      @scroll="onScroll"
      @wheel.stop
    >
      <div v-if="props.table.fields.length === 0" class="er-table__empty">
        暂无字段
      </div>
      <div
        v-for="field in props.table.fields"
        :key="field.id"
        class="er-table__field"
        :class="{
          'er-table__field--pk': field.isPrimary,
          'er-table__field--fk': field.isForeign,
          'er-table__field--connected': isConnected(field.id),
        }"
      >
        <span class="er-table__field-main">
          <span class="er-table__field-name" :title="field.name">{{
            field.name
          }}</span>
          <span
            v-if="field.description"
            class="er-table__field-description"
            :title="field.description"
          >
            {{ field.description }}
          </span>
        </span>
        <span
          v-if="field.isPrimary || field.isForeign"
          class="er-table__badges"
        >
          <span
            v-if="field.isPrimary"
            class="er-table__badge er-table__badge--pk"
            >PK</span
          >
          <span
            v-if="field.isForeign"
            class="er-table__badge er-table__badge--fk"
            >FK</span
          >
        </span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.er-table {
  position: absolute;
  left: 0;
  top: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: hidden;
  border: 1px solid var(--er-card-border);
  border-radius: 8px;
  background: var(--er-card-bg);
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.08);
  color: var(--er-text);
  user-select: none;
}

.er-table--selected {
  border-color: var(--er-line-color);
  outline: 2px solid var(--er-line-color);
  outline-offset: 1px;
  box-shadow: 0 6px 16px rgba(52, 152, 219, 0.2);
}

.er-table__header {
  display: flex;
  flex: 0 0 44px;
  align-items: center;
  height: 44px;
  padding: 0 8px 0 12px;
  border-bottom: 1px solid var(--er-card-border);
  background: var(--er-header-bg);
  gap: 8px;
  cursor: move;
}

.er-table__title {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 1px;
  line-height: 1.25;
}

.er-table__edit {
  flex: 0 0 auto;
  height: 24px;
  padding: 0 8px;
  border: 1px solid var(--er-card-border);
  border-radius: 4px;
  background: var(--er-card-bg);
  color: var(--er-muted);
  font-size: 10px;
  cursor: pointer;
}

.er-table__edit:hover {
  border-color: var(--er-line-color);
  color: var(--er-line-color);
}

.er-table__edit:focus-visible {
  outline: 2px solid var(--er-line-color);
  outline-offset: 1px;
}

.er-table__name {
  overflow: hidden;
  color: var(--er-text);
  font-size: 13px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-table__description {
  overflow: hidden;
  color: var(--er-muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-table__body {
  flex: 1;
  min-height: 0;
  padding: 8px 12px;
  overflow-y: hidden;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.er-table__body--scrollable {
  overflow-y: auto;
  scrollbar-width: thin;
}

.er-table__body::-webkit-scrollbar {
  display: none;
  width: 0;
  height: 0;
}

.er-table__body--scrollable::-webkit-scrollbar {
  display: block;
  width: 6px;
}

.er-table__body--scrollable::-webkit-scrollbar-thumb {
  border-radius: 3px;
  background: var(--er-card-border);
}

.er-table__field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-sizing: border-box;
  height: 28px;
  padding: 0 6px;
  border-radius: 4px;
  color: var(--er-muted);
  font-size: 11.5px;
  gap: 8px;
}

.er-table__field--connected {
  background: var(--er-connected-bg);
  box-shadow: inset 2px 0 var(--er-line-color);
  color: var(--er-text);
  font-weight: 600;
}

.er-table__field-main {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 6px;
}

.er-table__field-name {
  overflow: hidden;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 11.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-table__field-description {
  overflow: hidden;
  color: var(--er-muted);
  font-size: 10.5px;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-table__badges {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 4px;
}

.er-table__badge {
  height: 14px;
  padding: 0 4px;
  border-radius: 3px;
  font-size: 9px;
  font-weight: 700;
  line-height: 14px;
}

.er-table__badge--pk {
  background: #d97706;
  color: #fff7ed;
}

.er-table__badge--fk {
  background: #0f766e;
  color: #ecfeff;
}

.er-table__empty {
  padding: 6px;
  color: var(--er-muted);
  font-size: 11px;
}
</style>
