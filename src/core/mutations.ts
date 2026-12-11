import type { ErDiagramData, ErField, ErRelation, ErTable } from './types';
import { createErId } from './model';

export interface ErFieldInput {
  id?: string;
  name: string;
  description?: string;
  isPrimary?: boolean;
  isForeign?: boolean;
}

export interface ErTableInput {
  id?: string;
  database: string;
  name: string;
  description?: string;
  fields?: ErFieldInput[];
}

export interface ErTablePatch {
  database?: string;
  name?: string;
  description?: string;
  /** 传入时整体替换字段列表；未传时保留原字段。 */
  fields?: ErFieldInput[];
}

export interface ErFieldPatch {
  name?: string;
  description?: string;
  isPrimary?: boolean;
  isForeign?: boolean;
}

export interface ErRelationInput {
  id?: string;
  sourceTableId: string;
  sourceFieldId: string;
  targetTableId: string;
  targetFieldId: string;
}

function toField(input: ErFieldInput): ErField {
  return {
    id: input.id || createErId('field'),
    name: input.name.trim(),
    ...(input.description?.trim()
      ? { description: input.description.trim() }
      : {}),
    isPrimary: Boolean(input.isPrimary),
    isForeign: Boolean(input.isForeign),
  };
}

function hasTable(data: ErDiagramData, tableId: string): boolean {
  return data.tables.some((table) => table.id === tableId);
}

function findField(
  data: ErDiagramData,
  tableId: string,
  fieldId: string,
): ErField | undefined {
  return data.tables
    .find((table) => table.id === tableId)
    ?.fields.find((field) => field.id === fieldId);
}

function removeRelationsForTable(
  data: ErDiagramData,
  tableId: string,
): ErRelation[] {
  return data.relations.filter(
    (relation) =>
      relation.sourceTableId !== tableId && relation.targetTableId !== tableId,
  );
}

function removeRelationsForField(
  data: ErDiagramData,
  tableId: string,
  fieldId: string,
): ErRelation[] {
  return data.relations.filter(
    (relation) =>
      !(
        (relation.sourceTableId === tableId &&
          relation.sourceFieldId === fieldId) ||
        (relation.targetTableId === tableId &&
          relation.targetFieldId === fieldId)
      ),
  );
}

export function addTable(
  data: ErDiagramData,
  input: ErTableInput,
): { data: ErDiagramData; tableId: string } {
  const tableId = input.id || createErId('table');
  const table: ErTable = {
    id: tableId,
    database: input.database.trim(),
    name: input.name.trim(),
    ...(input.description?.trim()
      ? { description: input.description.trim() }
      : {}),
    fields: (input.fields ?? []).map(toField),
  };

  return {
    data: {
      tables: [...data.tables, table],
      relations: data.relations,
    },
    tableId,
  };
}

export function updateTable(
  data: ErDiagramData,
  tableId: string,
  patch: ErTablePatch,
): ErDiagramData {
  const current = data.tables.find((table) => table.id === tableId);
  if (!current) return data;

  const nextFields = patch.fields ? patch.fields.map(toField) : current.fields;
  const nextFieldIds = new Set(nextFields.map((field) => field.id));
  const removedFieldIds = current.fields
    .filter((field) => !nextFieldIds.has(field.id))
    .map((field) => field.id);

  let relations = data.relations;
  if (removedFieldIds.length > 0) {
    const removed = new Set(removedFieldIds);
    relations = relations.filter(
      (relation) =>
        !(
          (relation.sourceTableId === tableId &&
            removed.has(relation.sourceFieldId)) ||
          (relation.targetTableId === tableId &&
            removed.has(relation.targetFieldId))
        ),
    );
  }

  const nextTable: ErTable = {
    ...current,
    database:
      patch.database !== undefined ? patch.database.trim() : current.database,
    name: patch.name !== undefined ? patch.name.trim() : current.name,
    ...(patch.description !== undefined
      ? patch.description.trim()
        ? { description: patch.description.trim() }
        : {}
      : current.description
        ? { description: current.description }
        : {}),
    fields: nextFields,
  };

  return {
    tables: data.tables.map((table) =>
      table.id === tableId ? nextTable : table,
    ),
    relations,
  };
}

export function deleteTable(
  data: ErDiagramData,
  tableId: string,
): ErDiagramData {
  return {
    tables: data.tables.filter((table) => table.id !== tableId),
    relations: removeRelationsForTable(data, tableId),
  };
}

export function addField(
  data: ErDiagramData,
  tableId: string,
  input: ErFieldInput,
): { data: ErDiagramData; fieldId: string } {
  const table = data.tables.find((item) => item.id === tableId);
  if (!table) return { data, fieldId: '' };

  const field = toField(input);
  return {
    data: {
      tables: data.tables.map((item) =>
        item.id === tableId
          ? { ...item, fields: [...item.fields, field] }
          : item,
      ),
      relations: data.relations,
    },
    fieldId: field.id,
  };
}

export function updateField(
  data: ErDiagramData,
  tableId: string,
  fieldId: string,
  patch: ErFieldPatch,
): ErDiagramData {
  const table = data.tables.find((item) => item.id === tableId);
  if (!table || !findField(data, tableId, fieldId)) return data;

  return {
    tables: data.tables.map((item) => {
      if (item.id !== tableId) return item;
      return {
        ...item,
        fields: item.fields.map((field) => {
          if (field.id !== fieldId) return field;
          return {
            ...field,
            name: patch.name !== undefined ? patch.name.trim() : field.name,
            ...(patch.description !== undefined
              ? patch.description.trim()
                ? { description: patch.description.trim() }
                : {}
              : field.description
                ? { description: field.description }
                : {}),
            isPrimary:
              patch.isPrimary !== undefined
                ? patch.isPrimary
                : Boolean(field.isPrimary),
            isForeign:
              patch.isForeign !== undefined
                ? patch.isForeign
                : Boolean(field.isForeign),
          };
        }),
      };
    }),
    relations: data.relations,
  };
}

export function deleteField(
  data: ErDiagramData,
  tableId: string,
  fieldId: string,
): ErDiagramData {
  const table = data.tables.find((item) => item.id === tableId);
  if (!table || !findField(data, tableId, fieldId)) return data;

  return {
    tables: data.tables.map((item) =>
      item.id === tableId
        ? {
            ...item,
            fields: item.fields.filter((field) => field.id !== fieldId),
          }
        : item,
    ),
    relations: removeRelationsForField(data, tableId, fieldId),
  };
}

function relationEndpointsKey(relation: ErRelationInput): string {
  return [
    relation.sourceTableId,
    relation.sourceFieldId,
    relation.targetTableId,
    relation.targetFieldId,
  ].join('|');
}

function canAddRelation(
  data: ErDiagramData,
  relation: ErRelationInput,
  excludeRelationId?: string,
): boolean {
  if (relation.sourceTableId === relation.targetTableId) return false;
  if (
    !hasTable(data, relation.sourceTableId) ||
    !hasTable(data, relation.targetTableId)
  )
    return false;
  if (!findField(data, relation.sourceTableId, relation.sourceFieldId))
    return false;
  if (!findField(data, relation.targetTableId, relation.targetFieldId))
    return false;
  return !data.relations.some(
    (item) =>
      item.id !== excludeRelationId &&
      relationEndpointsKey(item) === relationEndpointsKey(relation),
  );
}

export function addRelation(
  data: ErDiagramData,
  input: ErRelationInput,
): ErDiagramData {
  if (!canAddRelation(data, input)) return data;

  return {
    tables: data.tables,
    relations: [
      ...data.relations,
      {
        id: input.id || createErId('relation'),
        sourceTableId: input.sourceTableId,
        sourceFieldId: input.sourceFieldId,
        targetTableId: input.targetTableId,
        targetFieldId: input.targetFieldId,
      },
    ],
  };
}

export function updateRelation(
  data: ErDiagramData,
  relationId: string,
  input: ErRelationInput,
): ErDiagramData {
  const current = data.relations.find((relation) => relation.id === relationId);
  if (!current || !canAddRelation(data, input, relationId)) return data;

  return {
    tables: data.tables,
    relations: data.relations.map((relation) =>
      relation.id === relationId
        ? {
            id: relationId,
            sourceTableId: input.sourceTableId,
            sourceFieldId: input.sourceFieldId,
            targetTableId: input.targetTableId,
            targetFieldId: input.targetFieldId,
          }
        : relation,
    ),
  };
}

export function deleteRelation(
  data: ErDiagramData,
  relationId: string,
): ErDiagramData {
  return {
    tables: data.tables,
    relations: data.relations.filter((relation) => relation.id !== relationId),
  };
}
