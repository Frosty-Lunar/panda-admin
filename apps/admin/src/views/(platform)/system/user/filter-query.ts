import type { FilterGroup, FilterOperator, FilterRule, TableSortRule } from '@panova/framework/service/api'
import { parseBusinessInstant } from '@panova/framework/lib/dayjs'
import { DEFAULT_TIME_ZONE } from '@panova/framework/lib/time-zone'

/** 表格字段键到 Panda 查询字段的映射 */
const fields: Readonly<Record<string, string>> = {
  account: 'username',
  realName: 'realName',
  phone: 'mobile',
  email: 'email',
  status: 'status',
  createdAt: 'createTime',
  lastLoginTime: 'loginTime',
}

/** 筛选编辑器和 Panda 高级查询的操作符映射 */
const operators: Record<FilterOperator, string> = {
  EQ: 'eq',
  NE: 'ne',
  CONTAINS: 'contains',
  NOT_CONTAINS: 'notContains',
  STARTS_WITH: 'startsWith',
  ENDS_WITH: 'endsWith',
  GT: 'gt',
  GTE: 'ge',
  LT: 'lt',
  LTE: 'le',
  BETWEEN: 'between',
  NOT_BETWEEN: 'notBetween',
  IN: 'in',
  NOT_IN: 'notIn',
  IS_EMPTY: 'isEmpty',
  IS_NOT_EMPTY: 'isNotEmpty',
  IS_NULL: 'isNull',
  IS_NOT_NULL: 'isNotNull',
}

interface QueryCondition {
  field: string
  operator: string
  value?: string
  valueTo?: string
  values?: (string | undefined)[]
}

/**
 * 转换标量、列表和范围规则
 * @param rule 编辑器提交的单条条件
 */
function convertRule(rule: FilterRule): QueryCondition {
  /**
   * 按字段转换 Panda 的状态和本地时间值
   * @param value 待转换的单个值
   */
  function scalar(value: unknown) {
    if (typeof value !== 'string' && typeof value !== 'number')
      return undefined

    const text = String(value)

    if (rule.fieldKey === 'status') {
      return text === '1'
        ? '0'
        : text === '0'
          ? '1'
          : text
    }
    if (rule.fieldKey === 'createdAt' || rule.fieldKey === 'lastLoginTime')
      return parseBusinessInstant(text).tz(DEFAULT_TIME_ZONE).format('YYYY-MM-DD HH:mm:ss')
    return text
  }

  const field = fields[rule.fieldKey] ?? rule.fieldKey

  const operator = operators[rule.operator]

  const value = rule.value

  if (Array.isArray(value)) {
    return {
      field,
      operator,
      values: value.map(scalar),
    }
  }
  if (value != null && typeof value === 'object' && 'start' in value && 'end' in value) {
    return {
      field,
      operator,
      value: scalar(value.start),
      valueTo: scalar(value.end),
    }
  }
  return {
    field,
    operator,
    value: scalar(value),
  }
}

interface QueryGroup {
  match: 'all' | 'any'
  conditions: QueryCondition[]
  groups: QueryGroup[]
}

/**
 * 转换逻辑分组，保留嵌套 AND/OR 关系
 * @param filter 当前筛选分组
 */
function convertGroup(filter: FilterGroup): QueryGroup {
  const query: QueryGroup = {
    match: filter.logic === 'OR'
      ? 'any'
      : 'all',
    conditions: [],
    groups: [],
  }

  for (const child of filter.children) {
    if (child.nodeType === 'GROUP')
      query.groups.push(convertGroup(child))
    else
      query.conditions.push(convertRule(child))
  }
  return query
}

/**
 * 组装分页接口的高级条件和排序；两者都为空时不提交
 * @param filter 已应用的筛选表达式
 * @param sorting 已应用的服务端排序
 */
export function toUserAdvancedQuery(filter?: FilterGroup, sorting?: TableSortRule[]) {
  const groups = filter?.children.length
    ? [
        convertGroup(filter),
      ]
    : undefined

  const orders = sorting?.length
    ? sorting.map(({ fieldKey, direction }) => ({
        field: fields[fieldKey] ?? fieldKey,
        order: direction === 'DESC'
          ? 'desc'
          : 'asc',
      }))
    : undefined

  return groups || orders
    ? { groups, sorting: orders }
    : undefined
}
