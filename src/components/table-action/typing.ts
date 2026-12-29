export interface TooltipConfig {
  title?: string;
  placement?: 'bottom' | 'left' | 'right' | 'top';
  delay?: number;
}

export interface PopConfirm {
  title: string;
  okText?: string;
  cancelText?: string;
  confirm: () => void;
  cancel?: () => void;
  icon?: string;
  disabled?: boolean;
}

export interface ActionItem {
  onClick?: () => void;
  type?: 'dashed' | 'default' | 'link' | 'primary' | 'text';
  label?: string;
  danger?: boolean;
  color?: 'default' | 'error' | 'primary' | 'success' | 'warning';
  icon?: any;
  popConfirm?: PopConfirm;
  disabled?: boolean;
  divider?: boolean;
  size?: 'large' | 'middle' | 'small';
  loading?: boolean;
  auth?: string[];
  ifShow?: ((action: ActionItem) => boolean) | boolean;
  tooltip?: string | TooltipConfig;
}
