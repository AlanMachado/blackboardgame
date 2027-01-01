import type { Locale } from './i18n/messages';
import type { Theme } from './settings/settings';

export const themeIcons: Record<Theme, React.ReactNode> = {
  light: (
    <svg viewBox="0 0 24 24" className="line-icon" aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8" />
    </svg>
  ),
  dark: (
    <svg viewBox="0 0 24 24" className="line-icon" aria-hidden="true">
      <path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2Z" />
    </svg>
  ),
};

/** A globe, for languages in general. */
export const languageIcon = (
  <svg viewBox="0 0 24 24" className="line-icon" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18" />
  </svg>
);

/** Flags, because a beginner recognises them before reading either language. */
export const localeIcons: Record<Locale, React.ReactNode> = {
  'pt-BR': (
    <svg viewBox="0 0 28 20" className="flag" aria-hidden="true">
      <path fill="#009b3a" d="M0 0h28v20H0z" />
      <path fill="#fedf00" d="m14 2.4 11.4 7.6L14 17.6 2.6 10Z" />
      <circle fill="#002776" cx="14" cy="10" r="4.4" />
      <path fill="none" stroke="#fff" strokeWidth="1" d="M9.9 8.8a11 11 0 0 1 8.3 2.7" />
    </svg>
  ),
  en: (
    <svg viewBox="0 0 28 20" className="flag" aria-hidden="true">
      <path fill="#fff" d="M0 0h28v20H0z" />
      <path
        stroke="#b22234"
        strokeWidth="1.54"
        d="M0 .77h28M0 3.85h28M0 6.92h28M0 10h28M0 13.08h28M0 16.15h28M0 19.23h28"
      />
      <path fill="#3c3b6e" d="M0 0h12v10.8H0z" />
      <path
        stroke="#fff"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeDasharray="0 2.6"
        d="M2 2.2h9M2 5.4h9M2 8.6h9"
      />
    </svg>
  ),
};
