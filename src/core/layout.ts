import type { ErPosition, ErRelation, ErSize, ErTable } from './types';
import { ER_LAYOUT_OPTIONS } from './defaults';

export interface ErLayoutOptions {
  rankSep: number;
  nodeSep: number;
  componentGap: number;
}

interface DirectedEdge {
  from: string;
  to: string;
}

interface ComponentLayout {
  positions: Record<string, ErPosition>;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * 内置分层布局，替代 dagre：
 * 建图 -> 弱连通分量 -> DFS 破环 -> 最长路径分层 -> barycenter 排序 -> 坐标 -> 分量堆叠。
 */
export function layoutErDiagram(
  tables: ErTable[],
  relations: ErRelation[],
  sizes: Record<string, ErSize>,
  options?: Partial<ErLayoutOptions>,
): Record<string, ErPosition> {
  const rankSep = options?.rankSep ?? ER_LAYOUT_OPTIONS.rankSep;
  const nodeSep = options?.nodeSep ?? ER_LAYOUT_OPTIONS.nodeSep;
  const componentGap = options?.componentGap ?? ER_LAYOUT_OPTIONS.componentGap;

  const tableIds = tables
    .filter((table) => sizes[table.id])
    .map((table) => table.id);
  if (tableIds.length === 0) return {};

  const order = new Map(tableIds.map((id, index) => [id, index]));
  const sizeOf = (id: string): ErSize => sizes[id] ?? { width: 0, height: 0 };
  const orderOf = (id: string): number => order.get(id) ?? 0;

  const adjacency = new Map<string, Set<string>>();
  tableIds.forEach((id) => adjacency.set(id, new Set<string>()));

  const addNeighbor = (
    map: Map<string, Set<string>>,
    from: string,
    to: string,
  ) => {
    const set = map.get(from);
    if (set) set.add(to);
  };

  const edges: DirectedEdge[] = [];
  const seenEdges = new Set<string>();

  relations.forEach((relation) => {
    const { sourceTableId, targetTableId } = relation;
    if (!order.has(sourceTableId) || !order.has(targetTableId)) return;
    if (sourceTableId === targetTableId) return;

    const key = `${sourceTableId}->${targetTableId}`;
    if (seenEdges.has(key)) return;
    seenEdges.add(key);
    edges.push({ from: sourceTableId, to: targetTableId });
    addNeighbor(adjacency, sourceTableId, targetTableId);
    addNeighbor(adjacency, targetTableId, sourceTableId);
  });

  // 弱连通分量
  const visited = new Set<string>();
  const components: string[][] = [];

  tableIds.forEach((startId) => {
    if (visited.has(startId)) return;

    const component: string[] = [];
    const queue: string[] = [startId];
    visited.add(startId);

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;
      component.push(current);

      const neighbors = adjacency.get(current);
      if (!neighbors) continue;
      neighbors.forEach((neighbor) => {
        if (visited.has(neighbor)) return;
        visited.add(neighbor);
        queue.push(neighbor);
      });
    }

    component.sort((left, right) => orderOf(left) - orderOf(right));
    components.push(component);
  });

  components.sort(
    (left, right) => orderOf(left[0] ?? '') - orderOf(right[0] ?? ''),
  );

  const result: Record<string, ErPosition> = {};
  let offsetY = 0;

  components.forEach((component) => {
    const componentSet = new Set(component);
    const componentEdges = edges.filter(
      (edge) => componentSet.has(edge.from) && componentSet.has(edge.to),
    );
    const layout = layoutComponent(
      component,
      componentEdges,
      sizeOf,
      orderOf,
      rankSep,
      nodeSep,
    );

    component.forEach((id) => {
      const position = layout.positions[id];
      if (!position) return;
      result[id] = {
        x: position.x - layout.minX,
        y: position.y - layout.minY + offsetY,
      };
    });

    offsetY += layout.maxY - layout.minY + componentGap;
  });

  return result;
}

function layoutComponent(
  ids: string[],
  edges: DirectedEdge[],
  sizeOf: (id: string) => ErSize,
  orderOf: (id: string) => number,
  rankSep: number,
  nodeSep: number,
): ComponentLayout {
  const outgoing = new Map<string, string[]>();
  ids.forEach((id) => outgoing.set(id, []));
  edges.forEach((edge) => {
    const list = outgoing.get(edge.from);
    if (list) list.push(edge.to);
  });
  outgoing.forEach((list) =>
    list.sort((left, right) => orderOf(left) - orderOf(right)),
  );

  // DFS 破环，标记回边
  const state = new Map<string, 0 | 1 | 2>();
  const backEdges = new Set<string>();

  const visit = (node: string) => {
    state.set(node, 1);

    const nextNodes = outgoing.get(node) ?? [];
    nextNodes.forEach((next) => {
      const nextState = state.get(next) ?? 0;
      if (nextState === 0) {
        visit(next);
      } else if (nextState === 1) {
        backEdges.add(`${node}->${next}`);
      }
    });

    state.set(node, 2);
  };

  ids.forEach((id) => {
    if ((state.get(id) ?? 0) === 0) visit(id);
  });

  const dagEdges = edges.filter(
    (edge) => !backEdges.has(`${edge.from}->${edge.to}`),
  );
  const dagOutgoing = new Map<string, string[]>();
  const dagIncoming = new Map<string, string[]>();
  ids.forEach((id) => {
    dagOutgoing.set(id, []);
    dagIncoming.set(id, []);
  });

  const indegree = new Map<string, number>();
  ids.forEach((id) => indegree.set(id, 0));

  dagEdges.forEach((edge) => {
    dagOutgoing.get(edge.from)?.push(edge.to);
    dagIncoming.get(edge.to)?.push(edge.from);
    indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
  });

  dagOutgoing.forEach((list) =>
    list.sort((left, right) => orderOf(left) - orderOf(right)),
  );
  dagIncoming.forEach((list) =>
    list.sort((left, right) => orderOf(left) - orderOf(right)),
  );

  // 最长路径分层
  const rank = new Map<string, number>();
  ids.forEach((id) => rank.set(id, 0));

  const queue = ids
    .filter((id) => (indegree.get(id) ?? 0) === 0)
    .sort((left, right) => orderOf(left) - orderOf(right));

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;

    const nextNodes = dagOutgoing.get(current) ?? [];
    nextNodes.forEach((next) => {
      rank.set(
        next,
        Math.max(rank.get(next) ?? 0, (rank.get(current) ?? 0) + 1),
      );
      const nextIndegree = (indegree.get(next) ?? 0) - 1;
      indegree.set(next, nextIndegree);
      if (nextIndegree === 0) queue.push(next);
    });

    queue.sort((left, right) => orderOf(left) - orderOf(right));
  }

  const layers = new Map<number, string[]>();
  ids.forEach((id) => {
    const currentRank = rank.get(id) ?? 0;
    const layer = layers.get(currentRank) ?? [];
    layer.push(id);
    layers.set(currentRank, layer);
  });

  layers.forEach((layer) =>
    layer.sort((left, right) => orderOf(left) - orderOf(right)),
  );
  const ranks = [...layers.keys()].sort((left, right) => left - right);

  const positionInLayer = (layer: string[]): Map<string, number> =>
    new Map(layer.map((id, index) => [id, index]));

  const averageNeighborPosition = (
    node: string,
    neighbors: Map<string, string[]>,
    neighborPositions: Map<string, number>,
  ): number | undefined => {
    const list = neighbors.get(node) ?? [];
    const values = list
      .map((neighbor) => neighborPositions.get(neighbor))
      .filter((value): value is number => value !== undefined);
    if (values.length === 0) return undefined;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
  };

  // barycenter 扫描，减少交叉
  for (let iteration = 0; iteration < 4; iteration += 1) {
    for (let rankIndex = 1; rankIndex < ranks.length; rankIndex += 1) {
      const layer = layers.get(ranks[rankIndex] ?? 0);
      const previous = layers.get(ranks[rankIndex - 1] ?? 0);
      if (!layer || !previous) continue;
      const previousPositions = positionInLayer(previous);
      layer.sort((left, right) => {
        const leftScore = averageNeighborPosition(
          left,
          dagIncoming,
          previousPositions,
        );
        const rightScore = averageNeighborPosition(
          right,
          dagIncoming,
          previousPositions,
        );
        if (leftScore === undefined && rightScore === undefined)
          return orderOf(left) - orderOf(right);
        if (leftScore === undefined) return 1;
        if (rightScore === undefined) return -1;
        if (leftScore !== rightScore) return leftScore - rightScore;
        return orderOf(left) - orderOf(right);
      });
    }

    for (let rankIndex = ranks.length - 2; rankIndex >= 0; rankIndex -= 1) {
      const layer = layers.get(ranks[rankIndex] ?? 0);
      const next = layers.get(ranks[rankIndex + 1] ?? 0);
      if (!layer || !next) continue;
      const nextPositions = positionInLayer(next);
      layer.sort((left, right) => {
        const leftScore = averageNeighborPosition(
          left,
          dagOutgoing,
          nextPositions,
        );
        const rightScore = averageNeighborPosition(
          right,
          dagOutgoing,
          nextPositions,
        );
        if (leftScore === undefined && rightScore === undefined)
          return orderOf(left) - orderOf(right);
        if (leftScore === undefined) return 1;
        if (rightScore === undefined) return -1;
        if (leftScore !== rightScore) return leftScore - rightScore;
        return orderOf(left) - orderOf(right);
      });
    }
  }

  const positions: Record<string, ErPosition> = {};
  let x = 0;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  ranks.forEach((rankValue) => {
    const layer = layers.get(rankValue) ?? [];
    if (layer.length === 0) return;

    const maxWidth = Math.max(...layer.map((id) => sizeOf(id).width), 1);
    const totalHeight =
      layer.reduce((sum, id) => sum + sizeOf(id).height, 0) +
      nodeSep * Math.max(layer.length - 1, 0);
    let y = -totalHeight / 2;

    layer.forEach((id) => {
      const size = sizeOf(id);
      positions[id] = { x, y };
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + size.width);
      maxY = Math.max(maxY, y + size.height);
      y += size.height + nodeSep;
    });

    x += maxWidth + rankSep;
  });

  return {
    positions,
    minX: Number.isFinite(minX) ? minX : 0,
    minY: Number.isFinite(minY) ? minY : 0,
    maxX: Number.isFinite(maxX) ? maxX : 0,
    maxY: Number.isFinite(maxY) ? maxY : 0,
  };
}
