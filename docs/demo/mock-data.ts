import type { ErDiagramData, ErField, ErRelation, ErTable } from 'vue-er-chart';

export type MockLocale = 'en' | 'zh';

interface FieldSeed {
  id: string;
  name: string;
  en: string;
  zh: string;
  primary?: boolean;
  foreign?: boolean;
}

interface TableSeed {
  id: string;
  database: string;
  name: string;
  en: string;
  zh: string;
  fields: FieldSeed[];
}

const field = (
  id: string,
  name: string,
  en: string,
  zh: string,
  primary = false,
  foreign = false,
): FieldSeed => ({ id, name, en, zh, primary, foreign });

const table = (
  id: string,
  database: string,
  name: string,
  en: string,
  zh: string,
  fields: FieldSeed[],
): TableSeed => ({ id, database, name, en, zh, fields });

const tables: TableSeed[] = [
  table('t_user', 'crm', 'user', 'User', '用户', [
    field('f_user_id', 'id', 'Primary key', '主键', true),
    field('f_user_email', 'email', 'Email', '邮箱'),
    field('f_user_name', 'name', 'Display name', '显示名称'),
  ]),
  table('t_company', 'crm', 'company', 'Company', '公司', [
    field('f_company_id', 'id', 'Primary key', '主键', true),
    field('f_company_name', 'name', 'Company name', '公司名称'),
    field(
      'f_company_owner_id',
      'owner_id',
      'Owner user ID',
      '负责人 ID',
      false,
      true,
    ),
  ]),
  table('t_contact', 'crm', 'contact', 'Contact', '联系人', [
    field('f_contact_id', 'id', 'Primary key', '主键', true),
    field(
      'f_contact_company_id',
      'company_id',
      'Company ID',
      '公司 ID',
      false,
      true,
    ),
    field('f_contact_user_id', 'user_id', 'User ID', '用户 ID', false, true),
    field('f_contact_role', 'role', 'Role', '角色'),
  ]),
  table('t_category', 'catalog', 'category', 'Category', '分类', [
    field('f_category_id', 'id', 'Primary key', '主键', true),
    field('f_category_name', 'name', 'Category name', '分类名称'),
    field('f_category_description', 'description', 'Description', '描述'),
  ]),
  table('t_product', 'catalog', 'product', 'Product', '商品', [
    field('f_product_id', 'id', 'Primary key', '主键', true),
    field(
      'f_product_category_id',
      'category_id',
      'Category ID',
      '分类 ID',
      false,
      true,
    ),
    field('f_product_name', 'name', 'Product name', '商品名称'),
    field('f_product_sku', 'sku', 'SKU', 'SKU'),
  ]),
  table('t_order', 'sales', 'order', 'Order', '订单', [
    field('f_order_id', 'id', 'Primary key', '主键', true),
    field('f_order_user_id', 'user_id', 'User ID', '用户 ID', false, true),
    field('f_order_status', 'status', 'Order status', '订单状态'),
    field('f_order_total', 'total_amount', 'Total amount', '总金额'),
  ]),
  table('t_order_item', 'sales', 'order_item', 'Order item', '订单明细', [
    field('f_item_id', 'id', 'Primary key', '主键', true),
    field('f_item_order_id', 'order_id', 'Order ID', '订单 ID', false, true),
    field(
      'f_item_product_id',
      'product_id',
      'Product ID',
      '商品 ID',
      false,
      true,
    ),
    field('f_item_quantity', 'quantity', 'Quantity', '数量'),
    field('f_item_unit_price', 'unit_price', 'Unit price', '单价'),
  ]),
  table('t_payment', 'sales', 'payment', 'Payment', '支付', [
    field('f_payment_id', 'id', 'Primary key', '主键', true),
    field('f_payment_order_id', 'order_id', 'Order ID', '订单 ID', false, true),
    field('f_payment_method', 'method', 'Payment method', '支付方式'),
    field('f_payment_amount', 'amount', 'Amount', '金额'),
  ]),
  table('t_show', 'events', 'show', 'Show', '演出', [
    field('f_show_id', 'id', 'Primary key', '主键', true),
    field('f_show_venue_id', 'venue_id', 'Venue ID', '场馆 ID', false, true),
    field('f_show_title', 'title', 'Show title', '演出名称'),
    field('f_show_starts_at', 'starts_at', 'Starts at', '开始时间'),
  ]),
  table('t_venue', 'events', 'venue', 'Venue', '场馆', [
    field('f_venue_id', 'id', 'Primary key', '主键', true),
    field('f_venue_name', 'name', 'Venue name', '场馆名称'),
    field('f_venue_city', 'city', 'City', '城市'),
    field('f_venue_capacity', 'capacity', 'Capacity', '容量'),
  ]),
];

const relations: ErRelation[] = [
  relation(
    'r_company_owner',
    't_company',
    'f_company_owner_id',
    't_user',
    'f_user_id',
  ),
  relation(
    'r_contact_company',
    't_contact',
    'f_contact_company_id',
    't_company',
    'f_company_id',
  ),
  relation(
    'r_contact_user',
    't_contact',
    'f_contact_user_id',
    't_user',
    'f_user_id',
  ),
  relation(
    'r_product_category',
    't_product',
    'f_product_category_id',
    't_category',
    'f_category_id',
  ),
  relation('r_order_user', 't_order', 'f_order_user_id', 't_user', 'f_user_id'),
  relation(
    'r_item_order',
    't_order_item',
    'f_item_order_id',
    't_order',
    'f_order_id',
  ),
  relation(
    'r_item_product',
    't_order_item',
    'f_item_product_id',
    't_product',
    'f_product_id',
  ),
  relation(
    'r_payment_order',
    't_payment',
    'f_payment_order_id',
    't_order',
    'f_order_id',
  ),
  relation(
    'r_show_venue',
    't_show',
    'f_show_venue_id',
    't_venue',
    'f_venue_id',
  ),
];

function relation(
  id: string,
  sourceTableId: string,
  sourceFieldId: string,
  targetTableId: string,
  targetFieldId: string,
): ErRelation {
  return { id, sourceTableId, sourceFieldId, targetTableId, targetFieldId };
}

export function createMockData(locale: MockLocale = 'en'): ErDiagramData {
  return {
    tables: tables.map<ErTable>((item) => ({
      id: item.id,
      database: item.database,
      name: item.name,
      description: locale === 'zh' ? item.zh : item.en,
      fields: item.fields.map<ErField>((fieldItem) => ({
        id: fieldItem.id,
        name: fieldItem.name,
        description: locale === 'zh' ? fieldItem.zh : fieldItem.en,
        isPrimary: fieldItem.primary,
        isForeign: fieldItem.foreign,
      })),
    })),
    relations: relations.map((item) => ({ ...item })),
  };
}
