import { handleDestinaAiRequest, type DestinaAiRequestBody } from '../server/destinaAiHandler.ts';

interface VercelLikeRequest {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelLikeResponse {
  status: (code: number) => VercelLikeResponse;
  json: (payload: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

/**
 * Fonction serverless Vercel (compatible Vercel Hobby / gratuit).
 * Route : POST /api/destina-ai
 * Variable d'environnement requise côté Vercel (privée, JAMAIS VITE_*) :
 *   GEMINI_API_KEY
 * Variables optionnelles :
 *   DESTINA_AI_DAILY_LIMIT (défaut : 30)
 *   DESTINA_AI_WINDOW_LIMIT (défaut : 12 par 10 min)
 */
export default async function handler(req: VercelLikeRequest, res: VercelLikeResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({
      ok: false,
      code: 'invalid',
      error: 'Méthode non autorisée. Utilisez POST.',
    });
    return;
  }

  let parsedBody: DestinaAiRequestBody | undefined;
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as DestinaAiRequestBody;
    } catch {
      res.status(400).json({
        ok: false,
        code: 'invalid',
        error: 'Format JSON invalide.',
      });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as DestinaAiRequestBody;
  }

  const forwarded = req.headers?.['x-forwarded-for'];
  const ipHeader = Array.isArray(forwarded) ? forwarded[0] : forwarded;

  const result = await handleDestinaAiRequest(parsedBody, ipHeader);
  if (result.status === 429 && 'retryAfterSec' in result.body && result.body.retryAfterSec) {
    res.setHeader('Retry-After', String(result.body.retryAfterSec));
  }
  res.status(result.status).json(result.body);
}
