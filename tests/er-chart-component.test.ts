import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = join(__dirname, '../');
const erDir = join(root, 'src');

const read = (path: string) => readFileSync(path, 'utf8');
const walkSourceFiles = (directory: string): string[] =>
  readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return walkSourceFiles(path);
    return ['.ts', '.vue'].includes(
      entry.name.slice(entry.name.lastIndexOf('.')),
    )
      ? [path]
      : [];
  });
const erChart = () => read(join(erDir, 'components/er-chart.vue'));
const erCanvas = () => read(join(erDir, 'components/er-canvas.vue'));
const tableNode = () => read(join(erDir, 'components/er-table-node.vue'));
const relationLayer = () =>
  read(join(erDir, 'components/er-relation-layer.vue'));
const toolbar = () => read(join(erDir, 'components/er-toolbar.vue'));
const fullscreenButton = () =>
  read(join(erDir, 'components/er-fullscreen-button.vue'));
const inspector = () => read(join(erDir, 'components/er-inspector.vue'));
const tableEditor = () => read(join(erDir, 'components/er-table-editor.vue'));
const tableMetaForm = () =>
  read(join(erDir, 'components/er-table-meta-form.vue'));
const relationEditor = () =>
  read(join(erDir, 'components/er-relation-editor.vue'));
const confirmDialog = () => read(join(erDir, 'components/er-confirm.vue'));
const editorComposable = () =>
  read(join(erDir, 'composables/use-er-editor.ts'));
const fullscreenComposable = () =>
  read(join(erDir, 'composables/use-er-fullscreen.ts'));
const packageEntry = () => read(join(root, 'src/index.ts'));
const packageJson = () => read(join(root, 'package.json'));
const docs = () => read(join(root, 'docs/guide/index.md'));
const docsDemo = () => read(join(root, 'docs/demo/basic.vue'));
const docsMock = () => read(join(root, 'docs/demo/mock-data.ts'));

describe('ErChart read-only component contract', () => {
  it('defaults to read-only and uses the split canvas modules', () => {
    const source = erChart();

    expect(source).toContain("defineOptions({ name: 'ErChart' })");
    expect(source).toContain('data: () => ({ tables: [], relations: [] })');
    expect(source).toContain('editable: false');
    expect(source).toContain('maxTableHeight: 220');
    expect(source).toContain("import '../styles/er-chart.css'");
    expect(source).toContain('useErCanvas');
    expect(source).toContain('useErDiagram');
    expect(source).toContain('<er-chart-empty');
    expect(source).toContain('暂无数据');
    expect(source).not.toContain('dagre');
    expect(source).not.toContain('foreignObject');
    expect(source).not.toContain('bloodData');
  });

  it('keeps the main SFC small', () => {
    expect(erChart().split('\n').length).toBeLessThanOrEqual(700);
    expect(erCanvas().split('\n').length).toBeLessThanOrEqual(300);
    expect(
      read(join(erDir, 'core/geometry.ts')).split('\n').length,
    ).toBeLessThanOrEqual(240);
  });

  it('keeps every ER module below the 700-line upper bound', () => {
    const files = walkSourceFiles(erDir);

    files.forEach((file) => {
      expect(read(file).split('\n').length).toBeLessThanOrEqual(700);
    });
  });

  it('renders an HTML world, CSS grid and relations without marker ids', () => {
    const canvas = erCanvas();
    const relations = relationLayer();

    expect(canvas).toContain('er-canvas__grid');
    expect(canvas).toContain('er-canvas__world');
    expect(canvas).toContain('er-table-node');
    expect(canvas).toContain('er-relation-layer');
    expect(canvas).toContain('@wheel.prevent');
    expect(relations).toContain('<polygon');
    expect(relations).toContain('vector-effect: non-scaling-stroke');
    expect(relations).toContain('pointer-events: stroke');
    expect(relations).not.toContain('<marker');
    expect(relations).not.toContain('<defs');
  });

  it('focuses related lines and removes the continuous flow animation', () => {
    const canvas = erCanvas();
    const relations = relationLayer();
    const chart = erChart();

    expect(relations).toContain(
      "(e: 'hover', relationId: string | null): void;",
    );
    expect(relations).toContain('er-relation--active');
    expect(relations).toContain('er-relation--dim');
    expect(relations).toContain('activeRelationIds');
    expect(relations).not.toContain('@keyframes er-relation-flow');
    expect(relations).not.toContain('animation: er-relation-flow');

    expect(canvas).toContain(
      "(e: 'table-hover', tableId: string | null): void;",
    );
    expect(canvas).toContain(':active-relation-ids="props.activeRelationIds"');
    expect(chart).toContain('@table-hover="handleTableHover"');
    expect(chart).toContain(':active-relation-ids="activeRelationIds"');
  });

  it('uses a solid canvas background without the ambient gradient', () => {
    const canvas = erCanvas();

    expect(canvas).toContain('background: var(--er-canvas-bg);');
    expect(canvas).not.toContain('--er-canvas-glow');
  });

  it('separates adjacent field rows and insets connected highlights', () => {
    const source = tableNode();

    expect(source).toContain('.er-table__field + .er-table__field::after');
    expect(source).toContain('--er-row-divider');
    expect(source).toContain('.er-table__field--connected::before');
    expect(source).toContain('inset: 1px 0');
  });

  it('renders database prefix, PK/FK badges and scrollable fields', () => {
    const source = tableNode();

    expect(source).toContain('showDatabasePrefix');
    expect(source).toContain('getTableDisplayName');
    expect(source).toContain('PK');
    expect(source).toContain('FK');
    expect(source).toContain('@wheel.stop');
    expect(source).toContain('@scroll="onScroll"');
    expect(source).toContain('overflow-y: hidden');
    expect(source).toContain('scrollbar-width: none');
    expect(source).toContain('.er-table__body--scrollable');
  });

  it('exposes table CRUD controls and phase-2 editing actions', () => {
    const source = toolbar();

    expect(source).toContain('重置布局');
    expect(source).toContain('重置布局并居中');
    expect(source).toContain('放大');
    expect(source).toContain('缩小');
    expect(source).toContain('退出编辑');
    expect(source).toContain('title="新增表"');
    expect(source).toContain('title="新增关系（至少两张表）"');
    expect(source).toContain('er-button--primary');
    expect(source).toContain('er-button--soft');
    expect(source).toContain('canCreateRelation');
  });

  it('wires the fullscreen editing shell and panel lifecycle', () => {
    const source = erChart();

    expect(source).toContain('<Teleport to="body"');
    expect(source).toContain('er-chart-shell--fullscreen');
    expect(source).toContain('useErEditor');
    expect(source).toContain('useErFullscreen');
    expect(source).not.toMatch(/<er-toolbar\s+v-if/);
    expect(source).toContain('handleCanvasKeydown');
    expect(source).toContain('tabindex="0"');
    expect(source).toContain('ErInspector');
    expect(source).toContain('ErTableEditor');
    expect(source).toContain('ErConfirm');
    expect(source).toContain("(e: 'update:editable', value: boolean): void;");
    expect(source).toContain("(e: 'update:data', data: ErDiagramData): void;");
    expect(source).toContain("(e: 'change', payload: ErChangePayload): void;");
    expect(fullscreenComposable()).toContain('document.body.style.overflow');
    expect(fullscreenComposable()).toContain('onKeydown');
    expect(editorComposable()).toContain('validateTableDraft');
    expect(editorComposable()).toContain('updateTable');
    expect(editorComposable()).toContain('requestExit');
  });

  it('adds a read-only fullscreen view toggle with ESC and icon exit', () => {
    const source = erChart();
    const button = fullscreenButton();

    expect(source).toContain('ErFullscreenButton');
    expect(source).toContain('viewFullscreen');
    expect(source).toContain('shellFullscreen');
    expect(source).toContain(':disabled="!shellFullscreen"');
    expect(source).toContain(
      'v-if="!props.editable && diagram.hasTables.value"',
    );
    expect(source).toContain('onEscape');
    expect(button).toContain('er-fullscreen-button');
    expect(button).toContain('全屏查看');
    expect(button).toContain('退出全屏');
    expect(button).toContain(':aria-label="label()"');
    expect(fullscreenComposable()).toContain("'Escape'");
    expect(fullscreenComposable()).toContain('window.addEventListener');
    expect(fullscreenComposable()).toContain('options.onEscape?.()');
  });

  it('captures focus before teleporting the fullscreen shell', () => {
    const source = fullscreenComposable();

    expect(source).toContain('focusBeforeLock');
    expect(source).toContain("flush: 'pre'");
    expect(source).toContain('focusBeforeLock ??');
  });

  it('provides the panel shell, table meta form, field editor and confirm dialog', () => {
    expect(inspector()).toContain('role="dialog"');
    expect(inspector()).toContain('aria-modal="false"');
    expect(confirmDialog()).toContain('role="alertdialog"');
    expect(confirmDialog()).toContain('aria-modal="true"');

    const editor = tableEditor();
    expect(editor).toContain('er-table-meta-form');
    expect(editor).toContain('字段名');
    expect(editor).toContain('描述');
    expect(editor).toContain('主键 PK');
    expect(editor).toContain('外键 FK');
    expect(editor).toContain('添加字段');
    expect(editor).toContain('删除字段');
    expect(editor).toContain('删除表');
    expect(editor).toContain('保存');
    expect(editor).toContain('取消');
    expect(editor).toContain('er-button--primary');
    expect(editor).not.toContain('下一阶段开放');

    const meta = tableMetaForm();
    expect(meta).toContain('库名');
    expect(meta).toContain('表名');
    expect(meta).toContain('描述');
    expect(meta).toContain('placeholder="请输入库名"');
    expect(meta).toContain('保存后将在画布中心创建表');

    const relation = relationEditor();
    expect(relation).toContain('源表');
    expect(relation).toContain('源字段');
    expect(relation).toContain('目标表');
    expect(relation).toContain('目标字段');
    expect(relation).toContain('删除关系');
    expect(relation).toContain('允许跨库关系');
    expect(relation).toContain('源字段和目标字段可选择任意字段');
    expect(relation).toContain(
      ':disabled="table.id === props.draft.sourceTableId"',
    );
    expect(relation).not.toContain(':disabled="!field.isForeign"');
    expect(relation).not.toContain(':disabled="!field.isPrimary"');
    expect(relation).toContain('option:disabled');
    expect(erChart()).toContain('ErRelationEditor');
    expect(erChart()).toContain('openRelationCreate');
    expect(erChart()).toContain('saveRelation');
  });

  it('opens table editing from the table card only in editable mode', () => {
    const source = tableNode();

    expect(source).toContain('editable: boolean');
    expect(source).toContain("(e: 'edit'): void;");
    expect(source).toContain('编辑表');
    expect(source).toContain(':tabindex="props.editable ? 0 : undefined"');
    expect(source).toContain('@keydown.enter.stop="onEdit"');
  });

  it('exports the public data model from the package entry', () => {
    const source = packageEntry();

    expect(source).toContain('ErChart');
    expect(source).toContain('ErChartProps');
    expect(source).toContain('ErDiagramData');
    expect(source).toContain('ErTable');
    expect(source).toContain('ErField');
    expect(source).toContain('ErRelation');
    expect(source).toContain("from './core/types'");
  });

  it('removes the dagre dependency', () => {
    const source = packageJson();

    expect(source).not.toContain('"dagre"');
    expect(source).not.toContain('@types/dagre');
  });

  it('keeps English docs on the data contract and free of Chinese prose', () => {
    const source = docs();
    const headings = [...source.matchAll(/^## (.+)$/gm)].map(
      (match) => match[0],
    );

    expect(source).toContain(':data=');
    expect(source).not.toContain('bloodData');
    expect(source).not.toMatch(/[\u4e00-\u9fa5]/);
    expect(headings.at(-1)).toBe('## API');
    expect(docsDemo()).toContain('createMockData');
    expect(docsDemo()).toContain('v-model:data');
    expect(docsMock()).toContain("'crm'");
    expect(docsMock()).toContain("'sales'");
    expect(docsMock().match(/table\(\s*'/g)?.length).toBe(10);
  });
});
