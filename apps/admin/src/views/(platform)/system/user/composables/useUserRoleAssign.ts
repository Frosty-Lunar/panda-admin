import type { TransferOption, TransferOptionValue } from '@panova/ui/components/ui-ext/transfer'
import type { PlatformUserRow, UserRole } from '../api'
import type { UsePlatformRoleOptionsReturn } from './usePlatformRoleOptions'
import { toastRequestError } from '@panova/framework/service/request-toast'
import { toast } from '@panova/ui/lib/toast'
import { useBoolean } from '@panova/utils/composables/useBoolean'
import { useRaceGuard } from '@panova/utils/composables/useRaceGuard'
import { computed, ref, shallowRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { fetchPlatformUserRoles, updatePlatformUserRoles } from '../api'

interface Options {
  roles: UsePlatformRoleOptionsReturn
  onSuccess: () => Promise<void> | void
}

/**
 * 平台用户角色全量回显与保存流程
 *
 * @param options 可选角色数据源与保存成功后的刷新回调
 * @returns 角色分配弹层状态、选项与提交流程
 */
export function useUserRoleAssign(options: Options) {
  const { t } = useI18n()

  /** 平台角色分配弹层的开关 */
  const { state: open, setTrue: showSheet, setFalse: hideSheet } = useBoolean()

  /** 切换用户时作废较早的角色查询 */
  const { loading, run, invalidate } = useRaceGuard()

  /** 角色分配保存中的状态 */
  const { state: submitting, setTrue: startSubmit, setFalse: stopSubmit } = useBoolean()

  /** 当前正在分配平台角色的用户 */
  const row = shallowRef<Nullable<PlatformUserRow>>(null)

  /** 用户当前已分配的平台角色 */
  const currentRoles = shallowRef<UserRole[]>([])

  /** 穿梭框当前选中的平台角色 ID */
  const selectedIds = ref<string[]>([])

  /** 包含可选和当前角色的穿梭框选项 */
  const roleOptions = computed<TransferOption[]>(() => {
    const roles = new Map<string, UserRole>()

    for (const role of [
      ...options.roles.roles.value,
      ...currentRoles.value,
    ]) {
      roles.set(role.id, role)
    }
    return Array.from(roles.values()).map(role => ({
      label: role.name,
      subLabel: role.code,
      value: role.id,
    }))
  })

  /**
   * 打开角色弹层时并行加载可选角色和当前平台角色
   *
   * @param target 要分配角色的用户
   */
  async function handleOpenSheet(target: PlatformUserRow) {
    row.value = target
    currentRoles.value = []
    selectedIds.value = []
    showSheet()
    await run(async (isStale) => {
      try {
        const [, userRoles] = await Promise.all([
          options.roles.refresh(),
          fetchPlatformUserRoles(target.id),
        ])

        if (isStale()) {
          return
        }

        currentRoles.value = userRoles
        selectedIds.value = userRoles.map(role => role.id)
      }
      catch (error) {
        if (!isStale()) {
          toastRequestError(error)
        }
      }
    })
  }

  /**
   * 同步穿梭框当前选中的平台角色 ID
   * @param values 穿梭框当前选中的角色 ID
   */
  function handleSelectChange(values: TransferOptionValue[]) {
    selectedIds.value = values.map(String)
  }

  /** 校验角色选择并保存当前用户的平台角色分配 */
  async function handleSubmit() {
    // 1. 确认当前用户和角色选择有效，加载或提交期间不重复保存
    const target = row.value

    if (!target || loading.value || submitting.value) {
      return
    }
    if (selectedIds.value.length === 0) {
      toast.warning(t('page.system.user.platformRoleRequired'))
      return
    }

    // 2. 用当前选择覆盖用户的平台角色，成功后关闭弹层并刷新列表
    startSubmit()
    try {
      await updatePlatformUserRoles(target.id, [...selectedIds.value])
      toast.success(t('common.saveSuccess'))
      handleCloseSheet()
      await options.onSuccess()
    }
    finally {
      stopSubmit()
    }
  }

  /** 关闭弹层并作废尚未返回的角色查询，避免关闭后旧响应回写状态 */
  function handleCloseSheet() {
    invalidate()
    hideSheet()
  }

  return {
    open,
    loading,
    submitting,
    row,
    selectedIds,
    roleOptions,
    handleOpenSheet,
    handleCloseSheet,
    handleSelectChange,
    handleSubmit,
  }
}

export type UseUserRoleAssignReturn = ReturnType<typeof useUserRoleAssign>
