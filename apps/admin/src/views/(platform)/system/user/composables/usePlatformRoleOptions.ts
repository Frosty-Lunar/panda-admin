import type { SelectOption } from '@panova/ui/components/ui-ext/select'
import type { UserRole } from '../api'
import { useRaceGuard } from '@panova/utils/composables/useRaceGuard'
import { computed, shallowRef } from 'vue'
import { fetchAssignablePlatformRoles } from '../api'

/**
 * 平台用户表单使用的可分配角色选项
 *
 * @returns 角色原始列表、下拉选项与刷新方法
 */
export function usePlatformRoleOptions() {
  /** 平台当前可分配的角色列表 */
  const roles = shallowRef<UserRole[]>([])

  /** 只让最新角色查询写回选项 */
  const { loading, run } = useRaceGuard()

  /** 角色结果转换后的下拉选项 */
  const options = computed<SelectOption[]>(() =>
    roles.value.map(role => ({
      label: `${role.name} (${role.code})`,
      value: role.id,
      searchText: `${role.name} ${role.code}`,
    })),
  )

  /** 拉取当前可分配的启用角色 */
  async function refresh() {
    await run(async (isStale) => {
      const assignableRoles = await fetchAssignablePlatformRoles()

      if (isStale()) {
        return
      }
      roles.value = assignableRoles
    })
  }

  return { roles, options, loading, refresh }
}

export type UsePlatformRoleOptionsReturn = ReturnType<typeof usePlatformRoleOptions>
