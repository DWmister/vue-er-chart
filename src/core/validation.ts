import type { ErDiagramData } from './types';
import { getField, getTable } from './model';

export interface FieldDraft {
  id: string;
  name: string;
  description: string;
  isPrimary: boolean;
  isForeign: boolean;
}

export interface TableDraft {
  id: string;
  database: string;
  name: string;
  description: string;
  fields: FieldDraft[];
}

export interface RelationDraft {
  id: string;
  sourceTableId: string;
  sourceFieldId: string;
  targetTableId: string;
  targetFieldId: string;
}

export type ErValidationErrors = Record<string, string>;

function normalized(value: string): string {
  return value.trim().toLowerCase();
}

export function validateTableDraft(
  data: ErDiagramData,
  draft: TableDraft,
  editingTableId?: string,
): ErValidationErrors {
  const errors: ErValidationErrors = {};
  const database = draft.database.trim();
  const name = draft.name.trim();

  if (!database) errors.database = '库名不能为空';
  if (!name) errors.name = '表名不能为空';

  if (database && name) {
    const duplicated = data.tables.some(
      (table) =>
        table.id !== editingTableId &&
        normalized(table.database) === normalized(database) &&
        normalized(table.name) === normalized(name),
    );
    if (duplicated) errors.name = '同一库内已存在同名表';
  }

  if (draft.fields.length === 0) {
    errors.fields = '至少保留一个字段';
  }

  const fieldNames = new Set<string>();
  const fieldIds = new Set<string>();

  draft.fields.forEach((field) => {
    const fieldName = field.name.trim();
    const key = normalized(fieldName);

    if (!fieldName) {
      errors[`field.${field.id}.name`] = '字段名不能为空';
    } else if (fieldNames.has(key)) {
      errors[`field.${field.id}.name`] = '字段名不能重复';
    }

    if (fieldIds.has(field.id)) {
      errors[`field.${field.id}.form`] = '字段 ID 重复';
    }

    fieldNames.add(key);
    fieldIds.add(field.id);
  });

  return errors;
}

export function validateRelationDraft(
  data: ErDiagramData,
  draft: RelationDraft,
  editingRelationId?: string,
): ErValidationErrors {
  const errors: ErValidationErrors = {};

  const sourceTable = getTable(data, draft.sourceTableId);
  const targetTable = getTable(data, draft.targetTableId);

  if (!sourceTable) errors.sourceTableId = '请选择源表';
  if (!targetTable) errors.targetTableId = '请选择目标表';

  const sourceField = sourceTable
    ? getField(sourceTable, draft.sourceFieldId)
    : undefined;
  const targetField = targetTable
    ? getField(targetTable, draft.targetFieldId)
    : undefined;

  if (!sourceField) errors.sourceFieldId = '请选择源字段';
  if (!targetField) errors.targetFieldId = '请选择目标字段';

  if (sourceTable && targetTable && sourceTable.id === targetTable.id) {
    errors.form = '暂不支持同一张表自联，请选择其他表';
  }

  if (
    sourceTable &&
    targetTable &&
    sourceField &&
    targetField &&
    sourceTable.id === targetTable.id &&
    sourceField.id === targetField.id
  ) {
    errors.form = errors.form ?? '源字段和目标字段不能相同';
  }

  const duplicated = data.relations.some(
    (relation) =>
      relation.id !== editingRelationId &&
      relation.sourceTableId === draft.sourceTableId &&
      relation.sourceFieldId === draft.sourceFieldId &&
      relation.targetTableId === draft.targetTableId &&
      relation.targetFieldId === draft.targetFieldId,
  );
  if (duplicated && !errors.form) {
    errors.form = '已存在完全相同的字段关系';
  }

  return errors;
}
