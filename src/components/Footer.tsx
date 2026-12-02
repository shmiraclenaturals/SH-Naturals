import React from 'react';
import { Mail, Phone, MessageCircle, ArrowUp, MapPin, Clock } from 'lucide-react';
import { CurrentPageView } from './Navbar';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import { LOCKED_BRAND_LOGO_IMAGE } from '../utils/productImages';

import {
  buildWhatsAppUrl,
  getStoreWhatsAppLines,
  PRIMARY_WHATSAPP_NUMBER,
} from '../utils/whatsapp';
import { getSocialProfiles, SocialPlatformIcon } from '../utils/socialLinks';

interface FooterProps {
  shopPhone?: string;
  shopEmail?: string;
  onOpenAdmin?: () => void;
  langMode?: 'ur' | 'en' | 'bi';
  onNavigateView?: (view: CurrentPageView) => void;
  siteConfig?: SiteConfig;
}

export const Footer: React.FC<FooterProps> = ({
  shopPhone = PRIMARY_WHATSAPP_NUMBER,
  shopEmail = 'sufinatural1@gmail.com',
  onOpenAdmin,
  langMode = 'en',
  onNavigateView,
  siteConfig = DEFAULT_SITE_CONFIG,
}) => {
  const whatsappLines = getStoreWhatsAppLines(shopPhone);
  const socialProfiles = getSocialProfiles(siteConfig);
  const isUrdu = langMode === 'ur';

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const rawLogo = siteConfig.logoImageUrl?.trim();
  const footerLogoUrl =
    rawLogo && !rawLogo.startsWith('idb://') && !rawLogo.startsWith('blob:')
      ? rawLogo
      : LOCKED_BRAND_LOGO_IMAGE;

  return (
    <footer className="bg-white border-t border-[#D8EAE0] text-[#3B574D]">
      {/* 1. LOGO-MATCHED FOREST EMERALD & GOLD CONSULTATION CTA BAND */}
      <div className="bg-[#052E24] bg-obsidian-glow text-white py-8 sm:py-10 px-4 sm:px-6 lg:px-8 border-b border-[#0E543E]">
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <span className="text-xs font-bold tracking-wide text-amber-300 block">
              {isUrdu ? siteConfig.footerBannerTagUr : siteConfig.footerBannerTagEn}
            </span>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-white">
              {isUrdu ? siteConfig.footerBannerTitleUr : siteConfig.footerBannerTitleEn}
            </h3>
            <p className="text-xs sm:text-sm text-emerald-100/85">
              {isUrdu ? siteConfig.footerBannerSubUr : siteConfig.footerBannerSubEn}
            </p>
          </div>

          <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {whatsappLines.map((line, index) => (
              <a
                key={line.intl}
                href={buildWhatsAppUrl(
                  line.raw,
                  'Hello! I want to place an order on SH Miracle Naturals.'
                )}
                target="_blank"
                rel="noreferrer"
                className={`min-h-[48px] px-5 py-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                  index === 0
                    ? 'bg-brand bg-brand-hover text-white border border-amber-300/35'
                    : 'bg-white/10 hover:bg-white text-white hover:text-[#052E24] border border-amber-300/30'
                }`}
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span className="font-mono tabular-nums">
                  {isUrdu ? `آرڈر: ${line.display}` : `WhatsApp: ${line.display}`}
                </span>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* 2. BOTANICAL STUDIO WHITE MULTI-COLUMN DIRECTORY */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-8">
          {/* Store Brand & Contact */}
          <div className="col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden shrink-0 border border-amber-400/40 shadow-2xs"
                style={{ backgroundColor: siteConfig.logoBgColor || '#064E3B' }}
              >
                <img
                  src={footerLogoUrl}
                  alt={siteConfig.storeName}
                  onError={(e) => {
                    if (e.currentTarget.src !== LOCKED_BRAND_LOGO_IMAGE) {
                      e.currentTarget.src = LOCKED_BRAND_LOGO_IMAGE;
                    }
                  }}
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <span className="font-display text-lg font-bold tracking-tight text-[#07271D] leading-none block">
                  {siteConfig.storeName}
                </span>
                <span className="block text-[11px] font-semibold text-brand mt-0.5">
                  {isUrdu ? siteConfig.storeTaglineUr : siteConfig.storeTaglineEn}
                </span>
              </div>
            </div>

            <p className="text-xs text-[#3B574D] leading-relaxed max-w-sm">
              {isUrdu ? siteConfig.footerAboutUr : siteConfig.footerAboutEn}
            </p>

            <div className="space-y-2 pt-1 text-xs text-[#1E4235]">
              <div className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-brand shrink-0 mt-0.5" />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>Hotline:</span>
                  {whatsappLines.map((line) => (
                    <a
                      key={line.intl}
                      href={buildWhatsAppUrl(line.raw)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#07271D] hover:text-brand font-mono font-bold tabular-nums underline decoration-[#B5D4C3] underline-offset-2"
                    >
                      {line.display}
                    </a>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-brand shrink-0" />
                <span className="break-all">
                  Email: <strong className="text-[#07271D] font-mono">{shopEmail}</strong>
                </span>
              </div>
              <div className="flex items-center gap-2.5">
                <MapPin className="w-4 h-4 text-brand shrink-0" />
                <span>{siteConfig.footerAddress}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-brand shrink-0" />
                <span>Hours: {siteConfig.footerHours}</span>
              </div>
            </div>

            {/* Official Social Media Buttons (TikTok, Instagram, Facebook) */}
            <div className="pt-2 space-y-2">
              <span className="block text-[11px] font-bold text-[#4E6B60]">
                {isUrdu ? 'ہمارے آفیشل سوشل میڈیا اکاؤنٹس' : 'Follow Us on Social Media'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {socialProfiles.map((profile) => (
                  <a
                    key={profile.id}
                    href={profile.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all shadow-2xs ${profile.btnClass}`}
                  >
                    <SocialPlatformIcon platform={profile.id} className="w-4 h-4 shrink-0" />
                    <span>{isUrdu ? profile.labelUr : profile.labelEn}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Useful Links */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-bold text-[#07271D]">
              {isUrdu ? 'اہم صفحات' : 'Pages'}
            </h4>
            <ul className="space-y-2 text-xs text-[#3B574D] font-medium">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateView && onNavigateView('home');
                    scrollToTop();
                  }}
                  className="hover:text-brand transition-colors cursor-pointer py-1"
                >
                  {isUrdu ? 'ہوم پیج' : 'Home Page'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateView && onNavigateView('products');
                    scrollToTop();
                  }}
                  className="hover:text-brand transition-colors cursor-pointer py-1"
                >
                  {isUrdu ? 'تمام مصنوعات' : 'Full Catalog (28)'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateView && onNavigateView('about');
                    scrollToTop();
                  }}
                  className="hover:text-brand transition-colors cursor-pointer py-1"
                >
                  {isUrdu ? 'ہمارے بارے میں' : 'About & Craft'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateView && onNavigateView('service');
                    scrollToTop();
                  }}
                  className="hover:text-brand transition-colors cursor-pointer py-1"
                >
                  {isUrdu ? 'کسٹمر سروس' : 'Customer Care'}
                </button>
              </li>
            </ul>
          </div>

          {/* Shop Categories */}
          <div className="space-y-3">
            <h4 className="font-display text-sm font-bold text-[#07271D]">
              {isUrdu ? 'شعبہ جات' : 'Collections'}
            </h4>
            <ul className="space-y-2 text-xs text-[#3B574D] font-medium">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateView && onNavigateView('products');
                    scrollToTop();
                  }}
                  className="hover:text-brand transition-colors cursor-pointer py-1 text-left"
                >
                  {isUrdu ? 'ہربل صابن (20)' : 'Organic Soaps (20)'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateView && onNavigateView('products');
                    scrollToTop();
                  }}
                  className="hover:text-brand transition-colors cursor-pointer py-1 text-left"
                >
                  {isUrdu ? '18 جڑی بوٹیوں والا شیمپو' : '18-Herbs Shampoo'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateView && onNavigateView('products');
                    scrollToTop();
                  }}
                  className="hover:text-brand transition-colors cursor-pointer py-1 text-left"
                >
                  {isUrdu ? 'میریکل ہیئر آئل' : 'Miracle Hair Oil'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onNavigateView && onNavigateView('products');
                    scrollToTop();
                  }}
                  className="hover:text-brand transition-colors cursor-pointer py-1 text-left"
                >
                  {isUrdu ? 'خالص عرق گلاب' : 'Distilled Rose Water'}
                </button>
              </li>
            </ul>
          </div>

          {/* Payment & Shipping */}
          <div className="col-span-2 lg:col-span-1 space-y-3">
            <h4 className="font-display text-sm font-bold text-[#07271D]">
              {isUrdu ? 'ادائیگی اور ڈیلیوری' : 'Shipping & COD'}
            </h4>
            <p className="text-xs text-[#3B574D] leading-relaxed">
              Cash on Delivery (COD) nationwide across Pakistan, plus EasyPaisa, JazzCash & Bank Transfer.
            </p>
          </div>
        </div>
      </div>

      {/* 3. BOTTOM COPYRIGHT & PLAIN ADMIN ENTRY */}
      <div className="bg-[#F4FAF6] border-t border-[#D8EAE0] pt-4 pb-24 md:pb-4 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#4E6B60]">
          <p>{siteConfig.footerCopyright}</p>

          <div className="flex items-center gap-4">
            {onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="text-xs text-[#4E6B60] hover:text-[#07271D] transition-colors cursor-pointer font-normal min-h-[36px] px-2"
              >
                {isUrdu ? 'ایڈمن پینل' : 'Admin Panel'}
              </button>
            )}

            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-[#052E24] text-[#07271D] hover:text-white border border-[#CDE3D7] font-bold text-xs transition-colors cursor-pointer"
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span>{isUrdu ? 'اوپر جائیں' : 'Top'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
