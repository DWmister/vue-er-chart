/** ER 图表布局与渲染常量。 */
export const ER_HEADER_HEIGHT = 48;
export const ER_ROW_HEIGHT = 30;
export const ER_BODY_PADDING_Y = 8;
export const ER_TABLE_MIN_WIDTH = 220;
export const ER_TABLE_MAX_WIDTH = 420;
export const ER_TABLE_PADDING_X = 12;

export const ER_GRID_SIZE = 18;

export const ER_CULL_THRESHOLD = 80;
export const ER_CULL_BUFFER = 200;

export const ER_ARROW_LENGTH = 10;
export const ER_ARROW_HALF_WIDTH = 4;
export const ER_FIT_PADDING = 40;

export const ER_RELATION_HIT_WIDTH = 18;
export const ER_RELATION_STROKE_WIDTH = 1.6;
export const ER_RELATION_SELECTED_STROKE_WIDTH = 2.2;

export const ER_DEFAULT_LINE_COLOR = '#2f6fed';

/** 内置分层布局参数。 */
export const ER_LAYOUT_OPTIONS = {
  rankSep: 90,
  nodeSep: 40,
  componentGap: 80,
} as const;
