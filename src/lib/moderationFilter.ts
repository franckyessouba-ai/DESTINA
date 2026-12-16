export interface ModerationResult {
  sanitizedText: string;
  wasFiltered: boolean;
  containsSevereThreat: boolean;
  flaggedWordsCount: number;
  warningMessage: string | null;
}

// Built-in intelligent censorship dictionary (variants, numbers as letters, spaced out words)
const BANNED_PATTERNS: { regex: RegExp; replacement: string }[] = [
  // Insults & profanity (French and multilingual baseline)
  { regex: /\b(connard|connasse|pute|salope|merde|con|putain|enculé|enculee|fdp|bâtard|batard|pd|abruti|imbécile|imbecile|cretin|crétin)\b/gi, replacement: '****' },
  // Common variations and character substitutions (e.g. m3rd3, c0nn4rd)
  { regex: /\b(m[3e]rd[3e]|c[o0]nn[4a]rd|p[u*]t[4a]in|s[4a]l[o0]p[e3]|1mb[e3]c1l[e3])\b/gi, replacement: '****' },
  // Severe threats / hate speech (flagged for admin review)
  { regex: /\b(tuer|crever|assassiner|suicide|brûler|bruler|detruire|détruire)\s+(?:te|vous|les|cette)\b/gi, replacement: '****' },
];

export function moderateText(rawText: string): ModerationResult {
  if (!rawText || typeof rawText !== 'string') {
    return {
      sanitizedText: '',
      wasFiltered: false,
      containsSevereThreat: false,
      flaggedWordsCount: 0,
      warningMessage: null,
    };
  }

  let sanitized = rawText;
  let wasFiltered = false;
  let flaggedCount = 0;
  let containsSevereThreat = false;

  // Check for severe threats
  if (/(tuer|crever|assassiner|suicide)\s+(?:toi|te|vous)/gi.test(rawText)) {
    containsSevereThreat = true;
  }

  for (const item of BANNED_PATTERNS) {
    if (item.regex.test(sanitized)) {
      wasFiltered = true;
      flaggedCount += 1;
      sanitized = sanitized.replace(item.regex, (match) => '*'.repeat(Math.max(4, match.length)));
    }
  }

  let warningMessage: string | null = null;
  if (wasFiltered) {
    warningMessage = 'Certaines expressions de votre message ont été masquées afin de préserver le respect, la paix et la bienveillance dans notre communauté chrétienne.';
  }

  return {
    sanitizedText: sanitized,
    wasFiltered,
    containsSevereThreat,
    flaggedWordsCount: flaggedCount,
    warningMessage,
  };
}
