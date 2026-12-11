import type { ErDiagramData, ErRelation, ErTable } from './types';
import type { RelationDraft, TableDraft } from './validation';
import { createErId, DEFAULT_DATABASE, uniqueTableName } from './model';

export function serializeTableDraft(draft: TableDraft): string {
  return JSON.stringify({
    database: draft.database,
    name: draft.name,
    description: draft.description,
    fields: draft.fields.map((field) => ({
      id: field.id,
      name: field.name,
      description: field.description,
      isPrimary: field.isPrimary,
      isForeign: field.isForeign,
    })),
  });
}

export function uniqueDraftFieldName(draft: TableDraft): string {
  const used = new Set(
    draft.fields.map((field) => field.name.trim().toLowerCase()),
  );
  if (!used.has('field')) return 'field';

  let index = 1;
  while (used.has(`field_${index}`)) index += 1;
  return `field_${index}`;
}

export function toTableDraft(table: ErTable): TableDraft {
  return {
    id: table.id,
    database: table.database,
    name: table.name,
    description: table.description ?? '',
    fields: table.fields.map((field) => ({
      id: field.id,
      name: field.name,
      description: field.description ?? '',
      isPrimary: Boolean(field.isPrimary),
      isForeign: Boolean(field.isForeign),
    })),
  };
}

export function createTableDraft(
  data: ErDiagramData,
  preferredDatabase?: string,
): TableDraft {
  const database =
    preferredDatabase?.trim() || data.tables[0]?.database || DEFAULT_DATABASE;

  return {
    id: createErId('table'),
    database,
    name: uniqueTableName(data, database, 'table'),
    description: '',
    fields: [
      {
        id: createErId('field'),
        name: 'id',
        description: '主键',
        isPrimary: true,
        isForeign: false,
      },
    ],
  };
}

export function serializeRelationDraft(draft: RelationDraft): string {
  return JSON.stringify({
    sourceTableId: draft.sourceTableId,
    sourceFieldId: draft.sourceFieldId,
    targetTableId: draft.targetTableId,
    targetFieldId: draft.targetFieldId,
  });
}

export function toRelationDraft(relation: ErRelation): RelationDraft {
  return {
    id: relation.id,
    sourceTableId: relation.sourceTableId,
    sourceFieldId: relation.sourceFieldId,
    targetTableId: relation.targetTableId,
    targetFieldId: relation.targetFieldId,
  };
}

function firstFieldId(table: ErTable | undefined): string {
  return table?.fields[0]?.id ?? '';
}

export function createRelationDraft(
  data: ErDiagramData,
  preferredSourceTableId?: string,
): RelationDraft | undefined {
  const tables = data.tables;
  if (tables.length < 2) return undefined;

  const source =
    tables.find((table) => table.id === preferredSourceTableId) ?? tables[0];
  if (!source) return undefined;

  const target = tables.find((table) => table.id !== source.id);
  if (!target) return undefined;

  return {
    id: createErId('relation'),
    sourceTableId: source.id,
    sourceFieldId: firstFieldId(source),
    targetTableId: target.id,
    targetFieldId: firstFieldId(target),
  };
}
