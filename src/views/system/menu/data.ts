import type { PandaFormSchema } from '#/adapter/form';
import type { SystemMenuApi } from '#/api/system/menu';

import { z } from '#/adapter/form';
import { DICT_TYPE_CODES } from '#/constants/dict-types';
import { $t } from '#/locales';
import {
  dictValueParser,
  getDictLabel,
  getDictOptions,
  getDictTagProps,
} from '#/utils/dict';

export const MENU_TYPE_DIR = 1;
export const MENU_TYPE_MENU = 2;
export const MENU_TYPE_BUTTON = 3;

const ROOT_PARENT_ID = 0;
const IFRAME_VIEW_COMPONENT = 'IFrameView';

const DICT_TYPE = DICT_TYPE_CODES.menu;

export const MENU_DICT_TYPES = Object.values(DICT_TYPE);

export type MenuTreeOption = {
  children?: MenuTreeOption[];
  disabled?: boolean;
  label: string;
  type?: number;
  value: SystemMenuApi.Id;
};

export type MenuFormValues = SystemMenuApi.MenuPayload & {
  id?: SystemMenuApi.Id;
};

export type MenuFormModalData = Partial<SystemMenuApi.SystemMenu> & {
  treeOptions: MenuTreeOption[];
};

type MenuPageOption = {
  value: string;
};

type UseMenuFormSchemaOptions = {
  getPageOptions: () => MenuPageOption[];
  getTreeOptions: () => MenuTreeOption[];
  onTypeChange?: (type?: number) => void;
};

function isRootParentId(value: unknown) {
  return value === ROOT_PARENT_ID || value === String(ROOT_PARENT_ID);
}

/** Convert menu ID to string key for comparison */
const toMenuIdKey = String;

/** Return undefined if value is empty string */
function toOptionalString(value?: string) {
  return value || undefined;
}

export function getMenuTypeOptions() {
  return getDictOptions(DICT_TYPE.MENU_TYPE, dictValueParser.number);
}

export function getMenuGroupOptions() {
  // 分组键值是字符串（common / ops），不要用数值解析
  return getDictOptions(DICT_TYPE.GROUP, String);
}

function getMenuStatusOptions() {
  return getDictOptions(DICT_TYPE.STATUS, dictValueParser.number);
}

export function getVisibleOptions() {
  return getDictOptions(DICT_TYPE.VISIBLE, dictValueParser.boolean);
}

export function getBooleanOptions() {
  return getDictOptions(DICT_TYPE.BOOLEAN, dictValueParser.boolean);
}

export function getBadgeTypeOptions() {
  return getDictOptions(DICT_TYPE.BADGE_TYPE);
}

export function getMenuDisplayName(menu: Partial<SystemMenuApi.SystemMenu>) {
  return menu.titleZhCn || menu.titleEn || menu.name || '-';
}

export function buildMenuTreeOptions(
  list: SystemMenuApi.SystemMenu[],
): MenuTreeOption[] {
  return [
    {
      label: $t('page.system.menu.parentRoot'),
      value: ROOT_PARENT_ID,
    },
    ...list.map((item) => ({
      children: buildMenuTreeOptionsFromChildren(item.children || []),
      label: getMenuDisplayName(item),
      type: item.type,
      value: item.id ?? ROOT_PARENT_ID,
    })),
  ];
}

function buildMenuTreeOptionsFromChildren(
  list: SystemMenuApi.SystemMenu[],
): MenuTreeOption[] {
  return list.map((item) => ({
    children: buildMenuTreeOptionsFromChildren(item.children || []),
    label: getMenuDisplayName(item),
    type: item.type,
    value: item.id ?? ROOT_PARENT_ID,
  }));
}

function findTreeNodeById(
  target: SystemMenuApi.Id,
  list: MenuTreeOption[],
): MenuTreeOption | undefined {
  for (const node of list) {
    if (toMenuIdKey(node.value) === toMenuIdKey(target)) {
      return node;
    }
    if (node.children?.length) {
      const matched = findTreeNodeById(target, node.children);
      if (matched) {
        return matched;
      }
    }
  }
}

function collectNodeIds(node: MenuTreeOption, ids: Set<string>) {
  ids.add(toMenuIdKey(node.value));
  node.children?.forEach((child) => collectNodeIds(child, ids));
}

function getDisallowedParentIds(
  treeOptions: MenuTreeOption[],
  currentId?: SystemMenuApi.Id,
) {
  const ids = new Set<string>();
  if (currentId === undefined || currentId === null) {
    return ids;
  }
  const currentNode = findTreeNodeById(currentId, treeOptions);
  if (!currentNode) {
    return ids;
  }
  collectNodeIds(currentNode, ids);
  return ids;
}

function normalizeMenuTreeOption(
  node: MenuTreeOption,
  disallowedParentIds: Set<string>,
): MenuTreeOption {
  return {
    ...node,
    disabled:
      !!node.disabled ||
      node.type === MENU_TYPE_BUTTON ||
      disallowedParentIds.has(toMenuIdKey(node.value)),
    children: node.children?.map((child) =>
      normalizeMenuTreeOption(child, disallowedParentIds),
    ),
  };
}

function findFirstButtonParentId(
  list: MenuTreeOption[],
  disallowedParentIds: Set<string>,
): SystemMenuApi.Id | undefined {
  for (const node of list) {
    if (
      !isRootParentId(node.value) &&
      node.type !== MENU_TYPE_BUTTON &&
      !disallowedParentIds.has(toMenuIdKey(node.value))
    ) {
      return node.value;
    }
    if (node.children?.length) {
      const child = findFirstButtonParentId(node.children, disallowedParentIds);
      if (child !== undefined) {
        return child;
      }
    }
  }
}

function getTreeOptionsForType(
  treeOptions: MenuTreeOption[],
  currentId: SystemMenuApi.Id | undefined,
  type?: number,
) {
  const disallowedParentIds = getDisallowedParentIds(treeOptions, currentId);
  const source =
    type === MENU_TYPE_BUTTON
      ? treeOptions.filter((node) => !isRootParentId(node.value))
      : treeOptions;
  return source.map((node) =>
    normalizeMenuTreeOption(node, disallowedParentIds),
  );
}

function getMenuNamePlaceholder(type?: number) {
  if (type === MENU_TYPE_BUTTON) {
    return $t('page.system.menu.nameButtonPlaceholder');
  }
  if (type === MENU_TYPE_MENU) {
    return $t('page.system.menu.nameMenuPlaceholder');
  }
  return $t('page.system.menu.nameDirPlaceholder');
}

export function useGridFormSchema(): PandaFormSchema[] {
  return [
    {
      fieldName: 'name',
      label: $t('page.system.menu.name'),
      component: 'Input',
      componentProps: {
        allowClear: true,
        placeholder: $t('page.system.menu.searchName'),
      },
    },
    {
      fieldName: 'status',
      label: $t('page.system.menu.status'),
      component: 'Select',
      componentProps: () => ({
        allowClear: true,
        options: getMenuStatusOptions(),
        placeholder: $t('page.system.menu.searchStatus'),
      }),
    },
  ];
}

export function createDefaultMenuFormValues(
  data?: Partial<SystemMenuApi.SystemMenu>,
): MenuFormValues {
  return {
    id: data?.id,
    parentId: data?.parentId ?? ROOT_PARENT_ID,
    name: '',
    titleZhCn: '',
    titleEn: '',
    permission: '',
    type: data?.type ?? MENU_TYPE_DIR,
    groupCode: data?.groupCode ?? '',
    sort: 0,
    path: '',
    icon: '',
    component: '',
    componentName: '',
    status: 0,
    visible: true,
    keepAlive: true,
    alwaysShow: true,
    redirect: '',
    activePath: '',
    hideBreadcrumb: false,
    affix: false,
    badge: '',
    badgeType: undefined,
    link: '',
    iframeSrc: '',
  };
}

export function normalizeMenuPayload(values: MenuFormValues): MenuFormValues {
  const isMenuLike = isMenuNode(values.type);
  const isButtonType = isButtonNode(values.type);
  const isFrame = !!values.link || !!values.iframeSrc;
  const component = isFrame
    ? IFRAME_VIEW_COMPONENT
    : toOptionalString(values.component);

  return {
    ...values,
    parentId: values.parentId ?? ROOT_PARENT_ID,
    groupCode: isMenuLike ? toOptionalString(values.groupCode) : undefined,
    sort: Number(values.sort ?? 0),
    permission: isButtonType ? toOptionalString(values.permission) : undefined,
    path: isMenuLike ? toOptionalString(values.path) : undefined,
    icon: isMenuLike ? toOptionalString(values.icon) : undefined,
    component: values.type === MENU_TYPE_MENU ? component : undefined,
    componentName:
      values.type === MENU_TYPE_MENU
        ? toOptionalString(values.componentName)
        : undefined,
    keepAlive: values.type === MENU_TYPE_MENU ? !!values.keepAlive : false,
    alwaysShow: isMenuLike ? !!values.alwaysShow : false,
    visible: isMenuLike ? !!values.visible : true,
    redirect: isMenuLike ? toOptionalString(values.redirect) : undefined,
    activePath: isMenuLike ? toOptionalString(values.activePath) : undefined,
    hideBreadcrumb: isMenuLike ? !!values.hideBreadcrumb : false,
    affix: values.type === MENU_TYPE_MENU ? !!values.affix : false,
    badge: isMenuLike ? toOptionalString(values.badge) : undefined,
    badgeType:
      isMenuLike && values.badge ? values.badgeType || 'normal' : undefined,
    link:
      values.type === MENU_TYPE_MENU
        ? toOptionalString(values.link)
        : undefined,
    iframeSrc:
      values.type === MENU_TYPE_MENU
        ? toOptionalString(values.iframeSrc)
        : undefined,
  };
}

export function useFormSchema(
  options: UseMenuFormSchemaOptions,
): PandaFormSchema[] {
  return [
    {
      type: 'group',
      name: 'basic',
      title: '基础信息',
      collapsible: true,
      defaultCollapsed: false,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'id',
          component: 'Input',
          dependencies: {
            triggerFields: ['id'],
            show: () => false,
          },
        },
        {
          fieldName: 'parentId',
          label: $t('page.system.menu.parent'),
          help: $t('page.system.menu.parentHelp'),
          component: 'TreeSelect',
          dependencies: {
            triggerFields: ['id', 'type'],
            componentProps(values) {
              return {
                fieldNames: {
                  children: 'children',
                  label: 'label',
                  value: 'value',
                },
                placeholder: $t('page.system.menu.parent'),
                treeData: getTreeOptionsForType(
                  options.getTreeOptions(),
                  values.id as SystemMenuApi.Id | undefined,
                  values.type as number | undefined,
                ),
                treeDefaultExpandAll: false,
                treeExpandAction: false,
              };
            },
            rules(values) {
              const treeOptions = options.getTreeOptions();
              const disallowedParentIds = getDisallowedParentIds(
                treeOptions,
                values.id as SystemMenuApi.Id | undefined,
              );

              return z
                .any()
                .refine(
                  (value) =>
                    value !== undefined && value !== null && value !== '',
                  {
                    message: $t('ui.formRules.selectRequired', [
                      $t('page.system.menu.parent'),
                    ]),
                  },
                )
                .refine(
                  (value) =>
                    values.type !== MENU_TYPE_BUTTON || !isRootParentId(value),
                  {
                    message: $t('page.system.menu.buttonParentRequired'),
                  },
                )
                .refine(
                  (value) => {
                    const parent = findTreeNodeById(
                      value as SystemMenuApi.Id,
                      treeOptions,
                    );
                    return parent?.type !== MENU_TYPE_BUTTON;
                  },
                  {
                    message: $t('page.system.menu.parentCannotBeButton'),
                  },
                )
                .refine(
                  (value) =>
                    !disallowedParentIds.has(
                      toMenuIdKey(value as SystemMenuApi.Id),
                    ),
                  {
                    message: $t('page.system.menu.parentCannotBeSelfOrChild'),
                  },
                );
            },
          },
        },
        {
          fieldName: 'type',
          label: $t('page.system.menu.type'),
          help: $t('page.system.menu.typeHelp'),
          component: 'RadioGroup',
          componentProps: {
            buttonStyle: 'solid',
            optionType: 'button',
            onChange: (value: number) => options.onTypeChange?.(value),
          },
          rules: 'selectRequired',
          dependencies: {
            triggerFields: ['type', 'id'],
            componentProps() {
              return {
                options: getMenuTypeOptions(),
              };
            },
            async trigger(values, _actions, controller) {
              options.onTypeChange?.(values.type as number | undefined);

              if (values.type === MENU_TYPE_BUTTON) {
                const disallowedParentIds = getDisallowedParentIds(
                  options.getTreeOptions(),
                  values.id as SystemMenuApi.Id | undefined,
                );
                const nextParentId = isRootParentId(values.parentId)
                  ? (findFirstButtonParentId(
                      options.getTreeOptions(),
                      disallowedParentIds,
                    ) ?? values.parentId)
                  : values.parentId;

                await Promise.all([
                  controller.setFieldValue('parentId', nextParentId),
                  controller.setFieldValue('path', ''),
                  controller.setFieldValue('component', ''),
                  controller.setFieldValue('componentName', ''),
                  controller.setFieldValue('icon', ''),
                  controller.setFieldValue('keepAlive', false),
                  controller.setFieldValue('alwaysShow', false),
                  controller.setFieldValue('redirect', ''),
                  controller.setFieldValue('activePath', ''),
                  controller.setFieldValue('hideBreadcrumb', false),
                  controller.setFieldValue('affix', false),
                  controller.setFieldValue('badge', ''),
                  controller.setFieldValue('badgeType', undefined),
                  controller.setFieldValue('link', ''),
                  controller.setFieldValue('iframeSrc', ''),
                ]);
                return;
              }

              await controller.setFieldValue('permission', '');

              if (values.type === MENU_TYPE_DIR) {
                await Promise.all([
                  controller.setFieldValue('component', ''),
                  controller.setFieldValue('componentName', ''),
                  controller.setFieldValue('keepAlive', false),
                  controller.setFieldValue('affix', false),
                  controller.setFieldValue('link', ''),
                  controller.setFieldValue('iframeSrc', ''),
                ]);
              }

              if (values.parentId === undefined || values.parentId === null) {
                await controller.setFieldValue('parentId', ROOT_PARENT_ID);
              }
            },
          },
        },
        {
          fieldName: 'groupCode',
          label: $t('page.system.menu.group'),
          help: $t('page.system.menu.groupHelp'),
          component: 'Select',
          dependencies: {
            triggerFields: ['type'],
            show: (values) => isMenuNode(values.type as number | undefined),
            componentProps() {
              return {
                allowClear: true,
                options: getMenuGroupOptions(),
                placeholder: $t('page.system.menu.groupPlaceholder'),
              };
            },
          },
        },
        {
          fieldName: 'name',
          label: $t('page.system.menu.name'),
          component: 'Input',
          rules: 'required',
          dependencies: {
            triggerFields: ['type'],
            componentProps(values) {
              return {
                placeholder: getMenuNamePlaceholder(
                  values.type as number | undefined,
                ),
              };
            },
          },
        },
        {
          fieldName: 'titleZhCn',
          label: $t('page.system.menu.titleZhCn'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.titleZhCnPlaceholder'),
          },
        },
        {
          fieldName: 'titleEn',
          label: $t('page.system.menu.titleEn'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.titleEnPlaceholder'),
          },
        },
        {
          fieldName: 'sort',
          label: $t('page.system.menu.sort'),
          component: 'InputNumber',
          rules: 'required',
          componentProps: {
            class: 'w-full',
            min: 0,
            precision: 0,
          },
        },
      ],
    },
    {
      type: 'group',
      name: 'route',
      title: '路由配置',
      collapsible: true,
      defaultCollapsed: true,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'path',
          label: $t('page.system.menu.path'),
          help: $t('page.system.menu.pathHelp'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.pathPlaceholder'),
          },
          dependencies: {
            triggerFields: ['type', 'parentId'],
            if(values) {
              return isMenuNode(values.type as number | undefined);
            },
            rules(values) {
              return z
                .string()
                .min(1, {
                  message: $t('page.system.menu.pathRequired'),
                })
                .refine(
                  (value) => {
                    if (/^https?:\/\//.test(value)) {
                      return true;
                    }
                    const isRoot = isRootParentId(values.parentId);
                    return isRoot
                      ? value.startsWith('/')
                      : !value.startsWith('/');
                  },
                  {
                    message: isRootParentId(values.parentId)
                      ? $t('page.system.menu.pathTopLevelSlash')
                      : $t('page.system.menu.pathChildNoSlash'),
                  },
                );
            },
          },
        },
        {
          fieldName: 'redirect',
          label: $t('page.system.menu.redirect'),
          help: $t('page.system.menu.redirectHelp'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.redirectPlaceholder'),
          },
          dependencies: {
            triggerFields: ['type'],
            if(values) {
              return isMenuNode(values.type as number | undefined);
            },
          },
        },
        {
          fieldName: 'icon',
          label: $t('page.system.menu.icon'),
          help: $t('page.system.menu.iconHelp'),
          component: 'IconPicker',
          componentProps: {
            placeholder: $t('page.system.menu.iconPlaceholder'),
          },
          dependencies: {
            triggerFields: ['type'],
            if(values) {
              return isMenuNode(values.type as number | undefined);
            },
          },
        },
        {
          fieldName: 'component',
          label: $t('page.system.menu.component'),
          help: $t('page.system.menu.componentHelp'),
          component: 'AutoComplete',
          dependencies: {
            triggerFields: ['type', 'link', 'iframeSrc'],
            if(values) {
              return values.type === MENU_TYPE_MENU;
            },
            componentProps(values) {
              return {
                disabled: !!values.link || !!values.iframeSrc,
                options: options.getPageOptions(),
                placeholder: $t('page.system.menu.componentPlaceholder'),
              };
            },
          },
        },
        {
          fieldName: 'componentName',
          label: $t('page.system.menu.componentName'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.componentNamePlaceholder'),
          },
          dependencies: {
            triggerFields: ['type'],
            if(values) {
              return values.type === MENU_TYPE_MENU;
            },
          },
        },
        {
          fieldName: 'activePath',
          label: $t('page.system.menu.activePath'),
          help: $t('page.system.menu.activePathHelp'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.activePathPlaceholder'),
          },
          dependencies: {
            triggerFields: ['type'],
            if(values) {
              return isMenuNode(values.type as number | undefined);
            },
          },
        },
      ],
    },
    {
      type: 'group',
      name: 'permission',
      title: '权限与徽标',
      collapsible: true,
      defaultCollapsed: true,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'permission',
          label: $t('page.system.menu.permission'),
          help: $t('page.system.menu.permissionHelp'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.permissionPlaceholder'),
          },
          dependencies: {
            triggerFields: ['type'],
            if(values) {
              return values.type === MENU_TYPE_BUTTON;
            },
            rules() {
              return z.string().min(1, {
                message: $t('page.system.menu.permissionRequired'),
              });
            },
          },
        },
        {
          fieldName: 'badge',
          label: $t('page.system.menu.badge'),
          help: $t('page.system.menu.badgeHelp'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.badgePlaceholder'),
          },
          dependencies: {
            triggerFields: ['type'],
            if(values) {
              return isMenuNode(values.type as number | undefined);
            },
          },
        },
        {
          fieldName: 'badgeType',
          label: $t('page.system.menu.badgeType'),
          help: $t('page.system.menu.badgeTypeHelp'),
          component: 'Select',
          dependencies: {
            triggerFields: ['type', 'badge'],
            if(values) {
              return (
                isMenuNode(values.type as number | undefined) && !!values.badge
              );
            },
            componentProps() {
              return {
                options: getBadgeTypeOptions(),
              };
            },
          },
        },
      ],
    },
    {
      type: 'group',
      name: 'link',
      title: '外链与内嵌',
      collapsible: true,
      defaultCollapsed: true,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'link',
          label: $t('page.system.menu.link'),
          help: $t('page.system.menu.linkHelp'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.linkPlaceholder'),
          },
          dependencies: {
            triggerFields: ['type', 'link'],
            if(values) {
              return values.type === MENU_TYPE_MENU;
            },
            async trigger(values, _actions, controller) {
              if (!values.link) {
                return;
              }
              await Promise.all([
                controller.setFieldValue('iframeSrc', ''),
                controller.setFieldValue('component', IFRAME_VIEW_COMPONENT),
              ]);
            },
          },
        },
        {
          fieldName: 'iframeSrc',
          label: $t('page.system.menu.iframeSrc'),
          help: $t('page.system.menu.iframeSrcHelp'),
          component: 'Input',
          componentProps: {
            placeholder: $t('page.system.menu.iframeSrcPlaceholder'),
          },
          dependencies: {
            triggerFields: ['type', 'iframeSrc'],
            if(values) {
              return values.type === MENU_TYPE_MENU;
            },
            async trigger(values, _actions, controller) {
              if (!values.iframeSrc) {
                return;
              }
              await Promise.all([
                controller.setFieldValue('link', ''),
                controller.setFieldValue('component', IFRAME_VIEW_COMPONENT),
              ]);
            },
          },
        },
      ],
    },
    {
      type: 'group',
      name: 'display',
      title: '显示设置',
      collapsible: true,
      defaultCollapsed: true,
      wrapperClass: 'grid-cols-1 md:grid-cols-2',
      children: [
        {
          fieldName: 'status',
          label: $t('page.system.menu.status'),
          component: 'RadioGroup',
          rules: 'selectRequired',
          componentProps() {
            return {
              buttonStyle: 'solid',
              optionType: 'button',
              options: getMenuStatusOptions(),
            };
          },
        },
        {
          fieldName: 'visible',
          label: $t('page.system.menu.visible'),
          help: $t('page.system.menu.visibleHelp'),
          component: 'RadioGroup',
          componentProps: {
            buttonStyle: 'solid',
            optionType: 'button',
          },
          dependencies: {
            triggerFields: ['type', 'visible'],
            if(values) {
              return isMenuNode(values.type as number | undefined);
            },
            componentProps() {
              return {
                options: getVisibleOptions(),
              };
            },
          },
        },
        {
          fieldName: 'keepAlive',
          label: $t('page.system.menu.keepAlive'),
          help: $t('page.system.menu.keepAliveHelp'),
          component: 'RadioGroup',
          componentProps: {
            buttonStyle: 'solid',
            optionType: 'button',
          },
          dependencies: {
            triggerFields: ['type', 'keepAlive'],
            if(values) {
              return values.type === MENU_TYPE_MENU;
            },
            componentProps() {
              return {
                options: getBooleanOptions(),
              };
            },
          },
        },
        {
          fieldName: 'alwaysShow',
          label: $t('page.system.menu.alwaysShow'),
          help: $t('page.system.menu.alwaysShowHelp'),
          component: 'RadioGroup',
          componentProps: {
            buttonStyle: 'solid',
            optionType: 'button',
          },
          dependencies: {
            triggerFields: ['type', 'alwaysShow'],
            if(values) {
              return isMenuNode(values.type as number | undefined);
            },
            componentProps() {
              return {
                options: getBooleanOptions(),
              };
            },
          },
        },
        {
          fieldName: 'hideBreadcrumb',
          label: $t('page.system.menu.hideBreadcrumb'),
          help: $t('page.system.menu.hideBreadcrumbHelp'),
          component: 'RadioGroup',
          componentProps: {
            buttonStyle: 'solid',
            optionType: 'button',
          },
          dependencies: {
            triggerFields: ['type', 'hideBreadcrumb'],
            if(values) {
              return isMenuNode(values.type as number | undefined);
            },
            componentProps() {
              return {
                options: getBooleanOptions(),
              };
            },
          },
        },
        {
          fieldName: 'affix',
          label: $t('page.system.menu.affix'),
          help: $t('page.system.menu.affixHelp'),
          component: 'RadioGroup',
          componentProps: {
            buttonStyle: 'solid',
            optionType: 'button',
          },
          dependencies: {
            triggerFields: ['type', 'affix'],
            if(values) {
              return values.type === MENU_TYPE_MENU;
            },
            componentProps() {
              return {
                options: getBooleanOptions(),
              };
            },
          },
        },
      ],
    },
  ];
}

export function getMenuTypeText(type?: number) {
  return type === undefined ? '-' : getDictLabel(DICT_TYPE.MENU_TYPE, type);
}

export function getMenuTypeColor(type?: number) {
  return type === undefined
    ? 'default'
    : getDictTagProps(DICT_TYPE.MENU_TYPE, type).color;
}

export function getStatusText(status?: number) {
  return status === undefined ? '-' : getDictLabel(DICT_TYPE.STATUS, status);
}

export function getStatusColor(status?: number) {
  return status === undefined
    ? 'default'
    : getDictTagProps(DICT_TYPE.STATUS, status).color;
}

export function getVisibleText(visible?: boolean) {
  return visible === undefined ? '-' : getDictLabel(DICT_TYPE.VISIBLE, visible);
}

export function getVisibleColor(visible?: boolean) {
  return visible === undefined
    ? 'default'
    : getDictTagProps(DICT_TYPE.VISIBLE, visible).color;
}

export function isMenuNode(type?: number) {
  return type === MENU_TYPE_DIR || type === MENU_TYPE_MENU;
}

export function isButtonNode(type?: number) {
  return type === MENU_TYPE_BUTTON;
}
