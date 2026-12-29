<script lang="ts" setup>
import type { SystemUserApi } from '#/api/system/user';
import type {
  DataTableAdvancedQuery,
  DataTableQueryField,
  RowAction,
} from '#/components/data-table';

import { computed, ref } from 'vue';

import { useAccess } from '@panda/access';
import { Page, usePandaDrawer, usePandaModal } from '@panda/common-ui';
import { isEmpty } from '@panda/utils';

import {
  CircleCheckBig,
  KeyRound,
  PowerOff,
  ShieldCheck,
  SquarePen,
  Trash2,
  UserRoundCog,
} from '@panda-core/icons';
import { Input, message, PandaSelect } from '@panda-core/shadcn-ui';
import { downloadFileFromBlob } from '@panda-core/shared/utils';

import {
  deleteUser,
  deleteUsers,
  exportUsers,
  getUserImportTemplate,
  importUsers,
  pageUsers,
  updateUserStatus,
} from '#/api/system/user';
import {
  createAdvancedQuery,
  DataTableFilterField,
  DataTableRowActions,
  DataTableView,
  normalizeAdvancedQuery,
  useCrudTable,
} from '#/components/data-table';
import { ACTION_ICON, TableAction } from '#/components/table-action';
import { confirm } from '#/composables/use-confirm';
import { $t } from '#/locales';
import {
  dictValueParser,
  ensureDictsLoaded,
  getDictLabel,
  getDictOptions,
} from '#/utils/dict';
import { SYSTEM_PERMISSION_CODES } from '#/views/system/shared/permission-codes';

import { ROLE_DICT_TYPES } from '../role/data';
import { USER_DICT_TYPES } from './data';
import AssignRoleForm from './modules/assign-role-form.vue';
import UserForm from './modules/form.vue';
import ResetPasswordForm from './modules/reset-password-form.vue';
import ViewRolesModal from './modules/view-roles-modal.vue';
import { useUserColumns } from './table-columns';

const PC = SYSTEM_PERMISSION_CODES;
const SUPER_ADMIN_USERNAME = 'SuperAdmin';
const { hasAccessByCodes, hasAllAccessByCodes } = useAccess();

interface UserFilter {
  advancedQuery: DataTableAdvancedQuery;
  mobile: string;
  realName: string;
  status: number | string;
  username: string;
}

function createDefaultFilter(): UserFilter {
  return {
    advancedQuery: createAdvancedQuery([]),
    mobile: '',
    realName: '',
    status: '',
    username: '',
  };
}

function isProtectedUser(record: SystemUserApi.User) {
  return record.username === SUPER_ADMIN_USERNAME;
}

const canEditUser = computed(() =>
  hasAllAccessByCodes([PC.user.update, PC.user.find]),
);
const canUpdateUserStatus = computed(() =>
  hasAccessByCodes([PC.user.updateStatus]),
);
const importInputRef = ref<HTMLInputElement | null>(null);
const USER_PAGE_DICT_TYPES = Object.values(USER_DICT_TYPES);
const USER_PAGE_KEY = 'system-user';
const USER_VIEW_DICT_OPTIONS = USER_PAGE_DICT_TYPES;
const queryMode = ref<'advanced' | 'basic'>('basic');

const queryFields = computed(() => [
  {
    key: 'username',
    label: $t('page.system.user.username'),
    defaultVisible: true,
  },
  {
    key: 'realName',
    label: $t('page.system.user.realName'),
    defaultVisible: true,
  },
  {
    key: 'mobile',
    label: $t('page.system.user.mobile'),
    defaultVisible: true,
  },
  {
    key: 'status',
    label: $t('page.system.user.status'),
    defaultVisible: true,
  },
]);

const statusOptions = computed(() =>
  getDictOptions(USER_DICT_TYPES.COMMON_STATUS, dictValueParser.number),
);

const advancedQueryFields = computed<DataTableQueryField[]>(() => [
  {
    key: 'username',
    label: $t('page.system.user.username'),
    type: 'text',
  },
  {
    key: 'realName',
    label: $t('page.system.user.realName'),
    type: 'text',
  },
  {
    key: 'mobile',
    label: $t('page.system.user.mobile'),
    type: 'text',
  },
  {
    key: 'email',
    label: $t('page.system.user.email'),
    type: 'text',
  },
  {
    key: 'status',
    label: $t('page.system.user.status'),
    type: 'select',
    operators: ['eq', 'ne'],
    options: statusOptions.value,
  },
  {
    key: 'createTime',
    label: $t('page.system.user.createTime'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
  {
    key: 'loginTime',
    label: $t('page.system.user.recentLogin'),
    type: 'datetime',
    operators: ['eq', 'gt', 'ge', 'lt', 'le', 'between'],
  },
]);

async function ensureUserPageDictsLoaded() {
  await ensureDictsLoaded(USER_PAGE_DICT_TYPES);
}

const [FormDrawer, formDrawerApi] = usePandaDrawer({
  connectedComponent: UserForm,
  destroyOnClose: true,
});

const [ResetPasswordModal, resetPasswordModalApi] = usePandaModal({
  connectedComponent: ResetPasswordForm,
  destroyOnClose: true,
});

const [AssignRoleDrawer, assignRoleDrawerApi] = usePandaDrawer({
  connectedComponent: AssignRoleForm,
  destroyOnClose: true,
});

const [ViewRolesDrawerComp, viewRolesDrawerApi] = usePandaDrawer({
  connectedComponent: ViewRolesModal,
  destroyOnClose: true,
});

async function handleCreate() {
  await ensureUserPageDictsLoaded();
  formDrawerApi.setData(null).open();
}

async function handleEdit(row: SystemUserApi.User) {
  await ensureUserPageDictsLoaded();
  formDrawerApi.setData(row).open();
}

async function handleDelete(row: SystemUserApi.User) {
  if (isProtectedUser(row)) {
    message.warning($t('page.system.user.protectedDeleteWarning'));
    return;
  }
  await tableState.handleDeleteOne(row);
}

function handleResetPassword(row: SystemUserApi.User) {
  resetPasswordModalApi.setData(row).open();
}

async function handleAssignRole(row: SystemUserApi.User) {
  await ensureDictsLoaded([...ROLE_DICT_TYPES]);
  assignRoleDrawerApi.setData(row).open();
}

function handleViewRoles(row: SystemUserApi.User) {
  viewRolesDrawerApi.setData(row).open();
}

async function handleExport() {
  const params = buildQueryParams(tableState.filter);
  if (!params) return;
  const blob = await exportUsers(params);
  downloadFileFromBlob({ fileName: '用户数据.xlsx', source: blob });
  message.success($t('page.system.user.exportSuccess'));
}

async function handleDownloadImportTemplate() {
  const blob = await getUserImportTemplate();
  downloadFileFromBlob({ fileName: '用户导入模板.xlsx', source: blob });
  message.success($t('page.system.user.importTemplateSuccess'));
}

function handleChooseImport() {
  importInputRef.value?.click();
}

function runSearch() {
  if (queryMode.value === 'advanced') {
    const advancedQuery = normalizeAdvancedQuery(
      tableState.filter.advancedQuery,
      advancedQueryFields.value,
    );
    if (!advancedQuery) {
      message.warning($t('common.queryConditionIncomplete'));
      return;
    }
  }
  void tableState.handleSearch();
}

function buildQueryParams(filter: UserFilter) {
  if (queryMode.value === 'basic') {
    return {
      mobile: filter.mobile || undefined,
      realName: filter.realName || undefined,
      status:
        filter.status === undefined || filter.status === ''
          ? undefined
          : Number(filter.status),
      username: filter.username || undefined,
    } satisfies SystemUserApi.ExportParams;
  }

  const advancedQuery = normalizeAdvancedQuery(
    filter.advancedQuery,
    advancedQueryFields.value,
  );
  if (!advancedQuery) {
    message.warning($t('common.queryConditionIncomplete'));
    return;
  }
  return {
    advancedQuery,
  } satisfies SystemUserApi.ExportParams;
}

async function handleImportChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;

  const updateSupport = await confirm({
    description: $t('page.system.user.importUpdateConfirm'),
  });
  await importUsers(file, updateSupport);
  message.success($t('page.system.user.importSuccess'));
  await tableState.refreshAfterChange();
}

async function handleStatusChange(
  newStatus: number,
  row: SystemUserApi.User,
): Promise<boolean> {
  const actionText = getDictLabel('common_status', newStatus);
  const confirmed = await confirm({
    title: $t('page.system.user.statusConfirmTitle', { action: actionText }),
    description: $t('page.system.user.statusConfirmContent', {
      action: actionText,
      name: row.realName || row.username || '-',
    }),
  });
  if (!confirmed) {
    return false;
  }
  await updateUserStatus(row.id as number, newStatus);
  message.success($t('page.system.user.statusSuccess', { action: actionText }));
  return true;
}

const columns = computed(() => useUserColumns());

/**
 * 行操作：与参考站一致，直接展示的用图标按钮，
 * 次要操作（角色、重置密码、登录锁定）收进「更多」，删除用气泡确认。
 */
function buildRowActions(row: SystemUserApi.User): RowAction[] {
  const enabled = row.status === 0;

  return [
    {
      hidden: !canEditUser.value,
      icon: SquarePen,
      key: 'edit',
      label: $t('page.system.user.edit'),
      onClick: () => void handleEdit(row),
    },
    {
      hidden: !canUpdateUserStatus.value || isProtectedUser(row),
      icon: enabled ? PowerOff : CircleCheckBig,
      key: 'status',
      label: enabled ? '停用' : '启用',
      onClick: () => void handleStatusChange(enabled ? 1 : 0, row),
    },
    {
      hidden: !hasAccessByCodes([PC.permission.assignUserRole, PC.role.getAll]),
      icon: ShieldCheck,
      key: 'assignRole',
      label: $t('page.system.user.assignRole'),
      onClick: () => void handleAssignRole(row),
    },
    {
      hidden: !hasAccessByCodes([PC.permission.assignUserRole]),
      icon: UserRoundCog,
      key: 'viewRoles',
      label: $t('page.system.user.viewRoles'),
      onClick: () => handleViewRoles(row),
    },
    {
      hidden: !hasAccessByCodes([PC.user.resetPassword]),
      icon: KeyRound,
      key: 'resetPassword',
      label: $t('page.system.user.resetPassword'),
      onClick: () => handleResetPassword(row),
      overflow: true,
      separator: true,
    },
    {
      hidden: !hasAccessByCodes([PC.user.delete]) || isProtectedUser(row),
      icon: Trash2,
      key: 'delete',
      label: $t('page.system.user.delete'),
      danger: true,
      onClick: () => void handleDelete(row),
      overflow: true,
      separator: true,
    },
  ];
}

const tableState = useCrudTable<
  SystemUserApi.User,
  UserFilter,
  SystemUserApi.Id
>({
  columns,
  createDefaultFilter,
  enableRowSelection: (row) => !isProtectedUser(row.original),
  fetchPage: async ({ filter, pageNo, pageSize }) => {
    const params = buildQueryParams(filter);
    if (!params) {
      return { records: [], total: 0 };
    }
    const result = await pageUsers({
      ...params,
      pageNo,
      pageSize,
    });
    return { records: result.records ?? [], total: result.total ?? 0 };
  },
  getSelectionId: (row) => row.id as SystemUserApi.Id,
  pageSize: 20,
  deleteOne: {
    confirm: () => ({
      danger: true,
      title: $t('page.system.user.deleteConfirm'),
    }),
    remove: (row) => deleteUser(row.id as SystemUserApi.Id),
    successMessage: () => $t('page.system.user.deleteSuccess'),
  },
  deleteMany: {
    confirm: () => ({
      danger: true,
      title: $t('page.system.user.batchDeleteConfirm'),
    }),
    emptyWarning: () => $t('page.system.user.selectDeleteWarning'),
    removeMany: (ids) => deleteUsers(ids),
    successMessage: () => $t('page.system.user.batchDeleteSuccess'),
  },
});

const { table } = tableState;

async function onRefresh() {
  await tableState.refreshAfterChange();
}

void ensureUserPageDictsLoaded();
</script>

<template>
  <Page auto-content-height>
    <input
      ref="importInputRef"
      accept=".xlsx"
      class="hidden"
      type="file"
      @change="handleImportChange"
    />
    <FormDrawer @success="onRefresh" />
    <ResetPasswordModal @success="onRefresh" />
    <AssignRoleDrawer @success="onRefresh" />
    <ViewRolesDrawerComp />

    <DataTableView
      v-model:advanced-query="tableState.filter.advancedQuery"
      v-model:query-mode="queryMode"
      :advanced-query-fields="advancedQueryFields"
      :aria-label="$t('page.system.user.title')"
      :basic-query-fields="queryFields"
      :dict-type-options="USER_VIEW_DICT_OPTIONS"
      empty-text="暂无用户"
      :loading="tableState.loading.value"
      :page-key="USER_PAGE_KEY"
      :table="table"
      :total="tableState.total.value"
      @refresh="onRefresh"
      @reset="tableState.handleReset"
      @search="runSearch"
    >
      <DataTableFilterField
        :label="$t('page.system.user.username')"
        query-key="username"
      >
        <Input
          v-model="tableState.filter.username"
          :placeholder="$t('page.system.user.usernamePlaceholder')"
        />
      </DataTableFilterField>
      <DataTableFilterField
        :label="$t('page.system.user.realName')"
        query-key="realName"
      >
        <Input
          v-model="tableState.filter.realName"
          :placeholder="$t('page.system.user.realNamePlaceholder')"
        />
      </DataTableFilterField>
      <DataTableFilterField
        :label="$t('page.system.user.mobile')"
        query-key="mobile"
      >
        <Input
          v-model="tableState.filter.mobile"
          :placeholder="$t('page.system.user.mobilePlaceholder')"
        />
      </DataTableFilterField>
      <DataTableFilterField
        :label="$t('page.system.user.status')"
        query-key="status"
      >
        <PandaSelect
          v-model="tableState.filter.status"
          allow-clear
          :options="statusOptions"
          :placeholder="$t('page.system.user.statusPlaceholder')"
        />
      </DataTableFilterField>

      <template #toolbar-actions>
        <TableAction
          :actions="[
            {
              label: $t('page.system.user.add'),
              type: 'primary',
              icon: ACTION_ICON.ADD,
              auth: [PC.user.add],
              onClick: handleCreate,
            },
            {
              label: $t('page.system.user.batchDelete'),
              type: 'primary',
              danger: true,
              disabled: isEmpty(tableState.checkedIds.value),
              icon: ACTION_ICON.DELETE,
              auth: [PC.user.batchDelete],
              onClick: tableState.handleDeleteMany,
            },
            {
              label: $t('page.system.user.export'),
              type: 'text',
              icon: ACTION_ICON.DOWNLOAD,
              auth: [PC.user.export],
              onClick: handleExport,
            },
            {
              label: $t('page.system.user.importTemplate'),
              type: 'text',
              icon: ACTION_ICON.DOWNLOAD,
              auth: [PC.user.importTemplate],
              onClick: handleDownloadImportTemplate,
            },
            {
              label: $t('page.system.user.importUsers'),
              type: 'text',
              icon: ACTION_ICON.UPLOAD,
              auth: [PC.user.importUsers],
              onClick: handleChooseImport,
            },
          ]"
        />
      </template>
      <template #actions="{ row }">
        <DataTableRowActions :actions="buildRowActions(row)" />
      </template>
    </DataTableView>
  </Page>
</template>
