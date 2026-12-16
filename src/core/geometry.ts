import type {
  ErAnchorSide,
  ErPoint,
  ErPosition,
  ErRect,
  ErSize,
  ErTable,
  ErTableMetrics,
} from './types';
import {
  ER_BODY_PADDING_Y,
  ER_HEADER_HEIGHT,
  ER_ROW_HEIGHT,
  ER_TABLE_MAX_WIDTH,
  ER_TABLE_MIN_WIDTH,
  ER_TABLE_PADDING_X,
} from './defaults';
import { getTableDisplayName } from './model';

const WIDE_CHAR =
  /[\u1100-\u115f\u2e80-\u303e\u3041-\u33ff\u3400-\u4dbf\u4e00-\u9fff\ua000-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe10-\ufe19\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/;

/** 粗粒度文本宽度估算；CJK 按 1em，ASCII 按 0.55em。 */
export function estimateTextWidth(text: string, fontSize: number): number {
  let width = 0;
  Array.from(text).forEach((char) => {
    width += WIDE_CHAR.test(char) ? fontSize : fontSize * 0.55;
  });
  return width;
}

export interface ErMeasureOptions {
  maxTableHeight: number;
  showDatabasePrefix: boolean;
}

export function measureTables(
  tables: ErTable[],
  options: ErMeasureOptions,
): Record<string, ErTableMetrics> {
  const result: Record<string, ErTableMetrics> = {};
  const effectiveMaxHeight = Math.max(
    options.maxTableHeight,
    ER_HEADER_HEIGHT + ER_ROW_HEIGHT,
  );

  tables.forEach((table) => {
    const displayName = getTableDisplayName(table, options.showDatabasePrefix);
    const headerWidth =
      estimateTextWidth(displayName, 13) +
      (table.description ? estimateTextWidth(table.description, 11) + 10 : 0);

    const fieldWidths = table.fields.map((field) => {
      const badgeWidth =
        (field.isPrimary ? 21 : 0) +
        (field.isForeign ? 21 : 0) +
        (field.isPrimary && field.isForeign ? 4 : 0);
      return (
        estimateTextWidth(field.name, 12) +
        (field.description
          ? estimateTextWidth(field.description, 10.5) + 8
          : 0) +
        badgeWidth
      );
    });

    const contentWidth =
      Math.max(
        headerWidth,
        ...fieldWidths,
        ER_TABLE_MIN_WIDTH - ER_TABLE_PADDING_X * 2,
      ) +
      ER_TABLE_PADDING_X * 2;
    const width = Math.min(
      ER_TABLE_MAX_WIDTH,
      Math.max(ER_TABLE_MIN_WIDTH, contentWidth),
    );

    const fieldCount = Math.max(table.fields.length, 1);
    const contentHeight =
      ER_HEADER_HEIGHT + ER_BODY_PADDING_Y * 2 + fieldCount * ER_ROW_HEIGHT;
    const height = Math.min(contentHeight, effectiveMaxHeight);

    result[table.id] = {
      width,
      height,
      contentHeight,
      bodyHeight: Math.max(height - ER_HEADER_HEIGHT, 0),
      scrollable: contentHeight > height,
    };
  });

  return result;
}

export function getTableRect(
  position: ErPosition | undefined,
  metrics: ErTableMetrics | undefined,
): ErRect {
  return {
    x: position?.x ?? 0,
    y: position?.y ?? 0,
    width: metrics?.width ?? 0,
    height: metrics?.height ?? 0,
  };
}

export function resolveAnchorSides(
  source: ErRect,
  target: ErRect,
): { source: ErAnchorSide; target: ErAnchorSide } {
  const sourceCenterX = source.x + source.width / 2;
  const sourceCenterY = source.y + source.height / 2;
  const targetCenterX = target.x + target.width / 2;
  const targetCenterY = target.y + target.height / 2;
  const dx = targetCenterX - sourceCenterX;
  const dy = targetCenterY - sourceCenterY;

  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0
      ? { source: 'right', target: 'left' }
      : { source: 'left', target: 'right' };
  }

  return dy >= 0
    ? { source: 'bottom', target: 'top' }
    : { source: 'top', target: 'bottom' };
}

export function getFieldAnchor(
  table: ErTable,
  metrics: ErTableMetrics,
  fieldId: string,
  side: ErAnchorSide,
  position: ErPosition,
  scrollTop = 0,
): ErPoint {
  const rect = getTableRect(position, metrics);

  if (side === 'top' || side === 'bottom') {
    return {
      x: rect.x + rect.width / 2,
      y: side === 'top' ? rect.y : rect.y + rect.height,
    };
  }

  const fieldIndex = table.fields.findIndex((field) => field.id === fieldId);
  const x = side === 'left' ? rect.x : rect.x + rect.width;

  if (fieldIndex < 0) {
    return { x, y: rect.y + rect.height / 2 };
  }

  const bodyTop = rect.y + ER_HEADER_HEIGHT;
  const rowTop = ER_BODY_PADDING_Y + fieldIndex * ER_ROW_HEIGHT;
  const minTop = ER_BODY_PADDING_Y;
  const maxTop = Math.max(
    minTop,
    metrics.bodyHeight - ER_BODY_PADDING_Y - ER_ROW_HEIGHT,
  );
  const visibleTop = Math.min(
    Math.max(rowTop - Math.max(scrollTop, 0), minTop),
    maxTop,
  );

  return {
    x,
    y: bodyTop + visibleTop + ER_ROW_HEIGHT / 2,
  };
}

/** 表尺寸工具，方便测试与上层复用。 */
export function tableSizes(
  metrics: Record<string, ErTableMetrics>,
): Record<string, ErSize> {
  const result: Record<string, ErSize> = {};
  Object.entries(metrics).forEach(([id, metric]) => {
    result[id] = { width: metric.width, height: metric.height };
  });
  return result;
}
