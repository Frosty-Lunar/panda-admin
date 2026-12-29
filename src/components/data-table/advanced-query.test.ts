import type {
  DataTableAdvancedQuery,
  DataTableQueryField,
} from './advanced-query';

import { describe, expect, it } from 'vitest';

import {
  createAdvancedQuery,
  createQueryCondition,
  normalizeAdvancedQuery,
  operatorsFor,
  queryValueOptions,
} from './advanced-query';

const fields: DataTableQueryField[] = [
  {
    key: 'username',
    label: '用户名',
    type: 'text',
  },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    operators: ['eq', 'ne'],
    options: [
      { label: '启用', value: 0 },
      { label: '停用', value: 1 },
    ],
  },
  {
    key: 'createTime',
    label: '创建时间',
    type: 'datetime',
    operators: ['ge', 'lt', 'between'],
  },
];

function query(
  groups: DataTableAdvancedQuery['groups'],
): DataTableAdvancedQuery {
  return { groups };
}

describe('advanced query contract', () => {
  it('creates a default condition from the first field and its first operator', () => {
    expect(createAdvancedQuery(fields)).toEqual({
      groups: [
        {
          match: 'all',
          conditions: [{ field: 'username', operator: 'contains', value: '' }],
        },
      ],
    });
  });

  it('uses text defaults and preserves an explicit operator allowlist', () => {
    expect(operatorsFor(fields[0])).toEqual([
      'contains',
      'eq',
      'ne',
      'startsWith',
      'endsWith',
    ]);
    expect(operatorsFor(fields[1])).toEqual(['eq', 'ne']);
    expect(operatorsFor(fields[2])).toEqual(['ge', 'lt', 'between']);
    expect(
      createQueryCondition({
        key: 'email',
        label: '邮箱',
        type: 'text',
      }),
    ).toEqual({ field: 'email', operator: 'contains', value: '' });
  });

  it('normalizes dictionary option values to strings for select conditions', () => {
    expect(queryValueOptions(fields[1])).toEqual([
      { label: '启用', value: '0' },
      { label: '停用', value: '1' },
    ]);
    expect(queryValueOptions(fields[0])).toEqual([]);
  });

  it('trims values and removes an unused range end value', () => {
    expect(
      normalizeAdvancedQuery(
        query([
          {
            match: 'any',
            conditions: [
              {
                field: 'username',
                operator: 'contains',
                value: '  alice  ',
                valueTo: 'ignored',
              },
              {
                field: 'createTime',
                operator: 'between',
                value: ' 2026-12-01 ',
                valueTo: ' 2026-12-31 ',
              },
            ],
          },
        ]),
        fields,
      ),
    ).toEqual(
      query([
        {
          match: 'any',
          conditions: [
            { field: 'username', operator: 'contains', value: 'alice' },
            {
              field: 'createTime',
              operator: 'between',
              value: '2026-12-01',
              valueTo: '2026-12-31',
            },
          ],
        },
      ]),
    );
  });

  it.each([
    [
      'an unknown field',
      query([
        {
          match: 'all',
          conditions: [{ field: 'password', operator: 'eq', value: 'secret' }],
        },
      ]),
    ],
    [
      'an unsupported operator for a text field',
      query([
        {
          match: 'all',
          conditions: [{ field: 'username', operator: 'gt', value: 'alice' }],
        },
      ]),
    ],
    [
      'an empty value',
      query([
        {
          match: 'all',
          conditions: [{ field: 'username', operator: 'eq', value: '  ' }],
        },
      ]),
    ],
    [
      'a missing range end',
      query([
        {
          match: 'all',
          conditions: [
            { field: 'createTime', operator: 'between', value: '2026-12-01' },
          ],
        },
      ]),
    ],
    ['an empty group', query([{ match: 'all', conditions: [] }])],
  ])('rejects %s', (_case, candidate) => {
    expect(normalizeAdvancedQuery(candidate, fields)).toBeUndefined();
  });

  it('enforces the four-group and eight-condition limits', () => {
    const condition = {
      field: 'username',
      operator: 'contains' as const,
      value: 'alice',
    };
    const fourGroups = Array.from({ length: 4 }, () => ({
      match: 'all' as const,
      conditions: [{ ...condition }],
    }));
    expect(normalizeAdvancedQuery(query(fourGroups), fields)).toBeDefined();
    expect(
      normalizeAdvancedQuery(
        query([...fourGroups, { match: 'any', conditions: [condition] }]),
        fields,
      ),
    ).toBeUndefined();

    const eightConditions = Array.from({ length: 8 }, () => ({ ...condition }));
    expect(
      normalizeAdvancedQuery(
        query([{ match: 'all', conditions: eightConditions }]),
        fields,
      ),
    ).toBeDefined();
    expect(
      normalizeAdvancedQuery(
        query([
          {
            match: 'all',
            conditions: [...eightConditions, condition],
          },
        ]),
        fields,
      ),
    ).toBeUndefined();
  });
});
