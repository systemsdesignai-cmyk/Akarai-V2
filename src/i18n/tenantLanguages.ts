/**
 * AKARAI — Modular Tenant Communication Language Registry
 *
 * Strictly separated from the landlord's global UI language (`SupportedLanguageCode`).
 * Adding a new language requires only appending an entry to `TENANT_LANGUAGES`
 * (and optionally adding verified onboarding/template dictionaries in `tenantTemplates.ts`).
 *
 * Linguistic Integrity Policy:
 * - Never fabricate translations for languages without verified native-speaker review.
 * - Hadiyaa (`hdy`) and Kembataa (`ktb`) — along with Xitsonga (`ts`) and Tshivenda (`ve`) —
 *   are explicitly marked `unverified_native_review` so landlords always see a clear notice
 *   and receive a safe English fallback + editable draft rather than silently sending unverified text.
 */

export type TenantCommunicationLanguageCode =
  | 'en'
  | 'zu'
  | 'am'
  | 'ti'
  | 'hdy'
  | 'ktb'
  | 'xh'
  | 'sn'
  | 'om'
  | 'af'
  | 'st'
  | 'tn'
  | 'ts'
  | 've'
  | 'so'
  | 'ar'
  | 'other';

export type TenantLanguageTranslationStatus =
  | 'verified'
  | 'unverified_native_review'
  | 'english_fallback_only';

export type TenantLanguageScript = 'latin' | 'ethiopic' | 'arabic';

export interface TenantLanguageDefinition {
  code: TenantCommunicationLanguageCode;
  englishName: string;
  /** Verified native name when distinct from English name; undefined if not separately verified */
  nativeName?: string;
  /** Formatted label shown in selector (e.g. "Amharic (አማርኛ)", "isiZulu", "Shona (chiShona)") */
  displayLabel: string;
  script: TenantLanguageScript;
  dir: 'ltr' | 'rtl';
  translationStatus: TenantLanguageTranslationStatus;
  /** Additional search terms for the searchable selector */
  searchAliases: string[];
  /** Transparent note shown when native-speaker verification is still required */
  verificationNote?: string;
}

export const DEFAULT_TENANT_LANGUAGE_CODE: TenantCommunicationLanguageCode = 'en';

export const TENANT_LANGUAGES: readonly TenantLanguageDefinition[] = [
  {
    code: 'en',
    englishName: 'English',
    nativeName: 'English',
    displayLabel: 'English',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['en', 'english', 'eng'],
  },
  {
    code: 'zu',
    englishName: 'isiZulu',
    nativeName: 'isiZulu',
    displayLabel: 'isiZulu',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['zu', 'zulu', 'isizulu'],
  },
  {
    code: 'am',
    englishName: 'Amharic',
    nativeName: 'አማርኛ',
    displayLabel: 'Amharic (አማርኛ)',
    script: 'ethiopic',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['am', 'amharic', 'amarigna', 'አማርኛ', 'ethiopia'],
  },
  {
    code: 'ti',
    englishName: 'Tigrinya',
    nativeName: 'ትግርኛ',
    displayLabel: 'Tigrinya (ትግርኛ)',
    script: 'ethiopic',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['ti', 'tigrinya', 'tigrigna', 'ትግርኛ'],
  },
  {
    code: 'hdy',
    englishName: 'Hadiyaa',
    displayLabel: 'Hadiyaa',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'unverified_native_review',
    searchAliases: ['hdy', 'hadiyaa', 'hadiyya', 'hadiyyisa'],
    verificationNote:
      'Hadiyaa translations require native-speaker verification before production use. English fallback is shown and can be edited manually before sending.',
  },
  {
    code: 'ktb',
    englishName: 'Kembataa',
    displayLabel: 'Kembataa',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'unverified_native_review',
    searchAliases: ['ktb', 'kembataa', 'kambaata', 'kambata', 'kembata'],
    verificationNote:
      'Kembataa translations require native-speaker verification before production use. English fallback is shown and can be edited manually before sending.',
  },
  {
    code: 'xh',
    englishName: 'isiXhosa',
    nativeName: 'isiXhosa',
    displayLabel: 'isiXhosa',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['xh', 'xhosa', 'isixhosa'],
  },
  {
    code: 'sn',
    englishName: 'Shona',
    nativeName: 'chiShona',
    displayLabel: 'Shona (chiShona)',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['sn', 'shona', 'chishona', 'zimbabwe'],
  },
  {
    code: 'om',
    englishName: 'Afaan Oromoo',
    nativeName: 'Afaan Oromoo',
    displayLabel: 'Afaan Oromoo',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['om', 'oromo', 'afaan oromoo', 'oromiffa'],
  },
  {
    code: 'af',
    englishName: 'Afrikaans',
    nativeName: 'Afrikaans',
    displayLabel: 'Afrikaans',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['af', 'afrikaans'],
  },
  {
    code: 'st',
    englishName: 'Sesotho',
    nativeName: 'Sesotho',
    displayLabel: 'Sesotho',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['st', 'sesotho', 'sotho', 'southern sotho'],
  },
  {
    code: 'tn',
    englishName: 'Setswana',
    nativeName: 'Setswana',
    displayLabel: 'Setswana',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['tn', 'setswana', 'tswana'],
  },
  {
    code: 'ts',
    englishName: 'Xitsonga',
    nativeName: 'Xitsonga',
    displayLabel: 'Xitsonga',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'unverified_native_review',
    searchAliases: ['ts', 'xitsonga', 'tsonga'],
    verificationNote:
      'Xitsonga templates are awaiting native-speaker verification. English fallback is shown and can be manually translated before sending.',
  },
  {
    code: 've',
    englishName: 'Tshivenda',
    nativeName: 'Tshivenda',
    displayLabel: 'Tshivenda',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'unverified_native_review',
    searchAliases: ['ve', 'tshivenda', 'venda'],
    verificationNote:
      'Tshivenda templates are awaiting native-speaker verification. English fallback is shown and can be manually translated before sending.',
  },
  {
    code: 'so',
    englishName: 'Somali',
    nativeName: 'Soomaali',
    displayLabel: 'Somali (Soomaali)',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'verified',
    searchAliases: ['so', 'somali', 'soomaali', 'af-soomaali'],
  },
  {
    code: 'ar',
    englishName: 'Arabic',
    nativeName: 'العربية',
    displayLabel: 'Arabic (العربية)',
    script: 'arabic',
    dir: 'rtl',
    translationStatus: 'verified',
    searchAliases: ['ar', 'arabic', 'العربية', 'arab'],
  },
  {
    code: 'other',
    englishName: 'Other',
    displayLabel: 'Other',
    script: 'latin',
    dir: 'ltr',
    translationStatus: 'english_fallback_only',
    searchAliases: ['other', 'custom', 'another language'],
    verificationNote:
      'Bundled templates are not available for custom languages. English fallback is provided and can be edited manually before sending.',
  },
] as const;

const LANGUAGE_MAP = new Map<TenantCommunicationLanguageCode, TenantLanguageDefinition>(
  TENANT_LANGUAGES.map((lang) => [lang.code, lang])
);

export function getTenantLanguageDefinition(
  code?: string | null
): TenantLanguageDefinition {
  if (code && LANGUAGE_MAP.has(code as TenantCommunicationLanguageCode)) {
    return LANGUAGE_MAP.get(code as TenantCommunicationLanguageCode)!;
  }
  return LANGUAGE_MAP.get(DEFAULT_TENANT_LANGUAGE_CODE)!;
}

/**
 * Safely resolves a tenant's saved preferred communication language.
 * Existing tenants without a saved language preference cleanly default to English ('en')
 * without modifying or deleting any existing tenant record.
 */
export function resolveTenantCommunicationLanguage(
  tenant?: {
    communicationLanguage?: TenantCommunicationLanguageCode | string;
    communicationLanguageCustom?: string;
  } | null
): TenantCommunicationLanguageCode {
  const raw = tenant?.communicationLanguage;
  if (raw && LANGUAGE_MAP.has(raw as TenantCommunicationLanguageCode)) {
    return raw as TenantCommunicationLanguageCode;
  }
  return DEFAULT_TENANT_LANGUAGE_CODE;
}

export function formatTenantLanguageBadge(
  code?: TenantCommunicationLanguageCode | string | null,
  customName?: string | null
): string {
  const def = getTenantLanguageDefinition(code);
  if (def.code === 'other' && customName?.trim()) {
    return `${def.displayLabel} (${customName.trim()})`;
  }
  return def.displayLabel;
}

export function searchTenantLanguages(query: string): TenantLanguageDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...TENANT_LANGUAGES];
  return TENANT_LANGUAGES.filter(
    (lang) =>
      lang.englishName.toLowerCase().includes(q) ||
      (lang.nativeName && lang.nativeName.toLowerCase().includes(q)) ||
      lang.displayLabel.toLowerCase().includes(q) ||
      lang.code.toLowerCase().includes(q) ||
      lang.searchAliases.some((alias) => alias.includes(q))
  );
}
