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

    <!-- <SettingsDialog v-model="settingsVisible" /> -->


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
              :style="{ background: avatarColor(row.name || row.email) }"
            >
              {{ initial(row.name || row.email) }}
            </div>
            <div class="user-meta">
              <div class="user-name">{{ row.name || '—' }}</div>
              <div class="user-email">{{ row.email }}</div>
            </div>
          </div>
        </template>
      </el-table-column>

      <el-table-column label="Отдель" min-width="120">
        <template #default="{ row }">
          <el-tag :type="roleType(row.role)" disable-transitions>
            <el-icon class="tag-icon"><User /></el-icon>{{ row.role || '—' }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="Статус" min-width="130">
        <template #default="{ row }">
          <span class="status">
            <span
              class="status-dot"
              :class="row.expired ? 'is-blocked' : 'is-invited'"
            ></span>
            {{ row.expired ? 'Истёк' : 'Приглашён' }}
          </span>
        </template>
      </el-table-column>

      <el-table-column label="Отделы" min-width="120">
        <template #default="{ row }">
          <el-tag type="info" disable-transitions>
            {{ row.groups }} {{ plural(row.groups, 'группа', 'группы', 'групп') }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="" width="60" align="center">
        <template #default="{ row }">
          <el-dropdown
            trigger="click"
            placement="bottom-end"
            popper-class="vpn-row-menu"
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
                <!-- <el-dropdown-item command="refresh">
                  <el-icon><Refresh /></el-icon>Regenerate
                </el-dropdown-item> -->
                <el-dropdown-item command="delete" class="is-danger">
                  <el-icon><Delete /></el-icon>Delete
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>
  </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
// import SettingsDialog from './SettingsDialog.vue'

defineProps({
  title: { type: String, default: 'Управление пользователями' },
})

const search = ref('')
const tableData = ref([])
const loading = ref(false)
const error = ref('')
const currentPage = ref(1)
const pageSize = ref(20)
// const settingsVisible = ref(false)

</script>

<style scoped>
.gl-table {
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
  width: 260px;
}

.password-cell {
  font-family: monospace;
}

.muted {
  color: var(--el-text-color-secondary);
}

.table-alert {
  margin-bottom: 16px;
}

.table-footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 12px;
  margin-top: 16px;
}
</style>
