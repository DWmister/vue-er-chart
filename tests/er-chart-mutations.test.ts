import {
  addField,
  addRelation,
  addTable,
  deleteField,
  deleteRelation,
  deleteTable,
  updateField,
  updateRelation,
  updateTable,
} from '../src/core/mutations';
import { areDataEqual, serializeData } from '../src/core/model';
import type { ErDiagramData } from '../src/core/types';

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

describe('er chart mutations', () => {
  it('adds a table without mutating the input', () => {
    const data = createData();
    const before = serializeData(data);
    const result = addTable(data, {
      database: 'sales',
      name: 'order_item',
      fields: [{ name: 'id', isPrimary: true }],
    });

    expect(result.data.tables).toHaveLength(3);
    expect(result.data.tables[2]?.name).toBe('order_item');
    expect(result.tableId).toBeTruthy();
    expect(serializeData(data)).toBe(before);
  });

  it('updates table metadata and cascades removed fields', () => {
    const data = createData();
    const next = updateTable(data, 't_order', {
      database: 'sales_v2',
      name: 'order_v2',
      description: '订单 V2',
      fields: [
        { id: 'f_order_id', name: 'id', description: '主键', isPrimary: true },
        { id: 'f_order_amount', name: 'amount', description: '金额' },
      ],
    });

    expect(next.tables[0]?.database).toBe('sales_v2');
    expect(next.tables[0]?.name).toBe('order_v2');
    expect(next.relations).toHaveLength(0);
    expect(data.relations).toHaveLength(1);
  });

  it('deletes a table and its relations', () => {
    const data = createData();
    const next = deleteTable(data, 't_order');

    expect(next.tables.map((table) => table.id)).toEqual(['t_user']);
    expect(next.relations).toEqual([]);
  });

  it('adds, updates and deletes fields', () => {
    const data = createData();
    const added = addField(data, 't_user', {
      name: 'email',
      description: '邮箱',
    });
    const withEmail = added.data;
    const emailId = added.fieldId;

    expect(withEmail.tables[1]?.fields.map((field) => field.name)).toEqual([
      'id',
      'email',
    ]);

    const updated = updateField(withEmail, 't_user', emailId, {
      name: 'mail',
      description: '主邮箱',
      isPrimary: false,
      isForeign: true,
    });
    expect(updated.tables[1]?.fields[1]).toMatchObject({
      id: emailId,
      name: 'mail',
      description: '主邮箱',
      isPrimary: false,
      isForeign: true,
    });

    const deleted = deleteField(updated, 't_user', emailId);
    expect(deleted.tables[1]?.fields.map((field) => field.name)).toEqual([
      'id',
    ]);
  });

  it('cascades relations when a referenced field is deleted', () => {
    const data = createData();
    const next = deleteField(data, 't_order', 'f_order_user_id');

    expect(next.relations).toEqual([]);
    expect(next.tables[0]?.fields.map((field) => field.id)).toEqual([
      'f_order_id',
    ]);
  });

  it('adds relations and rejects duplicates/self links', () => {
    const data = createData();
    const added = addRelation(data, {
      sourceTableId: 't_order',
      sourceFieldId: 'f_order_id',
      targetTableId: 't_user',
      targetFieldId: 'f_user_id',
    });

    expect(added.relations).toHaveLength(2);

    const duplicate = addRelation(added, {
      sourceTableId: 't_order',
      sourceFieldId: 'f_order_id',
      targetTableId: 't_user',
      targetFieldId: 'f_user_id',
    });
    expect(duplicate).toBe(added);

    const selfLink = addRelation(data, {
      sourceTableId: 't_order',
      sourceFieldId: 'f_order_id',
      targetTableId: 't_order',
      targetFieldId: 'f_order_user_id',
    });
    expect(selfLink).toBe(data);
  });

  it('updates a relation without treating itself as a duplicate', () => {
    const data = createData();
    const unchanged = updateRelation(data, 'r_order_user', {
      sourceTableId: 't_order',
      sourceFieldId: 'f_order_user_id',
      targetTableId: 't_user',
      targetFieldId: 'f_user_id',
    });

    expect(areDataEqual(unchanged, data)).toBe(true);

    const changed = updateRelation(data, 'r_order_user', {
      sourceTableId: 't_order',
      sourceFieldId: 'f_order_id',
      targetTableId: 't_user',
      targetFieldId: 'f_user_id',
    });
    expect(changed.relations[0]?.sourceFieldId).toBe('f_order_id');
  });

  it('deletes relations', () => {
    const data = createData();
    const next = deleteRelation(data, 'r_order_user');

    expect(next.relations).toEqual([]);
    expect(next.tables).toHaveLength(2);
  });
});
