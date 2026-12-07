<template>
  <el-dialog
    v-model="visible"
    title="Добавить пользователя"
    width="500px"
    :close-on-click-modal="true"
    :close-on-press-escape="!loading"
    :show-close="!loading"
    @close="resetForm"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="120px"
      label-position="left"
    >
      <el-form-item label="Домен" prop="domain">
        <el-select
          v-model="form.domain"
          :disabled="loading"
          placeholder="Выберите домен"
          style="width: 100%"
        >
          <el-option
            label="@energy-team.ru (Яндекс 360)"
            value="energy-team.ru"
          />
          <el-option
            label="@energy-team.club (Reg.ru)"
            value="energy-team.club"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="Никнейм" prop="nickname">
        <el-input
          v-model="form.nickname"
          placeholder="ivanov"
          :disabled="loading"
          clearable
        >
          <template #append>@{{ form.domain }}</template>
        </el-input>
        <span class="form-hint">
          3-30 символов: латиница, цифры, точка, дефис, подчёркивание
        </span>
      </el-form-item>

      <el-form-item label="Пароль" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          placeholder="Минимум 8 символов"
          :disabled="loading"
          show-password
          clearable
        >
          <template #suffix>
            <el-icon
              class="pwd-wand"
              title="Сгенерировать пароль"
              @click="genPassword"
            >
              <MagicStick />
            </el-icon>
          </template>
        </el-input>
      </el-form-item>

      <!-- Другие сервисы: в каких ещё системах завести пользователя -->
      <el-form-item label="Сервисы">
        <el-checkbox-group v-model="form.services" :disabled="loading">
          <el-checkbox value="cloudcontact">CloudContact</el-checkbox>
          <el-checkbox value="vpn">NetBird</el-checkbox>
          <el-checkbox value="b24">Bitrix24</el-checkbox>
        </el-checkbox-group>
      </el-form-item>

      <!-- Поля появляются при выборе соответствующей галочки. -->
      <el-form-item v-if="isCloud" label="Тип CloudContact" prop="ccService">
        <el-radio-group v-model="form.ccService" :disabled="loading">
          <el-radio value="osn">Основной</el-radio>
          <el-radio value="msp">МСП</el-radio>
          <el-radio value="back">БЭК</el-radio>
        </el-radio-group>
      </el-form-item>

      <el-form-item v-if="isCloud" label="Группа (team)" prop="ccTeam">
        <el-select
          v-model="form.ccTeam"
          filterable
          clearable
          :loading="ccTeamsLoading"
          :disabled="!form.ccService || loading"
          :placeholder="form.ccService ? 'Выберите команду' : 'Сначала выберите тип'"
          style="width: 100%"
        >
          <el-option v-for="t in ccTeams" :key="t" :label="t" :value="t" />
        </el-select>
      </el-form-item>

      <el-form-item v-if="isCloud" label="Роли" prop="ccRoles">
        <el-select
          v-model="form.ccRoles"
          multiple
          filterable
          allow-create
          default-first-option
          :loading="ccRolesLoading"
          :disabled="!form.ccService || loading"
          :placeholder="form.ccService ? 'Выберите роли' : 'Сначала выберите тип'"
          style="width: 100%"
        >
          <el-option v-for="r in ccRoles" :key="r" :label="r" :value="r" />
        </el-select>
      </el-form-item>

      <el-form-item v-if="isCloud" label="Внутренний номер" prop="ccNumber">
        <el-input
          v-model="form.ccNumber"
          readonly
          :placeholder="
            form.ccTeam ? 'Подбирается автоматически…' : 'Сначала выберите команду'
          "
        >
          <template #suffix>
            <el-icon v-if="ccNumberLoading" class="is-loading"><Loading /></el-icon>
          </template>
        </el-input>
        <span class="form-hint">Первый свободный номер из диапазона группы.</span>
      </el-form-item>

      <el-form-item v-if="isVpn" label="Группы NetBird" prop="vpn">
        <el-select
          v-model="form.vpn"
          multiple
          filterable
          collapse-tags
          :loading="vpnGroupsLoading"
          :disabled="loading"
          placeholder="Группы в впн"
          style="width: 100%"
        >
          <el-option
            v-for="g in vpnGroups"
            :key="g.id"
            :label="g.peers_count ? `${g.name} (${g.peers_count})` : g.name"
            :value="g.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="isVpn" label="Действие NetBird">
        <el-radio-group v-model="form.vpnMode" :disabled="loading">
          <el-radio value="invite">Пригласить</el-radio>
          <el-radio value="create">Создать</el-radio>
        </el-radio-group>
        <span class="form-hint">
          «Пригласить» — отправляет инвайт (пользователь появится после
          принятия). «Создать» — заводит пользователя в NetBird сразу.
        </span>
      </el-form-item>

      <!-- Bitrix24: тип пользователя (гость/сотрудник) и чаты из сохранённых настроек. -->
      <el-form-item v-if="isB24" label="Тип в Битрикс24" prop="b24role">
        <el-radio-group v-model="form.b24role" :disabled="loading">
          <el-radio value="extranet">Гость</el-radio>
          <el-radio value="userb24">Сотрудник</el-radio>
        </el-radio-group>
        <span class="form-hint">
          Гость — приглашение по email в коллабы выбранных чатов
          (intranet.invite.inviteUsersToCollab), видит только их. Сотрудник —
          пользователь портала (департамент добавим позже).
        </span>
      </el-form-item>

      <el-form-item v-if="isB24" label="Чаты Битрикс24">
        <el-button :loading="b24ChatsLoading" @click="b24ChatsVisible = true">
          Выбрать чаты
        </el-button>
        <span class="form-hint">
          Выбрано: {{ b24ChatsSelected.length }}. Чаты обязательны: приглашение
          выполняется сразу при создании. Список — из сохранённых настроек.
        </span>
      </el-form-item>


      <!-- ФИО/должность: показываем для обоих доменов. -->
      <el-form-item label="Имя" prop="firstName">
          <el-input
            v-model="form.firstName"
            placeholder="Иван"
            :disabled="loading"
            clearable
          />
        </el-form-item>

        <el-form-item label="Фамилия" prop="lastName">
          <el-input
            v-model="form.lastName"
            placeholder="Иванов"
            :disabled="loading"
            clearable
          />
        </el-form-item>

        <el-form-item label="Отчество" prop="middleName">
          <el-input
            v-model="form.middleName"
            placeholder="Иванович (опционально)"
            :disabled="loading"
            clearable
          />
        </el-form-item>
        
        <el-form-item label="Номер телефона" prop="phone">
          <el-input
            v-model="form.phone"
            placeholder="+7 000 000-00-00"
            :disabled="loading"
            clearable
          />
        </el-form-item>

        <el-form-item label="Должность" prop="position">
          <el-input
            v-model="form.position"
            placeholder="Менеджер (опционально)"
            :disabled="loading"
            clearable
          />
        </el-form-item>
    </el-form>

    <template #footer>
      <el-button
        :disabled="loading"
        @click="visible = false"
      >
        Отмена
      </el-button>

      <el-button
        type="primary"
        :loading="loading"
        @click="submitForm"
      >
        Создать
      </el-button>
    </template>
  </el-dialog>

  <B24ChatsSelectModal
    v-model="b24ChatsVisible"
    :chats="b24Chats"
    :selected-ids="b24ChatsSelected.map((c) => c.id)"
    @select="onB24ChatsSelect"
  />
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { MagicStick, Loading } from '@element-plus/icons-vue'
import { createUser as createRegUser } from '@/api/Reg/users.js'
import { createUser as createYandexUser } from '@/api/Yandex/users.js'
import { generatePassword } from '@/api/password.js'
import { saveMember } from '@/api/Globalusers/users.js'
import { getStoredGroups, addUser as addVpnUser } from '@/api/Vpn/users.js'
import {
  getTeams as getCcTeams,
  getFreeNumber as getCcFreeNumber,
  createUser as createCloudContactUser,
} from '@/api/CloudContact/users.js'
import { getRolesForService as getCcRolesForService } from '@/api/CloudContact/roles.js'
import { getSavedB24Chats } from '@/api/Bitrixgroups/groups.js';
import { inviteb24 } from '@/api/Bitrixadd/handler.js'
import B24ChatsSelectModal from './B24ChatsSelectModal.vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue', 'created'])

const visible = ref(props.modelValue)
const loading = ref(false)
const formRef = ref(null)

const form = ref({
  domain: 'energy-team.club',
  nickname: '',
  password: '',
  firstName: '',
  lastName: '',
  middleName: '',
  position: '',
  phone: '',
  services: [],
  // CloudContact
  ccService: '', // osn | msp | back
  ccTeam: '',
  ccRoles: [],
  ccNumber: '',
  // NetBird
  vpn: [],
  vpnMode: 'invite',
  b24role: ''
})

// Яндекс 360 живёт на energy-team.ru, Reg.ru — на energy-team.club.
const isYandex = computed(() => form.value.domain === 'energy-team.ru')
// services — массив выбранных галочек, поэтому проверяем includes.
const isCloud = computed(() => form.value.services.includes('cloudcontact'))
const isVpn = computed(() => form.value.services.includes('vpn'))
const isB24 = computed(() => form.value.services.includes('b24'))

// CloudContact: команды/роли сервиса и подбор номера (логика как в CloudContactAdd).
const ccTeams = ref([])
const ccTeamsLoading = ref(false)
const ccRoles = ref([])
const ccRolesLoading = ref(false)
const ccNumberLoading = ref(false)

// Смена типа CloudContact → подгружаем команды и роли этого сервиса.
watch(
  () => form.value.ccService,
  async (type) => {
    form.value.ccTeam = ''
    form.value.ccRoles = []
    ccTeams.value = []
    ccRoles.value = []

    if (!type) return

    ccTeamsLoading.value = true
    ccRolesLoading.value = true

    try {
      const [t, r] = await Promise.allSettled([
        getCcTeams(type),
        getCcRolesForService(type),
      ])

      ccTeams.value = t.status === 'fulfilled' ? t.value : []
      ccRoles.value = r.status === 'fulfilled' ? r.value : []

      if (t.status === 'rejected') {
        ElMessage.error(
          t.reason instanceof Error ? t.reason.message : 'Не удалось загрузить команды',
        )
      }
    } finally {
      ccTeamsLoading.value = false
      ccRolesLoading.value = false
    }
  },
)

// Выбор команды → первый свободный внутренний номер.
watch(
  () => form.value.ccTeam,
  async (team) => {
    form.value.ccNumber = ''

    if (!team || !form.value.ccService) return

    ccNumberLoading.value = true

    try {
      const res = await getCcFreeNumber(form.value.ccService, team)
      form.value.ccNumber = String(res?.number ?? '')
    } catch (error) {
      ElMessage.warning(
        error instanceof Error ? error.message : 'Не удалось подобрать номер',
      )
    } finally {
      ccNumberLoading.value = false
    }
  },
)

// Доступные группы NetBird — грузим один раз, когда впервые отметили VPN.
const vpnGroups = ref([])
const vpnGroupsLoading = ref(false)

async function loadVpnGroups() {
  if (vpnGroups.value.length || vpnGroupsLoading.value) return

  vpnGroupsLoading.value = true

  try {
    const result = await getStoredGroups()

    vpnGroups.value = Array.isArray(result) ? result : result?.groups || []
  } catch (error) {
    ElMessage.error(
      error instanceof Error ? error.message : 'Не удалось загрузить группы NetBird'
    )
  } finally {
    vpnGroupsLoading.value = false
  }
}

watch(isVpn, (on) => {
  if (on) loadVpnGroups()
})

// Bitrix24: сохранённые чаты из настроек и выбор для сотрудника.
// Выбор участвует в создании: пользователь добавляется в отмеченные чаты.
const b24Chats = ref([])
const b24ChatsLoading = ref(false)
const b24ChatsVisible = ref(false)
const b24ChatsSelected = ref([])

async function loadB24Chats() {
  if (b24Chats.value.length || b24ChatsLoading.value) return

  b24ChatsLoading.value = true

  try {
    b24Chats.value = await getSavedB24Chats()
  } catch (error) {
    ElMessage.error(
      error instanceof Error ? error.message : 'Не удалось загрузить чаты Битрикс24'
    )
  } finally {
    b24ChatsLoading.value = false
  }
}

watch(isB24, (on) => {
  if (on) loadB24Chats()
})

function onB24ChatsSelect(items) {
  b24ChatsSelected.value = items
}

// Поля ФИО показываем для обоих доменов, но обязательны (required)
// имя и фамилия только для Яндекса — для Reg.ru они необязательны.
const rules = computed(() => ({
  domain: [
    { required: true, message: 'Выберите домен', trigger: 'change' },
  ],
  nickname: [
    { required: true, message: 'Укажите никнейм', trigger: 'blur' },
    {
      pattern: /^[a-z0-9._-]{3,30}$/,
      message: '3-30 символов: латиница, цифры, . - _',
      trigger: 'blur',
    },
  ],
  password: [
    { required: true, message: 'Укажите пароль', trigger: 'blur' },
    { min: 8, message: 'Минимум 8 символов', trigger: 'blur' },
  ],
  ...(isYandex.value
    ? {
        firstName: [
          { required: true, message: 'Укажите имя', trigger: 'blur' },
        ],
        lastName: [
          { required: true, message: 'Укажите фамилию', trigger: 'blur' },
        ],
      }
    : {}),
  ...(isCloud.value
    ? {
        ccService: [
          { required: true, message: 'Выберите тип CloudContact', trigger: 'change' },
        ],
        ccTeam: [
          { required: true, message: 'Выберите команду', trigger: 'change' },
        ],
      }
    : {}),
  ...(isB24.value
    ? {
        b24role: [
          { required: true, message: 'Выберите тип: гость или сотрудник', trigger: 'change' },
        ],
      }
    : {}),
}))

watch(
  () => props.modelValue,
  (newVal) => {
    visible.value = newVal
  }
)

watch(visible, (newVal) => {
  emit('update:modelValue', newVal)
})

// При смене домена правила required меняются — убираем возможную
// старую ошибку валидации с имени/фамилии (для Reg.ru они необязательны).
watch(
  () => form.value.domain,
  () => {
    formRef.value?.clearValidate(['firstName', 'lastName'])
  }
)

function resetForm() {
  formRef.value?.resetFields()
  form.value = {
    domain: 'energy-team.club',
    nickname: '',
    password: '',
    firstName: '',
    lastName: '',
    middleName: '',
    position: '',
    phone: '',
    services: [],
    ccService: '',
    ccTeam: '',
    ccRoles: [],
    ccNumber: '',
    vpn: [],
    vpnMode: 'invite',
    b24role: '',
  }
  ccTeams.value = []
  ccRoles.value = []
  b24ChatsSelected.value = []
}

async function genPassword() {
  try {
    form.value.password = await generatePassword()
  } catch (error) {
    ElMessage.error(
      error instanceof Error ? error.message : 'Не удалось сгенерировать пароль'
    )
  }
}

async function submitForm() {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
  } catch {
    return
  }

  // Битрикс24: чаты обязательны для обоих типов — приглашение выполняется
  // сразу при создании (гостя без группы экстранета портал не создаёт).
  if (isB24.value && !b24ChatsSelected.value.length) {
    ElMessage.warning(
      'Выберите чаты Битрикс24 — приглашение выполняется сразу при создании',
    )
    return
  }

  loading.value = true

  const nickname = form.value.nickname.toLowerCase().trim()
  const email = `${nickname}@${form.value.domain}`

  try {
    let result

    if (isYandex.value) {
      result = await createYandexUser({
        departmentId: 1,
        nickname,
        password: form.value.password,
        name: {
          first: form.value.firstName.trim(),
          last: form.value.lastName.trim(),
          ...(form.value.middleName && {
            middle: form.value.middleName.trim(),
          }),
        },
        ...(form.value.position && {
          position: form.value.position.trim(),
        }),
      })
    } else {
      result = await createRegUser({
        nickname,
        password: form.value.password,
        domain: form.value.domain,
      })
    }

    // Сохраняем все поля формы в реестр (members). УЗ уже создана,
    // поэтому ошибку реестра показываем предупреждением, а не как провал.
    const fio =
      [form.value.lastName, form.value.firstName, form.value.middleName]
        .map((s) => s.trim())
        .filter(Boolean)
        .join(' ') || nickname

    // В реестр пишем имена групп (в form.vpn лежат ID — переводим их в имена).
    const vpnGroupNames = isVpn.value
      ? form.value.vpn
          .map((id) => vpnGroups.value.find((g) => g.id === id)?.name || id)
          .join(', ')
      : ''

    // NetBird: почта уже создана выше — теперь создаём/приглашаем в NetBird.
    // Режим выбирается радио: invite (обычный, с письмом) / create (сервисный).
    // auto_groups — ID групп. Внешняя ошибка не рушит создание УЗ.
    if (isVpn.value) {
      const isInvite = form.value.vpnMode === 'invite'

      try {
        await addVpnUser({
          email,
          name: fio,
          role: 'user',
          autoGroups: form.value.vpn,
          mode: form.value.vpnMode,
        })
      } catch (vpnError) {
        ElMessage.warning(
          `NetBird: ${isInvite ? 'приглашение' : 'создание'} не выполнено — ${
            vpnError instanceof Error ? vpnError.message : 'ошибка'
          }`,
        )
      }
    }

    // CloudContact: заводим пользователя в выбранном сервисе. Ошибка внешнего
    // сервиса не рушит создание УЗ — показываем предупреждением.
    if (isCloud.value) {
      if (!form.value.ccNumber) {
        ElMessage.warning('CloudContact: не подобран внутренний номер — пропущено')
      } else {
        try {
          await createCloudContactUser(form.value.ccService, {
            loginId: nickname,
            password: form.value.password,
            email,
            firstName: form.value.firstName.trim(),
            lastName: form.value.lastName.trim(),
            team: form.value.ccTeam,
            extension: form.value.ccNumber,
            roles: form.value.ccRoles,
          })
        } catch (ccError) {
          ElMessage.warning(
            `CloudContact: создание не выполнено — ${
              ccError instanceof Error ? ccError.message : 'ошибка'
            }`,
          )
        }
      }
    }

    // Bitrix24: приглашение одним запросом. Гость — inviteUsersToCollab
    // по email в коллабы выбранных чатов; сотрудник — user.add + чаты.
    // Ошибка внешнего сервиса не рушит создание УЗ.
    if (isB24.value) {
      const isGuest = form.value.b24role === 'extranet'

      try {
        const res = await inviteb24({
          email,
          extranet: isGuest ? 'Y' : 'N',
          chats: b24ChatsSelected.value.map((c) => ({
            id: c.id,
            parentChatId: c.parentChatId,
          })),
          // Гостю нужны только email и коллабы; ФИО/должность — сотруднику.
          ...(isGuest
            ? {}
            : {
                firstName: form.value.firstName.trim() || nickname,
                lastName: form.value.lastName.trim(),
                middleName: form.value.middleName.trim(),
                position: form.value.position.trim(),
              }),
        })

        if (isGuest) {
          const failed = res?.collabs?.failed || []
          if (failed.length) {
            const details = failed
              .map((f) => `${f.name || f.collabId}: ${f.message || 'ошибка'}`)
              .join('; ')
            ElMessage.warning({
              message: `Bitrix24: гость не приглашён в коллабы — ${details}`,
              duration: 10000,
            })
          }
        } else {
          const failed = res?.chats?.failed || []
          if (failed.length) {
            const names = failed
              .map(
                (f) =>
                  b24ChatsSelected.value.find((c) => c.id === f.chatId)?.name ||
                  f.chatId,
              )
              .join(', ')
            ElMessage.warning(
              `Bitrix24: пользователь создан, но не добавлен в чаты: ${names}`,
            )
          }
        }
      } catch (b24Error) {
        ElMessage.warning(
          `Bitrix24: приглашение не выполнено — ${
            b24Error instanceof Error ? b24Error.message : 'ошибка'
          }`,
        )
      }
    }

    try {
      // CloudContact: колонка зависит от выбранного инстанса (osn/msp/back),
      // а в members храним loginId (= nickname), а не email.
      const ccColumnByService = {
        osn: 'cloudcontact',
        msp: 'cloudcontact_msp',
        back: 'cloudcontact_back',
      }
      const ccMemberColumn = ccColumnByService[form.value.ccService] || 'cloudcontact'

      await saveMember({
        fio,
        username: nickname,
        email,
        password: form.value.password,
        phone: form.value.phone.trim(),
        position: form.value.position.trim(),
        yandex: isYandex.value ? email : '',
        reg: isYandex.value ? '' : email,
        vpn: isVpn.value ? email : '',
        b24usr: isB24.value ? email : '',
        [ccMemberColumn]: isCloud.value ? nickname : '',
        vpngroups: vpnGroupNames,
      })
    } catch (saveError) {
      ElMessage.warning(
        `Пользователь создан, но не сохранён в реестр: ${
          saveError instanceof Error ? saveError.message : 'ошибка'
        }`,
      )
    }

    ElMessage.success(`Пользователь «${email}» создан`)

    visible.value = false
    emit('created', { domain: form.value.domain, user: result?.user })
  } catch (error) {
    ElMessage.error(
      error instanceof Error
        ? error.message
        : 'Не удалось создать пользователя'
    )
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.form-hint {
  display: block;
  margin-top: 4px;
  font-size: 12px;
  color: var(--el-text-color-secondary);
  line-height: 1.4;
}
</style>
