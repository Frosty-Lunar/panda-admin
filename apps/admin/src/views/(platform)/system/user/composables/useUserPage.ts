import type { DictOption } from '@panova/framework/service/api'
import type { PlatformUserRow, PlatformUserSearch } from '../api'
import type { PlatformUserFormValues } from '../shared/user-form'
import { selectionColumn } from '@panova/framework/components/data-table'
import { useTablePage } from '@panova/framework/composables/table-page'
import { useDict } from '@panova/framework/composables/useDict'
import { TABLE_KEY } from '@panova/framework/constants'
import { toastRequestError } from '@panova/framework/service/request-toast'
import { useSystemSettingStore } from '@panova/framework/stores/system-setting'
import { generatePassword } from '@panova/utils/crypto'
import { getUserDisplayName } from '@panova/utils/display'
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useUserResetPassword } from '@/views/(shared)/system/user'
import {
  changePlatformUserStatus,
  createPlatformUser,
  deletePlatformUser,
  deletePlatformUsers,
  fetchPlatformUser,
  fetchPlatformUserDicts,
  fetchPlatformUsers,
  isProtectedUser,
  resetPlatformUserPassword,
  updatePlatformUser,
} from '../api'
import {
  buildPlatformUserCreateParams,
  buildPlatformUserUpdateParams,
} from '../shared/user-form'
import { createUserRowActions } from '../table/actions'
import { createUserColumns } from '../table/columns'
import { usePlatformRoleOptions } from './usePlatformRoleOptions'
import { useUserRoleAssign } from './useUserRoleAssign'

/** 管理平台账号列表及其平台角色操作 */
export function useUserPage() {
  const { t } = useI18n()

  /** 当前生效的密码策略，随机密码长度不低于策略最小长度 */
  const settingStore = useSystemSettingStore()

  /** 平台用户页按需加载的启停与性别字典 */
  const userDicts = shallowRef<{ statuses: DictOption[], genders: DictOption[] }>({
    statuses: [],
    genders: [],
  })

  let dictAbort: AbortController | null = null

  onMounted(() => {
    const controller = new AbortController()

    dictAbort = controller
    fetchPlatformUserDicts(controller.signal)
      .then((dicts) => {
        if (!controller.signal.aborted) {
          userDicts.value = dicts
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          toastRequestError(error)
        }
      })
  })

  onBeforeUnmount(() => {
    dictAbort?.abort()
  })

  /** 启停状态字典，按 Panda 状态值转换后展示 */
  const statusDict = useDict('', computed(() => userDicts.value.statuses))

  /** 用户性别字典，来自 Panda 的 system_user_sex */
  const genderDict = useDict('', computed(() => userDicts.value.genders))

  /** 平台角色分配可选项 */
  const roleOptions = usePlatformRoleOptions()

  /** 重置密码确认与结果展示流程 */
  const resetPassword = useUserResetPassword<PlatformUserRow>({
    reset: (row, newPassword) => resetPlatformUserPassword(row.id, newPassword),
    preparePassword: plain => plain,
    confirmMessage: row => t('page.system.user.resetPasswordConfirm', {
      name: getUserDisplayName(row),
    }),
  })

  /** 平台账号表格列，含批量勾选 */
  const columns = computed(() => [
    selectionColumn<PlatformUserRow>({
      disabledReason: row => isProtectedUser(row)
        ? t('dataTable.disabledReason.builtinAdmin')
        : undefined,
    }),
    ...createUserColumns(t, statusDict),
  ])

  /** 平台账号的查询、编辑和删除流程 */
  const page = useTablePage<
    PlatformUserRow,
    PlatformUserFormValues,
    PlatformUserSearch
  >({
    table: {
      tableKey: TABLE_KEY.PLATFORM_USER,
      fetchPage: fetchPlatformUsers,
      columns,
      defaultSearchParams: () => ({}),
      enableRowSelection: row => !isProtectedUser(row.original),
      tableFilter: 'advanced',
      filteringMode: 'off',
      sortingMode: 'server',
      persistLayout: false,
    },
    form: {
      create: async (value) => {
        // 初始密码随机生成后明文提交，由后端加密；创建成功后由结果弹层显示一次明文供转交
        const plainPassword = generatePassword(settingStore.passwordRule.minLength)

        await createPlatformUser(buildPlatformUserCreateParams(value, plainPassword))

        resetPassword.reveal(plainPassword)
      },
      update: (row, value) => updatePlatformUser(row.id, buildPlatformUserUpdateParams(row, value)),
    },
    status: {
      api: (row, nextStatus) => changePlatformUserStatus(row.id, nextStatus),
      name: row => getUserDisplayName(row),
    },
    remove: {
      api: ids => ids.length === 1
        ? deletePlatformUser(ids[0])
        : deletePlatformUsers(ids),
      message: row => t('common.deleteConfirm', {
        target: t('common.entity.user'),
        name: getUserDisplayName(row),
      }),
      selectedMessage: count => t('common.batchDeleteConfirm', {
        count,
        target: t('common.entityBatch.users'),
      }),
    },
  })

  /** 当前账号的平台角色绑定操作 */
  const roleAssign = useUserRoleAssign({
    roles: roleOptions,
    onSuccess: () => page.table.refresh(),
  })

  /** 新增弹层先打开，再加载可选平台角色 */
  function handleCreate() {
    page.form.handleOpenCreateSheet()
    void roleOptions.refresh().catch(toastRequestError)
  }

  /**
   * 编辑前读取最新详情，提交时使用最新资料
   * @param row 当前操作的账号行
   */
  async function handleEdit(row: PlatformUserRow) {
    await page.form.handleOpenEditSheetAfterFetch(
      () => fetchPlatformUser(row.id),
      detail => page.form.handleOpenEditSheet(detail),
    )
  }

  /**
   * 打开平台角色分配弹层并加载用户当前角色
   * @param row 当前操作的账号行
   */
  function handleAssignRoles(row: PlatformUserRow) {
    void roleAssign.handleOpenSheet(row)
  }

  /** 表格行和右键菜单共用的操作；超级管理员的敏感操作已在操作配置里置灰，点击不会触发回调 */
  const rowActions = computed(() => createUserRowActions(t, {
    onEdit: handleEdit,
    onAssignRoles: handleAssignRoles,
    onResetPassword: resetPassword.handleOpenDialog,
    onDelete: page.remove.handleOpenDialog,
    onStatusChange: page.status.handleOpenDialog,
  }))

  return {
    table: page.table,
    form: page.form,
    remove: page.remove,
    status: page.status,
    resetPassword,
    roleAssign,
    roleOptions,
    genderDict,
    rowActions,
    handleCreate,
  }
}

export type UseUserPageReturn = ReturnType<typeof useUserPage>
