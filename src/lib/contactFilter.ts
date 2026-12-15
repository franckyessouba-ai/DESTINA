export interface ContactFilterResult {
  sanitizedText: string;
  wasFiltered: boolean;
  reasons: string[];
  warningMessage: string | null;
}

export const CONTACT_WARNING_MESSAGE =
  "Pour préserver l'anonymat et la sécurité de tous, le partage de numéros de téléphone et d'adresses e-mail n'est pas autorisé pendant une rencontre anonyme.";

const WORD_TO_DIGIT: Record<string, string> = {
  zero: '0',
  zéro: '0',
  un: '1',
  une: '1',
  one: '1',
  deux: '2',
  two: '2',
  trois: '3',
  three: '3',
  quatre: '4',
  four: '4',
  cinq: '5',
  five: '5',
  six: '6',
  sept: '7',
  seven: '7',
  huit: '8',
  eight: '8',
  neuf: '9',
  nine: '9',
};

const DIGIT_WORDS_PATTERN =
  '\\b(?:z[ée]ro|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|zero|one|two|three|four|five|six|seven|eight|nine)(?:[\\s.,;/\\-]+(?:z[ée]ro|un|une|deux|trois|quatre|cinq|six|sept|huit|neuf|zero|one|two|three|four|five|six|seven|eight|nine)){5,}\\b';

const EMAIL_PATTERN =
  /[a-zA-Z0-9._%+-]+\s*(?:@|\[\s*at\s*\]|\(\s*at\s*\)|\s+at\s+|\s+arobase\s+)\s*[a-zA-Z0-9.-]+\s*(?:\.|\[\s*dot\s*\]|\(\s*dot\s*\)|\s+dot\s+|\s+point\s+)\s*[a-zA-Z]{2,}/gi;

const PHONE_NUMERIC_PATTERN =
  /(?:\+|00)?\d[\d\s.\-()\/]{6,}\d/g;

const CONTACT_PROMPT_PATTERN =
  /\b(?:appelle[- ]moi\s+au|appeler\s+au|mon\s+(?:num[ée]ro|tel|t[ée]l[ée]phone|whatsapp|wa|e-?mail|mail)|contacte[- ]moi\s+(?:sur|au|par)\s+(?:mon\s+)?(?:num[ée]ro|whatsapp|t[ée]l[ée]phone|e-?mail|mail)|whatsapp\s*[:=]?\s*(?:est\s+)?(?:\+|00|\d))\b/gi;

function countDigits(value: string): number {
  const matches = value.match(/\d/g);
  return matches ? matches.length : 0;
}

export function filterContactInfo(input: string): ContactFilterResult {
  let sanitized = input;
  const reasons = new Set<string>();

  // 1. Emails (standard & obfuscated: arobase / at / point / dot)
  sanitized = sanitized.replace(EMAIL_PATTERN, () => {
    reasons.add('email');
    return '[e-mail masqué]';
  });

  // 2. Spelled-out phone numbers (6+ consecutive digit words)
  const wordRegex = new RegExp(DIGIT_WORDS_PATTERN, 'gi');
  sanitized = sanitized.replace(wordRegex, (match) => {
    const tokens = match.toLowerCase().split(/[\s.,;/\-]+/).filter(Boolean);
    const digits = tokens.filter((t) => WORD_TO_DIGIT[t] !== undefined);
    if (digits.length >= 6) {
      reasons.add('phone_words');
      return '[numéro masqué]';
    }
    return match;
  });

  // 3. Separated / international numeric phone numbers (8+ digits total; avoid blocking short dates/years/Bible refs)
  sanitized = sanitized.replace(PHONE_NUMERIC_PATTERN, (match) => {
    const digitCount = countDigits(match);
    // Avoid blocking Bible verses like "29:11" or simple dates like "12/05/2026" (8 digits with exactly 2 slashes)
    const isDate = /^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test(match.trim());
    if (isDate) return match;
    if (digitCount >= 8) {
      reasons.add('phone');
      return '[numéro masqué]';
    }
    return match;
  });

  // 4. Digits separated by filler words (e.g., "06 puis 12 puis 34 puis 56 puis 78")
  const separatedDigitsPattern = /(?:\b\d{1,3}\b\s+(?:et|puis|ensuite|tiret|point|espace)\s+){3,}\b\d{1,3}\b/gi;
  sanitized = sanitized.replace(separatedDigitsPattern, () => {
    reasons.add('phone_obfuscated');
    return '[numéro masqué]';
  });

  // 5. Explicit contact solicitation phrases combined with digits or handle hints
  if (CONTACT_PROMPT_PATTERN.test(input)) {
    const hasDigitsOrMasked = /\d{4,}|\[numéro masqué\]|\[e-mail masqué\]/i.test(sanitized);
    if (hasDigitsOrMasked) {
      reasons.add('contact_prompt');
    }
  }

  const wasFiltered = reasons.size > 0;
  return {
    sanitizedText: sanitized,
    wasFiltered,
    reasons: Array.from(reasons),
    warningMessage: wasFiltered ? CONTACT_WARNING_MESSAGE : null,
  };
}
