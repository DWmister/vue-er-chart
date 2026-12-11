import { computed, nextTick, ref, watch } from 'vue';
import type {
  ErChangeAction,
  ErDiagramData,
  ErFieldDraftPatch,
  ErRelationDraftPatch,
  ErTableDraftPatch,
  ErTableEditorMode,
} from '../core/types';
import type {
  ErValidationErrors,
  FieldDraft,
  RelationDraft,
  TableDraft,
} from '../core/validation';
import { validateRelationDraft, validateTableDraft } from '../core/validation';
import {
  areDataEqual,
  countFieldRelations,
  countTableRelations,
  createErId,
  getTable,
} from '../core/model';
import {
  addRelation,
  addTable,
  deleteRelation,
  deleteTable,
  updateRelation,
  updateTable,
} from '../core/mutations';
import {
  createRelationDraft,
  createTableDraft,
  serializeRelationDraft,
  serializeTableDraft,
  toRelationDraft,
  toTableDraft,
  uniqueDraftFieldName,
} from '../core/editor-draft';

export interface ErEditorOptions {
  data: () => ErDiagramData;
  commit: (
    next: ErDiagramData,
    action: ErChangeAction,
    targetId: string,
  ) => void;
  onExitEdit: () => void;
}

interface TableEditorState {
  mode: ErTableEditorMode;
  tableId: string;
  draft: TableDraft;
  initial: string;
}

interface RelationEditorState {
  mode: ErTableEditorMode;
  relationId: string;
  draft: RelationDraft;
  initial: string;
}

type ConfirmState =
  | { kind: 'close' }
  | { kind: 'exit' }
  | { kind: 'delete-field'; fieldId: string; count: number }
  | { kind: 'delete-table'; count: number }
  | { kind: 'delete-relation' };

export interface ErSaveResult {
  tableId: string;
  created: boolean;
}

export interface ErRelationSaveResult {
  relationId: string;
  created: boolean;
}

function firstFieldId(table: ReturnType<typeof getTable>): string {
  return table?.fields[0]?.id ?? '';
}

export function useErEditor(options: ErEditorOptions) {
  const tableEditor = ref<TableEditorState | null>(null);
  const relationEditor = ref<RelationEditorState | null>(null);
  const showErrors = ref(false);
  const confirm = ref<ConfirmState | null>(null);

  let focusBeforeOpen: HTMLElement | null = null;

  const dirty = computed(() => {
    const table = tableEditor.value;
    if (table) return serializeTableDraft(table.draft) !== table.initial;

    const relation = relationEditor.value;
    if (relation) {
      return serializeRelationDraft(relation.draft) !== relation.initial;
    }

    return false;
  });

  const tableValidationErrors = computed<ErValidationErrors>(() => {
    const editor = tableEditor.value;
    if (!editor) return {};
    return validateTableDraft(
      options.data(),
      editor.draft,
      editor.mode === 'edit' ? editor.tableId : undefined,
    );
  });

  const relationValidationErrors = computed<ErValidationErrors>(() => {
    const editor = relationEditor.value;
    if (!editor) return {};
    return validateRelationDraft(
      options.data(),
      editor.draft,
      editor.mode === 'edit' ? editor.relationId : undefined,
    );
  });

  const errors = computed<ErValidationErrors>(() =>
    showErrors.value ? tableValidationErrors.value : {},
  );
  const relationErrors = computed<ErValidationErrors>(() =>
    showErrors.value ? relationValidationErrors.value : {},
  );

  const confirmTitle = computed(() => {
    switch (confirm.value?.kind) {
      case 'close':
        return '放弃修改';
      case 'exit':
        return '退出编辑';
      case 'delete-field':
        return '删除字段';
      case 'delete-table':
        return '删除表';
      case 'delete-relation':
        return '删除关系';
      default:
        return '';
    }
  });

  const confirmMessage = computed(() => {
    const state = confirm.value;
    if (!state) return '';

    if (state.kind === 'close') {
      return '当前面板有未保存的修改，确定关闭吗？';
    }

    if (state.kind === 'exit') {
      return '当前面板有未保存的修改，确定退出编辑吗？';
    }

    if (state.kind === 'delete-relation') {
      const relation = relationEditor.value;
      const label = relation ? relationLabel(relation.draft) : '该关系';
      return `关系「${label}」将被删除。确定删除吗？`;
    }

    const editor = tableEditor.value;

    if (state.kind === 'delete-table') {
      const table =
        editor?.mode === 'edit'
          ? getTable(options.data(), editor.tableId)
          : undefined;
      const name = table ? `${table.database}.${table.name}` : '该表';
      return `表「${name}」参与 ${state.count} 条关系，删除后将一并删除。确定删除吗？`;
    }

    const field = editor?.draft.fields.find(
      (item) => item.id === state.fieldId,
    );
    const fieldName = field?.name || '该字段';
    return `字段「${fieldName}」参与 ${state.count} 条关系，保存后将一并删除。确定删除吗？`;
  });

  const confirmText = computed(() => {
    switch (confirm.value?.kind) {
      case 'close':
        return '放弃修改';
      case 'exit':
        return '放弃并退出';
      case 'delete-field':
        return '删除字段';
      case 'delete-table':
        return '删除表';
      case 'delete-relation':
        return '删除关系';
      default:
        return '确定';
    }
  });

  function relationLabel(draft: RelationDraft): string {
    const data = options.data();
    const source = getTable(data, draft.sourceTableId);
    const target = getTable(data, draft.targetTableId);
    const sourceField = source?.fields.find(
      (field) => field.id === draft.sourceFieldId,
    );
    const targetField = target?.fields.find(
      (field) => field.id === draft.targetFieldId,
    );
    const sourceName = source
      ? `${source.database}.${source.name}.${sourceField?.name ?? '?'}`
      : '?';
    const targetName = target
      ? `${target.database}.${target.name}.${targetField?.name ?? '?'}`
      : '?';
    return `${sourceName} → ${targetName}`;
  }

  function rememberFocus() {
    if (typeof document === 'undefined') return;
    focusBeforeOpen =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
  }

  function restoreFocus() {
    const target = focusBeforeOpen;
    focusBeforeOpen = null;
    if (!target || !target.isConnected) return;
    nextTick(() => {
      target.focus();
    });
  }

  function beginPanel() {
    rememberFocus();
    confirm.value = null;
    showErrors.value = false;
    tableEditor.value = null;
    relationEditor.value = null;
  }

  function startTableEditor(mode: ErTableEditorMode, draft: TableDraft) {
    beginPanel();
    tableEditor.value = {
      mode,
      tableId: draft.id,
      draft,
      initial: serializeTableDraft(draft),
    };
  }

  function startRelationEditor(mode: ErTableEditorMode, draft: RelationDraft) {
    beginPanel();
    relationEditor.value = {
      mode,
      relationId: draft.id,
      draft,
      initial: serializeRelationDraft(draft),
    };
  }

  function openTableEditor(tableId: string) {
    if (tableEditor.value || relationEditor.value) return;
    const table = getTable(options.data(), tableId);
    if (!table) return;
    startTableEditor('edit', toTableDraft(table));
  }

  function openTableCreate(preferredDatabase?: string) {
    if (tableEditor.value || relationEditor.value) return;
    startTableEditor(
      'create',
      createTableDraft(options.data(), preferredDatabase),
    );
  }

  function openRelationCreate(preferredSourceTableId?: string) {
    if (tableEditor.value || relationEditor.value) return;
    const draft = createRelationDraft(options.data(), preferredSourceTableId);
    if (!draft) return;
    startRelationEditor('create', draft);
  }

  function openRelationEditor(relationId: string) {
    if (tableEditor.value || relationEditor.value) return;
    const relation = options
      .data()
      .relations.find((item) => item.id === relationId);
    if (!relation) return;
    startRelationEditor('edit', toRelationDraft(relation));
  }

  function closeEditor(restore = true) {
    tableEditor.value = null;
    relationEditor.value = null;
    confirm.value = null;
    showErrors.value = false;
    if (restore) restoreFocus();
  }

  function updateTableMeta(patch: ErTableDraftPatch) {
    const editor = tableEditor.value;
    if (!editor) return;
    editor.draft = {
      ...editor.draft,
      ...(patch.database !== undefined ? { database: patch.database } : {}),
      ...(patch.name !== undefined ? { name: patch.name } : {}),
      ...(patch.description !== undefined
        ? { description: patch.description }
        : {}),
    };
  }

  function updateField(fieldId: string, patch: ErFieldDraftPatch) {
    const editor = tableEditor.value;
    if (!editor) return;

    editor.draft.fields = editor.draft.fields.map((field) => {
      if (field.id !== fieldId) return field;
      return {
        ...field,
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.description !== undefined
          ? { description: patch.description }
          : {}),
        ...(patch.isPrimary !== undefined
          ? { isPrimary: patch.isPrimary }
          : {}),
        ...(patch.isForeign !== undefined
          ? { isForeign: patch.isForeign }
          : {}),
      };
    });
  }

  function addField() {
    const editor = tableEditor.value;
    if (!editor) return;

    const field: FieldDraft = {
      id: createErId('field'),
      name: uniqueDraftFieldName(editor.draft),
      description: '',
      isPrimary: false,
      isForeign: false,
    };
    editor.draft.fields = [...editor.draft.fields, field];
  }

  function removeFieldFromDraft(fieldId: string) {
    const editor = tableEditor.value;
    if (!editor || editor.draft.fields.length <= 1) return;
    editor.draft.fields = editor.draft.fields.filter(
      (field) => field.id !== fieldId,
    );
  }

  function removeField(fieldId: string) {
    const editor = tableEditor.value;
    if (!editor || editor.draft.fields.length <= 1) return;

    const count =
      editor.mode === 'edit'
        ? countFieldRelations(options.data(), editor.tableId, fieldId)
        : 0;

    if (count > 0) {
      confirm.value = { kind: 'delete-field', fieldId, count };
      return;
    }

    removeFieldFromDraft(fieldId);
  }

  function requestDeleteTable() {
    const editor = tableEditor.value;
    if (!editor || editor.mode !== 'edit') return;
    if (!getTable(options.data(), editor.tableId)) return;

    confirm.value = {
      kind: 'delete-table',
      count: countTableRelations(options.data(), editor.tableId),
    };
  }

  function updateRelationDraft(patch: ErRelationDraftPatch) {
    const editor = relationEditor.value;
    if (!editor) return;

    const data = options.data();
    const draft: RelationDraft = { ...editor.draft, ...patch };

    if (patch.sourceTableId !== undefined) {
      const source = getTable(data, draft.sourceTableId);
      if (source && source.id === draft.targetTableId) {
        const nextTarget = data.tables.find((table) => table.id !== source.id);
        if (nextTarget) {
          draft.targetTableId = nextTarget.id;
          draft.targetFieldId = firstFieldId(nextTarget);
        }
      }
      draft.sourceFieldId = firstFieldId(source);
    }

    if (patch.targetTableId !== undefined) {
      const target = getTable(data, draft.targetTableId);
      draft.targetFieldId = firstFieldId(target);
    }

    editor.draft = draft;
  }

  function requestDeleteRelation() {
    const editor = relationEditor.value;
    if (!editor || editor.mode !== 'edit') return;
    confirm.value = { kind: 'delete-relation' };
  }

  function requestClose() {
    if ((!tableEditor.value && !relationEditor.value) || confirm.value) return;
    if (!dirty.value) {
      closeEditor();
      return;
    }
    confirm.value = { kind: 'close' };
  }

  function requestExit() {
    if (confirm.value) return;

    if ((!tableEditor.value && !relationEditor.value) || !dirty.value) {
      closeEditor();
      options.onExitEdit();
      return;
    }

    confirm.value = { kind: 'exit' };
  }

  function acceptConfirm() {
    const state = confirm.value;
    confirm.value = null;
    if (!state) return;

    if (state.kind === 'close') {
      closeEditor();
      return;
    }

    if (state.kind === 'delete-field') {
      removeFieldFromDraft(state.fieldId);
      return;
    }

    if (state.kind === 'delete-table') {
      const editor = tableEditor.value;
      if (!editor) return;
      const data = options.data();
      const next = deleteTable(data, editor.tableId);
      if (!areDataEqual(next, data)) {
        options.commit(next, 'table:delete', editor.tableId);
      }
      closeEditor(false);
      return;
    }

    if (state.kind === 'delete-relation') {
      const editor = relationEditor.value;
      if (!editor) return;
      const data = options.data();
      const next = deleteRelation(data, editor.relationId);
      if (!areDataEqual(next, data)) {
        options.commit(next, 'relation:delete', editor.relationId);
      }
      closeEditor(false);
      return;
    }

    closeEditor();
    options.onExitEdit();
  }

  function cancelConfirm() {
    confirm.value = null;
  }

  function saveTable(): ErSaveResult | undefined {
    const editor = tableEditor.value;
    if (!editor) return;

    showErrors.value = true;
    if (Object.keys(tableValidationErrors.value).length > 0) return;

    const data = options.data();
    const fields = editor.draft.fields.map((field) => ({
      id: field.id,
      name: field.name,
      description: field.description,
      isPrimary: field.isPrimary,
      isForeign: field.isForeign,
    }));

    if (editor.mode === 'create') {
      const result = addTable(data, {
        id: editor.tableId,
        database: editor.draft.database,
        name: editor.draft.name,
        description: editor.draft.description,
        fields,
      });
      options.commit(result.data, 'table:create', result.tableId);
      closeEditor();
      return { tableId: result.tableId, created: true };
    }

    const current = getTable(data, editor.tableId);
    if (!current) {
      closeEditor();
      return;
    }

    const next = updateTable(data, editor.tableId, {
      database: editor.draft.database,
      name: editor.draft.name,
      description: editor.draft.description,
      fields,
    });

    if (areDataEqual(next, data)) {
      closeEditor();
      return { tableId: editor.tableId, created: false };
    }

    options.commit(next, 'table:update', editor.tableId);
    closeEditor();
    return { tableId: editor.tableId, created: false };
  }

  function saveRelation(): ErRelationSaveResult | undefined {
    const editor = relationEditor.value;
    if (!editor) return;

    showErrors.value = true;
    if (Object.keys(relationValidationErrors.value).length > 0) return;

    const data = options.data();
    const relation = {
      id: editor.relationId,
      sourceTableId: editor.draft.sourceTableId,
      sourceFieldId: editor.draft.sourceFieldId,
      targetTableId: editor.draft.targetTableId,
      targetFieldId: editor.draft.targetFieldId,
    };

    if (editor.mode === 'create') {
      const next = addRelation(data, relation);
      if (areDataEqual(next, data)) return;
      options.commit(next, 'relation:create', editor.relationId);
      closeEditor();
      return { relationId: editor.relationId, created: true };
    }

    if (!data.relations.some((item) => item.id === editor.relationId)) {
      closeEditor();
      return;
    }

    const next = updateRelation(data, editor.relationId, relation);
    if (areDataEqual(next, data)) {
      closeEditor();
      return { relationId: editor.relationId, created: false };
    }

    options.commit(next, 'relation:update', editor.relationId);
    closeEditor();
    return { relationId: editor.relationId, created: false };
  }

  watch(
    options.data,
    (data) => {
      const table = tableEditor.value;
      if (table?.mode === 'edit' && !getTable(data, table.tableId)) {
        closeEditor(false);
      }

      const relation = relationEditor.value;
      if (
        relation?.mode === 'edit' &&
        !data.relations.some((item) => item.id === relation.relationId)
      ) {
        closeEditor(false);
      }
    },
    { deep: true },
  );

  return {
    tableEditor,
    relationEditor,
    dirty,
    errors,
    relationErrors,
    confirm,
    confirmTitle,
    confirmMessage,
    confirmText,
    openTableEditor,
    openTableCreate,
    openRelationCreate,
    openRelationEditor,
    closeEditor,
    updateTableMeta,
    updateField,
    addField,
    removeField,
    updateRelation: updateRelationDraft,
    requestDeleteTable,
    requestDeleteRelation,
    requestClose,
    requestExit,
    acceptConfirm,
    cancelConfirm,
    saveTable,
    save: saveTable,
    saveRelation,
  };
}
