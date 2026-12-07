<template>
  <el-dialog
    v-model="visible"
    title="Чаты Битрикс24"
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
      class="chats-alert"
    />

    <p class="chats-hint">
      Отметьте чаты (родительские и ветки) для создания/приглашения
      сотрудника. Выбор хранится в нашей БД — обращаться к Битрикс24
      каждый раз не нужно. Строку с ветками можно раскрыть.
    </p>

    <el-input
      v-model="filter"
      placeholder="Поиск чата…"
      clearable
      size="small"
      class="chats-filter"
      :prefix-icon="Search"
    />

    <el-table
      v-loading="loading"
      :data="filteredChats"
      stripe
      size="small"
      height="420"
      style="width: 100%"
      empty-text="Чаты не найдены"
      :row-class-name="rowClass"
    >
      <el-table-column type="expand">
        <template #default="{ row }">
          <div class="branch-list">
            <div
              v-for="child in row.children"
              :key="child.id"
              class="branch-row"
            >
              <el-checkbox v-model="child._checked" />
              <span class="branch-name">{{ child.name }}</span>
              <span class="branch-id">ID {{ child.id }}</span>
            </div>
          </div>
        </template>
      </el-table-column>

      <el-table-column width="50" align="center">
        <template #default="{ row }">
          <el-checkbox v-model="row._checked" />
        </template>
      </el-table-column>

      <el-table-column label="Чат" min-width="240">
        <template #default="{ row }">
          {{ row.name }}
          <el-tag
            v-if="typeLabel(row.type)"
            size="small"
            type="info"
            class="type-tag"
          >
            {{ typeLabel(row.type) }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="ID" width="90" align="center">
        <template #default="{ row }">{{ row.id }}</template>
      </el-table-column>

      <el-table-column label="Ветки" width="80" align="center">
        <template #default="{ row }">{{ row.children.length }}</template>
      </el-table-column>
    </el-table>

    <template #footer>
      <span class="chats-count">Выбрано: {{ checkedCount }}</span>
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
  getBitrixChats,
  getSavedB24Chats,
  saveB24Chats,
} from '@/api/Bitrixgroups/groups.js'

const TYPE_LABELS = {
  group: 'Группа',
  project: 'Проект',
  scrum: 'Scrum',
  collab: 'Коллаб',
}

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const visible = ref(props.modelValue)
const chats = ref([])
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

function typeLabel(type) {
  return TYPE_LABELS[String(type || '').toLowerCase()] || ''
}

const filteredChats = computed(() => {
  const q = filter.value.trim().toLowerCase()
  if (!q) return chats.value
  return chats.value.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.children.some((child) => child.name.toLowerCase().includes(q)),
  )
})

const checkedCount = computed(() =>
  chats.value.reduce(
    (sum, c) =>
      sum +
      (c._checked ? 1 : 0) +
      c.children.filter((child) => child._checked).length,
    0,
  ),
)

// У чатов без веток стрелку раскрытия скрываем (см. style).
function rowClass({ row }) {
  return row.children.length ? '' : 'no-branches'
}

async function load() {
  loading.value = true
  error.value = ''
  filter.value = ''

  try {
    const [all, saved] = await Promise.all([
      getBitrixChats(),
      getSavedB24Chats(),
    ])
    const savedSet = new Set(saved.map((c) => Number(c.id)))
    chats.value = all.map((c) => ({
      ...c,
      _checked: savedSet.has(Number(c.id)),
      children: c.children.map((child) => ({
        ...child,
        _checked: savedSet.has(Number(child.id)),
      })),
    }))
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : 'Не удалось загрузить чаты'
    ElMessage.error(error.value)
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true

  try {
    const selected = []
    for (const c of chats.value) {
      if (c._checked) {
        selected.push({ id: c.id, parentChatId: 0, name: c.name })
      }
      for (const child of c.children) {
        if (child._checked) {
          selected.push({
            id: child.id,
            parentChatId: child.parentChatId,
            name: child.name,
          })
        }
      }
    }
    await saveB24Chats(selected)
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
.chats-alert {
  margin-bottom: 12px;
}

.chats-hint {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.4;
}

.chats-filter {
  margin-bottom: 12px;
}

.type-tag {
  margin-left: 6px;
}

.chats-count {
  float: left;
  line-height: 32px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.branch-list {
  padding: 4px 16px 4px 48px;
}

.branch-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 0;
  font-size: 13px;
}

.branch-name {
  flex: 1;
}

.branch-id {
  color: var(--el-text-color-secondary);
  white-space: nowrap;
}

:deep(.no-branches .el-table__expand-icon) {
  visibility: hidden;
}
</style>
