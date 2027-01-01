import type { DestinaAiMode, DestinaPageContext } from '../data/destinaKnowledge';
import { getIdTokenHeader } from '../lib/firebase';

export interface DestinaAiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestion?: string;
  alternatives?: string[];
  mode?: DestinaAiMode;
  createdAt: number;
  error?: boolean;
}

export interface AskDestinaAiParams {
  mode: DestinaAiMode;
  page: DestinaPageContext;
  message?: string;
  draft?: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  userKey?: string;
}

export type DestinaAiClientResult =
  | {
      ok: true;
      reply: string;
      suggestion?: string;
      alternatives?: string[];
      mode: DestinaAiMode;
      model: string;
      remainingToday: number;
    }
  | {
      ok: false;
      error: string;
      code: 'invalid' | 'config' | 'quota' | 'rate_limit' | 'duplicate' | 'offline' | 'unavailable';
      retryAfterSec?: number;
    };

const QUOTA_STORAGE_KEY = 'destina_ai_quota_v1';
const DEFAULT_LOCAL_DAILY_LIMIT = 30;
const REQUEST_TIMEOUT_MS = 28_000;

interface LocalQuotaState {
  day: string;
  used: number;
  remainingServer?: number;
}

function getTodayKey(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(
    d.getUTCDate()
  ).padStart(2, '0')}`;
}

export function getLocalQuotaSnapshot(): { used: number; limit: number; remaining: number } {
  const today = getTodayKey();
  if (typeof window === 'undefined') {
    return { used: 0, limit: DEFAULT_LOCAL_DAILY_LIMIT, remaining: DEFAULT_LOCAL_DAILY_LIMIT };
  }
  try {
    const raw = window.localStorage.getItem(QUOTA_STORAGE_KEY);
    if (!raw) {
      return { used: 0, limit: DEFAULT_LOCAL_DAILY_LIMIT, remaining: DEFAULT_LOCAL_DAILY_LIMIT };
    }
    const parsed = JSON.parse(raw) as LocalQuotaState;
    if (parsed.day !== today) {
      return { used: 0, limit: DEFAULT_LOCAL_DAILY_LIMIT, remaining: DEFAULT_LOCAL_DAILY_LIMIT };
    }
    const used = Math.max(0, Number(parsed.used) || 0);
    const remaining =
      typeof parsed.remainingServer === 'number'
        ? Math.max(0, parsed.remainingServer)
        : Math.max(0, DEFAULT_LOCAL_DAILY_LIMIT - used);
    return { used, limit: DEFAULT_LOCAL_DAILY_LIMIT, remaining };
  } catch {
    return { used: 0, limit: DEFAULT_LOCAL_DAILY_LIMIT, remaining: DEFAULT_LOCAL_DAILY_LIMIT };
  }
}

function recordQuotaUsage(remainingServer?: number) {
  if (typeof window === 'undefined') return;
  const today = getTodayKey();
  const prev = getLocalQuotaSnapshot();
  const next: LocalQuotaState = {
    day: today,
    used: prev.used + 1,
    remainingServer,
  };
  try {
    window.localStorage.setItem(QUOTA_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

let inFlightKey = '';
let inFlightAt = 0;

export async function askDestinaAi(params: AskDestinaAiParams): Promise<DestinaAiClientResult> {
  const message = (params.message || '').trim();
  const draft = (params.draft || '').trim();

  if (!message && !draft) {
    return {
      ok: false,
      code: 'invalid',
      error: 'Écrivez une question ou un texte avant de solliciter Destina IA.',
    };
  }

  if (message.length > 1500 || draft.length > 1500) {
    return {
      ok: false,
      code: 'invalid',
      error: 'Le texte dépasse la limite autorisée (1 500 caractères par demande).',
    };
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      ok: false,
      code: 'offline',
      error:
        'Vous êtes actuellement hors ligne. La Bible téléchargée reste accessible, mais Destina IA nécessite une connexion Internet.',
    };
  }

  const dedupeKey = `${params.mode}|${params.page}|${message}|${draft}`;
  const now = Date.now();
  if (inFlightKey === dedupeKey && now - inFlightAt < 2500) {
    return {
      ok: false,
      code: 'duplicate',
      retryAfterSec: 3,
      error: 'Cette demande vient déjà d’être envoyée. Patientez un instant.',
    };
  }
  inFlightKey = dedupeKey;
  inFlightAt = now;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const authHeaders = await getIdTokenHeader();
    const response = await fetch('/api/destina-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders },
      signal: controller.signal,
      body: JSON.stringify({
        mode: params.mode,
        page: params.page,
        message,
        draft,
        history: (params.history || []).slice(-6),
        userKey: params.userKey,
      }),
    });

    let data: Partial<DestinaAiClientResult> | null = null;
    try {
      data = (await response.json()) as Partial<DestinaAiClientResult>;
    } catch {
      data = null;
    }

    if (!response.ok || !data || data.ok !== true) {
      const errObj = data as { error?: string; code?: DestinaAiClientResult['ok'] extends false ? string : never; retryAfterSec?: number } | null;
      const code =
        errObj?.code === 'quota' ||
        errObj?.code === 'rate_limit' ||
        errObj?.code === 'duplicate' ||
        errObj?.code === 'config' ||
        errObj?.code === 'invalid'
          ? errObj.code
          : response.status === 429
          ? 'quota'
          : 'unavailable';

      if (code === 'quota' && typeof errObj?.retryAfterSec === 'number' && errObj.retryAfterSec > 300) {
        recordQuotaUsage(0);
      }

      return {
        ok: false,
        code,
        retryAfterSec: errObj?.retryAfterSec,
        error:
          errObj?.error ||
          'Destina IA est temporairement indisponible. L’application continue de fonctionner normalement.',
      };
    }

    recordQuotaUsage(data.remainingToday);
    return data as DestinaAiClientResult;
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    return {
      ok: false,
      code: 'offline',
      error: isAbort
        ? 'La réponse de Destina IA a pris trop de temps. Réessayez dans un instant.'
        : 'Impossible de joindre Destina IA pour le moment. Vérifiez votre connexion.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export function getQuickPromptsForPage(page: DestinaPageContext): Array<{
  label: string;
  prompt: string;
  mode: DestinaAiMode;
}> {
  switch (page) {
    case 'bottle':
      return [
        {
          label: 'Écrire une bouteille sincère',
          prompt: 'Aide-moi à écrire une bouteille anonyme sincère et respectueuse.',
          mode: 'chat',
        },
        {
          label: 'Comment fonctionne le Carnet ?',
          prompt: 'Comment écrire, recevoir et suivre mes bouteilles dans le Carnet ?',
          mode: 'chat',
        },
        {
          label: 'Règle des 7 jours',
          prompt: 'Comment fonctionnent les 7 jours et la révélation mutuelle ?',
          mode: 'chat',
        },
      ];
    case 'chat':
      return [
        {
          label: 'Idée de message respectueux',
          prompt: 'Propose-moi une façon chaleureuse de relancer la conversation anonymement.',
          mode: 'chat',
        },
        {
          label: 'Modifier ou supprimer un message',
          prompt: 'Comment modifier ou supprimer un message dans la conversation ?',
          mode: 'chat',
        },
        {
          label: 'Quand vient la révélation ?',
          prompt: 'Quand et comment se passe la révélation de mon prénom ?',
          mode: 'chat',
        },
      ];
    case 'community':
      return [
        {
          label: 'Rédiger un témoignage',
          prompt: 'Aide-moi à rédiger un court témoignage encourageant pour le mur communautaire.',
          mode: 'chat',
        },
        {
          label: 'Publier avec un thème',
          prompt: 'Comment publier avec un thème visuel sur le mur communautaire ?',
          mode: 'chat',
        },
        {
          label: 'Signaler ou bloquer',
          prompt: 'Comment signaler une publication ou bloquer un utilisateur ?',
          mode: 'chat',
        },
      ];
    case 'prayers':
      return [
        {
          label: 'Formuler une prière',
          prompt: 'Aide-moi à exprimer une demande de prière simple et sincère.',
          mode: 'chat',
        },
        {
          label: 'Publier anonymement',
          prompt: 'Comment publier une demande de prière de façon anonyme ?',
          mode: 'chat',
        },
        {
          label: 'Prière exaucée',
          prompt: 'Comment partager un témoignage de reconnaissance sur le mur de prière ?',
          mode: 'chat',
        },
      ];
    case 'bible':
      return [
        {
          label: 'Expliquer Jean 3:16',
          prompt: 'Que signifie Jean 3:16 simplement ?',
          mode: 'bible',
        },
        {
          label: 'Romains 8:28',
          prompt: 'Explique-moi Romains 8:28 avec le contexte et une application pratique.',
          mode: 'bible',
        },
        {
          label: 'Retrouver mes favoris',
          prompt: 'Comment retrouver mes favoris, signets et notes bibliques ?',
          mode: 'chat',
        },
      ];
    case 'admin':
      return [
        {
          label: 'Règles de modération',
          prompt: 'Rappelle les règles de la charte Destina pour traiter un signalement.',
          mode: 'chat',
        },
        {
          label: 'Rédiger une annonce sobre',
          prompt: 'Aide-moi à rédiger un court message d’annonce bienveillant pour la communauté.',
          mode: 'chat',
        },
        {
          label: 'Limites de Destina IA',
          prompt: 'Quelles sont les limites de sécurité de Destina IA côté administration ?',
          mode: 'chat',
        },
      ];
    case 'space':
      return [
        {
          label: 'Modifier mon profil',
          prompt: 'Comment modifier mon profil et mes préférences dans Plus ?',
          mode: 'chat',
        },
        {
          label: 'Débloquer un membre',
          prompt: 'Comment retrouver la liste des utilisateurs bloqués ?',
          mode: 'chat',
        },
        {
          label: 'Installer Destina',
          prompt: 'Comment installer Destina sur mon téléphone ?',
          mode: 'chat',
        },
      ];
    case 'revelation':
      return [
        {
          label: 'Comment se déroule la révélation ?',
          prompt: 'Que se passe-t-il après avoir accepté ou refusé la révélation ?',
          mode: 'chat',
        },
        {
          label: 'Que partager avec prudence ?',
          prompt: 'Quelles informations puis-je partager sereinement après révélation mutuelle ?',
          mode: 'chat',
        },
      ];
    default:
      return [
        {
          label: 'Envoyer une bouteille',
          prompt: 'Comment envoyer une bouteille anonyme sur Destina ?',
          mode: 'chat',
        },
        {
          label: 'Comprendre un verset',
          prompt: 'Quel passage biblique parle du pardon et de la paix ?',
          mode: 'bible',
        },
        {
          label: 'Règles de Destina',
          prompt: 'Explique-moi simplement comment fonctionne Destina.',
          mode: 'chat',
        },
      ];
  }
}
