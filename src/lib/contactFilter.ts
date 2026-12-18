export interface ContactFilterOptions {
  blockedNames?: string[];
  maskNames?: boolean;
}

export interface ContactFilterResult {
  sanitizedText: string;
  wasFiltered: boolean;
  reasons: string[];
  warningMessage: string | null;
}

export const CONTACT_WARNING_MESSAGE =
  "Pour préserver l'anonymat et la sécurité de tous, le partage de prénoms, numéros, e-mails, liens et réseaux sociaux (Facebook, Insta, Telegram, WhatsApp, etc.) est automatiquement masqué.";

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

const URL_PATTERN =
  /(?:https?:\/\/|www\.)[^\s<>"{}|\\^`[\]]+|(?:^|[\s(])(?:(?:m|t|wa|fb)\.me|instagr\.am|youtu\.be|x\.com|(?:[\w-]+\.)?(?:facebook|instagram|telegram|whatsapp|snapchat|tiktok|twitter|discord|linkedin|youtube|threads)\.(?:com|fr|net|org|io|me|gg|app|co|info|be|ca|ch))\/?[^\s<>"{}|\\^`[\]]*|(?:^|[\s(])[a-z0-9-]{2,32}\.(?:com|fr|net|org|io|me|gg|app|be|ca|ch|xyz|info)(?:\/[^\s<>"{}|\\^`[\]]*)?/gi;

const SOCIAL_KEYWORDS_SOURCE =
  '(?:face\\s*book|facebook|f\\.?b\\.?|messenger|instagram(?:me)?|insta|i\\.?g\\.?|t[ée]l[ée]gram(?:me)?|telegram|t\\.?g\\.?|whats\\s*[\'’]?app|whatsap+|watsap+|wsp|snap\\s*chat|snapchat|snap|tik\\s*tok|tiktok|toktok|twitter|discord|viber|skype|linkedin|threads|wechat|youtube)';

const SOCIAL_ACCOUNT_PHRASE_PATTERN = new RegExp(
  `(?:mon\\s+(?:nom|pr[ée]nom|pseudo(?:nyme)?|compte|profil|id|identifiant|lien|adresse)\\s+(?:de\\s+|sur\\s+)?${SOCIAL_KEYWORDS_SOURCE}|(?:ajoute|contacte|retrouve|trouve|suis|[ée]cris|rejoins)[- ]moi\\s+(?:sur|via)\\s+${SOCIAL_KEYWORDS_SOURCE})(?:\\s*(?::|est|c['’]est|=|-|sous)\\s*(?:@?(?!(?:et|ou|stp|svp|mais|pour|avec|car|que|qui|donc|sinon|de|le|la|un|une)\\b)[\\p{L}0-9._-]{2,28}))?`,
  'giu'
);

const SOCIAL_WORD_PATTERN = new RegExp(
  `(^|[^\\p{L}\\p{N}_])(${SOCIAL_KEYWORDS_SOURCE})(?=[^\\p{L}\\p{N}_]|$)`,
  'giu'
);

const OBFUSCATED_SOCIAL_PATTERNS: RegExp[] = [
  /(^|[^\p{L}\p{N}])f[\s._*-]{1,2}a[\s._*-]{1,2}c[\s._*-]{1,2}e[\s._*-]{1,2}b[\s._*-]{1,2}o[\s._*-]{1,2}o[\s._*-]{1,2}k(?=[^\p{L}\p{N}]|$)/giu,
  /(^|[^\p{L}\p{N}])i[\s._*-]{1,2}n[\s._*-]{1,2}s[\s._*-]{1,2}t[\s._*-]{1,2}a(?:[\s._*-]{1,2}g[\s._*-]{1,2}r[\s._*-]{1,2}a[\s._*-]{1,2}m)?(?=[^\p{L}\p{N}]|$)/giu,
  /(^|[^\p{L}\p{N}])t[\s._*-]{1,2}[eé][\s._*-]{1,2}l[\s._*-]{1,2}[eé][\s._*-]{1,2}g[\s._*-]{1,2}r[\s._*-]{1,2}a[\s._*-]{1,2}m(?:[\s._*-]{1,2}m[\s._*-]{1,2}e)?(?=[^\p{L}\p{N}]|$)/giu,
  /(^|[^\p{L}\p{N}])w[\s._*-]{1,2}h[\s._*-]{1,2}a[\s._*-]{1,2}t[\s._*-]{1,2}s[\s._*-]{1,2}a[\s._*-]{1,2}p[\s._*-]{1,2}p(?=[^\p{L}\p{N}]|$)/giu,
  /(^|[^\p{L}\p{N}])s[\s._*-]{1,2}n[\s._*-]{1,2}a[\s._*-]{1,2}p[\s._*-]{1,2}c[\s._*-]{1,2}h[\s._*-]{1,2}a[\s._*-]{1,2}t(?=[^\p{L}\p{N}]|$)/giu,
  /(^|[^\p{L}\p{N}])t[\s._*-]{1,2}i[\s._*-]{1,2}k[\s._*-]{1,2}t[\s._*-]{1,2}o[\s._*-]{1,2}k(?=[^\p{L}\p{N}]|$)/giu,
];

const HANDLE_PATTERN = /(^|[\s(])@[a-zA-Z0-9._-]{2,32}\b/g;

const PHONE_NUMERIC_PATTERN = /(?:\+|00)?\d[\d\s.\-()\/]{6,}\d/g;

const CONTACT_PROMPT_PATTERN =
  /\b(?:appelle[- ]moi\s+au|appeler\s+au|mon\s+(?:num[ée]ro|tel|t[ée]l[ée]phone|e-?mail|mail)|contacte[- ]moi\s+(?:sur|au|par)\s+(?:mon\s+)?(?:num[ée]ro|t[ée]l[ée]phone|e-?mail|mail))\b/gi;

const NON_NAME_TOKENS = new Set([
  'a',
  'au',
  'aux',
  'amen',
  'aujourd',
  'autre',
  'bien',
  'bientot',
  'bon',
  'bonjour',
  'bonne',
  'bonsoir',
  'ca',
  'catholique',
  'ce',
  'cela',
  'ces',
  'cet',
  'cette',
  'chretien',
  'chretienne',
  'christ',
  'comme',
  'comment',
  'cool',
  'de',
  'demain',
  'des',
  'destina',
  'dieu',
  'du',
  'encore',
  'evangelique',
  'faux',
  'genial',
  'heureux',
  'heureuse',
  'ici',
  'jamais',
  'jesus',
  'jour',
  'juste',
  'la',
  'le',
  'les',
  'ma',
  'mal',
  'matin',
  'meme',
  'merci',
  'mes',
  'mon',
  'non',
  'ok',
  'orthodoxe',
  'oui',
  'pareil',
  'pas',
  'personne',
  'plait',
  'plus',
  'pourquoi',
  'protestant',
  'quand',
  'quelqu',
  'rien',
  'sa',
  'salut',
  'seigneur',
  'ses',
  'si',
  'soir',
  'son',
  'stp',
  'super',
  'svp',
  'ta',
  'tard',
  'tes',
  'ton',
  'toujours',
  'tous',
  'tout',
  'triste',
  'un',
  'une',
  'vite',
  'vrai',
  'vraiment',
  'adventiste',
]);

const NAME_INTRO_PATTERN =
  /\b(je\s+m['’\s]appelle|j['’]m['’]appelle|je\s+me\s+(?:nomme|pr[ée]nomme)|mon\s+(?:vrai\s+)?pr[ée]nom\s+(?:est|c['’]est)|mon\s+vrai\s+nom\s+(?:est|c['’]est)|tu\s+peux\s+m['’]appeler|on\s+m['’]appelle|appelle[- ]moi|appeler[- ]moi|my\s+name\s+is|call\s+me)\s+([\p{L}][\p{L}'’-]{1,24})/giu;

const MOI_CEST_NAME_PATTERN =
  /\b([Mm]oi\s*,?\s*[Cc]['’]est)\s+([\p{Lu}][\p{L}'’-]{1,24})(?=[^\p{L}\p{N}]|$)/gu;

function countDigits(value: string): number {
  const matches = value.match(/\d/g);
  return matches ? matches.length : 0;
}

function normalizeToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function buildAccentTolerantPattern(raw: string, separator?: string): string {
  const charMap: Record<string, string> = {
    a: '[aàâä]',
    e: '[eéèêë]',
    i: '[iîï]',
    o: '[oôö]',
    u: '[uùûü]',
    y: '[yÿ]',
    c: '[cç]',
    n: '[nñ]',
  };
  const parts = Array.from(raw.trim().toLowerCase()).map((ch) => {
    const base = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (charMap[base]) return charMap[base];
    return base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  });
  return separator ? parts.join(separator) : parts.join('');
}

export function filterContactInfo(
  input: string,
  options?: ContactFilterOptions
): ContactFilterResult {
  let sanitized = input;
  const reasons = new Set<string>();
  const shouldMaskNames = options?.maskNames !== false;

  // 1. Emails (standard & obfuscated: arobase / at / point / dot)
  sanitized = sanitized.replace(EMAIL_PATTERN, () => {
    reasons.add('email');
    return '[e-mail masqué]';
  });

  // 2. Links / URLs (http, www, social shortlinks, domain.tld)
  sanitized = sanitized.replace(URL_PATTERN, (match) => {
    const leadMatch = match.match(/^[\s(]/);
    const prefix = leadMatch ? leadMatch[0] : '';
    reasons.add('link');
    return `${prefix}[lien masqué]`;
  });

  // 3. Explicit social account phrases ("mon nom Facebook c'est ...", "ajoute-moi sur Insta : ...")
  sanitized = sanitized.replace(SOCIAL_ACCOUNT_PHRASE_PATTERN, () => {
    reasons.add('social');
    return '[réseau masqué]';
  });

  // 4. Obfuscated / spaced-out social network names ("f a c e b o o k", "i.n.s.t.a", "t.e.l.e.g.r.a.m")
  for (const obfRegex of OBFUSCATED_SOCIAL_PATTERNS) {
    sanitized = sanitized.replace(obfRegex, (_match, prefix: string) => {
      reasons.add('social');
      return `${prefix}[réseau masqué]`;
    });
  }

  // 5. Any bare mention of social networks (Facebook, FB, Insta, Instagram, IG, Telegram, WhatsApp, Snap, TikTok, etc.)
  sanitized = sanitized.replace(SOCIAL_WORD_PATTERN, (_match, prefix: string) => {
    reasons.add('social');
    return `${prefix}[réseau masqué]`;
  });

  // 6. @handles / social usernames
  sanitized = sanitized.replace(HANDLE_PATTERN, (_match, prefix: string) => {
    reasons.add('handle');
    return `${prefix}[identifiant masqué]`;
  });

  // 7. Spelled-out phone numbers (6+ consecutive digit words)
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

  // 8. Numeric phone numbers (8+ digits; preserve Bible refs & simple dates)
  sanitized = sanitized.replace(PHONE_NUMERIC_PATTERN, (match) => {
    const digitCount = countDigits(match);
    const isDate = /^\d{1,2}[\/\-.]\d{1,2}[\/\-.]\d{4}$/.test(match.trim());
    if (isDate) return match;
    if (digitCount >= 8) {
      reasons.add('phone');
      return '[numéro masqué]';
    }
    return match;
  });

  // 9. Digits separated by filler words ("06 puis 12 puis 34 puis 56 puis 78")
  const separatedDigitsPattern =
    /(?:\b\d{1,3}\b\s+(?:et|puis|ensuite|tiret|point|espace)\s+){3,}\b\d{1,3}\b/gi;
  sanitized = sanitized.replace(separatedDigitsPattern, () => {
    reasons.add('phone_obfuscated');
    return '[numéro masqué]';
  });

  // 10. Explicit contact prompts combined with digits or masked values
  if (CONTACT_PROMPT_PATTERN.test(input)) {
    const hasDigitsOrMasked = /\d{4,}|\[numéro masqué\]|\[e-mail masqué\]/i.test(sanitized);
    if (hasDigitsOrMasked) {
      reasons.add('contact_prompt');
    }
  }

  // 11. First names & explicit self-introduction attempts (when anonymity is active)
  if (shouldMaskNames) {
    // 11a. Sender's actual firstName (full name, sub-parts >= 3 chars, and obfuscated spaced letters)
    const candidateNames = new Set<string>();
    (options?.blockedNames || []).forEach((rawName) => {
      if (typeof rawName !== 'string') return;
      const trimmed = rawName.trim();
      if (trimmed.length >= 3) candidateNames.add(trimmed);
      trimmed.split(/[\s\-']+/).forEach((part) => {
        if (part.trim().length >= 3) {
          candidateNames.add(part.trim());
        }
      });
    });

    candidateNames.forEach((nameToken) => {
      const norm = normalizeToken(nameToken);
      if (norm.length < 3 || NON_NAME_TOKENS.has(norm)) return;

      const directPattern = buildAccentTolerantPattern(nameToken);
      const directRegex = new RegExp(
        `(^|[^\\p{L}\\p{N}_])(${directPattern})(?=[^\\p{L}\\p{N}_]|$)`,
        'giu'
      );
      sanitized = sanitized.replace(directRegex, (_m, prefix: string) => {
        reasons.add('first_name');
        return `${prefix}[prénom masqué]`;
      });

      if (norm.length >= 3) {
        const spacedPattern = buildAccentTolerantPattern(nameToken, '[\\s._*-]{1,2}');
        const spacedRegex = new RegExp(
          `(^|[^\\p{L}\\p{N}_])(${spacedPattern})(?=[^\\p{L}\\p{N}_]|$)`,
          'giu'
        );
        sanitized = sanitized.replace(spacedRegex, (_m, prefix: string) => {
          reasons.add('first_name');
          return `${prefix}[prénom masqué]`;
        });
      }
    });

    // 11b. Explicit name-sharing phrases ("je m'appelle X", "mon prénom est X", "appelle-moi X")
    sanitized = sanitized.replace(NAME_INTRO_PATTERN, (full, intro: string, capturedName: string) => {
      const firstWord = normalizeToken(capturedName.split(/\s+/)[0] || '');
      if (!firstWord || firstWord.length < 2 || NON_NAME_TOKENS.has(firstWord)) {
        return full;
      }
      reasons.add('first_name_intro');
      return `${intro} [prénom masqué]`;
    });

    // 11c. "moi c'est CapitalizedName"
    sanitized = sanitized.replace(MOI_CEST_NAME_PATTERN, (full, intro: string, capturedName: string) => {
      const norm = normalizeToken(capturedName);
      if (!norm || norm.length < 2 || NON_NAME_TOKENS.has(norm)) {
        return full;
      }
      reasons.add('first_name_intro');
      return `${intro} [prénom masqué]`;
    });
  }

  const wasFiltered = reasons.size > 0;
  return {
    sanitizedText: sanitized,
    wasFiltered,
    reasons: Array.from(reasons),
    warningMessage: wasFiltered ? CONTACT_WARNING_MESSAGE : null,
  };
}
