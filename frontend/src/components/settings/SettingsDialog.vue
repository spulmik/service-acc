<template>
  <el-drawer
    v-model="visible"
    title="Настройки"
    direction="rtl"
    size="440px"
    :before-close="handleClose"
    class="settings-drawer"
  >
    <div class="settings-content">
      <!-- Действие: синхронизация групп NetBird -->
      <div class="settings-row">
        <div class="settings-text">
          <strong>Группы NetBird</strong>
          <p class="settings-hint">
            Записать актуальные группы из NetBird в нашу БД (каталог).
          </p>
        </div>

        <el-button :loading="syncing" @click="syncVpnGroups">
          Синхр. группы VPN
        </el-button>
      </div>

      <el-divider />

      <!-- Форма настроек. Поля — временные, будешь менять под свои настройки. -->
      <el-form :model="form" label-position="top">
        <!-- <el-form-item label="Домен по умолчанию">
          <el-select v-model="form.defaultDomain" style="width: 100%">
            <el-option
              label="@energy-team.ru (Яндекс 360)"
              value="energy-team.ru"
            />
            <el-option
              label="@energy-team.club (Reg.ru)"
              value="energy-team.club"
            />
          </el-select>
        </el-form-item> -->

        <!-- <el-form-item label="Действие NetBird по умолчанию">
          <el-radio-group v-model="form.vpnDefaultMode">
            <el-radio value="invite">Пригласить</el-radio>
            <el-radio value="create">Создать</el-radio>
          </el-radio-group>
        </el-form-item> -->

        <el-form-item label="Номерной план телефонии">
          <el-button @click="phoneplanemodal = true"><el-icon><Edit /></el-icon></el-button>
        </el-form-item>

        <el-form-item label="Роли CloudContact">
          <el-button @click="ccRolesModal = true"><el-icon><Edit /></el-icon></el-button>
        </el-form-item>
        <el-form-item label="Дефолтные группы для добавления в Битрикс24">
          <el-button @click="defaultb24groups = true"><el-icon><Edit /></el-icon></el-button>
        </el-form-item>
        <el-form-item label="Чаты Битрикс24 (родители и ветки)">
          <el-button @click="b24chats = true"><el-icon><Edit /></el-icon></el-button>
        </el-form-item>
        <el-form-item label="Нумерация проектов">
          <el-button @click="numericproject = true"><el-icon><Edit /></el-icon></el-button>
        </el-form-item>
        <el-form-item label="Алиасы для логина по ролям">
          <el-button @click="aliasproject = true"><el-icon><Edit /></el-icon></el-button>
        </el-form-item>
      </el-form>

      <B24groupsModal v-model="defaultb24groups" />
      <B24ChatsModal v-model="b24chats" />
      <PhoneModalDialog v-model="phoneplanemodal" />
      <CloudContactRolesModal v-model="ccRolesModal" />
      <SetnumberProject v-model="numericproject" />
      <AliasSetRoles v-model="aliasproject" />

      <div class="settings-footer">
        <el-button @click="visible = false">Отмена</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">
          {{ saving ? 'Сохранение…' : 'Сохранить' }}
        </el-button>
      </div>
    </div>
  </el-drawer>
</template>

<script setup>
import { reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { syncGroups } from '@/api/Vpn/users.js'
import { Edit } from '@element-plus/icons-vue'
import PhoneModalDialog from './components/PhoneModalSettins.vue'
import CloudContactRolesModal from './components/CloudContactRolesModal.vue'
import B24groupsModal from './components/B24Modal.vue'
import B24ChatsModal from './components/B24ChatsModal.vue'
import SetnumberProject from './components/ProjectNumber.vue';
import AliasSetRoles from './components/RoleAlias.vue';
const props = defineProps({
  modelValue: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'submit'])

const visible = ref(props.modelValue)
const syncing = ref(false)
const saving = ref(false)
const phoneplanemodal = ref(false)
const ccRolesModal = ref(false)
const defaultb24groups = ref(false)
const b24chats = ref(false)
const numericproject = ref(false)
const aliasproject = ref(false)

// Значения формы (пока пусто — поля добавишь по мере настроек).
const form = reactive({
  // defaultDomain: 'energy-team.club',
  // vpnDefaultMode: 'invite',
})

watch(
  () => props.modelValue,
  (v) => {
    visible.value = v
  },
)

watch(visible, (v) => emit('update:modelValue', v))

// Не закрываем drawer во время сохранения.
function handleClose(done) {
  if (saving.value) return
  done()
}

// Сохранение настроек. Пока заглушка — позже подключим запись в БД.
async function onSubmit() {
  saving.value = true

  try {
    // TODO: отправить { ...form } на бэкенд (сохранение в БД).
    emit('submit', { ...form })

    ElMessage.success('Настройки сохранены')
    visible.value = false
  } finally {
    saving.value = false
  }
}

// Записать группы NetBird в нашу БД (каталог vpn_groups).
async function syncVpnGroups() {
  syncing.value = true

  try {
    const result = await syncGroups()
    const count = result?.total ?? result?.groups?.length ?? 0

    ElMessage.success(`Группы VPN синхронизированы: ${count}`)
  } catch (err) {
    ElMessage.error(
      err instanceof Error ? err.message : 'Не удалось синхронизировать группы',
    )
  } finally {
    syncing.value = false
  }
}
</script>

<style scoped>
.settings-content {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.settings-text {
  flex: 1;
}

.settings-hint {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.4;
}

/* Кнопки прижимаем к низу drawer. */
.settings-footer {
  margin-top: auto;
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 16px;
}
</style>
