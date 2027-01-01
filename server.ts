import { GoogleGenAI } from '@google/genai';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { filterContactInfo } from './src/lib/contactFilter.ts';
import { moderateText } from './src/lib/moderationFilter.ts';
import { handleDestinaAiRequest } from './server/destinaAiHandler.ts';
import {
  checkSharedRateLimit,
  isOriginAllowed,
  verifyFirebaseIdToken,
  type VerifiedFirebaseUser,
} from './server/firebaseAuth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const geminiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const audioAi = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=(), usb=(), microphone=(self)');
    next();
  });

  // Enforce same-origin on all /api/* mutation/private endpoints
  app.use('/api', (req, res, next) => {
    if (!isOriginAllowed(req.headers.origin, req.headers.host, req.headers['x-forwarded-host'])) {
      res.status(403).json({ error: 'Origine non autorisée.' });
      return;
    }
    next();
  });

  const requireFirebaseAuth = async (
    req: express.Request,
    res: express.Response
  ): Promise<VerifiedFirebaseUser | null> => {
    const user = await verifyFirebaseIdToken(req.headers.authorization);
    if (!user) {
      res.status(401).json({ error: 'Authentification requise.' });
      return null;
    }
    return user;
  };

  // Speech-to-text transcription fallback (authenticated + rate-limited per UID)
  app.post('/api/transcribe-audio', express.json({ limit: '4mb' }), async (req, res) => {
    const user = await requireFirebaseAuth(req, res);
    if (!user) return;
    const rl = checkSharedRateLimit(`transcribe:${user.uid}`, {
      windowMs: 10 * 60 * 1000,
      windowMax: 15,
      dayMax: 60,
    });
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({ error: 'Limite de transcription vocale atteinte. Patientez un instant.' });
      return;
    }
    const rawBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const rawMime = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'audio/webm';
    const langHint = typeof req.body?.lang === 'string' ? req.body.lang.trim() : 'fr';

    if (!rawBase64 || rawBase64.length < 32 || rawBase64.length > 3_500_000) {
      res.status(400).json({ error: 'Enregistrement audio vide ou trop long.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY || !audioAi) {
      res.status(503).json({ error: 'Service de transcription vocale indisponible.' });
      return;
    }

    const cleanMime = (rawMime.split(';')[0] || 'audio/webm').toLowerCase();
    const allowedMimes = new Set([
      'audio/webm',
      'audio/mp4',
      'audio/mpeg',
      'audio/mp3',
      'audio/wav',
      'audio/ogg',
      'audio/aac',
      'audio/flac',
    ]);
    const mimeType = allowedMimes.has(cleanMime) ? cleanMime : 'audio/webm';

    try {
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: rawBase64,
            mime_type: mimeType,
          },
          {
            type: 'text',
            text: `Transcris fidèlement cet enregistrement vocal en texte brut (langue principale : ${langHint}). Retourne uniquement les mots prononcés, sans guillemets ni commentaire.`,
          },
        ],
        store: false,
      });

      const text = (interaction.output_text || '').trim();
      res.json({ text });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur de transcription vocale.';
      console.error('Gemini transcribe-audio error:', message);
      res.status(502).json({ error: 'Impossible de transcrire ce message vocal pour le moment.' });
    }
  });

  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'destina', serverTimeMs: Date.now() });
  });

  // Authoritative server time for the 7-day encounter countdown
  app.get('/api/time', (_req, res) => {
    const now = Date.now();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ serverTimeMs: now, iso: new Date(now).toISOString() });
  });

  // Server-verified role check (keeps admin email out of public client bundle)
  app.get('/api/auth-me', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const user = await requireFirebaseAuth(req, res);
    if (!user) return;
    res.json({
      ok: true,
      uid: user.uid,
      emailVerified: user.emailVerified,
      isAdmin: user.isAdmin,
    });
  });

  // Destina IA — global assistant & writing/biblical helper (authenticated + rate-limited per UID)
  app.post('/api/destina-ai', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const user = await requireFirebaseAuth(req, res);
    if (!user) return;
    const forwarded = req.headers['x-forwarded-for'];
    const ipHeader = Array.isArray(forwarded) ? forwarded[0] : forwarded || req.ip;
    const result = await handleDestinaAiRequest(req.body, ipHeader, user.uid);
    if (result.status === 429 && 'retryAfterSec' in result.body && result.body.retryAfterSec) {
      res.setHeader('Retry-After', String(result.body.retryAfterSec));
    }
    res.status(result.status).json(result.body);
  });

  // Server-side contact & identity filtering (authenticated + rate-limited per UID)
  app.post('/api/filter-contact', async (req, res) => {
    const user = await requireFirebaseAuth(req, res);
    if (!user) return;
    const rl = checkSharedRateLimit(`filter:${user.uid}`, {
      windowMs: 60_000,
      windowMax: 120,
      dayMax: 2000,
    });
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({ error: 'Trop de requêtes. Veuillez patienter un instant.' });
      return;
    }
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const blockedNames = Array.isArray(req.body?.blockedNames)
      ? req.body.blockedNames
          .filter((n: unknown): n is string => typeof n === 'string' && n.trim().length > 0)
          .slice(0, 10)
      : undefined;
    const maskNames = req.body?.maskNames !== false;
    if (!rawText || rawText.length > 2000) {
      res.status(400).json({ error: 'Texte invalide ou trop long.' });
      return;
    }
    const result = filterContactInfo(rawText, { blockedNames, maskNames });
    res.json(result);
  });

  // Server-side content moderation check (authenticated + rate-limited per UID)
  app.post('/api/moderate-content', async (req, res) => {
    const user = await requireFirebaseAuth(req, res);
    if (!user) return;
    const rl = checkSharedRateLimit(`moderate:${user.uid}`, {
      windowMs: 60_000,
      windowMax: 120,
      dayMax: 2000,
    });
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({ error: 'Trop de requêtes. Veuillez patienter un instant.' });
      return;
    }
    const rawText = typeof req.body?.text === 'string' ? req.body.text : '';
    const allowContactInfo = Boolean(req.body?.allowContactInfo);
    if (!rawText || rawText.length > 2500) {
      res.status(400).json({ error: 'Texte invalide ou trop long.' });
      return;
    }
    const mod = moderateText(rawText, { allowContactInfo });
    res.json(mod);
  });

  // Server-side Gemini analysis of bottle theme + message content (authenticated + rate-limited per UID)
  app.post('/api/analyze-bottle', async (req, res) => {
    const user = await requireFirebaseAuth(req, res);
    if (!user) return;
    const rl = checkSharedRateLimit(`analyze:${user.uid}`, {
      windowMs: 10 * 60 * 1000,
      windowMax: 15,
      dayMax: 60,
    });
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec));
      res.status(429).json({ error: 'Trop d’analyses demandées. Réessayez dans un instant.' });
      return;
    }
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const content = typeof req.body?.content === 'string' ? req.body.content.trim() : '';
    const senderGender =
      req.body?.senderGender === 'homme' || req.body?.senderGender === 'femme'
        ? req.body.senderGender
        : 'femme';

    if (!category || content.length < 10 || content.length > 1000) {
      res.status(400).json({ error: 'Catégorie ou contenu de bouteille invalide.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'GEMINI_API_KEY non configurée sur le serveur.' });
      return;
    }

    const ai =
      geminiClient ||
      new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          "Tu es le moteur de routage de DESTINA, une application chrétienne de bouteilles à la mer. " +
          "Ton rôle est d'analyser À LA FOIS le thème choisi et le contenu du message pour déterminer si cette bouteille doit être envoyée exclusivement au sexe opposé ('opposite') ou si n'importe quel sexe peut la recevoir et y répondre ('all'). " +
          "Règles : " +
          "1) Choisis 'opposite' si le thème est orienté rencontre sentimentale/couple ('Romance chrétienne') ou si le message exprime une recherche amoureuse, de couple, de fiançailles/mariage, de séduction ou s'adresse explicitement au sexe opposé. " +
          "2) Choisis 'all' si le thème et le contenu concernent la prière, un conseil de vie/foi, un témoignage, une réflexion biblique, un encouragement, l'amitié, la communication générale ou une discussion ouverte à tous (sauf si le message lui-même exprime clairement une démarche sentimentale ou vise exclusivement le sexe opposé). " +
          "Réponds uniquement en JSON valide avec `audience` ('opposite' ou 'all') et `reason` (courte phrase claire en français de 60 à 140 caractères expliquant le choix).",
        input: `Sexe de l'auteur : ${senderGender}\nThème sélectionné : ${category}\nMessage : """${content.slice(0, 600)}"""`,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              audience: {
                type: 'string',
                enum: ['opposite', 'all'],
                description: "'opposite' si exclusivement sexe opposé, 'all' si ouvert aux femmes et aux hommes.",
              },
              reason: {
                type: 'string',
                description: 'Courte justification en français destinée à l’utilisateur.',
              },
            },
            required: ['audience', 'reason'],
          },
        },
        store: false,
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        res.status(502).json({ error: 'Réponse vide du service d’analyse.' });
        return;
      }

      const parsed = JSON.parse(rawOutput) as { audience?: string; reason?: string };
      const audience = parsed.audience === 'opposite' ? 'opposite' : parsed.audience === 'all' ? 'all' : null;
      if (!audience) {
        res.status(502).json({ error: 'Format d’analyse inattendu.' });
        return;
      }

      const reason =
        typeof parsed.reason === 'string' && parsed.reason.trim()
          ? parsed.reason.trim().slice(0, 180)
          : audience === 'opposite'
          ? 'Destinée au sexe opposé selon le thème et le message.'
          : 'Ouverte à tous (femmes et hommes) selon le thème et le message.';

      res.json({ audience, reason });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur d’analyse Gemini.';
      console.error('Gemini analyze-bottle error:', message);
      res.status(502).json({ error: message });
    }
  });

  // Mount Vite middleware in development, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    // Serve a clean no-WebSocket @vite/client stub since HMR is disabled in preview
    app.get('/@vite/client', (_req, res) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url) {
  return url;
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`DESTINA server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start DESTINA server:', err);
  process.exit(1);
});
