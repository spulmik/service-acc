<template>
  <el-dialog
    v-model="visible"
    title="Дефолтные группы Битрикс24"
    width="720px"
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
      class="groups-alert"
    />

    <p class="groups-hint">
      Отметьте группы, в которые по умолчанию добавлять пользователей.
      Список групп — из портала Битрикс24.
    </p>

    <el-input
      v-model="filter"
      placeholder="Поиск группы…"
      clearable
      size="small"
      class="groups-filter"
      :prefix-icon="Search"
    />

    <el-table
      v-loading="loading"
      :data="filteredGroups"
      stripe
      size="small"
      height="420"
      style="width: 100%"
      empty-text="Группы не найдены"
    >
      <el-table-column width="50" align="center">
        <template #default="{ row }">
          <el-checkbox v-model="row._checked" />
        </template>
      </el-table-column>

      <el-table-column label="Группа" min-width="240">
        <template #default="{ row }">
          {{ row.name }}
          <el-tag v-if="row.project" size="small" type="info" class="proj-tag">
            проект
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="ID" width="80" align="center">
        <template #default="{ row }">{{ row.id }}</template>
      </el-table-column>

      <el-table-column label="Участники" width="100" align="center">
        <template #default="{ row }">{{ row.numberOfMembers }}</template>
      </el-table-column>
    </el-table>

    <template #footer>
      <span class="groups-count">Выбрано: {{ checkedCount }}</span>
      <el-button @click="visible = false">Закрыть</el-button>
      <el-button type="primary" :loading="saving" @click="save">
        Сохранить
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import {
  getBitrixGroups,
  getSavedB24Groups,
  saveB24Groups,
} from '@/api/Bitrixgroups/groups.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const visible = ref(props.modelValue)
const groups = ref([])
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const filter = ref('')

watch(
  () => props.modelValue,
  (v) => {
    visible.value = v
  },
)

watch(visible, (v) => emit('update:modelValue', v))

const filteredGroups = computed(() => {
  const q = filter.value.trim().toLowerCase()
  if (!q) return groups.value
  return groups.value.filter((g) => g.name.toLowerCase().includes(q))
})

const checkedCount = computed(
  () => groups.value.filter((g) => g._checked).length,
)

async function load() {
  loading.value = true
  error.value = ''
  filter.value = ''

  try {
    const [all, saved] = await Promise.all([
      getBitrixGroups(),
      getSavedB24Groups(),
    ])
    const savedSet = new Set(saved.map(Number))
    groups.value = all.map((g) => ({
      ...g,
      _checked: savedSet.has(Number(g.id)),
    }))
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : 'Не удалось загрузить группы'
    ElMessage.error(error.value)
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true

  try {
    const ids = groups.value.filter((g) => g._checked).map((g) => g.id)
    await saveB24Groups(ids)
    ElMessage.success('Сохранено')
    visible.value = false
  } catch (err) {
    ElMessage.error(
      err instanceof Error ? err.message : 'Не удалось сохранить',
    )
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.groups-alert {
  margin-bottom: 12px;
}

.groups-hint {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.4;
}

.groups-filter {
  margin-bottom: 12px;
}

.proj-tag {
  margin-left: 6px;
}

.groups-count {
  float: left;
  line-height: 32px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>