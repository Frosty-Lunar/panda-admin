/**
 * 字典类型码统一注册表。
 *
 * 与后端 system_dict_type 数据一一对应,新增字典类型先在这里登记,
 * 避免字符串字面量散落在各页面(拼错码值会静默回退显示原始值)。
 * 通知类字典已在 `#/constants/notification-dict` 集中,不在此重复。
 */
export const DICT_TYPE_CODES = {
  apiLog: {
    STATUS: 'api_log_status',
  },
  common: {
    STATUS: 'common_status',
  },
  loginLog: {
    LOGIN_STATUS: 'login_status',
    LOGIN_TYPE: 'login_type',
  },
  menu: {
    BADGE_TYPE: 'system_badge_type',
    BOOLEAN: 'system_yes_no',
    /** 菜单分组：常用 / 运维 */
    GROUP: 'system_menu_group',
    MENU_TYPE: 'system_menu_type',
    STATUS: 'common_status',
    VISIBLE: 'system_visible_status',
  },
  role: {
    ROLE_TYPE: 'role_type',
    STATUS: 'common_status',
  },
  user: {
    COMMON_STATUS: 'common_status',
    SYSTEM_USER_SEX: 'system_user_sex',
  },
} as const;
