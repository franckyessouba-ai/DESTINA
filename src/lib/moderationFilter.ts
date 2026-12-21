export interface ModerationResult {
  sanitizedText: string;
  wasFiltered: boolean;
  isBlocked: boolean;
  blockReason: string | null;
  containsSevereThreat: boolean;
  flaggedWordsCount: number;
  warningMessage: string | null;
}

export const BLOCKED_COMMUNITY_MESSAGE =
  'Pour protéger la communauté, ce message ne peut pas être envoyé.';

// Severe threats, harassment, explicit insults (FR/EN + obfuscated variants)
const INSULT_PATTERNS: RegExp[] = [
  /\b(connard|connasse|pute|salope|merde|putain|encul[eé]e?|fdp|b[aâ]tard|abruti|imb[eé]cile|cr[eé]tin|tar[eé]e?|d[eé]bile|ordure|racaille|pd|tapette|gouine|n[eè]gre|bougnoule|youpin|bitch|fuck(?:ing|er)?|shit|asshole|whore|slut|retard)\b/gi,
  // Obfuscated character substitutions (m3rd3, c0nn4rd, p*tain, f.u.c.k, etc.)
  /\b(m[3e@*]+r+d[3e@*]*|c[0o@*]+n+[4a@*]+r+d|p[u*v@]+[t7][4a@*]+[i1!]+n|s[4a@*]+l[0o@*]+p[3e@*]|f[\s._*-]*u[\s._*-]*c[\s._*-]*k)\b/gi,
  // Severe threats / self-harm incitement
  /\b(je\s+vais\s+te\s+tuer|va\s+crever|suicide[- ]?toi|crever?\s+sale|te\s+tuer|vous\s+tuer|te\s+br[uû]ler|te\s+frapper|te\s+retrouver\s+et)\b/gi,
];

// Explicit sexual content
const SEXUAL_PATTERNS: RegExp[] = [
  /\b(sexe\s+gratuit|nude(?:s)?|photo(?:s)?\s+(?:nue|nu|sexy|chaude)|sextape|porno(?:graphie)?|porn|onlyfans|escort(?:e)?|branler|suce[- ]?moi|baise[- ]?moi)\b/gi,
];

// Phone numbers, WhatsApp, Instagram, Telegram, Snap, external contact attempts (including obfuscations)
const CONTACT_SOLICITATION_PATTERNS: RegExp[] = [
  /\b(wh[a@4]ts?\s*[-._]*\s*[a@4]pp|w[.\s_-]*a[.\s_-]*p+|watsapp|wa\.me\/|chat\.whatsapp\.com)\b/gi,
  /\b([i1]nst[a@4]gr[a@4]m|[i1]nst[a@4]\b|sn[a@4]pch[a@4]t|t[e3]l[e3]gr[a@4]m|t\.me\/|tiktok|facebook\s*:|messenger)\b/gi,
  // International or local phone number patterns (8+ digits with optional separators)
  /(?:\+?\d[\s.\-()]{0,2}){8,15}/g,
  // Email addresses
  /\b[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}\b/gi,
];

// Financial solicitation / scam patterns (carefully excludes innocent spiritual terms like "dîme", "offrande", "prière pour mes finances")
const FINANCIAL_PATTERNS: RegExp[] = [
  /\b(western\s*union|money\s*gram|airtel\s*money|moov\s*money|orange\s*money|mtn\s*money|mobile\s*money|wave\s+money|paypal|cash\s*app|revolut|bitcoin|usdt|crypto\s*monnaie|eth(?:ereum)?|rib\b|iban\b|carte\s+bancaire|code\s+pin|pcs\s+coupon|transcash|neosurf)\b/gi,
  /\b(envoie[- ]?moi\s+(?:de\s+l['’]argent|des\s+sous|un\s+virement|\d+\s*(?:fcfa|cfa|€|euros?|\$|dollars?))|pr[eê]te[- ]?moi\s+(?:de\s+l['’]argent|des\s+sous|\d+)|d[eé]panne[- ]?moi\s+(?:en\s+argent|de\s+\d+)|faites?[- ]?moi\s+un\s+(?:d[eé]p[oô]t|virement|transfert)|transf[eè]re[- ]?moi|j['’]ai\s+besoin\s+d['’]argent\s+urgent|inves(?:tis|tissement)\s+(?:rapide|garanti)|gagner\s+\d+\s*(?:fcfa|€|\$)\s+par\s+jour)\b/gi,
];

// Spam patterns: repeated URLs, excessive repeated chars, link shorteners
const SPAM_PATTERNS: RegExp[] = [
  /\b(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|rb\.gy|shorturl\.at)\/\S+/gi,
  /(.)\1{9,}/g,
];

function hasExcessiveUrls(text: string): boolean {
  const matches = text.match(/https?:\/\/\S+|www\.\S+/gi);
  return Boolean(matches && matches.length >= 2);
}

function normalizeForObfuscation(raw: string): string {
  // Collapse spaced single letters like "w h a t s a p p" or "c o n n a r d"
  return raw
    .replace(/\u200B|\u200C|\u200D|\uFEFF/g, '')
    .replace(/([a-zA-Z0-9])\s+(?=[a-zA-Z0-9](?:\s|$))/g, '$1');
}

function matchAny(patterns: RegExp[], text: string): boolean {
  for (const p of patterns) {
    p.lastIndex = 0;
    if (p.test(text)) return true;
  }
  return false;
}

export interface ModerateOptions {
  allowContactInfo?: boolean;
}

export function moderateText(rawText: string, options?: ModerateOptions): ModerationResult {
  if (!rawText || typeof rawText !== 'string') {
    return {
      sanitizedText: '',
      wasFiltered: false,
      isBlocked: false,
      blockReason: null,
      containsSevereThreat: false,
      flaggedWordsCount: 0,
      warningMessage: null,
    };
  }

  const trimmed = rawText.trim();
  const collapsed = normalizeForObfuscation(trimmed);
  const testTargets = collapsed !== trimmed ? [trimmed, collapsed] : [trimmed];

  let containsSevereThreat = false;
  let blockReason: string | null = null;
  let flaggedCount = 0;

  if (
    testTargets.some((t) =>
      /(tuer|crever|assassiner|suicide|frapper|br[uû]ler)\s+(?:toi|te|vous)/gi.test(t)
    )
  ) {
    containsSevereThreat = true;
    blockReason = 'threat';
    flaggedCount += 1;
  }

  if (!blockReason && testTargets.some((t) => matchAny(INSULT_PATTERNS, t))) {
    blockReason = 'insult';
    flaggedCount += 1;
  }

  if (!blockReason && testTargets.some((t) => matchAny(SEXUAL_PATTERNS, t))) {
    blockReason = 'sexual';
    flaggedCount += 1;
  }

  if (!blockReason && testTargets.some((t) => matchAny(FINANCIAL_PATTERNS, t))) {
    blockReason = 'financial';
    flaggedCount += 1;
  }

  if (
    !blockReason &&
    !options?.allowContactInfo &&
    testTargets.some((t) => matchAny(CONTACT_SOLICITATION_PATTERNS, t))
  ) {
    blockReason = 'contact';
    flaggedCount += 1;
  }

  if (!blockReason && (hasExcessiveUrls(trimmed) || matchAny(SPAM_PATTERNS, trimmed))) {
    blockReason = 'spam';
    flaggedCount += 1;
  }

  const isBlocked = Boolean(blockReason);

  return {
    sanitizedText: trimmed,
    wasFiltered: isBlocked,
    isBlocked,
    blockReason,
    containsSevereThreat,
    flaggedWordsCount: flaggedCount,
    warningMessage: isBlocked ? BLOCKED_COMMUNITY_MESSAGE : null,
  };
}
