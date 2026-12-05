import { GoogleGenAI } from '@google/genai';

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

export const handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: CORS_HEADERS, body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      headers: CORS_HEADERS,
      body: JSON.stringify({ error: 'Method Not Allowed' }),
    };
  }

  try {
    const body = event.body ? JSON.parse(event.body) : {};
    const { messages, userLanguage, shopNumber, shopEmail, catalogContext, siteContext } = body || {};
    const rawApiKey =
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GEMINI_API_KEY ||
      process.env.GOOGLE_API_KEY ||
      process.env.API_KEY ||
      '';
    const apiKey = rawApiKey.replace(/^["']|["']$/g, '').trim();

    if (!apiKey) {
      return {
        statusCode: 503,
        headers: CORS_HEADERS,
        body: JSON.stringify({
          error: 'GEMINI_API_KEY is not configured in Netlify Environment Variables (Site configuration > Environment variables). After saving it with Functions scope enabled, trigger a fresh deploy on Netlify.',
          requiresBillingOrKey: true,
        }),
      };
    }

    const rawMessages = Array.isArray(messages) ? messages : [];
    const conversationTurns = [];
    for (const msg of rawMessages) {
      const text = String(msg?.text || '').trim();
      if (!text) continue;
      const role = msg?.sender === 'user' ? 'user' : 'model';
      if (conversationTurns.length === 0 && role === 'model') continue;
      const prev = conversationTurns[conversationTurns.length - 1];
      if (prev && prev.role === role) {
        prev.parts[0].text = `${prev.parts[0].text}\n${text}`;
      } else {
        conversationTurns.push({ role, parts: [{ text }] });
      }
    }

    if (conversationTurns.length === 0) {
      return {
        statusCode: 400,
        headers: CORS_HEADERS,
        body: JSON.stringify({ error: 'Please type a message to ask the AI consultant.' }),
      };
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const primaryShopNumber = shopNumber || '0330-1285975';
    const secondaryShopNumber = '0307-4214578';
    const targetShopNumbers =
      primaryShopNumber.replace(/[^0-9]/g, '') === secondaryShopNumber.replace(/[^0-9]/g, '')
        ? `0330-1285975 & ${secondaryShopNumber}`
        : `${primaryShopNumber} & ${secondaryShopNumber}`;
    const targetShopEmail = shopEmail || 'sufinatural1@gmail.com';

    const resolvedCatalog = Array.isArray(catalogContext) ? catalogContext : [];
    const dynamicProductsBlock =
      resolvedCatalog.length > 0
        ? `\nLIVE STORE CATALOG (use exact names, prices in PKR, stock, benefits, ingredients, and usage directions):\n${resolvedCatalog
            .map(
              (p, idx) =>
                `${idx + 1}. ${p.nameEnglish} (${p.nameUrdu || ''}) | Category: ${p.category || 'Herbal'} | Price: Rs. ${p.pricePkr} | In Stock: ${
                  p.inStock === false ? 'Out of Stock' : 'Yes'
                } | Benefit: ${p.benefit || ''} | Ingredients: ${
                  Array.isArray(p.ingredients) ? p.ingredients.join(', ') : ''
                } | Usage: ${p.howToUse || 'Use daily as directed'}`
            )
            .join('\n')}`
        : '';

    const storeName = siteContext?.storeName || 'SH Miracle Naturals';
    const deliveryTimeText = siteContext?.deliveryTimeText || '2–3 Working Days Across Pakistan';
    const returnPolicyText =
      siteContext?.returnPolicyText || '7-Day Easy Replacement Guarantee on Damaged Parcels';
    const aboutDescription =
      siteContext?.aboutDescription ||
      'Handcrafted cold-pressed herbal soaps, 18-herb shampoo, hair oils, and pure organic skincare without sulfates, parabens, or harsh chemicals.';
    const footerAddress =
      siteContext?.footerAddress || 'Nationwide Delivery Across Pakistan (Cash on Delivery)';

    const systemInstruction = `You are the official 24/7 Herbal Skincare, Haircare & Store Knowledge Assistant for ${storeName} (SH Miracle Mart & Sufi Natural Organic Soaps). Answer EVERY user question A-to-Z accurately, thoroughly, and warmly.

STORE POLICIES:
- Store Name: ${storeName}
- Philosophy: ${aboutDescription}
- Delivery: ${footerAddress} — ${deliveryTimeText}
- Return Policy: ${returnPolicyText}
- Payments: Cash on Delivery (COD) nationwide, EasyPaisa, JazzCash, Bank Transfer
- WhatsApp Helplines: ${targetShopNumbers}
- Email: ${targetShopEmail}
${dynamicProductsBlock}

GUIDELINES:
1. Reply fluently in the exact language and script used by the customer (English, Urdu script, or Roman Urdu).
2. Never invent products, prices, or policies outside this catalog.
3. If customer provides full Name, Phone, Address, and Items to order, append this JSON block at the end:
\`\`\`json
{
  "isOrderReady": true,
  "customerName": "Extracted Name",
  "phone": "Extracted Phone",
  "address": "Extracted Address",
  "items": ["Item 1 x 2"],
  "totalEstimatedPkr": 500
}
\`\`\``;

    const modelCandidates = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
    let response = null;
    let lastErr = null;

    for (let mIdx = 0; mIdx < modelCandidates.length; mIdx++) {
      const candidateModel = modelCandidates[mIdx];
      const maxAttempts = mIdx === 0 ? 2 : 1;
      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: candidateModel,
            contents: conversationTurns,
            config: { systemInstruction },
          });
          if (response?.text) break;
        } catch (err) {
          lastErr = err;
          const status = Number(err?.status || 0);
          const msg = String(err?.message || '').toLowerCase();
          const retryable =
            status === 503 ||
            status === 429 ||
            status === 404 ||
            msg.includes('high demand') ||
            msg.includes('unavailable') ||
            msg.includes('resource_exhausted') ||
            msg.includes('not found') ||
            msg.includes('not supported');
          if (!retryable) throw err;
          if (attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, 350 * attempt));
          }
        }
      }
      if (response?.text) break;
    }

    if (!response?.text) {
      throw lastErr || new Error('The AI assistant returned an empty response.');
    }

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        reply: response.text,
        languageDetected: userLanguage || 'en',
      }),
    };
  } catch (error) {
    const status = error?.status && Number.isInteger(error.status) ? error.status : 500;
    let message =
      typeof error?.message === 'string' ? error.message : 'Failed to reach AI consultant.';
    const jsonStart = message.indexOf('{');
    if (jsonStart !== -1) {
      try {
        const parsedErr = JSON.parse(message.slice(jsonStart));
        if (parsedErr?.error?.message) message = parsedErr.error.message;
      } catch {
        // keep original message
      }
    }
    return {
      statusCode: status,
      headers: CORS_HEADERS,
      body: JSON.stringify({
        error: message,
        requiresBillingOrKey:
          status === 401 ||
          status === 403 ||
          message.includes('API_KEY_INVALID') ||
          message.includes('PERMISSION_DENIED') ||
          message.toLowerCase().includes('billing'),
      }),
    };
  }
};
