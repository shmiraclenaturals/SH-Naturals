import React, { useState, useRef } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  Search,
  Sparkles,
  ShoppingBag,
  Scale,
  X,
  ChevronRight,
  ChevronDown,
  Home,
  LayoutGrid,
  LogIn,
  LogOut,
  ArrowRight,
  SlidersHorizontal,
  PhoneCall,
} from 'lucide-react';
import {
  MAIN_STORE_CATEGORIES,
  CATEGORIES,
  StoreCategoryItem,
  SoapVariant,
  matchesProductCategory,
} from '../data/soaps';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import { getValidProductImageUrl, handleProductImageError, getSmallStudioImageUrl } from '../utils/productImages';
import {
  PRIMARY_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  getStoreWhatsAppLines,
} from '../utils/whatsapp';
import { getSocialProfiles, SocialPlatformIcon } from '../utils/socialLinks';

export type CurrentPageView = 'home' | 'products' | 'product-detail' | 'about' | 'service';

const HEADER_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="shBg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#2A1208"/><stop offset="100%" stop-color="#9A3412"/></linearGradient><linearGradient id="shOr" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FB923C"/><stop offset="100%" stop-color="#FBBF24"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="url(#shBg)"/><rect x="5" y="5" width="110" height="110" rx="22" fill="none" stroke="url(#shOr)" stroke-width="2.5" opacity="0.9"/><path d="M60 15 C67 23 68 32 60 39 C52 32 53 23 60 15 Z" fill="#FB923C"/><path d="M60 39 C68 33 77 34 81 40 C72 44 65 43 60 39 Z" fill="#F59E0B"/><path d="M60 39 C52 33 43 34 39 40 C48 44 55 43 60 39 Z" fill="#F59E0B"/><text x="60" y="79" text-anchor="middle" font-family="Georgia,serif" font-weight="800" font-size="42" letter-spacing="-1" fill="#FFFFFF">SH</text><rect x="26" y="88" width="68" height="2.5" rx="1.25" fill="url(#shOr)" opacity="0.95"/><text x="60" y="104" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10" letter-spacing="2.2" fill="#FED7AA">MIRACLE</text></svg>`;
export const PERMANENT_HEADER_LOGO = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(HEADER_LOGO_SVG)}`;

interface NavbarProps {
  currentView: CurrentPageView;
  setCurrentView: (view: CurrentPageView) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  langMode: 'ur' | 'en' | 'bi';
  setLangMode: (mode: 'ur' | 'en' | 'bi') => void;
  openQuiz: () => void;
  cartCount: number;
  openCart: () => void;
  compareCount: number;
  openCompare: () => void;
  activeCategory: string;
  setActiveCategory: (cat: string) => void;
  categories?: StoreCategoryItem[];
  allProducts?: SoapVariant[];
  onSelectProduct?: (soap: SoapVariant) => void;
  shopNumber?: string;
  siteConfig?: SiteConfig;
  currentUser?: FirebaseUser | null;
  onGoogleSignIn?: () => Promise<FirebaseUser | null>;
  onSignOut?: () => Promise<void>;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setCurrentView,
  searchQuery,
  setSearchQuery,
  langMode,
  setLangMode,
  openQuiz,
  cartCount,
  openCart,
  compareCount,
  openCompare,
  setActiveCategory,
  categories = [],
  allProducts = [],
  onSelectProduct,
  shopNumber = PRIMARY_WHATSAPP_NUMBER,
  siteConfig = DEFAULT_SITE_CONFIG,
  currentUser = null,
  onGoogleSignIn,
  onSignOut,
}) => {
  const whatsappLines = getStoreWhatsAppLines(shopNumber);
  const socialProfiles = getSocialProfiles(siteConfig);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [hoveredCategory, setHoveredCategory] = useState<string>('all');
  const [mobileCatTab, setMobileCatTab] = useState<string>('all');
  const closeTimeoutRef = useRef<number | null>(null);

  const allNavCategories: StoreCategoryItem[] = Array.from(
    new Map(
      [
        ...MAIN_STORE_CATEGORIES,
        ...CATEGORIES.filter((c) => c.id !== 'prompt_featured'),
        ...categories,
      ].map((c) => [c.id, c])
    ).values()
  );

  const isUrdu = langMode === 'ur';

  const rawLogoUrl = siteConfig.logoImageUrl?.trim();
  const activeLogoUrl =
    rawLogoUrl && !rawLogoUrl.startsWith('idb://') && !rawLogoUrl.startsWith('blob:')
      ? rawLogoUrl
      : PERMANENT_HEADER_LOGO;
  const logoShapeClass =
    siteConfig.logoShape === 'circle'
      ? 'rounded-full'
      : siteConfig.logoShape === 'square'
      ? 'rounded-none'
      : 'rounded-xl';

  const openMegaMenu = () => {
    if (closeTimeoutRef.current) {
      window.clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsMegaMenuOpen(true);
  };

  const scheduleCloseMegaMenu = () => {
    if (closeTimeoutRef.current) {
      window.clearTimeout(closeTimeoutRef.current);
    }
    closeTimeoutRef.current = window.setTimeout(() => {
      setIsMegaMenuOpen(false);
    }, 180);
  };

  const handleSelectCategory = (catId: string) => {
    setActiveCategory(catId);
    setCurrentView('products');
    setIsSidebarOpen(false);
    setIsMegaMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateView = (view: CurrentPageView) => {
    setCurrentView(view);
    setIsSidebarOpen(false);
    setIsMegaMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentView !== 'products') {
      setCurrentView('products');
    }
    setIsMobileSearchOpen(false);
  };

  const hoveredCatObj =
    allNavCategories.find((c) => c.id === hoveredCategory) || allNavCategories[0];
  const hoveredPreviewProducts = allProducts
    .filter((p) => matchesProductCategory(p, hoveredCategory))
    .slice(0, 8);

  const mobileCatPreviewProducts = allProducts
    .filter((p) => matchesProductCategory(p, mobileCatTab))
    .slice(0, 8);

  return (
    <>
      {/* =================================================================
          DEEP ROASTED ESPRESSO & BURNT SAFFRON STUDIO HEADER
      ================================================================= */}
      <header
        className="sticky top-0 z-40 bg-[#240F07]/95 backdrop-blur-md border-b border-[#5C2811] text-[#FFF7ED] shadow-md transition-colors"
        onMouseLeave={scheduleCloseMegaMenu}
      >
        <div className="h-[3px] w-full bg-gradient-to-r from-[#FBBF24] via-[#EA580C] to-[#F59E0B]" />
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 lg:h-[66px] flex items-center justify-between gap-3 lg:gap-8">
          {/* ZONE 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigateView('home')}
            className="flex items-center gap-2.5 shrink-0 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 rounded-xl"
          >
            <div
              className={`w-9 h-9 lg:w-10 lg:h-10 ${logoShapeClass} flex items-center justify-center overflow-hidden shrink-0 border border-amber-400/50 shadow-xs`}
              style={{
                backgroundColor: siteConfig.logoBgColor || '#9A3412',
              }}
            >
              {siteConfig.logoDisplayMode === 'text' ? (
                <span
                  className="text-sm font-display font-bold tracking-tight text-orange-200"
                >
                  {siteConfig.logoText || 'SH'}
                </span>
              ) : (
                <img
                  src={activeLogoUrl}
                  alt=""
                  aria-hidden="true"
                  width={40}
                  height={40}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    if (e.currentTarget.src !== PERMANENT_HEADER_LOGO) {
                      e.currentTarget.src = PERMANENT_HEADER_LOGO;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#FFF7ED] whitespace-nowrap truncate max-w-[165px] sm:max-w-none group-hover:text-amber-300 transition-colors">
              {siteConfig.storeName}
            </span>
          </button>

          {/* ZONE 2 (Desktop): Clean Single-Line Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-semibold text-[#FDBA74]">
            <button
              type="button"
              onClick={() => handleNavigateView('home')}
              className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                currentView === 'home'
                  ? 'border-[#FB923C] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {isUrdu ? 'ہوم' : 'Home'}
            </button>

            <div onMouseEnter={openMegaMenu} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsMegaMenuOpen((prev) => !prev)}
                className={`whitespace-nowrap shrink-0 py-1.5 inline-flex items-center gap-1 border-b-2 transition-colors cursor-pointer ${
                  isMegaMenuOpen
                    ? 'border-[#FB923C] text-amber-300'
                    : 'border-transparent hover:text-white'
                }`}
              >
                <span>{isUrdu ? 'کیٹگریز' : 'Categories'}</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    isMegaMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleSelectCategory('all')}
              className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                currentView === 'products'
                  ? 'border-[#FB923C] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {isUrdu ? 'پروڈکٹس' : 'Catalog'}
            </button>

            <button
              type="button"
              onClick={openQuiz}
              className="whitespace-nowrap shrink-0 py-1.5 border-b-2 border-transparent hover:text-amber-300 transition-colors cursor-pointer"
            >
              {isUrdu ? 'سکن ٹیسٹ' : 'Skin Quiz'}
            </button>

            <button
              type="button"
              onClick={() => handleNavigateView('about')}
              className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                currentView === 'about'
                  ? 'border-[#FB923C] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {isUrdu ? 'تعارف' : 'About'}
            </button>

            <button
              type="button"
              onClick={() => handleNavigateView('service')}
              className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                currentView === 'service'
                  ? 'border-[#FB923C] text-white'
                  : 'border-transparent hover:text-white'
              }`}
            >
              {isUrdu ? 'مدد' : 'Support'}
            </button>
          </nav>

          {/* ZONE 3: Search, Language, Google Sign-In, Compare & Primary Bag Action */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Desktop Inline Search */}
            <form
              onSubmit={handleSearchSubmit}
              className="hidden xl:flex items-center bg-[#3A190C] border border-[#6E3016] focus-within:bg-[#4A2010] focus-within:border-amber-400 rounded-xl px-2.5 h-9 w-52 transition-all"
            >
              <Search className="w-3.5 h-3.5 text-orange-300 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (currentView !== 'products') {
                    setCurrentView('products');
                  }
                }}
                placeholder={isUrdu ? 'تلاش کریں...' : 'Search soaps, oils...'}
                className="w-full px-2 text-xs text-[#FFF7ED] bg-transparent focus:outline-none placeholder:text-orange-200/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-orange-200 hover:text-white text-xs cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </form>

            {/* Mobile / Tablet Search Drawer Trigger */}
            <button
              type="button"
              onClick={() => setIsMobileSearchOpen((prev) => !prev)}
              className="xl:hidden min-w-[40px] min-h-[40px] rounded-xl hover:bg-[#3A190C] text-[#FED7AA] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Toggle Search"
            >
              {isMobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
            </button>

            {/* Language Switcher */}
            <div className="flex items-center bg-[#3A190C] border border-[#6E3016] rounded-xl p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setLangMode('en')}
                className={`px-2 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  langMode === 'en' ? 'bg-[#C2410C] text-white shadow-2xs' : 'text-[#FED7AA] hover:text-white'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLangMode('ur')}
                className={`px-2 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  langMode === 'ur' ? 'bg-[#C2410C] text-white shadow-2xs' : 'text-[#FED7AA] hover:text-white'
                }`}
              >
                اردو
              </button>
            </div>

            {/* Customer Google Sign-In Status */}
            {currentUser ? (
              <div className="hidden sm:inline-flex items-center gap-1.5 bg-[#3A190C] border border-[#6E3016] rounded-xl px-2 h-9 text-xs">
                {currentUser.photoURL && (
                  <img
                    src={currentUser.photoURL}
                    alt=""
                    aria-hidden="true"
                    width={20}
                    height={20}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover"
                  />
                )}
                <span className="font-semibold text-[#FFF7ED] max-w-[90px] truncate">
                  {currentUser.displayName || currentUser.email}
                </span>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={() => onSignOut()}
                    title={isUrdu ? 'لاگ آؤٹ' : 'Sign Out'}
                    aria-label={isUrdu ? 'لاگ آؤٹ' : 'Sign Out'}
                    className="text-orange-200 hover:text-rose-400 cursor-pointer p-0.5"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              onGoogleSignIn && (
                <button
                  type="button"
                  onClick={() => onGoogleSignIn().catch(() => {})}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-[#6E3016] hover:border-amber-400 bg-[#3A190C] text-[#FED7AA] hover:text-white font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isUrdu ? 'گوگل سائن ان' : 'Sign in'}</span>
                </button>
              )
            )}

            {/* Compare Products */}
            {compareCount > 0 && (
              <button
                type="button"
                onClick={openCompare}
                className="relative min-w-[40px] min-h-[40px] rounded-xl border border-[#6E3016] hover:border-amber-400 bg-[#3A190C] text-[#FED7AA] flex items-center justify-center transition-colors cursor-pointer"
                title={isUrdu ? 'موازنہ' : 'Compare'}
                aria-label={isUrdu ? 'موازنہ' : 'Compare'}
              >
                <Scale className="w-4 h-4" />
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C2410C] text-white font-bold text-[10px] tabular-nums flex items-center justify-center">
                  {compareCount}
                </span>
              </button>
            )}

            {/* Primary Action: Order Bag (Desktop) */}
            <button
              type="button"
              onClick={openCart}
              className="hidden sm:inline-flex items-center gap-2 bg-[#C2410C] hover:bg-[#9A3412] text-white px-4 h-9 rounded-xl font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-2xs border border-amber-300/30"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-amber-200" />
              <span>{isUrdu ? 'آرڈر بیگ' : 'Order Bag'}</span>
              <span className="font-mono tabular-nums text-[11px] bg-black/25 px-1.5 py-0.5 rounded-md text-white">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Expandable Search Strip */}
        {isMobileSearchOpen && (
          <div className="xl:hidden border-t border-[#5C2811] bg-[#2C1309] px-3.5 py-2.5">
            <form onSubmit={handleSearchSubmit} className="max-w-7xl mx-auto flex items-center gap-2">
              <div className="flex-1 flex items-center bg-[#3A190C] border border-[#6E3016] focus-within:border-amber-400 rounded-xl px-3 h-11">
                <Search className="w-4 h-4 text-orange-300 shrink-0" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (currentView !== 'products') {
                      setCurrentView('products');
                    }
                  }}
                  placeholder={isUrdu ? 'صابن، شیمپو یا ہیئر آئل تلاش کریں...' : 'Search soaps, shampoos, oils...'}
                  className="flex-1 px-2.5 text-sm text-[#FFF7ED] placeholder:text-orange-200/60 bg-transparent focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="p-1 text-orange-200 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="h-11 px-4 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-semibold text-xs whitespace-nowrap cursor-pointer"
              >
                {isUrdu ? 'تلاش' : 'Search'}
              </button>
            </form>
          </div>
        )}

        {/* =================================================================
            DESKTOP 2-PANE HOVER CATEGORIES MEGA-MENU
        ================================================================= */}
        {isMegaMenuOpen && (
          <div
            onMouseEnter={openMegaMenu}
            onMouseLeave={scheduleCloseMegaMenu}
            className="hidden lg:block absolute left-0 right-0 top-full z-50 px-6 pt-2"
          >
            <div className="max-w-7xl mx-auto bg-[#FFF3E6] text-[#231109] rounded-2xl shadow-2xl border border-[#E6B894] overflow-hidden flex min-h-[420px] max-h-[75vh]">
              {/* Left Rail */}
              <div className="w-72 bg-[#FDE4C8] border-r border-[#E6B894] overflow-y-auto p-3 space-y-1 shrink-0">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#5C3D2E]">
                  {isUrdu ? 'کیٹیگری منتخب کریں' : 'Browse by department'}
                </div>
                {allNavCategories.map((cat) => {
                  const count = allProducts.filter((p) =>
                    matchesProductCategory(p, cat.id)
                  ).length;
                  const isHovered = hoveredCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onMouseEnter={() => setHoveredCategory(cat.id)}
                      onClick={() => handleSelectCategory(cat.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                        isHovered
                          ? 'bg-white text-brand border border-[#F0D6C4] shadow-2xs'
                          : 'text-[#5C3D2E] hover:bg-white/75 hover:text-[#231109] border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className="text-base shrink-0">{cat.icon}</span>
                        <span className="truncate">
                          {isUrdu ? cat.labelUrdu : cat.labelEnglish}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 shrink-0 text-[11px] font-mono tabular-nums text-[#5C3D2E]">
                        {allProducts.length > 0 && <span>{count}</span>}
                        <ChevronRight
                          className={`w-3.5 h-3.5 ${
                            isHovered ? 'text-brand' : 'opacity-60'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right Pane */}
              <div className="flex-1 p-6 overflow-y-auto bg-[#FFF3E6] flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E6B894]">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{hoveredCatObj?.icon || '🌿'}</span>
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#231109]">
                          {isUrdu
                            ? hoveredCatObj?.labelUrdu
                            : hoveredCatObj?.labelEnglish}
                        </h2>
                        <p className="text-xs text-[#5C3D2E]">
                          {isUrdu
                            ? hoveredCatObj?.labelEnglish
                            : hoveredCatObj?.labelUrdu}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectCategory(hoveredCategory)}
                      className="px-4 py-2 rounded-xl bg-brand bg-brand-hover text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{isUrdu ? 'تمام دیکھیں' : 'View All'}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-orange-100" />
                    </button>
                  </div>

                  {hoveredPreviewProducts.length === 0 ? (
                    <div className="py-16 text-center text-xs text-[#5C3D2E]">
                      {isUrdu
                        ? 'اس کیٹیگری کی تمام مصنوعات دیکھنے کے لیے کلک کریں۔'
                        : 'Click View All to explore products in this category.'}
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                      {hoveredPreviewProducts.map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => {
                            setIsMegaMenuOpen(false);
                            if (onSelectProduct) {
                              onSelectProduct(prod);
                            } else {
                              handleSelectCategory(hoveredCategory);
                            }
                          }}
                          className="group text-left rounded-xl border border-[#E6B894] hover:border-brand p-2.5 transition-colors bg-[#FDE4C8]/65 hover:bg-[#FFF8F0] cursor-pointer"
                        >
                          <div className="h-24 w-full rounded-lg overflow-hidden bg-[#FFFDF8] p-1.5 flex items-center justify-center mb-2">
                            <img
                              src={
                                getSmallStudioImageUrl(
                                  getValidProductImageUrl(
                                    prod.imageUrl,
                                    prod.category,
                                    prod.slug || prod.id
                                  )
                                ) ||
                                getValidProductImageUrl(
                                  prod.imageUrl,
                                  prod.category,
                                  prod.slug || prod.id
                                )
                              }
                              alt=""
                              aria-hidden="true"
                              loading="lazy"
                              decoding="async"
                              width={360}
                              height={269}
                              referrerPolicy="no-referrer"
                              onError={(e) =>
                                handleProductImageError(
                                  e,
                                  prod.category,
                                  prod.slug || prod.id
                                )
                              }
                              className="max-w-full max-h-full w-auto h-auto object-contain rounded-md group-hover:scale-105 transition-transform duration-200"
                            />
                          </div>
                          <p className="text-xs font-semibold text-[#231109] truncate">
                            {isUrdu ? prod.nameUrdu : prod.nameEnglish}
                          </p>
                          <p className="text-xs font-mono tabular-nums font-bold text-brand mt-0.5">
                            Rs. {prod.pricePkr}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* =================================================================
          MOBILE FIXED BOTTOM THUMB DOCK (< md, <= 64px height)
      ================================================================= */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#240F07]/95 backdrop-blur-md border-t border-[#5C2811] grid grid-cols-4 items-center px-1 shadow-[0_-4px_20px_-8px_rgba(36,15,7,0.45)]"
      >
        <button
          type="button"
          onClick={() => handleNavigateView('home')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            currentView === 'home' && !isSidebarOpen
              ? 'text-amber-300 font-bold'
              : 'text-[#FDBA74] hover:text-white'
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px] font-semibold whitespace-nowrap">
            {isUrdu ? 'ہوم' : 'Home'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setIsSidebarOpen(true)}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            isSidebarOpen || currentView === 'products'
              ? 'text-amber-300 font-bold'
              : 'text-[#FDBA74] hover:text-white'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[11px] font-semibold whitespace-nowrap">
            {isUrdu ? 'کیٹگریز' : 'Categories'}
          </span>
        </button>

        <button
          type="button"
          onClick={openQuiz}
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#FDBA74] hover:text-amber-300 transition-colors cursor-pointer"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[11px] font-semibold whitespace-nowrap">
            {isUrdu ? 'سکن ٹیسٹ' : 'Quiz'}
          </span>
        </button>

        <button
          type="button"
          onClick={openCart}
          className="relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#FFF7ED] hover:text-amber-300 transition-colors cursor-pointer"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C2410C] text-white font-bold text-[10px] tabular-nums flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </div>
          <span className="text-[11px] font-semibold whitespace-nowrap">
            {isUrdu ? 'آرڈر بیگ' : 'Bag'}
          </span>
        </button>
      </nav>

      {/* =================================================================
          MOBILE 2-PANE BOTTOM SHEET / CATEGORY EXPLORER
      ================================================================= */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 flex flex-col justify-end md:justify-start md:flex-row">
          <div
            className="fixed inset-0 bg-[#1C0D06]/70 backdrop-blur-xs"
            onClick={() => setIsSidebarOpen(false)}
          />
          <aside className="relative w-full md:w-96 h-[86vh] md:h-full bg-[#FFF3E6] rounded-t-3xl md:rounded-none shadow-2xl flex flex-col z-10 overflow-hidden">
            {/* Sheet Drag Handle (Mobile) */}
            <div className="md:hidden pt-2.5 pb-1 flex justify-center bg-[#240F07]">
              <div className="w-10 h-1.5 rounded-full bg-amber-300/40" />
            </div>

            <div className="bg-[#2A1208] bg-obsidian-glow text-white px-4 py-3.5 flex items-center justify-between border-b border-orange-500/25">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="w-4 h-4 text-amber-300" />
                <div>
                  <h2 className="font-bold text-sm">
                    {isUrdu ? 'کیٹیگریز اور مصنوعات' : 'Browse Categories'}
                  </h2>
                  <p className="text-[11px] text-orange-200/90 tabular-nums">
                    {allProducts.length || 28} {isUrdu ? 'خالص مصنوعات' : 'organic items'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSidebarOpen(false)}
                className="min-w-[40px] min-h-[40px] rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
                aria-label="Close Categories"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Mobile Google Account Strip */}
            <div className="px-3.5 py-2.5 bg-[#FDE4C8] border-b border-[#E6B894] flex items-center justify-between gap-2">
              {currentUser ? (
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {currentUser.photoURL && (
                    <img
                      src={currentUser.photoURL}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#231109] truncate">
                      {currentUser.displayName || 'Signed In'}
                    </p>
                    <p className="text-[11px] text-[#5C3D2E] truncate">{currentUser.email}</p>
                  </div>
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => onSignOut()}
                      className="text-xs font-semibold text-rose-700 px-2.5 py-1.5 rounded-lg bg-[#FFF3E6] border border-[#E6B894] cursor-pointer shrink-0"
                    >
                      {isUrdu ? 'لاگ آؤٹ' : 'Sign Out'}
                    </button>
                  )}
                </div>
              ) : (
                onGoogleSignIn && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSidebarOpen(false);
                      onGoogleSignIn().catch(() => {});
                    }}
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-[#FFF3E6] border border-[#E6B894] text-[#231109] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <LogIn className="w-4 h-4 text-brand" />
                    <span>{isUrdu ? 'گوگل اکاؤنٹ سے سائن ان کریں' : 'Sign in with Google'}</span>
                  </button>
                )
              )}
            </div>

            {/* Split Explorer Inside Mobile Sheet */}
            <div className="flex-1 flex overflow-hidden">
              {/* Left Vertical Category Rail */}
              <div className="w-[38%] bg-[#FDE4C8] border-r border-[#E6B894] overflow-y-auto p-1.5 space-y-1">
                {allNavCategories.map((cat) => {
                  const isTabActive = mobileCatTab === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setMobileCatTab(cat.id)}
                      className={`w-full min-h-[46px] text-left px-2.5 py-2 rounded-xl text-[11px] font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                        isTabActive
                          ? 'bg-[#FFF3E6] text-brand border border-[#E6B894] shadow-2xs'
                          : 'text-[#5C3D2E] hover:bg-[#FFF3E6]/70'
                      }`}
                    >
                      <span className="text-base shrink-0">{cat.icon}</span>
                      <span className="line-clamp-2 leading-snug">
                        {isUrdu ? cat.labelUrdu : cat.labelEnglish.split('(')[0].trim()}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right Live Products Preview */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-[#FFF3E6]">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#FFF1E6]">
                  <span className="text-xs font-bold text-[#231109] truncate">
                    {isUrdu
                      ? allNavCategories.find((c) => c.id === mobileCatTab)?.labelUrdu
                      : allNavCategories.find((c) => c.id === mobileCatTab)?.labelEnglish}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectCategory(mobileCatTab)}
                    className="px-2.5 py-1.5 rounded-lg bg-brand text-white text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isUrdu ? 'تمام' : 'View All'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  {mobileCatPreviewProducts.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => {
                        setIsSidebarOpen(false);
                        if (onSelectProduct) {
                          onSelectProduct(prod);
                        } else {
                          handleSelectCategory(mobileCatTab);
                        }
                      }}
                      className="text-left rounded-xl border border-[#F0D6C4] p-2 hover:border-brand transition-colors bg-[#FFF9F5]/70 cursor-pointer"
                    >
                      <div className="h-24 w-full rounded-lg overflow-hidden bg-[#FFFDF8] p-1.5 flex items-center justify-center mb-1.5">
                        <img
                          src={
                            getSmallStudioImageUrl(
                              getValidProductImageUrl(
                                prod.imageUrl,
                                prod.category,
                                prod.slug || prod.id
                              )
                            ) ||
                            getValidProductImageUrl(
                              prod.imageUrl,
                              prod.category,
                              prod.slug || prod.id
                            )
                          }
                          alt=""
                          aria-hidden="true"
                          loading="lazy"
                          decoding="async"
                          width={360}
                          height={269}
                          referrerPolicy="no-referrer"
                          onError={(e) =>
                            handleProductImageError(
                              e,
                              prod.category,
                              prod.slug || prod.id
                            )
                          }
                          className="max-w-full max-h-full w-auto h-auto object-contain rounded-md"
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-[#231109] line-clamp-2 leading-snug">
                        {isUrdu ? prod.nameUrdu : prod.nameEnglish}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums font-bold text-brand mt-1">
                        Rs. {prod.pricePkr}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Quick Page Links */}
                <div className="pt-3 border-t border-[#FFF1E6] grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavigateView('about')}
                    className="min-h-[42px] px-3 rounded-xl bg-[#FFF9F5] border border-[#F0D6C4] text-xs font-semibold text-[#5C3D2E] cursor-pointer"
                  >
                    {isUrdu ? 'ہمارے بارے میں' : 'About Us'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateView('service')}
                    className="min-h-[42px] px-3 rounded-xl bg-[#FFF9F5] border border-[#F0D6C4] text-xs font-semibold text-[#5C3D2E] cursor-pointer"
                  >
                    {isUrdu ? 'کسٹمر سپورٹ' : 'Support & FAQ'}
                  </button>
                </div>

                {/* Official Store WhatsApp Helplines */}
                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] font-bold text-[#5C3D2E]">
                    {isUrdu ? '24/7 واٹس ایپ ہیلپ لائن' : '24/7 WhatsApp Helplines'}
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {whatsappLines.map((line) => (
                      <a
                        key={line.id}
                        href={buildWhatsAppUrl(line.raw)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-2.5 py-2 rounded-xl bg-brand bg-brand-hover text-white flex items-center justify-center gap-1.5 font-mono text-[11px] font-bold"
                      >
                        <PhoneCall className="w-3.5 h-3.5 text-orange-200 shrink-0" />
                        <span>{line.display}</span>
                      </a>
                    ))}
                  </div>
                </div>

                {/* Official Social Media Accounts (TikTok, Instagram, Facebook) */}
                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] font-bold text-[#5C3D2E]">
                    {isUrdu ? 'سوشل میڈیا پر فالو کریں' : 'Follow Us'}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {socialProfiles.map((profile) => (
                      <a
                        key={profile.id}
                        href={profile.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`min-h-[40px] px-2 py-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all ${profile.btnClass}`}
                      >
                        <SocialPlatformIcon platform={profile.id} className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{isUrdu ? profile.labelUr : profile.labelEn}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
