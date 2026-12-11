import { effectScope } from 'vue';
import { useErEditor } from '../src/composables/use-er-editor';
import type { ErChangeAction, ErDiagramData } from '../src/core/types';

function createData(): ErDiagramData {
  return {
    tables: [
      {
        id: 't_order',
        database: 'sales',
        name: 'order',
        description: '订单',
        fields: [
          {
            id: 'f_order_id',
            name: 'id',
            description: '主键',
            isPrimary: true,
          },
          {
            id: 'f_order_user_id',
            name: 'user_id',
            description: '用户',
            isForeign: true,
          },
        ],
      },
      {
        id: 't_user',
        database: 'crm',
        name: 'user',
        fields: [
          { id: 'f_user_id', name: 'id', description: '主键', isPrimary: true },
        ],
      },
    ],
    relations: [
      {
        id: 'r_order_user',
        sourceTableId: 't_order',
        sourceFieldId: 'f_order_user_id',
        targetTableId: 't_user',
        targetFieldId: 'f_user_id',
      },
    ],
  };
}

function createRelationData(): ErDiagramData {
  return {
    tables: [
      {
        id: 't_order',
        database: 'sales',
        name: 'order',
        fields: [
          { id: 'f_order_id', name: 'id', isPrimary: true },
          { id: 'f_order_user_id', name: 'user_id', isForeign: true },
        ],
      },
      {
        id: 't_user',
        database: 'crm',
        name: 'user',
        fields: [
          { id: 'f_user_id', name: 'id', isPrimary: true },
          { id: 'f_user_name', name: 'name' },
        ],
      },
      {
        id: 't_product',
        database: 'catalog',
        name: 'product',
        fields: [{ id: 'f_product_id', name: 'id', isPrimary: true }],
      },
      {
        id: 't_order_item',
        database: 'sales',
        name: 'order_item',
        fields: [
          { id: 'f_item_id', name: 'id', isPrimary: true },
          { id: 'f_item_order_id', name: 'order_id', isForeign: true },
          { id: 'f_item_product_id', name: 'product_id', isForeign: true },
        ],
      },
    ],
    relations: [
      {
        id: 'r_order_user',
        sourceTableId: 't_order',
        sourceFieldId: 'f_order_user_id',
        targetTableId: 't_user',
        targetFieldId: 'f_user_id',
      },
    ],
  };
}

function createEditor(initial: ErDiagramData) {
  let data = initial;
  const commits: Array<{
    data: ErDiagramData;
    action: ErChangeAction;
    targetId: string;
  }> = [];
  let exitCount = 0;

  const scope = effectScope();
  const editor = scope.run(() =>
    useErEditor({
      data: () => data,
      commit: (next, action, targetId) => {
        data = next;
        commits.push({ data: next, action, targetId });
      },
      onExitEdit: () => {
        exitCount += 1;
      },
    }),
  );

  if (!editor) throw new Error('failed to create editor');

  return {
    editor,
    commits,
    get data() {
      return data;
    },
    get exitCount() {
      return exitCount;
    },
    stop: () => scope.stop(),
  };
}

describe('er chart editor composable', () => {
  it('opens a table draft and saves field changes without touching table metadata', () => {
    const harness = createEditor(createData());
    const { editor } = harness;

    editor.openTableEditor('t_order');
    expect(editor.tableEditor.value?.draft.name).toBe('order');
    expect(editor.dirty.value).toBe(false);

    editor.updateField('f_order_id', { description: '主键 ID' });
    editor.addField();

    const fields = editor.tableEditor.value?.draft.fields;
    const added = fields ? fields[fields.length - 1] : undefined;
    expect(added).toBeDefined();
    if (!added) throw new Error('field was not added');
    expect(added.name).toBe('field');

    editor.updateField(added.id, {
      name: 'amount',
      description: '金额',
      isForeign: true,
    });

    expect(editor.dirty.value).toBe(true);
    editor.save();

    expect(harness.commits).toHaveLength(1);
    expect(harness.commits[0]?.action).toBe('table:update');
    expect(harness.commits[0]?.targetId).toBe('t_order');
    expect(harness.commits[0]?.data.tables[0]?.name).toBe('order');
    expect(harness.commits[0]?.data.tables[0]?.fields).toHaveLength(3);
    expect(harness.commits[0]?.data.tables[0]?.fields[2]?.name).toBe('amount');
    expect(editor.tableEditor.value).toBeNull();

    harness.stop();
  });

  it('does not emit when saving an unchanged draft', () => {
    const harness = createEditor(createData());
    const { editor } = harness;

    editor.openTableEditor('t_order');
    editor.save();

    expect(harness.commits).toHaveLength(0);
    expect(editor.tableEditor.value).toBeNull();

    harness.stop();
  });

  it('creates a table with metadata and a default id field', () => {
    const harness = createEditor(createData());
    const { editor } = harness;

    editor.openTableCreate('sales');
    expect(editor.tableEditor.value?.mode).toBe('create');
    expect(editor.tableEditor.value?.draft.database).toBe('sales');
    expect(editor.tableEditor.value?.draft.fields[0]?.name).toBe('id');
    expect(editor.tableEditor.value?.draft.fields[0]?.isPrimary).toBe(true);

    editor.updateTableMeta({ name: 'invoice', description: '发票' });
    const result = editor.save();

    expect(result).toEqual({ tableId: expect.any(String), created: true });
    expect(harness.commits).toHaveLength(1);
    expect(harness.commits[0]?.action).toBe('table:create');
    expect(harness.commits[0]?.data.tables).toHaveLength(3);

    const created = harness.commits[0]?.data.tables.find(
      (table) => table.name === 'invoice',
    );
    expect(created?.database).toBe('sales');
    expect(created?.description).toBe('发票');
    expect(created?.fields).toHaveLength(1);
    expect(created?.fields[0]?.name).toBe('id');

    harness.stop();
  });

  it('creates the first table in the default database when the diagram is empty', () => {
    const harness = createEditor({ tables: [], relations: [] });
    const { editor } = harness;

    editor.openTableCreate();
    expect(editor.tableEditor.value?.draft.database).toBe('default');
    expect(editor.tableEditor.value?.draft.name).toBe('table');

    const result = editor.save();
    expect(result?.created).toBe(true);
    expect(harness.commits[0]?.action).toBe('table:create');
    expect(harness.commits[0]?.data.tables).toHaveLength(1);
    expect(harness.commits[0]?.data.tables[0]?.database).toBe('default');

    harness.stop();
  });

  it('updates table metadata without breaking relations', () => {
    const harness = createEditor(createData());
    const { editor } = harness;

    editor.openTableEditor('t_order');
    editor.updateTableMeta({
      database: 'sales_v2',
      name: 'order_v2',
      description: '订单 V2',
    });
    const result = editor.save();

    expect(result).toEqual({ tableId: 't_order', created: false });
    expect(harness.commits).toHaveLength(1);
    expect(harness.commits[0]?.action).toBe('table:update');
    expect(harness.commits[0]?.data.tables[0]).toMatchObject({
      database: 'sales_v2',
      name: 'order_v2',
      description: '订单 V2',
    });
    expect(harness.commits[0]?.data.relations).toHaveLength(1);

    harness.stop();
  });

  it('deletes a table after confirmation and cascades relations', () => {
    const harness = createEditor(createData());
    const { editor } = harness;

    editor.openTableEditor('t_order');
    editor.requestDeleteTable();
    expect(editor.confirm.value).toEqual({ kind: 'delete-table', count: 1 });

    editor.acceptConfirm();

    expect(harness.commits).toHaveLength(1);
    expect(harness.commits[0]?.action).toBe('table:delete');
    expect(harness.commits[0]?.data.tables.map((table) => table.id)).toEqual([
      't_user',
    ]);
    expect(harness.commits[0]?.data.relations).toEqual([]);
    expect(editor.tableEditor.value).toBeNull();

    harness.stop();
  });

  it('creates, updates and deletes a field relation', () => {
    const harness = createEditor(createRelationData());
    const { editor } = harness;

    editor.openRelationCreate('t_order_item');
    expect(editor.relationEditor.value?.mode).toBe('create');
    expect(editor.relationEditor.value?.draft.sourceTableId).toBe(
      't_order_item',
    );
    expect(editor.relationEditor.value?.draft.sourceFieldId).toBe('f_item_id');
    expect(editor.relationEditor.value?.draft.targetTableId).toBe('t_order');
    expect(editor.relationEditor.value?.draft.targetFieldId).toBe('f_order_id');

    const created = editor.saveRelation();
    expect(created).toEqual({
      relationId: expect.any(String),
      created: true,
    });
    expect(harness.commits[0]?.action).toBe('relation:create');
    expect(harness.commits[0]?.data.relations).toHaveLength(2);

    editor.openRelationEditor('r_order_user');
    editor.updateRelation({
      targetTableId: 't_product',
      targetFieldId: 'f_product_id',
    });
    const updated = editor.saveRelation();
    expect(updated).toEqual({ relationId: 'r_order_user', created: false });
    expect(harness.commits[1]?.action).toBe('relation:update');
    expect(harness.commits[1]?.data.relations[0]?.targetTableId).toBe(
      't_product',
    );

    editor.openRelationEditor('r_order_user');
    editor.requestDeleteRelation();
    expect(editor.confirm.value?.kind).toBe('delete-relation');
    editor.acceptConfirm();
    expect(harness.commits[2]?.action).toBe('relation:delete');
    expect(harness.commits[2]?.data.relations).toHaveLength(1);
    expect(
      harness.commits[2]?.data.relations.some(
        (relation) => relation.id === 'r_order_user',
      ),
    ).toBe(false);
    expect(editor.relationEditor.value).toBeNull();

    harness.stop();
  });

  it('allows arbitrary fields in relation edit', () => {
    const harness = createEditor(createRelationData());
    const { editor } = harness;

    editor.openRelationEditor('r_order_user');
    editor.updateRelation({
      sourceFieldId: 'f_order_id',
      targetFieldId: 'f_user_name',
    });
    const result = editor.saveRelation();

    expect(result).toEqual({ relationId: 'r_order_user', created: false });
    expect(harness.commits[0]?.action).toBe('relation:update');
    expect(harness.commits[0]?.data.relations[0]).toMatchObject({
      sourceFieldId: 'f_order_id',
      targetFieldId: 'f_user_name',
    });
    expect(editor.relationErrors.value).toEqual({});

    harness.stop();
  });

  it('blocks self relation saves', () => {
    const harness = createEditor(createRelationData());
    const { editor } = harness;

    editor.openRelationEditor('r_order_user');
    editor.updateRelation({
      targetTableId: 't_order',
      targetFieldId: 'f_order_id',
    });
    editor.saveRelation();

    expect(harness.commits).toHaveLength(0);
    expect(editor.relationEditor.value).not.toBeNull();
    expect(editor.relationErrors.value.form).toBe(
      '暂不支持同一张表自联，请选择其他表',
    );

    harness.stop();
  });

  it('blocks invalid saves and keeps the panel open', () => {
    const harness = createEditor(createData());
    const { editor } = harness;

    editor.openTableEditor('t_order');
    editor.updateField('f_order_id', { name: ' ' });
    editor.save();

    expect(harness.commits).toHaveLength(0);
    expect(editor.tableEditor.value).not.toBeNull();
    expect(editor.errors.value['field.f_order_id.name']).toBe('字段名不能为空');

    editor.requestClose();
    expect(editor.confirm.value?.kind).toBe('close');
    editor.cancelConfirm();
    expect(editor.tableEditor.value).not.toBeNull();

    harness.stop();
  });

  it('confirms deleting a referenced field and cascades relations on save', () => {
    const harness = createEditor(createData());
    const { editor } = harness;

    editor.openTableEditor('t_order');
    editor.removeField('f_order_user_id');

    expect(editor.confirm.value).toMatchObject({
      kind: 'delete-field',
      fieldId: 'f_order_user_id',
      count: 1,
    });

    editor.acceptConfirm();
    expect(editor.tableEditor.value?.draft.fields).toHaveLength(1);
    editor.save();

    expect(harness.commits).toHaveLength(1);
    expect(harness.commits[0]?.data.relations).toEqual([]);
    expect(harness.commits[0]?.data.tables[0]?.fields).toHaveLength(1);

    harness.stop();
  });

  it('does not delete the last field', () => {
    const harness = createEditor(createData());
    const { editor } = harness;

    editor.openTableEditor('t_user');
    editor.removeField('f_user_id');

    expect(editor.confirm.value).toBeNull();
    expect(editor.tableEditor.value?.draft.fields).toHaveLength(1);

    harness.stop();
  });

  it('asks before exiting with unsaved changes', () => {
    const harness = createEditor(createData());
    const { editor } = harness;

    editor.openTableEditor('t_order');
    editor.updateField('f_order_id', { description: 'changed' });
    editor.requestExit();

    expect(editor.confirm.value?.kind).toBe('exit');
    expect(harness.exitCount).toBe(0);

    editor.acceptConfirm();
    expect(harness.exitCount).toBe(1);
    expect(editor.tableEditor.value).toBeNull();

    harness.stop();
  });
});
