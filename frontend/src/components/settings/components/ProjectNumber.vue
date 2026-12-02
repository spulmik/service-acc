<template>
  <el-dialog
    v-model="visible"
    title="Нумерация проектов"
    width="640px"
    align-center
    append-to-body
    :close-on-click-modal="false"
    @open="load"
  >
    <el-alert
      v-if="error"
      :title="error"
      type="error"
      show-icon
      :closable="false"
      class="numbers-alert"
    />

    <p class="numbers-hint">
      Справочник номеров проектов: название → номер (например, АФБ → 01).
      Номер хранится как текст, чтобы сохранять ведущие нули.
    </p>

    <el-table
      v-loading="loading"
      :data="rows"
      stripe
      size="small"
      style="width: 100%"
      empty-text="Проектов пока нет — добавьте первый"
    >
      <el-table-column label="Название" min-width="220">
        <template #default="{ row }">
          <el-input v-model="row.name" placeholder="АФБ" size="small" />
        </template>
      </el-table-column>

      <el-table-column label="Номер" width="110" align="center">
        <template #default="{ row }">
          <el-input v-model="row.number" placeholder="01" size="small" />
        </template>
      </el-table-column>

      <el-table-column label="" width="130" align="center">
        <template #default="{ row, $index }">
          <el-button
            text
            type="primary"
            size="small"
            :loading="row._saving"
            @click="saveRow(row)"
          >
            Сохранить
          </el-button>
          <el-button
            text
            type="danger"
            size="small"
            @click="removeRow(row, $index)"
          >
            <el-icon><Delete /></el-icon>
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-button class="add-btn" :icon="Plus" @click="addRow">
      Добавить проект
    </el-button>

    <template #footer>
      <el-button @click="visible = false">Закрыть</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus, Delete } from '@element-plus/icons-vue'
import {
  getAllProjectNumbers,
  createProjectNumber,
  updateProjectNumber,
  deleteProjectNumber,
} from '@/api/ProjectNumbers/numbers.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const visible = ref(props.modelValue)
const rows = ref([])
const loading = ref(false)
const error = ref('')

watch(
  () => props.modelValue,
  (v) => {
    visible.value = v
  },
)

watch(visible, (v) => emit('update:modelValue', v))

function blankRow() {
  return { id: null, name: '', number: '', _saving: false }
}

async function load() {
  loading.value = true
  error.value = ''

  try {
    const result = await getAllProjectNumbers()
    rows.value = result.map((r) => ({ ...r, _saving: false }))
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : 'Не удалось загрузить нумерацию'
    ElMessage.error(error.value)
  } finally {
    loading.value = false
  }
}

function addRow() {
  rows.value.push(blankRow())
}

async function saveRow(row) {
  if (!row.name || !row.name.trim()) {
    ElMessage.warning('Укажите название проекта')
    return
  }

  if (!row.number || !String(row.number).trim()) {
    ElMessage.warning('Укажите номер проекта')
    return
  }

  row._saving = true

  const payload = {
    name: row.name.trim(),
    number: String(row.number).trim(),
  }

  try {
    const saved = row.id
      ? await updateProjectNumber(row.id, payload)
      : await createProjectNumber(payload)

    if (saved) Object.assign(row, saved, { _saving: false })
    ElMessage.success('Сохранено')
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : 'Не удалось сохранить')
  } finally {
    row._saving = false
  }
}

async function removeRow(row, index) {
  if (!row.id) {
    rows.value.splice(index, 1)
    return
  }

  try {
    await deleteProjectNumber(row.id)
    rows.value.splice(index, 1)
    ElMessage.success('Удалено')
  } catch (err) {
    ElMessage.error(err instanceof Error ? err.message : 'Не удалось удалить')
  }
}
</script>

<style scoped>
.numbers-alert {
  margin-bottom: 12px;
}

.numbers-hint {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.4;
}

.add-btn {
  margin-top: 12px;
}
</style>