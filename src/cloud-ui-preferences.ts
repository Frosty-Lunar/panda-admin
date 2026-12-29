import type {
  PreferenceScope,
  UiPreferenceDocument,
} from './preferences/ui-preferences-model';

import { reactive, watch } from 'vue';

import { loadLocaleMessages } from '@panda/locales';
import {
  getCustomPreferences,
  preferences,
  preferencesManager,
  updateCustomPreferences,
  updatePreferences,
} from '@panda/preferences';

import { factorySkin, isPreviewingSkin, setActiveSkin } from './active-skin';
import {
  getUiPreferencesApi,
  saveUiPreferencesApi,
} from './api/core/ui-preferences';
import {
  captureChanges,
  emptyDocument,
  expandPreferences,
  normalizeDocument,
  snapshotPreferences,
} from './preferences/ui-preferences-model';

/**
 * 偏好云同步：云端（system_config）为唯一权威，本地镜像仅作离线兜底。
 * 无乐观锁——变更 500ms 防抖后直接覆盖云端；云端加载成功时总是覆盖本地。
 */
export const preferenceSyncState = reactive({
  status: 'idle',
  accountId: '',
  dirty: false,
});
let document = emptyDocument();
let baseline = snapshotPreferences(preferences);
let epoch = 0;
let applying = false;
let loaded = false;
let timer: ReturnType<typeof setTimeout> | undefined;
let stopWatch: (() => void) | undefined;
let stopSkin: (() => void) | undefined;
let controller = new AbortController();
let inFlight: Promise<void> | undefined;
let loading: Promise<void> | undefined;

const cacheKey = () =>
  `${import.meta.env.VITE_APP_NAMESPACE ?? 'panda'}:admin:ui-v1:${preferenceSyncState.accountId}`;

const isEmptyDocument = (doc: UiPreferenceDocument) =>
  !doc.skinId &&
  Object.keys(doc.layout).length === 0 &&
  Object.keys(doc.general).length === 0;

function persist() {
  try {
    localStorage.setItem(
      cacheKey(),
      JSON.stringify({ document, dirty: preferenceSyncState.dirty }),
    );
  } catch {
    /* private browsing/quota: cloud remains authoritative */
  }
}

function restoreCache(): boolean {
  try {
    const raw = localStorage.getItem(cacheKey());
    if (!raw) return false;
    const cached = JSON.parse(raw);
    document = normalizeDocument(cached.document);
    preferenceSyncState.dirty = cached.dirty === true;
    return true;
  } catch {
    return false;
  }
}

function applyDocument() {
  applying = true;
  try {
    const defaults = snapshotPreferences(
      preferencesManager.getInitialPreferences(),
    );
    updatePreferences(expandPreferences(defaults.layout, defaults.general));
    setActiveSkin(document.skinId ?? factorySkin.id, false);
    updateCustomPreferences({ skinId: document.skinId ?? factorySkin.id });
    updatePreferences(expandPreferences(document.layout, document.general));
    baseline = snapshotPreferences(preferences);
    void loadLocaleMessages(preferences.app.locale);
  } finally {
    applying = false;
  }
}

function changed() {
  preferenceSyncState.dirty = true;
  persist();
  if (loaded) {
    preferenceSyncState.status = 'pending';
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void saveUiPreferencesNow(), 500);
  }
}

function observe() {
  stopWatch = watch(
    () => snapshotPreferences(preferences),
    (after) => {
      if (applying || isPreviewingSkin()) {
        baseline = after;
        return;
      }
      const next = captureChanges(
        document,
        baseline,
        after,
        preferences.app.isMobile,
      );
      baseline = after;
      if (JSON.stringify(next) !== JSON.stringify(document)) {
        document = next;
        changed();
      }
    },
    { deep: true, flush: 'sync' },
  );
  stopSkin = watch(
    () => getCustomPreferences<{ skinId: string }>().skinId,
    (id) => {
      if (applying || !id) return;
      document.skinId = id;
      applyDocument();
      changed();
    },
    { flush: 'sync' },
  );
}

export async function hydrateUiPreferences(userId: string) {
  if (preferenceSyncState.accountId === userId) return loading;
  clearUiPreferenceSync();
  preferenceSyncState.accountId = userId;
  restoreCache();
  applyDocument();
  observe();
  loading = loadRemote();
  return loading;
}

/** 云端为准：加载成功即覆盖本地；本地镜像仅在云端不可用时兜底。 */
async function loadRemote() {
  const ownEpoch = epoch;
  preferenceSyncState.status = 'loading';
  try {
    const remote = normalizeDocument(
      await getUiPreferencesApi(controller.signal),
    );
    if (ownEpoch !== epoch) return;
    loaded = true;
    if (preferenceSyncState.dirty && isEmptyDocument(remote)) {
      // 全新账号：把本地兜底改动推上云端
      preferenceSyncState.status = 'pending';
      persist();
      await saveUiPreferencesNow();
      return;
    }
    document = remote;
    preferenceSyncState.dirty = false;
    applyDocument();
    persist();
    preferenceSyncState.status = 'saved';
  } catch {
    if (ownEpoch !== epoch) return;
    // 云端不可用：保留本地镜像继续工作，等待重试或下次变更时同步
    loaded = true;
    preferenceSyncState.status = preferenceSyncState.dirty
      ? 'pending'
      : 'error';
  }
}

export async function retryUiPreferences() {
  if (inFlight) await inFlight;
  if (!loaded) {
    await loadRemote();
    return;
  }
  if (preferenceSyncState.dirty) {
    await saveUiPreferencesNow();
  } else if (preferenceSyncState.status === 'error') {
    await loadRemote();
  }
}

export async function saveUiPreferencesNow(): Promise<void> {
  if (timer) clearTimeout(timer);
  timer = undefined;
  if (inFlight) return inFlight;
  if (!loaded || !preferenceSyncState.accountId || !preferenceSyncState.dirty)
    return;
  const ownEpoch = epoch;
  const task = (async () => {
    while (ownEpoch === epoch && preferenceSyncState.dirty) {
      const sent = structuredClone(document);
      preferenceSyncState.dirty = false;
      preferenceSyncState.status = 'saving';
      persist();
      try {
        const saved = normalizeDocument(
          await saveUiPreferencesApi(sent, controller.signal),
        );
        if (ownEpoch !== epoch) return;
        document = saved;
        preferenceSyncState.status = preferenceSyncState.dirty
          ? 'pending'
          : 'saved';
        persist();
      } catch {
        if (ownEpoch !== epoch) return;
        // 保存失败：恢复待同步标记，下次变更或重试时再推
        preferenceSyncState.dirty = true;
        preferenceSyncState.status = 'error';
        persist();
        return;
      }
    }
  })();
  inFlight = task;
  try {
    await task;
  } finally {
    if (ownEpoch === epoch) inFlight = undefined;
  }
}

export async function resetUiPreferenceScope(scope: PreferenceScope) {
  if (!preferenceSyncState.accountId) return;
  if (scope === 'skin' || scope === 'all') document.skinId = null;
  if (scope === 'layout' || scope === 'all') document.layout = {};
  if (scope === 'general' || scope === 'all') document.general = {};
  applyDocument();
  changed();
  await saveUiPreferencesNow();
}

export function clearUiPreferenceSync() {
  epoch++;
  controller.abort();
  controller = new AbortController();
  stopWatch?.();
  stopSkin?.();
  stopWatch = undefined;
  stopSkin = undefined;
  if (timer) clearTimeout(timer);
  timer = undefined;
  inFlight = undefined;
  loading = undefined;
  loaded = false;
  document = emptyDocument();
  Object.assign(preferenceSyncState, {
    accountId: '',
    status: 'idle',
    dirty: false,
  });
  applyDocument();
}
