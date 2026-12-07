<template>
  <section class="b24-table">
    <div class="table-toolbar">
      <div>
        <h3>{{ title }}</h3>
        <span class="users-count">Всего: {{ filterTableData.length }}</span>
      </div>

      <el-input
        v-model="search"
        clearable
        placeholder="Поиск"
        :prefix-icon="Search"
        class="search-input"
      />

      <el-button :loading="loading" @click="load">Обновить список</el-button>
    </div>

    <el-alert
      v-if="error"
      :title="error"
      type="error"
      show-icon
      :closable="false"
      class="table-alert"
    />

    <el-table
      v-loading="loading"
      :data="pagedTableData"
      stripe
      style="width: 100%"
      empty-text="Нет данных"
    >
      <!-- NAME: аватар + имя + email -->
      <el-table-column label="Имя" min-width="280">
        <template #default="{ row }">
          <div class="user-cell">
            <div
              class="avatar"
              :style="{ background: avatarColor(fullName(row) || row.email) }"
            >
              {{ initial(fullName(row) || row.email) }}
            </div>
            <div class="user-meta">
              <div class="user-name">
                {{ fullName(row) || '—' }}
                <span
                  v-if="row.online === 'Y'"
                  class="online-dot"
                  title="Онлайн"
                ></span>
                <span
                v-if="row.online === 'N'"
                class="noonline-dot"
                title="Офлайн"
                >
                </span>
              </div>
              <div class="user-email">{{ row.email || '—' }}</div>
            </div>
          </div>
        </template>
      </el-table-column>

      <!-- Меню действий строки — как в Vpn/components/users/Table.vue -->
      <el-table-column label="" width="60" align="center">
        <template #default="{ row }">
          <el-dropdown
            trigger="click"
            placement="bottom-end"
            popper-class="b24-row-menu"
            @command="(cmd) => onCommand(cmd, row)"
          >
            <el-button
              text
              circle
              size="small"
              class="row-actions"
              @click.stop
            >
              <el-icon :size="18"><MoreFilled /></el-icon>
            </el-button>

            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="copyEmail">
                  <el-icon><CopyDocument /></el-icon>Скопировать email
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>

      <!-- Дальше колонки добавляются вручную по образцу Vpn/components/users/Table.vue -->
    </el-table>

    <div class="table-footer">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="filterTableData.length"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        background
      />
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Search, MoreFilled, CopyDocument } from '@element-plus/icons-vue'
import { getUsers } from '@/api/Bitrixusers/users.js'
import { initial, avatarColor } from '@/utils/format.js'

defineProps({
  title: { type: String, default: 'Пользователи' },
})

const search = ref('')
const tableData = ref([])
const loading = ref(false)
const error = ref('')
const currentPage = ref(1)
const pageSize = ref(20)

// user.get отдаёт NAME и LAST_NAME отдельно — показываем вместе.
function fullName(row) {
  return [row.name, row.lastName]
    .map((s) => String(s || '').trim())
    .filter(Boolean)
    .join(' ')
}

function onCommand(command, row) {
  if (command === 'copyEmail') onCopyEmail(row)
}

async function onCopyEmail(row) {
  if (!row.email) {
    ElMessage.error('У пользователя нет email')
    return
  }

  try {
    await navigator.clipboard.writeText(row.email)
    ElMessage.success(`Email «${row.email}» скопирован`)
  } catch {
    ElMessage.error('Не удалось скопировать email')
  }
}

const filterTableData = computed(() => {
  const query = search.value.trim().toLowerCase()

  if (!query) {
    return tableData.value
  }

  return tableData.value.filter((item) =>
    [item.name, item.lastName, item.email].some((v) =>
      String(v ?? '').toLowerCase().includes(query),
    ),
  )
})

const pagedTableData = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value

  return filterTableData.value.slice(start, start + pageSize.value)
})

watch([search, pageSize], () => {
  currentPage.value = 1
})

async function load() {
  loading.value = true
  error.value = ''

  try {
    const result = await getUsers()

    tableData.value = Array.isArray(result) ? result : result?.users || []
    currentPage.value = 1
  } catch (err) {
    error.value =
      err instanceof Error ? err.message : 'Не удалось загрузить пользователей Bitrix24'

    ElMessage.error(error.value)
  } finally {
    loading.value = false
  }
}

onMounted(load)

defineExpose({ load })
</script>

<style scoped>
.b24-table {
  padding: 20px;
}

.table-toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.table-toolbar > div:first-child {
  display: flex;
  align-items: baseline;
  gap: 12px;
  flex: 1;
}

.users-count {
  font-size: 13px;
  color: var(--el-text-color-secondary);
}

.search-input {
  width: 280px;
}

.table-alert {
  margin-bottom: 16px;
}

/* NAME: аватар + имя + email */
.user-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.avatar {
  flex: none;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
}

.user-meta {
  min-width: 0;
}

.user-name {
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

/* ONLINE: зелёная точка справа от имени, внутри блока имени */
.online-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-left: 6px;
  border-radius: 50%;
  background: var(--el-color-success);
  vertical-align: middle;
}
/* Офлайн серая точка */
.noonline-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  margin-left: 6px;
  border-radius: 50%;
  background: var(--el-text-color-secondary);
  vertical-align: middle;
}

.user-email {
  font-size: 12px;
  color: var(--el-text-color-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.table-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
  margin-top: 16px;
}
</style>

<!-- Меню действий строки телепортируется в body — стили не scoped. -->
<style>
.b24-row-menu .el-dropdown-menu__item {
  gap: 8px;
}

.b24-row-menu .el-dropdown-menu__item.is-danger {
  color: var(--el-color-danger);
}

.b24-row-menu .el-dropdown-menu__item.is-danger:hover {
  background-color: var(--el-color-danger-light-9);
}
</style>
