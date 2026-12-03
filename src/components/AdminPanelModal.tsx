import React, { useState } from 'react';
import { SoapVariant, StoreCategoryItem, matchesProductCategory } from '../data/soaps';
import { MiracleProduct, VoiceoverScript, MIRACLE_VOICEOVER_SCRIPT } from '../data/shMiracleProducts';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import { WordPressProductEditor, WPProductFormValues } from './WordPressProductEditor';
import { AdminDashboardOrders } from './admin/AdminDashboardOrders';
import { AdminWebsiteCmsSection } from './admin/AdminWebsiteCmsSection';
import { AdminProductsSection } from './admin/AdminProductsSection';
import { AdminCategoriesSection } from './admin/AdminCategoriesSection';
import { AdminVideosSection } from './admin/AdminVideosSection';
import { AdminTeamSection } from './admin/AdminTeamSection';
import {
  RotateCcw,
  Plus,
  CheckCircle2,
  Package,
  Video,
  Layers,
  Globe,
  X,
  BarChart3,
  LogOut,
  Users,
  Menu,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { getValidProductImageUrl } from '../utils/productImages';
import { PRIMARY_WHATSAPP_NUMBER } from '../utils/whatsapp';
import { CustomerOrder, OrderStatus } from '../utils/firebaseStore';
import {
  AdminRole,
  AdminSessionUser,
  TeamMemberInfo,
  fetchTeamMembers,
} from '../utils/adminAuthApi';
import { listTeamMembersFromFirestore } from '../firebase';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  soaps: SoapVariant[];
  miracleProducts: MiracleProduct[];
  categories?: StoreCategoryItem[];
  onAddCategory?: (newCat: StoreCategoryItem) => void;
  onDeleteCategory?: (catId: string) => void;
  siteConfig?: SiteConfig;
  onUpdateSiteConfig?: (newConfig: SiteConfig) => void;
  voiceoverScripts?: VoiceoverScript[];
  onUpdateVoiceoverScript?: (updatedScript: VoiceoverScript) => void;
  onUploadPartVideoFile?: (partNumber: number, file: File) => Promise<void>;
  onRemovePartVideo?: (partNumber: number) => Promise<void>;
  onUpdateSoap: (updatedSoap: SoapVariant) => void;
  onUpdateMiracleProduct: (updatedMiracle: MiracleProduct) => void;
  onResetDefaults: () => void;
  onAddNewProduct: (newProd: SoapVariant) => void;
  onDeleteSoap?: (soapId: number) => void;
  onDeleteMiracleProduct?: (id: string) => void;
  shopNumber?: string;
  onUpdateShopNumber?: (num: string) => void;
  shopEmail?: string;
  onUpdateShopEmail?: (email: string) => void;
  langMode?: 'ur' | 'en' | 'bi';
  orders?: CustomerOrder[];
  onUpdateOrderStatus?: (orderId: string, status: OrderStatus) => Promise<void>;
  onDeleteOrder?: (orderId: string) => Promise<void>;
  adminEmail?: string;
  adminRole?: AdminRole;
  adminToken?: string;
  onUpdateOwnerSession?: (token: string, user: AdminSessionUser) => void;
  onAdminSignOut?: () => Promise<void>;
}

export type ProductType = 'soap' | 'miracle';

export interface UnifiedProductItem {
  id: string | number;
  originalId: string | number;
  slug?: string;
  type: ProductType;
  nameEnglish: string;
  nameUrdu: string;
  pricePkr: number;
  regularPricePkr?: number;
  salePricePkr?: number;
  imageUrl?: string;
  emoji: string;
  category: string;
  badge: string;
  badgeUrdu: string;
  shortBenefitEnglish: string;
  shortBenefitUrdu: string;
  fullBenefitEnglish?: string;
  fullBenefitUrdu?: string;
  sizeOrWeight: string;
  inStock?: boolean;
}

type AdminTab =
  | 'dashboard'
  | 'live-website'
  | 'all-products'
  | 'add-product'
  | 'edit-product'
  | 'categories'
  | 'brand-videos'
  | 'team';

export const ADMIN_CATEGORY_OPTIONS: StoreCategoryItem[] = [
  { id: 'brightening', labelEnglish: 'Skin Brightening & Glow', labelUrdu: 'رنگ گورا اور نکھار (وائٹننگ)', icon: '✨' },
  { id: 'acne', labelEnglish: 'Anti-Acne & Neem Care', labelUrdu: 'کیل مہاسے اور نیم کیئر', icon: '🍃' },
  { id: 'moisture', labelEnglish: 'Deep Moisture & Winter Care', labelUrdu: 'خشکی اور گہری نمی', icon: '💧' },
  { id: 'detox', labelEnglish: 'Charcoal & Pore Detox', labelUrdu: 'گہری صفائی اور تیل کنٹرول', icon: '🌑' },
  { id: 'soothing', labelEnglish: 'Refreshing & Floral Soothing', labelUrdu: 'سکون اور ٹھنڈک', icon: '🌸' },
  { id: 'soaps', labelEnglish: 'Herbal Soaps Department', labelUrdu: 'ہربل صابن (Soaps)', icon: '🧼' },
  { id: 'shampoos', labelEnglish: 'Miracle Shampoos', labelUrdu: 'ہربل شیمپوز (Shampoos)', icon: '🧴' },
  { id: 'oils', labelEnglish: 'Herbal Hair Oils', labelUrdu: 'ہیئر آئل اور تیل (Hair Oils)', icon: '🌿' },
  { id: 'hair', labelEnglish: 'Hair Care Range', labelUrdu: 'ہیئر کیئر رینج', icon: '💆‍♀️' },
  { id: 'skincare', labelEnglish: 'Skincare & Creams', labelUrdu: 'سکن کیئر اور کریم', icon: '✨' },
  { id: 'spray', labelEnglish: 'Rose Water & Facial Sprays', labelUrdu: 'عرق گلاب سپرے', icon: '🌹' },
];

const THEME_PRESETS = [
  { name: 'SH Miracle Warm Orange & Espresso (ڈیفالٹ تھیم)', primary: '#C2410C', accent: '#2A1208' },
  { name: 'Saffron Glow & Roasted Cocoa', primary: '#EA580C', accent: '#1C0D06' },
  { name: 'Amber Gold & Terracotta', primary: '#D97706', accent: '#451A03' },
  { name: 'Royal Burgundy & Espresso', primary: '#9F1239', accent: '#2A1208' },
  { name: 'Botanical Forest & Espresso', primary: '#065F46', accent: '#052E24' },
];

let activeAdminSessionToken = '';

const uploadDataUrlToServer = async (dataUrl: string, keyHint = 'img'): Promise<string> => {
  if (activeAdminSessionToken === 'firebase-static') {
    return dataUrl;
  }
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (activeAdminSessionToken) {
      headers.Authorization = `Bearer ${activeAdminSessionToken}`;
    }
    const res = await fetch('/api/upload-image', {
      method: 'POST',
      headers,
      body: JSON.stringify({ dataUrl, key: keyHint }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const json = await res.json();
      if (json?.url) return json.url;
    }
  } catch {
    // Fallback cleanly to local Data URL if server is offline
  }
  return dataUrl;
};

const processUploadedImageFile = (file: File, keyHint = 'img'): Promise<string> => {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/') && !/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(file.name)) {
      reject(new Error('براہ کرم درست تصویر (JPG, PNG, WebP, SVG) سلیکٹ کریں'));
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      const rawDataUrl = e.target?.result as string;
      if (!rawDataUrl) {
        reject(new Error('تصویر لوڈ کرنے میں مسئلہ آیا'));
        return;
      }

      if (file.type === 'image/svg+xml' || rawDataUrl.startsWith('data:image/svg+xml')) {
        const persisted = await uploadDataUrlToServer(rawDataUrl, keyHint);
        resolve(persisted);
        return;
      }

      const img = new Image();
      img.onload = async () => {
        try {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 720;
          const MAX_HEIGHT = 720;
          let width = img.width || MAX_WIDTH;
          let height = img.height || MAX_HEIGHT;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = Math.max(1, Math.round(width));
          canvas.height = Math.max(1, Math.round(height));
          const ctx = canvas.getContext('2d');
          const finalDataUrl = ctx
            ? (() => {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                const outputMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
                return canvas.toDataURL(outputMime, 0.85);
              })()
            : rawDataUrl;
          const persisted = await uploadDataUrlToServer(finalDataUrl, keyHint);
          resolve(persisted);
        } catch {
          const persisted = await uploadDataUrlToServer(rawDataUrl, keyHint);
          resolve(persisted);
        }
      };
      img.onerror = async () => {
        const persisted = await uploadDataUrlToServer(rawDataUrl, keyHint);
        resolve(persisted);
      };
      img.src = rawDataUrl;
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  soaps,
  miracleProducts,
  categories,
  onAddCategory,
  onDeleteCategory,
  siteConfig = DEFAULT_SITE_CONFIG,
  onUpdateSiteConfig,
  voiceoverScripts = MIRACLE_VOICEOVER_SCRIPT,
  onUpdateVoiceoverScript,
  onUploadPartVideoFile,
  onRemovePartVideo,
  onUpdateSoap,
  onUpdateMiracleProduct,
  onResetDefaults,
  onAddNewProduct,
  onDeleteSoap,
  onDeleteMiracleProduct,
  shopNumber = PRIMARY_WHATSAPP_NUMBER,
  onUpdateShopNumber,
  shopEmail = 'sufinatural1@gmail.com',
  onUpdateShopEmail,
  orders = [],
  onUpdateOrderStatus,
  onDeleteOrder,
  adminEmail = 'alijang6629@gmail.com',
  adminRole = 'owner',
  adminToken = '',
  onUpdateOwnerSession,
  onAdminSignOut,
}) => {
  activeAdminSessionToken = adminToken || '';
  const isOwner = adminRole === 'owner';
  const canEdit = adminRole === 'owner' || adminRole === 'manager';

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'instock' | 'outofstock'>('all');
  const [savedSuccessMsg, setSavedSuccessMsg] = useState('');
  const [editingItem, setEditingItem] = useState<UnifiedProductItem | null>(null);

  const [teamMembers, setTeamMembers] = useState<TeamMemberInfo[]>([]);
  const [teamOwnerInfo, setTeamOwnerInfo] = useState<{
    email: string;
    name: string;
    envLocked: boolean;
  } | null>(null);
  const [teamLoading, setTeamLoading] = useState(false);
  const [teamError, setTeamError] = useState('');

  React.useEffect(() => {
    if (!canEdit && activeTab !== 'dashboard' && activeTab !== 'all-products') {
      setActiveTab('dashboard');
    }
    if (!isOwner && activeTab === 'team') {
      setActiveTab('dashboard');
    }
  }, [canEdit, isOwner, activeTab]);

  React.useEffect(() => {
    if (!isOpen || activeTab !== 'team' || !isOwner || !adminToken) return;
    let active = true;
    setTeamLoading(true);
    setTeamError('');
    const loader =
      adminToken === 'firebase-static'
        ? listTeamMembersFromFirestore()
        : fetchTeamMembers(adminToken);

    loader
      .then((res) => {
        if (!active) return;
        setTeamOwnerInfo(res.owner);
        setTeamMembers(res.members);
      })
      .catch((err: any) => {
        if (active) setTeamError(err?.message || 'Could not load team list.');
      })
      .finally(() => {
        if (active) setTeamLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, activeTab, isOwner, adminToken]);

  if (!isOpen) return null;

  const primaryColor = siteConfig.primaryColor || '#C2410C';
  const accentColor = siteConfig.accentColor || '#2A1208';

  const showToast = (msg: string) => {
    setSavedSuccessMsg(msg);
    setTimeout(() => setSavedSuccessMsg(''), 3000);
  };

  const updateSite = (patch: Partial<SiteConfig>) => {
    if (onUpdateSiteConfig) {
      onUpdateSiteConfig({ ...siteConfig, ...patch });
    }
  };

  const allCategoryOptions: StoreCategoryItem[] = Array.from(
    new Map(
      [
        ...ADMIN_CATEGORY_OPTIONS,
        ...(categories || []).filter((c) => c.id !== 'all'),
      ].map((c) => [c.id, c])
    ).values()
  );

  const unifiedProducts: UnifiedProductItem[] = [
    ...soaps.map((s) => ({
      id: `soap-${s.id}`,
      originalId: s.id,
      slug: s.slug,
      type: 'soap' as ProductType,
      nameEnglish: s.nameEnglish,
      nameUrdu: s.nameUrdu,
      pricePkr: s.pricePkr,
      regularPricePkr: s.regularPricePkr ?? Math.round(s.pricePkr * 1.25),
      salePricePkr: s.salePricePkr ?? s.pricePkr,
      imageUrl: s.imageUrl,
      emoji: s.emoji,
      category: s.category,
      badge: s.badge,
      badgeUrdu: s.badgeUrdu,
      shortBenefitEnglish: s.shortBenefitEnglish,
      shortBenefitUrdu: s.shortBenefitUrdu,
      fullBenefitEnglish: s.fullBenefitEnglish,
      fullBenefitUrdu: s.fullBenefitUrdu,
      sizeOrWeight: `${s.weightGrams}g Bar`,
      inStock: s.inStock !== false,
    })),
    ...miracleProducts.map((m) => ({
      id: `miracle-${m.id}`,
      originalId: m.id,
      slug: m.id,
      type: 'miracle' as ProductType,
      nameEnglish: m.nameEnglish,
      nameUrdu: m.nameUrdu,
      pricePkr: m.pricePkr,
      regularPricePkr: m.regularPricePkr ?? Math.round(m.pricePkr * 1.25),
      salePricePkr: m.salePricePkr ?? m.pricePkr,
      imageUrl: m.imageUrl,
      emoji: m.emoji,
      category: m.category,
      badge: m.badgeEnglish,
      badgeUrdu: m.badgeUrdu,
      shortBenefitEnglish: m.descriptionEnglish,
      shortBenefitUrdu: m.descriptionUrdu,
      fullBenefitEnglish: m.descriptionEnglish,
      fullBenefitUrdu: m.descriptionUrdu,
      sizeOrWeight: m.size,
      inStock: m.inStock !== false,
    })),
  ];

  const inStockCount = unifiedProducts.filter((p) => p.inStock !== false).length;
  const outOfStockCount = unifiedProducts.filter((p) => p.inStock === false).length;

  const filteredProducts = unifiedProducts.filter((item) => {
    if (stockFilter === 'instock' && item.inStock === false) return false;
    if (stockFilter === 'outofstock' && item.inStock !== false) return false;
    if (!matchesProductCategory(item, deptFilter)) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      item.nameEnglish.toLowerCase().includes(q) ||
      item.nameUrdu.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.pricePkr.toString().includes(q)
    );
  });

  const adminFilterTabs = [
    { id: 'all', label: 'All Products' },
    { id: 'soaps', label: 'Herbal Soaps' },
    { id: 'shampoos', label: 'Miracle Shampoos' },
    { id: 'oils', label: 'Herbal Hair Oils' },
    ...allCategoryOptions
      .filter((c) => !['all', 'soaps', 'shampoos', 'oils'].includes(c.id))
      .map((c) => ({
        id: c.id,
        label: c.labelEnglish,
      })),
  ].map((tab) => ({
    ...tab,
    count: unifiedProducts.filter((p) => matchesProductCategory(p, tab.id)).length,
  }));

  const handleDirectCardImageUpload = async (item: UnifiedProductItem, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const savedUrl = await processUploadedImageFile(file, `prod_${item.slug || item.originalId}`);
      if (item.type === 'soap') {
        const orig = soaps.find((s) => s.id === item.originalId);
        if (orig) {
          onUpdateSoap({ ...orig, imageUrl: savedUrl });
          showToast(`"${item.nameEnglish}" کی تصویر اپلوڈ اور محفوظ ہو گئی!`);
        }
      } else {
        const orig = miracleProducts.find((m) => m.id === item.originalId);
        if (orig) {
          onUpdateMiracleProduct({ ...orig, imageUrl: savedUrl });
          showToast(`"${item.nameEnglish}" کی تصویر اپلوڈ اور محفوظ ہو گئی!`);
        }
      }
    } catch (err: any) {
      showToast(err?.message || 'Error uploading image');
    } finally {
      e.target.value = '';
    }
  };

  const handleToggleStockStatus = (item: UnifiedProductItem) => {
    const nextStock = !(item.inStock !== false);
    if (item.type === 'soap') {
      const orig = soaps.find((s) => s.id === item.originalId);
      if (orig) {
        onUpdateSoap({ ...orig, inStock: nextStock });
        showToast(
          nextStock
            ? `"${item.nameEnglish}" اب In Stock ہے`
            : `"${item.nameEnglish}" کو Out of Stock کر دیا گیا`
        );
      }
    } else {
      const orig = miracleProducts.find((m) => m.id === item.originalId);
      if (orig) {
        onUpdateMiracleProduct({ ...orig, inStock: nextStock });
        showToast(
          nextStock
            ? `"${item.nameEnglish}" اب In Stock ہے`
            : `"${item.nameEnglish}" کو Out of Stock کر دیا گیا`
        );
      }
    }
  };

  const handleInlineProductUpdate = (
    item: UnifiedProductItem,
    patch: {
      nameEnglish?: string;
      nameUrdu?: string;
      pricePkr?: number;
      regularPricePkr?: number;
      salePricePkr?: number;
      category?: string;
      benefitEnglish?: string;
      benefitUrdu?: string;
      inStock?: boolean;
    }
  ) => {
    if (item.type === 'soap') {
      const orig = soaps.find((s) => s.id === item.originalId);
      if (orig) {
        const reg = patch.regularPricePkr !== undefined
          ? patch.regularPricePkr
          : (orig.regularPricePkr ?? Math.round(orig.pricePkr * 1.25));
        const sale = patch.salePricePkr !== undefined
          ? patch.salePricePkr
          : (orig.salePricePkr ?? orig.pricePkr);
        const effectivePrice = patch.pricePkr !== undefined
          ? Number(patch.pricePkr)
          : (sale && sale > 0 ? sale : reg);

        onUpdateSoap({
          ...orig,
          nameEnglish: patch.nameEnglish !== undefined ? patch.nameEnglish : orig.nameEnglish,
          nameUrdu: patch.nameUrdu !== undefined ? patch.nameUrdu : orig.nameUrdu,
          pricePkr: effectivePrice,
          regularPricePkr: reg,
          salePricePkr: sale,
          category: patch.category !== undefined ? patch.category : orig.category,
          shortBenefitEnglish: patch.benefitEnglish !== undefined ? patch.benefitEnglish : orig.shortBenefitEnglish,
          fullBenefitEnglish: patch.benefitEnglish !== undefined ? patch.benefitEnglish : orig.fullBenefitEnglish,
          shortBenefitUrdu: patch.benefitUrdu !== undefined ? patch.benefitUrdu : orig.shortBenefitUrdu,
          fullBenefitUrdu: patch.benefitUrdu !== undefined ? patch.benefitUrdu : orig.fullBenefitUrdu,
          inStock: patch.inStock !== undefined ? patch.inStock : orig.inStock,
        });
      }
    } else {
      const orig = miracleProducts.find((m) => m.id === item.originalId);
      if (orig) {
        const reg = patch.regularPricePkr !== undefined
          ? patch.regularPricePkr
          : (orig.regularPricePkr ?? Math.round(orig.pricePkr * 1.25));
        const sale = patch.salePricePkr !== undefined
          ? patch.salePricePkr
          : (orig.salePricePkr ?? orig.pricePkr);
        const effectivePrice = patch.pricePkr !== undefined
          ? Number(patch.pricePkr)
          : (sale && sale > 0 ? sale : reg);

        onUpdateMiracleProduct({
          ...orig,
          nameEnglish: patch.nameEnglish !== undefined ? patch.nameEnglish : orig.nameEnglish,
          nameUrdu: patch.nameUrdu !== undefined ? patch.nameUrdu : orig.nameUrdu,
          pricePkr: effectivePrice,
          regularPricePkr: reg,
          salePricePkr: sale,
          category: patch.category !== undefined ? patch.category : orig.category,
          descriptionEnglish: patch.benefitEnglish !== undefined ? patch.benefitEnglish : orig.descriptionEnglish,
          descriptionUrdu: patch.benefitUrdu !== undefined ? patch.benefitUrdu : orig.descriptionUrdu,
          inStock: patch.inStock !== undefined ? patch.inStock : orig.inStock,
        });
      }
    }
  };

  const handleDeleteUnifiedProduct = (item: UnifiedProductItem) => {
    if (item.type === 'soap' && onDeleteSoap) {
      onDeleteSoap(Number(item.originalId));
      showToast(`"${item.nameEnglish}" ڈیلیٹ کر دیا گیا`);
    } else if (item.type === 'miracle' && onDeleteMiracleProduct) {
      onDeleteMiracleProduct(String(item.originalId));
      showToast(`"${item.nameEnglish}" ڈیلیٹ کر دیا گیا`);
    }
  };

  const handleSaveWPProductEdit = (wpValues: WPProductFormValues) => {
    if (!editingItem) return;

    const regular = wpValues.regularPricePkr !== undefined && wpValues.regularPricePkr > 0
      ? Number(wpValues.regularPricePkr)
      : Number(wpValues.pricePkr || 250);

    const sale = wpValues.salePricePkr !== undefined && wpValues.salePricePkr > 0
      ? Number(wpValues.salePricePkr)
      : undefined;

    const effectivePrice = sale && sale > 0 ? sale : regular;

    if (editingItem.type === 'soap') {
      const orig = soaps.find((s) => s.id === editingItem.originalId);
      if (orig) {
        onUpdateSoap({
          ...orig,
          nameEnglish: wpValues.nameEnglish,
          nameUrdu: wpValues.nameUrdu || wpValues.nameEnglish,
          category: wpValues.category,
          pricePkr: effectivePrice,
          regularPricePkr: regular,
          salePricePkr: sale,
          imageUrl: getValidProductImageUrl(wpValues.imageUrl, wpValues.category, editingItem.slug || editingItem.originalId),
          shortBenefitEnglish: wpValues.benefitEnglish || orig.shortBenefitEnglish,
          shortBenefitUrdu: wpValues.benefitUrdu || orig.shortBenefitUrdu,
          fullBenefitEnglish: wpValues.benefitEnglish || orig.fullBenefitEnglish,
          fullBenefitUrdu: wpValues.benefitUrdu || orig.fullBenefitUrdu,
          badge: wpValues.badge || orig.badge,
          inStock: wpValues.stockStatus !== 'outofstock',
        });
      }
    } else {
      const orig = miracleProducts.find((m) => m.id === editingItem.originalId);
      if (orig) {
        onUpdateMiracleProduct({
          ...orig,
          nameEnglish: wpValues.nameEnglish,
          nameUrdu: wpValues.nameUrdu || wpValues.nameEnglish,
          category: wpValues.category,
          pricePkr: effectivePrice,
          regularPricePkr: regular,
          salePricePkr: sale,
          imageUrl: getValidProductImageUrl(wpValues.imageUrl, wpValues.category, editingItem.slug || editingItem.originalId),
          descriptionEnglish: wpValues.benefitEnglish || orig.descriptionEnglish,
          descriptionUrdu: wpValues.benefitUrdu || orig.descriptionUrdu,
          badgeEnglish: wpValues.badge || orig.badgeEnglish,
          size: wpValues.sizeOrWeight || orig.size,
          inStock: wpValues.stockStatus !== 'outofstock',
        });
      }
    }

    showToast(`پروڈکٹ اپڈیٹ ہو گیا: ${wpValues.nameEnglish}`);
    setEditingItem(null);
    setActiveTab('all-products');
  };

  const handlePublishWPNewProduct = (wpValues: WPProductFormValues) => {
    if (!wpValues.nameEnglish.trim() && !wpValues.nameUrdu.trim()) return;

    const parsedWeight = parseInt(wpValues.sizeOrWeight, 10) || 100;
    const regular = wpValues.regularPricePkr !== undefined && wpValues.regularPricePkr > 0
      ? Number(wpValues.regularPricePkr)
      : Number(wpValues.pricePkr || 250);

    const sale = wpValues.salePricePkr !== undefined && wpValues.salePricePkr > 0
      ? Number(wpValues.salePricePkr)
      : undefined;

    const effectivePrice = sale && sale > 0 ? sale : regular;

    const created: SoapVariant = {
      id: Date.now(),
      slug: `custom-${Date.now()}`,
      nameUrdu: wpValues.nameUrdu.trim() || wpValues.nameEnglish.trim(),
      nameEnglish: wpValues.nameEnglish.trim() || wpValues.nameUrdu.trim(),
      shortBenefitUrdu: wpValues.benefitUrdu.trim() || wpValues.benefitEnglish.trim() || '100% خالص ہربل فارمولا',
      shortBenefitEnglish: wpValues.benefitEnglish.trim() || wpValues.benefitUrdu.trim() || '100% Pure Organic Herbal Formula',
      fullBenefitUrdu: wpValues.benefitUrdu.trim() || 'قدرتی جڑی بوٹیوں اور کولڈ پریسڈ تیلوں سے تیار کردہ خالص پروڈکٹ۔',
      fullBenefitEnglish: wpValues.benefitEnglish.trim() || 'Freshly handcrafted with pure organic native herbs and cold-pressed botanical oils.',
      emoji: '🌿',
      badge: wpValues.badge || '100% Pure Herbal',
      badgeUrdu: '100% خالص ہربل',
      skinTypesUrdu: ['تمام اقسام کی جلد'],
      skinTypesEnglish: ['All Skin Types'],
      keyIngredientsUrdu: ['خالص جڑی بوٹیاں اور قدرتی تیل'],
      keyIngredientsEnglish: ['Pure Botanical Extracts & Natural Oils'],
      category: wpValues.category || 'soaps',
      accentColor: primaryColor,
      bgGradient: 'from-slate-900/5 via-teal-900/5 to-transparent',
      pricePkr: effectivePrice,
      regularPricePkr: regular,
      salePricePkr: sale,
      weightGrams: parsedWeight,
      howToUseUrdu: 'روزانہ چہرے اور جسم پر استعمال کریں۔',
      howToUseEnglish: 'Apply daily over wet skin, massage gently, and rinse.',
      imageUrl: getValidProductImageUrl(wpValues.imageUrl.trim(), wpValues.category || 'soaps'),
      inStock: wpValues.stockStatus !== 'outofstock',
    };

    onAddNewProduct(created);
    showToast('نیا پروڈکٹ ویب سائٹ پر پبلش ہو گیا!');
    setActiveTab('all-products');
  };

  const navItems: {
    id: AdminTab;
    label: string;
    labelUr: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string | number;
    visible: boolean;
  }[] = [
    {
      id: 'dashboard',
      label: 'Dashboard & Orders',
      labelUr: 'ڈیش بورڈ اور آرڈرز',
      icon: BarChart3,
      badge: orders.length,
      visible: true,
    },
    {
      id: 'all-products',
      label: 'All Products',
      labelUr: 'پروڈکٹس',
      icon: Package,
      badge: unifiedProducts.length,
      visible: true,
    },
    {
      id: 'add-product',
      label: 'Add New Product',
      labelUr: 'نیا پروڈکٹ',
      icon: Plus,
      visible: canEdit,
    },
    {
      id: 'live-website',
      label: 'Website & Theme CMS',
      labelUr: 'ویب سائٹ کسٹمائزر',
      icon: Globe,
      visible: canEdit,
    },
    {
      id: 'categories',
      label: 'Categories',
      labelUr: 'کیٹیگریز',
      icon: Layers,
      badge: allCategoryOptions.length,
      visible: canEdit,
    },
    {
      id: 'brand-videos',
      label: 'Brand Videos',
      labelUr: 'برینڈ ویڈیوز',
      icon: Video,
      visible: canEdit,
    },
    {
      id: 'team',
      label: 'Team & Invites',
      labelUr: 'ٹیم اور انوائٹس',
      icon: Users,
      visible: isOwner,
    },
  ];

  const activeNavMeta =
    activeTab === 'edit-product'
      ? { label: 'Edit Product', labelUr: 'پروڈکٹ ایڈٹ' }
      : navItems.find((n) => n.id === activeTab) || navItems[0];

  const renderSidebarContent = (onSelectClose?: () => void) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        {/* Console Lockup */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#EA580C] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-amber-200" />
            </div>
            <div className="min-w-0">
              <span className="font-display text-sm font-bold text-white block truncate">
                SH Miracle
              </span>
              <span className="font-mono text-[10px] uppercase tracking-wider text-orange-300 block">
                {isOwner ? 'Owner Console' : adminRole === 'manager' ? 'Manager' : 'Viewer'}
              </span>
            </div>
          </div>

          {onSelectClose && (
            <button
              type="button"
              onClick={onSelectClose}
              className="lg:hidden w-9 h-9 rounded-lg text-orange-200 hover:bg-white/10 flex items-center justify-center cursor-pointer"
              aria-label="Close Menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const isActive =
                activeTab === item.id || (item.id === 'add-product' && activeTab === 'edit-product');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'add-product') {
                      setEditingItem(null);
                    }
                    setActiveTab(item.id);
                    if (onSelectClose) onSelectClose();
                  }}
                  className={`w-full min-h-[44px] px-3 py-2.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#EA580C] text-white font-bold shadow-xs'
                      : 'text-orange-100/80 hover:bg-white/10 hover:text-white font-medium'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-orange-300'
                      }`}
                    />
                    <div className="min-w-0">
                      <span className="text-xs block truncate">{item.label}</span>
                      <span
                        className={`text-[10px] font-urdu block truncate ${
                          isActive ? 'text-orange-100' : 'text-orange-200/70'
                        }`}
                      >
                        {item.labelUr}
                      </span>
                    </div>
                  </div>
                  {item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold tabular-nums shrink-0 ${
                        isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-orange-200'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
        </nav>
      </div>

      {/* Bottom Session Info & Sign Out */}
      <div className="p-3 border-t border-white/10 space-y-2">
        <div className="px-3 py-2 rounded-lg bg-white/5 border border-white/10">
          <span className="text-[10px] font-mono uppercase tracking-wider text-orange-200/75 block">
            Signed in ({adminRole})
          </span>
          <span className="text-xs font-mono text-white truncate block">{adminEmail}</span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-orange-100 text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors"
        >
          <span>View Storefront</span>
          <ExternalLink className="w-3.5 h-3.5 text-orange-300" />
        </button>

        {onAdminSignOut && (
          <button
            type="button"
            onClick={onAdminSignOut}
            className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-rose-400/35 text-rose-200 hover:bg-rose-500/15 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#FFF9F5] text-[#231109] flex overflow-hidden animate-in fade-in duration-200">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#2A1208] bg-obsidian-glow text-white shrink-0 border-r border-[#4A2312]">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#1C0D06]/65 backdrop-blur-xs flex"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-[#2A1208] bg-obsidian-glow text-white h-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent(() => setMobileMenuOpen(false))}
          </aside>
        </div>
      )}

      {/* Right Main Column */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Sticky Bar (h-16) */}
        <header className="h-16 bg-white border-b border-[#F0D6C4] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-10 h-10 rounded-lg border border-[#F0D6C4] text-[#231109] hover:bg-[#FFF1E6] flex items-center justify-center cursor-pointer"
              aria-label="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#9A7563]">
                <span>Console</span>
                <span>/</span>
                <span className="text-[#C2410C] font-semibold truncate">{activeNavMeta.label}</span>
              </div>
              <h1 className="font-display text-sm sm:text-base font-bold text-[#231109] truncate">
                {activeNavMeta.labelUr}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOwner && (
              confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefaults();
                      setConfirmReset(false);
                      showToast('پوری ویب سائٹ اور پروڈکٹس اصلی حالت میں بحال ہو گئے!');
                    }}
                    className="min-h-[38px] px-3 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[38px] px-2.5 rounded-lg border border-[#F0D6C4] text-[#5C3D2E] text-xs cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="hidden sm:inline-flex min-h-[38px] px-3 py-1.5 rounded-lg border border-[#F0D6C4] hover:border-rose-200 hover:bg-rose-50 text-[#5C3D2E] hover:text-rose-700 text-xs font-semibold items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )
            )}

            {canEdit && (
              <button
                type="button"
                onClick={() => {
                  showToast('تمام تبدیلیاں محفوظ ہو گئیں!');
                  setTimeout(() => onClose(), 300);
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#C2410C] hover:bg-[#9A3412] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Save & Preview</span>
                <span className="sm:hidden">Save</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 sm:w-auto sm:px-3 rounded-lg border border-[#F0D6C4] hover:bg-[#FFF1E6] text-[#5C3D2E] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              title="Close Admin Console"
            >
              <X className="w-4 h-4" />
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </header>

        {/* Mobile Quick Horizontal Tab Bar (< lg) */}
        <div className="lg:hidden bg-white border-b border-[#F0D6C4] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {navItems
            .filter((item) => item.visible)
            .map((item) => {
              const Icon = item.icon;
              const isActive =
                activeTab === item.id || (item.id === 'add-product' && activeTab === 'edit-product');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'add-product') setEditingItem(null);
                    setActiveTab(item.id);
                  }}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-[#2A1208] text-white'
                      : 'bg-[#FFF9F5] text-[#5C3D2E] border border-[#F0D6C4]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-orange-300' : 'text-[#9A7563]'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
        </div>

        {/* Main Scrollable Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {activeTab === 'dashboard' && (
              <AdminDashboardOrders
                orders={orders}
                canEdit={canEdit}
                onUpdateOrderStatus={onUpdateOrderStatus}
                onDeleteOrder={onDeleteOrder}
                showToast={showToast}
              />
            )}

            {activeTab === 'live-website' && canEdit && (
              <AdminWebsiteCmsSection
                siteConfig={siteConfig}
                updateSite={updateSite}
                primaryColor={primaryColor}
                accentColor={accentColor}
                themePresets={THEME_PRESETS}
                shopNumber={shopNumber}
                onUpdateShopNumber={onUpdateShopNumber}
                shopEmail={shopEmail}
                onUpdateShopEmail={onUpdateShopEmail}
                voiceoverScripts={voiceoverScripts}
                onUpdateVoiceoverScript={onUpdateVoiceoverScript}
                processUploadedImageFile={processUploadedImageFile}
                showToast={showToast}
                onSaveAndExit={() => {
                  showToast('تبدیلیاں محفوظ ہو گئیں!');
                  setTimeout(() => onClose(), 300);
                }}
              />
            )}

            {activeTab === 'all-products' && (
              <AdminProductsSection
                unifiedProducts={unifiedProducts}
                filteredProducts={filteredProducts}
                inStockCount={inStockCount}
                outOfStockCount={outOfStockCount}
                allCategoryOptions={allCategoryOptions}
                adminFilterTabs={adminFilterTabs}
                deptFilter={deptFilter}
                setDeptFilter={setDeptFilter}
                stockFilter={stockFilter}
                setStockFilter={setStockFilter}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                canEdit={canEdit}
                onAddNewClick={() => {
                  setEditingItem(null);
                  setActiveTab('add-product');
                }}
                onEditItemFull={(item) => {
                  setEditingItem(item);
                  setActiveTab('edit-product');
                }}
                onDirectCardImageUpload={handleDirectCardImageUpload}
                onToggleStockStatus={handleToggleStockStatus}
                onInlineProductUpdate={handleInlineProductUpdate}
                onDeleteProduct={handleDeleteUnifiedProduct}
                showToast={showToast}
              />
            )}

            {activeTab === 'edit-product' && editingItem && canEdit && (
              <WordPressProductEditor
                key={String(editingItem.id)}
                mode="edit"
                initialValues={{
                  nameEnglish: editingItem.nameEnglish,
                  nameUrdu: editingItem.nameUrdu,
                  regularPricePkr: editingItem.regularPricePkr ?? Math.round(editingItem.pricePkr * 1.25),
                  salePricePkr: editingItem.salePricePkr ?? editingItem.pricePkr,
                  pricePkr: editingItem.pricePkr,
                  category: editingItem.category,
                  benefitUrdu: editingItem.fullBenefitUrdu || editingItem.shortBenefitUrdu,
                  benefitEnglish: editingItem.fullBenefitEnglish || editingItem.shortBenefitEnglish,
                  imageUrl: editingItem.imageUrl || '',
                  sizeOrWeight: editingItem.sizeOrWeight,
                  badge: editingItem.badge,
                  tags: '100% Organic, Herbal, SH Miracle',
                  stockStatus: editingItem.inStock !== false ? 'instock' : 'outofstock',
                }}
                categories={allCategoryOptions}
                onSave={handleSaveWPProductEdit}
                onCancel={() => {
                  setEditingItem(null);
                  setActiveTab('all-products');
                }}
                onDelete={() => {
                  handleDeleteUnifiedProduct(editingItem);
                  setEditingItem(null);
                  setActiveTab('all-products');
                }}
                onAddCategory={onAddCategory}
                onUploadImageFile={(file) =>
                  processUploadedImageFile(file, `prod_${editingItem.slug || editingItem.originalId}`)
                }
                onCloseAdmin={onClose}
              />
            )}

            {activeTab === 'add-product' && canEdit && (
              <WordPressProductEditor
                key="add-new-product"
                mode="add"
                initialValues={{
                  nameEnglish: '',
                  nameUrdu: '',
                  regularPricePkr: 350,
                  salePricePkr: 250,
                  pricePkr: 250,
                  category: deptFilter !== 'all' ? deptFilter : 'soaps',
                  benefitUrdu: '',
                  benefitEnglish: '',
                  imageUrl: '',
                  sizeOrWeight: '100g Bar',
                  badge: '100% Pure Herbal',
                  tags: '100% Organic, Herbal, SH Miracle',
                  stockStatus: 'instock',
                }}
                categories={allCategoryOptions}
                onSave={handlePublishWPNewProduct}
                onCancel={() => setActiveTab('all-products')}
                onAddCategory={onAddCategory}
                onUploadImageFile={(file) =>
                  processUploadedImageFile(file, `prod_new_${Date.now()}`)
                }
                onCloseAdmin={onClose}
              />
            )}

            {activeTab === 'categories' && canEdit && (
              <AdminCategoriesSection
                allCategoryOptions={allCategoryOptions}
                unifiedProducts={unifiedProducts}
                onAddCategory={onAddCategory}
                onDeleteCategory={onDeleteCategory}
                onSelectCategoryFilter={(catId) => {
                  setDeptFilter(catId);
                  setActiveTab('all-products');
                }}
                showToast={showToast}
              />
            )}

            {activeTab === 'brand-videos' && canEdit && (
              <AdminVideosSection
                voiceoverScripts={voiceoverScripts}
                onUpdateVoiceoverScript={onUpdateVoiceoverScript}
                onUploadPartVideoFile={onUploadPartVideoFile}
                onRemovePartVideo={onRemovePartVideo}
                showToast={showToast}
              />
            )}

            {activeTab === 'team' && isOwner && (
              <AdminTeamSection
                adminToken={adminToken}
                adminEmail={adminEmail}
                teamMembers={teamMembers}
                setTeamMembers={setTeamMembers}
                teamOwnerInfo={teamOwnerInfo}
                teamLoading={teamLoading}
                teamError={teamError}
                setTeamError={setTeamError}
                onUpdateOwnerSession={onUpdateOwnerSession}
                showToast={showToast}
              />
            )}
          </div>
        </main>
      </div>

      {/* Clean Toast Banner */}
      {savedSuccessMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#2A1208] text-white px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-xl border border-orange-400/50 animate-in fade-in duration-200">
          <CheckCircle2 className="w-4 h-4 text-orange-300 shrink-0" />
          <span>{savedSuccessMsg}</span>
        </div>
      )}
    </div>
  );
};
