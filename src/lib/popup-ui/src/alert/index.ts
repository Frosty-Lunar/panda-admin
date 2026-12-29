export type {
  AlertProps,
  BeforeCloseScope,
  IconType,
  PromptProps,
} from './alert';
export { useAlertContext } from './alert';
export { default as Alert } from './alert.vue';
export {
  pandaAlert as alert,
  clearAllAlerts,
  pandaConfirm as confirm,
  pandaPrompt as prompt,
} from './AlertBuilder';
