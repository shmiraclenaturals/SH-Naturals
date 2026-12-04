import React, { useState } from 'react';
import { SiteConfig } from '../../data/siteConfig';
import { VoiceoverScript } from '../../data/shMiracleProducts';
import {
  Camera,
  RotateCcw,
  PhoneCall,
  Mail,
  MapPin,
  Truck,
  ShieldCheck,
  RefreshCw,
  Save,
  Palette,
  Layout,
  Sparkles,
  FileText,
} from 'lucide-react';
import { BRAND_LOGO_PRESETS, LOCKED_BRAND_LOGO_IMAGE } from '../../utils/productImages';
import { getStoreWhatsAppLines } from '../../utils/whatsapp';
import { getSocialProfiles, SocialPlatformIcon } from '../../utils/socialLinks';
import { ExternalLink } from 'lucide-react';

interface AdminWebsiteCmsSectionProps {
  siteConfig: SiteConfig;
  updateSite: (patch: Partial<SiteConfig>) => void;
  primaryColor: string;
  accentColor: string;
  themePresets: { name: string; primary: string; accent: string }[];
  shopNumber: string;
  onUpdateShopNumber?: (num: string) => void;
  shopEmail: string;
  onUpdateShopEmail?: (email: string) => void;
  voiceoverScripts: VoiceoverScript[];
  onUpdateVoiceoverScript?: (updatedScript: VoiceoverScript) => void;
  processUploadedImageFile: (file: File, keyHint?: string) => Promise<string>;
  showToast: (msg: string) => void;
  onSaveAndExit: () => void;
}

type CmsSubTab = 'branding' | 'hero-promos' | 'banners-trust' | 'footer';

export const AdminWebsiteCmsSection: React.FC<AdminWebsiteCmsSectionProps> = ({
  siteConfig,
  updateSite,
  primaryColor,
  accentColor,
  themePresets,
  shopNumber,
  onUpdateShopNumber,
  shopEmail,
  onUpdateShopEmail,
  processUploadedImageFile,
  showToast,
  onSaveAndExit,
}) => {
  const [cmsTab, setCmsTab] = useState<CmsSubTab>('branding');

  const subTabs: { id: CmsSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'branding', label: 'Brand, Logo & Theme', icon: Palette },
    { id: 'hero-promos', label: 'Hero & Promo Cards', icon: Layout },
    { id: 'banners-trust', label: 'Trust Badges & Mid Banners', icon: Sparkles },
    { id: 'footer', label: 'Footer, Social & Contact', icon: FileText },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Top CMS Section Switcher */}
      <div className="bg-white rounded-xl border border-[#F0D6C4] p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#231109]">
            ویب سائٹ کسٹمائزر (Website & Theme CMS)
          </h2>
          <p className="text-xs text-[#5C3D2E] mt-0.5">
            لوگو، کلر تھیم، ہیرو بینر، آفر کارڈز اور فوٹر نمبر یہاں سے براہِ راست تبدیل کریں
          </p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-[#FFF9F5] p-1 rounded-xl border border-[#F0D6C4]">
          {subTabs.map((t) => {
            const Icon = t.icon;
            const active = cmsTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setCmsTab(t.id)}
                className={`min-h-[38px] px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  active ? 'bg-[#231109] text-white' : 'text-[#5C3D2E] hover:text-[#231109]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#EA580C]' : 'text-[#5C3D2E]'}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: BRAND, LOGO & THEME */}
      {cmsTab === 'branding' && (
        <div className="space-y-6">
          {/* Theme Color Picker */}
          <div className="bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-[#231109]">
                  Theme Color Presets (ویب سائٹ تھیم کلر)
                </h3>
                <p className="text-xs text-[#5C3D2E]">ایک کلک میں پوری ویب سائٹ کا پرائمری اور ایکسنٹ رنگ منتخب کریں</p>
              </div>
              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold cursor-pointer">
                <span>Custom Primary:</span>
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => updateSite({ primaryColor: e.target.value })}
                  className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {themePresets.map((preset) => {
                const isSelected = primaryColor.toLowerCase() === preset.primary.toLowerCase();
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      updateSite({ primaryColor: preset.primary, accentColor: preset.accent });
                      showToast(`ویب سائٹ کا تھیم "${preset.name}" سیٹ ہو گیا!`);
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                      isSelected
                        ? 'border-[#EA580C] bg-[#EA580C]/5 ring-1 ring-[#EA580C]'
                        : 'border-[#F0D6C4] bg-white hover:border-[#E6C4AE]'
                    }`}
                  >
                    <div className="flex -space-x-1.5 shrink-0">
                      <span
                        className="w-5 h-5 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: preset.primary }}
                      />
                      <span
                        className="w-5 h-5 rounded-full border border-white shadow-xs"
                        style={{ backgroundColor: preset.accent }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-[#231109] leading-snug">{preset.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Store Identity & Logo Studio */}
          <div className="bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-5">
            <h3 className="font-display text-sm font-bold text-[#231109] border-b border-[#F5E2D4] pb-3">
              Store Name, Logo & Top Announcement Bar
            </h3>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Logo Box + Upload */}
              <div className="lg:col-span-4 bg-[#FFF9F5] border border-[#F0D6C4] rounded-xl p-5 flex flex-col items-center justify-center space-y-4">
                <div
                  className={`${
                    siteConfig.logoSize === 'sm'
                      ? 'w-14 h-14'
                      : siteConfig.logoSize === 'lg'
                      ? 'w-24 h-24'
                      : 'w-20 h-20'
                  } ${
                    siteConfig.logoShape === 'circle'
                      ? 'rounded-full'
                      : siteConfig.logoShape === 'square'
                      ? 'rounded-none'
                      : 'rounded-2xl'
                  } flex items-center justify-center text-white font-bold overflow-hidden border border-[#F0D6C4] shadow-xs`}
                  style={{ backgroundColor: siteConfig.logoBgColor || primaryColor }}
                >
                  {siteConfig.logoDisplayMode === 'text' ? (
                    <span className="text-xl font-serif font-black" style={{ color: accentColor }}>
                      {siteConfig.logoText || 'SH'}
                    </span>
                  ) : (
                    <img
                      src={
                        siteConfig.logoImageUrl &&
                        !siteConfig.logoImageUrl.startsWith('idb://') &&
                        !siteConfig.logoImageUrl.startsWith('blob:')
                          ? siteConfig.logoImageUrl
                          : LOCKED_BRAND_LOGO_IMAGE
                      }
                      alt="Brand Logo"
                      onError={(e) => {
                        if (e.currentTarget.src !== LOCKED_BRAND_LOGO_IMAGE) {
                          e.currentTarget.src = LOCKED_BRAND_LOGO_IMAGE;
                        }
                      }}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="flex items-center gap-2 w-full">
                  <label className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[#2A1208] hover:bg-[#3B190B] text-white font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer">
                    <Camera className="w-3.5 h-3.5 text-orange-300" />
                    <span>Upload Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const savedUrl = await processUploadedImageFile(file, 'site_logo');
                        updateSite({ logoImageUrl: savedUrl, logoDisplayMode: 'image' });
                        showToast('نیا لوگو اپلوڈ ہو گیا!');
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      updateSite({
                        logoImageUrl: LOCKED_BRAND_LOGO_IMAGE,
                        logoDisplayMode: 'image',
                        logoShape: 'rounded',
                        logoSize: 'md',
                        logoText: 'SH',
                        logoSubBadgeText: 'e',
                        logoBgColor: '#9A3412',
                      });
                      showToast('لوگو اصلی حالت میں بحال ہو گیا!');
                    }}
                    className="min-h-[40px] px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white hover:bg-[#FFF9F5] text-[#5C3D2E] text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  {BRAND_LOGO_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        updateSite({ logoImageUrl: preset.url, logoDisplayMode: 'image' });
                        showToast(`لوگو "${preset.name}" منتخب ہو گیا!`);
                      }}
                      title={preset.name}
                      className={`w-8 h-8 rounded-lg overflow-hidden border cursor-pointer ${
                        siteConfig.logoImageUrl === preset.url
                          ? 'border-[#EA580C] ring-2 ring-[#EA580C]/30'
                          : 'border-[#E6C4AE]'
                      }`}
                    >
                      <img src={preset.url} alt={preset.name} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Store Fields & Logo Controls */}
              <div className="lg:col-span-8 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                      Store Name (ویب سائٹ کا نام)
                    </label>
                    <input
                      type="text"
                      value={siteConfig.storeName}
                      onChange={(e) => updateSite({ storeName: e.target.value })}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-sm font-bold text-[#231109] focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                      Store Tagline (سب ٹائٹل)
                    </label>
                    <input
                      type="text"
                      value={siteConfig.storeTaglineEn}
                      onChange={(e) =>
                        updateSite({
                          storeTaglineEn: e.target.value,
                          storeTaglineUr: e.target.value,
                        })
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] focus:bg-white text-xs font-medium text-[#231109] focus:outline-none focus:border-[#EA580C]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                      Top Announcement Bar Text
                    </label>
                    <input
                      type="text"
                      value={siteConfig.topBarAnnouncementEn}
                      onChange={(e) =>
                        updateSite({
                          topBarAnnouncementEn: e.target.value,
                          topBarAnnouncementUr: e.target.value,
                        })
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                      Delivery Location Text
                    </label>
                    <input
                      type="text"
                      value={siteConfig.deliveryLocationTextEn}
                      onChange={(e) =>
                        updateSite({
                          deliveryLocationTextEn: e.target.value,
                          deliveryLocationTextUr: e.target.value,
                        })
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                    Custom Logo URL
                  </label>
                  <input
                    type="text"
                    value={
                      siteConfig.logoImageUrl?.startsWith('data:image/svg+xml')
                        ? ''
                        : siteConfig.logoImageUrl || ''
                    }
                    onChange={(e) =>
                      updateSite({
                        logoImageUrl: e.target.value.trim() || LOCKED_BRAND_LOGO_IMAGE,
                        logoDisplayMode: 'image',
                      })
                    }
                    placeholder="https://... or /uploads/..."
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-mono"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                  <div className="inline-flex bg-[#FFF9F5] border border-[#F0D6C4] rounded-lg p-1">
                    <button
                      type="button"
                      onClick={() => updateSite({ logoDisplayMode: 'image' })}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                        siteConfig.logoDisplayMode !== 'text' ? 'bg-[#231109] text-white' : 'text-[#5C3D2E]'
                      }`}
                    >
                      Image
                    </button>
                    <button
                      type="button"
                      onClick={() => updateSite({ logoDisplayMode: 'text' })}
                      className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                        siteConfig.logoDisplayMode === 'text' ? 'bg-[#231109] text-white' : 'text-[#5C3D2E]'
                      }`}
                    >
                      Monogram
                    </button>
                  </div>

                  <div className="inline-flex bg-[#FFF9F5] border border-[#F0D6C4] rounded-lg p-1">
                    {(['rounded', 'circle', 'square'] as const).map((shape) => (
                      <button
                        key={shape}
                        type="button"
                        onClick={() => updateSite({ logoShape: shape })}
                        className={`px-2.5 py-1 rounded-md font-semibold capitalize cursor-pointer ${
                          (siteConfig.logoShape || 'rounded') === shape ? 'bg-[#231109] text-white' : 'text-[#5C3D2E]'
                        }`}
                      >
                        {shape}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex bg-[#FFF9F5] border border-[#F0D6C4] rounded-lg p-1">
                    {(['sm', 'md', 'lg'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => updateSite({ logoSize: sz })}
                        className={`px-2.5 py-1 rounded-md font-semibold uppercase cursor-pointer ${
                          (siteConfig.logoSize || 'md') === sz ? 'bg-[#231109] text-white' : 'text-[#5C3D2E]'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex items-center gap-1.5 bg-[#FFF9F5] border border-[#F0D6C4] rounded-lg px-2.5 py-1 cursor-pointer">
                    <span className="text-[#5C3D2E] font-semibold">Logo BG</span>
                    <input
                      type="color"
                      value={siteConfig.logoBgColor || primaryColor}
                      onChange={(e) => updateSite({ logoBgColor: e.target.value })}
                      className="w-5 h-5 border-0 bg-transparent cursor-pointer"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: HERO & PROMOS */}
      {cmsTab === 'hero-promos' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5E2D4] pb-4">
              <div>
                <h3 className="font-display text-sm font-bold text-[#231109]">
                  Main Hero Banner (ہیرو بینر)
                </h3>
                <p className="text-xs text-[#5C3D2E]">اسٹور کے فرنٹ پیج کی بڑی سرخی اور بیک گراؤنڈ امیج</p>
              </div>
              <label className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-bold text-xs flex items-center gap-2 cursor-pointer transition-colors">
                <Camera className="w-4 h-4" />
                <span>Upload Hero Image</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const savedUrl = await processUploadedImageFile(file, 'site_hero');
                    updateSite({ heroBgImageUrl: savedUrl });
                    showToast('ہیرو بینر کی تصویر اپڈیٹ ہو گئی!');
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-4 space-y-3">
                <div className="h-36 sm:h-40 rounded-xl overflow-hidden border border-[#F0D6C4] bg-[#231109] p-1.5 flex items-center justify-center">
                  <img
                    src={siteConfig.heroBgImageUrl}
                    alt="Hero preview"
                    className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-[#5C3D2E] block mb-1">Hero Badge</label>
                  <input
                    type="text"
                    value={siteConfig.heroBadgeEn}
                    onChange={(e) =>
                      updateSite({ heroBadgeEn: e.target.value, heroBadgeUr: e.target.value })
                    }
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="lg:col-span-8 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#5C3D2E] block mb-1">Hero Headline</label>
                  <textarea
                    rows={2}
                    value={siteConfig.heroTitleEn}
                    onChange={(e) =>
                      updateSite({ heroTitleEn: e.target.value, heroTitleUr: e.target.value })
                    }
                    className="w-full p-3 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-sm font-bold text-[#231109]"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#5C3D2E] block mb-1">Hero Subtitle</label>
                  <textarea
                    rows={2}
                    value={siteConfig.heroSubtitleEn}
                    onChange={(e) =>
                      updateSite({ heroSubtitleEn: e.target.value, heroSubtitleUr: e.target.value })
                    }
                    className="w-full p-3 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs text-[#5C3D2E]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-[#5C3D2E] block mb-1">Primary Button Label</label>
                    <input
                      type="text"
                      value={siteConfig.heroPrimaryBtnEn}
                      onChange={(e) =>
                        updateSite({
                          heroPrimaryBtnEn: e.target.value,
                          heroPrimaryBtnUr: e.target.value,
                        })
                      }
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#5C3D2E] block mb-1">Soaps Catalog Heading</label>
                    <input
                      type="text"
                      value={siteConfig.soapsSectionHeadingEn}
                      onChange={(e) =>
                        updateSite({
                          soapsSectionHeadingEn: e.target.value,
                          soapsSectionHeadingUr: e.target.value,
                        })
                      }
                      className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Side Promo Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {([
              { key: 'topRightPromo' as const, title: 'Featured Offer Card 1' },
              { key: 'bottomRightPromo' as const, title: 'Featured Offer Card 2' },
            ]).map((card) => {
              const promo = siteConfig[card.key];
              return (
                <div key={card.key} className="bg-white rounded-xl border border-[#F0D6C4] p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#F5E2D4] pb-3 gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {promo.imageUrl && (
                        <div className="w-11 h-11 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] p-1 flex items-center justify-center shrink-0 overflow-hidden">
                          <img
                            src={promo.imageUrl}
                            alt={card.title}
                            className="max-w-full max-h-full w-auto h-auto object-contain rounded"
                          />
                        </div>
                      )}
                      <h4 className="font-display text-sm font-bold text-[#231109] truncate">{card.title}</h4>
                    </div>
                    <label className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#231109] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0">
                      <Camera className="w-3.5 h-3.5 text-[#EA580C]" />
                      <span>Photo</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const dataUrl = await processUploadedImageFile(file, `site_${card.key}`);
                          updateSite({ [card.key]: { ...promo, imageUrl: dataUrl } });
                          showToast('سائیڈ کارڈ کی تصویر اپڈیٹ ہو گئی!');
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={promo.badgeEn}
                      onChange={(e) =>
                        updateSite({ [card.key]: { ...promo, badgeEn: e.target.value, badgeUr: e.target.value } })
                      }
                      placeholder="Badge"
                      className="px-3 py-2 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={promo.priceText}
                      onChange={(e) =>
                        updateSite({ [card.key]: { ...promo, priceText: e.target.value } })
                      }
                      placeholder="Price tag"
                      className="px-3 py-2 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-mono font-bold"
                    />
                  </div>
                  <input
                    type="text"
                    value={promo.titleEn}
                    onChange={(e) =>
                      updateSite({ [card.key]: { ...promo, titleEn: e.target.value, titleUr: e.target.value } })
                    }
                    placeholder="Title"
                    className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-bold"
                  />
                  <input
                    type="text"
                    value={promo.subtitleEn}
                    onChange={(e) =>
                      updateSite({ [card.key]: { ...promo, subtitleEn: e.target.value, subtitleUr: e.target.value } })
                    }
                    placeholder="Subtitle"
                    className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-[#FFF9F5] text-xs"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: TRUST BADGES & MID BANNERS */}
      {cmsTab === 'banners-trust' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-[#231109]">
              4 Service Guarantee Badges
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {siteConfig.trustBadges.map((badge, idx) => (
                <div key={idx} className="p-3.5 rounded-xl bg-[#FFF9F5] border border-[#F0D6C4] space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-[#231109] text-[#EA580C] flex items-center justify-center">
                    {idx === 0 ? (
                      <Truck className="w-4 h-4" />
                    ) : idx === 1 ? (
                      <ShieldCheck className="w-4 h-4" />
                    ) : idx === 2 ? (
                      <RefreshCw className="w-4 h-4" />
                    ) : (
                      <PhoneCall className="w-4 h-4" />
                    )}
                  </div>
                  <input
                    type="text"
                    value={badge.titleEn}
                    onChange={(e) => {
                      const updated = [...siteConfig.trustBadges] as typeof siteConfig.trustBadges;
                      updated[idx] = { ...updated[idx], titleEn: e.target.value, titleUr: e.target.value };
                      updateSite({ trustBadges: updated });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#F0D6C4] bg-white font-bold text-xs text-[#231109]"
                  />
                  <input
                    type="text"
                    value={badge.subtitle}
                    onChange={(e) => {
                      const updated = [...siteConfig.trustBadges] as typeof siteConfig.trustBadges;
                      updated[idx] = { ...updated[idx], subtitle: e.target.value };
                      updateSite({ trustBadges: updated });
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-[#F0D6C4] bg-white text-[11px] text-[#5C3D2E]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-4">
            <h3 className="font-display text-sm font-bold text-[#231109]">
              3 Mid-Page Promotional Banners
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {siteConfig.midBanners.map((banner, idx) => (
                <div key={idx} className="p-4 rounded-xl bg-[#FFF9F5] border border-[#F0D6C4] space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-mono font-bold text-[#5C3D2E]">BANNER 0{idx + 1}</span>
                    <input
                      type="text"
                      value={banner.badge}
                      onChange={(e) => {
                        const updated = [...siteConfig.midBanners] as typeof siteConfig.midBanners;
                        updated[idx] = { ...updated[idx], badge: e.target.value };
                        updateSite({ midBanners: updated });
                      }}
                      className="w-28 px-2 py-1 rounded border border-[#F0D6C4] bg-white text-[11px] font-bold"
                    />
                  </div>
                  <input
                    type="text"
                    value={banner.title}
                    onChange={(e) => {
                      const updated = [...siteConfig.midBanners] as typeof siteConfig.midBanners;
                      updated[idx] = { ...updated[idx], title: e.target.value };
                      updateSite({ midBanners: updated });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#F0D6C4] bg-white text-xs font-bold text-[#231109]"
                  />
                  <input
                    type="text"
                    value={banner.subtitle}
                    onChange={(e) => {
                      const updated = [...siteConfig.midBanners] as typeof siteConfig.midBanners;
                      updated[idx] = { ...updated[idx], subtitle: e.target.value };
                      updateSite({ midBanners: updated });
                    }}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-white text-xs text-[#5C3D2E]"
                  />
                  <input
                    type="text"
                    value={banner.priceText}
                    onChange={(e) => {
                      const updated = [...siteConfig.midBanners] as typeof siteConfig.midBanners;
                      updated[idx] = { ...updated[idx], priceText: e.target.value };
                      updateSite({ midBanners: updated });
                    }}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#F0D6C4] bg-white text-xs font-mono font-bold text-[#C2410C]"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: FOOTER & CONTACT */}
      {cmsTab === 'footer' && (
        <div className="bg-white rounded-xl border border-[#F0D6C4] p-5 sm:p-6 space-y-5">
          <h3 className="font-display text-sm font-bold text-[#231109] border-b border-[#F5E2D4] pb-3">
            Footer Contact, Store Address & Copyright
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                Primary WhatsApp Helpline Number
              </label>
              <div className="relative">
                <PhoneCall className="w-4 h-4 text-[#EA580C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={shopNumber}
                  onChange={(e) => onUpdateShopNumber && onUpdateShopNumber(e.target.value)}
                  className="w-full min-h-[42px] pl-10 pr-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] font-mono text-sm font-bold"
                />
              </div>
              <p className="text-[11px] text-[#5C3D2E] mt-1.5">
                Active Store Lines:{' '}
                <span className="font-mono font-semibold text-[#C2410C]">
                  {getStoreWhatsAppLines(shopNumber)
                    .map((l) => l.display)
                    .join(' & ')}
                </span>
              </p>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                Official Store Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#EA580C] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={shopEmail}
                  onChange={(e) => onUpdateShopEmail && onUpdateShopEmail(e.target.value)}
                  className="w-full min-h-[42px] pl-10 pr-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] font-mono text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                Footer Top Banner Headline
              </label>
              <input
                type="text"
                value={siteConfig.footerBannerTitleEn}
                onChange={(e) =>
                  updateSite({
                    footerBannerTitleEn: e.target.value,
                    footerBannerTitleUr: e.target.value,
                  })
                }
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs font-semibold"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                Dispatch Location & Hours
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#5C3D2E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={siteConfig.footerAddress}
                  onChange={(e) => updateSite({ footerAddress: e.target.value })}
                  className="w-full min-h-[42px] pl-10 pr-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                Footer Brand Description
              </label>
              <textarea
                rows={3}
                value={siteConfig.footerAboutEn}
                onChange={(e) =>
                  updateSite({
                    footerAboutEn: e.target.value,
                    footerAboutUr: e.target.value,
                  })
                }
                className="w-full p-3 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs text-[#5C3D2E]"
              />
            </div>

            {/* Official Social Media Accounts (TikTok, Instagram, Facebook) */}
            <div className="md:col-span-2 bg-[#FFF9F5] rounded-xl border border-[#F0D6C4] p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0D6C4] pb-3">
                <div>
                  <h4 className="font-display text-sm font-bold text-[#231109]">
                    Official Social Media Accounts (سوشل میڈیا لنکس)
                  </h4>
                  <p className="text-[11px] text-[#5C3D2E] mt-0.5">
                    اپنا TikTok، Instagram اور Facebook لنک یا @username درج کریں — ویب سائٹ کے تمام بٹن خودکار اپڈیٹ ہو جائیں گے
                  </p>
                </div>
                <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-[#231109] text-[#EA580C]">
                  3 Channels Connected
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {getSocialProfiles(siteConfig).map((profile) => {
                  const fieldKey =
                    profile.id === 'tiktok'
                      ? 'tiktokUrl'
                      : profile.id === 'instagram'
                      ? 'instagramUrl'
                      : 'facebookUrl';
                  const placeholder =
                    profile.id === 'tiktok'
                      ? 'https://www.tiktok.com/@shmiraclenaturals'
                      : profile.id === 'instagram'
                      ? 'https://www.instagram.com/shmiraclenaturals'
                      : 'https://www.facebook.com/shmiraclenaturals';

                  return (
                    <div key={profile.id} className="bg-white rounded-xl border border-[#F0D6C4] p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-7 h-7 rounded-lg flex items-center justify-center ${profile.badgeClass}`}>
                            <SocialPlatformIcon platform={profile.id} className="w-3.5 h-3.5" />
                          </span>
                          <span className="text-xs font-bold text-[#231109]">
                            {profile.labelEn} ({profile.labelUr})
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            profile.isConfigured
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-[#FFF1E6] text-[#5C3D2E]'
                          }`}
                        >
                          {profile.isConfigured ? 'Linked ✓' : 'Default'}
                        </span>
                      </div>

                      <input
                        type="text"
                        value={siteConfig[fieldKey] || ''}
                        onChange={(e) => updateSite({ [fieldKey]: e.target.value })}
                        placeholder={placeholder}
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-[#F0D6C4] focus:border-[#EA580C] focus:outline-none bg-[#FFF9F5] text-xs font-mono text-[#231109]"
                      />

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#5C3D2E] truncate max-w-[160px] font-mono">
                          {profile.href}
                        </span>
                        <a
                          href={profile.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-[#C2410C] hover:text-[#231109] shrink-0"
                        >
                          <span>Test</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#5C3D2E] block mb-1.5">
                Copyright Notice
              </label>
              <input
                type="text"
                value={siteConfig.footerCopyright}
                onChange={(e) => updateSite({ footerCopyright: e.target.value })}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#F0D6C4] bg-[#FFF9F5] text-xs"
              />
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={onSaveAndExit}
                className="w-full min-h-[42px] rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>تبدیلیاں محفوظ کریں اور سٹور دیکھیں</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
