import { $t } from '#/locales';

export function formatLoginLogDuration(seconds?: null | number): string {
  if (seconds === null || seconds === undefined) return '-';

  const normalizedSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(normalizedSeconds / 3600);
  const minutes = Math.floor((normalizedSeconds % 3600) / 60);
  const secs = normalizedSeconds % 60;

  if (hours > 0) {
    return $t('page.monitor.loginLog.durationHours', {
      hours,
      minutes,
      seconds: secs,
    });
  }
  if (minutes > 0) {
    return $t('page.monitor.loginLog.durationMinutes', {
      minutes,
      seconds: secs,
    });
  }
  return $t('page.monitor.loginLog.durationSeconds', { seconds: secs });
}
