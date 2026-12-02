<template>
  <el-dialog
    v-model="visible"
    title="Группы в Битрикс24"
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
      Справочник ролей. Отметьте, в каких сервисах доступна роль — форма
      добавления пользователя покажет роли выбранного сервиса.
    </p>

    <el-table
      v-loading="loading"
      :data="rows"
      stripe
      size="small"
      style="width: 100%"
      empty-text="Групп пока нет — добавьте первую"
    >
      <el-table-column label="Название sonet_group" min-width="220">
        <template #default="{ row }">
          <el-input v-model="row.name" placeholder="Agent" size="small" />
        </template>
      </el-table-column>

      <el-table-column label="id_b24" width="70" align="center">
        <template #default="{ row }"><el-checkbox v-model="row.osn" /></template>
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
      Добавить группу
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
import { getBitrixGroups } from '@/api/Bitrixgroups/groups.js'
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

.add-btn {
  margin-top: 12px;
}
</style>
