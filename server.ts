import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  buildServerConsistencyPrompt,
  validateServerGenerationPayload,
  type ServerImageToImageRequest,
} from './src/lib/consistencyPipeline.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction =
  process.env.NODE_ENV === 'production' ||
  Boolean(process.env.K_SERVICE) ||
  process.env.npm_lifecycle_event === 'start';

const ALLOWED_IMAGE_MODELS = new Set([
  'gemini-nano-banana-3',
  'gemini-3.1-flash-lite-image',
]);
const ALLOWED_ASPECT_RATIOS = new Set(['3:4', '1:1', '4:5', '16:9', '4:3', '2:3', '3:2', '9:16']);
const ALLOWED_IMAGE_SIZES = new Set(['1K', '2K', '4K']);

function createAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMessage = err instanceof Error ? err.message : String(err);
  const statusMatch = rawMessage.match(/\b(400|401|403|404|429|500|503)\b/);
  const status = statusMatch ? Number(statusMatch[1]) : 500;

  if (rawMessage.includes('GEMINI_API_KEY is not configured')) {
    return {
      status: 503,
      message: 'Gemini API key is not configured yet. Please check Settings > Secrets.',
    };
  }
  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID') || status === 403) {
    return {
      status: 403,
      message: 'API key permission error. Please verify your Gemini API key in Settings > Secrets.',
    };
  }
  if (rawMessage.includes('RESOURCE_EXHAUSTED') || status === 429) {
    return {
      status: 429,
      message: 'API quota reached for this model. Try again shortly or verify your billing-enabled key in Settings > Secrets.',
    };
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage || 'Unexpected error communicating with Gemini API.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  /**
   * Analyzes an uploaded product image via gemini-helium to auto-extract
   * detailed product features for Reference Lock consistency.
   */
  app.post('/api/analyze-product', async (req, res) => {
    try {
      const { imageBase64, mimeType } = req.body ?? {};
      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        res.status(400).json({ error: 'Missing imageBase64 payload.' });
        return;
      }
      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/jpeg';

      const ai = createAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are an objective product catalog inspector. Strictly describe ONLY the objective physical attributes of the product visible in the reference image: item category, exact color, surface material, stitching, hardware, and visible text/logo. NEVER add any aesthetic, mood, or beautifying adjectives (such as minimalist, serene, elegant, luxury, editorial, aesthetic, cozy), and NEVER mention or embellish the background or lighting.',
        input: [
          {
            type: 'image',
            mime_type: safeMime,
            data: imageBase64,
          },
          {
            type: 'text',
            text: 'Return a short neutral product_name and one concise, strictly objective English product_details phrase describing only the product category, color, material, and visible markings. Do not describe any background or add beautifying adjectives.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              product_name: {
                type: 'string',
                description: 'Neutral 2-4 word product category name.',
              },
              product_details: {
                type: 'string',
                description:
                  'One strictly objective English phrase stating only item type, exact color, material, stitching, and visible text/logo, with zero aesthetic adjectives or background words.',
              },
            },
            required: ['product_name', 'product_details'],
          },
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Model returned an empty analysis response.' });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        product_name?: string;
        product_details?: string;
      };

      res.json({
        productName: parsed.product_name ?? 'Uploaded Product',
        productDetails: parsed.product_details ?? '',
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  /**
   * Image-to-Image Reference-Lock Lifestyle Generation Pipeline.
   * Dynamically composes product-consistency guardrails around user/preset variables
   * and feeds the reference image + prompt to gemini-nano-banana-3 (default) or gemini-3.1-flash-lite-image.
   */
  app.post('/api/generate-lifestyle', async (req, res) => {
    try {
      const body = (req.body ?? {}) as ServerImageToImageRequest;
      const validation = validateServerGenerationPayload(body);
      if (!validation.valid) {
        res.status(400).json({ error: validation.error });
        return;
      }

      const {
        imageBase64,
        mimeType,
        variables,
        constraints,
        compiledPrompt,
        aspectRatio = '3:4',
        imageSize = '2K',
        model = 'gemini-nano-banana-3',
      } = body;

      const safeModel = ALLOWED_IMAGE_MODELS.has(model)
        ? (model as 'gemini-nano-banana-3' | 'gemini-3.1-flash-lite-image')
        : 'gemini-nano-banana-3';
      const safeAspect = ALLOWED_ASPECT_RATIOS.has(aspectRatio) ? aspectRatio : '3:4';
      const safeSize = ALLOWED_IMAGE_SIZES.has(imageSize) ? imageSize : '2K';
      const safeMime =
        typeof mimeType === 'string' && mimeType.startsWith('image/')
          ? mimeType
          : 'image/jpeg';

      const pipelinePrompt = buildServerConsistencyPrompt({
        variables,
        constraints,
        compiledPrompt,
      });

      const ai = createAiClient();

      const responseFormat: Record<string, string> = {
        type: 'image',
        aspect_ratio: safeAspect,
      };
      if (safeModel === 'gemini-nano-banana-3') {
        responseFormat.image_size = safeSize;
      }

      const interaction = await ai.interactions.create({
        model: safeModel,
        store: false,
        input: [
          {
            type: 'image',
            data: imageBase64,
            mime_type: safeMime,
          },
          {
            type: 'text',
            text: pipelinePrompt.finalPrompt,
          },
        ],
        response_format: responseFormat as never,
      });

      const img = interaction.output_image;
      let outputData = img?.data;
      let outputMime = img?.mime_type || 'image/png';

      if (!outputData) {
        for (const step of interaction.steps ?? []) {
          if (step.type === 'model_output') {
            for (const block of step.content ?? []) {
              if (block.type === 'image' && block.data) {
                outputData = block.data;
                outputMime = block.mime_type || 'image/png';
                break;
              }
            }
          }
          if (outputData) break;
        }
      }

      if (!outputData) {
        res.status(502).json({
          error: `No image was returned by ${safeModel} (status: ${interaction.status ?? 'unknown'}).`,
        });
        return;
      }

      res.json({
        imageUrl: `data:${outputMime};base64,${outputData}`,
        mimeType: outputMime,
        modelUsed: safeModel,
        consistencyLevel: pipelinePrompt.consistencyLevel,
        appliedDirectives: pipelinePrompt.appliedDirectives,
        appliedPrompt: pipelinePrompt.finalPrompt,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Candid Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
