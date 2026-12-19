import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { TRANSLATIONS, type LanguageCode } from '../data/translations';
import { getUIStrings, type UIStrings } from '../data/uiStrings';
import { getUIExtras, type UIExtras } from '../data/uiExtras';

interface LanguageContextValue {
  lang: LanguageCode;
  ui: UIStrings;
  x: UIExtras;
  t: Record<string, string>;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'fr',
  ui: getUIStrings('fr'),
  x: getUIExtras('fr'),
  t: TRANSLATIONS.fr,
});

export const LanguageProvider: React.FC<{
  currentLang: LanguageCode;
  children: React.ReactNode;
}> = ({ currentLang, children }) => {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = currentLang;
      document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    }
  }, [currentLang]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang: currentLang,
      ui: getUIStrings(currentLang),
      x: getUIExtras(currentLang),
      t: TRANSLATIONS[currentLang] || TRANSLATIONS.fr,
    }),
    [currentLang]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useUI(): LanguageContextValue {
  return useContext(LanguageContext);
}
