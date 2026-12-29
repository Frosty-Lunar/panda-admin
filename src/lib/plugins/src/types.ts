import type { Component } from 'vue';

export interface PandaPluginsFormOptions {
  usePandaForm: (...args: any[]) => any;
}

export interface PandaPluginsModalOptions {
  usePandaModal?: () => any;
}

export interface PandaPluginsMessageOptions {
  useMessage?: () => any;
}

export interface PandaPluginsComponentsOptions {
  [key: string]: Component;
}

export interface PandaPluginsOptions {
  form?: PandaPluginsFormOptions;
  modal?: PandaPluginsModalOptions;
  message?: PandaPluginsMessageOptions;
  components?: PandaPluginsComponentsOptions;
}
