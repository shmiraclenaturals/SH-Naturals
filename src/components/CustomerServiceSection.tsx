import React, { useState } from 'react';
import {
  Headphones,
  Truck,
  MessageCircle,
  Phone,
  Mail,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from 'lucide-react';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import {
  buildWhatsAppUrl,
  getStoreWhatsAppLines,
  PRIMARY_WHATSAPP_NUMBER,
} from '../utils/whatsapp';
import { getSocialProfiles, SocialPlatformIcon } from '../utils/socialLinks';

interface CustomerServiceSectionProps {
  langMode?: 'ur' | 'en' | 'bi';
  shopNumber?: string;
  shopEmail?: string;
  onNavigateToShop: () => void;
  siteConfig?: SiteConfig;
}

export const CustomerServiceSection: React.FC<CustomerServiceSectionProps> = ({
  langMode = 'en',
  shopNumber = PRIMARY_WHATSAPP_NUMBER,
  shopEmail = 'sufinatural1@gmail.com',
  siteConfig = DEFAULT_SITE_CONFIG,
}) => {
  const isUrdu = langMode === 'ur';
  const whatsappLines = getStoreWhatsAppLines(shopNumber);
  const socialProfiles = getSocialProfiles(siteConfig);

  const [inquirerName, setInquirerName] = useState('');
  const [inquirerPhone, setInquirerPhone] = useState('');
  const [inquiryTopic] = useState('Order Tracking / Help');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquirySent, setInquirySent] = useState(false);

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const faqs = siteConfig.faqs && siteConfig.faqs.length > 0 ? siteConfig.faqs : DEFAULT_SITE_CONFIG.faqs;

  const whatsappInquiryUrl = (targetPhone: string) => {
    let msg = `*SH Miracle Naturals - Customer Support*\n----------------------------------\n`;
    msg += `Name: ${inquirerName || 'Customer'}\n`;
    if (inquirerPhone) msg += `Phone: ${inquirerPhone}\n`;
    msg += `Topic: ${inquiryTopic}\n`;
    msg += `Message: ${inquiryMessage}\n`;
    return buildWhatsAppUrl(targetPhone, msg);
  };

  return (
    <div className="bg-warm-canvas min-h-screen py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8 sm:space-y-10">

        {/* Top Support Banner (Deep Roasted Espresso + Saffron Orange Glow) */}
        <div className="bg-[#240F07] bg-obsidian-glow border border-[#9A3412]/70 rounded-2xl sm:rounded-3xl p-6 sm:p-10 text-white flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-[0_18px_42px_-16px_rgba(36,15,7,0.5)]">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs font-bold tracking-wide text-amber-300 block">
              {siteConfig.serviceBadge}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#FFF7ED]">
              {isUrdu ? siteConfig.serviceTitleUr : siteConfig.serviceTitleEn}
            </h1>
            <p className="text-xs sm:text-sm text-orange-100/85">
              {isUrdu ? siteConfig.serviceSubtitleUr : siteConfig.serviceSubtitleEn}
            </p>
          </div>

          <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {whatsappLines.map((line, idx) => (
              <a
                key={line.intl}
                href={buildWhatsAppUrl(line.raw)}
                target="_blank"
                rel="noreferrer"
                className={`min-h-[48px] px-5 py-3 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shrink-0 transition-colors ${
                  idx === 0
                    ? 'bg-brand bg-brand-hover text-white shadow-xs border border-amber-300/30'
                    : 'bg-[#3A190C] hover:bg-[#522310] text-amber-100 border border-orange-300/30'
                }`}
              >
                <MessageCircle className={`w-4 h-4 shrink-0 ${idx === 0 ? 'text-orange-100' : 'text-amber-300'}`} />
                <span className="font-mono tabular-nums">{line.display}</span>
              </a>
            ))}
          </div>
        </div>

        {/* 3 Support Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          <div className="bg-[#FFF3E6] rounded-2xl p-5 sm:p-6 border border-[#E6B894] space-y-2.5 shadow-2xs">
            <div className="w-10 h-10 rounded-xl bg-[#FDE4C8] border border-[#E6B894] text-brand flex items-center justify-center">
              <Phone className="w-5 h-5" />
            </div>
            <h2 className="font-display font-bold text-base text-[#231109]">24/7 WhatsApp Helplines</h2>
            <p className="text-xs text-[#5C3D2E]">Direct order booking & skin advice on both lines</p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5">
              {whatsappLines.map((line) => (
                <a
                  key={line.intl}
                  href={buildWhatsAppUrl(line.raw)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-extrabold text-brand hover:underline font-mono tabular-nums"
                >
                  {line.display}
                </a>
              ))}
            </div>
          </div>

          <div className="bg-[#FFF3E6] rounded-2xl p-5 sm:p-6 border border-[#E6B894] space-y-2.5 shadow-2xs">
            <div className="w-10 h-10 rounded-xl bg-[#FDE4C8] border border-[#E6B894] text-brand flex items-center justify-center">
              <Truck className="w-5 h-5" />
            </div>
            <h2 className="font-display font-bold text-base text-[#231109]">Nationwide COD Shipping</h2>
            <p className="text-xs text-[#5C3D2E]">Fast 2–3 business days delivery across Pakistan</p>
            <p className="text-sm font-bold text-brand">Pay Cash on Delivery</p>
          </div>

          <div className="bg-[#FFF3E6] rounded-2xl p-5 sm:p-6 border border-[#E6B894] space-y-2.5 shadow-2xs">
            <div className="w-10 h-10 rounded-xl bg-[#FDE4C8] border border-[#E6B894] text-brand flex items-center justify-center">
              <Mail className="w-5 h-5" />
            </div>
            <h2 className="font-display font-bold text-base text-[#231109]">Official Email Support</h2>
            <p className="text-xs text-[#5C3D2E]">For wholesale, B2B & order inquiries</p>
            <p className="text-sm font-bold text-[#231109] font-mono break-all">{shopEmail}</p>
          </div>
        </div>

        {/* Social Media Channels Strip */}
        <div className="bg-[#FFF3E6] rounded-2xl p-5 sm:p-6 border border-[#E6B894] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-brand">
              {isUrdu ? 'آفیشل سوشل میڈیا اکاؤنٹس' : 'Official Social Channels'}
            </p>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#231109] mt-0.5">
              {isUrdu
                ? 'ہمیں ٹک ٹاک، انسٹاگرام اور فیس بک پر فالو کریں'
                : 'Connect with SH Miracle Naturals on TikTok, Instagram & Facebook'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {socialProfiles.map((profile) => (
              <a
                key={profile.id}
                href={profile.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`min-h-[44px] px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center gap-2 transition-all shadow-2xs ${profile.btnClass}`}
              >
                <SocialPlatformIcon platform={profile.id} className="w-4 h-4 shrink-0" />
                <span>{isUrdu ? profile.labelUr : profile.labelEn}</span>
              </a>
            ))}
          </div>
        </div>

        {/* FAQs + Direct Inquiry Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-[#FFF3E6] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-[#E6B894] space-y-4">
            <h2 className="font-display text-lg font-bold text-[#231109] flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-brand" />
              <span>{isUrdu ? 'اکثر پوچھے گئے سوالات' : 'Frequently Asked Questions'}</span>
            </h2>

            <div className="space-y-3">
              {faqs.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E6B894] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full min-h-[48px] p-4 text-left bg-[#FDE4C8]/85 hover:bg-[#FDE4C8] flex items-center justify-between gap-3 font-bold text-xs sm:text-sm text-[#231109] cursor-pointer"
                    >
                      <span>{isUrdu ? faq.qUrdu : faq.qEn}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-brand shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#5C3D2E] shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="p-4 bg-[#FFF3E6] text-xs text-[#5C3D2E] leading-relaxed border-t border-[#E6B894]/70">
                        {isUrdu ? faq.aUrdu : faq.aEn}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#FFF3E6] rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-[#E6B894] space-y-4 h-fit">
            <h2 className="font-display text-lg font-bold text-[#231109] flex items-center gap-2">
              <Headphones className="w-5 h-5 text-brand" />
              <span>{isUrdu ? 'ہمیں براہ راست پیغام بھیجیں' : 'Send Direct Message'}</span>
            </h2>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-[#5C3D2E] block mb-1">Your Name</label>
                <input
                  type="text"
                  value={inquirerName}
                  onChange={(e) => setInquirerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#E6B894] focus:bg-white focus:border-brand focus:outline-none text-xs text-[#231109]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#5C3D2E] block mb-1">Phone / WhatsApp</label>
                <input
                  type="text"
                  value={inquirerPhone}
                  onChange={(e) => setInquirerPhone(e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFDF8] border border-[#E6B894] focus:bg-white focus:border-brand focus:outline-none text-xs text-[#231109]"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#5C3D2E] block mb-1">Message / Question</label>
                <textarea
                  rows={3}
                  value={inquiryMessage}
                  onChange={(e) => setInquiryMessage(e.target.value)}
                  placeholder="Write your question or order inquiry..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFDF8] border border-[#E6B894] focus:bg-white focus:border-brand focus:outline-none text-xs text-[#231109]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {whatsappLines.map((line, idx) => (
                  <a
                    key={line.intl}
                    href={whatsappInquiryUrl(line.raw)}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => setInquirySent(true)}
                    className={`min-h-[46px] py-2.5 px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-colors ${
                      idx === 0
                        ? 'bg-brand bg-brand-hover text-white'
                        : 'bg-[#240F07] hover:bg-[#9A3412] text-white'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span className="font-mono tabular-nums">{line.display}</span>
                  </a>
                ))}
              </div>

              {inquirySent && (
                <div className="p-3 rounded-xl bg-brand-soft border border-brand/30 text-brand text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Opening WhatsApp to send your inquiry!</span>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
