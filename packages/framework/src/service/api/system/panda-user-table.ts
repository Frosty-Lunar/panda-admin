import type { FetchRequestContext } from '@panova/framework/service/types'
import type { FilterOperator, TableFilterFieldResult, TableViewConfig, UserTableViewResult } from './table-filter.types'
import type { TableInitializeResult } from './table.types'
import { http } from '@panova/framework/service/request'

/** 平台用户页的个人视图存储路由 */
const viewPath = '/system/saved-views/platform-system-user'

interface PandaField {
  field: string
  type: 'TEXT' | 'NUMBER' | 'DATETIME'
}

interface PandaView {
  id: string
  name: string
  isDefault: boolean
  version: number
  snapshot: {
    filters: { filter: TableViewConfig['filter'], viewType: UserTableViewResult['viewType'] }
    sort: TableViewConfig['sorting']
    fieldOrder: string[]
  }
}

/** 由 Panda 开放的字段中，平台用户页支持展示的字段及顺序 */
const fieldMetadata: readonly [string, string, string, boolean][] = [
  [
    'username',
    'account',
    'fields.account',
    true,
  ],
  [
    'realName',
    'realName',
    'fields.realName',
    true,
  ],
  [
    'mobile',
    'phone',
    'fields.phone',
    false,
  ],
  [
    'email',
    'email',
    'fields.email',
    false,
  ],
  [
    'status',
    'status',
    'common.status',
    true,
  ],
  [
    'createTime',
    'createdAt',
    'common.createdAt',
    false,
  ],
  [
    'loginTime',
    'lastLoginTime',
    'page.system.user.lastLoginTime',
    false,
  ],
]

/**
 * 合并 Panda 用户字段目录和当前身份的个人视图
 * @param context 初始化请求的取消上下文
 */
export async function fetchPandaUserTable(context?: FetchRequestContext): Promise<TableInitializeResult> {
  const signal = context?.signal

  const [catalog, views] = await Promise.all([
    http.get<PandaField[]>('/system/users/filter-fields', undefined, { signal }),
    http.get<PandaView[]>(viewPath, undefined, { signal }),
  ])

  const types = new Map(catalog.map(field => [field.field, field.type]))

  const fields: TableFilterFieldResult[] = []

  for (const [name, fieldKey, i18nKey, basicBarVisible] of fieldMetadata) {
    const type = types.get(name)

    if (!type)
      continue

    const status = name === 'status'

    const allowedOperators: FilterOperator[] = status
      ? ['EQ', 'NE', 'IN', 'NOT_IN']
      : type === 'TEXT'
        ? [
            'CONTAINS',
            'EQ',
            'NE',
            'NOT_CONTAINS',
            'STARTS_WITH',
            'ENDS_WITH',
            'IS_EMPTY',
            'IS_NOT_EMPTY',
          ]
        : [
            'BETWEEN',
            'EQ',
            'NE',
            'GT',
            'GTE',
            'LT',
            'LTE',
            'NOT_BETWEEN',
            'IS_NULL',
            'IS_NOT_NULL',
          ]

    fields.push({
      fieldKey,
      label: name,
      i18nKey,
      valueKind: status ? 'OPTION' : type,
      allowedOperators,
      defaultOperator: allowedOperators[0]!,
      basicBarVisible,
      basicBarPinned: false,
      queryRequired: false,
      basicBarWidth: type === 'DATETIME'
        ? 4
        : 2,
      basicBarMaxWidth: 4,
      sortable: true,
      valueSource: status ? 'FIXED' : 'NONE',
      options: status
        ? ['1', '0']
        : undefined,
    })
  }
  return {
    layout: null,
    fieldPermissions: { editable: [], readOnly: [], hidden: [] },
    customFields: [],
    createRestricted: false,
    importRestricted: false,
    filter: {
      fields,
      views: views.flatMap(({ id, name, isDefault, version, snapshot }, sort) => {
        const saved = snapshot.filters

        if (saved?.filter?.nodeType !== 'GROUP' || !Array.isArray(saved.filter.children)
          || (saved.viewType !== 'BASIC' && saved.viewType !== 'ADVANCED') || !Array.isArray(snapshot.sort)) {
          return []
        }
        return [
          {
            id,
            name,
            version,
            sort,
            viewType: saved.viewType,
            defaultFlag: isDefault ? 1 : 0,
            compatible: true,
            viewConfig: { filter: saved.filter, sorting: snapshot.sort, visibleFieldKeys: snapshot.fieldOrder },
          },
        ]
      }),
    },
  }
}

/**
 * 创建或带版本更新个人筛选视图
 * @param name 视图名称
 * @param viewType 基础或高级模式
 * @param config 已应用的筛选和排序
 * @param current 更新时使用的视图和版本
 * @param isDefault 是否设为默认视图
 */
export async function savePandaUserView(name: string, viewType: UserTableViewResult['viewType'], config: TableViewConfig, current?: UserTableViewResult, isDefault = current?.defaultFlag === 1) {
  const body = {
    name,
    isDefault,
    snapshot: {
      filters: { filter: config.filter, viewType },
      sort: config.sorting,
      fieldOrder: config.visibleFieldKeys ?? [],
    },
    version: current?.version,
  }

  const result = current
    ? await http.put<PandaView>(`${viewPath}/${current.id}`, body)
    : await http.post<PandaView>(viewPath, body)

  return result.id
}

/**
 * 删除个人筛选视图
 * @param view 要删除的视图及其当前版本
 */
export function deletePandaUserView(view: UserTableViewResult) {
  return http.delete<boolean>(`${viewPath}/${view.id}`, {
    params: { version: view.version },
  })
}
