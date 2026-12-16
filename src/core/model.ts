import type { ErDiagramData, ErField, ErRelation, ErTable } from './types';

export const DEFAULT_DATABASE = 'default';

let idCounter = 0;

/** 生成会话内唯一的稳定 ID；不使用 crypto.randomUUID，兼容非安全上下文。 */
export function createErId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

export function createEmptyData(): ErDiagramData {
  return { tables: [], relations: [] };
}

export function cloneData(data: ErDiagramData): ErDiagramData {
  return {
    tables: data.tables.map((table) => ({
      id: table.id,
      database: table.database,
      name: table.name,
      ...(table.description ? { description: table.description } : {}),
      fields: table.fields.map((field) => ({
        id: field.id,
        name: field.name,
        ...(field.description ? { description: field.description } : {}),
        isPrimary: Boolean(field.isPrimary),
        isForeign: Boolean(field.isForeign),
      })),
    })),
    relations: data.relations.map((relation) => ({ ...relation })),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function optionalText(value: unknown): string | undefined {
  const normalized = text(value);
  return normalized || undefined;
}

/**
 * 将宿主数据归一为安全的 ErDiagramData：
 * - 缺 ID 用索引回退；缺 database 归一为 default
 * - 丢弃悬空关系、重复 ID、完全重复关系
 * - 保留宿主已有的同表自联（MVP 编辑器禁止创建，但不在归一化阶段丢数据）
 */
export function normalizeData(input: unknown): ErDiagramData {
  const root = isRecord(input) ? input : {};
  const rawTables = Array.isArray(root.tables) ? root.tables : [];
  const tables: ErTable[] = [];
  const tableIds = new Set<string>();
  const fieldIds = new Set<string>();

  rawTables.forEach((rawTable, tableIndex) => {
    if (!isRecord(rawTable)) return;

    const id = text(rawTable.id) || `t_${tableIndex}`;
    if (tableIds.has(id)) return;
    tableIds.add(id);

    const rawFields = Array.isArray(rawTable.fields) ? rawTable.fields : [];
    const fields: ErField[] = [];

    rawFields.forEach((rawField, fieldIndex) => {
      if (!isRecord(rawField)) return;

      const fieldId = text(rawField.id) || `f_${id}_${fieldIndex}`;
      if (fieldIds.has(fieldId)) return;
      fieldIds.add(fieldId);

      fields.push({
        id: fieldId,
        name: text(rawField.name) || fieldId,
        description: optionalText(rawField.description),
        isPrimary: Boolean(rawField.isPrimary),
        isForeign: Boolean(rawField.isForeign),
      });
    });

    tables.push({
      id,
      database: text(rawTable.database) || DEFAULT_DATABASE,
      name: text(rawTable.name) || id,
      description: optionalText(rawTable.description),
      fields,
    });
  });

  const tableMap = new Map(tables.map((table) => [table.id, table]));
  const rawRelations = Array.isArray(root.relations) ? root.relations : [];
  const relations: ErRelation[] = [];
  const relationIds = new Set<string>();
  const endpoints = new Set<string>();

  rawRelations.forEach((rawRelation, relationIndex) => {
    if (!isRecord(rawRelation)) return;

    const id = text(rawRelation.id) || `r_${relationIndex}`;
    if (relationIds.has(id)) return;

    const sourceTableId = text(rawRelation.sourceTableId);
    const sourceFieldId = text(rawRelation.sourceFieldId);
    const targetTableId = text(rawRelation.targetTableId);
    const targetFieldId = text(rawRelation.targetFieldId);

    const sourceTable = tableMap.get(sourceTableId);
    const targetTable = tableMap.get(targetTableId);
    if (!sourceTable || !targetTable) return;
    if (!sourceTable.fields.some((field) => field.id === sourceFieldId)) return;
    if (!targetTable.fields.some((field) => field.id === targetFieldId)) return;

    const endpointKey = [
      sourceTableId,
      sourceFieldId,
      targetTableId,
      targetFieldId,
    ].join('|');
    if (endpoints.has(endpointKey)) return;

    relationIds.add(id);
    endpoints.add(endpointKey);
    relations.push({
      id,
      sourceTableId,
      sourceFieldId,
      targetTableId,
      targetFieldId,
    });
  });

  return { tables, relations };
}

/**
 * 稳定序列化：表/字段保留顺序，关系按 ID 排序。
 * 用于宿主回写的语义比较与 change 回声抑制。
 */
export function serializeData(data: ErDiagramData): string {
  const tables = data.tables.map((table) => ({
    id: table.id,
    database: table.database,
    name: table.name,
    ...(table.description ? { description: table.description } : {}),
    fields: table.fields.map((field) => ({
      id: field.id,
      name: field.name,
      ...(field.description ? { description: field.description } : {}),
      isPrimary: Boolean(field.isPrimary),
      isForeign: Boolean(field.isForeign),
    })),
  }));

  const relations = [...data.relations]
    .sort((left, right) => left.id.localeCompare(right.id))
    .map((relation) => ({ ...relation }));

  return JSON.stringify({ tables, relations });
}

export function areDataEqual(
  left: ErDiagramData,
  right: ErDiagramData,
): boolean {
  return serializeData(left) === serializeData(right);
}

export function getTable(
  data: ErDiagramData,
  tableId: string,
): ErTable | undefined {
  return data.tables.find((table) => table.id === tableId);
}

export function getField(table: ErTable, fieldId: string): ErField | undefined {
  return table.fields.find((field) => field.id === fieldId);
}

/** 按出现顺序返回所有库名。 */
export function getDatabases(data: ErDiagramData): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  data.tables.forEach((table) => {
    if (seen.has(table.database)) return;
    seen.add(table.database);
    result.push(table.database);
  });
  return result;
}

/** 单库 default 时省略前缀；出现非 default 库时所有表都显示库前缀。 */
export function shouldShowDatabasePrefix(data: ErDiagramData): boolean {
  const databases = getDatabases(data);
  return (
    databases.length > 1 ||
    (databases.length === 1 && databases[0] !== DEFAULT_DATABASE)
  );
}

/** 参与任意关系的字段集合，用于表卡片高亮。 */
export function getConnectedFieldIds(
  data: ErDiagramData,
): Record<string, string[]> {
  const result: Record<string, string[]> = {};

  const add = (tableId: string, fieldId: string) => {
    const fields = result[tableId] ?? [];
    if (!fields.includes(fieldId)) fields.push(fieldId);
    result[tableId] = fields;
  };

  data.relations.forEach((relation) => {
    add(relation.sourceTableId, relation.sourceFieldId);
    add(relation.targetTableId, relation.targetFieldId);
  });

  return result;
}

/** 返回参与指定表的字段级关系 ID。 */
export function getTableRelationIds(
  data: ErDiagramData,
  tableId: string,
): string[] {
  return data.relations
    .filter(
      (relation) =>
        relation.sourceTableId === tableId ||
        relation.targetTableId === tableId,
    )
    .map((relation) => relation.id);
}

export function countTableRelations(
  data: ErDiagramData,
  tableId: string,
): number {
  return getTableRelationIds(data, tableId).length;
}

export function countFieldRelations(
  data: ErDiagramData,
  tableId: string,
  fieldId: string,
): number {
  return data.relations.filter(
    (relation) =>
      (relation.sourceTableId === tableId &&
        relation.sourceFieldId === fieldId) ||
      (relation.targetTableId === tableId &&
        relation.targetFieldId === fieldId),
  ).length;
}

export interface ErTableNameParts {
  databasePrefix?: string;
  name: string;
}

/** 表名展示的统一拆分：库前缀包含分隔点，是否显示由调用方决定。 */
export function getTableDisplayNameParts(
  table: ErTable,
  showDatabasePrefix: boolean,
): ErTableNameParts {
  return {
    databasePrefix: showDatabasePrefix ? `${table.database}.` : undefined,
    name: table.name,
  };
}

export function getTableDisplayName(
  table: ErTable,
  showDatabasePrefix: boolean,
): string {
  const parts = getTableDisplayNameParts(table, showDatabasePrefix);
  return `${parts.databasePrefix ?? ''}${parts.name}`;
}

export function uniqueTableName(
  data: ErDiagramData,
  database: string,
  base = 'table',
): string {
  const target = database.trim().toLowerCase();
  const used = new Set(
    data.tables
      .filter((table) => table.database.trim().toLowerCase() === target)
      .map((table) => table.name.trim().toLowerCase()),
  );

  if (!used.has(base.toLowerCase())) return base;

  let index = 1;
  while (used.has(`${base}_${index}`.toLowerCase())) index += 1;
  return `${base}_${index}`;
}

export function uniqueFieldName(table: ErTable, base = 'field'): string {
  const used = new Set(
    table.fields.map((field) => field.name.trim().toLowerCase()),
  );
  if (!used.has(base.toLowerCase())) return base;

  let index = 1;
  while (used.has(`${base}_${index}`.toLowerCase())) index += 1;
  return `${base}_${index}`;
}
