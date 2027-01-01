import {
  oppositeGender,
  type BottleAudienceMode,
  type BottleCategory,
  type Gender,
  type TargetGender,
} from '../types/destina';
import { getIdTokenHeader } from './firebase';

export interface BottleAudienceAnalysis {
  audience: BottleAudienceMode;
  targetGender: TargetGender;
  reason: string;
  source: 'ai' | 'local';
}

const OPPOSITE_EXPLICIT_REGEX =
  /\b(amour|amoureux|amoureuse|romance|romantique|âme\s*sœur|ame\s*soeur|futur\s*mari|future\s*femme|future\s*épouse|futur\s*époux|époux|épouse|mariage|fiançailles|fiancé|fiancée|célibataire|vie\s*de\s*couple|couple\s*chrétien|construire\s*à\s*deux|fonder\s*un\s*foyer|fonder\s*une\s*famille|rencontre\s*sérieuse|relation\s*sérieuse|relation\s*amoureuse|chercher\s*l'amour|trouver\s*l'amour|parler\s*à\s*un\s*homme|parler\s*à\s*une\s*femme|écrire\s*à\s*un\s*homme|écrire\s*à\s*une\s*femme|cherche\s*un\s*homme|cherche\s*une\s*femme|uniquement\s*(pour\s*)?(les\s*)?(hommes|femmes)|sexe\s*opposé|complice|sentimentale|sentimental)\b/i;

const OPEN_TO_ALL_EXPLICIT_REGEX =
  /\b(tout\s*le\s*monde|tous\s*et\s*toutes|femmes\s*et\s*hommes|hommes\s*et\s*femmes|frères\s*et\s*sœurs|freres\s*et\s*soeurs|n'importe\s*quel\s*sexe|quel\s*que\s*soit|peu\s*importe\s*le\s*sexe|ouvert\s*à\s*tous|à\s*toute\s*la\s*communauté)\b/i;

export function resolveTargetGender(
  senderGender: Gender,
  audience: BottleAudienceMode
): TargetGender {
  return audience === 'opposite' ? oppositeGender(senderGender) : 'tous';
}

export function analyzeBottleAudienceLocal(params: {
  category: BottleCategory;
  content: string;
  senderGender: Gender;
}): BottleAudienceAnalysis {
  const { category, content, senderGender } = params;
  const trimmed = content.trim();

  if (trimmed.length >= 10 && OPEN_TO_ALL_EXPLICIT_REGEX.test(trimmed)) {
    return {
      audience: 'all',
      targetGender: 'tous',
      reason: 'Votre message s’adresse ouvertement à tous (femmes et hommes).',
      source: 'local',
    };
  }

  if (category === 'Romance chrétienne') {
    return {
      audience: 'opposite',
      targetGender: oppositeGender(senderGender),
      reason: 'Thème « Romance chrétienne » destiné au sexe opposé.',
      source: 'local',
    };
  }

  if (trimmed.length >= 10 && OPPOSITE_EXPLICIT_REGEX.test(trimmed)) {
    return {
      audience: 'opposite',
      targetGender: oppositeGender(senderGender),
      reason: 'Votre message évoque une démarche sentimentale ou adressée au sexe opposé.',
      source: 'local',
    };
  }

  const openReasonByCategory: Record<BottleCategory, string> = {
    'Prière': 'Demande de prière ouverte à tous (femmes et hommes peuvent intercéder).',
    'Témoignage': 'Témoignage ouvert à tous pour édifier femmes et hommes.',
    'Conseil': 'Demande de conseil ouverte à tous pour recevoir des avis variés.',
    'Communication': 'Échange fraternel ouvert à tous (femmes et hommes).',
    'Juste parler': 'Discussion ouverte à tous (femmes et hommes).',
    'Amitié': 'Échange amical ouvert à tous (femmes et hommes).',
    'Réflexion biblique': 'Partage biblique ouvert à tous (femmes et hommes).',
    'Encouragement': 'Mot d’encouragement ouvert à tous (femmes et hommes).',
    'Romance chrétienne': 'Thème « Romance chrétienne » destiné au sexe opposé.',
  };

  return {
    audience: 'all',
    targetGender: 'tous',
    reason: openReasonByCategory[category] || 'Contenu ouvert à tous (femmes et hommes).',
    source: 'local',
  };
}

export async function analyzeBottleAudience(params: {
  category: BottleCategory;
  content: string;
  senderGender: Gender;
}): Promise<BottleAudienceAnalysis> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return analyzeBottleAudienceLocal(params);
  }

  try {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timeoutId = controller
      ? window.setTimeout(() => controller.abort(), 5500)
      : null;

    const authHeaders = await getIdTokenHeader();
    const res = await fetch('/api/analyze-bottle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      body: JSON.stringify({
        category: params.category,
        content: params.content,
        senderGender: params.senderGender,
      }),
      signal: controller?.signal,
    });

    if (timeoutId !== null) {
      window.clearTimeout(timeoutId);
    }

    if (res.ok) {
      const data = (await res.json()) as {
        audience?: BottleAudienceMode;
        reason?: string;
      };
      if (data.audience === 'opposite' || data.audience === 'all') {
        const cleanReason =
          typeof data.reason === 'string' && data.reason.trim()
            ? data.reason.trim().slice(0, 180)
            : data.audience === 'opposite'
            ? 'Destinée au sexe opposé selon le thème et le contenu.'
            : 'Ouverte à tous (femmes et hommes) selon le thème et le contenu.';
        return {
          audience: data.audience,
          targetGender: resolveTargetGender(params.senderGender, data.audience),
          reason: cleanReason,
          source: 'ai',
        };
      }
    }
  } catch {
    // Fallback to deterministic local analyzer when server endpoint is offline or unreachable
  }

  return analyzeBottleAudienceLocal(params);
}

export function formatTargetAudienceLabel(targetGender: TargetGender): string {
  if (targetGender === 'tous') return 'Ouverte à tous (Femmes & Hommes)';
  return targetGender === 'homme'
    ? 'Destinée à un homme'
    : 'Destinée à une femme';
}
