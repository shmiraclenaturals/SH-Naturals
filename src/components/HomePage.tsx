import React from 'react';
import { SoapVariant, StoreCategoryItem, MAIN_STORE_CATEGORIES, CATEGORIES, matchesProductCategory } from '../data/soaps';
import { MiracleProduct, VoiceoverScript } from '../data/shMiracleProducts';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import { LOCKED_SITE_IMAGES, getResponsiveSrcSet, getSmallStudioImageUrl } from '../utils/productImages';
import { BrandStory } from './BrandStory';
import { SoapCard } from './SoapCard';
import {
  Sparkles,
  ArrowRight,
  ShieldCheck,
  Truck,
  ShoppingBag,
  PhoneCall,
  RefreshCw,
} from 'lucide-react';

interface HomePageProps {
  langMode: 'ur' | 'en' | 'bi';
  allProducts: SoapVariant[];
  miracleProducts: MiracleProduct[];
  voiceoverScripts?: VoiceoverScript[];
  siteConfig?: SiteConfig;
  activeCategory?: string;
  onSelectCategory?: (category: string) => void;
  categories?: StoreCategoryItem[];
  onNavigateToProducts: (category?: string) => void;
  onNavigateToAbout: () => void;
  onNavigateToService: () => void;
  onSelectProduct: (soap: SoapVariant) => void;
  onSelectMiracleProduct: (item: { id: string; nameUrdu: string; nameEnglish: string; pricePkr: number; emoji: string }) => void;
  onAddToCart: (soap: SoapVariant) => void;
  onOrderNow?: (soap: SoapVariant) => void;
  onOpenQuiz: () => void;
  onOpenCart: () => void;
  cartItems: { soap: SoapVariant; quantity: number }[];
  onToggleCompare: (soap: SoapVariant) => void;
  comparedSoapIds: number[];
  onShare?: (soap: SoapVariant) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  langMode,
  allProducts,
  miracleProducts,
  voiceoverScripts,
  siteConfig = DEFAULT_SITE_CONFIG,
  activeCategory = 'all',
  onSelectCategory,
  categories = [],
  onNavigateToProducts,
  onNavigateToService,
  onSelectProduct,
  onSelectMiracleProduct,
  onAddToCart,
  onOrderNow,
  onOpenQuiz,
  onOpenCart,
  cartItems,
  onToggleCompare,
  comparedSoapIds,
  onShare,
}) => {
  const isUrdu = langMode === 'ur';

  const allHomeCategories: StoreCategoryItem[] = Array.from(
    new Map(
      [
        ...MAIN_STORE_CATEGORIES,
        ...CATEGORIES.filter((c) => c.id !== 'prompt_featured'),
        ...categories,
      ].map((c) => [c.id, c])
    ).values()
  );

  const selectedCategoryProducts = allProducts.filter((p) =>
    matchesProductCategory(p, activeCategory)
  );

  // Display all listed products cleanly on the homepage (all built-in + custom admin additions)
  const displayedGridProducts = selectedCategoryProducts;

  const selectedCategoryObj =
    allHomeCategories.find((c) => c.id === activeCategory) || allHomeCategories[0];

  const handleCategoryClick = (catId: string) => {
    if (onSelectCategory) {
      onSelectCategory(catId);
    } else {
      onNavigateToProducts(catId);
    }
  };

  const resolvedHeroImage =
    siteConfig.heroBgImageUrl &&
    !siteConfig.heroBgImageUrl.startsWith('idb://') &&
    !siteConfig.heroBgImageUrl.startsWith('blob:')
      ? siteConfig.heroBgImageUrl
      : LOCKED_SITE_IMAGES.heroBgImageUrl;

  const resolvedTopPromoImage =
    siteConfig.topRightPromo.imageUrl &&
    !siteConfig.topRightPromo.imageUrl.startsWith('idb://') &&
    !siteConfig.topRightPromo.imageUrl.startsWith('blob:')
      ? siteConfig.topRightPromo.imageUrl
      : LOCKED_SITE_IMAGES.topRightPromoImageUrl;

  const resolvedBottomPromoImage =
    siteConfig.bottomRightPromo.imageUrl &&
    !siteConfig.bottomRightPromo.imageUrl.startsWith('idb://') &&
    !siteConfig.bottomRightPromo.imageUrl.startsWith('blob:')
      ? siteConfig.bottomRightPromo.imageUrl
      : LOCKED_SITE_IMAGES.bottomRightPromoImageUrl;

  return (
    <div className="bg-warm-canvas space-y-10 sm:space-y-14 pb-12 sm:pb-16">

      {/* =====================================================================
          1. DEEP ESPRESSO & BURNT SAFFRON ORANGE HERO + WARM SPOTLIGHTS
      ===================================================================== */}
      <section className="bg-obsidian-glow text-white border-b border-[#9A3412]/70 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: High-Contrast Luminous Headline, CTAs & Metrics */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs sm:text-[13px] font-bold tracking-wide text-amber-300">
                  {isUrdu ? siteConfig.heroBadgeUr : siteConfig.heroBadgeEn}
                </p>

                <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight leading-[1.1] text-[#FFF7ED] text-balance">
                  {isUrdu ? siteConfig.heroTitleUr : siteConfig.heroTitleEn}
                </h1>

                <p className="text-sm sm:text-base text-orange-100/90 leading-relaxed max-w-xl">
                  {isUrdu ? siteConfig.heroSubtitleUr : siteConfig.heroSubtitleEn}
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigateToProducts('all')}
                    className="min-h-[50px] px-6 py-3 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-md border border-amber-300/35 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 text-amber-200 shrink-0" />
                    <span>{isUrdu ? siteConfig.heroPrimaryBtnUr : siteConfig.heroPrimaryBtnEn}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={onOpenQuiz}
                    className="min-h-[50px] px-5 py-3 rounded-xl bg-[#FFF3E6] hover:bg-[#FDE4C8] text-[#240F07] border border-amber-300/40 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-[#C2410C] shrink-0" />
                    <span>{isUrdu ? siteConfig.heroSecondaryBtnUr : siteConfig.heroSecondaryBtnEn}</span>
                  </button>
                </div>

                {/* Crisp Editorial Metrics */}
                <div className="pt-5 border-t border-white/15 grid grid-cols-3 gap-4 tabular-nums">
                  <div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-[#FFF7ED]">{allProducts.length}+</div>
                    <div className="text-[11px] sm:text-xs text-orange-200/85">
                      {isUrdu ? 'ہربل فارمولیشنز' : 'Herbal Formulas'}
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-amber-300">100%</div>
                    <div className="text-[11px] sm:text-xs text-orange-200/85">
                      {isUrdu ? 'خالص قدرتی اجزاء' : 'Pure Botanical'}
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-[#FFF7ED]">2–3 Days</div>
                    <div className="text-[11px] sm:text-xs text-orange-200/85">
                      {isUrdu ? 'پاکستان بھر COD' : 'COD Nationwide'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Rich Espresso & Amber-Framed Botanical Showcase */}
            <div className="lg:col-span-5">
              <div className="bg-[#36180C] p-2 sm:p-2.5 rounded-3xl border border-amber-400/35 shadow-[0_22px_48px_-18px_rgba(18,7,3,0.75)]">
                <div className="relative aspect-[4/3] sm:aspect-[5/4] lg:aspect-[4/4.2] rounded-2xl overflow-hidden bg-[#240F07]">
                  <img
                    src={resolvedHeroImage}
                    srcSet={getResponsiveSrcSet(resolvedHeroImage)}
                    sizes="(max-width: 1023px) 92vw, 480px"
                    alt={`${siteConfig.storeName} handcrafted cold-process herbal soaps and botanical haircare collection`}
                    referrerPolicy="no-referrer"
                    loading="eager"
                    decoding="sync"
                    fetchPriority="high"
                    width={960}
                    height={536}
                    onError={(e) => {
                      if (e.currentTarget.src !== LOCKED_SITE_IMAGES.heroBgImageUrl) {
                        e.currentTarget.src = LOCKED_SITE_IMAGES.heroBgImageUrl;
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C0D06]/95 via-[#7C2D12]/75 to-transparent p-4 sm:p-5 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold tracking-wide text-amber-300">
                        {isUrdu ? 'خالص کولڈ پروسیس اسٹوڈیو' : 'Small-Batch Cold Process'}
                      </p>
                      <p className="font-display text-sm sm:text-base font-bold text-white">
                        {isUrdu ? 'ہاتھ سے تیار کردہ ہربل کلیکشن' : 'Handcrafted Botanical Essentials'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigateToProducts('all')}
                      className="px-3.5 py-2 rounded-xl bg-[#C2410C] hover:bg-[#F59E0B] text-white hover:text-[#240F07] text-xs font-bold transition-colors shrink-0 cursor-pointer"
                    >
                      {isUrdu ? 'دیکھیں →' : 'Explore →'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Uniform Rich Warm Vanilla-Apricot Department Spotlight Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Haircare Spotlight */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigateToProducts(siteConfig.topRightPromo.targetCategory || 'shampoos')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigateToProducts(siteConfig.topRightPromo.targetCategory || 'shampoos');
                }
              }}
              className="rounded-2xl bg-[#FFF3E6] border border-[#E6B894] hover:border-amber-300 p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer group transition-all shadow-md"
            >
              <div className="space-y-1.5 min-w-0">
                <p className="text-[11px] font-bold text-brand">
                  {isUrdu ? siteConfig.topRightPromo.badgeUr : siteConfig.topRightPromo.badgeEn}
                </p>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#231109] leading-snug">
                  {isUrdu ? siteConfig.topRightPromo.titleUr : siteConfig.topRightPromo.titleEn}
                </h2>
                <p className="text-xs text-[#5C3D2E] line-clamp-1">
                  {isUrdu ? siteConfig.topRightPromo.subtitleUr : siteConfig.topRightPromo.subtitleEn}
                </p>
                <div className="pt-1 flex items-center gap-3 tabular-nums">
                  <span className="font-sans text-sm font-extrabold text-[#231109]">
                    {siteConfig.topRightPromo.priceText}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand group-hover:translate-x-0.5 transition-transform">
                    <span>{isUrdu ? siteConfig.topRightPromo.buttonTextUr : siteConfig.topRightPromo.buttonTextEn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-[#E6B894] shrink-0 bg-[#FFF9F2] p-1.5 flex items-center justify-center">
                <img
                  src={getSmallStudioImageUrl(resolvedTopPromoImage) || resolvedTopPromoImage}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  width={360}
                  height={269}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== LOCKED_SITE_IMAGES.topRightPromoImageUrl) {
                      e.currentTarget.src = LOCKED_SITE_IMAGES.topRightPromoImageUrl;
                    }
                  }}
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            </div>

            {/* Organic Soaps Spotlight */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => onNavigateToProducts(siteConfig.bottomRightPromo.targetCategory || 'soaps')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onNavigateToProducts(siteConfig.bottomRightPromo.targetCategory || 'soaps');
                }
              }}
              className="rounded-2xl bg-[#FFF3E6] border border-[#E6B894] hover:border-amber-300 p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer group transition-all shadow-md"
            >
              <div className="space-y-1.5 min-w-0">
                <p className="text-[11px] font-bold text-brand">
                  {isUrdu ? siteConfig.bottomRightPromo.badgeUr : siteConfig.bottomRightPromo.badgeEn}
                </p>
                <h2 className="font-display text-base sm:text-lg font-bold text-[#231109] leading-snug">
                  {isUrdu ? siteConfig.bottomRightPromo.titleUr : siteConfig.bottomRightPromo.titleEn}
                </h2>
                <p className="text-xs text-[#5C3D2E] line-clamp-1">
                  {isUrdu ? siteConfig.bottomRightPromo.subtitleUr : siteConfig.bottomRightPromo.subtitleEn}
                </p>
                <div className="pt-1 flex items-center gap-3 tabular-nums">
                  <span className="font-sans text-sm font-extrabold text-[#231109]">
                    {siteConfig.bottomRightPromo.priceText}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand group-hover:translate-x-0.5 transition-transform">
                    <span>{isUrdu ? siteConfig.bottomRightPromo.buttonTextUr : siteConfig.bottomRightPromo.buttonTextEn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-[#E6B894] shrink-0 bg-[#FFF9F2] p-1.5 flex items-center justify-center">
                <img
                  src={getSmallStudioImageUrl(resolvedBottomPromoImage) || resolvedBottomPromoImage}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  width={360}
                  height={269}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== LOCKED_SITE_IMAGES.bottomRightPromoImageUrl) {
                      e.currentTarget.src = LOCKED_SITE_IMAGES.bottomRightPromoImageUrl;
                    }
                  }}
                  className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. 4-PILLAR HERBAL GUARANTEE STRIP
      ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FFF3E6] rounded-2xl border border-[#E6B894] grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#E6B894]/70 overflow-hidden shadow-[0_4px_14px_-6px_rgba(154,52,18,0.12)]">
          {[
            {
              icon: <Truck className="w-5 h-5 text-brand" />,
              title: isUrdu ? siteConfig.trustBadges[0].titleUr : siteConfig.trustBadges[0].titleEn,
              sub: siteConfig.trustBadges[0].subtitle,
            },
            {
              icon: <ShieldCheck className="w-5 h-5 text-brand" />,
              title: isUrdu ? siteConfig.trustBadges[1].titleUr : siteConfig.trustBadges[1].titleEn,
              sub: siteConfig.trustBadges[1].subtitle,
            },
            {
              icon: <RefreshCw className="w-5 h-5 text-brand" />,
              title: isUrdu ? siteConfig.trustBadges[2].titleUr : siteConfig.trustBadges[2].titleEn,
              sub: siteConfig.trustBadges[2].subtitle,
            },
            {
              icon: <PhoneCall className="w-5 h-5 text-brand" />,
              title: isUrdu ? siteConfig.trustBadges[3].titleUr : siteConfig.trustBadges[3].titleEn,
              sub: siteConfig.trustBadges[3].subtitle,
              onClick: onNavigateToService,
            },
          ].map((item, idx) => (
            <div
              key={idx}
              role={item.onClick ? 'button' : undefined}
              tabIndex={item.onClick ? 0 : undefined}
              onClick={item.onClick}
              onKeyDown={
                item.onClick
                  ? (e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        item.onClick?.();
                      }
                    }
                  : undefined
              }
              className={`p-4 sm:p-5 flex items-start sm:items-center gap-3 ${
                item.onClick ? 'cursor-pointer hover:bg-[#FDE4C8] transition-colors' : ''
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-[#FDE4C8] border border-[#E6B894] flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <div className="min-w-0">
                <h2 className="font-sans font-bold text-xs sm:text-sm text-[#231109] leading-snug">
                  {item.title}
                </h2>
                <p className="text-[11px] sm:text-xs text-[#5C3D2E] mt-0.5 line-clamp-1 font-mono sm:font-sans">
                  {item.sub}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          3. CURATED CATEGORY EXPLORER & CLEAN PRODUCT GRID
      ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-brand">
              {isUrdu ? 'کیٹیگری کے مطابق منتخب کریں' : 'Curated Collections'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#231109] tracking-tight mt-0.5">
              {isUrdu ? siteConfig.categoriesHeadingUr : siteConfig.categoriesHeadingEn}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToProducts(activeCategory)}
            className="self-start sm:self-auto min-h-[40px] px-4 py-2 rounded-xl border border-[#E6B894] bg-[#FFF3E6] hover:bg-[#FDE4C8] hover:border-brand text-xs font-bold text-[#231109] flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>
              {isUrdu
                ? `تمام ${allProducts.length} مصنوعات دیکھیں`
                : `View All ${allProducts.length} Products`}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-brand" />
          </button>
        </div>

        {/* Category Filter Strip */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {allHomeCategories.map((cat) => {
            const count = allProducts.filter((p) => matchesProductCategory(p, cat.id)).length;
            const isSelected = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryClick(cat.id)}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-2 transition-colors cursor-pointer tabular-nums ${
                  isSelected
                    ? 'bg-brand text-white border-brand shadow-xs'
                    : 'bg-[#FFF3E6] hover:bg-[#FDE4C8] hover:border-brand text-[#4E2C1B] border-[#E6B894]'
                }`}
              >
                <span aria-hidden="true">{cat.icon}</span>
                <span>{isUrdu ? cat.labelUrdu : cat.labelEnglish.split('(')[0].trim()}</span>
                <span className={`font-mono text-[11px] ${isSelected ? 'text-orange-100' : 'text-[#5C3D2E]'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Category Result Summary */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#5C3D2E]">
          <div className="flex items-center gap-2 font-semibold">
            <span aria-hidden="true">{selectedCategoryObj?.icon}</span>
            <span className="font-display font-bold text-base text-[#231109]">
              {isUrdu ? selectedCategoryObj?.labelUrdu : selectedCategoryObj?.labelEnglish.split('(')[0].trim()}
            </span>
            <span className="font-mono text-[#5C3D2E] tabular-nums">
              · {selectedCategoryProducts.length} {isUrdu ? 'مصنوعات' : 'items'}
            </span>
          </div>

          {activeCategory !== 'all' && (
            <button
              type="button"
              onClick={() => handleCategoryClick('all')}
              className="text-xs font-bold text-brand hover:underline cursor-pointer"
            >
              {isUrdu ? 'تمام دکھائیں' : 'Reset Filter'}
            </button>
          )}
        </div>

        {/* Responsive 2-Col Mobile / 4-Col Desktop Grid */}
        {displayedGridProducts.length === 0 ? (
          <div className="bg-[#FFF3E6] rounded-2xl p-10 text-center border border-[#E6B894]">
            <p className="text-sm font-semibold text-[#5C3D2E]">
              {isUrdu
                ? 'اس کیٹیگری میں ابھی کوئی پروڈکٹ نہیں ہے۔'
                : 'No products found in this category.'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {displayedGridProducts.map((soap) => {
                const matchedCart = cartItems.find((item) => item.soap.id === soap.id);
                return (
                  <SoapCard
                    key={soap.id}
                    soap={soap}
                    langMode={langMode}
                    onSelect={(s) => onSelectProduct(s)}
                    onAddToCart={(s) => onAddToCart(s)}
                    onOrderNow={onOrderNow ? (s) => onOrderNow(s) : undefined}
                    isInCart={Boolean(matchedCart)}
                    cartQty={matchedCart?.quantity || 0}
                    onToggleCompare={onToggleCompare}
                    isCompared={comparedSoapIds.includes(soap.id)}
                    onShare={onShare}
                  />
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* =====================================================================
          4. WARM ORANGE STUDIO PROMO HIGHLIGHT BANNERS (3-COLUMN)
      ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {siteConfig.midBanners.map((banner, idx) => {
            const cardThemes = [
              {
                wrap: 'bg-[#FFF3E6] border-[#E6B894] hover:border-brand text-[#231109]',
                eyebrow: 'text-brand',
                sub: 'text-[#5C3D2E]',
                cta: 'text-brand',
                iconBox: 'bg-[#FDE4C8] border-[#E6B894]',
              },
              {
                wrap: 'bg-[#2A1208] bg-obsidian-glow border-[#9A3412] hover:border-amber-300/70 text-white',
                eyebrow: 'text-amber-300',
                sub: 'text-orange-100/90',
                cta: 'text-amber-300',
                iconBox: 'bg-white/10 border-amber-300/25',
              },
              {
                wrap: 'bg-[#FDE4C8] border-[#DFAA7E] hover:border-brand text-[#231109]',
                eyebrow: 'text-brand',
                sub: 'text-[#5C3D2E]',
                cta: 'text-brand',
                iconBox: 'bg-[#FFF3E6] border-[#E6B894]',
              },
            ];
            const theme = cardThemes[idx % cardThemes.length];

            return (
              <div
                key={idx}
                role="button"
                tabIndex={0}
                onClick={() => onNavigateToProducts(banner.targetCategory || 'all')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onNavigateToProducts(banner.targetCategory || 'all');
                  }
                }}
                className={`rounded-2xl border p-5 sm:p-6 flex items-center justify-between gap-4 cursor-pointer transition-all group shadow-2xs ${theme.wrap}`}
              >
                <div className="space-y-1.5">
                  <span className={`text-[11px] font-bold block ${theme.eyebrow}`}>
                    {banner.badge}
                  </span>
                  <h2 className="font-display text-lg font-bold leading-snug">
                    {banner.title}
                  </h2>
                  <p className={`text-xs ${theme.sub}`}>{banner.subtitle}</p>
                  <span className={`inline-flex items-center gap-1.5 text-xs font-bold pt-1 group-hover:translate-x-0.5 transition-transform ${theme.cta}`}>
                    <span>{banner.priceText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center text-3xl shrink-0 ${theme.iconBox}`}>
                  {banner.emoji}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          5. SH MIRACLE CRAFT STUDIO & BOTANICAL INGREDIENTS
      ===================================================================== */}
      <BrandStory
        langMode={langMode}
        onAddToCart={onSelectMiracleProduct}
        openCart={onOpenCart}
        miracleProducts={miracleProducts}
        voiceoverScripts={voiceoverScripts}
      />

    </div>
  );
};
