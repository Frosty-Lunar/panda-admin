import type { PlatformUserCreateParams, PlatformUserProfileParams, PlatformUserRow } from '../api'
import { USER_GENDER } from '@panova/framework/enums'
import { z } from 'zod'

/** 平台用户创建和编辑共用的表单字段结构 */
export const platformUserFormSchema = z.object({
  account: z.string(),
  realName: z.string(),
  email: z.string(),
  phone: z.string(),
  gender: z.enum(USER_GENDER),
  roleIds: z.array(z.string()),
})

/** 平台用户表单值 */
export type PlatformUserFormValues = z.infer<typeof platformUserFormSchema>

/** 新建用户的初始表单值 */
const defaultPlatformUserForm: PlatformUserFormValues = {
  account: '',
  realName: '',
  email: '',
  phone: '',
  gender: USER_GENDER.UNKNOWN,
  roleIds: [],
}

/**
 * 创建平台用户表单默认值
 *
 * @returns 空白的平台用户表单值，roleIds 每次都是新数组
 */
export function createDefaultPlatformUserForm(): PlatformUserFormValues {
  return {
    ...defaultPlatformUserForm,
    roleIds: [],
  }
}

/**
 * 编辑平台用户资料时只回显可修改的基础字段
 *
 * @param row 待编辑的用户行
 * @returns 回显用的表单值，角色由专用流程维护、这里恒为空
 */
export function pickPlatformUserForm(row: PlatformUserRow): PlatformUserFormValues {
  return {
    ...defaultPlatformUserForm,
    account: row.account,
    realName: row.realName ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    gender: row.gender ?? USER_GENDER.UNKNOWN,
    roleIds: [],
  }
}

/**
 * 构造创建参数；密码值由调用方生成后明文提交，由后端加密存储
 *
 * @param value 新建表单当前值
 * @param password 初始密码明文
 * @returns 平台用户创建接口的请求参数
 */
export function buildPlatformUserCreateParams(
  value: PlatformUserFormValues,
  password: string,
): PlatformUserCreateParams {
  return {
    username: value.account.trim(),
    realName: value.realName.trim(),
    email: value.email.trim(),
    mobile: value.phone.trim(),
    sex: value.gender,
    password,
    roleIds: [...value.roleIds],
  }
}

/**
 * 构造资料更新参数，账号与角色均由各自专用流程维护，这里不传角色
 *
 * @param row 编辑前的用户行
 * @param value 编辑表单当前值
 * @returns 用户资料更新接口的请求参数
 */
export function buildPlatformUserUpdateParams(
  row: PlatformUserRow,
  value: PlatformUserFormValues,
): PlatformUserProfileParams {
  return {
    username: row.account,
    remark: row.remark,
    realName: value.realName.trim(),
    email: value.email.trim(),
    mobile: value.phone.trim(),
    sex: value.gender,
  }
}
