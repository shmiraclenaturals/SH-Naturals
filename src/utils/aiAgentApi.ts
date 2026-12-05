import { auth } from '../firebase';
import {
  AiApprovalLogEntry,
  AiProductDraft,
  MasterPermissionState,
  ProductBoundingBox,
} from '../types/aiAgent';

import { getApiUrl } from './apiBase';

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

export class StaticBackendUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'StaticBackendUnavailableError';
  }
}

export function isStaticBackendUnavailable(err: unknown): boolean {
  return err instanceof StaticBackendUnavailableError;
}

const apiUrl = getApiUrl;

async function parseApiJson(res: Response, fallbackError: string): Promise<any> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const rawText = await res.text().catch(() => '');

  const trimmed = rawText.trim();
  const looksLikeHtml =
    contentType.includes('text/html') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<');

  if (looksLikeHtml || res.status === 404) {
    throw new StaticBackendUnavailableError(
      'Server endpoint is unavailable on static-only hosting. Firestore/Netlify fallback is active.'
    );
  }

  let data: any = {};
  if (trimmed) {
    try {
      data = JSON.parse(trimmed);
    } catch {
      if (!res.ok) {
        throw new Error(`${fallbackError} (HTTP ${res.status})`);
      }
      throw new Error('Server returned an unexpected non-JSON response.');
    }
  }

  if (!res.ok) {
    throw new Error(data?.error || `${fallbackError} (HTTP ${res.status})`);
  }

  return data;
}

async function buildAdminHeaders(adminToken: string): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (adminToken && adminToken !== 'firebase-static') {
    headers.Authorization = `Bearer ${adminToken}`;
  }
  if (auth.currentUser) {
    const fbToken = await auth.currentUser.getIdToken().catch(() => '');
    if (fbToken) {
      headers['X-Firebase-Id-Token'] = fbToken;
      if (!headers.Authorization) {
        headers.Authorization = `Bearer ${fbToken}`;
      }
    }
  }
  return headers;
}

export function validateProductImageFile(file: File): { valid: boolean; reason?: string } {
  const lower = (file.name || '').toLowerCase();
  const hasAllowedExt =
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.png') ||
    lower.endsWith('.webp');
  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_IMAGE_MIME.has(mime) && !hasAllowedExt) {
    return {
      valid: false,
      reason: `Unsupported file "${file.name}". Only JPG, JPEG, PNG, and WebP images are supported.`,
    };
  }
  if (file.size === 0) {
    return { valid: false, reason: `File "${file.name}" is empty (0 bytes).` };
  }
  if (file.size > 10 * 1024 * 1024) {
    return {
      valid: false,
      reason: `File "${file.name}" is ${(file.size / (1024 * 1024)).toFixed(1)} MB (limit is 10 MB per image).`,
    };
  }
  return { valid: true };
}

export function formatBytesHuman(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const idx = dataUrl.indexOf(',');
  if (idx === -1) return 0;
  const b64 = dataUrl.slice(idx + 1);
  return Math.floor((b64.length * 3) / 4);
}

export function readFileAsOriginalDataUrl(file: File): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  mimeType: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        const mimeMatch = dataUrl.match(/^data:([^;]+);/);
        resolve({
          dataUrl,
          width: img.naturalWidth || 800,
          height: img.naturalHeight || 800,
          mimeType: mimeMatch ? mimeMatch[1] : file.type || 'image/jpeg',
        });
      };
      img.onerror = () => reject(new Error(`Invalid or corrupted image: "${file.name}".`));
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function computeImageSha256(dataUrl: string): Promise<string> {
  try {
    const idx = dataUrl.indexOf(',');
    const raw = idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
    const bytes = new TextEncoder().encode(raw);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 24);
  } catch {
    return `${dataUrl.length}-${dataUrl.slice(0, 32)}`;
  }
}

export function normalizeSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

export function findDuplicateReason(
  candidate: {
    id: string;
    fileName: string;
    imageHash: string;
    productName?: string;
  },
  existingDrafts: AiProductDraft[],
  existingCatalogNames: string[]
): string | undefined {
  const hashHit = existingDrafts.find(
    (d) => d.id !== candidate.id && d.imageHash && d.imageHash === candidate.imageHash
  );
  if (hashHit) {
    return `Identical image file already in queue (${hashHit.english?.name || hashHit.fileName})`;
  }

  const fileHit = existingDrafts.find(
    (d) =>
      d.id !== candidate.id &&
      d.fileName.trim().toLowerCase() === candidate.fileName.trim().toLowerCase()
  );
  if (fileHit) {
    return `Duplicate filename already queued (${fileHit.fileName})`;
  }

  const cleanCandidateName = (candidate.productName || '').trim().toLowerCase();
  if (cleanCandidateName.length >= 4) {
    const liveCatalogHit = existingCatalogNames.find(
      (n) => n.trim().toLowerCase() === cleanCandidateName
    );
    if (liveCatalogHit) {
      return `Matches existing live store product "${liveCatalogHit}"`;
    }
    const draftNameHit = existingDrafts.find(
      (d) =>
        d.id !== candidate.id &&
        d.english?.name?.trim().toLowerCase() === cleanCandidateName
    );
    if (draftNameHit) {
      return `Matches another queued draft "${draftNameHit.english.name}"`;
    }
  }
  return undefined;
}

// Non-destructive Canvas optimization (ONLY run after explicit Owner Approval)
export function optimizeImagePreserveVisuals(
  sourceDataUrl: string,
  maxDim = 1200,
  quality = 0.84
): Promise<{ dataUrl: string; sizeBytes: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ratio = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable.'));
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      const outUrl = canvas.toDataURL('image/jpeg', quality);
      resolve({
        dataUrl: outUrl,
        sizeBytes: estimateDataUrlBytes(outUrl),
        width: w,
        height: h,
      });
    };
    img.onerror = () => reject(new Error('Could not load image for optimization.'));
    img.src = sourceDataUrl;
  });
}

// Convert image to WebP without changing product packaging/labels (ONLY run after explicit Owner Approval)
export function convertImageToWebP(
  sourceDataUrl: string,
  maxDim = 1200,
  quality = 0.86
): Promise<{ dataUrl: string; sizeBytes: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ratio = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
      const w = Math.max(1, Math.round(img.width * ratio));
      const h = Math.max(1, Math.round(img.height * ratio));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable.'));
      ctx.drawImage(img, 0, 0, w, h);
      const outUrl = canvas.toDataURL('image/webp', quality);
      resolve({
        dataUrl: outUrl,
        sizeBytes: estimateDataUrlBytes(outUrl),
        width: w,
        height: h,
      });
    };
    img.onerror = () => reject(new Error('Could not convert image to WebP.'));
    img.src = sourceDataUrl;
  });
}

// Extract Product Only or apply subtle crop/brightness/contrast adjustments without modifying labels (ONLY after approval)
export function transformProductImageCanvas(
  sourceDataUrl: string,
  options: {
    cropBox?: ProductBoundingBox; // 0-1000 normalized
    brightnessPercent?: number; // 80 - 130
    contrastPercent?: number; // 80 - 130
    outputFormat?: 'image/webp' | 'image/jpeg' | 'image/png';
  }
): Promise<{ dataUrl: string; sizeBytes: number; width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const box = options.cropBox || { ymin: 0, xmin: 0, ymax: 1000, xmax: 1000 };
      const sx = Math.max(0, Math.round((Math.min(box.xmin, box.xmax) / 1000) * img.width));
      const sy = Math.max(0, Math.round((Math.min(box.ymin, box.ymax) / 1000) * img.height));
      const sw = Math.max(20, Math.round((Math.abs(box.xmax - box.xmin) / 1000) * img.width));
      const sh = Math.max(20, Math.round((Math.abs(box.ymax - box.ymin) / 1000) * img.height));

      const maxOut = 1000;
      const scale = Math.min(1, maxOut / Math.max(sw, sh));
      const dw = Math.max(1, Math.round(sw * scale));
      const dh = Math.max(1, Math.round(sh * scale));

      const canvas = document.createElement('canvas');
      canvas.width = dw;
      canvas.height = dh;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas context unavailable.'));

      const bright = options.brightnessPercent ?? 100;
      const contrast = options.contrastPercent ?? 100;
      ctx.filter = `brightness(${bright}%) contrast(${contrast}%)`;
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, dw, dh);

      const fmt = options.outputFormat || 'image/webp';
      const outUrl = canvas.toDataURL(fmt, 0.9);
      resolve({
        dataUrl: outUrl,
        sizeBytes: estimateDataUrlBytes(outUrl),
        width: dw,
        height: dh,
      });
    };
    img.onerror = () => reject(new Error('Could not process image edit/extraction.'));
    img.src = sourceDataUrl;
  });
}

// Keep Gemini Vision request compact (<= 850 KB / max 1024px) for serverless 6 MB limits without altering originalDataUrl
export function prepareImageForAnalysis(sourceDataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const isDataUrl = sourceDataUrl.startsWith('data:image/');
    if (isDataUrl && estimateDataUrlBytes(sourceDataUrl) <= 850_000) {
      resolve(sourceDataUrl);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ratio = Math.min(1, 1024 / Math.max(img.width, img.height, 1));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * ratio));
      canvas.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(sourceDataUrl);
        return;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.84));
    };
    img.onerror = () => resolve(sourceDataUrl);
    img.src = sourceDataUrl;
  });
}

export async function fetchAiHealthStatusApi(): Promise<{
  status: string;
  runtime: string;
  geminiConfigured: boolean;
  hint?: string;
}> {
  const res = await fetch(apiUrl('/api/health'), { cache: 'no-store' });
  const data = await parseApiJson(res, 'Could not reach AI health endpoint.');
  return {
    status: String(data?.status || 'ok'),
    runtime: String(data?.runtime || 'unknown'),
    geminiConfigured: Boolean(data?.geminiConfigured),
    hint: typeof data?.hint === 'string' ? data.hint : undefined,
  };
}

export async function fetchAiSettingsApi(adminToken: string): Promise<MasterPermissionState> {
  const headers = await buildAdminHeaders(adminToken);
  const res = await fetch(apiUrl('/api/admin/ai-agent/permission'), { headers });
  const data = await parseApiJson(res, 'Could not load Master Permission state.');
  return data.settings;
}

export async function updateAiSettingsApi(
  adminToken: string,
  payload: {
    masterPermissionEnabled?: boolean;
    emergencyStopActive?: boolean;
    reason?: string;
  }
): Promise<MasterPermissionState> {
  const headers = await buildAdminHeaders(adminToken);
  const res = await fetch(apiUrl('/api/admin/ai-agent/permission'), {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  const data = await parseApiJson(res, 'Could not update permission settings.');
  return data.settings;
}

export async function fetchAiDraftsApi(adminToken: string): Promise<AiProductDraft[]> {
  const headers = await buildAdminHeaders(adminToken);
  const res = await fetch(apiUrl('/api/admin/ai-agent/drafts'), { headers });
  const data = await parseApiJson(res, 'Could not fetch AI drafts.');
  return Array.isArray(data.drafts) ? data.drafts : [];
}

export async function saveAiDraftApi(
  adminToken: string,
  draft: AiProductDraft
): Promise<AiProductDraft> {
  const headers = await buildAdminHeaders(adminToken);
  const res = await fetch(apiUrl('/api/admin/ai-agent/drafts'), {
    method: 'POST',
    headers,
    body: JSON.stringify({
      approvedByOwner: true,
      draft,
    }),
  });
  const data = await parseApiJson(res, 'Could not save AI product draft.');
  return data.draft;
}

export async function deleteAiDraftApi(adminToken: string, draftId: string): Promise<void> {
  const headers = await buildAdminHeaders(adminToken);
  headers['x-owner-approved'] = 'true';
  const res = await fetch(apiUrl(`/api/admin/ai-agent/drafts/${encodeURIComponent(draftId)}`), {
    method: 'DELETE',
    headers,
    body: JSON.stringify({ approvedByOwner: true }),
  });
  await parseApiJson(res, 'Could not delete AI product draft.');
}

export async function fetchAiLogsApi(adminToken: string): Promise<AiApprovalLogEntry[]> {
  const headers = await buildAdminHeaders(adminToken);
  const res = await fetch(apiUrl('/api/admin/ai-agent/logs'), { headers });
  const data = await parseApiJson(res, 'Could not load AI activity logs.');
  return Array.isArray(data.logs) ? data.logs : [];
}

export async function appendAiLogApi(
  adminToken: string,
  entry: Omit<AiApprovalLogEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: number }
): Promise<AiApprovalLogEntry> {
  const headers = await buildAdminHeaders(adminToken);
  const res = await fetch(apiUrl('/api/admin/ai-agent/logs'), {
    method: 'POST',
    headers,
    body: JSON.stringify(entry),
  });
  const data = await parseApiJson(res, 'Could not record activity log.');
  return data.log;
}

export async function uploadAiAssetApi(
  adminToken: string,
  payload: {
    dataUrl: string;
    key: string;
    variant: 'original' | 'optimized' | 'webp' | 'extracted' | 'edited';
  }
): Promise<{ url: string; sizeBytes: number; mimeType: string; variant: string }> {
  const headers = await buildAdminHeaders(adminToken);
  const res = await fetch(apiUrl('/api/admin/ai-agent/upload-asset'), {
    method: 'POST',
    headers,
    body: JSON.stringify({
      ...payload,
      approvedByOwner: true,
    }),
  });
  return parseApiJson(res, 'Image upload failed.');
}

export async function analyzeProductImageApi(
  adminToken: string,
  payload: {
    dataUrl: string;
    fileName: string;
    existingCategories: Array<{ id: string; labelEnglish: string }>;
  },
  signal?: AbortSignal
): Promise<{
  english: AiProductDraft['english'];
  urdu: AiProductDraft['urdu'];
  inspection: AiProductDraft['inspection'];
}> {
  const headers = await buildAdminHeaders(adminToken);
  const preparedUrl = await prepareImageForAnalysis(payload.dataUrl);
  const res = await fetch(apiUrl('/api/admin/ai-agent/analyze-image'), {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      dataUrl: preparedUrl,
      fileName: payload.fileName,
      existingCategories: payload.existingCategories,
    }),
  });

  let data: any;
  try {
    data = await parseApiJson(res, 'Gemini image analysis failed.');
  } catch (err) {
    if (isStaticBackendUnavailable(err)) {
      throw new Error(
        'AI image analysis endpoint (/api/admin/ai-agent/analyze-image) is unavailable on this static host. Deploy netlify.toml + netlify/functions with GEMINI_API_KEY in Netlify Environment Variables, or run npm run dev.'
      );
    }
    throw err;
  }

  if (!data?.analysis?.english || !data?.analysis?.urdu || !data?.analysis?.inspection) {
    throw new Error(
      data?.error || 'AI service returned an incomplete product analysis payload.'
    );
  }

  return data.analysis;
}

export async function downloadProjectZipApi(adminToken: string): Promise<void> {
  const headers = await buildAdminHeaders(adminToken);
  const res = await fetch(apiUrl('/api/admin/export-zip'), { headers });
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!res.ok || contentType.includes('text/html') || contentType.includes('application/json')) {
    if (contentType.includes('text/html') || res.status === 404) {
      throw new Error(
        'Project ZIP export is available when running the Express server (/server.ts) or locally from the workspace root (sh-miracle-naturals-updated.zip).'
      );
    }
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Could not download project ZIP archive.');
  }
  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = 'sh-miracle-naturals-updated.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}
