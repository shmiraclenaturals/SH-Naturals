import React, { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react';
import { SOAP_VARIANTS, ADMIN_CATEGORY_OPTIONS, SoapVariant, StoreCategoryItem, ProductReview, matchesProductCategory } from './data/soaps';
import { SH_MIRACLE_PRODUCTS, MIRACLE_VOICEOVER_SCRIPT, MiracleProduct, VoiceoverScript } from './data/shMiracleProducts';
import { SiteConfig, DEFAULT_SITE_CONFIG } from './data/siteConfig';
import {
  getLockedProductImageUrl,
  isBrokenLegacyImageUrl,
  LOCKED_BRAND_LOGO_IMAGE,
  LOCKED_SITE_IMAGES,
} from './utils/productImages';
import { getCombinedReviewStats } from './utils/reviewStats';
import { sanitizeRawSocialInput } from './utils/socialLinks';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  loadLocalGuestOrders,
  updateLocalGuestOrderStatus,
  deleteLocalGuestOrder,
  type CustomerOrder,
  type OrderStatus,
} from './utils/guestOrders';
import type { AdminSessionUser } from './utils/adminAuthApi';
import { Navbar, CurrentPageView } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { SoapCard } from './components/SoapCard';
import type { CartItem } from './components/CartOrderModal';
import { Footer } from './components/Footer';
import { getApiUrl } from './utils/apiBase';
import { Sparkles, Home, Search, Bot, ShoppingBag, Truck, Check, X } from 'lucide-react';

const ProductDetailPage = lazy(() => import('./components/ProductDetailPage').then((m) => ({ default: m.ProductDetailPage })));
const AboutUsSection = lazy(() => import('./components/AboutUsSection').then((m) => ({ default: m.AboutUsSection })));
const CustomerServiceSection = lazy(() => import('./components/CustomerServiceSection').then((m) => ({ default: m.CustomerServiceSection })));
const SkinQuizModal = lazy(() => import('./components/SkinQuizModal').then((m) => ({ default: m.SkinQuizModal })));
const CompareDrawer = lazy(() => import('./components/CompareDrawer').then((m) => ({ default: m.CompareDrawer })));
const CartOrderModal = lazy(() => import('./components/CartOrderModal').then((m) => ({ default: m.CartOrderModal })));
const AdminPanelModal = lazy(() => import('./components/AdminPanelModal').then((m) => ({ default: m.AdminPanelModal })));
const AdminLoginModal = lazy(() => import('./components/AdminLoginModal').then((m) => ({ default: m.AdminLoginModal })));
const ProductShareModal = lazy(() => import('./components/ProductShareModal').then((m) => ({ default: m.ProductShareModal })));
const AiAgentWidget = lazy(() => import('./components/AiAgentWidget').then((m) => ({ default: m.AiAgentWidget })));

let firebaseClientPromise: Promise<typeof import('./firebase')> | null = null;
function loadFirebaseClient() {
  if (!firebaseClientPromise) firebaseClientPromise = import('./firebase');
  return firebaseClientPromise;
}

let firebaseStorePromise: Promise<typeof import('./utils/firebaseStore')> | null = null;
function loadFirebaseStore() {
  if (!firebaseStorePromise) firebaseStorePromise = import('./utils/firebaseStore');
  return firebaseStorePromise;
}

let firebaseAuthPkgPromise: Promise<typeof import('firebase/auth')> | null = null;
function loadFirebaseAuthPkg() {
  if (!firebaseAuthPkgPromise) firebaseAuthPkgPromise = import('firebase/auth');
  return firebaseAuthPkgPromise;
}

let adminAuthApiPromise: Promise<typeof import('./utils/adminAuthApi')> | null = null;
function loadAdminAuthApi() {
  if (!adminAuthApiPromise) adminAuthApiPromise = import('./utils/adminAuthApi');
  return adminAuthApiPromise;
}

let imageStoragePromise: Promise<typeof import('./utils/imageStorage')> | null = null;
function loadImageStorage() {
  if (!imageStoragePromise) imageStoragePromise = import('./utils/imageStorage');
  return imageStoragePromise;
}

let videoStoragePromise: Promise<typeof import('./utils/videoStorage')> | null = null;
function loadVideoStorage() {
  if (!videoStoragePromise) videoStoragePromise = import('./utils/videoStorage');
  return videoStoragePromise;
}

function safeGetLocalStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch (err) {
    console.warn(`LocalStorage read skipped for ${key}:`, err);
    return null;
  }
}

function safeSetLocalStorage(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.warn(`LocalStorage write skipped for ${key}:`, err);
    return false;
  }
}

function safeRemoveLocalStorage(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.warn(`LocalStorage remove skipped for ${key}:`, err);
  }
}

function isAcceptableImageUrl(rawUrl: string): boolean {
  return (
    rawUrl.length > 5 &&
    !rawUrl.startsWith('blob:') &&
    !isBrokenLegacyImageUrl(rawUrl) &&
    (rawUrl.startsWith('data:image/') ||
      rawUrl.startsWith('idb://') ||
      rawUrl.startsWith('http') ||
      rawUrl.startsWith('/'))
  );
}

function sanitizeSoapList(list: SoapVariant[]): SoapVariant[] {
  return list.map((s) => {
    const locked = getLockedProductImageUrl(s.slug) || getLockedProductImageUrl(s.id);
    const rawUrl = typeof s.imageUrl === 'string' ? s.imageUrl.trim() : '';
    return {
      ...s,
      imageUrl: isAcceptableImageUrl(rawUrl) ? rawUrl : locked,
    };
  });
}

function sanitizeMiracleList(list: MiracleProduct[]): MiracleProduct[] {
  return list.map((m) => {
    const locked = getLockedProductImageUrl(m.id);
    const rawUrl = typeof m.imageUrl === 'string' ? m.imageUrl.trim() : '';
    const fixedImg = isAcceptableImageUrl(rawUrl) ? rawUrl : locked;
    if (m.id === 'miracle-shampoo' && m.category === 'hair') {
      return { ...m, category: 'shampoos', imageUrl: fixedImg };
    }
    if (m.id === 'miracle-hair-oil' && m.category === 'hair') {
      return { ...m, category: 'oils', imageUrl: fixedImg };
    }
    return { ...m, imageUrl: fixedImg };
  });
}

function sanitizeSiteConfig(parsed: Partial<SiteConfig>): SiteConfig {
  const merged: SiteConfig = { ...DEFAULT_SITE_CONFIG, ...parsed };
  const validUrl = (url?: string) =>
    typeof url === 'string' && url.trim().length > 5 && !url.startsWith('blob:') && !isBrokenLegacyImageUrl(url);

  // Upgrade legacy or pre-orange palettes cleanly to the Warm Burnt Orange & Espresso palette
  const upperPrimary = (merged.primaryColor || '').toUpperCase();
  const upperAccent = (merged.accentColor || '').toUpperCase();
  const upperLogoBg = (merged.logoBgColor || '').toUpperCase();

  const isLegacyPair =
    (upperPrimary === '#047857' && upperAccent === '#111827') ||
    (upperPrimary === '#065F46' && upperAccent === '#052E24');
  const isLegacyPrimary =
    !upperPrimary ||
    isLegacyPair ||
    upperPrimary === '#065F46' ||
    upperPrimary === '#047857' ||
    upperPrimary === '#0E1E25' ||
    upperPrimary === '#00368B' ||
    upperPrimary === '#1B4332';
  const isLegacyAccent =
    !upperAccent ||
    isLegacyPair ||
    upperAccent === '#052E24' ||
    upperAccent === '#00AD9F' ||
    upperAccent === '#B87720';
  const isLegacyLogoBg =
    !upperLogoBg ||
    upperLogoBg === '#064E3B' ||
    upperLogoBg === '#111827' ||
    upperLogoBg === '#0E1E25' ||
    upperLogoBg === '#00368B' ||
    upperLogoBg === '#1B4332';

  return {
    ...merged,
    primaryColor: isLegacyPrimary ? DEFAULT_SITE_CONFIG.primaryColor : merged.primaryColor,
    accentColor: isLegacyAccent ? DEFAULT_SITE_CONFIG.accentColor : merged.accentColor,
    logoBgColor: isLegacyLogoBg ? DEFAULT_SITE_CONFIG.logoBgColor : merged.logoBgColor,
    logoImageUrl: validUrl(merged.logoImageUrl) ? merged.logoImageUrl : LOCKED_BRAND_LOGO_IMAGE,
    heroBgImageUrl: validUrl(merged.heroBgImageUrl)
      ? merged.heroBgImageUrl
      : LOCKED_SITE_IMAGES.heroBgImageUrl,
    topRightPromo: {
      ...DEFAULT_SITE_CONFIG.topRightPromo,
      ...merged.topRightPromo,
      imageUrl: validUrl(merged.topRightPromo?.imageUrl)
        ? merged.topRightPromo.imageUrl
        : LOCKED_SITE_IMAGES.topRightPromoImageUrl,
    },
    bottomRightPromo: {
      ...DEFAULT_SITE_CONFIG.bottomRightPromo,
      ...merged.bottomRightPromo,
      imageUrl: validUrl(merged.bottomRightPromo?.imageUrl)
        ? merged.bottomRightPromo.imageUrl
        : LOCKED_SITE_IMAGES.bottomRightPromoImageUrl,
    },
    tiktokUrl: sanitizeRawSocialInput(merged.tiktokUrl),
    instagramUrl: sanitizeRawSocialInput(merged.instagramUrl),
    facebookUrl: sanitizeRawSocialInput(merged.facebookUrl),
  };
}

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [langMode, setLangMode] = useState<'ur' | 'en' | 'bi'>('en');
  const [currentPageView, setCurrentPageView] = useState<CurrentPageView>('home');

  // Dynamic Product State with LocalStorage + IndexedDB + Server Store Config Persistence
  const [soapsList, setSoapsList] = useState<SoapVariant[]>(() => {
    const saved = safeGetLocalStorage('sufi_soaps_custom');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return sanitizeSoapList(parsed);
        }
      } catch (e) {
        console.warn('Could not parse sufi_soaps_custom:', e);
      }
    }
    return SOAP_VARIANTS;
  });

  const [miracleList, setMiracleList] = useState<MiracleProduct[]>(() => {
    const saved = safeGetLocalStorage('sh_miracle_custom');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return sanitizeMiracleList(parsed);
        }
      } catch (e) {
        console.warn('Could not parse sh_miracle_custom:', e);
      }
    }
    return SH_MIRACLE_PRODUCTS;
  });

  // Persistent Star Ratings & Reviews State (keyed by product slug or id)
  const [productRatings, setProductRatings] = useState<
    Record<string, { rating: number; reviewCount: number; reviews: ProductReview[] }>
  >(() => {
    const saved = safeGetLocalStorage('sh_miracle_product_ratings_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') return parsed;
      } catch (e) {
        console.warn('Could not parse sh_miracle_product_ratings_v1:', e);
      }
    }
    return {};
  });

  useEffect(() => {
    safeSetLocalStorage('sh_miracle_product_ratings_v1', JSON.stringify(productRatings));
  }, [productRatings]);

  // Dynamic Categories State with LocalStorage Persistence
  const [customCategories, setCustomCategories] = useState<StoreCategoryItem[]>(() => {
    const saved = safeGetLocalStorage('sufi_custom_categories');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        console.warn('Could not parse sufi_custom_categories:', e);
      }
    }
    return ADMIN_CATEGORY_OPTIONS;
  });

  useEffect(() => {
    safeSetLocalStorage('sufi_custom_categories', JSON.stringify(customCategories));
  }, [customCategories]);

  // Dynamic Entire Website CMS Configuration State
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => {
    const saved = safeGetLocalStorage('sh_miracle_site_config_v1');
    if (saved) {
      try {
        return sanitizeSiteConfig(JSON.parse(saved));
      } catch (e) {
        console.warn('Could not parse sh_miracle_site_config_v1:', e);
      }
    }
    return DEFAULT_SITE_CONFIG;
  });

  useEffect(() => {
    let cancelled = false;
    const hasInlineImg =
      siteConfig.heroBgImageUrl?.startsWith('data:image/') ||
      (siteConfig.logoImageUrl?.startsWith('data:image/') && !siteConfig.logoImageUrl.startsWith('data:image/svg+xml')) ||
      siteConfig.topRightPromo.imageUrl?.startsWith('data:image/') ||
      siteConfig.bottomRightPromo.imageUrl?.startsWith('data:image/');

    if (!hasInlineImg) {
      safeSetLocalStorage('sh_miracle_site_config_v1', JSON.stringify(siteConfig));
      return;
    }

    async function persistSiteConfigSafely() {
      const { saveProductImageToDB } = await loadImageStorage();
      const configToSave: SiteConfig = {
        ...siteConfig,
        topRightPromo: { ...siteConfig.topRightPromo },
        bottomRightPromo: { ...siteConfig.bottomRightPromo },
      };

      const inlineLimit = 65000;
      if (configToSave.heroBgImageUrl?.startsWith('data:image/') && configToSave.heroBgImageUrl.length > inlineLimit) {
        await saveProductImageToDB('site_heroBg', configToSave.heroBgImageUrl);
        configToSave.heroBgImageUrl = 'idb://site_heroBg';
      }
      if (
        configToSave.logoImageUrl?.startsWith('data:image/') &&
        !configToSave.logoImageUrl.startsWith('data:image/svg+xml') &&
        configToSave.logoImageUrl.length > inlineLimit
      ) {
        await saveProductImageToDB('site_logoImg', configToSave.logoImageUrl);
        configToSave.logoImageUrl = 'idb://site_logoImg';
      }
      if (configToSave.topRightPromo.imageUrl?.startsWith('data:image/') && configToSave.topRightPromo.imageUrl.length > inlineLimit) {
        await saveProductImageToDB('site_topPromo', configToSave.topRightPromo.imageUrl);
        configToSave.topRightPromo.imageUrl = 'idb://site_topPromo';
      }
      if (configToSave.bottomRightPromo.imageUrl?.startsWith('data:image/') && configToSave.bottomRightPromo.imageUrl.length > inlineLimit) {
        await saveProductImageToDB('site_bottomPromo', configToSave.bottomRightPromo.imageUrl);
        configToSave.bottomRightPromo.imageUrl = 'idb://site_bottomPromo';
      }

      if (!cancelled) {
        const savedOk = safeSetLocalStorage('sh_miracle_site_config_v1', JSON.stringify(configToSave));
        if (!savedOk) {
          if (siteConfig.heroBgImageUrl?.startsWith('data:image/')) {
            await saveProductImageToDB('site_heroBg', siteConfig.heroBgImageUrl);
            configToSave.heroBgImageUrl = 'idb://site_heroBg';
          }
          if (siteConfig.logoImageUrl?.startsWith('data:image/') && !siteConfig.logoImageUrl.startsWith('data:image/svg+xml')) {
            await saveProductImageToDB('site_logoImg', siteConfig.logoImageUrl);
            configToSave.logoImageUrl = 'idb://site_logoImg';
          }
          if (siteConfig.topRightPromo.imageUrl?.startsWith('data:image/')) {
            await saveProductImageToDB('site_topPromo', siteConfig.topRightPromo.imageUrl);
            configToSave.topRightPromo.imageUrl = 'idb://site_topPromo';
          }
          if (siteConfig.bottomRightPromo.imageUrl?.startsWith('data:image/')) {
            await saveProductImageToDB('site_bottomPromo', siteConfig.bottomRightPromo.imageUrl);
            configToSave.bottomRightPromo.imageUrl = 'idb://site_bottomPromo';
          }
          safeSetLocalStorage('sh_miracle_site_config_v1', JSON.stringify(configToSave));
        }
      }
    }
    persistSiteConfigSafely();
    return () => {
      cancelled = true;
    };
  }, [siteConfig]);

  // Sync browser tab favicon dynamically with active store logo
  useEffect(() => {
    try {
      const rawLogo = siteConfig.logoImageUrl?.trim();
      const faviconHref =
        rawLogo && !rawLogo.startsWith('idb://') && !rawLogo.startsWith('blob:')
          ? rawLogo
          : LOCKED_BRAND_LOGO_IMAGE;
      let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
      if (!link) {
        link = document.createElement('link');
        link.rel = 'icon';
        document.head.appendChild(link);
      }
      link.href = faviconHref;
    } catch (err) {
      console.warn('Could not update favicon:', err);
    }
  }, [siteConfig.logoImageUrl]);

  // Brand Story Voiceover & Videos State (Part 1, Part 2, Part 3)
  const [voiceoverScripts, setVoiceoverScripts] = useState<VoiceoverScript[]>(() => {
    const saved = safeGetLocalStorage('sh_miracle_voiceover_scripts');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.warn('Could not parse sh_miracle_voiceover_scripts:', e);
      }
    }
    return MIRACLE_VOICEOVER_SCRIPT;
  });

  // Hydrate media & server state without blocking critical FCP/LCP on Slow 4G
  useEffect(() => {
    let isMounted = true;

    const applyServerState = (serverState: any, storedImages: Record<string, string>) => {
      if (!isMounted || !serverState || typeof serverState !== 'object') return;
      const resolveIdbUrl = (url: string | undefined, dbKeyFallback: string, defaultFallback?: string) => {
        if (url?.startsWith('idb://')) {
          const rawKey = url.slice(6);
          return storedImages[rawKey] || storedImages[dbKeyFallback] || defaultFallback || '';
        }
        return url;
      };

      const serverUpdatedAt = Number(serverState.updatedAt || 0);
      const localUpdatedAt = Number(safeGetLocalStorage('sh_miracle_store_updated_at') || '0');
      if (!localUpdatedAt || serverUpdatedAt > localUpdatedAt) {
        if (Array.isArray(serverState.soapsList) && serverState.soapsList.length > 0) {
          const hydratedSoaps = sanitizeSoapList(serverState.soapsList).map((s) =>
            s.imageUrl?.startsWith('idb://')
              ? {
                  ...s,
                  imageUrl: resolveIdbUrl(
                    s.imageUrl,
                    `soap_${s.id}`,
                    getLockedProductImageUrl(s.slug) || getLockedProductImageUrl(s.id)
                  ),
                }
              : s
          );
          setSoapsList(hydratedSoaps);
        }
        if (Array.isArray(serverState.miracleList) && serverState.miracleList.length > 0) {
          const hydratedMiracles = sanitizeMiracleList(serverState.miracleList).map((m) =>
            m.imageUrl?.startsWith('idb://')
              ? {
                  ...m,
                  imageUrl: resolveIdbUrl(m.imageUrl, `miracle_${m.id}`, getLockedProductImageUrl(m.id)),
                }
              : m
          );
          setMiracleList(hydratedMiracles);
        }
        if (serverState.siteConfig && typeof serverState.siteConfig === 'object') {
          const cleanSite = sanitizeSiteConfig(serverState.siteConfig);
          setSiteConfig({
            ...cleanSite,
            logoImageUrl: cleanSite.logoImageUrl?.startsWith('idb://')
              ? storedImages['site_logoImg'] || LOCKED_BRAND_LOGO_IMAGE
              : cleanSite.logoImageUrl,
            heroBgImageUrl: cleanSite.heroBgImageUrl?.startsWith('idb://')
              ? storedImages['site_heroBg'] || LOCKED_SITE_IMAGES.heroBgImageUrl
              : cleanSite.heroBgImageUrl,
            topRightPromo: {
              ...cleanSite.topRightPromo,
              imageUrl: cleanSite.topRightPromo.imageUrl?.startsWith('idb://')
                ? storedImages['site_topPromo'] || LOCKED_SITE_IMAGES.topRightPromoImageUrl
                : cleanSite.topRightPromo.imageUrl,
            },
            bottomRightPromo: {
              ...cleanSite.bottomRightPromo,
              imageUrl: cleanSite.bottomRightPromo.imageUrl?.startsWith('idb://')
                ? storedImages['site_bottomPromo'] || LOCKED_SITE_IMAGES.bottomRightPromoImageUrl
                : cleanSite.bottomRightPromo.imageUrl,
            },
          });
        }
        if (Array.isArray(serverState.customCategories) && serverState.customCategories.length > 0) {
          setCustomCategories(serverState.customCategories);
        }
        if (typeof serverState.shopNumber === 'string' && serverState.shopNumber.trim()) {
          setShopNumber(serverState.shopNumber.trim());
        }
        if (typeof serverState.shopEmail === 'string' && serverState.shopEmail.trim()) {
          setShopEmail(serverState.shopEmail.trim());
        }
        if (serverState.productRatings && typeof serverState.productRatings === 'object') {
          setProductRatings(serverState.productRatings);
        }
        if (serverUpdatedAt > 0) {
          safeSetLocalStorage('sh_miracle_store_updated_at', String(serverUpdatedAt));
        }
      }
    };

    async function hydrateFastLocalAndServerState() {
      const needsLocalIdbImages =
        latestStoreRef.current.soapsList.some((s) => s.imageUrl?.startsWith('idb://')) ||
        latestStoreRef.current.miracleList.some((m) => m.imageUrl?.startsWith('idb://')) ||
        latestStoreRef.current.siteConfig.heroBgImageUrl?.startsWith('idb://') ||
        latestStoreRef.current.siteConfig.logoImageUrl?.startsWith('idb://') ||
        latestStoreRef.current.siteConfig.topRightPromo.imageUrl?.startsWith('idb://') ||
        latestStoreRef.current.siteConfig.bottomRightPromo.imageUrl?.startsWith('idb://');

      let storedImages: Record<string, string> = {};
      if (needsLocalIdbImages) {
        const { loadAllProductImagesFromDB } = await loadImageStorage();
        storedImages = await loadAllProductImagesFromDB();
        if (!isMounted) return;

        const resolveIdbUrl = (url: string | undefined, dbKeyFallback: string, defaultFallback?: string) => {
          if (url?.startsWith('idb://')) {
            const rawKey = url.slice(6);
            return storedImages[rawKey] || storedImages[dbKeyFallback] || defaultFallback || '';
          }
          return url;
        };

        setSoapsList((prev) =>
          prev.map((s) =>
            s.imageUrl?.startsWith('idb://')
              ? {
                  ...s,
                  imageUrl: resolveIdbUrl(
                    s.imageUrl,
                    `soap_${s.id}`,
                    getLockedProductImageUrl(s.slug) || getLockedProductImageUrl(s.id)
                  ),
                }
              : s
          )
        );

        setMiracleList((prev) =>
          prev.map((m) =>
            m.imageUrl?.startsWith('idb://')
              ? {
                  ...m,
                  imageUrl: resolveIdbUrl(m.imageUrl, `miracle_${m.id}`, getLockedProductImageUrl(m.id)),
                }
              : m
          )
        );

        setSiteConfig((prev) => ({
          ...prev,
          heroBgImageUrl: prev.heroBgImageUrl?.startsWith('idb://')
            ? storedImages['site_heroBg'] || LOCKED_SITE_IMAGES.heroBgImageUrl
            : prev.heroBgImageUrl || LOCKED_SITE_IMAGES.heroBgImageUrl,
          logoImageUrl: prev.logoImageUrl?.startsWith('idb://')
            ? storedImages['site_logoImg'] || LOCKED_BRAND_LOGO_IMAGE
            : prev.logoImageUrl || LOCKED_BRAND_LOGO_IMAGE,
          topRightPromo: {
            ...prev.topRightPromo,
            imageUrl: prev.topRightPromo.imageUrl?.startsWith('idb://')
              ? storedImages['site_topPromo'] || LOCKED_SITE_IMAGES.topRightPromoImageUrl
              : prev.topRightPromo.imageUrl || LOCKED_SITE_IMAGES.topRightPromoImageUrl,
          },
          bottomRightPromo: {
            ...prev.bottomRightPromo,
            imageUrl: prev.bottomRightPromo.imageUrl?.startsWith('idb://')
              ? storedImages['site_bottomPromo'] || LOCKED_SITE_IMAGES.bottomRightPromoImageUrl
              : prev.bottomRightPromo.imageUrl || LOCKED_SITE_IMAGES.bottomRightPromoImageUrl,
          },
        }));
      }

      // Fast server store config fetch (does not load Firebase SDK)
      try {
        let serverState: any = null;
        const apiRes = await fetch(getApiUrl('/api/store-state'), { cache: 'no-store' });
        const apiIsJson = (apiRes.headers.get('content-type') || '').toLowerCase().includes('application/json');
        if (apiRes.ok && apiIsJson) {
          const data = await apiRes.json();
          if (data?.exists && data?.state) {
            serverState = data.state;
          }
        } else {
          const staticRes = await fetch('/store-config.json', { cache: 'no-store' });
          const staticIsJson = (staticRes.headers.get('content-type') || '').toLowerCase().includes('application/json');
          if (staticRes.ok && staticIsJson) {
            serverState = await staticRes.json();
          }
        }
        if (serverState) {
          applyServerState(serverState, storedImages);
        }
      } catch {
        // Offline or static-only mode; local state remains active
      }
    }

    hydrateFastLocalAndServerState();

    // Defer IndexedDB video lookup cleanly until after LCP/idle
    const win = window as any;
    const idleHandle =
      typeof win.requestIdleCallback === 'function'
        ? win.requestIdleCallback(
            async () => {
              if (!isMounted) return;
              try {
                const { loadVideoBlobUrlFromDB } = await loadVideoStorage();
                const blobUrls = await Promise.all(
                  [1, 2, 3].map(async (part) => [part, await loadVideoBlobUrlFromDB(part)] as const)
                );
                if (!isMounted) return;
                const videoMap = Object.fromEntries(blobUrls);
                if (Object.values(videoMap).some(Boolean)) {
                  setVoiceoverScripts((prev) =>
                    prev.map((s) => {
                      const dbUrl = videoMap[s.part];
                      return dbUrl ? { ...s, videoUrl: dbUrl } : s;
                    })
                  );
                }
              } catch {
                // ignore IndexedDB video fallback errors
              }
            },
            { timeout: 2500 }
          )
        : window.setTimeout(async () => {
            if (!isMounted) return;
            try {
              const { loadVideoBlobUrlFromDB } = await loadVideoStorage();
              const blobUrls = await Promise.all(
                [1, 2, 3].map(async (part) => [part, await loadVideoBlobUrlFromDB(part)] as const)
              );
              if (!isMounted) return;
              const videoMap = Object.fromEntries(blobUrls);
              if (Object.values(videoMap).some(Boolean)) {
                setVoiceoverScripts((prev) =>
                  prev.map((s) => {
                    const dbUrl = videoMap[s.part];
                    return dbUrl ? { ...s, videoUrl: dbUrl } : s;
                  })
                );
              }
            } catch {
              // ignore
            }
          }, 1500);

    return () => {
      isMounted = false;
      if (typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      } else {
        window.clearTimeout(idleHandle);
      }
    };
  }, []);

  // Load Noto Nastaliq Urdu font dynamically when Urdu mode is chosen (avoids competing with LCP on initial English paint)
  useEffect(() => {
    if (langMode === 'ur' || langMode === 'bi') {
      if (!document.getElementById('noto-urdu-font-link')) {
        const link = document.createElement('link');
        link.id = 'noto-urdu-font-link';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;600;700&display=swap';
        document.head.appendChild(link);
      }
    }
  }, [langMode]);

  // Persist soaps & miracle products cleanly (keeping compact Data URLs inline and offloading larger ones to IndexedDB)
  useEffect(() => {
    let cancelled = false;
    const hasInlineImg = soapsList.some((s) => s.imageUrl?.startsWith('data:image/'));
    if (!hasInlineImg) {
      safeSetLocalStorage('sufi_soaps_custom', JSON.stringify(soapsList));
      return;
    }
    async function persistSoapsSafely() {
      const { saveProductImageToDB } = await loadImageStorage();
      const compactSoaps = await Promise.all(
        soapsList.map(async (s) => {
          const dbKey = `soap_${s.id}`;
          if (s.imageUrl?.startsWith('data:image/')) {
            await saveProductImageToDB(dbKey, s.imageUrl);
            if (s.imageUrl.length > 65000) {
              return { ...s, imageUrl: `idb://${dbKey}` };
            }
          }
          return s;
        })
      );
      if (!cancelled) {
        const savedOk = safeSetLocalStorage('sufi_soaps_custom', JSON.stringify(compactSoaps));
        if (!savedOk) {
          const idbFallback = compactSoaps.map((s) =>
            s.imageUrl?.startsWith('data:image/') ? { ...s, imageUrl: `idb://soap_${s.id}` } : s
          );
          safeSetLocalStorage('sufi_soaps_custom', JSON.stringify(idbFallback));
        }
      }
    }
    persistSoapsSafely();
    return () => {
      cancelled = true;
    };
  }, [soapsList]);

  useEffect(() => {
    let cancelled = false;
    const hasInlineImg = miracleList.some((m) => m.imageUrl?.startsWith('data:image/'));
    if (!hasInlineImg) {
      safeSetLocalStorage('sh_miracle_custom', JSON.stringify(miracleList));
      return;
    }
    async function persistMiraclesSafely() {
      const { saveProductImageToDB } = await loadImageStorage();
      const compactMiracles = await Promise.all(
        miracleList.map(async (m) => {
          const dbKey = `miracle_${m.id}`;
          if (m.imageUrl?.startsWith('data:image/')) {
            await saveProductImageToDB(dbKey, m.imageUrl);
            if (m.imageUrl.length > 65000) {
              return { ...m, imageUrl: `idb://${dbKey}` };
            }
          }
          return m;
        })
      );
      if (!cancelled) {
        const savedOk = safeSetLocalStorage('sh_miracle_custom', JSON.stringify(compactMiracles));
        if (!savedOk) {
          const idbFallback = compactMiracles.map((m) =>
            m.imageUrl?.startsWith('data:image/') ? { ...m, imageUrl: `idb://miracle_${m.id}` } : m
          );
          safeSetLocalStorage('sh_miracle_custom', JSON.stringify(idbFallback));
        }
      }
    }
    persistMiraclesSafely();
    return () => {
      cancelled = true;
    };
  }, [miracleList]);

  useEffect(() => {
    // Persist non-blob URLs and script text to localStorage (blob videos are persisted in IndexedDB)
    const serializable = voiceoverScripts.map((s) => ({
      ...s,
      videoUrl: s.videoUrl && s.videoUrl.startsWith('blob:') ? undefined : s.videoUrl,
    }));
    safeSetLocalStorage('sh_miracle_voiceover_scripts', JSON.stringify(serializable));
  }, [voiceoverScripts]);

  // Shop WhatsApp Number State (Default set to 03301285975)
  const [shopNumber, setShopNumber] = useState<string>(() => {
    const saved = safeGetLocalStorage('sufi_shop_whatsapp');
    if (!saved || saved === '03237894220' || saved === '923000000000') {
      return '03301285975';
    }
    return saved;
  });

  useEffect(() => {
    safeSetLocalStorage('sufi_shop_whatsapp', shopNumber);
  }, [shopNumber]);

  // Shop Email State (Default set to sufinatural1@gmail.com)
  const [shopEmail, setShopEmail] = useState<string>(() => {
    const saved = safeGetLocalStorage('sufi_shop_email');
    if (!saved || saved === 'info@sufinaturalsoaps.com' || saved === 'swfyswfyyqwb@gmail.com') {
      return 'sufinatural1@gmail.com';
    }
    return saved;
  });

  useEffect(() => {
    safeSetLocalStorage('sufi_shop_email', shopEmail);
  }, [shopEmail]);

  // Firebase Auth (Google Customers) & Strict Email/Password-Only Admin Session State (in memory only)
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [adminSession, setAdminSession] = useState<{ token: string; user: AdminSessionUser } | null>(null);
  const adminSessionRef = useRef<{ token: string; user: AdminSessionUser } | null>(null);
  adminSessionRef.current = adminSession;
  const [firebasePasswordAdminVerified, setFirebasePasswordAdminVerified] = useState(false);
  const [isAdminLoginOpen, setIsAdminLoginOpen] = useState(false);
  const [firestoreOrders, setFirestoreOrders] = useState<CustomerOrder[]>([]);
  const [serverOrders, setServerOrders] = useState<CustomerOrder[]>([]);
  const [localGuestOrders, setLocalGuestOrders] = useState<CustomerOrder[]>(() => loadLocalGuestOrders());

  // Modals & Drawers
  const [selectedSoap, setSelectedSoap] = useState<SoapVariant | null>(null);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [hasOpenedAiAgent, setHasOpenedAiAgent] = useState(false);
  const [sharingSoap, setSharingSoap] = useState<SoapVariant | null>(null);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  const adminOrders = useMemo(() => {
    const map = new Map<string, CustomerOrder>();
    for (const o of localGuestOrders) {
      map.set(o.id || o.orderNumber, o);
    }
    for (const o of serverOrders) {
      map.set(o.id || o.orderNumber, o);
    }
    for (const o of firestoreOrders) {
      map.set(o.id || o.orderNumber, o);
    }
    return Array.from(map.values()).sort(
      (a, b) =>
        (b.createdAt?.toMillis?.() || b.createdAtMs || 0) -
        (a.createdAt?.toMillis?.() || a.createdAtMs || 0)
    );
  }, [serverOrders, firestoreOrders, localGuestOrders]);

  const handleOpenShare = (soap: SoapVariant) => {
    setSharingSoap(soap);
    setIsShareModalOpen(true);
  };

  // Strict Admin Lock Check: Google login cannot unlock Admin Panel — Email & Password session required
  const handleRequestOpenAdmin = () => {
    if (adminSessionRef.current?.token) {
      setIsAdminOpen(true);
    } else {
      setIsAdminLoginOpen(true);
    }
  };

  // Defer Firebase Auth & Firestore store sync until after initial paint / LCP (or triggered immediately on user action)
  const [firebaseReady, setFirebaseReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const triggerFirebaseLoad = () => {
      if (cancelled) return;
      Promise.all([loadFirebaseClient(), loadFirebaseAuthPkg(), loadFirebaseStore()])
        .then(() => {
          if (!cancelled) setFirebaseReady(true);
        })
        .catch(() => {});
    };

    const isAdminRequested = (() => {
      try {
        const sp = new URLSearchParams(window.location.search);
        return sp.get('admin') === '1' || sp.get('admin') === 'true' || window.location.hash === '#admin';
      } catch {
        return false;
      }
    })();

    if (isAdminRequested || isCartOpen || isAdminLoginOpen) {
      triggerFirebaseLoad();
      return () => {
        cancelled = true;
      };
    }

    const win = window as any;
    const handle =
      typeof win.requestIdleCallback === 'function'
        ? win.requestIdleCallback(triggerFirebaseLoad, { timeout: 2200 })
        : window.setTimeout(triggerFirebaseLoad, 1600);

    return () => {
      cancelled = true;
      if (typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(handle);
      } else {
        window.clearTimeout(handle);
      }
    };
  }, [isCartOpen, isAdminLoginOpen]);

  // Attach Firebase connection validation, Auth observer, and live Store listener once deferred SDK is ready
  useEffect(() => {
    if (!firebaseReady) return;
    let active = true;
    let unsubAuth: (() => void) | undefined;
    let unsubStore: (() => void) | undefined;

    (async () => {
      const [fbClient, fbAuthPkg, fbStore] = await Promise.all([
        loadFirebaseClient(),
        loadFirebaseAuthPkg(),
        loadFirebaseStore(),
      ]);
      if (!active) return;

      fbClient.testConnection().catch(() => {});

      unsubAuth = fbAuthPkg.onAuthStateChanged(fbClient.auth, async (user) => {
        if (!active) return;
        setFirebaseUser(user);
        if (user && user.emailVerified) {
          fbStore.syncUserProfileToFirestore(user).catch(() => {});
          const isPasswordProvider =
            user.providerData?.some((p) => p.providerId === 'password') ?? false;
          if (isPasswordProvider) {
            const ok = await fbClient.verifyAdminAccess(user);
            if (active) setFirebasePasswordAdminVerified(ok);
          } else {
            setFirebasePasswordAdminVerified(false);
          }
        } else {
          setFirebasePasswordAdminVerified(false);
          setFirestoreOrders([]);
        }
      });

      const applyFbState = (fbState: any) => {
        const fbUpdatedAt = Number(fbState?.updatedAt || 0);
        const localUpdatedAt = Number(safeGetLocalStorage('sh_miracle_store_updated_at') || '0');
        if (!fbState || (localUpdatedAt && fbUpdatedAt <= localUpdatedAt)) return;
        if (Array.isArray(fbState.soapsList) && fbState.soapsList.length > 0) {
          setSoapsList(sanitizeSoapList(fbState.soapsList));
        }
        if (Array.isArray(fbState.miracleList) && fbState.miracleList.length > 0) {
          setMiracleList(sanitizeMiracleList(fbState.miracleList));
        }
        if (fbState.siteConfig && typeof fbState.siteConfig === 'object') {
          setSiteConfig(sanitizeSiteConfig(fbState.siteConfig));
        }
        if (Array.isArray(fbState.customCategories) && fbState.customCategories.length > 0) {
          setCustomCategories(fbState.customCategories);
        }
        if (typeof fbState.shopNumber === 'string' && fbState.shopNumber.trim()) {
          setShopNumber(fbState.shopNumber.trim());
        }
        if (typeof fbState.shopEmail === 'string' && fbState.shopEmail.trim()) {
          setShopEmail(fbState.shopEmail.trim());
        }
        if (fbUpdatedAt > 0) {
          safeSetLocalStorage('sh_miracle_store_updated_at', String(fbUpdatedAt));
        }
      };

      fbStore.fetchStoreStateFromFirestore().then((st) => {
        if (active && st) applyFbState(st);
      }).catch(() => {});

      unsubStore = fbStore.subscribeToStoreState((st) => {
        if (active) applyFbState(st);
      });
    })();

    return () => {
      active = false;
      unsubAuth?.();
      unsubStore?.();
    };
  }, [firebaseReady]);

  // Fetch authenticated server orders for Owner/Manager/Viewer session
  useEffect(() => {
    const token = adminSession?.token;
    if (!token) {
      setServerOrders([]);
      return;
    }
    setLocalGuestOrders(loadLocalGuestOrders());
    if (token === 'firebase-static') {
      return;
    }
    let cancelled = false;
    let intervalId: number | undefined;

    loadAdminAuthApi().then(({ fetchServerOrders }) => {
      if (cancelled) return;
      const loadOrders = () => {
        fetchServerOrders(token)
          .then((list) => {
            if (!cancelled) setServerOrders(list);
          })
          .catch(() => {});
      };
      loadOrders();
      if (isAdminOpen) {
        intervalId = window.setInterval(loadOrders, 10000);
      }
    });

    return () => {
      cancelled = true;
      if (intervalId) window.clearInterval(intervalId);
    };
  }, [adminSession?.token, isAdminOpen]);

  // Subscribe to live Firestore orders ONLY when password-authenticated Firebase Admin is verified
  useEffect(() => {
    if (!firebaseReady || !firebasePasswordAdminVerified || !adminSession?.token) {
      setFirestoreOrders([]);
      return;
    }
    let unsub: (() => void) | undefined;
    let active = true;
    loadFirebaseStore().then(({ subscribeToAllOrders }) => {
      if (!active) return;
      unsub = subscribeToAllOrders(
        (ordersList) => {
          setFirestoreOrders(ordersList);
        },
        (err) => {
          console.warn('Admin orders listener warning:', err.message);
        }
      );
    });
    return () => {
      active = false;
      unsub?.();
    };
  }, [firebaseReady, firebasePasswordAdminVerified, adminSession?.token]);

  // Protected admin keyboard shortcut / URL param (strictly triggers email/password lock modal)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (((e.ctrlKey || e.metaKey || e.altKey) && (e.key === 'a' || e.key === 'A') && e.shiftKey) || (e.altKey && (e.key === 'a' || e.key === 'A'))) {
        e.preventDefault();
        if (adminSessionRef.current?.token) {
          setIsAdminOpen((prev) => !prev);
        } else {
          setIsAdminLoginOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    try {
      const searchParams = new URLSearchParams(window.location.search);
      if (searchParams.get('admin') === '1' || searchParams.get('admin') === 'true' || window.location.hash === '#admin') {
        handleRequestOpenAdmin();
      }
    } catch (err) {
      console.warn('URL searchParams check failed:', err);
    }

    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Cart State (Persistent in localStorage)
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const saved = safeGetLocalStorage('sh_miracle_cart_v1');
    if (!saved) return [];
    try {
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((it) => it && it.soap && Number(it.quantity) > 0)
        .map((it) => ({
          soap: sanitizeSoapList([it.soap])[0],
          quantity: Math.min(99, Math.max(1, Math.round(Number(it.quantity) || 1))),
        }));
    } catch {
      return [];
    }
  });

  const [cartToast, setCartToast] = useState<{ name: string; qty: number } | null>(null);
  const cartToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    safeSetLocalStorage('sh_miracle_cart_v1', JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    return () => {
      if (cartToastTimerRef.current) window.clearTimeout(cartToastTimerRef.current);
    };
  }, []);

  // Compare State
  const [comparedSoapIds, setComparedSoapIds] = useState<number[]>([]);

  // Shared Product URL Image Lock (from ?img= in WhatsApp/shared links)
  const [sharedImgOverride, setSharedImgOverride] = useState<{ key: string; url: string } | null>(null);

  // Track latest store state & debounced admin persistence with flush support
  const [adminSyncStatus, setAdminSyncStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const syncDebounceTimerRef = useRef<number | null>(null);
  const syncSavedClearTimerRef = useRef<number | null>(null);
  const pendingStorePatchRef = useRef<Partial<typeof latestStoreRef.current> | null>(null);

  const latestStoreRef = useRef({
    soapsList,
    miracleList,
    siteConfig,
    customCategories,
    shopNumber,
    shopEmail,
    productRatings,
  });
  latestStoreRef.current = {
    soapsList,
    miracleList,
    siteConfig,
    customCategories,
    shopNumber,
    shopEmail,
    productRatings,
  };

  useEffect(() => {
    return () => {
      if (syncDebounceTimerRef.current) window.clearTimeout(syncDebounceTimerRef.current);
      if (syncSavedClearTimerRef.current) window.clearTimeout(syncSavedClearTimerRef.current);
    };
  }, []);

  const executeStoreSync = (
    patch: Partial<typeof latestStoreRef.current>,
    options?: { explicitReset?: boolean }
  ) => {
    const activeToken = adminSessionRef.current?.token;
    const activeRole = adminSessionRef.current?.user.role;
    if (!activeToken || activeRole === 'viewer') return;

    setAdminSyncStatus('saving');
    if (syncSavedClearTimerRef.current) {
      window.clearTimeout(syncSavedClearTimerRef.current);
      syncSavedClearTimerRef.current = null;
    }

    const updatedAt = Date.now();
    safeSetLocalStorage('sh_miracle_store_updated_at', String(updatedAt));
    const payload = {
      ...latestStoreRef.current,
      ...patch,
      updatedAt,
      ...(options?.explicitReset ? { _explicitReset: true } : {}),
    };
    latestStoreRef.current = {
      soapsList: payload.soapsList,
      miracleList: payload.miracleList,
      siteConfig: payload.siteConfig,
      customCategories: payload.customCategories,
      shopNumber: payload.shopNumber,
      shopEmail: payload.shopEmail,
      productRatings: payload.productRatings,
    };

    const promises: Promise<any>[] = [];

    if (activeToken !== 'firebase-static') {
      promises.push(
        fetch(getApiUrl('/api/store-state'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${activeToken}`,
          },
          body: JSON.stringify(payload),
        }).catch(() => {
          // Offline fallback: localStorage + IndexedDB already saved locally
        })
      );
    }

    promises.push(
      (async () => {
        try {
          const [{ auth }, { saveStoreStateToFirestore }] = await Promise.all([
            loadFirebaseClient(),
            loadFirebaseStore(),
          ]);
          const currentFbUser = auth.currentUser;
          const isPasswordFbUser =
            currentFbUser?.providerData?.some((p) => p.providerId === 'password') ?? false;

          const canWriteFirestore =
            firebasePasswordAdminVerified ||
            Boolean(currentFbUser?.emailVerified && isPasswordFbUser);

          if (canWriteFirestore) {
            await saveStoreStateToFirestore(
              {
                soapsList: payload.soapsList,
                miracleList: payload.miracleList,
                customCategories: payload.customCategories,
                siteConfig: payload.siteConfig,
                shopNumber: payload.shopNumber,
                shopEmail: payload.shopEmail,
                updatedAt,
              },
              activeToken
            );
          }
        } catch {
          // Offline or non-authorized Firestore write ignored cleanly
        }
      })()
    );

    Promise.allSettled(promises).finally(() => {
      setAdminSyncStatus('saved');
      syncSavedClearTimerRef.current = window.setTimeout(() => {
        setAdminSyncStatus('idle');
      }, 2500);
    });
  };

  const scheduleStoreSync = (patch: Partial<typeof latestStoreRef.current>) => {
    const activeToken = adminSessionRef.current?.token;
    const activeRole = adminSessionRef.current?.user.role;
    if (!activeToken || activeRole === 'viewer') return;

    latestStoreRef.current = {
      ...latestStoreRef.current,
      ...patch,
    };
    pendingStorePatchRef.current = {
      ...(pendingStorePatchRef.current || {}),
      ...patch,
    };
    setAdminSyncStatus('saving');
    if (syncDebounceTimerRef.current) {
      window.clearTimeout(syncDebounceTimerRef.current);
    }
    syncDebounceTimerRef.current = window.setTimeout(() => {
      syncDebounceTimerRef.current = null;
      const pending = pendingStorePatchRef.current;
      pendingStorePatchRef.current = null;
      if (pending) {
        executeStoreSync(pending);
      }
    }, 650);
  };

  const flushPendingStoreSync = () => {
    if (syncDebounceTimerRef.current) {
      window.clearTimeout(syncDebounceTimerRef.current);
      syncDebounceTimerRef.current = null;
    }
    const pending = pendingStorePatchRef.current;
    pendingStorePatchRef.current = null;
    if (pending) {
      executeStoreSync(pending);
    }
  };

  const syncStoreStateImmediate = (
    patch: Partial<typeof latestStoreRef.current>,
    options?: { explicitReset?: boolean }
  ) => {
    if (syncDebounceTimerRef.current) {
      window.clearTimeout(syncDebounceTimerRef.current);
      syncDebounceTimerRef.current = null;
    }
    const mergedPatch = {
      ...(pendingStorePatchRef.current || {}),
      ...patch,
    };
    pendingStorePatchRef.current = null;
    executeStoreSync(mergedPatch, options);
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const token = adminSessionRef.current?.token;
    const role = adminSessionRef.current?.user.role;
    if (!token || role === 'viewer') return;

    if (updateLocalGuestOrderStatus(orderId, status)) {
      setLocalGuestOrders(loadLocalGuestOrders());
    }

    if (token !== 'firebase-static') {
      try {
        const { updateServerOrderStatus } = await loadAdminAuthApi();
        await updateServerOrderStatus(token, orderId, status);
        setServerOrders((prev) =>
          prev.map((o) =>
            o.id === orderId || o.orderNumber === orderId
              ? { ...o, status, updatedAtMs: Date.now() }
              : o
          )
        );
      } catch {
        // Fall through to Firestore update if available
      }
    }

    if (firebasePasswordAdminVerified) {
      const { updateOrderStatusInFirestore } = await loadFirebaseStore();
      await updateOrderStatusInFirestore(orderId, status).catch(() => {});
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    const token = adminSessionRef.current?.token;
    const role = adminSessionRef.current?.user.role;
    if (!token || role === 'viewer') return;

    if (deleteLocalGuestOrder(orderId)) {
      setLocalGuestOrders(loadLocalGuestOrders());
    }

    if (token !== 'firebase-static') {
      try {
        const { deleteServerOrder } = await loadAdminAuthApi();
        await deleteServerOrder(token, orderId);
        setServerOrders((prev) =>
          prev.filter((o) => o.id !== orderId && o.orderNumber !== orderId)
        );
      } catch {
        // Fall through to Firestore delete if available
      }
    }

    if (firebasePasswordAdminVerified) {
      const { deleteOrderInFirestore } = await loadFirebaseStore();
      await deleteOrderInFirestore(orderId).catch(() => {});
    }
  };

  // Product & Site Admin Actions (debounced for typing/tweaks, flushed cleanly on save/exit)
  const handleUpdateSoap = (updatedSoap: SoapVariant) => {
    const nextSoaps = latestStoreRef.current.soapsList.map((s) =>
      s.id === updatedSoap.id ? updatedSoap : s
    );
    setSoapsList(nextSoaps);
    scheduleStoreSync({ soapsList: nextSoaps });
  };

  const handleUpdateMiracleProduct = (updatedMiracle: MiracleProduct) => {
    const nextMiracles = latestStoreRef.current.miracleList.map((m) =>
      m.id === updatedMiracle.id ? updatedMiracle : m
    );
    setMiracleList(nextMiracles);
    scheduleStoreSync({ miracleList: nextMiracles });
  };

  const handleUpdateSiteConfig = (nextConfig: SiteConfig) => {
    setSiteConfig(nextConfig);
    scheduleStoreSync({ siteConfig: nextConfig });
  };

  const handleUpdateShopNumber = (num: string) => {
    setShopNumber(num);
    scheduleStoreSync({ shopNumber: num });
  };

  const handleUpdateShopEmail = (email: string) => {
    setShopEmail(email);
    scheduleStoreSync({ shopEmail: email });
  };

  // Voiceover & Video Handlers (Part 1, Part 2, Part 3)
  const handleUpdateVoiceoverScript = (updatedScript: VoiceoverScript) => {
    setVoiceoverScripts((prev) =>
      prev.map((s) => (s.part === updatedScript.part ? updatedScript : s))
    );
  };

  const handleUploadPartVideoFile = async (partNumber: number, file: File) => {
    const { saveVideoBlobToDB } = await loadVideoStorage();
    const blobUrl = await saveVideoBlobToDB(partNumber, file);
    setVoiceoverScripts((prev) =>
      prev.map((s) => (s.part === partNumber ? { ...s, videoUrl: blobUrl } : s))
    );
  };

  const handleRemovePartVideo = async (partNumber: number) => {
    const { deleteVideoFromDB } = await loadVideoStorage();
    await deleteVideoFromDB(partNumber);
    setVoiceoverScripts((prev) =>
      prev.map((s) => (s.part === partNumber ? { ...s, videoUrl: undefined } : s))
    );
  };

  const handleResetDefaults = () => {
    safeRemoveLocalStorage('sufi_soaps_custom');
    safeRemoveLocalStorage('sh_miracle_custom');
    safeRemoveLocalStorage('sh_miracle_voiceover_scripts');
    safeRemoveLocalStorage('sufi_custom_categories');
    safeRemoveLocalStorage('sh_miracle_site_config_v1');
    safeRemoveLocalStorage('sh_miracle_product_ratings_v1');
    safeRemoveLocalStorage('sh_miracle_store_updated_at');
    loadVideoStorage().then(({ clearAllVideosFromDB }) => clearAllVideosFromDB()).catch(() => {});
    loadImageStorage().then(({ clearAllProductImagesFromDB }) => clearAllProductImagesFromDB()).catch(() => {});
    setSoapsList(SOAP_VARIANTS);
    setMiracleList(SH_MIRACLE_PRODUCTS);
    setVoiceoverScripts(MIRACLE_VOICEOVER_SCRIPT);
    setCustomCategories(ADMIN_CATEGORY_OPTIONS);
    setSiteConfig(DEFAULT_SITE_CONFIG);
    setProductRatings({});
    syncStoreStateImmediate(
      {
        soapsList: SOAP_VARIANTS,
        miracleList: SH_MIRACLE_PRODUCTS,
        siteConfig: DEFAULT_SITE_CONFIG,
        customCategories: ADMIN_CATEGORY_OPTIONS,
        productRatings: {},
      },
      { explicitReset: true }
    );
  };

  const handleAddCategory = (newCat: StoreCategoryItem) => {
    if (latestStoreRef.current.customCategories.some((c) => c.id === newCat.id)) return;
    const nextCats = [...latestStoreRef.current.customCategories, newCat];
    setCustomCategories(nextCats);
    syncStoreStateImmediate({ customCategories: nextCats });
  };

  const handleDeleteCategory = (catId: string) => {
    const nextCats = latestStoreRef.current.customCategories.filter((c) => c.id !== catId);
    setCustomCategories(nextCats);
    syncStoreStateImmediate({ customCategories: nextCats });
  };

  const handleAddNewProduct = (newProd: SoapVariant) => {
    const nextSoaps = [newProd, ...latestStoreRef.current.soapsList];
    setSoapsList(nextSoaps);
    syncStoreStateImmediate({ soapsList: nextSoaps });
  };

  const handleDeleteSoap = (soapId: number) => {
    loadImageStorage().then(({ deleteProductImageFromDB }) => deleteProductImageFromDB(`soap_${soapId}`)).catch(() => {});
    const nextSoaps = latestStoreRef.current.soapsList.filter((s) => s.id !== soapId);
    setSoapsList(nextSoaps);
    syncStoreStateImmediate({ soapsList: nextSoaps });
  };

  const handleDeleteMiracleProduct = (id: string) => {
    loadImageStorage().then(({ deleteProductImageFromDB }) => deleteProductImageFromDB(`miracle_${id}`)).catch(() => {});
    const nextMiracles = latestStoreRef.current.miracleList.filter((m) => m.id !== id);
    setMiracleList(nextMiracles);
    syncStoreStateImmediate({ miracleList: nextMiracles });
  };

  // Helper to convert MiracleProduct to SoapVariant interface for unified display
  const convertMiracleToSoap = (m: MiracleProduct): SoapVariant => {
    const numericId = Math.abs(m.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) + 500;
    
    let deptCategory = m.category || 'skincare';
    if (!m.category) {
      if (m.id.includes('shampoo')) deptCategory = 'shampoos';
      else if (m.id.includes('oil')) deptCategory = 'oils';
      else if (m.id.includes('soap')) deptCategory = 'soaps';
      else deptCategory = 'skincare';
    }

    return {
      id: numericId,
      slug: m.id,
      nameUrdu: m.nameUrdu,
      nameEnglish: m.nameEnglish,
      shortBenefitUrdu: m.descriptionUrdu.slice(0, 80) + '...',
      shortBenefitEnglish: m.descriptionEnglish.slice(0, 90) + '...',
      fullBenefitUrdu: m.descriptionUrdu,
      fullBenefitEnglish: m.descriptionEnglish,
      emoji: m.emoji,
      badge: m.badgeEnglish,
      badgeUrdu: m.badgeUrdu,
      skinTypesUrdu: ['تمام اقسام کی جلد اور بال'],
      skinTypesEnglish: ['All Skin & Hair Types'],
      keyIngredientsUrdu: m.keyIngredientsUrdu,
      keyIngredientsEnglish: m.keyIngredientsEnglish,
      category: deptCategory as any,
      accentColor: m.accentColor,
      bgGradient: m.bgGradient,
      pricePkr: m.pricePkr,
      regularPricePkr: m.regularPricePkr,
      salePricePkr: m.salePricePkr,
      inStock: m.inStock !== false,
      weightGrams: 100,
      howToUseUrdu: 'روزانہ معمول کے مطابق استعمال کریں۔',
      howToUseEnglish: 'Apply daily as directed for best organic results.',
      imageUrl: m.imageUrl,
      featuredInPrompt: false,
    };
  };

  // Unified list of all published products for public catalog display (with merged persistent ratings & locked URLs)
  const allDisplayableProducts: SoapVariant[] = useMemo(() => {
    const convertedMiracles = miracleList.map(convertMiracleToSoap);
    return [...soapsList, ...convertedMiracles]
      .filter((prod) => prod.publishedStatus !== 'draft')
      .map((prod) => {
        const ratingKey = prod.slug || String(prod.id);
        const savedRating = productRatings[ratingKey] || productRatings[String(prod.id)];
        const lockedImg = getLockedProductImageUrl(prod.slug) || getLockedProductImageUrl(prod.id);
        const savedReviews = savedRating?.reviews ?? prod.reviews ?? [];
        const combinedStats = getCombinedReviewStats(prod, savedReviews);

        return {
          ...prod,
          imageUrl:
            prod.imageUrl && !prod.imageUrl.startsWith('idb://') && !isBrokenLegacyImageUrl(prod.imageUrl)
              ? prod.imageUrl
              : (lockedImg || prod.imageUrl),
          rating: combinedStats.averageRating,
          reviewCount: combinedStats.totalCount,
          reviews: savedReviews,
        };
      });
  }, [soapsList, miracleList, productRatings]);

  // Always keep selectedSoap synced live with allDisplayableProducts (and preserve exact ?img= from shared links)
  const activeSelectedSoap = useMemo(() => {
    if (!selectedSoap) return null;
    const found =
      allDisplayableProducts.find((p) => p.id === selectedSoap.id || p.slug === selectedSoap.slug) ||
      selectedSoap;
    const itemKey = found.slug || String(found.id);
    if (sharedImgOverride && sharedImgOverride.key === itemKey) {
      return { ...found, imageUrl: sharedImgOverride.url };
    }
    return found;
  }, [selectedSoap, allDisplayableProducts, sharedImgOverride]);

  // Handle adding a 1-5 star customer rating & rich review
  const handleAddProductRating = (
    product: SoapVariant,
    stars: number,
    authorName: string,
    comment: string,
    extra?: { city?: string; skinType?: string; title?: string }
  ) => {
    const clampedStars = Math.min(5, Math.max(1, Math.round(stars)));
    const ratingKey = product.slug || String(product.id);
    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const newReview: ProductReview = {
      id: `rev-${Date.now()}`,
      authorName: authorName.trim() || 'Verified Customer',
      rating: clampedStars,
      comment: comment.trim() || undefined,
      createdAt: today,
      city: extra?.city?.trim() || undefined,
      skinType: extra?.skinType?.trim() || undefined,
      title: extra?.title?.trim() || undefined,
      helpfulCount: 0,
      verified: true,
    };

    const existing =
      latestStoreRef.current.productRatings[ratingKey] ||
      latestStoreRef.current.productRatings[String(product.id)];
    const prevReviews = existing?.reviews || [];
    const nextReviews = [newReview, ...prevReviews];
    const combinedStats = getCombinedReviewStats(product, nextReviews);

    const nextRatings = {
      ...latestStoreRef.current.productRatings,
      [ratingKey]: {
        rating: combinedStats.averageRating,
        reviewCount: combinedStats.totalCount,
        reviews: nextReviews,
      },
    };
    setProductRatings(nextRatings);
    fetch(getApiUrl('/api/store-ratings'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ratingKey,
        nextRatingData: nextRatings[ratingKey],
      }),
    }).catch(() => {});
  };

  // Support direct product URLs on initial load only (prevents query-param navigation trap)
  const initialUrlHydratedRef = useRef(false);

  const clearProductUrlParams = () => {
    try {
      const searchParams = new URLSearchParams(window.location.search);
      if (
        searchParams.has('product') ||
        searchParams.has('slug') ||
        searchParams.has('id') ||
        searchParams.has('img') ||
        searchParams.has('admin')
      ) {
        window.history.replaceState(null, '', window.location.pathname || '/');
      }
    } catch {
      // ignore history errors
    }
  };

  useEffect(() => {
    if (initialUrlHydratedRef.current || allDisplayableProducts.length === 0) return;
    initialUrlHydratedRef.current = true;
    try {
      const searchParams = new URLSearchParams(window.location.search);
      const productParam = searchParams.get('product') || searchParams.get('id');
      const slugParam = searchParams.get('slug');
      const imgParam = searchParams.get('img')?.trim();

      if (productParam || slugParam) {
        const numId = productParam ? parseInt(productParam, 10) : NaN;
        const matched = allDisplayableProducts.find(
          (p) =>
            (!Number.isNaN(numId) && p.id === numId) ||
            (productParam && p.slug === productParam) ||
            (slugParam && p.slug === slugParam)
        );
        if (matched) {
          const isSafeSharedImg =
            imgParam &&
            !isBrokenLegacyImageUrl(imgParam) &&
            (imgParam.startsWith('https://') ||
              imgParam.startsWith('http://') ||
              imgParam.startsWith('/uploads/'));

          if (isSafeSharedImg) {
            setSharedImgOverride({
              key: matched.slug || String(matched.id),
              url: imgParam,
            });
          }

          setSelectedSoap(matched);
          setCurrentPageView('product-detail');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    } catch (e) {
      console.warn('Could not parse product URL param:', e);
    }
  }, [allDisplayableProducts]);

  // Comprehensive dynamic SEO, OpenGraph, Twitter Card, Canonical URL & Schema.org JSON-LD manager
  useEffect(() => {
    try {
      const origin = window.location.origin;
      const storeTitle = siteConfig.storeName?.trim() || 'SH Miracle Naturals';
      const defaultImage = `${origin}/og-banner.webp`;

      const upsertMeta = (attrName: 'name' | 'property', key: string, content: string) => {
        if (!content) return;
        let tag = document.querySelector<HTMLMetaElement>(`meta[${attrName}='${key}']`);
        if (!tag) {
          tag = document.createElement('meta');
          tag.setAttribute(attrName, key);
          document.head.appendChild(tag);
        }
        tag.content = content;
      };

      const upsertCanonical = (href: string) => {
        let link = document.querySelector<HTMLLinkElement>("link[rel='canonical']");
        if (!link) {
          link = document.createElement('link');
          link.rel = 'canonical';
          document.head.appendChild(link);
        }
        link.href = href;
      };

      let pageTitle = `${storeTitle} – Pure Organic Soaps & Hair Care`.slice(0, 60);
      let pageDesc =
        'Shop 100% pure organic handmade soaps, 18-herb shampoo, and miracle hair oil at SH Miracle Naturals. Nationwide Cash on Delivery & AI skin advice.';
      let canonicalUrl = `${origin}${window.location.pathname}`;
      let shareImage = defaultImage;
      let ogType = 'website';

      if (currentPageView === 'product-detail' && activeSelectedSoap) {
        const slugKey = activeSelectedSoap.slug || String(activeSelectedSoap.id);
        pageTitle = (activeSelectedSoap.seoTitle?.trim() || `${activeSelectedSoap.nameEnglish} | ${storeTitle}`).slice(0, 65);
        pageDesc = String(
          activeSelectedSoap.seoDescription?.trim() ||
            activeSelectedSoap.shortBenefitEnglish ||
            activeSelectedSoap.fullBenefitEnglish ||
            pageDesc
        ).slice(0, 160);
        if (Array.isArray(activeSelectedSoap.seoKeywords) && activeSelectedSoap.seoKeywords.length > 0) {
          upsertMeta('name', 'keywords', activeSelectedSoap.seoKeywords.join(', '));
        }
        canonicalUrl = `${origin}/?product=${encodeURIComponent(slugKey)}`;
        ogType = 'product';
        const rawImg = activeSelectedSoap.imageUrl || '';
        if (
          rawImg &&
          !rawImg.startsWith('blob:') &&
          !rawImg.startsWith('idb:') &&
          !rawImg.startsWith('data:')
        ) {
          shareImage = rawImg.startsWith('/') ? `${origin}${rawImg}` : rawImg;
        }
      } else if (currentPageView === 'about') {
        pageTitle = `About Our Organic Craft | ${storeTitle}`.slice(0, 60);
        pageDesc =
          'Learn how SH Miracle Naturals & Sufi Natural handcraft cold-pressed botanical soaps, 18-herb shampoo, and chemical-free hair oils in Pakistan.';
      } else if (currentPageView === 'service') {
        pageTitle = `24/7 Customer Support & COD FAQ | ${storeTitle}`.slice(0, 60);
        pageDesc =
          'Fast 2–3 day Cash on Delivery across Pakistan, 7-day parcel replacement guarantee, order tracking, and direct 24/7 WhatsApp helpline support.';
      } else if (currentPageView === 'products') {
        pageTitle = `All Organic Soaps & Hair Care | ${storeTitle}`.slice(0, 60);
        pageDesc =
          'Browse 20 cold-pressed herbal soaps, 18-herb anti-hairfall shampoo, miracle drops hair oil, rose water spray, and pure botanical skincare.';
      }

      document.title = pageTitle;
      upsertCanonical(canonicalUrl);
      upsertMeta('name', 'description', pageDesc);
      upsertMeta('property', 'og:type', ogType);
      upsertMeta('property', 'og:url', canonicalUrl);
      upsertMeta('property', 'og:title', pageTitle);
      upsertMeta('property', 'og:description', pageDesc);
      upsertMeta('property', 'og:image', shareImage);
      upsertMeta('name', 'twitter:title', pageTitle);
      upsertMeta('name', 'twitter:description', pageDesc);
      upsertMeta('name', 'twitter:image', shareImage);

      // Update dynamic Schema.org JSON-LD for either Product detail or ItemList catalog
      let jsonLdEl = document.getElementById('dynamic-catalog-jsonld') as HTMLScriptElement | null;
      if (!jsonLdEl) {
        jsonLdEl = document.createElement('script');
        jsonLdEl.id = 'dynamic-catalog-jsonld';
        jsonLdEl.type = 'application/ld+json';
        document.head.appendChild(jsonLdEl);
      }

      if (currentPageView === 'product-detail' && activeSelectedSoap) {
        const stats = getCombinedReviewStats(activeSelectedSoap, activeSelectedSoap.reviews || []);
        const productSchema: any = {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: activeSelectedSoap.nameEnglish,
          alternateName: activeSelectedSoap.nameUrdu,
          description: activeSelectedSoap.fullBenefitEnglish || activeSelectedSoap.shortBenefitEnglish,
          image: shareImage,
          sku: activeSelectedSoap.slug || String(activeSelectedSoap.id),
          category: activeSelectedSoap.category,
          brand: {
            '@type': 'Brand',
            name: storeTitle,
          },
          offers: {
            '@type': 'Offer',
            url: canonicalUrl,
            priceCurrency: 'PKR',
            price: activeSelectedSoap.pricePkr,
            availability:
              activeSelectedSoap.inStock === false
                ? 'https://schema.org/OutOfStock'
                : 'https://schema.org/InStock',
            seller: {
              '@type': 'Organization',
              name: storeTitle,
            },
          },
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number((stats.averageRating || activeSelectedSoap.rating || 4.9).toFixed(1)),
            reviewCount: Math.max(1, stats.totalCount),
          },
        };
        const productReviews: ProductReview[] = Array.isArray(activeSelectedSoap.reviews)
          ? activeSelectedSoap.reviews
          : [];
        if (productReviews.length > 0) {
          productSchema.review = productReviews.slice(0, 5).map((r: ProductReview) => ({
            '@type': 'Review',
            author: { '@type': 'Person', name: r.authorName || 'Verified Customer' },
            reviewRating: { '@type': 'Rating', ratingValue: r.rating || 5, bestRating: 5, worstRating: 1 },
            reviewBody: r.comment,
          }));
        }
        jsonLdEl.textContent = JSON.stringify(productSchema);
      } else {
        const listSchema = {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: `${storeTitle} Herbal Catalog`,
          url: canonicalUrl,
          numberOfItems: allDisplayableProducts.length,
          itemListElement: allDisplayableProducts.slice(0, 28).map((item, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: item.nameEnglish,
            url: `${origin}/?product=${encodeURIComponent(item.slug || String(item.id))}`,
          })),
        };
        jsonLdEl.textContent = JSON.stringify(listSchema);
      }
    } catch {
      // ignore head meta errors
    }
  }, [currentPageView, activeSelectedSoap, allDisplayableProducts, siteConfig.storeName]);

  // Strict, unified Category Filter Logic (matches exact selected category)
  const filteredSoaps = useMemo(() => {
    return allDisplayableProducts.filter((product) => {
      if (!matchesProductCategory(product, activeCategory)) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          product.nameEnglish.toLowerCase().includes(q) ||
          product.nameUrdu.toLowerCase().includes(q) ||
          product.shortBenefitEnglish.toLowerCase().includes(q) ||
          product.shortBenefitUrdu.toLowerCase().includes(q) ||
          product.fullBenefitEnglish.toLowerCase().includes(q) ||
          product.keyIngredientsEnglish.some((ing) => ing.toLowerCase().includes(q)) ||
          product.skinTypesEnglish.some((st) => st.toLowerCase().includes(q))
        );
      }

      return true;
    });
  }, [allDisplayableProducts, activeCategory, searchQuery]);

  // Cart Actions
  const handleAddToCart = (soap: SoapVariant, qty = 1, openCheckout = false) => {
    if (soap.inStock === false) return;
    const safeQty = Math.max(1, Math.round(qty));

    setCartItems((prev) => {
      const existing = prev.find((item) => item.soap.id === soap.id || item.soap.slug === soap.slug);
      if (existing) {
        return prev.map((item) =>
          item.soap.id === soap.id || item.soap.slug === soap.slug
            ? { ...item, soap, quantity: Math.min(99, item.quantity + safeQty) }
            : item
        );
      }
      return [...prev, { soap, quantity: Math.min(99, safeQty) }];
    });

    if (openCheckout) {
      setSelectedSoap(null);
      setIsCartOpen(true);
      setCartToast(null);
      return;
    }

    setCartToast({
      name: langMode === 'ur' ? soap.nameUrdu : soap.nameEnglish,
      qty: safeQty,
    });
    if (cartToastTimerRef.current) window.clearTimeout(cartToastTimerRef.current);
    cartToastTimerRef.current = window.setTimeout(() => {
      setCartToast(null);
    }, 3600);
  };

  // Direct Cash on Delivery checkout button: ensures product is in Cart without double-adding if already added from Detail page
  const handleBuyCodNow = (soap: SoapVariant, qty = 1, ensureOnlyIfMissing = false) => {
    if (soap.inStock === false) return;
    const safeQty = Math.max(1, Math.round(qty));
    setCartItems((prev) => {
      const existing = prev.find((item) => item.soap.id === soap.id || item.soap.slug === soap.slug);
      if (existing) {
        if (ensureOnlyIfMissing) {
          return prev.map((item) =>
            item.soap.id === soap.id || item.soap.slug === soap.slug
              ? { ...item, soap, quantity: Math.max(item.quantity, safeQty) }
              : item
          );
        }
        return prev.map((item) =>
          item.soap.id === soap.id || item.soap.slug === soap.slug
            ? { ...item, soap, quantity: Math.min(99, item.quantity + safeQty) }
            : item
        );
      }
      return [...prev, { soap, quantity: Math.min(99, safeQty) }];
    });
    setCartToast(null);
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (soapId: number, qty: number) => {
    if (qty <= 0) {
      handleRemoveFromCart(soapId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) => (item.soap.id === soapId ? { ...item, quantity: Math.min(99, qty) } : item))
    );
  };

  const handleRemoveFromCart = (soapId: number) => {
    setCartItems((prev) => prev.filter((item) => item.soap.id !== soapId));
  };

  // Compare Actions
  const handleToggleCompare = (soap: SoapVariant) => {
    setComparedSoapIds((prev) => {
      if (prev.includes(soap.id)) {
        return prev.filter((id) => id !== soap.id);
      } else {
        if (prev.length >= 3) {
          return [...prev.slice(1), soap.id];
        }
        return [...prev, soap.id];
      }
    });
  };

  const comparedSoaps = useMemo(() => {
    return allDisplayableProducts.filter((s) => comparedSoapIds.includes(s.id));
  }, [allDisplayableProducts, comparedSoapIds]);

  const totalCartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const totalCartSubtotal = cartItems.reduce((acc, item) => acc + item.soap.pricePkr * item.quantity, 0);

  // Unified Navigation Helper (clears stale ?product= query state cleanly)
  const handleNavigateView = (view: CurrentPageView, cat?: string) => {
    if (cat) setActiveCategory(cat);
    if (view !== 'product-detail') {
      setSelectedSoap(null);
      setSharedImgOverride(null);
      clearProductUrlParams();
    }
    setCurrentPageView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Open Dedicated Product Page
  const handleOpenProductPage = (soap: SoapVariant) => {
    const itemKey = soap.slug || String(soap.id);
    if (sharedImgOverride && sharedImgOverride.key !== itemKey) {
      setSharedImgOverride(null);
    }
    try {
      window.history.replaceState(null, '', `/?product=${encodeURIComponent(itemKey)}`);
    } catch {
      // ignore history errors
    }
    setSelectedSoap(soap);
    setCurrentPageView('product-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Navigate to Products Catalog Page
  const handleNavigateToProducts = (cat?: string) => {
    handleNavigateView('products', cat);
  };

  // Miracle Product Cart Handler -> Opens Dedicated Product Page
  const handleAddMiracleProductToCart = (item: { id: string; nameUrdu: string; nameEnglish: string; pricePkr: number; emoji: string }) => {
    const numericId = Math.abs(item.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0)) + 500;
    const existingDisplayable = allDisplayableProducts.find((p) => p.id === numericId || p.slug === item.id);
    if (existingDisplayable) {
      handleOpenProductPage(existingDisplayable);
      return;
    }
    const convertedSoap: SoapVariant = {
      id: numericId,
      slug: item.id,
      nameUrdu: item.nameUrdu,
      nameEnglish: item.nameEnglish,
      shortBenefitUrdu: 'SH Miracle 100% خالص ہربل پروڈکٹ',
      shortBenefitEnglish: 'SH Miracle 100% Organic Herbal Product',
      fullBenefitUrdu: `${item.nameUrdu} - قدرتی جڑی بوٹیوں سے تیار کردہ خالص فارمولیشن۔`,
      fullBenefitEnglish: `${item.nameEnglish} - Handcrafted with pure herbs and cold-pressed natural oils.`,
      emoji: item.emoji,
      badge: 'SH Miracle Range',
      badgeUrdu: 'میریکل رینج',
      skinTypesUrdu: ['تمام اقسام کی جلد اور بال'],
      skinTypesEnglish: ['All Skin & Hair Types'],
      keyIngredientsUrdu: ['خالص جڑی بوٹیاں اور قدرتی تیل'],
      keyIngredientsEnglish: ['Pure Organic Native Herbs'],
      category: 'brightening',
      accentColor: '#15803d',
      bgGradient: 'from-emerald-900/10 via-amber-800/5 to-transparent',
      pricePkr: item.pricePkr,
      weightGrams: 100,
      howToUseUrdu: 'روزانہ معمول کے مطابق استعمال کریں۔',
      howToUseEnglish: 'Apply daily as directed.',
      imageUrl: getLockedProductImageUrl(item.id),
    };
    handleOpenProductPage(convertedSoap);
  };

  const handleCustomerGoogleSignIn = async () => {
    const { signInCustomerWithGoogle } = await loadFirebaseClient();
    return signInCustomerWithGoogle();
  };

  const handleFirebaseSignOut = async () => {
    const { signOutFirebaseUser } = await loadFirebaseClient();
    return signOutFirebaseUser();
  };

  const activePrimary = siteConfig.primaryColor || '#C2410C';
  const activeAccent = siteConfig.accentColor || '#2A1208';

  return (
    <div
      style={
        {
          '--brand-primary': activePrimary,
          '--brand-accent': activeAccent,
        } as React.CSSProperties
      }
      className="min-h-screen bg-warm-canvas text-[#231109] flex flex-col font-sans selection:bg-orange-700/15 selection:text-orange-950"
    >
      {/* Top Navbar */}
      <Navbar
        currentView={currentPageView}
        setCurrentView={handleNavigateView}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        langMode={langMode}
        setLangMode={setLangMode}
        openQuiz={() => setIsQuizOpen(true)}
        cartCount={totalCartCount}
        openCart={() => setIsCartOpen(true)}
        compareCount={comparedSoapIds.length}
        openCompare={() => setIsCompareOpen(true)}
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        categories={customCategories}
        allProducts={allDisplayableProducts}
        onSelectProduct={handleOpenProductPage}
        shopNumber={shopNumber}
        siteConfig={siteConfig}
        currentUser={firebaseUser}
        onGoogleSignIn={handleCustomerGoogleSignIn}
        onSignOut={handleFirebaseSignOut}
      />

      {/* Main Content Area */}
      <main className="flex-1">
        {currentPageView === 'about' ? (
          <Suspense fallback={<div className="min-h-screen bg-warm-canvas" />}>
            <AboutUsSection
              langMode={langMode}
              onNavigateToShop={() => handleNavigateToProducts('all')}
              shopNumber={shopNumber}
              siteConfig={siteConfig}
            />
          </Suspense>
        ) : currentPageView === 'service' ? (
          <Suspense fallback={<div className="min-h-screen bg-warm-canvas" />}>
            <CustomerServiceSection
              langMode={langMode}
              shopNumber={shopNumber}
              shopEmail={shopEmail}
              onNavigateToShop={() => handleNavigateToProducts('all')}
              siteConfig={siteConfig}
            />
          </Suspense>
        ) : currentPageView === 'product-detail' && activeSelectedSoap ? (
          <Suspense fallback={<div className="min-h-screen bg-warm-canvas" />}>
            <ProductDetailPage
              soap={activeSelectedSoap}
              allProducts={allDisplayableProducts}
              onBackToProducts={() => handleNavigateView('products')}
              onBackToHome={() => handleNavigateView('home')}
              onSelectProduct={handleOpenProductPage}
              onAddToCart={(s, qty) => handleAddToCart(s, qty, false)}
              onOrderNow={(s, qty) => handleBuyCodNow(s, qty, true)}
              onOpenCart={() => setIsCartOpen(true)}
              cartItems={cartItems}
              isInCart={cartItems.some((i) => i.soap.id === activeSelectedSoap.id)}
              onToggleCompare={handleToggleCompare}
              comparedSoapIds={comparedSoapIds}
              langMode={langMode}
              shopNumber={shopNumber}
              onShare={handleOpenShare}
              onAddRating={handleAddProductRating}
            />
          </Suspense>
        ) : currentPageView === 'products' ? (
          /* DEDICATED PRODUCTS CATALOG PAGE (Warm Apricot Sandstone & Saffron Burnt Orange) */
          <div className="bg-warm-canvas min-h-screen py-5 sm:py-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">

              {/* Top Catalog Header Card */}
              <div className="bg-[#FFF3E6] rounded-2xl sm:rounded-3xl border border-[#E6B894] p-4 sm:p-6 space-y-4 shadow-[0_4px_16px_-6px_rgba(194,65,12,0.12)]">
                <div className="flex items-center justify-between text-xs text-[#5C3D2E] pb-3 border-b border-[#E6B894]/70">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleNavigateView('home')}
                      className="hover:text-brand flex items-center gap-1 font-semibold cursor-pointer min-h-[36px]"
                    >
                      <Home className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{langMode === 'ur' ? 'ہوم پیج' : 'Home'}</span>
                    </button>
                    <span>/</span>
                    <span className="text-brand font-bold">
                      {langMode === 'ur' ? 'تمام پروڈکٹس کیٹلاگ' : 'Catalog'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleNavigateView('home')}
                    className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#FDE4C8] hover:bg-[#240F07] text-[#231109] hover:text-white font-bold transition-colors cursor-pointer"
                  >
                    {langMode === 'ur' ? '← واپس ہوم' : '← Home'}
                  </button>
                </div>

                {/* Title & Controls */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#231109] flex flex-wrap items-center gap-2.5">
                      <span>{langMode === 'ur' ? 'تمام ہربل مصنوعات' : 'All Botanical Products'}</span>
                      <span className="text-xs font-sans font-bold text-brand tabular-nums">
                        · {filteredSoaps.length} {langMode === 'ur' ? 'مصنوعات' : 'items'}
                      </span>
                    </h1>
                    <p className="text-xs sm:text-sm text-[#5C3D2E] pt-1">
                      {langMode === 'ur'
                        ? 'مکمل تفصیل دیکھنے اور آرڈر بک کرنے کے لیے کسی بھی پروڈکٹ پر کلک کریں'
                        : 'Select any formulation for full ingredients, usage, and nationwide COD checkout.'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative flex-1 sm:w-64 min-w-[200px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#5C3D2E]" aria-hidden="true" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={langMode === 'ur' ? 'پروڈکٹ تلاش کریں...' : 'Search soaps, shampoos, oils...'}
                        aria-label={langMode === 'ur' ? 'پروڈکٹ تلاش کریں' : 'Search products'}
                        className="w-full min-h-[44px] pl-9 pr-3 py-2 text-xs bg-[#FFFDF8] rounded-xl border border-[#E6B894] focus:bg-white focus:outline-none focus:border-brand text-[#231109]"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setIsQuizOpen(true)}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-brand bg-brand-hover text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-amber-300" aria-hidden="true" />
                      <span>{langMode === 'ur' ? 'سکن ٹیسٹ' : 'Skin Quiz'}</span>
                    </button>
                  </div>
                </div>

                {/* Horizontal Scrollable Category Filter Strip */}
                <div className="flex items-center gap-2 overflow-x-auto pt-1 no-scrollbar -mx-1 px-1">
                  {[
                    { id: 'all', labelEn: '🛍️ All Products', labelUr: '🛍️ تمام مصنوعات' },
                    { id: 'soaps', labelEn: '🧼 Herbal Soaps', labelUr: '🧼 ہربل صابن' },
                    { id: 'shampoos', labelEn: '🧴 Shampoos', labelUr: '🧴 شیمپوز' },
                    { id: 'oils', labelEn: '🌿 Hair Oils', labelUr: '🌿 ہیئر آئل' },
                    { id: 'skincare', labelEn: '✨ Skincare', labelUr: '✨ سکن کیئر' },
                    ...customCategories
                      .filter((c) => !['all', 'soaps', 'shampoos', 'oils', 'skincare'].includes(c.id))
                      .map((c) => ({
                        id: c.id,
                        labelEn: `${c.icon} ${c.labelEnglish.split('(')[0].trim()}`,
                        labelUr: `${c.icon} ${c.labelUrdu}`,
                      })),
                  ].map((cat) => {
                    const isActive = activeCategory === cat.id;
                    const count = allDisplayableProducts.filter((p) => matchesProductCategory(p, cat.id)).length;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setActiveCategory(cat.id)}
                        className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors border shrink-0 cursor-pointer tabular-nums ${
                          isActive
                            ? 'bg-brand text-white border-brand shadow-xs'
                            : 'bg-[#FDE4C8]/85 text-[#5C3D2E] border-[#E6B894] hover:border-brand hover:bg-[#FFFDF8]'
                        }`}
                      >
                        {langMode === 'ur' ? cat.labelUr : cat.labelEn}{' '}
                        <span className={`font-mono ${isActive ? 'text-orange-100' : 'text-[#5C3D2E]'}`}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Search Result Feedback */}
              {searchQuery && (
                <div className="flex items-center justify-between bg-[#FFF3E6] p-3.5 rounded-2xl border border-[#E6B894] text-xs text-[#231109]">
                  <span>
                    {langMode === 'ur' ? 'تلاش کے نتائج برائے:' : 'Search results for:'} <strong>"{searchQuery}"</strong> ({filteredSoaps.length} {langMode === 'ur' ? 'پراڈکٹس ملے' : 'products found'})
                  </span>
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="text-brand hover:underline font-bold cursor-pointer"
                  >
                    {langMode === 'ur' ? 'تلاش ختم کریں' : 'Clear search'}
                  </button>
                </div>
              )}

              {/* Responsive 2-Col Mobile / 4-Col Desktop Products Grid */}
              {filteredSoaps.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-5">
                  {filteredSoaps.map((soap) => {
                    const matchedCart = cartItems.find((item) => item.soap.id === soap.id);
                    return (
                      <SoapCard
                        key={soap.id}
                        soap={soap}
                        langMode={langMode}
                        onSelect={(s) => handleOpenProductPage(s)}
                        onAddToCart={(s) => handleAddToCart(s, 1, false)}
                        onOrderNow={(s) => handleBuyCodNow(s, 1, true)}
                        isInCart={Boolean(matchedCart)}
                        cartQty={matchedCart?.quantity || 0}
                        onToggleCompare={(s) => handleToggleCompare(s)}
                        isCompared={comparedSoapIds.includes(soap.id)}
                        onShare={handleOpenShare}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16 bg-[#FFF3E6] rounded-3xl border border-[#E6B894] space-y-3">
                  <div className="w-16 h-16 bg-[#FDE4C8] rounded-2xl flex items-center justify-center text-3xl mx-auto">
                    🔍
                  </div>
                  <h2 className="font-display text-lg font-bold text-[#231109]">
                    {langMode === 'ur' ? 'کوئی پروڈکٹ نہیں ملا' : 'No products found'}
                  </h2>
                  <p className="text-xs text-[#5C3D2E]">
                    {langMode === 'ur'
                      ? 'براہ کرم کوئی دوسرا لفظ تلاش کریں یا کیٹیگری فلٹر ختم کریں۔'
                      : 'Please try searching for another term or reset your category filter.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('all');
                    }}
                    className="min-h-[44px] px-5 py-2.5 bg-brand bg-brand-hover text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    {langMode === 'ur' ? 'تمام مصنوعات دکھائیں' : 'Show All Products'}
                  </button>
                </div>
              )}

            </div>
          </div>
        ) : (
          /* DEDICATED HOME PAGE */
          <HomePage
            langMode={langMode}
            allProducts={allDisplayableProducts}
            miracleProducts={miracleList}
            voiceoverScripts={voiceoverScripts}
            siteConfig={siteConfig}
            activeCategory={activeCategory}
            onSelectCategory={setActiveCategory}
            categories={customCategories}
            onNavigateToProducts={handleNavigateToProducts}
            onNavigateToAbout={() => handleNavigateView('about')}
            onNavigateToService={() => handleNavigateView('service')}
            onSelectProduct={handleOpenProductPage}
            onSelectMiracleProduct={handleAddMiracleProductToCart}
            onAddToCart={(s) => handleAddToCart(s, 1, false)}
            onOrderNow={(s) => handleBuyCodNow(s, 1, true)}
            onOpenQuiz={() => setIsQuizOpen(true)}
            onOpenCart={() => setIsCartOpen(true)}
            cartItems={cartItems}
            onToggleCompare={handleToggleCompare}
            comparedSoapIds={comparedSoapIds}
            onShare={handleOpenShare}
          />
        )}
      </main>

      {/* Footer (contains plain unhighlighted Admin Panel link at the very bottom) */}
      <Footer
        shopPhone={shopNumber}
        shopEmail={shopEmail}
        onOpenAdmin={handleRequestOpenAdmin}
        langMode={langMode}
        onNavigateView={(view) => handleNavigateView(view)}
        onNavigateCategory={(cat) => handleNavigateView('products', cat)}
        totalProductsCount={allDisplayableProducts.length}
        soapsCount={soapsList.length}
        siteConfig={siteConfig}
      />

      {/* Modals and Drawers (Lazy-loaded cleanly when opened) */}
      <Suspense fallback={null}>
        {isQuizOpen && (
          <SkinQuizModal
            isOpen={isQuizOpen}
            onClose={() => setIsQuizOpen(false)}
            onSelectSoap={(soap) => handleOpenProductPage(soap)}
            langMode={langMode}
          />
        )}

        {isCompareOpen && (
          <CompareDrawer
            isOpen={isCompareOpen}
            onClose={() => setIsCompareOpen(false)}
            comparedSoaps={comparedSoaps}
            onRemove={(id) => setComparedSoapIds((prev) => prev.filter((i) => i !== id))}
            onClear={() => setComparedSoapIds([])}
            onSelectSoap={(soap) => handleOpenProductPage(soap)}
            onAddToCart={(soap) => handleAddToCart(soap, 1, false)}
            langMode={langMode}
          />
        )}

        {isCartOpen && (
          <CartOrderModal
            isOpen={isCartOpen}
            onClose={() => {
              setIsCartOpen(false);
              setLocalGuestOrders(loadLocalGuestOrders());
            }}
            cartItems={cartItems}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveFromCart}
            onClearCart={() => setCartItems([])}
            shopNumber={shopNumber}
            langMode={langMode}
            currentUser={firebaseUser}
            onGoogleSignIn={handleCustomerGoogleSignIn}
          />
        )}

        {isAdminLoginOpen && (
          <AdminLoginModal
            isOpen={isAdminLoginOpen}
            onClose={() => setIsAdminLoginOpen(false)}
            onAuthenticated={(session) => {
              setAdminSession(session);
              setIsAdminLoginOpen(false);
              setIsAdminOpen(true);
              loadFirebaseClient()
                .then(({ auth }) => {
                  const curUser = auth.currentUser;
                  const isPwd =
                    curUser?.providerData?.some((p) => p.providerId === 'password') ?? false;
                  if (curUser?.emailVerified && isPwd) {
                    setFirebasePasswordAdminVerified(true);
                  }
                })
                .catch(() => {});
            }}
            langMode={langMode}
          />
        )}

        {isAdminOpen && Boolean(adminSession) && (
          <AdminPanelModal
            isOpen={isAdminOpen && Boolean(adminSession)}
            onClose={() => {
              flushPendingStoreSync();
              setIsAdminOpen(false);
            }}
            soaps={soapsList}
            miracleProducts={miracleList}
            categories={customCategories}
            onAddCategory={handleAddCategory}
            onDeleteCategory={handleDeleteCategory}
            siteConfig={siteConfig}
            onUpdateSiteConfig={handleUpdateSiteConfig}
            voiceoverScripts={voiceoverScripts}
            onUpdateVoiceoverScript={handleUpdateVoiceoverScript}
            onUploadPartVideoFile={handleUploadPartVideoFile}
            onRemovePartVideo={handleRemovePartVideo}
            onUpdateSoap={handleUpdateSoap}
            onUpdateMiracleProduct={handleUpdateMiracleProduct}
            onResetDefaults={handleResetDefaults}
            onAddNewProduct={handleAddNewProduct}
            onDeleteSoap={handleDeleteSoap}
            onDeleteMiracleProduct={handleDeleteMiracleProduct}
            shopNumber={shopNumber}
            onUpdateShopNumber={handleUpdateShopNumber}
            shopEmail={shopEmail}
            onUpdateShopEmail={handleUpdateShopEmail}
            langMode={langMode}
            orders={adminOrders}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onDeleteOrder={handleDeleteOrder}
            adminEmail={adminSession?.user.email || ''}
            adminRole={adminSession?.user.role || 'viewer'}
            adminToken={adminSession?.token || ''}
            syncStatus={adminSyncStatus}
            onFlushSync={flushPendingStoreSync}
            onUpdateOwnerSession={(token, user) => setAdminSession({ token, user })}
            onAdminSignOut={async () => {
              flushPendingStoreSync();
              try {
                const { auth, signOutFirebaseUser } = await loadFirebaseClient();
                const isFbPasswordUser =
                  auth.currentUser?.providerData?.some((p) => p.providerId === 'password') ?? false;
                if (isFbPasswordUser) {
                  await signOutFirebaseUser().catch(() => {});
                }
              } catch {
                // ignore offline sign-out error
              }
              setAdminSession(null);
              setIsAdminOpen(false);
              setServerOrders([]);
              setFirestoreOrders([]);
              setFirebasePasswordAdminVerified(false);
            }}
          />
        )}

        {/* 24/7 AI Sales Agent & WhatsApp Order Assistant (Lazy-loaded on first click) */}
        {hasOpenedAiAgent && (
          <AiAgentWidget
            initialOpen
            soaps={allDisplayableProducts}
            miracleProducts={miracleList}
            langMode={langMode}
            shopNumber={shopNumber}
            shopEmail={shopEmail}
            siteConfig={siteConfig}
            onUpdateShopNumber={handleUpdateShopNumber}
          />
        )}

        {/* Product Share Modal */}
        {isShareModalOpen && (
          <ProductShareModal
            soap={sharingSoap}
            isOpen={isShareModalOpen}
            onClose={() => setIsShareModalOpen(false)}
            langMode={langMode}
          />
        )}
      </Suspense>

      {/* Added-to-Cart Toast Banner */}
      {cartToast && !isCartOpen && (
        <div className="fixed top-20 right-4 left-4 sm:left-auto sm:max-w-sm z-40 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="bg-[#240F07] text-[#FFF7ED] border border-amber-300/45 rounded-2xl px-3.5 py-2.5 shadow-2xl flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-brand text-white flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">
                  {langMode === 'ur'
                    ? `${cartToast.name} کارٹ میں شامل!`
                    : `Added ${cartToast.name} (${cartToast.qty}x)`}
                </p>
                <p className="text-[11px] text-amber-300 font-semibold">
                  {langMode === 'ur' ? 'کیش آن ڈیلیوری دستیاب ہے' : 'Cash on Delivery ready'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setCartToast(null);
                  setIsCartOpen(true);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-brand hover:bg-[#EA580C] text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                {langMode === 'ur' ? 'چیک آؤٹ' : 'COD Checkout'}
              </button>
              <button
                type="button"
                onClick={() => setCartToast(null)}
                aria-label="Dismiss toast"
                className="p-1 text-orange-200 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Persistent Floating Mini Cart & Cash on Delivery Checkout Bar */}
      {totalCartCount > 0 && !isCartOpen && !isAdminOpen && !isAdminLoginOpen && (
        <div className="fixed bottom-20 md:bottom-6 left-3 md:left-6 right-[74px] sm:right-auto z-30">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full sm:w-auto bg-[#2A1208] hover:bg-[#9A3412] text-white min-h-[48px] px-3.5 sm:px-4 py-2.5 rounded-2xl shadow-xl border border-amber-300/45 hover:border-amber-300 transition-colors flex items-center justify-between sm:justify-start gap-3 cursor-pointer"
            aria-label={langMode === 'ur' ? 'کارٹ اور کیش آن ڈیلیوری چیک آؤٹ کھولیں' : 'Open Cart & Cash on Delivery Checkout'}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-[#C2410C] text-white flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 text-amber-200" />
              </span>
              <div className="text-left leading-tight min-w-0">
                <span className="block text-[11px] font-bold text-amber-300 tabular-nums">
                  {totalCartCount} {langMode === 'ur' ? 'آئٹم · COD' : totalCartCount === 1 ? 'item · COD' : 'items · COD'}
                </span>
                <span className="block text-xs sm:text-sm font-extrabold font-mono tabular-nums text-white truncate">
                  Rs. {totalCartSubtotal.toLocaleString()}
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#C2410C] text-white text-[11px] font-bold whitespace-nowrap shrink-0">
              <Truck className="w-3.5 h-3.5 text-amber-200" />
              <span>{langMode === 'ur' ? 'چیک آؤٹ →' : 'Checkout COD →'}</span>
            </span>
          </button>
        </div>
      )}

      {/* Lightweight Floating Launcher before AiAgentWidget bundle is loaded */}
      {!hasOpenedAiAgent && (
        <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-40">
          <button
            type="button"
            onClick={() => setHasOpenedAiAgent(true)}
            className="relative group bg-[#2A1208] hover:bg-[#9A3412] text-white min-h-[48px] px-3.5 sm:px-4 py-3 rounded-2xl shadow-xl border border-amber-300/45 hover:border-amber-300 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            aria-label={langMode === 'ur' ? 'AI کنسلٹنٹ کھولیں' : 'Open Herbal AI Consultant'}
          >
            <Bot className="w-5 h-5 text-amber-300" aria-hidden="true" />
            <span className="hidden sm:inline font-bold text-xs sm:text-sm">
              {langMode === 'ur' ? 'AI کنسلٹنٹ' : 'AI Consultant'}
            </span>
          </button>
        </div>
      )}

    </div>
  );
}
