import type React from 'react';
import { STUDIO_VISUALS, STUDIO_VISUALS_SM, STUDIO_SRCSET_MAP, STUDIO_SM_BY_LG } from './studioVisuals';

export interface ProductImagePreset {
  id: string;
  nameUrdu: string;
  nameEnglish: string;
  category: string;
  url: string;
  tag: string;
}

export const PRODUCT_IMAGE_PRESETS: ProductImagePreset[] = [
  {
    id: 'soap-coffee-rice',
    nameEnglish: 'Coffee & Rice Soap',
    nameUrdu: 'کافی اور چاول صابن',
    category: 'soaps',
    tag: 'Brightening Scrub',
    url: STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  },
  {
    id: 'soap-aloe-vera',
    nameEnglish: 'Aloe Vera Beauty Soap',
    nameUrdu: 'ایلو ویرا خوبصورتی صابن',
    category: 'soaps',
    tag: 'Hydrating',
    url: STUDIO_VISUALS.soapHerbalNeemAloe,
  },
  {
    id: 'soap-neem-turmeric',
    nameEnglish: 'Neem & Turmeric Soap',
    nameUrdu: 'نیم اور ہلدی صابن',
    category: 'soaps',
    tag: 'Anti-Acne',
    url: STUDIO_VISUALS.soapHerbalNeemAloe,
  },
  {
    id: 'soap-rose-bloom',
    nameEnglish: 'Rose Petal Beauty Soap',
    nameUrdu: 'گلاب بیوٹی صابن',
    category: 'soaps',
    tag: 'Refreshing',
    url: STUDIO_VISUALS.miracleSkincareRosePearlSet,
  },
  {
    id: 'soap-goat-milk',
    nameEnglish: 'Goat Milk Cream Soap',
    nameUrdu: 'بکری کا دودھ صابن',
    category: 'soaps',
    tag: 'Moisture',
    url: STUDIO_VISUALS.soapCreamyMilkHoney,
  },
  {
    id: 'soap-saffron-glow',
    nameEnglish: 'Saffron Golden Glow Soap',
    nameUrdu: 'زعفران گلو صابن',
    category: 'soaps',
    tag: 'Royal Glow',
    url: STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  },
  {
    id: 'soap-charcoal-detox',
    nameEnglish: 'Bamboo Charcoal Soap',
    nameUrdu: 'چارکول ڈیٹاکس صابن',
    category: 'soaps',
    tag: 'Pore Detox',
    url: STUDIO_VISUALS.soapCharcoalClayDetox,
  },
  {
    id: 'soap-honey-almond',
    nameEnglish: 'Honey & Almond Soap',
    nameUrdu: 'شہد اور بادام صابن',
    category: 'soaps',
    tag: 'Nourishing',
    url: STUDIO_VISUALS.soapCreamyMilkHoney,
  },
  {
    id: 'soap-orange-vitc',
    nameEnglish: 'Vitamin C Citrus Soap',
    nameUrdu: 'وٹامن سی مالٹا صابن',
    category: 'soaps',
    tag: 'Spot Clearing',
    url: STUDIO_VISUALS.promoOrganicSoaps,
  },
  {
    id: 'soap-lavender',
    nameEnglish: 'French Lavender Soap',
    nameUrdu: 'لیوینڈر ریلیکسنگ صابن',
    category: 'soaps',
    tag: 'Aromatherapy',
    url: STUDIO_VISUALS.brandCraftStudio,
  },
  {
    id: 'shampoo-herbal-bottle',
    nameEnglish: 'SH Miracle Herbal Shampoo',
    nameUrdu: 'ایس ایچ میریکل ہربل شیمپو',
    category: 'shampoos',
    tag: '18 Herbs Formula',
    url: STUDIO_VISUALS.promoHerbalShampoo,
  },
  {
    id: 'shampoo-organic-cleanse',
    nameEnglish: 'Organic Cleanse Hair Shampoo',
    nameUrdu: 'آرگینک اینٹی ڈینڈرف شیمپو',
    category: 'shampoos',
    tag: 'Anti-Hairfall',
    url: STUDIO_VISUALS.promoHerbalShampoo,
  },
  {
    id: 'oil-miracle-drops',
    nameEnglish: 'SH Miracle Hair Growth Drops',
    nameUrdu: 'میریکل ڈراپس ہیئر آئل',
    category: 'oils',
    tag: '15 Natural Oils',
    url: STUDIO_VISUALS.miracleHerbalHairOilDrops,
  },
  {
    id: 'oil-botanical-herbs',
    nameEnglish: 'Botanical Hair Scalp Oil',
    nameUrdu: 'خالص جڑی بوٹیوں کا تیل',
    category: 'oils',
    tag: 'Root Strength',
    url: STUDIO_VISUALS.miracleHerbalHairOilDrops,
  },
  {
    id: 'spray-rose-water',
    nameEnglish: 'Pure Steam Distilled Rose Water',
    nameUrdu: 'خالص کشیدہ عرق گلاب سپرے',
    category: 'spray',
    tag: '100% Desi Rose',
    url: STUDIO_VISUALS.miracleSkincareRosePearlSet,
  },
  {
    id: 'skincare-pearl-cream',
    nameEnglish: 'White Pearl Herbal Beauty Cream',
    nameUrdu: 'وائٹ پرل ہربل بیوٹی کریم',
    category: 'skincare',
    tag: 'No Mercury / Steroid',
    url: STUDIO_VISUALS.miracleSkincareRosePearlSet,
  },
  {
    id: 'skincare-multani-jar',
    nameEnglish: 'Organic Multani Mitti Clay Jar',
    nameUrdu: 'آرگینک ملتانی مٹی جار',
    category: 'skincare',
    tag: 'Fullers Earth Clay',
    url: STUDIO_VISUALS.soapCharcoalClayDetox,
  },
  {
    id: 'skincare-pure-glycerin',
    nameEnglish: 'Pure Vegetable Glycerin',
    nameUrdu: 'خالص سبزیاتی گلیسرین',
    category: 'skincare',
    tag: 'Deep Moisture Lock',
    url: STUDIO_VISUALS.miracleSkincareRosePearlSet,
  },
];

// Permanently locked static product image URLs keyed by product ID and slug.
// Ensures default product photos never reset or disappear across updates or shared URLs.
export const LOCKED_PRODUCT_IMAGES: Record<string, string> = {
  // 20 Organic Soaps (by slug & id)
  'coffee-rice': STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  '1': STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  'aloe-vera': STUDIO_VISUALS.soapHerbalNeemAloe,
  '2': STUDIO_VISUALS.soapHerbalNeemAloe,
  'neem-turmeric': STUDIO_VISUALS.soapHerbalNeemAloe,
  '3': STUDIO_VISUALS.soapHerbalNeemAloe,
  'rose': STUDIO_VISUALS.miracleSkincareRosePearlSet,
  '4': STUDIO_VISUALS.miracleSkincareRosePearlSet,
  'goat-milk': STUDIO_VISUALS.soapCreamyMilkHoney,
  '5': STUDIO_VISUALS.soapCreamyMilkHoney,
  'saffron': STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  '6': STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  'honey-almond': STUDIO_VISUALS.soapCreamyMilkHoney,
  '7': STUDIO_VISUALS.soapCreamyMilkHoney,
  'charcoal': STUDIO_VISUALS.soapCharcoalClayDetox,
  '8': STUDIO_VISUALS.soapCharcoalClayDetox,
  'papaya': STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  '9': STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  'vitamin-c-orange': STUDIO_VISUALS.promoOrganicSoaps,
  '10': STUDIO_VISUALS.promoOrganicSoaps,
  'kojic-acid': STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  '11': STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  'rice-milk': STUDIO_VISUALS.soapCreamyMilkHoney,
  '12': STUDIO_VISUALS.soapCreamyMilkHoney,
  'green-tea': STUDIO_VISUALS.soapHerbalNeemAloe,
  '13': STUDIO_VISUALS.soapHerbalNeemAloe,
  'cucumber-fresh': STUDIO_VISUALS.soapHerbalNeemAloe,
  '14': STUDIO_VISUALS.soapHerbalNeemAloe,
  'sandalwood': STUDIO_VISUALS.promoOrganicSoaps,
  '15': STUDIO_VISUALS.promoOrganicSoaps,
  'multani-mitti': STUDIO_VISUALS.soapCharcoalClayDetox,
  '16': STUDIO_VISUALS.soapCharcoalClayDetox,
  'tea-tree': STUDIO_VISUALS.soapHerbalNeemAloe,
  '17': STUDIO_VISUALS.soapHerbalNeemAloe,
  'lavender': STUDIO_VISUALS.brandCraftStudio,
  '18': STUDIO_VISUALS.brandCraftStudio,
  'oatmeal-milk': STUDIO_VISUALS.soapCreamyMilkHoney,
  '19': STUDIO_VISUALS.soapCreamyMilkHoney,
  'lemon-brightening': STUDIO_VISUALS.promoOrganicSoaps,
  '20': STUDIO_VISUALS.promoOrganicSoaps,

  // SH Miracle Range
  'miracle-shampoo': STUDIO_VISUALS.promoHerbalShampoo,
  'miracle-hair-oil': STUDIO_VISUALS.miracleHerbalHairOilDrops,
  'miracle-rose-water': STUDIO_VISUALS.miracleSkincareRosePearlSet,
  'miracle-glycerin': STUDIO_VISUALS.miracleSkincareRosePearlSet,
  'miracle-multani-mitti': STUDIO_VISUALS.soapCharcoalClayDetox,
  'miracle-coffee-rice-soap': STUDIO_VISUALS.soapBrighteningSaffronCoffee,
  'miracle-skin-white-soap': STUDIO_VISUALS.soapCreamyMilkHoney,
  'miracle-white-pearl-cream': STUDIO_VISUALS.miracleSkincareRosePearlSet,
};

// Also permanently lock computed numeric IDs for SH Miracle Range products
[
  'miracle-shampoo',
  'miracle-hair-oil',
  'miracle-rose-water',
  'miracle-glycerin',
  'miracle-multani-mitti',
  'miracle-coffee-rice-soap',
  'miracle-skin-white-soap',
  'miracle-white-pearl-cream',
].forEach((slug) => {
  const numericId = Math.abs(slug.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0)) + 500;
  if (LOCKED_PRODUCT_IMAGES[slug]) {
    LOCKED_PRODUCT_IMAGES[String(numericId)] = LOCKED_PRODUCT_IMAGES[slug];
  }
});

// Permanently embedded SVG Data URL logo for SH Miracle Naturals (Warm Espresso & Saffron Orange crest)
const BRAND_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="shBg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#2A1208"/><stop offset="100%" stop-color="#9A3412"/></linearGradient><linearGradient id="shOr" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FB923C"/><stop offset="100%" stop-color="#FBBF24"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="url(#shBg)"/><rect x="5" y="5" width="110" height="110" rx="22" fill="none" stroke="url(#shOr)" stroke-width="2.5" opacity="0.9"/><path d="M60 15 C67 23 68 32 60 39 C52 32 53 23 60 15 Z" fill="#FB923C"/><path d="M60 39 C68 33 77 34 81 40 C72 44 65 43 60 39 Z" fill="#F59E0B"/><path d="M60 39 C52 33 43 34 39 40 C48 44 55 43 60 39 Z" fill="#F59E0B"/><text x="60" y="79" text-anchor="middle" font-family="Georgia,serif" font-weight="800" font-size="42" letter-spacing="-1" fill="#FFFFFF">SH</text><rect x="26" y="88" width="68" height="2.5" rx="1.25" fill="url(#shOr)" opacity="0.95"/><text x="60" y="104" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10" letter-spacing="2.2" fill="#FED7AA">MIRACLE</text></svg>`;

export const LOCKED_BRAND_LOGO_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(BRAND_LOGO_SVG)}`;

export interface BrandLogoPreset {
  id: string;
  name: string;
  url: string;
}

const BURNT_ORANGE_BOTANICAL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="orBg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#EA580C"/><stop offset="100%" stop-color="#9A3412"/></linearGradient><linearGradient id="orGold" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#FED7AA"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="url(#orBg)"/><rect x="6" y="6" width="108" height="108" rx="21" fill="none" stroke="url(#orGold)" stroke-width="2.5" opacity="0.9"/><path d="M60 15 C69 24 69 34 60 42 C51 34 51 24 60 15 Z" fill="#FED7AA"/><path d="M60 42 C71 35 81 36 85 43 C74 47 66 46 60 42 Z" fill="#FDBA74"/><path d="M60 42 C49 35 39 36 35 43 C46 47 54 46 60 42 Z" fill="#FDBA74"/><text x="60" y="80" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="42" letter-spacing="-1.5" fill="#FFFFFF">SH</text><text x="60" y="102" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10.5" letter-spacing="2" fill="#FED7AA">ORGANIC</text></svg>`;

const ESPRESSO_SAFFRON_CREST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="gdBg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FB923C"/><stop offset="100%" stop-color="#C2410C"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="url(#gdBg)"/><rect x="6" y="6" width="108" height="108" rx="21" fill="#2A1208"/><path d="M60 17 L66 28 L78 28 L68 35 L72 46 L60 39 L48 46 L52 35 L42 28 L54 28 Z" fill="#FB923C"/><text x="60" y="81" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="43" letter-spacing="-2" fill="#FB923C">SH</text><text x="60" y="103" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10" letter-spacing="2.4" fill="#FFFFFF">NATURALS</text></svg>`;

const CLEAN_CREAM_CREST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="26" fill="#FFF9F5"/><rect x="5" y="5" width="110" height="110" rx="22" fill="none" stroke="#C2410C" stroke-width="3.5"/><path d="M60 17 C67 24 67 33 60 40 C53 33 53 24 60 17 Z" fill="#EA580C"/><text x="60" y="79" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="44" letter-spacing="-1.5" fill="#2A1208">SH</text><rect x="28" y="87" width="64" height="3" rx="1.5" fill="#EA580C"/><text x="60" y="103" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10.5" letter-spacing="2" fill="#C2410C">MIRACLE</text></svg>`;

export const BRAND_LOGO_PRESETS: BrandLogoPreset[] = [
  { id: 'warm-orange-espresso', name: 'Warm Orange & Espresso (Default)', url: LOCKED_BRAND_LOGO_IMAGE },
  { id: 'saffron-orange', name: 'Royal Saffron Orange', url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(BURNT_ORANGE_BOTANICAL_SVG)}` },
  { id: 'espresso-gold', name: 'Espresso Noir & Gold', url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(ESPRESSO_SAFFRON_CREST_SVG)}` },
  { id: 'clean-cream', name: 'Warm Cream Minimalist', url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(CLEAN_CREAM_CREST_SVG)}` },
];

// Permanently locked local studio banner & promo image URLs
export const LOCKED_SITE_IMAGES = {
  heroBgImageUrl: STUDIO_VISUALS.heroBotanicalShowcase,
  topRightPromoImageUrl: STUDIO_VISUALS.promoHerbalShampoo,
  bottomRightPromoImageUrl: STUDIO_VISUALS.promoOrganicSoaps,
  brandCraftStudioUrl: STUDIO_VISUALS.brandCraftStudio,
} as const;

export function getLockedProductImageUrl(idOrSlug?: string | number): string | undefined {
  if (idOrSlug === undefined || idOrSlug === null) return undefined;
  return LOCKED_PRODUCT_IMAGES[String(idOrSlug)];
}

// Permanently embedded SVG fallback product illustration (Warm Cream + Espresso + Orange)
const PRODUCT_FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320" width="400" height="320"><defs><linearGradient id="pbg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFF9F5"/><stop offset="100%" stop-color="#FFF1E6"/></linearGradient><linearGradient id="pbar" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#2A1208"/><stop offset="100%" stop-color="#C2410C"/></linearGradient></defs><rect width="400" height="320" fill="url(#pbg)"/><circle cx="200" cy="145" r="88" fill="#ffffff" stroke="#F0D6C4" stroke-width="3"/><path d="M200 76 C214 92 215 112 200 126 C185 112 186 92 200 76 Z" fill="#EA580C"/><path d="M200 126 C216 112 234 114 242 126 C224 134 210 132 200 126 Z" fill="#C2410C"/><path d="M200 126 C184 112 166 114 158 126 C176 134 190 132 200 126 Z" fill="#C2410C"/><rect x="134" y="142" width="132" height="44" rx="12" fill="url(#pbar)"/><text x="200" y="170" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="16" fill="#FED7AA">SH MIRACLE</text><text x="200" y="272" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="13" fill="#2A1208">100% PURE HERBAL</text></svg>`;

export const LOCKED_PRODUCT_SVG_FALLBACK = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PRODUCT_FALLBACK_SVG)}`;

export function isBrokenLegacyImageUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes('images.unsplash.com') ||
    url.includes('photo-1608248597309-843864070a92') ||
    url.includes('photo-1567928257065-f14977977d31')
  );
}

// Fallback high-res bundled studio image per category
export function getCategoryFallbackImage(category?: string): string {
  const cat = (category || '').toLowerCase();
  if (cat.includes('shampoo')) {
    return STUDIO_VISUALS.promoHerbalShampoo;
  }
  if (cat.includes('oil') || cat.includes('hair')) {
    return STUDIO_VISUALS.miracleHerbalHairOilDrops;
  }
  if (cat.includes('spray') || cat.includes('rose') || cat.includes('skincare') || cat.includes('cream')) {
    return STUDIO_VISUALS.miracleSkincareRosePearlSet;
  }
  if (cat.includes('charcoal') || cat.includes('detox')) {
    return STUDIO_VISUALS.soapCharcoalClayDetox;
  }
  if (cat.includes('moisture') || cat.includes('milk') || cat.includes('honey')) {
    return STUDIO_VISUALS.soapCreamyMilkHoney;
  }
  if (cat.includes('aloe') || cat.includes('soothing') || cat.includes('neem') || cat.includes('acne')) {
    return STUDIO_VISUALS.soapHerbalNeemAloe;
  }
  return STUDIO_VISUALS.soapBrighteningSaffronCoffee;
}

// Guarantee a valid, working image URL for any product while locking built-in static URLs
export function getValidProductImageUrl(
  imageUrl?: string,
  category?: string,
  idOrSlug?: string | number
): string {
  const trimmed = typeof imageUrl === 'string' ? imageUrl.trim() : '';
  if (
    trimmed.length > 5 &&
    !trimmed.startsWith('idb://') &&
    !trimmed.startsWith('blob:') &&
    !isBrokenLegacyImageUrl(trimmed)
  ) {
    return trimmed;
  }
  const locked = getLockedProductImageUrl(idOrSlug);
  if (locked) {
    return locked;
  }
  return getCategoryFallbackImage(category);
}

// Global Image Error Handler that replaces broken image URLs with locked product URL, category fallback, or embedded SVG
export function handleProductImageError(
  e: React.SyntheticEvent<HTMLImageElement, Event>,
  category?: string,
  idOrSlug?: string | number
): void {
  const current = e.currentTarget.src;
  if (current === LOCKED_PRODUCT_SVG_FALLBACK) return;

  const locked = getLockedProductImageUrl(idOrSlug);
  const categoryFallback = getCategoryFallbackImage(category);

  if (locked && current !== locked && !e.currentTarget.dataset.triedLocked) {
    e.currentTarget.dataset.triedLocked = '1';
    e.currentTarget.src = locked;
    return;
  }
  if (current !== categoryFallback && !e.currentTarget.dataset.triedCategory) {
    e.currentTarget.dataset.triedCategory = '1';
    e.currentTarget.src = categoryFallback;
    return;
  }
  e.currentTarget.src = LOCKED_PRODUCT_SVG_FALLBACK;
}

export { STUDIO_VISUALS_SM };

export function getResponsiveSrcSet(imageUrl?: string): string | undefined {
  if (!imageUrl) return undefined;
  return STUDIO_SRCSET_MAP[imageUrl];
}

export function getSmallStudioImageUrl(imageUrl?: string): string | undefined {
  if (!imageUrl) return undefined;
  return STUDIO_SM_BY_LG[imageUrl];
}
