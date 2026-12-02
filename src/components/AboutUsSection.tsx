import React, { useState } from 'react';
import {
  Leaf,
  Shield,
  Award,
  CheckCircle2,
  Volume2,
  Play,
  Pause,
  ArrowRight,
  PhoneCall,
  Clock,
  Droplets,
} from 'lucide-react';
import { MIRACLE_VOICEOVER_SCRIPT } from '../data/shMiracleProducts';
import { SiteConfig, DEFAULT_SITE_CONFIG } from '../data/siteConfig';
import {
  buildWhatsAppUrl,
  getStoreWhatsAppLines,
  PRIMARY_WHATSAPP_NUMBER,
} from '../utils/whatsapp';
import { getSocialProfiles, SocialPlatformIcon } from '../utils/socialLinks';

interface AboutUsSectionProps {
  langMode?: 'ur' | 'en' | 'bi';
  onNavigateToShop: () => void;
  shopNumber?: string;
  siteConfig?: SiteConfig;
}

export const AboutUsSection: React.FC<AboutUsSectionProps> = ({
  langMode = 'en',
  onNavigateToShop,
  shopNumber = PRIMARY_WHATSAPP_NUMBER,
  siteConfig = DEFAULT_SITE_CONFIG,
}) => {
  const isUrdu = langMode === 'ur';
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeVoiceIndex, setActiveVoiceIndex] = useState(0);

  const whatsappLines = getStoreWhatsAppLines(shopNumber);
  const socialProfiles = getSocialProfiles(siteConfig);

  const handleToggleAudio = () => {
    if (!isPlaying) {
      setIsPlaying(true);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const activePart = MIRACLE_VOICEOVER_SCRIPT[activeVoiceIndex] || MIRACLE_VOICEOVER_SCRIPT[0];
        const utterance = new SpeechSynthesisUtterance(
          isUrdu ? activePart.audioUrdu : activePart.audioEnglish
        );
        utterance.rate = 0.92;
        utterance.pitch = 1.0;
        utterance.lang = isUrdu ? 'ur-PK' : 'en-US';
        utterance.onend = () => setIsPlaying(false);
        utterance.onerror = () => setIsPlaying(false);
        window.speechSynthesis.speak(utterance);
      } else {
        setTimeout(() => setIsPlaying(false), 5000);
      }
    } else {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      setIsPlaying(false);
    }
  };

  const values = [
    {
      icon: <Leaf className="w-5 h-5 text-brand" />,
      titleUrdu: '100% خالص نباتاتی اجزاء',
      titleEn: '100% Pure Botanicals',
      descUrdu:
        'ہمارے تمام صابن اور مصنوعات میں زیتون، بادام، ناریل اور 18 سے زائد نایاب دیسی جڑی بوٹیاں استعمال کی جاتی ہیں۔',
      descEn:
        'Handcrafted exclusively with pure native herbs, organic carrier oils, and steam-distilled floral waters.',
    },
    {
      icon: <Shield className="w-5 h-5 text-brand" />,
      titleUrdu: 'کیمیکل اور سلفیٹ سے پاک',
      titleEn: 'Chemical & Sulfate Free',
      descUrdu:
        'کسی قسم کے مصنوعی بلیچنگ ایجنٹ، پیرابین، سلیکون یا نقصان دہ صابنی کیمیکلز شامل نہیں کیے جاتے۔',
      descEn:
        'Zero artificial bleaching agents, sulfates, parabens, or synthetic fragrance chemicals.',
    },
    {
      icon: <Clock className="w-5 h-5 text-brand" />,
      titleUrdu: 'قدیم کولڈ پروسیس دستکاری',
      titleEn: 'Cold-Process Curing',
      descUrdu:
        'جڑی بوٹیوں کے قدرتی وٹامنز اور اینٹی آکسیڈنٹس کو محفوظ رکھنے کے لیے صابن کو قدرتی ٹھنڈے عمل سے پختہ کیا جاتا ہے۔',
      descEn:
        'Cured gently over 4 weeks to preserve sensitive botanicals, natural glycerin, and active antioxidants.',
    },
    {
      icon: <Award className="w-5 h-5 text-brand" />,
      titleUrdu: 'روایتی حکمت اور جدید معیار',
      titleEn: 'Small-Batch Precision',
      descUrdu:
        'قدیم طبِ یونانی کے رازوں اور جدید ہائجینک طریقوں سے ہر بیچ چھوٹی لاٹس میں تازہ تیار کیا جاتا ہے۔',
      descEn:
        'Formulated in small artisan batches in accordance with traditional herbal wisdom and modern hygiene.',
    },
  ];

  return (
    <div className="bg-[#F4FAF6] min-h-screen py-6 sm:py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8 sm:space-y-10">

        {/* Crisp Studio Pearl Brand Story Banner */}
        <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-br from-white via-[#F4FAF6] to-[#EDF6F0] bg-studio-pearl border border-[#D8EAE0] text-[#07271D] p-6 sm:p-12 shadow-[0_8px_28px_-14px_rgba(6,78,59,0.1)]">
          <div className="relative z-10 max-w-4xl space-y-4">
            <p className="text-xs font-bold tracking-wide text-brand">
              {isUrdu ? siteConfig.aboutBadgeUr : siteConfig.aboutBadgeEn}
            </p>

            <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-[#07271D] tracking-tight leading-tight">
              {isUrdu ? siteConfig.aboutTitleUr : siteConfig.aboutTitleEn}
            </h2>

            <p className="text-sm sm:text-base text-[#3B574D] leading-relaxed max-w-3xl">
              {isUrdu ? siteConfig.aboutDescriptionUr : siteConfig.aboutDescriptionEn}
            </p>

            <div className="pt-3 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={onNavigateToShop}
                className="min-h-[46px] px-6 py-3 rounded-xl bg-brand bg-brand-hover text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-xs"
              >
                <span>{isUrdu ? 'مکمل کلیکشن دیکھیں' : 'Explore Full Catalog'}</span>
                <ArrowRight className="w-4 h-4 text-emerald-100" />
              </button>

              {whatsappLines.map((line) => (
                <a
                  key={line.intl}
                  href={buildWhatsAppUrl(
                    line.raw,
                    'Hello! I would like to know more about SH Miracle Naturals products.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-[46px] px-4 py-3 rounded-xl bg-white hover:bg-brand-soft text-[#07271D] border border-[#D8EAE0] hover:border-brand font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <PhoneCall className="w-4 h-4 text-brand shrink-0" />
                  <span className="font-mono tabular-nums">{line.display}</span>
                </a>
              ))}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              {socialProfiles.map((profile) => (
                <a
                  key={profile.id}
                  href={profile.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`min-h-[40px] px-4 py-2 rounded-xl font-bold text-xs inline-flex items-center gap-2 transition-all ${profile.btnClass}`}
                >
                  <SocialPlatformIcon platform={profile.id} className="w-4 h-4 shrink-0" />
                  <span>{isUrdu ? profile.labelUr : profile.labelEn}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* 4 Pillars of Quality */}
        <div className="space-y-5">
          <div>
            <p className="text-xs font-bold text-brand">
              {isUrdu ? 'ہمارے چار بنیادی اصول' : 'Our Quality Standards'}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#07271D] mt-0.5">
              {isUrdu ? 'ہمیں دیگر عام پروڈکٹس سے کیا چیز ممتاز بناتی ہے؟' : 'What Sets Our Formulations Apart'}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {values.map((val, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-5 border border-[#D8EAE0] hover:border-brand transition-colors space-y-3"
              >
                <div className="w-10 h-10 rounded-xl bg-brand-soft border border-brand-soft flex items-center justify-center">
                  {val.icon}
                </div>
                <h4 className="font-display font-bold text-base text-[#07271D]">
                  {isUrdu ? val.titleUrdu : val.titleEn}
                </h4>
                <p className="text-xs text-[#3B574D] leading-relaxed">
                  {isUrdu ? val.descUrdu : val.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Cold-Process & Obsidian Audio Studio */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-[#D8EAE0] grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand">
              <Droplets className="w-4 h-4" />
              <span>{isUrdu ? 'دستکاری کی مہارت' : 'Traditional Formulation'}</span>
            </div>

            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#07271D] leading-snug">
              {isUrdu
                ? 'قدیم کولڈ پروسیس طریقہ کار: قدرتی گلیسرین کا تحفظ'
                : 'Cold-Process Formulation: Preserving Nature’s Glycerin'}
            </h3>

            <p className="text-xs sm:text-sm text-[#3B574D] leading-relaxed">
              {isUrdu
                ? 'کمرشل صابن سازی میں صابن سے قیمتی قدرتی گلیسرین نکال لی جاتی ہے جس سے صابن جلد کو خشک کر دیتا ہے۔ اس کے برعکس، ہمارے ہاتھ سے تیار کردہ صابن میں خالص قدرتی گلیسرین محفوظ رہتی ہے۔'
                : 'Unlike commercial mass-produced soap bars that strip away nourishing glycerin, our cold-process method preserves 100% of natural emollient glycerin for lasting moisture.'}
            </p>

            <div className="space-y-2 pt-2 text-xs text-[#1E4235] font-medium">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                <span>Rich natural nutrients of Coffee, Aloe Vera, Saffron, Sandalwood & Goat Milk</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                <span>Gentle relief for dry patches, blemishes, and uneven skin tone</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-brand shrink-0" />
                <span>Steam-distilled pure Desi Rose water & 15 cold-pressed carrier oils</span>
              </div>
            </div>
          </div>

          <div className="bg-[#052E24] bg-obsidian-glow text-white p-5 sm:p-7 rounded-2xl border border-[#0E543E] space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-amber-300" />
                <h4 className="font-display font-bold text-white text-sm sm:text-base">
                  {isUrdu ? 'آڈیو وائس اوور سنیں' : 'Listen to Brand Story'}
                </h4>
              </div>
              <button
                type="button"
                onClick={handleToggleAudio}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-brand bg-brand-hover text-white font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{isPlaying ? (isUrdu ? 'وقفہ' : 'Pause') : (isUrdu ? 'سنیں' : 'Play')}</span>
              </button>
            </div>

            <div className="space-y-2">
              <span className="font-mono text-[11px] font-bold text-amber-300 block">
                Script Part {activeVoiceIndex + 1} / {MIRACLE_VOICEOVER_SCRIPT.length}
              </span>
              <p className="text-xs sm:text-sm text-emerald-50 leading-relaxed bg-white/5 p-4 rounded-xl border border-white/10">
                "{isUrdu ? MIRACLE_VOICEOVER_SCRIPT[activeVoiceIndex]?.audioUrdu : MIRACLE_VOICEOVER_SCRIPT[activeVoiceIndex]?.audioEnglish}"
              </p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-emerald-200/75">SH Miracle Naturals Studio</span>
              <div className="flex items-center gap-1.5">
                {MIRACLE_VOICEOVER_SCRIPT.map((_, i: number) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => {
                      setActiveVoiceIndex(i);
                      if (isPlaying && 'speechSynthesis' in window) {
                        window.speechSynthesis.cancel();
                        setIsPlaying(false);
                      }
                    }}
                    className={`w-7 h-7 rounded-lg font-mono text-xs font-bold transition-colors cursor-pointer ${
                      activeVoiceIndex === i
                        ? 'bg-brand text-white border border-amber-300/40'
                        : 'bg-white/10 text-emerald-100 hover:bg-white/20'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
