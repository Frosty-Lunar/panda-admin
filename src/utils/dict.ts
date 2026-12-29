import {
  dictValueParser,
  ensureAllDictsLoaded,
  ensureDictsLoaded,
  getDictLabel,
  getDictOptions,
  getDictTagProps,
  refreshDicts,
  useDict,
} from '#/composables/useDict';

export async function loadDictData() {
  await ensureAllDictsLoaded();
}

export async function refreshDictData(typeCodes?: string[]) {
  await refreshDicts(typeCodes);
}

export function clearDictCache() {
  localStorage.removeItem('PANDA:DICT_STORE');
  localStorage.removeItem('PANDA:DICT_STORE:I18N');
}

export {
  dictValueParser,
  ensureDictsLoaded,
  getDictLabel,
  getDictOptions,
  getDictTagProps,
  useDict,
};

export { type DictTagColor } from '#/composables/useDict';
