import {
  validateRelationDraft,
  validateTableDraft,
} from '../src/core/validation';
import type { RelationDraft, TableDraft } from '../src/core/validation';
import type { ErDiagramData } from '../src/core/types';

const data: ErDiagramData = {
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
      id: 't_archive_user',
      database: 'archive',
      name: 'user',
      fields: [{ id: 'f_archive_user_id', name: 'id', isPrimary: true }],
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

function tableDraft(overrides: Partial<TableDraft> = {}): TableDraft {
  return {
    id: 't_new',
    database: 'sales',
    name: 'new_table',
    description: '',
    fields: [
      {
        id: 'f_new_id',
        name: 'id',
        description: '',
        isPrimary: true,
        isForeign: false,
      },
    ],
    ...overrides,
  };
}

function relationDraft(overrides: Partial<RelationDraft> = {}): RelationDraft {
  return {
    id: 'r_new',
    sourceTableId: 't_order',
    sourceFieldId: 'f_order_user_id',
    targetTableId: 't_archive_user',
    targetFieldId: 'f_archive_user_id',
    ...overrides,
  };
}

describe('er chart validation', () => {
  it('validates table name, database, fields and uniqueness scope', () => {
    expect(validateTableDraft(data, tableDraft())).toEqual({});

    expect(
      validateTableDraft(data, tableDraft({ database: ' ' })).database,
    ).toBe('库名不能为空');
    expect(validateTableDraft(data, tableDraft({ name: ' ' })).name).toBe(
      '表名不能为空',
    );

    expect(validateTableDraft(data, tableDraft({ name: 'ORDER' })).name).toBe(
      '同一库内已存在同名表',
    );

    expect(
      validateTableDraft(
        data,
        tableDraft({ database: 'archive', name: 'order' }),
      ),
    ).toEqual({});
  });

  it('rejects zero fields, empty field names and duplicate field names', () => {
    expect(validateTableDraft(data, tableDraft({ fields: [] })).fields).toBe(
      '至少保留一个字段',
    );

    const emptyName = validateTableDraft(
      data,
      tableDraft({
        fields: [
          {
            id: 'f1',
            name: ' ',
            description: '',
            isPrimary: false,
            isForeign: false,
          },
        ],
      }),
    );
    expect(emptyName['field.f1.name']).toBe('字段名不能为空');

    const duplicateName = validateTableDraft(
      data,
      tableDraft({
        fields: [
          {
            id: 'f1',
            name: 'id',
            description: '',
            isPrimary: false,
            isForeign: false,
          },
          {
            id: 'f2',
            name: 'ID',
            description: '',
            isPrimary: false,
            isForeign: false,
          },
        ],
      }),
    );
    expect(duplicateName['field.f2.name']).toBe('字段名不能重复');
  });

  it('allows arbitrary source and target fields in a cross-database relation', () => {
    expect(
      validateRelationDraft(
        data,
        relationDraft({
          sourceFieldId: 'f_order_id',
          targetTableId: 't_user',
          targetFieldId: 'f_user_name',
        }),
      ),
    ).toEqual({});
  });

  it('rejects self links and missing fields', () => {
    expect(
      validateRelationDraft(
        data,
        relationDraft({
          targetTableId: 't_order',
          targetFieldId: 'f_order_id',
        }),
      ).form,
    ).toBe('暂不支持同一张表自联，请选择其他表');

    expect(
      validateRelationDraft(data, relationDraft({ sourceFieldId: '' }))
        .sourceFieldId,
    ).toBe('请选择源字段');

    expect(
      validateRelationDraft(data, relationDraft({ targetFieldId: '' }))
        .targetFieldId,
    ).toBe('请选择目标字段');
  });

  it('rejects duplicate relations but ignores the relation being edited', () => {
    const duplicateDraft = relationDraft({
      targetTableId: 't_user',
      targetFieldId: 'f_user_id',
    });

    expect(validateRelationDraft(data, duplicateDraft).form).toBe(
      '已存在完全相同的字段关系',
    );

    expect(
      validateRelationDraft(
        data,
        { ...duplicateDraft, id: 'r_order_user' },
        'r_order_user',
      ),
    ).toEqual({});
  });
});
