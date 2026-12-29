<script setup lang="ts">
import type { DateLike } from '@panda-core/shadcn-ui';

import type {
  DataTableAdvancedQuery,
  DataTableAdvancedQueryGroup,
  DataTableQueryCondition,
  DataTableQueryField,
  DataTableQueryMatch,
  DataTableQueryOperator,
} from './advanced-query';

import { computed, watch } from 'vue';

import { Plus, Trash2 } from '@panda-core/icons';
import {
  Button,
  DatePicker,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  Input,
  PandaSelect,
} from '@panda-core/shadcn-ui';

import { $t } from '#/locales';

import {
  createAdvancedQuery,
  createQueryCondition,
  operatorsFor,
  QUERY_OPERATOR_LABELS,
  queryValueOptions,
} from './advanced-query';

const props = withDefaults(
  defineProps<{
    fields: DataTableQueryField[];
    maxConditions?: number;
  }>(),
  {
    maxConditions: 8,
  },
);

const query = defineModel<DataTableAdvancedQuery>({ required: true });

const matchOptions = computed(
  () =>
    [
      { label: $t('common.queryMatchAll'), value: 'all' },
      { label: $t('common.queryMatchAny'), value: 'any' },
    ] satisfies Array<{ label: string; value: DataTableQueryMatch }>,
);

function findField(key: string) {
  return props.fields.find((field) => field.key === key);
}

function fieldOptions() {
  return props.fields.map((field) => ({
    label: field.label,
    value: field.key,
  }));
}

function operatorOptions(fieldKey: string) {
  return operatorsFor(findField(fieldKey)).map((operator) => ({
    label: $t(`common.${QUERY_OPERATOR_LABELS[operator]}`),
    value: operator,
  }));
}

function updateCondition(
  condition: DataTableQueryCondition,
  patch: Partial<DataTableQueryCondition>,
) {
  Object.assign(condition, patch);
}

function setField(condition: DataTableQueryCondition, value: string) {
  const field = findField(value);
  if (!field) return;
  const operator = operatorsFor(field).includes(condition.operator)
    ? condition.operator
    : (operatorsFor(field)[0] ?? 'eq');
  updateCondition(condition, {
    field: field.key,
    operator,
    value: '',
    valueTo: '',
  });
}

function setOperator(
  condition: DataTableQueryCondition,
  value: DataTableQueryOperator,
) {
  updateCondition(condition, {
    operator: value,
    valueTo: value === 'between' ? condition.valueTo : '',
  });
}

function addCondition(group: DataTableAdvancedQueryGroup) {
  if (!group || group.conditions.length >= props.maxConditions) return;
  const field =
    props.fields.find(
      (candidate) =>
        !group.conditions.some(
          (condition) => condition.field === candidate.key,
        ),
    ) ?? props.fields[0];
  if (field) group.conditions.push(createQueryCondition(field));
}

function removeCondition(group: DataTableAdvancedQueryGroup, index: number) {
  group.conditions.splice(index, 1);
  if (group.conditions.length === 0 && props.fields[0]) {
    group.conditions.push(createQueryCondition(props.fields[0]));
  }
}

function addGroup() {
  if (query.value.groups.length >= 4) return;
  const field =
    props.fields.find(
      (candidate) =>
        !query.value.groups.some((group) =>
          group.conditions.some(
            (condition) => condition.field === candidate.key,
          ),
        ),
    ) ?? props.fields[0];
  if (field) {
    query.value.groups.push({
      match: 'any',
      conditions: [createQueryCondition(field)],
    });
  }
}

function removeGroup(index: number) {
  query.value.groups.splice(index, 1);
  if (query.value.groups.length === 0 && props.fields[0]) {
    query.value.groups.push({
      match: 'all',
      conditions: [createQueryCondition(props.fields[0])],
    });
  }
}

function conditionValue(condition: DataTableQueryCondition) {
  return condition.value ?? '';
}

function setConditionValue(
  condition: DataTableQueryCondition,
  value: DateLike,
) {
  condition.value = value === undefined || value === null ? '' : String(value);
}

function setConditionValueTo(
  condition: DataTableQueryCondition,
  value: DateLike,
) {
  condition.valueTo =
    value === undefined || value === null ? '' : String(value);
}

function ensureDefaultGroup() {
  if (query.value.groups.length > 0 || !props.fields[0]) return;
  query.value = createAdvancedQuery(props.fields);
}

watch(() => props.fields, ensureDefaultGroup, { immediate: true });
</script>

<template>
  <div class="grid min-w-0 gap-2">
    <div class="grid gap-2">
      <div
        v-for="(group, groupIndex) in query.groups"
        :key="groupIndex"
        class="grid min-w-0 gap-2 rounded-md border border-border/70 bg-muted/20 p-2"
      >
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs whitespace-nowrap text-muted-foreground">
            {{ $t('common.queryGroupLabel', { index: groupIndex + 1 }) }}
          </span>
          <FormField :name="`group-${groupIndex}-match`">
            <FormItem class="w-[8.5rem] shrink-0">
              <FormLabel class="sr-only">
                {{ $t('common.queryMatchLabel') }}
              </FormLabel>
              <FormControl>
                <PandaSelect
                  class="w-full"
                  :model-value="group.match"
                  :options="matchOptions"
                  @update:model-value="
                    group.match = String($event) as DataTableQueryMatch
                  "
                />
              </FormControl>
            </FormItem>
          </FormField>
          <span class="text-xs text-muted-foreground">
            {{
              $t('common.queryConditionCount', {
                count: group.conditions.length,
              })
            }}
          </span>
          <div class="ml-auto flex items-center gap-1">
            <Button
              :disabled="group.conditions.length >= maxConditions"
              class="h-8 gap-1.5 px-2.5 text-xs"
              size="sm"
              type="button"
              variant="ghost"
              @click="addCondition(group)"
            >
              <Plus class="size-3.5" />
              {{ $t('common.queryAddCondition') }}
            </Button>
            <Button
              v-if="query.groups.length > 1"
              :aria-label="$t('common.queryRemoveGroup')"
              class="size-8 text-muted-foreground"
              size="icon-sm"
              :title="$t('common.queryRemoveGroup')"
              type="button"
              variant="ghost"
              @click="removeGroup(groupIndex)"
            >
              <Trash2 class="size-3.5" />
            </Button>
          </div>
        </div>

        <div class="grid gap-2">
          <div
            v-for="(condition, index) in group.conditions"
            :key="index"
            class="grid min-w-0 items-end gap-2 md:grid-cols-[minmax(8rem,1fr)_minmax(7rem,0.8fr)_minmax(9rem,1.35fr)_auto]"
          >
            <FormField :name="`condition-${groupIndex}-${index}-field`">
              <FormItem>
                <FormLabel>{{ $t('common.queryField') }}</FormLabel>
                <FormControl>
                  <PandaSelect
                    :model-value="condition.field"
                    class="w-full"
                    :options="fieldOptions()"
                    :placeholder="$t('common.queryFieldPlaceholder')"
                    @update:model-value="setField(condition, String($event))"
                  />
                </FormControl>
              </FormItem>
            </FormField>

            <FormField :name="`condition-${groupIndex}-${index}-operator`">
              <FormItem>
                <FormLabel>{{ $t('common.queryOperator') }}</FormLabel>
                <FormControl>
                  <PandaSelect
                    :model-value="condition.operator"
                    class="w-full"
                    :options="operatorOptions(condition.field)"
                    :placeholder="$t('common.queryOperatorPlaceholder')"
                    @update:model-value="
                      setOperator(
                        condition,
                        String($event) as DataTableQueryOperator,
                      )
                    "
                  />
                </FormControl>
              </FormItem>
            </FormField>

            <FormField :name="`condition-${groupIndex}-${index}-value`">
              <FormItem class="min-w-0">
                <FormLabel>{{ $t('common.queryValue') }}</FormLabel>
                <FormControl>
                  <PandaSelect
                    v-if="findField(condition.field)?.type === 'select'"
                    :model-value="conditionValue(condition)"
                    allow-clear
                    class="w-full"
                    :options="queryValueOptions(findField(condition.field))"
                    :placeholder="$t('common.queryValuePlaceholder')"
                    @update:model-value="setConditionValue(condition, $event)"
                  />
                  <DatePicker
                    v-else-if="findField(condition.field)?.type === 'datetime'"
                    class="w-full"
                    :model-value="condition.value"
                    :placeholder="$t('common.queryValuePlaceholder')"
                    show-time
                    value-format="YYYY-MM-DD HH:mm:ss"
                    @update:model-value="setConditionValue(condition, $event)"
                  />
                  <Input
                    v-else
                    :model-value="condition.value"
                    :placeholder="$t('common.queryValuePlaceholder')"
                    :type="
                      findField(condition.field)?.type === 'number'
                        ? 'number'
                        : 'text'
                    "
                    @update:model-value="setConditionValue(condition, $event)"
                  />
                </FormControl>
              </FormItem>
            </FormField>

            <span
              v-if="condition.operator === 'between'"
              class="pb-2 text-xs text-muted-foreground"
            >
              {{ $t('common.queryRangeTo') }}
            </span>
            <FormField
              v-if="condition.operator === 'between'"
              :name="`condition-${groupIndex}-${index}-value-to`"
            >
              <FormItem class="min-w-0">
                <FormLabel>{{ $t('common.queryValueTo') }}</FormLabel>
                <FormControl>
                  <DatePicker
                    v-if="findField(condition.field)?.type === 'datetime'"
                    class="w-full"
                    :model-value="condition.valueTo ?? ''"
                    :placeholder="$t('common.queryValueToPlaceholder')"
                    show-time
                    value-format="YYYY-MM-DD HH:mm:ss"
                    @update:model-value="setConditionValueTo(condition, $event)"
                  />
                  <Input
                    v-else
                    :model-value="condition.valueTo ?? ''"
                    :placeholder="$t('common.queryValueToPlaceholder')"
                    :type="
                      findField(condition.field)?.type === 'number'
                        ? 'number'
                        : 'text'
                    "
                    @update:model-value="setConditionValueTo(condition, $event)"
                  />
                </FormControl>
              </FormItem>
            </FormField>

            <Button
              :aria-label="$t('common.queryRemoveCondition')"
              class="shrink-0 text-muted-foreground"
              size="icon-sm"
              :title="$t('common.queryRemoveCondition')"
              type="button"
              variant="ghost"
              @click="removeCondition(group, index)"
            >
              <Trash2 class="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>

    <Button
      class="h-9 w-fit gap-1.5 justify-self-end px-2.5 text-xs"
      :disabled="query.groups.length >= 4"
      type="button"
      variant="ghost"
      @click="addGroup"
    >
      <Plus class="size-3.5" />
      {{ $t('common.queryAddGroup') }}
    </Button>
  </div>
</template>
