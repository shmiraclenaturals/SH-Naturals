import React, { useState, useRef } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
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
import { getValidProductImageUrl, handleProductImageError } from '../utils/productImages';
import {
  PRIMARY_WHATSAPP_NUMBER,
  buildWhatsAppUrl,
  getStoreWhatsAppLines,
} from '../utils/whatsapp';
import { getSocialProfiles, SocialPlatformIcon } from '../utils/socialLinks';

export type CurrentPageView = 'home' | 'products' | 'product-detail' | 'about' | 'service';

const HEADER_LOGO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120"><defs><linearGradient id="shBg" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#111827"/><stop offset="100%" stop-color="#064E3B"/></linearGradient><linearGradient id="shEm" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#34D399"/><stop offset="100%" stop-color="#FBBF24"/></linearGradient></defs><rect width="120" height="120" rx="26" fill="url(#shBg)"/><rect x="5" y="5" width="110" height="110" rx="22" fill="none" stroke="url(#shEm)" stroke-width="2.5" opacity="0.9"/><path d="M60 15 C67 23 68 32 60 39 C52 32 53 23 60 15 Z" fill="#34D399"/><path d="M60 39 C68 33 77 34 81 40 C72 44 65 43 60 39 Z" fill="#10B981"/><path d="M60 39 C52 33 43 34 39 40 C48 44 55 43 60 39 Z" fill="#10B981"/><text x="60" y="79" text-anchor="middle" font-family="Georgia,serif" font-weight="800" font-size="42" letter-spacing="-1" fill="#FFFFFF">SH</text><rect x="26" y="88" width="68" height="2.5" rx="1.25" fill="url(#shEm)" opacity="0.95"/><text x="60" y="104" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="10" letter-spacing="2.2" fill="#34D399">MIRACLE</text></svg>`;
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
          LOGO-MATCHED BOTANICAL STUDIO HEADER (Emerald/Gold Hairline + Pearl Surface)
      ================================================================= */}
      <header
        className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#D8EAE0] transition-colors"
        onMouseLeave={scheduleCloseMegaMenu}
      >
        <div className="h-[2.5px] w-full bg-gradient-to-r from-[#042018] via-[#10B981] to-[#FBBF24]" />
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 lg:h-[66px] flex items-center justify-between gap-3 lg:gap-8">
          {/* ZONE 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigateView('home')}
            className="flex items-center gap-2.5 shrink-0 text-left group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded-xl"
          >
            <div
              className={`w-9 h-9 lg:w-10 lg:h-10 ${logoShapeClass} flex items-center justify-center overflow-hidden shrink-0 border border-amber-400/40 shadow-xs`}
              style={{
                backgroundColor: siteConfig.logoBgColor || '#064E3B',
              }}
            >
              {siteConfig.logoDisplayMode === 'text' ? (
                <span
                  className="text-sm font-display font-bold tracking-tight text-emerald-300"
                >
                  {siteConfig.logoText || 'SH'}
                </span>
              ) : (
                <img
                  src={activeLogoUrl}
                  alt={siteConfig.storeName}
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
            <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#07271D] whitespace-nowrap truncate max-w-[165px] sm:max-w-none group-hover:text-brand transition-colors">
              {siteConfig.storeName}
            </span>
          </button>

          {/* ZONE 2 (Desktop): Clean Single-Line Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-[13px] font-semibold text-[#3B574D]">
            <button
              type="button"
              onClick={() => handleNavigateView('home')}
              className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                currentView === 'home'
                  ? 'border-brand text-[#07271D]'
                  : 'border-transparent hover:text-[#07271D]'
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
                    ? 'border-brand text-brand'
                    : 'border-transparent hover:text-[#07271D]'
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
                  ? 'border-brand text-[#07271D]'
                  : 'border-transparent hover:text-[#07271D]'
              }`}
            >
              {isUrdu ? 'پروڈکٹس' : 'Catalog'}
            </button>

            <button
              type="button"
              onClick={openQuiz}
              className="whitespace-nowrap shrink-0 py-1.5 border-b-2 border-transparent hover:text-brand transition-colors cursor-pointer"
            >
              {isUrdu ? 'سکن ٹیسٹ' : 'Skin Quiz'}
            </button>

            <button
              type="button"
              onClick={() => handleNavigateView('about')}
              className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                currentView === 'about'
                  ? 'border-brand text-[#07271D]'
                  : 'border-transparent hover:text-[#07271D]'
              }`}
            >
              {isUrdu ? 'تعارف' : 'About'}
            </button>

            <button
              type="button"
              onClick={() => handleNavigateView('service')}
              className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                currentView === 'service'
                  ? 'border-brand text-[#07271D]'
                  : 'border-transparent hover:text-[#07271D]'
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
              className="hidden xl:flex items-center bg-[#F4FAF6] border border-[#D8EAE0] focus-within:bg-white focus-within:border-brand rounded-xl px-2.5 h-9 w-52 transition-all"
            >
              <Search className="w-3.5 h-3.5 text-[#6B8B7E] shrink-0" />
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
                className="w-full px-2 text-xs text-[#07271D] bg-transparent focus:outline-none placeholder:text-[#6B8B7E]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-[#6B8B7E] hover:text-[#07271D] text-xs cursor-pointer"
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
              className="xl:hidden min-w-[40px] min-h-[40px] rounded-xl hover:bg-[#EDF6F0] text-[#1E4235] flex items-center justify-center transition-colors cursor-pointer"
              aria-label="Toggle Search"
            >
              {isMobileSearchOpen ? <X className="w-4 h-4" /> : <Search className="w-4 h-4" />}
            </button>

            {/* Language Switcher */}
            <div className="flex items-center bg-[#EDF6F0] border border-[#D8EAE0] rounded-xl p-0.5 text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setLangMode('en')}
                className={`px-2 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  langMode === 'en' ? 'bg-white text-[#07271D] shadow-2xs' : 'text-[#4E6B60] hover:text-[#07271D]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLangMode('ur')}
                className={`px-2 py-1 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  langMode === 'ur' ? 'bg-white text-[#07271D] shadow-2xs' : 'text-[#4E6B60] hover:text-[#07271D]'
                }`}
              >
                اردو
              </button>
            </div>

            {/* Customer Google Sign-In Status */}
            {currentUser ? (
              <div className="hidden sm:inline-flex items-center gap-1.5 bg-[#F4FAF6] border border-[#D8EAE0] rounded-xl px-2 h-9 text-xs">
                {currentUser.photoURL && (
                  <img
                    src={currentUser.photoURL}
                    alt={currentUser.displayName || 'Customer'}
                    referrerPolicy="no-referrer"
                    className="w-5 h-5 rounded-full object-cover"
                  />
                )}
                <span className="font-semibold text-[#07271D] max-w-[90px] truncate">
                  {currentUser.displayName || currentUser.email}
                </span>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={() => onSignOut()}
                    title={isUrdu ? 'لاگ آؤٹ' : 'Sign Out'}
                    className="text-[#6B8B7E] hover:text-rose-600 cursor-pointer p-0.5"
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
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-xl border border-[#D8EAE0] hover:border-brand bg-white text-[#1E4235] hover:text-brand font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 text-brand" />
                  <span>{isUrdu ? 'گوگل سائن ان' : 'Sign in'}</span>
                </button>
              )
            )}

            {/* Compare Products */}
            {compareCount > 0 && (
              <button
                type="button"
                onClick={openCompare}
                className="relative min-w-[40px] min-h-[40px] rounded-xl border border-[#D8EAE0] hover:border-brand bg-white text-[#1E4235] flex items-center justify-center transition-colors cursor-pointer"
                title={isUrdu ? 'موازنہ' : 'Compare'}
              >
                <Scale className="w-4 h-4" />
                <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white font-bold text-[10px] tabular-nums flex items-center justify-center">
                  {compareCount}
                </span>
              </button>
            )}

            {/* Primary Action: Order Bag (Desktop) */}
            <button
              type="button"
              onClick={openCart}
              className="hidden sm:inline-flex items-center gap-2 bg-brand bg-brand-hover text-white px-4 h-9 rounded-xl font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-2xs"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-emerald-100" />
              <span>{isUrdu ? 'آرڈر بیگ' : 'Order Bag'}</span>
              <span className="font-mono tabular-nums text-[11px] bg-white/20 px-1.5 py-0.5 rounded-md text-white">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Expandable Search Strip */}
        {isMobileSearchOpen && (
          <div className="xl:hidden border-t border-[#D8EAE0] bg-white px-3.5 py-2.5">
            <form onSubmit={handleSearchSubmit} className="max-w-7xl mx-auto flex items-center gap-2">
              <div className="flex-1 flex items-center bg-[#F4FAF6] border border-[#D8EAE0] focus-within:bg-white focus-within:border-brand rounded-xl px-3 h-11">
                <Search className="w-4 h-4 text-[#6B8B7E] shrink-0" />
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
                  className="flex-1 px-2.5 text-sm text-[#07271D] bg-transparent focus:outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 text-[#6B8B7E] hover:text-[#07271D]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <button
                type="submit"
                className="h-11 px-4 rounded-xl bg-brand text-white font-semibold text-xs whitespace-nowrap cursor-pointer"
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
            <div className="max-w-7xl mx-auto bg-white text-[#07271D] rounded-2xl shadow-2xl border border-[#D8EAE0] overflow-hidden flex min-h-[420px] max-h-[75vh]">
              {/* Left Rail */}
              <div className="w-72 bg-[#F4FAF6] border-r border-[#D8EAE0] overflow-y-auto p-3 space-y-1 shrink-0">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#4E6B60]">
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
                          ? 'bg-white text-brand border border-[#D8EAE0] shadow-2xs'
                          : 'text-[#3B574D] hover:bg-white/75 hover:text-[#07271D] border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <span className="text-base shrink-0">{cat.icon}</span>
                        <span className="truncate">
                          {isUrdu ? cat.labelUrdu : cat.labelEnglish}
                        </span>
                      </span>
                      <span className="flex items-center gap-1 shrink-0 text-[11px] font-mono tabular-nums text-[#6B8B7E]">
                        {allProducts.length > 0 && <span>{count}</span>}
                        <ChevronRight
                          className={`w-3.5 h-3.5 ${
                            isHovered ? 'text-brand' : 'opacity-40'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Right Pane */}
              <div className="flex-1 p-6 overflow-y-auto bg-white flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#EDF6F0]">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{hoveredCatObj?.icon || '🌿'}</span>
                      <div>
                        <h3 className="font-display text-lg font-bold text-[#07271D]">
                          {isUrdu
                            ? hoveredCatObj?.labelUrdu
                            : hoveredCatObj?.labelEnglish}
                        </h3>
                        <p className="text-xs text-[#4E6B60]">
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
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-100" />
                    </button>
                  </div>

                  {hoveredPreviewProducts.length === 0 ? (
                    <div className="py-16 text-center text-xs text-[#4E6B60]">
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
                          className="group text-left rounded-xl border border-[#D8EAE0] hover:border-brand p-2.5 transition-colors bg-[#F4FAF6]/70 hover:bg-white cursor-pointer"
                        >
                          <div className="h-28 w-full rounded-lg overflow-hidden bg-[#EDF6F0] mb-2">
                            <img
                              src={getValidProductImageUrl(
                                prod.imageUrl,
                                prod.category,
                                prod.slug || prod.id
                              )}
                              alt={prod.nameEnglish}
                              referrerPolicy="no-referrer"
                              onError={(e) =>
                                handleProductImageError(
                                  e,
                                  prod.category,
                                  prod.slug || prod.id
                                )
                              }
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                            />
                          </div>
                          <p className="text-xs font-semibold text-[#07271D] truncate">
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
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#D8EAE0] grid grid-cols-4 items-center px-1 shadow-[0_-4px_20px_-10px_rgba(6,78,59,0.16)]"
      >
        <button
          type="button"
          onClick={() => handleNavigateView('home')}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            currentView === 'home' && !isSidebarOpen
              ? 'text-brand font-bold'
              : 'text-[#4E6B60] hover:text-[#07271D]'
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
              ? 'text-brand font-bold'
              : 'text-[#4E6B60] hover:text-[#07271D]'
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
          className="min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#4E6B60] hover:text-brand transition-colors cursor-pointer"
        >
          <Sparkles className="w-5 h-5" />
          <span className="text-[11px] font-semibold whitespace-nowrap">
            {isUrdu ? 'سکن ٹیسٹ' : 'Quiz'}
          </span>
        </button>

        <button
          type="button"
          onClick={openCart}
          className="relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[#07271D] hover:text-brand transition-colors cursor-pointer"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white font-bold text-[10px] tabular-nums flex items-center justify-center">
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
            className="fixed inset-0 bg-[#042018]/65 backdrop-blur-xs"
            onClick={() => setIsSidebarOpen(false)}
          />
          <aside className="relative w-full md:w-96 h-[86vh] md:h-full bg-white rounded-t-3xl md:rounded-none shadow-2xl flex flex-col z-10 overflow-hidden">
            {/* Sheet Drag Handle (Mobile) */}
            <div className="md:hidden pt-2.5 pb-1 flex justify-center bg-[#042018]">
              <div className="w-10 h-1.5 rounded-full bg-amber-300/40" />
            </div>

            <div className="bg-[#052E24] bg-obsidian-glow text-white px-4 py-3.5 flex items-center justify-between border-b border-emerald-900/60">
              <div className="flex items-center gap-2.5">
                <SlidersHorizontal className="w-4 h-4 text-amber-300" />
                <div>
                  <h3 className="font-bold text-sm">
                    {isUrdu ? 'کیٹیگریز اور مصنوعات' : 'Browse Categories'}
                  </h3>
                  <p className="text-[11px] text-emerald-200/90 tabular-nums">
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
            <div className="px-3.5 py-2.5 bg-[#F4FAF6] border-b border-[#D8EAE0] flex items-center justify-between gap-2">
              {currentUser ? (
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  {currentUser.photoURL && (
                    <img
                      src={currentUser.photoURL}
                      alt={currentUser.displayName || 'Customer'}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-full object-cover shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#07271D] truncate">
                      {currentUser.displayName || 'Signed In'}
                    </p>
                    <p className="text-[11px] text-[#4E6B60] truncate">{currentUser.email}</p>
                  </div>
                  {onSignOut && (
                    <button
                      type="button"
                      onClick={() => onSignOut()}
                      className="text-xs font-semibold text-rose-600 px-2.5 py-1.5 rounded-lg bg-white border border-[#D8EAE0] cursor-pointer shrink-0"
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
                    className="flex-1 min-h-[44px] px-3 rounded-xl bg-white border border-[#D8EAE0] text-[#07271D] font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer"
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
              <div className="w-[38%] bg-[#F4FAF6] border-r border-[#D8EAE0] overflow-y-auto p-1.5 space-y-1">
                {allNavCategories.map((cat) => {
                  const isTabActive = mobileCatTab === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setMobileCatTab(cat.id)}
                      className={`w-full min-h-[46px] text-left px-2.5 py-2 rounded-xl text-[11px] font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
                        isTabActive
                          ? 'bg-white text-brand border border-[#D8EAE0] shadow-2xs'
                          : 'text-[#3B574D] hover:bg-white/70'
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
              <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-white">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EDF6F0]">
                  <span className="text-xs font-bold text-[#07271D] truncate">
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
                      className="text-left rounded-xl border border-[#D8EAE0] p-2 hover:border-brand transition-colors bg-[#F4FAF6]/70 cursor-pointer"
                    >
                      <div className="aspect-4/3 w-full rounded-lg overflow-hidden bg-[#EDF6F0] mb-1.5">
                        <img
                          src={getValidProductImageUrl(
                            prod.imageUrl,
                            prod.category,
                            prod.slug || prod.id
                          )}
                          alt={prod.nameEnglish}
                          referrerPolicy="no-referrer"
                          onError={(e) =>
                            handleProductImageError(
                              e,
                              prod.category,
                              prod.slug || prod.id
                            )
                          }
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="text-[11px] font-semibold text-[#07271D] line-clamp-2 leading-snug">
                        {isUrdu ? prod.nameUrdu : prod.nameEnglish}
                      </p>
                      <p className="text-[11px] font-mono tabular-nums font-bold text-brand mt-1">
                        Rs. {prod.pricePkr}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Quick Page Links */}
                <div className="pt-3 border-t border-[#EDF6F0] grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleNavigateView('about')}
                    className="min-h-[42px] px-3 rounded-xl bg-[#F4FAF6] border border-[#D8EAE0] text-xs font-semibold text-[#1E4235] cursor-pointer"
                  >
                    {isUrdu ? 'ہمارے بارے میں' : 'About Us'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateView('service')}
                    className="min-h-[42px] px-3 rounded-xl bg-[#F4FAF6] border border-[#D8EAE0] text-xs font-semibold text-[#1E4235] cursor-pointer"
                  >
                    {isUrdu ? 'کسٹمر سپورٹ' : 'Support & FAQ'}
                  </button>
                </div>

                {/* Official Store WhatsApp Helplines */}
                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] font-bold text-[#4E6B60]">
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
                        <PhoneCall className="w-3.5 h-3.5 text-emerald-200 shrink-0" />
                        <span>{line.display}</span>
                      </a>
                    ))}
                  </div>
                </div>

                {/* Official Social Media Accounts (TikTok, Instagram, Facebook) */}
                <div className="pt-2 space-y-1.5">
                  <p className="text-[11px] font-bold text-[#4E6B60]">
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
