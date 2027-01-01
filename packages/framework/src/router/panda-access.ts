import type { AuthMenuEntry, AuthUserContextResult } from '../service/api/system/auth.types'
import { ROUTE_PATH } from '@panova/framework/constants'
import { COMMON_STATUS, MENU_TYPE, USER_GENDER, WORKSPACE_TYPE } from '@panova/framework/enums'
import i18n from '@panova/framework/locales'
import { http } from '@panova/framework/service/request'
import { getNamespace } from './namespaces'
import { buildSourcePath, toNamespacedPath } from './route-path'

interface PandaMenu {
  id: string | number
  parentId: string | number
  name: string
  titleZhCn?: string | null
  titleEn?: string | null
  groupCode?: string | null
  path?: string | null
  component?: string | null
  componentName?: string | null
  icon?: string | null
  link?: string | null
  iframeSrc?: string | null
  visible?: boolean | null
  keepAlive?: boolean | null
  sort?: number | null
  children?: PandaMenu[] | null
}

interface PandaUserInfo {
  id: string | number
  username: string
  realName?: string | null
  avatar?: string | null
  email?: string | null
  mobile?: string | null
  sex?: number | null
  roles: string[]
  homePath?: string | null
}

// Only routes with a corresponding platform or shared screen may enter the menu registry.
const supportedViews: Record<string, string> = {
  'dashboard': 'dashboard',
  'dashboard/analysis': 'dashboard',
  'dashboard/analytics': 'dashboard',
  'analytics': 'dashboard',
  'analytics/analysis': 'dashboard',
  'system/user': 'system/user',
  'system/role': 'system/role',
  'system/menu': 'system/menu',
  'system/dict': 'system/dict',
  'system/login-session': 'system/login-session',
  'system/file-service/file': 'system/file-service/file',
  'system/file-center': 'system/file-service/file',
  'system/file-service/storage': 'system/file-service/storage',
  'system/oss-config': 'system/file-service/storage',
  'system/message-center/announcement': 'system/message-center/announcement',
  'system/notification': 'system/message-center/announcement',
  'log/api': 'log/api',
  'monitor/api-log': 'log/api',
  'log/login': 'log/login',
  'monitor/login-log': 'log/login',
  'log/operation': 'log/operation',
  'monitor/operation-log': 'log/operation',
  'monitor/audit-log': 'log/operation',
}

// A backend menu cannot replace the built-in personal tools.
const reservedPaths: readonly string[] = [ROUTE_PATH.PROFILE, ROUTE_PATH.SETTING, ROUTE_PATH.MY_MESSAGE, ROUTE_PATH.MY_TASK]
const menuPathPattern = /^\/?[\w-]+(?:\/[\w-]+)*\/?$/
const directoryComponentPattern = /^(?:BasicLayout|Layout)$/i

function mapPandaMenus(items: PandaMenu[], locale: string): AuthMenuEntry[] {
  const { prefix } = getNamespace('platform')
  const usedNames = new Set<string>()
  const usedPaths = new Set<string>()

  function visit(nodes: PandaMenu[], parent = ''): AuthMenuEntry[] {
    const entries: AuthMenuEntry[] = []

    for (const node of nodes) {
      const path = node.path?.trim()

      if (!path || !menuPathPattern.test(path) || node.link?.trim() || node.iframeSrc?.trim())
        continue

      const sourcePath = buildSourcePath(path.replace(/\/$/, ''), parent)
      const fullPath = toNamespacedPath(sourcePath, prefix).slice(prefix.length)
      const pathKey = fullPath.toLowerCase()
      const id = String(node.id)
      const componentPath = node.component?.trim().replace(/^\/+|\/+$/g, '').replace(/\.vue$/, '').replace(/\/index$/, '')
      const component = componentPath && Object.hasOwn(supportedViews, componentPath) ? supportedViews[componentPath] : undefined
      const directory = !componentPath || directoryComponentPattern.test(componentPath)
      const routeName = node.componentName?.trim() || node.name?.trim() || `PandaMenu-${id}`

      if (!fullPath || (!component && !directory) || usedNames.has(routeName) || usedPaths.has(pathKey) || reservedPaths.includes(pathKey))
        continue

      // Reserve the parent before recursing so child paths and names cannot overwrite it.
      usedNames.add(routeName)
      usedPaths.add(pathKey)
      const children = directory && node.children?.length ? visit(node.children, fullPath) : undefined

      if (directory && !children?.length) {
        usedNames.delete(routeName)
        usedPaths.delete(pathKey)
        continue
      }

      const title = locale === 'zh-CN'
        ? node.titleZhCn || node.titleEn
        : node.titleEn || node.titleZhCn

      entries.push({
        id,
        parentId: String(node.parentId),
        name: title || node.name,
        type: directory ? MENU_TYPE.DIRECTORY : MENU_TYPE.MENU,
        routeName,
        routePath: fullPath,
        component,
        icon: node.icon?.replace(/^lucide:(.*)$/, (_prefix, name: string) => name.replace(/(?:^|-)(\w)/g, (_separator, letter: string) => letter.toUpperCase())),
        visible: node.visible === false ? COMMON_STATUS.DISABLED : COMMON_STATUS.ENABLED,
        keepAlive: node.keepAlive === true ? COMMON_STATUS.ENABLED : COMMON_STATUS.DISABLED,
        groupLabel: node.groupCode === 'common' ? 'nav.group.general' : 'nav.group.platform',
        domains: [WORKSPACE_TYPE.PLATFORM],
        sort: node.sort ?? undefined,
        children,
      })
    }

    return entries
  }

  return visit(items)
}

export async function fetchPandaAccess(): Promise<{ menus: AuthMenuEntry[], permissions: string[] }> {
  const [menus, permissions] = await Promise.all([
    http.get<PandaMenu[]>('/system/menu/getSystemMenuTree'),
    http.get<string[]>('/system/auth/codes'),
  ])

  return { menus: mapPandaMenus(menus, i18n.global.locale.value), permissions }
}

function getHomePath(items: AuthMenuEntry[], requested: string | null | undefined): string | undefined {
  const { prefix } = getNamespace('platform')
  const requestedPath = requested ? toNamespacedPath(requested, prefix).slice(prefix.length) : undefined
  let firstVisible: string | undefined

  function findRequested(nodes: AuthMenuEntry[], ancestorsVisible: boolean): string | undefined {
    for (const item of nodes) {
      const visible = ancestorsVisible && item.visible === COMMON_STATUS.ENABLED

      if (item.children?.length) {
        const match = findRequested(item.children, visible)

        if (match)
          return match
      }
      else if (item.routePath) {
        if (item.routePath === requestedPath)
          return item.routePath
        if (visible)
          firstVisible ??= item.routePath
      }
    }
    return undefined
  }

  const path = findRequested(items, true) ?? firstVisible

  return path ? toNamespacedPath(path, prefix) : undefined
}

export async function fetchPandaContext(): Promise<AuthUserContextResult & { homePath?: string }> {
  const [profile, access] = await Promise.all([
    http.get<PandaUserInfo>('/system/auth/info'),
    fetchPandaAccess(),
  ])
  const { sex } = profile
  const gender = sex === USER_GENDER.MALE || sex === USER_GENDER.FEMALE ? sex : USER_GENDER.UNKNOWN

  return {
    ...access,
    capabilities: { modules: [], plugins: [] },
    contextType: WORKSPACE_TYPE.PLATFORM,
    user: {
      id: String(profile.id),
      account: profile.username,
      realName: profile.realName ?? undefined,
      avatar: profile.avatar ?? undefined,
      email: profile.email ?? undefined,
      phone: profile.mobile ?? undefined,
      gender,
      version: 0,
    },
    roles: profile.roles.map(code => ({ id: code, name: code, code })),
    orgs: [],
    depts: [],
    positions: [],
    homePath: getHomePath(access.menus, profile.homePath),
  }
}
