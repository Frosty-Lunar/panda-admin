import { $t } from '#/locales';

export const LOGIN_DOMAIN_VALUES = ['admin', 'user'] as const;

export type LoginDomain = (typeof LOGIN_DOMAIN_VALUES)[number];

export const LOGIN_DOMAIN_LABELS: Record<LoginDomain, string> = {
  admin: $t('page.monitor.loginLog.loginDomainAdmin'),
  user: $t('page.monitor.loginLog.loginDomainUser'),
};

export const LOGIN_DOMAIN_TAG_COLORS: Record<LoginDomain, string> = {
  admin: 'processing',
  user: 'success',
};

export const LOGIN_DOMAIN_OPTIONS = LOGIN_DOMAIN_VALUES.map((value) => ({
  label: LOGIN_DOMAIN_LABELS[value],
  value,
}));
