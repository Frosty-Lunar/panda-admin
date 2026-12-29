<script lang="ts" setup>
import type { PandaSelectValue } from '@panda-core/shadcn-ui';

import type { SystemNotificationApi } from '#/api/system/notification';

import { computed, onMounted, ref } from 'vue';

import { Plus, Search, Trash2, X } from '@panda-core/icons';
import {
  Button,
  Checkbox,
  Input,
  PandaSelect,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@panda-core/shadcn-ui';
import { cn } from '@panda-core/shared/utils';

import { getNotificationTargetRoles } from '#/api/system/notification';
import { listSimpleUsers } from '#/api/system/user';

type TargetRule = SystemNotificationApi.NotificationTargetRule;

interface Option {
  label: string;
  value: number | string;
}

const props = withDefaults(
  defineProps<{
    modelValue?: TargetRule[];
    /** 表单适配层按 antd 风格用 value 绑定，两个入口都要认 */
    value?: TargetRule[];
  }>(),
  { modelValue: undefined, value: undefined },
);
const emit = defineEmits<{
  'update:modelValue': [TargetRule[]];
  'update:value': [TargetRule[]];
}>();

const rules = computed<TargetRule[]>(() => {
  if (Array.isArray(props.value)) {
    return props.value;
  }
  return props.modelValue ?? [];
});

function commit(next: TargetRule[]) {
  emit('update:value', next);
  emit('update:modelValue', next);
}

const MODE_OPTIONS: Array<{ label: string; value: PandaSelectValue }> = [
  { label: '包含', value: 'INCLUDE' },
  { label: '排除', value: 'EXCLUDE' },
];
const TYPE_OPTIONS: Array<{ label: string; value: PandaSelectValue }> = [
  { label: '全体成员', value: 'ALL' },
  { label: '角色', value: 'ROLE' },
  { label: '指定用户', value: 'USER' },
];

const roleOptions = ref<Option[]>([]);
const userOptions = ref<Option[]>([]);

onMounted(async () => {
  const [roles, users] = await Promise.all([
    getNotificationTargetRoles(),
    // 服务端默认只返回 100 人，按上限取，避免大工作区里选不到人
    listSimpleUsers({ limit: 500 }),
  ]);
  roleOptions.value = (roles ?? [])
    .filter((role) => role.id !== undefined)
    .map((role) => ({
      label: role.name ?? String(role.id),
      value: role.id as number | string,
    }));
  userOptions.value = (users ?? []).map((user) => ({
    label: user.realName || user.username || String(user.id),
    value: user.id,
  }));
});

function optionsOf(rule: TargetRule) {
  return rule.targetType === 'ROLE' ? roleOptions.value : userOptions.value;
}

function updateRule(index: number, patch: Partial<TargetRule>) {
  commit(
    rules.value.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)),
  );
}

function handleModeChange(index: number, value: PandaSelectValue | undefined) {
  updateRule(index, { mode: value as TargetRule['mode'] });
}

/** 换目标类型时必须清空已选 id：角色 id 与用户 id 不可混用 */
function handleTypeChange(index: number, value: PandaSelectValue | undefined) {
  updateRule(index, { targetType: value as TargetRule['targetType'], ids: [] });
}

function toggleId(index: number, rule: TargetRule, id: number | string) {
  const current = (rule.ids ?? []).map(String);
  const key = String(id);
  const next = current.includes(key)
    ? current.filter((item) => item !== key)
    : [...current, key];
  // 选回数字，与接口契约保持一致
  const allowed = new Set(optionsOf(rule).map((option) => String(option.value)));
  updateRule(index, {
    ids: next.filter((item) => allowed.has(item)).map(Number),
  });
}

function clearIds(index: number) {
  updateRule(index, { ids: [] });
}

function handleRemove(index: number) {
  commit(rules.value.filter((_, i) => i !== index));
}

function handleAdd() {
  commit([...rules.value, { mode: 'INCLUDE', targetType: 'ROLE', ids: [] }]);
}

/** 每条规则的多选下拉各自维护搜索词与展开状态 */
const openRuleIndex = ref<null | number>(null);
const keyword = ref('');

function filteredOptions(rule: TargetRule) {
  const kw = keyword.value.trim().toLowerCase();
  const list = optionsOf(rule);
  if (!kw) return list;
  return list.filter((option) => option.label.toLowerCase().includes(kw));
}

function selectedLabels(rule: TargetRule) {
  const selected = new Set((rule.ids ?? []).map(String));
  return optionsOf(rule).filter((option) => selected.has(String(option.value)));
}

function isSelected(rule: TargetRule, option: Option) {
  return (rule.ids ?? []).map(String).includes(String(option.value));
}
</script>

<template>
  <div class="flex flex-col gap-2">
    <div
      v-for="(rule, index) in rules"
      :key="index"
      class="flex items-center gap-2 rounded-md border border-border/60 bg-muted/30 px-3 py-2"
    >
      <span
        class="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs text-primary"
      >
        {{ index + 1 }}
      </span>
      <PandaSelect
        :model-value="rule.mode"
        :options="MODE_OPTIONS"
        class="w-24 shrink-0"
        @update:model-value="(value) => handleModeChange(index, value)"
      />
      <PandaSelect
        :model-value="rule.targetType"
        :options="TYPE_OPTIONS"
        class="w-28 shrink-0"
        @update:model-value="(value) => handleTypeChange(index, value)"
      />

      <span
        v-if="rule.targetType === 'ALL'"
        class="flex-1 text-sm text-muted-foreground"
      >
        当前工作区的全部在职成员
      </span>

      <!-- 角色 / 用户多选：下拉里带搜索与复选框，等价于 antd Select 的 mode="multiple" + showSearch -->
      <Popover
        v-else
        :open="openRuleIndex === index"
        @update:open="
          (value: boolean) => {
            openRuleIndex = value ? index : null;
            if (!value) keyword = '';
          }
        "
      >
        <PopoverTrigger as-child>
          <Button
            class="h-8 min-w-0 flex-1 justify-start gap-1 overflow-hidden font-normal"
            type="button"
            variant="outline"
          >
            <template v-if="selectedLabels(rule).length">
              <span class="flex min-w-0 flex-1 items-center gap-1 overflow-hidden">
                <span
                  v-for="option in selectedLabels(rule).slice(0, 3)"
                  :key="String(option.value)"
                  class="max-w-24 truncate rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary"
                >
                  {{ option.label }}
                </span>
                <span
                  v-if="selectedLabels(rule).length > 3"
                  class="shrink-0 text-xs text-muted-foreground"
                >
                  +{{ selectedLabels(rule).length - 3 }}
                </span>
              </span>
              <X
                class="ml-auto size-3.5 shrink-0 text-muted-foreground hover:text-foreground"
                @click.stop.prevent="clearIds(index)"
              />
            </template>
            <span v-else class="truncate text-muted-foreground">
              {{
                rule.targetType === 'ROLE' ? '选择角色' : '选择用户'
              }}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" class="w-64 p-0">
          <div class="flex items-center gap-1 border-b border-border px-2 py-1.5">
            <Search class="size-3.5 shrink-0 text-muted-foreground" />
            <Input
              v-model="keyword"
              class="h-7 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
              placeholder="搜索"
            />
          </div>
          <!-- 选项可能上百条：固定高度 + 原生滚动，避免 Popover 撑出视口 -->
          <div class="max-h-60 overflow-y-auto">
            <ul class="p-1">
              <li v-for="option in filteredOptions(rule)" :key="String(option.value)">
                <button
                  class="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                  type="button"
                  @click="toggleId(index, rule, option.value)"
                >
                  <Checkbox
                    :model-value="isSelected(rule, option)"
                    class="pointer-events-none shrink-0"
                  />
                  <span class="truncate">{{ option.label }}</span>
                </button>
              </li>
              <li
                v-if="!filteredOptions(rule).length"
                class="px-2 py-3 text-center text-xs text-muted-foreground"
              >
                没有匹配的选项
              </li>
            </ul>
          </div>
        </PopoverContent>
      </Popover>

      <Button
        v-if="rules.length > 1"
        :class="cn('size-7 shrink-0 text-muted-foreground hover:text-destructive')"
        aria-label="删除规则"
        size="icon-xs"
        title="删除规则"
        type="button"
        variant="ghost"
        @click="handleRemove(index)"
      >
        <Trash2 />
      </Button>
    </div>

    <Button
      class="w-full gap-1 border-dashed font-normal text-muted-foreground hover:text-foreground"
      size="sm"
      type="button"
      variant="outline"
      @click="handleAdd"
    >
      <Plus class="size-4" />
      添加规则
    </Button>
  </div>
</template>
