import { useErCanvas } from '../src/composables/use-er-canvas';
import { ER_GRID_SIZE } from '../src/core/defaults';

describe('er canvas grid', () => {
  it('keeps the dot grid at a fixed screen size while zooming', () => {
    const canvas = useErCanvas({
      minScale: () => 0.1,
      maxScale: () => 3,
      zoomStep: () => 0.1,
    });
    const gridSize = `${ER_GRID_SIZE}px ${ER_GRID_SIZE}px`;

    expect(canvas.gridStyle.value.backgroundSize).toBe(gridSize);
    expect(canvas.gridStyle.value.opacity).toBeUndefined();

    canvas.zoomAt(2, 120, 80);
    expect(canvas.gridStyle.value.backgroundSize).toBe(gridSize);
    expect(canvas.gridStyle.value.opacity).toBeUndefined();

    canvas.panBy(24, -12);
    expect(canvas.gridStyle.value.backgroundPosition).toBe(
      `${canvas.transform.x}px ${canvas.transform.y}px`,
    );
  });
});
