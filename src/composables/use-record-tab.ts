import type { RouteLocationRaw } from 'vue-router';

import { useRouter } from 'vue-router';

import { useTabbarStore } from '@panda/stores';

export interface RecordTabOptions {
  /** 记录详情/编辑路由的名称（与列表页共享同一组件） */
  name: string;
  /** 其他路由参数（如嵌套路由的 params） */
  params?: Record<string, string>;
  /** 记录标识：作为标签页唯一键，同一记录只占一个页签 */
  recordId: number | string;
  /** 页签标题：记录名称或单号 */
  title: string;
  /** 其他查询参数（默认带入列表页当前筛选，便于返回） */
  query?: Record<string, any>;
}

/**
 * 记录页签（panis）：把单条记录放到独立页签中查看和编辑。
 *
 * - 每条记录以查询参数 `pageKey` 区分，同一页面可同时打开多条记录、互相对照；
 * - 页签标题取记录的名称或单号；
 * - 记录页签不出现在侧栏中，权限跟随所属的列表页面；
 * - 保存成功后调用 `closeRecordTab` 关闭自己的页签，回到打开它的列表页。
 *
 * 用法（列表页）：
 * ```ts
 * const { openRecordTab, closeRecordTab } = useRecordTab();
 * openRecordTab({ name: 'OrderDetail', recordId: row.id, title: row.orderNo });
 * ```
 * 详情页读取 `route.query.pageKey` 对应的记录，并在保存后 `closeRecordTab()`。
 */
export function useRecordTab() {
  const router = useRouter();
  const tabbarStore = useTabbarStore();

  function recordKey(options: { name: string; recordId: number | string }) {
    return `${options.name}:${options.recordId}`;
  }

  async function openRecordTab(options: RecordTabOptions) {
    const pageKey = recordKey(options);
    const location: RouteLocationRaw = {
      name: options.name,
      params: options.params,
      query: { ...options.query, pageKey },
    };
    await router.push(location);
    const tab = tabbarStore.getTabByKey(pageKey);
    if (tab) {
      await tabbarStore.setTabTitle(tab, options.title);
    }
    return pageKey;
  }

  async function closeRecordTab(options: {
    name: string;
    recordId: number | string;
  }) {
    await tabbarStore.closeTabByKey(recordKey(options), router);
  }

  /** 更新记录页签标题（记录被重命名/单号变化时） */
  async function renameRecordTab(options: RecordTabOptions) {
    const tab = tabbarStore.getTabByKey(recordKey(options));
    if (tab) {
      await tabbarStore.setTabTitle(tab, options.title);
    }
  }

  return { closeRecordTab, openRecordTab, recordKey, renameRecordTab };
}
