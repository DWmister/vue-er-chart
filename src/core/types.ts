/** 公共 ER 图字段。 */
export interface ErField {
  id: string;
  name: string;
  description?: string;
  isPrimary?: boolean;
  isForeign?: boolean;
}

/** 公共 ER 图表。database 相同、name 相同视为同一张表。 */
export interface ErTable {
  id: string;
  database: string;
  name: string;
  description?: string;
  fields: ErField[];
}

/** 字段级关系，方向为源字段 -> 目标字段。 */
export interface ErRelation {
  id: string;
  sourceTableId: string;
  sourceFieldId: string;
  targetTableId: string;
  targetFieldId: string;
}

/** 关系编辑草稿的局部更新。 */
export interface ErRelationDraftPatch {
  sourceTableId?: string;
  sourceFieldId?: string;
  targetTableId?: string;
  targetFieldId?: string;
}

export interface ErDiagramData {
  tables: ErTable[];
  relations: ErRelation[];
}

export type ErChangeAction =
  | 'table:create'
  | 'table:update'
  | 'table:delete'
  | 'relation:create'
  | 'relation:update'
  | 'relation:delete';

export interface ErChangePayload {
  data: ErDiagramData;
  action: ErChangeAction;
  targetId: string;
}

export interface ErChartProps {
  /** 图数据；缺省为空图。 */
  data?: ErDiagramData;
  /** 是否开启编辑；阶段 2 起生效，阶段 1 仅保留 API。 */
  editable?: boolean;
  /** 只读态容器宽度。 */
  width?: string | number;
  /** 只读态容器高度。 */
  height?: string | number;
  darkMode?: boolean;
  /** 关系线、箭头和选中颜色；未传时跟随明暗主题。 */
  lineColor?: string;
  minScale?: number;
  maxScale?: number;
  zoomStep?: number;
  /** 表格卡片最大可见高度，默认 220。 */
  maxTableHeight?: number;
  fitOnInit?: boolean;
}

export interface ErPosition {
  x: number;
  y: number;
}

export interface ErPoint {
  x: number;
  y: number;
}

export interface ErViewport {
  width: number;
  height: number;
}

export interface ErTransform {
  x: number;
  y: number;
  scale: number;
}

export interface ErRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ErSize {
  width: number;
  height: number;
}

export interface ErTableMetrics {
  width: number;
  /** 卡片可见高度，受 maxTableHeight 限制。 */
  height: number;
  /** 字段区域完整高度。 */
  contentHeight: number;
  /** 可见字段区域高度。 */
  bodyHeight: number;
  scrollable: boolean;
}

export type ErAnchorSide = 'left' | 'right' | 'top' | 'bottom';

/** 关系线渲染数据，坐标为 world。 */
export interface ErRelationPath {
  id: string;
  d: string;
  arrowPoints: string;
  bbox: ErRect;
}

/** 字段编辑草稿的局部更新。 */
export interface ErFieldDraftPatch {
  name?: string;
  description?: string;
  isPrimary?: boolean;
  isForeign?: boolean;
}

export type ErTableEditorMode = 'create' | 'edit';

/** 表信息编辑草稿的局部更新。 */
export interface ErTableDraftPatch {
  database?: string;
  name?: string;
  description?: string;
}
