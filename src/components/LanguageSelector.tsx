import React from 'react';
import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type LanguageCode } from '../data/translations';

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
  return (
    <div className="relative inline-flex items-center gap-1.5 rounded-xl border border-[#A9C5DC]/25 bg-[#142B50]/80 px-3 py-1.5 text-xs text-white shadow-sm backdrop-blur-md">
      <Globe className="h-4 w-4 text-[#D4AF37] shrink-0" />
      <select
        value={currentLang}
        onChange={(e) => onSelectLang(e.target.value as LanguageCode)}
        aria-label="Langue"
        className="bg-transparent text-white font-medium focus:outline-none cursor-pointer pr-1"
      >
        {SUPPORTED_LANGUAGES.map((l) => (
          <option key={l.code} value={l.code} className="bg-[#142B50] text-white">
            {l.flag} {l.nativeName}
            {compact ? '' : ` (${l.name})`}
          </option>
        ))}
      </select>
    </div>
  );
};
