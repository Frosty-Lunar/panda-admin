import type { BasicUserInfo } from '@panda-core/typings';

/** 用户信息 */
interface UserInfo extends BasicUserInfo {
  /** 联系地址 */
  contactAddress?: string;
  /**
   * 首页地址
   */
  homePath: string;
  /**
   * 邮箱
   */
  email?: string;
  /**
   * 手机号
   */
  mobile?: string;
  /** 个人介绍 */
  introduction?: string;
  /**
   * 权限码
   */
  permissions?: string[];
  /**
   * 备注
   */
  remark?: string;
  /**
   * 性别
   */
  sex?: number;
}

export type { UserInfo };
