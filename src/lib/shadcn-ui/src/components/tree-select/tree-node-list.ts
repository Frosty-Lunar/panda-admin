import type { PropType } from 'vue';

import type { InternalTreeNode } from './types';

import { computed, defineComponent, h } from 'vue';

import { ChevronRight } from '@panda-core/icons';
import { cn } from '@panda-core/shared/utils';

/**
 * 递归渲染树节点。
 *
 * 用渲染函数而非模板递归，是为了让层级不限深，同时保留 button 语义与键盘可用性。
 */
export const TreeNodeList = defineComponent({
  name: 'PandaTreeNodeList',
  props: {
    nodes: { type: Array as PropType<InternalTreeNode[]>, required: true },
    expandedKeys: {
      type: Object as PropType<Set<string>>,
      required: true,
    },
    selectedKey: { type: String, default: undefined },
  },
  emits: {
    select: (_node: InternalTreeNode) => true,
    toggle: (_node: InternalTreeNode) => true,
  },
  setup(props, { emit }) {
    const renderNode = (node: InternalTreeNode): any => {
      const expanded = props.expandedKeys.has(node.key);
      const selected = props.selectedKey === node.key;
      const hasChildren = node.children.length > 0;

      return h('div', { key: node.key, class: 'flex flex-col' }, [
        h(
          'button',
          {
            class: cn(
              'flex w-full items-center gap-1 rounded-md px-2 py-1.5 text-left text-sm outline-none',
              'hover:bg-accent hover:text-accent-foreground',
              'disabled:pointer-events-none disabled:opacity-50',
              selected && 'bg-accent text-accent-foreground',
            ),
            disabled: node.disabled,
            type: 'button',
            onClick: () => {
              if (hasChildren) {
                emit('toggle', node);
              }
              emit('select', node);
            },
          },
          [
            h(
              'span',
              {
                class:
                  'inline-flex size-4 shrink-0 items-center justify-center',
              },
              [
                hasChildren
                  ? h(ChevronRight, {
                      class: cn(
                        'size-3.5 transition-transform',
                        expanded && 'rotate-90',
                      ),
                    })
                  : null,
              ],
            ),
            h('span', { class: 'truncate' }, node.label),
          ],
        ),
        hasChildren && expanded
          ? h(
              'div',
              { class: 'ml-4 flex flex-col' },
              node.children.map((child) => renderNode(child)),
            )
          : null,
      ]);
    };

    const isEmpty = computed(() => props.nodes.length === 0);

    return () =>
      h(
        'div',
        { class: 'max-h-72 overflow-auto py-1' },
        isEmpty.value
          ? h(
              'div',
              { class: 'px-2 py-3 text-sm text-muted-foreground' },
              '暂无数据',
            )
          : props.nodes.map((node) => renderNode(node)),
      );
  },
});
