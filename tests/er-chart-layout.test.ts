import { layoutErDiagram } from '../src/core/layout';
import type { ErRelation, ErSize, ErTable } from '../src/core/types';

const size: ErSize = { width: 200, height: 100 };

function table(id: string, database = 'db'): ErTable {
  return {
    id,
    database,
    name: id,
    fields: [{ id: `f_${id}`, name: 'id', isPrimary: true }],
  };
}

function relation(from: string, to: string): ErRelation {
  return {
    id: `r_${from}_${to}`,
    sourceTableId: from,
    sourceFieldId: `f_${from}`,
    targetTableId: to,
    targetFieldId: `f_${to}`,
  };
}

function sizes(ids: string[]): Record<string, ErSize> {
  return Object.fromEntries(ids.map((id) => [id, { ...size }]));
}

function overlaps(
  left: { x: number; y: number },
  right: { x: number; y: number },
): boolean {
  return (
    left.x < right.x + size.width &&
    left.x + size.width > right.x &&
    left.y < right.y + size.height &&
    left.y + size.height > right.y
  );
}

function expectNoOverlap(positions: Record<string, { x: number; y: number }>) {
  const entries = Object.entries(positions);
  for (let leftIndex = 0; leftIndex < entries.length; leftIndex += 1) {
    for (
      let rightIndex = leftIndex + 1;
      rightIndex < entries.length;
      rightIndex += 1
    ) {
      const left = entries[leftIndex];
      const right = entries[rightIndex];
      if (!left || !right) continue;
      expect(overlaps(left[1], right[1])).toBe(false);
    }
  }
}

describe('er chart layout', () => {
  it('returns empty positions for an empty graph', () => {
    expect(layoutErDiagram([], [], {})).toEqual({});
  });

  it('lays out a single table at the origin', () => {
    const positions = layoutErDiagram([table('a')], [], sizes(['a']));
    expect(positions.a).toEqual({ x: 0, y: 0 });
  });

  it('lays out a chain from left to right', () => {
    const tables = [table('a'), table('b'), table('c')];
    const positions = layoutErDiagram(
      tables,
      [relation('a', 'b'), relation('b', 'c')],
      sizes(['a', 'b', 'c']),
    );

    expect(positions.a!.x).toBeLessThan(positions.b!.x);
    expect(positions.b!.x).toBeLessThan(positions.c!.x);
    expectNoOverlap(positions);
  });

  it('keeps diamond branches in the same rank', () => {
    const tables = [table('a'), table('b'), table('c'), table('d')];
    const positions = layoutErDiagram(
      tables,
      [
        relation('a', 'b'),
        relation('a', 'c'),
        relation('b', 'd'),
        relation('c', 'd'),
      ],
      sizes(['a', 'b', 'c', 'd']),
    );

    expect(positions.b!.x).toBe(positions.c!.x);
    expect(positions.a!.x).toBeLessThan(positions.b!.x);
    expect(positions.d!.x).toBeGreaterThan(positions.b!.x);
    expectNoOverlap(positions);
  });

  it('handles cycles without throwing or overlapping', () => {
    const tables = [table('a'), table('b'), table('c')];
    const positions = layoutErDiagram(
      tables,
      [relation('a', 'b'), relation('b', 'c'), relation('c', 'a')],
      sizes(['a', 'b', 'c']),
    );

    expect(Object.keys(positions)).toHaveLength(3);
    expectNoOverlap(positions);
  });

  it('stacks disconnected components vertically', () => {
    const tables = [table('a'), table('b'), table('c'), table('d')];
    const positions = layoutErDiagram(
      tables,
      [relation('a', 'b'), relation('c', 'd')],
      sizes(['a', 'b', 'c', 'd']),
    );

    const firstBottom = Math.max(positions.a!.y, positions.b!.y);
    const secondTop = Math.min(positions.c!.y, positions.d!.y);

    expect(firstBottom).toBeLessThan(secondTop);
    expectNoOverlap(positions);
  });

  it('ignores self relations and duplicate edges', () => {
    const tables = [table('a'), table('b')];
    const positions = layoutErDiagram(
      tables,
      [relation('a', 'a'), relation('a', 'b'), relation('a', 'b')],
      sizes(['a', 'b']),
    );

    expect(positions.a!.x).toBeLessThan(positions.b!.x);
    expectNoOverlap(positions);
  });

  it('is deterministic', () => {
    const tables = [table('a'), table('b'), table('c'), table('d')];
    const relations = [
      relation('a', 'b'),
      relation('a', 'c'),
      relation('b', 'd'),
    ];
    const first = layoutErDiagram(
      tables,
      relations,
      sizes(['a', 'b', 'c', 'd']),
    );
    const second = layoutErDiagram(
      tables,
      relations,
      sizes(['a', 'b', 'c', 'd']),
    );

    expect(first).toEqual(second);
  });
});
