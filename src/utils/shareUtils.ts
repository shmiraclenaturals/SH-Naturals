import { SoapVariant } from '../data/soaps';

export interface ProductShareData {
  title: string;
  text: string;
  url: string;
  whatsappUrl: string;
  facebookUrl: string;
  twitterUrl: string;
}

/**
 * Builds the canonical sharable URL for a given product.
 */
export function getProductShareUrl(product: SoapVariant): string {
  try {
    const origin = window.location.origin || '';
    const pathname = window.location.pathname || '';
    const slugParam = product.slug ? `&slug=${encodeURIComponent(product.slug)}` : '';
    const rawImg = typeof product.imageUrl === 'string' ? product.imageUrl.trim() : '';
    let imgParam = '';
    if (rawImg && !rawImg.startsWith('data:') && !rawImg.startsWith('idb:') && !rawImg.startsWith('blob:')) {
      const absoluteImg = rawImg.startsWith('/') ? `${origin}${rawImg}` : rawImg;
      imgParam = `&img=${encodeURIComponent(absoluteImg)}`;
    }
    return `${origin}${pathname}?product=${product.id}${slugParam}${imgParam}`;
  } catch {
    return `?product=${product.id}`;
  }
}

/**
 * Prepares rich formatted text and URLs for various sharing channels.
 */
export function getProductShareData(product: SoapVariant, isUrdu = false): ProductShareData {
  const url = getProductShareUrl(product);
  const regularPrice = product.regularPricePkr && product.regularPricePkr > product.pricePkr
    ? product.regularPricePkr
    : Math.round(product.pricePkr * 1.25);
  const hasDiscount = regularPrice > product.pricePkr;

  const priceText = hasDiscount
    ? `Rs. ${product.pricePkr} (Was: Rs. ${regularPrice})`
    : `Rs. ${product.pricePkr}`;

  const title = `SH Miracle Mart - ${product.nameEnglish} (${product.nameUrdu})`;

  const shareText = [
    `🌿 *${product.nameEnglish}* (${product.nameUrdu})`,
    `✨ ${product.shortBenefitEnglish}`,
    `🇵🇰 ${product.shortBenefitUrdu}`,
    `💰 Price: ${priceText} (Cash on Delivery Available)`,
    `🛒 View & Order directly here: ${url}`,
  ].join('\n\n');

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
  const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    `Check out ${product.nameEnglish} (${product.nameUrdu}) at SH Miracle Mart!`
  )}&url=${encodeURIComponent(url)}`;

  return {
    title,
    text: shareText,
    url,
    whatsappUrl,
    facebookUrl,
    twitterUrl,
  };
}

/**
 * Robust copy-to-clipboard helper that works across browsers and iframes.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (err) {
    console.warn('Clipboard API write failed, trying fallback...', err);
  }

  // Fallback: temporary textarea element
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-999999px';
    textArea.style.top = '-999999px';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    return successful;
  } catch (fallbackErr) {
    console.warn('Fallback copy command failed:', fallbackErr);
    return false;
  }
}

/**
 * Triggers native system share sheet if available, otherwise falls back to copying the link.
 * Returns 'native' if native share opened, 'copied' if link was copied, or 'failed'.
 */
export async function shareProductNative(
  product: SoapVariant
): Promise<'native' | 'copied' | 'failed'> {
  const data = getProductShareData(product);

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: data.title,
        text: `${data.title}\n${product.shortBenefitEnglish}\nPrice: Rs. ${product.pricePkr}`,
        url: data.url,
      });
      return 'native';
    } catch (err: any) {
      // User cancelled share or share failed
      if (err?.name === 'AbortError') {
        return 'failed';
      }
      console.warn('Native share threw, copying link instead:', err);
    }
  }

  // Fallback to clipboard
  const copied = await copyToClipboard(data.url);
  return copied ? 'copied' : 'failed';
}
