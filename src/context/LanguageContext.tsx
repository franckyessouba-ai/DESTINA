import React, { createContext, useContext, useMemo } from 'react';
import { TRANSLATIONS, type LanguageCode } from '../data/translations';
import { getUIStrings, type UIStrings } from '../data/uiStrings';

interface LanguageContextValue {
  lang: LanguageCode;
  ui: UIStrings;
  t: Record<string, string>;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'fr',
  ui: getUIStrings('fr'),
  t: TRANSLATIONS.fr,
});

export const LanguageProvider: React.FC<{
  currentLang: LanguageCode;
  children: React.ReactNode;
}> = ({ currentLang, children }) => {
  const value = useMemo<LanguageContextValue>(
    () => ({
      lang: currentLang,
      ui: getUIStrings(currentLang),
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
