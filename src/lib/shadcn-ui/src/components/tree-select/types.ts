export type PandaTreeSelectValue = number | string;

/**
 * 树选择节点。
 *
 * `label/value/children/disabled` 是通用字段，其余字段原样透传（如菜单的 `type`），
 * 便于调用方按需在 `@select` 里读取。
 */
export interface PandaTreeSelectNode {
  label: string;
  value: PandaTreeSelectValue;
  children?: PandaTreeSelectNode[];
  disabled?: boolean;
  [key: string]: any;
}

export interface PandaTreeSelectFieldNames {
  label?: string;
  value?: string;
  children?: string;
  disabled?: string;
}

/** 归一化后的内部节点，渲染与比较都用它，避免业务字段差异 */
export interface InternalTreeNode {
  key: string;
  label: string;
  value: PandaTreeSelectValue;
  disabled: boolean;
  children: InternalTreeNode[];
  raw: any;
}
