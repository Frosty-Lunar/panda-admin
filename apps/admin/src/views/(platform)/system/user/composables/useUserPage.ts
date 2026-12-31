import type { PlatformUserRow, PlatformUserSearch } from '../api'
import type { PlatformUserFormValues } from '../shared/user-form'
import { selectionColumn } from '@panova/framework/components/data-table'
import { useTablePage } from '@panova/framework/composables/table-page'
import { useDict } from '@panova/framework/composables/useDict'
import { TABLE_KEY } from '@panova/framework/constants'
import { DICT_TYPE } from '@panova/framework/enums'
import {
  fetchPlatformUserCreate,
  fetchUserById,
  fetchUserDelete,
  fetchUserResetPassword,
  fetchUserToggleStatus,
  fetchUserUpdate,
} from '@panova/framework/service/api'
import { useAuthStore } from '@panova/framework/stores/auth'
import { useSystemSettingStore } from '@panova/framework/stores/system-setting'
import { generatePassword, sha256 } from '@panova/utils/crypto'
import { getUserDisplayName } from '@panova/utils/display'
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useUserIdentities, useUserResetPassword } from '@/views/(shared)/system/user'
import { fetchPlatformUsers } from '../api'
import {
  buildPlatformUserCreateParams,
  buildPlatformUserUpdateParams,
} from '../shared/user-form'
import { createUserRowActions } from '../table/actions'
import { createUserColumns } from '../table/columns'
import { usePlatformRoleOptions } from './usePlatformRoleOptions'
import { useUserLoginLock } from './useUserLoginLock'
import { useUserRoleAssign } from './useUserRoleAssign'
import { useUserTenants } from './useUserTenants'

/** 管理平台账号列表及其平台角色操作 */
export function useUserPage() {
  const { t } = useI18n()

  /** 批量删除时识别内置 admin 账号 */
  const authStore = useAuthStore()

  /** 当前生效的密码策略，随机密码长度不低于策略最小长度 */
  const settingStore = useSystemSettingStore()

  /** 启停状态字典 */
  const statusDict = useDict(DICT_TYPE.COMMON_STATUS)

  /** 平台角色分配可选项 */
  const roleOptions = usePlatformRoleOptions()

  /** 重置密码确认与结果展示流程 */
  const resetPassword = useUserResetPassword<PlatformUserRow>({
    reset: (row, newPassword) => fetchUserResetPassword({ id: row.id, newPassword }),
    confirmMessage: row => t('page.system.user.resetPasswordConfirm', {
      name: getUserDisplayName(row),
    }),
  })

  /** 平台账号表格列，含批量勾选 */
  const columns = computed(() => [
    selectionColumn<PlatformUserRow>({
      disabledReason: row => authStore.isAdminAccount(row.account)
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
      enableRowSelection: row => !authStore.isAdminAccount(row.original.account),
      tableFilter: 'advanced',
      filteringMode: 'off',
      sortingMode: 'server',
      persistLayout: false,
    },
    form: {
      create: async (value) => {
        // 初始密码随机生成、仅传摘要，创建成功后由结果弹层显示一次明文供转交
        const plainPassword = generatePassword(settingStore.passwordRule.minLength)

        const hashedPassword = await sha256(plainPassword)

        const created = await fetchPlatformUserCreate(buildPlatformUserCreateParams(value, hashedPassword))

        resetPassword.reveal(plainPassword)
        return created
      },
      update: (row, value) => fetchUserUpdate(buildPlatformUserUpdateParams(row, value)),
    },
    status: {
      api: (row, nextStatus) => fetchUserToggleStatus(row.id, nextStatus),
      name: row => getUserDisplayName(row),
    },
    remove: {
      api: fetchUserDelete,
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

  /** 编辑抽屉打开时查询邮箱、手机号的验证状态，已验证的一项可以解除 */
  const identities = useUserIdentities(computed(() =>
    page.form.open.value && page.form.mode.value === 'edit'
      ? page.form.row.value?.id ?? null
      : null))

  /** 当前账号的平台角色绑定操作 */
  const roleAssign = useUserRoleAssign({
    roles: roleOptions,
    onSuccess: () => page.table.refresh(),
  })

  /** 用户所属租户查看流程 */
  const userTenants = useUserTenants()

  /** 登录锁定查看与解除流程 */
  const loginLock = useUserLoginLock()

  /** 新增弹层先打开，再加载可选平台角色 */
  function handleCreate() {
    page.form.handleOpenCreateSheet()
    void roleOptions.refresh()
  }

  /**
   * 编辑前读取最新详情，提交时使用当前版本号
   * @param row 当前操作的账号行
   */
  async function handleEdit(row: PlatformUserRow) {
    await page.form.handleOpenEditSheetAfterFetch(
      () => fetchUserById(row.id),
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

  /**
   * 打开用户所属租户查看弹层
   * @param row 当前操作的账号行
   */
  function handleViewTenants(row: PlatformUserRow) {
    void userTenants.handleOpenSheet(row)
  }

  /** 表格行和右键菜单共用的操作；内置 admin 的敏感操作已在操作配置里置灰，点击不会触发回调 */
  const rowActions = computed(() => createUserRowActions(t, {
    onEdit: handleEdit,
    onAssignRoles: handleAssignRoles,
    onResetPassword: resetPassword.handleOpenDialog,
    onLoginLock: loginLock.handleOpenSheet,
    onDelete: page.remove.handleOpenDialog,
    onViewTenants: handleViewTenants,
    onStatusChange: page.status.handleOpenDialog,
  }))

  return {
    table: page.table,
    form: page.form,
    identities,
    remove: page.remove,
    status: page.status,
    resetPassword,
    roleAssign,
    userTenants,
    loginLock,
    roleOptions,
    rowActions,
    handleCreate,
  }
}

export type UseUserPageReturn = ReturnType<typeof useUserPage>
