import {
  estimateTextWidth,
  getFieldAnchor,
  getTableRect,
  measureTables,
  resolveAnchorSides,
  tableSizes,
} from '../src/core/geometry';
import {
  buildRelationGeometry,
  buildRelationPaths,
  fitView,
  getVisibleRelationIds,
  getVisibleTableIds,
  getWorldView,
  rectsIntersect,
} from '../src/core/relation-geometry';
import type { ErDiagramData, ErTable } from '../src/core/types';

const table: ErTable = {
  id: 't1',
  database: 'sales',
  name: 'order',
  description: '订单',
  fields: [
    { id: 'f1', name: 'id', description: '主键', isPrimary: true },
    { id: 'f2', name: 'user_id', description: '用户', isForeign: true },
    { id: 'f3', name: 'amount', description: '金额' },
    { id: 'f4', name: 'created_at', description: '创建时间' },
    { id: 'f5', name: 'updated_at', description: '更新时间' },
  ],
};

describe('er chart geometry', () => {
  it('estimates ASCII and CJK widths', () => {
    expect(estimateTextWidth('abc', 10)).toBeCloseTo(16.5);
    expect(estimateTextWidth('表字段', 10)).toBe(30);
    expect(estimateTextWidth('a表', 10)).toBeCloseTo(15.5);
  });

  it('measures tables with database prefix and max height', () => {
    const withoutPrefix = measureTables([table], {
      maxTableHeight: 100,
      showDatabasePrefix: false,
    }).t1!;
    const withPrefix = measureTables([table], {
      maxTableHeight: 100,
      showDatabasePrefix: true,
    }).t1!;

    expect(withPrefix.width).toBeGreaterThanOrEqual(withoutPrefix.width);
    expect(withoutPrefix.width).toBeGreaterThanOrEqual(220);
    expect(withoutPrefix.width).toBeLessThanOrEqual(420);
    expect(withoutPrefix.height).toBe(100);
    expect(withoutPrefix.bodyHeight).toBe(52);
    expect(withoutPrefix.scrollable).toBe(true);
  });

  it('keeps a minimum visible body for very small max heights', () => {
    const metric = measureTables([table], {
      maxTableHeight: 20,
      showDatabasePrefix: false,
    }).t1!;

    expect(metric.height).toBe(78);
    expect(metric.bodyHeight).toBe(30);
  });

  it('resolves anchor sides from relative table positions', () => {
    expect(
      resolveAnchorSides(
        { x: 0, y: 0, width: 100, height: 100 },
        { x: 200, y: 0, width: 100, height: 100 },
      ),
    ).toEqual({ source: 'right', target: 'left' });

    expect(
      resolveAnchorSides(
        { x: 200, y: 0, width: 100, height: 100 },
        { x: 0, y: 0, width: 100, height: 100 },
      ),
    ).toEqual({ source: 'left', target: 'right' });

    expect(
      resolveAnchorSides(
        { x: 0, y: 0, width: 100, height: 100 },
        { x: 0, y: 200, width: 100, height: 100 },
      ),
    ).toEqual({ source: 'bottom', target: 'top' });
  });

  it('anchors a field row and clamps scrolled rows', () => {
    const metric = measureTables([table], {
      maxTableHeight: 200,
      showDatabasePrefix: false,
    }).t1!;
    const position = { x: 100, y: 100 };

    expect(getFieldAnchor(table, metric, 'f3', 'right', position, 0)).toEqual({
      x: 100 + metric.width,
      y: 231,
    });

    expect(getFieldAnchor(table, metric, 'f3', 'right', position, 28)).toEqual({
      x: 100 + metric.width,
      y: 203,
    });

    const clamped = getFieldAnchor(
      table,
      metric,
      'f3',
      'right',
      position,
      1000,
    );
    expect(clamped.y).toBe(171);

    const bottomClamped = getFieldAnchor(
      table,
      metric,
      'f5',
      'right',
      position,
      0,
    );
    expect(bottomClamped.y).toBe(277);
  });

  it('builds a bezier path with a polygon arrow', () => {
    const geometry = buildRelationGeometry(
      { x: 300, y: 200 },
      { x: 500, y: 200 },
      'right',
      'left',
    );

    expect(geometry.d).toContain('M 300 200');
    expect(geometry.d).toContain('C');
    expect(geometry.arrowPoints.split(' ')).toHaveLength(3);
    expect(geometry.bbox.width).toBeGreaterThan(200);
    expect(geometry.bbox.height).toBeGreaterThanOrEqual(20);
  });

  it('builds paths for all relations and skips dangling ones', () => {
    const data: ErDiagramData = {
      tables: [
        table,
        {
          id: 't2',
          database: 'crm',
          name: 'user',
          fields: [{ id: 'f6', name: 'id', isPrimary: true }],
        },
      ],
      relations: [
        {
          id: 'r1',
          sourceTableId: 't1',
          sourceFieldId: 'f2',
          targetTableId: 't2',
          targetFieldId: 'f6',
        },
        {
          id: 'r2',
          sourceTableId: 't1',
          sourceFieldId: 'missing',
          targetTableId: 't2',
          targetFieldId: 'f6',
        },
      ],
    };

    const metrics = measureTables(data.tables, {
      maxTableHeight: 200,
      showDatabasePrefix: true,
    });
    const positions = {
      t1: { x: 0, y: 0 },
      t2: { x: 400, y: 0 },
    };
    const paths = buildRelationPaths(data, positions, metrics, {});

    expect(paths).toHaveLength(1);
    expect(paths[0]?.id).toBe('r1');
  });

  it('fits content into the viewport and caps scale at 1', () => {
    expect(
      fitView([{ x: 0, y: 0, width: 100, height: 100 }], {
        width: 500,
        height: 500,
      }),
    ).toEqual({ x: 200, y: 200, scale: 1 });

    const small = fitView([{ x: 0, y: 0, width: 100, height: 100 }], {
      width: 50,
      height: 50,
    });
    expect(small.scale).toBeGreaterThan(0);
    expect(small.scale).toBeLessThanOrEqual(1);
  });

  it('computes the visible world view and culls tables/relations', () => {
    const view = getWorldView(
      { x: 10, y: 20, scale: 2 },
      { width: 100, height: 100 },
      0,
    );
    expect(view).toEqual({ x: -5, y: -10, width: 50, height: 50 });

    const rects = {
      a: { x: 0, y: 0, width: 10, height: 10 },
      b: { x: 100, y: 100, width: 10, height: 10 },
    };
    const ids = getVisibleTableIds(
      ['a', 'b'],
      rects,
      { x: 0, y: 0, width: 20, height: 20 },
      1,
    );
    expect([...ids]).toEqual(['a']);

    const paths = [
      {
        id: 'r1',
        d: '',
        arrowPoints: '',
        bbox: { x: 0, y: 0, width: 10, height: 10 },
      },
      {
        id: 'r2',
        d: '',
        arrowPoints: '',
        bbox: { x: 100, y: 100, width: 10, height: 10 },
      },
    ];
    const relationIds = getVisibleRelationIds(
      paths,
      { x: 0, y: 0, width: 20, height: 20 },
      1,
    );
    expect([...relationIds]).toEqual(['r1']);
  });

  it('exposes table rects, sizes and intersection', () => {
    const metric = measureTables([table], {
      maxTableHeight: 200,
      showDatabasePrefix: false,
    }).t1!;
    const rect = getTableRect({ x: 10, y: 20 }, metric);

    expect(rect).toEqual({
      x: 10,
      y: 20,
      width: metric.width,
      height: metric.height,
    });
    expect(tableSizes({ t1: metric }).t1).toEqual({
      width: metric.width,
      height: metric.height,
    });
    expect(rectsIntersect(rect, { x: 0, y: 0, width: 100, height: 100 })).toBe(
      true,
    );
    expect(
      rectsIntersect(rect, { x: 1000, y: 1000, width: 1, height: 1 }),
    ).toBe(false);
  });
});
