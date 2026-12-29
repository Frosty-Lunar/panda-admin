import type { BasicUserInfo } from '@panda/types';

export interface ProfileTab {
  description?: string;
  icon?: string;
  label: string;
  value: string;
}

export type ProfileUserInfo = BasicUserInfo & {
  contactAddress?: string;
  introduction?: string;
  mobile?: string;
};

export interface Props {
  title?: string;
  userInfo: null | ProfileUserInfo;
  tabs?: ProfileTab[];
}

export interface FormSchemaItem {
  description: string;
  fieldName: string;
  label: string;
  value: boolean;
}

export interface ProfileSettingChange {
  fieldName: string;
  value: boolean;
}

export interface SettingProps {
  formSchema: FormSchemaItem[];
}
