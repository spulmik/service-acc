<template>
  <el-dialog
    v-model="visible"
    title="Алиасы для ролей"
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
      Справочник алиасов: название → alias (например, User → u).
    </p>

    <el-table
      v-loading="loading"
      :data="rows"
      stripe
      size="small"
      style="width: 100%"
      empty-text="Ролей пока нет — добавьте первую"
    >
      <el-table-column label="Название" min-width="220">
        <template #default="{ row }">
          <el-input v-model="row.name" placeholder="User" size="small" />
        </template>
      </el-table-column>

      <el-table-column label="Алиас" width="140" align="center">
        <template #default="{ row }">
          <el-input v-model="row.alias" placeholder="u" size="small" />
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
      Добавить роль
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
  getAllRoleAlias,
  createRoleAlias,
  updateRoleAlias,
  deleteRoleAlias,
} from '@/api/RolesAlias/alias.js'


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
  return { id: null, name: '', alias: '', _saving: false }
}

async function load() {
  loading.value = true
  error.value = ''

  try {
    const result = await getAllRoleAlias()
    rows.value = result.map((r) => ({ ...r, _saving: false }))
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : 'Не удалось загрузить алиасы'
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
    ElMessage.warning('Укажите название роли')
    return
  }

  if (!row.alias || !String(row.alias).trim()) {
    ElMessage.warning('Укажите алиас роли')
    return
  }

  row._saving = true

  const payload = {
    name: row.name.trim(),
    alias: String(row.alias).trim(),
  }

  try {
    const saved = row.id
      ? await updateRoleAlias(row.id, payload)
      : await createRoleAlias(payload)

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
    await deleteRoleAlias(row.id)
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
