<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from 'vue';
import type {
  ErRelationDraftPatch,
  ErTable,
  ErTableEditorMode,
} from '../core/types';
import type { ErValidationErrors, RelationDraft } from '../core/validation';

defineOptions({ name: 'ErRelationEditor' });

const props = defineProps<{
  draft: RelationDraft;
  errors: ErValidationErrors;
  tables: ErTable[];
  mode: ErTableEditorMode;
}>();

const emit = defineEmits<{
  (e: 'update-relation', patch: ErRelationDraftPatch): void;
  (e: 'delete-relation'): void;
  (e: 'save'): void;
  (e: 'cancel'): void;
}>();

const firstSelectRef = ref<HTMLSelectElement | null>(null);

const sourceTable = computed(() =>
  props.tables.find((table) => table.id === props.draft.sourceTableId),
);
const targetTable = computed(() =>
  props.tables.find((table) => table.id === props.draft.targetTableId),
);
const sourceFields = computed(() => sourceTable.value?.fields ?? []);
const targetFields = computed(() => targetTable.value?.fields ?? []);

function tableLabel(table: ErTable): string {
  return `${table.database}.${table.name}`;
}

function fieldLabel(field: {
  name: string;
  description?: string;
  isPrimary?: boolean;
  isForeign?: boolean;
}): string {
  const badges = [
    field.isPrimary ? 'PK' : '',
    field.isForeign ? 'FK' : '',
  ].filter(Boolean);
  const suffix = badges.length > 0 ? ` [${badges.join('/')}]` : '';
  const description = field.description ? ` · ${field.description}` : '';
  return `${field.name}${description}${suffix}`;
}

function onSourceTableChange(event: Event) {
  if (!(event.target instanceof HTMLSelectElement)) return;
  emit('update-relation', { sourceTableId: event.target.value });
}

function onSourceFieldChange(event: Event) {
  if (!(event.target instanceof HTMLSelectElement)) return;
  emit('update-relation', { sourceFieldId: event.target.value });
}

function onTargetTableChange(event: Event) {
  if (!(event.target instanceof HTMLSelectElement)) return;
  emit('update-relation', { targetTableId: event.target.value });
}

function onTargetFieldChange(event: Event) {
  if (!(event.target instanceof HTMLSelectElement)) return;
  emit('update-relation', { targetFieldId: event.target.value });
}

onMounted(() => {
  nextTick(() => {
    firstSelectRef.value?.focus();
  });
});
</script>

<template>
  <form class="er-relation-editor" @submit.prevent="emit('save')">
    <div class="er-relation-editor__body">
      <section class="er-relation-section">
        <div class="er-relation-section__title">源</div>

        <label class="er-relation-field">
          <span class="er-relation-field__label">源表</span>
          <select
            ref="firstSelectRef"
            class="er-relation-field__select"
            :value="props.draft.sourceTableId"
            :aria-invalid="Boolean(props.errors.sourceTableId)"
            @change="onSourceTableChange"
          >
            <option value="" disabled>请选择源表</option>
            <option
              v-for="table in props.tables"
              :key="table.id"
              :value="table.id"
            >
              {{ tableLabel(table) }}
            </option>
          </select>
          <span v-if="props.errors.sourceTableId" class="er-relation-error">
            {{ props.errors.sourceTableId }}
          </span>
        </label>

        <label class="er-relation-field">
          <span class="er-relation-field__label">源字段</span>
          <select
            class="er-relation-field__select"
            :value="props.draft.sourceFieldId"
            :aria-invalid="Boolean(props.errors.sourceFieldId)"
            @change="onSourceFieldChange"
          >
            <option value="" disabled>请选择源字段</option>
            <option
              v-for="field in sourceFields"
              :key="field.id"
              :value="field.id"
            >
              {{ fieldLabel(field) }}
            </option>
          </select>
          <span v-if="props.errors.sourceFieldId" class="er-relation-error">
            {{ props.errors.sourceFieldId }}
          </span>
        </label>
      </section>

      <section class="er-relation-section">
        <div class="er-relation-section__title">目标</div>

        <label class="er-relation-field">
          <span class="er-relation-field__label">目标表</span>
          <select
            class="er-relation-field__select"
            :value="props.draft.targetTableId"
            :aria-invalid="Boolean(props.errors.targetTableId)"
            @change="onTargetTableChange"
          >
            <option value="" disabled>请选择目标表</option>
            <option
              v-for="table in props.tables"
              :key="table.id"
              :value="table.id"
              :disabled="table.id === props.draft.sourceTableId"
              :title="
                table.id === props.draft.sourceTableId
                  ? '不能选择源表，暂不支持自联'
                  : undefined
              "
            >
              {{ tableLabel(table) }}
            </option>
          </select>
          <span v-if="props.errors.targetTableId" class="er-relation-error">
            {{ props.errors.targetTableId }}
          </span>
        </label>

        <label class="er-relation-field">
          <span class="er-relation-field__label">目标字段</span>
          <select
            class="er-relation-field__select"
            :value="props.draft.targetFieldId"
            :aria-invalid="Boolean(props.errors.targetFieldId)"
            @change="onTargetFieldChange"
          >
            <option value="" disabled>请选择目标字段</option>
            <option
              v-for="field in targetFields"
              :key="field.id"
              :value="field.id"
            >
              {{ fieldLabel(field) }}
            </option>
          </select>
          <span v-if="props.errors.targetFieldId" class="er-relation-error">
            {{ props.errors.targetFieldId }}
          </span>
        </label>
      </section>

      <p class="er-relation-hint">
        允许跨库关系；源表和目标表不能相同；源字段和目标字段可选择任意字段。
      </p>
      <p v-if="props.errors.form" class="er-relation-error">
        {{ props.errors.form }}
      </p>
    </div>

    <footer class="er-relation-editor__footer">
      <button
        v-if="props.mode === 'edit'"
        type="button"
        class="er-relation-button er-relation-button--danger-text"
        @click="emit('delete-relation')"
      >
        删除关系
      </button>
      <div class="er-relation-editor__actions">
        <button
          type="button"
          class="er-relation-button"
          @click="emit('cancel')"
        >
          取消
        </button>
        <button
          type="submit"
          class="er-relation-button er-relation-button--primary"
        >
          保存
        </button>
      </div>
    </footer>
  </form>
</template>

<style scoped>
.er-relation-editor {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.er-relation-editor__body {
  flex: 1;
  min-height: 0;
  padding: 16px;
  overflow-y: auto;
}

.er-relation-editor__footer {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-top: 1px solid var(--er-card-border);
  background: var(--er-panel-bg);
  gap: 8px;
}

.er-relation-editor__actions {
  display: flex;
  margin-left: auto;
  gap: 8px;
}

.er-relation-section + .er-relation-section {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--er-card-border);
}

.er-relation-section__title {
  margin-bottom: 8px;
  color: var(--er-text);
  font-size: 12px;
  font-weight: 700;
}

.er-relation-field {
  display: flex;
  flex-direction: column;
  margin-top: 8px;
  gap: 4px;
}

.er-relation-field__label {
  color: var(--er-muted);
  font-size: 10px;
}

.er-relation-field__select {
  box-sizing: border-box;
  width: 100%;
  height: 30px;
  padding: 0 6px;
  border: 1px solid var(--er-card-border);
  border-radius: 5px;
  background: var(--er-input-bg);
  color: var(--er-text);
  font-size: 12px;
}

.er-relation-field__select option:disabled {
  color: var(--er-muted);
  background: var(--er-header-bg);
  font-style: italic;
}

.er-relation-field__select:focus {
  border-color: var(--er-line-color);
  outline: 1px solid var(--er-line-color);
}

.er-relation-field__select[aria-invalid='true'] {
  border-color: var(--er-danger);
}

.er-relation-hint {
  margin: 14px 0 0;
  color: var(--er-muted);
  font-size: 11px;
  line-height: 1.5;
}

.er-relation-error {
  color: var(--er-danger);
  font-size: 10.5px;
  line-height: 1.4;
}

.er-relation-button {
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--er-card-border);
  border-radius: 5px;
  background: transparent;
  color: var(--er-text);
  font-size: 12px;
  cursor: pointer;
}

.er-relation-button:hover {
  background: var(--er-header-bg);
}

.er-relation-button:focus-visible {
  outline: 2px solid var(--er-line-color);
  outline-offset: 1px;
}

.er-relation-button--primary {
  border-color: transparent;
  background: var(--er-primary);
  color: #ffffff;
}

.er-relation-button--primary:hover:not(:disabled) {
  background: #1d4ed8;
}

.er-relation-button--danger-text {
  border-color: transparent;
  color: var(--er-danger);
}
</style>
