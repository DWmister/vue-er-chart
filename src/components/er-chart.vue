<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type {
  ErChangeAction,
  ErChangePayload,
  ErChartProps,
  ErDiagramData,
  ErFieldDraftPatch,
  ErRelationDraftPatch,
  ErTableDraftPatch,
} from '../core/types';
import { cloneData, getTableRelationIds } from '../core/model';
import { useErCanvas } from '../composables/use-er-canvas';
import { useErDiagram } from '../composables/use-er-diagram';
import { useErEditor } from '../composables/use-er-editor';
import { useErFullscreen } from '../composables/use-er-fullscreen';
import ErCanvas from './er-canvas.vue';
import ErToolbar from './er-toolbar.vue';
import ErFullscreenButton from './er-fullscreen-button.vue';
import ErInspector from './er-inspector.vue';
import ErTableEditor from './er-table-editor.vue';
import ErRelationEditor from './er-relation-editor.vue';
import ErConfirm from './er-confirm.vue';
import ErChartEmpty from './er-chart-empty.vue';
import ErChartWrapper from './er-chart-wrapper.vue';
import '../styles/er-chart.css';

defineOptions({ name: 'ErChart' });

const props = withDefaults(defineProps<ErChartProps>(), {
  data: () => ({ tables: [], relations: [] }),
  editable: false,
  width: '100%',
  height: '600px',
  darkMode: false,
  minScale: 0.1,
  maxScale: 3,
  zoomStep: 0.1,
  maxTableHeight: 220,
  fitOnInit: true,
});

const emit = defineEmits<{
  (e: 'update:data', data: ErDiagramData): void;
  (e: 'update:editable', value: boolean): void;
  (e: 'change', payload: ErChangePayload): void;
}>();

const canvas = useErCanvas({
  minScale: () => props.minScale,
  maxScale: () => props.maxScale,
  zoomStep: () => props.zoomStep,
});

const diagram = useErDiagram({
  data: () => props.data,
  maxTableHeight: () => props.maxTableHeight,
  viewport: canvas.viewport,
  worldView: () => canvas.worldView.value,
  worldCenter: canvas.worldCenter,
});

function commitData(
  next: ErDiagramData,
  action: ErChangeAction,
  targetId: string,
) {
  diagram.applyData(next);
  const copy = cloneData(next);
  emit('update:data', copy);
  emit('change', { data: copy, action, targetId });
}

const editor = useErEditor({
  data: () => diagram.workingData.value,
  commit: commitData,
  onExitEdit: () => emit('update:editable', false),
});

/** 只读态的独立全屏查看状态，与编辑全屏互斥。 */
const viewFullscreen = ref(false);
const shellFullscreen = computed(() => props.editable || viewFullscreen.value);
const shellLabel = computed(() => {
  if (props.editable) return 'ER 图编辑器';
  if (viewFullscreen.value) return 'ER 图全屏查看';
  return undefined;
});

const fullscreen = useErFullscreen({
  active: () => shellFullscreen.value,
  onEscape: () => exitViewFullscreen(),
});
const shellRef = fullscreen.rootRef;

function enterViewFullscreen() {
  if (props.editable) return;
  viewFullscreen.value = true;
}

function exitViewFullscreen() {
  viewFullscreen.value = false;
}

function toggleViewFullscreen() {
  if (viewFullscreen.value) exitViewFullscreen();
  else enterViewFullscreen();
}

const chartRootRef = ref<HTMLElement | null>(null);

const selectedTableId = ref<string | null>(null);
const selectedRelationId = ref<string | null>(null);
const hoveredTableId = ref<string | null>(null);
const hoveredRelationId = ref<string | null>(null);
const hasFit = ref(false);
const pendingModeFit = ref(false);

const rootStyle = computed<Record<string, string>>(() => {
  const style: Record<string, string> = {};
  if (props.lineColor) style['--er-line-color'] = props.lineColor;
  return style;
});

const panelOpen = computed(() =>
  Boolean(editor.tableEditor.value || editor.relationEditor.value),
);
const hoverEnabled = computed(() => !panelOpen.value);

/** 悬停优先于选中，用于关系线的聚焦态。 */
const focusSource = computed<{
  kind: 'table' | 'relation';
  id: string;
} | null>(() => {
  if (hoverEnabled.value) {
    if (hoveredRelationId.value) {
      return { kind: 'relation', id: hoveredRelationId.value };
    }
    if (hoveredTableId.value) {
      return { kind: 'table', id: hoveredTableId.value };
    }
  }
  if (selectedRelationId.value) {
    return { kind: 'relation', id: selectedRelationId.value };
  }
  if (selectedTableId.value) {
    return { kind: 'table', id: selectedTableId.value };
  }
  return null;
});

const activeRelationIds = computed<string[]>(() => {
  const focus = focusSource.value;
  if (!focus) return [];
  if (focus.kind === 'relation') return [focus.id];
  return getTableRelationIds(diagram.workingData.value, focus.id);
});

const emptyDescription = computed(() =>
  props.editable
    ? '创建第一张表，开始绘制字段关系。'
    : '当前还没有可展示的表数据。',
);

const emptyActionText = computed(() =>
  props.editable && !panelOpen.value ? '新增表' : '',
);

function fitContent(): boolean {
  if (canvas.viewport.width <= 0 || canvas.viewport.height <= 0) return false;
  if (diagram.tables.value.length === 0) return false;

  hasFit.value = true;
  canvas.fit(Object.values(diagram.tableRects.value));
  return true;
}

function fitInitialView() {
  if (!props.fitOnInit || hasFit.value) return;
  fitContent();
}

function handleResize(width: number, height: number) {
  canvas.setViewport(width, height);

  if (pendingModeFit.value) {
    if (fitContent()) pendingModeFit.value = false;
    return;
  }

  fitInitialView();
}

function handlePan(dx: number, dy: number) {
  canvas.panBy(dx, dy);
}

function handleZoom(payload: { factor: number; x: number; y: number }) {
  canvas.zoomAt(payload.factor, payload.x, payload.y);
}

function handleTableDrag(payload: { tableId: string; dx: number; dy: number }) {
  const scale = canvas.transform.scale || 1;
  diagram.moveTable(payload.tableId, payload.dx / scale, payload.dy / scale);
}

function handleTableScroll(payload: { tableId: string; top: number }) {
  diagram.setScrollTop(payload.tableId, payload.top);
}

function handleTableHover(tableId: string | null) {
  if (!hoverEnabled.value) return;
  hoveredTableId.value = tableId;
}

function handleRelationHover(relationId: string | null) {
  if (!hoverEnabled.value) return;
  hoveredRelationId.value = relationId;
}

function clearHover() {
  hoveredTableId.value = null;
  hoveredRelationId.value = null;
}

watch(panelOpen, (open) => {
  if (open) clearHover();
});

function selectTable(tableId: string) {
  if (
    (editor.tableEditor.value || editor.relationEditor.value) &&
    editor.tableEditor.value?.tableId !== tableId
  ) {
    return;
  }
  selectedTableId.value = tableId;
  selectedRelationId.value = null;
}

function selectRelation(relationId: string) {
  if (editor.tableEditor.value || editor.relationEditor.value) return;
  selectedRelationId.value = relationId;
  selectedTableId.value = null;
}

function handleRelationSelect(relationId: string) {
  if (!props.editable) {
    selectRelation(relationId);
    return;
  }
  if (editor.tableEditor.value || editor.relationEditor.value) return;
  selectRelation(relationId);
  editor.openRelationEditor(relationId);
}

function clearSelection() {
  if (editor.tableEditor.value || editor.relationEditor.value) return;
  selectedTableId.value = null;
  selectedRelationId.value = null;
  clearHover();
}

function focusChart(event: PointerEvent) {
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    target.closest(
      'button, input, select, textarea, a, [contenteditable="true"]',
    )
  ) {
    return;
  }
  chartRootRef.value?.focus({ preventScroll: true });
}

function handleCanvasKeydown(event: KeyboardEvent) {
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    target.closest(
      'button, input, select, textarea, a, [contenteditable="true"]',
    )
  ) {
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  if (event.key === '+' || event.key === '=') {
    event.preventDefault();
    handleZoomIn();
    return;
  }

  if (event.key === '-' || event.key === '_') {
    event.preventDefault();
    handleZoomOut();
    return;
  }

  if (event.key === '0') {
    event.preventDefault();
    handleResetLayout();
  }
}

function handleFit() {
  canvas.fit(Object.values(diagram.tableRects.value));
}

function handleResetLayout() {
  diagram.resetLayout();
  canvas.fit(Object.values(diagram.tableRects.value));
}

function handleZoomIn() {
  canvas.zoomIn();
}

function handleZoomOut() {
  canvas.zoomOut();
}

function handleTableEdit(tableId: string) {
  if (!props.editable) return;
  if (editor.tableEditor.value || editor.relationEditor.value) return;
  selectTable(tableId);
  editor.openTableEditor(tableId);
}

function handleUpdateField(payload: {
  fieldId: string;
  patch: ErFieldDraftPatch;
}) {
  editor.updateField(payload.fieldId, payload.patch);
}

function handleUpdateTable(patch: ErTableDraftPatch) {
  editor.updateTableMeta(patch);
}

function handleCreateTable() {
  if (
    !props.editable ||
    editor.tableEditor.value ||
    editor.relationEditor.value
  )
    return;
  const selected = selectedTableId.value
    ? diagram.tables.value.find((table) => table.id === selectedTableId.value)
    : undefined;
  editor.openTableCreate(selected?.database);
}

function handleCreateRelation() {
  if (
    !props.editable ||
    editor.tableEditor.value ||
    editor.relationEditor.value
  )
    return;
  if (diagram.tables.value.length < 2) return;
  editor.openRelationCreate(selectedTableId.value ?? undefined);
}

function handleUpdateRelation(patch: ErRelationDraftPatch) {
  editor.updateRelation(patch);
}

function handleSave() {
  const result = editor.saveTable();
  if (!result) return;

  if (result.created) {
    selectTable(result.tableId);
    nextTick(() => {
      if (diagram.tables.value.length === 1) handleFit();
    });
  }
}

function handleSaveRelation() {
  const result = editor.saveRelation();
  if (!result) return;
  if (result.created) selectRelation(result.relationId);
}

function handleDeleteTable() {
  editor.requestDeleteTable();
}

function handleDeleteRelation() {
  editor.requestDeleteRelation();
}

function handleExitEdit() {
  editor.requestExit();
}

watch(
  () => diagram.tables.value.length,
  () => {
    fitInitialView();
  },
);

watch(
  () =>
    `${diagram.tables.value.map((table) => table.id).join('|')}::${diagram.relations.value
      .map((relation) => relation.id)
      .join('|')}`,
  () => {
    clearHover();
    if (
      selectedTableId.value &&
      !diagram.tables.value.some((table) => table.id === selectedTableId.value)
    ) {
      selectedTableId.value = null;
    }
    if (
      selectedRelationId.value &&
      !diagram.relations.value.some(
        (relation) => relation.id === selectedRelationId.value,
      )
    ) {
      selectedRelationId.value = null;
    }
  },
);

/** 容器尺寸变化后按新视口重新适配内容。 */
function scheduleModeFit() {
  pendingModeFit.value = true;
  hasFit.value = false;

  nextTick(() => {
    if (typeof requestAnimationFrame !== 'function') {
      fitContent();
      return;
    }

    requestAnimationFrame(() => {
      fitContent();
    });
  });
}

watch(
  () => props.editable,
  (editable) => {
    // 进入编辑全屏时收起只读全屏，避免退出编辑后仍停留在全屏壳中。
    if (editable) viewFullscreen.value = false;
    clearHover();
    scheduleModeFit();
  },
);

watch(viewFullscreen, scheduleModeFit);
</script>

<template>
  <Teleport to="body" :disabled="!shellFullscreen">
    <div
      ref="shellRef"
      class="er-chart-shell"
      :class="{ 'er-chart-shell--fullscreen': shellFullscreen }"
      :role="shellFullscreen ? 'dialog' : undefined"
      :aria-modal="shellFullscreen ? 'true' : undefined"
      :aria-label="shellLabel"
      :tabindex="shellFullscreen ? -1 : undefined"
      @keydown="fullscreen.onKeydown"
    >
      <er-chart-wrapper
        :width="shellFullscreen ? '100%' : props.width"
        :height="shellFullscreen ? '100%' : props.height"
        @resize="handleResize"
      >
        <div
          ref="chartRootRef"
          class="er-chart"
          :class="{ 'er-chart--dark': props.darkMode }"
          :style="rootStyle"
          tabindex="0"
          @keydown="handleCanvasKeydown"
          @pointerdown="focusChart"
        >
          <er-canvas
            :tables="diagram.visibleTables.value"
            :positions="diagram.positions"
            :metrics="diagram.metrics.value"
            :relation-paths="diagram.visibleRelationPaths.value"
            :selected-table-id="selectedTableId"
            :active-relation-ids="activeRelationIds"
            :editable="props.editable"
            :show-database-prefix="diagram.showDatabasePrefix.value"
            :connected-field-ids="diagram.connectedFieldIds.value"
            :scroll-tops="diagram.scrollTops"
            :grid-style="canvas.gridStyle.value"
            :world-style="canvas.worldStyle.value"
            :zoom-step="props.zoomStep"
            @pan="handlePan"
            @zoom="handleZoom"
            @table-drag="handleTableDrag"
            @table-select="selectTable"
            @table-edit="handleTableEdit"
            @table-scroll="handleTableScroll"
            @relation-select="handleRelationSelect"
            @table-hover="handleTableHover"
            @relation-hover="handleRelationHover"
            @background-click="clearSelection"
          />

          <er-toolbar
            :percent="canvas.scalePercent.value"
            :editable="props.editable"
            :has-panel="panelOpen"
            :has-tables="diagram.hasTables.value"
            :can-create-relation="diagram.tables.value.length > 1"
            @zoom-in="handleZoomIn"
            @zoom-out="handleZoomOut"
            @reset-layout="handleResetLayout"
            @create-table="handleCreateTable"
            @create-relation="handleCreateRelation"
            @exit-edit="handleExitEdit"
          />

          <er-fullscreen-button
            v-if="!props.editable && diagram.hasTables.value"
            :fullscreen="viewFullscreen"
            @toggle="toggleViewFullscreen"
          />

          <div v-if="!diagram.hasTables.value" class="er-chart__empty">
            <er-chart-empty
              title="暂无数据"
              :description="emptyDescription"
              :action-text="emptyActionText"
              @action="handleCreateTable"
            />
          </div>

          <er-inspector
            v-if="editor.tableEditor.value"
            :title="
              editor.tableEditor.value.mode === 'create' ? '新建表' : '表设置'
            "
            subtitle="表信息与字段"
            @close="editor.requestClose"
          >
            <er-table-editor
              :draft="editor.tableEditor.value.draft"
              :errors="editor.errors.value"
              :mode="editor.tableEditor.value.mode"
              @update-field="handleUpdateField"
              @update-table="handleUpdateTable"
              @add-field="editor.addField"
              @remove-field="editor.removeField"
              @delete-table="handleDeleteTable"
              @save="handleSave"
              @cancel="editor.requestClose"
            />
          </er-inspector>

          <er-inspector
            v-else-if="editor.relationEditor.value"
            :title="
              editor.relationEditor.value.mode === 'create'
                ? '新建关系'
                : '关系设置'
            "
            subtitle="字段关系"
            @close="editor.requestClose"
          >
            <er-relation-editor
              :draft="editor.relationEditor.value.draft"
              :errors="editor.relationErrors.value"
              :tables="diagram.tables.value"
              :mode="editor.relationEditor.value.mode"
              @update-relation="handleUpdateRelation"
              @delete-relation="handleDeleteRelation"
              @save="handleSaveRelation"
              @cancel="editor.requestClose"
            />
          </er-inspector>

          <er-confirm
            v-if="editor.confirm.value"
            :title="editor.confirmTitle.value"
            :message="editor.confirmMessage.value"
            :confirm-text="editor.confirmText.value"
            :danger="true"
            @confirm="editor.acceptConfirm"
            @cancel="editor.cancelConfirm"
          />
        </div>
      </er-chart-wrapper>
    </div>
  </Teleport>
</template>

<style scoped>
.er-chart-shell {
  position: relative;
}

.er-chart-shell--fullscreen {
  position: fixed;
  inset: 0;
  z-index: var(--er-fullscreen-z-index, 1000);
  background: #f3f6fb;
}

.er-chart-shell--fullscreen:focus {
  outline: none;
}

.er-chart__empty {
  position: absolute;
  inset: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
  pointer-events: none;
}

@media (max-width: 520px) {
  .er-chart__empty {
    padding: 20px;
  }
}
</style>
