import React from 'react';
import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '../data/translations';
import { useUI } from '../context/LanguageContext';

const PRIORITY_ORDER: LanguageCode[] = ['fr', 'en', 'zh', 'pt', 'ar', 'es'];

interface LanguageSelectorProps {
  currentLang: LanguageCode;
  onSelectLang: (lang: LanguageCode) => void;
  compact?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  currentLang,
  onSelectLang,
  compact = false,
}) => {
  const { x } = useUI();
  const orderedLanguages = [
    ...PRIORITY_ORDER.map((code) => SUPPORTED_LANGUAGES.find((l) => l.code === code)).filter(
      (item): item is (typeof SUPPORTED_LANGUAGES)[number] => Boolean(item)
    ),
    ...SUPPORTED_LANGUAGES.filter((l) => !PRIORITY_ORDER.includes(l.code)),
  ];

  return (
    <div className="relative inline-flex items-center gap-1.5 rounded-xl border border-[#A9C5DC]/25 bg-[#142B50]/80 px-2.5 min-h-[40px] text-xs text-white shadow-sm backdrop-blur-md">
      <Globe className="h-3.5 w-3.5 text-[#D4AF37] shrink-0" />
      <select
        value={currentLang}
        onChange={(e) => onSelectLang(e.target.value as LanguageCode)}
        aria-label={x.languageSection}
        className="bg-transparent text-white font-medium focus:outline-none cursor-pointer pr-0.5 max-w-[190px]"
      >
        {orderedLanguages.map((l) => (
          <option key={l.code} value={l.code} className="bg-[#142B50] text-white">
            {compact ? `${l.flag} ${l.code.toUpperCase()}` : `${l.flag} ${l.nativeName} (${l.name})`}
          </option>
        ))}
      </select>
    </div>
  );
};
