import { computed, reactive, ref, shallowRef, watch } from 'vue';
import type {
  ErDiagramData,
  ErPoint,
  ErPosition,
  ErRect,
  ErRelationPath,
  ErTable,
  ErTableMetrics,
  ErViewport,
} from '../core/types';
import {
  areDataEqual,
  getConnectedFieldIds,
  getTableDisplayName,
  normalizeData,
  serializeData,
  shouldShowDatabasePrefix,
} from '../core/model';
import { getTableRect, measureTables, tableSizes } from '../core/geometry';
import {
  buildRelationPaths,
  getVisibleRelationIds,
  getVisibleTableIds,
} from '../core/relation-geometry';
import { layoutErDiagram } from '../core/layout';

export interface ErDiagramOptions {
  data: () => ErDiagramData | undefined;
  maxTableHeight: () => number;
  viewport: ErViewport;
  worldView: () => ErRect;
  worldCenter: () => ErPoint;
}

export function useErDiagram(options: ErDiagramOptions) {
  const workingData = shallowRef<ErDiagramData>(normalizeData(options.data()));
  const positions = reactive<Record<string, ErPosition>>({});
  const scrollTops = reactive<Record<string, number>>({});
  const lastEmitted = ref<string | null>(null);

  const tables = computed(() => workingData.value.tables);
  const relations = computed(() => workingData.value.relations);
  const hasTables = computed(() => tables.value.length > 0);
  const showDatabasePrefix = computed(() =>
    shouldShowDatabasePrefix(workingData.value),
  );

  const metrics = computed<Record<string, ErTableMetrics>>(() =>
    measureTables(tables.value, {
      maxTableHeight: options.maxTableHeight(),
      showDatabasePrefix: showDatabasePrefix.value,
    }),
  );

  const tableRects = computed<Record<string, ErRect>>(() => {
    const result: Record<string, ErRect> = {};
    tables.value.forEach((table) => {
      result[table.id] = getTableRect(
        positions[table.id],
        metrics.value[table.id],
      );
    });
    return result;
  });

  const relationPaths = computed<ErRelationPath[]>(() =>
    buildRelationPaths(workingData.value, positions, metrics.value, scrollTops),
  );

  const connectedFieldIds = computed<Record<string, string[]>>(() =>
    getConnectedFieldIds(workingData.value),
  );

  const visibleTableIds = computed(() =>
    getVisibleTableIds(
      tables.value.map((table) => table.id),
      tableRects.value,
      options.worldView(),
    ),
  );

  const visibleTables = computed(() =>
    tables.value.filter((table) => visibleTableIds.value.has(table.id)),
  );

  const visibleRelationPaths = computed(() => {
    const ids = getVisibleRelationIds(relationPaths.value, options.worldView());
    return relationPaths.value.filter((path) => ids.has(path.id));
  });

  const layoutSizes = computed(() => tableSizes(metrics.value));

  function layoutAll() {
    if (tables.value.length === 0) {
      Object.keys(positions).forEach((id) => {
        delete positions[id];
      });
      return;
    }

    const next = layoutErDiagram(
      tables.value,
      relations.value,
      layoutSizes.value,
    );
    Object.keys(positions).forEach((id) => {
      delete positions[id];
    });
    Object.assign(positions, next);
  }

  function reconcilePositions() {
    const tableIds = new Set(tables.value.map((table) => table.id));

    Object.keys(positions).forEach((id) => {
      if (!tableIds.has(id)) delete positions[id];
    });
    Object.keys(scrollTops).forEach((id) => {
      if (!tableIds.has(id)) delete scrollTops[id];
    });

    const missing = tables.value.filter((table) => !positions[table.id]);
    if (missing.length === 0) return;

    if (Object.keys(positions).length === 0) {
      layoutAll();
      return;
    }

    const center = options.worldCenter();
    missing.forEach((table, index) => {
      positions[table.id] = {
        x: center.x + index * 24,
        y: center.y + index * 24,
      };
    });
  }

  function resetLayout() {
    layoutAll();
  }

  /** 接收编辑提交后的新数据，并记录回声快照。 */
  function applyData(next: ErDiagramData) {
    workingData.value = next;
    lastEmitted.value = serializeData(next);
    reconcilePositions();
  }

  function moveTable(tableId: string, dx: number, dy: number) {
    const current = positions[tableId] ?? { x: 0, y: 0 };
    positions[tableId] = {
      x: current.x + dx,
      y: current.y + dy,
    };
  }

  function setScrollTop(tableId: string, scrollTop: number) {
    const next = Math.max(scrollTop, 0);
    if ((scrollTops[tableId] ?? 0) === next) return;
    scrollTops[tableId] = next;
  }

  function getTableById(tableId: string): ErTable | undefined {
    return tables.value.find((table) => table.id === tableId);
  }

  function getDisplayName(table: ErTable): string {
    return getTableDisplayName(table, showDatabasePrefix.value);
  }

  watch(
    () => options.data(),
    (next) => {
      const normalized = normalizeData(next);
      const serialized = serializeData(normalized);

      if (lastEmitted.value === serialized) {
        lastEmitted.value = null;
        return;
      }

      if (areDataEqual(normalized, workingData.value)) return;
      workingData.value = normalized;
      reconcilePositions();
    },
    { deep: true },
  );

  reconcilePositions();

  return {
    workingData,
    tables,
    relations,
    hasTables,
    showDatabasePrefix,
    positions,
    scrollTops,
    metrics,
    tableRects,
    relationPaths,
    visibleTables,
    visibleRelationPaths,
    connectedFieldIds,
    viewport: options.viewport,
    reconcilePositions,
    resetLayout,
    applyData,
    moveTable,
    setScrollTop,
    getTableById,
    getDisplayName,
  };
}
