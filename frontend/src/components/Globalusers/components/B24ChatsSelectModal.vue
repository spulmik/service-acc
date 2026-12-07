<template>
  <el-dialog
    v-model="visible"
    title="Чаты Битрикс24"
    width="640px"
    align-center
    append-to-body
    :close-on-click-modal="false"
    @open="init"
  >
    <p class="chats-hint">
      Список — из сохранённых настроек («Чаты Битрикс24»), без обращения
      к порталу. Отметьте чаты и ветки для сотрудника.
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
      :data="filteredRoots"
      stripe
      size="small"
      height="380"
      style="width: 100%"
      empty-text="Сохранённых чатов нет — отметьте их в настройках"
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
        <template #default="{ row }">{{ row.name }}</template>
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
      <el-button @click="visible = false">Отмена</el-button>
      <el-button type="primary" @click="confirm">Выбрать</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { Search } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  // Сохранённые чаты из настроек: [{ id, parentChatId, name }].
  chats: { type: Array, default: () => [] },
  // Уже выбранные id — для подсветки при повторном открытии.
  selectedIds: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'select'])

const visible = ref(props.modelValue)
const roots = ref([])
const filter = ref('')

watch(
  () => props.modelValue,
  (v) => {
    visible.value = v
  },
)

watch(visible, (v) => emit('update:modelValue', v))

// Плоский список → дерево: ветки крепятся к сохранённому родителю,
// остальное (родители и ветки без сохранённого родителя) — верхний уровень.
function init() {
  filter.value = ''
  const selectedSet = new Set(props.selectedIds.map(Number))
  const items = props.chats.map((c) => ({
    ...c,
    _checked: selectedSet.has(Number(c.id)),
    children: [],
  }))
  const byId = new Map(items.map((c) => [Number(c.id), c]))
  const result = []

  for (const c of items) {
    const parentId = Number(c.parentChatId) || 0
    if (parentId && byId.has(parentId)) {
      byId.get(parentId).children.push(c)
    } else {
      result.push(c)
    }
  }

  roots.value = result
}

const filteredRoots = computed(() => {
  const q = filter.value.trim().toLowerCase()
  if (!q) return roots.value
  return roots.value.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.children.some((child) => child.name.toLowerCase().includes(q)),
  )
})

const checkedCount = computed(() =>
  roots.value.reduce(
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

function confirm() {
  const selected = []
  for (const c of roots.value) {
    if (c._checked) {
      // Ветка без сохранённого родителя стоит на верхнем уровне, но её
      // parentChatId сохраняем — по нему бэкенд ищет воркруппу коллаба.
      selected.push({
        id: c.id,
        parentChatId: Number(c.parentChatId) || 0,
        name: c.name,
      })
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
  emit('select', selected)
  visible.value = false
}
</script>

<style scoped>
.chats-hint {
  margin: 0 0 12px;
  font-size: 13px;
  color: var(--el-text-color-secondary);
  line-height: 1.4;
}

.chats-filter {
  margin-bottom: 12px;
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
