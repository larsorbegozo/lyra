import type { defaultNS, fallbackLanguage, resources } from './resources';

// Makes t('...') keys type-checked: a typo or a missing key fails `npm run typecheck`.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: (typeof resources)[typeof fallbackLanguage];
  }
}
