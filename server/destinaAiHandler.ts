import { GoogleGenAI } from '@google/genai';
import crypto from 'crypto';
import {
  PAGE_LABELS_FR,
  selectRelevantKnowledge,
  type DestinaAiMode,
  type DestinaPageContext,
} from '../src/data/destinaKnowledge.ts';

/**
 * Modèle Gemini utilisé : 'gemini-3.5-flash-lite'
 * Choisi depuis la liste officielle @google/genai pour les tâches texte courantes
 * (conversation généraliste, correction, reformulation, guidage, explications bibliques).
 * Ultra-rapide (~1 s) et compatible avec le niveau gratuit de Gemini API.
 */
export const DESTINA_AI_MODEL = 'gemini-3.5-flash-lite';
const UPSTREAM_TIMEOUT_MS = 20_000;

const MAX_MESSAGE_CHARS = 1500;
const MAX_HISTORY_ITEMS = 6;
const MAX_HISTORY_ITEM_CHARS = 900;

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_WINDOW_LIMIT = Math.max(
  3,
  Math.min(60, Number(process.env.DESTINA_AI_WINDOW_LIMIT) || 12)
);
const DEFAULT_DAY_LIMIT = Math.max(
  5,
  Math.min(200, Number(process.env.DESTINA_AI_DAILY_LIMIT) || 30)
);
const DUPLICATE_COOLDOWN_MS = 2500;

interface RateEntry {
  windowHits: number[];
  dayHits: number[];
  lastPromptHash: string;
  lastPromptAt: number;
}

const rateBuckets = new Map<string, RateEntry>();

const ALLOWED_MODES = new Set<DestinaAiMode>([
  'chat',
  'correct',
  'reformulate',
  'warm',
  'respectful',
  'shorten',
  'expand',
  'clarify',
  'alternatives',
  'draft_bottle',
  'draft_community',
  'draft_prayer',
  'draft_chat',
  'bible',
]);

const ALLOWED_PAGES = new Set<DestinaPageContext>([
  'welcome',
  'home',
  'bottle',
  'chat',
  'revelation',
  'community',
  'prayers',
  'bible',
  'space',
  'creations',
  'admin',
  'legal',
]);

const WRITING_MODES = new Set<DestinaAiMode>([
  'correct',
  'reformulate',
  'warm',
  'respectful',
  'shorten',
  'expand',
  'clarify',
  'alternatives',
  'draft_bottle',
  'draft_community',
  'draft_prayer',
  'draft_chat',
]);

export interface DestinaAiHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface DestinaAiRequestBody {
  mode?: unknown;
  page?: unknown;
  message?: unknown;
  draft?: unknown;
  history?: unknown;
  userKey?: unknown;
}

export interface DestinaAiSuccessResponse {
  ok: true;
  reply: string;
  suggestion?: string;
  alternatives?: string[];
  mode: DestinaAiMode;
  model: string;
  remainingToday: number;
}

export interface DestinaAiErrorResponse {
  ok: false;
  error: string;
  code: 'invalid' | 'config' | 'quota' | 'rate_limit' | 'duplicate' | 'unavailable';
  retryAfterSec?: number;
}

function getClientBucketKey(ipHeader: string | undefined, verifiedUid?: string): string {
  if (verifiedUid && /^[a-zA-Z0-9_-]{4,128}$/.test(verifiedUid.trim())) {
    return crypto.createHash('sha256').update(`uid|${verifiedUid.trim()}`).digest('hex').slice(0, 24);
  }
  const ipPart = (ipHeader || 'unknown').split(',')[0]?.trim() || 'unknown';
  return crypto.createHash('sha256').update(`ip|${ipPart}`).digest('hex').slice(0, 24);
}

function pruneBuckets(now: number) {
  if (rateBuckets.size < 400) return;
  for (const [k, v] of rateBuckets.entries()) {
    const stillActive = v.dayHits.some((t) => now - t < DAY_MS);
    if (!stillActive) rateBuckets.delete(k);
  }
}

function checkRateLimit(
  bucketKey: string,
  promptHash: string
):
  | { allowed: true; remainingToday: number }
  | { allowed: false; code: 'rate_limit' | 'quota' | 'duplicate'; retryAfterSec: number; error: string } {
  const now = Date.now();
  pruneBuckets(now);

  const entry: RateEntry = rateBuckets.get(bucketKey) || {
    windowHits: [],
    dayHits: [],
    lastPromptHash: '',
    lastPromptAt: 0,
  };

  entry.windowHits = entry.windowHits.filter((t) => now - t < WINDOW_MS);
  entry.dayHits = entry.dayHits.filter((t) => now - t < DAY_MS);

  if (entry.lastPromptHash === promptHash && now - entry.lastPromptAt < DUPLICATE_COOLDOWN_MS) {
    return {
      allowed: false,
      code: 'duplicate',
      retryAfterSec: 3,
      error: 'Cette même demande vient d’être envoyée. Patientez quelques secondes avant de réessayer.',
    };
  }

  if (entry.dayHits.length >= DEFAULT_DAY_LIMIT) {
    const oldest = entry.dayHits[0] || now;
    const retryAfterSec = Math.max(60, Math.ceil((oldest + DAY_MS - now) / 1000));
    return {
      allowed: false,
      code: 'quota',
      retryAfterSec,
      error: `Vous avez atteint votre limite quotidienne gratuite de ${DEFAULT_DAY_LIMIT} demandes à Destina IA. L’application reste pleinement utilisable sans l’assistant.`,
    };
  }

  if (entry.windowHits.length >= DEFAULT_WINDOW_LIMIT) {
    const oldest = entry.windowHits[0] || now;
    const retryAfterSec = Math.max(10, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    return {
      allowed: false,
      code: 'rate_limit',
      retryAfterSec,
      error: 'Trop de demandes en peu de temps. Merci de patienter un court instant avant de continuer.',
    };
  }

  entry.windowHits.push(now);
  entry.dayHits.push(now);
  entry.lastPromptHash = promptHash;
  entry.lastPromptAt = now;
  rateBuckets.set(bucketKey, entry);

  return {
    allowed: true,
    remainingToday: Math.max(0, DEFAULT_DAY_LIMIT - entry.dayHits.length),
  };
}

function rollbackLastHit(bucketKey: string) {
  const entry = rateBuckets.get(bucketKey);
  if (!entry) return;
  entry.windowHits.pop();
  entry.dayHits.pop();
}

function buildSystemInstruction(
  page: DestinaPageContext,
  mode: DestinaAiMode,
  userPrompt: string
): string {
  const sections = selectRelevantKnowledge(page, mode, userPrompt, 3);
  const knowledgeText = sections.length
    ? `\n\nDOCUMENTATION DESTINA (à utiliser lorsque l’utilisateur pose des questions sur l’application) :\n${sections
        .map((s) => `### ${s.title}\n${s.content}`)
        .join('\n\n')}`
    : '';

  const baseIdentity = [
    'Tu es « Destina IA », signature : « Ton assistant personnel ».',
    'Tu es un assistant conversationnel généraliste, polyvalent, intelligent, bienveillant, naturel, patient, respectueux, pédagogue et encourageant.',
    'Tu n’es pas limité à Destina : tu réponds avec aisance et précision à toutes les questions de la vie quotidienne, culture générale, sciences, histoire, géographie, technologie, éducation, philosophie, religion, spiritualité, Bible, relations humaines et rédaction de textes.',
    `Page actuelle de l’utilisateur sur Destina : ${PAGE_LABELS_FR[page] || page}.`,
    'Langue : français naturel et accessible. Comprends sans reproche les fautes d’orthographe, les formulations courtes ou approximatives.',
    'Longueur : privilégie des réponses claires, concises et directement utiles (évite les longs discours superflus).',
    'Règles essentielles d’honnêteté et de comportement :',
    '- Ne te fais jamais passer pour Dieu, Jésus, un pasteur, un médecin ou un conseiller professionnel.',
    '- Si tu ne connais pas une information avec certitude, reconnais honnêtement ton incertitude, explique ce que tu sais, donne une réponse partielle utile ou pose une question complémentaire (ne reste jamais silencieux et n’invente jamais de certitude).',
    '- N’invente jamais une fonctionnalité, un bouton ou une règle de Destina qui n’est pas dans sa documentation.',
    '- N’encourage jamais l’envoi de coordonnées personnelles avant la révélation mutuelle au 7ᵉ jour.',
    '- Reste toujours courtois, constructif, non moralisateur et respectueux.',
  ].join('\n');

  const biblicalRules = [
    'Directives pour les questions bibliques et spirituelles :',
    '- Réponds avec pédagogie, explique les passages bibliques et fournis des références vérifiables.',
    '- Respecte l’orientation chrétienne adventiste de Destina tout en restant respectueux des autres sensibilités chrétiennes.',
    '- Présente honnêtement les différentes interprétations si elles existent.',
    '- N’invente jamais de verset ni de citation.',
  ].join('\n');

  const writingInstructions: Partial<Record<DestinaAiMode, string>> = {
    correct:
      'Tâche : corrige l’orthographe, la grammaire et la ponctuation du texte fourni sans changer les idées ni le ton personnel de l’auteur.',
    reformulate:
      'Tâche : reformule le texte fourni de façon plus naturelle, fluide et claire tout en préservant exactement les intentions de l’utilisateur.',
    warm:
      'Tâche : rends le texte fourni plus chaleureux et sincère, sans exagération artificielle.',
    respectful:
      'Tâche : rends le texte fourni plus respectueux, doux et bienveillant.',
    shorten:
      'Tâche : raccourcis le texte fourni pour garder l’essentiel de façon claire et percutante.',
    expand:
      'Tâche : développe légèrement l’idée de l’utilisateur de manière naturelle et sincère.',
    clarify:
      'Tâche : clarifie la pensée de l’utilisateur pour qu’elle soit immédiatement compréhensible.',
    alternatives:
      'Tâche : propose 3 formulations différentes et naturelles fidèles à l’intention de l’utilisateur.',
    draft_bottle:
      'Tâche : aide à rédiger une bouteille anonyme Destina sincère et respectueuse. Ne mets jamais de numéro de téléphone, email, WhatsApp ni réseau social.',
    draft_community:
      'Tâche : aide à rédiger une publication bienveillante et authentique pour le Mur communautaire de Destina.',
    draft_prayer:
      'Tâche : aide à formuler une demande de prière ou un témoignage de reconnaissance avec délicatesse et respect.',
    draft_chat:
      'Tâche : aide à rédiger un message privé anonyme respectueux, naturel et adapté à la rencontre de 7 jours.',
  };

  const isBibleQuery =
    mode === 'bible' ||
    /verset|bible|evangile|psaume|jean|romains|matthieu|genese|parabole|dieu|foi|pardon|priere|jesus|creation|ciel|esprit/i.test(
      userPrompt
    );

  if (writingInstructions[mode]) {
    const jsonHint =
      mode === 'alternatives'
        ? 'Réponds en JSON valide avec `reply` (une phrase brève d’accompagnement) et `alternatives` (tableau de 3 textes prêts à être utilisés).'
        : 'Réponds en JSON valide avec `suggestion` (le texte prêt à remplacer le brouillon, SANS guillemets autour ni préambule) et `reply` (une phrase très brève expliquant ce que tu as ajusté ou conseillé).';
    return `${baseIdentity}\n\n${writingInstructions[mode]}\n${jsonHint}${knowledgeText}`;
  }

  if (isBibleQuery) {
    return `${baseIdentity}\n\n${biblicalRules}${knowledgeText}`;
  }

  return `${baseIdentity}\n\n${knowledgeText}`;
}

function sanitizeHistory(raw: unknown): DestinaAiHistoryMessage[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: DestinaAiHistoryMessage[] = [];
  for (const item of raw.slice(-MAX_HISTORY_ITEMS)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as { role?: unknown; text?: unknown };
    if ((rec.role !== 'user' && rec.role !== 'assistant') || typeof rec.text !== 'string') continue;
    const text = rec.text.trim().slice(0, MAX_HISTORY_ITEM_CHARS);
    if (!text) continue;
    cleaned.push({ role: rec.role, text });
  }
  return cleaned;
}

function parseApiError(err: unknown): { status: number; body: DestinaAiErrorResponse } {
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const lower = rawMessage.toLowerCase();

  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return {
      status: 429,
      body: {
        ok: false,
        code: 'quota',
        retryAfterSec: 60,
        error:
          'Le quota gratuit de l’assistant est temporairement atteint. Destina continue de fonctionner normalement : réessayez plus tard.',
      },
    };
  }

  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('403') ||
    lower.includes('unauthorized')
  ) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'config',
        error:
          'Destina IA est momentanément indisponible (configuration du service requise). Les autres fonctionnalités de Destina restent actives.',
      },
    };
  }

  if (
    lower.includes('timeout') ||
    lower.includes('aborted') ||
    lower.includes('deadline')
  ) {
    return {
      status: 504,
      body: {
        ok: false,
        code: 'unavailable',
        error:
          'La réponse de Destina IA a pris trop de temps. Réessayez dans un instant.',
      },
    };
  }

  return {
    status: 502,
    body: {
      ok: false,
      code: 'unavailable',
      error:
        'Destina IA n’a pas pu répondre pour le moment. Vérifiez votre connexion et réessayez dans un instant.',
    },
  };
}

let cachedClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) return null;
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

export async function handleDestinaAiRequest(
  rawBody: DestinaAiRequestBody | undefined,
  ipHeader: string | undefined,
  verifiedUid?: string
): Promise<{ status: number; body: DestinaAiSuccessResponse | DestinaAiErrorResponse }> {
  const mode: DestinaAiMode =
    typeof rawBody?.mode === 'string' && ALLOWED_MODES.has(rawBody.mode as DestinaAiMode)
      ? (rawBody.mode as DestinaAiMode)
      : 'chat';

  const page: DestinaPageContext =
    typeof rawBody?.page === 'string' && ALLOWED_PAGES.has(rawBody.page as DestinaPageContext)
      ? (rawBody.page as DestinaPageContext)
      : 'home';

  const rawMessage = typeof rawBody?.message === 'string' ? rawBody.message.trim() : '';
  const rawDraft = typeof rawBody?.draft === 'string' ? rawBody.draft.trim() : '';

  const combinedText = [rawMessage, rawDraft].filter(Boolean).join('\n\n').trim();
  if (!combinedText) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'invalid',
        error: 'Écrivez une question ou un texte avant d’envoyer votre demande.',
      },
    };
  }

  if (rawMessage.length > MAX_MESSAGE_CHARS || rawDraft.length > MAX_MESSAGE_CHARS) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'invalid',
        error: `Le texte est trop long (maximum ${MAX_MESSAGE_CHARS} caractères par demande).`,
      },
    };
  }

  const ai = getGeminiClient();
  if (!ai) {
    return {
      status: 503,
      body: {
        ok: false,
        code: 'config',
        error:
          'Destina IA n’est pas encore activé sur ce serveur. Toutes les autres fonctionnalités de Destina restent disponibles.',
      },
    };
  }

  const bucketKey = getClientBucketKey(ipHeader, verifiedUid);
  const promptHash = crypto
    .createHash('sha256')
    .update(`${mode}|${page}|${combinedText}`)
    .digest('hex')
    .slice(0, 16);

  const limit = checkRateLimit(bucketKey, promptHash);
  if (!limit.allowed) {
    return {
      status: limit.code === 'duplicate' ? 429 : 429,
      body: {
        ok: false,
        code: limit.code,
        retryAfterSec: limit.retryAfterSec,
        error: limit.error,
      },
    };
  }

  const history = mode === 'chat' || mode === 'bible' ? sanitizeHistory(rawBody?.history) : [];
  const systemInstruction = buildSystemInstruction(page, mode, combinedText);
  const isStructuredWriting = WRITING_MODES.has(mode);

  const composedInput = (() => {
    const parts: string[] = [];
    if (history.length > 0) {
      parts.push('Historique récent de cet échange :');
      for (const h of history) {
        parts.push(`${h.role === 'user' ? 'Utilisateur' : 'Destina IA'} : ${h.text}`);
      }
      parts.push('');
    }
    if (rawDraft) {
      parts.push(`Texte / brouillon soumis par l’utilisateur :\n"""${rawDraft}"""`);
    }
    if (rawMessage) {
      parts.push(
        rawDraft
          ? `Instruction complémentaire : ${rawMessage}`
          : rawMessage
      );
    }
    return parts.join('\n');
  })();

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    const requestPromise = ai.interactions.create({
      model: DESTINA_AI_MODEL,
      system_instruction: systemInstruction,
      input: composedInput,
      ...(isStructuredWriting
        ? {
            response_format: {
              type: 'text' as const,
              mime_type: 'application/json' as const,
              schema:
                mode === 'alternatives'
                  ? {
                      type: 'object' as const,
                      properties: {
                        reply: { type: 'string' as const },
                        alternatives: {
                          type: 'array' as const,
                          items: { type: 'string' as const },
                        },
                      },
                      required: ['reply', 'alternatives'],
                    }
                  : {
                      type: 'object' as const,
                      properties: {
                        reply: { type: 'string' as const },
                        suggestion: { type: 'string' as const },
                      },
                      required: ['reply', 'suggestion'],
                    },
            },
          }
        : {}),
      store: false,
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error('destina_ai_upstream_timeout')), UPSTREAM_TIMEOUT_MS);
    });

    const interaction = await Promise.race([requestPromise, timeoutPromise]);

    const rawOutput = interaction.output_text?.trim();
    if (!rawOutput) {
      rollbackLastHit(bucketKey);
      return {
        status: 502,
        body: {
          ok: false,
          code: 'unavailable',
          error: 'Destina IA a renvoyé une réponse vide. Merci de réessayer.',
        },
      };
    }

    if (isStructuredWriting) {
      try {
        const parsed = JSON.parse(rawOutput) as {
          reply?: unknown;
          suggestion?: unknown;
          alternatives?: unknown;
        };
        const reply =
          typeof parsed.reply === 'string' && parsed.reply.trim()
            ? parsed.reply.trim()
            : 'Voici ma proposition. Vous pouvez l’utiliser, la copier ou garder votre texte original.';
        const suggestion =
          typeof parsed.suggestion === 'string' && parsed.suggestion.trim()
            ? parsed.suggestion.trim()
            : undefined;
        const alternatives = Array.isArray(parsed.alternatives)
          ? parsed.alternatives
              .filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
              .map((a) => a.trim())
              .slice(0, 3)
          : undefined;

        return {
          status: 200,
          body: {
            ok: true,
            reply,
            suggestion,
            alternatives: alternatives?.length ? alternatives : undefined,
            mode,
            model: DESTINA_AI_MODEL,
            remainingToday: limit.remainingToday,
          },
        };
      } catch {
        // Fallback if model returned plain text instead of strict JSON
        return {
          status: 200,
          body: {
            ok: true,
            reply: 'Voici ma proposition à valider avant utilisation.',
            suggestion: rawOutput,
            mode,
            model: DESTINA_AI_MODEL,
            remainingToday: limit.remainingToday,
          },
        };
      }
    }

    return {
      status: 200,
      body: {
        ok: true,
        reply: rawOutput,
        mode,
        model: DESTINA_AI_MODEL,
        remainingToday: limit.remainingToday,
      },
    };
  } catch (err) {
    rollbackLastHit(bucketKey);
    const parsedErr = parseApiError(err);
    console.error('Destina IA error:', parsedErr.body.code, err instanceof Error ? err.message : err);
    return parsedErr;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}
