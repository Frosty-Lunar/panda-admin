import type {
  PreferenceScope,
  UiPreferenceDocument,
} from '#/preferences/ui-preferences-model';

import { requestClient } from '#/api/request';
export type { UiPreferenceDocument } from '#/preferences/ui-preferences-model';

// AbortSignals survive retries; stopped sessions cannot replay a write with another account's token.
export function getUiPreferencesApi(signal?: AbortSignal) {
  return requestClient.get<UiPreferenceDocument>('/auth/preferences', {
    signal,
  });
}
export function saveUiPreferencesApi(
  data: UiPreferenceDocument,
  signal?: AbortSignal,
) {
  return requestClient.put<UiPreferenceDocument>('/auth/preferences', data, {
    signal,
  });
}
export function resetUiPreferencesApi(
  scope: PreferenceScope,
  signal?: AbortSignal,
) {
  return requestClient.post<UiPreferenceDocument>(
    `/auth/preferences/reset/${scope}`,
    undefined,
    { signal },
  );
}
