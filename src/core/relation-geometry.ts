import type {
  ErAnchorSide,
  ErDiagramData,
  ErPoint,
  ErPosition,
  ErRect,
  ErRelationPath,
  ErTableMetrics,
  ErTransform,
  ErViewport,
} from './types';
import {
  ER_ARROW_HALF_WIDTH,
  ER_ARROW_LENGTH,
  ER_CULL_BUFFER,
  ER_CULL_THRESHOLD,
  ER_FIT_PADDING,
} from './defaults';
import { getField, getTable } from './model';
import { getFieldAnchor, getTableRect, resolveAnchorSides } from './geometry';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

function sideNormal(side: ErAnchorSide): ErPoint {
  switch (side) {
    case 'left':
      return { x: -1, y: 0 };
    case 'right':
      return { x: 1, y: 0 };
    case 'top':
      return { x: 0, y: -1 };
    case 'bottom':
      return { x: 0, y: 1 };
    default:
      return { x: 1, y: 0 };
  }
}

function pathBounds(points: ErPoint[]): ErRect {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs) - 6;
  const minY = Math.min(...ys) - 6;
  const maxX = Math.max(...xs) + 6;
  const maxY = Math.max(...ys) + 6;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function buildArrow(
  target: ErPoint,
  control: ErPoint,
  fallbackSide: ErAnchorSide,
): { points: ErPoint[]; text: string } {
  let direction: ErPoint = {
    x: target.x - control.x,
    y: target.y - control.y,
  };
  const length = Math.hypot(direction.x, direction.y);

  if (length < 0.001) {
    direction = sideNormal(fallbackSide);
  } else {
    direction = { x: direction.x / length, y: direction.y / length };
  }

  const base = {
    x: target.x - direction.x * ER_ARROW_LENGTH,
    y: target.y - direction.y * ER_ARROW_LENGTH,
  };
  const normal = { x: -direction.y, y: direction.x };
  const points = [
    target,
    {
      x: base.x + normal.x * ER_ARROW_HALF_WIDTH,
      y: base.y + normal.y * ER_ARROW_HALF_WIDTH,
    },
    {
      x: base.x - normal.x * ER_ARROW_HALF_WIDTH,
      y: base.y - normal.y * ER_ARROW_HALF_WIDTH,
    },
  ];

  return {
    points,
    text: points
      .map((point) => `${round(point.x)},${round(point.y)}`)
      .join(' '),
  };
}

export interface ErRelationGeometry {
  d: string;
  arrowPoints: string;
  bbox: ErRect;
}

export function buildRelationGeometry(
  source: ErPoint,
  target: ErPoint,
  sourceSide: ErAnchorSide,
  targetSide: ErAnchorSide,
  selfLoop = false,
): ErRelationGeometry {
  const dx = target.x - source.x;
  const dy = target.y - source.y;

  let control1: ErPoint;
  let control2: ErPoint;

  if (selfLoop) {
    const bend = 90;
    control1 = { x: source.x + bend, y: source.y - 45 };
    control2 = { x: target.x + bend, y: target.y + 45 };
  } else {
    const horizontalSource = sourceSide === 'left' || sourceSide === 'right';
    const horizontalTarget = targetSide === 'left' || targetSide === 'right';

    if (horizontalSource && horizontalTarget) {
      const offset = clamp(Math.abs(dx) * 0.5, 40, 160);
      control1 = {
        x: source.x + (sourceSide === 'right' ? offset : -offset),
        y: source.y,
      };
      control2 = {
        x: target.x + (targetSide === 'left' ? -offset : offset),
        y: target.y,
      };
    } else if (!horizontalSource && !horizontalTarget) {
      const offset = clamp(Math.abs(dy) * 0.5, 40, 160);
      control1 = {
        x: source.x,
        y: source.y + (sourceSide === 'bottom' ? offset : -offset),
      };
      control2 = {
        x: target.x,
        y: target.y + (targetSide === 'top' ? -offset : offset),
      };
    } else {
      const horizontalOffset = clamp(Math.abs(dx) * 0.5, 40, 160);
      const verticalOffset = clamp(Math.abs(dy) * 0.5, 40, 160);
      const sourceNormal = sideNormal(sourceSide);
      const targetNormal = sideNormal(targetSide);
      control1 = {
        x: source.x + sourceNormal.x * horizontalOffset,
        y: source.y + sourceNormal.y * verticalOffset,
      };
      control2 = {
        x: target.x + targetNormal.x * horizontalOffset,
        y: target.y + targetNormal.y * verticalOffset,
      };
    }
  }

  const arrow = buildArrow(target, control2, targetSide);
  const d = [
    `M ${round(source.x)} ${round(source.y)}`,
    `C ${round(control1.x)} ${round(control1.y)},`,
    `${round(control2.x)} ${round(control2.y)},`,
    `${round(target.x)} ${round(target.y)}`,
  ].join(' ');

  return {
    d,
    arrowPoints: arrow.text,
    bbox: pathBounds([source, target, control1, control2, ...arrow.points]),
  };
}

export function buildRelationPaths(
  data: ErDiagramData,
  positions: Record<string, ErPosition>,
  metrics: Record<string, ErTableMetrics>,
  scrollTops: Record<string, number>,
): ErRelationPath[] {
  const paths: ErRelationPath[] = [];

  data.relations.forEach((relation) => {
    const sourceTable = getTable(data, relation.sourceTableId);
    const targetTable = getTable(data, relation.targetTableId);
    if (!sourceTable || !targetTable) return;

    const sourceMetrics = metrics[sourceTable.id];
    const targetMetrics = metrics[targetTable.id];
    const sourcePosition = positions[sourceTable.id];
    const targetPosition = positions[targetTable.id];
    if (!sourceMetrics || !targetMetrics || !sourcePosition || !targetPosition)
      return;

    const sourceField = getField(sourceTable, relation.sourceFieldId);
    const targetField = getField(targetTable, relation.targetFieldId);
    if (!sourceField || !targetField) return;

    const selfLoop = sourceTable.id === targetTable.id;
    const sourceRect = getTableRect(sourcePosition, sourceMetrics);
    const targetRect = getTableRect(targetPosition, targetMetrics);
    const sides: { source: ErAnchorSide; target: ErAnchorSide } = selfLoop
      ? { source: 'right', target: 'right' }
      : resolveAnchorSides(sourceRect, targetRect);

    const sourcePoint = getFieldAnchor(
      sourceTable,
      sourceMetrics,
      sourceField.id,
      sides.source,
      sourcePosition,
      scrollTops[sourceTable.id] ?? 0,
    );
    const targetPoint = getFieldAnchor(
      targetTable,
      targetMetrics,
      targetField.id,
      sides.target,
      targetPosition,
      scrollTops[targetTable.id] ?? 0,
    );

    const geometry = buildRelationGeometry(
      sourcePoint,
      targetPoint,
      sides.source,
      sides.target,
      selfLoop,
    );

    paths.push({
      id: relation.id,
      d: geometry.d,
      arrowPoints: geometry.arrowPoints,
      bbox: geometry.bbox,
    });
  });

  return paths;
}

export function unionRects(rects: ErRect[]): ErRect | undefined {
  if (rects.length === 0) return undefined;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  rects.forEach((rect) => {
    minX = Math.min(minX, rect.x);
    minY = Math.min(minY, rect.y);
    maxX = Math.max(maxX, rect.x + rect.width);
    maxY = Math.max(maxY, rect.y + rect.height);
  });

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return undefined;
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function fitView(
  rects: ErRect[],
  viewport: ErViewport,
  padding = ER_FIT_PADDING,
  minScale = 0.1,
  maxScale = 3,
): ErTransform {
  const bounds = unionRects(rects);
  if (!bounds || viewport.width <= 0 || viewport.height <= 0) {
    return { x: 0, y: 0, scale: 1 };
  }

  const availableWidth = Math.max(viewport.width - padding * 2, 1);
  const availableHeight = Math.max(viewport.height - padding * 2, 1);
  const width = Math.max(bounds.width, 1);
  const height = Math.max(bounds.height, 1);
  const scale = clamp(
    Math.min(availableWidth / width, availableHeight / height),
    minScale,
    Math.min(maxScale, 1),
  );

  return {
    scale,
    x: (viewport.width - bounds.width * scale) / 2 - bounds.x * scale,
    y: (viewport.height - bounds.height * scale) / 2 - bounds.y * scale,
  };
}

export function rectsIntersect(left: ErRect, right: ErRect): boolean {
  return (
    left.x + left.width >= right.x &&
    left.x <= right.x + right.width &&
    left.y + left.height >= right.y &&
    left.y <= right.y + right.height
  );
}

export function getWorldView(
  transform: ErTransform,
  viewport: ErViewport,
  bufferScreen = ER_CULL_BUFFER,
): ErRect {
  const scale = transform.scale || 1;
  const buffer = bufferScreen / scale;
  return {
    x: -transform.x / scale - buffer,
    y: -transform.y / scale - buffer,
    width: viewport.width / scale + buffer * 2,
    height: viewport.height / scale + buffer * 2,
  };
}

export function getVisibleTableIds(
  tableIds: string[],
  rects: Record<string, ErRect>,
  view: ErRect,
  threshold = ER_CULL_THRESHOLD,
): Set<string> {
  if (tableIds.length <= threshold) return new Set(tableIds);

  const result = new Set<string>();
  tableIds.forEach((id) => {
    const rect = rects[id];
    if (rect && rectsIntersect(rect, view)) result.add(id);
  });
  return result;
}

export function getVisibleRelationIds(
  paths: ErRelationPath[],
  view: ErRect,
  threshold = ER_CULL_THRESHOLD,
): Set<string> {
  if (paths.length <= threshold) return new Set(paths.map((path) => path.id));

  const result = new Set<string>();
  paths.forEach((path) => {
    if (rectsIntersect(path.bbox, view)) result.add(path.id);
  });
  return result;
}
