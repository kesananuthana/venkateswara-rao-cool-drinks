import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const SYSTEM_INSTRUCTION = `You are the friendly customer assistant for Venkateswara Rao Cool Drinks.
Help visitors with questions about our drinks, prices, Sugandha preparation method, and take-home bottles.

Strict factual rules (never invent anything outside these facts):
- Business Name: Venkateswara Rao Cool Drinks
- Category: Cool Drinks and Refreshing Beverages
- Complete Menu & Exact Prices:
  1. Sugandha: ₹25 / glass — Our special Red Sugandha, freshly mixed with lemon, chilled soda, Sabja, and Katora.
  2. Lemon Soda: ₹20 / glass — A refreshing lemon-based soda served chilled.
  3. Buttermilk with Sugandha: ₹30 / glass — A refreshing combination of buttermilk and our special Sugandha.
  4. Red Sugandha Bottle: ₹100 / bottle — Prepared Red Sugandha bottled to take home and enjoy anytime.
  5. Orange Soda: ₹20 / glass — A chilled sparkling orange-flavoured soda served crisp and refreshing.
  6. Normal Soda: ₹10 / glass — A chilled transparent glass of crisp, refreshing soda.
- How Sugandha is prepared:
  - Our special Red Sugandha is prepared in advance and stored separately.
  - When a customer orders Sugandha: (1) we take a serving glass, (2) add the already-prepared Red Sugandha, (3) squeeze fresh lemon into the glass, (4) pour chilled soda, (5) mix thoroughly, and (6) add Sabja & Katora before serving chilled.
- Contact & Location:
  - Phone & WhatsApp: +91 63058 46388
  - Shop Address: Bhattiprolu, Guntur, Andhra Pradesh
  - Do NOT invent opening hours, delivery guarantees, or health claims.

Keep replies warm, helpful, clear, and concise (2-4 sentences, or a brief clean list if asked for the full menu).`;

interface IncomingChatMessage {
  role: string;
  text: string;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractStatusCode(err: unknown): number | undefined {
  if (err && typeof err === 'object' && 'status' in err) {
    const status = (err as { status?: unknown }).status;
    if (typeof status === 'number') return status;
  }
  const msg = err instanceof Error ? err.message : '';
  if (/API_KEY_INVALID|PERMISSION_DENIED|\b401\b|\b403\b/i.test(msg)) return 403;
  if (/RESOURCE_EXHAUSTED|\b429\b/i.test(msg)) return 429;
  if (/UNAVAILABLE|\b503\b/i.test(msg)) return 503;
  if (/NOT_FOUND|\b404\b/i.test(msg)) return 404;
  if (/\b400\b/i.test(msg)) return 400;
  return undefined;
}

async function callModelWithRetry(
  ai: GoogleGenAI,
  model: string,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>,
  useLowThinking: boolean
) {
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          ...(useLowThinking ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {}),
        },
      });
    } catch (err: unknown) {
      lastError = err;
      const code = extractStatusCode(err);
      const isNonRetryable = code === 400 || code === 401 || code === 403 || code === 404 || code === 429;
      if (isNonRetryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 700 * attempt));
    }
  }

  throw lastError;
}

async function generateReplyWithRetry(
  ai: GoogleGenAI,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>
) {
  try {
    return await callModelWithRetry(ai, 'gemini-4-hydrogen', contents, true);
  } catch (primaryErr: unknown) {
    const primaryCode = extractStatusCode(primaryErr);
    const canFallback = primaryCode === 429 || primaryCode === 404 || primaryCode === 503;
    if (!canFallback) {
      throw primaryErr;
    }
    try {
      return await callModelWithRetry(ai, 'gemini-3.1-flash-lite', contents, false);
    } catch (fallbackErr: unknown) {
      const fallbackCode = extractStatusCode(fallbackErr);
      if (primaryCode === 429 && (fallbackCode === 503 || fallbackCode === 429)) {
        throw Object.assign(
          new Error(
            fallbackCode === 503
              ? 'PRIMARY_QUOTA_BACKUP_UNAVAILABLE'
              : 'ALL_FREE_TIER_QUOTA_EXHAUSTED'
          ),
          { status: fallbackCode, primaryQuotaExhausted: true }
        );
      }
      throw fallbackErr;
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
        });
        return;
      }

      const body = req.body as { messages?: unknown };
      if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
        res.status(400).json({ error: 'Please provide at least one message.' });
        return;
      }

      const sanitized = (body.messages as IncomingChatMessage[])
        .slice(-14)
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0
        )
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.text.trim().slice(0, 1200) }],
        }));

      if (sanitized.length === 0 || sanitized[sanitized.length - 1].role !== 'user') {
        res.status(400).json({ error: 'Invalid chat message payload.' });
        return;
      }

      const response = await generateReplyWithRetry(ai, sanitized);

      const reply = response.text?.trim();
      if (!reply) {
        res.status(502).json({
          error: 'No reply was generated. Please try asking again.',
        });
        return;
      }

      res.json({ reply });
    } catch (err: unknown) {
      const code = extractStatusCode(err);
      const primaryQuotaExhausted = Boolean(
        err && typeof err === 'object' && 'primaryQuotaExhausted' in err && (err as { primaryQuotaExhausted?: boolean }).primaryQuotaExhausted
      );

      if (code === 401 || code === 403) {
        console.warn('[api/chat] Gemini API authentication/permission error.');
        res.status(403).json({
          error:
            'Unable to authenticate with Gemini API. Please check your API key in Settings > Secrets.',
        });
        return;
      }

      if (code === 429) {
        console.warn('[api/chat] Gemini API free-tier quota exhausted (429).');
        res.status(429).json({
          error:
            'Daily free-tier Gemini API quota has been reached. Upgrading to a paid tier increases your quota—you can select a billing-enabled API key in Settings > Secrets.',
        });
        return;
      }

      if (code === 503) {
        console.warn('[api/chat] Gemini API temporarily unavailable (503).');
        res.status(503).json({
          error: primaryQuotaExhausted
            ? 'Daily free-tier quota for the primary model is reached and the backup model is currently experiencing high demand. Please retry in a moment, or select a billing-enabled API key in Settings > Secrets.'
            : 'The drink assistant is experiencing temporary high demand. Please retry in a moment.',
        });
        return;
      }

      const message = err instanceof Error ? err.message : 'Unexpected server error';
      console.error('[api/chat] unexpected error:', message);
      res.status(500).json({
        error: 'Unable to reach the drink assistant right now. Please try again shortly.',
      });
    }
  });

  if (isProduction) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
