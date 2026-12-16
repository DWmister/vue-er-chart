import {
  areDataEqual,
  cloneData,
  countFieldRelations,
  countTableRelations,
  createErId,
  getConnectedFieldIds,
  getDatabases,
  getTableDisplayName,
  getTableDisplayNameParts,
  getTableRelationIds,
  normalizeData,
  serializeData,
  shouldShowDatabasePrefix,
  uniqueFieldName,
  uniqueTableName,
} from '../src/core/model';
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
            description: '用户 ID',
            isForeign: true,
          },
        ],
      },
      {
        id: 't_crm_user',
        database: 'crm',
        name: 'user',
        description: '用户',
        fields: [
          {
            id: 'f_crm_user_id',
            name: 'id',
            description: '主键',
            isPrimary: true,
          },
        ],
      },
      {
        id: 't_archive_user',
        database: 'archive',
        name: 'user',
        description: '用户归档',
        fields: [
          {
            id: 'f_archive_user_id',
            name: 'id',
            description: '主键',
            isPrimary: true,
          },
        ],
      },
    ],
    relations: [
      {
        id: 'r_order_user',
        sourceTableId: 't_order',
        sourceFieldId: 'f_order_user_id',
        targetTableId: 't_crm_user',
        targetFieldId: 'f_crm_user_id',
      },
    ],
  };
}

describe('er chart model', () => {
  it('normalizes missing ids, database and optional strings', () => {
    const data = normalizeData({
      tables: [
        {
          name: ' order ',
          fields: [{ name: 'id' }, { name: 'user_id', isForeign: 1 }],
        },
      ],
      relations: [],
    });

    expect(data.tables).toHaveLength(1);
    expect(data.tables[0]?.id).toBe('t_0');
    expect(data.tables[0]?.database).toBe('default');
    expect(data.tables[0]?.name).toBe('order');
    expect(data.tables[0]?.fields[0]?.id).toBe('f_t_0_0');
    expect(data.tables[0]?.fields[1]?.isForeign).toBe(true);
  });

  it('keeps same-name tables in different databases', () => {
    const data = createData();
    const sameNameTables = data.tables.filter((table) => table.name === 'user');

    expect(sameNameTables).toHaveLength(2);
    expect(sameNameTables.map((table) => table.database)).toEqual([
      'crm',
      'archive',
    ]);
    expect(getDatabases(data)).toEqual(['sales', 'crm', 'archive']);
    expect(shouldShowDatabasePrefix(data)).toBe(true);
    expect(getTableDisplayName(data.tables[2]!, true)).toBe('archive.user');
    expect(getTableDisplayNameParts(data.tables[2]!, true)).toEqual({
      databasePrefix: 'archive.',
      name: 'user',
    });
  });

  it('hides database prefix only for a single default database', () => {
    const data = normalizeData({
      tables: [{ id: 't1', database: 'default', name: 'user', fields: [] }],
      relations: [],
    });

    expect(shouldShowDatabasePrefix(data)).toBe(false);
    expect(getTableDisplayName(data.tables[0]!, false)).toBe('user');
    expect(getTableDisplayNameParts(data.tables[0]!, false)).toEqual({
      databasePrefix: undefined,
      name: 'user',
    });
  });

  it('drops dangling, duplicate and duplicate-id relations but keeps self relations', () => {
    const data = normalizeData({
      tables: [
        {
          id: 't1',
          database: 'db',
          name: 'a',
          fields: [{ id: 'f1', name: 'id', isPrimary: true }],
        },
        {
          id: 't2',
          database: 'db',
          name: 'b',
          fields: [{ id: 'f2', name: 'id', isPrimary: true }],
        },
      ],
      relations: [
        {
          id: 'r1',
          sourceTableId: 't1',
          sourceFieldId: 'f1',
          targetTableId: 't2',
          targetFieldId: 'f2',
        },
        {
          id: 'r2',
          sourceTableId: 't1',
          sourceFieldId: 'f1',
          targetTableId: 't2',
          targetFieldId: 'f2',
        },
        {
          id: 'r3',
          sourceTableId: 't1',
          sourceFieldId: 'missing',
          targetTableId: 't2',
          targetFieldId: 'f2',
        },
        {
          id: 'r4',
          sourceTableId: 't1',
          sourceFieldId: 'f1',
          targetTableId: 't1',
          targetFieldId: 'f1',
        },
      ],
    });

    expect(data.relations.map((relation) => relation.id)).toEqual(['r1', 'r4']);
  });

  it('serializes relations in a stable order and compares semantically', () => {
    const data = createData();
    const reordered: ErDiagramData = {
      ...data,
      relations: [...data.relations].reverse(),
    };

    expect(serializeData(data)).toBe(serializeData(reordered));
    expect(areDataEqual(data, reordered)).toBe(true);
    expect(areDataEqual(data, cloneData(data))).toBe(true);

    const reorderedFields: ErDiagramData = {
      ...data,
      tables: data.tables.map((table, index) =>
        index === 0 ? { ...table, fields: [...table.fields].reverse() } : table,
      ),
    };
    expect(areDataEqual(data, reorderedFields)).toBe(false);
  });

  it('builds connected fields and relation counts', () => {
    const data = createData();
    const connected = getConnectedFieldIds(data);

    expect(connected.t_order).toEqual(['f_order_user_id']);
    expect(connected.t_crm_user).toEqual(['f_crm_user_id']);
    expect(getTableRelationIds(data, 't_order')).toEqual(['r_order_user']);
    expect(getTableRelationIds(data, 't_crm_user')).toEqual(['r_order_user']);
    expect(getTableRelationIds(data, 'unknown')).toEqual([]);
    expect(countTableRelations(data, 't_order')).toBe(1);
    expect(countFieldRelations(data, 't_order', 'f_order_user_id')).toBe(1);
    expect(countFieldRelations(data, 't_crm_user', 'f_crm_user_id')).toBe(1);
  });

  it('generates unique ids and scopes unique names per database', () => {
    const ids = new Set(Array.from({ length: 200 }, () => createErId('field')));
    expect(ids.size).toBe(200);

    const data = createData();
    expect(uniqueTableName(data, 'sales', 'order')).toBe('order_1');
    expect(uniqueTableName(data, 'crm', 'user')).toBe('user_1');
    expect(uniqueTableName(data, 'crm', 'other')).toBe('other');

    const table = data.tables[0]!;
    expect(uniqueFieldName(table, 'id')).toBe('id_1');
    expect(uniqueFieldName(table, 'other')).toBe('other');
  });
});
