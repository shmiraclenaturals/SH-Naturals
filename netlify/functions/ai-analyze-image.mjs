import { GoogleGenAI, Type } from '@google/genai';
import fs from 'fs';
import path from 'path';

const DEFAULT_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'alijang6629@gmail.com').trim().toLowerCase();

const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Firebase-Id-Token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function getFirebaseWebApiKey() {
  if (process.env.FIREBASE_WEB_API_KEY) return String(process.env.FIREBASE_WEB_API_KEY).trim();
  const candidates = [
    path.join(process.cwd(), 'firebase-applet-config.json'),
    path.join(import.meta.dirname || process.cwd(), '..', '..', 'firebase-applet-config.json'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
        if (parsed?.apiKey) return String(parsed.apiKey).trim();
      }
    } catch {
      // ignore
    }
  }
  return '';
}

async function verifyPasswordAdminFirebaseToken(idToken) {
  const fbKey = getFirebaseWebApiKey();
  if (!idToken || !fbKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fbKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user || !user.localId || !user.emailVerified) return null;

    let signInProvider = '';
    try {
      const parts = idToken.split('.');
      if (parts.length === 3) {
        const claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
        signInProvider = String(claims?.firebase?.sign_in_provider || '');
      }
    } catch {
      signInProvider = '';
    }

    if (signInProvider !== 'password') return null;

    const email = String(user.email || '').trim().toLowerCase();
    // Authorize bootstrapped owner or check Firestore admins document via REST with caller token
    if (email === DEFAULT_ADMIN_EMAIL) {
      return { uid: String(user.localId), email, role: 'owner' };
    }

    // Verify if team member exists in Firestore /admins/{uid}
    const cfgPath = path.join(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
      const dbId = cfg.firestoreDatabaseId || '(default)';
      const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        cfg.projectId
      )}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(user.localId)}`;
      const docRes = await fetch(adminDocUrl, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (docRes.ok) {
        const docJson = await docRes.json();
        const role = docJson?.fields?.role?.stringValue;
        if (role === 'owner' || role === 'manager') {
          return { uid: String(user.localId), email, role };
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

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
    const authHeader = String(event.headers?.authorization || event.headers?.Authorization || '');
    const fbHeader = String(
      event.headers?.['x-firebase-id-token'] || event.headers?.['X-Firebase-Id-Token'] || ''
    );
    const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const candidateIdToken = fbHeader || (bearer && bearer !== 'firebase-static' ? bearer : '');

    const adminUser = await verifyPasswordAdminFirebaseToken(candidateIdToken);
    if (!adminUser) {
      return {
        statusCode: 401,
        headers: CORS_HEADERS,
        body: JSON.stringify({
          error:
            'Admin Email & Password authentication required. Please sign out and sign back in with your verified Admin Email & Password.',
        }),
      };
    }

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
          error:
            'GEMINI_API_KEY is not configured in Netlify Environment Variables. Add GEMINI_API_KEY (Functions scope) in Netlify Site configuration > Environment variables, then trigger a fresh deploy.',
          requiresBillingOrKey: true,
        }),
      };
    }

    const body = event.body ? JSON.parse(event.body) : {};
    const { dataUrl, fileName, existingCategories } = body || {};
    if (typeof dataUrl !== 'string') {
      return {
        statusCode: 400,
        headers: CORS_HEADERS,
        body: JSON.stringify({ error: 'Valid base64 image dataUrl is required.' }),
      };
    }

    const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/i);
    if (!match) {
      return {
        statusCode: 400,
        headers: CORS_HEADERS,
        body: JSON.stringify({ error: 'Supported image formats: JPG, JPEG, PNG, and WebP only.' }),
      };
    }

    const mimeType = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
    const base64Data = match[2];

    const safeCategories = Array.isArray(existingCategories)
      ? existingCategories
          .slice(0, 50)
          .map((c) => ({
            id: String(c?.id || '').trim().slice(0, 60),
            label: String(c?.labelEnglish || c?.label || c?.id || '').trim().slice(0, 80),
          }))
          .filter((c) => c.id)
      : [
          { id: 'soaps', label: 'Herbal Soaps' },
          { id: 'shampoos', label: 'Herbal Shampoos' },
          { id: 'oils', label: 'Herbal Hair Oils' },
          { id: 'face-wash', label: 'Herbal Face Wash & Toners' },
          { id: 'creams', label: 'Herbal Creams & Care' },
        ];

    const categoryOptionsText = safeCategories
      .map((c) => `- id: "${c.id}" (${c.label})`)
      .join('\n');

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        english: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            shortDescription: { type: Type.STRING },
            longDescription: { type: Type.STRING },
            categoryId: { type: Type.STRING },
            categoryLabel: { type: Type.STRING },
            subcategory: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            searchKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            seoTitle: { type: Type.STRING },
            seoDescription: { type: Type.STRING },
            seoKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            seoSlug: { type: Type.STRING },
            altText: { type: Type.STRING },
          },
          required: [
            'name',
            'shortDescription',
            'longDescription',
            'categoryId',
            'categoryLabel',
            'subcategory',
            'tags',
            'searchKeywords',
            'seoTitle',
            'seoDescription',
            'seoKeywords',
            'seoSlug',
            'altText',
          ],
        },
        urdu: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            shortDescription: { type: Type.STRING },
            longDescription: { type: Type.STRING },
            altText: { type: Type.STRING },
          },
          required: ['name', 'shortDescription', 'longDescription', 'altText'],
        },
        inspection: {
          type: Type.OBJECT,
          properties: {
            visibleText: { type: Type.ARRAY, items: { type: Type.STRING } },
            detectedPackagingSizeOrText: { type: Type.STRING },
            hasTextOverlayOrAd: { type: Type.BOOLEAN },
            adWarningReason: { type: Type.STRING },
            productBoundingBox: {
              type: Type.OBJECT,
              properties: {
                ymin: { type: Type.NUMBER },
                xmin: { type: Type.NUMBER },
                ymax: { type: Type.NUMBER },
                xmax: { type: Type.NUMBER },
              },
              required: ['ymin', 'xmin', 'ymax', 'xmax'],
            },
            uncertainCategory: { type: Type.BOOLEAN },
            suggestedCategoryReason: { type: Type.STRING },
            missingInfo: { type: Type.ARRAY, items: { type: Type.STRING } },
            unverifiedClaims: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'visibleText',
            'detectedPackagingSizeOrText',
            'hasTextOverlayOrAd',
            'adWarningReason',
            'uncertainCategory',
            'suggestedCategoryReason',
            'missingInfo',
            'unverifiedClaims',
          ],
        },
      },
      required: ['english', 'urdu', 'inspection'],
    };

    const systemInstruction = `You are a strictly factual e-commerce product cataloging assistant for SH Miracle Naturals.
CRITICAL ANTI-HALLUCINATION RULES:
1. Analyze ONLY what is genuinely visible in the uploaded product image and its filename ("${String(fileName || '').replace(/"/g, '')}").
2. NEVER invent prices, discounts, stock quantities, hidden ingredients, unprinted net weight/size, certifications, expiry dates, medical cures, guaranteed results, or customer reviews.
3. Always report unverified or missing details in inspection.missingInfo[].
4. Detect flyers/ads/text overlays via inspection.hasTextOverlayOrAd and provide productBoundingBox (ymin, xmin, ymax, xmax 0-1000).
5. Choose english.categoryId STRICTLY from:
${categoryOptionsText}
6. Provide accurate English and authentic Urdu (اردو) product details + SEO fields.`;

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
            contents: {
              parts: [
                { inlineData: { data: base64Data, mimeType } },
                {
                  text: `Inspect this product photo carefully (filename: ${String(fileName || 'product-image').slice(0, 120)}). Return structured JSON.`,
                },
              ],
            },
            config: {
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema,
            },
          });
          if (response?.text) break;
        } catch (err) {
          lastErr = err;
          const errStatus = Number(err?.status || 0);
          const errMsg = String(err?.message || '').toLowerCase();
          const isRetryable =
            errStatus === 503 ||
            errStatus === 429 ||
            errStatus === 404 ||
            errMsg.includes('high demand') ||
            errMsg.includes('unavailable') ||
            errMsg.includes('resource_exhausted') ||
            errMsg.includes('not found') ||
            errMsg.includes('not supported');
          if (!isRetryable) throw err;
          if (attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, 350 * attempt));
          }
        }
      }
      if (response?.text) break;
    }

    if (!response?.text) {
      throw lastErr || new Error('Gemini returned an empty product analysis.');
    }

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ ok: true, analysis: JSON.parse(response.text) }),
    };
  } catch (error) {
    const status = error?.status && Number.isInteger(error.status) ? error.status : 500;
    let message =
      typeof error?.message === 'string' ? error.message : 'Failed to analyze product image.';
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
