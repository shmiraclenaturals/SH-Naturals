import { STUDIO_VISUALS } from './studioVisuals';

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
    url: 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'soap-aloe-vera',
    nameEnglish: 'Aloe Vera Beauty Soap',
    nameUrdu: 'ایلو ویرا خوبصورتی صابن',
    category: 'soaps',
    tag: 'Hydrating',
    url: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'soap-neem-turmeric',
    nameEnglish: 'Neem & Turmeric Soap',
    nameUrdu: 'نیم اور ہلدی صابن',
    category: 'soaps',
    tag: 'Anti-Acne',
    url: 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'soap-rose-bloom',
    nameEnglish: 'Rose Petal Beauty Soap',
    nameUrdu: 'گلاب بیوٹی صابن',
    category: 'soaps',
    tag: 'Refreshing',
    url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'soap-goat-milk',
    nameEnglish: 'Goat Milk Cream Soap',
    nameUrdu: 'بکری کا دودھ صابن',
    category: 'soaps',
    tag: 'Moisture',
    url: 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'soap-saffron-glow',
    nameEnglish: 'Saffron Golden Glow Soap',
    nameUrdu: 'زعفران گلو صابن',
    category: 'soaps',
    tag: 'Royal Glow',
    url: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'soap-charcoal-detox',
    nameEnglish: 'Bamboo Charcoal Soap',
    nameUrdu: 'چارکول ڈیٹاکس صابن',
    category: 'soaps',
    tag: 'Pore Detox',
    url: 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'soap-honey-almond',
    nameEnglish: 'Honey & Almond Soap',
    nameUrdu: 'شہد اور بادام صابن',
    category: 'soaps',
    tag: 'Nourishing',
    url: 'https://images.unsplash.com/photo-1546554137-f86b9593a222?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'soap-orange-vitc',
    nameEnglish: 'Vitamin C Citrus Soap',
    nameUrdu: 'وٹامن سی مالٹا صابن',
    category: 'soaps',
    tag: 'Spot Clearing',
    url: 'https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'soap-lavender',
    nameEnglish: 'French Lavender Soap',
    nameUrdu: 'لیوینڈر ریلیکسنگ صابن',
    category: 'soaps',
    tag: 'Aromatherapy',
    url: 'https://images.unsplash.com/photo-1528722828814-77b9b83aafb2?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'shampoo-herbal-bottle',
    nameEnglish: 'SH Miracle Herbal Shampoo',
    nameUrdu: 'ایس ایچ میریکل ہربل شیمپو',
    category: 'shampoos',
    tag: '18 Herbs Formula',
    url: 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'shampoo-organic-cleanse',
    nameEnglish: 'Organic Cleanse Hair Shampoo',
    nameUrdu: 'آرگینک اینٹی ڈینڈرف شیمپو',
    category: 'shampoos',
    tag: 'Anti-Hairfall',
    url: 'https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'oil-miracle-drops',
    nameEnglish: 'SH Miracle Hair Growth Drops',
    nameUrdu: 'میریکل ڈراپس ہیئر آئل',
    category: 'oils',
    tag: '15 Natural Oils',
    url: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'oil-botanical-herbs',
    nameEnglish: 'Botanical Hair Scalp Oil',
    nameUrdu: 'خالص جڑی بوٹیوں کا تیل',
    category: 'oils',
    tag: 'Root Strength',
    url: 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'spray-rose-water',
    nameEnglish: 'Pure Steam Distilled Rose Water',
    nameUrdu: 'خالص کشیدہ عرق گلاب سپرے',
    category: 'spray',
    tag: '100% Desi Rose',
    url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'skincare-pearl-cream',
    nameEnglish: 'White Pearl Herbal Beauty Cream',
    nameUrdu: 'وائٹ پرل ہربل بیوٹی کریم',
    category: 'skincare',
    tag: 'No Mercury / Steroid',
    url: 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'skincare-multani-jar',
    nameEnglish: 'Organic Multani Mitti Clay Jar',
    nameUrdu: 'آرگینک ملتانی مٹی جار',
    category: 'skincare',
    tag: 'Fullers Earth Clay',
    url: 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&auto=format&fit=crop&q=80',
  },
  {
    id: 'skincare-pure-glycerin',
    nameEnglish: 'Pure Vegetable Glycerin',
    nameUrdu: 'خالص سبزیاتی گلیسرین',
    category: 'skincare',
    tag: 'Deep Moisture Lock',
    url: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80',
  },
];

// Permanently locked static product image URLs keyed by product ID and slug.
// Ensures default product photos never reset or disappear across updates or shared URLs.
export const LOCKED_PRODUCT_IMAGES: Record<string, string> = {
  // 20 Organic Soaps (by slug & id)
  'coffee-rice': 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=600&auto=format&fit=crop&q=80',
  '1': 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=600&auto=format&fit=crop&q=80',
  'aloe-vera': 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=600&auto=format&fit=crop&q=80',
  '2': 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=600&auto=format&fit=crop&q=80',
  'neem-turmeric': 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?w=600&auto=format&fit=crop&q=80',
  '3': 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?w=600&auto=format&fit=crop&q=80',
  'rose': 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80',
  '4': 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80',
  'goat-milk': 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600&auto=format&fit=crop&q=80',
  '5': 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600&auto=format&fit=crop&q=80',
  'saffron': 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&auto=format&fit=crop&q=80',
  '6': 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&auto=format&fit=crop&q=80',
  'honey-almond': 'https://images.unsplash.com/photo-1546554137-f86b9593a222?w=600&auto=format&fit=crop&q=80',
  '7': 'https://images.unsplash.com/photo-1546554137-f86b9593a222?w=600&auto=format&fit=crop&q=80',
  'charcoal': 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&auto=format&fit=crop&q=80',
  '8': 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&auto=format&fit=crop&q=80',
  'papaya': 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?w=600&auto=format&fit=crop&q=80',
  '9': 'https://images.unsplash.com/photo-1517282009859-f000ec3b26fe?w=600&auto=format&fit=crop&q=80',
  'vitamin-c-orange': 'https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?w=600&auto=format&fit=crop&q=80',
  '10': 'https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?w=600&auto=format&fit=crop&q=80',
  'kojic-acid': 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=600&auto=format&fit=crop&q=80',
  '11': 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=600&auto=format&fit=crop&q=80',
  'rice-milk': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80',
  '12': 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=600&auto=format&fit=crop&q=80',
  'green-tea': 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?w=600&auto=format&fit=crop&q=80',
  '13': 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?w=600&auto=format&fit=crop&q=80',
  'cucumber-fresh': 'https://images.unsplash.com/photo-1449339854873-750e6913301b?w=600&auto=format&fit=crop&q=80',
  '14': 'https://images.unsplash.com/photo-1449339854873-750e6913301b?w=600&auto=format&fit=crop&q=80',
  'sandalwood': 'https://images.unsplash.com/photo-1546554137-f86b9593a222?w=600&auto=format&fit=crop&q=80',
  '15': 'https://images.unsplash.com/photo-1546554137-f86b9593a222?w=600&auto=format&fit=crop&q=80',
  'multani-mitti': 'https://images.unsplash.com/photo-1600857062241-98e5dba7f214?w=600&auto=format&fit=crop&q=80',
  '16': 'https://images.unsplash.com/photo-1600857062241-98e5dba7f214?w=600&auto=format&fit=crop&q=80',
  'tea-tree': 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?w=600&auto=format&fit=crop&q=80',
  '17': 'https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?w=600&auto=format&fit=crop&q=80',
  'lavender': 'https://images.unsplash.com/photo-1528722828814-77b9b83aafb2?w=600&auto=format&fit=crop&q=80',
  '18': 'https://images.unsplash.com/photo-1528722828814-77b9b83aafb2?w=600&auto=format&fit=crop&q=80',
  'oatmeal-milk': 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600&auto=format&fit=crop&q=80',
  '19': 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600&auto=format&fit=crop&q=80',
  'lemon-brightening': 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?w=600&auto=format&fit=crop&q=80',
  '20': 'https://images.unsplash.com/photo-1590794056226-79ef3a8147e1?w=600&auto=format&fit=crop&q=80',

  // SH Miracle Range
  'miracle-shampoo': 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=600&auto=format&fit=crop&q=80',
  'miracle-hair-oil': 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=600&auto=format&fit=crop&q=80',
  'miracle-rose-water': 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80',
  'miracle-glycerin': 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=600&auto=format&fit=crop&q=80',
  'miracle-multani-mitti': 'https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&auto=format&fit=crop&q=80',
  'miracle-coffee-rice-soap': 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=600&auto=format&fit=crop&q=80',
  'miracle-skin-white-soap': 'https://images.unsplash.com/photo-1600857544200-b2f666a9a2ec?w=600&auto=format&fit=crop&q=80',
  'miracle-white-pearl-cream': 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&auto=format&fit=crop&q=80',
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

// Permanently embedded SVG Data URL logo for SH Miracle Naturals (Obsidian & Emerald luxury crest)
const BRAND_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="shBg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#111827"/><stop offset="100%" stop-color="#064E3B"/></linearGradient><linearGradient id="shEm" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#34D399"/><stop offset="100%" stop-color="#FBBF24"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="url(#shBg)"/><rect x="5" y="5" width="110" height="110" rx="22" fill="none" stroke="url(#shEm)" stroke-width="2.5" opacity="0.9"/><path d="M60 15 C67 23 68 32 60 39 C52 32 53 23 60 15 Z" fill="#34D399"/><path d="M60 39 C68 33 77 34 81 40 C72 44 65 43 60 39 Z" fill="#10B981"/><path d="M60 39 C52 33 43 34 39 40 C48 44 55 43 60 39 Z" fill="#10B981"/><text x="60" y="79" text-anchor="middle" font-family="Georgia,serif" font-weight="800" font-size="42" letter-spacing="-1" fill="#FFFFFF">SH</text><rect x="26" y="88" width="68" height="2.5" rx="1.25" fill="url(#shEm)" opacity="0.95"/><text x="60" y="104" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10" letter-spacing="2.2" fill="#34D399">MIRACLE</text></svg>`;

export const LOCKED_BRAND_LOGO_IMAGE = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(BRAND_LOGO_SVG)}`;

export interface BrandLogoPreset {
  id: string;
  name: string;
  url: string;
}

const EMERALD_BOTANICAL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="emBg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#047857"/><stop offset="100%" stop-color="#065F46"/></linearGradient><linearGradient id="emGold" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="100%" stop-color="#A7F3D0"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="url(#emBg)"/><rect x="6" y="6" width="108" height="108" rx="21" fill="none" stroke="url(#emGold)" stroke-width="2.5" opacity="0.85"/><path d="M60 15 C69 24 69 34 60 42 C51 34 51 24 60 15 Z" fill="#A7F3D0"/><path d="M60 42 C71 35 81 36 85 43 C74 47 66 46 60 42 Z" fill="#6EE7B7"/><path d="M60 42 C49 35 39 36 35 43 C46 47 54 46 60 42 Z" fill="#6EE7B7"/><text x="60" y="80" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="42" letter-spacing="-1.5" fill="#FFFFFF">SH</text><text x="60" y="102" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10.5" letter-spacing="2" fill="#A7F3D0">ORGANIC</text></svg>`;

const OBSIDIAN_GOLD_CREST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="gdBg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FBBF24"/><stop offset="100%" stop-color="#D97706"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="url(#gdBg)"/><rect x="6" y="6" width="108" height="108" rx="21" fill="#111827"/><path d="M60 17 L66 28 L78 28 L68 35 L72 46 L60 39 L48 46 L52 35 L42 28 L54 28 Z" fill="#FBBF24"/><text x="60" y="81" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="43" letter-spacing="-2" fill="#FBBF24">SH</text><text x="60" y="103" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10" letter-spacing="2.4" fill="#FFFFFF">NATURALS</text></svg>`;

const CLEAN_WHITE_CREST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><rect width="120" height="120" rx="26" fill="#FFFFFF"/><rect x="5" y="5" width="110" height="110" rx="22" fill="none" stroke="#111827" stroke-width="3.5"/><path d="M60 17 C67 24 67 33 60 40 C53 33 53 24 60 17 Z" fill="#047857"/><text x="60" y="79" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="44" letter-spacing="-1.5" fill="#111827">SH</text><rect x="28" y="87" width="64" height="3" rx="1.5" fill="#047857"/><text x="60" y="103" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10.5" letter-spacing="2" fill="#047857">MIRACLE</text></svg>`;

export const BRAND_LOGO_PRESETS: BrandLogoPreset[] = [
  { id: 'obsidian-emerald', name: 'Obsidian & Emerald (Default)', url: LOCKED_BRAND_LOGO_IMAGE },
  { id: 'emerald-herbal', name: 'Pure Emerald', url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(EMERALD_BOTANICAL_SVG)}` },
  { id: 'obsidian-gold', name: 'Obsidian Noir & Gold', url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(OBSIDIAN_GOLD_CREST_SVG)}` },
  { id: 'clean-pearl', name: 'Studio Pearl White', url: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(CLEAN_WHITE_CREST_SVG)}` },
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

// Permanently embedded SVG fallback product illustration (Studio Pearl + Obsidian + Emerald)
const PRODUCT_FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 320" width="400" height="320"><defs><linearGradient id="pbg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#f8fafc"/><stop offset="100%" stop-color="#ecfdf5"/></linearGradient><linearGradient id="pbar" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#111827"/><stop offset="100%" stop-color="#047857"/></linearGradient></defs><rect width="400" height="320" fill="url(#pbg)"/><circle cx="200" cy="145" r="88" fill="#ffffff" stroke="#e2e8f0" stroke-width="3"/><path d="M200 76 C214 92 215 112 200 126 C185 112 186 92 200 76 Z" fill="#10b981"/><path d="M200 126 C216 112 234 114 242 126 C224 134 210 132 200 126 Z" fill="#047857"/><path d="M200 126 C184 112 166 114 158 126 C176 134 190 132 200 126 Z" fill="#047857"/><rect x="134" y="142" width="132" height="44" rx="12" fill="url(#pbar)"/><text x="200" y="170" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="16" fill="#34d399">SH MIRACLE</text><text x="200" y="272" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="13" fill="#111827">100% PURE HERBAL</text></svg>`;

export const LOCKED_PRODUCT_SVG_FALLBACK = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(PRODUCT_FALLBACK_SVG)}`;

export function isBrokenLegacyImageUrl(url?: string): boolean {
  if (!url) return false;
  return (
    url.includes('photo-1608248597309-843864070a92') ||
    url.includes('photo-1567928257065-f14977977d31')
  );
}

// Fallback high-res image per category
export function getCategoryFallbackImage(category?: string): string {
  const cat = (category || '').toLowerCase();
  if (cat.includes('shampoo')) {
    return 'https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('oil') || cat.includes('hair')) {
    return 'https://images.unsplash.com/photo-1601049541289-9b1b7bbbfe19?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('spray') || cat.includes('rose')) {
    return 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('skincare') || cat.includes('cream')) {
    return 'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('charcoal') || cat.includes('detox')) {
    return 'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?w=600&auto=format&fit=crop&q=80';
  }
  if (cat.includes('aloe') || cat.includes('soothing') || cat.includes('neem') || cat.includes('acne')) {
    return 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?w=600&auto=format&fit=crop&q=80';
  }
  // Default to pure organic herbal handmade soap
  return 'https://images.unsplash.com/photo-1607006344380-b6775a0824a7?w=600&auto=format&fit=crop&q=80';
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
