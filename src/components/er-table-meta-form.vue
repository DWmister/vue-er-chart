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
        class="er-input"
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
        class="er-input"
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
        class="er-input er-input--textarea"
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
  margin-bottom: 2px;
  color: var(--er-text);
  font-size: 11.5px;
  font-weight: 650;
  letter-spacing: 0.01em;
}

.er-form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-top: 12px;
}

.er-form-field__label {
  color: var(--er-muted);
  font-size: 10.5px;
  font-weight: 550;
  letter-spacing: 0.01em;
}

.er-form-hint {
  margin: 8px 0 0;
  color: var(--er-muted);
  font-size: 10.5px;
  line-height: 1.55;
}

.er-form-error {
  color: var(--er-danger);
  font-size: 10.5px;
  line-height: 1.4;
}
</style>
