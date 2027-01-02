import type { CommonStatus, UserGender } from '@panova/framework/enums'
import type { DictOption, FilterGroup, TableSortRule } from '@panova/framework/service/api'
import type { FetchRequestContext, PageParams, PageResult, StatusSearchValue } from '@panova/framework/service/types'
import { COMMON_STATUS, USER_GENDER } from '@panova/framework/enums'
import i18n from '@panova/framework/locales'
import { http } from '@panova/framework/service/request'
import { BizError } from '@panova/framework/service/request-error'
import { toUserAdvancedQuery } from './filter-query'

/** 平台用户页使用的后端权限码 */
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

/** 平台用户接口前缀 */
const USER_PATH = '/system/users'

/** 状态字典编码 */
const STATUS_DICT = 'common_status'

/** 性别字典编码 */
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
  remark?: string
  email?: string
  mobile?: string
  sex?: number
}

export interface PlatformUserCreateParams extends PlatformUserProfileParams {
  password: string
  roleIds: string[]
}

interface PandaDictItemResult {
  typeCode: string
  value: string
  labelZhCn: string
  labelEn?: string
  colorType?: string
  sort: number
}

/**
 * 判断是否为内置超级管理员账号
 * @param row 平台用户行
 * @returns 是否为受保护账号
 */
export function isProtectedUser(row: PlatformUserRow) {
  return row.account === 'SuperAdmin'
}

/**
 * 转换后端账号状态为界面通用状态
 * @param value 后端状态值
 * @returns 界面通用状态
 */
function toStatus(value: PandaStatus): CommonStatus {
  if (value === 0) {
    return COMMON_STATUS.ENABLED
  }
  return COMMON_STATUS.DISABLED
}

/**
 * 转换界面通用状态为后端账号状态
 * @param value 界面通用状态
 * @returns 后端状态值
 */
function toPandaStatus(value: CommonStatus): PandaStatus {
  if (value === COMMON_STATUS.ENABLED) {
    return 0
  }
  return 1
}

/**
 * 转换界面状态筛选值为后端状态值
 * @param status 界面状态筛选值
 * @returns 后端状态值，未筛选时返回 undefined
 */
function toPandaSearchStatus(status?: StatusSearchValue): PandaStatus | undefined {
  if (status === '1') {
    return 0
  }
  if (status === '0') {
    return 1
  }
  return undefined
}

/**
 * 转换后端用户结果为页面行模型
 * @param user 后端用户结果
 * @returns 页面行模型
 */
function toUserRow(user: PandaUserResult): PlatformUserRow {
  return {
    id: String(user.id),
    account: user.username,
    realName: user.realName ?? undefined,
    remark: user.remark ?? undefined,
    email: user.email ?? undefined,
    phone: user.mobile ?? undefined,
    gender: user.sex ?? USER_GENDER.UNKNOWN,
    avatar: user.avatar ?? undefined,
    status: toStatus(user.status),
    lastLoginIp: user.loginIp ?? undefined,
    lastLoginTime: user.loginTime ?? undefined,
    createdAt: user.createTime ?? undefined,
  }
}

/**
 * 校验写操作返回成功
 * @param result 写操作结果
 * @returns 成功时无返回值
 */
async function requireSuccess(result: Promise<boolean>) {
  if (!await result)
    throw new BizError(i18n.global.t('http.operationFailed'), 0)
}

/**
 * 去除首尾空白，空白文本按未填写处理
 * @param value 原始文本
 * @returns 去除空白后的文本，没有有效内容时返回 undefined
 */
function toOptionalText(value?: string) {
  const text = value?.trim()

  if (!text) {
    return undefined
  }
  return text
}

/**
 * 把后端字典项转换成通用字典选项
 * @param item 后端字典项
 * @param value 选项值
 * @returns 通用字典选项
 */
function toDictOption(item: PandaDictItemResult, value: string): DictOption {
  return {
    value,
    dictCode: item.typeCode,
    label: item.labelZhCn,
    sort: item.sort,
    extra: JSON.stringify({
      'en-US': item.labelEn,
      'color': item.colorType,
    }),
  }
}

/**
 * 把状态字典项转换成界面状态下拉选项
 * @param item 状态字典项
 * @returns 状态下拉选项
 */
function toStatusOption(item: PandaDictItemResult): DictOption {
  if (item.value === '0') {
    return toDictOption(item, String(COMMON_STATUS.ENABLED))
  }
  return toDictOption(item, String(COMMON_STATUS.DISABLED))
}

/**
 * 分页查询平台用户
 * @param params 分页、基础筛选与高级筛选参数
 * @param context 请求上下文
 * @returns 平台用户分页结果
 */
export async function fetchPlatformUsers(
  params: PlatformUserSearch & PageParams & { filter?: FilterGroup, sorting?: TableSortRule[] },
  context?: FetchRequestContext,
): Promise<PageResult<PlatformUserRow>> {
  const { pageNo, pageSize, account, realName, phone, status, filter, sorting } = params

  const response = await http.post<{ records: PandaUserResult[], total: number | string }>(
    `${USER_PATH}/page`,
    {
      pageNo,
      pageSize,
      username: toOptionalText(account),
      realName: toOptionalText(realName),
      mobile: toOptionalText(phone),
      status: toPandaSearchStatus(status),
      advancedQuery: toUserAdvancedQuery(filter, sorting),
    },
    { signal: context?.signal },
  )

  const { records, total: count } = response

  const total = Number(count)

  return {
    pageNo,
    pageSize,
    total,
    totalPages: Math.ceil(total / pageSize),
    data: records.map(toUserRow),
  }
}

/**
 * 查询平台用户详情
 * @param id 平台用户 ID
 * @returns 平台用户行
 */
export async function fetchPlatformUser(id: string) {
  return toUserRow(await http.get<PandaUserResult>(`${USER_PATH}/${id}`))
}

/**
 * 创建平台用户并分配角色
 * @param params 创建参数
 * @returns 创建是否成功
 */
export function createPlatformUser(params: PlatformUserCreateParams) {
  return requireSuccess(http.post<boolean>(USER_PATH, {
    username: params.username,
    realName: toOptionalText(params.realName),
    remark: toOptionalText(params.remark),
    email: toOptionalText(params.email),
    mobile: toOptionalText(params.mobile),
    sex: params.sex,
    password: params.password,
    roleIds: params.roleIds,
  }))
}

/**
 * 更新平台用户资料
 * @param id 平台用户 ID
 * @param profile 用户资料
 * @returns 更新是否成功
 */
export function updatePlatformUser(id: string, profile: PlatformUserProfileParams) {
  return requireSuccess(http.put<boolean>(`${USER_PATH}/${id}`, {
    id,
    username: profile.username,
    realName: toOptionalText(profile.realName),
    remark: toOptionalText(profile.remark),
    email: toOptionalText(profile.email),
    mobile: toOptionalText(profile.mobile),
    sex: profile.sex,
  }))
}

/**
 * 更新平台用户状态
 * @param id 平台用户 ID
 * @param status 界面通用状态
 * @returns 更新是否成功
 */
export function changePlatformUserStatus(id: string, status: CommonStatus) {
  return requireSuccess(
    http.put<boolean>(`${USER_PATH}/${id}/status`, {
      status: toPandaStatus(status),
    }),
  )
}

/**
 * 重置平台用户密码
 * @param id 平台用户 ID
 * @param password 新密码
 * @returns 重置是否成功
 */
export function resetPlatformUserPassword(id: string, password: string) {
  return requireSuccess(http.put<boolean>(`${USER_PATH}/${id}/password`, { password }))
}

/**
 * 删除单个平台用户
 * @param id 平台用户 ID
 * @returns 删除是否成功
 */
export function deletePlatformUser(id: string) {
  return requireSuccess(http.delete<boolean>(`${USER_PATH}/${id}`))
}

/**
 * 批量删除平台用户
 * @param ids 平台用户 ID 列表
 * @returns 删除是否成功
 */
export function deletePlatformUsers(ids: string[]) {
  return requireSuccess(
    http.delete<boolean>(`${USER_PATH}/batch`, {
      data: { ids },
    }),
  )
}

/**
 * 查询角色列表
 * @param path 角色查询路径
 * @returns 角色列表
 */
async function fetchRoles(path: string): Promise<UserRole[]> {
  const roles = await http.get<PandaRoleResult[]>(path)

  return roles.map(role => ({
    ...role,
    id: String(role.id),
  }))
}

/**
 * 查询当前可分配的平台角色
 * @returns 可分配角色列表
 */
export function fetchAssignablePlatformRoles() {
  return fetchRoles(`${USER_PATH}/assignable-roles`)
}

/**
 * 查询平台用户已拥有的角色
 * @param id 平台用户 ID
 * @returns 角色列表
 */
export function fetchPlatformUserRoles(id: string) {
  return fetchRoles(`${USER_PATH}/${id}/roles`)
}

/**
 * 更新平台用户角色
 * @param id 平台用户 ID
 * @param roleIds 角色 ID 列表
 * @returns 更新是否成功
 */
export function updatePlatformUserRoles(id: string, roleIds: string[]) {
  return requireSuccess(
    http.put<boolean>(`${USER_PATH}/${id}/roles`, {
      roleIds,
    }),
  )
}

/**
 * 查询平台用户页需要的状态与性别字典
 * @param signal 请求取消信号
 * @returns 状态与性别下拉选项
 */
export async function fetchPlatformUserDicts(signal?: AbortSignal) {
  const codes = `${STATUS_DICT},${SEX_DICT}`

  const items = await http.get<PandaDictItemResult[]>(
    '/system/dict-item/by-type-codes',
    { codes },
    { signal },
  )

  const statusItems = items.filter(item => item.typeCode === STATUS_DICT && (item.value === '0' || item.value === '1'))

  const genderItems = items.filter(item => item.typeCode === SEX_DICT)

  return {
    statuses: statusItems.map(toStatusOption),
    genders: genderItems.map(item => toDictOption(item, item.value)),
  }
}
