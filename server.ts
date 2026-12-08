import 'dotenv/config';
import express from 'express';
import path from 'path';
import dns from 'dns/promises';
import net from 'net';
import { GoogleGenAI } from '@google/genai';

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '1mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const MODEL_ID = 'gemini-4-hydrogen';

const FALLBACK_RATES_USD: Record<string, number> = {
  USD: 1,
  PKR: 278.5,
  GBP: 0.79,
  AED: 3.6725,
  SAR: 3.75,
  CAD: 1.4,
  AUD: 1.54,
  EUR: 0.94,
  TRY: 34.6,
  INR: 84.5,
  CNY: 7.24,
};

let fxCache: { rates: Record<string, number>; lastUpdated: string; live: boolean; expiresAt: number } | null = null;

function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  }
  return trimmed;
}

function extractGroundingSources(response: unknown): Array<{ title: string; uri: string }> {
  const res = response as {
    candidates?: Array<{
      groundingMetadata?: {
        groundingChunks?: Array<{ web?: { uri?: string; title?: string } }>;
      };
    }>;
  };
  const chunks = res.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const seen = new Set<string>();
  const out: Array<{ title: string; uri: string }> = [];
  for (const chunk of chunks) {
    const uri = chunk.web?.uri;
    const title = chunk.web?.title || uri || 'Web Source';
    if (uri && (uri.startsWith('https://') || uri.startsWith('http://')) && !seen.has(uri)) {
      seen.add(uri);
      out.push({ title: String(title).slice(0, 120), uri });
    }
    if (out.length >= 10) break;
  }
  return out;
}

function isPrivateIp(ip: string): boolean {
  if (!net.isIP(ip)) return true;
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a >= 224) return true;
    return false;
  }
  const normalized = ip.toLowerCase();
  return (
    normalized === '::1' ||
    normalized === '::' ||
    normalized.startsWith('fc') ||
    normalized.startsWith('fd') ||
    normalized.startsWith('fe80')
  );
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are permitted.');
  }
  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || hostname === 'localhost' || hostname.endsWith('.local') || hostname.endsWith('.internal')) {
    throw new Error('Local or internal hostnames are not allowed.');
  }
  if (net.isIP(hostname) && isPrivateIp(hostname)) {
    throw new Error('Private IP addresses are not allowed.');
  }
  const lookups = await dns.lookup(hostname, { all: true });
  if (!lookups.length || lookups.some((entry) => isPrivateIp(entry.address))) {
    throw new Error('Resolved host address is not a public endpoint.');
  }
  return parsed;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/exchange-rates', async (_req, res) => {
  if (fxCache && Date.now() < fxCache.expiresAt) {
    res.json({
      base: 'USD',
      rates: fxCache.rates,
      lastUpdated: fxCache.lastUpdated,
      live: fxCache.live,
    });
    return;
  }

  try {
    const resp = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(5000),
    });
    if (!resp.ok) throw new Error('FX upstream error');
    const data = (await resp.json()) as { rates?: Record<string, number>; time_last_update_utc?: string };
    if (data.rates && typeof data.rates.PKR === 'number') {
      const merged: Record<string, number> = { ...FALLBACK_RATES_USD };
      for (const code of Object.keys(FALLBACK_RATES_USD)) {
        if (typeof data.rates[code] === 'number') {
          merged[code] = data.rates[code];
        }
      }
      fxCache = {
        rates: merged,
        lastUpdated: data.time_last_update_utc ?? new Date().toUTCString(),
        live: true,
        expiresAt: Date.now() + 3600_000,
      };
      res.json({ base: 'USD', rates: merged, lastUpdated: fxCache.lastUpdated, live: true });
      return;
    }
    throw new Error('Missing PKR rate');
  } catch {
    res.json({
      base: 'USD',
      rates: FALLBACK_RATES_USD,
      lastUpdated: 'Reference Baseline Rates',
      live: false,
    });
  }
});

app.post('/api/ai/hunt-products', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
    return;
  }

  const body = req.body ?? {};
  const country = String(body.country || 'Pakistan').slice(0, 64);
  const market = String(body.market || 'pakistan').slice(0, 24);
  const period = String(body.period || '14d').slice(0, 12);
  const category = String(body.category || 'All Categories').slice(0, 80);
  const platform = String(body.platform || 'All Platforms').slice(0, 64);
  const currency = String(body.currency || 'PKR').slice(0, 8);
  const demandLevel = String(body.demandLevel || 'all').slice(0, 24);
  const competitionLevel = String(body.competitionLevel || 'all').slice(0, 24);
  const minMarginPct = Math.max(0, Math.min(300, Number(body.minMarginPct ?? 20)));
  const minPrice = body.minPrice ? String(body.minPrice).slice(0, 20) : 'any';
  const maxPrice = body.maxPrice ? String(body.maxPrice).slice(0, 20) : 'any';
  const queryText = String(body.query || '').slice(0, 180);

  const periodLabel = period === '7d' ? 'Last 7 days' : period === '30d' ? 'Last 30 days' : 'Last 14 days';

  const prompt = `You are a Global E-Commerce & Dropshipping Market Research Analyst.
Use Google Search to research current real-world trending e-commerce / dropshipping products matching these parameters:
- Market Focus: ${market === 'pakistan' ? 'Pakistan Local & Cross-Border Market' : 'International / Global E-Commerce'}
- Target Country: ${country}
- Currency: ${currency}
- Research Window: ${periodLabel}
- Product Category: ${category}
- Research Platform Focus: ${platform}
- Demand Filter: ${demandLevel}
- Competition Filter: ${competitionLevel}
- Minimum Desired Profit Margin: ${minMarginPct}%
- Selling Price Range (${currency}): min ${minPrice}, max ${maxPrice}
- Additional Keyword Focus: ${queryText || 'High-velocity practical consumer products'}

CRITICAL ACCURACY RULES:
1. Do NOT invent fake verified order counts or claim actual store sales numbers without evidence. Explicitly mark demandScore as an estimated demand index based on trend signals and marketplace activity.
2. Provide realistic supplierPrice and marketSellingPrice in ${currency} appropriate for ${country}.
3. Map each product's "imageKey" to the closest visual studio match from ONLY these 6 keys:
   "smart_bottle", "mini_blender", "mag_charger", "neck_massager", "galaxy_lamp", "facial_cleanser".
4. Return ONLY valid JSON (no markdown commentary outside JSON) as an object:
{
  "products": [
    {
      "id": "slug-id",
      "title": "Concise Product Name",
      "category": "Matching Category Name",
      "country": "${country}",
      "currency": "${currency}",
      "supplierPrice": 1200,
      "marketSellingPrice": 2100,
      "demandScore": 84,
      "competitionScore": 42,
      "winningScore": 85,
      "trendGrowth": "+32% trend signal (${period})",
      "sources": ["TikTok", "Google Trends", "Daraz"],
      "availability": "In Stock / Multi-Supplier",
      "imageKey": "smart_bottle",
      "overview": "2-sentence factual overview of product utility and why it trends in ${country}.",
      "benefits": ["Benefit 1", "Benefit 2", "Benefit 3", "Benefit 4"],
      "demandBasis": "Estimated demand index from public trend and search signals; not verified unit sales.",
      "aiRecommendation": "High Potential" | "Medium Potential" | "Low Potential",
      "recommendationReason": "1-2 sentence explanation of margin, demand, and risk.",
      "countryComparison": [
        { "country": "Pakistan", "currency": "PKR", "estimatedRetailPrice": 2100, "demandScore": 84, "competitionScore": 42, "notes": "Short regional note" },
        { "country": "United States", "currency": "USD", "estimatedRetailPrice": 24.99, "demandScore": 78, "competitionScore": 61, "notes": "Short regional note" },
        { "country": "United Arab Emirates", "currency": "AED", "estimatedRetailPrice": 55, "demandScore": 80, "competitionScore": 45, "notes": "Short regional note" }
      ]
    }
  ]
}
Return 6 diverse, realistic products ranked by winningScore descending.`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const rawText = stripCodeFences(response.text ?? '{}');
    const jsonStart = rawText.indexOf('{');
    const jsonEnd = rawText.lastIndexOf('}');
    const parsedJson =
      jsonStart >= 0 && jsonEnd > jsonStart
        ? JSON.parse(rawText.slice(jsonStart, jsonEnd + 1))
        : { products: [] };

    const groundingSources = extractGroundingSources(response);
    const validKeys = new Set([
      'smart_bottle',
      'mini_blender',
      'mag_charger',
      'neck_massager',
      'galaxy_lamp',
      'facial_cleanser',
    ]);

    const rawProducts = Array.isArray(parsedJson.products) ? parsedJson.products : [];
    const products = rawProducts.slice(0, 8).map((p: Record<string, unknown>, idx: number) => ({
      id: String(p.id || `ai-prod-${Date.now()}-${idx}`).replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80),
      title: String(p.title || 'Trending Consumer Product').slice(0, 160),
      category: String(p.category || category).slice(0, 80),
      country: String(p.country || country).slice(0, 64),
      currency: String(p.currency || currency).slice(0, 8),
      supplierPrice: Math.max(1, Number(p.supplierPrice) || 1000),
      marketSellingPrice: Math.max(1, Number(p.marketSellingPrice) || 1600),
      demandScore: Math.max(0, Math.min(100, Math.round(Number(p.demandScore) || 75))),
      competitionScore: Math.max(0, Math.min(100, Math.round(Number(p.competitionScore) || 45))),
      winningScore: Math.max(0, Math.min(100, Math.round(Number(p.winningScore) || 78))),
      trendGrowth: String(p.trendGrowth || `Rising signal (${period})`).slice(0, 64),
      sources: Array.isArray(p.sources) ? p.sources.slice(0, 6).map(String) : ['Google Trends', 'TikTok'],
      availability: String(p.availability || 'Supplier Verification Recommended').slice(0, 80),
      imageKey: validKeys.has(String(p.imageKey)) ? String(p.imageKey) : 'smart_bottle',
      overview: String(p.overview || '').slice(0, 400),
      benefits: Array.isArray(p.benefits) ? p.benefits.slice(0, 5).map(String) : [],
      demandBasis: String(
        p.demandBasis || 'Estimated demand index from trend signals; not verified merchant sales data.'
      ).slice(0, 240),
      dataOrigin: 'live_ai_search' as const,
      groundingSources,
      aiRecommendation:
        p.aiRecommendation === 'Medium Potential' || p.aiRecommendation === 'Low Potential'
          ? p.aiRecommendation
          : 'High Potential',
      recommendationReason: String(p.recommendationReason || '').slice(0, 320),
      countryComparison: Array.isArray(p.countryComparison) ? p.countryComparison.slice(0, 5) : [],
    }));

    res.json({ products, groundingSources });
  } catch (err) {
    console.error('Hunt API error:', err);
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to execute AI product research.',
    });
  }
});

app.post('/api/ai/analyze-product', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
    return;
  }

  const product = req.body?.product;
  const targetCountry = String(req.body?.targetCountry || product?.country || 'Pakistan').slice(0, 64);
  if (!product || !product.title) {
    res.status(400).json({ error: 'Product details are required.' });
    return;
  }

  const prompt = `Perform an honest, data-grounded e-commerce & dropshipping product viability analysis for:
Product: ${String(product.title).slice(0, 160)}
Category: ${String(product.category || 'General').slice(0, 80)}
Target Country: ${targetCountry}
Supplier Cost: ${product.supplierPrice} ${product.currency}
Estimated Selling Price: ${product.marketSellingPrice} ${product.currency}
Observed Sources: ${(product.sources || []).join(', ')}

Rules:
- Never fabricate verified sales numbers or fake order counts. Distinguish estimated demand signals from actual store sales.
- Provide an objective Winning Product Score (0-100) and classify recommendation strictly as one of: "High Potential", "Medium Potential", or "Low Potential".
- Explain concrete reasons for the recommendation, risks (COD returns, shipping weight, saturation, warranty), and cross-country demand across Pakistan, United States, United Kingdom, UAE, and Saudi Arabia.

Return ONLY valid JSON:
{
  "overview": "Detailed 2-3 sentence product positioning overview.",
  "marketDemand": "Assessment of estimated consumer demand and seasonality.",
  "competitionAnalysis": "Ad saturation and marketplace competition assessment.",
  "recentTrendSignals": ["Signal 1", "Signal 2", "Signal 3"],
  "countryWiseDemand": [
    { "country": "Pakistan", "currency": "PKR", "estimatedRetailPrice": 2100, "demandScore": 84, "competitionScore": 44, "notes": "COD market fit" },
    { "country": "United States", "currency": "USD", "estimatedRetailPrice": 29.99, "demandScore": 79, "competitionScore": 65, "notes": "DTC / Amazon fit" },
    { "country": "United Kingdom", "currency": "GBP", "estimatedRetailPrice": 24.99, "demandScore": 81, "competitionScore": 52, "notes": "Strong gifting potential" },
    { "country": "United Arab Emirates", "currency": "AED", "estimatedRetailPrice": 69, "demandScore": 83, "competitionScore": 46, "notes": "High AOV urban delivery" },
    { "country": "Saudi Arabia", "currency": "SAR", "estimatedRetailPrice": 75, "demandScore": 80, "competitionScore": 43, "notes": "Arabic/English ad demand" }
  ],
  "advertisingPotential": "Best ad hooks, video angles, and target audiences.",
  "potentialRisks": ["Risk 1", "Risk 2", "Risk 3"],
  "winningScore": 84,
  "recommendation": "High Potential",
  "recommendationReasons": ["Reason 1", "Reason 2", "Reason 3"]
}`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    const rawText = stripCodeFences(response.text ?? '{}');
    const jsonStart = rawText.indexOf('{');
    const jsonEnd = rawText.lastIndexOf('}');
    const parsed = jsonStart >= 0 && jsonEnd > jsonStart ? JSON.parse(rawText.slice(jsonStart, jsonEnd + 1)) : {};
    const groundingSources = extractGroundingSources(response);

    res.json({
      analysis: {
        productId: String(product.id || 'product'),
        overview: String(parsed.overview || product.overview || ''),
        marketDemand: String(parsed.marketDemand || ''),
        competitionAnalysis: String(parsed.competitionAnalysis || ''),
        recentTrendSignals: Array.isArray(parsed.recentTrendSignals) ? parsed.recentTrendSignals.slice(0, 6).map(String) : [],
        countryWiseDemand: Array.isArray(parsed.countryWiseDemand) ? parsed.countryWiseDemand.slice(0, 6) : [],
        advertisingPotential: String(parsed.advertisingPotential || ''),
        potentialRisks: Array.isArray(parsed.potentialRisks) ? parsed.potentialRisks.slice(0, 6).map(String) : [],
        winningScore: Math.max(0, Math.min(100, Math.round(Number(parsed.winningScore) || product.winningScore || 75))),
        recommendation:
          parsed.recommendation === 'Medium Potential' || parsed.recommendation === 'Low Potential'
            ? parsed.recommendation
            : 'High Potential',
        recommendationReasons: Array.isArray(parsed.recommendationReasons)
          ? parsed.recommendationReasons.slice(0, 5).map(String)
          : [],
        groundingSources,
      },
    });
  } catch (err) {
    console.error('Analyze API error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate AI analysis.' });
  }
});

app.post('/api/ai/generate-poster-copy', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
    return;
  }

  const body = req.body ?? {};
  const product = body.product ?? {};
  const language = String(body.language || 'urdu');
  const sellingPriceDisplay = String(body.sellingPriceDisplay || 'PKR 1,200');
  const codEnabled = Boolean(body.codEnabled);
  const freeDeliveryEnabled = Boolean(body.freeDeliveryEnabled);
  const variationSeed = Number(body.variation || 1);

  const langDirective =
    language === 'urdu'
      ? 'Write headline, subheadline, benefits (3-4 concise bullets), and ctaText in natural, persuasive Urdu script (اردو). Keep socialCaption in Urdu + concise hashtags.'
      : language === 'roman_urdu'
        ? 'Write headline, subheadline, benefits (3-4 concise bullets), ctaText, and socialCaption in natural Pakistani Roman Urdu (e.g. "Abhi Order Karein").'
        : 'Write headline, subheadline, benefits (3-4 concise bullets), ctaText, and socialCaption in crisp high-converting English.';

  const prompt = `Create an authentic e-commerce advertisement poster copy variation #${variationSeed} for this exact product:
Product Name: ${String(product.title || 'Featured Product').slice(0, 160)}
Verified Product Overview: ${String(product.overview || '').slice(0, 400)}
Verified Product Features: ${(Array.isArray(product.benefits) ? product.benefits : []).join(' | ')}
Final Selling Price: ${sellingPriceDisplay}
Cash on Delivery Available: ${codEnabled ? 'Yes' : 'No'}
Free Delivery Available: ${freeDeliveryEnabled ? 'Yes' : 'No'}

Language Requirement: ${langDirective}
CRITICAL RULE: Only state verified features provided above. Never invent medical claims, fake certifications, or unverified specifications.

Return ONLY valid JSON:
{
  "headline": "Short punchy headline (max 55 chars)",
  "subheadline": "Compelling 1-line offer subtitle (max 90 chars)",
  "benefits": ["Benefit 1", "Benefit 2", "Benefit 3"],
  "ctaText": "Short order CTA button label (max 32 chars)",
  "socialCaption": "Engaging social media post caption mentioning price ${sellingPriceDisplay}",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]
}`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });
    const raw = stripCodeFences(response.text ?? '{}');
    const parsed = JSON.parse(raw);
    res.json({
      headline: String(parsed.headline || product.title || '').slice(0, 180),
      subheadline: String(parsed.subheadline || '').slice(0, 240),
      benefits: Array.isArray(parsed.benefits) ? parsed.benefits.slice(0, 4).map(String) : [],
      ctaText: String(parsed.ctaText || 'Order Now').slice(0, 100),
      socialCaption: String(parsed.socialCaption || '').slice(0, 1400),
      hashtags: Array.isArray(parsed.hashtags) ? parsed.hashtags.slice(0, 10).map(String) : [],
    });
  } catch (err) {
    console.error('Poster copy API error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate ad copy.' });
  }
});

app.post('/api/ai/daily-report', async (req, res) => {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in server secrets.' });
    return;
  }

  const country = String(req.body?.country || 'Pakistan').slice(0, 64);
  const categories = Array.isArray(req.body?.categories)
    ? req.body.categories.slice(0, 8).map(String)
    : ['Mobile Gadgets', 'Kitchen Gadgets', 'Home Decor'];

  const prompt = `Generate a Daily AI E-Commerce & Dropshipping Market Research Report using Google Search for:
Target Country: ${country}
Categories: ${categories.join(', ')}

Rules:
- Focus on real, verifiable seasonal & consumer trends. Never invent verified order numbers.
- Return ONLY valid JSON:
{
  "summary": "Executive 2-3 sentence daily market brief.",
  "trendingItems": ["Product 1 — brief signal", "Product 2 — brief signal", "Product 3 — brief signal"],
  "risingDemandItems": ["Rising product 1 — why demand is growing", "Rising product 2 — why demand is growing"],
  "lowCompetitionItems": ["Low competition opportunity 1", "Low competition opportunity 2"],
  "seasonalOpportunities": ["Seasonal insight 1", "Seasonal insight 2"],
  "pakistanHighlights": "2-3 sentence summary of top COD & Daraz/TikTok opportunities in Pakistan right now.",
  "globalHighlights": "2-3 sentence summary of top international (US/UK/UAE/KSA) opportunities right now."
}`;

  try {
    const response = await ai.models.generateContent({
      model: MODEL_ID,
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });
    const rawText = stripCodeFences(response.text ?? '{}');
    const jsonStart = rawText.indexOf('{');
    const jsonEnd = rawText.lastIndexOf('}');
    const parsed = jsonStart >= 0 && jsonEnd > jsonStart ? JSON.parse(rawText.slice(jsonStart, jsonEnd + 1)) : {};
    const groundingSources = extractGroundingSources(response).map((s) => `${s.title} | ${s.uri}`);

    res.json({
      report: {
        country,
        categories,
        summary: String(parsed.summary || '').slice(0, 1400),
        trendingItems: Array.isArray(parsed.trendingItems) ? parsed.trendingItems.slice(0, 8).map(String) : [],
        risingDemandItems: Array.isArray(parsed.risingDemandItems) ? parsed.risingDemandItems.slice(0, 8).map(String) : [],
        lowCompetitionItems: Array.isArray(parsed.lowCompetitionItems) ? parsed.lowCompetitionItems.slice(0, 8).map(String) : [],
        seasonalOpportunities: Array.isArray(parsed.seasonalOpportunities) ? parsed.seasonalOpportunities.slice(0, 6).map(String) : [],
        pakistanHighlights: String(parsed.pakistanHighlights || '').slice(0, 900),
        globalHighlights: String(parsed.globalHighlights || '').slice(0, 900),
        groundingSources,
      },
    });
  } catch (err) {
    console.error('Daily report API error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate daily report.' });
  }
});

app.post('/api/integrations/import-product', async (req, res) => {
  const rawUrl = String(req.body?.url || '').trim();
  const platform = String(req.body?.platform || 'custom_site').slice(0, 64);

  if (!rawUrl) {
    res.status(400).json({ error: 'Please provide a valid store or product URL.' });
    return;
  }

  let safeUrl: URL;
  try {
    safeUrl = await assertSafePublicUrl(rawUrl);
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Blocked URL.' });
    return;
  }

  try {
    // Try Shopify public products JSON if store root or Shopify URL
    if (platform === 'shopify' && !safeUrl.pathname.endsWith('.json')) {
      const shopifyJsonUrl = new URL('/products.json?limit=5', safeUrl.origin);
      const shopResp = await fetch(shopifyJsonUrl.toString(), {
        signal: AbortSignal.timeout(6000),
        headers: { 'User-Agent': 'GlobalAIProductHunter/1.0' },
      });
      if (shopResp.ok) {
        const shopData = (await shopResp.json()) as {
          products?: Array<{
            id: number;
            title: string;
            product_type?: string;
            variants?: Array<{ price?: string; available?: boolean }>;
            images?: Array<{ src?: string }>;
          }>;
        };
        if (Array.isArray(shopData.products) && shopData.products.length > 0) {
          const items = shopData.products.map((item) => ({
            id: `imp-${item.id}`,
            title: String(item.title).slice(0, 160),
            category: String(item.product_type || 'Imported Store Product').slice(0, 80),
            price: Number(item.variants?.[0]?.price) || 0,
            available: item.variants?.[0]?.available !== false ? 'In Stock' : 'Out of Stock',
            imageUrl: item.images?.[0]?.src || '',
          }));
          res.json({ imported: items, sourceType: 'shopify_public_json' });
          return;
        }
      }
    }

    const resp = await fetch(safeUrl.toString(), {
      signal: AbortSignal.timeout(7000),
      headers: { 'User-Agent': 'GlobalAIProductHunter/1.0' },
    });
    if (!resp.ok) {
      res.status(422).json({
        error: `Store returned HTTP ${resp.status}. Protected or private stores require API credentials or public product URLs.`,
      });
      return;
    }

    const html = (await resp.text()).slice(0, 260_000);
    const titleMatch =
      html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const priceMatch =
      html.match(/<meta[^>]+property=["'](?:product:price:amount|og:price:amount)["'][^>]+content=["']([^"']+)["']/i);
    const currencyMatch =
      html.match(/<meta[^>]+property=["'](?:product:price:currency|og:price:currency)["'][^>]+content=["']([^"']+)["']/i);

    const extractedTitle = titleMatch?.[1]?.trim() || safeUrl.hostname;
    const extractedPrice = priceMatch?.[1] ? Number(priceMatch[1].replace(/[^0-9.]/g, '')) : 0;

    res.json({
      imported: [
        {
          id: `imp-${Date.now()}`,
          title: extractedTitle.slice(0, 160),
          category: 'Imported Product',
          price: Number.isFinite(extractedPrice) ? extractedPrice : 0,
          currency: currencyMatch?.[1] || 'USD',
          available: 'Retrieved from Public Store Page',
          imageUrl: '',
        },
      ],
      sourceType: 'opengraph_metadata',
    });
  } catch (err) {
    res.status(422).json({
      error:
        err instanceof Error
          ? `Could not retrieve storefront metadata: ${err.message}`
          : 'Failed to reach storefront URL.',
    });
  }
});

app.get('/api/social/status', (_req, res) => {
  const metaConfigured = Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
  const tiktokConfigured = Boolean(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET);
  const youtubeConfigured = Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET);

  res.json({
    platforms: {
      facebook_pages: {
        name: 'Facebook Pages',
        oauthConfigured: metaConfigured,
        supportsImagePoster: true,
        supportsScheduling: true,
        requirement: 'Requires Meta Graph API App ID & pages_manage_posts OAuth consent.',
      },
      instagram_business: {
        name: 'Instagram Business',
        oauthConfigured: metaConfigured,
        supportsImagePoster: true,
        supportsScheduling: true,
        requirement: 'Requires Instagram Professional/Business account linked to a Facebook Page.',
      },
      tiktok: {
        name: 'TikTok',
        oauthConfigured: tiktokConfigured,
        supportsImagePoster: true,
        supportsScheduling: false,
        requirement: 'Requires TikTok Content Posting API (Photo/Video) OAuth approval.',
      },
      youtube: {
        name: 'YouTube',
        oauthConfigured: youtubeConfigured,
        supportsImagePoster: false,
        supportsScheduling: true,
        requirement: 'YouTube Data API v3 supports video/Shorts uploads only; static image posters are not supported as video uploads.',
      },
    },
  });
});

app.post('/api/social/publish', (req, res) => {
  const { productTitle, platforms, scheduledFor } = req.body ?? {};
  if (!productTitle || !Array.isArray(platforms) || platforms.length === 0) {
    res.status(400).json({ error: 'Product title and at least one target platform are required.' });
    return;
  }

  const metaConfigured = Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET);
  const tiktokConfigured = Boolean(process.env.TIKTOK_CLIENT_KEY && process.env.TIKTOK_CLIENT_SECRET);
  const youtubeConfigured = Boolean(process.env.YOUTUBE_CLIENT_ID && process.env.YOUTUBE_CLIENT_SECRET);

  const missing: string[] = [];
  for (const p of platforms as string[]) {
    if ((p === 'facebook_pages' || p === 'instagram_business') && !metaConfigured) missing.push(p);
    if (p === 'tiktok' && !tiktokConfigured) missing.push(p);
    if (p === 'youtube' && !youtubeConfigured) missing.push(p);
  }

  if (missing.length > 0) {
    res.json({
      ok: true,
      status: scheduledFor ? 'scheduled_pending_api' : 'approved_pending_api',
      statusNote: `Approved by user. Official OAuth API integration is pending for: ${missing.join(', ')}. Configure platform OAuth credentials on the server to enable direct publishing.`,
    });
    return;
  }

  res.json({
    ok: true,
    status: 'approved_pending_api',
    statusNote: 'Approved for publishing. Complete per-user OAuth token authorization to dispatch live API request.',
  });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Global AI Product Hunter running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
