import type { DataTableRowAction } from '@panova/framework/components/data-table'
import type { CommonStatus } from '@panova/framework/enums'
import type { I18nFn } from '@panova/framework/locales'
import type { PlatformUserRow } from '../api'
import { KeyRound, Pencil, ShieldCheck, Trash } from '@lucide/vue'
import { createStatusToggleActions } from '@panova/framework/components/data-table'
import { useAuthStore } from '@panova/framework/stores/auth'
import { isProtectedUser, USER_PERMISSIONS } from '../api'

/** 平台用户行操作的回调 */
export interface UserRowActionOptions {
  /** 打开用户编辑表单 */
  onEdit: (row: PlatformUserRow) => void | Promise<void>
  /** 打开平台角色分配抽屉 */
  onAssignRoles: (row: PlatformUserRow) => void | Promise<void>
  /** 打开重置密码确认弹窗 */
  onResetPassword: (row: PlatformUserRow) => void | Promise<void>
  /** 打开删除确认弹窗 */
  onDelete: (row: PlatformUserRow) => void | Promise<void>
  /** 打开状态切换确认，next 为目标状态 */
  onStatusChange: (row: PlatformUserRow, next: CommonStatus) => void
}

/**
 * 平台用户行操作，超级管理员账号受保护
 *
 * @param t 国际化函数
 * @param options 各动作的回调，由用户页各业务流程接管
 * @returns 行操作配置列表
 */
export function createUserRowActions(
  t: I18nFn,
  options: UserRowActionOptions,
): DataTableRowAction<PlatformUserRow>[] {
  const authStore = useAuthStore()

  return [
    {
      key: 'assign-roles',
      label: t('page.system.user.assignRole'),
      icon: ShieldCheck,
      hidden: () => !authStore.hasPerm(USER_PERMISSIONS.assignRole),
      disabled: row => isProtectedUser(row) && t('dataTable.disabledReason.builtinAdmin'),
      onClick: row => options.onAssignRoles(row),
    },
    {
      key: 'edit',
      tip: t('common.edit'),
      icon: Pencil,
      hidden: () => !authStore.hasPerm(USER_PERMISSIONS.update),
      disabled: row => isProtectedUser(row) && t('dataTable.disabledReason.builtinAdmin'),
      onClick: row => options.onEdit(row),
    },
    ...createStatusToggleActions<PlatformUserRow>({
      t,
      onChange: options.onStatusChange,
      hidden: () => !authStore.hasPerm(USER_PERMISSIONS.status),
      disabled: row => isProtectedUser(row) && t('dataTable.disabledReason.builtinAdmin'),
    }),
    {
      key: 'reset-password',
      tip: t('page.system.user.resetPassword'),
      icon: KeyRound,
      hidden: () => !authStore.hasPerm(USER_PERMISSIONS.resetPassword),
      disabled: row => isProtectedUser(row) && t('dataTable.disabledReason.builtinAdmin'),
      onClick: row => options.onResetPassword(row),
    },
    {
      key: 'delete',
      tip: t('common.delete'),
      icon: Trash,
      separator: true,
      destructive: true,
      hidden: () => !authStore.hasPerm(USER_PERMISSIONS.remove),
      disabled: row => isProtectedUser(row) && t('dataTable.disabledReason.builtinAdmin'),
      onClick: row => options.onDelete(row),
    },
  ]
}
