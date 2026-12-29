import type { InjectionKey, Ref } from "vue"

export const FORM_ITEM_INJECTION_KEY
  = Symbol("FORM_ITEM_INJECTION_KEY") as InjectionKey<string>

export interface FormFieldContext {
  dirty: Ref<boolean>
  error: Ref<string | undefined>
  name: Ref<string>
  touched: Ref<boolean>
  valid: Ref<boolean>
}

export const FORM_FIELD_INJECTION_KEY
  = Symbol("FORM_FIELD_INJECTION_KEY") as InjectionKey<FormFieldContext>
