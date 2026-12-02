import React from 'react';
import { SoapVariant, StoreCategoryItem, MAIN_STORE_CATEGORIES, CATEGORIES, matchesProductCategory } from '../data/soaps';
import { MiracleProduct, VoiceoverScript } from '../data/shMiracleProducts';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import { LOCKED_SITE_IMAGES } from '../utils/productImages';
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

  // Keep homepage focused and editorial: cap default 'all' showcase at 8 curated cards with "View Full Catalog" CTA
  const displayedGridProducts =
    activeCategory === 'all'
      ? selectedCategoryProducts.slice(0, 8)
      : selectedCategoryProducts;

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
    <div className="bg-[#F4FAF6] space-y-10 sm:space-y-14 pb-12 sm:pb-16">

      {/* =====================================================================
          1. LOGO-MATCHED BOTANICAL PEARL HERO + FOREST EMERALD SPOTLIGHTS
      ===================================================================== */}
      <section className="bg-gradient-to-b from-white via-[#F4FAF6] to-[#EDF6F0]/75 bg-studio-pearl border-b border-[#D8EAE0]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-14 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: High-Contrast Editorial Headline, CTAs & Metrics */}
            <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <p className="text-xs sm:text-[13px] font-bold tracking-wide text-brand">
                  {isUrdu ? siteConfig.heroBadgeUr : siteConfig.heroBadgeEn}
                </p>

                <h1 className="font-display text-3xl sm:text-5xl lg:text-[52px] font-bold tracking-tight leading-[1.1] text-[#07271D] text-balance">
                  {isUrdu ? siteConfig.heroTitleUr : siteConfig.heroTitleEn}
                </h1>

                <p className="text-sm sm:text-base text-[#3B574D] leading-relaxed max-w-xl">
                  {isUrdu ? siteConfig.heroSubtitleUr : siteConfig.heroSubtitleEn}
                </p>
              </div>

              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigateToProducts('all')}
                    className="min-h-[50px] px-6 py-3 rounded-xl bg-brand bg-brand-hover text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4 text-amber-300 shrink-0" />
                    <span>{isUrdu ? siteConfig.heroPrimaryBtnUr : siteConfig.heroPrimaryBtnEn}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={onOpenQuiz}
                    className="min-h-[50px] px-5 py-3 rounded-xl bg-white hover:bg-[#EDF6F0] text-[#07271D] border border-[#CDE3D7] hover:border-brand font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                    <span>{isUrdu ? siteConfig.heroSecondaryBtnUr : siteConfig.heroSecondaryBtnEn}</span>
                  </button>
                </div>

                {/* Crisp Editorial Metrics */}
                <div className="pt-5 border-t border-[#D8EAE0] grid grid-cols-3 gap-4 tabular-nums">
                  <div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-[#07271D]">28+</div>
                    <div className="text-[11px] sm:text-xs text-[#4E6B60]">
                      {isUrdu ? 'ہربل فارمولیشنز' : 'Herbal Formulas'}
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-brand">100%</div>
                    <div className="text-[11px] sm:text-xs text-[#4E6B60]">
                      {isUrdu ? 'خالص قدرتی اجزاء' : 'Pure Botanical'}
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-xl sm:text-2xl font-bold text-[#07271D]">2–3 Days</div>
                    <div className="text-[11px] sm:text-xs text-[#4E6B60]">
                      {isUrdu ? 'پاکستان بھر COD' : 'COD Nationwide'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Clean White Framed Botanical Showcase */}
            <div className="lg:col-span-5">
              <div className="bg-white p-2 sm:p-2.5 rounded-3xl border border-[#CDE3D7] shadow-[0_20px_44px_-22px_rgba(6,78,59,0.22)]">
                <div className="relative aspect-[4/3] sm:aspect-[5/4] lg:aspect-[4/4.2] rounded-2xl overflow-hidden bg-[#EDF6F0]">
                  <img
                    src={resolvedHeroImage}
                    alt={siteConfig.storeName}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      if (e.currentTarget.src !== LOCKED_SITE_IMAGES.heroBgImageUrl) {
                        e.currentTarget.src = LOCKED_SITE_IMAGES.heroBgImageUrl;
                      }
                    }}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#042018]/92 via-[#064E3B]/65 to-transparent p-4 sm:p-5 flex items-end justify-between gap-3">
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
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-300 text-[#052E24] text-xs font-bold transition-colors shrink-0 cursor-pointer"
                    >
                      {isUrdu ? 'دیکھیں →' : 'Explore →'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Uniform Crisp Botanical Department Spotlight Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Haircare Spotlight */}
            <div
              onClick={() => onNavigateToProducts(siteConfig.topRightPromo.targetCategory || 'shampoos')}
              className="rounded-2xl bg-white border border-[#D8EAE0] hover:border-brand p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer group transition-all shadow-[0_3px_14px_-6px_rgba(6,78,59,0.08)]"
            >
              <div className="space-y-1.5 min-w-0">
                <p className="text-[11px] font-bold text-brand">
                  {isUrdu ? siteConfig.topRightPromo.badgeUr : siteConfig.topRightPromo.badgeEn}
                </p>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#07271D] leading-snug">
                  {isUrdu ? siteConfig.topRightPromo.titleUr : siteConfig.topRightPromo.titleEn}
                </h3>
                <p className="text-xs text-[#3B574D] line-clamp-1">
                  {isUrdu ? siteConfig.topRightPromo.subtitleUr : siteConfig.topRightPromo.subtitleEn}
                </p>
                <div className="pt-1 flex items-center gap-3 tabular-nums">
                  <span className="font-sans text-sm font-extrabold text-[#07271D]">
                    {siteConfig.topRightPromo.priceText}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand group-hover:translate-x-0.5 transition-transform">
                    <span>{isUrdu ? siteConfig.topRightPromo.buttonTextUr : siteConfig.topRightPromo.buttonTextEn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
              <div className="w-24 h-20 sm:w-28 sm:h-24 rounded-xl overflow-hidden border border-[#D8EAE0] shrink-0 bg-[#EDF6F0]">
                <img
                  src={resolvedTopPromoImage}
                  alt={siteConfig.topRightPromo.titleEn}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== LOCKED_SITE_IMAGES.topRightPromoImageUrl) {
                      e.currentTarget.src = LOCKED_SITE_IMAGES.topRightPromoImageUrl;
                    }
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            </div>

            {/* Organic Soaps Spotlight */}
            <div
              onClick={() => onNavigateToProducts(siteConfig.bottomRightPromo.targetCategory || 'soaps')}
              className="rounded-2xl bg-white border border-[#D8EAE0] hover:border-brand p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer group transition-all shadow-[0_3px_14px_-6px_rgba(6,78,59,0.08)]"
            >
              <div className="space-y-1.5 min-w-0">
                <p className="text-[11px] font-bold text-brand">
                  {isUrdu ? siteConfig.bottomRightPromo.badgeUr : siteConfig.bottomRightPromo.badgeEn}
                </p>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#07271D] leading-snug">
                  {isUrdu ? siteConfig.bottomRightPromo.titleUr : siteConfig.bottomRightPromo.titleEn}
                </h3>
                <p className="text-xs text-[#3B574D] line-clamp-1">
                  {isUrdu ? siteConfig.bottomRightPromo.subtitleUr : siteConfig.bottomRightPromo.subtitleEn}
                </p>
                <div className="pt-1 flex items-center gap-3 tabular-nums">
                  <span className="font-sans text-sm font-extrabold text-[#07271D]">
                    {siteConfig.bottomRightPromo.priceText}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand group-hover:translate-x-0.5 transition-transform">
                    <span>{isUrdu ? siteConfig.bottomRightPromo.buttonTextUr : siteConfig.bottomRightPromo.buttonTextEn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
              <div className="w-24 h-20 sm:w-28 sm:h-24 rounded-xl overflow-hidden border border-[#D8EAE0] shrink-0 bg-[#EDF6F0]">
                <img
                  src={resolvedBottomPromoImage}
                  alt={siteConfig.bottomRightPromo.titleEn}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== LOCKED_SITE_IMAGES.bottomRightPromoImageUrl) {
                      e.currentTarget.src = LOCKED_SITE_IMAGES.bottomRightPromoImageUrl;
                    }
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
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
        <div className="bg-white rounded-2xl border border-[#D8EAE0] grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-[#EDF6F0] overflow-hidden shadow-[0_2px_8px_-4px_rgba(6,78,59,0.06)]">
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
              onClick={item.onClick}
              className={`p-4 sm:p-5 flex items-start sm:items-center gap-3 ${
                item.onClick ? 'cursor-pointer hover:bg-[#F4FAF6] transition-colors' : ''
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-brand-soft border border-brand-soft flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <div className="min-w-0">
                <h4 className="font-sans font-bold text-xs sm:text-sm text-[#07271D] leading-snug">
                  {item.title}
                </h4>
                <p className="text-[11px] sm:text-xs text-[#4E6B60] mt-0.5 line-clamp-1 font-mono sm:font-sans">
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
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#07271D] tracking-tight mt-0.5">
              {isUrdu ? siteConfig.categoriesHeadingUr : siteConfig.categoriesHeadingEn}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToProducts(activeCategory)}
            className="self-start sm:self-auto min-h-[40px] px-4 py-2 rounded-xl border border-[#CDE3D7] bg-white hover:border-brand text-xs font-bold text-[#07271D] flex items-center gap-1.5 transition-colors cursor-pointer"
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
                    ? 'bg-brand text-white border-brand'
                    : 'bg-white hover:border-brand text-[#1E4235] border-[#D8EAE0]'
                }`}
              >
                <span aria-hidden="true">{cat.icon}</span>
                <span>{isUrdu ? cat.labelUrdu : cat.labelEnglish.split('(')[0].trim()}</span>
                <span className={`font-mono text-[11px] ${isSelected ? 'text-emerald-100' : 'text-[#6B8B7E]'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Category Result Summary */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#4E6B60]">
          <div className="flex items-center gap-2 font-semibold">
            <span>{selectedCategoryObj?.icon}</span>
            <span className="font-display font-bold text-base text-[#07271D]">
              {isUrdu ? selectedCategoryObj?.labelUrdu : selectedCategoryObj?.labelEnglish.split('(')[0].trim()}
            </span>
            <span className="font-mono text-[#6B8B7E] tabular-nums">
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
          <div className="bg-white rounded-2xl p-10 text-center border border-[#D8EAE0]">
            <p className="text-sm font-semibold text-[#4E6B60]">
              {isUrdu
                ? 'اس کیٹیگری میں ابھی کوئی پروڈکٹ نہیں ہے۔'
                : 'No products found in this category.'}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
              {displayedGridProducts.map((soap) => (
                <SoapCard
                  key={soap.id}
                  soap={soap}
                  langMode={langMode}
                  onSelect={(s) => onSelectProduct(s)}
                  onAddToCart={(s) => onSelectProduct(s)}
                  isInCart={cartItems.some((item) => item.soap.id === soap.id)}
                  onToggleCompare={onToggleCompare}
                  isCompared={comparedSoapIds.includes(soap.id)}
                  onShare={onShare}
                />
              ))}
            </div>

            {activeCategory === 'all' && selectedCategoryProducts.length > 8 && (
              <div className="flex justify-center pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateToProducts('all')}
                  className="min-h-[48px] px-7 py-3 rounded-xl bg-[#052E24] hover:bg-brand text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-colors shadow-sm cursor-pointer tabular-nums"
                >
                  <span>
                    {isUrdu
                      ? `مکمل ${selectedCategoryProducts.length} مصنوعات دیکھیں`
                      : `Browse All ${selectedCategoryProducts.length} Organic Formulations`}
                  </span>
                  <ArrowRight className="w-4 h-4 text-amber-300" />
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* =====================================================================
          4. LOGO-MATCHED STUDIO PROMO HIGHLIGHT BANNERS (3-COLUMN)
      ===================================================================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {siteConfig.midBanners.map((banner, idx) => {
            const cardThemes = [
              {
                wrap: 'bg-white border-[#D8EAE0] hover:border-brand text-[#07271D]',
                eyebrow: 'text-brand',
                sub: 'text-[#3B574D]',
                cta: 'text-brand',
                iconBox: 'bg-[#EDF6F0] border-[#D8EAE0]',
              },
              {
                wrap: 'bg-[#052E24] bg-obsidian-glow border-[#0E543E] hover:border-amber-300/70 text-white',
                eyebrow: 'text-amber-300',
                sub: 'text-emerald-100/80',
                cta: 'text-emerald-300',
                iconBox: 'bg-white/10 border-amber-300/25',
              },
              {
                wrap: 'bg-[#EDF6F0] border-[#CDE3D7] hover:border-brand text-[#07271D]',
                eyebrow: 'text-brand',
                sub: 'text-[#3B574D]',
                cta: 'text-brand',
                iconBox: 'bg-white border-[#CDE3D7]',
              },
            ];
            const theme = cardThemes[idx % cardThemes.length];

            return (
              <div
                key={idx}
                onClick={() => onNavigateToProducts(banner.targetCategory || 'all')}
                className={`rounded-2xl border p-5 sm:p-6 flex items-center justify-between gap-4 cursor-pointer transition-all group shadow-2xs ${theme.wrap}`}
              >
                <div className="space-y-1.5">
                  <span className={`text-[11px] font-bold block ${theme.eyebrow}`}>
                    {banner.badge}
                  </span>
                  <h3 className="font-display text-lg font-bold leading-snug">
                    {banner.title}
                  </h3>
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
