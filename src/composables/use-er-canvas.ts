import { computed, reactive } from 'vue';
import type { ErPoint, ErRect, ErTransform, ErViewport } from '../core/types';
import {
  ER_FIT_PADDING,
  ER_GRID_MIN_SCALE,
  ER_GRID_SIZE,
} from '../core/defaults';
import { fitView, getWorldView } from '../core/relation-geometry';

export interface ErCanvasOptions {
  minScale: () => number;
  maxScale: () => number;
  zoomStep: () => number;
}

export function useErCanvas(options: ErCanvasOptions) {
  const viewport = reactive<ErViewport>({ width: 0, height: 0 });
  const transform = reactive<ErTransform>({ x: 0, y: 0, scale: 1 });

  const worldView = computed(() => getWorldView(transform, viewport));
  const scalePercent = computed(() => Math.round(transform.scale * 100));

  const gridStyle = computed<Record<string, string>>(() => {
    const size = ER_GRID_SIZE * transform.scale;
    return {
      backgroundSize: `${size}px ${size}px`,
      backgroundPosition: `${transform.x}px ${transform.y}px`,
      opacity: transform.scale < ER_GRID_MIN_SCALE ? '0' : '1',
    };
  });

  const worldStyle = computed<Record<string, string>>(() => ({
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
    transformOrigin: '0 0',
  }));

  function setViewport(width: number, height: number) {
    viewport.width = Math.max(width, 0);
    viewport.height = Math.max(height, 0);
  }

  function zoomAt(factor: number, screenX?: number, screenY?: number) {
    const centerX = screenX ?? viewport.width / 2;
    const centerY = screenY ?? viewport.height / 2;
    const nextScale = Math.min(
      options.maxScale(),
      Math.max(options.minScale(), transform.scale * factor),
    );

    if (nextScale === transform.scale) return;

    const worldX = (centerX - transform.x) / transform.scale;
    const worldY = (centerY - transform.y) / transform.scale;

    transform.scale = nextScale;
    transform.x = centerX - worldX * nextScale;
    transform.y = centerY - worldY * nextScale;
  }

  function zoomIn() {
    zoomAt(1 + options.zoomStep());
  }

  function zoomOut() {
    zoomAt(1 - options.zoomStep());
  }

  function panBy(dx: number, dy: number) {
    transform.x += dx;
    transform.y += dy;
  }

  function fit(rects: ErRect[], padding = ER_FIT_PADDING) {
    if (rects.length === 0) return;
    const next = fitView(
      rects,
      viewport,
      padding,
      options.minScale(),
      options.maxScale(),
    );
    transform.x = next.x;
    transform.y = next.y;
    transform.scale = next.scale;
  }

  function worldCenter(): ErPoint {
    const scale = transform.scale || 1;
    return {
      x: (viewport.width / 2 - transform.x) / scale,
      y: (viewport.height / 2 - transform.y) / scale,
    };
  }

  function resetTransform() {
    transform.x = 0;
    transform.y = 0;
    transform.scale = 1;
  }

  return {
    viewport,
    transform,
    worldView,
    scalePercent,
    gridStyle,
    worldStyle,
    setViewport,
    zoomAt,
    zoomIn,
    zoomOut,
    panBy,
    fit,
    worldCenter,
    resetTransform,
  };
}
