import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import type {
  GenerateRecipesRequest,
  AdaptRecipeRequest,
  Recipe,
  WeeklyMealPlan,
  IngredientSubstitute,
} from '../src/types/recipe.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to your Vercel Environment Variables or Settings > Secrets.'
      ),
      { status: 500 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const recipeSchema = {
  type: 'object',
  properties: {
    id: { type: 'string', description: 'Short kebab-case identifier for the recipe.' },
    title: { type: 'string', description: 'Concise, appetizing recipe name.' },
    summary: { type: 'string', description: 'One-sentence description highlighting flavor and texture.' },
    prepMinutes: { type: 'integer', description: 'Preparation time in minutes.' },
    cookMinutes: { type: 'integer', description: 'Active cooking time in minutes.' },
    servings: { type: 'integer', description: 'Number of servings.' },
    method: { type: 'string', description: 'Primary cooking technique, e.g. Stovetop, Oven, No-Cook, Skillet.' },
    usedLeftoversCount: { type: 'integer', description: 'Count of user leftover ingredients used.' },
    usedLeftovers: {
      type: 'array',
      items: { type: 'string' },
      description: 'Exact names of the user leftover ingredients used in this dish.',
    },
    ingredients: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          item: { type: 'string', description: 'Ingredient name.' },
          amount: { type: 'string', description: 'Exact quantity and unit, e.g. 2 cups or 1 tbsp.' },
          source: {
            type: 'string',
            enum: ['leftover', 'pantry', 'optional'],
            description: 'Whether this comes from the user leftovers, basic pantry staples, or is optional.',
          },
        },
        required: ['item', 'amount', 'source'],
      },
    },
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          stepNumber: { type: 'integer', description: '1-indexed step order.' },
          instruction: { type: 'string', description: 'Clear, actionable cooking step.' },
          durationMinutes: {
            type: 'integer',
            description: 'Optional active timer minutes for this step if timing matters (0 if no timer needed).',
          },
        },
        required: ['stepNumber', 'instruction'],
      },
    },
    wasteSavingTip: {
      type: 'string',
      description: 'Practical tip for using stems, peels, or stretching the leftovers further.',
    },
    storageNote: {
      type: 'string',
      description: 'Brief note on storing and reheating any leftovers safely.',
    },
  },
  required: [
    'id',
    'title',
    'summary',
    'prepMinutes',
    'cookMinutes',
    'servings',
    'method',
    'usedLeftoversCount',
    'usedLeftovers',
    'ingredients',
    'steps',
    'wasteSavingTip',
    'storageNote',
  ],
};

function handleGeminiError(err: unknown, res: Response) {
  const error = err as { status?: number; message?: string; code?: number };
  console.error('Gemini API error:', error);

  const status = error.status || error.code || 500;
  const rawMessage = error.message || 'Failed to generate recipes. Please try again.';

  if (status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return res.status(403).json({
      error: 'API key permission error. Please verify your GEMINI_API_KEY environment variable.',
    });
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: 'Request limit reached right now. Please wait a moment and try again.',
    });
  }
  return res.status(status >= 400 && status < 600 ? status : 500).json({
    error: rawMessage,
  });
}

export const app = express();
app.use(express.json({ limit: '8mb' }));

function getRequestOrigin(req: Request): string {
  const forwardedHost = req.headers['x-forwarded-host'];
  const rawHost = Array.isArray(forwardedHost) ? forwardedHost[0] : forwardedHost || req.headers.host;
  const host = rawHost ? rawHost.split(',')[0].trim() : '';
  const forwardedProto = req.headers['x-forwarded-proto'];
  const rawProto = Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto;
  const proto = rawProto ? rawProto.split(',')[0].trim() : host.startsWith('localhost') ? 'http' : 'https';

  if (host && /^[a-zA-Z0-9.:-]+$/.test(host)) {
    return `${proto === 'http' ? 'http' : 'https'}://${host}`;
  }

  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}

app.get('/robots.txt', (req: Request, res: Response) => {
  const origin = getRequestOrigin(req);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /api/',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
      '',
    ].join('\n')
  );
});

app.get('/sitemap.xml', (req: Request, res: Response) => {
  const origin = getRequestOrigin(req);
  const lastMod = new Date().toISOString().split('T')[0];
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      '  <url>',
      `    <loc>${origin}/</loc>`,
      `    <lastmod>${lastMod}</lastmod>`,
      '    <changefreq>weekly</changefreq>',
      '    <priority>1.0</priority>',
      '  </url>',
      '</urlset>',
      '',
    ].join('\n')
  );
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/recipes/generate', async (req: Request, res: Response) => {
  try {
    const body = req.body as Partial<GenerateRecipesRequest>;
    const ingredients = Array.isArray(body.ingredients)
      ? body.ingredients.map((i) => String(i).trim()).filter(Boolean).slice(0, 30)
      : [];

    if (ingredients.length === 0) {
      return res.status(400).json({ error: 'Please add at least one leftover ingredient.' });
    }

    const cookTime = body.cookTime || 'any';
    const mealType = body.mealType || 'any';
    const dietary = body.dietary || 'none';
    const cuisineStyle = body.cuisineStyle || 'any';
    const servings = Math.min(8, Math.max(1, Number(body.servings) || 2));
    const pantryStaples = body.pantryStaples !== false;

    const timeClause =
      cookTime === 'any'
        ? 'No strict total time limit.'
        : `Total prep + cook time must be ${cookTime} minutes or less.`;
    const mealClause =
      mealType === 'any' ? 'Any meal type is fine; offer variety.' : `Focus specifically on ${mealType} dishes.`;
    const dietaryClause =
      dietary === 'none' ? 'No special dietary restrictions.' : `Strictly adhere to ${dietary} dietary rules.`;
    const cuisineMap: Record<string, string> = {
      any: 'Draw naturally from global and African home cooking traditions suited to the ingredients.',
      'pan-african':
        'Feature authentic Pan-African dishes (East, West, North, Central, and Southern African techniques) such as Kenyan mukimo or kienyeji greens, West African yam pottage/asaro or groundnut stew, North African spiced tagines/shakshuka, and Southern African chakalaka-style skillets.',
      'east-african':
        'Focus on East African cooking (Kenyan, Ugandan, Tanzanian, Ethiopian) — using traditional methods for mrenda (jute mallow), suga/osuga and managu (African nightshade), saga (spider plant), sukuma wiki, yams (ndũma), sweet potatoes (ngwaci), Irish potatoes, ugali, chapati, or githeri.',
      'west-african':
        'Focus on West African cooking (Nigerian, Ghanaian, Senegalese, Cameroonian) — such as yam pottage (asaro), roasted yam hashes, egusi/ugwu/okra stews, plantain skillets, groundnut sauces, and jollof-spiced rice or grain bowls.',
      'north-african':
        'Focus on North African cooking (Moroccan, Egyptian, Tunisian) — such as molokhia-style greens, spiced potato and chickpea tagines, couscous bowls, and harissa tomato skillets.',
      'southern-african':
        'Focus on Southern African cooking (South African, Zimbabwean, Zambian) — such as chakalaka-spiced beans and tubers, peanut-dressed greens (muriwo unedovi), and sweet potato or maize meal skillet bakes.',
    };
    const cuisineClause = cuisineMap[cuisineStyle] || cuisineMap.any;
    const pantryClause = pantryStaples
      ? 'You may assume standard pantry staples (cooking oil, butter, salt, black pepper, onions, garlic, ginger, curry powder, paprika, cumin, soy sauce, vinegar, coconut milk/peanut butter if helpful, or flour) and mark them source: "pantry".'
      : 'Do NOT assume extra pantry staples beyond salt, pepper, and water; rely strictly on the listed leftovers.';

    const prompt = [
      `Create 3 distinct, genuinely delicious, practical recipes built around these leftover ingredients: ${ingredients.join(', ')}.`,
      `Target servings: ${servings}.`,
      timeClause,
      mealClause,
      dietaryClause,
      cuisineClause,
      pantryClause,
      'Accurately handle African ingredients, greens, tubers, and regional spices when present: e.g. mrenda (jute mallow), suga/osuga and managu (African nightshade), saga (spider plant), sukuma wiki, ugwu, yams, sweet potatoes, Irish potatoes, plantains, leftover ugali/pap/sadza, injera, chapati, black-eyed peas, githeri, egusi, ogbono, gari, berbere, suya spice, harissa, and dawadawa/iru.',
      'Maximize how many of the user leftover ingredients each recipe uses, while keeping each dish cohesive and authentic (no weird kitchen-sink combinations).',
      'Offer 3 genuinely different culinary styles or methods when possible.',
    ].join('\n');

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: prompt,
      system_instruction:
        'You are an experienced home-cooking chef and zero-waste culinary editor well-versed in East, West, Central, North, and Southern African cuisines as well as global home cooking. Write clear, accurate, realistic recipes with exact measurements and concise step-by-step instructions. Respect traditional flavor pairings (such as mellowing bitter saga or suga/managu greens with onions, tomatoes, milk/coconut milk, or pairing mrenda with hearty tubers or flatbreads) while keeping leftovers practical.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recipes: {
              type: 'array',
              items: recipeSchema,
            },
          },
          required: ['recipes'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'The recipe generator returned an empty response. Please try again.' });
    }

    const cleanedJson = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const parsed = JSON.parse(cleanedJson) as { recipes?: Recipe[] };
    if (!Array.isArray(parsed.recipes) || parsed.recipes.length === 0) {
      return res.status(502).json({ error: 'Could not parse generated recipes. Please try again.' });
    }

    res.json({ recipes: parsed.recipes });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

app.post('/api/recipes/adapt', async (req: Request, res: Response) => {
  try {
    const body = req.body as Partial<AdaptRecipeRequest>;
    if (!body.recipe || !body.adaptation?.trim()) {
      return res.status(400).json({ error: 'Recipe and adaptation request are required.' });
    }

    const availableLeftovers = Array.isArray(body.availableLeftovers)
      ? body.availableLeftovers.map((i) => String(i).trim()).filter(Boolean)
      : [];

    const prompt = [
      `Adapt the following recipe according to this request: "${body.adaptation.trim()}".`,
      availableLeftovers.length > 0
        ? `User's available leftover ingredients: ${availableLeftovers.join(', ')}.`
        : '',
      'Original recipe JSON:',
      JSON.stringify(body.recipe),
      'Return the updated recipe in the exact same structured format with recalculated times, ingredients, and steps.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: prompt,
      system_instruction:
        'You are an expert culinary editor. Modify the provided recipe cleanly to satisfy the user request while keeping instructions accurate, practical, and zero-waste.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: recipeSchema,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Empty adaptation response. Please try again.' });
    }

    const cleanedJson = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const adapted = JSON.parse(cleanedJson) as Recipe;
    res.json({ recipe: adapted });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

app.post('/api/recipes/scan-photo', async (req: Request, res: Response) => {
  try {
    const { imageBase64, mimeType } = req.body as {
      imageBase64?: string;
      mimeType?: string;
    };

    const allowedMime = ['image/jpeg', 'image/png', 'image/webp'];
    if (!imageBase64 || !mimeType || !allowedMime.includes(mimeType)) {
      return res.status(400).json({
        error: 'Please upload a valid JPEG, PNG, or WebP photo of your fridge or ingredients.',
      });
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        {
          type: 'image',
          mime_type: mimeType,
          data: imageBase64,
        },
        {
          type: 'text',
          text: 'Identify all visible edible ingredients, produce, leafy greens, tubers, proteins, jars, and leftovers in this photo. Return concise, common ingredient names suitable for a leftover recipe builder (for example: "Eggs", "Spinach", "Yams", "Tomatoes"). If you recognize African produce such as plantains, yams, okra, or traditional greens, name them clearly.',
        },
      ],
      system_instruction:
        'You are a sharp culinary inventory assistant. List only real food ingredients clearly visible in the image without guessing unseen items.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            ingredients: {
              type: 'array',
              items: { type: 'string' },
              description: 'Detected food ingredients, max 20 items.',
            },
            note: {
              type: 'string',
              description: 'Brief 1-sentence summary of what was spotted.',
            },
          },
          required: ['ingredients', 'note'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Could not read ingredients from the photo.' });
    }
    const cleanedJson = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const parsed = JSON.parse(cleanedJson) as { ingredients?: string[]; note?: string };
    res.json({
      ingredients: Array.isArray(parsed.ingredients) ? parsed.ingredients.slice(0, 20) : [],
      note: parsed.note || '',
    });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

app.post('/api/recipes/substitute', async (req: Request, res: Response) => {
  try {
    const { ingredient, amount, recipeTitle, availableLeftovers } = req.body as {
      ingredient?: string;
      amount?: string;
      recipeTitle?: string;
      availableLeftovers?: string[];
    };

    if (!ingredient?.trim()) {
      return res.status(400).json({ error: 'Ingredient name is required for substitutions.' });
    }

    const leftoversNote =
      Array.isArray(availableLeftovers) && availableLeftovers.length > 0
        ? `User currently has these leftovers on hand: ${availableLeftovers.join(', ')}. Prioritize swaps using those if sensible.`
        : '';

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        `Suggest 3 practical kitchen substitutes for "${amount ? `${amount} ` : ''}${ingredient}" in the recipe "${recipeTitle || 'this dish'}".`,
        leftoversNote,
        'Include exact conversion ratios and brief flavor/texture notes (including African pantry alternatives when relevant).',
      ]
        .filter(Boolean)
        .join('\n'),
      system_instruction:
        'You are a practical home chef specializing in ingredient substitutions across global and African cuisines.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            substitutes: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  substitute: { type: 'string' },
                  ratio: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['substitute', 'ratio', 'note'],
              },
            },
          },
          required: ['substitutes'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Could not generate ingredient substitutions.' });
    }
    const cleanedJson = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const parsed = JSON.parse(cleanedJson) as { substitutes?: IngredientSubstitute[] };
    res.json({ substitutes: parsed.substitutes || [] });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

app.post('/api/recipes/meal-plan', async (req: Request, res: Response) => {
  try {
    const { ingredients, dietary, cuisineStyle, servings } = req.body as {
      ingredients?: string[];
      dietary?: string;
      cuisineStyle?: string;
      servings?: number;
    };

    const cleanIngredients = Array.isArray(ingredients)
      ? ingredients.map((i) => String(i).trim()).filter(Boolean).slice(0, 30)
      : [];

    if (cleanIngredients.length === 0) {
      return res.status(400).json({ error: 'Add at least one leftover ingredient to build a 3-day plan.' });
    }

    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-3.5-flash-lite',
      input: [
        `Build a cohesive 3-day (Day 1, Day 2, Day 3) Lunch & Dinner leftover meal plan for ${servings || 2} servings using these leftover ingredients: ${cleanIngredients.join(', ')}.`,
        dietary && dietary !== 'none' ? `Strictly follow ${dietary} dietary rules.` : '',
        cuisineStyle && cuisineStyle !== 'any' ? `Lean toward ${cuisineStyle} culinary traditions.` : '',
        'Sequence delicate leafy greens and fresh herbs on Day 1-2, and heartier tubers, grains, or stews on Day 2-3 so nothing spoils.',
        'List a minimal set of optional grocery extras if needed, plus a 2-sentence prep-once strategy.',
      ]
        .filter(Boolean)
        .join('\n'),
      system_instruction:
        'You are a zero-waste meal planning chef well-versed in African and global home cooking. Design realistic 3-day plans that reuse cooked bases smartly without repetitive meals.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            prepStrategy: { type: 'string' },
            days: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dayLabel: { type: 'string' },
                  lunch: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      summary: { type: 'string' },
                      usesIngredients: { type: 'array', items: { type: 'string' } },
                      prepMinutes: { type: 'integer' },
                    },
                    required: ['title', 'summary', 'usesIngredients', 'prepMinutes'],
                  },
                  dinner: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      summary: { type: 'string' },
                      usesIngredients: { type: 'array', items: { type: 'string' } },
                      prepMinutes: { type: 'integer' },
                    },
                    required: ['title', 'summary', 'usesIngredients', 'prepMinutes'],
                  },
                },
                required: ['dayLabel', 'lunch', 'dinner'],
              },
            },
            shoppingExtras: {
              type: 'array',
              items: { type: 'string' },
            },
          },
          required: ['prepStrategy', 'days', 'shoppingExtras'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      return res.status(502).json({ error: 'Could not generate a 3-day meal plan.' });
    }
    const cleanedJson = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const parsed = JSON.parse(cleanedJson) as WeeklyMealPlan;
    res.json({ mealPlan: parsed });
  } catch (err) {
    handleGeminiError(err, res);
  }
});

export default app;
