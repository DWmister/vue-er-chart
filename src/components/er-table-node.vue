<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import type { ErPosition, ErTable, ErTableMetrics } from '../core/types';
import { getTableDisplayName, getTableDisplayNameParts } from '../core/model';
import ErIcon from './er-icon.vue';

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

const nameParts = computed(() =>
  getTableDisplayNameParts(props.table, props.showDatabasePrefix),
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
    role="group"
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
        <span class="er-table__name" :title="displayName">
          <span v-if="nameParts.databasePrefix" class="er-table__db">
            {{ nameParts.databasePrefix }}
          </span>
          <span class="er-table__name-main">{{ nameParts.name }}</span>
        </span>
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
        <ErIcon name="pencil" />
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
  top: 0;
  left: 0;
  z-index: 1;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  overflow: hidden;
  border: 1px solid var(--er-card-border);
  border-radius: 11px;
  background: var(--er-card-bg);
  box-shadow: var(--er-card-shadow);
  color: var(--er-text);
  user-select: none;
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease,
    background-color 160ms ease;
}

.er-table:hover {
  border-color: var(--er-card-border-hover);
  box-shadow: var(--er-card-shadow-hover);
}

.er-table--selected {
  border-color: var(--er-line-color);
  box-shadow:
    0 0 0 2px var(--er-selection-ring),
    var(--er-card-shadow-selected);
}

.er-table:focus-visible {
  outline: 2px solid var(--er-focus);
  outline-offset: 2px;
}

.er-table__header {
  display: flex;
  flex: 0 0 48px;
  height: 48px;
  align-items: center;
  gap: 8px;
  padding: 0 8px 0 12px;
  border-bottom: 1px solid var(--er-header-border);
  background: var(--er-header-bg);
  cursor: move;
}

.er-table__title {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
}

.er-table__name {
  display: flex;
  min-width: 0;
  align-items: baseline;
  overflow: hidden;
  color: var(--er-text);
  font-size: 13px;
  font-weight: 650;
  letter-spacing: -0.01em;
  line-height: 1.25;
  white-space: nowrap;
}

.er-table__db {
  flex: 0 0 auto;
  color: var(--er-muted);
  font-weight: 500;
}

.er-table__name-main {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-table__description {
  overflow: hidden;
  color: var(--er-muted);
  font-size: 11px;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-table__edit {
  display: inline-flex;
  flex: 0 0 auto;
  width: 26px;
  height: 26px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 7px;
  background: transparent;
  color: var(--er-muted);
  opacity: 0;
  pointer-events: none;
  transition:
    opacity 140ms ease,
    background-color 140ms ease,
    color 140ms ease,
    border-color 140ms ease;
}

.er-table:hover .er-table__edit,
.er-table--selected .er-table__edit,
.er-table:focus-within .er-table__edit {
  opacity: 1;
  pointer-events: auto;
}

.er-table__edit:hover {
  border-color: var(--er-panel-border);
  background: var(--er-card-bg);
  color: var(--er-line-color);
}

.er-table__edit:focus-visible {
  outline: 2px solid var(--er-focus);
  outline-offset: 1px;
}

.er-table__edit svg {
  width: 14px;
  height: 14px;
}

.er-table__body {
  flex: 1;
  min-height: 0;
  padding: 8px;
  overflow-y: hidden;
  overscroll-behavior: contain;
  scrollbar-width: none;
}

.er-table__body--scrollable {
  overflow-y: auto;
  scrollbar-color: var(--er-card-border) transparent;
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
  position: relative;
  display: flex;
  height: 30px;
  align-items: center;
  justify-content: space-between;
  box-sizing: border-box;
  gap: 8px;
  padding: 0 8px;
  color: var(--er-muted);
  font-size: 12px;
  transition: color 140ms ease;
}

.er-table__field::before {
  position: absolute;
  inset: 1px 0;
  z-index: 0;
  border-radius: 6px;
  background-color: transparent;
  content: '';
  pointer-events: none;
  transition:
    background-color 140ms ease,
    box-shadow 140ms ease;
}

.er-table__field + .er-table__field::after {
  position: absolute;
  top: 0;
  right: 8px;
  left: 8px;
  z-index: 2;
  height: 1px;
  background: var(--er-row-divider);
  content: '';
  pointer-events: none;
}

.er-table__field > * {
  position: relative;
  z-index: 1;
}

.er-table__field:hover::before {
  background: var(--er-surface-2);
}

.er-table__field--connected::before {
  background: var(--er-connected-bg);
  box-shadow: inset 2px 0 0 var(--er-line-color);
}

.er-table__field--connected:hover::before {
  background: var(--er-connected-bg-strong);
}

.er-table__field--connected .er-table__field-name {
  color: var(--er-text);
  font-weight: 600;
}

.er-table__field-main {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 7px;
}

.er-table__field-name {
  overflow: hidden;
  color: var(--er-text-2);
  font-family: var(--er-font-mono);
  font-size: 12px;
  font-weight: 500;
  letter-spacing: -0.015em;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-table__field-description {
  overflow: hidden;
  color: var(--er-muted);
  font-size: 10.5px;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.er-table__badges {
  display: inline-flex;
  flex: 0 0 auto;
  gap: 4px;
}

.er-table__badge {
  display: inline-flex;
  height: 18px;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
  border-radius: 5px;
  font-family: var(--er-font-mono);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 1;
}

.er-table__badge--pk {
  background: var(--er-pk-bg);
  color: var(--er-pk-ink);
}

.er-table__badge--fk {
  background: var(--er-fk-bg);
  color: var(--er-fk-ink);
}

.er-table__empty {
  padding: 6px;
  color: var(--er-muted);
  font-size: 11px;
}
</style>
