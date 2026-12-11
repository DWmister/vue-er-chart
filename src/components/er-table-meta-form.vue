<script setup lang="ts">
import type { ErTableDraftPatch, ErTableEditorMode } from '../core/types';
import type { ErValidationErrors, TableDraft } from '../core/validation';

defineOptions({ name: 'ErTableMetaForm' });

const props = defineProps<{
  draft: TableDraft;
  errors: ErValidationErrors;
  mode: ErTableEditorMode;
}>();

const emit = defineEmits<{
  (e: 'update-table', patch: ErTableDraftPatch): void;
}>();

function onDatabaseInput(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return;
  emit('update-table', { database: event.target.value });
}

function onNameInput(event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return;
  emit('update-table', { name: event.target.value });
}

function onDescriptionInput(event: Event) {
  if (!(event.target instanceof HTMLTextAreaElement)) return;
  emit('update-table', { description: event.target.value });
}
</script>

<template>
  <section class="er-form-section">
    <div class="er-form-section__title">表信息</div>

    <label class="er-form-field">
      <span class="er-form-field__label">库名</span>
      <input
        class="er-form-field__input"
        type="text"
        placeholder="请输入库名"
        :value="props.draft.database"
        :aria-invalid="Boolean(props.errors.database)"
        @input="onDatabaseInput"
      />
      <span v-if="props.errors.database" class="er-form-error">
        {{ props.errors.database }}
      </span>
    </label>

    <label class="er-form-field">
      <span class="er-form-field__label">表名</span>
      <input
        class="er-form-field__input"
        type="text"
        :value="props.draft.name"
        :aria-invalid="Boolean(props.errors.name)"
        @input="onNameInput"
      />
      <span v-if="props.errors.name" class="er-form-error">
        {{ props.errors.name }}
      </span>
    </label>

    <label class="er-form-field">
      <span class="er-form-field__label">描述</span>
      <textarea
        class="er-form-field__input er-form-field__textarea"
        :value="props.draft.description"
        rows="2"
        @input="onDescriptionInput"
      />
    </label>

    <p class="er-form-hint">
      {{
        props.mode === 'create'
          ? '保存后将在画布中心创建表。'
          : '修改库名/表名不会影响已有关系。'
      }}
    </p>
  </section>
</template>

<style scoped>
.er-form-section__title {
  margin-bottom: 8px;
  color: var(--er-text);
  font-size: 12px;
  font-weight: 700;
}

.er-form-field {
  display: flex;
  flex-direction: column;
  margin-top: 8px;
  gap: 4px;
}

.er-form-field__label {
  color: var(--er-muted);
  font-size: 10px;
}

.er-form-field__input {
  box-sizing: border-box;
  width: 100%;
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--er-card-border);
  border-radius: 5px;
  background: var(--er-input-bg);
  color: var(--er-text);
  font-size: 12px;
}

.er-form-field__input:focus {
  border-color: var(--er-line-color);
  outline: 1px solid var(--er-line-color);
}

.er-form-field__input[aria-invalid='true'] {
  border-color: var(--er-danger);
}

.er-form-field__textarea {
  height: auto;
  min-height: 56px;
  padding: 6px 8px;
  resize: vertical;
  line-height: 1.5;
}

.er-form-hint {
  margin: 8px 0 0;
  color: var(--er-muted);
  font-size: 11px;
  line-height: 1.5;
}

.er-form-error {
  color: var(--er-danger);
  font-size: 10.5px;
  line-height: 1.4;
}
</style>
