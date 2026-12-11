<script setup lang="ts">
import { nextTick, onMounted, ref, type ComponentPublicInstance } from 'vue';
import type {
  ErFieldDraftPatch,
  ErTableDraftPatch,
  ErTableEditorMode,
} from '../core/types';
import type { ErValidationErrors, TableDraft } from '../core/validation';
import ErTableMetaForm from './er-table-meta-form.vue';

defineOptions({ name: 'ErTableEditor' });

const props = defineProps<{
  draft: TableDraft;
  errors: ErValidationErrors;
  mode: ErTableEditorMode;
}>();

const emit = defineEmits<{
  (
    e: 'update-field',
    payload: { fieldId: string; patch: ErFieldDraftPatch },
  ): void;
  (e: 'update-table', payload: ErTableDraftPatch): void;
  (e: 'add-field'): void;
  (e: 'remove-field', fieldId: string): void;
  (e: 'delete-table'): void;
  (e: 'save'): void;
  (e: 'cancel'): void;
}>();

const firstInputRef = ref<HTMLInputElement | null>(null);

function setFirstInput(element: Element | ComponentPublicInstance | null) {
  if (element instanceof HTMLInputElement) firstInputRef.value = element;
}

function onNameInput(fieldId: string, event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return;
  emit('update-field', { fieldId, patch: { name: event.target.value } });
}

function onDescriptionInput(fieldId: string, event: Event) {
  if (!(event.target instanceof HTMLInputElement)) return;
  emit('update-field', { fieldId, patch: { description: event.target.value } });
}

function onFlagChange(
  fieldId: string,
  flag: 'isPrimary' | 'isForeign',
  event: Event,
) {
  if (!(event.target instanceof HTMLInputElement)) return;
  const patch: ErFieldDraftPatch =
    flag === 'isPrimary'
      ? { isPrimary: event.target.checked }
      : { isForeign: event.target.checked };
  emit('update-field', { fieldId, patch });
}

onMounted(() => {
  nextTick(() => {
    firstInputRef.value?.focus();
  });
});
</script>

<template>
  <form class="er-table-editor" @submit.prevent="emit('save')">
    <div class="er-table-editor__body">
      <er-table-meta-form
        :draft="props.draft"
        :errors="props.errors"
        :mode="props.mode"
        @update-table="emit('update-table', $event)"
      />

      <section class="er-form-section">
        <div class="er-form-section__head">
          <div>
            <div class="er-form-section__title">字段</div>
            <p class="er-form-hint">字段名需表内唯一；PK/FK 可同时勾选。</p>
          </div>
          <button
            type="button"
            class="er-form-button er-form-button--ghost"
            @click="emit('add-field')"
          >
            + 添加字段
          </button>
        </div>

        <p v-if="props.errors.fields" class="er-form-error">
          {{ props.errors.fields }}
        </p>

        <div class="er-field-list">
          <div
            v-for="(field, index) in props.draft.fields"
            :key="field.id"
            class="er-field-editor"
          >
            <div class="er-field-editor__row">
              <label class="er-field-control">
                <span class="er-field-control__label">字段名</span>
                <input
                  :ref="index === 0 ? setFirstInput : undefined"
                  class="er-field-control__input"
                  :value="field.name"
                  :aria-invalid="
                    Boolean(props.errors[`field.${field.id}.name`])
                  "
                  @input="onNameInput(field.id, $event)"
                />
                <span
                  v-if="props.errors[`field.${field.id}.name`]"
                  class="er-form-error"
                >
                  {{ props.errors[`field.${field.id}.name`] }}
                </span>
              </label>

              <label class="er-field-control">
                <span class="er-field-control__label">描述</span>
                <input
                  class="er-field-control__input"
                  :value="field.description"
                  @input="onDescriptionInput(field.id, $event)"
                />
              </label>
            </div>

            <div class="er-field-editor__footer">
              <label class="er-flag">
                <input
                  type="checkbox"
                  :checked="field.isPrimary"
                  @change="onFlagChange(field.id, 'isPrimary', $event)"
                />
                主键 PK
              </label>
              <label class="er-flag">
                <input
                  type="checkbox"
                  :checked="field.isForeign"
                  @change="onFlagChange(field.id, 'isForeign', $event)"
                />
                外键 FK
              </label>
              <button
                type="button"
                class="er-form-button er-form-button--danger-text"
                :disabled="props.draft.fields.length <= 1"
                :title="
                  props.draft.fields.length <= 1
                    ? '至少保留一个字段'
                    : '删除字段'
                "
                @click="emit('remove-field', field.id)"
              >
                删除字段
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>

    <footer class="er-table-editor__footer">
      <button
        v-if="props.mode === 'edit'"
        type="button"
        class="er-form-button er-form-button--danger-text"
        @click="emit('delete-table')"
      >
        删除表
      </button>
      <div class="er-table-editor__footer-actions">
        <button type="button" class="er-form-button" @click="emit('cancel')">
          取消
        </button>
        <button type="submit" class="er-form-button er-form-button--primary">
          保存
        </button>
      </div>
    </footer>
  </form>
</template>

<style scoped>
.er-table-editor {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.er-table-editor__body {
  flex: 1;
  min-height: 0;
  padding: 16px;
  overflow-y: auto;
}

.er-table-editor__footer {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-top: 1px solid var(--er-card-border);
  background: var(--er-panel-bg);
  gap: 8px;
}

.er-table-editor__footer-actions {
  display: flex;
  margin-left: auto;
  gap: 8px;
}

.er-table-editor__footer > .er-form-button--danger-text {
  margin-left: 0;
}

.er-form-section + .er-form-section {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--er-card-border);
}

.er-form-section__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.er-form-section__title {
  margin-bottom: 8px;
  color: var(--er-text);
  font-size: 12px;
  font-weight: 700;
}

.er-form-hint {
  margin: 0;
  color: var(--er-muted);
  font-size: 11px;
  line-height: 1.5;
}

.er-field-list {
  display: flex;
  flex-direction: column;
  margin-top: 12px;
  gap: 10px;
}

.er-field-editor {
  padding: 10px;
  border: 1px solid var(--er-card-border);
  border-radius: 7px;
  background: var(--er-header-bg);
}

.er-field-editor__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 8px;
}

.er-field-editor__footer {
  display: flex;
  align-items: center;
  margin-top: 8px;
  gap: 12px;
}

.er-field-control {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 4px;
}

.er-field-control__label {
  color: var(--er-muted);
  font-size: 10px;
}

.er-field-control__input {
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

.er-field-control__input:focus {
  border-color: var(--er-line-color);
  outline: 1px solid var(--er-line-color);
}

.er-field-control__input[aria-invalid='true'] {
  border-color: var(--er-danger);
}

.er-flag {
  display: inline-flex;
  align-items: center;
  color: var(--er-muted);
  font-size: 11px;
  user-select: none;
  gap: 4px;
}

.er-flag input {
  margin: 0;
}

.er-form-button {
  height: 30px;
  padding: 0 12px;
  border: 1px solid var(--er-card-border);
  border-radius: 5px;
  background: transparent;
  color: var(--er-text);
  font-size: 12px;
  cursor: pointer;
}

.er-form-button:hover:not(:disabled) {
  background: var(--er-header-bg);
}

.er-form-button:focus-visible {
  outline: 2px solid var(--er-line-color);
  outline-offset: 1px;
}

.er-form-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

.er-form-button--primary {
  border-color: transparent;
  background: var(--er-primary);
  color: #ffffff;
}

.er-form-button--primary:hover:not(:disabled) {
  background: #1d4ed8;
}

.er-form-button--ghost {
  flex: 0 0 auto;
  white-space: nowrap;
}

.er-form-button--danger-text {
  margin-left: auto;
  border-color: transparent;
  color: var(--er-danger);
}

.er-form-error {
  margin: 2px 0 0;
  color: var(--er-danger);
  font-size: 10.5px;
  line-height: 1.4;
}
</style>
