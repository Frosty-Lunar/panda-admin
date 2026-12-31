import type { CommonStatus, UserGender } from '@panova/framework/enums'
import type { DictOption, FilterGroup, TableSortRule } from '@panova/framework/service/api'
import type { FetchRequestContext, PageParams, PageResult, StatusSearchValue } from '@panova/framework/service/types'
import i18n from '@panova/framework/locales'
import { http } from '@panova/framework/service/request'
import { BizError } from '@panova/framework/service/request-error'
import { COMMON_STATUS } from '@panova/framework/enums'
import { toUserAdvancedQuery } from './filter-query'

export const USER_PERMISSIONS = {
  list: 'system:user:querySystemUser',
  detail: 'system:user:findSystemUser',
  create: 'system:user:addSystemUser',
  update: 'system:user:updateSystemUser',
  status: 'system:user:update-status',
  resetPassword: 'system:user:updateUserPassword',
  remove: 'system:user:deleteSystemUser',
  removeBatch: 'system:user:batchDeleteSystemUser',
  assignRole: 'system:permission:assignUserRole',
}

const USER_PATH = '/system/users'
const STATUS_DICT = 'common_status'
const SEX_DICT = 'system_user_sex'

type PandaStatus = 0 | 1

interface PandaUserResult {
  id: string | number
  username: string
  realName?: string | null
  remark?: string | null
  email?: string | null
  mobile?: string | null
  sex?: UserGender | null
  avatar?: string | null
  status: PandaStatus
  loginIp?: string | null
  loginTime?: string | null
  createTime?: string | null
}

interface PandaRoleResult {
  id: string | number
  name: string
  code: string
}

export type UserRole = Omit<PandaRoleResult, 'id'> & { id: string }

export interface PlatformUserRow {
  id: string
  account: string
  nickname?: string
  version?: number
  platformRoleFlag?: boolean
  joinedTenantCount?: number
  realName?: string
  remark?: string
  email?: string
  phone?: string
  gender?: UserGender
  avatar?: string
  status: CommonStatus
  lastLoginIp?: string
  lastLoginTime?: string
  createdAt?: string
}

export type PlatformUserSearch = Partial<Pick<PlatformUserRow, 'account' | 'realName' | 'phone'>> & {
  status?: StatusSearchValue
}

export interface PlatformUserProfileParams {
  username: string
  realName: string
  remark: string
  email: string
  mobile: string
  sex?: number
}

interface PandaDictItemResult {
  typeCode: string
  value: string
  labelZhCn: string
  labelEn?: string
  colorType?: string
  sort: number
}

export function isProtectedUser(row: PlatformUserRow) {
  return row.account === 'SuperAdmin'
}

function toStatus(value: PandaStatus): CommonStatus {
  return value === 0 ? COMMON_STATUS.ENABLED : COMMON_STATUS.DISABLED
}

function toPandaStatus(value: CommonStatus): PandaStatus {
  return value === COMMON_STATUS.ENABLED ? 0 : 1
}

function toUserRow(user: PandaUserResult): PlatformUserRow {
  return {
    id: String(user.id),
    account: user.username,
    realName: user.realName ?? undefined,
    remark: user.remark ?? undefined,
    email: user.email ?? undefined,
    phone: user.mobile ?? undefined,
    gender: user.sex ?? undefined,
    avatar: user.avatar ?? undefined,
    status: toStatus(user.status),
    lastLoginIp: user.loginIp ?? undefined,
    lastLoginTime: user.loginTime ?? undefined,
    createdAt: user.createTime ?? undefined,
  }
}

/** Panda uses a Boolean success payload for user mutations. */
async function requireSuccess(result: Promise<boolean>) {
  if (!await result)
    throw new BizError(i18n.global.t('http.operationFailed'), 0)
}

export async function fetchPlatformUsers(
  params: PlatformUserSearch & PageParams & { filter?: FilterGroup, sorting?: TableSortRule[] },
  context?: FetchRequestContext,
): Promise<PageResult<PlatformUserRow>> {
  const { pageNo, pageSize, account, realName, phone, status, filter, sorting } = params
  const { records, total: count } = await http.post<{ records: PandaUserResult[], total: number | string }>(
    USER_PATH + '/page',
    {
      pageNo,
      pageSize,
      username: account?.trim() || undefined,
      realName: realName?.trim() || undefined,
      mobile: phone?.trim() || undefined,
      status: status === '1' ? 0 : status === '0' ? 1 : undefined,
      advancedQuery: toUserAdvancedQuery(filter, sorting),
    },
    { signal: context?.signal },
  )
  const total = Number(count)

  return { pageNo, pageSize, total, totalPages: Math.ceil(total / pageSize), data: records.map(toUserRow) }
}

export async function fetchPlatformUser(id: string) {
  return toUserRow(await http.get<PandaUserResult>(USER_PATH + '/' + id))
}

export function createPlatformUser(profile: PlatformUserProfileParams, password: string) {
  return requireSuccess(http.post<boolean>(USER_PATH, { ...profile, password }))
}

export function updatePlatformUser(id: string, profile: PlatformUserProfileParams) {
  return requireSuccess(http.put<boolean>(USER_PATH + '/' + id, { ...profile, id }))
}

export function changePlatformUserStatus(id: string, status: CommonStatus) {
  return requireSuccess(http.put<boolean>(USER_PATH + '/' + id + '/status', { status: toPandaStatus(status) }))
}

export function resetPlatformUserPassword(id: string, password: string) {
  return requireSuccess(http.put<boolean>(USER_PATH + '/' + id + '/password', { password }))
}

export function deletePlatformUser(id: string) {
  return requireSuccess(http.delete<boolean>(USER_PATH + '/' + id))
}

export function deletePlatformUsers(ids: string[]) {
  return requireSuccess(http.delete<boolean>(USER_PATH + '/batch', { data: { ids } }))
}

async function fetchRoles(path: string): Promise<UserRole[]> {
  const roles = await http.get<PandaRoleResult[]>(path)
  return roles.map(role => ({ ...role, id: String(role.id) }))
}

export function fetchAssignablePlatformRoles() {
  return fetchRoles(USER_PATH + '/assignable-roles')
}

export function fetchPlatformUserRoles(id: string) {
  return fetchRoles(USER_PATH + '/' + id + '/roles')
}

export function updatePlatformUserRoles(id: string, roleIds: string[]) {
  return requireSuccess(http.put<boolean>(USER_PATH + '/' + id + '/roles', { roleIds }))
}

export async function fetchPlatformUserDicts(signal?: AbortSignal) {
  const items = await http.get<PandaDictItemResult[]>('/system/dict-item/by-type-codes', {
    params: { codes: [STATUS_DICT, SEX_DICT].join(',') },
    signal,
  })

  function toOption(item: PandaDictItemResult, value: string): DictOption {
    return {
      value,
      dictCode: item.typeCode,
      label: item.labelZhCn,
      sort: item.sort,
      extra: JSON.stringify({ 'en-US': item.labelEn, 'color': item.colorType }),
    }
  }

  return {
    statuses: items.filter(item => item.typeCode === STATUS_DICT && (item.value === '0' || item.value === '1'))
      .map(item => toOption(item, String(toStatus(item.value === '0' ? 0 : 1)))),
    genders: items.filter(item => item.typeCode === SEX_DICT)
      .map(item => toOption(item, item.value)),
  }
}
