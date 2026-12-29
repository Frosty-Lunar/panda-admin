import type { PandaSelectValue } from '@panda-core/shadcn-ui';

export type DataTableQueryMatch = 'all' | 'any';

export type DataTableQueryOperator =
  | 'between'
  | 'contains'
  | 'endsWith'
  | 'eq'
  | 'ge'
  | 'gt'
  | 'le'
  | 'lt'
  | 'ne'
  | 'startsWith';

export type DataTableQueryFieldType = 'datetime' | 'number' | 'select' | 'text';

export interface DataTableQueryOption {
  label: string;
  value: PandaSelectValue;
}

export interface DataTableQueryField {
  key: string;
  label: string;
  type: DataTableQueryFieldType;
  operators?: DataTableQueryOperator[];
  options?: DataTableQueryOption[];
}

/**
 * 高级条件值统一使用字符串，避免 Reka Select 因选项值是数字而无法
 * 匹配字符串模型值。数字字典值在提交到后端前也会由查询构造器转换。
 */
export function queryValueOptions(field?: DataTableQueryField) {
  return (field?.options ?? []).map((option) => ({
    label: option.label,
    value: String(option.value),
  }));
}

export interface DataTableQueryCondition {
  field: string;
  operator: DataTableQueryOperator;
  value: string;
  valueTo?: string;
}

export interface DataTableAdvancedQueryGroup {
  match: DataTableQueryMatch;
  conditions: DataTableQueryCondition[];
}

export interface DataTableAdvancedQuery {
  groups: DataTableAdvancedQueryGroup[];
}

const TEXT_OPERATORS: DataTableQueryOperator[] = [
  'contains',
  'eq',
  'ne',
  'startsWith',
  'endsWith',
];

const ORDERED_OPERATORS: DataTableQueryOperator[] = [
  'eq',
  'ne',
  'gt',
  'ge',
  'lt',
  'le',
  'between',
];

export const QUERY_OPERATOR_LABELS: Record<DataTableQueryOperator, string> = {
  between: 'queryOperatorBetween',
  contains: 'queryOperatorContains',
  endsWith: 'queryOperatorEndsWith',
  eq: 'queryOperatorEq',
  ge: 'queryOperatorGe',
  gt: 'queryOperatorGt',
  le: 'queryOperatorLe',
  lt: 'queryOperatorLt',
  ne: 'queryOperatorNe',
  startsWith: 'queryOperatorStartsWith',
};

export function operatorsFor(field?: DataTableQueryField) {
  if (!field) return [];
  if (field.operators?.length) return field.operators;
  if (field.type === 'text') return TEXT_OPERATORS;
  return ORDERED_OPERATORS;
}

export function createQueryCondition(
  field: DataTableQueryField,
): DataTableQueryCondition {
  const operators = operatorsFor(field);
  return {
    field: field.key,
    operator: operators[0] ?? 'eq',
    value: '',
  };
}

export function createAdvancedQuery(
  fields: DataTableQueryField[],
): DataTableAdvancedQuery {
  const firstField = fields[0];
  return {
    groups: firstField
      ? [{ match: 'all', conditions: [createQueryCondition(firstField)] }]
      : [],
  };
}

export function normalizeAdvancedQuery(
  query: DataTableAdvancedQuery,
  fields: DataTableQueryField[],
) {
  const groups = query.groups.map((group) => ({
    match: group.match,
    conditions: group.conditions.map((condition) => {
      const text = (condition.value ?? '').trim();
      const textTo = (condition.valueTo ?? '').trim();
      return {
        field: condition.field,
        operator: condition.operator,
        value: text,
        ...(condition.operator === 'between' && textTo
          ? { valueTo: textTo }
          : {}),
      };
    }),
  }));
  const invalid = groups.some(
    (group) =>
      group.conditions.length === 0 ||
      group.conditions.length > 8 ||
      group.conditions.some((condition) => {
        const field = fields.find(
          (candidate) => candidate.key === condition.field,
        );
        return (
          !condition.value ||
          !field ||
          !operatorsFor(field).includes(condition.operator) ||
          (condition.operator === 'between' && !condition.valueTo)
        );
      }),
  );
  if (invalid || groups.length > 4) {
    return undefined;
  }
  return { groups } satisfies DataTableAdvancedQuery;
}
