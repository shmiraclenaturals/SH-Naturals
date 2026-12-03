// Adaptive client-side image compression for product photos, store logos, and banners.
// Produces compact, self-contained Data URLs (WebP preferred with transparency support)
// so uploaded images persist reliably across localStorage, IndexedDB, Express, Netlify CDN, and Firestore.

function getCompressionBudget(keyHint = 'img'): { maxDim: number; targetMaxChars: number } {
  const hint = keyHint.toLowerCase();
  if (hint.includes('logo')) {
    return { maxDim: 256, targetMaxChars: 46000 };
  }
  if (hint.includes('hero') || hint.includes('promo') || hint.includes('banner')) {
    return { maxDim: 840, targetMaxChars: 82000 };
  }
  return { maxDim: 480, targetMaxChars: 56000 };
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function encodeCanvasToBudget(
  img: HTMLImageElement,
  maxDim: number,
  targetMaxChars: number,
  preferLossyOnly = false
): string {
  const srcW = img.naturalWidth || img.width || maxDim;
  const srcH = img.naturalHeight || img.height || maxDim;

  const tryEncode = (dimLimit: number): string => {
    let width = srcW;
    let height = srcH;
    if (width > height) {
      if (width > dimLimit) {
        height = Math.max(1, Math.round((height * dimLimit) / width));
        width = dimLimit;
      }
    } else if (height > dimLimit) {
      width = Math.max(1, Math.round((width * dimLimit) / height));
      height = dimLimit;
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, width);
    canvas.height = Math.max(1, height);
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const qualities = preferLossyOnly ? [0.76, 0.62, 0.48, 0.36] : [0.84, 0.72, 0.6, 0.46];
    let best = '';
    for (const q of qualities) {
      let encoded = canvas.toDataURL('image/webp', q);
      // Old Safari/browsers may return image/png when webp is unsupported; fallback to jpeg
      if (!encoded.startsWith('data:image/webp')) {
        const jpegCanvas = document.createElement('canvas');
        jpegCanvas.width = canvas.width;
        jpegCanvas.height = canvas.height;
        const jCtx = jpegCanvas.getContext('2d');
        if (jCtx) {
          jCtx.fillStyle = '#FFFFFF';
          jCtx.fillRect(0, 0, jpegCanvas.width, jpegCanvas.height);
          jCtx.drawImage(img, 0, 0, jpegCanvas.width, jpegCanvas.height);
          encoded = jpegCanvas.toDataURL('image/jpeg', q);
        } else {
          encoded = canvas.toDataURL('image/jpeg', q);
        }
      }
      best = encoded;
      if (encoded.length <= targetMaxChars) {
        return encoded;
      }
    }
    return best;
  };

  let attempt = tryEncode(maxDim);
  if (attempt && attempt.length <= targetMaxChars) return attempt;

  // Progressively scale down dimensions only if needed to meet Firestore budget
  const reducedDims = [
    Math.max(128, Math.round(maxDim * 0.75)),
    Math.max(96, Math.round(maxDim * 0.55)),
  ];
  for (const dim of reducedDims) {
    const next = tryEncode(dim);
    if (next && (!attempt || next.length < attempt.length)) {
      attempt = next;
    }
    if (attempt && attempt.length <= targetMaxChars) {
      return attempt;
    }
  }
  return attempt;
}

export async function compressImageFileToCompactDataUrl(
  file: File,
  keyHint = 'img'
): Promise<string> {
  if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(file.name)) {
    throw new Error('براہ کرم درست تصویر (JPG, PNG, WebP, SVG) سلیکٹ کریں');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result;
      if (typeof result === 'string' && result.startsWith('data:image/')) {
        resolve(result);
      } else {
        reject(new Error('تصویر لوڈ کرنے میں مسئلہ آیا'));
      }
    };
    reader.onerror = () => reject(new Error('تصویر لوڈ کرنے میں مسئلہ آیا'));
    reader.readAsDataURL(file);
  });

  const { maxDim, targetMaxChars } = getCompressionBudget(keyHint);

  if (
    (file.type === 'image/svg+xml' || rawDataUrl.startsWith('data:image/svg+xml')) &&
    rawDataUrl.length <= targetMaxChars
  ) {
    return rawDataUrl;
  }

  try {
    const img = await loadHtmlImage(rawDataUrl);
    const compressed = encodeCanvasToBudget(img, maxDim, targetMaxChars);
    if (compressed && compressed.startsWith('data:image/')) {
      return compressed;
    }
  } catch {
    // Fall back to raw Data URL if canvas decode fails (e.g. non-standard codec)
  }
  return rawDataUrl;
}

export async function shrinkDataUrlForFirestore(
  dataUrl: string,
  keyHint = 'img',
  overrideMaxChars?: number,
  overrideMaxDim?: number
): Promise<string> {
  const { maxDim, targetMaxChars } = getCompressionBudget(keyHint);
  const limitChars = overrideMaxChars ?? targetMaxChars;
  const limitDim = overrideMaxDim ?? maxDim;

  if (!dataUrl.startsWith('data:image/')) return dataUrl;
  if (dataUrl.length <= limitChars && !overrideMaxChars) return dataUrl;
  if (typeof document === 'undefined') return dataUrl;

  try {
    const img = await loadHtmlImage(dataUrl);
    const compressed = encodeCanvasToBudget(img, limitDim, limitChars, Boolean(overrideMaxChars));
    if (compressed && compressed.startsWith('data:image/')) {
      return compressed;
    }
  } catch {
    // Keep original if canvas cannot decode
  }
  return dataUrl;
}

export async function fetchRemoteOrUploadUrlAsCompactDataUrl(
  url: string,
  keyHint = 'img'
): Promise<string | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (!res.ok || !contentType.startsWith('image/')) return null;
    const blob = await res.blob();
    const rawDataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => (typeof reader.result === 'string' ? resolve(reader.result) : reject());
      reader.onerror = () => reject();
      reader.readAsDataURL(blob);
    });
    return await shrinkDataUrlForFirestore(rawDataUrl, keyHint);
  } catch {
    return null;
  }
}
